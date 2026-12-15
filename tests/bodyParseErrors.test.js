// T143 (Phase 15 Convergence; CR-03 của bước 23; Human quyết định sửa ngày 2026-12-15): body JSON hỏng, quá lớn hoặc
// dùng charset lạ gửi tới endpoint mới phải nhận thông báo tiếng Việt cố định (contracts/README.md mục 2, mục 3;
// Constitution "Thông báo lỗi"; FR-025), không lộ thông điệp kỹ thuật của body-parser. Endpoint hiện có giữ hành vi
// cũ (Nguyên tắc I). express.json() báo lỗi trước demoAuth nên các test này không cần dữ liệu trong CSDL.
const test = require("node:test");
const assert = require("node:assert/strict");
const { app, pool } = require("../server");

const NEW_POST_ENDPOINTS = Object.freeze([
  "/api/waiting-list",
  "/api/waiting-list/1/remove",
  "/api/offers/1/accept",
  "/api/offers/1/decline",
]);
const MALFORMED_JSON = '{"type":';
// Giới hạn mặc định của express.json() là 100 kB; gửi khoảng 200 kB.
const OVERSIZED_JSON = JSON.stringify({ type: "x".repeat(200 * 1024) });
const STAFF_USER_ID = 2;

let server = null;
let baseUrl = null;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  await pool.end();
});

async function postRaw(path, body, contentType = "application/json") {
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": contentType, "X-Demo-User-Id": String(STAFF_USER_ID) },
    body,
  });
  return { status: response.status, body: await response.json() };
}

test("T143 FR-025 a malformed JSON body on every new POST endpoint gets 400 Dữ liệu gửi lên không hợp lệ", async () => {
  for (const path of NEW_POST_ENDPOINTS) {
    const result = await postRaw(path, MALFORMED_JSON);
    assert.deepEqual(result, { status: 400, body: { error: "Dữ liệu gửi lên không hợp lệ" } }, path);
  }
});

test("T143 FR-025 an oversized JSON body on a new endpoint gets 413 Dữ liệu gửi lên quá lớn", async () => {
  const result = await postRaw("/api/offers/1/accept", OVERSIZED_JSON);
  assert.deepEqual(result, { status: 413, body: { error: "Dữ liệu gửi lên quá lớn" } });
});

test("T143 FR-025 an unsupported charset on a new endpoint gets 415 Định dạng dữ liệu không được hỗ trợ", async () => {
  const result = await postRaw("/api/waiting-list", "{}", "application/json; charset=XYZ");
  assert.deepEqual(result, { status: 415, body: { error: "Định dạng dữ liệu không được hỗ trợ" } });
});

test("T143 Principle I an existing endpoint keeps its old body-parser response for a malformed JSON body", async () => {
  const result = await postRaw("/api/appointments", MALFORMED_JSON);
  assert.equal(result.status, 400);
  assert.notEqual(result.body.error, "Dữ liệu gửi lên không hợp lệ");
  assert.match(result.body.error, /JSON/);
});
