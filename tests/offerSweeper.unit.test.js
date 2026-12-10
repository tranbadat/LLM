// Unit test của Sweeper (CT-05, T083; research R-07; D-12, D-41, D-42, D-49, D-50): repository và Offer Engine giả lập
// bằng t.mock.method, kết nối CSDL giả lập chỉ ghi lại câu lệnh; hẹn giờ giả lập bằng t.mock.timers nên không có hẹn giờ
// thật nào rò ra ngoài test. Mọi truy cập CSDL thật làm test thất bại. Test kiểm chu kỳ (lượt đầu chạy ngay, D-50; lượt
// sau mỗi OFFER_SWEEP_INTERVAL_SECONDS giây, D-41), cờ đang chạy, cách bắt lỗi từng lượt (D-42) và ranh giới giao dịch
// của một lượt (hai giao dịch ngắn có lock_timeout, D-49; Engine chỉ được gọi sau khi cả hai đã commit, D-24).
const test = require("node:test");
const assert = require("node:assert/strict");
const { pool } = require("../src/db/pool");
const offerRepository = require("../src/repositories/offerRepository");
const offerEngine = require("../src/engine/offerEngine");
const offerConfig = require("../src/engine/offerConfig");
const offerSweeper = require("../src/engine/offerSweeper");

// L6 (checkpoint T042): getOfferConfig() đọc process.env ở lần gọi đầu; bỏ OFFER_* của shell để chu kỳ là mặc định 30.
delete process.env.OFFER_TTL_MINUTES;
delete process.env.OFFER_SWEEP_INTERVAL_SECONDS;

const MS_PER_SECOND = 1000;
const DEFAULT_INTERVAL_MS = 30 * MS_PER_SECOND;
const CONFIGURED_INTERVAL_SECONDS = 5;
const EXPECTED_LOCK_TIMEOUT = "2000ms";
const EXPIRED_REASON = "offer_expired";
// Số vòng setImmediate để mọi promise của một lượt quét giả lập kịp chạy xong.
const SETTLE_TURNS = 10;

function failOnDatabaseAccess() {
  throw new Error("Unit test không được truy cập CSDL");
}

// Lưới an toàn: sweeper gọi CSDL thật mà không qua kết nối giả lập thì test thất bại ngay.
test.mock.method(pool, "query", failOnDatabaseAccess);
test.mock.method(pool, "connect", failOnDatabaseAccess);

// Node 20.9 nhận mảng tên API; Node 20.11 trở đi nhận đối tượng { apis }. Chỉ giả lập setInterval, clearInterval;
// setImmediate giữ bản thật để settle() chạy được.
function enableIntervalMock(t) {
  try {
    t.mock.timers.enable({ apis: ["setInterval"] });
  } catch (error) {
    if (error.code !== "ERR_INVALID_ARG_TYPE") throw error;
    t.mock.timers.enable(["setInterval"]);
  }
}

async function settle() {
  for (let turn = 0; turn < SETTLE_TURNS; turn += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

function createSignal() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

// Nhãn của một câu lệnh trên kết nối giả lập: lệnh giao dịch ghi từ đầu tiên, câu đặt lock_timeout ghi kèm giá trị.
function statementLabel(sql, params = []) {
  if (sql.includes("lock_timeout")) return `lock_timeout=${params[0] || sql}`;
  return sql.trim().split(/\s+/)[0].toLowerCase();
}

function createFakeClient() {
  const client = {
    log: [],
    releaseCount: 0,
    async query(sql, params) {
      client.log.push(statementLabel(sql, params));
      return { rows: [], rowCount: 0 };
    },
    release() {
      client.releaseCount += 1;
    },
  };
  return client;
}

// Mỗi lần sweeper lấy kết nối thì nhận một kết nối giả lập mới; trả danh sách để test đọc lại.
function useFakeClients(t) {
  const clients = [];
  t.mock.method(pool, "connect", async () => {
    const client = createFakeClient();
    clients.push(client);
    return client;
  });
  return clients;
}

// Hai bước của một lượt quét (R-07): mỗi bước ghi tên mình vào kết nối nhận được rồi trả các dòng đã đổi.
function mockSteps(t, { supersede = async () => [], expire = async () => [] } = {}) {
  return {
    supersede: t.mock.method(offerRepository, "supersedeTakenSlotOffers", async (client) => {
      client.log.push("supersede");
      return supersede(client);
    }),
    expire: t.mock.method(offerRepository, "expireOverdue", async (client) => {
      client.log.push("expire");
      return expire(client);
    }),
  };
}

function mockEngine(t, onCall = async () => null) {
  return t.mock.method(offerEngine, "handleSlotFreedAfterCommit", onCall);
}

function silenceConsoleError(t) {
  return t.mock.method(console, "error", () => {});
}

// ---------- T083: chu kỳ quét (AC-4.3, FR-017; D-12, D-41, D-50; D-45 phần chu kỳ của SC-003) ----------

test("AC-4.3 FR-017 D-41 D-50 startSweeper runs the first sweep at once, then one sweep every OFFER_SWEEP_INTERVAL_SECONDS (30 seconds by default)", async (t) => {
  useFakeClients(t);
  const steps = mockSteps(t);
  mockEngine(t);
  enableIntervalMock(t);

  try {
    offerSweeper.startSweeper();
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 1, "lượt quét đầu tiên phải chạy ngay khi startSweeper() được gọi (D-50)");

    t.mock.timers.tick(DEFAULT_INTERVAL_MS - 1);
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 1, "chưa đủ một chu kỳ thì chưa có lượt thứ hai");

    t.mock.timers.tick(1);
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 2, "đủ 30 giây thì có lượt thứ hai");

    t.mock.timers.tick(DEFAULT_INTERVAL_MS);
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 3);
    assert.equal(steps.expire.mock.callCount(), 3, "mỗi lượt chạy cả bước expired");
  } finally {
    await offerSweeper.stopSweeper();
  }
});

test("FR-017 D-41 startSweeper takes the interval from getOfferConfig()", async (t) => {
  useFakeClients(t);
  const steps = mockSteps(t);
  mockEngine(t);
  t.mock.method(offerConfig, "getOfferConfig", () =>
    Object.freeze({ ttlMinutes: 15, sweepIntervalSeconds: CONFIGURED_INTERVAL_SECONDS }),
  );
  enableIntervalMock(t);

  try {
    offerSweeper.startSweeper();
    await settle();
    t.mock.timers.tick(CONFIGURED_INTERVAL_SECONDS * MS_PER_SECOND - 1);
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 1);

    t.mock.timers.tick(1);
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 2, "chu kỳ phải lấy từ getOfferConfig()");
  } finally {
    await offerSweeper.stopSweeper();
  }
});

test("R-07 a tick that comes while the previous sweep is still running is skipped", async (t) => {
  useFakeClients(t);
  const firstSweepDone = createSignal();
  let supersedeCalls = 0;
  const steps = mockSteps(t, {
    supersede: async () => {
      supersedeCalls += 1;
      if (supersedeCalls === 1) await firstSweepDone.promise;
      return [];
    },
  });
  mockEngine(t);
  enableIntervalMock(t);

  try {
    offerSweeper.startSweeper();
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 1);

    t.mock.timers.tick(DEFAULT_INTERVAL_MS);
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 1, "lượt trước chưa xong thì lượt mới bị bỏ qua (cờ đang chạy)");

    firstSweepDone.resolve();
    await settle();
    t.mock.timers.tick(DEFAULT_INTERVAL_MS);
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 2, "lượt trước đã xong thì lượt kế tiếp chạy bình thường");
  } finally {
    firstSweepDone.resolve();
    await offerSweeper.stopSweeper();
  }
});

test("FR-017 D-42 a sweep that throws is logged with console.error and the next sweep still runs", async (t) => {
  const clients = useFakeClients(t);
  const failure = new Error("lỗi giả lập của lượt quét");
  let supersedeCalls = 0;
  const steps = mockSteps(t, {
    supersede: async () => {
      supersedeCalls += 1;
      if (supersedeCalls === 1) throw failure;
      return [];
    },
  });
  mockEngine(t);
  const consoleError = silenceConsoleError(t);
  enableIntervalMock(t);

  try {
    offerSweeper.startSweeper();
    await settle();
    assert.equal(consoleError.mock.callCount(), 1, "lượt lỗi phải được ghi log mức error");
    assert.ok(consoleError.mock.calls[0].arguments.includes(failure), "log phải kèm lỗi gốc");
    assert.deepEqual(clients[0].log, ["begin", `lock_timeout=${EXPECTED_LOCK_TIMEOUT}`, "supersede", "rollback"]);
    assert.equal(clients[0].releaseCount, 1);

    t.mock.timers.tick(DEFAULT_INTERVAL_MS);
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 2, "lượt sau vẫn chạy (D-42)");
    assert.equal(steps.expire.mock.callCount(), 1, "lượt sau chạy đủ hai bước");
    assert.equal(consoleError.mock.callCount(), 1);
  } finally {
    await offerSweeper.stopSweeper();
  }
});

test("R-07 stopSweeper cancels the timer and waits for the sweep in progress", async (t) => {
  useFakeClients(t);
  const sweepMayFinish = createSignal();
  const steps = mockSteps(t, {
    supersede: async () => {
      await sweepMayFinish.promise;
      return [];
    },
  });
  mockEngine(t);
  enableIntervalMock(t);

  try {
    offerSweeper.startSweeper();
    await settle();
    let isStopped = false;
    const stopping = offerSweeper.stopSweeper().then(() => {
      isStopped = true;
    });
    await settle();
    assert.equal(isStopped, false, "stopSweeper() phải chờ lượt quét đang chạy");

    sweepMayFinish.resolve();
    await stopping;
    assert.equal(steps.expire.mock.callCount(), 1, "lượt đang chạy được chạy hết trước khi dừng");

    t.mock.timers.tick(2 * DEFAULT_INTERVAL_MS);
    await settle();
    assert.equal(steps.supersede.mock.callCount(), 1, "sau stopSweeper() không còn lượt nào");
  } finally {
    sweepMayFinish.resolve();
    await offerSweeper.stopSweeper();
  }
});

// ---------- T093: ranh giới giao dịch của một lượt (R-07; D-24, D-34, D-49) ----------

test("R-07 D-24 D-49 sweepOnce runs the superseded step then the expired step as two short transactions, each with lock_timeout 2000 ms, and calls the Engine with offer_expired only after both have committed", async (t) => {
  const clients = useFakeClients(t);
  const supersededRows = [{ id: 41, slotId: 8 }];
  const expiredRows = [
    { id: 31, slotId: 3 },
    { id: 32, slotId: 5 },
  ];
  mockSteps(t, { supersede: async () => supersededRows, expire: async () => expiredRows });
  const seen = [];
  mockEngine(t, async ({ slotId, reason }) => {
    seen.push({
      slotId,
      reason,
      transactions: clients.map((client) => ({ last: client.log.at(-1), releaseCount: client.releaseCount })),
    });
    return null;
  });

  assert.equal(offerSweeper.SWEEP_LOCK_TIMEOUT_MS, 2000, "D-49: lock_timeout 2 giây là hằng số có tên");
  const result = await offerSweeper.sweepOnce();

  assert.deepEqual(clients.map((client) => client.log), [
    ["begin", `lock_timeout=${EXPECTED_LOCK_TIMEOUT}`, "supersede", "commit"],
    ["begin", `lock_timeout=${EXPECTED_LOCK_TIMEOUT}`, "expire", "commit"],
  ]);
  assert.deepEqual(clients.map((client) => client.releaseCount), [1, 1]);
  const committedAndReleased = [
    { last: "commit", releaseCount: 1 },
    { last: "commit", releaseCount: 1 },
  ];
  // D-34: slot của đề xuất superseded (slot 8) không được xét người kế tiếp.
  assert.deepEqual(seen, [
    { slotId: 3, reason: EXPIRED_REASON, transactions: committedAndReleased },
    { slotId: 5, reason: EXPIRED_REASON, transactions: committedAndReleased },
  ]);
  assert.deepEqual(result, { superseded: supersededRows, expired: expiredRows });
});

test("R-07 a failing step is rolled back, its client is released, the earlier step stays committed and the Engine is not called", async (t) => {
  const clients = useFakeClients(t);
  const failure = new Error("lỗi giả lập ở bước expired");
  mockSteps(t, {
    expire: async () => {
      throw failure;
    },
  });
  const engine = mockEngine(t);

  await assert.rejects(offerSweeper.sweepOnce(), failure);

  assert.deepEqual(clients.map((client) => client.log), [
    ["begin", `lock_timeout=${EXPECTED_LOCK_TIMEOUT}`, "supersede", "commit"],
    ["begin", `lock_timeout=${EXPECTED_LOCK_TIMEOUT}`, "expire", "rollback"],
  ]);
  assert.deepEqual(clients.map((client) => client.releaseCount), [1, 1]);
  assert.equal(engine.mock.callCount(), 0);
});
