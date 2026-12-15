# Data Model: Quản lý linh hoạt danh sách chờ

**Feature**: `001-waiting-list` | **Date**: 2026-11-25 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

**Người thực hiện**: Trần Bá Đạt - MSSV 20252129M - Cá nhân - IT5433, Day 2 (WB-2)

**Nguồn**: thực thể và vòng đời trạng thái do Human quyết định (D-02, D-16, D-17, D-20, D-24, D-25, D-26,
D-27, D-28, D-29, D-30, D-31, D-33, D-34, D-35; phiên 2026-12-09: D-38, D-39 cho điều kiện (e) của BR-03 tính theo
bệnh nhân và chỉ đếm `declined`, `expired`; D-40 cho mục chờ chỉ định bác sĩ không còn slot vẫn giữ `active`; D-46
cho việc chặn chấp nhận slot đã bắt đầu; trạng thái mục chờ và đề xuất theo danh mục đã chốt). Tên cột, kiểu dữ liệu, chỉ mục và ràng buộc kiểm tra là
**AI đề xuất** (không có mã quyết định riêng; đã hiện thực ở `src/db/migrate.js`, Human rà diff ở checkpoint T042 của
`tasks.md`); riêng hai chỉ mục kiểm trùng giờ là Human quyết định (CR-01, 2026-12-15). Mã `ENT-xx` là của tính năng mới; `HT-ENT-xx` là bảng hiện có.

## 1. Tổng quan thay đổi

| Bảng | Loại thay đổi | Ghi chú |
| --- | --- | --- |
| `waiting_list_entries` (ENT-01) | THÊM | Mục chờ |
| `appointment_offers` (ENT-02) | THÊM | Đề xuất lịch hẹn, thực thể độc lập (D-24) |
| `patients`, `users`, `specializations`, `doctors`, `slots`, `appointments` (HT-ENT-01 đến 06) | KHÔNG đổi cột, không đổi ràng buộc | `slots.status` giữ hai giá trị `available`, `booked` (D-18) |
| `appointments`, `slots` | THÊM chỉ mục: `appointments_active_patient_idx` trên `appointments(patient_id)` với điều kiện `status in ('booked', 'confirmed')`; `slots_date_idx` trên `slots(date)` | Không đổi hành vi; phục vụ kiểm tra trùng giờ (HT-GAP-15, D-31, FR-027). Human quyết định sửa ngay ở bước 23 (CR-01, 2026-12-15; `bai-nop/day3/04-code-review-report.md`) |

Migration: bổ sung vào `src/db/migrate.js` bằng `create table if not exists` và
`create [unique] index if not exists`, chạy lại nhiều lần không lỗi. `resetData()` của `src/db/seed.js`
thêm hai bảng mới vào lệnh `truncate`. Không có dữ liệu mẫu cho hai bảng mới.

## 2. ENT-01 `waiting_list_entries` - Mục chờ

| Cột | Kiểu | Null | Mặc định | Ghi chú |
| --- | --- | :---: | --- | --- |
| `id` | serial | không | | Khóa chính; tiêu chí phụ cuối cùng của thứ tự chọn (BR-04) |
| `patient_id` | integer | không | | Khóa ngoại tới `patients` |
| `specialization_id` | integer | không | | Khóa ngoại tới `specializations` (BR-03 b) |
| `doctor_id` | integer | có | | Khóa ngoại tới `doctors`; rỗng là không chỉ định bác sĩ (BR-03 c) |
| `priority` | varchar(10) | không | | CHECK thuộc `urgent`, `high`, `normal` (BR-02, D-02) |
| `status` | varchar(20) | không | `'active'` | CHECK thuộc `active`, `fulfilled`, `removed` |
| `created_at` | timestamptz | không | `now()` | Thời điểm vào danh sách chờ (BR-04, D-03) |
| `closed_at` | timestamptz | có | | Thời điểm chuyển `fulfilled` hoặc `removed` |

**Ràng buộc và chỉ mục**

| Tên | Định nghĩa | Bảo vệ |
| --- | --- | --- |
| `one_active_entry_per_patient_specialty` | Chỉ mục duy nhất từng phần trên `(patient_id, specialization_id)` với điều kiện `status = 'active'` | BR-02 (D-20); lớp phòng thủ cuối khi thêm đồng thời (AC-1.4, Nguyên tắc V) |
| `waiting_list_entries_active_spec_idx` | Chỉ mục trên `(specialization_id, created_at, id)` với điều kiện `status = 'active'` | Truy vấn chọn ứng viên (BR-03, BR-04) |
| CHECK `closed_at` | `status = 'active'` khi và chỉ khi `closed_at` rỗng | Nhất quán vòng đời |

**Quy tắc kiểm tra ở tầng service** (FR-003, AC-1.5, AC-1.6): đủ `patientId`, `specializationId`,
`priority`; `priority` thuộc ba giá trị (không đổi âm thầm); bệnh nhân, chuyên khoa tồn tại; nếu có
`doctorId` thì bác sĩ tồn tại và `doctors.specialization_id` bằng `specialization_id` của mục chờ.

**Hạng ưu tiên dùng để sắp xếp** (BR-04): `urgent` = 1, `high` = 2, `normal` = 3, tính bằng biểu thức
`case` trong truy vấn; không lưu thành cột riêng.

## 3. ENT-02 `appointment_offers` - Đề xuất lịch hẹn

Thực thể độc lập, không phải một trạng thái của `appointments` (D-24).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
| --- | --- | :---: | --- | --- |
| `id` | serial | không | | Khóa chính |
| `slot_id` | integer | không | | Khóa ngoại tới `slots` |
| `waiting_list_entry_id` | integer | không | | Khóa ngoại tới `waiting_list_entries` |
| `patient_id` | integer | không | | Khóa ngoại tới `patients`; sao chép từ mục chờ lúc tạo, phục vụ kiểm tra quyền sở hữu (BR-14) và luật trùng giờ, không bao giờ đổi |
| `status` | varchar(20) | không | `'pending'` | CHECK thuộc `pending`, `accepted`, `declined`, `expired`, `superseded` |
| `superseded_reason` | varchar(20) | có | | CHECK thuộc `slot_taken`, `entry_removed`; có giá trị khi và chỉ khi `status = 'superseded'`. Nguyên nhân để hiển thị thông báo theo D-35: `slot_taken` (slot đã có chủ, D-18, D-34) là "Khung giờ không còn khả dụng", `entry_removed` (mục chờ bị gỡ, D-29) là "Đề xuất không còn hiệu lực". Cột thêm sau rà soát độc lập Activity 2 (AI đề xuất, Human chấp nhận) |
| `created_at` | timestamptz | không | `now()` | Thời điểm tạo; danh sách của bệnh nhân sắp giảm dần theo cột này (BR-11) |
| `expires_at` | timestamptz | không | | `created_at` cộng `OFFER_TTL_MINUTES` (BR-06), giá trị cấu hình là số nguyên 1 đến 29 phút, mặc định 15 (D-33); CHECK `expires_at > created_at` |
| `closed_at` | timestamptz | có | | Thời điểm rời `pending` |
| `appointment_id` | integer | có | | Khóa ngoại tới `appointments`; có giá trị khi và chỉ khi `status = 'accepted'` (BR-07) |

**Ràng buộc và chỉ mục**

| Tên | Định nghĩa | Bảo vệ |
| --- | --- | --- |
| `one_pending_offer_per_slot` | Chỉ mục duy nhất từng phần trên `(slot_id)` với điều kiện `status = 'pending'` | BR-05 a (D-16); AC-2.11, AC-4.7 |
| `one_pending_offer_per_entry` | Chỉ mục duy nhất từng phần trên `(waiting_list_entry_id)` với điều kiện `status = 'pending'` | BR-05 b (D-25); AC-2.14 |
| `appointment_offers_patient_idx` | Chỉ mục trên `(patient_id, created_at desc, id desc)` | Danh sách đề xuất của bệnh nhân (BR-11), luật trùng giờ BR-03 f |
| `appointment_offers_pending_expiry_idx` | Chỉ mục trên `(expires_at)` với điều kiện `status = 'pending'` | Lượt quét hết hạn (BR-09) |
| `appointment_offers_slot_patient_idx` | Chỉ mục trên `(slot_id, patient_id)` | Loại bệnh nhân đã từ chối hoặc để hết hạn chính slot đó (BR-03 e): tra theo `patient_id`, không theo mục chờ, nên mục chờ gỡ rồi thêm lại vẫn bị loại (Human D-38); chỉ đếm đề xuất `declined`, `expired`, đề xuất `superseded` không loại (Human D-39) |
| CHECK `appointment_id` | `status = 'accepted'` khi và chỉ khi `appointment_id` có giá trị | Nhất quán BR-07 |
| CHECK `superseded_reason` | `status = 'superseded'` khi và chỉ khi `superseded_reason` có giá trị | D-35 |
| CHECK `closed_at` | `status = 'pending'` khi và chỉ khi `closed_at` rỗng | Nhất quán vòng đời |

## 4. Quan hệ

```mermaid
erDiagram
    PATIENTS ||--o{ WAITING_LIST_ENTRIES : "có mục chờ (tối đa 1 active mỗi chuyên khoa)"
    SPECIALIZATIONS ||--o{ WAITING_LIST_ENTRIES : "chuyên khoa chờ"
    DOCTORS |o--o{ WAITING_LIST_ENTRIES : "bác sĩ chỉ định (tùy chọn)"
    WAITING_LIST_ENTRIES ||--o{ APPOINTMENT_OFFERS : "nhận đề xuất (tối đa 1 pending)"
    SLOTS ||--o{ APPOINTMENT_OFFERS : "được đề xuất (tối đa 1 pending)"
    PATIENTS ||--o{ APPOINTMENT_OFFERS : "chủ sở hữu"
    APPOINTMENTS |o--o| APPOINTMENT_OFFERS : "lịch tạo ra khi accepted"
```

## 5. Vòng đời trạng thái

### 5.1 Đề xuất (`appointment_offers.status`)

```mermaid
stateDiagram-v2
    [*] --> pending : Engine tạo (BR-01, BR-03, BR-04, BR-05, BR-16)
    pending --> accepted : bệnh nhân chấp nhận trước hạn (BR-07)
    pending --> declined : bệnh nhân từ chối trước hạn (BR-08)
    pending --> expired : lượt quét, quá hạn (BR-09)
    pending --> superseded : slot đã bị giữ trước (BR-10)
    accepted --> [*]
    declined --> [*]
    expired --> [*]
    superseded --> [*]
```

| Chuyển | Ai gây ra | Điều kiện | Cơ chế (Nguyên tắc V) | Sau đó |
| --- | --- | --- | --- | --- |
| tạo `pending` | Offer Engine | Slot `available`, đủ lead time, slot và mục chờ chưa có `pending`, ứng viên đầu tiên còn lại hợp lệ | Giao dịch theo thứ tự khóa toàn cục: khóa slot, rồi vòng lặp ứng viên khóa dòng bệnh nhân, khóa mục chờ `for update`, kiểm lại mục `active`, chưa có `pending`, BR-03 (d), (f); không đạt thì xét người kế tiếp; chèn với `on conflict do nothing` trên `one_pending_offer_per_entry` (không chèn được thì xét người kế tiếp), vướng `one_pending_offer_per_slot` thì dừng (research R-05) | Bệnh nhân thấy ở lần polling kế tiếp |
| `pending` -> `accepted` | Bệnh nhân (chủ sở hữu) | Có `type` hợp lệ `in_person` hoặc `online` (D-26); khi đọc lại `for update` đề xuất vẫn `pending` và `expires_at > now()`; slot `available`; bệnh nhân không có lịch hẹn đang hoạt động trùng giờ theo mục 6 (D-27); mục chờ còn `active`; giờ bắt đầu slot chưa qua (D-46) | Giao dịch theo thứ tự slot -> bệnh nhân -> đề xuất -> mục chờ: khóa slot, khóa dòng bệnh nhân, đọc lại đề xuất `for update` (không còn `pending` thì 409 trước khi xét slot), kiểm tra lại trùng giờ, tạo lịch hẹn với `type` đã chọn, slot `booked`, cập nhật đề xuất có điều kiện `status = 'pending' and expires_at > now()` kèm `appointment_id`, `closed_at` trong cùng một câu (CHECK không hoãn được; `/speckit-analyze` I1), mục chờ `active` -> `fulfilled` có điều kiện; mọi câu lệnh có điều kiện phải đổi đúng 1 dòng, 0 dòng thì `rollback` và 409 `Đề xuất không còn hiệu lực` | Không có xét người kế tiếp. Thiếu hoặc sai `type`, hoặc trùng giờ: không chuyển trạng thái, đề xuất giữ `pending` |
| `pending` -> `declined` | Bệnh nhân (chủ sở hữu) | Đề xuất `pending`, `expires_at > now()` (kiểm trước khi khóa) và slot còn `available` | Giao dịch: khóa slot, đọc lại đề xuất `for update`, cập nhật có điều kiện, kiểm số dòng đã đổi | Sau commit, Engine xét người kế tiếp cho slot. Slot không còn `available` (đề xuất còn `pending`, còn hạn): chuyển `superseded` (`slot_taken`) thay vì `declined` và trả 409 (D-34) |
| `pending` -> `expired` | Sweeper | `expires_at <= now()` và slot còn `available` | Trong một giao dịch ngắn riêng (có `lock_timeout`), chạy sau bước `superseded` của cùng lượt quét: khóa trước các slot còn `available` có đề xuất `pending` quá hạn bằng `for update skip locked` theo thứ tự mã slot, slot đang bị giữ để lượt sau (Human D-51), rồi cập nhật có điều kiện hàng loạt các đề xuất của đúng các slot đã khóa, trả về dòng đã đổi; Engine chỉ được gọi sau khi giao dịch này commit | Engine xét người kế tiếp cho từng slot. Slot không còn `available`: đã chuyển `superseded` ở bước trước, không tạo đề xuất mới (D-34) |
| `pending` -> `superseded` | Sweeper (bước đầu của mỗi lượt quét), hoặc thao tác chấp nhận hay từ chối của bệnh nhân khi thấy slot `booked` | Slot không còn `available` (D-18); thời điểm phát hiện do **Human quyết định D-34**: chậm nhất ở lượt quét kế tiếp (tối đa 60 giây với chu kỳ quét mặc định, D-41) hoặc ngay khi bệnh nhân chấp nhận hoặc từ chối | Cập nhật có điều kiện, ghi `superseded_reason = 'slot_taken'`; ở lượt quét là một giao dịch ngắn riêng, khóa trước các slot không còn `available` có đề xuất `pending` bằng `for update skip locked` theo thứ tự mã slot rồi mới đổi đề xuất (Human D-51); trong thao tác chấp nhận hoặc từ chối (chỉ khi đề xuất còn `pending`, còn hạn) được commit trước khi trả lỗi 409 `Khung giờ không còn khả dụng` | Không xét người kế tiếp (slot đã có chủ); mục chờ giữ `active`; đề xuất vẫn hiển thị trong danh sách đề xuất của bệnh nhân với trạng thái "Khung giờ không còn khả dụng", không còn thao tác phản hồi (D-34, D-35) |
| `pending` -> `superseded` | Nhân viên gỡ mục chờ (D-29) | Mục chờ của đề xuất chuyển `active` -> `removed` | Cùng giao dịch gỡ theo thứ tự khóa toàn cục: khóa slot của đề xuất, khóa dòng bệnh nhân, đọc lại đề xuất `for update`, cập nhật có điều kiện đề xuất (`superseded_reason = 'entry_removed'`) rồi mới cập nhật mục chờ | Sau commit, Engine xét người kế tiếp cho slot (lý do `entry_removed`); bệnh nhân thấy "Đề xuất không còn hiệu lực", không còn thao tác phản hồi (D-35) |

### 5.2 Mục chờ (`waiting_list_entries.status`)

```mermaid
stateDiagram-v2
    [*] --> active : nhân viên thêm (BR-02)
    active --> fulfilled : bệnh nhân chấp nhận đề xuất (BR-07)
    active --> removed : nhân viên gỡ (Could Have, D-29)
    fulfilled --> [*]
    removed --> [*]
```

`fulfilled` và `removed` là trạng thái cuối. Bệnh nhân có mục `fulfilled` hoặc `removed` có thể được
nhân viên thêm một mục `active` mới cho cùng chuyên khoa. Mục `active` không đổi trạng thái khi đề xuất của
nó `declined`, `expired` hoặc `superseded` (D-08, D-09, D-18), và không đổi khi bệnh nhân tự đặt lịch trực
tiếp (D-28). Không có chuyển trạng thái nào sửa `priority` hay `doctor_id` của mục chờ (D-30): hai cột này
chỉ được ghi khi thêm; muốn đổi thì gỡ rồi thêm mục mới.

**Thứ tự khóa toàn cục** (rà soát độc lập Activity 2): slot -> bệnh nhân -> đề xuất -> mục chờ; mỗi luồng chỉ lấy
một dãy con theo đúng thứ tự (research R-05, R-13).

### 5.3 Slot và lịch hẹn (hiện có)

Không thêm trạng thái. Đường đổi `slots.status` mới duy nhất là `available` -> `booked` khi chấp nhận đề
xuất, nằm trong giao dịch có khóa dòng (Nguyên tắc V). Nhánh mở lại slot hiện có được đưa vào giao dịch
(research R-04); nhánh chặn giờ cũng vậy (Human D-37). Lịch hẹn tạo từ đề xuất có `status = 'booked'` và đi theo vòng đời HT-ENT-06.

## 6. Bất biến

| Mã | Bất biến | Cơ chế |
| --- | --- | --- |
| I-W1 | Mỗi slot có tối đa một đề xuất `pending` | `one_pending_offer_per_slot` |
| I-W2 | Mỗi mục chờ có tối đa một đề xuất `pending` | `one_pending_offer_per_entry` |
| I-W3 | Mỗi bệnh nhân có tối đa một mục chờ `active` mỗi chuyên khoa | `one_active_entry_per_patient_specialty` |
| I-W4 | Đề xuất `accepted` có đúng một lịch hẹn; mục chờ của nó là `fulfilled` | CHECK `appointment_id` và giao dịch chấp nhận |
| I-W5 | Mục chờ `fulfilled` có đúng một đề xuất `accepted` | Giao dịch chấp nhận (chỉ đường này tạo `fulfilled`) |
| I-W6 | Đề xuất `pending` luôn thuộc mục chờ `active` | Engine khóa dòng bệnh nhân rồi khóa mục chờ ứng viên `for update` và kiểm lại `status = 'active'`, mục chưa có `pending`; giao dịch gỡ mục chờ khóa dòng bệnh nhân trước khi đổi mục chờ và chuyển đề xuất `pending` của mục sang `superseded` (D-29); giao dịch chấp nhận đổi mục chờ `active` -> `fulfilled` có điều kiện, 0 dòng thì `rollback`; sau khi khóa bệnh nhân, giao dịch gỡ luôn đọc lại đề xuất `pending` của mục, đề xuất thuộc slot chưa khóa thì chạy lại một lần, vẫn lệch thì trả 500 (R-13, `/speckit-analyze` U1) |
| I-W7 | Tại thời điểm tạo, hạn phản hồi của đề xuất kết thúc trước giờ bắt đầu slot ít nhất 1 phút; nhân viên đổi giờ slot sau đó thì không còn bảo đảm (R-26) | Đề xuất chỉ được tạo khi slot còn từ 30 phút trở lên (BR-16) và thời hạn tối đa 29 phút (D-33); khi chấp nhận, slot đã bắt đầu thì bị từ chối 409 (D-46) |
| I-H1 đến I-H3 | Bất biến hiện có của slot và lịch hẹn | Giữ nguyên (`04-du-lieu.md` §5) |

Truy vấn kiểm tra lệch (dùng khi kiểm thử thủ công, trả 0 dòng là đạt) được liệt kê ở `quickstart.md`.

**Định nghĩa trùng giờ dùng cho BR-03 d, f và kiểm tra lại khi chấp nhận** (Human D-31): hai khoảng
`[start_time, end_time)` của hai slot cùng `date` giao nhau, tức `a.start_time < b.end_time` và
`b.start_time < a.end_time`; chạm mép (ví dụ 08:00-08:30 và 08:30-09:00) không trùng. Cả hai khoảng là giờ
địa phương Asia/Ho_Chi_Minh (D-21) nên so trực tiếp, không cần đổi múi giờ. Khoảng thời gian của một lịch
hẹn là khoảng của slot mà lịch hẹn đó thuộc về.

## 7. Ánh xạ sang đối tượng API

| Đối tượng | Trường | Nguồn |
| --- | --- | --- |
| Mục chờ (nhân viên) | `id, patientId, patientName, patientPhone, specializationId, specialization, doctorId, doctorName, priority, status, createdAt, pendingOffer` | ENT-01 nối `patients` (tên, số điện thoại theo D-36), `specializations`, `doctors`; `pendingOffer` từ ENT-02 |
| Đề xuất (bệnh nhân) | `id, status, supersededReason, slotId, doctorId, doctorName, specialization, room, date, startTime, endTime, createdAt, expiresAt, remainingSeconds, appointmentId` | ENT-02 nối `slots`, `doctors`, `specializations` |

Định dạng: `date` là `YYYY-MM-DD`, `startTime` và `endTime` là `HH:MM` (giống đối tượng slot hiện có);
`createdAt`, `expiresAt` là ISO 8601 UTC; `remainingSeconds` là số nguyên không âm tính tại máy chủ. Chi
tiết ở `contracts/`.
