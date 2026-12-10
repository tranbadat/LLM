const { query } = require("../db/pool");
const { REMAINING_SECONDS_SQL } = require("./offerRemainingSeconds");

// Hạng ưu tiên BR-04 (D-03): urgent = 1, high = 2, normal = 3; tính trong truy vấn, không lưu cột.
const PRIORITY_RANK = `case w.priority when 'urgent' then 1 when 'high' then 2 when 'normal' then 3 end`;

// D3-22: sắp xếp tên chuyên khoa theo bảng chữ cái tiếng Việt (collation ICU có sẵn trong PostgreSQL 16).
// Chỉ áp dụng cho danh sách chờ (API-02); các endpoint hiện có giữ nguyên thứ tự (Nguyên tắc I).
const VIETNAMESE_COLLATION = `"vi-x-icu"`;

// T104 (AC-5.1; BR-14; FR-022; D-13, D-36; gỡ ranh giới D3-03 của CT-01): đề xuất pending hiện tại của mục, tối đa một
// nhờ chỉ mục one_pending_offer_per_entry (BR-05, D-25); không trả lịch sử đề xuất (D-13). expiresAt theo ISO 8601 UTC
// có phần nghìn giây như đối tượng Đề xuất (contracts/README.md); remainingSeconds dùng chung định nghĩa với offerSelect.
const ISO_UTC_FORMAT = `'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'`;
const PENDING_OFFER_JOIN = `
    left join lateral (
      select json_build_object(
        'id', o.id,
        'slotId', o.slot_id,
        'doctorName', od.name,
        'date', to_char(os.date, 'YYYY-MM-DD'),
        'startTime', to_char(os.start_time, 'HH24:MI'),
        'endTime', to_char(os.end_time, 'HH24:MI'),
        'expiresAt', to_char(o.expires_at at time zone 'UTC', ${ISO_UTC_FORMAT}),
        'remainingSeconds', ${REMAINING_SECONDS_SQL}
      ) as offer
      from appointment_offers o
      join slots os on os.id = o.slot_id
      join doctors od on od.id = os.doctor_id
      where o.waiting_list_entry_id = w.id and o.status = 'pending'
    ) pending_offer on true`;

function entrySelect(where = "") {
  return `
    select
      w.id,
      w.patient_id as "patientId",
      p.name as "patientName",
      p.phone as "patientPhone",
      w.specialization_id as "specializationId",
      sp.name as specialization,
      w.doctor_id as "doctorId",
      d.name as "doctorName",
      w.priority,
      w.status,
      w.created_at as "createdAt",
      pending_offer.offer as "pendingOffer"
    from waiting_list_entries w
    join patients p on p.id = w.patient_id
    join specializations sp on sp.id = w.specialization_id
    left join doctors d on d.id = w.doctor_id
    ${PENDING_OFFER_JOIN}
    ${where}
    order by sp.name collate ${VIETNAMESE_COLLATION}, ${PRIORITY_RANK}, w.created_at, w.id
  `;
}

async function findPatientById(id) {
  const rows = await query("select id, name from patients where id = $1", [id]);
  return rows[0] || null;
}

async function findDetailedById(id) {
  const rows = await query(entrySelect("where w.id = $1"), [id]);
  return rows[0] || null;
}

async function list({ status, specializationId }) {
  const params = [status];
  const filters = ["w.status = $1"];
  if (specializationId) {
    params.push(specializationId);
    filters.push(`w.specialization_id = $${params.length}`);
  }
  return query(entrySelect(`where ${filters.join(" and ")}`), params);
}

// Không đọc trước để kiểm tra trùng: chỉ mục one_active_entry_per_patient_specialty quyết định (BR-02).
async function create({ patientId, specializationId, doctorId, priority }) {
  const rows = await query(
    `insert into waiting_list_entries (patient_id, specialization_id, doctor_id, priority)
     values ($1, $2, $3, $4)
     returning id`,
    [patientId, specializationId, doctorId, priority],
  );
  return findDetailedById(rows[0].id);
}

// R-05 bước 5, R-13: khóa dòng bệnh nhân trong giao dịch của người gọi (Engine, chấp nhận, gỡ mục chờ), theo thứ tự
// khóa toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ. Chặn hai giao dịch tạo hai đề xuất trùng giờ cho một
// bệnh nhân (BR-03 f, BR-15). Đặt ở đây vì chưa có repository riêng cho patients (AI đề xuất, T039).
async function lockPatientForUpdate(client, patientId) {
  const result = await client.query("select id from patients where id = $1 for update", [patientId]);
  return result.rows[0] || null;
}

// R-05 bước 5, I-W6: khóa dòng mục chờ để kiểm lại trạng thái trong cùng giao dịch.
async function lockEntryForUpdate(client, entryId) {
  const result = await client.query(
    `select id, patient_id as "patientId", status from waiting_list_entries where id = $1 for update`,
    [entryId],
  );
  return result.rows[0] || null;
}

// T065 (BR-07, I-W5, I-W6): mục chờ active -> fulfilled khi chấp nhận đề xuất, ghi closed_at theo CHECK của ENT-01;
// câu lệnh có điều kiện (Nguyên tắc V), trả số dòng đã đổi để service hoàn tác khi mục vừa bị gỡ.
async function markFulfilled(client, entryId) {
  const result = await client.query(
    `update waiting_list_entries set status = 'fulfilled', closed_at = now()
     where id = $1 and status = 'active'`,
    [entryId],
  );
  return result.rowCount;
}

// T116 (API-03; F-W6): bệnh nhân và trạng thái của mục chờ, đọc bằng kết nối của người gọi; null nếu không tồn tại.
async function findStatusById(client, entryId) {
  const result = await client.query(
    `select id, patient_id as "patientId", status from waiting_list_entries where id = $1`,
    [entryId],
  );
  return result.rows[0] || null;
}

// T116 (BR-02, FR-023; Nguyên tắc V): mục chờ active -> removed, ghi closed_at theo CHECK của ENT-01; câu lệnh có điều
// kiện, trả số dòng đã đổi để service phân biệt không tồn tại (404) và không còn active (409).
async function markRemoved(client, entryId) {
  const result = await client.query(
    `update waiting_list_entries set status = 'removed', closed_at = now()
     where id = $1 and status = 'active'`,
    [entryId],
  );
  return result.rowCount;
}

module.exports = {
  PRIORITY_RANK,
  entrySelect,
  findPatientById,
  findDetailedById,
  list,
  create,
  lockPatientForUpdate,
  lockEntryForUpdate,
  markFulfilled,
  findStatusById,
  markRemoved,
};
