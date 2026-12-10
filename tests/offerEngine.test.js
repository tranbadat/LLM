// Kiểm thử Offer Engine (US-02 phần Engine, CT-02; T024 đến T037, T041, test bổ sung ở checkpoint T042): gọi trực tiếp
// offerEngine.handleSlotFreed qua helper freeSlot trên slot do helper tạo, đọc appointment_offers bằng SQL.
// Chưa cần hook sau commit (Phase 5) hay API-04 (Phase 9). Tên test bắt đầu bằng mã AC, MA, FR hoặc D.
// Slot cố định đặt ở ngày hôm nay + FUTURE_DAYS (giờ Asia/Ho_Chi_Minh) để luôn đủ lead time và không chạm dữ liệu
// mẫu. File tự bỏ OFFER_* của shell nên thời hạn phản hồi là mặc định 15 phút (AC-4.11, D-33).
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CONCURRENCY_ROUNDS,
  LOCK_TEST_TIMEOUT_MS,
  LEAD_TIME_TOLERANCE_SECONDS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  TRIGGER_REASONS,
  useIntegrationHooks,
  resetDatabase,
  addEntry,
  book,
  blockSlot,
  createSlot,
  createSlotAt,
  slotStatus,
  setEntryCreatedAt,
  closeEntry,
  findEntry,
  freeSlot,
  setOfferStatus,
  listOffers,
  listOffersByPatient,
  createBarrier,
  runConcurrently,
  assertInvariants,
  APP_TIME_ZONE,
  pool,
} = require("./helpers/offerFixtures");

// L6 (checkpoint T042): Engine đọc process.env ở lần xét đầu và giữ kết quả. Bỏ OFFER_* thừa hưởng từ shell để file
// luôn chạy với giá trị mặc định (thời hạn 15 phút) mà các test khẳng định.
delete process.env.OFFER_TTL_MINUTES;
delete process.env.OFFER_SWEEP_INTERVAL_SECONDS;

const { AN, HUY, NHI, NAM } = PATIENTS;
const { TIM_MACH, DA_LIEU } = SPECIALIZATIONS;
const { HUNG_TIM_MACH: HUNG, TUAN_TIM_MACH: TUAN, MAI_DA_LIEU: MAI } = DOCTORS;
const FUTURE_DAYS = 3;
const LEAD_TIME_MINUTES = 30;
const DEFAULT_TTL_SECONDS = 15 * 60;
const SECONDS_PER_MINUTE = 60;
const MISSING_SLOT_ID = 999999;
const CANCELLED = "appointment_cancelled";
// Ngày đã qua bất kỳ, dùng để đặt thời điểm vào danh sách chờ theo giờ Việt Nam (AC-2.4).
const ENTRY_DAY = "2026-12-01";

useIntegrationHooks(test);

// ---------- Tiện ích chỉ dùng trong file này ----------

function slotAt(doctorId, startTime, endTime, daysAhead = FUTURE_DAYS) {
  return createSlotAt({ doctorId, daysAhead, startTime, endTime });
}

function entry(patientId, specializationId, priority, doctorId) {
  return addEntry({ patientId, specializationId, priority, doctorId });
}

function enteredAt(time) {
  return `${ENTRY_DAY}T${time}:00+07:00`;
}

async function pendingOffers(slotId) {
  return (await listOffers(slotId)).filter((offer) => offer.status === "pending");
}

// Slot có đúng một đề xuất pending, gắn với mục chờ đã cho; trả về đề xuất đó.
async function assertSinglePending(slotId, expectedEntry) {
  const pending = await pendingOffers(slotId);
  assert.equal(pending.length, 1, `slot ${slotId} phải có đúng một đề xuất pending`);
  assert.equal(pending[0].entryId, expectedEntry.id);
  assert.equal(pending[0].patientId, expectedEntry.patientId);
  return pending[0];
}

async function assertNoOffer(slotId) {
  assert.deepEqual(await listOffers(slotId), []);
  assert.equal(await slotStatus(slotId), "available");
}

// ---------- T024: AC-2.1 (vế tạo đề xuất), AC-2.10 (vế Engine) ----------

test("AC-2.1 BR-05 BR-06 the only candidate gets exactly one pending offer for S expiring 15 minutes after creation", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");

  await freeSlot(slot.id, CANCELLED);

  const offers = await listOffers(slot.id);
  assert.equal(offers.length, 1);
  assert.equal(offers[0].status, "pending");
  assert.equal(offers[0].entryId, an.id);
  assert.equal(offers[0].patientId, AN);
  assert.equal(offers[0].ttlSeconds, DEFAULT_TTL_SECONDS);
  assert.equal(offers[0].closedAt, null);
  assert.equal(await slotStatus(slot.id), "available");
  await assertInvariants();
});

test("AC-2.10 BR-12 FR-013 with no matching active entry no offer is created and S stays available", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");

  await freeSlot(slot.id, CANCELLED);
  await assertNoOffer(slot.id);

  await entry(NHI, DA_LIEU, "urgent");
  await freeSlot(slot.id, CANCELLED);
  await assertNoOffer(slot.id);
});

test("BR-10 R-05 the Engine stops when S is not available or does not exist", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  await blockSlot(slot.id);

  await freeSlot(slot.id, CANCELLED);
  await freeSlot(MISSING_SLOT_ID, CANCELLED);

  assert.deepEqual(await listOffers(slot.id), []);
  assert.deepEqual(await listOffersByPatient(AN), []);
});

// ---------- T025: AC-2.4 thứ tự chọn ----------

test("AC-2.4 BR-04 the highest priority wins, then the earliest entry time within the same priority", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const huy = await entry(HUY, TIM_MACH, "normal");
  const nhi = await entry(NHI, TIM_MACH, "high");
  const nam = await entry(NAM, TIM_MACH, "high");
  await setEntryCreatedAt(huy.id, enteredAt("07:00"));
  await setEntryCreatedAt(nhi.id, enteredAt("09:00"));
  await setEntryCreatedAt(nam.id, enteredAt("08:00"));

  await freeSlot(slot.id, CANCELLED);

  await assertSinglePending(slot.id, nam);
  assert.equal((await listOffers(slot.id)).length, 1);
});

test("AC-2.4 BR-04 with the same priority and entry time the smaller entry id wins", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const nhi = await entry(NHI, TIM_MACH, "high");
  const huy = await entry(HUY, TIM_MACH, "high");
  await setEntryCreatedAt(huy.id, enteredAt("08:00"));
  await setEntryCreatedAt(nhi.id, enteredAt("08:00"));
  assert.ok(nhi.id < huy.id);

  await freeSlot(slot.id, CANCELLED);

  await assertSinglePending(slot.id, nhi);
});

test("AC-2.4 BR-04 urgent wins over high even when the urgent entry joined later", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const nam = await entry(NAM, TIM_MACH, "high");
  const an = await entry(AN, TIM_MACH, "urgent");
  await setEntryCreatedAt(nam.id, enteredAt("07:00"));
  await setEntryCreatedAt(an.id, enteredAt("09:00"));

  await freeSlot(slot.id, CANCELLED);

  await assertSinglePending(slot.id, an);
});

// ---------- T026: AC-2.5 và D-40 ----------

test("AC-2.5 D-40 entries of another specialization or another designated doctor are skipped and stay unchanged", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent", TUAN);
  const nhi = await entry(NHI, DA_LIEU, "urgent");
  const huy = await entry(HUY, TIM_MACH, "normal");

  await freeSlot(slot.id, CANCELLED);

  await assertSinglePending(slot.id, huy);
  const anAfter = await findEntry(an.id);
  assert.equal(anAfter.status, "active");
  assert.equal(anAfter.doctorId, TUAN);
  assert.equal((await findEntry(nhi.id)).status, "active");
  assert.deepEqual(await listOffersByPatient(AN), []);
  assert.deepEqual(await listOffersByPatient(NHI), []);
});

// ---------- T027: AC-2.6 và AC-2.16 (trùng giờ với lịch hẹn đang hoạt động) ----------

test("AC-2.6 BR-03 d a patient with an overlapping active appointment at another doctor is skipped", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const anAppointmentSlot = await slotAt(TUAN, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  const huy = await entry(HUY, TIM_MACH, "normal");
  await book(AN, anAppointmentSlot.id);

  await freeSlot(slot.id, CANCELLED);

  await assertSinglePending(slot.id, huy);
  assert.equal((await findEntry(an.id)).status, "active");
});

test("AC-2.16 D-31 an appointment 08:00-08:30 only touches S 08:30-09:00 at the edge and does not block the offer", async () => {
  const slot = await slotAt(HUNG, "08:30", "09:00");
  const anAppointmentSlot = await slotAt(TUAN, "08:00", "08:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  await entry(HUY, TIM_MACH, "normal");
  await book(AN, anAppointmentSlot.id);

  await freeSlot(slot.id, CANCELLED);

  await assertSinglePending(slot.id, an);
});

test("AC-2.16 D-31 an appointment 08:15-08:45 overlaps S 08:30-09:00 so the next candidate gets S", async () => {
  const slot = await slotAt(HUNG, "08:30", "09:00");
  const anAppointmentSlot = await slotAt(TUAN, "08:15", "08:45");
  await entry(AN, TIM_MACH, "urgent");
  const huy = await entry(HUY, TIM_MACH, "normal");
  await book(AN, anAppointmentSlot.id);

  await freeSlot(slot.id, CANCELLED);

  await assertSinglePending(slot.id, huy);
});

// ---------- T028: AC-2.7 và AC-2.15 (đề xuất pending trùng giờ qua mục chờ khác) ----------

test("AC-2.7 BR-03 f BR-15 a patient holding a pending offer overlapping S through another entry is skipped", async () => {
  const dermatologySlot = await slotAt(MAI, "09:00", "09:30");
  const slot = await slotAt(HUNG, "09:15", "09:45");
  const anCardiology = await entry(AN, TIM_MACH, "urgent");
  const anDermatology = await entry(AN, DA_LIEU, "urgent");
  const huy = await entry(HUY, TIM_MACH, "normal");
  await freeSlot(dermatologySlot.id, CANCELLED);
  await assertSinglePending(dermatologySlot.id, anDermatology);

  await freeSlot(slot.id, CANCELLED);

  await assertSinglePending(slot.id, huy);
  assert.equal((await findEntry(anCardiology.id)).status, "active");
  const anOffers = await listOffersByPatient(AN);
  assert.deepEqual(anOffers.map((offer) => offer.entryId), [anDermatology.id]);
});

test("AC-2.15 BR-05 the patient gets a separate offer for U through another specialization when U does not overlap T", async () => {
  const cardiologySlot = await slotAt(HUNG, "09:00", "09:30");
  const dermatologySlot = await slotAt(MAI, "10:00", "10:30");
  const anCardiology = await entry(AN, TIM_MACH, "urgent");
  const anDermatology = await entry(AN, DA_LIEU, "urgent");
  await entry(NHI, DA_LIEU, "normal");
  await freeSlot(cardiologySlot.id, CANCELLED);
  await assertSinglePending(cardiologySlot.id, anCardiology);

  await freeSlot(dermatologySlot.id, CANCELLED);

  await assertSinglePending(dermatologySlot.id, anDermatology);
  const anPending = (await listOffersByPatient(AN)).filter((offer) => offer.status === "pending");
  assert.equal(anPending.length, 2);
  await assertInvariants();
});

test("AC-2.15 BR-03 f the patient is skipped for U through another specialization when U overlaps T", async () => {
  const cardiologySlot = await slotAt(HUNG, "09:00", "09:30");
  const dermatologySlot = await slotAt(MAI, "09:15", "09:45");
  const anCardiology = await entry(AN, TIM_MACH, "urgent");
  await entry(AN, DA_LIEU, "urgent");
  const nhi = await entry(NHI, DA_LIEU, "normal");
  await freeSlot(cardiologySlot.id, CANCELLED);
  await assertSinglePending(cardiologySlot.id, anCardiology);

  await freeSlot(dermatologySlot.id, CANCELLED);

  await assertSinglePending(dermatologySlot.id, nhi);
});

// ---------- T029: AC-2.8 lead time (BR-16) ----------

test("AC-2.8 BR-16 a slot starting in 20 minutes gets no offer and stays available", async () => {
  const slot = await createSlot({ doctorId: HUNG, startInMinutes: 20 });
  await entry(AN, TIM_MACH, "urgent");

  await freeSlot(slot.id, CANCELLED);

  await assertNoOffer(slot.id);
});

test("AC-2.8 BR-16 at the 30 minute boundary: no offer 10 seconds before it, an offer 10 seconds after it", async () => {
  const toleranceMinutes = LEAD_TIME_TOLERANCE_SECONDS / SECONDS_PER_MINUTE;
  const justBefore = await createSlot({ doctorId: HUNG, startInMinutes: LEAD_TIME_MINUTES - toleranceMinutes });
  const justAfter = await createSlot({ doctorId: HUNG, startInMinutes: LEAD_TIME_MINUTES + toleranceMinutes });
  const an = await entry(AN, TIM_MACH, "urgent");

  await freeSlot(justBefore.id, CANCELLED);
  await freeSlot(justAfter.id, CANCELLED);

  await assertNoOffer(justBefore.id);
  await assertSinglePending(justAfter.id, an);
  await assertInvariants();
});

// L4 (checkpoint T042): now() cố định trong một giao dịch, nên chèn slot và kiểm lead time trong cùng giao dịch ghim
// được biên chính xác tới micro giây mà không phụ thuộc đồng hồ chạy test.
async function insertSlotBeforeLeadBoundary(client, microsecondsEarlier) {
  const result = await client.query(
    `with t as (
       select (now() at time zone $2::text) + make_interval(mins => $3::int)
         - $4::int * interval '1 microsecond' as start_local
     ), e as (
       select start_local, start_local + make_interval(mins => $3::int) as end_local from t
     )
     insert into slots (doctor_id, date, start_time, end_time, status)
     select $1::int, start_local::date, start_local::time,
       case when end_local::date = start_local::date then end_local::time else time '23:59:59.999999' end,
       'available'
     from e
     returning id`,
    [HUNG, APP_TIME_ZONE, LEAD_TIME_MINUTES, microsecondsEarlier],
  );
  return result.rows[0].id;
}

test("AC-2.8 BR-16 a slot starting exactly 30 minutes from now is outside the lead time, one microsecond earlier is inside", async () => {
  const offerRepository = require("../src/repositories/offerRepository");
  const client = await pool.connect();
  const isWithin = (slotId) =>
    offerRepository.isWithinLeadTime(client, { slotId, leadMinutes: LEAD_TIME_MINUTES, timeZone: APP_TIME_ZONE });
  try {
    await client.query("begin");
    const atBoundary = await insertSlotBeforeLeadBoundary(client, 0);
    const justInside = await insertSlotBeforeLeadBoundary(client, 1);

    assert.equal(await isWithin(atBoundary), false, "đúng 30 phút vẫn được đề xuất (AC-2.8)");
    assert.equal(await isWithin(justInside), true);
  } finally {
    await client.query("rollback");
    client.release();
  }
});

test("AC-2.8 HT-GAP-04 a slot that has already started gets no offer", async () => {
  const slot = await createSlot({ doctorId: HUNG, startInMinutes: -LEAD_TIME_MINUTES });
  await entry(AN, TIM_MACH, "urgent");

  await freeSlot(slot.id, CANCELLED);

  await assertNoOffer(slot.id);
});

// ---------- T030: AC-2.14 một đề xuất mỗi mục chờ ----------

test("AC-2.14 BR-05 b an entry holding a pending offer for a non-overlapping T is skipped and the next candidate gets S", async () => {
  const slotT = await slotAt(HUNG, "09:00", "09:30");
  const slotS = await slotAt(HUNG, "11:00", "11:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  const huy = await entry(HUY, TIM_MACH, "normal");
  await freeSlot(slotT.id, CANCELLED);
  await assertSinglePending(slotT.id, an);

  await freeSlot(slotS.id, CANCELLED);

  await assertSinglePending(slotS.id, huy);
  assert.equal((await listOffersByPatient(AN)).length, 1);
});

test("AC-2.14 D-25 once the offer for T ends (declined, expired, superseded) the still-active entry is considered again", async () => {
  const an = await entry(AN, TIM_MACH, "urgent");
  await entry(HUY, TIM_MACH, "normal");
  const endings = [["declined"], ["expired"], ["superseded", { supersededReason: "slot_taken" }]];

  for (const [index, [status, options]] of endings.entries()) {
    const daysAhead = FUTURE_DAYS + index;
    const slotT = await slotAt(HUNG, "09:00", "09:30", daysAhead);
    const slotS = await slotAt(TUAN, "11:00", "11:30", daysAhead);
    await freeSlot(slotT.id, CANCELLED);
    const offerT = await assertSinglePending(slotT.id, an);
    await setOfferStatus(offerT.id, status, options);
    assert.equal((await findEntry(an.id)).status, "active");

    await freeSlot(slotS.id, CANCELLED);

    const offerS = await assertSinglePending(slotS.id, an);
    // Kết thúc đề xuất của S để mục An trống cho vòng kế tiếp.
    await setOfferStatus(offerS.id, "declined");
  }
  await assertInvariants();
});

// ---------- T031: AC-2.17 đặt trực tiếp không đóng mục chờ ----------

test("AC-2.17 D-28 a direct booking keeps the entry active and does not block a non-overlapping S", async () => {
  const slotT = await slotAt(TUAN, "09:00", "09:30");
  const slotS = await slotAt(HUNG, "10:00", "10:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  await entry(HUY, TIM_MACH, "normal");
  await book(AN, slotT.id);
  assert.equal((await findEntry(an.id)).status, "active");

  await freeSlot(slotS.id, CANCELLED);

  await assertSinglePending(slotS.id, an);
});

test("AC-2.17 BR-03 d a direct booking overlapping S makes the patient skipped", async () => {
  const slotT = await slotAt(TUAN, "09:00", "09:30");
  const slotS = await slotAt(HUNG, "09:15", "09:45");
  const an = await entry(AN, TIM_MACH, "urgent");
  const huy = await entry(HUY, TIM_MACH, "normal");
  await book(AN, slotT.id);

  await freeSlot(slotS.id, CANCELLED);

  await assertSinglePending(slotS.id, huy);
  assert.equal((await findEntry(an.id)).status, "active");
});

// ---------- T032: AC-2.9 (vế Engine), BR-13 ----------

test("AC-2.9 BR-13 reasons outside the five trigger reasons never create an offer", async (t) => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  // F5 (checkpoint CT-03): lý do không hợp lệ được ghi console.warn; test này chỉ kiểm việc không có đề xuất.
  t.mock.method(console, "warn", () => {});

  for (const reason of ["slot_created", "seed", "slot_time_changed", "", undefined, null]) {
    await freeSlot(slot.id, reason);
  }
  assert.deepEqual(await listOffers(slot.id), []);

  // Đối chứng: cùng slot, cùng ứng viên, lý do hợp lệ thì có đề xuất.
  await freeSlot(slot.id, CANCELLED);
  await assertSinglePending(slot.id, an);
});

test("BR-13 FR-005 D-29 each of the five trigger reasons lets the Engine create an offer", async () => {
  const an = await entry(AN, TIM_MACH, "urgent");

  for (const [index, reason] of TRIGGER_REASONS.entries()) {
    const slot = await slotAt(HUNG, "09:00", "09:30", FUTURE_DAYS + index);
    await freeSlot(slot.id, reason);
    const offer = await assertSinglePending(slot.id, an);
    await setOfferStatus(offer.id, "declined");
  }
  assert.equal((await listOffersByPatient(AN)).length, TRIGGER_REASONS.length);
});

// F5 (AI đề xuất, Human duyệt ở checkpoint CT-03): một nguồn duy nhất cho lý do kích hoạt, lý do sai không còn im lặng.
test("BR-13 D-29 the Engine exports the five trigger reasons as one frozen TRIGGER_REASON object", () => {
  const offerEngine = require("../src/engine/offerEngine");

  assert.deepEqual(offerEngine.TRIGGER_REASON, {
    APPOINTMENT_CANCELLED: "appointment_cancelled",
    SLOT_REOPENED: "slot_reopened",
    OFFER_DECLINED: "offer_declined",
    OFFER_EXPIRED: "offer_expired",
    ENTRY_REMOVED: "entry_removed",
  });
  assert.ok(Object.isFrozen(offerEngine.TRIGGER_REASON));
  assert.deepEqual(Object.values(offerEngine.TRIGGER_REASON), TRIGGER_REASONS);
});

test("BR-13 FR-006 a reason outside the five trigger reasons is logged with console.warn including slotId and reason and creates no offer", async (t) => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  const misspelled = "slot_reopend";
  const warned = t.mock.method(console, "warn", () => {});

  const ignored = await freeSlot(slot.id, misspelled);
  await freeSlot(slot.id, CANCELLED);
  const warnings = warned.mock.calls.map((call) => call.arguments);
  t.mock.restoreAll();

  assert.equal(ignored, null);
  assert.equal(warnings.length, 1, "phải có đúng một cảnh báo (cho lý do sai); lý do hợp lệ không bị cảnh báo");
  assert.ok(warnings[0].some((arg) => arg && arg.slotId === slot.id && arg.reason === misspelled));
  await assertSinglePending(slot.id, an);
});

// ---------- T033: BR-03 (e) theo bệnh nhân (D-38) ----------

async function assertNotReofferedAfterReAdd(endStatus, reason) {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const oldEntry = await entry(AN, TIM_MACH, "urgent");
  const huy = await entry(HUY, TIM_MACH, "normal");
  await freeSlot(slot.id, CANCELLED);
  const first = await assertSinglePending(slot.id, oldEntry);
  await setOfferStatus(first.id, endStatus);
  await closeEntry(oldEntry.id, "removed");
  const newEntry = await entry(AN, TIM_MACH, "urgent");

  await freeSlot(slot.id, reason);

  await assertSinglePending(slot.id, huy);
  const anOffers = await listOffersByPatient(AN);
  assert.deepEqual(anOffers.map((offer) => [offer.id, offer.status]), [[first.id, endStatus]]);
  assert.equal((await findEntry(newEntry.id)).status, "active");
  await assertInvariants();
}

test("D-38 BR-03 e a patient who declined S is not offered S again, even through a re-added entry", async () => {
  await assertNotReofferedAfterReAdd("declined", "offer_declined");
});

test("D-38 BR-03 e a patient who let the offer for S expire is not offered S again, even through a re-added entry", async () => {
  await assertNotReofferedAfterReAdd("expired", "offer_expired");
});

// ---------- T034: MA-06 (D-39) ----------

test("MA-06 D-39 a superseded (slot_taken) offer does not exclude the patient when S is free again", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  await entry(HUY, TIM_MACH, "normal");
  await freeSlot(slot.id, CANCELLED);
  const first = await assertSinglePending(slot.id, an);
  await setOfferStatus(first.id, "superseded", { supersededReason: "slot_taken" });

  await freeSlot(slot.id, "slot_reopened");

  const second = await assertSinglePending(slot.id, an);
  assert.notEqual(second.id, first.id);
});

test("MA-06 D-39 a superseded (entry_removed) offer does not exclude the re-added patient when S is free again", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const oldEntry = await entry(AN, TIM_MACH, "urgent");
  await entry(HUY, TIM_MACH, "normal");
  await freeSlot(slot.id, CANCELLED);
  const first = await assertSinglePending(slot.id, oldEntry);
  await setOfferStatus(first.id, "superseded", { supersededReason: "entry_removed" });
  await closeEntry(oldEntry.id, "removed");
  const newEntry = await entry(AN, TIM_MACH, "urgent");

  await freeSlot(slot.id, "entry_removed");

  await assertSinglePending(slot.id, newEntry);
  await assertInvariants();
});

// ---------- T035: AC-2.11 đồng thời trên one_pending_offer_per_slot ----------

test("AC-2.11 BR-05 a concurrent and repeated evaluations of S keep the existing pending offer of An unchanged", { timeout: LOCK_TEST_TIMEOUT_MS }, async () => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    await resetDatabase();
    const slot = await slotAt(HUNG, "09:00", "09:30");
    const an = await entry(AN, TIM_MACH, "urgent");
    await entry(HUY, TIM_MACH, "normal");
    await freeSlot(slot.id, CANCELLED);
    const before = await listOffers(slot.id);
    assert.equal(before.length, 1);
    assert.equal(before[0].entryId, an.id);

    await runConcurrently(2, () => freeSlot(slot.id, CANCELLED));
    await freeSlot(slot.id, "slot_reopened");

    assert.deepEqual(await listOffers(slot.id), before, `vòng ${round}`);
    assert.deepEqual(await listOffersByPatient(HUY), [], `vòng ${round}`);
    await assertInvariants();
  }
});

test("AC-2.11 BR-05 a two concurrent evaluations of S without a pending offer create exactly one offer", { timeout: LOCK_TEST_TIMEOUT_MS }, async () => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    await resetDatabase();
    const slot = await slotAt(HUNG, "09:00", "09:30");
    const an = await entry(AN, TIM_MACH, "urgent");
    await entry(HUY, TIM_MACH, "normal");

    await runConcurrently(2, () => freeSlot(slot.id, CANCELLED));

    assert.equal((await listOffers(slot.id)).length, 1, `vòng ${round}`);
    await assertSinglePending(slot.id, an);
    await assertInvariants();
  }
});

test("AC-2.11 BR-05 a one_pending_offer_per_slot remains the last line of defense when the pending check is bypassed", async (t) => {
  const offerRepository = require("../src/repositories/offerRepository");
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  await entry(HUY, TIM_MACH, "normal");
  await freeSlot(slot.id, CANCELLED);
  const before = await listOffers(slot.id);
  // Giả lập bước 3 của R-05 không thấy đề xuất pending: Engine chọn Huy và vướng chỉ mục duy nhất của slot.
  t.mock.method(offerRepository, "hasPendingForSlot", async () => false);

  const result = await freeSlot(slot.id, CANCELLED);

  assert.equal(result, null);
  assert.deepEqual(await listOffers(slot.id), before);
  assert.deepEqual(await listOffersByPatient(HUY), []);
});

// ---------- T036: AC-2.14 đồng thời, hai slot khác giờ cùng trống (one_pending_offer_per_entry) ----------

test("AC-2.14 BR-05 b two non-overlapping slots freed concurrently give the top entry one offer and the other slot to the next", { timeout: LOCK_TEST_TIMEOUT_MS }, async () => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    await resetDatabase();
    const slots = [await slotAt(HUNG, "09:00", "09:30"), await slotAt(TUAN, "11:00", "11:30")];
    const an = await entry(AN, TIM_MACH, "urgent");
    const huy = await entry(HUY, TIM_MACH, "normal");

    await runConcurrently(2, (index) => freeSlot(slots[index].id, CANCELLED));

    const pending = await Promise.all(slots.map((slot) => pendingOffers(slot.id)));
    assert.deepEqual(pending.map((offers) => offers.length), [1, 1], `vòng ${round}`);
    const winners = pending.map((offers) => offers[0].entryId).sort((a, b) => a - b);
    assert.deepEqual(winners, [an.id, huy.id], `vòng ${round}`);
    await assertInvariants();
  }
});

// ---------- T037: AC-2.7 đồng thời, hai slot trùng giờ cùng trống (khóa dòng bệnh nhân, R-05) ----------

test("AC-2.7 BR-15 two overlapping slots freed concurrently give An exactly one offer and the other slot to its next", { timeout: LOCK_TEST_TIMEOUT_MS }, async () => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    await resetDatabase();
    const slotS = await slotAt(HUNG, "09:00", "09:30");
    const slotT = await slotAt(MAI, "09:15", "09:45");
    const anCardiology = await entry(AN, TIM_MACH, "urgent");
    const anDermatology = await entry(AN, DA_LIEU, "urgent");
    const huy = await entry(HUY, TIM_MACH, "normal");
    const nhi = await entry(NHI, DA_LIEU, "normal");

    await runConcurrently(2, (index) => freeSlot([slotS, slotT][index].id, CANCELLED));

    const anPending = (await listOffersByPatient(AN)).filter((offer) => offer.status === "pending");
    assert.equal(anPending.length, 1, `vòng ${round}`);
    const anGotS = anPending[0].slotId === slotS.id;
    await assertSinglePending(slotS.id, anGotS ? anCardiology : huy);
    await assertSinglePending(slotT.id, anGotS ? nhi : anDermatology);
    await assertInvariants();
  }
});

// ---------- Checkpoint T042: nhánh loại ứng viên (M2) và nhả khóa ứng viên bị loại (M1, D-47) ----------

const LOCK_NOT_AVAILABLE = "55P03";

// Thử khóa dòng bệnh nhân ở kết nối khác, không chờ: true nếu khóa được (không ai đang giữ).
async function canLockPatientNow(patientId) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("select id from patients where id = $1 for update nowait", [patientId]);
    return true;
  } catch (error) {
    if (error.code === LOCK_NOT_AVAILABLE) return false;
    throw error;
  } finally {
    await client.query("rollback");
    client.release();
  }
}

// Bọc offerRepository.isCandidateStillValid: cặp (slot, mục chờ) trong `rejected` bị loại, cặp khác kiểm thật.
function rejectCandidates(t, offerRepository, rejected, beforeReject = async () => {}) {
  const isCandidateStillValid = offerRepository.isCandidateStillValid;
  t.mock.method(offerRepository, "isCandidateStillValid", async (client, args) => {
    const isRejected = rejected.some((pair) => pair.slotId === args.slotId && pair.entryId === args.entryId);
    if (!isRejected) return isCandidateStillValid(client, args);
    await beforeReject();
    return false;
  });
}

test("R-05 I-W6 an entry closed right after it is selected is skipped and the next candidate gets the offer", async (t) => {
  const offerRepository = require("../src/repositories/offerRepository");
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  const huy = await entry(HUY, TIM_MACH, "normal");
  const findTopCandidate = offerRepository.findTopCandidate;
  // An bị gỡ ở giao dịch khác sau khi Engine chọn và trước khi Engine khóa: chỉ bước kiểm lại thấy được.
  t.mock.method(offerRepository, "findTopCandidate", async (client, args) => {
    const candidate = await findTopCandidate(client, args);
    if (candidate && candidate.entryId === an.id) await closeEntry(an.id, "removed");
    return candidate;
  });

  await freeSlot(slot.id, CANCELLED);
  t.mock.restoreAll();

  await assertSinglePending(slot.id, huy);
  assert.deepEqual(await listOffersByPatient(AN), []);
  await assertInvariants();
});

test("R-05 D-47 a rejected candidate's patient lock is released while the chosen candidate stays locked", async (t) => {
  const offerRepository = require("../src/repositories/offerRepository");
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  const huy = await entry(HUY, TIM_MACH, "normal");
  rejectCandidates(t, offerRepository, [{ slotId: slot.id, entryId: an.id }]);
  const insertPending = offerRepository.insertPending;
  const lockable = {};
  t.mock.method(offerRepository, "insertPending", async (client, args) => {
    lockable.an = await canLockPatientNow(AN);
    lockable.huy = await canLockPatientNow(HUY);
    return insertPending(client, args);
  });

  await freeSlot(slot.id, CANCELLED);
  t.mock.restoreAll();

  assert.equal(lockable.an, true, "khóa dòng của An (đã bị loại) phải được nhả trước khi xét Huy");
  assert.equal(lockable.huy, false, "khóa dòng của Huy (đang được đề xuất) phải còn giữ");
  await assertSinglePending(slot.id, huy);
});

test("R-05 D-47 two evaluations that reject each other's next candidate first do not deadlock", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  const offerRepository = require("../src/repositories/offerRepository");
  const slotX = await slotAt(HUNG, "09:00", "09:30");
  const slotY = await slotAt(MAI, "11:00", "11:30");
  const anCardiology = await entry(AN, TIM_MACH, "urgent");
  const anDermatology = await entry(AN, DA_LIEU, "normal");
  const huyDermatology = await entry(HUY, DA_LIEU, "urgent");
  const huyCardiology = await entry(HUY, TIM_MACH, "normal");
  // Lượt X khóa An rồi loại An, lượt Y khóa Huy rồi loại Huy; hàng rào bắt cả hai cùng giữ khóa đầu rồi mới đi tiếp,
  // nên X cần Huy và Y cần An đúng lúc người kia đang (hoặc vừa) giữ.
  rejectCandidates(
    t,
    offerRepository,
    [
      { slotId: slotX.id, entryId: anCardiology.id },
      { slotId: slotY.id, entryId: huyDermatology.id },
    ],
    createBarrier(2),
  );

  await runConcurrently(2, (index) => freeSlot([slotX, slotY][index].id, CANCELLED));
  t.mock.restoreAll();

  await assertSinglePending(slotX.id, huyCardiology);
  await assertSinglePending(slotY.id, anDermatology);
  await assertInvariants();
});

// ---------- T041: handleSlotFreedAfterCommit (R-03, FR-024, D-32) ----------

test("FR-024 D-32 handleSlotFreedAfterCommit logs an Engine error with slotId and reason and never rethrows", async (t) => {
  const offerEngine = require("../src/engine/offerEngine");
  const slotRepository = require("../src/repositories/slotRepository");
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  const failure = new Error("giả lập lỗi CSDL khi khóa slot");
  const logged = t.mock.method(console, "error", () => {});
  t.mock.method(slotRepository, "findForUpdate", async () => {
    throw failure;
  });

  const result = await offerEngine.handleSlotFreedAfterCommit({ slotId: slot.id, reason: CANCELLED });

  assert.equal(result, null);
  assert.equal(logged.mock.callCount(), 1);
  const args = logged.mock.calls[0].arguments;
  assert.ok(args.some((arg) => arg && arg.slotId === slot.id && arg.reason === CANCELLED));
  assert.ok(args.includes(failure));
  t.mock.restoreAll();
  await assertNoOffer(slot.id);
});

// L1 (checkpoint T042): lần "rollback" kế tiếp trên client vẫn rollback thật, để kết nối không còn giao dịch dở,
// nhưng báo lỗi cho Engine.
function failNextRollback(client, rollbackFailure) {
  const query = client.query;
  client.query = async (text, ...rest) => {
    if (text !== "rollback") return query.call(client, text, ...rest);
    client.query = query;
    await query.call(client, "rollback");
    throw rollbackFailure;
  };
}

test("FR-024 a failed rollback is logged and never hides the original Engine error", async (t) => {
  const offerEngine = require("../src/engine/offerEngine");
  const slotRepository = require("../src/repositories/slotRepository");
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  const failure = new Error("giả lập lỗi CSDL khi khóa slot");
  const rollbackFailure = new Error("giả lập lỗi khi rollback");
  const logged = t.mock.method(console, "error", () => {});
  t.mock.method(slotRepository, "findForUpdate", async (client) => {
    failNextRollback(client, rollbackFailure);
    throw failure;
  });

  await assert.rejects(offerEngine.handleSlotFreed({ slotId: slot.id, reason: CANCELLED }), (error) => error === failure);

  assert.ok(logged.mock.calls.some((call) => call.arguments.includes(rollbackFailure)));
  t.mock.restoreAll();
  await assertNoOffer(slot.id);
});
