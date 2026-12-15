const { Pool } = require("pg");

const DATABASE_URL =
  process.env.DATABASE_URL || "postgres://medbook:medbook@localhost:55432/medbook";

const pool = new Pool({ connectionString: DATABASE_URL });

// P-1 (research R-07): PostgreSQL cắt kết nối (khởi động lại, tắt CSDL, mã 57P01) thì kết nối phát sự kiện "error";
// không có listener thì cả tiến trình sập. Mỗi kết nối nhận listener ghi log ngay khi pool tạo ra nó, nên lỗi được bắt cả
// lúc kết nối đang được mượn (pg-pool gỡ listener của chính nó khi cho mượn; Human quyết định sửa ngày 2026-12-15), không
// chỉ lúc đang rảnh (Human quyết định tại checkpoint T131, 2026-12-11). Kết nối hỏng từ chối mọi câu lệnh sau đó, nên
// service nhận lỗi qua promise như mọi lỗi CSDL khác; khi được trả về, pool tự bỏ kết nối hỏng và lần sau mở kết nối mới.
function logConnectionError(error) {
  console.error("Kết nối tới PostgreSQL bị đóng", { code: error.code }, error.message);
}

pool.on("connect", (client) => {
  client.on("error", logConnectionError);
});

// Lỗi của kết nối rảnh tới listener của kết nối ở trên (đã ghi log) rồi được pool phát lại; listener này chỉ để pool không
// phát một sự kiện "error" không ai nhận, không ghi log lần hai.
pool.on("error", () => {});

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
