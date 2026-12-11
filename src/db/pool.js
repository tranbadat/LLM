const { Pool } = require("pg");

const DATABASE_URL =
  process.env.DATABASE_URL || "postgres://medbook:medbook@localhost:55432/medbook";

const pool = new Pool({ connectionString: DATABASE_URL });

// P-1 (research R-07; Human quyết định tại checkpoint T131, 2026-12-11): kết nối đang rảnh trong pool bị PostgreSQL cắt
// (khởi động lại, tắt CSDL, mã 57P01) phát sự kiện "error" trên pool; không có listener thì cả tiến trình sập. Chỉ ghi
// log mức error: pool đã tự bỏ kết nối hỏng và mở kết nối mới ở lần truy vấn sau.
pool.on("error", (error) => {
  console.error("Kết nối rảnh tới PostgreSQL bị đóng", { code: error.code }, error.message);
});

async function query(sql, params = []) {
  const result = await pool.query(sql, params);
  return result.rows;
}

async function waitForDatabase() {
  for (let attempt = 1; attempt <= 30; attempt += 1) {
    try {
      await pool.query("select 1");
      return;
    } catch (error) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error("Không kết nối được PostgreSQL");
}

function getClient() {
  return pool.connect();
}

module.exports = { pool, query, waitForDatabase, getClient };
