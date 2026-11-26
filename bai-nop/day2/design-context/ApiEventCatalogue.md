# API & Event Catalogue - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Bước 4: Component and Responsibility Design (API & Event Catalogue) |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `ComponentDesign.md`, `InteractionFlow.md` |
| Tài liệu cùng bước | `DataModel.md`, `StateTransition.md` |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `specs/001-waiting-list/contracts/README.md`, `waiting-list.md`, `offers.md` | API-01 đến API-06, quy ước chung, bảng lỗi mới |
| 2 | `specs/001-waiting-list/plan.md` (CMP-01, CMP-02), `research.md` R-03, R-07, R-08, R-11 | Lời gọi nội bộ, lý do kích hoạt, sweeper, cấu hình, polling |
| 3 | `context/boi-canh-chung/05-api.md` | 16 endpoint hiện có (HT-API-01 đến HT-API-16), quy ước phản hồi |
| 4 | `InteractionFlow.md` | Vị trí của từng API, sự kiện trong luồng |
| 5 | Human D-07, D-24, D-26, D-27, D-29, D-30, D-32, D-33, D-34 | Ràng buộc của endpoint và sự kiện |

**Quy ước:** Đường dẫn `GET /api/my-offers`, nguyên tắc "chỉ thêm endpoint" và các xử lý theo D-26, D-27, D-29, D-30 là **Human quyết định**; đường dẫn, thân yêu cầu, mã lỗi khác là **AI đề xuất** theo quy ước của 16 endpoint hiện có (`contracts/README.md`). "Event" trong tài liệu này là lời gọi hàm nội bộ đồng bộ sau `commit` hoặc tác vụ theo chu kỳ; hệ thống không có message broker hay bus sự kiện (D-24). Mục 6 là **Human checkpoint**.

**Prompt đã dùng**

```text
Dựa trên Architecture Decision (D-24), Component Design và Interaction Flow, hãy lập API & Event
Catalogue cho chức năng Dynamic Appointment Rescheduling and Waiting List Management: (1) endpoint mới
với method, path, vai trò được gọi, request, response, mã lỗi và truy vết US/FR/AC; (2) lời gọi nội bộ
và tác vụ theo chu kỳ (bên gọi, bên nhận, payload, khi nào, kết quả); (3) cấu hình và log; (4) xác nhận
16 endpoint hiện có không đổi hợp đồng. Ưu tiên API và sự kiện hiện có. Không thêm endpoint không có
Requirement.
```

---

## 1. Quy ước chung của endpoint mới (kế thừa hiện trạng)

| Quy ước | Nội dung | Nguồn |
| --- | --- | --- |
| Định dạng | JSON hai chiều; thành công `{ "data": ... }`, lỗi `{ "error": "<tiếng Việt>" }`; tạo mới 201, còn lại 200 | `05-api.md` §1 |
| Xác thực | Header `X-Demo-User-Id`; thiếu hoặc sai trả 401 như HT-BR-02 | HT-BR-02 |
| Vai trò | `requireRole('staff')` cho API-01 đến API-03; `requireRole('patient')` cho API-04 đến API-06; sai vai trò 403 `Không đủ quyền` | HT-BR-03; BR-14 |
| Quyền sở hữu | Route lấy `patientId` từ `req.user` (do `demoAuth` tra từ CSDL) và truyền vào service; `offerService` so `offer.patient_id` với tham số đó, không đọc `req` và không nhận định danh từ body, query (giống `cancelAppointment` nhận `user`) | D-22; FR-021; HT-GAP-12 |
| Tham số `:id` | Số nguyên dương viết đầy đủ (`"12abc"` không hợp lệ), không hợp lệ thì xử lý như không tìm thấy | Tránh HT-GAP-11 |
| Thân yêu cầu | Chỉ đọc các trường đã khai báo, không ghép `...req.body` | Tránh HT-GAP-07 |
| Lỗi không lường trước | 500 `Lỗi máy chủ` qua `safeError`, không lộ thông báo PostgreSQL | FR-025; HT-GAP-06 |
| Thời gian | `date` `YYYY-MM-DD`, `startTime`, `endTime` `HH:MM` theo giờ Asia/Ho_Chi_Minh; `createdAt`, `expiresAt` ISO 8601 UTC; `remainingSeconds` tính tại máy chủ | D-21; research R-06 |

## 2. Endpoint mới (6 endpoint, chỉ THÊM)

| ID | Method | Path | Role | Request | Response | Errors | Truy vết |
| --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | POST | `/api/waiting-list` | staff | Body: `patientId` (bắt buộc), `specializationId` (bắt buộc), `doctorId` (số hoặc `null`, tùy chọn), `priority` (`urgent`, `high`, `normal`) | `201 { data: <Mục chờ> }`, `status = "active"`, `pendingOffer = null`; KHÔNG kích hoạt Engine | 400 `Thiếu patientId`, `Thiếu specializationId`, `Thiếu priority`, `Mức ưu tiên không hợp lệ`, `Bác sĩ không thuộc chuyên khoa đã chọn`; 403 `Không đủ quyền`; 404 `Không tìm thấy bệnh nhân`, `Không tìm thấy chuyên khoa`, `Không tìm thấy bác sĩ`; 409 `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` | US-01; FR-001 đến FR-004; AC-1.1 đến AC-1.7; BR-02, BR-13 |
| API-02 | GET | `/api/waiting-list` | staff | Query tùy chọn: `status` (`active` mặc định, `fulfilled`, `removed`), `specializationId` | `200 { data: [<Mục chờ>] }`, sắp theo tên chuyên khoa rồi thứ tự BR-04; mỗi mục kèm `pendingOffer` hoặc `null`; kèm tên và số điện thoại bệnh nhân (`patientName`, `patientPhone`), nhất quán với danh sách lịch hẹn hiện có của nhân viên và cần cho xử lý thủ công khi Engine lỗi (D-36) | 400 `Trạng thái mục chờ không hợp lệ`; 403 `Không đủ quyền` | US-01, US-05; FR-022; AC-1.1, AC-5.1 đến AC-5.3; BR-14; D-13, D-36 |
| API-03 | POST | `/api/waiting-list/:id/remove` | staff | Không có body | `200 { data: <Mục chờ> }`, `status = "removed"`, `pendingOffer = null`; nếu có đề xuất `pending` thì đề xuất đó `superseded` và Engine xét người kế tiếp sau `commit` (D-29) | 403 `Không đủ quyền`; 404 `Không tìm thấy mục chờ`; 409 `Chỉ gỡ được mục chờ đang hoạt động` | US-06 (Could); FR-023, FR-029; AC-6.1 đến AC-6.3 |
| API-04 | GET | `/api/my-offers` | patient | Không có query | `200 { data: [<Đề xuất>] }` của chính người gọi, mới nhất trước (`createdAt` giảm dần, rồi `id` giảm dần); đề xuất `superseded` vẫn có trong danh sách, kèm `supersededReason` (`slot_taken` hoặc `entry_removed`) để giao diện hiển thị thông báo theo nguyên nhân: "Khung giờ không còn khả dụng" hoặc "Đề xuất không còn hiệu lực" (D-34, D-35); không có trường danh sách chờ, vị trí, mức ưu tiên | 401 theo HT-BR-02; 403 `Không đủ quyền` | US-02; FR-014, FR-021, FR-032; AC-2.1, AC-2.13, AC-4.10, AC-6.3; BR-11, BR-14; D-07, D-14, D-34, D-35 |
| API-05 | POST | `/api/offers/:id/accept` | patient (chủ sở hữu) | Body: `type` bắt buộc, `in_person` hoặc `online` (D-26) | `200 { data: { offer: <Đề xuất accepted>, appointment: <Lịch hẹn booked> } }`; đối tượng lịch hẹn giống hệt hình dạng hiện có (`05-api.md` §2). Thứ tự xử lý: kiểm `type`; đọc đề xuất, kiểm chủ sở hữu, `pending`, hạn; khóa slot, khóa bệnh nhân; đọc lại đề xuất `for update` (không còn `pending` thì 409 trước khi xét slot); kiểm slot, trùng giờ; ghi có điều kiện, kiểm số dòng | 400 `Thiếu type`, `Hình thức khám không hợp lệ`; 403 `Không đủ quyền`; 404 `Không tìm thấy đề xuất`; 409 `Đề xuất không còn hiệu lực`, `Đề xuất đã hết hạn`, `Khung giờ không còn khả dụng`, `Đã có lịch hẹn khác trùng giờ` | US-03; FR-015, FR-018, FR-019, FR-026, FR-027; AC-3.1 đến AC-3.12, AC-4.6, AC-6.3; BR-07, BR-10, BR-14; D-26, D-27 |
| API-06 | POST | `/api/offers/:id/decline` | patient (chủ sở hữu) | Không có body | `200 { data: <Đề xuất declined> }`; mục chờ giữ `active`; Engine xét người kế tiếp sau `commit`. Thứ tự xử lý: kiểm chủ sở hữu, `pending`, hạn trước; khóa slot; đọc lại đề xuất `for update`; nếu slot đã bị luồng khác giữ (đề xuất còn `pending`, còn hạn): đề xuất chuyển `superseded` (lý do `slot_taken`), không gọi Engine (D-34) | 403 `Không đủ quyền`; 404 `Không tìm thấy đề xuất`; 409 `Đề xuất không còn hiệu lực`, `Đề xuất đã hết hạn`, `Khung giờ không còn khả dụng` (D-34) | US-04; FR-016, FR-018, FR-032; AC-4.1, AC-4.2, AC-4.8, AC-4.9; BR-08, BR-10 |

**Hình dạng đối tượng** (chi tiết ở `contracts/waiting-list.md`, `contracts/offers.md`):

| Đối tượng | Trường |
| --- | --- |
| Mục chờ | `id, patientId, patientName, patientPhone, specializationId, specialization, doctorId, doctorName, priority, status, createdAt, pendingOffer` (`pendingOffer`: `id, slotId, doctorName, date, startTime, endTime, expiresAt, remainingSeconds`); `patientPhone` theo D-36 |
| Đề xuất | `id, status, supersededReason, slotId, doctorId, doctorName, specialization, room, date, startTime, endTime, createdAt, expiresAt, remainingSeconds, appointmentId`; `supersededReason` khác `null` khi và chỉ khi `status = "superseded"` (D-35) |

**Không có** endpoint sửa mục chờ (D-30), endpoint kích hoạt Engine hay sweeper thủ công, endpoint lịch sử đề xuất cho nhân viên (D-13), endpoint liệt kê bệnh nhân (dùng lại HT-API-02, research R-11). Sau tính năng, tổng số endpoint là 22.

## 3. Lời gọi nội bộ và tác vụ theo chu kỳ (Internal Events)

| ID | Tên | Bên gọi / phát | Bên nhận | Payload | Khi nào | Kết quả | Truy vết |
| --- | --- | --- | --- | --- | --- | --- | --- |
| INT-01 | `handleSlotFreed`, lý do `appointment_cancelled` | `appointmentService.cancelAppointment` | CMP-01 `offerEngine` | `{ slotId, reason }` | Sau `commit`, `release` của hủy lịch `booked` hoặc `confirmed` | Có thể tạo một đề xuất `pending`; lỗi chỉ ghi log (LOG-01) | BR-01; FR-005, FR-024; AC-2.1, AC-2.3, AC-2.12 |
| INT-02 | `handleSlotFreed`, lý do `slot_reopened` | `slotService.updateSlot` | CMP-01 | `{ slotId, reason }` | Sau `commit` khi slot thật sự chuyển `booked` -> `available` | Như INT-01 | BR-01, BR-13; AC-2.2, AC-2.9 |
| INT-03 | `handleSlotFreed`, lý do `offer_declined` | `offerService.declineOffer` | CMP-01 | `{ slotId, reason }` | Sau `commit` của từ chối, chỉ khi đề xuất thành `declined`; không gọi khi đề xuất thành `superseded` (D-34) | Đề xuất cho người kế tiếp (BR-03 e loại người vừa từ chối) | BR-08; AC-4.1, AC-4.2 |
| INT-04 | `handleSlotFreed`, lý do `offer_expired` | CMP-02 `offerSweeper` | CMP-01 | `{ slotId, reason }` cho từng đề xuất vừa `expired` | Trong mỗi lượt quét, chỉ sau khi hai bước `superseded`, `expired` đã `commit` (ràng buộc 1 của D-24) | Đề xuất cho người kế tiếp nếu còn ứng viên và đủ lead time | BR-09, BR-16; AC-4.3, AC-4.5 |
| INT-05 | `handleSlotFreed`, lý do `entry_removed` | `waitingListService` (gỡ mục chờ) | CMP-01 | `{ slotId, reason }` | Sau `commit` của gỡ mục chờ đang có đề xuất `pending` | Đề xuất cho người kế tiếp | D-29; FR-029; AC-6.3 |
| INT-06 | `sweepOnce` | `setInterval` tạo bởi `startSweeper()` | CMP-02 | - | Mỗi `OFFER_SWEEP_INTERVAL_SECONDS` (mặc định 30); bỏ qua nếu lượt trước chưa xong | Theo thứ tự, mỗi bước là một giao dịch ngắn riêng (`begin`, `set local lock_timeout`, một câu lệnh, `commit`): `superseded` (lý do `slot_taken`) cho đề xuất `pending` có slot không còn `available` (D-34, không gọi Engine); `expired` cho đề xuất quá hạn có slot còn `available`; sau đó mới gọi INT-04 | BR-09, BR-10; FR-017, FR-019, FR-032; AC-4.3, AC-4.7, AC-4.9; D-12, D-34 |
| INT-07 | `startSweeper`, `stopSweeper` | `server.js` `start()`; test | CMP-02 | - | Khi ứng dụng khởi động; test import `app` không khởi động sweeper, gọi `sweepOnce()` trực tiếp | Lượt quét đầu tiên xử lý đề xuất quá hạn tồn đọng khi ứng dụng dừng | Edge Case "khởi động lại" của spec; research R-07, R-10 |
| INT-08 | Nạp và kiểm cấu hình | `server.js` (trước khi lắng nghe) | CMP-03 `offerConfig` | Biến môi trường | Khi khởi động | TTL ngoài 1 đến 29: báo lỗi, không khởi động (D-33) | BR-06; D-01, D-33 |
| INT-09 | `evaluateSlot(slotId)` | CMP-01 `handleSlotFreed` (chỉ hàm này gọi) | CMP-01 | `slotId` | Mỗi lần INT-01 đến INT-05 đi qua kiểm lý do | Một giao dịch: khóa slot, kiểm điều kiện, vòng lặp ứng viên, chèn tối đa một đề xuất `pending` (research R-05) | BR-03, BR-04, BR-05, BR-12, BR-15, BR-16 |
| UI-01 | Polling đề xuất | `patient.js` | API-04 | - | Mỗi 30 giây khi đang đăng nhập vai bệnh nhân (AI đề xuất, research R-11) | Thẻ đề xuất, đếm ngược theo `remainingSeconds`; thẻ `superseded` ghi "Khung giờ không còn khả dụng" (`slot_taken`) hoặc "Đề xuất không còn hiệu lực" (`entry_removed`), không có nút phản hồi | BR-11; AC-4.10, AC-6.3; D-07, D-12, D-34, D-35 |
| UI-02 | `medbook:reload` (hiện có) | `patient.js`, `staff.js` sau thao tác | `main.js` `loadAll` | - | Sau chấp nhận, từ chối, thêm, gỡ mục chờ | Làm mới mọi danh sách | Reuse HT-CMP-20 |

Mọi lời gọi từ bên ngoài Engine (service, sweeper) đều đi qua `handleSlotFreed` (INT-01 đến INT-05), không gọi thẳng `evaluateSlot` (INT-09), để kiểm lý do và ghi log lỗi ở một chỗ (D-32). Lý do không dùng cho Engine: `reason` khác năm giá trị trên bị bỏ qua (BR-13). Ba lý do `offer_declined`, `offer_expired`, `entry_removed` là xét lại, không phải sự kiện kích hoạt mới theo BR-01 (research R-13).

## 4. Cấu hình và log

| ID | Tên | Giá trị | Nguồn |
| --- | --- | --- | --- |
| CFG-01 | `OFFER_TTL_MINUTES` | Số nguyên 1 đến 29, mặc định 15; ngoài khoảng hoặc không phải số nguyên thì ứng dụng báo lỗi và không khởi động | Human D-01, D-33 (khác đề xuất ban đầu của AI ở research R-08: dùng mặc định và cảnh báo) |
| CFG-02 | `OFFER_SWEEP_INTERVAL_SECONDS` | Số nguyên, mặc định 30, khoảng 5 đến 60; sai thì không khởi động như D-33 | AI đề xuất (research R-08, `plan.md` CMP-03); giới hạn trên 60 có thể làm trễ vượt ngưỡng 60 giây của D-12: Cần xác nhận (IS-02 ở `RequirementTraceability.md`) |
| CFG-03 | Lead time | Hằng số 30 phút | D-10 |
| CFG-04 | Múi giờ tính toán | Hằng số `Asia/Ho_Chi_Minh`, không đổi múi giờ của phiên kết nối | D-21; research R-06 |
| LOG-01 | Lỗi Engine sau `commit` | `console.error` mức error kèm `slot_id`, lý do kích hoạt và thông báo lỗi; không gửi ra client | Human D-32 |
| LOG-02 | Lỗi một lượt quét | `console.error` kèm số đề xuất đang xử lý; lượt sau vẫn chạy | AI đề xuất (research R-07); Human chấp nhận ở Bước 5.1 |
| LOG-03 | Lỗi 500 của route mới | Ghi log phía máy chủ trước khi trả `Lỗi máy chủ` | research R-09; FR-025 |

## 5. Mười sáu endpoint hiện có: KHÔNG đổi hợp đồng

Cả 16 endpoint giữ nguyên request, response, mã lỗi và thông báo (Nguyên tắc I; FR-024; SC-006). 14 test trong `tests/api.test.js` không sửa.

| ID | Method | Path | Thay đổi |
| --- | --- | --- | --- |
| HT-API-01 | GET | `/health` | Không đổi |
| HT-API-02 | GET | `/api/demo-users` | Không đổi; được biểu mẫu thêm mục chờ dùng lại |
| HT-API-03 | POST | `/api/demo-login` | Không đổi |
| HT-API-04 | GET | `/api/me` | Không đổi |
| HT-API-05 | GET | `/api/specializations` | Không đổi; dùng lại cho biểu mẫu |
| HT-API-06 | GET | `/api/doctors` | Không đổi; dùng lại cho biểu mẫu |
| HT-API-07 | GET | `/api/doctors/:id/slots` | Không đổi |
| HT-API-08 | GET | `/api/slots/available` | Không đổi |
| HT-API-09 | GET | `/api/slots` | Không đổi |
| HT-API-10 | POST | `/api/slots` | Không đổi; slot mới KHÔNG kích hoạt Engine (BR-13) |
| HT-API-11 | PUT | `/api/slots/:id` | Hợp đồng không đổi; nội bộ: nhánh mở lại chạy trong giao dịch có khóa, sau `commit` gọi INT-02. Hành vi HT-GAP-07 giữ nguyên (không sửa trong phạm vi này) |
| HT-API-12 | POST | `/api/appointments` | Không đổi; tranh chấp slot với API-05 xử lý bằng khóa dòng hiện có |
| HT-API-13 | GET | `/api/my-appointments` | Không đổi; hiển thị cả lịch tạo từ đề xuất |
| HT-API-14 | GET | `/api/appointments` | Không đổi; hiển thị cả lịch tạo từ đề xuất |
| HT-API-15 | POST | `/api/appointments/:id/confirm` | Không đổi; xác nhận được lịch tạo từ đề xuất |
| HT-API-16 | POST | `/api/appointments/:id/cancel` | Hợp đồng không đổi; nội bộ: sau `commit` gọi INT-01; lỗi Engine không đổi phản hồi |

---

## 6. Human checkpoint - Architecture Blueprint (API & Event Catalogue)

| Câu hỏi checkpoint (đề bài Bước 4) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Component boundary và responsibility có hợp lý không? | Đạt | Route mới chỉ nhận, trả HTTP; mọi lời gọi nội bộ đi một chiều từ service hoặc sweeper xuống Engine. |
| Có ưu tiên Reuse -> Extend -> New không? | Đạt | HT-API-02, 05, 06 dùng lại cho biểu mẫu; HT-API-13, 14, 15 dùng lại cho lịch tạo từ đề xuất; `medbook:reload` dùng lại. Sáu endpoint mới là tối thiểu cho US-01 đến US-06. |
| Có component/API/entity nào được thêm nhưng chưa có lý do rõ ràng không? | Có một điểm cần xem | Tham số `status = fulfilled, removed` của API-02 không có AC yêu cầu trực tiếp (chỉ dùng kiểm chứng ở `quickstart.md` K-3); đưa vào Unused Components ở `RequirementTraceability.md` để Human quyết giữ hay bỏ. Human bác bỏ đề xuất trong nháp AI thêm `GET /api/patients` (research R-11, YAGNI). |
| Critical Interaction Flow có thực hiện đúng Requirement không? | Đạt | Mỗi bước của `InteractionFlow.md` có API hoặc sự kiện ở mục 2, 3. |
| Data ownership và State Transition có rõ ràng không? | Đạt | Mỗi INT-xx ghi rõ bên gọi; chỉ CMP-01 tạo đề xuất (xem `DataModel.md` mục 4). |
| Có design element nào không truy vết được về Requirement/AC/Business Rule không? | Không có, có ghi chú | CFG-02 suy ra từ D-12; LOG-02 suy ra từ AC-4.3 (hết hạn phải tiếp tục chạy). |
| Có điểm nào AI tự giả định cần được xác nhận không? | Có, đã xử lý | (1) CFG-01: Human thay đề xuất "dùng mặc định và cảnh báo" bằng D-33 (báo lỗi, không khởi động) vì đổi âm thầm cấu hình sai che lỗi vận hành, cùng tinh thần "không đổi âm thầm" của FR-003, FR-026. (2) CFG-02 khoảng 5 đến 60: cách xử lý giá trị sai đã theo D-33 (research R-08), riêng giới hạn trên còn Cần xác nhận vì chu kỳ 60 giây có thể làm trễ vượt 60 giây của D-12. (3) LOG-01 nội dung log: chốt ở D-32 và AC-2.12. (4) Trường `supersededReason` và cột `superseded_reason` là AI đề xuất để hiện thực D-35; Human chấp nhận. |
