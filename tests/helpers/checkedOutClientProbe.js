// Tiến trình con của tests/dbPool.test.js (P-1, phần kết nối đang được mượn; Human quyết định sửa ngày 2026-12-15).
// Mượn một kết nối bằng getClient(), mở giao dịch, rồi nhờ một kết nối khác của pool cắt đúng backend đó
// (pg_terminate_backend, mã 57P01), như khi CSDL khởi động lại giữa hai câu lệnh của một giao dịch. Nếu tiến trình còn
// sống thì in một dòng JSON: câu lệnh kế tiếp trên kết nối hỏng có bị từ chối không, và pool còn truy vấn được không.
const { pool, getClient } = require("../../src/db/pool");

// Gói lỗi 57P01 tới qua socket sau khi pg_terminate_backend trả về; chờ đủ lâu để sự kiện "error" chắc chắn đã phát.
const ERROR_DELIVERY_WAIT_MS = 500;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function isRejected(promise) {
  try {
    await promise;
    return false;
  } catch {
    return true;
  }
}

async function main() {
  const client = await getClient();
  await client.query("begin");
  const { rows } = await client.query("select pg_backend_pid() as pid");
  await pool.query("select pg_terminate_backend($1)", [rows[0].pid]);
  await delay(ERROR_DELIVERY_WAIT_MS);

  const nextQueryRejected = await isRejected(client.query("select 1"));
  client.release();
  const again = await pool.query("select 1 as ok");
  console.log(JSON.stringify({ nextQueryRejected, poolStillQueries: again.rows[0].ok === 1 }));
  await pool.end();
}

main().catch((error) => {
  console.error("probe lỗi", error);
  process.exitCode = 1;
});
