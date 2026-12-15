// CMP-01 Offer Engine (research R-02, R-03, R-05; D-24; ADR-008). Chọn ứng viên và tạo đề xuất cho một slot vừa
// trống, trong một giao dịch riêng, sau khi thao tác gọi nó đã commit. Chủ của BR-01, BR-03, BR-04, BR-05, BR-12,
// BR-13, BR-15, BR-16. Tầng con src/engine/: chỉ require repository, db/pool và cấu hình của chính nó, không require
// service hay route. Không giữ trạng thái nghiệp vụ trong bộ nhớ: CSDL là nguồn sự thật.
const { getClient } = require("../db/pool");
const slotRepository = require("../repositories/slotRepository");
const waitingListRepository = require("../repositories/waitingListRepository");
const offerRepository = require("../repositories/offerRepository");
const { getOfferConfig, LEAD_TIME_MINUTES, APP_TIME_ZONE } = require("./offerConfig");

// BR-01, BR-13 (D-05, D-29): chỉ năm lý do này kích hoạt việc xét đề xuất; lý do khác bị bỏ qua. TRIGGER_REASON là nguồn
// duy nhất của chuỗi lý do cho service, sweeper và Engine (F5, AI đề xuất, Human duyệt ở checkpoint CT-03 (F5)).
const TRIGGER_REASON = Object.freeze({
  APPOINTMENT_CANCELLED: "appointment_cancelled",
  SLOT_REOPENED: "slot_reopened",
  OFFER_DECLINED: "offer_declined",
  OFFER_EXPIRED: "offer_expired",
  ENTRY_REMOVED: "entry_removed",
});
const TRIGGER_REASONS = Object.freeze(Object.values(TRIGGER_REASON));
const AVAILABLE = "available";
const UNIQUE_VIOLATION = "23505";
const ONE_PENDING_OFFER_PER_SLOT = "one_pending_offer_per_slot";

function isPendingSlotConflict(error) {
  return Boolean(error) && error.code === UNIQUE_VIOLATION && error.constraint === ONE_PENDING_OFFER_PER_SLOT;
}

function assertSlotId(slotId) {
  if (!Number.isInteger(slotId) || slotId <= 0) {
    throw new Error(`Offer Engine nhận slotId không hợp lệ: ${JSON.stringify(slotId)}`);
  }
}

// R-05 bước 5, 6: khóa dòng bệnh nhân rồi mục chờ (thứ tự khóa toàn cục slot -> bệnh nhân -> mục chờ), kiểm lại,
// rồi chèn. Trả null nếu ứng viên không còn hợp lệ hoặc mục chờ đã có pending (on conflict do nothing).
async function lockAndOffer(client, { slotId, candidate, ttlMinutes }) {
  await waitingListRepository.lockPatientForUpdate(client, candidate.patientId);
  await waitingListRepository.lockEntryForUpdate(client, candidate.entryId);
  const isValid = await offerRepository.isCandidateStillValid(client, { entryId: candidate.entryId, slotId });
  if (!isValid) return null;
  return offerRepository.insertPending(client, {
    slotId,
    entryId: candidate.entryId,
    patientId: candidate.patientId,
    ttlMinutes,
  });
}

// D-47 (checkpoint T042): mỗi ứng viên được xét trong một savepoint. Ứng viên bị loại thì quay về savepoint, nhờ đó
// PostgreSQL nhả khóa dòng bệnh nhân và mục chờ của người đó trước khi Engine khóa người kế tiếp. Engine vì vậy giữ
// tối đa một khóa bệnh nhân tại mỗi thời điểm, và hai lượt xét song song không thể khóa hai bệnh nhân theo thứ tự
// ngược nhau (bế tắc 40P01). Lỗi ném ra ở đây để giao dịch bị hủy, người gọi rollback toàn bộ.
async function tryOfferTo(client, { slotId, candidate, ttlMinutes }) {
  await client.query("savepoint offer_candidate");
  const offer = await lockAndOffer(client, { slotId, candidate, ttlMinutes });
  if (!offer) await client.query("rollback to savepoint offer_candidate");
  await client.query("release savepoint offer_candidate");
  return offer;
}

// R-05 bước 4 đến 6: lấy ứng viên đứng đầu chưa bị loại; không đạt thì loại và xét người kế tiếp.
// Mỗi lần gọi lại danh sách loại dài thêm một mục nên vòng xét luôn kết thúc. Hết ứng viên: BR-12 (D-11).
async function offerToFirstValidCandidate(client, { slotId, ttlMinutes, excludedEntryIds = [] }) {
  const candidate = await offerRepository.findTopCandidate(client, { slotId, excludedEntryIds });
  if (!candidate) return null;
  const offer = await tryOfferTo(client, { slotId, candidate, ttlMinutes });
  if (offer) return offer;
  return offerToFirstValidCandidate(client, {
    slotId,
    ttlMinutes,
    excludedEntryIds: [...excludedEntryIds, candidate.entryId],
  });
}

// R-05 bước 1 đến 3: khóa slot; dừng nếu slot không còn hoặc không available (BR-10, BR-12), dưới lead time
// (BR-16, D-10, D-21) hoặc đã có đề xuất pending (BR-05 a, D-16).
async function evaluateLockedSlot(client, { slotId, ttlMinutes }) {
  const slot = await slotRepository.findForUpdate(client, slotId);
  if (!slot || slot.status !== AVAILABLE) return null;

  const isTooSoon = await offerRepository.isWithinLeadTime(client, {
    slotId,
    leadMinutes: LEAD_TIME_MINUTES,
    timeZone: APP_TIME_ZONE,
  });
  if (isTooSoon) return null;

  if (await offerRepository.hasPendingForSlot(client, slotId)) return null;
  return offerToFirstValidCandidate(client, { slotId, ttlMinutes });
}

// L1 (checkpoint T042): lỗi khi rollback chỉ ghi log và được trả về, để lỗi gốc của Engine không bị che.
async function rollbackQuietly(client, slotId) {
  try {
    await client.query("rollback");
    return null;
  } catch (rollbackError) {
    console.error("Offer Engine lỗi khi rollback giao dịch xét slot", { slotId }, rollbackError);
    return rollbackError;
  }
}

// Một giao dịch cho một lần xét slot. Vướng one_pending_offer_per_slot (slot vừa có pending ở giao dịch khác) thì
// rollback và dừng như "đã có đề xuất" (R-05 bước 6). Trả đề xuất vừa tạo hoặc null.
async function evaluateSlot(slotId) {
  assertSlotId(slotId);
  const { ttlMinutes } = getOfferConfig();
  const client = await getClient();
  let rollbackError = null;
  try {
    await client.query("begin");
    const offer = await evaluateLockedSlot(client, { slotId, ttlMinutes });
    await client.query("commit");
    return offer;
  } catch (error) {
    rollbackError = await rollbackQuietly(client, slotId);
    if (isPendingSlotConflict(error)) return null;
    throw error;
  } finally {
    // Rollback lỗi thì hủy kết nối, không trả về pool ở trạng thái giao dịch không rõ.
    client.release(rollbackError || undefined);
  }
}

// Điểm vào duy nhất từ ngoài Engine (CMP-01). Lý do ngoài TRIGGER_REASONS bị bỏ qua (BR-13, FR-006), không tạo đề xuất;
// F5 (checkpoint CT-03): ghi console.warn kèm slotId và reason để lỗi gõ sai ở điểm gọi không bị im lặng.
async function handleSlotFreed({ slotId, reason } = {}) {
  if (!TRIGGER_REASONS.includes(reason)) {
    console.warn("Offer Engine bỏ qua lý do kích hoạt không hợp lệ", { slotId, reason });
    return null;
  }
  return evaluateSlot(slotId);
}

// R-03, FR-024 (D-32): dùng ở mọi điểm gọi sau commit và ở lượt quét. Lỗi của Engine được ghi log mức error kèm
// slotId và reason, không ném lại, nên không đổi kết quả của thao tác đã commit; không tự khôi phục.
async function handleSlotFreedAfterCommit({ slotId, reason } = {}) {
  try {
    return await handleSlotFreed({ slotId, reason });
  } catch (error) {
    console.error("Offer Engine lỗi khi xét đề xuất cho slot", { slotId, reason }, error);
    return null;
  }
}

// evaluateSlot không được xuất: mọi lời gọi từ ngoài đi qua handleSlotFreed để BR-13 luôn được áp (CMP-01).
// TRIGGER_REASON chỉ là hằng số lý do (F5), không phải điểm vào.
module.exports = { TRIGGER_REASON, handleSlotFreed, handleSlotFreedAfterCommit };
