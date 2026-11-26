# State Transition (Data & State View, phần 2) - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Bước 4: Component and Responsibility Design (Data & State View) |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `DataModel.md` (Data & State View, phần 1) |
| Bước kế tiếp | `SecurityReliabilityReview.md` (Bước 5.1) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `specs/001-waiting-list/data-model.md` mục 5 | Vòng đời đề xuất và mục chờ |
| 2 | `specs/001-waiting-list/spec.md` (sau vòng clarify thứ ba, D-34) | FR-015 đến FR-020, FR-023, FR-026 đến FR-029, FR-032; AC liên quan, gồm AC-4.9, AC-4.10 |
| 3 | `specs/001-waiting-list/research.md` R-07, R-13 | Sweeper đổi `superseded`; thứ tự kiểm tra khi chấp nhận |
| 4 | `context/boi-canh-chung/04-du-lieu.md` §4 | Vòng đời `slots`, `appointments` hiện có |
| 5 | `InteractionFlow.md`, `DataModel.md` | Trigger, thành phần thực hiện, cơ chế |

**Quy ước:** Tập trạng thái và các chuyển là **Human quyết định** (đề xuất: `pending` -> `accepted` / `declined` / `expired` / `superseded`; mục chờ: `active` -> `fulfilled` / `removed`; D-08, D-09, D-17, D-18, D-29, D-34). Cột Guard và cơ chế là **AI đề xuất**. Mục 5 là **Human checkpoint**. Mã chuyển `T-Ox` (đề xuất), `T-Ex` (mục chờ), `N-Ox` (yêu cầu bị từ chối, trạng thái giữ nguyên) do tài liệu này đặt để truy vết.

**Prompt đã dùng**

```text
Dựa trên Data Model, Interaction Flow và Requirement Context, hãy liệt kê đầy đủ state và state
transition của Đề xuất lịch hẹn và Mục chờ: với mỗi chuyển, nêu trigger, guard (điều kiện), actor hoặc
thành phần thực hiện, cơ chế bảo đảm an toàn đồng thời và mã BR/FR/AC. Liệt kê cả các yêu cầu bị từ
chối mà trạng thái giữ nguyên. Không tạo state mới nếu không cần thiết. Vẽ stateDiagram cho từng thực
thể.
```

---

## 1. Đề xuất lịch hẹn (`appointment_offers.status`)

`pending` là trạng thái mở duy nhất; `accepted`, `declined`, `expired`, `superseded` là trạng thái cuối (FR-020). Mọi chuyển đều xuất phát từ `pending`. Đề xuất `superseded` mang thêm nguyên nhân `superseded_reason` (D-35): `slot_taken` (T-O4, T-O5, T-O7) hiển thị "Khung giờ không còn khả dụng"; `entry_removed` (T-O6) hiển thị "Đề xuất không còn hiệu lực"; cả hai không còn thao tác phản hồi.

```mermaid
stateDiagram-v2
    [*] --> pending : T-O0 Offer Engine tạo (BR-01, BR-03, BR-04, BR-05, BR-16)
    pending --> accepted : T-O1 bệnh nhân chấp nhận hợp lệ, còn hạn (BR-07)
    pending --> declined : T-O2 bệnh nhân từ chối, còn hạn, slot còn available (BR-08)
    pending --> expired : T-O3 sweeper, quá hạn, slot còn available (BR-09)
    pending --> superseded : T-O4 chấp nhận gặp slot đã bị giữ (BR-10, D-34)
    pending --> superseded : T-O5 sweeper phát hiện slot đã bị giữ (D-34)
    pending --> superseded : T-O6 nhân viên gỡ mục chờ (D-29)
    pending --> superseded : T-O7 từ chối gặp slot đã bị giữ (D-34)
    accepted --> [*]
    declined --> [*]
    expired --> [*]
    superseded --> [*]
```

### 1.1 Bảng chuyển trạng thái

| Mã | Từ -> Sang | Trigger | Guard | Actor / Thành phần | Cơ chế | Hệ quả | BR / FR / AC |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-O0 | (mới) -> `pending` | INT-01 `appointment_cancelled`, INT-02 `slot_reopened`, INT-03 `offer_declined`, INT-04 `offer_expired`, INT-05 `entry_removed` (đều qua `handleSlotFreed`, rồi INT-09 `evaluateSlot`) | Slot tồn tại và `available`; slot bắt đầu sau ít nhất 30 phút (giờ Asia/Ho_Chi_Minh); slot chưa có `pending`; mục chờ thỏa BR-03 (a) đến (f) và không đang giữ `pending`; là ứng viên đầu tiên còn lại theo BR-04 | Offer Engine (CMP-01) | Giao dịch, khóa theo thứ tự slot -> bệnh nhân -> mục chờ: khóa slot; vòng lặp ứng viên: khóa dòng bệnh nhân, khóa mục chờ `for update`, kiểm lại mục `active`, chưa có `pending`, (d), (f); không đạt thì loại và xét ứng viên kế tiếp; chèn với `on conflict do nothing` trên `one_pending_offer_per_entry` (không chèn được thì xét ứng viên kế tiếp); vướng `one_pending_offer_per_slot` thì dừng (research R-05) | `expires_at = now() + OFFER_TTL_MINUTES`; bệnh nhân thấy ở lần polling kế tiếp | BR-01, BR-03, BR-04, BR-05, BR-06, BR-13, BR-15, BR-16; FR-005 đến FR-011; AC-2.1, AC-2.2, AC-2.4 đến AC-2.8, AC-2.14 đến AC-2.17, AC-4.1, AC-4.3 |
| T-O1 | `pending` -> `accepted` | API-05 | Người gọi là chủ sở hữu; `type` là `in_person` hoặc `online`; khi đọc lại `for update` đề xuất vẫn `pending` và `expires_at > now()`; slot `available` sau khi khóa; bệnh nhân không có lịch hoạt động trùng giờ (D-31); mục chờ vẫn `active` | Bệnh nhân qua CMP-07 | Giao dịch theo thứ tự slot -> bệnh nhân -> đề xuất -> mục chờ: khóa slot, khóa dòng bệnh nhân, đọc lại đề xuất `for update` (không còn `pending` thì `rollback`, 409 TRƯỚC khi xét slot), cập nhật có điều kiện `status = 'pending' and expires_at > now()`; mọi câu lệnh có điều kiện phải đổi đúng 1 dòng, đổi mục chờ được 0 dòng thì `rollback`, 409 `Đề xuất không còn hiệu lực` | Tạo lịch `booked` với `type` đã chọn; slot `booked`; mục chờ `fulfilled`; gắn `appointment_id`; KHÔNG xét người kế tiếp | BR-07, BR-14; FR-015, FR-018, FR-026, FR-027; AC-3.1, AC-3.5, AC-3.10 |
| T-O2 | `pending` -> `declined` | API-06 | Chủ sở hữu; `pending` và `expires_at > now()` (kiểm trước khi khóa, kiểm lại khi đọc `for update`); slot còn `available` sau khi khóa (nếu không: T-O7) | Bệnh nhân qua CMP-07 | Giao dịch: khóa slot, đọc lại đề xuất `for update`, cập nhật có điều kiện, kiểm đổi đúng 1 dòng | Mục chờ giữ `active`; sau `commit` Engine xét người kế tiếp (INT-03); bệnh nhân không được đề xuất lại slot này (BR-03 e) | BR-08; FR-016; AC-4.1, AC-4.2 |
| T-O3 | `pending` -> `expired` | INT-06 lượt quét | `expires_at <= now()`; slot còn `available` (đề xuất của slot đã có chủ được T-O5 xử lý trước trong cùng lượt) | Sweeper (CMP-02) | Cập nhật có điều kiện hàng loạt, trả về dòng đã đổi; mỗi đề xuất chỉ đổi một lần | Mục chờ giữ `active`; Engine xét người kế tiếp (INT-04); không đề xuất lại slot này cho bệnh nhân | BR-09, BR-03 (e); FR-017; AC-4.3, AC-4.5, AC-4.7 |
| T-O4 | `pending` -> `superseded` | API-05 | Đọc lại `for update` đề xuất vẫn `pending`, còn hạn; slot không còn `available` khi khóa (đã bị đặt trực tiếp hoặc chặn giờ) | Bệnh nhân qua CMP-07 | Cập nhật có điều kiện, ghi `superseded_reason = slot_taken`, `commit` trước khi trả 409 | 409 `Khung giờ không còn khả dụng`; danh sách đề xuất hiển thị "Khung giờ không còn khả dụng" (D-35); mục chờ giữ `active`; không xét người kế tiếp (slot đã có chủ) | BR-10; FR-019, FR-032; AC-3.2, AC-3.3, AC-3.4; D-18, D-34, D-35 |
| T-O5 | `pending` -> `superseded` | INT-06 lượt quét, bước đầu tiên của lượt | Slot của đề xuất không còn `available`, kể cả khi đề xuất đã quá hạn | Sweeper (CMP-02) | Một giao dịch ngắn riêng (`set local lock_timeout`), cập nhật có điều kiện, ghi `superseded_reason = slot_taken`, `commit` TRƯỚC bước `expired` (research R-07 sau D-34) | Chậm nhất 60 giây sau khi slot bị giữ; KHÔNG xét người kế tiếp; bệnh nhân thấy "Khung giờ không còn khả dụng" (D-35), không còn nút phản hồi; mục chờ giữ `active` | BR-10, BR-11; FR-014, FR-019, FR-032; AC-4.9, AC-4.10; D-34, D-35 |
| T-O6 | `pending` -> `superseded` | API-03 | Mục chờ của đề xuất chuyển `active` -> `removed` trong cùng giao dịch; đọc lại `for update` đề xuất vẫn `pending` | Nhân viên qua CMP-06 | Cùng giao dịch gỡ, theo thứ tự khóa slot của đề xuất -> bệnh nhân -> đề xuất -> mục chờ; ghi `superseded_reason = entry_removed`; kiểm số dòng | Sau `commit` Engine xét người kế tiếp (INT-05); bệnh nhân thấy "Đề xuất không còn hiệu lực" (D-35), không còn nút phản hồi; chấp nhận sau đó bị 409 `Đề xuất không còn hiệu lực` | BR-02, BR-10; FR-029; AC-6.3; D-29, D-35 |
| T-O7 | `pending` -> `superseded` | API-06 | Chủ sở hữu; đề xuất còn `pending` và còn hạn (kiểm trước, như T-O2; đã quá hạn thì N-O4); slot KHÔNG còn `available` khi khóa (đã bị đặt trực tiếp hoặc chặn giờ) | Bệnh nhân qua CMP-07 | Giao dịch: khóa slot, đọc lại đề xuất `for update`, cập nhật có điều kiện, ghi `superseded_reason = slot_taken`, `commit` trước khi trả lỗi | 409 `Khung giờ không còn khả dụng` (`contracts/offers.md`, API-06); KHÔNG gọi Engine, không có đề xuất mới; mục chờ giữ `active` | BR-10; FR-032; AC-4.9; D-34, D-35 |

### 1.2 Yêu cầu bị từ chối, trạng thái giữ nguyên

| Mã | Yêu cầu | Trạng thái hiện tại | Kết quả | Truy vết |
| --- | --- | --- | --- | --- |
| N-O1 | Chấp nhận thiếu `type` hoặc `type` sai | `pending` | 400; giữ `pending` (kiểm trước giao dịch) | AC-3.11; D-26 |
| N-O2 | Chấp nhận khi bệnh nhân đã có lịch hoạt động trùng giờ | `pending` | 409 `Đã có lịch hẹn khác trùng giờ`; `rollback`; giữ `pending` cho tới khi từ chối hoặc hết hạn | AC-3.12; D-27 |
| N-O3 | Chấp nhận hoặc từ chối đề xuất của người khác; nhân viên thao tác thay bệnh nhân | `pending` | 403 `Không đủ quyền`; không lộ nội dung | AC-3.7, AC-3.9; BR-14 |
| N-O4 | Chấp nhận hoặc từ chối khi đã quá hạn nhưng sweeper chưa chạy ("pending quá hạn", không phải trạng thái lưu), kể cả khi slot đã bị đặt trực tiếp | `pending` | 409 `Đề xuất đã hết hạn` (hạn được kiểm trước khi khóa slot); lượt quét kế tiếp áp T-O5 nếu slot đã có chủ, ngược lại T-O3 | AC-3.6, AC-4.9; FR-018 |
| N-O5 | Chấp nhận hoặc từ chối đề xuất đã ở trạng thái cuối, kể cả yêu cầu thứ hai khi gửi đồng thời, và đề xuất `superseded` mà giao diện đã ẩn nút phản hồi | `accepted`, `declined`, `expired`, `superseded` | 409 `Đề xuất không còn hiệu lực` | AC-3.5, AC-3.8, AC-4.8, AC-4.10, AC-6.3 |
| N-O6 | Sự kiện kích hoạt mới cho slot đang có `pending` | `pending` (của slot) | Không tạo đề xuất thứ hai | AC-2.11; BR-05 |

Chấp nhận và hết hạn đồng thời (AC-4.6): hai câu lệnh có điều kiện loại trừ nhau (`expires_at > now()` so với `expires_at <= now()`) và cùng cần khóa dòng đề xuất, nên đề xuất chỉ có một trạng thái cuối.

## 2. Mục chờ (`waiting_list_entries.status`)

`fulfilled`, `removed` là trạng thái cuối. Muốn đưa bệnh nhân trở lại danh sách chờ thì nhân viên thêm một mục `active` mới (thời điểm vào tính lại, D-30).

```mermaid
stateDiagram-v2
    [*] --> active : T-E0 nhân viên thêm (BR-02)
    active --> fulfilled : T-E1 bệnh nhân chấp nhận đề xuất của mục (BR-07)
    active --> removed : T-E2 nhân viên gỡ (Could Have, D-29)
    fulfilled --> [*]
    removed --> [*]
```

| Mã | Từ -> Sang | Trigger | Guard | Actor / Thành phần | Cơ chế | Hệ quả | BR / FR / AC |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-E0 | (mới) -> `active` | API-01 | Người gọi là staff; đủ trường; `priority` thuộc ba giá trị; bệnh nhân, chuyên khoa, bác sĩ tồn tại; bác sĩ thuộc chuyên khoa; bệnh nhân chưa có mục `active` ở chuyên khoa này | Nhân viên qua CMP-06 | `one_active_entry_per_patient_specialty`; lỗi vi phạm đổi thành 409 | `created_at` là thời điểm vào (BR-04); KHÔNG kích hoạt Engine | BR-02, BR-13; FR-001 đến FR-004; AC-1.1 đến AC-1.7 |
| T-E1 | `active` -> `fulfilled` | API-05 (trong giao dịch T-O1) | Mục đang `active` | Bệnh nhân qua CMP-07 | Cập nhật có điều kiện trong giao dịch chấp nhận, khóa sau cùng theo thứ tự toàn cục; 0 dòng (mục vừa bị gỡ) thì `rollback`, 409 `Đề xuất không còn hiệu lực` (I-W6) | Mục không còn là ứng viên (BR-03 a); hủy lịch hẹn này sau đó là một lần kích hoạt mới nhưng mục đã `fulfilled` | BR-07; FR-015; AC-3.1, AC-5.2 |
| T-E2 | `active` -> `removed` | API-03 | Người gọi là staff; mục đang `active` | Nhân viên qua CMP-06 | Cập nhật có điều kiện, sau khi đã khóa slot của đề xuất `pending` (nếu có) và dòng bệnh nhân, đã áp T-O6 trong cùng giao dịch; nếu sau khi khóa bệnh nhân mới thấy đề xuất vừa được Engine tạo thì `rollback` và chạy lại một lần | Mục không còn là ứng viên; nhân viên thêm lại được | BR-02, BR-03 (a); FR-023, FR-029; AC-6.1, AC-6.3 |

| Mã | Yêu cầu hoặc sự kiện | Kết quả | Truy vết |
| --- | --- | --- | --- |
| N-E1 | Gỡ mục đã `fulfilled` hoặc `removed` | 409 `Chỉ gỡ được mục chờ đang hoạt động`; không đổi | AC-6.2 |
| N-E2 | Đề xuất của mục chuyển `declined`, `expired`, `superseded` | Mục giữ `active`, lại được xét ở các lần kích hoạt sau | D-08, D-09, D-18; AC-2.14 |
| N-E3 | Bệnh nhân tự đặt trực tiếp một lịch | Mục giữ `active`; chỉ bị loại khỏi slot trùng giờ (BR-03 d) | D-28; FR-028; AC-2.17 |
| N-E4 | Sửa `priority` hoặc `doctor_id` | Không có chuyển trạng thái hay endpoint nào cho phép; gỡ rồi thêm lại | D-30; FR-030 |
| N-E5 | Thêm mục thứ hai cùng chuyên khoa khi đang có mục `active` | 409 `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` | AC-1.4; D-20 |

## 3. Slot và lịch hẹn (hiện có, không thêm trạng thái)

```mermaid
stateDiagram-v2
    [*] --> available : nhân viên tạo slot (HT-BR-14), không kích hoạt Engine (BR-13)
    available --> booked : đặt trực tiếp (HT-BR-06)
    available --> booked : chặn giờ (HT-BR-16)
    available --> booked : chấp nhận đề xuất (MỚI, BR-07, giao dịch có khóa)
    booked --> available : hủy lịch hoạt động (HT-BR-09), kích hoạt Engine (BR-01)
    booked --> available : mở lại slot bị chặn (HT-BR-15), kích hoạt Engine (BR-01)
```

| Chuyển | Ai gây ra | Thay đổi do tính năng |
| --- | --- | --- |
| `available` -> `booked` khi chấp nhận đề xuất | CMP-07 | MỚI; trong giao dịch có khóa dòng (Nguyên tắc V) |
| `booked` -> `available` khi hủy | `appointmentService` | Không đổi; thêm lời gọi Engine sau `commit` |
| `booked` -> `available` khi mở lại | `slotService` | Đưa vào giao dịch có khóa (research R-04, HT-GAP-10); thêm lời gọi Engine sau `commit` |
| Lịch hẹn `booked` -> `confirmed` -> `cancelled` | Nhân viên, bệnh nhân | Không đổi; áp dụng cho lịch tạo từ đề xuất |

Trong lúc đề xuất `pending`, slot vẫn `available` (D-18): đề xuất không giữ slot, nên trạng thái slot không phụ thuộc trạng thái đề xuất.

## 4. Ma trận nhất quán giữa các thực thể sau mỗi chuyển

| Sau chuyển | Đề xuất | Mục chờ | Slot | Lịch hẹn |
| --- | --- | --- | --- | --- |
| T-O0 | `pending` | `active` | `available` | Không đổi |
| T-O1 | `accepted` | `fulfilled` | `booked` | Thêm `booked` |
| T-O2 | `declined` | `active` | `available` | Không đổi |
| T-O3 | `expired` | `active` | `available` | Không đổi |
| T-O4, T-O5, T-O7 | `superseded` | `active` | `booked` (người khác giữ hoặc chặn giờ); không có đề xuất mới | Không đổi |
| T-O6 | `superseded` | `removed` | `available` | Không đổi |

---

## 5. Human checkpoint - Architecture Blueprint (Data & State View, phần 2)

| Câu hỏi checkpoint (đề bài Bước 4) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Component boundary và responsibility có hợp lý không? | Đạt | Mỗi chuyển có đúng một thành phần thực hiện (cột Actor / Thành phần). |
| Có ưu tiên Reuse -> Extend -> New không? | Đạt | Không thêm trạng thái cho `slots`, `appointments`; chỉ hai vòng đời mới được Human chốt. |
| Có component/API/entity nào được thêm nhưng chưa có lý do rõ ràng không? | Không có | Human bác bỏ trạng thái `held` cho slot và trạng thái `cancelled` cho đề xuất trong nháp AI: không có Requirement; `superseded` đã bao trường hợp đề xuất mất hiệu lực do người khác (D-18, D-29). |
| Critical Interaction Flow có thực hiện đúng Requirement không? | Đạt | Ma trận mục 4 khớp bốn thay đổi của BR-07 và việc mục chờ giữ `active` ở D-08, D-09, D-18. |
| Data ownership và State Transition có rõ ràng không? | Đạt | Mọi chuyển xuất phát từ `pending` hoặc `active` (FR-020); trạng thái cuối không có đường ra. |
| Có design element nào không truy vết được về Requirement/AC/Business Rule không? | Không còn | Bản đầu, T-O5 (sweeper dọn `superseded`) chỉ là AI đề xuất (research R-07). Sau D-34 (rút ra từ rà soát Activity 1), T-O5 và chuyển mới T-O7 có nguồn Human và truy vết FR-032, AC-4.9, AC-4.10; thứ tự trong lượt quét đổi thành `superseded` trước `expired` (research R-07 đã cập nhật) để từ chối hoặc hết hạn trên slot đã có chủ không sinh đề xuất mới. |
| Có điểm nào AI tự giả định cần được xác nhận không? | Có | (1) Đề xuất `superseded` không loại bệnh nhân khỏi lần xét sau của cùng slot (suy từ BR-03 e chỉ liệt kê `declined`, `expired`; CHK005): Cần xác nhận. (2) "Pending quá hạn" (N-O4) là trạng thái logic, không lưu: Human đồng ý, không thêm trạng thái. (3) Sau rà soát độc lập Activity 2: guard và cơ chế của T-O0, T-O1, T-O2, T-O6, T-O7, T-E1, T-E2 được viết lại theo thứ tự khóa toàn cục, đọc lại đề xuất `for update` và kiểm số dòng; Human duyệt. |
