const { getClient } = require("../db/pool");
const slotRepository = require("../repositories/slotRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
// R-02, ADR-008: service gọi Offer Engine một chiều, chỉ sau commit và ngoài giao dịch (R-03).
const offerEngine = require("../engine/offerEngine");
const { toInt, required } = require("../utils/validate");
const { httpError } = require("../errors");

const AVAILABLE = "available";
const BOOKED = "booked";

function normalizeStatus(status) {
  if (!status) return undefined;
  if (![AVAILABLE, BOOKED].includes(status)) {
    throw httpError(400, "Trạng thái slot không hợp lệ");
  }
  return status;
}

async function listManageableSlots({ date }) {
  return slotRepository.listAllUpcoming({ date });
}

async function createSlot({ doctorId, date, startTime, endTime }) {
  return slotRepository.createSlot({
    doctorId: toInt(required(doctorId, "doctorId")),
    date: required(date, "date"),
    startTime: required(startTime, "startTime"),
    endTime: required(endTime, "endTime"),
    status: AVAILABLE,
  });
}

// F-W2, R-04, D-37 (Nguyên tắc V): đổi trạng thái slot, kể cả nhánh chặn giờ, trong một giao dịch có khóa dòng slot.
// Trả trạng thái trước khi đổi, đọc dưới khóa, để người gọi biết lần chuyển booked -> available có thật hay không.
// F1 (checkpoint CT-03, Nguyên tắc I): giữ thứ tự kiểm tra của code cũ: đếm lịch hoạt động (409) -> UPDATE -> 404 khi
// UPDATE không đổi dòng nào. Giờ sai làm UPDATE lỗi 500 ngay ở bước Bind, kể cả khi slot không tồn tại, như trước.
async function updateSlotStatusLocked({ slotId, startTime, endTime, status }) {
  const client = await getClient();
  try {
    await client.query("begin");
    const slot = await slotRepository.findForUpdate(client, slotId);

    // Mở lại slot đang có lịch hẹn sẽ khiến slots.status lệch với appointments,
    // và người đặt tiếp theo va vào unique index rồi nhận lỗi 500 khó hiểu.
    if (status === AVAILABLE) {
      const active = await appointmentRepository.countActiveBySlotWithClient(client, slotId);
      if (active > 0) {
        throw httpError(409, "Không thể mở lại khung giờ đang có lịch hẹn");
      }
    }

    const updated = await slotRepository.updateSlotWithClient(client, { id: slotId, startTime, endTime, status });
    if (!updated) throw httpError(404, "Không tìm thấy khung giờ");
    await client.query("commit");
    // Slot chưa có lúc khóa mà UPDATE lại thấy (dòng vừa được chèn và commit ở giao dịch khác): không biết trạng thái
    // trước nên không coi là mở lại.
    return slot ? slot.status : null;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function updateSlot({ id, startTime, endTime, status }) {
  const slotId = toInt(id);
  const normalizedStatus = normalizeStatus(status);

  // BR-13 (FR-006): chỉ đổi giờ thì giữ đường cũ, không mở giao dịch và không gọi Engine.
  if (!normalizedStatus) {
    const updated = await slotRepository.updateSlot({
      id: slotId,
      startTime,
      endTime,
      status: normalizedStatus,
    });
    if (!updated) throw httpError(404, "Không tìm thấy khung giờ");
    return updated;
  }

  const previousStatus = await updateSlotStatusLocked({ slotId, startTime, endTime, status: normalizedStatus });
  // BR-01 (FR-005, R-04): chỉ lần chuyển booked -> available thật sự mới gọi Engine; gửi available cho slot vốn
  // available hay chặn giờ thì không (BR-13). Lỗi Engine chỉ được ghi log, không đổi phản hồi (FR-024, D-32).
  const isReopened = previousStatus === BOOKED && normalizedStatus === AVAILABLE;
  try {
    // F3 (checkpoint CT-03): đọc phản hồi ngay sau commit, trước khi Engine chạy, để phản hồi của HT-API-11 phản ánh
    // đúng thao tác vừa commit.
    return await slotRepository.findDetailedById(slotId);
  } finally {
    // F2 (checkpoint T082): Engine vẫn chạy khi đọc phản hồi lỗi; handleSlotFreedAfterCommit không ném nên không che
    // lỗi đọc.
    if (isReopened) {
      await offerEngine.handleSlotFreedAfterCommit({ slotId, reason: offerEngine.TRIGGER_REASON.SLOT_REOPENED });
    }
  }
}

module.exports = { listManageableSlots, createSlot, updateSlot };
