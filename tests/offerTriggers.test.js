// Kiểm thử kích hoạt Offer Engine sau commit (US-02 phần kích hoạt, CT-03; T043 đến T048): qua HTTP thật, Linh đặt rồi
// hủy S hoặc nhân viên chặn rồi mở lại S; đọc appointment_offers bằng SQL và đối chiếu phản hồi của HT-API-11
// (PUT /api/slots/:id), HT-API-16 (POST /api/appointments/:id/cancel) với hợp đồng hiện có (Nguyên tắc I).
// Tên test bắt đầu bằng mã AC hoặc FR. Slot đặt ở ngày hôm nay + FUTURE_DAYS (giờ Asia/Ho_Chi_Minh) để luôn đủ lead
// time và không trùng lịch mẫu. File tự bỏ OFFER_* của shell nên thời hạn phản hồi là mặc định 15 phút (D-33, L6).
const test = require("node:test");
const assert = require("node:assert/strict");
const { migrateAndSeed } = require("../server");
const {
  CONCURRENCY_ROUNDS,
  LOCK_TEST_TIMEOUT_MS,
  APP_TIME_ZONE,
  USERS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  pool,
  useIntegrationHooks,
  resetDatabase,
  request,
  addEntry,
  book,
  cancel,
  confirmAppointment,
  blockSlot,
  reopenSlot,
  createSlotAt,
  slotStatus,
  listOffers,
  createBarrier,
  runConcurrently,
  assertInvariants,
} = require("./helpers/offerFixtures");

// L6 (checkpoint T042): Engine đọc process.env ở lần xét đầu và giữ kết quả; bỏ OFFER_* thừa hưởng từ shell.
delete process.env.OFFER_TTL_MINUTES;
delete process.env.OFFER_SWEEP_INTERVAL_SECONDS;

const { AN, LINH, HUY, NHI } = PATIENTS;
const { TIM_MACH, DA_LIEU } = SPECIALIZATIONS;
const { HUNG_TIM_MACH: HUNG, TUAN_TIM_MACH: TUAN } = DOCTORS;
const FUTURE_DAYS = 3;
const DEFAULT_TTL_SECONDS = 15 * 60;
const CANCELLED = "appointment_cancelled";
const REOPENED = "slot_reopened";
// Slot mẫu số 3 (bác sĩ Hùng, Tim mạch, ngày mai 09:00) theo src/db/seed.js.
const SEED_SLOT_HUNG_TOMORROW = 3;
const MISSING_ID = 999999;

useIntegrationHooks(test);

// ---------- Tiện ích chỉ dùng trong file này ----------

function slotAt(doctorId, startTime, endTime) {
  return createSlotAt({ doctorId, daysAhead: FUTURE_DAYS, startTime, endTime });
}

function entry(patientId, specializationId, priority, doctorId) {
  return addEntry({ patientId, specializationId, priority, doctorId });
}

// Phản hồi thô (mã và thân) để so với hợp đồng, kể cả nhánh lỗi.
function cancelAs(appointmentId, userId) {
  return request(`/api/appointments/${appointmentId}/cancel`, { method: "POST", userId });
}

function putSlot(slotId, body) {
  return request(`/api/slots/${slotId}`, { method: "PUT", userId: USERS.MAI_STAFF, body });
}

// Biểu diễn slot của HT-API-09 trước khi đổi, để so phản hồi của HT-API-11 trường theo trường.
async function staffSlotView(slot) {
  const result = await request(`/api/slots?date=${slot.date}`, { userId: USERS.MAI_STAFF });
  assert.equal(result.status, 200);
  return result.body.data.find((item) => item.id === slot.id);
}

async function pendingOffers(slotId) {
  return (await listOffers(slotId)).filter((offer) => offer.status === "pending");
}

// Slot có đúng một đề xuất pending, gắn với mục chờ đã cho; trả về đề xuất đó.
async function assertSinglePending(slotId, expectedEntry, label = "") {
  const pending = await pendingOffers(slotId);
  assert.equal(pending.length, 1, `${label}slot ${slotId} phải có đúng một đề xuất pending`);
  assert.equal(pending[0].entryId, expectedEntry.id, label);
  assert.equal(pending[0].patientId, expectedEntry.patientId, label);
  return pending[0];
}

// Theo dõi lời gọi Engine sau commit của service (vẫn chạy bản gốc); service gọi qua đối tượng module (Human duyệt).
function spyOnEngine(t) {
  const offerEngine = require("../src/engine/offerEngine");
  return t.mock.method(offerEngine, "handleSlotFreedAfterCommit");
}

function engineArgs(spy) {
  return spy.mock.calls.map((call) => call.arguments[0]);
}

async function countAllOffers() {
  const result = await pool.query("select count(*)::int as count from appointment_offers");
  return result.rows[0].count;
}

async function futureDate() {
  const result = await pool.query(
    "select to_char((now() at time zone $1::text)::date + $2::int, 'YYYY-MM-DD') as date",
    [APP_TIME_ZONE, FUTURE_DAYS],
  );
  return result.rows[0].date;
}

// ---------- T043: AC-2.1 (vế kích hoạt), AC-2.3, AC-2.10 (vế thao tác hủy) ----------

test("AC-2.1 BR-01 FR-005 Linh cancelling her booked appointment keeps the HT-API-16 response and gives An one pending offer for S", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  const booked = await book(LINH, slot.id);

  const result = await cancelAs(booked.id, USERS.LINH);

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { data: { ...booked, status: "cancelled" } });
  const offer = await assertSinglePending(slot.id, an);
  assert.equal(offer.ttlSeconds, DEFAULT_TTL_SECONDS);
  assert.equal(await slotStatus(slot.id), "available");
  await assertInvariants();
});

test("AC-2.3 BR-01 HT-GAP-19 cancelling a confirmed appointment, by the patient or by staff, creates the offer as for a booked one", async () => {
  for (const cancellerId of [USERS.LINH, USERS.MAI_STAFF]) {
    const label = `người hủy ${cancellerId}: `;
    await resetDatabase();
    const slot = await slotAt(HUNG, "09:00", "09:30");
    const an = await entry(AN, TIM_MACH, "urgent");
    const booked = await book(LINH, slot.id);
    const confirmed = await confirmAppointment(booked.id);
    assert.equal(confirmed.status, "confirmed", label);

    const result = await cancelAs(booked.id, cancellerId);

    assert.equal(result.status, 200, label);
    assert.deepEqual(result.body, { data: { ...confirmed, status: "cancelled" } }, label);
    await assertSinglePending(slot.id, an, label);
    assert.equal(await slotStatus(slot.id), "available", label);
    await assertInvariants();
  }
});

test("AC-2.10 BR-12 with no matching active entry the cancel response is unchanged, no offer is created and S stays available", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(NHI, DA_LIEU, "urgent");
  await entry(HUY, TIM_MACH, "urgent", TUAN);
  const booked = await book(LINH, slot.id);

  const result = await cancelAs(booked.id, USERS.LINH);

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { data: { ...booked, status: "cancelled" } });
  assert.deepEqual(await listOffers(slot.id), []);
  assert.equal(await slotStatus(slot.id), "available");
});

// ---------- T044: AC-2.2 mở lại slot bị chặn ----------

test("AC-2.2 BR-01 R-04 staff blocking then reopening S keeps the HT-API-11 responses and gives An one pending offer", async (t) => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  const before = await staffSlotView(slot);
  const engineCalls = spyOnEngine(t);

  const blocked = await blockSlot(slot.id);
  assert.deepEqual(blocked, { ...before, status: "booked" });
  assert.deepEqual(engineArgs(engineCalls), [], "chặn giờ không được gọi Engine (BR-13)");
  assert.deepEqual(await listOffers(slot.id), []);

  const reopened = await reopenSlot(slot.id);

  assert.deepEqual(reopened, { ...before, status: "available" });
  assert.deepEqual(engineArgs(engineCalls), [{ slotId: slot.id, reason: REOPENED }]);
  const offer = await assertSinglePending(slot.id, an);
  assert.equal(offer.ttlSeconds, DEFAULT_TTL_SECONDS);
  await assertInvariants();
});

// Checkpoint CT-03 (AI đề xuất (1), Human duyệt): gửi available kèm giờ mới cho slot đang bị chặn vẫn là mở lại.
test("AC-2.2 BR-01 a blocked slot updated with available and new times counts as a reopen and the top candidate gets the offer", async (t) => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  await blockSlot(slot.id);
  const engineCalls = spyOnEngine(t);

  const result = await putSlot(slot.id, { status: "available", startTime: "10:00", endTime: "10:30" });

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.data.status, "available");
  assert.equal(result.body.data.startTime, "10:00");
  assert.equal(result.body.data.endTime, "10:30");
  assert.deepEqual(engineArgs(engineCalls), [{ slotId: slot.id, reason: REOPENED }]);
  await assertSinglePending(slot.id, an);
  await assertInvariants();
});

// ---------- T045: AC-2.2 đồng thời, hai yêu cầu mở lại cùng lúc (R-04) ----------

// Bọc slotRepository.findForUpdate: hai lời gọi đầu (của hai giao dịch mở lại) chỉ được khóa slot khi cả hai đã tới,
// nên hai yêu cầu luôn chồng nhau ở bước đọc trạng thái trước (R-04) một cách tất định, không nhờ may rủi.
function holdSlotLockUntilBothArrive(t, slotRepository) {
  const findForUpdate = slotRepository.findForUpdate;
  const barrier = createBarrier(2);
  t.mock.method(slotRepository, "findForUpdate", async (client, slotId) => {
    await barrier();
    return findForUpdate(client, slotId);
  });
}

test("AC-2.2 R-04 two concurrent reopen requests both keep the HT-API-11 response and only the real booked -> available transition calls the Engine", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  const slotRepository = require("../src/repositories/slotRepository");
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    const label = `vòng ${round}: `;
    await resetDatabase();
    const slot = await slotAt(HUNG, "09:00", "09:30");
    const an = await entry(AN, TIM_MACH, "urgent");
    const before = await staffSlotView(slot);
    await blockSlot(slot.id);
    const engineCalls = spyOnEngine(t);
    holdSlotLockUntilBothArrive(t, slotRepository);

    const results = await runConcurrently(2, () => putSlot(slot.id, { status: "available" }));
    const calls = engineArgs(engineCalls);
    t.mock.restoreAll();

    for (const result of results) {
      // F6d: lỗi của hàng rào (quá hạn) đi ra thân phản hồi 500, in kèm để biết vì sao đỏ.
      assert.equal(result.status, 200, `${label}${JSON.stringify(result.body)}`);
      assert.deepEqual(result.body, { data: { ...before, status: "available" } }, label);
    }
    assert.deepEqual(calls, [{ slotId: slot.id, reason: REOPENED }], label);
    await assertSinglePending(slot.id, an, label);
    await assertInvariants();
  }
});

// ---------- Checkpoint CT-03 (F2): đếm lịch hoạt động dưới khóa dòng slot (R-04, HT-GAP-10, Nguyên tắc V) ----------

// Hạn chờ khi ép xen kẽ mở lại và đặt lịch, và chu kỳ đọc pg_stat_activity (AI đề xuất).
const OVERLAP_TIMEOUT_MS = 5000;
const POLL_INTERVAL_MS = 10;
const ACTIVE_APPOINTMENT_ON_AVAILABLE_SLOT = `select s.id from slots s join appointments a on a.slot_id = s.id
  where s.status = 'available' and a.status in ('booked', 'confirmed')`;

// Cổng: lời gọi đi qua pass() báo đã tới rồi đứng chờ tới khi test gọi open().
function createGate() {
  let open;
  let markArrived;
  const opened = new Promise((resolve) => {
    open = resolve;
  });
  const arrived = new Promise((resolve) => {
    markArrived = resolve;
  });
  const pass = async () => {
    markArrived();
    await opened;
  };
  return { open, arrived, pass };
}

// Bọc cả hai hàm đếm (trong và ngoài giao dịch): gọi hàm thật rồi đứng ở cổng, nên test không phụ thuộc chỗ đếm.
function pauseAfterActiveCount(t, gate) {
  const appointmentRepository = require("../src/repositories/appointmentRepository");
  for (const name of ["countActiveBySlotWithClient", "countActiveBySlot"]) {
    const original = appointmentRepository[name];
    t.mock.method(appointmentRepository, name, async (...args) => {
      const count = await original(...args);
      await gate.pass();
      return count;
    });
  }
}

async function withTimeout(promise, ms, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function countLockWaiters() {
  const result = await pool.query(
    `select count(*)::int as count from pg_stat_activity
     where datname = current_database() and wait_event_type = 'Lock'`,
  );
  return result.rows[0].count;
}

async function waitUntil(condition, ms, message) {
  const deadline = Date.now() + ms;
  while (!(await condition())) {
    if (Date.now() > deadline) throw new Error(message);
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

async function countActiveAppointments(slotId) {
  const result = await pool.query(
    "select count(*)::int as count from appointments where slot_id = $1 and status in ('booked', 'confirmed')",
    [slotId],
  );
  return result.rows[0].count;
}

// Mở lại S dừng ngay sau bước đếm; trong lúc đó Linh đặt S. Chờ tới khi lời đặt đã có phản hồi hoặc có một backend
// của CSDL này đang chờ khóa, rồi mới mở cổng. Trả hai phản hồi.
async function reopenWhileBooking(slotId, gate) {
  const reopening = putSlot(slotId, { status: "available" });
  let booking = null;
  let isBookingSettled = false;
  let failure = null;
  try {
    await withTimeout(gate.arrived, OVERLAP_TIMEOUT_MS, "Yêu cầu mở lại không tới bước đếm lịch hoạt động");
    booking = request("/api/appointments", {
      method: "POST",
      userId: USERS.LINH,
      body: { slotId, type: "in_person" },
    }).finally(() => {
      isBookingSettled = true;
    });
    await waitUntil(
      async () => isBookingSettled || (await countLockWaiters()) > 0,
      OVERLAP_TIMEOUT_MS,
      "Lời đặt lịch chưa có phản hồi và không backend nào chờ khóa",
    );
  } catch (error) {
    failure = error;
  } finally {
    gate.open();
  }
  const [reopened, booked] = await Promise.all([reopening, booking]);
  if (failure) throw failure;
  return { reopened, booked };
}

test("AC-2.2 R-04 HT-GAP-10 a reopen paused after counting active appointments still holds the slot lock, so a concurrent booking wins cleanly and no offer is made", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  const engineCalls = spyOnEngine(t);
  const gate = createGate();
  pauseAfterActiveCount(t, gate);

  const { reopened, booked } = await reopenWhileBooking(slot.id, gate);
  const calls = engineArgs(engineCalls);
  t.mock.restoreAll();

  assert.equal(reopened.status, 200, JSON.stringify(reopened.body));
  assert.equal(booked.status, 201, JSON.stringify(booked.body));
  const inconsistent = await pool.query(ACTIVE_APPOINTMENT_ON_AVAILABLE_SLOT);
  assert.deepEqual(inconsistent.rows, [], "không slot available nào được có lịch hẹn đang hoạt động");
  assert.equal(await slotStatus(slot.id), "booked");
  assert.equal(await countActiveAppointments(slot.id), 1);
  assert.ok(!calls.some((args) => args.slotId === slot.id && args.reason === REOPENED), JSON.stringify(calls));
  assert.deepEqual(await pendingOffers(slot.id), []);
});

// ---------- Checkpoint CT-03 (F3): phản hồi của HT-API-11 đọc trước khi Engine chạy ----------

test("FR-024 R-03 the HT-API-11 reopen response is read right after commit, before the Engine runs", async (t) => {
  const offerEngine = require("../src/engine/offerEngine");
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const before = await staffSlotView(slot);
  await blockSlot(slot.id);
  // Engine giả lập: trong lúc Engine chạy, S bị chặn lại bằng SQL như một thao tác khác xen vào.
  t.mock.method(offerEngine, "handleSlotFreedAfterCommit", async ({ slotId }) => {
    await pool.query("update slots set status = 'booked' where id = $1", [slotId]);
    return null;
  });

  const result = await putSlot(slot.id, { status: "available" });
  t.mock.restoreAll();

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.deepEqual(result.body, { data: { ...before, status: "available" } });
});

// ---------- Checkpoint T082 (F2): Engine vẫn chạy khi đọc phản hồi sau commit lỗi ----------

test("FR-024 R-03 D-32 when reading the HT-API-11 reopen response fails after commit the Engine still runs once with slot_reopened, the response is a 500 with only an error field and S stays available with An's offer", async (t) => {
  const slotRepository = require("../src/repositories/slotRepository");
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const an = await entry(AN, TIM_MACH, "urgent");
  await blockSlot(slot.id);
  const findDetailedById = t.mock.method(slotRepository, "findDetailedById");
  findDetailedById.mock.mockImplementationOnce(async () => {
    throw new Error("giả lập lỗi đọc phản hồi sau commit");
  });
  t.mock.method(console, "error", () => {});
  const engineCalls = spyOnEngine(t);

  const result = await putSlot(slot.id, { status: "available" });
  const calls = engineArgs(engineCalls);
  t.mock.restoreAll();

  // HT-API-11 giữ bộ xử lý lỗi chung của ứng dụng (HT-GAP-06, không đổi ở tính năng này): chỉ kiểm mã 500 và thân
  // chỉ có trường error.
  assert.equal(result.status, 500, JSON.stringify(result.body));
  assert.deepEqual(Object.keys(result.body), ["error"]);
  assert.deepEqual(calls, [{ slotId: slot.id, reason: REOPENED }]);
  assert.equal(await slotStatus(slot.id), "available");
  await assertSinglePending(slot.id, an);
  await assertInvariants();
});

// ---------- T046: AC-2.9 không kích hoạt ----------

test("AC-2.9 BR-13 FR-006 creating a new slot or reloading the seed data creates no offer even with a valid candidate", async () => {
  await entry(AN, TIM_MACH, "urgent");

  const created = await request("/api/slots", {
    method: "POST",
    userId: USERS.MAI_STAFF,
    body: { doctorId: HUNG, date: await futureDate(), startTime: "09:00", endTime: "09:30" },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.status, "available");
  assert.equal(await countAllOffers(), 0);

  // Slot mẫu bị chặn rồi nạp lại dữ liệu mẫu (không reset): seed đặt lại trạng thái slot theo dữ liệu mẫu (HT-GAP-01)
  // nhưng không phải thao tác hủy hay mở lại nên không được kích hoạt.
  await blockSlot(SEED_SLOT_HUNG_TOMORROW);
  await migrateAndSeed();

  assert.equal(await countAllOffers(), 0);
});

test("AC-2.9 BR-13 changing only the time of an available slot or sending available to an available slot creates no offer", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");

  const retimed = await putSlot(slot.id, { startTime: "10:00", endTime: "10:30" });
  assert.equal(retimed.status, 200);
  assert.equal(retimed.body.data.startTime, "10:00");
  assert.equal(retimed.body.data.status, "available");
  assert.deepEqual(await listOffers(slot.id), []);

  const resent = await putSlot(slot.id, { status: "available" });
  assert.equal(resent.status, 200);
  assert.equal(resent.body.data.status, "available");
  assert.deepEqual(await listOffers(slot.id), []);

  const retimedAvailable = await putSlot(slot.id, { startTime: "11:00", endTime: "11:30", status: "available" });
  assert.equal(retimedAvailable.status, 200);
  assert.equal(retimedAvailable.body.data.startTime, "11:00");
  assert.deepEqual(await listOffers(slot.id), []);
});

// ---------- Bổ sung (AI đề xuất): Engine chỉ được gọi sau commit (FR-005, R-03, ADR-008 ràng buộc 1) ----------

// Thay Engine bằng bản ghi lại trạng thái slot và lịch hẹn mà một kết nối khác thấy đúng lúc Engine được gọi: kết nối
// khác chỉ thấy dữ liệu đã commit, và bản thay thế không khóa dòng nên lời gọi trong giao dịch không làm test treo.
// F6c (checkpoint CT-03): ghi thêm số kết nối đang bị mượn khỏi pool, đọc trước mọi truy vấn của chính bản thay thế;
// không có yêu cầu nào khác đang chạy nên số này bằng 0 khi service đã release kết nối của giao dịch.
function recordCommittedStateAtEngineCall(t, appointmentId) {
  const offerEngine = require("../src/engine/offerEngine");
  const seen = [];
  t.mock.method(offerEngine, "handleSlotFreedAfterCommit", async ({ slotId, reason }) => {
    const checkedOutClients = pool.totalCount - pool.idleCount;
    const appointment = await pool.query("select status from appointments where id = $1", [appointmentId]);
    seen.push({
      slotId,
      reason,
      checkedOutClients,
      slotStatus: await slotStatus(slotId),
      appointmentStatus: appointment.rows[0] ? appointment.rows[0].status : null,
    });
    return null;
  });
  return seen;
}

test("FR-005 R-03 the Engine is called once and only after the cancel transaction has committed and released its client", async (t) => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const booked = await book(LINH, slot.id);
  const seen = recordCommittedStateAtEngineCall(t, booked.id);

  await cancel(booked.id, USERS.LINH);

  assert.deepEqual(seen, [
    { slotId: slot.id, reason: CANCELLED, checkedOutClients: 0, slotStatus: "available", appointmentStatus: "cancelled" },
  ]);
});

test("FR-005 R-03 the Engine is called once and only after the reopen transaction has committed and released its client", async (t) => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await blockSlot(slot.id);
  const seen = recordCommittedStateAtEngineCall(t, null);

  await reopenSlot(slot.id);

  assert.deepEqual(seen, [
    { slotId: slot.id, reason: REOPENED, checkedOutClients: 0, slotStatus: "available", appointmentStatus: null },
  ]);
});

// ---------- T047: AC-2.12 lỗi Engine sau commit (FR-024, D-32) ----------

// Một lời gọi console.error mang đúng slotId, reason và lỗi gốc của Engine.
function assertEngineFailureLogged(loggedCalls, { slotId, reason, failure }) {
  const isLogged = loggedCalls.some(
    (args) => args.some((arg) => arg && arg.slotId === slotId && arg.reason === reason) && args.includes(failure),
  );
  assert.ok(isLogged, `console.error phải ghi lỗi Engine kèm slotId ${slotId} và reason ${reason}`);
}

// Giả lập lỗi CSDL ở bước chọn ứng viên của evaluateSlot (quickstart.md mục 5) và theo dõi console.error.
function failCandidateSearch(t, failure) {
  const offerRepository = require("../src/repositories/offerRepository");
  t.mock.method(offerRepository, "findTopCandidate", async () => {
    throw failure;
  });
  return t.mock.method(console, "error", () => {});
}

test("AC-2.12 FR-024 D-32 an Engine failure after the cancel commit keeps the HT-API-16 success, leaves S available without offer and logs slotId and reason", async (t) => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  const booked = await book(LINH, slot.id);
  const failure = new Error("giả lập lỗi CSDL khi chọn ứng viên");
  const logged = failCandidateSearch(t, failure);

  const result = await cancelAs(booked.id, USERS.LINH);
  const loggedCalls = logged.mock.calls.map((call) => call.arguments);
  t.mock.restoreAll();

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { data: { ...booked, status: "cancelled" } });
  assert.equal(await slotStatus(slot.id), "available");
  assert.deepEqual(await listOffers(slot.id), []);
  assertEngineFailureLogged(loggedCalls, { slotId: slot.id, reason: CANCELLED, failure });
});

test("AC-2.12 FR-024 D-32 an Engine failure after the reopen commit keeps the HT-API-11 success, leaves S available without offer and logs slotId and reason", async (t) => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  const before = await staffSlotView(slot);
  await blockSlot(slot.id);
  const failure = new Error("giả lập lỗi CSDL khi chọn ứng viên");
  const logged = failCandidateSearch(t, failure);

  const result = await putSlot(slot.id, { status: "available" });
  const loggedCalls = logged.mock.calls.map((call) => call.arguments);
  t.mock.restoreAll();

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { data: { ...before, status: "available" } });
  assert.equal(await slotStatus(slot.id), "available");
  assert.deepEqual(await listOffers(slot.id), []);
  assertEngineFailureLogged(loggedCalls, { slotId: slot.id, reason: REOPENED, failure });
});

// ---------- T048: hồi quy luật hiện có trên luồng hủy và mở lại (AC-2.10; IS-09, HT-GAP-18; Nguyên tắc I) ----------

test("AC-2.10 HT-GAP-18 a patient cancelling another patient's appointment still gets 403 Không đủ quyền and no offer is created", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  const booked = await book(LINH, slot.id);

  const result = await cancelAs(booked.id, USERS.HUY);

  assert.equal(result.status, 403);
  assert.deepEqual(result.body, { error: "Không đủ quyền" });
  assert.equal(await slotStatus(slot.id), "booked");
  assert.deepEqual(await listOffers(slot.id), []);
});

test("AC-2.10 HT-GAP-18 cancelling twice still gets 409 Lịch hẹn đã bị hủy and the second attempt creates no offer", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const booked = await book(LINH, slot.id);
  await cancel(booked.id, USERS.LINH);
  // An chỉ thành ứng viên sau lần hủy đầu: lần hủy thứ hai mà gọi Engine thì An sẽ nhận đề xuất.
  await entry(AN, TIM_MACH, "urgent");

  const result = await cancelAs(booked.id, USERS.LINH);

  assert.equal(result.status, 409);
  assert.deepEqual(result.body, { error: "Lịch hẹn đã bị hủy" });
  assert.equal(await slotStatus(slot.id), "available");
  assert.deepEqual(await listOffers(slot.id), []);
});

test("AC-2.10 R-04 reopening a slot that still has an active appointment still gets 409 and creates no offer", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  await book(LINH, slot.id);

  const result = await putSlot(slot.id, { status: "available" });

  assert.equal(result.status, 409);
  assert.deepEqual(result.body, { error: "Không thể mở lại khung giờ đang có lịch hẹn" });
  assert.equal(await slotStatus(slot.id), "booked");
  assert.deepEqual(await listOffers(slot.id), []);
});

// ---------- Bổ sung (AI đề xuất): lỗi 400, 404 của HT-API-11, HT-API-16 trên nhánh vừa đưa vào giao dịch ----------

test("FR-024 HT-API-11 HT-API-16 missing or non-numeric ids keep their 404 responses on the reopen, block and cancel paths, an unknown status keeps 400", async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  const notFoundSlot = { error: "Không tìm thấy khung giờ" };

  for (const id of [MISSING_ID, "abc"]) {
    for (const status of ["available", "booked"]) {
      const result = await putSlot(id, { status });
      assert.equal(result.status, 404, `PUT /api/slots/${id} ${status}`);
      assert.deepEqual(result.body, notFoundSlot);
    }
  }
  const unknownStatus = await putSlot(slot.id, { status: "closed" });
  assert.equal(unknownStatus.status, 400);
  assert.deepEqual(unknownStatus.body, { error: "Trạng thái slot không hợp lệ" });

  const missingAppointment = await cancelAs(MISSING_ID, USERS.MAI_STAFF);
  assert.equal(missingAppointment.status, 404);
  assert.deepEqual(missingAppointment.body, { error: "Không tìm thấy lịch hẹn" });
  assert.equal(await countAllOffers(), 0);
});

// ---------- Checkpoint CT-03 (F1): giữ thứ tự kiểm tra cũ của HT-API-11 khi gửi status (Nguyên tắc I) ----------

// Code cũ (HEAD cc52e72, đo trên CSDL kiểm thử riêng) trả 500 kèm thông báo của PostgreSQL khi giờ sai, kể cả khi
// không có slot nào khớp: PostgreSQL đổi tham số giờ ở bước Bind của câu UPDATE (HT-API-11 "500 giờ sai", HT-GAP-06).
// Thông báo đo được: date/time field value out of range: "25:99".
const INVALID_TIME = "25:99";
const OLD_INVALID_TIME_ERROR = /out of range: "25:99"/;

test("FR-024 HT-API-11 a missing or non-numeric slot id with an invalid time still gets the old 500 for both statuses", async (t) => {
  t.mock.method(console, "error", () => {});

  for (const id of [MISSING_ID, "abc"]) {
    for (const status of ["booked", "available"]) {
      const label = `PUT /api/slots/${id} ${status} ${INVALID_TIME}: `;
      const result = await putSlot(id, { status, startTime: INVALID_TIME });
      assert.equal(result.status, 500, `${label}${JSON.stringify(result.body)}`);
      assert.deepEqual(Object.keys(result.body), ["error"], label);
      assert.match(result.body.error, OLD_INVALID_TIME_ERROR, label);
    }
  }
  assert.equal(await countAllOffers(), 0);
});

test("FR-024 HT-API-11 reopening a blocked slot with an invalid time still gets the old 500, leaves the slot unchanged and does not call the Engine", async (t) => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  await entry(AN, TIM_MACH, "urgent");
  await blockSlot(slot.id);
  const before = await staffSlotView(slot);
  const engineCalls = spyOnEngine(t);
  t.mock.method(console, "error", () => {});

  const result = await putSlot(slot.id, { status: "available", startTime: INVALID_TIME });
  const calls = engineArgs(engineCalls);
  t.mock.restoreAll();

  assert.equal(result.status, 500, JSON.stringify(result.body));
  assert.match(result.body.error, OLD_INVALID_TIME_ERROR);
  assert.deepEqual(await staffSlotView(slot), before);
  assert.deepEqual(calls, []);
  assert.deepEqual(await listOffers(slot.id), []);
});

// ---------- T144 (Phase 15 Convergence; CR-16; Human quyết định sửa ngày 2026-12-15) ----------

// Câu lệnh của backend đang chờ khóa trong CSDL này (null nếu chưa có).
async function lockWaitingQuery() {
  const result = await pool.query(
    `select query from pg_stat_activity
     where datname = current_database() and wait_event_type = 'Lock' and pid <> pg_backend_pid()`,
  );
  return result.rows.length > 0 ? result.rows[0].query : null;
}

test("T144 Principle V cancelling locks the slot row with select ... for update before writing slots.status and keeps the HT-API-16 response", { timeout: LOCK_TEST_TIMEOUT_MS }, async () => {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const booked = await book(LINH, slot.id);
  const holder = await pool.connect();
  let cancelling = null;
  try {
    await holder.query("begin");
    await holder.query("select id from slots where id = $1 for update", [slot.id]);
    cancelling = cancelAs(booked.id, USERS.LINH);
    await waitUntil(async () => (await lockWaitingQuery()) !== null, LOCK_TEST_TIMEOUT_MS / 2, "hủy lịch không chờ khóa slot");

    assert.match(await lockWaitingQuery(), /from slots where id = \$1 for update/);
  } finally {
    await holder.query("rollback");
    holder.release();
  }

  const result = await cancelling;
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { data: { ...booked, status: "cancelled" } });
  assert.equal(await slotStatus(slot.id), "available");
});
