# Interaction Flow (Interaction View) - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Bước 4: Component and Responsibility Design (Interaction View) |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `ArchitectureDecision.md` (D-24), `ComponentDesign.md` |
| Tài liệu cùng bước | `ApiEventCatalogue.md`, `DataModel.md`, `StateTransition.md` |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `ComponentDesign.md` | Thành phần và trách nhiệm |
| 2 | `specs/001-waiting-list/plan.md` (F-W1 đến F-W6), `research.md` R-03 đến R-07, R-13 | Thứ tự bước, thứ tự khóa, thứ tự kiểm tra khi chấp nhận |
| 3 | `specs/001-waiting-list/contracts/` | API-01 đến API-06, mã lỗi, thông báo |
| 4 | `specs/001-waiting-list/spec.md` | AC của từng nhánh |
| 5 | `context/boi-canh-chung/06-thanh-phan-va-luong.md` §5 | Luồng F-1 (đặt), F-2 (hủy), F-4 (sửa slot) hiện có |

**Quy ước:** Bảng và sơ đồ là **AI đề xuất** dựa trên D-24; mục 4 là **Human checkpoint**. Ưu tiên API và sự kiện hiện có: điểm kích hoạt dùng lại HT-API-16, HT-API-11; lịch hẹn tạo ra dùng lại HT-API-13 đến HT-API-15; giao diện dùng lại sự kiện `medbook:reload`. "Slot S" là khung giờ của bác sĩ Hùng (Tim mạch) bắt đầu sau thời điểm xét hơn 30 phút (quy ước của `spec.md`).

**Prompt đã dùng** (theo đề bài, phần Interaction View)

```text
Chọn một critical business flow: [Khi một appointment slot trở nên khả dụng, hệ thống lựa chọn bệnh
nhân phù hợp, gửi offer và xử lý phản hồi.] Đối với từng interaction, xác định: Actor/Component thực
hiện; hành động; API hoặc Event; Input/Output chính; State được tạo hoặc thay đổi. Phân biệt Main Flow
và các Exception/Alternative Flow quan trọng. Ưu tiên sử dụng API/Event hiện có trước khi đề xuất mới.
Đối với các quyết định thiết kế quan trọng, chỉ rõ Requirement / AC / Business Rule tương ứng. Không tự
bổ sung Requirement hoặc Business Rule.
```

---

## 1. Main Flow MF: Linh hủy lịch, An nhận đề xuất và chấp nhận (AI đề xuất)

Tình huống: slot S có lịch hẹn `booked` của Linh; An có mục chờ `active` ở Tim mạch mức `urgent` và là ứng viên đứng đầu (AC-2.1, AC-3.1).

| Step | Actor/Comp. | Action | API/Event | Input/Output | State thay đổi |
| ---: | --- | --- | --- | --- | --- |
| 1 | Bệnh nhân Linh (`patient.js`) | Bấm Hủy lịch hẹn ở S | HT-API-16 `POST /api/appointments/:id/cancel` (hiện có) | In: mã lịch hẹn, header `X-Demo-User-Id` | - |
| 2 | `appointments.routes` -> `appointmentService.cancelAppointment` | Luồng F-2 giữ nguyên: `begin`, khóa dòng lịch hẹn, kiểm quyền (HT-BR-09), hủy, trả slot, `commit`, `release` | Nội bộ | In: `appointmentId`, `req.user` | `appointments.status`: `booked` -> `cancelled`; `slots.status`: `booked` -> `available` |
| 3 | `appointmentService` | Sau `commit`, gọi và chờ Engine trong khối bắt lỗi riêng (D-24 ràng buộc 1; research R-03) | INT-01 `offerEngine.handleSlotFreed({ slotId, reason: 'appointment_cancelled' })` | In: `slotId` của S, lý do | - |
| 4 | CMP-01 `offerEngine` | Lý do thuộc loại kích hoạt (BR-01, BR-13); `evaluateSlot`: `begin`, khóa slot (`slotRepository.findForUpdate`), slot `available`, lead time từ 30 phút (BR-16, giờ Asia/Ho_Chi_Minh), slot chưa có `pending` (BR-05 a) | INT-09 `evaluateSlot(slotId)` (gọi từ `handleSlotFreed`) | In: `slotId` / Out: tiếp tục hoặc dừng | Khóa dòng slot S |
| 5 | CMP-01 -> CMP-05 `offerRepository` | Lấy ứng viên kế tiếp thỏa BR-03 (a) đến (f), BR-05 (b), xếp theo BR-04, bỏ các mục đã bị loại trong lượt này, giới hạn 1 dòng | SQL tham số hóa | Out: mục chờ của An | - |
| 6 | CMP-01 -> CMP-05, CMP-04 | Vòng lặp ứng viên (research R-05): khóa dòng bệnh nhân An, khóa dòng mục chờ của An (`for update`); kiểm lại mục còn `active`, chưa có `pending` (BR-05 b), BR-03 (d), (f); không đạt thì loại An, quay lại bước 5. Chèn đề xuất `pending`, `expires_at = now() + OFFER_TTL_MINUTES` (BR-06) với `on conflict do nothing` trên chỉ mục mỗi mục chờ: không chèn được thì quay lại bước 5; vướng chỉ mục mỗi slot thì dừng. `commit` | SQL | Out: mã đề xuất | `appointment_offers`: thêm dòng `pending` (An, S) |
| 7 | `appointmentService` -> route | Trả phản hồi hủy như hiện tại; lỗi ở bước 3 đến 6 (nếu có) chỉ ghi log (D-32) | HT-API-16 response | Out: `200 { data: <Lịch hẹn cancelled> }` | - |
| 8 | Bệnh nhân An (`patient.js`) | Polling mỗi 30 giây hoặc khi có `medbook:reload` (D-07, D-12) | API-04 `GET /api/my-offers` | Out: danh sách đề xuất của An, mới nhất trước, có `remainingSeconds` (BR-11) | - |
| 9 | `offers.routes` -> CMP-07 `offerService.listMyOffers` | Route lấy `patientId` từ `req.user` (không từ body, query) và truyền vào service; service đọc đề xuất của An, kèm `supersededReason` (D-35) | Nội bộ | Không có dữ liệu bệnh nhân khác (BR-14, AC-2.13) | - |
| 10 | Bệnh nhân An | Chọn hình thức khám `in_person`, bấm Chấp nhận | API-05 `POST /api/offers/:id/accept` | In: `{ "type": "in_person" }` | - |
| 11 | CMP-07 `acceptOffer({ offerId, patientId, type })` | Kiểm `type` trước giao dịch (D-26); `patientId` do route truyền vào | Nội bộ | Hợp lệ | - |
| 12 | CMP-07 | `begin`; đọc đề xuất (chưa khóa); kiểm chủ sở hữu (BR-14), `pending`, `expires_at > now()` (FR-018) để trả lỗi sớm | Nội bộ | Hợp lệ | - |
| 13 | CMP-07 | Khóa slot S (`findForUpdate`), rồi khóa dòng bệnh nhân An, theo thứ tự khóa toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ (`ComponentDesign.md` mục 2.1) | Nội bộ | - | Khóa dòng slot S, dòng `patients` của An |
| 14 | CMP-07 | Đọc lại đề xuất `for update`: phải còn `pending` (nếu không: `rollback`, 409 `Đề xuất không còn hiệu lực`, EF-03, kiểm TRƯỚC khi xét slot) và còn hạn (EF-04); sau đó S phải còn `available` (BR-10; nếu không: EF-01); kiểm trùng giờ với lịch hoạt động theo khoảng nửa mở (D-27, D-31; nếu trùng: EF-06) | Nội bộ | Hợp lệ, không trùng | Khóa dòng đề xuất |
| 15 | CMP-07 | Cập nhật có điều kiện đề xuất sang `accepted`; tạo lịch hẹn `booked` với `type` đã chọn (`appointmentRepository.create`); slot `booked` (`slotRepository.updateStatus`); mục chờ `active` -> `fulfilled` có điều kiện; gắn `appointment_id`. Mọi câu lệnh có điều kiện phải đổi đúng 1 dòng; câu nào đổi 0 dòng (ví dụ mục chờ vừa bị gỡ) thì `rollback`, 409 `Đề xuất không còn hiệu lực` (I-W6, EF-14). `commit` (BR-07) | Nội bộ | Out: mã lịch hẹn | `appointment_offers`: `pending` -> `accepted`; `appointments`: thêm `booked`; `slots`: `available` -> `booked`; `waiting_list_entries`: `active` -> `fulfilled` |
| 16 | CMP-07 -> `offers.routes` | Đọc chi tiết lịch hẹn sau giao dịch (`findDetailedById`) | API-05 response | Out: `200 { data: { offer, appointment } }` (AC-3.1) | - |
| 17 | Giao diện An | Phát `medbook:reload`; danh sách lịch hẹn của An có lịch mới | HT-API-13 `GET /api/my-appointments` (hiện có) | Out: lịch `booked` | - |
| 18 | Nhân viên Mai (`staff.js`) | Xem và xác nhận lịch như luồng hiện có (AC-5.2) | HT-API-14, HT-API-15 (hiện có) | In: mã lịch hẹn | `appointments`: `booked` -> `confirmed` |

### 1.1 Sơ đồ tuần tự của Main Flow

```mermaid
sequenceDiagram
    autonumber
    actor L as Bệnh nhân Linh
    participant AS as appointmentService
    participant OE as offerEngine
    participant DB as PostgreSQL
    actor A as Bệnh nhân An
    participant OS as offerService
    actor M as Nhân viên Mai
    L->>AS: HT-API-16 POST /api/appointments/:id/cancel
    AS->>DB: begin, khóa lịch hẹn, cancelled, slot available, commit
    AS->>OE: handleSlotFreed(slotId, appointment_cancelled)
    OE->>DB: begin, khóa slot, kiểm lead time và pending
    OE->>DB: chọn ứng viên BR-03, BR-04, khóa bệnh nhân An, khóa mục chờ, kiểm lại
    OE->>DB: chèn đề xuất pending (on conflict do nothing), expires_at, commit
    OE-->>AS: xong (lỗi chỉ ghi log)
    AS-->>L: 200 lịch hẹn cancelled như hiện tại
    loop polling mỗi 30 giây
        A->>OS: API-04 GET /api/my-offers
        OS->>DB: đọc đề xuất của An
        OS-->>A: 200 danh sách, remainingSeconds
    end
    A->>OS: API-05 POST /api/offers/:id/accept, type in_person
    OS->>DB: begin, kiểm chủ sở hữu, pending, hạn
    OS->>DB: khóa slot, khóa bệnh nhân, đọc lại đề xuất for update
    OS->>DB: kiểm slot available, kiểm trùng giờ
    OS->>DB: offer accepted, lịch booked, slot booked, mục chờ fulfilled, kiểm số dòng, commit
    OS-->>A: 200 offer và appointment
    M->>DB: HT-API-15 xác nhận lịch (luồng hiện có)
```

## 2. Alternative Flows (AI đề xuất)

### AF-01 Nhân viên mở lại slot đang bị chặn giờ (AC-2.2, AC-2.9; BR-01, BR-13)

| Step | Actor/Comp. | Action | API/Event | Input/Output | State thay đổi |
| ---: | --- | --- | --- | --- | --- |
| 1 | Nhân viên Mai | Bấm "Mở lại" slot S | HT-API-11 `PUT /api/slots/:id` (hiện có) | In: `{ "status": "available" }` | - |
| 2 | `slotService.updateSlot` | `begin`, khóa slot, đếm lịch hoạt động trong giao dịch (lớn hơn 0 thì 409 như cũ), cập nhật, `commit` (research R-04). Nhánh chặn giờ (đặt `booked`) cũng chạy trong giao dịch có khóa dòng như vậy (D-37) | Nội bộ | Out: slot như hiện tại | `slots.status`: `booked` -> `available` |
| 3 | `slotService` | Trạng thái trước là `booked` nên gọi Engine sau `commit` | INT-02 lý do `slot_reopened` | In: `slotId` | Như MF bước 4 đến 6 |
| 4 | `slotService` | Đổi giờ, chặn giờ (trong giao dịch có khóa, D-37), hoặc gửi `available` cho slot vốn `available`: KHÔNG gọi Engine (BR-13, AC-2.9) | - | - | - |

### AF-02 Bệnh nhân từ chối, chuyển người kế tiếp (AC-4.1, AC-4.2; BR-08, BR-03 e; slot đã bị đặt: EF-13)

| Step | Actor/Comp. | Action | API/Event | Input/Output | State thay đổi |
| ---: | --- | --- | --- | --- | --- |
| 1 | Bệnh nhân An | Bấm Từ chối | API-06 `POST /api/offers/:id/decline` | In: mã đề xuất | - |
| 2 | CMP-07 `declineOffer({ offerId, patientId })` | Đọc đề xuất, kiểm chủ sở hữu, `pending`, hạn trước (lỗi: 403, 409); `begin`; khóa slot S; đọc lại đề xuất `for update` (không còn `pending`: 409 `Đề xuất không còn hiệu lực`; quá hạn: 409 `Đề xuất đã hết hạn`); S không còn `available` thì sang EF-13 (D-34); cập nhật có điều kiện sang `declined`, kiểm đổi đúng 1 dòng; `commit` | Nội bộ | Out: `200 { data: <Đề xuất declined> }` | `appointment_offers`: `pending` -> `declined`; mục chờ của An giữ `active` |
| 3 | CMP-07 | Sau `commit` gọi Engine (chỉ khi đề xuất thật sự `declined`) | INT-03 lý do `offer_declined` | In: `slotId` | - |
| 4 | CMP-01 | Xét lại slot; An bị loại theo BR-03 (e); Huy là ứng viên kế tiếp | INT-09 `evaluateSlot` | Out: đề xuất cho Huy | `appointment_offers`: thêm `pending` (Huy, S), hạn mới 15 phút |

### AF-03 Không phản hồi, sweeper chuyển `expired` (AC-4.3, AC-4.5, AC-4.7, AC-4.9; BR-09, BR-10; D-34)

| Step | Actor/Comp. | Action | API/Event | Input/Output | State thay đổi |
| ---: | --- | --- | --- | --- | --- |
| 1 | `setInterval` trong tiến trình | Tới chu kỳ (mặc định 30 giây); bỏ qua nếu lượt trước chưa xong | INT-06 `sweepOnce()` | - | - |
| 2 | CMP-02 -> CMP-05 | Trước tiên, trong một giao dịch ngắn riêng (`begin`, `set local lock_timeout`, một câu lệnh, `commit`): mọi đề xuất `pending` có slot không còn `available` (đã quá hạn hay chưa) chuyển `superseded`, lý do `slot_taken` (D-34, FR-032) | SQL | Out: số dòng | `appointment_offers`: `pending` -> `superseded`; không xét người kế tiếp |
| 3 | CMP-02 -> CMP-05 | Sau đó, trong một giao dịch ngắn riêng khác: cập nhật hàng loạt có điều kiện `status = 'pending' and expires_at <= now()` và slot còn `available`, trả về dòng đã đổi, `commit`. Điều kiện slot là AI đề xuất bổ sung cho research R-07: slot bị giữ đúng giữa bước 2 và 3 thì đề xuất chờ lượt sau thành `superseded`, không thành `expired` (AC-4.9) | SQL | Out: danh sách (đề xuất, slot) vừa hết hạn | `appointment_offers`: `pending` -> `expired` |
| 4 | CMP-02 -> CMP-01 | Chỉ sau khi bước 2, 3 đã `commit` (ràng buộc 1 của D-24): với mỗi slot vừa hết hạn gọi `handleSlotFreed({ slotId, reason: 'offer_expired' })`; Engine chạy `evaluateSlot` (INT-09), khóa slot và kiểm lại `available`; slot chỉ còn 25 phút thì không tạo (AC-4.5) | INT-04 lý do `offer_expired` | Out: đề xuất mới hoặc không | Có thể thêm `pending` cho người kế tiếp |
| 5 | Hai lượt quét chồng (nhiều tiến trình) | Câu lệnh có điều kiện chỉ đổi mỗi đề xuất một lần; chỉ mục `one_pending_offer_per_slot` chặn đề xuất thứ hai (AC-4.7) | - | - | - |

### AF-04 Không còn ứng viên hoặc không đủ lead time (AC-2.8, AC-2.10, AC-4.4; BR-12, BR-16)

| Step | Actor/Comp. | Action | API/Event | Input/Output | State thay đổi |
| ---: | --- | --- | --- | --- | --- |
| 1 | CMP-01 | Slot bắt đầu dưới 30 phút nữa, hoặc vòng lặp ứng viên không còn ai | INT-09 `evaluateSlot` | Out: không có ứng viên | - |
| 2 | CMP-01 | `commit` không chèn; slot giữ `available` cho đặt trực tiếp | - | - | Không đổi |

## 3. Exception Flows (AI đề xuất)

Mỗi exception flow được tóm thành một dòng theo cùng các cột của bảng tương tác; cột Action ghi tình huống, cách xử lý và mã truy vết.

| Step | Actor/Comp. | Action | API/Event | Input/Output | State thay đổi |
| --- | --- | --- | --- | --- | --- |
| EF-01 | CMP-07 `acceptOffer` | Slot S đã bị đặt trực tiếp hoặc bị chặn giờ trước khi An chấp nhận. Ở MF bước 14, sau khi đọc lại đề xuất vẫn `pending`, slot không `available`: đổi đề xuất sang `superseded` (lý do `slot_taken`, kiểm đổi đúng 1 dòng), `commit`, trả lỗi; không xét người kế tiếp (AC-3.2, AC-3.3; BR-10, FR-032; D-18, D-34) | API-05 | Out: 409 `Khung giờ không còn khả dụng` | Đề xuất `pending` -> `superseded`; mục chờ giữ `active`; không có lịch mới |
| EF-02 | CMP-07, `appointmentService.bookAppointment` | An chấp nhận đúng lúc Linh đặt trực tiếp S. Cả hai luồng khóa dòng slot S trước; bên khóa sau thấy slot `booked` (AC-3.4; BR-10; HT-BR-07, HT-BR-08) | API-05, HT-API-12 | Một bên 200 hoặc 201; bên kia 409 `Khung giờ không còn khả dụng` hoặc `Khung giờ đã được đặt` | Đúng một lịch hoạt động ở S (`one_active_appointment_per_slot`) |
| EF-03 | CMP-07 | An gửi hai yêu cầu chấp nhận cùng lúc. Yêu cầu thứ hai chờ khóa slot; khi yêu cầu đầu `commit`, yêu cầu thứ hai đọc lại đề xuất `for update` thấy `accepted` và trả lỗi NGAY, trước khi xét slot (nếu xét slot trước, nó sẽ thấy slot `booked` và cố đổi một đề xuất đã `accepted` sang `superseded`). Mọi câu lệnh có điều kiện đều kiểm số dòng đã đổi (AC-3.5; BR-07) | API-05 | Out: 409 `Đề xuất không còn hiệu lực` | Chỉ một lịch hẹn được tạo |
| EF-04 | CMP-07 | An chấp nhận sau hạn khi sweeper chưa chạy. Ở MF bước 12 (hoặc khi đọc lại ở bước 14) hạn đã qua (AC-3.6; FR-018; BR-06, BR-09) | API-05 | Out: 409 `Đề xuất đã hết hạn` | Không đổi; lượt quét kế tiếp chuyển `expired` |
| EF-05 | CMP-07, CMP-02 | Chấp nhận và hết hạn xảy ra cùng lúc. Chấp nhận đọc lại đề xuất `for update` và cập nhật với điều kiện `expires_at > now()`; câu lệnh của sweeper có `expires_at <= now()` và cũng cần khóa dòng đề xuất; bên đến sau thấy trạng thái đã đổi (AC-4.6) | API-05, INT-06 | Một trạng thái cuối duy nhất; nếu sweeper thắng, chấp nhận nhận 409 `Đề xuất không còn hiệu lực` | `accepted` hoặc `expired`, không cả hai; không vừa tạo lịch vừa đề xuất cho người kế tiếp |
| EF-06 | CMP-07 | An đã có lịch hoạt động trùng giờ với S lúc chấp nhận. Ở MF bước 14 phát hiện trùng theo khoảng nửa mở: `rollback` (AC-3.12; D-27, D-31) | API-05 | Out: 409 `Đã có lịch hẹn khác trùng giờ` | Đề xuất giữ `pending`; S giữ `available`; An vẫn từ chối được |
| EF-07 | CMP-07 | Thiếu `type` hoặc `type` khác `in_person`, `online`. Kiểm ở MF bước 11, trước giao dịch, không đổi âm thầm (AC-3.11; D-26; khác HT-GAP-09) | API-05 | Out: 400 `Thiếu type` hoặc `Hình thức khám không hợp lệ` | Không đổi; đề xuất giữ `pending` |
| EF-08 | CMP-06, CMP-01 | Nhân viên gỡ mục chờ của An khi An đang giữ đề xuất cho S. Theo thứ tự khóa toàn cục: đọc đề xuất `pending` của mục, `begin`, khóa slot S, khóa dòng bệnh nhân An, đọc lại đề xuất `for update`, đổi sang `superseded` (lý do `entry_removed`), rồi đổi mục chờ `active` -> `removed`, `commit`; sau `commit` gọi Engine (AC-6.3; D-29; FR-029). An thấy đề xuất với thông báo "Đề xuất không còn hiệu lực" (D-35) | API-03, INT-05 lý do `entry_removed` | Out: 200 mục chờ `removed`; An chấp nhận đề xuất cũ: 409 `Đề xuất không còn hiệu lực` | Huy nhận đề xuất `pending` mới cho S (nếu đủ lead time) |
| EF-09 | `appointmentService`, `slotService` | Engine lỗi sau `commit` của hủy hoặc mở lại: bắt lỗi, ghi log, trả kết quả cũ (AC-2.12; FR-024; D-32) | INT-01, INT-02, LOG-01 | Phản hồi hủy, mở lại như hiện tại; log mức error kèm `slot_id`, lý do | Slot giữ `available`; không có đề xuất cho lần kích hoạt này |
| EF-10 | CMP-07, `requireRole` | Linh chấp nhận hoặc từ chối đề xuất của An; nhân viên gọi API của bệnh nhân. Kiểm chủ sở hữu ở service, kiểm vai trò ở middleware (AC-2.13, AC-3.7, AC-3.9; BR-14) | API-04, API-05, API-06 | Out: 403 `Không đủ quyền`, không lộ nội dung đề xuất | Không đổi |
| EF-11 | CMP-01 | S đang `available` và có đề xuất `pending` còn hạn cho An; hai lời gọi xét S được xử lý đồng thời. Lời gọi sau chờ khóa slot, rồi thấy slot đã có `pending` và dừng (lớp phòng thủ: `one_pending_offer_per_slot` làm vòng lặp dừng); nếu trong lúc đó S bị đặt trực tiếp thì áp EF-13 (AC-2.11; BR-05; D-34) | INT-01 đến INT-05, INT-09 | Không tạo đề xuất thứ hai | Đề xuất của An không đổi |
| EF-12 | CMP-09, CMP-07 | Mã đề xuất không tồn tại, không phải số nguyên dương viết đầy đủ, hoặc đề xuất đã ở trạng thái cuối (AC-3.8, AC-4.8) | API-05, API-06 | 404 `Không tìm thấy đề xuất` hoặc 409 `Đề xuất không còn hiệu lực` | Không đổi |
| EF-13 | CMP-07 `declineOffer`, CMP-02, CMP-11 | Slot S của đề xuất `pending` đã bị Linh đặt trực tiếp nhưng hệ thống chưa phát hiện (D-34, FR-032). (a) An từ chối một đề xuất còn `pending` và còn hạn: sau khi kiểm chủ sở hữu, `pending`, hạn, khóa slot thấy `booked`, đọc lại đề xuất vẫn `pending`, đổi sang `superseded` (lý do `slot_taken`), `commit`, KHÔNG gọi Engine. Nếu đề xuất đã quá hạn thì trả 409 `Đề xuất đã hết hạn` như N-O4, lượt quét sau đổi sang `superseded`. (b) Không ai thao tác hoặc hạn trôi qua: lượt quét kế tiếp (tối đa 60 giây) chuyển `superseded` ở bước AF-03.2 trước bước hết hạn, nên đề xuất không thành `expired` và không có đề xuất mới. (c) An mở danh sách: đề xuất hiển thị "Khung giờ không còn khả dụng" (D-35, lý do `slot_taken`), không có nút phản hồi; gửi phản hồi vẫn bị 409 (AC-4.9, AC-4.10; BR-10, BR-11) | API-06, INT-06, API-04 | (a) 409 `Khung giờ không còn khả dụng` (`contracts/offers.md`, API-06); (c) 409 `Đề xuất không còn hiệu lực` | Đề xuất `pending` -> `superseded`; Huy không nhận đề xuất; mục chờ của An giữ `active` |
| EF-14 | CMP-07, CMP-06 | An chấp nhận đúng lúc nhân viên gỡ mục chờ của An (AC-3.1 đồng thời với AC-6.3). Cả hai khóa slot S trước, nên tuần tự hóa và không bế tắc. Chấp nhận trước: đề xuất `accepted`, mục chờ `fulfilled`; thao tác gỡ đọc lại đề xuất thấy không còn `pending`, đổi mục chờ được 0 dòng nên trả 409. Gỡ trước: đề xuất `superseded` (lý do `entry_removed`), mục chờ `removed`; chấp nhận đọc lại đề xuất thấy không còn `pending` (D-29, D-35) | API-05, API-03 | Chấp nhận trước: gỡ nhận 409 `Chỉ gỡ được mục chờ đang hoạt động`. Gỡ trước: chấp nhận nhận 409 `Đề xuất không còn hiệu lực` | Đúng một kết quả; không có lịch hẹn cho mục chờ đã `removed` |
| EF-15 | CMP-01, CMP-06 | Engine chọn mục chờ của An đúng lúc nhân viên gỡ mục đó (I-W6). Engine khóa dòng bệnh nhân rồi khóa mục chờ và kiểm lại `active`; thao tác gỡ khóa dòng bệnh nhân trước khi đổi mục chờ. Hai giao dịch tuần tự hóa: hoặc Engine thấy mục đã `removed` và loại An (vòng lặp sang Huy), hoặc Engine tạo đề xuất trước và thao tác gỡ, sau khi khóa bệnh nhân, thấy đề xuất mới nên `rollback` và chạy lại thủ tục một lần để đổi đề xuất sang `superseded` (AC-6.3; D-29) | INT-09, API-03 | Không có đề xuất `pending` nào thuộc mục chờ `removed` | Đề xuất `pending` luôn thuộc mục chờ `active` (I-W6) |

### 3.1 Sơ đồ tuần tự: hết hạn và chấp nhận đồng thời (AF-03, EF-05)

```mermaid
sequenceDiagram
    participant T as setInterval
    participant SW as offerSweeper
    participant OE as offerEngine
    participant DB as PostgreSQL
    actor A as Bệnh nhân An
    participant OS as offerService
    T->>SW: sweepOnce (mỗi 30 giây), mỗi bước là một giao dịch ngắn riêng
    par Lượt quét
        SW->>DB: đổi pending thành expired nếu đã quá hạn, trả về dòng đã đổi
    and An chấp nhận cùng lúc
        A->>OS: API-05 accept
        OS->>DB: khóa slot, bệnh nhân, đọc lại đề xuất for update
    end
    Note over DB: Khóa dòng đề xuất: chỉ một câu lệnh đổi được trạng thái
    alt Sweeper thắng
        DB-->>OS: đề xuất đã expired
        OS-->>A: 409 Đề xuất không còn hiệu lực
        SW->>OE: handleSlotFreed(slotId, offer_expired) sau khi bước quét đã commit
        OE->>DB: chọn Huy, chèn pending mới
    else Chấp nhận thắng
        DB-->>SW: không có dòng của đề xuất này (đã accepted)
        OS->>DB: lịch booked, slot booked, mục chờ fulfilled, commit
        OS-->>A: 200 offer và appointment
    end
```

---

## 4. Human checkpoint - Architecture Blueprint (Interaction View)

| Câu hỏi checkpoint (đề bài Bước 4) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Component boundary và responsibility có hợp lý không? | Đạt | Mỗi bước có đúng một thành phần thực hiện; luồng cũ F-2, F-4 chỉ thêm một lời gọi sau `commit`. |
| Có ưu tiên Reuse -> Extend -> New không? | Đạt | Điểm kích hoạt dùng lại HT-API-16, HT-API-11; lịch hẹn tạo ra dùng lại `appointmentRepository.create` và luồng HT-API-13 đến HT-API-15; giao diện dùng lại `medbook:reload`. Chỉ thêm API-04 đến API-06 và các lời gọi nội bộ INT-xx. |
| Có component/API/entity nào được thêm nhưng chưa có lý do rõ ràng không? | Không có | Không có API kích hoạt thủ công cho Engine hay sweeper (`contracts/README.md`); Human bác bỏ ý tưởng trong nháp AI thêm `POST /api/offers/sweep` cho nhân viên vì không có Requirement. |
| Critical Interaction Flow có thực hiện đúng Requirement không? | Đạt, sau ba lần sửa | Bản nháp AI đặt kiểm tra trùng giờ (bước 14) trước khi khóa slot; Human yêu cầu theo thứ tự của research R-13 (khóa slot trước) để khi slot đã mất thì bệnh nhân nhận đúng thông báo "Khung giờ không còn khả dụng" và đề xuất thành `superseded`. Bước 15 thực hiện đủ bốn thay đổi của BR-07 trong một giao dịch. Sau quyết định D-34 (FR-032, AC-4.9, AC-4.10), Human yêu cầu: từ chối phải khóa slot và kiểm `available` trước (AF-02 bước 2, EF-13); sweeper đổi `superseded` TRƯỚC bước hết hạn (AF-03; research R-07 đã cập nhật theo D-34), để đề xuất của slot đã có chủ không thành `expired` và không sinh đề xuất mới. Sau rà soát độc lập của Activity 2, Human duyệt thêm: thứ tự khóa toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ; đọc lại đề xuất `for update` sau khi khóa slot và kiểm số dòng của mọi câu lệnh có điều kiện (MF bước 13 đến 15, EF-03, EF-14); Engine khóa mục chờ và có vòng lặp ứng viên (MF bước 6, EF-15); từ chối kiểm chủ sở hữu, `pending`, hạn trước rồi mới khóa slot (AF-02); hai bước của lượt quét là hai giao dịch ngắn đã `commit` trước khi gọi Engine (AF-03). |
| Data ownership và State Transition có rõ ràng không? | Đạt | Cột "State thay đổi" khớp `StateTransition.md`; chỉ CMP-07 đổi slot sang `booked` trong luồng mới, chỉ CMP-01 tạo đề xuất. |
| Có design element nào không truy vết được về Requirement/AC/Business Rule không? | Không có | Mọi nhánh AF, EF có cột hoặc tiêu đề truy vết AC, BR, D-xx. |
| Có điểm nào AI tự giả định cần được xác nhận không? | Có, đã xử lý | (1) Chu kỳ polling 30 giây và chu kỳ quét 30 giây: AI đề xuất (research R-07, R-11), Human chấp nhận cho MVP. (2) Nội dung log của EF-09: AI đề xuất, Human chốt ở D-32 (Bước 5.1). (3) Khe hở khi An tự đặt trực tiếp lịch trùng giờ đúng lúc chấp nhận (research R-13): giới hạn đã biết, đánh giá ở `SecurityReliabilityReview.md`. (4) `lock_timeout` cho lượt quét và việc chạy lại thủ tục gỡ một lần khi Engine vừa tạo đề xuất (EF-15) là AI đề xuất, Human chấp nhận cho MVP. |
