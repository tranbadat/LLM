# QA Context - CT-01 "Thêm và xem danh sách chờ"

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 2 - Bước 1: Xây dựng QA Context |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-09 |
| Đầu vào | Business Context: `doc/specs/waitlist-feature.md` (FR, BR, US và AC, API, NFR), `specs/001-waiting-list/spec.md`, `specs/001-waiting-list/contracts/README.md`, `contracts/waiting-list.md`, `specs/001-waiting-list/data-model.md`, `.specify/memory/constitution.md`. Development Package (`bai-nop/day3/activity1-development/`): `development-handoff.md`, `api-specification.md`, `unit-test-report.md`, `coding-log.md`, `review-report.md`, `task-plan.md`, `development-context.md`, `human-decisions.md`. Source Code CT-01 trên nhánh `feature/waitlist`, HEAD `de48ace` |
| Đầu ra | File này: QA Context của CT-01, đầu vào của Bước 2 (`test-execution-report.md`) |
| Bước kế tiếp | Activity 2 - Bước 2: AI-Assisted Test Design & Execution |

**Quy ước**

- Mục 1 đến 8 là **AI đề xuất** (AI đóng vai QA Lead, tổng hợp từ tài liệu và mã nguồn). Mục 9 là **Human
  checkpoint**. Điểm không có nguồn trong tài liệu hoặc mã được ghi **Cần xác nhận**.
- Mã mới của tài liệu này: `QS-xx` (mục phạm vi kiểm thử), `QC-xx` (thành phần cần kiểm thử), `QR-xx` (rủi ro ưu
  tiên), `QQ-xx` (câu hỏi mở), `HQ1-xx` (Human checkpoint Bước 1); quyết định đề xuất `D3-26` (nối tiếp D3-01 đến
  D3-25 của Activity 1). Mã FR, BR, AC-x.y, API-xx, KI-xx, RR-xx, U-xx, I-xx, D-xx, D3-xx giữ nguyên nguồn.
- Số dòng `file:dòng` tính tại commit `de48ace`. Theo prompt, bước này **không thiết kế test case**; kịch bản `TS-xx`
  thuộc Bước 2.
- QA Context chỉ giữ thông tin cần cho kiểm thử; phần còn lại của feature (Offer Engine, đề xuất, giao diện) chỉ được
  nêu để xác định ranh giới.

**Prompt đã dùng** (prompt gợi ý của workbook, điền đầu vào cụ thể)

```text
Bạn là một QA Lead chịu trách nhiệm chuẩn bị hoạt động kiểm thử cho một feature trước khi bắt đầu Quality Assurance.
Dựa trên Business Context (doc/specs/waitlist-feature.md: FR, BR, User Story và AC, API, NFR;
specs/001-waiting-list/spec.md, contracts/README.md, contracts/waiting-list.md, data-model.md; constitution)
và Development Package (development-handoff.md, api-specification.md, unit-test-report.md, coding-log.md,
review-report.md; Source Code CT-01 trên nhánh feature/waitlist, HEAD de48ace),
hãy xây dựng QA Context cho feature.
Trong đó, hãy xác định:
- Phạm vi kiểm thử.
- Các thành phần cần kiểm thử.
- Business Rules và Acceptance Criteria cần xác minh.
- Các luồng nghiệp vụ và Integration Points quan trọng.
- Các rủi ro cần ưu tiên.
- Đề xuất loại kiểm thử phù hợp (API Testing, Integration Testing và/hoặc End-to-End Testing).
Không thiết kế test cases ở bước này.
Nếu thiếu thông tin cần thiết, hãy đánh dấu Cần xác nhận thay vì tự đưa ra giả định.
```

---

## 1. Feature Summary

| Thuộc tính | Nội dung | Nguồn |
| --- | --- | --- |
| Feature | Dynamic Appointment Rescheduling & Waiting List Management (MedBook) | `doc/specs/waitlist-feature.md:1` |
| Phần bàn giao cho QA | **CT-01 "Thêm và xem danh sách chờ"**: US-01 (Must, P1); API-01 `POST /api/waiting-list`, API-02 `GET /api/waiting-list`; ENT-01 `waiting_list_entries` | D3-01; `task-plan.md:72`; `development-handoff.md:54-55` |
| Mục tiêu nghiệp vụ | Nhân viên đưa bệnh nhân vào danh sách chờ của một chuyên khoa (bác sĩ chỉ định tùy chọn, mức ưu tiên `urgent`, `high`, `normal`) và xem danh sách chờ; mỗi bệnh nhân tối đa một mục `active` mỗi chuyên khoa, kể cả khi thêm đồng thời | US-01 (`waitlist-feature.md:181-195`); FR-001 đến FR-004 (`spec.md:559-571`) |
| Independent Test của US-01 | Thêm mục chờ rồi xem danh sách chờ; không cần cơ chế đề xuất | `waitlist-feature.md:187` |
| Trạng thái bàn giao | Quality Gate **HD5-01: PASS - Ready for QA**, nhóm xác nhận 2026-12-09; 50/50 test đạt 3 lần, lint sạch; 0 Critical, Major RV-01 đã sửa | `development-handoff.md:79`, `:215`; `human-decisions.md:36` |
| Phiên bản kiểm thử | Nhánh `feature/waitlist`, commit `de48ace` (mã CT-01 ở `98b5acd`, sửa D3-22 ở `0dcef3a`) | `git log` |
| Hạn chế đã biết | KI-01 đến KI-14 (quan trọng nhất cho QA: KI-01 `pendingOffer` luôn `null`, KI-03 `specializationId` sai trả `[]`, KI-04 lỗi JSON tiếng Anh, KI-05 API-03 chưa có, KI-07 `fulfilled`, `removed` luôn rỗng) | `development-handoff.md:157-172` |

**Ghi chú về Use Case**: workbook liệt kê "Use Cases" trong đầu vào, nhưng gói đặc tả không có mục Use Case riêng (mã
`UC-xx` trong `RequirementTraceability.md` là mục rà soát thành phần, không phải Use Case). QA Context dùng US-01,
AC-1.1 đến AC-1.7 dạng Given-When-Then và hợp đồng API làm luồng nghiệp vụ (QQ-06).

**Trả lời sáu câu hỏi của workbook**

| Câu hỏi | Trả lời ngắn | Mục |
| --- | --- | --- |
| Phần chức năng nào sẽ được kiểm thử? | API-01, API-02, ENT-01 và các điểm tích hợp trên đường đi của chúng (xác thực demo, phân quyền, bộ đọc JSON, khởi động và migration) | 2 |
| Những BR và AC nào cần được xác minh? | BR-02, BR-03 (c), BR-04, BR-14, BR-01 và BR-13 (D3-06); FR-001 đến FR-004, FR-022, FR-025, FR-030; AC-1.1 đến AC-1.7 (phần thuộc CT-01) | 4, 5 |
| Thành phần nào nằm trong phạm vi? | QC-01 đến QC-09 | 3 |
| Luồng nghiệp vụ, Integration Point nào ưu tiên? | Thêm rồi xem; thêm trùng và đồng thời; thứ tự hàng chờ; phân quyền và xác thực; ràng buộc ENT-01; khởi động trên CSDL mới | 2.3, 3.2 |
| Rủi ro nào cần lưu ý? | QR-01 đến QR-12, ưu tiên QR-01 đến QR-03 | 6 |
| Loại kiểm thử nào phù hợp? | API Testing (black-box trên tiến trình máy chủ thật) và Integration Testing (API với PostgreSQL thật); không chọn End-to-End Testing cho CT-01 (D3-26, nhóm đã xác nhận) | 7 |

## 2. QA Scope

### 2.1 Trong phạm vi

| Mã | Phạm vi | Căn cứ |
| --- | --- | --- |
| QS-01 | API-01 `POST /api/waiting-list`: thêm thành công (có hoặc không bác sĩ), kiểm tra dữ liệu (thiếu trường, `priority` sai, mã sai định dạng, tham chiếu không tồn tại, bác sĩ khác chuyên khoa), trùng mục `active` (tuần tự và đồng thời), thứ tự kiểm lỗi, thông báo tiếng Việt nguyên văn hợp đồng | `contracts/waiting-list.md:45-70`; `api-specification.md:158-218`; D3-08, D3-14, D3-15 |
| QS-02 | API-02 `GET /api/waiting-list`: mặc định `active`, bộ lọc `status` và `specializationId`, thứ tự (tên chuyên khoa theo tiếng Việt, hạng ưu tiên, `createdAt`, `id`), lỗi 400 của `status` | `contracts/waiting-list.md:72-87`; `api-specification.md:220-263`; D3-09, D3-10, D3-13, D3-21, D3-22 |
| QS-03 | ENT-01 `waiting_list_entries` như một điểm tích hợp: chỉ mục duy nhất từng phần `one_active_entry_per_patient_specialty`, CHECK `priority`, `status`, `closed_at`, khóa ngoại; điều kiện "chỉ mục chỉ áp dụng cho `active`" (thêm lại sau khi mục cũ `removed` hoặc `fulfilled`) | `migrate.js:58-77`; `data-model.md:24-47`; `unit-test-report.md:144-145`, HC3-04 (`unit-test-report.md:225`) |
| QS-04 | Hành vi xuyên suốt của hai endpoint: xác thực demo 401 (ba thông báo), phân quyền 403, lỗi không lường trước 500 `Lỗi máy chủ` (FR-025), đối tượng Mục chờ đúng hợp đồng (không lộ dữ liệu ngoài D-36), bỏ qua trường lạ trong body (HT-GAP-07) | `contracts/README.md:31-47`; `api-specification.md:72-91`, `:118-137`, `:162-163` |
| QS-05 | Khởi động và môi trường: máy chủ khởi động trên CSDL mới (migration từ trống, seed), khởi động lại không mất mục chờ, collation ICU `vi-x-icu` có trong CSDL, các ví dụ curl chạy trên tiến trình máy chủ thật | `server.js:46-57`; constitution `:141-142`; KI-11; `api-specification.md:366-368` |
| QS-06 | Kiểm tra ranh giới (không kiểm chức năng): API-03 và endpoint sửa không tồn tại, `pendingOffer` luôn `null`, bộ lọc `fulfilled`, `removed` hoạt động khi có dữ liệu | D3-03, D3-04, D-30; KI-01, KI-05, KI-07, KI-10 |
| QS-07 | Hồi quy: 14 test hiện có của 16 endpoint và 36 test của CT-01 vẫn đạt khi bổ sung test QA (QA không viết test mới cho endpoint cũ) | NFR-01 (`waitlist-feature.md:594`); FR-024 (`spec.md:642`); Nguyên tắc I |

### 2.2 Ngoài phạm vi

| Mã | Nội dung | Lý do | Căn cứ |
| --- | --- | --- | --- |
| QS-08 | Offer Engine, ENT-02 `appointment_offers`, sweeper, API-03 đến API-06; vế "chỉ slot của bác sĩ Tuấn phù hợp" của AC-1.2; phần "gỡ" của AC-1.7; AC-5.1 đến AC-5.3 (`pendingOffer` có giá trị); AC-6.x (chức năng gỡ) | Thuộc CT-02 đến CT-08, chưa hiện thực | D3-01, D3-03, D3-04, D3-06; `task-plan.md:72-81`; `api-specification.md:303-312` |
| QS-09 | Giao diện người dùng (khu Danh sách chờ, thẻ đề xuất) | CT-01 không có giao diện; giao diện demo chỉ có trên nhánh `feat/just-demo`, không thuộc bài nộp | D3-04; `human-decisions.md:17-18` |
| QS-10 | Hiệu năng và tải | Không có ngưỡng thời gian phản hồi API (D-12) | NFR-13 (`waitlist-feature.md:606`); QQ-01 |
| QS-11 | Hành vi nội bộ của 16 endpoint cũ (HT-GAP-06, HT-GAP-11, xác thực demo giả mạo được) | Ngoài CT-01, đã ghi Known Issue, constitution chấp nhận | KI-13; RR-08 |

### 2.3 Luồng nghiệp vụ ưu tiên

| Ưu tiên | Luồng | AC, BR | Lý do ưu tiên |
| --- | --- | --- | --- |
| Cao | Nhân viên thêm bệnh nhân rồi xem danh sách chờ (Independent Test của US-01), qua tiến trình máy chủ thật | AC-1.1, AC-1.2, FR-022 | Luồng chính; ví dụ curl của Development Package chưa từng chạy trên máy chủ thật (QR-07) |
| Cao | Thêm trùng mục `active`, tuần tự và đồng thời; thêm cùng bệnh nhân ở chuyên khoa khác | AC-1.3, AC-1.4, BR-02, NFR-04 | Ràng buộc sống còn chỉ dựa vào chỉ mục CSDL (D3-15); test đồng thời hiện chỉ có hai yêu cầu (QR-01) |
| Cao | Vị trí trong hàng chờ: thời điểm vào do máy chủ ghi, thứ tự BR-04, không thao túng được từ client | BR-04, FR-001, FR-030 | Thứ tự hàng chờ quyết định ai được đề xuất trước ở CT-02 (QR-02) |
| Cao | Phân quyền và dữ liệu trả về cho nhân viên | AC-1.7, BR-14, D-36, NFR-05 | Dữ liệu y tế; chỉ có một tài khoản nhân viên và một bệnh nhân được test (QR-03) |
| Trung bình | Từ chối dữ liệu sai, nhiều lỗi cùng lúc | AC-1.5, AC-1.6, D3-14 | Thứ tự kiểm lỗi mới chỉ đọc mã (QR-06) |
| Trung bình | Xác thực demo và thông báo lỗi an toàn | `contracts/README.md:34-35`, FR-025, NFR-06 | Hai thông báo 401 và 401 của API-01 mới chỉ đọc mã (QR-04, QR-05) |
| Trung bình | Thêm lại sau khi mục cũ đóng (`removed`, `fulfilled`) | BR-02; FR-030; AC-6.1 (vế "thêm lại được") | CT-04, CT-07 dựa vào điều kiện `where status = 'active'` của chỉ mục (QR-08) |
| Thấp | Khởi động lại ứng dụng | Constitution (dữ liệu mẫu chạy lại được, không ghi đè) | `start()` chạy migrate và seed mỗi lần khởi động (QR-09) |

## 3. Components Under Test

### 3.1 Thành phần

| Mã | Thành phần | Vị trí (`file:dòng`) | Vai trò trong CT-01 | Bằng chứng kiểm thử của nhóm phát triển |
| --- | --- | --- | --- | --- |
| QC-01 | Route danh sách chờ (CMP-08) | `src/routes/waitingList.routes.js:10-23` (API-01), `:26-38` (API-02), `:43-45` (bộ xử lý lỗi cấp router, RV-01) | Nhận HTTP, chỉ đọc bốn trường của body, gọi service, đổi lỗi qua `toSafeError` | I-01 đến I-18; độ phủ 100% (`development-handoff.md:137`) |
| QC-02 | Service danh sách chờ (CMP-06) | `src/services/waitingListService.js:15-19` (`assertStaff`), `:23-38` (`validateNewEntry`), `:47-59` (`assertReferencesExist`), `:61-63` (`isActiveEntryConflict`), `:66-85` (`addEntry`), `:87-93`, `:96-109` (`listEntries`) | Luật BR-02, BR-03 (c), BR-14; thứ tự kiểm lỗi D3-14; đổi `23505` thành 409 | U-01 đến U-16; độ phủ 100% |
| QC-03 | Repository danh sách chờ (CMP-04) | `src/repositories/waitingListRepository.js:4` (hạng ưu tiên), `:8`, `:31` (collation `vi-x-icu`), `:11-33` (`entrySelect`), `:35-38`, `:45-53` (`list`), `:56-64` (`create`) | SQL tham số hóa; thứ tự BR-04; `pendingOffer` hằng `null` | I-xx; độ phủ nhánh 90% |
| QC-04 | Repository bác sĩ (mở rộng) | `src/repositories/doctorRepository.js:34-45` | Kiểm tồn tại chuyên khoa, bác sĩ (D3-07) | I-08, I-09 |
| QC-05 | Tiện ích | `src/utils/validate.js:12-30` (`isBlank`, `required`, `toPositiveInt`); `src/utils/safeError.js:8-13` | Mã số nguyên dương viết đầy đủ, giới hạn 2147483647 (D3-08); lỗi 500 an toàn (FR-025) | U-08, U-17, U-18; I-16, I-17 |
| QC-06 | Migration và seed | `src/db/migrate.js:58-77` (ENT-01, chỉ mục, CHECK); `src/db/seed.js:3-15` (`resetData`) | Lược đồ ENT-01; reset dữ liệu khi test | Gián tiếp qua I-xx; CHECK `closed_at` chưa test (`unit-test-report.md:145`) |
| QC-07 | Khởi động ứng dụng | `server.js:15` (`express.json()`), `:30` (gắn router), `:32-34` (404 `/api`), `:40-44` (bộ xử lý lỗi chung), `:46-57` (`migrateAndSeed`, `start`) | Đường đi của mọi yêu cầu; migrate và seed khi khởi động | Test chạy trong tiến trình, chưa có lần chạy `node server.js` được ghi nhận (`api-specification.md:366-368`) |
| QC-08 | Thành phần hiện có trên đường đi (không sửa trong CT-01) | `src/middleware/demoAuth.js:3-10`; `src/middleware/requireRole.js:1-8`; `src/services/authService.js:31-44`; `src/repositories/userRepository.js:9-12` | Xác thực `X-Demo-User-Id` (401), phân quyền `staff` (403) | I-10, I-11 (chỉ thông báo `Thiếu tài khoản demo`, chỉ API-02) |
| QC-09 | PostgreSQL 16 (Docker `postgres:16-alpine`) | `docker-compose.yml:2-3`; collation ICU `vi-x-icu` | Nguồn sự thật, chỉ mục duy nhất, collation tiếng Việt | I-05, I-18 |

### 3.2 Integration Points cần ưu tiên

| Điểm tích hợp | Thành phần | Điều cần kiểm | Rủi ro |
| --- | --- | --- | --- |
| Chỉ mục duy nhất từng phần -> 409 | QC-02 -> QC-09 | Service chỉ nhận diện lỗi `23505` theo **tên** chỉ mục (`waitingListService.js:10-11`, `:61-63`); tên trong CSDL phải đúng `one_active_entry_per_patient_specialty` (`migrate.js:71`), nếu không 409 sẽ thành 500 | QR-01, QR-07 |
| Truy vấn liệt kê -> collation ICU | QC-03 -> QC-09 | `collate "vi-x-icu"` cần ICU; thiếu ICU thì API-01, API-02 trả 500 | QR-07 (KI-11, RR-07) |
| `demoAuth` -> `authService` -> bảng `users` | QC-08 -> QC-09 | Ba thông báo 401; lỗi trong xác thực phải qua `toSafeError` (RV-01) | QR-04, QR-05 |
| `express.json()` toàn cục -> router | QC-07 -> QC-01 | Body không phải JSON, quá lớn, charset lạ bị chặn trước router (D3-17, D3-24); thiếu `Content-Type` thì body rỗng | QR-05 |
| Router -> bộ xử lý lỗi chung | QC-01 -> QC-07 | Lỗi 4xx giữ thông báo; lỗi khác thành 500 `Lỗi máy chủ`, lỗi gốc ghi log ở máy chủ | QR-05 |
| Khởi động -> migrate, seed | QC-07 -> QC-06 | CSDL trống tạo đủ ENT-01; khởi động lại không xóa mục chờ | QR-07, QR-09 |
| ENT-01 -> task sau | QC-06 | CHECK `closed_at`, điều kiện `active` của chỉ mục là tiền đề cho CT-04 (`fulfilled`), CT-07 (`removed`) | QR-08 |

## 4. Critical Business Rules

| Mã | Nội dung cần xác minh trong CT-01 | Nguồn | Vị trí hiện thực | Khoảng trống còn lại cho QA |
| --- | --- | --- | --- | --- |
| BR-02 | Chỉ nhân viên thêm; đúng một trong ba mức ưu tiên, không đổi âm thầm; tối đa một mục `active` mỗi bệnh nhân mỗi chuyên khoa, kể cả đồng thời; không có endpoint sửa | `waitlist-feature.md:149`; D-02, D-19, D-20, D-30 | `waitingListService.js:23-38`, `:61-85`; `migrate.js:63`, `:71-73` | Đồng thời nhiều hơn hai yêu cầu; đồng thời ở các cặp khác nhau (không chặn nhầm); thêm lại sau khi mục đóng (`unit-test-report.md:144`, `:151`) |
| BR-03 (c) | Bác sĩ chỉ định phải thuộc chuyên khoa đã chọn (phần khi thêm) | `waitlist-feature.md:150`; D-04 | `waitingListService.js:54-58` | Thứ tự với các lỗi khác (D3-14) |
| BR-04 | Thời điểm vào do máy chủ ghi; danh sách theo tên chuyên khoa (tiếng Việt, D3-22), rồi hạng ưu tiên, `createdAt`, `id` | `waitlist-feature.md:151`; `contracts/waiting-list.md:81-83`; D-03 | `migrate.js:65`; `waitingListRepository.js:4`, `:31` | `createdAt` do client gửi có bị bỏ qua không (mới đọc mã); khóa phụ `id` khi trùng thời điểm; thứ tự với dữ liệu `removed`, `fulfilled` |
| BR-14 | Chỉ nhân viên xem danh sách chờ; nhân viên chỉ thấy tên và số điện thoại bệnh nhân | `waitlist-feature.md:161`; D-22, D-36 | `waitingList.routes.js:10`, `:26`; `waitingListService.js:15-19`; `waitingListRepository.js:13-25` | Tập trường trả về đúng hợp đồng; nhiều tài khoản nhân viên dùng chung một danh sách |
| BR-01, BR-13 | Thêm mục chờ không kích hoạt Offer Engine, không chạm slot, lịch hẹn | `waitlist-feature.md:148`, `:160`; D3-06 | `waitingListService.js:65-85` | Đã có I-14; QA chỉ kiểm ranh giới (QS-06) |
| FR-025, NFR-06 | Thông báo lỗi tiếng Việt, ngắn, không lộ SQL, tên bảng, tên ràng buộc; lỗi không lường trước là 500 `Lỗi máy chủ` | `spec.md:649-650`; `waitlist-feature.md:599`; constitution `:138-140` | `waitingList.routes.js:43-45`; `safeError.js:8-13` | Lỗi của `express.json()` (KI-04, D3-17, D3-24: thông báo 413, 415 chưa thử); lỗi trong xác thực với header bất thường |
| Constitution: dữ liệu mẫu | Khởi tạo, nạp dữ liệu mẫu chạy lại được, không ghi đè dữ liệu do người dùng tạo | constitution `:141-142`; ID-06 (`waitlist-feature.md:323`) | `server.js:51-57`; `seed.js:17-20` | Chưa có kiểm chứng cho mục chờ khi khởi động lại |
| Nguyên tắc IV | SQL tham số hóa, không nối chuỗi giá trị người dùng | `waitlist-feature.md:103` | `waitingListRepository.js:35-64`; `doctorRepository.js:34-45` | Đầu vào dạng tiêm SQL qua HTTP chưa được kiểm |

**Quyết định đã chốt QA dùng làm kỳ vọng** (không mở lại): D3-08 (mã sai định dạng -> 404, `doctorId` rỗng hoặc `null`
là không chỉ định), D3-09 (`specializationId` sai ở API-02 -> 200 `[]`), D3-10, D3-13 (bộ lọc `status`), D3-14 (thứ tự
kiểm lỗi), D3-15 (chống trùng chỉ bằng chỉ mục), D3-17 và D3-24 (lỗi của `express.json()` tiếng Anh là Known Issue),
D3-21 (`?status=` rỗng -> `active`), D3-22 (collation tiếng Việt). Nguồn: `human-decisions.md:26-29`, `:63-73`.

## 5. Acceptance Criteria to Verify

| AC | Phần thuộc CT-01 cần xác minh | Bằng chứng đã có (Activity 1) | Trọng tâm QA |
| --- | --- | --- | --- |
| AC-1.1 | Thêm An vào Tim mạch mức `urgent`, không bác sĩ: mục `active` ghi bệnh nhân, chuyên khoa, mức ưu tiên, thời điểm vào; xuất hiện trong danh sách chờ | I-01, U-09, U-14 | Luồng thêm rồi xem trên máy chủ thật; đối tượng Mục chờ đúng hợp đồng |
| AC-1.2 | Thêm với bác sĩ Tuấn (Tim mạch): mục ghi bác sĩ chỉ định. Vế "chỉ slot của bác sĩ Tuấn phù hợp" thuộc CT-02 | I-02, I-16, U-10 | Ví dụ curl 1 của `api-specification.md` |
| AC-1.3 | Mục thứ hai ở chuyên khoa khác được tạo | I-03 | Thêm đồng thời ở nhiều chuyên khoa không bị chặn nhầm |
| AC-1.4 | Thêm lần nữa (có hoặc không bác sĩ), kể cả đồng thời: chỉ một mục `active`, 409 thông báo tiếng Việt | I-04, I-05 (hai yêu cầu), U-11 | Nhiều hơn hai yêu cầu đồng thời; thêm lại sau khi mục đóng; trên máy chủ thật |
| AC-1.5 | Thiếu trường hoặc `priority` ngoài ba giá trị: 400 chỉ rõ trường, không đổi âm thầm, không tạo mục | I-06, I-07, U-02, U-03 | Nhiều lỗi cùng lúc (D3-14); body không khai báo JSON |
| AC-1.6 | Tham chiếu không tồn tại hoặc bác sĩ khác chuyên khoa: từ chối, không lộ chi tiết kỹ thuật, không tạo mục | I-08, I-09, I-17, U-04 đến U-08 | Thứ tự lỗi; đầu vào dạng tiêm SQL |
| AC-1.7 | Bệnh nhân thêm hoặc xem danh sách chờ: 403 `Không đủ quyền`. Phần "gỡ" thuộc CT-07 | I-10 (bệnh nhân An), U-01, U-13 | Bệnh nhân khác; kiểm ranh giới API-03 không tồn tại |

**Hành vi theo hợp đồng chưa có AC** (vẫn cần xác minh, ghi rõ nguồn): 401 khi thiếu hoặc sai `X-Demo-User-Id`
(`contracts/README.md:34-35`); 400 `Trạng thái mục chờ không hợp lệ` của API-02 (D3-10, MA-04); thứ tự của API-02
(`contracts/waiting-list.md:81-83`); 500 `Lỗi máy chủ` (FR-025).

**AC không xác minh trong CT-01**: AC-5.1 đến AC-5.3 (cần `pendingOffer`, CT-08), AC-6.1 đến AC-6.3 (API-03, CT-07);
riêng vế "nhân viên thêm lại An vào Tim mạch được" của AC-6.1 là hành vi của API-01 và được đưa vào QS-03 với tiền
điều kiện tạo bằng dữ liệu (QQ-03).

## 6. High-Risk Areas

| Mã | Rủi ro | Mức | Nguồn | Lý do ưu tiên | Hướng kiểm thử (không phải test case) |
| --- | --- | --- | --- | --- | --- |
| QR-01 | Hai mục `active` cho cùng bệnh nhân và chuyên khoa khi thêm đồng thời, hoặc chỉ mục chặn nhầm cặp khác | Cao | BR-02, NFR-04; D3-15; `unit-test-report.md:151` | Lớp bảo vệ duy nhất là chỉ mục CSDL; I-05 chỉ có hai yêu cầu | Integration, đồng thời nhiều yêu cầu, đếm dòng trong CSDL |
| QR-02 | Vị trí hàng chờ sai hoặc bị thao túng (client gửi `createdAt`, `id`, `status`) | Cao | BR-04, FR-001; HT-GAP-07; `api-specification.md:162-163` ("đọc mã") | Thứ tự là đầu vào trực tiếp của Offer Engine (CT-02) | Integration: trường lạ trong body, trùng thời điểm, dữ liệu `removed`, `fulfilled` |
| QR-03 | Lộ dữ liệu bệnh nhân hoặc sai phân quyền | Cao | BR-14, D-36, NFR-05 | Dữ liệu y tế; test hiện chỉ dùng một nhân viên và một bệnh nhân | Integration và API: tập trường trả về, nhiều tài khoản |
| QR-04 | Nhánh 401 chưa kiểm: API-01 thiếu header; thông báo `Tài khoản demo không hợp lệ`, `Không tìm thấy tài khoản demo` | Trung bình | `api-specification.md:85-86`, `:203`, `:255` ("đọc mã") | Hợp đồng yêu cầu 401 khi thiếu hoặc sai header | Integration và API |
| QR-05 | Thông báo lỗi không an toàn hoặc không tiếng Việt | Trung bình | FR-025; RV-01 (phát hiện muộn); KI-04, D3-17, D3-24; E-14 | Lỗi rò rỉ đã từng lọt qua 46 test; thông báo 413, 415 chưa thử | API black-box trên máy chủ thật |
| QR-06 | Thứ tự kiểm lỗi khi nhiều lỗi cùng lúc khác D3-14 | Trung bình | D3-14; `api-specification.md:182-183`, `:382` | Chỉ đọc mã, chưa có test | Integration |
| QR-07 | Môi trường thật khác môi trường test: migration từ CSDL trống, ICU, ví dụ curl chưa chạy | Trung bình | KI-11, RR-07; `api-specification.md:366-368` | Test của nhóm phát triển chạy trong tiến trình, CSDL đã có lược đồ | API black-box trên tiến trình `node server.js` với CSDL mới |
| QR-08 | Ràng buộc ENT-01 sai làm hỏng task sau (CHECK `closed_at`, điều kiện `active` của chỉ mục) | Trung bình | `unit-test-report.md:144-146`; R8 (`development-context.md:297`) | CT-04, CT-07 sẽ chuyển trạng thái trên bảng này | Integration ở mức CSDL |
| QR-09 | Khởi động lại làm mất hoặc ghi đè mục chờ | Thấp | Constitution `:141-142`; `server.js:51-57` | `start()` chạy migrate, seed mỗi lần | Integration và API (khởi động lại thật) |
| QR-10 | Kiểm thử nhầm phần ngoài phạm vi rồi báo lỗi sai | Thấp | RR-01, RR-02, RR-05; KI-01, KI-05, KI-07 | Tránh báo cáo sai | Chỉ kiểm ranh giới |
| QR-11 | Chạy test làm mất dữ liệu của CSDL ứng dụng | Thấp (nghiêm trọng nếu xảy ra) | KI-14, RR-09 | `npm test` và `migrateAndSeed({ reset: true })` xóa CSDL ở `DATABASE_URL`; CSDL `medbook` đang được ứng dụng dùng | Dùng CSDL riêng cho QA, truyền `DATABASE_URL` tường minh |
| QR-12 | Đầu vào dạng tiêm SQL | Thấp | Nguyên tắc IV; NFR-06 | Chỉ lưu mã số và giá trị liệt kê, mọi câu lệnh tham số hóa | API black-box với chuỗi tiêm |

Rủi ro đã biết, không đưa vào kiểm thử: RR-06 (kiểm tồn tại rồi mới chèn, không tạo được vì chưa có endpoint xóa
tham chiếu), RR-08 (xác thực demo giả mạo được, constitution chấp nhận), RR-10 (chỉ là tài liệu).

## 7. Recommended Testing Strategy

### 7.1 Loại kiểm thử đề xuất (D3-26, nhóm đã xác nhận ngày 2026-12-09)

| Loại | Đề xuất | Lý do gắn với rủi ro | Mức độ |
| --- | --- | --- | --- |
| **Integration Testing** (API với PostgreSQL thật, chạy trong tiến trình như `tests/waitlist.test.js`) | **Chọn** | QR-01, QR-02, QR-03, QR-04, QR-06, QR-08, QR-09 cần kiểm cả API lẫn trạng thái CSDL (đếm dòng, CHECK, chỉ mục) và cần tạo tiền điều kiện mà CT-01 chưa có đường tạo (`removed`, `fulfilled`) | Chính |
| **API Testing** (black-box qua HTTP trên tiến trình `node server.js` thật, CSDL mới) | **Chọn** | QR-05, QR-07, QR-12: hành vi của bộ đọc JSON, migration từ CSDL trống, collation ICU, ví dụ curl của `api-specification.md` chỉ quan sát được đầy đủ trên máy chủ thật; khởi động lại thật (QR-09) | Chính |
| **End-to-End Testing** | **Không chọn** cho CT-01 | CT-01 không có giao diện (D3-04); giao diện demo trên `feat/just-demo` không thuộc bài nộp; chưa có luồng xuyên story vì Offer Engine chưa có (CT-10 là task kiểm thử xuyên story). Independent Test của US-01 (thêm rồi xem) được phủ đầu-cuối ở mức API bằng API Testing | Hoãn tới CT-09, CT-10 |

Unit test không thuộc lựa chọn của QA: nhóm phát triển đã có U-01 đến U-18 với độ phủ 100% service (`development-handoff.md:136`).

### 7.2 Nguyên tắc thực hiện

- **Thêm giá trị so với 50 test hiện có**: không viết lại I-01 đến I-18 theo kiểu một đối một; tập trung vào khoảng
  trống ở mục 4, 5, 6 và dẫn test hiện có làm bằng chứng.
- **Công cụ**: `node:test`, `node:assert`, `fetch` có sẵn của Node 20; không thêm dependency (Nguyên tắc II, NFR-11).
  Test tích hợp là file `tests/*.test.js` nên chạy cùng `npm test`; script black-box nằm ngoài mẫu `tests/*.test.js`.
- **Môi trường**: PostgreSQL 16 trong Docker của bài tập (`medbook-db-1`, cổng 55432); CSDL riêng `medbook_qa` cho test
  tích hợp và `medbook_qa_server` (tạo mới) cho máy chủ black-box ở cổng 4320; **không bao giờ** chạy test hoặc máy chủ
  QA trên CSDL `medbook` của ứng dụng đang chạy (QR-11). Xóa CSDL tạm sau khi chạy.
- **Dữ liệu kiểm thử**: dữ liệu mẫu của `seed.js` (`api-specification.md:93-116`); trạng thái `removed`, `fulfilled`
  tạo bằng SQL trong test tích hợp (QQ-03).
- **Tiêu chí bắt đầu**: HD5-01 PASS; mã cố định ở `de48ace`; Development Package đầy đủ.
- **Tiêu chí kết thúc**: mọi AC trong phạm vi có ít nhất một kịch bản QA hoặc test hiện có đạt; mọi kịch bản hỏng được
  phân loại; `npm run lint` sạch; CSDL tạm đã xóa, máy chủ tạm đã dừng.
- **Phân loại kết quả bất thường**: **Defect** là hành vi trái spec, AC, BR, hợp đồng hoặc `api-specification.md` và
  không được KI-xx hay quyết định D3-xx chấp nhận; **Known Issue** là hành vi đã có trong KI-01 đến KI-14 hoặc quyết
  định đã chốt; **Anomaly** là hành vi không mong đợi nhưng không trái tài liệu nào. Mức độ dùng thang Critical, Major,
  Minor của `review-report.md:22-24`.

## 8. Open Questions

| Mã | Câu hỏi | Ảnh hưởng | Đề xuất xử lý tạm |
| --- | --- | --- | --- |
| QQ-01 | Có cần đo thời gian phản hồi của API-01, API-02 không, với ngưỡng nào? | NFR-13 ghi "Chưa có trong gói WB-2" (`waitlist-feature.md:606`) | Không kiểm hiệu năng (QS-10). Đã xác nhận (nhóm, 2026-12-09) |
| QQ-02 | Header `X-Demo-User-Id` sai theo những cách khác ngoài ba trường hợp đã ghi (ví dụ số ngoài giới hạn integer) phải trả gì? | `contracts/README.md:34-35` chỉ nêu "thiếu hoặc sai trả 401"; `api-specification.md:85-86` mới đọc mã | Dùng 401 của hợp đồng làm kỳ vọng. Đã xác nhận (nhóm, 2026-12-09) |
| QQ-03 | QA có được tạo tiền điều kiện bằng SQL (mục `removed`, `fulfilled`, nhiều mục cùng thời điểm) cho trạng thái CT-01 chưa tạo được qua API không? | Không có thì QS-03, phần thêm lại của AC-6.1 và bộ lọc `fulfilled`, `removed` chỉ kiểm được với `[]` (KI-07) | Đề xuất cho phép, chỉ trong test tích hợp, gộp vào D3-26. Đã xác nhận (nhóm, 2026-12-09) |
| QQ-04 | Giảng viên có yêu cầu kiểm thử End-to-End bằng giao diện demo trên `feat/just-demo` không? | Ảnh hưởng lựa chọn loại kiểm thử | Không chọn E2E (D3-26). Đã xác nhận (nhóm, 2026-12-09) |
| QQ-05 | Thông báo nguyên văn của lỗi 413, 415 từ `express.json()` | E-14, D3-24 chưa thử | Quan sát và ghi lại ở Bước 2; ngôn ngữ thông báo đã được chấp nhận là Known Issue |
| QQ-06 | Workbook yêu cầu "Use Cases" nhưng gói đặc tả không có Use Case riêng | Nguồn luồng nghiệp vụ | Dùng US-01, AC-1.1 đến AC-1.7 và hợp đồng API. Đã xác nhận (nhóm, 2026-12-09) |
| QQ-07 | Môi trường triển khai thật (PostgreSQL có ICU hay không) | KI-11: thiếu ICU thì API-01, API-02 trả 500 | Chỉ kiểm được image Docker của bài tập. Đã xác nhận (nhóm, 2026-12-09) |

## 9. Human checkpoint

| Câu hỏi Human Review (workbook) | Kết luận đề xuất | Căn cứ và quyết định |
| --- | --- | --- |
| **HQ1-01** Review QA Context | Đạt: QA Context trả lời đủ sáu câu hỏi (bảng ở mục 1), không thiết kế test case, mọi điểm thiếu nguồn ghi **Cần xác nhận** (QQ-01 đến QQ-07) | Mục 1 đến 8. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ1-02** Xác nhận phạm vi kiểm thử | Trong phạm vi: QS-01 đến QS-07 (API-01, API-02, ENT-01, hành vi xuyên suốt, khởi động và môi trường, ranh giới, hồi quy). Ngoài phạm vi: QS-08 đến QS-11 | D3-01, D3-03, D3-04, D3-06; KI-01 đến KI-14. Điểm cần nhóm chốt riêng: QQ-03 (tiền điều kiện bằng SQL). **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ1-03** Xác nhận các rủi ro cần ưu tiên | Ưu tiên Cao: QR-01 (trùng khi đồng thời), QR-02 (vị trí hàng chờ), QR-03 (phân quyền, dữ liệu trả về). Trung bình: QR-04 đến QR-08. Thấp: QR-09 đến QR-12 | Mục 6. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ1-04** Lựa chọn loại kiểm thử cho bước tiếp theo | API Testing và Integration Testing; không chọn End-to-End Testing cho CT-01 | Mục 7.1; D3-26 dưới đây. **Đã xác nhận** (nhóm, 2026-12-09) |

**Quyết định Human đề xuất**

| Mã | Câu hỏi | Phương án | AI đề xuất | Ảnh hưởng nếu chọn khác | Nguồn | Nhóm xác nhận |
| --- | --- | --- | --- | --- | --- | --- |
| D3-26 | Loại kiểm thử cho Bước 2 của CT-01 | (a) Integration Testing + API Testing (black-box trên máy chủ thật), không E2E; (b) thêm E2E bằng giao diện demo trên `feat/just-demo`; (c) chỉ Integration Testing | (a); trong Integration Testing cho phép tạo tiền điều kiện bằng SQL cho trạng thái CT-01 chưa tạo được (QQ-03) | (b): kiểm thử mã không thuộc bài nộp, không tăng độ phủ AC của CT-01; (c): không kiểm được migration từ CSDL trống, ICU, bộ đọc JSON và ví dụ curl trên máy chủ thật (QR-05, QR-07) | Mục 7.1; QQ-03, QQ-04; D3-04 | Đồng ý (a) (2026-12-09) |

**Quyết định cuối cùng của Human**: nhóm đã xác nhận D3-26 phương án (a) và HQ1-04 ngày 2026-12-09; Bước 2 thực hiện
theo phương án này. HQ1-01 đến HQ1-03 và QQ-01 đến QQ-07 đã được nhóm xác nhận ngày 2026-12-09 (tổng hợp ở `human-decisions.md`).
