# Requirement Traceability Review - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Bước 5.2: Requirement Traceability Review |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `SecurityReliabilityReview.md` (Bước 5.1) |
| Bước kế tiếp | Activity tiếp theo (AI-ready specification); `README.md` tóm tắt Activity 2 |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | Requirement Context: `requirement-context/UserStories.md`, `PrioritizedBacklog.md`, `BusinessRules.md`, `AcceptanceCriteria.md`, `RequirementReview.md` | US-01 đến US-12, MoSCoW, BR-01 đến BR-16, R-xx |
| 2 | `specs/001-waiting-list/spec.md` (sau bốn vòng clarify; D-35 đến D-37 ghi ở phiên 5) | 53 AC (AC-1.1 đến AC-6.3, gồm AC-4.9, AC-4.10, AC-4.11), FR-001 đến FR-032, SC-001 đến SC-008, OQ-01 đến OQ-09 |
| 3 | Design Context: `ImpactAnalysis.md`, `ArchitectureDecision.md`, `ComponentDesign.md`, `InteractionFlow.md`, `ApiEventCatalogue.md`, `DataModel.md`, `StateTransition.md`, `SecurityReliabilityReview.md` | Thành phần, API, sự kiện, dữ liệu, trạng thái, rủi ro |
| 4 | `specs/001-waiting-list/plan.md`, `research.md`, `contracts/`, `data-model.md`, `quickstart.md`, `checklists/offer-engine.md` | Đối chiếu với đầu ra Spec-Kit, mục CHK còn mở |
| 5 | Human D-01 đến D-34; hạn chế đã biết R-24 đến R-26 | Nguồn quyết định |

**Quy ước:** Ma trận và các danh sách ở mục 1 đến 7 là **AI đề xuất** (vai Software Architecture Reviewer); mục 8 là **Human checkpoint**. Status: **Có** = thiết kế có thành phần và cơ chế đáp ứng đủ; **Một phần** = có thành phần nhưng còn khoảng trống cần xử lý; **Chưa có** = thiết kế không đáp ứng (kể cả khi đúng phạm vi đã chốt). Mã thành phần theo `ComponentDesign.md`; mã API, INT, CFG, LOG theo `ApiEventCatalogue.md`; RSK theo `SecurityReliabilityReview.md`.

**Prompt đã dùng** (theo đề bài)

```text
Bạn là Software Architecture Reviewer. Dựa trên Requirement Context và Design Context, hãy đánh giá mức
độ đáp ứng của thiết kế đối với các yêu cầu ban đầu. Đối với mỗi Requirement hoặc User Story, hãy xác
định: component chịu trách nhiệm; requirement đã được đáp ứng hay chưa; Acceptance Criteria đã được hỗ
trợ hay chưa; Business Rules có bị bỏ sót không; có component nào không phục vụ requirement nào không.
Cuối cùng hãy liệt kê: Missing Requirements, Missing Acceptance Criteria, Missing Business Rules, Unused
Components, Open Questions, Improvement Suggestions.
```

---

## 1. Requirement Traceability Matrix (AI đề xuất)

### 1.1 User Stories

| Requirement | Component | Status | Notes |
| --- | --- | --- | --- |
| US-01 Nhân viên đưa bệnh nhân vào danh sách chờ (Must) | CMP-08, CMP-06, CMP-04, ENT-01 (`migrate.js`), CMP-10 | Có | API-01, API-02; AC-1.1 đến AC-1.7; giới hạn đồng thời bằng `one_active_entry_per_patient_specialty` (ID-04) |
| US-02 Bệnh nhân nhận đề xuất khi slot trống (Must) | `appointmentService`, `slotService` (điểm gọi INT-01, INT-02), CMP-01, CMP-05, CMP-03, CMP-07 (`listMyOffers`), CMP-09, CMP-11 | Có | AC-2.1 đến AC-2.17; lỗi Engine theo D-32; slot trống trước khi có mục chờ không được xét lại (R-24, chấp nhận) |
| US-03 Bệnh nhân chấp nhận đề xuất (Must) | CMP-07, CMP-09, CMP-11; Reuse `appointmentRepository.create`, `slotRepository.findForUpdate` | Có | API-05; AC-3.1 đến AC-3.12; giới hạn đã biết RSK-09 |
| US-04 Từ chối hoặc không phản hồi (Must) | CMP-07 (`declineOffer`), CMP-02, CMP-01, CMP-11 | Một phần | API-06, INT-03, INT-04, INT-06; AC-4.1 đến AC-4.11 có thiết kế. Khoảng trống: `OFFER_SWEEP_INTERVAL_SECONDS` cho phép tới 60 giây nên ngưỡng "tối đa 60 giây sau hạn" (AC-4.3, D-12) có thể bị vượt (xem BR-09) |
| US-05 Nhân viên theo dõi danh sách chờ (Should) | CMP-06, CMP-04, CMP-08, CMP-10 | Có | API-02 kèm `pendingOffer`; không có lịch sử (D-13) |
| US-06 Nhân viên gỡ mục chờ (Could) | CMP-06, CMP-08, CMP-10, CMP-01 (INT-05) | Có | API-03; D-29. Phụ thuộc phạm vi hiện thực: R-25 và D-28 dựa vào thao tác gỡ này (RSK-21) |
| US-07 đến US-12 (Won't) | - | Chưa có | Đúng phạm vi đã chốt (D-07, D-13, D-19, D-23); không phải khoảng trống thiết kế |

### 1.2 Business Rules

| Requirement | Component | Status | Notes |
| --- | --- | --- | --- |
| BR-01 Kích hoạt | Chủ: CMP-01; hỗ trợ / phòng thủ: INT-01 (`appointmentService`), INT-02 (`slotService`) | Có | Gọi sau `commit`, ngoài giao dịch (D-24); bỏ lỡ kích hoạt khi Engine lỗi được chấp nhận (D-32) |
| BR-02 Vào danh sách chờ | Chủ: CMP-06; hỗ trợ / phòng thủ: CMP-08, `one_active_entry_per_patient_specialty` | Có | Không có sửa mục chờ (D-30) |
| BR-03 Lọc ứng viên (a) đến (f) | Chủ: CMP-01; hỗ trợ / phòng thủ: CMP-05, CMP-04 | Có | Trùng giờ nửa mở (D-31); khóa dòng bệnh nhân (CC-02). Áp (e) theo bệnh nhân hay mục chờ: Cần xác nhận (CHK004) |
| BR-04 Thứ tự chọn | Chủ: CMP-01; hỗ trợ / phòng thủ: CMP-05 (truy vấn) | Có | Hạng `case` trong SQL; chỉ mục `waiting_list_entries_active_spec_idx` |
| BR-05 Tính duy nhất của `pending` | Chủ: CMP-01; hỗ trợ / phòng thủ: `one_pending_offer_per_slot`, `one_pending_offer_per_entry` | Có | AC-2.11, AC-2.14, AC-4.7 |
| BR-06 Hạn phản hồi | Chủ: CMP-01; hỗ trợ / phòng thủ: CMP-03 (CFG-01) | Có | Khoảng 1 đến 29, không khởi động nếu sai (D-33, AC-4.11) |
| BR-07 Chấp nhận | Chủ: CMP-07; hỗ trợ / phòng thủ: `one_active_appointment_per_slot`, CHECK `appointment_id` | Có | Giao dịch bốn thay đổi (CC-05); `type` bắt buộc (D-26); kiểm trùng giờ lại (D-27) |
| BR-08 Từ chối | Chủ: CMP-07; hỗ trợ / phòng thủ: CMP-01 | Có | Slot đã có chủ thì `superseded`, không xét người kế tiếp (D-34, FR-032) |
| BR-09 Hết hạn | Chủ: CMP-02; hỗ trợ / phòng thủ: CMP-01 | Một phần | Cơ chế có (INT-06, T-O3). Khoảng trống: CFG-02 cho phép chu kỳ 60 giây; trễ thực tế = chu kỳ + thời gian chạy lượt quét có thể vượt 60 giây của D-12 |
| BR-10 Ai giữ slot trước thắng | Chủ: CMP-07; hỗ trợ / phòng thủ: CMP-02, `one_active_appointment_per_slot` | Có | T-O4, T-O5, T-O7 (D-18, D-34); rủi ro Fairness đã chấp nhận (RSK-19) |
| BR-11 Thông báo trong ứng dụng | Chủ: CMP-07; hỗ trợ / phòng thủ: CMP-11, UI-01 | Có | Polling 30 giây; đề xuất `superseded` hiển thị thông báo theo nguyên nhân (D-35, AC-4.10, AC-6.3) |
| BR-12 Hết ứng viên | Chủ: CMP-01; hỗ trợ / phòng thủ: - | Có | AF-04 |
| BR-13 Không kích hoạt slot mới, seed | Chủ: CMP-01; hỗ trợ / phòng thủ: `slotService` (chỉ gọi khi `booked` -> `available`) | Có | FR-006; AC-2.9 (sau rà soát, `spec.md` ghi AC-2.9 trỏ BR-01) |
| BR-14 Quyền sở hữu, riêng tư | Chủ: CMP-07; hỗ trợ / phòng thủ: CMP-06, CMP-08, `requireRole`, `demoAuth` | Có | RSK-01 (giả mạo header) chấp nhận có kiểm soát |
| BR-15 Không đề xuất khi giữ `pending` trùng giờ | Chủ: CMP-01; hỗ trợ / phòng thủ: CMP-05 (CC-02) | Có | AC-2.7, AC-2.15 |
| BR-16 Lead time | Chủ: CMP-01; hỗ trợ / phòng thủ: CMP-03 (CFG-03) | Có | Tính trong SQL theo Asia/Ho_Chi_Minh; đổi giờ slot không kiểm lại lead time (R-26, chấp nhận) |

### 1.3 Acceptance Criteria

| Requirement | Component | Status | Notes |
| --- | --- | --- | --- |
| AC-1.1 đến AC-1.7 | CMP-08, CMP-06, CMP-04 | Có | AC-1.4 cần test đồng thời |
| AC-2.1 đến AC-2.3 (kích hoạt do hủy, mở lại) | INT-01, INT-02, CMP-01 | Có | MF, AF-01 |
| AC-2.4 đến AC-2.7, AC-2.14 đến AC-2.17 (lọc, thứ tự, trùng giờ) | CMP-01, CMP-05 | Có | Truy vấn ứng viên, CC-02 |
| AC-2.8 (lead time) | CMP-01, CFG-03 | Có | Test biên 30 phút |
| AC-2.9 (không kích hoạt) | `slotService`, CMP-01 | Có | AF-01 bước 4 |
| AC-2.10 (danh sách trống) | CMP-01 | Có | AF-04 |
| AC-2.11 (một đề xuất mỗi slot) | `one_pending_offer_per_slot`, CMP-01 | Có | EF-11; nếu slot bị đặt trực tiếp thì EF-13 |
| AC-2.12 (lỗi khi xét đề xuất) | Khối bắt lỗi sau `commit`, LOG-01 | Có | D-32; không có khôi phục tự động (chấp nhận) |
| AC-2.13 (riêng tư) | CMP-07, `requireRole` | Có | EF-10 |
| AC-3.1, AC-3.10, AC-3.11 (chấp nhận, hình thức khám) | CMP-07 | Có | MF bước 10 đến 16; EF-07 |
| AC-3.2 đến AC-3.4 (slot không còn khả dụng, đồng thời) | CMP-07, `bookAppointment` | Có | EF-01, EF-02 |
| AC-3.5 (chấp nhận lặp) | CMP-07 (CC-03) | Có | EF-03 |
| AC-3.6 (sau hạn) | CMP-07 | Có | EF-04; FR-018 |
| AC-3.7 đến AC-3.9 (chủ sở hữu, sai trạng thái, phân quyền) | CMP-07, CMP-09 | Có | EF-10, EF-12 |
| AC-3.12 (trùng giờ khi chấp nhận) | CMP-07 (CC-02) | Có | EF-06; khe hở đồng thời hẹp RSK-09 được chấp nhận |
| AC-4.1, AC-4.2 (từ chối) | CMP-07, CMP-01 | Có | AF-02 |
| AC-4.3 đến AC-4.5 (hết hạn, lead time khi chuyển tiếp) | CMP-02, CMP-01 | Một phần | AF-03; ngưỡng 60 giây phụ thuộc CFG-02 (BR-09) |
| AC-4.6, AC-4.7 (đồng thời với sweeper) | CMP-07, CMP-02 (CC-03) | Có | EF-05; ID-02 |
| AC-4.8 (sai trạng thái) | CMP-07 | Có | EF-12 |
| AC-4.9 (slot đã bị đặt trực tiếp: từ chối hoặc hết hạn) | CMP-07 `declineOffer`, CMP-02 (bước `superseded` trước `expired`) | Có | EF-13, T-O5, T-O7; `contracts/offers.md` API-06 có 409 `Khung giờ không còn khả dụng` |
| AC-4.10 (hiển thị đề xuất `superseded`) | CMP-11, API-04, CMP-07 | Có | Không có nút phản hồi; phản hồi vẫn gửi thì 409 `Đề xuất không còn hiệu lực` (N-O5) |
| AC-4.11 (cấu hình thời hạn phản hồi sai) | CMP-03, INT-08 | Có | D-33; ứng dụng không khởi động, không thay bằng mặc định |
| AC-5.1 đến AC-5.3 | CMP-06, CMP-04, CMP-10 | Có | API-02 |
| AC-6.1 đến AC-6.3 | CMP-06, CMP-01 (INT-05) | Có | EF-08 |

### 1.4 Functional, phi chức năng và quyết định thiết kế

| Requirement | Component | Status | Notes |
| --- | --- | --- | --- |
| FR-003 (kiểm tra đầu vào khi thêm mục chờ) | CMP-06, CMP-04, `doctorRepository` | Có | Vị trí truy vấn kiểm bệnh nhân tồn tại và hàm tìm bác sĩ theo mã: Cần xác nhận khi lập task |
| FR-024, SC-006 (16 endpoint, 14 test) | Toàn bộ; `tests/api.test.js` không sửa | Có | `ApiEventCatalogue.md` mục 5; 3 test chạm nhánh mở lại slot phải xanh |
| FR-025 (lỗi tiếng Việt, không lộ SQL) | `safeError.js`, CMP-08, CMP-09 | Có | RSK-02 |
| FR-032 (D-34: đề xuất có slot đã bị giữ thành `superseded`) | CMP-07 (chấp nhận, từ chối), CMP-02 (lượt quét), CMP-11 (hiển thị) | Có | T-O4, T-O5, T-O7; không xét người kế tiếp; mục chờ giữ `active` |
| SC-001, SC-002, SC-004, SC-005, SC-008 | CMP-01, UI-01, các chỉ mục duy nhất, CMP-07, API-02 | Có | Đo bằng test tích hợp (Nguyên tắc VIII) |
| SC-003 (hết hạn trong 60 giây) | CMP-02, CFG-02 | Một phần | Cùng khoảng trống với BR-09 |
| SC-007 (phản hồi bằng một thao tác, dưới 1 phút) | CMP-11 | Một phần | Chấp nhận cần chọn hình thức khám (D-26) rồi bấm; bố cục thẻ đề xuất chưa được thiết kế chi tiết |
| D-32 (ghi log lỗi Engine) | LOG-01 | Có | `spec.md` vòng clarify 4 đã ghi; AC-2.12, FR-024 viết lại theo D-32 |
| D-33 (TTL 1 đến 29, không khởi động nếu sai) | CMP-03, INT-08 | Có | `spec.md` vòng clarify 4 (FR-011, AC-4.11), `research.md` R-08 đã cập nhật |
| D-35 (thông báo `superseded` theo nguyên nhân) | CMP-07, CMP-11, cột `superseded_reason` | Có | `spec.md` FR-014, AC-4.10; `contracts/offers.md` |
| D-36 (danh sách chờ có tên và số điện thoại) | CMP-04, CMP-06, CMP-10; API-02 | Có | `contracts/waiting-list.md` trường `patientPhone` |
| D-37 (nhánh chặn giờ trong giao dịch có khóa) | `slotService.updateSlot` | Có | `plan.md` F-W2; 3 test cũ chạm nhánh sửa slot phải xanh |
| Edge Case "khởi động lại khi có đề xuất `pending`" | INT-07, CSDL là nguồn sự thật | Có | Chưa có mã AC (xem mục 3) |
| Q-28 KPI (tỉ lệ lấp slot) | Dữ liệu `appointment_offers` | Chưa có | Open; có dữ liệu để đo nhưng không có báo cáo (D-13 ngoài phạm vi) |

### 1.5 Thống kê

| Phân loại | Có | Một phần | Chưa có | Tổng |
| --- | ---: | ---: | ---: | ---: |
| User Stories (US-01 đến US-06, gộp US-07 đến US-12) | 5 | 1 | 1 | 7 |
| Business Rules | 15 | 1 | 0 | 16 |
| Dòng Acceptance Criteria (gộp theo tình huống) | 23 | 1 | 0 | 24 |
| FR, SC, quyết định thiết kế | 11 | 2 | 1 | 14 |
| **Tổng** | **54** | **5** | **2** | **61** |

Hai dòng "Chưa có" đều không phải lỗi thiết kế: US-07 đến US-12 là Won't, Q-28 là Open Question của Ban quản lý. Năm dòng "Một phần" quy về hai khoảng trống: chu kỳ quét có thể vượt ngưỡng 60 giây (US-04, BR-09, AC-4.3 đến AC-4.5, SC-003) và thiết kế giao diện cho SC-007.

## 2. Missing Requirements (AI đề xuất, Cần xác nhận)

| ID | Nội dung còn thiếu | Vì sao quan trọng | Ai trả lời |
| --- | --- | --- | --- |
| MR-01 | Yêu cầu quan sát cho Engine và sweeper ngoài ghi log (D-32): ai đọc log, có cần `GET /health` phản ánh sweeper | Sweeper ngừng âm thầm làm chuỗi đề xuất tắc (RSK-17) | Human (vận hành) |
| MR-02 | Giới hạn trên của `OFFER_SWEEP_INTERVAL_SECONDS`: cách xử lý giá trị sai đã theo D-33 (research R-08, AI đề xuất) nhưng khoảng 5 đến 60 còn cho phép chu kỳ 60 giây | Giữ ngưỡng 60 giây của D-12, SC-003 | Human (vận hành) |
| MR-03 | Lưu giữ dữ liệu đề xuất và mục chờ đã đóng (retention) | Bảng tăng dần, dữ liệu y tế nhạy cảm | Ban quản lý |
| MR-04 | Nhật ký thao tác của nhân viên (ai thêm, ai gỡ mục chờ); hệ thống không có audit (`01-pham-vi-va-boi-canh.md` §4) | Truy vết khi tranh chấp về thứ tự ưu tiên | Ban quản lý |
| MR-05 | Mục tiêu và cách báo cáo KPI: tỉ lệ lấp slot, tỉ lệ `expired`, `superseded` (Q-28) | Căn cứ xem lại D-18 (R-22), D-32, R-24, R-25 | Ban quản lý |
| MR-06 | Tải polling chấp nhận được (số bệnh nhân đăng nhập đồng thời, mỗi người một yêu cầu mỗi 30 giây) | Không có NFR hiệu năng (`07-phi-chuc-nang-va-cau-hinh.md` §6) | Human (kiến trúc) |

## 3. Missing Acceptance Criteria (AI đề xuất)

| ID | AC còn thiếu | Liên quan |
| --- | --- | --- |
| MA-01 | Ứng dụng không khởi động khi `OFFER_TTL_MINUTES` ngoài 1 đến 29 hoặc không phải số nguyên | Đã giải quyết: AC-4.11 (vòng clarify 4, D-33) |
| MA-02 | Nội dung log khi Engine lỗi sau `commit` (`slot_id`, lý do) | Đã giải quyết: AC-2.12 viết lại (vòng clarify 4, D-32) |
| MA-03 | Khởi động lại khi có đề xuất `pending`: không mất trạng thái, đề xuất quá hạn được `expired` ở lượt quét đầu | Edge Case của spec; INT-07 |
| MA-04 | Lỗi của API-02 (`status` sai -> 400), API-03 (404 `Không tìm thấy mục chờ`), API-06 (404, 409 `Đề xuất đã hết hạn`) | `contracts/README.md` ghi "-" ở cột tiêu chí |
| MA-05 | Nhân viên đổi giờ slot đang có đề xuất `pending`: đề xuất giữ nguyên, hiển thị giờ hiện hành, lead time không kiểm lại | Edge Case của spec; R-26 |
| MA-06 | Đề xuất `superseded` không loại bệnh nhân khỏi lần xét sau của cùng slot | CHK005; phụ thuộc MB-03 |
| MA-07 | Chấp nhận đồng thời với gỡ mục chờ (AC-3.1 cùng lúc AC-6.3): đúng một bên thành công, không bế tắc | InteractionFlow EF-14; RSK-12; IS-12 |
| MA-08 | Thông báo của đề xuất `superseded` vì mục chờ bị gỡ là "Đề xuất không còn hiệu lực" (D-35) | `spec.md` AC-4.10 đã bổ sung; AC-6.3 chỉ nêu thông báo khi chấp nhận |

Ghi chú đồng bộ: `spec.md` là nguồn mã chính thức (53 AC sau vòng clarify 4); trước khi chuyển sang Activity tiếp theo cần đối chiếu lại `requirement-context/AcceptanceCriteria.md` và `RequirementReview.md` với `spec.md` (AC-4.9, AC-4.10 của D-34; AC-4.11 của D-33; R-24 đến R-26), vì các file này được cập nhật song song trong lúc rà soát. MA-01, MA-02 đã có AC; MA-03 đến MA-08 còn mở.

## 4. Missing Business Rules (AI đề xuất, không tự tạo luật)

| ID | Điểm chưa có luật | Thiết kế hiện tại đang ngầm hiểu | Trạng thái |
| --- | --- | --- | --- |
| MB-01 | BR-03 (e) áp theo bệnh nhân hay theo mục chờ (mục chờ bị gỡ rồi thêm lại) (CHK004) | Theo bệnh nhân (`appointment_offers_slot_patient_idx`) | Cần xác nhận |
| MB-02 | Mục chờ chỉ định bác sĩ khi bác sĩ không còn slot: chờ vô thời hạn (CHK009) | Chờ vô thời hạn | Cần xác nhận |
| MB-03 | Đề xuất `superseded` có loại bệnh nhân khỏi lần xét sau của cùng slot không (CHK005) | Không loại (BR-03 e chỉ liệt kê `declined`, `expired`) | Cần xác nhận |

Không phát hiện Business Rule nào trong BR-01 đến BR-16 bị bỏ sót: mỗi BR có một thành phần chịu trách nhiệm (`ComponentDesign.md` mục 4).

## 5. Unused Components (AI đề xuất)

| ID | Thành phần | Nhận xét | Đề xuất |
| --- | --- | --- | --- |
| UC-01 | Tham số `status = fulfilled, removed` của API-02 | Không AC nào yêu cầu xem mục `fulfilled`, `removed`; chỉ dùng kiểm chứng ở `quickstart.md` K-3 | Human quyết giữ (hỗ trợ kiểm chứng AC-3.1, AC-5.2) hay bỏ (YAGNI) |
| UC-02 | Chỉ mục tùy chọn `appointments(patient_id)` | Chưa có yêu cầu hiệu năng đo được | Hoãn tới khi có số liệu (Human đã đồng ý ở `DataModel.md`) |
| UC-03 | Cột `closed_at` của hai bảng mới | Không AC đọc trực tiếp | Giữ: phục vụ CHECK vòng đời và đo KPI (MR-05) |
| UC-04 | `OFFER_SWEEP_INTERVAL_SECONDS` (CFG-02) | Suy ra từ D-12, không phải yêu cầu trực tiếp | Giữ, kèm giới hạn ở MR-02 |

Ngoài bốn mục trên, mọi thành phần New, Extend ở `ComponentDesign.md` đều phục vụ ít nhất một US, BR hoặc AC; không có endpoint dư.

## 6. Open Questions

| ID | Câu hỏi | Chặn bước nào |
| --- | --- | --- |
| Q-07 | Tiêu chí lâm sàng phân loại mức ưu tiên (RSK-20) | Không chặn MVP |
| Q-28 | Mục tiêu KPI và baseline (RSK-23, MR-05) | Không chặn MVP |
| OQ-05, OQ-07 | Đã đóng: D-33, D-32 (Bước 5.1), `spec.md` ghi ở vòng clarify 4 | Không còn chặn |
| MB-01 đến MB-03 | CHK004, CHK009, CHK005 | Trước `/speckit-tasks` |
| MR-01, MR-02 | Giám sát sweeper; khoảng chu kỳ quét | Trước `/speckit-tasks` |
| RSK-21 | US-06 (Could) có nằm trong phạm vi hiện thực không, khi D-28 và R-25 dựa vào thao tác gỡ | Trước `/speckit-tasks` |
| - | Vị trí truy vấn kiểm bệnh nhân tồn tại; hàm tìm bác sĩ theo mã | Khi lập task |

## 7. Improvement Suggestions (AI đề xuất)

| ID | Đề xuất | Lý do | Thời điểm |
| --- | --- | --- | --- |
| IS-01 | Cập nhật `spec.md` (OQ-05 theo D-33, OQ-07 và AC-2.12 theo D-32), `research.md` R-08, `plan.md`; thêm MA-01, MA-02 | Nguyên tắc VII: tài liệu trước, code sau | Đã làm ở vòng clarify 4 (AC-4.11, AC-2.12); D-35 đến D-37 ghi ở phiên 5 của `spec.md` |
| IS-02 | Giới hạn `OFFER_SWEEP_INTERVAL_SECONDS` trong 5 đến 30 và xử lý giá trị sai như D-33 | Giữ ngưỡng 60 giây (BR-09, SC-003) | Trước `/speckit-tasks` (cần Human duyệt) |
| IS-03 | Lưu `ArchitectureDecision.md` mục 10.1 thành `doc/adr/008-offer-engine-in-process.md` | R-22 yêu cầu đưa trade-off Fairness vào ADR | Khi hiện thực |
| IS-04 | Bổ sung truy vấn đo tỉ lệ `accepted`, `expired`, `superseded` vào `quickstart.md` | Căn cứ xem lại D-18, D-32, R-24, R-25 | Khi hiện thực |
| IS-05 | Transactional outbox cho kích hoạt (Should Have phiên bản sau) | D-32; điều kiện: tỉ lệ lỗi Engine thực tế hoặc yêu cầu độ tin cậy cao hơn | Phiên bản sau |
| IS-06 | **R-24**: kích hoạt xét đề xuất thêm khi nhân viên thêm mục chờ và khi một đề xuất kết thúc (đề xuất của mục chờ khác) | Slot trống không bị bỏ lỡ khi có người chờ phù hợp (RSK-25) | Phiên bản sau (hạn chế đã biết của MVP) |
| IS-07 | **R-25**: xem lại D-28, ví dụ báo cho nhân viên khi bệnh nhân có mục chờ `active` tự đặt lịch cùng chuyên khoa, để gỡ mục chờ kịp thời | Tránh lịch thừa cho cùng nhu cầu (RSK-26) | Phiên bản sau (MVP: nhân viên gỡ thủ công qua API-03) |
| IS-08 | **R-26**: khi nhân viên đổi giờ slot có đề xuất `pending`, kiểm lại lead time hoặc kết thúc đề xuất (cần Human quyết định vì là luật mới) | Tránh đề xuất cho slot sắp bắt đầu (RSK-27) | Phiên bản sau (hạn chế đã biết của MVP) |
| IS-09 | Test hồi quy cho luật hiện có bị tính năng chạm tới: hủy lịch của người khác (403), hủy hai lần (409), mở lại slot | HT-GAP-18, R-15 | Khi hiện thực |
| IS-10 | Giám sát sweeper qua log định kỳ hoặc `GET /health` | RSK-17, MR-01 | Khi Human trả lời MR-01 |
| IS-11 | Cách ly test: script hiện có `"test": "node --test tests/*.test.js"` (`package.json`) cho `node --test` chạy các file song song trên cùng một CSDL, nên `tests/waitlist.test.js` và `tests/api.test.js` có thể xóa dữ liệu của nhau hoặc bế tắc. Dùng `node --test --test-concurrency=1` hoặc mỗi file một CSDL riêng (`DATABASE_URL` riêng); không làm yếu test | research R-10; HT-GAP-14 | Trước khi viết test (Day 3) |
| IS-12 | Test đồng thời chấp nhận và gỡ mục chờ (AC-3.1 cùng lúc AC-6.3) và Engine cùng lúc gỡ mục chờ: đúng một kết quả, không bế tắc, giữ I-W6 | RSK-12; InteractionFlow EF-14, EF-15; MA-07 | Khi viết `tests/waitlist.test.js` |

---

## 8. Human checkpoint

| Câu hỏi checkpoint (đề bài) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Mọi Requirement đều có ít nhất một component hỗ trợ | Đạt | US-01 đến US-06, BR-01 đến BR-16, FR-032 đều có thành phần ở mục 1. US-07 đến US-12 không có thành phần, đúng phạm vi Won't (D-07, D-13, D-19, D-23). |
| Mọi Acceptance Criteria đều có thể truy vết tới thiết kế | Đạt | 53 AC của `spec.md` truy vết tới bước luồng (MF, AF, EF), chuyển trạng thái (T-Ox, T-Ex, N-Ox) hoặc ràng buộc dữ liệu. Human yêu cầu bổ sung AC-4.9, AC-4.10 sau D-34 và AC-4.11 sau D-33 vào ma trận; xác nhận các AC còn thiếu ở mục 3 sẽ được thêm vào `spec.md` trước `/speckit-tasks`. |
| Không có Business Rule quan trọng bị bỏ sót | Đạt, có điều kiện | Mỗi BR có đúng một chủ (cột Component ghi "Chủ"), khớp `ComponentDesign.md` mục 4. Ba điểm chưa có luật (MB-01 đến MB-03) giữ Cần xác nhận; Human không để thiết kế ngầm định thành luật. |
| Không có component hoặc API dư thừa | Đạt, có ghi chú | Không có endpoint dư. UC-01 (tham số lọc của API-02): Human giữ vì phục vụ kiểm chứng AC-5.2, sẽ xem lại khi lập task. UC-02 hoãn; UC-03, UC-04 giữ. |
| Các khoảng trống trong thiết kế đã được xác nhận hoặc lên kế hoạch xử lý | Đạt | Khoảng trống ngưỡng 60 giây: IS-02 chờ Human duyệt trước `/speckit-tasks`. SC-007: thiết kế giao diện chi tiết ở bước task. Hạn chế đã biết R-24, R-25, R-26: Human chấp nhận cho MVP, cải tiến ghi ở IS-06 đến IS-08. Tài liệu Spec-Kit lệch quyết định Activity 2 (D-32, D-33): đã xử lý ở vòng clarify 4 (IS-01); D-35 đến D-37 đã ghi vào `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`. Cách ly test (IS-11) và test đồng thời chấp nhận với gỡ mục chờ (IS-12) đưa vào kế hoạch kiểm thử. |
