# User Stories - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 1 - Bước 3: Xây dựng User Stories |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `BusinessRules.md` (Bước 2: Requirement Clarification, Q-01 đến Q-28, BR-01 đến BR-16) |
| Bước kế tiếp | `AcceptanceCriteria.md` (Bước 4) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `BusinessProblem.md` | Canvas: In Scope, Out of Scope, mục tiêu G-01 đến G-06, pain points P-01 đến P-07 |
| 2 | `BusinessRules.md` | Clarification Log (26 Answered, Open: Q-07, Q-28), Business Rule BR-01 đến BR-16 |
| 3 | `specs/001-waiting-list/spec.md` (sinh bởi `/speckit-specify`, làm rõ bởi hai vòng `/speckit-clarify`) | User Story 1 đến 6, mức P1 đến P4, Independent Test, câu hỏi mở OQ-01 đến OQ-09 (7 câu đã đóng bằng D-25 đến D-31; OQ-05, OQ-07 là Open ở Activity 1, tức Q-36, Q-37 trong Clarification Log) |
| 4 | `specs/001-waiting-list/checklists/requirements.md` | Kết quả kiểm tra chất lượng spec (16/16 mục đạt ở vòng 2) |
| 5 | `context/boi-canh-chung/01-pham-vi-va-boi-canh.md` §2, §4 | Actor thật của hệ thống, chức năng không có |
| 6 | `context/boi-canh-chung/08-khoang-trong.md` | HT-GAP-03, HT-GAP-21 (đề bài mô tả actor và chức năng không có thật) |
| 7 | Đề bài WB-2: Activity 1 Bước 3 | Mẫu User Story Backlog, danh sách Human checkpoint |

**Quy ước:** "AI đề xuất" là nội dung AI (Claude Code, vai trò AI-Assisted Business Analyst) sinh qua Spec-Kit và prompt dưới đây; "Human checkpoint" là phần Human (học viên) xác nhận, sửa hoặc bác bỏ. Mã `US-xx` user story; `BR-xx`, `Q-xx`, `D-xx` theo `BusinessRules.md`; `OQ-xx` là câu hỏi mở (Cần xác nhận) ở cuối `spec.md`; `G-xx`, `P-xx` theo `BusinessProblem.md`.

**Prompt đã dùng**

```text
Bạn là Senior Business Analyst. Dựa trên Business Problem Canvas (BusinessProblem.md) và Requirement
Clarification Log đã được xác nhận (BusinessRules.md, Q-01 đến Q-28, BR-01 đến BR-16), cùng
specs/001-waiting-list/spec.md do /speckit-specify và /speckit-clarify sinh ra, hãy xây dựng User
Story Backlog cho chức năng Dynamic Appointment Rescheduling and Waiting List Management.
Yêu cầu: nhóm theo actor Patient, Doctor, Medical Staff, System Administrator và đối chiếu từng actor
với context/boi-canh-chung/01-pham-vi-va-boi-canh.md §2; mỗi User Story chỉ mô tả một mục tiêu chính
theo mẫu "Là ... / Tôi muốn ... / Để ..."; không tự quyết Business Rule chưa được xác nhận; đánh dấu
rõ story phụ thuộc Assumption hoặc Open Question; ưu tiên story cần cho MVP; liệt kê riêng các story
ứng viên nằm ngoài phạm vi kèm quyết định D-xx liên quan. Output: bảng ID | Actor | User Story |
Business Value | Assumption / Open Question.
```

---

## 1. Actor theo đề bài so với hệ thống thật (AI đề xuất)

Prompt của đề bài yêu cầu nhóm story theo 4 actor. Đối chiếu với Current System Context: hệ thống chỉ có hai vai trò đăng nhập `patient` và `staff` (`01-pham-vi-va-boi-canh.md` §2, CHECK `role in ('patient','staff')`); bác sĩ chỉ là dữ liệu, không có Admin (HT-GAP-21).

| Actor (đề bài) | Trong hệ thống thật | Story MVP | Ghi chú |
| --- | --- | ---: | --- |
| Patient | Vai trò `patient`, có đăng nhập | 3 (US-02, US-03, US-04) | Nhận, chấp nhận, từ chối đề xuất của chính mình (BR-14) |
| Medical Staff | Vai trò `staff`, có đăng nhập | 3 (US-01, US-05, US-06) | Quản lý danh sách chờ, theo dõi đề xuất (D-19, D-22) |
| Doctor | Chỉ là dữ liệu (bảng `doctors`), **không đăng nhập** | 0 | Không phải actor của hệ thống. Đăng nhập cho bác sĩ, thông báo cho bác sĩ: Won't (D-23). Nhu cầu "slot của bác sĩ được lấp" (P-06) được đáp ứng gián tiếp qua US-02 |
| System Administrator | **Không tồn tại** (chỉ 2 vai trò) | 0 | Vai trò Admin: Won't (D-23). Thời hạn phản hồi cấu hình bằng biến môi trường `OFFER_TTL_MINUTES` do người vận hành đặt, không qua màn hình quản trị (D-01) |

## 2. Đối chiếu với Spec-Kit

`spec.md` đã dùng mã US-01 đến US-06; backlog giữ nguyên mã, ánh xạ 1:1.

| ID backlog | `spec.md` | Mức (AI đề xuất trong spec) | Tiêu chí chấp nhận trong spec (tại thời điểm Activity 1) |
| --- | --- | --- | --- |
| US-01 | User Story 1 - Nhân viên đưa bệnh nhân vào danh sách chờ | P1 | AC-1.1 đến AC-1.7 |
| US-02 | User Story 2 - Bệnh nhân nhận đề xuất khi một khung giờ trở nên khả dụng | P1 | AC-2.1 đến AC-2.17 |
| US-03 | User Story 3 - Bệnh nhân chấp nhận đề xuất để có lịch hẹn | P1 | AC-3.1 đến AC-3.12 |
| US-04 | User Story 4 - Từ chối hoặc không phản hồi thì đề xuất chuyển cho người kế tiếp | P2 | AC-4.1 đến AC-4.10 |
| US-05 | User Story 5 - Nhân viên theo dõi danh sách chờ và trạng thái đề xuất | P3 | AC-5.1 đến AC-5.3 |
| US-06 | User Story 6 - Nhân viên gỡ bệnh nhân khỏi danh sách chờ | P4 | AC-6.1 đến AC-6.3 |

Tại thời điểm Activity 1 (sau vòng clarify thứ ba), `spec.md` có 52 Acceptance Criteria. Mức P1 đến P4 là đầu vào ưu tiên do AI đề xuất trong spec; mức MoSCoW chỉ được chốt ở Bước 6 (`PrioritizedBacklog.md`).

## 3. User Story Backlog (MVP)

Nhóm theo actor. Cột "Assumption / Open Question" ghi điều kiện chưa có quyết định; mục nào còn Open thì không được dùng làm luật (Nguyên tắc VI). Cột này đã cập nhật sau vòng `/speckit-clarify` thứ hai và thứ ba: Requirement Review (Bước 5) chỉ ra các câu hỏi mở OQ-xx của spec và khoảng trống R-27, Human trả lời bằng D-26 đến D-31 và D-34 (Q-29 đến Q-35); câu đã đóng được ghi kèm mã quyết định.

### 3.1 Medical Staff

| ID | Actor | User Story | Business Value | Assumption / Open Question |
| --- | --- | --- | --- | --- |
| US-01 | Medical Staff (nhân viên điều phối) | **Là** nhân viên điều phối<br>**Tôi muốn** đưa một bệnh nhân vào danh sách chờ của một chuyên khoa (có thể chỉ định một bác sĩ) kèm mức ưu tiên y tế<br>**Để** hệ thống tự động xét bệnh nhân đó khi có khung giờ trống thay cho việc gọi điện thủ công | Đưa danh sách chờ đang nằm ngoài hệ thống vào MedBook; là dữ liệu đầu vào bắt buộc của mọi story khác (G-01, G-03; P-03, P-05). Luật: BR-02 | Open Q-07: chưa có tiêu chí lâm sàng phân loại urgent / high / normal; Assumption: nhân viên đánh giá mức ưu tiên ngoài hệ thống, hệ thống chỉ ghi nhận. Đã chốt Q-33 (OQ-08): không sửa mức ưu tiên hoặc bác sĩ chỉ định trong MVP, là hạn chế đã biết (D-30) |
| US-05 | Medical Staff (nhân viên điều phối) | **Là** nhân viên điều phối<br>**Tôi muốn** xem danh sách chờ cùng đề xuất đang chờ phản hồi của từng mục<br>**Để** biết slot nào đang được đề xuất cho ai mà không cần gọi điện kiểm tra | Phần "thông báo đầy đủ cho các bên" phía nhân viên; giảm thao tác kiểm tra thủ công (G-03, G-06; P-03). Luật: BR-14 | Lịch sử đề xuất đã từ chối / hết hạn: ngoài phạm vi (D-13) |
| US-06 | Medical Staff (nhân viên điều phối) | **Là** nhân viên điều phối<br>**Tôi muốn** gỡ một bệnh nhân khỏi danh sách chờ khi bệnh nhân không còn nhu cầu<br>**Để** hệ thống không đề xuất khung giờ cho người không còn cần | Tránh lãng phí lượt đề xuất 15 phút cho người không còn nhu cầu (G-04). Luật: BR-02, BR-03 (a) | Không còn Open Question. Đã chốt: gỡ mục chờ đang có đề xuất pending thì đề xuất chuyển `superseded`, xét người kế tiếp (Q-32, D-29); bệnh nhân tự đặt lịch trực tiếp không tự đóng mục chờ, nhân viên gỡ thủ công nếu cần (Q-31, D-28; hạn chế R-25) |

### 3.2 Patient

| ID | Actor | User Story | Business Value | Assumption / Open Question |
| --- | --- | --- | --- | --- |
| US-02 | Patient (bệnh nhân đang trong danh sách chờ) | **Là** bệnh nhân đang trong danh sách chờ<br>**Tôi muốn** được hệ thống tự động đề xuất một khung giờ vừa trống phù hợp với chuyên khoa (và bác sĩ, nếu có chỉ định) của mình<br>**Để** được khám sớm hơn mà không cần nhân viên gọi điện | Giá trị cốt lõi: slot trống được mời lại tự động (G-01, G-02, G-04; P-01, P-02). Luật: BR-01, BR-03, BR-04, BR-05, BR-06, BR-10, BR-11, BR-12, BR-13, BR-15, BR-16 | Assumption: bệnh nhân tự mở hoặc làm mới danh sách đề xuất, không có thông báo đẩy (D-07, D-12). Đã chốt Q-34 (OQ-09): trùng giờ là hai khoảng nửa mở cùng ngày giao nhau (D-31); Q-31 (OQ-04): đặt trực tiếp không đóng mục chờ (D-28). Open ở Activity 1: Q-37 (OQ-07, khôi phục khi xét đề xuất gặp lỗi), chuyển Security and Reliability Review (Activity 2) |
| US-03 | Patient (bệnh nhân nhận được đề xuất) | **Là** bệnh nhân nhận được đề xuất<br>**Tôi muốn** chấp nhận đề xuất trong thời hạn phản hồi<br>**Để** có ngay lịch hẹn ở khung giờ đó | Đề xuất chỉ có giá trị khi thành lịch hẹn; là điểm kết thúc luồng chính (G-04, G-05). Luật: BR-03 (d), BR-05, BR-06, BR-07, BR-09, BR-10, BR-14 | Đã chốt Q-29 (OQ-01): bệnh nhân bắt buộc chọn `in_person` hoặc `online` khi chấp nhận (D-26); Q-30 (OQ-03): kiểm tra lại trùng giờ lúc chấp nhận (D-27). Open ở Activity 1: Q-36 (OQ-05, thời hạn cấu hình lớn hơn lead time), chuyển Security and Reliability Review (Activity 2) |
| US-04 | Patient (bệnh nhân nhận được đề xuất) | **Là** bệnh nhân nhận được đề xuất không phù hợp<br>**Tôi muốn** từ chối đề xuất mà vẫn giữ chỗ trong danh sách chờ<br>**Để** không mất chỗ trong danh sách chờ khi khung giờ được đề xuất không phù hợp | Bệnh nhân không mất chỗ khi từ chối; slot không bị giữ bởi người không cần hoặc không phản hồi mà được chuyển cho người kế tiếp (G-02, G-04). Luật: BR-03 (e), BR-05, BR-06, BR-07, BR-08, BR-09, BR-10, BR-12, BR-16 | Assumption: không cam kết SLA cứng, hết hạn xử lý trễ tối đa 60 giây (D-12). Trường hợp không phản hồi trong 15 phút nằm trong AC của story này (D-01, D-09). Đã chốt Q-35: slot đã bị đặt trực tiếp thì đề xuất chuyển `superseded`, không chuyển người kế tiếp (D-34) |

### 3.3 Doctor và System Administrator

Không có User Story MVP: hai actor này không tồn tại như người dùng của hệ thống (mục 1). Các story ứng viên AI từng đề xuất cho hai actor này nằm ở mục 4.

### 3.4 Phụ thuộc giữa các story

| Story | Phụ thuộc | Cách kiểm thử độc lập (theo Independent Test của `spec.md`) |
| --- | --- | --- |
| US-01 | Không | Nhân viên thêm mục chờ rồi xem danh sách; không cần cơ chế đề xuất |
| US-02 | Dữ liệu mục chờ của US-01 | Tạo sẵn mục chờ, hủy một lịch hẹn ở slot còn hơn 30 phút, bệnh nhân đứng đầu mở danh sách đề xuất |
| US-03 | Đề xuất của US-02 | Tạo sẵn một đề xuất pending làm dữ liệu kiểm thử, bệnh nhân chấp nhận |
| US-04 | Đề xuất của US-02 | Tạo sẵn đề xuất pending và ứng viên kế tiếp; từ chối hoặc để quá hạn rồi chạy một lượt quét |
| US-05 | Dữ liệu của US-01, US-02 | Tạo vài mục chờ và một đề xuất pending, nhân viên xem danh sách |
| US-06 | US-01 | Tạo mục chờ active, gỡ, làm trống một slot phù hợp |

## 4. Story ứng viên không đưa vào MVP

AI đề xuất các story dưới đây khi nhóm theo 4 actor và đọc tên chức năng "Dynamic Appointment Rescheduling". Human không đưa vào MVP; mức ưu tiên cuối cùng ở `PrioritizedBacklog.md`.

| ID | Actor | User Story (AI đề xuất) | Lý do không đưa vào MVP | Nguồn quyết định |
| --- | --- | --- | --- | --- |
| US-07 | Patient | **Là** bệnh nhân<br>**Tôi muốn** tự đăng ký vào danh sách chờ của một chuyên khoa<br>**Để** không phải nhờ nhân viên | Mức ưu tiên y tế do nhân viên gán (D-02); tiêu chí lâm sàng còn Open (Q-07) | D-19 (Won't, current release) |
| US-08 | Patient | **Là** bệnh nhân<br>**Tôi muốn** nhận đề xuất qua SMS, email hoặc thông báo đẩy<br>**Để** biết có slot ngay cả khi không mở ứng dụng | Kênh đã chốt là trong ứng dụng; kênh ngoài cần dịch vụ và dependency mới (Nguyên tắc II) | D-07 |
| US-09 | Medical Staff | **Là** nhân viên điều phối<br>**Tôi muốn** chuyển trực tiếp lịch hẹn của bệnh nhân sang một slot khác<br>**Để** đổi lịch mà không phải hủy rồi đặt lại | Hệ thống chưa có đổi lịch (HT-GAP-21); nhân viên không đặt lịch thay bệnh nhân (HT-BR-03); phiên bản này chỉ lấp slot trống qua đề xuất | D-23 |
| US-10 | Doctor | **Là** bác sĩ<br>**Tôi muốn** được thông báo khi lịch hẹn được xác nhận hoặc slot trống được lấp<br>**Để** chuẩn bị buổi khám | Bác sĩ không đăng nhập; luật "lịch đã xác nhận phải thông báo cho bác sĩ" không có trong code (HT-GAP-21) | D-23 |
| US-11 | System Administrator | **Là** quản trị viên<br>**Tôi muốn** cấu hình thời hạn phản hồi và quy tắc ưu tiên trên màn hình quản trị<br>**Để** điều chỉnh mà không cần sửa mã | Không có vai trò Admin; thời hạn cấu hình bằng biến môi trường; thứ tự chọn đã chốt, không cấu hình | D-23, D-01, D-03 |
| US-12 | Medical Staff | **Là** nhân viên điều phối<br>**Tôi muốn** xem lịch sử các đề xuất đã bị từ chối hoặc hết hạn<br>**Để** biết bệnh nhân nào thường không phản hồi | Ngoài phạm vi phiên bản này | D-13 |

## 5. Truy vết story và Business Rule

| Story | Business Rule | Câu hỏi / quyết định nguồn |
| --- | --- | --- |
| US-01 | BR-02, BR-14 | Q-03, Q-08, Q-09, Q-33 / D-02, D-19, D-20, D-22, D-30 |
| US-02 | BR-01, BR-03, BR-04, BR-05, BR-06, BR-10, BR-11, BR-12, BR-13, BR-15, BR-16 | Q-02, Q-04 đến Q-06, Q-13, Q-15 đến Q-22, Q-24, Q-25, Q-31, Q-34 / D-01, D-03 đến D-07, D-10, D-11, D-14 đến D-16, D-18, D-21, D-25, D-28, D-31 |
| US-03 | BR-03 (d), BR-05, BR-06, BR-07, BR-09, BR-10, BR-14 | Q-11, Q-13, Q-14, Q-18, Q-21, Q-26, Q-29, Q-30 / D-01, D-09, D-17, D-18, D-22, D-25, D-26, D-27 |
| US-04 | BR-03 (e), BR-05, BR-06, BR-07, BR-08, BR-09, BR-10, BR-12, BR-16 | Q-12, Q-13, Q-14, Q-15, Q-17, Q-25, Q-27, Q-35 / D-01, D-08, D-09, D-10, D-11, D-12, D-16, D-17, D-34 |
| US-05 | BR-14 | Q-23, Q-26 / D-13, D-22 |
| US-06 | BR-02, BR-03 (a), BR-10 | Q-31, Q-32 / D-28, D-29 (vòng đời mục chờ `active` -> `removed`) |

---

## 6. Human checkpoint

| Câu hỏi checkpoint | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Actor đã rõ ràng | Đạt, sau khi sửa | Bản nháp đầu của AI có một story cho Doctor (US-10) và một story cho System Administrator (US-11) vì prompt yêu cầu nhóm theo 4 actor. Human bác bỏ cả hai khỏi MVP: chỉ `patient` và `staff` đăng nhập (`01` §2; D-23). Human yêu cầu ghi rõ lý do ở mục 1 thay vì để trống nhóm actor. |
| Nhu cầu không bị trộn với giải pháp kỹ thuật | Đạt, sau khi sửa | Bản nháp của US-02 ghi "hệ thống polling `GET /api/my-offers` và sweeper quét định kỳ"; bản nháp của US-03 ghi "trong một transaction có khóa dòng". Human chuyển các chi tiết này sang Business Rule (BR-07, BR-09, BR-11) và Acceptance Criteria; câu story chỉ giữ nhu cầu nghiệp vụ. |
| Giá trị nghiệp vụ đã được thể hiện | Đạt | Mỗi vế "Để ..." gắn với mục tiêu G-xx và pain point P-xx của `BusinessProblem.md` (cột Business Value). |
| Không chứa Business Rule chưa được xác nhận | Đạt | Mọi luật được dẫn đều thuộc BR-01 đến BR-16 (có nguồn D-xx). Điểm chưa có quyết định được ghi ở cột Assumption / Open Question: Q-07 (Open), Q-36 (OQ-05) và Q-37 (OQ-07), là Open ở Activity 1 và chuyển Security and Reliability Review (Activity 2); không có story nào dùng chúng làm luật. Các câu hỏi Q-29 đến Q-35 đã đóng bằng D-26 đến D-31 và D-34; cột được cập nhật tương ứng. |
| Có thể phát triển và kiểm thử độc lập | Đạt | Mỗi story có Independent Test trong `spec.md`, tóm tắt ở mục 3.4 của file này. US-03, US-04 phụ thuộc đề xuất của US-02 nhưng kiểm thử được bằng đề xuất tạo sẵn làm dữ liệu kiểm thử. |
| Không trùng lặp với User Story khác | Đạt, có ghi chú | Chấp nhận (US-03) và từ chối / không phản hồi (US-04) tách riêng; xem (US-05) và gỡ (US-06) tách riêng. Hai điểm ranh giới (US-01 với US-05 về màn hình danh sách chờ; US-04 gộp từ chối và hết hạn) được đưa sang Requirement Review (R-07, R-08) để Human quyết định. |
| Phù hợp với phạm vi của phiên bản hiện tại | Đạt | US-01 đến US-06 nằm trong In Scope của Canvas. Sáu story ứng viên US-07 đến US-12 được ghi lại ở mục 4 với nguồn quyết định D-07, D-13, D-19, D-23, không xóa khỏi backlog để giữ dấu vết. |
| Phê duyệt User Story Backlog trước khi xây dựng AC | Đã phê duyệt | Human phê duyệt US-01 đến US-06 làm backlog MVP ứng viên và chuyển sang Bước 4. Mức ưu tiên MoSCoW chưa chốt ở bước này; chốt ở `PrioritizedBacklog.md` (Bước 6). |
