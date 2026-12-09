# AI-Ready Specification Package - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 1 - Đầu vào chung của Bước 0 đến Bước 3 (Specification Package, đặt tại repo trước Bước 3) |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Đầu vào | `specs/001-waiting-list/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`); `.specify/memory/constitution.md`; `bai-nop/day2/requirement-context/*.md`; `bai-nop/day2/design-context/*.md`; `context/boi-canh-chung/08-khoang-trong.md`; code hiện có (`src/`, `tests/api.test.js`, `.eslintrc.json`) chỉ để đọc quy ước |
| Đầu ra | `doc/specs/waitlist-feature.md` (file này) |

## 0. Ghi chú về gói

### 0.1 Vị trí, nguồn và nguyên tắc ưu tiên

- Workbook WB-3 nêu một gói của giảng viên tại `spec/waitlist-feature.md` (BR-01 đến BR-08, US-01 đến US-07,
  NFR-01 đến NFR-08, OQ-01 đến OQ-06). File đó không được cung cấp. Theo **D3-02**, gói này thay thế file đó và
  được hợp nhất **chỉ** từ gói WB-2.
- Mã định danh theo gói WB-2: BR-01 đến BR-16, US-01 đến US-06, AC-x.y, FR-001 đến FR-032, API-01 đến
  API-06, ENT-01, ENT-02, CMP-01 đến CMP-11, D-01 đến D-37. Mã trùng tên với file của giảng viên không mang cùng
  nghĩa.
- **Nguyên tắc ưu tiên**: khi gói này mâu thuẫn với tài liệu trước đó, gói này có hiệu lực. Riêng mục
  Clarifications của `spec.md` (D-01 đến D-37) vẫn là **nguồn quyết định**: gói chỉ ghi lại kết quả đã chốt,
  không tạo quyết định mới; nếu gói lệch với Clarifications thì sửa gói theo Clarifications (Nguyên tắc VII).
- Mã `OQ-xx` ở mục 8 được đánh số mới cho gói. OQ-01 đến OQ-09 của `spec.md` đã đóng hết (D-25 đến D-33); khi
  nhắc tới được viết là "spec OQ-0x".
- **Phân tách nguồn**: Human quyết định = D-xx (Clarifications của `spec.md`) và D3-xx (quyết định Day 3).
  AI đề xuất = cách hợp nhất, trình bày và các chi tiết kỹ thuật WB-2 đã ghi là AI đề xuất (tên cột, chỉ mục,
  đường dẫn, mã lỗi, chu kỳ quét), đã qua Human checkpoint của WB-2 trừ khi ghi khác. Điểm không có nguồn được
  ghi **Cần xác nhận** hoặc "Chưa có trong gói WB-2".

### 0.2 Cách dùng

- Bước 0 (phân rã task) dùng mục 1, 2, 3, 6. Bước 1 (Development Context) trích theo coding task đã chọn.
- Bước 3: prompt "Đọc doc/specs/waitlist-feature.md và implement theo mục 6". Phạm vi implement trong
  workshop bị giới hạn bởi D3-01 (mục 6.0); các thành phần còn lại của mục 6 là backlog.

### 0.3 Lệch giữa các nguồn WB-2 (đã xử lý theo nguyên tắc ưu tiên)

| Mã | Nguồn A | Nguồn B | Gói dùng |
| --- | --- | --- | --- |
| L-01 | `BusinessRules.md` mục 2 ghi Q-36, Q-37 là Open; mục 3 ghi BR-06 "khoảng giá trị hợp lệ còn Open (Q-36)"; `RequirementReview.md` ghi R-12, R-18 "Open, chuyển Activity 2" | `spec.md` phiên clarify 4: D-33 đóng spec OQ-05 (Q-36), D-32 đóng spec OQ-07 (Q-37) | D-32, D-33 |
| L-02 | `UserStories.md` US-04: "Để không mất chỗ trong danh sách chờ khi khung giờ được đề xuất không phù hợp" | `spec.md` US-04: "Để khung giờ đó nhanh chóng được chuyển cho người khác" | `spec.md` |
| L-03 | `AcceptanceCriteria.md`: 39 AC cho US-02 đến US-04 (US-04 có 10); `UserStories.md`: 52 AC (thời điểm Activity 1) | `spec.md`: 53 AC (thêm AC-4.11 theo D-33) | 53 AC của `spec.md` |
| L-04 | `research.md` R-08, `plan.md` CMP-03, `quickstart.md`: `OFFER_SWEEP_INTERVAL_SECONDS` từ 5 đến 60 | `RequirementTraceability.md` IS-02, MR-02: đề xuất 5 đến 30, **Cần xác nhận** | Giữ 5 đến 60 như `plan.md`; ghi OQ-08 |
| L-05 | `plan.md` Technical Context: test tích hợp HTTP thật, "không mock" | D3-05 (Day 3): thêm unit test service với repository giả lập, cùng test API với CSDL thật | Cả hai (mục 6.1, NFR-14); `plan.md` đã cập nhật theo D3-12, D3-11 |

## 1. Context & Scope

### 1.1 Bối cảnh hệ thống

Nguồn: `context/boi-canh-chung/` (suy ngược từ code), constitution, `plan.md` Technical Context.

- Ứng dụng web một khối: Node.js 20 (CommonJS), Express 4, PostgreSQL 16 qua `pg` (SQL thuần, không ORM),
  giao diện HTML/CSS/JavaScript thuần (ES module, không bước build). Dependency runtime: `express`, `pg`.
- 6 bảng: `patients`, `users`, `specializations`, `doctors`, `slots` (`available`, `booked`), `appointments`
  (`booked`, `confirmed`, `cancelled`; `type` là `in_person` hoặc `online`); chỉ mục duy nhất từng phần
  `one_active_appointment_per_slot` (`src/db/migrate.js:53-55`).
- 16 endpoint HT-API-01 đến HT-API-16 (15 endpoint dưới `/api` và `/health`).
- Hai vai trò đăng nhập `patient`, `staff`; bác sĩ là dữ liệu, không đăng nhập; không có Admin. Xác thực demo
  bằng header `X-Demo-User-Id`, giả mạo được có chủ ý (HT-GAP-12), giữ nguyên.
- Máy chủ và CSDL chạy UTC; ngày giờ slot không kèm múi giờ (HT-GAP-23).
- **Vấn đề**: slot trống đột ngột không có cơ chế lấp lại; nhân viên gọi điện thủ công từng bệnh nhân.
- **Kiến trúc tính năng** (Human D-24, phương án B, `research.md` R-01): Offer Engine chạy trong tiến trình
  (`src/engine/`), CSDL là nguồn sự thật, sweeper dùng `setInterval`; service gọi Engine sau `commit`, ngoài giao
  dịch của bên gọi; Engine không giữ trạng thái nghiệp vụ trong bộ nhớ, chỉ gọi xuống repository.

### 1.2 In Scope (MVP)

| Story | Tên | MoSCoW (`PrioritizedBacklog.md`) | Mức trong `spec.md` |
| --- | --- | :---: | :---: |
| US-01 | Nhân viên đưa bệnh nhân vào danh sách chờ | Must | P1 |
| US-02 | Bệnh nhân nhận đề xuất khi một khung giờ trở nên khả dụng | Must | P1 |
| US-03 | Bệnh nhân chấp nhận đề xuất để có lịch hẹn | Must | P1 |
| US-04 | Từ chối hoặc không phản hồi thì đề xuất chuyển cho người kế tiếp | Must | P2 |
| US-05 | Nhân viên theo dõi danh sách chờ và trạng thái đề xuất | Should | P3 |
| US-06 | Nhân viên gỡ bệnh nhân khỏi danh sách chờ | Could | P4 |

Phạm vi kỹ thuật: thêm 2 bảng (ENT-01, ENT-02), 6 endpoint (API-01 đến API-06, tổng 22 endpoint), Offer
Engine, sweeper, module cấu hình, giao diện nhân viên và bệnh nhân; chỉ sửa phần nội bộ của
`POST /api/appointments/:id/cancel` (HT-API-16) và `PUT /api/slots/:id` (HT-API-11), không đổi hợp đồng.

### 1.3 Out of Scope

| Mục | Nội dung | Nguồn |
| --- | --- | --- |
| US-07 | Bệnh nhân tự đăng ký vào danh sách chờ (Won't) | D-19 |
| US-08 | Đề xuất qua SMS, email, thông báo đẩy (Won't) | D-07; Nguyên tắc II |
| US-09 | Nhân viên đổi lịch trực tiếp sang slot khác (Won't) | D-23; HT-GAP-21 |
| US-10 | Bác sĩ nhận thông báo (Won't) | D-23 |
| US-11 | Quản trị viên cấu hình trên màn hình quản trị (Won't) | D-23, D-01, D-03 |
| US-12 | Nhân viên xem lịch sử đề xuất từ chối hoặc hết hạn (Won't) | D-13 |
| Khác | Trạng thái đã đọc/chưa đọc (D-14); cam kết SLA cứng (D-12); sửa mức ưu tiên hoặc bác sĩ chỉ định của mục chờ (D-30); tự đóng mục chờ khi bệnh nhân tự đặt lịch (D-28); khôi phục tự động khi Engine lỗi, ví dụ transactional outbox (Should Have phiên bản sau, D-32); vai trò Admin, đăng nhập cho bác sĩ (D-23) | `spec.md` "Ngoài phạm vi phiên bản này" |

### 1.4 Ràng buộc bắt buộc (constitution v1.0.0)

| Nguyên tắc | Ràng buộc phải tuân thủ khi code |
| --- | --- |
| I. Không phá hợp đồng đang chạy | 16 endpoint giữ nguyên request, response, mã lỗi, thông báo; chỉ THÊM endpoint; 14 test của `tests/api.test.js` luôn xanh, không sửa file đó |
| II. Không thêm dependency runtime | Chỉ `express`, `pg`; thêm thư viện runtime cần sửa đổi constitution do Human duyệt |
| III. Phân lớp, không nhảy tầng | Route chỉ nhận, trả HTTP; service chứa luật và giao dịch, không đụng `req`, `res`; repository chỉ SQL; service không gọi service khác; Engine ở `src/engine/` là thành phần lá, chỉ phụ thuộc repository |
| IV. SQL thuần, tham số hóa | Mọi câu lệnh dùng `$1, $2, ...`; không nối chuỗi giá trị người dùng; không ORM, không query builder |
| V. Đổi trạng thái đồng thời an toàn | Mọi đổi `slots.status` trong giao dịch có `select ... for update`; chuyển trạng thái khác bằng câu lệnh cập nhật có điều kiện, kiểm số dòng đã đổi; ràng buộc sống còn có chỉ mục duy nhất ở CSDL |
| VI. Mọi quy tắc có mã và nguồn | Không tự đặt luật; thiếu thông tin thì dừng, ghi Open Question; tách "AI đề xuất" khỏi "Human quyết định" |
| VII. Tài liệu trước, code sau | Phát hiện tài liệu sai hoặc thiếu khi code thì dừng, sửa tài liệu qua Human rồi mới sửa code |
| VIII. Kiểm thử từ AC | Mỗi AC có ít nhất một test ghi mã `AC-x.y`; luồng chạm chỉ mục duy nhất có test đồng thời |
| Ràng buộc bổ sung | Ngăn xếp cố định; xác thực demo giữ nguyên; quyền sở hữu kiểm ở service; lỗi tiếng Việt, không lộ SQL, tên bảng, tên ràng buộc; dữ liệu mẫu chạy lại được, không ghi đè dữ liệu người dùng |

### 1.5 Đính chính so với codebase thật

Phần "Hiện trạng hệ thống" của đề bài (WB-2, lặp lại ở WB-3) mô tả một số chức năng và luật không có trong code
(HT-GAP-21, `context/boi-canh-chung/08-khoang-trong.md` mục 2: 6 trên 20 dòng sai, 3 dòng đúng một phần).
AI Developer KHÔNG được giả định hay tái sử dụng các thành phần dưới đây.

| Đề bài nói | Hệ thống thật | Hệ quả bắt buộc cho implement |
| --- | --- | --- |
| Chức năng "Thông báo lịch khám" | **Không có Notification service** dưới bất kỳ hình thức nào | "Thông báo" = bệnh nhân tự xem danh sách đề xuất qua polling `GET /api/my-offers` (D-07); không SMS, email, push |
| Chức năng "Đổi lịch"; luật "Nhân viên có thể đổi lịch" | **Không có API đổi lịch** | Tính năng chỉ lấp slot trống qua đề xuất (D-23); không xây đổi lịch |
| Luật "Một bệnh nhân không được đặt hai lịch trùng giờ" | Không có (HT-GAP-03); đặt được hai lịch cùng giờ ở hai bác sĩ | Kiểm trùng giờ là luật MỚI chỉ cho luồng đề xuất (BR-03 d, f; FR-027); luồng đặt trực tiếp giữ nguyên (D-18, Nguyên tắc I) |
| Luật "Lịch đã xác nhận phải thông báo cho bác sĩ"; actor Admin | Bác sĩ không đăng nhập; chỉ `patient`, `staff` | Không có story cho bác sĩ, Admin (D-23) |
| Chức năng "Quản lý bệnh nhân" | Chỉ có bảng `patients` do seed nạp; không endpoint, không repository cho `patients` | Kiểm bệnh nhân tồn tại (FR-003) cần một truy vấn mới; vị trí: **Cần xác nhận** (mục 6.4); **Đã xác nhận** theo D3-07: `waitingListRepository.findPatientById` |
| Chức năng "Quản lý bác sĩ" | Chỉ đọc (tìm, xem) | Chỉ đọc `doctors`, `specializations` |

Sai lệch code liên quan không được nhân rộng sang code mới: HT-GAP-06 (lỗi 500 lộ thông báo PostgreSQL,
`server.js:38-42`), HT-GAP-07 (ghép `...req.body` ghi đè `id`), HT-GAP-09 (đổi âm thầm `type` lạ thành
`in_person`, `appointmentService.js:9`), HT-GAP-10 (sửa slot không giao dịch), HT-GAP-11 (`parseInt` nhận
`"12abc"`, `validate.js:3-6`), HT-GAP-20 (route gọi thẳng repository).

### 1.6 Hạn chế đã biết được Human chấp nhận cho MVP

- Fairness: người đặt trực tiếp có thể lấy slot trước người đang được đề xuất (D-18; R-22; RSK-19).
- Engine lỗi sau `commit` làm bỏ lỡ một lần kích hoạt, không tự khôi phục (D-32; RSK-15).
- R-24: slot đã `available` trước khi có mục chờ phù hợp, hoặc bị bỏ qua vì ứng viên đầu đang giữ đề xuất khác,
  không được xét lại cho tới sự kiện kích hoạt kế tiếp.
- R-25: bệnh nhân tự đặt lịch trực tiếp vẫn giữ mục chờ `active` (D-28). R-26: đổi giờ slot đang có đề xuất
  `pending` không kiểm lại lead time. RSK-09: đặt trực tiếp trùng giờ đúng lúc chấp nhận có thể lọt (R-13).

## 2. Frozen Business Rules (BR-01 đến BR-16)

Các quy tắc dưới đây đã **CHỐT** cho MVP, mỗi quy tắc dựa trên quyết định của Human (Clarifications của
`spec.md`). **AI Developer không được tự thay đổi, nới lỏng hay bổ sung quy tắc.** Thấy quy tắc sai, thiếu hoặc
mâu thuẫn với code thì dừng, ghi Open Question và chờ Human sửa tài liệu (Nguyên tắc VI, VII). Cột "Chủ" là
thành phần chịu trách nhiệm duy nhất (`plan.md`, Nguyên tắc VI).

| BR | Quy tắc (đã chốt) | Chi tiết kỹ thuật | Lý do | Nguồn | Chủ |
| --- | --- | --- | --- | --- | --- |
| BR-01 | Chỉ xét tạo đề xuất khi slot về `available` do hủy một lịch hẹn đang hoạt động (`booked` hoặc `confirmed`) hoặc do nhân viên mở lại slot đang bị chặn | Sau `commit` của hủy (HT-API-16) hoặc mở lại (HT-API-11), service gọi `offerEngine.handleSlotFreedAfterCommit({ slotId, reason })` (bọc `handleSlotFreed` trong khối bắt lỗi, T041) với `appointment_cancelled` hoặc `slot_reopened`; lỗi Engine chỉ ghi log mức error kèm `slot_id`, lý do; không đổi kết quả thao tác gốc | Quyết định khi nào hệ thống tự hành động (Q-02) | D-05; D-32 | CMP-01 |
| BR-02 | Chỉ nhân viên thêm bệnh nhân vào danh sách chờ, gán 1 trong 3 mức `urgent` > `high` > `normal`; mỗi bệnh nhân tối đa một mục chờ `active` mỗi chuyên khoa; không sửa mức ưu tiên, bác sĩ chỉ định; nhân viên gỡ được mục chờ; tự đặt lịch không đóng mục chờ | `requireRole('staff')`; chỉ mục `one_active_entry_per_patient_specialty`; lỗi vi phạm chỉ mục đổi thành 409; không có endpoint sửa mục chờ; gỡ mục đang có đề xuất thì đề xuất `superseded` (`entry_removed`) | Mức ưu tiên y tế do nhân viên đánh giá; tránh một bệnh nhân chiếm nhiều lượt (Q-03, Q-08, Q-09) | D-02, D-19, D-20; D-28, D-29, D-30 | CMP-06 |
| BR-03 | Mục chờ là ứng viên khi thỏa đủ: (a) `active`; (b) cùng chuyên khoa với slot; (c) đúng bác sĩ nếu có chỉ định; (d) bệnh nhân không có lịch hoạt động trùng giờ; (e) chưa từ chối hoặc để hết hạn đề xuất của chính slot đó; (f) không đang giữ đề xuất `pending` trùng giờ | Truy vấn ứng viên ở `offerRepository`; trùng giờ = cùng `date` và `a.start_time < b.end_time and b.start_time < a.end_time` (khoảng nửa mở); (e) dùng `appointment_offers_slot_patient_idx`; khóa dòng `patients` rồi kiểm lại (d), (f) trước khi chèn | Mời sai chuyên khoa, bác sĩ hoặc người đã có lịch làm lãng phí lượt; (d) là luật mới (HT-GAP-03) | D-04, D-06, D-08, D-09, D-15; D-28, D-31 | CMP-01 |
| BR-04 | Thứ tự chọn: mức ưu tiên giảm dần, rồi thời điểm vào danh sách chờ tăng dần, rồi mã mục chờ tăng dần; không ngẫu nhiên, không FIFO thuần | `order by case priority when 'urgent' then 1 when 'high' then 2 else 3 end, created_at, id limit 1`; hạng không lưu thành cột | Kết quả xác định, giải thích và kiểm thử được (Q-04, Q-05) | D-03 | CMP-01 |
| BR-05 | Mỗi slot tối đa một đề xuất `pending`; mỗi mục chờ tối đa một đề xuất `pending` | Chỉ mục `one_pending_offer_per_slot`, `one_pending_offer_per_entry`; chèn `on conflict do nothing` trên chỉ mục mục chờ thì xét người kế tiếp, vướng chỉ mục slot thì dừng | Tránh một slot mời nhiều người hoặc một nhu cầu sinh hai lịch (Q-17, Q-18) | D-16, D-25 | CMP-01 |
| BR-06 | Hạn phản hồi 15 phút, cấu hình được, theo giờ Asia/Ho_Chi_Minh | `expires_at = now() + OFFER_TTL_MINUTES`; biến là số nguyên 1 đến 29, mặc định 15, sai thì ứng dụng báo lỗi và không khởi động; CHECK `expires_at > created_at` | Cân bằng tốc độ lấp slot và thời gian cân nhắc; tránh hạn vượt giờ khám (Q-13, Q-36) | D-01, D-21, D-33 | CMP-01, CMP-03 |
| BR-07 | Chấp nhận: bắt buộc chọn `in_person` hoặc `online`; nếu đã có lịch hoạt động trùng giờ thì từ chối, đề xuất giữ `pending`; hợp lệ thì trong một giao dịch: lịch hẹn `booked`, slot `booked`, mục chờ `fulfilled`, đề xuất `accepted` | Kiểm `type` trước giao dịch; khóa theo thứ tự slot -> bệnh nhân -> đề xuất -> mục chờ; đọc lại đề xuất `for update`; câu lệnh có điều kiện `status = 'pending' and expires_at > now()`; 0 dòng thì `rollback`, 409 | Đề xuất chỉ có giá trị khi thành lịch hẹn; lịch tạo ra đi theo luồng xác nhận hiện có (Q-11, Q-29, Q-30) | D-17; D-26, D-27 | CMP-07 |
| BR-08 | Từ chối: đề xuất `declined`, xét người kế tiếp; bệnh nhân vẫn ở danh sách chờ nhưng không được đề xuất lại đúng slot đó | Kiểm chủ sở hữu, `pending`, hạn trước; khóa slot, đọc lại đề xuất `for update`; cập nhật có điều kiện; sau `commit` gọi Engine lý do `offer_declined`; slot không còn `available` thì áp dụng BR-10 | Bệnh nhân không mất chỗ; slot chuyển nhanh cho người khác (Q-12) | D-08; D-34 | CMP-07 |
| BR-09 | Hết hạn: đề xuất quá hạn chuyển `expired` bởi lượt quét định kỳ, trễ tối đa 60 giây, rồi xét người kế tiếp; không đề xuất lại slot đó cho bệnh nhân này | `sweepOnce()`: bước `superseded` rồi bước `expired` (`expires_at <= now()` và slot còn `available`), mỗi bước một giao dịch ngắn có `set local lock_timeout`; sau khi cả hai `commit` mới gọi Engine lý do `offer_expired`; chu kỳ mặc định 30 giây | Tránh slot bị giữ vô thời hạn bởi người không phản hồi (Q-14, Q-27) | D-09, D-12 | CMP-02 |
| BR-10 | Slot vẫn `available` khi có đề xuất `pending`; luồng đặt trực tiếp không đổi; ai giữ slot trước thắng; đề xuất còn lại `superseded`, phát hiện chậm nhất ở lượt quét kế tiếp (60 giây) hoặc ngay khi chấp nhận, từ chối; không xét người kế tiếp | Khóa dòng slot ở mọi luồng; `one_active_appointment_per_slot`; `superseded_reason = 'slot_taken'`; `superseded` vẫn hiển thị trong danh sách đề xuất | Không phá luồng đặt đang chạy; rủi ro Fairness đã được chấp nhận (Q-21, Q-35) | D-18; D-29, D-34, D-35 | CMP-07, CMP-02 |
| BR-11 | Thông báo trong ứng dụng: bệnh nhân tự xem danh sách đề xuất của chính bệnh nhân đó, mới nhất trước; không SMS, email, push; không trạng thái đã đọc | `GET /api/my-offers` sắp theo `created_at desc, id desc`; giao diện polling 30 giây | Kênh ngoài cần dịch vụ và dependency mới (Q-22, Q-24) | D-07, D-14 | CMP-07, CMP-11 |
| BR-12 | Hết ứng viên hợp lệ: slot giữ `available`, không làm gì thêm | Engine dừng, không ghi gì | Tránh slot bị khóa hoặc xử lý lặp vô hạn (Q-25) | D-11 | CMP-01 |
| BR-13 | Slot mới tạo, dữ liệu seed và việc chỉ đổi giờ slot không kích hoạt | `handleSlotFreed` bỏ qua lý do ngoài 5 giá trị; `createSlot`, seed, nhánh đổi giờ không gọi Engine; thêm mục chờ không gọi Engine | Tránh đề xuất ngoài sự kiện đã chốt (Q-02) | D-05 | CMP-01 |
| BR-14 | Chỉ bệnh nhân sở hữu mới xem, phản hồi được đề xuất (so `offer.patient_id`); bệnh nhân không thấy danh sách chờ, vị trí hàng chờ hay bệnh nhân khác; nhân viên xem danh sách chờ (tên, số điện thoại bệnh nhân) và trạng thái đề xuất | Route truyền `req.user.patientId` vào service; service so với `offer.patient_id`; không đọc định danh từ body, query; `requireRole` cho từng endpoint | Dữ liệu y tế nhạy cảm; xác thực demo giả mạo được (Q-26, HT-GAP-12) | D-22; D-36 | CMP-07, CMP-06 |
| BR-15 | Không tạo đề xuất mới cho bệnh nhân đang giữ đề xuất `pending` trùng giờ (trùng BR-03 f, giữ mã riêng để truy vết) | Như BR-03 (f); khóa dòng bệnh nhân rồi kiểm lại | Một bệnh nhân có thể chấp nhận hai đề xuất trùng giờ (Q-20) | D-15; D-31 | CMP-01 |
| BR-16 | Không tạo đề xuất nếu slot bắt đầu trong vòng dưới 30 phút kể từ thời điểm xét, cả lần đầu lẫn khi chuyển người kế tiếp; giờ slot là giờ Asia/Ho_Chi_Minh | So `(date + start_time) at time zone 'Asia/Ho_Chi_Minh'` với `now()` trong SQL; 30 phút là hằng số; không `set time zone` cho phiên | Bệnh nhân không kịp đến; tránh lệch 7 giờ do UTC (Q-15, Q-16) | D-10, D-21 | CMP-01 |

Định nghĩa dùng chung:

- **Trùng giờ** (D-31, FR-031): hai khoảng `[start_time, end_time)` cùng ngày giao nhau; chạm mép (08:00-08:30
  và 08:30-09:00) không trùng; so theo giờ Asia/Ho_Chi_Minh. Khoảng của lịch hẹn là khoảng của slot của nó.
- **Vòng đời** (FR-020): đề xuất `pending` -> `accepted`, `declined`, `expired`, `superseded` (bốn trạng thái
  cuối); mục chờ `active` -> `fulfilled` (chỉ qua chấp nhận) hoặc `removed` (chỉ qua gỡ).
- **Thứ tự khóa toàn cục** (`data-model.md` mục 5.2, CC-04): slot -> bệnh nhân -> đề xuất -> mục chờ; mỗi luồng
  chỉ lấy một dãy con theo đúng thứ tự.

## 3. User Stories & Acceptance Criteria

Quy ước (`spec.md`): "slot S" là khung giờ của bác sĩ Hùng (Tim mạch) bắt đầu sau thời điểm xét hơn 30 phút theo
giờ Asia/Ho_Chi_Minh, trừ khi AC nêu khác. Bệnh nhân An, Linh, Huy, Nhi, Nam; nhân viên Mai; bác sĩ Hùng, Tuấn
(Tim mạch) là dữ liệu mẫu hiện có. Mã AC và nhãn loại tình huống giữ đúng như `spec.md`; mã trong ngoặc cuối
dòng là BR, FR, D-xx truy vết. Viết tắt: G = Given, W = When, T = Then.

### 3.1 US-01 - Nhân viên đưa bệnh nhân vào danh sách chờ (Must, P1)

**Là** nhân viên điều phối, **Tôi muốn** đưa một bệnh nhân vào danh sách chờ của một chuyên khoa (có thể chỉ
định một bác sĩ) kèm mức ưu tiên y tế, **Để** hệ thống tự động xét bệnh nhân đó khi có khung giờ trống thay cho
việc gọi điện thủ công.

Independent Test: thêm mục chờ rồi xem danh sách chờ; không cần cơ chế đề xuất hoạt động.

- **AC-1.1** [Happy path] G: nhân viên đăng nhập, An chưa có mục `active` ở Tim mạch. W: thêm An vào Tim mạch mức `urgent`, không chỉ định bác sĩ. T: tạo mục `active` ghi bệnh nhân, chuyên khoa, mức ưu tiên, thời điểm vào; mục xuất hiện trong danh sách chờ của nhân viên. (BR-02)
- **AC-1.2** [Alternative flow] G: An chưa có mục ở Tim mạch. W: thêm An mức `high`, chỉ định bác sĩ Tuấn (Tim mạch). T: mục ghi bác sĩ chỉ định; từ đó chỉ slot của bác sĩ Tuấn phù hợp với mục này. (BR-02, BR-03 c)
- **AC-1.3** [Alternative flow] G: An có mục `active` ở Tim mạch. W: thêm An vào Da liễu. T: tạo mục thứ hai vì giới hạn chỉ áp dụng trong cùng chuyên khoa. (BR-02)
- **AC-1.4** [Exception] G: An có mục `active` ở Tim mạch. W: thêm An vào Tim mạch lần nữa (có hoặc không chỉ định bác sĩ), kể cả hai yêu cầu đồng thời. T: chỉ một mục `active`; yêu cầu thừa bị từ chối, thông báo tiếng Việt cho biết bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này. (BR-02)
- **AC-1.5** [Invalid data] G: đang thêm mục chờ. W: thiếu bệnh nhân, chuyên khoa hoặc mức ưu tiên, hoặc mức ngoài `urgent`, `high`, `normal`. T: từ chối, thông báo tiếng Việt chỉ rõ trường sai, không đổi âm thầm sang mặc định, không tạo mục. (BR-02)
- **AC-1.6** [Invalid data] G: đang thêm mục chờ. W: bệnh nhân, chuyên khoa hoặc bác sĩ chỉ định không tồn tại, hoặc bác sĩ không thuộc chuyên khoa đã chọn. T: từ chối, thông báo tiếng Việt không lộ chi tiết kỹ thuật, không tạo mục. (BR-02, BR-03 c)
- **AC-1.7** [Exception - phân quyền] G: bệnh nhân An đăng nhập. W: An cố thêm chính An (hoặc người khác) vào danh sách chờ, xem danh sách chờ hoặc gỡ một mục chờ. T: từ chối "Không đủ quyền". (BR-02, BR-14)

### 3.2 US-02 - Bệnh nhân nhận đề xuất khi một khung giờ trở nên khả dụng (Must, P1)

**Là** bệnh nhân đang trong danh sách chờ, **Tôi muốn** được hệ thống tự động đề xuất một khung giờ vừa trống phù
hợp với chuyên khoa (và bác sĩ, nếu có chỉ định) của mình, **Để** được khám sớm hơn mà không cần nhân viên gọi
điện.

Independent Test: có sẵn mục chờ, hủy một lịch ở slot còn hơn 30 phút, bệnh nhân đứng đầu mở danh sách đề xuất.

- **AC-2.1** [Happy path] G: S có lịch `booked` của Linh; An có mục `active` Tim mạch mức `urgent`, là ứng viên hợp lệ duy nhất. W: Linh hủy thành công. T: đúng một đề xuất `pending` cho An gắn S, hạn = thời điểm tạo + 15 phút; S vẫn `available`; ở lần mở hoặc làm mới kế tiếp An thấy bác sĩ, chuyên khoa, ngày giờ, trạng thái, hạn. (BR-01, BR-05, BR-06, BR-10, BR-11)
- **AC-2.2** [Alternative flow] G: S bị nhân viên chặn giờ (`booked`, không có lịch hẹn), An hợp lệ. W: nhân viên mở lại S. T: tạo đề xuất `pending` cho An như AC-2.1. (BR-01)
- **AC-2.3** [Alternative flow] G: lịch ở S đã `confirmed`, An hợp lệ. W: lịch bị hủy (bởi bệnh nhân hoặc nhân viên). T: tạo đề xuất như với lịch `booked` ở AC-2.1. (BR-01; HT-GAP-19)
- **AC-2.4** [Thứ tự chọn] G: ở Tim mạch có Huy `normal` vào 07:00, Nhi `high` vào 09:00, Nam `high` vào 08:00. W: S khả dụng. T: đề xuất cho Nam; cùng mức và cùng thời điểm vào thì mục có mã nhỏ hơn được chọn. (BR-04)
- **AC-2.5** [Phù hợp chuyên khoa và bác sĩ] G: An `urgent` chờ Tim mạch chỉ định bác sĩ Tuấn; Nhi `urgent` chờ Da liễu; Huy `normal` chờ Tim mạch không chỉ định. W: S (bác sĩ Hùng) khả dụng. T: bỏ qua An, Nhi; đề xuất cho Huy. (BR-03 b, c)
- **AC-2.6** [Xung đột lịch - trùng giờ] G: An `urgent` có lịch hoạt động ở bác sĩ khác trùng giờ S; Huy `normal` hợp lệ. W: S khả dụng. T: bỏ qua An (mục vẫn `active`), đề xuất cho Huy. (BR-03 d; HT-GAP-03)
- **AC-2.7** [Xung đột lịch - đang giữ đề xuất trùng giờ] G: An có mục `active` ở Tim mạch và Da liễu; qua mục Da liễu đang giữ `pending` cho slot T trùng giờ S. W: S khả dụng. T: mục Tim mạch của An không nhận đề xuất cho S; xét người kế tiếp. (BR-03 f, BR-15)
- **AC-2.8** [Lead time] G: S bắt đầu sau 20 phút (giờ Asia/Ho_Chi_Minh). W: lịch ở S bị hủy. T: không tạo đề xuất, S giữ `available`; nếu S bắt đầu sau đúng 30 phút hoặc hơn thì tạo bình thường. (BR-16)
- **AC-2.9** [Không kích hoạt] G: có ứng viên hợp lệ ở Tim mạch. W: nhân viên tạo slot mới cho bác sĩ Hùng, hoặc seed được nạp, hoặc chỉ đổi giờ một slot `available`. T: không tạo đề xuất. (BR-01)
- **AC-2.10** [Danh sách chờ trống] G: không có mục `active` phù hợp S. W: lịch ở S bị hủy. T: hủy trả kết quả như hiện tại, không tạo đề xuất, S giữ `available`. (BR-12)
- **AC-2.11** [Một đề xuất mỗi slot] G: S `available`, có `pending` còn hạn cho An. W: có thêm yêu cầu xét S (ví dụ hai lời gọi xét S đồng thời). T: không có `pending` thứ hai, đề xuất của An không đổi; nếu trong lúc đó S bị đặt trực tiếp thì đề xuất của An chuyển `superseded` theo FR-032 (AC-4.9). (BR-05, BR-10; D-34)
- **AC-2.12** [Exception - lỗi khi xét đề xuất] G: việc xét đề xuất gặp lỗi sau khi hủy hoặc mở lại đã hoàn tất. W: lỗi xảy ra. T: hủy hoặc mở lại vẫn trả thành công như hiện tại; S vẫn `available`; log mức error kèm mã slot và lý do kích hoạt; không tạo đề xuất cho lần đó, không tự khôi phục. (BR-01, FR-024; D-32)
- **AC-2.13** [Quyền riêng tư] G: An và Linh đều có đề xuất. W: An xem danh sách đề xuất. T: An chỉ thấy đề xuất của chính An, mới nhất trước, không thấy danh sách chờ, vị trí hay thông tin bệnh nhân khác; nhân viên gọi chức năng xem đề xuất của bệnh nhân bị từ chối "Không đủ quyền". (BR-11, BR-14)
- **AC-2.14** [Một đề xuất mỗi mục chờ] G: mục Tim mạch của An (`urgent`) giữ `pending` cho slot T Tim mạch, T không trùng giờ S; Huy (`normal`) hợp lệ. W: S khả dụng. T: mục của An không được xét, đề xuất cho Huy; khi đề xuất cho T kết thúc mà mục vẫn `active` thì mục lại được xét ở lần kích hoạt sau. (BR-05)
- **AC-2.15** [Một đề xuất mỗi mục chờ - chuyên khoa khác] G: mục Tim mạch của An giữ `pending` cho T; mục Da liễu của An đứng đầu cho slot U (Da liễu), U không trùng T. W: U khả dụng. T: An nhận `pending` riêng cho U qua mục Da liễu; nếu U trùng giờ T thì bỏ qua An. (BR-05, BR-03 f, BR-15)
- **AC-2.16** [Trùng giờ - chạm mép] G: An (`urgent`) có lịch 08:00-08:30; S là 08:30-09:00 cùng ngày; Huy (`normal`) hợp lệ. W: S khả dụng. T: An nhận đề xuất (chạm mép không trùng); nếu lịch của An là 08:15-08:45 thì bỏ qua An, đề xuất cho Huy. (BR-03 d, FR-031; D-31)
- **AC-2.17** [Đặt trực tiếp không đóng mục chờ] G: An có mục `active` Tim mạch và tự đặt trực tiếp slot T Tim mạch. W: một slot S khác của Tim mạch khả dụng. T: mục của An vẫn `active`; An vẫn là ứng viên nếu S không trùng giờ T, trùng thì bị bỏ qua. (BR-03 d, FR-028; D-28)

### 3.3 US-03 - Bệnh nhân chấp nhận đề xuất để có lịch hẹn (Must, P1)

**Là** bệnh nhân nhận được đề xuất, **Tôi muốn** chấp nhận đề xuất trong thời hạn phản hồi, **Để** có ngay lịch
hẹn ở khung giờ đó.

Independent Test: tạo sẵn một đề xuất `pending` cho An làm dữ liệu kiểm thử, An chấp nhận.

- **AC-3.1** [Happy path] G: An có `pending` còn hạn cho S, S `available`, An không có lịch hoạt động trùng giờ S. W: An chấp nhận, chọn `in_person`. T: trong một thao tác nguyên tử: lịch `booked` (chờ xác nhận) hình thức `in_person` của An ở S, S `booked`, mục chờ `fulfilled`, đề xuất `accepted`; An thấy lịch mới; mục chờ không còn `pending` nào khác. (BR-07, BR-05; D-26)
- **AC-3.2** [Slot không còn khả dụng - đặt trực tiếp] G: An có `pending` cho S, Linh đã đặt trực tiếp S. W: An chấp nhận. T: từ chối "Khung giờ không còn khả dụng"; đề xuất `superseded`; không có lịch mới cho An; lịch của Linh không bị ảnh hưởng; mục của An vẫn `active`. (BR-10)
- **AC-3.3** [Slot không còn khả dụng - nhân viên chặn giờ] G: An có `pending` cho S, nhân viên đã chặn giờ S. W: An chấp nhận. T: như AC-3.2. (BR-10)
- **AC-3.4** [Đồng thời - đặt trực tiếp và chấp nhận] G: An có `pending` cho S. W: An chấp nhận và Linh đặt trực tiếp S cùng lúc. T: đúng một thao tác thành công, S có đúng một lịch hoạt động; Linh thắng thì An nhận kết quả như AC-3.2; An thắng thì Linh nhận "Khung giờ đã được đặt"; không có lỗi hệ thống. (BR-10; HT-BR-07, HT-BR-08)
- **AC-3.5** [Đồng thời - chấp nhận lặp] G: An có `pending` cho S. W: An gửi hai yêu cầu chấp nhận cùng lúc. T: chỉ một lịch được tạo; yêu cầu còn lại bị từ chối vì đề xuất không còn chờ phản hồi. (BR-07)
- **AC-3.6** [Hết hạn phản hồi] G: hạn đã qua, kể cả khi sweeper chưa chuyển trạng thái. W: An chấp nhận. T: từ chối với thông báo đề xuất đã hết hạn, không tạo lịch. (BR-06, BR-09)
- **AC-3.7** [Invalid data - chủ sở hữu] G: đề xuất X thuộc Linh. W: An chấp nhận hoặc từ chối X. T: từ chối "Không đủ quyền", không lộ nội dung đề xuất của Linh, X giữ nguyên. (BR-14)
- **AC-3.8** [Invalid data - không tồn tại hoặc sai trạng thái] G: mã đề xuất không tồn tại hoặc không phải số, hoặc đề xuất đã `accepted`, `declined`, `expired`, `superseded`. W: An chấp nhận. T: từ chối "Không tìm thấy đề xuất" hoặc "Đề xuất không còn hiệu lực", dữ liệu không đổi. (BR-07)
- **AC-3.9** [Exception - phân quyền] G: nhân viên đăng nhập. W: nhân viên chấp nhận hoặc từ chối đề xuất thay bệnh nhân. T: từ chối "Không đủ quyền". (BR-14)
- **AC-3.10** [Alternative flow - khám online] G: như AC-3.1. W: An chấp nhận, chọn `online`. T: như AC-3.1, lịch có hình thức `online`. (BR-07, FR-026; D-26)
- **AC-3.11** [Invalid data - hình thức khám] G: An có `pending` còn hạn cho S. W: chấp nhận không chọn hình thức khám hoặc gửi giá trị khác `in_person`, `online`. T: từ chối, thông báo tiếng Việt chỉ rõ thiếu hoặc không hợp lệ, không đổi âm thầm, không tạo lịch, đề xuất giữ `pending`. (BR-07, FR-026; D-26)
- **AC-3.12** [Xung đột lịch - trùng giờ khi chấp nhận] G: An có `pending` còn hạn cho S, sau đó tự đặt lịch ở bác sĩ khác trùng giờ S. W: An chấp nhận đề xuất cho S. T: từ chối, thông báo tiếng Việt về lịch trùng giờ; không lịch mới; S giữ `available`; đề xuất giữ `pending` tới khi An từ chối hoặc hết hạn; An vẫn từ chối được. (BR-07, BR-03 d, FR-027; D-27)

### 3.4 US-04 - Từ chối hoặc không phản hồi thì đề xuất chuyển cho người kế tiếp (Must, P2)

**Là** bệnh nhân nhận được đề xuất không phù hợp, **Tôi muốn** từ chối đề xuất mà vẫn giữ chỗ trong danh sách
chờ, **Để** khung giờ đó nhanh chóng được chuyển cho người khác.

Independent Test: tạo `pending` cho An với Huy là ứng viên kế tiếp; An từ chối, hoặc để quá hạn rồi gọi một
lượt quét.

- **AC-4.1** [Từ chối - happy path] G: An có `pending` cho S, Huy là ứng viên hợp lệ kế tiếp. W: An từ chối. T: đề xuất của An `declined`; tạo `pending` mới cho S cho Huy, hạn 15 phút từ lúc tạo; mục của An vẫn `active`. (BR-08)
- **AC-4.2** [Không đề xuất lại slot đã từ chối] G: An đã từ chối đề xuất cho S. W: S sau này khả dụng lần nữa (ví dụ Huy chấp nhận rồi hủy). T: An không được đề xuất S nữa nhưng vẫn là ứng viên cho slot phù hợp khác. (BR-03 e, BR-08)
- **AC-4.3** [Không phản hồi trong thời hạn] G: An có `pending` cho S, không phản hồi. W: hạn trôi qua (15 phút mặc định; luôn là số nguyên 1 đến 29 theo FR-011). T: trong tối đa 60 giây sau hạn đề xuất `expired`; tạo đề xuất kế tiếp cho Huy (nếu còn ứng viên và đủ lead time); mục của An vẫn `active`; An không được đề xuất lại S. (BR-09, BR-03 e; D-33)
- **AC-4.4** [Tất cả từ chối hoặc hết hạn] G: chỉ An và Huy là ứng viên hợp lệ cho S. W: cả hai lần lượt từ chối hoặc để hết hạn. T: không còn `pending` cho S; S giữ `available` để đặt trực tiếp. (BR-12)
- **AC-4.5** [Lead time khi chuyển người kế tiếp] G: An để hết hạn khi S chỉ còn 25 phút nữa bắt đầu. W: hệ thống xét người kế tiếp. T: không tạo đề xuất mới, S giữ `available`. (BR-16)
- **AC-4.6** [Đồng thời - chấp nhận và hết hạn] G: An gửi chấp nhận đúng lúc hạn kết thúc trong khi lượt quét đang chạy. W: hai thao tác đồng thời. T: đề xuất có đúng một trạng thái cuối (`accepted` nếu chấp nhận được ghi nhận trước hạn, ngược lại `expired`); không có trường hợp vừa tạo lịch cho An vừa đề xuất cho người kế tiếp. (BR-06, BR-07, BR-09)
- **AC-4.7** [Đồng thời - quét chồng] G: hai lượt quét chạy chồng trên cùng một đề xuất quá hạn. W: cả hai cùng xử lý. T: đề xuất chỉ chuyển `expired` một lần; S có tối đa một `pending` mới. (BR-05, BR-09)
- **AC-4.8** [Invalid data - sai trạng thái] G: đề xuất của An đã `expired` (hoặc một trạng thái cuối khác). W: An từ chối. T: từ chối "Đề xuất không còn hiệu lực", trạng thái không đổi. (BR-08)
- **AC-4.9** [Slot đã bị đặt trực tiếp - từ chối hoặc hết hạn] G: An có `pending` cho S, Huy hợp lệ kế tiếp, Linh đã đặt trực tiếp S nhưng hệ thống chưa phát hiện. W: An từ chối, hoặc hạn trôi qua và lượt quét chạy. T: đề xuất `superseded` (không phải `declined`, `expired`); không đề xuất mới cho S (Huy không nhận); mục của An vẫn `active`; khi từ chối, An nhận "Khung giờ không còn khả dụng"; không có thao tác thì `superseded` chậm nhất ở lượt quét kế tiếp, tối đa 60 giây sau khi S bị đặt. (BR-10, FR-032; D-34)
- **AC-4.10** [Hiển thị đề xuất bị thay thế] G: đề xuất của An đã `superseded` vì S bị đặt trực tiếp. W: An mở danh sách đề xuất. T: đề xuất vẫn hiển thị "Khung giờ không còn khả dụng", không có Chấp nhận, Từ chối; nếu vẫn gửi phản hồi thì "Đề xuất không còn hiệu lực", trạng thái không đổi; đề xuất `superseded` vì nhân viên gỡ mục chờ (AC-6.3) hiển thị "Đề xuất không còn hiệu lực". (BR-10, BR-11, FR-014, FR-032; D-34, D-35)
- **AC-4.11** [Invalid data - cấu hình thời hạn phản hồi] G: thời hạn cấu hình là 0, 30, 15.5 hoặc chuỗi không phải số. W: ứng dụng khởi động. T: báo lỗi rõ ràng nêu khoảng hợp lệ 1 đến 29 phút và không khởi động, không thay bằng mặc định; giá trị 1 hoặc 29 khởi động bình thường; không cấu hình thì thời hạn là 15 phút. (BR-06, BR-16, FR-011; D-33)

### 3.5 US-05 - Nhân viên theo dõi danh sách chờ và trạng thái đề xuất (Should, P3)

**Là** nhân viên điều phối, **Tôi muốn** xem danh sách chờ cùng đề xuất đang chờ phản hồi của từng mục, **Để**
biết slot nào đang được đề xuất cho ai mà không cần gọi điện kiểm tra.

Independent Test: tạo vài mục chờ và một đề xuất `pending`, nhân viên xem danh sách chờ và danh sách lịch hẹn.
Ranh giới (R-07): phần xem các mục `active` thuộc US-01; US-05 bổ sung đề xuất `pending` và hạn của từng mục.

- **AC-5.1** [Happy path] G: có các mục `active`, một mục đang có `pending`. W: nhân viên xem danh sách chờ. T: mỗi mục hiển thị bệnh nhân, chuyên khoa, bác sĩ chỉ định (nếu có), mức ưu tiên, thời điểm vào, trạng thái; mục có `pending` hiển thị khung giờ được đề xuất và hạn phản hồi. (BR-14)
- **AC-5.2** [Alternative flow] G: An vừa chấp nhận đề xuất. W: nhân viên xem lịch hẹn của ngày khám. T: lịch mới của An ở `booked`, xác nhận hoặc hủy được như luồng hiện có; mục của An không còn trong danh sách `active`. (BR-07)
- **AC-5.3** [Ngoài phạm vi] G: An đã từ chối hoặc để hết hạn một đề xuất. W: nhân viên xem danh sách chờ. T: chỉ hiển thị `pending` hiện tại của mỗi mục; không hiển thị lịch sử đề xuất đã từ chối hoặc hết hạn. (BR-14)

### 3.6 US-06 - Nhân viên gỡ bệnh nhân khỏi danh sách chờ (Could, P4)

**Là** nhân viên điều phối, **Tôi muốn** gỡ một bệnh nhân khỏi danh sách chờ khi bệnh nhân không còn nhu cầu,
**Để** hệ thống không đề xuất khung giờ cho người không còn cần.

Independent Test: tạo một mục `active`, nhân viên gỡ, rồi làm trống một slot phù hợp.

- **AC-6.1** [Happy path] G: An có mục `active` ở Tim mạch, không có `pending`. W: nhân viên gỡ mục đó. T: mục `removed`; An không còn là ứng viên cho slot Tim mạch; nhân viên thêm lại An vào Tim mạch được. (BR-02, BR-03 a)
- **AC-6.2** [Exception - sai trạng thái] G: mục đã `fulfilled` hoặc `removed`. W: nhân viên gỡ mục đó. T: từ chối, thông báo tiếng Việt về trạng thái, dữ liệu không đổi. (BR-02)
- **AC-6.3** [Gỡ mục chờ đang có đề xuất] G: mục Tim mạch của An giữ `pending` cho S, Huy hợp lệ kế tiếp. W: nhân viên gỡ mục của An. T: trong cùng thao tác mục `removed` và đề xuất của An `superseded`; sau khi gỡ xong tạo `pending` mới cho S cho Huy (nếu đủ lead time); An chấp nhận đề xuất cũ thì bị từ chối "Đề xuất không còn hiệu lực". (BR-02, BR-10, FR-029; D-29)

### 3.7 Kiểm đếm và độ bao phủ

| Story | US-01 | US-02 | US-03 | US-04 | US-05 | US-06 | Tổng |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Số AC (khớp `spec.md`) | 7 | 17 | 12 | 11 | 3 | 3 | **53** |

Phân loại theo loại tình huống của workbook (theo `AcceptanceCriteria.md` mục 3.1 cho US-02 đến US-04; theo
nhãn `spec.md` cho US-01, US-05, US-06 và AC-4.11): Happy Path: AC-1.1, AC-2.1, AC-3.1, AC-4.1, AC-5.1, AC-6.1. Alternative:
AC-1.2, AC-1.3, AC-2.2 đến AC-2.5, AC-2.15, AC-2.17, AC-3.10, AC-4.2, AC-5.2. Exception: AC-1.4, AC-1.7,
AC-2.8 đến AC-2.10, AC-2.12, AC-2.13, AC-3.5, AC-3.7, AC-3.9, AC-4.4, AC-4.5, AC-6.2. Timeout: AC-3.6, AC-4.3
đến AC-4.6, AC-4.9. Conflict: AC-2.6, AC-2.7, AC-2.11, AC-2.14, AC-2.16, AC-3.2 đến AC-3.4, AC-3.12, AC-4.6,
AC-4.7, AC-4.9, AC-4.10. Invalid data: AC-1.5, AC-1.6, AC-3.8, AC-3.11, AC-4.8, AC-4.11. AC-5.3 [Ngoài phạm
vi] và AC-6.3 [Gỡ mục chờ đang có đề xuất] giữ nhãn riêng của `spec.md`, nguồn chưa xếp loại. Một AC có thể thuộc
nhiều loại.

AC còn thiếu đã được WB-2 ghi nhận (`RequirementTraceability.md` mục 3, chưa thành AC): MA-03 (khởi động lại),
MA-04 (lỗi 400 của API-02, 404 của API-03, 404 và 409 hết hạn của API-06), MA-05 (đổi giờ slot đang có
`pending`), MA-06, MA-07 (chấp nhận đồng thời với gỡ mục chờ), MA-08. Không được tự thêm AC; test cho các điểm
này chỉ kiểm chứng hợp đồng đã ghi ở mục 5.

## 4. Data Model

Nguồn: `specs/001-waiting-list/data-model.md`, `bai-nop/day2/design-context/DataModel.md`. Thực thể, vòng đời là
Human quyết định (D-02, D-16, D-17, D-20, D-24, D-25, D-29, D-34, D-35); tên cột, kiểu, chỉ mục, CHECK là AI đề
xuất đã qua Human checkpoint của `DataModel.md` mục 6.

### 4.1 Tổng quan thay đổi

| Bảng | Thay đổi |
| --- | --- |
| ENT-01 `waiting_list_entries` | THÊM: mục chờ |
| ENT-02 `appointment_offers` | THÊM: đề xuất lịch hẹn, thực thể độc lập với vòng đời riêng (D-24) |
| 6 bảng hiện có | KHÔNG đổi cột, không đổi CHECK; `slots.status` giữ `available`, `booked` (D-18) |

### 4.2 DDL cho migration

Đặt vào chuỗi SQL của `migrate()` trong `src/db/migrate.js` (sau chỉ mục `one_active_appointment_per_slot`).
Chạy lại nhiều lần không lỗi (`if not exists`, ID-06). Biểu thức `(a) = (b)` là cách viết SQL của "khi và chỉ
khi" trong `data-model.md`.

```sql
create table if not exists waiting_list_entries (
  id serial primary key,
  patient_id integer not null references patients(id),
  specialization_id integer not null references specializations(id),
  doctor_id integer references doctors(id),
  priority varchar(10) not null check (priority in ('urgent', 'high', 'normal')),
  status varchar(20) not null default 'active' check (status in ('active', 'fulfilled', 'removed')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  check ((status = 'active') = (closed_at is null))
);

create unique index if not exists one_active_entry_per_patient_specialty
  on waiting_list_entries(patient_id, specialization_id)
  where status = 'active';

create index if not exists waiting_list_entries_active_spec_idx
  on waiting_list_entries(specialization_id, created_at, id)
  where status = 'active';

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
  check (expires_at > created_at),
  check ((status = 'accepted') = (appointment_id is not null)),
  check ((status = 'superseded') = (superseded_reason is not null)),
  check ((status = 'pending') = (closed_at is null))
);

create unique index if not exists one_pending_offer_per_slot
  on appointment_offers(slot_id) where status = 'pending';

create unique index if not exists one_pending_offer_per_entry
  on appointment_offers(waiting_list_entry_id) where status = 'pending';

create index if not exists appointment_offers_patient_idx
  on appointment_offers(patient_id, created_at desc, id desc);

create index if not exists appointment_offers_pending_expiry_idx
  on appointment_offers(expires_at) where status = 'pending';

create index if not exists appointment_offers_slot_patient_idx
  on appointment_offers(slot_id, patient_id);
```

`resetData()` trong `src/db/seed.js:3-13` thêm `appointment_offers`, `waiting_list_entries` vào lệnh `truncate`.
Không có dữ liệu mẫu cho hai bảng mới (R-12).

### 4.3 Quyết định mô hình dữ liệu

| Mã | Quyết định | Nguồn |
| --- | --- | --- |
| DM-01 | Đề xuất là bảng riêng, không phải một trạng thái của `appointments` | D-24 |
| DM-02 | Không thêm trạng thái "đang giữ" cho slot; slot vẫn `available` khi có `pending` | D-18; `DataModel.md` mục 6 (Human bác bỏ giá trị `offered`) |
| DM-03 | `appointment_offers.patient_id` sao chép từ mục chờ lúc tạo, không bao giờ đổi; dùng cho kiểm quyền sở hữu và trùng giờ | BR-14; `data-model.md` mục 3 |
| DM-04 | Hạng ưu tiên (`urgent` 1, `high` 2, `normal` 3) tính bằng `case` trong truy vấn, không lưu cột | BR-04; `data-model.md` mục 2 |
| DM-05 | `superseded_reason` (`slot_taken`, `entry_removed`) để hiển thị thông báo theo nguyên nhân | D-35 |
| DM-06 | `closed_at` ở hai bảng phục vụ CHECK vòng đời và đo KPI | `RequirementTraceability.md` UC-03 |
| DM-07 | `priority`, `doctor_id` chỉ ghi khi thêm; không có chuyển trạng thái nào sửa hai cột này | D-30 |
| DM-08 | Hoãn chỉ mục tùy chọn `appointments(patient_id)` tới khi có số liệu | `DataModel.md` mục 6 (Human đồng ý hoãn) |
| DM-09 | Không có bảng outbox trong MVP | D-32 |
| DM-10 | Thời gian: `created_at`, `expires_at` là `timestamptz` dựa trên `now()` của CSDL cho tạo, chấp nhận và quét; giờ slot so sau khi đổi bằng `at time zone 'Asia/Ho_Chi_Minh'` | D-21; R-06 |

Bất biến (`data-model.md` mục 6): I-W1 mỗi slot tối đa một `pending`; I-W2 mỗi mục chờ tối đa một `pending`; I-W3
mỗi bệnh nhân tối đa một mục `active` mỗi chuyên khoa; I-W4 đề xuất `accepted` có đúng một lịch hẹn và mục chờ
`fulfilled`; I-W5 mục `fulfilled` có đúng một đề xuất `accepted`; I-W6 đề xuất `pending` luôn thuộc mục `active`;
I-W7 hạn phản hồi kết thúc trước giờ bắt đầu slot ít nhất 1 phút (lead time 30, TTL tối đa 29).

### 4.4 Ánh xạ sang đối tượng API

| Đối tượng | Trường | Nguồn dữ liệu |
| --- | --- | --- |
| Mục chờ (nhân viên) | `id, patientId, patientName, patientPhone, specializationId, specialization, doctorId, doctorName, priority, status, createdAt, pendingOffer` | ENT-01 nối `patients` (tên, số điện thoại, D-36), `specializations`, `doctors`; `pendingOffer` từ ENT-02 |
| Đề xuất (bệnh nhân) | `id, status, supersededReason, slotId, doctorId, doctorName, specialization, room, date, startTime, endTime, createdAt, expiresAt, remainingSeconds, appointmentId` | ENT-02 nối `slots`, `doctors`, `specializations` |

Định dạng: `date` là `YYYY-MM-DD`, `startTime`, `endTime` là `HH:MM` (giờ địa phương); `createdAt`, `expiresAt`
là ISO 8601 UTC; `remainingSeconds` là số nguyên không âm tính tại máy chủ lúc đọc.

## 5. API Contract

Nguồn: `specs/001-waiting-list/contracts/` (`README.md`, `waiting-list.md`, `offers.md`). Đường dẫn
`GET /api/my-offers`, nguyên tắc "chỉ thêm endpoint", `type` bắt buộc, kiểm trùng giờ khi chấp nhận, xử lý khi gỡ
mục chờ, không có endpoint sửa là Human quyết định (D-07, D-24, D-26, D-27, D-29, D-30); các đường dẫn, mã lỗi,
thông báo còn lại là AI đề xuất theo quy ước 16 endpoint hiện có.

### 5.1 Quy ước chung

- JSON hai chiều. Thành công `{ "data": ... }`; lỗi `{ "error": "<tiếng Việt>" }`.
- Header `X-Demo-User-Id` bắt buộc; thiếu hoặc sai trả 401 như HT-BR-02. Sai vai trò trả 403 `Không đủ quyền`
  (`requireRole`). Quyền sở hữu đề xuất kiểm ở service, không dựa vào header.
- `:id` trên đường dẫn phải là số nguyên dương viết đầy đủ (`"12abc"` không hợp lệ, tránh HT-GAP-11); không hợp
  lệ thì xử lý như không tìm thấy (404).
- Route chỉ đọc các trường đã khai báo, không ghép `...req.body` (tránh HT-GAP-07).
- Lỗi không lường trước trả 500 `Lỗi máy chủ`, không lộ thông báo PostgreSQL (HT-GAP-06).
- Lỗi Engine khi được gọi sau `commit` (hủy, mở lại, từ chối, gỡ mục chờ) không đổi response; chỉ ghi log (D-32).
- Offer Engine và sweeper không có endpoint, không có API kích hoạt thủ công.

### 5.2 Bảng endpoint

| ID | Method, path | Role | Request | Response thành công | Lỗi (HTTP `thông báo`) | US, AC |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | `POST /api/waiting-list` | staff | Body: `patientId` (số nguyên, bắt buộc), `specializationId` (số nguyên, bắt buộc), `doctorId` (số nguyên hoặc `null`, tùy chọn, phải thuộc chuyên khoa), `priority` (`urgent`, `high`, `normal`, bắt buộc) | `201 { data: <Mục chờ> }`, `status = active`, `pendingOffer = null`, `createdAt` do máy chủ ghi. KHÔNG kích hoạt Engine (BR-01, BR-13) | 400 `Thiếu patientId`, `Thiếu specializationId`, `Thiếu priority`, `Mức ưu tiên không hợp lệ`, `Bác sĩ không thuộc chuyên khoa đã chọn`; 403 `Không đủ quyền`; 404 `Không tìm thấy bệnh nhân`, `Không tìm thấy chuyên khoa`, `Không tìm thấy bác sĩ`; 409 `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` | US-01; AC-1.1 đến AC-1.7 |
| API-02 | `GET /api/waiting-list` | staff | Query tùy chọn: `status` (`active` mặc định, `fulfilled`, `removed`), `specializationId` | `200 { data: [<Mục chờ>] }` sắp theo tên chuyên khoa (bảng chữ cái tiếng Việt, D3-22), rồi thứ tự BR-04; rỗng trả `[]` | 400 `Trạng thái mục chờ không hợp lệ`; 403 `Không đủ quyền` | US-01, US-05; AC-1.1, AC-5.1 đến AC-5.3 |
| API-03 | `POST /api/waiting-list/:id/remove` | staff | Không có body | `200 { data: <Mục chờ> }`, `status = removed`, `pendingOffer = null`; đề xuất `pending` của mục thành `superseded` (`entry_removed`), sau `commit` gọi Engine | 403 `Không đủ quyền`; 404 `Không tìm thấy mục chờ`; 409 `Chỉ gỡ được mục chờ đang hoạt động` | US-06; AC-6.1 đến AC-6.3 |
| API-04 | `GET /api/my-offers` | patient | Không có query | `200 { data: [<Đề xuất>] }` mọi đề xuất của bệnh nhân đang gọi, `createdAt` giảm dần rồi `id` giảm dần; rỗng trả `[]` | 401 (HT-BR-02); 403 `Không đủ quyền` | US-02, US-04; AC-2.1, AC-2.13, AC-4.10 |
| API-05 | `POST /api/offers/:id/accept` | patient (chủ sở hữu) | Body: `type` (`in_person` hoặc `online`, bắt buộc) | `200 { data: { offer: <Đề xuất>, appointment: <Lịch hẹn> } }`; `appointment` đúng hình dạng đối tượng lịch hẹn hiện có, `status = booked` | 400 `Thiếu type`, `Hình thức khám không hợp lệ`; 403 `Không đủ quyền`; 404 `Không tìm thấy đề xuất`; 409 `Đề xuất không còn hiệu lực`, `Đề xuất đã hết hạn`, `Khung giờ không còn khả dụng`, `Đã có lịch hẹn khác trùng giờ` | US-03; AC-3.1 đến AC-3.12, AC-4.6, AC-6.3 |
| API-06 | `POST /api/offers/:id/decline` | patient (chủ sở hữu) | Không có body | `200 { data: <Đề xuất> }`, `status = declined`; sau `commit` gọi Engine lý do `offer_declined` | 403 `Không đủ quyền`; 404 `Không tìm thấy đề xuất`; 409 `Đề xuất không còn hiệu lực`, `Đề xuất đã hết hạn`, `Khung giờ không còn khả dụng` (đề xuất thành `superseded`, không gọi Engine) | US-04; AC-4.1, AC-4.2, AC-4.8 đến AC-4.10 |

Thứ tự kiểm lỗi của API-05: vai trò, dữ liệu vào (`type`), tồn tại, quyền sở hữu, trạng thái và hạn, slot, trùng
giờ (`contracts/offers.md`; R-13). Mọi endpoint mới: 500 `Lỗi máy chủ` cho lỗi không lường trước (FR-025).

### 5.3 Ví dụ payload

API-01 (header `X-Demo-User-Id: 2`, nhân viên Mai; `quickstart.md` K-1):

```json
{ "patientId": 1, "specializationId": 1, "doctorId": 4, "priority": "urgent" }
```

```json
{ "data": { "id": 7, "patientId": 1, "patientName": "Nguyễn Minh An", "patientPhone": "0901 000 001",
  "specializationId": 1, "specialization": "Tim mạch", "doctorId": 4, "doctorName": "BS. Hoàng Anh Tuấn",
  "priority": "urgent", "status": "active", "createdAt": "2026-11-25T02:15:00.000Z", "pendingOffer": null } }
```

Lỗi khi gửi lại cùng yêu cầu: `409 { "error": "Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này" }`.

API-02 `GET /api/waiting-list?status=active&specializationId=1` (mục có đề xuất `pending`, `contracts/waiting-list.md`):

```json
{ "data": [ { "id": 7, "patientId": 1, "patientName": "Nguyễn Minh An", "patientPhone": "0901 000 001",
  "specializationId": 1, "specialization": "Tim mạch", "doctorId": 4, "doctorName": "BS. Hoàng Anh Tuấn",
  "priority": "urgent", "status": "active", "createdAt": "2026-11-25T02:15:00.000Z",
  "pendingOffer": { "id": 31, "slotId": 8, "doctorName": "BS. Hoàng Anh Tuấn", "date": "2026-11-26",
    "startTime": "15:30", "endTime": "16:00", "expiresAt": "2026-11-25T02:45:00.000Z", "remainingSeconds": 540 } } ] }
```

API-03 `POST /api/waiting-list/7/remove`: `200 { "data": { "id": 7, ..., "status": "removed", "pendingOffer": null } }`
(các trường còn lại như đối tượng Mục chờ). Gỡ lại: `409 { "error": "Chỉ gỡ được mục chờ đang hoạt động" }`.

API-04 `GET /api/my-offers` (header `X-Demo-User-Id: 1`, An; `contracts/offers.md`):

```json
{ "data": [ { "id": 31, "status": "pending", "supersededReason": null, "slotId": 3, "doctorId": 1,
  "doctorName": "BS. Phạm Mạnh Hùng", "specialization": "Tim mạch", "room": "A-201", "date": "2026-11-26",
  "startTime": "09:00", "endTime": "09:30", "createdAt": "2026-11-25T02:30:00.000Z",
  "expiresAt": "2026-11-25T02:45:00.000Z", "remainingSeconds": 812, "appointmentId": null } ] }
```

API-05 `POST /api/offers/31/accept` với body `{ "type": "in_person" }`: `200 { "data": { "offer": { ..., "status":
"accepted", "remainingSeconds": 0, "appointmentId": <mã lịch mới> }, "appointment": { ..., "status": "booked",
"type": "in_person" } } }`; `appointment` có các trường của đối tượng lịch hẹn hiện có (`appointmentRepository.js:5-20`:
`id, patientId, patientName, patientPhone, slotId, status, type, createdAt, doctorId, doctorName, specialization,
room, date, startTime, endTime`). Body `{}`: `400 { "error": "Thiếu type" }`.

API-06 `POST /api/offers/31/decline`: `200 { "data": { "id": 31, "status": "declined", "remainingSeconds": 0, ... } }`.
Slot đã bị đặt trực tiếp: `409 { "error": "Khung giờ không còn khả dụng" }`, đề xuất thành `superseded`.

Giá trị số trong ví dụ là minh họa lấy từ `contracts/` và dữ liệu seed; `...` chỉ phần trường giữ nguyên như
đối tượng tương ứng, không phải cú pháp JSON.

## 6. Component -> File Mapping & Convention

### 6.0 Phạm vi implement trong workshop (ghi chú Day 3, không thuộc WB-2)

Coding task đã chọn là **CT-01 "Thêm và xem danh sách chờ"** (D3-01): US-01; API-01, API-02; migration ENT-01.
Trong CT-01, `pendingOffer` của API-02 luôn `null` và ENT-02 thuộc task Offer Engine (D3-03, cần nêu cho QA);
API-03 và mọi giao diện nằm ngoài CT-01 (D3-04); thêm mục chờ không kích hoạt Engine (D3-06; BR-01, BR-13).
Các dòng khác của bảng 6.1 là backlog của dự án đầy đủ.

### 6.1 Bảng ánh xạ (nguồn: `plan.md` Project Structure, Thiết kế thành phần)

| Thành phần | File | Loại | Trách nhiệm | ID |
| --- | --- | :---: | --- | --- |
| Route danh sách chờ | `src/routes/waitingList.routes.js` | MỚI | API-01 đến API-03, `demoAuth`, `requireRole('staff')`, gọi service, bọc lỗi bằng `safeError` | CMP-08 |
| Route đề xuất | `src/routes/offers.routes.js` | MỚI | API-04 đến API-06, `requireRole('patient')`, truyền `req.user.patientId` vào service | CMP-09 |
| Khởi động | `server.js` | SỬA | Gắn 2 router mới TRƯỚC bộ xử lý 404 của `/api` (`server.js:26-32`); trong `start()`: kiểm cấu hình (D-33) rồi `startSweeper()`; không sửa bộ xử lý lỗi chung (`server.js:38-42`) | HT-CMP-01 |
| Service danh sách chờ | `src/services/waitingListService.js` | MỚI | Kiểm đầu vào (FR-003), đổi lỗi chỉ mục duy nhất thành 409 (BR-02), liệt kê, gỡ theo thứ tự khóa toàn cục, sau `commit` gọi Engine; không có chức năng sửa (D-30) | CMP-06 |
| Service đề xuất | `src/services/offerService.js` | MỚI | `listMyOffers`, `acceptOffer` (F-W3), `declineOffer` (F-W4), kiểm quyền sở hữu (BR-14) | CMP-07 |
| Service hiện có | `src/services/appointmentService.js` | SỬA nội bộ | Sau `commit` của `cancelAppointment` gọi `offerEngine.handleSlotFreed` lý do `appointment_cancelled` trong khối bắt lỗi riêng | HT-CMP-14 |
| Service hiện có | `src/services/slotService.js` | SỬA nội bộ | Nhánh mở lại (R-04) và nhánh chặn giờ (D-37) trong giao dịch có khóa dòng; sau `commit` mở lại (`booked` -> `available`) gọi Engine lý do `slot_reopened` | HT-CMP-13 |
| Repository mục chờ | `src/repositories/waitingListRepository.js` | MỚI | SQL: thêm, liệt kê kèm `pending` và tên, số điện thoại (D-36), khóa dòng, gỡ có điều kiện, `fulfilled` có điều kiện (nhận `client`, trả số dòng) | CMP-04 |
| Repository đề xuất | `src/repositories/offerRepository.js` | MỚI | Truy vấn ứng viên (BR-03, BR-04, BR-05 b), chèn, cập nhật có điều kiện, liệt kê theo bệnh nhân, hết hạn và `superseded` hàng loạt | CMP-05 |
| Repository hiện có | `src/repositories/slotRepository.js`, `appointmentRepository.js` | SỬA | Thêm hàm nhận `client` (mở lại slot; đếm lịch hoạt động trong giao dịch); không đổi chữ ký hàm cũ | HT-CMP-17, HT-CMP-18 |
| Offer Engine | `src/engine/offerEngine.js` | MỚI | `handleSlotFreed({ slotId, reason })` (lối vào duy nhất), `evaluateSlot(slotId)` một giao dịch theo R-05 | CMP-01 |
| Sweeper | `src/engine/offerSweeper.js` | MỚI | `sweepOnce()`, `startSweeper()`, `stopSweeper()`; cờ "đang chạy"; test gọi `sweepOnce()` trực tiếp | CMP-02 |
| Cấu hình | `src/engine/offerConfig.js` | MỚI | `OFFER_TTL_MINUTES` 1 đến 29 (mặc định 15), `OFFER_SWEEP_INTERVAL_SECONDS` 5 đến 60 (mặc định 30), sai thì ném lỗi; lead time 30 phút; `APP_TIME_ZONE = 'Asia/Ho_Chi_Minh'` | CMP-03 |
| Helper lỗi | `src/utils/safeError.js` | MỚI | Ghi log rồi đổi lỗi không có `statusCode` thành `httpError(500, "Lỗi máy chủ")` (R-09) | - |
| Migration | `src/db/migrate.js` | SỬA | Thêm DDL mục 4.2 | HT-CMP-03 |
| Seed, reset | `src/db/seed.js` | SỬA | `resetData()` thêm 2 bảng vào `truncate`; không seed bảng mới | HT-CMP-04 |
| Cấu hình mẫu | `.env.example` | SỬA | Thêm `OFFER_TTL_MINUTES`, `OFFER_SWEEP_INTERVAL_SECONDS` | - |
| Test hiện có | `tests/api.test.js` | KHÔNG SỬA | 14 test phải xanh | - |
| Test mới | `tests/waitlist.test.js` | MỚI | Test API với CSDL thật theo AC-x.y, gồm test đồng thời (R-10) | - |
| Unit test (D3-05) | Đường dẫn: Chưa có trong gói WB-2 | MỚI | Test logic service với repository giả lập, không CSDL (D3-05) | - |
| Giao diện | `public/index.html`, `public/js/views/staff.js`, `public/js/views/patient.js`, `public/js/state.js`, `public/styles.css` | SỬA | Khu Danh sách chờ (staff), thẻ đề xuất có đếm ngược, Chấp nhận, Từ chối, polling 30 giây (patient), nhãn tiếng Việt; mọi giá trị qua `escapeHtml` | CMP-10, CMP-11 |

### 6.2 Giao diện nội bộ của Engine (`ApiEventCatalogue.md`)

| ID | Lời gọi | Bên gọi | Thời điểm |
| --- | --- | --- | --- |
| INT-01 | `handleSlotFreed`, `appointment_cancelled` | `appointmentService.cancelAppointment` | Sau `commit`, `release` |
| INT-02 | `handleSlotFreed`, `slot_reopened` | `slotService.updateSlot` | Sau `commit` khi slot thật sự `booked` -> `available` |
| INT-03 | `handleSlotFreed`, `offer_declined` | `offerService.declineOffer` | Sau `commit`, chỉ khi đề xuất thành `declined` |
| INT-04 | `handleSlotFreed`, `offer_expired` | `offerSweeper` | Sau khi bước `superseded` và `expired` đều `commit` |
| INT-05 | `handleSlotFreed`, `entry_removed` | `waitingListService` (gỡ) | Sau `commit` của gỡ mục chờ đang có `pending` |
| INT-06, INT-07 | `sweepOnce`; `startSweeper`, `stopSweeper` | `setInterval`; `server.js` `start()` | Mỗi chu kỳ; khi khởi động (test import `app` không khởi động sweeper) |
| INT-08 | Nạp và kiểm cấu hình | `server.js` trước khi lắng nghe | TTL ngoài 1 đến 29: báo lỗi, thoát mã 1 |
| INT-09 | `evaluateSlot(slotId)` | Chỉ `handleSlotFreed` | Mỗi lần INT-01 đến INT-05 qua kiểm lý do |

Log: LOG-01 lỗi Engine sau `commit` (`console.error` kèm `slot_id`, lý do, thông báo lỗi; không gửi client);
LOG-02 lỗi một lượt quét (lượt sau vẫn chạy); LOG-03 lỗi 500 của route mới (ghi log trước khi trả `Lỗi máy chủ`).

### 6.3 Quy ước code bắt buộc (đọc từ code hiện có)

Số dòng trong cột "Bằng chứng" tính theo code gốc trước CT-01 (`HEAD` của nhánh `feature/waitlist`); khi file
đã được sửa trong lúc implement, đối chiếu bằng `git show HEAD:<file>`.

| Mã | Quy ước | Bằng chứng |
| --- | --- | --- |
| CV-01 | CommonJS: `require` ở đầu file, `module.exports = { ... }` ở cuối; chuỗi dùng nháy kép; luôn có dấu chấm phẩy; tham số không dùng đặt tiền tố `_` | `src/services/appointmentService.js:1-5, 82-88`; `.eslintrc.json:17-21` |
| CV-02 | Phân lớp Route -> Service -> Repository. Route: `router.<method>(path, demoAuth, requireRole(...), async (req, res, next) => { try { ... res.status(201).json({ data }) } catch (error) { next(error); } })` | `src/routes/appointments.routes.js:8-19` |
| CV-03 | Route lấy danh tính từ `req.user` và truyền giá trị thuần vào service; service không nhận `req`, `res` | `src/routes/appointments.routes.js:10-14`; Nguyên tắc III |
| CV-04 | Không gọi repository thẳng từ route (không nhân rộng HT-GAP-20); service không gọi service khác; Engine chỉ phụ thuộc repository và `db/pool` | `context/boi-canh-chung/08-khoang-trong.md` HT-GAP-20; `research.md` R-02 |
| CV-05 | SQL tham số hóa `$1, $2`, viết thường; bí danh camelCase `as "patientId"`; định dạng ngày giờ bằng `to_char` | `src/repositories/appointmentRepository.js:5-20, 52-56` |
| CV-06 | Giao dịch: `const client = await getClient(); try { await client.query("begin"); ...; await client.query("commit"); } catch (error) { await client.query("rollback"); throw error; } finally { client.release(); }`; đọc chi tiết sau giao dịch | `src/services/appointmentService.js:11-34`; `src/db/pool.js:25-27` |
| CV-07 | Khóa dòng `select ... for update` qua hàm repository nhận `client` | `src/repositories/slotRepository.js:64-66`; `appointmentRepository.js:61-67` |
| CV-08 | Cập nhật có điều kiện `update ... where id = $1 and status = '<nguồn>' returning id`; service kiểm kết quả, 0 dòng thì lỗi nghiệp vụ | `src/repositories/appointmentRepository.js:82-88`; `appointmentService.js:45-51` |
| CV-09 | Lỗi nghiệp vụ: `throw httpError(<mã>, "<tiếng Việt>")`; thành công `{ data }`, lỗi `{ error }` do bộ xử lý chung trả | `src/errors.js:1-5`; `server.js:38-42` |
| CV-10 | Bộ xử lý chung trả nguyên `error.message` cả với 500 (HT-GAP-06): route mới PHẢI bọc qua `safeError`; KHÔNG sửa bộ xử lý chung (Nguyên tắc I) | `server.js:38-42`; `research.md` R-09 |
| CV-11 | Kiểm trường bắt buộc bằng `required(value, name)` cho thông báo `Thiếu <tên>`; KHÔNG dùng `toInt` cho `:id` của endpoint mới vì `parseInt` nhận `"12abc"` (HT-GAP-11) | `src/utils/validate.js:3-13`; `contracts/README.md` mục 2 |
| CV-12 | Không đổi âm thầm giá trị sai (khác `appointmentService.js:9`); thông báo đúng nguyên văn bảng lỗi mục 5.2 | HT-GAP-09; FR-003, FR-026 |
| CV-13 | Phân quyền bằng `demoAuth` + `requireRole`; `requireRole` trả 403 `Không đủ quyền` | `src/middleware/demoAuth.js:3-10`; `src/middleware/requireRole.js:1-8` |
| CV-14 | Migration nối vào chuỗi SQL của `migrate()` với `create table if not exists`, `create [unique] index if not exists` | `src/db/migrate.js:4-57` |
| CV-15 | Test: `node:test`, `node:assert/strict`, `app.listen(0)`, `migrateAndSeed({ reset: true })` trước mỗi test, gọi HTTP thật bằng `fetch`; tên hoặc chú thích test ghi `AC-x.y` | `tests/api.test.js:1-45`; `research.md` R-10 |
| CV-16 | Không thêm dependency (`dependencies` chỉ `express`, `pg`); thời gian tính trong SQL, không `set time zone` | `package.json`; Nguyên tắc II; R-06 |

### 6.4 Điểm kỹ thuật Cần xác nhận khi lập task (không đổi hành vi nghiệp vụ)

- Vị trí truy vấn kiểm bệnh nhân tồn tại: chưa có repository cho `patients` (**Cần xác nhận**;
  `ImpactAnalysis.md` mục 1.6, `RequirementTraceability.md` mục 6). **Đã xác nhận** theo D3-07:
  `waitingListRepository.findPatientById`.
- Có cần hàm tìm bác sĩ theo mã trong `doctorRepository` (Extend nhỏ) (**Cần xác nhận**; `ComponentDesign.md`). **Đã xác nhận** theo D3-07:
  `doctorRepository.findSpecializationById`, `findDoctorById` (mở rộng module hiện có, D3-16).
- Vị trí hàm kiểm `:id` là số nguyên dương chặt chẽ: Chưa có trong gói WB-2 (**Cần xác nhận**). **Đã xác nhận** theo
  D3-08: mã không phải số nguyên dương viết đầy đủ được xử lý như không tìm thấy (404); hàm `toPositiveInt` trong
  `src/utils/validate.js` (D3-16).
- Đường dẫn file unit test của D3-05: Chưa có trong gói WB-2 (**Cần xác nhận**). **Đã xác nhận** theo D3-05, D3-11:
  `tests/waitlist.unit.test.js`, chạy cùng các file test khác qua `tests/run-serial.js`.
- Cách tránh bế tắc khi `node --test` chạy song song các file trên một CSDL: quyết ở bước hiện thực, không làm yếu
  test (`research.md` R-10). **Đã xác nhận** theo D3-11: `tests/run-serial.js` chạy tuần tự từng file.

## 7. Non-Functional Requirements

Mỗi ngưỡng dẫn nguồn. Ngưỡng từ SC-001 đến SC-008 là AI đề xuất trong `spec.md` dựa trên quyết định của Human,
chờ Human checkpoint; ngưỡng từ D-xx là Human quyết định. Không có ngưỡng nào do gói này đặt ra.

| ID | Thuộc tính | Yêu cầu và ngưỡng đo được | Nguồn | Kiểm chứng |
| --- | --- | --- | --- | --- |
| NFR-01 | Tương thích ngược | 0 thay đổi request, response, mã lỗi, thông báo của 16 endpoint; 14/14 test `tests/api.test.js` đạt, file không bị sửa | Nguyên tắc I; FR-024; SC-006 | `npm test` |
| NFR-02 | Độ trễ hết hạn | Đề xuất quá hạn chuyển `expired` và chuyển người kế tiếp trong <= 60 giây sau `expires_at`; không đề xuất nào `pending` quá `expires_at` + 60 giây; chu kỳ quét mặc định 30 giây | D-09, D-12; FR-017; SC-003; R-07 | AC-4.3 (gọi `sweepOnce()`) |
| NFR-03 | Phát hiện slot đã có chủ | Đề xuất có slot không còn `available` thành `superseded` chậm nhất ở lượt quét kế tiếp (<= 60 giây) hoặc ngay khi chấp nhận, từ chối | D-34; FR-032 | AC-4.9 |
| NFR-04 | Toàn vẹn khi đồng thời | 0 slot có hơn 1 lịch hoạt động; 0 slot hoặc mục chờ có hơn 1 đề xuất `pending`; 0 bệnh nhân có hơn 1 mục `active` mỗi chuyên khoa, kể cả khi thao tác đồng thời | SC-004; BR-02, BR-05; Nguyên tắc V | Test đồng thời AC-1.4, AC-2.11, AC-3.4, AC-3.5, AC-4.6, AC-4.7 (bắt buộc, `SecurityReliabilityReview.md` mục 8) |
| NFR-05 | Riêng tư, phân quyền | 0 trường hợp bệnh nhân xem hoặc phản hồi đề xuất của người khác hay xem danh sách chờ; nhân viên chỉ thấy tên và số điện thoại bệnh nhân | SC-005; BR-14; D-22, D-36 | AC-1.7, AC-2.13, AC-3.7, AC-3.9 |
| NFR-06 | An toàn thông báo lỗi | 100% lỗi của endpoint mới bằng tiếng Việt; 0 phản hồi chứa thông báo PostgreSQL, câu SQL, tên bảng hay tên ràng buộc; lỗi không lường trước là 500 `Lỗi máy chủ` | FR-025; constitution (Ràng buộc bổ sung); R-09 | Test lỗi, review |
| NFR-07 | Cấu hình | `OFFER_TTL_MINUTES` số nguyên 1 đến 29, mặc định 15, sai thì không khởi động; `OFFER_SWEEP_INTERVAL_SECONDS` số nguyên 5 đến 60, mặc định 30, sai thì không khởi động (khoảng quét là AI đề xuất, OQ-08) | D-01, D-33; FR-011; R-08 | AC-4.11; `quickstart.md` K-0 |
| NFR-08 | Tin cậy khi Engine lỗi | 100% thao tác hủy, mở lại, từ chối, gỡ đã `commit` giữ kết quả; mỗi lần Engine lỗi có 1 dòng log mức error kèm `slot_id` và lý do (LOG-01); slot giữ `available` | D-32; FR-024; SC-001; AC-2.12 | AC-2.12 |
| NFR-09 | Bền trạng thái | Khởi động lại không mất đề xuất; đề xuất quá hạn trong lúc dừng thành `expired` ở lượt quét đầu tiên | `spec.md` Edge Cases; INT-07; ID-07 | MA-03 (chưa có AC riêng) |
| NFR-10 | Thời gian, múi giờ | Mọi phép tính hạn, lead time, trùng giờ theo Asia/Ho_Chi_Minh; biên lead time đúng 30 phút | D-21; FR-012; BR-16; R-06 | AC-2.8, AC-4.5 |
| NFR-11 | Dependency, vận hành | `dependencies` chỉ `express`, `pg`; chạy bằng một lệnh `docker compose up` | Nguyên tắc II | Kiểm `package.json` |
| NFR-12 | Khả dụng | Bệnh nhân chấp nhận hoặc từ chối bằng một thao tác, dưới 1 phút kể từ khi mở danh sách; nhân viên biết slot đang được đề xuất cho ai và hạn bằng 1 lần xem danh sách chờ; polling 30 giây | SC-007, SC-008; R-11 | Kiểm thử thủ công |
| NFR-13 | Hiệu năng | Không cam kết SLA cứng (D-12). Ngưỡng thời gian phản hồi API: Chưa có trong gói WB-2. Quy mô thiết kế: vài nghìn mục chờ và đề xuất trong một tiến trình, có chỉ mục | D-12; `plan.md` Scale/Scope | Tải polling: OQ-10 |
| NFR-14 | Kiểm thử | 53/53 AC có ít nhất một test trỏ mã AC; luồng chạm chỉ mục duy nhất có test đồng thời; Day 3 thêm unit test service với repository giả lập (D3-05) | Nguyên tắc VIII; R-10; D3-05 | Báo cáo test |

## 8. Open Questions

Các câu dưới đây **chưa chốt** và **cố ý nằm ngoài phạm vi implement**: AI Developer không tự quyết, không viết
code để trả lời chúng, giữ đúng thiết kế WB-2 hiện có và báo Human khi gặp. Cập nhật 2026-12-09: OQ-04 đến OQ-09 của
bảng này đã được nhóm chốt bằng D-38 đến D-43 (`spec.md` Clarifications, phiên 2026-12-09), giữ đúng cách xử lý đã
ghi; OQ-01 đến OQ-03 và OQ-10 vẫn mở. spec OQ-01 đến OQ-09 đã đóng
(D-25 đến D-33). Trong 4 câu Open của `BusinessRules.md`, Q-36 và Q-37 đã đóng bởi D-33 và D-32 (L-01); còn lại
Q-07, Q-28.

| ID | Câu hỏi | Nguồn | Ai trả lời | Cách xử lý trong MVP |
| --- | --- | --- | --- | --- |
| OQ-01 | Tiêu chí lâm sàng phân loại `urgent`, `high`, `normal` | Q-07; R-09; RSK-20 | Hội đồng chuyên môn | Hệ thống chỉ ghi nhận mức nhân viên chọn, không suy luận; không chặn MVP |
| OQ-02 | Mục tiêu KPI và baseline (tỉ lệ lấp slot, thời gian điều phối, tỉ lệ `expired`, `superseded`) | Q-28; R-10; RSK-23; MR-05 | Ban quản lý (PO) | `appointment_offers` lưu `created_at`, `expires_at`, `closed_at`, `status` để đo sau |
| OQ-03 | Nhiều slot cùng trống: slot nào được đề xuất cho bệnh nhân đứng đầu (phụ thuộc thứ tự sự kiện) | Q-17 (phần chưa hỏi); R-24 | Medical Staff | Theo thứ tự sự kiện; slot bị bỏ qua chờ sự kiện kích hoạt sau (hạn chế đã biết) |
| OQ-04 | BR-03 (e) áp theo bệnh nhân hay theo mục chờ (gỡ rồi thêm lại) | MB-01; CHK004 | Medical Staff | Thiết kế ngầm hiểu theo bệnh nhân (`appointment_offers_slot_patient_idx`); không đổi; **Đã chốt D-38 (2026-12-09): theo bệnh nhân** |
| OQ-05 | Đề xuất `superseded` có loại bệnh nhân khỏi lần xét sau của cùng slot không | MB-03; CHK005; MA-06 | Medical Staff | Thiết kế ngầm hiểu không loại (BR-03 e chỉ nêu `declined`, `expired`); không đổi; **Đã chốt D-39 (2026-12-09): không loại** |
| OQ-06 | Mục chờ chỉ định bác sĩ khi bác sĩ không còn slot | MB-02; CHK009 | Medical Staff | Chờ vô thời hạn; không thêm xử lý; **Đã chốt D-40 (2026-12-09): chờ vô thời hạn, hạn chế đã biết** |
| OQ-07 | Giám sát sweeper ngoài log, có cần `GET /health` phản ánh sweeper | MR-01; RSK-17 | Human (vận hành) | Bắt lỗi từng lượt, LOG-02; không sửa `/health`; **Đã chốt D-42 (2026-12-09): không thêm giám sát trong MVP** |
| OQ-08 | Giới hạn trên của `OFFER_SWEEP_INTERVAL_SECONDS` (5 đến 60 hay 5 đến 30) | MR-02; IS-02; CFG-02; L-04 | Human (vận hành) | Giữ 5 đến 60, mặc định 30; chu kỳ 60 có thể làm trễ vượt 60 giây của D-12; **Đã chốt D-41 (2026-12-09): 5 đến 60, mặc định 30** |
| OQ-09 | US-06 (Could) có nằm trong phạm vi hiện thực khi D-28, R-25 dựa vào thao tác gỡ | RSK-21 | PO | Thiết kế API-03 đã có; ngoài phạm vi CT-01 (D3-04); **Đã chốt D-43 (2026-12-09): US-06 nằm trong phạm vi hiện thực (CT-07)** |
| OQ-10 | Lưu giữ dữ liệu đề xuất, mục chờ đã đóng; nhật ký thao tác nhân viên; tải polling chấp nhận được | MR-03, MR-04, MR-06 | Ban quản lý; Human (kiến trúc) | Không có trong MVP |

## 9. Handoff Checklist (12 tiêu chí AI-Ready)

Danh sách 12 tiêu chí của giảng viên không có trong tài liệu được cung cấp (D3-02). 12 tiêu chí dưới đây được
suy ra từ cấu trúc gói mà workbook mô tả và Nguyên tắc VI đến VIII. Nhóm đã xác nhận dùng danh sách này ngày
2026-12-09 (D3-25); nếu giảng viên cung cấp danh sách khác thì chấm lại mục này.

| ID | Tiêu chí | Kết quả | Bằng chứng |
| --- | --- | :---: | --- |
| H-01 | Tự chứa, đủ 8 mục theo thứ tự workbook và Handoff Checklist | Đạt | Mục 1 đến 9 trong một file |
| H-02 | In Scope, Out of Scope rõ, có MoSCoW và nguồn quyết định | Đạt | Mục 1.2, 1.3 (US-07 đến US-12 Won't kèm D-xx) |
| H-03 | Đính chính so với codebase thật, không giả định chức năng không tồn tại | Đạt | Mục 1.5 (không Notification service, không API đổi lịch, HT-GAP-21, HT-GAP-03) |
| H-04 | Business Rules đã chốt có mã, chi tiết kỹ thuật, lý do, nguồn D-xx, chủ; không còn "Cần xác nhận" trong luật | Đạt | Mục 2: 16 BR, mỗi BR có D-xx và CMP |
| H-05 | User Story đúng mẫu "Là / Tôi muốn / Để", actor có thật, có Independent Test | Đạt | Mục 3.1 đến 3.6; chỉ `patient`, `staff` |
| H-06 | AC dạng Given-When-Then kiểm thử được, mã ổn định, số lượng khớp `spec.md`, đủ loại tình huống | Đạt | 53 AC (mục 3.7); có Happy, Alternative, Exception, Timeout, Conflict, Invalid data |
| H-07 | Data Model có DDL chạy lại được và ràng buộc CSDL cho BR sống còn | Đạt | Mục 4.2: 3 chỉ mục duy nhất từng phần cho BR-02, BR-05; CHECK vòng đời |
| H-08 | API Contract đủ method, path, role, request, response, mã lỗi, thông báo, ví dụ payload; 16 endpoint cũ không đổi | Đạt | Mục 5.2, 5.3 |
| H-09 | Component -> File Mapping trỏ file thật hoặc file kế hoạch, kèm quy ước đọc từ code | Đạt | Mục 6.1 (theo `plan.md`), 6.3 (16 quy ước có `file:dòng`) |
| H-10 | NFR có ngưỡng đo được và nguồn | Đạt | Mục 7: 14 NFR; ngưỡng thời gian phản hồi API ghi rõ "Chưa có trong gói WB-2" theo D-12 |
| H-11 | Open Questions tách riêng, có người trả lời, không dùng làm luật, nằm ngoài phạm vi implement | Đạt | Mục 8: OQ-01 đến OQ-10 |
| H-12 | Không còn mục "Cần xác nhận" ngoài mục 8 | Đạt | 4 điểm kỹ thuật ở mục 6.4 đã chốt (D3-05, D3-07, D3-08, D3-11, D3-16); danh sách 12 tiêu chí của mục 9 được nhóm xác nhận ngày 2026-12-09 (D3-25) |

## Human checkpoint

Workbook không có danh sách Human Review riêng cho Specification Package; các câu dưới đây lấy từ mô tả gói
trong workbook (input duy nhất của Day 3, nguyên tắc ưu tiên, "implement theo mục 6").

| Câu hỏi | Quyết định của Human | Mã |
| --- | --- | --- |
| Gói của giảng viên không có, dùng gì làm input duy nhất của Day 3? | Dùng gói WB-2, hợp nhất tại `doc/specs/waitlist-feature.md`; mã theo gói WB-2 | D3-02 |
| Khi gói mâu thuẫn với tài liệu trước, bên nào có hiệu lực? | Gói có hiệu lực; Clarifications của `spec.md` vẫn là nguồn quyết định; L-01 đến L-05 xử lý theo nguyên tắc này | D3-02 |
| "Implement theo mục 6" có nghĩa là implement toàn bộ bảng 6.1? | Không; chỉ CT-01 (US-01, API-01, API-02, ENT-01) trong workshop; phần còn lại là backlog | D3-01 |
| Phạm vi dữ liệu và giao diện của CT-01? | `pendingOffer` luôn `null`, ENT-02 thuộc task Offer Engine; API-03 và giao diện ngoài CT-01 | D3-03, D3-04 |
| Thêm mục chờ có kích hoạt Offer Engine? | Không | D3-06; BR-01, BR-13 |
| Kiểm thử cho CT-01? | Unit test service với repository giả lập và test API với CSDL thật cho AC-1.1 đến AC-1.7, gồm thêm đồng thời (AC-1.4); 14 test cũ xanh; không thêm dependency | D3-05 |
