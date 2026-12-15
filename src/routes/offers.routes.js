const express = require("express");
const offerService = require("../services/offerService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");
const { toSafeError } = require("../utils/safeError");
const { httpError } = require("../errors");

const router = express.Router();

// CMP-09 (contracts/offers.md): chỉ bệnh nhân; quyền sở hữu kiểm ở service với patientId lấy từ req.user (BR-14, D-22).
// Mã đề xuất truyền thô, service kiểm (HT-GAP-11); chỉ đọc đúng trường đã khai báo, không ghép ...req.body (HT-GAP-07).

// API-04: không có query; patientId lấy từ req.user, không nhận từ client (BR-14).
router.get("/my-offers", demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    res.json({ data: await offerService.listMyOffers({ patientId: req.user.patientId }) });
  } catch (error) {
    next(error);
  }
});

// API-05
router.post("/offers/:id/accept", demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const result = await offerService.acceptOffer({
      patientId: req.user.patientId,
      offerId: req.params.id,
      type: req.body.type,
    });
    res.json({ data: result });
  } catch (error) {
    next(error);
  }
});

// API-06: không đọc body.
router.post("/offers/:id/decline", demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const offer = await offerService.declineOffer({ patientId: req.user.patientId, offerId: req.params.id });
    res.json({ data: offer });
  } catch (error) {
    next(error);
  }
});

// FR-025 (HT-GAP-06, research R-09): lỗi không lường trước của router này, kể cả của demoAuth, thành 500 "Lỗi máy chủ";
// lỗi của router khác không đi qua đây nên 16 endpoint hiện có giữ nguyên hành vi.
router.use((error, _req, _res, next) => {
  // F1 (checkpoint T082): Express ném URIError (statusCode 400) khi không giải mã được `:id`, ví dụ `%E0`; theo
  // contracts/README.md mục 2, mã không hợp lệ được xử lý như không tìm thấy (MA-04, D-44).
  if (error instanceof URIError) return next(httpError(404, offerService.MESSAGES.NOT_FOUND));
  return next(toSafeError(error));
});

module.exports = router;
