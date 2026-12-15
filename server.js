const express = require("express");
const path = require("path");
const { pool, waitForDatabase } = require("./src/db/pool");
const { migrate } = require("./src/db/migrate");
const { seed } = require("./src/db/seed");
const authRoutes = require("./src/routes/auth.routes");
const doctorRoutes = require("./src/routes/doctors.routes");
const appointmentRoutes = require("./src/routes/appointments.routes");
const waitingListRoutes = require("./src/routes/waitingList.routes");
const offerRoutes = require("./src/routes/offers.routes");
const { bodyParseErrors } = require("./src/middleware/bodyParseErrors");
const { getOfferConfig } = require("./src/engine/offerConfig");
const offerSweeper = require("./src/engine/offerSweeper");

const PORT = Number(process.env.PORT || 4300);

const app = express();

app.use(express.json());
// T143: lỗi đọc body của API mới trả thông báo tiếng Việt; endpoint hiện có giữ hành vi cũ (Nguyên tắc I).
app.use(bodyParseErrors);
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", async (req, res, next) => {
  try {
    await pool.query("select 1");
    res.json({ ok: true, service: "medbook" });
  } catch (error) {
    next(error);
  }
});

app.use("/api", authRoutes);
app.use("/api", doctorRoutes);
app.use("/api", appointmentRoutes);
app.use("/api", waitingListRoutes);
app.use("/api", offerRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Không tìm thấy API" });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((error, req, res, _next) => {
  const status = error.statusCode || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: error.message || "Lỗi máy chủ" });
});

async function migrateAndSeed(options = {}) {
  await migrate();
  await seed(options);
}

async function start() {
  // AC-4.11 (D-33, D-41): cấu hình đề xuất sai thì dừng ngay, trước mọi truy cập CSDL, thoát mã 1 ở nhánh catch.
  getOfferConfig();
  await waitForDatabase();
  await migrateAndSeed();
  app.listen(PORT, () => {
    console.log(`MedBook đang chạy tại http://localhost:${PORT}`);
  });
  // T094 (R-07; D-42, D-50): chỉ start() khởi động sweeper, sau migrate và seed; lượt quét đầu tiên chạy ngay. Test
  // require server.js không qua start() nên không có hẹn giờ của sweeper.
  offerSweeper.startSweeper();
}

if (require.main === module) {
  start().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { app, pool, migrateAndSeed, waitForDatabase };
