# Data Model (Data & State View, phần 1) - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Bước 4: Component and Responsibility Design (Data & State View) |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `ComponentDesign.md`, `InteractionFlow.md` |
| Tài liệu cùng bước | `StateTransition.md` (Data & State View, phần 2), `ApiEventCatalogue.md` |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `specs/001-waiting-list/data-model.md` | ENT-01, ENT-02, cột, chỉ mục, CHECK, bất biến I-W1 đến I-W6 |
| 2 | `specs/001-waiting-list/research.md` R-04 đến R-07, R-12, R-13 | Khóa, câu lệnh có điều kiện, thứ tự khóa, migration |
| 3 | `context/boi-canh-chung/04-du-lieu.md` | HT-ENT-01 đến HT-ENT-06, chỉ mục thật, bất biến I-H1 đến I-H3 |
| 4 | `ComponentDesign.md`, `InteractionFlow.md` | Thành phần ghi và đọc dữ liệu |
| 5 | Human D-16, D-17, D-18, D-20, D-24, D-25, D-28 đến D-31 | Thực thể độc lập, giới hạn duy nhất, định nghĩa trùng giờ |

**Quy ước:** Thực thể và vòng đời là **Human quyết định** (D-16, D-17, D-20, D-24, D-25); tên cột, kiểu, chỉ mục và CHECK là **AI đề xuất** (giữ đúng `data-model.md`). Mục 6 là **Human checkpoint**. Mã `ENT-xx` của tính năng mới; `HT-ENT-xx` của hiện trạng.

**Prompt đã dùng** (theo đề bài, phần Data & State View)

```text
Dựa trên Structural View và Interaction View, xác định: Existing Entity được Reuse; Entity cần Extend
hoặc bổ sung; State cần quản lý; các State Transition quan trọng; Constraint liên quan đến consistency,
concurrency hoặc idempotency. Không tạo entity hoặc state mới nếu không cần thiết. Đối với các quyết
định thiết kế quan trọng, chỉ rõ Requirement / AC / Business Rule tương ứng. Không tự bổ sung
Requirement hoặc Business Rule. Những nội dung chưa đủ thông tin phải đánh dấu "Cần xác nhận".
```

---

## 1. Data View: tập trung vào những gì thay đổi (AI đề xuất)

| Entity | Reuse/Extend/New | Purpose | Requirement / Rule |
| --- | --- | --- | --- |
| ENT-01 `waiting_list_entries` (Mục chờ) | New | Một nhu cầu khám đang chờ của một bệnh nhân ở một chuyên khoa, có thể chỉ định bác sĩ, kèm mức ưu tiên và thời điểm vào | US-01, US-05, US-06; BR-02, BR-03 (a, b, c), BR-04; D-02, D-20, D-30; FR-001 đến FR-004 |
| ENT-02 `appointment_offers` (Đề xuất lịch hẹn) | New | Đề xuất một slot cho một mục chờ, có hạn phản hồi và vòng đời riêng; thực thể độc lập, không phải trạng thái của `appointments` | US-02, US-03, US-04; BR-05 đến BR-11, BR-15; D-16, D-24, D-25; FR-010, FR-011, FR-014 đến FR-020 |
| HT-ENT-05 `slots` | Reuse (không đổi cột, không thêm trạng thái) | Hai trạng thái `available`, `booked` giữ nguyên; đề xuất `pending` không giữ slot. Đường đổi trạng thái mới duy nhất: `available` -> `booked` khi chấp nhận đề xuất, trong giao dịch có khóa dòng | BR-10; D-18; Nguyên tắc V |
| HT-ENT-06 `appointments` | Reuse (không đổi cột, không đổi CHECK) | Lịch hẹn tạo từ đề xuất giống hệt lịch đặt trực tiếp: `booked`, `type` do bệnh nhân chọn, đi theo vòng đời hiện có; nguồn kiểm trùng giờ | BR-07; D-17, D-26, D-27; AC-3.1, AC-5.2 |
| HT-ENT-06 `appointments` - chỉ mục `appointments(patient_id)` | Extend (tùy chọn, AI đề xuất, có thể hoãn) | Tăng tốc kiểm trùng giờ theo bệnh nhân; không đổi hành vi | HT-GAP-15; R-17 |
| HT-ENT-01 `patients` | Reuse (đọc, khóa dòng) | Kiểm bệnh nhân tồn tại (FR-003); đọc tên và số điện thoại cho danh sách chờ của nhân viên (D-36); khóa dòng `for update` để tuần tự hóa việc tạo đề xuất, chấp nhận và gỡ mục chờ của cùng một bệnh nhân (không ghi) | BR-03 (d, f), BR-14, BR-15; D-27, D-36; research R-05, R-13 |
| HT-ENT-03 `specializations`, HT-ENT-04 `doctors` | Reuse (đọc) | Khớp chuyên khoa và bác sĩ chỉ định; kiểm bác sĩ thuộc chuyên khoa | BR-03 (b, c); FR-003 |
| HT-ENT-02 `users` | Reuse (đọc qua `demoAuth`) | Lấy `patientId` của người gọi để kiểm quyền sở hữu | BR-14; D-22 |

Không có thực thể nào khác được thêm: không bảng thông báo (D-07: thông báo là đọc danh sách đề xuất), không bảng lịch sử riêng (D-13), không bảng outbox (D-32: để phiên bản sau), không cột mới ở bảng hiện có.

### 1.1 Cột của hai bảng mới (theo `data-model.md`)

| Bảng | Cột | Kiểu, mặc định | Ghi chú |
| --- | --- | --- | --- |
| ENT-01 | `id` | serial, khóa chính | Tiêu chí phụ cuối của thứ tự chọn (BR-04) |
| ENT-01 | `patient_id`, `specialization_id` | integer, không null, khóa ngoại | BR-02, BR-03 (b) |
| ENT-01 | `doctor_id` | integer, null được, khóa ngoại | Rỗng là không chỉ định bác sĩ (BR-03 c) |
| ENT-01 | `priority` | varchar(10), CHECK `urgent`, `high`, `normal` | D-02; hạng sắp xếp tính bằng `case` trong truy vấn, không lưu cột riêng |
| ENT-01 | `status` | varchar(20), mặc định `active`, CHECK `active`, `fulfilled`, `removed` | Vòng đời mục chờ |
| ENT-01 | `created_at`, `closed_at` | timestamptz; `created_at` mặc định `now()` | Thời điểm vào (BR-04); thời điểm đóng |
| ENT-02 | `id` | serial, khóa chính | - |
| ENT-02 | `slot_id`, `waiting_list_entry_id` | integer, không null, khóa ngoại | - |
| ENT-02 | `patient_id` | integer, không null, khóa ngoại | Sao chép từ mục chờ lúc tạo, không bao giờ đổi; phục vụ BR-14 và trùng giờ |
| ENT-02 | `status` | varchar(20), mặc định `pending`, CHECK năm giá trị | `pending`, `accepted`, `declined`, `expired`, `superseded` |
| ENT-02 | `superseded_reason` | varchar(20), null được, CHECK thuộc `slot_taken`, `entry_removed` | Nguyên nhân `superseded` để hiển thị thông báo theo D-35: `slot_taken` (slot đã có chủ, D-18, D-34) hoặc `entry_removed` (mục chờ bị gỡ, D-29). Cột MỚI do AI đề xuất ở rà soát Activity 2, Human chấp nhận |
| ENT-02 | `created_at`, `expires_at`, `closed_at` | timestamptz | `expires_at = created_at + OFFER_TTL_MINUTES` (BR-06) |
| ENT-02 | `appointment_id` | integer, null được, khóa ngoại | Có giá trị khi và chỉ khi `accepted` (BR-07) |

## 2. Constraint cho consistency, concurrency và idempotency (AI đề xuất)

### 2.1 Ràng buộc ở cơ sở dữ liệu (lớp phòng thủ cuối, Nguyên tắc V)

| Mã | Định nghĩa | Bảo vệ | Truy vết |
| --- | --- | --- | --- |
| `one_active_entry_per_patient_specialty` | Chỉ mục duy nhất từng phần `(patient_id, specialization_id)` với `status = 'active'` | Hai yêu cầu thêm đồng thời chỉ một thành công; lỗi vi phạm đổi thành 409 ở CMP-06 | BR-02; D-20; AC-1.4 |
| `one_pending_offer_per_slot` | Chỉ mục duy nhất từng phần `(slot_id)` với `status = 'pending'` | Mỗi slot tối đa một đề xuất `pending`, kể cả hai Engine chạy song song | BR-05 (a); D-16; AC-2.11, AC-4.7 |
| `one_pending_offer_per_entry` | Chỉ mục duy nhất từng phần `(waiting_list_entry_id)` với `status = 'pending'` | Mỗi mục chờ tối đa một đề xuất `pending` | BR-05 (b); D-25; AC-2.14 |
| `one_active_appointment_per_slot` (hiện có) | Chỉ mục duy nhất từng phần `appointments(slot_id)` với `status in ('booked','confirmed')` | Chấp nhận đề xuất và đặt trực tiếp không tạo được hai lịch hoạt động | BR-07, BR-10; HT-BR-07; AC-3.4 |
| CHECK `expires_at > created_at` | Bảng ENT-02 | Hạn phản hồi luôn sau thời điểm tạo | BR-06 |
| CHECK `appointment_id` | `status = 'accepted'` khi và chỉ khi `appointment_id` có giá trị | Đề xuất `accepted` luôn có lịch hẹn | BR-07; I-W4 |
| CHECK `superseded_reason` | `status = 'superseded'` khi và chỉ khi `superseded_reason` có giá trị | Giao diện luôn biết nguyên nhân để chọn thông báo | D-35; FR-014; AC-4.10, AC-6.3 |
| CHECK `closed_at` (hai bảng) | Trạng thái mở khi và chỉ khi `closed_at` rỗng | Nhất quán vòng đời | FR-020 |
| Chỉ mục hỗ trợ | `waiting_list_entries_active_spec_idx`, `appointment_offers_patient_idx`, `appointment_offers_pending_expiry_idx`, `appointment_offers_slot_patient_idx` | Truy vấn ứng viên (BR-03, BR-04), danh sách của bệnh nhân (BR-11), lượt quét (BR-09), loại người đã từ chối hoặc để hết hạn slot (BR-03 e) | R-17; HT-GAP-15 |

### 2.2 Khóa, câu lệnh có điều kiện và thứ tự khóa (ở tầng service, Engine)

| Mã | Cơ chế | Nơi dùng | Truy vết |
| --- | --- | --- | --- |
| CC-01 | Khóa dòng slot `select ... for update` (`slotRepository.findForUpdate`) trước khi đọc trạng thái slot | CMP-01 `evaluateSlot`, CMP-07 `acceptOffer` và `declineOffer` (D-34), CMP-06 gỡ mục chờ đang có đề xuất, `slotService.updateSlot` cả nhánh mở lại (research R-04) và nhánh chặn giờ (D-37), `bookAppointment` (hiện có) | Nguyên tắc V; BR-10; HT-GAP-10; D-37 |
| CC-02 | Khóa dòng bệnh nhân `patients ... for update`, sau đó (với Engine) khóa dòng mục chờ ứng viên `for update` và kiểm lại mục còn `active`, mục chưa có đề xuất `pending` (BR-05 b), BR-03 (d), (f) | CMP-01 (trước khi chèn đề xuất), CMP-07 (trước khi đọc lại đề xuất và tạo lịch), CMP-06 (trước khi đổi mục chờ) | BR-03 (d, f), BR-05, BR-15; D-27; research R-05; I-W6 |
| CC-03 | Cập nhật có điều kiện, LUÔN kiểm số dòng đã đổi (0 dòng thì `rollback` và trả lỗi nghiệp vụ, không coi là thành công): `pending` -> `accepted` khi `expires_at > now()`; `pending` -> `declined` khi đúng chủ sở hữu, còn hạn và slot còn `available`; `pending` -> `superseded` (lý do `slot_taken`) khi slot không còn `available`, chỉ với đề xuất còn `pending` và còn hạn ở thao tác từ chối, chấp nhận (D-34); `pending` -> `superseded` (lý do `entry_removed`) khi gỡ mục chờ (D-29); `pending` -> `expired` khi `expires_at <= now()` và slot còn `available`; `active` -> `removed`; `active` -> `fulfilled` (0 dòng trong giao dịch chấp nhận thì `rollback`, 409 `Đề xuất không còn hiệu lực`). Thứ tự kiểm của từ chối: chủ sở hữu, `pending`, hạn TRƯỚC, rồi mới khóa slot | CMP-07, CMP-02, CMP-06 | FR-018, FR-020, FR-032; AC-3.5, AC-4.6, AC-4.7, AC-4.9, AC-6.2, AC-6.3 |
| CC-04 | **Thứ tự khóa toàn cục: slot -> bệnh nhân -> đề xuất -> mục chờ.** Mỗi luồng chỉ lấy một dãy con theo đúng thứ tự: Engine slot -> bệnh nhân -> mục chờ; chấp nhận slot -> bệnh nhân -> đề xuất (đọc lại `for update`) -> mục chờ; từ chối slot -> đề xuất; gỡ mục chờ slot của đề xuất (nếu có) -> bệnh nhân -> đề xuất -> mục chờ (nếu sau khi khóa bệnh nhân mới thấy đề xuất vừa được tạo thì `rollback` và chạy lại một lần để khóa slot trước); lượt quét chỉ khóa dòng đề xuất trong từng câu lệnh ngắn. Engine chạy sau khi giao dịch của bên gọi kết thúc nên không lồng khóa với F-2 (khóa lịch hẹn rồi slot). Bản thiết kế trước để gỡ mục chờ đổi mục chờ rồi mới đổi đề xuất, ngược thứ tự của chấp nhận, nên có thể bế tắc (RSK-12) | Toàn bộ luồng mới | research R-05, R-13; `ComponentDesign.md` mục 2.1; `07-phi-chuc-nang-va-cau-hinh.md` §4 |
| CC-05 | Giao dịch chấp nhận ghi đủ bốn thay đổi (đề xuất, lịch hẹn, slot, mục chờ) hoặc không ghi gì; trước khi xét slot phải đọc lại đề xuất `for update` và dừng nếu không còn `pending`; riêng nhánh slot không còn `available` (đề xuất còn `pending`) thì `commit` việc đổi đề xuất sang `superseded` trước khi trả 409 | CMP-07 | BR-07, BR-10; D-17; AC-3.1, AC-3.2, AC-3.5 |
| CC-06 | Lượt quét: bước `superseded` và bước `expired` là hai giao dịch ngắn riêng (`begin`, `set local lock_timeout`, một câu lệnh, `commit`); Engine chỉ được gọi sau khi cả hai đã `commit`. `lock_timeout` là thiết lập phòng thủ để lượt quét không treo sau giao dịch chấp nhận; lượt sau thử lại | CMP-02 | D-24 ràng buộc 1; D-34; research R-07 |

### 2.3 Idempotency

| Mã | Thao tác lặp hoặc chạy chồng | Kết quả bảo đảm | Cơ chế |
| --- | --- | --- | --- |
| ID-01 | Hai yêu cầu chấp nhận cùng một đề xuất | Một lịch hẹn; yêu cầu sau 409 `Đề xuất không còn hiệu lực` | Yêu cầu sau chờ khóa slot, rồi đọc lại đề xuất `for update` thấy `accepted` và dừng TRƯỚC khi xét slot (nếu xét slot trước, nó sẽ thấy slot `booked` và cố đổi đề xuất đã `accepted` sang `superseded`); câu lệnh có điều kiện kiểm số dòng (CC-03, CC-05; AC-3.5) |
| ID-02 | Hai lượt quét chồng hoặc nhiều tiến trình cùng quét | Mỗi đề xuất chỉ `expired` một lần; slot tối đa một `pending` mới | CC-03, `one_pending_offer_per_slot`, cờ "đang chạy" trong tiến trình (AC-4.7) |
| ID-03 | Engine được gọi nhiều lần cho cùng slot (hủy rồi đặt rồi hủy, từ chối và quét cùng lúc) | Không có `pending` thứ hai | Lời gọi sau chờ khóa slot rồi dừng ở bước "slot đã có `pending`". Trong vòng lặp ứng viên: ứng viên không qua bước kiểm lại sau khi khóa bị loại và xét người kế tiếp; chèn với `on conflict do nothing` trên chỉ mục mỗi mục chờ, không chèn được thì xét người kế tiếp; vướng `one_pending_offer_per_slot` thì dừng (research R-05; AC-2.11) |
| ID-04 | Hai yêu cầu thêm cùng một mục chờ | Một mục `active`; yêu cầu sau 409 | `one_active_entry_per_patient_specialty` (AC-1.4) |
| ID-05 | Gỡ lại mục chờ đã `removed` hoặc đã `fulfilled` | 409 `Chỉ gỡ được mục chờ đang hoạt động`, dữ liệu không đổi | CC-03 (AC-6.2) |
| ID-06 | Chạy lại migration | Không lỗi, không đổi dữ liệu | `create table if not exists`, `create [unique] index if not exists` (research R-12) |
| ID-07 | Khởi động lại khi có đề xuất `pending` | Trạng thái không mất; đề xuất quá hạn trong lúc dừng được `expired` ở lượt quét đầu | CSDL là nguồn sự thật (D-24); INT-07 |

## 3. Bất biến cần luôn đúng

| Mã | Bất biến | Cơ chế |
| --- | --- | --- |
| I-W1 | Mỗi slot có tối đa một đề xuất `pending` | `one_pending_offer_per_slot` |
| I-W2 | Mỗi mục chờ có tối đa một đề xuất `pending` | `one_pending_offer_per_entry` |
| I-W3 | Mỗi bệnh nhân có tối đa một mục chờ `active` mỗi chuyên khoa | `one_active_entry_per_patient_specialty` |
| I-W4 | Đề xuất `accepted` có đúng một lịch hẹn; mục chờ của nó là `fulfilled` | CHECK `appointment_id`, CC-05 |
| I-W5 | Mục chờ `fulfilled` có đúng một đề xuất `accepted` | CC-05 (chỉ đường này tạo `fulfilled`) |
| I-W6 | Đề xuất `pending` luôn thuộc mục chờ `active` | Engine khóa dòng bệnh nhân rồi khóa mục chờ ứng viên `for update` và kiểm lại `status = 'active'`, mục chưa có `pending` (CC-02); thao tác gỡ khóa dòng bệnh nhân trước khi đổi mục chờ nên tuần tự hóa với Engine và chuyển đề xuất `pending` của mục sang `superseded` trong cùng giao dịch (D-29); giao dịch chấp nhận đổi mục chờ `active` -> `fulfilled` có điều kiện, 0 dòng thì `rollback` và 409 `Đề xuất không còn hiệu lực` |
| I-H1 đến I-H3 | Bất biến hiện có của slot và lịch hẹn | Giữ nguyên (`04-du-lieu.md` §5); I-H2 được củng cố nhờ nhánh mở lại có giao dịch (research R-04) |

Truy vấn kiểm tra lệch (trả 0 dòng là đạt) ở `quickstart.md` mục 4.

## 4. Data ownership: thành phần nào được ghi gì (AI đề xuất)

| Dữ liệu | Thao tác ghi | Thành phần duy nhất được ghi | Thành phần đọc |
| --- | --- | --- | --- |
| ENT-01 thêm dòng | `active` | CMP-06 (qua CMP-04) | CMP-01, CMP-06 |
| ENT-01 `active` -> `removed` | Gỡ | CMP-06 | - |
| ENT-01 `active` -> `fulfilled` | Chấp nhận | CMP-07 (trong giao dịch BR-07) | - |
| ENT-02 thêm dòng `pending` | Tạo đề xuất | CMP-01 duy nhất | CMP-02, CMP-06, CMP-07 |
| ENT-02 `pending` -> `accepted`, `pending` -> `declined`, `pending` -> `superseded` (khi chấp nhận hoặc từ chối gặp slot đã mất, D-34) | Phản hồi của bệnh nhân | CMP-07 | - |
| ENT-02 `pending` -> `superseded` (phát hiện slot đã có chủ, bước đầu của lượt quét, D-34), `pending` -> `expired` | Quét | CMP-02 | - |
| ENT-02 `pending` -> `superseded` (mục chờ bị gỡ, lý do `entry_removed`) | Gỡ | CMP-06 | - |
| `slots.status` | `available` -> `booked` khi chấp nhận | CMP-07 (mới); các đường hiện có của `appointmentService`, `slotService` giữ nguyên | CMP-01 (đọc, khóa; Engine KHÔNG ghi slot) |
| `appointments` thêm dòng | Lịch tạo từ đề xuất | CMP-07 qua `appointmentRepository.create`; đặt trực tiếp hiện có giữ nguyên | CMP-01, CMP-07 (kiểm trùng giờ) |
| `patients` | Không ghi; chỉ khóa dòng | - | CMP-01, CMP-06, CMP-07 |

## 5. Quan hệ dữ liệu

```mermaid
erDiagram
    PATIENTS ||--o{ WAITING_LIST_ENTRIES : "có mục chờ, tối đa 1 active mỗi chuyên khoa"
    SPECIALIZATIONS ||--o{ WAITING_LIST_ENTRIES : "chuyên khoa chờ"
    DOCTORS |o--o{ WAITING_LIST_ENTRIES : "bác sĩ chỉ định, tùy chọn"
    WAITING_LIST_ENTRIES ||--o{ APPOINTMENT_OFFERS : "nhận đề xuất, tối đa 1 pending"
    SLOTS ||--o{ APPOINTMENT_OFFERS : "được đề xuất, tối đa 1 pending"
    PATIENTS ||--o{ APPOINTMENT_OFFERS : "chủ sở hữu"
    APPOINTMENTS |o--o| APPOINTMENT_OFFERS : "lịch tạo ra khi accepted"
    SLOTS ||--o{ APPOINTMENTS : "tối đa 1 lịch hoạt động"
    PATIENTS ||--o{ APPOINTMENTS : "đặt"
```

**Định nghĩa trùng giờ** dùng cho BR-03 (d), (f) và kiểm tra lại khi chấp nhận (Human D-31): hai khoảng `[start_time, end_time)` của hai slot cùng `date` giao nhau, tức `a.start_time < b.end_time` và `b.start_time < a.end_time`; chạm mép không trùng. Cả hai khoảng là giờ địa phương (D-21) nên so trực tiếp. Lead time so `(date + start_time) at time zone 'Asia/Ho_Chi_Minh'` với `now()` trong SQL (research R-06).

---

## 6. Human checkpoint - Architecture Blueprint (Data & State View, phần 1)

| Câu hỏi checkpoint (đề bài Bước 4) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Component boundary và responsibility có hợp lý không? | Đạt | Mỗi bảng mới có một repository (CMP-04, CMP-05); quyền ghi theo mục 4. |
| Có ưu tiên Reuse -> Extend -> New không? | Đạt | Sáu bảng hiện có không đổi cột, không đổi CHECK; chỉ thêm hai bảng bắt buộc theo Key Entities của spec. Human bác bỏ phương án trong nháp AI thêm giá trị `offered` vào `slots.status` (đổi hợp đồng 16 endpoint, trái D-18). |
| Có component/API/entity nào được thêm nhưng chưa có lý do rõ ràng không? | Có hai điểm cần xem | Chỉ mục tùy chọn `appointments(patient_id)` chưa có yêu cầu hiệu năng đo được; cột `closed_at` không có AC đọc trực tiếp nhưng giữ cho CHECK vòng đời và đo KPI (Q-28). Ghi ở Unused Components của `RequirementTraceability.md`. |
| Critical Interaction Flow có thực hiện đúng Requirement không? | Đạt | CC-05 bảo đảm bốn thay đổi của BR-07 nguyên tử; CC-01, `one_active_appointment_per_slot` bảo đảm AC-3.4. Sau rà soát độc lập: ID-01 chặn trường hợp chấp nhận lặp đổi nhầm đề xuất `accepted` sang `superseded`; CC-04 loại bế tắc giữa chấp nhận và gỡ mục chờ; I-W6 giữ được khi Engine và gỡ mục chờ chạy đồng thời. |
| Data ownership và State Transition có rõ ràng không? | Đạt | Mục 4: chỉ CMP-01 tạo đề xuất, Engine không ghi `slots`; chuyển trạng thái chi tiết ở `StateTransition.md`. |
| Có design element nào không truy vết được về Requirement/AC/Business Rule không? | Không có | Mọi ràng buộc ở mục 2 có cột truy vết. |
| Có điểm nào AI tự giả định cần được xác nhận không? | Có | (1) `appointment_offers_slot_patient_idx` ngầm hiểu BR-03 (e) áp theo bệnh nhân (CHK004), chưa có quyết định: Cần xác nhận. (2) Chỉ mục `appointments(patient_id)` có thể hoãn: Human đồng ý hoãn tới khi có số liệu. (3) Bảng outbox không có trong MVP theo D-32. (4) Cột `superseded_reason` (D-35), thứ tự khóa toàn cục (CC-04), giao dịch ngắn và `lock_timeout` của lượt quét (CC-06) là AI đề xuất sau rà soát độc lập Activity 2; Human chấp nhận. |
