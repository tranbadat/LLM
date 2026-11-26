# Acceptance Criteria - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 1 - Bước 4: Xây dựng Acceptance Criteria |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `UserStories.md` (Bước 3: User Story Backlog US-01 đến US-06 đã phê duyệt) |
| Bước kế tiếp | `RequirementReview.md` (Bước 5) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `UserStories.md` | Backlog đã phê duyệt, phụ thuộc giữa các story |
| 2 | `BusinessRules.md` | Business Rule BR-01 đến BR-16 đã xác nhận; Open Q-07, Q-28 |
| 3 | `specs/001-waiting-list/spec.md` (sau ba vòng `/speckit-clarify`) | Acceptance Scenarios AC-2.1 đến AC-2.17, AC-3.1 đến AC-3.12, AC-4.1 đến AC-4.10 (Given-When-Then); FR-018, FR-026 đến FR-032; quyết định D-26 đến D-31, D-34; câu hỏi mở OQ-05, OQ-07 (Q-36, Q-37), còn Open tại thời điểm Activity 1 |
| 4 | `context/boi-canh-chung/02-quy-tac-nghiep-vu.md`, `08-khoang-trong.md` | HT-BR-07, HT-BR-08 (đặt đồng thời), HT-GAP-03, HT-GAP-19, HT-GAP-23 |
| 5 | Đề bài WB-2: Activity 1 Bước 4 | Mẫu bảng AC, các loại tình huống bắt buộc, Human checkpoint |

**Quy ước:** Mã AC giữ theo `spec.md` (`AC-x.y`, x là số story) để truy vết với Spec-Kit và với test ở các bước sau; mẫu AC-01 đến AC-05 của đề bài ánh xạ sang loại tình huống ở cột thứ hai. Mỗi Then ghi Business Rule trong ngoặc. Nhãn **Open Question** hoặc **Assumption** đánh dấu AC còn phụ thuộc điểm chưa chốt. Ví dụ dùng dữ liệu mẫu hiện có: bệnh nhân An, Linh, Huy, Nhi, Nam; bác sĩ Hùng và Tuấn (Tim mạch); "slot S" là khung giờ của bác sĩ Hùng bắt đầu sau thời điểm xét hơn 30 phút theo giờ Asia/Ho_Chi_Minh, trừ khi AC nêu khác.

**Prompt đã dùng**

```text
Bạn là Senior Business Analyst. Dựa trên User Story US-02, US-03, US-04 (UserStories.md) và các
Business Rules đã được xác nhận (BusinessRules.md, BR-01 đến BR-16), hãy xây dựng Acceptance
Criteria theo định dạng Given - When - Then. Đối chiếu và tái sử dụng Acceptance Scenarios trong
specs/001-waiting-list/spec.md (giữ mã AC-x.y). Yêu cầu: bao phủ Happy Path; có ít nhất 01
Alternative Flow; có ít nhất 01 Exception; bao gồm trường hợp bệnh nhân từ chối, bệnh nhân không
phản hồi trong thời gian quy định (15 phút), khung giờ khám không còn khả dụng, dữ liệu không hợp
lệ; mỗi Then phải quan sát và kiểm thử được (trạng thái, thông báo, số lượng). Chỉ sử dụng các
Business Rules đã được xác nhận. Những nội dung chưa rõ phải được đánh dấu "Open Question", không
tự suy diễn. Output: bảng AC ID | Loại tình huống | Given | When | Then cho từng User Story.
```

---

## 1. Chọn 3 User Stories quan trọng nhất (AI đề xuất, Human xác nhận)

| Story | Chọn | Lý do |
| --- | :---: | --- |
| US-02 Nhận đề xuất khi slot trống | Có | Giá trị cốt lõi (G-01, G-02); chứa điểm kích hoạt, lọc và xếp hạng ứng viên, trùng giờ, lead time, múi giờ; rủi ro cao nhất về tính đúng của việc chọn người |
| US-03 Chấp nhận đề xuất | Có | Điểm kết thúc của luồng chính (đề xuất thành lịch hẹn, G-04); là nơi xảy ra tình huống "khung giờ không còn khả dụng", tranh chấp đồng thời với luồng đặt trực tiếp (D-18) và kiểm tra dữ liệu đầu vào của bệnh nhân (hình thức khám, D-26) |
| US-04 Từ chối hoặc không phản hồi | Có | Chứa hai tình huống đề bài bắt buộc: bệnh nhân từ chối và không phản hồi trong 15 phút (D-01); quyết định slot có được chuyển cho người kế tiếp hay bị bỏ trống |
| US-01 Thêm vào danh sách chờ | Không | Mức P1 trong spec nhưng là thao tác nhập dữ liệu có kiểm tra đơn giản, không chứa các tình huống bắt buộc của đề bài; AC-1.1 đến AC-1.7 đã có trong `spec.md` và vẫn có hiệu lực |
| US-05, US-06 | Không | Mức ưu tiên AI đề xuất trong spec thấp hơn (P3, P4); không chứa các tình huống bắt buộc của đề bài. Mức MoSCoW chốt ở Bước 6 |

Ba story được chọn ghép thành luồng đầu cuối: slot trống -> đề xuất -> phản hồi -> lịch hẹn hoặc người kế tiếp.

## 2. Acceptance Criteria

### 2.1 User Story ID: US-02 - Bệnh nhân nhận đề xuất khi một khung giờ trở nên khả dụng

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-2.1 | Happy Path | Slot S có lịch hẹn `booked` của Linh; An có mục chờ `active` ở Tim mạch mức `urgent`, là ứng viên hợp lệ duy nhất | Linh hủy lịch hẹn thành công | Hệ thống tạo đúng một đề xuất `pending` cho An gắn với S, hạn phản hồi bằng thời điểm tạo cộng 15 phút; S vẫn `available`; ở lần mở hoặc làm mới danh sách đề xuất kế tiếp, An thấy đề xuất với bác sĩ, chuyên khoa, ngày giờ khám, trạng thái và hạn phản hồi (BR-01, BR-05, BR-06, BR-10, BR-11). **Assumption:** An tự mở danh sách đề xuất, không có thông báo đẩy (D-07, D-12) |
| AC-2.2 | Alternative Flow (mở lại slot) | S đang bị nhân viên chặn giờ (`booked`, không có lịch hẹn); An là ứng viên hợp lệ | Nhân viên mở lại S | Một đề xuất `pending` cho S được tạo cho An như AC-2.1 (BR-01) |
| AC-2.3 | Alternative Flow (hủy lịch đã xác nhận) | Lịch hẹn ở S đã được nhân viên xác nhận (`confirmed`); An là ứng viên hợp lệ | Lịch hẹn đó bị hủy (bởi bệnh nhân hoặc nhân viên) | Đề xuất được tạo như với lịch `booked` ở AC-2.1 (BR-01; HT-GAP-19) |
| AC-2.4 | Alternative Flow (thứ tự chọn) | Ba mục chờ hợp lệ ở Tim mạch: Huy `normal` vào lúc 07:00, Nhi `high` vào lúc 09:00, Nam `high` vào lúc 08:00 | S trở nên khả dụng | Đề xuất được gửi cho Nam (mức cao nhất, vào sớm nhất trong cùng mức); nếu hai mục cùng mức và cùng thời điểm vào thì mục có mã nhỏ hơn được chọn (BR-04) |
| AC-2.5 | Alternative Flow (phù hợp chuyên khoa, bác sĩ) | An (`urgent`) chờ Tim mạch có chỉ định bác sĩ Tuấn; Nhi (`urgent`) chờ Da liễu; Huy (`normal`) chờ Tim mạch không chỉ định bác sĩ | S (bác sĩ Hùng, Tim mạch) trở nên khả dụng | An và Nhi bị bỏ qua, đề xuất được gửi cho Huy (BR-03 b, c) |
| AC-2.6 | Conflict (trùng giờ với lịch hẹn) | An (`urgent`) đã có một lịch hẹn đang hoạt động ở bác sĩ khác trùng giờ với S; Huy (`normal`) là ứng viên hợp lệ | S trở nên khả dụng | An bị bỏ qua (mục chờ của An vẫn `active`), đề xuất được gửi cho Huy (BR-03 d; luật mới, HT-GAP-03). Trùng giờ theo định nghĩa khoảng nửa mở (D-31, FR-031) |
| AC-2.7 | Conflict (đang giữ đề xuất trùng giờ) | An có mục chờ `active` ở Tim mạch và Da liễu; qua mục Da liễu đang giữ một đề xuất `pending` cho slot T (Da liễu) trùng giờ với S | S trở nên khả dụng | Mục Tim mạch của An không nhận đề xuất cho S, người kế tiếp theo thứ tự được xét (BR-03 f, BR-15; D-31) |
| AC-2.8 | Exception (lead time) | S bắt đầu sau 20 phút kể từ thời điểm xét (giờ Asia/Ho_Chi_Minh) | Lịch hẹn ở S bị hủy | Không có đề xuất nào được tạo, S giữ `available` để đặt trực tiếp; nếu S bắt đầu sau đúng 30 phút hoặc hơn thì đề xuất được tạo bình thường (BR-16) |
| AC-2.9 | Exception (không kích hoạt) | Có ứng viên hợp lệ ở Tim mạch | Nhân viên tạo một slot mới cho bác sĩ Hùng, hoặc dữ liệu mẫu được nạp, hoặc nhân viên chỉ đổi giờ một slot đang `available` | Không có đề xuất nào được tạo, vì chỉ hủy lịch hẹn đang hoạt động hoặc mở lại slot mới là sự kiện kích hoạt (BR-01) |
| AC-2.10 | Exception (danh sách chờ trống) | Không có mục chờ `active` nào phù hợp với S | Lịch hẹn ở S bị hủy | Thao tác hủy trả kết quả như hiện tại, không có đề xuất nào được tạo, S giữ `available` (BR-12) |
| AC-2.11 | Khung giờ không còn khả dụng (một đề xuất mỗi slot) | S đang `available` và có một đề xuất `pending` còn hạn cho An | Hệ thống nhận thêm yêu cầu xét đề xuất cho S (ví dụ hai lời gọi xét S được xử lý đồng thời) | S không có đề xuất `pending` thứ hai và đề xuất của An không đổi. Nếu trong lúc đó S bị đặt trực tiếp thì đề xuất của An không giữ `pending` mà chuyển `superseded` theo FR-032 (AC-4.9) (BR-05, BR-10; D-34) |
| AC-2.12 | Exception (lỗi khi xét đề xuất) | Việc xét đề xuất gặp lỗi sau khi thao tác hủy hoặc mở lại đã hoàn tất | Lỗi xảy ra | Thao tác hủy hoặc mở lại vẫn trả kết quả thành công như hiện tại, S vẫn `available`, lỗi được ghi nhận để vận hành điều tra (BR-01; Nguyên tắc I). **Open Question Q-37 (OQ-07):** cơ chế khôi phục tự động; chuyển Activity 2 Bước 5.1 (Security and Reliability Review) |
| AC-2.13 | Exception (quyền riêng tư) | An và Linh đều có đề xuất | An xem danh sách đề xuất | An chỉ thấy đề xuất của chính mình, mới nhất trước, không thấy danh sách chờ, vị trí trong hàng chờ hay thông tin bệnh nhân khác; nhân viên dùng chức năng xem đề xuất dành cho bệnh nhân bị từ chối "Không đủ quyền" (BR-11, BR-14) |
| AC-2.14 | Conflict (một đề xuất mỗi mục chờ) | Mục chờ Tim mạch của An (`urgent`) đang giữ một đề xuất `pending` cho slot T của Tim mạch, T không trùng giờ với S; Huy (`normal`) là ứng viên hợp lệ | S trở nên khả dụng | Mục chờ của An không được xét, đề xuất cho S được gửi cho Huy; sau khi đề xuất cho T kết thúc mà mục chờ của An vẫn `active` (từ chối, hết hạn hoặc `superseded`), mục này lại được xét ở các lần kích hoạt sau (BR-05; D-25) |
| AC-2.15 | Alternative Flow (mục chờ ở chuyên khoa khác) | Mục chờ Tim mạch của An giữ đề xuất `pending` cho slot T; An còn mục chờ `active` ở Da liễu là ứng viên đứng đầu cho slot U của Da liễu, U không trùng giờ với T | U trở nên khả dụng | An nhận một đề xuất `pending` riêng cho U qua mục chờ Da liễu; nếu U trùng giờ với T thì An bị bỏ qua theo BR-03 f (BR-05, BR-03 f, BR-15) |
| AC-2.16 | Conflict (trùng giờ: chạm mép) | An (`urgent`) có lịch hẹn đang hoạt động 08:00-08:30 và S là 08:30-09:00 cùng ngày; Huy (`normal`) cũng là ứng viên hợp lệ | S trở nên khả dụng | An nhận đề xuất cho S vì hai khoảng nửa mở chỉ chạm mép, không trùng; nếu lịch của An là 08:15-08:45 thì An bị bỏ qua và đề xuất được gửi cho Huy (BR-03 d, FR-031; D-31) |
| AC-2.17 | Alternative Flow (đặt trực tiếp không đóng mục chờ) | An có mục chờ `active` ở Tim mạch và tự đặt trực tiếp slot T của Tim mạch | Một slot S khác của Tim mạch trở nên khả dụng | Mục chờ của An vẫn `active` và An vẫn là ứng viên nếu S không trùng giờ với T; nếu S trùng giờ với T thì An bị bỏ qua theo BR-03 d (BR-03 d, FR-028; D-28) |

### 2.2 User Story ID: US-03 - Bệnh nhân chấp nhận đề xuất để có lịch hẹn

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-3.1 | Happy Path | An có đề xuất `pending` còn hạn cho S; S đang `available`; An không có lịch hẹn đang hoạt động trùng giờ với S | An chấp nhận và chọn hình thức khám `in_person` | Trong cùng một thao tác nguyên tử: một lịch hẹn của An ở S được tạo với trạng thái `booked` (chờ nhân viên xác nhận) và hình thức khám `in_person`, S chuyển `booked`, mục chờ của An chuyển `fulfilled`, đề xuất chuyển `accepted`; An thấy lịch mới trong danh sách lịch hẹn của mình; mục chờ đó không còn đề xuất `pending` nào khác (BR-07, BR-05; D-26) |
| AC-3.2 | Conflict (slot không còn khả dụng: đặt trực tiếp) | An có đề xuất `pending` cho S; Linh đã đặt trực tiếp S trước đó | An chấp nhận | Thao tác bị từ chối với thông báo "Khung giờ không còn khả dụng"; đề xuất của An chuyển `superseded`; không có lịch hẹn mới cho An; lịch của Linh không bị ảnh hưởng; mục chờ của An vẫn `active` (BR-10; D-18) |
| AC-3.3 | Conflict (slot không còn khả dụng: nhân viên chặn giờ) | An có đề xuất `pending` cho S; nhân viên đã chặn giờ S | An chấp nhận | Kết quả như AC-3.2 (BR-10) |
| AC-3.4 | Conflict (đồng thời: đặt trực tiếp và chấp nhận) | An có đề xuất `pending` cho S | An chấp nhận và Linh đặt trực tiếp S cùng lúc | Đúng một thao tác thành công và S có đúng một lịch hẹn đang hoạt động; nếu Linh thắng thì An nhận kết quả như AC-3.2; nếu An thắng thì Linh nhận thông báo hiện có "Khung giờ đã được đặt"; không có lỗi hệ thống (BR-10; HT-BR-07, HT-BR-08) |
| AC-3.5 | Exception (chấp nhận lặp đồng thời) | An có đề xuất `pending` cho S | An gửi hai yêu cầu chấp nhận cùng lúc | Chỉ một lịch hẹn được tạo; yêu cầu còn lại bị từ chối vì đề xuất không còn ở trạng thái chờ phản hồi (BR-07) |
| AC-3.6 | Timeout (chấp nhận sau hạn) | Hạn phản hồi của đề xuất của An đã qua, kể cả khi cơ chế quét định kỳ chưa kịp chuyển trạng thái | An chấp nhận | Thao tác bị từ chối với thông báo đề xuất đã hết hạn và không có lịch hẹn nào được tạo (BR-06, BR-09). **Quy tắc suy ra, Human đã xác nhận (FR-018)**: suy từ D-01, D-09 |
| AC-3.7 | Exception (quyền sở hữu) | Đề xuất X thuộc Linh | An chấp nhận hoặc từ chối X | Thao tác bị từ chối với thông báo "Không đủ quyền", không tiết lộ nội dung đề xuất của Linh, X giữ nguyên trạng thái (BR-14) |
| AC-3.8 | Invalid data (không tồn tại hoặc sai trạng thái) | Mã đề xuất không tồn tại hoặc không phải số, hoặc đề xuất đã ở trạng thái `accepted`, `declined`, `expired` hay `superseded` | An chấp nhận | Thao tác bị từ chối với thông báo tiếng Việt tương ứng ("Không tìm thấy đề xuất" hoặc "Đề xuất không còn hiệu lực"), dữ liệu không thay đổi (BR-07) |
| AC-3.9 | Exception (phân quyền) | Nhân viên đã đăng nhập | Nhân viên cố chấp nhận hoặc từ chối một đề xuất thay bệnh nhân | Thao tác bị từ chối "Không đủ quyền" (BR-14) |
| AC-3.10 | Alternative Flow (khám online) | Như AC-3.1 | An chấp nhận và chọn hình thức khám `online` | Kết quả như AC-3.1 và lịch hẹn tạo ra có hình thức khám `online` (BR-07, FR-026; D-26) |
| AC-3.11 | Invalid data (hình thức khám) | An có đề xuất `pending` còn hạn cho S | An chấp nhận mà không chọn hình thức khám, hoặc gửi một giá trị khác `in_person` và `online` | Thao tác bị từ chối với thông báo tiếng Việt chỉ rõ hình thức khám thiếu hoặc không hợp lệ, giá trị không bị đổi âm thầm, không có lịch hẹn nào được tạo và đề xuất giữ `pending` (BR-07, FR-026; D-26) |
| AC-3.12 | Conflict (trùng giờ khi chấp nhận) | An có đề xuất `pending` còn hạn cho S; sau khi nhận đề xuất, An tự đặt trực tiếp một lịch hẹn ở bác sĩ khác trùng giờ với S | An chấp nhận đề xuất cho S | Thao tác bị từ chối với thông báo tiếng Việt cho biết đã có lịch hẹn khác trùng giờ; không có lịch hẹn mới; S giữ `available`; đề xuất giữ `pending` cho tới khi An từ chối hoặc hết hạn, và An vẫn từ chối được đề xuất đó (BR-07, BR-03 d, FR-027; D-27) |

### 2.3 User Story ID: US-04 - Từ chối hoặc không phản hồi thì đề xuất chuyển cho người kế tiếp

| AC ID | Loại tình huống | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-4.1 | Bệnh nhân từ chối (Happy Path của story) | An có đề xuất `pending` cho S; Huy là ứng viên hợp lệ kế tiếp | An từ chối | Nếu S vẫn `available`: đề xuất của An chuyển `declined`; một đề xuất `pending` mới cho S được tạo cho Huy với hạn phản hồi 15 phút tính từ lúc tạo; mục chờ của An vẫn `active` (BR-08). Nếu S đã bị đặt trực tiếp, áp dụng AC-4.9 |
| AC-4.2 | Alternative Flow (không đề xuất lại slot đã từ chối) | An đã từ chối đề xuất cho S | S sau này trở nên khả dụng lần nữa (ví dụ Huy chấp nhận rồi hủy) | An không được đề xuất S lần nữa nhưng vẫn là ứng viên cho các slot phù hợp khác (BR-03 e, BR-08) |
| AC-4.3 | Timeout (không phản hồi trong 15 phút) | An có đề xuất `pending` cho S và không phản hồi | Hạn phản hồi 15 phút trôi qua | Nếu S vẫn `available`: trong vòng tối đa 60 giây sau hạn, đề xuất chuyển `expired`; đề xuất kế tiếp cho S được tạo cho Huy (nếu còn ứng viên và còn đủ lead time); mục chờ của An vẫn `active`; An không được đề xuất lại S (BR-09, BR-03 e; D-01, D-09, D-12). Nếu S đã bị đặt trực tiếp, áp dụng AC-4.9 |
| AC-4.4 | Exception (tất cả từ chối hoặc hết hạn) | Chỉ An và Huy là ứng viên hợp lệ cho S | Cả hai lần lượt từ chối hoặc để hết hạn | Không còn đề xuất `pending` nào cho S, S giữ `available` để đặt trực tiếp (BR-12) |
| AC-4.5 | Exception (lead time khi chuyển người kế tiếp) | An để hết hạn đề xuất cho S khi S chỉ còn 25 phút nữa bắt đầu | Hệ thống xét người kế tiếp | Không có đề xuất mới nào được tạo, S giữ `available` (BR-16) |
| AC-4.6 | Conflict (đồng thời: chấp nhận và hết hạn) | An gửi chấp nhận đúng lúc hạn phản hồi kết thúc trong khi cơ chế quét đang chạy | Hai thao tác xảy ra đồng thời | Đề xuất chỉ có một trạng thái cuối (`accepted` nếu chấp nhận được ghi nhận trước hạn, ngược lại `expired`); không có trường hợp vừa tạo lịch hẹn cho An vừa tạo đề xuất cho người kế tiếp (BR-06, BR-07, BR-09). **Quy tắc suy ra, Human đã xác nhận (FR-018)** như AC-3.6 |
| AC-4.7 | Conflict (hai lượt quét chồng) | Hai lượt quét định kỳ chạy chồng nhau trên cùng một đề xuất quá hạn | Cả hai cùng xử lý | Đề xuất chỉ chuyển `expired` một lần và S có tối đa một đề xuất `pending` mới (BR-05, BR-09) |
| AC-4.8 | Invalid data (sai trạng thái) | Đề xuất của An đã `expired` (hoặc ở một trạng thái cuối khác) | An từ chối | Thao tác bị từ chối với thông báo "Đề xuất không còn hiệu lực" và trạng thái không đổi (BR-08) |
| AC-4.9 | Khung giờ không còn khả dụng (từ chối hoặc hết hạn khi slot đã bị đặt) | An có đề xuất `pending` cho S, Huy là ứng viên hợp lệ kế tiếp, và Linh đã đặt trực tiếp S nhưng hệ thống chưa phát hiện | An từ chối đề xuất, hoặc hạn phản hồi trôi qua và lượt quét chạy | Đề xuất của An chuyển `superseded` (không phải `declined` hay `expired`), không có đề xuất mới nào cho S (Huy không nhận), mục chờ của An vẫn `active`; khi An từ chối, An nhận thông báo "Khung giờ không còn khả dụng". Nếu không có thao tác nào của An, đề xuất chuyển `superseded` chậm nhất ở lượt quét kế tiếp, tối đa 60 giây sau khi S bị đặt (BR-10, FR-032; D-34) |
| AC-4.10 | Khung giờ không còn khả dụng (hiển thị đề xuất bị thay thế) | Đề xuất của An đã `superseded` vì S bị đặt trực tiếp | An mở danh sách đề xuất của mình | Đề xuất vẫn hiển thị với trạng thái "Khung giờ không còn khả dụng" và không có thao tác chấp nhận hay từ chối; nếu An vẫn gửi chấp nhận hoặc từ chối đề xuất đó thì bị từ chối với thông báo "Đề xuất không còn hiệu lực" và trạng thái không đổi (BR-10, BR-11, FR-014, FR-032; D-34) |

**Ghi chú về Activity 2:** AC-4.11 (thời hạn phản hồi cấu hình không hợp lệ thì ứng dụng không khởi động) được bổ sung vào `spec.md` ở Activity 2 (D-33, Security and Reliability Review); AC-2.12 và AC-4.3 của spec cũng được làm rõ thêm tại đó. Bảng trên giữ nội dung đã phê duyệt ở Activity 1.

**Tổng:** 39 Acceptance Criteria (US-02: 17, US-03: 12, US-04: 10), trên tổng số 52 AC của `spec.md` tại thời điểm Activity 1.

## 3. Độ bao phủ tình huống

### 3.1 Theo loại tình huống

| Loại tình huống (đề bài) | Mẫu đề bài | AC |
| --- | --- | --- |
| Happy Path | AC-01 | AC-2.1, AC-3.1, AC-4.1 |
| Alternative Flow | AC-02 | AC-2.2, AC-2.3, AC-2.4, AC-2.5, AC-2.15, AC-2.17, AC-3.10, AC-4.2 |
| Exception | AC-03 | AC-2.8, AC-2.9, AC-2.10, AC-2.12, AC-2.13, AC-3.5, AC-3.7, AC-3.9, AC-4.4, AC-4.5 |
| Bệnh nhân từ chối | - | AC-4.1, AC-4.2, AC-4.4, AC-4.9 |
| Bệnh nhân không phản hồi trong thời gian quy định (Timeout 15 phút, D-01) | AC-04 | AC-4.3, AC-3.6, AC-4.4, AC-4.5, AC-4.6, AC-4.9 |
| Khung giờ không còn khả dụng (Conflict, đề xuất `superseded`, D-18, D-34) | AC-05 | AC-3.2, AC-3.3, AC-3.4, AC-2.11, AC-4.9, AC-4.10 |
| Xung đột khác (trùng giờ, tính duy nhất của đề xuất, thao tác đồng thời) | AC-05 | AC-2.6, AC-2.7, AC-2.14, AC-2.16, AC-3.12, AC-4.6, AC-4.7 |
| Dữ liệu không hợp lệ | - | AC-3.8, AC-3.11, AC-4.8 |

### 3.2 Ma trận bao phủ theo story

Mỗi ô ghi AC bao phủ loại tình huống đó trong story; N/A kèm lý do khi loại tình huống không áp dụng cho story.

| Loại tình huống | US-02 | US-03 | US-04 |
| --- | --- | --- | --- |
| Happy Path | AC-2.1 | AC-3.1 | AC-4.1 |
| Alternative Flow | AC-2.2, AC-2.3, AC-2.4, AC-2.5, AC-2.15, AC-2.17 | AC-3.10 | AC-4.2 |
| Exception | AC-2.8, AC-2.9, AC-2.10, AC-2.12, AC-2.13 | AC-3.5, AC-3.7, AC-3.9 | AC-4.4, AC-4.5 |
| Bệnh nhân từ chối | N/A: story kết thúc khi đề xuất được tạo, chưa có phản hồi; từ chối thuộc US-04 | N/A: story là chấp nhận; việc vẫn từ chối được khi chấp nhận bị chặn được nêu ở AC-3.12 | AC-4.1, AC-4.2, AC-4.4, AC-4.9 |
| Không phản hồi trong thời hạn (Timeout) | N/A: hạn phản hồi bắt đầu từ lúc đề xuất được tạo; AC-2.1 kiểm tra hạn bằng thời điểm tạo cộng 15 phút | AC-3.6 | AC-4.3, AC-4.4, AC-4.5, AC-4.6, AC-4.9 |
| Khung giờ không còn khả dụng | AC-2.11 | AC-3.2, AC-3.3, AC-3.4 | AC-4.9, AC-4.10 |
| Dữ liệu không hợp lệ | N/A: story không có dữ liệu do người dùng nhập; đầu vào mục chờ được kiểm tra ở US-01 (AC-1.5, AC-1.6 trong `spec.md`) | AC-3.8, AC-3.11 | AC-4.8 |
| Xung đột khác | AC-2.6, AC-2.7, AC-2.14, AC-2.16 | AC-3.12 | AC-4.6, AC-4.7 |

## 4. AC phụ thuộc Open Question hoặc Assumption

| AC | Phụ thuộc | Trạng thái | Ảnh hưởng nếu quyết định khác mặc định |
| --- | --- | --- | --- |
| AC-2.1 | Assumption: bệnh nhân tự mở danh sách đề xuất (D-07, D-12) | Đã có quyết định; là giả định về hành vi người dùng | Tỷ lệ đề xuất hết hạn có thể cao (xem R-16 ở `RequirementReview.md`) |
| AC-2.6, AC-2.7, AC-2.15, AC-2.16, AC-3.12 | OQ-09: định nghĩa "trùng giờ" | Đã chốt bằng D-31 (khoảng nửa mở, chạm mép không trùng) | Không |
| AC-2.17 | OQ-04: đặt trực tiếp có đóng mục chờ không | Đã chốt bằng D-28 | Không |
| AC-2.12 | Q-37 (OQ-07): khôi phục khi xét đề xuất gặp lỗi | Open ở Activity 1; chuyển Security and Reliability Review (Activity 2), Human quyết định tại đó | Có thể thêm AC về cơ chế khôi phục |
| AC-3.1, AC-3.10, AC-3.11 | OQ-01: hình thức khám của lịch hẹn tạo ra | Đã chốt bằng D-26 | Không |
| AC-3.12 | OQ-03: kiểm tra lại trùng giờ lúc chấp nhận | Đã chốt bằng D-27 | Không |
| AC-3.6, AC-4.6 | FR-018: phản hồi sau hạn bị từ chối kể cả khi chưa quét (quy tắc suy ra từ D-01, D-09) | Quy tắc suy ra, Human đã xác nhận ở checkpoint (mục 5) | Không |
| AC-4.3 | Q-36 (OQ-05): thời hạn cấu hình lớn hơn lead time | Open ở Activity 1; chuyển Security and Reliability Review (Activity 2), Human quyết định tại đó; không ảnh hưởng với giá trị mặc định 15 phút | Hạn phản hồi có thể vượt giờ bắt đầu khám |
| AC-2.11, AC-4.1, AC-4.3, AC-4.9, AC-4.10 | Q-35: đề xuất có slot đã bị đặt trực tiếp | Đã chốt bằng D-34 | Không |

---

## 5. Human checkpoint

| Câu hỏi checkpoint | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Rà soát và hoàn thiện Acceptance Criteria do AI đề xuất | Đạt, sau khi sửa | Bác bỏ bản nháp AI viết "slot được giữ riêng cho người được đề xuất trong 15 phút" (mâu thuẫn D-18); thay bằng AC-3.2 đến AC-3.4 với trạng thái `superseded`. Sửa AC-2.1 từ "bệnh nhân nhận thông báo ngay" thành "thấy ở lần mở hoặc làm mới danh sách kế tiếp" (D-07, D-12). Sau quyết định D-25 (Q-18), bổ sung AC-2.14, AC-2.15 và vế cuối của AC-3.1. Sau vòng `/speckit-clarify` thứ hai (D-26, D-27, D-28, D-31, do Requirement Review kích hoạt): sửa AC-3.1 (bệnh nhân chọn hình thức khám, điều kiện không có lịch trùng giờ), bổ sung AC-2.16, AC-2.17, AC-3.10, AC-3.11, AC-3.12 và bỏ nhãn Open Question ở các AC liên quan. Sau khoảng trống R-27 do AI review phát hiện (Q-35, D-34): sửa AC-2.11 (đề xuất không giữ `pending` khi slot đã bị đặt trực tiếp), thêm điều kiện "S vẫn `available`" vào AC-4.1, AC-4.3, bổ sung AC-4.9, AC-4.10. Đổi nhãn AC-3.7 thành Exception (quyền sở hữu). |
| Kiểm tra mỗi Acceptance Criteria có thể kiểm thử và quan sát được | Đạt | Mỗi Then nêu giá trị quan sát được: trạng thái (`pending`, `accepted`, `declined`, `expired`, `superseded`, `fulfilled`, `active`), nội dung thông báo, số lượng ("đúng một", "tối đa một"), mốc thời gian (15 phút, 60 giây, 30 phút). Mốc 15 phút kiểm thử bằng cách rút ngắn thời hạn cấu hình (D-01). |
| Loại bỏ các tiêu chí mơ hồ hoặc không đo lường được | Đạt | Loại các cụm của bản nháp AI: "hệ thống phản hồi nhanh", "chọn bệnh nhân phù hợp nhất" (thay bằng thứ tự BR-04, AC-2.4), "xử lý hết hạn kịp thời" (thay bằng "tối đa 60 giây sau hạn", D-12). |
| Kiểm tra sự nhất quán với User Story, Business Rules và Business Goal | Đạt | Mỗi AC dẫn BR; AC-3.1 tạo lịch `booked` chờ nhân viên xác nhận, khớp HT-BR-10; AC-3.4 giữ thông báo hiện có của luồng đặt trực tiếp (HT-BR-08, Nguyên tắc I). Bộ AC phục vụ G-01, G-02, G-04. |
| Đánh dấu các Acceptance Criteria còn phụ thuộc vào Open Question hoặc Assumption | Đạt | Mục 4: còn phụ thuộc Q-37 (AC-2.12), Q-36 (AC-4.3) và Assumption ở AC-2.1; các AC từng phụ thuộc OQ-01, OQ-03, OQ-04, OQ-09 và Q-35 đã được cập nhật theo D-26, D-27, D-28, D-31, D-34. Human xác nhận cách hiểu của FR-018 (AC-3.6, AC-4.6): phản hồi gửi sau hạn là ngoài thời hạn của D-01 nên bị từ chối; đây là hệ quả trực tiếp của BR-06, BR-09, không tạo luật mới. |
| Phê duyệt Acceptance Criteria trước khi chuyển sang Architecture Design | Đã phê duyệt có điều kiện | 39 AC được phê duyệt làm đầu vào cho Activity 2; mỗi story có đủ các loại tình huống áp dụng được (ma trận mục 3.2). Điều kiện: Q-36 (OQ-05) và Q-37 (OQ-07), Open ở Activity 1, chuyển Security and Reliability Review (Activity 2), Human quyết định tại đó trước `/speckit-tasks` (ghi chú của `checklists/requirements.md`); AC-2.12, AC-4.3 được cập nhật nếu quyết định ở đó làm thay đổi hành vi. |
