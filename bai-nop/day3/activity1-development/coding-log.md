# Coding Log - CT-01 "Thêm và xem danh sách chờ"

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 1 - Bước 2: AI-Assisted Coding |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Đầu vào | Coding task CT-01 (D3-01, `task-plan.md` mục 1.2); `development-context.md` (đối chiếu sau, xem Quy ước); gói đặc tả WB-2 (D3-02): `specs/001-waiting-list/spec.md` (US-01, AC-1.1 đến AC-1.7, FR-001 đến FR-004, BR-02, BR-04, BR-14), `data-model.md` mục 2 (ENT-01), `contracts/README.md`, `contracts/waiting-list.md` (API-01, API-02), `plan.md`, `research.md` (R-09, R-10); `.specify/memory/constitution.md`; mã nguồn hiện có (`server.js`, `src/`, `tests/api.test.js`, `doc/adr/005-migration-strategy.md`); quyết định Day 3 D3-01 đến D3-06 |
| Đầu ra | Source Code của CT-01 (migration ENT-01, repository, service, route, tiện ích, test) và file này |
| Bước kế tiếp | `unit-test-report.md` (Bước 3: AI-Assisted Unit Testing) |

**Quy ước**

- Mục 1 đến 8 là **AI đề xuất** (AI-Assisted Developer sinh mã và ghi log); mục 9 là **Human checkpoint**.
  Điểm chưa có căn cứ trong tài liệu đầu vào được ghi **Cần xác nhận**.
- Mã theo gói đặc tả WB-2 (D3-02): `US-xx`, `AC-x.y`, `BR-xx`, `FR-xxx`, `API-xx`, `ENT-xx`, `CMP-xx`,
  `D-xx`. Mã mới của tài liệu này: `A-xx` (giả định), `DV-xx` (sai lệch so với tài liệu), `HC2-xx` (Human checkpoint).
- **Development Context**: lúc bắt đầu sinh mã, `development-context.md` (Bước 1) chưa có trong thư mục
  `bai-nop/day3/activity1-development/`; mã được sinh trực tiếp từ gói đặc tả và `task-plan.md` (CT-01). File này
  xuất hiện trong lúc viết log và đã được đối chiếu sau: các câu hỏi Q1 đến Q8 của nó (`development-context.md`
  mục 9.2, đều **Cần xác nhận** lúc sinh mã, nay **Đã xác nhận** theo D3-07 đến D3-14) được ánh xạ sang lựa chọn hiện thực ở mục 5.1; hai điểm khác hướng dự kiến của nó
  ghi ở DV-05, DV-06. Không có điểm nào của `development-context.md` mâu thuẫn với `spec.md`.
- **Activity artifact và Implementation**: chỉ CT-01 được hiện thực trong workshop (D3-01). CT-02 đến CT-10 là
  backlog cho phần hiện thực của dự án (Spec-Kit `/speckit-tasks`, `/speckit-implement`), không làm ở đây.

**Prompt đã dùng** (prompt gợi ý của workbook, điền đầu vào cụ thể)

```text
Bạn là một Senior Full-Stack Software Engineer đang hiện thực hóa một coding task của chức năng
Dynamic Appointment Rescheduling & Waiting List Management trên hệ thống MedBook.
Dựa trên:
- Development Context (CT-01: US-01, AC-1.1..AC-1.7, FR-001..FR-004, BR-02, BR-04, BR-14; ENT-01;
  API-01, API-02; D3-03, D3-04, D3-06)
- Existing Source Code (server.js, src/routes, src/services/appointmentService.js, src/repositories,
  src/middleware, src/utils/validate.js, src/errors.js, src/db, tests/api.test.js)
- Coding Standards (.specify/memory/constitution.md, ADR-005)
Hãy hiện thực coding task đã lựa chọn.
Trước khi sinh mã nguồn, hãy tóm tắt ngắn gọn:
- Những thành phần sẽ được thay đổi hoặc tái sử dụng.
- Những Business Rules sẽ được hiện thực.
- Những giả định hoặc thông tin cần Human xác nhận (nếu có).
Sau đó:
- Sinh mã nguồn cho coding task.
- Tóm tắt các thay đổi đã thực hiện.
- Liệt kê những nội dung chưa được hiện thực (nếu có).
Không mở rộng phạm vi ngoài Development Context.
```

---

## 1. Tóm tắt trước khi sinh mã (AI đề xuất)

### 1.1 Thành phần thay đổi hoặc tái sử dụng

| Thành phần | Loại | Lý do | Nguồn |
| --- | --- | --- | --- |
| `src/db/migrate.js` (HT-CMP-03) | Extend | Thêm ENT-01 bằng `create ... if not exists`, chạy lại nhiều lần không lỗi | `data-model.md:20-50`; ADR-005 |
| `src/db/seed.js` `resetData()` (HT-CMP-04) | Extend | Thêm `waiting_list_entries` vào lệnh `truncate`; không seed dữ liệu cho bảng mới | `data-model.md:20-22`; `spec.md:759` |
| `src/repositories/waitingListRepository.js` (CMP-04) | New | SQL tham số hóa: thêm, đọc chi tiết, liệt kê theo thứ tự BR-04, kiểm tra bệnh nhân tồn tại | `plan.md:151`; `ComponentDesign.md:48` |
| `src/repositories/doctorRepository.js` (HT-CMP-16) | Extend nhỏ | Hai hàm đọc mới `findSpecializationById`, `findDoctorById`; hàm cũ giữ nguyên chữ ký | `ComponentDesign.md:81` (Cần xác nhận, A-02; **Đã xác nhận** theo D3-07, D3-16) |
| `src/services/waitingListService.js` (CMP-06) | New, phần thêm và liệt kê | Luật BR-02, BR-14, kiểm tra đầu vào FR-003, đổi lỗi chỉ mục duy nhất thành 409 | `plan.md:153` |
| `src/routes/waitingList.routes.js` (CMP-08) | New, API-01 và API-02 | Nhận và trả HTTP, `demoAuth`, `requireRole("staff")` | `plan.md:155`; `contracts/waiting-list.md:45-86` |
| `src/utils/safeError.js` | New | Lỗi không lường trước thành 500 `Lỗi máy chủ` cho route mới, bộ xử lý lỗi chung không sửa | `research.md` R-09; `plan.md:128` |
| `src/utils/validate.js` | Extend | `isBlank`, `toPositiveInt` (số nguyên dương viết đầy đủ, tránh HT-GAP-11); `toInt`, `required` giữ hành vi | `contracts/README.md:37-38` |
| `server.js` (HT-CMP-01) | Extend | Gắn router mới trước handler 404 của `/api` | `plan.md:110` |
| `src/middleware/demoAuth.js`, `requireRole.js`, `src/errors.js` (`httpError`), `src/db/pool.js` (`query`) | Reuse | Xác thực demo, chặn vai trò 403 `Không đủ quyền`, lỗi nghiệp vụ, truy vấn | `contracts/README.md:34-35` |
| `tests/api.test.js` (14 test) | Reuse, không sửa | Hồi quy, Nguyên tắc I | `plan.md:136` |
| `package.json` script `test`, `tests/run-serial.js` | Extend, New | Chạy các file test tuần tự, xử lý nguyên nhân gốc của bế tắc khi chạy song song (mục 6, DV-02) | `research.md` R-10; IS-11 |

### 1.2 Business Rules sẽ hiện thực

| Mã | Phần hiện thực trong CT-01 | Nguồn quyết định |
| --- | --- | --- |
| BR-02 | Chỉ nhân viên thêm; ba mức `urgent`, `high`, `normal`; tối đa một mục `active` mỗi bệnh nhân mỗi chuyên khoa, kể cả khi thêm đồng thời | D-02, D-19, D-20 |
| BR-03 (c) | Chỉ ở bước thêm: bác sĩ chỉ định phải thuộc chuyên khoa đã chọn (AC-1.2, AC-1.6). Phần lọc ứng viên thuộc CT-02 | D-04 |
| BR-04 | Ghi nhận thời điểm vào (`created_at` do máy chủ đặt); thứ tự hiển thị API-02 theo hạng ưu tiên, `createdAt`, `id`. Phần chọn ứng viên thuộc CT-02 | D-03 |
| BR-14 | Danh sách chờ chỉ dành cho nhân viên (thêm và xem) | D-22 |
| BR-01, BR-13 | Không vi phạm: thêm mục chờ không gọi Offer Engine | D-05; D3-06 |

### 1.3 Giả định và thông tin cần Human xác nhận

Liệt kê đầy đủ ở mục 5 (A-01 đến A-09). Hai điểm đã được tài liệu thiết kế đánh dấu sẵn **Cần xác nhận**
(`ComponentDesign.md:216`): vị trí truy vấn kiểm tra bệnh nhân tồn tại (A-01) và hàm tìm bác sĩ theo mã (A-02). Cả hai **Đã xác nhận** theo D3-07.

## 2. Coding task đã thực hiện

**CT-01 - Thêm và xem danh sách chờ** (D3-01; US-01; API-01 `POST /api/waiting-list`, API-02
`GET /api/waiting-list`; migration ENT-01).

- Nhân viên thêm một bệnh nhân vào danh sách chờ của một chuyên khoa, bác sĩ chỉ định tùy chọn, mức ưu tiên do nhân
  viên gán; phản hồi `201 { "data": <Mục chờ> }` với `status = "active"`, `pendingOffer = null`, `createdAt` ISO
  8601 UTC.
- Mọi nhánh lỗi của API-01 theo đúng thông báo tiếng Việt của hợp đồng (`contracts/waiting-list.md:59-68`).
- Trùng mục `active` cùng chuyên khoa được chặn bởi chỉ mục duy nhất từng phần `one_active_entry_per_patient_specialty`;
  service không đọc trước để kiểm tra, mà đổi lỗi `23505` của đúng chỉ mục này thành 409, nên hai yêu cầu đồng
  thời cho đúng một thành công (AC-1.4, Nguyên tắc V).
- Nhân viên xem danh sách chờ, mặc định `active`, lọc `status`, `specializationId`; 400 khi `status` sai; sắp theo
  tên chuyên khoa, rồi hạng ưu tiên, `createdAt`, `id` (`contracts/waiting-list.md:81-82`).
- Ranh giới giữ đúng: `pendingOffer` luôn `null` (D3-03); không API-03, không UI (D3-04); không gọi Engine (D3-06).

## 3. File đã tạo hoặc thay đổi

| File | Loại | Dòng | Nội dung |
| --- | --- | --- | --- |
| `src/db/migrate.js` | Sửa | 57-77 | Bảng `waiting_list_entries` (58-68) với CHECK `priority`, `status`, CHECK `closed_at` tên `waiting_list_entries_closed_at_check` (67); chỉ mục duy nhất từng phần `one_active_entry_per_patient_specialty` (71-73); chỉ mục `waiting_list_entries_active_spec_idx` (75-77) |
| `src/db/seed.js` | Sửa | 6 | Thêm `waiting_list_entries` vào `truncate` của `resetData()` |
| `src/utils/validate.js` | Sửa | 3-5, 12-14, 17, 23-30, 32 | Hằng `POSTGRES_INT_MAX`, `POSITIVE_INT_PATTERN`; `isBlank` (12-14); `required` dùng `isBlank`, hành vi không đổi (17); `toPositiveInt` (23-30) |
| `src/repositories/doctorRepository.js` | Sửa | 34-47 | `findSpecializationById` (34-37), `findDoctorById` (39-45); export (47) |
| `src/repositories/waitingListRepository.js` | Mới | 1-68 | `PRIORITY_RANK` (4), `entrySelect` (7-29), `findPatientById` (31-34), `findDetailedById` (36-39), `list` (41-49), `create` (52-60) |
| `src/services/waitingListService.js` | Mới | 1-111 | Hằng (6-11), `assertStaff` (15-19), `validateNewEntry` (23-38), `findExisting` (40-44), `assertReferencesExist` (47-59), `isActiveEntryConflict` (61-63), `addEntry` (66-85), `normalizeListStatus` (87-93), `listEntries` (96-109) |
| `src/utils/safeError.js` | Mới | 1-15 | `toSafeError` (8-13) |
| `src/routes/waitingList.routes.js` | Mới | 1-40 | API-01 (10-23), API-02 (26-38) |
| `server.js` | Sửa | 9, 30 | `require` và `app.use("/api", waitingListRoutes)` trước handler 404 |
| `tests/waitlist.unit.test.js` | Mới | 1-310 | 18 unit test service và `safeError`, repository mock (Bước 3) |
| `tests/waitlist.test.js` | Mới | 1-321 | 14 test API với CSDL thật theo AC (Bước 3) |
| `tests/run-serial.js` | Mới | 1-29 | Chạy `tests/*.test.js` tuần tự bằng `run({ concurrency: 1 })` của `node:test` |
| `package.json` | Sửa | 11 | `"test": "node tests/run-serial.js"` (trước: `node --test tests/*.test.js`) |

Không file nào khác bị sửa. `tests/api.test.js`, `src/errors.js`, middleware, các route và service hiện có giữ nguyên.
Không thêm dependency (Nguyên tắc II).

## 4. Business Rules và Acceptance Criteria đã hiện thực

| Mã | Vị trí hiện thực (file:dòng) | Lớp phòng thủ CSDL | Kiểm thử (Bước 3) |
| --- | --- | --- | --- |
| AC-1.1 | `waitingListService.js:66-85`, `waitingListRepository.js:56-64`, `:7-29`; route `waitingList.routes.js:10-23` | CHECK `priority`, `status` (`migrate.js:63-64`) | `waitlist.test.js:87`; `waitlist.unit.test.js:168`, `:251` |
| AC-1.2 | `waitingListService.js:47-59` (bác sĩ tồn tại, cùng chuyên khoa) | Khóa ngoại `doctor_id` (`migrate.js:62`) | `waitlist.test.js:115`; `waitlist.unit.test.js:184` |
| AC-1.3 | Chỉ mục theo cặp `(patient_id, specialization_id)` (`migrate.js:71-73`) | Như bên trái | `waitlist.test.js:130` |
| AC-1.4 | `waitingListService.js:61-63`, `:78-84` (23505 của `one_active_entry_per_patient_specialty` -> 409) | `migrate.js:71-73` | `waitlist.test.js:144`, `:165` (đồng thời); `waitlist.unit.test.js:202`, `:218` |
| AC-1.5 | `waitingListService.js:23-38`; `validate.js:12-21` | CHECK `priority` | `waitlist.test.js:180`, `:196`; `waitlist.unit.test.js:71`, `:89` |
| AC-1.6 | `waitingListService.js:40-59`; `validate.js:23-30`; `doctorRepository.js:34-45`; `waitingListRepository.js:35-38` | Khóa ngoại 3 cột (`migrate.js:60-62`) | `waitlist.test.js:206`, `:231`; `waitlist.unit.test.js:101` đến `:146` |
| AC-1.7 (thêm, xem) | `waitingList.routes.js:10`, `:26` (`requireRole("staff")`); `waitingListService.js:15-19` | - | `waitlist.test.js:244`; `waitlist.unit.test.js:59`, `:241` |
| BR-02 | Như AC-1.1 đến AC-1.6 | `one_active_entry_per_patient_specialty` | Như trên |
| BR-03 (c), bước thêm | `waitingListService.js:55-58` | - | `waitlist.test.js:231`; `waitlist.unit.test.js:131` |
| BR-04, phần CT-01 | `created_at default now()` (`migrate.js:65`); `PRIORITY_RANK` và `order by` (`waitingListRepository.js:4`, `:27`) | `waiting_list_entries_active_spec_idx` (`migrate.js:75-77`) | `waitlist.test.js:265` |
| BR-14, FR-004 | `waitingListService.js:15-19`; `requireRole("staff")` | - | `waitlist.test.js:244`; `waitlist.unit.test.js:59`, `:241` |
| FR-022, API-02 | `waitingListService.js:87-109`; `waitingListRepository.js:45-53` | - | `waitlist.test.js:289`; `waitlist.unit.test.js:251`, `:261`, `:281` |
| FR-025 | `safeError.js:8-13`; route `:21`, `:36` | - | `waitlist.unit.test.js:218`, `:294`, `:300`; `waitlist.test.js:206` (không lộ chi tiết kỹ thuật) |
| D3-06, BR-01, BR-13 | `addEntry` chỉ ghi một dòng, không import Engine (`waitingListService.js:1-4`, `:65-85`) | - | `waitlist.test.js:310` |
| D3-03 | `null as "pendingOffer"` (`waitingListRepository.js:10`, `:21`) | - | `waitlist.test.js:87` |

## 5. Giả định

| Mã | Giả định | Căn cứ | Trạng thái |
| --- | --- | --- | --- |
| A-01 | Truy vấn kiểm tra bệnh nhân tồn tại đặt ở `waitingListRepository.findPatientById` vì chưa có repository cho `patients` | `ComponentDesign.md:48` | **Đã xác nhận** (D3-07) |
| A-02 | Thêm `findSpecializationById`, `findDoctorById` vào `doctorRepository` (Extend nhỏ, không đổi hàm cũ) | `ComponentDesign.md:81` | **Đã xác nhận** (D3-07, D3-16) |
| A-03 | Mã trong body (`patientId`, `specializationId`, `doctorId`) không phải số nguyên dương viết đầy đủ (ví dụ `"12abc"`, `1.5`, `0`, `-1`) được xử lý như không tìm thấy (404), mở rộng quy ước cho `:id` của hợp đồng sang body; chuỗi chữ số như `"1"` được chấp nhận | `contracts/README.md:37-38`; AC-1.6 | **Đã xác nhận** (D3-08) |
| A-04 | `doctorId` không gửi, `null` hoặc `""` là không chỉ định bác sĩ; `doctorId` sai định dạng không bị đổi âm thầm thành không chỉ định mà trả 404 `Không tìm thấy bác sĩ` | `contracts/waiting-list.md:53`; AC-1.5 (không đổi âm thầm) | **Đã xác nhận** (D3-08) |
| A-05 | API-02: `specializationId` không hợp lệ trả danh sách rỗng (hợp đồng không có thông báo lỗi cho trường hợp này; không mở rộng âm thầm thành mọi chuyên khoa); `?status=` rỗng dùng mặc định `active` | `contracts/waiting-list.md:74-84` | **Đã xác nhận** (D3-09) cho phần `specializationId`; phần `?status=` rỗng không được D3-09 nêu riêng |
| A-06 | Thứ tự kiểm tra khi nhiều lỗi cùng lúc: 401/403 -> thiếu `patientId`, `specializationId`, `priority` -> mức ưu tiên -> bệnh nhân -> chuyên khoa -> bác sĩ -> bác sĩ thuộc chuyên khoa -> 409. Hợp đồng không quy định thứ tự | `contracts/waiting-list.md:59-68` | **Đã xác nhận** (D3-14) |
| A-07 | Kiểm tra vai trò nhân viên ở cả route (`requireRole`) và service (`assertStaff`), cùng thông báo 403 `Không đủ quyền` | `plan.md:181` (BR-14: CMP-06 và `requireRole`) | Theo tài liệu |
| A-08 | `createdAt` lấy từ `timestamptz` của PostgreSQL, trả ra ISO 8601 UTC có mili giây | `contracts/README.md:45-47`; `contracts/waiting-list.md:24` | Theo tài liệu |
| A-09 | Lỗi 500 của route mới được ghi log một lần bởi bộ xử lý lỗi chung (lỗi gốc nằm ở `cause` của lỗi an toàn) | `research.md` R-09 ("sau khi ghi log") | Theo tài liệu |

### 5.1 Đối chiếu với câu hỏi mở của `development-context.md` (mục 9.2)

| Câu hỏi | Lựa chọn trong mã | Khớp phương án của Development Context | Trạng thái |
| --- | --- | --- | --- |
| Q1 Vị trí hàm kiểm tra tồn tại | Bệnh nhân trong `waitingListRepository`, chuyên khoa và bác sĩ là hàm mới trong `doctorRepository`; tên hàm service `addEntry`, `listEntries` | Phương án (b) | **Đã xác nhận** (D3-07; A-01, A-02) |
| Q2 Mã trong body không phải số nguyên dương | Xử lý như không tìm thấy, 404 tương ứng | Phương án (a) | **Đã xác nhận** (D3-08; A-03) |
| Q3 `specializationId` của API-02 không hợp lệ | Trả `[]` | Không khớp (a) hay (b), xem DV-06 | **Đã xác nhận** (D3-09; A-05) |
| Q4 Test cho 400 `Trạng thái mục chờ không hợp lệ` | Test trỏ về hợp đồng API-02 (`waitlist.test.js:289`, `waitlist.unit.test.js:261`), MA-04 để mở | Phương án (b) | **Đã xác nhận** (D3-10) |
| Q5 Cách chạy test mới cùng `tests/api.test.js` | Chạy tuần tự từng file (`tests/run-serial.js`), không sửa `tests/api.test.js` | Phương án (a) | **Đã xác nhận** (D3-11; DV-02) |
| Q6 Cập nhật `plan.md:49-50` ("không mock") | Chưa sửa `plan.md`; ghi lệch ở DV-03 | Chưa thực hiện | **Đã xác nhận** (D3-12): sửa dòng Testing của `plan.md` (Nguyên tắc VII) |
| Q7 Giữ bộ lọc `fulfilled`, `removed` | Giữ theo hợp đồng; hiện luôn trả `[]` | Có | **Đã xác nhận** (D3-13) |
| Q8 Thứ tự kiểm tra nhiều lỗi | Thiếu trường (`patientId`, `specializationId`, `priority`), giá trị `priority`, tồn tại (bệnh nhân, chuyên khoa, bác sĩ), bác sĩ thuộc chuyên khoa | Có, đúng thứ tự đề xuất | **Đã xác nhận** (D3-14; A-06) |

## 6. Sai lệch so với tài liệu (deviations)

| Mã | Sai lệch | Lý do | Xử lý |
| --- | --- | --- | --- |
| DV-01 | `plan.md:107-138` không liệt kê `doctorRepository.js` và `validate.js` là file sửa | Cần hàm tìm theo mã (A-02) và hàm đọc mã số nguyên dương chặt (A-03); chỉ thêm hàm, hành vi cũ giữ nguyên, 14 test cũ vẫn xanh | Ghi nhận; **Đã xác nhận** (D3-16; HC2-02) |
| DV-02 | Đổi script `test` trong `package.json` và thêm `tests/run-serial.js` | Chạy `node --test tests/*.test.js` song song: 6/6 lần chạy thất bại, cả một file lỗi ở hook `before` với `deadlock detected` (40P01). Nguyên nhân gốc: hai tiến trình cùng gọi `migrateAndSeed({ reset: true })` trên một CSDL; giao dịch `migrate()` khóa `appointments` rồi `waiting_list_entries`, còn `TRUNCATE` của tiến trình kia khóa theo thứ tự ngược lại (log PostgreSQL, relation 16444 `appointments` và 17102 `waiting_list_entries`); kể cả khi không bế tắc, `beforeEach` của file này vẫn xóa dữ liệu của test đang chạy ở file kia (HT-GAP-14). Cờ `--test-concurrency=1` đề xuất ở IS-11 không có trên Node 20.9 | Runner dùng `run({ files, concurrency: 1 })` của `node:test` (có từ Node 18.9), mỗi lúc một file, reporter giống `node --test` (spec trên terminal, TAP khi pipe), mã thoát 1 khi có test hỏng. Không test nào bị xóa hay làm yếu; `tests/api.test.js` không sửa. Sau khi sửa: 5/5 lần chạy đạt 46/46. **Đã xác nhận** (D3-11) |
| DV-03 | `plan.md:49-50` mô tả kiểm thử "không mock" | D3-05 (Human, Day 3) yêu cầu thêm unit test service với repository giả lập | Theo D3-05; test API với CSDL thật vẫn đủ AC-1.1 đến AC-1.7. **Đã xác nhận** (D3-12): sửa dòng Testing của `plan.md` |
| DV-04 | `pendingOffer` luôn `null`, trong khi `contracts/waiting-list.md:25-40` mô tả đối tượng đề xuất | ENT-02 chưa tồn tại trong CT-01 nên chưa thể có đề xuất `pending` | Theo D3-03; hạn chế đã biết, phải báo cho QA; đủ trường ở CT-08. **Đã xác nhận** (D3-03) |
| DV-05 | `development-context.md` mục 7 ("Ba lớp bảo vệ trùng lặp") và R1 dự kiến service kiểm tra trùng trước khi chèn, chỉ mục là lưới an toàn | Thêm mục chờ là chèn dòng mới, không có dòng nào để khóa `for update` như ADR-004, nên kiểm tra trước không đóng được khe hở đồng thời; chỉ mục quyết định trong mọi trường hợp và trả cùng một thông báo 409, nên kiểm tra trước chỉ thêm một truy vấn và một nhánh mã trùng lặp; Nguyên tắc V tránh "đọc rồi mới ghi"; ADR-004 mục "Khi nào cần xem lại" khuyến nghị bắt `23505` để trả 409. Hành vi quan sát được giống hệt (I-04 tuần tự, I-05 đồng thời đều đạt) | Giữ một đường duy nhất: chèn, đổi `23505` của `one_active_entry_per_patient_specialty` thành 409 (`waitingListService.js:61-63`, `:78-84`). **Đã xác nhận** (D3-15) |
| DV-06 | Q3 của `development-context.md` nêu hai phương án cho `specializationId` không hợp lệ ở API-02: (a) bỏ qua bộ lọc như `doctors.routes.js:23`, (b) 400 kèm sửa hợp đồng | (a) mở rộng âm thầm kết quả lọc thành mọi chuyên khoa; (b) cần thông báo mới, phải sửa `contracts/` trước (Nguyên tắc VII). Phương án (c) "trả `[]`" không cần sửa hợp đồng, không mở rộng âm thầm và nhất quán với quy ước "mã không hợp lệ được xử lý như không tìm thấy" đã dùng cho Q2 (`contracts/README.md:37-38`) | Hiện thực (c) ở `waitingListService.js:102-104`. **Đã xác nhận** (D3-09, giữ (c)); đổi sang (a) chỉ cần sửa một nhánh và test U-16 |

Không phát hiện mâu thuẫn giữa `task-plan.md` (CT-01), `development-context.md` và gói đặc tả. Không sửa tài liệu
đặc tả trong bước này (Nguyên tắc VII): các điểm trên là lựa chọn hiện thực trong khoảng trống của tài liệu, chờ
Human xác nhận. Human đã xác nhận các điểm này bằng D3-07 đến D3-16 (mục 5, 5.1, 6).

## 7. Những nội dung còn lại cần thực hiện

**Trong US-01 nhưng ngoài CT-01**

| Nội dung | Thuộc task | Ghi chú |
| --- | --- | --- |
| Phần "gỡ một mục chờ" của AC-1.7 và API-03 | CT-07 | D3-04 |
| AC-1.2 vế "từ đó chỉ khung giờ của bác sĩ Tuấn được coi là phù hợp" (lọc ứng viên BR-03 c) | CT-02 | Dữ liệu `doctor_id` đã được ghi đúng ở CT-01 |
| `pendingOffer` có giá trị (AC-5.1) | CT-08 | D3-03 |
| Giao diện thêm và xem danh sách chờ | CT-09 | D3-04 |

**Backlog của dự án** (không làm trong workshop, D3-01): CT-02 Offer Engine và ENT-02; CT-03 hook sau commit ở hủy
lịch và mở lại slot; CT-04 chấp nhận và từ chối đề xuất; CT-05 sweeper; CT-06 danh sách đề xuất của bệnh nhân;
CT-07 gỡ mục chờ; CT-08 danh sách chờ kèm `pendingOffer`; CT-09 giao diện; CT-10 kiểm thử xuyên story.

**Hạn chế đã biết của CT-01, phải báo cho QA**

- `pendingOffer` của API-02 luôn `null` (D3-03; `development-context.md` R11).
- Thêm mục chờ không xét lại các slot đang trống; bệnh nhân vừa thêm chỉ được xét ở lần kích hoạt kế tiếp
  (D3-06, BR-01, BR-13; `development-context.md` R12).

**Hạn chế đã biết của hệ thống hiện có, không sửa trong CT-01**

- Body JSON sai cú pháp bị `express.json()` toàn cục chặn trước khi tới route mới và trả 400 bằng thông báo tiếng
  Anh (đã thử: `400 {"error":"Expected property name or '}' in JSON at position 1"}`), lệch FR-025. Sửa phải đổi
  middleware hoặc bộ xử lý lỗi chung của cả 16 endpoint (Nguyên tắc I, R-09). **Đã xác nhận** (D3-17): ngoài phạm vi CT-01, vấn đề đã biết cho QA, đưa vào backlog.
- `npm test` vẫn xóa dữ liệu của CSDL phát triển (HT-GAP-14), như trước CT-01.

## 8. Kết quả kiểm chứng nhanh

| Lệnh | Kết quả |
| --- | --- |
| `npm test` (trước CT-01) | 14 test, 14 pass, 0 fail |
| `node --test tests/*.test.js` (script cũ, sau khi có test mới) | 6/6 lần chạy: 28 test, 14 pass, 14 fail (`deadlock detected`, 40P01, `hookFailed`) |
| `npm test` (runner tuần tự) | 46 test (14 cũ, 14 API mới, 18 unit), 46 pass, 0 fail; 5/5 lần chạy ổn định |
| `npm run lint` | `eslint .` không báo lỗi, mã thoát 0 |

Chi tiết số liệu kiểm thử ở `unit-test-report.md`.

## 9. Human checkpoint

| Câu hỏi Human Review (workbook) | Kết luận đề xuất | Quyết định và căn cứ |
| --- | --- | --- |
| **HC2-01** Coding task đã được hiện thực đầy đủ chưa? | Đạt trong phạm vi CT-01 | API-01, API-02, ENT-01 hiện thực đủ theo `contracts/waiting-list.md:45-86` và `data-model.md:24-50`; AC-1.1 đến AC-1.7 có mã và test (mục 4). Phần còn lại của US-01 đã chuyển task theo D3-03, D3-04 (mục 7). **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC2-02** AI có tái sử dụng đúng các thành phần hiện có không? | Đạt, có ghi chú | Tái sử dụng `demoAuth`, `requireRole`, `httpError`, `required`, `query`, mẫu `xxxSelect(where)` và mẫu route `try/catch -> next` của code hiện có. Mở rộng nhỏ `doctorRepository`, `validate.js` (DV-01, A-02). Câu hỏi đã nêu: chấp nhận DV-01 hay chuyển hàm tìm bác sĩ, chuyên khoa vào `waitingListRepository`; **Đã xác nhận** (D3-16): chấp nhận DV-01 |
| **HC2-03** Business Rules và Acceptance Criteria đã được hiện thực đúng chưa? | Đạt | BR-02 có chỉ mục duy nhất từng phần làm lớp phòng thủ cuối và test đồng thời (Nguyên tắc V, VIII); BR-14 chặn ở route và service; BR-04 thứ tự hiển thị kiểm chứng bằng test; mọi thông báo lỗi trùng nguyên văn hợp đồng. 46/46 test đạt (mục 8) |
| **HC2-04** AI có đưa ra giả định hoặc thay đổi nào ngoài Development Context không? | Có, đã ghi | Giả định A-01 đến A-06 nằm trong khoảng trống của tài liệu và ứng với Q1 đến Q8 của `development-context.md` (mục 5.1); sai lệch DV-01 đến DV-06, trong đó DV-05 (không kiểm tra trùng trước khi chèn) và DV-06 (Q3 trả `[]`) khác hướng dự kiến của Development Context. Không thêm endpoint, không thêm dependency, không đổi hợp đồng 16 endpoint, không sửa `tests/api.test.js`. **Đã xác nhận**: Q1 đến Q8 theo D3-07 đến D3-14, DV-05 theo D3-15, DV-06 theo D3-09 |
| **HC2-05** Mã nguồn đã sẵn sàng để chuyển sang Unit Testing chưa? | Sẵn sàng | Lint sạch; 14 test cũ xanh; DV-02 bảo đảm test mới và cũ không can thiệp nhau. Chuyển sang Bước 3 (`unit-test-report.md`). **Đã xác nhận** (nhóm, 2026-12-09) |

## Cập nhật sau Bước 4 (Code Review)

Nội dung các mục trên phản ánh trạng thái mã nguồn khi kết thúc Bước 2 (46/46 test pass). Bước 4 đã thay đổi:

- `src/routes/waitingList.routes.js`: bộ xử lý lỗi cấp router tại dòng 40-45 đưa mọi lỗi (kể cả lỗi của `demoAuth`) qua `toSafeError`; hai route gọi `next(error)` tại dòng 21 và 36 (RV-01, FR-025).
- `src/services/waitingListService.js:102`: comment trích D3-09 thay cho "Cần xác nhận" (RV-05).
- `tests/waitlist.test.js`: thêm I-15 (dòng 333), I-16 (dòng 358), I-17 (dòng 382) (RV-01 đến RV-04).

Kết quả sau cập nhật: 49/49 test pass, lint sạch. Chi tiết và quyết định Human: `review-report.md`, `development-handoff.md`.

## Cập nhật sau xác nhận D3-22 (2026-12-09)

Nhóm xác nhận D3-21 đến D3-25 (`human-decisions.md` mục A); D3-22 chọn phương án (b), sắp xếp tên chuyên khoa theo
bảng chữ cái tiếng Việt. Thay đổi:

| Mục | Nội dung |
| --- | --- |
| Prompt | "Nên sửa để sắp xếp được theo tiếng việt nếu được" (quyết định của nhóm cho D3-22) |
| AI đề xuất | Dùng collation ICU `vi-x-icu` có sẵn trong PostgreSQL 16 thay vì thêm cột hoặc sắp xếp ở Node; chỉ đổi khóa sắp xếp đầu tiên của câu SELECT danh sách chờ, giữ nguyên các khóa BR-04 |
| Kiểm chứng trước khi sửa | `pg_collation` của container `medbook-db-1` có `vi-x-icu`, `vi-VN-x-icu`; collation mặc định của CSDL là `en_US.utf8` và xếp "Đa khoa" sau "Tim mạch" |
| Mã | `src/repositories/waitingListRepository.js:6-8` hằng `VIETNAMESE_COLLATION`; `:31` `order by sp.name collate "vi-x-icu", ...` |
| Test | `tests/waitlist.test.js:405` I-18, viết trước khi sửa mã: RED (`tests 50`, `pass 49`, `fail 1`), sau khi sửa GREEN (`pass 50`) |
| Phạm vi | Không đổi 16 endpoint, 14 test cũ, hợp đồng (chỉ làm rõ ví dụ thứ tự trong `contracts/waiting-list.md`), không thêm dependency |
| Human checkpoint | Nhóm đã quyết định phương án; kết quả kiểm thử ở `unit-test-report.md` mục "Cập nhật sau D3-22" |

Các tham chiếu `waitingListRepository.js:<dòng>` trong các mục trên đã được dời theo số dòng mới (cộng 4 từ dòng 5
trở đi). Kết quả sau cập nhật: 50/50 test pass, lint sạch.
