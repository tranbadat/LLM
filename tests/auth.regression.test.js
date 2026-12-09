// RT-01, RT-02, RT-04 (Activity 2, D3-30): test hồi quy cho 13 endpoint hiện có dùng demoAuth sau khi sửa DF-01 trong
// authService (mã dùng chung). Không sửa tests/api.test.js (NFR-01). Dữ liệu mẫu: user 1 là bệnh nhân An, user 2 là
// staff Mai; không có user nào mang mã 2147483647, -5 hay -2147483648.
const test = require("node:test");
const assert = require("node:assert/strict");
const { app, migrateAndSeed, pool } = require("../server");

const STAFF_USER_ID = 2;
const PATIENT_USER_ID = 1;
const INVALID_MESSAGE = "Tài khoản demo không hợp lệ";
const NOT_FOUND_MESSAGE = "Không tìm thấy tài khoản demo";
const TECHNICAL_DETAIL_PATTERN = /select|insert|update|constraint|violates|sql|integer|range|22003/i;
const OUT_OF_RANGE_HEADERS = Object.freeze(["2147483648", "-2147483649", "99999999999999999999"]);
const IN_RANGE_UNKNOWN_HEADERS = Object.freeze(["2147483647", "-5", "-2147483648"]);

// 13 endpoint hiện có đi qua demoAuth (HT-API; /health, /api/demo-users, /api/demo-login không dùng demoAuth).
const DEMO_AUTH_ENDPOINTS = Object.freeze([
  ["GET", "/api/me"],
  ["POST", "/api/appointments"],
  ["GET", "/api/my-appointments"],
  ["GET", "/api/appointments"],
  ["POST", "/api/appointments/1/confirm"],
  ["POST", "/api/appointments/1/cancel"],
  ["GET", "/api/specializations"],
  ["GET", "/api/doctors"],
  ["GET", "/api/doctors/1/slots"],
  ["GET", "/api/slots/available"],
  ["GET", "/api/slots"],
  ["POST", "/api/slots"],
  ["PUT", "/api/slots/1"],
]);

let server;
let baseUrl;

async function request(method, path, userIdHeader) {
  const headers = { "Content-Type": "application/json" };
  if (userIdHeader !== undefined) headers["X-Demo-User-Id"] = userIdHeader;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: method === "GET" ? undefined : JSON.stringify({}),
  });
  return { status: response.status, body: await response.json() };
}

async function staffSnapshot() {
  const appointments = await request("GET", "/api/appointments", String(STAFF_USER_ID));
  const slots = await request("GET", "/api/slots", String(STAFF_USER_ID));
  return { appointments: appointments.body.data, slots: slots.body.data };
}

test.before(async () => {
  await migrateAndSeed({ reset: true });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.beforeEach(async () => {
  await migrateAndSeed({ reset: true });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await pool.end();
});

test("RT-01 DF-01 NFR-01 every demoAuth endpoint answers an out-of-range header with 401, no log and no data change", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  const before = await staffSnapshot();

  for (const [method, path] of DEMO_AUTH_ENDPOINTS) {
    for (const header of OUT_OF_RANGE_HEADERS) {
      const { status, body } = await request(method, path, header);
      const label = `${method} ${path} với header ${header}`;
      assert.equal(status, 401, label);
      assert.deepEqual(body, { error: INVALID_MESSAGE }, label);
      assert.doesNotMatch(body.error, TECHNICAL_DETAIL_PATTERN, label);
    }
  }

  assert.equal(logged.mock.callCount(), 0);
  assert.deepEqual(await staffSnapshot(), before);
});

test("RT-02 DF-04 in-range unknown ids, including -2147483648, keep 401 Không tìm thấy tài khoản demo", async (t) => {
  const logged = t.mock.method(console, "error", () => {});

  for (const path of ["/api/me", "/api/waiting-list"]) {
    for (const header of IN_RANGE_UNKNOWN_HEADERS) {
      const { status, body } = await request("GET", path, header);
      assert.equal(status, 401, `${path} với header ${header}`);
      assert.deepEqual(body, { error: NOT_FOUND_MESSAGE }, `${path} với header ${header}`);
    }
  }
  assert.equal(logged.mock.callCount(), 0);
});

test("RT-04 HT-GAP-11 NFR-01 inherited parseInt reading of the header is unchanged", async () => {
  // Hành vi kế thừa (api-specification.md, HT-GAP-11): parseInt đọc phần số đứng đầu, không phải hành vi mong muốn
  // nhưng là hành vi hiện có mà bản sửa DF-01 không được thay đổi.
  for (const [header, expectedUserId] of [
    ["2abc", STAFF_USER_ID],
    ["1e10", PATIENT_USER_ID],
  ]) {
    const { status, body } = await request("GET", "/api/me", header);
    assert.equal(status, 200, `header ${header}`);
    assert.equal(body.data.id, expectedUserId, `header ${header}`);
  }
});
