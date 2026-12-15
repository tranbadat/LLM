// Kiểm thử lược đồ ENT-02 appointment_offers (T009; data-model.md mục 3, 6; research R-12).
// I-W1, I-W2 được bảo đảm ở tầng CSDL bằng hai chỉ mục duy nhất từng phần; các CHECK giữ vòng đời trạng thái nhất
// quán (BR-05, BR-06, BR-07; D-16, D-25, D-35). Dòng sai được chèn bằng SQL thô, mỗi dòng chỉ phạm một ràng buộc.
const test = require("node:test");
const assert = require("node:assert/strict");
const { migrate } = require("../src/db/migrate");
const { resetData } = require("../src/db/seed");
const {
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  pool,
  useIntegrationHooks,
  addEntry,
  createSlotAt,
  insertOffer,
} = require("./helpers/offerFixtures");

const UNIQUE_VIOLATION = "23505";
const CHECK_VIOLATION = "23514";
const FUTURE_DAYS = 3;
// Lịch hẹn 1 của dữ liệu mẫu (An, slot 2): dùng làm appointment_id hợp lệ cho đề xuất accepted.
const SEED_APPOINTMENT_ID = 1;
const ONE_MINUTE_MS = 60 * 1000;
const TTL_MS = 15 * ONE_MINUTE_MS;

useIntegrationHooks(test);

async function createSlotAndEntries() {
  const slot = await createSlotAt({
    doctorId: DOCTORS.HUNG_TIM_MACH,
    daysAhead: FUTURE_DAYS,
    startTime: "09:00",
    endTime: "09:30",
  });
  const otherSlot = await createSlotAt({
    doctorId: DOCTORS.HUNG_TIM_MACH,
    daysAhead: FUTURE_DAYS,
    startTime: "10:00",
    endTime: "10:30",
  });
  const an = await addEntry({ patientId: PATIENTS.AN, specializationId: SPECIALIZATIONS.TIM_MACH, priority: "urgent" });
  const huy = await addEntry({ patientId: PATIENTS.HUY, specializationId: SPECIALIZATIONS.TIM_MACH, priority: "normal" });
  return { slot, otherSlot, an, huy };
}

// Dòng hợp lệ mặc định là một đề xuất đã từ chối; mỗi ca chỉ ghi đè các cột cần làm sai.
function insertRaw(base, overrides = {}) {
  const now = Date.now();
  const row = {
    status: "declined",
    supersededReason: null,
    appointmentId: null,
    createdAt: new Date(now - ONE_MINUTE_MS),
    expiresAt: new Date(now - ONE_MINUTE_MS + TTL_MS),
    closedAt: new Date(now),
    ...overrides,
  };
  return pool.query(
    `insert into appointment_offers
       (slot_id, waiting_list_entry_id, patient_id, status, superseded_reason, appointment_id,
        created_at, expires_at, closed_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     returning id`,
    [base.slotId, base.entryId, base.patientId, row.status, row.supersededReason, row.appointmentId,
      row.createdAt, row.expiresAt, row.closedAt],
  );
}

function isViolation(code, constraint) {
  return (error) => {
    assert.equal(error.code, code);
    if (constraint) assert.equal(error.constraint, constraint);
    return true;
  };
}

async function countOffers() {
  const result = await pool.query("select count(*)::int as count from appointment_offers");
  return result.rows[0].count;
}

test("R-12 migrate() runs twice without error and creates appointment_offers", async () => {
  await migrate();
  await migrate();

  const result = await pool.query("select to_regclass('public.appointment_offers') as name");
  assert.equal(result.rows[0].name, "appointment_offers");
});

test("I-W1 BR-05 a a second pending offer for the same slot is blocked by one_pending_offer_per_slot", async () => {
  const { slot, an, huy } = await createSlotAndEntries();
  await insertOffer({ slotId: slot.id, entryId: an.id, patientId: PATIENTS.AN });

  await assert.rejects(
    insertOffer({ slotId: slot.id, entryId: huy.id, patientId: PATIENTS.HUY }),
    isViolation(UNIQUE_VIOLATION, "one_pending_offer_per_slot"),
  );
  // Chỉ mục từng phần: đề xuất đã kết thúc của cùng slot không bị chặn.
  await insertOffer({ slotId: slot.id, entryId: huy.id, patientId: PATIENTS.HUY, status: "declined" });
  assert.equal(await countOffers(), 2);
});

test("I-W2 BR-05 b a second pending offer for the same entry is blocked by one_pending_offer_per_entry", async () => {
  const { slot, otherSlot, an } = await createSlotAndEntries();
  await insertOffer({ slotId: slot.id, entryId: an.id, patientId: PATIENTS.AN });

  await assert.rejects(
    insertOffer({ slotId: otherSlot.id, entryId: an.id, patientId: PATIENTS.AN }),
    isViolation(UNIQUE_VIOLATION, "one_pending_offer_per_entry"),
  );
  await insertOffer({ slotId: otherSlot.id, entryId: an.id, patientId: PATIENTS.AN, status: "expired" });
  assert.equal(await countOffers(), 2);
});

test("data-model ENT-02 CHECK constraints reject rows with an inconsistent lifecycle", async () => {
  const { slot, an } = await createSlotAndEntries();
  const base = { slotId: slot.id, entryId: an.id, patientId: PATIENTS.AN };
  const now = new Date();
  const invalidRows = [
    ["status outside the five values", { status: "cancelled" }],
    ["superseded without a reason", { status: "superseded" }],
    ["superseded with an unknown reason", { status: "superseded", supersededReason: "other" }],
    ["a reason on a non-superseded offer", { supersededReason: "slot_taken" }],
    ["accepted without an appointment", { status: "accepted" }],
    ["an appointment on a non-accepted offer", { appointmentId: SEED_APPOINTMENT_ID }],
    ["pending with closed_at", { status: "pending" }],
    ["a closed offer without closed_at", { closedAt: null }],
    ["expires_at equal to created_at", { createdAt: now, expiresAt: now }],
    ["expires_at before created_at", { createdAt: now, expiresAt: new Date(now.getTime() - ONE_MINUTE_MS) }],
  ];

  for (const [label, overrides] of invalidRows) {
    await assert.rejects(insertRaw(base, overrides), isViolation(CHECK_VIOLATION), label);
  }
  assert.equal(await countOffers(), 0);
});

test("data-model ENT-02 CHECK constraints accept every consistent terminal and pending state", async () => {
  const { slot, an } = await createSlotAndEntries();
  const base = { slotId: slot.id, entryId: an.id, patientId: PATIENTS.AN };
  const validRows = [
    { status: "declined" },
    { status: "expired" },
    { status: "superseded", supersededReason: "slot_taken" },
    { status: "superseded", supersededReason: "entry_removed" },
    { status: "accepted", appointmentId: SEED_APPOINTMENT_ID },
    { status: "pending", closedAt: null },
  ];

  for (const overrides of validRows) {
    await insertRaw(base, overrides);
  }
  assert.equal(await countOffers(), validRows.length);
});

test("R-12 resetData() empties appointment_offers", async () => {
  const { slot, an } = await createSlotAndEntries();
  await insertOffer({ slotId: slot.id, entryId: an.id, patientId: PATIENTS.AN });
  assert.equal(await countOffers(), 1);

  await resetData();

  assert.equal(await countOffers(), 0);
});

// CR-01 (bước 23, Human duyệt sửa ngày 2026-12-15): kiểm trùng giờ (BR-03 d của Engine, FR-027 khi chấp nhận) lọc theo
// lịch hẹn đang hoạt động của một bệnh nhân và slot cùng ngày; thiếu hai chỉ mục này thì mỗi lần Engine chạy quét cả
// bảng slots trong lúc giữ khóa slot.
test("CR-01 BR-03 d FR-027 migrate() creates the indexes used by the overlap checks", async () => {
  await migrate();
  await migrate();

  const result = await pool.query(
    `select indexname, indexdef from pg_indexes
     where schemaname = 'public' and indexname in ('slots_date_idx', 'appointments_active_patient_idx')
     order by indexname`,
  );
  const byName = Object.fromEntries(result.rows.map((row) => [row.indexname, row.indexdef]));

  assert.match(byName.slots_date_idx ?? "", /ON public\.slots USING btree \(date\)$/);
  assert.match(
    byName.appointments_active_patient_idx ?? "",
    /ON public\.appointments USING btree \(patient_id\) WHERE .*'booked'.*'confirmed'/,
  );
});
