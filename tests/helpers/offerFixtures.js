// Helper kiểm thử dùng chung cho CT-02 đến CT-10 (T006; research R-10). Không phải file *.test.js nên
// tests/run-serial.js không chạy file này. Thứ tự dùng (finding U3): hàm chạm appointment_offers chỉ chạy được sau
// khi có ENT-02 (T010); freeSlot nạp Offer Engine trễ bên trong hàm nên helper nạp được trước khi có T040.
// Dữ liệu mẫu theo src/db/seed.js (như tests/qa/waitlist-qa-data.js). Giờ slot tính trong SQL theo Asia/Ho_Chi_Minh.
const assert = require("node:assert/strict");
const { app, migrateAndSeed, pool } = require("../../server");

// ---------- Hằng số kiểm thử có tên (tasks.md mục quy ước; AI đề xuất, Human duyệt ở T042) ----------
const CONCURRENCY_ROUNDS = 20;
const MIXED_CONCURRENCY_ROUNDS = 50;
const STARTUP_EXIT_TIMEOUT_MS = 5000;
// Thời hạn chờ dòng "MedBook đang chạy" khi cấu hình hợp lệ (T008): gồm migrate và seed; AI đề xuất.
const STARTUP_READY_TIMEOUT_MS = 15000;
const LEAD_TIME_TOLERANCE_SECONDS = 10;
const EXPIRY_EDGE_MS = 100;
// Hạn chờ của hàng rào createBarrier: quá hạn thì ném lỗi để test đỏ rõ ràng thay vì treo (AI đề xuất ở CT-03, Human
// duyệt ở checkpoint CT-03).
const BARRIER_TIMEOUT_MS = 5000;
// F5 (checkpoint T082): hạn của cả test đồng thời hoặc test khóa dùng hàng rào, cổng hay chờ khóa; vượt hạn thì test
// đỏ thay vì treo cả lượt chạy. Test chậm nhất hiện khoảng 0,7 giây nên hạn này rộng cho máy CI chậm.
const LOCK_TEST_TIMEOUT_MS = 30000;

const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";
const SECONDS_PER_MINUTE = 60;
const DEFAULT_SLOT_MINUTES = 30;
// expireOffer đưa expires_at về trước now() một giây để chắc chắn đã quá hạn.
const EXPIRED_MARGIN_SECONDS = 1;
// Thời hạn phản hồi mặc định (D-33) cho đề xuất chèn trực tiếp bằng insertOffer.
const DEFAULT_TTL_MINUTES = 15;

const USERS = Object.freeze({ AN: 1, MAI_STAFF: 2, LINH: 3, HUY: 4, NHI: 5, NAM: 6 });
const PATIENTS = Object.freeze({ AN: 1, LINH: 2, HUY: 3, NHI: 4, NAM: 5 });
const PATIENT_USER_IDS = Object.freeze({
  [PATIENTS.AN]: USERS.AN,
  [PATIENTS.LINH]: USERS.LINH,
  [PATIENTS.HUY]: USERS.HUY,
  [PATIENTS.NHI]: USERS.NHI,
  [PATIENTS.NAM]: USERS.NAM,
});
const SPECIALIZATIONS = Object.freeze({ TIM_MACH: 1, DA_LIEU: 2 });
const DOCTORS = Object.freeze({ HUNG_TIM_MACH: 1, MAI_DA_LIEU: 2, TUAN_TIM_MACH: 4 });
// Bác sĩ Hùng (Tim mạch, phòng A-201) theo src/db/seed.js.
const HUNG_DETAILS = Object.freeze({ doctorName: "BS. Phạm Mạnh Hùng", specialization: "Tim mạch", room: "A-201" });
// Trường của đối tượng Đề xuất (contracts/offers.md, data-model.md mục 7), dùng chung cho API-05, API-06 (CT-04).
const OFFER_FIELDS = Object.freeze([
  "id",
  "status",
  "supersededReason",
  "slotId",
  "doctorId",
  "doctorName",
  "specialization",
  "room",
  "date",
  "startTime",
  "endTime",
  "createdAt",
  "expiresAt",
  "remainingSeconds",
  "appointmentId",
]);
// Trường của đối tượng Mục chờ (contracts/waiting-list.md), dùng chung cho API-02, API-03 (CT-07, CT-08).
const ENTRY_FIELDS = Object.freeze([
  "id",
  "patientId",
  "patientName",
  "patientPhone",
  "specializationId",
  "specialization",
  "doctorId",
  "doctorName",
  "priority",
  "status",
  "createdAt",
  "pendingOffer",
]);
const TRIGGER_REASONS = Object.freeze([
  "appointment_cancelled",
  "slot_reopened",
  "offer_declined",
  "offer_expired",
  "entry_removed",
]);

// ---------- Ứng dụng và HTTP (khuôn tests/waitlist.test.js) ----------

let server = null;
let baseUrl = null;

async function startApp() {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
}

async function stopApp() {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  server = null;
}

function resetDatabase() {
  return migrateAndSeed({ reset: true });
}

// Gắn vòng đời chuẩn: reset dữ liệu trước mỗi test, app trên cổng ngẫu nhiên, đóng pool khi xong file.
function useIntegrationHooks(test) {
  test.before(async () => {
    await resetDatabase();
    await startApp();
  });
  test.beforeEach(() => resetDatabase());
  test.after(async () => {
    await stopApp();
    await pool.end();
  });
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function request(path, { method = "GET", userId, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: userId === undefined ? headers : { ...headers, "X-Demo-User-Id": String(userId) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: parseJson(await response.text()) };
}

function expectData(result, expectedStatus, action) {
  if (result.status !== expectedStatus) {
    throw new Error(`${action}: HTTP ${result.status} ${JSON.stringify(result.body)}`);
  }
  return result.body.data;
}

async function addEntry({ patientId, specializationId, doctorId, priority }) {
  const result = await request("/api/waiting-list", {
    method: "POST",
    userId: USERS.MAI_STAFF,
    body: { patientId, specializationId, doctorId, priority },
  });
  return expectData(result, 201, "addEntry");
}

async function book(patientId, slotId, type = "in_person") {
  const result = await request("/api/appointments", {
    method: "POST",
    userId: PATIENT_USER_IDS[patientId],
    body: { slotId, type },
  });
  return expectData(result, 201, "book");
}

async function cancel(appointmentId, userId = USERS.MAI_STAFF) {
  const result = await request(`/api/appointments/${appointmentId}/cancel`, { method: "POST", userId });
  return expectData(result, 200, "cancel");
}

// Nhân viên xác nhận lịch hẹn qua `POST /api/appointments/:id/confirm` (dùng chung cho CT-03, CT-04; checkpoint T082).
async function confirmAppointment(appointmentId) {
  const result = await request(`/api/appointments/${appointmentId}/confirm`, {
    method: "POST",
    userId: USERS.MAI_STAFF,
  });
  return expectData(result, 200, "confirmAppointment");
}

async function updateSlotStatus(slotId, status) {
  const result = await request(`/api/slots/${slotId}`, {
    method: "PUT",
    userId: USERS.MAI_STAFF,
    body: { status },
  });
  return expectData(result, 200, `slot -> ${status}`);
}

function blockSlot(slotId) {
  return updateSlotStatus(slotId, "booked");
}

function reopenSlot(slotId) {
  return updateSlotStatus(slotId, "available");
}

// API-05, API-06 (CT-04): trả phản hồi thô (mã và thân) để test so cả nhánh lỗi. Mặc định An gửi, chấp nhận in_person.
function acceptOffer(offerId, { userId = USERS.AN, body = { type: "in_person" } } = {}) {
  return request(`/api/offers/${offerId}/accept`, { method: "POST", userId, body });
}

function declineOffer(offerId, { userId = USERS.AN } = {}) {
  return request(`/api/offers/${offerId}/decline`, { method: "POST", userId });
}

// ---------- Dữ liệu bằng SQL tham số hóa ----------

async function firstRow(sql, params) {
  const result = await pool.query(sql, params);
  return result.rows[0] || null;
}

async function updateExactlyOne(sql, params, action) {
  const result = await pool.query(sql, params);
  if (result.rowCount !== 1) throw new Error(`${action}: đổi ${result.rowCount} dòng, cần đúng 1`);
}

const SLOT_COLUMNS = `id, to_char(date, 'YYYY-MM-DD') as date,
  to_char(start_time, 'HH24:MI:SS') as "startTime", to_char(end_time, 'HH24:MI:SS') as "endTime"`;

// Slot bắt đầu sau startInMinutes phút (có thể âm, có phần lẻ) theo giờ Asia/Ho_Chi_Minh, giữ đến giây.
// Slot không vắt qua nửa đêm: nếu giờ kết thúc sang ngày sau thì kết thúc lúc 23:59:59 cùng ngày.
function createSlot({ doctorId, startInMinutes, durationMinutes = DEFAULT_SLOT_MINUTES }) {
  return firstRow(
    `with t as (
       select date_trunc('second', (now() at time zone $2::text) + make_interval(secs => $3::double precision))
         as start_local
     ), e as (
       select start_local, start_local + make_interval(mins => $4::int) as end_local from t
     )
     insert into slots (doctor_id, date, start_time, end_time, status)
     select $1::int, start_local::date, start_local::time,
       case when end_local::date = start_local::date then end_local::time else time '23:59:59' end,
       'available'
     from e
     returning ${SLOT_COLUMNS}`,
    [doctorId, APP_TIME_ZONE, Math.round(startInMinutes * SECONDS_PER_MINUTE), durationMinutes],
  );
}

// Slot ở giờ cố định của ngày (hôm nay theo Asia/Ho_Chi_Minh) + daysAhead; dùng cho luật trùng giờ (D-31).
function createSlotAt({ doctorId, daysAhead, startTime, endTime }) {
  return firstRow(
    `insert into slots (doctor_id, date, start_time, end_time, status)
     values ($1::int, (now() at time zone $2::text)::date + $3::int, $4::time, $5::time, 'available')
     returning ${SLOT_COLUMNS}`,
    [doctorId, APP_TIME_ZONE, daysAhead, startTime, endTime],
  );
}

async function slotStatus(slotId) {
  const row = await firstRow("select status from slots where id = $1", [slotId]);
  return row ? row.status : null;
}

// Không có endpoint sửa mục chờ (D-30) nên thời điểm vào danh sách chờ được đặt bằng SQL.
function setEntryCreatedAt(entryId, createdAt) {
  return updateExactlyOne(
    "update waiting_list_entries set created_at = $2::timestamptz where id = $1",
    [entryId, createdAt],
    "setEntryCreatedAt",
  );
}

// Đóng mục chờ, ghi kèm closed_at theo CHECK của ENT-01.
function closeEntry(entryId, status) {
  return updateExactlyOne(
    `update waiting_list_entries set status = $2, closed_at = now()
     where id = $1 and status = 'active'`,
    [entryId, status],
    "closeEntry",
  );
}

function findEntry(entryId) {
  return firstRow(
    `select id, patient_id as "patientId", doctor_id as "doctorId", priority, status
     from waiting_list_entries where id = $1`,
    [entryId],
  );
}

// Gọi Offer Engine trực tiếp; require trễ để helper nạp được trước khi có src/engine/offerEngine.js (U3).
function freeSlot(slotId, reason) {
  const offerEngine = require("../../src/engine/offerEngine");
  return offerEngine.handleSlotFreed({ slotId, reason });
}

const OFFER_COLUMNS = `id, slot_id as "slotId", waiting_list_entry_id as "entryId", patient_id as "patientId",
  status, superseded_reason as "supersededReason", created_at as "createdAt", expires_at as "expiresAt",
  closed_at as "closedAt", appointment_id as "appointmentId",
  extract(epoch from expires_at - created_at)::int as "ttlSeconds"`;

// Chèn đề xuất trực tiếp, thỏa mọi CHECK của ENT-02; chỉ cho trạng thái luồng thật không tạo nhanh được.
function insertOffer({
  slotId,
  entryId,
  patientId,
  status = "pending",
  supersededReason = null,
  appointmentId = null,
  ttlMinutes = DEFAULT_TTL_MINUTES,
}) {
  return firstRow(
    `insert into appointment_offers
       (slot_id, waiting_list_entry_id, patient_id, status, superseded_reason, appointment_id, expires_at, closed_at)
     values ($1, $2, $3, $4::text, $5, $6, now() + make_interval(mins => $7::int),
       case when $4::text = 'pending' then null else now() end)
     returning ${OFFER_COLUMNS}`,
    [slotId, entryId, patientId, status, status === "superseded" ? supersededReason : null,
      status === "accepted" ? appointmentId : null, ttlMinutes],
  );
}

// Dời created_at và expires_at lùi cùng một khoảng để giữ CHECK expires_at > created_at (finding U2).
function expireOffer(offerId) {
  return updateExactlyOne(
    `update appointment_offers
     set created_at = created_at - (expires_at - now() + make_interval(secs => $2::int)),
         expires_at = expires_at - (expires_at - now() + make_interval(secs => $2::int))
     where id = $1`,
    [offerId, EXPIRED_MARGIN_SECONDS],
    "expireOffer",
  );
}

// Đổi trạng thái bằng SQL, ghi kèm closed_at, superseded_reason, appointment_id đúng CHECK của ENT-02.
function setOfferStatus(offerId, status, { supersededReason = null, appointmentId = null } = {}) {
  return updateExactlyOne(
    `update appointment_offers
     set status = $2::text,
         superseded_reason = $3,
         appointment_id = $4,
         closed_at = case when $2::text = 'pending' then null else now() end
     where id = $1`,
    [offerId, status, status === "superseded" ? supersededReason : null,
      status === "accepted" ? appointmentId : null],
    "setOfferStatus",
  );
}

async function listOffers(slotId) {
  const result = await pool.query(
    `select ${OFFER_COLUMNS} from appointment_offers where slot_id = $1 order by id`,
    [slotId],
  );
  return result.rows;
}

async function listOffersByPatient(patientId) {
  const result = await pool.query(
    `select ${OFFER_COLUMNS} from appointment_offers where patient_id = $1 order by id`,
    [patientId],
  );
  return result.rows;
}

// Hàng rào cho `parties` lượt gọi, dùng để ép xen kẽ tất định trong test đồng thời: lượt nào tới cũng chờ đủ số lượt
// rồi mới đi tiếp, lượt tới sau khi đã mở thì đi ngay. Quá timeoutMs mà chưa đủ lượt thì ném lỗi nêu số lượt đã tới.
function createBarrier(parties, { timeoutMs = BARRIER_TIMEOUT_MS } = {}) {
  let arrived = 0;
  let open;
  const opened = new Promise((resolve) => {
    open = resolve;
  });
  return async () => {
    arrived += 1;
    if (arrived === parties) open();
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`Hàng rào: chỉ ${arrived}/${parties} lượt tới trong ${timeoutMs} ms`)),
        timeoutMs,
      );
    });
    try {
      await Promise.race([opened, timeout]);
    } finally {
      clearTimeout(timer);
    }
  };
}

function createSignal() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

// Bọc slotRepository.findForUpdate cho raceForSlotLock: hai lời gọi đầu cùng đứng ở hàng rào ngay trước câu khóa; lời gọi
// thứ nhất khóa trước, lời gọi thứ hai chỉ gửi câu khóa khi lời gọi thứ nhất đã giữ khóa (hoặc đã lỗi), nên chờ ở CSDL tới
// khi giao dịch thứ nhất kết thúc. Lời gọi thứ ba trở đi (ví dụ Engine sau commit) và mọi lời gọi khi đã bỏ thứ tự đi thẳng.
function orderSlotLocks(t) {
  const slotRepository = require("../../src/repositories/slotRepository");
  const findForUpdate = slotRepository.findForUpdate;
  const barrier = createBarrier(2);
  const firstArrived = createSignal();
  const firstLocked = createSignal();
  const state = { arrivals: 0, isOrdered: true };
  t.mock.method(slotRepository, "findForUpdate", async (client, slotId) => {
    state.arrivals += 1;
    const order = state.arrivals;
    if (!state.isOrdered || order > 2) return findForUpdate(client, slotId);
    if (order === 2) {
      await barrier();
      await firstLocked.promise;
      return findForUpdate(client, slotId);
    }
    firstArrived.resolve();
    try {
      await barrier();
      return await findForUpdate(client, slotId);
    } finally {
      firstLocked.resolve();
    }
  });
  return { firstArrived: firstArrived.promise, stopOrdering: () => (state.isOrdered = false) };
}

// Ép xen kẽ tất định ở bước khóa dòng slot cho hai thao tác HTTP đồng thời (CT-04: T056, T057, T058, T070; AI đề xuất):
// gửi `first`, chờ nó tới bước khóa slot rồi mới gửi `second`; hàng rào hai bên bảo đảm cả hai đã qua bước kiểm tra sớm
// trước khi bên nào khóa, và bên gửi trước luôn khóa trước. `first` trả lời mà không tới bước khóa slot (ví dụ endpoint
// chưa có) thì bỏ thứ tự, để test đỏ ở phép so phản hồi thay vì treo. Người gọi khôi phục mock bằng t.mock.restoreAll().
async function raceForSlotLock(t, first, second) {
  const lock = orderSlotLocks(t);
  const firstResponse = first();
  const hasArrived = await Promise.race([lock.firstArrived.then(() => true), firstResponse.then(() => false)]);
  if (!hasArrived) lock.stopOrdering();
  return Promise.all([firstResponse, second()]);
}

// Hạn chờ và chu kỳ đọc pg_stat_activity của changeOfferAfterLockedReread (AI đề xuất, như test F2 của CT-03).
const LOCK_WAIT_TIMEOUT_MS = 5000;
const LOCK_POLL_INTERVAL_MS = 10;

async function countLockWaiters() {
  const result = await pool.query(
    `select count(*)::int as count from pg_stat_activity
     where datname = current_database() and wait_event_type = 'Lock'`,
  );
  return result.rows[0].count;
}

// Chờ tới khi `change` đã xong hoặc có backend của CSDL này đang chờ khóa; quá hạn thì ném lỗi thay vì treo. Trả true
// nếu `change` đã xong, false nếu dừng vì có backend chờ khóa (test D-51 dùng để biết thao tác có phải chờ hay không).
async function waitUntilSettledOrBlocked(change) {
  let isSettled = false;
  change.then(
    () => (isSettled = true),
    () => (isSettled = true),
  );
  const deadline = Date.now() + LOCK_WAIT_TIMEOUT_MS;
  while (!isSettled && (await countLockWaiters()) === 0) {
    if (Date.now() > deadline) throw new Error("Câu đổi đề xuất chưa xong và không backend nào chờ khóa");
    await new Promise((resolve) => setTimeout(resolve, LOCK_POLL_INTERVAL_MS));
  }
  return isSettled;
}

// R-13 bước 4 (Nguyên tắc V; CT-04, AI đề xuất): ngay sau khi giao dịch chấp nhận hoặc từ chối đọc lại đề xuất
// (offerRepository.findForUpdate), chạy trên kết nối khác một câu đổi trạng thái có điều kiện không khóa slot (dạng bước
// hết hạn của lượt quét trước D-51; từ D-51 lượt quét khóa slot trước, xem tests/offerSweeperLocking.test.js), rồi chỉ
// cho giao dịch đi tiếp khi câu đó đã xong hoặc đang chờ khóa. Có khóa dòng đề
// xuất thì câu đó chờ tới khi giao dịch kết thúc rồi đổi 0 dòng. Trả hàm gọi sau khi nhận phản hồi: hàm này báo lỗi
// ngay nếu service không gọi findForUpdate (thay vì treo), ngược lại trả promise số dòng câu đó đã đổi (null nếu bước
// đọc lại hoặc câu đổi trạng thái lỗi).
function changeOfferAfterLockedReread(t) {
  const offerRepository = require("../../src/repositories/offerRepository");
  const findForUpdate = offerRepository.findForUpdate;
  const changed = createSignal();
  let isCalled = false;
  t.mock.method(offerRepository, "findForUpdate", async (client, offerId) => {
    isCalled = true;
    // F5 (checkpoint T082): `changed` luôn được resolve trong finally (null khi có lỗi) để changedRows() không treo.
    let change = Promise.resolve(null);
    try {
      const offer = await findForUpdate(client, offerId);
      change = pool
        .query(
          `update appointment_offers set status = 'expired', closed_at = now()
           where id = $1 and status = 'pending'`,
          [offerId],
        )
        .then(
          (result) => result.rowCount,
          () => null,
        );
      await waitUntilSettledOrBlocked(change);
      return offer;
    } finally {
      changed.resolve(change);
    }
  });
  return () => {
    assert.ok(isCalled, "service không đọc lại đề xuất bằng offerRepository.findForUpdate");
    return changed.promise;
  };
}

// Chạy n lời gọi cùng lúc; chờ tất cả kết thúc rồi mới báo lỗi đầu tiên (không để lời gọi dở dang chạm test sau).
async function runConcurrently(n, fn) {
  const settled = await Promise.allSettled(Array.from({ length: n }, (_, index) => fn(index)));
  const failure = settled.find((item) => item.status === "rejected");
  if (failure) throw failure.reason;
  return settled.map((item) => item.value);
}

// ---------- Bất biến (quickstart.md mục 4; data-model.md mục 6), mỗi truy vấn trả 0 dòng ----------

const NO_PARAMS = Object.freeze([]);
const INVARIANT_QUERIES = Object.freeze([
  ["I-W1", `select slot_id from appointment_offers where status = 'pending'
            group by slot_id having count(*) > 1`],
  ["I-W2", `select waiting_list_entry_id from appointment_offers where status = 'pending'
            group by waiting_list_entry_id having count(*) > 1`],
  ["I-W3", `select patient_id, specialization_id from waiting_list_entries where status = 'active'
            group by patient_id, specialization_id having count(*) > 1`],
  ["I-W4", `select o.id from appointment_offers o join waiting_list_entries e on e.id = o.waiting_list_entry_id
            where o.status = 'accepted' and e.status <> 'fulfilled'`],
  ["I-W5", `select e.id from waiting_list_entries e
            left join appointment_offers o on o.waiting_list_entry_id = e.id and o.status = 'accepted'
            where e.status = 'fulfilled' group by e.id having count(o.id) <> 1`],
  ["I-W6", `select o.id from appointment_offers o join waiting_list_entries e on e.id = o.waiting_list_entry_id
            where o.status = 'pending' and e.status <> 'active'`],
  ["I-W7", `select o.id from appointment_offers o join slots s on s.id = o.slot_id
            where o.expires_at > ((s.date + s.start_time) at time zone $1::text) - interval '1 minute'`,
  [APP_TIME_ZONE]],
  ["I-H1", `select slot_id from appointments where status in ('booked', 'confirmed')
            group by slot_id having count(*) > 1`],
]);

const INVARIANT_CODES = Object.freeze(INVARIANT_QUERIES.map(([code]) => code));

// Checkpoint T082: chỉ bỏ qua bất biến khi nêu lý do, ví dụ I-W7 sau khi nhân viên đổi giờ slot (data-model.md I-W7 chỉ
// bảo đảm tại thời điểm tạo, R-26); mã không có trong danh sách thì ném lỗi để lỗi gõ không làm test xanh giả.
function invariantsToCheck({ skip = [], reason } = {}) {
  const unknown = skip.filter((code) => !INVARIANT_CODES.includes(code));
  if (unknown.length > 0) throw new Error(`Không có bất biến ${unknown.join(", ")}`);
  const hasReason = typeof reason === "string" && reason.trim() !== "";
  if (skip.length > 0 && !hasReason) throw new Error("Bỏ qua bất biến phải kèm lý do");
  return INVARIANT_QUERIES.filter(([code]) => !skip.includes(code));
}

async function assertInvariants(options) {
  for (const [code, sql, params = NO_PARAMS] of invariantsToCheck(options)) {
    const result = await pool.query(sql, params);
    assert.deepEqual(result.rows, [], `${code} bị vi phạm`);
  }
}

module.exports = {
  CONCURRENCY_ROUNDS,
  MIXED_CONCURRENCY_ROUNDS,
  STARTUP_EXIT_TIMEOUT_MS,
  STARTUP_READY_TIMEOUT_MS,
  LEAD_TIME_TOLERANCE_SECONDS,
  EXPIRY_EDGE_MS,
  BARRIER_TIMEOUT_MS,
  LOCK_TEST_TIMEOUT_MS,
  APP_TIME_ZONE,
  DEFAULT_TTL_MINUTES,
  USERS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  HUNG_DETAILS,
  OFFER_FIELDS,
  ENTRY_FIELDS,
  TRIGGER_REASONS,
  pool,
  startApp,
  stopApp,
  resetDatabase,
  useIntegrationHooks,
  request,
  addEntry,
  book,
  cancel,
  confirmAppointment,
  blockSlot,
  reopenSlot,
  acceptOffer,
  declineOffer,
  createSlot,
  createSlotAt,
  slotStatus,
  setEntryCreatedAt,
  closeEntry,
  findEntry,
  freeSlot,
  insertOffer,
  expireOffer,
  setOfferStatus,
  listOffers,
  listOffersByPatient,
  createBarrier,
  createSignal,
  waitUntilSettledOrBlocked,
  raceForSlotLock,
  changeOfferAfterLockedReread,
  runConcurrently,
  assertInvariants,
};
