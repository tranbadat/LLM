// Kiểm thử chuỗi đầu cuối xuyên story qua HTTP (CT-10, bước 22; T132 đến T134, phép trộn đồng thời T135 ở cuối file):
// tự động hóa các kịch bản K-2 đến K-7b
// của specs/001-waiting-list/quickstart.md trên CSDL kiểm thử riêng. Mọi thao tác của người dùng đi qua endpoint thật
// (API-01 đến API-06 và các HT-API hiện có, kể cả tạo slot bằng `POST /api/slots`); SQL chỉ dùng để đọc trạng thái kiểm
// chứng, tính ngày giờ theo Asia/Ho_Chi_Minh và đưa đề xuất về quá hạn (expireOffer, R-10); lượt quét gọi trực tiếp
// sweepOnce(), test không khởi động sweeper (R-07, R-10). Tên test bắt đầu bằng mã AC (kèm SC, MA, BR, D) mà test chứng
// minh. File tự bỏ OFFER_* của shell nên thời hạn phản hồi là mặc định 15 phút (D-33, L6).
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  MIXED_CONCURRENCY_ROUNDS,
  EXPIRY_EDGE_MS,
  APP_TIME_ZONE,
  USERS,
  PATIENTS,
  DOCTORS,
  pool,
  useIntegrationHooks,
  resetDatabase,
  request,
  book,
  cancel,
  confirmAppointment,
  blockSlot,
  acceptOffer,
  declineOffer,
  slotStatus,
  freeSlot,
  expireOffer,
  listOffers,
  listOffersByPatient,
  assertInvariants,
} = require("./helpers/offerFixtures");
const { REOPENED, slotAt, entry, settleWithin, setExpiresIn } = require("./helpers/sweepFixtures");
const offerSweeper = require("../src/engine/offerSweeper");

// L6 (checkpoint T042): Engine đọc process.env ở lần xét đầu và giữ kết quả; bỏ OFFER_* thừa hưởng từ shell.
delete process.env.OFFER_TTL_MINUTES;
delete process.env.OFFER_SWEEP_INTERVAL_SECONDS;

const { AN, LINH, HUY, NHI } = PATIENTS;
const { HUNG_TIM_MACH: HUNG } = DOCTORS;
// "Bác sĩ khác" của K-4b: BS. Vũ Ngọc Hà (Tai mũi họng, mã 5 trong src/db/seed.js).
const HA_TAI_MUI_HONG = 5;
const FUTURE_DAYS = 3;
const SLOT_MINUTES = 30;
const DEFAULT_TTL_SECONDS = 15 * 60;
// K-7 (AC-2.8): slot bắt đầu sau 20 phút (dưới lead time 30 phút) và sau 40 phút (đủ lead time), giờ Asia/Ho_Chi_Minh.
const TOO_SOON_START_MINUTES = 20;
const ENOUGH_LEAD_START_MINUTES = 40;
const ERRORS = Object.freeze({
  NO_LONGER_VALID: "Đề xuất không còn hiệu lực",
  EXPIRED: "Đề xuất đã hết hạn",
  SLOT_UNAVAILABLE: "Khung giờ không còn khả dụng",
  OVERLAP: "Đã có lịch hẹn khác trùng giờ",
});

useIntegrationHooks(test);

// ---------- Tiện ích chỉ dùng trong file này ----------

function errorOf(message) {
  return { error: message };
}

async function getData(path, userId) {
  const result = await request(path, { userId });
  assert.equal(result.status, 200, `${path}: ${JSON.stringify(result.body)}`);
  return result.body.data;
}

// Ngày (hôm nay theo Asia/Ho_Chi_Minh) + daysAhead, dạng YYYY-MM-DD như `date` của HT-API-10.
async function futureDate(daysAhead) {
  const result = await pool.query(
    "select to_char((now() at time zone $1::text)::date + $2::int, 'YYYY-MM-DD') as date",
    [APP_TIME_ZONE, daysAhead],
  );
  return result.rows[0].date;
}

// Nhân viên tạo slot qua HT-API-10 `POST /api/slots` (không kích hoạt Engine, AC-2.9).
async function createSlotViaApi({ doctorId, date, startTime, endTime }) {
  const result = await request("/api/slots", {
    method: "POST",
    userId: USERS.MAI_STAFF,
    body: { doctorId, date, startTime, endTime },
  });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return result.body.data;
}

// Slot S của bác sĩ Hùng (Tim mạch) ở hôm nay + FUTURE_DAYS, mặc định 09:00-09:30 như slot 3 của quickstart.md.
async function createSlotS({ doctorId = HUNG, startTime = "09:00", endTime = "09:30" } = {}) {
  return createSlotViaApi({ doctorId, date: await futureDate(FUTURE_DAYS), startTime, endTime });
}

// K-7: slot bắt đầu sau startInMinutes phút theo giờ Asia/Ho_Chi_Minh; kết thúc cùng ngày (chặn ở 23:59:59).
async function createSlotStartingIn(startInMinutes) {
  const result = await pool.query(
    `select to_char(t.start_local, 'YYYY-MM-DD') as date, to_char(t.start_local, 'HH24:MI:SS') as "startTime",
       to_char(case when e.end_local::date = t.start_local::date then e.end_local
                    else t.start_local::date + time '23:59:59' end, 'HH24:MI:SS') as "endTime"
     from (select date_trunc('second', (now() at time zone $1::text) + make_interval(mins => $2::int)) as start_local) t,
       lateral (select t.start_local + make_interval(mins => $3::int) as end_local) e`,
    [APP_TIME_ZONE, startInMinutes, SLOT_MINUTES],
  );
  return createSlotViaApi({ doctorId: HUNG, ...result.rows[0] });
}

// K-2: Linh đặt S rồi tự hủy qua HTTP; phản hồi hủy giữ hợp đồng HT-API-16 (lịch hẹn `cancelled`).
async function linhBooksThenCancels(slotId) {
  const booking = await book(LINH, slotId);
  const cancelled = await cancel(booking.id, USERS.LINH);
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.id, booking.id);
  return cancelled;
}

function myOffers(userId) {
  return getData("/api/my-offers", userId);
}

// Đề xuất pending duy nhất của bệnh nhân cho slot, đọc qua API-04 như ở lần mở danh sách đề xuất (SC-002).
async function onlyPendingOffer(userId, slotId) {
  const pending = (await myOffers(userId)).filter((item) => item.slotId === slotId && item.status === "pending");
  assert.equal(pending.length, 1, `người dùng ${userId} phải thấy đúng một đề xuất pending cho slot ${slotId}`);
  return pending[0];
}

async function myOffer(userId, offerId) {
  const offer = (await myOffers(userId)).find((item) => item.id === offerId);
  assert.ok(offer, `người dùng ${userId} không thấy đề xuất ${offerId}`);
  return offer;
}

async function waitingListIds(status) {
  return (await getData(`/api/waiting-list?status=${status}`, USERS.MAI_STAFF)).map((item) => item.id);
}

async function assertEntryActive(entryId, label = "") {
  assert.ok((await waitingListIds("active")).includes(entryId), `${label}mục chờ ${entryId} phải còn active`);
}

// Trạng thái các đề xuất của slot theo thứ tự tạo: [mã bệnh nhân, trạng thái, nguyên nhân superseded].
async function offerStates(slotId) {
  return (await listOffers(slotId)).map((item) => [item.patientId, item.status, item.supersededReason]);
}

async function pendingOfferRow(slotId) {
  const pending = (await listOffers(slotId)).filter((item) => item.status === "pending");
  assert.equal(pending.length, 1, `slot ${slotId} phải có đúng một đề xuất pending`);
  return pending[0];
}

async function appointmentsOf(patientId, slotId) {
  const result = await pool.query(
    "select id, status from appointments where patient_id = $1 and slot_id = $2 order by id",
    [patientId, slotId],
  );
  return result.rows;
}

// K-2 dùng chung: An (urgent) chờ Tim mạch, tùy chọn Huy (normal) kế tiếp; Linh đặt rồi hủy S nên An có đề xuất pending.
async function givenAnOfferedS({ withHuy = false } = {}) {
  const slot = await createSlotS();
  const anEntry = await entry(AN, "urgent");
  const huyEntry = withHuy ? await entry(HUY, "normal") : null;
  await linhBooksThenCancels(slot.id);
  const offer = await onlyPendingOffer(USERS.AN, slot.id);
  return { slot, anEntry, huyEntry, offer };
}

// ---------- T132: K-2 -> K-3 (AC-2.1, AC-3.1, AC-5.2; SC-001, SC-002) ----------

// AC-2.1, SC-001, SC-002: ở lần mở danh sách đầu tiên sau khi hủy, An thấy đúng một đề xuất pending đủ thông tin.
async function assertFirstOfferSeen({ slot, offer }) {
  assert.equal(offer.doctorName, "BS. Phạm Mạnh Hùng");
  assert.equal(offer.specialization, "Tim mạch");
  assert.equal(offer.room, "A-201");
  assert.deepEqual([offer.date, offer.startTime, offer.endTime], [slot.date, slot.startTime, slot.endTime]);
  assert.ok(offer.remainingSeconds > 0 && offer.remainingSeconds <= DEFAULT_TTL_SECONDS, String(offer.remainingSeconds));
  assert.deepEqual(await offerStates(slot.id), [[AN, "pending", null]], "SC-001: đúng một đề xuất, cho An");
  assert.equal((await listOffers(slot.id))[0].ttlSeconds, DEFAULT_TTL_SECONDS);
  assert.equal(await slotStatus(slot.id), "available");
}

// AC-5.2: nhân viên thấy lịch `booked` của An ở ngày của S và xác nhận được như luồng hiện có (HT-BR-10).
async function assertStaffSeesAndConfirms({ slot, appointmentId }) {
  const staffList = await getData(`/api/appointments?date=${slot.date}`, USERS.MAI_STAFF);
  const listed = staffList.find((item) => item.id === appointmentId);
  assert.ok(listed, "nhân viên phải thấy lịch hẹn của An");
  assert.deepEqual([listed.patientId, listed.slotId, listed.status, listed.type], [AN, slot.id, "booked", "in_person"]);
  const confirmed = await confirmAppointment(appointmentId);
  assert.equal(confirmed.status, "confirmed");
  const mine = (await getData("/api/my-appointments", USERS.AN)).find((item) => item.id === appointmentId);
  assert.equal(mine.status, "confirmed");
}

test("AC-2.1 AC-3.1 AC-5.2 SC-001 SC-002 K-2 then K-3 over HTTP: Linh cancels S, An sees exactly one pending offer on her next GET /api/my-offers, accepts in person, staff see the booked appointment and confirm it, and An's entry is fulfilled", async () => {
  // Arrange
  const slot = await createSlotS();
  const anEntry = await entry(AN, "urgent");

  // Act: K-2 (hủy lịch) rồi lần mở danh sách đề xuất đầu tiên của An.
  await linhBooksThenCancels(slot.id);
  const offer = await onlyPendingOffer(USERS.AN, slot.id);
  await assertFirstOfferSeen({ slot, offer });
  // Act: K-3 (chấp nhận khám trực tiếp).
  const accepted = await acceptOffer(offer.id);

  // Assert
  assert.equal(accepted.status, 200, JSON.stringify(accepted.body));
  const { offer: acceptedOffer, appointment } = accepted.body.data;
  assert.deepEqual([acceptedOffer.status, acceptedOffer.appointmentId], ["accepted", appointment.id]);
  assert.deepEqual([appointment.status, appointment.type], ["booked", "in_person"]);
  assert.equal(await slotStatus(slot.id), "booked");
  await assertStaffSeesAndConfirms({ slot, appointmentId: appointment.id });
  assert.ok(!(await waitingListIds("active")).includes(anEntry.id), "mục An không còn trong danh sách active");
  assert.ok((await waitingListIds("fulfilled")).includes(anEntry.id), "mục An phải ở danh sách fulfilled");
  await assertInvariants();
});

// ---------- T133: K-5 (AC-2.4, AC-4.1, AC-4.4; BR-12) ----------

test("AC-2.4 AC-4.1 AC-4.4 BR-12 K-5 over HTTP: Huy and Nhi both normal, Huy joined first and gets S; Huy declines and Nhi gets S for 15 minutes; Nhi lets it expire and after a sweep S has no pending offer, stays available and both entries stay active", async () => {
  // Arrange
  const slot = await createSlotS();
  const huyEntry = await entry(HUY, "normal");
  const nhiEntry = await entry(NHI, "normal");

  // Act + Assert: AC-2.4, cùng mức normal thì mục vào trước (Huy) nhận.
  await linhBooksThenCancels(slot.id);
  const huyOffer = await onlyPendingOffer(USERS.HUY, slot.id);
  assert.deepEqual(await myOffers(USERS.NHI), [], "Nhi chưa có đề xuất");

  // Act + Assert: AC-4.1, Huy từ chối thì Nhi nhận đề xuất mới 15 phút, mục Huy vẫn active.
  const declined = await declineOffer(huyOffer.id, { userId: USERS.HUY });
  assert.equal(declined.status, 200, JSON.stringify(declined.body));
  assert.equal(declined.body.data.status, "declined");
  const nhiOffer = await onlyPendingOffer(USERS.NHI, slot.id);
  assert.equal((await pendingOfferRow(slot.id)).ttlSeconds, DEFAULT_TTL_SECONDS);
  await assertEntryActive(huyEntry.id, "AC-4.1: ");

  // Act: AC-4.4, Nhi để hết hạn rồi lượt quét chạy.
  await expireOffer(nhiOffer.id);
  const swept = await offerSweeper.sweepOnce();

  // Assert
  assert.deepEqual(swept.expired.map((item) => item.id), [nhiOffer.id]);
  assert.deepEqual(await offerStates(slot.id), [[HUY, "declined", null], [NHI, "expired", null]]);
  assert.equal(await slotStatus(slot.id), "available");
  assert.equal((await myOffer(USERS.NHI, nhiOffer.id)).status, "expired");
  await assertEntryActive(huyEntry.id, "AC-4.4: ");
  await assertEntryActive(nhiEntry.id, "AC-4.4: ");
  await assertInvariants();
});

// ---------- T134: K-4, K-4b, K-5b, K-6, K-7, K-7b ----------

// K-4 (AC-3.2, AC-3.3): slot đã bị giữ thì chấp nhận nhận 409, API-04 hiện superseded (slot_taken), mục An vẫn active.
async function assertAcceptRefusedForTakenSlot({ slot, anEntry, offer }) {
  const result = await acceptOffer(offer.id);

  assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.SLOT_UNAVAILABLE) });
  const listed = await myOffer(USERS.AN, offer.id);
  assert.deepEqual([listed.status, listed.supersededReason, listed.remainingSeconds], ["superseded", "slot_taken", 0]);
  assert.deepEqual(await appointmentsOf(AN, slot.id), [], "không có lịch hẹn cho An ở S");
  await assertEntryActive(anEntry.id);
  assert.equal(await slotStatus(slot.id), "booked");
  await assertInvariants();
}

test("AC-3.2 K-4 over HTTP: Linh books S directly while An holds the offer; An's accept gets 409 Khung giờ không còn khả dụng, API-04 shows the offer superseded and Linh's booking is untouched", async () => {
  // Arrange
  const given = await givenAnOfferedS();
  const linhBooking = await book(LINH, given.slot.id);

  // Act + Assert
  await assertAcceptRefusedForTakenSlot(given);
  const linhOnS = await appointmentsOf(LINH, given.slot.id);
  assert.deepEqual(linhOnS.find((item) => item.id === linhBooking.id), { id: linhBooking.id, status: "booked" });
});

test("AC-3.3 K-4 over HTTP: staff block S while An holds the offer; An's accept gets 409 Khung giờ không còn khả dụng and API-04 shows the offer superseded (slot_taken)", async () => {
  // Arrange
  const given = await givenAnOfferedS();
  const blocked = await blockSlot(given.slot.id);
  assert.equal(blocked.status, "booked");

  // Act + Assert
  await assertAcceptRefusedForTakenSlot(given);
});

// K-4b: An tự đặt một slot của bác sĩ khác cùng ngày với S (giờ cho trước) qua HTTP.
async function anBooksOtherDoctor({ slot, startTime, endTime }) {
  const other = await createSlotViaApi({ doctorId: HA_TAI_MUI_HONG, date: slot.date, startTime, endTime });
  return book(AN, other.id);
}

test("AC-3.12 D-27 K-4b over HTTP: after An books another doctor at 09:15-09:45, accepting S (09:00-09:30) gets 409 Đã có lịch hẹn khác trùng giờ, the offer stays pending, S stays available and An can still decline", async () => {
  // Arrange
  const { slot, offer } = await givenAnOfferedS();
  await anBooksOtherDoctor({ slot, startTime: "09:15", endTime: "09:45" });

  // Act
  const accepted = await acceptOffer(offer.id);
  const pendingAfterRefusal = await myOffer(USERS.AN, offer.id);
  const declined = await declineOffer(offer.id);

  // Assert
  assert.deepEqual(accepted, { status: 409, body: errorOf(ERRORS.OVERLAP) });
  assert.equal(pendingAfterRefusal.status, "pending");
  assert.deepEqual(await appointmentsOf(AN, slot.id), [], "không có lịch hẹn mới ở S");
  assert.equal(declined.status, 200, JSON.stringify(declined.body));
  assert.equal(declined.body.data.status, "declined");
  assert.equal(await slotStatus(slot.id), "available");
  await assertInvariants();
});

test("AC-3.12 D-31 FR-031 K-4b over HTTP: a direct booking at 09:30-10:00 only touches S at the edge, so accepting S succeeds", async () => {
  // Arrange
  const { slot, offer } = await givenAnOfferedS();
  await anBooksOtherDoctor({ slot, startTime: "09:30", endTime: "10:00" });

  // Act
  const accepted = await acceptOffer(offer.id);

  // Assert
  assert.equal(accepted.status, 200, JSON.stringify(accepted.body));
  assert.equal(accepted.body.data.offer.status, "accepted");
  assert.deepEqual((await appointmentsOf(AN, slot.id)).map((item) => item.status), ["booked"]);
  await assertInvariants();
});

// K-5b (AC-4.10): đề xuất superseded (slot_taken) vẫn có trong API-04 với remainingSeconds 0; phản hồi lại nhận 409.
async function assertSupersededOfferIsFinal(offer) {
  const listed = await myOffer(USERS.AN, offer.id);
  assert.deepEqual([listed.status, listed.supersededReason, listed.remainingSeconds], ["superseded", "slot_taken", 0]);
  assert.deepEqual(await acceptOffer(offer.id), { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) });
  assert.deepEqual(await declineOffer(offer.id), { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) });
  const after = await myOffer(USERS.AN, offer.id);
  assert.deepEqual([after.status, after.supersededReason], ["superseded", "slot_taken"]);
}

test("AC-4.9 AC-4.10 D-34 K-5b over HTTP: after Linh books S, An's decline gets 409 Khung giờ không còn khả dụng, the offer becomes superseded (slot_taken), Huy gets nothing, An stays active, API-04 still lists the offer and responding again gets 409 Đề xuất không còn hiệu lực", async () => {
  // Arrange
  const { slot, anEntry, offer } = await givenAnOfferedS({ withHuy: true });
  await book(LINH, slot.id);

  // Act
  const declined = await declineOffer(offer.id);

  // Assert
  assert.deepEqual(declined, { status: 409, body: errorOf(ERRORS.SLOT_UNAVAILABLE) });
  assert.deepEqual(await offerStates(slot.id), [[AN, "superseded", "slot_taken"]]);
  assert.deepEqual(await listOffersByPatient(HUY), [], "Huy không nhận đề xuất nào");
  await assertEntryActive(anEntry.id);
  await assertSupersededOfferIsFinal(offer);
  await assertInvariants();
});

test("AC-4.9 D-34 K-5b over HTTP, no action from An: once Linh has booked S the next sweep turns the offer into superseded (slot_taken) and makes no new offer for Huy", async () => {
  // Arrange
  const { slot, anEntry, offer } = await givenAnOfferedS({ withHuy: true });
  await book(LINH, slot.id);

  // Act
  const swept = await offerSweeper.sweepOnce();

  // Assert
  assert.deepEqual(swept.superseded.map((item) => item.id), [offer.id]);
  assert.deepEqual(swept.expired, []);
  assert.deepEqual(await offerStates(slot.id), [[AN, "superseded", "slot_taken"]]);
  assert.deepEqual(await listOffersByPatient(HUY), []);
  await assertEntryActive(anEntry.id);
  await assertInvariants();
});

test("AC-3.6 AC-4.3 BR-09 K-6 over HTTP: once An's offer is overdue, accepting it before any sweep gets 409 Đề xuất đã hết hạn and books nothing; the sweep then expires it, Huy gets a new 15-minute offer for S and An stays active without S again", async () => {
  // Arrange
  const { slot, anEntry, offer } = await givenAnOfferedS({ withHuy: true });
  await expireOffer(offer.id);

  // Act + Assert: AC-3.6, chưa có lượt quét nào.
  assert.deepEqual(await acceptOffer(offer.id), { status: 409, body: errorOf(ERRORS.EXPIRED) });
  assert.deepEqual(await appointmentsOf(AN, slot.id), []);
  assert.equal((await myOffer(USERS.AN, offer.id)).status, "pending");

  // Act: AC-4.3, lượt quét.
  const swept = await offerSweeper.sweepOnce();

  // Assert
  assert.deepEqual(swept.expired.map((item) => item.id), [offer.id]);
  assert.equal((await myOffer(USERS.AN, offer.id)).status, "expired");
  const huyOffer = await onlyPendingOffer(USERS.HUY, slot.id);
  assert.ok(huyOffer.remainingSeconds > 0, String(huyOffer.remainingSeconds));
  assert.equal((await pendingOfferRow(slot.id)).ttlSeconds, DEFAULT_TTL_SECONDS);
  assert.ok(!(await myOffers(USERS.AN)).some((item) => item.status === "pending"), "An không được đề xuất lại S");
  await assertEntryActive(anEntry.id);
  await assertInvariants();
});

// K-7: Huy (không có lịch mẫu nào, nên kết quả không phụ thuộc giờ chạy) chờ Tim mạch; Linh đặt rồi hủy slot.
async function offersAfterCancelOfSlotStartingIn(startInMinutes) {
  const slot = await createSlotStartingIn(startInMinutes);
  await linhBooksThenCancels(slot.id);
  return { slot, offers: await offerStates(slot.id) };
}

test("AC-2.8 BR-16 K-7 over HTTP: a slot created by staff to start in 20 minutes gets no offer after Linh books and cancels it and stays available, one starting in 40 minutes gets an offer", async () => {
  // Arrange
  await entry(HUY, "normal");

  // Act
  const tooSoon = await offersAfterCancelOfSlotStartingIn(TOO_SOON_START_MINUTES);
  const enoughLead = await offersAfterCancelOfSlotStartingIn(ENOUGH_LEAD_START_MINUTES);

  // Assert
  assert.deepEqual(tooSoon.offers, [], "slot bắt đầu sau 20 phút không có đề xuất");
  assert.equal(await slotStatus(tooSoon.slot.id), "available");
  assert.deepEqual(enoughLead.offers, [[HUY, "pending", null]], "slot bắt đầu sau 40 phút có đề xuất cho Huy");
  await assertInvariants();
});

test("AC-6.3 MA-08 D-29 D-35 K-7b over HTTP: removing An's entry while she holds the offer marks it removed and the offer superseded (entry_removed), Huy then gets a pending offer for S and An's accept of the old offer gets 409 Đề xuất không còn hiệu lực", async () => {
  // Arrange
  const { slot, anEntry, offer } = await givenAnOfferedS({ withHuy: true });

  // Act
  const removed = await request(`/api/waiting-list/${anEntry.id}/remove`, { method: "POST", userId: USERS.MAI_STAFF });
  const acceptedOld = await acceptOffer(offer.id);

  // Assert
  assert.equal(removed.status, 200, JSON.stringify(removed.body));
  assert.deepEqual([removed.body.data.status, removed.body.data.pendingOffer], ["removed", null]);
  assert.deepEqual(acceptedOld, { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) });
  const listed = await myOffer(USERS.AN, offer.id);
  assert.deepEqual([listed.status, listed.supersededReason, listed.remainingSeconds], ["superseded", "entry_removed", 0]);
  await onlyPendingOffer(USERS.HUY, slot.id);
  assert.ok((await waitingListIds("removed")).includes(anEntry.id));
  await assertInvariants();
});

// ---------- T135: trộn đồng thời xuyên thành phần trên cùng slot (SC-004) ----------

// Hạt giống cố định và bộ sinh đồng dư tuyến tính 32 bit (hằng số của Numerical Recipes): cùng hạt giống thì cùng kế hoạch
// cho mọi vòng (kịch bản, tập thao tác, thứ tự gửi, độ trễ gửi). Kết quả mỗi vòng không cố định bên thắng mà được kiểm bằng
// bất biến và tập kết quả được phép của từng thao tác (AI đề xuất, chờ Human duyệt).
const MIXED_SEED = 20261211;
const LCG_MULTIPLIER = 1664525;
const LCG_INCREMENT = 1013904223;
const UINT32_RANGE = 2 ** 32;
const MIN_OPS_PER_ROUND = 3;
const MAX_OPS_PER_ROUND = 5;
const MAX_DISPATCH_DELAY_MS = 8;
// Vòng EDGE (AC-4.6): hạn phản hồi còn EXPIRY_EDGE_MS lúc bắt đầu vòng; các thao tác được gửi trong khoảng
// MAX_DISPATCH_DELAY_MS ngay trước hạn để chấp nhận và lượt quét rơi quanh đúng thời điểm hết hạn.
const EDGE_START_DELAY_MS = EXPIRY_EDGE_MS - MAX_DISPATCH_DELAY_MS;
// Bệnh nhân làm mới danh sách đề xuất tối đa RESPOND_POLL_ATTEMPTS lần, cách nhau RESPOND_POLL_INTERVAL_MS, như khi chờ đề
// xuất xuất hiện sau thao tác hủy hoặc mở lại chạy cùng vòng.
const RESPOND_POLL_ATTEMPTS = 3;
const RESPOND_POLL_INTERVAL_MS = 10;
// Hạn của một vòng: vượt hạn là treo (bế tắc không được PostgreSQL phát hiện); lượt quét chờ khóa tối đa 2 giây (D-49).
const MIXED_ROUND_TIMEOUT_MS = 10000;
const SKIPPED = "skipped";
const SWEPT = "swept";
const SCENARIO = Object.freeze({ OFFERED: "offered", BOOKED: "booked", BLOCKED: "blocked" });
// Kịch bản đã có đề xuất pending được chọn gấp đôi vì phần lớn tình huống của tên test cần đề xuất có sẵn.
const SCENARIO_CHOICES = Object.freeze([SCENARIO.OFFERED, SCENARIO.OFFERED, SCENARIO.BOOKED, SCENARIO.BLOCKED]);
const EXPIRY = Object.freeze({ FRESH: "fresh", EDGE: "edge", OVERDUE: "overdue" });
// Mỗi kịch bản có một bể thao tác; thao tác lặp trong bể để hai thao tác cùng loại có thể chạy chồng (AC-3.5, AC-4.7).
const OPERATION_POOL = Object.freeze({
  [SCENARIO.OFFERED]: ["accept", "accept", "decline", "remove", "book", "block", "reopen", "sweep", "sweep"],
  [SCENARIO.BOOKED]: ["cancel", "cancel", "reopen", "block", "book", "accept", "decline", "remove", "sweep"],
  [SCENARIO.BLOCKED]: ["reopen", "reopen", "block", "book", "accept", "decline", "remove", "sweep", "cancel"],
});
const ENGINE_TRIGGERS = Object.freeze(["decline", "remove", "cancel", "reopen", "sweep"]);
// Kết quả được phép theo hợp đồng (contracts/offers.md, contracts/waiting-list.md, HT-API-11, HT-API-12, HT-API-16).
// 409 "Đã có lịch hẹn khác trùng giờ" không có trong tập của accept vì An không có lịch nào trùng giờ S trong vòng.
const MIXED_ERRORS = Object.freeze({
  NOT_ACTIVE: "Chỉ gỡ được mục chờ đang hoạt động",
  SLOT_ALREADY_BOOKED: "Khung giờ đã được đặt",
  CANNOT_REOPEN: "Không thể mở lại khung giờ đang có lịch hẹn",
  ALREADY_CANCELLED: "Lịch hẹn đã bị hủy",
});
const RESPOND_OUTCOMES = [
  SKIPPED, "200", `409 ${ERRORS.NO_LONGER_VALID}`, `409 ${ERRORS.EXPIRED}`, `409 ${ERRORS.SLOT_UNAVAILABLE}`,
];
const ALLOWED_OUTCOMES = Object.freeze({
  accept: RESPOND_OUTCOMES,
  decline: RESPOND_OUTCOMES,
  remove: ["200", `409 ${MIXED_ERRORS.NOT_ACTIVE}`],
  book: ["201", `409 ${MIXED_ERRORS.SLOT_ALREADY_BOOKED}`],
  block: ["200"],
  reopen: ["200", `409 ${MIXED_ERRORS.CANNOT_REOPEN}`],
  cancel: [SKIPPED, "200", `409 ${MIXED_ERRORS.ALREADY_CANCELLED}`],
  sweep: [SWEPT],
});

function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, LCG_MULTIPLIER) + LCG_INCREMENT) >>> 0;
    return state / UINT32_RANGE;
  };
}

function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

function countOf(plan, name) {
  return plan.operations.filter((operation) => operation.name === name).length;
}

// Kế hoạch của mọi vòng sinh trước khi chạy, không phụ thuộc kết quả, nên lặp lại được với cùng hạt giống.
function planRounds(seed, rounds) {
  const random = createRandom(seed);
  return Array.from({ length: rounds }, (_, round) => {
    const scenario = pick(random, SCENARIO_CHOICES);
    const expiry = scenario === SCENARIO.OFFERED ? pick(random, Object.values(EXPIRY)) : null;
    const count = MIN_OPS_PER_ROUND + Math.floor(random() * (MAX_OPS_PER_ROUND - MIN_OPS_PER_ROUND + 1));
    const operations = Array.from({ length: count }, () => ({
      name: pick(random, OPERATION_POOL[scenario]),
      delayMs: Math.floor(random() * (MAX_DISPATCH_DELAY_MS + 1)),
    }));
    return { round, scenario, expiry, operations };
  });
}

// Mỗi mã trong tên test phải có ít nhất một vòng trộn đúng tình huống của nó (kiểm trên kế hoạch, trước khi chạy).
const REQUIRED_MIXES = Object.freeze([
  ["AC-2.11", (plan) => plan.scenario === SCENARIO.OFFERED
    && new Set(plan.operations.map((op) => op.name).filter((name) => ENGINE_TRIGGERS.includes(name))).size >= 2],
  ["AC-3.4", (plan) => plan.scenario === SCENARIO.OFFERED && countOf(plan, "accept") > 0 && countOf(plan, "book") > 0],
  ["AC-3.5", (plan) => plan.scenario === SCENARIO.OFFERED && countOf(plan, "accept") >= 2],
  ["AC-4.6", (plan) => plan.expiry === EXPIRY.EDGE && countOf(plan, "accept") > 0 && countOf(plan, "sweep") > 0],
  ["AC-4.7", (plan) => plan.expiry !== null && plan.expiry !== EXPIRY.FRESH && countOf(plan, "sweep") >= 2],
  ["MA-07", (plan) => plan.scenario === SCENARIO.OFFERED && countOf(plan, "accept") > 0 && countOf(plan, "remove") > 0],
]);

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Như giao diện: An làm mới danh sách đề xuất rồi phản hồi đề xuất pending mới nhất; không thấy sau mọi lần làm mới
// thì bỏ qua.
async function respondToLatestOffer(respond) {
  for (let attempt = 1; attempt <= RESPOND_POLL_ATTEMPTS; attempt += 1) {
    const listed = await request("/api/my-offers", { userId: USERS.AN });
    if (listed.status !== 200) return listed;
    const pending = listed.body.data.find((item) => item.status === "pending");
    if (pending) return respond(pending.id);
    await delay(RESPOND_POLL_INTERVAL_MS);
  }
  return { status: SKIPPED };
}

// Nhân viên hủy lịch đang hoạt động của S (tìm qua HT-API-14 theo ngày của S); không có thì bỏ qua.
async function cancelActiveAppointment(slot) {
  const listed = await request(`/api/appointments?date=${slot.date}`, { userId: USERS.MAI_STAFF });
  if (listed.status !== 200) return listed;
  const active = listed.body.data.find((item) => item.slotId === slot.id && ["booked", "confirmed"].includes(item.status));
  if (!active) return { status: SKIPPED };
  return request(`/api/appointments/${active.id}/cancel`, { method: "POST", userId: USERS.MAI_STAFF });
}

async function sweepOutcome() {
  try {
    return { status: SWEPT, swept: await offerSweeper.sweepOnce() };
  } catch (error) {
    return { status: "rejected", body: { error: `${error.code || ""} ${error.message}` } };
  }
}

const OPERATIONS = Object.freeze({
  accept: () => respondToLatestOffer((offerId) => acceptOffer(offerId)),
  decline: () => respondToLatestOffer((offerId) => declineOffer(offerId)),
  remove: ({ anEntry }) => request(`/api/waiting-list/${anEntry.id}/remove`, { method: "POST", userId: USERS.MAI_STAFF }),
  book: ({ slot }) => request("/api/appointments", { method: "POST", userId: USERS.LINH, body: { slotId: slot.id } }),
  block: ({ slot }) => request(`/api/slots/${slot.id}`, { method: "PUT", userId: USERS.MAI_STAFF, body: { status: "booked" } }),
  reopen: ({ slot }) =>
    request(`/api/slots/${slot.id}`, { method: "PUT", userId: USERS.MAI_STAFF, body: { status: "available" } }),
  cancel: ({ slot }) => cancelActiveAppointment(slot),
  sweep: () => sweepOutcome(),
});

// S (bác sĩ Hùng) với An (urgent), Huy (high), Nhi (normal) chờ Tim mạch, rồi trạng thái đầu của kịch bản.
async function arrangeRound(plan) {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const anEntry = await entry(AN, "urgent");
  await entry(HUY, "high");
  await entry(NHI, "normal");
  if (plan.scenario === SCENARIO.BOOKED) await book(LINH, slot.id);
  if (plan.scenario === SCENARIO.BLOCKED) await blockSlot(slot.id);
  if (plan.scenario === SCENARIO.OFFERED) {
    const offer = await freeSlot(slot.id, REOPENED);
    if (plan.expiry === EXPIRY.EDGE) await setExpiresIn(offer.id, EXPIRY_EDGE_MS);
    if (plan.expiry === EXPIRY.OVERDUE) await expireOffer(offer.id);
  }
  return { slot, anEntry };
}

function outcomeKey(result) {
  if (typeof result.status !== "number") return result.status;
  if (result.status < 300) return String(result.status);
  return `${result.status} ${result.body && result.body.error}`;
}

async function runOperations(plan, context) {
  const startDelayMs = plan.expiry === EXPIRY.EDGE ? EDGE_START_DELAY_MS : 0;
  const outcome = await settleWithin(
    Promise.all(plan.operations.map(async ({ name, delayMs }) => {
      await delay(startDelayMs + delayMs);
      return { name, ...(await OPERATIONS[name](context)) };
    })),
    MIXED_ROUND_TIMEOUT_MS,
  );
  assert.ok(!outcome.timedOut, `treo quá ${MIXED_ROUND_TIMEOUT_MS} ms`);
  if (outcome.error) throw outcome.error;
  return outcome.value;
}

async function activeAppointmentIds(slotId) {
  const result = await pool.query(
    "select id from appointments where slot_id = $1 and status in ('booked', 'confirmed') order by id",
    [slotId],
  );
  return result.rows.map((row) => row.id);
}

// Kiểm tra thêm ngoài assertInvariants (AI đề xuất): R-04 (slot có lịch đang hoạt động thì booked), AC-3.5 (mỗi lần
// chấp nhận 200 ứng với đúng một đề xuất accepted), AC-4.6 (đã có lịch từ đề xuất thì S không còn pending), AC-4.7
// (không đề xuất nào bị hai lượt quét cùng đổi).
async function assertRoundConsistency({ slot }, results, label) {
  const active = await activeAppointmentIds(slot.id);
  if (active.length > 0) assert.equal(await slotStatus(slot.id), "booked", `${label}R-04: S có lịch hoạt động`);
  const offers = await listOffers(slot.id);
  const accepted = offers.filter((item) => item.status === "accepted");
  const acceptedResponses = results.filter((item) => item.name === "accept" && item.status === 200);
  assert.equal(acceptedResponses.length, accepted.length, `${label}AC-3.5: số lần chấp nhận 200`);
  if (accepted.some((item) => active.includes(item.appointmentId))) {
    assert.deepEqual(offers.filter((item) => item.status === "pending"), [], `${label}AC-4.6: S còn pending`);
  }
  const sweptIds = results
    .filter((item) => item.name === "sweep")
    .flatMap((item) => [...item.swept.superseded, ...item.swept.expired].map((row) => row.id));
  assert.equal(new Set(sweptIds).size, sweptIds.length, `${label}AC-4.7: một đề xuất bị hai lượt quét cùng đổi`);
}

async function runMixedRound(plan, errorLog) {
  const label = `vòng ${plan.round} (${plan.scenario}${plan.expiry ? `/${plan.expiry}` : ""}: `
    + `${plan.operations.map((op) => op.name).join(", ")}): `;
  await resetDatabase();
  const context = await arrangeRound(plan);
  const loggedBefore = errorLog.mock.callCount();

  const results = await runOperations(plan, context);

  for (const result of results) {
    assert.ok(ALLOWED_OUTCOMES[result.name].includes(outcomeKey(result)), `${label}${result.name} -> ${outcomeKey(result)}`);
  }
  const logged = errorLog.mock.calls.slice(loggedBefore).map((call) => call.arguments.map(String).join(" "));
  assert.deepEqual(logged, [], `${label}không được có console.error (lỗi Engine, 500, 40P01)`);
  await assertInvariants();
  await assertRoundConsistency(context, results, label);
}

test("SC-004 AC-2.11 AC-3.4 AC-3.5 AC-4.6 AC-4.7 MA-07 cancel, reopen, direct booking, block, accept, decline, sweep and removal mixed on one slot in a seeded pseudo-random order keep every invariant, give only contract outcomes, never a 500 and never deadlock", { timeout: MIXED_CONCURRENCY_ROUNDS * MIXED_ROUND_TIMEOUT_MS }, async (t) => {
  // Arrange: kế hoạch cố định theo hạt giống phải phủ mọi tình huống ghi trong tên test.
  const plans = planRounds(MIXED_SEED, MIXED_CONCURRENCY_ROUNDS);
  const uncovered = REQUIRED_MIXES.filter(([, matches]) => !plans.some(matches)).map(([code]) => code);
  assert.deepEqual(uncovered, [], "hạt giống không phủ đủ các tình huống trộn");
  const errorLog = t.mock.method(console, "error", () => {});

  // Act + Assert: mỗi vòng reset dữ liệu, gửi đồng thời các thao tác, rồi kiểm kết quả và bất biến.
  for (const plan of plans) {
    await runMixedRound(plan, errorLog);
  }
});
