# Test Execution Report - CT-01 "Thêm và xem danh sách chờ"

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 2 - Bước 2: AI-Assisted Test Design & Execution |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-09 |
| Đầu vào | QA Context (`qa-context.md`: QS-01 đến QS-11, QC-01 đến QC-09, QR-01 đến QR-12, D3-26 đề xuất); Business Context (`doc/specs/waitlist-feature.md`, `specs/001-waiting-list/spec.md`, `contracts/README.md`, `contracts/waiting-list.md`, `data-model.md`, `quickstart.md`); Development Package (`development-handoff.md`, `api-specification.md`, `unit-test-report.md`); Source Code CT-01 trên nhánh `feature/waitlist`, HEAD `de48ace` |
| Đầu ra | Test Scenarios TS-01 đến TS-30 (mục 2); Test Source Code: `tests/waitlist.qa.test.js`, `tests/qa/waitlist-api-smoke.js`, `tests/qa/waitlist-http-client.js`, `tests/qa/waitlist-qa-data.js`; file này |
| Bước kế tiếp | Activity 2 - Bước 3: phân tích kết quả kiểm thử (đề xuất ở HQ2-05) |

**Quy ước**

- Mục 1 đến 8 là **AI đề xuất** (AI đóng vai Senior QA Engineer: thiết kế kịch bản, sinh mã kiểm thử, chạy trên môi
  trường cục bộ và tổng hợp kết quả). Mục 9 là **Human checkpoint**. Điểm không có nguồn được ghi **Cần xác nhận**.
- Mã mới của tài liệu này: `TS-xx` (kịch bản kiểm thử), `DF-xx` (defect hoặc hành vi bất thường), `HQ2-xx` (Human
  checkpoint Bước 2); quyết định đề xuất `D3-27`, `D3-28`. Mã `QS`, `QC`, `QR`, `QQ` lấy từ `qa-context.md`; mã `U-xx`,
  `I-xx`, `E-xx`, `KI-xx`, `RR-xx`, `D3-xx` lấy từ Development Package.
- Bước này thực hiện theo phương án (a) của D3-26 (Integration Testing và API Testing), nhóm đã xác nhận ngày 2026-12-09.
- Mục 1 đến 9 ghi lần thực thi đầu tiên tại `de48ace` (trước khi sửa DF-01). Mục 10 ghi việc sửa DF-01 theo D3-27 và
  kết quả chạy lại; số liệu cuối cùng lấy theo mục 10.
- Số dòng `file:dòng` tính tại commit `de48ace`; với file test mới là dòng khai báo kịch bản, cập nhật theo phiên bản
  cuối của `tests/waitlist.qa.test.js` (IC-04 của `test-analysis-report.md`).
- Phân loại kết quả bất thường theo `qa-context.md` mục 7.2: **Defect**, **Known Issue**, **Anomaly**; mức độ theo
  thang Critical, Major, Minor của `review-report.md:22-24`.

**Prompt đã dùng** (prompt gợi ý của workbook, điền đầu vào cụ thể)

```text
Bạn là một Senior QA Engineer chịu trách nhiệm kiểm thử feature.
Dựa trên QA Context (bai-nop/day3/activity2-qa/qa-context.md; loại kiểm thử theo D3-26 đề xuất:
Integration Testing và API Testing), Business Context (FR-001..FR-004, FR-022, FR-025, FR-030; BR-02, BR-03 c,
BR-04, BR-14; US-01, AC-1.1..AC-1.7; contracts/waiting-list.md) và Development Package
(development-handoff.md, api-specification.md; Source Code CT-01, HEAD de48ace),
hãy thiết kế và hỗ trợ thực hiện loại kiểm thử đã được lựa chọn.
Đối với mỗi test scenario, hãy xác định:
- Mục tiêu kiểm thử.
- Business Rule hoặc Acceptance Criteria liên quan.
- Test data hoặc preconditions.
- Expected Result.
Nếu phù hợp, hãy sinh mã nguồn kiểm thử theo framework của dự án (node:test, node:assert, fetch; không thêm dependency).
Sau khi thực thi (hoặc nhận kết quả thực thi từ Human), hãy:
- Tổng hợp kết quả.
- Chỉ ra các test pass hoặc fail.
- Ghi nhận các lỗi hoặc hành vi bất thường được phát hiện.
Không thiết kế các kịch bản ngoài phạm vi QA Context.
```

---

## 1. Thiết kế kiểm thử

### 1.1 Loại kiểm thử và bố cục mã nguồn

| File | Loại | Nội dung | Cách chạy |
| --- | --- | --- | --- |
| `tests/waitlist.qa.test.js` | Integration Testing | TS-01 đến TS-13: API-01, API-02 với PostgreSQL thật, chạy trong tiến trình theo đúng mẫu của `tests/waitlist.test.js` (`migrateAndSeed({ reset: true })` ở `before` và `beforeEach`, `app.listen(0)`, `pool.end()` ở `after`). Là file `tests/*.test.js` nên chạy cùng `npm test` | `DATABASE_URL=<CSDL QA> npm test` |
| `tests/qa/waitlist-api-smoke.js` | API Testing (black-box) | TS-14 đến TS-30: gọi HTTP tới một tiến trình `node server.js` thật qua `BASE_URL`; không nạp mã ứng dụng, không truy cập CSDL; in `PASS` hoặc `FAIL` cho từng TS, mã thoát khác 0 khi có kịch bản hỏng | `BASE_URL=... SMOKE_SNAPSHOT=... node tests/qa/waitlist-api-smoke.js`; sau khi khởi động lại máy chủ thêm `SMOKE_PHASE=after-restart` |
| `tests/qa/waitlist-http-client.js` | Mã hỗ trợ | Client HTTP dùng chung (`send`, `addEntry`, `listEntries`, `listAllStatuses`) | Được hai file trên nạp |
| `tests/qa/waitlist-qa-data.js` | Mã hỗ trợ | Mã dữ liệu mẫu, thông báo nguyên văn của hợp đồng, tập trường của đối tượng Mục chờ, mẫu nhận diện chi tiết kỹ thuật | Được hai file trên nạp |

**Điều chỉnh so với bố cục gợi ý và lý do**

- Thêm hai module hỗ trợ trong `tests/qa/` để hai mức kiểm thử dùng chung client và dữ liệu (tránh lặp mã). Thư mục
  con `tests/qa/` không khớp mẫu `tests/*.test.js` của `tests/run-serial.js:16-20`, nên chỉ `tests/waitlist.qa.test.js`
  tham gia `npm test`.
- Script black-box có hai pha (`main` và `after-restart`) và ghi ảnh chụp danh sách chờ ra file `SMOKE_SNAPSHOT` để
  kiểm hành vi khởi động lại một tiến trình máy chủ thật (TS-30), điều mà script chỉ nhận `BASE_URL` không tự làm được.
- Không sửa `src/`, `server.js`, `package.json` hay file test hiện có; không thêm dependency.

### 1.2 Môi trường thực thi

| Mục | Giá trị |
| --- | --- |
| Mã nguồn | Nhánh `feature/waitlist`, HEAD `de48ace`, cây làm việc sạch trước khi thêm file QA |
| Node.js | v20.9.0 |
| PostgreSQL | 16.16 trong container `medbook-db-1` (`postgres:16-alpine`, `aarch64-unknown-linux-musl`), cổng 55432; collation mặc định của CSDL `en_US.utf8`; `pg_collation` có `vi-x-icu`, `vi-VN-x-icu` (provider `i`) |
| CSDL kiểm thử | `medbook_qa` (test tích hợp và `npm test`); `medbook_qa_server` (tạo mới, dùng cho máy chủ black-box). Tạo bằng `docker exec medbook-db-1 createdb -U medbook <tên>`, đã xóa sau khi chạy (mục 3.5) |
| Máy chủ black-box | `PORT=4320 DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_qa_server node server.js` (cổng 4300 đang được container `medbook-app-1` dùng) |
| CSDL không được đụng tới | `medbook` (của ứng dụng đang chạy `medbook-app-1`): không lệnh test, migrate, seed hay máy chủ QA nào trỏ tới CSDL này; mọi lệnh truyền `DATABASE_URL` tường minh (QR-11, KI-14) |

### 1.3 Test data và tiền điều kiện chung

- Dữ liệu mẫu của `src/db/seed.js` (`api-specification.md:93-116`): nhân viên Mai (user 2), Khánh (7), Lan (8); bệnh
  nhân An (user 1, patient 1), Linh (user 3, patient 2), Huy (3), Nhi (4), Nam (5); chuyên khoa 1 Tim mạch, 2 Da liễu,
  3 Nhi khoa, 4 Tai mũi họng, 5 Cơ xương khớp; bác sĩ 1 Hùng, 4 Tuấn (Tim mạch), 2 Mai (Da liễu).
- Test tích hợp: CSDL được reset và nạp lại trước mỗi test. TS-09 đến TS-12 tạo trạng thái `removed`, `fulfilled`,
  nhiều mục cùng thời điểm và bản ghi sai ràng buộc bằng SQL, vì CT-01 chưa có đường chuyển trạng thái (QQ-03, D3-26).
- Black-box: CSDL mới, chưa có mục chờ (TS-14 kiểm tiền điều kiện này và dừng script nếu không thỏa); các kịch bản
  chạy tuần tự và dùng dữ liệu do kịch bản trước tạo.

## 2. Test Scenarios

### 2.1 Integration Testing (`tests/waitlist.qa.test.js`)

| Mã (dòng) | Mục tiêu | BR, AC, quyết định | Rủi ro | Test data, tiền điều kiện | Expected Result | Actual Result | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TS-01 (`:107`) | Đối tượng Mục chờ của API-01 và API-02 có đúng 12 trường của hợp đồng, không lộ `closed_at` hay dữ liệu bệnh nhân khác | BR-14, D-36; `contracts/waiting-list.md:12-43`; KI-01 | QR-03 | An, Tim mạch, bác sĩ Tuấn, `high`; Linh, Da liễu, không bác sĩ | Mọi đối tượng có đúng tập trường `createdAt, doctorId, doctorName, id, patientId, patientName, patientPhone, pendingOffer, priority, specialization, specializationId, status`; mã là số nguyên; `createdAt` ISO 8601 UTC; `pendingOffer = null`; không bác sĩ thì `doctorId`, `doctorName` là `null` | Đúng như kỳ vọng ở cả phản hồi 201 và danh sách | Pass |
| TS-02 (`:125`) | Trường lạ trong body (`id`, `status`, `createdAt`, `closedAt`, `patientName`, `pendingOffer`) bị bỏ qua; không chen hàng bằng `createdAt` tự khai | FR-001, BR-04; HT-GAP-07 | QR-02 | An `normal` trước; Linh `normal` gửi kèm `id` của An, `status: removed`, `createdAt: 2000-01-01` | 201; `id` mới; `status = active`; `patientName` lấy từ CSDL; `pendingOffer = null`; `createdAt` gần thời điểm gọi; danh sách `[An, Linh]` | 201, `id` khác, `active`, tên "Trần Hà Linh", `createdAt` là thời điểm máy chủ; thứ tự `[An, Linh]` | Pass |
| TS-03 (`:146`) | Khi nhiều lỗi cùng lúc chỉ lỗi đầu tiên theo D3-14 được trả, kể cả khi đã có mục `active` (lỗi dữ liệu trước 409) | D3-14, KI-09; AC-1.5, AC-1.6; D3-15 | QR-06 | 8 tổ hợp, ví dụ thiếu `patientId` và `priority = low`; `patientId = abc` và `priority = low`; bệnh nhân, chuyên khoa, bác sĩ cùng không tồn tại; An đã có mục Tim mạch rồi gửi `priority` sai, bác sĩ không tồn tại, bác sĩ Da liễu | Lần lượt `Thiếu patientId`, `Thiếu specializationId`, `Mức ưu tiên không hợp lệ`, `Không tìm thấy bệnh nhân`, `Không tìm thấy chuyên khoa`; sau khi có mục: 400 `Mức ưu tiên không hợp lệ`, 404 `Không tìm thấy bác sĩ`, 400 `Bác sĩ không thuộc chuyên khoa đã chọn` (không phải 409); không tạo mục | 8/8 tổ hợp trả đúng mã và thông báo; chỉ còn mục ban đầu | Pass |
| TS-04 (`:191`) | API-01 và API-02 trả 401 với đúng ba thông báo xác thực demo, không tạo mục | `contracts/README.md:34-35`; HT-BR-02; E-01, E-21 | QR-04 | Không header; `abc`; `0`; `999` | 401 `Thiếu tài khoản demo`; `Tài khoản demo không hợp lệ` (hai lần); `Không tìm thấy tài khoản demo`; không tạo mục | 8/8 yêu cầu (4 trường hợp x 2 endpoint) đúng mã và thông báo | Pass |
| TS-05 (`:212`) | Header `X-Demo-User-Id` là số vượt giới hạn integer bị từ chối như header sai, không thành lỗi máy chủ | `contracts/README.md:34-35`; `api-specification.md:86`; FR-025; QQ-02 | QR-04, QR-05 | Header `2147483648` cho GET và POST | 401 với một trong ba thông báo xác thực demo; không lộ chi tiết kỹ thuật; không tạo mục | GET và POST: `500 {"error":"Lỗi máy chủ"}`; log máy chủ ghi lỗi gốc mã `22003` (hai lần); không lộ chi tiết kỹ thuật; không tạo mục | **Fail** (DF-01) |
| TS-06 (`:242`) | Mọi tài khoản nhân viên dùng chung một danh sách chờ; giới hạn BR-02 theo bệnh nhân, không theo nhân viên | FR-022, BR-02, BR-14 | QR-03 | Khánh thêm An; Lan xem; Mai thêm trùng; Lan thêm Linh, Da liễu; Khánh lọc Da liễu | 201; Lan thấy đúng mục của Khánh; Mai nhận 409; Khánh lọc Da liễu thấy Linh | Đúng như kỳ vọng | Pass |
| TS-07 (`:267`) | 10 yêu cầu thêm đồng thời cùng bệnh nhân và chuyên khoa (trộn mức ưu tiên, có và không bác sĩ) chỉ tạo một mục | AC-1.4, FR-002, NFR-04; Nguyên tắc VIII | QR-01 | An, Tim mạch, 10 yêu cầu `Promise.all` | Đúng 1 phản hồi 201, 9 phản hồi 409 `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này`; CSDL có đúng 1 dòng (An, Tim mạch) | 1 x 201, 9 x 409 đúng thông báo; `count(*) = 1` | Pass |
| TS-08 (`:284`) | Thêm đồng thời ở các cặp khác nhau đều thành công (chỉ mục không chặn nhầm) | AC-1.3, BR-02 | QR-01 | 9 yêu cầu đồng thời: An ở 5 chuyên khoa; Linh, Huy, Nhi, Nam ở Tim mạch | 9 x 201; danh sách có đúng 9 cặp | 9 x 201; đúng 9 cặp | Pass |
| TS-09 (`:299`) | Mục đã `removed` hoặc `fulfilled` không còn chặn mục `active` mới; mục mới chặn trùng như thường | BR-02; vế "thêm lại được" của AC-6.1; FR-030; HC3-04 | QR-08 | Thêm An, Tim mạch rồi đổi bằng SQL sang `removed` kèm `closed_at`; tương tự Linh, Da liễu sang `fulfilled` | Thêm lại: 201, `id` mới, `active`, `createdAt` không sớm hơn mục cũ; thêm lần nữa: 409; `?status=removed` (`fulfilled`) trả đúng mục cũ; CSDL có 2 dòng cho mỗi cặp | Đúng như kỳ vọng cho cả hai trạng thái | Pass |
| TS-10 (`:323`) | Bộ lọc `status` trả dữ liệu thật của `removed`, `fulfilled`, kết hợp `specializationId`, theo thứ tự BR-04 | FR-022, D3-13, D3-21; KI-07 | QR-02, QR-10 | Bằng SQL: An `normal`, Linh `urgent` (Tim mạch), Huy `high` (Da liễu) ở `removed`; Nhi `fulfilled`; Nam `active` qua API | `removed`: `[Huy, Linh, An]`; `removed` + Tim mạch: `[Linh, An]`; `fulfilled`: `[Nhi]`; `fulfilled` + Da liễu: `[]`; mặc định và `?status=`: `[Nam]` | Đúng như kỳ vọng | Pass |
| TS-11 (`:341`) | Các mục cùng thời điểm vào được xếp theo `id` (khóa phụ cuối của BR-04) | BR-04, D-03 | QR-02 | Nam `normal` qua API; một câu `insert` ba dòng `high` (Nhi, An, Linh) nên cùng `created_at`; Huy `urgent` qua API sau cùng | Ba mục `high` có cùng `createdAt`; danh sách Tim mạch: Huy, ba mục `high` theo `id` tăng dần, Nam | Cùng `createdAt`; thứ tự Huy, Nhi, An, Linh, Nam (khác thứ tự mã bệnh nhân và thứ tự tên) | Pass |
| TS-12 (`:362`) | Ràng buộc ENT-01 ở CSDL chặn dòng sai vòng đời, sai giá trị, sai khóa ngoại | ENT-01; `data-model.md:24-47`; `migrate.js:58-73` | QR-08 | Chèn trực tiếp: `removed` không `closed_at`; `active` có `closed_at`; `priority = low`; `status = pending`; bệnh nhân, chuyên khoa, bác sĩ 999; cập nhật mục `active` sang `removed` không `closed_at` | 4 lần `23514` (hai lần đúng ràng buộc `waiting_list_entries_closed_at_check`), 3 lần `23503`; cập nhật bị `23514` `waiting_list_entries_closed_at_check`; chỉ còn mục hợp lệ | Đúng như kỳ vọng | Pass |
| TS-13 (`:391`) | Khởi động lại (migrate, seed không reset, như `server.js:51-57`) giữ nguyên mục chờ và luật một mục `active` | Constitution `:141-142` (dữ liệu mẫu chạy lại được, không ghi đè); ID-06 | QR-09 | Hai mục qua API; gọi `migrateAndSeed()` hai lần | Danh sách giống hệt trước; thêm trùng: 409; mục mới có `id` lớn hơn mọi mục cũ | Đúng như kỳ vọng | Pass |

### 2.2 API Testing black-box (`tests/qa/waitlist-api-smoke.js`)

| Mã (dòng) | Mục tiêu | BR, AC, nguồn | Rủi ro | Test data, tiền điều kiện | Expected Result | Actual Result | Kết quả |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TS-14 (`:66`) | Máy chủ khởi động trên CSDL mới (migration từ trống, seed), API-02 chạy được với collation ICU | KI-11, RR-07; `server.js:51-57` | QR-07 | CSDL `medbook_qa_server` vừa tạo | `/health` 200 `ok: true`; API-02 200; cả ba trạng thái rỗng | Đúng như kỳ vọng | Pass |
| TS-15 (`:82`) | Ví dụ curl 1: Mai thêm An, Tim mạch, bác sĩ Tuấn, `high` | AC-1.2; `api-specification.md:329-332` | QR-07 | Như ví dụ | 201, `Content-Type` JSON, đúng 12 trường, giá trị như ví dụ mục 3 của `api-specification.md`, `createdAt` ISO 8601 UTC | Đúng như kỳ vọng (`id = 1`) | Pass |
| TS-16 (`:120`) | Ví dụ curl 2: gửi lại | AC-1.4; `api-specification.md:334` | QR-01 | Sau TS-15 | 409 `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này`; vẫn 1 mục | Đúng như kỳ vọng | Pass |
| TS-17 (`:128`) | Ví dụ curl 3: bác sĩ Da liễu cho Tim mạch | AC-1.6, BR-03 (c); `api-specification.md:336-338` | QR-06 | Linh, Tim mạch, bác sĩ 2 | 400 `Bác sĩ không thuộc chuyên khoa đã chọn` | Đúng như kỳ vọng | Pass |
| TS-18 (`:136`) | Ví dụ curl 4: mã sai định dạng | AC-1.6, D3-08; `api-specification.md:340-342` | QR-06 | `patientId = "12abc"` | 404 `Không tìm thấy bệnh nhân` | Đúng như kỳ vọng | Pass |
| TS-19 (`:144`) | Ví dụ curl 5 mở rộng: bệnh nhân không thêm, không xem được | AC-1.7, BR-14; `api-specification.md:344-346` | QR-03 | User 1 (An) và user 3 (Linh) | 403 `Không đủ quyền` cho POST và GET; vẫn 1 mục | Đúng như kỳ vọng | Pass |
| TS-20 (`:156`) | Ví dụ curl 6, 7: xem mọi chuyên khoa; nhân viên khác lọc Tim mạch | AC-1.1, FR-022, BR-04; KI-01; `api-specification.md:350-354` | QR-07 | Thêm Nam, Da liễu, `normal`; Mai xem; Khánh `?status=active&specializationId=1` | `[Da liễu: Nam, Tim mạch: An]`, mọi mục `active`, `pendingOffer = null`; Khánh thấy `[An]` | Đúng như kỳ vọng | Pass |
| TS-21 (`:173`) | Ví dụ curl 8: `status` sai | D3-10; `api-specification.md:356-357` | QR-05 | `?status=pending` | 400 `Trạng thái mục chờ không hợp lệ` | Đúng như kỳ vọng | Pass |
| TS-22 (`:180`) | Ví dụ curl 9 và KI-03: `specializationId` không hợp lệ | D3-09, KI-03; `api-specification.md:359-360` | QR-10 | `abc`, `2abc`, `0`, `-1`, `2147483648`, `1.0`, `" 1"` | 200 `{"data":[]}` cho cả 7 giá trị | Đúng như kỳ vọng | Pass |
| TS-23 (`:191`) | Ví dụ curl 10 mở rộng cho API-01: không có header | `contracts/README.md:34-35`; E-01, E-21 | QR-04 | GET và POST không `X-Demo-User-Id` | 401 `Thiếu tài khoản demo` | Đúng như kỳ vọng | Pass |
| TS-24 (`:204`) | Kịch bản K-1: `priority` lạ không bị đổi âm thầm | AC-1.5; `quickstart.md:63` | QR-06 | Huy, Tim mạch, `rat-gap` | 400 `Mức ưu tiên không hợp lệ`; số mục không đổi (2) | Đúng như kỳ vọng | Pass |
| TS-25 (`:213`) | Body không khai báo JSON được coi là rỗng | `api-specification.md:63-65` (đọc mã) | QR-05 | Body JSON hợp lệ gửi không `Content-Type` (Buffer) và với `text/plain` | 400 `Thiếu patientId`; không tạo mục | Đúng như kỳ vọng | Pass |
| TS-26 (`:224`) | Lỗi của `express.json()` trước router: mã HTTP, phong bì `{ "error" }`, không lộ chi tiết CSDL; ghi nguyên văn thông báo | KI-04, D3-17, D3-24; E-13, E-14 (`api-specification.md:215-216`) | QR-05 | `{bad`; `null`; body 110 kB; `charset=iso-8859-1`; `charset=utf-16` với body UTF-8; `Content-Encoding: br` | 400, 400, 413, 415, 400, 415; `Content-Type` JSON; thông báo là chuỗi, không chứa SQL, tên bảng, tên ràng buộc; không tạo mục | Đúng mã và phong bì; thông báo nguyên văn ở mục 3.3 (tiếng Anh, Known Issue) | Pass |
| TS-27 (`:251`) | Ranh giới phạm vi: API-03, endpoint sửa, xem một mục không tồn tại | D3-04, D-30; KI-05, KI-10 | QR-10 | `POST /api/waiting-list/1/remove`; `PUT`, `PATCH`, `DELETE`, `GET /api/waiting-list/1` | 404 `Không tìm thấy API` cho cả 5; dữ liệu không đổi | Đúng như kỳ vọng | Pass |
| TS-28 (`:272`) | Đầu vào dạng tiêm SQL được xử lý như dữ liệu | Nguyên tắc IV; NFR-06 | QR-12 | `status=active' or '1'='1`; `specializationId=1 or 1=1`; `patientId = "1; drop table patients"`; `specializationId = "1 or 1=1"` trong body | 400 `Trạng thái mục chờ không hợp lệ`; 200 `[]`; 404 `Không tìm thấy bệnh nhân`; 404 `Không tìm thấy chuyên khoa`; dữ liệu không đổi | Đúng như kỳ vọng | Pass |
| TS-29 (`:287`) | Tái hiện TS-05 trên máy chủ thật để lấy bằng chứng log | Như TS-05 | QR-04, QR-05 | Header `2147483648`, GET | 401 với một trong ba thông báo xác thực demo | `500 {"error":"Lỗi máy chủ"}`; log máy chủ có lỗi gốc `22003` (mục 3.4) | **Fail** (DF-01) |
| TS-30 (`:302`) | Khởi động lại tiến trình máy chủ trên cùng CSDL: mục chờ giữ nguyên, BR-02 vẫn chặn trùng | Constitution `:141-142`; BR-02 | QR-09 | Ảnh chụp danh sách sau pha chính; dừng và chạy lại `node server.js` | `/health` 200; ba trạng thái giống hệt ảnh chụp; gửi lại curl 1: 409 | Đúng như kỳ vọng | Pass |

### 2.3 Giá trị bổ sung so với 50 test của nhóm phát triển

| TS | Khoảng trống được lấp | Test hiện có liên quan |
| --- | --- | --- |
| TS-01 | I-01 kiểm giá trị từng trường nhưng không kiểm tập trường (không lộ dữ liệu ngoài D-36, `contracts/waiting-list.md:41-43`) | I-01 |
| TS-02 | Bỏ qua trường lạ (HT-GAP-07) mới "đọc mã" (`api-specification.md:162-163`) | Không có |
| TS-03 | Thứ tự giữa các nhánh lỗi mới "đọc mã" (`api-specification.md:182-183`, `:275`, `:382`) | I-06 đến I-09 (từng nhánh riêng) |
| TS-04, TS-23 | 401 của API-01 và hai thông báo 401 mới "đọc mã" (`api-specification.md:85-86`, `:203`, `:255`) | I-11 (chỉ API-02, chỉ thiếu header) |
| TS-05, TS-29 | QQ-02: header ngoài giới hạn integer | Không có |
| TS-06 | Mọi test hiện có chỉ dùng nhân viên Mai | I-13 |
| TS-07, TS-08 | "Hơn hai yêu cầu thêm đồng thời; đồng thời ở hai chuyên khoa khác nhau" (`unit-test-report.md:151`) | I-05 (hai yêu cầu) |
| TS-09 | "Thêm lại sau khi mục cũ `fulfilled` hoặc `removed`" (`unit-test-report.md:144`; HC3-04) | Không có |
| TS-10 | "`status=fulfilled`, `removed` có dữ liệu thật" (`unit-test-report.md:146`; KI-07) | I-13 (chỉ `[]`) |
| TS-11 | Khóa phụ `id` khi trùng thời điểm | I-12 (thời điểm khác nhau) |
| TS-12 | "CHECK `closed_at`" (`unit-test-report.md:145`), CHECK và khóa ngoại khác | Không có |
| TS-13, TS-30 | Khởi động lại không mất dữ liệu | Không có |
| TS-14 đến TS-24 | Ví dụ curl "chưa được chạy trên máy chủ thật" (`api-specification.md:366-368`); KI-11 "QA kiểm môi trường" (`development-handoff.md:169`) | I-01 đến I-13 (trong tiến trình) |
| TS-25 | Body không khai báo JSON mới "đọc mã" (`api-specification.md:63-65`) | Không có |
| TS-26 | E-13 "không có test", E-14 "nguyên văn thông báo chưa thử" (`api-specification.md:215-216`) | Không có |
| TS-27 | API-03 trả 404 mới "đọc mã" (`api-specification.md:307`); D-30 không có endpoint sửa | Không có |
| TS-28 | Không có test đầu vào dạng tiêm SQL | Không có |

## 3. Kết quả thực thi

### 3.1 Test tích hợp và toàn bộ bộ test

| Lệnh | Kết quả (dòng tổng kết nguyên văn) |
| --- | --- |
| `DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_qa node --test tests/waitlist.qa.test.js` | `# tests 13`, `# pass 12`, `# fail 1`, `# cancelled 0`, `# skipped 0`, `# todo 0`; test hỏng: TS-05 |
| `DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_qa npm test`, lần 1 | `# tests 63`, `# suites 0`, `# pass 62`, `# fail 1`, `# cancelled 0`, `# skipped 0`, `# todo 0`, `# duration_ms 1368.178166`; mã thoát 1; dòng hỏng duy nhất: `not ok 19 - TS-05 contracts/README FR-025 a demo user id beyond the integer range gets 401, not a server error` |
| Như trên, lần 2 | `# tests 63`, `# pass 62`, `# fail 1`, `# duration_ms 1427.250083`; mã thoát 1; cùng dòng hỏng TS-05 |
| Như trên, lần 3 | `# tests 63`, `# pass 62`, `# fail 1`, `# duration_ms 1409.174583`; mã thoát 1; cùng dòng hỏng TS-05 |
| Phân rã theo file (cả 3 lần giống nhau) | `tests/api.test.js` 14/14; `tests/waitlist.qa.test.js` 12/13; `tests/waitlist.test.js` 18/18; `tests/waitlist.unit.test.js` 18/18 |
| `npm run lint` | `eslint .` không báo lỗi, mã thoát 0 |

Nhận xét: 50 test của nhóm phát triển giữ nguyên kết quả đạt khi thêm file QA (không can thiệp nhau nhờ runner tuần
tự D3-11); kết quả ổn định qua 3 lần, test hỏng duy nhất là TS-05 và hỏng nhất quán (không phải test chập chờn).
Thông báo lỗi của TS-05: `Mong đợi 401 (header sai), nhận 500 {"error":"Lỗi máy chủ"}; mã lỗi gốc đã ghi log: 22003,22003`.

### 3.2 API Testing black-box trên máy chủ thật

| Bước | Lệnh | Kết quả |
| --- | --- | --- |
| 1 | `docker exec medbook-db-1 createdb -U medbook medbook_qa_server` | CSDL mới, 0 bảng trong `public` |
| 2 | `PORT=4320 DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_qa_server node server.js` (chạy nền, log ra file) | Log: `MedBook đang chạy tại http://localhost:4320`; migration tạo đủ 7 bảng, `waiting_list_entries` có `one_active_entry_per_patient_specialty` (`UNIQUE ... (patient_id, specialization_id) WHERE ((status)::text = 'active'::text)`), `waiting_list_entries_active_spec_idx`, CHECK `closed_at`, `priority`, `status`, ba khóa ngoại (kiểm bằng `pg_indexes`, `pg_constraint`) |
| 3 | `BASE_URL=http://localhost:4320 SMOKE_SNAPSHOT=<scratchpad>/smoke-snapshot.json node tests/qa/waitlist-api-smoke.js` | 15 dòng `PASS`, 1 dòng `FAIL TS-29 ... mong đợi 401, nhận 500 {"error":"Lỗi máy chủ"}`; `# tests 16`, `# pass 15`, `# fail 1`; mã thoát 1 |
| 4 | Dừng tiến trình (`kill`), chạy lại lệnh ở bước 2 trên cùng CSDL | Log lần 2 chỉ có `MedBook đang chạy tại http://localhost:4320` (migrate, seed chạy lại không lỗi) |
| 5 | `SMOKE_PHASE=after-restart BASE_URL=http://localhost:4320 SMOKE_SNAPSHOT=<scratchpad>/smoke-snapshot.json node tests/qa/waitlist-api-smoke.js` | `PASS TS-30`; `# tests 1`, `# pass 1`, `# fail 0`; mã thoát 0 |
| 6 | Dừng tiến trình | Cổng 4320 không còn tiến trình lắng nghe |

Lần chạy trên là lần chạy cuối, trên CSDL tạo lại từ đầu; một lần chạy thử trước đó (trước khi thêm hai trường hợp
`null` và `utf-16` vào TS-26) cho cùng kết quả 15/16, TS-29 hỏng.

### 3.3 Thông báo nguyên văn của `express.json()` (đóng E-14, QQ-05)

| Trường hợp | HTTP | Thông báo |
| --- | :---: | --- |
| JSON sai cú pháp (`{bad`) | 400 | `Expected property name or '}' in JSON at position 1` |
| JSON `null` ở gốc (chế độ `strict`) | 400 | `Unexpected token 'n', "null" is not valid JSON` |
| Body lớn hơn 100 kB | 413 | `request entity too large` |
| `Content-Type: application/json; charset=iso-8859-1` | 415 | `unsupported charset "ISO-8859-1"` |
| `Content-Type: application/json; charset=utf-16`, body UTF-8 | 400 | `Unexpected token ...` kèm một đoạn body bị giải mã sai thành ký tự lạ (không chép nguyên văn vì chứa ký tự ngoài bảng chữ) |
| `Content-Encoding: br` | 415 | `unsupported content encoding "br"` |

### 3.4 Dữ kiện từ log máy chủ

- Lần chạy 1 (39 dòng): 1 dòng khởi động; đúng **một** khối lỗi, ứng với yêu cầu duy nhất trả 500 (TS-29). Khối lỗi
  ghi `Error: Lỗi máy chủ` tạo bởi `toSafeError` (`safeError.js:10`) từ bộ xử lý lỗi cấp router
  (`waitingList.routes.js:44`), `statusCode: 500`, `cause: error: value "2147483648" is out of range for type
  integer`, `code: '22003'`, `routine: 'pg_strtoint32_safe'`, chuỗi gọi `userRepository.js:10` <-
  `authService.js:39` <- `demoAuth.js:5`. Lỗi gốc được giữ ở máy chủ, không trả cho client (đúng A-09, R-09).
- Các phản hồi 4xx không được ghi log (`server.js:42` chỉ ghi khi mã từ 500).
- Lần chạy 2 (sau khởi động lại): chỉ có dòng khởi động.
- Trạng thái CSDL sau cả hai pha: hai dòng `active` (id 1: An, Tim mạch, `high`; id 3: Nam, Da liễu, `normal`), không
  dòng nào có `closed_at`; `waiting_list_entries_id_seq.last_value = 4` (DF-02).

### 3.5 Dọn dẹp môi trường

| Việc | Lệnh | Kết quả |
| --- | --- | --- |
| Dừng máy chủ black-box | `kill <pid>` cho cả ba tiến trình đã chạy (một lần chạy thử, hai lần chạy cuối) | `ps -p` không còn tiến trình; cổng 4320 trống; không còn tiến trình `node server.js` cục bộ |
| Xóa CSDL tạm | `docker exec medbook-db-1 dropdb -U medbook medbook_qa`; `... dropdb -U medbook medbook_qa_server` | Danh sách CSDL còn lại: `medbook`, `postgres`, `template0`, `template1` |
| CSDL `medbook` | Không có lệnh nào trỏ tới | Không bị test, migrate, seed hay máy chủ QA đụng tới |

### 3.6 Tổng hợp Pass/Fail

| Mức | Số kịch bản | Pass | Fail | Kịch bản hỏng |
| --- | ---: | ---: | ---: | --- |
| Integration Testing (TS-01 đến TS-13) | 13 | 12 | 1 | TS-05 |
| API Testing black-box (TS-14 đến TS-30) | 17 | 16 | 1 | TS-29 |
| **Tổng** | **30** | **28** | **2** | Cùng một nguyên nhân: DF-01 |

Sau khi sửa DF-01 (mục 10): 30/30 Pass.

## 4. Defects và hành vi bất thường

| Mã | Phân loại | Mức độ (đề xuất) | Mô tả | Kỳ vọng và nguồn | Bằng chứng | Hướng xử lý đề xuất |
| --- | --- | --- | --- | --- | --- | --- |
| DF-01 | **Defect** (lệch hợp đồng và `api-specification.md`; không thuộc KI-01 đến KI-14) | Major (ban đầu ghi Minor; sửa theo IC-01: thang `review-report.md:22-24` xếp vi phạm hợp đồng vào Major) | API-01 và API-02 trả `500 {"error":"Lỗi máy chủ"}` khi `X-Demo-User-Id` là số nguyên vượt giới hạn integer của PostgreSQL (ví dụ `2147483648`, `99999999999`), thay vì 401 | "Header `X-Demo-User-Id` ... thiếu hoặc sai trả 401" (`contracts/README.md:34-35`); "401 `Không tìm thấy tài khoản demo`: mã đọc được nhưng không có người dùng tương ứng" (`api-specification.md:86`) | TS-05 hỏng ở cả 3 lần `npm test`; TS-29 hỏng trên máy chủ thật; log máy chủ mục 3.4 | **Đã sửa** theo D3-27 (a); TS-05, TS-29 đạt (mục 10) |
| DF-02 | **Anomaly** (không trái tài liệu) | Không áp dụng | `id` của mục chờ có khoảng trống: mỗi lần chèn bị chỉ mục chặn (409) vẫn tiêu thụ một giá trị của sequence (sequence của PostgreSQL không quay lui theo giao dịch) | Tài liệu chỉ yêu cầu `id` tăng dần để làm khóa phụ BR-04, không yêu cầu liên tục; `api-specification.md:115-116` chỉ nêu mục đầu tiên sau reset có `id = 1` | Black-box: mục của Nam có `id = 3` vì `id = 2` đã bị TS-16 (409) dùng; `last_value = 4` sau TS-30 | Không cần sửa; người viết test và tài liệu không giả định `id` liên tục |
| DF-03 | **Known Issue** (KI-04, D3-17, D3-24), xác nhận và bổ sung | Minor (đã được chấp nhận) | Lỗi của `express.json()` trả thông báo tiếng Anh (mục 3.3). Bổ sung: với `charset=utf-16` khai báo sai, bộ đọc chấp nhận charset rồi trả 400 kèm một đoạn body bị giải mã sai (thông báo phản chiếu nội dung yêu cầu); trường hợp này là 400, không phải 415 | FR-025 yêu cầu thông báo tiếng Việt; D3-17, D3-24 chấp nhận là Known Issue, backlog | TS-26, mục 3.3 | Gộp vào hạng mục backlog của D3-17 và RV-08; không chặn CT-01 |

**Phân tích sơ bộ DF-01** (để Bước 3 xác nhận):

- Chuỗi xử lý: `authService.authenticateByHeader` đọc header bằng `toInt` (`parseInt`, `authService.js:35`), chỉ loại
  giá trị 0 hoặc không phải số (`:36-38`), rồi truy vấn `users` với số vượt giới hạn integer (`:39`;
  `userRepository.js:10`); PostgreSQL báo `22003`; `demoAuth` chuyển lỗi (`demoAuth.js:7-8`); bộ xử lý lỗi cấp router
  đổi thành 500 `Lỗi máy chủ` (`waitingList.routes.js:43-45`).
- Mã gây lỗi là mã hiện có, không thuộc CT-01: `authService.js`, `userRepository.js`, `demoAuth.js` chỉ có commit
  `ca374e1` (baseline đầu khóa học) và không có thay đổi giữa `main` và `de48ace` (`git log`, `git diff --stat`);
  phạm vi CT-01 ở `development-handoff.md:77` (QG-1). Nhờ RV-01, API-01 và API-02 không lộ thông báo PostgreSQL (phần FR-025 của TS-05 đạt).
- Cùng nguyên nhân ở 13 endpoint cũ dùng `demoAuth` (IC-03): một lần thăm dò `GET /api/me` với cùng loại header trả 500 kèm nguyên văn
  thông báo PostgreSQL (HT-GAP-06, KI-13); phần này ngoài phạm vi CT-01 (QS-11), chỉ ghi làm bằng chứng nguyên nhân gốc.
- Tác động: client không phân biệt được lỗi xác thực với lỗi máy chủ; mỗi yêu cầu như vậy sinh một khối log lỗi ở máy
  chủ. Không làm đổi dữ liệu, không lộ dữ liệu; chỉ xảy ra khi header bị sửa tay (xác thực demo vốn giả mạo được).

## 5. Acceptance Criteria đã được xác minh

| AC | Kết quả | Bằng chứng QA | Bằng chứng hiện có |
| --- | --- | --- | --- |
| AC-1.1 | Đã xác minh | TS-01, TS-14, TS-20 (máy chủ thật), TS-02 (thời điểm vào do máy chủ ghi) | I-01, U-09, U-14 |
| AC-1.2 (phần CT-01: ghi bác sĩ chỉ định) | Đã xác minh | TS-15 | I-02, I-16, U-10 |
| AC-1.3 | Đã xác minh | TS-08 (đồng thời), TS-06 | I-03 |
| AC-1.4 | Đã xác minh | TS-07 (10 yêu cầu đồng thời), TS-16, TS-30 (sau khởi động lại), TS-09 | I-04, I-05, U-11 |
| AC-1.5 | Đã xác minh | TS-03, TS-24, TS-25 | I-06, I-07, U-02, U-03 |
| AC-1.6 | Đã xác minh | TS-03, TS-17, TS-18, TS-28 | I-08, I-09, I-17, U-04 đến U-08 |
| AC-1.7 (thêm, xem) | Đã xác minh | TS-19 (hai bệnh nhân, cả POST và GET), TS-27 (API-03 không tồn tại) | I-10, U-01, U-13 |
| Hợp đồng không có AC: 401 xác thực demo | Đã xác minh sau khi sửa DF-01 (lần đầu: chưa đạt một phần) | TS-04, TS-23; TS-05, TS-29 đạt sau khi sửa (mục 10) | I-11 |
| Hợp đồng không có AC: 400 `status` sai, thứ tự API-02, 500 `Lỗi máy chủ` | Đã xác minh | TS-10, TS-11, TS-21, TS-22; TS-05 (phần không lộ chi tiết) | I-12, I-13, I-15, I-18 |
| Vế "thêm lại được" của AC-6.1 (API-01) | Đã xác minh một phần, tiền điều kiện tạo bằng SQL | TS-09 | Không có |

## 6. Nội dung chưa được kiểm thử

| Nội dung | Lý do | Nguồn |
| --- | --- | --- |
| Vế "chỉ slot của bác sĩ Tuấn phù hợp" của AC-1.2; `pendingOffer` có giá trị (AC-5.1 đến AC-5.3); chức năng gỡ (AC-1.7 phần gỡ, AC-6.x); API-03 đến API-06; Offer Engine | Ngoài phạm vi CT-01; chỉ kiểm ranh giới (TS-27, KI-01) | QS-08; D3-03, D3-04, D3-06 |
| End-to-End Testing qua giao diện | Không chọn theo D3-26 (CT-01 không có giao diện) | QS-09; QQ-04 |
| Hiệu năng, tải | Không có ngưỡng | QS-10; NFR-13; QQ-01 |
| Lỗi 500 do CSDL mất kết nối trên máy chủ thật | Dừng container `medbook-db-1` sẽ làm gián đoạn ứng dụng `medbook-app-1` đang chạy; nhánh này đã có I-15 trong tiến trình | I-15; QR-11 |
| RR-06 (tham chiếu bị xóa giữa kiểm tồn tại và chèn) | Không có endpoint xóa bệnh nhân, chuyên khoa, bác sĩ để tạo tình huống | RR-06, KI-12 |
| Migration nâng cấp từ một CSDL đã có dữ liệu của phiên bản trước CT-01 | Chỉ kiểm CSDL trống (TS-14) và chạy lại trên CSDL đã có ENT-01 (TS-13, TS-30). **Cần xác nhận** có cần kiểm không | QR-07 |
| PostgreSQL không có ICU; CSDL của CI (`postgres:16`, `.github/workflows/ci.yml:14`) | Chỉ có image `postgres:16-alpine` cục bộ; CI chưa được chạy trong bước này. **Cần xác nhận** | KI-11; QQ-07 |
| Giả mạo `X-Demo-User-Id`, hành vi nội bộ của 16 endpoint cũ | Constitution chấp nhận; ngoài phạm vi | QS-11; RR-08, KI-13 |
| Nhiều tiến trình máy chủ cùng ghi một CSDL | Kiến trúc một tiến trình; đồng thời chỉ kiểm trong một tiến trình (TS-07, TS-08) | `waitlist-feature.md` mục 1.1 |

## 7. Kết luận của AI

- 30 kịch bản (13 Integration, 17 API black-box): 28 Pass, 2 Fail; hai kịch bản hỏng cùng nguyên nhân DF-01.
- CT-01 đáp ứng AC-1.1 đến AC-1.7 trong phạm vi đã bàn giao, kể cả khi kiểm trên tiến trình máy chủ thật với CSDL mới:
  chống trùng đúng với 10 yêu cầu đồng thời, không chặn nhầm cặp khác, thứ tự hàng chờ không bị thao túng từ client,
  ràng buộc ENT-01 sẵn sàng cho CT-04, CT-07, dữ liệu giữ nguyên khi khởi động lại, collation ICU có sẵn trên image
  của bài tập.
- Phát hiện một Defect mức Minor (DF-01) nằm ở mã xác thực hiện có, quan sát được trên API-01, API-02; một Anomaly
  (DF-02) không cần sửa; xác nhận và bổ sung một Known Issue (DF-03).
- Các khoảng trống Activity 1 để lại cho QA đã được đóng: ví dụ curl đã chạy trên máy chủ thật, thông báo 413, 415 đã
  ghi nguyên văn, các mục của `unit-test-report.md` mục 5 thuộc CT-01 và HC3-04 đã có kịch bản.
- Lần thực thi đầu, `npm test` có mã thoát 1 do TS-05 khẳng định hành vi đúng hợp đồng (không làm yếu test). Sau khi
  nhóm chọn sửa DF-01 (D3-27, mục 10), `npm test` đạt 63/63 và black-box đạt 16/16, 1/1.

## 8. Quyết định Human đề xuất

| Mã | Câu hỏi | Phương án | AI đề xuất | Ảnh hưởng nếu chọn khác | Nguồn | Nhóm xác nhận |
| --- | --- | --- | --- | --- | --- | --- |
| D3-27 | Xử lý DF-01 (header ngoài giới hạn integer trả 500 thay vì 401) | (a) Return to Development: `authenticateByHeader` coi mã ngoài khoảng 1 đến 2147483647 là header không hợp lệ (401 `Tài khoản demo không hợp lệ`), thêm test hồi quy; (b) ghi Known Issue mới, đưa vào backlog cùng RV-08, HT-GAP-11; (c) chỉ đổi lỗi `22003` thành 401 trong bộ xử lý lỗi của router danh sách chờ | (b) cho lần bàn giao CT-01 (Minor, không lộ và không đổi dữ liệu), kèm (a) là task sửa riêng ở backlog vì thay đổi chạm mã xác thực dùng chung của 16 endpoint (Nguyên tắc I cần Human duyệt) | (a) ngay: đổi hành vi của 16 endpoint cũ ở đúng trường hợp này (từ 500 lộ thông báo PostgreSQL thành 401 đúng HT-BR-02), cần chạy lại 14 test cũ; (c): route xử lý chi tiết lỗi CSDL của tầng xác thực, lệch phân lớp (Nguyên tắc III), không khuyến nghị | DF-01; `contracts/README.md:34-35`; `api-specification.md:86`; `authService.js:35-39` | **Sửa: chọn (a)**, sửa ngay (khác đề xuất (b) của AI). Đã áp dụng, mục 10 |
| D3-28 | Giữ TS-05 trong `npm test` thế nào khi DF-01 chưa được sửa | (a) giữ nguyên, `npm test` và CI (`.github/workflows/ci.yml:54-55`) báo đỏ cho đến khi sửa; (b) đánh dấu `todo: "DF-01"` của `node:test` cho TS-05 (khẳng định giữ nguyên, kết quả vẫn hiển thị, không làm hỏng mã thoát) và bỏ dấu khi sửa xong; (c) chuyển TS-05 ra khỏi `npm test` | (a) nếu D3-27 chọn sửa ngay; (b) nếu D3-27 chọn Known Issue. QA chưa áp dụng phương án nào: TS-05 hiện khẳng định hành vi đúng hợp đồng và hỏng | (c): mất tín hiệu hồi quy tự động cho DF-01 | DF-01; `tests/waitlist.qa.test.js:212` | (a), theo lựa chọn sửa ngay ở D3-27: TS-05 giữ trong `npm test` làm test hồi quy và đã đạt |

## 9. Human checkpoint

| Câu hỏi Human Review (workbook) | Kết luận đề xuất | Căn cứ và quyết định |
| --- | --- | --- |
| **HQ2-01** Review các test scenarios và test source code | Đạt: 30 kịch bản đều có mục tiêu, BR hoặc AC, test data, Expected Result (mục 2); mã theo `node:test`, `node:assert`, `fetch`, không thêm dependency, `npm run lint` sạch; tên test bắt đầu bằng mã TS và ghi BR, AC; không lặp I-01 đến I-18 (mục 2.3) | Nhóm cần đọc mã ở `tests/waitlist.qa.test.js`, `tests/qa/`. Điểm cần chú ý: TS-09 đến TS-12 ghi trực tiếp vào CSDL để tạo tiền điều kiện (D3-26, QQ-03). **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ2-02** Thực thi kiểm thử trên môi trường phù hợp | AI đã chạy trên môi trường cục bộ: PostgreSQL 16 Docker của bài tập, CSDL tạm riêng, máy chủ thật ở cổng 4320 (mục 1.2, 3) | Nhóm chạy lại các lệnh ở mục 3.1, 3.2 trên máy của nhóm hoặc CI, luôn với CSDL riêng (không dùng `medbook`). Môi trường CI (`postgres:16`) chưa được chạy. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ2-03** Xác nhận kết quả thực thi | Lần đầu 28/30 Pass (`npm test` 62/63, black-box 15/16 và 1/1); sau khi sửa DF-01: 30/30 Pass (`npm test` 63/63 ổn định 3 lần, black-box 16/16 và 1/1) | Mục 3.1 đến 3.6, mục 10. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ2-04** Ghi nhận các defects | DF-01: Defect, Major (sửa từ Minor, IC-01); DF-02: Anomaly, không sửa; DF-03: Known Issue đã được chấp nhận (KI-04, D3-17, D3-24), bổ sung bằng chứng | Mục 4; DF-01 được nhóm xác nhận là Defect và chọn sửa ngay (D3-27, D3-28, 2026-12-09). Phân loại DF-02, DF-03: **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ2-05** Quyết định có cần chuyển sang bước phân tích lỗi hay không | Có, chuyển sang Bước 3: phân tích nguyên nhân gốc và phạm vi ảnh hưởng của DF-01 (mã xác thực dùng chung, 16 endpoint cũ), đánh giá DF-03 trong hạng mục backlog D3-17, tổng hợp rủi ro còn lại (mục 6) làm đầu vào cho đánh giá Release Readiness | DF-01 lệch hợp đồng và làm `npm test` hỏng; cần quyết định D3-27, D3-28 trước khi đánh giá sẵn sàng phát hành. **Đã xác nhận** (nhóm, 2026-12-09) |

**Quyết định cuối cùng của Human**: nhóm đã quyết định D3-26 (a), D3-27 (a: sửa ngay DF-01), D3-28 (a) ngày 2026-12-09.
HQ2-01 đến HQ2-03 và HQ2-05 đã được nhóm xác nhận ngày 2026-12-09 (tổng hợp ở `human-decisions.md`).

## 10. Cập nhật sau khi sửa DF-01 (D3-27)

Nhóm xác nhận DF-01 là Defect và chọn phương án (a) của D3-27: sửa ngay, thay cho đề xuất (b) (ghi Known Issue) của AI.
TS-05 giữ trong `npm test` làm test hồi quy (D3-28 (a)).

| Mục | Nội dung |
| --- | --- |
| Thay đổi mã | `src/services/authService.js:35-40`: sau khi đọc header bằng `toInt`, mã có giá trị tuyệt đối lớn hơn `POSTGRES_INT_MAX` (2147483647) trả 401 `Tài khoản demo không hợp lệ` thay vì đi vào truy vấn. `src/utils/validate.js`: xuất thêm hằng `POSTGRES_INT_MAX` có sẵn |
| Phạm vi thay đổi | Chỉ đổi các yêu cầu trước đây trả 500 (lỗi `22003`). Mã trong giới hạn giữ nguyên hành vi cũ, kể cả số âm như `-5` (vẫn 401 `Không tìm thấy tài khoản demo`), nên phương án (a) được hiện thực hẹp hơn mô tả "ngoài khoảng 1 đến 2147483647" ở mục 8 để không đổi thông báo của 13 endpoint cũ dùng `demoAuth` (Nguyên tắc I) |
| Test bổ sung | TS-05 mở rộng sang cận dưới: `BELOW_INT_RANGE_ID = "-2147483649"` (`tests/qa/waitlist-qa-data.js`). Thăm dò trước khi sửa: `2147483648` và `-2147483649` đều trả 500; `-5` trả 401 |
| RED | `node --test --test-name-pattern="TS-05" tests/waitlist.qa.test.js` trước khi sửa: `not ok 5 - TS-05`, "Mong đợi 401 (header sai), nhận 500 ...; mã lỗi gốc đã ghi log: 22003,22003,22003,22003" |
| GREEN: `npm test` | 3 lần liên tiếp: `# tests 63 # pass 63 # fail 0` (14 test cũ, 18 unit test, 18 API test, 13 test QA) |
| GREEN: lint | `npx eslint .` mã thoát 0 |
| GREEN: black-box trên máy chủ thật | Máy chủ từ mã đã sửa, cổng 4320, CSDL trống `medbook_qa_server`: pha chính `# tests 16 # pass 16 # fail 0` (TS-29 PASS); sau khi khởi động lại: `# tests 1 # pass 1 # fail 0` (TS-30). Log máy chủ của hai lần chạy không có dòng lỗi |
| Môi trường | CSDL tạm `medbook_qa`, `medbook_qa_server` đã xóa; không còn tiến trình ở cổng 4320; ứng dụng `medbook-app-1` (cổng 4300) vẫn chạy, `/health` trả 200; CSDL `medbook` không bị đụng tới |

Tổng hợp sau khi sửa: 30/30 kịch bản Pass (13 Integration, 17 API black-box). Ảnh hưởng tới 13 endpoint cũ dùng
`demoAuth` và đề xuất test hồi quy được phân tích ở `test-analysis-report.md`.

Ghi chú (IC-02): câu "mã trong giới hạn giữ nguyên hành vi cũ" ở bảng trên sai với đúng một giá trị, `-2147483648`, do
phép so sánh `Math.abs`; Bước 3 phát hiện (DF-04) và đã sửa ở mục 11.

## 11. Cập nhật sau Bước 3 (DF-04, D3-29, D3-30, RT-05)

Bước 3 (`test-analysis-report.md`) phát hiện DF-04: phép so sánh `Math.abs(id) > POSTGRES_INT_MAX` của mục 10 từ chối cả
`-2147483648`, một giá trị integer hợp lệ, làm thông báo đổi từ `Không tìm thấy tài khoản demo` thành `Tài khoản demo
không hợp lệ` (vẫn 401). Nhóm chọn thêm test hồi quy cho endpoint cũ (D3-30 (a)); DF-04 được sửa theo phương án (b) của
D3-29 vì nằm trong phạm vi bản sửa DF-01 đã được duyệt (D3-27).

| Mục | Nội dung |
| --- | --- |
| Thay đổi mã | `src/utils/validate.js`: thêm `POSTGRES_INT_MIN = -2147483648` và `isPostgresInt(number)`; `src/services/authService.js:35-41`: từ chối khi `!id \|\| !isPostgresInt(id)`. Mọi mã trong khoảng integer, kể cả hai cận, đi vào truy vấn như trước khi sửa DF-01 |
| Test mới (D3-30) | `tests/auth.unit.test.js` (RT-03, 3 test: repository giả lập, mã ngoài khoảng không tới CSDL, mã trong khoảng kể cả hai cận có truy vấn); `tests/auth.regression.test.js` (RT-01: 13 endpoint cũ dùng `demoAuth` x 3 header ngoài khoảng -> 401, không log lỗi, dữ liệu lịch hẹn và slot không đổi; RT-02: `2147483647`, `-5`, `-2147483648` trên `/api/me` và API-02 -> 401 `Không tìm thấy tài khoản demo`; RT-04: `2abc` -> người dùng 2, `1e10` -> người dùng 1, hành vi kế thừa HT-GAP-11 không đổi). `tests/api.test.js` không sửa |
| RED | Trước khi sửa DF-04: `tests/auth.unit.test.js` `pass 2`, `fail 1` (test cận dưới); `tests/auth.regression.test.js` `pass 2`, `fail 1` (RT-02, `/api/me` với `-2147483648` nhận `Tài khoản demo không hợp lệ`) |
| GREEN: `npm test` (CSDL Docker cục bộ `postgres:16-alpine`) | 3 lần: `# tests 69 # pass 69 # fail 0` (14 cũ, 18 unit CT-01, 18 API CT-01, 13 QA, 3 RT-03, 3 RT-01/02/04); `npx eslint .` mã thoát 0 |
| RT-05: môi trường CI | Container tạm `postgres:16` (PostgreSQL 16.16 Debian, đúng image của `.github/workflows/ci.yml:14`), chạy đúng các bước của CI: `npm run db:migrate`, `npm run db:seed`, rồi `npm test` 3 lần: `# tests 69 # pass 69 # fail 0`. `pg_collation` có `vi-x-icu`, `vi-VN-x-icu`, nên KI-11 không xảy ra trên image CI. Container đã dừng và tự xóa. GitHub Actions chưa chạy vì chưa commit, chưa push |
| Black-box (mã cuối, sau DF-04) | Máy chủ cổng 4320, CSDL trống `medbook_qa_server`: pha chính `# tests 16 # pass 16 # fail 0`; sau khi khởi động lại `# tests 1 # pass 1 # fail 0`; log máy chủ không có dòng lỗi. CSDL tạm đã xóa; `medbook-app-1` vẫn trả `/health` 200 |

Tổng hợp: 30/30 kịch bản QA Pass; DF-01, DF-04 đã sửa và có test hồi quy trong `npm test`.
