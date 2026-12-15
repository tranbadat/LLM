const { pool } = require("./pool");

async function migrate() {
  await pool.query(`
    create table if not exists patients (
      id serial primary key,
      name varchar(150) not null,
      phone varchar(30) not null
    );

    create table if not exists users (
      id serial primary key,
      name varchar(150) not null,
      email varchar(150) unique not null,
      demo_password varchar(80) not null default 'demo123',
      role varchar(20) not null check (role in ('patient', 'staff')),
      patient_id integer references patients(id)
    );

    alter table users add column if not exists demo_password varchar(80) not null default 'demo123';

    create table if not exists specializations (
      id serial primary key,
      name varchar(120) unique not null
    );

    create table if not exists doctors (
      id serial primary key,
      name varchar(150) not null,
      title varchar(150) not null,
      room varchar(50) not null,
      specialization_id integer not null references specializations(id)
    );

    create table if not exists slots (
      id serial primary key,
      doctor_id integer not null references doctors(id),
      date date not null,
      start_time time not null,
      end_time time not null,
      status varchar(20) not null default 'available' check (status in ('available', 'booked'))
    );

    create table if not exists appointments (
      id serial primary key,
      patient_id integer not null references patients(id),
      slot_id integer not null references slots(id),
      status varchar(20) not null default 'booked' check (status in ('booked', 'confirmed', 'cancelled')),
      type varchar(20) not null default 'in_person' check (type in ('in_person', 'online')),
      created_at timestamptz not null default now()
    );

    create unique index if not exists one_active_appointment_per_slot
      on appointments(slot_id)
      where status in ('booked', 'confirmed');

    -- ENT-01 Mục chờ (US-01, BR-02, BR-04).
    create table if not exists waiting_list_entries (
      id serial primary key,
      patient_id integer not null references patients(id),
      specialization_id integer not null references specializations(id),
      doctor_id integer references doctors(id),
      priority varchar(10) not null check (priority in ('urgent', 'high', 'normal')),
      status varchar(20) not null default 'active' check (status in ('active', 'fulfilled', 'removed')),
      created_at timestamptz not null default now(),
      closed_at timestamptz,
      constraint waiting_list_entries_closed_at_check check ((status = 'active') = (closed_at is null))
    );

    -- BR-02 (D-20): lớp phòng thủ cuối khi thêm đồng thời (AC-1.4, Nguyên tắc V).
    create unique index if not exists one_active_entry_per_patient_specialty
      on waiting_list_entries(patient_id, specialization_id)
      where status = 'active';

    create index if not exists waiting_list_entries_active_spec_idx
      on waiting_list_entries(specialization_id, created_at, id)
      where status = 'active';

    -- ENT-02 Đề xuất lịch hẹn (D-24): thực thể độc lập, không phải trạng thái của appointments.
    -- patient_id sao chép từ mục chờ lúc tạo (BR-14, BR-03 e, f); expires_at = created_at + OFFER_TTL_MINUTES (BR-06).
    create table if not exists appointment_offers (
      id serial primary key,
      slot_id integer not null references slots(id),
      waiting_list_entry_id integer not null references waiting_list_entries(id),
      patient_id integer not null references patients(id),
      status varchar(20) not null default 'pending'
        check (status in ('pending', 'accepted', 'declined', 'expired', 'superseded')),
      superseded_reason varchar(20) check (superseded_reason in ('slot_taken', 'entry_removed')),
      created_at timestamptz not null default now(),
      expires_at timestamptz not null,
      closed_at timestamptz,
      appointment_id integer references appointments(id),
      -- D-35: nguyên nhân có khi và chỉ khi superseded.
      constraint appointment_offers_superseded_reason_status_check
        check ((status = 'superseded') = (superseded_reason is not null)),
      -- BR-07: lịch hẹn có khi và chỉ khi accepted.
      constraint appointment_offers_appointment_id_check
        check ((status = 'accepted') = (appointment_id is not null)),
      constraint appointment_offers_closed_at_check check ((status = 'pending') = (closed_at is null)),
      constraint appointment_offers_expires_at_check check (expires_at > created_at)
    );

    -- BR-05 a (D-16), BR-05 b (D-25): lớp phòng thủ cuối của I-W1, I-W2 (AC-2.11, AC-2.14, Nguyên tắc V).
    create unique index if not exists one_pending_offer_per_slot
      on appointment_offers(slot_id)
      where status = 'pending';

    create unique index if not exists one_pending_offer_per_entry
      on appointment_offers(waiting_list_entry_id)
      where status = 'pending';

    -- BR-11 (danh sách của bệnh nhân), BR-03 f (đề xuất pending trùng giờ của bệnh nhân).
    create index if not exists appointment_offers_patient_idx
      on appointment_offers(patient_id, created_at desc, id desc);

    -- BR-09: lượt quét hết hạn.
    create index if not exists appointment_offers_pending_expiry_idx
      on appointment_offers(expires_at)
      where status = 'pending';

    -- BR-03 e theo bệnh nhân (D-38, D-39).
    create index if not exists appointment_offers_slot_patient_idx
      on appointment_offers(slot_id, patient_id);

    -- CR-01 (bước 23, Human 2026-12-15): kiểm trùng giờ của Engine (BR-03 d) và khi chấp nhận (FR-027) tìm lịch hẹn
    -- đang hoạt động của bệnh nhân và slot cùng ngày; không có hai chỉ mục này thì mỗi lần kiểm quét cả bảng slots.
    create index if not exists slots_date_idx
      on slots(date);

    create index if not exists appointments_active_patient_idx
      on appointments(patient_id)
      where status in ('booked', 'confirmed');

  `);
}

if (require.main === module) {
  migrate()
    .then(() => pool.end())
    .catch((error) => {
      console.error(error);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { migrate };
