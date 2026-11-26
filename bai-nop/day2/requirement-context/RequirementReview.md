# Requirement Review và Gap Analysis - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 1 - Bước 5: Requirement review và Gap Analysis |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `AcceptanceCriteria.md` (Bước 4: 39 AC cho US-02, US-03, US-04) |
| Bước kế tiếp | `PrioritizedBacklog.md` (Bước 6) |

**Input used (Requirement Package)**

| # | Thành phần | Nguồn |
| ---: | --- | --- |
| 1 | Business Problem Canvas | `BusinessProblem.md` |
| 2 | Requirement Clarification Log, Business Rules | `BusinessRules.md` (Q-01 đến Q-37; BR-01 đến BR-16) |
| 3 | User Story Backlog | `UserStories.md` (US-01 đến US-12) |
| 4 | Acceptance Criteria | `AcceptanceCriteria.md`; `specs/001-waiting-list/spec.md` (FR-001 đến FR-032, câu hỏi mở OQ-01 đến OQ-09) |
| 5 | Mô tả hệ thống MedBook hiện tại | `context/boi-canh-chung/README.md`, `01`, `02`, `07`, `08`, `09`, `10` |
| 6 | Danh sách API / Service hiện có | `context/boi-canh-chung/05-api.md` (HT-API-01 đến HT-API-16) |

**Quy ước:** Bảng ở mục 1 là **AI đề xuất** (AI chỉ nêu vấn đề, tác động và đề xuất, không tự sửa Business Rule hay Requirement). Mục 2 là **Human quyết định**. Mức độ ảnh hưởng: High = sai luồng chính, mất dữ liệu, phá hợp đồng hiện có hoặc rủi ro an toàn; Medium = sai một tình huống hoặc thiếu yêu cầu phi chức năng quan trọng; Low = ảnh hưởng cục bộ, có cách xử lý tạm.

**Prompt đã dùng**

```text
Bạn là Senior Business Analyst và Software Architect. Hãy review toàn bộ Requirement Package
(BusinessProblem.md, BusinessRules.md, UserStories.md, AcceptanceCriteria.md,
specs/001-waiting-list/spec.md) đối chiếu với mô tả hệ thống MedBook hiện tại và danh sách API
(context/boi-canh-chung/01, 02, 05, 07, 08, 09, 10). Kiểm tra: yêu cầu còn thiếu; nội dung mơ hồ;
yêu cầu mâu thuẫn (kể cả mâu thuẫn giữa đề bài WB-2 và code); User Stories trùng lặp hoặc chồng
chéo; Assumptions và Open Questions chưa xác nhận; Edge Cases chưa xử lý; yêu cầu chưa phù hợp với
hệ thống hoặc API hiện có; thiếu yêu cầu phi chức năng (Performance, Security, Privacy,
Reliability); rủi ro Privacy, Security, Fairness; nội dung cần stakeholder quyết định. Không tự sửa
Business Rules hoặc Requirement. Chỉ nêu vấn đề, phân tích tác động và đề xuất câu hỏi hoặc nội
dung cần xác nhận. Output: bảng ID | Loại vấn đề | Mô tả | Mức độ ảnh hưởng | Đề xuất xử lý | Human
cần quyết định.
```

---

## 1. Requirement Review Report (AI đề xuất)

| ID | Loại vấn đề | Mô tả | Mức độ ảnh hưởng | Đề xuất xử lý | Human cần quyết định |
| --- | --- | --- | --- | --- | --- |
| R-01 | Conflict (đề bài với hệ thống thật) | Human đã phát hiện ở Bước 1; review xác nhận lại. Phần "Hiện trạng hệ thống" của WB-2 có 6 trên 20 điểm không đúng với code: Đổi lịch, Thông báo lịch khám, quản lý bệnh nhân, luật trùng giờ, "lịch đã xác nhận phải thông báo cho bác sĩ", "nhân viên có thể đổi lịch"; 3 điểm chỉ đúng một phần: actor Admin (chỉ có Patient và Staff), quản lý bác sĩ (chỉ đọc), chỉ số dashboard (HT-GAP-21, `08-khoang-trong.md` §2). Nếu tin đề bài, thiết kế sẽ tái sử dụng những thứ không tồn tại | High | Lấy Current System Context (suy ngược từ code) làm nguồn sự thật; mọi chức năng không có phải ghi là xây mới hoặc Out of Scope | Có |
| R-02 | Conflict (luật hiện có) | Luật "một bệnh nhân không được đặt hai lịch trùng giờ" của đề bài không có trong code; đã đặt được hai lịch cùng giờ ở hai bác sĩ (HT-GAP-03). BR-03 (d) chặn trùng giờ khi chọn ứng viên trong khi luồng đặt trực tiếp vẫn cho phép, hai luồng xử lý trùng giờ khác nhau | High | Xác định BR-03 (d) là luật mới chỉ áp dụng cho luồng đề xuất; không thêm kiểm tra vào `POST /api/appointments` (Nguyên tắc I); ghi rõ sự khác biệt trong Assumptions | Có |
| R-03 | Missing (khoảng trống AI phát hiện ở Bước 2) | AI đã phát hiện khi lập Clarification Log ở Bước 2 (Q-18) và Human đã quyết định D-25 trước review; review chỉ kiểm tra lại. Vấn đề gốc: D-15 chỉ chặn đề xuất trùng giờ, D-16 chỉ giới hạn mỗi slot một đề xuất, D-17 không nói các đề xuất còn lại của cùng mục chờ, nên một nhu cầu khám có thể sinh hai lịch hẹn (OQ-02) | High | Kiểm tra BR-05, AC-2.14, AC-2.15 và vế cuối AC-3.1 đã phản ánh đúng D-25 | Có |
| R-04 | Ambiguous | Máy chủ và CSDL chạy UTC, ngày giờ slot không kèm múi giờ (HT-GAP-23). Hạn phản hồi 15 phút, lead time 30 phút và so trùng giờ đều so `date + start_time` với thời điểm hiện tại, có thể lệch 7 giờ | High | Chốt một múi giờ chuẩn cho mọi phép tính thời gian và cách hiểu giờ slot do nhân viên nhập (Q-16) | Có |
| R-05 | Ambiguous | "Trùng giờ" chưa định nghĩa chính xác: hai slot nối tiếp 08:00-08:30 và 08:30-09:00 có trùng không (OQ-09). Dữ liệu slot có thể đã chồng giờ vì tạo slot không kiểm tra giá trị (HT-GAP-05) | Medium | Human chọn định nghĩa; AI đề xuất mặc định so theo khoảng nửa mở (hai slot nối tiếp không trùng), chưa phải luật | Có |
| R-06 | Missing | Lịch hẹn bắt buộc có hình thức khám `in_person` hoặc `online` (HT-ENT-06) nhưng chưa có quyết định cho lịch hẹn tạo khi chấp nhận đề xuất (OQ-01); hệ thống hiện đổi âm thầm giá trị lạ thành `in_person` (HT-GAP-09) | Medium | Hỏi Human; AI đề xuất mặc định: bệnh nhân chọn khi chấp nhận, không chọn thì trực tiếp, giá trị lạ bị từ chối | Có |
| R-07 | Conflict (story chồng chéo) | AC-1.1 của US-01 yêu cầu mục chờ "xuất hiện trong danh sách chờ nhân viên xem được", trong khi chức năng xem danh sách chờ thuộc US-05 (mức P3 trong spec). Nếu US-05 bị cắt, US-01 không kiểm chứng được | Low | Xác định ranh giới: phần xem cơ bản thuộc US-01, US-05 bổ sung thông tin đề xuất | Có |
| R-08 | Conflict (story chồng chéo) | US-04 gộp hai sự kiện khác nguồn: bệnh nhân từ chối (hành động của actor) và hết hạn (sự kiện hệ thống). Có thể vi phạm "mỗi story một mục tiêu" | Low | Tách thành hai story, hoặc giữ một story nếu cùng mục tiêu nghiệp vụ, cùng bộ luật và cùng cách kiểm chứng, rồi tách AC theo tình huống | Có |
| R-09 | Assumption (Open Question) | Q-07 Open: chưa có tiêu chí lâm sàng phân loại urgent / high / normal. Thứ tự chọn BR-04 phụ thuộc mức ưu tiên do nhân viên chọn chủ quan, có thể không nhất quán giữa các nhân viên | Medium | Hội đồng chuyên môn ban hành tiêu chí; trong MVP hệ thống chỉ ghi nhận mức do nhân viên chọn, không suy luận | Có |
| R-10 | Assumption (Open Question) | Q-28 Open: chưa có mục tiêu số và baseline cho tỷ lệ lấp slot, thời gian điều phối; hệ thống không có nhật ký thao tác (`01` §4). Business Goal "giảm thời gian điều phối, tăng tỷ lệ sử dụng" chưa đo được | Medium | Ban quản lý bệnh viện cung cấp mục tiêu; đề xuất lưu thời điểm tạo, hạn và trạng thái của đề xuất để đo sau triển khai | Có |
| R-11 | Missing (Edge case) | Bệnh nhân nhận đề xuất rồi tự đặt trực tiếp một lịch trùng giờ trước khi chấp nhận; khi chấp nhận, bệnh nhân có hai lịch trùng giờ. Chưa có quyết định kiểm tra lại lúc chấp nhận (OQ-03) | Medium | Hỏi Human; AI đề xuất mặc định: từ chối chấp nhận với thông báo trùng giờ | Có |
| R-12 | Missing (Edge case) | Nếu thời hạn phản hồi được cấu hình lớn hơn lead time 30 phút, hạn phản hồi có thể vượt giờ bắt đầu khám (OQ-05, Q-36) | Low | Hỏi Human về khoảng giá trị hợp lệ; giá trị mặc định 15 phút không bị ảnh hưởng | Có |
| R-13 | Missing (Edge case) | Vòng đời mục chờ chưa đủ: gỡ một mục chờ đang có đề xuất pending (OQ-06); mục chờ có tự `fulfilled` khi bệnh nhân tự đặt lịch cùng chuyên khoa (OQ-04); sửa mức ưu tiên sau khi thêm (OQ-08) | Low | Hỏi Human; không chặn luồng chính vì liên quan US-06 và thao tác ngoài luồng chính | Có |
| R-14 | Conflict (phù hợp hệ thống hiện có) | Sửa slot (`PUT /api/slots/:id`, HT-API-11) kiểm tra lịch hoạt động rồi ghi ở hai lệnh riêng, không có giao dịch (HT-GAP-10). Tính năng mới kích hoạt khi mở lại slot và tranh chấp slot với luồng đặt trực tiếp (BR-10), làm tăng khả năng gặp khe hở này | High | Mọi đường mới đổi trạng thái slot phải an toàn khi đồng thời (Nguyên tắc V); đánh giá việc bọc giao dịch cho luồng sửa slot hiện có mà không đổi hợp đồng | Có |
| R-15 | Conflict (phù hợp hệ thống hiện có) | Điểm kích hoạt nằm trong hai luồng đang chạy (hủy lịch HT-API-16, mở lại slot HT-API-11). Lỗi khi xét đề xuất có thể làm đổi kết quả của thao tác hủy; 14 test hiện có chỉ bảo vệ một phần luật (HT-GAP-18), ví dụ chưa có test hủy lịch của người khác | High | Xét đề xuất sau khi thao tác hủy hoặc mở lại đã hoàn tất, không đổi kết quả của chúng (FR-024); bổ sung test cho các luật hiện có mà tính năng chạm tới | Không |
| R-16 | Missing NFR (Performance) | Không có thông báo đẩy; bệnh nhân chỉ thấy đề xuất khi mở hoặc làm mới danh sách (D-07). Với hạn 15 phút, người không mở ứng dụng sẽ để hết hạn, slot bị chuyển chậm hoặc bỏ trống; không có SLA cứng (D-12) | Medium | Xác nhận chấp nhận độ trễ này; chu kỳ làm mới của giao diện quyết định ở thiết kế; theo dõi tỷ lệ đề xuất hết hạn | Có |
| R-17 | Missing NFR (Performance) | Không có chỉ mục cho `appointments.patient_id`, `slots.doctor_id`, `slots.date` (HT-GAP-15); truy vấn chọn ứng viên phải nối mục chờ với lịch hẹn để kiểm trùng giờ | Low | Thiết kế chỉ mục cho bảng mới và truy vấn chọn ứng viên ở Data Model (Activity 2); chỉ thêm, không đổi chỉ mục hiện có | Không |
| R-18 | Missing NFR (Reliability) | Nếu việc xét đề xuất gặp lỗi sau khi hủy hoặc mở lại đã hoàn tất, slot trống không được đề xuất cho tới lần kích hoạt sau; chưa có cơ chế khôi phục (OQ-07, Q-37, AC-2.12) | Medium | Hỏi Human (vận hành); AI đề xuất mặc định: chấp nhận rủi ro ở phiên bản này, ghi log lỗi, xem xét quét bù ở phiên bản sau | Có |
| R-19 | Missing NFR (Reliability) | Hết hạn phụ thuộc tác vụ quét định kỳ, trong khi hệ thống chưa có tác vụ nền (`01` §4). Cần bảo đảm: đề xuất không mất khi khởi động lại, hai lượt quét chồng không xử lý trùng, hết hạn trong tối đa 60 giây | Medium | Yêu cầu đã có ở AC-4.7, FR-017 và edge case khởi động lại của `spec.md`; cách hiện thực chuyển sang Activity 2 | Không |
| R-20 | Risk (Security) | Xác thực demo giả mạo được bằng header `X-Demo-User-Id` (HT-GAP-12, "Cao nếu lên thật"). Một bệnh nhân có thể giả danh để xem hoặc chấp nhận đề xuất của người khác, lấy slot của bệnh nhân ưu tiên cao | High | Kiểm quyền sở hữu đề xuất ở tầng service, không dựa vào vai trò hay mã người dùng do client gửi trong body (BR-14, FR-021); xác thực thật nằm ngoài phạm vi, cần ghi nhận rủi ro | Có |
| R-21 | Risk (Privacy) | Dữ liệu y tế nhạy cảm: bệnh nhân không được thấy danh sách chờ, vị trí hàng chờ hay thông tin người khác (D-22). Lỗi 500 hiện trả nguyên văn thông báo PostgreSQL (HT-GAP-06); endpoint mới kế thừa cách xử lý này nếu không tự bọc | Medium | Áp dụng FR-025 (thông báo lỗi tiếng Việt, không lộ SQL, tên bảng) cho mọi endpoint mới; AC-2.13, AC-3.7 kiểm chứng | Không |
| R-22 | Risk (Fairness) | D-18: trong lúc đề xuất pending, slot vẫn `available`. Người đặt trực tiếp có thể lấy slot trước khi bệnh nhân đang chờ (kể cả mức urgent) phản hồi; đề xuất chuyển `superseded`. Người chờ lâu và ưu tiên cao có thể thua người không trong danh sách chờ | High | Phương án khác: giữ slot cho người được đề xuất (cần trạng thái slot mới, phá hợp đồng 16 endpoint). Nếu giữ D-18, ghi rõ là rủi ro đã chấp nhận và điều kiện xem lại | Có |
| R-23 | Assumption (rủi ro hiện trạng) | Seed ghi đè lịch mẫu và đặt lại slot mẫu mỗi lần khởi động (HT-GAP-01, HT-GAP-02); có thể xung đột với lịch hẹn tạo từ đề xuất trên slot mẫu, làm demo không lặp lại được | Low | Không thêm dữ liệu mẫu cho danh sách chờ; dữ liệu mẫu không ghi đè dữ liệu người dùng; ghi nhận là rủi ro hiện trạng ngoài phạm vi sửa | Không |
| R-24 | Missing (Edge case) | Slot đã `available` trước khi có mục chờ phù hợp, hoặc slot bị bỏ qua vì ứng viên đứng đầu đang giữ đề xuất khác (D-25), không được tự động đề xuất lại cho tới sự kiện kích hoạt kế tiếp (D-05, D-11). Liên quan phần chưa hỏi của Q-17 | Medium | Thêm sự kiện kích hoạt khi nhân viên thêm mục chờ và khi một đề xuất kết thúc, hoặc ghi nhận là hạn chế đã biết | Có |
| R-25 | Missing (Edge case) | Theo D-28, bệnh nhân đã tự đặt lịch trực tiếp vẫn giữ mục chờ `active` nên có thể nhận thêm một lịch hẹn không trùng giờ cho cùng nhu cầu | Medium | Tự đóng mục chờ khi bệnh nhân đặt lịch cùng chuyên khoa, hoặc ghi nhận là hạn chế đã biết và để nhân viên gỡ thủ công | Có |
| R-26 | Missing (Edge case) | Nhân viên đổi giờ một slot đang có đề xuất pending (HT-BR-15): đề xuất giữ nguyên, lead time (BR-16) không được kiểm tra lại; trùng giờ vẫn được kiểm tra lại khi chấp nhận (D-27) | Low | Kiểm tra lại lead time khi slot đổi giờ, hoặc ghi nhận là hạn chế đã biết | Có |
| R-27 | Missing (khoảng trống AI phát hiện ở Bước 5) | Hành vi "khung giờ không còn khả dụng" (BR-10) chỉ được đặc tả cho thao tác chấp nhận (AC-3.2 đến AC-3.4). Khi slot của một đề xuất pending đã bị đặt trực tiếp mà bệnh nhân từ chối hoặc để hết hạn, BR-08 và BR-09 sẽ xét người kế tiếp cho một slot đã có chủ; AC-2.11 bản cũ còn để đề xuất giữ `pending` dù slot đã bị đặt | High | Hỏi Human: đề xuất của slot đã bị giữ chuyển trạng thái gì, khi nào, có xét người kế tiếp không, bệnh nhân thấy gì; bổ sung AC cho từ chối, hết hạn và hiển thị | Có |

**Ghi chú về các vòng `/speckit-clarify` sau review:** R-05, R-06, R-11, R-13 xuất phát từ câu hỏi mở OQ-09, OQ-01, OQ-03, OQ-04, OQ-06, OQ-08 mà AI ghi trong `spec.md` khi chạy `/speckit-specify` (Q-29 đến Q-34 trong Clarification Log). Sau review, Human chạy lại `/speckit-clarify` và trả lời bằng D-26 đến D-31 (vòng thứ hai). R-27 do AI phát hiện trong review này; Human trả lời bằng D-34 ở vòng thứ ba (Q-35); spec được cập nhật thêm FR-032, AC-4.9, AC-4.10 và sửa AC-2.11. R-12 (Q-36) và R-18 (Q-37) giữ Open ở Activity 1. R-24 đến R-26 là hạn chế đã biết, không phải Business Rule mới.

**Tổng hợp:** 27 vấn đề. Mức độ: High 9 (R-01, R-02, R-03, R-04, R-14, R-15, R-20, R-22, R-27); Medium 11 (R-05, R-06, R-09, R-10, R-11, R-16, R-18, R-19, R-21, R-24, R-25); Low 7 (R-07, R-08, R-12, R-13, R-17, R-23, R-26). Human cần quyết định: 22 vấn đề; 5 vấn đề (R-15, R-17, R-19, R-21, R-23) đã có ràng buộc hoặc yêu cầu xử lý, chuyển sang Activity 2.

### 1.1 Độ bao phủ các nội dung kiểm tra

| Nội dung kiểm tra (đề bài) | Vấn đề |
| --- | --- |
| Yêu cầu còn thiếu | R-03, R-06, R-27 |
| Nội dung mơ hồ | R-04, R-05 |
| Yêu cầu mâu thuẫn | R-01, R-02 |
| User Stories trùng lặp hoặc chồng chéo | R-07, R-08 |
| Assumptions và Open Questions chưa xác nhận | R-09, R-10, R-23 |
| Edge Cases chưa xử lý | R-11, R-12, R-13, R-24, R-25, R-26 |
| Chưa phù hợp với hệ thống hoặc API hiện có | R-14, R-15 |
| Thiếu yêu cầu phi chức năng | Performance: R-16, R-17; Reliability: R-18, R-19; Security: R-20; Privacy: R-21 |
| Rủi ro Privacy, Security, Fairness | R-20, R-21, R-22; R-09 (công bằng khi phân loại ưu tiên) |
| Nội dung cần stakeholder quyết định | Mục 2.1 |

---

## 2. Quyết định của Human cho từng vấn đề

| ID | Quyết định của Human | Nguồn | Trạng thái |
| --- | --- | --- | --- |
| R-01 | Current System Context là nguồn sự thật; không tái sử dụng chức năng không tồn tại. Đổi lịch trực tiếp, Admin, đăng nhập và thông báo cho bác sĩ: Won't; thông báo chỉ trong ứng dụng | D-23, D-07 | Đã xử lý |
| R-02 | Kiểm trùng giờ là luật mới, chỉ áp dụng cho luồng đề xuất; luồng đặt trực tiếp giữ nguyên | D-06, D-18, Nguyên tắc I | Đã xử lý; phần kiểm tra lúc chấp nhận tách thành R-11 |
| R-03 | Đã xử lý ở Bước 2: mỗi mục chờ tại một thời điểm có tối đa một đề xuất pending; mục chờ đang giữ đề xuất không được xét cho slot khác cho tới khi đề xuất kết thúc. Review xác nhận BR-05, AC-2.14, AC-2.15, AC-3.1 phản ánh đúng | D-25 (Q-18) | Đã xử lý |
| R-04 | Asia/Ho_Chi_Minh (UTC+7) cho mọi phép tính thời gian; giờ slot do nhân viên nhập là giờ địa phương | D-21 (Q-16) | Đã xử lý |
| R-05 | Trùng giờ là hai khoảng [giờ bắt đầu, giờ kết thúc) cùng ngày giao nhau (khoảng nửa mở, chạm mép không tính là trùng), theo múi giờ D-21; áp dụng cho BR-03 (d), (f) và kiểm tra lúc chấp nhận (FR-031, AC-2.16) | D-31 (Q-34, OQ-09) | Đã xử lý |
| R-06 | Bệnh nhân bắt buộc chọn `in_person` hoặc `online` khi chấp nhận; thiếu hoặc giá trị khác bị từ chối bằng thông báo tiếng Việt, không đổi âm thầm như HT-GAP-09 (FR-026, AC-3.1, AC-3.10, AC-3.11). Human không theo mặc định của AI ("không chọn thì trực tiếp") | D-26 (Q-29, OQ-01) | Đã xử lý |
| R-07 | Phần xem danh sách các mục chờ `active` thuộc US-01 (để kiểm chứng AC-1.1); US-05 bổ sung đề xuất pending và hạn phản hồi của từng mục (AC-5.1) | Human (ranh giới story) | Đã xử lý |
| R-08 | Giữ US-04 là một story, giữ nguyên mã: từ chối và hết hạn dùng cùng bộ luật (BR-08, BR-09, cùng BR-03 (e) không đề xuất lại slot và BR-10 khi slot đã bị giữ) và cùng cách kiểm chứng (trạng thái cuối của đề xuất, có hay không đề xuất mới cho người kế tiếp, mục chờ vẫn `active`); AC tách theo tình huống (AC-4.1 từ chối, AC-4.3 timeout, AC-4.9 slot đã bị giữ) | Human | Đã xử lý |
| R-09 | Giữ Open; hệ thống chỉ ghi nhận mức ưu tiên nhân viên chọn; không chặn MVP | Q-07 (Hội đồng chuyên môn) | Open |
| R-10 | Giữ Open; không chặn MVP. Đề xuất lưu thời điểm tạo, hạn phản hồi và trạng thái (Key Entities của `spec.md`) nên đo được khi có mục tiêu | Q-28 (Ban quản lý bệnh viện) | Open |
| R-11 | Kiểm tra lại trùng giờ lúc chấp nhận; nếu đã có lịch hẹn hoạt động trùng giờ thì từ chối, đề xuất giữ `pending` cho tới khi bệnh nhân từ chối hoặc hết hạn (FR-027, AC-3.12) | D-27 (Q-30, OQ-03) | Đã xử lý |
| R-12 | Chưa quyết định ở Activity 1. Chuyển Security and Reliability Review (Activity 2); Human quyết định tại đó. Cấu hình mặc định 15 phút không bị ảnh hưởng | Q-36 (OQ-05) | Open, chuyển Activity 2 |
| R-13 | OQ-04: bệnh nhân tự đặt lịch trực tiếp không tự đóng mục chờ, BR-03 (d) vẫn loại slot trùng giờ, nhân viên gỡ thủ công nếu cần (FR-028, AC-2.17). OQ-06: gỡ mục chờ đang có đề xuất pending thì đề xuất chuyển `superseded` và xét người kế tiếp (FR-029, AC-6.3). OQ-08: không sửa mức ưu tiên hoặc bác sĩ chỉ định trong MVP, hạn chế đã biết (FR-030) | D-28, D-29, D-30 (Q-31, Q-32, Q-33) | Đã xử lý |
| R-14 | Mọi đường mới đổi trạng thái slot theo Nguyên tắc V; việc bọc giao dịch cho luồng sửa slot hiện có (không đổi hợp đồng) giao cho Impact Analysis ở Activity 2 đánh giá | Nguyên tắc V | Chuyển Activity 2 |
| R-15 | Không cần quyết định nghiệp vụ: Nguyên tắc I đã chốt; FR-024 giữ kết quả hủy và mở lại; bổ sung test hồi quy cho luật chạm tới khi lập kế hoạch kiểm thử | Nguyên tắc I, VIII | Chuyển Activity 2 |
| R-16 | Chấp nhận độ trễ: không SLA cứng, thông báo trong ứng dụng, bệnh nhân tự mở danh sách đề xuất; chu kỳ làm mới giao diện quyết định ở thiết kế; tỷ lệ hết hạn được theo dõi khi có KPI (Q-28) | D-07, D-12 | Chấp nhận rủi ro |
| R-17 | Không cần quyết định nghiệp vụ; thiết kế chỉ mục ở Data Model | - | Chuyển Activity 2 |
| R-18 | Chưa quyết định ở Activity 1; AC-2.12 giữ nhãn Open Question. Chuyển Security and Reliability Review (Activity 2); Human quyết định tại đó | Q-37 (OQ-07) | Open, chuyển Activity 2 |
| R-19 | Không cần quyết định nghiệp vụ; yêu cầu đã có (AC-4.7, FR-017, edge case khởi động lại) | D-09, D-12 | Chuyển Activity 2 |
| R-20 | Kiểm quyền sở hữu ở tầng service, không tin dữ liệu định danh do client gửi trong body; xác thực thật vẫn ngoài phạm vi; ghi nhận rủi ro "Cao nếu lên thật" | D-22 (BR-14) | Chấp nhận rủi ro có kiểm soát |
| R-21 | Không cần quyết định thêm; D-22 và FR-025 đã đủ | D-22 | Đã có yêu cầu |
| R-22 | Chấp nhận trade-off: ưu tiên không phá luồng đặt lịch đang chạy hơn tính công bằng tuyệt đối cho người đang chờ. Ghi ở BR-10, FR-019 và đưa vào ADR ở Activity 2; xem lại khi có số liệu về tỷ lệ đề xuất `superseded` | D-18 | Chấp nhận rủi ro (Fairness) |
| R-23 | Không cần quyết định; rủi ro hiện trạng ngoài phạm vi sửa | - | Ghi nhận |
| R-24 | Chấp nhận là hạn chế đã biết cho MVP; ghi nhận cải tiến cho phiên bản sau: kích hoạt thêm khi nhân viên thêm mục chờ và khi một đề xuất kết thúc | Human (hạn chế đã biết); D-05, D-11 | Hạn chế đã biết |
| R-25 | Chấp nhận là hạn chế đã biết cho MVP; nhân viên gỡ mục chờ thủ công; xem lại ở phiên bản sau | Human (hạn chế đã biết); D-28 | Hạn chế đã biết |
| R-26 | Chấp nhận là hạn chế đã biết cho MVP; trùng giờ vẫn được kiểm tra lại khi chấp nhận | Human (hạn chế đã biết); D-27 | Hạn chế đã biết |
| R-27 | Đề xuất có slot đã bị giữ bởi luồng khác chuyển `superseded` khi hệ thống phát hiện (chậm nhất 60 giây, hoặc ngay khi bệnh nhân chấp nhận hoặc từ chối); không xét người kế tiếp; từ chối hoặc hết hạn lúc đó không tạo đề xuất mới; đề xuất vẫn hiển thị "Khung giờ không còn khả dụng"; mục chờ giữ `active` (FR-032, AC-2.11, AC-4.9, AC-4.10) | D-34 (Q-35) | Đã xử lý |

**Trạng thái sau review:** Đã xử lý 11 (R-01 đến R-08, R-11, R-13, R-27); Open 4 (R-09, R-10; R-12, R-18 chuyển Activity 2); chấp nhận rủi ro 3 (R-16, R-20, R-22); hạn chế đã biết 3 (R-24, R-25, R-26); chuyển Activity 2 làm đầu vào thiết kế 4 (R-14, R-15, R-17, R-19); đã có yêu cầu hoặc ghi nhận 2 (R-21, R-23).

### 2.1 Nội dung cần stakeholder quyết định

| Stakeholder | Vấn đề | Thời hạn |
| --- | --- | --- |
| Hội đồng chuyên môn | Q-07 tiêu chí lâm sàng phân loại mức ưu tiên (R-09) | Trước khi vận hành thật; không chặn MVP |
| Ban quản lý bệnh viện (PO) | Q-28 mục tiêu số và baseline KPI (R-10); chấp nhận các hạn chế R-24, R-25, R-26 | Q-28 trước khi đánh giá sau triển khai; hạn chế đã được Human chấp nhận cho MVP |
| Human (đại diện PO, Medical Staff) | Q-29 (R-06), Q-30 (R-11), Q-31, Q-32, Q-33 (R-13), Q-34 (R-05), Q-35 (R-27) | Đã quyết định ở vòng `/speckit-clarify` thứ hai (D-26 đến D-31) và thứ ba (D-34) |
| Human (Software Architect, vận hành) | Q-36 khoảng giá trị thời hạn phản hồi (R-12); Q-37 khôi phục khi xét đề xuất gặp lỗi (R-18) | Chuyển Security and Reliability Review (Activity 2); Human quyết định tại đó, trước `/speckit-tasks` |

---

## 3. Human checkpoint

| Câu hỏi checkpoint | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Không còn yêu cầu mơ hồ hoặc mâu thuẫn | Đạt có điều kiện | Mâu thuẫn R-01, R-02 đã xử lý bằng D-23, D-06, D-18; mơ hồ R-04 bằng D-21, R-05 bằng D-31; khoảng trống R-27 bằng D-34. Human không dùng mặc định của AI làm luật mà tự quyết định ở các vòng `/speckit-clarify` thứ hai và thứ ba. Điều kiện: còn 4 câu Open có chủ (Q-07, Q-28, Q-36, Q-37) và 3 hạn chế đã biết được chấp nhận có ý thức (R-24 đến R-26); các điểm này được ghi rõ, không phải mơ hồ trong đặc tả. |
| Các Assumptions và Open Questions đã được xử lý hoặc ghi nhận rõ ràng | Đạt | Q-18 (D-25) và Q-29 đến Q-35 (D-26 đến D-31, D-34) đã đóng. Còn lại có stakeholder và thời hạn (mục 2.1): Q-07, Q-28 (Open, không chặn MVP); Q-36, Q-37 (Open, chuyển Activity 2). Không câu hỏi Open nào được dùng làm luật. |
| User Stories và Acceptance Criteria nhất quán | Đạt, sau khi sửa | Ranh giới US-01 với US-05 (R-07) và phạm vi US-04 (R-08) đã chốt; AC-2.11 sửa và AC-4.9, AC-4.10 bổ sung theo D-34; mọi AC của US-02, US-03, US-04 dẫn về BR-01 đến BR-16. |
| Các yêu cầu phi chức năng quan trọng đã được xem xét | Đạt | Performance (R-16, R-17), Reliability (R-18, R-19), Security (R-20), Privacy (R-21), tương thích hệ thống hiện có (R-14, R-15), múi giờ (R-04). |
| Các rủi ro về Security, Privacy và Fairness đã được đánh giá | Đạt | R-20 chấp nhận có kiểm soát (kiểm quyền sở hữu); R-21 đã có yêu cầu; R-22 là rủi ro Fairness Human chấp nhận có ý thức (D-18), kèm điều kiện xem lại; R-09 ghi nhận rủi ro công bằng khi phân loại ưu tiên. |
| Requirement phù hợp với hệ thống và API/Service hiện có | Đạt | Không tái sử dụng chức năng không tồn tại (R-01); 16 endpoint giữ nguyên, chỉ thêm endpoint mới; điểm kích hoạt nằm sau HT-API-11, HT-API-16 (R-15); khe hở HT-GAP-10 chuyển Impact Analysis (R-14). |
| Requirement Package sẵn sàng cho bước thiết kế kiến trúc | Sẵn sàng có điều kiện | Human phê duyệt chuyển sang Activity 2. Điều kiện: Q-36, Q-37 (R-12, R-18) được quyết định ở Security and Reliability Review; R-14, R-15, R-17, R-19 là đầu vào bắt buộc của Impact Analysis và Data Model; R-24 đến R-26 được ghi vào danh sách hạn chế đã biết của thiết kế. |
