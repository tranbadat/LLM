# Prioritized Backlog - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 1 - Bước 6: Prioritization |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `RequirementReview.md` (Bước 5: R-01 đến R-27) |
| Bước kế tiếp | Activity 2: AI-Driven Architecture and System Design (`bai-nop/day2/design-context/`) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `UserStories.md` | Backlog US-01 đến US-12, phụ thuộc giữa các story |
| 2 | `AcceptanceCriteria.md` | Story đã có AC được phê duyệt (US-02, US-03, US-04: 39 AC) |
| 3 | `RequirementReview.md` | Rủi ro, hạn chế và Open Question ảnh hưởng mức ưu tiên (R-07, R-13, R-22, R-25) |
| 4 | `BusinessRules.md` | Quyết định phạm vi D-07, D-13, D-19, D-23; quyết định D-28, D-29, D-30 về vòng đời mục chờ |
| 5 | `specs/001-waiting-list/spec.md` | Mức P1 đến P4 của từng story (đầu vào ưu tiên do AI đề xuất khi chạy `/speckit-specify`) |
| 6 | `context/boi-canh-chung/05-api.md`, `01-pham-vi-va-boi-canh.md` §4 | API hiện có tái sử dụng được; chức năng hệ thống không có |
| 7 | Đề bài WB-2: Activity 1 Bước 6 | Các mức MoSCoW, tiêu chí đánh giá, câu hỏi thảo luận |

**Quy ước:** Mức MoSCoW chỉ được chốt ở bước này; các bước trước chỉ dùng mức P1 đến P4 của spec. Cột "AI đề xuất" là kết quả của prompt dưới đây: AI chấm theo mức P của spec và Business Value của từng story; các quyết định phạm vi D-13, D-19, D-23 có trong đầu vào nhưng AI vẫn chấm theo giá trị nghiệp vụ, chỉ loại các story vi phạm ràng buộc cứng (Nguyên tắc II, actor không tồn tại). Cột "Human quyết định" là mức ưu tiên cuối cùng do Human chốt. Mức: Must, Should, Could, Won't (Current Release).

**Prompt đã dùng**

```text
Bạn là Senior Business Analyst. Dựa trên Requirement Package (BusinessProblem.md, BusinessRules.md,
UserStories.md, AcceptanceCriteria.md, RequirementReview.md) và mức P1 đến P4 trong
specs/001-waiting-list/spec.md, hãy đề xuất mức độ ưu tiên cho từng User Story US-01 đến US-12 theo
phương pháp MoSCoW. Khi đánh giá, xem xét: Business Value; mức độ cần thiết đối với luồng nghiệp vụ
chính; phụ thuộc giữa các User Stories; rủi ro nếu không triển khai; khả năng tận dụng API/Service
hiện có (context/boi-canh-chung/05-api.md); độ phức tạp triển khai (ước tính). Không đưa ra quyết
định cuối cùng. Giải thích ngắn gọn lý do cho từng mức ưu tiên và nêu rõ những trường hợp cần Human
xem xét.
```

---

## 1. Đánh giá theo tiêu chí (AI đề xuất)

| Story | Mức trong spec | Business Value | Cần cho luồng chính | Phụ thuộc | Rủi ro nếu không triển khai | Tận dụng API / Service hiện có | Độ phức tạp (ước tính) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| US-01 Thêm vào danh sách chờ | P1 | Cao | Bắt buộc | Không | Không có ứng viên, toàn bộ tính năng không chạy | Dữ liệu bệnh nhân, chuyên khoa, bác sĩ (HT-API-05, HT-API-06); phân quyền theo vai trò (HT-BR-03) | Thấp - Trung bình (bảng mới; giới hạn D-20 khi thêm đồng thời) |
| US-02 Nhận đề xuất | P1 | Rất cao | Bắt buộc | US-01 | Mất giá trị cốt lõi; nhân viên vẫn gọi điện thủ công | Gắn sau luồng hủy (HT-API-16) và mở lại slot (HT-API-11), không đổi hợp đồng | Cao (lọc 6 điều kiện, thứ tự chọn, lead time, múi giờ, tính duy nhất) |
| US-03 Chấp nhận đề xuất | P1 | Rất cao | Bắt buộc | US-02 | Đề xuất không thành lịch hẹn, slot vẫn trống | Cùng ngữ nghĩa đặt lịch (HT-BR-06, HT-BR-07); lịch tạo ra đi qua xác nhận (HT-API-15) và danh sách lịch (HT-API-13, HT-API-14) | Cao (giao dịch nguyên tử, tranh chấp đồng thời theo D-18) |
| US-04 Từ chối / không phản hồi | P2 | Cao | Bắt buộc để chuỗi đề xuất tiếp tục | US-02 | Mỗi slot tối đa một đề xuất pending (BR-05): người không phản hồi chặn mọi đề xuất kế tiếp cho slot đó | Không có tác vụ nền để tái sử dụng (`01` §4) | Trung bình - Cao (tác vụ quét định kỳ, đồng thời với chấp nhận, slot đã bị giữ theo D-34) |
| US-05 Theo dõi danh sách chờ | P3 | Trung bình | Không | US-01, US-02 | Nhân viên không biết slot nào đang được đề xuất cho ai | Danh sách lịch hẹn (HT-API-14) cho lịch đã chấp nhận | Thấp |
| US-06 Gỡ khỏi danh sách chờ | P4 | Trung bình | Không | US-01 | Người không còn nhu cầu vẫn nhận đề xuất, mỗi lượt chậm tối đa 15 phút | Không | Trung bình: theo D-29, gỡ mục chờ đang có đề xuất phải chuyển đề xuất `superseded` và xét người kế tiếp (AC-6.3) |
| US-07 Bệnh nhân tự đăng ký | Ngoài spec | Trung bình | Không | US-01 | Nhân viên vẫn nhập tay mọi mục chờ | Không | Trung bình (quyền mới, ai gán mức ưu tiên) |
| US-08 SMS, email, push | Ngoài spec | Trung bình | Không | US-02 | Bệnh nhân không mở ứng dụng sẽ bỏ lỡ đề xuất | Không có hạ tầng thông báo | Cao (dịch vụ ngoài, dependency mới) |
| US-09 Nhân viên đổi lịch trực tiếp | Ngoài spec | Trung bình | Không | Không | Đổi lịch vẫn phải hủy rồi đặt lại | Không có đổi lịch; staff không đặt lịch thay bệnh nhân (HT-BR-03) | Cao |
| US-10 Thông báo cho bác sĩ | Ngoài spec | Thấp | Không | US-03 | Thấp | Bác sĩ không đăng nhập | Cao (vai trò mới) |
| US-11 Màn hình quản trị cấu hình | Ngoài spec | Thấp | Không | Không | Thấp; thời hạn đã cấu hình được mà không sửa mã nguồn | Không có Admin | Trung bình |
| US-12 Lịch sử đề xuất cho nhân viên | Ngoài spec | Thấp - Trung bình | Không | US-04 | Thấp | Không | Thấp |

## 2. Prioritized Backlog

| User Story | AI đề xuất | Human quyết định | Lý do |
| --- | --- | --- | --- |
| US-01 Nhân viên đưa bệnh nhân vào danh sách chờ | Must | Must | P1; đầu vào bắt buộc của mọi story; thay danh sách chờ đang nằm ngoài hệ thống (P-05). Theo R-07, phần xem các mục chờ `active` thuộc story này |
| US-02 Bệnh nhân nhận đề xuất khi slot trống | Must | Must | P1; giá trị cốt lõi của tính năng (G-01, G-02); không có story này thì không có tự động hóa |
| US-03 Bệnh nhân chấp nhận đề xuất | Must | Must | P1; đề xuất chỉ có giá trị khi thành lịch hẹn (G-04); chứa xử lý tranh chấp slot đã chốt ở D-18 |
| US-04 Từ chối hoặc không phản hồi thì chuyển người kế tiếp | Must | Must | AI lưu ý: spec xếp P2 vì US-01 đến US-03 đã tạo giá trị khi người đầu tiên chấp nhận, nhưng theo Business Value vẫn đề xuất Must vì BR-05 khiến người không phản hồi chặn slot. Human đồng ý: thiếu US-04 thì yêu cầu gốc "từ chối hoặc không phản hồi thì chuyển người kế tiếp" không được đáp ứng |
| US-05 Nhân viên theo dõi danh sách chờ và trạng thái đề xuất | Should | Should | P3; giảm việc gọi điện kiểm tra (G-03) nhưng không chặn luồng chính của bệnh nhân; nhờ ranh giới R-07, cắt story này không làm US-01 mất khả năng kiểm chứng |
| US-06 Nhân viên gỡ bệnh nhân khỏi danh sách chờ | Could | Could | AI xếp Could theo P4 và giá trị trung bình. Human đồng ý sau khi xem lại: người không còn nhu cầu vẫn từ chối được (US-04) hoặc để hết hạn, slot tự chuyển người kế tiếp, nên tác động chỉ là chậm tối đa 15 phút mỗi lượt; bệnh nhân đã tự đặt lịch vẫn bị loại khỏi slot trùng giờ theo BR-03 (d) (D-28, hạn chế R-25). D-29 làm thao tác gỡ chạm vào luồng đề xuất (chuyển `superseded`, xét người kế tiếp), tăng phạm vi kiểm thử đồng thời; thời gian MVP dành cho bốn story Must |
| US-07 Bệnh nhân tự đăng ký vào danh sách chờ | Should | **Won't** | **Human khác AI.** AI có D-19 trong đầu vào nhưng vẫn xếp Should theo Business Value: giảm việc nhập tay của nhân viên và tăng chủ động cho bệnh nhân. Human giữ quyết định đã ghi D-19 (Won't): mức ưu tiên y tế phải do nhân viên đánh giá (D-02); tiêu chí lâm sàng còn Open (Q-07); nếu bệnh nhân tự vào, thứ tự chọn (BR-04) mất căn cứ và rủi ro Fairness tăng |
| US-08 Nhận đề xuất qua SMS, email, push | Won't | Won't | AI loại vì cần dependency mới, vi phạm Nguyên tắc II (ràng buộc cứng); cùng hướng với D-07 (kênh trong ứng dụng) |
| US-09 Nhân viên đổi lịch trực tiếp sang slot khác | Could | **Won't** | **Human khác AI.** AI có D-23 trong đầu vào nhưng vẫn xếp Could vì tên chức năng có "Rescheduling" và giá trị trung bình. Human giữ quyết định đã ghi D-23 (Won't): hệ thống chưa có đổi lịch (HT-GAP-21), nhân viên không đặt lịch thay bệnh nhân (HT-BR-03); phiên bản này chỉ lấp slot trống qua đề xuất |
| US-10 Bác sĩ nhận thông báo | Won't | Won't | Bác sĩ không phải actor của hệ thống (`01` §2), là ràng buộc cứng; thông báo cho bác sĩ: Won't (D-23, HT-GAP-21) |
| US-11 Quản trị viên cấu hình trên màn hình quản trị | Won't | Won't | Không có vai trò Admin (D-23), là ràng buộc cứng; thời hạn đã cấu hình được mà không sửa mã nguồn (D-01); thứ tự chọn đã chốt (D-03) |
| US-12 Nhân viên xem lịch sử đề xuất từ chối / hết hạn | Could | **Won't** | **Human khác AI.** AI có D-13 trong đầu vào nhưng vẫn xếp Could vì độ phức tạp thấp. Human giữ quyết định đã ghi D-13: ngoài phạm vi phiên bản này; MVP chỉ hiển thị đề xuất pending hiện tại (AC-5.3) |

**Danh sách Must Have cho MVP:** US-01, US-02, US-03, US-04. Should: US-05. Could: US-06. Won't (Current Release): US-07 đến US-12.

**Khác biệt AI và Human:** 3 trên 12 story (US-07, US-09, US-12). Cả ba là story AI chấm theo giá trị nghiệp vụ dù đã có quyết định phạm vi trong đầu vào; Human giữ các quyết định đã ghi với stakeholder (D-19, D-23, D-13).

## 3. Câu hỏi thảo luận

| Câu hỏi | Trả lời |
| --- | --- |
| AI và Human có lựa chọn mức ưu tiên khác nhau không? | Có. 3 trên 12 story: US-07 (Should -> Won't), US-09 (Could -> Won't), US-12 (Could -> Won't). 9 story còn lại giống nhau, gồm cả 4 story Must. |
| Nếu có, nguyên nhân khác biệt là gì? | Không phải do thiếu thông tin: AI có D-13, D-19, D-23 trong đầu vào. Khác biệt nằm ở cách cân nặng nhẹ các tiêu chí. AI chấm từng story theo Business Value và mức P của spec, coi quyết định phạm vi là một yếu tố cân nhắc; chỉ ràng buộc cứng (Nguyên tắc II, actor không tồn tại) mới làm AI loại story. Human coi quyết định đã thống nhất với stakeholder là ràng buộc của bản phát hành, và cân nhắc trách nhiệm giải trình: ai chịu trách nhiệm đánh giá mức ưu tiên y tế (D-02), phạm vi đã cam kết với PO (D-23), và năng lực có hạn của MVP. |
| Quyết định ưu tiên nào phụ thuộc vào giá trị nghiệp vụ mà AI khó tự xác định? | (1) US-07: ai được quyền xác định mức ưu tiên y tế là câu hỏi về trách nhiệm chuyên môn và pháp lý, không suy ra được từ tài liệu. (2) US-04 là Must dù spec xếp P2: giá trị của việc chuyển người kế tiếp phụ thuộc tần suất bệnh nhân không phản hồi, là số liệu vận hành hệ thống chưa có (Q-28). (3) US-06: tần suất bệnh nhân bỏ nhu cầu cũng là số liệu vận hành chưa có, nên chỉ Human ước lượng được tác động khi giữ ở Could. |
| Có User Story nào AI đánh giá cao nhưng nhóm cho rằng chưa nên triển khai không? | Có: US-07 (bệnh nhân tự đăng ký vào danh sách chờ), AI xếp Should, Human quyết định Won't (D-19) vì mức ưu tiên y tế phải do nhân viên gán và tiêu chí lâm sàng chưa có (Q-07). Tương tự ở mức thấp hơn: US-09 đổi lịch trực tiếp (D-23). |

---

## 4. Human checkpoint

Đề bài yêu cầu: "Human phải xem xét và quyết định mức ưu tiên cuối cùng".

| Câu hỏi checkpoint | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Human đã xem xét đề xuất của AI cho từng User Story | Đạt | Rà soát đủ 12 story với 6 tiêu chí ở mục 1 và mức P của spec. |
| Mức ưu tiên cuối cùng do Human quyết định | Đạt | Giữ 9 đề xuất của AI; sửa 3 (US-07, US-09, US-12), mỗi thay đổi có lý do và nguồn quyết định ở mục 2. Mức MoSCoW không được chốt trước bước này. |
| Danh sách Must đủ cho luồng chính và khớp phạm vi | Đạt | US-01 đến US-04 tạo đủ luồng: thêm vào danh sách chờ, đề xuất, chấp nhận, từ chối hoặc hết hạn rồi chuyển người kế tiếp; khớp In Scope của Canvas. US-02, US-03, US-04 có AC đã phê duyệt (Bước 4); US-01 dùng AC-1.1 đến AC-1.7 của `spec.md`. |
| Các trường hợp AI nêu cần Human xem xét đã được xử lý | Đạt | AI nêu 4 trường hợp: US-04 (P2 trong spec nhưng đề xuất Must), US-06 (D-29 làm phạm vi gỡ mục chờ lớn hơn ước tính), US-07 (giá trị cao nhưng có D-19), US-09 (tên chức năng có "Rescheduling" nhưng có D-23). Cả 4 đã có quyết định ở mục 2. |
| Backlog sẵn sàng làm đầu vào cho Activity 2 | Đạt | Prioritized Requirement Package gồm 6 file trong `requirement-context/`. Điều kiện còn lại: Q-36, Q-37 chuyển Security and Reliability Review (Activity 2), Human quyết định tại đó trước `/speckit-tasks`; Q-07, Q-28 còn Open nhưng không chặn MVP; R-24 đến R-26 là hạn chế đã biết (`RequirementReview.md` mục 2). |
