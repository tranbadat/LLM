const express = require("express");
const waitingListService = require("../services/waitingListService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");
const { toSafeError } = require("../utils/safeError");
const { httpError } = require("../errors");

const router = express.Router();

// API-01: chỉ đọc đúng các trường đã khai báo, không ghép ...req.body (tránh HT-GAP-07).
router.post("/waiting-list", demoAuth, requireRole("staff"), async (req, res, next) => {
  try {
    const entry = await waitingListService.addEntry({
      user: req.user,
      patientId: req.body.patientId,
      specializationId: req.body.specializationId,
      doctorId: req.body.doctorId,
      priority: req.body.priority,
    });
    res.status(201).json({ data: entry });
  } catch (error) {
    next(error);
  }
});

// API-02
router.get("/waiting-list", demoAuth, requireRole("staff"), async (req, res, next) => {
  try {
    res.json({
      data: await waitingListService.listEntries({
        user: req.user,
        status: req.query.status,
        specializationId: req.query.specializationId,
      }),
    });
  } catch (error) {
    next(error);
  }
});

// API-03 (D-43): không đọc body; mã truyền thô, service kiểm (HT-GAP-11). Chỉ nhân viên (BR-14).
router.post("/waiting-list/:id/remove", demoAuth, requireRole("staff"), async (req, res, next) => {
  try {
    res.json({ data: await waitingListService.removeEntry({ user: req.user, entryId: req.params.id }) });
  } catch (error) {
    next(error);
  }
});

// FR-025 (HT-GAP-06, research R-09; review RV-01): mọi lỗi phát sinh trong router này, kể cả lỗi của demoAuth
// trước khi vào route (ví dụ CSDL mất kết nối khi xác thực), đi qua toSafeError trước bộ xử lý lỗi chung.
// Express không chuyển lỗi của router khác vào router này, nên 16 endpoint hiện có giữ nguyên hành vi.
router.use((error, _req, _res, next) => {
  // AI đề xuất (như F1 của checkpoint T082 cho API-05, API-06): Express ném URIError (statusCode 400) khi không giải mã
  // được `:id`, ví dụ `%E0`; theo contracts/README.md mục 2, mã không hợp lệ được xử lý như không tìm thấy (MA-04).
  if (error instanceof URIError) return next(httpError(404, waitingListService.MESSAGES.NOT_FOUND));
  return next(toSafeError(error));
});

module.exports = router;
