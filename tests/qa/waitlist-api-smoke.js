// Kiểm thử API black-box (WB-3 Activity 2, Bước 2) cho CT-01 "Thêm và xem danh sách chờ" (API-01, API-02).
// Chạy các ví dụ curl của api-specification.md mục 8, kịch bản K-1 của quickstart.md và các kịch bản QA bổ sung qua
// HTTP trên một tiến trình máy chủ thật. Không nạp mã ứng dụng, không truy cập CSDL. Không thuộc `npm test`
// (tests/run-serial.js chỉ chạy các file tests/*.test.js ở thư mục tests).
//
// Tiền điều kiện: máy chủ chạy trên một CSDL MỚI (chưa có mục chờ); script không tự xóa dữ liệu.
// Cách chạy:
//   BASE_URL=http://localhost:4320 SMOKE_SNAPSHOT=<file.json> node tests/qa/waitlist-api-smoke.js
//   Sau khi khởi động lại máy chủ trên cùng CSDL:
//   SMOKE_PHASE=after-restart BASE_URL=http://localhost:4320 SMOKE_SNAPSHOT=<file.json> node tests/qa/waitlist-api-smoke.js
// Đầu ra: một dòng PASS hoặc FAIL cho mỗi kịch bản TS-xx và dòng tổng kết. Mã thoát: 0 khi mọi kịch bản đạt,
// 1 khi có kịch bản hỏng, 2 khi thiếu cấu hình hoặc tiền điều kiện không thỏa.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { createClient, WAITING_LIST_PATH, JSON_HEADERS } = require("./waitlist-http-client");
const {
  USERS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  OUT_OF_RANGE_ID,
  MESSAGES,
  DEMO_AUTH_MESSAGES,
  ENTRY_FIELDS,
  TECHNICAL_DETAIL_PATTERN,
  ISO_UTC_PATTERN,
} = require("./waitlist-qa-data");

const EXIT_FAILED = 1;
const EXIT_CONFIG = 2;
const PHASE_MAIN = "main";
const PHASE_AFTER_RESTART = "after-restart";
const MAX_REASON_LENGTH = 300;
// Giới hạn mặc định của express.json() là 100 kB (api-specification.md E-14); gửi dư 10 kB.
const BODY_LIMIT_BYTES = 100 * 1024;
const OVERSIZE_EXTRA_BYTES = 10 * 1024;
const JSON_CONTENT_TYPE_PATTERN = /^application\/json/;

// Ví dụ curl 1 của api-specification.md mục 8: Mai thêm An vào Tim mạch, bác sĩ Tuấn, mức high.
const FIRST_ENTRY = Object.freeze({
  patientId: PATIENTS.AN,
  specializationId: SPECIALIZATIONS.TIM_MACH,
  doctorId: DOCTORS.TUAN_TIM_MACH,
  priority: "high",
});

class PreconditionError extends Error {}

function assertError(result, status, message) {
  assert.equal(result.status, status, `mong đợi ${status} "${message}", nhận ${result.status} ${result.text}`);
  assert.equal(result.body.error, message);
}

function postRaw(client, { headers = {}, body }) {
  return client.send(WAITING_LIST_PATH, { method: "POST", userId: USERS.MAI_STAFF, headers, body });
}

async function assertEntryCount(client, expected) {
  assert.equal((await client.listAllStatuses()).length, expected, "số mục chờ thay đổi ngoài dự kiến");
}

// ---------- Kịch bản pha chính (CSDL mới) ----------

const MAIN_SCENARIOS = [
  {
    id: "TS-14",
    title: "Môi trường: máy chủ trên CSDL mới, /health đạt, API-02 trả [] (KI-11, collation vi-x-icu)",
    isPrecondition: true,
    async run(client) {
      const health = await client.send("/health");
      assert.equal(health.status, 200, health.text);
      assert.equal(health.body.ok, true);
      const list = await client.listEntries();
      assert.equal(list.status, 200, list.text);
      const all = await client.listAllStatuses();
      if (all.length !== 0) {
        throw new PreconditionError(`CSDL không mới: đã có ${all.length} mục chờ`);
      }
    },
  },
  {
    id: "TS-15",
    title: "API-01 curl 1 (AC-1.2): Mai thêm An, Tim mạch, bác sĩ Tuấn, high -> 201 đúng đối tượng Mục chờ",
    async run(client) {
      const result = await client.addEntry(FIRST_ENTRY);
      assert.equal(result.status, 201, result.text);
      assert.match(result.contentType, JSON_CONTENT_TYPE_PATTERN);
      const entry = result.body.data;
      assert.deepEqual(Object.keys(entry).sort(), ENTRY_FIELDS);
      assert.deepEqual(
        {
          patientId: entry.patientId,
          patientName: entry.patientName,
          patientPhone: entry.patientPhone,
          specializationId: entry.specializationId,
          specialization: entry.specialization,
          doctorId: entry.doctorId,
          doctorName: entry.doctorName,
          priority: entry.priority,
          status: entry.status,
          pendingOffer: entry.pendingOffer,
        },
        {
          patientId: PATIENTS.AN,
          patientName: "Nguyễn Minh An",
          patientPhone: "0901 000 001",
          specializationId: SPECIALIZATIONS.TIM_MACH,
          specialization: "Tim mạch",
          doctorId: DOCTORS.TUAN_TIM_MACH,
          doctorName: "BS. Hoàng Anh Tuấn",
          priority: "high",
          status: "active",
          pendingOffer: null,
        },
      );
      assert.match(entry.createdAt, ISO_UTC_PATTERN);
    },
  },
  {
    id: "TS-16",
    title: "API-01 curl 2 (AC-1.4): gửi lại đúng yêu cầu -> 409",
    async run(client) {
      assertError(await client.addEntry(FIRST_ENTRY), 409, MESSAGES.DUPLICATE);
      await assertEntryCount(client, 1);
    },
  },
  {
    id: "TS-17",
    title: "API-01 curl 3 (AC-1.6, BR-03 c): bác sĩ Mai (Da liễu) cho Tim mạch -> 400",
    async run(client) {
      const payload = { patientId: PATIENTS.LINH, specializationId: SPECIALIZATIONS.TIM_MACH, doctorId: DOCTORS.MAI_DA_LIEU, priority: "urgent" };
      assertError(await client.addEntry(payload), 400, MESSAGES.DOCTOR_NOT_IN_SPECIALIZATION);
    },
  },
  {
    id: "TS-18",
    title: "API-01 curl 4 (AC-1.6, D3-08): patientId \"12abc\" -> 404",
    async run(client) {
      const payload = { patientId: "12abc", specializationId: SPECIALIZATIONS.TIM_MACH, priority: "urgent" };
      assertError(await client.addEntry(payload), 404, MESSAGES.PATIENT_NOT_FOUND);
    },
  },
  {
    id: "TS-19",
    title: "API-01, API-02 curl 5 (AC-1.7, BR-14): bệnh nhân An và Linh -> 403",
    async run(client) {
      const payload = { patientId: PATIENTS.AN, specializationId: SPECIALIZATIONS.DA_LIEU, priority: "normal" };
      for (const userId of [USERS.AN_PATIENT, USERS.LINH_PATIENT]) {
        assertError(await client.addEntry(payload, userId), 403, MESSAGES.FORBIDDEN);
        assertError(await client.listEntries("", userId), 403, MESSAGES.FORBIDDEN);
      }
      await assertEntryCount(client, 1);
    },
  },
  {
    id: "TS-20",
    title: "API-02 curl 6, 7 (AC-1.1, FR-022, BR-04, KI-01): Mai xem mọi chuyên khoa, Khánh lọc Tim mạch",
    async run(client) {
      const nam = await client.addEntry({ patientId: PATIENTS.NAM, specializationId: SPECIALIZATIONS.DA_LIEU, priority: "normal" });
      assert.equal(nam.status, 201, nam.text);
      const all = await client.listEntries();
      assert.equal(all.status, 200, all.text);
      assert.deepEqual(
        all.body.data.map((entry) => [entry.specialization, entry.patientId]),
        [["Da liễu", PATIENTS.NAM], ["Tim mạch", PATIENTS.AN]],
      );
      assert.ok(all.body.data.every((entry) => entry.status === "active" && entry.pendingOffer === null));
      const timMach = await client.listEntries(`?status=active&specializationId=${SPECIALIZATIONS.TIM_MACH}`, USERS.KHANH_STAFF);
      assert.deepEqual(timMach.body.data.map((entry) => entry.patientId), [PATIENTS.AN]);
    },
  },
  {
    id: "TS-21",
    title: "API-02 curl 8 (D3-10): status=pending -> 400",
    async run(client) {
      assertError(await client.listEntries("?status=pending"), 400, MESSAGES.INVALID_STATUS);
    },
  },
  {
    id: "TS-22",
    title: "API-02 curl 9 (D3-09, KI-03): specializationId không hợp lệ -> 200 []",
    async run(client) {
      for (const value of ["abc", "2abc", "0", "-1", OUT_OF_RANGE_ID, "1.0", " 1"]) {
        const result = await client.listEntries(`?specializationId=${encodeURIComponent(value)}`);
        assert.equal(result.status, 200, `${value}: ${result.text}`);
        assert.deepEqual(result.body.data, [], value);
      }
    },
  },
  {
    id: "TS-23",
    title: "API-01, API-02 curl 10 (contracts/README): không có X-Demo-User-Id -> 401",
    async run(client) {
      assertError(await client.send(WAITING_LIST_PATH), 401, MESSAGES.DEMO_USER_MISSING);
      const post = await client.send(WAITING_LIST_PATH, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(FIRST_ENTRY),
      });
      assertError(post, 401, MESSAGES.DEMO_USER_MISSING);
    },
  },
  {
    id: "TS-24",
    title: "quickstart K-1 (AC-1.5): priority \"rat-gap\" -> 400, không đổi âm thầm",
    async run(client) {
      const payload = { patientId: PATIENTS.HUY, specializationId: SPECIALIZATIONS.TIM_MACH, priority: "rat-gap" };
      assertError(await client.addEntry(payload), 400, MESSAGES.INVALID_PRIORITY);
      await assertEntryCount(client, 2);
    },
  },
  {
    id: "TS-25",
    title: "API-01 body không khai báo JSON (api-specification.md mục 1): không Content-Type, text/plain -> 400",
    async run(client) {
      const json = JSON.stringify({ patientId: PATIENTS.HUY, specializationId: SPECIALIZATIONS.TIM_MACH, priority: "urgent" });
      // Body dạng Buffer để fetch không tự thêm Content-Type.
      assertError(await postRaw(client, { body: Buffer.from(json) }), 400, MESSAGES.MISSING_PATIENT);
      assertError(await postRaw(client, { headers: { "Content-Type": "text/plain" }, body: json }), 400, MESSAGES.MISSING_PATIENT);
      await assertEntryCount(client, 2);
    },
  },
  {
    id: "TS-26",
    title: "KI-04, D3-17, D3-24 (E-13, E-14): lỗi của express.json() -> 400, 413, 415, không lộ chi tiết CSDL",
    async run(client, info) {
      const valid = { patientId: PATIENTS.HUY, specializationId: SPECIALIZATIONS.TIM_MACH, priority: "urgent" };
      const oversize = JSON.stringify({ ...valid, padding: "x".repeat(BODY_LIMIT_BYTES + OVERSIZE_EXTRA_BYTES) });
      const validJson = JSON.stringify(valid);
      const cases = [
        ["JSON sai cú pháp", 400, { headers: JSON_HEADERS, body: "{bad" }],
        ["JSON null ở gốc", 400, { headers: JSON_HEADERS, body: "null" }],
        ["body lớn hơn 100 kB", 413, { headers: JSON_HEADERS, body: oversize }],
        ["charset iso-8859-1", 415, { headers: { "Content-Type": "application/json; charset=iso-8859-1" }, body: validJson }],
        // body UTF-8 nhưng khai báo utf-16: express.json() chấp nhận charset rồi giải mã sai.
        ["charset utf-16 khai báo sai", 400, { headers: { "Content-Type": "application/json; charset=utf-16" }, body: validJson }],
        ["Content-Encoding br", 415, { headers: { ...JSON_HEADERS, "Content-Encoding": "br" }, body: validJson }],
      ];
      for (const [label, status, request] of cases) {
        const result = await postRaw(client, request);
        assert.equal(result.status, status, `${label}: ${result.text}`);
        assert.match(result.contentType, JSON_CONTENT_TYPE_PATTERN);
        assert.equal(typeof result.body.error, "string");
        assert.doesNotMatch(result.body.error, TECHNICAL_DETAIL_PATTERN);
        info(`${label}: ${result.status} ${result.text}`);
      }
      await assertEntryCount(client, 2);
    },
  },
  {
    id: "TS-27",
    title: "Ranh giới phạm vi (D3-04, D-30, KI-05, KI-10): API-03 và endpoint sửa, xem một mục không tồn tại -> 404",
    async run(client) {
      const before = await client.listAllStatuses();
      const entryPath = `${WAITING_LIST_PATH}/${before[0].id}`;
      const requests = [
        ["POST", `${entryPath}/remove`],
        ["PUT", entryPath],
        ["PATCH", entryPath],
        ["DELETE", entryPath],
        ["GET", entryPath],
      ];
      for (const [method, path] of requests) {
        const body = method === "GET" || method === "DELETE" ? undefined : JSON.stringify({ priority: "urgent" });
        const result = await client.send(path, { method, userId: USERS.MAI_STAFF, headers: JSON_HEADERS, body });
        assertError(result, 404, MESSAGES.API_NOT_FOUND);
      }
      assert.deepEqual(await client.listAllStatuses(), before);
    },
  },
  {
    id: "TS-28",
    title: "Đầu vào dạng tiêm SQL được xử lý như dữ liệu (Nguyên tắc IV, NFR-06)",
    async run(client) {
      const before = await client.listAllStatuses();
      assertError(await client.listEntries(`?status=${encodeURIComponent("active' or '1'='1")}`), 400, MESSAGES.INVALID_STATUS);
      const bySpecialization = await client.listEntries(`?specializationId=${encodeURIComponent("1 or 1=1")}`);
      assert.deepEqual(bySpecialization.body.data, []);
      const patientPayload = { patientId: "1; drop table patients", specializationId: SPECIALIZATIONS.NHI_KHOA, priority: "normal" };
      assertError(await client.addEntry(patientPayload), 404, MESSAGES.PATIENT_NOT_FOUND);
      const specializationPayload = { patientId: PATIENTS.HUY, specializationId: "1 or 1=1", priority: "normal" };
      assertError(await client.addEntry(specializationPayload), 404, MESSAGES.SPECIALIZATION_NOT_FOUND);
      assert.deepEqual(await client.listAllStatuses(), before);
    },
  },
  {
    id: "TS-29",
    title: "DF-01 trên máy chủ thật (contracts/README, FR-025): X-Demo-User-Id vượt giới hạn integer -> 401",
    async run(client) {
      const result = await client.send(WAITING_LIST_PATH, { userId: OUT_OF_RANGE_ID });
      assert.doesNotMatch(result.body.error, TECHNICAL_DETAIL_PATTERN);
      assert.equal(result.status, 401, `mong đợi 401, nhận ${result.status} ${result.text}`);
      assert.ok(DEMO_AUTH_MESSAGES.includes(result.body.error), result.body.error);
    },
  },
];

// ---------- Kịch bản sau khi khởi động lại máy chủ ----------

const AFTER_RESTART_SCENARIOS = [
  {
    id: "TS-30",
    title: "Khởi động lại máy chủ (migrate, seed không reset): mục chờ giữ nguyên, BR-02 vẫn chặn trùng",
    async run(client, _info, snapshot) {
      const health = await client.send("/health");
      assert.equal(health.status, 200, health.text);
      assert.deepEqual(await client.listAllStatuses(), snapshot);
      assertError(await client.addEntry(FIRST_ENTRY), 409, MESSAGES.DUPLICATE);
    },
  },
];

// ---------- Bộ chạy ----------

function shortReason(error) {
  return error.message.replace(/\s+/g, " ").trim().slice(0, MAX_REASON_LENGTH);
}

async function runScenarios(scenarios, client, snapshot) {
  const results = [];
  for (const scenario of scenarios) {
    const info = (line) => console.log(`INFO ${scenario.id} ${line}`);
    try {
      await scenario.run(client, info, snapshot);
      console.log(`PASS ${scenario.id} ${scenario.title}`);
      results.push({ id: scenario.id, passed: true });
    } catch (error) {
      console.log(`FAIL ${scenario.id} ${scenario.title}: ${shortReason(error)}`);
      if (scenario.isPrecondition || error instanceof PreconditionError) {
        throw new PreconditionError(`${scenario.id}: ${shortReason(error)}`);
      }
      results.push({ id: scenario.id, passed: false });
    }
  }
  return results;
}

function readConfig() {
  const baseUrl = process.env.BASE_URL;
  const phase = process.env.SMOKE_PHASE || PHASE_MAIN;
  const snapshotFile = process.env.SMOKE_SNAPSHOT;
  if (!baseUrl) throw new PreconditionError("Thiếu biến môi trường BASE_URL (ví dụ http://localhost:4320)");
  if (![PHASE_MAIN, PHASE_AFTER_RESTART].includes(phase)) {
    throw new PreconditionError(`SMOKE_PHASE không hợp lệ: ${phase}`);
  }
  if (phase === PHASE_AFTER_RESTART && !snapshotFile) {
    throw new PreconditionError("Pha after-restart cần SMOKE_SNAPSHOT do pha chính ghi ra");
  }
  return { baseUrl: baseUrl.replace(/\/+$/, ""), phase, snapshotFile };
}

async function main() {
  const { baseUrl, phase, snapshotFile } = readConfig();
  const client = createClient(baseUrl);
  console.log(`# smoke CT-01 phase=${phase} base=${baseUrl}`);

  const snapshot = phase === PHASE_AFTER_RESTART ? JSON.parse(fs.readFileSync(snapshotFile, "utf8")) : null;
  const scenarios = phase === PHASE_AFTER_RESTART ? AFTER_RESTART_SCENARIOS : MAIN_SCENARIOS;
  const results = await runScenarios(scenarios, client, snapshot);

  if (phase === PHASE_MAIN && snapshotFile) {
    fs.writeFileSync(snapshotFile, JSON.stringify(await client.listAllStatuses(), null, 2));
    console.log(`# snapshot ${snapshotFile}`);
  }
  const failed = results.filter((result) => !result.passed).length;
  console.log(`# tests ${results.length}`);
  console.log(`# pass ${results.length - failed}`);
  console.log(`# fail ${failed}`);
  if (failed > 0) process.exitCode = EXIT_FAILED;
}

main().catch((error) => {
  console.log(`# aborted: ${shortReason(error)}`);
  process.exitCode = error instanceof PreconditionError ? EXIT_CONFIG : EXIT_FAILED;
});
