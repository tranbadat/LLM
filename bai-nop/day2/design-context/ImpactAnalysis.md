# Impact Analysis - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Bước 1: Impact Analysis |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | Activity 1: `requirement-context/PrioritizedBacklog.md` (Prioritized Requirement Package) |
| Bước kế tiếp | `ArchitectureAlternatives.md` (Bước 2) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `requirement-context/UserStories.md`, `PrioritizedBacklog.md` | US-01 đến US-06 và mức MoSCoW (Must US-01 đến US-04, Should US-05, Could US-06, Won't US-07 đến US-12) |
| 2 | `requirement-context/AcceptanceCriteria.md`, `specs/001-waiting-list/spec.md` | AC-1.1 đến AC-6.3 (spec là nguồn mã chính thức: 53 AC sau bốn vòng clarify, gồm AC bổ sung sau D-26 đến D-31, AC-4.9, AC-4.10 của D-34 và AC-4.11 của D-33), FR-001 đến FR-032 |
| 3 | `requirement-context/BusinessRules.md`, bảng Business Rules của `spec.md` | BR-01 đến BR-16, nguồn D-xx |
| 4 | `requirement-context/RequirementReview.md`; `spec.md` Clarifications phiên 3 (D-34) và hạn chế đã biết R-24 đến R-26 (rà soát Activity 1) | R-14, R-15, R-17, R-19 chuyển sang Activity 2; rủi ro R-20, R-22, R-24 đến R-26 |
| 5 | `context/boi-canh-chung/04-du-lieu.md`, `05-api.md`, `06-thanh-phan-va-luong.md` | HT-ENT-01 đến 06, HT-API-01 đến 16, HT-CMP-01 đến 28, luồng F-1 đến F-6 |
| 6 | `context/boi-canh-chung/02`, `07`, `08`, `09`, `10`; `.specify/memory/constitution.md` | HT-BR, HT-GAP, mức bảo vệ của 14 test, Nguyên tắc I đến VIII |
| 7 | Mã nguồn `src/services/*.js`, `src/repositories/*.js`, `server.js` (chỉ đọc) | Tên hàm thật dùng trong bảng tác động |

**Quy ước:** Mục 1 đến 5 là **AI đề xuất** (AI chọn lọc ngữ cảnh và phân tích tác động, không chọn kiến trúc, không tạo luật mới). Mục 6 là **Human checkpoint**. Mã `HT-xx` thuộc hiện trạng (`context/boi-canh-chung/`); `R-xx` không kèm tiền tố là vấn đề của `RequirementReview.md`. Mức độ: **High** = chạm luồng hoặc hợp đồng đang chạy, luật sống còn hoặc tranh chấp đồng thời; **Medium** = thành phần mới chứa luật quan trọng, hoặc sửa nhỏ một thành phần dùng chung; **Low** = ảnh hưởng cục bộ.

**Prompt đã dùng** (theo đề bài, bổ sung đường dẫn nguồn)

```text
Bạn là Software Architect đang phân tích tác động của một requirement change đối với hệ thống MedBook.
Dựa trên Requirement Context (bai-nop/day2/requirement-context/*.md, specs/001-waiting-list/spec.md) và
Current System Context (context/boi-canh-chung/, mã nguồn src/), trước tiên hãy lựa chọn những thông tin
liên quan trực tiếp đến chức năng Dynamic Appointment Rescheduling and Waiting List Management để xây
dựng Task-specific Context, bao gồm: User Stories và Acceptance Criteria liên quan; Business Rules liên
quan; Existing Modules/Services liên quan; Existing APIs và Database Entities liên quan; Technical,
Security hoặc Privacy Constraints liên quan; Open Questions hoặc Assumptions cần lưu ý. Sau đó thực hiện
Impact Analysis và xác định: thành phần hiện có có thể Reuse; thành phần cần Extend hoặc Modify; thành
phần mới có thể cần bổ sung; API hoặc dữ liệu bị ảnh hưởng; Business Flow và Integration Point bị ảnh
hưởng; Dependency, constraint hoặc risk cần lưu ý. Với mỗi tác động, chỉ rõ User Story / Acceptance
Criteria / Business Rule tương ứng. Không đề xuất phương án kiến trúc ở bước này. Không thiết kế lại
toàn bộ hệ thống. Không tự tạo Requirement hoặc Business Rule mới. Nếu thiếu thông tin, đánh dấu
"Cần xác nhận".
```

---

## 1. Task-specific Context (AI đề xuất)

### 1.1 User Stories và Acceptance Criteria liên quan

Mã AC theo `spec.md` (`AC-x.y`, x là số story). `requirement-context/AcceptanceCriteria.md` chi tiết hóa AC của US-02 đến US-04; AC của US-01, US-05, US-06 và các AC sinh ra ở vòng clarify sau (AC-4.9, AC-4.10 của D-34; AC-4.11 của D-33) lấy từ `spec.md`, nguồn mã chính thức khi hai nơi khác nhau.

| Story | MoSCoW (Human) | Acceptance Criteria | Ghi chú cho thiết kế |
| --- | --- | --- | --- |
| US-01 Nhân viên đưa bệnh nhân vào danh sách chờ | Must | AC-1.1 đến AC-1.7 | Giới hạn một mục chờ `active` mỗi chuyên khoa kể cả khi thêm đồng thời (AC-1.4) |
| US-02 Bệnh nhân nhận đề xuất khi slot trống | Must | AC-2.1 đến AC-2.17 | Điểm kích hoạt nằm trong hai luồng đang chạy; lọc 6 điều kiện, thứ tự chọn, lead time, múi giờ |
| US-03 Bệnh nhân chấp nhận đề xuất | Must | AC-3.1 đến AC-3.12 | Giao dịch nguyên tử; tranh chấp với đặt trực tiếp (D-18); `type` bắt buộc (D-26); kiểm trùng giờ lại (D-27) |
| US-04 Từ chối hoặc không phản hồi | Must | AC-4.1 đến AC-4.11 | Hết hạn theo thời gian không gắn với request (D-09, D-12); từ chối hoặc hết hạn khi slot đã bị đặt trực tiếp thì `superseded`, không có đề xuất mới (D-34) |
| US-05 Nhân viên theo dõi danh sách chờ | Should | AC-5.1 đến AC-5.3 | Chỉ đề xuất `pending` hiện tại (D-13) |
| US-06 Nhân viên gỡ mục chờ | Could | AC-6.1 đến AC-6.3 | Gỡ mục đang có đề xuất `pending` (D-29) |
| US-07 đến US-12 | Won't | - | Không đưa vào ngữ cảnh thiết kế (D-07, D-13, D-19, D-23) |

### 1.2 Business Rules liên quan

| Loại quy tắc | Mã | Vì sao liên quan tới tác động |
| --- | --- | --- |
| Kích hoạt | BR-01, BR-13 | Quyết định điểm tích hợp vào `cancelAppointment` và `updateSlot`; slot mới tạo và seed không kích hoạt |
| Danh sách chờ | BR-02, BR-14 | Thực thể và quyền mới của nhân viên; ràng buộc duy nhất ở CSDL |
| Chọn ứng viên | BR-03 (a) đến (f), BR-04, BR-15, BR-16 | Truy vấn mới nối nhiều bảng hiện có; luật trùng giờ là luật MỚI (HT-GAP-03) |
| Vòng đời đề xuất | BR-05 đến BR-12 | Thực thể đề xuất, tác vụ hết hạn, tranh chấp slot |
| Luật hiện có không được mâu thuẫn | HT-BR-03, HT-BR-05 đến HT-BR-11, HT-BR-14 đến HT-BR-16 | Phân quyền, đặt, hủy, xác nhận, sửa slot, chặn giờ |

### 1.3 Existing Modules/Services liên quan

| Mã | Thành phần | Hàm liên quan (đọc từ mã nguồn) |
| --- | --- | --- |
| HT-CMP-01 | `server.js` | gắn router, bộ xử lý lỗi chung, `start()` (đợi DB, migrate, seed, listen) |
| HT-CMP-02 | `src/db/pool.js` | `query`, `getClient` (giao dịch) |
| HT-CMP-03 | `src/db/migrate.js` | `migrate()` idempotent |
| HT-CMP-04 | `src/db/seed.js` | `seed({ reset })`, `resetData()` |
| HT-CMP-05, HT-CMP-06 | `src/errors.js`, `src/utils/validate.js` | `httpError`, `required`, `toInt` (dùng `parseInt`, HT-GAP-11) |
| HT-CMP-07, HT-CMP-08 | `middleware/demoAuth.js`, `middleware/requireRole.js` | gắn `req.user`; 403 `Không đủ quyền` |
| HT-CMP-10, HT-CMP-11 | `routes/doctors.routes.js`, `routes/appointments.routes.js` | 12 trong 16 endpoint |
| HT-CMP-13 | `services/slotService.js` | `updateSlot` (kiểm tra rồi ghi, không giao dịch, HT-GAP-10), `createSlot` |
| HT-CMP-14 | `services/appointmentService.js` | `bookAppointment` (khóa slot), `cancelAppointment` (khóa lịch hẹn rồi slot) |
| HT-CMP-16 | `repositories/doctorRepository.js` | `listSpecializations`, `searchDoctors` |
| HT-CMP-17 | `repositories/slotRepository.js` | `findForUpdate(client, id)`, `updateStatus(client, id, status)`, `updateSlot`, `findDetailedById` |
| HT-CMP-18 | `repositories/appointmentRepository.js` | `create(client, ...)`, `findForUpdate`, `countActiveBySlot` (không nhận `client`), `findDetailedById` |
| HT-CMP-19 đến HT-CMP-26 | `public/` | `patient.js`, `staff.js`, `state.js`, `api.js` (`escapeHtml`), sự kiện `medbook:reload` (`main.js`) |
| HT-CMP-27 | `tests/api.test.js` | 14 test; test 11, 12, 14 (dòng 152, 163, 191) chạm nhánh sửa slot |

### 1.4 Existing APIs và Database Entities liên quan

| Loại | Mã | Vai trò trong tính năng |
| --- | --- | --- |
| API kích hoạt | HT-API-16 `POST /api/appointments/:id/cancel`, HT-API-11 `PUT /api/slots/:id` | Hai thao tác làm slot về `available` (BR-01); hợp đồng phải giữ nguyên |
| API tranh chấp | HT-API-12 `POST /api/appointments` | Đặt trực tiếp vẫn chạy song song với đề xuất (D-18) |
| API vòng đời lịch hẹn | HT-API-13, HT-API-14, HT-API-15 | Lịch hẹn tạo từ đề xuất đi theo luồng hiện có (AC-5.2) |
| API dữ liệu tham chiếu | HT-API-02, HT-API-05, HT-API-06 | Nguồn chọn bệnh nhân, chuyên khoa, bác sĩ cho biểu mẫu thêm mục chờ |
| Bảng | HT-ENT-01 `patients`, HT-ENT-03 `specializations`, HT-ENT-04 `doctors` | Chỉ đọc; `patients` không có dữ liệu y tế |
| Bảng | HT-ENT-05 `slots` | Hai trạng thái `available`, `booked`; không thêm trạng thái giữ chỗ (D-18) |
| Bảng | HT-ENT-06 `appointments` | Chỉ mục `one_active_appointment_per_slot` là lớp phòng thủ cuối (HT-BR-07) |
| Thực thể mới (spec Key Entities) | Mục chờ, Đề xuất lịch hẹn | Chưa tồn tại; Đề xuất là thực thể độc lập, không phải trạng thái của lịch hẹn |

### 1.5 Technical, Security và Privacy Constraints

| Ràng buộc | Nguồn | Tác động lên phân tích |
| --- | --- | --- |
| Giữ nguyên 16 endpoint và 14 test; chỉ THÊM endpoint | Nguyên tắc I; FR-024 | Mọi sửa đổi trong HT-API-11, HT-API-16 chỉ được ở phần nội bộ |
| Không thêm dependency runtime; chạy bằng một lệnh | Nguyên tắc II | Không có hạ tầng hàng đợi hay lập lịch có sẵn để Reuse |
| Route -> service -> repository; service không gọi service | Nguyên tắc III | Logic dùng chung giữa hủy, mở lại, từ chối, hết hạn cần một chỗ đặt không vi phạm luật này (để Bước 2 quyết) |
| SQL thuần tham số hóa | Nguyên tắc IV | Truy vấn ứng viên viết tay; múi giờ truyền bằng tham số |
| Đổi `slots.status` trong giao dịch có khóa dòng; chỉ mục duy nhất làm lớp cuối | Nguyên tắc V; HT-GAP-10 | Đường mới `available` -> `booked` khi chấp nhận; nhánh mở lại hiện chưa có giao dịch |
| Mọi luật có mã và nguồn | Nguyên tắc VI | Không thêm luật ngoài BR-01 đến BR-16 |
| Xác thực demo giả mạo được | HT-GAP-12; D-22 | Kiểm quyền sở hữu đề xuất ở tầng service |
| Lỗi tiếng Việt, không lộ SQL | FR-025; HT-GAP-06 | Endpoint mới không được dựa vào bộ xử lý lỗi chung hiện có |
| Múi giờ Asia/Ho_Chi_Minh trong khi máy chủ, CSDL chạy UTC | D-21; HT-GAP-23 | Mọi phép tính hạn phản hồi, lead time, trùng giờ |
| Seed chạy lại được, không ghi đè dữ liệu người dùng | Ràng buộc kỹ thuật bổ sung; HT-GAP-01, HT-GAP-02 | Không thêm dữ liệu mẫu cho bảng mới |

### 1.6 Open Questions và Assumptions

| Mã | Nội dung | Trạng thái tại Bước 1 | Ảnh hưởng tới thiết kế |
| --- | --- | --- | --- |
| OQ-05 | Thời hạn cấu hình lớn hơn lead time 30 phút | Cần xác nhận tại Bước 1; sau đó đóng bằng D-33 (Bước 5.1), `spec.md` ghi ở vòng clarify 4 (AC-4.11) | Kiểm tra cấu hình; xử lý như rủi ro ở Bước 5.1 |
| OQ-07 | Khôi phục khi việc xét đề xuất gặp lỗi sau khi thao tác hủy hoặc mở lại đã hoàn tất | Cần xác nhận tại Bước 1; sau đó đóng bằng D-32 (Bước 5.1), `spec.md` ghi ở vòng clarify 4 (AC-2.12) | Có hay không cơ chế bù; xử lý như rủi ro ở Bước 5.1 |
| Q-07 | Tiêu chí lâm sàng phân loại mức ưu tiên | Open (Hội đồng chuyên môn) | Không ảnh hưởng cấu trúc; hệ thống chỉ ghi nhận mức do nhân viên chọn |
| Q-28 | Mục tiêu số của KPI | Open (Ban quản lý) | Dữ liệu đề xuất cần giữ thời điểm và trạng thái để đo sau |
| CHK004 | BR-03 (e) áp theo bệnh nhân hay theo mục chờ | Cần xác nhận | Khóa của truy vấn loại ứng viên |
| CHK005 | Đề xuất `superseded` có loại bệnh nhân khỏi lần xét sau của cùng slot không | Cần xác nhận | Điều kiện loại ứng viên theo BR-03 (e) |
| CHK009 | Mục chờ chỉ định bác sĩ khi bác sĩ không còn slot | Cần xác nhận | Không ảnh hưởng cấu trúc |
| - | Vị trí truy vấn kiểm tra bệnh nhân tồn tại (FR-003): hiện không có repository cho `patients` | Cần xác nhận | Một hàm SQL mới; chỗ đặt quyết ở Bước 4 |
| HT-GAP-21 | Đề bài WB-2 mô tả "Đổi lịch", "Thông báo lịch khám", Admin như đã có | Đã xác minh: KHÔNG có trong code | Không được tính là thành phần Reuse |
| Assumption | Bệnh nhân tự mở hoặc làm mới danh sách đề xuất (D-07, D-12) | Đã có quyết định | Cần cơ chế làm mới ở giao diện |
| R-24 | Slot đã `available` trước khi có mục chờ phù hợp, hoặc bị bỏ qua vì ứng viên đứng đầu đang giữ đề xuất khác (D-25), không được đề xuất lại cho tới sự kiện kích hoạt kế tiếp | Hạn chế đã biết, Human chấp nhận cho MVP | Không thêm điểm kích hoạt khi thêm mục chờ hay khi đề xuất kết thúc |
| R-25 | Bệnh nhân tự đặt lịch vẫn giữ mục chờ `active` (D-28), có thể nhận thêm một lịch không trùng giờ cho cùng nhu cầu | Hạn chế đã biết (Medium), Human chấp nhận cho MVP | Không đóng mục chờ trong luồng đặt trực tiếp; cần API gỡ mục chờ |
| R-26 | Nhân viên đổi giờ slot đang có đề xuất `pending` (HT-BR-15): đề xuất giữ nguyên, lead time không kiểm lại | Hạn chế đã biết, Human chấp nhận | Trùng giờ vẫn được kiểm lại khi chấp nhận (D-27) |

### 1.7 Thông tin không đưa vào Task-specific Context

| Thông tin | Lý do loại |
| --- | --- |
| HT-BR-01, HT-BR-04 (đăng nhập, không lộ mật khẩu), HT-BR-13 (tìm bác sĩ) | Không chạm luồng danh sách chờ |
| HT-API-01, HT-API-03, HT-API-04, HT-API-07 đến HT-API-10 | Không đổi và không là điểm tích hợp |
| `doc/specs/waitlist-feature.md`, nhánh `day03` | Mô tả tính năng chưa có trong code, không phải nguồn (`07-phi-chuc-nang-va-cau-hinh.md` §9) |
| US-07 đến US-12 | Won't (current release) |

---

## 2. Impact Analysis (AI đề xuất)

Cột "Module/Component Impact" dùng tên thật của mã nguồn cho thành phần hiện có. Thành phần chưa tồn tại được mô tả theo năng lực cần có, chưa gắn với cách tổ chức kiến trúc (quyết ở Bước 2, Bước 3).

| Requirement | Module/Component Impact | Loại thay đổi | API/Data liên quan | Mức độ |
| --- | --- | --- | --- | --- |
| US-01 / AC-1.1, AC-1.2, AC-1.3; BR-02 | Năng lực quản lý danh sách chờ (thêm, xem mục chờ) | New | API mới cho staff: thêm, xem mục chờ; thực thể Mục chờ | Medium |
| US-01 / AC-1.4; BR-02 (D-20) | `src/db/migrate.js` (HT-CMP-03) | Extend | Bảng Mục chờ; chỉ mục duy nhất từng phần "một mục `active` mỗi bệnh nhân mỗi chuyên khoa" (Nguyên tắc V) | Medium |
| US-01 / AC-1.5, AC-1.6; BR-02, BR-03 (c); FR-003 | `doctorRepository` (HT-CMP-16), `utils/validate.js` (HT-CMP-06) | Reuse (đọc chuyên khoa, bác sĩ; hàm `required`). Kiểm tra bệnh nhân tồn tại chưa có hàm: Cần xác nhận vị trí | HT-ENT-01 `patients`; HT-ENT-04 `doctors.specialization_id` | Low |
| US-01, US-02, US-03 (và API của US-05, US-06) / AC-1.7, AC-2.13, AC-3.9; BR-14 | `demoAuth`, `requireRole` (HT-CMP-07, HT-CMP-08) | Reuse | `requireRole('staff')`, `requireRole('patient')`; 403 `Không đủ quyền` (HT-BR-03) | Low |
| US-01 / AC-1.1 (biểu mẫu thêm) | `public/js/views/staff.js` (HT-CMP-26), `public/index.html` (HT-CMP-19) | Extend | Dữ liệu chọn lấy từ HT-API-02, HT-API-05, HT-API-06 (Reuse, không thêm endpoint liệt kê bệnh nhân) | Low |
| US-02 / AC-2.1, AC-2.3, AC-2.10, AC-2.12; BR-01, BR-12 | `appointmentService.cancelAppointment` (HT-CMP-14) | Extend (nội bộ) | HT-API-16 giữ nguyên request, response, mã lỗi; điểm tích hợp: khi slot vừa chuyển về `available` trong luồng F-2. Xét đề xuất nằm trong hay ngoài giao dịch hủy: quyết ở Bước 2, Bước 3 | High |
| US-02 / AC-2.2, AC-2.9; BR-01, BR-13 | `slotService.updateSlot` (HT-CMP-13) | Extend (nội bộ) | HT-API-11 giữ nguyên hợp đồng; phải phân biệt đúng chuyển `booked` -> `available` với đổi giờ hoặc gửi lại `available`; nhánh này kiểm tra rồi ghi không có giao dịch (HT-GAP-10, R-14). Nguyên tắc V áp cho mọi nhánh đổi `slots.status` của `updateSlot`, gồm cả nhánh chặn giờ (đặt `booked`, HT-BR-16); Human chốt ở rà soát Activity 2 (D-37) | High |
| US-02, US-03 / AC-2.2, AC-3.1; BR-07, BR-10 | `slotRepository` (HT-CMP-17), `appointmentRepository` (HT-CMP-18) | Reuse `findForUpdate`, `updateStatus`, `create`, `findDetailedById`; Extend: thêm hàm nhận `client` để cập nhật slot và đếm lịch hoạt động trong giao dịch, không đổi chữ ký hàm cũ | HT-ENT-05 `slots.status`, HT-ENT-06 | Medium |
| US-02 / AC-2.4 đến AC-2.7, AC-2.11, AC-2.14 đến AC-2.17; BR-03, BR-04, BR-05, BR-15 | Năng lực chọn ứng viên và tạo đề xuất | New | Thực thể Đề xuất; truy vấn nối Mục chờ với `slots`, `doctors`, `appointments` (trùng giờ theo D-31); ràng buộc "một đề xuất `pending` mỗi slot, mỗi mục chờ" | High |
| US-02, US-04 / AC-2.8, AC-4.5; BR-06, BR-16; FR-011, FR-012 | Năng lực tính thời gian: hạn phản hồi, lead time, múi giờ | New (cấu hình và phép tính) | `OFFER_TTL_MINUTES` (D-01); Asia/Ho_Chi_Minh (D-21); `slots.date`, `start_time` không kèm múi giờ, máy chủ chạy UTC (HT-GAP-23) | High |
| US-02, US-04 / AC-2.1, AC-2.13, AC-4.10; BR-11, BR-14 | Năng lực xem đề xuất của bệnh nhân; `public/js/views/patient.js` (HT-CMP-25) | New (API, nghiệp vụ); Extend (giao diện) | `GET /api/my-offers` (D-07), mới nhất trước (D-14); đề xuất `superseded` hiển thị thông báo theo nguyên nhân: "Khung giờ không còn khả dụng" khi slot đã có chủ, "Đề xuất không còn hiệu lực" khi mục chờ bị gỡ, không có thao tác (D-34, D-35); không lộ danh sách chờ, vị trí hàng chờ | Medium |
| US-03 / AC-3.1, AC-3.5 đến AC-3.12; BR-07, BR-14 | Năng lực chấp nhận đề xuất (dùng lại `appointmentRepository.create`, `slotRepository.findForUpdate`, `updateStatus`) | New | API chấp nhận; lịch hẹn tạo `booked` (HT-BR-06); `type` bắt buộc, không đổi âm thầm (D-26, khác HT-GAP-09); kiểm trùng giờ lại (D-27) | High |
| US-03 / AC-3.2 đến AC-3.4; BR-10 | `appointmentService.bookAppointment` (HT-CMP-14), `appointments.routes.js` (HT-CMP-11) | Reuse (không đổi) | HT-API-12; khóa dòng slot (HT-BR-07); 409 `Khung giờ đã được đặt` (HT-BR-08) | High |
| US-03, US-05 / AC-3.1, AC-5.2 | Vòng đời lịch hẹn hiện có | Reuse | HT-API-13, HT-API-14, HT-API-15 (`booked` -> `confirmed`, HT-BR-10) | Low |
| US-04 / AC-4.1, AC-4.2, AC-4.8, AC-4.9; BR-08, BR-03 (e), BR-10; FR-032 | Năng lực từ chối đề xuất và xét người kế tiếp | New | API từ chối; lịch sử đề xuất theo slot và bệnh nhân để áp BR-03 (e); phải đọc trạng thái slot để áp D-34 (slot đã có chủ thì `superseded`, không xét người kế tiếp) | Medium |
| US-04 / AC-4.3 đến AC-4.7, AC-4.9; BR-09, BR-05, BR-10 | Năng lực hết hạn theo thời gian, không gắn với request nào; phát hiện đề xuất có slot đã bị đặt trực tiếp trong tối đa 60 giây (D-34). Cơ chế chạy (tác vụ nền, xét lười hay hàng đợi): Cần xác nhận ở Bước 2, Bước 3 | New (hệ thống chưa có tác vụ nền, `01-pham-vi-va-boi-canh.md` §4) | Thời điểm hết hạn của Đề xuất; trạng thái slot; chạy cùng vòng đời ứng dụng | High |
| US-01 đến US-06 / FR-024 | `server.js` (HT-CMP-01) | Extend | Gắn route mới TRƯỚC bộ xử lý 404 của `/api` (nếu gắn sau, mọi endpoint mới trả `Không tìm thấy API`); có thể phải khởi động năng lực hết hạn cùng ứng dụng (cách chạy: Cần xác nhận ở Bước 2, Bước 3); bộ xử lý lỗi chung KHÔNG sửa (Nguyên tắc I) | Medium |
| Mọi endpoint mới / FR-025 | Xử lý lỗi cho endpoint mới | New | 500 trả `Lỗi máy chủ`, không lộ thông báo PostgreSQL (HT-GAP-06) | Medium |
| US-05 / AC-5.1 đến AC-5.3; BR-14 | Năng lực xem danh sách chờ kèm đề xuất `pending`; `staff.js` | New; Extend | API xem danh sách chờ; chỉ đề xuất `pending` hiện tại (D-13); hiển thị tên và số điện thoại bệnh nhân như danh sách lịch hẹn hiện có (D-36) | Low |
| US-06 / AC-6.1 đến AC-6.3; BR-02, BR-10 | Năng lực gỡ mục chờ và xét lại slot (D-29) | New | API gỡ; đề xuất `pending` của mục chuyển `superseded` | Low |
| US-02 / AC-2.9; BR-13 | `src/db/seed.js` (HT-CMP-04) | Extend (một dòng trong `resetData`) | `truncate ... cascade` hiện có đã kéo theo bảng mới qua khóa ngoại tới `patients`, `slots`; liệt kê tường minh hai bảng mới để không phụ thuộc hành vi cascade và để `restart identity` chắc chắn áp cho sequence của chúng (test dựa vào mã tuần tự). Nếu kiểm chứng cascade đã đủ thì hạ xuống Reuse. Không seed bảng mới; nạp seed không kích hoạt đề xuất; tránh lặp HT-GAP-01, HT-GAP-02 | Low |
| FR-024, SC-006; Nguyên tắc VIII | `tests/api.test.js` (HT-CMP-27) | Reuse (không sửa) | 14 test; 3 test chạm nhánh sửa slot phải vẫn xanh | Medium |
| Nguyên tắc II | `package.json`, `docker-compose.yml`, `Dockerfile` (HT-CMP-28) | Reuse (không đổi) | Chỉ `express`, `pg`; chạy bằng `docker compose up` | Low |
| BR-06 / FR-011 | `.env.example` | Extend | Thêm `OFFER_TTL_MINUTES` | Low |

**Tổng hợp bảng:** 24 dòng tác động; mức độ High 7, Medium 8, Low 9. **Không có thành phần nào thuộc loại Replace**: mọi thành phần hiện có được giữ, chỉ Reuse hoặc Extend.

**Tổng hợp theo thành phần hiện có:**

| Loại | Thành phần hiện có |
| --- | --- |
| Reuse (không đổi mã) | `db/pool.js`, `errors.js`, `utils/validate.js`, `demoAuth`, `requireRole`, `appointments.routes.js`, `doctors.routes.js`, `doctorRepository`, `appointmentService.bookAppointment`, `public/js/api.js`, `public/js/main.js` (sự kiện `medbook:reload`), `tests/api.test.js`, `package.json`, `docker-compose.yml` |
| Extend (thêm, không đổi hợp đồng) | `server.js`, `migrate.js`, `seed.js` (`resetData`), `appointmentService.cancelAppointment`, `slotService.updateSlot`, `slotRepository`, `appointmentRepository`, `public/index.html`, `staff.js`, `patient.js`, `state.js`, `styles.css`, `.env.example` |
| New (năng lực) | Quản lý danh sách chờ, chọn ứng viên và tạo đề xuất, tính thời gian và múi giờ, xem đề xuất, chấp nhận, từ chối, hết hạn theo thời gian, gỡ mục chờ, xử lý lỗi endpoint mới; hai thực thể Mục chờ, Đề xuất |

---

## 3. Business Flow và Integration Point bị ảnh hưởng (AI đề xuất)

| Luồng hiện có (`06-thanh-phan-va-luong.md` §5) | Thay đổi | Integration point | Ghi chú |
| --- | --- | --- | --- |
| F-1 Đặt lịch (HT-API-12) | Không đổi | Tranh chấp slot với chấp nhận đề xuất qua khóa dòng slot và chỉ mục `one_active_appointment_per_slot` | Thứ tự khóa: slot trước |
| F-2 Hủy lịch (HT-API-16) | Thêm bước xét đề xuất | Sau khi slot chuyển `available`; trong hay ngoài giao dịch hủy: quyết ở Bước 2, Bước 3 | Thứ tự khóa: lịch hẹn rồi slot (ngược F-1); FR-024 yêu cầu lỗi khi xét đề xuất không đổi kết quả hủy, nên cách tích hợp phải bảo đảm điều đó |
| F-3 Xác nhận (HT-API-15) | Không đổi | Áp dụng cho lịch hẹn tạo từ đề xuất | - |
| F-4 Sửa slot (HT-API-11) | Nhánh đổi trạng thái (mở lại và chặn giờ) cần giao dịch có khóa (Nguyên tắc V; D-37) | Sau khi slot thật sự chuyển `booked` -> `available`; trong hay ngoài giao dịch: quyết ở Bước 2, Bước 3 | HT-GAP-10; 3 test cũ chạm nhánh này |
| F-5 Đăng nhập, khôi phục phiên | Không đổi | HT-API-02 cung cấp danh sách bệnh nhân cho biểu mẫu | - |
| F-6 Khởi động | Có thể thêm bước khởi động năng lực hết hạn và kiểm tra cấu hình | Cách chạy năng lực hết hạn: Cần xác nhận ở Bước 2, Bước 3 | Test import `app` không chạy `start()`, nên năng lực nào gắn vào `start()` sẽ không chạy trong test |
| Luồng mới | Thêm mục chờ; tạo đề xuất; xem; chấp nhận; từ chối; hết hạn; gỡ | 6 endpoint mới (đề xuất), giao diện bệnh nhân và nhân viên | Chi tiết ở Bước 4 |

## 4. Dependency, constraint và risk cần lưu ý (AI đề xuất)

| Mã | Nội dung | Ảnh hưởng | Mức |
| --- | --- | --- | :---: |
| HT-GAP-10 | Sửa slot kiểm tra rồi ghi không có giao dịch | Slot có thể `available` khi còn lịch hoạt động; đề xuất cho slot đó rồi va chỉ mục duy nhất khi chấp nhận | High |
| HT-GAP-23 | Máy chủ, CSDL chạy UTC; giờ slot không kèm múi giờ | Lead time, hạn phản hồi, trùng giờ có thể lệch 7 giờ | High |
| HT-GAP-03 | Không có luật trùng giờ trong luồng đặt trực tiếp | BR-03 (d) và D-27 là luật mới chỉ của luồng đề xuất; luồng đặt cũ vẫn tạo được lịch trùng giờ | High |
| HT-GAP-19 | Hủy được cả lịch `confirmed` | Phạm vi kích hoạt gồm cả lịch `confirmed` (D-05, AC-2.3) | Low |
| HT-GAP-06, HT-GAP-07, HT-GAP-11, HT-GAP-09 | Lỗi 500 lộ SQL; ghép `...req.body`; `parseInt` lỏng; đổi âm thầm `type` | Không được nhân rộng sang endpoint mới | Medium |
| HT-GAP-12 | Xác thực demo giả mạo được | Quyền sở hữu đề xuất phải kiểm ở service | High |
| HT-GAP-13, HT-GAP-14 | Không có công tắc môi trường; `npm test` xóa sạch CSDL | Test mới dùng cùng khuôn; không có cờ tắt sẵn có | Medium |
| HT-GAP-15 | Không có chỉ mục `appointments.patient_id`, `slots.date` | Truy vấn ứng viên và kiểm trùng giờ cần chỉ mục cho bảng mới (R-17) | Low |
| HT-GAP-18 | 14 test chỉ bảo vệ một phần luật hiện có | "14 test xanh" không chứng minh luật hủy lịch, mở lại slot còn đúng (R-15) | Medium |
| HT-GAP-01, HT-GAP-02 | Seed ghi đè dữ liệu mẫu khi khởi động | Lịch tạo từ đề xuất trên slot mẫu có thể xung đột khi khởi động lại (R-23) | Medium |
| HT-GAP-05 | Slot chồng giờ của cùng bác sĩ được phép | Kết quả kiểm trùng giờ phụ thuộc chất lượng dữ liệu slot | Low |
| HT-GAP-21 | Đề bài lệch hệ thống | Không Reuse "đổi lịch", "thông báo", Admin | High |

---

## 5. Kết luận chuyển sang Bước 2 (AI đề xuất)

- Ba vùng chịu tác động lớn nhất: luồng hủy lịch (`appointmentService.cancelAppointment`), luồng sửa slot (`slotService.updateSlot`, kèm HT-GAP-10) và lớp dữ liệu (`migrate.js` với hai thực thể và các ràng buộc duy nhất mới).
- Câu hỏi kiến trúc mở cho Bước 2: (1) logic chọn ứng viên đặt ở đâu khi được gọi từ ít nhất bốn nơi (hủy, mở lại, từ chối, hết hạn) mà không vi phạm Nguyên tắc III; (2) hết hạn theo thời gian chạy bằng gì khi hệ thống chưa có tác vụ nền và không được thêm dependency; (3) xét đề xuất nằm trong hay ngoài giao dịch của thao tác kích hoạt.

---

## 6. Human checkpoint

| Câu hỏi checkpoint (đề bài) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Task-specific Context có đúng và đủ cho Impact Analysis không? | Đạt, sau hai lần sửa | Bản nháp đầu của AI chỉ lấy AC đã chi tiết hóa ở `AcceptanceCriteria.md` (US-02 đến US-04). Human yêu cầu lấy mã từ `spec.md` để có đủ AC của sáu story. Sau quyết định D-34 (rà soát Activity 1), Human yêu cầu bổ sung FR-032, AC-4.9, AC-4.10 và ba hạn chế đã biết R-24 đến R-26 vào mục 1.6. Human xác nhận mục 1.7: loại phần đăng nhập, tìm bác sĩ khỏi ngữ cảnh. |
| AI có bỏ sót Requirement, AC hoặc Business Rule quan trọng không? | Đạt | Đối chiếu đủ BR-01 đến BR-16 và US-01 đến US-06. Bổ sung theo yêu cầu của Human: FR-024 (giữ kết quả thao tác hủy, mở lại khi xét đề xuất lỗi) gắn vào dòng `cancelAppointment`, `updateSlot`. |
| Các module/service/API/data bị ảnh hưởng có chính xác không? | Đạt, sau khi sửa | Human bác bỏ việc AI liệt kê "Thông báo lịch khám" và "Đổi lịch" là module có sẵn để Reuse: hệ thống không có (HT-GAP-21, D-23). Human xác nhận không có repository cho `patients`, nên vị trí kiểm tra bệnh nhân tồn tại ghi Cần xác nhận, quyết ở Bước 4. Bản nháp AI chỉ ghi `updateSlot` "thêm một lời gọi"; Human yêu cầu ghi rõ khe hở HT-GAP-10 vì R-14 đã giao cho Impact Analysis. |
| Phân loại Reuse / Extend / New có hợp lý không? | Đạt, sau khi sửa | Bản nháp AI xếp `appointmentService.bookAppointment` là Extend (thêm kiểm tra trùng giờ vào đặt trực tiếp). Human bác bỏ: giữ Reuse, không đổi HT-API-12 (Nguyên tắc I, D-18, D-28); HT-GAP-03 vẫn là hiện trạng. Human xác nhận không có Replace. Sau rà soát độc lập: giữ `seed.js` là Extend với lý do ghi ở bảng mục 2 (liệt kê tường minh hai bảng mới trong `truncate`), và sửa cặp truy vết của dòng `demoAuth`, `requireRole` (AC-1.7 thuộc US-01, AC-2.13 thuộc US-02, AC-3.9 thuộc US-03). |
| Constraint hoặc risk quan trọng nào bị bỏ sót? | Đã bổ sung | Human bổ sung HT-GAP-13, HT-GAP-14 (test mới xóa CSDL, không có công tắc môi trường) và HT-GAP-01, HT-GAP-02 (seed khi khởi động lại) vào mục 4. |
| Open Question nào cần được làm rõ trước khi thiết kế kiến trúc? | Không có câu nào chặn Bước 2 | OQ-05 và OQ-07 không đổi cấu trúc kiến trúc, chuyển sang Bước 5.1 để Human quyết cách giảm thiểu (kết quả: D-33, D-32; `spec.md` đã ghi ở vòng clarify 4). Q-07, Q-28 không chặn MVP. CHK004, CHK005, CHK009 và vị trí kiểm tra bệnh nhân tồn tại theo dõi ở `RequirementTraceability.md`. Human phê duyệt chuyển sang Bước 2. |
