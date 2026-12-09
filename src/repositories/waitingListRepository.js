const { query } = require("../db/pool");

// Hạng ưu tiên BR-04 (D-03): urgent = 1, high = 2, normal = 3; tính trong truy vấn, không lưu cột.
const PRIORITY_RANK = `case w.priority when 'urgent' then 1 when 'high' then 2 when 'normal' then 3 end`;

// D3-22: sắp xếp tên chuyên khoa theo bảng chữ cái tiếng Việt (collation ICU có sẵn trong PostgreSQL 16).
// Chỉ áp dụng cho danh sách chờ (API-02); các endpoint hiện có giữ nguyên thứ tự (Nguyên tắc I).
const VIETNAMESE_COLLATION = `"vi-x-icu"`;

// pendingOffer luôn null trong CT-01 (D3-03): bảng appointment_offers (ENT-02) thuộc task Offer Engine.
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
      null as "pendingOffer"
    from waiting_list_entries w
    join patients p on p.id = w.patient_id
    join specializations sp on sp.id = w.specialization_id
    left join doctors d on d.id = w.doctor_id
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

module.exports = {
  entrySelect,
  findPatientById,
  findDetailedById,
  list,
  create,
};
