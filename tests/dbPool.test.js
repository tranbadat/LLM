// Độ bền kết nối CSDL (phát hiện P-1 khi thử tay K-8; Human quyết định sửa tại checkpoint T131, 2026-12-11;
// research R-07, D-42). Chạy `node server.js` thật trên CSDL kiểm thử của DATABASE_URL. Tiến trình con mang
// application_name riêng (biến PGAPPNAME mà thư viện pg đọc), nên chỉ kết nối của server con bị cắt, kết nối của
// tiến trình test không bị ảnh hưởng. PostgreSQL cắt kết nối đang rảnh bằng pg_terminate_backend, tương đương lúc
// CSDL khởi động lại hoặc tắt (mã 57P01).
const test = require("node:test");
const assert = require("node:assert/strict");
const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { pool, query } = require("../src/db/pool");
const { LOCK_TEST_TIMEOUT_MS, STARTUP_READY_TIMEOUT_MS } = require("./helpers/offerFixtures");

const SERVER_PATH = path.join(__dirname, "..", "server.js");
const READY_LINE = "MedBook đang chạy";
const OFFER_ENV_KEYS = Object.freeze(["OFFER_TTL_MINUTES", "OFFER_SWEEP_INTERVAL_SECONDS"]);
const CHILD_APP_NAME = "medbook_pool_resilience_test";
const ADMIN_SHUTDOWN = "57P01";
const HTTP_OK = 200;
const IDLE_BACKEND_DEADLINE_MS = 5000;
// Lỗi `Unhandled 'error' event` làm tiến trình thoát ngay khi nhận gói lỗi; chờ thêm một khoảng ngắn để chắc chắn.
const SURVIVAL_WINDOW_MS = 1000;
const POLL_INTERVAL_MS = 50;

test.after(() => pool.end());

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Cổng trống do hệ điều hành cấp; không dùng 4300 (container ứng dụng) và cần biết số cổng để gọi /health.
function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

function childEnv(port) {
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !OFFER_ENV_KEYS.includes(key)),
  );
  return { ...inherited, PORT: String(port), PGAPPNAME: CHILD_APP_NAME };
}

function startServerProcess(env) {
  const child = spawn(process.execPath, [SERVER_PATH], { env, stdio: ["ignore", "pipe", "pipe"] });
  const output = { stdout: "", stderr: "" };
  child.stdout.on("data", (chunk) => {
    output.stdout += chunk;
  });
  child.stderr.on("data", (chunk) => {
    output.stderr += chunk;
  });
  const exited = new Promise((resolve) => child.once("exit", (code, signal) => resolve({ code, signal })));
  const ready = new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), STARTUP_READY_TIMEOUT_MS);
    child.stdout.on("data", () => {
      if (!output.stdout.includes(READY_LINE)) return;
      clearTimeout(timer);
      resolve(true);
    });
    exited.then(() => {
      clearTimeout(timer);
      resolve(false);
    });
  });
  const isAlive = () => child.exitCode === null && child.signalCode === null;
  const stop = async () => {
    if (isAlive()) child.kill("SIGTERM");
    await exited;
  };
  return { output, ready, isAlive, stop };
}

// Chờ tới khi server con có ít nhất một kết nối đang rảnh trong pool rồi cắt mọi kết nối rảnh của nó. Trả số kết nối
// đã cắt (0 nếu hết hạn chờ mà không thấy kết nối rảnh nào).
async function terminateIdleChildBackends() {
  const deadline = Date.now() + IDLE_BACKEND_DEADLINE_MS;
  while (Date.now() < deadline) {
    const rows = await query(
      `select pg_terminate_backend(pid) as terminated
       from pg_stat_activity
       where datname = current_database() and application_name = $1 and state = 'idle'`,
      [CHILD_APP_NAME],
    );
    if (rows.length > 0) return rows.filter((row) => row.terminated).length;
    await delay(POLL_INTERVAL_MS);
  }
  return 0;
}

test(
  "P-1 R-07 D-42 PostgreSQL cắt kết nối đang rảnh của pool (57P01) thì server không sập, ghi log và /health vẫn trả 200 nhờ kết nối mới",
  { timeout: LOCK_TEST_TIMEOUT_MS },
  async () => {
    const port = await freePort();
    const healthUrl = `http://localhost:${port}/health`;
    const server = startServerProcess(childEnv(port));
    try {
      assert.equal(await server.ready, true, `server không khởi động: ${server.output.stderr}`);
      assert.equal((await fetch(healthUrl)).status, HTTP_OK, "trước khi cắt kết nối, /health phải trả 200");

      const terminated = await terminateIdleChildBackends();
      assert.ok(terminated >= 1, "phải cắt được ít nhất một kết nối đang rảnh của server con");
      await delay(SURVIVAL_WINDOW_MS);

      assert.equal(server.isAlive(), true, `server sập sau khi CSDL cắt kết nối: ${server.output.stderr}`);
      assert.match(server.output.stderr, new RegExp(ADMIN_SHUTDOWN), "lỗi kết nối phải được ghi log kèm mã 57P01");
      assert.equal((await fetch(healthUrl)).status, HTTP_OK, "sau khi cắt kết nối, /health phải trả 200 nhờ kết nối mới");
    } finally {
      await server.stop();
    }
  },
);

// P-1, phần kết nối đang được mượn (rủi ro còn lại ghi ở checkpoint T131; Human quyết định sửa ngày 2026-12-15):
// pg-pool gỡ listener "error" của kết nối khi cho mượn, nên nếu CSDL cắt kết nối giữa hai câu lệnh của một giao dịch
// thì sự kiện "error" không có ai nhận và tiến trình sập. Chạy trong tiến trình con để lỗi đó không làm sập trình chạy test.
const PROBE_PATH = path.join(__dirname, "helpers", "checkedOutClientProbe.js");

function runProbe() {
  const env = { ...process.env, PGAPPNAME: `${CHILD_APP_NAME}_probe` };
  const child = spawn(process.execPath, [PROBE_PATH], { env, stdio: ["ignore", "pipe", "pipe"] });
  const output = { stdout: "", stderr: "" };
  child.stdout.on("data", (chunk) => {
    output.stdout += chunk;
  });
  child.stderr.on("data", (chunk) => {
    output.stderr += chunk;
  });
  return new Promise((resolve) => child.once("exit", (code) => resolve({ code, ...output })));
}

test(
  "P-1 R-07 PostgreSQL cắt kết nối đang được mượn giữa hai câu lệnh (57P01) thì tiến trình không sập, ghi log, câu lệnh kế tiếp trên kết nối đó bị từ chối và pool vẫn truy vấn được",
  { timeout: LOCK_TEST_TIMEOUT_MS },
  async () => {
    const { code, stdout, stderr } = await runProbe();

    assert.equal(code, 0, `tiến trình sập khi CSDL cắt kết nối đang mượn: ${stderr}`);
    assert.match(stderr, new RegExp(ADMIN_SHUTDOWN), "lỗi kết nối phải được ghi log kèm mã 57P01");
    assert.deepEqual(JSON.parse(stdout.trim()), { nextQueryRejected: true, poolStillQueries: true });
  },
);
