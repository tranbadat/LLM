# Unit Test Report - CT-01 "Thêm và xem danh sách chờ"

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 1 - Bước 3: AI-Assisted Unit Testing |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Đầu vào | Mã nguồn CT-01 vừa hiện thực (`coding-log.md` mục 3); `development-context.md` (R1, R2, R9, Q2 đến Q5); `specs/001-waiting-list/spec.md` (US-01, AC-1.1 đến AC-1.7, FR-001 đến FR-004, FR-022, FR-025; BR-02, BR-03 c, BR-04, BR-14); `contracts/waiting-list.md` (API-01, API-02); `.specify/memory/constitution.md` (Nguyên tắc I, V, VIII); `research.md` R-10; quyết định D3-03, D3-05, D3-06 |
| Đầu ra | `tests/waitlist.unit.test.js` (18 unit test), `tests/waitlist.test.js` (14 test API với CSDL thật), `tests/run-serial.js` và file này |
| Bước kế tiếp | Bước 4: AI-Assisted Code Review |

**Quy ước**

- Mục 1 đến 7 là **AI đề xuất**; mục 8 là **Human checkpoint**. Điểm chưa có căn cứ được ghi **Cần xác nhận**.
- Mã mới của tài liệu này: `U-xx` (unit test), `I-xx` (test API), `M-xx` (kiểm tra đột biến), `HC3-xx` (Human
  checkpoint). Mã giả định `A-xx` và sai lệch `DV-xx` lấy từ `coding-log.md`.
- Số dòng `file:dòng` là dòng khai báo `test(...)`.

**Prompt đã dùng** (prompt gợi ý của workbook, điền đầu vào cụ thể)

```text
Bạn là một Senior Software Engineer và Test Engineer.
Dựa trên:
- Development Context (CT-01: US-01, AC-1.1..AC-1.7; D3-03, D3-05, D3-06)
- Source Code vừa được hiện thực (src/services/waitingListService.js, src/repositories/waitingListRepository.js,
  src/routes/waitingList.routes.js, src/utils/safeError.js, src/utils/validate.js, src/db/migrate.js)
- Business Rules (BR-02, BR-03 c, BR-04, BR-14)
- Acceptance Criteria (AC-1.1..AC-1.7)
- Coding Standards (.specify/memory/constitution.md, tests/api.test.js)
Hãy xây dựng Unit Tests cho coding task đã lựa chọn.
Đối với mỗi test, hãy chỉ rõ:
- Scenario được kiểm thử
- Business Rule hoặc Acceptance Criteria liên quan
- Expected behavior
- Dependency cần mock (nếu có)
Sau đó:
- Sinh Unit Test source code.
- Tóm tắt phạm vi kiểm thử.
- Chỉ ra những trường hợp chưa được bao phủ hoặc khó kiểm thử.
Không tạo Unit Tests ngoài phạm vi của coding task.
```

---

## 1. Chiến lược kiểm thử (AI đề xuất)

| Lớp | File | Đối tượng | Dependency | Căn cứ |
| --- | --- | --- | --- | --- |
| Unit | `tests/waitlist.unit.test.js` | `waitingListService` (`addEntry`, `listEntries`), `toSafeError` | Repository mock bằng `mock.method` của `node:test`; `pool.query`, `pool.connect` bị thay bằng hàm ném lỗi nên mọi truy cập CSDL ngoài ý muốn làm test thất bại | D3-05 |
| API (tích hợp) | `tests/waitlist.test.js` | API-01, API-02 qua HTTP thật, PostgreSQL 16 thật (Docker `medbook-db-1`, cổng 55432), dữ liệu reset trước mỗi test giống `tests/api.test.js` | Không mock | D3-05; `research.md` R-10 |
| Hồi quy | `tests/api.test.js` | 14 test hiện có | Không sửa | Nguyên tắc I |

- Test kiểm tra **hành vi**: mã HTTP hoặc `statusCode`, thông báo tiếng Việt nguyên văn của hợp đồng, dữ liệu được
  ghi hay không được ghi, thứ tự trả về. Tên mỗi test bắt đầu bằng mã AC, BR hoặc FR mà nó chứng minh (Nguyên tắc VIII).
- AC-1.4 chạm chỉ mục duy nhất nên có test đồng thời thật: hai `POST` gửi cùng lúc bằng `Promise.all` (Nguyên tắc VIII).
- Không tạo test ngoài CT-01: không có test cho API-03, đề xuất, Engine, giao diện.

**Cách chạy**: `npm test` gọi `node tests/run-serial.js`, chạy mọi `tests/*.test.js` lần lượt từng file bằng
`run({ files, concurrency: 1 })` của `node:test`. Lý do và bằng chứng ở mục 6 và `coding-log.md` DV-02.

## 2. Các scenario đã kiểm thử

### 2.1 Unit test (`tests/waitlist.unit.test.js`)

| Mã | Test (file:dòng) | AC / BR / FR | Expected behavior | Dependency mock |
| --- | --- | --- | --- | --- |
| U-01 | addEntry rejects a caller who is not staff and stores nothing (`:59`) | AC-1.7, BR-14 | Bệnh nhân hoặc không có người dùng: 403 `Không đủ quyền`; không ghi mục chờ | Repository; chặn CSDL |
| U-02 | addEntry names the missing required field and stores nothing (`:71`) | AC-1.5, FR-003 | 400 `Thiếu patientId`, `Thiếu specializationId`, `Thiếu priority` (kể cả `priority = ""`); không ghi | Repository; chặn CSDL |
| U-03 | addEntry rejects a priority outside urgent, high, normal instead of defaulting it (`:89`) | AC-1.5, BR-02 | `"URGENT"`, `"low"`, `" high"`, `2`, `["urgent"]`: 400 `Mức ưu tiên không hợp lệ`; không đổi âm thầm, không ghi | Repository; chặn CSDL |
| U-04 | addEntry rejects an unknown patient with 404 (`:101`) | AC-1.6 | 404 `Không tìm thấy bệnh nhân`; không ghi | `findPatientById` trả `null` |
| U-05 | addEntry rejects an unknown specialization with 404 (`:111`) | AC-1.6 | 404 `Không tìm thấy chuyên khoa`; không ghi | `findSpecializationById` trả `null` |
| U-06 | addEntry rejects an unknown doctor with 404 (`:121`) | AC-1.6 | 404 `Không tìm thấy bác sĩ`; không ghi | `findDoctorById` trả `null` |
| U-07 | addEntry rejects a doctor who belongs to another specialization (`:131`) | AC-1.6, BR-03 c | Bác sĩ Tim mạch cho mục Da liễu: 400 `Bác sĩ không thuộc chuyên khoa đã chọn`; không ghi | `findDoctorById` trả bác sĩ chuyên khoa 1 |
| U-08 | addEntry treats ids that are not whole positive integers as not found (`:146`) | AC-1.6; A-03, A-04 | `"1abc"`, `1.5`, `-1`, `0`, `"01"`, `true`: 404 bệnh nhân; `doctorId = "abc"`: 404 bác sĩ, không bị coi là "không chỉ định" | Repository coi mọi mã là tồn tại, để phát hiện việc cắt mã sai thành mã hợp lệ |
| U-09 | addEntry stores an urgent entry without a doctor and returns it (`:168`) | AC-1.1, FR-001 | Ghi đúng một mục `{ patientId: 1, specializationId: 1, doctorId: null, priority: "urgent" }`; trả mục `active`, `pendingOffer = null` | `create` trả mục giả |
| U-10 | addEntry stores the chosen doctor when the doctor belongs to the specialization (`:184`) | AC-1.2 | Ghi `doctorId = 4`, `priority = "high"` | Repository |
| U-11 | addEntry turns the one-active-entry unique violation into 409 (`:202`) | AC-1.4, FR-002, BR-02 | Lỗi `23505` của `one_active_entry_per_patient_specialty`: 409 `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` | `create` ném lỗi `23505` |
| U-12 | addEntry does not disguise other database errors as a duplicate entry (`:218`) | FR-025, AC-1.4 | `23505` của chỉ mục khác và `23503` được ném nguyên vẹn (route đổi thành 500), không bị báo nhầm là trùng | `create` ném lỗi khác |
| U-13 | listEntries rejects a caller who is not staff (`:241`) | AC-1.7, BR-14 | 403 `Không đủ quyền`; không truy vấn danh sách | Repository |
| U-14 | listEntries returns active entries of every specialization by default (`:251`) | AC-1.1, FR-022 | Không truyền tham số: lọc `status = "active"`, mọi chuyên khoa; trả nguyên kết quả của repository | `list` trả dữ liệu giả |
| U-15 | listEntries accepts fulfilled and removed and rejects any other status (`:261`) | API-02, FR-022 | `fulfilled`, `removed` hợp lệ; `pending`, `ACTIVE`, `["active"]`: 400 `Trạng thái mục chờ không hợp lệ` | Repository |
| U-16 | listEntries filters by specializationId and returns nothing for an invalid one (`:281`) | API-02; A-05 | `"2"` lọc chuyên khoa 2; `"2abc"` trả `[]` | Repository |
| U-17 | toSafeError keeps Vietnamese business errors (4xx) unchanged (`:294`) | FR-025 | Lỗi 409 nghiệp vụ giữ nguyên | Không |
| U-18 | toSafeError hides unexpected errors behind 500 Lỗi máy chủ and keeps the cause for logs (`:300`) | FR-025; R-09 | Lỗi PostgreSQL thành 500 `Lỗi máy chủ`, không lộ tên bảng; lỗi gốc giữ ở `cause` để ghi log | Không |

### 2.2 Test API với CSDL thật (`tests/waitlist.test.js`)

| Mã | Test (file:dòng) | AC / BR / FR | Expected behavior | Dependency mock |
| --- | --- | --- | --- | --- |
| I-01 | AC-1.1 staff adds a patient without a doctor and sees the active entry in the list (`:87`) | AC-1.1, BR-02, BR-04, D3-03 | 201; đủ trường của đối tượng Mục chờ (tên, số điện thoại bệnh nhân theo D-36), `doctorId = null`, `status = "active"`, `pendingOffer = null`, `createdAt` ISO 8601 UTC gần thời điểm gọi; `GET` trả đúng mục đó | Không |
| I-02 | AC-1.2 staff adds a patient with a doctor of the same specialization (`:115`) | AC-1.2 | 201; `doctorId = 4`, `doctorName = "BS. Hoàng Anh Tuấn"` | Không |
| I-03 | AC-1.3 the one-active-entry limit applies per specialization only (`:130`) | AC-1.3, BR-02 | An có mục `active` ở cả Tim mạch và Da liễu | Không |
| I-04 | AC-1.4 a second active entry in the same specialization is rejected with or without a doctor (`:144`) | AC-1.4, BR-02 | Lần thêm thứ hai (có hoặc không bác sĩ): 409 đúng thông báo; chỉ còn mục đầu tiên | Không |
| I-05 | AC-1.4 two concurrent adds for the same patient and specialization give exactly one success (`:165`) | AC-1.4, FR-002, Nguyên tắc V, VIII | Hai `POST` đồng thời: trạng thái `[201, 409]`; đúng một dòng của An ở Tim mạch trên mọi trạng thái, và dòng đó `active` | Không |
| I-06 | AC-1.5 missing required fields are rejected with a Vietnamese message naming the field (`:180`) | AC-1.5, FR-003 | 400 với thông báo nêu đúng trường; không dòng nào được tạo | Không |
| I-07 | AC-1.5 a priority outside urgent, high, normal is rejected and never defaulted (`:196`) | AC-1.5 | 400 `Mức ưu tiên không hợp lệ`; không dòng nào được tạo | Không |
| I-08 | AC-1.6 unknown patient, specialization or doctor is rejected without technical details (`:206`) | AC-1.6, FR-025; A-03 | 404 đúng thông báo cho bệnh nhân, chuyên khoa, bác sĩ không tồn tại hoặc mã sai định dạng; thông báo không chứa SQL, tên bảng, tên ràng buộc; không dòng nào được tạo | Không |
| I-09 | AC-1.6 a doctor outside the chosen specialization is rejected (`:231`) | AC-1.6, BR-03 c | 400 `Bác sĩ không thuộc chuyên khoa đã chọn`; không dòng nào được tạo | Không |
| I-10 | AC-1.7 a patient can neither add to nor view the waiting list (`:244`) | AC-1.7, BR-14, FR-004 | `POST` và `GET` của bệnh nhân: 403 `Không đủ quyền`; không dòng nào được tạo | Không |
| I-11 | contracts/README requests without X-Demo-User-Id get 401 on the waiting list (`:259`) | `contracts/README.md:34-35` | 401 `Thiếu tài khoản demo` | Không |
| I-12 | API-02 lists by specialization name, then priority rank, entry time and id (`:265`) | API-02, BR-04 | Thứ tự `[Nam (Da liễu), Linh urgent, An high, Nhi high, Huy normal]`: Da liễu trước Tim mạch, trong Tim mạch theo hạng ưu tiên, cùng `high` thì An (vào trước) đứng trước Nhi | Không |
| I-13 | API-02 filters by status (default active) and specializationId, and rejects an unknown status (`:289`) | API-02, FR-022 | Mặc định chỉ `active`; lọc `specializationId = 2` chỉ còn Linh; `fulfilled`, `removed` trả `[]`; `status=pending`: 400 `Trạng thái mục chờ không hợp lệ` | Không |
| I-14 | D3-06 BR-13 adding an entry does not touch slots or appointments (`:310`) | D3-06, BR-01, BR-13 | Danh sách slot và lịch hẹn của nhân viên trước và sau khi thêm mục chờ giống hệt nhau | Không |

## 3. Business Rules và Acceptance Criteria đã bao phủ

| Mã | Unit test | Test API | Mức bao phủ trong CT-01 |
| --- | --- | --- | --- |
| AC-1.1 | U-09, U-14 | I-01 | Đủ |
| AC-1.2 | U-10 | I-02 | Đủ phần thêm; vế "chỉ khung giờ của bác sĩ Tuấn được coi là phù hợp" thuộc CT-02 |
| AC-1.3 | - | I-03 | Đủ (phụ thuộc chỉ mục CSDL nên chỉ kiểm được ở test API) |
| AC-1.4 | U-11, U-12 | I-04, I-05 (đồng thời) | Đủ |
| AC-1.5 | U-02, U-03 | I-06, I-07 | Đủ |
| AC-1.6 | U-04 đến U-08 | I-08, I-09 | Đủ |
| AC-1.7 | U-01, U-13 | I-10 | Đủ phần thêm và xem; phần "gỡ một mục chờ" thuộc CT-07 (D3-04) |
| BR-02 | U-02, U-03, U-09, U-11 | I-01, I-03, I-04, I-05 | Đủ phần CT-01 |
| BR-03 (c) | U-07 | I-09 | Đủ phần kiểm tra khi thêm |
| BR-04 | - | I-01 (`createdAt`), I-12 (thứ tự) | Đủ phần CT-01; chọn ứng viên thuộc CT-02 |
| BR-14 | U-01, U-13 | I-10 | Đủ cho danh sách chờ |
| FR-022 | U-14, U-15, U-16 | I-13 | Đủ, trừ `pendingOffer` có giá trị (CT-08) |
| FR-025 | U-12, U-17, U-18 | I-08 | Một phần: nhánh 500 chỉ kiểm ở unit test (mục 5) |
| D3-03 | U-09 | I-01 | `pendingOffer = null` |
| D3-06, BR-01, BR-13 | - | I-14 | Đủ |
| Nguyên tắc I | - | 14 test của `tests/api.test.js` | Đủ, 14/14 đạt |

## 4. Dependency được mock

| Dependency | Cách mock | Dùng trong |
| --- | --- | --- |
| `waitingListRepository.findPatientById`, `.create`, `.list` | `t.mock.method(...)`, tự khôi phục sau mỗi test | U-01 đến U-16 |
| `doctorRepository.findSpecializationById`, `.findDoctorById` | `t.mock.method(...)` | U-01 đến U-16 |
| `pool.query`, `pool.connect` (`src/db/pool.js`) | `test.mock.method(...)` thay bằng hàm ném lỗi "Unit test không được truy cập CSDL" | Toàn file unit test (lưới an toàn) |
| Express, middleware, PostgreSQL | Không mock | I-01 đến I-14 |

Dữ liệu tham chiếu mặc định của mock: bệnh nhân 1, chuyên khoa 1 (Tim mạch) và 2 (Da liễu), bác sĩ 4 thuộc chuyên
khoa 1, khớp dữ liệu mẫu của `src/db/seed.js`.

## 5. Những trường hợp chưa được kiểm thử

| Trường hợp | Lý do | Xử lý đề xuất |
| --- | --- | --- |
| Thêm lại sau khi mục cũ `fulfilled` hoặc `removed` (chỉ mục duy nhất chỉ áp dụng cho `active`) | CT-01 không có đường chuyển trạng thái (API-03 thuộc CT-07, chấp nhận thuộc CT-04) | Test ở CT-07 (AC-6.1) |
| CHECK `closed_at` (`migrate.js:67`) | Như trên, CT-01 chỉ tạo mục `active` | Test ở CT-04, CT-07 |
| `status=fulfilled`, `removed` có dữ liệu thật | Chỉ kiểm được trả `[]` | Test ở CT-07, CT-08 |
| `pendingOffer` có giá trị | ENT-02 chưa có (D3-03) | CT-08 |
| Lỗi 500 qua HTTP (ví dụ CSDL mất kết nối) | Khó tạo trong test API mà không sửa hạ tầng; nhánh đổi lỗi được kiểm ở U-12, U-17, U-18 | Code review Bước 4 |
| Body JSON sai cú pháp | Bị `express.json()` toàn cục chặn trước route mới, trả 400 thông báo tiếng Anh (hành vi hiện có của cả 16 endpoint) | Hạn chế đã biết, đưa vào backlog theo D3-17 (đã xác nhận) (`coding-log.md` mục 7) |
| Mã lớn hơn 2147483647 | Không viết test riêng; `toPositiveInt` trả `null` nên xử lý như không tìm thấy | Có thể bổ sung ở Bước 4 nếu Human yêu cầu |
| Hơn hai yêu cầu thêm đồng thời; đồng thời ở hai chuyên khoa khác nhau | Constitution yêu cầu kiểm thử đồng thời, hai yêu cầu đủ chứng minh chỉ mục; thêm số yêu cầu không đổi cơ chế | Ghi nhận |
| Thứ tự theo tên chuyên khoa có dấu tiếng Việt | Kết quả phụ thuộc collation của CSDL; I-12 chọn "Da liễu" và "Tim mạch" khác nhau ngay chữ cái đầu nên không phụ thuộc collation | Đã bổ sung I-18 sau khi nhóm chọn D3-22 (b) (mục "Cập nhật sau D3-22") |
| SQL của repository ở mức unit | Repository chỉ chứa SQL, được kiểm qua test API (độ phủ 100% dòng, mục 7) | Ghi nhận |

## 6. Giả định và hạn chế

- Test API và `tests/api.test.js` dùng chung CSDL phát triển `medbook` (cổng 55432) và xóa sạch dữ liệu trước mỗi
  test (HT-GAP-14), như trước CT-01.
- **Nguyên nhân gốc của việc test mới và cũ can thiệp nhau** (`research.md` R-10, IS-11): `node --test` của Node
  20.9 chạy các file song song trong các tiến trình riêng. Hai file cùng gọi `migrateAndSeed({ reset: true })` trên
  một CSDL; giao dịch `migrate()` khóa `appointments` rồi `waiting_list_entries`, còn `TRUNCATE` của tiến trình kia
  khóa theo thứ tự ngược lại, nên PostgreSQL phát hiện bế tắc (40P01) và hủy hook `before` của một file (14 test hỏng
  mỗi lần, 6/6 lần chạy). Kể cả không bế tắc, `beforeEach` của file này vẫn xóa dữ liệu khi test của file kia đang
  chạy. **Cách sửa**: chạy tuần tự từng file (`tests/run-serial.js`, `run({ concurrency: 1 })`), tương đương
  `--test-concurrency=1` vốn chưa có trên Node 20.9. Không xóa, không bỏ qua, không làm yếu test nào; không sửa
  `tests/api.test.js`. Cách dùng CSDL riêng cho mỗi file bị loại vì quy định không đụng CSDL hoặc cổng khác.
- Unit test mock trên đối tượng module repository; nếu đổi tên hàm repository thì phải sửa mock (phụ thuộc giao
  diện repository, không phụ thuộc chi tiết bên trong service). U-09, U-10 kiểm tra dữ liệu được ghi xuống
  repository, U-15, U-16 kiểm tra số lần truy vấn: đây là đầu ra quan sát được ở ranh giới unit, đề xuất
  chấp nhận mức phụ thuộc này (D3-23, nhóm đã đồng ý ngày 2026-12-09; HC3-03).
- I-01 cho phép lệch tối đa 60 giây giữa đồng hồ của Node và của container PostgreSQL.
- Giả định A-03 đến A-05 của `coding-log.md` (ứng với Q2, Q3 của `development-context.md`) được kiểm bằng U-08,
  U-16, I-08; test của 400 `Trạng thái mục chờ không hợp lệ` (U-15, I-13) trỏ về hợp đồng API-02 theo D3-10
  (phương án (b) của Q4); AC mới cho lỗi này vẫn ở backlog (MA-04).
- Vì service không kiểm tra trùng trước khi chèn (`coding-log.md` DV-05), cả I-04 (tuần tự) và I-05 (đồng thời) đều
  đi qua chỉ mục `one_active_entry_per_patient_specialty`; U-11 kiểm phần đổi lỗi `23505` thành 409 không cần CSDL.
- Cách chạy tuần tự là phương án (a) của Q5 trong `development-context.md` (rủi ro R2).

## 7. Kết quả chạy thực tế

| Lệnh | Kết quả |
| --- | --- |
| `npm test` (trước CT-01) | `tests 14`, `pass 14`, `fail 0` |
| `node --test tests/*.test.js` (script cũ, sau khi có test mới) | 6/6 lần chạy: `tests 28`, `pass 14`, `fail 14`; lỗi `deadlock detected`, `code: '40P01'`, `failureType: 'hookFailed'` |
| `npm test` (sau khi sửa, `node tests/run-serial.js`) | `tests 46`, `suites 0`, `pass 46`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, `duration_ms 861`; mã thoát 0; ổn định 5/5 lần chạy |
| Phân rã 46 test | 14 `tests/api.test.js` + 14 `tests/waitlist.test.js` + 18 `tests/waitlist.unit.test.js` |
| `npm run lint` | `eslint .` không báo lỗi, mã thoát 0 |
| Kiểm tra runner | Bộ hai file giả: file B chỉ bắt đầu sau khi file A kết thúc; một test hỏng cho mã thoát 1 |

**Độ phủ** `node --test --experimental-test-coverage tests/waitlist.unit.test.js` (Node 20.9, thử nghiệm):
18 pass, 0 fail.

| File | Dòng % | Nhánh % | Hàm % | Ghi chú |
| --- | ---: | ---: | ---: | --- |
| `src/services/waitingListService.js` | 100.00 | 100.00 | 100.00 | |
| `src/utils/safeError.js` | 100.00 | 100.00 | 100.00 | |
| `src/utils/validate.js` | 87.50 | 92.86 | 75.00 | Dòng chưa phủ là `toInt` có sẵn, không dùng trong CT-01 |
| `src/repositories/*.js` | 14.89 đến 27.94 | - | 0.00 | Đúng thiết kế: repository bị mock |

Bổ sung, cùng lệnh cho `tests/waitlist.test.js` (14 pass): `waitingListRepository.js` 100.00 / 90.00 / 100.00,
`waitingList.routes.js` 100.00 / 100.00 / 100.00, `waitingListService.js` 96.40 / 91.67 / 100.00 (dòng chưa phủ
17-18 là nhánh 403 của service, đã bị `requireRole` chặn trước, và 83-84 là nhánh ném lại lỗi CSDL khác; cả hai đã
phủ ở unit test), `safeError.js` 80.00 / 66.67 / 100.00 (nhánh 500).

**Kiểm tra đột biến** (sửa tạm từng điểm trong `waitingListService.js`, chạy lại hai file test, rồi khôi phục bản gốc):

| Mã | Đột biến | Unit test hỏng | Test API hỏng |
| --- | --- | ---: | ---: |
| M-01 | Bỏ đổi lỗi `23505` thành 409 | 1 | 2 |
| M-02 | Bỏ kiểm tra mức ưu tiên | 1 | 1 |
| M-03 | Bỏ kiểm tra bác sĩ thuộc chuyên khoa | 1 | 1 |
| M-04 | Bỏ kiểm tra vai trò ở service | 2 | 0 |
| M-05 | Đổi trạng thái mặc định của API-02 | 2 | 5 |

Cả năm đột biến đều bị phát hiện. M-04 chỉ unit test bắt được vì `requireRole("staff")` ở route vẫn chặn: hai lớp
kiểm tra độc lập đúng như A-07.

## 8. Human checkpoint

| Câu hỏi Human Review (workbook) | Kết luận đề xuất | Quyết định và căn cứ |
| --- | --- | --- |
| **HC3-01** Các Unit Tests đã kiểm chứng đúng hành vi của coding task chưa? | Đạt | Mỗi test khẳng định mã lỗi, thông báo nguyên văn của `contracts/waiting-list.md` và việc có hay không ghi dữ liệu; 5/5 đột biến bị phát hiện (mục 7). **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC3-02** Business Rules quan trọng đã được bao phủ chưa? | Đạt trong phạm vi CT-01 | BR-02 (kể cả đồng thời, I-05), BR-03 c, BR-04, BR-14, D3-06 đều có test (mục 3); AC-1.1 đến AC-1.7 đều có ít nhất một test trỏ đúng mã (Nguyên tắc VIII). Phần thuộc CT-02, CT-07, CT-08 đã ghi ở mục 5 |
| **HC3-03** Có test nào phụ thuộc vào implementation thay vì behavior không? | Có, ở mức chấp nhận được | U-09, U-10 kiểm tra dữ liệu ghi xuống repository; U-15, U-16 và các khẳng định "không ghi" đếm số lần gọi repository mock. Đây là đầu ra ở ranh giới unit (giao diện repository), không kiểm tra hàm nội bộ của service. **Đã xác nhận** (D3-23, 2026-12-09): nhóm chấp nhận, không yêu cầu thay bằng test API tương đương |
| **HC3-04** Có trường hợp quan trọng nào chưa được kiểm thử? | Có, đã ghi | Mục 5: thêm lại sau `removed` hoặc `fulfilled`, CHECK `closed_at`, `pendingOffer` có giá trị (thuộc task sau); lỗi 500 qua HTTP; body JSON sai cú pháp trả thông báo tiếng Anh (D3-17, backlog); collation tiếng Việt (đã thêm I-18 theo D3-22) |
| **HC3-05** Đã sẵn sàng chuyển sang Code Review chưa? | Sẵn sàng | `npm test` 46/46, lint sạch, 14 test cũ giữ nguyên và xanh, không thêm dependency; nguyên nhân gốc của việc test can thiệp nhau đã xử lý (mục 6). Đề nghị Bước 4 rà soát thêm DV-01, DV-02 và A-03 đến A-06 của `coding-log.md`. **Đã xác nhận** (nhóm, 2026-12-09) |

## Cập nhật sau Bước 4 (Code Review)

Số liệu các mục trên là kết quả của Bước 3 (46 test: 14 cũ, 18 unit test, 14 API test). Bước 4 bổ sung 3 API test hồi quy trong `tests/waitlist.test.js`:

| ID | Dòng | Kịch bản | Căn cứ |
| --- | --- | --- | --- |
| I-15 | 333 | Lỗi ngoài dự kiến (kể cả trong `demoAuth`) trả 500 `Lỗi máy chủ`, không lộ chi tiết kỹ thuật | FR-025, RV-01, RV-02 |
| I-16 | 358 | Id dạng chuỗi số được chấp nhận; `doctorId` là `null` hoặc rỗng nghĩa là không chỉ định bác sĩ | D3-08, RV-03 |
| I-17 | 382 | Id vượt giới hạn integer được coi là không tìm thấy (404 hoặc `[]`), không thành lỗi máy chủ | D3-08, D3-09, RV-04 |

Tổng sau cập nhật: 49 test (14 cũ, 18 unit test, 17 API test), 49/49 pass trong 3 lần chạy; nhánh 500 của router đã được kiểm thử. Chi tiết: `review-report.md`.

## Cập nhật sau D3-22 (2026-12-09)

Nhóm chọn D3-22 (b): danh sách chờ sắp tên chuyên khoa theo bảng chữ cái tiếng Việt. Bổ sung 1 API test hồi quy:

| ID | Dòng | Kịch bản | Căn cứ |
| --- | --- | --- | --- |
| I-18 | 405 | Thêm chuyên khoa "Đa khoa", "Dinh dưỡng"; API-02 trả Da liễu, Dinh dưỡng, Đa khoa, Tim mạch (D trước Đ, Đ trước T) | D3-22, BR-04, RR-07 |

| Lần chạy | Trạng thái mã | Kết quả |
| --- | --- | --- |
| RED | Thêm I-18, chưa sửa repository | `tests 50`, `pass 49`, `fail 1`; I-18 nhận Da liễu, Dinh dưỡng, Tim mạch, Đa khoa |
| GREEN | Sau khi thêm `collate "vi-x-icu"` | `tests 50`, `pass 50`, `fail 0` trong 3 lần chạy liên tiếp; `npm run lint` sạch |

Tổng sau cập nhật: 50 test (14 cũ, 18 unit test, 18 API test). Các lần chạy dùng CSDL tạm `medbook_test` (tạo bằng
`createdb`, xóa sau khi chạy) vì `npm test` xóa và nạp lại dữ liệu của CSDL trong `DATABASE_URL`; CSDL `medbook` của
ứng dụng đang chạy không bị đụng tới.
