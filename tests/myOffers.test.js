// Kiểm thử API-04 `GET /api/my-offers` (US-02, US-04; CT-06; T095 đến T098): bệnh nhân xem mọi đề xuất của chính mình,
// mới nhất trước, có remainingSeconds và supersededReason (BR-11, BR-14; FR-014, FR-021; D-07, D-14, D-35). Đề xuất do
// Offer Engine tạo qua luồng thật (hủy lịch, freeSlot) hoặc chèn bằng insertOffer khi cần trạng thái, created_at cố
// định; HTTP thật trên CSDL kiểm thử riêng. Hợp đồng theo contracts/offers.md "Đối tượng Đề xuất" và API-04. File tự bỏ
// OFFER_* của shell nên thời hạn phản hồi là mặc định 15 phút (D-33, L6).
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  APP_TIME_ZONE,
  USERS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  HUNG_DETAILS,
  OFFER_FIELDS,
  pool,
  useIntegrationHooks,
  request,
  addEntry,
  book,
  cancel,
  declineOffer,
  createSlot,
  createSlotAt,
  freeSlot,
  insertOffer,
  expireOffer,
  listOffers,
  assertInvariants,
} = require("./helpers/offerFixtures");
const offerRepository = require("../src/repositories/offerRepository");
const offerEngine = require("../src/engine/offerEngine");
const offerSweeper = require("../src/engine/offerSweeper");

// L6 (checkpoint T042): Engine đọc process.env ở lần xét đầu và giữ kết quả; bỏ OFFER_* thừa hưởng từ shell.
delete process.env.OFFER_TTL_MINUTES;
delete process.env.OFFER_SWEEP_INTERVAL_SECONDS;

const { AN, LINH, HUY, NHI } = PATIENTS;
const { TIM_MACH } = SPECIALIZATIONS;
const { HUNG_TIM_MACH: HUNG } = DOCTORS;
const FUTURE_DAYS = 3;
const DEFAULT_TTL_SECONDS = 15 * 60;
const REOPENED = "slot_reopened";
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
// T096: hai mốc created_at (phút trước now()) để kiểm sắp createdAt giảm dần rồi id giảm dần (AI đề xuất).
const NEWER_MINUTES_AGO = 5;
const OLDER_MINUTES_AGO = 10;
// T098 vế lead time: slot ban đầu bắt đầu sau 40 phút (đủ lead time 30 phút của Engine), rồi được đổi sang giờ bắt
// đầu sau 10 phút, kết thúc sau 20 phút (AI đề xuất).
const INITIAL_START_IN_MINUTES = 40;
const NEW_START_IN_MINUTES = 10;
const NEW_END_IN_MINUTES = 20;
const SERVER_ERROR = Object.freeze({ error: "Lỗi máy chủ" });
const FORBIDDEN = Object.freeze({ error: "Không đủ quyền" });
const MISSING_ACCOUNT = Object.freeze({ error: "Thiếu tài khoản demo" });
const R26_REASON = "R-26: I-W7 chỉ bảo đảm lúc tạo đề xuất; nhân viên đổi giờ slot sau đó không kiểm lại lead time";

useIntegrationHooks(test);

// ---------- Tiện ích chỉ dùng trong file này ----------

function myOffers(userId) {
  return request("/api/my-offers", { userId });
}

async function myOffersData(userId) {
  const result = await myOffers(userId);
  assert.equal(result.status, 200, JSON.stringify(result.body));
  return result.body.data;
}

function slotAt(startTime, endTime) {
  return createSlotAt({ doctorId: HUNG, daysAhead: FUTURE_DAYS, startTime, endTime });
}

function entry(patientId, priority = "normal") {
  return addEntry({ patientId, specializationId: TIM_MACH, priority });
}

function byId(offers, id) {
  const found = offers.find((offer) => offer.id === id);
  assert.ok(found, `không có đề xuất ${id} trong danh sách`);
  return found;
}

// Engine tạo đề xuất pending cho người đứng đầu ở slot vừa trống; trả đề xuất pending duy nhất của slot.
async function offerFromEngine(slotId) {
  await freeSlot(slotId, REOPENED);
  const pending = (await listOffers(slotId)).filter((offer) => offer.status === "pending");
  assert.equal(pending.length, 1, `slot ${slotId} cần đúng một đề xuất pending`);
  return pending[0];
}

// Một câu UPDATE nên mọi dòng cùng nhận đúng một giá trị created_at (now() cố định trong câu lệnh).
async function setCreatedMinutesAgo(offerIds, minutesAgo) {
  const result = await pool.query(
    `update appointment_offers set created_at = now() - make_interval(mins => $2::int) where id = any($1::int[])`,
    [offerIds, minutesAgo],
  );
  assert.equal(result.rowCount, offerIds.length);
}

// Giờ địa phương sau `minutes` phút theo Asia/Ho_Chi_Minh, kèm ngày, để đổi giờ slot qua PUT /api/slots/:id.
async function localTimeIn(minutes) {
  const result = await pool.query(
    `select to_char(l, 'YYYY-MM-DD') as date, to_char(l, 'HH24:MI:SS') as time
     from (select (now() at time zone $1::text) + make_interval(mins => $2::int) as l) x`,
    [APP_TIME_ZONE, minutes],
  );
  return result.rows[0];
}

function changeSlotTime(slotId, { startTime, endTime }) {
  return request(`/api/slots/${slotId}`, {
    method: "PUT",
    userId: USERS.MAI_STAFF,
    body: { startTime, endTime },
  });
}

// ---------- T095: AC-2.1 vế bệnh nhân thấy đề xuất ----------

test("AC-2.1 BR-11 FR-014 D-07 after Linh cancels her appointment for S, An's GET /api/my-offers shows the pending offer with every offer field, ISO 8601 UTC times and 0 < remainingSeconds <= 900", async () => {
  const slot = await slotAt("09:00", "09:30");
  const appointment = await book(LINH, slot.id);
  await entry(AN, "urgent");

  await cancel(appointment.id, USERS.LINH);
  const offers = await myOffersData(USERS.AN);

  assert.equal(offers.length, 1);
  const [offer] = offers;
  assert.deepEqual(Object.keys(offer).sort(), [...OFFER_FIELDS].sort());
  assert.deepEqual(
    {
      status: offer.status,
      slotId: offer.slotId,
      doctorId: offer.doctorId,
      doctorName: offer.doctorName,
      specialization: offer.specialization,
      room: offer.room,
      date: offer.date,
      startTime: offer.startTime,
      endTime: offer.endTime,
      supersededReason: offer.supersededReason,
      appointmentId: offer.appointmentId,
    },
    {
      status: "pending",
      slotId: slot.id,
      doctorId: HUNG,
      ...HUNG_DETAILS,
      date: slot.date,
      startTime: "09:00",
      endTime: "09:30",
      supersededReason: null,
      appointmentId: null,
    },
  );
  assert.match(offer.createdAt, ISO_UTC);
  assert.match(offer.expiresAt, ISO_UTC);
  assert.equal((Date.parse(offer.expiresAt) - Date.parse(offer.createdAt)) / 1000, DEFAULT_TTL_SECONDS);
  assert.ok(offer.remainingSeconds > 0 && offer.remainingSeconds <= DEFAULT_TTL_SECONDS, `${offer.remainingSeconds}`);
  assert.equal(Number.isInteger(offer.remainingSeconds), true);
});

// ---------- T096: AC-2.13, FR-025 ----------

test("AC-2.13 BR-11 BR-14 FR-021 D-14 D-22 An only sees her own offers, newest createdAt first then higher id first, with no waiting-list, priority or other-patient field", async () => {
  const anEntry = await entry(AN, "urgent");
  const linhEntry = await entry(LINH, "high");
  const [s1, s2, s3, s4] = await Promise.all([
    slotAt("08:00", "08:30"),
    slotAt("09:00", "09:30"),
    slotAt("10:00", "10:30"),
    slotAt("11:00", "11:30"),
  ]);
  const anOwn = { entryId: anEntry.id, patientId: AN };
  const newest = await insertOffer({ slotId: s1.id, ...anOwn, status: "declined" });
  const olderLowerId = await insertOffer({ slotId: s2.id, ...anOwn, status: "expired" });
  const olderHigherId = await insertOffer({ slotId: s3.id, ...anOwn });
  const linhOffer = await insertOffer({ slotId: s4.id, entryId: linhEntry.id, patientId: LINH });
  await setCreatedMinutesAgo([newest.id], NEWER_MINUTES_AGO);
  await setCreatedMinutesAgo([olderLowerId.id, olderHigherId.id, linhOffer.id], OLDER_MINUTES_AGO);

  const anOffers = await myOffersData(USERS.AN);
  const linhOffers = await myOffersData(USERS.LINH);

  assert.deepEqual(anOffers.map((offer) => offer.id), [newest.id, olderHigherId.id, olderLowerId.id]);
  assert.deepEqual(linhOffers.map((offer) => offer.id), [linhOffer.id]);
  for (const offer of [...anOffers, ...linhOffers]) {
    assert.deepEqual(Object.keys(offer).sort(), [...OFFER_FIELDS].sort(), `trường của đề xuất ${offer.id}`);
  }
});

test("AC-2.13 API-04 a patient with no offers gets 200 with an empty list", async () => {
  await entry(HUY, "high");

  const result = await myOffers(USERS.HUY);

  assert.deepEqual(result, { status: 200, body: { data: [] } });
});

test("AC-2.13 D-22 HT-BR-02 staff get 403 Không đủ quyền and a request without X-Demo-User-Id gets 401", async () => {
  const anEntry = await entry(AN, "urgent");
  const slot = await slotAt("09:00", "09:30");
  await insertOffer({ slotId: slot.id, entryId: anEntry.id, patientId: AN });

  assert.deepEqual(await myOffers(USERS.MAI_STAFF), { status: 403, body: FORBIDDEN });
  assert.deepEqual(await myOffers(undefined), { status: 401, body: MISSING_ACCOUNT });
});

test("FR-025 R-09 an unexpected failure while listing the offers gets 500 Lỗi máy chủ with only the error field", async (t) => {
  t.mock.method(offerRepository, "listByPatient", async () => {
    throw new Error('relation "appointment_offers" does not exist');
  });
  t.mock.method(console, "error", () => {});

  const result = await myOffers(USERS.AN);
  t.mock.restoreAll();

  assert.deepEqual(result, { status: 500, body: SERVER_ERROR });
});

// ---------- T097: AC-4.10 vế danh sách, FR-018 ----------

test("AC-4.10 FR-014 FR-032 D-34 D-35 superseded (slot_taken), declined and expired offers stay in An's list with remainingSeconds 0, and only superseded has a supersededReason", async () => {
  await entry(AN, "urgent");
  const [taken, declined, expired] = await Promise.all([
    slotAt("08:00", "08:30"),
    slotAt("09:00", "09:30"),
    slotAt("10:00", "10:30"),
  ]);

  const takenOffer = await offerFromEngine(taken.id);
  await book(NHI, taken.id);
  await offerSweeper.sweepOnce();
  const declinedOffer = await offerFromEngine(declined.id);
  assert.equal((await declineOffer(declinedOffer.id)).status, 200);
  const expiredOffer = await offerFromEngine(expired.id);
  await expireOffer(expiredOffer.id);
  await offerSweeper.sweepOnce();

  const offers = await myOffersData(USERS.AN);
  const pick = (id) => {
    const { status, supersededReason, remainingSeconds, appointmentId } = byId(offers, id);
    return { status, supersededReason, remainingSeconds, appointmentId };
  };

  assert.equal(offers.length, 3);
  assert.deepEqual(pick(takenOffer.id), {
    status: "superseded",
    supersededReason: "slot_taken",
    remainingSeconds: 0,
    appointmentId: null,
  });
  assert.deepEqual(pick(declinedOffer.id), {
    status: "declined",
    supersededReason: null,
    remainingSeconds: 0,
    appointmentId: null,
  });
  assert.deepEqual(pick(expiredOffer.id), {
    status: "expired",
    supersededReason: null,
    remainingSeconds: 0,
    appointmentId: null,
  });
});

test("AC-4.10 FR-018 a pending offer past expiresAt that no sweep has handled yet is still listed as pending with remainingSeconds 0", async () => {
  await entry(AN, "urgent");
  const slot = await slotAt("09:00", "09:30");
  const offer = await offerFromEngine(slot.id);

  await expireOffer(offer.id);
  const offers = await myOffersData(USERS.AN);

  assert.equal(offers.length, 1);
  assert.deepEqual(
    { id: offers[0].id, status: offers[0].status, remainingSeconds: offers[0].remainingSeconds },
    { id: offer.id, status: "pending", remainingSeconds: 0 },
  );
  assert.ok(Date.parse(offers[0].expiresAt) <= Date.now(), "expiresAt đã qua");
});

// ---------- T098: MA-05 nhân viên đổi giờ slot khi đang có đề xuất pending ----------

test("MA-05 BR-13 R-26 staff only change the time of S while An holds a pending offer: no new offer, An's offer keeps id, status and expiresAt, and API-04 shows the new time of S", async (t) => {
  await entry(AN, "urgent");
  await entry(HUY, "high");
  const slot = await slotAt("09:00", "09:30");
  const offer = await offerFromEngine(slot.id);
  const engineCalls = t.mock.method(offerEngine, "handleSlotFreedAfterCommit");

  const changed = await changeSlotTime(slot.id, { startTime: "14:00", endTime: "14:30" });
  const callCount = engineCalls.mock.callCount();
  t.mock.restoreAll();
  const offers = await myOffersData(USERS.AN);

  assert.equal(changed.status, 200, JSON.stringify(changed.body));
  assert.equal(callCount, 0);
  const after = await listOffers(slot.id);
  assert.deepEqual(after.map(({ id, status, expiresAt }) => ({ id, status, expiresAt })), [
    { id: offer.id, status: "pending", expiresAt: offer.expiresAt },
  ]);
  assert.equal(offers.length, 1);
  assert.deepEqual(
    { id: offers[0].id, status: offers[0].status, startTime: offers[0].startTime, endTime: offers[0].endTime },
    { id: offer.id, status: "pending", startTime: "14:00", endTime: "14:30" },
  );
  await assertInvariants();
});

test("MA-05 BR-13 R-26 moving S to start in less than 30 minutes is not checked against the lead time again: the change succeeds and An's offer stays pending (known limitation)", async (t) => {
  await entry(AN, "urgent");
  const slot = await createSlot({ doctorId: HUNG, startInMinutes: INITIAL_START_IN_MINUTES });
  const newStart = await localTimeIn(NEW_START_IN_MINUTES);
  const newEnd = await localTimeIn(NEW_END_IN_MINUTES);
  // AI đề xuất: PUT /api/slots/:id không đổi ngày; gần nửa đêm giờ mới rơi sang ngày khác nên không dựng được kịch bản.
  if (newStart.date !== slot.date || newEnd.date !== slot.date) {
    t.skip(`giờ mới không cùng ngày với slot ${slot.date} (gần nửa đêm theo ${APP_TIME_ZONE})`);
    return;
  }
  const offer = await offerFromEngine(slot.id);

  const changed = await changeSlotTime(slot.id, { startTime: newStart.time, endTime: newEnd.time });
  const offers = await myOffersData(USERS.AN);

  assert.equal(changed.status, 200, JSON.stringify(changed.body));
  const after = await listOffers(slot.id);
  assert.deepEqual(after.map(({ id, status, expiresAt }) => ({ id, status, expiresAt })), [
    { id: offer.id, status: "pending", expiresAt: offer.expiresAt },
  ]);
  assert.deepEqual(
    { id: offers[0].id, status: offers[0].status, startTime: offers[0].startTime },
    { id: offer.id, status: "pending", startTime: newStart.time.slice(0, 5) },
  );
  await assertInvariants({ skip: ["I-W7"], reason: R26_REASON });
});
