# Development Context - CT-01 Thêm và xem danh sách chờ

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 1 - Bước 1: Xây dựng Development Context |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Đầu vào | Coding task CT-01 đã chọn ở Bước 0 (`task-plan.md`, D3-01); AI-Ready Specification Package của WB-2 (D3-02); Architecture Blueprint (`bai-nop/day2/design-context/`, `specs/001-waiting-list/plan.md`); mã nguồn, API và mô hình dữ liệu hiện có (`src/`, `tests/api.test.js`, `doc/adr/`); coding standards (`.specify/memory/constitution.md`, `.eslintrc.json`) |
| Đầu ra | File này: Task Context của CT-01, gồm danh sách điểm **Cần xác nhận** trước khi coding |
| Bước kế tiếp | Bước 2: AI-Assisted Coding cho CT-01 |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `bai-nop/day3/activity1-development/task-plan.md` | Định nghĩa, ranh giới CT-01 |
| 2 | `specs/001-waiting-list/spec.md` | US-01 (`:188-231`), FR-001 đến FR-004 (`:559-571`), FR-025 (`:649-650`), FR-030 (`:664-667`), BR-01 đến BR-16 (`:685-702`), D-02, D-03, D-04, D-13, D-19, D-20, D-22, D-30, D-36 |
| 3 | `specs/001-waiting-list/data-model.md`, `contracts/README.md`, `contracts/waiting-list.md` | ENT-01, đối tượng Mục chờ, API-01, API-02, bảng lỗi |
| 4 | `specs/001-waiting-list/plan.md`, `research.md` (R-09, R-10, R-12) | CMP-04, CMP-06, CMP-08, `safeError.js`, cách kiểm thử, reset dữ liệu |
| 5 | `bai-nop/day2/design-context/ComponentDesign.md`, `ImpactAnalysis.md`, `RequirementTraceability.md`, `README.md` | Reuse, Extend, New; điểm còn mở liên quan CT-01 |
| 6 | `src/` (routes, services, repositories, middleware, utils, db), `server.js`, `tests/api.test.js`, `package.json`, `.eslintrc.json` | Thành phần hiện có, khuôn code, số dòng |
| 7 | `doc/adr/004-transaction-lock-booking.md`, `005-migration-strategy.md`, `006-layered-architecture.md` | Quy ước khóa và chỉ mục duy nhất, migration, phân lớp |
| 8 | `.specify/memory/constitution.md` | Nguyên tắc I đến VIII, ràng buộc kỹ thuật bổ sung |
| 9 | Quyết định Day 3 D3-01 đến D3-06 | Phạm vi, giới hạn đã biết, cách kiểm thử |

**Quy ước**: mục 0 đến 9 là **AI đề xuất** (trích xuất và chắt lọc, không sinh mã, không lập kế hoạch coding); mục
10 là **Human checkpoint**. Mỗi dòng nêu thông tin, liên hệ với CT-01, cách dự kiến sử dụng, tái sử dụng hoặc thay
đổi, và căn cứ. Điểm chưa đủ căn cứ ghi **Cần xác nhận** và được gom ở mục 9.2. Chỉ đưa thông tin liên quan trực tiếp
tới CT-01; Offer Engine, đề xuất, sweeper và giao diện chỉ được nhắc ở mức ranh giới. Số dòng của mã nguồn
(`src/`, `server.js`, `tests/`, `package.json`) tham chiếu trạng thái trước Bước 2, tức commit `3422b4a` của nhánh
`feature/waitlist`.

**Prompt đã dùng** (prompt gợi ý của workbook, điền coding task)

```text
Bạn là một Senior Full-Stack Software Engineer chuẩn bị hiện thực hóa một coding task của chức năng
Dynamic Appointment Rescheduling & Waiting List Management trên hệ thống MedBook.
Coding task
- Task ID: CT-01
- Task name: Thêm và xem danh sách chờ
- Task objective: Nhân viên thêm một bệnh nhân vào danh sách chờ của một chuyên khoa (bác sĩ chỉ định tùy
  chọn, mức ưu tiên do nhân viên gán) và xem danh sách chờ; tối đa một mục active mỗi bệnh nhân mỗi chuyên
  khoa, kể cả khi thêm đồng thời (ENT-01, API-01, API-02; pendingOffer luôn null theo D3-03)
- Related User Story: US-01
Dựa trên: AI-Ready Specification Package, Architecture Blueprint, Existing Source Code, Existing APIs,
Existing Data Model, Coding Standards.
Hãy xây dựng Task Context cho coding task trên.
Không sinh mã nguồn và không lập kế hoạch coding ở bước này.
Chỉ truy xuất và trình bày những thông tin liên quan trực tiếp đến task, bao gồm: Requirement, User Story
và Acceptance Criteria liên quan; Business Rules cần hiện thực; Module, màn hình hoặc UI component liên
quan; Service, API hoặc utility có thể tái sử dụng hoặc cần thay đổi; Data entity, DTO và trạng thái dữ
liệu liên quan; Source code hoặc file hiện có cần xem xét; Coding conventions và technical constraints;
Dependencies và technical risks; Assumptions, thông tin còn thiếu hoặc câu hỏi cần Human xác nhận.
Với mỗi nội dung, hãy chỉ rõ: (1) thông tin hoặc thành phần liên quan; (2) mối liên hệ với coding task;
(3) cách dự kiến sử dụng, tái sử dụng hoặc thay đổi; (4) Requirement, Business Rule hoặc Acceptance
Criteria làm căn cứ.
Yêu cầu: không đưa vào thông tin không liên quan trực tiếp; không tự tạo thêm Business Rule, API contract
hoặc giả định mới; không đề xuất thay đổi ngoài phạm vi coding task; nội dung chưa đủ căn cứ phải được
đánh dấu Cần xác nhận; nếu không tìm thấy thông tin cần thiết, nêu rõ thông tin còn thiếu.
```

---

## 0. Coding task

| Thuộc tính | Nội dung | Căn cứ |
| --- | --- | --- |
| Task ID, tên | CT-01 - Thêm và xem danh sách chờ | `task-plan.md` mục 1.2; D3-01 |
| Mục tiêu | Nhân viên thêm bệnh nhân vào danh sách chờ (API-01) và xem danh sách chờ (API-02); bảo đảm tối đa một mục `active` mỗi bệnh nhân mỗi chuyên khoa kể cả khi thêm đồng thời | US-01; FR-001 đến FR-004 |
| Trong phạm vi | Bảng ENT-01 và chỉ mục; repository, service, route của danh sách chờ (phần thêm và liệt kê); gắn route vào `server.js`; helper lỗi 500 an toàn cho route mới; thêm ENT-01 vào `resetData()`; unit test và API test cho AC-1.1 đến AC-1.7 | `plan.md:110-128`; D3-05 |
| Ngoài phạm vi | ENT-02 và mọi logic đề xuất: `pendingOffer` luôn `null` (D3-03); API-03 gỡ mục chờ và mọi giao diện (D3-04); kích hoạt Offer Engine khi thêm mục chờ (D3-06); endpoint sửa mục chờ (D-30) | D3-03, D3-04, D3-06; `contracts/waiting-list.md:110-111` |
| Kiểm thử | Unit test cho logic service với repository giả lập (không CSDL); API test với CSDL thật cho AC-1.1 đến AC-1.7, gồm thêm đồng thời AC-1.4; 14 test cũ giữ xanh; không thêm dependency | D3-05; Nguyên tắc I, II, VIII |

---

## 1. Requirement, User Story và Acceptance Criteria

**User Story US-01** (Must, `spec.md:188-194`): Là nhân viên điều phối, Tôi muốn đưa một bệnh nhân vào danh sách chờ
của một chuyên khoa (có thể chỉ định một bác sĩ) kèm mức ưu tiên y tế, Để hệ thống tự động xét bệnh nhân đó khi có
khung giờ trống thay cho việc gọi điện thủ công. Independent Test: thêm mục chờ rồi xem danh sách chờ, không cần cơ
chế đề xuất (`spec.md:199-201`).

### 1.1 Functional Requirements

| Requirement | Liên hệ với CT-01 | Dự kiến sử dụng | Căn cứ |
| --- | --- | --- | --- |
| FR-001 | Dữ liệu của một mục chờ: bệnh nhân, chuyên khoa, bác sĩ tùy chọn, mức ưu tiên thuộc `urgent`, `high`, `normal`; thời điểm vào do hệ thống ghi nhận | Cột của ENT-01; `created_at` mặc định `now()`, không nhận từ client | `spec.md:559-562`; D-02, D-19 |
| FR-002 | Tối đa một mục `active` mỗi bệnh nhân mỗi chuyên khoa, kể cả thêm đồng thời; vi phạm trả thông báo tiếng Việt | Kiểm tra ở service cộng chỉ mục duy nhất từng phần làm lớp phòng thủ cuối | `spec.md:563-565`; D-20; Nguyên tắc V |
| FR-003 | Từ chối dữ liệu không hợp lệ, không đổi âm thầm giá trị | Kiểm tra đầu vào ở service theo `data-model.md:45-47` | `spec.md:566-569` |
| FR-004 | Chỉ nhân viên thêm, xem (và gỡ) mục chờ | `requireRole('staff')` cho API-01, API-02; phần gỡ thuộc CT-07 | `spec.md:570-571`; D-19, D-22 |
| FR-025 | Thông báo lỗi tiếng Việt, không lộ SQL, tên bảng, dấu vết kỹ thuật | Lỗi 4xx bằng `httpError`; lỗi không lường trước thành 500 `Lỗi máy chủ` | `spec.md:649-650`; HT-GAP-06 |
| FR-030 | Không sửa mức ưu tiên hoặc bác sĩ chỉ định sau khi thêm | Không tạo endpoint hay hàm sửa mục chờ | `spec.md:664-667`; D-30 |

### 1.2 Acceptance Criteria

| AC | Tóm tắt | Hành vi CT-01 phải có | Kiểm thử (D3-05) | BR |
| --- | --- | --- | --- | --- |
| AC-1.1 | Thêm An vào Tim mạch, `urgent`, không chỉ định bác sĩ | 201, mục `active` ghi bệnh nhân, chuyên khoa, mức ưu tiên, `createdAt`; mục xuất hiện ở API-02 | Unit (service chuyển đúng dữ liệu xuống repository) và API | BR-02 |
| AC-1.2 | Thêm An vào Tim mạch, `high`, chỉ định bác sĩ Tuấn (thuộc Tim mạch) | 201, ghi `doctorId`, `doctorName`. Phần "chỉ khung giờ của bác sĩ Tuấn được coi là phù hợp" là việc của Engine (CT-02), CT-01 chỉ lưu `doctor_id` | API | BR-02, BR-03 (c) |
| AC-1.3 | An đã có mục `active` ở Tim mạch, thêm vào Da liễu | 201, mục thứ hai được tạo | API | BR-02 |
| AC-1.4 | An đã có mục `active` ở Tim mạch, thêm Tim mạch lần nữa (có hoặc không chỉ định bác sĩ), kể cả hai yêu cầu đồng thời | Chỉ một mục `active`; yêu cầu thừa nhận 409 `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` | Unit (đổi lỗi vi phạm chỉ mục duy nhất thành 409) và API đồng thời | BR-02 |
| AC-1.5 | Thiếu bệnh nhân, chuyên khoa hoặc mức ưu tiên; mức ưu tiên ngoài ba giá trị | 400 chỉ rõ trường sai (`Thiếu patientId`, `Thiếu specializationId`, `Thiếu priority`, `Mức ưu tiên không hợp lệ`); không đổi sang giá trị mặc định; không tạo mục | Unit và API | BR-02 |
| AC-1.6 | Bệnh nhân, chuyên khoa, bác sĩ không tồn tại; bác sĩ không thuộc chuyên khoa | 404 `Không tìm thấy bệnh nhân` / `Không tìm thấy chuyên khoa` / `Không tìm thấy bác sĩ`; 400 `Bác sĩ không thuộc chuyên khoa đã chọn`; không lộ chi tiết kỹ thuật; không tạo mục | Unit và API | BR-02, BR-03 (c) |
| AC-1.7 | Bệnh nhân thêm mục chờ, xem danh sách chờ hoặc gỡ mục chờ | 403 `Không đủ quyền` cho API-01, API-02. Phần gỡ kiểm chứng ở CT-07 (D3-04) | API | BR-02, BR-14 |

Mã nguồn của AC: `spec.md:205-231`. Kịch bản thủ công tương ứng: `quickstart.md:53-66` (K-1).

---

## 2. Business Rules cần hiện thực

| BR / quyết định | Nội dung áp dụng trong CT-01 | Cách hiện thực dự kiến (thành phần chịu trách nhiệm) | Căn cứ |
| --- | --- | --- | --- |
| BR-02 | Chỉ nhân viên thêm; gán đúng một trong ba mức ưu tiên; tối đa một mục `active` mỗi bệnh nhân mỗi chuyên khoa, kể cả đồng thời. Phần gỡ (D-29) và D-28 không thuộc CT-01 | CMP-06 `waitingListService` là thành phần chịu trách nhiệm; phòng thủ ở CSDL bằng `one_active_entry_per_patient_specialty` | `spec.md:688`; `plan.md:169`; D-02, D-19, D-20 |
| BR-14 | Chỉ nhân viên xem danh sách chờ; bệnh nhân không thấy danh sách chờ hay thông tin bệnh nhân khác; nhân viên chỉ thấy tên và số điện thoại bệnh nhân | `requireRole('staff')` trên cả hai route; truy vấn liệt kê chỉ trả `patientName`, `patientPhone` | `spec.md:700`; `plan.md:181`; D-22, D-36 |
| BR-03 (c) | Nếu chỉ định bác sĩ thì bác sĩ phải thuộc chuyên khoa đã chọn | Kiểm tra ở service khi thêm (AC-1.2, AC-1.6); việc lọc ứng viên theo bác sĩ thuộc CT-02 | `spec.md:689`; `data-model.md:45-47`; D-04 |
| BR-04 | Thời điểm vào danh sách chờ do máy chủ ghi; API-02 sắp theo tên chuyên khoa, rồi hạng ưu tiên (`urgent` 1, `high` 2, `normal` 3), `createdAt`, `id` | `created_at` mặc định `now()`; sắp xếp trong truy vấn liệt kê bằng biểu thức `case`, không lưu cột hạng. Logic chọn ứng viên thuộc CT-02 | `spec.md:690`; `data-model.md:49-50`; `contracts/waiting-list.md:81-82`; D-03 |
| BR-01, BR-13 | Thêm mục chờ không phải sự kiện kích hoạt Offer Engine | Không gọi Engine, không import module `src/engine/` | `contracts/waiting-list.md:56-57`; D-05; D3-06 |
| D-30 | Không sửa mục chờ | Không có endpoint sửa | `contracts/waiting-list.md:110-111` |

Không có Business Rule mới nào được thêm ngoài danh mục BR-01 đến BR-16.

---

## 3. Module, màn hình và UI component liên quan

| Thành phần | Liên hệ với CT-01 | Dự kiến | Căn cứ |
| --- | --- | --- | --- |
| Module danh sách chờ (route, service, repository mới) | Toàn bộ hành vi của CT-01 | Tạo mới theo khuôn phân lớp hiện có | `plan.md:118, 122, 126` |
| `public/js/views/staff.js` (CMP-10), `public/index.html` | Biểu mẫu thêm và bảng mục chờ của nhân viên dùng API-01, API-02 | **Ngoài phạm vi CT-01**, không sửa `public/` (D3-04); thuộc CT-09 | `plan.md:130-131`; D3-04 |
| HT-API-02 `/api/demo-users`, HT-API-05 `/api/specializations`, HT-API-06 `/api/doctors` | Nguồn chọn bệnh nhân, chuyên khoa, bác sĩ cho biểu mẫu sau này | Không đổi; CT-01 không dùng tới | `ImpactAnalysis.md:159`; research R-11 |
| Giao diện bệnh nhân (`patient.js`) | Không liên quan | Không sửa | - |

---

## 4. Service, API và utility tái sử dụng hoặc cần thay đổi

| Thành phần | Loại | Liên hệ với CT-01 | Cách dự kiến | Căn cứ |
| --- | --- | --- | --- | --- |
| `demoAuth` (`src/middleware/demoAuth.js:3-10`) | Reuse | Xác thực header `X-Demo-User-Id`, gán `req.user`; thiếu hoặc sai trả 401 | Gắn trước `requireRole` trên hai route | HT-BR-02; `contracts/README.md:34-35` |
| `requireRole` (`src/middleware/requireRole.js:1-8`) | Reuse | 403 `Không đủ quyền` cho vai trò khác staff | `requireRole('staff')` cho API-01, API-02 | AC-1.7; BR-14; `ComponentDesign.md:80` |
| `httpError` (`src/errors.js:1-5`) | Reuse | Tạo lỗi có `statusCode` cho 400, 404, 409 | Service ném lỗi nghiệp vụ tiếng Việt | R-09; ADR-006:54 |
| `required` (`src/utils/validate.js:8-13`) | Reuse | Thông báo `Thiếu <tên>` trùng hợp đồng (`Thiếu patientId`...) | Kiểm tra trường bắt buộc ở service | AC-1.5; `contracts/waiting-list.md:63` |
| `toInt` (`src/utils/validate.js:3-6`) | Reuse có điều kiện | Dùng `parseInt`, chấp nhận `"1abc"` thành 1 (HT-GAP-11); có thể đổi âm thầm giá trị | Chưa chốt cách dùng cho mã trong body và query: **Cần xác nhận** (Q2, Q3) | AC-1.5; HT-GAP-11 |
| `query`, `getClient` (`src/db/pool.js:8-11, 25-27`) | Reuse | Truy vấn tham số hóa; giao dịch nếu cần | Repository dùng `query` cho truy vấn đơn | ADR-006:89-94 |
| `doctorRepository` (`src/repositories/doctorRepository.js:3-32`) | Reuse hoặc Extend | Chỉ có `listSpecializations`, `searchDoctors`; chưa có hàm tìm chuyên khoa, bác sĩ theo mã | Vị trí hàm kiểm tra tồn tại: **Cần xác nhận** (Q1) | `plan.md:153`; `RequirementTraceability.md:106` |
| `waitingListRepository` (CMP-04) | New | SQL của ENT-01: chèn mục chờ, liệt kê kèm tên, số điện thoại bệnh nhân, tên chuyên khoa, tên bác sĩ; kiểm tra bệnh nhân tồn tại (chưa có repository cho `patients`) | Tạo `src/repositories/waitingListRepository.js`; chỉ SQL, không mã HTTP | `plan.md:118, 151`; `ComponentDesign.md:48` |
| `waitingListService` (CMP-06) | New | Kiểm tra đầu vào FR-003, đổi lỗi vi phạm chỉ mục duy nhất thành 409, liệt kê với bộ lọc `status`, `specializationId` | Tạo `src/services/waitingListService.js`, chỉ phần thêm và liệt kê | `plan.md:122, 153`; `ComponentDesign.md:50` |
| `waitingList.routes` (CMP-08) | New | API-01, API-02 | Tạo `src/routes/waitingList.routes.js`; chỉ đọc trường đã khai báo, không ghép `...req.body` | `plan.md:126, 155`; `ComponentDesign.md:52`; `contracts/README.md:39` |
| `safeError` | New | Lỗi không có `statusCode` thành 500 `Lỗi máy chủ` sau khi ghi log, để bộ xử lý lỗi chung không lộ thông báo PostgreSQL | Tạo `src/utils/safeError.js`, dùng ở route mới | `plan.md:128`; research R-09 (`research.md:272-282`); FR-025 |
| `server.js` | Extend | Đăng ký router mới | Thêm `require` và `app.use('/api', ...)` TRƯỚC bộ xử lý 404 ở dòng 30; không sửa bộ xử lý lỗi chung | `plan.md:110`; `ImpactAnalysis.md:171`; Nguyên tắc I |
| `src/db/migrate.js` | Extend | Thêm ENT-01 | `create table if not exists`, `create [unique] index if not exists` | `plan.md:113`; `data-model.md:20-43`; ADR-005:39-49 |
| `src/db/seed.js` `resetData()` | Extend | Test cần dữ liệu sạch | Thêm `waiting_list_entries` vào lệnh `truncate`; không thêm dữ liệu mẫu | `plan.md:114`; R-12 (`research.md:307-315`) |
| 16 endpoint HT-API-01 đến HT-API-16 | Không đổi | CT-01 chỉ thêm endpoint | Giữ nguyên request, response, mã lỗi | Nguyên tắc I |

Hợp đồng hai endpoint mới (`contracts/README.md:21-22`):

| ID | Method, đường dẫn | Vai trò | Thành công | Tiêu chí |
| --- | --- | --- | --- | --- |
| API-01 | `POST /api/waiting-list` | staff | `201 { "data": <Mục chờ> }`, `status = "active"`, `pendingOffer = null` | AC-1.1 đến AC-1.7 |
| API-02 | `GET /api/waiting-list` | staff | `200 { "data": [<Mục chờ>, ...] }`, rỗng trả `[]` | AC-1.1, AC-1.7 (AC-5.x thuộc CT-08) |

---

## 5. Data entity, DTO và trạng thái dữ liệu

### 5.1 ENT-01 `waiting_list_entries` (`data-model.md:24-35`)

| Cột | Kiểu, ràng buộc | Liên hệ với CT-01 | Căn cứ |
| --- | --- | --- | --- |
| `id` | serial, khóa chính | Mã mục chờ; tiêu chí cuối của thứ tự BR-04 | BR-04 |
| `patient_id` | integer, not null, khóa ngoại `patients` | Từ `patientId` | FR-001 |
| `specialization_id` | integer, not null, khóa ngoại `specializations` | Từ `specializationId` | BR-03 (b) |
| `doctor_id` | integer, null được, khóa ngoại `doctors` | Từ `doctorId`; `null` là không chỉ định | BR-03 (c) |
| `priority` | varchar(10), not null, CHECK thuộc `urgent`, `high`, `normal` | Từ `priority`, không đổi âm thầm | BR-02; D-02 |
| `status` | varchar(20), not null, mặc định `'active'`, CHECK thuộc `active`, `fulfilled`, `removed` | CT-01 chỉ tạo `active` | `data-model.md:121-136` |
| `created_at` | timestamptz, not null, mặc định `now()` | Thời điểm vào danh sách chờ | BR-04; D-03 |
| `closed_at` | timestamptz, null được | Luôn `null` với mục `active` | CHECK vòng đời |

| Ràng buộc, chỉ mục | Định nghĩa | Liên hệ với CT-01 | Căn cứ |
| --- | --- | --- | --- |
| `one_active_entry_per_patient_specialty` | Chỉ mục duy nhất từng phần `(patient_id, specialization_id)` với `status = 'active'` | Lớp phòng thủ cuối cho AC-1.4 | `data-model.md:41`; I-W3 (`:153`); Nguyên tắc V |
| `waiting_list_entries_active_spec_idx` | Chỉ mục `(specialization_id, created_at, id)` với `status = 'active'` | Phục vụ truy vấn chọn ứng viên của CT-02; tạo cùng migration để ENT-01 hoàn chỉnh một lần | `data-model.md:42` |
| CHECK `closed_at` | `status = 'active'` khi và chỉ khi `closed_at` rỗng | Mục mới luôn thỏa | `data-model.md:43` |

### 5.2 DTO

**Yêu cầu API-01** (`contracts/waiting-list.md:47-54`): `patientId` số nguyên, bắt buộc; `specializationId` số
nguyên, bắt buộc; `doctorId` số nguyên hoặc `null`, không bắt buộc; `priority` chuỗi, bắt buộc, một trong ba giá
trị. Chỉ đọc bốn trường này.

**Query API-02** (`contracts/waiting-list.md:74-79`): `status` thuộc `active` (mặc định), `fulfilled`, `removed`;
`specializationId` số nguyên, mặc định tất cả chuyên khoa.

**Đối tượng Mục chờ** (`contracts/waiting-list.md:10-43`; `data-model.md:172`):

| Trường | Nguồn | Ghi chú cho CT-01 |
| --- | --- | --- |
| `id`, `patientId`, `specializationId`, `doctorId`, `priority`, `status` | Cột ENT-01 | `doctorId` là `null` khi không chỉ định |
| `patientName`, `patientPhone` | `patients.name`, `patients.phone` | Chỉ hai trường này của bệnh nhân (D-36) |
| `specialization` | `specializations.name` | - |
| `doctorName` | `doctors.name` | `null` khi không chỉ định |
| `createdAt` | `created_at` | ISO 8601 UTC (`data-model.md:175-176`), khác định dạng `createdAt` của lịch hẹn hiện có (`appointmentRepository.js:13`) |
| `pendingOffer` | ENT-02 | Luôn `null` trong CT-01 (D3-03); CT-08 thay bằng dữ liệu thật |

**Lỗi của API-01, API-02** (`contracts/waiting-list.md:61-68, 84`; `contracts/README.md:49-69`):

| HTTP | Thông báo | Endpoint | AC |
| :---: | --- | --- | --- |
| 400 | `Thiếu patientId` / `Thiếu specializationId` / `Thiếu priority` | API-01 | AC-1.5 |
| 400 | `Mức ưu tiên không hợp lệ` | API-01 | AC-1.5 |
| 400 | `Bác sĩ không thuộc chuyên khoa đã chọn` | API-01 | AC-1.6 |
| 400 | `Trạng thái mục chờ không hợp lệ` | API-02 | Không có AC (MA-04), xem Q4 |
| 401 | Thông báo hiện có của `authService.js:31-44` | Cả hai | HT-BR-02 |
| 403 | `Không đủ quyền` | Cả hai | AC-1.7 |
| 404 | `Không tìm thấy bệnh nhân` / `Không tìm thấy chuyên khoa` / `Không tìm thấy bác sĩ` | API-01 | AC-1.6 |
| 409 | `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` | API-01 | AC-1.4 |
| 500 | `Lỗi máy chủ` | Cả hai | FR-025 |

### 5.3 Trạng thái dữ liệu

| Dữ liệu | Trạng thái trong CT-01 | Căn cứ |
| --- | --- | --- |
| Mục chờ | Chỉ có đường tạo `[*] -> active`. `active -> fulfilled` thuộc CT-04, `active -> removed` thuộc CT-07; API-02 vẫn nhận bộ lọc `fulfilled`, `removed` theo hợp đồng nhưng sẽ trả `[]` cho tới khi có hai task đó | `data-model.md:121-136`; Q7 |
| `patients`, `specializations`, `doctors` | Chỉ đọc | `spec.md:718` |
| `slots`, `appointments` | Không đọc, không ghi | Nguyên tắc I |
| `appointment_offers` (ENT-02) | Không tạo trong CT-01 | D3-03 |

---

## 6. Source code và file hiện có cần xem xét

| File:dòng | Nội dung | Liên hệ với CT-01 | Dự kiến | Căn cứ |
| --- | --- | --- | --- | --- |
| `server.js:6-8, 26-28` | Nạp và gắn ba router hiện có | Mẫu gắn router mới | Thay đổi: thêm một router | `plan.md:110` |
| `server.js:30-32` | Bộ xử lý 404 của `/api` | Router mới phải gắn trước, nếu không mọi endpoint mới trả `Không tìm thấy API` | Ràng buộc thứ tự | `ImpactAnalysis.md:171` |
| `server.js:38-42` | Bộ xử lý lỗi chung trả `error.message` cho cả lỗi 500 (HT-GAP-06) | Lỗi PostgreSQL của route mới sẽ lộ nếu không bọc | Không sửa (Nguyên tắc I); bọc ở route mới bằng `safeError` | R-09 |
| `server.js:44-47, 64` | `migrateAndSeed`, xuất `app`, `pool` | API test dùng lại như `tests/api.test.js` | Chỉ tham khảo | R-10 |
| `src/db/migrate.js:3-57` | Một câu lệnh nhiều phần, toàn `if not exists` | Nơi thêm ENT-01 | Thay đổi | ADR-005:39-49 |
| `src/db/migrate.js:53-55` | Chỉ mục duy nhất từng phần `one_active_appointment_per_slot` | Mẫu cho `one_active_entry_per_patient_specialty` | Theo mẫu | ADR-004:89-98 |
| `src/db/seed.js:3-14` | `resetData()` truncate sáu bảng | Thêm ENT-01 | Thay đổi | R-12 |
| `src/db/seed.js:22-28, 46-65` | Dữ liệu mẫu: bệnh nhân 1 đến 5, chuyên khoa 1 đến 5, bác sĩ 1 đến 6 (Hùng 1 và Tuấn 4 thuộc Tim mạch, Mai 2 thuộc Da liễu) | Dữ liệu cho AC-1.1 đến AC-1.6 | Chỉ đọc, không sửa dữ liệu mẫu | `spec.md:184`; `spec.md:759` |
| `src/db/seed.js:30-38` | Người dùng demo: 1 An (patient), 2 Mai (staff) | Header cho test 403 và test thành công | Chỉ đọc | `quickstart.md:56, 66` |
| `src/repositories/appointmentRepository.js:3-29` | Truy vấn nối bảng, đặt bí danh camelCase (`patientName`, `patientPhone`) | Mẫu cho truy vấn Mục chờ | Theo mẫu | ADR-006:55; D-36 |
| `src/repositories/appointmentRepository.js:13` | `createdAt` định dạng `YYYY-MM-DD HH24:MI` | Không dùng cho Mục chờ (hợp đồng là ISO 8601 UTC) | Không sao chép | `data-model.md:175-176` |
| `src/repositories/doctorRepository.js:3-32` | Không có hàm tìm theo mã | Kiểm tra tồn tại của AC-1.6 | **Cần xác nhận** (Q1) | `RequirementTraceability.md:190` |
| `src/repositories/userRepository.js:3` | `req.user` gồm `id`, `name`, `email`, `role`, `patientId` | Route chỉ cần `role` (qua `requireRole`) | Chỉ tham khảo | HT-BR-03 |
| `src/routes/appointments.routes.js:8-19, 29-35` | Route chỉ đọc trường đã khai báo; route chỉ cho staff | Mẫu route API-01, API-02 | Theo mẫu | ADR-006:57-71 |
| `src/routes/doctors.routes.js:66-72` | Ghép `{ id, ...req.body }` (HT-GAP-07) | Mẫu không được nhân rộng | Không sao chép | `contracts/README.md:39` |
| `src/services/appointmentService.js:7-35` | Kiểm tra đầu vào trước khi mượn kết nối; khuôn `begin`, `commit`, `rollback`, `release`; đọc lại sau giao dịch | Khuôn nếu service cần giao dịch | Chỉ tham khảo | ADR-004:128-159 |
| `src/services/appointmentService.js:9` | Giá trị `type` sai bị đổi âm thầm thành `in_person` (HT-GAP-09) | Trái AC-1.5 nếu áp cho `priority` | Không sao chép | AC-1.5; `spec.md:568-569` |
| `src/services/slotService.js:6-12` | Kiểm tra giá trị liệt kê, sai thì 400 tiếng Việt | Mẫu cho `priority` và bộ lọc `status` | Theo mẫu | AC-1.5 |
| `tests/api.test.js:27-45` | `before` khởi động server cổng ngẫu nhiên; `beforeEach` reset CSDL; `after` đóng `pool` | Khuôn API test mới; file này không sửa | Theo khuôn | Nguyên tắc I; R-10 |
| `tests/api.test.js:59-65` | Test 403 cho bệnh nhân gọi endpoint staff | Mẫu cho AC-1.7 | Theo mẫu | AC-1.7 |
| `tests/api.test.js:178-189` | Test đồng thời bằng `Promise.all`, kỳ vọng `[201, 409]` | Mẫu cho AC-1.4 | Theo mẫu | AC-1.4; ADR-004:117-119 |
| `package.json:11` | `"test": "node --test tests/*.test.js"` | Chạy mọi file test song song | Rủi ro R2, **Cần xác nhận** (Q5) | IS-11 |
| `.eslintrc.json:17-21` | `no-unused-vars` (bỏ qua tham số bắt đầu `_`), `no-undef`, `semi` | Code mới phải qua `npm run lint` | Tuân thủ | Định nghĩa hoàn thành |

---

## 7. Coding conventions và technical constraints

| Ràng buộc | Áp dụng cho CT-01 | Căn cứ |
| --- | --- | --- |
| Nguyên tắc I: không phá hợp đồng | Chỉ thêm API-01, API-02; không sửa 16 endpoint, bộ xử lý lỗi chung, `tests/api.test.js`; 14 test cũ phải xanh | `constitution.md:40-46` |
| Nguyên tắc II: không thêm dependency runtime | Chỉ `express`, `pg`; unit test dùng `node:test`, `node:assert` có sẵn (gồm `mock` của `node:test`), không thêm thư viện test | `constitution.md:51-56`; D3-05 |
| Nguyên tắc III: phân lớp | Route chỉ nhận, trả HTTP; service chứa kiểm tra đầu vào và luật, không đụng `req`, `res`; repository chỉ SQL, không mã HTTP; service không gọi service khác | `constitution.md:61-67`; ADR-006:49-55, 133 |
| Nguyên tắc IV: SQL tham số hóa | Mọi giá trị qua `$1, $2, ...`, kể cả bộ lọc `status`, `specializationId` của API-02; không ORM | `constitution.md:72-76` |
| Nguyên tắc V: đồng thời an toàn | CT-01 không đổi `slots.status`; giới hạn BR-02 phải có chỉ mục duy nhất ở CSDL, không chỉ kiểm tra ở service | `constitution.md:81-88` |
| Nguyên tắc VI: luật có mã và nguồn | Không tự thêm luật kiểm tra ngoài FR-003 và hợp đồng; điểm thiếu ghi **Cần xác nhận** | `constitution.md:94-102` |
| Nguyên tắc VII: tài liệu trước, code sau | Mọi thay đổi hợp đồng (ví dụ thông báo lỗi mới cho Q2) phải sửa `contracts/` trước | `constitution.md:109-113` |
| Nguyên tắc VIII: test từ AC | Mỗi test ghi mã AC; AC-1.4 có test đồng thời | `constitution.md:118-124`; R-10 |
| Ràng buộc kỹ thuật bổ sung | Node.js 20, Express 4, PostgreSQL 16; xác thực demo giữ nguyên; lỗi tiếng Việt không lộ SQL, tên bảng, tên ràng buộc; migration và reset chạy lại được, không seed dữ liệu mới | `constitution.md:130-142`; `spec.md:759` |
| Khuôn phản hồi | Thành công `{ "data": ... }`; lỗi `{ "error": "<tiếng Việt>" }` | `contracts/README.md:33` |
| Khuôn route | `router.<method>(path, demoAuth, requireRole('staff'), async (req, res, next) => { try ... catch next(error) })`, gọi một hàm service | ADR-006:57-71 |
| Transaction chỉ ở service | Repository nhận `client` khi chạy trong giao dịch | ADR-006:73-94 |
| Migration idempotent | `create table if not exists`, `create [unique] index if not exists`; chỉ mang tính demo | ADR-005:39-49 |
| Ba lớp bảo vệ trùng lặp | Kiểm tra ở service cho thông báo đẹp; chỉ mục duy nhất từng phần là lưới an toàn; bắt mã lỗi `23505` để trả 409 thay vì 500 | ADR-004:100-108, 126, 165 |
| Ngôn ngữ, lint | CommonJS `require`, có dấu chấm phẩy; `npm run lint` sạch | `.eslintrc.json:17-21`; `plan.md:41` |
| Định nghĩa hoàn thành | Không thêm dependency; 14 test cũ xanh; mỗi luật được giao có vị trí hiện thực và test; giả định đã được Human xác nhận hoặc ghi Cần xác nhận | `constitution.md:152-155` |

---

## 8. Dependencies và technical risks

| # | Rủi ro hoặc phụ thuộc | Liên hệ với CT-01 | Hướng xử lý dự kiến | Căn cứ |
| --- | --- | --- | --- | --- |
| R1 | Thêm đồng thời: hai yêu cầu cùng qua kiểm tra ở service rồi cùng chèn | AC-1.4 | Chỉ mục `one_active_entry_per_patient_specialty` chặn bản ghi thứ hai với mã `23505`; service đổi thành 409 cùng thông báo với nhánh kiểm tra trước; test `Promise.all` kỳ vọng `[201, 409]` | ADR-004:126; R-09; `design-context/DataModel.md:76` |
| R2 | `node --test` chạy các file test song song trên cùng một CSDL; `tests/api.test.js` reset CSDL trước mỗi test (`:34-36`), nên file API test mới có thể mất dữ liệu giữa chừng hoặc bế tắc. Node 20.9 cục bộ chưa có `--test-concurrency`; CI dùng `node-version: 20` (`.github/workflows/ci.yml:40`) có thể là bản khác | Mọi API test của CT-01 | **Cần xác nhận** (Q5); không sửa `tests/api.test.js`, không làm yếu test | IS-11 (`RequirementTraceability.md:206`); `plan.md:254`; hướng dẫn bước 19 |
| R3 | `npm test` xóa sạch dữ liệu ở `DATABASE_URL` (HT-GAP-14) | Chạy test | Chỉ chạy với CSDL PostgreSQL 16 trong Docker của bài tập (`src/db/pool.js:3-4`), không trỏ CSDL khác | HT-GAP-14 |
| R4 | Gắn router sau bộ xử lý 404 | API-01, API-02 trả 404 | Gắn trước `server.js:30` | `ImpactAnalysis.md:171` |
| R5 | Lỗi 500 lộ thông báo PostgreSQL | FR-025 | `safeError` ở route mới; không sửa `server.js:38-42` | HT-GAP-06; R-09 |
| R6 | `toInt` chấp nhận chuỗi lẫn chữ | Mã trong body và query | **Cần xác nhận** (Q2, Q3) | HT-GAP-11 |
| R7 | Sao chép mẫu đổi âm thầm giá trị (`appointmentService.js:9`) | AC-1.5 | Không sao chép; giá trị sai trả 400 | HT-GAP-09 |
| R8 | Migration chỉ dùng `if not exists`, không có phiên bản: sửa cấu trúc ENT-01 sau này không diễn đạt được | CT-02, CT-04, CT-07, CT-08 dùng ENT-01 (khóa ngoại, chuyển trạng thái, truy vấn liệt kê) | Tạo ENT-01 đúng và đủ theo `data-model.md` ngay ở CT-01, gồm chỉ mục và CHECK dù CT-01 chưa dùng hết | ADR-005:111-121; `task-plan.md` mục 2 |
| R9 | Unit test service với repository giả lập | D3-05 | Service gọi repository qua đối tượng module để `mock` của `node:test` thay được; nạp service sẽ nạp `src/db/pool.js` (tạo `Pool`, chưa mở kết nối khi chưa truy vấn) | D3-05; `src/db/pool.js:6` |
| R10 | `truncate ... cascade` đã có thể xóa ENT-01 qua khóa ngoại tới `patients` | Reset dữ liệu | Vẫn liệt kê tường minh ENT-01 trong `resetData()` theo quyết định thiết kế | R-12; `ImpactAnalysis.md:237` |
| R11 | Giới hạn đã biết: `pendingOffer` luôn `null` | QA của API-02 | Ghi vào tài liệu bàn giao QA | D3-03 |
| R12 | Giới hạn đã biết: thêm mục chờ không xét lại slot đang trống | QA | Ghi vào tài liệu bàn giao QA; cải tiến IS-06 cho phiên bản sau | D3-06; R-24 (`RequirementTraceability.md:201`) |
| R13 | `plan.md:49-50` ghi kiểm thử tích hợp "không mock", D3-05 thêm unit test có repository giả lập | Tài liệu lệch quyết định | **Cần xác nhận** (Q6) | Nguyên tắc VII |

Phụ thuộc vào thành phần khác: không có task đi trước (`task-plan.md` mục 2). Thành phần phụ thuộc vào CT-01: CT-02
(khóa ngoại ENT-02), CT-04, CT-07, CT-08.

---

## 9. Assumptions, thông tin còn thiếu và câu hỏi cần Human xác nhận

### 9.1 Giả định đã có căn cứ

| Giả định | Căn cứ |
| --- | --- |
| Không có dữ liệu mẫu cho danh sách chờ; `resetData()` chỉ thêm bảng mới vào `truncate` | `spec.md:759`; R-12 |
| Test dùng dữ liệu mẫu hiện có: nhân viên Mai (người dùng 2), bệnh nhân An (người dùng 1, bệnh nhân 1), Tim mạch (1), Da liễu (2), bác sĩ Tuấn (4, Tim mạch), bác sĩ Mai (2, Da liễu) | `seed.js:22-65`; `quickstart.md:53-66` |
| `doctorId` vắng mặt và `doctorId: null` cùng nghĩa "không chỉ định bác sĩ" | `contracts/waiting-list.md:53` |
| Trùng lặp được xét theo cặp bệnh nhân, chuyên khoa, không phụ thuộc bác sĩ chỉ định | AC-1.4 ("có hoặc không chỉ định bác sĩ") |
| `priority` phải khớp đúng một trong ba chuỗi; giá trị khác (kể cả khác hoa thường) là không hợp lệ | AC-1.5 ("không bị đổi âm thầm") |

### 9.2 Cần xác nhận

Câu hỏi và phương án giữ nguyên như lúc lập Development Context; cột cuối ghi quyết định Human được bổ sung sau
Bước 1 (mục 9.3).

| Mã | Câu hỏi | Vì sao quan trọng | Phương án (AI đề xuất, chưa chốt) | Nguồn | Quyết định Human (sau Bước 1) |
| --- | --- | --- | --- | --- | --- |
| Q1 | **Cần xác nhận**: đặt hàm kiểm tra bệnh nhân, chuyên khoa, bác sĩ tồn tại ở đâu; tên hàm của `waitingListService` | Nguyên tắc III (không nhảy tầng); `doctorRepository` chưa có hàm tìm theo mã; `plan.md` chưa liệt kê sửa `doctorRepository` | (a) cả ba truy vấn trong `waitingListRepository`; (b) bệnh nhân trong `waitingListRepository`, chuyên khoa và bác sĩ là hàm mới trong `doctorRepository` (Extend, giữ chữ ký hàm cũ) | `ComponentDesign.md:48`; `RequirementTraceability.md:106, 190`; `design-context/README.md:136` | **D3-07** (Đã xác nhận): chấp nhận phương án (b) như đã hiện thực: bệnh nhân qua `waitingListRepository.findPatientById`; chuyên khoa và bác sĩ qua hàm mới `doctorRepository.findSpecializationById`, `findDoctorById`; tên hàm service `addEntry`, `listEntries` |
| Q2 | **Cần xác nhận**: xử lý `patientId`, `specializationId`, `doctorId` không phải số nguyên dương (ví dụ `"abc"`, `"1abc"`, `1.5`, `0`, `-1`) | Hợp đồng chỉ ghi "số nguyên", không có thông báo; `toInt` lỏng; AC-1.5 cấm đổi âm thầm (ví dụ `doctorId` sai bị hiểu là không chỉ định bác sĩ) | (a) coi như không tồn tại, trả 404 tương ứng, theo quy tắc mã trên đường dẫn (`contracts/README.md:37-38`); (b) 400 với thông báo mới, phải bổ sung `contracts/` trước (Nguyên tắc VII) | AC-1.5, AC-1.6; HT-GAP-11 | **D3-08** (Đã xác nhận): phương án (a): mã trong body không phải số nguyên dương viết đầy đủ trả 404 với cùng thông báo "Không tìm thấy ..." như khi không tồn tại, không đổi hợp đồng; `doctorId` rỗng hoặc `null` là không chỉ định bác sĩ |
| Q3 | **Cần xác nhận**: `specializationId` của API-02 không hợp lệ | Hợp đồng không có lỗi cho trường hợp này | (a) bỏ qua bộ lọc như `doctors.routes.js:23`; (b) 400, cần bổ sung hợp đồng | `contracts/waiting-list.md:74-84` | **D3-09** (Đã xác nhận): không theo (a) hay (b): `specializationId` không hợp lệ hoặc không tồn tại trả 200 với `[]` (không mục nào khớp); không đổi hợp đồng; ghi chú cho QA |
| Q4 | **Cần xác nhận**: test cho 400 `Trạng thái mục chờ không hợp lệ` của API-02 trỏ về đâu khi chưa có AC (MA-04) | Nguyên tắc VIII yêu cầu test trỏ về AC | (a) bổ sung AC vào `spec.md` trước khi viết test; (b) ghi test trỏ về hợp đồng API-02 và để MA-04 mở | `RequirementTraceability.md:151`; `design-context/README.md:138` | **D3-10** (Đã xác nhận): phương án (b): test trỏ về bảng lỗi API-02 của `contracts/waiting-list.md` (chưa có AC); đề xuất AC mới để ở backlog (MA-04) |
| Q5 | **Cần xác nhận**: cách chạy file API test mới cùng `tests/api.test.js` trên Node 20.9 | Rủi ro R2; quyết định trước khi viết API test, áp dụng cho mọi task sau (hướng dẫn bước 19) | (a) đổi script `test` để chạy tuần tự từng file (không thêm dependency, không sửa `tests/api.test.js`); (b) mỗi file một CSDL riêng qua `DATABASE_URL` riêng trong cùng container | IS-11; `design-context/README.md:139`; `package.json:11` | **D3-11** (Đã xác nhận): phương án (a): `tests/run-serial.js` (`run()` của `node:test`, concurrency 1) thay cho chạy song song từng file; nguyên nhân gốc là `migrateAndSeed` chạy đồng thời trên một CSDL (bế tắc 40P01) |
| Q6 | **Cần xác nhận**: cập nhật mục Testing của `plan.md` (`:49-50`, "không mock") để ghi nhận unit test có repository giả lập theo D3-05 | Nguyên tắc VII: tài liệu trước, code sau | Sửa `plan.md` trước Bước 2 | D3-05; `plan.md:49-50` | **D3-12** (Đã xác nhận): sửa dòng Testing của `plan.md`: unit test logic service với repository giả lập được phép (D3-05), test tích hợp với CSDL thật vẫn bắt buộc (Nguyên tắc VII, tài liệu trước) |
| Q7 | **Cần xác nhận**: giữ bộ lọc `status = fulfilled, removed` của API-02 trong CT-01 (UC-01) | Không AC nào yêu cầu; Human ghi "xem lại khi lập task" | Giữ theo hợp đồng API-02 hiện có | `RequirementTraceability.md:173, 218`; `contracts/waiting-list.md:76-79` | **D3-13** (Đã xác nhận): giữ bộ lọc `status` `active`, `fulfilled`, `removed` của API-02 như hợp đồng |
| Q8 | **Cần xác nhận**: thứ tự kiểm tra khi một yêu cầu có nhiều lỗi (ví dụ thiếu `patientId` và `priority` sai) | Quyết định thông báo trả về, ảnh hưởng kỳ vọng của test AC-1.5, AC-1.6 | Thiếu trường (theo thứ tự `patientId`, `specializationId`, `priority`), rồi giá trị `priority`, rồi tồn tại (bệnh nhân, chuyên khoa, bác sĩ), cuối cùng bác sĩ thuộc chuyên khoa | Hợp đồng không quy định (`contracts/waiting-list.md:61-68`) | **D3-14** (Đã xác nhận): giữ thứ tự như đề xuất và như mã: thiếu trường -> giá trị `priority` -> tồn tại bệnh nhân, chuyên khoa, bác sĩ -> bác sĩ thuộc chuyên khoa |

Không tìm thấy trong đầu vào: gói đặc tả của giảng viên `spec/waitlist-feature.md` không có trong tài liệu được cấp
(D3-02); mọi mã dùng trong tài liệu này lấy từ gói WB-2.

### 9.3 Quyết định Human sau Bước 1

Các quyết định dưới đây do AI đề xuất và nhóm xác nhận sau Bước 1 đến Bước 3; chúng trả lời Q1 đến Q8 ở mục 9.2
và các sai lệch DV-xx của `coding-log.md`.

- **D3-07** (Q1): kiểm tra tồn tại như đã hiện thực: bệnh nhân qua `waitingListRepository.findPatientById`, chuyên khoa và bác sĩ qua hàm mới `doctorRepository.findSpecializationById`, `findDoctorById`; tên hàm service `addEntry`, `listEntries`.
- **D3-08** (Q2, A-03, A-04): mã trong body không phải số nguyên dương viết đầy đủ trả 404 với cùng thông báo "Không tìm thấy ..." như khi không tồn tại (không đổi hợp đồng); `doctorId` rỗng hoặc `null` là không chỉ định bác sĩ.
- **D3-09** (Q3, DV-06): `specializationId` không hợp lệ hoặc không tồn tại ở API-02 trả 200 với `[]`; không đổi hợp đồng; ghi chú cho QA.
- **D3-10** (Q4): test của 400 `Trạng thái mục chờ không hợp lệ` trỏ về bảng lỗi API-02 của `contracts/waiting-list.md` (chưa có AC); đề xuất AC mới để ở backlog (MA-04).
- **D3-11** (Q5, DV-02): `tests/run-serial.js` (`run()` của `node:test`, concurrency 1) thay cho chạy song song các file; nguyên nhân gốc là `migrateAndSeed` đồng thời trên một CSDL (bế tắc 40P01).
- **D3-12** (Q6, DV-03): sửa dòng Testing của `plan.md`: unit test với repository giả lập được phép cho logic service (D3-05), test tích hợp với CSDL thật vẫn bắt buộc (Nguyên tắc VII, tài liệu trước).
- **D3-13** (Q7): giữ bộ lọc `status` `active`, `fulfilled`, `removed` của API-02 như hợp đồng.
- **D3-14** (Q8, A-06): thứ tự kiểm tra như đã hiện thực: thiếu trường -> giá trị `priority` -> tồn tại bệnh nhân, chuyên khoa, bác sĩ -> bác sĩ thuộc chuyên khoa.
- **D3-15** (DV-05): chống trùng chỉ dựa vào chỉ mục duy nhất từng phần và `23505` -> 409, không đọc trước để kiểm tra (không thể khóa một dòng chưa tồn tại; ADR-004).
- **D3-16** (DV-01): mở rộng `doctorRepository.js` và `validate.js` được chấp nhận là tái sử dụng module hiện có.
- **D3-17**: body JSON sai cú pháp trả 400 tiếng Anh của `express.json()` (hành vi có sẵn, khoảng trống FR-025) nằm ngoài phạm vi CT-01; ghi là vấn đề đã biết cho QA, đưa vào backlog.

---

## 10. Human checkpoint

| Câu hỏi Human Review (workbook) | Kết luận | Quyết định và căn cứ |
| --- | --- | --- |
| Task Context có bám đúng coding task đã lựa chọn không? | Đạt | Chỉ trình bày CT-01 (US-01, API-01, API-02, ENT-01) theo D3-01; ranh giới ở mục 0 theo D3-03, D3-04, D3-06 |
| Có thông tin nào không liên quan hoặc làm context trở nên quá rộng không? | Đạt | Offer Engine, ENT-02, API-03, giao diện chỉ được nhắc ở mức ranh giới; không tóm tắt US-02 đến US-06 |
| User Story, Acceptance Criteria và Business Rules liên quan đã được xác định đầy đủ chưa? | Đạt | US-01; AC-1.1 đến AC-1.7 (phần gỡ của AC-1.7 sang CT-07 theo D3-04); FR-001 đến FR-004, FR-025, FR-030; BR-02, BR-14, BR-03 (c), BR-04, ràng buộc BR-01, BR-13 (D3-06) |
| AI có xác định đúng module, UI component, service và API liên quan không? | Đạt | CMP-04, CMP-06, CMP-08, `safeError`, `server.js`, `migrate.js`, `seed.js`; giao diện ngoài phạm vi (D3-04) |
| Các thành phần hiện có có được ưu tiên tái sử dụng hợp lý không? | Đạt, có điều kiện | Reuse `demoAuth`, `requireRole`, `httpError`, `required`, `query`; mẫu route, truy vấn, chỉ mục, test đồng thời. Cách dùng `toInt` và vị trí hàm kiểm tra tồn tại chờ Q1, Q2 |
| Data entity, DTO và trạng thái dữ liệu có nhất quán với Business Rules và API Contract không? | Đạt | ENT-01 và Mục chờ khớp `data-model.md`, `contracts/waiting-list.md`; `pendingOffer` là `null` theo D3-03; chỉ trạng thái `active` được tạo |
| AI có đề xuất thay đổi nào vượt ngoài phạm vi coding task không? | Không | Không sửa 16 endpoint, bộ xử lý lỗi chung, `tests/api.test.js`, `public/`; không gọi Engine (D3-06). Thay đổi script `test` (Q5) và `plan.md` (Q6) chỉ được nêu thành câu hỏi |
| Coding conventions và technical constraints có phù hợp với source code hiện tại không? | Đạt | Đối chiếu từng nguyên tắc I đến VIII, ADR-004, ADR-005, ADR-006, `.eslintrc.json` với file và số dòng ở mục 6, 7 |
| Dependencies và technical risks quan trọng đã được nhận diện chưa? | Đạt | R1 đến R13; trọng tâm là R1 (thêm đồng thời, AC-1.4) và R2 (test song song trên một CSDL); kiểm thử theo D3-05 |
| Có assumption nào do AI tự tạo ra mà chưa được Human xác nhận không? | Có, đã tách riêng | Giả định ở 9.1 đều có nguồn; mọi phương án AI đề xuất chưa có nguồn nằm ở Q1 đến Q8, chưa được dùng như luật |
| Các thông tin còn thiếu hoặc câu hỏi mở đã được đánh dấu rõ chưa? | Đạt | Q1 đến Q8 ghi **Cần xác nhận**, kèm nguồn và phương án |
| Task Context đã đủ và đúng để chuyển sang xây dựng Implementation Blueprint chưa? | Đủ có điều kiện | Chuyển sang Bước 2 khi Human trả lời Q1 đến Q8; Q2, Q4 có thể đòi sửa `spec.md` hoặc `contracts/` trước (Nguyên tắc VII), Q5 phải chốt trước khi viết API test. Phạm vi CT-01 giữ theo D3-01, D3-03, D3-04, D3-05, D3-06 |
