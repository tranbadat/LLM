# Review Report - CT-01 "Thêm và xem danh sách chờ"

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 1 - Bước 4: AI-Assisted Code Review |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Đầu vào | Mã nguồn và test của CT-01 trên nhánh `feature/waitlist` (chưa commit): `src/repositories/waitingListRepository.js`, `src/services/waitingListService.js`, `src/routes/waitingList.routes.js`, `src/utils/safeError.js`, `src/utils/validate.js`, `src/repositories/doctorRepository.js`, `src/db/migrate.js`, `src/db/seed.js`, `server.js`, `package.json`, `tests/run-serial.js`, `tests/waitlist.unit.test.js`, `tests/waitlist.test.js`; `task-plan.md` (CT-01), `development-context.md` (R1 đến R13, Q1 đến Q8), `coding-log.md` (A-01 đến A-09, DV-01 đến DV-06), `unit-test-report.md` (U-01 đến U-18, I-01 đến I-14, M-01 đến M-05); `specs/001-waiting-list/spec.md` (US-01, AC-1.1 đến AC-1.7, FR-001 đến FR-004, FR-022, FR-025), `data-model.md` (ENT-01), `contracts/README.md`, `contracts/waiting-list.md` (API-01, API-02); `.specify/memory/constitution.md` (Nguyên tắc I đến VIII); quyết định D3-01 đến D3-17 |
| Đầu ra | Source Code và Unit Tests đã cập nhật (`src/routes/waitingList.routes.js`, `src/services/waitingListService.js`, `tests/waitlist.test.js`) và file này |
| Bước kế tiếp | Bước 5: Development Quality Gate (`development-handoff.md`) |

**Quy ước**

- Mục 1 đến 10 là **AI đề xuất** (AI đóng vai Senior Full-Stack Software Engineer review mã). Mục 5 ghi **Human
  decision** do AI đề xuất cho từng issue theo quy tắc quyết định bên dưới; nhóm đã xác nhận ngày 2026-12-09. Mục 11 là
  **Human checkpoint**. Điểm chưa có căn cứ trong tài liệu đầu vào được ghi **Cần xác nhận**.
- Mã mới của tài liệu này: `RV-xx` (issue review), `RD-xx` (Human decision cho issue cùng số), `M-06` đến `M-10`
  (kiểm tra đột biến, nối tiếp M-01 đến M-05 của `unit-test-report.md`), `I-15` đến `I-17` (test API bổ sung, nối
  tiếp I-01 đến I-14), `HC4-xx` (Human checkpoint).
- Mức độ: **Critical** là sai chức năng chính, mất dữ liệu hoặc lỗ hổng bảo mật nghiêm trọng, chặn bàn giao;
  **Major** là vi phạm FR, AC, hợp đồng hoặc constitution, hoặc lỗi có thể xảy ra khi vận hành; **Minor** là vấn đề
  bảo trì, tài liệu hoặc khoảng trống test không làm sai hành vi hiện tại.
- Quy tắc quyết định (Human đặt trước cho bước này, nhóm xác nhận lại ở mục 11): issue Critical hoặc Major thuộc
  phạm vi CT-01 và không cần đổi hợp đồng hay spec thì **Accept** và sửa ngay; issue Minor chỉ sửa khi nhỏ và an
  toàn, nếu không thì ghi **Tech debt**; mọi đề xuất làm đổi hợp đồng, spec, endpoint hiện có hoặc phạm vi (Offer
  Engine, UI, API-03) thì **Reject** hoặc **Defer** kèm lý do; D3-07 đến D3-17 không mở lại.
- Nguyên tắc của workbook "AI chỉ đề xuất": các sửa ở mục 6 được áp dụng theo quy tắc quyết định trên; mã chưa
  commit, nên nhóm có thể hoàn tác bất kỳ sửa nào nếu không đồng ý ở mục 11.
- Số dòng `file:dòng` là số dòng ở trạng thái cuối của bước này, trừ khi ghi "trước khi sửa". Số dòng của 14 test
  API cũ (I-01 đến I-14) không đổi, nên mọi tham chiếu trong `coding-log.md` và `unit-test-report.md` tới chúng vẫn
  đúng.

**Prompt đã dùng** (prompt gợi ý của workbook, điền đầu vào cụ thể)

```text
Bạn là một Senior Full-Stack Software Engineer đang review mã nguồn và Unit Tests của một coding task thuộc
chức năng Dynamic Appointment Rescheduling & Waiting List Management trên hệ thống MedBook.
Dựa trên:
- Development Context (development-context.md: CT-01, US-01, AC-1.1..AC-1.7, R1..R13; D3-01..D3-17)
- Source Code (git diff và các file mới của nhánh feature/waitlist)
- Unit Tests (tests/waitlist.unit.test.js, tests/waitlist.test.js, tests/run-serial.js)
- Business Rules và Acceptance Criteria liên quan (BR-01, BR-02, BR-03 c, BR-04, BR-13, BR-14;
  FR-001..FR-004, FR-022, FR-025; contracts/waiting-list.md API-01, API-02)
- Coding Standards (.specify/memory/constitution.md I..VIII, .eslintrc.json, ADR-004, ADR-006)
Hãy review code và tập trung vào các vấn đề có ảnh hưởng đáng kể đến:
- Functional correctness
- Business Rule compliance
- Maintainability
- Reliability
- Security
- Unit Test quality
Với mỗi vấn đề, hãy trình bày:
- Vấn đề và vị trí liên quan
- Mức độ: Critical / Major / Minor
- Tác động
- Đề xuất cải thiện
Không sửa mã nguồn cho đến khi Human xác nhận.
```

---

## 1. Phạm vi review

| File | Loại | Vai trò trong CT-01 |
| --- | --- | --- |
| `src/routes/waitingList.routes.js` | Mới | API-01 `POST /api/waiting-list`, API-02 `GET /api/waiting-list` |
| `src/services/waitingListService.js` | Mới | `addEntry`, `listEntries`: phân quyền, kiểm tra đầu vào, đổi `23505` thành 409 |
| `src/repositories/waitingListRepository.js` | Mới | SQL của ENT-01: chèn, liệt kê theo thứ tự BR-04, tìm bệnh nhân |
| `src/utils/safeError.js` | Mới | `toSafeError`: lỗi không lường trước thành 500 `Lỗi máy chủ` (FR-025) |
| `src/utils/validate.js` | Sửa | `isBlank`, `toPositiveInt`; `required` giữ nguyên điều kiện |
| `src/repositories/doctorRepository.js` | Sửa | `findSpecializationById`, `findDoctorById` (D3-07, D3-16) |
| `src/db/migrate.js`, `src/db/seed.js` | Sửa | ENT-01, hai chỉ mục, CHECK; `truncate` thêm bảng mới |
| `server.js` | Sửa | Gắn router mới trước bộ xử lý 404 (`server.js:9`, `:30`) |
| `package.json`, `tests/run-serial.js` | Sửa, mới | Chạy test tuần tự từng file (D3-11) |
| `tests/waitlist.unit.test.js`, `tests/waitlist.test.js` | Mới | 18 unit test, 14 test API (trước review) |

**Ngoài phạm vi review để sửa**: Offer Engine và ENT-02 (CT-02), API-03 và phần "gỡ mục chờ" của AC-1.7 (CT-07,
D3-04), `pendingOffer` có giá trị (CT-08, D3-03), giao diện (CT-09). Bộ xử lý lỗi chung (`server.js:40-44`),
`demoAuth`, `requireRole` và 16 endpoint hiện có chỉ được kiểm tra là không bị ảnh hưởng (Nguyên tắc I).

**Thứ tự ưu tiên rủi ro**: (1) thông báo lỗi và rò rỉ thông tin kỹ thuật (FR-025, HT-GAP-06); (2) đồng thời và
ánh xạ `23505` (AC-1.4, BR-02); (3) chuẩn hóa mã trong body và query (D3-08, D3-09); (4) ảnh hưởng tới 16 endpoint
và 14 test cũ; (5) khả năng của test trong việc phát hiện lỗi thật.

## 2. Phương pháp

1. Đọc tài liệu đầu vào và quyết định D3-01 đến D3-17; đối chiếu từng AC và từng dòng bảng lỗi của
   `contracts/waiting-list.md` với mã, không dựa vào kết luận của `coding-log.md` và `unit-test-report.md`.
2. Đọc `git diff` của 6 file sửa và toàn bộ 7 file mới.
3. Chạy lại baseline trước khi sửa: `npm test` cho `tests 46`, `pass 46`, `fail 0`; `npm run lint` mã thoát 0.
4. Thăm dò hành vi bằng script tạm đặt ngoài repo (thư mục scratchpad, không commit): lỗi không lường trước qua
   HTTP bằng cách thay hàm repository bằng hàm ném lỗi giống lỗi PostgreSQL (không chạm CSDL); đường dẫn
   `POST /api/waiting-list/1/remove`, đường dẫn API không tồn tại; body JSON sai cú pháp.
5. Kiểm tra `tests/run-serial.js`: chạy dưới pseudo-terminal (reporter spec, 46/46); chạy với bộ file giả gồm một
   test hỏng và một file lỗi nạp module (mã thoát 1, `fail 2`); đo thời điểm bắt đầu, kết thúc của hai file giả
   (file B bắt đầu sau khi file A kết thúc).
6. Kiểm tra đột biến trên bản sao mã ở scratchpad (repo không bị sửa tạm): lặp lại M-01 đến M-05 của
   `unit-test-report.md`, thêm M-06 đến M-10 (mục 3.4).
7. Truy vấn collation của CSDL `medbook` (`en_US.utf8`) để đánh giá thứ tự theo tên chuyên khoa.
8. Với issue được Accept: viết test hồi quy trước, xác nhận test hỏng trên mã cũ (RED), sửa mã, chạy lại (GREEN),
   rồi chạy toàn bộ `npm test` 3 lần và `npm run lint`.

## 3. Kết quả review theo tiêu chí

### 3.1 Tổng hợp

| Tiêu chí | Kết luận | Bằng chứng chính |
| --- | --- | --- |
| Functional correctness | Đạt sau khi sửa RV-01 | AC-1.1 đến AC-1.7 (phần thuộc CT-01) và hợp đồng API-01, API-02 khớp mã và test (mục 3.2) |
| Business Rule compliance | Đạt | BR-02: kiểm tra đầu vào `waitingListService.js:23-38` và chỉ mục `migrate.js:71-73`; BR-03 c: `waitingListService.js:54-58`; BR-04: `created_at default now()` (`migrate.js:65`) và `order by` (`waitingListRepository.js:31`); BR-14: `waitingList.routes.js:10`, `:26` và `waitingListService.js:15-19`; BR-01, BR-13: không gọi Engine (I-14) |
| Tính nhất quán giữa các thành phần | Đạt | Route -> service -> repository; thông báo lỗi trùng nguyên văn hợp đồng; mẫu `entrySelect(where)` giống `slotSelect`, `appointmentSelect` hiện có; sau RV-01, route theo đúng khuôn `catch -> next(error)` của ADR-006 |
| Maintainability, readability | Đạt, có 2 điểm Minor | Hàm ngắn, hằng có tên, chú thích dẫn mã BR, FR, D; RV-05 (chú thích lỗi thời), RV-07 (số lượt truy vấn) |
| Reliability, error handling | Đạt sau khi sửa RV-01 | `23505` chỉ đổi thành 409 khi đúng tên chỉ mục `one_active_entry_per_patient_specialty` (`waitingListService.js:61-63`, `:78-84`); lỗi khác đi qua `toSafeError` thành 500 an toàn, lỗi gốc giữ ở `cause` và được ghi log |
| Security | Đạt sau khi sửa RV-01 | SQL tham số hóa toàn bộ; phân quyền hai lớp; route chỉ đọc 4 trường (không mass assignment); thông báo 4xx không lộ chi tiết kỹ thuật (I-08) |
| Unit Test quality | Đạt, đã lấp 3 khoảng trống | M-01 đến M-05 tái hiện đúng số liệu; M-06 đến M-09 lọt qua 32 test cũ, bị I-15 đến I-17 bắt (mục 3.4) |

### 3.2 Đối chiếu Acceptance Criteria và hợp đồng

| Mục | Mã hiện thực | Test | Kết luận review |
| --- | --- | --- | --- |
| AC-1.1 | `waitingListService.js:66-85`; `waitingListRepository.js:11-33`, `:52-60`; `waitingList.routes.js:10-23` | I-01 (`waitlist.test.js:87`); U-09, U-14 | Đạt: 201, đủ 12 trường của đối tượng Mục chờ (`data-model.md:172`), `createdAt` ISO 8601 UTC do máy chủ ghi; `GET` trả đúng mục |
| AC-1.2 (phần thêm) | `waitingListService.js:47-59` | I-02 (`:115`); U-10; I-16 (`:358`, mã dạng chuỗi chữ số) | Đạt; vế "chỉ khung giờ của bác sĩ Tuấn được coi là phù hợp" thuộc CT-02 |
| AC-1.3 | Chỉ mục theo cặp `(patient_id, specialization_id)` (`migrate.js:71-73`) | I-03 (`:130`) | Đạt |
| AC-1.4 | `waitingListService.js:61-63`, `:78-84` | I-04 (`:144`), I-05 (`:165`, đồng thời); U-11, U-12 | Đạt: trạng thái `[201, 409]`, đúng thông báo, đúng một dòng `active` |
| AC-1.5 | `waitingListService.js:23-29`; `validate.js:16-21` | I-06 (`:180`), I-07 (`:196`); U-02, U-03 | Đạt: thông báo nêu đúng trường, không đổi âm thầm giá trị |
| AC-1.6 | `waitingListService.js:40-59`; `validate.js:25-30` | I-08 (`:206`), I-09 (`:231`), I-17 (`:382`); U-04 đến U-08 | Đạt: 404 hoặc 400 đúng thông báo, không lộ chi tiết kỹ thuật, không tạo dòng |
| AC-1.7 (thêm, xem) | `waitingList.routes.js:10`, `:26`; `waitingListService.js:15-19` | I-10 (`:244`); U-01, U-13 | Đạt; phần "gỡ một mục chờ" thuộc CT-07 (D3-04) |
| API-01, API-02: bảng lỗi | Thông báo nguyên văn `contracts/waiting-list.md:61-68`, `:84` | I-04 đến I-11, I-13 | Đạt |
| API-02: thứ tự | `waitingListRepository.js:31` khớp `contracts/waiting-list.md:81-82` | I-12 (`:265`) | Đạt |
| API-02: bộ lọc | `waitingListService.js:87-109` (D3-09, D3-13) | I-13 (`:289`), I-17; U-15, U-16 | Đạt |
| 401 thiếu `X-Demo-User-Id` | `demoAuth` hiện có | I-11 (`:259`) | Đạt |
| 500 `Lỗi máy chủ` (`contracts/README.md:40`, FR-025) | `waitingList.routes.js:40-45`; `safeError.js:8-13` | I-15 (`:333`); U-17, U-18 | **Không đạt trước khi sửa** (RV-01); đạt sau khi sửa |
| `pendingOffer` | `null as "pendingOffer"` (`waitingListRepository.js:25`) | I-01 | Đúng D3-03, hạn chế đã biết |

### 3.3 Constitution

| Nguyên tắc | Kết luận | Bằng chứng |
| --- | --- | --- |
| I. Không phá hợp đồng đang chạy | Đạt | 14/14 test của `tests/api.test.js` xanh; không file route, service, middleware hiện có nào bị sửa; `required` dùng `isBlank` với cùng điều kiện cũ (`validate.js:12-21`); bộ xử lý lỗi mới chỉ nằm trong router mới, thăm dò cho thấy `GET /api/appointments` vẫn trả nguyên hành vi cũ; `POST /api/waiting-list/1/remove` và đường dẫn lạ vẫn trả 404 `Không tìm thấy API` |
| II. Không thêm dependency runtime | Đạt | `package.json` chỉ có `express`, `pg`; test dùng `node:test`, `node:assert` |
| III. Phân lớp | Đạt | Route không có SQL hay luật nghiệp vụ; service không đụng `req`, `res`; service chỉ gọi repository; repository không quyết định mã HTTP |
| IV. SQL tham số hóa | Đạt | Mọi giá trị qua `$1..$n`; `entrySelect(where)` và `PRIORITY_RANK` chỉ nhận đoạn SQL hằng của chính module (`waitingListRepository.js:4`, `:37`, `:41-49`) |
| V. Đồng thời an toàn | Đạt | Chỉ mục duy nhất từng phần là lớp phòng thủ cuối; CT-01 không có phép chuyển trạng thái nào |
| VI. Luật có mã và nguồn | Đạt sau RV-05 | Chú thích dẫn BR, FR, D; chú thích D3-09 đã cập nhật |
| VII. Tài liệu trước, code sau | Đạt, còn một điểm Minor | Lúc bắt đầu review, `plan.md:49-50` còn ghi "không mock" (RV-06); người sở hữu tài liệu đặc tả đã áp dụng D3-12 trong lúc review (`plan.md:49-53`, chưa commit); chưa ghi runner tuần tự của D3-11 |
| VIII. Test từ tiêu chí chấp nhận | Đạt | Mỗi AC có test trỏ đúng mã; AC-1.4 có test đồng thời (I-05) |

### 3.4 Chất lượng test và kiểm tra đột biến

Đánh giá chung: test khẳng định hành vi quan sát được (mã HTTP, thông báo nguyên văn, có hay không ghi dữ liệu,
thứ tự trả về), không kiểm hàm nội bộ. Các khẳng định đếm số lần gọi repository mock ở unit test là đầu ra ở ranh
giới unit, chấp nhận được (HC3-03). Khoảng trống: nhánh 500 chưa có test qua HTTP, hành vi D3-08 với mã dạng chuỗi
và `doctorId` rỗng hoặc `null` chưa có test, giới hạn số nguyên chưa có test.

Mỗi đột biến được áp dụng trên bản sao mã, chạy riêng `tests/waitlist.unit.test.js` và `tests/waitlist.test.js`:

| Mã | Đột biến | Unit test hỏng | Test API hỏng | Test bắt được | Nhận xét |
| --- | --- | ---: | ---: | --- | --- |
| M-01 | Bỏ đổi `23505` thành 409 | 1 | 2 | U-11; I-04, I-05 | Khớp `unit-test-report.md` |
| M-02 | Bỏ kiểm tra mức ưu tiên | 1 | 1 | U-03; I-07 | Khớp |
| M-03 | Bỏ kiểm tra bác sĩ thuộc chuyên khoa | 1 | 1 | U-07; I-09 | Khớp |
| M-04 | Bỏ `assertStaff` ở service | 2 | 0 | U-01, U-13 | Khớp; route vẫn chặn bằng `requireRole` |
| M-05 | Đổi trạng thái mặc định của API-02 | 2 | 5 | U-14, U-16; I-01, I-03, I-04, I-12, I-13 | Khớp |
| M-06 | `doctorId: null` bị coi là có chỉ định bác sĩ (trả 404) | 0 | 1 | Chỉ I-16 (mới) | Lọt qua 32 test cũ (RV-03) |
| M-07 | Bỏ giới hạn `POSTGRES_INT_MAX` | 0 | 1 | Chỉ I-17 (mới) | Lọt qua 32 test cũ; mã 2147483648 làm API-01 và API-02 trả 500 thay vì 404 và `[]` (RV-04) |
| M-08 | So sánh bác sĩ với `specializationId` thô dạng chuỗi | 0 | 1 | Chỉ I-16 (mới) | Lọt qua 32 test cũ; `"1"` khác `1` nên trả nhầm 400 (RV-03) |
| M-09 | Bỏ bộ xử lý lỗi của router (trở lại mã trước khi sửa) | 0 | 1 | Chỉ I-15 (mới) | Chính là RV-01 |
| M-10 | Đổi mọi `23505` thành 409, không xét tên chỉ mục | 1 | 0 | U-12 | Lớp unit cần thiết cho phần ánh xạ lỗi |

## 4. Danh sách issue (AI đề xuất)

| ID | Vị trí | Mức độ | Vấn đề | Tác động | Đề xuất cải thiện |
| --- | --- | --- | --- | --- | --- |
| RV-01 | `src/routes/waitingList.routes.js:10`, `:26` (trước khi sửa: `demoAuth` đứng trước `try`, lỗi của nó không qua `toSafeError`); `src/middleware/demoAuth.js:7-8`; `server.js:40-44` | **Major** | Khi `demoAuth` gặp lỗi không lường trước (ví dụ CSDL mất kết nối lúc tra người dùng), lỗi đi thẳng tới bộ xử lý lỗi chung và API-01, API-02 trả nguyên văn thông báo kỹ thuật. Thăm dò thực tế: `500 {"error":"connect ECONNREFUSED 127.0.0.1:55432"}` cho cả `GET` và `POST` | Vi phạm FR-025, `contracts/README.md:40` và ràng buộc "Thông báo lỗi" của constitution (HT-GAP-06 không được nhân rộng sang endpoint mới); lộ địa chỉ, cổng CSDL nội bộ | Thêm bộ xử lý lỗi cấp router trong `waitingList.routes.js` đưa mọi lỗi của router qua `toSafeError`; route chỉ gọi `next(error)`; không sửa `demoAuth` hay `server.js` |
| RV-02 | `tests/waitlist.test.js` (trước khi sửa); `unit-test-report.md` mục 5 | Minor | Nhánh 500 của FR-025 chỉ được kiểm ở unit test của `toSafeError`, không có test qua HTTP | Lỗi RV-01 lọt qua 46 test; độ phủ nhánh của `safeError.js` qua test API chỉ 66.67% | Test API giả lập lỗi CSDL ở repository và ở `demoAuth`, khẳng định body đúng `{ "error": "Lỗi máy chủ" }` và lỗi gốc vẫn được ghi log |
| RV-03 | `src/services/waitingListService.js:30-35`, `:56`; test | Minor | Hành vi đã chốt ở D3-08 và A-03 chưa có test: mã dạng chuỗi chữ số (`"1"`) được chấp nhận; `doctorId` rỗng hoặc `null` (hợp đồng ghi rõ "số nguyên hoặc `null`") là không chỉ định bác sĩ | M-06, M-08 lọt qua toàn bộ 32 test cũ: một thay đổi nhỏ có thể làm giao diện gửi `doctorId: null` nhận 404, hoặc mã dạng chuỗi nhận 400 sai | Thêm test API cho ba trường hợp trên |
| RV-04 | `src/utils/validate.js:29` | Minor | Giới hạn `POSTGRES_INT_MAX` chưa có test (đã nêu ở `unit-test-report.md` mục 5) | M-07 lọt qua 32 test cũ; khi mất giới hạn, mã lớn hơn 2147483647 tới PostgreSQL và cả hai endpoint trả 500 thay vì 404 (D3-08) và `[]` (D3-09) | Thêm test API cho `patientId`, `specializationId`, `doctorId` và bộ lọc API-02 với mã 2147483648 |
| RV-05 | `src/services/waitingListService.js:102` | Minor | Chú thích còn ghi "(Cần xác nhận)" dù D3-09 đã quyết | Người bảo trì hiểu nhầm hành vi chưa chốt (Nguyên tắc VI) | Sửa chú thích, dẫn D3-09 |
| RV-06 | `specs/001-waiting-list/plan.md:49-50` (lúc bắt đầu review) | Minor | Dòng Testing ghi "test tích hợp ... không mock" và chạy `node --test`, trong khi D3-12 (unit test có repository giả lập) và D3-11 (runner tuần tự) đã quyết và mã đã theo | Tài liệu lệch mã (Nguyên tắc VII); `doc/specs/waitlist-feature.md` L-05 đã ghi nhận lệch này | Sửa dòng Testing của `plan.md` theo D3-11, D3-12 |
| RV-07 | `src/services/waitingListService.js:47-59`; `src/repositories/waitingListRepository.js:56-64` | Minor | Mỗi lần gọi API-01 tốn 5 lượt truy vấn tuần tự (3 kiểm tra tồn tại, 1 chèn, 1 đọc lại) | Độ trễ cao hơn cần thiết; không ảnh hưởng tính đúng (khóa ngoại vẫn chặn, không có endpoint xóa bệnh nhân, chuyên khoa, bác sĩ) | Gộp chèn và đọc lại bằng `insert ... returning` trong một CTE; gộp kiểm tra tồn tại |
| RV-08 | `server.js:15`, `:40-44`; `src/middleware/demoAuth.js:7-8` | Minor | Ngoài router mới: 16 endpoint hiện có vẫn trả nguyên văn thông báo PostgreSQL ở lỗi 500 (HT-GAP-06); body JSON sai cú pháp trả 400 thông báo tiếng Anh cho mọi endpoint, kể cả API-01 (D3-17) | FR-025 chưa đạt ở mức toàn hệ thống | Sửa bộ xử lý lỗi chung và lỗi của `express.json()` ở một task riêng |
| RV-09 | `src/repositories/waitingListRepository.js:45-53`; `contracts/waiting-list.md:72-86` | Minor | API-02 không phân trang, không giới hạn số dòng | Mục `fulfilled`, `removed` tích lũy làm phản hồi lớn dần | Thêm `limit`, `page` vào hợp đồng API-02 rồi mới hiện thực |
| RV-10 | `src/services/waitingListService.js:66-85`; `development-context.md` mục 7 ("Ba lớp bảo vệ trùng lặp"), R1 | Minor | Development Context dự kiến kiểm tra trùng ở service trước khi chèn; mã chỉ dựa vào chỉ mục và `23505` | Đề xuất rà soát: thêm lại kiểm tra trước để có "lớp thứ ba" | Thêm `select` kiểm tra trùng trước khi chèn |

Không phát hiện issue **Critical**.

## 5. Human decision cho từng issue (AI đề xuất, nhóm đã xác nhận ngày 2026-12-09)

| Issue | Mã | Quyết định | Lý do | Trạng thái |
| --- | --- | --- | --- | --- |
| RV-01 | RD-01 | **Accept** | Major, trong phạm vi CT-01 (chỉ sửa route mới), không đổi hợp đồng: hợp đồng đã yêu cầu 500 `Lỗi máy chủ` (`contracts/README.md:40`); đúng hướng R5 của `development-context.md` (không sửa `server.js`) | Đã sửa (mục 6); nhóm đã xác nhận |
| RV-02 | RD-02 | **Adjust** | Chấp nhận lấp khoảng trống, nhưng điều chỉnh cách làm: dùng một test API (I-15) làm test hồi quy chung cho RV-01, không thêm unit test riêng vì U-17, U-18 đã phủ `toSafeError` | Đã sửa; chờ xác nhận |
| RV-03 | RD-03 | **Accept** | Minor, chỉ thêm test, nhỏ và an toàn; bảo vệ D3-08 và hợp đồng `doctorId` "số nguyên hoặc `null`" | Đã sửa; chờ xác nhận |
| RV-04 | RD-04 | **Accept** | Minor, chỉ thêm test, nhỏ và an toàn; bảo vệ D3-08, D3-09 | Đã sửa; chờ xác nhận |
| RV-05 | RD-05 | **Accept** | Minor, chỉ sửa chú thích, không đổi hành vi | Đã sửa; chờ xác nhận |
| RV-06 | RD-06 | **Accept** (D3-12 và D3-11 đều đã xong; dòng D3-11 bổ sung vào `plan.md` ngày 2026-12-09) | Thực hiện D3-11, D3-12 đã quyết, không phải quyết định mới. Review không ghi vào `specs/001-waiting-list/plan.md` (tài liệu đặc tả nằm ngoài tập file của code review, lần ghi không được cấp quyền). Trong lúc review, người sở hữu tài liệu đặc tả đã sửa dòng Testing theo D3-12 (`plan.md:49-53`, chưa commit): test tích hợp vẫn bắt buộc, unit test với repository giả lập được phép. Câu về runner tuần tự `tests/run-serial.js` (D3-11) đã bổ sung ngày 2026-12-09 | Đã đóng; nhóm đã xác nhận |
| RV-07 | RD-07 | **Tech debt** | Minor, không ảnh hưởng tính đúng; đổi dạng SQL ở bước cuối làm tăng rủi ro nhiều hơn lợi ích ở quy mô demo | Không sửa; ghi backlog |
| RV-08 | RD-08 | **Defer** | Sửa bộ xử lý lỗi chung hoặc `express.json()` làm đổi hành vi của 16 endpoint hiện có (Nguyên tắc I); phần JSON sai cú pháp đã được quyết ở D3-17 (không mở lại) | Không sửa; backlog, báo cho QA |
| RV-09 | RD-09 | **Defer** | Cần đổi hợp đồng API-02 trước (Nguyên tắc VII); vượt phạm vi CT-01 | Không sửa; backlog |
| RV-10 | RD-10 | **Reject** | Đã quyết ở D3-15 (không mở lại): kiểm tra trước không khóa được dòng chưa tồn tại nên không đóng được khe hở đồng thời; chỉ mục cho cùng thông báo 409 ở cả trường hợp tuần tự (I-04) và đồng thời (I-05); thêm truy vấn chỉ lặp logic và trái tinh thần "không đọc rồi mới ghi" (Nguyên tắc V) | Không sửa |

## 6. Issue đã xử lý

| Issue | Thay đổi | Vị trí sau sửa | Test hồi quy | Bằng chứng |
| --- | --- | --- | --- | --- |
| RV-01 | Bộ xử lý lỗi cấp router `router.use((error, _req, _res, next) => next(toSafeError(error)))`; hai route đổi `next(toSafeError(error))` thành `next(error)` để lỗi chỉ được chuyển đổi một lần | `src/routes/waitingList.routes.js:21`, `:36`, `:40-45` | I-15 `FR-025 unexpected errors on the waiting list return 500 Lỗi máy chủ without technical details` (`tests/waitlist.test.js:333`) | RED: trước khi sửa, I-15 hỏng (`tests 17`, `fail 1`); GREEN: sau khi sửa `tests 17`, `pass 17`. Thăm dò: `GET` và `POST` với `demoAuth` lỗi trả `500 {"error":"Lỗi máy chủ"}`; `GET /api/appointments` vẫn như cũ (không đổi 16 endpoint) |
| RV-02 | Như RV-01: test API giả lập lỗi ở repository và ở `demoAuth`, kiểm tra log vẫn giữ lỗi gốc ở `cause` | `tests/waitlist.test.js:333-356` | I-15 | Độ phủ `safeError.js` qua test API: 100.00 / 100.00 / 100.00 (trước: 80.00 / 66.67 / 100.00) |
| RV-03 | Test mới: `patientId`, `specializationId`, `doctorId` dạng chuỗi chữ số được chấp nhận và trả về dạng số; `doctorId: null` và `""` là không chỉ định bác sĩ | `tests/waitlist.test.js:358-380` | I-16 `D3-08 A-03 digit-string ids are accepted and an empty or null doctorId means no doctor` | M-06, M-08 bị I-16 bắt |
| RV-04 | Test mới: mã 2147483648 ở ba trường của API-01 trả 404 đúng thông báo, không tạo dòng; ở bộ lọc API-02 trả 200 `[]` | `tests/waitlist.test.js:382-401` | I-17 `D3-08 D3-09 an id beyond the integer range is treated as not found, never as a server error` | M-07 bị I-17 bắt |
| RV-05 | Chú thích dẫn D3-09 thay cho "(Cần xác nhận)" | `src/services/waitingListService.js:102` | Không cần (chỉ chú thích) | `npm run lint` sạch |

Khai báo dùng riêng cho I-15 đến I-17 (`userRepository`, `waitingListRepository`, `OUT_OF_RANGE_ID`,
`SERVER_ERROR_MESSAGE`) đặt ở `tests/waitlist.test.js:323-331`, ngay trước các test mới, để số dòng của I-01 đến
I-14 giữ nguyên. Không test nào bị xóa hay làm yếu; `tests/api.test.js` và `tests/waitlist.unit.test.js` không sửa.

## 7. Issue chưa xử lý

| Issue | Quyết định | Việc cần làm | Ai, khi nào |
| --- | --- | --- | --- |
| RV-06 | Accept, phần D3-11 còn mở | Phần D3-12 đã có ở `plan.md:49-53` (người sở hữu tài liệu đặc tả sửa, chưa commit). Còn lại: bổ sung vào dòng Testing rằng `npm test` chạy tuần tự từng file bằng `tests/run-serial.js` vì các file dùng chung một CSDL (D3-11) | Nhóm hoặc người sở hữu tài liệu đặc tả, trước khi đóng CT-01; không chặn QA vì không đổi hành vi |
| RV-07 | Tech debt | Gộp truy vấn của API-01 | Backlog, xem lại khi có số liệu tải |
| RV-08 | Defer | Task riêng cho bộ xử lý lỗi chung (HT-GAP-06) và lỗi JSON sai cú pháp (D3-17, FR-025) | Backlog dự án; QA cần biết (Known Issue) |
| RV-09 | Defer | Bổ sung phân trang vào hợp đồng API-02 rồi hiện thực | Backlog, cùng CT-08 |
| RV-10 | Reject | Không làm | - |

**Tài liệu khác cần cập nhật theo kết quả review** (không sửa trong bước này vì thuộc người sở hữu khác):
`coding-log.md` mục 3, 4 (vị trí FR-025 nay là `waitingList.routes.js:40-45`; route gọi `next(error)` ở `:21`,
`:36`) và `unit-test-report.md` mục 2.2, 3, 5, 7 (thêm I-15 đến I-17; tổng số test là 49; nhánh 500 qua HTTP đã có
test; độ phủ `safeError.js` qua test API là 100%).

## 8. Kết quả chạy lại Unit Tests và API tests

| Lệnh | Thời điểm | Kết quả |
| --- | --- | --- |
| `npm test` | Trước review (baseline) | `tests 46`, `pass 46`, `fail 0`, mã thoát 0 |
| `node --test tests/waitlist.test.js` | Sau khi thêm I-15 đến I-17, trước khi sửa RV-01 | `tests 17`, `pass 16`, `fail 1` (I-15, đúng kỳ vọng RED) |
| `node --test tests/waitlist.test.js` | Sau khi sửa RV-01 | `tests 17`, `pass 17`, `fail 0` |
| `npm test` (3 lần liên tiếp) | Trạng thái cuối | Cả 3 lần: `tests 49`, `suites 0`, `pass 49`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, mã thoát 0; `duration_ms` 847.99, 899.90, 1033.55 |
| Phân rã 49 test | Trạng thái cuối | `tests/api.test.js` 14/14; `tests/waitlist.test.js` 17/17; `tests/waitlist.unit.test.js` 18/18 |
| `npm run lint` | Trạng thái cuối | `eslint .` không báo lỗi, mã thoát 0 |
| `node --test --experimental-test-coverage tests/waitlist.test.js` | Trạng thái cuối | `waitingList.routes.js` 100.00 / 100.00 / 100.00; `safeError.js` 100.00 / 100.00 / 100.00; `validate.js` 100.00 / 93.75 / 100.00; `waitingListRepository.js` 100.00 / 90.00 / 100.00; `waitingListService.js` 96.40 / 94.44 / 100.00 (dòng 17-18, 83-84 đã phủ ở unit test) |

Không phát sinh regression: 14 test cũ giữ nguyên tên và kết quả (`health endpoint is ready` đến `staff can update
slot status`); 32 test của CT-01 trước review vẫn đạt.

## 9. Rủi ro còn lại

| Mã | Rủi ro | Mức | Ghi chú cho QA |
| --- | --- | --- | --- |
| RR-01 | `pendingOffer` luôn `null` | Đã biết | D3-03; đủ trường ở CT-08 |
| RR-02 | Thêm mục chờ không xét lại các slot đang trống; bệnh nhân vừa thêm chỉ được xét ở lần kích hoạt kế tiếp | Đã biết | D3-06, BR-01, BR-13 |
| RR-03 | `specializationId` không hợp lệ ở API-02 trả 200 `[]`, không báo lỗi | Đã biết | D3-09 |
| RR-04 | Body JSON sai cú pháp trả 400 thông báo tiếng Anh; 16 endpoint cũ vẫn lộ thông báo PostgreSQL ở lỗi 500 | Đã biết | D3-17, RV-08 |
| RR-05 | Phần "gỡ một mục chờ" của AC-1.7 và API-03 chưa có: `POST /api/waiting-list/:id/remove` trả 404 `Không tìm thấy API` | Đã biết | D3-04, CT-07 |
| RR-06 | Kiểm tra tồn tại rồi mới chèn (không giao dịch): nếu tham chiếu bị xóa giữa hai bước, khóa ngoại chặn và trả 500 `Lỗi máy chủ` thay vì 404 | Thấp | Hiện không có endpoint xóa bệnh nhân, chuyên khoa, bác sĩ |
| RR-07 | Thứ tự theo tên chuyên khoa phụ thuộc collation `en_US.utf8` của CSDL | Đã xử lý | Nhóm chọn D3-22 (b) ngày 2026-12-09: truy vấn dùng `collate "vi-x-icu"`, có test I-18. Rủi ro còn lại: CSDL triển khai phải có ICU |
| RR-08 | Xác thực demo qua `X-Demo-User-Id` giả mạo được | Chấp nhận | Constitution, HT-GAP-12 |
| RR-09 | `npm test` xóa dữ liệu của CSDL phát triển; chạy tuần tự làm tăng thời gian chạy khi số file tăng | Thấp | HT-GAP-14, D3-11 |
| RR-10 | `plan.md` chưa ghi cách chạy test tuần tự (D3-11) cho đến khi phần còn lại của RV-06 được áp dụng | Thấp | Không đổi hành vi |

## 10. Nhận xét về các quyết định đã chốt (không mở lại)

| Quyết định | Nhận xét của review |
| --- | --- |
| D3-07, D3-16 | Hợp lý: hàm mới chỉ thêm, không đổi hàm cũ; `findPatientById` nằm trong `waitingListRepository` có thể chuyển sang repository bệnh nhân khi dự án có thành phần đó |
| D3-08 | Hiện thực chặt hơn mức tối thiểu: `"01"` cũng bị coi là không hợp lệ (U-08). Nhất quán với quy ước `:id` của `contracts/README.md:37-38`; nay có I-16, I-17 bảo vệ |
| D3-09 | Trả `[]` không lộ lỗi của client nhưng có thể che lỗi gõ mã ở giao diện; đã ghi cho QA (RR-03) |
| D3-10, D3-13, D3-14 | Khớp mã và test (U-15, I-13; thứ tự kiểm tra ở `waitingListService.js:23-59`) |
| D3-11 | Runner đã được kiểm độc lập: chạy tuần tự thật, mã thoát 1 khi có test hỏng hoặc file lỗi nạp, reporter spec trên terminal và TAP khi pipe |
| D3-12 | Đã được áp dụng vào `plan.md:49-53` trong lúc review (chưa commit); D3-11 chưa được ghi ở đó (RV-06) |
| D3-15 | Đúng; M-01 và M-10 cho thấy cả nhánh 409 lẫn điều kiện tên chỉ mục đều được test bảo vệ |
| D3-17 | Giữ nguyên; xem RV-08 |

## 11. Human checkpoint

| Câu hỏi | Kết luận đề xuất | Quyết định và căn cứ |
| --- | --- | --- |
| **HC4-01** Code có thực hiện đúng coding task, Business Rules và Acceptance Criteria không? | Đạt sau khi sửa RV-01 | AC-1.1 đến AC-1.7 (phần thuộc CT-01), BR-02, BR-03 c, BR-04, BR-14, BR-01, BR-13 có mã và test (mục 3.2); trước khi sửa, đường 500 của API-01, API-02 vi phạm FR-025 (RV-01). **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC4-02** Có vấn đề nào có thể gây lỗi, khó bảo trì hoặc ảnh hưởng đến chức năng hiện có không? | Có một vấn đề Major đã sửa; không ảnh hưởng chức năng hiện có | RV-01 (Major) đã sửa; RV-07 là Tech debt; 16 endpoint và 14 test cũ không đổi (Nguyên tắc I, mục 3.3). **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC4-03** Unit Tests có đủ để phát hiện các lỗi quan trọng không? | Đủ sau khi bổ sung | Trước review: 5/5 đột biến cũ bị bắt nhưng M-06 đến M-09 lọt qua 32 test; sau review: cả 10 đột biến đều bị ít nhất một test bắt (mục 3.4). **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC4-04** Đề xuất nào của AI nên được chấp nhận, điều chỉnh hoặc từ chối? | Theo mục 5 | Accept: RV-01, RV-03, RV-04, RV-05, RV-06 (phần D3-12 xong, phần D3-11 còn mở); Adjust: RV-02; Tech debt: RV-07; Defer: RV-08, RV-09; Reject: RV-10. **Đã xác nhận** RD-01 đến RD-10 (nhóm, 2026-12-09) |
| **HC4-05** Sau khi cải thiện, code đã sẵn sàng để bàn giao sang QA chưa? | Sẵn sàng | 49/49 test đạt 3 lần liên tiếp, lint sạch, không còn issue Critical hoặc Major chưa xử lý; phần còn lại của RV-06 là một câu tài liệu, không chặn QA. Chuyển sang Bước 5 (`development-handoff.md`). **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC4-06** AI phát hiện được vấn đề nào có giá trị nhất? | RV-01 | Lỗi rò rỉ thông tin chỉ lộ ra khi CSDL gặp sự cố, không có test nào phủ; được chứng minh bằng thăm dò thực tế và test RED trước khi sửa. Thứ hai là RV-03, RV-04: ba đột biến thực tế lọt qua toàn bộ test cũ |
| **HC4-07** Có đề xuất nào của AI không phù hợp? Vì sao? | Có: RV-10, RV-08, RV-09 | RV-10 trái D3-15 và Nguyên tắc V (kiểm tra trước không khóa được dòng chưa tồn tại); RV-08 đổi hành vi 16 endpoint (Nguyên tắc I) và đụng D3-17 đã quyết; RV-09 cần đổi hợp đồng trước (Nguyên tắc VII). RV-07 hợp lý nhưng không đáng rủi ro ở bước cuối |
| **HC4-08** Human đã phải đưa ra những quyết định nào? | RD-01 đến RD-10 | Xác nhận quy tắc quyết định của bước này; xác nhận từng RD; xác nhận bản sửa `plan.md:49-53` theo D3-12 và quyết định ai bổ sung phần D3-11 (RD-06); xác nhận giữ D3-07 đến D3-17 như mục 10. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HC4-09** Code và Unit Tests đã đủ sẵn sàng để bàn giao sang QA chưa? | Sẵn sàng, kèm Known Issues | Như HC4-05; Known Issues RR-01 đến RR-10 chuyển vào `development-handoff.md`. **Đã xác nhận** (nhóm, 2026-12-09) |
