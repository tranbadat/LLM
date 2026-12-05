const waitingListRepository = require("../repositories/waitingListRepository");
const doctorRepository = require("../repositories/doctorRepository");
const { required, isBlank, toPositiveInt } = require("../utils/validate");
const { httpError } = require("../errors");

const STAFF_ROLE = "staff";
const PRIORITIES = ["urgent", "high", "normal"];
const ENTRY_STATUSES = ["active", "fulfilled", "removed"];
const DEFAULT_LIST_STATUS = "active";
const UNIQUE_VIOLATION = "23505";
const ONE_ACTIVE_ENTRY_INDEX = "one_active_entry_per_patient_specialty";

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

module.exports = { addEntry, listEntries };
