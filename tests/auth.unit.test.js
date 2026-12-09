// RT-03 (Activity 2, D3-30): unit test của authService.authenticateByHeader sau khi sửa DF-01, DF-04.
// userRepository được mock bằng node:test mock.method; không có kết nối CSDL (mọi truy vấn thật làm test thất bại).
// Hành vi cần giữ: mã ngoài kiểu integer của PostgreSQL bị từ chối trước khi truy vấn (DF-01); mã trong giới hạn,
// kể cả số âm và cận dưới -2147483648, đi vào truy vấn như trước khi sửa (DF-04, NFR-01).
const test = require("node:test");
const assert = require("node:assert/strict");
const { pool } = require("../src/db/pool");
const userRepository = require("../src/repositories/userRepository");
const authService = require("../src/services/authService");

const STAFF = { id: 2, name: "Điều phối viên Mai", role: "staff", patientId: null };
const INT_MAX = 2147483647;
const INT_MIN = -2147483648;
const MESSAGES = Object.freeze({
  MISSING: "Thiếu tài khoản demo",
  INVALID: "Tài khoản demo không hợp lệ",
  NOT_FOUND: "Không tìm thấy tài khoản demo",
});

function failOnDatabaseAccess() {
  throw new Error("Unit test không được truy cập CSDL");
}

// Lưới an toàn: nếu service truy vấn CSDL ngoài hàm đã mock thì test thất bại ngay.
test.mock.method(pool, "query", failOnDatabaseAccess);
test.mock.method(pool, "connect", failOnDatabaseAccess);

function mockFindPublicById(t) {
  return t.mock.method(userRepository, "findPublicById", async (id) => (id === STAFF.id ? STAFF : null));
}

async function assertRejected(header, status, message) {
  await assert.rejects(authService.authenticateByHeader(header), (error) => {
    assert.equal(error.statusCode, status, `header ${JSON.stringify(header)}`);
    assert.equal(error.message, message, `header ${JSON.stringify(header)}`);
    return true;
  });
}

test("RT-03 DF-01 header outside the PostgreSQL integer range is rejected with 401 before any query", async (t) => {
  const findPublicById = mockFindPublicById(t);

  for (const header of [String(INT_MAX + 1), String(INT_MIN - 1), "99999999999999999999"]) {
    await assertRejected(header, 401, MESSAGES.INVALID);
  }
  assert.equal(findPublicById.mock.callCount(), 0);
});

test("RT-03 DF-04 NFR-01 header inside the integer range still reaches the query, including both bounds", async (t) => {
  const findPublicById = mockFindPublicById(t);

  for (const header of [String(INT_MAX), String(INT_MIN), "-5"]) {
    await assertRejected(header, 401, MESSAGES.NOT_FOUND);
  }
  assert.deepEqual(
    findPublicById.mock.calls.map((call) => call.arguments[0]),
    [INT_MAX, INT_MIN, -5],
  );

  const user = await authService.authenticateByHeader(String(STAFF.id));
  assert.deepEqual(user, STAFF);
});

test("RT-03 HT-BR-02 missing or unreadable header keeps the inherited 401 messages", async (t) => {
  const findPublicById = mockFindPublicById(t);

  for (const header of [undefined, ""]) {
    await assertRejected(header, 401, MESSAGES.MISSING);
  }
  for (const header of ["abc", "0"]) {
    await assertRejected(header, 401, MESSAGES.INVALID);
  }
  assert.equal(findPublicById.mock.callCount(), 0);
});
