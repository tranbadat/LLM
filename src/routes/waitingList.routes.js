const express = require("express");
const waitingListService = require("../services/waitingListService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");
const { toSafeError } = require("../utils/safeError");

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

// FR-025 (HT-GAP-06, research R-09; review RV-01): mọi lỗi phát sinh trong router này, kể cả lỗi của demoAuth
// trước khi vào route (ví dụ CSDL mất kết nối khi xác thực), đi qua toSafeError trước bộ xử lý lỗi chung.
// Express không chuyển lỗi của router khác vào router này, nên 16 endpoint hiện có giữ nguyên hành vi.
router.use((error, _req, _res, next) => {
  next(toSafeError(error));
});

module.exports = router;
