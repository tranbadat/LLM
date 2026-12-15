// Kiểm thử API-05 `POST /api/offers/:id/accept` (US-03, CT-04; T054 đến T063, T142): đề xuất pending của An do Offer
// Engine tạo bằng freeSlot, An chấp nhận qua HTTP thật trên CSDL kiểm thử riêng; đọc appointment_offers, appointments,
// slots, waiting_list_entries bằng SQL. Thứ tự giao dịch theo research.md R-13 và plan.md F-W3; thông báo lỗi theo
// contracts/offers.md. Tên test bắt đầu bằng mã AC, FR hoặc R. Slot đặt ở hôm nay + FUTURE_DAYS (giờ Asia/Ho_Chi_Minh)
// để đủ lead time; file tự bỏ OFFER_* của shell nên thời hạn phản hồi là mặc định 15 phút (D-33, L6).
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CONCURRENCY_ROUNDS,
  LOCK_TEST_TIMEOUT_MS,
  APP_TIME_ZONE,
  USERS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  HUNG_DETAILS,
  OFFER_FIELDS,
  pool,
  useIntegrationHooks,
  resetDatabase,
  request,
  addEntry,
  book,
  cancel,
  confirmAppointment,
  blockSlot,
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

const { AN, LINH } = PATIENTS;
const { TIM_MACH } = SPECIALIZATIONS;
const { HUNG_TIM_MACH: HUNG, MAI_DA_LIEU: MAI } = DOCTORS;
const FUTURE_DAYS = 3;
const REOPENED = "slot_reopened";
const MISSING_ID = 999999;
const OUT_OF_INT_RANGE_ID = "2147483648";
const FINAL_STATUSES = ["accepted", "declined", "expired", "superseded"];
// Giờ bắt đầu mới của S trong FR-033: lùi một giờ so với hiện tại (giờ Asia/Ho_Chi_Minh).
const STARTED_MINUTES_AGO = 60;
// Cặp biên của FR-033 (checkpoint T082, F3): S bắt đầu sau khoảng 5 phút nữa, hoặc đã bắt đầu 1 phút trước.
const SOON_START_MINUTES = 5;
const JUST_STARTED_MINUTES = 1;
// I-W7 chỉ bảo đảm tại thời điểm tạo đề xuất; test đổi giờ S sau đó nên bỏ qua I-W7 (data-model.md I-W7, R-26).
const RESCHEDULED_REASON = "R-26: S được đổi giờ sau khi đề xuất được tạo, I-W7 chỉ bảo đảm tại thời điểm tạo";
const ERRORS = Object.freeze({
  FORBIDDEN: "Không đủ quyền",
  NOT_FOUND: "Không tìm thấy đề xuất",
  NO_LONGER_VALID: "Đề xuất không còn hiệu lực",
  EXPIRED: "Đề xuất đã hết hạn",
  SLOT_UNAVAILABLE: "Khung giờ không còn khả dụng",
  OVERLAP: "Đã có lịch hẹn khác trùng giờ",
  MISSING_TYPE: "Thiếu type",
  INVALID_TYPE: "Hình thức khám không hợp lệ",
  SERVER: "Lỗi máy chủ",
  SLOT_ALREADY_BOOKED: "Khung giờ đã được đặt",
});

useIntegrationHooks(test);

// ---------- Tiện ích chỉ dùng trong file này ----------

function slotAt(doctorId, startTime, endTime) {
  return createSlotAt({ doctorId, daysAhead: FUTURE_DAYS, startTime, endTime });
}

function errorOf(message) {
  return { error: message };
}

// An (urgent, Tim mạch) có đề xuất pending do Engine tạo cho S (bác sĩ Hùng, 09:00-09:30 mặc định).
async function givenPendingOffer({ startTime = "09:00", endTime = "09:30" } = {}) {
  const slot = await slotAt(HUNG, startTime, endTime);
  const anEntry = await addEntry({ patientId: AN, specializationId: TIM_MACH, priority: "urgent" });
  const offer = await freeSlot(slot.id, REOPENED);
  assert.ok(offer, "Engine phải tạo đề xuất cho An");
  assert.equal(offer.patientId, AN);
  return { slot, anEntry, offer };
}

async function offerRow(offer) {
  const row = (await listOffers(offer.slotId)).find((item) => item.id === offer.id);
  assert.ok(row, `không thấy đề xuất ${offer.id}`);
  return row;
}

async function assertOfferStillPending(offer, label = "") {
  const row = await offerRow(offer);
  assert.equal(row.status, "pending", label);
  assert.equal(row.closedAt, null, label);
  assert.equal(row.appointmentId, null, label);
}

async function appointmentsOn(slotId) {
  const result = await pool.query(
    "select id, patient_id as \"patientId\", status, type from appointments where slot_id = $1 order by id",
    [slotId],
  );
  return result.rows;
}

async function entryRow(entryId) {
  const result = await pool.query(
    "select status, closed_at as \"closedAt\" from waiting_list_entries where id = $1",
    [entryId],
  );
  return result.rows[0];
}

async function myAppointments(userId) {
  const result = await request("/api/my-appointments", { userId });
  assert.equal(result.status, 200);
  return result.body.data;
}

function bookRaw(patientUserId, slotId) {
  return request("/api/appointments", {
    method: "POST",
    userId: patientUserId,
    body: { slotId, type: "in_person" },
  });
}

function blockRaw(slotId) {
  return request(`/api/slots/${slotId}`, { method: "PUT", userId: USERS.MAI_STAFF, body: { status: "booked" } });
}

// Đối tượng Đề xuất đúng các trường của hợp đồng, khớp dòng trong CSDL và thông tin slot.
async function assertOfferObject(actual, { offer, slot }) {
  assert.deepEqual(Object.keys(actual).sort(), [...OFFER_FIELDS].sort());
  const row = await offerRow(offer);
  assert.deepEqual(actual, {
    id: offer.id,
    status: row.status,
    supersededReason: row.supersededReason,
    slotId: slot.id,
    doctorId: HUNG,
    ...HUNG_DETAILS,
    date: slot.date,
    startTime: slot.startTime.slice(0, 5),
    endTime: slot.endTime.slice(0, 5),
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    remainingSeconds: 0,
    appointmentId: row.appointmentId,
  });
}

// Mọi dữ liệu mà một thao tác chấp nhận bị từ chối không được đổi (AC-3.8 "dữ liệu không thay đổi").
async function snapshot(slotId, entryId) {
  return {
    offers: await listOffers(slotId),
    appointments: await appointmentsOn(slotId),
    slotStatus: await slotStatus(slotId),
    entry: await entryRow(entryId),
  };
}

// ---------- T054: AC-3.1, AC-3.10 ----------

async function assertAcceptedAs(type) {
  const { slot, anEntry, offer } = await givenPendingOffer();
  const bookedBefore = await book(PATIENTS.HUY, (await slotAt(MAI, "15:00", "15:30")).id);

  const result = await acceptOffer(offer.id, { body: { type } });

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.deepEqual(Object.keys(result.body.data).sort(), ["appointment", "offer"]);
  const { offer: accepted, appointment } = result.body.data;
  // Lịch hẹn đúng hình dạng đối tượng lịch hẹn hiện có (05-api.md §2), như ở GET /api/my-appointments.
  assert.deepEqual(Object.keys(appointment).sort(), Object.keys(bookedBefore).sort());
  assert.equal(appointment.status, "booked");
  assert.equal(appointment.type, type);
  assert.equal(appointment.patientId, AN);
  assert.equal(appointment.slotId, slot.id);
  assert.deepEqual((await myAppointments(USERS.AN)).find((item) => item.id === appointment.id), appointment);
  assert.equal(accepted.status, "accepted");
  assert.equal(accepted.appointmentId, appointment.id);
  await assertOfferObject(accepted, { offer, slot });
  assert.equal(await slotStatus(slot.id), "booked");
  const entry = await entryRow(anEntry.id);
  assert.equal(entry.status, "fulfilled");
  assert.ok(entry.closedAt instanceof Date, "mục chờ fulfilled phải có closed_at");
  const stillPending = (await listOffers(slot.id)).filter((item) => item.status === "pending");
  assert.deepEqual(stillPending, []);
  await assertInvariants();
}

test("AC-3.1 BR-07 FR-015 An accepting in person books S atomically: appointment booked, S booked, entry fulfilled, offer accepted", async () => {
  await assertAcceptedAs("in_person");
});

test("AC-3.10 FR-026 D-26 accepting with online gives the same result and an online appointment", async () => {
  await assertAcceptedAs("online");
});

// ---------- T055: AC-3.2, AC-3.3 ----------

async function assertSupersededBecauseSlotTaken({ slot, anEntry, offer }) {
  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.SLOT_UNAVAILABLE) });
  const row = await offerRow(offer);
  assert.equal(row.status, "superseded");
  assert.equal(row.supersededReason, "slot_taken");
  assert.ok(row.closedAt instanceof Date);
  assert.equal(row.appointmentId, null);
  assert.ok(!(await appointmentsOn(slot.id)).some((item) => item.patientId === AN), "không có lịch hẹn cho An");
  assert.equal((await entryRow(anEntry.id)).status, "active");
  assert.equal(await slotStatus(slot.id), "booked");
  await assertInvariants();
}

test("AC-3.2 BR-10 FR-019 FR-032 D-34 when Linh has already booked S, An's accept gets 409 Khung giờ không còn khả dụng and the offer becomes superseded (slot_taken)", async () => {
  const given = await givenPendingOffer();
  const linhBooking = await book(LINH, given.slot.id);

  await assertSupersededBecauseSlotTaken(given);

  // Lịch của Linh không đổi (dữ liệu mẫu còn lịch khác của Linh nên so theo mã).
  assert.deepEqual((await myAppointments(USERS.LINH)).find((item) => item.id === linhBooking.id), linhBooking);
});

test("AC-3.3 BR-10 D-18 when staff has blocked S, An's accept gets 409 Khung giờ không còn khả dụng and the offer becomes superseded (slot_taken)", async () => {
  const given = await givenPendingOffer();
  await blockSlot(given.slot.id);

  await assertSupersededBecauseSlotTaken(given);

  assert.deepEqual(await appointmentsOn(given.slot.id), []);
});

// ---------- T056: AC-3.4 đồng thời chấp nhận và đặt trực tiếp ----------

test("AC-3.4 BR-10 HT-BR-07 HT-BR-08 An accepting while Linh books S at the same moment: exactly one wins, S has one active appointment, no 500", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    const label = `vòng ${round}: `;
    await resetDatabase();
    const { slot, anEntry, offer } = await givenPendingOffer();
    // Vòng chẵn An khóa slot trước, vòng lẻ Linh khóa trước; xen kẽ được ép bằng hàng rào (raceForSlotLock).
    const isAcceptFirst = round % 2 === 0;
    const accepting = () => acceptOffer(offer.id);
    const booking = () => bookRaw(USERS.LINH, slot.id);

    const [first, second] = await raceForSlotLock(t, isAcceptFirst ? accepting : booking, isAcceptFirst ? booking : accepting);
    t.mock.restoreAll();

    const [accepted, booked] = isAcceptFirst ? [first, second] : [second, first];
    const row = await offerRow(offer);
    const active = (await appointmentsOn(slot.id)).filter((item) => ["booked", "confirmed"].includes(item.status));
    assert.equal(active.length, 1, `${label}S phải có đúng một lịch hẹn đang hoạt động`);
    if (isAcceptFirst) {
      assert.equal(accepted.status, 200, `${label}${JSON.stringify(accepted.body)}`);
      assert.deepEqual(booked, { status: 409, body: errorOf(ERRORS.SLOT_ALREADY_BOOKED) }, label);
      assert.equal(row.status, "accepted", label);
      assert.equal(active[0].patientId, AN, label);
    } else {
      assert.equal(booked.status, 201, `${label}${JSON.stringify(booked.body)}`);
      assert.deepEqual(accepted, { status: 409, body: errorOf(ERRORS.SLOT_UNAVAILABLE) }, label);
      assert.equal(row.status, "superseded", label);
      assert.equal(row.supersededReason, "slot_taken", label);
      assert.equal(active[0].patientId, LINH, label);
      assert.equal((await entryRow(anEntry.id)).status, "active", label);
    }
    await assertInvariants();
  }
});

// ---------- T057: AC-3.5 hai yêu cầu chấp nhận cùng lúc ----------

test("AC-3.5 BR-07 R-13 two concurrent accepts by An create exactly one appointment, the other gets 409 Đề xuất không còn hiệu lực and the offer stays accepted", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    const label = `vòng ${round}: `;
    await resetDatabase();
    const { slot, offer } = await givenPendingOffer();
    const accepting = () => acceptOffer(offer.id);

    const [first, second] = await raceForSlotLock(t, accepting, accepting);
    t.mock.restoreAll();

    assert.equal(first.status, 200, `${label}${JSON.stringify(first.body)}`);
    assert.deepEqual(second, { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) }, label);
    assert.equal((await appointmentsOn(slot.id)).length, 1, label);
    const row = await offerRow(offer);
    assert.equal(row.status, "accepted", label);
    assert.equal(row.supersededReason, null, label);
    assert.equal(row.appointmentId, first.body.data.appointment.id, label);
    await assertInvariants();
  }
});

// ---------- T058: AC-3.3 với D-37, chặn giờ cùng lúc chấp nhận ----------

test("AC-3.3 D-37 staff blocking S while An accepts gives a consistent outcome every round, without 500 or deadlock", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    const label = `vòng ${round}: `;
    await resetDatabase();
    const { slot, offer } = await givenPendingOffer();
    const isAcceptFirst = round % 2 === 0;
    const accepting = () => acceptOffer(offer.id);
    const blocking = () => blockRaw(slot.id);

    const [first, second] = await raceForSlotLock(t, isAcceptFirst ? accepting : blocking, isAcceptFirst ? blocking : accepting);
    t.mock.restoreAll();

    const [accepted, blocked] = isAcceptFirst ? [first, second] : [second, first];
    assert.equal(blocked.status, 200, `${label}${JSON.stringify(blocked.body)}`);
    assert.equal(await slotStatus(slot.id), "booked", label);
    const row = await offerRow(offer);
    const anAppointments = (await appointmentsOn(slot.id)).filter((item) => item.patientId === AN);
    if (isAcceptFirst) {
      assert.equal(accepted.status, 200, `${label}${JSON.stringify(accepted.body)}`);
      assert.equal(row.status, "accepted", label);
      assert.equal(anAppointments.length, 1, label);
    } else {
      assert.deepEqual(accepted, { status: 409, body: errorOf(ERRORS.SLOT_UNAVAILABLE) }, label);
      assert.equal(row.status, "superseded", label);
      assert.equal(row.supersededReason, "slot_taken", label);
      assert.deepEqual(anAppointments, [], label);
    }
    await assertInvariants();
  }
});

// ---------- Bổ sung (AI đề xuất, viết sau khi xanh): R-13 bước 4 giữ khóa dòng đề xuất ----------

test("AC-4.6 R-13 the locked re-read keeps the offer row until commit: a concurrent conditional status change without the slot lock waits, the accept wins and the change updates nothing", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  const { slot, offer } = await givenPendingOffer();
  const changedRows = changeOfferAfterLockedReread(t);

  const result = await acceptOffer(offer.id);
  const rowCount = await changedRows();
  t.mock.restoreAll();

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(rowCount, 0, "câu đổi trạng thái chạy song song không được đổi đề xuất đã chấp nhận");
  assert.equal((await offerRow(offer)).status, "accepted");
  assert.equal(await slotStatus(slot.id), "booked");
  await assertInvariants();
});

// ---------- T059: AC-3.6 ----------

test("AC-3.6 BR-06 BR-09 FR-018 accepting after the deadline, before any sweep, gets 409 Đề xuất đã hết hạn and creates nothing", async () => {
  const { slot, offer } = await givenPendingOffer();
  await expireOffer(offer.id);

  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.EXPIRED) });
  assert.deepEqual(await appointmentsOn(slot.id), []);
  await assertOfferStillPending(offer);
  assert.equal(await slotStatus(slot.id), "available");
});

// ---------- T060: AC-3.7, AC-3.9 (vế chấp nhận) ----------

test("AC-3.7 AC-3.9 BR-14 FR-021 D-22 Linh or a staff member accepting An's offer gets 403 Không đủ quyền with only an error field, and the offer stays pending", async () => {
  const { slot, offer } = await givenPendingOffer();

  for (const userId of [USERS.LINH, USERS.MAI_STAFF]) {
    const result = await acceptOffer(offer.id, { userId });
    assert.deepEqual(result, { status: 403, body: errorOf(ERRORS.FORBIDDEN) }, `người gọi ${userId}`);
  }
  assert.deepEqual(await appointmentsOn(slot.id), []);
  await assertOfferStillPending(offer);
});

// ---------- T061: AC-3.8, FR-025 ----------

test("AC-3.8 FR-020 an unknown, non-numeric, partly numeric or out-of-range offer id gets 404 Không tìm thấy đề xuất and nothing changes", async () => {
  const { slot, anEntry, offer } = await givenPendingOffer();
  const before = await snapshot(slot.id, anEntry.id);

  for (const offerId of [MISSING_ID, "abc", "12abc", OUT_OF_INT_RANGE_ID]) {
    const result = await acceptOffer(offerId);
    assert.deepEqual(result, { status: 404, body: errorOf(ERRORS.NOT_FOUND) }, `mã ${offerId}`);
  }
  assert.deepEqual(await snapshot(slot.id, anEntry.id), before);
  await assertOfferStillPending(offer);
});

// Checkpoint T082 (F1): Express báo URIError (400) khi không giải mã được tham số đường dẫn; hợp đồng là 404.
test("AC-3.8 D-44 an offer id that cannot be URL-decoded (%E0) gets 404 Không tìm thấy đề xuất and nothing changes", async () => {
  const { slot, anEntry, offer } = await givenPendingOffer();
  const before = await snapshot(slot.id, anEntry.id);

  const result = await acceptOffer("%E0");

  assert.deepEqual(result, { status: 404, body: errorOf(ERRORS.NOT_FOUND) });
  assert.deepEqual(await snapshot(slot.id, anEntry.id), before);
  await assertOfferStillPending(offer);
});

test("AC-3.8 BR-07 FR-020 accepting an offer that is accepted, declined, expired or superseded gets 409 Đề xuất không còn hiệu lực and nothing changes", async () => {
  for (const status of FINAL_STATUSES) {
    await resetDatabase();
    const { slot, anEntry, offer } = await givenPendingOffer();
    if (status === "accepted") {
      assert.equal((await acceptOffer(offer.id)).status, 200);
    } else {
      await setOfferStatus(offer.id, status, { supersededReason: "slot_taken" });
    }
    const before = await snapshot(slot.id, anEntry.id);

    const result = await acceptOffer(offer.id, { body: { type: "online" } });

    assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) }, status);
    assert.deepEqual(await snapshot(slot.id, anEntry.id), before, status);
  }
});

test("AC-3.8 R-13 I-W6 when the entry is no longer active the accept rolls everything back, including the new appointment, and gets 409 Đề xuất không còn hiệu lực", async () => {
  const { slot, anEntry, offer } = await givenPendingOffer();
  // Tiền điều kiện vi phạm I-W6 dựng bằng SQL (đường gỡ thật là API-03, Phase 11): mục chờ đã removed, đề xuất còn pending.
  await closeEntry(anEntry.id, "removed");

  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) });
  assert.deepEqual(await appointmentsOn(slot.id), []);
  assert.equal(await slotStatus(slot.id), "available");
  await assertOfferStillPending(offer);
  assert.equal((await entryRow(anEntry.id)).status, "removed");
});

test("FR-025 R-09 an unexpected failure inside the accept transaction gets 500 Lỗi máy chủ without database details, and the transaction is rolled back", async (t) => {
  const slotRepository = require("../src/repositories/slotRepository");
  const { slot, anEntry, offer } = await givenPendingOffer();
  const before = await snapshot(slot.id, anEntry.id);
  // Lỗi giả lập ở bước đổi slot, sau khi lịch hẹn đã được chèn trong giao dịch: rollback phải xóa cả lịch hẹn đó.
  t.mock.method(slotRepository, "updateStatus", async () => {
    throw new Error('relation "slots" does not exist');
  });
  t.mock.method(console, "error", () => {});

  const result = await acceptOffer(offer.id);
  t.mock.restoreAll();

  assert.deepEqual(result, { status: 500, body: errorOf(ERRORS.SERVER) });
  assert.deepEqual(await snapshot(slot.id, anEntry.id), before);
  await assertOfferStillPending(offer);
});

// ---------- T062: AC-3.11 ----------

test("AC-3.11 FR-026 D-26 a missing or unknown type gets 400 in Vietnamese, nothing is booked and the offer stays pending", async () => {
  const { slot, anEntry, offer } = await givenPendingOffer();
  const before = await snapshot(slot.id, anEntry.id);
  const cases = [
    [{}, ERRORS.MISSING_TYPE],
    [{ type: "" }, ERRORS.MISSING_TYPE],
    [{ type: null }, ERRORS.MISSING_TYPE],
    [{ type: "video" }, ERRORS.INVALID_TYPE],
    [{ type: "IN_PERSON" }, ERRORS.INVALID_TYPE],
  ];

  for (const [body, message] of cases) {
    const result = await acceptOffer(offer.id, { body });
    assert.deepEqual(result, { status: 400, body: errorOf(message) }, JSON.stringify(body));
  }
  // Không gửi thân yêu cầu nào.
  const withoutBody = await request(`/api/offers/${offer.id}/accept`, { method: "POST", userId: USERS.AN });
  assert.deepEqual(withoutBody, { status: 400, body: errorOf(ERRORS.MISSING_TYPE) }, "không có thân");
  assert.deepEqual(await snapshot(slot.id, anEntry.id), before);
  await assertOfferStillPending(offer);
});

// ---------- Thứ tự kiểm tra của API-05 (contracts/offers.md: vai trò, dữ liệu vào, tồn tại, quyền sở hữu, trạng thái
// và hạn, slot; R-13 bước 5, 5b, 6) ----------

test("AC-3.9 AC-3.11 API-05 checks the role first, then the type, then existence, then ownership, then state", async () => {
  const { offer } = await givenPendingOffer();

  const cases = [
    ["nhân viên, thiếu type, mã không tồn tại", MISSING_ID, USERS.MAI_STAFF, {}, 403, ERRORS.FORBIDDEN],
    ["thiếu type, mã không tồn tại", MISSING_ID, USERS.AN, {}, 400, ERRORS.MISSING_TYPE],
    ["type sai, mã không phải số", "abc", USERS.AN, { type: "video" }, 400, ERRORS.INVALID_TYPE],
    ["type sai, đề xuất của người khác", offer.id, USERS.LINH, { type: "video" }, 400, ERRORS.INVALID_TYPE],
  ];
  for (const [label, offerId, userId, body, status, message] of cases) {
    const result = await acceptOffer(offerId, { userId, body });
    assert.deepEqual(result, { status, body: errorOf(message) }, label);
  }

  await setOfferStatus(offer.id, "superseded", { supersededReason: "slot_taken" });
  const notOwner = await acceptOffer(offer.id, { userId: USERS.LINH });
  assert.deepEqual(notOwner, { status: 403, body: errorOf(ERRORS.FORBIDDEN) }, "đề xuất đã kết thúc của người khác");
});

test("AC-3.6 R-13 an expired offer whose slot was booked meanwhile gets 409 Đề xuất đã hết hạn and is not superseded", async () => {
  const { slot, offer } = await givenPendingOffer();
  await book(LINH, slot.id);
  await expireOffer(offer.id);

  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.EXPIRED) });
  await assertOfferStillPending(offer);
});

test("AC-3.2 AC-3.12 R-13 a taken slot is reported before an overlapping appointment: the offer becomes superseded", async () => {
  const { slot, offer } = await givenPendingOffer();
  await book(AN, (await slotAt(MAI, "09:15", "09:45")).id);
  await book(LINH, slot.id);

  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.SLOT_UNAVAILABLE) });
  const row = await offerRow(offer);
  assert.equal(row.status, "superseded");
  assert.equal(row.supersededReason, "slot_taken");
});

// ---------- T063: AC-3.12 (vế chấp nhận) ----------

test("AC-3.12 BR-03 d FR-027 D-27 an overlapping direct booking made after the offer makes the accept fail with 409 Đã có lịch hẹn khác trùng giờ and the offer stays pending", async () => {
  const { slot, anEntry, offer } = await givenPendingOffer();
  const other = await slotAt(MAI, "09:15", "09:45");
  const direct = await book(AN, other.id);
  const before = await snapshot(slot.id, anEntry.id);

  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.OVERLAP) });
  assert.deepEqual(await snapshot(slot.id, anEntry.id), before);
  assert.equal(await slotStatus(slot.id), "available");
  await assertOfferStillPending(offer);
  const anAppointments = await myAppointments(USERS.AN);
  assert.deepEqual(anAppointments.find((item) => item.id === direct.id), direct);
  assert.ok(!anAppointments.some((item) => item.slotId === slot.id), "không có lịch hẹn mới của An ở S");
});

test("AC-3.12 D-31 FR-031 a direct booking that only touches S (09:30-10:00) does not block the accept", async () => {
  const { slot, offer } = await givenPendingOffer();
  await book(AN, (await slotAt(MAI, "09:30", "10:00")).id);

  const result = await acceptOffer(offer.id);

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.data.offer.status, "accepted");
  assert.equal(await slotStatus(slot.id), "booked");
  await assertInvariants();
});

// ---------- Checkpoint T082 (F4): bộ lọc của hasActiveOverlap (ngày, trạng thái lịch hẹn) ----------

test("AC-3.12 D-31 FR-031 an appointment at the same time on another date does not block the accept", async () => {
  const { slot, offer } = await givenPendingOffer();
  const nextDay = await createSlotAt({ doctorId: MAI, daysAhead: FUTURE_DAYS + 1, startTime: "09:00", endTime: "09:30" });
  await book(AN, nextDay.id);

  const result = await acceptOffer(offer.id);

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.data.offer.status, "accepted");
  assert.equal(await slotStatus(slot.id), "booked");
});

test("AC-3.12 FR-027 D-27 a cancelled overlapping appointment does not block the accept", async () => {
  const { slot, offer } = await givenPendingOffer();
  const direct = await book(AN, (await slotAt(MAI, "09:15", "09:45")).id);
  await cancel(direct.id, USERS.AN);

  const result = await acceptOffer(offer.id);

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.data.offer.status, "accepted");
  assert.equal(await slotStatus(slot.id), "booked");
});

test("AC-3.12 FR-027 D-27 a confirmed overlapping appointment blocks the accept with 409 Đã có lịch hẹn khác trùng giờ and the offer stays pending", async () => {
  const { slot, anEntry, offer } = await givenPendingOffer();
  const direct = await book(AN, (await slotAt(MAI, "09:15", "09:45")).id);
  await confirmAppointment(direct.id);
  const before = await snapshot(slot.id, anEntry.id);

  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.OVERLAP) });
  assert.deepEqual(await snapshot(slot.id, anEntry.id), before);
  await assertOfferStillPending(offer);
});

// ---------- T142: FR-033 (D-46, R-26) ----------

// Đổi giờ bắt đầu của S thành hiện tại cộng minutesFromNow phút (âm là đã qua), làm tròn xuống theo phút, giờ
// Asia/Ho_Chi_Minh, bằng SQL tham số hóa (tiền điều kiện như tests/waitlist.qa.test.js); giờ kết thúc giữ trong cùng ngày
// (không để time + interval quay vòng qua nửa đêm).
async function rescheduleSlotStart(slotId, minutesFromNow) {
  const result = await pool.query(
    `with t as (
       select date_trunc('minute', (now() at time zone $2::text) + make_interval(mins => $3::int)) as start_local
     ), e as (
       select start_local, start_local + interval '30 minutes' as end_local from t
     )
     update slots
     set date = e.start_local::date,
         start_time = e.start_local::time,
         end_time = case when e.end_local::date = e.start_local::date then e.end_local::time else time '23:59:59' end
     from e
     where slots.id = $1`,
    [slotId, APP_TIME_ZONE, minutesFromNow],
  );
  assert.equal(result.rowCount, 1);
}

function moveSlotToThePast(slotId) {
  return rescheduleSlotStart(slotId, -STARTED_MINUTES_AGO);
}

// Lịch hẹn seed của An (hôm nay 08:30-09:00) có thể trùng giờ với S khi S được dời về gần hiện tại; hủy bằng SQL để kết
// quả không phụ thuộc giờ chạy test.
async function cancelActiveAppointmentsOf(patientId) {
  await pool.query(
    "update appointments set status = 'cancelled' where patient_id = $1 and status in ('booked', 'confirmed')",
    [patientId],
  );
}

// Slot của bác sĩ khác cùng ngày, cùng giờ với S (trùng giờ theo D-31), chép trong SQL để không đổi kiểu date qua JS.
async function copySlotForDoctor(slotId, doctorId) {
  const result = await pool.query(
    `insert into slots (doctor_id, date, start_time, end_time, status)
     select $2::int, s.date, s.start_time, s.end_time, 'available' from slots s where s.id = $1
     returning id`,
    [slotId, doctorId],
  );
  return result.rows[0].id;
}

test("FR-033 D-46 R-26 accepting an offer whose slot has already started gets 409 Khung giờ không còn khả dụng, the offer stays pending and An can still decline", async () => {
  const { slot, anEntry, offer } = await givenPendingOffer();
  await moveSlotToThePast(slot.id);
  const before = await snapshot(slot.id, anEntry.id);

  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.SLOT_UNAVAILABLE) });
  assert.deepEqual(await snapshot(slot.id, anEntry.id), before);
  assert.equal(await slotStatus(slot.id), "available");
  await assertOfferStillPending(offer);

  const declined = await declineOffer(offer.id);
  assert.equal(declined.status, 200, JSON.stringify(declined.body));
  assert.equal(declined.body.data.status, "declined");
  assert.equal((await offerRow(offer)).status, "declined");
  await assertInvariants({ skip: ["I-W7"], reason: RESCHEDULED_REASON });
});

test("FR-033 R-13 a started slot is reported before an overlapping appointment and the offer stays pending", async () => {
  const { slot, offer } = await givenPendingOffer();
  await moveSlotToThePast(slot.id);
  await book(AN, await copySlotForDoctor(slot.id, MAI));

  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.SLOT_UNAVAILABLE) });
  await assertOfferStillPending(offer);
  await assertInvariants({ skip: ["I-W7"], reason: RESCHEDULED_REASON });
});

// ---------- Checkpoint T082 (F3): cặp biên của FR-033 ----------

test("FR-033 D-46 R-26 accepting while S, rescheduled to start in about 5 minutes, has not started yet gets 200 and books S", async () => {
  const { slot, offer } = await givenPendingOffer();
  await cancelActiveAppointmentsOf(AN);
  await rescheduleSlotStart(slot.id, SOON_START_MINUTES);

  const result = await acceptOffer(offer.id);

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.data.offer.status, "accepted");
  assert.equal(result.body.data.appointment.slotId, slot.id);
  assert.equal(await slotStatus(slot.id), "booked");
  await assertInvariants({ skip: ["I-W7"], reason: RESCHEDULED_REASON });
});

test("FR-033 D-46 R-26 accepting after S, rescheduled to have started 1 minute ago, gets 409 Khung giờ không còn khả dụng, the offer stays pending and no appointment is created", async () => {
  const { slot, anEntry, offer } = await givenPendingOffer();
  await cancelActiveAppointmentsOf(AN);
  await rescheduleSlotStart(slot.id, -JUST_STARTED_MINUTES);
  const before = await snapshot(slot.id, anEntry.id);

  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.SLOT_UNAVAILABLE) });
  assert.deepEqual(await snapshot(slot.id, anEntry.id), before);
  assert.deepEqual(await appointmentsOn(slot.id), []);
  assert.equal(await slotStatus(slot.id), "available");
  await assertOfferStillPending(offer);
  await assertInvariants({ skip: ["I-W7"], reason: RESCHEDULED_REASON });
});

// ---------- Checkpoint T082: tùy chọn bỏ qua bất biến của assertInvariants (data-model.md I-W7, R-26) ----------

test("R-26 assertInvariants skips an invariant only with a stated reason and rejects unknown invariant codes", async () => {
  await assert.rejects(assertInvariants({ skip: ["I-W7"] }), /lý do/);
  await assert.rejects(assertInvariants({ skip: ["I-W7"], reason: "  " }), /lý do/);
  await assert.rejects(assertInvariants({ skip: ["I-W9"], reason: RESCHEDULED_REASON }), /I-W9/);
  await assertInvariants();
  await assertInvariants({ skip: [] });
});
