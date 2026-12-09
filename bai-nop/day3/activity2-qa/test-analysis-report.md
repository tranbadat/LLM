# Test Analysis Report - CT-01 "Thêm và xem danh sách chờ"

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 2 - Bước 3: AI-Assisted Test Analysis |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-09 |
| Đầu vào | QA Artifacts: `test-execution-report.md` (mục 1 đến 9 là lần chạy đầu; mục 10 là số liệu cuối sau khi sửa DF-01), `qa-context.md`. Business Context: `doc/specs/waitlist-feature.md` (FR, BR, AC-1.1 đến AC-1.7, NFR), `specs/001-waiting-list/spec.md`, `contracts/README.md`, `contracts/waiting-list.md`. Development Package: `development-handoff.md` (KI-01 đến KI-14, HD5-01), `api-specification.md`, `review-report.md`, `unit-test-report.md`, `human-decisions.md`. Source Code liên quan: `src/services/authService.js`, `src/utils/validate.js`, `src/middleware/demoAuth.js`, `src/repositories/userRepository.js`, `src/routes/*.routes.js`, `server.js`; test QA `tests/waitlist.qa.test.js`, `tests/qa/*.js` |
| Đầu ra | File này: phân tích kết quả kiểm thử, defects, ảnh hưởng, nguyên nhân, đề xuất kiểm thử hồi quy `RT-01` đến `RT-05`, vấn đề mở; đầu vào của Bước 4 (`qa-assessment.md`) |
| Bước kế tiếp | Activity 2 - Bước 4: QA Assessment |

**Quy ước**

- Mục 1 đến 6 là **AI đề xuất** (AI đóng vai QA Lead: đọc kết quả, đọc mã, thăm dò bổ sung trên CSDL tạm). Mục 7 là
  **Human Decision**. Điểm không có nguồn được ghi **Cần xác nhận**.
- Mã mới: `DF-04` (quan sát mới khi phân tích, nối tiếp DF-01 đến DF-03), `RT-xx` (test hồi quy đề xuất), `OI-xx` (vấn
  đề mở), `IC-xx` (điểm không nhất quán giữa tài liệu và mã), `HQ3-xx` (Human Decision Bước 3); quyết định đề xuất
  `D3-29`, `D3-30`. Các mã `TS`, `DF`, `QS`, `QR`, `QQ`, `KI`, `U`, `I`, `D3` giữ nguyên nguồn.
- Phiên bản phân tích: nhánh `feature/waitlist`, HEAD `de48ace` cộng thay đổi chưa commit của D3-27 (`authService.js`,
  `validate.js`) và các file test QA chưa commit. Số dòng `file:dòng` tính trên cây làm việc này.
- Mức độ theo thang của workbook (Critical, High, Medium, Low); quy đổi từ thang Critical, Major, Minor của Bước 2
  (`review-report.md:22-24`) ở mục 2.1.
- Theo prompt, bước này **không** đưa ra kết luận Release Readiness.

**Prompt đã dùng** (prompt gợi ý của workbook, điền đầu vào cụ thể)

```text
Bạn là một QA Lead chịu trách nhiệm phân tích kết quả kiểm thử của feature.
Dựa trên:
- Test Execution Report (bai-nop/day3/activity2-qa/test-execution-report.md: TS-01..TS-30, DF-01..DF-03;
  mục 10 là kết quả sau khi sửa DF-01 theo D3-27)
- Business Context (FR-001..FR-004, FR-022, FR-025, FR-030; BR-01, BR-02, BR-03 c, BR-04, BR-13, BR-14;
  AC-1.1..AC-1.7; NFR-01, NFR-06; contracts/README.md, contracts/waiting-list.md)
- Development Package (development-handoff.md: KI-01..KI-14, HD5-01; api-specification.md; Source Code liên quan:
  authService.js, validate.js, demoAuth.js, userRepository.js, các file route, server.js)
Hãy phân tích kết quả kiểm thử.
Nếu phát hiện defects, hãy:
- Phân loại mức độ ảnh hưởng (Critical, High, Medium hoặc Low).
- Xác định Business Rule hoặc Acceptance Criteria bị ảnh hưởng.
- Đề xuất nguyên nhân có thể xảy ra.
- Đề xuất hướng xử lý và Regression Tests cần thực hiện sau khi sửa.
Nếu không phát hiện defects, hãy tóm tắt các bằng chứng cho thấy feature đã đáp ứng phạm vi kiểm thử.
Không đưa ra kết luận Release Readiness ở bước này.
```

**Trả lời năm câu hỏi của workbook**

| Câu hỏi | Trả lời ngắn | Mục |
| --- | --- | --- |
| Những test nào đã Pass hoặc Fail? | Lần đầu 28/30 kịch bản Pass, TS-05 và TS-29 Fail; sau khi sửa DF-01: 30/30 Pass, `npm test` 63/63 | 1 |
| Có defect nào được phát hiện không? | Một Defect (DF-01, Medium, đã sửa); một Known Issue (DF-03, Low); hai Anomaly (DF-02 không cần sửa; DF-04 mới, Low) | 2 |
| Defect ảnh hưởng BR hoặc AC nào? | DF-01 lệch hợp đồng 401 (`contracts/README.md:34-35`), không chạm AC-1.1 đến AC-1.7 hay BR-02, BR-04, BR-14; DF-03 lệch FR-025 (đã chấp nhận); DF-04 chạm NFR-01 ở một giá trị | 3 |
| Nguyên nhân có thể là gì? | DF-01: header được đọc bằng `parseInt` mà không kiểm giới hạn kiểu `integer` của cột `users.id`; DF-04: điều kiện sửa đối xứng trong khi kiểu `integer` không đối xứng | 4 |
| Có cần bổ sung Regression Tests không? | Có: TS-05 đã là test hồi quy trong `npm test`; đề xuất thêm RT-01 đến RT-05, trọng tâm là endpoint cũ dùng chung `demoAuth` | 5 |

---

## 1. Test Execution Summary

| Lần chạy | Phiên bản | Integration (TS-01 đến TS-13) | API black-box (TS-14 đến TS-30) | `npm test` | Lint | Nguồn |
| --- | --- | --- | --- | --- | --- | --- |
| Lần đầu | `de48ace` | 12/13 (TS-05 Fail) | 16/17 (TS-29 Fail): pha chính 15/16, sau khởi động lại 1/1 | 62/63, giống nhau qua 3 lần, mã thoát 1 | Mã thoát 0 | `test-execution-report.md:159-227` |
| Sau khi sửa DF-01 | `de48ace` + thay đổi D3-27 (chưa commit) | 13/13 | 17/17: pha chính 16/16, sau khởi động lại 1/1; log máy chủ không có dòng lỗi | 63/63, giống nhau qua 3 lần | Mã thoát 0 | `test-execution-report.md:319-331` |
| Kiểm chứng lại khi phân tích | Như trên; CSDL tạm `medbook_qa2` (đã xóa) | Gồm trong `npm test` | Không chạy lại | `# tests 63`, `# pass 63`, `# fail 0`; TS-05 là `ok 19` | `ESLint: No issues found` | Bước 3 |

- Phân rã 63 test: 14 test cũ (`tests/api.test.js`), 18 unit test U-01 đến U-18, 18 test API I-01 đến I-18, 13 test QA
  TS-01 đến TS-13 (`test-execution-report.md:325`).
- Pass ở cả hai lần: TS-01 đến TS-04, TS-06 đến TS-28, TS-30 (28 kịch bản). Fail ở lần đầu, Pass sau khi sửa: TS-05,
  TS-29, cùng nguyên nhân DF-01. Không có kịch bản chập chờn.
- Thăm dò bổ sung của Bước 3 (máy chủ trong tiến trình, CSDL tạm): 8 giá trị header x 4 endpoint (`/api/me`,
  `/api/specializations`, `/api/appointments`, `/api/waiting-list`), 0 lần ghi log lỗi; kết quả dùng ở mục 3.2.

## 2. Defects Identified

### 2.1 Quy đổi thang mức độ (AI đề xuất)

| Mức (workbook) | Tiêu chí áp dụng cho CT-01 | Tương ứng thang Bước 2 (`review-report.md:22-24`) |
| --- | --- | --- |
| Critical | Sai chức năng chính, mất hoặc lộ dữ liệu, lỗ hổng bảo mật nghiêm trọng; chặn chuyển bước | Critical |
| High | Vi phạm FR, AC hoặc hợp đồng và chạm luật cốt lõi (BR-02, BR-04, BR-14, AC-1.1 đến AC-1.7), hoặc xảy ra trong luồng sử dụng bình thường | Major |
| Medium | Vi phạm hợp đồng hoặc FR chỉ ở đầu vào bất thường, ngoài AC; không đổi, không lộ dữ liệu; client vẫn nhận lỗi, chỉ sai mã hoặc thông báo | Major |
| Low | Không làm sai hành vi theo tài liệu, hoặc lệch đã được Human chấp nhận (Known Issue); vấn đề tài liệu, thông báo | Minor |
| Không áp dụng | Anomaly không trái tài liệu nào | Không áp dụng |

### 2.2 Danh sách defect và hành vi bất thường

| Mã | Phân loại | Bước 2 | Mức (workbook) | Trạng thái | Mô tả | Bằng chứng |
| --- | --- | --- | --- | --- | --- | --- |
| DF-01 | Defect | Major (sửa từ Minor, IC-01) | **Medium** | Đã sửa, đã kiểm lại | `X-Demo-User-Id` ngoài giới hạn `integer` (ví dụ `2147483648`) trả 500 thay vì 401 trên API-01, API-02 | TS-05, TS-29 Fail lần đầu; log `22003` (`test-execution-report.md:201-205`); Pass sau khi sửa |
| DF-02 | Anomaly | Không áp dụng | Không áp dụng | Không sửa | `id` có khoảng trống sau các lần chèn bị 409 | `id = 3` của Nam, `last_value = 4` (`test-execution-report.md:208-209`, `:234`) |
| DF-03 | Known Issue (KI-04, D3-17, D3-24) | Minor (đã chấp nhận) | **Low** | Backlog | Lỗi của `express.json()` trả thông báo tiếng Anh; `charset=utf-16` trả 400 kèm đoạn body bị giải mã sai | TS-26; `test-execution-report.md:188-197`, `:235` |
| DF-04 | Anomaly (mới, từ đọc mã bản sửa) | Chưa có | **Low** | Đã sửa theo D3-29 (b), RT-02, RT-03 đạt | Header `-2147483648` (cận dưới hợp lệ của `integer`) đổi từ 401 `Không tìm thấy tài khoản demo` sang 401 `Tài khoản demo không hợp lệ` trên mọi endpoint dùng `demoAuth`; mã HTTP không đổi | `authService.js:38`; thăm dò Bước 3: `findPublicById(-2147483648)` trả `null`, không lỗi (`userRepository.js:9-12`), còn `findPublicById(2147483648)` báo `22003` |

### 2.3 DF-01 qua hai trạng thái

| Trạng thái | Nội dung | Bằng chứng |
| --- | --- | --- |
| Phát hiện | GET và POST `/api/waiting-list` với header `2147483648`: `500 {"error":"Lỗi máy chủ"}`; không lộ chi tiết (nhờ RV-01), không tạo mục; chuỗi gọi `userRepository.js:10` <- `authService.js:39` (bản cũ) <- `demoAuth.js:5` | `test-execution-report.md:103`, `:132`, `:199-205`; 3 lần `npm test` 62/63 |
| Xác định phạm vi | `2147483648`, `-2147483649` trả 500; `-5` trả 401; `GET /api/me` trả 500 kèm nguyên văn thông báo PostgreSQL | `test-execution-report.md:246-247`, `:323` |
| Quyết định | D3-27 (a) sửa ngay (khác đề xuất (b) của AI); D3-28 (a) giữ TS-05 trong `npm test` | `test-execution-report.md:298-299`, `:316-317` |
| RED | TS-05 hỏng, log `22003` 4 lần (2 giá trị x GET, POST) | `test-execution-report.md:324` |
| Sửa | `authService.js:35-40`: mã có giá trị tuyệt đối lớn hơn `POSTGRES_INT_MAX` trả 401 `Tài khoản demo không hợp lệ`; `validate.js:4`, `:32` xuất hằng có sẵn | `git diff --stat`: 2 file mã, 5 dòng thêm, 3 dòng xóa |
| GREEN | `npm test` 63/63 x 3; lint mã thoát 0; black-box 16/16 và 1/1; log không có dòng lỗi | `test-execution-report.md:325-327` |
| Kiểm chứng lại (Bước 3) | `npm test` 63/63; header `2147483648`, `-2147483649`, `99999999999999999999` trả 401 `Tài khoản demo không hợp lệ` trên cả 4 endpoint thăm dò, 0 log lỗi | Mục 1 |

**Nhận định**: DF-01 đã đóng về hành vi (Closed, đã kiểm lại). TS-05 (`tests/waitlist.qa.test.js:212`) là test hồi quy
tự động; TS-29 (`tests/qa/waitlist-api-smoke.js:287`) là bằng chứng trên máy chủ thật nhưng chạy tay.

## 3. Impact Assessment

### 3.1 Business Rules, Acceptance Criteria và yêu cầu bị ảnh hưởng

| Mã | Yêu cầu bị ảnh hưởng | Không bị ảnh hưởng | Mức độ ảnh hưởng |
| --- | --- | --- | --- |
| DF-01 (trước khi sửa) | Hợp đồng 401 khi header sai (`contracts/README.md:34-35`, HT-BR-02); `api-specification.md:85-86`. Ở endpoint cũ: lộ nguyên văn thông báo PostgreSQL (HT-GAP-06, đã biết ở KI-13; FR-025, NFR-06 tại `waitlist-feature.md:599` chỉ áp cho endpoint mới) | AC-1.1 đến AC-1.7, BR-02, BR-03 c, BR-04, BR-14: lỗi xảy ra trước khi vào route, không tạo, không đổi dữ liệu (TS-05 kiểm danh sách rỗng); API-01, API-02 không lộ chi tiết (RV-01, `waitingList.routes.js:43-45`) | Client không phân biệt lỗi xác thực với lỗi máy chủ; mỗi yêu cầu sinh một khối log lỗi; chỉ xảy ra khi header bị sửa tay |
| DF-01 (sau khi sửa) | NFR-01 (`waitlist-feature.md:594`) và `contracts/README.md:14`: mã lỗi của 13 endpoint cũ đổi từ 500 sang 401 ở đúng trường hợp này | Mọi lớp giá trị header khác (mục 3.2) | Thay đổi có chủ đích, đã được chấp nhận khi nhóm chọn D3-27 (a) |
| DF-02 | Không có: BR-04 chỉ cần `id` tăng dần làm khóa phụ (`waitlist-feature.md:151`) | TS-11 xác nhận thứ tự theo `id` | Không |
| DF-03 | FR-025 (`spec.md:649-650`), NFR-06: thông báo không phải tiếng Việt; thông báo `utf-16` phản chiếu một phần body của chính yêu cầu | AC-1.5: vẫn trả 400, không tạo mục (TS-25, TS-26); không lộ SQL, tên bảng | Thấp; đã chấp nhận (D3-17, D3-24); chỉ client gọi API trực tiếp gặp |
| DF-04 | NFR-01: thông báo của endpoint cũ đổi ở một giá trị header | Hợp đồng chỉ yêu cầu 401 (`contracts/README.md:34-35`); `users.id` là `serial` (`src/db/migrate.js:12`) nên không có tài khoản mã âm | Rất thấp |

### 3.2 Ảnh hưởng của bản sửa DF-01 tới endpoint hiện có (phân tích mã)

`demoAuth` (`demoAuth.js:3-10`) được 13 trong 16 endpoint cũ dùng: `auth.routes.js:23`; `doctors.routes.js:11`, `:19`,
`:32`, `:42`, `:50`, `:58`, `:66`; `appointments.routes.js:8`, `:21`, `:29`, `:37`, `:45`; cùng API-01, API-02
(`waitingList.routes.js:10`, `:26`). Ba endpoint không qua `demoAuth` nên không bị ảnh hưởng: `/health` (`server.js:18`),
`/api/demo-users` (`auth.routes.js:7`), `/api/demo-login` (`auth.routes.js:15`).

| Lớp giá trị header (sau `toInt`, `validate.js:7-10`) | Trước khi sửa | Sau khi sửa | Thay đổi |
| --- | --- | --- | --- |
| Không gửi hoặc rỗng | 401 `Thiếu tài khoản demo` | Như cũ | Không |
| Không ra số hoặc bằng 0 (`abc`, `0`) | 401 `Tài khoản demo không hợp lệ` | Như cũ | Không |
| 1 đến 2147483647 có người dùng (kể cả `2abc` -> 2, `1e10` -> 1, HT-GAP-11) | Đi tiếp vào `requireRole` | Như cũ (thăm dò: `2abc` 200; `1e10` 200 hoặc 403 theo vai trò) | Không |
| -2147483647 đến -1, hoặc 1 đến 2147483647 không có người dùng (`-5`, `999`, `2147483647`) | 401 `Không tìm thấy tài khoản demo` | Như cũ | Không |
| Đúng `-2147483648` | 401 `Không tìm thấy tài khoản demo` | 401 `Tài khoản demo không hợp lệ` | Đổi thông báo (DF-04) |
| Giá trị tuyệt đối lớn hơn 2147483647 | 500; endpoint cũ trả nguyên văn lỗi PostgreSQL (`server.js:40-44`); API-01, API-02 trả `Lỗi máy chủ` | 401 `Tài khoản demo không hợp lệ` | Đổi mã (mục tiêu của D3-27) |

- Sau bước xác thực, `req.user` có cùng giá trị; `requireRole`, route, service, repository không đổi (`git diff --stat`
  chỉ có `authService.js`, `validate.js` và tài liệu `api-specification.md`). `validate.js` chỉ thêm tên vào
  `module.exports` (`:32`), không đổi `toInt`, `toPositiveInt`, nên hành vi D3-08 (I-17) giữ nguyên.
- Bằng chứng hồi quy hiện có: 14 test cũ đạt nhưng chỉ dùng header hợp lệ (1, 2) và trường hợp thiếu header
  (`tests/api.test.js:53`); không test cũ nào gửi header sai, không tồn tại hay ngoài giới hạn. Hành vi mới của 13
  endpoint cũ hiện chỉ được chứng minh bằng thăm dò của Bước 3, chưa nằm trong `npm test` (RT-01).
- Nhận định: rủi ro hồi quy ở luồng sử dụng bình thường **thấp** (đường đi với mã trong giới hạn giống hệt bản cũ);
  điểm lệch duy nhất ngoài chủ đích của D3-27 là DF-04.

## 4. Possible Root Causes

| Mã | Nguyên nhân trực tiếp | Nguyên nhân gốc (đề xuất) | Vì sao chưa phát hiện sớm hơn | Độ tin cậy |
| --- | --- | --- | --- | --- |
| DF-01 | `authenticateByHeader` chỉ loại `NaN` và 0 (bản cũ `authService.js:35-38`) rồi truy vấn với số vượt kiểu `integer`; PostgreSQL báo `22003` | Kiểm tra đầu vào ở biên hệ thống không khớp kiểu dữ liệu của cột `users.id`: header được đọc bằng `parseInt` không giới hạn (cùng họ HT-GAP-11). CT-01 đã thêm `toPositiveInt` có giới hạn cho body và query (D3-08, `validate.js:25-30`), nhưng đường xác thực là mã baseline ngoài phạm vi CT-01 (Nguyên tắc I) | Hai thông báo 401 chỉ được "Đọc mã" (`api-specification.md:85-86` bản trước khi sửa); I-11 chỉ kiểm thiếu header; QQ-02 còn mở (`qa-context.md:233`) | Cao: log có chuỗi gọi, RED và GREEN tái lập được |
| DF-02 | Mỗi lần chèn bị chỉ mục `one_active_entry_per_patient_specialty` chặn vẫn tiêu thụ một giá trị sequence | Chống trùng chỉ bằng chỉ mục (D3-15) và sequence của PostgreSQL không quay lui theo giao dịch (hành vi của PostgreSQL, không có nguồn trong repo: **Cần xác nhận** nếu cần trích dẫn) | Không trái tài liệu | Cao theo bằng chứng `last_value` |
| DF-03 | `express.json()` toàn cục (`server.js:15`) từ chối body trước router; bộ xử lý lỗi chung trả `error.message` (`server.js:43`) | Quyết định không đổi middleware dùng chung (D3-17, D3-24, RV-08). Cơ chế giải mã `utf-16` bên trong thư viện chưa được đọc: **Cần xác nhận** | Đã biết từ Activity 1 (KI-04) | Cao (phần thông báo); Trung bình (phần `utf-16`) |
| DF-04 | Điều kiện `Math.abs(id) > POSTGRES_INT_MAX` (`authService.js:38`) đối xứng, trong khi kiểu `integer` là -2147483648 đến 2147483647 | Không có hằng cận dưới; mô tả D3-27 (a) dùng khoảng "1 đến 2147483647" rồi được thu hẹp khi hiện thực (`test-execution-report.md:322`) | TS-05 kiểm `-2147483649`, không kiểm đúng cận `-2147483648`; TS-05, TS-29 chấp nhận bất kỳ thông báo nào trong ba thông báo 401 (`tests/qa/waitlist-qa-data.js:49-53`) | Cao: thăm dò Bước 3 |

## 5. Regression Testing Recommendations

### 5.1 Test hồi quy đã có

| Test | Vị trí | Phủ | Trong `npm test` |
| --- | --- | --- | --- |
| TS-05 | `tests/waitlist.qa.test.js:212` | DF-01 ở cả hai phía giới hạn, GET và POST, không lộ chi tiết, không tạo mục | Có (D3-28 a) |
| TS-29 | `tests/qa/waitlist-api-smoke.js:287` | DF-01 trên máy chủ thật | Không (chạy tay) |
| TS-04, TS-23 | `tests/waitlist.qa.test.js:191`; `tests/qa/waitlist-api-smoke.js:191` | Ba thông báo 401 của API-01, API-02 | TS-04 có; TS-23 không |
| I-11, I-15, I-17 | `tests/waitlist.test.js:259`, `:333`, `:382` | Thiếu header; lỗi CSDL trong `demoAuth` -> 500 `Lỗi máy chủ`; mã ngoài giới hạn trong body, query -> 404, `[]` | Có |
| 14 test cũ | `tests/api.test.js:47-191` | Luồng bình thường của endpoint cũ với header hợp lệ; thiếu header ở `/api/me` (`:53`) | Có |

### 5.2 Test hồi quy đề xuất

| Mã | Mục tiêu | Expected Result | Vị trí đề xuất | Ưu tiên | Liên quan |
| --- | --- | --- | --- | --- | --- |
| RT-01 | Endpoint cũ dùng `demoAuth` với header ngoài giới hạn (`2147483648`, `-2147483649`, `99999999999999999999`); đại diện đọc `GET /api/me`, `GET /api/specializations`, `GET /api/appointments`; đại diện ghi `POST /api/appointments/1/cancel` | 401 `Tài khoản demo không hợp lệ`; không chứa thông báo PostgreSQL; không ghi log lỗi; dữ liệu lịch hẹn không đổi | File mới, ví dụ `tests/auth.regression.test.js` (không sửa `tests/api.test.js`, NFR-01) | Cao | DF-01; NFR-01; D3-30 |
| RT-02 | Giá trị biên của header trên API-02 và `/api/me`: `2147483647`, `-5`, `-2147483648` | `2147483647`, `-5`: 401 `Không tìm thấy tài khoản demo`; `-2147483648`: theo D3-29; khẳng định đúng nguyên văn thông báo và không có log lỗi | Như RT-01; phần API-02 có thể bổ sung vào TS-05 | Trung bình | DF-04; D3-29 |
| RT-03 | Unit test `authenticateByHeader` với `userRepository` giả lập, theo mẫu `tests/waitlist.unit.test.js` | Ngoài giới hạn: không gọi `findPublicById`; trong giới hạn: gọi đúng một lần với đúng mã | File mới, ví dụ `tests/auth.unit.test.js` | Trung bình | DF-01; D3-30 |
| RT-04 | Ghi nhận hành vi kế thừa không đổi: `2abc` -> người dùng 2, `1e10` -> người dùng 1 (HT-GAP-11) trên `/api/me` | 200 với đúng người dùng | Như RT-01 | Thấp | `api-specification.md:90-91`; NFR-01 |
| RT-05 | Chạy lại toàn bộ hồi quy trên phiên bản đã commit: `npm test` trên CI (`postgres:16`, `.github/workflows/ci.yml:14`, `:54-55`) và TS-14 đến TS-30 trên máy chủ thật với CSDL mới | `npm test` không có test hỏng (63 test, cộng RT-01 đến RT-04 nếu được thêm); black-box 16/16 và 1/1 | CI và quy trình chạy tay ở `test-execution-report.md:174-183` | Cao | OI-03, OI-05; KI-11, QQ-07 |

- DF-02, DF-03 không sửa nên không cần test hồi quy mới. Khi hạng mục backlog của D3-17 được thực hiện, TS-26
  (`tests/qa/waitlist-api-smoke.js:224`) trở thành test hồi quy sau khi đổi kỳ vọng sang thông báo tiếng Việt.
- RT-01 đến RT-04 kiểm endpoint cũ, nằm ngoài QS-07 ("QA không viết test mới cho endpoint cũ", `qa-context.md:87`):
  cần quyết định D3-30.

## 6. Open Issues

### 6.1 Vấn đề mở

| Mã | Vấn đề | Ảnh hưởng | Đề xuất | Nguồn |
| --- | --- | --- | --- | --- |
| OI-01 | DF-04: thông báo ở header `-2147483648` | NFR-01 ở một giá trị | D3-29 | Mục 2.2 |
| OI-02 | Test hồi quy cho endpoint cũ chưa có trong `npm test` | Hồi quy của mã xác thực dùng chung chỉ có bằng chứng thăm dò | D3-30 | Mục 3.2 |
| OI-03 | Bản sửa DF-01 và test QA chưa commit (`git status`: `authService.js`, `validate.js` đã sửa; `tests/waitlist.qa.test.js`, `tests/qa/` chưa được theo dõi) | Phiên bản đạt 30/30 không có mã commit để tái lập; CI chưa chạy trên phiên bản này | Nhóm quyết định thời điểm commit; sau đó chạy RT-05 | `test-execution-report.md:10`, `:319-328` |
| OI-04 | Development Package chưa phản ánh bản sửa: `development-handoff.md:77` (QG-1 "Không sửa route, service, middleware hiện có"), `api-specification.md:70` ("16 endpoint hiện có không đổi"), `contracts/README.md:14` | Người đọc hiểu sai phạm vi thay đổi của mã dùng chung | Người sở hữu tài liệu ghi chú cập nhật D3-27 | Mục 3.2 |
| OI-05 | CI image `postgres:16` (không phải alpine) chưa chạy | KI-11: CSDL thiếu ICU thì API-01, API-02 trả 500 | RT-05 | `test-execution-report.md:276`; QQ-07 |
| OI-06 | Migration nâng cấp từ CSDL có dữ liệu trước CT-01 chưa kiểm | Rủi ro khi triển khai lên CSDL đang dùng | **Cần xác nhận** có cần kiểm | `test-execution-report.md:275` |
| OI-07 | Nhánh 500 trên máy chủ thật (CSDL mất kết nối) chưa kiểm; sau khi sửa DF-01 không còn kịch bản black-box nào đi qua nhánh 500 | FR-025 ở nhánh 500 chỉ có bằng chứng trong tiến trình (I-15) | Chấp nhận, hoặc kiểm với container CSDL riêng | `test-execution-report.md:273` |
| OI-08 | Hiệu năng chưa có ngưỡng | Không đánh giá được NFR-13 | QQ-01 | `qa-context.md:232` |
| OI-09 | QQ-01 đến QQ-07; HQ1-01 đến HQ1-03; HQ2-01 đến HQ2-03, HQ2-05; phân loại DF-02, DF-03 (HQ2-04): nhóm đã xác nhận ngày 2026-12-09 | Bằng chứng chưa có xác nhận Human | Xác nhận cùng HQ3-01 đến HQ3-04 | `qa-context.md:255-256`; `test-execution-report.md:308-312` |

### 6.2 Điểm không nhất quán (ghi nhận, không tự sửa)

| Mã | Điểm không nhất quán | Vị trí | Đề xuất |
| --- | --- | --- | --- |
| IC-01 | DF-01 được xếp Minor, trong khi thang đã khai báo định nghĩa Major là "vi phạm FR, AC, hợp đồng" và Minor là vấn đề "không làm sai hành vi hiện tại" | `test-execution-report.md:233` so với `review-report.md:22-24`, `qa-context.md:225-226` | Bước 3 xếp Major, quy đổi Medium (HQ3-02) |
| IC-02 | Mục 10 ghi chỉ đổi các yêu cầu trước đây trả 500 và mã trong giới hạn giữ nguyên hành vi; chú thích mã ghi "mã ngoài kiểu integer" | `test-execution-report.md:322`; `authService.js:36-37` | Đúng trừ giá trị `-2147483648` (DF-04, D3-29) |
| IC-03 | Ghi "16 endpoint" dùng chung mã xác thực; thực tế 13 endpoint cũ đi qua `demoAuth` | `test-execution-report.md:246`; `authService.js:37` | Sửa chữ khi cập nhật tài liệu (OI-04) |
| IC-04 | Số dòng kịch bản của `tests/waitlist.qa.test.js` ở mục 2.1 lệch với file hiện tại (TS-01 đến TS-05 lệch 1 dòng; TS-06 đến TS-13 lệch 5 dòng) do TS-05 được mở rộng sau lần chạy đầu; D3-28 trỏ `:211`, hiện là `:212` | `test-execution-report.md:99-111`, `:299` | Cập nhật số dòng hoặc ghi rõ phiên bản file |
| IC-05 | Hai tài liệu Bước 1, 2 dẫn tới bản tổng hợp quyết định ở `human-decisions.md`, nhưng file hiện có chỉ chứa D3-01 đến D3-25 | `qa-context.md:256`; `test-execution-report.md:312`; `activity1-development/human-decisions.md` | Bổ sung D3-26 đến D3-30, HQ1 đến HQ4 vào bản tổng hợp |

## 7. Human Decision

| Câu hỏi Human Review (workbook) | Kết luận đề xuất | Căn cứ và quyết định |
| --- | --- | --- |
| **HQ3-01** Review kết quả phân tích | Đạt: trả lời đủ năm câu hỏi của workbook; số liệu khớp `test-execution-report.md` mục 10 và được kiểm chứng lại (63/63) | Mục 1 đến 6. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ3-02** Xác nhận defects và mức độ ảnh hưởng | DF-01: Defect, Medium, đã sửa và kiểm lại; DF-02: Anomaly, không áp dụng; DF-03: Known Issue, Low; DF-04: Anomaly, Low. Chấp nhận bảng quy đổi ở mục 2.1 | Mục 2, 3; IC-01. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ3-03** Xác nhận nguyên nhân hoặc hướng xử lý | Nguyên nhân như mục 4. Hướng xử lý: đóng DF-01; không sửa DF-02; giữ DF-03 trong backlog D3-17; DF-04 theo D3-29; test hồi quy theo D3-30 và RT-05 | Mục 4, 5. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ3-04** Feature có đủ điều kiện để chuyển sang bước đánh giá cuối cùng không | Có: không còn defect Critical, High hoặc Medium đang mở; OI-01 đến OI-09 là đầu vào đánh giá rủi ro của Bước 4, không chặn việc đánh giá | Mục 2.2, 6. Đây không phải kết luận Release Readiness. **Đã xác nhận** (nhóm, 2026-12-09) |

**Quyết định Human đề xuất**

| Mã | Câu hỏi | Phương án | AI đề xuất | Ảnh hưởng nếu chọn khác | Nguồn | Nhóm xác nhận |
| --- | --- | --- | --- | --- | --- | --- |
| D3-29 | Xử lý DF-04 (header `-2147483648`) | (a) Giữ hành vi hiện tại, sửa mô tả ở `test-execution-report.md:322` và chú thích `authService.js:36-37`, khóa hành vi bằng RT-02; (b) sửa điều kiện thành đúng khoảng của kiểu `integer` (thêm hằng cận dưới), dùng RT-02 làm test RED trước khi sửa | (b): một dòng điều kiện, đưa mã về đúng ý định đã ghi ở mục 10 và NFR-01 (0 thay đổi thông báo của endpoint cũ); chi phí là một vòng RED, GREEN trên mã dùng chung | (a): chấp nhận lệch NFR-01 ở một giá trị không thể là tài khoản; không chạm mã dùng chung lần nữa | DF-04; `authService.js:38`; `waitlist-feature.md:594` | Nhóm duyệt sửa DF-04 trong phạm vi D3-27; áp dụng (b), RT-02, RT-03 viết trước (RED) rồi đạt (`test-execution-report.md` mục 11). Nhóm đã xác nhận (2026-12-09) |
| D3-30 | Có bổ sung test hồi quy cho endpoint cũ (RT-01 đến RT-04) dù QS-07 ghi QA không viết test mới cho endpoint cũ | (a) Thêm file test mới trong `tests/` (chạy cùng `npm test`), không sửa `tests/api.test.js`; (b) chỉ bổ sung phần API-01, API-02 vào `tests/waitlist.qa.test.js`, ghi rủi ro cho endpoint cũ; (c) không bổ sung | (a): bản sửa DF-01 đã chạm mã của 13 endpoint cũ; NFR-01 được đo bằng `npm test` nên hành vi mới cần nằm trong `npm test` | (b), (c): thay đổi ở endpoint cũ chỉ có bằng chứng thăm dò, không có tín hiệu hồi quy tự động | OI-02; `qa-context.md:87`; `waitlist-feature.md:594` | Đồng ý (a) (nhóm, 2026-12-09); đã thêm `tests/auth.unit.test.js`, `tests/auth.regression.test.js` |

**Quyết định cuối cùng của Human**: nhóm chọn D3-30 (a) ngày 2026-12-09; DF-04 được sửa theo D3-29 (b) trong phạm vi
D3-27. HQ3-01 đến HQ3-04 đã được nhóm xác nhận ngày 2026-12-09 (tổng hợp ở `human-decisions.md`).

**Cập nhật sau Bước 3**: OI-01 (DF-04), OI-02 (RT-01 đến RT-04), OI-04 (Development Package), OI-05 (image `postgres:16`)
đã đóng; IC-01 đến IC-05 đã xử lý. Chi tiết: `test-execution-report.md` mục 11, `qa-assessment.md` mục 8. Còn mở:
OI-03 (commit), OI-06 đến OI-09.
