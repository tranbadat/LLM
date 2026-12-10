const { getClient } = require("../db/pool");
const waitingListRepository = require("../repositories/waitingListRepository");
const doctorRepository = require("../repositories/doctorRepository");
const offerRepository = require("../repositories/offerRepository");
const slotRepository = require("../repositories/slotRepository");
const offerEngine = require("../engine/offerEngine");
const { required, isBlank, toPositiveInt } = require("../utils/validate");
const { httpError } = require("../errors");

const STAFF_ROLE = "staff";
const PRIORITIES = ["urgent", "high", "normal"];
const ENTRY_STATUSES = ["active", "fulfilled", "removed"];
const DEFAULT_LIST_STATUS = "active";
const UNIQUE_VIOLATION = "23505";
const ONE_ACTIVE_ENTRY_INDEX = "one_active_entry_per_patient_specialty";
const MESSAGES = Object.freeze({
  NOT_FOUND: "Không tìm thấy mục chờ",
  NOT_ACTIVE: "Chỉ gỡ được mục chờ đang hoạt động",
});
// D-35: nguyên nhân superseded khi nhân viên gỡ mục chờ (khác lý do kích hoạt entry_removed của Engine).
const SUPERSEDED_BY_REMOVAL = "entry_removed";
// R-13 (finding U1, Human duyệt 2026-12-09): thủ tục gỡ chạy lần đầu và tối đa một lần chạy lại.
const MAX_REMOVE_ATTEMPTS = 2;
const STALE_PENDING_OFFER = "STALE_PENDING_OFFER";

// BR-14, FR-004 (D-19, D-22): chỉ nhân viên thêm và xem danh sách chờ. Route cũng chặn bằng
// requireRole("staff"); kiểm tra lại ở service để luật không phụ thuộc vào cách gắn route.
function assertStaff(user) {
  if (!user || user.role !== STAFF_ROLE) {
    throw httpError(403, "Không đủ quyền");
  }
}

// FR-003, AC-1.5: đủ trường bắt buộc, mức ưu tiên đúng một trong ba giá trị, không đổi âm thầm.
// Mã không phải số nguyên dương được giữ là null để bị từ chối như "không tìm thấy" (AC-1.6).
function validateNewEntry({ patientId, specializationId, doctorId, priority }) {
  required(patientId, "patientId");
  required(specializationId, "specializationId");
  required(priority, "priority");
  if (!PRIORITIES.includes(priority)) {
    throw httpError(400, "Mức ưu tiên không hợp lệ");
  }
  const hasDoctor = !isBlank(doctorId);
  return {
    patientId: toPositiveInt(patientId),
    specializationId: toPositiveInt(specializationId),
    hasDoctor,
    doctorId: hasDoctor ? toPositiveInt(doctorId) : null,
    priority,
  };
}

async function findExisting(id, finder, notFoundMessage) {
  const row = id === null ? null : await finder(id);
  if (!row) throw httpError(404, notFoundMessage);
  return row;
}

// FR-003, AC-1.6, BR-03 (c): bệnh nhân, chuyên khoa, bác sĩ chỉ định tồn tại và bác sĩ thuộc chuyên khoa.
async function assertReferencesExist({ patientId, specializationId, hasDoctor, doctorId }) {
  await findExisting(patientId, waitingListRepository.findPatientById, "Không tìm thấy bệnh nhân");
  await findExisting(
    specializationId,
    doctorRepository.findSpecializationById,
    "Không tìm thấy chuyên khoa",
  );
  if (!hasDoctor) return;
  const doctor = await findExisting(doctorId, doctorRepository.findDoctorById, "Không tìm thấy bác sĩ");
  if (doctor.specializationId !== specializationId) {
    throw httpError(400, "Bác sĩ không thuộc chuyên khoa đã chọn");
  }
}

function isActiveEntryConflict(error) {
  return Boolean(error) && error.code === UNIQUE_VIOLATION && error.constraint === ONE_ACTIVE_ENTRY_INDEX;
}

// API-01 (US-01, FR-001 đến FR-004). Thêm mục chờ KHÔNG gọi Offer Engine (BR-01, BR-13, D3-06).
async function addEntry({ user, patientId, specializationId, doctorId, priority }) {
  assertStaff(user);
  const input = validateNewEntry({ patientId, specializationId, doctorId, priority });
  await assertReferencesExist(input);

  try {
    return await waitingListRepository.create({
      patientId: input.patientId,
      specializationId: input.specializationId,
      doctorId: input.doctorId,
      priority: input.priority,
    });
  } catch (error) {
    // FR-002, AC-1.4: trùng mục active (kể cả hai yêu cầu đồng thời) do chỉ mục duy nhất từng phần chặn.
    if (isActiveEntryConflict(error)) {
      throw httpError(409, "Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này");
    }
    throw error;
  }
}

function normalizeListStatus(status) {
  if (isBlank(status)) return DEFAULT_LIST_STATUS;
  if (!ENTRY_STATUSES.includes(status)) {
    throw httpError(400, "Trạng thái mục chờ không hợp lệ");
  }
  return status;
}

// API-02 (FR-022): mặc định mục active, lọc theo chuyên khoa; thứ tự do repository bảo đảm (BR-04).
async function listEntries({ user, status, specializationId }) {
  assertStaff(user);
  const normalizedStatus = normalizeListStatus(status);
  if (isBlank(specializationId)) {
    return waitingListRepository.list({ status: normalizedStatus, specializationId: null });
  }
  // D3-09: mã chuyên khoa không hợp lệ được xử lý như không tìm thấy, trả danh sách rỗng (không đổi hợp đồng).
  const normalizedSpecializationId = toPositiveInt(specializationId);
  if (normalizedSpecializationId === null) return [];
  return waitingListRepository.list({
    status: normalizedStatus,
    specializationId: normalizedSpecializationId,
  });
}

// ---------- API-03 Gỡ mục chờ (US-06, CT-07; T117; research R-13; plan.md F-W6) ----------

// contracts/README.md mục 2: mã không phải số nguyên dương viết đầy đủ được xử lý như không tìm thấy (HT-GAP-11).
function toEntryId(entryId) {
  const id = toPositiveInt(entryId);
  if (id === null) throw httpError(404, MESSAGES.NOT_FOUND);
  return id;
}

// Cùng mẫu giao dịch với offerService, appointmentService (begin, commit; lỗi thì rollback rồi ném lại; F4 của
// checkpoint CT-03). Viết lại ở đây vì service không gọi service khác (Nguyên tắc III; AI đề xuất).
async function inTransaction(client, work) {
  try {
    await client.query("begin");
    const outcome = await work();
    await client.query("commit");
    return outcome;
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}

// Finding U1: đề xuất pending đọc dưới khóa thuộc slot mà giao dịch chưa khóa (lần đọc đầu không có đề xuất, hoặc đề
// xuất đọc đầu đã kết thúc và Engine vừa tạo đề xuất khác cho mục). Lỗi này làm giao dịch rollback rồi chạy lại.
function stalePendingOfferError(entryId) {
  const error = new Error(`Gỡ mục chờ ${entryId}: đề xuất pending thuộc slot chưa khóa`);
  error.code = STALE_PENDING_OFFER;
  return error;
}

function isStalePendingOffer(error) {
  return Boolean(error) && error.code === STALE_PENDING_OFFER;
}

// markRemoved đổi 0 dòng: mục không còn (404) hoặc không còn active (409) (Nguyên tắc V; API-03).
async function throwNotRemovable(client, entryId) {
  const entry = await waitingListRepository.findStatusById(client, entryId);
  if (!entry) throw httpError(404, MESSAGES.NOT_FOUND);
  throw httpError(409, MESSAGES.NOT_ACTIVE);
}

// R-13, F-W6 trong giao dịch đã mở, theo thứ tự khóa toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ: đề xuất đổi
// trước mục chờ (D-29). Sau khi khóa bệnh nhân luôn đọc lại pending của mục: Engine khóa bệnh nhân trước khi chèn nên
// từ đây không phát sinh đề xuất mới cho mục.
async function removeLocked(client, { entryId, patientId, firstOffer }) {
  const lockedSlotId = firstOffer ? firstOffer.slotId : null;
  if (firstOffer) await slotRepository.findForUpdate(client, lockedSlotId);
  await waitingListRepository.lockPatientForUpdate(client, patientId);
  const current = await offerRepository.findPendingByEntry(client, entryId, { forUpdate: true });
  if (current && current.slotId !== lockedSlotId) throw stalePendingOfferError(entryId);
  if (current) {
    const changed = await offerRepository.markSuperseded(client, { offerId: current.id, reason: SUPERSEDED_BY_REMOVAL });
    if (changed !== 1) throw new Error(`Gỡ mục chờ ${entryId}: không đổi được đề xuất ${current.id} đang khóa`);
  }
  if ((await waitingListRepository.markRemoved(client, entryId)) !== 1) await throwNotRemovable(client, entryId);
  return { supersededSlotId: current ? current.slotId : null };
}

// R-13 (U1): đọc pending chưa khóa rồi chạy giao dịch; lệch thì chạy lại một lần; lần chạy lại vẫn lệch thì ném lỗi
// gốc, route trả 500 "Lỗi máy chủ" và bộ xử lý lỗi chung ghi log mức error (FR-025).
async function removeWithRetry(client, { entryId, patientId }) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const firstOffer = await offerRepository.findPendingByEntry(client, entryId);
      return await inTransaction(client, () => removeLocked(client, { entryId, patientId, firstOffer }));
    } catch (error) {
      if (!isStalePendingOffer(error) || attempt >= MAX_REMOVE_ATTEMPTS) throw error;
    }
  }
}

// API-03 (US-06; BR-02, BR-10, BR-14; FR-020, FR-023, FR-025, FR-029; D-29, D-35, D-43): thứ tự kiểm tra vai trò (403),
// mã (404), tồn tại (404), trạng thái (409). Không có chức năng sửa mục chờ (D-30). Phản hồi là mục chờ chi tiết với
// pendingOffer = null, đọc ngay sau commit, trước khi Engine chạy (F3 của checkpoint CT-03).
async function removeEntry({ user, entryId }) {
  assertStaff(user);
  const id = toEntryId(entryId);
  const client = await getClient();
  let outcome;
  try {
    const entry = await waitingListRepository.findStatusById(client, id);
    if (!entry) throw httpError(404, MESSAGES.NOT_FOUND);
    outcome = await removeWithRetry(client, { entryId: id, patientId: entry.patientId });
  } finally {
    client.release();
  }
  try {
    return await waitingListRepository.findDetailedById(id);
  } finally {
    // R-03, FR-029 (D-32): chỉ khi có đề xuất bị thay thế; sau commit và release, lỗi Engine chỉ được ghi log. F2 của
    // checkpoint T082: Engine vẫn chạy khi đọc phản hồi lỗi.
    if (outcome.supersededSlotId !== null) {
      await offerEngine.handleSlotFreedAfterCommit({
        slotId: outcome.supersededSlotId,
        reason: offerEngine.TRIGGER_REASON.ENTRY_REMOVED,
      });
    }
  }
}

// MESSAGES dùng chung với waitingList.routes.js cho lỗi 404 khi không giải mã được mã mục chờ (như F1 của T082).
module.exports = { addEntry, listEntries, removeEntry, MESSAGES };
