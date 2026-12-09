# Task Plan - Phân rã Coding Task cho Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 1 - Bước 0: Task Planning và Decomposition |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Đầu vào | AI-Ready Specification Package của WB-2 (D3-02): `specs/001-waiting-list/` (spec, plan, research, data-model, contracts, quickstart); Architecture Blueprint: `bai-nop/day2/design-context/`; `bai-nop/day2/requirement-context/PrioritizedBacklog.md`; `.specify/memory/constitution.md`; hướng dẫn khóa học `HUONG-DAN-DAY-DU.md` Phần B |
| Đầu ra | File này: danh sách Coding Task CT-01 đến CT-10, dependency, thứ tự triển khai, ánh xạ sang các đợt Spec-Kit, Coding Task được chọn (D3-01) |
| Bước kế tiếp | `development-context.md` (Bước 1: Development Context cho CT-01) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `specs/001-waiting-list/spec.md` | US-01 đến US-06, AC-1.1 đến AC-6.3 (53 AC), FR-001 đến FR-032, BR-01 đến BR-16 (`spec.md:685-702`), quyết định D-01 đến D-37 |
| 2 | `specs/001-waiting-list/plan.md`, `research.md` | Thành phần CMP-01 đến CMP-11 (`plan.md:146-158`), cây file (`plan.md:107-138`), thành phần chịu trách nhiệm từng BR (`plan.md:164-183`), R-01 đến R-13 |
| 3 | `specs/001-waiting-list/data-model.md`, `contracts/` | ENT-01, ENT-02, bất biến I-W1 đến I-W7; API-01 đến API-06 |
| 4 | `bai-nop/day2/requirement-context/PrioritizedBacklog.md` | MoSCoW do Human chốt (`PrioritizedBacklog.md:63-76`), ước lượng độ phức tạp theo story (`:46-51`) |
| 5 | `bai-nop/day2/design-context/` (`ComponentDesign.md`, `RequirementTraceability.md`, `README.md`) | Reuse, Extend, New; điểm còn mở trước `/speckit-tasks` (MB-01 đến MB-03, IS-02, IS-11, IS-12, MA-03 đến MA-08, RSK-21) |
| 6 | `.specify/memory/constitution.md` | Nguyên tắc I đến VIII, định nghĩa hoàn thành |
| 7 | `../HUONG-DAN-DAY-DU.md` Phần B (bước 13, 18 đến 22) | Thứ tự đợt hiện thực của dự án |
| 8 | Quyết định Day 3 D3-01 đến D3-06 | Phạm vi workshop |

**Quy ước**

- Mã theo gói đặc tả WB-2 (D3-02): `US-xx`, `AC-x.y`, `BR-xx`, `FR-xxx`, `API-xx`, `ENT-xx`, `CMP-xx`, `D-xx`.
  Mã `CT-xx` là coding task mới của tài liệu này. Gói đặc tả của giảng viên (`spec/waitlist-feature.md`) không có
  trong tài liệu được cấp nên không dùng mã của gói đó.
- Mục 1 đến 6 là **AI đề xuất**; mục 7 là **Human checkpoint**. Điểm chưa có căn cứ ghi **Cần xác nhận**.
- **Activity artifact và Implementation**: tài liệu này là artifact lập kế hoạch, không phải code. Trong workshop
  chỉ CT-01 được hiện thực (D3-01). CT-02 đến CT-10 là backlog cho phần hiện thực của dự án (Spec-Kit
  `/speckit-tasks` và `/speckit-implement`, hướng dẫn Phần B bước 13 đến 25), không làm trong workshop này.

**Prompt đã dùng** (prompt gợi ý của workbook, điền đầu vào cụ thể)

```text
Bạn là một Technical Lead đang lập kế hoạch phát triển chức năng Dynamic Appointment Rescheduling &
Waiting List Management cho hệ thống MedBook.
Dựa trên:
- AI-Ready Specification Package (specs/001-waiting-list/: spec.md, plan.md, data-model.md, contracts/;
  PrioritizedBacklog.md)
- Architecture Blueprint (bai-nop/day2/design-context/, plan.md mục Thiết kế thành phần)
Hãy phân rã feature thành các coding tasks có thể triển khai độc lập.
Không sinh mã nguồn.
Đối với mỗi task, hãy xác định:
- Mục tiêu của task
- User Story và Acceptance Criteria liên quan
- Thành phần chính bị ảnh hưởng (UI, API, Service, Database...)
- Các task phụ thuộc (nếu có)
- Mức độ ưu tiên
- Ước lượng độ phức tạp (Low / Medium / High)
Cuối cùng, đề xuất một coding task phù hợp nhất để thực hiện trong phạm vi workshop và giải thích lý do
lựa chọn.
```

---

## 1. Danh sách Coding Task (AI đề xuất)

Nguyên tắc phân rã: mỗi task gắn với một tập AC kiểm chứng được độc lập, đi theo thứ tự đợt của hướng dẫn bước 13
(migration và repository, Offer Engine, hook sau commit, chấp nhận và từ chối, sweeper, API, giao diện) và theo
thành phần đã thiết kế ở `plan.md:146-158`. Mỗi task tự mang test cho AC của nó (Nguyên tắc VIII); CT-10 chỉ phủ
phần xuyên story. Ưu tiên lấy theo MoSCoW Human đã chốt (`PrioritizedBacklog.md:63-68`).

### 1.1 Tổng quan

| CT | Tên | US | Ưu tiên | Độ phức tạp | Phụ thuộc trực tiếp |
| --- | --- | --- | --- | --- | --- |
| **CT-01** | **Thêm và xem danh sách chờ (ENT-01, API-01, API-02)** | US-01 | Must | Medium | Không |
| CT-02 | Offer Engine: chọn ứng viên, tạo đề xuất, ENT-02 và cấu hình đề xuất | US-02 (và AC-4.11) | Must | High | CT-01 |
| CT-03 | Hook sau commit ở hủy lịch và mở lại slot | US-02 | Must | Medium | CT-02 |
| CT-04 | Chấp nhận và từ chối đề xuất, xung đột và đồng thời (API-05, API-06) | US-03, US-04 | Must | High | CT-02 |
| CT-05 | Sweeper hết hạn và phát hiện slot đã bị giữ | US-04 | Must | Medium | CT-02, CT-04 |
| CT-06 | Danh sách đề xuất của bệnh nhân (API-04) | US-02, US-04 | Must | Low | CT-02 |
| CT-07 | Gỡ mục chờ có xử lý đề xuất đang chờ (API-03) | US-06 | Could | Medium | CT-01, CT-02, CT-04 |
| CT-08 | Theo dõi danh sách chờ kèm đề xuất `pending` (API-02 đủ `pendingOffer`) | US-05 | Should | Low | CT-01, CT-02, CT-04 |
| CT-09 | Giao diện tối thiểu cho nhân viên và bệnh nhân | US-01 đến US-06 | Must (một phần Should, Could) | Medium | CT-01, CT-04, CT-06, CT-07, CT-08 |
| CT-10 | Kiểm thử tích hợp xuyên story và đồng thời | US-01 đến US-06 | Must | Medium | CT-03, CT-05, CT-07, CT-08 |

### 1.2 Chi tiết từng task

**CT-01 - Thêm và xem danh sách chờ** (task được chọn, D3-01)

| Thuộc tính | Nội dung |
| --- | --- |
| Mục tiêu | Nhân viên thêm một bệnh nhân vào danh sách chờ của một chuyên khoa (bác sĩ chỉ định tùy chọn, mức ưu tiên do nhân viên gán) và xem danh sách chờ; tối đa một mục `active` mỗi bệnh nhân mỗi chuyên khoa, kể cả khi thêm đồng thời |
| User Story | US-01 (`spec.md:188-231`) |
| Acceptance Criteria | AC-1.1 đến AC-1.7; riêng phần "gỡ một mục chờ" của AC-1.7 chuyển sang CT-07 vì API-03 nằm ngoài CT-01 (D3-04) |
| Business Rules | BR-02, BR-14; BR-03 (c) khi thêm (AC-1.2, AC-1.6); BR-04 chỉ ở phần ghi nhận thời điểm vào và thứ tự hiển thị của API-02; không vi phạm BR-01, BR-13 vì thêm mục chờ không kích hoạt Engine (D3-06). FR-001 đến FR-004, FR-025, FR-030 |
| Thành phần | **DB**: ENT-01 `waiting_list_entries` cùng chỉ mục `one_active_entry_per_patient_specialty`, `waiting_list_entries_active_spec_idx`, CHECK (`src/db/migrate.js`); thêm bảng vào `resetData()` (`src/db/seed.js`). **Repository**: `src/repositories/waitingListRepository.js` (CMP-04, mới). **Service**: `src/services/waitingListService.js` (CMP-06, mới, phần thêm và liệt kê). **API**: `src/routes/waitingList.routes.js` (CMP-08, API-01, API-02), gắn vào `server.js`; `src/utils/safeError.js` (R-09). **Engine**: không. **UI**: không (D3-04) |
| Phụ thuộc | Không |
| Ưu tiên | Must (`PrioritizedBacklog.md:63`) |
| Độ phức tạp | Medium: một bảng, ba lớp mới mỏng, nhưng có 6 nhánh lỗi kiểm tra đầu vào và test đồng thời AC-1.4 (Nguyên tắc V, VIII); backlog ước lượng "Thấp - Trung bình" (`PrioritizedBacklog.md:46`) |
| Ranh giới | `pendingOffer` của API-02 luôn `null`, ENT-02 thuộc CT-02 (D3-03); không API-03, không UI (D3-04); không gọi Engine (D3-06); test theo D3-05 |

**CT-02 - Offer Engine: chọn ứng viên, tạo đề xuất, ENT-02 và cấu hình đề xuất**

| Thuộc tính | Nội dung |
| --- | --- |
| Mục tiêu | Với một slot vừa trống, chọn mục chờ hợp lệ đứng đầu theo BR-03, BR-04 và tạo đúng một đề xuất `pending` có hạn phản hồi, an toàn khi đồng thời (R-05) |
| User Story | US-02; AC-4.11 của US-04 (cấu hình thời hạn) |
| Acceptance Criteria | AC-2.1 (phần tạo đề xuất và hạn phản hồi), AC-2.4, AC-2.5, AC-2.6, AC-2.7, AC-2.8, AC-2.10 (không tạo đề xuất), AC-2.11, AC-2.14, AC-2.15, AC-2.16, AC-2.17, AC-4.11 |
| Business Rules | BR-03, BR-04, BR-05, BR-06, BR-12, BR-13 (chỉ nhận lý do kích hoạt hợp lệ), BR-15, BR-16 |
| Thành phần | **DB**: ENT-02 `appointment_offers` cùng `one_pending_offer_per_slot`, `one_pending_offer_per_entry`, ba chỉ mục thường, CHECK; thêm vào `resetData()`. **Engine**: `src/engine/offerConfig.js` (CMP-03), `src/engine/offerEngine.js` (CMP-01, `handleSlotFreed`, `evaluateSlot`). **Repository**: `src/repositories/offerRepository.js` (CMP-05, truy vấn ứng viên, chèn đề xuất); tái dùng `slotRepository.findForUpdate`. **server.js**: kiểm tra cấu hình trong `start()` (D-33). **Service, API, UI**: không |
| Phụ thuộc | CT-01 (khóa ngoại tới ENT-01, ứng viên lấy từ ENT-01) |
| Ưu tiên | Must (`PrioritizedBacklog.md:64`) |
| Độ phức tạp | High: lọc 6 điều kiện, thứ tự chọn, lead time theo múi giờ Asia/Ho_Chi_Minh (R-06), thứ tự khóa toàn cục và hai chỉ mục duy nhất (R-05) |
| Ghi chú | MB-01, MB-03 (BR-03 (e) áp theo bệnh nhân hay mục chờ; đề xuất `superseded` có loại bệnh nhân khỏi lần xét sau không) còn **Cần xác nhận** từ WB-2 (`RequirementTraceability.md` mục 4), phải chốt trước task này |

**CT-03 - Hook sau commit ở hủy lịch và mở lại slot**

| Thuộc tính | Nội dung |
| --- | --- |
| Mục tiêu | Sau khi hủy lịch hẹn đang hoạt động hoặc mở lại slot đã commit, gọi Engine ngoài giao dịch; lỗi Engine không đổi kết quả của endpoint cũ |
| User Story | US-02 |
| Acceptance Criteria | AC-2.1 (kích hoạt khi hủy lịch `booked`), AC-2.2, AC-2.3, AC-2.9, AC-2.10 (thao tác hủy trả như hiện tại), AC-2.12 |
| Business Rules | BR-01, BR-13; FR-024; D-32, D-37 |
| Thành phần | **Service**: `appointmentService.cancelAppointment`, `slotService.updateSlot` (nhánh mở lại và nhánh chặn giờ vào giao dịch có khóa dòng, R-04, D-37). **Repository**: hàm mới nhận `client` trong `slotRepository`, `appointmentRepository`, không đổi chữ ký hàm cũ. **Engine**: chỉ gọi `handleSlotFreed`. **API**: hợp đồng HT-API-11, HT-API-16 không đổi |
| Phụ thuộc | CT-02 |
| Ưu tiên | Must (`PrioritizedBacklog.md:64`) |
| Độ phức tạp | Medium: lượng code nhỏ nhưng chạm hai luồng hiện có và ba test cũ của nhánh mở lại (`research.md` R-04); 14 test cũ phải xanh (Nguyên tắc I) |

**CT-04 - Chấp nhận và từ chối đề xuất, xung đột và đồng thời**

| Thuộc tính | Nội dung |
| --- | --- |
| Mục tiêu | Bệnh nhân chủ sở hữu chấp nhận (tạo lịch `booked` trong một giao dịch) hoặc từ chối đề xuất; xử lý slot đã bị giữ, trùng giờ, quá hạn, chấp nhận lặp và tranh chấp với đặt trực tiếp |
| User Story | US-03; US-04 (phần từ chối) |
| Acceptance Criteria | AC-3.1 đến AC-3.12; AC-4.1, AC-4.2, AC-4.8; AC-4.9 (nhánh từ chối); AC-4.10 (phản hồi bị từ chối với đề xuất `superseded`) |
| Business Rules | BR-07, BR-08, BR-10, BR-14, BR-06 (FR-018), BR-03 (d) khi chấp nhận (FR-027); D-26, D-27, D-34 |
| Thành phần | **API**: `src/routes/offers.routes.js` (CMP-09, API-05, API-06, `requireRole('patient')`). **Service**: `src/services/offerService.js` (CMP-07, `acceptOffer`, `declineOffer`). **Repository**: cập nhật có điều kiện trong `offerRepository`, chuyển `fulfilled` có điều kiện trong `waitingListRepository`; tái dùng `appointmentRepository.create`, `slotRepository.findForUpdate`. **Engine**: gọi sau commit khi từ chối (`offer_declined`). **DB**: dựa vào chỉ mục `one_active_appointment_per_slot` hiện có |
| Phụ thuộc | CT-02 (cần đề xuất và Engine để xét người kế tiếp) |
| Ưu tiên | Must (`PrioritizedBacklog.md:65-66`) |
| Độ phức tạp | High: giao dịch nguyên tử nhiều bước theo thứ tự khóa slot, bệnh nhân, đề xuất, mục chờ (R-13); test đồng thời AC-3.4, AC-3.5 |

**CT-05 - Sweeper hết hạn và phát hiện slot đã bị giữ**

| Thuộc tính | Nội dung |
| --- | --- |
| Mục tiêu | Lượt quét định kỳ chuyển đề xuất `superseded` khi slot đã có chủ (D-34), rồi chuyển `expired` đề xuất quá hạn và gọi Engine xét người kế tiếp; độ trễ tối đa 60 giây |
| User Story | US-04 |
| Acceptance Criteria | AC-4.3, AC-4.4, AC-4.5, AC-4.6, AC-4.7, AC-4.9 (nhánh hết hạn và lượt quét); Edge Case khởi động lại (`spec.md:538-539`, MA-03) |
| Business Rules | BR-05, BR-09, BR-10, BR-12, BR-16; D-09, D-12, D-34 |
| Thành phần | **Engine**: `src/engine/offerSweeper.js` (CMP-02, `sweepOnce`, `startSweeper`, `stopSweeper`), chu kỳ trong `offerConfig.js`. **Repository**: cập nhật hàng loạt có điều kiện trong `offerRepository`. **server.js**: khởi động sweeper trong `start()`, test không khởi động sweeper (R-07) |
| Phụ thuộc | CT-02; CT-04 (AC-4.6 cần luồng chấp nhận) |
| Ưu tiên | Must (`PrioritizedBacklog.md:66`) |
| Độ phức tạp | Medium: hai giao dịch ngắn có `lock_timeout`, cờ đang chạy, test chồng lượt quét AC-4.7 |
| Ghi chú | Khoảng hợp lệ của `OFFER_SWEEP_INTERVAL_SECONDS` (5 đến 60 theo R-08 hay 5 đến 30 theo IS-02) còn **Cần xác nhận** từ WB-2 |

**CT-06 - Danh sách đề xuất của bệnh nhân (API-04)**

| Thuộc tính | Nội dung |
| --- | --- |
| Mục tiêu | Bệnh nhân xem mọi đề xuất của chính bệnh nhân đó, mới nhất trước, kèm `remainingSeconds`, `supersededReason` |
| User Story | US-02, US-04 |
| Acceptance Criteria | AC-2.1 (phần bệnh nhân thấy đề xuất), AC-2.13, AC-4.10 (dữ liệu hiển thị theo nguyên nhân) |
| Business Rules | BR-11, BR-14, BR-10; D-07, D-14, D-35 |
| Thành phần | **API**: `GET /api/my-offers` trong `offers.routes.js`. **Service**: `offerService.listMyOffers`. **Repository**: truy vấn theo bệnh nhân trong `offerRepository` |
| Phụ thuộc | CT-02 |
| Ưu tiên | Must (thuộc US-02, `PrioritizedBacklog.md:64`) |
| Độ phức tạp | Low: một truy vấn đọc, kiểm vai trò |
| Ghi chú | Dùng chung file `offers.routes.js`, `offerService.js` với CT-04; nên làm tuần tự để tránh xung đột sửa file |

**CT-07 - Gỡ mục chờ có xử lý đề xuất đang chờ (API-03)**

| Thuộc tính | Nội dung |
| --- | --- |
| Mục tiêu | Nhân viên gỡ mục chờ `active`; nếu mục đang giữ đề xuất `pending` thì đề xuất chuyển `superseded` (`entry_removed`) trong cùng giao dịch và Engine xét người kế tiếp sau commit |
| User Story | US-06 |
| Acceptance Criteria | AC-6.1, AC-6.2, AC-6.3; phần "gỡ một mục chờ" của AC-1.7 |
| Business Rules | BR-02, BR-03 (a), BR-10, BR-14; FR-023, FR-029; D-29, D-35 |
| Thành phần | **API**: `POST /api/waiting-list/:id/remove` trong `waitingList.routes.js`, `:id` số nguyên dương chặt. **Service**: hàm gỡ trong `waitingListService.js` theo thứ tự khóa toàn cục (R-13). **Repository**: cập nhật có điều kiện trong `waitingListRepository`, `offerRepository`. **Engine**: gọi sau commit (`entry_removed`) |
| Phụ thuộc | CT-01; CT-02 và CT-04 cho AC-6.3 (đề xuất tồn tại và thao tác chấp nhận sau khi gỡ bị từ chối) |
| Ưu tiên | Could (`PrioritizedBacklog.md:68`) |
| Độ phức tạp | Medium: thứ tự khóa và thử lại một lần khi Engine vừa tạo đề xuất (R-13) |
| Ghi chú | Phạm vi hiện thực của US-06 (RSK-21) còn **Cần xác nhận** trước `/speckit-tasks` (`RequirementTraceability.md:189`) |

**CT-08 - Theo dõi danh sách chờ kèm đề xuất `pending`**

| Thuộc tính | Nội dung |
| --- | --- |
| Mục tiêu | API-02 trả `pendingOffer` thật (khung giờ, hạn phản hồi, `remainingSeconds`) thay cho giá trị `null` của CT-01 (D3-03); không trả lịch sử đề xuất (D-13) |
| User Story | US-05 |
| Acceptance Criteria | AC-5.1, AC-5.2, AC-5.3 |
| Business Rules | BR-14; D-13, D-36 |
| Thành phần | **Repository**: truy vấn liệt kê của `waitingListRepository` nối ENT-02. **Service, API**: hợp đồng API-02 không đổi |
| Phụ thuộc | CT-01, CT-02; CT-04 cho AC-5.2 (mục `fulfilled` sau khi chấp nhận) |
| Ưu tiên | Should (`PrioritizedBacklog.md:67`) |
| Độ phức tạp | Low |

**CT-09 - Giao diện tối thiểu**

| Thuộc tính | Nội dung |
| --- | --- |
| Mục tiêu | Nhân viên: biểu mẫu thêm mục chờ, bảng mục chờ kèm đề xuất `pending`, nút gỡ. Bệnh nhân: thẻ đề xuất có đếm ngược, chọn hình thức khám, Chấp nhận, Từ chối, polling 30 giây, thông báo `superseded` theo nguyên nhân (R-11) |
| User Story | US-01 đến US-06 (phần giao diện) |
| Acceptance Criteria | AC-1.1 (biểu mẫu), AC-2.1 (thẻ đề xuất), AC-3.1, AC-3.10, AC-3.11 (chọn hình thức khám), AC-4.10, AC-5.1, AC-6.1; SC-007, SC-008 |
| Business Rules | BR-11, BR-14; D-07, D-35, D-36 |
| Thành phần | **UI**: `public/index.html`, `public/js/views/staff.js` (CMP-10), `public/js/views/patient.js` (CMP-11), `public/js/state.js`, `public/styles.css`; dữ liệu chọn lấy từ HT-API-02, HT-API-05, HT-API-06 (Reuse) |
| Phụ thuộc | CT-01, CT-04, CT-06, CT-08; CT-07 cho nút gỡ |
| Ưu tiên | Must cho biểu mẫu thêm và thẻ đề xuất (US-01 đến US-04); Should cho bảng theo dõi (US-05); Could cho nút gỡ (US-06) |
| Độ phức tạp | Medium |
| Ghi chú | Bố cục thẻ đề xuất (`design-context/README.md:137`) còn **Cần xác nhận** từ WB-2 |

**CT-10 - Kiểm thử tích hợp xuyên story và đồng thời**

| Thuộc tính | Nội dung |
| --- | --- |
| Mục tiêu | Kiểm chứng chuỗi đầy đủ (hủy, đề xuất, chấp nhận; từ chối hoặc hết hạn rồi chuyển người kế tiếp), các ca đồng thời xuyên thành phần, hồi quy luật hiện có bị chạm tới; đối chiếu kịch bản `quickstart.md` K-1 đến K-7b |
| User Story | US-01 đến US-06 |
| Acceptance Criteria | AC-4.4 (chuỗi tất cả từ chối hoặc hết hạn); kiểm lại đồng thời AC-2.11, AC-3.4, AC-3.5, AC-4.6, AC-4.7 trên luồng đầy đủ; MA-07 (chấp nhận cùng lúc gỡ mục chờ, IS-12); SC-004, SC-006 |
| Business Rules | BR-05, BR-07, BR-10 (bất biến I-W1 đến I-W7) |
| Thành phần | **Test**: `tests/waitlist.test.js` và file test liên quan; cách chạy test song song (IS-11) |
| Phụ thuộc | CT-03, CT-05, CT-07, CT-08 (gián tiếp CT-01 đến CT-08) |
| Ưu tiên | Must (Nguyên tắc VIII; SC-004, SC-006) |
| Độ phức tạp | Medium |
| Ghi chú | MA-03 đến MA-08 (AC còn thiếu, `RequirementTraceability.md:150-155`) còn **Cần xác nhận** trước khi viết test tương ứng |

### 1.3 Độ phủ Business Rule theo task

| BR | Task hiện thực chính | Task liên quan |
| --- | --- | --- |
| BR-01 Kích hoạt | CT-03 | CT-02 (lọc lý do kích hoạt) |
| BR-02 Vào danh sách chờ | CT-01 | CT-07 (gỡ) |
| BR-03 Lọc ứng viên | CT-02 | CT-01 (c khi thêm), CT-04 (d khi chấp nhận), CT-07 (a) |
| BR-04 Thứ tự chọn | CT-02 | CT-01 (thứ tự hiển thị API-02) |
| BR-05 Tính duy nhất `pending` | CT-02 | CT-05, CT-10 |
| BR-06 Hạn phản hồi | CT-02 | CT-04 (phản hồi sau hạn) |
| BR-07 Chấp nhận | CT-04 | CT-10 |
| BR-08 Từ chối | CT-04 | - |
| BR-09 Hết hạn | CT-05 | - |
| BR-10 Ai giữ slot trước thắng | CT-04, CT-05 | CT-07 (`superseded` khi gỡ), CT-06 |
| BR-11 Thông báo trong ứng dụng | CT-06 | CT-09 |
| BR-12 Hết ứng viên | CT-02 | CT-05 |
| BR-13 Không kích hoạt slot mới, seed | CT-03 | CT-02, CT-01 (D3-06) |
| BR-14 Quyền sở hữu, riêng tư | CT-01, CT-04, CT-06 | CT-07, CT-08 |
| BR-15 Không đề xuất khi giữ `pending` trùng giờ | CT-02 | - |
| BR-16 Lead time | CT-02 | CT-05 |

Cả 53 AC của US-01 đến US-06 đều có task chịu trách nhiệm (bảng 1.2). US-07 đến US-12 là Won't
(`PrioritizedBacklog.md:69-76`) nên không có task.

---

## 2. Dependency giữa các task

| CT | Phụ thuộc trực tiếp | Căn cứ | Làm song song được với |
| --- | --- | --- | --- |
| CT-01 | Không | US-01 là đầu vào của mọi story (`spec.md:196-201`); không cần Engine để kiểm chứng | - |
| CT-02 | CT-01 | ENT-02 có khóa ngoại `waiting_list_entry_id` tới ENT-01 (`data-model.md:60`); ứng viên lấy từ ENT-01 | - |
| CT-03 | CT-02 | Hook gọi `offerEngine.handleSlotFreed` (`plan.md:187-194`) | CT-04, CT-06 |
| CT-04 | CT-02 | Cần đề xuất `pending` và Engine để xét người kế tiếp khi từ chối (`plan.md:206-209`) | CT-03, CT-06 |
| CT-05 | CT-02, CT-04 | Sweeper gọi Engine (`research.md` R-07); AC-4.6 đồng thời chấp nhận và hết hạn | CT-06, CT-08 |
| CT-06 | CT-02 | Đọc ENT-02 | CT-03, CT-04 (nhưng chung file với CT-04) |
| CT-07 | CT-01, CT-02, CT-04 | AC-6.1, AC-6.2 chỉ cần CT-01; AC-6.3 cần đề xuất `pending` (CT-02) và thao tác chấp nhận bị từ chối sau khi gỡ (CT-04) | CT-05, CT-08 |
| CT-08 | CT-01, CT-02, CT-04 | `pendingOffer` đọc từ ENT-02; AC-5.2 cần mục `fulfilled` do chấp nhận tạo ra | CT-05, CT-07 |
| CT-09 | CT-01, CT-04, CT-06, CT-07, CT-08 | Giao diện gọi API-01 đến API-06 | - |
| CT-10 | CT-03, CT-05, CT-07, CT-08 | Kiểm chứng luồng xuyên story cần mọi thành phần backend | CT-09 |

```mermaid
flowchart LR
    CT01["CT-01 Thêm và xem danh sách chờ<br/>US-01 - Must - Medium<br/>(workshop, D3-01)"]
    CT02["CT-02 Offer Engine + ENT-02<br/>US-02 - Must - High"]
    CT03["CT-03 Hook sau commit<br/>US-02 - Must - Medium"]
    CT04["CT-04 Chấp nhận, từ chối<br/>US-03, US-04 - Must - High"]
    CT05["CT-05 Sweeper hết hạn<br/>US-04 - Must - Medium"]
    CT06["CT-06 API-04 my-offers<br/>US-02, US-04 - Must - Low"]
    CT07["CT-07 API-03 gỡ mục chờ<br/>US-06 - Could - Medium"]
    CT08["CT-08 Theo dõi pendingOffer<br/>US-05 - Should - Low"]
    CT09["CT-09 Giao diện tối thiểu<br/>Must/Should/Could - Medium"]
    CT10["CT-10 Kiểm thử xuyên story<br/>Must - Medium"]
    CT01 --> CT02
    CT02 --> CT03
    CT02 --> CT04
    CT02 --> CT05
    CT04 --> CT05
    CT02 --> CT06
    CT01 --> CT07
    CT02 --> CT07
    CT04 --> CT07
    CT01 --> CT08
    CT02 --> CT08
    CT04 --> CT08
    CT01 --> CT09
    CT04 --> CT09
    CT06 --> CT09
    CT07 --> CT09
    CT08 --> CT09
    CT03 --> CT10
    CT05 --> CT10
    CT07 --> CT10
    CT08 --> CT10
    classDef selected stroke-width:4px
    class CT01 selected
```

---

## 3. Thứ tự triển khai đề xuất

Thứ tự tôn trọng dependency ở mục 2, ưu tiên Must trước Should, Could, và khớp thứ tự đợt của hướng dẫn bước 13.

| Thứ tự | CT | Lý do vị trí |
| ---: | --- | --- |
| 1 | CT-01 | Gốc của đồ thị; hiện thực trong workshop (D3-01) |
| 2 | CT-02 | Mọi luồng đề xuất phụ thuộc Engine và ENT-02 |
| 3 | CT-03 | Nối Engine vào hai sự kiện kích hoạt; chạm luồng cũ nên làm sớm để phát hiện hồi quy |
| 4 | CT-04 | Luồng chính của US-03 và nhánh từ chối của US-04 |
| 5 | CT-05 | Cần CT-04 cho ca đồng thời AC-4.6 |
| 6 | CT-06 | Độc lập sau CT-02, có thể kéo lên sớm hơn nếu cần kiểm chứng qua API; đặt sau CT-04 vì chung file |
| 7 | CT-08 | Should; hoàn thiện API-02 |
| 8 | CT-07 | Could; cần CT-04 cho AC-6.3 |
| 9 | CT-09 | Cần đủ API |
| 10 | CT-10 | Chốt sau cùng; test của từng CT đã viết trong CT đó |

---

## 4. Ánh xạ CT-xx sang các đợt hiện thực Spec-Kit (hướng dẫn Phần B)

**Chỉ CT-01 được hiện thực trong workshop này (D3-01). CT-02 đến CT-10 là backlog cho phần hiện thực của dự án,
thực hiện bằng `/speckit-tasks` và `/speckit-implement` theo hướng dẫn Phần B bước 13 đến 25, không làm ở đây.**

| Bước hướng dẫn | Nội dung đợt (theo `HUONG-DAN-DAY-DU.md`) | CT | Ghi chú |
| --- | --- | --- | --- |
| 13 `/speckit-tasks` | Chia task theo user story, thứ tự migration và repository, Engine, hook, accept/decline, sweeper, API, giao diện | CT-01 đến CT-10 là đầu vào mức thô | `tasks.md` chưa được tạo (`plan.md:104`); task T-xxx sinh ra phải trỏ về AC như bảng 1.2. AI đề xuất: task của CT-01 được ghi nhận là đã xong, kèm dẫn chứng commit của workshop, để `/speckit-converge` (bước 24) không tạo lại |
| 18 Implement đợt 1 | Migration, repository, Offer Engine (chọn ứng viên, tạo đề xuất) | CT-01 (phần ENT-01, repository; đã làm ở workshop), CT-02 | CT-01 được làm trước thứ tự của hướng dẫn vì là gốc dependency và kiểm chứng độc lập (D3-01) |
| 19 Chạy test, tìm nguyên nhân gốc | Test chạy song song trên một CSDL gây bế tắc | Áp dụng cho test của CT-01 trở đi | Cách xử lý chọn ở CT-01 (xem `development-context.md` mục 9) dùng lại cho mọi file test sau |
| 20 Implement đợt 2 | Hook sau commit ở hủy lịch và mở lại slot; accept/decline; xung đột lịch và race condition | CT-03, CT-04 | - |
| 21 Implement đợt 3 | Sweeper, endpoint waiting-list và my-offers, giao diện tối thiểu | CT-05, CT-06, CT-07, CT-08, CT-09 | API-01, API-02 của "endpoint waiting-list" đã có từ CT-01; đợt 3 chỉ thêm API-03 (CT-07) và `pendingOffer` (CT-08) |
| 22 Bổ sung kiểm thử từ AC | Test trỏ về từng AC, gồm đồng thời; báo cáo coverage | CT-10 | Kết hợp test đã có của CT-01 đến CT-09 |
| 23 đến 25 | Code review, converge, đóng gói | Không phải coding task | - |

---

## 5. Coding Task được AI đề xuất cho workshop: CT-01

**Đề xuất**: CT-01 "Thêm và xem danh sách chờ" (US-01; API-01 `POST /api/waiting-list`, API-02
`GET /api/waiting-list`; migration ENT-01).

**Lý do**

1. Must và là gốc dependency: mọi task khác cần mục chờ (mục 2); không có CT-01 thì không có ứng viên để đề xuất
   (`spec.md:196-197`).
2. Kiểm chứng độc lập: Independent Test của US-01 không cần cơ chế đề xuất (`spec.md:199-201`).
3. Đủ các loại AC cần luyện trong Activity 1 và Activity 2: happy path (AC-1.1), alternative (AC-1.2, AC-1.3),
   kiểm tra đầu vào (AC-1.5, AC-1.6), phân quyền (AC-1.7) và đồng thời (AC-1.4) chạm chỉ mục duy nhất (Nguyên tắc
   V, VIII).
4. Vừa thời lượng 35 phút: một bảng, ba file mới mỏng theo khuôn phân lớp hiện có, tái dùng `demoAuth`,
   `requireRole`, `httpError`, `required`; ranh giới đã chốt bằng D3-03, D3-04, D3-06.
5. Rủi ro thấp cho hệ thống đang chạy: không chạm luồng đặt lịch, hủy lịch, slot; chỉ thêm endpoint (Nguyên tắc I).

**Phương án đã cân nhắc**

| Ứng viên | Ưu điểm | Lý do không chọn |
| --- | --- | --- |
| CT-02 Offer Engine | Giá trị cốt lõi | High, phụ thuộc CT-01, vượt 35 phút |
| CT-06 API-04 | Low | Không kiểm chứng được khi chưa có Engine tạo đề xuất (phụ thuộc CT-02) |
| CT-08 Theo dõi | Low | Should; phụ thuộc CT-02 |
| CT-04 Chấp nhận, từ chối | Nhiều ca đồng thời | High; phụ thuộc CT-02 |

---

## 6. Điểm Cần xác nhận ảnh hưởng backlog (không chặn CT-01)

| Mã nguồn | Nội dung | Task bị ảnh hưởng | Trạng thái |
| --- | --- | --- | --- |
| MB-01, MB-03 | BR-03 (e) áp theo bệnh nhân hay theo mục chờ; đề xuất `superseded` có loại bệnh nhân khỏi lần xét sau của cùng slot không | CT-02 | Đã chốt D-38, D-39 (2026-12-09) |
| MB-02 | Mục chờ chỉ định bác sĩ khi bác sĩ không còn slot | CT-02 | Đã chốt D-40 (2026-12-09) |
| IS-02, MR-02 | Khoảng hợp lệ của chu kỳ quét | CT-05 | Đã chốt D-41 (2026-12-09) |
| RSK-21 | US-06 có nằm trong phạm vi hiện thực không | CT-07, CT-09 | Đã chốt D-43 (2026-12-09) |
| MA-03 đến MA-08 | AC còn thiếu (khởi động lại, lỗi API-02, API-03, API-06, đổi giờ slot, chấp nhận cùng lúc gỡ) | CT-05, CT-07, CT-10 (và lỗi API-02 của CT-01, xem `development-context.md`) | Đã chốt D-44 (2026-12-09) |
| `design-context/README.md:137` | Bố cục thẻ đề xuất | CT-09 | Hoãn tới Human checkpoint T119 của `tasks.md` |
| IS-03 | ADR-008 cho tầng con `src/engine/` (việc tài liệu, không phải coding task) | CT-02 | **Cần xác nhận** thời điểm soạn |

---

Cập nhật 2026-12-09: các điểm trên được nhóm chốt bằng D-38 đến D-44 (`spec.md` Clarifications, phiên 2026-12-09)
trước `/speckit-tasks`; ghi chú "Cần xác nhận" ở bảng 1.2 là trạng thái tại ngày lập kế hoạch.

## 7. Human checkpoint

| Câu hỏi Human Review (workbook) | Kết luận | Quyết định và căn cứ |
| --- | --- | --- |
| Feature đã được phân rã thành các task hợp lý chưa? | Đạt | 10 task phủ đủ US-01 đến US-06, 53 AC và BR-01 đến BR-16 (bảng 1.2, 1.3); theo thứ tự đợt của hướng dẫn bước 13 và thành phần CMP-01 đến CMP-11. Đầu vào là gói đặc tả WB-2 (D3-02) |
| Mỗi task có phạm vi rõ ràng và có thể triển khai độc lập không? | Đạt, có ghi chú | Mỗi task có tập AC kiểm chứng riêng. CT-04 và CT-06 dùng chung `offers.routes.js`, `offerService.js`; CT-07 và CT-01 dùng chung `waitingList.routes.js`, `waitingListService.js`, nên làm tuần tự. Ranh giới của CT-01 chốt bằng D3-03 (`pendingOffer` là `null`), D3-04 (không API-03, không UI), D3-06 (không kích hoạt Engine) |
| Các dependency giữa các task đã chính xác chưa? | Đạt | Đối chiếu với khóa ngoại ENT-02 tới ENT-01 (`data-model.md:60`), luồng gọi Engine (`plan.md:187-219`) và nhu cầu dữ liệu của từng AC; hai phụ thuộc chéo đã ghi rõ: AC-6.3 cần CT-04, AC-4.6 cần CT-04 |
| Coding Task được chọn có phù hợp với thời lượng workshop không? | Đạt | CT-01 giới hạn trong một bảng, hai endpoint, không Engine, không UI (D3-03, D3-04, D3-06); kiểm thử theo D3-05 (unit test service với repository giả lập, test API với CSDL thật cho AC-1.1 đến AC-1.7 gồm thêm đồng thời AC-1.4; 14 test cũ giữ xanh, không thêm dependency) |
| Task có bám sát User Story và Acceptance Criteria không? | Đạt | Mỗi task liệt kê US và AC theo mã của `spec.md`. CT-01 phủ AC-1.1 đến AC-1.7, trừ phần gỡ của AC-1.7 chuyển sang CT-07 theo D3-04 |
| Có task nào vượt ngoài phạm vi feature không? | Không | Không có task cho US-07 đến US-12 (Won't); không thêm endpoint ngoài API-01 đến API-06; không thêm dependency (Nguyên tắc II); CT-10 chỉ là kiểm thử |
| Coding Task sẽ triển khai đã được thống nhất chưa? | Đạt | **D3-01** |

**Quyết định D3-01 (Human)**: Coding Task được chọn cho workshop là **CT-01 "Thêm và xem danh sách chờ"** (US-01;
API-01 `POST /api/waiting-list`, API-02 `GET /api/waiting-list`; migration ENT-01). Lý do: Must, gốc dependency của
mọi story, kiểm chứng độc lập, có đủ AC về kiểm tra đầu vào, phân quyền và đồng thời (AC-1.1 đến AC-1.7), vừa
thời lượng 35 phút; Offer Engine có độ phức tạp High và phụ thuộc CT-01. CT-02 đến CT-10 giữ làm backlog cho phần
hiện thực của dự án.
