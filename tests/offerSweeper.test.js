// Kiểm thử tích hợp của Sweeper (US-04 phần hết hạn, CT-05; T084 đến T091, T094; research R-07; D-09, D-12, D-34,
// D-41, D-42, D-49, D-50). Đề xuất pending do Offer Engine tạo bằng freeSlot (hoặc chèn bằng insertOffer khi luồng thật
// không tạo nhanh được), đưa về quá hạn bằng expireOffer rồi gọi sweepOnce() trực tiếp trên CSDL kiểm thử riêng (R-10).
// Test không để hẹn giờ của sweeper chạy ngầm: test nào gọi startSweeper() cũng dừng bằng stopSweeper() trong finally,
// thêm một lần trong after. Tên test bắt đầu bằng mã AC, MA, FR, R hoặc D. File tự bỏ OFFER_* của shell (L6).
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawn } = require("node:child_process");
const {
  CONCURRENCY_ROUNDS,
  EXPIRY_EDGE_MS,
  LOCK_TEST_TIMEOUT_MS,
  STARTUP_EXIT_TIMEOUT_MS,
  STARTUP_READY_TIMEOUT_MS,
  USERS,
  PATIENTS,
  DOCTORS,
  pool,
  useIntegrationHooks,
  resetDatabase,
  request,
  book,
  blockSlot,
  acceptOffer,
  declineOffer,
  createSlot,
  slotStatus,
  freeSlot,
  insertOffer,
  expireOffer,
  listOffers,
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
  pendingOn,
  assertSinglePending,
  spyOnEngine,
  engineArgs,
  gateFirstCall,
  settleWithin,
} = require("./helpers/sweepFixtures");
const { migrateAndSeed } = require("../server");
const offerRepository = require("../src/repositories/offerRepository");
const offerEngine = require("../src/engine/offerEngine");
const offerSweeper = require("../src/engine/offerSweeper");

// L6 (checkpoint T042): Engine đọc process.env ở lần xét đầu và giữ kết quả; bỏ OFFER_* thừa hưởng từ shell.
delete process.env.OFFER_TTL_MINUTES;
delete process.env.OFFER_SWEEP_INTERVAL_SECONDS;

// Dừng sweeper trước khi useIntegrationHooks đóng pool (hook after chạy theo thứ tự đăng ký).
test.after(() => offerSweeper.stopSweeper());
useIntegrationHooks(test);

const { AN, LINH, HUY, NAM } = PATIENTS;
const { HUNG_TIM_MACH: HUNG } = DOCTORS;
const DEFAULT_TTL_SECONDS = 15 * 60;
// AC-4.5: S chỉ còn 25 phút (dưới lead time 30 phút, BR-16).
const SHORT_LEAD_MINUTES = 25;
const NO_LONGER_VALID = "Đề xuất không còn hiệu lực";
const LOCK_NOT_AVAILABLE = "55P03";
// D-49: lượt quét bỏ cuộc sau lock_timeout; sai số dưới và hạn trên của phép đo thời gian chờ (AI đề xuất).
const LOCK_TIMEOUT_TOLERANCE_MS = 100;
const LOCK_TIMEOUT_GRACE_MS = 1500;
const POLL_INTERVAL_MS = 10;
const OVERDUE_WAIT_MS = 5000;
// T094 (D-50): chu kỳ quét lớn nhất (D-41) để việc đề xuất hết hạn trong hạn này chỉ có thể do lượt quét đầu tiên.
const MAX_SWEEP_INTERVAL_SECONDS = 60;
const FIRST_SWEEP_DEADLINE_MS = 10000;
const SERVER_PATH = path.join(__dirname, "..", "server.js");
const READY_LINE = "MedBook đang chạy";
const OFFER_ENV_KEYS = Object.freeze(["OFFER_TTL_MINUTES", "OFFER_SWEEP_INTERVAL_SECONDS"]);
const UNREACHABLE_DATABASE_URL = "postgres://medbook:medbook@127.0.0.1:1/medbook_unreachable";
const RANDOM_PORT = "0";

// ---------- Tiện ích chỉ dùng trong file này (helper chung của lượt quét ở tests/helpers/sweepFixtures.js) ----------

async function entryStatus(entryId) {
  const result = await pool.query("select status from waiting_list_entries where id = $1", [entryId]);
  return result.rows[0].status;
}

async function activeAppointmentsOf(patientId, slotId) {
  const result = await pool.query(
    `select id from appointments where patient_id = $1 and slot_id = $2 and status in ('booked', 'confirmed')`,
    [patientId, slotId],
  );
  return result.rows;
}

// Hạn phản hồi còn đúng `ms` mili giây tính từ đồng hồ thật của CSDL (giữ CHECK expires_at > created_at).
async function setExpiresIn(offerId, ms) {
  const result = await pool.query(
    `update appointment_offers set expires_at = clock_timestamp() + make_interval(secs => $2::double precision)
     where id = $1 and status = 'pending'`,
    [offerId, ms / 1000],
  );
  assert.equal(result.rowCount, 1, "setExpiresIn phải đổi đúng một dòng");
}

async function waitUntilOverdue(offerId) {
  const deadline = Date.now() + OVERDUE_WAIT_MS;
  for (;;) {
    const result = await pool.query(
      "select expires_at <= clock_timestamp() as overdue from appointment_offers where id = $1",
      [offerId],
    );
    if (result.rows[0].overdue) return;
    if (Date.now() > deadline) throw new Error(`đề xuất ${offerId} chưa quá hạn sau ${OVERDUE_WAIT_MS} ms`);
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

// T088: ép xen kẽ tất định giữa chấp nhận và lượt quét ở mốc hết hạn. Giao dịch chấp nhận đã bắt đầu và đã đọc đề xuất
// còn hạn thì dừng; lúc đó hạn phản hồi được đặt còn EXPIRY_EDGE_MS. acceptWins: chấp nhận đi tiếp tới khi giữ khóa
// slot và dòng đề xuất, chờ quá hạn, lượt quét chạy tới khi xong (D-51: bước expired bỏ qua S đang bị chấp nhận giữ) hoặc
// đang chờ khóa, rồi chấp nhận mới commit. Ngược lại: chờ quá hạn, lượt quét chạy hết (expired, commit, Engine xét người
// kế tiếp) rồi chấp nhận mới đi tiếp.
async function raceAcceptAgainstSweep(t, { acceptWins }) {
  const { slot, huyEntry, offer } = await givenOfferWithNextCandidate();
  const afterEarlyRead = gateFirstCall(t, offerRepository, "findStateById", { afterOriginal: true });
  const afterLockedReread = acceptWins
    ? gateFirstCall(t, offerRepository, "findForUpdate", { afterOriginal: true })
    : null;

  const accepting = acceptOffer(offer.id);
  await afterEarlyRead.reached();
  await setExpiresIn(offer.id, EXPIRY_EDGE_MS);
  let sweeping;
  if (acceptWins) {
    await afterEarlyRead.open();
    await afterLockedReread.reached();
    await waitUntilOverdue(offer.id);
    sweeping = offerSweeper.sweepOnce();
    await waitUntilSettledOrBlocked(sweeping);
    await afterLockedReread.open();
  } else {
    await waitUntilOverdue(offer.id);
    sweeping = offerSweeper.sweepOnce();
    await sweeping;
    await afterEarlyRead.open();
  }
  const [accepted, swept] = await Promise.all([accepting, sweeping]);
  t.mock.restoreAll();
  return { slot, huyEntry, offer, accepted, swept };
}

// Đọc `read()` mỗi POLL_INTERVAL_MS tới khi `isDone(giá trị)` đúng hoặc quá deadlineMs; trả giá trị đọc cuối cùng.
async function pollUntil(read, isDone, deadlineMs) {
  const deadline = Date.now() + deadlineMs;
  for (;;) {
    const value = await read();
    if (isDone(value) || Date.now() > deadline) return value;
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

function waitForOfferStatus(offerId, status, deadlineMs) {
  const readStatus = async () =>
    (await pool.query("select status from appointment_offers where id = $1", [offerId])).rows[0].status;
  return pollUntil(readStatus, (value) => value === status, deadlineMs);
}

// Môi trường con không thừa hưởng OFFER_* của máy chạy test; cổng ngẫu nhiên, không dùng 4300.
function childEnv(overrides = {}) {
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !OFFER_ENV_KEYS.includes(key)),
  );
  return { ...inherited, PORT: RANDOM_PORT, ...overrides };
}

function spawnNode(args, env) {
  const child = spawn(process.execPath, args, { env, stdio: ["ignore", "pipe", "pipe"] });
  const output = { stdout: "", stderr: "" };
  child.stdout.on("data", (chunk) => {
    output.stdout += chunk;
  });
  child.stderr.on("data", (chunk) => {
    output.stderr += chunk;
  });
  const exited = new Promise((resolve) => child.once("exit", (code, signal) => resolve({ code, signal })));
  return { child, output, exited };
}

// Chạy `node server.js`, chờ dòng "MedBook đang chạy"; stop() dừng tiến trình và chờ nó thoát hẳn.
function startServerProcess(env) {
  const server = spawnNode([SERVER_PATH], env);
  const ready = new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), STARTUP_READY_TIMEOUT_MS);
    server.child.stdout.on("data", () => {
      if (server.output.stdout.includes(READY_LINE)) {
        clearTimeout(timer);
        resolve(true);
      }
    });
    server.exited.then(() => {
      clearTimeout(timer);
      resolve(false);
    });
  });
  const stop = async () => {
    if (server.child.exitCode === null && server.child.signalCode === null) server.child.kill("SIGTERM");
    await server.exited;
  };
  return { output: server.output, ready, stop };
}

// ---------- T084: AC-4.3 ----------

test("AC-4.3 BR-09 FR-017 D-09 D-33 a sweep turns An's overdue offer into expired, Huy gets a new 15-minute offer for S, An stays active and is not offered S again", async () => {
  const { slot, anEntry, huyEntry, namEntry, offer } = await givenOfferWithNextCandidate({ withNam: true });
  await expireOffer(offer.id);

  const result = await offerSweeper.sweepOnce();

  assert.deepEqual(result, { superseded: [], expired: [{ id: offer.id, slotId: slot.id }] });
  const row = await offerRow(offer);
  assert.equal(row.status, "expired");
  assert.ok(row.closedAt instanceof Date, "đề xuất expired phải có closed_at");
  const huyOffer = await assertSinglePending(slot.id, huyEntry);
  assert.equal(huyOffer.ttlSeconds, DEFAULT_TTL_SECONDS);
  assert.equal(await entryStatus(anEntry.id), "active");
  assert.equal(await slotStatus(slot.id), "available");

  // S trống lại khi Huy từ chối: Engine bỏ qua An (BR-03 e, đề xuất expired của chính S), Nam nhận.
  const declined = await declineOffer(huyOffer.id, { userId: USERS.HUY });
  assert.equal(declined.status, 200, JSON.stringify(declined.body));
  await assertSinglePending(slot.id, namEntry);
  const anOffersForS = (await listOffersByPatient(AN)).filter((item) => item.slotId === slot.id);
  assert.deepEqual(anOffersForS.map((item) => item.status), ["expired"]);
  await assertInvariants();
});

// ---------- T085: AC-4.4 ----------

test("AC-4.4 BR-12 FR-013 D-11 when An lets the offer expire and Huy declines, no pending offer is left for S and S stays available", async () => {
  const { slot, anEntry, huyEntry, offer } = await givenOfferWithNextCandidate();
  await expireOffer(offer.id);
  await offerSweeper.sweepOnce();
  const huyOffer = await assertSinglePending(slot.id, huyEntry);

  const declined = await declineOffer(huyOffer.id, { userId: USERS.HUY });

  assert.equal(declined.status, 200, JSON.stringify(declined.body));
  assert.deepEqual(await pendingOn(slot.id), []);
  assert.equal(await slotStatus(slot.id), "available");
  assert.equal(await entryStatus(anEntry.id), "active");
  assert.equal(await entryStatus(huyEntry.id), "active");
  await assertInvariants();
});

test("AC-4.4 BR-12 D-11 when An and Huy both let their offers expire, no pending offer is left for S and S stays available", async () => {
  const { slot, anEntry, huyEntry, offer } = await givenOfferWithNextCandidate();
  await expireOffer(offer.id);
  await offerSweeper.sweepOnce();
  const huyOffer = await assertSinglePending(slot.id, huyEntry);
  await expireOffer(huyOffer.id);

  const result = await offerSweeper.sweepOnce();

  assert.deepEqual(result.expired, [{ id: huyOffer.id, slotId: slot.id }]);
  assert.deepEqual(await pendingOn(slot.id), []);
  assert.deepEqual((await listOffers(slot.id)).map((item) => item.status), ["expired", "expired"]);
  assert.equal(await slotStatus(slot.id), "available");
  assert.equal(await entryStatus(anEntry.id), "active");
  assert.equal(await entryStatus(huyEntry.id), "active");
  await assertInvariants();
});

// ---------- T086: AC-4.5 ----------

test("AC-4.5 BR-16 FR-009 an offer that expires when S starts in 25 minutes becomes expired and no new offer is made, even with Huy waiting", async (t) => {
  const slot = await createSlot({ doctorId: HUNG, startInMinutes: SHORT_LEAD_MINUTES });
  const anEntry = await entry(AN, "urgent");
  await entry(HUY, "high");
  const offer = await insertOffer({ slotId: slot.id, entryId: anEntry.id, patientId: AN });
  await expireOffer(offer.id);
  const engine = spyOnEngine(t);

  await offerSweeper.sweepOnce();
  const calls = engineArgs(engine);
  t.mock.restoreAll();

  // Engine được gọi với offer_expired và tự dừng vì S dưới lead time (BR-16).
  assert.deepEqual(calls, [{ slotId: slot.id, reason: EXPIRED_REASON }]);
  assert.equal((await offerRow(offer)).status, "expired");
  assert.deepEqual(await pendingOn(slot.id), []);
  assert.deepEqual(await listOffersByPatient(HUY), []);
  assert.equal(await slotStatus(slot.id), "available");
  await assertInvariants();
});

// ---------- T087: AC-4.9 (vế lượt quét) ----------

test("AC-4.9 BR-10 FR-032 D-34 a sweep turns An's offer into superseded (slot_taken) once Linh has booked S or staff has blocked S, Huy gets nothing and the Engine is not called", async (t) => {
  const ways = [
    ["Linh đặt trực tiếp S", (slot) => book(LINH, slot.id)],
    ["nhân viên chặn S", (slot) => blockSlot(slot.id)],
  ];
  for (const [label, takeSlot] of ways) {
    await resetDatabase();
    const { slot, anEntry, offer } = await givenOfferWithNextCandidate();
    await takeSlot(slot);
    const engine = spyOnEngine(t);

    const result = await offerSweeper.sweepOnce();
    const calls = engineArgs(engine);
    t.mock.restoreAll();

    assert.deepEqual(result, { superseded: [{ id: offer.id, slotId: slot.id }], expired: [] }, label);
    const row = await offerRow(offer);
    assert.equal(row.status, "superseded", label);
    assert.equal(row.supersededReason, "slot_taken", label);
    assert.ok(row.closedAt instanceof Date, label);
    assert.deepEqual(calls, [], `${label}: không xét người kế tiếp (D-34)`);
    assert.deepEqual(await listOffersByPatient(HUY), [], label);
    assert.equal(await entryStatus(anEntry.id), "active", label);
    await assertInvariants();
  }
});

test("AC-4.9 R-07 an overdue offer whose slot Linh has booked becomes superseded (slot_taken), not expired, because the superseded step runs first", async () => {
  const { slot, anEntry, offer } = await givenOfferWithNextCandidate();
  await book(LINH, slot.id);
  await expireOffer(offer.id);

  const result = await offerSweeper.sweepOnce();

  assert.deepEqual(result, { superseded: [{ id: offer.id, slotId: slot.id }], expired: [] });
  const row = await offerRow(offer);
  assert.equal(row.status, "superseded");
  assert.equal(row.supersededReason, "slot_taken");
  assert.deepEqual(await listOffersByPatient(HUY), []);
  assert.equal(await entryStatus(anEntry.id), "active");
  await assertInvariants();
});

// Bổ sung sau kiểm tra đột biến M-S8 (AI đề xuất): R-07 bước 2 chỉ đổi expired khi slot còn available. Linh đặt S đúng
// sau khi bước superseded đã commit và trước câu của bước expired, nên chỉ điều kiện slot available của câu này giữ
// đề xuất khỏi expired; lượt sau chuyển nó superseded (slot_taken) và không ai được xét cho S (D-34).
test("AC-4.9 R-07 D-34 when Linh books S between the superseded step and the expired step, the overdue offer is not expired and the next sweep turns it into superseded (slot_taken)", async (t) => {
  const { slot, offer } = await givenOfferWithNextCandidate();
  await expireOffer(offer.id);
  const expireOverdue = offerRepository.expireOverdue;
  t.mock.method(offerRepository, "expireOverdue", async (client) => {
    await book(LINH, slot.id);
    return expireOverdue(client);
  });
  const engine = spyOnEngine(t);

  const first = await offerSweeper.sweepOnce();
  const firstCalls = engineArgs(engine);
  t.mock.restoreAll();
  const second = await offerSweeper.sweepOnce();

  assert.deepEqual(first, { superseded: [], expired: [] });
  assert.deepEqual(firstCalls, []);
  assert.deepEqual(second, { superseded: [{ id: offer.id, slotId: slot.id }], expired: [] });
  const row = await offerRow(offer);
  assert.deepEqual({ status: row.status, supersededReason: row.supersededReason }, {
    status: "superseded",
    supersededReason: "slot_taken",
  });
  assert.deepEqual(await listOffersByPatient(HUY), []);
  await assertInvariants();
});

// ---------- T088: AC-4.6 đồng thời ----------

test("AC-4.6 BR-06 BR-07 BR-09 An accepting right at the deadline while a sweep runs ends in exactly one final state and never in both an appointment for An and a pending offer for Huy", { timeout: LOCK_TEST_TIMEOUT_MS * 2 }, async (t) => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    const acceptWins = round % 2 === 0;
    const label = `vòng ${round} (${acceptWins ? "chấp nhận" : "lượt quét"} thắng): `;
    await resetDatabase();

    const { slot, huyEntry, offer, accepted, swept } = await raceAcceptAgainstSweep(t, { acceptWins });

    const row = await offerRow(offer);
    const anAppointments = await activeAppointmentsOf(AN, slot.id);
    const pending = await pendingOn(slot.id);
    if (acceptWins) {
      assert.equal(accepted.status, 200, `${label}${JSON.stringify(accepted.body)}`);
      assert.equal(row.status, "accepted", label);
      assert.equal(row.appointmentId, accepted.body.data.appointment.id, label);
      assert.deepEqual(swept.expired, [], `${label}lượt quét không được đổi đề xuất đã accepted`);
      assert.equal(anAppointments.length, 1, label);
      assert.deepEqual(pending, [], `${label}không có pending cho người kế tiếp`);
    } else {
      assert.deepEqual(accepted, { status: 409, body: { error: NO_LONGER_VALID } }, label);
      assert.equal(row.status, "expired", label);
      assert.deepEqual(swept.expired, [{ id: offer.id, slotId: slot.id }], label);
      assert.deepEqual(anAppointments, [], `${label}không có lịch hẹn cho An`);
      assert.equal(pending.length, 1, label);
      assert.equal(pending[0].entryId, huyEntry.id, label);
    }
    await assertInvariants();
  }
});

// ---------- T089: AC-4.7 đồng thời ----------

// F7 (checkpoint sau Phase 11): lượt quét thứ nhất dừng ngay sau hàm repository của bước expired, khi đã khóa S và đã
// đổi đề xuất nhưng chưa commit; lượt quét thứ hai chỉ bắt đầu trong khoảng đó, và lượt thứ nhất chỉ commit khi
// lượt thứ hai đã xong hoặc đang chờ khóa (pg_stat_activity), như AC-4.6. Từ D-51 lượt thứ hai không chờ mà bỏ qua S
// đang bị giữ; trước D-51 nó chờ khóa dòng đề xuất rồi đổi 0 dòng. Cả hai cách đều phải cho đúng kết quả của AC-4.7.
async function overlapTwoSweeps(t) {
  const firstHoldsSlot = gateFirstCall(t, offerRepository, "expireOverdue", { afterOriginal: true });
  const first = offerSweeper.sweepOnce();
  let second = null;
  try {
    await firstHoldsSlot.reached();
    second = offerSweeper.sweepOnce();
    await waitUntilSettledOrBlocked(second);
  } finally {
    await firstHoldsSlot.open();
  }
  return Promise.all([first, second]);
}

test("AC-4.7 BR-05 BR-09 two overlapping sweeps on the same overdue offer expire it once and S gets at most one new pending offer", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    const label = `vòng ${round}: `;
    await resetDatabase();
    const { slot, huyEntry, offer } = await givenOfferWithNextCandidate();
    await expireOffer(offer.id);
    const engine = spyOnEngine(t);

    const results = await overlapTwoSweeps(t);
    const calls = engineArgs(engine);
    t.mock.restoreAll();

    const expiredIds = results.flatMap((result) => result.expired.map((item) => item.id));
    assert.deepEqual(expiredIds, [offer.id], `${label}chỉ một lượt quét được đổi đề xuất`);
    assert.deepEqual(calls, [{ slotId: slot.id, reason: EXPIRED_REASON }], `${label}Engine chỉ được gọi một lần`);
    assert.equal((await offerRow(offer)).status, "expired", label);
    await assertSinglePending(slot.id, huyEntry, label);
    await assertInvariants();
  }
});

// ---------- T090: MA-03 khởi động lại; D-50 lượt quét đầu tiên chạy ngay ----------

test("MA-03 D-50 after a restart both pending offers survive, and the first sweep, run at once by startSweeper, expires only the overdue offer and offers its slot to the next candidate", async () => {
  const firstSlot = await slotAt(HUNG, "09:00", "09:30");
  const secondSlot = await slotAt(HUNG, "10:00", "10:30");
  await entry(AN, "urgent");
  await entry(HUY, "high");
  const namEntry = await entry(NAM, "normal");
  const validOffer = await freeSlot(firstSlot.id, REOPENED);
  // Mục của An đang giữ pending ở slot đầu (BR-05 b) nên slot thứ hai được đề xuất cho Huy.
  const overdueOffer = await freeSlot(secondSlot.id, REOPENED);
  assert.equal(validOffer.patientId, AN);
  assert.equal(overdueOffer.patientId, HUY);
  await expireOffer(overdueOffer.id);
  const validBefore = await offerRow(validOffer);

  // Mô phỏng khởi động lại: migrate và seed không reset (như start() của server.js).
  await migrateAndSeed();
  assert.equal((await offerRow(validOffer)).status, "pending");
  assert.equal((await offerRow(overdueOffer)).status, "pending");

  try {
    offerSweeper.startSweeper();
  } finally {
    // stopSweeper() chờ lượt đang chạy; lượt đầu tiên chỉ có ở đây nếu nó chạy ngay khi startSweeper() được gọi.
    await offerSweeper.stopSweeper();
  }

  assert.equal((await offerRow(overdueOffer)).status, "expired", "lượt quét đầu tiên phải chạy ngay khi khởi động (D-50)");
  await assertSinglePending(secondSlot.id, namEntry);
  const validAfter = await offerRow(validOffer);
  assert.equal(validAfter.status, "pending");
  assert.deepEqual(validAfter.expiresAt, validBefore.expiresAt);
  await assertInvariants();
});

// ---------- T091: FR-017, D-42 ----------

test("FR-017 D-42 after a successful sweep and a failed sweep GET /health still returns exactly { ok: true, service: 'medbook' }", async (t) => {
  const { offer } = await givenOfferWithNextCandidate();
  await expireOffer(offer.id);
  await offerSweeper.sweepOnce();
  assert.equal((await offerRow(offer)).status, "expired");

  const failure = new Error("lỗi giả lập của lượt quét");
  t.mock.method(offerRepository, "supersedeTakenSlotOffers", async () => {
    throw failure;
  });
  const consoleError = t.mock.method(console, "error", () => {});
  try {
    offerSweeper.startSweeper();
  } finally {
    await offerSweeper.stopSweeper();
  }
  const errorLogs = consoleError.mock.calls.map((call) => call.arguments);
  t.mock.restoreAll();

  assert.ok(errorLogs.some((args) => args.includes(failure)), "lượt lỗi phải được ghi log mức error (D-42)");
  assert.deepEqual(await request("/health"), { status: 200, body: { ok: true, service: "medbook" } });
});

// ---------- Bổ sung (AI đề xuất): ranh giới giao dịch và lock_timeout (R-07; D-24, D-49) ----------

test("R-07 D-24 the Engine is called with offer_expired only after both sweep transactions have committed and released their clients", async (t) => {
  const { slot, offer } = await givenOfferWithNextCandidate();
  await expireOffer(offer.id);
  const seen = [];
  // Không có yêu cầu nào khác đang chạy: số kết nối bị mượn khỏi pool bằng 0 khi lượt quét đã release kết nối của cả
  // hai giao dịch; một kết nối khác chỉ thấy trạng thái đã commit.
  t.mock.method(offerEngine, "handleSlotFreedAfterCommit", async ({ slotId, reason }) => {
    const checkedOutClients = pool.totalCount - pool.idleCount;
    const row = await pool.query("select status from appointment_offers where id = $1", [offer.id]);
    seen.push({ slotId, reason, checkedOutClients, offerStatus: row.rows[0].status });
    return null;
  });

  await offerSweeper.sweepOnce();
  t.mock.restoreAll();

  assert.deepEqual(seen, [{ slotId: slot.id, reason: EXPIRED_REASON, checkedOutClients: 0, offerStatus: "expired" }]);
});

test("D-49 R-07 a sweep blocked by a transaction holding the offer row gives up after SWEEP_LOCK_TIMEOUT_MS with lock_timeout, the offer stays pending, and the next sweep expires it", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  const { slot, huyEntry, offer } = await givenOfferWithNextCandidate();
  await expireOffer(offer.id);
  const engine = spyOnEngine(t);
  const lockTimeoutMs = offerSweeper.SWEEP_LOCK_TIMEOUT_MS;
  const blocker = await pool.connect();
  let sweeping = null;
  let outcome;
  let elapsedMs;
  try {
    await blocker.query("begin");
    await blocker.query("select id from appointment_offers where id = $1 for update", [offer.id]);
    const startedAt = Date.now();
    sweeping = offerSweeper.sweepOnce();
    outcome = await settleWithin(sweeping, lockTimeoutMs + LOCK_TIMEOUT_GRACE_MS);
    elapsedMs = Date.now() - startedAt;
  } finally {
    await blocker.query("rollback");
    blocker.release();
    if (sweeping) await sweeping.catch(() => null);
  }
  const blockedCalls = engineArgs(engine);
  t.mock.restoreAll();

  assert.notEqual(outcome.timedOut, true, "lượt quét không được treo quá lock_timeout");
  assert.equal(outcome.error && outcome.error.code, LOCK_NOT_AVAILABLE, String(outcome.error));
  assert.ok(elapsedMs >= lockTimeoutMs - LOCK_TIMEOUT_TOLERANCE_MS, `bỏ cuộc sau ${elapsedMs} ms, sớm hơn lock_timeout`);
  assert.deepEqual(blockedCalls, []);
  assert.equal((await offerRow(offer)).status, "pending", "đề xuất giữ pending, lượt sau thử lại");

  await offerSweeper.sweepOnce();
  assert.equal((await offerRow(offer)).status, "expired");
  await assertSinglePending(slot.id, huyEntry);
});

// ---------- T094: sweeper chỉ khởi động trong start() của server.js ----------

test("R-07 D-42 requiring server.js, as the test helpers do, does not start the sweeper: the process exits on its own", async () => {
  const run = spawnNode(["-e", `require(${JSON.stringify(SERVER_PATH)})`], childEnv({ DATABASE_URL: UNREACHABLE_DATABASE_URL }));
  const result = await settleWithin(run.exited, STARTUP_EXIT_TIMEOUT_MS);
  if (result.timedOut) {
    run.child.kill("SIGKILL");
    await run.exited;
  }

  assert.notEqual(result.timedOut, true, "tiến trình phải tự thoát: không có hẹn giờ của sweeper giữ nó lại");
  assert.equal(result.value.code, 0, run.output.stderr);
});

test("D-50 R-07 server.js start() runs the first sweep right after migrate and seed, without waiting one interval", { timeout: LOCK_TEST_TIMEOUT_MS }, async () => {
  const { slot, huyEntry, offer } = await givenOfferWithNextCandidate();
  await expireOffer(offer.id);

  const server = startServerProcess(childEnv({ OFFER_SWEEP_INTERVAL_SECONDS: String(MAX_SWEEP_INTERVAL_SECONDS) }));
  let status;
  try {
    assert.equal(await server.ready, true, server.output.stderr);
    status = await waitForOfferStatus(offer.id, "expired", FIRST_SWEEP_DEADLINE_MS);
    // Engine của tiến trình con chạy sau commit của bước expired: chờ cả đề xuất mới của S rồi mới dừng tiến trình,
    // để SIGTERM không cắt ngang giao dịch của Engine (AI đề xuất ở checkpoint sau Phase 11, sửa test chập chờn).
    await pollUntil(() => pendingOn(slot.id), (pending) => pending.length > 0, FIRST_SWEEP_DEADLINE_MS);
  } finally {
    await server.stop();
  }

  assert.equal(status, "expired", "lượt quét đầu tiên phải chạy ngay khi khởi động, không chờ 60 giây (D-50)");
  await assertSinglePending(slot.id, huyEntry);
  await assertInvariants();
});
