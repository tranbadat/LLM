// Kiểm thử API-02 `GET /api/waiting-list` với `pendingOffer` thật (US-05, CT-08; T101 đến T103): mỗi mục chờ trả đề xuất
// pending hiện tại (nếu có), không trả lịch sử đề xuất (BR-14; FR-022; D-13, D-36). Đề xuất do Offer Engine tạo qua
// luồng thật (freeSlot, hủy lịch, từ chối, lượt quét); HTTP thật trên CSDL kiểm thử riêng. Hợp đồng theo
// contracts/waiting-list.md "Đối tượng Mục chờ". File tự bỏ OFFER_* của shell nên thời hạn phản hồi là mặc định 15 phút.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  USERS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  HUNG_DETAILS,
  ENTRY_FIELDS,
  useIntegrationHooks,
  request,
  addEntry,
  cancel,
  confirmAppointment,
  acceptOffer,
  declineOffer,
  createSlotAt,
  freeSlot,
  expireOffer,
  listOffers,
  assertInvariants,
} = require("./helpers/offerFixtures");
const offerSweeper = require("../src/engine/offerSweeper");

// L6 (checkpoint T042): Engine đọc process.env ở lần xét đầu và giữ kết quả; bỏ OFFER_* thừa hưởng từ shell.
delete process.env.OFFER_TTL_MINUTES;
delete process.env.OFFER_SWEEP_INTERVAL_SECONDS;

const { AN, HUY, NAM } = PATIENTS;
const { TIM_MACH } = SPECIALIZATIONS;
const { HUNG_TIM_MACH: HUNG, TUAN_TIM_MACH: TUAN } = DOCTORS;
const FUTURE_DAYS = 3;
const DEFAULT_TTL_SECONDS = 15 * 60;
const REOPENED = "slot_reopened";
// Trường của pendingOffer (contracts/waiting-list.md "Đối tượng Mục chờ").
const PENDING_OFFER_FIELDS = Object.freeze([
  "id",
  "slotId",
  "doctorName",
  "date",
  "startTime",
  "endTime",
  "expiresAt",
  "remainingSeconds",
]);

useIntegrationHooks(test);

// ---------- Tiện ích chỉ dùng trong file này ----------

async function waitingList(status) {
  const query = status ? `?status=${status}` : "";
  const result = await request(`/api/waiting-list${query}`, { userId: USERS.MAI_STAFF });
  assert.equal(result.status, 200, JSON.stringify(result.body));
  return result.body.data;
}

function entryOf(entries, entryId) {
  const found = entries.find((item) => item.id === entryId);
  assert.ok(found, `không có mục chờ ${entryId} trong danh sách`);
  return found;
}

function sortedKeys(object) {
  return Object.keys(object).sort();
}

async function pendingOfferOf(slotId) {
  const pending = (await listOffers(slotId)).filter((offer) => offer.status === "pending");
  assert.equal(pending.length, 1, `slot ${slotId} cần đúng một đề xuất pending`);
  return pending[0];
}

// An (urgent) và Huy (high) chờ Tim mạch; Engine tạo đề xuất pending cho An ở S (bác sĩ Hùng 09:00-09:30).
async function givenAnHoldsOffer() {
  const anEntry = await addEntry({ patientId: AN, specializationId: TIM_MACH, priority: "urgent" });
  const huyEntry = await addEntry({ patientId: HUY, specializationId: TIM_MACH, priority: "high" });
  const slot = await createSlotAt({ doctorId: HUNG, daysAhead: FUTURE_DAYS, startTime: "09:00", endTime: "09:30" });
  await freeSlot(slot.id, REOPENED);
  const offer = await pendingOfferOf(slot.id);
  assert.equal(offer.entryId, anEntry.id);
  return { anEntry, huyEntry, slot, offer };
}

// pendingOffer mong đợi dựng từ dòng đề xuất đọc bằng SQL; remainingSeconds so riêng vì phụ thuộc thời điểm gọi.
function expectedPendingOffer(offer, slot) {
  return {
    id: offer.id,
    slotId: slot.id,
    doctorName: HUNG_DETAILS.doctorName,
    date: slot.date,
    startTime: slot.startTime.slice(0, 5),
    endTime: slot.endTime.slice(0, 5),
    expiresAt: offer.expiresAt.toISOString(),
  };
}

function assertPendingOffer(actual, offer, slot) {
  assert.ok(actual, "pendingOffer phải có giá trị");
  assert.deepEqual(sortedKeys(actual), [...PENDING_OFFER_FIELDS].sort());
  const { remainingSeconds, ...rest } = actual;
  assert.deepEqual(rest, expectedPendingOffer(offer, slot));
  assert.ok(Number.isInteger(remainingSeconds), `${remainingSeconds}`);
  assert.ok(remainingSeconds > 0 && remainingSeconds <= DEFAULT_TTL_SECONDS, `${remainingSeconds}`);
}

// ---------- T101: AC-5.1 ----------

test("AC-5.1 BR-14 FR-022 D-36 the entry holding a pending offer shows pendingOffer with id, slotId, doctorName, date, startTime, endTime, expiresAt and remainingSeconds; other entries show pendingOffer null", async () => {
  const { anEntry, huyEntry, slot, offer } = await givenAnHoldsOffer();
  const namEntry = await addEntry({ patientId: NAM, specializationId: TIM_MACH, doctorId: TUAN, priority: "normal" });

  const entries = await waitingList();

  assert.deepEqual(entries.map((item) => item.id), [anEntry.id, huyEntry.id, namEntry.id]);
  for (const item of entries) {
    assert.deepEqual(sortedKeys(item), [...ENTRY_FIELDS].sort(), `trường của mục chờ ${item.id}`);
  }
  assertPendingOffer(entryOf(entries, anEntry.id).pendingOffer, offer, slot);
  assert.equal(entryOf(entries, huyEntry.id).pendingOffer, null);
  const nam = entryOf(entries, namEntry.id);
  assert.deepEqual(
    {
      patientName: nam.patientName,
      patientPhone: nam.patientPhone,
      specialization: nam.specialization,
      doctorId: nam.doctorId,
      doctorName: nam.doctorName,
      priority: nam.priority,
      status: nam.status,
      createdAt: nam.createdAt,
      pendingOffer: nam.pendingOffer,
    },
    {
      patientName: namEntry.patientName,
      patientPhone: namEntry.patientPhone,
      specialization: "Tim mạch",
      doctorId: TUAN,
      doctorName: namEntry.doctorName,
      priority: "normal",
      status: "active",
      createdAt: namEntry.createdAt,
      pendingOffer: null,
    },
  );
});

test("AC-5.1 D3-22 the filtered list by specialization also carries the pending offer", async () => {
  const { anEntry, slot, offer } = await givenAnHoldsOffer();

  const result = await request(`/api/waiting-list?specializationId=${TIM_MACH}`, { userId: USERS.MAI_STAFF });

  assert.equal(result.status, 200);
  assertPendingOffer(entryOf(result.body.data, anEntry.id).pendingOffer, offer, slot);
});

// ---------- T102: AC-5.2 ----------

test("AC-5.2 BR-07 HT-BR-10 HT-BR-11 after An accepts, staff see her booked appointment for the date of S, confirm and cancel work as before, An's entry moves to fulfilled and Huy then holds the offer for S", async () => {
  const { anEntry, huyEntry, slot } = await givenAnHoldsOffer();
  const { offer: anOffer } = await givenAccepted(slot);

  const appointments = await request(`/api/appointments?date=${slot.date}`, { userId: USERS.MAI_STAFF });
  const anAppointment = appointments.body.data.find((item) => item.id === anOffer.appointmentId);
  const confirmed = await confirmAppointment(anOffer.appointmentId);
  const active = await waitingList();
  const fulfilled = await waitingList("fulfilled");
  const cancelled = await cancel(anOffer.appointmentId);
  const afterCancel = await waitingList();

  assert.equal(appointments.status, 200);
  assert.deepEqual(
    { patientId: anAppointment.patientId, slotId: anAppointment.slotId, status: anAppointment.status },
    { patientId: AN, slotId: slot.id, status: "booked" },
  );
  assert.equal(confirmed.status, "confirmed");
  assert.deepEqual(active.map((item) => item.id), [huyEntry.id]);
  assert.equal(entryOf(active, huyEntry.id).pendingOffer, null);
  assert.deepEqual(fulfilled.map((item) => ({ id: item.id, status: item.status, pendingOffer: item.pendingOffer })), [
    { id: anEntry.id, status: "fulfilled", pendingOffer: null },
  ]);
  assert.equal(cancelled.status, "cancelled");
  assertPendingOffer(entryOf(afterCancel, huyEntry.id).pendingOffer, await pendingOfferOf(slot.id), slot);
  await assertInvariants();
});

async function givenAccepted(slot) {
  const pending = await pendingOfferOf(slot.id);
  const result = await acceptOffer(pending.id);
  assert.equal(result.status, 200, JSON.stringify(result.body));
  return { offer: result.body.data.offer };
}

// ---------- T103: AC-5.3 ----------

test("AC-5.3 BR-14 FR-022 D-13 after An declines, only Huy's entry shows the current pending offer for S, An's shows null and no entry carries an offer history field", async () => {
  const { anEntry, huyEntry, slot, offer } = await givenAnHoldsOffer();

  assert.equal((await declineOffer(offer.id)).status, 200);
  const entries = await waitingList();

  assert.equal(entryOf(entries, anEntry.id).pendingOffer, null);
  assertPendingOffer(entryOf(entries, huyEntry.id).pendingOffer, await pendingOfferOf(slot.id), slot);
  for (const item of entries) {
    assert.deepEqual(sortedKeys(item), [...ENTRY_FIELDS].sort(), `trường của mục chờ ${item.id}`);
  }
});

test("AC-5.3 BR-09 D-13 after An lets the offer expire and a sweep runs, only Huy's entry shows the current pending offer for S and An's shows null", async () => {
  const { anEntry, huyEntry, slot, offer } = await givenAnHoldsOffer();

  await expireOffer(offer.id);
  await offerSweeper.sweepOnce();
  const entries = await waitingList();

  assert.equal(entryOf(entries, anEntry.id).pendingOffer, null);
  assertPendingOffer(entryOf(entries, huyEntry.id).pendingOffer, await pendingOfferOf(slot.id), slot);
  for (const item of entries) {
    assert.deepEqual(sortedKeys(item), [...ENTRY_FIELDS].sort(), `trường của mục chờ ${item.id}`);
  }
});
