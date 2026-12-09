// CMP-05 Repository đề xuất (ENT-02 appointment_offers). Chỉ chứa SQL tham số hóa, nhận `client` của giao dịch do
// Offer Engine mở (research R-05). Luật chọn ứng viên thuộc CMP-01; file này là điểm thực thi truy vấn (plan.md BR-03,
// BR-04). Alias trong các mảnh SQL: `w` là mục chờ ứng viên, `s` là slot đang xét.
const { PRIORITY_RANK } = require("./waitingListRepository");

// D-31 (FR-031): hai slot cùng ngày giao nhau theo khoảng nửa mở [start_time, end_time); chạm mép không trùng.
// Cả hai là giờ địa phương Asia/Ho_Chi_Minh (D-21) nên so trực tiếp.
function overlapsEvaluatedSlot(alias) {
  return `${alias}.date = s.date and ${alias}.start_time < s.end_time and s.start_time < ${alias}.end_time`;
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

module.exports = {
  findTopCandidate,
  hasPendingForSlot,
  isCandidateStillValid,
  isWithinLeadTime,
  insertPending,
};
