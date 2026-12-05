// Chạy mọi file tests/*.test.js TUẦN TỰ, mỗi lúc một file (tương đương `node --test --test-concurrency=1`,
// cờ này chưa có ở Node 20.9; API run() có tùy chọn concurrency từ Node 18.9).
// Lý do (research R-10, IS-11, HT-GAP-14): tests/api.test.js và tests/waitlist.test.js dùng chung một
// CSDL và gọi migrateAndSeed({ reset: true }) trước mỗi test. Chạy song song thì migrate() của file này
// và TRUNCATE của file kia khóa bảng theo thứ tự ngược nhau (bế tắc 40P01), và một file xóa dữ liệu
// trong lúc test của file kia đang chạy.
const fs = require("node:fs");
const path = require("node:path");
const { run } = require("node:test");
const { spec, tap } = require("node:test/reporters");

const TEST_DIR = __dirname;
const TEST_FILE_SUFFIX = ".test.js";
const ONE_FILE_AT_A_TIME = 1;

const files = fs
  .readdirSync(TEST_DIR)
  .filter((name) => name.endsWith(TEST_FILE_SUFFIX))
  .sort()
  .map((name) => path.join(TEST_DIR, name));

const stream = run({ files, concurrency: ONE_FILE_AT_A_TIME });

stream.on("test:fail", () => {
  process.exitCode = 1;
});

// Giữ hành vi mặc định của `node --test`: spec khi chạy trong terminal, TAP khi xuất ra pipe hoặc CI.
stream.compose(process.stdout.isTTY ? spec() : tap).pipe(process.stdout);
