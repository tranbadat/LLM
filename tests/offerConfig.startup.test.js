// Kiểm thử AC-4.11 ở mức tiến trình (T008; D-33, D-41; research R-08): chạy `node server.js` thật.
// Cấu hình sai: DATABASE_URL trỏ tới cổng không có CSDL; nếu kiểm tra cấu hình chạy SAU waitForDatabase() (thử lại
// 30 lần, mỗi lần 1 giây) thì tiến trình không thoát kịp trong STARTUP_EXIT_TIMEOUT_MS, nên test chứng minh được
// cấu hình được kiểm tra trước mọi truy cập CSDL. Cấu hình hợp lệ: dùng CSDL kiểm thử của DATABASE_URL hiện tại.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { STARTUP_EXIT_TIMEOUT_MS, STARTUP_READY_TIMEOUT_MS } = require("./helpers/offerFixtures");

const SERVER_PATH = path.join(__dirname, "..", "server.js");
const OFFER_ENV_KEYS = Object.freeze(["OFFER_TTL_MINUTES", "OFFER_SWEEP_INTERVAL_SECONDS"]);
// Cổng 1 không có PostgreSQL: mọi lần kết nối đều bị từ chối.
const UNREACHABLE_DATABASE_URL = "postgres://medbook:medbook@127.0.0.1:1/medbook_unreachable";
const RANDOM_PORT = "0";
const READY_LINE = "MedBook đang chạy";
const EXIT_FAILURE = 1;
const TTL_RANGE_MESSAGE = /1 đến 29 phút/;
const SWEEP_RANGE_MESSAGE = /5 đến 60 giây/;

// Môi trường con không thừa hưởng OFFER_* của máy chạy test để mỗi ca chỉ có đúng giá trị đang kiểm.
function childEnv(overrides) {
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !OFFER_ENV_KEYS.includes(key)),
  );
  return { ...inherited, PORT: RANDOM_PORT, ...overrides };
}

function spawnServer(env) {
  const child = spawn(process.execPath, [SERVER_PATH], { env, stdio: ["ignore", "pipe", "pipe"] });
  const output = { stdout: "", stderr: "" };
  child.stdout.on("data", (chunk) => {
    output.stdout += chunk;
  });
  child.stderr.on("data", (chunk) => {
    output.stderr += chunk;
  });
  return { child, output };
}

// Chờ tiến trình tự thoát; quá hạn thì giết và báo timedOut.
function runUntilExit(env, timeoutMs) {
  const { child, output } = spawnServer(env);
  return new Promise((resolve) => {
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.once("exit", (code, signal) => {
      clearTimeout(timer);
      resolve({ code, timedOut: signal === "SIGKILL", ...output });
    });
  });
}

// Chờ dòng "MedBook đang chạy" rồi dừng tiến trình; quá hạn thì giết và báo isReady = false.
function runUntilReady(env, timeoutMs) {
  const { child, output } = spawnServer(env);
  return new Promise((resolve) => {
    let isReady = false;
    const timer = setTimeout(() => child.kill("SIGKILL"), timeoutMs);
    child.stdout.on("data", () => {
      if (!isReady && output.stdout.includes(READY_LINE)) {
        isReady = true;
        child.kill("SIGTERM");
      }
    });
    child.once("exit", () => {
      clearTimeout(timer);
      resolve({ isReady, ...output });
    });
  });
}

const INVALID_CASES = Object.freeze([
  [{ OFFER_TTL_MINUTES: "30" }, TTL_RANGE_MESSAGE],
  [{ OFFER_TTL_MINUTES: "abc" }, TTL_RANGE_MESSAGE],
  [{ OFFER_SWEEP_INTERVAL_SECONDS: "61" }, SWEEP_RANGE_MESSAGE],
]);

for (const [overrides, rangeMessage] of INVALID_CASES) {
  const label = Object.entries(overrides).map(([key, value]) => `${key}=${value}`).join(" ");
  test(`AC-4.11 ${label} makes server.js exit with code 1 before touching the database`, async () => {
    const result = await runUntilExit(
      childEnv({ ...overrides, DATABASE_URL: UNREACHABLE_DATABASE_URL }),
      STARTUP_EXIT_TIMEOUT_MS,
    );

    assert.equal(result.timedOut, false, "tiến trình phải tự thoát trước khi chờ CSDL");
    assert.equal(result.code, EXIT_FAILURE);
    assert.match(result.stderr, rangeMessage);
    assert.ok(!result.stdout.includes(READY_LINE), "không được lắng nghe cổng");
  });
}

for (const ttl of ["1", "29"]) {
  test(`AC-4.11 OFFER_TTL_MINUTES=${ttl} starts normally against the test database`, async () => {
    const result = await runUntilReady(childEnv({ OFFER_TTL_MINUTES: ttl }), STARTUP_READY_TIMEOUT_MS);

    assert.equal(result.isReady, true, result.stderr);
    // L7 (checkpoint T042): chỉ khẳng định không có lỗi cấu hình; cảnh báo khác của Node (NODE_OPTIONS) không làm hỏng test.
    assert.doesNotMatch(result.stderr, TTL_RANGE_MESSAGE);
    assert.doesNotMatch(result.stderr, SWEEP_RANGE_MESSAGE);
  });
}
