# Implementation Plan: Quản lý linh hoạt danh sách chờ (Waiting List)

**Branch**: `001-waiting-list` (thư mục tính năng của Spec-Kit; code trên nhánh git `feature/waitlist` và các nhánh con, ví dụ `feature/waitlist-offer-engine`) | **Date**: 2026-11-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-waiting-list/spec.md`

**Người thực hiện**: Trần Bá Đạt - MSSV 20252129M - Cá nhân - IT5433, Day 2 (WB-2)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

**Đầu vào của lệnh** (bước 8 của hướng dẫn): ngăn xếp cố định theo constitution (Node 20, Express 4,
PostgreSQL 16, SQL thuần, frontend thuần, không thêm dependency runtime); đánh giá ba phương án A, B, C
cho Offer Engine; chọn B; thiết kế `AppointmentOffer` là thực thể độc lập, gọi Engine sau commit và ngoài
giao dịch, không giữ trạng thái trong bộ nhớ, chỉ gọi xuống repository, thông báo qua `GET /api/my-offers`;
sinh `data-model.md`, `contracts/` (chỉ endpoint mới), `quickstart.md`. Cộng với quyết định D-24 của Human.

## Summary

Khi một slot trở về `available` do hủy lịch hẹn đang hoạt động hoặc do nhân viên mở lại, MedBook tự chọn
mục chờ phù hợp nhất (BR-03, BR-04), tạo một đề xuất có hạn phản hồi 15 phút (BR-05, BR-06, BR-16), bệnh
nhân xem đề xuất trong ứng dụng và chấp nhận hoặc từ chối (BR-07, BR-08, BR-11); đề xuất quá hạn được một
sweeper chuyển `expired` và chuyển cho người kế tiếp (BR-09). Luồng đặt trực tiếp hiện có không đổi; ai
giữ slot trước thắng (BR-10).

Cách tiếp cận kỹ thuật (Human D-24, phân tích ở [research.md](./research.md) R-01): **Offer Engine
in-process**, cơ sở dữ liệu là nguồn sự thật, **sweeper `setInterval`**. Thêm hai bảng
(`waiting_list_entries`, `appointment_offers`), sáu endpoint mới, một module Engine, một sweeper; chỉ sửa
phần nội bộ của hai service hiện có để gọi Engine sau commit. Không đổi hợp đồng 16 endpoint, không thêm
dependency.

## Phân tách nguồn quyết định

| Loại | Nội dung |
| --- | --- |
| **Human quyết định** | D-24: phương án B và các ràng buộc thiết kế đi kèm; D-01 đến D-23, D-25, D-26 đến D-31, D-32 đến D-34, D-35 đến D-37, D-38 đến D-54 (Clarifications của spec, bảy phiên; D-38 đến D-46 chốt các điểm còn mở trước `/speckit-tasks`, phiên 2026-12-09; D-47, D-48 chốt ở checkpoint T042 và ghi vào phiên 2026-12-09; D-49 đến D-54 ở phiên 2026-12-10; D-32, D-33 từ rà soát bảo mật và độ tin cậy Activity 2); danh mục BR-01 đến BR-16. D-34 quyết định việc sweeper và thao tác chấp nhận, từ chối chuyển đề xuất sang `superseded` khi slot đã bị giữ; D-49, D-50 (phiên 2026-12-10) chốt `lock_timeout` và thời điểm lượt quét đầu tiên của CMP-02; D-51 (phiên 2026-12-10, checkpoint sau Phase 11) chốt việc CMP-02 khóa slot trước bằng `for update skip locked`; D-52, D-53 (phiên 2026-12-10, Human checkpoint T119) chốt bố cục thẻ đề xuất và nhãn tiếng Việt trên giao diện (CMP-11, `research.md` R-11); D-54 (phiên 2026-12-10, Human checkpoint T131) chốt cách đo và ngưỡng coverage của T138 (`research.md` R-10) |
| **AI đề xuất** (không có mã quyết định riêng; đã hiện thực, Human rà diff ở các checkpoint T042, T082, T119, T131 của `tasks.md`) | Ma trận trade-off; thứ tự kiểm tra trong giao dịch chấp nhận và cách gỡ mục chờ thực hiện D-26, D-27, D-29 (R-13); vị trí `src/engine/` (R-02); chờ Engine đồng bộ sau commit (R-03); đưa nhánh mở lại slot vào giao dịch (R-04); thuật toán khóa khi chọn ứng viên (R-05); cách tính múi giờ (R-06); thứ tự các bước quét (R-07); thời điểm đọc cấu hình (R-08); helper lỗi an toàn (R-09); đường dẫn, mã lỗi của endpoint mới (`contracts/`); tên cột, chỉ mục (`data-model.md`); đặt hàm khóa dòng bệnh nhân ở CMP-04 (T039). Chu kỳ quét 30 giây, khoảng 5 đến 60 và biến `OFFER_SWEEP_INTERVAL_SECONDS` từng là AI đề xuất, nay Human đã chốt ở D-41 |
| **Cần xác nhận** | Không còn câu hỏi nghiệp vụ: OQ-01 đến OQ-09 đều đã có quyết định của Human (D-25 đến D-33). Năm điểm thiết kế mức hiện thực CX-01 đến CX-05 (`lock_timeout` của lượt quét, nhãn tiếng Việt trên giao diện, thời điểm soạn ADR-008, cách đo coverage, thời điểm lượt quét đầu tiên) ghi ở `tasks.md` kèm lý do và người trả lời: CX-03 đã giải quyết (2026-12-09), CX-01, CX-05, CX-02 và CX-04 đã chốt (Human D-49, D-50, D-53, D-54, phiên 2026-12-10); không còn điểm CX nào mở |

## Technical Context

**Language/Version**: JavaScript, Node.js 20 (CommonJS, giống code hiện có)

**Primary Dependencies**: `express` ^4.19.2, `pg` ^8.12.0 (không thêm; module có sẵn của Node như `timers`
không phải dependency)

**Storage**: PostgreSQL 16, SQL thuần tham số hóa; thêm bảng `waiting_list_entries`, `appointment_offers`
(chi tiết ở [data-model.md](./data-model.md))

**Testing**: `node --test` với `node:assert`, test tích hợp qua HTTP thật và cơ sở dữ liệu thật, không
mock, vẫn bắt buộc để chứng minh Acceptance Criteria. Unit test cho logic nghiệp vụ của service được phép dùng
repository giả lập, không cần cơ sở dữ liệu (Human D3-05, D3-12); unit test không thay thế test tích hợp.
`tests/api.test.js` (14 test) không sửa; `npm test` chạy tuần tự từng file `tests/*.test.js` (không đệ quy) bằng
`tests/run-serial.js` vì các file test dùng chung một cơ sở dữ liệu (Human D3-11). File đã có từ CT-01 và Day 3:
`tests/waitlist.test.js`, `tests/waitlist.unit.test.js`, `tests/waitlist.qa.test.js` và thư mục `tests/qa/` (bộ QA,
`99cdf4b`), `tests/auth.unit.test.js`, `tests/auth.regression.test.js` (DF-01, `43e81ba`). File test mới của CT-02
đến CT-10 và helper `tests/helpers/offerFixtures.js` liệt kê ở cây file bên dưới, theo `tasks.md` (AI đề xuất);
ESLint 8 (`npm run lint`)

**Target Platform**: máy chủ Linux trong container `node:20-alpine`, chạy bằng `docker compose up`

**Project Type**: ứng dụng web một khối (backend Express và frontend HTML/CSS/JS thuần trong cùng repo)

**Performance Goals**: không có SLA cứng (D-12); đề xuất quá hạn được xử lý trong tối đa 60 giây (chu kỳ
quét mặc định 30 giây); thao tác hủy và mở lại chỉ thêm vài truy vấn có chỉ mục sau commit

**Constraints**: không thêm dependency runtime; 16 endpoint và 14 test giữ nguyên; mọi đổi `slots.status`
trong giao dịch có khóa dòng; múi giờ tính toán Asia/Ho_Chi_Minh (D-21) trong khi máy chủ chạy UTC;
thông báo lỗi tiếng Việt không lộ SQL; chạy bằng một lệnh

**Scale/Scope**: quy mô demo (5 bệnh nhân, 6 bác sĩ, 12 slot mẫu); thiết kế có chỉ mục để chịu được vài
nghìn mục chờ và đề xuất trong một tiến trình; 6 user story, 33 FR, 53 tiêu chí chấp nhận

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Đối chiếu với `.specify/memory/constitution.md` v1.0.3 (sửa đổi 2026-12-10: Nguyên tắc III ghi rõ phụ thuộc được phép của sweeper ở v1.0.3; sửa đổi 2026-12-09: làm rõ Nguyên tắc I ở v1.0.1, Nguyên tắc III cho tầng con `src/engine/` ở v1.0.2).

| Nguyên tắc | Cách kế hoạch tuân thủ | Trước thiết kế | Sau thiết kế |
| --- | --- | :---: | :---: |
| I. Không phá hợp đồng đang chạy | Chỉ thêm API-01 đến API-06; `cancel` và `PUT /api/slots/:id` giữ nguyên request, response, mã lỗi, thông báo; lỗi Engine bị bắt sau commit, không đổi kết quả (R-03); `tests/api.test.js` không sửa; bộ xử lý lỗi chung không sửa (R-09). Bản sửa DF-01, DF-04 của Day 3 (header `X-Demo-User-Id` ngoài khoảng integer trả 401 theo HT-BR-02 thay vì 500 ở 13 endpoint dùng `demoAuth`; D3-27, D3-29) thuộc điều khoản sửa lỗi 500 của Nguyên tắc I v1.0.1: ghi ở `contracts/README.md`, có test hồi quy RT-01 đến RT-04 | PASS | PASS |
| II. Không thêm dependency runtime | `package.json` giữ `express`, `pg`; sweeper dùng `setInterval` có sẵn; không có broker (phương án C bị loại) | PASS | PASS |
| III. Phân lớp, không nhảy tầng | Route mới chỉ nhận, trả HTTP; `waitingListService`, `offerService` chứa luật và giao dịch; repository mới chỉ chứa SQL tham số hóa. Diễn giải đã duyệt (CR-08 bước 23, Human 2026-12-15): điều kiện lọc, thứ tự chọn ứng viên (BR-03, BR-04, BR-05 b) và điều kiện của hai bước quét (BR-09, BR-10) được viết thành vị từ SQL trong `offerRepository`, `waitingListRepository` vì phải chọn và đổi theo tập dưới khóa dòng; chủ của các luật này là CMP-01, CMP-02, CMP-07 theo bảng "Quy tắc và thành phần chịu trách nhiệm", repository chỉ là điểm thực thi (cột riêng của bảng đó, dòng VI), không quyết định nhánh nghiệp vụ hay mã HTTP; Engine ở `src/engine/` là thành phần lá, chỉ phụ thuộc repository, không `require` service hay route; sweeper chỉ gọi Engine, repository, `db/pool` và cấu hình của tầng con (constitution v1.0.3); service gọi Engine một chiều nên không có service gọi service và không có vòng phụ thuộc (R-02, D-24) | PASS | PASS |
| IV. SQL thuần, tham số hóa | Mọi truy vấn mới dùng `$1, $2, ...`; múi giờ, thời hạn truyền bằng tham số; không ORM | PASS | PASS |
| V. Đổi trạng thái đồng thời an toàn | Chấp nhận: giao dịch khóa slot, cập nhật có điều kiện; mở lại slot: đưa vào giao dịch có khóa (R-04, lấp HT-GAP-10 cho nhánh này); từ chối, hết hạn, gỡ: câu lệnh có điều kiện; chỉ mục duy nhất từng phần cho BR-02, BR-05 (slot và mục chờ) cùng chỉ mục hiện có `one_active_appointment_per_slot`; hủy lịch: khóa dòng slot bằng `select ... for update` trước khi đổi `slots.status`, theo thứ tự lịch hẹn -> slot (T144, CR-16, Phase 15) | PASS | PASS |
| VI. Mọi quy tắc có mã, nguồn, chủ | BR-01 đến BR-16 có mã, nguồn D-xx và đúng một thành phần chịu trách nhiệm, thành phần khác chỉ là điểm thực thi ghi ở cột riêng (`/speckit-analyze` C2) (bảng "Quy tắc và thành phần chịu trách nhiệm" bên dưới); điểm chưa quyết ghi OQ-xx | PASS | PASS |
| VII. Tài liệu trước, code sau | Phần A chỉ sinh tài liệu; quyết định D-26 đến D-31 đã được áp vào spec, research, data model, contracts trước khi có code; D-32, D-33 (Activity 2) cũng đã được áp vào tài liệu trước khi có code; D-38 đến D-46 (phiên 2026-12-09) và các finding của `/speckit-analyze` được áp vào tài liệu ở bước 15 và T004 trước CT-02 | PASS | PASS |
| VIII. Kiểm thử từ tiêu chí | Mỗi AC có mã ổn định `AC-x.y`; mỗi file test ghi mã AC (hoặc MA, FR, D) ở đầu tên test; kiểm thử đồng thời cho mọi luồng chạm chỉ mục duy nhất: AC-1.4, AC-2.2, AC-2.7, AC-2.11, AC-2.14, AC-3.3, AC-3.4, AC-3.5, AC-4.1, AC-4.6, AC-4.7, AC-6.1, AC-6.3, MA-07 và phép trộn T135 (R-10; danh sách ở cuối ma trận phủ AC của `tasks.md`) | PASS | PASS |
| Ràng buộc kỹ thuật bổ sung | Ngăn xếp cố định; xác thực demo giữ nguyên; quyền sở hữu đề xuất kiểm ở `offerService`; lỗi tiếng Việt, 500 thành `Lỗi máy chủ` ở route mới; không seed dữ liệu mới, `resetData` chỉ thêm bảng mới vào `truncate` | PASS | PASS |

**Kết quả cổng**: PASS trước Phase 0 và PASS sau Phase 1. Sau `/speckit-analyze` ngày 2026-12-09: PASS theo
constitution v1.0.1, kèm một ngoại lệ quy trình đã biện minh ở Complexity Tracking. Sau bước 23, 24 (2026-12-15):
PASS theo constitution v1.0.3; hai điểm trái câu MUST tìm thấy khi converge (CR-03, CR-16) đã sửa ở Phase 15 (T143,
T144); diễn giải Nguyên tắc III của CR-08 và việc T143, T144 hiện thực trước `/speckit-analyze` ghi ở Complexity
Tracking. `/speckit-analyze` chạy lại ngày 2026-12-15: 0 CRITICAL.

## Project Structure

### Documentation (this feature)

```text
specs/001-waiting-list/
  plan.md              # File này (/speckit-plan)
  research.md          # Phase 0 (/speckit-plan)
  data-model.md        # Phase 1 (/speckit-plan)
  quickstart.md        # Phase 1 (/speckit-plan)
  contracts/           # Phase 1 (/speckit-plan)
    README.md          #   quy ước chung, danh sách API-01 đến API-06, bảng lỗi mới
    waiting-list.md    #   API-01, API-02, API-03 (nhân viên)
    offers.md          #   API-04, API-05, API-06 (bệnh nhân)
  checklists/
    requirements.md    # /speckit-specify
    offer-engine.md    # /speckit-checklist
  tasks.md             # Phase 2 (/speckit-tasks, tạo 2026-12-09; T004 đồng bộ tài liệu đã xong)
```

### Source Code (repository root)

Ký hiệu: "(CT-01)" là phần đã hiện thực ở workshop Day 3 (commit `98b5acd`, `0dcef3a`); "(DF-01)" là bản sửa
`43e81ba`; "(QA)" là bộ test `99cdf4b`; còn lại là việc của CT-02 đến CT-10 theo `tasks.md`.

```text
server.js                                   SỬA: gắn 2 router mới (API-01, API-02 đã gắn ở CT-01); trong start(): kiểm tra cấu hình (D-33, D-41) rồi startSweeper()
package.json                                SỬA (CT-01): script test chạy tests/run-serial.js; không thêm dependency
.env.example                                SỬA: thêm OFFER_TTL_MINUTES, OFFER_SWEEP_INTERVAL_SECONDS
src/
  db/pool.js                                SỬA (phát hiện P-1, Human quyết định tại checkpoint T131, 2026-12-11): listener ghi log trên mọi kết nối (pool.on("connect"); phần kết nối đang mượn sửa ngày 2026-12-15), CSDL cắt kết nối thì tiến trình không sập
  db/migrate.js                             SỬA: thêm 2 bảng, chỉ mục (if not exists); ENT-01 đã có (CT-01); hai chỉ mục kiểm trùng giờ (CR-01, bước 23)
  db/seed.js                                SỬA: resetData() truncate thêm 2 bảng mới; ENT-01 đã có (CT-01)
  engine/offerConfig.js                     MỚI: đọc và kiểm tra cấu hình, hằng số lead time, múi giờ
  engine/offerEngine.js                     MỚI: handleSlotFreed, handleSlotFreedAfterCommit, evaluateSlot, TRIGGER_REASON
  engine/offerSweeper.js                    MỚI: sweepOnce, startSweeper, stopSweeper
  repositories/waitingListRepository.js     MỚI (CT-01): SQL mục chờ; thêm khóa dòng bệnh nhân và mục chờ (T039), fulfilled, removed, pendingOffer
  repositories/offerRepository.js           MỚI: SQL đề xuất, truy vấn ứng viên; hai bước của lượt quét khóa slot trước (D-51)
  repositories/offerRemainingSeconds.js     MỚI (T104, AI đề xuất, Human duyệt ở checkpoint sau Phase 11): biểu thức remainingSeconds dùng chung cho offerSelect và pendingOffer của API-02
  repositories/doctorRepository.js          SỬA (CT-01): findSpecializationById, findDoctorById
  repositories/slotRepository.js            SỬA: thêm hàm nhận client cho nhánh mở lại (không đổi hàm cũ)
  repositories/appointmentRepository.js     SỬA: thêm hàm đếm lịch hoạt động nhận client, hasActiveOverlap dùng slotOverlap.js (không đổi hàm cũ)
  repositories/slotOverlap.js               MỚI (checkpoint T082, F6): mảnh SQL trùng giờ nửa mở cùng ngày (D-31, FR-031), dùng chung cho offerRepository và hasActiveOverlap
  services/waitingListService.js            MỚI (CT-01 phần thêm, xem): thêm, xem, gỡ mục chờ (BR-02, BR-14)
  services/offerService.js                  MỚI: my-offers, accept, decline (BR-07, BR-08, BR-10, BR-14)
  services/appointmentService.js            SỬA nội bộ: sau commit hủy gọi offerEngine.handleSlotFreedAfterCommit; khóa slot trước khi đổi (T144)
  services/slotService.js                   SỬA nội bộ: nhánh mở lại, chặn giờ trong giao dịch; sau commit gọi Engine
  services/authService.js                   SỬA (DF-01): header ngoài khoảng integer trả 401
  routes/waitingList.routes.js              MỚI (CT-01 phần API-01, API-02): API-01, API-02, API-03
  routes/offers.routes.js                   MỚI: API-04, API-05, API-06
  middleware/bodyParseErrors.js             MỚI (T143, Phase 15 Convergence): lỗi đọc body của API mới trả thông báo tiếng Việt
  utils/safeError.js                        MỚI (CT-01): đổi lỗi không lường trước thành 500 "Lỗi máy chủ"
  utils/validate.js                         SỬA (CT-01, DF-01): toPositiveInt, isPostgresInt
public/
  index.html                                SỬA: khu Danh sách chờ (staff), khu Đề xuất (patient)
  js/main.js                                SỬA: mục NAV theo vai, nạp khu mới riêng ngoài Promise.all hiện có, bắt đầu và dừng polling, xóa hai khu khi đăng xuất (R-11; T129, AI đề xuất, Human duyệt ở T131; sửa M1, L1 ở T131)
  js/views/staff.js                         SỬA: biểu mẫu thêm mục chờ, bảng mục chờ, nút gỡ
  js/views/patient.js                       SỬA: thẻ đề xuất, đếm ngược, Chấp nhận, Từ chối, polling
  js/state.js                               SỬA: nhãn tiếng Việt cho trạng thái mục chờ, đề xuất, mức ưu tiên (D-53)
  js/ui.js                                  SỬA (Phase 12, AI đề xuất, Human duyệt ở T131 ngày 2026-12-10): hàm chip dùng chung
  styles.css                                SỬA: kiểu cho thẻ đề xuất
tests/
  api.test.js                               KHÔNG SỬA (14 test)
  run-serial.js                             MỚI (CT-01): chạy tuần tự mọi tests/*.test.js (D3-11)
  waitlist.test.js                          MỚI (CT-01): test tích hợp AC-1.x, gồm test đồng thời AC-1.4
  waitlist.unit.test.js                     MỚI (CT-01): unit test service với repository giả lập (D3-05, D3-12)
  waitlist.qa.test.js, qa/                  MỚI (QA): bộ kiểm thử QA của CT-01
  auth.unit.test.js, auth.regression.test.js  MỚI (DF-01): RT-01 đến RT-04
  helpers/offerFixtures.js                  MỚI: helper dùng chung, không phải file *.test.js (T006)
  helpers/sweepFixtures.js                  MỚI (checkpoint sau Phase 11, AI đề xuất): helper dùng chung của hai file test lượt quét
  offerConfig.unit.test.js                  MỚI: cấu hình (T007)
  offerConfig.startup.test.js               MỚI: khởi động với cấu hình sai (T008)
  offers.schema.test.js                     MỚI: lược đồ ENT-02 (T009); chỉ mục kiểm trùng giờ (CR-01)
  slotOverlap.unit.test.js                  MỚI (checkpoint T082, F6): mảnh SQL trùng giờ; repository không export hàm nhận SQL thô (CR-09)
  bodyParseErrors.test.js                   MỚI (T143): lỗi đọc body của API mới, endpoint cũ giữ hành vi
  offerEngine.test.js                       MỚI: Engine, gồm test đồng thời (T024 đến T037)
  offerTriggers.test.js                     MỚI: kích hoạt sau commit (T043 đến T048)
  offerService.unit.test.js                 MỚI: unit test offerService (T053)
  offerAccept.test.js                       MỚI: API-05 (T054 đến T063, T142)
  offerDecline.test.js                      MỚI: API-06 (T069 đến T078)
  offerSweeper.unit.test.js                 MỚI: hẹn giờ của sweeper (T083)
  offerSweeper.test.js                      MỚI: lượt quét (T084 đến T091; cổng AC-4.7 sửa theo F7 ở checkpoint sau Phase 11)
  offerSweeperLocking.test.js               MỚI (checkpoint sau Phase 11, AI đề xuất tách file): khóa của lượt quét (D-51, F1, F3)
  dbPool.test.js                            MỚI (P-1, checkpoint T131; 2026-12-15): CSDL cắt kết nối rảnh hoặc đang mượn thì tiến trình không sập
  helpers/checkedOutClientProbe.js          MỚI (P-1, 2026-12-15): tiến trình con mượn kết nối rồi để CSDL cắt kết nối đó
  myOffers.test.js                          MỚI: API-04 (T095 đến T098)
  waitlistMonitor.test.js                   MỚI: pendingOffer của API-02 (T101 đến T103)
  waitlistRemove.test.js                    MỚI: API-03 (T105 đến T114)
  offerFlows.test.js                        MỚI: chuỗi đầu cuối, đồng thời xuyên thành phần (T132 đến T135)
```

**Structure Decision**: giữ cấu trúc một dự án hiện có (`src/` theo tầng route, service, repository;
`public/` frontend thuần; `tests/` test tích hợp). Chỉ thêm thư mục `src/engine/` cho Offer Engine và
sweeper, là thành phần lá dưới tầng service (research R-02).

## Thiết kế thành phần

| ID | Thành phần | File | Trách nhiệm | Phụ thuộc |
| --- | --- | --- | --- | --- |
| CMP-01 | Offer Engine | `src/engine/offerEngine.js` | `handleSlotFreed({ slotId, reason })` với `reason` thuộc `appointment_cancelled`, `slot_reopened`, `offer_declined`, `offer_expired`, `entry_removed` (D-29), lý do khác bị bỏ qua và ghi `console.warn` kèm `slotId`, lý do (BR-13); xuất hằng đóng băng `TRIGGER_REASON` để service và Sweeper dùng chung tên lý do (F5, AI đề xuất, Human duyệt ở checkpoint giữa đợt CT-03); `handleSlotFreedAfterCommit` bọc `handleSlotFreed`, chỉ ghi log lỗi, dùng ở mọi điểm gọi sau commit (T041, D-32); `evaluateSlot(slotId)` chọn ứng viên và tạo đề xuất trong một giao dịch (R-05): khóa slot, vòng lặp ứng viên (khóa bệnh nhân, khóa mục chờ, kiểm lại; không đạt thì xét người kế tiếp; chèn với `on conflict do nothing` trên chỉ mục mỗi mục chờ). Mọi lời gọi từ ngoài đi qua `handleSlotFreed`. Không trạng thái trong bộ nhớ | repository, `db/pool`, CMP-03 |
| CMP-02 | Sweeper | `src/engine/offerSweeper.js` | `sweepOnce()`: trước tiên `superseded` (lý do `slot_taken`) cho đề xuất có slot không còn trống (Human D-34, không xét người kế tiếp), sau đó `expired` hàng loạt có điều kiện; hai bước là hai giao dịch ngắn riêng, mỗi bước khóa trước các slot liên quan bằng `for update skip locked` theo thứ tự mã slot, xét trạng thái slot dưới khóa rồi mới đổi dòng đề xuất, slot đang bị giữ thì để lượt sau (Human D-51); mỗi giao dịch đặt `lock_timeout` 2 giây, giới hạn từng lần chờ khóa (hằng số `SWEEP_LOCK_TIMEOUT_MS = 2000`, Human D-49); chỉ sau khi cả hai commit mới gọi `offerEngine.handleSlotFreedAfterCommit` (T041, bọc `handleSlotFreed`) lý do `offer_expired` cho slot vừa hết hạn; `startSweeper()` chạy lượt đầu tiên ngay khi được gọi rồi lặp theo chu kỳ (Human D-50), `stopSweeper()` (R-07); mỗi lượt tự bắt lỗi, ghi log mức error và không dừng các lượt sau, `GET /health` không đổi (Human D-42) | CMP-01, CMP-05 (`offerRepository`), `db/pool` (`getClient` cho các giao dịch ngắn của R-07), CMP-03 (chu kỳ quét, T093); không gọi service hay route (constitution v1.0.3, Nguyên tắc III) |
| CMP-03 | Cấu hình đề xuất | `src/engine/offerConfig.js` | TTL: số nguyên 1 đến 29, mặc định 15, sai thì ném lỗi để `start()` dừng khởi động (D-01, D-33); chu kỳ quét 5 đến 60 giây, mặc định 30 (Human D-41, cùng cách kiểm tra như D-33); lead time 30 phút (D-10); múi giờ (D-21) | `process.env` |
| CMP-04 | Repository mục chờ | `src/repositories/waitingListRepository.js` | Thêm, liệt kê kèm đề xuất `pending` và tên, số điện thoại bệnh nhân (D-36), khóa dòng bệnh nhân (`patients ... for update`, dùng chung cho Engine, chấp nhận và gỡ mục chờ theo R-05 bước 5, R-13; AI đề xuất đặt ở đây vì chưa có repository riêng cho `patients` và CT-01 đã đọc `patients` ở file này, T039), khóa dòng mục chờ, gỡ có điều kiện, chuyển `fulfilled` có điều kiện (nhận `client`, trả số dòng) | `db/pool` |
| CMP-05 | Repository đề xuất | `src/repositories/offerRepository.js` | Truy vấn ứng viên (BR-03, BR-04, BR-05 b; điều kiện (e) xét theo `patient_id` và chỉ tính đề xuất `declined`, `expired`, Human D-38, D-39), chèn đề xuất, cập nhật trạng thái có điều kiện, liệt kê theo bệnh nhân, hết hạn hàng loạt | `db/pool`; CMP-04 chỉ để dùng chung hằng `PRIORITY_RANK` (thứ tự BR-04 giống API-02; AI đề xuất ở T038, Human duyệt ở T042); `src/repositories/slotOverlap.js` cho điều kiện trùng giờ D-31 (checkpoint T082, F6) |
| CMP-06 | Service danh sách chờ | `src/services/waitingListService.js` | Kiểm tra đầu vào (FR-003), đổi lỗi chỉ mục duy nhất thành 409 (BR-02); gỡ mục chờ theo thứ tự khóa toàn cục (khóa slot của đề xuất, khóa bệnh nhân, đổi đề xuất `pending` sang `superseded` lý do `entry_removed`, rồi đổi mục `removed`), sau commit gọi CMP-01 (FR-029, D-29, D-35); không có chức năng sửa mục chờ (D-30) | CMP-04, CMP-05, `doctorRepository` (đọc), CMP-01 |
| CMP-07 | Service đề xuất | `src/services/offerService.js` | `listMyOffers` (kèm `supersededReason`, D-35), `acceptOffer` (giao dịch BR-07, BR-10: khóa slot, bệnh nhân, đọc lại đề xuất `for update`, kiểm số dòng), `declineOffer` (BR-08: kiểm trước, khóa slot, đọc lại đề xuất, sau commit gọi CMP-01); kiểm quyền sở hữu với `patientId` do route truyền vào (BR-14) | CMP-05, CMP-04, `slotRepository`, `appointmentRepository`, CMP-01 |
| CMP-08 | Route danh sách chờ | `src/routes/waitingList.routes.js` | API-01 đến API-03, `requireRole('staff')` | CMP-06 |
| CMP-09 | Route đề xuất | `src/routes/offers.routes.js` | API-04 đến API-06, `requireRole('patient')` | CMP-07 |
| CMP-10 | Giao diện nhân viên | `public/js/views/staff.js` | Biểu mẫu thêm, bảng mục chờ kèm tên và số điện thoại bệnh nhân (D-36), đề xuất `pending`, nút gỡ; nhãn mức ưu tiên và trạng thái mục chờ theo Human D-53 (R-11) | API-01 đến API-03 |
| CMP-11 | Giao diện bệnh nhân | `public/js/views/patient.js` | Thẻ đề xuất, đếm ngược theo `remainingSeconds`, Chấp nhận, Từ chối, polling 30 giây; đề xuất `superseded` hiển thị thông báo theo nguyên nhân (D-35); bố cục thẻ (ô chọn "Hình thức" có mặc định, đếm ngược mm:ss mỗi giây, đề xuất đã đóng làm mờ trong cùng danh sách) theo Human D-52, nhãn trạng thái đề xuất theo Human D-53 (R-11) | API-04 đến API-06 |

Thành phần hiện có bị sửa: HT-CMP-01 `server.js`, HT-CMP-03 `migrate.js`, HT-CMP-04 `seed.js`, HT-CMP-13
`slotService.js`, HT-CMP-14 `appointmentService.js`, HT-CMP-17 `slotRepository.js`, HT-CMP-18
`appointmentRepository.js`, HT-CMP-19, 20, 21, 23, 25, 26 (giao diện: `index.html` và `styles.css`, `js/main.js`,
`js/state.js`, `js/ui.js`, `js/views/patient.js`, `js/views/staff.js`). Hàm cũ của repository giữ nguyên chữ ký.
Điều kiện trùng giờ của D-31 (FR-031: cùng ngày, khoảng nửa mở `[start_time, end_time)`, chạm mép không trùng) chỉ định
nghĩa một lần ở `src/repositories/slotOverlap.js`: hàm thuần dựng mảnh SQL từ hai alias bảng `slots` do code truyền vào,
không nhận dữ liệu người dùng; CMP-05 (truy vấn ứng viên BR-03 d, f) và `appointmentRepository.hasActiveOverlap`
(FR-027) cùng dùng (checkpoint T082, F6; Human duyệt 2026-12-10).

## Quy tắc và thành phần chịu trách nhiệm (Nguyên tắc VI)

| BR | Thành phần chịu trách nhiệm duy nhất | Điểm thực thi (không phải chủ) | Lớp phòng thủ ở cơ sở dữ liệu |
| --- | --- | --- | --- |
| BR-01 Kích hoạt | CMP-01 (`handleSlotFreed`) | HT-CMP-13, HT-CMP-14 (gọi Engine sau commit) | - |
| BR-02 Vào danh sách chờ | CMP-06 | - | `one_active_entry_per_patient_specialty` |
| BR-03 Lọc ứng viên | CMP-01 | CMP-05 (truy vấn ứng viên) | - |
| BR-04 Thứ tự chọn | CMP-01 | CMP-05 (truy vấn ứng viên) | - |
| BR-05 Tính duy nhất của `pending` | CMP-01 | - | `one_pending_offer_per_slot`, `one_pending_offer_per_entry` |
| BR-06 Hạn phản hồi | CMP-01 (đặt `expires_at`) | CMP-03 (cung cấp thời hạn cấu hình) | CHECK `expires_at > created_at` |
| BR-07 Chấp nhận | CMP-07 | - | `one_active_appointment_per_slot` (hiện có), CHECK `appointment_id` |
| BR-08 Từ chối | CMP-07 | - | - |
| BR-09 Hết hạn | CMP-02 | - | - |
| BR-10 Ai giữ slot trước thắng | CMP-07 (khi chấp nhận hoặc từ chối) | CMP-02 (chuyển `superseded` ở mỗi lượt quét, D-34), CMP-06 (chuyển `superseded` khi gỡ mục chờ, D-29) | `one_active_appointment_per_slot` |
| BR-11 Thông báo trong ứng dụng | CMP-07 (`listMyOffers`) | CMP-11 (hiển thị) | - |
| BR-12 Hết ứng viên | CMP-01 | - | - |
| BR-13 Không kích hoạt slot mới, seed | CMP-01 (chỉ nhận lý do hợp lệ) | - | - |
| BR-14 Quyền sở hữu, riêng tư | CMP-07 (quyền sở hữu đề xuất) | CMP-06 và `requireRole` (danh sách chờ chỉ cho nhân viên) | - |
| BR-15 Không đề xuất khi giữ `pending` trùng giờ | CMP-01 | - | - |
| BR-16 Lead time | CMP-01 | - | - |

Cột "Điểm thực thi" ghi nơi luật được áp nhưng không sở hữu luật: khi luật đổi, chủ được sửa trước, điểm thực thi
dùng lại hàm hoặc quy ước của chủ (`/speckit-analyze` C2, Human duyệt 2026-12-09).

## Luồng xử lý chính

**F-W1 Hủy lịch kích hoạt đề xuất** (BR-01): luồng F-2 hiện có chạy đến `commit`, `release` (từ T144, sau khi khóa lịch hẹn, giao dịch khóa thêm
dòng slot bằng `select ... for update` trước khi đổi `slots.status`; Nguyên tắc V, CR-16) ->
`appointmentService` gọi `offerEngine.handleSlotFreedAfterCommit({ slotId, reason: 'appointment_cancelled' })`
(T041), hàm bọc `handleSlotFreed` trong khối bắt lỗi riêng và ghi log -> Engine mở giao dịch mới, `evaluateSlot`
(R-05) -> response hủy trả như cũ.

**F-W2 Mở lại slot kích hoạt đề xuất** (BR-01): `slotService.updateSlot` với `status = 'available'`:
`begin` -> khóa slot -> đếm lịch hoạt động trong giao dịch (lớn hơn 0 thì 409 như cũ) -> cập nhật ->
`commit` -> nếu trạng thái trước là `booked` thì gọi Engine với `reason: 'slot_reopened'` (R-04). Các
trường hợp khác của `updateSlot` (chặn giờ, đổi giờ) không gọi Engine (BR-13). Nhánh chặn giờ (đặt `booked`) cũng chạy trong giao dịch có khóa dòng như nhánh mở lại (Human D-37).
Phản hồi đọc ngay sau `commit`, trước khi Engine chạy (F3 của checkpoint CT-03); đọc phản hồi lỗi thì Engine vẫn được
gọi rồi lỗi mới được trả về (F2 của checkpoint T082).

**F-W3 Chấp nhận** (BR-07, BR-10; D-26, D-27; chi tiết research R-13): kiểm tra `type` bắt buộc (400 nếu
thiếu hoặc sai) -> `begin` -> đọc đề xuất, kiểm chủ sở hữu (403), kiểm `pending` và hạn (409) -> khóa slot
-> khóa dòng bệnh nhân -> đọc lại đề xuất `for update`: không còn `pending` thì `rollback`, 409 `Đề xuất không
còn hiệu lực` (trước khi xét slot) -> slot không `available`: đổi đề xuất sang `superseded` (`slot_taken`),
`commit`, trả 409 `Khung giờ không còn khả dụng` -> giờ bắt đầu slot theo giờ Asia/Ho_Chi_Minh đã qua (slot bị đổi giờ sau
khi tạo đề xuất, R-26): `rollback`, trả 409 `Khung giờ không còn khả dụng`, đề xuất giữ `pending` (D-46) -> kiểm
tra lại trùng giờ theo D-31: trùng thì `rollback`, trả
409 `Đã có lịch hẹn khác trùng giờ`, đề xuất giữ `pending` -> tạo lịch hẹn `booked` với `type` đã chọn (hàm hiện
có, nhận `client`) -> slot `booked` -> cập nhật có điều kiện (`status = 'pending' and expires_at > now()`) đề xuất
sang `accepted`, ghi `appointment_id` và `closed_at` trong cùng một câu -> mục chờ `fulfilled` có điều kiện (câu
nào đổi 0 dòng thì `rollback`, kể cả lịch hẹn vừa tạo, 409 `Đề xuất không còn hiệu lực`) -> `commit` -> đọc chi
tiết lịch hẹn sau giao dịch. Mọi câu lệnh có điều kiện kiểm số dòng đã đổi. Lịch hẹn được tạo trước khi đổi đề xuất vì CHECK `appointment_id` và CHECK `closed_at` của ENT-02 không hoãn
được (`data-model.md`); thứ tự này sửa theo finding I1 của `/speckit-analyze` ngày 2026-12-09.

**F-W4 Từ chối** (BR-08; D-34): đọc đề xuất (mã không hợp lệ hoặc không tồn tại: 404), kiểm chủ sở hữu (403), kiểm
`pending` và hạn (409) trước khi mở giao dịch, như R-13, `contracts/offers.md` API-06 và T080 -> `begin`
-> khóa slot -> đọc lại đề xuất `for update` (không còn `pending`: 409; đã quá hạn: 409 `Đề xuất đã hết hạn`, Human
duyệt ở T082) -> slot không `available`: đổi đề xuất
sang `superseded` (`slot_taken`), `commit`, trả 409 `Khung giờ không còn khả dụng`, không gọi Engine (D-34) -> ngược lại cập nhật có điều kiện sang `declined`, `commit` -> gọi Engine
với `reason: 'offer_declined'` cho slot đó; lỗi Engine không đổi kết quả từ chối. Phản hồi đọc ngay sau `commit`,
trước khi Engine chạy; đọc phản hồi lỗi thì Engine vẫn được gọi rồi mới trả 500 (F2 của checkpoint T082).

**F-W5 Lượt quét** (BR-09, BR-10): bước `superseded` rồi bước `expired`, mỗi bước là một giao dịch ngắn riêng đã
commit trước khi gọi `offerEngine.handleSlotFreedAfterCommit` (T041, bọc `handleSlotFreed`) lý do `offer_expired`.
Trong mỗi bước: `begin` -> `lock_timeout` cục bộ của giao dịch -> khóa các slot liên quan `for update skip locked` theo
thứ tự mã slot (bước `superseded`: slot không còn `available` có đề xuất `pending`; bước `expired`: slot còn `available`
có đề xuất `pending` quá hạn) -> cập nhật có điều kiện các đề xuất của đúng các slot đã khóa -> `commit` (Human D-51).
Slot đang bị giao dịch khác giữ được bỏ qua và để lượt sau; xem research R-07.

**F-W6 Gỡ mục chờ** (BR-02; D-29, D-35): đọc đề xuất `pending` của mục (nếu có) -> `begin` -> khóa slot của đề
xuất -> khóa dòng bệnh nhân -> đọc lại đề xuất `for update`, còn `pending` thì sang `superseded`
(`entry_removed`) -> cập nhật có điều kiện mục chờ `active` sang `removed` (không đổi được: 404 hoặc 409) ->
`commit` -> nếu có đề xuất bị thay thế thì gọi Engine với `reason: 'entry_removed'` cho slot đó; lỗi Engine không
đổi kết quả gỡ. Sau khi khóa bệnh nhân luôn đọc lại đề xuất `pending` của mục (Engine khóa bệnh nhân trước khi chèn nên từ đây
không phát sinh đề xuất mới): nếu đề xuất thuộc slot chưa khóa (lần đầu không có đề xuất, hoặc đề xuất đọc lần đầu
đã kết thúc và Engine vừa tạo đề xuất khác cho mục) thì `rollback` và chạy lại thủ tục một lần; lần chạy lại vẫn
lệch thì `rollback`, ghi log mức error, trả 500 `Lỗi máy chủ` (FR-025) để nhân viên thử lại; hợp đồng API-03 không
đổi (R-13; `/speckit-analyze` U1, Human duyệt 2026-12-09).

```mermaid
sequenceDiagram
    participant P as Bệnh nhân Linh
    participant AS as appointmentService
    participant DB as PostgreSQL
    participant OE as offerEngine
    participant A as Bệnh nhân An
    P->>AS: hủy lịch hẹn (HT-API-16)
    AS->>DB: begin, khóa lịch hẹn, cancelled, slot available, commit
    AS->>OE: handleSlotFreedAfterCommit(slotId, appointment_cancelled)
    Note over OE: bọc handleSlotFreed, bắt lỗi và ghi log (T041)
    OE->>DB: begin, khóa slot, lead time, chọn ứng viên, khóa bệnh nhân, chèn pending, commit
    AS-->>P: response hủy như hiện tại
    A->>DB: polling GET /api/my-offers (qua offerService)
    A->>DB: POST /api/offers/:id/accept (giao dịch F-W3)
```

**Thứ tự khóa toàn cục**: slot -> bệnh nhân -> đề xuất -> mục chờ; mỗi luồng mới chỉ lấy một dãy con theo đúng
thứ tự này (R-05, R-13); lượt quét lấy slot -> đề xuất, khóa slot bằng `skip locked` nên không chờ khóa slot (D-51,
R-07). Engine luôn chạy sau khi giao dịch của service gọi nó đã kết thúc nên không lồng khóa với
F-2.

## Rủi ro chính và cách giảm

| Rủi ro | Mức | Cách giảm |
| --- | :---: | --- |
| Chấp nhận và đặt trực tiếp cùng lúc | High | Khóa dòng slot ở cả hai luồng, chỉ mục `one_active_appointment_per_slot`; test đồng thời AC-3.4 |
| Hai lượt quét chạy chồng hoặc nhiều bản sao | Medium | Khóa slot trước bằng `for update skip locked` (D-51): lượt đến sau bỏ qua slot đang bị lượt kia giữ; câu lệnh có điều kiện trả về dòng đã đổi; `one_pending_offer_per_slot`; cờ đang chạy; test AC-4.7 |
| Lượt quét đổi đề xuất đúng lúc hủy lịch hoặc mở lại cùng slot, Engine thấy đề xuất cũ còn `pending` nên slot trống mà không có đề xuất (finding F1, checkpoint sau Phase 11) | Medium | Lượt quét khóa slot trước khi đổi đề xuất (D-51), nên hủy và mở lại chờ lượt quét commit rồi Engine mới xét; test "D-51 ..." trong `tests/offerSweeper.test.js` |
| Chấp nhận đúng lúc hết hạn | Medium | Điều kiện `expires_at > now()` trong cập nhật; sweeper dùng `expires_at <= now()`; test AC-4.6 |
| Hai Engine chọn cùng bệnh nhân cho hai slot trùng giờ | Medium | Khóa dòng bệnh nhân và kiểm tra lại (R-05); `one_pending_offer_per_entry` cho cùng mục chờ |
| Lỗi Engine sau commit làm bỏ lỡ một lần kích hoạt | Medium (Human chấp nhận, D-32) | Ghi log mức error kèm mã slot và lý do kích hoạt; thao tác gốc vẫn thành công; slot giữ `available` nên không mất dữ liệu, không đặt trùng; nhân viên xử lý thủ công. Không có khôi phục tự động; transactional outbox là cải tiến Should Have cho phiên bản sau |
| Thời hạn cấu hình vượt lead time 30 phút | Đã loại bỏ (D-33) | `OFFER_TTL_MINUTES` chỉ nhận số nguyên 1 đến 29; ngoài khoảng thì ứng dụng báo lỗi và không khởi động (AC-4.11) |
| Bệnh nhân tự đặt trực tiếp một lịch trùng giờ đúng lúc đang chấp nhận đề xuất | Low | Kiểm tra lại trùng giờ trong giao dịch chấp nhận (D-27); luồng đặt cũ không có luật trùng giờ (HT-GAP-03) nên vẫn còn khe hở rất hẹp, ghi nhận là giới hạn đã biết (R-13) |
| Lệch múi giờ UTC và giờ địa phương | Medium | Tính trong SQL với `Asia/Ho_Chi_Minh` (R-06); test AC-2.8 ở biên 30 phút |
| Rủi ro Fairness: người đang chờ mất slot vào tay người đặt trực tiếp | Low (đã chấp nhận) | Human chấp nhận ở D-18; ghi vào Requirement Review |
| `node --test` chạy song song trên một cơ sở dữ liệu gây bế tắc | Medium | Đã xử lý ở CT-01: `tests/run-serial.js` chạy tuần tự từng file (Human D3-11), không làm yếu test (R-10) |
| Seed đặt lại lịch mẫu khi khởi động (HT-GAP-01, 02) xung đột với lịch tạo từ đề xuất | Low | Không seed dữ liệu mới; ghi nhận là rủi ro hiện trạng |

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Vi phạm | Vì sao cần | Phương án đơn giản hơn bị loại vì |
| --- | --- | --- |
| Quy trình (constitution, mục "Quy trình phát triển và cổng chất lượng": thứ tự Spec-Kit, `/speckit-analyze` chạy trước `/speckit-implement`): CT-01 (T001 đến T003, T014 đến T023 của `tasks.md`) được hiện thực ở workshop Day 3 trước `/speckit-tasks` và `/speckit-analyze` | Workshop WB-3 yêu cầu hiện thực một coding task trong buổi học (D3-01) | Chờ đủ chuỗi Spec-Kit thì buổi học không có phần thực hành; bù lại, `/speckit-analyze` ngày 2026-12-09 đã đối chiếu bằng chứng của các task đó với commit `98b5acd`, `0dcef3a`, `43e81ba`, `99cdf4b` (khớp) |
| Nguyên tắc III ("repository ... KHÔNG chứa luật nghiệp vụ"): `offerRepository`, `waitingListRepository` chứa vị từ SQL của BR-03 (a) đến (f), thứ tự BR-04, BR-05 b và điều kiện hai bước quét BR-09, BR-10 (CR-08 bước 23; `/speckit-analyze` chạy lại 2026-12-15, finding C1) | Chọn ứng viên và đổi trạng thái phải làm theo tập, dưới khóa dòng, trong cùng câu lệnh, để không có khoảng hở giữa đọc và ghi (Nguyên tắc V) | Đọc hết ứng viên rồi lọc trong service: phải đọc nhiều dòng hơn, giữ khóa lâu hơn và mở khoảng hở giữa đọc và ghi. Chủ của các luật vẫn là CMP-01, CMP-02, CMP-07; repository chỉ là điểm thực thi (dòng III của Constitution Check). Human duyệt diễn giải này ở bước 23 (2026-12-15) và chọn ghi ở đây thay vì sửa constitution (2026-12-15, sau `/speckit-analyze`) |
| Quy trình: T143, T144 (Phase 15, do `/speckit-converge` thêm) được hiện thực trước khi chạy lại `/speckit-analyze` (finding C2) | Constitution không nói task do converge sinh ra có phải qua `/speckit-analyze` trước khi hiện thực hay không; hai task là CRITICAL, Human quyết định sửa ngay (2026-12-15) | Chạy `/speckit-analyze` trước rồi mới sửa: kéo dài thời gian tồn tại của hai điểm trái constitution; bù lại, `/speckit-analyze` chạy lại ngày 2026-12-15 ngay sau khi hiện thực: 0 CRITICAL, các finding tài liệu đã sửa |

Bản sửa DF-01, DF-04 (500 -> 401 ở các endpoint dùng `demoAuth`, D3-27, D3-29) không còn là vi phạm sau khi Nguyên
tắc I được làm rõ ở constitution v1.0.1 (`/speckit-analyze` C1).

Ghi chú diễn giải (không phải vi phạm): Offer Engine được service gọi sau
commit theo D-24; Engine nằm ở `src/engine/`, không phải service và không gọi ngược lên service, nên Nguyên
tắc III (cấm service gọi service để tránh vòng phụ thuộc) được giữ. Các phương án đơn giản hơn đã xét và
lý do loại ở research R-02.

## Trạng thái các phase

- Phase 0 (research): hoàn tất, Technical Context không còn mục cần làm rõ.
- Phase 1 (design và contracts): hoàn tất: `data-model.md`, `contracts/`, `quickstart.md`.
- Constitution Check sau thiết kế: PASS.
- Vòng clarify 2 (D-26 đến D-31) đã được áp vào spec, research, data model và contracts; Constitution Check
  sau khi cập nhật: PASS.
- Vòng clarify 3 (D-34) và 4 (D-32, D-33) đã được áp vào tài liệu; không còn câu hỏi nghiệp vụ mở; Constitution
  Check: PASS.
- Đã chạy `/speckit-checklist` (`checklists/offer-engine.md`, 34/34 mục đạt ngày 2026-12-09), `/speckit-tasks`
  (`tasks.md`) và `/speckit-analyze` (2026-12-09); finding CRITICAL, HIGH đã xử lý ở tài liệu (bước 15); finding
  MEDIUM, LOW và B-02 đến B-14 đã xử lý ở T004 (2026-12-09). CX-01 đến CX-05 ở mức hiện thực ghi ở `tasks.md`: CX-03
  đã giải quyết bằng `doc/adr/008-offer-engine-in-process.md` và constitution v1.0.2; CX-01, CX-05 đã chốt ngày
  2026-12-10 (Human D-49, D-50); CX-02 đã chốt ngày 2026-12-10 (Human D-53, T119); CX-04 đã chốt ngày 2026-12-10
  (Human D-54, T131); không còn điểm CX nào mở.
- `/speckit-implement`: đợt 1 (CT-02), đợt 2 (CT-03, CT-04) và phần backend của đợt 3 (CT-05 đến CT-08, T083 đến T118)
  đã hiện thực; checkpoint sau Phase 11 (2026-12-10) chốt D-51, sửa F1 đến F4, F7, F8 (F5, F6 được chấp nhận, không sửa) và
  nâng constitution lên v1.0.3 (`tasks.md`, ghi chú sau Phase 11). Phase 12 (giao diện, CT-09): Human checkpoint
  T119 chốt D-52, D-53 (2026-12-10); T120 đến T130 đã hiện thực. Human checkpoint T131 (2026-12-10): rà soát Phase 12
  (4 MEDIUM, 14 LOW, không có CRITICAL, HIGH), sửa giao diện theo quyết định của Human, chốt D-54 (`tasks.md`, ghi chú
  Human checkpoint T131); sửa P-1 (`pool.on("error")`, 2026-12-11); Human xác nhận thử tay K-8 đạt và đóng T131
  (2026-12-11). Phase 13 (bước 22, CT-10): T132 đến T138 đã xong, 275 test đạt, coverage đạt D-54; Human duyệt
  các AI đề xuất của bước 22 (2026-12-11; `tasks.md` T132, T134, T135; `bai-nop/day3/03-testing-package.md` mục 6).
  Phase 14 (2026-12-15): T139 đạt (không vi phạm constitution); Human xác nhận T140 (quickstart K-0 đến K-7b) và T141
  (K-8, SC-007, SC-008) đạt. Sửa nốt P-1 cho kết nối đang được mượn (Human quyết định 2026-12-15; 276 test đạt).
  Bước 23 (code review, 2026-12-15): 19 issue (0 Critical, 1 Major, 18 Minor, `bai-nop/day3/04-code-review-report.md`);
  Human duyệt sửa CR-01 (hai chỉ mục kiểm trùng giờ), CR-08, CR-09, còn lại TECH DEBT; 278 test đạt.
  Bước 24 (`/speckit-converge`, 2026-12-15): không có gap mới so với spec; hai gap `contradicts` trái câu MUST của
  constitution (CR-03, CR-16) thành Phase 15 Convergence T143, T144, Human quyết định sửa; đã sửa, 283 test đạt.
  Bước 25 (2026-12-15): `/speckit-analyze` chạy lại sau Phase 15 (0 CRITICAL; HIGH C1 ghi ở Complexity Tracking; các
  lệch tài liệu đã sửa); đóng gói ở `bai-nop/day3/01-development-package.md` và `bai-nop/day3/README.md`.
