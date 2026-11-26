# Design Context - Activity 2: AI-Driven Architecture and System Design

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Tổng hợp Bước 1 đến Bước 5 (Deliverables, không kèm slide) |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Chức năng | Dynamic Appointment Rescheduling & Waiting List Management (MedBook) |
| Đầu vào | Prioritized Requirement Package (`../requirement-context/`), Spec-Kit `specs/001-waiting-list/`, Current System Context `context/boi-canh-chung/`, `doc/adr/` |
| Đầu ra | Architecture Blueprint (Design Context) làm đầu vào cho AI-ready specification |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | 11 tài liệu trong thư mục này | Tóm tắt Deliverables |
| 2 | `../requirement-context/PrioritizedBacklog.md` | MoSCoW: Must US-01 đến US-04, Should US-05, Could US-06, Won't US-07 đến US-12 |
| 3 | Human D-01 đến D-37; hạn chế đã biết R-24 đến R-26; 19 phát hiện của rà soát độc lập Activity 2 | Quyết định được trích dẫn |

**Quy ước:** Mỗi tài liệu tách phần **AI đề xuất** khỏi **Human quyết định** và kết thúc bằng Human checkpoint. Quyết định kiến trúc của Activity 2 là **D-24**; quyết định rủi ro ở Bước 5.1 là **D-32**, **D-33**; **D-34** (từ rà soát Activity 1) được phản ánh ở luồng, trạng thái, rủi ro và truy vết.

---

## 1. Danh mục tài liệu

| File | Bước của đề bài | Nội dung chính |
| --- | --- | --- |
| `ImpactAnalysis.md` | Bước 1: Impact Analysis | Task-specific Context; bảng Impact Analysis 24 dòng (High 7, Medium 8, Low 9); luồng và điểm tích hợp; HT-GAP cần lưu ý |
| `ArchitectureAlternatives.md` | Bước 2: Architecture Exploration | Option A (đồng bộ trong service), B (Offer Engine in-process, sweeper), C (broker và worker); không chọn |
| `ArchitectureDecision.md` | Bước 3: Architecture Evaluation and Decision | Tiêu chí, cổng Đạt / Không đạt, phân tích, phản biện độc lập, Trade-off Matrix 10 tiêu chí, phân tích độ nhạy, Architecture Decision (D-24), điều kiện chuyển sang C, bản ghi ADR đề xuất |
| `ComponentDesign.md` | Bước 4: Structural View | Thành phần Reuse / Extend / New, phụ thuộc, sơ đồ kiến trúc, BR và thành phần chịu trách nhiệm |
| `InteractionFlow.md` | Bước 4: Interaction View | Main Flow 18 bước, 4 Alternative Flow, 15 Exception Flow, 2 sơ đồ tuần tự |
| `ApiEventCatalogue.md` | Bước 4: API & Event Catalogue | API-01 đến API-06, INT-01 đến INT-09, UI-01, UI-02, cấu hình, log; 16 endpoint hiện có không đổi |
| `DataModel.md` | Bước 4: Data & State View (phần 1) | Thực thể Reuse / Extend / New, ràng buộc consistency, concurrency, idempotency, bất biến, data ownership |
| `StateTransition.md` | Bước 4: Data & State View (phần 2) | Vòng đời đề xuất (T-O0 đến T-O7), mục chờ (T-E0 đến T-E2), yêu cầu bị từ chối, slot |
| `SecurityReliabilityReview.md` | Bước 5.1: Security and Reliability Review | 27 rủi ro theo 4 góc nhìn, ba tình huống bắt buộc, OQ-05, OQ-07, Top Risk Review, quyết định D-32, D-33 |
| `RequirementTraceability.md` | Bước 5.2: Requirement Traceability Review | Ma trận truy vết 61 dòng, Missing Requirements, AC, BR, Unused Components, Open Questions, Improvement Suggestions |
| `README.md` | Deliverables | Tài liệu này |

Thứ tự đọc cho AI Developer: `ArchitectureDecision.md` mục 8, 9 -> `ComponentDesign.md` -> `InteractionFlow.md` -> `ApiEventCatalogue.md` -> `DataModel.md` -> `StateTransition.md` -> `SecurityReliabilityReview.md` mục 5, 8 -> `RequirementTraceability.md` mục 6, 7.

## 2. Requirement Impact: chức năng mới ảnh hưởng hệ thống hiện tại thế nào

**Ba vùng bị ảnh hưởng nhiều nhất**

| Module | Vì sao | Thay đổi |
| --- | --- | --- |
| `appointmentService.cancelAppointment` (HT-CMP-14) | Điểm kích hoạt chính (BR-01); nằm trong luồng hủy đang chạy, hợp đồng HT-API-16 phải giữ nguyên | Extend nội bộ: một lời gọi Engine sau `commit`, lỗi chỉ ghi log (D-32) |
| `slotService.updateSlot` (HT-CMP-13) | Điểm kích hoạt thứ hai (mở lại slot); đang có khe hở kiểm tra rồi ghi không giao dịch (HT-GAP-10) | Extend nội bộ: nhánh mở lại chạy trong giao dịch có khóa dòng, gọi Engine khi slot thật sự `booked` -> `available`; HT-API-11 giữ nguyên |
| `src/db/migrate.js` (HT-CMP-03) | Hai thực thể mới và các ràng buộc sống còn | Extend: bảng `waiting_list_entries`, `appointment_offers`, ba chỉ mục duy nhất từng phần, CHECK |

**Thành phần tái sử dụng:** `slotRepository.findForUpdate`, `updateStatus`; `appointmentRepository.create`, `findDetailedById`; `db/pool.getClient`; `httpError`; `demoAuth`, `requireRole`; chỉ mục `one_active_appointment_per_slot`; luồng đặt trực tiếp HT-API-12 và vòng đời lịch hẹn HT-API-13 đến HT-API-15; HT-API-02, 05, 06 cho biểu mẫu; sự kiện `medbook:reload`; 14 test cũ không sửa. Không có thành phần nào bị Replace.

**Thành phần bổ sung:** Offer Engine, sweeper, cấu hình (`src/engine/`); `waitingListRepository`, `offerRepository`; `waitingListService`, `offerService`; `waitingList.routes`, `offers.routes`; `utils/safeError.js`; `tests/waitlist.test.js`; hai bảng; sáu endpoint (API-01 đến API-06). Tổng theo `ComponentDesign.md`: New 11, Extend 11 dòng (13 file), Reuse 9 dòng (11 file và một chỉ mục).

## 3. Architecture Decision

**Phương án:** Option B - Offer Engine in-process, cơ sở dữ liệu là nguồn sự thật, sweeper `setInterval` (Human **D-24**).

```mermaid
flowchart LR
    UI["Trình duyệt<br/>patient.js, staff.js (Extend)"] -->|"16 endpoint cũ + API-01 đến API-06"| RT["Routes"]
    RT --> SV["Services<br/>appointmentService, slotService (Extend)<br/>waitingListService, offerService (New)"]
    SV -.->|"sau commit, ngoài giao dịch"| EN["Offer Engine (New)<br/>chọn ứng viên, tạo đề xuất"]
    SW["Sweeper setInterval (New)<br/>superseded, expired"] --> EN
    SV --> RP["Repositories"]
    EN --> RP
    SW --> RP
    RP --> DB[("PostgreSQL 16<br/>nguồn sự thật")]
```

**Vì sao chọn:** B là phương án duy nhất qua cả bốn tiêu chí cổng: đáp ứng hết hạn theo thời gian (D-09, D-12, A không đáp ứng), giữ 16 endpoint và kết quả hủy, mở lại khi Engine lỗi (Nguyên tắc I, A không giữ được), không thêm dependency và chạy bằng một lệnh (Nguyên tắc II, C vi phạm), an toàn đồng thời bằng khóa dòng và chỉ mục duy nhất (Nguyên tắc V). Trade-off Matrix 10 tiêu chí: **B 4.25**, A 2.70, C 2.10; nhất quán với kết luận 8 tiêu chí của research R-01 (B 4.43). Phù hợp nguồn lực thực tế: một học viên, thời lượng ngắn, không hạ tầng mới, ngăn xếp cố định.

**Trade-off đã chấp nhận:** hết hạn trễ tối đa một chu kỳ quét, không SLA cứng (D-12); người đặt trực tiếp có thể thắng người đang chờ (Fairness, D-18); phản hồi của hủy và mở lại chậm thêm vài truy vấn; một lần kích hoạt có thể bị bỏ lỡ khi Engine lỗi (D-32); mọi bản sao đều quét nếu chạy nhiều bản sao. Điều kiện chuyển sang C: nhiều bản sao, kênh thông báo ngoài (D-07 đổi), SLA cứng (D-12 đổi), hệ thống khác tiêu thụ sự kiện, quá tải lượt quét, Nguyên tắc II được sửa; bước trung gian là transactional outbox (D-32).

## 4. Interaction Flow quan trọng nhất

"Khi một slot trở nên khả dụng, hệ thống chọn bệnh nhân phù hợp, gửi offer và xử lý phản hồi" (`InteractionFlow.md` mục 1):

1. Linh hủy lịch ở slot S (HT-API-16); `appointmentService` hủy và trả slot trong giao dịch như hiện tại, `commit`.
2. Sau `commit`, `appointmentService` gọi `offerEngine.handleSlotFreed(slotId, 'appointment_cancelled')`.
3. Engine khóa slot, kiểm `available`, lead time 30 phút (Asia/Ho_Chi_Minh), slot chưa có `pending`; vòng lặp ứng viên theo BR-03, BR-04: khóa dòng bệnh nhân, khóa mục chờ, kiểm lại; ứng viên không đạt thì xét người kế tiếp; chèn đề xuất `pending` hạn 15 phút.
4. Phản hồi hủy trả như cũ. An thấy đề xuất ở lần polling `GET /api/my-offers` kế tiếp (30 giây).
5. An chấp nhận với `type` (API-05): kiểm `type`, chủ sở hữu, `pending`, hạn; khóa slot, khóa bệnh nhân, đọc lại đề xuất `for update` (không còn `pending` thì 409 ngay); kiểm slot, trùng giờ (D-27); trong một giao dịch, mọi câu lệnh có điều kiện kiểm số dòng: đề xuất `accepted`, lịch `booked`, slot `booked`, mục chờ `fulfilled`.
6. Nhân viên xác nhận lịch như luồng hiện có (HT-API-15).

Nhánh quan trọng: từ chối hoặc hết hạn thì xét người kế tiếp (AF-02, AF-03); slot đã bị đặt trực tiếp thì đề xuất `superseded` khi chấp nhận, từ chối hoặc ở lượt quét kế tiếp, không xét người kế tiếp (EF-01, EF-13, D-34); chấp nhận đồng thời với đặt trực tiếp chỉ một bên thắng (EF-02).

## 5. AI Review Findings

| Phát hiện của AI | Human có đồng ý không | Điều chỉnh |
| --- | --- | --- |
| Phản biện Bước 3: lỗi chọn ứng viên trong giao dịch hủy cô lập được bằng `SAVEPOINT`, nên "A đổi kết quả HT-API-16" không phải lý do loại A; ba phương án do AI sinh trong `/speckit-plan` kèm khuyến nghị B | Đồng ý | Viết lại lý do loại A (hết hạn cần cơ chế định kỳ riêng, khóa lâu hơn trong F-2, Nguyên tắc III); Human giữ quyết định tới Bước 3 (D-24); ghi `src/engine/` là tầng con được chấp thuận, ADR-008 và đoạn làm rõ Nguyên tắc III là việc cho Day 3 |
| Rà soát độc lập: chấp nhận lặp đồng thời có thể đổi nhầm đề xuất `accepted` sang `superseded`; chấp nhận và gỡ mục chờ có thể bế tắc; I-W6 có thể vỡ khi Engine và gỡ mục chờ chạy cùng lúc | Đồng ý | Thứ tự khóa toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ; đọc lại đề xuất `for update` và kiểm số dòng; Engine khóa mục chờ và có vòng lặp ứng viên; RSK-12 nâng lên Medium |
| Rà soát độc lập: thông báo `superseded` chưa phân biệt nguyên nhân; danh sách chờ chưa có số điện thoại; nhánh chặn giờ chưa có giao dịch | Đồng ý | **D-35** (cột `superseded_reason`), **D-36** (`patientPhone`), **D-37** (nhánh chặn giờ trong giao dịch có khóa) |
| OQ-07: Engine lỗi sau `commit` bỏ lỡ kích hoạt; "quét bù" đơn giản sẽ vi phạm BR-13 | Đồng ý phân tích, chấp nhận rủi ro | **D-32**: ghi log `slot_id`, lý do; giữ kết quả thao tác cũ; xử lý thủ công; outbox là Should Have phiên bản sau |
| OQ-05: TTL từ 30 phút trở lên làm hạn vượt giờ khám; AI đề xuất dùng mặc định khi sai | Đồng ý rủi ro, **không** đồng ý cách xử lý | **D-33**: chỉ nhận 1 đến 29, sai thì không khởi động (không thay âm thầm) |
| Ba tình huống bắt buộc: chấp nhận đồng thời, notification thất bại, chấp nhận sau hạn đều được bảo vệ bằng chỉ mục duy nhất, khóa dòng, câu lệnh có điều kiện; notification là polling nên đề xuất và đồng hồ không mất | Đồng ý | Bắt buộc test đồng thời AC-2.11, AC-3.4, AC-3.5, AC-4.6, AC-4.7 |
| Đề xuất của slot đã bị đặt trực tiếp có thể bị ghi `declined` hoặc `expired` và gọi Engine thừa | Đồng ý | **D-34** (FR-032, AC-4.9, AC-4.10): từ chối khóa slot trước; sweeper đổi `superseded` trước bước `expired`; hiển thị "Khung giờ không còn khả dụng" |
| Khe hở mở lại slot (HT-GAP-10) | Đồng ý | Nhánh mở lại và nhánh chặn giờ (D-37) chạy trong giao dịch có khóa, không đổi hợp đồng HT-API-11; RSK-10 ở mức High như R-14 |
| Chu kỳ quét được phép tới 60 giây có thể làm trễ vượt 60 giây của D-12 | Đồng ý, chưa chốt giá trị | IS-02: giới hạn 5 đến 30 giây, chờ Human duyệt trước `/speckit-tasks` |
| Hạn chế của MVP: slot trống không được xét lại khi có mục chờ mới (R-24); bệnh nhân tự đặt vẫn nhận đề xuất (R-25); đổi giờ slot không kiểm lại lead time (R-26) | Chấp nhận là hạn chế đã biết | Cải tiến IS-06 đến IS-08 cho phiên bản sau |
| Bệnh nhân tự đặt trực tiếp lịch trùng giờ đúng lúc chấp nhận có thể lọt kiểm tra D-27 | Chấp nhận là giới hạn đã biết | Không sửa luồng đặt cũ (Nguyên tắc I) |

Tổng số rủi ro: 27 (High 4, Medium 14, Low 9). Truy vết: 61 dòng, Có 54, Một phần 5, Chưa có 2 (US-07 đến US-12 Won't, Q-28 Open).

## 6. Nếu giao tài liệu này cho AI Developer, AI đã có đủ ngữ cảnh để phát triển chưa?

**Kết luận: đủ để lập task và hiện thực luồng chính (US-01 đến US-04), với điều kiện bổ sung các mục ở bảng "Cần bổ sung" trước `/speckit-tasks`.**

**Ngữ cảnh đã cung cấp**

| Loại ngữ cảnh | Ở đâu |
| --- | --- |
| Yêu cầu có mã ổn định: 6 US, 53 AC, 32 FR, 16 BR, 8 SC; quyết định D-01 đến D-37 | `spec.md`, `../requirement-context/` |
| Quyết định kiến trúc và 6 ràng buộc bắt buộc (sau `commit`, ngoài giao dịch, không state trong bộ nhớ, chỉ gọi repository, entity độc lập, chỉ thêm endpoint) | `ArchitectureDecision.md` mục 8, 9 |
| Danh sách file cần tạo hoặc sửa, trách nhiệm, phụ thuộc được phép và bị cấm | `ComponentDesign.md`; `plan.md` |
| Thứ tự bước, thứ tự khóa, thứ tự kiểm tra khi chấp nhận và từ chối, thứ tự bước của lượt quét | `InteractionFlow.md`, `DataModel.md` mục 2 |
| Hợp đồng 6 endpoint mới, mã lỗi và thông báo tiếng Việt; 16 endpoint cũ không đổi | `ApiEventCatalogue.md`, `contracts/` |
| Bảng, cột, chỉ mục duy nhất, CHECK, bất biến và truy vấn kiểm tra lệch | `DataModel.md`, `data-model.md`, `quickstart.md` |
| Vòng đời trạng thái và các yêu cầu bị từ chối | `StateTransition.md` |
| Rủi ro, mitigation, quyết định chấp nhận | `SecurityReliabilityReview.md` |
| Ràng buộc bất biến (16 endpoint, 14 test, không dependency, phân lớp, SQL tham số hóa, khóa dòng) | `.specify/memory/constitution.md` |
| Kịch bản kiểm chứng và lệnh hồi quy | `quickstart.md` |

**Cần bổ sung trước khi giao cho AI Developer**

| # | Thông tin cần bổ sung | Vì sao | Nguồn theo dõi |
| ---: | --- | --- | --- |
| 1 | Đã xử lý: `spec.md` vòng clarify 4 ghi D-32, D-33 (AC-2.12, AC-4.11); phiên 5 ghi D-35 đến D-37; `plan.md`, `research.md`, `data-model.md`, `contracts/` đã đồng bộ. Còn lại: soạn ADR-008 và đoạn làm rõ Nguyên tắc III cho tầng con `src/engine/` | AI Developer cần thấy tầng con là quyết định đã duyệt, không phải vi phạm (Nguyên tắc VII) | IS-01, IS-03; `ArchitectureDecision.md` mục 9 |
| 2 | Giá trị và cách kiểm `OFFER_SWEEP_INTERVAL_SECONDS` | Ngưỡng 60 giây của D-12 | IS-02, MR-02 |
| 3 | Quyết định cho MB-01 đến MB-03 (CHK004, CHK005, CHK009) | Thiết kế đang ngầm hiểu; không được biến thành luật | `RequirementTraceability.md` mục 4 |
| 4 | Phạm vi hiện thực của US-06 (Could) | D-28 và R-25 dựa vào thao tác gỡ mục chờ | RSK-21 |
| 5 | Vị trí truy vấn kiểm bệnh nhân tồn tại, hàm tìm bác sĩ theo mã; tên hàm của `waitingListService` | Chi tiết chưa có trong `plan.md` | `ComponentDesign.md` mục 5 |
| 6 | Bố cục giao diện thẻ đề xuất (chọn hình thức khám, trạng thái `superseded`, đếm ngược) | SC-007; AC-4.10 | `RequirementTraceability.md` mục 1.4 |
| 7 | AC cho khởi động lại, lỗi của API-02, API-03, API-06, đổi giờ slot đang có đề xuất | Nguyên tắc VIII: test phải trỏ về AC | MA-03 đến MA-05 |
| 8 | Cách chạy test mới cùng `tests/api.test.js` mà không bế tắc, không xóa CSDL phát triển: script hiện có là `node --test tests/*.test.js`, cần `--test-concurrency=1` hoặc mỗi file một CSDL riêng | research R-10; HT-GAP-14 | IS-11 (và IS-12 cho test đồng thời chấp nhận với gỡ mục chờ) |
| 9 | Đồng bộ `../requirement-context/` với `spec.md` (AC-4.9, AC-4.10, R-24 đến R-26) | Hai nguồn yêu cầu phải khớp | `RequirementTraceability.md` mục 3 |

## 7. Output cho Activity tiếp theo

| Output đề bài | File |
| --- | --- |
| Design Context | Thư mục `design-context/` (tài liệu này là chỉ mục) |
| Architecture Decision | `ArchitectureDecision.md` |
| Component Design | `ComponentDesign.md` |
| Interaction Flow | `InteractionFlow.md` |
| API & Event Catalogue | `ApiEventCatalogue.md` |
| Data Model | `DataModel.md` |
| State Transition | `StateTransition.md` |
| Security & Reliability Review | `SecurityReliabilityReview.md` |
| Requirement Traceability Review | `RequirementTraceability.md` |

---

## 8. Human checkpoint - Deliverables của Activity 2

| Nội dung trình bày (đề bài) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Requirement Impact: 2-3 module bị ảnh hưởng nhiều nhất, thành phần tái sử dụng, thành phần bổ sung | Đạt | Xác nhận ba module ở mục 2; không có Replace; không Reuse chức năng không tồn tại (đổi lịch, thông báo, Admin; HT-GAP-21). |
| Architecture Decision: kiến trúc, vì sao chọn, trade-off đã chấp nhận | Đạt | D-24 (Option B) cùng 6 ràng buộc; trade-off và điều kiện chuyển sang C ghi ở mục 3. |
| Interaction Flow quan trọng nhất | Đạt | Luồng hủy -> đề xuất -> chấp nhận ở mục 4; các nhánh D-26, D-27, D-29, D-34 có trong `InteractionFlow.md`. |
| AI Review Findings: rủi ro AI phát hiện, Human có đồng ý không, điều chỉnh | Đạt | Mục 5: Human đồng ý phần lớn phát hiện; khác AI ở cách xử lý cấu hình sai (D-33) và chọn ghi log thay vì quét bù (D-32); chấp nhận ba hạn chế đã biết R-24 đến R-26. |
| AI Developer đã đủ ngữ cảnh chưa, cần bổ sung gì | Đủ có điều kiện | Chín mục ở bảng "Cần bổ sung" (mục 6) phải xử lý hoặc có quyết định trước `/speckit-tasks`; quan trọng nhất là chốt chu kỳ quét (IS-02), cách ly test (IS-11) và soạn ADR-008 cho tầng con `src/engine/`. |
