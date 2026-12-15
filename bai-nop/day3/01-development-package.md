# Development Package: Waiting List và Offer Engine (Day 3, Phần B, bước 18 đến 25)

| Mục | Nội dung |
| --- | --- |
| Học viên | Trần Bá Đạt - MSSV 20252129M |
| Tính năng | `specs/001-waiting-list` (Quản lý linh hoạt danh sách chờ) |
| Nhánh | `feature/waitlist-offer-engine` (tách từ `feature/waitlist`, commit `367d2c0`) |
| Phạm vi | CT-02 đến CT-10 của `activity1-development/task-plan.md`; CT-01 (API-01, API-02 bản đầu) đã làm ở Activity 1 |
| Trạng thái | `tasks.md` 144/144 task `[X]` (T001 đến T144); `npm test` 283/283; `npm run lint` sạch |
| Nguồn sự thật | `spec.md` (33 FR, 8 SC, D-01 đến D-54), `plan.md`, `contracts/`, `data-model.md`, constitution v1.0.3 |

Tài liệu này tổng hợp những gì đã hiện thực. Chi tiết từng task và bằng chứng nằm ở `specs/001-waiting-list/tasks.md`;
kiểm thử ở `03-testing-package.md`; code review ở `04-code-review-report.md`.

## 1. API mới và API thay đổi

Mọi endpoint mới gắn dưới `/api`, dùng cơ chế xác thực demo hiện có (`X-Demo-User-Id`, `demoAuth`, `requireRole`),
phản hồi bọc trong `{"data": ...}`, lỗi dạng `{"error": "<thông báo tiếng Việt>"}`. Hợp đồng đầy đủ:
`specs/001-waiting-list/contracts/README.md`, `waiting-list.md`, `offers.md`.

| Mã | Phương thức, đường dẫn | Vai trò | Thành công | Trạng thái trong Day 3 | Task |
| --- | --- | --- | --- | --- | --- |
| API-01 | `POST /api/waiting-list` | staff | 201 | Có từ CT-01; Phần B chỉ thêm thông báo lỗi body (T143) | CT-01, T143 |
| API-02 | `GET /api/waiting-list` | staff | 200 | Có từ CT-01; thêm `pendingOffer` của từng mục chờ (CT-08) | T101 đến T104 |
| API-03 | `POST /api/waiting-list/:id/remove` | staff | 200 | Mới (CT-07): gỡ mục chờ, đề xuất `pending` -> `superseded` (`entry_removed`) | T105 đến T118 |
| API-04 | `GET /api/my-offers` | patient | 200 | Mới (CT-06): đề xuất của chính bệnh nhân, `remainingSeconds` tính trong CSDL | T095 đến T100 |
| API-05 | `POST /api/offers/:id/accept` | patient (chủ sở hữu) | 200 | Mới (CT-04): tạo lịch hẹn, slot `booked`, mục chờ `fulfilled` | T053 đến T068, T142 |
| API-06 | `POST /api/offers/:id/decline` | patient (chủ sở hữu) | 200 | Mới (CT-04): `declined`, sau commit chuyển người kế tiếp | T069 đến T082 |

Hai endpoint hiện có đổi hành vi bên trong, giữ nguyên hợp đồng (Nguyên tắc I):

- `POST /api/appointments/:id/cancel` (HT-API-16): sau commit gọi Offer Engine (`appointment_cancelled`); từ T144 khóa
  dòng slot (`select ... for update`) trước khi đổi `slots.status`.
- `PUT /api/slots/:id` (HT-API-11): đổi trạng thái trong giao dịch có khóa dòng slot; chỉ lần chuyển `booked` ->
  `available` mới gọi Engine (`slot_reopened`).

Mã lỗi chính của API mới (đủ danh sách ở `contracts/README.md` mục 3): 400 dữ liệu sai; 403 `Không đủ quyền` khi sai vai trò hoặc
đề xuất thuộc bệnh nhân khác (không lộ nội dung đề xuất, theo quy ước HT-BR-09); 404 `Không tìm thấy đề xuất` khi mã
không tồn tại hoặc không hợp lệ; 409 `Đề xuất không còn hiệu lực`,
`Đề xuất đã hết hạn`, `Khung giờ không còn khả dụng`, trùng giờ với lịch đang có; 400, 413, 415 cho body JSON hỏng,
quá lớn, sai bảng mã (T143, chỉ áp cho đường dẫn `/api/waiting-list`, `/api/my-offers`, `/api/offers`).

## 2. Quyết định hiện thực chính

| Quyết định | Nội dung | Nguồn |
| --- | --- | --- |
| Kiến trúc B | Offer Engine chạy trong cùng tiến trình (`src/engine/`), CSDL là nguồn sự thật, không giữ trạng thái trong bộ nhớ; Engine chỉ gọi xuống repository | D-24, ADR-008, constitution Nguyên tắc III |
| Gọi Engine sau commit | Hủy lịch, mở lại slot, từ chối, gỡ mục chờ, hết hạn: Engine chạy sau khi giao dịch gốc commit và nhả kết nối, trong `finally`; lỗi Engine không làm hỏng phản hồi của thao tác gốc | `plan.md`, R-04, T082 F2 |
| Thứ tự khóa toàn cục | slot -> bệnh nhân -> đề xuất -> mục chờ, dùng ở chấp nhận, lượt quét và hủy lịch (T144) | R-13, constitution Nguyên tắc V |
| Savepoint cho từng ứng viên | Ứng viên bị loại thì quay về savepoint để nhả khóa bệnh nhân, Engine giữ tối đa một khóa bệnh nhân | D-47 (sửa bế tắc `40P01` tìm thấy ở checkpoint T042) |
| Cấu hình chặt | `OFFER_TTL_MINUTES` 1 đến 29 (mặc định 15), `OFFER_SWEEP_INTERVAL_SECONDS` 5 đến 60 (mặc định 30); sai hoặc rỗng thì không khởi động | D-33, D-41, D-48 |
| Sweeper | `setInterval` trong tiến trình; hai giao dịch ngắn (`superseded` rồi `expired`), `lock_timeout` 2 giây, lượt đầu chạy ngay khi khởi động, khóa slot trước bằng `for update skip locked`, cờ đang chạy chống chồng lượt | D-49, D-50, D-51 |
| Ràng buộc ở CSDL | Bảng `appointment_offers` có CHECK và hai chỉ mục duy nhất từng phần (một đề xuất `pending` mỗi slot, mỗi mục chờ) | `data-model.md` ENT-02 |
| Trùng giờ dùng chung | `src/repositories/slotOverlap.js` là một nguồn cho điều kiện trùng giờ D-31; hai chỉ mục `slots(date)` và lịch hẹn hoạt động theo bệnh nhân (CR-01) | D-31, FR-027, CR-01 |
| Giao diện tối thiểu | Khu Danh sách chờ của staff, khu Đề xuất của bệnh nhân với đếm ngược mm:ss và polling 30 giây; khu mới nạp riêng, không sửa `Promise.all` hiện có | D-52, D-53, T119 đến T131 |
| Lỗi kết nối CSDL | `pool.on("error")` và `client.on("error")` cho mọi kết nối để CSDL cắt kết nối không làm sập tiến trình | P-1 (thử tay K-8; Human quyết định sửa 2026-12-15) |
| Lỗi body tiếng Việt | Middleware `bodyParseErrors` sau `express.json()`, giới hạn theo đường dẫn API mới; 16 endpoint cũ giữ thông báo cũ | T143, CR-03 |
| Không thêm dependency | Chỉ `express`, `pg` (runtime) và `eslint` (dev) | constitution, T139 |

## 3. File đã thêm và đã sửa

So với `feature/waitlist` (`git diff --stat feature/waitlist...HEAD`): 67 file, trong đó code và test là 50 file,
khoảng 9.500 dòng thêm.

**Thêm mới (code)**

| File | Vai trò |
| --- | --- |
| `src/engine/offerConfig.js` | Đọc và kiểm `OFFER_TTL_MINUTES`, `OFFER_SWEEP_INTERVAL_SECONDS` |
| `src/engine/offerEngine.js` | Chọn ứng viên, tạo đề xuất (`handleSlotFreed`, `handleSlotFreedAfterCommit`) |
| `src/engine/offerSweeper.js` | Lượt quét đề xuất hết hạn và bị thay thế |
| `src/services/offerService.js` | Chấp nhận, từ chối, đề xuất của tôi |
| `src/routes/offers.routes.js` | API-04, API-05, API-06 |
| `src/repositories/offerRepository.js` | Truy cập `appointment_offers` |
| `src/repositories/offerRemainingSeconds.js` | Biểu thức SQL tính số giây còn lại |
| `src/repositories/slotOverlap.js` | Điều kiện trùng giờ dùng chung |
| `src/middleware/bodyParseErrors.js` | Thông báo tiếng Việt cho lỗi body JSON của API mới |

**Sửa (code)**: `server.js` (gắn route mới, kiểm cấu hình, khởi động sweeper, middleware T143); `src/db/migrate.js`
(bảng `appointment_offers`, chỉ mục); `src/db/seed.js` (dọn bảng mới khi reset); `src/db/pool.js` (P-1);
`src/repositories/{appointmentRepository,slotRepository,waitingListRepository}.js`;
`src/services/{appointmentService,slotService,waitingListService}.js`; `src/routes/waitingList.routes.js` (API-03,
`pendingOffer`); `public/index.html`, `public/styles.css`, `public/js/{main,state,ui}.js`,
`public/js/views/{patient,staff}.js`.

**Test thêm mới (18 file test, 3 helper)**: `offerEngine`, `offerTriggers`, `offerAccept`, `offerDecline`, `myOffers`,
`offerSweeper`, `offerSweeper.unit`, `offerSweeperLocking`, `offerConfig.unit`, `offerConfig.startup`,
`offerService.unit`, `offers.schema`, `offerFlows`, `waitlistMonitor`, `waitlistRemove`, `slotOverlap.unit`,
`dbPool`, `bodyParseErrors` (`tests/*.test.js`) và ba helper `tests/helpers/{offerFixtures,sweepFixtures,checkedOutClientProbe}.js`.
**Test sửa**: `tests/waitlist.test.js`, `tests/waitlist.unit.test.js` (đổi tên hai test, thêm mã MA-04).
`tests/api.test.js` (14 test gốc) không đổi.

**Tài liệu**: `specs/001-waiting-list/{spec,plan,research,data-model,quickstart,tasks}.md`, `contracts/*.md`,
`.specify/memory/constitution.md` (v1.0.2, v1.0.3), `doc/adr/008-offer-engine-in-process.md`,
`bai-nop/day3/03-testing-package.md`, `bai-nop/day3/04-code-review-report.md`.

## 4. Cách chạy

```bash
cd medbook
docker compose up db -d          # PostgreSQL 16, cổng máy 55432
# Dùng CSDL riêng: npm test xóa sạch mọi bảng (HT-GAP-14)
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/<ten_csdl>"
npm ci
npm test                         # tests/run-serial.js, mỗi lúc một file (D3-11)
npm run lint
npm run db:migrate && npm run db:seed
OFFER_TTL_MINUTES=15 OFFER_SWEEP_INTERVAL_SECONDS=30 npm start   # http://localhost:4300
```

- Hai biến `OFFER_*` đều tùy chọn; giá trị sai hoặc rỗng làm ứng dụng dừng với thông báo nêu khoảng hợp lệ.
- Coverage (D-54): `node --experimental-test-coverage tests/run-serial.js`, ngưỡng 80% dòng và nhánh cho mỗi file đích.
- Thử tay (mật khẩu demo `demo123`): `mai.staff@medbook.local` thêm `an@medbook.local` vào danh sách chờ mức `urgent`;
  `linh@medbook.local` đặt rồi hủy một slot cùng chuyên khoa; `an@` thấy thẻ đề xuất có đếm ngược, bấm Chấp nhận và
  thấy lịch trong "Lịch của tôi". Kịch bản đầy đủ K-0 đến K-8: `specs/001-waiting-list/quickstart.md`.

## 5. Kiểm chứng

| Hạng mục | Kết quả | Nguồn |
| --- | --- | --- |
| Test tự động | 283/283 xanh, hai lượt liên tiếp, mỗi lượt trên CSDL mới; `tests/api.test.js` không đổi | commit `1200a61` |
| Lint | `npx eslint .` sạch | commit `1200a61` |
| Độ phủ AC | 53/53 AC có test | `03-testing-package.md` mục 1 |
| Coverage | Đạt ngưỡng D-54 cho 9 file đích | `03-testing-package.md` mục 4 |
| Code review | 19 issue (0 Critical, 1 Major, 18 Minor); đã sửa CR-01, CR-03, CR-08, CR-09, CR-16 | `04-code-review-report.md` |
| Converge (bước 24) | Không còn gap so với spec; 2 điểm trái constitution thành T143, T144, đã sửa | `tasks.md` Phase 15 |
| Thử tay | Quickstart K-0 đến K-8, SC-007, SC-008 đạt; Human xác nhận 2026-12-15 | `tasks.md` T140, T141 |

## 6. Hạn chế đã biết

- Xác thực vẫn là header `X-Demo-User-Id` của bản demo (HT-GAP-12): kiểm tra quyền sở hữu đề xuất chỉ đúng khi client
  khai đúng danh tính.
- Không có kênh thông báo đẩy: bệnh nhân thấy đề xuất qua polling 30 giây của `GET /api/my-offers`.
- Chạy nhiều bản sao ứng dụng: mỗi bản sao đều quét; thiết kế coi là an toàn nhờ khóa slot và câu lệnh có điều kiện
  (`research.md` R-07, `plan.md` bảng rủi ro). Chưa có test chạy nhiều tiến trình ứng dụng cùng lúc (**Cần xác nhận**
  nếu cần triển khai nhiều bản sao).
- 14 issue Minor của code review còn là TECH DEBT (`04-code-review-report.md` mục 8).
- Giao diện: thông báo `slot_taken` "Khung giờ không còn khả dụng" trên thẻ đề xuất chưa được quan sát trên trình
  duyệt; phần API có test (T074, T097, T134) và K-5b; Human duyệt giới hạn này ngày 2026-12-15 (`tasks.md` T141).
