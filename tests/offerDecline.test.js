// Kiểm thử API-06 `POST /api/offers/:id/decline` (US-04 phần từ chối, CT-04; T069 đến T078): đề xuất pending của An do
// Offer Engine tạo bằng freeSlot, Huy là ứng viên kế tiếp; An từ chối qua HTTP thật trên CSDL kiểm thử riêng, đọc
// appointment_offers, slots, waiting_list_entries bằng SQL. Thứ tự theo plan.md F-W4, research.md R-13 (từ chối),
// thông báo lỗi theo contracts/offers.md API-06. Tên test bắt đầu bằng mã AC, MA, FR hoặc R. Slot đặt ở hôm nay +
// FUTURE_DAYS (giờ Asia/Ho_Chi_Minh); file tự bỏ OFFER_* của shell nên thời hạn phản hồi là mặc định 15 phút (D-33, L6).
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CONCURRENCY_ROUNDS,
  LOCK_TEST_TIMEOUT_MS,
  USERS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  HUNG_DETAILS,
  OFFER_FIELDS,
  pool,
  useIntegrationHooks,
  resetDatabase,
  addEntry,
  book,
  cancel,
  blockSlot,
  reopenSlot,
  acceptOffer,
  declineOffer,
  createSlotAt,
  slotStatus,
  closeEntry,
  freeSlot,
  expireOffer,
  setOfferStatus,
  listOffers,
  raceForSlotLock,
  changeOfferAfterLockedReread,
  assertInvariants,
} = require("./helpers/offerFixtures");

// L6 (checkpoint T042): Engine đọc process.env ở lần xét đầu và giữ kết quả; bỏ OFFER_* thừa hưởng từ shell.
delete process.env.OFFER_TTL_MINUTES;
delete process.env.OFFER_SWEEP_INTERVAL_SECONDS;

const { AN, LINH, HUY, NAM } = PATIENTS;
const { TIM_MACH } = SPECIALIZATIONS;
const { HUNG_TIM_MACH: HUNG, MAI_DA_LIEU: MAI } = DOCTORS;
const FUTURE_DAYS = 3;
const REOPENED = "slot_reopened";
const DECLINED_REASON = "offer_declined";
const DEFAULT_TTL_SECONDS = 15 * 60;
const MISSING_ID = 999999;
const OUT_OF_INT_RANGE_ID = "2147483648";
const ERRORS = Object.freeze({
  FORBIDDEN: "Không đủ quyền",
  NOT_FOUND: "Không tìm thấy đề xuất",
  NO_LONGER_VALID: "Đề xuất không còn hiệu lực",
  EXPIRED: "Đề xuất đã hết hạn",
  SLOT_UNAVAILABLE: "Khung giờ không còn khả dụng",
  OVERLAP: "Đã có lịch hẹn khác trùng giờ",
  SERVER: "Lỗi máy chủ",
});

useIntegrationHooks(test);

// ---------- Tiện ích chỉ dùng trong file này ----------

function slotAt(doctorId, startTime, endTime) {
  return createSlotAt({ doctorId, daysAhead: FUTURE_DAYS, startTime, endTime });
}

function entry(patientId, priority) {
  return addEntry({ patientId, specializationId: TIM_MACH, priority });
}

function errorOf(message) {
  return { error: message };
}

// An (urgent) và Huy (high) chờ Tim mạch; Engine tạo đề xuất pending cho An ở S (bác sĩ Hùng 09:00-09:30).
async function givenOfferWithNextCandidate() {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const anEntry = await entry(AN, "urgent");
  const huyEntry = await entry(HUY, "high");
  const offer = await freeSlot(slot.id, REOPENED);
  assert.ok(offer, "Engine phải tạo đề xuất cho An");
  assert.equal(offer.patientId, AN);
  return { slot, anEntry, huyEntry, offer };
}

async function offerRow(offer) {
  const row = (await listOffers(offer.slotId)).find((item) => item.id === offer.id);
  assert.ok(row, `không thấy đề xuất ${offer.id}`);
  return row;
}

async function pendingOn(slotId) {
  return (await listOffers(slotId)).filter((item) => item.status === "pending");
}

async function entryStatus(entryId) {
  const result = await pool.query("select status from waiting_list_entries where id = $1", [entryId]);
  return result.rows[0].status;
}

async function assertOfferStillPending(offer, label = "") {
  const row = await offerRow(offer);
  assert.equal(row.status, "pending", label);
  assert.equal(row.closedAt, null, label);
}

// S có đúng một đề xuất pending, gắn với mục chờ đã cho; trả đề xuất đó.
async function assertSinglePending(slotId, expectedEntry, label = "") {
  const pending = await pendingOn(slotId);
  assert.equal(pending.length, 1, `${label}slot ${slotId} phải có đúng một đề xuất pending`);
  assert.equal(pending[0].entryId, expectedEntry.id, label);
  return pending[0];
}

// Theo dõi lời gọi Engine sau commit của service (vẫn chạy bản gốc).
function spyOnEngine(t) {
  const offerEngine = require("../src/engine/offerEngine");
  return t.mock.method(offerEngine, "handleSlotFreedAfterCommit");
}

function engineArgs(spy) {
  return spy.mock.calls.map((call) => call.arguments[0]);
}

// ---------- T069: AC-4.1 ----------

test("AC-4.1 BR-08 FR-016 D-08 An declining returns 200 with the declined offer, Huy gets a new 15-minute offer for S and An stays on the waiting list", async () => {
  const { slot, anEntry, huyEntry, offer } = await givenOfferWithNextCandidate();

  const result = await declineOffer(offer.id);

  assert.equal(result.status, 200, JSON.stringify(result.body));
  const declined = result.body.data;
  assert.deepEqual(Object.keys(declined).sort(), [...OFFER_FIELDS].sort());
  const row = await offerRow(offer);
  assert.deepEqual(declined, {
    id: offer.id,
    status: "declined",
    supersededReason: null,
    slotId: slot.id,
    doctorId: HUNG,
    ...HUNG_DETAILS,
    date: slot.date,
    startTime: slot.startTime.slice(0, 5),
    endTime: slot.endTime.slice(0, 5),
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    remainingSeconds: 0,
    appointmentId: null,
  });
  assert.ok(row.closedAt instanceof Date, "đề xuất declined phải có closed_at");
  const huyOffer = await assertSinglePending(slot.id, huyEntry);
  assert.equal(huyOffer.ttlSeconds, DEFAULT_TTL_SECONDS);
  assert.equal(await entryStatus(anEntry.id), "active");
  assert.equal(await slotStatus(slot.id), "available");
  await assertInvariants();
});

// ---------- T070: AC-4.1 đồng thời, hai yêu cầu từ chối cùng lúc ----------

test("AC-4.1 BR-05 two concurrent declines by An: one 200, the other 409 Đề xuất không còn hiệu lực, and S has exactly one new pending offer for Huy", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    const label = `vòng ${round}: `;
    await resetDatabase();
    const { slot, huyEntry, offer } = await givenOfferWithNextCandidate();
    const declining = () => declineOffer(offer.id);

    const [first, second] = await raceForSlotLock(t, declining, declining);
    t.mock.restoreAll();

    assert.equal(first.status, 200, `${label}${JSON.stringify(first.body)}`);
    assert.equal(first.body.data.status, "declined", label);
    assert.deepEqual(second, { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) }, label);
    assert.equal((await offerRow(offer)).status, "declined", label);
    await assertSinglePending(slot.id, huyEntry, label);
    await assertInvariants();
  }
});

// ---------- T071: AC-4.2, D-38 ----------

test("AC-4.2 BR-03 e BR-08 D-08 after An declines S, S freed again when Huy accepts then cancels is not offered to An, while An still gets another Tim mạch slot", async () => {
  const { slot, anEntry, huyEntry, offer } = await givenOfferWithNextCandidate();
  assert.equal((await declineOffer(offer.id)).status, 200);
  const huyOffer = await assertSinglePending(slot.id, huyEntry);
  const accepted = await acceptOffer(huyOffer.id, { userId: USERS.HUY });
  assert.equal(accepted.status, 200, JSON.stringify(accepted.body));
  // Nam (normal) là đối chứng, cho thấy Engine có chạy và bỏ qua An (BR-03 e) lẫn Huy (mục đã fulfilled, BR-03 a).
  const namEntry = await entry(NAM, "normal");

  await cancel(accepted.body.data.appointment.id, USERS.HUY);

  await assertSinglePending(slot.id, namEntry);
  const anOffersOnS = (await listOffers(slot.id)).filter((item) => item.patientId === AN);
  assert.deepEqual(
    anOffersOnS.map((item) => item.status),
    ["declined"],
  );
  const other = await slotAt(HUNG, "11:00", "11:30");
  const anOther = await freeSlot(other.id, REOPENED);
  assert.ok(anOther, "An vẫn là ứng viên cho slot Tim mạch khác");
  assert.equal(anOther.entryId, anEntry.id);
  await assertInvariants();
});

test("AC-4.2 D-38 BR-03 e an entry removed and added back after declining S still does not get S again", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const anEntry = await entry(AN, "urgent");
  const offer = await freeSlot(slot.id, REOPENED);
  assert.equal((await declineOffer(offer.id)).status, 200);
  assert.deepEqual(await pendingOn(slot.id), []);
  // Đóng mục bằng SQL kèm closed_at (API-03 làm ở Phase 11), rồi nhân viên thêm An lại qua API-01.
  await closeEntry(anEntry.id, "removed");
  const anAgain = await entry(AN, "urgent");
  const huyEntry = await entry(HUY, "normal");

  await blockSlot(slot.id);
  await reopenSlot(slot.id);

  await assertSinglePending(slot.id, huyEntry);
  const anOffersOnS = (await listOffers(slot.id)).filter((item) => item.patientId === AN);
  assert.deepEqual(
    anOffersOnS.map((item) => [item.entryId, item.status]),
    [[anEntry.id, "declined"]],
  );
  assert.equal(await entryStatus(anAgain.id), "active");
  await assertInvariants();
});

// ---------- T072: AC-4.8 ----------

test("AC-4.8 BR-08 FR-020 declining an offer that is expired, accepted or declined gets 409 Đề xuất không còn hiệu lực and nothing changes", async () => {
  for (const status of ["expired", "accepted", "declined"]) {
    await resetDatabase();
    const { slot, offer } = await givenOfferWithNextCandidate();
    if (status === "expired") {
      await setOfferStatus(offer.id, "expired");
    } else {
      const respond = status === "accepted" ? acceptOffer : declineOffer;
      assert.equal((await respond(offer.id)).status, 200, status);
    }
    const before = await listOffers(slot.id);

    const result = await declineOffer(offer.id);

    assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) }, status);
    assert.deepEqual(await listOffers(slot.id), before, status);
  }
});

// ---------- T073: AC-4.9 (vế từ chối) ----------

test("AC-4.9 BR-10 FR-032 D-34 declining after Linh booked S gets 409 Khung giờ không còn khả dụng, the offer becomes superseded (slot_taken), Huy gets nothing and the Engine is not called", async (t) => {
  const { slot, anEntry, offer } = await givenOfferWithNextCandidate();
  await book(LINH, slot.id);
  const engineCalls = spyOnEngine(t);

  const result = await declineOffer(offer.id);
  const calls = engineArgs(engineCalls);
  t.mock.restoreAll();

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.SLOT_UNAVAILABLE) });
  const row = await offerRow(offer);
  assert.equal(row.status, "superseded");
  assert.equal(row.supersededReason, "slot_taken");
  assert.ok(row.closedAt instanceof Date);
  assert.deepEqual(
    (await listOffers(slot.id)).map((item) => item.id),
    [offer.id],
    "Huy không được nhận đề xuất",
  );
  assert.equal(await entryStatus(anEntry.id), "active");
  assert.deepEqual(calls, []);
  await assertInvariants();
});

// ---------- T074: AC-4.10 (vế phản hồi) ----------

async function assertSupersededOfferRejectsResponses(offer) {
  const before = await offerRow(offer);
  assert.equal(before.status, "superseded");
  for (const [label, respond] of [["chấp nhận", acceptOffer], ["từ chối", declineOffer]]) {
    const result = await respond(offer.id);
    assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) }, label);
  }
  assert.deepEqual(await offerRow(offer), before);
}

test("AC-4.10 FR-014 FR-032 D-34 accepting or declining an offer superseded because S was booked gets 409 Đề xuất không còn hiệu lực and status and reason stay unchanged", async () => {
  const { slot, offer } = await givenOfferWithNextCandidate();
  await book(LINH, slot.id);
  assert.equal((await declineOffer(offer.id)).status, 409);
  assert.equal((await offerRow(offer)).supersededReason, "slot_taken");

  await assertSupersededOfferRejectsResponses(offer);
});

test("AC-4.10 D-35 accepting or declining an offer superseded because the entry was removed gets 409 Đề xuất không còn hiệu lực and status and reason stay unchanged", async () => {
  const { anEntry, offer } = await givenOfferWithNextCandidate();
  // Trạng thái sau khi gỡ mục chờ (D-29) dựng bằng SQL; luồng gỡ thật là API-03 (Phase 11).
  await setOfferStatus(offer.id, "superseded", { supersededReason: "entry_removed" });
  await closeEntry(anEntry.id, "removed");

  await assertSupersededOfferRejectsResponses(offer);
  assert.equal((await offerRow(offer)).supersededReason, "entry_removed");
});

// ---------- T075: AC-3.7, AC-3.9 (vế từ chối) ----------

test("AC-3.7 AC-3.9 BR-14 FR-021 Linh or a staff member declining An's offer gets 403 Không đủ quyền, the offer stays pending and the Engine is not called", async (t) => {
  const { slot, offer } = await givenOfferWithNextCandidate();
  const engineCalls = spyOnEngine(t);

  for (const userId of [USERS.LINH, USERS.MAI_STAFF]) {
    const result = await declineOffer(offer.id, { userId });
    assert.deepEqual(result, { status: 403, body: errorOf(ERRORS.FORBIDDEN) }, `người gọi ${userId}`);
  }
  const calls = engineArgs(engineCalls);
  t.mock.restoreAll();

  assert.deepEqual(calls, []);
  await assertOfferStillPending(offer);
  assert.deepEqual(
    (await pendingOn(slot.id)).map((item) => item.id),
    [offer.id],
  );
});

// ---------- T076: AC-3.12 (vế từ chối) ----------

test("AC-3.12 FR-027 D-27 after an accept refused for an overlapping appointment, An can still decline: the offer becomes declined and Huy gets the next offer", async () => {
  const { slot, huyEntry, offer } = await givenOfferWithNextCandidate();
  await book(AN, (await slotAt(MAI, "09:15", "09:45")).id);
  assert.deepEqual(await acceptOffer(offer.id), { status: 409, body: errorOf(ERRORS.OVERLAP) });

  const result = await declineOffer(offer.id);

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.data.status, "declined");
  await assertSinglePending(slot.id, huyEntry);
  await assertInvariants();
});

// ---------- T077: MA-04 vế API-06, FR-025 ----------

test("MA-04 D-44 an unknown, partly numeric, non-numeric or out-of-range offer id gets 404 Không tìm thấy đề xuất and nothing changes", async () => {
  const { slot, offer } = await givenOfferWithNextCandidate();
  const before = await listOffers(slot.id);

  for (const offerId of [MISSING_ID, "12abc", "abc", OUT_OF_INT_RANGE_ID]) {
    const result = await declineOffer(offerId);
    assert.deepEqual(result, { status: 404, body: errorOf(ERRORS.NOT_FOUND) }, `mã ${offerId}`);
  }
  assert.deepEqual(await listOffers(slot.id), before);
  await assertOfferStillPending(offer);
});

// Checkpoint T082 (F1): Express báo URIError (400) khi không giải mã được tham số đường dẫn; hợp đồng là 404.
test("MA-04 D-44 an offer id that cannot be URL-decoded (%E0) gets 404 Không tìm thấy đề xuất, the offer stays pending and the Engine is not called", async (t) => {
  const { slot, offer } = await givenOfferWithNextCandidate();
  const before = await listOffers(slot.id);
  const engineCalls = spyOnEngine(t);

  const result = await declineOffer("%E0");
  const calls = engineArgs(engineCalls);
  t.mock.restoreAll();

  assert.deepEqual(result, { status: 404, body: errorOf(ERRORS.NOT_FOUND) });
  assert.deepEqual(calls, []);
  assert.deepEqual(await listOffers(slot.id), before);
  await assertOfferStillPending(offer);
});

test("MA-04 FR-018 declining a pending offer past its deadline gets 409 Đề xuất đã hết hạn, also after S was booked meanwhile, and the offer stays pending", async () => {
  const { slot, offer } = await givenOfferWithNextCandidate();
  await expireOffer(offer.id);

  assert.deepEqual(await declineOffer(offer.id), { status: 409, body: errorOf(ERRORS.EXPIRED) });
  assert.deepEqual(await pendingOn(slot.id).then((rows) => rows.map((item) => item.id)), [offer.id]);

  await book(LINH, slot.id);
  assert.deepEqual(await declineOffer(offer.id), { status: 409, body: errorOf(ERRORS.EXPIRED) }, "slot đã có chủ");
  await assertOfferStillPending(offer);
  assert.equal((await offerRow(offer)).supersededReason, null);
});

test("FR-025 R-09 an unexpected failure inside the decline transaction gets 500 Lỗi máy chủ without database details, the offer stays pending and the Engine is not called", async (t) => {
  const slotRepository = require("../src/repositories/slotRepository");
  const { slot, offer } = await givenOfferWithNextCandidate();
  const before = await listOffers(slot.id);
  t.mock.method(slotRepository, "findForUpdate", async () => {
    throw new Error('relation "slots" does not exist');
  });
  t.mock.method(console, "error", () => {});
  const engineCalls = spyOnEngine(t);

  const result = await declineOffer(offer.id);
  const calls = engineArgs(engineCalls);
  t.mock.restoreAll();

  assert.deepEqual(result, { status: 500, body: errorOf(ERRORS.SERVER) });
  assert.deepEqual(calls, []);
  assert.deepEqual(await listOffers(slot.id), before);
});

// ---------- T078: FR-024 lỗi Engine sau từ chối (D-32) ----------

// Một lời gọi console.error mang đúng slotId, reason và lỗi gốc của Engine.
function assertEngineFailureLogged(loggedCalls, { slotId, reason, failure }) {
  const isLogged = loggedCalls.some(
    (args) => args.some((arg) => arg && arg.slotId === slotId && arg.reason === reason) && args.includes(failure),
  );
  assert.ok(isLogged, `console.error phải ghi lỗi Engine kèm slotId ${slotId} và reason ${reason}`);
}

test("FR-024 D-32 an Engine failure after the decline commit keeps the 200 declined response and logs slotId and reason offer_declined", async (t) => {
  const offerRepository = require("../src/repositories/offerRepository");
  const { slot, offer } = await givenOfferWithNextCandidate();
  const failure = new Error("giả lập lỗi CSDL khi chọn ứng viên");
  t.mock.method(offerRepository, "findTopCandidate", async () => {
    throw failure;
  });
  const logged = t.mock.method(console, "error", () => {});

  const result = await declineOffer(offer.id);
  const loggedCalls = logged.mock.calls.map((call) => call.arguments);
  t.mock.restoreAll();

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.data.status, "declined");
  assert.equal((await offerRow(offer)).status, "declined");
  assert.deepEqual(await pendingOn(slot.id), []);
  assert.equal(await slotStatus(slot.id), "available");
  assertEngineFailureLogged(loggedCalls, { slotId: slot.id, reason: DECLINED_REASON, failure });
});

// ---------- Checkpoint T082 (F2): Engine vẫn chạy khi đọc phản hồi sau commit lỗi ----------

test("FR-024 R-03 D-32 when reading the decline response fails after commit the Engine still runs once with offer_declined, the response is 500 Lỗi máy chủ and the declined state is kept", async (t) => {
  const offerRepository = require("../src/repositories/offerRepository");
  const { slot, huyEntry, offer } = await givenOfferWithNextCandidate();
  const findById = t.mock.method(offerRepository, "findById");
  findById.mock.mockImplementationOnce(async () => {
    throw new Error("giả lập lỗi đọc phản hồi sau commit");
  });
  t.mock.method(console, "error", () => {});
  const engineCalls = spyOnEngine(t);

  const result = await declineOffer(offer.id);
  const calls = engineArgs(engineCalls);
  t.mock.restoreAll();

  assert.deepEqual(result, { status: 500, body: errorOf(ERRORS.SERVER) });
  assert.deepEqual(calls, [{ slotId: slot.id, reason: DECLINED_REASON }]);
  assert.equal((await offerRow(offer)).status, "declined");
  await assertSinglePending(slot.id, huyEntry);
  await assertInvariants();
});

// ---------- Bổ sung (AI đề xuất): Engine chỉ được gọi sau commit và release (FR-016, R-03, ADR-008 ràng buộc 1) ----------

test("FR-016 R-03 D-32 the Engine is called once with offer_declined only after the decline transaction has committed and released its client", async (t) => {
  const offerEngine = require("../src/engine/offerEngine");
  const { slot, offer } = await givenOfferWithNextCandidate();
  const seen = [];
  // Không có yêu cầu nào khác đang chạy: số kết nối bị mượn khỏi pool bằng 0 khi service đã release kết nối của giao
  // dịch; một kết nối khác chỉ thấy trạng thái đã commit.
  t.mock.method(offerEngine, "handleSlotFreedAfterCommit", async ({ slotId, reason }) => {
    const checkedOutClients = pool.totalCount - pool.idleCount;
    const row = await pool.query("select status from appointment_offers where id = $1", [offer.id]);
    seen.push({ slotId, reason, checkedOutClients, offerStatus: row.rows[0].status });
    return null;
  });

  const result = await declineOffer(offer.id);
  t.mock.restoreAll();

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.deepEqual(seen, [{ slotId: slot.id, reason: DECLINED_REASON, checkedOutClients: 0, offerStatus: "declined" }]);
});

// ---------- Thứ tự kiểm tra của API-06 (contracts/offers.md: vai trò, tồn tại, quyền sở hữu, trạng thái, hạn, slot) ----

test("AC-3.9 MA-04 API-06 checks the role first, then existence, then ownership, then state before expiry", async () => {
  const { offer } = await givenOfferWithNextCandidate();
  const cases = [
    ["nhân viên, mã không tồn tại", MISSING_ID, USERS.MAI_STAFF, 403, ERRORS.FORBIDDEN],
    ["Linh, mã không tồn tại", MISSING_ID, USERS.LINH, 404, ERRORS.NOT_FOUND],
    ["Linh, đề xuất pending của An", offer.id, USERS.LINH, 403, ERRORS.FORBIDDEN],
  ];
  for (const [label, offerId, userId, status, message] of cases) {
    assert.deepEqual(await declineOffer(offerId, { userId }), { status, body: errorOf(message) }, label);
  }

  // Đề xuất vừa quá hạn vừa đã ở trạng thái cuối: người khác nhận 403, chủ sở hữu nhận lỗi trạng thái trước lỗi hạn.
  await expireOffer(offer.id);
  await setOfferStatus(offer.id, "expired");
  assert.deepEqual(await declineOffer(offer.id, { userId: USERS.LINH }), { status: 403, body: errorOf(ERRORS.FORBIDDEN) });
  assert.deepEqual(await declineOffer(offer.id), { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) });
});

// ---------- Bổ sung (AI đề xuất): R-13 bước 4 khi từ chối ----------

test("FR-020 R-13 on decline the locked re-read keeps the offer row until commit: a concurrent conditional status change without the slot lock waits and updates nothing", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  const { slot, huyEntry, offer } = await givenOfferWithNextCandidate();
  const changedRows = changeOfferAfterLockedReread(t);

  const result = await declineOffer(offer.id);
  const rowCount = await changedRows();
  t.mock.restoreAll();

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(rowCount, 0, "câu đổi trạng thái chạy song song không được đổi đề xuất đã từ chối");
  assert.equal((await offerRow(offer)).status, "declined");
  await assertSinglePending(slot.id, huyEntry);
});
