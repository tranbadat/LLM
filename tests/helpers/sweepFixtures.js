// Helper dùng chung cho test tích hợp của Sweeper (CT-05): tests/offerSweeper.test.js và tests/offerSweeperLocking.test.js
// (D-51, checkpoint sau Phase 11). Tách từ tests/offerSweeper.test.js khi file đó vượt 800 dòng, không đổi nội dung các
// hàm (AI đề xuất). Không phải file *.test.js nên tests/run-serial.js không chạy file này. Dữ liệu: bác sĩ Hùng (Tim mạch),
// slot ở ngày hôm nay + FUTURE_DAYS theo giờ Asia/Ho_Chi_Minh.
const assert = require("node:assert/strict");
const {
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  addEntry,
  createSlotAt,
  freeSlot,
  listOffers,
  createBarrier,
  pool,
} = require("./offerFixtures");
const offerEngine = require("../../src/engine/offerEngine");

const { AN, HUY, NAM } = PATIENTS;
const { TIM_MACH } = SPECIALIZATIONS;
const { HUNG_TIM_MACH: HUNG } = DOCTORS;
const FUTURE_DAYS = 3;
const REOPENED = "slot_reopened";
const EXPIRED_REASON = "offer_expired";

function slotAt(doctorId, startTime, endTime) {
  return createSlotAt({ doctorId, daysAhead: FUTURE_DAYS, startTime, endTime });
}

function entry(patientId, priority) {
  return addEntry({ patientId, specializationId: TIM_MACH, priority });
}

// An (urgent), Huy (high) và tùy chọn Nam (normal) chờ Tim mạch; Engine tạo đề xuất pending cho An ở S (bác sĩ Hùng
// 09:00-09:30).
async function givenOfferWithNextCandidate({ withNam = false } = {}) {
  const slot = await slotAt(HUNG, "09:00", "09:30");
  const anEntry = await entry(AN, "urgent");
  const huyEntry = await entry(HUY, "high");
  const namEntry = withNam ? await entry(NAM, "normal") : null;
  const offer = await freeSlot(slot.id, REOPENED);
  assert.ok(offer, "Engine phải tạo đề xuất cho An");
  assert.equal(offer.patientId, AN);
  return { slot, anEntry, huyEntry, namEntry, offer };
}

async function offerRow(offer) {
  const row = (await listOffers(offer.slotId)).find((item) => item.id === offer.id);
  assert.ok(row, `không thấy đề xuất ${offer.id}`);
  return row;
}

async function pendingOn(slotId) {
  return (await listOffers(slotId)).filter((item) => item.status === "pending");
}

async function assertSinglePending(slotId, expectedEntry, label = "") {
  const pending = await pendingOn(slotId);
  assert.equal(pending.length, 1, `${label}slot ${slotId} phải có đúng một đề xuất pending`);
  assert.equal(pending[0].entryId, expectedEntry.id, label);
  return pending[0];
}

// Theo dõi lời gọi Engine của sweeper (vẫn chạy bản gốc).
function spyOnEngine(t) {
  return t.mock.method(offerEngine, "handleSlotFreedAfterCommit");
}

function engineArgs(spy) {
  return spy.mock.calls.map((call) => call.arguments[0]);
}

// Cổng cho lời gọi đầu tiên của một hàm repository: lời gọi đó báo đã tới (reached) rồi dừng tới khi test mở (open).
// Hai bước là hai hàng rào hai bên có hạn chờ, nên lời gọi không tới thì test đỏ thay vì treo. afterOriginal: dừng sau
// khi bản gốc đã chạy (giữ nguyên khóa bản gốc vừa lấy), ngược lại dừng trước.
function gateFirstCall(t, object, method, { afterOriginal }) {
  const original = object[method];
  const reached = createBarrier(2);
  const open = createBarrier(2);
  let calls = 0;
  t.mock.method(object, method, async (...args) => {
    calls += 1;
    if (calls > 1) return original(...args);
    if (!afterOriginal) {
      await reached();
      await open();
      return original(...args);
    }
    const result = await original(...args);
    await reached();
    await open();
    return result;
  });
  return { reached, open };
}

// Đợi promise tối đa `ms`; trả kết quả, lỗi hoặc `timedOut`, không ném.
function settleWithin(promise, ms) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ timedOut: true }), ms);
  });
  const settled = promise.then(
    (value) => ({ value }),
    (error) => ({ error }),
  );
  return Promise.race([settled, timeout]).finally(() => clearTimeout(timer));
}

// Hạn phản hồi còn đúng `ms` mili giây tính từ đồng hồ thật của CSDL (giữ CHECK expires_at > created_at). Chuyển nguyên
// từ tests/offerSweeper.test.js (T088) để T135 dùng chung (CT-10; AI đề xuất, chờ Human duyệt).
async function setExpiresIn(offerId, ms) {
  const result = await pool.query(
    `update appointment_offers set expires_at = clock_timestamp() + make_interval(secs => $2::double precision)
     where id = $1 and status = 'pending'`,
    [offerId, ms / 1000],
  );
  assert.equal(result.rowCount, 1, "setExpiresIn phải đổi đúng một dòng");
}

module.exports = {
  REOPENED,
  EXPIRED_REASON,
  slotAt,
  entry,
  givenOfferWithNextCandidate,
  offerRow,
  pendingOn,
  assertSinglePending,
  spyOnEngine,
  engineArgs,
  gateFirstCall,
  settleWithin,
  setExpiresIn,
};
