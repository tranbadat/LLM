# Business Rules và Requirement Clarification - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 1 - Bước 2: Requirement Clarification |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `BusinessProblem.md` (Bước 1: Business Context, Canvas, giả định A-01 đến A-11) |
| Bước kế tiếp | `UserStories.md` (Bước 3) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `BusinessProblem.md` | Business Context, Canvas, danh sách giả định A-01 đến A-11 |
| 2 | Đề bài WB-2: Activity 1 Bước 2 | Mẫu Clarification Log, danh sách khía cạnh cần làm rõ |
| 3 | `context/yeu-cau-chuc-nang-moi.md` | Yêu cầu thô |
| 4 | `context/boi-canh-chung/02-quy-tac-nghiep-vu.md` | Luật hiện có HT-BR-01 đến HT-BR-16 |
| 5 | `context/boi-canh-chung/08-khoang-trong.md`, `09-truy-vet.md` | HT-GAP liên quan, mức bảo vệ của test |
| 6 | `context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` | Nguyên tắc VI: mọi luật có mã và nguồn quyết định |
| 7 | `specs/001-waiting-list/spec.md` (câu hỏi mở OQ-01 đến OQ-09, mục Clarifications của ba vòng `/speckit-clarify` thuộc Activity 1) | Câu hỏi Q-29 đến Q-37 bổ sung sau Bước 2 |
| 8 | Quyết định của Human D-01 đến D-23, D-25 đến D-31, D-34 | Cột "Câu trả lời / Quyết định" |

**Quy ước mã**

| Mã | Nghĩa |
| --- | --- |
| `HT-BR-xx`, `HT-GAP-xx`, `HT-API-xx` | Luật, khoảng trống, endpoint của hệ thống hiện tại (`context/boi-canh-chung/`) |
| `Q-xx` | Câu hỏi làm rõ (AI đề xuất, Human rà soát) |
| `D-xx` | Quyết định của Human (học viên, đóng vai đại diện stakeholder) |
| `BR-xx` | Business Rule của chức năng mới, chỉ cấp cho câu hỏi đã Answered |

**Prompt đã dùng**

```text
Bạn là một Senior Business Analyst. Task Goal: làm rõ các yêu cầu còn thiếu của chức năng Dynamic
Appointment Rescheduling & Waiting List Management trước khi xây dựng User Stories. Đọc
bai-nop/day2/requirement-context/BusinessProblem.md (đặc biệt mục 1.6 giả định A-01 đến A-11),
context/boi-canh-chung/02-quy-tac-nghiep-vu.md và 08-khoang-trong.md. Hãy: (1) phân tích Business
Context; (2) xác định các Information Gaps còn tồn tại; (3) đề xuất câu hỏi cần làm rõ với
stakeholder, bao phủ: quy tắc chọn bệnh nhân, quyền và trách nhiệm actor, phản hồi của bệnh nhân,
thời gian chờ phản hồi, nhiều bệnh nhân cùng mức ưu tiên, nhiều khung giờ cùng khả dụng, xung đột
lịch, thông báo, ngoại lệ, quyền riêng tư và bảo mật, tiêu chí thành công. Với mỗi câu: thiếu thông
tin gì, vì sao quan trọng, stakeholder nào xác nhận. Không đề xuất giải pháp, không sinh User Story,
không giả định Business Rule chưa được xác nhận. Không coi luật nào trong đề bài là "luật hiện có"
nếu 08-khoang-trong.md cho thấy code không có. Output: Requirement Clarification Log theo mẫu
ID | Thông tin còn thiếu | Câu hỏi cần làm rõ | Vì sao quan trọng | Stakeholder | Câu trả lời / Quyết định | Status.
```

---

## 1. Luật hiện có (không được mâu thuẫn)

Nguồn: `context/boi-canh-chung/02-quy-tac-nghiep-vu.md` (luật có chủ ý, có trong code và được xác nhận bằng tài liệu, test hoặc chú thích). Cột "Liên quan" chỉ ra BR mới chạm vào luật hiện có.

| Mã | Nội dung ngắn | Nguồn (code) | Liên quan |
| --- | --- | --- | --- |
| HT-BR-01 | Đăng nhập demo bằng email và mật khẩu; email không phân biệt hoa thường | `authService.js:16-29` | - |
| HT-BR-02 | Mọi endpoint (trừ `/health`, `GET /api/demo-users`, `POST /api/demo-login`) cần header `X-Demo-User-Id` | `authService.js:31-44`, `demoAuth.js` | Endpoint mới cũng tuân theo |
| HT-BR-03 | Phân quyền theo vai trò `patient` / `staff`; sai vai trò -> 403; staff không đặt lịch được | `requireRole.js`, `appointmentService.js:62-64` | BR-02, BR-14 |
| HT-BR-04 | API không trả mật khẩu | `userRepository.js:3`, `authService.js:5-10` | - |
| HT-BR-05 | Chỉ đặt được slot `available`; slot đã đặt -> 409; không tồn tại -> 404 | `appointmentService.js:8, 15-17` | BR-10 |
| HT-BR-06 | Đặt thành công: lịch hẹn `booked` và slot `booked` trong cùng giao dịch | `appointmentService.js:9, 14-25` | BR-07 |
| HT-BR-07 | Một slot chỉ có một lịch hẹn đang hoạt động (khóa dòng và partial unique index) | `slotRepository.js:64-70`, `migrate.js:53-55` | BR-05, BR-07, BR-10 |
| HT-BR-08 | Đặt đồng thời một slot: đúng một thành công, còn lại 409 | HT-BR-05, HT-BR-07 | BR-10 |
| HT-BR-09 | Hủy lịch: patient chỉ lịch của mình, staff mọi lịch; `cancelled` là trạng thái cuối; slot về `available` trong cùng giao dịch | `appointmentService.js:54-80` | BR-01 |
| HT-BR-10 | Chỉ staff xác nhận; chỉ `booked` -> `confirmed` | `appointmentRepository.js:82-88` | BR-07 |
| HT-BR-11 | Patient chỉ thấy lịch của mình (mới nhất trước); staff thấy mọi lịch | `appointmentRepository.js:3-29, 36-49` | BR-11, BR-14 |
| HT-BR-12 | Danh sách cho patient chỉ gồm slot `available` từ hôm nay | `slotRepository.js:25-27, 39-47` | BR-12 |
| HT-BR-13 | Tìm bác sĩ theo chuyên khoa và/hoặc tên | `doctorRepository.js:7-32` | - |
| HT-BR-14 | Thêm slot: bắt buộc 4 trường; slot mới luôn `available` | `slotService.js:18-26` | BR-13 |
| HT-BR-15 | Sửa slot; không mở lại slot đang có lịch hẹn hoạt động (409) | `slotService.js:6-12, 28-49` | BR-01 |
| HT-BR-16 | Staff chặn giờ: đặt slot `booked` mà không có lịch hẹn | `slotService.js:28-49`, `staff.js:101-104` | BR-01 |

**Không thuộc luật hiện có** (đề bài WB-2 nêu nhưng code không có): "một bệnh nhân không được đặt hai lịch trùng giờ" (HT-GAP-03); "lịch đã xác nhận phải thông báo cho bác sĩ", "nhân viên có thể đổi lịch" (HT-GAP-21). Chi tiết đối chiếu ở `BusinessProblem.md` mục 2.

---

## 2. Requirement Clarification Log

Cột "Thông tin còn thiếu", "Câu hỏi cần làm rõ" và "Vì sao quan trọng" do AI đề xuất; câu có ghi "(Human bổ sung)" do Human thêm khi rà soát. Cột "Câu trả lời / Quyết định" do Human ghi, kèm mã `D-xx`. **Answered** = đã có quyết định; **Open** = chưa có quyết định, không được dùng làm luật.

Nguồn gốc câu hỏi: Q-01 đến Q-28 lập ở Bước 2 và trả lời ở vòng `/speckit-clarify` thứ nhất (D-01 đến D-23, D-25). Q-29 đến Q-34 là câu hỏi mở AI ghi trong `spec.md` khi chạy `/speckit-specify` (OQ-01, OQ-03, OQ-04, OQ-06, OQ-08, OQ-09); Human trả lời ở vòng `/speckit-clarify` thứ hai sau Requirement Review (D-26 đến D-31). Q-35 do AI phát hiện khi review ở Bước 5 (R-27), Human trả lời ở vòng thứ ba (D-34). Q-36, Q-37 là OQ-05, OQ-07, còn Open ở Activity 1.

Stakeholder: **Medical Staff** = nhân viên điều phối (đại diện nghiệp vụ); **PO** = Ban quản lý bệnh viện (Product Owner); **Hội đồng chuyên môn** = bác sĩ phụ trách chuyên môn; **Software Architect**.

| ID | Thông tin còn thiếu | Câu hỏi cần làm rõ | Vì sao quan trọng | Stakeholder | Câu trả lời / Quyết định | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Q-01 | Phạm vi "Rescheduling" chưa rõ; hệ thống chưa có đổi lịch (HT-GAP-21) (Human bổ sung) | Phiên bản này có gồm đổi lịch trực tiếp (nhân viên chuyển lịch hẹn sang slot khác) và bác sĩ đổi lịch hàng loạt không? | Tên chức năng gợi ý một chức năng chưa tồn tại; quyết định phạm vi phát hành | PO | Không. Phiên bản này chỉ lấp slot trống qua đề xuất; đổi lịch trực tiếp, bác sĩ đổi lịch hàng loạt: Won't (current release) (D-23) | Answered |
| Q-02 | Chưa rõ "slot trở nên khả dụng" gồm trường hợp nào; hủy được cả lịch `confirmed` (HT-GAP-19) (Human bổ sung) | Trường hợp nào kích hoạt việc tìm bệnh nhân: hủy lịch `booked`, hủy lịch `confirmed`, nhân viên mở lại slot, slot mới tạo, dữ liệu seed? | Quyết định khi nào hệ thống tự hành động; phạm vi rộng hơn dự tính nếu mọi slot trống đều kích hoạt | Medical Staff, PO | Chỉ khi slot về trống do hủy một lịch hẹn đang hoạt động (`booked` hoặc `confirmed`) hoặc do nhân viên mở lại slot; slot mới tạo và seed không kích hoạt (D-05) | Answered |
| Q-03 | Chưa rõ thang mức ưu tiên y tế và người gán | Có bao nhiêu mức ưu tiên y tế; ai gán, gán khi nào? | Là tiêu chí chọn chính; quyết định ai được khám trước | Medical Staff | 3 mức urgent > high > normal; nhân viên gán khi thêm bệnh nhân vào danh sách chờ (D-02) | Answered |
| Q-04 | Chưa rõ cách kết hợp các tiêu chí chọn | Ưu tiên y tế, thời gian chờ, sự phù hợp chuyên khoa / bác sĩ kết hợp theo thứ tự nào; có chọn ngẫu nhiên hoặc FIFO thuần không? | Kết quả chọn phải xác định và giải thích được; AI không được tự đặt thứ tự (Nguyên tắc VI) | Medical Staff | Sự phù hợp là điều kiện lọc (Q-06); xếp hạng theo mức ưu tiên giảm dần, rồi thời điểm vào danh sách chờ tăng dần, rồi id mục chờ tăng dần; không ngẫu nhiên, không FIFO thuần (D-03, D-04) | Answered |
| Q-05 | Chưa rõ quy tắc khi nhiều bệnh nhân cùng mức ưu tiên | Nếu nhiều bệnh nhân cùng mức ưu tiên thì ưu tiên theo tiêu chí nào; nếu trùng cả thời điểm vào danh sách chờ? | Thiếu quy tắc hòa thì kết quả không kiểm thử được và dễ bị coi là thiếu công bằng | Medical Staff | Ai vào danh sách chờ sớm hơn được xét trước; trùng nữa thì id mục chờ nhỏ hơn trước (D-03) | Answered |
| Q-06 | Chưa rõ "phù hợp chuyên khoa / bác sĩ" | Thế nào là ứng viên phù hợp với một slot; mục chờ có được chỉ định bác sĩ cụ thể không? | Mời sai chuyên khoa hoặc sai bác sĩ làm lãng phí lượt đề xuất và gây phiền cho bệnh nhân | Medical Staff | Cùng chuyên khoa với slot; nếu mục chờ chỉ định bác sĩ cụ thể thì slot phải của đúng bác sĩ đó (D-04) | Answered |
| Q-07 | Chưa có tiêu chí lâm sàng để phân loại urgent / high / normal | Căn cứ chuyên môn nào để nhân viên chọn mức ưu tiên; ai ban hành và cập nhật tiêu chí này? | Phân loại không nhất quán làm sai thứ tự khám, ảnh hưởng an toàn người bệnh và công bằng | Hội đồng chuyên môn, PO | Chưa có quyết định. Chờ Hội đồng chuyên môn trả lời | Open |
| Q-08 | Chưa rõ ai đưa bệnh nhân vào danh sách chờ | Nhân viên thêm, bệnh nhân tự đăng ký, hay cả hai? | Quyết định quyền của actor và ai chịu trách nhiệm đánh giá mức ưu tiên | Medical Staff, PO | Chỉ nhân viên thêm trong MVP; bệnh nhân tự đăng ký vào danh sách chờ: Won't (current release) (D-19) | Answered |
| Q-09 | Chưa rõ giới hạn số mục chờ mỗi bệnh nhân | Một bệnh nhân được có bao nhiêu mục chờ đang hoạt động cùng lúc? | Tránh một bệnh nhân chiếm nhiều lượt đề xuất và trùng dữ liệu | Medical Staff | Tối đa một mục chờ đang hoạt động cho mỗi chuyên khoa (D-20) | Answered |
| Q-10 | Đề bài nêu actor Admin và vai trò bác sĩ; hệ thống chỉ có `patient`, `staff` (`01` §2, HT-GAP-21) | Bác sĩ và Admin có thao tác gì trong chức năng mới; actor nào làm gì? | Story cho actor không tồn tại sẽ không triển khai được | PO | Chỉ hai vai trò: patient xem và phản hồi đề xuất của mình, staff quản lý danh sách chờ và xem trạng thái đề xuất (D-19, D-22); vai trò Admin, đăng nhập cho bác sĩ: Won't (D-23) | Answered |
| Q-11 | Chưa rõ kết quả khi bệnh nhân chấp nhận | Chấp nhận đề xuất tạo ra gì: lịch hẹn ở trạng thái nào, có cần nhân viên xác nhận, mục chờ ra sao? | Quyết định trạng thái của lịch hẹn, slot, mục chờ, đề xuất và quan hệ với luồng xác nhận hiện có | Medical Staff | Cùng lúc (tất cả hoặc không gì): tạo lịch hẹn `booked` (chờ nhân viên xác nhận như luồng hiện có), slot -> `booked`, mục chờ -> `fulfilled`, đề xuất -> `accepted` (D-17) | Answered |
| Q-12 | Chưa rõ hệ quả khi bệnh nhân từ chối | Từ chối thì xét ai tiếp; bệnh nhân có bị gỡ khỏi danh sách chờ; có được đề xuất lại slot đó? | Bệnh nhân từ chối không nên mất chỗ; slot cần chuyển nhanh cho người khác | Medical Staff | Đề xuất -> `declined`, xét người kế tiếp; bệnh nhân vẫn ở danh sách chờ nhưng không được đề xuất lại đúng slot đó (D-08) | Answered |
| Q-13 | "X phút" chưa có giá trị | Thời hạn phản hồi là bao nhiêu phút; có thay đổi được không? | Quyết định tốc độ lấp slot và thời gian bệnh nhân có để cân nhắc | Medical Staff, PO | 15 phút, thay đổi được bằng cấu hình mà không sửa mã nguồn (D-01) | Answered |
| Q-14 | Chưa rõ xử lý khi bệnh nhân không phản hồi | Hết thời hạn mà không phản hồi thì sao; độ trễ xử lý chấp nhận được là bao nhiêu? | Thiếu quy tắc thì slot bị giữ vô thời hạn bởi người không phản hồi | Medical Staff | Đề xuất tự hết hiệu lực (`expired`) trong tối đa 60 giây sau hạn, xét người kế tiếp; không đề xuất lại slot đó cho bệnh nhân này (D-09, D-12) | Answered |
| Q-15 | Chưa rõ thời gian tối thiểu trước giờ khám (Human bổ sung) | Slot sắp bắt đầu có còn được đề xuất không; tối thiểu bao lâu trước giờ khám? | Bệnh nhân không kịp đến khám; slot sát giờ nên để đặt trực tiếp | Medical Staff | Không tạo đề xuất nếu slot bắt đầu trong vòng dưới 30 phút kể từ thời điểm xét (D-10) | Answered |
| Q-16 | Server và DB chạy UTC, giờ slot không kèm múi giờ (HT-GAP-23) (Human bổ sung) | Dùng múi giờ nào cho hạn phản hồi, lead time, so trùng giờ; giờ slot nhân viên nhập là giờ gì? | Mọi phép tính thời gian có thể lệch 7 giờ | PO, Software Architect | Asia/Ho_Chi_Minh (UTC+7) cho mọi phép tính thời gian; giờ slot do nhân viên nhập hiểu là giờ địa phương (D-21) | Answered |
| Q-17 | Chưa rõ khi nhiều slot cùng trống | Nhiều slot trống cùng lúc thì xử lý thế nào; một slot có được gửi đề xuất cho nhiều người cùng lúc không? | Tránh một slot mời nhiều người hoặc một bệnh nhân giữ nhiều slot | Medical Staff | Mỗi slot về trống là một sự kiện kích hoạt riêng (D-05) và tại một thời điểm có tối đa một đề xuất pending (D-16). Một mục chờ chỉ giữ một đề xuất pending (D-25) và không nhận đề xuất trùng giờ (D-15), nên slot sau được xét cho người kế tiếp. Phần chưa được hỏi: slot nào trong số các slot cùng trống được đề xuất cho bệnh nhân đứng đầu (phụ thuộc thứ tự sự kiện) là Cần xác nhận; slot bị bỏ qua không được xét lại cho tới sự kiện kích hoạt sau, Human chấp nhận là hạn chế đã biết (R-24 ở `RequirementReview.md`) | Answered |
| Q-18 | Chưa rõ khi một mục chờ nhận nhiều đề xuất pending cho các slot không trùng giờ | Bệnh nhân giữ nhiều đề xuất pending từ cùng một mục chờ: chấp nhận một đề xuất thì các đề xuất còn lại xử lý thế nào; có giới hạn số đề xuất pending mỗi bệnh nhân không? | Một nhu cầu khám có thể sinh hai lịch hẹn | Medical Staff, PO | Mỗi mục chờ tại một thời điểm có tối đa một đề xuất pending; mục chờ đang giữ đề xuất không được xét cho slot khác cho tới khi đề xuất đó kết thúc. Khi chấp nhận, không còn đề xuất pending nào khác của cùng mục chờ (D-25) | Answered |
| Q-19 | Đề bài nói có luật "không đặt hai lịch trùng giờ", code không có (HT-GAP-03) | Ứng viên đã có lịch hẹn đang hoạt động trùng giờ với slot thì xử lý thế nào; luồng đặt trực tiếp có thêm kiểm tra này không? | Mời người đã có lịch trùng giờ làm lãng phí lượt đề xuất; luật đề bài nêu không có trong hệ thống | Medical Staff, PO | Bỏ qua ứng viên đó, xét người kế tiếp (D-06). Đây là luật mới, chỉ áp dụng cho luồng đề xuất; luồng đặt trực tiếp giữ nguyên (D-18, Nguyên tắc I) | Answered |
| Q-20 | Chưa rõ khi ứng viên đang giữ đề xuất pending trùng giờ | Bệnh nhân đang giữ một đề xuất pending trùng giờ với slot mới có được nhận thêm đề xuất không? | Một bệnh nhân có thể chấp nhận hai đề xuất trùng giờ | Medical Staff | Không tạo đề xuất mới cho bệnh nhân đó (D-15) | Answered |
| Q-21 | Chưa rõ khi slot bị đặt trực tiếp lúc đề xuất đang chờ | Trong lúc đề xuất pending, slot có bị giữ không; người khác đặt trực tiếp hoặc hai yêu cầu cùng lúc thì ai được slot? | Quyết định mức công bằng cho người đang chờ và việc có phải đổi luồng đặt lịch đang chạy hay không | Medical Staff, PO, Software Architect | Slot vẫn trống và đặt trực tiếp được, luồng đặt hiện có không đổi; ai giữ slot trước thắng, khi đồng thời đúng một bên giữ được slot; đề xuất còn lại -> `superseded`, bệnh nhân thấy "khung giờ không còn khả dụng". Trade-off Fairness đã được Human chấp nhận (D-18) | Answered |
| Q-22 | Hệ thống chưa có thông báo (`01` §4) | Thông báo đề xuất qua kênh nào: trong ứng dụng, SMS, email, push? | Kênh ngoài cần dịch vụ và dependency mới; quyết định cách bệnh nhân biết có đề xuất | PO | Trong ứng dụng: bệnh nhân tự mở danh sách đề xuất của mình để xem; không SMS, email, push (D-07) | Answered |
| Q-23 | "Thông báo đầy đủ cho tất cả các bên" chưa rõ gồm ai | Ngoài bệnh nhân, ai cần được thông báo hoặc theo dõi; nhân viên có cần lịch sử từ chối / hết hạn? | Yêu cầu thô "thông báo đầy đủ" chưa đo được | Medical Staff, PO | Nhân viên xem danh sách chờ và trạng thái đề xuất (D-22); lịch sử từ chối / hết hạn cho nhân viên: ngoài phạm vi (D-13); thông báo cho bác sĩ: Won't (D-23) | Answered |
| Q-24 | Chưa rõ cách hiển thị đề xuất cho bệnh nhân | Có cần trạng thái đã đọc / chưa đọc; danh sách đề xuất sắp xếp thế nào? | Ảnh hưởng trải nghiệm và phạm vi giao diện | Medical Staff, PO | Không làm trạng thái đã đọc / chưa đọc; danh sách đề xuất sắp xếp mới nhất trước (D-14) | Answered |
| Q-25 | Chưa rõ ngoại lệ khi hết ứng viên | Danh sách chờ rỗng, mọi người đã từ chối / hết hạn hoặc không còn ứng viên hợp lệ thì slot ra sao? | Tránh slot bị khóa hoặc bị xử lý lặp vô hạn khi không còn ai | Medical Staff | Slot giữ `available` bình thường, không làm gì thêm (D-11) | Answered |
| Q-26 | Chưa rõ quyền xem dữ liệu; xác thực demo giả mạo được (HT-GAP-12) | Bệnh nhân và nhân viên được xem, phản hồi những gì? | Dữ liệu y tế nhạy cảm; một bệnh nhân giả danh có thể lấy slot của người khác | PO, Software Architect | Chỉ bệnh nhân sở hữu mới xem và phản hồi được đề xuất của mình; bệnh nhân không thấy danh sách chờ hay thông tin bệnh nhân khác; nhân viên xem danh sách chờ và trạng thái đề xuất (D-22) | Answered |
| Q-27 | Chưa rõ cam kết thời gian | Có SLA cho việc bệnh nhân nhận đề xuất và xử lý hết hạn không? | Success Criteria phải đo được; ảnh hưởng kỳ vọng của bệnh nhân | PO | Không cam kết SLA cứng; bệnh nhân thấy đề xuất ở lần mở danh sách đề xuất kế tiếp; đề xuất quá hạn được xử lý trong tối đa 60 giây (D-12) | Answered |
| Q-28 | Chưa có mục tiêu số và số liệu nền cho KPI nghiệp vụ; hệ thống không có nhật ký thao tác (`01` §4) | Tỷ lệ slot được lấp lại và thời gian điều phối mục tiêu là bao nhiêu; baseline lấy từ đâu? | Không có mục tiêu thì không đánh giá được Business Goal | PO | Chưa có quyết định. Chờ Ban quản lý bệnh viện cung cấp | Open |
| Q-29 | Hình thức khám của lịch hẹn tạo khi chấp nhận đề xuất (AI ghi khi `/speckit-specify`, OQ-01) | Lịch hẹn tạo từ đề xuất có hình thức khám nào và ai chọn? | Lịch hẹn bắt buộc có hình thức khám (HT-ENT-06); hệ thống hiện đổi âm thầm giá trị lạ (HT-GAP-09) | PO, Medical Staff | Bệnh nhân bắt buộc chọn trực tiếp (`in_person`) hoặc online khi chấp nhận; thiếu hoặc giá trị khác bị từ chối với thông báo tiếng Việt, không đổi âm thầm (D-26) | Answered |
| Q-30 | Kiểm tra trùng giờ lúc chấp nhận (AI ghi khi `/speckit-specify`, OQ-03) | Có kiểm tra lại luật trùng giờ tại thời điểm chấp nhận không? | Bệnh nhân có thể tự đặt lịch trùng giờ sau khi nhận đề xuất, rồi có hai lịch trùng giờ | Medical Staff, PO | Có. Nếu bệnh nhân đã có lịch hẹn đang hoạt động trùng giờ thì từ chối chấp nhận với thông báo tiếng Việt; đề xuất giữ nguyên cho tới khi bệnh nhân từ chối hoặc hết hạn (D-27) | Answered |
| Q-31 | Mục chờ khi bệnh nhân tự đặt lịch trực tiếp (AI ghi khi `/speckit-specify`, OQ-04) | Bệnh nhân tự đặt lịch trực tiếp có tự động đóng mục chờ không? | Bệnh nhân đã có lịch vẫn có thể nhận đề xuất cho cùng nhu cầu | Medical Staff | Không trong MVP; BR-03 (d) vẫn loại bệnh nhân khỏi slot trùng giờ; nhân viên gỡ mục chờ thủ công nếu cần (D-28) | Answered |
| Q-32 | Gỡ mục chờ đang có đề xuất (AI ghi khi `/speckit-specify`, OQ-06) | Nhân viên gỡ một mục chờ đang có đề xuất pending thì đề xuất xử lý thế nào? | Ảnh hưởng trạng thái đề xuất và việc slot có được chuyển cho người kế tiếp | Medical Staff | Đề xuất chuyển `superseded` và người kế tiếp được xét cho slot đó (D-29) | Answered |
| Q-33 | Sửa mục chờ sau khi thêm (AI ghi khi `/speckit-specify`, OQ-08) | Nhân viên có sửa được mức ưu tiên hoặc bác sĩ chỉ định của mục chờ không? | Mức ưu tiên có thể đổi theo tình trạng bệnh; sửa sẽ đổi thứ tự chọn | Medical Staff, Hội đồng chuyên môn | Không trong MVP; ghi nhận là hạn chế đã biết, cân nhắc ở phiên bản sau (D-30) | Answered |
| Q-34 | Định nghĩa trùng giờ (AI ghi khi `/speckit-specify`, OQ-09) | Thế nào là "trùng giờ"; hai slot nối tiếp có trùng không? | Quyết định ai bị loại theo BR-03 (d), (f) và khi chấp nhận | Medical Staff | Hai khoảng [giờ bắt đầu, giờ kết thúc) cùng ngày giao nhau; chạm mép (08:00-08:30 và 08:30-09:00) không tính là trùng; so theo giờ Asia/Ho_Chi_Minh (D-31) | Answered |
| Q-35 | Đề xuất có slot đã bị đặt trực tiếp (AI phát hiện khi review ở Bước 5, R-27) | Đề xuất đang chờ mà slot đã bị người khác đặt trực tiếp thì xử lý thế nào, kể cả khi bệnh nhân từ chối hoặc để hết hạn? | Nếu không quy định, hệ thống có thể xét người kế tiếp cho một slot đã có chủ và bệnh nhân giữ một đề xuất vô nghĩa | Medical Staff, PO | Đề xuất chuyển `superseded` khi hệ thống phát hiện (chậm nhất 60 giây, hoặc ngay khi bệnh nhân chấp nhận hoặc từ chối); không xét người kế tiếp vì slot đã có chủ; từ chối hoặc hết hạn lúc đó không tạo đề xuất mới; đề xuất vẫn hiển thị "Khung giờ không còn khả dụng", không còn thao tác phản hồi; mục chờ giữ `active` (D-34) | Answered |
| Q-36 | Khoảng giá trị hợp lệ của thời hạn phản hồi (OQ-05) | Nếu thời hạn cấu hình lớn hơn lead time 30 phút thì sao; giá trị nào hợp lệ? | Hạn phản hồi có thể vượt giờ bắt đầu khám | PO, Software Architect | Chưa có quyết định ở Activity 1. Chuyển Activity 2 Bước 5.1 (Security and Reliability Review), Human quyết định tại đó | Open |
| Q-37 | Khôi phục khi việc xét đề xuất gặp lỗi (OQ-07) | Việc xét đề xuất gặp lỗi sau khi hủy hoặc mở lại đã hoàn tất thì khôi phục thế nào? | Slot trống có thể không được đề xuất cho tới sự kiện kích hoạt sau | PO, Software Architect | Chưa có quyết định ở Activity 1. Chuyển Activity 2 Bước 5.1 (Security and Reliability Review), Human quyết định tại đó | Open |

**Tổng hợp:** 37 câu hỏi, 33 Answered, 4 Open (Q-07, Q-28, Q-36, Q-37).

### 2.1 Độ bao phủ khía cạnh cần làm rõ

| Khía cạnh (đề bài Bước 2) | Câu hỏi | Vì sao quan trọng |
| --- | --- | --- |
| Quy tắc lựa chọn bệnh nhân | Q-03, Q-04, Q-06, Q-07 | Thứ tự chọn quyết định tính công bằng; không được tự đặt (Nguyên tắc VI) |
| Quyền và trách nhiệm của actor | Q-08, Q-09, Q-10, Q-31, Q-32, Q-33 | Hệ thống chỉ có 2 vai trò; đề bài nêu Admin và bác sĩ |
| Phản hồi của bệnh nhân | Q-11, Q-12, Q-29 | Quyết định trạng thái lịch hẹn, slot, mục chờ, đề xuất |
| Thời gian chờ phản hồi | Q-13, Q-14, Q-36 | Quyết định tốc độ lấp slot và cơ chế hết hạn |
| Nhiều bệnh nhân cùng mức ưu tiên | Q-05 | Kết quả chọn phải xác định, kiểm thử được |
| Nhiều khung giờ cùng khả dụng | Q-17, Q-18 | Tránh một slot mời nhiều người hoặc một bệnh nhân giữ nhiều slot |
| Xung đột lịch | Q-19, Q-20, Q-21, Q-30, Q-34, Q-35 | Luật trùng giờ chưa có trong code (HT-GAP-03); tranh chấp slot với luồng đặt trực tiếp |
| Thông báo | Q-22, Q-23, Q-24 | Hệ thống chưa có thông báo dưới mọi hình thức |
| Ngoại lệ | Q-15, Q-25, Q-37 | Slot sát giờ khám; hết ứng viên; lỗi khi xét đề xuất |
| Quyền riêng tư và bảo mật | Q-26 | Dữ liệu y tế; xác thực demo giả mạo được (HT-GAP-12) |
| Tiêu chí đánh giá thành công | Q-27, Q-28 | Success Criteria trong Canvas phải đo được |
| Bổ sung: múi giờ | Q-16 | Server UTC, tính thời gian có thể lệch 7 giờ (HT-GAP-23) |
| Bổ sung: lead time | Q-15 | Không có khái niệm "quá sát giờ" để tái sử dụng (HT-GAP-04) |
| Bổ sung: phạm vi kích hoạt | Q-02 | Hủy được cả lịch `confirmed` (HT-GAP-19); slot mới tạo và seed |
| Bổ sung: phạm vi Rescheduling | Q-01, Q-10 | Đề bài mô tả đổi lịch như chức năng có sẵn, code không có (HT-GAP-21) |

---

## 3. Business Rules đã xác nhận cho chức năng mới

AI tổng hợp từ các câu Answered, Human xác nhận. Mỗi luật có mã cố định và nguồn quyết định (Nguyên tắc VI). Câu Open (Q-07, Q-28, Q-36, Q-37) **không** được cấp mã BR. Cột "Quy tắc" viết bằng ngôn ngữ nghiệp vụ; cơ chế hiện thực (endpoint, biến cấu hình, khóa, chỉ mục, tầng xử lý) chỉ ghi ở cột "Ghi chú thiết kế" để chuyển sang Activity 2, không phải một phần của luật.

| Mã | Quy tắc | Nguồn quyết định | Stakeholder xác nhận | Quan hệ HT-BR / HT-GAP | Ghi chú thiết kế (chuyển Activity 2) |
| --- | --- | --- | --- | --- | --- |
| BR-01 | Kích hoạt: chỉ chọn ứng viên khi slot trở về trống do hủy một lịch hẹn đang hoạt động (`booked` hoặc `confirmed`) hoặc do nhân viên mở lại slot | D-05 / Q-02 | Medical Staff, PO | Dựa trên HT-BR-09, HT-BR-15, HT-BR-16; HT-GAP-19, HT-GAP-10 | Xét đề xuất sau khi thao tác hủy (HT-API-16) hoặc mở lại (HT-API-11) đã hoàn tất, không đổi kết quả của thao tác đó |
| BR-02 | Chỉ nhân viên thêm bệnh nhân vào danh sách chờ và gán mức ưu tiên urgent > high > normal; mỗi bệnh nhân tối đa một mục chờ đang hoạt động cho mỗi chuyên khoa. Nhân viên gỡ được mục chờ; gỡ mục chờ đang có đề xuất thì đề xuất hết hiệu lực (`superseded`) và người kế tiếp được xét (D-29). Bệnh nhân tự đặt lịch trực tiếp không tự đóng mục chờ (D-28). Không sửa mức ưu tiên hoặc bác sĩ chỉ định trong MVP (D-30) | D-02, D-19, D-20; làm rõ bởi D-28, D-29, D-30 / Q-03, Q-08, Q-09, Q-31, Q-32, Q-33 | Medical Staff, PO | Mở rộng HT-BR-03 | Giới hạn một mục chờ đang hoạt động phải đúng cả khi hai yêu cầu thêm đồng thời |
| BR-03 | Lọc ứng viên, giữ mục chờ thỏa đủ: (a) mục chờ đang hoạt động; (b) cùng chuyên khoa với slot; (c) đúng bác sĩ nếu mục chờ có chỉ định; (d) bệnh nhân không có lịch hẹn hoạt động trùng giờ với slot, trong đó trùng giờ là hai khoảng [giờ bắt đầu, giờ kết thúc) cùng ngày giao nhau, chạm mép không tính là trùng (D-31); (e) chưa từ chối hoặc để hết hạn đề xuất của chính slot đó; (f) không đang giữ đề xuất pending trùng giờ | D-04, D-06, D-08, D-09, D-15; làm rõ bởi D-28, D-31 / Q-06, Q-12, Q-14, Q-19, Q-20, Q-31, Q-34 | Medical Staff | (d) là luật MỚI, hệ thống hiện tại không có (HT-GAP-03); slot chồng giờ do thiếu kiểm tra (HT-GAP-05) | Truy vấn chọn ứng viên cần chỉ mục mới (HT-GAP-15) |
| BR-04 | Thứ tự chọn: mức ưu tiên giảm dần -> thời điểm vào danh sách chờ tăng dần -> id mục chờ tăng dần; không ngẫu nhiên, không FIFO thuần | D-03 / Q-04, Q-05 | Medical Staff | - | - |
| BR-05 | Tính duy nhất của đề xuất pending: mỗi slot tối đa một đề xuất pending, và mỗi mục chờ tối đa một đề xuất pending | D-16 / Q-17, D-25 / Q-18 | Medical Staff, PO | Tương tự HT-BR-07 cho đề xuất | Phải đúng cả khi các sự kiện kích hoạt hoặc lượt kiểm tra hết hạn xảy ra đồng thời |
| BR-06 | Hạn phản hồi 15 phút, thay đổi được bằng cấu hình mà không sửa mã nguồn; thời điểm tính theo giờ Asia/Ho_Chi_Minh | D-01, D-21 / Q-13, Q-16 | Medical Staff, PO, Software Architect | HT-GAP-23 | Biến môi trường `OFFER_TTL_MINUTES`; khoảng giá trị hợp lệ còn Open (Q-36) |
| BR-07 | Chấp nhận đề xuất: bệnh nhân bắt buộc chọn hình thức khám trực tiếp hoặc online (D-26); nếu bệnh nhân đã có lịch hẹn hoạt động trùng giờ thì từ chối chấp nhận, đề xuất giữ nguyên (D-27); nếu hợp lệ thì cùng lúc tạo lịch hẹn `booked` (chờ nhân viên xác nhận như luồng hiện có), slot -> `booked`, mục chờ -> `fulfilled`, đề xuất -> `accepted`, hoặc không thay đổi gì | D-17; làm rõ bởi D-26, D-27 / Q-11, Q-29, Q-30 | Medical Staff | Tuân theo HT-BR-06, HT-BR-07, HT-BR-10; tránh lặp HT-GAP-09 | Một giao dịch nguyên tử |
| BR-08 | Từ chối đề xuất: đề xuất -> `declined`, xét ứng viên kế tiếp; bệnh nhân vẫn ở danh sách chờ nhưng không được đề xuất lại đúng slot đó | D-08 / Q-12 | Medical Staff | - | - |
| BR-09 | Hết hạn đề xuất: đề xuất quá hạn tự hết hiệu lực (`expired`) trong tối đa 60 giây sau hạn, xét ứng viên kế tiếp; không đề xuất lại slot đó cho bệnh nhân này | D-09, D-12 / Q-14, Q-27 | Medical Staff, PO | Hệ thống chưa có tác vụ nền (`01` §4) | Tác vụ quét định kỳ |
| BR-10 | Slot vẫn trống và đặt trực tiếp được khi có đề xuất pending; luồng đặt trực tiếp không đổi; ai giữ slot trước thì thắng, khi đồng thời đúng một bên giữ được slot. Đề xuất còn lại hết hiệu lực (`superseded`), bệnh nhân thấy "Khung giờ không còn khả dụng". Nếu slot đã bị đặt trực tiếp, đề xuất chuyển `superseded` khi hệ thống phát hiện (chậm nhất 60 giây, hoặc ngay khi bệnh nhân chấp nhận hoặc từ chối), không xét người kế tiếp; từ chối hoặc hết hạn lúc đó không tạo đề xuất mới (D-34). Rủi ro Fairness đã được Human chấp nhận | D-18; làm rõ bởi D-29, D-34 / Q-21, Q-32, Q-35 | Medical Staff, PO, Software Architect | Giữ HT-BR-05, HT-BR-07, HT-BR-08; HT-GAP-10 | Khóa dòng slot và partial unique index `one_active_appointment_per_slot` (HT-BR-07); phát hiện slot đã bị giữ ở lượt quét định kỳ |
| BR-11 | Thông báo trong ứng dụng: bệnh nhân tự xem danh sách đề xuất của mình, mới nhất trước; không SMS, email, thông báo đẩy; không trạng thái đã đọc | D-07, D-14 / Q-22, Q-24 | PO | Hệ thống chưa có thông báo (HT-GAP-21); cùng kiểu sắp xếp HT-BR-11 | Endpoint mới `GET /api/my-offers`, giao diện làm mới định kỳ (polling) |
| BR-12 | Hết ứng viên hợp lệ: slot giữ `available` bình thường, không làm gì thêm | D-11 / Q-25 | Medical Staff | Slot tiếp tục hiển thị theo HT-BR-12 | - |
| BR-13 | Slot mới tạo và dữ liệu seed không kích hoạt việc chọn ứng viên | D-05 / Q-02 | Medical Staff, PO | HT-BR-14; HT-GAP-01, HT-GAP-02 | - |
| BR-14 | Quyền sở hữu và riêng tư: chỉ bệnh nhân sở hữu mới xem và phản hồi được đề xuất của mình; bệnh nhân không thấy danh sách chờ hay thông tin bệnh nhân khác; nhân viên xem danh sách chờ và trạng thái đề xuất | D-22 / Q-10, Q-26 | PO, Software Architect | Mở rộng HT-BR-03, HT-BR-11; HT-GAP-12 | Kiểm quyền sở hữu ở tầng service, không dựa vào định danh do client gửi, vì xác thực demo giả mạo được |
| BR-15 | Không tạo đề xuất mới cho bệnh nhân đang giữ một đề xuất pending trùng giờ với slot (trùng BR-03 (f), giữ mã riêng để truy vết; trùng giờ theo định nghĩa ở BR-03 (d)) | D-15; làm rõ bởi D-31 / Q-20, Q-34 | Medical Staff | - | - |
| BR-16 | Lead time: không tạo đề xuất nếu slot bắt đầu trong vòng dưới 30 phút kể từ thời điểm xét; giờ slot hiểu là giờ địa phương Asia/Ho_Chi_Minh | D-10, D-21 / Q-15, Q-16 | Medical Staff, PO | HT-GAP-04, HT-GAP-23 | So ngày giờ slot (không kèm múi giờ) với thời điểm hiện tại quy đổi Asia/Ho_Chi_Minh |

**Trạng thái dùng thống nhất:** đề xuất `pending` -> `accepted` / `declined` / `expired` / `superseded`; mục chờ `active` -> `fulfilled` / `removed` (`removed` = nhân viên gỡ khỏi danh sách chờ; mức ưu tiên của story tương ứng chốt ở `PrioritizedBacklog.md`).

### 3.1 Kiểm tra không mâu thuẫn với luật hiện có

| BR mới | Luật hiện có liên quan | Kết luận |
| --- | --- | --- |
| BR-10 | HT-BR-05, HT-BR-07, HT-BR-08 | Không mâu thuẫn: slot vẫn `available`, luồng đặt và mã lỗi 409 giữ nguyên; tranh chấp xử lý bằng cơ chế khóa hiện có |
| BR-03 (d) | HT-BR-05, HT-GAP-03 | Không mâu thuẫn: luật mới chỉ lọc ứng viên và kiểm tra khi chấp nhận đề xuất (BR-07), không thêm kiểm tra vào luồng đặt trực tiếp |
| BR-07 | HT-BR-06, HT-BR-10 | Không mâu thuẫn: lịch hẹn tạo ra ở `booked`, staff vẫn xác nhận như hiện tại |
| BR-01 | HT-BR-15, HT-BR-16 | Không mâu thuẫn: chỉ slot không còn lịch hoạt động mới mở lại được, nên kích hoạt "mở lại" chỉ áp dụng cho slot đã bị chặn giờ |
| BR-02, BR-14 | HT-BR-03 | Không mâu thuẫn: vẫn 2 vai trò; quyền mới chỉ thêm, không đổi quyền cũ |

---

## 4. Human checkpoint

- **Review và hoàn thiện Requirement Clarification Log:** Human rà soát toàn bộ câu hỏi; sửa câu chữ để mỗi câu chỉ hỏi một vấn đề; gắn nguồn HT-GAP cho các câu có căn cứ từ hệ thống; thêm cột "Vì sao quan trọng" cho từng câu; xác nhận cột "Câu trả lời / Quyết định" chỉ lấy từ quyết định D-01 đến D-23, D-25 đến D-31, D-34, không có câu trả lời suy diễn. Các câu trả lời được viết bằng ngôn ngữ nghiệp vụ; chi tiết cơ chế chuyển sang cột "Ghi chú thiết kế" của mục 3.
- **Bổ sung câu hỏi còn thiếu, loại bỏ câu không phù hợp:** Human bổ sung Q-01 (phạm vi Rescheduling, HT-GAP-21), Q-02 (phạm vi kích hoạt, HT-GAP-19), Q-15 (lead time), Q-16 (múi giờ, HT-GAP-23). Loại bỏ 3 câu nháp của AI (chưa cấp mã): "Luật không đặt trùng giờ hiện có áp dụng cho đề xuất thế nào?" (tiền đề sai theo HT-GAP-03, thay bằng Q-19); "Bác sĩ có duyệt đề xuất trước khi gửi không?" (bác sĩ không đăng nhập, đã bao trong Q-10); "Admin cấu hình X phút trên màn hình quản trị?" (không có Admin, thay bằng Q-13). Các câu AI bổ sung sau: Q-18 (AI phát hiện khi lập log ở Bước 2), Q-29 đến Q-34 (AI ghi thành câu hỏi mở trong `spec.md` khi chạy `/speckit-specify`), Q-35 (AI phát hiện khi review ở Bước 5).
- **Xác định stakeholder và thu thập Answer / Decision:** Bài làm cá nhân, Human (học viên) đóng vai đại diện Medical Staff, PO và Software Architect, trả lời 33 câu bằng D-01 đến D-23, D-25 đến D-31 và D-34. Q-18 là khoảng trống thật do AI phát hiện: D-15 chỉ chặn đề xuất trùng giờ, D-17 không nêu đề xuất còn lại của cùng mục chờ, nên một mục chờ có thể sinh hai lịch hẹn; Human bổ sung quyết định D-25. Câu nào không có nguồn quyết định thì giữ Open theo Nguyên tắc VI, không tự chọn phương án: Q-07 (Hội đồng chuyên môn), Q-28 (Ban quản lý bệnh viện), Q-36 và Q-37 (chuyển Activity 2, Security and Reliability Review).
- **Cập nhật log và chuyển sang bước xây dựng User Stories:** Ở cuối Bước 2, log có 28 câu (26 Answered, 2 Open) và Human phê duyệt chuyển sang Bước 3 với điều kiện story phụ thuộc Q-07 hoặc Q-28 phải đánh dấu Open Question. Log được cập nhật hai lần sau đó: sau vòng `/speckit-clarify` thứ hai (Q-29 đến Q-34, D-26 đến D-31; Q-36, Q-37 Open) và thứ ba (Q-35, D-34). Trạng thái hiện tại: 37 câu, 33 Answered, 4 Open; 16 Business Rule BR-01 đến BR-16 có mã và nguồn; mục 3.1 xác nhận không mâu thuẫn HT-BR.
