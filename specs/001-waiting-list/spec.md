# Feature Specification: Quản lý linh hoạt danh sách chờ (Waiting List)

**Feature Branch**: `001-waiting-list` (tên thư mục tính năng của Spec-Kit, không phải tên nhánh git); code của
tính năng nằm trên nhánh git `feature/waitlist` và các nhánh con tách từ đó (ví dụ `feature/waitlist-offer-engine`)

**Created**: 2026-11-25

**Status**: Đã làm rõ (D-01 đến D-54); đã qua `/speckit-analyze` (2026-12-09, chạy lại 2026-12-15 sau Phase 15);
đã hiện thực đủ T001 đến T144 của `tasks.md` (CT-01 ở workshop Day 3, CT-02 đến CT-10 ở Phần B), đã qua code
review (bước 23) và `/speckit-converge` (bước 24, 2026-12-15)

**Input**: User description: "Quản lý linh hoạt danh sách chờ (waiting list) cho MedBook. Hiện hệ thống không có cơ chế nào khi một khung giờ khám trống đột ngột; nhân viên phải gọi/nhắn từng bệnh nhân. Tính năng mới: khi một slot trở nên khả dụng (do hủy lịch hoặc nhân viên mở lại slot), hệ thống tự xác định bệnh nhân phù hợp nhất trong danh sách chờ theo mức ưu tiên y tế, thời gian chờ và sự phù hợp chuyên khoa/bác sĩ; gửi đề xuất cho bệnh nhân; bệnh nhân phản hồi trong X phút; nếu từ chối hoặc không phản hồi thì chuyển sang bệnh nhân kế tiếp; xử lý xung đột lịch; thông báo đầy đủ cho các bên (bệnh nhân, nhân viên). Vai trò: bệnh nhân (patient), nhân viên (staff). Cần ít nhất 3 user story chính + acceptance criteria Given-When-Then (happy path và edge case: danh sách chờ trống, tất cả từ chối, hết hạn, xung đột lịch, hai người cùng nhận). Giữ nguyên mọi hành vi hiện có của MedBook; tuân thủ constitution."

**Người thực hiện**: Trần Bá Đạt - MSSV 20252129M - Cá nhân - IT5433, Day 2 (WB-2)

## Bối cảnh và nguồn quyết định

**Vấn đề**: khi một khung giờ khám (slot) trống đột ngột, MedBook không có cơ chế nào để lấp lại; nhân
viên gọi điện hoặc nhắn tin thủ công cho từng bệnh nhân. Tính năng này tự động chọn bệnh nhân phù hợp
nhất trong danh sách chờ, gửi đề xuất trong ứng dụng, chờ phản hồi có thời hạn và chuyển cho người kế
tiếp khi bị từ chối hoặc không phản hồi.

**Hiện trạng dùng làm nguồn sự thật** (`context/boi-canh-chung/`, suy ngược từ code):

- Chỉ có hai vai trò đăng nhập: bệnh nhân (`patient`) và nhân viên (`staff`). Bác sĩ chỉ là dữ liệu,
  không đăng nhập. Không có Admin.
- Không có danh sách chờ, đề xuất, thông báo dưới bất kỳ hình thức nào, đổi lịch, tác vụ nền.
- Không có luật "một bệnh nhân không đặt hai lịch trùng giờ" (HT-GAP-03): luồng đặt trực tiếp hiện
  cho phép trùng giờ.
- Phần "Hiện trạng hệ thống" của đề bài WB-2 mô tả những thứ hệ thống KHÔNG có (Đổi lịch, Thông báo
  lịch khám, Admin, luật trùng giờ, "lịch đã xác nhận phải thông báo cho bác sĩ", "nhân viên có thể
  đổi lịch", quản lý bệnh nhân/bác sĩ). Đặc tả này không giả định các chức năng đó có sẵn để tái sử
  dụng (HT-GAP-21).
- Máy chủ và cơ sở dữ liệu chạy UTC; ngày giờ slot không kèm múi giờ (HT-GAP-23).

**Quy ước nguồn quyết định** (Nguyên tắc VI của constitution):

- **Human quyết định**: các quyết định `D-xx` do Human (Trần Bá Đạt) đưa ra, ghi ở mục Clarifications.
  Danh mục quy tắc nghiệp vụ `BR-01` đến `BR-16` dựa hoàn toàn trên các quyết định này.
- **AI đề xuất**: nội dung do AI suy ra từ yêu cầu và hiện trạng (cách chia story, mức ưu tiên story,
  kiểm tra dữ liệu đầu vào, chỉ số thành công...), được đánh dấu rõ và chờ Human checkpoint ở bước
  review yêu cầu.
- **Cần xác nhận**: điểm chưa có nguồn quyết định, ghi thành câu hỏi mở `OQ-xx` ở cuối tài liệu, không
  được trình bày như luật đã chốt.

**Mã**: `US-xx` user story, `AC-x.y` tiêu chí chấp nhận (x là số story), `FR-xxx` yêu cầu chức năng,
`BR-xx` quy tắc nghiệp vụ mới, `SC-xxx` tiêu chí thành công, `OQ-xx` câu hỏi mở. Mã `HT-xx` là của
hiện trạng (`context/boi-canh-chung/`).

## Clarifications

### Session 2026-11-25

Chế độ không tương tác: Human (Trần Bá Đạt) không trả lời từng câu hỏi mà cung cấp trước các quyết định
D-01 đến D-23 (theo mẫu bước 5 của hướng dẫn) và bổ sung D-25 trong cùng phiên. Mỗi quyết định được ghi
thành đúng một cặp Q/A và đã được áp vào các mục liên quan của spec. Quyết định kiến trúc D-24 thuộc bước
lập kế hoạch, được ghi ở `plan.md` và `research.md`.

- Q: Thời hạn phản hồi X của bệnh nhân là bao lâu và thay đổi bằng cách nào? -> A: 15 phút, cấu hình bằng
  biến môi trường `OFFER_TTL_MINUTES` (D-01).
- Q: Mức ưu tiên y tế có mấy mức và ai gán? -> A: 3 mức `urgent` > `high` > `normal`; nhân viên gán khi
  thêm bệnh nhân vào danh sách chờ (D-02).
- Q: Ứng viên được chọn theo thứ tự nào? -> A: mức ưu tiên giảm dần, rồi thời điểm vào danh sách chờ tăng
  dần, rồi mã mục chờ tăng dần; không ngẫu nhiên, không FIFO thuần (D-03).
- Q: Thế nào là "phù hợp chuyên khoa/bác sĩ"? -> A: cùng chuyên khoa với slot; nếu mục chờ chỉ định bác sĩ
  cụ thể thì slot phải của đúng bác sĩ đó (D-04).
- Q: Sự kiện nào kích hoạt việc tạo đề xuất? -> A: chỉ khi slot trở về `available` do hủy một lịch hẹn
  đang hoạt động (`booked` hoặc `confirmed`) hoặc do nhân viên mở lại slot; slot mới tạo và dữ liệu seed
  không kích hoạt (D-05).
- Q: Bệnh nhân đã có lịch hẹn đang hoạt động trùng giờ với slot thì xử lý thế nào? -> A: bỏ qua bệnh nhân
  đó, xét người kế tiếp (D-06).
- Q: Đề xuất được gửi qua kênh nào? -> A: trong ứng dụng; bệnh nhân xem đề xuất bằng polling
  `GET /api/my-offers`; không SMS, không email, không push (D-07).
- Q: Khi bệnh nhân từ chối đề xuất thì sao? -> A: đề xuất chuyển `declined`, xét người kế tiếp; bệnh nhân
  vẫn ở trong danh sách chờ nhưng không được đề xuất lại đúng slot đó (D-08).
- Q: Khi bệnh nhân không phản hồi trong thời hạn thì sao? -> A: đề xuất quá 15 phút chuyển `expired` bởi
  sweeper quét định kỳ (tối đa 60 giây trễ), xét người kế tiếp; không đề xuất lại slot đó như D-08 (D-09).
- Q: Có thời gian tối thiểu trước giờ khám để được tạo đề xuất không? -> A: không tạo đề xuất nếu slot bắt
  đầu trong vòng dưới 30 phút kể từ thời điểm xét (D-10).
- Q: Hết hàng chờ hoặc không còn ứng viên hợp lệ thì slot xử lý thế nào? -> A: slot giữ `available` bình
  thường, không làm gì thêm (D-11).
- Q: Có cam kết SLA về độ trễ của đề xuất và hết hạn không? -> A: không cam kết SLA cứng; bệnh nhân thấy đề
  xuất ở lần polling kế tiếp; sweeper xử lý hết hạn trong tối đa 60 giây (D-12).
- Q: Nhân viên có cần xem lịch sử đề xuất đã từ chối hoặc hết hạn không? -> A: ngoài phạm vi phiên bản này
  (D-13).
- Q: Đề xuất có trạng thái đã đọc/chưa đọc không? -> A: không làm; danh sách đề xuất sắp xếp mới nhất trước
  (D-14).
- Q: Bệnh nhân đang giữ một đề xuất `pending` trùng giờ với slot mới thì có nhận thêm đề xuất không? -> A:
  không tạo đề xuất mới cho họ (D-15).
- Q: Một slot có thể có bao nhiêu đề xuất `pending` cùng lúc? -> A: tối đa một (D-16).
- Q: Chấp nhận đề xuất gồm những thay đổi nào? -> A: trong một giao dịch: tạo lịch hẹn `booked` (chờ nhân
  viên xác nhận như luồng hiện có), slot chuyển `booked`, mục chờ chuyển `fulfilled`, đề xuất chuyển
  `accepted` (D-17).
- Q: Trong lúc đề xuất `pending`, slot có bị giữ riêng cho người được đề xuất không? -> A: không; slot vẫn
  `available` và luồng đặt lịch hiện có không đổi (giữ nguyên hợp đồng 16 endpoint); ai giữ được slot
  trước (đặt trực tiếp hoặc chấp nhận đề xuất) thì thắng nhờ khóa dòng và unique index; đề xuất còn lại
  chuyển `superseded`, bệnh nhân thấy thông báo "khung giờ không còn khả dụng"; Human chấp nhận rủi ro
  Fairness này (D-18).
- Q: Ai được đưa bệnh nhân vào danh sách chờ? -> A: chỉ nhân viên trong MVP; bệnh nhân tự đăng ký vào danh
  sách chờ là Won't ở phiên bản hiện tại (D-19).
- Q: Một bệnh nhân có tối đa bao nhiêu mục chờ đang hoạt động? -> A: tối đa một mục chờ đang hoạt động cho
  mỗi chuyên khoa (D-20).
- Q: Múi giờ nào dùng cho hạn phản hồi, lead time và trùng giờ? -> A: Asia/Ho_Chi_Minh (UTC+7); giờ slot do
  nhân viên nhập được hiểu là giờ địa phương (D-21).
- Q: Quyền xem và phản hồi đề xuất, quyền xem danh sách chờ được phân thế nào? -> A: bệnh nhân chỉ xem và
  phản hồi đề xuất của chính mình (kiểm quyền sở hữu ở tầng service), không thấy danh sách chờ hay thông tin
  bệnh nhân khác; nhân viên xem được danh sách chờ và trạng thái đề xuất (D-22).
- Q: Phạm vi "Dynamic Appointment Rescheduling" của phiên bản này gồm những gì? -> A: chỉ lấp slot trống qua
  đề xuất; đổi lịch trực tiếp, bác sĩ đổi lịch hàng loạt, vai trò Admin, đăng nhập cho bác sĩ, thông báo cho
  bác sĩ là Won't ở phiên bản hiện tại (D-23).
- Q: Một mục chờ có thể giữ bao nhiêu đề xuất `pending` cùng lúc? -> A: tối đa một; mục chờ đang giữ đề xuất
  `pending` không được xét làm ứng viên cho slot khác cho tới khi đề xuất đó kết thúc (`accepted`,
  `declined`, `expired`, `superseded`); mục chờ ở chuyên khoa khác của cùng bệnh nhân vẫn có thể có đề xuất
  `pending` riêng, nhưng vẫn áp dụng D-15 về trùng giờ (D-25).

### Session 2026-11-25 (2)

Vòng clarify thứ hai, không tương tác: Human (Trần Bá Đạt) trả lời các câu hỏi mở còn lại của spec bằng
quyết định D-26 đến D-31. Tại thời điểm phiên này, OQ-05 và OQ-07 chưa được quyết định (đã được giải quyết
ở phiên 4).

- Q: Lịch hẹn tạo khi chấp nhận đề xuất có hình thức khám nào và ai chọn? (OQ-01) -> A: bệnh nhân bắt buộc
  chọn `in_person` hoặc `online` trong yêu cầu chấp nhận; thiếu hoặc giá trị khác bị từ chối 400 bằng thông
  báo tiếng Việt, không đổi âm thầm như HT-GAP-09 (D-26).
- Q: Có kiểm tra lại luật trùng giờ tại thời điểm chấp nhận không? (OQ-03) -> A: có; nếu bệnh nhân đã có lịch
  hẹn đang hoạt động trùng giờ thì từ chối chấp nhận (409, thông báo tiếng Việt); đề xuất giữ nguyên `pending`
  cho tới khi bệnh nhân từ chối hoặc hết hạn (D-27).
- Q: Bệnh nhân tự đặt lịch trực tiếp có tự động đóng mục chờ không? (OQ-04) -> A: không trong MVP; BR-03 (d)
  vẫn loại bệnh nhân khỏi slot trùng giờ; nhân viên gỡ mục chờ thủ công nếu cần (D-28).
- Q: Nhân viên gỡ một mục chờ đang có đề xuất `pending` thì đề xuất xử lý thế nào? (OQ-06) -> A: đề xuất chuyển
  `superseded` và Offer Engine xét người kế tiếp cho slot đó (D-29).
- Q: Nhân viên có sửa được mức ưu tiên hoặc bác sĩ chỉ định của mục chờ không? (OQ-08) -> A: không trong MVP;
  ghi nhận là hạn chế đã biết, cân nhắc ở phiên bản sau (thay đổi mức ưu tiên do đánh giá lại lâm sàng)
  (D-30).
- Q: Thế nào là "trùng giờ"? (OQ-09) -> A: hai khoảng `[start_time, end_time)` cùng ngày giao nhau (khoảng nửa
  mở, chạm mép không tính là trùng), theo múi giờ của D-21 (D-31).

### Session 2026-11-25 (3)

Vòng clarify thứ ba, không tương tác: Human (Trần Bá Đạt) bổ sung quyết định D-34, rút ra từ rà soát yêu
cầu ở Activity 1.

- Q: Một đề xuất `pending` mà slot của nó đã bị luồng khác giữ (đặt trực tiếp) thì xử lý thế nào, kể cả khi
  bệnh nhân từ chối hoặc đề xuất hết hạn? -> A: đề xuất chuyển `superseded` khi hệ thống phát hiện, chậm
  nhất ở lượt sweeper kế tiếp (tối đa 60 giây) hoặc ngay khi bệnh nhân thao tác chấp nhận hoặc từ chối đề
  xuất đó; không xét người kế tiếp vì slot đã có chủ; từ chối hoặc hết hạn một đề xuất mà slot không còn
  `available` thì không tạo đề xuất mới; đề xuất `superseded` vẫn hiển thị trong danh sách đề xuất của bệnh
  nhân với trạng thái "Khung giờ không còn khả dụng", không còn thao tác phản hồi; mục chờ của bệnh nhân giữ
  nguyên `active` (D-34).

### Session 2026-11-25 (4)

Vòng clarify thứ tư, không tương tác: hai quyết định D-32 và D-33 do Human (Trần Bá Đạt) đưa ra trong rà
soát bảo mật và độ tin cậy (Security and Reliability Review) của Activity 2, trả lời hai câu hỏi mở cuối
cùng OQ-07 và OQ-05.

- Q: Khi Offer Engine gặp lỗi sau khi thao tác hủy lịch hoặc mở lại slot đã commit thì xử lý và khôi phục thế
  nào? (OQ-07) -> A: Human chấp nhận rủi ro cho MVP. Giảm thiểu: lỗi được ghi log mức error kèm `slot_id` và lý
  do kích hoạt; hủy lịch hoặc mở lại slot vẫn thành công; slot vẫn `available` nên không mất dữ liệu và không
  đặt trùng; nhân viên xử lý thủ công như hiện nay. Phương án transactional outbox được ghi nhận là cải tiến
  Should Have cho phiên bản sau, cân nhắc khi tỉ lệ lỗi Engine thực tế hoặc yêu cầu độ tin cậy cao hơn đòi
  hỏi (D-32).
- Q: Giá trị hợp lệ của `OFFER_TTL_MINUTES` là gì và cấu hình sai thì sao? (OQ-05) -> A: chỉ nhận số nguyên từ 1
  đến 29 (nhỏ hơn lead time 30 phút của BR-16), mặc định 15; cấu hình ngoài khoảng thì ứng dụng báo lỗi và
  không khởi động (D-33).

### Session 2026-11-25 (5)

Ba quyết định D-35, D-36, D-37 do Human (Trần Bá Đạt) đưa ra trong rà soát độc lập (independent review) của
Activity 2, ghi lại ở đây để đặc tả, kế hoạch và hợp đồng nhất quán (Nguyên tắc VII). Không đổi mã hay ý nghĩa
của quyết định trước.

- Q: Đề xuất `superseded` hiển thị thông báo gì? -> A: theo nguyên nhân: slot đã có chủ (D-34) thì "Khung giờ
  không còn khả dụng"; đề xuất bị vô hiệu vì nhân viên gỡ mục chờ (D-29) thì "Đề xuất không còn hiệu lực"; cả
  hai đều không còn thao tác phản hồi (D-35).
- Q: Danh sách chờ cho nhân viên hiển thị dữ liệu nào của bệnh nhân? -> A: tên và số điện thoại, nhất quán với
  danh sách lịch hẹn hiện có của nhân viên và cần cho xử lý thủ công khi Engine lỗi (D-32); bệnh nhân không
  thấy thông tin của bệnh nhân khác (D-22) (D-36).
- Q: Nhánh chặn giờ của cập nhật slot (đặt `booked`, HT-BR-16) có chạy trong giao dịch không? -> A: có, nhánh
  chặn giờ cũng được đưa vào giao dịch có khóa dòng như nhánh mở lại, theo Nguyên tắc V; hợp đồng endpoint không
  đổi (Human duyệt đề xuất sửa của AI, D-37).

### Session 2026-12-09

Vòng clarify thứ sáu, không tương tác, làm trước `/speckit-tasks` (bước 17 của hướng dẫn): nhóm (Trần Bá Đạt)
chấp nhận phương án mặc định của thiết kế WB-2 cho các điểm còn mở (`RequirementTraceability.md` mục 3 đến 5,
`SecurityReliabilityReview.md` RSK-17, RSK-21; `task-plan.md` mục 6 của WB-3). Không đổi mã hay ý nghĩa của quyết
định trước. D-38 đến D-45 không thêm quy tắc nghiệp vụ mới, chỉ làm rõ BR-03, cấu hình, phạm vi và tiêu chí
thành công; D-46 bổ sung một điều kiện của BR-07 do Human chọn sau `/speckit-analyze` (finding I2). D-47,
D-48 do Human chọn ở checkpoint T042 của CT-02, là quyết định mức hiện thực, không đổi quy tắc nghiệp vụ.

- Q: Điều kiện (e) của BR-03 áp theo bệnh nhân hay theo mục chờ, khi mục chờ bị gỡ rồi thêm lại? (MB-01, CHK004)
  -> A: theo bệnh nhân: bệnh nhân đã từ chối hoặc để hết hạn đề xuất của một slot không được đề xuất lại slot đó,
  kể cả qua một mục chờ mới thêm lại (D-38).
- Q: Đề xuất `superseded` có loại bệnh nhân khỏi lần xét sau của cùng slot không? (MB-03, CHK005, MA-06) -> A:
  không; điều kiện (e) chỉ tính `declined` và `expired`; khi slot đó trống lại, bệnh nhân có đề xuất `superseded`
  vẫn là ứng viên nếu thỏa các điều kiện khác (D-39).
- Q: Mục chờ chỉ định bác sĩ mà bác sĩ đó không còn slot thì xử lý thế nào? (MB-02, CHK009) -> A: mục chờ giữ
  `active` và chờ vô thời hạn; hệ thống không cảnh báo, không tự đổi bác sĩ; nhân viên gỡ rồi thêm lại nếu cần
  (hạn chế đã biết) (D-40).
- Q: Khoảng hợp lệ của chu kỳ quét `OFFER_SWEEP_INTERVAL_SECONDS` là gì? (MR-02, IS-02) -> A: số nguyên từ 5 đến
  60 giây, mặc định 30; giá trị không phải số nguyên hoặc ngoài khoảng thì ứng dụng báo lỗi và không khởi động
  như D-33. Human chấp nhận hạn chế: độ trễ xử lý hết hạn tối đa bằng chu kỳ quét cộng thời gian chạy một lượt,
  nên chu kỳ đặt sát 60 có thể vượt 60 giây của D-12; giá trị mặc định 30 giữ đúng D-12 (D-41).
- Q: Có cần giám sát sweeper ngoài log không? (MR-01, RSK-17) -> A: không trong MVP; mỗi lượt quét tự bắt lỗi,
  ghi log mức error rồi chạy tiếp ở lượt sau; `GET /health` giữ nguyên hợp đồng (D-42).
- Q: US-06 (gỡ mục chờ, Could) có nằm trong phạm vi hiện thực không? (RSK-21) -> A: có, theo khuyến nghị của
  `SecurityReliabilityReview.md` (RSK-21: giữ API-03 trong phạm vi hiện thực) vì D-28 và D-29 dựa vào thao tác
  gỡ thủ công của nhân viên; mức Could chỉ quyết định thứ tự làm, sau các story Must và Should (D-43).
- Q: Các AC còn thiếu MA-03 đến MA-08 có được thêm thành AC mới không? -> A: không; giữ 53 AC. Hành vi của các
  điểm này đã có nguồn (Edge Cases của spec, `contracts/`, D-35, D-39, `research.md` R-13); `tasks.md` có task
  kiểm thử riêng cho từng điểm, ghi mã MA-xx và nguồn, đặt trong nhóm task của story tương ứng (D-44).
- Q: Các ngưỡng thành công SC-001 đến SC-008 và cách đo có được xác nhận không? (CHK033) -> A: giữ nguyên các
  ngưỡng; cách đo: SC-001, SC-002, SC-004, SC-005, SC-008 bằng test tích hợp; SC-003 bằng test với thời hạn
  phản hồi rút ngắn, gọi trực tiếp một lượt quét, chu kỳ quét mặc định 30 giây (D-41); SC-006 bằng `npm test` giữ
  14 test cũ xanh và đối chiếu 16 endpoint, `package.json`; SC-007 đo thủ công theo kịch bản K-8 của
  `quickstart.md` sau khi chốt bố cục thẻ đề xuất (D-45).
- Q: Nhân viên đổi giờ một slot đang có đề xuất `pending` thì lead time không được kiểm lại (R-26), nên giờ bắt
  đầu slot có thể đến trước hạn phản hồi. Bệnh nhân có được chấp nhận một slot đã bắt đầu không? (`/speckit-analyze`
  I2) -> A: không; khi chấp nhận, nếu giờ bắt đầu slot theo giờ Asia/Ho_Chi_Minh đã qua thì từ chối 409 `Khung giờ
  không còn khả dụng`, đề xuất giữ `pending` cho tới khi bệnh nhân từ chối hoặc hết hạn; thao tác từ chối vẫn được
  phép (D-46).
- Q: Offer Engine giữ khóa dòng bệnh nhân của ứng viên đã bị loại tới hết giao dịch, nên hai lượt xét song song có
  thể khóa hai bệnh nhân theo thứ tự ngược nhau và bế tắc, slot bị bỏ trống mà không có đề xuất (checkpoint T042,
  review độc lập finding M1) -> A: mỗi ứng viên được xét trong một savepoint; ứng viên bị loại thì quay về
  savepoint để nhả khóa trước khi xét người kế tiếp, nên Engine giữ tối đa một khóa bệnh nhân tại mỗi thời điểm
  (D-47; AI đề xuất, Human chọn; `research.md` R-05).
- Q: Biến cấu hình đề xuất được đặt nhưng để rỗng (ví dụ dòng `OFFER_TTL_MINUTES=` trong `.env`) thì xử lý thế
  nào? (checkpoint T042) -> A: là giá trị sai, ứng dụng báo lỗi và không khởi động như D-33, D-41; chỉ khi biến
  không được đặt mới dùng mặc định (D-48).

Còn một điểm thiết kế chưa chốt ở phiên này, không phải quy tắc nghiệp vụ: bố cục thẻ đề xuất trên giao diện bệnh
nhân (`design-context/README.md:137`). Điểm này hoãn tới trước các task giao diện; `tasks.md` đặt một Human checkpoint
trước khi code giao diện (T119); đã chốt ở phiên 2026-12-10 (D-52). Các điểm thiết kế mức hiện thực khác (CX-01 đến
CX-05, không phải quy tắc nghiệp vụ) ghi ở `tasks.md`, mục "Phân tách nguồn quyết định": CX-03 đã giải quyết ngày
2026-12-09, CX-01, CX-05, CX-02 và CX-04 đã chốt ở phiên 2026-12-10 (D-49, D-50, D-53, D-54); không còn điểm CX nào
mở.

### Session 2026-12-10

Human chốt hai điểm thiết kế mức hiện thực của lượt quét (CX-01, CX-05 của `tasks.md`; B-08, B-09) trước khi hiện thực
CT-05 (đợt 3, bước 21). D-49, D-50 là quyết định mức hiện thực, không đổi quy tắc nghiệp vụ. Ở checkpoint sau Phase 11
(cùng ngày, sau phần backend của đợt 3), Human chọn thêm D-51 từ đề xuất của AI cho finding F1 của rà soát độc lập;
D-51 cũng là quyết định mức hiện thực, không đổi quy tắc nghiệp vụ. Câu chữ lý do của D-49 được sửa ở cùng checkpoint
(finding F2), giá trị và quyết định của D-49 giữ nguyên. Tại Human checkpoint T119 (cùng ngày, trước các task giao diện
của Phase 12), Human chốt bố cục thẻ đề xuất (D-52) và nhãn tiếng Việt trên giao diện (D-53, CX-02 của `tasks.md`);
cả hai là quyết định mức hiện thực, không đổi quy tắc nghiệp vụ. Tại Human checkpoint T131 (cùng ngày, cuối đợt 3),
Human chốt cách đo và ngưỡng coverage cho T138 (D-54, CX-04 của `tasks.md`); đây là quyết định về quy trình kiểm thử,
không đổi quy tắc nghiệp vụ.

- Q: Mỗi giao dịch ngắn của lượt quét (bước `superseded` và bước `expired`) đặt `lock_timeout` bao nhiêu? (CX-01,
  B-08) -> A: 2 giây cho mỗi giao dịch, khai báo bằng hằng số có tên `SWEEP_LOCK_TIMEOUT_MS = 2000`. Lý do: một giao
  dịch chấp nhận thường chỉ giữ khóa vài chục mili giây. `lock_timeout` của PostgreSQL giới hạn từng lần chờ một khóa,
  không giới hạn cả giao dịch hay cả lượt quét; từ D-51 lượt quét bỏ qua slot đang bị khóa thay vì chờ, nên giá trị
  này chỉ còn chặn lần chờ khóa dòng đề xuất. Bước nào chờ một khóa quá 2 giây thì lỗi `55P03`, lượt quét ghi log mức
  error và lượt sau thử lại; cờ đang chạy bảo đảm các lượt quét của cùng tiến trình không chồng nhau. Lời gọi Engine
  sau commit chạy ngoài hai giao dịch này nên không chịu `lock_timeout` (D-49; câu chữ lý do sửa ở checkpoint sau
  Phase 11, finding F2).
- Q: Lượt quét đầu tiên chạy ngay khi `startSweeper()` được gọi hay sau một chu kỳ? (CX-05, B-09, MA-03) -> A: chạy
  ngay khi `startSweeper()` được gọi (sau migrate và seed), rồi lặp mỗi `OFFER_SWEEP_INTERVAL_SECONDS` giây; đề xuất
  quá hạn trong lúc ứng dụng dừng (MA-03) được xử lý ngay khi khởi động (D-50).
- Q: Bước `superseded` của lượt quét chỉ khóa dòng đề xuất và đọc trạng thái slot mà không khóa slot. Nếu Linh hủy lịch
  (hoặc nhân viên mở lại S) đúng lúc bước này đã đổi đề xuất của An nhưng chưa commit, Offer Engine vẫn thấy đề xuất
  `pending` và dừng, rồi lượt quét mới commit `superseded`, nên S trở về `available` mà không có đề xuất nào và không
  còn gì kích hoạt lại S; bước `expired` có cùng nguyên nhân, nên một lần đặt lịch commit giữa chừng cho ra `expired`
  thay vì `superseded` như FR-032 (checkpoint sau Phase 11, rà soát độc lập finding F1) -> A: cả hai bước của lượt quét
  khóa trước các dòng slot liên quan bằng `select ... for update skip locked` theo thứ tự mã slot, đúng thứ tự khóa
  toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ; điều kiện trạng thái slot được xét dưới khóa slot; chỉ sau đó mới
  đổi dòng đề xuất trong cùng giao dịch ngắn. Slot đang bị giao dịch khác giữ thì bị bỏ qua ở lượt này và được một lượt
  sau xử lý. Nhờ vậy thao tác hủy lịch và mở lại slot chờ lượt quét commit, Engine thấy trạng thái `superseded` đã
  commit, và lượt quét không còn bị một slot đang khóa chặn các slot khác. Giữ nguyên: Engine chỉ được gọi với
  `offer_expired` sau khi cả hai giao dịch đã commit và chỉ cho slot vừa hết hạn; `lock_timeout` 2 giây của D-49 (nay
  chỉ còn chặn lần chờ khóa dòng đề xuất); cờ đang chạy (D-51; AI đề xuất -> Human quyết định ở checkpoint sau Phase 11;
  `research.md` R-05, R-07).
- Q: Thẻ đề xuất trên giao diện bệnh nhân bố trí thế nào: cách chọn hình thức khám (`in_person`, `online`) trước khi
  Chấp nhận, cách hiện đếm ngược từ `remainingSeconds`, cách hiện đề xuất `superseded` theo nguyên nhân, `expired` và
  các đề xuất đã đóng khác? (Human checkpoint T119; `design-context/README.md:137`; SC-007; AC-3.10, AC-3.11, AC-4.10)
  -> A: (1) mỗi thẻ `pending` còn hạn có ô chọn "Hình thức" mặc định "Khám trực tiếp" (`in_person`), lựa chọn còn lại
  "Tư vấn online" (`online`), theo sau là nút Chấp nhận và nút Từ chối, cùng mẫu với màn hình đặt lịch hiện có; chấp
  nhận là một thao tác (SC-007). (2) Đếm ngược dạng mm:ss
  ("Chờ phản hồi - còn 12:34"), trình duyệt giảm mỗi giây từ `remainingSeconds`, đồng bộ lại sau mỗi lần polling 30
  giây `GET /api/my-offers` và khi có `medbook:reload`; đếm ngược về 0 thì thẻ hiện "Đề xuất đã hết hạn" và ẩn nút phản
  hồi, đề xuất `pending` có `remainingSeconds = 0` cũng hiện như vậy (FR-018, MA-08). Đề xuất đã đóng (`superseded`,
  `expired`, `accepted`, `declined`) nằm trong cùng danh sách, theo thứ tự của API (mới nhất trước), làm mờ, không có
  nút; `superseded` hiện theo `supersededReason` (`slot_taken` "Khung giờ không còn khả dụng", `entry_removed` "Đề xuất
  không còn hiệu lực"), `expired` hiện "Đề xuất đã hết hạn" (D-35) (D-52; `research.md` R-11).
- Q: Nhãn tiếng Việt của mức ưu tiên (`urgent`, `high`, `normal`) và trạng thái mục chờ (`active`, `fulfilled`,
  `removed`) trên giao diện là gì; nhãn trạng thái đề xuất do AI đề xuất ở `contracts/offers.md` có được giữ không?
  (CX-02 của `tasks.md`, Human checkpoint T119) -> A: bộ A: `urgent` "Khẩn cấp", `high` "Ưu tiên cao", `normal` "Bình
  thường"; `active` "Đang chờ", `fulfilled` "Đã có lịch", `removed` "Đã gỡ". Giữ nhãn trạng thái đề xuất: `pending`
  "Chờ phản hồi" (kèm đếm ngược), `accepted` "Đã chấp nhận", `declined` "Đã từ chối" (D-53; `research.md` R-11).
- Q: Coverage của T138 được đo bằng cách nào khi `npm test` chạy từng file test qua `tests/run-serial.js`, và ngưỡng
  đạt là bao nhiêu? (CX-04 của `tasks.md`, Human checkpoint T131) -> A: đo bằng lệnh
  `node --experimental-test-coverage tests/run-serial.js` trên một cơ sở dữ liệu kiểm thử riêng (`DATABASE_URL` trỏ
  tới cơ sở dữ liệu đó, không dùng `medbook`); cờ này có sẵn trong Node 20.9 nên không thêm dependency; lần chạy kiểm
  ngày 2026-12-10 cho 262/262 test đạt và số liệu coverage được gom từ tiến trình con của mọi file test. Ngưỡng đạt:
  mỗi file đích của T138 đạt ít nhất 80% số dòng và ít nhất 80% số nhánh. File đích: mọi file trong `src/engine/`,
  `src/services/offerService.js`, `src/services/waitingListService.js` và các repository do tính năng 001 thêm
  (`src/repositories/offerRepository.js`, `offerRemainingSeconds.js`, `slotOverlap.js`, `waitingListRepository.js`).
  Chưa thêm script npm cho lệnh này (chưa có quyết định) (D-54; `research.md` R-10).

## User Scenarios & Testing *(mandatory)*

Quy ước dùng trong tiêu chí chấp nhận: "slot S" là một khung giờ của bác sĩ Hùng (chuyên khoa Tim
mạch) bắt đầu sau thời điểm xét hơn 30 phút theo giờ Asia/Ho_Chi_Minh, trừ khi tiêu chí nêu khác.
Bệnh nhân An, Linh, Huy, Nhi, Nam; nhân viên Mai; bác sĩ Hùng và Tuấn (Tim mạch) là dữ liệu mẫu hiện có.
Cách chia story, mức ưu tiên P1 đến P4 và MoSCoW là **AI đề xuất** (riêng US-06 là Could Have theo
Human); không có mã quyết định riêng, đã dùng làm thứ tự hiện thực ở `tasks.md`.

### User Story 1 - Nhân viên đưa bệnh nhân vào danh sách chờ (Priority: P1)

**ID**: US-01 - **Actor**: Nhân viên (staff) - **MoSCoW**: Must

Là nhân viên điều phối, Tôi muốn đưa một bệnh nhân vào danh sách chờ của một chuyên khoa (có thể chỉ
định một bác sĩ) kèm mức ưu tiên y tế, Để hệ thống tự động xét bệnh nhân đó khi có khung giờ trống thay
cho việc gọi điện thủ công.

**Why this priority**: không có mục chờ thì không có ứng viên để đề xuất; đây là dữ liệu đầu vào bắt
buộc của mọi story khác và thay thế danh sách gọi điện thủ công hiện nay.

**Independent Test**: nhân viên thêm mục chờ rồi xem danh sách chờ; kiểm chứng được mục mới, giới hạn
một mục chờ mỗi chuyên khoa, kiểm tra dữ liệu và việc bệnh nhân không tự thêm được, mà không cần cơ chế
đề xuất hoạt động.

**Acceptance Scenarios**:

1. **AC-1.1** [Happy path] **Given** nhân viên đã đăng nhập và An chưa có mục chờ đang hoạt động ở Tim
   mạch, **When** nhân viên thêm An vào danh sách chờ Tim mạch với mức ưu tiên `urgent`, không chỉ định
   bác sĩ, **Then** một mục chờ trạng thái `active` được tạo, ghi nhận bệnh nhân, chuyên khoa, mức ưu
   tiên và thời điểm vào danh sách chờ, và mục này xuất hiện trong danh sách chờ nhân viên xem được.
   (BR-02)
2. **AC-1.2** [Alternative flow] **Given** An chưa có mục chờ ở Tim mạch, **When** nhân viên thêm An vào
   Tim mạch với mức `high` và chỉ định bác sĩ Tuấn (thuộc Tim mạch), **Then** mục chờ được tạo và ghi
   nhận bác sĩ chỉ định; từ đó chỉ khung giờ của bác sĩ Tuấn được coi là phù hợp với mục này. (BR-02,
   BR-03 c)
3. **AC-1.3** [Alternative flow] **Given** An đang có mục chờ `active` ở Tim mạch, **When** nhân viên thêm
   An vào chuyên khoa Da liễu, **Then** mục chờ thứ hai được tạo vì giới hạn chỉ áp dụng trong cùng một
   chuyên khoa. (BR-02)
4. **AC-1.4** [Exception] **Given** An đang có mục chờ `active` ở Tim mạch, **When** nhân viên thêm An vào
   Tim mạch lần nữa (có hoặc không chỉ định bác sĩ), kể cả khi hai yêu cầu thêm được gửi đồng thời,
   **Then** chỉ tồn tại một mục chờ `active` của An ở Tim mạch và yêu cầu thừa bị từ chối với thông báo
   tiếng Việt cho biết bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này. (BR-02)
5. **AC-1.5** [Invalid data] **Given** nhân viên đang thêm mục chờ, **When** thiếu bệnh nhân, chuyên khoa
   hoặc mức ưu tiên, hoặc mức ưu tiên không thuộc `urgent`, `high`, `normal`, **Then** thao tác bị từ
   chối với thông báo tiếng Việt chỉ rõ trường sai, giá trị sai không bị đổi âm thầm thành giá trị mặc
   định, và không có mục chờ nào được tạo. (BR-02)
6. **AC-1.6** [Invalid data] **Given** nhân viên đang thêm mục chờ, **When** bệnh nhân, chuyên khoa hoặc
   bác sĩ chỉ định không tồn tại, hoặc bác sĩ chỉ định không thuộc chuyên khoa đã chọn, **Then** thao tác
   bị từ chối với thông báo tiếng Việt không lộ chi tiết kỹ thuật, và không có mục chờ nào được tạo.
   (BR-02, BR-03 c)
7. **AC-1.7** [Exception - phân quyền] **Given** bệnh nhân An đã đăng nhập, **When** An cố thêm mình
   (hoặc người khác) vào danh sách chờ, xem danh sách chờ hoặc gỡ một mục chờ, **Then** thao tác bị từ
   chối với thông báo "Không đủ quyền". (BR-02, BR-14)

---

### User Story 2 - Bệnh nhân nhận đề xuất khi một khung giờ trở nên khả dụng (Priority: P1)

**ID**: US-02 - **Actor**: Bệnh nhân (patient) - **MoSCoW**: Must

Là bệnh nhân đang trong danh sách chờ, Tôi muốn được hệ thống tự động đề xuất một khung giờ vừa trống
phù hợp với chuyên khoa (và bác sĩ, nếu có chỉ định) của mình, Để được khám sớm hơn mà không cần nhân
viên gọi điện.

**Why this priority**: đây là giá trị cốt lõi của tính năng: tự động thay thế việc gọi điện thủ công
khi slot trống đột ngột.

**Independent Test**: với các mục chờ có sẵn, hủy một lịch hẹn ở slot còn hơn 30 phút nữa mới bắt đầu,
rồi bệnh nhân đứng đầu thứ tự mở danh sách đề xuất của mình; kiểm chứng đúng người nhận, đúng hạn phản
hồi và các trường hợp không được tạo đề xuất.

**Acceptance Scenarios**:

1. **AC-2.1** [Happy path] **Given** slot S có lịch hẹn `booked` của Linh và An có mục chờ `active` ở Tim
   mạch mức `urgent`, là ứng viên hợp lệ duy nhất, **When** Linh hủy lịch hẹn thành công, **Then** hệ
   thống tạo đúng một đề xuất `pending` cho An gắn với S, hạn phản hồi bằng thời điểm tạo cộng 15 phút;
   S vẫn `available`; ở lần mở hoặc làm mới danh sách đề xuất kế tiếp, An thấy đề xuất với bác sĩ, chuyên
   khoa, phòng, ngày giờ khám, trạng thái và hạn phản hồi. (BR-01, BR-05, BR-06, BR-10, BR-11)
2. **AC-2.2** [Alternative flow] **Given** S đang bị nhân viên chặn giờ (`booked`, không có lịch hẹn) và
   An là ứng viên hợp lệ, **When** nhân viên mở lại S, **Then** một đề xuất `pending` cho S được tạo cho
   An như AC-2.1. (BR-01)
3. **AC-2.3** [Alternative flow] **Given** lịch hẹn ở S đã được nhân viên xác nhận (`confirmed`) và An là
   ứng viên hợp lệ, **When** lịch hẹn đó bị hủy (bởi bệnh nhân hoặc nhân viên), **Then** đề xuất được tạo
   như với lịch `booked` ở AC-2.1. (BR-01; HT-GAP-19)
4. **AC-2.4** [Thứ tự chọn] **Given** ba mục chờ hợp lệ ở Tim mạch: Huy `normal` vào lúc 07:00, Nhi
   `high` vào lúc 09:00, Nam `high` vào lúc 08:00, **When** S trở nên khả dụng, **Then** đề xuất được gửi
   cho Nam (mức cao nhất, vào sớm nhất trong cùng mức); nếu hai mục cùng mức và cùng thời điểm vào thì
   mục có mã nhỏ hơn được chọn. (BR-04)
5. **AC-2.5** [Phù hợp chuyên khoa và bác sĩ] **Given** An (`urgent`) chờ Tim mạch có chỉ định bác sĩ
   Tuấn, Nhi (`urgent`) chờ Da liễu, Huy (`normal`) chờ Tim mạch không chỉ định bác sĩ, **When** S (bác
   sĩ Hùng, Tim mạch) trở nên khả dụng, **Then** An và Nhi bị bỏ qua và đề xuất được gửi cho Huy.
   (BR-03 b, c)
6. **AC-2.6** [Xung đột lịch - trùng giờ] **Given** An (`urgent`) đã có một lịch hẹn đang hoạt động ở bác
   sĩ khác trùng giờ với S và Huy (`normal`) là ứng viên hợp lệ, **When** S trở nên khả dụng, **Then** An
   bị bỏ qua (mục chờ của An vẫn `active`) và đề xuất được gửi cho Huy. (BR-03 d; luật mới, HT-GAP-03)
7. **AC-2.7** [Xung đột lịch - đang giữ đề xuất trùng giờ] **Given** An có mục chờ `active` ở cả Tim mạch
   và Da liễu, và qua mục Da liễu đang giữ một đề xuất `pending` cho slot T (Da liễu) trùng giờ với S,
   **When** S trở nên khả dụng, **Then** mục Tim mạch của An không nhận đề xuất cho S và người kế tiếp theo
   thứ tự được xét. (BR-03 f, BR-15)
8. **AC-2.8** [Lead time] **Given** S bắt đầu sau 20 phút kể từ thời điểm xét (giờ Asia/Ho_Chi_Minh),
   **When** lịch hẹn ở S bị hủy, **Then** không có đề xuất nào được tạo và S giữ `available` để đặt trực
   tiếp; nếu S bắt đầu sau đúng 30 phút hoặc hơn thì đề xuất được tạo bình thường. (BR-16)
9. **AC-2.9** [Không kích hoạt] **Given** có ứng viên hợp lệ ở Tim mạch, **When** nhân viên tạo một slot
   mới cho bác sĩ Hùng, hoặc dữ liệu mẫu được nạp, hoặc nhân viên chỉ đổi giờ một slot đang `available`,
   **Then** không có đề xuất nào được tạo. (BR-01)
10. **AC-2.10** [Danh sách chờ trống] **Given** không có mục chờ `active` nào phù hợp với S, **When** lịch
    hẹn ở S bị hủy, **Then** thao tác hủy trả kết quả như hiện tại, không có đề xuất nào được tạo và S
    giữ `available`. (BR-12)
11. **AC-2.11** [Một đề xuất mỗi slot] **Given** S đang `available` và có một đề xuất `pending` còn hạn cho
    An, **When** hệ thống nhận thêm yêu cầu xét đề xuất cho S (ví dụ hai lời gọi xét S được xử lý đồng
    thời), **Then** S không có đề xuất `pending` thứ hai và đề xuất của An không đổi. Nếu trong lúc đó S bị
    đặt trực tiếp thì đề xuất của An không giữ `pending` mà chuyển `superseded` theo FR-032 (AC-4.9).
    (BR-05, BR-10; D-34)
12. **AC-2.12** [Exception - lỗi khi xét đề xuất] **Given** việc xét đề xuất gặp lỗi sau khi thao tác hủy
    hoặc mở lại đã hoàn tất, **When** lỗi xảy ra, **Then** thao tác hủy hoặc mở lại vẫn trả kết quả thành
    công như hiện tại; S vẫn `available` (không mất dữ liệu, không đặt trùng); lỗi được ghi log mức error kèm
    mã slot và lý do kích hoạt; không có đề xuất nào được tạo cho lần kích hoạt đó và phiên bản này không tự
    khôi phục; nhân viên xử lý thủ công như hiện nay (rủi ro Human chấp nhận). (BR-01, FR-024; Nguyên tắc I;
    D-32)
13. **AC-2.13** [Quyền riêng tư] **Given** An và Linh đều có đề xuất, **When** An xem danh sách đề xuất,
    **Then** An chỉ thấy đề xuất của chính mình, mới nhất trước, không thấy danh sách chờ, vị trí trong
    hàng chờ hay thông tin của bệnh nhân khác; nhân viên dùng chức năng xem đề xuất dành cho bệnh nhân
    thì bị từ chối "Không đủ quyền". (BR-11, BR-14)
14. **AC-2.14** [Một đề xuất mỗi mục chờ] **Given** mục chờ Tim mạch của An (`urgent`) đang giữ một đề
    xuất `pending` cho slot T của Tim mạch, T không trùng giờ với S, và Huy (`normal`) là ứng viên hợp lệ,
    **When** S trở nên khả dụng, **Then** mục chờ của An không được xét và đề xuất cho S được gửi cho Huy;
    sau khi đề xuất cho T kết thúc mà mục chờ của An vẫn `active` (từ chối, hết hạn hoặc `superseded`),
    mục này lại được xét ở các lần kích hoạt sau. (BR-05)
15. **AC-2.15** [Một đề xuất mỗi mục chờ - chuyên khoa khác] **Given** mục chờ Tim mạch của An đang giữ một
    đề xuất `pending` cho slot T, và An còn một mục chờ `active` ở Da liễu là ứng viên đứng đầu cho slot U
    của Da liễu, U không trùng giờ với T, **When** U trở nên khả dụng, **Then** An nhận một đề xuất
    `pending` riêng cho U qua mục chờ Da liễu; nếu U trùng giờ với T thì An bị bỏ qua theo BR-03 f.
    (BR-05, BR-03 f, BR-15)
16. **AC-2.16** [Trùng giờ - chạm mép] **Given** An (`urgent`) có lịch hẹn đang hoạt động 08:00-08:30 và S
    là 08:30-09:00 cùng ngày, Huy (`normal`) cũng là ứng viên hợp lệ, **When** S trở nên khả dụng, **Then**
    An nhận đề xuất cho S vì hai khoảng nửa mở chỉ chạm mép, không trùng; nếu lịch của An là 08:15-08:45
    thì An bị bỏ qua và đề xuất được gửi cho Huy. (BR-03 d, FR-031; D-31)
17. **AC-2.17** [Đặt trực tiếp không đóng mục chờ] **Given** An có mục chờ `active` ở Tim mạch và tự đặt
    trực tiếp slot T của Tim mạch, **When** một slot S khác của Tim mạch trở nên khả dụng, **Then** mục chờ
    của An vẫn `active` và An vẫn là ứng viên nếu S không trùng giờ với T; nếu S trùng giờ với T thì An bị
    bỏ qua theo BR-03 d. (BR-03 d, FR-028; D-28)

---

### User Story 3 - Bệnh nhân chấp nhận đề xuất để có lịch hẹn (Priority: P1)

**ID**: US-03 - **Actor**: Bệnh nhân (patient) - **MoSCoW**: Must

Là bệnh nhân nhận được đề xuất, Tôi muốn chấp nhận đề xuất trong thời hạn phản hồi, Để có ngay lịch
hẹn ở khung giờ đó.

**Why this priority**: đề xuất chỉ có giá trị khi trở thành lịch hẹn; đây là điểm kết thúc của luồng
chính và là nơi xảy ra xung đột với luồng đặt trực tiếp.

**Independent Test**: tạo sẵn một đề xuất `pending` cho An, An chấp nhận; kiểm chứng lịch hẹn, trạng
thái slot, mục chờ và đề xuất; lặp lại với các tình huống slot đã bị giữ, hết hạn, sai chủ sở hữu và
chấp nhận đồng thời.

**Acceptance Scenarios**:

1. **AC-3.1** [Happy path] **Given** An có đề xuất `pending` còn hạn cho S, S đang `available` và An không
   có lịch hẹn đang hoạt động trùng giờ với S, **When** An chấp nhận và chọn hình thức khám `in_person`,
   **Then** trong cùng một thao tác nguyên tử: một lịch hẹn của An ở S được tạo với trạng thái `booked`
   (chờ nhân viên xác nhận) và hình thức khám `in_person`, S chuyển `booked`, mục chờ của An chuyển
   `fulfilled`, đề xuất chuyển `accepted`; An thấy lịch mới trong danh sách lịch hẹn của mình; sau thao
   tác này mục chờ đó không còn đề xuất `pending` nào khác. (BR-07, BR-05; D-26)
2. **AC-3.2** [Slot không còn khả dụng - đặt trực tiếp] **Given** An có đề xuất `pending` cho S và Linh đã
   đặt trực tiếp S trước đó, **When** An chấp nhận, **Then** thao tác bị từ chối với thông báo "Khung giờ
   không còn khả dụng", đề xuất của An chuyển `superseded`, không có lịch hẹn mới cho An, lịch của Linh
   không bị ảnh hưởng, và mục chờ của An vẫn `active`. (BR-10)
3. **AC-3.3** [Slot không còn khả dụng - nhân viên chặn giờ] **Given** An có đề xuất `pending` cho S và
   nhân viên đã chặn giờ S, **When** An chấp nhận, **Then** kết quả như AC-3.2. (BR-10)
4. **AC-3.4** [Đồng thời - đặt trực tiếp và chấp nhận] **Given** An có đề xuất `pending` cho S, **When** An
   chấp nhận và Linh đặt trực tiếp S cùng lúc, **Then** đúng một thao tác thành công và S có đúng một
   lịch hẹn đang hoạt động; nếu Linh thắng thì An nhận kết quả như AC-3.2; nếu An thắng thì Linh nhận
   thông báo hiện có "Khung giờ đã được đặt"; không có lỗi hệ thống. (BR-10; HT-BR-07, HT-BR-08)
5. **AC-3.5** [Đồng thời - chấp nhận lặp] **Given** An có đề xuất `pending` cho S, **When** An gửi hai yêu
   cầu chấp nhận cùng lúc, **Then** chỉ một lịch hẹn được tạo; yêu cầu còn lại bị từ chối vì đề xuất
   không còn ở trạng thái chờ phản hồi. (BR-07)
6. **AC-3.6** [Hết hạn phản hồi] **Given** hạn phản hồi của đề xuất của An đã qua, kể cả khi cơ chế quét
   định kỳ chưa kịp chuyển trạng thái, **When** An chấp nhận, **Then** thao tác bị từ chối với thông báo
   đề xuất đã hết hạn và không có lịch hẹn nào được tạo. (BR-06, BR-09)
7. **AC-3.7** [Invalid data - chủ sở hữu] **Given** đề xuất X thuộc Linh, **When** An chấp nhận hoặc từ
   chối X, **Then** thao tác bị từ chối với thông báo "Không đủ quyền", không tiết lộ nội dung đề xuất
   của Linh, và X giữ nguyên trạng thái. (BR-14)
8. **AC-3.8** [Invalid data - không tồn tại hoặc sai trạng thái] **Given** mã đề xuất không tồn tại hoặc
   không phải số, hoặc đề xuất đã ở trạng thái `accepted`, `declined`, `expired` hay `superseded`,
   **When** An chấp nhận, **Then** thao tác bị từ chối với thông báo tiếng Việt tương ứng ("Không tìm
   thấy đề xuất" hoặc "Đề xuất không còn hiệu lực") và dữ liệu không thay đổi. (BR-07)
9. **AC-3.9** [Exception - phân quyền] **Given** nhân viên đã đăng nhập, **When** nhân viên cố chấp nhận
   hoặc từ chối một đề xuất thay bệnh nhân, **Then** thao tác bị từ chối "Không đủ quyền". (BR-14)
10. **AC-3.10** [Alternative flow - khám online] **Given** như AC-3.1, **When** An chấp nhận và chọn hình
    thức khám `online`, **Then** kết quả như AC-3.1 và lịch hẹn tạo ra có hình thức khám `online`. (BR-07,
    FR-026; D-26)
11. **AC-3.11** [Invalid data - hình thức khám] **Given** An có đề xuất `pending` còn hạn cho S, **When** An
    chấp nhận mà không chọn hình thức khám, hoặc gửi một giá trị khác `in_person` và `online`, **Then** thao
    tác bị từ chối với thông báo tiếng Việt chỉ rõ hình thức khám thiếu hoặc không hợp lệ, giá trị không bị
    đổi âm thầm, không có lịch hẹn nào được tạo và đề xuất giữ `pending`. (BR-07, FR-026; D-26)
12. **AC-3.12** [Xung đột lịch - trùng giờ khi chấp nhận] **Given** An có đề xuất `pending` còn hạn cho S và
    sau khi nhận đề xuất, An tự đặt trực tiếp một lịch hẹn ở bác sĩ khác trùng giờ với S, **When** An chấp
    nhận đề xuất cho S, **Then** thao tác bị từ chối với thông báo tiếng Việt cho biết đã có lịch hẹn khác
    trùng giờ, không có lịch hẹn mới, S giữ `available`, đề xuất giữ `pending` cho tới khi An từ chối hoặc
    hết hạn, và An vẫn từ chối được đề xuất đó. (BR-07, BR-03 d, FR-027; D-27)

---

### User Story 4 - Từ chối hoặc không phản hồi thì đề xuất chuyển cho người kế tiếp (Priority: P2)

**ID**: US-04 - **Actor**: Bệnh nhân (patient) - **MoSCoW**: Must

Là bệnh nhân nhận được đề xuất không phù hợp, Tôi muốn từ chối đề xuất mà vẫn giữ chỗ trong danh sách
chờ, Để khung giờ đó nhanh chóng được chuyển cho người khác.

**Why this priority**: thiếu story này, một slot trống bị giữ bởi người không phản hồi; tuy vậy US-01
đến US-03 đã tạo giá trị khi người đầu tiên chấp nhận, nên xếp P2.

**Independent Test**: tạo đề xuất `pending` cho An với Huy là ứng viên kế tiếp; An từ chối (hoặc để
quá hạn rồi chạy một lượt quét); kiểm chứng đề xuất mới cho Huy, trạng thái của An và quy tắc không đề
xuất lại slot.

**Acceptance Scenarios**:

1. **AC-4.1** [Từ chối - happy path] **Given** An có đề xuất `pending` cho S và Huy là ứng viên hợp lệ
   kế tiếp, **When** An từ chối, **Then** đề xuất của An chuyển `declined`, một đề xuất `pending` mới cho
   S được tạo cho Huy với hạn phản hồi 15 phút tính từ lúc tạo, và mục chờ của An vẫn `active`. (BR-08)
2. **AC-4.2** [Không đề xuất lại slot đã từ chối] **Given** An đã từ chối đề xuất cho S, **When** S sau
   này trở nên khả dụng lần nữa (ví dụ Huy chấp nhận rồi hủy), **Then** An không được đề xuất S lần nữa
   nhưng vẫn là ứng viên cho các slot phù hợp khác. (BR-03 e, BR-08)
3. **AC-4.3** [Không phản hồi trong thời hạn] **Given** An có đề xuất `pending` cho S và không phản hồi,
   **When** hạn phản hồi trôi qua (15 phút với cấu hình mặc định; luôn là số nguyên từ 1 đến 29 phút theo
   FR-011), **Then** trong vòng tối đa 60 giây sau hạn với chu kỳ quét mặc định (D-41), đề xuất chuyển
   `expired`, đề xuất kế tiếp cho S được tạo cho Huy (nếu còn ứng viên và còn đủ lead time), mục chờ của
   An vẫn `active` và An không được đề xuất lại S. (BR-09, BR-03 e; D-33, D-41)
4. **AC-4.4** [Tất cả từ chối hoặc hết hạn] **Given** chỉ An và Huy là ứng viên hợp lệ cho S, **When** cả
   hai lần lượt từ chối hoặc để hết hạn, **Then** không còn đề xuất `pending` nào cho S và S giữ
   `available` để đặt trực tiếp. (BR-12)
5. **AC-4.5** [Lead time khi chuyển người kế tiếp] **Given** An để hết hạn đề xuất cho S khi S chỉ còn 25
   phút nữa bắt đầu, **When** hệ thống xét người kế tiếp, **Then** không có đề xuất mới nào được tạo và S
   giữ `available`. (BR-16)
6. **AC-4.6** [Đồng thời - chấp nhận và hết hạn] **Given** An gửi chấp nhận đúng lúc hạn phản hồi kết
   thúc trong khi cơ chế quét đang chạy, **When** hai thao tác xảy ra đồng thời, **Then** đề xuất chỉ có
   một trạng thái cuối (`accepted` nếu chấp nhận được ghi nhận trước hạn, ngược lại `expired`); không có
   trường hợp vừa tạo lịch hẹn cho An vừa tạo đề xuất cho người kế tiếp. (BR-06, BR-07, BR-09)
7. **AC-4.7** [Đồng thời - quét chồng] **Given** hai lượt quét định kỳ chạy chồng nhau trên cùng một đề
   xuất quá hạn, **When** cả hai cùng xử lý, **Then** đề xuất chỉ chuyển `expired` một lần và S có tối đa
   một đề xuất `pending` mới. (BR-05, BR-09)
8. **AC-4.8** [Invalid data - sai trạng thái] **Given** đề xuất của An đã `expired` (hoặc đã ở một trạng
   thái cuối khác), **When** An từ chối, **Then** thao tác bị từ chối với thông báo "Đề xuất không còn
   hiệu lực" và trạng thái không đổi. (BR-08)
9. **AC-4.9** [Slot đã bị đặt trực tiếp - từ chối hoặc hết hạn] **Given** An có đề xuất `pending` cho S, Huy
   là ứng viên hợp lệ kế tiếp, và Linh đã đặt trực tiếp S nhưng hệ thống chưa phát hiện, **When** An từ
   chối đề xuất, hoặc hạn phản hồi trôi qua và lượt quét chạy, **Then** đề xuất của An chuyển `superseded`
   (không phải `declined` hay `expired`), không có đề xuất mới nào cho S (Huy không nhận), mục chờ của An
   vẫn `active`; khi An từ chối, An nhận thông báo "Khung giờ không còn khả dụng". Nếu không có thao tác nào
   của An, đề xuất chuyển `superseded` chậm nhất ở lượt quét kế tiếp, tối đa 60 giây sau khi S bị đặt với chu
   kỳ quét mặc định (D-41). (BR-10, FR-032; D-34)
10. **AC-4.10** [Hiển thị đề xuất bị thay thế] **Given** đề xuất của An đã `superseded` vì S bị đặt trực
    tiếp, **When** An mở danh sách đề xuất của mình, **Then** đề xuất vẫn hiển thị với trạng thái "Khung giờ
    không còn khả dụng" và không có thao tác chấp nhận hay từ chối; nếu An vẫn gửi chấp nhận hoặc từ chối
    đề xuất đó thì bị từ chối với thông báo "Đề xuất không còn hiệu lực" và trạng thái không đổi. Đề xuất
    `superseded` vì nhân viên gỡ mục chờ (AC-6.3) hiển thị "Đề xuất không còn hiệu lực", cũng không có thao
    tác phản hồi. (BR-10, BR-11, FR-014, FR-032; D-34, D-35)
11. **AC-4.11** [Invalid data - cấu hình thời hạn phản hồi] **Given** thời hạn phản hồi được cấu hình là 0,
    30, một số không nguyên (ví dụ 15.5) hoặc một chuỗi không phải số, **When** ứng dụng khởi động, **Then**
    ứng dụng báo lỗi rõ ràng nêu khoảng hợp lệ 1 đến 29 phút và không khởi động, không tự thay bằng giá trị
    mặc định; với giá trị 1 hoặc 29 ứng dụng khởi động bình thường; khi không cấu hình, thời hạn là 15 phút.
    (BR-06, BR-16, FR-011; D-33)

---

### User Story 5 - Nhân viên theo dõi danh sách chờ và trạng thái đề xuất (Priority: P3)

**ID**: US-05 - **Actor**: Nhân viên (staff) - **MoSCoW**: Should

Là nhân viên điều phối, Tôi muốn xem danh sách chờ cùng đề xuất đang chờ phản hồi của từng mục, Để biết
slot nào đang được đề xuất cho ai mà không cần gọi điện kiểm tra.

**Why this priority**: đáp ứng phần "thông báo đầy đủ cho các bên" phía nhân viên nhưng không chặn
luồng chính của bệnh nhân.

**Independent Test**: tạo vài mục chờ và một đề xuất `pending`, nhân viên xem danh sách chờ và danh
sách lịch hẹn.

**Acceptance Scenarios**:

1. **AC-5.1** [Happy path] **Given** có các mục chờ `active` và một trong số đó đang có đề xuất
   `pending`, **When** nhân viên xem danh sách chờ, **Then** mỗi mục hiển thị bệnh nhân, chuyên khoa, bác
   sĩ chỉ định (nếu có), mức ưu tiên, thời điểm vào, trạng thái mục chờ, và với mục đang có đề xuất
   `pending`: khung giờ được đề xuất và hạn phản hồi. (BR-14)
2. **AC-5.2** [Alternative flow] **Given** An vừa chấp nhận đề xuất, **When** nhân viên xem lịch hẹn của
   ngày khám, **Then** lịch hẹn mới của An xuất hiện ở trạng thái `booked`, nhân viên xác nhận hoặc hủy
   được như luồng hiện có, và mục chờ của An không còn trong danh sách mục `active`. (BR-07)
3. **AC-5.3** [Ngoài phạm vi] **Given** An đã từ chối hoặc để hết hạn một đề xuất, **When** nhân viên xem
   danh sách chờ, **Then** danh sách chỉ hiển thị đề xuất `pending` hiện tại của mỗi mục; lịch sử đề xuất
   đã từ chối hoặc hết hạn không được hiển thị trong phiên bản này. (BR-14)

---

### User Story 6 - Nhân viên gỡ bệnh nhân khỏi danh sách chờ (Priority: P4)

**ID**: US-06 - **Actor**: Nhân viên (staff) - **MoSCoW**: Could

Là nhân viên điều phối, Tôi muốn gỡ một bệnh nhân khỏi danh sách chờ khi bệnh nhân không còn nhu cầu,
Để hệ thống không đề xuất khung giờ cho người không còn cần.

**Why this priority**: Could Have theo Human; không ảnh hưởng luồng chính.

**Independent Test**: tạo một mục chờ `active`, nhân viên gỡ, rồi làm trống một slot phù hợp; kiểm
chứng bệnh nhân không còn được xét.

**Acceptance Scenarios**:

1. **AC-6.1** [Happy path] **Given** An có mục chờ `active` ở Tim mạch và không có đề xuất `pending`,
   **When** nhân viên gỡ mục chờ đó, **Then** mục chờ chuyển `removed`, An không còn là ứng viên cho slot
   Tim mạch, và nhân viên có thể thêm An lại vào Tim mạch sau đó. (BR-02, BR-03 a)
2. **AC-6.2** [Exception - sai trạng thái] **Given** mục chờ đã `fulfilled` hoặc `removed`, **When** nhân
   viên gỡ mục chờ đó, **Then** thao tác bị từ chối với thông báo tiếng Việt về trạng thái và dữ liệu
   không đổi. (BR-02)
3. **AC-6.3** [Gỡ mục chờ đang có đề xuất] **Given** mục chờ Tim mạch của An đang giữ đề xuất `pending` cho
   S và Huy là ứng viên hợp lệ kế tiếp, **When** nhân viên gỡ mục chờ của An, **Then** trong cùng thao tác
   mục chờ chuyển `removed` và đề xuất của An chuyển `superseded`; sau khi thao tác gỡ hoàn tất, một đề
   xuất `pending` mới cho S được tạo cho Huy (nếu còn đủ lead time); An chấp nhận đề xuất cũ sau đó thì bị
   từ chối "Đề xuất không còn hiệu lực". (BR-02, BR-10, FR-029; D-29)

### Edge Cases

- **Danh sách chờ trống hoặc không có ứng viên hợp lệ**: slot giữ `available`, không xử lý thêm
  (AC-2.10, BR-12).
- **Tất cả ứng viên từ chối hoặc để hết hạn**: slot giữ `available` (AC-4.4, BR-12).
- **Slot bắt đầu trong vòng dưới 30 phút**, kể cả slot đã qua (hệ thống hiện cho phép hủy lịch của
  slot ở quá khứ, HT-GAP-04): không tạo đề xuất (AC-2.8, AC-4.5, BR-16).
- **Slot đang có đề xuất `pending` bị đặt trực tiếp**: đề xuất chuyển `superseded` khi hệ thống phát hiện,
  chậm nhất ở lượt quét kế tiếp (tối đa 60 giây với chu kỳ quét mặc định, D-41) hoặc ngay khi bệnh nhân chấp
  nhận hoặc từ chối; không xét
  người kế tiếp, kể cả khi bệnh nhân từ chối hoặc đề xuất hết hạn; mục chờ giữ `active`; bệnh nhân vẫn thấy
  đề xuất với trạng thái "Khung giờ không còn khả dụng" (FR-032, AC-4.9, AC-4.10, D-34).
- **"Hai người cùng nhận"**: vì mỗi slot chỉ có tối đa một đề xuất `pending` (BR-05), hai bệnh nhân
  không thể cùng giữ đề xuất cho một slot; xung đột thực tế là giữa người chấp nhận đề xuất và người đặt
  trực tiếp hoặc nhân viên chặn giờ (AC-3.2 đến AC-3.4, BR-10), hoặc giữa chấp nhận và hết hạn
  (AC-4.6).
- **Hai slot trùng giờ cùng trống một lúc** và cùng một bệnh nhân đứng đầu cả hai: bệnh nhân chỉ nhận
  một đề xuất; slot còn lại được xét cho người kế tiếp (BR-03 f, BR-15).
- **Hai slot khác giờ cùng trống** và cùng một mục chờ đứng đầu cả hai: mục chờ chỉ giữ được một đề xuất
  `pending` (BR-05, D-25), slot còn lại được xét cho mục kế tiếp; nếu cùng bệnh nhân có mục chờ ở chuyên
  khoa khác thì mục đó vẫn có thể nhận đề xuất riêng, trừ khi trùng giờ (BR-03 f, D-15) (AC-2.14,
  AC-2.15).
- **Bệnh nhân có lịch trùng giờ** hoặc đang giữ đề xuất trùng giờ: bị bỏ qua khi chọn ứng viên (AC-2.6,
  AC-2.7); nếu lịch trùng giờ phát sinh sau khi đã nhận đề xuất thì bị từ chối khi chấp nhận, đề xuất giữ
  `pending` (AC-3.12, D-27).
- **Hai khoảng giờ chỉ chạm mép** (08:00-08:30 và 08:30-09:00): không tính là trùng giờ (AC-2.16, D-31).
- **Mục chờ chỉ định bác sĩ mà bác sĩ đó không còn slot**: mục chờ giữ `active` và chờ vô thời hạn; hệ thống
  không cảnh báo, không tự đổi bác sĩ; nhân viên gỡ rồi thêm lại nếu cần (FR-007 c, D-40).
- **Bệnh nhân đang trong danh sách chờ tự đặt lịch trực tiếp**: mục chờ không tự đóng; bệnh nhân chỉ bị
  loại khỏi các slot trùng giờ với lịch đã đặt; nhân viên gỡ thủ công nếu cần (AC-2.17, D-28).
- **Nhân viên gỡ mục chờ đang giữ đề xuất `pending`**: đề xuất thành `superseded`, slot được xét cho người
  kế tiếp (AC-6.3, D-29).
- **Mức ưu tiên của bệnh nhân thay đổi sau khi vào danh sách chờ**: không sửa được trong MVP; nhân viên gỡ
  rồi thêm lại và thời điểm vào được tính lại (FR-030, D-30).
- **Hủy lại lịch hẹn được tạo từ đề xuất**: là một lần hủy lịch đang hoạt động nên kích hoạt xét đề xuất
  lại (BR-01); mục chờ của người vừa hủy đã `fulfilled` nên không còn là ứng viên (BR-03 a).
- **Nhân viên đổi giờ slot khi đang có đề xuất `pending`**: không phải sự kiện kích hoạt (BR-13); đề xuất
  vẫn gắn với slot đó và hiển thị giờ hiện hành của slot. Lead time không được kiểm lại (R-26,
  `bai-nop/day2/design-context/ImpactAnalysis.md:136`, hạn chế Human đã chấp nhận); nếu giờ bắt đầu mới đã qua lúc
  bệnh nhân chấp nhận thì bị từ chối 409 `Khung giờ không còn khả dụng`, đề xuất giữ `pending` (FR-033, D-46).
- **Khởi động lại ứng dụng khi đang có đề xuất `pending`**: trạng thái đề xuất không mất; đề xuất quá hạn
  trong thời gian ứng dụng dừng được chuyển `expired` ở lượt quét đầu tiên sau khi chạy lại; lượt này chạy ngay khi
  ứng dụng khởi động, sau migrate và seed (D-50).
- **Offer Engine gặp lỗi sau khi hủy hoặc mở lại đã commit**: thao tác vẫn thành công, slot giữ
  `available`, lỗi ghi log mức error kèm mã slot và lý do kích hoạt, không tự khôi phục; nhân viên xử lý thủ
  công (AC-2.12, FR-024, D-32).
- **Cấu hình thời hạn phản hồi sai** (không phải số nguyên, nhỏ hơn 1 hoặc lớn hơn 29): ứng dụng báo lỗi và
  không khởi động; nhờ giới hạn này hạn phản hồi luôn kết thúc trước giờ bắt đầu slot ít nhất 1 phút vì đề
  xuất chỉ được tạo khi còn từ 30 phút trở lên (AC-4.11, FR-011, D-33).
- **Múi giờ**: máy chủ chạy UTC nhưng mọi phép tính hạn phản hồi, lead time, trùng giờ dùng giờ
  Asia/Ho_Chi_Minh (HT-GAP-23).
- **Dữ liệu slot chồng giờ của cùng bác sĩ** (HT-GAP-05): luật trùng giờ so khoảng thời gian nên vẫn áp
  dụng được, nhưng kết quả phụ thuộc chất lượng dữ liệu slot.
- **Dữ liệu mẫu bị đặt lại khi khởi động** (HT-GAP-01, HT-GAP-02): có thể xung đột với lịch hẹn tạo từ đề
  xuất trên các slot mẫu; là rủi ro hiện trạng, ngoài phạm vi sửa của tính năng này.

## Requirements *(mandatory)*

### Functional Requirements

Mỗi yêu cầu ghi mã quy tắc nghiệp vụ trong ngoặc vuông và nguồn quyết định trong ngoặc đơn.

- **FR-001**: Hệ thống PHẢI cho phép nhân viên thêm một bệnh nhân vào danh sách chờ với: bệnh nhân,
  chuyên khoa, bác sĩ chỉ định (tùy chọn) và mức ưu tiên y tế do nhân viên gán, thuộc đúng ba mức
  `urgent` > `high` > `normal`; thời điểm vào danh sách chờ do hệ thống ghi nhận lúc thêm. [BR-02]
  (Human D-02, D-19)
- **FR-002**: Hệ thống PHẢI bảo đảm mỗi bệnh nhân có tối đa một mục chờ `active` cho mỗi chuyên khoa,
  kể cả khi có yêu cầu thêm đồng thời; yêu cầu vi phạm bị từ chối với thông báo tiếng Việt. [BR-02]
  (Human D-20)
- **FR-003**: Hệ thống PHẢI từ chối yêu cầu thêm mục chờ có dữ liệu không hợp lệ (thiếu trường bắt buộc,
  mức ưu tiên ngoài danh sách cho phép, bệnh nhân, chuyên khoa hoặc bác sĩ không tồn tại, bác sĩ không
  thuộc chuyên khoa đã chọn) với thông báo tiếng Việt, không đổi âm thầm giá trị. [BR-02, BR-03] (AI đề
  xuất kiểm tra đầu vào suy từ D-02, D-04; tránh lặp HT-GAP-05, HT-GAP-09)
- **FR-004**: Chỉ nhân viên được thêm, xem và gỡ mục chờ; bệnh nhân không tự đăng ký vào danh sách chờ
  trong phiên bản này. [BR-02, BR-14] (Human D-19, D-22)
- **FR-005**: Hệ thống PHẢI xét tạo đề xuất cho một slot chỉ khi slot trở về `available` do (a) hủy một
  lịch hẹn đang hoạt động (`booked` hoặc `confirmed`) hoặc (b) nhân viên mở lại một slot đang bị chặn;
  việc xét diễn ra sau khi thao tác hủy hoặc mở lại đã hoàn tất thành công. [BR-01] (Human D-05)
- **FR-006**: Hệ thống KHÔNG ĐƯỢC tạo đề xuất cho slot mới tạo, slot do dữ liệu mẫu nạp, hoặc khi nhân
  viên chỉ đổi giờ một slot. [BR-13] (Human D-05)
- **FR-007**: Một mục chờ chỉ là ứng viên của slot khi thỏa đồng thời: (a) mục chờ `active`; (b) cùng
  chuyên khoa với bác sĩ của slot; (c) nếu mục chờ chỉ định bác sĩ thì slot phải của đúng bác sĩ đó;
  (d) bệnh nhân không có lịch hẹn đang hoạt động trùng giờ với slot; (e) bệnh nhân chưa từ chối hoặc để
  hết hạn đề xuất của chính slot đó, xét theo bệnh nhân kể cả khi mục chờ bị gỡ rồi thêm lại (D-38), đề xuất
  `superseded` không tính (D-39); (f) bệnh nhân không đang giữ đề xuất `pending` trùng giờ với slot.
  "Trùng giờ" theo định nghĩa ở FR-031. Mục không thỏa bị bỏ qua và hệ thống xét mục kế tiếp. Mục chờ đang
  giữ đề xuất `pending`: xem FR-010 (b). [BR-03, BR-15, BR-05] (Human D-04, D-06,
  D-08, D-09, D-15, D-25, D-31, D-38, D-39)
- **FR-008**: Trong các ứng viên hợp lệ, hệ thống PHẢI chọn theo thứ tự: mức ưu tiên giảm dần, rồi thời
  điểm vào danh sách chờ tăng dần, rồi mã mục chờ tăng dần; không chọn ngẫu nhiên, không FIFO thuần.
  [BR-04] (Human D-03)
- **FR-009**: Hệ thống KHÔNG ĐƯỢC tạo đề xuất nếu slot bắt đầu trong vòng dưới 30 phút kể từ thời điểm
  xét, áp dụng cả khi xét lần đầu lẫn khi chuyển người kế tiếp. [BR-16] (Human D-10)
- **FR-010**: Tính duy nhất của đề xuất `pending`, được bảo đảm kể cả khi các sự kiện kích hoạt hoặc
  lượt quét xảy ra đồng thời: (a) mỗi slot tại một thời điểm có tối đa một đề xuất `pending`; (b) mỗi mục
  chờ tại một thời điểm có tối đa một đề xuất `pending`, nên mục chờ đang giữ đề xuất `pending` không được
  xét làm ứng viên cho slot khác cho tới khi đề xuất đó kết thúc (`accepted`, `declined`, `expired`,
  `superseded`). Mục chờ ở chuyên khoa khác của cùng bệnh nhân vẫn có thể có đề xuất `pending` riêng,
  nhưng vẫn chịu FR-007 (f). [BR-05, BR-15] (Human D-16, D-25)
- **FR-011**: Mỗi đề xuất PHẢI có hạn phản hồi bằng thời điểm tạo cộng thời hạn cấu hình
  `OFFER_TTL_MINUTES`: số nguyên từ 1 đến 29 phút (nhỏ hơn lead time 30 phút của FR-009, BR-16), mặc định 15
  khi không cấu hình, thay đổi được mà không sửa mã. Giá trị không phải số nguyên hoặc ngoài khoảng 1 đến 29
  thì ứng dụng báo lỗi rõ ràng và không khởi động, không tự thay bằng giá trị mặc định; biến được đặt nhưng
  rỗng cũng là giá trị sai. [BR-06, BR-16] (Human D-01, D-33, D-48)
- **FR-012**: Mọi phép tính thời gian của tính năng (hạn phản hồi, lead time, trùng giờ) PHẢI dùng múi
  giờ Asia/Ho_Chi_Minh (UTC+7); ngày giờ slot do nhân viên nhập được hiểu là giờ địa phương. [BR-06,
  BR-16] (Human D-21; HT-GAP-23)
- **FR-013**: Khi không còn ứng viên hợp lệ, slot giữ `available` và không có xử lý nào thêm. [BR-12]
  (Human D-11)
- **FR-014**: Bệnh nhân PHẢI xem được trong ứng dụng danh sách đề xuất của chính mình, sắp xếp mới nhất
  trước; mỗi đề xuất có bác sĩ, chuyên khoa, phòng, ngày giờ khám, trạng thái, hạn phản hồi; đề xuất
  `superseded` hiển thị thông báo theo nguyên nhân: "Khung giờ không còn khả dụng" khi slot đã có chủ,
  "Đề xuất không còn hiệu lực" khi nhân viên gỡ mục chờ; cả hai không còn thao tác phản hồi. Không có SMS,
  email, thông báo đẩy và không có trạng thái đã đọc/chưa đọc. [BR-11, BR-10] (Human D-07, D-14, D-18, D-35)
- **FR-015**: Khi bệnh nhân chấp nhận một đề xuất hợp lệ, hệ thống PHẢI trong một thao tác nguyên tử: tạo
  lịch hẹn trạng thái `booked`, chuyển slot sang `booked`, chuyển mục chờ sang `fulfilled`, chuyển đề
  xuất sang `accepted`; lịch hẹn tạo ra đi theo luồng xác nhận và hủy hiện có. Yêu cầu chấp nhận phải kèm
  hình thức khám (FR-026) và qua bước kiểm tra lại trùng giờ (FR-027). [BR-07] (Human D-17, D-26, D-27)
- **FR-016**: Khi bệnh nhân từ chối, đề xuất chuyển `declined` và hệ thống xét người kế tiếp cho slot đó;
  mục chờ của bệnh nhân giữ `active` (không bị gỡ khỏi danh sách chờ) nhưng bệnh nhân không được đề xuất
  lại đúng slot đó. Nếu slot của đề xuất không còn `available` thì áp dụng FR-032 thay cho quy tắc này.
  [BR-08] (Human D-08, D-34)
- **FR-017**: Đề xuất `pending` quá hạn PHẢI được chuyển `expired` bởi cơ chế quét định kỳ với độ trễ tối
  đa 60 giây sau hạn khi dùng chu kỳ quét mặc định (chu kỳ đặt sát 60 có thể vượt, hạn chế đã chấp
  nhận ở D-41), sau đó hệ thống xét người kế tiếp; bệnh nhân để hết hạn không được đề xuất lại đúng
  slot đó và vẫn ở trong danh sách chờ. Nếu slot của đề xuất không còn `available` thì áp dụng FR-032 thay
  cho quy tắc này. Chu kỳ quét cấu hình bằng `OFFER_SWEEP_INTERVAL_SECONDS`: số nguyên từ 5 đến 60 giây, mặc
  định 30; giá trị sai, kể cả biến được đặt nhưng rỗng, thì ứng dụng báo lỗi và không khởi động (D-41, D-48). Lỗi của một lượt quét được ghi log mức
  error và không dừng các lượt sau; `GET /health` không đổi (D-42). [BR-09] (Human D-09, D-12, D-34, D-41, D-42,
  D-48)
- **FR-018**: Phản hồi (chấp nhận hoặc từ chối) gửi sau hạn phản hồi PHẢI bị từ chối kể cả khi đề xuất
  chưa được cơ chế quét chuyển sang `expired`. Trong khoảng trễ trước lượt quét, đề xuất đó hiển thị như đã
  hết hạn ("Đề xuất đã hết hạn") và không còn thao tác phản hồi. [BR-06, BR-09] (AI đề xuất suy ra từ D-01, D-09; Human
  checkpoint)
- **FR-019**: Trong lúc một đề xuất đang `pending`, slot vẫn `available` và luồng đặt lịch trực tiếp hiện
  có không đổi; ai giữ được slot trước (đặt trực tiếp, nhân viên chặn giờ hoặc chấp nhận đề xuất) thì
  thắng, an toàn cả khi các thao tác xảy ra đồng thời; đề xuất còn lại chuyển `superseded` và hiển thị cho
  bệnh nhân theo FR-014. Đây là trade-off Human đã chấp nhận: ưu tiên không phá
  luồng cũ hơn tính công bằng tuyệt đối cho người đang chờ (rủi ro Fairness). [BR-10] (Human D-18)
- **FR-020**: Mọi chuyển trạng thái của đề xuất chỉ xuất phát từ `pending`; `accepted`, `declined`,
  `expired`, `superseded` là trạng thái cuối. Mục chờ chỉ chuyển từ `active` sang `fulfilled` hoặc
  `removed`. [BR-07, BR-08, BR-09, BR-10] (AI đề xuất từ vòng đời trạng thái do Human chốt)
- **FR-021**: Bệnh nhân chỉ xem và phản hồi được đề xuất của chính mình; kiểm tra quyền sở hữu thực hiện
  ở tầng nghiệp vụ, so `patient_id` của đề xuất với bệnh nhân của người dùng đã xác thực (`req.user`), không dựa
  vào mã bệnh nhân gửi trong thân yêu cầu hoặc tham số; xác thực demo giả mạo được (HT-GAP-12) nên kiểm tra này
  chặn truy cập chéo giữa các tài khoản, không chống mạo danh bằng header; bệnh nhân không thấy danh sách
  chờ, vị trí hàng chờ hay thông tin bệnh nhân khác. [BR-14] (Human D-22)
- **FR-022**: Nhân viên PHẢI xem được danh sách chờ (mặc định các mục `active`) kèm đề xuất `pending`
  hiện tại của từng mục (khung giờ, hạn phản hồi); lịch sử đề xuất đã từ chối hoặc hết hạn nằm ngoài
  phạm vi. [BR-14] (Human D-13, D-22, D-36)
- **FR-023** (Could): Nhân viên PHẢI gỡ được một mục chờ `active`, chuyển nó sang `removed`; mục `removed`
  không còn là ứng viên; nếu mục chờ đang giữ đề xuất `pending` thì áp dụng FR-029. [BR-02, BR-03]
  (Human: vòng đời mục chờ, Could Have; D-29)
- **FR-024**: Tính năng PHẢI giữ nguyên hợp đồng của 16 endpoint (sửa lỗi 500 về đúng mã lỗi đã mô tả theo
  Nguyên tắc I v1.0.1 không tính là đổi hợp đồng, ví dụ D3-27, D3-29) và để 14 kiểm thử hiện có vẫn đạt; lỗi
  khi xét đề xuất KHÔNG ĐƯỢC làm thất bại hoặc đổi kết quả của thao tác hủy, mở lại, từ chối hay gỡ mục chờ
  đã hoàn tất. Lỗi đó PHẢI được ghi log mức error kèm mã slot và lý do kích hoạt; slot giữ `available` nên
  không mất dữ liệu và không đặt trùng. Phiên bản này không có cơ chế khôi phục tự động: Human chấp nhận rủi
  ro bỏ lỡ một lần kích hoạt và nhân viên xử lý thủ công như hiện nay. Cơ chế transactional outbox chỉ được
  ghi nhận là cải tiến Should Have cho phiên bản sau (không thuộc phạm vi này), cân nhắc khi tỉ lệ lỗi Engine
  thực tế hoặc yêu cầu độ tin cậy cao hơn đòi hỏi. [BR-01, BR-10] (Human D-24, D-32; Constitution I)
- **FR-025**: Mọi thông báo lỗi của chức năng mới PHẢI bằng tiếng Việt, ngắn, không lộ câu lệnh, tên bảng
  hay dấu vết kỹ thuật. (Constitution: Ràng buộc kỹ thuật bổ sung; HT-GAP-06)
- **FR-026**: Yêu cầu chấp nhận đề xuất PHẢI kèm hình thức khám do bệnh nhân chọn, là `in_person` hoặc
  `online`; thiếu hoặc giá trị khác bị từ chối với thông báo tiếng Việt, không đổi âm thầm (khác
  HT-GAP-09), đề xuất giữ `pending`; lịch hẹn tạo ra mang đúng hình thức đã chọn. [BR-07] (Human D-26)
- **FR-027**: Tại thời điểm chấp nhận, hệ thống PHẢI kiểm tra lại luật trùng giờ: nếu bệnh nhân đã có lịch
  hẹn đang hoạt động trùng giờ với slot (theo FR-031) thì từ chối chấp nhận với thông báo tiếng Việt về xung
  đột, không tạo lịch hẹn, và đề xuất giữ `pending` cho tới khi bệnh nhân từ chối hoặc hết hạn. [BR-07,
  BR-03] (Human D-27)
- **FR-028**: Việc bệnh nhân tự đặt lịch trực tiếp KHÔNG tự động đóng hay đổi trạng thái mục chờ của bệnh
  nhân; điều kiện FR-007 (d) vẫn loại bệnh nhân khỏi các slot trùng giờ với lịch đã đặt; nhân viên gỡ mục
  chờ thủ công nếu cần (FR-023). [BR-03, BR-02] (Human D-28)
- **FR-029**: Khi nhân viên gỡ một mục chờ đang giữ đề xuất `pending`, trong cùng thao tác gỡ đề xuất đó
  PHẢI chuyển `superseded`; sau khi thao tác gỡ hoàn tất, hệ thống xét người kế tiếp cho slot đó theo
  FR-007 đến FR-013. [BR-02, BR-10] (Human D-29)
- **FR-030**: Trong phiên bản này nhân viên KHÔNG sửa được mức ưu tiên hoặc bác sĩ chỉ định của một mục chờ
  đã thêm; muốn thay đổi thì gỡ (FR-023) rồi thêm lại, khi đó thời điểm vào danh sách chờ là thời điểm thêm
  mới (FR-001). Đây là hạn chế đã biết, cân nhắc ở phiên bản sau khi cần đánh giá lại lâm sàng. [BR-02,
  BR-04] (Human D-30)
- **FR-031**: Hai khoảng thời gian được coi là trùng giờ khi cùng ngày và giao nhau theo khoảng nửa mở
  `[giờ bắt đầu, giờ kết thúc)`, tức giờ bắt đầu của mỗi khoảng nhỏ hơn giờ kết thúc của khoảng kia; hai
  khoảng chỉ chạm mép (ví dụ 08:00-08:30 và 08:30-09:00) không trùng; so sánh theo giờ Asia/Ho_Chi_Minh
  (FR-012). Định nghĩa này dùng cho FR-007 (d), (f) và FR-027. [BR-03, BR-15] (Human D-31, D-21)
- **FR-032**: Khi slot của một đề xuất `pending` không còn `available` vì đã bị luồng khác giữ (ví dụ đặt
  trực tiếp), đề xuất PHẢI chuyển `superseded` khi hệ thống phát hiện: chậm nhất ở lượt quét kế tiếp (tối đa
  60 giây với chu kỳ quét mặc định, D-41) hoặc ngay khi bệnh nhân chấp nhận hoặc từ chối đề xuất đó. Hệ thống
  KHÔNG xét người kế tiếp vì slot đã có chủ; từ chối hoặc hết hạn một đề xuất mà slot không còn `available`
  thì đề xuất chuyển `superseded` (không phải `declined` hay `expired`) và không có đề xuất mới. Đề xuất
  `superseded` vẫn hiển thị trong danh sách đề xuất của bệnh nhân theo FR-014 (nguyên nhân slot đã có chủ);
  mục chờ của bệnh nhân giữ `active`. [BR-10, BR-11] (Human D-34)
- **FR-033**: Khi bệnh nhân chấp nhận một đề xuất mà giờ bắt đầu slot theo giờ Asia/Ho_Chi_Minh đã qua (có thể
  xảy ra khi nhân viên đổi giờ slot sau khi đề xuất được tạo, R-26), hệ thống PHẢI từ chối 409 `Khung giờ không
  còn khả dụng`; đề xuất giữ `pending`, không tạo lịch hẹn, slot không đổi; bệnh nhân vẫn từ chối được. [BR-07]
  (Human D-46)

### Business Rules (danh mục cố định của tính năng)

Quy tắc hiện có giữ mã `HT-BR-xx` (`context/boi-canh-chung/02-quy-tac-nghiep-vu.md`); quy tắc mới dưới
đây không mâu thuẫn với `HT-BR`. Cột "Nguồn" là quyết định của Human (mục Clarifications).

| Mã | Quy tắc | Nguồn | FR |
| --- | --- | --- | --- |
| BR-01 | Kích hoạt chỉ khi slot về `available` do hủy lịch hẹn đang hoạt động hoặc nhân viên mở lại slot | D-05; xử lý khi Engine lỗi do D-32 | FR-005, FR-024 |
| BR-02 | Chỉ nhân viên thêm vào danh sách chờ, gán 1 trong 3 mức ưu tiên; tối đa một mục chờ `active` mỗi chuyên khoa | D-02, D-19, D-20; làm rõ bởi D-28, D-29, D-30 | FR-001 đến FR-004, FR-023, FR-028 đến FR-030 |
| BR-03 | Lọc ứng viên theo 6 điều kiện (a) đến (f) | D-04, D-06, D-08, D-09, D-15; làm rõ bởi D-28, D-31, D-38, D-39, D-40 | FR-007, FR-027, FR-028, FR-031 |
| BR-04 | Thứ tự chọn: ưu tiên giảm dần, thời điểm vào tăng dần, mã tăng dần | D-03 | FR-008 |
| BR-05 | Tính duy nhất của đề xuất `pending`: mỗi slot tối đa một đề xuất `pending` và mỗi mục chờ tối đa một đề xuất `pending` | D-16, D-25 | FR-010, FR-007 |
| BR-06 | Hạn phản hồi 15 phút, cấu hình được (số nguyên 1 đến 29), theo giờ Asia/Ho_Chi_Minh | D-01, D-21; khoảng hợp lệ do D-33 | FR-011, FR-012, FR-018 |
| BR-07 | Chấp nhận: tạo lịch `booked`, slot `booked`, mục chờ `fulfilled`, đề xuất `accepted` trong một giao dịch | D-17; làm rõ bởi D-26, D-27, D-46 | FR-015, FR-026, FR-027, FR-033 |
| BR-08 | Từ chối: `declined`, xét người kế tiếp, giữ trong danh sách chờ, không đề xuất lại slot đó | D-08 | FR-016 |
| BR-09 | Hết hạn: `expired` bởi lượt quét định kỳ (trễ tối đa 60 giây với chu kỳ quét mặc định), xét người kế tiếp | D-09, D-12; làm rõ bởi D-41, D-42 | FR-017, FR-018 |
| BR-10 | Slot vẫn `available` khi có đề xuất `pending`; ai giữ slot trước thắng; đề xuất còn lại `superseded` | D-18; thời điểm phát hiện và xử lý khi từ chối, hết hạn do D-34; trạng thái `superseded` dùng chung khi gỡ mục chờ, D-29 | FR-019, FR-014, FR-029, FR-032 |
| BR-11 | Thông báo trong ứng dụng, bệnh nhân tự xem danh sách đề xuất, mới nhất trước | D-07, D-14 | FR-014 |
| BR-12 | Hết ứng viên: slot giữ `available` | D-11 | FR-013 |
| BR-13 | Không kích hoạt với slot mới tạo, dữ liệu mẫu hoặc khi nhân viên chỉ đổi giờ slot | D-05 | FR-006 |
| BR-14 | Quyền sở hữu và riêng tư của đề xuất và danh sách chờ | D-22 | FR-004, FR-021, FR-022 |
| BR-15 | Bệnh nhân đang giữ đề xuất `pending` trùng giờ: xem BR-03 (f); giữ mã riêng để truy vết D-15 | D-15; làm rõ bởi D-31 | FR-007, FR-031 |
| BR-16 | Lead time 30 phút theo giờ Asia/Ho_Chi_Minh | D-10, D-21 | FR-009, FR-012 |

### Key Entities *(include if feature involves data)*

- **Mục chờ (Waiting List Entry)** - mới: một nhu cầu khám đang chờ của một bệnh nhân. Thuộc tính:
  bệnh nhân, chuyên khoa, bác sĩ chỉ định (tùy chọn), mức ưu tiên (`urgent`, `high`, `normal`), thời
  điểm vào danh sách chờ, trạng thái (`active`, `fulfilled`, `removed`). Mỗi bệnh nhân tối đa một mục
  `active` mỗi chuyên khoa.
- **Đề xuất lịch hẹn (Appointment Offer)** - mới, là thực thể độc lập với vòng đời riêng (không phải một
  trạng thái của lịch hẹn): gắn với một slot, một mục chờ và bệnh nhân của mục chờ đó. Thuộc tính: thời
  điểm tạo, hạn phản hồi, trạng thái (`pending`, `accepted`, `declined`, `expired`, `superseded`), lịch
  hẹn được tạo ra khi `accepted`. Mỗi slot và mỗi mục chờ tại một thời điểm có tối đa một đề xuất
  `pending`.
- **Slot** - hiện có (HT-ENT-05): giữ nguyên hai trạng thái `available`, `booked`; không thêm trạng thái
  "đang giữ cho đề xuất".
- **Lịch hẹn** - hiện có (HT-ENT-06): lịch hẹn tạo từ đề xuất giống hệt lịch hẹn đặt trực tiếp.
- **Bệnh nhân, Chuyên khoa, Bác sĩ** - hiện có, chỉ đọc.

## Success Criteria *(mandatory)*

Các ngưỡng dưới đây do AI đề xuất dựa trên quyết định của Human (D-09, D-12, D-16, D-18, D-22); Human đã xác
nhận ngưỡng và cách đo ở D-45 (phiên 2026-12-09).

### Measurable Outcomes

- **SC-001**: 100% slot đủ điều kiện (trở nên khả dụng do hủy lịch đang hoạt động hoặc mở lại, còn từ
  30 phút trở lên trước giờ khám, có ít nhất một ứng viên hợp lệ) có đúng một đề xuất được gửi cho ứng
  viên đứng đầu thứ tự chọn, không cần nhân viên gọi điện; ngoại lệ duy nhất là lần kích hoạt mà Offer
  Engine gặp lỗi, và mỗi lần như vậy đều có một dòng log mức error (rủi ro Human chấp nhận, D-32).
- **SC-002**: Bệnh nhân thấy đề xuất mới ngay ở lần mở hoặc làm mới danh sách đề xuất đầu tiên sau khi
  thao tác hủy hoặc mở lại hoàn tất (không cam kết SLA cứng).
- **SC-003**: 100% đề xuất quá hạn được chuyển trạng thái và chuyển cho người kế tiếp trong vòng 60 giây
  sau hạn phản hồi với chu kỳ quét mặc định 30 giây (D-41); với chu kỳ đó, không đề xuất nào ở trạng thái chờ
  phản hồi lâu hơn hạn phản hồi cộng 60 giây.
- **SC-004**: 0 trường hợp một slot có hơn một lịch hẹn đang hoạt động, hoặc một slot hay một mục chờ có
  hơn một đề xuất chờ phản hồi, kể cả trong các kịch bản thao tác đồng thời (chấp nhận cùng đặt trực tiếp, chấp nhận cùng hết hạn,
  hai lượt quét chồng).
- **SC-005**: 0 trường hợp bệnh nhân xem hoặc phản hồi được đề xuất của người khác, hoặc xem được danh
  sách chờ.
- **SC-006**: 100% hành vi hiện có được giữ nguyên: 16 chức năng giao tiếp hiện có không đổi hợp đồng (theo
  Nguyên tắc I v1.0.1) và toàn bộ 14 kiểm thử hiện có vẫn đạt.
- **SC-007**: Bệnh nhân hoàn tất chấp nhận hoặc từ chối một đề xuất bằng một thao tác từ danh sách đề
  xuất, trong dưới 1 phút kể từ khi mở danh sách.
- **SC-008**: Nhân viên biết slot nào đang được đề xuất cho ai và hạn phản hồi đến khi nào chỉ bằng
  một lần xem danh sách chờ, không cần liên hệ bệnh nhân.

## Assumptions

- Chỉ hai vai trò `patient` và `staff`; bác sĩ không đăng nhập và không nhận thông báo; không có Admin.
- Mức ưu tiên y tế được nhân viên đánh giá ngoài hệ thống; hệ thống không suy luận mức ưu tiên từ dữ
  liệu y tế (bảng bệnh nhân không có dữ liệu y tế, HT-ENT-01).
- Luồng đặt lịch trực tiếp giữ nguyên, kể cả việc vẫn cho đặt trùng giờ (HT-GAP-03) và không đóng mục
  chờ (D-28); luật trùng giờ chỉ áp dụng cho luồng đề xuất, khi chọn ứng viên (BR-03) và khi chấp nhận
  (D-27).
- Xác thực demo giả mạo được (HT-GAP-12); an toàn dữ liệu dựa vào kiểm tra quyền sở hữu ở tầng nghiệp vụ.
- Bệnh nhân dùng giao diện web hiện có và tự mở hoặc làm mới danh sách đề xuất; hệ thống không chủ
  động đẩy thông báo.
- Lịch hẹn tạo từ đề xuất được nhân viên xác nhận theo luồng hiện có (HT-BR-10).
- Danh sách chờ không có dữ liệu mẫu; dữ liệu mẫu hiện có không bị ghi đè hay mở rộng bởi tính năng này.
- US-06 (Could) vẫn được hiện thực, làm sau các story Must và Should (D-43).
- Hạn chế đã biết R-24 (Human chấp nhận cho MVP; `bai-nop/day2/design-context/ImpactAnalysis.md` mục 1.6): slot đã
  `available` trước khi có mục chờ phù hợp, hoặc bị bỏ qua vì ứng viên đứng đầu đang giữ đề xuất khác (D-25), không
  được đề xuất lại cho tới sự kiện kích hoạt kế tiếp của chính slot đó (D-05, D-11); thêm mục chờ không kích hoạt.
- Hạn chế đã biết R-25 (Human chấp nhận cho MVP, cùng nguồn): bệnh nhân tự đặt lịch trực tiếp vẫn giữ mục chờ
  `active` (D-28) nên có thể nhận thêm một lịch không trùng giờ cho cùng nhu cầu; nhân viên gỡ mục chờ thủ công
  (FR-023).
- Phụ thuộc: luồng hủy lịch (HT-BR-09), mở lại slot (HT-BR-15), đặt lịch (HT-BR-05 đến HT-BR-08) và
  danh sách lịch hẹn của nhân viên (HT-BR-11) hiện có.

### Ngoài phạm vi phiên bản này

- Bệnh nhân tự đăng ký vào danh sách chờ (Won't).
- Đổi lịch trực tiếp (nhân viên chuyển lịch hẹn sang slot khác), bác sĩ đổi lịch hàng loạt, vai trò
  Admin, đăng nhập cho bác sĩ, thông báo cho bác sĩ (Won't).
- SMS, email, thông báo đẩy; trạng thái đã đọc/chưa đọc của đề xuất.
- Lịch sử từ chối/hết hạn cho nhân viên.
- Cam kết SLA cứng về độ trễ.
- Sửa mức ưu tiên hoặc bác sĩ chỉ định của mục chờ đã thêm (hạn chế đã biết, D-30).
- Tự động đóng mục chờ khi bệnh nhân tự đặt lịch trực tiếp (D-28).
- Cảnh báo hoặc tự xử lý mục chờ chỉ định bác sĩ không còn slot (D-40); giám sát sweeper ngoài log (D-42).
- Cơ chế khôi phục tự động khi Offer Engine lỗi sau commit (ví dụ transactional outbox): cải tiến Should Have
  cho phiên bản sau (D-32).

## Câu hỏi mở (Cần xác nhận)

Bảng ghi các điểm từng thiếu nguồn quyết định. Mã giữ nguyên để truy vết. Sau phiên clarify 4, cả chín
câu hỏi đều đã có quyết định của Human; không còn câu hỏi nghiệp vụ nào Cần xác nhận. Phiên 2026-12-09 ghi thêm D-38
đến D-46 cho các điểm còn mở của thiết kế WB-2 (MB-01 đến MB-03, MR-01, MR-02, RSK-21, MA-03 đến MA-08), ngưỡng SC
(CHK033) và chặn chấp nhận slot đã bắt đầu (finding I2 của `/speckit-analyze`); bố cục thẻ đề xuất hoãn tới trước
các task giao diện (T119; đã chốt ở phiên 2026-12-10, D-52). Năm điểm thiết kế mức hiện thực CX-01 đến CX-05 (giá trị `lock_timeout`, nhãn tiếng Việt
trên giao diện, thời điểm soạn ADR-008, cách đo coverage, thời điểm lượt quét đầu tiên) không phải quy tắc nghiệp vụ
nên ghi ở `tasks.md` (mục "Phân tách nguồn quyết định"), kèm lý do và người trả lời. CX-03 đã giải quyết ngày
2026-12-09; CX-01, CX-05, CX-02 và CX-04 đã chốt ở phiên 2026-12-10 (D-49, D-50, D-53, D-54); không còn điểm CX nào
mở.

| Mã | Thiếu gì | Vì sao quan trọng | Trạng thái | Kết quả (quyết định của Human) |
| --- | --- | --- | --- | --- |
| OQ-01 | Hình thức khám (trực tiếp hay online) của lịch hẹn tạo khi chấp nhận đề xuất | Lịch hẹn bắt buộc có hình thức khám (HT-ENT-06) | **Đã giải quyết** (D-26, 2026-11-25) | Bệnh nhân bắt buộc chọn `in_person` hoặc `online`; thiếu hoặc sai bị từ chối 400 (FR-026, AC-3.10, AC-3.11) |
| OQ-02 | Một mục chờ có được giữ nhiều đề xuất `pending` cho các slot khác giờ không | Một nhu cầu khám có thể sinh hai lịch hẹn | **Đã giải quyết** (D-25, 2026-11-25) | Mỗi mục chờ tối đa một đề xuất `pending` (BR-05, FR-010, AC-2.14, AC-2.15) |
| OQ-03 | Có kiểm tra lại luật trùng giờ tại thời điểm chấp nhận không | Có thể tạo hai lịch trùng giờ cho một bệnh nhân | **Đã giải quyết** (D-27, 2026-11-25) | Kiểm tra lại; trùng thì từ chối 409, đề xuất giữ `pending` (FR-027, AC-3.12) |
| OQ-04 | Mục chờ có tự đóng khi bệnh nhân tự đặt lịch trực tiếp không | Bệnh nhân đã có lịch vẫn có thể nhận đề xuất | **Đã giải quyết** (D-28, 2026-11-25) | Không tự đóng; BR-03 (d) loại slot trùng giờ; nhân viên gỡ thủ công (FR-028, AC-2.17) |
| OQ-05 | Hạn phản hồi khi thời hạn cấu hình lớn hơn lead time 30 phút (hạn có thể vượt giờ bắt đầu khám) | Bệnh nhân có thể chấp nhận một slot đã bắt đầu | **Đã giải quyết** (D-33, 2026-11-25, rà soát bảo mật và độ tin cậy Activity 2) | `OFFER_TTL_MINUTES` chỉ nhận số nguyên 1 đến 29, mặc định 15; ngoài khoảng thì báo lỗi và không khởi động (FR-011, AC-4.3, AC-4.11) |
| OQ-06 | Gỡ một mục chờ đang có đề xuất `pending` thì đề xuất xử lý thế nào | Ảnh hưởng US-06 và trạng thái slot | **Đã giải quyết** (D-29, 2026-11-25) | Đề xuất chuyển `superseded`, Offer Engine xét người kế tiếp (FR-029, AC-6.3) |
| OQ-07 | Khôi phục khi việc xét đề xuất gặp lỗi sau khi hủy hoặc mở lại (slot trống không được đề xuất) | Slot có thể bị bỏ lỡ cho tới lần kích hoạt sau | **Đã giải quyết** (D-32, 2026-11-25, rà soát bảo mật và độ tin cậy Activity 2) | Human chấp nhận rủi ro cho MVP: log mức error kèm mã slot và lý do, thao tác gốc vẫn thành công, nhân viên xử lý thủ công; transactional outbox là cải tiến Should Have phiên bản sau (FR-024, AC-2.12) |
| OQ-08 | Nhân viên có sửa mức ưu tiên hoặc bác sĩ chỉ định của mục chờ sau khi thêm không | Mức ưu tiên có thể đổi theo tình trạng bệnh | **Đã giải quyết** (D-30, 2026-11-25) | Không sửa trong MVP; hạn chế đã biết; gỡ rồi thêm lại (FR-030) |
| OQ-09 | Định nghĩa chính xác "trùng giờ" | Quyết định ai bị loại theo BR-03 d, f | **Đã giải quyết** (D-31, 2026-11-25) | Khoảng nửa mở `[start_time, end_time)` cùng ngày giao nhau, chạm mép không trùng, theo giờ Asia/Ho_Chi_Minh (FR-031, AC-2.16) |
