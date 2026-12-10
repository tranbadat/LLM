// CMP-05 Repository đề xuất (ENT-02 appointment_offers). Chỉ chứa SQL tham số hóa, nhận `client` của giao dịch do
// Offer Engine hoặc offerService mở (research R-05, R-13). Luật chọn ứng viên thuộc CMP-01; file này là điểm thực thi
// truy vấn (plan.md BR-03, BR-04). Alias trong các mảnh SQL: `w` là mục chờ ứng viên, `s` là slot đang xét.
const { query } = require("../db/pool");
const { PRIORITY_RANK } = require("./waitingListRepository");
const { sameDateOverlapSql } = require("./slotOverlap");
const { REMAINING_SECONDS_SQL } = require("./offerRemainingSeconds");

// D-31 (FR-031): slot `alias` trùng giờ với slot đang xét `s`; định nghĩa ở slotOverlap.js (checkpoint T082, F6).
function overlapsEvaluatedSlot(alias) {
  return sameDateOverlapSql(alias, "s");
}

// BR-03 (d): bệnh nhân không có lịch hẹn đang hoạt động trùng giờ với slot (D-06, D-28).
const NO_OVERLAPPING_APPOINTMENT = `not exists (
  select 1 from appointments a join slots a_slot on a_slot.id = a.slot_id
  where a.patient_id = w.patient_id and a.status in ('booked', 'confirmed')
    and ${overlapsEvaluatedSlot("a_slot")}
)`;

// BR-03 (e): xét theo bệnh nhân, không theo mục chờ (D-38); chỉ tính declined, expired của chính slot (D-39).
const NOT_REFUSED_THIS_SLOT = `not exists (
  select 1 from appointment_offers refused
  where refused.slot_id = s.id and refused.patient_id = w.patient_id
    and refused.status in ('declined', 'expired')
)`;

// BR-03 (f), BR-15: bệnh nhân không đang giữ đề xuất pending trùng giờ, qua bất kỳ mục chờ nào (D-15).
const NO_OVERLAPPING_PENDING = `not exists (
  select 1 from appointment_offers held join slots held_slot on held_slot.id = held.slot_id
  where held.patient_id = w.patient_id and held.status = 'pending'
    and ${overlapsEvaluatedSlot("held_slot")}
)`;

// BR-05 (b): mục chờ chưa giữ đề xuất pending nào (D-25).
const ENTRY_HAS_NO_PENDING = `not exists (
  select 1 from appointment_offers own
  where own.waiting_list_entry_id = w.id and own.status = 'pending'
)`;

// BR-03 (a) đến (f), BR-05 (b); thứ tự BR-04 (D-03): hạng ưu tiên, thời điểm vào, mã mục chờ.
// excludedEntryIds: ứng viên đã loại trong lượt xét hiện tại (research R-05 bước 5, 6).
async function findTopCandidate(client, { slotId, excludedEntryIds }) {
  const result = await client.query(
    `select w.id as "entryId", w.patient_id as "patientId"
     from slots s
     join doctors d on d.id = s.doctor_id
     join waiting_list_entries w on w.specialization_id = d.specialization_id
     where s.id = $1
       and w.status = 'active'
       and (w.doctor_id is null or w.doctor_id = s.doctor_id)
       and w.id <> all($2::int[])
       and ${NO_OVERLAPPING_APPOINTMENT}
       and ${NOT_REFUSED_THIS_SLOT}
       and ${NO_OVERLAPPING_PENDING}
       and ${ENTRY_HAS_NO_PENDING}
     order by ${PRIORITY_RANK}, w.created_at, w.id
     limit 1`,
    [slotId, excludedEntryIds],
  );
  return result.rows[0] || null;
}

// BR-05 (a): slot đã có đề xuất pending.
async function hasPendingForSlot(client, slotId) {
  const result = await client.query(
    `select exists (
       select 1 from appointment_offers where slot_id = $1 and status = 'pending'
     ) as "hasPending"`,
    [slotId],
  );
  return result.rows[0].hasPending;
}

// R-05 bước 5: sau khi khóa bệnh nhân và mục chờ, kiểm lại mục còn active, chưa có pending, BR-03 (d), (f) (I-W6).
async function isCandidateStillValid(client, { entryId, slotId }) {
  const result = await client.query(
    `select exists (
       select 1 from waiting_list_entries w join slots s on s.id = $2
       where w.id = $1
         and w.status = 'active'
         and ${ENTRY_HAS_NO_PENDING}
         and ${NO_OVERLAPPING_APPOINTMENT}
         and ${NO_OVERLAPPING_PENDING}
     ) as "isValid"`,
    [entryId, slotId],
  );
  return result.rows[0].isValid;
}

// BR-16 (R-06): true khi slot bắt đầu trong vòng dưới leadMinutes phút kể từ now() của CSDL, kể cả slot đã bắt đầu
// (dưới lead time). Giờ bắt đầu slot là giờ địa phương timeZone, đổi sang mốc tuyệt đối trong SQL.
// Slot không tồn tại cũng trả true để người gọi không tạo đề xuất.
async function isWithinLeadTime(client, { slotId, leadMinutes, timeZone }) {
  const result = await client.query(
    `select ((s.date + s.start_time) at time zone $2::text) < now() + make_interval(mins => $3::int)
       as "isWithin"
     from slots s
     where s.id = $1`,
    [slotId, timeZone, leadMinutes],
  );
  return result.rows.length === 0 || result.rows[0].isWithin;
}

// BR-06: expires_at = now() + thời hạn cấu hình, cùng now() với created_at nên thời hạn đúng bằng ttlMinutes.
// Mục chờ đã có pending (one_pending_offer_per_entry) thì không chèn, trả null; vướng one_pending_offer_per_slot
// thì PostgreSQL ném lỗi 23505 cho người gọi xử lý (research R-05 bước 6).
async function insertPending(client, { slotId, entryId, patientId, ttlMinutes }) {
  const result = await client.query(
    `insert into appointment_offers (slot_id, waiting_list_entry_id, patient_id, expires_at)
     values ($1, $2, $3, now() + make_interval(mins => $4::int))
     on conflict (waiting_list_entry_id) where status = 'pending' do nothing
     returning id, slot_id as "slotId", waiting_list_entry_id as "entryId", patient_id as "patientId",
       created_at as "createdAt", expires_at as "expiresAt"`,
    [slotId, entryId, patientId, ttlMinutes],
  );
  return result.rows[0] || null;
}

// ---------- Phản hồi của bệnh nhân (CT-04; T064, T079; research R-13; plan.md F-W3, F-W4) ----------

// T064 (contracts/offers.md "Đối tượng Đề xuất", data-model.md mục 7): đối tượng Đề xuất trả cho bệnh nhân, không có
// trường nào về mục chờ, mức ưu tiên hay bệnh nhân (D-22). remainingSeconds tính tại máy chủ theo now() của CSDL,
// bằng 0 khi không pending hoặc đã quá hạn (FR-018); làm tròn xuống giây (AI đề xuất), định nghĩa ở
// offerRemainingSeconds.js (T104). Sắp mới nhất trước (BR-11).
function offerSelect(where = "") {
  return `
    select
      o.id,
      o.status,
      o.superseded_reason as "supersededReason",
      o.slot_id as "slotId",
      s.doctor_id as "doctorId",
      d.name as "doctorName",
      sp.name as specialization,
      d.room,
      to_char(s.date, 'YYYY-MM-DD') as date,
      to_char(s.start_time, 'HH24:MI') as "startTime",
      to_char(s.end_time, 'HH24:MI') as "endTime",
      o.created_at as "createdAt",
      o.expires_at as "expiresAt",
      ${REMAINING_SECONDS_SQL} as "remainingSeconds",
      o.appointment_id as "appointmentId"
    from appointment_offers o
    join slots s on s.id = o.slot_id
    join doctors d on d.id = s.doctor_id
    join specializations sp on sp.id = d.specialization_id
    ${where}
    order by o.created_at desc, o.id desc
  `;
}

async function findById(id) {
  const rows = await query(offerSelect("where o.id = $1"), [id]);
  return rows[0] || null;
}

// T099 (API-04; BR-11, BR-14; D-14): mọi đề xuất của một bệnh nhân, mới nhất trước theo created_at rồi id (thứ tự của
// offerSelect); patientId do service lấy từ người đang đăng nhập.
function listByPatient(patientId) {
  return query(offerSelect("where o.patient_id = $1"), [patientId]);
}

// Trạng thái nội bộ để service kiểm chủ sở hữu (BR-14), pending và hạn (BR-06, FR-018): isExpired so expires_at với
// now() của CSDL, cùng mốc với điều kiện expires_at > now() của markAccepted, markDeclined.
const OFFER_STATE_SQL = `
  select id, patient_id as "patientId", slot_id as "slotId", waiting_list_entry_id as "entryId", status,
    expires_at <= now() as "isExpired"
  from appointment_offers
  where id = $1`;

// R-13 bước 2, F-W4: đọc chưa khóa để trả lỗi sớm (AI đề xuất tách khỏi findById để đối tượng Đề xuất không mang
// patient_id).
async function findStateById(client, id) {
  const result = await client.query(OFFER_STATE_SQL, [id]);
  return result.rows[0] || null;
}

// R-13 bước 4: đọc lại dưới khóa dòng đề xuất, sau khi đã khóa slot (và bệnh nhân khi chấp nhận).
async function findForUpdate(client, id) {
  const result = await client.query(`${OFFER_STATE_SQL} for update`, [id]);
  return result.rows[0] || null;
}

// BR-07, I1: một câu ghi status, appointment_id và closed_at vì CHECK appointment_id, closed_at của ENT-02 không hoãn
// được; chỉ đổi khi còn pending và còn hạn (Nguyên tắc V). Trả số dòng đã đổi.
async function markAccepted(client, { offerId, appointmentId }) {
  const result = await client.query(
    `update appointment_offers
     set status = 'accepted', appointment_id = $2, closed_at = now()
     where id = $1 and status = 'pending' and expires_at > now()`,
    [offerId, appointmentId],
  );
  return result.rowCount;
}

// BR-10 (D-18, D-34, D-35): slot đã có chủ (reason slot_taken) hoặc mục chờ bị gỡ (entry_removed). Trả số dòng.
async function markSuperseded(client, { offerId, reason }) {
  const result = await client.query(
    `update appointment_offers
     set status = 'superseded', superseded_reason = $2, closed_at = now()
     where id = $1 and status = 'pending'`,
    [offerId, reason],
  );
  return result.rowCount;
}

// BR-08 (D-08, T079): từ chối chỉ đổi đề xuất còn pending và còn hạn (Nguyên tắc V); mục chờ giữ active. Trả số dòng.
async function markDeclined(client, offerId) {
  const result = await client.query(
    `update appointment_offers
     set status = 'declined', closed_at = now()
     where id = $1 and status = 'pending' and expires_at > now()`,
    [offerId],
  );
  return result.rowCount;
}

// ---------- Lượt quét (CT-05; T092; research R-07; plan.md F-W5) ----------

// D-51 (checkpoint sau Phase 11, finding F1): mỗi bước của lượt quét khóa trước các dòng slot liên quan, theo thứ tự mã
// slot và thứ tự khóa toàn cục slot -> đề xuất, rồi mới đổi dòng đề xuất. Chọn hai câu trong cùng giao dịch ngắn thay
// cho một câu `with ... as materialized (select ... for update skip locked) update ...`: CTE được tính theo nhu cầu của
// câu ngoài nên không bảo đảm mọi khóa slot có trước dòng đề xuất đầu tiên được đổi; hai câu thì thứ tự khóa rõ và không
// phụ thuộc kế hoạch thực thi (AI đề xuất). `skip locked`: slot đang bị giao dịch khác giữ (hủy lịch, mở lại, đặt lịch,
// chấp nhận, Engine) được bỏ qua và để lượt sau, nên lượt quét không chờ khóa slot. Khi khóa, PostgreSQL xét lại
// `slotCondition` trên phiên bản mới nhất của dòng; sau đó không luồng nào đổi được trạng thái slot tới khi commit.
// Alias `s` là slot đang xét, `p` là đề xuất pending của slot đó. Trả mã các slot đã khóa.
async function lockSweepSlots(client, slotCondition) {
  const result = await client.query(
    `select s.id from slots s
     where ${slotCondition}
     order by s.id
     for update skip locked`,
  );
  return result.rows.map((row) => row.id);
}

// R-07 bước 1: slot không còn available đang có đề xuất pending.
const TAKEN_SLOT_WITH_PENDING = `s.status <> 'available' and exists (
  select 1 from appointment_offers p where p.slot_id = s.id and p.status = 'pending'
)`;

// R-07 bước 2: slot còn available có đề xuất pending đã quá hạn (now() là đầu giao dịch, cùng mốc với câu cập nhật).
const AVAILABLE_SLOT_WITH_OVERDUE = `s.status = 'available' and exists (
  select 1 from appointment_offers p where p.slot_id = s.id and p.status = 'pending' and p.expires_at <= now()
)`;

// R-07 bước 1 (BR-10; D-34, D-35, D-51): đề xuất pending của các slot không còn available đã khóa chuyển superseded
// (slot_taken), kể cả đề xuất đã quá hạn; câu có điều kiện (Nguyên tắc V). Trả các dòng đã đổi; người gọi không xét người
// kế tiếp.
async function supersedeTakenSlotOffers(client) {
  const slotIds = await lockSweepSlots(client, TAKEN_SLOT_WITH_PENDING);
  if (slotIds.length === 0) return [];
  const result = await client.query(
    `update appointment_offers
     set status = 'superseded', superseded_reason = 'slot_taken', closed_at = now()
     where slot_id = any($1::int[]) and status = 'pending'
     returning id, slot_id as "slotId"`,
    [slotIds],
  );
  return result.rows;
}

// R-07 bước 2 (BR-09; AC-4.6, AC-4.7; D-51): đề xuất pending đã quá hạn của các slot còn available đã khóa chuyển
// expired. Mọi luồng đổi đề xuất đều khóa slot trước, nên lượt quét khác hay giao dịch chấp nhận đang giữ slot làm slot
// đó bị bỏ qua; điều kiện status = 'pending' vẫn được kiểm trong câu cập nhật (Nguyên tắc V). Trả các dòng đã đổi (kèm
// slotId để Engine xét người kế tiếp sau commit).
async function expireOverdue(client) {
  const slotIds = await lockSweepSlots(client, AVAILABLE_SLOT_WITH_OVERDUE);
  if (slotIds.length === 0) return [];
  const result = await client.query(
    `update appointment_offers
     set status = 'expired', closed_at = now()
     where slot_id = any($1::int[]) and status = 'pending' and expires_at <= now()
     returning id, slot_id as "slotId"`,
    [slotIds],
  );
  return result.rows;
}

// ---------- Gỡ mục chờ (CT-07; T115; research R-13; plan.md F-W6) ----------

// Đề xuất pending của một mục chờ, tối đa một nhờ one_pending_offer_per_entry (BR-05, D-25).
const PENDING_BY_ENTRY_SQL = `
  select id, slot_id as "slotId", patient_id as "patientId", waiting_list_entry_id as "entryId"
  from appointment_offers
  where waiting_list_entry_id = $1 and status = 'pending'`;

// R-13 (D-29): lượt đọc chưa khóa trước begin cho biết slot cần khóa; lượt đọc forUpdate sau khi đã khóa slot và bệnh
// nhân khóa dòng đề xuất (thứ tự slot -> bệnh nhân -> đề xuất -> mục chờ). Điều kiện status = 'pending' được kiểm lại
// sau khi chờ khóa dòng, nên đề xuất vừa kết thúc ở giao dịch khác không được trả về.
async function findPendingByEntry(client, entryId, { forUpdate = false } = {}) {
  const sql = forUpdate ? `${PENDING_BY_ENTRY_SQL} for update` : PENDING_BY_ENTRY_SQL;
  const result = await client.query(sql, [entryId]);
  return result.rows[0] || null;
}

module.exports = {
  offerSelect,
  findTopCandidate,
  hasPendingForSlot,
  isCandidateStillValid,
  isWithinLeadTime,
  insertPending,
  findById,
  listByPatient,
  findStateById,
  findForUpdate,
  markAccepted,
  markSuperseded,
  markDeclined,
  supersedeTakenSlotOffers,
  expireOverdue,
  findPendingByEntry,
};
