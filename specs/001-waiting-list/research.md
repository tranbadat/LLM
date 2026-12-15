# Research: Quản lý linh hoạt danh sách chờ (Phase 0)

**Feature**: `001-waiting-list` | **Date**: 2026-11-25 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

**Người thực hiện**: Trần Bá Đạt - MSSV 20252129M - Cá nhân - IT5433, Day 2 (WB-2)

## Phân tách nguồn quyết định

| Loại | Nội dung trong tài liệu này |
| --- | --- |
| **Human quyết định** | D-24 (chọn phương án B và các ràng buộc thiết kế đi kèm); D-01 đến D-23, D-25, D-26 đến D-31, D-32 đến D-34, D-35 đến D-37, D-38 đến D-54 (ghi ở Clarifications của spec, bảy phiên; D-35 đến D-37 từ rà soát độc lập Activity 2; D-38 đến D-46 ở phiên 2026-12-09; D-47, D-48 chốt ở checkpoint T042 và ghi vào phiên 2026-12-09; D-49 đến D-54 ở phiên 2026-12-10); D-34 biến bước sweeper chuyển `superseded` (R-07) thành quyết định của Human; D-32, D-33 do Human quyết định trong rà soát bảo mật và độ tin cậy của Activity 2; D-38, D-39 chốt điều kiện (e) của truy vấn ứng viên (R-05); D-41 chốt chu kỳ quét (R-07, R-08); D-42 chốt cách xử lý lỗi của lượt quét (R-07); D-44, D-45 chốt cách kiểm thử MA-03 đến MA-08 và cách đo SC (R-10); D-46 chốt bước 5b của giao dịch chấp nhận (R-13); D-47 chốt savepoint cho từng ứng viên của Engine (R-05), D-48 chốt biến cấu hình rỗng là giá trị sai (R-08); D-49, D-50 (phiên 2026-12-10) chốt giá trị `lock_timeout` và thời điểm lượt quét đầu tiên (R-07); D-51 (phiên 2026-12-10, checkpoint sau Phase 11) chốt việc lượt quét khóa slot trước bằng `for update skip locked` (R-05, R-07); D-52, D-53 (phiên 2026-12-10, Human checkpoint T119) chốt bố cục thẻ đề xuất và nhãn tiếng Việt trên giao diện (R-11); D-54 (phiên 2026-12-10, Human checkpoint T131) chốt cách đo và ngưỡng coverage của T138 (R-10) |
| **AI đề xuất** | Tiêu chí, trọng số và điểm của ma trận trade-off; các quyết định kỹ thuật R-02 đến R-13, trừ những phần Human đã chốt nêu ở dòng trên; điều kiện chuyển sang phương án C. Chờ Human checkpoint ở bước tổng hợp kiến trúc và rà soát yêu cầu |
| **Cần xác nhận** | Không còn câu hỏi nghiệp vụ: OQ-01 đến OQ-09 đều đã có quyết định của Human (D-25 đến D-33); tác động thiết kế ghi ở cuối tài liệu. Ở mức hiện thực không còn điểm mở: CX-01 (giá trị `lock_timeout`) và CX-05 (thời điểm lượt quét đầu tiên) đã chốt ngày 2026-12-10 (Human D-49, D-50; R-07), CX-02 (nhãn tiếng Việt trên giao diện) đã chốt ngày 2026-12-10 (Human D-53; R-11), CX-04 (cách đo và ngưỡng coverage) đã chốt ngày 2026-12-10 (Human D-54; R-10), CX-03 đã giải quyết ngày 2026-12-09; danh sách đủ kèm lý do và người trả lời ở `tasks.md` |

Technical Context của `plan.md` không còn mục cần làm rõ: ngăn xếp công nghệ đã cố định bởi
constitution; mọi điểm kỹ thuật chưa rõ được giải quyết dưới đây.

---

## R-01 Kiến trúc của Offer Engine: ba phương án

Bối cảnh chung cho cả ba phương án: hai sự kiện kích hoạt (hủy lịch hẹn đang hoạt động trong
`appointmentService.cancelAppointment`, nhân viên mở lại slot trong `slotService.updateSlot`), một yêu
cầu hết hạn theo thời gian (15 phút, quét trễ tối đa 60 giây với chu kỳ quét mặc định, D-12, D-41) không gắn với request nào, và ràng buộc
không phá 16 endpoint, không thêm dependency.

### Phương án A - Xử lý đồng bộ trong appointmentService/slotService

- **Cách tiếp cận**: chọn ứng viên và tạo đề xuất ngay trong giao dịch hủy lịch và trong lần cập nhật
  slot; hết hạn được xử lý "lười" khi có request kế tiếp (ví dụ khi bệnh nhân mở danh sách đề xuất hoặc
  khi có một lần hủy khác).
- **Component thêm/sửa**: SỬA `src/services/appointmentService.js` và `src/services/slotService.js` (mỗi
  service chứa một bản logic chọn ứng viên, hoặc một service gọi service kia); THÊM
  `waitingListRepository`, `offerRepository`, service và route cho danh sách chờ, đề xuất; không có tiến
  trình nền.
- **Điểm mạnh**: ít thành phần nhất; đề xuất được ghi cùng giao dịch hủy nên nhất quán mạnh.
- **Điểm yếu**: không xử lý được hết hạn khi không có request nào (đề xuất quá hạn không bao giờ được
  chuyển cho người kế tiếp nếu không ai mở ứng dụng), trái D-09 và D-12; lỗi khi chọn ứng viên làm hoàn
  tác thao tác hủy, tức đổi hành vi của endpoint cũ (Nguyên tắc I); giao dịch hủy dài hơn, giữ khóa lâu
  hơn; logic trùng lặp ở hai service hoặc service gọi service (Nguyên tắc III); khó tắt hay gỡ.

### Phương án B - Offer Engine in-process, cơ sở dữ liệu là nguồn sự thật, sweeper setInterval

- **Cách tiếp cận**: một module Offer Engine chạy trong cùng tiến trình Node; service hiện có gọi Engine
  SAU khi commit và NGOÀI giao dịch của mình; Engine không giữ trạng thái nghiệp vụ trong bộ nhớ, mọi
  đọc ghi đi qua repository; một sweeper dùng `setInterval` (khởi động trong `start()`) quét đề xuất
  quá hạn bằng câu lệnh cập nhật có điều kiện rồi gọi Engine xét người kế tiếp.
- **Component thêm/sửa**: THÊM `src/engine/offerEngine.js`, `src/engine/offerSweeper.js`,
  `src/engine/offerConfig.js`, hai repository, hai service, hai file route, phần giao diện; SỬA nội bộ
  `appointmentService.js` (một lời gọi sau commit), `slotService.js` (giao dịch cho nhánh mở lại và một
  lời gọi sau commit), `migrate.js`, `seed.js` (chỉ `resetData`), `server.js` (gắn router, khởi động
  sweeper). Chi tiết ở `plan.md`.
- **Điểm mạnh**: đáp ứng D-09 và D-12; không thêm dependency; lỗi của Engine không đổi kết quả thao tác
  cũ; khởi động lại không mất trạng thái vì trạng thái nằm trong cơ sở dữ liệu; tắt được bằng cách không
  gọi Engine và không khởi động sweeper.
- **Điểm yếu**: độ trễ hết hạn phụ thuộc chu kỳ quét; lỗi của Engine sau commit có thể bỏ lỡ một lần
  kích hoạt (rủi ro Human chấp nhận ở D-32); khi chạy nhiều bản sao, mỗi bản sao đều quét (vẫn đúng nhờ câu lệnh có điều kiện và
  chỉ mục duy nhất, nhưng tốn việc trùng).

### Phương án C - Message broker và worker riêng

- **Cách tiếp cận**: service phát sự kiện "slot trở nên khả dụng" lên một message broker (ví dụ hàng đợi
  hoặc stream) sau khi commit, thường qua một bảng outbox để không mất sự kiện; một worker riêng tiêu thụ
  sự kiện, chọn ứng viên, tạo đề xuất; hết hạn dùng tin nhắn trễ hoặc hàng đợi có TTL.
- **Component thêm/sửa**: THÊM dịch vụ broker trong `docker-compose.yml`, thư viện client của broker
  (dependency runtime mới), tiến trình worker, bảng outbox và bộ phát, cấu hình kết nối; SỬA service hiện
  có, `server.js`.
- **Điểm mạnh**: mở rộng ngang tốt, tách tải khỏi tiến trình web, sẵn hạ tầng cho kênh thông báo ngoài
  (SMS, email) trong tương lai.
- **Điểm yếu**: vi phạm Nguyên tắc II (dependency mới) và cam kết "chạy bằng một lệnh, không thêm hạ
  tầng"; phức tạp nhất; cần outbox để không mất sự kiện giữa commit và publish; khó kiểm thử bằng
  `node --test` trên một cơ sở dữ liệu; gỡ bỏ cần gỡ cả hạ tầng.

### Ma trận trade-off có trọng số (AI đề xuất)

Thang điểm 1 (kém) đến 5 (tốt). "Độ phức tạp" chấm ngược: càng ít phức tạp điểm càng cao. Trong ngoặc là
điểm nhân trọng số. Tổng có trọng số = tổng (điểm nhân trọng số) chia 100, quy về thang 5.

| Tiêu chí | Trọng số (%) | A | B | C |
| --- | ---: | :---: | :---: | :---: |
| Đáp ứng chức năng (hết hạn 15 phút, chuyển người kế tiếp; D-09) | 25 | 1 (25) | 5 (125) | 5 (125) |
| Tuân thủ constitution (I, II, III, V) và "chạy bằng một lệnh" | 20 | 2 (40) | 5 (100) | 1 (20) |
| Độ tin cậy (không mất trạng thái, an toàn đồng thời) | 15 | 2 (30) | 4 (60) | 4 (60) |
| Độ phức tạp (thấp là tốt) | 10 | 4 (40) | 4 (40) | 1 (10) |
| Khả năng bảo trì | 10 | 2 (20) | 4 (40) | 2 (20) |
| Hiệu năng (tác động lên luồng hủy, đặt hiện có) | 8 | 3 (24) | 4 (32) | 4 (32) |
| Khả năng mở rộng | 7 | 2 (14) | 3 (21) | 5 (35) |
| Rollback (dễ gỡ hoặc tắt) | 5 | 2 (10) | 5 (25) | 2 (10) |
| **Tổng có trọng số (thang 5)** | **100** | **2.03** | **4.43** | **3.12** |

Lý do chấm điểm chính:

- A được 1 ở chức năng vì không có tác nhân nào chuyển đề xuất quá hạn khi không có request; được 2 ở
  constitution vì lỗi chọn ứng viên làm hoàn tác thao tác hủy (I) và logic rải ở hai service (III).
- B được 4 (không phải 5) ở độ tin cậy vì một lần kích hoạt có thể bị bỏ lỡ nếu Engine lỗi sau commit
  (rủi ro Human chấp nhận, D-32); được 3 ở mở rộng vì sweeper chạy trên mọi bản sao.
- C được 1 ở constitution vì cần dependency runtime và hạ tầng mới; được 1 ở độ phức tạp vì cần broker,
  worker, outbox.

### Decision

- **Decision**: chọn **Phương án B** - Offer Engine in-process, cơ sở dữ liệu là nguồn sự thật, sweeper
  `setInterval` quét đề xuất hết hạn. **Nguồn: Human quyết định D-24** (ma trận trên là AI đề xuất làm căn
  cứ).
- **Rationale**: B là phương án duy nhất vừa đáp ứng hết hạn theo thời gian (D-09, D-12) vừa giữ đủ tám
  nguyên tắc; tổng điểm cao nhất (4.43 so với 3.12 và 2.03); rủi ro còn lại (trễ tối đa một chu kỳ quét,
  bỏ lỡ một lần kích hoạt khi Engine lỗi) nằm trong phạm vi Human đã chấp nhận (D-12, D-32).
- **Alternatives considered**: A bị loại vì không xử lý được timeout; C bị loại vì vi phạm ràng buộc
  không thêm dependency (Nguyên tắc II) và cam kết "chạy bằng một lệnh" (D-24).
- **Ràng buộc thiết kế đi kèm (Human D-24)**: gọi Offer Engine SAU commit và NGOÀI giao dịch của service
  gọi nó; không giữ trạng thái trong bộ nhớ; Engine chỉ gọi xuống repository; `AppointmentOffer` là thực
  thể độc lập, không phải trạng thái của `appointments`; thông báo trong ứng dụng qua `GET /api/my-offers`;
  chỉ THÊM endpoint mới, không sửa endpoint cũ.

### Khi nào nên chuyển sang phương án C (AI đề xuất, Human duyệt)

Xem xét lại quyết định khi xảy ra ít nhất một điều kiện sau:

1. Ứng dụng phải chạy nhiều bản sao (mở rộng ngang) và việc mọi bản sao cùng quét gây tải đáng kể lên cơ
   sở dữ liệu, hoặc cần một bản sao duy nhất điều phối.
2. Human đổi D-07: cần kênh thông báo ngoài ứng dụng (SMS, email, push) đòi hỏi gửi lại, bảo đảm giao và
   tách khỏi tiến trình web.
3. Human đổi D-12: cần SLA cứng ở mức vài giây cho việc chuyển người kế tiếp, nhỏ hơn chu kỳ quét hợp lý.
4. Khối lượng vượt khả năng một lượt quét: một lượt quét thường xuyên kéo dài quá 30 giây, hoặc số đề
   xuất quá hạn tồn đọng làm vi phạm ngưỡng 60 giây của D-12.
5. Có hệ thống khác cần tiêu thụ sự kiện slot hoặc đề xuất (ví dụ hệ thống thông báo cho bác sĩ, nếu D-23
   thay đổi).
6. Constitution được sửa đổi (Nguyên tắc II) cho phép thêm dependency runtime và hạ tầng.

Lộ trình chuyển đổi: giữ cơ sở dữ liệu làm nguồn sự thật; thêm bảng outbox ghi trong cùng giao dịch với
thay đổi slot; tách `offerEngine` thành worker tiêu thụ sự kiện; sweeper chuyển thành tin nhắn trễ. Bảng
`appointment_offers` và các chỉ mục duy nhất giữ nguyên nên luật BR-05, BR-10 không phải viết lại.

---

## R-02 Vị trí của Offer Engine trong kiến trúc phân lớp (Nguyên tắc III)

- **Decision**: đặt Engine ở `src/engine/` như một thành phần nghiệp vụ "lá": chỉ `require` repository,
  `db/pool` (`getClient`), `errors` và cấu hình của chính nó; KHÔNG `require` module nào trong
  `src/services/` hay `src/routes/`. Service gọi Engine một chiều sau commit. Hướng phụ thuộc:
  `routes -> services -> engine -> repositories`, không có vòng.
- **Rationale**: Nguyên tắc III cấm service gọi service để tránh vòng phụ thuộc; Engine không phải service
  và không bao giờ gọi ngược lên service nên không tạo vòng. Một thành phần duy nhất chịu trách nhiệm cho
  BR-01, BR-03, BR-04, BR-05, BR-12, BR-13, BR-15, BR-16 (Nguyên tắc VI). Đúng cách gọi Human quy định ở
  D-24.
- **Alternatives considered**: (1) route gọi Engine sau khi service trả về: route chứa điều phối nghiệp vụ,
  trái Nguyên tắc III; (2) chép logic chọn ứng viên vào cả hai service: trùng lặp, hai nơi chịu trách
  nhiệm một luật; (3) `EventEmitter` có sẵn của Node: không thêm dependency nhưng che luồng điều khiển, khó
  bảo đảm "sau commit" và khó kiểm thử tất định; (4) đặt Engine trong `src/services/`: dễ bị hiểu là service
  gọi service.

## R-03 Gọi Engine sau commit, ngoài giao dịch

- **Decision**: sau `commit` và `release` của thao tác hủy hoặc mở lại, service gọi và chờ
  `offerEngine.handleSlotFreedAfterCommit({ slotId, reason })` (T041), hàm bọc `handleSlotFreed` trong một khối
  bắt lỗi riêng; lỗi được ghi log mức error
  (`console.error`, cơ chế log hiện có) kèm `slotId` và `reason`, không làm thất bại và không đổi response
  của endpoint cũ (FR-024, AC-2.12). Engine mở giao dịch riêng của nó. Áp dụng như nhau cho các điểm gọi
  Engine sau từ chối và sau gỡ mục chờ.
- **Khôi phục (Human D-32)**: phiên bản này KHÔNG có cơ chế khôi phục tự động; slot giữ `available` nên
  không mất dữ liệu và không đặt trùng; nhân viên xử lý thủ công như hiện nay. Transactional outbox chỉ được
  ghi nhận là cải tiến Should Have cho phiên bản sau, cân nhắc khi tỉ lệ lỗi Engine thực tế hoặc yêu cầu độ
  tin cậy cao hơn đòi hỏi; tài liệu này không thiết kế cơ chế đó.
- **Rationale**: D-24; Nguyên tắc I; chờ kết quả giúp kiểm thử tất định (khi response của thao tác hủy trả
  về, đề xuất đã nằm trong cơ sở dữ liệu). Chi phí: thời gian phản hồi của hủy và mở lại tăng thêm vài truy
  vấn có chỉ mục; hợp đồng không đổi.
- **Alternatives considered**: chạy nền không chờ (`setImmediate`): phản hồi nhanh hơn nhưng kiểm thử không
  tất định và lỗi khó quan sát; chạy trong giao dịch: chính là phương án A.

## R-04 Nhận biết đúng "mở lại slot" và khe hở HT-GAP-10

- **Decision (AI đề xuất, Human checkpoint)**: đưa nhánh đặt `status = available` của
  `slotService.updateSlot` vào một giao dịch: khóa slot bằng `slotRepository.findForUpdate`, đếm lịch hẹn
  đang hoạt động trong cùng giao dịch, cập nhật, commit; ghi nhận trạng thái trước để chỉ gọi Engine khi
  slot thực sự chuyển `booked` sang `available`. Thêm hàm repository mới nhận `client` (không đổi chữ ký
  hàm cũ). Request, response, mã lỗi và thông báo của `PUT /api/slots/:id` giữ nguyên, kể cả hành vi
  HT-GAP-07 (không sửa trong phạm vi này).
- **Rationale**: Nguyên tắc V yêu cầu mọi thay đổi `slots.status` nằm trong giao dịch có khóa dòng; cần
  trạng thái trước tin cậy để không kích hoạt nhầm khi nhân viên chỉ đổi giờ hoặc gửi `available` cho slot
  vốn đã `available` (BR-13). Ba test cũ chạm nhánh này (dòng 152, 163, 191 của `tests/api.test.js`) phải
  vẫn xanh.
- **Alternatives considered**: giữ code cũ và đọc trạng thái trước bằng một truy vấn riêng: lặp lại khe
  hở đọc rồi ghi; không kích hoạt khi mở lại: trái D-05.

## R-05 Chọn ứng viên và tạo đề xuất an toàn đồng thời

- **Decision**: `offerEngine.evaluateSlot(slotId)` chạy trong một giao dịch:
  1. Khóa slot (`select ... for update`, tái dùng `slotRepository.findForUpdate`); slot không tồn tại hoặc
     không `available` thì dừng (BR-10, BR-12).
  2. Kiểm tra lead time: thời điểm bắt đầu slot (giờ Asia/Ho_Chi_Minh) phải cách thời điểm xét ít nhất 30
     phút (BR-16).
  3. Slot đã có đề xuất `pending` thì dừng (BR-05 a).
  4. Lấy ứng viên đầu tiên thỏa BR-03 (a) đến (f) và BR-05 (b) (mục chờ không đang giữ đề xuất `pending`)
     theo thứ tự BR-04: hạng ưu tiên (`urgent` 1, `high` 2, `normal` 3) tăng dần, `created_at` tăng dần,
     `id` tăng dần, giới hạn 1 dòng. Điều kiện (e) xét theo `patient_id` của đề xuất cũ, không theo mục chờ (mục
     chờ bị gỡ rồi thêm lại vẫn bị loại, Human D-38), và chỉ tính đề xuất `declined`, `expired` của chính slot
     đó; đề xuất `superseded` không loại bệnh nhân (Human D-39). Chỉ mục `appointment_offers_slot_patient_idx`
     phục vụ điều kiện này (`data-model.md` mục 3).
  5. Khóa dòng bệnh nhân của ứng viên (`patients ... for update`), rồi khóa dòng mục chờ ứng viên
     (`waiting_list_entries ... for update`); hai hàm khóa đặt ở `waitingListRepository` (CMP-04,
     `lockPatientForUpdate`, `lockEntryForUpdate`; AI đề xuất ở T039, dùng chung cho R-13); kiểm tra lại mục còn `active`, mục chưa có đề xuất `pending`
     (BR-05 b), (d), (f), để chặn hai giao dịch Engine cùng lúc tạo hai đề xuất trùng giờ cho một bệnh nhân và
     chặn đề xuất cho mục vừa bị gỡ (I-W6); không còn thỏa thì loại ứng viên này (ghi vào danh sách đã loại của
     lượt) và quay lại bước 4.
  6. Chèn đề xuất `pending`, `expires_at = now() + OFFER_TTL_MINUTES` với `on conflict do nothing` trên chỉ
     mục `one_pending_offer_per_entry`: không chèn được thì loại ứng viên và quay lại bước 4; vướng chỉ mục
     `one_pending_offer_per_slot` (slot đã có `pending`) thì dừng, xử lý như "đã có đề xuất".
  7. Commit.
- **Savepoint cho từng ứng viên** (Human D-47, checkpoint T042; AI đề xuất sau review độc lập, finding M1):
  bước 5 và 6 của mỗi ứng viên chạy trong savepoint `offer_candidate`. Ứng viên bị loại thì `rollback to
  savepoint` (PostgreSQL nhả khóa dòng bệnh nhân và mục chờ lấy sau savepoint) rồi `release savepoint` trước khi
  quay lại bước 4; ứng viên được chọn thì `release savepoint`, khóa giữ tới commit. Không có savepoint, Engine giữ
  khóa của mọi ứng viên đã loại, nên hai lượt xét hai slot khác chuyên khoa có thể khóa hai bệnh nhân theo thứ
  tự ngược nhau và bế tắc (40P01): một giao dịch bị hủy, lỗi chỉ được ghi log (D-32) và slot bị bỏ trống tới
  lần kích hoạt sau. Test: "R-05 D-47 ..." trong `tests/offerEngine.test.js` (tái hiện bế tắc khi chưa sửa).
- **Thứ tự khóa toàn cục** (rà soát độc lập Activity 2): **slot -> bệnh nhân -> đề xuất -> mục chờ**. Mỗi luồng
  chỉ lấy một dãy con theo đúng thứ tự: Engine slot -> bệnh nhân -> mục chờ (nhờ savepoint của D-47, tại mỗi thời
  điểm Engine giữ tối đa một khóa bệnh nhân); chấp nhận slot -> bệnh nhân ->
  đề xuất -> mục chờ; từ chối slot -> đề xuất; gỡ mục chờ slot của đề xuất -> bệnh nhân -> đề xuất -> mục chờ
  (R-13); lượt quét slot -> đề xuất: mỗi bước khóa trước các slot liên quan bằng `for update skip locked` theo thứ tự
  mã slot rồi mới đổi dòng đề xuất (Human D-51, R-07). Luồng hủy cũ khóa lịch hẹn rồi slot nhưng gọi Engine sau khi
  đã commit, nên không lồng khóa.
- **Rationale**: Nguyên tắc V (khóa dòng, câu lệnh có điều kiện, chỉ mục duy nhất làm lớp phòng thủ cuối);
  BR-05 được bảo đảm ở cơ sở dữ liệu bằng hai chỉ mục `one_pending_offer_per_slot` và
  `one_pending_offer_per_entry` (D-16, D-25).
- **Alternatives considered**: chọn ứng viên trong bộ nhớ (trái D-24); khóa tư vấn (advisory lock) theo
  bệnh nhân: tương đương nhưng khác phong cách với code hiện có; chỉ dựa vào kiểm tra ở service: trái
  Nguyên tắc V.

## R-06 Thời gian và múi giờ (D-21, HT-GAP-23)

- **Decision**: hằng số `APP_TIME_ZONE = 'Asia/Ho_Chi_Minh'`. Thời điểm bắt đầu slot được đổi sang mốc thời
  gian tuyệt đối trong SQL bằng `(date + start_time) at time zone 'Asia/Ho_Chi_Minh'` rồi so với `now()`.
  `expires_at` là `timestamptz` tính từ `now()`, không phụ thuộc múi giờ. Trùng giờ so khoảng giờ cùng ngày
  của hai slot (cả hai là giờ địa phương) theo định nghĩa của Human D-31 (FR-031): khoảng nửa mở
  `[start_time, end_time)`, chạm mép không trùng. API trả `expiresAt` dạng ISO 8601
  UTC và `remainingSeconds` tính tại máy chủ lúc đọc, để giao diện đếm ngược không phụ thuộc đồng hồ máy
  người dùng.
- **Rationale**: PostgreSQL 16 có sẵn dữ liệu múi giờ, không cần thư viện; không đổi múi giờ của phiên kết
  nối nên các truy vấn cũ dùng `current_date` giữ nguyên hành vi.
- **Alternatives considered**: `set time zone` cho phiên kết nối: đổi hành vi của truy vấn cũ (lọc "từ hôm
  nay"), trái Nguyên tắc I; tính bằng JavaScript: dễ lệch và trùng lặp logic.
- **Ghi nhận**: dữ liệu mẫu vẫn dùng `current_date` theo UTC (HT-GAP-23); không sửa trong phạm vi này.

## R-07 Sweeper

- **Decision**: `src/engine/offerSweeper.js` xuất `sweepOnce()`, `startSweeper()`, `stopSweeper()`;
  `startSweeper()` chỉ được gọi trong `start()` của `server.js` (test import `app` không khởi động
  sweeper). Mỗi lượt:
  1. `superseded` (**Human quyết định D-34**, không còn là AI đề xuất): đề xuất `pending` có slot không còn
     `available` (BR-10) được chuyển `superseded` bằng câu lệnh có điều kiện, kể cả đề xuất đã quá hạn;
     không xét người kế tiếp. Bước này chạy trước bước hết hạn để đề xuất quá hạn mà slot đã bị giữ thành
     `superseded`, không thành `expired` (AC-4.9).
  2. `expired`: câu lệnh cập nhật có điều kiện `status = 'pending' and expires_at <= now()` và slot còn
     `available`, trả về các dòng đã đổi (BR-09). Mỗi đề xuất chỉ được một lượt quét đổi trạng thái (AC-4.7).
  3. Với mỗi slot của đề xuất vừa `expired`: gọi `offerEngine.handleSlotFreedAfterCommit({ slotId, reason:
     'offer_expired' })` (T041, bọc `handleSlotFreed` trong khối bắt lỗi và ghi log; Engine chạy `evaluateSlot`)
     để xét người kế tiếp (BR-09, BR-16); Engine tự dừng nếu
     slot không còn `available`, nên không tạo đề xuất mới (D-34).
  Khóa slot trước (**Human quyết định D-51**, 2026-12-10, checkpoint sau Phase 11; AI đề xuất cho finding F1 của rà soát
  độc lập): trong bước 1 và bước 2, câu đầu tiên khóa các dòng slot liên quan bằng `select ... for update skip locked`
  theo thứ tự mã slot (bước 1: slot không còn `available` có đề xuất `pending`; bước 2: slot còn `available` có đề xuất
  `pending` đã quá hạn). Khi khóa, PostgreSQL xét lại điều kiện trạng thái slot trên phiên bản mới nhất của dòng, và
  slot đã khóa thì không luồng nào đổi được trạng thái cho tới khi lượt quét commit. Câu thứ hai mới đổi dòng đề xuất
  của đúng các slot đã khóa, vẫn là câu cập nhật có điều kiện (Nguyên tắc V). Thứ tự này theo thứ tự khóa toàn cục
  slot -> đề xuất (R-05). Slot đang bị giao dịch khác giữ (hủy lịch, mở lại, đặt lịch, chấp nhận, từ chối, Engine) bị bỏ
  qua ở lượt này và được lượt sau xử lý. Hệ quả: thao tác hủy lịch hoặc mở lại slot gặp đúng slot mà lượt quét vừa khóa
  thì chờ lượt quét commit, nên Engine thấy `superseded` đã commit và xét người kế tiếp (trước D-51, Engine thấy đề
  xuất cũ còn `pending` nên dừng, rồi lượt quét mới commit `superseded`: slot `available` mà không còn đề xuất nào);
  một lần đặt lịch commit giữa bước 2 không còn làm đề xuất thành `expired` thay cho `superseded` (FR-032); một slot đang
  bị khóa không chặn lượt quét xử lý các slot khác.
  Ranh giới giao dịch: bước 1 và bước 2 là hai giao dịch ngắn riêng (`begin`, đặt `lock_timeout` chỉ cho giao dịch
  bằng `set_config('lock_timeout', ..., true)`, tương đương `set local`; một hàm repository gồm câu khóa slot và câu đổi
  đề xuất; `commit`); bước 3 chỉ chạy sau khi cả hai đã commit, đúng ràng buộc 1 của D-24. Giá trị `lock_timeout` là
  2 giây cho mỗi giao dịch, hằng số có tên `SWEEP_LOCK_TIMEOUT_MS = 2000` (**Human quyết định D-49**, 2026-12-10, CX-01
  của `tasks.md`). `lock_timeout` của PostgreSQL giới hạn từng lần chờ một khóa, không giới hạn cả giao dịch hay cả
  lượt quét: với D-51, lượt quét không chờ khóa slot mà bỏ qua, nên giá trị này chỉ còn chặn lần chờ khóa dòng đề
  xuất. Bước nào chờ một khóa quá 2 giây thì lỗi `55P03`, giao dịch bị rollback, lượt quét ghi log mức error và lượt
  sau thử lại; cờ đang chạy (bên dưới) bảo đảm các lượt quét của cùng tiến trình không chồng nhau. Lời gọi Engine ở
  bước 3 chạy ngoài hai giao dịch nên không chịu `lock_timeout` (câu chữ đoạn này sửa ở checkpoint sau Phase 11,
  finding F2; bản trước ghi sai rằng hai giao dịch chờ khóa tối đa 4 giây cho mỗi lượt quét). Bước 1 ghi
  `superseded_reason = 'slot_taken'` (D-35).
  Chu kỳ mặc định 30 giây, cấu hình `OFFER_SWEEP_INTERVAL_SECONDS` trong khoảng 5 đến 60 (AI đề xuất, Human duyệt D-41); chu kỳ
  mặc định giữ độ trễ trong 60 giây (D-12), chu kỳ đặt sát 60 có thể vượt (hạn chế đã chấp nhận ở D-41). Một cờ "đang chạy" trong tiến trình bỏ qua lượt mới khi lượt trước
  chưa xong; cờ này chỉ là trạng thái điều phối, không phải dữ liệu nghiệp vụ (D-24 vẫn giữ). Mỗi lượt tự bắt lỗi,
  ghi log mức error rồi lượt sau vẫn chạy; không có giám sát ngoài log và `GET /health` giữ nguyên hợp đồng (Human
  D-42). Kết nối bị PostgreSQL cắt (khởi động lại hoặc tắt CSDL, mã `57P01`), dù đang rảnh trong pool hay đang được
  mượn giữa hai câu lệnh, được listener mà `src/db/pool.js` gắn vào mọi kết nối (`pool.on("connect")`) ghi log mức
  error; câu lệnh kế tiếp trên kết nối hỏng bị từ chối như một lỗi CSDL thường, pool tự bỏ kết nối hỏng và mở kết nối
  mới ở lần truy vấn sau, nên tiến trình không sập và lượt quét sau vẫn chạy (phát hiện P-1 khi thử tay K-8; Human
  quyết định sửa phần kết nối rảnh tại checkpoint T131, 2026-12-11, và phần kết nối đang mượn ngày 2026-12-15). `startSweeper()` chạy lượt quét đầu tiên ngay khi được gọi (trong `start()`, sau migrate và seed), rồi lặp mỗi
  `OFFER_SWEEP_INTERVAL_SECONDS` giây, nên đề xuất quá hạn trong lúc ứng dụng dừng (MA-03) được xử lý ngay khi khởi
  động (**Human quyết định D-50**, 2026-12-10, CX-05).
- **Rationale**: đúng D-09, D-12, D-34; câu lệnh có điều kiện và chỉ mục duy nhất làm nhiều lượt quét hoặc
  nhiều bản sao vẫn an toàn. Thao tác từ chối cũng khóa slot và chuyển `superseded` khi slot không còn
  `available` (D-34), giống thao tác chấp nhận (R-13).
- **Alternatives considered**: `pg_cron` (cần extension, đổi hạ tầng); một `setTimeout` cho mỗi đề xuất
  (trạng thái trong bộ nhớ, mất khi khởi động lại, trái D-24); hết hạn "lười" khi đọc (không chuyển người kế
  tiếp nếu không ai đọc, là phương án A). Cho D-51 (AI đề xuất): một câu duy nhất với CTE khóa slot
  (`with ... as materialized (select ... for update skip locked) update ...`): CTE được tính theo nhu cầu của câu
  ngoài nên không bảo đảm mọi khóa slot có trước khi đổi dòng đề xuất đầu tiên, còn hai câu trong cùng giao dịch ngắn
  rõ hơn và không phụ thuộc kế hoạch thực thi; khóa slot không kèm `skip locked`: một slot đang bị giữ chặn cả bước
  tới `lock_timeout` rồi làm hỏng bước (chặn đầu hàng); `nowait`: một slot bị giữ làm hỏng ngay cả bước.

## R-08 Cấu hình

- **Decision**: `src/engine/offerConfig.js` không đọc cấu hình khi nạp module; hàm thuần `parseOfferConfig(env)`
  kiểm tra giá trị, `getOfferConfig()` đọc `process.env` một lần ở lần gọi đầu và giữ kết quả; `start()` trong
  `server.js` gọi `getOfferConfig()` ở bước đầu tiên, trước `waitForDatabase()` và trước khi lắng nghe (AI đề xuất
  ở T012, T013, Human duyệt ở T042):
  `OFFER_TTL_MINUTES` (D-01, D-33): số nguyên từ 1 đến 29, mặc định 15 khi không đặt; biến được đặt nhưng rỗng
  là giá trị sai, áp cho cả hai biến (Human D-48, checkpoint T042); giá trị không phải
  số nguyên hoặc ngoài khoảng làm hàm kiểm tra cấu hình ném lỗi, nên ứng dụng ghi lỗi và thoát mã 1, đúng cách
  khởi động lỗi hiện có (F-6), không tự thay bằng giá trị mặc định (Human D-33).
  `OFFER_SWEEP_INTERVAL_SECONDS` (AI đề xuất, Human duyệt D-41 ngày 2026-12-09): số nguyên từ 5 đến 60, mặc định 30; để nhất quán với D-33,
  giá trị sai cũng làm ứng dụng báo lỗi và không khởi động. Lead time 30 phút là hằng số (D-10 không yêu cầu
  cấu hình). Bổ sung hai biến vào `.env.example`.
- **Rationale**: không thêm thư viện đọc `.env` (Nguyên tắc II); HT-GAP-13 cho thấy dự án chưa có cơ chế
  cấu hình dùng chung, nên module cấu hình riêng của tính năng là đủ.

## R-09 Xử lý lỗi của endpoint mới

- **Decision**: service ném `httpError(4xx, "<tiếng Việt>")` như hiện có. Route mới bọc lỗi không có
  `statusCode` thành `httpError(500, "Lỗi máy chủ")` qua helper mới `src/utils/safeError.js` sau khi ghi
  log, để bộ xử lý lỗi chung (không đổi) không lộ thông báo PostgreSQL (HT-GAP-06). Lỗi vi phạm chỉ mục duy
  nhất khi thêm mục chờ đồng thời được service đổi thành 409 với thông báo nghiệp vụ. Route mới không ghép
  `...req.body` vào tham số (tránh HT-GAP-07); mã trên đường dẫn được kiểm là số nguyên dương chặt chẽ
  (tránh HT-GAP-11).
- **Alternatives considered**: sửa bộ xử lý lỗi chung trong `server.js`: đổi nội dung phản hồi 500 của 16
  endpoint cũ, trái Nguyên tắc I.

## R-10 Kiểm thử (Nguyên tắc VIII)

- **Decision**: test tích hợp theo đúng khuôn `tests/api.test.js` (reset dữ liệu trước mỗi test, HTTP thật,
  cổng ngẫu nhiên); CT-01 dùng `tests/waitlist.test.js`, CT-02 đến CT-10 dùng các file test và helper
  `tests/helpers/offerFixtures.js` liệt kê ở cây file của `plan.md` (bố cục file là AI đề xuất của `tasks.md`); mỗi
  test ghi mã `AC-x.y` (hoặc MA, FR, D) ở đầu tên. Kiểm thử đồng thời bắt buộc cho mọi luồng chạm chỉ mục duy nhất:
  AC-1.4, AC-2.2, AC-2.7, AC-2.11, AC-2.14, AC-3.3, AC-3.4, AC-3.5, AC-4.1, AC-4.6, AC-4.7, AC-6.1, AC-6.3, MA-07 và
  phép trộn xuyên thành phần (danh sách ở cuối ma trận phủ AC của `tasks.md`); số vòng lặp là hằng số có tên trong
  helper (AI đề xuất, `tasks.md` mục quy ước). `tests/api.test.js` không bị sửa.
- **Kiểm soát thời gian** (AI đề xuất, Human duyệt ở T042): test tạo slot với giờ tương đối theo Asia/Ho_Chi_Minh;
  đưa đề xuất về quá hạn bằng SQL thì dời cả `created_at` và `expires_at` lùi cùng một khoảng, để giữ CHECK
  `expires_at > created_at`; đổi trạng thái đề xuất bằng SQL thì ghi kèm `closed_at`, và `superseded_reason` khi
  sang `superseded`, theo các CHECK của ENT-02 (`data-model.md` mục 3); đóng mục chờ bằng SQL thì ghi `closed_at`
  theo CHECK của ENT-01; sau đó gọi `sweepOnce()` trực tiếp, test không khởi động sweeper.
- **Biên lead time của AC-2.8** (AI đề xuất, Human duyệt ở T042): Engine so giờ bắt đầu slot với `now()` của cơ sở
  dữ liệu và không có cơ chế tiêm đồng hồ, nên mốc "đúng 30 phút" không kiểm chính xác được (thời gian trôi giữa lúc
  tạo slot và lúc xét). T029 kiểm với sai số `LEAD_TIME_TOLERANCE_SECONDS = 10`: slot bắt đầu sau 30 phút trừ 10
  giây không có đề xuất, sau 30 phút cộng 10 giây có đề xuất.
- **Điểm còn thiếu AC và cách đo SC**: MA-03 đến MA-08 kiểm bằng task kiểm thử riêng ghi mã MA-xx, không thêm AC
  (Human D-44). Cách đo theo Human D-45: SC-001, SC-002, SC-004, SC-005, SC-008 bằng test tích hợp; SC-003 bằng test
  với thời hạn phản hồi rút ngắn, gọi trực tiếp một lượt quét, chu kỳ quét mặc định 30 giây; SC-006 bằng `npm test`
  và đối chiếu 16 endpoint, `package.json`; SC-007 đo thủ công theo kịch bản K-8 của `quickstart.md`.
- **Rủi ro đã biết**: `node --test` chạy các file song song trên cùng một cơ sở dữ liệu và có thể bế tắc
  (bước 19 của hướng dẫn); `npm test` xóa sạch dữ liệu (HT-GAP-14). Đã xử lý ở CT-01 bằng `tests/run-serial.js`
  chạy tuần tự từng file (Human D3-11), không làm yếu test; `DATABASE_URL` của `npm test` luôn trỏ tới cơ sở dữ liệu
  kiểm thử riêng.
- **Đo coverage** (**Human quyết định D-54**, 2026-12-10, Human checkpoint T131; CX-04 của `tasks.md`): chạy
  `node --experimental-test-coverage tests/run-serial.js` với `DATABASE_URL` trỏ tới một cơ sở dữ liệu kiểm thử riêng.
  Cờ này có sẵn trong Node 20.9, không thêm dependency; `run()` của `node:test` chạy mỗi file test trong một tiến trình
  con và số liệu coverage được gom từ mọi tiến trình con (lần chạy kiểm ngày 2026-12-10: 262/262 test đạt). Ngưỡng đạt
  của T138: mỗi file đích đạt ít nhất 80% số dòng và ít nhất 80% số nhánh. File đích: mọi file trong `src/engine/`,
  `src/services/offerService.js`, `src/services/waitingListService.js` và các repository do tính năng 001 thêm
  (`offerRepository.js`, `offerRemainingSeconds.js`, `slotOverlap.js`, `waitingListRepository.js`). Chưa thêm script npm
  cho lệnh này (chưa có quyết định). T138 là task quy trình: số liệu phục vụ code review ở bước 23, không chứng minh
  FR, SC hay AC nào.

## R-11 Giao diện

- **Decision**: nhân viên: khu "Danh sách chờ" trong `public/js/views/staff.js` (biểu mẫu thêm mục chờ dùng
  danh sách bệnh nhân từ `state.users` đã nạp qua `GET /api/demo-users`, chuyên khoa qua
  `GET /api/specializations`, bác sĩ qua `GET /api/doctors`; bảng mục chờ kèm đề xuất `pending`, nút gỡ).
  Bệnh nhân: thẻ đề xuất trong `public/js/views/patient.js` có đếm ngược từ `remainingSeconds`, nút Chấp
  nhận và Từ chối; làm mới bằng polling `GET /api/my-offers` mỗi 30 giây khi đang đăng nhập vai bệnh nhân và
  khi có sự kiện `medbook:reload`. Mọi giá trị đi qua `escapeHtml`. Tại Human checkpoint T131 (2026-12-10), Human
  quyết định thêm: hai khu mới nạp riêng, ngoài các lời gọi hiện có của `loadAll`; lỗi nạp hiện ngay trong khu, không
  đổi trạng thái đồng bộ hay toast của luồng hiện có (Nguyên tắc I); thêm, gỡ mục chờ và từ chối đề xuất thành công
  phát `medbook:reload` như chấp nhận (UI-02 của `bai-nop/day2/design-context/ApiEventCatalogue.md`); chi tiết ở ghi
  chú Human checkpoint T131 của `tasks.md`.
  Bố cục thẻ đề xuất (**Human quyết định D-52**, 2026-12-10, Human checkpoint T119; nguồn câu hỏi
  `bai-nop/day2/design-context/README.md:137`):
  1. Hình thức khám: mỗi thẻ `pending` còn hạn có ô chọn "Hình thức" mặc định "Khám trực tiếp" (`in_person`), lựa
     chọn còn lại "Tư vấn online" (`online`), theo sau là nút Chấp nhận và nút Từ chối; cùng mẫu với ô chọn hình thức
     của màn hình đặt lịch hiện có (`<select id="appointmentType">`). Chấp nhận là một thao tác (SC-007).
  2. Đếm ngược và danh sách: đếm ngược dạng mm:ss ("Chờ phản hồi - còn 12:34"), trình duyệt giảm mỗi giây từ
     `remainingSeconds`, đồng bộ lại sau mỗi lần polling 30 giây `GET /api/my-offers` và khi có `medbook:reload`. Đếm
     ngược về 0 thì thẻ hiện "Đề xuất đã hết hạn" và ẩn nút phản hồi (FR-018, MA-08); đề xuất `pending` có
     `remainingSeconds = 0` hiện giống vậy. Đề xuất đã đóng (`superseded`, `expired`, `accepted`, `declined`) nằm trong
     CÙNG danh sách, theo thứ tự của API (mới nhất trước), làm mờ, không có nút. `superseded` hiện theo
     `supersededReason`: `slot_taken` "Khung giờ không còn khả dụng", `entry_removed` "Đề xuất không còn hiệu lực";
     `expired` hiện "Đề xuất đã hết hạn" (D-35, `contracts/offers.md`).
  Nhãn tiếng Việt trên giao diện (**Human quyết định D-53**, 2026-12-10, CX-02 của `tasks.md`, bộ A): mức ưu tiên
  `urgent` "Khẩn cấp", `high` "Ưu tiên cao", `normal` "Bình thường"; trạng thái mục chờ `active` "Đang chờ",
  `fulfilled` "Đã có lịch", `removed` "Đã gỡ". Human xác nhận nhãn trạng thái đề xuất do AI đề xuất ở
  `contracts/offers.md`: `pending` "Chờ phản hồi" (kèm đếm ngược), `accepted` "Đã chấp nhận", `declined` "Đã từ
  chối". Mọi nhãn đặt tập trung ở `labels` của `public/js/state.js` (ADR-007, T120).
- **Rationale**: không cần endpoint mới để liệt kê bệnh nhân (YAGNI); tái dùng điểm kết nối hiện có
  (`06-thanh-phan-va-luong.md` §3). Cho D-52: ô chọn có giá trị mặc định giữ thao tác chấp nhận ở một lần bấm (SC-007)
  mà vẫn gửi `type` tường minh như D-26 yêu cầu (API-05 vẫn bắt buộc `type`; AC-3.11 được kiểm ở tầng API, T053,
  T062), và lặp lại mẫu bệnh nhân đã gặp ở màn hình đặt lịch; đếm ngược mỗi giây chạy trên trình duyệt nên không thêm
  tải cho máy chủ (polling vẫn 30 giây, D-07), còn việc đồng bộ lại theo
  `remainingSeconds` của máy chủ giới hạn độ lệch trong một chu kỳ polling; giữ đề xuất đã đóng trong cùng danh sách
  đúng BR-11 (mới nhất trước) và D-35 (đề xuất `superseded` vẫn được hiển thị, AC-4.10).
- **Alternatives considered**: thêm `GET /api/patients` cho nhân viên: tách khỏi dữ liệu đăng nhập demo
  nhưng thêm endpoint; giữ làm phương án nếu Human muốn. Các phương án Human không chọn ở T119 (2026-12-10): hai nút
  chấp nhận riêng cho từng hình thức khám; ô chọn không có giá trị mặc định và nút Chấp nhận bị vô hiệu tới khi
  bệnh nhân chọn; một khu lịch sử riêng, thu gọn, cho đề xuất đã đóng; đếm ngược chỉ theo phút và chỉ cập nhật theo
  chu kỳ polling; bộ nhãn B ("Rất gấp", "Gấp", "Thường" cho mức ưu tiên; "Đang chờ", "Đã nhận lịch", "Đã rút khỏi
  danh sách" cho trạng thái mục chờ).

## R-12 Dữ liệu mẫu, migration và reset

- **Decision**: không nạp dữ liệu mẫu cho danh sách chờ và đề xuất; `migrate.js` thêm hai bảng và các chỉ
  mục bằng `create ... if not exists` (chạy lại được); `resetData()` trong `seed.js` thêm hai bảng mới vào
  lệnh `truncate`. Không sửa dữ liệu mẫu hiện có.
- **Rationale**: Ràng buộc kỹ thuật bổ sung (dữ liệu mẫu chạy lại được, không ghi đè dữ liệu người dùng);
  tránh lặp HT-GAP-01, HT-GAP-02.

---

## R-13 Luồng chấp nhận và gỡ mục chờ theo quyết định D-26, D-27, D-29

- **Decision (thứ tự trong giao dịch chấp nhận, AI đề xuất thực hiện D-26, D-27)**:
  1. Kiểm tra `type` trước khi mở giao dịch: thiếu thì 400 `Thiếu type`, khác `in_person` và `online` thì
     400 `Hình thức khám không hợp lệ` (D-26); đề xuất không đổi.
  2. `begin`, đọc đề xuất (chưa khóa), kiểm chủ sở hữu (403), kiểm `pending` (409 `Đề xuất không còn hiệu
     lực`) và hạn (409 `Đề xuất đã hết hạn`) để trả lỗi sớm.
  3. Khóa slot, rồi khóa dòng bệnh nhân (cùng khóa Engine dùng ở R-05), theo thứ tự khóa toàn cục.
  4. Đọc lại đề xuất `for update`: không còn `pending` thì `rollback`, 409 `Đề xuất không còn hiệu lực`, TRƯỚC
     khi xét slot (yêu cầu chấp nhận thứ hai gửi đồng thời dừng ở đây, không đổi nhầm đề xuất `accepted` sang
     `superseded`); quá hạn thì 409 `Đề xuất đã hết hạn`.
  5. Slot không `available` thì đề xuất chuyển `superseded` (`superseded_reason = 'slot_taken'`), `commit`, trả
     409 `Khung giờ không còn khả dụng` (D-18, D-34).
  5b. Giờ bắt đầu slot theo giờ Asia/Ho_Chi_Minh đã qua (slot bị đổi giờ sau khi tạo đề xuất, R-26) thì
     `rollback`, trả 409 `Khung giờ không còn khả dụng`, đề xuất giữ `pending` (D-46).
  6. Kiểm tra lại trùng giờ theo D-31 với các lịch hẹn đang hoạt động của bệnh nhân; trùng thì `rollback`,
     trả 409 `Đã có lịch hẹn khác trùng giờ`, đề xuất giữ `pending` (D-27).
  7. Tạo lịch hẹn `booked` với `type` đã chọn, slot `booked`, rồi cập nhật có điều kiện đề xuất sang `accepted`
     kèm `appointment_id` và `closed_at` trong cùng một câu (CHECK của ENT-02 không hoãn được; `/speckit-analyze`
     I1, 2026-12-09), mục chờ `active` -> `fulfilled`, `commit`. Mọi câu lệnh có điều kiện phải đổi đúng 1 dòng; đổi mục chờ được
     0 dòng (mục vừa bị gỡ) thì `rollback`, 409 `Đề xuất không còn hiệu lực` (I-W6).
- **Decision (từ chối, D-34)**: đọc đề xuất, kiểm chủ sở hữu, `pending`, hạn trước; `begin`; khóa slot; đọc lại
  đề xuất `for update` như bước 4; slot không `available` (đề xuất còn `pending`, còn hạn) thì `superseded`
  (`slot_taken`), `commit`, 409 `Khung giờ không còn khả dụng`, không gọi Engine; ngược lại `declined`, kiểm số
  dòng, `commit`, gọi Engine với `offer_declined`.
- **Giới hạn đã biết**: luồng đặt trực tiếp hiện có không khóa dòng bệnh nhân và không có luật trùng giờ
  (HT-GAP-03), nên một lần đặt trực tiếp trùng giờ của chính bệnh nhân xảy ra đúng cùng lúc với thao tác
  chấp nhận vẫn có thể lọt qua bước 6. Không sửa luồng cũ (Nguyên tắc I, D-18); ghi vào rà soát độ tin cậy.
- **Decision (gỡ mục chờ, D-29)**: theo thứ tự khóa toàn cục: đọc đề xuất `pending` của mục (nếu có); `begin`;
  khóa slot của đề xuất, khóa dòng bệnh nhân, đọc lại đề xuất `for update`, còn `pending` thì đổi sang
  `superseded` (`superseded_reason = 'entry_removed'`, D-35); sau khi khóa dòng bệnh nhân luôn đọc lại đề xuất
  `pending` của mục (Engine khóa bệnh nhân trước khi chèn nên từ đây không phát sinh đề xuất mới); đề xuất thuộc slot
  chưa khóa (lần đầu không có đề xuất, hoặc đề xuất đọc lần đầu đã kết thúc và Engine vừa tạo đề xuất khác cho mục)
  thì `rollback` và chạy lại thủ tục một lần; lần chạy lại vẫn lệch thì `rollback`, ghi log mức error, trả 500
  `Lỗi máy chủ` (FR-025), hợp đồng API-03 không đổi (`/speckit-analyze` U1, Human duyệt 2026-12-09). Ghi chú hiện thực
  (CT-07, T117): service chỉ `rollback` rồi ném lỗi có `code = 'STALE_PENDING_OFFER'`; router đổi lỗi đó thành 500
  `Lỗi máy chủ` qua `toSafeError` (lỗi gốc giữ ở `cause`), và dòng log mức error do bộ xử lý lỗi chung của ứng dụng
  (`server.js`, `console.error` cho mọi mã từ 500) ghi, không phải service; cuối cùng cập nhật có
  điều kiện mục chờ `active` sang `removed` (bản trước đổi mục chờ trước rồi mới đổi đề xuất, ngược thứ tự của
  chấp nhận nên có thể bế tắc); sau `commit`, `waitingListService`
  gọi `offerEngine.handleSlotFreedAfterCommit({ slotId, reason: 'entry_removed' })` (T041, bọc `handleSlotFreed`
  trong khối bắt lỗi và ghi log) để xét người kế tiếp; lỗi của
  Engine không đổi kết quả gỡ. `entry_removed` là lý do xét lại (như `offer_declined`, `offer_expired`),
  không phải sự kiện kích hoạt mới theo BR-01.
- **Rationale**: thứ tự trên cho thông báo rõ nhất (đề xuất đã kết thúc báo trước, slot mất báo trước trùng
  giờ) và chỉ giữ đề xuất `pending` đúng trong các trường hợp D-26, D-27 yêu cầu.
- **Alternatives considered**: kiểm tra trùng giờ trước khi khóa slot: nếu slot đã mất, bệnh nhân nhận
  thông báo trùng giờ dù đề xuất thực chất đã hết giá trị; đánh dấu `superseded` khi trùng giờ: trái D-27.

---

## Quyết định của Human cho các câu hỏi mở (vòng clarify 2 và 4)

Mọi thiết kế tạm trước đây đã được thay bằng quyết định của Human; không còn câu hỏi nghiệp vụ mở. Cột cuối là
phần thiết kế đã cập nhật. Các điểm thiết kế mức hiện thực CX-01 đến CX-05 ghi ở `tasks.md`; không còn điểm nào
**Cần xác nhận** (CX-03 giải quyết ngày 2026-12-09; CX-01, CX-05 chốt ngày 2026-12-10 bằng Human D-49, D-50; CX-02
chốt ngày 2026-12-10 bằng Human D-53; CX-04 chốt ngày 2026-12-10 bằng Human D-54).

| OQ | Quyết định | Thiết kế đã cập nhật |
| --- | --- | --- |
| OQ-01 Hình thức khám khi chấp nhận | D-26: bắt buộc `in_person` hoặc `online`; thiếu hoặc sai trả 400 | API-05 bắt buộc `type` (`contracts/offers.md`); R-13 bước 1 |
| OQ-02 Nhiều đề xuất `pending` cho một mục chờ | D-25: tối đa một | Chỉ mục `one_pending_offer_per_entry`; R-05 bước 4 |
| OQ-03 Kiểm tra lại trùng giờ khi chấp nhận | D-27: có; trùng thì 409, đề xuất giữ `pending` | R-13 bước 6; API-05 |
| OQ-04 Mục chờ khi tự đặt lịch trực tiếp | D-28: không tự đóng; BR-03 (d) vẫn áp dụng | Không đổi luồng đặt hiện có; không có thành phần mới |
| OQ-06 Gỡ mục chờ có đề xuất `pending` | D-29: đề xuất `superseded`, Engine xét người kế tiếp | R-13; API-03 (`contracts/waiting-list.md`); lý do `entry_removed` của Engine |
| OQ-08 Sửa mục chờ | D-30: không sửa trong MVP, hạn chế đã biết | Không có endpoint sửa |
| OQ-09 Định nghĩa trùng giờ | D-31: khoảng nửa mở `[start_time, end_time)` cùng ngày, chạm mép không trùng | Truy vấn ứng viên (`offerRepository`) và kiểm tra lại khi chấp nhận dùng điều kiện `a.start < b.end and b.start < a.end` (R-06) |
| OQ-05 Thời hạn cấu hình vượt lead time | D-33 (rà soát bảo mật và độ tin cậy, Activity 2): `OFFER_TTL_MINUTES` số nguyên 1 đến 29, mặc định 15; ngoài khoảng thì báo lỗi và không khởi động | R-08; `offerConfig.js` kiểm tra khi khởi động; AC-4.11 |
| OQ-07 Khôi phục khi Engine lỗi sau commit | D-32 (rà soát bảo mật và độ tin cậy, Activity 2): chấp nhận rủi ro; log mức error kèm `slot_id` và lý do; thao tác gốc vẫn thành công; xử lý thủ công; outbox là cải tiến Should Have sau này | R-03; không có thành phần khôi phục trong phạm vi này |
