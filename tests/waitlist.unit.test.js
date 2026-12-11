// Unit test của waitingListService và safeError (CT-01, US-01). Repository được mock bằng
// node:test mock.method; không có kết nối CSDL (mọi truy vấn thật sẽ làm test thất bại).
// Test kiểm tra hành vi theo AC/BR/FR: kết quả, mã lỗi, thông báo và dữ liệu được ghi xuống repository.
const test = require("node:test");
const assert = require("node:assert/strict");
const { pool } = require("../src/db/pool");
const waitingListRepository = require("../src/repositories/waitingListRepository");
const doctorRepository = require("../src/repositories/doctorRepository");
const waitingListService = require("../src/services/waitingListService");
const { toSafeError } = require("../src/utils/safeError");
const { httpError } = require("../src/errors");

const STAFF = { id: 2, name: "Điều phối viên Mai", role: "staff", patientId: null };
const PATIENT = { id: 1, name: "Nguyễn Minh An", role: "patient", patientId: 1 };
const TIM_MACH = 1;
const DA_LIEU = 2;
const DR_TUAN_TIM_MACH = 4;
const VALID_INPUT = { patientId: 1, specializationId: TIM_MACH, priority: "urgent" };
const DUPLICATE_MESSAGE = "Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này";

function failOnDatabaseAccess() {
  throw new Error("Unit test không được truy cập CSDL");
}

// Lưới an toàn: nếu service gọi một hàm repository chưa được mock thì test thất bại ngay.
test.mock.method(pool, "query", failOnDatabaseAccess);
test.mock.method(pool, "connect", failOnDatabaseAccess);

// Dữ liệu tham chiếu mặc định: bệnh nhân 1, chuyên khoa 1, 2 và bác sĩ 4 (Tim mạch) đều tồn tại.
function mockRepositories(t, overrides = {}) {
  const doctors = { [DR_TUAN_TIM_MACH]: { id: DR_TUAN_TIM_MACH, specializationId: TIM_MACH } };
  const defaults = {
    findPatientById: async (id) => (id === 1 ? { id, name: "Nguyễn Minh An" } : null),
    findSpecializationById: async (id) => ([TIM_MACH, DA_LIEU].includes(id) ? { id } : null),
    findDoctorById: async (id) => doctors[id] || null,
    create: async (input) => ({ id: 7, ...input, status: "active", pendingOffer: null }),
    list: async () => [],
  };
  const pick = (name) => overrides[name] || defaults[name];
  return {
    findPatientById: t.mock.method(waitingListRepository, "findPatientById", pick("findPatientById")),
    findSpecializationById: t.mock.method(
      doctorRepository,
      "findSpecializationById",
      pick("findSpecializationById"),
    ),
    findDoctorById: t.mock.method(doctorRepository, "findDoctorById", pick("findDoctorById")),
    create: t.mock.method(waitingListRepository, "create", pick("create")),
    list: t.mock.method(waitingListRepository, "list", pick("list")),
  };
}

function expectHttpError(statusCode, message) {
  return { statusCode, message };
}

// ---------- API-01 addEntry ----------

test("AC-1.7 BR-14 addEntry rejects a caller who is not staff and stores nothing", async (t) => {
  const repo = mockRepositories(t);

  for (const user of [PATIENT, undefined]) {
    await assert.rejects(
      waitingListService.addEntry({ user, ...VALID_INPUT }),
      expectHttpError(403, "Không đủ quyền"),
    );
  }
  assert.equal(repo.create.mock.callCount(), 0);
});

test("AC-1.5 FR-003 addEntry names the missing required field and stores nothing", async (t) => {
  const repo = mockRepositories(t);
  const cases = [
    [{ specializationId: TIM_MACH, priority: "urgent" }, "Thiếu patientId"],
    [{ patientId: 1, specializationId: null, priority: "urgent" }, "Thiếu specializationId"],
    [{ patientId: 1, specializationId: TIM_MACH }, "Thiếu priority"],
    [{ patientId: 1, specializationId: TIM_MACH, priority: "" }, "Thiếu priority"],
  ];

  for (const [input, message] of cases) {
    await assert.rejects(
      waitingListService.addEntry({ user: STAFF, ...input }),
      expectHttpError(400, message),
    );
  }
  assert.equal(repo.create.mock.callCount(), 0);
});

test("AC-1.5 addEntry rejects a priority outside urgent, high, normal instead of defaulting it", async (t) => {
  const repo = mockRepositories(t);

  for (const priority of ["URGENT", "low", " high", 2, ["urgent"]]) {
    await assert.rejects(
      waitingListService.addEntry({ user: STAFF, ...VALID_INPUT, priority }),
      expectHttpError(400, "Mức ưu tiên không hợp lệ"),
    );
  }
  assert.equal(repo.create.mock.callCount(), 0);
});

test("AC-1.6 addEntry rejects an unknown patient with 404", async (t) => {
  const repo = mockRepositories(t);

  await assert.rejects(
    waitingListService.addEntry({ user: STAFF, ...VALID_INPUT, patientId: 999 }),
    expectHttpError(404, "Không tìm thấy bệnh nhân"),
  );
  assert.equal(repo.create.mock.callCount(), 0);
});

test("AC-1.6 addEntry rejects an unknown specialization with 404", async (t) => {
  const repo = mockRepositories(t);

  await assert.rejects(
    waitingListService.addEntry({ user: STAFF, ...VALID_INPUT, specializationId: 999 }),
    expectHttpError(404, "Không tìm thấy chuyên khoa"),
  );
  assert.equal(repo.create.mock.callCount(), 0);
});

test("AC-1.6 addEntry rejects an unknown doctor with 404", async (t) => {
  const repo = mockRepositories(t);

  await assert.rejects(
    waitingListService.addEntry({ user: STAFF, ...VALID_INPUT, doctorId: 999 }),
    expectHttpError(404, "Không tìm thấy bác sĩ"),
  );
  assert.equal(repo.create.mock.callCount(), 0);
});

test("AC-1.6 BR-03 c addEntry rejects a doctor who belongs to another specialization", async (t) => {
  const repo = mockRepositories(t);

  await assert.rejects(
    waitingListService.addEntry({
      user: STAFF,
      ...VALID_INPUT,
      specializationId: DA_LIEU,
      doctorId: DR_TUAN_TIM_MACH,
    }),
    expectHttpError(400, "Bác sĩ không thuộc chuyên khoa đã chọn"),
  );
  assert.equal(repo.create.mock.callCount(), 0);
});

test("AC-1.6 addEntry treats ids that are not whole positive integers as not found", async (t) => {
  // Repository mock coi mọi mã là tồn tại: nếu service cắt "1abc" thành 1 thì test sẽ không nhận 404.
  const repo = mockRepositories(t, {
    findPatientById: async (id) => ({ id }),
    findDoctorById: async (id) => ({ id, specializationId: TIM_MACH }),
  });

  for (const patientId of ["1abc", 1.5, -1, 0, "01", true]) {
    await assert.rejects(
      waitingListService.addEntry({ user: STAFF, ...VALID_INPUT, patientId }),
      expectHttpError(404, "Không tìm thấy bệnh nhân"),
      `patientId=${JSON.stringify(patientId)}`,
    );
  }
  // doctorId sai định dạng không bị đổi âm thầm thành "không chỉ định bác sĩ".
  await assert.rejects(
    waitingListService.addEntry({ user: STAFF, ...VALID_INPUT, doctorId: "abc" }),
    expectHttpError(404, "Không tìm thấy bác sĩ"),
  );
  assert.equal(repo.create.mock.callCount(), 0);
});

test("AC-1.1 FR-001 addEntry stores an urgent entry without a doctor and returns it", async (t) => {
  const repo = mockRepositories(t);

  const entry = await waitingListService.addEntry({ user: STAFF, ...VALID_INPUT });

  assert.equal(repo.create.mock.callCount(), 1);
  assert.deepEqual(repo.create.mock.calls[0].arguments[0], {
    patientId: 1,
    specializationId: TIM_MACH,
    doctorId: null,
    priority: "urgent",
  });
  assert.equal(entry.status, "active");
  assert.equal(entry.pendingOffer, null);
});

test("AC-1.2 addEntry stores the chosen doctor when the doctor belongs to the specialization", async (t) => {
  const repo = mockRepositories(t);

  await waitingListService.addEntry({
    user: STAFF,
    ...VALID_INPUT,
    doctorId: DR_TUAN_TIM_MACH,
    priority: "high",
  });

  assert.deepEqual(repo.create.mock.calls[0].arguments[0], {
    patientId: 1,
    specializationId: TIM_MACH,
    doctorId: DR_TUAN_TIM_MACH,
    priority: "high",
  });
});

test("AC-1.4 FR-002 addEntry turns the one-active-entry unique violation into 409", async (t) => {
  mockRepositories(t, {
    create: async () => {
      const error = new Error("duplicate key value violates unique constraint");
      error.code = "23505";
      error.constraint = "one_active_entry_per_patient_specialty";
      throw error;
    },
  });

  await assert.rejects(
    waitingListService.addEntry({ user: STAFF, ...VALID_INPUT }),
    expectHttpError(409, DUPLICATE_MESSAGE),
  );
});

test("FR-025 addEntry does not disguise other database errors as a duplicate entry", async (t) => {
  const otherErrors = [
    Object.assign(new Error("other unique index"), { code: "23505", constraint: "another_index" }),
    Object.assign(new Error("foreign key violation"), { code: "23503" }),
  ];

  let attempt = 0;
  mockRepositories(t, {
    create: async () => {
      throw otherErrors[attempt++];
    },
  });

  for (const databaseError of otherErrors) {
    await assert.rejects(
      waitingListService.addEntry({ user: STAFF, ...VALID_INPUT }),
      (error) => error === databaseError,
    );
  }
});

// ---------- API-02 listEntries ----------

test("AC-1.7 BR-14 listEntries rejects a caller who is not staff", async (t) => {
  const repo = mockRepositories(t);

  await assert.rejects(
    waitingListService.listEntries({ user: PATIENT }),
    expectHttpError(403, "Không đủ quyền"),
  );
  assert.equal(repo.list.mock.callCount(), 0);
});

test("AC-1.1 FR-022 listEntries returns active entries of every specialization by default", async (t) => {
  const rows = [{ id: 7, status: "active" }];
  const repo = mockRepositories(t, { list: async () => rows });

  const result = await waitingListService.listEntries({ user: STAFF });

  assert.deepEqual(result, rows);
  assert.deepEqual(repo.list.mock.calls[0].arguments[0], { status: "active", specializationId: null });
});

test("MA-04 API-02 listEntries accepts fulfilled and removed and rejects any other status", async (t) => {
  const repo = mockRepositories(t);

  for (const status of ["fulfilled", "removed"]) {
    await waitingListService.listEntries({ user: STAFF, status });
  }
  assert.deepEqual(
    repo.list.mock.calls.map((call) => call.arguments[0].status),
    ["fulfilled", "removed"],
  );

  for (const status of ["pending", "ACTIVE", ["active"]]) {
    await assert.rejects(
      waitingListService.listEntries({ user: STAFF, status }),
      expectHttpError(400, "Trạng thái mục chờ không hợp lệ"),
    );
  }
  assert.equal(repo.list.mock.callCount(), 2);
});

test("API-02 listEntries filters by specializationId and returns nothing for an invalid one", async (t) => {
  const repo = mockRepositories(t, { list: async () => [{ id: 9 }] });

  await waitingListService.listEntries({ user: STAFF, specializationId: "2" });
  assert.deepEqual(repo.list.mock.calls[0].arguments[0], { status: "active", specializationId: DA_LIEU });

  const invalid = await waitingListService.listEntries({ user: STAFF, specializationId: "2abc" });
  assert.deepEqual(invalid, []);
  assert.equal(repo.list.mock.callCount(), 1);
});

// ---------- safeError (FR-025, research R-09) ----------

test("FR-025 toSafeError keeps Vietnamese business errors (4xx) unchanged", () => {
  const businessError = httpError(409, DUPLICATE_MESSAGE);

  assert.equal(toSafeError(businessError), businessError);
});

test("FR-025 toSafeError hides unexpected errors behind 500 Lỗi máy chủ and keeps the cause for logs", () => {
  const databaseError = Object.assign(new Error('relation "waiting_list_entries" does not exist'), {
    code: "42P01",
  });

  const safe = toSafeError(databaseError);

  assert.equal(safe.statusCode, 500);
  assert.equal(safe.message, "Lỗi máy chủ");
  assert.equal(safe.cause, databaseError);
});
