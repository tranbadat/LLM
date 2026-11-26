# Component Design (Structural View) - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Bước 4: Component and Responsibility Design (Structural View) |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `ArchitectureDecision.md` (Bước 3, Human D-24: Option B) |
| Tài liệu cùng bước | `InteractionFlow.md`, `ApiEventCatalogue.md`, `DataModel.md`, `StateTransition.md` |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `ArchitectureDecision.md` mục 8, 9 | Option B và 6 ràng buộc của D-24 |
| 2 | `ImpactAnalysis.md` | Thành phần hiện có Reuse, Extend; năng lực New |
| 3 | `specs/001-waiting-list/plan.md` (Thiết kế thành phần CMP-01 đến CMP-11, bảng "Quy tắc và thành phần chịu trách nhiệm"), `research.md` R-02 đến R-13 | Mã CMP, tên file, trách nhiệm |
| 4 | `specs/001-waiting-list/spec.md` | US, AC, FR, BR để truy vết |
| 5 | `context/boi-canh-chung/06-thanh-phan-va-luong.md` | HT-CMP-01 đến HT-CMP-28, đồ thị phụ thuộc hiện có |

**Quy ước:** Bảng Structural View và sơ đồ là **AI đề xuất** dựa trên D-24 (mã `CMP-xx` lấy từ `plan.md`; thành phần không có mã CMP ghi bằng tên file). Mục 5 là **Human checkpoint**. Thứ tự ưu tiên: Reuse -> Extend -> New; chỉ tạo thành phần mới khi có Requirement hoặc ràng buộc cụ thể.

**Prompt đã dùng** (theo đề bài, phần Structural View)

```text
Bạn là Software Architect chịu trách nhiệm chi tiết hóa Architecture Decision đã được phê duyệt cho chức
năng Dynamic Appointment Rescheduling and Waiting List Management. Dựa trên Architecture Decision
(ArchitectureDecision.md, D-24), Requirement Context và Current System Context, hãy xây dựng Structural
View: xác định các component/service tham gia vào giải pháp; với mỗi component: Reuse / Extend / New,
responsibility chính, component/service liên quan, Requirement / Business Rule mà component chịu trách
nhiệm hỗ trợ. Ưu tiên Reuse trước Extend và chỉ tạo component mới khi cần thiết. Không tự bổ sung
Requirement hoặc Business Rule. Những nội dung chưa đủ thông tin phải đánh dấu "Cần xác nhận".
```

---

## 1. Structural View (AI đề xuất)

### 1.1 Thành phần mới (New)

| Component | Reuse / New / Extend | Responsibility | Requirement liên quan |
| --- | --- | --- | --- |
| CMP-01 Offer Engine `src/engine/offerEngine.js` | New | `handleSlotFreed({ slotId, reason })` (INT-01 đến INT-05): chỉ nhận lý do `appointment_cancelled`, `slot_reopened` (kích hoạt BR-01) và `offer_declined`, `offer_expired`, `entry_removed` (xét lại); lý do khác bị bỏ qua (BR-13); bắt lỗi và ghi log kèm `slot_id`, lý do (D-32). `evaluateSlot(slotId)` (INT-09) trong một giao dịch: khóa slot; dừng nếu slot không `available`, thiếu lead time hoặc đã có `pending`; **vòng lặp ứng viên** (research R-05): lấy ứng viên kế tiếp theo BR-03, BR-04 (bỏ các mục đã loại trong lượt), khóa dòng bệnh nhân, khóa dòng mục chờ (`for update`), kiểm lại mục còn `active`, mục chưa có `pending` (BR-05 b), BR-03 (d), (f); không đạt thì loại và xét ứng viên kế tiếp; chèn đề xuất với `on conflict do nothing` trên chỉ mục mỗi mục chờ, không chèn được thì xét ứng viên kế tiếp; vướng chỉ mục mỗi slot thì dừng. Khóa theo thứ tự toàn cục slot -> bệnh nhân -> mục chờ (mục 2.1). Không giữ trạng thái trong bộ nhớ; chỉ gọi repository | US-02, US-04, US-06; BR-01, BR-03, BR-04, BR-05, BR-06 (đặt hạn), BR-12, BR-13, BR-15, BR-16; FR-005 đến FR-013, FR-029; AC-2.1 đến AC-2.12, AC-2.14 đến AC-2.17, AC-4.1, AC-4.3 đến AC-4.5, AC-6.3 |
| CMP-02 Sweeper `src/engine/offerSweeper.js` | New | `sweepOnce()` gồm ba bước tách biệt: (1) một giao dịch ngắn riêng (`begin`, `set local lock_timeout`, một câu lệnh có điều kiện, `commit`): mọi đề xuất `pending` có slot không còn `available`, kể cả đã quá hạn, chuyển `superseded` (lý do `slot_taken`), không xét người kế tiếp (D-34); (2) một giao dịch ngắn riêng khác: đề xuất `pending` quá hạn có slot còn `available` chuyển `expired`, trả về dòng đã đổi; (3) chỉ sau khi (1), (2) đã `commit`, gọi `handleSlotFreed({ slotId, reason: 'offer_expired' })` (INT-04) cho từng slot vừa hết hạn, đúng ràng buộc 1 của D-24. `lock_timeout` là thiết lập phòng thủ (AI đề xuất) để lượt quét không treo sau một giao dịch chấp nhận; lượt sau thử lại. Thứ tự (1) trước (2) theo D-34 (research R-07). `startSweeper()` gọi trong `start()` của `server.js`, `stopSweeper()` cho test. Cờ "đang chạy" chống lượt chồng; bắt lỗi từng lượt và ghi log | US-04; BR-09, BR-10, BR-05; FR-017, FR-019, FR-032; AC-4.3, AC-4.5, AC-4.7, AC-4.9; D-09, D-12, D-34 |
| CMP-03 Cấu hình đề xuất `src/engine/offerConfig.js` | New | Đọc `OFFER_TTL_MINUTES` (D-01): số nguyên 1 đến 29, mặc định 15; ngoài khoảng thì báo lỗi và ứng dụng không khởi động (D-33). Đọc `OFFER_SWEEP_INTERVAL_SECONDS` (mặc định 30, AI đề xuất, research R-08). Hằng số lead time 30 phút (D-10) và múi giờ `Asia/Ho_Chi_Minh` (D-21) | BR-06, BR-16; FR-011, FR-012; D-01, D-21, D-33 |
| CMP-04 `src/repositories/waitingListRepository.js` | New | SQL mục chờ: thêm, liệt kê kèm đề xuất `pending` và tên, số điện thoại bệnh nhân (D-36), khóa dòng mục chờ, gỡ có điều kiện, chuyển `fulfilled` có điều kiện (nhận `client`, trả số dòng đã đổi). Vị trí truy vấn kiểm tra bệnh nhân tồn tại (FR-003): AI đề xuất đặt ở đây vì chưa có repository cho `patients`; Cần xác nhận khi lập task | US-01, US-05, US-06; BR-02, BR-03 (a), BR-14; D-36 |
| CMP-05 `src/repositories/offerRepository.js` | New | SQL đề xuất: truy vấn ứng viên (BR-03, BR-04, BR-05 b) với điều kiện trùng giờ nửa mở (D-31) và danh sách mục đã loại, khóa dòng bệnh nhân, đọc đề xuất `for update`, chèn đề xuất với `on conflict do nothing`, cập nhật trạng thái có điều kiện trả số dòng đã đổi, ghi `superseded_reason` (D-35), liệt kê theo bệnh nhân (mới nhất trước), hết hạn hàng loạt | BR-03, BR-04, BR-05, BR-09, BR-11, BR-15; FR-007, FR-008, FR-014, FR-031 |
| CMP-06 `src/services/waitingListService.js` | New | Kiểm tra đầu vào (FR-003, không đổi âm thầm); đổi lỗi chỉ mục duy nhất thành 409 (BR-02, AC-1.4); liệt kê kèm tên, số điện thoại (D-36); **gỡ mục chờ** (D-29) theo thứ tự khóa toàn cục: đọc mục chờ và đề xuất `pending` của mục; `begin`; nếu có đề xuất: khóa slot của đề xuất, khóa dòng bệnh nhân, đọc lại đề xuất `for update`, còn `pending` thì đổi sang `superseded` (lý do `entry_removed`); nếu không có đề xuất: khóa dòng bệnh nhân rồi kiểm lại, nếu Engine vừa tạo đề xuất cho mục thì `rollback` và chạy lại thủ tục một lần; cuối cùng cập nhật có điều kiện mục chờ `active` -> `removed` (0 dòng: 404 hoặc 409); `commit`; sau `commit` gọi CMP-01 lý do `entry_removed` nếu có đề xuất bị thay thế. Không có chức năng sửa mục chờ (D-30) | US-01, US-05, US-06; BR-02, BR-14; FR-001 đến FR-004, FR-022, FR-023, FR-029, FR-030; AC-1.1 đến AC-1.7, AC-5.1 đến AC-5.3, AC-6.1 đến AC-6.3 |
| CMP-07 `src/services/offerService.js` | New | `listMyOffers(patientId)`: chỉ của người gọi, mới nhất trước, `remainingSeconds` tính tại máy chủ, kèm `supersededReason` (D-35). `acceptOffer({ offerId, patientId, type })` (research R-13): kiểm `type` (D-26); `begin`; đọc đề xuất, kiểm chủ sở hữu, `pending`, hạn; khóa slot; khóa dòng bệnh nhân; **đọc lại đề xuất `for update`**: không còn `pending` thì `rollback`, 409 `Đề xuất không còn hiệu lực` (trước khi xét slot), quá hạn thì 409 `Đề xuất đã hết hạn`; slot không `available` thì đề xuất `superseded` (lý do `slot_taken`), `commit`, 409 `Khung giờ không còn khả dụng`; trùng giờ (D-27) thì `rollback`, 409; ghi bốn thay đổi bằng câu lệnh có điều kiện, câu nào đổi 0 dòng (ví dụ mục chờ không còn `active`) thì `rollback`, 409 `Đề xuất không còn hiệu lực`; `commit`. `declineOffer({ offerId, patientId })`: kiểm chủ sở hữu, `pending`, hạn; `begin`; khóa slot; đọc lại đề xuất `for update` (như trên); slot không `available` thì `superseded` (lý do `slot_taken`), `commit`, 409, không gọi Engine (D-34); ngược lại `declined` (kiểm số dòng), `commit`, gọi CMP-01 lý do `offer_declined`. Kiểm quyền sở hữu bằng `offer.patient_id` so với `patientId` do route truyền vào (route lấy từ `req.user`; service không đọc `req`, giống `cancelAppointment` nhận `user`) | US-02 (xem), US-03, US-04; BR-07, BR-08, BR-10, BR-11, BR-14; FR-014 đến FR-016, FR-018, FR-019, FR-021, FR-026, FR-027, FR-032; AC-2.13, AC-3.1 đến AC-3.12, AC-4.1, AC-4.2, AC-4.6, AC-4.8, AC-4.9, AC-6.3 |
| CMP-08 `src/routes/waitingList.routes.js` | New | API-01 đến API-03 với `demoAuth`, `requireRole('staff')`; kiểm `:id` là số nguyên dương viết đầy đủ (tránh HT-GAP-11); chỉ đọc trường khai báo, không ghép `...req.body` (tránh HT-GAP-07) | US-01, US-05, US-06; BR-02, BR-14; AC-1.7 |
| CMP-09 `src/routes/offers.routes.js` | New | API-04 đến API-06 với `demoAuth`, `requireRole('patient')`; cùng quy tắc kiểm `:id` và đọc trường như CMP-08 | US-02, US-03, US-04; BR-11, BR-14; AC-2.13, AC-3.9 |
| `src/utils/safeError.js` (chưa có mã CMP trong `plan.md`) | New | Đổi lỗi không có `statusCode` của route mới thành `httpError(500, "Lỗi máy chủ")` sau khi ghi log; bộ xử lý lỗi chung của `server.js` không sửa (research R-09) | FR-025; HT-GAP-06 |
| `tests/waitlist.test.js` | New | Test tích hợp theo mã AC-x.y, có test đồng thời cho AC-1.4, AC-2.11, AC-3.4, AC-3.5, AC-4.6, AC-4.7 (research R-10) | Nguyên tắc VIII; SC-004 |

### 1.2 Thành phần hiện có được mở rộng (Extend)

| Component | Reuse / New / Extend | Responsibility | Requirement liên quan |
| --- | --- | --- | --- |
| HT-CMP-14 `src/services/appointmentService.js` | Extend (nội bộ) | `cancelAppointment`: giữ nguyên F-2 tới `commit`, `release`; sau đó gọi và chờ `offerEngine.handleSlotFreed({ slotId, reason: 'appointment_cancelled' })` trong khối bắt lỗi riêng; lỗi chỉ ghi log (D-32). `bookAppointment` không đổi | BR-01; FR-005, FR-024; AC-2.1, AC-2.3, AC-2.10, AC-2.12 |
| HT-CMP-13 `src/services/slotService.js` | Extend (nội bộ) | `updateSlot` khi có `status` (mở lại hoặc chặn giờ): `begin`, khóa slot (`findForUpdate`), nếu đặt `available` thì đếm lịch hoạt động trong giao dịch (lớn hơn 0 thì 409 như cũ), cập nhật bằng hàm nhận `client`, `commit` (research R-04; nhánh chặn giờ theo D-37); nếu trạng thái trước là `booked` và trạng thái mới là `available` thì gọi CMP-01 lý do `slot_reopened` sau `commit`. Chỉ đổi giờ: không đổi `slots.status`, không gọi Engine (BR-13; hạn chế R-26). Request, response, mã lỗi giữ nguyên | BR-01, BR-13; FR-005, FR-006, FR-024; AC-2.2, AC-2.9; HT-GAP-10; D-37 |
| HT-CMP-17 `src/repositories/slotRepository.js` | Extend (thêm hàm) | Thêm hàm cập nhật slot nhận `client` cho nhánh mở lại; Reuse `findForUpdate`, `updateStatus`, `findDetailedById`; không đổi chữ ký hàm cũ | BR-07, BR-10; Nguyên tắc V |
| HT-CMP-18 `src/repositories/appointmentRepository.js` | Extend (thêm hàm) | Thêm hàm đếm lịch hoạt động nhận `client`; Reuse `create(client, ...)` cho lịch tạo từ đề xuất, `findDetailedById` | BR-07; FR-015 |
| HT-CMP-03 `src/db/migrate.js` | Extend | Thêm hai bảng, chỉ mục duy nhất từng phần, CHECK bằng `create ... if not exists` | BR-02, BR-05, BR-07; Nguyên tắc V |
| HT-CMP-04 `src/db/seed.js` | Extend (chỉ `resetData`) | Thêm hai bảng mới vào `truncate`; không seed dữ liệu cho bảng mới. Lý do giữ Extend: `truncate ... cascade` hiện có đã kéo theo hai bảng mới qua khóa ngoại, nhưng liệt kê tường minh để không phụ thuộc hành vi cascade và để `restart identity` chắc chắn áp cho sequence của chúng; nếu kiểm chứng cascade đã đủ thì hạ xuống Reuse | BR-13; HT-GAP-01, HT-GAP-02 |
| HT-CMP-01 `server.js` | Extend | Gắn hai router mới dưới `/api` TRƯỚC bộ xử lý 404 của `/api` (gắn sau thì mọi endpoint mới trả `Không tìm thấy API`); nạp CMP-03 để kiểm cấu hình trước khi lắng nghe (D-33); `startSweeper()` trong `start()`; bộ xử lý lỗi chung không sửa | FR-024; D-24, D-33 |
| CMP-10 (HT-CMP-26) `public/js/views/staff.js` | Extend | Biểu mẫu thêm mục chờ (dữ liệu từ HT-API-02, HT-API-05, HT-API-06), bảng mục chờ kèm tên, số điện thoại bệnh nhân (D-36) và đề xuất `pending`, nút gỡ | US-01, US-05, US-06; AC-1.1, AC-5.1; D-36 |
| CMP-11 (HT-CMP-25) `public/js/views/patient.js` | Extend | Thẻ đề xuất, đếm ngược theo `remainingSeconds`, chọn hình thức khám, nút Chấp nhận và Từ chối chỉ khi `pending`; đề xuất `superseded` hiển thị thông báo theo nguyên nhân (D-35): `supersededReason = slot_taken` là "Khung giờ không còn khả dụng", `entry_removed` là "Đề xuất không còn hiệu lực"; không có nút phản hồi (D-34); polling `GET /api/my-offers` mỗi 30 giây và khi có `medbook:reload` | US-02, US-03, US-04; BR-11; FR-014, FR-026, FR-032; AC-4.10, AC-6.3; D-35 |
| HT-CMP-19, HT-CMP-21 `public/index.html`, `js/state.js`, `styles.css` | Extend | Khu "Danh sách chờ", khu "Đề xuất"; nhãn tiếng Việt cho trạng thái mục chờ, đề xuất, mức ưu tiên | FR-014, FR-025 |
| `.env.example` | Extend | Thêm `OFFER_TTL_MINUTES`, `OFFER_SWEEP_INTERVAL_SECONDS` | D-01, D-33 |

### 1.3 Thành phần hiện có được dùng lại (Reuse, không đổi mã)

| Component | Reuse / New / Extend | Responsibility | Requirement liên quan |
| --- | --- | --- | --- |
| HT-CMP-02 `src/db/pool.js` | Reuse | `getClient()` cho giao dịch của CMP-01, CMP-06, CMP-07; `query()` | Nguyên tắc V |
| HT-CMP-05 `src/errors.js` | Reuse | `httpError(status, message)` cho lỗi 4xx tiếng Việt | FR-025 |
| HT-CMP-06 `src/utils/validate.js` | Reuse | `required(v, name)` cho trường bắt buộc; KHÔNG dùng `toInt` cho mã trên đường dẫn vì `parseInt` nhận `"12abc"` (HT-GAP-11) | FR-003 |
| HT-CMP-07, HT-CMP-08 `demoAuth`, `requireRole` | Reuse | Xác thực demo và kiểm vai trò cho 6 endpoint mới | BR-14; AC-1.7, AC-2.13, AC-3.9 |
| HT-CMP-16 `doctorRepository` | Reuse (đọc) | Chuyên khoa và bác sĩ cho kiểm tra FR-003; nếu cần hàm tìm bác sĩ theo mã thì là Extend nhỏ: Cần xác nhận khi lập task | BR-02, BR-03 (c) |
| HT-CMP-10, HT-CMP-11 `doctors.routes.js`, `appointments.routes.js` | Reuse | 12 endpoint hiện có, hợp đồng không đổi | FR-024; SC-006 |
| HT-CMP-20, HT-CMP-22 `js/main.js`, `js/api.js` | Reuse | Sự kiện `medbook:reload`; `api()` tự gắn header; `escapeHtml` cho mọi giá trị mới | BR-11; an toàn XSS |
| HT-CMP-27 `tests/api.test.js` | Reuse (không sửa) | 14 test hồi quy | FR-024; SC-006 |
| Chỉ mục `one_active_appointment_per_slot` (HT-ENT-06) | Reuse | Lớp phòng thủ cuối khi chấp nhận đề xuất tranh chấp với đặt trực tiếp | BR-07, BR-10; HT-BR-07 |

**Tổng hợp:** New 11 (CMP-01 đến CMP-09, `safeError.js`, `tests/waitlist.test.js`; cộng hai bảng mới ở `DataModel.md`); Extend 11 dòng bảng 1.2 (tương ứng 13 file); Reuse 9 dòng bảng 1.3 (tương ứng 11 file và một chỉ mục). Không có Replace.

## 2. Quan hệ phụ thuộc (AI đề xuất)

| Component | Được phép phụ thuộc | Không được phụ thuộc | Căn cứ |
| --- | --- | --- | --- |
| CMP-08, CMP-09 (route) | CMP-06, CMP-07, `demoAuth`, `requireRole`, `safeError` | Repository, `db/pool` | Nguyên tắc III |
| CMP-06, CMP-07 (service) | CMP-04, CMP-05, `slotRepository`, `appointmentRepository`, `doctorRepository`, `db/pool`, CMP-01 (một chiều, sau `commit`) | Service khác, route | Nguyên tắc III, D-24 |
| `appointmentService`, `slotService` (service cũ) | Như hiện có, cộng CMP-01 (một chiều, sau `commit`) | CMP-06, CMP-07 | Nguyên tắc III |
| CMP-01 Offer Engine | CMP-04, CMP-05, `slotRepository`, `db/pool`, `errors`, CMP-03 | Mọi module trong `src/services/`, `src/routes/` | D-24; research R-02 |
| CMP-02 Sweeper | CMP-01, CMP-05, CMP-03 | Service, route | research R-07 |

Hướng phụ thuộc: `routes -> services -> engine -> repositories -> db/pool`, không có vòng. Kiểm tra tự động: `grep -rn "services/" src/engine/` phải rỗng (`quickstart.md` mục 4).

### 2.1 Thứ tự khóa toàn cục (AI đề xuất, Human duyệt)

Mọi luồng mới khóa dòng theo đúng một thứ tự: **slot -> bệnh nhân -> đề xuất -> mục chờ**. Mỗi luồng chỉ lấy một dãy con theo đúng thứ tự này, nên không có chu trình chờ khóa giữa các luồng mới:

| Luồng | Khóa theo thứ tự |
| --- | --- |
| CMP-01 `evaluateSlot` | slot -> bệnh nhân -> mục chờ (rồi chèn đề xuất mới) |
| CMP-07 chấp nhận | slot -> bệnh nhân -> đề xuất -> mục chờ |
| CMP-07 từ chối | slot -> đề xuất |
| CMP-06 gỡ mục chờ | slot (nếu có đề xuất `pending`) -> bệnh nhân -> đề xuất -> mục chờ |
| CMP-02 lượt quét | chỉ khóa dòng đề xuất trong từng câu lệnh ngắn, không giữ khóa khác |

Luồng cũ F-2 (hủy) khóa lịch hẹn rồi slot, nhưng Engine chỉ được gọi sau khi F-2 `commit`, nên không lồng khóa. Chi tiết ở `DataModel.md` CC-04.

## 3. Sơ đồ kiến trúc tổng thể (AI đề xuất)

```mermaid
flowchart LR
    subgraph FE["Trình duyệt - public/ (HTML, CSS, JS thuần)"]
        PUI["patient.js - Extend<br/>thẻ đề xuất, polling 30 giây"]
        SUI["staff.js - Extend<br/>danh sách chờ, gỡ mục chờ"]
    end
    subgraph APP["Tiến trình Node.js - server.js (Extend)"]
        subgraph RT["Tầng route"]
            ROLD["appointments.routes, doctors.routes<br/>Reuse - 16 endpoint không đổi"]
            RWL["waitingList.routes - New<br/>API-01 đến API-03"]
            ROF["offers.routes - New<br/>API-04 đến API-06"]
        end
        subgraph SV["Tầng service"]
            AS["appointmentService - Extend<br/>gọi Engine sau commit hủy"]
            SS["slotService - Extend<br/>mở lại slot trong giao dịch"]
            WLS["waitingListService - New"]
            OFS["offerService - New"]
        end
        subgraph EN["src/engine - thành phần lá"]
            OE["offerEngine - New<br/>handleSlotFreed, evaluateSlot"]
            SW["offerSweeper - New<br/>setInterval, sweepOnce"]
            CFG["offerConfig - New<br/>TTL 1 đến 29, lead time 30"]
        end
        subgraph RP["Tầng repository"]
            RPOLD["slotRepository, appointmentRepository - Extend<br/>doctorRepository - Reuse"]
            WLR["waitingListRepository - New"]
            OFR["offerRepository - New"]
        end
    end
    DB[("PostgreSQL 16<br/>6 bảng hiện có + waiting_list_entries, appointment_offers")]

    PUI -->|"HTTP JSON, X-Demo-User-Id"| ROF
    PUI -->|"HT-API-12, 13, 16"| ROLD
    SUI -->|"HTTP JSON"| RWL
    SUI -->|"HT-API-11, 14, 15, 16"| ROLD
    ROLD --> AS
    ROLD --> SS
    RWL --> WLS
    ROF --> OFS
    AS -.->|"sau commit"| OE
    SS -.->|"sau commit"| OE
    WLS -.->|"sau commit, entry_removed"| OE
    OFS -.->|"sau commit, offer_declined"| OE
    SW -->|"offer_expired"| OE
    SW --> OFR
    OE --> CFG
    SW --> CFG
    AS --> RPOLD
    SS --> RPOLD
    OFS --> RPOLD
    OFS --> OFR
    OFS --> WLR
    WLS --> WLR
    WLS --> OFR
    OE --> OFR
    OE --> WLR
    OE --> RPOLD
    RPOLD --> DB
    WLR --> DB
    OFR --> DB
```

Đường nét đứt là lời gọi một chiều SAU `commit`, ngoài giao dịch của bên gọi (ràng buộc 1 của D-24); lỗi trên các đường này chỉ được ghi log, không đổi kết quả của bên gọi.

## 4. Quy tắc và thành phần chịu trách nhiệm duy nhất (Nguyên tắc VI)

Nguyên tắc VI yêu cầu đúng một thành phần chịu trách nhiệm cho mỗi BR. Cột "Chủ" là thành phần duy nhất đó; cột "Hỗ trợ / lớp phòng thủ" là thành phần chỉ góp phần thực thi (gọi, truy vấn, cấu hình, hiển thị) hoặc ràng buộc ở CSDL, không phải chủ.

| BR | Chủ (duy nhất) | Hỗ trợ / lớp phòng thủ |
| --- | --- | --- |
| BR-01 Kích hoạt | CMP-01 | Hỗ trợ: điểm gọi ở `appointmentService`, `slotService` (INT-01, INT-02) |
| BR-02 Vào danh sách chờ | CMP-06 | Hỗ trợ: CMP-08 (`requireRole('staff')`); phòng thủ: `one_active_entry_per_patient_specialty` |
| BR-03 Lọc ứng viên | CMP-01 | Hỗ trợ: CMP-05 (truy vấn), CMP-04 (khóa mục chờ) |
| BR-04 Thứ tự chọn | CMP-01 | Hỗ trợ: CMP-05 (truy vấn) |
| BR-05 Tính duy nhất của `pending` | CMP-01 | Phòng thủ: `one_pending_offer_per_slot`, `one_pending_offer_per_entry` |
| BR-06 Hạn phản hồi | CMP-01 | Hỗ trợ: CMP-03 (cấu hình, D-33); phòng thủ: CHECK `expires_at > created_at` |
| BR-07 Chấp nhận | CMP-07 | Phòng thủ: `one_active_appointment_per_slot`, CHECK `appointment_id` |
| BR-08 Từ chối | CMP-07 | Hỗ trợ: CMP-01 (xét người kế tiếp sau `commit`) |
| BR-09 Hết hạn | CMP-02 | Hỗ trợ: CMP-01 (xét người kế tiếp) |
| BR-10 Ai giữ slot trước thắng | CMP-07 | Hỗ trợ: CMP-02 (phát hiện slot đã có chủ ở lượt quét, D-34); phòng thủ: `one_active_appointment_per_slot` |
| BR-11 Thông báo trong ứng dụng | CMP-07 | Hỗ trợ: CMP-11 (hiển thị, polling, D-35) |
| BR-12 Hết ứng viên | CMP-01 | - |
| BR-13 Không kích hoạt slot mới, seed | CMP-01 | Hỗ trợ: `slotService` (chỉ gọi khi `booked` -> `available`) |
| BR-14 Quyền sở hữu, riêng tư | CMP-07 | Hỗ trợ: CMP-06, CMP-08 và `requireRole` (giới hạn danh sách chờ cho staff, D-22, D-36) |
| BR-15 Không đề xuất khi giữ `pending` trùng giờ | CMP-01 | Hỗ trợ: CMP-05 (truy vấn, khóa dòng bệnh nhân) |
| BR-16 Lead time | CMP-01 | Hỗ trợ: CMP-03 (hằng số lead time, múi giờ) |

---

## 5. Human checkpoint - Architecture Blueprint (Structural View)

| Câu hỏi checkpoint (đề bài Bước 4) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Component boundary và responsibility có hợp lý không? | Đạt | Xác nhận Engine ở `src/engine/` là thành phần lá (research R-02), không đặt trong `src/services/` để tránh hiểu nhầm "service gọi service". Bác bỏ phương án AI nêu trong nháp: dùng `EventEmitter` để nối service với Engine (che luồng, khó bảo đảm "sau commit"). |
| Có ưu tiên Reuse -> Extend -> New không? | Đạt | 9 dòng Reuse, 11 dòng Extend; thành phần New chỉ có ở nơi hệ thống chưa có năng lực tương ứng. Lịch hẹn tạo từ đề xuất dùng lại `appointmentRepository.create` và vòng đời HT-API-13 đến HT-API-15. Biểu mẫu thêm mục chờ dùng lại HT-API-02, không thêm endpoint liệt kê bệnh nhân (research R-11). |
| Có component/API/entity nào được thêm nhưng chưa có lý do rõ ràng không? | Đạt, có ghi chú | Mỗi thành phần New có cột Requirement liên quan. `utils/safeError.js` giữ vì FR-025, HT-GAP-06. Chỉ mục tùy chọn `appointments(patient_id)` và tham số lọc `status` của API-02 được đánh giá riêng ở `RequirementTraceability.md` (Unused Components). |
| Critical Interaction Flow có thực hiện đúng Requirement không? | Đạt | Xem `InteractionFlow.md`; mọi bước của luồng chính có thành phần chịu trách nhiệm trong bảng mục 1. |
| Data ownership và State Transition có rõ ràng không? | Đạt, sau khi sửa | Bản trước ghi hai thành phần cho BR-06, BR-10, BR-11, BR-14; Human yêu cầu mỗi BR chỉ có một chủ (mục 4), các thành phần khác ghi là hỗ trợ hoặc lớp phòng thủ (Nguyên tắc VI). Thứ tự khóa toàn cục ở mục 2.1. Quyền ghi từng bảng và từng trạng thái ở `DataModel.md` mục 4. |
| Có design element nào không truy vết được về Requirement/AC/Business Rule không? | Không có | `OFFER_SWEEP_INTERVAL_SECONDS` suy ra từ D-12 (AI đề xuất), không phải yêu cầu trực tiếp; Human chấp nhận giữ và theo dõi ngưỡng 60 giây ở `RequirementTraceability.md`. |
| Có điểm nào AI tự giả định cần được xác nhận không? | Có, đã ghi | (1) Vị trí truy vấn kiểm tra bệnh nhân tồn tại (CMP-04): Cần xác nhận. (2) Có cần hàm tìm bác sĩ theo mã trong `doctorRepository`: Cần xác nhận. (3) Chu kỳ polling 30 giây (research R-11): Human chấp nhận cho MVP theo R-16 ("chu kỳ làm mới giao diện quyết định ở thiết kế"). (4) Cấu hình TTL: thay đề xuất của AI (giá trị sai dùng mặc định 15 và cảnh báo) bằng D-33 (báo lỗi, không khởi động). |
