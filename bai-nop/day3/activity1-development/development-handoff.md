# Development Handoff - CT-01 "Thêm và xem danh sách chờ"

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 1 - Bước 5: Development Quality Gate |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Đầu vào | Task Plan (`task-plan.md`, CT-01, D3-01); Development Context (`development-context.md`); Source Code trên nhánh `feature/waitlist` (chưa commit) và Coding Log (`coding-log.md`); Unit Tests (`tests/waitlist.unit.test.js`, `tests/waitlist.test.js`, `tests/run-serial.js`) và Unit Test Report (`unit-test-report.md`); Code Review Report (`review-report.md`, RV-01 đến RV-10, RD-01 đến RD-10); API Specification (`api-specification.md`); quyết định D3-01 đến D3-17 |
| Đầu ra | File này: đánh giá Quality Gate trước khi bàn giao CT-01 sang Quality Assurance |
| Bước kế tiếp | Activity 2 - Bước 1: xây dựng QA Context từ Development Package (mục 10) |

**Quy ước**

- Mục 1 đến 8 là **AI đề xuất** (AI đóng vai Technical Lead tổng hợp bằng chứng). Mục 9 là **Human checkpoint** và
  mục "Quyết định cuối cùng của Human". Điểm chưa có căn cứ được ghi **Cần xác nhận**.
- Mã mới của tài liệu này: `QG-1` đến `QG-6` (tiêu chí Quality Gate), `KI-xx` (Known Issue cho QA), `HC5-xx` (Human
  checkpoint). Mã `U-xx`, `I-xx` lấy từ `unit-test-report.md` (I-15 đến I-17 từ `review-report.md`, I-18 từ D3-22); `RV-xx`, `RD-xx`,
  `RR-xx` lấy từ `review-report.md`.
- Số liệu kiểm thử trong file này là trạng thái cuối: sau code review (49 test) và sau D3-22 (50 test). `coding-log.md`
  mục 8 và `unit-test-report.md` mục 7 ghi số liệu trước review (46 test); các mục "Cập nhật sau Bước 4" và
  "Cập nhật sau D3-22" ở cuối hai file đã đồng bộ số liệu mới.

**Prompt đã dùng** (prompt gợi ý của workbook, điền đầu vào cụ thể)

```text
Bạn là Technical Lead của dự án MedBook.
Dựa trên:
- Task Plan (task-plan.md, CT-01)
- Development Context (development-context.md)
- Source Code và Coding Log (nhánh feature/waitlist; coding-log.md)
- Unit Tests và Unit Test Report (tests/waitlist.unit.test.js, tests/waitlist.test.js; unit-test-report.md)
- Code Review Report (review-report.md)
Hãy đánh giá mức độ sẵn sàng của coding task trước khi bàn giao sang Quality Assurance.
Đối với từng tiêu chí sau, hãy đánh giá Đạt / Chưa đạt và nêu bằng chứng:
1. Coding task được thực hiện đúng phạm vi.
2. Business Rules và Acceptance Criteria liên quan đã được hiện thực.
3. Unit Tests đã được thực thi và đạt yêu cầu.
4. Code Review đã hoàn thành.
5. Không còn Critical Issue chưa được xử lý.
6. Các hạn chế, giả định và rủi ro còn lại đã được ghi nhận.
Cuối cùng, hãy:
- Tóm tắt những gì đã được hoàn thành.
- Chỉ ra các rủi ro hoặc vấn đề còn tồn tại.
- Đề xuất một trong hai kết quả: PASS - Ready for QA hoặc FAIL - Not Ready for QA.
Nếu kết quả là FAIL, hãy chỉ ra những công việc cần hoàn thành trước khi bàn giao.
```

---

## 1. Coding task đã thực hiện

**CT-01 "Thêm và xem danh sách chờ"** (D3-01): US-01 (Must); API-01 `POST /api/waiting-list`, API-02
`GET /api/waiting-list`; migration ENT-01 `waiting_list_entries`.

**Tóm tắt những gì đã hoàn thành**

- Nhân viên thêm một bệnh nhân vào danh sách chờ của một chuyên khoa, có thể chỉ định bác sĩ thuộc chuyên khoa đó,
  với mức ưu tiên `urgent`, `high` hoặc `normal`; thời điểm vào danh sách do máy chủ ghi nhận (FR-001, BR-02, BR-04).
- Mỗi bệnh nhân có tối đa một mục `active` mỗi chuyên khoa, kể cả khi hai yêu cầu đồng thời; chỉ mục duy nhất từng
  phần là lớp phòng thủ cuối, lỗi `23505` của đúng chỉ mục đó được đổi thành 409 (FR-002, AC-1.4, D3-15).
- Dữ liệu sai bị từ chối với thông báo tiếng Việt nguyên văn hợp đồng, không đổi âm thầm giá trị (FR-003, AC-1.5,
  AC-1.6, D3-08, D3-14).
- Nhân viên xem danh sách chờ, mặc định mục `active`, lọc theo `status` và `specializationId`, sắp theo tên chuyên
  khoa rồi thứ tự BR-04 (FR-022, D3-09, D3-13).
- Chỉ nhân viên được thêm và xem, kiểm tra ở cả route và service (FR-004, BR-14, AC-1.7).
- Lỗi không lường trước của hai endpoint mới, kể cả lỗi trong `demoAuth`, trả 500 `Lỗi máy chủ`, không lộ thông báo
  PostgreSQL (FR-025; sửa sau code review RV-01).
- Thêm mục chờ không kích hoạt Offer Engine và không chạm slot, lịch hẹn (BR-01, BR-13, D3-06).
- Bộ test chạy tuần tự từng file để test mới và 14 test cũ không can thiệp nhau trên cùng một CSDL (D3-11).

## 2. Đánh giá Quality Gate

| Mã | Tiêu chí | Đánh giá | Bằng chứng |
| --- | --- | --- | --- |
| QG-1 | Coding task được thực hiện đúng phạm vi | **Đạt** | Chỉ thêm API-01, API-02 và ENT-01 (`waitingList.routes.js:10-23`, `:26-38`; `migrate.js:57-77`). Không có API-03, giao diện, Offer Engine hay ENT-02 (D3-03, D3-04, D3-06): `POST /api/waiting-list/1/remove` trả 404 `Không tìm thấy API`. Không sửa route, service, middleware hiện có; `tests/api.test.js` không sửa; không thêm dependency (`package.json` chỉ có `express`, `pg`). Thay đổi mã: 6 file sửa (`package.json`, `server.js`, `src/db/migrate.js`, `src/db/seed.js`, `src/repositories/doctorRepository.js`, `src/utils/validate.js`), 7 file mới (mục 3) |
| QG-2 | Business Rules và Acceptance Criteria liên quan đã được hiện thực | **Đạt** | AC-1.1 đến AC-1.7 (phần thuộc CT-01) có vị trí mã và test trỏ đúng mã AC (mục 4); BR-02, BR-03 c, BR-04, BR-14, BR-01, BR-13 có vị trí hiện thực. Phần của US-01 ngoài CT-01 đã chuyển task: AC-1.2 vế lọc ứng viên (CT-02), AC-1.7 phần gỡ mục chờ (CT-07), `pendingOffer` có giá trị (CT-08) |
| QG-3 | Unit Tests đã được thực thi và đạt yêu cầu | **Đạt** | `npm test` 3 lần liên tiếp: `tests 50`, `pass 50`, `fail 0`, mã thoát 0 (14 `tests/api.test.js`, 18 `tests/waitlist.test.js`, 18 `tests/waitlist.unit.test.js`); `npm run lint` mã thoát 0; độ phủ của unit test với `waitingListService.js` và `safeError.js`: 100% dòng, nhánh, hàm; 10/10 đột biến bị ít nhất một test bắt (`review-report.md` mục 3.4) |
| QG-4 | Code Review đã hoàn thành | **Đạt** | `review-report.md`: 10 issue (0 Critical, 1 Major, 9 Minor), mỗi issue có Human decision RD-01 đến RD-10; 5 issue đã sửa và chạy lại test (RV-01 đến RV-05); các issue còn lại có quyết định Tech debt, Defer hoặc Reject kèm lý do. Nhóm cần xác nhận RD-01 đến RD-10 (HC4-08) |
| QG-5 | Không còn Critical Issue chưa được xử lý | **Đạt** | Không có issue Critical. Issue Major duy nhất RV-01 (rò rỉ thông báo kỹ thuật khi `demoAuth` lỗi) đã sửa ở `waitingList.routes.js:40-45`, có test hồi quy I-15 (`tests/waitlist.test.js:333`) hỏng trước khi sửa, đạt sau khi sửa |
| QG-6 | Các hạn chế, giả định và rủi ro còn lại đã được ghi nhận | **Đạt** | Known Issues KI-01 đến KI-14 (mục 7); giả định A-01 đến A-09 (`coding-log.md` mục 5) đã được chốt bằng D3-07 đến D3-17; rủi ro RR-01 đến RR-10 (`review-report.md` mục 9). Ghi chú: số liệu của `coding-log.md` và `unit-test-report.md` chưa đồng bộ với code review (mục 10), không ảnh hưởng hành vi |

## 3. Các thành phần chính đã thay đổi

| File | Loại | Nội dung chính | Vị trí |
| --- | --- | --- | --- |
| `src/db/migrate.js` | Sửa | Bảng `waiting_list_entries` (CHECK `priority`, `status`, `closed_at`); chỉ mục duy nhất từng phần `one_active_entry_per_patient_specialty`; chỉ mục `waiting_list_entries_active_spec_idx` | `:57-77` |
| `src/db/seed.js` | Sửa | `truncate` thêm `waiting_list_entries` | `:6` |
| `src/utils/validate.js` | Sửa | `isBlank`, `toPositiveInt` (số nguyên dương viết đầy đủ, không vượt 2147483647); `required` giữ điều kiện cũ | `:3-5`, `:12-30` |
| `src/repositories/doctorRepository.js` | Sửa | `findSpecializationById`, `findDoctorById` (D3-07, D3-16) | `:34-47` |
| `src/repositories/waitingListRepository.js` | Mới | `entrySelect` (đối tượng Mục chờ, `pendingOffer` null, thứ tự BR-04), `findPatientById`, `findDetailedById`, `list`, `create` | `:1-68` |
| `src/services/waitingListService.js` | Mới | `assertStaff`, `validateNewEntry`, `assertReferencesExist`, `isActiveEntryConflict`, `addEntry`, `normalizeListStatus`, `listEntries` | `:1-111` |
| `src/routes/waitingList.routes.js` | Mới, sửa sau review | API-01, API-02; bộ xử lý lỗi cấp router qua `toSafeError` (RV-01) | `:10-23`, `:26-38`, `:40-45` |
| `src/utils/safeError.js` | Mới | `toSafeError`: giữ lỗi 4xx, đổi lỗi khác thành 500 `Lỗi máy chủ`, giữ lỗi gốc ở `cause` | `:8-13` |
| `server.js` | Sửa | Nạp và gắn router mới trước bộ xử lý 404 | `:9`, `:30` |
| `package.json`, `tests/run-serial.js` | Sửa, mới | `npm test` chạy `node tests/run-serial.js` (tuần tự từng file, D3-11) | `package.json:11`; `run-serial.js:1-29` |
| `tests/waitlist.unit.test.js` | Mới | 18 unit test U-01 đến U-18 (repository giả lập, chặn truy cập CSDL) | `:1-310` |
| `tests/waitlist.test.js` | Mới, bổ sung sau review và D3-22 | 18 test API với CSDL thật: I-01 đến I-14, I-15 đến I-17 (review), I-18 (D3-22) | `:1-430` |

## 4. Business Rules và Acceptance Criteria đã hiện thực

### 4.1 Acceptance Criteria

| AC | Mã hiện thực (file:dòng) | Test (tên test, file:dòng) |
| --- | --- | --- |
| AC-1.1 | `waitingListService.js:66-85`; `waitingListRepository.js:11-33`, `:52-60`; `waitingList.routes.js:10-23` | I-01 "AC-1.1 staff adds a patient without a doctor and sees the active entry in the list" (`waitlist.test.js:87`); U-09 "AC-1.1 FR-001 addEntry stores an urgent entry without a doctor and returns it" (`waitlist.unit.test.js:168`); U-14 "AC-1.1 FR-022 listEntries returns active entries of every specialization by default" (`waitlist.unit.test.js:251`) |
| AC-1.2 | `waitingListService.js:47-59` (bác sĩ tồn tại, cùng chuyên khoa ở `:54-58`) | I-02 "AC-1.2 staff adds a patient with a doctor of the same specialization" (`waitlist.test.js:115`); U-10 "AC-1.2 addEntry stores the chosen doctor when the doctor belongs to the specialization" (`waitlist.unit.test.js:184`); I-16 "D3-08 A-03 digit-string ids are accepted and an empty or null doctorId means no doctor" (`waitlist.test.js:358`) |
| AC-1.3 | Chỉ mục theo cặp `(patient_id, specialization_id)`, `migrate.js:71-73` | I-03 "AC-1.3 the one-active-entry limit applies per specialization only" (`waitlist.test.js:130`) |
| AC-1.4 | `waitingListService.js:61-63`, `:78-84`; `migrate.js:71-73` | I-04 "AC-1.4 a second active entry in the same specialization is rejected with or without a doctor" (`waitlist.test.js:144`); I-05 "AC-1.4 two concurrent adds for the same patient and specialization give exactly one success" (`waitlist.test.js:165`); U-11 "AC-1.4 FR-002 addEntry turns the one-active-entry unique violation into 409" (`waitlist.unit.test.js:202`); U-12 "FR-025 addEntry does not disguise other database errors as a duplicate entry" (`waitlist.unit.test.js:218`) |
| AC-1.5 | `waitingListService.js:23-29`; `validate.js:12-21` | I-06 "AC-1.5 missing required fields are rejected with a Vietnamese message naming the field" (`waitlist.test.js:180`); I-07 "AC-1.5 a priority outside urgent, high, normal is rejected and never defaulted" (`waitlist.test.js:196`); U-02 "AC-1.5 FR-003 addEntry names the missing required field and stores nothing" (`waitlist.unit.test.js:71`); U-03 "AC-1.5 addEntry rejects a priority outside urgent, high, normal instead of defaulting it" (`waitlist.unit.test.js:89`) |
| AC-1.6 | `waitingListService.js:40-59`; `validate.js:25-30`; `doctorRepository.js:34-45`; `waitingListRepository.js:35-38` | I-08 "AC-1.6 unknown patient, specialization or doctor is rejected without technical details" (`waitlist.test.js:206`); I-09 "AC-1.6 a doctor outside the chosen specialization is rejected (BR-03 c)" (`waitlist.test.js:231`); I-17 "D3-08 D3-09 an id beyond the integer range is treated as not found, never as a server error" (`waitlist.test.js:382`); U-04 đến U-08 (`waitlist.unit.test.js:101`, `:111`, `:121`, `:131`, `:146`) |
| AC-1.7 (thêm, xem) | `waitingList.routes.js:10`, `:26` (`requireRole("staff")`); `waitingListService.js:15-19` (`assertStaff`) | I-10 "AC-1.7 a patient can neither add to nor view the waiting list" (`waitlist.test.js:244`); U-01 "AC-1.7 BR-14 addEntry rejects a caller who is not staff and stores nothing" (`waitlist.unit.test.js:59`); U-13 "AC-1.7 BR-14 listEntries rejects a caller who is not staff" (`waitlist.unit.test.js:241`) |
| AC-1.7 (gỡ mục chờ) | Không thuộc CT-01 | Chuyển CT-07 cùng API-03 (D3-04) |

### 4.2 Business Rules và yêu cầu khác

| Mã | Mã hiện thực | Test |
| --- | --- | --- |
| BR-02 | `waitingListService.js:23-38`, `:61-84`; `migrate.js:63`, `:71-73` | U-02, U-03, U-09, U-11; I-01, I-03, I-04, I-05 |
| BR-03 c (khi thêm) | `waitingListService.js:54-58` | U-07; I-09 |
| BR-04 (phần CT-01) | `migrate.js:65` (`created_at default now()`); `waitingListRepository.js:4`, `:27` | I-01 (`createdAt`); I-12 "API-02 lists by specialization name, then priority rank, entry time and id (BR-04)" (`waitlist.test.js:265`) |
| BR-14, FR-004 | `waitingList.routes.js:10`, `:26`; `waitingListService.js:15-19` | U-01, U-13; I-10 |
| BR-01, BR-13, D3-06 | `addEntry` chỉ ghi một dòng, không gọi Engine (`waitingListService.js:65-85`) | I-14 "D3-06 BR-13 adding an entry does not touch slots or appointments" (`waitlist.test.js:310`) |
| FR-022, API-02 | `waitingListService.js:87-109`; `waitingListRepository.js:45-53` | U-14, U-15, U-16; I-13 (`waitlist.test.js:289`) |
| FR-025 | `waitingList.routes.js:40-45`; `safeError.js:8-13` | U-12, U-17, U-18; I-08; I-15 "FR-025 unexpected errors on the waiting list return 500 Lỗi máy chủ without technical details" (`waitlist.test.js:333`) |
| 401 thiếu tài khoản demo (`contracts/README.md:34-35`) | `demoAuth` hiện có | I-11 (`waitlist.test.js:259`) |

## 5. Kết quả Unit Tests

| Lệnh | Kết quả (trạng thái cuối, sau code review và D3-22) |
| --- | --- |
| `npm test` (`node tests/run-serial.js`), 3 lần liên tiếp | Cả 3 lần: `tests 50`, `suites 0`, `pass 50`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, mã thoát 0 |
| Phân rã | `tests/api.test.js` 14/14 (14 test cũ, Nguyên tắc I); `tests/waitlist.test.js` 18/18 (I-01 đến I-18); `tests/waitlist.unit.test.js` 18/18 (U-01 đến U-18) |
| `npm run lint` | `eslint .` không báo lỗi, mã thoát 0 |
| Độ phủ unit test (`node --test --experimental-test-coverage tests/waitlist.unit.test.js`) | `waitingListService.js` 100.00 / 100.00 / 100.00; `safeError.js` 100.00 / 100.00 / 100.00 (dòng / nhánh / hàm) |
| Độ phủ test API (`tests/waitlist.test.js`) | `waitingList.routes.js` 100.00 / 100.00 / 100.00; `safeError.js` 100.00 / 100.00 / 100.00; `waitingListRepository.js` 100.00 / 90.00 / 100.00 |
| Kiểm tra đột biến | 10/10 đột biến bị ít nhất một test bắt; M-06 đến M-09 chỉ bị I-15 đến I-17 bắt (`review-report.md` mục 3.4) |

Trước code review: 46/46 test đạt (`unit-test-report.md` mục 7). Code review thêm 3 test API, không xóa và không làm
yếu test nào.

## 6. Kết quả Code Review

| Mức độ | Số issue | Issue | Kết quả |
| --- | ---: | --- | --- |
| Critical | 0 | - | - |
| Major | 1 | RV-01 | Accept, đã sửa (`waitingList.routes.js:40-45`), test I-15 |
| Minor | 9 | RV-02 đến RV-10 | Đã sửa: RV-02 (Adjust), RV-03, RV-04, RV-05. RV-06: Accept, phần D3-12 đã có ở `plan.md:49-53`, phần ghi runner tuần tự D3-11 đã bổ sung ngày 2026-12-09. Tech debt: RV-07. Defer: RV-08, RV-09. Reject: RV-10 (trái D3-15) |

Phát hiện có giá trị nhất: RV-01, lỗi rò rỉ thông tin chỉ xuất hiện khi CSDL gặp sự cố trong lúc xác thực, không có
test nào phủ trước review; chứng minh bằng thăm dò thực tế (`500 {"error":"connect ECONNREFUSED 127.0.0.1:55432"}`)
và test hỏng trước khi sửa.

## 7. Known Issues và rủi ro còn lại cho QA

| Mã | Known Issue hoặc rủi ro | Hành vi QA sẽ quan sát | Nguồn | Xử lý |
| --- | --- | --- | --- | --- |
| KI-01 | `pendingOffer` của API-01, API-02 luôn `null` | Mọi mục chờ có `"pendingOffer": null` | D3-03; R11 | CT-08 (sau CT-02, CT-04) |
| KI-02 | Thêm mục chờ không xét lại các slot đang trống | Thêm bệnh nhân khi đang có slot `available` phù hợp không tạo đề xuất; bệnh nhân chỉ được xét ở lần hủy lịch hoặc mở lại slot kế tiếp | D3-06, BR-01, BR-13; R12 | Hạn chế đã biết; cải tiến IS-06 cho phiên bản sau |
| KI-03 | `specializationId` không hợp lệ hoặc không tồn tại ở API-02 | 200 với `[]`, không báo lỗi (kể cả `"2abc"`, `0`, `2147483648`) | D3-09 | Giữ nguyên, không đổi hợp đồng |
| KI-04 | Body JSON sai cú pháp | 400 với thông báo tiếng Anh của `express.json()` (ví dụ `Expected property name or '}' in JSON at position 1`), lệch FR-025 | D3-17; RV-08 | Backlog; hành vi có sẵn của cả 16 endpoint |
| KI-05 | Phần "gỡ một mục chờ" của AC-1.7 và API-03 chưa có | `POST /api/waiting-list/:id/remove` trả 404 `Không tìm thấy API` | D3-04 | CT-07 |
| KI-06 | AC-1.2 vế "chỉ khung giờ của bác sĩ được chỉ định là phù hợp" chưa kiểm được | CT-01 chỉ ghi đúng `doctorId`; chưa có cơ chế đề xuất | `coding-log.md` mục 7 | CT-02 |
| KI-07 | Bộ lọc `status=fulfilled`, `status=removed` luôn trả `[]` | CT-01 chưa có đường chuyển trạng thái | D3-13 | Kiểm dữ liệu thật ở CT-04, CT-07 |
| KI-08 | Quy tắc mã trong body | `"12abc"`, `1.5`, `0`, `-1`, `"01"`, `true`, số lớn hơn 2147483647: 404 "Không tìm thấy ..." tương ứng; chuỗi chữ số như `"1"` được chấp nhận; `doctorId` vắng, `null` hoặc `""` là không chỉ định bác sĩ | D3-08; I-08, I-16, I-17 | Theo quyết định |
| KI-09 | Thứ tự kiểm tra khi có nhiều lỗi | Thiếu trường (`patientId`, `specializationId`, `priority`) -> giá trị `priority` -> tồn tại bệnh nhân, chuyên khoa, bác sĩ -> bác sĩ thuộc chuyên khoa | D3-14 | Theo quyết định |
| KI-10 | Không có endpoint sửa mục chờ; API-02 không phân trang | Muốn đổi `priority` hoặc `doctorId` phải gỡ rồi thêm lại (khi có CT-07); danh sách trả toàn bộ mục khớp bộ lọc | `contracts/waiting-list.md:110-111` (D-30); RV-09 | Theo hợp đồng; phân trang ở backlog |
| KI-11 | Thứ tự tên chuyên khoa theo tiếng Việt cần collation ICU `vi-x-icu` | Đã sửa theo D3-22 (b): `Da liễu`, `Dinh dưỡng`, `Đa khoa`, `Tim mạch` (I-18). Nếu CSDL triển khai không có ICU, API-01 và API-02 trả 500 `Lỗi máy chủ`; image `postgres:16-alpine` hiện dùng có sẵn | RR-07; D3-22 | Đã sửa; QA kiểm môi trường |
| KI-12 | Kiểm tra tồn tại rồi mới chèn, không trong giao dịch | Nếu tham chiếu bị xóa giữa hai bước, trả 500 `Lỗi máy chủ` thay vì 404; hiện không có endpoint xóa bệnh nhân, chuyên khoa, bác sĩ | RR-06 | Rủi ro thấp |
| KI-13 | Xác thực demo bằng `X-Demo-User-Id` giả mạo được; 16 endpoint cũ vẫn trả nguyên văn thông báo PostgreSQL ở lỗi 500 | Không áp dụng cho API-01, API-02 sau RV-01 | Constitution, HT-GAP-12; HT-GAP-06; RV-08 | Chấp nhận trong bài tập; backlog |
| KI-14 | `npm test` xóa sạch dữ liệu ở `DATABASE_URL` và chạy tuần tự từng file | Chỉ chạy với CSDL Docker của bài tập (`postgres://medbook:medbook@localhost:55432/medbook`); không chạy song song hai lệnh test | HT-GAP-14; D3-11 | Ghi nhận |

**Giả định đã chốt mà QA cần dùng khi thiết kế test**: D3-07 (vị trí kiểm tra tồn tại), D3-08 (KI-08), D3-09 (KI-03),
D3-10 (test 400 `Trạng thái mục chờ không hợp lệ` trỏ về hợp đồng API-02, chưa có AC), D3-13 (KI-07), D3-14 (KI-09),
D3-15 (chống trùng chỉ bằng chỉ mục), D3-17 (KI-04). `createdAt` là thời điểm máy chủ ghi nhận, dạng ISO 8601 UTC.

## 8. Kết luận của AI

**PASS - Ready for QA**

Lý do: cả sáu tiêu chí QG-1 đến QG-6 đạt; không còn issue Critical; issue Major duy nhất (RV-01) đã sửa và có test
hồi quy; 50/50 test đạt ổn định 3 lần, lint sạch; 14 test và 16 endpoint hiện có không đổi; các hạn chế đã được ghi
thành Known Issues KI-01 đến KI-14.

Việc nên làm trước hoặc ngay khi QA nhận bàn giao (không chặn kết luận PASS):

1. Nhóm xác nhận RD-01 đến RD-10 của `review-report.md` (HC4-08).
2. Commit mã trên nhánh `feature/waitlist` để QA kiểm thử trên một phiên bản cố định (hiện chưa commit). Thời điểm
   commit do Human quyết định.
3. Người sở hữu tài liệu đồng bộ số liệu sau review vào `coding-log.md` (vị trí FR-025 mới) và
   `unit-test-report.md` (I-15 đến I-17, 49 test); bổ sung ghi chú runner tuần tự D3-11 vào `plan.md` (RV-06).

Cập nhật 2026-12-09: mục 2 đã xong (commit `98b5acd`, `58a7ff4`, `1a70dc9` trên nhánh `feature/waitlist`); mục 3 đã
xong (mục "Cập nhật sau Bước 4" trong `coding-log.md`, `unit-test-report.md`; dòng D3-11 trong `plan.md`). Mục 1 và
quyết định HD5-01 chờ nhóm xác nhận tại `human-decisions.md`. Cập nhật: nhóm đã xác nhận mục 1 (RD-01 đến RD-10) và
HD5-01 ngày 2026-12-09.

Cập nhật 2026-12-09 (sau xác nhận nhóm A): nhóm đã xác nhận D3-21 đến D3-25. D3-22 chọn phương án (b): danh sách chờ
sắp tên chuyên khoa theo tiếng Việt (`collate "vi-x-icu"`), có test I-18; 50/50 test đạt 3 lần, lint sạch; KI-11 chuyển
sang "Đã sửa". Chi tiết: `human-decisions.md` mục H.

## 9. Human checkpoint

| Câu hỏi | Kết luận đề xuất | Quyết định và căn cứ |
| --- | --- | --- |
| **HC5-01** Coding task có được thực hiện đúng phạm vi đã lựa chọn không? | Có | QG-1. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC5-02** Business Rules và Acceptance Criteria liên quan đã được hiện thực chưa? | Có, trong phạm vi CT-01 | QG-2, mục 4; phần ngoài CT-01 đã chuyển CT-02, CT-07, CT-08. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC5-03** Unit Tests đã được thực thi và đạt yêu cầu chưa? | Có | QG-3, mục 5: 50/50, lint sạch, độ phủ service 100%. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC5-04** Code Review đã hoàn thành chưa? | Có | QG-4, mục 6; RD-01 đến RD-10 **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC5-05** Có Critical Issue hoặc rủi ro nào ngăn cản việc bàn giao sang QA không? | Không | QG-5; rủi ro còn lại ở mục 7 đều đã biết và có hướng xử lý. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC5-06** Những hạn chế hoặc vấn đề nào QA cần biết trước khi kiểm thử? | KI-01 đến KI-14 | Quan trọng nhất: KI-01 (`pendingOffer` luôn `null`), KI-02 (thêm mục chờ không xét lại slot đang trống), KI-03 (D3-09), KI-04 (D3-17), KI-05 (phần gỡ của AC-1.7 thuộc CT-07) |
| **HC5-07** Human có đồng ý với đề xuất PASS của AI không? | Đề xuất đồng ý | Bằng chứng đủ cho cả sáu tiêu chí; Human có thể đổi thành FAIL - Return to Development nếu không chấp nhận một Known Issue hoặc một quyết định RD |

**Quyết định cuối cùng của Human**: **PASS - Ready for QA** (AI đề xuất; nhóm xác nhận ngày 2026-12-09). Mã quyết
định: **HD5-01**. Nếu nhóm chọn **FAIL - Return to Development**, ghi lý do và công việc cần làm lại tại đây.

## 10. Development Package cho Activity 2

| # | File | Nội dung chính | Dùng ở Activity 2 |
| ---: | --- | --- | --- |
| 1 | `bai-nop/day3/activity1-development/task-plan.md` | Phân rã CT-01 đến CT-10, dependency, lý do chọn CT-01 | Phạm vi kiểm thử, phần nằm ngoài CT-01 |
| 2 | `bai-nop/day3/activity1-development/development-context.md` | Requirement, AC, BR, ràng buộc, rủi ro R1 đến R13, Q1 đến Q8 và quyết định D3-07 đến D3-14 | Bối cảnh nghiệp vụ và kỹ thuật cho QA Context |
| 3 | `bai-nop/day3/activity1-development/coding-log.md` | File đã thay đổi, giả định A-01 đến A-09, sai lệch DV-01 đến DV-06 | Hiểu lựa chọn hiện thực; số liệu kiểm thử là trước review (**cần đồng bộ**) |
| 4 | `bai-nop/day3/activity1-development/unit-test-report.md` | U-01 đến U-18, I-01 đến I-14, độ phủ, đột biến M-01 đến M-05 | Tránh lặp test đã có; số liệu là trước review (**cần đồng bộ**) |
| 5 | `bai-nop/day3/activity1-development/review-report.md` | RV-01 đến RV-10, RD-01 đến RD-10, I-15 đến I-17, M-06 đến M-10, rủi ro RR-01 đến RR-10 | Rủi ro ưu tiên kiểm thử, số liệu sau review |
| 6 | `bai-nop/day3/activity1-development/api-specification.md` | API-01, API-02 đúng như đã hiện thực: request, response, mã lỗi, thông báo | Thiết kế test API |
| 7 | `bai-nop/day3/activity1-development/development-handoff.md` | File này: Quality Gate, Known Issues KI-01 đến KI-14, quyết định bàn giao | Đầu vào trực tiếp của QA Context |

Mã nguồn liên quan cho QA: `src/routes/waitingList.routes.js`, `src/services/waitingListService.js`,
`src/repositories/waitingListRepository.js`, `src/repositories/doctorRepository.js`, `src/utils/validate.js`,
`src/utils/safeError.js`, `src/db/migrate.js`, `src/db/seed.js`, `server.js`; test: `tests/waitlist.test.js`,
`tests/waitlist.unit.test.js`, `tests/run-serial.js`, `tests/api.test.js`. Chạy: khởi động CSDL Docker của bài tập
(`docker compose up -d db`), rồi `npm test` và `npm run lint`.

## 11. Cập nhật sau Activity 2 (QA)

QG-1 đúng tại thời điểm bàn giao (`de48ace`). Activity 2 phát hiện DF-01 (header `X-Demo-User-Id` ngoài khoảng integer
trả 500 thay vì 401) trong mã xác thực hiện có; nhóm chọn sửa ngay (D3-27), kèm sửa DF-04 (cận dưới `-2147483648`,
D3-29) và thêm test hồi quy cho 13 endpoint cũ dùng `demoAuth` (D3-30). Thay đổi chạm mã hiện có:
`src/services/authService.js:35-41`, `src/utils/validate.js` (hằng cận dưới và hàm `isPostgresInt`). `tests/api.test.js`
không sửa. Chi tiết và bằng chứng: `bai-nop/day3/activity2-qa/test-execution-report.md` mục 10, 11;
`test-analysis-report.md`; `qa-assessment.md`.
