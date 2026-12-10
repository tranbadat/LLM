// CMP-07 Service đề xuất (US-03, US-04; research R-13; plan.md F-W3, F-W4). Chủ của BR-07, BR-08, BR-10 (khi chấp
// nhận hoặc từ chối) và BR-14 (quyền sở hữu đề xuất). Không đọc req: route truyền patientId của người dùng đã xác thực
// (D-22). Chỉ gọi xuống repository và gọi Offer Engine một chiều sau commit (R-02, R-03, ADR-008); không gọi service
// khác (Nguyên tắc III).
const { getClient } = require("../db/pool");
const offerRepository = require("../repositories/offerRepository");
const slotRepository = require("../repositories/slotRepository");
const waitingListRepository = require("../repositories/waitingListRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const offerEngine = require("../engine/offerEngine");
const { APP_TIME_ZONE } = require("../engine/offerConfig");
const { required, toPositiveInt } = require("../utils/validate");
const { httpError } = require("../errors");

const APPOINTMENT_TYPES = Object.freeze(["in_person", "online"]);
const PENDING = "pending";
const AVAILABLE = "available";
const BOOKED = "booked";
const SLOT_TAKEN = "slot_taken";
// FR-033 (D-46): lead time 0 phút nghĩa là giờ bắt đầu slot theo Asia/Ho_Chi_Minh đã qua; dùng lại isWithinLeadTime
// của CMP-05 thay vì thêm câu SQL mới (AI đề xuất).
const STARTED_LEAD_MINUTES = 0;
const MESSAGES = Object.freeze({
  NOT_FOUND: "Không tìm thấy đề xuất",
  FORBIDDEN: "Không đủ quyền",
  NO_LONGER_VALID: "Đề xuất không còn hiệu lực",
  EXPIRED: "Đề xuất đã hết hạn",
  SLOT_UNAVAILABLE: "Khung giờ không còn khả dụng",
  OVERLAP: "Đã có lịch hẹn khác trùng giờ",
  INVALID_TYPE: "Hình thức khám không hợp lệ",
});

// FR-026, AC-3.11 (D-26): type bắt buộc và đúng một trong hai giá trị, không đổi âm thầm (khác HT-GAP-09).
function validateType(type) {
  required(type, "type");
  if (!APPOINTMENT_TYPES.includes(type)) throw httpError(400, MESSAGES.INVALID_TYPE);
  return type;
}

// contracts/README.md mục 2: mã không phải số nguyên dương viết đầy đủ được xử lý như không tìm thấy (HT-GAP-11).
function toOfferId(offerId) {
  const id = toPositiveInt(offerId);
  if (id === null) throw httpError(404, MESSAGES.NOT_FOUND);
  return id;
}

// FR-018, FR-020: chỉ đề xuất pending còn hạn mới phản hồi được; trạng thái kiểm trước hạn.
function assertRespondable(offer) {
  if (offer.status !== PENDING) throw httpError(409, MESSAGES.NO_LONGER_VALID);
  if (offer.isExpired) throw httpError(409, MESSAGES.EXPIRED);
}

// Thứ tự của contracts/offers.md: tồn tại (404), quyền sở hữu (403; BR-14, FR-021), trạng thái và hạn (409). Lỗi 403
// không mang dữ liệu nào của đề xuất (AC-3.7).
function assertOwnRespondableOffer(offer, patientId) {
  if (!offer) throw httpError(404, MESSAGES.NOT_FOUND);
  if (offer.patientId !== patientId) throw httpError(403, MESSAGES.FORBIDDEN);
  assertRespondable(offer);
}

// R-13 bước 2, F-W4: đọc chưa khóa để trả lỗi sớm theo thứ tự của assertOwnRespondableOffer.
async function readOwnRespondableOffer(client, { offerId, patientId }) {
  const offer = await offerRepository.findStateById(client, offerId);
  assertOwnRespondableOffer(offer, patientId);
  return offer;
}

// Nguyên tắc V: câu lệnh có điều kiện phải đổi đúng một dòng; 0 dòng thì hoàn tác và 409 (R-13 bước 7).
function assertChangedOne(rowCount) {
  if (rowCount !== 1) throw httpError(409, MESSAGES.NO_LONGER_VALID);
}

function isAvailable(slot) {
  return Boolean(slot) && slot.status === AVAILABLE;
}

// Cùng mẫu giao dịch với appointmentService, slotService (begin, commit; lỗi thì rollback rồi ném lại; F4 của
// checkpoint CT-03 đã được Human chấp nhận là nợ kỹ thuật). Người gọi giữ và trả kết nối.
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

// BR-10, FR-032 (D-18, D-34): slot đã có chủ thì đề xuất chuyển superseded (slot_taken); giao dịch được commit rồi
// người gọi mới trả 409.
async function supersedeForTakenSlot(client, offerId) {
  assertChangedOne(await offerRepository.markSuperseded(client, { offerId, reason: SLOT_TAKEN }));
  return { isSlotTaken: true };
}

// R-13 bước 5b, 6: slot đã bắt đầu (FR-033, D-46) hoặc bệnh nhân có lịch hẹn đang hoạt động trùng giờ (FR-027, D-27)
// thì ném lỗi để giao dịch hoàn tác, đề xuất giữ pending.
async function assertSlotBookable(client, offer) {
  const hasStarted = await offerRepository.isWithinLeadTime(client, {
    slotId: offer.slotId,
    leadMinutes: STARTED_LEAD_MINUTES,
    timeZone: APP_TIME_ZONE,
  });
  if (hasStarted) throw httpError(409, MESSAGES.SLOT_UNAVAILABLE);
  const hasOverlap = await appointmentRepository.hasActiveOverlap(client, {
    patientId: offer.patientId,
    slotId: offer.slotId,
  });
  if (hasOverlap) throw httpError(409, MESSAGES.OVERLAP);
}

// R-13 bước 7 (BR-07, FR-015): tạo lịch hẹn trước rồi mới đổi đề xuất vì CHECK appointment_id của ENT-02 không hoãn
// được (B-01, T067); mọi câu có điều kiện đổi đúng một dòng, không thì hoàn tác cả lịch hẹn vừa tạo.
async function bookFromOffer(client, { offer, type }) {
  const appointment = await appointmentRepository.create(client, {
    patientId: offer.patientId,
    slotId: offer.slotId,
    type,
  });
  await slotRepository.updateStatus(client, offer.slotId, BOOKED);
  assertChangedOne(await offerRepository.markAccepted(client, { offerId: offer.id, appointmentId: appointment.id }));
  assertChangedOne(await waitingListRepository.markFulfilled(client, offer.entryId));
  return { appointmentId: appointment.id };
}

// R-13 bước 2 đến 7 trong giao dịch đã mở, theo thứ tự khóa toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ.
async function acceptLocked(client, { offerId, patientId, type }) {
  const offer = await readOwnRespondableOffer(client, { offerId, patientId });
  const slot = await slotRepository.findForUpdate(client, offer.slotId);
  await waitingListRepository.lockPatientForUpdate(client, offer.patientId);
  // Bước 4: đọc lại dưới khóa, TRƯỚC khi xét slot; yêu cầu chấp nhận thứ hai gửi đồng thời dừng ở đây (AC-3.5).
  assertRespondable(await offerRepository.findForUpdate(client, offerId));
  if (!isAvailable(slot)) return supersedeForTakenSlot(client, offerId);
  await assertSlotBookable(client, offer);
  return bookFromOffer(client, { offer, type });
}

// API-05 (US-03; BR-07, BR-10, BR-14; FR-015, FR-018 đến FR-021, FR-026, FR-027, FR-032, FR-033): type và mã kiểm
// trước khi lấy kết nối; phản hồi đọc sau giao dịch.
async function acceptOffer({ patientId, offerId, type }) {
  const appointmentType = validateType(type);
  const id = toOfferId(offerId);
  const client = await getClient();
  let outcome;
  try {
    outcome = await inTransaction(client, () => acceptLocked(client, { offerId: id, patientId, type: appointmentType }));
  } finally {
    client.release();
  }
  if (outcome.isSlotTaken) throw httpError(409, MESSAGES.SLOT_UNAVAILABLE);
  return {
    offer: await offerRepository.findById(id),
    appointment: await appointmentRepository.findDetailedById(outcome.appointmentId),
  };
}

// F-W4 trong giao dịch đã mở, theo thứ tự khóa toàn cục slot -> đề xuất (từ chối không tạo lịch hẹn nên không khóa
// bệnh nhân). Đọc lại dưới khóa TRƯỚC khi xét slot: yêu cầu từ chối thứ hai gửi đồng thời dừng ở đây (AC-4.1).
async function declineLocked(client, { offerId, slotId }) {
  const slot = await slotRepository.findForUpdate(client, slotId);
  assertRespondable(await offerRepository.findForUpdate(client, offerId));
  if (!isAvailable(slot)) return supersedeForTakenSlot(client, offerId);
  assertChangedOne(await offerRepository.markDeclined(client, offerId));
  return { isSlotTaken: false };
}

// API-06 (US-04; BR-08, BR-10, BR-14; FR-016, FR-018, FR-020, FR-021, FR-024, FR-032; D-08, D-32, D-34): mã, chủ sở
// hữu, trạng thái và hạn kiểm trước khi mở giao dịch, nên đề xuất quá hạn nhận 409 hết hạn dù slot đã có chủ.
async function declineOffer({ patientId, offerId }) {
  const id = toOfferId(offerId);
  const client = await getClient();
  let offer;
  let outcome;
  try {
    offer = await readOwnRespondableOffer(client, { offerId: id, patientId });
    outcome = await inTransaction(client, () => declineLocked(client, { offerId: id, slotId: offer.slotId }));
  } finally {
    client.release();
  }
  // D-34: slot đã có chủ thì đề xuất đã chuyển superseded và được commit; không xét người kế tiếp.
  if (outcome.isSlotTaken) throw httpError(409, MESSAGES.SLOT_UNAVAILABLE);
  try {
    // F3 của checkpoint CT-03 (AI đề xuất áp cho API-06): đọc phản hồi ngay sau commit, trước khi Engine chạy.
    return await offerRepository.findById(id);
  } finally {
    // R-03, FR-016 (D-32): sau commit và release, ngoài mọi giao dịch; lỗi Engine chỉ được ghi log, không đổi phản hồi.
    // F2 (checkpoint T082): Engine vẫn chạy khi đọc phản hồi lỗi; handleSlotFreedAfterCommit không ném nên không che
    // lỗi đọc.
    await offerEngine.handleSlotFreedAfterCommit({
      slotId: offer.slotId,
      reason: offerEngine.TRIGGER_REASON.OFFER_DECLINED,
    });
  }
}

// API-04 (US-02, US-04; BR-11, BR-14; FR-014, FR-021; D-07, D-14, D-35): danh sách đề xuất của chính bệnh nhân đang gọi;
// patientId do route lấy từ req.user (D-22). Không có trạng thái đã đọc; danh sách rỗng trả [].
function listMyOffers({ patientId }) {
  return offerRepository.listByPatient(patientId);
}

// MESSAGES dùng chung với offers.routes.js cho lỗi 404 khi không giải mã được mã đề xuất (F1, checkpoint T082).
module.exports = { acceptOffer, declineOffer, listMyOffers, MESSAGES };
