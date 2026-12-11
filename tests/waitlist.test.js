// Kiểm thử API của CT-01 "Thêm và xem danh sách chờ" (US-01; API-01, API-02; ENT-01).
// Mỗi test ghi mã tiêu chí chấp nhận (AC-x.y) hoặc quy tắc mà nó chứng minh (Nguyên tắc VIII).
// Dữ liệu mẫu: staff Mai là user 2; patient An là user 1 (patient 1). Patient: 1 An, 2 Linh, 3 Huy,
// 4 Nhi, 5 Nam. Chuyên khoa: 1 Tim mạch, 2 Da liễu. Bác sĩ: 1 Hùng và 4 Tuấn (Tim mạch), 2 Mai (Da liễu).
const test = require("node:test");
const assert = require("node:assert/strict");
const { app, migrateAndSeed, pool } = require("../server");

const STAFF_USER_ID = 2;
const PATIENT_USER_ID = 1;
const AN = 1;
const LINH = 2;
const HUY = 3;
const NHI = 4;
const NAM = 5;
const TIM_MACH = 1;
const DA_LIEU = 2;
const DR_HUNG_TIM_MACH = 1;
const DR_MAI_DA_LIEU = 2;
const DR_TUAN_TIM_MACH = 4;
const MISSING_ID = 999;
const DUPLICATE_MESSAGE = "Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này";
const CREATED_AT_TOLERANCE_MS = 60000;
const TECHNICAL_DETAIL_PATTERN = /select|insert|waiting_list|constraint|violates|sql|null value/i;

let server;
let baseUrl;

function headers(userId) {
  return {
    "Content-Type": "application/json",
    "X-Demo-User-Id": String(userId),
  };
}

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const body = await response.json();
  return { response, body };
}

function addEntry(body, userId = STAFF_USER_ID) {
  return request("/api/waiting-list", {
    method: "POST",
    headers: headers(userId),
    body: JSON.stringify(body),
  });
}

function listEntries(query = "", userId = STAFF_USER_ID) {
  return request(`/api/waiting-list${query}`, { headers: headers(userId) });
}

async function listAllStatuses() {
  const results = await Promise.all(
    ["active", "fulfilled", "removed"].map((status) => listEntries(`?status=${status}`)),
  );
  return results.flatMap((result) => result.body.data);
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

test("AC-1.1 staff adds a patient without a doctor and sees the active entry in the list", async () => {
  const before = Date.now();
  const { response, body } = await addEntry({
    patientId: AN,
    specializationId: TIM_MACH,
    priority: "urgent",
  });

  assert.equal(response.status, 201);
  assert.equal(body.data.patientId, AN);
  assert.equal(body.data.patientName, "Nguyễn Minh An");
  assert.equal(body.data.patientPhone, "0901 000 001");
  assert.equal(body.data.specializationId, TIM_MACH);
  assert.equal(body.data.specialization, "Tim mạch");
  assert.equal(body.data.doctorId, null);
  assert.equal(body.data.doctorName, null);
  assert.equal(body.data.priority, "urgent");
  assert.equal(body.data.status, "active");
  assert.equal(body.data.pendingOffer, null);
  // createdAt là thời điểm máy chủ ghi nhận, dạng ISO 8601 UTC (BR-04, contracts/README).
  assert.match(body.data.createdAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.ok(Math.abs(Date.parse(body.data.createdAt) - before) < CREATED_AT_TOLERANCE_MS);

  const list = await listEntries();
  assert.equal(list.response.status, 200);
  assert.deepEqual(list.body.data, [body.data]);
});

test("AC-1.2 staff adds a patient with a doctor of the same specialization", async () => {
  const { response, body } = await addEntry({
    patientId: AN,
    specializationId: TIM_MACH,
    doctorId: DR_TUAN_TIM_MACH,
    priority: "high",
  });

  assert.equal(response.status, 201);
  assert.equal(body.data.doctorId, DR_TUAN_TIM_MACH);
  assert.equal(body.data.doctorName, "BS. Hoàng Anh Tuấn");
  assert.equal(body.data.priority, "high");
  assert.equal(body.data.status, "active");
});

test("AC-1.3 the one-active-entry limit applies per specialization only", async () => {
  const first = await addEntry({ patientId: AN, specializationId: TIM_MACH, priority: "normal" });
  const second = await addEntry({ patientId: AN, specializationId: DA_LIEU, priority: "normal" });

  assert.equal(first.response.status, 201);
  assert.equal(second.response.status, 201);
  const list = await listEntries();
  const anSpecializations = list.body.data
    .filter((entry) => entry.patientId === AN)
    .map((entry) => entry.specializationId)
    .sort((a, b) => a - b);
  assert.deepEqual(anSpecializations, [TIM_MACH, DA_LIEU]);
});

test("AC-1.4 a second active entry in the same specialization is rejected with or without a doctor", async () => {
  const first = await addEntry({ patientId: AN, specializationId: TIM_MACH, priority: "urgent" });
  assert.equal(first.response.status, 201);

  const attempts = [
    { patientId: AN, specializationId: TIM_MACH, priority: "normal" },
    { patientId: AN, specializationId: TIM_MACH, doctorId: DR_TUAN_TIM_MACH, priority: "high" },
  ];
  for (const attempt of attempts) {
    const { response, body } = await addEntry(attempt);
    assert.equal(response.status, 409);
    assert.equal(body.error, DUPLICATE_MESSAGE);
  }

  const list = await listEntries(`?specializationId=${TIM_MACH}`);
  assert.deepEqual(
    list.body.data.map((entry) => entry.id),
    [first.body.data.id],
  );
});

test("AC-1.4 two concurrent adds for the same patient and specialization give exactly one success", async () => {
  const add = () => addEntry({ patientId: AN, specializationId: TIM_MACH, priority: "urgent" });

  const results = await Promise.all([add(), add()]);
  const statuses = results.map((item) => item.response.status).sort();
  assert.deepEqual(statuses, [201, 409]);
  const rejected = results.find((item) => item.response.status === 409);
  assert.equal(rejected.body.error, DUPLICATE_MESSAGE);

  const all = await listAllStatuses();
  const anTimMach = all.filter((entry) => entry.patientId === AN && entry.specializationId === TIM_MACH);
  assert.equal(anTimMach.length, 1);
  assert.equal(anTimMach[0].status, "active");
});

test("AC-1.5 missing required fields are rejected with a Vietnamese message naming the field", async () => {
  const cases = [
    [{ specializationId: TIM_MACH, priority: "urgent" }, "Thiếu patientId"],
    [{ patientId: AN, priority: "urgent" }, "Thiếu specializationId"],
    [{ patientId: AN, specializationId: TIM_MACH }, "Thiếu priority"],
    [{ patientId: AN, specializationId: TIM_MACH, priority: "" }, "Thiếu priority"],
  ];
  for (const [payload, message] of cases) {
    const { response, body } = await addEntry(payload);
    assert.equal(response.status, 400, message);
    assert.equal(body.error, message);
  }

  assert.deepEqual(await listAllStatuses(), []);
});

test("AC-1.5 a priority outside urgent, high, normal is rejected and never defaulted", async () => {
  for (const priority of ["URGENT", "low", " urgent", 1]) {
    const { response, body } = await addEntry({ patientId: AN, specializationId: TIM_MACH, priority });
    assert.equal(response.status, 400, String(priority));
    assert.equal(body.error, "Mức ưu tiên không hợp lệ");
  }

  assert.deepEqual(await listAllStatuses(), []);
});

test("AC-1.6 unknown patient, specialization or doctor is rejected without technical details", async () => {
  const cases = [
    [{ patientId: MISSING_ID, specializationId: TIM_MACH, priority: "urgent" }, "Không tìm thấy bệnh nhân"],
    [{ patientId: AN, specializationId: MISSING_ID, priority: "urgent" }, "Không tìm thấy chuyên khoa"],
    [
      { patientId: AN, specializationId: TIM_MACH, doctorId: MISSING_ID, priority: "urgent" },
      "Không tìm thấy bác sĩ",
    ],
    // Mã không phải số nguyên dương viết đầy đủ được xử lý như không tìm thấy (contracts/README).
    [{ patientId: "12abc", specializationId: TIM_MACH, priority: "urgent" }, "Không tìm thấy bệnh nhân"],
    [
      { patientId: AN, specializationId: TIM_MACH, doctorId: "abc", priority: "urgent" },
      "Không tìm thấy bác sĩ",
    ],
  ];
  for (const [payload, message] of cases) {
    const { response, body } = await addEntry(payload);
    assert.equal(response.status, 404, message);
    assert.equal(body.error, message);
    assert.doesNotMatch(body.error, TECHNICAL_DETAIL_PATTERN);
  }

  assert.deepEqual(await listAllStatuses(), []);
});

test("AC-1.6 a doctor outside the chosen specialization is rejected (BR-03 c)", async () => {
  const { response, body } = await addEntry({
    patientId: AN,
    specializationId: TIM_MACH,
    doctorId: DR_MAI_DA_LIEU,
    priority: "urgent",
  });

  assert.equal(response.status, 400);
  assert.equal(body.error, "Bác sĩ không thuộc chuyên khoa đã chọn");
  assert.deepEqual(await listAllStatuses(), []);
});

test("AC-1.7 a patient can neither add to nor view the waiting list", async () => {
  const add = await addEntry(
    { patientId: AN, specializationId: TIM_MACH, priority: "urgent" },
    PATIENT_USER_ID,
  );
  assert.equal(add.response.status, 403);
  assert.equal(add.body.error, "Không đủ quyền");

  const view = await listEntries("", PATIENT_USER_ID);
  assert.equal(view.response.status, 403);
  assert.equal(view.body.error, "Không đủ quyền");

  assert.deepEqual(await listAllStatuses(), []);
});

test("contracts/README requests without X-Demo-User-Id get 401 on the waiting list", async () => {
  const { response, body } = await request("/api/waiting-list");
  assert.equal(response.status, 401);
  assert.equal(body.error, "Thiếu tài khoản demo");
});

test("API-02 lists by specialization name, then priority rank, entry time and id (BR-04)", async () => {
  const created = [];
  for (const payload of [
    { patientId: HUY, specializationId: TIM_MACH, priority: "normal" },
    { patientId: AN, specializationId: TIM_MACH, priority: "high" },
    { patientId: LINH, specializationId: TIM_MACH, doctorId: DR_HUNG_TIM_MACH, priority: "urgent" },
    { patientId: NHI, specializationId: TIM_MACH, priority: "high" },
    { patientId: NAM, specializationId: DA_LIEU, priority: "normal" },
  ]) {
    const { response, body } = await addEntry(payload);
    assert.equal(response.status, 201);
    created.push(body.data);
  }

  const { response, body } = await listEntries();
  assert.equal(response.status, 200);
  // "Da liễu" đứng trước "Tim mạch"; trong Tim mạch: urgent, high (An vào trước Nhi), normal.
  assert.deepEqual(
    body.data.map((entry) => entry.patientId),
    [NAM, LINH, AN, NHI, HUY],
  );
  assert.equal(body.data.length, created.length);
});

test("MA-04 API-02 filters by status (default active) and specializationId, and rejects an unknown status", async () => {
  await addEntry({ patientId: AN, specializationId: TIM_MACH, priority: "urgent" });
  await addEntry({ patientId: LINH, specializationId: DA_LIEU, priority: "normal" });

  const byDefault = await listEntries();
  assert.deepEqual(byDefault.body.data.map((entry) => entry.status), ["active", "active"]);

  const daLieu = await listEntries(`?specializationId=${DA_LIEU}`);
  assert.deepEqual(daLieu.body.data.map((entry) => entry.patientId), [LINH]);

  for (const status of ["fulfilled", "removed"]) {
    const closed = await listEntries(`?status=${status}`);
    assert.equal(closed.response.status, 200);
    assert.deepEqual(closed.body.data, []);
  }

  const invalid = await listEntries("?status=pending");
  assert.equal(invalid.response.status, 400);
  assert.equal(invalid.body.error, "Trạng thái mục chờ không hợp lệ");
});

test("D3-06 BR-13 adding an entry does not touch slots or appointments", async () => {
  const slotsBefore = await request("/api/slots", { headers: headers(STAFF_USER_ID) });
  const appointmentsBefore = await request("/api/appointments", { headers: headers(STAFF_USER_ID) });

  const { response } = await addEntry({ patientId: HUY, specializationId: TIM_MACH, priority: "urgent" });
  assert.equal(response.status, 201);

  const slotsAfter = await request("/api/slots", { headers: headers(STAFF_USER_ID) });
  const appointmentsAfter = await request("/api/appointments", { headers: headers(STAFF_USER_ID) });
  assert.deepEqual(slotsAfter.body.data, slotsBefore.body.data);
  assert.deepEqual(appointmentsAfter.body.data, appointmentsBefore.body.data);
});

// ---------- Bổ sung sau code review (review-report.md RV-01 đến RV-04) ----------
// Khai báo đặt tại đây để số dòng của 14 test phía trên giữ nguyên (coding-log.md, unit-test-report.md).

const userRepository = require("../src/repositories/userRepository");
const waitingListRepository = require("../src/repositories/waitingListRepository");

// Lớn hơn giới hạn kiểu integer của PostgreSQL (2147483647): không thể là mã của dòng nào.
const OUT_OF_RANGE_ID = 2147483648;
const SERVER_ERROR_MESSAGE = "Lỗi máy chủ";

test("FR-025 unexpected errors on the waiting list return 500 Lỗi máy chủ without technical details", async (t) => {
  // Giả lập sự cố CSDL ở hai vị trí: trong route (repository) và trong demoAuth trước khi vào route.
  const logged = t.mock.method(console, "error", () => {});
  const databaseError = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:55432"), {
    code: "ECONNREFUSED",
  });
  const failWithDatabaseError = async () => {
    throw databaseError;
  };

  t.mock.method(waitingListRepository, "list", failWithDatabaseError);
  const inRoute = await listEntries();
  t.mock.method(userRepository, "findPublicById", failWithDatabaseError);
  const inAuthGet = await listEntries();
  const inAuthPost = await addEntry({ patientId: AN, specializationId: TIM_MACH, priority: "urgent" });

  for (const { response, body } of [inRoute, inAuthGet, inAuthPost]) {
    assert.equal(response.status, 500);
    assert.deepEqual(body, { error: SERVER_ERROR_MESSAGE });
  }
  // Lỗi gốc vẫn được ghi log ở máy chủ (research R-09, coding-log A-09).
  assert.equal(logged.mock.callCount(), 3);
  assert.ok(logged.mock.calls.every((call) => call.arguments[0].cause === databaseError));
});

test("D3-08 A-03 digit-string ids are accepted and an empty or null doctorId means no doctor", async () => {
  const withDoctor = await addEntry({
    patientId: String(AN),
    specializationId: String(TIM_MACH),
    doctorId: String(DR_TUAN_TIM_MACH),
    priority: "high",
  });
  assert.equal(withDoctor.response.status, 201);
  assert.equal(withDoctor.body.data.patientId, AN);
  assert.equal(withDoctor.body.data.specializationId, TIM_MACH);
  assert.equal(withDoctor.body.data.doctorId, DR_TUAN_TIM_MACH);

  // contracts/waiting-list.md: doctorId là "số nguyên hoặc null"; D3-08: rỗng hoặc null là không chỉ định.
  for (const [patientId, doctorId] of [
    [LINH, null],
    [HUY, ""],
  ]) {
    const { response, body } = await addEntry({ patientId, specializationId: TIM_MACH, doctorId, priority: "normal" });
    assert.equal(response.status, 201, JSON.stringify(doctorId));
    assert.equal(body.data.doctorId, null);
    assert.equal(body.data.doctorName, null);
  }
});

test("D3-08 D3-09 an id beyond the integer range is treated as not found, never as a server error", async () => {
  const cases = [
    [{ patientId: OUT_OF_RANGE_ID, specializationId: TIM_MACH, priority: "urgent" }, "Không tìm thấy bệnh nhân"],
    [{ patientId: AN, specializationId: OUT_OF_RANGE_ID, priority: "urgent" }, "Không tìm thấy chuyên khoa"],
    [
      { patientId: AN, specializationId: TIM_MACH, doctorId: OUT_OF_RANGE_ID, priority: "urgent" },
      "Không tìm thấy bác sĩ",
    ],
  ];
  for (const [payload, message] of cases) {
    const { response, body } = await addEntry(payload);
    assert.equal(response.status, 404, message);
    assert.equal(body.error, message);
  }
  assert.deepEqual(await listAllStatuses(), []);

  const list = await listEntries(`?specializationId=${OUT_OF_RANGE_ID}`);
  assert.equal(list.response.status, 200);
  assert.deepEqual(list.body.data, []);
});

// ---------- Bổ sung sau xác nhận D3-22 (human-decisions.md): thứ tự tên chuyên khoa theo tiếng Việt ----------

test("D3-22 BR-04 API-02 orders specialization names by Vietnamese collation (Đ after D, before T)", async () => {
  // Hai chuyên khoa ngoài dữ liệu mẫu; migrateAndSeed({ reset: true }) ở beforeEach dọn lại sau test.
  const inserted = await pool.query(
    "insert into specializations (name) values ($1), ($2) returning id, name",
    ["Đa khoa", "Dinh dưỡng"],
  );
  const idByName = Object.fromEntries(inserted.rows.map((row) => [row.name, row.id]));

  for (const [patientId, specializationId] of [
    [AN, TIM_MACH],
    [LINH, idByName["Đa khoa"]],
    [HUY, idByName["Dinh dưỡng"]],
    [NHI, DA_LIEU],
  ]) {
    const { response } = await addEntry({ patientId, specializationId, priority: "normal" });
    assert.equal(response.status, 201);
  }

  const { response, body } = await listEntries();
  assert.equal(response.status, 200);
  // Bảng chữ cái tiếng Việt: D < Đ < T. Thứ tự theo mã byte sẽ đặt "Đa khoa" sau "Tim mạch".
  assert.deepEqual(
    body.data.map((entry) => entry.specialization),
    ["Da liễu", "Dinh dưỡng", "Đa khoa", "Tim mạch"],
  );
});
