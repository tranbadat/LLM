# Security and Reliability Review - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Bước 5.1: Security and Reliability Review |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | Bước 4: `ComponentDesign.md`, `InteractionFlow.md`, `ApiEventCatalogue.md`, `DataModel.md`, `StateTransition.md` |
| Bước kế tiếp | `RequirementTraceability.md` (Bước 5.2) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | Requirement Context: `BusinessRules.md` (BR-01 đến BR-16), `AcceptanceCriteria.md`, `spec.md` (AC, FR, SC, OQ-05, OQ-07), `RequirementReview.md` (R-16, R-18, R-20 đến R-23) | Business Rules, Acceptance Criteria, yêu cầu bảo mật và độ tin cậy |
| 2 | Design Context: `ArchitectureDecision.md`, `ComponentDesign.md`, `InteractionFlow.md`, `ApiEventCatalogue.md`, `DataModel.md`, `StateTransition.md` | Đối tượng được review |
| 3 | `specs/001-waiting-list/research.md` R-03 đến R-10, R-13; `plan.md` "Rủi ro chính và cách giảm" | Cơ chế đã thiết kế, rủi ro đã biết |
| 4 | `context/boi-canh-chung/07-phi-chuc-nang-va-cau-hinh.md`, `08-khoang-trong.md` | Hiện trạng bảo mật, vận hành; HT-GAP |
| 5 | Human D-07, D-12, D-18, D-22, D-27; D-35, D-36, D-37 (rà soát độc lập Activity 2); D-34 và hạn chế đã biết R-24 đến R-26 (rút ra từ rà soát Activity 1; `spec.md` FR-032, AC-4.9, AC-4.10); quyết định mới ở bước này: D-32 (OQ-07), D-33 (OQ-05) | Quyết định chấp nhận hoặc giảm thiểu rủi ro |

**Quy ước:** Mục 1 đến 4 là **AI đề xuất** (phát hiện rủi ro, đánh giá mức độ, đề xuất mitigation); mục 5 và 6 là **Human quyết định**; mục 7 là **Human checkpoint**. Không thay đổi Business Rules; thiếu thông tin thì ghi Open Question. Mức độ ảnh hưởng: **High** = mất hoặc sai dữ liệu lịch hẹn, lộ dữ liệu bệnh nhân, hoặc sai luồng chính; **Medium** = sai một tình huống, chậm đáng kể hoặc cần can thiệp thủ công; **Low** = ảnh hưởng cục bộ, có cách xử lý tạm. Mã rủi ro `RSK-xx` do tài liệu này đặt.

**Prompt đã dùng** (theo đề bài)

```text
Dựa trên Requirement Context và Design Context, hãy review thiết kế theo bốn góc nhìn: Security &
Privacy; Concurrency & Data Consistency; Failure Handling & Recovery; Business Risks. Với mỗi rủi ro,
hãy xác định: mô tả rủi ro; thành phần hoặc luồng bị ảnh hưởng; mức độ ảnh hưởng (High / Medium /
Low); biện pháp giảm thiểu; có cần Human quyết định hay không. Không thay đổi Business Rules. Nếu
thiếu thông tin, hãy ghi rõ Open Question. Ba tình huống bắt buộc: hai bệnh nhân chấp nhận cùng một
slot gần như đồng thời; notification gửi thất bại nhưng offer vẫn đang đếm thời gian; bệnh nhân chấp
nhận offer sau khi offer đã hết hạn. Xem xét thêm OQ-05 và OQ-07 của spec.md.
```

---

## 1. Security & Privacy (AI đề xuất)

| ID | Rủi ro | Thành phần / luồng | Mức độ | Mitigation | Human cần quyết định |
| --- | --- | --- | :---: | --- | --- |
| RSK-01 | Giả mạo danh tính bằng header `X-Demo-User-Id` (HT-GAP-12) để xem, chấp nhận hoặc từ chối đề xuất của người khác, lấy slot của bệnh nhân ưu tiên cao | `demoAuth`, CMP-09, CMP-07; API-04 đến API-06 | High | Kiểm quyền sở hữu ở `offerService` bằng `offer.patient_id` so với `patientId` mà `demoAuth` tra từ CSDL; không nhận định danh từ body hay query; test AC-2.13, AC-3.7. Xác thực thật nằm ngoài phạm vi (constitution, ADR-002) | Có: đã chấp nhận có kiểm soát ở R-20 (D-22); giữ nguyên |
| RSK-02 | Endpoint mới lộ thông báo PostgreSQL qua lỗi 500 (HT-GAP-06) | CMP-08, CMP-09 | Medium | `safeError` đổi lỗi không lường trước thành `Lỗi máy chủ` sau khi ghi log; bộ xử lý lỗi chung không sửa (research R-09); FR-025 | Không |
| RSK-03 | Dò mã đề xuất: 403 (`Không đủ quyền`) và 404 (`Không tìm thấy đề xuất`) cho biết mã có tồn tại hay không (CHK029) | API-05, API-06 | Low | Không trả nội dung đề xuất của người khác; mã tuần tự vốn đoán được; không có dữ liệu y tế trong đề xuất | Có: giữ thông báo theo AC-3.7 hay đổi |
| RSK-04 | Lộ dữ liệu bệnh nhân cho nhân viên quá mức cần (CHK030), hoặc lộ hàng chờ cho bệnh nhân | API-02, API-04 | Low | API-02 trả tên và số điện thoại bệnh nhân cho nhân viên, nhất quán với danh sách lịch hẹn hiện có của nhân viên (HT-BR-11) và cần cho xử lý thủ công khi Engine lỗi (D-32); chỉ staff gọi được (`requireRole('staff')`); API-04 không có trường danh sách chờ, vị trí, mức ưu tiên (D-22); bệnh nhân gọi API-01 đến API-03 bị 403 (AC-1.7) | Có: Human quyết định phạm vi dữ liệu nhân viên thấy là tên và số điện thoại (**D-36**) |
| RSK-05 | Tham số không an toàn: `"12abc"` được hiểu là 12 (HT-GAP-11), `id` trong body ghi đè `id` đường dẫn (HT-GAP-07); XSS qua dữ liệu mới | CMP-08, CMP-09; `patient.js`, `staff.js` | Low | Kiểm `:id` là số nguyên dương viết đầy đủ; chỉ đọc trường khai báo; mọi giá trị hiển thị đi qua `escapeHtml` | Không |

## 2. Concurrency & Data Consistency (AI đề xuất)

| ID | Rủi ro | Thành phần / luồng | Mức độ | Mitigation | Human cần quyết định |
| --- | --- | --- | :---: | --- | --- |
| RSK-06 | **[Tình huống bắt buộc 1]** Hai bệnh nhân chấp nhận cùng một slot gần như đồng thời (phân tích mục 4.1) | CMP-07, `bookAppointment`, CMP-01; API-05, HT-API-12 | High | Năm lớp: `one_pending_offer_per_slot` (không thể có hai đề xuất `pending` cho một slot); khóa dòng slot ở cả chấp nhận và đặt trực tiếp; sau khi khóa slot, đọc lại đề xuất `for update` và dừng với 409 `Đề xuất không còn hiệu lực` nếu không còn `pending`, TRƯỚC khi xét slot; cập nhật có điều kiện `status = 'pending' and expires_at > now()` và kiểm số dòng của mọi câu lệnh có điều kiện; `one_active_appointment_per_slot`. Test đồng thời AC-2.11, AC-3.4, AC-3.5 (Nguyên tắc VIII) | Không: cơ chế theo D-16, D-18, Nguyên tắc V đã chốt |
| RSK-07 | Hai lượt quét chạy chồng hoặc nhiều tiến trình cùng quét, đổi một đề xuất hai lần hoặc tạo hai đề xuất mới | CMP-02, CMP-01 | Medium | Câu lệnh có điều kiện trả về dòng đã đổi; cờ "đang chạy" trong tiến trình; `one_pending_offer_per_slot`; test AC-4.7 | Không |
| RSK-08 | Hai giao dịch Engine chọn cùng một bệnh nhân cho hai slot trùng giờ qua hai mục chờ khác chuyên khoa | CMP-01 | Medium | Khóa dòng `patients` rồi kiểm lại BR-03 (d), (f) trước khi chèn (research R-05); `one_pending_offer_per_entry` cho cùng mục chờ | Không |
| RSK-09 | Bệnh nhân tự đặt trực tiếp một lịch trùng giờ đúng lúc đang chấp nhận đề xuất: luồng đặt cũ không khóa dòng bệnh nhân và không có luật trùng giờ (HT-GAP-03), nên lần kiểm tra lại của D-27 có thể không thấy | CMP-07, HT-API-12 | Low | Kiểm lại trùng giờ trong giao dịch có khóa dòng bệnh nhân (research R-13); cửa sổ rất hẹp và chỉ ảnh hưởng chính bệnh nhân đó; không sửa luồng đặt cũ (Nguyên tắc I) | Có: chấp nhận là giới hạn đã biết hay sửa luồng cũ |
| RSK-10 | Khe hở mở lại slot (HT-GAP-10, R-14): slot về `available` khi còn lịch hoạt động, Engine tạo đề xuất cho slot thực ra đã có chủ, chấp nhận sau đó va chỉ mục duy nhất | `slotService.updateSlot`, CMP-01, CMP-07 | High (khớp R-14 của rà soát Activity 1) | Đưa nhánh mở lại vào giao dịch có khóa dòng, đếm lịch hoạt động trong giao dịch (research R-04); nhánh chặn giờ (đặt `booked`) cũng chạy trong giao dịch có khóa dòng (D-37), nên mọi đường đổi `slots.status` của `updateSlot` đều theo Nguyên tắc V; hợp đồng HT-API-11 giữ nguyên; 3 test cũ (dòng 152, 163, 191) phải xanh; lỗi chỉ mục nếu vẫn xảy ra thành 500 `Lỗi máy chủ`, không lộ SQL | Có: R-14 giao cho Activity 2 quyết |
| RSK-11 | Lệch múi giờ: máy chủ, CSDL chạy UTC, giờ slot là giờ địa phương (HT-GAP-23), làm sai lead time và hạn | CMP-01, CMP-03, CMP-05 | Medium | Tính lead time trong SQL bằng `(date + start_time) at time zone 'Asia/Ho_Chi_Minh'` so với `now()`; `expires_at` là `timestamptz`; không đổi múi giờ của phiên kết nối (research R-06); test biên 30 phút AC-2.8 | Không: D-21 đã chốt |
| RSK-12 | Bế tắc do thứ tự khóa. Bản thiết kế trước: chấp nhận khóa slot, bệnh nhân, đề xuất rồi mục chờ, trong khi gỡ mục chờ đổi mục chờ rồi mới đổi đề xuất; chấp nhận và gỡ chạy đồng thời có thể chờ vòng tròn. Ngoài ra F-1 khóa slot trước, F-2 khóa lịch hẹn trước | CMP-07, CMP-06, CMP-01 | Medium (nâng từ Low sau rà soát độc lập) | Một thứ tự khóa toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ cho mọi luồng mới (DataModel CC-04, `ComponentDesign.md` mục 2.1); gỡ mục chờ khóa slot của đề xuất và dòng bệnh nhân trước; Engine chạy sau khi giao dịch của bên gọi kết thúc nên không lồng khóa với F-2. Nếu PostgreSQL vẫn phát hiện bế tắc thì hủy một giao dịch, người dùng nhận `Lỗi máy chủ`, dữ liệu không lệch. Test đồng thời AC-3.1 với AC-6.3 (IS-12) | Không: Human duyệt thứ tự khóa |
| RSK-24 | Đề xuất "cũ": slot của đề xuất `pending` đã bị đặt trực tiếp nhưng đề xuất vẫn hiện `pending` tới tối đa 60 giây; nếu từ chối hoặc hết hạn được xử lý như thường thì Engine có thể bị gọi và trạng thái ghi sai (`declined`, `expired` thay vì `superseded`) | CMP-07 `declineOffer`, CMP-02, CMP-11 | Low | Theo D-34 (FR-032): từ chối khóa slot trước và chuyển `superseded` nếu slot đã có chủ, không gọi Engine; lượt quét chuyển `superseded` TRƯỚC bước `expired`; Engine luôn khóa slot và dừng nếu slot không `available`; giao diện hiển thị "Khung giờ không còn khả dụng", không có nút phản hồi; test AC-4.9, AC-4.10 | Có: **D-34** (đã quyết định ở rà soát Activity 1) |

## 3. Failure Handling & Recovery (AI đề xuất)

| ID | Rủi ro | Thành phần / luồng | Mức độ | Mitigation | Human cần quyết định |
| --- | --- | --- | :---: | --- | --- |
| RSK-13 | **[Tình huống bắt buộc 2]** "Notification" không tới bệnh nhân trong khi đề xuất vẫn đếm thời gian (phân tích mục 4.2) | CMP-11 polling, API-04, CMP-02 | Medium | Đồng hồ nằm ở máy chủ (`expires_at` trong CSDL), không phụ thuộc trình duyệt; đề xuất không mất khi polling lỗi; polling 30 giây và khi có `medbook:reload`; `remainingSeconds` tính tại máy chủ; nhân viên thấy đề xuất `pending` và hạn ở API-02 (US-05); hết hạn thì slot chuyển người kế tiếp, bệnh nhân vẫn ở danh sách chờ (D-09) | Không mới: đã chấp nhận ở D-07, D-12, R-16; ghi điều kiện xem lại |
| RSK-14 | **[Tình huống bắt buộc 3]** Bệnh nhân chấp nhận đề xuất sau khi đã hết hạn (phân tích mục 4.3) | CMP-07, CMP-02 | Medium | Kiểm hạn trong câu lệnh có điều kiện `expires_at > now()` kể cả khi sweeper chưa chạy (FR-018); 409 `Đề xuất đã hết hạn`; đồng thời với sweeper chỉ một trạng thái cuối (AC-4.6); giao diện ẩn nút khi `remainingSeconds` bằng 0 nhưng máy chủ là nơi quyết định | Không: FR-018 đã được Human xác nhận ở Activity 1 (AC-3.6) |
| RSK-15 | **OQ-07**: Engine lỗi sau `commit` của hủy hoặc mở lại (kể cả tiến trình dừng giữa `commit` và lời gọi), slot trống không được đề xuất cho tới lần kích hoạt sau | `appointmentService`, `slotService`, CMP-01 | Medium | Xem mục 5, D-32 | Có: **D-32** |
| RSK-16 | **OQ-05**: `OFFER_TTL_MINUTES` cấu hình lớn hơn hoặc bằng lead time 30 phút, hạn phản hồi có thể vượt giờ bắt đầu khám; hoặc giá trị sai bị thay âm thầm | CMP-03, `server.js` | Medium | Xem mục 5, D-33 | Có: **D-33** |
| RSK-17 | Sweeper ngừng âm thầm (lỗi không bắt trong callback của `setInterval`, mất kết nối CSDL), không đề xuất nào hết hạn, chuỗi đề xuất tắc; `GET /health` không phản ánh | CMP-02 | Medium | Bắt lỗi từng lượt, ghi log (LOG-02), reset cờ "đang chạy" trong `finally`, lượt sau tự thử lại; khởi động lại xử lý đề xuất quá hạn tồn đọng (INT-07) | Có: có cần `GET /health` phản ánh sweeper (Open Question, vận hành) |
| RSK-18 | Khởi động lại khi có đề xuất `pending`; seed đặt lại dữ liệu mẫu (HT-GAP-01, HT-GAP-02) có thể xung đột với lịch tạo từ đề xuất trên slot mẫu và làm ứng dụng không lên | `server.js` `start()`, `seed.js` | Low (khớp R-23 của rà soát Activity 1) | Trạng thái đề xuất nằm trong CSDL; không seed bảng mới; `resetData` chỉ thêm `truncate`; rủi ro seed là hiện trạng ngoài phạm vi sửa (R-23); khi demo tránh dùng slot 2 và 7 (slot của lịch mẫu 1, 2) vì seed đặt lại hai lịch này khi khởi động (HT-GAP-01) | Không: đã ghi nhận ở R-23 |

## 4. Phân tích ba tình huống bắt buộc (AI đề xuất)

### 4.1 Hai bệnh nhân chấp nhận cùng một slot gần như đồng thời (RSK-06)

| Biến thể | Có xảy ra được không | Kết quả theo thiết kế | Bằng chứng |
| --- | --- | --- | --- |
| (a) An và Huy cùng giữ đề xuất `pending` cho S và cùng chấp nhận | Không: mỗi slot tối đa một `pending` | Engine thứ hai va `one_pending_offer_per_slot` hoặc thấy slot đã có `pending` và dừng | BR-05; D-16; AC-2.11 |
| (b) Đề xuất cũ của An đã `declined`, `expired` hoặc `superseded`, Huy đang giữ `pending` mới; cả hai cùng chấp nhận | Có | Yêu cầu của An đọc lại đề xuất `for update` thấy không còn `pending`: 409 `Đề xuất không còn hiệu lực`; Huy thành công | CC-03, CC-05; AC-3.8, AC-6.3 |
| (c) An chấp nhận đề xuất trong khi Linh đặt trực tiếp S (hai bệnh nhân, hai đường) | Có, là xung đột thật | Hai luồng cùng khóa dòng slot; bên đến sau thấy `booked`: An nhận 409 `Khung giờ không còn khả dụng` (đề xuất `superseded`) hoặc Linh nhận 409 `Khung giờ đã được đặt`; S có đúng một lịch hoạt động. Nếu Linh thắng mà An không thao tác, đề xuất của An thành `superseded` ở lượt quét kế tiếp; nếu An từ chối, đề xuất cũng thành `superseded`; không ai được đề xuất S nữa (D-34) | BR-10; D-18, D-34; AC-3.4, AC-4.9; HT-BR-07, HT-BR-08 |
| (d) An bấm Chấp nhận hai lần | Có | Một lịch hẹn; yêu cầu sau chờ khóa slot, đọc lại đề xuất thấy `accepted` và trả 409 `Đề xuất không còn hiệu lực` trước khi xét slot (không đổi nhầm đề xuất `accepted` sang `superseded`) | AC-3.5; DataModel ID-01 |
| (f) An chấp nhận đúng lúc nhân viên gỡ mục chờ của An | Có | Cả hai khóa slot trước nên tuần tự hóa, không bế tắc; bên đến sau nhận 409 | AC-3.1, AC-6.3; InteractionFlow EF-14 |
| (e) An chấp nhận đúng lúc sweeper đổi `expired` | Có | Một trạng thái cuối | AC-4.6 |

Kết luận AI: không có kịch bản nào tạo hai lịch hoạt động cho một slot, vì lớp cuối là chỉ mục `one_active_appointment_per_slot` mà mọi đường tạo lịch đều đi qua. Rủi ro còn lại là Fairness của biến thể (c), đã được Human chấp nhận ở D-18 (RSK-19).

### 4.2 Notification gửi thất bại nhưng offer vẫn đang đếm thời gian (RSK-13)

Trong thiết kế này không có bước "gửi" thông báo: thông báo là việc bệnh nhân đọc danh sách đề xuất trong ứng dụng qua polling `GET /api/my-offers` (D-07). Vì vậy "gửi thất bại" được hiểu là bệnh nhân không thấy đề xuất trong thời hạn:

| Nguyên nhân | Đề xuất có mất không | Đồng hồ có dừng không | Hệ quả |
| --- | --- | --- | --- |
| Bệnh nhân không mở ứng dụng, đóng trình duyệt | Không (lưu trong CSDL) | Không (máy chủ tính `expires_at`) | Hết hạn, chuyển người kế tiếp; bệnh nhân giữ mục chờ nhưng không được đề xuất lại slot này (BR-03 e) |
| Request polling lỗi mạng, máy chủ tạm không phản hồi | Không | Không | Lần polling kế tiếp thấy đề xuất với `remainingSeconds` còn lại |
| Lỗi giao diện khi vẽ thẻ đề xuất | Không | Không | Như trên; nhân viên vẫn thấy đề xuất `pending` ở API-02 |
| Tiến trình ứng dụng dừng | Không | Thời gian thực vẫn trôi | Sau khởi động lại, lượt quét đầu chuyển `expired` các đề xuất quá hạn (INT-07) |

Không kéo dài hạn khi bệnh nhân "chưa thấy" vì hệ thống không có dữ liệu đáng tin về việc đã thấy (D-14: không có trạng thái đã đọc) và hạn 15 phút đã được Human chốt (D-01). Tác động nghiệp vụ là tỉ lệ đề xuất hết hạn có thể cao, slot lấp chậm hơn; đây là trade-off đã chấp nhận ở R-16. Điều kiện xem lại: khi đo được tỉ lệ `expired` cao (Q-28), cân nhắc kênh ngoài (US-08, hiện Won't), tức điều kiện 2 để chuyển sang Option C.

### 4.3 Bệnh nhân chấp nhận offer sau khi offer đã hết hạn (RSK-14)

| Thời điểm chấp nhận | Trạng thái lưu | Xử lý | Kết quả |
| --- | --- | --- | --- |
| Trước `expires_at` | `pending` | T-O1 | Thành công nếu các guard khác đạt |
| Sau `expires_at`, sweeper chưa chạy (trễ tối đa một chu kỳ) | `pending` (quá hạn logic) | Câu lệnh có điều kiện `expires_at > now()` không đổi được dòng (FR-018) | 409 `Đề xuất đã hết hạn`, không tạo lịch (AC-3.6) |
| Sau khi sweeper đã chuyển `expired` | `expired` | Không phải `pending` | 409 `Đề xuất không còn hiệu lực` (AC-3.8) |
| Đúng lúc sweeper đang chạy | `pending` | Hai câu lệnh có điều kiện loại trừ nhau, cùng cần khóa dòng | Một trạng thái cuối; không vừa tạo lịch cho An vừa đề xuất cho Huy (AC-4.6) |
| Sau `expires_at`, và slot đã bị đặt trực tiếp trong lúc chờ | `pending` | Kiểm hạn trước khi khóa slot (research R-13) | 409 `Đề xuất đã hết hạn`; lượt quét kế tiếp chuyển `superseded` (không phải `expired`) và không tạo đề xuất mới (D-34, AC-4.9) |

Đồng hồ dùng `now()` của CSDL cho cả tạo, chấp nhận và quét, nên không lệch giữa các thành phần; đồng hồ của máy bệnh nhân chỉ dùng để hiển thị đếm ngược.

## 5. OQ-07 và OQ-05: phân tích và quyết định

| Mục | OQ-07 (RSK-15) | OQ-05 (RSK-16) |
| --- | --- | --- |
| Mô tả | Engine lỗi (hoặc tiến trình dừng) sau `commit` của hủy hay mở lại: kích hoạt bị bỏ lỡ, slot trống không được đề xuất tự động cho tới lần kích hoạt sau | `OFFER_TTL_MINUTES` không có khoảng hợp lệ; giá trị từ 30 trở lên cho phép hạn phản hồi vượt giờ bắt đầu khám (lead time 30 phút của BR-16); giá trị sai có thể bị dùng âm thầm |
| AI đề xuất ban đầu (spec, research) | Chấp nhận rủi ro ở phiên bản này, ghi log, xem xét quét bù sau | Chỉ nhận 1 đến 29; ngoài khoảng dùng mặc định 15 và ghi cảnh báo (research R-08) |
| Phản biện của AI ở Bước 3 | "Quét bù" đơn giản (quét mọi slot `available` có ứng viên) sẽ đề xuất cả slot mới tạo, slot seed, vi phạm BR-13; muốn bù đúng phải ghi lại chính sự kiện kích hoạt (transactional outbox) | Thay âm thầm bằng mặc định che lỗi cấu hình; trái tinh thần "không đổi âm thầm" của FR-003, FR-026 |
| **Human quyết định** | **D-32: CHẤP NHẬN rủi ro cho MVP.** Mitigation: lỗi ghi log mức error kèm `slot_id` và lý do kích hoạt (LOG-01); hủy lịch hoặc mở lại slot vẫn thành công; slot vẫn `available` nên không mất dữ liệu và không đặt trùng; nhân viên có thể xử lý thủ công như hiện nay. Transactional outbox (bảng trigger ghi trong cùng giao dịch với hủy hoặc mở lại, sweeper xử lý lại trigger chưa xử lý) ghi nhận là cải tiến **Should Have** cho phiên bản sau; điều kiện kích hoạt: tỉ lệ lỗi Engine thực tế hoặc yêu cầu độ tin cậy cao hơn | **D-33:** `OFFER_TTL_MINUTES` chỉ nhận số nguyên từ 1 đến 29 (nhỏ hơn lead time 30 phút của BR-16), mặc định 15; ứng dụng báo lỗi và **không khởi động** nếu cấu hình ngoài khoảng. Khác đề xuất ban đầu của AI |
| Thành phần chịu tác động | `appointmentService`, `slotService`, `waitingListService`, `offerService` (khối bắt lỗi sau `commit`); LOG-01 | CMP-03 `offerConfig`, `server.js` (INT-08), `.env.example` |
| Mức độ sau mitigation | Medium (chấp nhận) | Low |
| Cập nhật tài liệu Spec-Kit (Nguyên tắc VII) | Đã làm: `spec.md` vòng clarify 4 ghi D-32, đóng OQ-07, viết lại AC-2.12 và FR-024; `plan.md` cập nhật mức rủi ro | Đã làm: `spec.md` vòng clarify 4 ghi D-33, đóng OQ-05, sửa FR-011, thêm AC-4.11; `research.md` R-08 cập nhật |

## 6. Business Risks (AI đề xuất, Human quyết định)

| ID | Rủi ro | Thành phần / luồng | Mức độ | Mitigation | Human cần quyết định |
| --- | --- | --- | :---: | --- | --- |
| RSK-19 | Fairness: slot vẫn `available` khi có đề xuất `pending`, người đặt trực tiếp có thể lấy slot trước bệnh nhân đang chờ, kể cả mức `urgent` (R-22) | CMP-07, HT-API-12 | High | Giữ D-18; bệnh nhân bị `superseded` vẫn giữ mục chờ; đo tỉ lệ `superseded` từ `appointment_offers` khi có KPI | Có: đã chấp nhận ở D-18; điều kiện xem lại là tỉ lệ `superseded` cao |
| RSK-20 | Thứ tự chọn (BR-04) dựa trên mức ưu tiên nhân viên đánh giá chủ quan khi chưa có tiêu chí lâm sàng (Q-07, R-09) | CMP-06, CMP-01 | Medium | Hệ thống chỉ ghi nhận mức do nhân viên chọn, không suy luận | Có: Open Question Q-07 (Hội đồng chuyên môn), không chặn MVP |
| RSK-21 | D-28 dựa vào việc nhân viên gỡ mục chờ thủ công, nhưng US-06 (gỡ) chỉ là Could; nếu US-06 bị cắt khi hiện thực thì không có cách gỡ, bệnh nhân đã tự đặt lịch vẫn nhận đề xuất, mỗi lượt chậm tới 15 phút | CMP-06, API-03 | Medium | Giữ API-03 trong phạm vi hiện thực (thiết kế đã có) | Có: Open Question (phạm vi hiện thực của US-06) |
| RSK-22 | Không sửa được mức ưu tiên (D-30): gỡ rồi thêm lại làm mất thời gian chờ đã tích lũy | CMP-06 | Low | Hạn chế đã biết; cân nhắc ở phiên bản sau | Không: đã chấp nhận ở D-30 |
| RSK-23 | Chưa có mục tiêu KPI (Q-28): không đánh giá được hiệu quả và không có số liệu để xem lại D-18, D-32 | Toàn tính năng | Low | `appointment_offers` lưu `created_at`, `expires_at`, `closed_at`, `status` nên đo được tỉ lệ `accepted`, `expired`, `superseded` bằng truy vấn | Có: Open Question Q-28 (Ban quản lý), không chặn MVP |
| RSK-25 (R-24) | Slot đã `available` trước khi có mục chờ phù hợp, hoặc slot bị bỏ qua vì ứng viên đứng đầu đang giữ đề xuất khác (D-25), không được tự động đề xuất lại cho tới sự kiện kích hoạt kế tiếp (D-05, D-11): slot có thể trống dù đã có người chờ phù hợp | CMP-01 (chỉ chạy theo INT-01 đến INT-05) | Medium | Slot vẫn đặt trực tiếp được; nhân viên thấy danh sách chờ (US-05) và có thể liên hệ thủ công như hiện nay. Cải tiến phiên bản sau: kích hoạt thêm khi nhân viên thêm mục chờ và khi một đề xuất kết thúc | Có: Human **chấp nhận là hạn chế đã biết của MVP** |
| RSK-26 (R-25) | Theo D-28, bệnh nhân đã tự đặt lịch trực tiếp vẫn giữ mục chờ `active` nên có thể nhận và chấp nhận thêm một lịch hẹn không trùng giờ cho cùng nhu cầu khám, chiếm slot của người khác | CMP-01, CMP-07; HT-API-12 | Medium | BR-03 (d) loại slot trùng giờ; nhân viên gỡ mục chờ thủ công (API-03, US-06); lịch thừa vẫn hủy được theo luồng hiện có. Liên quan RSK-21 (US-06 chỉ là Could) | Có: Human **chấp nhận là hạn chế đã biết của MVP**, xem lại ở phiên bản sau |
| RSK-27 (R-26) | Nhân viên đổi giờ một slot đang có đề xuất `pending` (HT-BR-15): đề xuất giữ nguyên, lead time 30 phút (BR-16) không kiểm lại nên slot có thể bắt đầu sớm hơn hạn phản hồi | `slotService.updateSlot` (nhánh đổi giờ, không gọi Engine theo BR-13), CMP-07 | Low | Trùng giờ vẫn được kiểm lại khi chấp nhận (D-27); giao diện hiển thị giờ hiện hành của slot; đổi giờ là thao tác thủ công hiếm | Có: Human **chấp nhận là hạn chế đã biết** |

**Thống kê rủi ro:** 27 rủi ro (Security & Privacy 5, Concurrency & Data Consistency 8, Failure Handling & Recovery 6, Business 8). Mức độ: High 4 (RSK-01, RSK-06, RSK-10, RSK-19); Medium 14 (RSK-02, RSK-07, RSK-08, RSK-11, RSK-12, RSK-13 đến RSK-17, RSK-20, RSK-21, RSK-25, RSK-26); Low 9 (RSK-03, RSK-04, RSK-05, RSK-09, RSK-18, RSK-22, RSK-23, RSK-24, RSK-27).

## 7. Top Risk Review (AI đề xuất, cột cuối là quyết định của Human)

| Tình huống rủi ro | Tác động | Mitigation đề xuất | Human cần quyết định? |
| --- | --- | --- | --- |
| Hai bệnh nhân chấp nhận cùng một slot gần như đồng thời (RSK-06; thực tế là chấp nhận đề xuất cùng lúc với đặt trực tiếp) | High: nguy cơ hai lịch trên một slot, mất niềm tin vào hệ thống | `one_pending_offer_per_slot`; khóa dòng slot ở mọi đường; cập nhật có điều kiện; `one_active_appointment_per_slot`; test đồng thời AC-3.4, AC-3.5 | Không (cơ chế đã chốt bởi D-16, D-18, Nguyên tắc V) |
| Notification "gửi thất bại" (bệnh nhân không thấy đề xuất qua polling, D-07) trong khi đề xuất vẫn đếm thời gian (RSK-13) | Medium: đề xuất hết hạn không ai thấy, slot lấp chậm 15 phút mỗi lượt | Đồng hồ ở máy chủ; đề xuất lưu trong CSDL; polling 30 giây; nhân viên thấy đề xuất `pending` ở API-02; đo tỉ lệ `expired` | Không mới (đã chấp nhận ở D-07, D-12, R-16); xem lại khi tỉ lệ `expired` cao |
| Bệnh nhân chấp nhận sau khi đề xuất đã hết hạn (RSK-14) | Medium: nếu lọt, vừa tạo lịch cho người hết hạn vừa đề xuất cho người kế tiếp | Điều kiện `expires_at > now()` trong câu lệnh chấp nhận (FR-018); hai câu lệnh có điều kiện loại trừ nhau với sweeper (AC-4.6) | Không (FR-018 đã xác nhận ở Activity 1) |
| Engine lỗi sau `commit`, bỏ lỡ kích hoạt (RSK-15, OQ-07) | Medium: slot trống không được đề xuất tự động cho tới lần kích hoạt sau | Ghi log `slot_id`, lý do; kết quả hủy, mở lại không đổi; nhân viên xử lý thủ công; outbox ở phiên bản sau | Có: **D-32** chấp nhận rủi ro cho MVP |
| Thời hạn cấu hình vượt lead time hoặc sai (RSK-16, OQ-05) | Medium: bệnh nhân chấp nhận slot đã bắt đầu; lỗi cấu hình bị che | Kiểm 1 đến 29 khi khởi động, sai thì không khởi động | Có: **D-33** |
| Fairness: người đặt trực tiếp thắng người đang chờ (RSK-19) | High (nghiệp vụ): bệnh nhân ưu tiên cao có thể mất slot | Giữ D-18; đo tỉ lệ `superseded` | Có: đã chấp nhận ở D-18; điều kiện xem lại |
| Giả mạo header để thao tác đề xuất của người khác (RSK-01) | High nếu lên thật | Kiểm quyền sở hữu ở `offerService`; không nhận định danh từ client | Có: đã chấp nhận có kiểm soát (R-20, D-22) |
| Khe hở mở lại slot (RSK-10, HT-GAP-10) | High: đề xuất cho slot đã có chủ, lỗi khi chấp nhận | Nhánh mở lại (research R-04) và nhánh chặn giờ (D-37) trong giao dịch có khóa, hợp đồng không đổi | Có: Human chọn sửa nhánh này (mục 8) |
| Sweeper ngừng âm thầm (RSK-17) | Medium: chuỗi đề xuất tắc, không ai biết | Bắt lỗi từng lượt, log, lượt sau tự chạy; khởi động lại xử lý tồn đọng | Có: Open Question về giám sát (`GET /health`) |
| US-06 bị cắt làm D-28 mất cách xử lý (RSK-21) | Medium: đề xuất thừa cho người đã có lịch | Giữ API-03 trong phạm vi hiện thực | Có: Open Question về phạm vi hiện thực |
| Đề xuất trỏ tới slot đã bị đặt trực tiếp, bệnh nhân từ chối hoặc để hết hạn (RSK-24) | Low: trạng thái sai, có thể gọi Engine thừa | Từ chối và lượt quét chuyển `superseded`, không xét người kế tiếp; hiển thị "Khung giờ không còn khả dụng" | Có: **D-34** |
| Hạn chế đã biết của MVP: slot trống không được xét lại khi có mục chờ mới (RSK-25, R-24); bệnh nhân tự đặt vẫn nhận đề xuất (RSK-26, R-25); đổi giờ slot không kiểm lại lead time (RSK-27, R-26) | Medium (R-24, R-25), Low (R-26): slot lấp chậm, lịch thừa, đề xuất sát giờ | Xử lý thủ công của nhân viên; kiểm trùng giờ khi chấp nhận (D-27); cải tiến ở phiên bản sau | Có: Human chấp nhận cả ba cho MVP |

## 8. Human quyết định cho các rủi ro

| Rủi ro | Quyết định của Human | Nguồn |
| --- | --- | --- |
| RSK-15 (OQ-07) | Chấp nhận rủi ro cho MVP với mitigation ghi log, giữ kết quả thao tác cũ, xử lý thủ công; outbox là Should Have phiên bản sau, kích hoạt khi tỉ lệ lỗi Engine thực tế hoặc yêu cầu độ tin cậy cao hơn | **D-32** |
| RSK-16 (OQ-05) | TTL số nguyên 1 đến 29, mặc định 15, ngoài khoảng thì không khởi động. Human chọn khác AI (AI: dùng mặc định và cảnh báo) | **D-33** |
| RSK-06, RSK-14 | Xác nhận cơ chế; bắt buộc có test đồng thời AC-2.11, AC-3.4, AC-3.5, AC-4.6, AC-4.7 trước khi coi là xong | D-16, D-18; FR-018; Nguyên tắc VIII |
| RSK-13, RSK-19 | Giữ các trade-off đã chấp nhận; xem lại khi có số liệu tỉ lệ `expired`, `superseded` | D-07, D-12, D-18 |
| RSK-10 | Sửa nhánh mở lại slot thành giao dịch có khóa dòng như research R-04 và đưa cả nhánh chặn giờ vào giao dịch có khóa dòng (D-37), không đổi request, response, mã lỗi của HT-API-11 | R-14 (giao Activity 2); **D-37**; Nguyên tắc I, V |
| RSK-09 | Giữ là giới hạn đã biết, không sửa luồng đặt trực tiếp | Nguyên tắc I; D-18, D-27; research R-13 |
| RSK-01, RSK-04 | Giữ kiểm quyền sở hữu ở service; danh sách chờ cho nhân viên hiển thị tên và số điện thoại bệnh nhân; bệnh nhân không thấy thông tin bệnh nhân khác | R-20; D-22; **D-36** |
| RSK-12 | Duyệt thứ tự khóa toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ; nâng mức lên Medium vì bản thiết kế trước có thể bế tắc | rà soát độc lập Activity 2 |
| RSK-03 | Giữ thông báo `Không đủ quyền` theo AC-3.7; rủi ro dò mã Low được chấp nhận | AC-3.7 |
| RSK-24 | Đề xuất có slot đã bị luồng khác giữ chuyển `superseded` ngay khi bệnh nhân chấp nhận hoặc từ chối, hoặc chậm nhất ở lượt quét kế tiếp (60 giây); không xét người kế tiếp; từ chối hoặc hết hạn trên slot đó không tạo đề xuất mới; hiển thị "Khung giờ không còn khả dụng", không còn thao tác; mục chờ giữ `active`. Đề xuất `superseded` vì mục chờ bị gỡ hiển thị "Đề xuất không còn hiệu lực" (D-35, lưu nguyên nhân ở `superseded_reason`) | **D-34**, **D-35** (FR-032, AC-4.9, AC-4.10) |
| RSK-25, RSK-26, RSK-27 | Chấp nhận là hạn chế đã biết của MVP (R-24, R-25, R-26); không phải luật mới. Cải tiến ghi ở `RequirementTraceability.md` | R-24, R-25, R-26 (rà soát Activity 1) |
| RSK-17, RSK-21, RSK-20, RSK-23 | Ghi là Open Question: giám sát sweeper (vận hành), phạm vi hiện thực của US-06, Q-07, Q-28. Không chặn chuyển sang Bước 5.2 | Cần xác nhận |

---

## 9. Human checkpoint

Đề bài Bước 5.1 giao cho Human bốn trách nhiệm; mỗi dòng dưới đây trả lời một trách nhiệm.

| Trách nhiệm của Human (đề bài) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Xác nhận mức độ rủi ro | Đạt, sau khi sửa | Giữ mức AI đề xuất cho 23 trong 27 rủi ro. Sửa 4: RSK-09 từ Medium xuống Low (cửa sổ rất hẹp, chỉ ảnh hưởng chính bệnh nhân tự đặt); sau rà soát độc lập, RSK-10 lên High và RSK-18 xuống Low để khớp mức R-14, R-23 đã chốt ở Activity 1 (không có lý do mới để lệch), RSK-12 lên Medium vì phát hiện khả năng bế tắc giữa chấp nhận và gỡ mục chờ. Mức của RSK-26 khớp R-25 Medium. Bác bỏ 1 đề xuất trong nháp AI: nâng RSK-13 lên High; giữ Medium vì đề xuất không mất và slot vẫn được chuyển tiếp. |
| Chấp nhận hoặc từ chối rủi ro | Đạt | Chấp nhận: RSK-15 (D-32), RSK-19 (D-18), RSK-13 (D-07, D-12), RSK-09, RSK-03, RSK-22 (D-30), và ba hạn chế đã biết RSK-25, RSK-26, RSK-27 (R-24, R-25, R-26). Giảm bằng quyết định: RSK-24 (D-34). Không chấp nhận để nguyên: RSK-16 (giảm bằng D-33), RSK-10 (sửa nhánh mở lại và nhánh chặn giờ, D-37), RSK-12 (thứ tự khóa toàn cục). Bốn mục Open: RSK-17, RSK-20, RSK-21, RSK-23. |
| Lựa chọn biện pháp xử lý | Đạt | D-32: ghi log và xử lý thủ công thay vì quét bù ngây thơ (vi phạm BR-13) hoặc outbox ngay (tăng phạm vi MVP). D-33: báo lỗi và không khởi động thay vì thay âm thầm bằng mặc định. RSK-10: giao dịch có khóa cho nhánh mở lại và nhánh chặn giờ (D-37). RSK-12: thứ tự khóa toàn cục. |
| Quyết định những trade-off liên quan đến chi phí, vận hành và trải nghiệm người dùng | Đạt | Chi phí: không thêm hạ tầng (outbox, giám sát) trong MVP. Vận hành: chấp nhận đọc log thủ công (D-32) và ứng dụng dừng khi cấu hình sai (D-33), đổi lại lỗi lộ ra sớm. Trải nghiệm: chấp nhận bệnh nhân có thể bỏ lỡ đề xuất vì chỉ có polling (D-07) và có thể mất slot vào tay người đặt trực tiếp (D-18); cả hai có điều kiện xem lại dựa trên số liệu. |
