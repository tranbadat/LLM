// CMP-02 Sweeper (research R-07; plan.md F-W5; D-09, D-12, D-24, D-34, D-41, D-42, D-49, D-50, D-51; ADR-008).
// Chủ của BR-09: mỗi lượt chuyển superseded (slot_taken) các đề xuất có slot đã bị giữ, rồi chuyển expired các đề xuất
// quá hạn, cuối cùng gọi Offer Engine xét người kế tiếp cho từng slot vừa hết hạn. Tầng con src/engine/: chỉ gọi Engine,
// repository, db/pool và cấu hình của tầng này; không gọi service hay route (constitution v1.0.3, Nguyên tắc III). Hẹn
// giờ và cờ đang chạy chỉ là trạng thái điều phối, không phải dữ liệu nghiệp vụ (D-24): CSDL vẫn là nguồn sự thật.
const { getClient } = require("../db/pool");
const offerRepository = require("../repositories/offerRepository");
const offerEngine = require("./offerEngine");
const offerConfig = require("./offerConfig");

// D-49 (CX-01): trong mỗi giao dịch ngắn của lượt quét, mỗi lần chờ một khóa tối đa 2 giây rồi bỏ cuộc (lỗi 55P03);
// lượt sau thử lại. Từ D-51 slot đang bị khóa được bỏ qua (skip locked), nên giới hạn này chỉ còn chặn lần chờ khóa dòng
// đề xuất.
const SWEEP_LOCK_TIMEOUT_MS = 2000;
const MS_PER_SECOND = 1000;
// set_config(..., true) tương đương `set local lock_timeout`: chỉ có hiệu lực trong giao dịch hiện tại; giá trị đi qua
// tham số vì câu SET không nhận tham số (AI đề xuất).
const SET_LOCAL_LOCK_TIMEOUT_SQL = "select set_config('lock_timeout', $1, true)";

let timer = null;
let currentSweep = null;

// Lỗi khi rollback chỉ ghi log và được trả về, để lỗi gốc của bước không bị che (như L1 của Engine, checkpoint T042).
async function rollbackQuietly(client) {
  try {
    await client.query("rollback");
    return null;
  } catch (rollbackError) {
    console.error("Lượt quét đề xuất lỗi khi rollback", rollbackError);
    return rollbackError;
  }
}

// R-07, D-51: một giao dịch ngắn gồm begin, lock_timeout, đúng một hàm của repository (khóa slot rồi đổi đề xuất),
// commit. Lỗi thì rollback rồi ném lại để lượt quét dừng; rollback lỗi thì hủy kết nối thay vì trả về pool.
async function runShortTransaction(step) {
  const client = await getClient();
  let rollbackError = null;
  try {
    await client.query("begin");
    await client.query(SET_LOCAL_LOCK_TIMEOUT_SQL, [`${SWEEP_LOCK_TIMEOUT_MS}ms`]);
    const rows = await step(client);
    await client.query("commit");
    return rows;
  } catch (error) {
    rollbackError = await rollbackQuietly(client);
    throw error;
  } finally {
    client.release(rollbackError || undefined);
  }
}

// R-07 bước 1 đến 3: bước superseded rồi bước expired, mỗi bước một giao dịch ngắn đã commit; chỉ sau đó mới gọi Engine
// (ràng buộc 1 của D-24), qua handleSlotFreedAfterCommit nên lỗi của Engine chỉ được ghi log (D-32). Slot của đề xuất
// superseded không được xét người kế tiếp (D-34). Trả các dòng đã đổi của hai bước.
async function sweepOnce() {
  const superseded = await runShortTransaction((client) => offerRepository.supersedeTakenSlotOffers(client));
  const expired = await runShortTransaction((client) => offerRepository.expireOverdue(client));
  for (const { slotId } of expired) {
    await offerEngine.handleSlotFreedAfterCommit({ slotId, reason: offerEngine.TRIGGER_REASON.OFFER_EXPIRED });
  }
  return { superseded, expired };
}

// R-07, D-42: lượt trước chưa xong thì lượt mới bị bỏ qua (cờ đang chạy là currentSweep, đặt đồng bộ trước lần chờ đầu
// tiên); lỗi của một lượt chỉ được ghi log mức error và lượt sau vẫn chạy. Promise trả về không bao giờ bị từ chối.
function runGuardedSweep() {
  if (currentSweep) return currentSweep;
  currentSweep = sweepOnce()
    .catch((error) => {
      console.error("Lượt quét đề xuất lỗi", error);
    })
    .finally(() => {
      currentSweep = null;
    });
  return currentSweep;
}

// R-07, D-41, D-50: chỉ start() của server.js gọi hàm này (sau migrate và seed). Lượt đầu tiên chạy ngay, rồi lặp mỗi
// OFFER_SWEEP_INTERVAL_SECONDS giây; gọi lại khi đang chạy thì không tạo thêm hẹn giờ.
function startSweeper() {
  if (timer) return;
  const { sweepIntervalSeconds } = offerConfig.getOfferConfig();
  timer = setInterval(runGuardedSweep, sweepIntervalSeconds * MS_PER_SECOND);
  runGuardedSweep();
}

// Hủy hẹn giờ rồi chờ lượt đang chạy (nếu có) kết thúc, để người gọi đóng pool an toàn (AI đề xuất: trả promise).
async function stopSweeper() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (currentSweep) await currentSweep;
}

module.exports = { SWEEP_LOCK_TIMEOUT_MS, sweepOnce, startSweeper, stopSweeper };
