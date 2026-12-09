// Kiểm thử tích hợp QA (WB-3 Activity 2, Bước 2) cho CT-01 "Thêm và xem danh sách chờ": API-01, API-02 với
// PostgreSQL thật, chạy trong tiến trình như tests/waitlist.test.js (migrateAndSeed({ reset: true }) trước mỗi test).
// Mỗi test bắt đầu bằng mã kịch bản TS-xx của bai-nop/day3/activity2-qa/test-execution-report.md và ghi BR, AC hoặc
// quyết định liên quan. Các test không lặp lại I-01 đến I-18 mà phủ khoảng trống Development Package để lại cho QA.
// Tiền điều kiện dữ liệu (TS-09 đến TS-12) được tạo bằng SQL vì CT-01 chưa có đường chuyển trạng thái (D3-04).
const test = require("node:test");
const assert = require("node:assert/strict");
const { app, migrateAndSeed, pool } = require("../server");
const { createClient } = require("./qa/waitlist-http-client");
const {
  USERS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  MISSING_ID,
  OUT_OF_RANGE_ID,
  BELOW_INT_RANGE_ID,
  MESSAGES,
  DEMO_AUTH_MESSAGES,
  ENTRY_FIELDS,
  TECHNICAL_DETAIL_PATTERN,
  ISO_UTC_PATTERN,
} = require("./qa/waitlist-qa-data");

const { AN, LINH, HUY, NHI, NAM } = PATIENTS;
const { TIM_MACH, DA_LIEU } = SPECIALIZATIONS;
const CREATED_AT_TOLERANCE_MS = 60000;
const CONCURRENT_DUPLICATE_REQUESTS = 10;
const CHECK_VIOLATION = "23514";
const FOREIGN_KEY_VIOLATION = "23503";
const CLOSED_AT_CHECK = "waiting_list_entries_closed_at_check";

let server;
let client;

test.before(async () => {
  await migrateAndSeed({ reset: true });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  client = createClient(`http://127.0.0.1:${server.address().port}`);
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

// ---------- Tiện ích chỉ dùng trong file này ----------

function add(patientId, specializationId, priority, extra = {}) {
  return client.addEntry({ patientId, specializationId, priority, ...extra });
}

async function addOk(patientId, specializationId, priority, extra = {}) {
  const result = await add(patientId, specializationId, priority, extra);
  assert.equal(result.status, 201, result.text);
  return result.body.data;
}

function countRows(patientId, specializationId) {
  return pool
    .query(
      `select count(*)::int as count from waiting_list_entries
       where patient_id = $1 and specialization_id = $2`,
      [patientId, specializationId],
    )
    .then((result) => result.rows[0].count);
}

function closeEntry(entryId, status) {
  return pool.query(
    "update waiting_list_entries set status = $2, closed_at = now() where id = $1",
    [entryId, status],
  );
}

function insertClosedEntry(patientId, specializationId, priority, status) {
  return pool
    .query(
      `insert into waiting_list_entries (patient_id, specialization_id, priority, status, closed_at)
       values ($1, $2, $3, $4, now()) returning id`,
      [patientId, specializationId, priority, status],
    )
    .then((result) => result.rows[0].id);
}

function patientIdsOf(result) {
  return result.body.data.map((entry) => entry.patientId);
}

// Lỗi nghiệp vụ: đúng mã HTTP và đúng nguyên văn thông báo tiếng Việt của hợp đồng.
function assertError(result, status, message) {
  assert.equal(result.status, status, `${message}: ${result.text}`);
  assert.equal(result.body.error, message);
}

// ---------- TS-01 đến TS-13 ----------

test("TS-01 BR-14 D-36 contract: API-01 and API-02 return exactly the fields of the entry object", async () => {
  const withDoctor = await addOk(AN, TIM_MACH, "high", { doctorId: DOCTORS.TUAN_TIM_MACH });
  const withoutDoctor = await addOk(LINH, DA_LIEU, "normal");

  const list = await client.listEntries();
  assert.equal(list.status, 200);
  for (const entry of [withDoctor, withoutDoctor, ...list.body.data]) {
    // Không trả closed_at hay dữ liệu bệnh nhân khác ngoài tên và số điện thoại (D-36).
    assert.deepEqual(Object.keys(entry).sort(), ENTRY_FIELDS);
    assert.ok(Number.isInteger(entry.id) && Number.isInteger(entry.patientId));
    assert.ok(Number.isInteger(entry.specializationId));
    assert.match(entry.createdAt, ISO_UTC_PATTERN);
    assert.equal(entry.pendingOffer, null);
  }
  assert.equal(withoutDoctor.doctorId, null);
  assert.equal(withoutDoctor.doctorName, null);
});

test("TS-02 FR-001 BR-04 HT-GAP-07 client-supplied id, status, createdAt and pendingOffer are ignored", async () => {
  const first = await addOk(AN, TIM_MACH, "normal");
  const before = Date.now();
  const forged = await addOk(LINH, TIM_MACH, "normal", {
    id: first.id,
    status: "removed",
    createdAt: "2000-01-01T00:00:00.000Z",
    closedAt: "2000-01-02T00:00:00.000Z",
    patientName: "Tên giả",
    pendingOffer: { id: 1, slotId: 1 },
  });

  assert.notEqual(forged.id, first.id);
  assert.equal(forged.status, "active");
  assert.equal(forged.patientName, "Trần Hà Linh");
  assert.equal(forged.pendingOffer, null);
  assert.ok(Math.abs(Date.parse(forged.createdAt) - before) < CREATED_AT_TOLERANCE_MS, forged.createdAt);
  // Cùng mức ưu tiên: Linh vào sau nên đứng sau An, không chen hàng bằng createdAt tự khai (BR-04).
  assert.deepEqual(patientIdsOf(await client.listEntries()), [AN, LINH]);
});

test("TS-03 D3-14 KI-09 with several errors only the first one in the agreed order is returned", async () => {
  const cases = [
    [{ specializationId: TIM_MACH, priority: "low" }, 400, MESSAGES.MISSING_PATIENT],
    [{ patientId: AN, priority: "low" }, 400, MESSAGES.MISSING_SPECIALIZATION],
    [{ patientId: "abc", specializationId: MISSING_ID, priority: "low" }, 400, MESSAGES.INVALID_PRIORITY],
    [
      { patientId: MISSING_ID, specializationId: MISSING_ID, doctorId: MISSING_ID, priority: "urgent" },
      404,
      MESSAGES.PATIENT_NOT_FOUND,
    ],
    [
      { patientId: AN, specializationId: MISSING_ID, doctorId: DOCTORS.MAI_DA_LIEU, priority: "urgent" },
      404,
      MESSAGES.SPECIALIZATION_NOT_FOUND,
    ],
  ];
  for (const [payload, status, message] of cases) {
    assertError(await client.addEntry(payload), status, message);
  }
  assert.deepEqual(await client.listAllStatuses(), []);

  // Khi đã có mục active, lỗi dữ liệu vẫn được báo trước lỗi trùng 409 (D3-14, D3-15).
  const existing = await addOk(AN, TIM_MACH, "urgent");
  const afterExisting = [
    [{ patientId: AN, specializationId: TIM_MACH, priority: "low" }, 400, MESSAGES.INVALID_PRIORITY],
    [
      { patientId: AN, specializationId: TIM_MACH, doctorId: MISSING_ID, priority: "high" },
      404,
      MESSAGES.DOCTOR_NOT_FOUND,
    ],
    [
      { patientId: AN, specializationId: TIM_MACH, doctorId: DOCTORS.MAI_DA_LIEU, priority: "high" },
      400,
      MESSAGES.DOCTOR_NOT_IN_SPECIALIZATION,
    ],
  ];
  for (const [payload, status, message] of afterExisting) {
    assertError(await client.addEntry(payload), status, message);
  }
  assert.deepEqual(
    (await client.listAllStatuses()).map((entry) => entry.id),
    [existing.id],
  );
});

test("TS-04 contracts/README HT-BR-02 API-01 and API-02 reject a missing, unreadable or unknown demo user with 401", async () => {
  const payload = JSON.stringify({ patientId: AN, specializationId: TIM_MACH, priority: "urgent" });
  const cases = [
    [undefined, MESSAGES.DEMO_USER_MISSING],
    ["abc", MESSAGES.DEMO_USER_INVALID],
    ["0", MESSAGES.DEMO_USER_INVALID],
    [String(MISSING_ID), MESSAGES.DEMO_USER_UNKNOWN],
  ];
  for (const [userId, message] of cases) {
    const post = await client.send("/api/waiting-list", {
      method: "POST",
      userId,
      headers: { "Content-Type": "application/json" },
      body: payload,
    });
    assertError(post, 401, message);
    assertError(await client.send("/api/waiting-list", { userId }), 401, message);
  }
  assert.deepEqual(await client.listAllStatuses(), []);
});

test("TS-05 contracts/README FR-025 a demo user id beyond the integer range gets 401, not a server error", async (t) => {
  // Chặn log của bộ xử lý lỗi chung để giữ đầu ra test gọn; mã lỗi gốc được đưa vào thông báo khi test hỏng.
  const logged = t.mock.method(console, "error", () => {});
  const results = [];
  // Cả hai phía của giới hạn integer (cận dưới bổ sung khi sửa DF-01, D3-27).
  for (const userId of [OUT_OF_RANGE_ID, BELOW_INT_RANGE_ID]) {
    results.push(await client.send("/api/waiting-list", { userId }));
    results.push(
      await client.send("/api/waiting-list", {
        method: "POST",
        userId,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: AN, specializationId: TIM_MACH, priority: "urgent" }),
      }),
    );
  }
  const loggedCauses = logged.mock.calls.map((call) => (call.arguments[0].cause || {}).code);

  for (const result of results) {
    assert.doesNotMatch(result.body.error, TECHNICAL_DETAIL_PATTERN);
    assert.equal(
      result.status,
      401,
      `Mong đợi 401 (header sai), nhận ${result.status} ${result.text}; mã lỗi gốc đã ghi log: ${loggedCauses}`,
    );
    assert.ok(DEMO_AUTH_MESSAGES.includes(result.body.error), result.body.error);
  }
  assert.deepEqual(await client.listAllStatuses(), []);
});

test("TS-06 FR-022 BR-02 BR-14 every staff account works on one shared waiting list", async () => {
  const byKhanh = await client.addEntry(
    { patientId: AN, specializationId: TIM_MACH, priority: "urgent" },
    USERS.KHANH_STAFF,
  );
  assert.equal(byKhanh.status, 201);

  const seenByLan = await client.listEntries("", USERS.LAN_STAFF);
  assert.deepEqual(seenByLan.body.data, [byKhanh.body.data]);

  const duplicateByMai = await client.addEntry(
    { patientId: AN, specializationId: TIM_MACH, priority: "high" },
    USERS.MAI_STAFF,
  );
  assertError(duplicateByMai, 409, MESSAGES.DUPLICATE);

  const byLan = await client.addEntry(
    { patientId: LINH, specializationId: DA_LIEU, priority: "normal" },
    USERS.LAN_STAFF,
  );
  assert.equal(byLan.status, 201);
  const daLieuForKhanh = await client.listEntries(`?specializationId=${DA_LIEU}`, USERS.KHANH_STAFF);
  assert.deepEqual(patientIdsOf(daLieuForKhanh), [LINH]);
});

test("TS-07 AC-1.4 FR-002 NFR-04 ten concurrent adds for one patient and specialization store exactly one entry", async () => {
  const priorities = ["urgent", "high", "normal"];
  const requests = Array.from({ length: CONCURRENT_DUPLICATE_REQUESTS }, (_, index) =>
    add(AN, TIM_MACH, priorities[index % priorities.length], {
      doctorId: index % 2 === 0 ? DOCTORS.TUAN_TIM_MACH : null,
    }),
  );

  const results = await Promise.all(requests);
  const created = results.filter((result) => result.status === 201);
  const rejected = results.filter((result) => result.status === 409);
  assert.equal(created.length, 1, results.map((result) => result.status).join(","));
  assert.equal(rejected.length, CONCURRENT_DUPLICATE_REQUESTS - 1);
  assert.ok(rejected.every((result) => result.body.error === MESSAGES.DUPLICATE));
  assert.equal(await countRows(AN, TIM_MACH), 1);
});

test("TS-08 AC-1.3 BR-02 concurrent adds for different specializations or different patients all succeed", async () => {
  const pairs = [
    ...Object.values(SPECIALIZATIONS).map((specializationId) => [AN, specializationId]),
    ...[LINH, HUY, NHI, NAM].map((patientId) => [patientId, TIM_MACH]),
  ];

  const results = await Promise.all(pairs.map(([patientId, specializationId]) => add(patientId, specializationId, "normal")));
  assert.deepEqual(
    results.map((result) => result.status),
    pairs.map(() => 201),
  );
  const listed = (await client.listEntries()).body.data.map((entry) => `${entry.patientId}-${entry.specializationId}`);
  assert.deepEqual(listed.slice().sort(), pairs.map(([p, s]) => `${p}-${s}`).sort());
});

test("TS-09 BR-02 AC-6.1 FR-030 an entry closed as removed or fulfilled no longer blocks a new active entry", async () => {
  for (const [patientId, specializationId, closedStatus] of [
    [AN, TIM_MACH, "removed"],
    [LINH, DA_LIEU, "fulfilled"],
  ]) {
    const old = await addOk(patientId, specializationId, "normal");
    await closeEntry(old.id, closedStatus);

    const readded = await addOk(patientId, specializationId, "urgent");
    assert.notEqual(readded.id, old.id);
    assert.equal(readded.status, "active");
    // Thời điểm vào được tính lại khi thêm lại (spec.md Edge Cases, D-30).
    assert.ok(Date.parse(readded.createdAt) >= Date.parse(old.createdAt));
    assertError(await add(patientId, specializationId, "high"), 409, MESSAGES.DUPLICATE);

    const closed = await client.listEntries(`?status=${closedStatus}`);
    assert.deepEqual(
      closed.body.data.map((entry) => [entry.id, entry.status]),
      [[old.id, closedStatus]],
    );
    assert.equal(await countRows(patientId, specializationId), 2);
  }
});

test("TS-10 FR-022 D3-13 KI-07 status filters return real removed and fulfilled entries in BR-04 order", async () => {
  // Thêm theo thứ tự thời gian: An normal, Linh urgent (Tim mạch), Huy high (Da liễu) đều removed; Nhi fulfilled.
  await insertClosedEntry(AN, TIM_MACH, "normal", "removed");
  await insertClosedEntry(LINH, TIM_MACH, "urgent", "removed");
  await insertClosedEntry(HUY, DA_LIEU, "high", "removed");
  await insertClosedEntry(NHI, TIM_MACH, "high", "fulfilled");
  await addOk(NAM, TIM_MACH, "normal");

  const removed = await client.listEntries("?status=removed");
  assert.deepEqual(patientIdsOf(removed), [HUY, LINH, AN]);
  assert.ok(removed.body.data.every((entry) => entry.status === "removed" && entry.pendingOffer === null));
  assert.deepEqual(patientIdsOf(await client.listEntries(`?status=removed&specializationId=${TIM_MACH}`)), [LINH, AN]);
  assert.deepEqual(patientIdsOf(await client.listEntries("?status=fulfilled")), [NHI]);
  assert.deepEqual(patientIdsOf(await client.listEntries(`?status=fulfilled&specializationId=${DA_LIEU}`)), []);
  assert.deepEqual(patientIdsOf(await client.listEntries()), [NAM]);
  assert.deepEqual(patientIdsOf(await client.listEntries("?status=")), [NAM]);
});

test("TS-11 BR-04 D-03 entries with the same entry time are ordered by id", async () => {
  const earliestNormal = await addOk(NAM, TIM_MACH, "normal");
  // Một câu lệnh nhiều dòng: now() giống nhau nên ba mục có cùng createdAt; thứ tự VALUES khác thứ tự mã bệnh nhân.
  const inserted = await pool.query(
    `insert into waiting_list_entries (patient_id, specialization_id, priority)
     values ($1, $4, 'high'), ($2, $4, 'high'), ($3, $4, 'high')
     returning id, patient_id as "patientId", created_at as "createdAt"`,
    [NHI, AN, LINH, TIM_MACH],
  );
  const sameTime = inserted.rows;
  assert.equal(new Set(sameTime.map((row) => row.createdAt.toISOString())).size, 1);
  const latestUrgent = await addOk(HUY, TIM_MACH, "urgent");

  const byId = sameTime.slice().sort((a, b) => a.id - b.id).map((row) => row.patientId);
  assert.deepEqual(patientIdsOf(await client.listEntries()), [
    latestUrgent.patientId,
    ...byId,
    earliestNormal.patientId,
  ]);
});

test("TS-12 ENT-01 data-model CHECK and foreign keys reject inconsistent rows at the database level", async () => {
  const insert = (values) =>
    pool.query(
      `insert into waiting_list_entries (patient_id, specialization_id, doctor_id, priority, status, closed_at)
       values ($1, $2, $3, $4, $5, $6)`,
      values,
    );
  const now = new Date();
  const closedAtCheck = { code: CHECK_VIOLATION, constraint: CLOSED_AT_CHECK };

  await assert.rejects(insert([AN, TIM_MACH, null, "normal", "removed", null]), closedAtCheck);
  await assert.rejects(insert([AN, TIM_MACH, null, "normal", "active", now]), closedAtCheck);
  await assert.rejects(insert([AN, TIM_MACH, null, "low", "active", null]), { code: CHECK_VIOLATION });
  await assert.rejects(insert([AN, TIM_MACH, null, "normal", "pending", now]), { code: CHECK_VIOLATION });
  await assert.rejects(insert([MISSING_ID, TIM_MACH, null, "normal", "active", null]), { code: FOREIGN_KEY_VIOLATION });
  await assert.rejects(insert([AN, MISSING_ID, null, "normal", "active", null]), { code: FOREIGN_KEY_VIOLATION });
  await assert.rejects(insert([AN, TIM_MACH, MISSING_ID, "normal", "active", null]), { code: FOREIGN_KEY_VIOLATION });

  const entry = await addOk(AN, TIM_MACH, "normal");
  await assert.rejects(
    pool.query("update waiting_list_entries set status = 'removed' where id = $1", [entry.id]),
    closedAtCheck,
  );
  assert.deepEqual(
    (await client.listAllStatuses()).map((row) => [row.id, row.status]),
    [[entry.id, "active"]],
  );
});

test("TS-13 constitution seed rule restarting (migrate and seed without reset) keeps entries and the one-active rule", async () => {
  await addOk(AN, TIM_MACH, "urgent", { doctorId: DOCTORS.HUNG_TIM_MACH });
  await addOk(LINH, DA_LIEU, "high");
  const snapshot = (await client.listEntries()).body.data;

  // Giống server.js start(): migrate() rồi seed() không reset; chạy hai lần để kiểm tính chạy lại được.
  await migrateAndSeed();
  await migrateAndSeed();

  assert.deepEqual((await client.listEntries()).body.data, snapshot);
  assertError(await add(AN, TIM_MACH, "normal"), 409, MESSAGES.DUPLICATE);
  const next = await addOk(HUY, TIM_MACH, "normal");
  assert.ok(snapshot.every((entry) => entry.id < next.id));
});
