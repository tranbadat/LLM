# Tasks: Quản lý linh hoạt danh sách chờ (Waiting List)

## Phân tách nguồn quyết định

| Loại | Nội dung |
| --- | --- |
| **Human quyết định** | D-01 đến D-54 (Clarifications của `spec.md`, bảy phiên), trong đó D-24 chọn phương án B (`research.md` R-01). D-38 đến D-46 (phiên 2026-12-09) áp trực tiếp vào task: D-38, D-39 -> T033, T034, T071; D-40 -> T026; D-41 -> T007, T083, T093; D-42 -> T083, T091, T093; D-43 -> Phase 11; D-44 -> T018, T034, T077, T090, T098, T110, T111, T112. Quyết định WB-3: D3-01 (chỉ CT-01 ở workshop), D3-03, D3-04, D3-05, D3-06, D3-11, D3-12, D3-22, D3-27, D3-29. Thứ tự đợt và các Human checkpoint theo prompt bước 13 và hướng dẫn bước 18, 20, 21, 22; D-45 (ngưỡng và cách đo SC-001 đến SC-008) -> T083, T084, T132, T141; D-46 (chặn chấp nhận slot đã bắt đầu, FR-033) -> T067, T142; D-47 (savepoint cho từng ứng viên của Engine) và D-48 (biến cấu hình rỗng là giá trị sai) chốt ở T042; D-49 (`lock_timeout` 2 giây cho mỗi giao dịch của lượt quét, CX-01) -> T093; D-50 (lượt quét đầu tiên chạy ngay khi `startSweeper()` được gọi, CX-05) -> T090, T093, T094 (phiên 2026-12-10); D-51 (hai bước của lượt quét khóa slot trước bằng `for update skip locked` theo thứ tự mã slot, finding F1) -> T092, T093 (phiên 2026-12-10, checkpoint sau Phase 11); D-52 (bố cục thẻ đề xuất) và D-53 (nhãn tiếng Việt trên giao diện, CX-02) -> T119 đến T130 (phiên 2026-12-10, Human checkpoint T119); D-54 (cách đo và ngưỡng coverage, CX-04) -> T138 (phiên 2026-12-10, Human checkpoint T131); các quyết định sửa giao diện của Human checkpoint T131 (M1, M2, L1 đến L6, L13) -> T123 đến T129, ghi chú dưới T131 |
| **AI đề xuất** (đã qua `/speckit-analyze` 2026-12-09, chạy lại 2026-12-15; Human rà ở các checkpoint T042, T082, T119, T131) | Phân rã T001 đến T142 (T143, T144 do `/speckit-converge` thêm ở Phase 15), thứ tự, cờ [P]; chia phase theo story và cắt theo đợt; bố cục file test mới và `tests/helpers/offerFixtures.js` (`plan.md` chỉ nêu `tests/waitlist.test.js`); hàm `handleSlotFreedAfterCommit` gom khối bắt lỗi của R-03 (T041); vị trí hàm khóa dòng bệnh nhân, mục chờ (T039) và `hasActiveOverlap` (T066); tạo lịch hẹn trước `markAccepted` (T067, xem B-01); kiểm tra cấu hình ở bước đầu của `start()` (T013); kiểm biên lead time bằng 30 phút cộng trừ 10 giây (T029); cách giả lập lỗi Engine, khởi động lại và thời gian trong test (T047, T083, T090); thêm `public/js/main.js` vào phạm vi (T129); tên và giá trị các hằng số kiểm thử ở mục quy ước; cách helper đưa đề xuất về quá hạn, đổi trạng thái bằng SQL và `require` trễ Engine (T006); cột "Ai trả lời, khi nào" của bảng CX bên dưới (trừ CX-03) |
| **Cần xác nhận** | CX-01 giá trị `lock_timeout` của lượt quét (T093; đã giải quyết: Human D-49, 2026-12-10); CX-02 nhãn tiếng Việt của mức ưu tiên và trạng thái mục chờ trên giao diện (gộp vào T119; đã giải quyết: Human D-53, 2026-12-10); CX-03 thời điểm soạn ADR-008 (đã giải quyết: ADR-008 soạn ngày 2026-12-09 theo D-24); CX-04 cách đo và ngưỡng coverage khi chạy qua `tests/run-serial.js` (T138; đã giải quyết: Human D-54, 2026-12-10, Human checkpoint T131); CX-05 lượt quét đầu tiên chạy ngay khi khởi động hay sau một chu kỳ (T090, T094; đã giải quyết: Human D-50, 2026-12-10). Còn mở: không còn (CX-04 đóng ngày 2026-12-10 tại T131). Chi tiết ở bảng dưới; AI không tự quyết giá trị của CX nào |

**Điểm Cần xác nhận** (Nguyên tắc VI; điểm thiết kế mức hiện thực, không phải quy tắc nghiệp vụ, nên `spec.md`,
`plan.md`, `research.md` ghi "không còn câu hỏi nghiệp vụ" và dẫn về bảng này):

| Mã | Thiếu gì | Vì sao quan trọng | Ai trả lời, khi nào | Task chờ |
| --- | --- | --- | --- | --- |
| CX-01 | Giá trị `lock_timeout` của hai giao dịch ngắn trong lượt quét; Human mới chấp nhận việc dùng, chưa chọn giá trị (B-08) | Quá ngắn thì lượt quét thường bỏ cuộc khi gặp giao dịch chấp nhận đang giữ khóa, đề xuất quá hạn chờ thêm chu kỳ (ảnh hưởng SC-003); quá dài thì lượt quét treo và các lượt sau bị bỏ qua do cờ đang chạy | **Đã giải quyết** 2026-12-10: Human D-49 (2 giây cho mỗi giao dịch, hằng số `SWEEP_LOCK_TIMEOUT_MS = 2000`; ghi ở `spec.md` phiên 2026-12-10, `research.md` R-07, `plan.md` CMP-02; câu chữ lý do sửa ở checkpoint sau Phase 11, finding F2: `lock_timeout` giới hạn từng lần chờ khóa, không giới hạn cả giao dịch) | T093 |
| CX-02 | Nhãn tiếng Việt của mức ưu tiên (`urgent`, `high`, `normal`) và trạng thái mục chờ (`active`, `fulfilled`, `removed`) trên giao diện | Nhân viên đọc các nhãn này để điều phối; giao diện phải dùng tiếng Việt; chưa có nguồn, chỉ nhãn trạng thái đề xuất có AI đề xuất ở `contracts/offers.md` | **Đã giải quyết** 2026-12-10: Human D-53 tại T119 (bộ A: `urgent` "Khẩn cấp", `high` "Ưu tiên cao", `normal` "Bình thường"; `active` "Đang chờ", `fulfilled` "Đã có lịch", `removed` "Đã gỡ"; xác nhận nhãn trạng thái đề xuất của `contracts/offers.md`; ghi ở `spec.md` phiên 2026-12-10, `research.md` R-11) | T119, T120 |
| CX-03 | Thời điểm soạn ADR-008 cho tầng `src/engine/` (IS-03) | `src/engine/` là tầng mới ngoài khuôn route -> service -> repository (Nguyên tắc III, R-02); thiếu ADR thì code review bước 23 không có bản ghi quyết định kiến trúc để đối chiếu | Human, trước CT-02 (`bai-nop/day3/activity1-development/human-decisions.md` mục F) | **Đã giải quyết** 2026-12-09: nguồn là D-24 và `ArchitectureDecision.md` mục 9, 11 (soạn ADR-008 và làm rõ Nguyên tắc III trước `/speckit-tasks`); đã soạn `doc/adr/008-offer-engine-in-process.md`, constitution v1.0.2; câu chữ duyệt ở T042 |
| CX-04 | Cách đo coverage khi `npm test` chạy qua `tests/run-serial.js` và ngưỡng đạt | Runner chạy từng file qua `run()` của `node:test`, chưa xác định cách gom số liệu coverage qua runner này; không có ngưỡng thì T138 không có tiêu chí đạt | **Đã giải quyết** 2026-12-10: Human D-54 tại Human checkpoint T131 (`node --experimental-test-coverage tests/run-serial.js` trên cơ sở dữ liệu kiểm thử riêng, có sẵn trong Node 20.9; mỗi file đích của T138 đạt ít nhất 80% số dòng và ít nhất 80% số nhánh; ghi ở `spec.md` phiên 2026-12-10, `research.md` R-10, T138) | T138 |
| CX-05 | Lượt quét đầu tiên chạy ngay khi `startSweeper()` được gọi hay sau một chu kỳ (B-09) | Quyết định đề xuất quá hạn trong lúc ứng dụng dừng (MA-03) được xử lý ngay khi khởi động hay trễ thêm tối đa một chu kỳ; đổi kỳ vọng của T090, T094 và thử tay K-6 | **Đã giải quyết** 2026-12-10: Human D-50 (lượt quét đầu tiên chạy ngay khi `startSweeper()` được gọi, sau migrate và seed, rồi lặp mỗi `OFFER_SWEEP_INTERVAL_SECONDS` giây; ghi ở `spec.md` phiên 2026-12-10, `research.md` R-07, `plan.md` CMP-02) | T090, T094 |

**Input**: `specs/001-waiting-list/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`,
`quickstart.md`); `.specify/memory/constitution.md` v1.0.3 (PATCH 2026-12-10, finding F4 ở checkpoint sau Phase 11); `bai-nop/day3/activity1-development/task-plan.md`
(CT-01 đến CT-10); `bai-nop/day2/design-context/RequirementTraceability.md:150-155` (MA-03 đến MA-08).

**Prerequisites**: `plan.md` (Constitution Check PASS), `spec.md` (US-01 đến US-06, 53 AC, FR-001 đến FR-032,
BR-01 đến BR-16, D-01 đến D-54; FR-033).

**Tests**: bắt buộc. Nguồn: Nguyên tắc VIII (mỗi AC có ít nhất một ca kiểm thử trỏ đúng mã; luồng chạm chỉ mục
duy nhất có kiểm thử đồng thời), prompt bước 13, D-44. Test viết trước và phải đỏ trước khi hiện thực.

**Organization**: phase theo user story, cắt theo đợt hiện thực của hướng dẫn; Human checkpoint giữa các đợt.
Mỗi task ghi nhãn CT-xx của `task-plan.md` để truy vết về kế hoạch.

**Người thực hiện**: Trần Bá Đạt - MSSV 20252129M - IT5433, Phần B bước 13 (`/speckit-tasks`), 2026-12-09.

**Prompt của bước 13** (`../HUONG-DAN-DAY-DU.md`):

```text
Chia theo user story để mỗi story có thể kiểm thử độc lập. Thứ tự: migration + repository -> Offer Engine
(matching, tạo offer) -> hook sau commit ở hủy lịch / mở lại slot -> accept/decline + xử lý conflict ->
sweeper timeout -> API my-offers/waiting-list -> giao diện. Mỗi task có đường dẫn file và trỏ về AC tương ứng.
Có task test cho từng AC, gồm test đồng thời.
```

## Format: `[ID] [P?] [Story] CT-xx - Mô tả`

- `[X]`: đã xong, kèm commit và file test làm bằng chứng (CT-01, workshop D3-01), hoặc diff tài liệu với task
  chỉ sửa tài liệu (T004); `/speckit-converge` không tạo lại.
- **[P]**: chạy song song được (khác file, không phụ thuộc task chưa xong).
- **[USx]**: user story của task (US1 đến US6). Setup, Foundational, Human checkpoint, CT-10 và Polish không
  có nhãn story.
- **CT-xx**: coding task của `task-plan.md`; task dùng chung ghi nhiều CT.
- Mã truy vết trong mô tả: `AC-x.y`, `BR-xx`, `FR-xxx`, `MA-xx`, `D-xx`, `R-xx`, `CMP-xx`, `API-xx`,
  `HT-xx`; nơi định nghĩa từng tiền tố ở "Bảng tra mã" bên dưới.

## Quy ước đường dẫn và ràng buộc chung

- Dự án một khối: `server.js`, `src/` (route -> service -> engine -> repository), `public/`, `tests/`.
- Ràng buộc áp cho mọi task (constitution): 16 endpoint HT-API-01 đến HT-API-16 giữ hợp đồng; `tests/api.test.js`
  (14 test) không sửa; dependency runtime chỉ `express`, `pg` (module có sẵn của Node như `node:test`,
  `node:child_process`, `timers` không phải dependency); SQL tham số hóa `$1, $2, ...`, không ORM, không query
  builder; mọi đổi `slots.status` nằm trong giao dịch có `select ... for update`; chuyển trạng thái khác bằng
  câu lệnh có điều kiện và kiểm số dòng đã đổi; thứ tự khóa toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ
  (R-05, R-13); quyền sở hữu kiểm ở service; thông báo lỗi tiếng Việt, lỗi không lường trước của route mới đi
  qua `toSafeError` (500 `Lỗi máy chủ`); Engine ở `src/engine/` không `require` service hay route (R-02); mỗi
  file không quá 800 dòng.
- Kiểm thử: `npm test` chạy mọi `tests/*.test.js` tuần tự qua `tests/run-serial.js`; tên test bắt đầu bằng mã
  AC (hoặc MA, FR, D) mà nó chứng minh; test tích hợp dùng HTTP thật và CSDL thật, không mock; unit test service
  dùng repository giả lập (D3-05, D3-12); giả lập lỗi Engine theo `quickstart.md` mục 5 bằng `t.mock.method`
  trong tiến trình test. `npm test` xóa sạch dữ liệu (HT-GAP-14): `DATABASE_URL` luôn trỏ tới CSDL kiểm thử
  riêng, không dùng CSDL `medbook` đang phát triển.
- Hằng số kiểm thử có tên (AI đề xuất, Human duyệt ở T042; khai báo trong `tests/helpers/offerFixtures.js`, T006):
  `CONCURRENCY_ROUNDS = 20` là số vòng lặp của mỗi test đồng thời hai bên (T035, T056, T058, T088, T112, T113);
  `MIXED_CONCURRENCY_ROUNDS = 50` là số vòng của phép trộn T135; `STARTUP_EXIT_TIMEOUT_MS = 5000` là thời hạn để
  tiến trình cấu hình sai thoát mã 1 (T008); `STARTUP_READY_TIMEOUT_MS = 15000` là thời hạn chờ dòng "MedBook đang
  chạy" khi cấu hình hợp lệ (T008, thêm ở CT-02); `LEAD_TIME_TOLERANCE_SECONDS = 10` là sai số biên lead time (T029,
  `research.md` R-10); `EXPIRY_EDGE_MS = 100` là khoảng cách tối đa giữa `expires_at` và lúc gửi đồng thời chấp nhận
  và `sweepOnce()` (T088).
- Thời gian: test tạo slot với giờ tương đối theo Asia/Ho_Chi_Minh, đưa đề xuất về quá hạn bằng SQL (dời cả
  `created_at` và `expires_at` lùi cùng một khoảng để giữ CHECK `expires_at > created_at`) và gọi `sweepOnce()`
  trực tiếp (R-10); đổi trạng thái đề xuất hoặc đóng mục chờ bằng SQL luôn ghi kèm `closed_at` (và
  `superseded_reason` khi `superseded`) theo CHECK của ENT-01, ENT-02 (`data-model.md` mục 2, 3); test không khởi
  động sweeper (R-07).

**Bảng tra mã** (finding I8; mã định nghĩa ngoài thư mục tính năng chỉ dùng để truy vết, nội dung có nguồn trong
`spec.md` hoặc file của thư mục này):

| Mã | Ý nghĩa | Nơi định nghĩa |
| --- | --- | --- |
| `US-xx`, `AC-x.y`, `FR-xxx`, `BR-xx`, `SC-xxx`, `D-xx`, `OQ-xx` | Story, tiêu chí chấp nhận, yêu cầu, quy tắc nghiệp vụ, chỉ số thành công, quyết định Human, câu hỏi mở | `spec.md` |
| `R-01` đến `R-13` | Quyết định kỹ thuật | `research.md` |
| `R-24` đến `R-26` | Hạn chế đã biết (finding review yêu cầu), cùng tiền tố nhưng khác `R-xx` của `research.md` | `bai-nop/day2/design-context/ImpactAnalysis.md` mục 1.6 (gốc: `bai-nop/day2/requirement-context/RequirementReview.md`); R-24, R-25 ở Assumptions, R-26 ở Edge Cases của `spec.md` |
| `CMP-xx`, `F-Wx` | Thành phần, luồng xử lý | `plan.md` |
| `ENT-xx`, `I-Wx` | Bảng mới, bất biến | `data-model.md` |
| `API-xx`, `K-x` | Endpoint mới, kịch bản thử tay | `contracts/`, `quickstart.md` |
| `CHKxxx` | Mục kiểm tra chất lượng yêu cầu | `checklists/offer-engine.md` |
| `HT-xx` (`HT-BR`, `HT-GAP`, `HT-API`, `HT-CMP`, `HT-ENT`) | Hiện trạng MedBook | `context/boi-canh-chung/` |
| `MR-xx`, `MA-xx`, `MB-xx`, `UC-xx`, `IS-xx` | Yêu cầu còn thiếu, AC còn thiếu, quy tắc còn thiếu, thành phần chưa dùng, gợi ý cải tiến | `bai-nop/day2/design-context/RequirementTraceability.md` mục 2, 3, 4, 5, 7 |
| `RSK-xx` | Rủi ro bảo mật và độ tin cậy | `bai-nop/day2/design-context/SecurityReliabilityReview.md` |
| `EF-xx`, `INT-xx` | Luồng ngoại lệ, lời gọi nội bộ | `bai-nop/day2/design-context/InteractionFlow.md` mục 3, `ApiEventCatalogue.md` mục 3 |
| `CT-xx` | Coding task | `bai-nop/day3/activity1-development/task-plan.md` |
| `D3-xx` | Quyết định Day 3 | `bai-nop/day3/README.md` mục 5 (chỉ tới `development-context.md` mục 9, `coding-log.md`, `human-decisions.md`, `activity2-qa/human-decisions.md`) |
| `TS-xx`, `RT-xx`, `DF-xx` | Ca kiểm thử QA, test hồi quy, defect | `bai-nop/day3/activity2-qa/` (`test-execution-report.md`, `test-analysis-report.md`, `human-decisions.md`) |
| `T0xx`, `CX-xx`, `B-xx` | Task, điểm Cần xác nhận, bất nhất | File này |

## Trạng thái nền (không làm lại)

- Nhánh `feature/waitlist`, HEAD `7667113` lúc lập task. CT-01 hiện thực ở commit `98b5acd`; bổ sung `0dcef3a` (D3-22),
  `43e81ba` (DF-01, DF-04), `99cdf4b` (bộ test QA). Tài liệu bước 13 đến 17 ở commit `367d2c0`; từ CT-02, code đặt
  trên nhánh `feature/waitlist-offer-engine`, tách từ `feature/waitlist` sau `367d2c0`.
- `npm test` 69/69: 14 `tests/api.test.js`, 18 `tests/waitlist.unit.test.js`, 18 `tests/waitlist.test.js`, 13
  `tests/waitlist.qa.test.js`, 3 `tests/auth.unit.test.js`, 3 `tests/auth.regression.test.js`
  (`bai-nop/day3/activity2-qa/test-execution-report.md:349`).
- Test chạy tuần tự qua `tests/run-serial.js` (IS-11 đã xử lý, D3-11); danh sách chờ sắp tên chuyên khoa bằng
  collation `"vi-x-icu"` (D3-22); `authService` trả 401 khi `X-Demo-User-Id` ngoài khoảng integer (DF-01).

## Đợt hiện thực và Human checkpoint

| Đợt (hướng dẫn) | CT | Phase | Điểm dừng |
| --- | --- | --- | --- |
| Workshop (D3-01) | CT-01 | 1 (T001 đến T003), 3 | Đã xong |
| Đợt 1 - bước 18: migration ENT-02, repository, Offer Engine | CT-02 | 2, 4 | T042 |
| Đợt 2 - bước 20: hook sau commit, chấp nhận, từ chối | CT-03, CT-04 | 5, 6, 7 | T082 |
| Đợt 3 - bước 21: sweeper, API-04, `pendingOffer`, gỡ mục chờ, giao diện | CT-05, CT-06, CT-08, CT-07, CT-09 | 8, 9, 10, 11, 12 | T119 (trước giao diện), T131 |
| Bước 22: kiểm thử bổ sung từ AC | CT-10 | 13 | - |
| Sau bước 22 | - | 14 | - |
| Bước 24: `/speckit-converge` | - | 15 | Human quyết định 2026-12-15 |

---

## Phase 1: Setup (hạ tầng dùng chung)

**Purpose**: runner, helper lỗi và xác thực demo đã có; cấu hình mẫu và helper kiểm thử cho các story mới.

- [X] T001 CT-01 - Runner chạy từng file test tuần tự `tests/run-serial.js`, script `test` trong `package.json` (IS-11, R-10, D3-11). Bằng chứng: commit `98b5acd`; `npm test` 69/69. Mọi file test mới đặt trực tiếp trong `tests/`, tên kết thúc `.test.js` để runner chạy
- [X] T002 CT-01 - Helper lỗi an toàn `src/utils/safeError.js` cho route mới (R-09, FR-025). Bằng chứng: commit `98b5acd`; `tests/waitlist.unit.test.js` ("FR-025 toSafeError ..."), `tests/waitlist.test.js` ("FR-025 unexpected errors ..."). Route đề xuất tái dùng helper này (T068)
- [X] T003 CT-01 - Header `X-Demo-User-Id` ngoài khoảng integer trả 401 trong `src/services/authService.js`, `src/utils/validate.js` (DF-01, DF-04; D3-27, D3-29; `contracts/README.md` mục 1). Bằng chứng: commit `43e81ba`; `tests/auth.unit.test.js` (RT-03), `tests/auth.regression.test.js` (RT-01, RT-02, RT-04). Endpoint mới dùng `demoAuth` nên thừa hưởng
- [X] T004 CT-02 đến CT-10 - Đồng bộ tài liệu trước code (Nguyên tắc VII), chỉ làm sau khi Human duyệt ở `/speckit-analyze`: `specs/001-waiting-list/plan.md` (Technical Context mục Testing, cây file thêm các file test mới của tasks này, `tests/helpers/offerFixtures.js`, `public/js/main.js` và các file đã có), `specs/001-waiting-list/research.md` (bảng nguồn thêm D-38 đến D-46), `specs/001-waiting-list/quickstart.md` mục 4 (danh sách file test thật); xử lý B-01 đến B-14. Bước 15 (2026-12-09) đã sửa B-01 (finding I1) ở `plan.md` F-W3, `research.md` R-13, `contracts/offers.md` API-05, `data-model.md` cùng các finding CRITICAL, HIGH khác; phần còn lại (MEDIUM, LOW của `/speckit-analyze`) làm trước Phase 2. Chặn T010, T064, T067 cho tới khi xong. CMP-03 của `plan.md` và R-07 của `research.md` đã ghi D-41 từ commit `367d2c0` nên không còn trong phạm vi task này (finding I10). Bằng chứng: diff các file trong `specs/001-waiting-list/`. Đã xử lý ngày 2026-12-09: A1, A2, A3, U2, U3, U4, I3, I4, I5, I6, I7, I8, I9, I10, I11, I12, I13, D1, G1, G2, G3, G4, G5; B-02, B-03, B-04, B-07, B-10 đến B-14 sửa ở tài liệu; B-08, B-09 giữ **Cần xác nhận** (CX-01, CX-05); B-05, B-06 ghi nhận, không sửa artifact đã nộp (xem cột Xử lý của bảng Bất nhất và bảng kết quả `/speckit-analyze`).
- [X] T005 [P] CT-02, CT-05 - Thêm `OFFER_TTL_MINUTES=15` và `OFFER_SWEEP_INTERVAL_SECONDS=30` (kèm chú thích khoảng hợp lệ 1 đến 29 và 5 đến 60) vào `.env.example` (R-08; D-01, D-33, D-41). Bằng chứng (CT-02, 2026-12-09): diff `.env.example`
- [X] T006 [P] CT-02 đến CT-10 - Tạo helper kiểm thử dùng chung `tests/helpers/offerFixtures.js` (R-10; không phải file `*.test.js`): mở `app` trên cổng ngẫu nhiên và `request()` theo khuôn `tests/waitlist.test.js`; hằng số dữ liệu mẫu như `tests/qa/waitlist-qa-data.js` và các hằng số kiểm thử có tên của mục quy ước (`CONCURRENCY_ROUNDS`, `MIXED_CONCURRENCY_ROUNDS`, `STARTUP_EXIT_TIMEOUT_MS`, `LEAD_TIME_TOLERANCE_SECONDS`, `EXPIRY_EDGE_MS`); `createSlot({ doctorId, startInMinutes, durationMinutes })` chèn slot bằng SQL tham số hóa, giờ tính trong SQL theo `now() at time zone 'Asia/Ho_Chi_Minh'` (có giây, không vắt qua nửa đêm, id ngoài 1 đến 12 để seed không ghi đè); `addEntry`, `setEntryCreatedAt`, `book`, `cancel`, `blockSlot`, `reopenSlot` qua HTTP; `closeEntry(entryId, status)` đóng mục chờ bằng SQL, ghi kèm `closed_at` (CHECK của ENT-01); `freeSlot(slotId, reason)` gọi `offerEngine.handleSlotFreed`, với `require` module Engine đặt trễ bên trong hàm để helper nạp được trước khi có T040 (finding U3); `insertOffer(...)` chèn đề xuất trực tiếp thỏa mọi CHECK của ENT-02 (chỉ cho trạng thái mà luồng thật không tạo nhanh được, ví dụ AC-4.5, MA-06); `expireOffer(offerId)` dời cả `created_at` và `expires_at` lùi cùng một khoảng, không chỉ `expires_at`, để giữ CHECK `expires_at > created_at` (finding U2); `setOfferStatus(offerId, status, { supersededReason })` đổi trạng thái bằng SQL, ghi kèm `closed_at` và `superseded_reason` đúng CHECK `closed_at`, `superseded_reason` của ENT-02 (`data-model.md` mục 3; finding U2); `listOffers(slotId)`; `runConcurrently(n, fn)`; `assertInvariants()` chạy truy vấn I-W1 đến I-W4, I-H1 của `quickstart.md` mục 4 và thêm I-W5, I-W6, I-W7 (`data-model.md` mục 6), mỗi truy vấn trả 0 dòng. Thứ tự (finding U3): helper viết được ngay ở Phase 1; các hàm chạm `appointment_offers` chỉ chạy được sau T010, `freeSlot` chỉ chạy được sau T040; test gọi chúng thuộc Phase 2 trở đi nên vẫn đỏ đúng lý do trước khi hiện thực. Bằng chứng (CT-02, 2026-12-09): `tests/helpers/offerFixtures.js`, dùng ở T008, T009, T024 đến T037. `setEntryCreatedAt` đổi bằng SQL vì không có endpoint sửa mục chờ (D-30). Thêm ngoài danh sách trên (AI đề xuất, Human duyệt ở T042): `useIntegrationHooks`, `resetDatabase`, `createSlotAt({ doctorId, daysAhead, startTime, endTime })` (giờ cố định cho luật trùng giờ D-31), `slotStatus`, `findEntry`, `listOffersByPatient`, hằng số `STARTUP_READY_TIMEOUT_MS = 15000` (T008 chờ dòng "MedBook đang chạy") và `DEFAULT_TTL_MINUTES = 15`; `createSlot` cho slot kết thúc lúc 23:59:59 nếu giờ kết thúc sang ngày sau

---

## Phase 2: Foundational (đợt 1 - bước 18, CT-02)

**Purpose**: bảng ENT-02 và cấu hình đề xuất mà US-02 đến US-06 đều cần (`data-model.md` mục 3; CMP-03).

**CRITICAL**: chưa xong phase này thì chưa bắt đầu Phase 4 trở đi.

### Tests (viết trước, phải đỏ)

- [X] T007 [P] CT-02 - Test AC-4.11 (US-04; D-33) và FR-017 (D-41) trong `tests/offerConfig.unit.test.js` (không cần CSDL) cho hàm thuần `parseOfferConfig(env)`: `OFFER_TTL_MINUTES` bằng `0`, `30`, `15.5`, `abc` -> ném lỗi nêu khoảng 1 đến 29 phút, không thay bằng mặc định; `1`, `29` hợp lệ; không đặt -> 15. `OFFER_SWEEP_INTERVAL_SECONDS` bằng `4`, `61`, `30.5`, `abc` -> ném lỗi nêu khoảng 5 đến 60 giây; `5`, `60` hợp lệ; không đặt -> 30. Bằng chứng: `tests/offerConfig.unit.test.js`, 6 test ("AC-4.11 OFFER_TTL_MINUTES of 0, 30, 15.5 or abc ...", "FR-017 D-41 OFFER_SWEEP_INTERVAL_SECONDS of 4, 61, 30.5 or abc ..."); đỏ trước T012 (không nạp được module)
- [X] T008 [P] CT-02 - Test AC-4.11 ở mức tiến trình trong `tests/offerConfig.startup.test.js` (`node:child_process`): `node server.js` với `OFFER_TTL_MINUTES=30`, `OFFER_TTL_MINUTES=abc` hoặc `OFFER_SWEEP_INTERVAL_SECONDS=61` và `DATABASE_URL` trỏ tới cổng không có CSDL -> thoát mã 1 trong `STARTUP_EXIT_TIMEOUT_MS`, stderr nêu khoảng hợp lệ, không lắng nghe cổng (kiểm tra cấu hình chạy trước mọi truy cập CSDL); với `OFFER_TTL_MINUTES=1` và `29`, `PORT=0`, CSDL kiểm thử -> in dòng "MedBook đang chạy" rồi test dừng tiến trình. Bằng chứng: `tests/offerConfig.startup.test.js`, 5 test ("AC-4.11 OFFER_TTL_MINUTES=30 makes server.js exit with code 1 before touching the database", ...); trước T013 ba ca cấu hình sai đỏ vì tiến trình chờ CSDL quá `STARTUP_EXIT_TIMEOUT_MS`
- [X] T009 [P] CT-02 - Test lược đồ ENT-02 trong `tests/offers.schema.test.js` (`data-model.md` mục 3, 6; I-W1, I-W2 ở tầng CSDL): `migrate()` chạy hai lần không lỗi; đề xuất `pending` thứ hai cùng slot hoặc cùng mục chờ bị `one_pending_offer_per_slot`, `one_pending_offer_per_entry` chặn (mã 23505); CHECK `status`, `superseded_reason` (có giá trị khi và chỉ khi `superseded`, thuộc `slot_taken`, `entry_removed`), `appointment_id` (khi và chỉ khi `accepted`), `closed_at` (rỗng khi và chỉ khi `pending`), `expires_at > created_at` từ chối dòng sai; `resetData()` làm rỗng bảng mới. Bằng chứng: `tests/offers.schema.test.js`, 6 test ("R-12 migrate() runs twice ...", "I-W1 BR-05 a ...", "I-W2 BR-05 b ...", hai test CHECK của ENT-02, "R-12 resetData() empties appointment_offers"); đỏ 6/6 trước T010

### Implementation

- [X] T010 [P] CT-02 - Thêm ENT-02 `appointment_offers` vào `src/db/migrate.js` theo `data-model.md` mục 3: cột, khóa ngoại tới `slots`, `waiting_list_entries`, `patients`, `appointments`; CHECK; chỉ mục duy nhất từng phần `one_pending_offer_per_slot`, `one_pending_offer_per_entry`; chỉ mục `appointment_offers_patient_idx`, `appointment_offers_pending_expiry_idx`, `appointment_offers_slot_patient_idx`; `if not exists` để chạy lại được (BR-05, BR-06, BR-07; D-16, D-25, D-35; R-12). Không đổi bảng hiện có; chỉ mục tùy chọn `appointments(patient_id)` hoãn (UC-02). Bằng chứng: T009 xanh. Tên CHECK (AI đề xuất): `appointment_offers_superseded_reason_status_check`, `appointment_offers_appointment_id_check`, `appointment_offers_closed_at_check`, `appointment_offers_expires_at_check`; CHECK cột `status`, `superseded_reason` để PostgreSQL đặt tên
- [X] T011 [P] CT-02 - Thêm `appointment_offers` vào lệnh `truncate` của `resetData()` trong `src/db/seed.js`; không thêm dữ liệu mẫu (R-12). Bằng chứng: "R-12 resetData() empties appointment_offers" (`tests/offers.schema.test.js`)
- [X] T012 [P] CT-02 - Tạo `src/engine/offerConfig.js` (CMP-03; R-06, R-08; D-01, D-10, D-21, D-33, D-41): `parseOfferConfig(env)` chỉ nhận chuỗi số nguyên thập phân, TTL 1 đến 29 mặc định 15, chu kỳ quét 5 đến 60 mặc định 30, sai thì ném `Error` nêu khoảng hợp lệ; `getOfferConfig()` đọc `process.env` một lần; hằng số `LEAD_TIME_MINUTES = 30`, `APP_TIME_ZONE = 'Asia/Ho_Chi_Minh'`. Không `require` service, route. Bằng chứng: T007 xanh. Biến môi trường không đặt (`undefined`) mới dùng mặc định; chuỗi rỗng bị coi là giá trị sai (câu hỏi cho T042)
- [X] T013 CT-02 - Gọi `getOfferConfig()` ở bước đầu tiên của `start()` trong `server.js`, trước `waitForDatabase()`; lỗi đi theo nhánh `console.error` và thoát mã 1 hiện có (AC-4.11; D-33, D-41). Phụ thuộc T012. `module.exports` của `server.js` không đổi. Bằng chứng: T008 xanh

**Checkpoint**: T007 đến T009 xanh; 69 test nền vẫn xanh.

---

## Phase 3: User Story 1 - Nhân viên đưa bệnh nhân vào danh sách chờ (Priority: P1) - CT-01, đã xong

**Goal**: nhân viên thêm bệnh nhân vào danh sách chờ một chuyên khoa (bác sĩ chỉ định tùy chọn, mức ưu tiên do
nhân viên gán) và xem danh sách chờ (BR-02, BR-14; FR-001 đến FR-004).

**Independent Test**: nhân viên thêm mục chờ rồi xem danh sách chờ; kiểm mục mới, giới hạn một mục `active` mỗi
chuyên khoa (kể cả đồng thời), kiểm tra dữ liệu và việc bệnh nhân không tự thêm được, không cần Engine.

**Trạng thái**: hiện thực và kiểm thử ở workshop (D3-01). Phần còn lại của US-01: vế gỡ của AC-1.7 -> T109
(CT-07); `pendingOffer` thật của API-02 -> T104 (CT-08).

### Tests for User Story 1 (đã có)

- [X] T014 [US1] CT-01 - Test AC-1.1, AC-1.2, AC-1.3 trong `tests/waitlist.test.js` ("AC-1.1 staff adds ...", "AC-1.2 ...", "AC-1.3 ..."), `tests/waitlist.unit.test.js` ("AC-1.1 FR-001 ...", "AC-1.2 ..."), `tests/waitlist.qa.test.js` (TS-08). Bằng chứng: commit `98b5acd`, `99cdf4b`
- [X] T015 [US1] CT-01 - Test AC-1.4 gồm đồng thời trên `one_active_entry_per_patient_specialty` trong `tests/waitlist.test.js` ("AC-1.4 a second active entry ...", "AC-1.4 two concurrent adds ..."), `tests/waitlist.unit.test.js` ("AC-1.4 FR-002 ..."), `tests/waitlist.qa.test.js` (TS-07, mười yêu cầu đồng thời). Bằng chứng: commit `98b5acd`, `99cdf4b`
- [X] T016 [US1] CT-01 - Test AC-1.5, AC-1.6 trong `tests/waitlist.test.js`, `tests/waitlist.unit.test.js` (các test mang mã AC-1.5, AC-1.6), `tests/waitlist.qa.test.js` (TS-03). Bằng chứng: commit `98b5acd`, `99cdf4b`
- [X] T017 [US1] CT-01 - Test AC-1.7 vế thêm và xem trong `tests/waitlist.test.js` ("AC-1.7 a patient can neither add to nor view ..."), `tests/waitlist.unit.test.js` ("AC-1.7 BR-14 ..."). Bằng chứng: commit `98b5acd`. Vế gỡ: T109
- [X] T018 [US1] CT-01 - Test MA-04 vế API-02 (`status` sai -> 400 `Trạng thái mục chờ không hợp lệ`; nguồn `contracts/waiting-list.md` API-02, `contracts/README.md:59`, `RequirementTraceability.md:151`) trong `tests/waitlist.test.js` ("API-02 filters by status ... rejects an unknown status"), `tests/waitlist.unit.test.js` ("API-02 listEntries accepts fulfilled and removed and rejects any other status"). Bằng chứng: commit `98b5acd`. Tên test chưa ghi mã MA-04 (bổ sung ở T137)
- [X] T019 [US1] CT-01 - Test thứ tự API-02 (BR-04, D3-22) và việc thêm mục chờ không chạm slot, lịch hẹn (BR-13, D3-06) trong `tests/waitlist.test.js` ("API-02 lists by specialization name ...", "D3-22 BR-04 ...", "D3-06 BR-13 ..."). Bằng chứng: commit `98b5acd`, `0dcef3a`

### Implementation for User Story 1 (đã có)

- [X] T020 [US1] CT-01 - ENT-01 `waiting_list_entries`, `one_active_entry_per_patient_specialty`, `waiting_list_entries_active_spec_idx`, CHECK `closed_at` trong `src/db/migrate.js`; thêm bảng vào `resetData()` của `src/db/seed.js` (BR-02; D-20). Bằng chứng: commit `98b5acd`
- [X] T021 [US1] CT-01 - `src/repositories/waitingListRepository.js` (`create`, `list`, `findDetailedById`, `findPatientById`; sắp tên chuyên khoa bằng collation `"vi-x-icu"`) và `findSpecializationById`, `findDoctorById` trong `src/repositories/doctorRepository.js` (CMP-04; BR-04; D-36, D3-22). Bằng chứng: commit `98b5acd`, `0dcef3a`. `pendingOffer` đang là `null` (D3-03), thay ở T104
- [X] T022 [US1] CT-01 - `src/services/waitingListService.js` với `addEntry`, `listEntries` (CMP-06 phần thêm và xem; FR-001 đến FR-004, FR-025; lỗi 23505 thành 409). Bằng chứng: commit `98b5acd`. Không gọi Engine (D3-06)
- [X] T023 [US1] CT-01 - `src/routes/waitingList.routes.js` (API-01, API-02, `requireRole('staff')`, lỗi qua `toSafeError`) gắn vào `server.js` (CMP-08). Bằng chứng: commit `98b5acd`

**Checkpoint**: US-01 đạt độc lập (T014 đến T019 xanh).

---

## Phase 4: User Story 2 - Offer Engine chọn ứng viên và tạo đề xuất (Priority: P1) - đợt 1, bước 18, CT-02

**Goal**: với một slot vừa trống, Engine chọn mục chờ hợp lệ đứng đầu (BR-03, BR-04) và tạo đúng một đề xuất
`pending` có hạn phản hồi, an toàn đồng thời (BR-05, BR-06, BR-15, BR-16; R-05).

**Independent Test**: gọi trực tiếp `offerEngine.handleSlotFreed` trên slot do helper tạo rồi đọc
`appointment_offers`; chưa cần hook (Phase 5) hay API-04 (Phase 9).

### Tests for User Story 2 - Engine (viết trước, phải đỏ)

- [X] T024 [US2] CT-02 - Test AC-2.1 (vế tạo đề xuất) và AC-2.10 (vế Engine) trong `tests/offerEngine.test.js`: An (`urgent`, Tim mạch) là ứng viên duy nhất, `freeSlot(S, 'appointment_cancelled')` -> đúng một đề xuất `pending` cho An gắn S, `patient_id` là An, `expires_at - created_at` bằng 15 phút, S vẫn `available`; không có mục chờ phù hợp -> không có đề xuất, S `available` (BR-01, BR-05, BR-06, BR-12; FR-011, FR-013). Bằng chứng: `tests/offerEngine.test.js` "AC-2.1 BR-05 BR-06 the only candidate gets exactly one pending offer ...", "AC-2.10 BR-12 FR-013 ..."; bổ sung "BR-10 R-05 the Engine stops when S is not available or does not exist" (R-05 bước 1)
- [X] T025 [US2] CT-02 - Test AC-2.4 trong `tests/offerEngine.test.js`: Huy `normal` vào 07:00, Nhi `high` 09:00, Nam `high` 08:00 (đặt `created_at` bằng helper) -> đề xuất cho Nam; hai mục cùng mức, cùng `created_at` -> mục có `id` nhỏ hơn (BR-04, FR-008; D-03). Bằng chứng: "AC-2.4 BR-04 the highest priority wins ...", "AC-2.4 BR-04 with the same priority and entry time the smaller entry id wins"
- [X] T026 [US2] CT-02 - Test AC-2.5 và D-40 trong `tests/offerEngine.test.js`: An `urgent` chờ Tim mạch chỉ định bác sĩ Tuấn, Nhi `urgent` chờ Da liễu, Huy `normal` chờ Tim mạch -> S của bác sĩ Hùng được đề xuất cho Huy; mục của An giữ `active`, không có đề xuất, `doctor_id` không đổi (BR-03 b, c; FR-007; D-04, D-40). Bằng chứng: "AC-2.5 D-40 entries of another specialization or another designated doctor are skipped and stay unchanged"
- [X] T027 [US2] CT-02 - Test AC-2.6 và AC-2.16 trong `tests/offerEngine.test.js`: An `urgent` có lịch hoạt động ở bác sĩ khác trùng giờ S -> bỏ qua An (mục `active`), đề xuất cho Huy; lịch của An 08:00-08:30 và S 08:30-09:00 cùng ngày -> An nhận; lịch 08:15-08:45 -> Huy nhận (BR-03 d, FR-031; D-06, D-31). Bằng chứng: "AC-2.6 BR-03 d ...", hai test "AC-2.16 D-31 ..." (chạm mép, trùng 15 phút)
- [X] T028 [US2] CT-02 - Test AC-2.7 và AC-2.15 trong `tests/offerEngine.test.js`: mục Da liễu của An giữ `pending` cho T trùng giờ S -> mục Tim mạch của An không nhận S, người kế tiếp nhận; mục Tim mạch của An giữ `pending` cho T, slot U (Da liễu) không trùng T -> An nhận đề xuất riêng cho U qua mục Da liễu; U trùng T -> bỏ qua An (BR-03 f, BR-05, BR-15; D-15, D-25). Bằng chứng: "AC-2.7 BR-03 f BR-15 ...", hai test "AC-2.15 ..." (U không trùng T, U trùng T)
- [X] T029 [US2] CT-02 - Test AC-2.8 trong `tests/offerEngine.test.js`: S bắt đầu sau 20 phút (giờ Asia/Ho_Chi_Minh) -> không đề xuất, S `available`; biên 30 phút kiểm bằng 30 phút trừ `LEAD_TIME_TOLERANCE_SECONDS` (không) và 30 phút cộng `LEAD_TIME_TOLERANCE_SECONDS` (có), tức 29 phút 50 giây và 30 phút 10 giây, vì thời gian trôi giữa lúc tạo slot và lúc xét (xem B-10, `research.md` R-10); slot đã qua -> không đề xuất (Edge Case, HT-GAP-04) (BR-16, FR-009, FR-012; D-10, D-21). Bằng chứng: "AC-2.8 BR-16 a slot starting in 20 minutes ...", "AC-2.8 BR-16 at the 30 minute boundary ...", "AC-2.8 HT-GAP-04 a slot that has already started gets no offer"
- [X] T030 [US2] CT-02 - Test AC-2.14 trong `tests/offerEngine.test.js`: mục Tim mạch của An giữ `pending` cho T không trùng S, Huy hợp lệ -> S đề xuất cho Huy; sau khi đề xuất T kết thúc (`declined`, `expired`, `superseded`, đổi bằng `setOfferStatus`, ghi kèm `closed_at` và `superseded_reason`) mà mục An còn `active`, lần kích hoạt sau xét lại An (BR-05 b, FR-010; D-25). Bằng chứng: "AC-2.14 BR-05 b an entry holding a pending offer ...", "AC-2.14 D-25 once the offer for T ends (declined, expired, superseded) ..."
- [X] T031 [US2] CT-02 - Test AC-2.17 trong `tests/offerEngine.test.js`: An có mục `active` ở Tim mạch và tự đặt trực tiếp T (Tim mạch) qua `POST /api/appointments` -> mục An vẫn `active`; S không trùng T -> An là ứng viên; S trùng T -> bỏ qua An (BR-03 d, FR-028; D-28). Bằng chứng: "AC-2.17 D-28 a direct booking keeps the entry active ...", "AC-2.17 BR-03 d a direct booking overlapping S ..."
- [X] T032 [US2] CT-02 - Test AC-2.9 (vế Engine) trong `tests/offerEngine.test.js`: `handleSlotFreed` với lý do ngoài năm lý do hợp lệ (ví dụ `slot_created`, `seed`, `slot_time_changed`, rỗng) không tạo đề xuất dù có ứng viên (BR-13, FR-006; D-05). Bằng chứng: "AC-2.9 BR-13 reasons outside the five trigger reasons never create an offer" (kèm đối chứng lý do hợp lệ); bổ sung "BR-13 FR-005 D-29 each of the five trigger reasons lets the Engine create an offer"
- [X] T033 [US2] CT-02 - Test BR-03 (e) theo bệnh nhân (D-38; MB-01, CHK004) trong `tests/offerEngine.test.js`: An có đề xuất `declined` (lặp với `expired`) cho S qua mục chờ cũ; mục cũ đóng `removed` bằng `closeEntry` (ghi kèm `closed_at`), nhân viên thêm An lại qua API-01 -> S trống lại thì không đề xuất cho An mà cho người kế tiếp (FR-007 e; AC-4.2 kiểm ở T071). Bằng chứng: hai test "D-38 BR-03 e ..." (`declined`, `expired`)
- [X] T034 [US2] CT-02 - Test MA-06 (nguồn D-39; CHK005, MB-03; `RequirementTraceability.md:153`) trong `tests/offerEngine.test.js`: An có đề xuất `superseded` cho S (lặp với `slot_taken`, và với `entry_removed` sau khi An được thêm lại), S trống lại -> An vẫn là ứng viên và nhận đề xuất nếu thỏa các điều kiện khác (FR-007 e). Bằng chứng: hai test "MA-06 D-39 ..." (`slot_taken`, `entry_removed` sau khi thêm lại)
- [X] T035 [US2] CT-02 - Test đồng thời AC-2.11 trong `tests/offerEngine.test.js`: An có `pending` còn hạn cho S, Huy hợp lệ; hai lời gọi `handleSlotFreed(S)` đồng thời (lặp `CONCURRENCY_ROUNDS` vòng) và một lời gọi tuần tự -> S chỉ có một `pending`, đề xuất của An không đổi; trường hợp chưa có `pending`: hai lời gọi đồng thời tạo đúng một đề xuất; `assertInvariants()` (BR-05 a, FR-010; D-16; `one_pending_offer_per_slot`). Bằng chứng: hai test "AC-2.11 BR-05 a ..." (`CONCURRENCY_ROUNDS` vòng mỗi test); bổ sung "AC-2.11 BR-05 a one_pending_offer_per_slot remains the last line of defense ..." (nhánh 23505 của T040, viết sau code, kiểm bằng đột biến)
- [X] T036 [US2] CT-02 - Test đồng thời AC-2.14 (Edge Case "hai slot khác giờ cùng trống") trong `tests/offerEngine.test.js`: S1, S2 không trùng giờ, mục An đứng đầu ở cả hai, Huy kế tiếp; hai `handleSlotFreed` đồng thời -> mục An giữ đúng một `pending`, slot còn lại đề xuất cho Huy (BR-05 b; D-25; `one_pending_offer_per_entry`). Bằng chứng: "AC-2.14 BR-05 b two non-overlapping slots freed concurrently ..." (`CONCURRENCY_ROUNDS` vòng)
- [X] T037 [US2] CT-02 - Test đồng thời AC-2.7 (Edge Case "hai slot trùng giờ cùng trống") trong `tests/offerEngine.test.js`: S (Tim mạch) và T (Da liễu) trùng giờ, An đứng đầu ở hai mục chờ, mỗi chuyên khoa có người kế tiếp; hai lời gọi đồng thời -> An nhận đúng một đề xuất, slot còn lại đề xuất cho người kế tiếp (BR-03 f, BR-15; D-15; khóa dòng bệnh nhân R-05). Bằng chứng: "AC-2.7 BR-15 two overlapping slots freed concurrently ..." (`CONCURRENCY_ROUNDS` vòng); bỏ khóa dòng bệnh nhân và bước kiểm lại thì test này đỏ ngay vòng đầu

### Implementation for User Story 2 - Engine

- [X] T038 [P] [US2] CT-02 - Tạo `src/repositories/offerRepository.js` (CMP-05): `findTopCandidate(client, { slotId, excludedEntryIds })` một câu SQL lọc BR-03 (a) đến (f) và BR-05 (b), điều kiện (e) theo `patient_id` và chỉ tính `declined`, `expired` (D-38, D-39), trùng giờ `a.start_time < b.end_time and b.start_time < a.end_time` cùng `date` (D-31), sắp hạng ưu tiên (`urgent` 1, `high` 2, `normal` 3), `created_at`, `id`, `limit 1` (BR-04); `hasPendingForSlot(client, slotId)`; `isCandidateStillValid(client, { entryId, slotId })` kiểm lại mục `active`, chưa có `pending`, (d), (f); `isWithinLeadTime(client, { slotId, leadMinutes, timeZone })` so `(date + start_time) at time zone $tz` với `now()` (R-06); `insertPending(client, { slotId, entryId, patientId, ttlMinutes })` với `on conflict (waiting_list_entry_id) where status = 'pending' do nothing`, `expires_at = now() + make_interval(mins => $n)`. Mọi giá trị qua tham số. Bằng chứng: `src/repositories/offerRepository.js`; T024 đến T037 xanh. `isWithinLeadTime` trả `true` khi slot bắt đầu trong vòng dưới `leadMinutes` (kể cả đã bắt đầu), Engine dừng khi `true`
- [X] T039 [P] [US2] CT-02 - Thêm `lockPatientForUpdate(client, patientId)` (`patients ... for update`) và `lockEntryForUpdate(client, entryId)` vào `src/repositories/waitingListRepository.js` (R-05 bước 5; I-W6); hàm hiện có giữ nguyên chữ ký. Bằng chứng: `src/repositories/waitingListRepository.js` (`lockPatientForUpdate`, `lockEntryForUpdate`; xuất thêm `PRIORITY_RANK` để truy vấn ứng viên dùng chung hạng ưu tiên BR-04); T035 đến T037 xanh
- [X] T040 [US2] CT-02 - Tạo `src/engine/offerEngine.js` (CMP-01; R-02, R-05; D-24): `handleSlotFreed({ slotId, reason })` chỉ xử lý `appointment_cancelled`, `slot_reopened`, `offer_declined`, `offer_expired`, `entry_removed`, lý do khác bỏ qua (BR-13); `evaluateSlot(slotId)` trong một giao dịch: khóa slot (`slotRepository.findForUpdate`), dừng nếu không có hoặc không `available` (BR-10, BR-12), dừng nếu dưới lead time (BR-16), dừng nếu đã có `pending` (BR-05 a); vòng lặp `findTopCandidate`, khóa bệnh nhân, khóa mục chờ, `isCandidateStillValid`, không đạt thì đưa vào danh sách loại và xét tiếp; `insertPending` không chèn được thì loại ứng viên; lỗi 23505 của `one_pending_offer_per_slot` thì rollback và dừng; commit. Chỉ `require` repository, `db/pool`, `errors`, `offerConfig`; không giữ trạng thái nghiệp vụ trong bộ nhớ. Phụ thuộc T012, T038, T039. Bằng chứng: `src/engine/offerEngine.js`; T024 đến T037 xanh; chỉ xuất `handleSlotFreed`, `handleSlotFreedAfterCommit` (`evaluateSlot` nội bộ); `grep -rn "services/" src/engine/` rỗng
- [X] T041 [US2] CT-02, CT-03 - Thêm `handleSlotFreedAfterCommit({ slotId, reason })` vào `src/engine/offerEngine.js`: chờ `handleSlotFreed`, bắt mọi lỗi, ghi `console.error` kèm `slotId` và `reason`, không ném lại (R-03, FR-024; D-32). Các điểm gọi sau commit (T051, T052, T080, T117) và lượt quét (T093) chỉ dùng hàm này. Bằng chứng: "FR-024 D-32 handleSlotFreedAfterCommit logs an Engine error with slotId and reason and never rethrows" (`tests/offerEngine.test.js`, AI đề xuất bổ sung; AC-2.12 vẫn kiểm ở T047)

**Checkpoint**: T024 đến T037 xanh; US-02 phần Engine kiểm chứng được độc lập.

### Human checkpoint đợt 1 (bước 18 -> bước 20)

- [X] T042 CT-02 - Human checkpoint đợt 1: rà diff `src/db/migrate.js`, `src/db/seed.js`, `src/engine/offerConfig.js`, `src/engine/offerEngine.js`, `src/repositories/offerRepository.js`, `src/repositories/waitingListRepository.js`, `server.js`; `npm test` trên CSDL kiểm thử riêng: 69 test nền và T007 đến T037 xanh, `tests/api.test.js` không đổi; `npm run lint` sạch; `package.json` chỉ có `express`, `pg`; `grep -rn "services/" src/engine/` rỗng; Human xác nhận các mục AI đề xuất của đợt 1 (T029, T038 đến T041) trước khi sang T043; duyệt câu chữ constitution v1.0.2 (Nguyên tắc III, tầng con `src/engine/`) và `doc/adr/008-offer-engine-in-process.md`. Kết quả (Human, 2026-12-09): review độc lập không có CRITICAL, HIGH; Human duyệt mọi mục AI đề xuất của đợt 1 (tên 4 CHECK `appointment_offers_*_check`, `isWithinLeadTime` trả true nghĩa là dưới lead time, hàm khóa đặt ở `waitingListRepository`, giữ `for update` trên dòng bệnh nhân như T039, hằng số kiểm thử và sai số 10 giây, câu chữ constitution v1.0.2 và ADR-008); chốt D-47 (savepoint cho từng ứng viên, finding M1) và D-48 (biến rỗng là giá trị sai); sửa trong đợt: M2 (test tất định nhánh loại ứng viên: test đồng thời T036, T037 không buộc hai giao dịch chạy chồng lên nhau nên nhánh "loại ứng viên, xét người kế tiếp" có thể không được chạy tới mà test vẫn xanh; thêm test tất định dùng `findTopCandidate` giả lập cùng một barrier để cả hai lượt xét chọn xong ứng viên rồi mới khóa; nguyên nhân ghi bổ sung ngày 2026-12-11 theo bảng checkpoint T042 ngày 2026-12-09), L1 (lỗi rollback không che lỗi gốc), L4 (ghim đúng biên 30 phút), L5 (`urgent` thắng `high`), L6 (test không phụ thuộc `OFFER_*` của shell), L7 (test khởi động chỉ kiểm lỗi cấu hình). Bằng chứng TDD: đỏ trước khi sửa (bế tắc `40P01`, khóa của ứng viên bị loại không được nhả, lỗi rollback che lỗi gốc, thời hạn 1200 giây khi shell đặt `OFFER_TTL_MINUTES=20`); test bổ sung xanh từ đầu được chứng minh bằng 5 đột biến (đổi `<` thành `<=`, đảo hạng `urgent`/`high`, bỏ xét người kế tiếp, bỏ bước kiểm lại, bỏ khóa dòng bệnh nhân), mỗi đột biến làm đúng test tương ứng đỏ; `npm test` 124/124 hai lần trên CSDL kiểm thử riêng, `npm run lint` sạch. L3 (`offerRepository` dùng `PRIORITY_RANK` của `waitingListRepository`) đã sửa bằng cách ghi phụ thuộc này vào `plan.md` CMP-05 (Nguyên tắc VII). Ghi nhận, chưa sửa: L2 (giữ `for update`), L8 (tính 29 từ lead time), L9 (`now()` là đầu giao dịch), L10 (giá trị trả về của hàm khóa chưa dùng).

---

## Phase 5: User Story 2 - Kích hoạt sau commit ở hủy lịch và mở lại slot (Priority: P1) - đợt 2, bước 20, CT-03

**Goal**: hủy lịch hẹn đang hoạt động (`booked`, `confirmed`) hoặc mở lại slot bị chặn gọi Engine sau commit,
ngoài giao dịch; hợp đồng HT-API-11 (`PUT /api/slots/:id`) và HT-API-16 (`POST /api/appointments/:id/cancel`)
không đổi (BR-01, BR-13; FR-005, FR-006, FR-024; R-03, R-04).

**Independent Test**: qua HTTP, Linh đặt rồi hủy S hoặc nhân viên chặn rồi mở lại S; kiểm `appointment_offers`
và phản hồi của endpoint cũ.

### Tests for User Story 2 - Kích hoạt (viết trước, phải đỏ)

- [X] T043 [US2] CT-03 - Test AC-2.1 (vế kích hoạt), AC-2.3 và AC-2.10 (vế thao tác hủy) trong `tests/offerTriggers.test.js`: Linh đặt S rồi hủy qua `POST /api/appointments/:id/cancel` -> 200 với đúng các trường và `status = 'cancelled'` như trước tính năng, An có đúng một `pending` cho S, S `available`; lịch `confirmed` ở S bị hủy bởi bệnh nhân và bởi nhân viên -> đề xuất được tạo như lịch `booked`; không có mục chờ phù hợp -> phản hồi hủy như hiện tại, không đề xuất (BR-01, BR-12, FR-005; D-05; HT-GAP-19) Bằng chứng (CT-03, 2026-12-09): `tests/offerTriggers.test.js` "AC-2.1 BR-01 FR-005 Linh cancelling her booked appointment keeps the HT-API-16 response and gives An one pending offer for S", "AC-2.3 BR-01 HT-GAP-19 cancelling a confirmed appointment, by the patient or by staff, creates the offer as for a booked one" (bệnh nhân hủy và nhân viên hủy), "AC-2.10 BR-12 with no matching active entry the cancel response is unchanged ..."; phản hồi hủy so trường theo trường với lịch hẹn lúc đặt (hoặc lúc xác nhận), chỉ khác `status = 'cancelled'`. Đỏ 2/3 trước T052 (slot có 0 đề xuất `pending`, cần đúng 1); ca AC-2.10 xanh từ đầu vì là ca phủ định (vế Engine đã kiểm ở T024); xanh 3/3 sau T052
- [X] T044 [US2] CT-03 - Test AC-2.2 trong `tests/offerTriggers.test.js`: nhân viên chặn S (`PUT /api/slots/:id` với `{"status":"booked"}`) rồi mở lại (`{"status":"available"}`) -> phản hồi đúng hợp đồng HT-API-11, An có `pending` cho S (BR-01; R-04) Bằng chứng (CT-03, 2026-12-09): "AC-2.2 BR-01 R-04 staff blocking then reopening S keeps the HT-API-11 responses and gives An one pending offer"; phản hồi chặn và mở lại so với biểu diễn slot của HT-API-09 trước khi đổi, chỉ khác `status`. Đỏ trước T051 (0 đề xuất `pending`); xanh sau T051
- [X] T045 [US2] CT-03 - Test đồng thời AC-2.2 trong `tests/offerTriggers.test.js`: S đang bị chặn, hai yêu cầu mở lại đồng thời -> cả hai trả theo hợp đồng hiện có, chỉ lần chuyển `booked` -> `available` thật sự gọi Engine, S có đúng một `pending` (`one_pending_offer_per_slot`; R-04) Bằng chứng (CT-03, 2026-12-09): "AC-2.2 R-04 two concurrent reopen requests both keep the HT-API-11 response and only the real booked -> available transition calls the Engine" (`CONCURRENCY_ROUNDS` vòng). Đỏ trước T051 (Engine được gọi 0 lần, cần đúng 1 lần với `slot_reopened`); xanh sau T051. Số lần gọi đếm bằng `t.mock.method(offerEngine, "handleSlotFreedAfterCommit")` (vẫn chạy bản gốc). Xen kẽ được ép tất định (AI đề xuất): hàng rào hai bên bọc `slotRepository.findForUpdate`, hai giao dịch mở lại chỉ khóa slot khi cả hai đã tới, quá `BARRIER_TIMEOUT_MS = 5000` thì ném lỗi thay vì treo (từ checkpoint CT-03, `createBarrier` và `BARRIER_TIMEOUT_MS` là bản dùng chung trong `tests/helpers/offerFixtures.js`, lỗi quá hạn được in kèm thân phản hồi); đột biến đọc trạng thái trước mà không giữ khóa (gọi `findForUpdate` trước `begin`) làm test đỏ ngay vòng 0, còn khi bỏ hàng rào thì cùng đột biến chỉ đỏ từ vòng 1
- [X] T046 [US2] CT-03 - Test AC-2.9 trong `tests/offerTriggers.test.js`: có ứng viên hợp lệ; nhân viên tạo slot mới (`POST /api/slots`), nạp lại dữ liệu mẫu (`migrateAndSeed()` không reset), chỉ đổi giờ một slot `available`, gửi `available` cho slot vốn `available` -> không có đề xuất (BR-13, FR-006; D-05) Bằng chứng (CT-03, 2026-12-09): "AC-2.9 BR-13 FR-006 creating a new slot or reloading the seed data creates no offer even with a valid candidate", "AC-2.9 BR-13 changing only the time of an available slot or sending available to an available slot creates no offer". Xanh từ đầu vì là ca phủ định (chưa có điểm kích hoạt nào); chứng minh bằng đột biến: gọi Engine ở mọi lần đổi trạng thái -> test thứ hai đỏ ở bước gửi `available` cho slot vốn `available`; gọi Engine cả khi chỉ đổi giờ -> test thứ hai đỏ ở bước đổi giờ. Ca nạp lại dữ liệu mẫu chặn trước slot mẫu số 3 để `migrateAndSeed()` thật sự đưa slot về `available` (HT-GAP-01) mà không kích hoạt (AI đề xuất)
- [X] T047 [US2] CT-03 - Test AC-2.12 trong `tests/offerTriggers.test.js`: giả lập lỗi Engine sau commit (`t.mock.method` làm một hàm của `offerRepository` dùng trong `evaluateSlot` ném lỗi; theo dõi `console.error`) -> hủy lịch và mở lại slot vẫn trả thành công như hiện tại, S `available`, không có đề xuất cho lần kích hoạt đó, `console.error` được gọi với `slotId` và lý do `appointment_cancelled` hoặc `slot_reopened` (FR-024; D-32; Nguyên tắc I) Bằng chứng (CT-03, 2026-12-09): "AC-2.12 FR-024 D-32 an Engine failure after the cancel commit keeps the HT-API-16 success ...", "AC-2.12 FR-024 D-32 an Engine failure after the reopen commit keeps the HT-API-11 success ..."; hàm bị giả lập lỗi là `offerRepository.findTopCandidate` (AI đề xuất). Đỏ 2/2 trước T051, T052 (`console.error` không được gọi với `slotId` và lý do); xanh sau T051, T052
- [X] T048 [US2] CT-03 - Test hồi quy luật hiện có bị luồng hủy và mở lại chạm tới trong `tests/offerTriggers.test.js` (AC-2.10; IS-09, HT-GAP-18; Nguyên tắc I): bệnh nhân hủy lịch của người khác -> 403 `Không đủ quyền`; hủy lần hai -> 409 `Lịch hẹn đã bị hủy`; mở lại slot còn lịch hoạt động -> 409 `Không thể mở lại khung giờ đang có lịch hẹn`; cả ba không tạo đề xuất Bằng chứng (CT-03, 2026-12-09): "AC-2.10 HT-GAP-18 a patient cancelling another patient's appointment still gets 403 Không đủ quyền ...", "AC-2.10 HT-GAP-18 cancelling twice still gets 409 Lịch hẹn đã bị hủy ...", "AC-2.10 R-04 reopening a slot that still has an active appointment still gets 409 ...". Xanh từ đầu (hồi quy luật hiện có); ca hủy hai lần chỉ thêm An vào danh sách chờ sau lần hủy đầu, nên đột biến gọi Engine cả khi hủy thất bại (gọi trong `finally`) làm test này đỏ (An nhận đề xuất). Bổ sung (AI đề xuất, xanh từ đầu, hồi quy nhánh vừa đưa vào giao dịch): "FR-024 HT-API-11 HT-API-16 missing or non-numeric ids keep their 404 responses on the reopen, block and cancel paths, an unknown status keeps 400"

### Implementation for User Story 2 - Kích hoạt

- [X] T049 [P] [US2] CT-03 - Thêm `updateSlotWithClient(client, { id, startTime, endTime, status })` vào `src/repositories/slotRepository.js` (cùng câu `coalesce` như `updateSlot`, nhận `client`, trả `id` đã đổi); không đổi chữ ký `updateSlot`, `findForUpdate`, `updateStatus` (R-04) Bằng chứng (CT-03, 2026-12-09): `src/repositories/slotRepository.js` (`updateSlotWithClient` trả `{ id }` hoặc `null`); câu SQL dùng chung `UPDATE_SLOT_SQL` với `updateSlot` để hai hàm không lệch nhau, chữ ký và hành vi `updateSlot` giữ nguyên (AI đề xuất); T044, T045 và `tests/api.test.js:191` xanh
- [X] T050 [P] [US2] CT-03 - Thêm `countActiveBySlotWithClient(client, slotId)` vào `src/repositories/appointmentRepository.js` (R-04); `countActiveBySlot` giữ nguyên Bằng chứng (CT-03, 2026-12-09): `src/repositories/appointmentRepository.js` (`countActiveBySlotWithClient`); câu SQL dùng chung `COUNT_ACTIVE_BY_SLOT_SQL` với `countActiveBySlot` (AI đề xuất); T048 (409 khi mở lại) và `tests/api.test.js:152` xanh
- [X] T051 [US2] CT-03 - Sửa nội bộ `updateSlot` trong `src/services/slotService.js` (F-W2; R-04; D-37): khi có `status`, mở giao dịch, `slotRepository.findForUpdate` (không có -> 404 `Không tìm thấy khung giờ`), ghi trạng thái trước; với `available` đếm lịch hoạt động bằng `countActiveBySlotWithClient` (lớn hơn 0 -> 409 như cũ); cập nhật bằng `updateSlotWithClient`; commit; nhánh chặn giờ (`booked`) cũng trong giao dịch này; sau commit, chỉ khi trạng thái trước là `booked` và sau là `available` mới gọi `offerEngine.handleSlotFreedAfterCommit({ slotId, reason: 'slot_reopened' })`; chỉ đổi giờ thì giữ đường cũ, không gọi Engine (BR-01, BR-13). Request, response, mã lỗi, thông báo của HT-API-11 giữ nguyên, kể cả HT-GAP-07 Bằng chứng (CT-03, 2026-12-09): `src/services/slotService.js` (`updateSlotStatusLocked`: `begin` -> khóa slot (có thể không thấy dòng) -> với `available`, đếm lịch hoạt động -> 409 -> cập nhật -> 404 khi cập nhật không đổi dòng nào -> `commit`, trả trạng thái trước đọc dưới khóa). Bản đầu của T051 trả 404 trước khi chạy câu cập nhật và ghi rằng thứ tự này tương đương code cũ nhờ khóa ngoại `appointments.slot_id`; lập luận đó bỏ sót trường hợp id không tồn tại kèm giờ sai: code cũ trả 500 `date/time field value out of range: "25:99"` vì PostgreSQL đổi tham số ở bước Bind cả khi không có dòng nào khớp, bản đầu trả 404. Checkpoint CT-03 (F1) khôi phục thứ tự cũ như trên; lỗi 500 với id ngoài khoảng integer cũng giữ nguyên thông báo (thử trên CSDL kiểm thử riêng). Phản hồi đọc bằng `findDetailedById` ngay sau commit, trước khi gọi Engine (F3), rồi mới gọi `offerEngine.handleSlotFreedAfterCommit` qua đối tượng module để test theo dõi được (AI đề xuất, Human duyệt). T044, T045, T046, T047 (vế mở lại) và ba test cũ `tests/api.test.js:152`, `:163`, `:191` xanh. Bổ sung (AI đề xuất, viết sau khi xanh): "FR-005 R-03 the Engine is called once and only after the reopen transaction has committed and released its client" thay Engine bằng bản ghi trạng thái đã commit mà kết nối khác thấy lúc Engine được gọi và số kết nối đang bị mượn khỏi pool (F6c); đột biến gọi Engine trước `commit` làm test đỏ (slot còn `booked`), đột biến gọi Engine ở mọi lần đổi trạng thái làm T045, T046 đỏ
- [X] T052 [US2] CT-03 - Sửa nội bộ `cancelAppointment` trong `src/services/appointmentService.js` (F-W1; R-03): sau `commit` và `release`, gọi và chờ `offerEngine.handleSlotFreedAfterCommit({ slotId: <slot_id của lịch>, reason: 'appointment_cancelled' })`, rồi trả `findDetailedById` như cũ (BR-01, FR-005). Luồng F-2 và phản hồi của HT-API-16 không đổi Bằng chứng (CT-03, 2026-12-09): `src/services/appointmentService.js` (`slotId` ghi sau `commit`, Engine gọi sau `release`, rồi `findDetailedById` như cũ); T043, T047 (vế hủy) và `tests/api.test.js:163` xanh. Bổ sung (AI đề xuất, viết sau khi xanh): "FR-005 R-03 the Engine is called once and only after the cancel transaction has committed and released its client"; đột biến bỏ lời gọi Engine làm 4 test đỏ (hai test AC-2.1, AC-2.3, test FR-005 vế hủy, AC-2.12 vế hủy); đột biến gọi Engine trước `commit` làm test FR-005 đỏ (Engine thấy lịch hẹn và slot còn `booked`), còn với Engine thật thì luồng hủy treo vì Engine chờ khóa dòng slot do chính giao dịch gọi nó giữ. Lý do kích hoạt lấy từ `offerEngine.TRIGGER_REASON` (F5 của checkpoint CT-03; bản đầu dùng hằng số cục bộ của từng service)

**Checkpoint**: T043 đến T048 xanh; ba test cũ `tests/api.test.js:152`, `:163`, `:191` xanh (R-04).

**Human checkpoint giữa đợt CT-03 (2026-12-09)**: review độc lập diff CT-03 không có finding CRITICAL, HIGH. Các điểm
xử lý theo TDD trên CSDL kiểm thử riêng (test mới đỏ đúng lý do trước khi sửa, hoặc được chứng minh bằng đột biến):

- F1 (Nguyên tắc I): `updateSlotStatusLocked` giữ thứ tự kiểm tra của code cũ (khóa slot, với `available` đếm lịch
  hoạt động -> 409, cập nhật, 404 khi cập nhật không đổi dòng nào), nên hợp đồng HT-API-11 không đổi và không cần mã
  quyết định mới. Test: "FR-024 HT-API-11 a missing or non-numeric slot id with an invalid time still gets the old 500
  for both statuses" (đỏ trước khi sửa: 404 thay vì 500), "FR-024 HT-API-11 reopening a blocked slot with an invalid
  time still gets the old 500, leaves the slot unchanged and does not call the Engine" (F6a). Thông báo mong đợi đo
  bằng code cũ (HEAD `cc52e72`) chạy trên CSDL kiểm thử riêng: `date/time field value out of range: "25:99"`.
- F2 (R-04, HT-GAP-10, Nguyên tắc V): "AC-2.2 R-04 HT-GAP-10 a reopen paused after counting active appointments still
  holds the slot lock, so a concurrent booking wins cleanly and no offer is made". Cổng bọc cả
  `countActiveBySlotWithClient` và `countActiveBySlot`; lời đặt lịch được gửi khi yêu cầu mở lại đang dừng sau bước
  đếm, cổng chỉ mở khi lời đặt đã có phản hồi hoặc `pg_stat_activity` có backend của CSDL này chờ khóa. Xanh trên code
  hiện có; đột biến đếm trước `begin` (ngoài khóa) làm test đỏ (slot `available` có lịch hẹn đang hoạt động).
- F3: `slotService.updateSlot` đọc `findDetailedById` ngay sau commit, trước khi gọi Engine. Test: "FR-024 R-03 the
  HT-API-11 reopen response is read right after commit, before the Engine runs" (đỏ trước khi sửa: phản hồi trả
  `booked`).
- F5 (AI đề xuất, Human duyệt ở checkpoint CT-03 (F5)): `src/engine/offerEngine.js` xuất `TRIGGER_REASON` (đóng
  băng), `TRIGGER_REASONS` lấy từ `Object.values(TRIGGER_REASON)`, hai service dùng `offerEngine.TRIGGER_REASON.*`;
  `handleSlotFreed` vẫn bỏ qua lý do ngoài danh sách (BR-13, không đề xuất) nhưng ghi `console.warn` kèm
  `{ slotId, reason }`. Test: "BR-13 D-29 the Engine exports the five trigger reasons as one frozen TRIGGER_REASON
  object", "BR-13 FR-006 a reason outside the five trigger reasons is logged with console.warn including slotId and
  reason and creates no offer" (cả hai đỏ trước khi sửa); test của T032 chặn `console.warn`.
- F6: (b) "AC-2.2 BR-01 R-04 staff blocking then reopening S ..." kiểm bằng spy rằng bước chặn giờ không gọi Engine;
  (c) hai test "FR-005 R-03 the Engine is called once and only after the cancel (reopen) transaction has committed and
  released its client" kiểm `pool.totalCount - pool.idleCount === 0` lúc Engine được gọi, đột biến gọi Engine giữa
  `commit` và `release` làm cả hai đỏ; (d) T045 in thân phản hồi khi mã khác 200, lỗi quá hạn của hàng rào đọc được.
- F4 (rollback lỗi che lỗi gốc, cùng mẫu với `bookAppointment`, `cancelAppointment` hiện có): Human chấp nhận là nợ
  kỹ thuật, không sửa.
- Bốn AI đề xuất được Human duyệt: gửi `available` kèm đổi giờ cho slot đang bị chặn là mở lại (test "AC-2.2 BR-01 a
  blocked slot updated with available and new times counts as a reopen and the top candidate gets the offer"); test
  AC-2.9 dựa vào hành vi seed HT-GAP-01; service gọi Engine qua đối tượng module; hằng số SQL dùng chung trong
  repository.
- Dọn dẹp: `createBarrier` (có hạn chờ `BARRIER_TIMEOUT_MS = 5000`) chuyển vào `tests/helpers/offerFixtures.js`, dùng
  chung cho `tests/offerEngine.test.js` và `tests/offerTriggers.test.js`; `slotService.createSlot` dùng hằng số
  `AVAILABLE`; `plan.md` (CMP-02, F-W1, F-W5, sơ đồ tuần tự) và `research.md` (R-03, R-07 bước 3, R-13) ghi điểm gọi
  sau commit và lượt quét là `offerEngine.handleSlotFreedAfterCommit` (T041), hàm bọc `handleSlotFreed`.
- AI đề xuất, Human duyệt (2026-12-09): khi khóa slot không thấy dòng mà câu cập nhật vẫn đổi được dòng (dòng vừa
  được chèn và commit ở giao dịch khác), trạng thái trước coi là không rõ, trả 200 như code cũ và không gọi Engine
  (chưa có test riêng vì không dựng tất định được); hằng số `OVERLAP_TIMEOUT_MS = 5000`, `POLL_INTERVAL_MS = 10` của
  test F2.
- Đồng bộ thêm: `doc/specs/waitlist-feature.md` BR-01 và `plan.md` CMP-01, cây file ghi `handleSlotFreedAfterCommit`,
  `TRIGGER_REASON` và cảnh báo khi gặp lý do lạ (F5).
- Kết quả: `npm test` 146/146 hai lần trên CSDL kiểm thử riêng; `npm run lint` sạch.

---

## Phase 6: User Story 3 - Bệnh nhân chấp nhận đề xuất (Priority: P1) - đợt 2, bước 20, CT-04

**Goal**: bệnh nhân chủ sở hữu chấp nhận đề xuất còn hạn: trong một giao dịch tạo lịch `booked`, slot `booked`,
mục chờ `fulfilled`, đề xuất `accepted`; xử lý slot đã bị giữ, trùng giờ, quá hạn, sai chủ, đồng thời (BR-07,
BR-10, BR-14; FR-015, FR-018, FR-019, FR-026, FR-027; R-13).

**Independent Test**: tạo đề xuất `pending` cho An bằng `freeSlot` (Engine), An chấp nhận qua API-05; lặp với
slot đã bị giữ, hết hạn, sai chủ sở hữu và chấp nhận đồng thời.

### Tests for User Story 3 (viết trước, phải đỏ)

- [X] T053 [P] [US3] CT-04 - Test đơn vị `tests/offerService.unit.test.js` với repository giả lập (D3-05, D3-12): `acceptOffer` kiểm `type` trước khi lấy kết nối CSDL (thiếu -> 400 `Thiếu type`, khác `in_person`, `online` -> 400 `Hình thức khám không hợp lệ`, không gọi repository; AC-3.11); đề xuất của bệnh nhân khác -> 403 `Không đủ quyền`, lỗi không chứa dữ liệu đề xuất (AC-3.7); đề xuất ở trạng thái cuối -> 409 `Đề xuất không còn hiệu lực` (AC-3.8); quyền sở hữu so với `patientId` do route truyền vào (BR-14, FR-021) Bằng chứng (CT-04, 2026-12-09): `tests/offerService.unit.test.js`, `pool.query` và `pool.connect` bị thay bằng hàm ném lỗi ở đầu file nên không test nào chạm CSDL thật. Bảy test vế chấp nhận: "AC-3.11 FR-026 D-26 acceptOffer rejects a missing or invalid type with 400 before taking a database connection" (kể cả `type` sai đi kèm mã `abc`: 400 trước 404), "AC-3.8 FR-020 acceptOffer treats a malformed offer id as not found without touching the database", "AC-3.7 BR-14 FR-021 acceptOffer rejects another patient's offer with 403 Không đủ quyền, reveals nothing and locks nothing" (lỗi không có trường nào ngoài `statusCode`, không khóa, không `commit`, trả kết nối đúng một lần), "BR-14 FR-021 ownership is checked against the patientId passed by the route, not against any other value", "AC-3.8 FR-020 acceptOffer rejects an offer in a final state with 409 Đề xuất không còn hiệu lực before locking", "AC-3.6 FR-018 acceptOffer rejects a pending offer past its deadline with 409 Đề xuất đã hết hạn before locking", "AC-3.8 acceptOffer returns 404 Không tìm thấy đề xuất for a well-formed id that does not exist". Hai test vế từ chối (AI đề xuất mở rộng T053 cho T080): "MA-04 D-44 declineOffer treats a malformed offer id as not found without touching the database", "AC-3.7 AC-4.8 MA-04 declineOffer checks existence, ownership, state and expiry before opening the transaction". Đỏ 8/8 ở bản đầu (vế mã sai của hai hàm gộp một test, sau tách làm hai): `assert.rejects` nhận lỗi `offerService.acceptOffer chưa hiện thực` (hoặc `declineOffer`) của khung tạm thay cho `{ statusCode, message }` mong đợi; khung tạm (AI đề xuất) giúp test đỏ ở khẳng định hành vi, không ở lỗi nạp module. Xanh 7/7 vế chấp nhận sau T067; hai test vế từ chối đỏ tới T080, xanh 9/9 sau T080
- [X] T054 [P] [US3] CT-04 - Test AC-3.1 và AC-3.10 trong `tests/offerAccept.test.js`: An chấp nhận với `{"type":"in_person"}` -> 200 `{ data: { offer, appointment } }`, `offer.status = 'accepted'`, `offer.appointmentId` bằng `appointment.id`, `appointment.status = 'booked'`, `appointment.type = 'in_person'`, đúng hình dạng đối tượng lịch hẹn hiện có; S `booked`; mục chờ `fulfilled` có `closed_at`; lịch xuất hiện ở `GET /api/my-appointments`; mục chờ không còn `pending` nào (I-W4, I-W5); lặp với `online` -> `type = 'online'` (BR-07, FR-015, FR-026; D-17, D-26) Bằng chứng (CT-04, 2026-12-09): `tests/offerAccept.test.js` "AC-3.1 BR-07 FR-015 An accepting in person books S atomically: appointment booked, S booked, entry fulfilled, offer accepted", "AC-3.10 FR-026 D-26 accepting with online gives the same result and an online appointment"; đối tượng Đề xuất so đủ 15 trường của `contracts/offers.md`, lịch hẹn so với `findDetailedById`, lịch có trong `GET /api/my-appointments` (so theo `id` vì seed đã có lịch của An). Đỏ trước T068: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi (route chưa gắn); xanh 2/2 sau T068
- [X] T055 [US3] CT-04 - Test AC-3.2 và AC-3.3 trong `tests/offerAccept.test.js`: Linh đã đặt trực tiếp S (lặp với nhân viên đã chặn S) -> An chấp nhận nhận 409 `Khung giờ không còn khả dụng`; đề xuất `superseded`, `superseded_reason = 'slot_taken'`; không có lịch cho An; lịch của Linh không đổi; mục An `active` (BR-10, FR-019, FR-032; D-18, D-34) Bằng chứng (CT-04, 2026-12-09): "AC-3.2 BR-10 FR-019 FR-032 D-34 when Linh has already booked S, An's accept gets 409 Khung giờ không còn khả dụng and the offer becomes superseded (slot_taken)", "AC-3.3 BR-10 D-18 when staff has blocked S, An's accept gets 409 Khung giờ không còn khả dụng and the offer becomes superseded (slot_taken)"; lịch của Linh so theo `id` trước và sau. Đỏ trước T068: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi (route chưa gắn). Lần chạy đầu sau T068 còn đỏ do lỗi test (so `my-appointments` với mảng một phần tử trong khi seed đã có lịch của Linh), sửa test so theo `id`; xanh 2/2
- [X] T056 [US3] CT-04 - Test đồng thời AC-3.4 trong `tests/offerAccept.test.js`: An chấp nhận và Linh `POST /api/appointments` cho S cùng lúc, lặp `CONCURRENCY_ROUNDS` vòng -> đúng một bên thành công, S có đúng một lịch hoạt động; Linh thắng thì An nhận kết quả như AC-3.2; An thắng thì Linh nhận 409 `Khung giờ đã được đặt`; không có 500; `assertInvariants()` (`one_active_appointment_per_slot`; HT-BR-07, HT-BR-08) Bằng chứng (CT-04, 2026-12-09): "AC-3.4 BR-10 HT-BR-07 HT-BR-08 An accepting while Linh books S at the same moment: exactly one wins, S has one active appointment, no 500", `CONCURRENCY_ROUNDS` vòng. Xen kẽ ép tất định bằng `raceForSlotLock` (AI đề xuất, `tests/helpers/offerFixtures.js`): bọc `slotRepository.findForUpdate`, hai lời gọi đầu chờ ở `createBarrier(2)`, bên được chọn khóa slot trước, bên kia chỉ gọi khóa sau khi bên đầu đã giữ khóa; bên thắng đổi theo vòng chẵn lẻ. Linh thắng: An nhận 409 `Khung giờ không còn khả dụng`, đề xuất `superseded`; An thắng: Linh nhận 409 `Khung giờ đã được đặt`; `assertInvariants()` mỗi vòng. Đỏ ở vòng 0 (404 `Không tìm thấy API`); xanh
- [X] T057 [US3] CT-04 - Test đồng thời AC-3.5 trong `tests/offerAccept.test.js`: hai yêu cầu chấp nhận của An cùng lúc -> đúng một lịch hẹn; yêu cầu còn lại 409 `Đề xuất không còn hiệu lực`; đề xuất giữ `accepted`, không bị đổi sang `superseded` (BR-07; R-13 bước 4) Bằng chứng (CT-04, 2026-12-09): "AC-3.5 BR-07 R-13 two concurrent accepts by An create exactly one appointment, the other gets 409 Đề xuất không còn hiệu lực and the offer stays accepted", ép xen kẽ bằng `raceForSlotLock`. Đỏ ở vòng 0 (404); xanh. Vì `markAccepted` có điều kiện, test này một mình không bắt được đột biến bỏ bước đọc lại; test bổ sung "AC-4.6 R-13 the locked re-read keeps the offer row until commit: a concurrent conditional status change without the slot lock waits, the accept wins and the change updates nothing" (AI đề xuất, viết sau khi xanh; helper `changeOfferAfterLockedReread` chạy trên kết nối khác một câu đổi trạng thái có điều kiện như bước hết hạn của R-07 ngay sau bước đọc lại) bắt được cả đột biến bỏ `for update` lẫn bỏ bước đọc lại
- [X] T058 [US3] CT-04 - Test đồng thời AC-3.3 với D-37 trong `tests/offerAccept.test.js`: nhân viên chặn S cùng lúc An chấp nhận, lặp `CONCURRENCY_ROUNDS` vòng -> kết quả nhất quán (An có lịch và S `booked`, hoặc đề xuất `superseded` và không có lịch), không có 500 hay bế tắc; `assertInvariants()` (Nguyên tắc V) Bằng chứng (CT-04, 2026-12-09): "AC-3.3 D-37 staff blocking S while An accepts gives a consistent outcome every round, without 500 or deadlock", `CONCURRENCY_ROUNDS` vòng, `raceForSlotLock` với `PUT /api/slots/:id` (đường chặn giờ khóa slot từ CT-03), bên thắng đổi theo vòng; `assertInvariants()` mỗi vòng. Đỏ ở vòng 0 (404); xanh
- [X] T059 [US3] CT-04 - Test AC-3.6 trong `tests/offerAccept.test.js`: `expires_at` của đề xuất An đã qua, chưa chạy lượt quét -> 409 `Đề xuất đã hết hạn`, không có lịch hẹn, đề xuất vẫn `pending` (BR-06, BR-09, FR-018) Bằng chứng (CT-04, 2026-12-09): "AC-3.6 BR-06 BR-09 FR-018 accepting after the deadline, before any sweep, gets 409 Đề xuất đã hết hạn and creates nothing"; thêm (AI đề xuất) "AC-3.6 R-13 an expired offer whose slot was booked meanwhile gets 409 Đề xuất đã hết hạn and is not superseded". Đỏ trước T068: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi (route chưa gắn); xanh 2/2
- [X] T060 [US3] CT-04 - Test AC-3.7 và AC-3.9 (vế chấp nhận) trong `tests/offerAccept.test.js`: Linh chấp nhận đề xuất của An -> 403 `Không đủ quyền`, thân lỗi chỉ có `error`, đề xuất giữ `pending`; nhân viên chấp nhận -> 403 (BR-14, FR-021; D-22) Bằng chứng (CT-04, 2026-12-09): "AC-3.7 AC-3.9 BR-14 FR-021 D-22 Linh or a staff member accepting An's offer gets 403 Không đủ quyền with only an error field, and the offer stays pending"; thêm (AI đề xuất) "AC-3.9 AC-3.11 API-05 checks the role first, then the type, then existence, then ownership, then state". Đỏ trước T068: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi (route chưa gắn); xanh 2/2
- [X] T061 [US3] CT-04 - Test AC-3.8 trong `tests/offerAccept.test.js`: mã không tồn tại, `abc`, `12abc`, ngoài khoảng integer -> 404 `Không tìm thấy đề xuất`; đề xuất `accepted`, `declined`, `expired`, `superseded` -> 409 `Đề xuất không còn hiệu lực`; dữ liệu không đổi (BR-07, FR-020). FR-025 cho API-05 (finding G2): giả lập một hàm repository mà `acceptOffer` gọi trong giao dịch ném lỗi không lường trước (`t.mock.method`) -> 500 `Lỗi máy chủ`, thân lỗi chỉ có `error`, không lộ thông báo PostgreSQL; không có lịch hẹn mới, đề xuất giữ `pending` Bằng chứng (CT-04, 2026-12-09): "AC-3.8 FR-020 an unknown, non-numeric, partly numeric or out-of-range offer id gets 404 Không tìm thấy đề xuất and nothing changes" (999999, `abc`, `12abc`, 2147483648), "AC-3.8 BR-07 FR-020 accepting an offer that is accepted, declined, expired or superseded gets 409 Đề xuất không còn hiệu lực and nothing changes" (`accepted` tạo bằng một lần chấp nhận thật), "FR-025 R-09 an unexpected failure inside the accept transaction gets 500 Lỗi máy chủ without database details, and the transaction is rolled back" (giả lập `slotRepository.updateStatus` ném `relation "slots" does not exist`, dữ liệu so trước và sau). Thêm (AI đề xuất): "AC-3.8 R-13 I-W6 when the entry is no longer active the accept rolls everything back, including the new appointment, and gets 409 Đề xuất không còn hiệu lực" (mục chờ đóng bằng SQL, `markFulfilled` đổi 0 dòng). Đỏ trước T068: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi (route chưa gắn); xanh 4/4
- [X] T062 [US3] CT-04 - Test AC-3.11 trong `tests/offerAccept.test.js`: thân `{}` -> 400 `Thiếu type`; `{"type":"video"}` -> 400 `Hình thức khám không hợp lệ`; không có lịch hẹn, đề xuất giữ `pending`, không đổi âm thầm thành `in_person` (FR-026; D-26) Bằng chứng (CT-04, 2026-12-09): "AC-3.11 FR-026 D-26 a missing or unknown type gets 400 in Vietnamese, nothing is booked and the offer stays pending" (thân `{}`, `type` rỗng, `null`, `video`, `IN_PERSON` và một yêu cầu không có thân). Đỏ trước T068: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi (route chưa gắn). Lần chạy đầu sau T068 đỏ do lỗi test (ca `body: undefined` rơi về thân mặc định của helper nên đề xuất bị chấp nhận), thay bằng `request()` không gửi thân; xanh
- [X] T063 [US3] CT-04 - Test AC-3.12 (vế chấp nhận) trong `tests/offerAccept.test.js`: An có `pending` cho S (09:00-09:30) rồi tự đặt trực tiếp slot bác sĩ khác 09:15-09:45 -> chấp nhận nhận 409 `Đã có lịch hẹn khác trùng giờ`, không có lịch mới, S `available`, đề xuất giữ `pending`; slot đặt trực tiếp 09:30-10:00 (chạm mép) -> chấp nhận thành công (BR-03 d, FR-027, FR-031; D-27, D-31; `quickstart.md` K-4b) Bằng chứng (CT-04, 2026-12-09): "AC-3.12 BR-03 d FR-027 D-27 an overlapping direct booking made after the offer makes the accept fail with 409 Đã có lịch hẹn khác trùng giờ and the offer stays pending", "AC-3.12 D-31 FR-031 a direct booking that only touches S (09:30-10:00) does not block the accept"; thêm (AI đề xuất) "AC-3.2 AC-3.12 R-13 a taken slot is reported before an overlapping appointment: the offer becomes superseded". Đỏ trước T068: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi (route chưa gắn); lần chạy đầu sau T068 đỏ do cùng lỗi test như T055, sửa so theo `id`; xanh 3/3
- [X] T142 [US3] CT-04 - Test FR-033 (D-46; R-26) trong `tests/offerAccept.test.js`: An có `pending` cho S; đổi giờ S sang một giờ đã qua theo giờ Asia/Ho_Chi_Minh (SQL tham số hóa làm tiền điều kiện, như `tests/waitlist.qa.test.js`); An chấp nhận trong hạn -> 409 `Khung giờ không còn khả dụng`, đề xuất vẫn `pending`, không có lịch hẹn mới, slot vẫn `available`; sau đó An từ chối vẫn được (FR-016) Bằng chứng (CT-04, 2026-12-09, hoàn tất CT-04, 2026-12-10): "FR-033 D-46 R-26 accepting an offer whose slot has already started gets 409 Khung giờ không còn khả dụng, the offer stays pending and An can still decline"; thêm (AI đề xuất) "FR-033 R-13 a started slot is reported before an overlapping appointment and the offer stays pending". Giờ S dời về quá khứ bằng SQL tham số hóa, tính trên `timestamp` và chặn giờ kết thúc ở 23:59:59 để không vắt qua nửa đêm. Đỏ trước T068: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi (route chưa gắn); sau T067, T068 còn đỏ 1 ở bước từ chối (404, chưa có API-06); xanh 2/2 sau T081. Bản đầu không gọi `assertInvariants()` vì truy vấn I-W7 của helper so với giờ slot hiện tại cho mọi đề xuất; từ T082 hai test gọi `assertInvariants({ skip: ['I-W7'], reason })` với lý do R-26

### Implementation for User Story 3

- [X] T064 [P] [US3] CT-04 - Thêm vào `src/repositories/offerRepository.js`: `offerSelect` dựng đối tượng Đề xuất của `contracts/offers.md` (nối `slots`, `doctors`, `specializations`; `remainingSeconds` tính tại máy chủ, bằng 0 khi không `pending` hoặc đã quá hạn; `supersededReason`, `appointmentId`); `findById(id)`; `findForUpdate(client, id)`; `markAccepted(client, { offerId, appointmentId })` có điều kiện `status = 'pending' and expires_at > now()`, ghi `status`, `appointment_id`, `closed_at` trong một câu; `markSuperseded(client, { offerId, reason })` có điều kiện `status = 'pending'`; mỗi hàm cập nhật trả số dòng đã đổi (Nguyên tắc V) Bằng chứng (CT-04, 2026-12-09): `src/repositories/offerRepository.js` thêm `offerSelect(where)`, `findById`, `findStateById`, `findForUpdate`, `markAccepted`, `markSuperseded`. `findStateById` (AI đề xuất) đọc trạng thái nội bộ (`patientId`, `entryId`, `isExpired` so `expires_at <= now()`) tách khỏi đối tượng Đề xuất để phản hồi không mang `patient_id`; `findForUpdate` là cùng câu đó kèm `for update`. `remainingSeconds` làm tròn xuống (`floor`) số giây còn lại khi `pending` còn hạn, 0 trong mọi trường hợp khác (AI đề xuất cách làm tròn). T054 đến T063 xanh; đột biến bỏ `for update` làm test AC-4.6 R-13 đỏ
- [X] T065 [P] [US3] CT-04 - Thêm `markFulfilled(client, entryId)` vào `src/repositories/waitingListRepository.js`: `active` -> `fulfilled`, ghi `closed_at`, trả số dòng (I-W5, I-W6) Bằng chứng (CT-04, 2026-12-09): `src/repositories/waitingListRepository.js` (`markFulfilled` có điều kiện `status = 'active'`, ghi `closed_at`, trả số dòng). T054 xanh; đột biến bỏ kiểm số dòng của `markFulfilled` làm test "AC-3.8 R-13 I-W6 ..." đỏ
- [X] T066 [P] [US3] CT-04 - Thêm `hasActiveOverlap(client, { patientId, slotId })` vào `src/repositories/appointmentRepository.js`: có lịch `booked` hoặc `confirmed` của bệnh nhân ở slot cùng `date` giao khoảng nửa mở với slot đề xuất (FR-027, FR-031; D-27, D-31) Bằng chứng (CT-04, 2026-12-09): `src/repositories/appointmentRepository.js` (`hasActiveOverlap`: `exists` trên lịch `booked`, `confirmed` của bệnh nhân nối `slots`, cùng `date`, giao khoảng nửa mở). T063 xanh, ca chạm mép 09:30-10:00 không bị chặn
- [X] T067 [US3] CT-04 - Tạo `src/services/offerService.js` (CMP-07) với `acceptOffer({ patientId, offerId, type })` theo R-13 và `contracts/offers.md` API-05: kiểm `type` trước giao dịch; `offerId` kiểm bằng `toPositiveInt` (không hợp lệ -> 404); `begin`; đọc đề xuất, kiểm chủ sở hữu (403), `pending` (409 `Đề xuất không còn hiệu lực`), hạn (409 `Đề xuất đã hết hạn`); khóa slot, khóa bệnh nhân; đọc lại `for update` (không còn `pending` -> rollback, 409, trước khi xét slot); slot không `available` -> `markSuperseded('slot_taken')`, commit, 409 `Khung giờ không còn khả dụng`; `hasActiveOverlap` -> rollback, 409 `Đã có lịch hẹn khác trùng giờ`; `appointmentRepository.create` với `type`, `slotRepository.updateStatus` sang `booked`, `markAccepted` kèm `appointment_id`, `markFulfilled`; câu nào đổi 0 dòng -> rollback, 409 `Đề xuất không còn hiệu lực`; commit; đọc lịch hẹn chi tiết sau giao dịch. Tạo lịch hẹn trước `markAccepted` vì CHECK `appointment_id` không hoãn được (AI đề xuất, B-01). Service không đọc `req` (BR-07, BR-10, BR-14; D-17, D-18, D-26, D-27, D-34). Phụ thuộc T004; thứ tự tạo lịch hẹn trước khi đổi đề xuất đã ghi vào `plan.md` F-W3 (finding I1); sau bước kiểm slot `available`, kiểm giờ bắt đầu slot theo giờ Asia/Ho_Chi_Minh: đã qua -> rollback, 409 `Khung giờ không còn khả dụng`, đề xuất giữ `pending` (FR-033, D-46; test T142). Bằng chứng (CT-04, 2026-12-09): `src/services/offerService.js` (`acceptOffer`, `acceptLocked`, `bookFromOffer`, `assertSlotBookable`, `supersedeForTakenSlot`). Thứ tự: `type` -> mã -> `begin` -> `findStateById` (404, 403, 409 trạng thái, 409 hạn) -> khóa slot -> khóa bệnh nhân -> `findForUpdate` -> slot không `available`: `superseded`, `commit`, 409 -> slot đã bắt đầu: 409, giữ `pending` -> trùng giờ: 409 -> tạo lịch hẹn -> slot `booked` -> `markAccepted` -> `markFulfilled` -> `commit`. AI đề xuất: bước 5b dùng lại `isWithinLeadTime` với `leadMinutes = 0` (`STARTED_LEAD_MINUTES`) và `APP_TIME_ZONE` của `src/engine/offerConfig.js` thay vì thêm câu SQL mới; hàm `inTransaction` gom mẫu giao dịch hiện có (`begin`, `commit`, lỗi thì `rollback` rồi ném lại; F4 của CT-03 giữ nguyên là nợ kỹ thuật). Đột biến (khôi phục byte cho byte, so SHA-256): bỏ `for update` (M1) và bỏ bước đọc lại (M2) làm test AC-4.6 R-13 đỏ; tạo lịch hẹn sau `markAccepted` (M3) làm T054 đỏ; bỏ kiểm slot đã bắt đầu (M4) và kiểm trùng giờ trước bước 5b (M6) làm T142 đỏ; bỏ kiểm chủ sở hữu (M5) làm T053, T060 đỏ; kiểm trùng giờ trước kiểm slot (M7) làm test thứ tự AC-3.2 AC-3.12 đỏ; bỏ kiểm số dòng `markFulfilled` (M8) làm test I-W6 đỏ; bỏ kiểm hạn (M9) làm T053, T059 đỏ; kiểm `type` sau khi đọc đề xuất (M10) làm T053 và test thứ tự API-05 đỏ. Bỏ kiểm số dòng của `markSuperseded` (M11) không bị bắt: dưới khóa dòng đề xuất vừa đọc lại còn `pending`, câu này luôn đổi đúng một dòng (đột biến tương đương, kiểm tra giữ lại để phòng thủ)
- [X] T068 [US3] CT-04 - Tạo `src/routes/offers.routes.js` (CMP-09) với `POST /api/offers/:id/accept`: `demoAuth`, `requireRole('patient')`, truyền `req.params.id` thô, chỉ đọc `req.body.type`, `patientId` lấy từ `req.user.patientId`; trả `200 { data: { offer, appointment } }`; lỗi của router qua `toSafeError` như `src/routes/waitingList.routes.js`; gắn router vào `server.js` trước handler 404 của `/api` (API-05; R-09; FR-025) Bằng chứng (CT-04, 2026-12-09): `src/routes/offers.routes.js` (API-05, lỗi của router qua `toSafeError`), `server.js` gắn `offerRoutes` sau `waitingListRoutes`, trước handler 404 của `/api`. T054 đến T063 xanh; `tests/api.test.js` không đổi và xanh

**Checkpoint**: T053 đến T063 và T142 xanh; US-03 kiểm chứng được độc lập.

---

## Phase 7: User Story 4 - Từ chối đề xuất (Priority: P2) - đợt 2, bước 20, CT-04

**Goal**: bệnh nhân từ chối, đề xuất `declined`, người kế tiếp nhận đề xuất mới; bệnh nhân giữ chỗ trong danh sách
chờ nhưng không được đề xuất lại slot đó; slot đã có chủ thì đề xuất thành `superseded` (BR-08, BR-03 e, BR-10;
FR-016, FR-032; D-08, D-34).

**Independent Test**: đề xuất `pending` cho An với Huy là ứng viên kế tiếp; An từ chối qua API-06.

### Tests for User Story 4 - Từ chối (viết trước, phải đỏ)

- [X] T069 [US4] CT-04 - Test AC-4.1 trong `tests/offerDecline.test.js`: An có `pending` cho S, Huy hợp lệ kế tiếp; An từ chối qua `POST /api/offers/:id/decline` -> 200, `status = 'declined'`; Huy có `pending` mới cho S với `expires_at` bằng thời điểm tạo cộng 15 phút; mục An `active` (BR-08, FR-016; D-08) Bằng chứng (CT-04, 2026-12-10): `tests/offerDecline.test.js` "AC-4.1 BR-08 FR-016 D-08 An declining returns 200 with the declined offer, Huy gets a new 15-minute offer for S and An stays on the waiting list" (đối tượng Đề xuất so đủ trường, `remainingSeconds = 0`, `closed_at` có giá trị; đề xuất của Huy có `expires_at - created_at` bằng 900 giây). Đỏ trước T081: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi. Lần chạy đầu sau T081 đỏ do lỗi test (`OFFER_FIELDS` chưa được xuất từ helper), chuyển `OFFER_FIELDS` và `HUNG_DETAILS` vào `tests/helpers/offerFixtures.js` dùng chung với `tests/offerAccept.test.js`; xanh
- [X] T070 [US4] CT-04 - Test đồng thời AC-4.1 trong `tests/offerDecline.test.js`: hai yêu cầu từ chối của An cùng lúc -> một 200, một 409 `Đề xuất không còn hiệu lực`; S có đúng một `pending` mới cho Huy (`one_pending_offer_per_slot`) Bằng chứng (CT-04, 2026-12-10): "AC-4.1 BR-05 two concurrent declines by An: one 200, the other 409 Đề xuất không còn hiệu lực, and S has exactly one new pending offer for Huy", `CONCURRENCY_ROUNDS` vòng, ép xen kẽ bằng `raceForSlotLock`: cả hai yêu cầu đã qua bước kiểm sớm khi tới hàng rào, yêu cầu thứ hai chỉ gọi khóa slot sau khi yêu cầu đầu giữ khóa. Đỏ ở vòng 0 (404); xanh. Vì `markDeclined` có điều kiện, test này một mình không bắt được đột biến bỏ bước đọc lại; test bổ sung "FR-020 R-13 on decline the locked re-read keeps the offer row until commit: a concurrent conditional status change without the slot lock waits and updates nothing" (AI đề xuất) bắt được
- [X] T071 [US4] CT-04 - Test AC-4.2 và D-38 trong `tests/offerDecline.test.js`: An từ chối S; Huy chấp nhận rồi hủy (S trống lại; mục của Huy đã `fulfilled` nên không còn là ứng viên, Edge Case "Hủy lại lịch hẹn được tạo từ đề xuất") -> An không được đề xuất S, An vẫn nhận đề xuất cho slot Tim mạch khác; biến thể D-38: mục An đóng `removed` bằng `closeEntry` (ghi kèm `closed_at`; API-03 làm ở Phase 11) rồi thêm lại -> vẫn không được đề xuất S (BR-03 a, e; BR-08; D-08, D-38) Bằng chứng (CT-04, 2026-12-10): "AC-4.2 BR-03 e BR-08 D-08 after An declines S, S freed again when Huy accepts then cancels is not offered to An, while An still gets another Tim mạch slot" (Nam là ứng viên đối chứng nhận đề xuất S sau khi Huy hủy, cho thấy Engine có chạy và bỏ qua An), "AC-4.2 D-38 BR-03 e an entry removed and added back after declining S still does not get S again" (mục cũ đóng bằng `closeEntry`, thêm lại qua API-01, chặn rồi mở lại S: Huy nhận đề xuất, An không). Đỏ trước T081: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi; xanh 2/2
- [X] T072 [US4] CT-04 - Test AC-4.8 trong `tests/offerDecline.test.js`: đề xuất `expired` (lặp với `accepted`, `declined`) -> từ chối nhận 409 `Đề xuất không còn hiệu lực`, trạng thái không đổi (BR-08, FR-020) Bằng chứng (CT-04, 2026-12-10): "AC-4.8 BR-08 FR-020 declining an offer that is expired, accepted or declined gets 409 Đề xuất không còn hiệu lực and nothing changes" (`accepted`, `declined` tạo bằng thao tác thật, `expired` bằng `setOfferStatus`). Đỏ trước T081: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi; xanh
- [X] T073 [US4] CT-04 - Test AC-4.9 (vế từ chối) trong `tests/offerDecline.test.js`: An `pending` cho S, Huy kế tiếp, Linh đã đặt trực tiếp S -> An từ chối nhận 409 `Khung giờ không còn khả dụng`; đề xuất `superseded` (`slot_taken`), không `declined`; Huy không có đề xuất; mục An `active` (BR-10, FR-032; D-34) Bằng chứng (CT-04, 2026-12-10): "AC-4.9 BR-10 FR-032 D-34 declining after Linh booked S gets 409 Khung giờ không còn khả dụng, the offer becomes superseded (slot_taken), Huy gets nothing and the Engine is not called" (theo dõi `offerEngine.handleSlotFreedAfterCommit`: 0 lời gọi). Đỏ trước T081: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi; xanh. Đột biến gọi Engine cả ở nhánh `superseded` làm test này đỏ
- [X] T074 [US4] CT-04 - Test AC-4.10 (vế phản hồi) trong `tests/offerDecline.test.js`: đề xuất `superseded` (`slot_taken`) -> chấp nhận hoặc từ chối nhận 409 `Đề xuất không còn hiệu lực`, trạng thái và `superseded_reason` không đổi (FR-014, FR-032; D-34, D-35) Bằng chứng (CT-04, 2026-12-10): "AC-4.10 FR-014 FR-032 D-34 accepting or declining an offer superseded because S was booked gets 409 Đề xuất không còn hiệu lực and status and reason stay unchanged", "AC-4.10 D-35 accepting or declining an offer superseded because the entry was removed gets 409 Đề xuất không còn hiệu lực and status and reason stay unchanged" (trạng thái `entry_removed` dựng bằng SQL; luồng gỡ thật ở Phase 11). Đỏ trước T081: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi; xanh 2/2
- [X] T075 [US4] CT-04 - Test AC-3.7 và AC-3.9 (vế từ chối) trong `tests/offerDecline.test.js`: Linh từ chối đề xuất của An -> 403 `Không đủ quyền`, đề xuất giữ `pending`; nhân viên từ chối -> 403 (BR-14, FR-021) Bằng chứng (CT-04, 2026-12-10): "AC-3.7 AC-3.9 BR-14 FR-021 Linh or a staff member declining An's offer gets 403 Không đủ quyền, the offer stays pending and the Engine is not called"; thêm (AI đề xuất) "AC-3.9 MA-04 API-06 checks the role first, then existence, then ownership, then state before expiry". Đỏ trước T081: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi; xanh 2/2
- [X] T076 [US4] CT-04 - Test AC-3.12 (vế từ chối) trong `tests/offerDecline.test.js`: sau khi chấp nhận bị từ chối vì trùng giờ (đề xuất giữ `pending`), An từ chối thành công -> `declined`, người kế tiếp nhận đề xuất (FR-027; D-27) Bằng chứng (CT-04, 2026-12-10): "AC-3.12 FR-027 D-27 after an accept refused for an overlapping appointment, An can still decline: the offer becomes declined and Huy gets the next offer". Đỏ trước T081: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi; xanh
- [X] T077 [US4] CT-04 - Test MA-04 vế API-06 (nguồn `contracts/offers.md` API-06 bảng lỗi, `contracts/README.md:65, 69`, `RequirementTraceability.md:151`) trong `tests/offerDecline.test.js`: mã không tồn tại, `12abc` -> 404 `Không tìm thấy đề xuất`; đề xuất `pending` đã quá hạn -> 409 `Đề xuất đã hết hạn`, kể cả khi slot đã có chủ. FR-025 cho API-06 (finding G2): giả lập một hàm repository mà `declineOffer` gọi trước commit ném lỗi không lường trước -> 500 `Lỗi máy chủ`, thân lỗi chỉ có `error`, đề xuất giữ `pending` Bằng chứng (CT-04, 2026-12-10): "MA-04 D-44 an unknown, partly numeric, non-numeric or out-of-range offer id gets 404 Không tìm thấy đề xuất and nothing changes" (999999, `12abc`, `abc`, 2147483648), "MA-04 FR-018 declining a pending offer past its deadline gets 409 Đề xuất đã hết hạn, also after S was booked meanwhile, and the offer stays pending", "FR-025 R-09 an unexpected failure inside the decline transaction gets 500 Lỗi máy chủ without database details, the offer stays pending and the Engine is not called" (giả lập `slotRepository.findForUpdate` ném lỗi). Đỏ trước T081: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi; xanh 3/3. Đột biến kiểm hạn sau bước khóa và bước slot làm test hết hạn đỏ (đề xuất thành `superseded`, 409 `Khung giờ không còn khả dụng`)
- [X] T078 [US4] CT-04 - Test FR-024 cho điểm gọi Engine sau từ chối (D-32) trong `tests/offerDecline.test.js`: giả lập lỗi Engine -> từ chối vẫn 200 `declined`, `console.error` có `slotId` và lý do `offer_declined` Bằng chứng (CT-04, 2026-12-10): "FR-024 D-32 an Engine failure after the decline commit keeps the 200 declined response and logs slotId and reason offer_declined" (giả lập `offerRepository.findTopCandidate` ném lỗi; `console.error` có đối tượng `{ slotId, reason: 'offer_declined' }` và đúng lỗi gốc). Thêm (AI đề xuất, theo cách của T051, T052): "FR-016 R-03 D-32 the Engine is called once with offer_declined only after the decline transaction has committed and released its client" (trong bản thay của `handleSlotFreedAfterCommit`, `pool.totalCount - pool.idleCount` bằng 0 và kết nối khác thấy đề xuất `declined`). Đỏ trước T081: 404 `{"error":"Không tìm thấy API"}` thay cho mã và thân mong đợi; xanh 2/2

### Implementation for User Story 4 - Từ chối

- [X] T079 [US4] CT-04 - Thêm `markDeclined(client, offerId)` có điều kiện `status = 'pending' and expires_at > now()`, ghi `closed_at`, trả số dòng vào `src/repositories/offerRepository.js` (BR-08; Nguyên tắc V) Bằng chứng (CT-04, 2026-12-10): `src/repositories/offerRepository.js` (`markDeclined`). T069 xanh. Bỏ điều kiện `expires_at > now()` không bị test nào bắt: bước kiểm sớm và bước đọc lại dưới khóa đã loại đề xuất quá hạn với cùng mốc `now()` của giao dịch (đột biến tương đương, điều kiện giữ lại theo Nguyên tắc V)
- [X] T080 [US4] CT-04 - Thêm `declineOffer({ patientId, offerId })` vào `src/services/offerService.js` theo F-W4 và `contracts/offers.md` API-06: kiểm mã, chủ sở hữu (403), `pending` (409), hạn (409 `Đề xuất đã hết hạn`) trước; `begin`; khóa slot; đọc lại `for update` (không còn `pending` -> 409); slot không `available` -> `markSuperseded('slot_taken')`, commit, 409 `Khung giờ không còn khả dụng`, không gọi Engine (D-34); ngược lại `markDeclined` (0 dòng -> rollback, 409), commit, `offerEngine.handleSlotFreedAfterCommit({ slotId, reason: 'offer_declined' })`; trả đối tượng Đề xuất (BR-08, BR-10; D-08) Bằng chứng (CT-04, 2026-12-10): `src/services/offerService.js` (`declineOffer`, `declineLocked`, `readOwnRespondableOffer` dùng chung với `acceptLocked`). Thứ tự: mã -> lấy kết nối -> `findStateById` (404, 403, 409 trạng thái, 409 hạn) -> `begin` -> khóa slot -> `findForUpdate` -> slot không `available`: `superseded`, `commit`, 409 không gọi Engine -> `markDeclined` (0 dòng: `rollback`, 409) -> `commit` -> `release` -> đọc phản hồi -> `offerEngine.handleSlotFreedAfterCommit({ slotId, reason: offerEngine.TRIGGER_REASON.OFFER_DECLINED })`. Không khóa dòng bệnh nhân (F-W4 chỉ khóa slot rồi đề xuất, vẫn đúng thứ tự khóa toàn cục). AI đề xuất: bước đọc lại dưới khóa kiểm cả hạn như API-05 (quá hạn trong khoảng giữa bước kiểm sớm và `begin` -> 409 `Đề xuất đã hết hạn`, đề xuất giữ `pending`); đọc phản hồi ngay sau `commit`, trước khi Engine chạy, như F3 của checkpoint CT-03. Đột biến (khôi phục byte cho byte): gọi Engine trước `commit` và gọi Engine sau `commit` nhưng trước `release` làm test FR-016 R-03 đỏ (với Engine thật, gọi trước `commit` làm luồng treo vì Engine chờ khóa slot do chính giao dịch gọi nó giữ); kiểm hạn sau bước slot làm T077 và T053 đỏ; bỏ kiểm chủ sở hữu làm T075, T053 và test thứ tự API-06 đỏ; bỏ bước đọc lại hoặc bỏ `for update` làm test R-13 vế từ chối đỏ; gọi Engine ở nhánh `superseded` làm T073 đỏ; đổi lý do kích hoạt làm T078 và test FR-016 R-03 đỏ; bỏ lời gọi Engine làm T069, T070, T071, T076 đỏ. Bỏ kiểm số dòng của `markDeclined` không bị bắt (đột biến tương đương như M11 của T067)
- [X] T081 [US4] CT-04 - Thêm `POST /api/offers/:id/decline` vào `src/routes/offers.routes.js` (`requireRole('patient')`, không đọc body, `patientId` từ `req.user`) (API-06) Bằng chứng (CT-04, 2026-12-10): `src/routes/offers.routes.js` (`POST /offers/:id/decline`, `demoAuth`, `requireRole('patient')`, không đọc body). T069 đến T078 xanh 17/17; `npm test` 194/194 hai lần trên CSDL kiểm thử riêng `medbook_ct04`, `npm run lint` sạch

**Checkpoint**: T069 đến T078 xanh.

### Human checkpoint đợt 2 (bước 20 -> bước 21)

- [X] T082 CT-03, CT-04 - Human checkpoint đợt 2: rà diff `src/services/appointmentService.js`, `src/services/slotService.js`, `src/repositories/slotRepository.js`, `src/repositories/appointmentRepository.js`, `src/repositories/offerRepository.js`, `src/repositories/waitingListRepository.js`, `src/services/offerService.js`, `src/routes/offers.routes.js`, `server.js`; xác nhận HT-API-11, HT-API-16 không đổi hợp đồng; `npm test` trên CSDL kiểm thử riêng (14 test cũ xanh); `npm run lint`; Human duyệt thứ tự kiểm tra trong giao dịch chấp nhận (R-13) và việc tạo lịch hẹn trước `markAccepted` (T067, B-01) trước khi sang T083 Kết quả (Human, 2026-12-10): review độc lập diff CT-04 không có CRITICAL, HIGH; Human chọn sửa mọi finding trong đợt và duyệt mọi mục AI đề xuất của CT-04: kiểm hạn ở bước đọc lại khi từ chối (ghi vào `contracts/offers.md` API-06 và `plan.md` F-W4); từ chối khóa slot rồi đề xuất, không khóa bệnh nhân (F-W4); giữ các kiểm số dòng để phòng thủ dù đột biến M11, D8, D9 sống sót (tương đương dưới khóa dòng); `remainingSeconds` làm tròn xuống; `STARTED_LEAD_MINUTES = 0` qua `isWithinLeadTime`; `inTransaction` theo mẫu giao dịch hiện có (F4 của CT-03 vẫn là nợ kỹ thuật); helper `raceForSlotLock`, `changeOfferAfterLockedReread`; `findStateById`; thứ tự kiểm tra R-13 và tạo lịch hẹn trước `markAccepted` (T067, B-01) được ghi là đã duyệt theo cùng quyết định này. Sửa trong đợt (TDD, CSDL kiểm thử riêng `medbook_ct04b`): F1 (LOW) router đề xuất đổi `URIError` của Express (400 khi không giải mã được `:id`) thành 404 `Không tìm thấy đề xuất` trước `toSafeError`: "AC-3.8 D-44 an offer id that cannot be URL-decoded (%E0) gets 404 Không tìm thấy đề xuất and nothing changes", "MA-04 D-44 an offer id that cannot be URL-decoded (%E0) gets 404 Không tìm thấy đề xuất, the offer stays pending and the Engine is not called"; đỏ trước khi sửa (400 `Failed to decode param '%E0'`), xanh sau khi sửa, bỏ ánh xạ thì hai test đỏ lại. F2 (LOW) `declineOffer` và `slotService.updateSlot` (nhánh booked -> available) đọc phản hồi trong `try`, gọi `offerEngine.handleSlotFreedAfterCommit` trong `finally`: "FR-024 R-03 D-32 when reading the decline response fails after commit the Engine still runs once with offer_declined, the response is 500 Lỗi máy chủ and the declined state is kept", "FR-024 R-03 D-32 when reading the HT-API-11 reopen response fails after commit the Engine still runs once with slot_reopened, the response is a 500 with only an error field and S stays available with An's offer"; đỏ trước khi sửa (spy Engine 0 lời gọi, cần đúng 1), xanh sau khi sửa. F3 (MEDIUM) cặp biên FR-033: "FR-033 D-46 R-26 accepting while S, rescheduled to start in about 5 minutes, has not started yet gets 200 and books S", "FR-033 D-46 R-26 accepting after S, rescheduled to have started 1 minute ago, gets 409 Khung giờ không còn khả dụng, the offer stays pending and no appointment is created"; hành vi đã đúng nên hai test chỉ đỏ ở bước `assertInvariants` (I-W7) trước khi có tùy chọn bỏ qua; đột biến `STARTED_LEAD_MINUTES` -> `LEAD_TIME_MINUTES` làm ca 5 phút đỏ. Lịch hẹn seed của An bị hủy bằng SQL trong hai test này để kết quả không phụ thuộc giờ chạy. F4 (LOW) bộ lọc của `hasActiveOverlap`: "AC-3.12 D-31 FR-031 an appointment at the same time on another date does not block the accept", "AC-3.12 FR-027 D-27 a cancelled overlapping appointment does not block the accept", "AC-3.12 FR-027 D-27 a confirmed overlapping appointment blocks the accept with 409 Đã có lịch hẹn khác trùng giờ and the offer stays pending"; xanh từ đầu (ghim hành vi có sẵn), mỗi đột biến làm đúng một test đỏ: bỏ điều kiện cùng ngày, thu hẹp trạng thái còn `booked`, bỏ bộ lọc trạng thái. F5 (LOW) `changeOfferAfterLockedReread` resolve promise trong `finally` (null khi lỗi): kiểm tạm ngoài repo cho thấy trước khi sửa `changedRows()` không kết thúc khi bước đọc lại lỗi, sau khi sửa trả null; thêm `{ timeout: LOCK_TEST_TIMEOUT_MS }` (30000 ms, hằng số ở `tests/helpers/offerFixtures.js`) cho 13 test đồng thời hoặc khóa dùng hàng rào, cổng, chờ khóa (4 ở `tests/offerAccept.test.js`, 2 ở `tests/offerDecline.test.js`, 2 ở `tests/offerTriggers.test.js`, 5 ở `tests/offerEngine.test.js`). I-W7: `assertInvariants({ skip, reason })`, `reason` bắt buộc khi `skip` khác rỗng, mã lạ ném lỗi; dùng ở hai test T142 và hai test F3 với lý do R-26 (I-W7 chỉ bảo đảm tại thời điểm tạo, `data-model.md`); "R-26 assertInvariants skips an invariant only with a stated reason and rejects unknown invariant codes"; đỏ trước khi sửa (bốn test dừng ở `I-W7 bị vi phạm`, test tùy chọn báo `Missing expected rejection`), xanh sau khi sửa. F6 (LOW) sửa `plan.md` trước (cây file, phụ thuộc của CMP-05, ghi chú `appointmentRepository`), rồi thêm `src/repositories/slotOverlap.js` (`sameDateOverlapSql`, chỉ nhận alias là định danh SQL đơn giản) dùng cho `offerRepository` (`overlapsEvaluatedSlot`) và `appointmentRepository.hasActiveOverlap`; `tests/slotOverlap.unit.test.js` đỏ 2/2 trên khung tạm (chuỗi rỗng, không ném lỗi với alias sai), xanh 2/2; bỏ điều kiện cùng ngày trong module chung làm test F4 cùng ngày và "AC-2.16 D-31 an appointment 08:00-08:30 only touches S 08:30-09:00 at the edge and does not block the offer" đỏ; mọi test cũ giữ xanh. Hạn chế đã biết, không sửa: lỗi phân tích thân JSON của `express.json()` toàn ứng dụng (thân sai cú pháp ở API-05 nhận 400 kèm thông báo tiếng Anh của bộ phân tích, ví dụ `Expected property name or '}' in JSON at position 1`) là hành vi sẵn có của mọi endpoint; Express giải mã `:id` trước `demoAuth`, `requireRole` nên mã không giải mã được nhận 404 trước kiểm vai trò. Đảo thứ tự khóa (khóa bệnh nhân trước slot) không phát hiện được trong phạm vi CT-04, chuyển sang T112, T135 (MA-07). `tests/api.test.js` không đổi, 14/14 xanh; HT-API-11, HT-API-16 giữ hợp đồng; `npm test` 206/206 hai lần trên `medbook_ct04b`, `npm run lint` sạch. Xác nhận bổ sung của Human (2026-12-10, câu hỏi riêng sau lượt sửa): duyệt thứ tự kiểm tra trong giao dịch chấp nhận theo R-13 (đọc lại đề xuất có khóa -> slot còn trống, không thì `superseded` và 409 -> slot đã bắt đầu, FR-033 -> trùng giờ lịch khác, FR-027) và việc tạo lịch hẹn trước `markAccepted` (B-01); chấp nhận câu bổ sung ở `plan.md` F-W2, F-W4 (Engine gọi trong `finally`, kiểm hạn khi đọc lại ở từ chối), thân lỗi 500 của HT-API-11 khi đọc phản hồi sau commit lỗi giữ theo bộ xử lý lỗi chung hiện có (HT-GAP-06, Nguyên tắc I), và mã đề xuất không giải mã được nhận 404 trước kiểm vai trò là hạn chế đã biết.

---

## Phase 8: User Story 4 - Sweeper hết hạn và phát hiện slot đã bị giữ (Priority: P2) - đợt 3, bước 21, CT-05

**Goal**: lượt quét định kỳ chuyển `superseded` khi slot đã có chủ (D-34), rồi chuyển `expired` đề xuất quá hạn
và xét người kế tiếp; trễ tối đa một chu kỳ quét cộng thời gian chạy (BR-09, BR-10; FR-017; D-09, D-12, D-41,
D-42; R-07).

**Independent Test**: đưa `expires_at` về quá khứ hoặc đặt trực tiếp slot, gọi `sweepOnce()` và đọc
`appointment_offers`.

### Tests for User Story 4 - Sweeper (viết trước, phải đỏ)

- [X] T083 [P] [US4] CT-05 - Test đơn vị `tests/offerSweeper.unit.test.js` (repository giả lập, `t.mock.timers`): `startSweeper()` gọi `sweepOnce` mỗi `OFFER_SWEEP_INTERVAL_SECONDS` giây (mặc định 30), nên đề xuất quá hạn được xử lý trong một chu kỳ cộng thời gian chạy một lượt (AC-4.3, FR-017; D-12, D-41; phần chu kỳ mặc định 30 giây của cách đo SC-003 theo D-45, finding I3); lượt trước chưa xong thì lượt mới bị bỏ qua (R-07); một lượt ném lỗi -> `console.error`, lượt sau vẫn chạy (FR-017; D-42); `stopSweeper()` hủy hẹn giờ Bằng chứng (CT-05, 2026-12-10): `tests/offerSweeper.unit.test.js` 7 test: "AC-4.3 FR-017 D-41 D-50 startSweeper runs the first sweep at once, then one sweep every OFFER_SWEEP_INTERVAL_SECONDS (30 seconds by default)", "FR-017 D-41 startSweeper takes the interval from getOfferConfig()", "R-07 a tick that comes while the previous sweep is still running is skipped", "FR-017 D-42 a sweep that throws is logged with console.error and the next sweep still runs", "R-07 stopSweeper cancels the timer and waits for the sweep in progress", "R-07 D-24 D-49 sweepOnce runs the superseded step then the expired step as two short transactions, each with lock_timeout 2000 ms, and calls the Engine with offer_expired only after both have committed", "R-07 a failing step is rolled back, its client is released, the earlier step stays committed and the Engine is not called" (`pool.query`, `pool.connect` bị thay bằng hàm báo lỗi; kết nối giả ghi thứ tự câu lệnh). Đỏ với khung `src/engine/offerSweeper.js` (hàm rỗng): bốn test đầu so số lượt quét, mong 1, thực 0; test 5 `isStopped` là true; test 6 `SWEEP_LOCK_TIMEOUT_MS` là undefined thay cho 2000; test 7 lỗi bị từ chối là lỗi của khung thay cho lỗi giả lập ở bước expired. Xanh 7/7. AI đề xuất: trên Node 20.9 `t.mock.timers.enable` chỉ nhận mảng (dạng `{ apis }` có từ Node 20.11) nên helper thử dạng đối tượng rồi lùi về mảng; test 5 dọn hẹn giờ trong `finally`
- [X] T084 [P] [US4] CT-05 - Test AC-4.3 trong `tests/offerSweeper.test.js`: An `pending` cho S, đưa về quá hạn bằng `expireOffer` (dời cả `created_at` và `expires_at`), gọi `sweepOnce()` -> đề xuất `expired` có `closed_at`; Huy có `pending` mới cho S; mục An `active`; S trống lại sau đó không đề xuất cho An (BR-09, BR-03 e, FR-017; D-09, D-33). Đây là cách đo SC-003 theo D-45 (thời hạn rút ngắn, gọi trực tiếp một lượt quét; phần chu kỳ ở T083; finding I3) Bằng chứng (CT-05, 2026-12-10): "AC-4.3 BR-09 FR-017 D-09 D-33 a sweep turns An's overdue offer into expired, Huy gets a new 15-minute offer for S, An stays active and is not offered S again". Đỏ với khung (`sweepOnce()` trả `{ superseded: [], expired: [] }`): phép so kết quả lượt quét, mảng `expired` rỗng. Xanh
- [X] T085 [US4] CT-05 - Test AC-4.4 trong `tests/offerSweeper.test.js`: chỉ An và Huy là ứng viên cho S; An để hết hạn, Huy từ chối (lặp với cả hai hết hạn) -> không còn `pending` cho S, S `available` (BR-12, FR-013; D-11) Bằng chứng (CT-05, 2026-12-10): "AC-4.4 BR-12 FR-013 D-11 when An lets the offer expire and Huy declines, no pending offer is left for S and S stays available", "AC-4.4 BR-12 D-11 when An and Huy both let their offers expire, no pending offer is left for S and S stays available". Đỏ: số đề xuất của S mong 2, thực 1 (không có đề xuất cho Huy). Xanh 2/2
- [X] T086 [US4] CT-05 - Test AC-4.5 trong `tests/offerSweeper.test.js`: đề xuất của An cho S quá hạn khi S chỉ còn 25 phút (chèn bằng `insertOffer`), Huy hợp lệ -> `sweepOnce()` chuyển `expired`, không có đề xuất mới, S `available` (BR-16, FR-009) Bằng chứng (CT-05, 2026-12-10): "AC-4.5 BR-16 FR-009 an offer that expires when S starts in 25 minutes becomes expired and no new offer is made, even with Huy waiting" (đề xuất chèn bằng `insertOffer`). Đỏ: phép so kết quả lượt quét. Xanh
- [X] T087 [US4] CT-05 - Test AC-4.9 (vế lượt quét) trong `tests/offerSweeper.test.js`: An `pending` cho S, Linh đặt trực tiếp S; `sweepOnce()` -> đề xuất An `superseded` (`slot_taken`), kể cả khi đã quá hạn (không thành `expired`, bước `superseded` chạy trước bước `expired`); Huy không có đề xuất; mục An `active` (BR-10, FR-032; D-34; R-07) Bằng chứng (CT-05, 2026-12-10): "AC-4.9 BR-10 FR-032 D-34 a sweep turns An's offer into superseded (slot_taken) once Linh has booked S or staff has blocked S, Huy gets nothing and the Engine is not called", "AC-4.9 R-07 an overdue offer whose slot Linh has booked becomes superseded (slot_taken), not expired, because the superseded step runs first". Đỏ: phép so kết quả lượt quét (mảng `superseded` rỗng). Xanh 2/2. Test bổ sung sau kiểm tra đột biến (AI đề xuất): "AC-4.9 R-07 D-34 when Linh books S between the superseded step and the expired step, the overdue offer is not expired and the next sweep turns it into superseded (slot_taken)" (Linh đặt S trong lời gọi `expireOverdue` đã bọc, sau khi bước superseded đã commit); xanh ngay vì hành vi đã có, dùng để bắt đột biến M-S8 ở T092
- [X] T088 [US4] CT-05 - Test đồng thời AC-4.6 trong `tests/offerSweeper.test.js`: An chấp nhận đúng lúc hạn phản hồi kết thúc trong khi `sweepOnce()` chạy (lặp `CONCURRENCY_ROUNDS` vòng, `expires_at` cách lúc gửi đồng thời không quá `EXPIRY_EDGE_MS`) -> đề xuất có đúng một trạng thái cuối (`accepted` kèm lịch hẹn, hoặc `expired`); không vòng nào vừa có lịch hẹn cho An vừa có `pending` cho người kế tiếp; `assertInvariants()` (BR-06, BR-07, BR-09) Bằng chứng (CT-05, 2026-12-10): "AC-4.6 BR-06 BR-07 BR-09 An accepting right at the deadline while a sweep runs ends in exactly one final state and never in both an appointment for An and a pending offer for Huy", `CONCURRENCY_ROUNDS` vòng, hạn `LOCK_TEST_TIMEOUT_MS * 2`. Ép xen kẽ tất định (AI đề xuất): giữ yêu cầu chấp nhận ngay sau `findStateById`, đặt `expires_at = clock_timestamp() + EXPIRY_EDGE_MS`; vòng chẵn giữ thêm chấp nhận sau `findForUpdate` để lượt quét phải chờ khóa dòng đề xuất (phát hiện bằng `pg_stat_activity`) rồi mới thả, kết quả chấp nhận 200 và lượt quét không đổi dòng nào; vòng lẻ cho lượt quét chạy xong trước, chấp nhận nhận 409 `Đề xuất không còn hiệu lực` và Huy có `pending`. Đỏ ở vòng 1 (lượt quét thắng): phép so kết quả. Xanh
- [X] T089 [US4] CT-05 - Test đồng thời AC-4.7 trong `tests/offerSweeper.test.js`: hai `sweepOnce()` chạy chồng trên cùng đề xuất quá hạn -> chỉ chuyển `expired` một lần, S có tối đa một `pending` mới (BR-05, BR-09; `one_pending_offer_per_slot`) Bằng chứng (CT-05, 2026-12-10): "AC-4.7 BR-05 BR-09 two overlapping sweeps on the same overdue offer expire it once and S gets at most one new pending offer" (hàng rào hai bên ở `expireOverdue` để hai câu UPDATE gửi cùng lúc). Đỏ: "vòng 0: chỉ một lượt quét được đổi đề xuất". Xanh. Sửa ở checkpoint sau Phase 11 (finding F7, Human 2026-12-10): từ D-51 lượt quét thứ hai không chờ khóa mà bỏ qua S đang bị lượt thứ nhất khóa, nên hàng rào hai bên không còn bảo đảm hai lượt chồng nhau; cổng mới (`overlapTwoSweeps`) giữ giao dịch bước expired của lượt thứ nhất sau khi `expireOverdue` đã khóa S và đổi đề xuất, trước commit, tới khi lượt thứ hai đã xong hoặc đang chờ khóa theo `pg_stat_activity` (`waitUntilSettledOrBlocked`). Cổng đúng với cả hai thiết kế: xanh trên SQL cũ (lượt thứ hai chờ khóa dòng đề xuất) và trên SQL của D-51 (lượt thứ hai bỏ qua S). Đột biến bỏ `skip locked` cùng điều kiện `status = 'pending'` của câu đổi đề xuất ở bước expired làm test đỏ ("vòng 0: chỉ một lượt quét được đổi đề xuất"); khôi phục byte cho byte, sha256 khớp
- [X] T090 [US4] CT-05 - Test MA-03 (nguồn Edge Case "Khởi động lại ứng dụng khi đang có đề xuất `pending`" `spec.md:664-666`, INT-07, `RequirementTraceability.md:150`) trong `tests/offerSweeper.test.js`: một đề xuất còn hạn và một đề xuất đã quá hạn trên slot do test tạo; mô phỏng khởi động lại bằng `migrateAndSeed()` không reset -> cả hai còn nguyên; lượt quét đầu tiên sau đó (`sweepOnce()`) chuyển đề xuất quá hạn sang `expired` và xét người kế tiếp, đề xuất còn hạn giữ `pending`. Lượt quét đầu tiên chạy ngay khi `startSweeper()` được gọi (Human D-50; CX-05 đã giải quyết): kiểm thêm bằng `startSweeper()` rồi `await stopSweeper()` (không chờ một chu kỳ), dọn hẹn giờ trong `finally` và `after` Bằng chứng (CT-05, 2026-12-10): "MA-03 D-50 after a restart both pending offers survive, and the first sweep, run at once by startSweeper, expires only the overdue offer and offers its slot to the next candidate" (`migrateAndSeed()` không reset, rồi `startSweeper()` và `await stopSweeper()` trong `finally`, thêm `stopSweeper()` trong `after` đăng ký trước `useIntegrationHooks`). Đỏ: mong `expired`, thực `pending`. Xanh. Dẫn chiếu Edge Case (trước là `spec.md:590-591`) đã sửa thành `spec.md:633-635` ở checkpoint sau Phase 11 (finding F8, Human 2026-12-10), đồng bộ lại thành `spec.md:664-666` ở T131 (finding M3, 2026-12-10)
- [X] T091 [US4] CT-05 - Test FR-017 (D-42) trong `tests/offerSweeper.test.js`: sau một lượt quét thành công và một lượt lỗi (giả lập), `GET /health` trả đúng `{ ok: true, service: 'medbook' }` như HT-API-01 Bằng chứng (CT-05, 2026-12-10): "FR-017 D-42 after a successful sweep and a failed sweep GET /health still returns exactly { ok: true, service: 'medbook' }". Đỏ: lượt quét thành công không đổi đề xuất, mong `expired`, thực `pending`. Xanh

### Implementation for User Story 4 - Sweeper

- [X] T092 [US4] CT-05 - Thêm vào `src/repositories/offerRepository.js`: `supersedeTakenSlotOffers(client)` (đề xuất `pending` có slot không `available` -> `superseded`, `superseded_reason = 'slot_taken'`, `closed_at`, trả dòng đã đổi) và `expireOverdue(client)` (`status = 'pending' and expires_at <= now()` và slot còn `available` -> `expired`, `closed_at`, trả `slot_id` đã đổi) (BR-09, BR-10; D-34, D-35; Nguyên tắc V) Bằng chứng (CT-05, 2026-12-10): `src/repositories/offerRepository.js` (`supersedeTakenSlotOffers`, `expireOverdue`: `update ... from slots ... returning o.id, o.slot_id`). T084 đến T091 xanh. Đột biến (khôi phục byte cho byte, sha256 khớp): bỏ điều kiện `s.status = 'available'` của `expireOverdue` (M-S8) lúc đầu không bị bắt vì bước superseded chạy trước đã loại slot có chủ; thêm test bổ sung của T087 thì bị bắt. Sửa ở checkpoint sau Phase 11 (Human D-51, finding F1): `lockSweepSlots` khóa trước các slot liên quan bằng `select ... for update skip locked` theo thứ tự mã slot (điều kiện trạng thái slot xét dưới khóa), rồi `supersedeTakenSlotOffers` và `expireOverdue` chỉ đổi đề xuất `pending` của các slot đã khóa (`where slot_id = any($1::int[]) and status = 'pending'`, bước expired thêm `expires_at <= now()`); bằng chứng ở ghi chú checkpoint sau Phase 11
- [X] T093 [US4] CT-05 - Tạo `src/engine/offerSweeper.js` (CMP-02; R-07): `sweepOnce()` gồm hai giao dịch ngắn riêng (`begin`, `set local lock_timeout`, một câu lệnh, `commit`) theo thứ tự `supersedeTakenSlotOffers` rồi `expireOverdue`; chỉ sau khi cả hai commit mới gọi `offerEngine.handleSlotFreedAfterCommit({ slotId, reason: 'offer_expired' })` cho từng slot vừa hết hạn; `startSweeper()` dùng chu kỳ của `getOfferConfig()`, cờ đang chạy, bắt lỗi từng lượt và ghi `console.error` (D-42); `stopSweeper()`. `lock_timeout` là hằng số có tên `SWEEP_LOCK_TIMEOUT_MS = 2000`, 2 giây cho mỗi giao dịch (Human D-49; CX-01 đã giải quyết); `startSweeper()` chạy lượt đầu tiên ngay khi được gọi rồi lặp mỗi chu kỳ (Human D-50; CX-05 đã giải quyết) (BR-09; D-09, D-12, D-24, D-34, D-41, D-49, D-50) Bằng chứng (CT-05, 2026-12-10): `src/engine/offerSweeper.js` (`SWEEP_LOCK_TIMEOUT_MS = 2000`, `runShortTransaction`, `sweepOnce`, `runGuardedSweep`, `startSweeper`, `stopSweeper`). Test bổ sung (AI đề xuất): "R-07 D-24 the Engine is called with offer_expired only after both sweep transactions have committed and released their clients" (trong hàm giả của Engine, `pool.totalCount - pool.idleCount` bằng 0 và kết nối khác thấy `expired`), "D-49 R-07 a sweep blocked by a transaction holding the offer row gives up after SWEEP_LOCK_TIMEOUT_MS with lock_timeout, the offer stays pending, and the next sweep expires it" (mã lỗi 55P03, thời gian chờ không dưới 2000 ms trừ sai số 100 ms, xong trong 2000 ms cộng 1500 ms). Đỏ với khung: lần lượt phép so kết quả và mã lỗi undefined thay cho `55P03`; xanh. Đột biến (khôi phục byte cho byte, sha256 khớp): bỏ bước slot_taken (M-S1) đỏ 7 test đơn vị và 3 test tích hợp; đảo thứ tự hai bước (M-S2) đỏ test đơn vị 4, 6, 7; gọi Engine bên trong giao dịch expired trước commit (M-S3) đỏ test đơn vị 6 và 9 test tích hợp; bỏ `lock_timeout` (M-S4) đỏ test đơn vị 4, 6, 7 và test D-49; bỏ cờ đang chạy (M-S5) đỏ test đơn vị 3, 4; lượt đầu chờ một chu kỳ (M-S6) đỏ test đơn vị 1 đến 5, MA-03, T091 và test D-50 của T094. AI đề xuất: `set_config('lock_timeout', $1, true)` thay cho `set local lock_timeout` để truyền giá trị bằng tham số; `rollbackQuietly` như L1 của Engine; `sweepOnce()` trả `{ superseded, expired }`; `stopSweeper()` trả promise và chờ lượt đang chạy để người gọi đóng pool an toàn; hằng số đo thời gian của test (`LOCK_TIMEOUT_TOLERANCE_MS = 100`, `LOCK_TIMEOUT_GRACE_MS = 1500`, `FIRST_SWEEP_DEADLINE_MS = 10000`, `POLL_INTERVAL_MS = 10`, `OVERDUE_WAIT_MS = 5000`) (năm mục trên Human duyệt ở checkpoint sau Phase 11, 2026-12-10); helper `createSignal`, `waitUntilSettledOrBlocked` được xuất từ `tests/helpers/offerFixtures.js`. Checkpoint sau Phase 11 (Human D-51): mỗi giao dịch ngắn gọi đúng một hàm repository gồm câu khóa slot `for update skip locked` và câu đổi đề xuất (T092); `lock_timeout` nay chỉ còn chặn lần chờ khóa dòng đề xuất (F2); chú thích đầu file và của `runShortTransaction` cập nhật theo; test F3 giữ `set_config(..., true)` cục bộ trong giao dịch
- [X] T094 [US4] CT-05 - Gọi `startSweeper()` trong `start()` của `server.js` sau `app.listen` (R-07); lượt quét đầu tiên chạy ngay, sau migrate và seed (Human D-50); test `require('../server')` không khởi động sweeper; `GET /health` không đổi (D-42) Bằng chứng (CT-05, 2026-12-10): `server.js` (`require` sweeper, `offerSweeper.startSweeper()` sau `app.listen` trong `start()`). "R-07 D-42 requiring server.js, as the test helpers do, does not start the sweeper: the process exits on its own" xanh ngay từ đầu (bảo vệ hồi quy); "D-50 R-07 server.js start() runs the first sweep right after migrate and seed, without waiting one interval" (tiến trình con, `OFFER_SWEEP_INTERVAL_SECONDS=60`, hạn 10 giây) đỏ trước khi sửa `server.js`: mong `expired`, thực `pending`; xanh. `tests/offerConfig.startup.test.js` 5/5, tự thoát. Đột biến khởi động sweeper ngay khi nạp `server.js` (M-S7) làm test "requiring server.js", MA-03, test D-50 đỏ và `tests/offerConfig.startup.test.js` treo quá 300 giây (tiến trình bị hủy)

**Checkpoint**: T083 đến T091 xanh; US-04 đủ cả từ chối và hết hạn.

---

## Phase 9: API-04 Danh sách đề xuất của bệnh nhân (US-02, US-04) - đợt 3, bước 21, CT-06

**Goal**: bệnh nhân xem mọi đề xuất của chính mình, mới nhất trước, có `remainingSeconds`, `supersededReason`
(BR-11, BR-14; FR-014, FR-021; D-07, D-14, D-35).

**Independent Test**: tạo đề xuất ở nhiều trạng thái cho An và Linh, gọi `GET /api/my-offers` với từng vai.

### Tests (viết trước, phải đỏ)

- [X] T095 [US2] CT-06 - Test AC-2.1 (vế bệnh nhân thấy đề xuất) trong `tests/myOffers.test.js`: sau khi Linh hủy lịch ở S, `GET /api/my-offers` của An trả đề xuất có `doctorName`, `specialization`, `room`, `date`, `startTime`, `endTime`, `status = 'pending'`, `createdAt`, `expiresAt` dạng ISO 8601 UTC, `remainingSeconds` lớn hơn 0 và không quá 900, `supersededReason = null`, `appointmentId = null` (BR-11, FR-014; D-07; SC-002) Bằng chứng (CT-06, 2026-12-10): `tests/myOffers.test.js` "AC-2.1 BR-11 FR-014 D-07 after Linh cancels her appointment for S, An's GET /api/my-offers shows the pending offer with every offer field, ISO 8601 UTC times and 0 < remainingSeconds <= 900" (Linh tự hủy qua API, đối tượng Đề xuất so đủ trường, `expiresAt - createdAt` bằng 900 giây). Đỏ với khung T099 (`listByPatient` trả `[]`, chưa có route): 404 `{"error":"Không tìm thấy API"}` thay cho 200. Xanh
- [X] T096 [US2] CT-06 - Test AC-2.13 trong `tests/myOffers.test.js`: An và Linh đều có đề xuất -> An chỉ thấy đề xuất của mình, sắp `createdAt` giảm dần rồi `id` giảm dần; không có trường mức ưu tiên, vị trí hàng chờ, mục chờ hay bệnh nhân khác; nhân viên gọi -> 403 `Không đủ quyền`; thiếu header -> 401 (BR-11, BR-14, FR-021; D-14, D-22). FR-025 cho API-04 (finding G2): giả lập `offerRepository.listByPatient` ném lỗi không lường trước -> 500 `Lỗi máy chủ`, thân lỗi chỉ có `error` Bằng chứng (CT-06, 2026-12-10): "AC-2.13 BR-11 BR-14 FR-021 D-14 D-22 An only sees her own offers, newest createdAt first then higher id first, with no waiting-list, priority or other-patient field" (ba đề xuất của An chèn bằng `insertOffer`, hai đề xuất có cùng `created_at` đặt bằng một câu SQL để kiểm thứ tự `id` giảm dần), "AC-2.13 D-22 HT-BR-02 staff get 403 Không đủ quyền and a request without X-Demo-User-Id gets 401", "FR-025 R-09 an unexpected failure while listing the offers gets 500 Lỗi máy chủ with only the error field"; bổ sung theo hợp đồng API-04 "AC-2.13 API-04 a patient with no offers gets 200 with an empty list" (AI đề xuất tách test riêng). Đỏ: 404 `{"error":"Không tìm thấy API"}` thay cho 200, 403, 500 tương ứng. Xanh 4/4
- [X] T097 [US4] CT-06 - Test AC-4.10 (vế danh sách) trong `tests/myOffers.test.js`: đề xuất `superseded` vì S bị đặt trực tiếp vẫn có trong danh sách với `supersededReason = 'slot_taken'`, `remainingSeconds = 0`; đề xuất `expired`, `declined` có `remainingSeconds = 0`, `supersededReason = null` (FR-014, FR-032; D-34, D-35); đề xuất `pending` đã quá `expiresAt` mà lượt quét chưa chạy (`expireOffer`, không gọi `sweepOnce()`) vẫn có `status = 'pending'` và `remainingSeconds = 0`, là căn cứ để giao diện hiện "Đề xuất đã hết hạn" (FR-018; finding G1) Bằng chứng (CT-06, 2026-12-10): "AC-4.10 FR-014 FR-032 D-34 D-35 superseded (slot_taken), declined and expired offers stay in An's list with remainingSeconds 0, and only superseded has a supersededReason" (ba trạng thái tạo bằng luồng thật: Nhi đặt trực tiếp rồi `sweepOnce()`, An từ chối qua API-06, `expireOffer` rồi `sweepOnce()`), "AC-4.10 FR-018 a pending offer past expiresAt that no sweep has handled yet is still listed as pending with remainingSeconds 0". Đỏ: 404 `{"error":"Không tìm thấy API"}` thay cho 200. Xanh 2/2
- [X] T098 [US2] CT-06, CT-03 - Test MA-05 (nguồn Edge Case "Nhân viên đổi giờ slot khi đang có đề xuất `pending`" `spec.md:660-663`, R-26, RSK-27, `RequirementTraceability.md:152`) trong `tests/myOffers.test.js`: An `pending` cho S; nhân viên chỉ đổi giờ S qua `PUT /api/slots/:id` -> không có đề xuất mới; đề xuất của An giữ `id`, `status`, `expiresAt`; `GET /api/my-offers` hiện giờ mới của S; đổi sang giờ còn dưới 30 phút cũng không kiểm lại lead time (hạn chế đã biết; BR-13) Bằng chứng (CT-06, 2026-12-10): "MA-05 BR-13 R-26 staff only change the time of S while An holds a pending offer: no new offer, An's offer keeps id, status and expiresAt, and API-04 shows the new time of S" (Engine không được gọi khi chỉ đổi giờ), "MA-05 BR-13 R-26 moving S to start in less than 30 minutes is not checked against the lead time again: the change succeeds and An's offer stays pending (known limitation)" (bỏ qua I-W7 kèm lý do R-26). Đỏ: 404 `{"error":"Không tìm thấy API"}` thay cho 200. Xanh 2/2. AI đề xuất: slot ban đầu bắt đầu sau 40 phút, giờ mới sau 10 đến 20 phút; `PUT /api/slots/:id` không đổi ngày nên test thứ hai tự bỏ qua (`t.skip` kèm lý do) khi giờ mới rơi sang ngày khác, tức khoảng 23:20 đến 23:50 giờ Asia/Ho_Chi_Minh (Human duyệt ở checkpoint sau Phase 11, 2026-12-10). Dẫn chiếu Edge Case (trước là `spec.md:586-589`) đã sửa thành `spec.md:629-632` ở checkpoint sau Phase 11 (finding F8, Human 2026-12-10), đồng bộ lại thành `spec.md:660-663` ở T131 (finding M3, 2026-12-10)

### Implementation

- [X] T099 [US2] CT-06 - Thêm `listByPatient(patientId)` dùng `offerSelect`, sắp `created_at desc, id desc`, vào `src/repositories/offerRepository.js` (BR-11; D-14) Bằng chứng (CT-06, 2026-12-10): `src/repositories/offerRepository.js` (`listByPatient`, dùng `offerSelect` với `where o.patient_id = $1`). T095 đến T098 xanh 9/9. Đột biến (khôi phục byte cho byte, sha256 khớp): bỏ lọc theo bệnh nhân (`or true`) làm T096 đỏ; `id` tăng dần khi trùng `createdAt` và chỉ sắp theo `id` làm T096 đỏ; `remainingSeconds` khác 0 khi đề xuất pending đã quá hạn làm test FR-018 của T097 đỏ; `remainingSeconds` khác 0 khi không pending làm test đầu của T097 đỏ
- [X] T100 [US2] CT-06 - Thêm `listMyOffers({ patientId })` vào `src/services/offerService.js` và `GET /api/my-offers` vào `src/routes/offers.routes.js` (`requireRole('patient')`, `patientId` từ `req.user`) (API-04; BR-14) Bằng chứng (CT-06, 2026-12-10): `src/services/offerService.js` (`listMyOffers`), `src/routes/offers.routes.js` (`GET /my-offers`, `demoAuth`, `requireRole('patient')`, `patientId` lấy từ `req.user`). Đột biến cho nhân viên gọi được API-04 làm test 403 của T096 đỏ. `tests/api.test.js` không đổi

**Checkpoint**: T095 đến T098 xanh.

---

## Phase 10: User Story 5 - Nhân viên theo dõi danh sách chờ và đề xuất (Priority: P3) - đợt 3, bước 21, CT-08

**Goal**: API-02 trả `pendingOffer` thật thay cho `null` của CT-01 (D3-03); không trả lịch sử đề xuất (BR-14;
FR-022; D-13, D-36).

**Independent Test**: tạo vài mục chờ và một đề xuất `pending`, nhân viên xem danh sách chờ và danh sách lịch hẹn.

### Tests for User Story 5 (viết trước, phải đỏ)

- [X] T101 [US5] CT-08 - Test AC-5.1 trong `tests/waitlistMonitor.test.js`: mục An có `pending` -> API-02 trả `pendingOffer` với `id`, `slotId`, `doctorName`, `date`, `startTime`, `endTime`, `expiresAt`, `remainingSeconds`; mục không có `pending` -> `pendingOffer = null`; mỗi mục có `patientName`, `patientPhone`, chuyên khoa, bác sĩ chỉ định, `priority`, `createdAt`, `status` (BR-14, FR-022; D-36; SC-008) Bằng chứng (CT-08, 2026-12-10): `tests/waitlistMonitor.test.js` "AC-5.1 BR-14 FR-022 D-36 the entry holding a pending offer shows pendingOffer with id, slotId, doctorName, date, startTime, endTime, expiresAt and remainingSeconds; other entries show pendingOffer null" (tập trường của mục chờ và của `pendingOffer` so đúng, `expiresAt` bằng `toISOString()` của dòng đề xuất, thứ tự D3-22 giữ nguyên); bổ sung "AC-5.1 D3-22 the filtered list by specialization also carries the pending offer" (AI đề xuất). Đỏ: "pendingOffer phải có giá trị" (`null` của CT-01). Xanh 2/2
- [X] T102 [US5] CT-08 - Test AC-5.2 trong `tests/waitlistMonitor.test.js`: An chấp nhận -> `GET /api/appointments?date=<ngày của S>` của nhân viên có lịch An `booked`; `POST /api/appointments/:id/confirm` và hủy chạy như luồng hiện có; mục An không còn trong danh sách `active`, có trong `?status=fulfilled` (BR-07; HT-BR-10, HT-BR-11; UC-01) Bằng chứng (CT-08, 2026-12-10): "AC-5.2 BR-07 HT-BR-10 HT-BR-11 after An accepts, staff see her booked appointment for the date of S, confirm and cancel work as before, An's entry moves to fulfilled and Huy then holds the offer for S" (sau khi nhân viên hủy lịch của An, Engine đề xuất S cho Huy và API-02 hiện `pendingOffer` của Huy). Đỏ: "pendingOffer phải có giá trị" ở bước cuối (các bước lịch hẹn, xác nhận, hủy và danh sách `fulfilled` đã đúng như luồng hiện có). Xanh
- [X] T103 [US5] CT-08 - Test AC-5.3 trong `tests/waitlistMonitor.test.js`: An từ chối (lặp với để hết hạn) -> API-02 chỉ hiện đề xuất `pending` hiện tại của mỗi mục (`pendingOffer` của Huy có giá trị, của An là `null`), không có trường lịch sử đề xuất (BR-14, FR-022; D-13) Bằng chứng (CT-08, 2026-12-10): "AC-5.3 BR-14 FR-022 D-13 after An declines, only Huy's entry shows the current pending offer for S, An's shows null and no entry carries an offer history field", "AC-5.3 BR-09 D-13 after An lets the offer expire and a sweep runs, only Huy's entry shows the current pending offer for S and An's shows null". Đỏ: "pendingOffer phải có giá trị". Xanh 2/2

### Implementation for User Story 5

- [X] T104 [US5] CT-08 - Thay `null as "pendingOffer"` trong `entrySelect` của `src/repositories/waitingListRepository.js` bằng `left join lateral` tới đề xuất `pending` của mục (nối `slots`, `doctors`) dựng đối tượng bằng `json_build_object`, `remainingSeconds` tính tại máy chủ; giữ thứ tự D3-22 và tập trường của API-02 (gỡ ranh giới D3-03); chạy lại `tests/waitlist.test.js`, `tests/waitlist.qa.test.js` (TS-01, TS-02) Bằng chứng (CT-08, 2026-12-10): `src/repositories/waitingListRepository.js` (`PENDING_OFFER_JOIN`: `left join lateral` tới đề xuất pending của mục, nối `slots`, `doctors`, `json_build_object`; `expiresAt` dạng `to_char(... at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')` khớp định dạng ISO của đối tượng Đề xuất). AI đề xuất, Human duyệt ở checkpoint sau Phase 11 (2026-12-10): tách biểu thức `remainingSeconds` ra `src/repositories/offerRemainingSeconds.js` dùng chung với `offerSelect` (như `slotOverlap.js` của F6), vì `waitingListRepository` không `require` được `offerRepository` (vòng phụ thuộc); SQL của `offerSelect` giữ nguyên nội dung. T101 đến T103 xanh 5/5; `tests/waitlist.test.js` 18/18, `tests/waitlist.qa.test.js` 13/13, `tests/waitlist.unit.test.js` 18/18, `tests/offerAccept.test.js` 29/29, `tests/offerDecline.test.js` 19/19. Đột biến (khôi phục byte cho byte, sha256 khớp): trả cả đề xuất không pending làm T102, T103 đỏ; `expiresAt` thiếu phần nghìn giây, `doctorName` lấy bác sĩ chỉ định của mục, `pendingOffer` luôn `null` làm cả 5 test đỏ; hai đột biến `remainingSeconds` ở file mới làm T097 đỏ

**Checkpoint**: T101 đến T103 xanh; test CT-01 vẫn xanh.

---

## Phase 11: User Story 6 - Nhân viên gỡ bệnh nhân khỏi danh sách chờ (Priority: P4) - đợt 3, bước 21, CT-07

**Goal**: nhân viên gỡ mục chờ `active`; nếu mục đang giữ đề xuất `pending` thì đề xuất thành `superseded`
(`entry_removed`) trong cùng giao dịch và Engine xét người kế tiếp sau commit (BR-02, BR-10; FR-023, FR-029;
D-29, D-35). Trong phạm vi hiện thực theo D-43.

**Independent Test**: tạo mục chờ `active` (có và không có đề xuất `pending`), nhân viên gỡ, rồi làm trống một slot
phù hợp; kiểm bệnh nhân không còn được xét.

### Tests for User Story 6 (viết trước, phải đỏ)

- [X] T105 [US6] CT-07 - Test AC-6.1 trong `tests/waitlistRemove.test.js`: mục An `active` không có `pending` -> `POST /api/waiting-list/:id/remove` trả 200 với `status = 'removed'`, `pendingOffer = null`; slot Tim mạch trống sau đó không đề xuất cho An; nhân viên thêm lại An vào Tim mạch -> 201 với `createdAt` lớn hơn `createdAt` của mục đã gỡ, tức thời điểm vào được tính lại (BR-02, BR-03 a, FR-023, FR-030; finding G3) Bằng chứng (CT-07, 2026-12-10): `tests/waitlistRemove.test.js` "AC-6.1 BR-02 BR-03 a FR-023 FR-030 removing An's active entry without a pending offer returns 200 removed with pendingOffer null and no Engine call; a freed Tim mạch slot is not offered to An and adding her back gives a later createdAt". Đỏ với khung T115, T116 (hàm rỗng, chưa có route): 404 `{"error":"Không tìm thấy API"}` thay cho 200. Xanh
- [X] T106 [US6] CT-07 - Test đồng thời AC-6.1 trong `tests/waitlistRemove.test.js`: sau khi gỡ, hai yêu cầu thêm lại An vào Tim mạch cùng lúc -> đúng một 201, một 409 `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` (BR-02; `one_active_entry_per_patient_specialty`) Bằng chứng (CT-07, 2026-12-10): "AC-6.1 BR-02 after removal two concurrent requests adding An back to Tim mạch give exactly one 201 and one 409 Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này" (hàng rào hai bên ở `waitingListRepository.create` để hai câu INSERT gửi cùng lúc, AI đề xuất). Đỏ: bước gỡ nhận 404 `{"error":"Không tìm thấy API"}`. Xanh
- [X] T107 [US6] CT-07 - Test AC-6.2 trong `tests/waitlistRemove.test.js`: gỡ mục `fulfilled` hoặc `removed` -> 409 `Chỉ gỡ được mục chờ đang hoạt động`, dữ liệu không đổi (BR-02, FR-020) Bằng chứng (CT-07, 2026-12-10): "AC-6.2 BR-02 FR-020 removing a fulfilled or an already removed entry gets 409 Chỉ gỡ được mục chờ đang hoạt động and nothing changes" (mục `fulfilled` tạo bằng chấp nhận thật, mục `removed` tạo bằng API-03; AI đề xuất thay `closeEntry` để giữ I-W5, Human duyệt ở checkpoint sau Phase 11, 2026-12-10). Đỏ: bước gỡ chuẩn bị nhận 404 thay cho 200. Xanh
- [X] T108 [US6] CT-07 - Test AC-6.3 trong `tests/waitlistRemove.test.js`: mục An giữ `pending` cho S, Huy kế tiếp -> gỡ: mục `removed` và đề xuất An `superseded` (`entry_removed`) cùng giao dịch; sau đó Huy có `pending` cho S; An chấp nhận đề xuất cũ -> 409 `Đề xuất không còn hiệu lực` (BR-02, BR-10, FR-029; D-29) Bằng chứng (CT-07, 2026-12-10): "AC-6.3 BR-02 BR-10 FR-029 D-29 removing An's entry while she holds a pending offer for S marks the entry removed and the offer superseded (entry_removed) in one transaction, Huy then gets a pending offer for S and An accepting the old offer gets 409" (cùng giao dịch kiểm bằng `o.closed_at = e.closed_at` trong SQL, độ chính xác micro giây). Đỏ: 404 `{"error":"Không tìm thấy API"}` thay cho 200. Xanh
- [X] T109 [US6] CT-07 - Test AC-1.7 vế gỡ (US-01; D3-04) trong `tests/waitlistRemove.test.js`: bệnh nhân An gọi `POST /api/waiting-list/:id/remove` -> 403 `Không đủ quyền`, mục chờ không đổi (BR-14, FR-004) Bằng chứng (CT-07, 2026-12-10): "AC-1.7 BR-14 FR-004 D3-04 a patient calling remove gets 403 Không đủ quyền and the entry does not change"; bổ sung thứ tự kiểm tra "MA-04 API-03 checks the account first, then the role, then the id, then existence, then the entry state" (401, 403, 404, 404, 409). Đỏ: 404 thay cho 403; test thứ tự đỏ ở bước chuẩn bị (404 thay cho 200). Lần chạy đầu sau T118 test thứ tự đỏ do lỗi test: tham số mặc định thay `undefined` bằng nhân viên nên vế không có tài khoản gửi header của nhân viên; sửa bằng hằng `ANONYMOUS = null`. Xanh 2/2
- [X] T110 [US6] CT-07 - Test MA-04 vế API-03 (nguồn `contracts/waiting-list.md` API-03, `contracts/README.md:64`, `RequirementTraceability.md:151`) trong `tests/waitlistRemove.test.js`: mã không tồn tại, `12abc`, ngoài khoảng integer -> 404 `Không tìm thấy mục chờ`. FR-025 cho API-03 (finding G2): giả lập một hàm repository mà `removeEntry` gọi ném lỗi không lường trước -> 500 `Lỗi máy chủ`, thân lỗi chỉ có `error`, mục chờ vẫn `active`; nhánh 500 khi lần chạy lại vẫn lệch (finding U1) kiểm ở T113 Bằng chứng (CT-07, 2026-12-10): "MA-04 D-44 an unknown, partly numeric, non-numeric, non-positive, out-of-range or undecodable entry id gets 404 Không tìm thấy mục chờ and nothing changes" (`999999`, `12abc`, `abc`, `0`, `2147483648`, `%E0`), "FR-025 R-09 an unexpected failure inside the removal transaction gets 500 Lỗi máy chủ with only the error field, the entry stays active, the offer stays pending and the Engine is not called" (`markRemoved` ném lỗi sau khi đề xuất đã đổi trong giao dịch, rollback giữ đề xuất `pending`). Đỏ: 404 `{"error":"Không tìm thấy API"}` thay cho 404, 500. Xanh 2/2
- [X] T111 [US6] CT-07 - Test MA-08 (nguồn D-35, AC-4.10, `contracts/offers.md` đối tượng Đề xuất, `RequirementTraceability.md:155`) trong `tests/waitlistRemove.test.js`: sau khi gỡ mục An đang giữ `pending`, `GET /api/my-offers` của An trả đề xuất `superseded` với `supersededReason = 'entry_removed'` (thông báo "Đề xuất không còn hiệu lực", khác `slot_taken`), `remainingSeconds = 0`; chấp nhận hoặc từ chối -> 409 `Đề xuất không còn hiệu lực` Bằng chứng (CT-07, 2026-12-10): "MA-08 D-35 AC-4.10 after removal An's GET /api/my-offers shows the offer as superseded (entry_removed) with remainingSeconds 0, and accepting or declining it gets 409 Đề xuất không còn hiệu lực". Đỏ: bước gỡ nhận 404 thay cho 200. Xanh
- [X] T112 [US6] CT-07 - Test đồng thời MA-07 (nguồn `InteractionFlow.md` EF-14, RSK-12, IS-12, `contracts/offers.md` mục Đồng thời, `RequirementTraceability.md:154`) trong `tests/waitlistRemove.test.js`: An chấp nhận và nhân viên gỡ mục An cùng lúc, lặp `CONCURRENCY_ROUNDS` vòng -> đúng một bên thành công: chấp nhận 200 và gỡ 409 `Chỉ gỡ được mục chờ đang hoạt động`, hoặc gỡ 200 và chấp nhận 409 `Đề xuất không còn hiệu lực`; không có 500, không bế tắc 40P01; không có lịch hẹn cho mục `removed`; `assertInvariants()` (I-W4, I-W6) Bằng chứng (CT-07, 2026-12-10): "MA-07 EF-14 RSK-12 IS-12 An accepting while staff remove her entry ends with exactly one success, never a 500 or a deadlock, and never an appointment for a removed entry", `CONCURRENCY_ROUNDS` vòng, ép xen kẽ bằng `raceForSlotLock` (vòng chẵn chấp nhận khóa slot trước: chấp nhận 200, gỡ 409 `Chỉ gỡ được mục chờ đang hoạt động`; vòng lẻ gỡ khóa trước: gỡ 200, chấp nhận 409 `Đề xuất không còn hiệu lực`), `assertInvariants()` mỗi vòng. Đỏ ở vòng 0: chấp nhận nhận 500 vì yêu cầu gỡ (404) không tới bước khóa slot nên hàng rào hai bên hết hạn. Xanh
- [X] T113 [US6] CT-07 - Test đồng thời I-W6 (nguồn IS-12, `InteractionFlow.md` EF-15, R-13) trong `tests/waitlistRemove.test.js`: gỡ mục An cùng lúc Engine xét S mà An đứng đầu, lặp `CONCURRENCY_ROUNDS` vòng -> không bao giờ còn `pending` thuộc mục `removed`; khi Engine tạo đề xuất trước, thủ tục gỡ chạy lại một lần và đề xuất thành `superseded` (`entry_removed`) (AC-6.3; D-29); thêm kịch bản của finding U1: đề xuất đọc lần đầu đã kết thúc và Engine tạo đề xuất mới cho mục ở slot khác trước khi khóa -> chạy lại một lần, đề xuất mới thành `superseded` (`entry_removed`); giả lập lần chạy lại vẫn lệch -> 500 `Lỗi máy chủ`, mục vẫn `active`, không có thay đổi dở dang. Bằng chứng (CT-07, 2026-12-10): "I-W6 IS-12 EF-15 R-13 removing An's entry while the Engine evaluates S with An first never leaves a pending offer on a removed entry; when the Engine commits first the removal runs once more and supersedes the offer (entry_removed)" (`CONCURRENCY_ROUNDS` vòng; vòng chẵn giữ thủ tục gỡ sau lượt đọc chưa khóa đầu tiên cho tới khi Engine commit đề xuất cho An, rồi kiểm đúng bốn lượt đọc pending; vòng lẻ giữ thủ tục gỡ sau khi khóa bệnh nhân, Engine chờ khóa đó (phát hiện bằng `pg_stat_activity`) rồi đề xuất cho Huy), "I-W6 R-13 U1 when the offer read first has ended and the Engine has made a new offer for the entry on another slot before the locks, removal runs once more and the new offer becomes superseded (entry_removed)" (An từ chối S1, Engine đề xuất S2 cho An giữa lượt đọc đầu và lúc khóa), "I-W6 R-13 U1 FR-025 when the pending offer still differs after the one retry, removal gets 500 Lỗi máy chủ, the error is logged and nothing changes" (lượt đọc chưa khóa giả lập luôn trả `null`). Đỏ: 404 `{"error":"Không tìm thấy API"}` thay cho 200, 500. Xanh 3/3
- [X] T114 [US6] CT-07 - Test FR-024 cho điểm gọi Engine sau gỡ (D-32) trong `tests/waitlistRemove.test.js`: giả lập lỗi Engine -> gỡ vẫn 200, `console.error` có `slotId` và lý do `entry_removed` Bằng chứng (CT-07, 2026-12-10): "FR-024 D-32 an Engine failure after the removal commit keeps the 200 removed response and logs slotId and reason entry_removed"; bổ sung (AI đề xuất, như CT-04): "FR-029 R-03 D-32 the Engine is called once with entry_removed only after the removal transaction has committed and released its client" (`pool.totalCount - pool.idleCount` bằng 0 trong hàm giả của Engine), "FR-024 R-03 D-32 when reading the removal response fails after commit the Engine still runs once with entry_removed, the response is 500 Lỗi máy chủ and the removal is kept". Đỏ: 404 `{"error":"Không tìm thấy API"}` thay cho 200, 500. Xanh 3/3

### Implementation for User Story 6

- [X] T115 [P] [US6] CT-07 - Thêm `findPendingByEntry(client, entryId, { forUpdate })` vào `src/repositories/offerRepository.js` Bằng chứng (CT-07, 2026-12-10): `src/repositories/offerRepository.js` (`findPendingByEntry`, `for update` khi `forUpdate`). T113 xanh
- [X] T116 [P] [US6] CT-07 - Thêm `findStatusById(client, entryId)` và `markRemoved(client, entryId)` (`active` -> `removed`, `closed_at`, trả số dòng) vào `src/repositories/waitingListRepository.js` (Nguyên tắc V) Bằng chứng (CT-07, 2026-12-10): `src/repositories/waitingListRepository.js` (`findStatusById` trả `id`, `patientId`, `status`; `markRemoved` có điều kiện `status = 'active'`, ghi `closed_at`, trả số dòng). T105, T107 xanh
- [X] T117 [US6] CT-07 - Thêm `removeEntry({ user, entryId })` vào `src/services/waitingListService.js` theo F-W6 và R-13: kiểm staff (403), `toPositiveInt` (không hợp lệ -> 404 `Không tìm thấy mục chờ`); đọc `pending` của mục; `begin`; khóa slot của đề xuất (nếu có), khóa bệnh nhân, đọc lại đề xuất `for update`, còn `pending` thì `markSuperseded('entry_removed')`; sau khi khóa bệnh nhân luôn đọc lại `pending` của mục: thuộc slot chưa khóa -> rollback, chạy lại thủ tục một lần; lần chạy lại vẫn lệch -> rollback, log error, 500 `Lỗi máy chủ` (FR-025; `/speckit-analyze` U1); `markRemoved` (0 dòng: không tồn tại -> 404, khác `active` -> 409 `Chỉ gỡ được mục chờ đang hoạt động`); commit; có đề xuất bị thay thế thì `offerEngine.handleSlotFreedAfterCommit({ slotId, reason: 'entry_removed' })`; trả mục chờ chi tiết với `pendingOffer = null` (FR-023, FR-029; D-29, D-35). Không thêm chức năng sửa mục chờ (D-30) Bằng chứng (CT-07, 2026-12-10): `src/services/waitingListService.js` (`removeEntry`, `removeWithRetry`, `removeLocked`, `throwNotRemovable`, `toEntryId`). Thứ tự: vai trò (403) -> mã (404) -> lấy kết nối -> `findStatusById` (404) -> đọc pending chưa khóa -> `begin` -> khóa slot của đề xuất (nếu có) -> khóa bệnh nhân -> đọc pending `for update`: thuộc slot chưa khóa thì `rollback` và chạy lại một lần, lần chạy lại vẫn lệch thì ném lỗi, route trả 500 và bộ xử lý lỗi chung ghi `console.error` -> `markSuperseded('entry_removed')` (phải đổi 1 dòng) -> `markRemoved` (0 dòng: 404 hoặc 409) -> `commit` -> `release` -> đọc phản hồi -> có đề xuất bị thay thế thì `offerEngine.handleSlotFreedAfterCommit({ slotId, reason: offerEngine.TRIGGER_REASON.ENTRY_REMOVED })` trong `finally`. AI đề xuất, Human duyệt ở checkpoint sau Phase 11 (2026-12-10): đọc `findStatusById` trước giao dịch để biết `patientId` cần khóa (mã không tồn tại trả 404 ngay); lệch được báo bằng lỗi có `code = 'STALE_PENDING_OFFER'` để `inTransaction` rollback; `inTransaction` viết lại trong service này vì service không gọi service khác (Nguyên tắc III). Đột biến (khôi phục byte cho byte, sha256 khớp): bỏ lượt đọc lại sau khi khóa bệnh nhân làm T112, T113 đỏ (4 test); không chạy lại làm 3 test T113 đỏ; gọi Engine khi gỡ mục không có đề xuất làm T105 đỏ; gọi Engine trước `release` làm test FR-029 R-03 đỏ; không khóa slot của đề xuất làm T112 đỏ; không coi đề xuất ở slot chưa khóa là lệch làm 3 test T113 đỏ; không đổi đề xuất sang `superseded` làm 8 test đỏ. Không bị bắt (đột biến tương đương): bỏ nhánh 404 sau khi `markRemoved` đổi 0 dòng (mục chờ không bao giờ bị xóa và đã kiểm tồn tại trước giao dịch) và đổi mã sai thành mã 0 trước khi kiểm tồn tại (cùng thông báo 404)
- [X] T118 [US6] CT-07 - Thêm `POST /api/waiting-list/:id/remove` vào `src/routes/waitingList.routes.js` (`requireRole('staff')`, không đọc body, truyền `req.params.id` thô) (API-03; D-43) Bằng chứng (CT-07, 2026-12-10): `src/routes/waitingList.routes.js` (`POST /waiting-list/:id/remove`, `demoAuth`, `requireRole('staff')`, không đọc body, truyền `req.params.id` thô). AI đề xuất như F1 của T082, Human duyệt ở checkpoint sau Phase 11 (2026-12-10): `URIError` khi không giải mã được `:id` thành 404 `Không tìm thấy mục chờ`; đột biến bỏ ánh xạ này làm T110 đỏ. T105 đến T114 xanh 16/16; `npm test` 258/258 hai lần trên CSDL kiểm thử riêng `medbook_w3`, `npm run lint` sạch

**Checkpoint**: T105 đến T114 xanh; US-01 đủ cả vế gỡ của AC-1.7.

**Human checkpoint sau Phase 11 (2026-12-10)**: rà soát độc lập phần backend của đợt 3 (CT-05 đến CT-08, T083 đến
T118) không có finding CRITICAL, HIGH. Human quyết định như sau. Các điểm sửa làm theo TDD trên CSDL kiểm thử riêng:
test mới đỏ đúng lý do trước khi sửa, hoặc được chứng minh bằng đột biến; mọi đột biến khôi phục byte cho byte, sha256
khớp (`src/repositories/offerRepository.js` `f2008df8...`, `src/engine/offerSweeper.js` `5da98f33...` lúc kiểm đột
biến).

- F1 (MEDIUM) -> Human D-51 (`spec.md` phiên 2026-12-10; `research.md` R-05, R-07; `plan.md` CMP-02, F-W5, thứ tự
  khóa; `data-model.md` bảng chuyển trạng thái). Bước superseded chỉ khóa dòng đề xuất và đọc trạng thái slot không
  khóa, nên một lần hủy lịch hoặc mở lại S chạy xen có thể để S trống mà không có đề xuất `pending`; bước expired cùng
  gốc lỗi. Sửa ở `src/repositories/offerRepository.js` (`lockSweepSlots`, `supersedeTakenSlotOffers`,
  `expireOverdue`, T092): mỗi bước khóa trước các slot liên quan bằng `select ... for update skip locked` theo thứ tự
  mã slot, rồi mới đổi dòng đề xuất của các slot đã khóa trong cùng giao dịch ngắn. Test mới ở
  `tests/offerSweeperLocking.test.js`: "D-51 FR-032 BR-01 D-39 a cancel or a reopen of S while the superseded step
  holds S waits for that step to commit, so the Engine sees An's offer superseded and offers S again, to An first
  because a superseded offer does not exclude her" (đỏ trước khi sửa: "Linh hủy lịch: slot ... phải có đúng một đề
  xuất pending", mong 1, thực 0); "D-51 FR-032 R-07 the expired step skips S while a booking holds S, so An's overdue
  offer stays pending instead of expired, and once the booking commits the next sweep turns it into superseded
  (slot_taken)" (đỏ: mong `pending`, thực `expired`); "D-51 R-07 D-49 a slot held by another transaction does not
  hold up the sweep: the overdue offer of the next slot is expired and offered on well under SWEEP_LOCK_TIMEOUT_MS,
  and the held slot is handled by the next sweep" (đỏ: "lượt quét phải xong trong 1000 ms, không chờ slot đang bị
  giữ"). Xanh 4/4 sau khi sửa; `tests/offerSweeper.test.js` 15/15, `tests/offerSweeper.unit.test.js` 7/7. Đột biến:
  bỏ `skip locked` làm test bước expired và test head-of-line đỏ; trả cả hai bước về SQL cũ (`update ... from
  slots`) làm test race (vế Linh hủy lịch), test bước expired và test head-of-line đỏ; chỉ trả bước superseded về
  SQL cũ và chạy riêng vế nhân viên mở lại S thì vế đó đỏ ("nhân viên mở lại S: slot ... phải có đúng một đề xuất
  pending").
- F2 (LOW): sửa câu chữ lý do của D-49 ở `spec.md` (phiên 2026-12-10) và `research.md` R-07: `lock_timeout` giới hạn
  từng lần chờ một khóa, không giới hạn cả giao dịch hay cả lượt quét; lời gọi Engine sau commit không chịu giới hạn
  này; cờ đang chạy bảo đảm các lượt quét không chồng nhau; lỗi `55P03` được ghi log và lượt sau thử lại. Giá trị 2
  giây và quyết định D-49 giữ nguyên.
- F3 (LOW): test "D-49 R-07 the lock_timeout a sweep sets stays local to its transactions: afterwards every pooled
  connection reports its default lock_timeout" ở `tests/offerSweeperLocking.test.js`. Xanh trên code hiện có (test
  bảo vệ hồi quy); đột biến đổi `true` thành `false` trong `set_config('lock_timeout', $1, true)` làm test đỏ
  ("lock_timeout của lượt quét rò sang kết nối trong pool": `setting` 2000, `reset_val` 0).
- F4 (LOW): constitution v1.0.3 (PATCH, 2026-12-10): Nguyên tắc III ghi sweeper được gọi Engine, repository,
  `db/pool` và cấu hình của chính tầng con `src/engine/`, không gọi service hay route; Sync Impact Report 1.0.3 ở đầu
  file. Cập nhật theo: `doc/adr/008-offer-engine-in-process.md` mục Tầng con `src/engine/`, `plan.md` Constitution
  Check và cột phụ thuộc của CMP-02, dòng Input ở đầu file này, chú thích đầu `src/engine/offerSweeper.js`.
- F7 (LOW): cổng của test AC-4.7 (T089) giữ giao dịch bước expired của lượt quét thứ nhất tới khi lượt thứ hai đã xong
  hoặc đang chờ khóa theo `pg_stat_activity`; lý do điều chỉnh theo D-51 và bằng chứng ghi ở T089.
- F8 (LOW) và đồng bộ tài liệu: dẫn chiếu Edge Case ở T090, T098 và bảng MA-03, MA-05 sửa thành `spec.md:633-635`,
  `spec.md:629-632` (đồng bộ lại ở T131 thành `spec.md:664-666`, `spec.md:660-663`, finding M3); `plan.md` (bảy phiên,
  D-38 đến D-51, việc kế tiếp, cây file thêm `src/repositories/offerRemainingSeconds.js`); `research.md` dòng phân tách nguồn (bảy phiên, D-38 đến D-51) và R-13
  (ghi chú U1: lỗi 500 khi lần chạy lại vẫn lệch được global error handler của `server.js` ghi log).
- Chấp nhận, không sửa: F5 (mã mục chờ không giải mã được trên đường gỡ trả 404 trước các kiểm tra 401, 403, như F1
  ở T082); F6 (bản `inTransaction` thứ ba, trong `waitingListService`, cùng loại nợ kỹ thuật F4 của CT-03); hai nhánh
  phòng thủ 404, 409 của `removeEntry` khi `markRemoved` đổi 0 dòng (đột biến tương đương).
- Duyệt các AI đề xuất của đợt 3: `set_config` cho `lock_timeout`; `rollbackQuietly` trong sweeper; `sweepOnce()` trả
  `{ superseded, expired }`; `stopSweeper()` trả promise; `src/repositories/offerRemainingSeconds.js`;
  `findStatusById` trước giao dịch; `STALE_PENDING_OFFER` chạy lại một lần rồi 500; bản `inTransaction` thứ hai trong
  `waitingListService`; `URIError` -> 404 ở router danh sách chờ; hằng số của test (`LOCK_TIMEOUT_TOLERANCE_MS = 100`,
  `LOCK_TIMEOUT_GRACE_MS = 1500`, `FIRST_SWEEP_DEADLINE_MS = 10000`, `POLL_INTERVAL_MS = 10`,
  `OVERDUE_WAIT_MS = 5000`); test MA-05 tự bỏ qua trong khoảng 23:20 đến 23:50 giờ Việt Nam; T107 dùng luồng thật;
  `ENTRY_FIELDS` chuyển sang `tests/helpers/offerFixtures.js`. Các task T093, T098, T104, T107, T117, T118 ghi "Human duyệt" tại chỗ.
- Còn mở: CX-02 (T119) và CX-04 (T131, T138) **Cần xác nhận**; T119, T131 chưa đánh dấu. (Cập nhật 2026-12-10 tại T119:
  CX-02 đã giải quyết bằng Human D-53, T119 đã đánh dấu; còn mở CX-04. Cập nhật 2026-12-10 tại T131: CX-04 đã giải
  quyết bằng Human D-54; không còn CX nào mở; T131 chưa đánh dấu, chờ Human thử tay K-8. Cập nhật 2026-12-11: Human xác nhận K-8 đạt, T131 đã đánh dấu.)
- Kiểm chứng sau khi sửa: `npm test` hai lần trên CSDL kiểm thử riêng mới, mỗi lần 262 test: 262 đạt, 0 lỗi, 0 bỏ
  qua; `npx eslint .` sạch.

AI đề xuất trong đợt sửa này (không thuộc các quyết định trên); **Human duyệt toàn bộ các đề xuất dưới đây ngày
2026-12-10** (ghi tại Human checkpoint T119):

- Hai câu lệnh trong cùng giao dịch ngắn (câu khóa slot, rồi câu đổi đề xuất theo danh sách mã slot đã khóa) thay
  cho một câu `with ... as materialized (select ... for update skip locked) update ...`: CTE được tính theo nhu cầu
  nên không bảo đảm mọi slot đã bị khóa trước khi dòng đề xuất đầu tiên bị đổi. Không khóa được slot nào thì trả mảng
  rỗng, không chạy câu đổi đề xuất.
- Test: hằng số `HEAD_OF_LINE_BOUND_MS = SWEEP_LOCK_TIMEOUT_MS / 2` (1000 ms) cho test head-of-line; test F3 mượn mọi
  kết nối rảnh của pool và so `setting` với `reset_val` trong `pg_settings`; test race chạy hai cách giữ rồi trả S
  (Linh đặt rồi hủy; nhân viên chặn rồi mở lại); `waitUntilSettledOrBlocked` trả `true` khi `change` đã xong.
- Tách `tests/offerSweeper.test.js` (857 dòng, quá 800) thành helper `tests/helpers/sweepFixtures.js` (chuyển nguyên
  các helper dùng chung) và file mới `tests/offerSweeperLocking.test.js` (test D-51, F3).
- Sửa test D-50 của T094 không ổn định: lần chạy nền trước khi sửa (chạy riêng `tests/offerSweeper.test.js`) đỏ với
  "slot ... phải có đúng một đề xuất pending" (mong 1, thực 0) vì test dừng tiến trình con ngay khi đề xuất đã
  `expired`, trước khi lời gọi Engine sau commit tạo đề xuất cho người kế tiếp. Test nay chờ thêm tới khi S có đề xuất
  `pending` (`pollUntil`, hạn `FIRST_SWEEP_DEADLINE_MS`) rồi mới dừng tiến trình con; code không đổi.

---

## Phase 12: Giao diện tối thiểu (US-01 đến US-06) - đợt 3, bước 21, CT-09

**Goal**: nhân viên thêm, xem, gỡ mục chờ; bệnh nhân xem thẻ đề xuất có đếm ngược, chọn hình thức khám, chấp nhận,
từ chối; thông báo `superseded` theo nguyên nhân (R-11; D-07, D-35, D-36; SC-007, SC-008).

**Independent Test**: thử tay `quickstart.md` K-8 (T141); không có framework test giao diện (Nguyên tắc II), nên
hành vi của từng AC đã được test ở tầng API (T014 đến T114).

- [X] T119 CT-09 - Human checkpoint chốt bố cục thẻ đề xuất (nguồn `bai-nop/day2/design-context/README.md:137`; `spec.md` phiên 2026-12-09; SC-007; AC-3.10, AC-3.11, AC-4.10): Human chọn cách chọn hình thức khám (`in_person`, `online`) trước Chấp nhận, cách hiện đề xuất `superseded` theo nguyên nhân và `expired`, cách hiện đếm ngược từ `remainingSeconds`, cùng nhãn tiếng Việt của mức ưu tiên và trạng thái mục chờ (CX-02); ghi quyết định vào `specs/001-waiting-list/research.md` R-11 (Nguyên tắc VII). Chặn T120 đến T130 Bằng chứng (CT-09, 2026-12-10): Human quyết định D-52 (mỗi thẻ `pending` còn hạn có ô chọn "Hình thức" mặc định "Khám trực tiếp" (`in_person`), lựa chọn "Tư vấn online" (`online`), rồi nút Chấp nhận và Từ chối; đếm ngược mm:ss "Chờ phản hồi - còn 12:34" giảm mỗi giây trên trình duyệt từ `remainingSeconds`, đồng bộ lại mỗi lần polling 30 giây và khi có `medbook:reload`, về 0 hoặc `pending` có `remainingSeconds = 0` thì hiện "Đề xuất đã hết hạn" và ẩn nút; đề xuất đã đóng nằm cùng danh sách theo thứ tự của API, làm mờ, không có nút; `superseded` hiện theo `supersededReason`, `expired` hiện "Đề xuất đã hết hạn") và D-53 (CX-02, bộ A; xác nhận nhãn trạng thái đề xuất của `contracts/offers.md`). Ghi ở `research.md` R-11 (Decision, Rationale, Alternatives considered kèm các phương án Human không chọn) và dòng phân tách nguồn, `spec.md` phiên 2026-12-10 (hai cặp Q/A, Status, đoạn cuối phiên 2026-12-09, mục Câu hỏi mở), `contracts/offers.md` mục Đối tượng Đề xuất, `plan.md` (phân tách nguồn, CMP-10, CMP-11, trạng thái), `quickstart.md` K-8, `checklists/offer-engine.md` CHK011, bảng CX ở đầu file này. `contracts/waiting-list.md` không mô tả nhãn giao diện nên không sửa. Cùng checkpoint, Human duyệt các AI đề xuất của đợt sửa sau Phase 11 (khối cuối ghi chú sau Phase 11)
- [X] T120 [P] [US2] CT-09 - Thêm nhãn tiếng Việt vào `labels` của `public/js/state.js`: trạng thái đề xuất, `slot_taken` "Khung giờ không còn khả dụng", `entry_removed` "Đề xuất không còn hiệu lực", `expired` "Đề xuất đã hết hạn" (D-35, `contracts/offers.md`), trạng thái mục chờ và mức ưu tiên theo T119 Bằng chứng (CT-09, 2026-12-10): `public/js/state.js` (`labels`: `urgent`, `high`, `normal`, `active`, `fulfilled`, `removed` theo D-53; `pending`, `accepted`, `declined`, `expired`, `slot_taken`, `entry_removed` theo D-35, D-53); không trùng khóa với nhãn hiện có. Hai khu mới chỉ đọc nhãn từ đây, kể cả ô chọn "Hình thức" và các ô chọn của biểu mẫu
- [X] T121 [US1] CT-09 - Thêm khu "Danh sách chờ" (biểu mẫu thêm, bảng mục chờ) vào khung nhân viên `#staffView` của `public/index.html` theo bố cục T119 Bằng chứng (CT-09, 2026-12-10): `public/index.html` `#waitlistPanel` cuối `#staffView` (ô lọc trạng thái `#waitlistStatusFilter`, nút Tải lại, biểu mẫu `#waitlistForm` với bốn ô chọn, vùng bảng `#waitlistTable`); phần HTML hiện có không đổi
- [X] T122 [US2] CT-09 - Thêm khu "Đề xuất" vào khung bệnh nhân `#patientView` của `public/index.html` theo bố cục T119 Bằng chứng (CT-09, 2026-12-10): `public/index.html` `#offerPanel` ngay sau dải số liệu của `#patientView` (nút Tải lại `#refreshMyOffers`, danh sách `#myOffers`); phần HTML hiện có không đổi
- [X] T123 [US1] CT-09 - Thêm biểu mẫu thêm mục chờ vào `public/js/views/staff.js`: bệnh nhân từ `state.users` vai `patient`, chuyên khoa từ `state.specializations`, bác sĩ lọc theo chuyên khoa từ `state.doctors`, mức ưu tiên; gọi API-01; lỗi tiếng Việt của API hiện bằng `toast`; mọi giá trị qua `escapeHtml` (AC-1.1, AC-1.5, AC-1.6; R-11) Bằng chứng (CT-09, 2026-12-10): `public/js/views/staff.js` (`renderWaitlistFormOptions`, `renderWaitlistDoctorOptions`, `addWaitlistEntry`, `optionsHtml`, `idOrNull`); giá trị gửi đi là `patientId` của người dùng vai `patient`, ô chưa chọn gửi `null` hoặc chuỗi rỗng để API trả đúng lỗi của hợp đồng. Kiểm bằng trình duyệt không giao diện: danh sách bệnh nhân chỉ gồm 5 bệnh nhân, chọn Tim mạch chỉ còn bác sĩ Hùng và Tuấn, gửi thiếu mức ưu tiên hiện toast `Thiếu priority`, thêm Nam mức `high` hiện toast và dòng "Ưu tiên cao". Sửa ở Human checkpoint T131 (L3, L4, L13; Human 2026-12-10): `addWaitlistEntry` khóa mọi ô chọn và nút của biểu mẫu trong lúc gửi (`setWaitlistFormDisabled`, dấu `addEntryRequest`), mở lại trong `finally`; thành công phát `medbook:reload` (UI-02, bảng nạp lại qua `loadAll`) thay cho gọi thẳng `loadWaitingList`, chỉ khi người bắt đầu thao tác vẫn đang đăng nhập. Bằng chứng (trình duyệt không giao diện): nhấp đúp nút Thêm gửi đúng một `POST /api/waiting-list`, năm điều khiển của biểu mẫu khóa trong lúc chờ và mở lại sau đó, `medbook:reload` phát đúng một lần, `GET /api/waiting-list` đúng một lần (bản Phase 12: hai `POST`, không khóa, không phát `medbook:reload`)
- [X] T124 [US5] CT-09 - Thêm bảng mục chờ vào `public/js/views/staff.js` từ API-02: tên, số điện thoại bệnh nhân, chuyên khoa, bác sĩ, mức ưu tiên, thời điểm vào, `pendingOffer` (khung giờ, hạn phản hồi); mọi giá trị qua `escapeHtml` (AC-5.1; D-36; SC-008) Bằng chứng (CT-09, 2026-12-10): `public/js/views/staff.js` (`loadWaitingList`, `waitlistTableHtml`, `waitlistRowHtml`, `pendingOfferHtml`, `formatDateTime`, `formatTime`); cột trạng thái mục chờ theo AC-5.1; giữ thứ tự của API. Kiểm bằng trình duyệt: dòng An có "Khẩn cấp", "Đang chờ", "15:30-16:00 · Ngày mai ...", bác sĩ của slot và "hạn phản hồi hh:mm"; lọc `removed`, `fulfilled` hiện "Đã gỡ", "Đã có lịch". Sửa ở Human checkpoint T131 (M1, L2, L6; Human 2026-12-10): `loadWaitingList` không bao giờ ném lỗi, lỗi nạp hiện trong khu ("Không tải được danh sách chờ: " kèm thông báo của API, kiểu `.empty`); bỏ kết quả về muộn khi người dùng đã đăng xuất hoặc đổi tài khoản; phần vẽ tách ra `renderWaitlistTable`. `updateSlot` (hàm hiện có) sau khi đổi trạng thái slot thành công nạp thêm bảng danh sách chờ, chạy song song với `loadManageSlots` và không ném lỗi. Bằng chứng: chặn `GET /api/waiting-list` trả 500 thì khu hiện "Không tải được danh sách chờ: Lỗi máy chủ" còn `#apiStatus` vẫn "Đã kết nối"; phản hồi về muộn (giả lập) của phiên nhân viên trước không hiện ở phiên nhân viên sau; nhân viên bấm Mở lại một slot Tim mạch đang chặn thì dòng của Linh hiện `pendingOffer` "21:00-21:30" và hạn phản hồi mà không bấm Tải lại, toast "Đã mở lại khung giờ" giữ nguyên, đúng một `GET /api/waiting-list` (bản Phase 12: cả ba điểm đỏ)
- [X] T125 [US6] CT-09 - Thêm nút Gỡ cho mục `active` vào bảng ở `public/js/views/staff.js`, gọi API-03 rồi làm mới bảng (AC-6.1, AC-6.3; D-43) Bằng chứng (CT-09, 2026-12-10): `public/js/views/staff.js` (`removeWaitlistEntry`; nút `data-remove-entry` chỉ ở dòng `active`); lỗi 409 hiện bằng toast rồi luôn nạp lại bảng. Kiểm bằng trình duyệt: gỡ Nam hiện toast "Đã gỡ mục chờ", dòng biến khỏi danh sách `active`, dòng `removed` không có nút Gỡ. Sửa ở Human checkpoint T131 (L3, L4, L13; Human 2026-12-10): nút Gỡ khóa trong lúc gửi, kể cả qua các lần vẽ lại bảng (tập `removalsInFlight`, `waitlistRowHtml` vẽ nút khóa), mở lại trong `finally`; thành công phát `medbook:reload` (bảng nạp lại qua `loadAll`, không gọi thẳng nữa); lỗi 409 hiện bằng toast rồi nạp lại bảng như trước; chỉ làm mới khi người bắt đầu thao tác vẫn đang đăng nhập. Bằng chứng: nhấp đúp Gỡ gửi đúng một `POST .../remove`; bấm Tải lại trong lúc yêu cầu gỡ đang bị giữ thì nút Gỡ của dòng vừa vẽ lại vẫn khóa; sau đó `medbook:reload` một lần, `GET /api/waiting-list` một lần (bản Phase 12: hai `POST`)
- [X] T126 [US2] CT-09 - Thêm danh sách thẻ đề xuất vào `public/js/views/patient.js` từ API-04: bác sĩ, chuyên khoa, phòng, ngày giờ, trạng thái, đếm ngược từ `remainingSeconds`; polling 30 giây khi đang đăng nhập vai bệnh nhân, làm mới khi có `medbook:reload`; mọi giá trị qua `escapeHtml` (AC-2.1; BR-11; D-07; R-11) Bằng chứng (CT-09, 2026-12-10): `public/js/views/patient.js` (`loadMyOffers`, `renderOffers`, `offerHtml`, `pendingStatusHtml`, `tickCountdowns`, `startOfferPolling`, `stopOfferPolling`; hằng `OFFER_POLL_INTERVAL_MS = 30000`, `COUNTDOWN_TICK_MS = 1000`). Đếm ngược theo D-52: hạn tính lại bằng `Date.now()` cộng `remainingSeconds` giây mỗi lần vẽ (polling, `medbook:reload`, Tải lại). Kiểm bằng trình duyệt: thẻ mới nhất đứng đầu, "Chờ phản hồi - còn 14:59" giảm xuống 14:58 sau 2 giây. Sửa ở Human checkpoint T131 (M1, M2, L5; Human 2026-12-10): `loadMyOffers` không bao giờ ném lỗi, lỗi nạp, kể cả của polling, hiện trong khu ("Không tải được danh sách đề xuất: " kèm thông báo của API); số thứ tự yêu cầu (`offerRequestSeq`, `offerSeqFloor`) bỏ mọi phản hồi không mới hơn phản hồi đã vẽ; khóa so sánh `offersKey` bỏ `remainingSeconds` (chỉ giữ việc thẻ còn phản hồi được hay không), lần nạp không đổi gì khác chỉ đặt lại hạn đếm ngược tại chỗ (`syncCountdowns`), không dựng lại DOM; thẻ có thuộc tính `data-offer`. Bằng chứng: chặn `GET /api/my-offers` trả 500 thì khu hiện "Không tải được danh sách đề xuất: Lỗi máy chủ"; một lần polling không đổi giữ nguyên nút DOM của thẻ, tiêu điểm bàn phím trên ô "Hình thức" và lựa chọn "Tư vấn online", hạn đếm ngược được đặt lại (bản Phase 12: thẻ bị dựng lại, mất tiêu điểm)
- [X] T127 [US3] CT-09 - Thêm chọn hình thức khám và nút Chấp nhận vào thẻ đề xuất `pending` trong `public/js/views/patient.js`, gọi API-05; lỗi 400, 409 hiện bằng `toast`; thành công phát `medbook:reload` để danh sách lịch hẹn cập nhật (AC-3.1, AC-3.10, AC-3.11; SC-007) Bằng chứng (CT-09, 2026-12-10): `public/js/views/patient.js` (`offerActionsHtml`, `acceptOffer`, `respondToOffer`, `readChosenTypes`); ô "Hình thức" mặc định `in_person` theo D-52. Kiểm bằng trình duyệt: chấp nhận đề xuất đã bị gỡ hiện toast "Đề xuất không còn hiệu lực" rồi thẻ chuyển sang thông báo đó; chọn "Tư vấn online" rồi Chấp nhận hiện toast thành công và "Lịch của tôi" có lịch 15:30 "Tư vấn online". Sửa ở Human checkpoint T131 (M2, L3; Human 2026-12-10): mã đề xuất đang gửi nằm trong tập `offersInFlight` và `offerActionsHtml` vẽ thẻ đó ở trạng thái khóa qua mọi lần vẽ lại, mã được gỡ trong `finally`; khi có kết quả, mọi `GET /api/my-offers` đã gửi trước đó bị coi là cũ và lần nạp sau luôn vẽ lại thẻ; `medbook:reload` chỉ phát khi người bắt đầu thao tác vẫn đang đăng nhập (`respondToOffer`). Bằng chứng: nhấp đúp Chấp nhận gửi đúng một `POST .../accept`; trong lúc yêu cầu chấp nhận bị giữ, danh sách được vẽ lại vì có đề xuất mới thì thẻ đang gửi vẫn khóa (ba điều khiển), thẻ mới dùng được; một phản hồi polling gửi trước lúc chấp nhận và về sau lúc chấp nhận (giả lập bằng dữ liệu `pending` cũ) không đưa thẻ `pending` trở lại; `medbook:reload` phát đúng một lần (bản Phase 12: thẻ mở khóa sau khi vẽ lại, thẻ `pending` trở lại)
- [X] T128 [US4] CT-09 - Thêm nút Từ chối (API-06) vào `public/js/views/patient.js`; đề xuất không còn `pending` hoặc đã hết đếm ngược không có nút phản hồi; `superseded` hiện thông báo theo `supersededReason`, `expired` hiện "Đề xuất đã hết hạn"; đề xuất `pending` có `remainingSeconds = 0` (quá hạn, lượt quét chưa chạy) cũng hiện "Đề xuất đã hết hạn" và không có nút phản hồi (AC-4.10, MA-08, FR-018; D-35; finding G1) Bằng chứng (CT-09, 2026-12-10): `public/js/views/patient.js` (`declineOffer`, `isRespondable`, `closedOfferText`, `closedStatusHtml`, `expireCard`). Kiểm bằng trình duyệt: Nhi từ chối hiện toast "Đã từ chối đề xuất" và thẻ "Đã từ chối" làm mờ; đề xuất `superseded` (`entry_removed`) của Huy hiện "Đề xuất không còn hiệu lực", không có nút; đếm ngược về 0 (đặt lại hạn trong DOM) làm thẻ hiện "Đề xuất đã hết hạn" và mất ô chọn, nút. Nhánh `pending` có `remainingSeconds = 0` đi qua cùng `isRespondable`, không dựng được ổn định trong lần chạy thử vì lượt quét có thể chạy trước. Sửa ở Human checkpoint T131 (L13, thay AI đề xuất "sau Từ chối chỉ nạp lại danh sách đề xuất"; M2; Human 2026-12-10): Từ chối thành công phát `medbook:reload` như Chấp nhận (UI-02 của `ApiEventCatalogue.md`), không gọi thẳng `loadMyOffers` nữa; khóa thẻ như T127. Bằng chứng: hai lần bấm liền nhau vào Từ chối gửi đúng một `POST .../decline`, `medbook:reload` một lần, `GET /api/my-offers` một lần (bản Phase 12: không phát `medbook:reload`)
- [X] T129 [US2] CT-09 - Nối khu mới trong `public/js/main.js`: thêm mục vào `NAV` theo vai, gọi hàm nạp mới trong `loadAll`, gắn sự kiện biểu mẫu, bắt đầu polling khi bệnh nhân đăng nhập và dừng khi đăng xuất (R-11; AI đề xuất thêm file này vào phạm vi, B-03) Bằng chứng (CT-09, 2026-12-10): `public/js/main.js` (`NAV` thêm "Đề xuất", "Danh sách chờ"; `loadAll` gọi `loadMyOffers`, `loadWaitingList`; `loadAfterLogin` gọi `stopOfferPolling()` rồi `startOfferPolling()` nếu là bệnh nhân, và `renderWaitlistFormOptions()`; hàm mới `logout()` dừng hẹn giờ rồi gọi `showLogin`; gắn sự kiện `#refreshMyOffers`, `#waitlistForm`, `#waitlistSpecialization`, `#waitlistStatusFilter`, `#refreshWaitlist`). Kiểm bằng trình duyệt (đếm `setInterval` đang chạy): nhân viên 0, bệnh nhân 2, sau đăng xuất 0 và không còn yêu cầu `GET /api/my-offers`, đăng nhập lại vẫn 2. Sửa ở Human checkpoint T131 (M1, L1; Human 2026-12-10): `loadAll` trả hai lệnh `Promise.all([...])` về đúng từng byte như HEAD `7c22e0d`; `loadMyOffers()`, `loadWaitingList()` được gọi riêng ngay trước đó, không chờ, mỗi hàm tự bỏ qua khi không đúng vai và không bao giờ ném lỗi; `logout()` gọi thêm `resetOfferPanel()`, `resetWaitlistPanel()` sau `showLogin()` (xóa `#myOffers`, `#waitlistTable`, tập yêu cầu đang chạy, khóa vẽ, khóa biểu mẫu). Bằng chứng: chặn API mới trả 500 thì `#apiStatus` vẫn tới "Đã kết nối", lời chào "Xin chào ..." vẫn hiện, toast "Đã xác nhận lịch hẹn" (nhân viên) và "Đã hủy lịch hẹn" (bệnh nhân) không bị thay bằng "Lỗi máy chủ" sau lần `medbook:reload` gặp lỗi; sau đăng xuất hai khu rỗng; phản hồi về muộn của bệnh nhân trước không hiện ở phiên bệnh nhân sau (bản Phase 12: `#apiStatus` kẹt "Đang đồng bộ", toast thành "Lỗi máy chủ", hai khu còn dữ liệu sau đăng xuất)
- [X] T130 [P] [US2] CT-09 - Thêm kiểu cho khu Danh sách chờ, thẻ đề xuất, đếm ngược và nhãn trạng thái vào `public/styles.css` theo T119 Bằng chứng (CT-09, 2026-12-10): `public/styles.css` (hai khối "DANH SÁCH CHỜ (CT-09, T130)" và "THẺ ĐỀ XUẤT (CT-09, T130; Human D-52)": `.waitlist-*`, `.wl-*`, `.offer*`, `.offer.is-closed` làm mờ, `.offer-countdown` chữ số đều nhau; chỉ dùng biến và lớp `.chip`, `.btn`, `.field-label`, `.num` có sẵn; khối `@media (max-width: 40rem)` riêng). Ảnh chụp 1366 px và 390 px: bảng vừa panel ở 1366 px, cuộn ngang trong panel ở 390 px; thẻ đề xuất xếp dọc ở 390 px

**Kiểm chứng Phase 12 (2026-12-10)**: không có framework test giao diện (Nguyên tắc II), nên T120 đến T130 được kiểm
bằng: `npx eslint .` sạch (cấu hình `.eslintrc.json` có `env.browser`, lint cả `public/js`); `npm test` hai lần trên
CSDL kiểm thử riêng mới, mỗi lần 262/262 (backend không đổi); chạy thử máy chủ trên CSDL riêng và cổng khác 4300:
`GET /` và các module JS mới hoặc đã sửa trả 200, luồng K-8 qua HTTP (thêm mục chờ, hủy lịch làm trống slot, đề xuất
`pending` có `remainingSeconds` khoảng 900, `pendingOffer` ở API-02, chấp nhận với `online`, từ chối, gỡ mục chờ) khớp
mọi trường giao diện đọc; trình duyệt không giao diện (Google Chrome có sẵn, `puppeteer-core` có sẵn trong gói toàn cục
`@marp-team/marp-cli`, script tạm ngoài repo, không thêm dependency) đạt 42/42 điểm kiểm, console chỉ có hai dòng
"Failed to load resource" của hai lỗi 400, 409 cố ý gây ra. Thử tay K-8 trên trình duyệt thật vẫn là việc của Human ở
T131 và T141. Các điểm sửa của Human checkpoint T131 và lần kiểm chứng lại ghi ở ghi chú dưới T131.

AI đề xuất trong Phase 12 (ngoài các quyết định D-52, D-53); **Human duyệt toàn bộ ngày 2026-12-10 tại T131**, trừ
đề xuất "sau Từ chối chỉ nạp lại danh sách đề xuất", được thay bằng quyết định L13 (ghi chú Human checkpoint T131):

- File: thêm hàm `chip(text, modifier)` vào `public/js/ui.js` (file không có trong T120 đến T130) để hai khu mới dùng
  chung; không tách module mới, khu Đề xuất ở `patient.js` (352 dòng), khu Danh sách chờ ở `staff.js` (318 dòng).
- Vị trí: khu Đề xuất đặt ngay sau dải số liệu của bệnh nhân, mục NAV thứ hai ("Tổng quan", "Đề xuất", "Tìm bác sĩ",
  "Lịch của tôi"); khu Danh sách chờ đặt cuối màn hình nhân viên, rộng hết khung, mục NAV cuối; mỗi khu có nút Tải lại.
- Nhân viên: ô lọc trạng thái (tham số `status` của API-02, mặc định `active`, nhãn D-53) ở đầu khu; không thêm ô lọc
  chuyên khoa. Biểu mẫu có lựa chọn rỗng "Chọn bệnh nhân", "Chọn chuyên khoa", "Chọn mức ưu tiên" (mức ưu tiên không
  có mặc định, thiếu thì hiện lỗi 400 `Thiếu priority` của API), bác sĩ có lựa chọn "Không chỉ định bác sĩ"; bệnh nhân
  hiện "tên · email"; sau khi thêm thành công thì xóa biểu mẫu và trả ô lọc về `active`. Nút Gỡ không hỏi xác nhận
  (giống nút Hủy lịch hiện có).
- Bảng: cột "Vào lúc" dạng dd/mm/yyyy HH:mm và "hạn phản hồi HH:mm" theo giờ Asia/Ho_Chi_Minh (D-21, qua `Intl`), không
  theo múi giờ của máy; ô đề xuất trống ghi "Không có", bác sĩ trống ghi "Không chỉ định"; màu chip: `urgent` đỏ,
  `high` vàng, `normal` xám; `active` xanh, `fulfilled` màu thương hiệu, `removed` xám; dòng đã đóng chữ mờ.
- Thẻ đề xuất: cột giờ bên trái như time rail; dòng phụ "ngày · chuyên khoa · phòng"; chip `pending` vàng, `accepted`
  màu thương hiệu, các trạng thái đóng khác xám; nút Từ chối kiểu nút nguy hiểm như nút Hủy. Hình thức bệnh nhân đã
  chọn được giữ qua các lần vẽ lại của polling (để Chấp nhận luôn gửi đúng `type`); ô chọn và nút của thẻ bị khóa trong
  lúc chờ phản hồi (một lần bấm, một yêu cầu; T131 M2 giữ khóa qua các lần vẽ lại); kết quả về muộn sau khi đăng xuất
  hoặc đổi tài khoản bị bỏ; lỗi của một lần polling hiện bằng toast (Human duyệt; từ T131, hệ quả của M1, lỗi này hiện
  trong khu, xem AI đề xuất mới ở ghi chú T131); sau Từ chối chỉ nạp lại danh sách đề xuất, không phát
  `medbook:reload` (Human không duyệt, thay bằng L13: Từ chối phát `medbook:reload`); `superseded` không có
  `supersededReason` hợp lệ hiện "Đề xuất không còn hiệu lực".
- Hẹn giờ: bắt đầu ngay sau khi vẽ khung người dùng (trước khi nạp dữ liệu, để lỗi nạp lần đầu vẫn được thử lại ở
  chu kỳ sau); hẹn giờ đếm ngược chạy suốt khi bệnh nhân đăng nhập, kể cả khi không có thẻ `pending`.
- Câu chữ giao diện: mô tả khu "Khung giờ trống phù hợp với bạn, chưa được giữ chỗ: ai chấp nhận hoặc đặt trước thì
  được. Tự cập nhật mỗi 30 giây." (sửa ngày 2026-12-16: câu cũ "được giữ cho bạn trong thời hạn phản hồi" trái BR
  "đề xuất không giữ slot", D-18),
  "Thêm bệnh nhân chờ khung giờ trống và theo dõi đề xuất đang chờ phản hồi."; danh sách trống "Chưa có đề xuất nào.
  Khi có khung giờ trống phù hợp, đề xuất sẽ hiện ở đây.", "Không có mục chờ nào ở trạng thái đã chọn."; toast "Đã chấp
  nhận đề xuất, lịch hẹn đang chờ nhân viên xác nhận", "Đã từ chối đề xuất", "Đã thêm vào danh sách chờ", "Đã gỡ mục
  chờ".
- Hạn chế đã biết, Human chấp nhận tại T131 ngày 2026-12-10 (finding M4; giữ nguyên hành vi theo Nguyên tắc I; không
  phải điểm CX): ô "Tên bác sĩ" `#doctorSearch` của màn hình bệnh nhân (đọc trong `loadDoctors`,
  `public/js/views/patient.js:28`) giữ chữ qua lần đăng xuất. Nếu một bệnh nhân gõ tên bác sĩ rồi đăng xuất và nhân viên
  đăng nhập trên cùng tab, `loadDoctors` của `loadAfterLogin` lọc `state.doctors` theo chữ đó, nên danh sách bác sĩ của
  "Lịch làm việc" (hành vi hiện có từ HEAD `7c22e0d`) và của biểu mẫu Danh sách chờ chỉ còn các bác sĩ khớp, tới khi
  tải lại trang. Ô chọn chuyên khoa `#specializationFilter` không gây hiện tượng này: `loadSpecializations` thay toàn bộ
  lựa chọn nên giá trị trở về "Tất cả chuyên khoa" trước khi `loadDoctors` chạy. Bản ghi trước ở mục này nêu nhầm
  nguyên nhân là ô lọc chuyên khoa.

### Human checkpoint đợt 3 (bước 21 -> bước 22)

- [X] T131 CT-05 đến CT-09 - Human checkpoint đợt 3: rà diff `src/engine/offerSweeper.js`, `src/repositories/offerRepository.js`, `src/repositories/waitingListRepository.js`, `src/services/offerService.js`, `src/services/waitingListService.js`, `src/routes/offers.routes.js`, `src/routes/waitingList.routes.js`, `server.js`, `public/`; `npm test` trên CSDL kiểm thử riêng; `npm run lint`; thử nhanh `quickstart.md` K-8; Human xác nhận trước khi sang bước 22

**Human checkpoint T131 (2026-12-10, cuối đợt 3)**: rà soát độc lập phần giao diện của Phase 12 (CT-09, T120 đến T130;
diff `public/` so với HEAD `7c22e0d`) có 18 finding: 4 MEDIUM (M1 đến M4), 14 LOW (L1 đến L14), không có CRITICAL,
HIGH. Human quyết định như sau. Không có framework test giao diện (Nguyên tắc II), nên các điểm sửa được kiểm bằng
trình duyệt không giao diện (script tạm ngoài repo, mở rộng script của Phase 12; dùng request interception của
`puppeteer-core` để giữ yêu cầu, trả phản hồi giả lập hoặc lỗi 500; đếm yêu cầu và số lần phát `medbook:reload`).
Điểm kiểm mới được chạy trước trên bản Phase 12 (đỏ đúng lý do, trừ các điểm ghi "xanh cả hai bản"), rồi trên bản đã
sửa; ba file JS khôi phục byte cho byte sau lần chạy đỏ, sha256 khớp (`public/js/main.js` `ce3e5369...`,
`public/js/views/patient.js` `fb1d62d2...`, `public/js/views/staff.js` `6763af56...`). Mỗi hàm hiện có bị chạm đã được
đối chiếu với `git diff 7c22e0d -- public/`.

- M1 (MEDIUM, Nguyên tắc I) -> sửa ở `public/js/main.js` (`loadAll`): hai lệnh `Promise.all([...])` trở về đúng từng
  byte như HEAD `7c22e0d`; `loadMyOffers()`, `loadWaitingList()` được gọi riêng ngay trước đó, không chờ; hai hàm không
  bao giờ ném lỗi, lỗi nạp hiện trong khu của chúng bằng kiểu `.empty` sẵn có, kèm thông báo tiếng Việt của API, nên
  không đổi `#apiStatus`, toast hay kết quả của `loadAll`, `loadAfterLogin`. Bằng chứng: chặn `GET /api/waiting-list`
  (nhân viên) hoặc `GET /api/my-offers` (bệnh nhân) trả 500 `Lỗi máy chủ`: `#apiStatus` tới "Đã kết nối", lời chào
  "Xin chào ..." của `login.js` hiện, khu mới hiện "Không tải được danh sách chờ: Lỗi máy chủ" hoặc "Không tải được danh
  sách đề xuất: Lỗi máy chủ"; nhân viên bấm Xác nhận thì toast "Đã xác nhận lịch hẹn" giữ nguyên sau lần
  `medbook:reload` gặp lỗi 500, bệnh nhân hủy lịch thì toast "Đã hủy lịch hẹn" giữ nguyên. Bản Phase 12: 9/9 điểm kiểm
  M1 đỏ (`#apiStatus` kẹt "Đang đồng bộ", lời chào và hai toast bị thay bằng "Lỗi máy chủ").
- M2 (MEDIUM) -> sửa ở `public/js/views/patient.js`: tập `offersInFlight` (mã đề xuất đang gửi chấp nhận hoặc từ chối;
  `offerActionsHtml` vẽ thẻ đó ở trạng thái khóa qua mọi lần vẽ lại; mã được gỡ trong `finally`) và số thứ tự yêu cầu
  của `loadMyOffers` (`offerRequestSeq`, `offerSeqFloor`: bỏ mọi phản hồi không mới hơn phản hồi đã vẽ; khi chấp nhận
  hoặc từ chối có kết quả, mọi yêu cầu đã gửi trước đó bị coi là cũ). Bằng chứng: trong lúc yêu cầu chấp nhận bị giữ,
  danh sách được vẽ lại vì có đề xuất mới thì thẻ đang gửi vẫn khóa, thẻ mới dùng được; một phản hồi polling gửi trước
  lúc chấp nhận và về sau lúc chấp nhận (dữ liệu `pending` cũ) không đưa thẻ `pending` trở lại (theo dõi bằng
  `MutationObserver`). Bản Phase 12: hai điểm này đỏ (thẻ mở khóa sau khi vẽ lại; thẻ `pending` trở lại). Nhấp đúp
  Chấp nhận hay Từ chối gửi đúng một `POST`: xanh cả hai bản (bản Phase 12 đã khóa thẻ ngay khi bấm).
- M3 (MEDIUM) -> đồng bộ dẫn chiếu, làm sau cùng (sau mọi sửa tài liệu ở trên, gồm D-54): mỗi dẫn chiếu số dòng tới
  `spec.md`, `plan.md`, `contracts/offers.md`, `quickstart.md` trong file này và trong `checklists/offer-engine.md`
  được đối chiếu với bản mà nó được viết theo (sau T004, commit `9506c28`, cho bảng B và checklist; `7c22e0d` cho dẫn
  chiếu Edge Case đã sửa ở F8), trỏ lại theo nội dung, rồi đọc lại dòng đích. Trỏ lại: T090 (`spec.md:664-666`), T098
  (`spec.md:660-663`), bảng MA (MA-03, MA-05), dòng F8 của ghi chú sau Phase 11 (ghi thêm vị trí mới, giữ vị trí đã
  sửa lúc đó), bảng B (B-01, B-02, B-03, B-10, B-11, B-12, B-14; `plan.md:36` của B-02, `plan.md:49-57` của B-03,
  `plan.md:88` của B-04 vẫn đúng); checklist: 95 trong 114 khoảng dòng (ví dụ CHK014: FR-026 `spec.md:711-713` ->
  `spec.md:787-789`), 19 khoảng vẫn đúng (các cặp Q/A D-xx ở đầu Clarifications, `spec.md:22-33`,
  `contracts/offers.md:7-8`, `contracts/offers.md:39-45`). Giữ nguyên vì là bản ghi lịch sử: B-05 (bảng đối chiếu số
  dòng cũ của `task-plan.md`), B-08 (`plan.md:183`), B-09 (`spec.md:590-591`; cùng cách làm ở F8), các cụm "trước là
  `spec.md:590-591`", "trước là `spec.md:586-589`" và "đã sửa thành ... ở checkpoint sau Phase 11" ở T090, T098 và dòng
  F8. Dẫn chiếu tới `research.md`, `data-model.md`, `contracts/README.md`, `contracts/waiting-list.md` và artifact
  WB-2, WB-3 nằm ngoài phạm vi M3, giữ nguyên; câu đầu bảng B và mục Notes của checklist ghi rõ cơ sở số dòng.
- M4 (MEDIUM) -> sửa ghi chép, không sửa code: mục "Cần xác nhận" cuối khối AI đề xuất của Phase 12 nêu nhầm nguyên
  nhân. Nguyên nhân thật là ô "Tên bác sĩ" `#doctorSearch` (đọc ở `public/js/views/patient.js:28`) giữ chữ qua lần đăng
  xuất và lọc `state.doctors` của nhân viên đăng nhập sau trên cùng tab; ô chọn chuyên khoa bị `loadSpecializations`
  đặt lại (đã đối chiếu trong code). Human giữ nguyên hành vi (Nguyên tắc I) và ghi thành hạn chế đã biết được chấp nhận
  tại T131, không phải điểm CX, không còn "Cần xác nhận"; mọi dòng "còn mở" (đầu file, ghi chú sau Phase 11, `spec.md`,
  `plan.md`, `research.md`) ghi không còn CX nào mở.
- L1 -> `logout()` (`public/js/main.js`) gọi thêm `resetOfferPanel()`, `resetWaitlistPanel()` sau `showLogin()`: xóa
  `#myOffers`, `#waitlistTable`, tập yêu cầu đang chạy, khóa vẽ, khóa biểu mẫu thêm mục chờ. Bằng chứng: hai khu rỗng
  ngay sau đăng xuất (bản Phase 12: đỏ); phản hồi về muộn của An không hiện ở phiên của Linh (xanh cả hai bản nhờ kiểm
  người dùng đã có).
- L2 -> `loadWaitingList` bỏ kết quả về muộn khi người dùng đã đổi, như `loadMyOffers`. Bằng chứng: phản hồi giả lập
  về muộn của phiên "Điều phối viên Mai" không hiện ở phiên "Trưởng ca Khánh" (bản Phase 12: đỏ).
- L3 -> chấp nhận, từ chối, thêm, gỡ chỉ phát `medbook:reload` hoặc vẽ lại khi `state.user?.id` vẫn là người bắt đầu
  thao tác (`respondToOffer`, `addWaitlistEntry`, `removeWaitlistEntry`), nên một thao tác kết thúc sau khi đăng xuất
  hay đổi người dùng không nạp, không vẽ dữ liệu vào phiên khác; toast kết quả của thao tác vẫn hiện. Kiểm bằng đọc
  code, không có điểm kiểm trình duyệt riêng.
- L4 -> nút Gỡ (tập `removalsInFlight`) và biểu mẫu thêm mục chờ khóa trong lúc gửi, mở lại trong `finally`. Bằng chứng:
  nhấp đúp gửi một `POST` cho mỗi thao tác; biểu mẫu khóa trong lúc chờ; nút Gỡ của dòng vẽ lại (Tải lại trong lúc gỡ)
  vẫn khóa (bản Phase 12: hai `POST` cho mỗi thao tác, biểu mẫu không khóa; pha L4 dừng sau hai lần gỡ vì dòng đã bị
  xóa, nên điểm vẽ lại nút Gỡ và các điểm của thao tác gỡ phía sau không chạy tới).
- L5 -> lần polling chỉ dựng lại thẻ khi tập đề xuất, trạng thái hay trường khác đổi (`offersKey` bỏ
  `remainingSeconds`); ngược lại chỉ đặt lại hạn đếm ngược tại chỗ (`syncCountdowns`). Bằng chứng: polling không đổi
  giữ nguyên nút DOM của thẻ, tiêu điểm bàn phím trên ô "Hình thức" và lựa chọn "Tư vấn online"; hạn đếm ngược được
  đặt lại (bản Phase 12: thẻ bị dựng lại, mất tiêu điểm).
- L6 -> `updateSlot` (`public/js/views/staff.js`, hàm hiện có) sau khi đổi trạng thái slot thành công nạp thêm bảng danh
  sách chờ, tách biệt như M1. Bằng chứng: nhân viên bấm Mở lại một slot Tim mạch đang chặn thì dòng của Linh hiện
  `pendingOffer` 21:00-21:30 kèm hạn phản hồi mà không bấm Tải lại; toast "Đã mở lại khung giờ" giữ nguyên (bản Phase
  12: đỏ, bảng không đổi, không có `GET /api/waiting-list` nào).
- L13 (theo UI-02 của `bai-nop/day2/design-context/ApiEventCatalogue.md`, thay AI đề xuất "sau Từ chối chỉ nạp lại danh
  sách đề xuất") -> thêm, gỡ mục chờ và từ chối thành công phát `medbook:reload` (chấp nhận đã phát); bỏ lời gọi nạp
  thẳng nay thừa (`loadWaitingList` sau thêm và sau gỡ thành công, `loadMyOffers` sau từ chối). Bằng chứng: sau mỗi
  thao tác thêm, gỡ, chấp nhận, từ chối, `medbook:reload` phát đúng một lần; sau thêm, gỡ, từ chối, khu liên quan nạp
  lại đúng một lần (bản Phase 12: sau thêm và sau từ chối không phát; thao tác gỡ không chạy tới, xem L4).
- L10 -> `plan.md` mục thành phần hiện có bị sửa: thêm HT-CMP-20 (`js/main.js`) và HT-CMP-23 (`js/ui.js`), đã đối
  chiếu mã với `context/boi-canh-chung/06-thanh-phan-va-luong.md:51-58` (HT-CMP-19 `index.html`, `styles.css`; 20
  `main.js`; 21 `state.js`; 23 `ui.js`; 25 `patient.js`; 26 `staff.js`); cây file của `plan.md` ghi `ui.js` đã được duyệt.
- L12 -> câu "API-05 vẫn bắt buộc `type`; AC-3.11 được kiểm ở tầng API" (dữ kiện nhắc lại, không thuộc lựa chọn của
  Human) chuyển khỏi câu trả lời D-52 của `spec.md` và Decision của `research.md` R-11 sang Rationale của R-11; giữ
  "cùng mẫu với màn hình đặt lịch hiện có" và "Chấp nhận là một thao tác (SC-007)" vì nằm trong phương án Human đã chọn.
- Chấp nhận, không sửa (hạn chế đã biết): M4 ở trên; L7 (`dayLabel` hiện có trong `ui.js` dùng múi giờ của trình
  duyệt, còn bảng mục chờ dùng Asia/Ho_Chi_Minh); L14 (hàm `pad` lặp lại, `labels` là một đối tượng phẳng, chữ "30 giây"
  viết cứng ở `public/index.html:162`).
- Không phải lỗi (ghi lý do): L8 (U+00B7 không thuộc danh sách ký tự cấm); L9 (U+2500 chỉ có trong chú thích code,
  theo kiểu tiêu đề sẵn có của các file JS); L11 (khối duyệt bốn gạch đầu dòng sau Phase 11 bao đủ năm đề xuất, gạch
  đầu tiên chứa hai đề xuất).
- CX-04 -> Human D-54 (`spec.md` phiên 2026-12-10, `research.md` R-10, bảng CX, T138): đo bằng
  `node --experimental-test-coverage tests/run-serial.js` trên cơ sở dữ liệu kiểm thử riêng (có sẵn trong Node 20.9,
  không thêm dependency; kiểm ngày 2026-12-10: 262/262 test đạt, số liệu coverage gom từ tiến trình con của mọi file
  test); ngưỡng: mỗi file đích của T138 đạt ít nhất 80% số dòng và ít nhất 80% số nhánh; file đích: mọi file trong
  `src/engine/`, `src/services/offerService.js`, `src/services/waitingListService.js` và các repository do tính năng 001
  thêm (`offerRepository.js`, `offerRemainingSeconds.js`, `slotOverlap.js`, `waitingListRepository.js`). Không thêm
  script npm (chưa quyết định); T138 chưa đánh dấu. Không còn CX nào mở.
- Duyệt các AI đề xuất của Phase 12 (khối trên T131), trừ đề xuất về Từ chối (thay bằng L13): hàm `chip()` trong
  `ui.js`; vị trí hai khu và thứ tự NAV; ô lọc trạng thái, không có ô lọc chuyên khoa; mức ưu tiên không có mặc định;
  xóa biểu mẫu sau khi thêm; nút Gỡ không hỏi xác nhận; giờ theo Asia/Ho_Chi_Minh; màu chip; giữ "Hình thức" đã chọn
  qua các lần vẽ lại; chữ dự phòng cho nguyên nhân `superseded` không rõ; hẹn giờ bắt đầu trước lần nạp đầu; mọi mô tả
  khu, câu danh sách trống và toast.

AI đề xuất trong đợt sửa này (lựa chọn mới khi sửa, không thuộc các quyết định trên), **Human duyệt toàn bộ 7 đề xuất dưới đây ngày 2026-12-10** (tại checkpoint T131):

- Câu lỗi trong khu: "Không tải được danh sách đề xuất: " và "Không tải được danh sách chờ: " nối với thông báo của API
  (hằng `OFFERS_LOAD_ERROR`, `WAITLIST_LOAD_ERROR`), kiểu `.empty`. Lỗi của một lần polling nay cũng hiện trong khu thay
  cho toast (hệ quả của M1; hàm `pollOffers` bỏ, hẹn giờ gọi thẳng `loadMyOffers`).
- `loadAll` gọi hai hàm nạp mới trước `Promise.all` hiện có và không chờ chúng, nên `loadAll` kết thúc đúng lúc như ở
  HEAD; `updateSlot` chạy việc nạp bảng danh sách chờ song song với `loadManageSlots` rồi chờ cả hai.
- Khi chấp nhận hoặc từ chối có kết quả (thành công hay lỗi), lần nạp sau luôn dựng lại danh sách (`renderedOffersKey`
  về `null`) để thẻ không bị kẹt ở trạng thái khóa; phản hồi lỗi của `GET /api/my-offers` cũng theo quy tắc số thứ tự.
- Khóa so sánh của L5 là JSON của danh sách với `remainingSeconds` thay bằng việc thẻ còn phản hồi được hay không; khi
  API còn coi một thẻ là phản hồi được nhưng đếm ngược trên trình duyệt đã đóng thẻ đó (không còn ô đếm ngược), danh
  sách được dựng lại; thẻ có thêm thuộc tính `data-offer`.
- Biểu mẫu thêm mục chờ khóa mọi ô chọn và nút gửi; dấu yêu cầu là một `Symbol` để `finally` của yêu cầu cũ (sau khi
  đăng xuất) không mở khóa yêu cầu mới; lần gửi trùng khi đang chờ bị bỏ qua. Nút Gỡ mở lại trong `finally` theo mã mục
  chờ, nên sau khi gỡ thành công nút còn bấm được tới khi bảng nạp lại (bấm lần nữa nhận 409 "Chỉ gỡ được mục chờ đang
  hoạt động" như hiện nay).
- Khi người dùng đã đổi, toast kết quả của thao tác vừa xong vẫn hiện; chỉ bỏ phát `medbook:reload`, vẽ lại và xóa
  biểu mẫu. `logout()` theo thứ tự: dừng hẹn giờ, `showLogin()`, rồi xóa hai khu. Không thêm kiểu CSS cho điều khiển
  bị khóa (giữ mặc định của trình duyệt).
- Tài liệu: câu ghi các quyết định T131 thêm vào Decision của `research.md` R-11; lời ghi chú của `js/main.js`, `js/ui.js`
  trong cây file của `plan.md`; quy tắc của M3 (B-05, B-08, B-09 giữ số dòng sau T004) cùng câu nêu cơ sở số dòng ở
  đầu bảng B và ở mục Notes của `checklists/offer-engine.md`.

Kiểm chứng sau khi sửa: `npx eslint .` sạch; `npm test` hai lần trên CSDL kiểm thử riêng mới, mỗi lần 262 test: 262
đạt, 0 lỗi, 0 bỏ qua (backend không đổi); trình duyệt không giao diện trên CSDL riêng, cổng 4391: 88/88 điểm kiểm (42
điểm của Phase 12 chạy lại, 46 điểm mới), console chỉ có các dòng "Failed to load resource" của lỗi 400, 409 cố ý và
lỗi 500 giả lập. Lần chạy trên bản Phase 12: 42/42 điểm cũ xanh, 26 trong 43 điểm mới đỏ (một điểm là pha L4 dừng giữa
chừng vì hai lần gỡ đã xóa dòng). File: `public/js/main.js` 199 dòng, `public/js/views/patient.js` 417 dòng,
`public/js/views/staff.js` 394 dòng; mọi hàm dưới 50 dòng; không thêm dependency; backend không đổi.

Thử tay K-8 (Human, 2026-12-10 đến 2026-12-11; CSDL kiểm thử `medbook_k8_manual`, cổng 4391, `OFFER_TTL_MINUTES=2`):
đạt bước 1 (thêm mục chờ, toast `Thiếu priority`), 2, 3 (chấp nhận với hình thức `online`, đúng một lịch hẹn được
tạo), 4, 5.1 (mở lại slot đã chặn giờ, Huy nhận đề xuất ngay), 5.2 (từ chối) và gỡ mục chờ. Ngày 2026-12-11, trên
CSDL kiểm thử mới `medbook_k8_manual2` (lý do ở đoạn HT-GAP-01 dưới đây), Human thử nốt và xác nhận đạt: 5.3 (đề xuất
slot 12/12 09:00 cho Huy chuyển `expired`, thẻ hiện "Đề xuất đã hết hạn", không có nút) và 5.4, MA-08 (đề xuất slot
12/12 15:30 cho Nhi chuyển `superseded` với `entry_removed`, mục của Nhi `removed`, thẻ hiện "Đề xuất không còn hiệu
lực", không có nút; Engine chuyển slot sang Huy). Hai lưu ý ghi vào `quickstart.md` K-8: nút Mở lại chỉ thành công
với slot đã chặn giờ (HT-API-16); slot dùng để thử phải bắt đầu sau thời điểm hiện tại ít nhất 30 phút (FR-017).
**Human xác nhận K-8 đạt (2026-12-11); T131 đánh dấu [X].** T141 đóng ngày 2026-12-15 (dòng T141).

Quan sát khi thử tay, đều là khoảng trống có từ bản gốc, đã ghi trong `context/boi-canh-chung/08-khoang-trong.md` và
`spec.md` (Edge Cases) là ngoài phạm vi tính năng 001: (1) HT-GAP-05: nhân viên tạo được nhiều slot giống hệt nhau cho
cùng bác sĩ (ba slot 12/12 09:00 đến 09:30 của BS. Hùng); `createSlot` và bảng `slots` không đổi so với `ca374e1`; luật
trùng giờ của tính năng vẫn chặn một bệnh nhân nhận hai lịch cùng giờ, nhưng các slot trùng vẫn có thể được đề xuất cho
các bệnh nhân khác nhau, như luồng đặt trực tiếp hiện có. (2) HT-GAP-01: khởi động lại server trên `medbook_k8_manual`
thất bại vì seed đặt lại lịch mẫu mã 2 thành `confirmed` trên slot 7 trong khi lịch tạo từ đề xuất của An đang hoạt
động trên slot đó (`23505`, `one_active_appointment_per_slot`). Human quyết định (2026-12-11): ghi nhận, giữ ngoài phạm
vi, không sửa trong tính năng 001.

Phát hiện P-1 khi thử tay K-8 (2026-12-11): container PostgreSQL bị gỡ trong lúc server thử đang chạy; PostgreSQL cắt
các kết nối (`57P01 terminating connection due to administrator command`) và tiến trình Node sập với lỗi `Unhandled
'error' event` vì `src/db/pool.js` (bản gốc `ca374e1`) không đăng ký `pool.on("error")`. Lỗi có từ trước; sweeper dùng
pool mỗi 30 giây nên gần như lúc nào cũng có kết nối rảnh, làm lỗi dễ xảy ra hơn và làm mất ý của D-42 (lượt quét lỗi
thì ghi log, lượt sau vẫn chạy). Human quyết định (2026-12-11): sửa ngay, có test (`research.md` R-07).
Sửa P-1: `src/db/pool.js` đăng ký `pool.on("error")` ghi log mức error kèm mã lỗi; pool tự bỏ kết nối hỏng và mở kết
nối mới ở lần truy vấn sau. Test `tests/dbPool.test.js`: chạy `node server.js` thật với `PGAPPNAME` riêng, cắt kết nối
rảnh của server con bằng `pg_terminate_backend`, kiểm server còn sống, log có `57P01`, `/health` vẫn trả 200. Bằng
chứng (2026-12-11): RED trước khi sửa (server con sập với `Unhandled 'error' event`, `code: '57P01'`), GREEN sau khi
sửa; mutant bỏ listener làm test đỏ lại, file khôi phục giống hệt (sha1 trùng); `npm test` hai lần trên CSDL kiểm thử
riêng mới: 263 test, 263 đạt, 0 lỗi, 0 bỏ qua; `npx eslint .` sạch. Rủi ro còn lại: kết
nối đang được mượn ra khỏi pool mà bị cắt giữa hai câu lệnh vẫn có thể phát `error` không có listener. AI đề xuất chỉ
ghi nhận, không sửa; **Human quyết định sửa ngày 2026-12-15** (sau Phase 14). Đã sửa theo TDD: test mới trong
`tests/dbPool.test.js` chạy `tests/helpers/checkedOutClientProbe.js` ở tiến trình con (mượn kết nối bằng `getClient()`,
mở giao dịch, cắt đúng backend đó bằng `pg_terminate_backend`); đỏ đúng lý do trước khi sửa (`Unhandled 'error' event`,
mã 57P01, tiến trình thoát mã 1). Cách sửa trong `src/db/pool.js`: `pool.on("connect")` gắn listener ghi log vào mọi
kết nối ngay khi pool tạo ra nó, nên lỗi được bắt cả lúc kết nối đang được mượn lẫn lúc đang rảnh; listener `error` của
pool chỉ còn để pool không phát sự kiện không ai nhận, không ghi log lần hai. Kết nối hỏng từ chối câu lệnh kế tiếp nên
service nhận lỗi qua promise như mọi lỗi CSDL khác; mọi chỗ mượn kết nối đều trả lại trong `finally`, và khi trả về
`pg-pool` tự bỏ kết nối có `_queryable` sai. Đột biến (bản gốc sao lưu ở thư mục tạm, khôi phục byte cho byte, sha khớp):
bỏ listener `connect` làm cả hai test của file đỏ; bỏ listener `error` của pool làm test kết nối rảnh đỏ. `npm test`
hai lần trên CSDL kiểm thử riêng mới: 276 test, 276 đạt, 0 lỗi, 0 bỏ qua; `npx eslint .` sạch.

---

## Phase 13: Kiểm thử bổ sung từ AC (bước 22, CT-10)

**Purpose**: chuỗi đầu cuối qua HTTP, đồng thời xuyên thành phần, hồi quy, đối chiếu ma trận phủ AC. Test của từng
CT đã viết trong CT đó; phase này chỉ thêm phần xuyên story.

- [X] T132 CT-10 - Test chuỗi đầu cuối `quickstart.md` K-2 -> K-3 trong `tests/offerFlows.test.js`: Linh hủy lịch ở S -> An thấy đề xuất ở `GET /api/my-offers` -> An chấp nhận `in_person` -> nhân viên thấy lịch `booked` và xác nhận được -> mục An `fulfilled` (AC-2.1, AC-3.1, AC-5.2; SC-001, SC-002) Bằng chứng (CT-10, 2026-12-11): `tests/offerFlows.test.js` "AC-2.1 AC-3.1 AC-5.2 SC-001 SC-002 K-2 then K-3 over HTTP: Linh cancels S, An sees exactly one pending offer on her next GET /api/my-offers, accepts in person, staff see the booked appointment and confirm it, and An's entry is fulfilled". Mọi thao tác của người dùng đi qua HTTP (slot S tạo bằng `POST /api/slots` của nhân viên); SQL chỉ dùng để kiểm kết quả và tính ngày theo giờ Việt Nam (AI đề xuất, Human duyệt ngày 2026-12-11). Test xanh ngay vì hành vi đã có từ CT-02 đến CT-08; đột biến (bản gốc sao lưu ở thư mục tạm, khôi phục byte cho byte, sha256 khớp): bỏ lời gọi Engine sau khi hủy lịch trong `src/services/appointmentService.js` làm test đỏ (`người dùng 1 phải thấy đúng một đề xuất pending cho slot 13`). Xanh 1/1
- [X] T133 CT-10 - Test chuỗi `quickstart.md` K-5 trong `tests/offerFlows.test.js`: Huy, Nhi `normal`, Huy vào trước -> Huy nhận (AC-2.4); Huy từ chối -> Nhi nhận (AC-4.1); Nhi để hết hạn (`sweepOnce()`) -> không còn `pending`, S `available`, cả hai mục `active` (AC-4.4; BR-12) Bằng chứng (CT-10, 2026-12-11): `tests/offerFlows.test.js` "AC-2.4 AC-4.1 AC-4.4 BR-12 K-5 over HTTP: Huy and Nhi both normal, Huy joined first and gets S; Huy declines and Nhi gets S for 15 minutes; Nhi lets it expire and after a sweep S has no pending offer, stays available and both entries stay active" (hết hạn bằng `expireOffer` rồi gọi trực tiếp `sweepOnce()`). Xanh ngay; đột biến (bản gốc sao lưu ở thư mục tạm, khôi phục byte cho byte, sha256 khớp): đảo thứ tự vào trước thành `w.created_at desc` trong truy vấn ứng viên của `src/repositories/offerRepository.js` làm test đỏ (`người dùng 4 phải thấy đúng một đề xuất pending cho slot 13`); bỏ lời gọi Engine sau khi từ chối trong `src/services/offerService.js` làm test đỏ (`người dùng 5 ...`). Xanh 1/1
- [X] T134 CT-10 - Tự động hóa `quickstart.md` K-4, K-4b, K-5b, K-6, K-7, K-7b qua HTTP trong `tests/offerFlows.test.js` (AC-3.2, AC-3.3, AC-3.12, AC-4.9, AC-4.10, AC-3.6, AC-4.3, AC-2.8, AC-6.3) Bằng chứng (CT-10, 2026-12-11): chín test trong `tests/offerFlows.test.js`: K-4 "AC-3.2 K-4 over HTTP: Linh books S directly while An holds the offer; ...", "AC-3.3 K-4 over HTTP: staff block S while An holds the offer; ..."; K-4b "AC-3.12 D-27 K-4b over HTTP: after An books another doctor at 09:15-09:45, ...", "AC-3.12 D-31 FR-031 K-4b over HTTP: a direct booking at 09:30-10:00 only touches S at the edge, so accepting S succeeds"; K-5b "AC-4.9 AC-4.10 D-34 K-5b over HTTP: after Linh books S, An's decline gets 409 ...", "AC-4.9 D-34 K-5b over HTTP, no action from An: ..."; K-6 "AC-3.6 AC-4.3 BR-09 K-6 over HTTP: ..."; K-7 "AC-2.8 BR-16 K-7 over HTTP: ..."; K-7b "AC-6.3 MA-08 D-29 D-35 K-7b over HTTP: ...". AI đề xuất, Human duyệt ngày 2026-12-11: K-7 dùng Huy làm ứng viên vì Huy không có lịch mẫu nào, nên kết quả không phụ thuộc giờ chạy; thêm mã MA-08 vào tên test K-7b (thông báo 409 `Đề xuất không còn hiệu lực` của đề xuất bị thay thế vì gỡ mục chờ, D-35). Xanh ngay; đột biến (bản gốc sao lưu ở thư mục tạm, khôi phục byte cho byte, sha256 khớp), mỗi kịch bản ít nhất một: `acceptLocked` bỏ kiểm slot còn `available` làm hai test K-4 đỏ (500 do chỉ mục `one_active_appointment_per_slot`); bỏ kiểm trùng giờ ở `assertSlotBookable` làm test D-27 đỏ; tính chạm mép là trùng (`<=` trong `src/repositories/slotOverlap.js`) làm test D-31 đỏ; `declineLocked` bỏ kiểm slot làm test K-5b từ chối đỏ; lượt quét bỏ bước `superseded` làm test K-5b không thao tác đỏ; lượt quét không gọi Engine sau bước `expired` làm test K-6 đỏ; `LEAD_TIME_MINUTES` bằng 0 làm test K-7 đỏ; gỡ mục chờ không đổi đề xuất sang `superseded` làm test K-7b đỏ. Xanh 9/9
- [X] T135 CT-10 - Test đồng thời xuyên thành phần trong `tests/offerFlows.test.js` (SC-004; AC-2.11, AC-3.4, AC-3.5, AC-4.6, AC-4.7, MA-07): trên cùng slot, trộn các thao tác hủy, mở lại, đặt trực tiếp, chặn giờ, chấp nhận, từ chối, `sweepOnce()`, gỡ mục chờ theo thứ tự giả ngẫu nhiên có hạt giống cố định, lặp `MIXED_CONCURRENCY_ROUNDS` vòng; sau mỗi vòng `assertInvariants()` trả 0 dòng (I-W1 đến I-W7, I-H1), không có 500, không bế tắc Bằng chứng (CT-10, 2026-12-11): `tests/offerFlows.test.js` "SC-004 AC-2.11 AC-3.4 AC-3.5 AC-4.6 AC-4.7 MA-07 cancel, reopen, direct booking, block, accept, decline, sweep and removal mixed on one slot in a seeded pseudo-random order keep every invariant, give only contract outcomes, never a 500 and never deadlock" (50 vòng; 3,6 và 3,9 giây trong hai lần `npm test` của T136). Mỗi vòng: reset dữ liệu, S của bác sĩ Hùng, An `urgent`, Huy `high`, Nhi `normal`, trạng thái đầu là S có đề xuất `pending` (còn hạn, còn `EXPIRY_EDGE_MS`, hoặc đã quá hạn), S `booked` (Linh đặt) hoặc S bị chặn giờ; gửi đồng thời 3 đến 5 thao tác qua HTTP (`sweepOnce()` gọi trực tiếp); kết quả kiểm bằng `assertInvariants()`, tập kết quả được phép của từng thao tác theo hợp đồng, không có `console.error` (500, lỗi Engine, 40P01) và hạn 10 giây mỗi vòng (treo là bế tắc), không cố định bên thắng. AI đề xuất, Human duyệt ngày 2026-12-11: hạt giống 20261211 và bộ sinh đồng dư tuyến tính 32 bit; kịch bản có đề xuất được chọn gấp đôi; An làm mới danh sách đề xuất tối đa 3 lần cách 10 ms; kế hoạch được kiểm trước khi chạy là phủ đủ tình huống của từng mã trong tên test; kiểm thêm ngoài bất biến: slot có lịch hoạt động thì `booked` (R-04), số lần chấp nhận 200 bằng số đề xuất `accepted` (AC-3.5), đã có lịch từ đề xuất thì S không còn `pending` (AC-4.6), không đề xuất nào bị hai lượt quét cùng đổi (AC-4.7); chuyển `setExpiresIn` từ `tests/offerSweeper.test.js` sang `tests/helpers/sweepFixtures.js` để dùng chung. Xanh ngay; đột biến (bản gốc sao lưu ở thư mục tạm, khôi phục byte cho byte, sha256 khớp): mở lại slot dù còn lịch hoạt động (bỏ kiểm đếm trong `src/services/slotService.js`) làm test đỏ (`vòng 6 ...: R-04: S có lịch hoạt động`). Không bị T135 bắt sau ba lần chạy mỗi đột biến: đảo thứ tự khóa slot -> bệnh nhân trong `acceptLocked` và bỏ lượt đọc lại đề xuất dưới khóa; hai đột biến này bị test đích có rào chắn bắt: `tests/offerAccept.test.js` ("AC-3.5 BR-07 R-13 two concurrent accepts ...", "AC-4.6 R-13 the locked re-read keeps the offer row until commit ...") và `tests/waitlistRemove.test.js` ("MA-07 EF-14 RSK-12 IS-12 An accepting while staff remove her entry ...", 40P01). File 680 dòng, không cần tách. Xanh 1/1
- [X] T136 CT-10 - Hồi quy SC-006: `npm test` trên CSDL kiểm thử riêng xanh toàn bộ; `git diff 7667113 -- tests/api.test.js` rỗng; 16 endpoint HT-API-01 đến HT-API-16 không đổi hợp đồng (Nguyên tắc I v1.0.1; FR-024); bản sửa 500 -> 401 của D3-27, D3-29 đã có RT-01 đến RT-04 Bằng chứng (CT-10, 2026-12-11): `npm test` 275/275 hai lần, mỗi lần trên một CSDL kiểm thử riêng mới (`medbook_ct10_run1`, `medbook_ct10_run2`; 28,1 và 28,0 giây; 0 skipped); `git diff 7667113 -- tests/api.test.js` rỗng (14 test của `tests/api.test.js` xanh); `git diff 7667113 -- src/routes server.js`: `auth.routes.js`, `doctors.routes.js`, `appointments.routes.js` không đổi; `server.js` chỉ thêm gắn `offers.routes.js`, kiểm cấu hình đề xuất và `startSweeper()` trong `start()`; `waitingList.routes.js` chỉ thêm API-03 và ánh xạ `URIError` trong router của danh sách chờ. RT-01, RT-02, RT-04 (`tests/auth.regression.test.js`) và RT-03 (`tests/auth.unit.test.js`) xanh
- [X] T137 CT-10 - Kiểm ma trận phủ AC (Nguyên tắc VIII): `grep -ohE "AC-[1-6]\.[0-9]+" tests/*.test.js | sort -u` đủ 53 mã; mỗi MA-03 đến MA-08 có trong tên test; thêm mã MA-04 vào tên hai test API-02 hiện có ở `tests/waitlist.test.js`, `tests/waitlist.unit.test.js` (T018); cập nhật cột Trạng thái của ma trận cuối file `specs/001-waiting-list/tasks.md` Bằng chứng (CT-10, 2026-12-11): lệnh grep liệt kê đủ 53 mã, trùng khớp tập mã AC của `spec.md`; mọi mã AC và MA-03 đến MA-08 có trong tên test (MA-03 `offerSweeper.test.js`; MA-04 `offerDecline.test.js`, `offerService.unit.test.js`, `waitlist.test.js`, `waitlist.unit.test.js`, `waitlistRemove.test.js`; MA-05 `myOffers.test.js`; MA-06 `offerEngine.test.js`; MA-07, MA-08 `waitlistRemove.test.js`, `offerFlows.test.js`); hai test API-02 đổi tên thành "MA-04 API-02 filters by status (default active) and specializationId, and rejects an unknown status" và "MA-04 API-02 listEntries accepts fulfilled and removed and rejects any other status" (chỉ thêm tiền tố, xanh 18/18 mỗi file); ma trận cuối file đã cập nhật
- [X] T138 CT-10 - Báo cáo coverage của bước 22 cho `src/engine/`, `src/services/offerService.js`, `src/services/waitingListService.js` và repository mới; đo theo Human D-54 (CX-04 đã giải quyết ngày 2026-12-10 tại T131): chạy `node --experimental-test-coverage tests/run-serial.js` với `DATABASE_URL` trỏ tới cơ sở dữ liệu kiểm thử riêng (cờ có sẵn trong Node 20.9, không thêm dependency, không thêm script npm); đạt khi mỗi file đích có ít nhất 80% số dòng và ít nhất 80% số nhánh; file đích: mọi file trong `src/engine/`, `src/services/offerService.js`, `src/services/waitingListService.js` và các repository do tính năng 001 thêm (`src/repositories/offerRepository.js`, `offerRemainingSeconds.js`, `slotOverlap.js`, `waitingListRepository.js`). Task quy trình (finding G4): không chứng minh FR, SC hay AC nào, chỉ cung cấp số liệu cho code review ở bước 23 Bằng chứng (CT-10, 2026-12-11): chạy trên CSDL kiểm thử riêng mới `medbook_ct10_cov`, 275/275 xanh; dòng/nhánh/hàm (%): `offerConfig.js` 100/100/100; `offerEngine.js` 98,66/95,56/100 (chưa phủ dòng 31, 32: ném lỗi khi `slotId` không hợp lệ); `offerSweeper.js` 96,91/87,50/100 (dòng 29 đến 31: rollback lỗi); `offerService.js` 100/100/100; `waitingListService.js` 100/97,56/100; `offerRepository.js` 100/91,89/100; `offerRemainingSeconds.js` 100/100/100; `slotOverlap.js` 100/100/100; `waitingListRepository.js` 100/83,33/100. Cả 9 file đích đạt ngưỡng 80% dòng và 80% nhánh của D-54

---

## Phase 14: Polish & Cross-Cutting Concerns

**Purpose**: kiểm tuân thủ constitution và kiểm chứng thủ công trước code review (bước 23).

- [X] T139 [P] CT-02 đến CT-10 - Tuân thủ constitution: `node -e "console.log(Object.keys(require('./package.json').dependencies))"` chỉ `[ 'express', 'pg' ]` (II); `grep -rnE "services/|routes/" src/engine/` rỗng (III); rà SQL mới trong `src/repositories/offerRepository.js`, `src/repositories/waitingListRepository.js`, `src/repositories/slotRepository.js`, `src/repositories/appointmentRepository.js` chỉ dùng tham số `$n`, không nối chuỗi giá trị (IV); `npm run lint` sạch Bằng chứng (2026-12-15, trên commit `15c7388`): (II) lệnh in `[ 'express', 'pg' ]`. (III) `grep` rỗng (mã thoát 1); `src/engine/offerEngine.js` và `src/engine/offerSweeper.js` chỉ `require` `../db/pool`, `../repositories/*` và file cùng thư mục `src/engine/` (đúng constitution v1.0.3). (IV) rà mọi nội suy `${...}` và phép `+` trong bốn repository và `src/repositories/slotOverlap.js`: chỉ là mảnh SQL hằng (`REMAINING_SECONDS_SQL`, `PRIORITY_RANK`, `VIETNAMESE_COLLATION`, `ISO_UTC_FORMAT`, `NO_OVERLAPPING_*`, `ENTRY_HAS_NO_PENDING`, `NOT_REFUSED_THIS_SLOT`, `TAKEN_SLOT_WITH_PENDING`, `AVAILABLE_SLOT_WITH_OVERDUE`), mệnh đề `where` hằng có `$1` truyền từ code (`offerSelect`, `entrySelect`, `slotSelect`, `appointmentSelect`), chỉ số tham số `$${params.length}` do code sinh, hoặc alias bảng do code truyền và được `assertAlias` kiểm theo `/^[a-z_][a-z0-9_]*$/` (`sameDateOverlapSql`); mọi giá trị đầu vào đi qua mảng tham số. Ngoài `src/repositories/`, `src/` chỉ gọi `query` cho `begin`, `commit`, `rollback`, savepoint, `select set_config('lock_timeout', $1, true)` của lượt quét, và SQL hằng của `src/db/migrate.js`, `src/db/seed.js`. `npm run lint`: `ESLint: No issues found`. Không phát hiện vi phạm; không sửa code
- [X] T140 [P] CT-02 đến CT-08 - Thử tay `specs/001-waiting-list/quickstart.md` K-0 đến K-7b trên CSDL riêng (không phải `medbook`; HT-GAP-14), đối chiếu kỳ vọng của từng kịch bản Bằng chứng (2026-12-15, trên commit `15c7388`; **Human xác nhận T140 đạt ngày 2026-12-15**): AI chạy các lệnh curl của quickstart bằng một script tạm (không đưa vào repo); mỗi kịch bản dựng lại CSDL `medbook_t140` (migrate, seed) và khởi động `node server.js` ở cổng 4392; CSDL đã xóa sau khi chạy. Kết quả khớp kỳ vọng ở mọi kịch bản. K-0: `OFFER_TTL_MINUTES=30`, `=abc` thoát mã 1 với "phải là số nguyên từ 1 đến 29 phút"; `OFFER_SWEEP_INTERVAL_SECONDS=61` thoát mã 1 với "từ 5 đến 60 giây"; `OFFER_TTL_MINUTES=29` khởi động, `remainingSeconds` 1739; không đặt biến: 899 (AC-4.11). K-1: 201 `active`, `pendingOffer` null, danh sách có `patientName`, `patientPhone`; gửi lại 409; `rat-gap` 400; `doctorId` 2 400; bệnh nhân gọi 403. K-2: đặt 201, hủy 200 (cùng dạng phản hồi cũ); An có đúng một đề xuất `pending` cho slot 3, `remainingSeconds` 899, slot 3 `available`; nhân viên gọi API-04 403; tạo slot mới và đổi giờ slot 3: 0 đề xuất (AC-2.9); chặn giờ rồi mở lại slot 3: An có đề xuất `pending` (AC-2.2). K-3: `{}` 400 `Thiếu type`, `video` 400 `Hình thức khám không hợp lệ`, đề xuất vẫn `pending`; Linh chấp nhận 403; An chấp nhận `in_person` 200 (`accepted`, lịch `booked`), lịch có trong `GET /api/my-appointments` của An và `GET /api/appointments` của nhân viên, xác nhận 200 `confirmed`; mục chờ của An ở danh sách `fulfilled`; gửi lại 409 `Đề xuất không còn hiệu lực`; biến thể `online`: lịch `type = online`. K-4: Linh đặt trực tiếp 201 rồi An chấp nhận 409 `Khung giờ không còn khả dụng`, đề xuất `superseded` (`slot_taken`), mục chờ `active`; biến thể nhân viên chặn giờ cho cùng kết quả. K-4b: slot bác sĩ 5 09:15-09:45 do An đặt: chấp nhận 409 `Đã có lịch hẹn khác trùng giờ`, đề xuất `pending`, slot 3 `available`, An từ chối 200; slot 09:30-10:00 (chạm mép): chấp nhận 200 (D-31). K-5: Huy nhận đề xuất trước Nhi; Huy từ chối 200, Nhi có đề xuất `pending` cho slot 3, mục chờ của Huy `active`; Nhi từ chối: 0 đề xuất `pending` cho slot 3, slot `available`. K-5b (chu kỳ quét 60 giây): An từ chối 409 `Khung giờ không còn khả dụng`, đề xuất `superseded` (`slot_taken`), Huy 0 đề xuất, An `active`, gửi lại chấp nhận hoặc từ chối 409 `Đề xuất không còn hiệu lực`; biến thể không thao tác (chu kỳ 5 giây): sau 7 giây đề xuất `superseded` (`slot_taken`), Huy 0 đề xuất. K-6 (`OFFER_TTL_MINUTES=1 OFFER_SWEEP_INTERVAL_SECONDS=10`): đề xuất của An `expired`, Huy có đề xuất `pending` cho slot 3, An `active`; vòng chờ kiểm 2 giây một lần, bắt đầu trước lệnh đặt lịch, ghi nhận sau 72 giây (khớp "tối đa khoảng 70 giây" trong sai số của vòng chờ); với chu kỳ quét 60 giây, chấp nhận lúc đã quá hạn và trước lượt quét kế: 409 `Đề xuất đã hết hạn`, không tạo lịch (AC-3.6). K-7 (ứng viên Huy, như T134): slot bắt đầu sau 20 phút: 0 đề xuất, slot `available`; sau 40 phút: 1 đề xuất. K-7b: gỡ mục chờ 200, mục `removed`, đề xuất của An `superseded` (`entry_removed`), Huy có đề xuất `pending` cho slot 3, An chấp nhận đề xuất cũ 409 `Đề xuất không còn hiệu lực`. Hai lỗi trích dẫn chuỗi trong chính script làm hai bước đầu không chạy (kiểm lịch hẹn của K-3, tạo slot của AC-2.9); đã sửa script và chạy lại hai bước đó trên CSDL mới, kết quả ghi ở trên. Không phát hiện lỗi của ứng dụng
- [X] T141 CT-09 - Thử tay giao diện `specs/001-waiting-list/quickstart.md` K-8 trên `public/` (tài khoản `mai.staff@medbook.local`, `linh@medbook.local`, `an@medbook.local`): AC-1.1 (biểu mẫu), AC-2.1 (thẻ, đếm ngược trong một chu kỳ polling), AC-3.1, AC-3.10, AC-3.11 (chọn hình thức khám), AC-4.10 và MA-08 (thông báo theo nguyên nhân, không có nút phản hồi), FR-018 (đề xuất `pending` quá hạn hiện "Đề xuất đã hết hạn"), AC-5.1 (bảng), AC-6.1 (nút gỡ). Đo theo D-45 (finding I3): SC-007 bấm giờ từ lúc bệnh nhân mở danh sách đề xuất tới khi Chấp nhận hoặc Từ chối hoàn tất bằng một thao tác trên thẻ, đạt khi dưới 1 phút; SC-008 nhân viên biết slot, người được đề xuất và hạn phản hồi chỉ bằng một lần xem khu Danh sách chờ Bằng chứng (2026-12-15, trên commit `15c7388`): phần K-8 (AC-1.1, AC-2.1, AC-3.1, AC-3.10, AC-3.11, FR-018 với đề xuất `expired`, MA-08, AC-5.1, AC-6.1) đã được Human thử tay và xác nhận đạt ở T131 (2026-12-10 đến 2026-12-11, ghi chú dưới T131). Ngày 2026-12-15 thử thêm phép đo D-45 trên CSDL kiểm thử `medbook_t141`, cổng 4391 (đã xóa sau khi thử): AI dựng sẵn đề xuất `pending` cho An (slot 3, Linh đặt rồi hủy qua API), rồi cho Huy (slot 8) sau khi An đã chấp nhận; Human thao tác trên giao diện. SC-008: Mai thấy slot, người được đề xuất và hạn phản hồi trong một lần xem khu Danh sách chờ. SC-007: An mở danh sách đề xuất, chọn hình thức rồi Chấp nhận; Huy mở danh sách đề xuất rồi Từ chối; mỗi lần một thao tác trên thẻ, dưới 1 phút (Human không ghi số giây cụ thể). Trạng thái CSDL sau khi thử: đề xuất 1 (An, slot 3) `accepted`, lịch 4 của An `booked` `in_person`, mục chờ An `fulfilled`, slot 3 `booked`; đề xuất 2 (Huy, slot 8) `declined`, mục chờ Huy `active`, slot 8 `available`, không có đề xuất mới. **Human xác nhận T141 đạt ngày 2026-12-15.** Giới hạn: thông báo `slot_taken` "Khung giờ không còn khả dụng" trên thẻ (một nhánh của AC-4.10) chưa được quan sát trên trình duyệt ở T128, T131 hay T141; nhánh này dùng chung `closedOfferText` và nhãn của T120 với `entry_removed` đã quan sát, phần API của nó có test ở T074, T097, T134 và K-5b của T140 (AI đề xuất coi là đủ; **Human duyệt ngày 2026-12-15**)

---

## Bất nhất và chỗ thiếu nguồn (chuyển cho `/speckit-analyze`)

Cột "Vị trí" ghi số dòng của đoạn liên quan; cột "Xử lý" ghi kết quả của bước 15 và T004. Dẫn chiếu tới `spec.md`,
`plan.md`, `contracts/offers.md`, `quickstart.md` được đồng bộ lại theo số dòng ngày 2026-12-10 ở T131 (finding M3),
trừ B-05, B-08, B-09 giữ số dòng sau T004 vì ghi vị trí lúc phát hiện: B-05 là bảng đối chiếu số dòng cũ của
`task-plan.md`; đoạn của B-08, B-09 được viết lại khi Human chốt D-49, D-50 (cùng cách làm với B-09 ở finding F8).
Dẫn chiếu tới file khác (`research.md`, `data-model.md`, `contracts/README.md`, artifact WB-2, WB-3) giữ số dòng
sau T004.

| Mã | Nội dung | Vị trí | Task bị ảnh hưởng | Xử lý |
| --- | --- | --- | --- | --- |
| B-01 | Thứ tự "đề xuất sang `accepted` rồi tạo lịch hẹn, cuối cùng gắn `appointment_id`" mâu thuẫn CHECK `appointment_id` (có giá trị khi và chỉ khi `accepted`); CHECK của PostgreSQL không hoãn được nên câu đầu tiên sẽ lỗi | `plan.md:246-258` (F-W3), `research.md:359-362` (R-13 bước 7), `contracts/offers.md:88-92`, `data-model.md:117`, `InteractionFlow.md:58` so với `data-model.md:69, 80` | T064, T067 (AI đề xuất tạo lịch hẹn trước, `markAccepted` ghi `status` và `appointment_id` cùng câu) | Đã sửa ở bước 15 (finding I1) tại các vị trí bên trái của thư mục tính năng; `InteractionFlow.md` là artifact WB-2 đã nộp, không sửa |
| B-02 | Chu kỳ quét còn ghi "AI đề xuất" dù D-41 đã chốt; bảng nguồn của research chỉ tới D-37 | `plan.md:36` (dòng AI đề xuất), `plan.md:189` (CMP-03), `research.md:254`, `research.md:11` so với `spec.md:200-203`, `research.md:275` | T004 | Đã sửa ở T004: bảng nguồn của `research.md` thêm D-38 đến D-46; dòng AI đề xuất của `plan.md` ghi chu kỳ quét đã được Human chốt ở D-41; CMP-03, R-07 đã ghi D-41 từ `367d2c0` |
| B-03 | Cây file và Testing của plan thiếu file đã có (`tests/waitlist.unit.test.js` trong cây, `tests/waitlist.qa.test.js`, `tests/qa/`, `tests/auth.*.test.js`, `tests/run-serial.js`, `src/repositories/doctorRepository.js` đã sửa ở `98b5acd`) và thiếu `public/js/main.js` cần cho polling, điều hướng (R-11) | `plan.md:49-57`, `plan.md:114-177` | T004, T129 | Đã sửa ở T004 (finding U4, B-03): Testing và cây file của `plan.md` liệt kê file đã có, file test mới, `tests/helpers/offerFixtures.js`, `public/js/main.js` |
| B-04 | Danh sách test đồng thời bắt buộc chỉ có 6 AC; thiếu các luồng chạm chỉ mục duy nhất: mở lại đồng thời, hai slot cùng trống, từ chối đồng thời, thêm lại sau gỡ, chấp nhận cùng gỡ, Engine cùng gỡ | `plan.md:88`, `research.md:297-299` | T036, T037, T045, T070, T106, T112, T113 | Đã sửa ở T004 (finding I5): danh sách khớp câu cuối của ma trận phủ AC |
| B-05 | `task-plan.md` dẫn số dòng cũ (`spec.md:685-702` nay là `spec.md:749-766`; `spec.md:188-231` nay là `spec.md:235-278`; `spec.md:538-539` nay là `spec.md:590-591`; `plan.md:146-158` nay là `plan.md:180-192`; `plan.md:107-138` nay là `plan.md:114-172`; `plan.md:164-183` nay là `plan.md:200-217`); ghi chú CT-02, CT-05, CT-07, CT-09, CT-10 còn "Cần xác nhận" dù D-38 đến D-44 đã chốt (trừ bố cục thẻ); mục 6 đã ghi trạng thái chốt | `task-plan.md:18-19, 111, 151, 179, 206, 220, 366-376` | Không (tài liệu WB-3) | Đã biết, không sửa: `task-plan.md` là artifact WB-3 đã nộp; nguồn đúng là `spec.md`, `plan.md` hiện tại và file này |
| B-06 | Design context chưa đồng bộ phiên 2026-12-09: MA-03 đến MA-08 "còn mở", MB-01 đến MB-03 "Cần xác nhận", IS-02 đề xuất 5 đến 30 trong khi D-41 chọn 5 đến 60 | `RequirementTraceability.md:157, 163-165, 187-189, 197` | Không | Đã biết, không sửa: `RequirementTraceability.md` là artifact WB-2 đã nộp; nguồn đúng là `spec.md` phiên 2026-12-09 (D-38 đến D-44) |
| B-07 | Bảng lỗi mới của contracts ghi cột tiêu chí "-" cho API-02 400, API-03 404 (nay là MA-04 theo D-44); dòng 404 `Không tìm thấy đề xuất` và 409 `Đề xuất đã hết hạn` ghi API-05, API-06 với AC-3.8, AC-3.6 trong khi hai AC này chỉ nói về chấp nhận (vế API-06 là MA-04) | `contracts/README.md:59, 64, 65, 69` | T018, T077, T110 | Đã sửa ở T004: cột Tiêu chí ghi MA-04 (D-44) ở `contracts/README.md` mục 3 và bảng lỗi API-06 của `contracts/offers.md`, kèm câu giải thích mã MA |
| B-08 | Giá trị `lock_timeout` của lượt quét chưa có nguồn (Human chỉ chấp nhận việc dùng) | `research.md:249-253`, `plan.md:183`, `InteractionFlow.md:198` | T093 (CX-01) | T004 giữ **Cần xác nhận** (CX-01); đã giải quyết 2026-12-10 bằng Human D-49 (2 giây, `SWEEP_LOCK_TIMEOUT_MS = 2000`), ghi ở `spec.md` phiên 2026-12-10, `research.md` R-07, `plan.md` CMP-02 |
| B-09 | Không nêu lượt quét đầu tiên chạy ngay khi khởi động hay sau một chu kỳ | `research.md:235-258`, `spec.md:590-591` | T090, T094 (CX-05) | T004 giữ **Cần xác nhận** (CX-05); đã giải quyết 2026-12-10 bằng Human D-50 (lượt quét đầu tiên chạy ngay khi khởi động), ghi ở `spec.md` phiên 2026-12-10 và Edge Cases, `research.md` R-07, `plan.md` CMP-02 |
| B-10 | "S bắt đầu sau đúng 30 phút" (AC-2.8) không kiểm được chính xác khi Engine dùng `now()` của CSDL và không có cơ chế tiêm đồng hồ; task kiểm biên bằng cộng trừ 10 giây | `spec.md:399-401` | T029 | Đã sửa ở T004 (finding A2): sai số `LEAD_TIME_TOLERANCE_SECONDS = 10` ghi ở `research.md` R-10, AI đề xuất, Human duyệt ở T042. Ở T042 thêm test ghim đúng biên: chèn slot và kiểm lead time trong cùng một giao dịch, nơi `now()` cố định (L4) |
| B-11 | FR-017, AC-4.3, SC-003 nêu "tối đa 60 giây" không điều kiện, trong khi D-41 chấp nhận chu kỳ sát 60 có thể vượt 60 giây | `spec.md:530, 746-748, 873-875` so với `spec.md:200-203` | T083 (kiểm với chu kỳ mặc định 30) | Đã sửa ở T004 (finding A1): các câu là yêu cầu ở `spec.md` (AC-4.3, AC-4.9, Edge Cases, FR-032, BR-09, SC-003), `data-model.md`, `contracts/offers.md`, `research.md` ghi "với chu kỳ quét mặc định (D-41)"; cặp Q/A của Clarifications giữ nguyên |
| B-12 | `quickstart.md` mục 4 ghi test mới chỉ ở `tests/waitlist.test.js` | `quickstart.md:174` | T004 | Đã sửa ở T004: `quickstart.md` mục 4 và câu cuối mục 5 |
| B-13 | Nguồn của data model chưa liệt kê D-38, D-39 dù chỉ mục `appointment_offers_slot_patient_idx` hiện thực điều kiện (e) theo bệnh nhân | `data-model.md:7-11, 79` | T038 | Đã sửa ở T004 (finding I6): dòng nguồn và chú thích chỉ mục của `data-model.md` |
| B-14 | Plan không gán hàm khóa dòng bệnh nhân (R-05 bước 5, R-13) cho repository nào; CMP-04 chỉ nêu "khóa dòng mục chờ" | `plan.md:190`, `research.md:198-200` | T039 (AI đề xuất đặt ở `waitingListRepository`) | Đã sửa ở T004 (finding U4): `plan.md` CMP-04 và `research.md` R-05 bước 5 gán `lockPatientForUpdate` cho `waitingListRepository` (AI đề xuất) |

---

## Kết quả `/speckit-analyze` (2026-12-09) và xử lý ở bước 15

`/speckit-analyze` chạy trên bản tài liệu sau D-45: 30 finding (CRITICAL 2, HIGH 5, MEDIUM 12, LOW 11); độ phủ FR
32/32, SC 8/8, AC 53/53. Theo bước 15 của hướng dẫn, CRITICAL và HIGH được sửa ở tài liệu; MEDIUM và LOW chỉ liệt kê,
xử lý trong T004 trước Phase 2 (đã xử lý ngày 2026-12-09, cột Xử lý ghi nơi sửa).

| ID | Mức | Nội dung | Xử lý |
| --- | --- | --- | --- |
| C1 | CRITICAL | Bản sửa 500 -> 401 (D3-27, D3-29) trái câu chữ Nguyên tắc I trong khi plan ghi PASS | Human chọn sửa constitution: v1.0.1 làm rõ Nguyên tắc I; plan, FR-024, SC-006, T136 cập nhật |
| C2 | CRITICAL | BR-06, BR-10, BR-11, BR-14 có nhiều thành phần chịu trách nhiệm (Nguyên tắc VI) | Human chọn một chủ cho mỗi BR, thêm cột "Điểm thực thi" ở `plan.md` |
| I1 | HIGH | Thứ tự chấp nhận cũ (đổi đề xuất trước, tạo lịch hẹn sau) vướng CHECK không hoãn được | Sửa `plan.md` F-W3, `research.md` R-13, `contracts/offers.md`, `data-model.md` theo T067 |
| I2 | HIGH | I-W7 ghi "luôn" nhưng đổi giờ slot (R-26) có thể làm slot bắt đầu trước hạn phản hồi | Human chọn D-46: chặn chấp nhận slot đã bắt đầu (FR-033, T142); I-W7 giới hạn ở thời điểm tạo |
| U1 | HIGH | Gỡ mục chờ có khe hở làm mục `removed` còn đề xuất `pending` (I-W6) | Human chọn: luôn đọc lại sau khi khóa bệnh nhân, chạy lại một lần, vẫn lệch thì 500; T113, T117 cập nhật |
| C3 | HIGH | T004 (sửa tài liệu) không chặn code | T004 thành phụ thuộc của Phase 2 và T067 |
| C4 | HIGH | CT-01 hiện thực trước `/speckit-tasks`, `/speckit-analyze` chưa được biện minh | Ghi ở Complexity Tracking của `plan.md` (nguồn D3-01) |
| A1, A2, A3 | MEDIUM, LOW | Còn chỗ ghi "tối đa 60 giây" không điều kiện; sai số mốc 30 phút; "vài giây", "nhiều vòng" chưa có số | Đã xử lý ở T004 (2026-12-09). A1: thêm "với chu kỳ quét mặc định (D-41)" ở AC-4.3, AC-4.9, Edge Cases, FR-032, BR-09, SC-003 của `spec.md` và ở `data-model.md` mục 5.1, `contracts/offers.md`, `research.md` R-01; cặp Q/A của Clarifications giữ nguyên. A2: sai số `LEAD_TIME_TOLERANCE_SECONDS = 10` ở `research.md` R-10 và T029 (AI đề xuất, Human duyệt ở T042). A3: hằng số có tên ở mục quy ước, dùng ở T006, T008, T029, T035, T056, T058, T088, T112, T113, T135 (AI đề xuất) |
| U2, U3, U4 | MEDIUM, LOW | Dời `created_at` cùng `expires_at` trong helper; thứ tự helper T006 với ENT-02; repository khóa dòng bệnh nhân | Đã xử lý ở T004. U2: T006 (`expireOffer`, `setOfferStatus`, `closeEntry`), T030, T033, T071, T084, mục quy ước, `research.md` R-10. U3: T006 (`require` trễ, thứ tự chạy) và dòng Phase 1 của bảng phụ thuộc. U4: `plan.md` CMP-04, dòng AI đề xuất; `research.md` R-05 bước 5 |
| I3 đến I13 | MEDIUM, LOW | Đồng bộ D-45 (đã thêm), CX-01 đến CX-05 với "không còn Cần xác nhận", danh sách test đồng thời, nguồn D-38 đến D-46 ở research và data-model, ghi chú checklist (đã sửa), bảng tra mã MA, MB, MR, RSK, R-24 đến R-26, số dòng trích dẫn, trạng thái cũ, dòng Branch, F-W4, R-08 | Đã xử lý ở T004. I3: T083, T084, T141, `quickstart.md` K-8. I4: `spec.md` (cuối phiên 2026-12-09, mục Câu hỏi mở), `plan.md`, `research.md` và bảng CX của file này (thêm "vì sao quan trọng", "ai trả lời"). I5: `plan.md` Constitution Check VIII, `research.md` R-10. I6: `research.md` (bảng nguồn, R-05 bước 4, R-07, R-10), `data-model.md` (dòng nguồn, chỉ mục `appointment_offers_slot_patient_idx`), `plan.md` (CMP-02, CMP-05, Constitution Check VII). I7: `checklists/requirements.md`. I8: bảng tra mã ở mục quy ước; R-24, R-25 thêm vào Assumptions của `spec.md`. I9: trích dẫn `file:dòng` của file này (T018, T077, T090, T098, T110, ma trận MA, bảng Bất nhất) và của `checklists/offer-engine.md` (ánh xạ lại theo nội dung, trạng thái tick giữ nguyên). I10: `plan.md` (cây tài liệu, trạng thái các phase), `quickstart.md` (đầu file, mục 4, mục 5), `spec.md` Status; bỏ CMP-03, R-07 khỏi T004. I11: dòng Branch của `spec.md`, `plan.md`. I12: `plan.md` F-W4. I13: `research.md` R-08 |
| D1, G1 đến G5 | MEDIUM, LOW | Lặp lời giữa FR; test hiển thị đề xuất quá hạn chưa quét (FR-018), lỗi 500 của API-03 đến API-06, `createdAt` khi thêm lại, T138 không trỏ yêu cầu, K-0 thiếu cấu hình chu kỳ quét sai | Đã xử lý ở T004. D1: `spec.md` FR-007, FR-019, FR-032, BR-15 thay phần chép lại bằng dẫn chiếu, không xóa mã BR. G1: T097, T128, T141. G2: T061 (API-05), T077 (API-06), T096 (API-04), T110 (API-03); nhánh 500 của U1 ở T113. G3: T105. G4: T138. G5: `quickstart.md` K-0 và bảng ánh xạ mục 5 |

## Dependencies & Execution Order

### Phụ thuộc giữa các phase

| Phase | Phụ thuộc | Chặn | Đợt |
| --- | --- | --- | --- |
| 1 Setup | Không (T001 đến T004 đã xong; T006 viết được ngay, nhưng hàm chạm ENT-02 chỉ chạy sau T010 và `freeSlot` chỉ chạy sau T040 nhờ `require` trễ, finding U3) | 2 đến 14 | Nền |
| 2 Foundational | 1 (T004, T005, T006), 3 (khóa ngoại ENT-02 tới ENT-01) | 4 đến 13 | Đợt 1 |
| 3 US-01 | Đã xong (CT-01) | 2, 4 đến 13 | Workshop |
| 4 US-02 Engine | 2, 3 | T042 | Đợt 1 |
| T042 checkpoint | 4 | 5, 6, 7 | Đợt 1 -> 2 |
| 5 US-02 kích hoạt | T042 | T082, 13 | Đợt 2 |
| 6 US-03 chấp nhận | T042 | 7 (chung `offerService.js`, `offers.routes.js`), T082 | Đợt 2 |
| 7 US-04 từ chối | 6 (chung file) | T082 | Đợt 2 |
| T082 checkpoint | 5, 6, 7 | 8 đến 11 | Đợt 2 -> 3 |
| 8 US-04 sweeper | T082 | 9, 13 | Đợt 3 |
| 9 API-04 | T082; sau 8 vì chung `offerRepository.js` | 10, 11 (MA-08 cần API-04), 12 | Đợt 3 |
| 10 US-05 | T082; sau 9 vì chung `waitingListRepository.js` với 11 | 12 | Đợt 3 |
| 11 US-06 | T082, 9 (T111) | 12 | Đợt 3 |
| 12 Giao diện | T119; 9, 10, 11 | T131 | Đợt 3 |
| T131 checkpoint | 8 đến 12 | 13 | Đợt 3 -> bước 22 |
| 13 CT-10 | T131 | 14 | Bước 22 |
| 14 Polish | 13 | Bước 23 (code review) | Sau bước 22 |
| 15 Convergence | 14, bước 23 (CR-03, CR-16) | Bước 25 | Bước 24 |

### Phụ thuộc giữa các story

| Story | Cần trước | Kiểm thử độc lập bằng |
| --- | --- | --- |
| US-01 (P1) | Không; đã xong | API-01, API-02 (T014 đến T019) |
| US-02 (P1) | US-01, Phase 2 | Gọi Engine trực tiếp (Phase 4); HTTP hủy, mở lại (Phase 5); API-04 (Phase 9) |
| US-03 (P1) | US-02 phần Engine (để có đề xuất) | `freeSlot` rồi API-05; không cần hook của Phase 5 |
| US-04 (P2) | US-02 phần Engine; US-03 chỉ vì chung file và cho AC-4.2, AC-4.6 | API-06 (Phase 7), `sweepOnce()` (Phase 8) |
| US-05 (P3) | US-01, US-02; US-03 cho AC-5.2 | API-02 có `pendingOffer` |
| US-06 (P4) | US-01; US-02, US-03 cho AC-6.3, MA-07; API-04 cho MA-08 | API-03 |

### Trong mỗi phase

- Test viết trước và chạy đỏ; repository trước service, service trước route; Engine trước điểm gọi.
- File test dùng chung trong một phase được viết tuần tự theo thứ tự T-ID.
- Sau mỗi nhóm task: `npm test` trên CSDL kiểm thử riêng và commit theo conventional commits.

---

## Parallel Opportunities

- Phase 1: T005 và T006.
- Phase 2: T007, T008, T009 (ba file test khác nhau); sau đó T010, T011, T012 (ba file nguồn khác nhau).
- Phase 4: T038 và T039.
- Phase 5: T049 và T050.
- Phase 6: T053 và T054; T064, T065, T066.
- Phase 8: T083 và T084.
- Sau T082: test của Phase 8 (`tests/offerSweeper*.test.js`), Phase 9 (`tests/myOffers.test.js`), Phase 10
  (`tests/waitlistMonitor.test.js`), Phase 11 (`tests/waitlistRemove.test.js`) viết song song được vì khác file;
  phần hiện thực phải tuần tự ở các file dùng chung `src/repositories/offerRepository.js` (T092, T099, T115),
  `src/repositories/waitingListRepository.js` (T104, T116), `src/services/offerService.js` (T100),
  `server.js` (T094).
- Phase 11: T115 và T116.
- Phase 12: T120 và T130; sau T121, T122, nhánh `public/js/views/staff.js` (T123 đến T125) song song với nhánh
  `public/js/views/patient.js` (T126 đến T128).
- Phase 14: T139 và T140.

### Parallel Example: Phase 2 (đợt 1)

```bash
# Viết test trước, song song:
Task: "T007 Test AC-4.11 và D-41 trong tests/offerConfig.unit.test.js"
Task: "T008 Test khởi động AC-4.11 trong tests/offerConfig.startup.test.js"
Task: "T009 Test lược đồ ENT-02 trong tests/offers.schema.test.js"

# Hiện thực song song:
Task: "T010 ENT-02 trong src/db/migrate.js"
Task: "T011 resetData trong src/db/seed.js"
Task: "T012 src/engine/offerConfig.js"
```

### Parallel Example: User Story 2 và User Story 3

```bash
# US-02 Engine, hai repository khác file:
Task: "T038 src/repositories/offerRepository.js (truy vấn ứng viên, chèn đề xuất)"
Task: "T039 khóa dòng bệnh nhân, mục chờ trong src/repositories/waitingListRepository.js"

# US-03, test đơn vị và test tích hợp khác file; ba repository khác file:
Task: "T053 tests/offerService.unit.test.js"
Task: "T054 AC-3.1, AC-3.10 trong tests/offerAccept.test.js"
Task: "T064 hàm chấp nhận trong src/repositories/offerRepository.js"
Task: "T065 markFulfilled trong src/repositories/waitingListRepository.js"
Task: "T066 hasActiveOverlap trong src/repositories/appointmentRepository.js"
```

### Parallel Example: đợt 3 (sau T082)

```bash
Task: "T083 tests/offerSweeper.unit.test.js"
Task: "T095 AC-2.1 trong tests/myOffers.test.js"
Task: "T101 AC-5.1 trong tests/waitlistMonitor.test.js"
Task: "T105 AC-6.1 trong tests/waitlistRemove.test.js"
```

---

## Implementation Strategy

### MVP trước (các story P1)

1. Phase 1, Phase 2 (nền và ENT-02).
2. Phase 3 đã xong (US-01).
3. Phase 4, T042, Phase 5 (US-02), Phase 6 (US-03).
4. **Dừng và kiểm chứng**: một lần hủy lịch tạo đề xuất cho người đứng đầu và người đó chấp nhận được (T043, T054).
5. Bản phát hành cần đủ các story Must (US-01 đến US-04, `bai-nop/day2/requirement-context/PrioritizedBacklog.md:63-66, 76`), nên MVP kiểm chứng
   không phải điểm phát hành.

### Giao từng phần theo đợt

1. Đợt 1 (bước 18): Phase 2, Phase 4 -> T042.
2. Đợt 2 (bước 20): Phase 5, 6, 7 -> T082.
3. Đợt 3 (bước 21): Phase 8, 9, 10, 11, T119, Phase 12 -> T131.
4. Bước 22: Phase 13. Sau đó Phase 14 và các bước 23 đến 25 (code review, converge, đóng gói), không thuộc file này.

### Chiến lược nhóm

Sau T082, có thể chia: một người Phase 8 (sweeper), một người Phase 9 rồi Phase 10, một người Phase 11; phần sửa
`offerRepository.js` và `waitingListRepository.js` được ghép tuần tự theo thứ tự T-ID.

---

## Notes

- [P] chỉ đánh dấu task khác file và không phụ thuộc task chưa xong.
- `[X]` chỉ dùng cho CT-01 đã có commit và test làm bằng chứng; task mới chỉ chuyển `[X]` khi test tương ứng xanh;
  task chỉ sửa tài liệu (T004) chuyển `[X]` khi tài liệu đã sửa, bằng chứng là diff.
- Không chạy `npm test` hay `npm start` với `DATABASE_URL` trỏ tới CSDL `medbook` đang dùng (HT-GAP-14).
- Mọi thay đổi so với tài liệu thiết kế đi qua T004 trước khi code (Nguyên tắc VII).

### Truy vết CT -> T

| CT | Nội dung | Task |
| --- | --- | --- |
| CT-01 | Thêm và xem danh sách chờ | T001 đến T003, T014 đến T023 (`[X]`); vế gỡ AC-1.7: T109; `pendingOffer`: T104 |
| CT-02 | Offer Engine, ENT-02, cấu hình | T004 đến T013, T024 đến T042 |
| CT-03 | Hook sau commit ở hủy lịch, mở lại slot | T041, T043 đến T052, T098 |
| CT-04 | Chấp nhận, từ chối, xung đột, đồng thời | T053 đến T082, T142 |
| CT-05 | Sweeper | T005, T083 đến T094 |
| CT-06 | API-04 danh sách đề xuất | T095 đến T100 |
| CT-07 | API-03 gỡ mục chờ | T105 đến T118 |
| CT-08 | `pendingOffer` của API-02 | T101 đến T104 |
| CT-09 | Giao diện tối thiểu | T119 đến T131, T141 |
| CT-10 | Kiểm thử xuyên story | T132 đến T138 |
| CT-02 đến CT-10 | Tuân thủ constitution, thử tay quickstart | T139 (CT-02 đến CT-10), T140 (CT-02 đến CT-08) |
| Phase 15 (bước 24) | Sửa hai điểm trái constitution: lỗi body JSON của API-01 đến API-06 (CT-01, CT-04, CT-06, CT-07, CT-08), khóa slot khi hủy lịch (CT-03) | T143, T144 |

### Số lượng task

| Phase | Task | Đã xong |
| --- | ---: | ---: |
| 1 Setup | 6 | 6 |
| 2 Foundational | 7 | 7 |
| 3 US-01 | 10 | 10 |
| 4 US-02 Engine (gồm T042) | 19 | 19 |
| 5 US-02 kích hoạt | 10 | 10 |
| 6 US-03 | 17 | 17 |
| 7 US-04 từ chối (gồm T082) | 14 | 14 |
| 8 US-04 sweeper | 12 | 12 |
| 9 API-04 | 6 | 6 |
| 10 US-05 | 4 | 4 |
| 11 US-06 | 14 | 14 |
| 12 Giao diện (gồm T131) | 13 | 13 |
| 13 CT-10 | 7 | 7 |
| 14 Polish | 3 | 3 |
| 15 Convergence | 2 | 2 |
| **Tổng** | **144** | **144** |

Theo nhãn story: US1 12, US2 38, US3 18, US4 27, US5 5, US6 15; không nhãn 29 (Setup, Foundational, bốn Human
checkpoint T042, T082, T119, T131, CT-10, Polish, và T143, T144 của Phase 15: hai task này ghi `CRITICAL` ở vị trí
nhãn theo định dạng bắt buộc của `/speckit-converge`, `.claude/skills/speckit-converge/SKILL.md` bước 3).

---

## Ma trận phủ AC (Nguyên tắc VIII)

Cột "Test" liệt kê T-ID của task kiểm thử trỏ đúng mã AC; "(đt)" là test đồng thời. Trạng thái "Đã có" nghĩa là
test đã xanh ở `npm test` 69/69; "Đã xong" nghĩa là mọi task kiểm thử của dòng đã xanh ở đợt 1 (CT-02, `npm test`
124/124 sau T042 trên CSDL kiểm thử riêng, 2026-12-09), với dòng có task của CT-03 là ở đợt 2 (`npm test` 139/139
hai lần khi xong T052, 146/146 hai lần sau Human checkpoint giữa đợt CT-03, trên CSDL kiểm thử riêng, 2026-12-09)
và dòng có task của CT-04 cũng ở đợt 2 (`npm test` 194/194 hai lần khi xong T081, 206/206 hai lần sau Human
checkpoint T082, trên CSDL kiểm thử riêng, 2026-12-10); dòng có task của CT-05 đến CT-08 ở đợt 3 (`npm test` 258/258
hai lần khi xong T118, trên CSDL kiểm thử riêng, 2026-12-10); dòng có task của CT-10 ở bước 22 (`npm test` 275/275 hai
lần khi xong T138, trên CSDL kiểm thử riêng, 2026-12-11);
"Một phần" ghi task đã xanh và task còn lại; "Kế hoạch" là task chưa làm. T137 đã cập nhật cột này sau bước 22 (2026-12-11); "Một phần" còn lại chỉ do
phần thử tay giao diện T141; sau T141 (2026-12-15) không còn dòng "Một phần".

| AC | Story | Test | CT | Trạng thái |
| --- | --- | --- | --- | --- |
| AC-1.1 | US-01 | T014 | CT-01 | Đã có |
| AC-1.2 | US-01 | T014 | CT-01 | Đã có |
| AC-1.3 | US-01 | T014 | CT-01 | Đã có |
| AC-1.4 | US-01 | T015 (đt) | CT-01 | Đã có |
| AC-1.5 | US-01 | T016 | CT-01 | Đã có |
| AC-1.6 | US-01 | T016 | CT-01 | Đã có |
| AC-1.7 | US-01 | T017 (thêm, xem), T109 (gỡ) | CT-01, CT-07 | Đã xong (T017: Đã có; T109 đã xong) |
| AC-2.1 | US-02 | T024, T043, T095, T132 | CT-02, CT-03, CT-06, CT-10 | Đã xong |
| AC-2.2 | US-02 | T044, T045 (đt) | CT-03 | Đã xong |
| AC-2.3 | US-02 | T043 | CT-03 | Đã xong |
| AC-2.4 | US-02 | T025, T133 | CT-02, CT-10 | Đã xong |
| AC-2.5 | US-02 | T026 | CT-02 | Đã xong |
| AC-2.6 | US-02 | T027 | CT-02 | Đã xong |
| AC-2.7 | US-02 | T028, T037 (đt) | CT-02 | Đã xong |
| AC-2.8 | US-02 | T029, T134 | CT-02, CT-10 | Đã xong |
| AC-2.9 | US-02 | T032, T046 | CT-02, CT-03 | Đã xong |
| AC-2.10 | US-02 | T024, T043, T048 | CT-02, CT-03 | Đã xong |
| AC-2.11 | US-02 | T035 (đt), T135 (đt) | CT-02, CT-10 | Đã xong |
| AC-2.12 | US-02 | T047 | CT-03 | Đã xong |
| AC-2.13 | US-02 | T096 | CT-06 | Đã xong |
| AC-2.14 | US-02 | T030, T036 (đt) | CT-02 | Đã xong |
| AC-2.15 | US-02 | T028 | CT-02 | Đã xong |
| AC-2.16 | US-02 | T027 | CT-02 | Đã xong |
| AC-2.17 | US-02 | T031 | CT-02 | Đã xong |
| AC-3.1 | US-03 | T054, T132 | CT-04, CT-10 | Đã xong |
| AC-3.2 | US-03 | T055, T134 | CT-04, CT-10 | Đã xong |
| AC-3.3 | US-03 | T055, T058 (đt), T134 | CT-04, CT-10 | Đã xong |
| AC-3.4 | US-03 | T056 (đt), T135 (đt) | CT-04, CT-10 | Đã xong |
| AC-3.5 | US-03 | T057 (đt), T135 (đt) | CT-04, CT-10 | Đã xong |
| AC-3.6 | US-03 | T059, T134 | CT-04, CT-10 | Đã xong |
| AC-3.7 | US-03 | T053, T060, T075 | CT-04 | Đã xong |
| AC-3.8 | US-03 | T053, T061 | CT-04 | Đã xong |
| AC-3.9 | US-03 | T060, T075 | CT-04 | Đã xong |
| AC-3.10 | US-03 | T054 | CT-04 | Đã xong |
| AC-3.11 | US-03 | T053, T062 | CT-04 | Đã xong |
| AC-3.12 | US-03 | T063, T076, T134 | CT-04, CT-10 | Đã xong |
| AC-4.1 | US-04 | T069, T070 (đt), T133 | CT-04, CT-10 | Đã xong |
| AC-4.2 | US-04 | T071 (BR-03 e ở mức Engine: T033) | CT-04, CT-02 | Đã xong |
| AC-4.3 | US-04 | T083, T084, T134 | CT-05, CT-10 | Đã xong |
| AC-4.4 | US-04 | T085, T133 | CT-05, CT-10 | Đã xong |
| AC-4.5 | US-04 | T086 | CT-05 | Đã xong |
| AC-4.6 | US-04 | T088 (đt), T135 (đt) | CT-05, CT-10 | Đã xong |
| AC-4.7 | US-04 | T089 (đt), T135 (đt) | CT-05, CT-10 | Đã xong |
| AC-4.8 | US-04 | T072 | CT-04 | Đã xong |
| AC-4.9 | US-04 | T073, T087, T134 | CT-04, CT-05, CT-10 | Đã xong |
| AC-4.10 | US-04 | T074, T097, T134 (giao diện thủ công: T141) | CT-04, CT-06, CT-10 | Đã xong (T074, T097, T134; T141 2026-12-15, giới hạn nhánh `slot_taken` ghi ở T141) |
| AC-4.11 | US-04 | T007, T008 | CT-02 | Đã xong |
| AC-5.1 | US-05 | T101 (giao diện thủ công: T141) | CT-08 | Đã xong (T101; T141 2026-12-15) |
| AC-5.2 | US-05 | T102, T132 | CT-08, CT-10 | Đã xong |
| AC-5.3 | US-05 | T103 | CT-08 | Đã xong |
| AC-6.1 | US-06 | T105, T106 (đt) | CT-07 | Đã xong |
| AC-6.2 | US-06 | T107 | CT-07 | Đã xong |
| AC-6.3 | US-06 | T108, T113 (đt), T134 | CT-07, CT-10 | Đã xong |

**Điểm còn thiếu AC (D-44: không thêm AC, mỗi điểm một task kiểm thử riêng)**

| MA | Nội dung | Nguồn | Test | CT | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| MA-03 | Khởi động lại khi có đề xuất `pending` | Edge Case `spec.md:664-666`; INT-07; `RequirementTraceability.md:150` | T090 | CT-05 | Đã xong |
| MA-04 | Lỗi API-02 (400), API-03 (404), API-06 (404, 409 hết hạn) | `contracts/README.md:59, 64, 65, 69`; `RequirementTraceability.md:151` | T018 (API-02), T077 (API-06), T110 (API-03) | CT-01, CT-04, CT-07 | Đã xong (API-02: Đã có; API-06, API-03: Đã xong) |
| MA-05 | Đổi giờ slot đang có đề xuất `pending` | Edge Case `spec.md:660-663`; R-26; `RequirementTraceability.md:152` | T098 | CT-06, CT-03 | Đã xong |
| MA-06 | `superseded` không loại bệnh nhân khỏi lần xét sau của cùng slot | D-39; CHK005; `RequirementTraceability.md:153` | T034 | CT-02 | Đã xong |
| MA-07 | Chấp nhận đồng thời với gỡ mục chờ | EF-14; RSK-12; IS-12; `RequirementTraceability.md:154` | T112 (đt), T135 (đt) | CT-07, CT-10 | Đã xong |
| MA-08 | Đề xuất `superseded` vì gỡ mục chờ hiển thị "Đề xuất không còn hiệu lực" | D-35; AC-4.10; `RequirementTraceability.md:155` | T111, T134 (giao diện thủ công: T141) | CT-07, CT-09, CT-10 | Đã xong (T111, T134; T141 2026-12-15) |

**Kết quả**: 53/53 AC có ít nhất một task kiểm thử trỏ đúng mã (7 AC của US-01 đã có test, vế gỡ của AC-1.7
đã xong ở T109); 6/6 điểm MA-03 đến MA-08 có task kiểm thử riêng. FR-033 (D-46) không có AC riêng; test T142 và cặp biên của T082 (đã xanh ở CT-04). Luồng chạm chỉ mục duy nhất có test đồng thời: AC-1.4, AC-2.2,
AC-2.7, AC-2.11, AC-2.14, AC-3.3, AC-3.4, AC-3.5, AC-4.1, AC-4.6, AC-4.7, AC-6.1, AC-6.3, MA-07 và phép trộn T135.
Kiểm ở T137 (2026-12-11): `grep -ohE "AC-[1-6]\.[0-9]+" tests/*.test.js | sort -u` liệt kê đủ 53 mã; mỗi mã AC
và MA-03 đến MA-08 có trong tên ít nhất một test; 51/53 AC ở trạng thái "Đã có" hoặc "Đã xong", 5/6 MA ở trạng thái "Đã xong"; AC-4.10, AC-5.1 và
MA-08 còn "Một phần" chỉ vì phần thử tay giao diện T141 (Phase 14). Cập nhật 2026-12-15: T141 xong, cả ba chuyển "Đã xong".

## Phase 15: Convergence

Nguồn: `/speckit-converge` chạy ngày 2026-12-15 sau bước 23 (đánh giá chỉ đọc: 33 FR, 8 SC, 53 AC, 21 edge case, khoảng
30 quyết định của plan, nguyên tắc I đến VIII). Không có gap `missing`, `partial` hay `unrequested`; hai gap
`contradicts` trái câu MUST của constitution, đã ghi TECH DEBT ở bước 23 (CR-03, CR-16) nhưng chưa được giải thích
trong `plan.md` nên theo mục Governance là CRITICAL. **Human quyết định ngày 2026-12-15: thêm task và sửa cả hai.**

- [X] T143 CRITICAL - Đổi lỗi phân tích body JSON (`entity.parse.failed`, `entity.too.large`, `charset.unsupported`) của API-01, API-03, API-05, API-06 sang thông báo tiếng Việt cố định, không lộ thông điệp kỹ thuật của body-parser, giữ nguyên hành vi của 16 endpoint hiện có, kèm test, theo Constitution "Ràng buộc kỹ thuật bổ sung - Thông báo lỗi" và FR-025 (contradicts; CR-03) Bằng chứng (2026-12-15): tài liệu trước (Nguyên tắc VII): `contracts/README.md` mục 2 và bảng mục 3 thêm 400 `Dữ liệu gửi lên không hợp lệ`, 413 `Dữ liệu gửi lên quá lớn`, 415 `Định dạng dữ liệu không được hỗ trợ` cho API-01, API-03, API-05, API-06. Test mới `tests/bodyParseErrors.test.js` (4 test): đỏ 3/4 trước khi sửa (API mới trả thông điệp của body-parser), test Nguyên tắc I xanh từ đầu; sửa bằng `src/middleware/bodyParseErrors.js` (đổi lỗi theo `error.type` của body-parser, chỉ cho đường dẫn `/api/waiting-list`, `/api/my-offers`, `/api/offers`), gắn ngay sau `express.json()` trong `server.js`; xanh 4/4. Đột biến bỏ điều kiện đường dẫn làm test Nguyên tắc I đỏ (bản gốc khôi phục, sha khớp)
- [X] T144 CRITICAL - Khóa dòng slot (`select ... for update`) trước khi `cancelAppointment` đổi `slots.status` sang `available` trong `src/services/appointmentService.js`, giữ nguyên phản hồi và mã lỗi của API hủy lịch, kèm test, theo Constitution V (contradicts; CR-16) Bằng chứng (2026-12-15): test mới trong `tests/offerTriggers.test.js` "T144 Principle V cancelling locks the slot row with select ... for update before writing slots.status and keeps the HT-API-16 response": một giao dịch khác giữ khóa slot, test đọc câu lệnh đang chờ khóa trong `pg_stat_activity`; trước khi sửa là `update slots set status = $2 where id = $1` (đỏ), sau khi thêm `slotRepository.findForUpdate` trước hai lệnh cập nhật là `select id, status from slots where id = $1 for update` (xanh); phản hồi HT-API-16 giữ nguyên. Thứ tự khóa lịch hẹn -> slot như trước; không luồng nào khóa slot rồi chờ khóa một lịch hẹn đã có, nên không sinh chu trình khóa. Kiểm chứng Phase 15: `npm test` hai lần trên CSDL kiểm thử riêng mới: 283 test, 283 đạt, 0 lỗi, 0 bỏ qua; `npx eslint .` sạch

Ghi chú sau Phase 15 (2026-12-15): `/speckit-analyze` chạy lại sau khi hiện thực T143, T144 (chỉ đọc): 0 CRITICAL,
1 HIGH (C1: diễn giải Nguyên tắc III của CR-08 chưa có dòng Complexity Tracking), còn lại MEDIUM, LOW ở tài liệu.
**Human quyết định ngày 2026-12-15**: ghi C1 vào `plan.md` Complexity Tracking (không sửa constitution), sửa mọi lệch
tài liệu, giữ A1 (chữ "ngắn" của FR-025 lấy từ constitution). Việc T143, T144 hiện thực trước lần analyze này
(C2) cũng ghi ở Complexity Tracking. Phạm vi thật của T143: middleware áp cho mọi đường dẫn `/api/waiting-list`,
`/api/my-offers`, `/api/offers`, nên API-02, API-04 cũng trả thông báo tiếng Việt khi request GET kèm body JSON hỏng
(thử trên máy chủ tạm ngày 2026-12-15); `contracts/README.md` mục 3 đã ghi theo phạm vi này.
