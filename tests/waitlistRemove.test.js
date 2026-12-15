// Kiểm thử API-03 `POST /api/waiting-list/:id/remove` (US-06, CT-07; T105 đến T114): nhân viên gỡ mục chờ `active`;
// mục đang giữ đề xuất pending thì đề xuất thành superseded (entry_removed) trong cùng giao dịch, Engine xét người kế
// tiếp sau commit (BR-02, BR-10; FR-023, FR-029; D-29, D-35). Thứ tự theo plan.md F-W6 và research.md R-13 (gỡ mục chờ,
// kể cả lần chạy lại của finding U1); thông báo lỗi theo contracts/waiting-list.md API-03. HTTP thật trên CSDL kiểm
// thử riêng; đề xuất do Offer Engine tạo bằng freeSlot. File tự bỏ OFFER_* của shell (L6).
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CONCURRENCY_ROUNDS,
  LOCK_TEST_TIMEOUT_MS,
  USERS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  ENTRY_FIELDS,
  pool,
  useIntegrationHooks,
  resetDatabase,
  request,
  addEntry,
  acceptOffer,
  declineOffer,
  createSlotAt,
  freeSlot,
  listOffers,
  listOffersByPatient,
  createBarrier,
  createSignal,
  waitUntilSettledOrBlocked,
  raceForSlotLock,
  assertInvariants,
} = require("./helpers/offerFixtures");
const offerRepository = require("../src/repositories/offerRepository");
const waitingListRepository = require("../src/repositories/waitingListRepository");
const offerEngine = require("../src/engine/offerEngine");

// L6 (checkpoint T042): Engine đọc process.env ở lần xét đầu và giữ kết quả; bỏ OFFER_* thừa hưởng từ shell.
delete process.env.OFFER_TTL_MINUTES;
delete process.env.OFFER_SWEEP_INTERVAL_SECONDS;

const { AN, HUY, NAM } = PATIENTS;
const { TIM_MACH } = SPECIALIZATIONS;
const { HUNG_TIM_MACH: HUNG } = DOCTORS;
const FUTURE_DAYS = 3;
const REOPENED = "slot_reopened";
const ENTRY_REMOVED = "entry_removed";
const MISSING_ID = 999999;
const OUT_OF_INT_RANGE_ID = "2147483648";
const UNDECODABLE_ID = "%E0";
const ANONYMOUS = null;
// R-13 (finding U1): thủ tục gỡ chạy tối đa hai lần, mỗi lần đọc pending của mục hai lượt (chưa khóa, dưới khóa).
const READS_WITH_ONE_RETRY = 4;
const ERRORS = Object.freeze({
  FORBIDDEN: "Không đủ quyền",
  MISSING_ACCOUNT: "Thiếu tài khoản demo",
  NOT_FOUND: "Không tìm thấy mục chờ",
  NOT_ACTIVE: "Chỉ gỡ được mục chờ đang hoạt động",
  DUPLICATE: "Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này",
  NO_LONGER_VALID: "Đề xuất không còn hiệu lực",
  SERVER: "Lỗi máy chủ",
});

useIntegrationHooks(test);

// ---------- Tiện ích chỉ dùng trong file này ----------

// userId mặc định là nhân viên; ANONYMOUS gửi yêu cầu không có X-Demo-User-Id (tham số mặc định chỉ thay undefined).
function removeEntry(entryId, { userId = USERS.MAI_STAFF } = {}) {
  const headerUserId = userId === ANONYMOUS ? undefined : userId;
  return request(`/api/waiting-list/${entryId}/remove`, { method: "POST", userId: headerUserId });
}

function errorOf(message) {
  return { error: message };
}

function slotAt(startTime, endTime) {
  return createSlotAt({ doctorId: HUNG, daysAhead: FUTURE_DAYS, startTime, endTime });
}

function entry(patientId, priority) {
  return addEntry({ patientId, specializationId: TIM_MACH, priority });
}

async function entryRow(entryId) {
  const result = await pool.query(
    `select id, status, priority, created_at as "createdAt", closed_at as "closedAt"
     from waiting_list_entries where id = $1`,
    [entryId],
  );
  return result.rows[0] || null;
}

async function offerRow(slotId, offerId) {
  const row = (await listOffers(slotId)).find((item) => item.id === offerId);
  assert.ok(row, `không thấy đề xuất ${offerId}`);
  return row;
}

async function pendingOn(slotId) {
  return (await listOffers(slotId)).filter((item) => item.status === "pending");
}

async function activeAppointmentsOf(patientId, slotId) {
  const result = await pool.query(
    `select id from appointments where patient_id = $1 and slot_id = $2 and status in ('booked', 'confirmed')`,
    [patientId, slotId],
  );
  return result.rows;
}

function spyOnEngine(t) {
  return t.mock.method(offerEngine, "handleSlotFreedAfterCommit");
}

function engineArgs(spy) {
  return spy.mock.calls.map((call) => call.arguments[0]);
}

// An (urgent) và Huy (high) chờ Tim mạch; Engine tạo đề xuất pending cho An ở S (bác sĩ Hùng 09:00-09:30).
async function givenAnHoldsOffer() {
  const anEntry = await entry(AN, "urgent");
  const huyEntry = await entry(HUY, "high");
  const slot = await slotAt("09:00", "09:30");
  const offer = await freeSlot(slot.id, REOPENED);
  assert.ok(offer, "Engine phải tạo đề xuất cho An");
  assert.equal(offer.entryId, anEntry.id);
  return { anEntry, huyEntry, slot, offer };
}

// Bọc offerRepository.findPendingByEntry: ghi từng lượt đọc (dưới khóa hay không, mã đề xuất đọc được); lượt đọc đầu
// tiên dừng tới khi `beforeFirstReadReturns` xong, để test chen thao tác khác vào trước khi thủ tục gỡ khóa (AI đề xuất).
function gateFirstPendingRead(t) {
  const findPendingByEntry = offerRepository.findPendingByEntry;
  const firstRead = createSignal();
  const proceed = createSignal();
  const reads = [];
  t.mock.method(offerRepository, "findPendingByEntry", async (client, entryId, options) => {
    const offer = await findPendingByEntry(client, entryId, options);
    reads.push({ isLocked: Boolean(options && options.forUpdate), offerId: offer ? offer.id : null });
    if (reads.length === 1) {
      firstRead.resolve();
      await proceed.promise;
    }
    return offer;
  });
  return { reads, firstRead: firstRead.promise, proceed: proceed.resolve };
}

// Gửi yêu cầu gỡ, chờ lượt đọc đầu tiên rồi chạy `between`; yêu cầu trả lời trước khi tới lượt đọc (ví dụ endpoint
// chưa có) thì bỏ qua `between` để test đỏ ở phép so phản hồi thay vì treo.
async function removeWithGap(t, entryId, between) {
  const gate = gateFirstPendingRead(t);
  const removing = removeEntry(entryId);
  const hasArrived = await Promise.race([gate.firstRead.then(() => true), removing.then(() => false)]);
  const betweenResult = hasArrived ? await between() : null;
  gate.proceed();
  return { result: await removing, betweenResult, reads: gate.reads };
}

// ---------- T105: AC-6.1 ----------

test("AC-6.1 BR-02 BR-03 a FR-023 FR-030 removing An's active entry without a pending offer returns 200 removed with pendingOffer null and no Engine call; a freed Tim mạch slot is not offered to An and adding her back gives a later createdAt", async (t) => {
  const anEntry = await entry(AN, "urgent");
  const engine = spyOnEngine(t);

  const result = await removeEntry(anEntry.id);
  const calls = engineArgs(engine);
  t.mock.restoreAll();

  assert.equal(result.status, 200, JSON.stringify(result.body));
  const removed = result.body.data;
  assert.deepEqual(Object.keys(removed).sort(), [...ENTRY_FIELDS].sort());
  assert.deepEqual(
    { id: removed.id, patientId: removed.patientId, status: removed.status, pendingOffer: removed.pendingOffer },
    { id: anEntry.id, patientId: AN, status: "removed", pendingOffer: null },
  );
  assert.deepEqual(calls, [], "gỡ mục không có đề xuất pending thì không gọi Engine");
  const row = await entryRow(anEntry.id);
  assert.ok(row.closedAt instanceof Date, "mục removed phải có closed_at (ENT-01)");

  const slot = await slotAt("10:00", "10:30");
  await freeSlot(slot.id, REOPENED);
  assert.deepEqual(await listOffersByPatient(AN), []);

  const again = await entry(AN, "urgent");
  assert.notEqual(again.id, anEntry.id);
  assert.ok(Date.parse(again.createdAt) > Date.parse(removed.createdAt), "thời điểm vào được tính lại");
  await assertInvariants();
});

// ---------- T106: AC-6.1 đồng thời ----------

test("AC-6.1 BR-02 after removal two concurrent requests adding An back to Tim mạch give exactly one 201 and one 409 Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  const anEntry = await entry(AN, "urgent");
  const removed = await removeEntry(anEntry.id);
  assert.equal(removed.status, 200, JSON.stringify(removed.body));
  const create = waitingListRepository.create;
  const barrier = createBarrier(2);
  t.mock.method(waitingListRepository, "create", async (input) => {
    await barrier();
    return create(input);
  });
  const body = { patientId: AN, specializationId: TIM_MACH, priority: "high" };
  const addBack = () => request("/api/waiting-list", { method: "POST", userId: USERS.MAI_STAFF, body });

  const results = await Promise.all([addBack(), addBack()]);
  t.mock.restoreAll();

  assert.deepEqual(results.map((item) => item.status).sort(), [201, 409]);
  assert.deepEqual(results.find((item) => item.status === 409).body, errorOf(ERRORS.DUPLICATE));
  const active = await pool.query(
    "select id from waiting_list_entries where patient_id = $1 and specialization_id = $2 and status = 'active'",
    [AN, TIM_MACH],
  );
  assert.equal(active.rows.length, 1);
  await assertInvariants();
});

// ---------- T107: AC-6.2 ----------

test("AC-6.2 BR-02 FR-020 removing a fulfilled or an already removed entry gets 409 Chỉ gỡ được mục chờ đang hoạt động and nothing changes", async () => {
  const { anEntry, offer } = await givenAnHoldsOffer();
  assert.equal((await acceptOffer(offer.id)).status, 200);
  const namEntry = await entry(NAM, "normal");
  assert.equal((await removeEntry(namEntry.id)).status, 200);

  for (const [label, entryId] of [["fulfilled", anEntry.id], ["removed", namEntry.id]]) {
    const before = await entryRow(entryId);
    const result = await removeEntry(entryId);
    assert.deepEqual(result, { status: 409, body: errorOf(ERRORS.NOT_ACTIVE) }, label);
    assert.deepEqual(await entryRow(entryId), before, label);
  }
  await assertInvariants();
});

// ---------- T108: AC-6.3 ----------

test("AC-6.3 BR-02 BR-10 FR-029 D-29 removing An's entry while she holds a pending offer for S marks the entry removed and the offer superseded (entry_removed) in one transaction, Huy then gets a pending offer for S and An accepting the old offer gets 409", async () => {
  const { anEntry, huyEntry, slot, offer } = await givenAnHoldsOffer();

  const result = await removeEntry(anEntry.id);

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.deepEqual(
    { id: result.body.data.id, status: result.body.data.status, pendingOffer: result.body.data.pendingOffer },
    { id: anEntry.id, status: "removed", pendingOffer: null },
  );
  const anOffer = await offerRow(slot.id, offer.id);
  assert.deepEqual(
    { status: anOffer.status, supersededReason: anOffer.supersededReason },
    { status: "superseded", supersededReason: ENTRY_REMOVED },
  );
  // Cùng giao dịch: closed_at của đề xuất và của mục chờ đều là now() của một giao dịch (so ở độ chính xác micro giây).
  const sameTransaction = await pool.query(
    `select o.closed_at = e.closed_at as "isSame" from appointment_offers o
     join waiting_list_entries e on e.id = o.waiting_list_entry_id where o.id = $1`,
    [offer.id],
  );
  assert.equal(sameTransaction.rows[0].isSame, true);
  const pending = await pendingOn(slot.id);
  assert.deepEqual(pending.map((item) => item.entryId), [huyEntry.id]);
  assert.deepEqual(await acceptOffer(offer.id), { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) });
  await assertInvariants();
});

// ---------- T109: AC-1.7 vế gỡ, thứ tự kiểm tra ----------

test("AC-1.7 BR-14 FR-004 D3-04 a patient calling remove gets 403 Không đủ quyền and the entry does not change", async () => {
  const anEntry = await entry(AN, "urgent");
  const before = await entryRow(anEntry.id);

  const result = await removeEntry(anEntry.id, { userId: USERS.AN });

  assert.deepEqual(result, { status: 403, body: errorOf(ERRORS.FORBIDDEN) });
  assert.deepEqual(await entryRow(anEntry.id), before);
});

test("MA-04 API-03 checks the account first, then the role, then the id, then existence, then the entry state", async () => {
  const anEntry = await entry(AN, "urgent");
  const closed = await entry(HUY, "high");
  assert.equal((await removeEntry(closed.id)).status, 200);
  const cases = [
    ["không có tài khoản, mã sai", "12abc", ANONYMOUS, 401, ERRORS.MISSING_ACCOUNT],
    ["bệnh nhân, mã sai", "12abc", USERS.AN, 403, ERRORS.FORBIDDEN],
    ["bệnh nhân, mã không tồn tại", MISSING_ID, USERS.AN, 403, ERRORS.FORBIDDEN],
    ["bệnh nhân, mục đã gỡ", closed.id, USERS.AN, 403, ERRORS.FORBIDDEN],
    ["nhân viên, mã sai", "12abc", USERS.MAI_STAFF, 404, ERRORS.NOT_FOUND],
    ["nhân viên, mã không tồn tại", MISSING_ID, USERS.MAI_STAFF, 404, ERRORS.NOT_FOUND],
    ["nhân viên, mục đã gỡ", closed.id, USERS.MAI_STAFF, 409, ERRORS.NOT_ACTIVE],
  ];
  for (const [label, entryId, userId, status, message] of cases) {
    assert.deepEqual(await removeEntry(entryId, { userId }), { status, body: errorOf(message) }, label);
  }
  assert.equal((await entryRow(anEntry.id)).status, "active");
});

// ---------- T110: MA-04 vế API-03, FR-025 ----------

test("MA-04 D-44 an unknown, partly numeric, non-numeric, non-positive, out-of-range or undecodable entry id gets 404 Không tìm thấy mục chờ and nothing changes", async () => {
  const anEntry = await entry(AN, "urgent");
  const before = await entryRow(anEntry.id);

  for (const entryId of [MISSING_ID, "12abc", "abc", "0", OUT_OF_INT_RANGE_ID, UNDECODABLE_ID]) {
    assert.deepEqual(await removeEntry(entryId), { status: 404, body: errorOf(ERRORS.NOT_FOUND) }, `mã ${entryId}`);
  }
  assert.deepEqual(await entryRow(anEntry.id), before);
});

test("FR-025 R-09 an unexpected failure inside the removal transaction gets 500 Lỗi máy chủ with only the error field, the entry stays active, the offer stays pending and the Engine is not called", async (t) => {
  const { anEntry, slot, offer } = await givenAnHoldsOffer();
  const beforeOffers = await listOffers(slot.id);
  const beforeEntry = await entryRow(anEntry.id);
  t.mock.method(waitingListRepository, "markRemoved", async () => {
    throw new Error('relation "waiting_list_entries" does not exist');
  });
  t.mock.method(console, "error", () => {});
  const engine = spyOnEngine(t);

  const result = await removeEntry(anEntry.id);
  const calls = engineArgs(engine);
  t.mock.restoreAll();

  assert.deepEqual(result, { status: 500, body: errorOf(ERRORS.SERVER) });
  assert.deepEqual(calls, []);
  assert.deepEqual(await entryRow(anEntry.id), beforeEntry);
  assert.deepEqual(await listOffers(slot.id), beforeOffers);
  assert.equal((await offerRow(slot.id, offer.id)).status, "pending");
});

// ---------- T111: MA-08 ----------

test("MA-08 D-35 AC-4.10 after removal An's GET /api/my-offers shows the offer as superseded (entry_removed) with remainingSeconds 0, and accepting or declining it gets 409 Đề xuất không còn hiệu lực", async () => {
  const { anEntry, offer } = await givenAnHoldsOffer();
  assert.equal((await removeEntry(anEntry.id)).status, 200);

  const mine = await request("/api/my-offers", { userId: USERS.AN });

  assert.equal(mine.status, 200, JSON.stringify(mine.body));
  const listed = mine.body.data.find((item) => item.id === offer.id);
  assert.deepEqual(
    { status: listed.status, supersededReason: listed.supersededReason, remainingSeconds: listed.remainingSeconds },
    { status: "superseded", supersededReason: ENTRY_REMOVED, remainingSeconds: 0 },
  );
  assert.deepEqual(await acceptOffer(offer.id), { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) });
  assert.deepEqual(await declineOffer(offer.id), { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) });
});

// ---------- T112: MA-07 chấp nhận và gỡ cùng lúc ----------

function assertAcceptWon({ accepted, removed }, label) {
  assert.equal(accepted.status, 200, `${label}: ${JSON.stringify(accepted.body)}`);
  assert.deepEqual(removed, { status: 409, body: errorOf(ERRORS.NOT_ACTIVE) }, label);
}

function assertRemoveWon({ accepted, removed }, label) {
  assert.equal(removed.status, 200, `${label}: ${JSON.stringify(removed.body)}`);
  assert.deepEqual(accepted, { status: 409, body: errorOf(ERRORS.NO_LONGER_VALID) }, label);
}

test("MA-07 EF-14 RSK-12 IS-12 An accepting while staff remove her entry ends with exactly one success, never a 500 or a deadlock, and never an appointment for a removed entry", { timeout: LOCK_TEST_TIMEOUT_MS * 2 }, async (t) => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    await resetDatabase();
    const { anEntry, slot, offer } = await givenAnHoldsOffer();
    const isAcceptFirst = round % 2 === 0;
    const accept = () => acceptOffer(offer.id);
    const remove = () => removeEntry(anEntry.id);
    const label = `vòng ${round} (${isAcceptFirst ? "chấp nhận" : "gỡ"} khóa slot trước)`;

    const [first, second] = await raceForSlotLock(t, isAcceptFirst ? accept : remove, isAcceptFirst ? remove : accept);
    t.mock.restoreAll();

    const outcome = isAcceptFirst ? { accepted: first, removed: second } : { accepted: second, removed: first };
    if (isAcceptFirst) assertAcceptWon(outcome, label);
    else assertRemoveWon(outcome, label);
    const status = (await entryRow(anEntry.id)).status;
    assert.equal(status, isAcceptFirst ? "fulfilled" : "removed", label);
    if (!isAcceptFirst) assert.deepEqual(await activeAppointmentsOf(AN, slot.id), [], label);
    await assertInvariants();
  }
});

// ---------- T113: I-W6 gỡ cùng lúc Engine xét slot, finding U1 ----------

// Kịch bản A: Engine tạo và commit đề xuất cho An ở S sau lượt đọc đầu (chưa có pending) của thủ tục gỡ, trước khi thủ
// tục khóa bệnh nhân; lượt đọc dưới khóa thấy đề xuất ở slot chưa khóa nên thủ tục chạy lại đúng một lần.
async function engineOffersBeforeRemovalLocks(t, { anEntry, huyEntry, slot }, label) {
  const { result, betweenResult: offer, reads } = await removeWithGap(t, anEntry.id, () => freeSlot(slot.id, REOPENED));
  t.mock.restoreAll();

  assert.equal(result.status, 200, `${label}: ${JSON.stringify(result.body)}`);
  assert.ok(offer, `${label}: Engine phải tạo đề xuất cho An`);
  assert.equal(offer.entryId, anEntry.id, label);
  assert.deepEqual(reads, [
    { isLocked: false, offerId: null },
    { isLocked: true, offerId: offer.id },
    { isLocked: false, offerId: offer.id },
    { isLocked: true, offerId: offer.id },
  ], `${label}: chạy lại thủ tục một lần`);
  const row = await offerRow(slot.id, offer.id);
  assert.deepEqual({ status: row.status, reason: row.supersededReason }, { status: "superseded", reason: ENTRY_REMOVED });
  assert.deepEqual((await pendingOn(slot.id)).map((item) => item.entryId), [huyEntry.id], label);
}

// Kịch bản B: thủ tục gỡ giữ khóa dòng bệnh nhân An trong khi Engine xét S và chờ khóa đó; sau commit Engine bỏ An
// (mục đã removed) và đề xuất cho Huy.
async function removalHoldsPatientLock(t, { anEntry, huyEntry, slot }, label) {
  const lockPatientForUpdate = waitingListRepository.lockPatientForUpdate;
  const locked = createSignal();
  const release = createSignal();
  let calls = 0;
  t.mock.method(waitingListRepository, "lockPatientForUpdate", async (client, patientId) => {
    calls += 1;
    const row = await lockPatientForUpdate(client, patientId);
    if (calls === 1) {
      locked.resolve();
      await release.promise;
    }
    return row;
  });
  const removing = removeEntry(anEntry.id);
  const hasLocked = await Promise.race([locked.promise.then(() => true), removing.then(() => false)]);
  let evaluating = Promise.resolve(null);
  if (hasLocked) {
    evaluating = freeSlot(slot.id, REOPENED);
    await waitUntilSettledOrBlocked(evaluating);
  }
  release.resolve();
  const [result, offer] = await Promise.all([removing, evaluating]);
  t.mock.restoreAll();

  assert.equal(result.status, 200, `${label}: ${JSON.stringify(result.body)}`);
  assert.ok(offer, `${label}: Engine phải đề xuất S cho Huy`);
  assert.equal(offer.entryId, huyEntry.id, label);
  assert.deepEqual(await listOffersByPatient(AN), [], label);
}

test("I-W6 IS-12 EF-15 R-13 removing An's entry while the Engine evaluates S with An first never leaves a pending offer on a removed entry; when the Engine commits first the removal runs once more and supersedes the offer (entry_removed)", { timeout: LOCK_TEST_TIMEOUT_MS * 2 }, async (t) => {
  for (let round = 0; round < CONCURRENCY_ROUNDS; round += 1) {
    await resetDatabase();
    const anEntry = await entry(AN, "urgent");
    const huyEntry = await entry(HUY, "high");
    const slot = await slotAt("09:00", "09:30");
    const isEngineFirst = round % 2 === 0;
    const label = `vòng ${round} (${isEngineFirst ? "Engine commit trước" : "gỡ giữ khóa bệnh nhân trước"})`;

    if (isEngineFirst) await engineOffersBeforeRemovalLocks(t, { anEntry, huyEntry, slot }, label);
    else await removalHoldsPatientLock(t, { anEntry, huyEntry, slot }, label);
    assert.equal((await entryRow(anEntry.id)).status, "removed", label);
    await assertInvariants();
  }
});

test("I-W6 R-13 U1 when the offer read first has ended and the Engine has made a new offer for the entry on another slot before the locks, removal runs once more and the new offer becomes superseded (entry_removed)", { timeout: LOCK_TEST_TIMEOUT_MS }, async (t) => {
  const { anEntry, huyEntry, slot: first, offer: firstOffer } = await givenAnHoldsOffer();
  const second = await slotAt("11:00", "11:30");
  const engine = spyOnEngine(t);

  const { result, betweenResult: secondOffer, reads } = await removeWithGap(t, anEntry.id, async () => {
    assert.equal((await declineOffer(firstOffer.id)).status, 200);
    return freeSlot(second.id, REOPENED);
  });
  const removalCalls = engineArgs(engine).filter((call) => call.reason === ENTRY_REMOVED);
  t.mock.restoreAll();

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.ok(secondOffer, "Engine phải tạo đề xuất mới cho An ở slot khác");
  assert.equal(secondOffer.entryId, anEntry.id);
  assert.deepEqual(reads, [
    { isLocked: false, offerId: firstOffer.id },
    { isLocked: true, offerId: secondOffer.id },
    { isLocked: false, offerId: secondOffer.id },
    { isLocked: true, offerId: secondOffer.id },
  ]);
  assert.equal((await offerRow(first.id, firstOffer.id)).status, "declined");
  const row = await offerRow(second.id, secondOffer.id);
  assert.deepEqual({ status: row.status, reason: row.supersededReason }, { status: "superseded", reason: ENTRY_REMOVED });
  assert.deepEqual(removalCalls, [{ slotId: second.id, reason: ENTRY_REMOVED }]);
  assert.deepEqual((await pendingOn(first.id)).map((item) => item.entryId), [huyEntry.id]);
  await assertInvariants();
});

test("I-W6 R-13 U1 FR-025 when the pending offer still differs after the one retry, removal gets 500 Lỗi máy chủ, the error is logged and nothing changes", async (t) => {
  const { anEntry, slot, offer } = await givenAnHoldsOffer();
  const beforeOffers = await listOffers(slot.id);
  const beforeEntry = await entryRow(anEntry.id);
  const findPendingByEntry = offerRepository.findPendingByEntry;
  // Giả lập: lượt đọc chưa khóa luôn không thấy đề xuất, lượt đọc dưới khóa thấy đề xuất ở slot chưa khóa.
  const reads = t.mock.method(offerRepository, "findPendingByEntry", async (client, entryId, options) =>
    options && options.forUpdate ? findPendingByEntry(client, entryId, options) : null,
  );
  const logged = t.mock.method(console, "error", () => {});
  const engine = spyOnEngine(t);

  const result = await removeEntry(anEntry.id);
  const readCount = reads.mock.callCount();
  const loggedCount = logged.mock.callCount();
  const calls = engineArgs(engine);
  t.mock.restoreAll();

  assert.deepEqual(result, { status: 500, body: errorOf(ERRORS.SERVER) });
  assert.equal(readCount, READS_WITH_ONE_RETRY, "chạy lại đúng một lần rồi mới trả 500");
  assert.ok(loggedCount >= 1, "lỗi phải được ghi log mức error");
  assert.deepEqual(calls, []);
  assert.deepEqual(await entryRow(anEntry.id), beforeEntry);
  assert.deepEqual(await listOffers(slot.id), beforeOffers);
  assert.equal((await offerRow(slot.id, offer.id)).status, "pending");
});

// ---------- T114: FR-024 lỗi Engine sau gỡ (D-32) ----------

test("FR-024 D-32 an Engine failure after the removal commit keeps the 200 removed response and logs slotId and reason entry_removed", async (t) => {
  const { anEntry, slot, offer } = await givenAnHoldsOffer();
  const failure = new Error("giả lập lỗi CSDL khi chọn ứng viên");
  t.mock.method(offerRepository, "findTopCandidate", async () => {
    throw failure;
  });
  const logged = t.mock.method(console, "error", () => {});

  const result = await removeEntry(anEntry.id);
  const loggedCalls = logged.mock.calls.map((call) => call.arguments);
  t.mock.restoreAll();

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.data.status, "removed");
  assert.equal((await offerRow(slot.id, offer.id)).status, "superseded");
  assert.deepEqual(await pendingOn(slot.id), []);
  const isLogged = loggedCalls.some(
    (args) => args.some((arg) => arg && arg.slotId === slot.id && arg.reason === ENTRY_REMOVED) && args.includes(failure),
  );
  assert.ok(isLogged, `console.error phải ghi lỗi Engine kèm slotId ${slot.id} và reason ${ENTRY_REMOVED}`);
});

// Bổ sung (AI đề xuất, như test FR-016 R-03 của API-06): Engine chỉ chạy sau commit và release của giao dịch gỡ.
test("FR-029 R-03 D-32 the Engine is called once with entry_removed only after the removal transaction has committed and released its client", async (t) => {
  const { anEntry, slot, offer } = await givenAnHoldsOffer();
  const seen = [];
  t.mock.method(offerEngine, "handleSlotFreedAfterCommit", async ({ slotId, reason }) => {
    const checkedOutClients = pool.totalCount - pool.idleCount;
    const row = await pool.query("select status from appointment_offers where id = $1", [offer.id]);
    seen.push({ slotId, reason, checkedOutClients, offerStatus: row.rows[0].status });
    return null;
  });

  const result = await removeEntry(anEntry.id);
  t.mock.restoreAll();

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.deepEqual(seen, [{ slotId: slot.id, reason: ENTRY_REMOVED, checkedOutClients: 0, offerStatus: "superseded" }]);
});

// Bổ sung (AI đề xuất, F2 và F3 của checkpoint CT-03, T082): phản hồi đọc trước khi Engine chạy; đọc lỗi thì Engine vẫn
// chạy một lần và phản hồi là 500.
test("FR-024 R-03 D-32 when reading the removal response fails after commit the Engine still runs once with entry_removed, the response is 500 Lỗi máy chủ and the removal is kept", async (t) => {
  const { anEntry, huyEntry, slot } = await givenAnHoldsOffer();
  const findDetailedById = t.mock.method(waitingListRepository, "findDetailedById");
  findDetailedById.mock.mockImplementationOnce(async () => {
    throw new Error("giả lập lỗi đọc phản hồi sau commit");
  });
  t.mock.method(console, "error", () => {});
  const engine = spyOnEngine(t);

  const result = await removeEntry(anEntry.id);
  const calls = engineArgs(engine);
  t.mock.restoreAll();

  assert.deepEqual(result, { status: 500, body: errorOf(ERRORS.SERVER) });
  assert.deepEqual(calls, [{ slotId: slot.id, reason: ENTRY_REMOVED }]);
  assert.equal((await entryRow(anEntry.id)).status, "removed");
  assert.deepEqual((await pendingOn(slot.id)).map((item) => item.entryId), [huyEntry.id]);
  await assertInvariants();
});
