// Kiểm thử tích hợp về khóa của lượt quét (CT-05; research R-05, R-07; D-49, D-51; checkpoint sau Phase 11, finding
// F1, F3). D-51: mỗi bước của lượt quét khóa trước các slot liên quan bằng `for update skip locked` theo thứ tự mã slot
// rồi mới đổi dòng đề xuất. Các test ép xen kẽ tất định: một giao dịch của test (hoặc một thao tác thật bị cổng dừng)
// giữ khóa slot, rồi đọc pg_stat_activity (waitUntilSettledOrBlocked) để biết thao tác kia đã xong hay đang chờ khóa.
// Chạy trên CSDL kiểm thử riêng (R-10); không khởi động hẹn giờ của sweeper. File tự bỏ OFFER_* của shell (L6).
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  LOCK_TEST_TIMEOUT_MS,
  USERS,
  PATIENTS,
  DOCTORS,
  pool,
  useIntegrationHooks,
  resetDatabase,
  book,
  cancel,
  blockSlot,
  reopenSlot,
  slotStatus,
  freeSlot,
  expireOffer,
  listOffersByPatient,
  waitUntilSettledOrBlocked,
  assertInvariants,
} = require("./helpers/offerFixtures");
const {
  REOPENED,
  EXPIRED_REASON,
  slotAt,
  entry,
  givenOfferWithNextCandidate,
  offerRow,
  assertSinglePending,
  spyOnEngine,
  engineArgs,
  gateFirstCall,
  settleWithin,
} = require("./helpers/sweepFixtures");
const offerRepository = require("../src/repositories/offerRepository");
const slotRepository = require("../src/repositories/slotRepository");
const offerSweeper = require("../src/engine/offerSweeper");

// L6 (checkpoint T042): Engine đọc process.env ở lần xét đầu và giữ kết quả; bỏ OFFER_* thừa hưởng từ shell.
delete process.env.OFFER_TTL_MINUTES;
delete process.env.OFFER_SWEEP_INTERVAL_SECONDS;

useIntegrationHooks(test);

const { AN, LINH, HUY, NAM } = PATIENTS;
const { HUNG_TIM_MACH: HUNG } = DOCTORS;
// D-51: lượt quét bỏ qua slot đang bị giữ nên phải xong trong nửa lock_timeout, xa dưới mốc 2 giây (AI đề xuất).
const HEAD_OF_LINE_BOUND_MS = offerSweeper.SWEEP_LOCK_TIMEOUT_MS / 2;
// Như offerSweeper: lock_timeout chỉ có hiệu lực trong giao dịch của test.
const SET_LOCAL_LOCK_TIMEOUT_SQL = "select set_config('lock_timeout', $1, true)";

// ---------- Tiện ích chỉ dùng trong file này (helper chung của lượt quét ở tests/helpers/sweepFixtures.js) ----------

// D-51: mở một giao dịch như một bước của lượt quét (begin, lock_timeout cục bộ như offerSweeper, đúng hàm repository
// của bước) và giữ nó mở, chưa commit, để test chen thao tác khác vào giữa. Trả kết nối và các dòng bước đó đã đổi.
async function openSweepStep(step) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query(SET_LOCAL_LOCK_TIMEOUT_SQL, [`${offerSweeper.SWEEP_LOCK_TIMEOUT_MS}ms`]);
    return { client, rows: await step(client) };
  } catch (error) {
    await client.query("rollback").catch(() => null);
    client.release();
    throw error;
  }
}

async function endTransaction(client, command) {
  try {
    await client.query(command);
  } finally {
    client.release();
  }
}

// F3: mượn cùng lúc mọi kết nối đang rảnh của pool (gồm kết nối lượt quét vừa trả về) và đọc lock_timeout của từng phiên;
// trả các phiên có giá trị khác giá trị mặc định của phiên (reset_val).
async function pooledLockTimeoutChanges() {
  const settled = await Promise.allSettled(Array.from({ length: pool.idleCount }, () => pool.connect()));
  const clients = settled.filter((item) => item.status === "fulfilled").map((item) => item.value);
  try {
    const failure = settled.find((item) => item.status === "rejected");
    if (failure) throw failure.reason;
    const results = await Promise.all(
      clients.map((client) =>
        client.query(`select setting, reset_val as "resetVal" from pg_settings where name = 'lock_timeout'`),
      ),
    );
    return results.map((result) => result.rows[0]).filter((row) => row.setting !== row.resetVal);
  } finally {
    clients.forEach((client) => client.release());
  }
}

// ---------- F3: lock_timeout chỉ trong giao dịch (D-49) ----------

// F3 (checkpoint sau Phase 11): set_config(..., true) chỉ đổi lock_timeout trong giao dịch; nếu thành false thì 2 giây
// còn lại trên kết nối đã trả về pool và áp cho mọi truy vấn sau của kết nối đó.
test("D-49 R-07 the lock_timeout a sweep sets stays local to its transactions: afterwards every pooled connection reports its default lock_timeout", async () => {
  const { offer } = await givenOfferWithNextCandidate();
  await expireOffer(offer.id);

  const result = await offerSweeper.sweepOnce();

  assert.equal(result.expired.length, 1, "lượt quét phải chạy đủ hai giao dịch");
  assert.ok(pool.idleCount > 0, "kết nối của lượt quét phải đã trả về pool");
  assert.deepEqual(await pooledLockTimeoutChanges(), [], "lock_timeout của lượt quét rò sang kết nối trong pool");
});

// ---------- D-51 (checkpoint sau Phase 11, finding F1): hai bước khóa slot trước, for update skip locked ----------

// Hai cách làm S trống lại khi đề xuất của An đang được bước superseded đổi: Linh hủy lịch của mình, nhân viên mở lại S.
const TAKE_AND_FREE_WAYS = Object.freeze([
  ["Linh hủy lịch", { take: (slot) => book(LINH, slot.id), free: (appointment) => cancel(appointment.id, USERS.LINH) }],
  ["nhân viên mở lại S", { take: (slot) => blockSlot(slot.id), free: (_blocked, slot) => reopenSlot(slot.id) }],
]);

// Bước superseded (hàm repository thật) giữ giao dịch mở trong khi S được làm trống lại; trả kết quả thao tác làm trống
// và việc thao tác đó đã xong trước khi bước superseded commit hay chưa.
async function freeSlotDuringSupersede({ slot, taken, free }) {
  const sweep = await openSweepStep((client) => offerRepository.supersedeTakenSlotOffers(client));
  let freeing = null;
  let freedBeforeCommit;
  try {
    freeing = free(taken, slot);
    freedBeforeCommit = await waitUntilSettledOrBlocked(freeing);
  } finally {
    await endTransaction(sweep.client, "commit");
  }
  return { supersededRows: sweep.rows, freed: await freeing, freedBeforeCommit };
}

test("D-51 FR-032 BR-01 D-39 a cancel or a reopen of S while the superseded step holds S waits for that step to commit, so the Engine sees An's offer superseded and offers S again, to An first because a superseded offer does not exclude her", { timeout: LOCK_TEST_TIMEOUT_MS }, async () => {
  for (const [label, { take, free }] of TAKE_AND_FREE_WAYS) {
    await resetDatabase();
    const { slot, anEntry, offer } = await givenOfferWithNextCandidate();
    const taken = await take(slot);

    const { supersededRows, freedBeforeCommit } = await freeSlotDuringSupersede({ slot, taken, free });

    assert.deepEqual(supersededRows, [{ id: offer.id, slotId: slot.id }], label);
    const row = await offerRow(offer);
    assert.deepEqual({ status: row.status, reason: row.supersededReason }, { status: "superseded", reason: "slot_taken" }, label);
    assert.equal(await slotStatus(slot.id), "available", label);
    // BR-04, D-39: An (urgent) vẫn là ứng viên của S và đứng trước Huy (high).
    const reoffer = await assertSinglePending(slot.id, anEntry, `${label}: `);
    assert.notEqual(reoffer.id, offer.id, label);
    assert.equal(freedBeforeCommit, false, `${label}: thao tác làm trống S phải chờ bước superseded commit (D-51)`);
    await assertInvariants();
  }
});

test("D-51 FR-032 R-07 the expired step skips S while a booking holds S, so An's overdue offer stays pending instead of expired, and once the booking commits the next sweep turns it into superseded (slot_taken)", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  const { slot, offer } = await givenOfferWithNextCandidate();
  await expireOffer(offer.id);
  // Lời đặt lịch của Linh dừng ngay sau khi đã khóa S, trước khi đổi S sang booked.
  const bookingHoldsSlot = gateFirstCall(t, slotRepository, "findForUpdate", { afterOriginal: true });
  const engine = spyOnEngine(t);
  const booking = book(LINH, slot.id);
  let sweeping = null;
  let outcome;
  let statusWhileHeld;
  try {
    await bookingHoldsSlot.reached();
    sweeping = offerSweeper.sweepOnce();
    outcome = await settleWithin(sweeping, offerSweeper.SWEEP_LOCK_TIMEOUT_MS);
    statusWhileHeld = (await offerRow(offer)).status;
  } finally {
    await bookingHoldsSlot.open();
    await Promise.allSettled([booking, sweeping]);
  }
  const heldCalls = engineArgs(engine);
  t.mock.restoreAll();

  assert.equal(statusWhileHeld, "pending", "S đang bị giữ: bước expired phải bỏ qua, không chuyển expired (FR-032)");
  assert.notEqual(outcome.timedOut, true, "lượt quét không được chờ khóa của S");
  assert.deepEqual(outcome.value, { superseded: [], expired: [] }, String(outcome.error));
  assert.deepEqual(heldCalls, []);
  await booking;

  const next = await offerSweeper.sweepOnce();
  assert.deepEqual(next, { superseded: [{ id: offer.id, slotId: slot.id }], expired: [] });
  const row = await offerRow(offer);
  assert.deepEqual({ status: row.status, reason: row.supersededReason }, { status: "superseded", reason: "slot_taken" });
  assert.deepEqual(await listOffersByPatient(HUY), []);
  await assertInvariants();
});

test("D-51 R-07 D-49 a slot held by another transaction does not hold up the sweep: the overdue offer of the next slot is expired and offered on well under SWEEP_LOCK_TIMEOUT_MS, and the held slot is handled by the next sweep", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  const heldSlot = await slotAt(HUNG, "09:00", "09:30");
  const otherSlot = await slotAt(HUNG, "10:00", "10:30");
  await entry(AN, "urgent");
  await entry(HUY, "high");
  const namEntry = await entry(NAM, "normal");
  const heldOffer = await freeSlot(heldSlot.id, REOPENED);
  // Mục của An đang giữ pending ở slot đầu (BR-05 b) nên slot thứ hai được đề xuất cho Huy.
  const otherOffer = await freeSlot(otherSlot.id, REOPENED);
  assert.ok(heldSlot.id < otherSlot.id, "slot bị giữ phải đứng trước theo thứ tự mã slot");
  await expireOffer(heldOffer.id);
  await expireOffer(otherOffer.id);
  const engine = spyOnEngine(t);
  const blocker = await pool.connect();
  let sweeping = null;
  let outcome;
  try {
    await blocker.query("begin");
    await blocker.query("select id from slots where id = $1 for update", [heldSlot.id]);
    sweeping = offerSweeper.sweepOnce();
    outcome = await settleWithin(sweeping, HEAD_OF_LINE_BOUND_MS);
  } finally {
    await endTransaction(blocker, "rollback");
    if (sweeping) await sweeping.catch(() => null);
  }
  const calls = engineArgs(engine);
  t.mock.restoreAll();

  assert.notEqual(outcome.timedOut, true, `lượt quét phải xong trong ${HEAD_OF_LINE_BOUND_MS} ms, không chờ slot đang bị giữ`);
  assert.deepEqual(outcome.value, { superseded: [], expired: [{ id: otherOffer.id, slotId: otherSlot.id }] }, String(outcome.error));
  assert.deepEqual(calls, [{ slotId: otherSlot.id, reason: EXPIRED_REASON }]);
  assert.equal((await offerRow(heldOffer)).status, "pending", "slot bị giữ để lượt sau");
  await assertSinglePending(otherSlot.id, namEntry);

  const next = await offerSweeper.sweepOnce();
  assert.deepEqual(next.expired, [{ id: heldOffer.id, slotId: heldSlot.id }]);
  await assertInvariants();
});
