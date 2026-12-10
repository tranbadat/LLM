// Unit test của offerService (CT-04, T053; D3-05, D3-12): repository giả lập bằng t.mock.method, kết nối CSDL giả lập
// chỉ ghi lại các câu lệnh giao dịch; không có kết nối CSDL thật (mọi truy vấn thật làm test thất bại). Test kiểm thứ tự
// kiểm tra của API-05, API-06 (contracts/offers.md): dữ liệu vào trước mọi truy cập CSDL, quyền sở hữu so với patientId
// do route truyền vào (BR-14, FR-021), trạng thái và hạn trước khi khóa dòng nào.
const test = require("node:test");
const assert = require("node:assert/strict");
const { pool } = require("../src/db/pool");
const offerRepository = require("../src/repositories/offerRepository");
const slotRepository = require("../src/repositories/slotRepository");
const waitingListRepository = require("../src/repositories/waitingListRepository");
const offerService = require("../src/services/offerService");

const AN_PATIENT_ID = 1;
const LINH_PATIENT_ID = 2;
const OFFER_ID = 31;
const SLOT_ID = 3;
const ENTRY_ID = 7;
const FINAL_STATUSES = ["accepted", "declined", "expired", "superseded"];
const MALFORMED_IDS = ["abc", "12abc", "1.5", "0", "-1", "2147483648", "", undefined];

function failOnDatabaseAccess() {
  throw new Error("Unit test không được truy cập CSDL");
}

// Lưới an toàn: service gọi CSDL thật mà không qua repository giả lập thì test thất bại ngay.
test.mock.method(pool, "query", failOnDatabaseAccess);
test.mock.method(pool, "connect", failOnDatabaseAccess);

function expectHttpError(statusCode, message) {
  return { statusCode, message };
}

// Đề xuất của An (bệnh nhân 1) cho slot 3, mặc định pending còn hạn.
function offerState(overrides = {}) {
  return {
    id: OFFER_ID,
    patientId: AN_PATIENT_ID,
    slotId: SLOT_ID,
    entryId: ENTRY_ID,
    status: "pending",
    isExpired: false,
    ...overrides,
  };
}

// Kết nối giả lập: ghi lại câu lệnh (begin, commit, rollback) và số lần trả về pool.
function createFakeClient() {
  const client = {
    statements: [],
    releaseCount: 0,
    async query(sql) {
      client.statements.push(sql.trim().split(/\s+/)[0].toLowerCase());
      return { rows: [], rowCount: 0 };
    },
    release() {
      client.releaseCount += 1;
    },
  };
  return client;
}

// Mỗi lần service lấy kết nối thì nhận một kết nối giả lập mới; trả danh sách để test đọc lại. Chỉ mock một lần mỗi
// test: t.mock.restoreAll() khôi phục theo thứ tự tạo, mock chồng lên mock sẽ để lại mock trung gian cho test sau.
function useFakeClients(t) {
  const clients = [];
  t.mock.method(pool, "connect", async () => {
    const client = createFakeClient();
    clients.push(client);
    return client;
  });
  return clients;
}

// Đọc đề xuất trả readState(); mọi hàm khóa dòng chỉ được ghi nhận, gọi tới là sai thứ tự kiểm tra.
function mockReads(t, readState) {
  const forbidden = (name) => async () => {
    throw new Error(`không được gọi ${name} trước khi qua kiểm tra sớm`);
  };
  return {
    findStateById: t.mock.method(offerRepository, "findStateById", async () => readState()),
    lockSlot: t.mock.method(slotRepository, "findForUpdate", forbidden("slotRepository.findForUpdate")),
    lockPatient: t.mock.method(
      waitingListRepository,
      "lockPatientForUpdate",
      forbidden("waitingListRepository.lockPatientForUpdate"),
    ),
  };
}

function assertNothingLocked(reads) {
  assert.equal(reads.lockSlot.mock.callCount(), 0, "không được khóa slot");
  assert.equal(reads.lockPatient.mock.callCount(), 0, "không được khóa bệnh nhân");
}

// ---------- API-05 acceptOffer ----------

test("AC-3.11 FR-026 D-26 acceptOffer rejects a missing or invalid type with 400 before taking a database connection", async (t) => {
  const connect = t.mock.method(pool, "connect", failOnDatabaseAccess);
  const reads = mockReads(t, () => offerState());
  const cases = [
    [undefined, "Thiếu type"],
    [null, "Thiếu type"],
    ["", "Thiếu type"],
    ["video", "Hình thức khám không hợp lệ"],
    ["IN_PERSON", "Hình thức khám không hợp lệ"],
    ["online ", "Hình thức khám không hợp lệ"],
    [1, "Hình thức khám không hợp lệ"],
  ];

  for (const [type, message] of cases) {
    await assert.rejects(
      offerService.acceptOffer({ patientId: AN_PATIENT_ID, offerId: String(OFFER_ID), type }),
      expectHttpError(400, message),
      `type ${JSON.stringify(type)}`,
    );
  }
  // Dữ liệu vào được kiểm trước cả mã đề xuất (contracts/offers.md API-05, thứ tự kiểm tra).
  await assert.rejects(
    offerService.acceptOffer({ patientId: AN_PATIENT_ID, offerId: "abc", type: undefined }),
    expectHttpError(400, "Thiếu type"),
  );
  assert.equal(connect.mock.callCount(), 0);
  assert.equal(reads.findStateById.mock.callCount(), 0);
  assertNothingLocked(reads);
});

test("AC-3.8 FR-020 acceptOffer treats a malformed offer id as not found without touching the database", async (t) => {
  const connect = t.mock.method(pool, "connect", failOnDatabaseAccess);
  const reads = mockReads(t, () => offerState());

  for (const offerId of MALFORMED_IDS) {
    await assert.rejects(
      offerService.acceptOffer({ patientId: AN_PATIENT_ID, offerId, type: "in_person" }),
      expectHttpError(404, "Không tìm thấy đề xuất"),
      `mã ${JSON.stringify(offerId)}`,
    );
  }
  assert.equal(connect.mock.callCount(), 0);
  assert.equal(reads.findStateById.mock.callCount(), 0);
});

test("AC-3.7 BR-14 FR-021 acceptOffer rejects another patient's offer with 403 Không đủ quyền, reveals nothing and locks nothing", async (t) => {
  const clients = useFakeClients(t);
  const reads = mockReads(t, () => offerState({ patientId: LINH_PATIENT_ID }));

  const error = await offerService
    .acceptOffer({ patientId: AN_PATIENT_ID, offerId: String(OFFER_ID), type: "in_person" })
    .then(() => null, (rejection) => rejection);

  assert.ok(error, "phải bị từ chối");
  assert.equal(error.statusCode, 403);
  assert.equal(error.message, "Không đủ quyền");
  assert.deepEqual(Object.keys(error), ["statusCode"], "lỗi không được mang dữ liệu của đề xuất");
  assert.equal(clients.length, 1);
  assert.deepEqual(reads.findStateById.mock.calls[0].arguments, [clients[0], OFFER_ID]);
  assertNothingLocked(reads);
  assert.ok(!clients[0].statements.includes("commit"), "không được commit");
  assert.equal(clients[0].releaseCount, 1);
});

test("BR-14 FR-021 ownership is checked against the patientId passed by the route, not against any other value", async (t) => {
  useFakeClients(t);
  // Cùng một đề xuất của Linh: Linh gọi thì qua bước quyền sở hữu và dừng ở bước trạng thái; An gọi thì 403.
  const reads = mockReads(t, () => offerState({ patientId: LINH_PATIENT_ID, status: "declined" }));

  await assert.rejects(
    offerService.acceptOffer({ patientId: LINH_PATIENT_ID, offerId: OFFER_ID, type: "online" }),
    expectHttpError(409, "Đề xuất không còn hiệu lực"),
  );
  await assert.rejects(
    offerService.acceptOffer({ patientId: AN_PATIENT_ID, offerId: OFFER_ID, type: "online" }),
    expectHttpError(403, "Không đủ quyền"),
  );
  await assert.rejects(
    offerService.acceptOffer({ patientId: undefined, offerId: OFFER_ID, type: "online" }),
    expectHttpError(403, "Không đủ quyền"),
  );
  assertNothingLocked(reads);
});

test("AC-3.8 FR-020 acceptOffer rejects an offer in a final state with 409 Đề xuất không còn hiệu lực before locking", async (t) => {
  const clients = useFakeClients(t);
  let status = null;
  const reads = mockReads(t, () => offerState({ status }));

  for (status of FINAL_STATUSES) {
    await assert.rejects(
      offerService.acceptOffer({ patientId: AN_PATIENT_ID, offerId: OFFER_ID, type: "in_person" }),
      expectHttpError(409, "Đề xuất không còn hiệu lực"),
      status,
    );
  }
  assertNothingLocked(reads);
  assert.equal(clients.length, FINAL_STATUSES.length);
  for (const client of clients) {
    assert.ok(!client.statements.includes("commit"), "không được commit");
    assert.equal(client.releaseCount, 1);
  }
});

test("AC-3.6 FR-018 acceptOffer rejects a pending offer past its deadline with 409 Đề xuất đã hết hạn before locking", async (t) => {
  useFakeClients(t);
  const reads = mockReads(t, () => offerState({ isExpired: true }));

  await assert.rejects(
    offerService.acceptOffer({ patientId: AN_PATIENT_ID, offerId: OFFER_ID, type: "in_person" }),
    expectHttpError(409, "Đề xuất đã hết hạn"),
  );
  assertNothingLocked(reads);
});

test("AC-3.8 acceptOffer returns 404 Không tìm thấy đề xuất for a well-formed id that does not exist", async (t) => {
  useFakeClients(t);
  const reads = mockReads(t, () => null);

  await assert.rejects(
    offerService.acceptOffer({ patientId: AN_PATIENT_ID, offerId: "999999", type: "in_person" }),
    expectHttpError(404, "Không tìm thấy đề xuất"),
  );
  assertNothingLocked(reads);
});

// ---------- API-06 declineOffer (F-W4: kiểm trước khi mở giao dịch) ----------

test("MA-04 D-44 declineOffer treats a malformed offer id as not found without touching the database", async (t) => {
  const connect = t.mock.method(pool, "connect", failOnDatabaseAccess);
  const reads = mockReads(t, () => offerState());

  for (const offerId of MALFORMED_IDS) {
    await assert.rejects(
      offerService.declineOffer({ patientId: AN_PATIENT_ID, offerId }),
      expectHttpError(404, "Không tìm thấy đề xuất"),
      `mã ${JSON.stringify(offerId)}`,
    );
  }
  assert.equal(connect.mock.callCount(), 0);
  assert.equal(reads.findStateById.mock.callCount(), 0);
});

test("AC-3.7 AC-4.8 MA-04 declineOffer checks existence, ownership, state and expiry before opening the transaction", async (t) => {
  const cases = [
    [null, expectHttpError(404, "Không tìm thấy đề xuất")],
    [offerState({ patientId: LINH_PATIENT_ID }), expectHttpError(403, "Không đủ quyền")],
    ...FINAL_STATUSES.map((status) => [offerState({ status }), expectHttpError(409, "Đề xuất không còn hiệu lực")]),
    [offerState({ isExpired: true }), expectHttpError(409, "Đề xuất đã hết hạn")],
  ];
  const clients = useFakeClients(t);
  let state = null;
  const reads = mockReads(t, () => state);

  for (const [caseState, expected] of cases) {
    state = caseState;
    await assert.rejects(
      offerService.declineOffer({ patientId: AN_PATIENT_ID, offerId: String(OFFER_ID) }),
      expected,
      JSON.stringify(caseState),
    );
  }
  assertNothingLocked(reads);
  assert.equal(clients.length, cases.length);
  for (const client of clients) {
    assert.ok(!client.statements.includes("begin"), "không được mở giao dịch trước khi qua kiểm tra sớm");
    assert.equal(client.releaseCount, 1, "kết nối phải được trả về pool");
  }
});
