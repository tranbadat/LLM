# Code Review Report - Bước 23: Code review và kiểm tra bảo mật

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Day 3 Phần B - Bước 23: Code review và kiểm tra bảo mật (sau Phase 14 của `tasks.md`) |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-15 |
| Chức năng | Dynamic Appointment Rescheduling & Waiting List Management (MedBook), tính năng `001-waiting-list` |
| Phạm vi | `git diff main...HEAD` của nhánh `feature/waitlist-offer-engine` (điểm gốc `7667113`, HEAD `baada7c`): `src/`, `server.js`, `public/`, `.env.example`; `tests/` chỉ dùng làm bằng chứng và xét chất lượng test |
| Đầu vào | Diff trên; `.specify/memory/constitution.md` v1.0.3 (nguyên tắc I đến VIII); `specs/001-waiting-list/spec.md` (AC, D-01 đến D-54), `plan.md`, `research.md`, `data-model.md`, `contracts/*.md` |
| Đầu ra | File này; bản sửa CR-01, CR-08, CR-09 theo quyết định Human ở mục 8 |
| Bước kế tiếp | Bước 24 (`/speckit-converge`) |

**Quy ước**

- Mục 1 đến 7 là kết quả review và **AI đề xuất**; cột "Phân loại" là đề xuất của AI. Mục 8 ghi **Human quyết
  định** và kết quả sửa.
- Severity theo hướng dẫn: Critical (mất dữ liệu, lỗ hổng khai thác được, sai nghiệp vụ nghiêm trọng), Major (lỗi
  hoặc rủi ro rõ ràng cần xử lý trước khi phát hành), Minor (chất lượng, gia cố, rủi ro thấp).
- FIX NOW: sửa trong nhánh này trước bước 24. TECH DEBT: ghi nhận, sửa sau, kèm lý do.
- Số dòng đo ở HEAD `baada7c`. Mã issue `CR-xx` là mã mới của tài liệu này; mã `RV-xx` của
  `activity1-development/review-report.md` (CT-01) giữ nghĩa cũ.
- Điểm chưa có căn cứ ghi **Cần xác nhận**.

## 1. Cách review

| Lượt | Người thực hiện | Trọng tâm | Cách làm |
| --- | --- | --- | --- |
| R1 | Agent AI độc lập, chỉ đọc | Bảo mật, quyền sở hữu offer, SQL injection, XSS, đối chiếu nguyên tắc I đến VIII | Đọc diff và tài liệu, không chạy code |
| R2 | Agent AI độc lập, chỉ đọc | Đồng thời, race condition, sweeper chạy chồng, lỗi logic so với spec | Đọc diff, dựng các thứ tự xen kẽ giữa giao dịch |
| R3 | Agent AI độc lập, chỉ đọc | Chất lượng code, hiệu năng khi dữ liệu lớn, chất lượng test | Đọc diff, `wc -l`, đối chiếu SQL với chỉ mục trong `migrate.js` |
| K | AI phiên chính | Kiểm chứng lại các phát hiện, gộp trùng, đo thực tế | Đọc lại từng vị trí; chạy server tạm (cổng 4393, CSDL tạm `medbook_cr23`, đã xóa sau khi chạy) để tái hiện CR-03; `EXPLAIN ANALYZE` trên 120.012 slot và 120.002 lịch hẹn tổng hợp cho CR-01 |

Ba agent nhận cùng phạm vi nhưng khác trọng tâm và không nhận kết luận của nhau. Phát hiện trùng được gộp: R3 P6 và
R2 C3 cùng nói Engine không có `lock_timeout` (gộp thành CR-04).

## 2. Tóm tắt

- **0 Critical, 1 Major, 18 Minor** (19 issue). Không tìm thấy lỗ hổng khai thác được, không có đường đặt trùng slot,
  không có bế tắc tái hiện được, bệnh nhân A không chấp nhận, từ chối hay xem được đề xuất của bệnh nhân B.
- Issue Major duy nhất là hiệu năng (CR-01): truy vấn kiểm trùng giờ quét toàn bảng `slots`; đã đo và đã thử cách sửa
  trên CSDL tạm.
- AI đề xuất FIX NOW 3 issue (CR-01, CR-08, CR-09), TECH DEBT 16 issue.
- Điều kiện nền của mọi kết luận về quyền: xác thực là header `X-Demo-User-Id` của bản demo (HT-GAP-12, đã chấp nhận
  từ trước); client nào cũng gửi được bất kỳ mã người dùng nào. Kiểm tra quyền dưới đây chỉ đúng với giả định client
  khai đúng danh tính.

## 3. Bảng issue

| Mã | Severity | Vị trí (file:dòng) | Vấn đề | Đề xuất sửa | Phân loại (AI đề xuất) và lý do | Nguồn, độ tin cậy |
| --- | --- | --- | --- | --- | --- | --- |
| CR-01 | Major | `src/db/migrate.js:35`, `src/db/migrate.js:44` (không có chỉ mục); `src/repositories/offerRepository.js:15` (dùng ở :53, :83); `src/repositories/appointmentRepository.js:94` | Kiểm trùng giờ (BR-03 d, FR-027) lọc theo `appointments.patient_id` và `slots.date` nhưng hai cột không có chỉ mục: mỗi lần Engine chạy (ít nhất 2 truy vấn) và mỗi lần chấp nhận quét tuần tự cả bảng `slots`, trong khi đang giữ khóa slot | Thêm vào `migrate.js`: `create index if not exists slots_date_idx on slots(date)` và `create index if not exists appointments_active_patient_idx on appointments(patient_id) where status in ('booked','confirmed')` | FIX NOW: hai câu DDL idempotent, không đổi hành vi hay hợp đồng; làm đúng lời `plan.md` "thiết kế có chỉ mục" | R3; K đo: 8,839 ms -> 0,118 ms; cao |
| CR-02 | Minor | `src/repositories/offerRepository.js:29`, `:36`; `src/engine/offerSweeper.js:59` | Đề xuất `pending` đã quá hạn mà lượt quét chưa đóng vẫn làm ứng viên bị loại (điều kiện chỉ xét `status = 'pending'`); slot vừa trống trong khoảng đó có thể không được đề xuất cho ai, và lượt quét chỉ gọi Engine cho slot của đề xuất vừa hết hạn nên slot kia không được xét lại; không có log | Engine coi đề xuất quá hạn là không còn giữ, hoặc lượt quét xét lại các slot bị bỏ qua vì ứng viên bận | TECH DEBT: đúng câu chữ BR-05, AC-2.14 ("xét lại ở lần kích hoạt sau"); cách sửa chạm thứ tự khóa, cần quyết định thiết kế | R2; K đọc lại code; cơ chế: cao, tần suất: thấp |
| CR-03 | Minor | `server.js:18`, `server.js:47` | JSON hỏng, quá lớn hoặc charset lạ gửi tới API mới trả thông điệp kỹ thuật tiếng Anh của body-parser, trái `contracts/README.md` mục 2 và quy định thông báo lỗi tiếng Việt của constitution | Middleware lỗi sau `express.json()` đổi `entity.parse.failed`, `entity.too.large`, `charset.unsupported` sang thông báo tiếng Việt cố định, chỉ áp cho đường dẫn API mới; thêm test, ghi vào contracts | TECH DEBT: endpoint cũ `POST /api/appointments` bị y hệt (hành vi có từ trước); sửa ở middleware chung cần quyết định theo Nguyên tắc I; không lộ dữ liệu | R1; K tái hiện: `{"error":"Unexpected end of JSON input"}` 400, `Expected double-quoted property name in JSON at position 15` 400, `unsupported charset "XYZ"` 415; cao |
| CR-04 | Minor | `src/engine/offerEngine.js:106`, `:112`; `src/engine/offerSweeper.js:59`, `:68` | Giao dịch của Engine không đặt `lock_timeout`; nếu một phiên ngoài giữ khóa slot hoặc bệnh nhân lâu (phiên `psql` bỏ dở, giao dịch treo), Engine chờ vô hạn, lượt quét đang `await` Engine không xong và mọi lượt sau bị bỏ qua (D-42), nên không đề xuất nào hết hạn được; request hủy, mở lại, từ chối, gỡ cũng treo | Đặt `lock_timeout` cục bộ trong giao dịch Engine như D-49 của lượt quét | TECH DEBT: chưa thấy đường nào trong ứng dụng giữ khóa lâu; cần chọn giá trị timeout | R2 C3, R3 P6; trung bình (cơ chế), thấp (khả năng xảy ra) |
| CR-05 | Minor | `server.js:60` (không có xử lý SIGTERM, SIGINT); `src/engine/offerSweeper.js:59`; cùng mẫu "commit rồi gọi Engine" ở bốn service | Tiến trình dừng giữa lúc commit và lúc gọi Engine thì sự kiện trống slot bị mất, không có log; lượt quét đầu tiên khi khởi động lại (D-50) không thấy gì để xử lý | Dừng êm: ngừng nhận request, chờ `stopSweeper()`, rồi `pool.end()`; giải pháp triệt để là outbox D-32 đã nêu | TECH DEBT: nằm trong rủi ro D-32 đã chấp nhận | R2; cao |
| CR-06 | Minor | `src/services/waitingListService.js:173` | Nhánh thử lại khi gỡ mục chờ khóa `FOR UPDATE` dòng đề xuất trước khi biết slot của nó đã bị khóa, lệch thứ tự khóa slot -> bệnh nhân -> đề xuất -> mục chờ (R-05, I-W6); hôm nay không gây bế tắc vì không luồng nào giữ khóa đề xuất rồi chờ khóa bệnh nhân | Đọc không khóa, so `slotId`, chỉ `FOR UPDATE` khi slot đã được khóa | TECH DEBT: gia cố, không phải lỗi hiện tại | R2; K đọc lại; cao |
| CR-07 | Minor | `src/services/offerService.js:79`, `src/services/waitingListService.js:135` (hàm `inTransaction` giống hệt); `src/services/slotService.js:38`, `src/services/appointmentService.js:13`, `:59`; `src/engine/offerEngine.js:94`, `src/engine/offerSweeper.js:24` | Khung giao dịch lặp 6 lần theo hai chuẩn: bản service để rollback lỗi che lỗi gốc (F4 đã chấp nhận ở CT-03), bản Engine và sweeper ghi log rồi `release(err)` | Một hàm `withTransaction` dùng chung trong `src/db/` (không phải service nên không phạm Nguyên tắc III) | TECH DEBT: F4 là quyết định Human đã có; refactor chạm luồng đặt và hủy hiện có (Nguyên tắc I) | R3; cao |
| CR-08 | Minor | `specs/001-waiting-list/plan.md:83` (Constitution Check III); `src/repositories/offerRepository.js:15-62`; `src/repositories/waitingListRepository.js:5` | Constitution III ghi repository "KHÔNG chứa luật nghiệp vụ", nhưng điều kiện chọn ứng viên (BR-03, BR-04, BR-05) và luật quét (BR-09, BR-10) nằm trong SQL của repository; `plan.md` dòng VI có nói "thành phần khác chỉ là điểm thực thi", dòng III chỉ ghi "repository mới chỉ chứa SQL" và PASS, không giải thích | Ghi rõ ở `plan.md` dòng III (hoặc Complexity Tracking): chủ của luật là CMP-01, repository chỉ thực thi vị từ SQL vì việc chọn dưới khóa dòng phải làm theo tập trong SQL | FIX NOW: chỉ sửa tài liệu; theo mục Governance của constitution, sai lệch không được giải thích bị xếp CRITICAL khi rà soát | R1; trung bình (diễn giải) |
| CR-09 | Minor | `src/repositories/offerRepository.js:126` (`offerSelect(where)`), xuất ở `:300`; `src/repositories/waitingListRepository.js:33` (`entrySelect(where)`), xuất ở `:139` | Hai hàm dựng câu SELECT nhận chuỗi SQL thô và được `export` dù không nơi nào ngoài file dùng; hôm nay mọi lời gọi truyền hằng nên an toàn, nhưng là chỗ dễ bị dùng sai về sau (SQL injection) | Bỏ hai tên này khỏi `module.exports` | FIX NOW: xóa hai tên khỏi export, không đổi hành vi; đã kiểm `tests/` không dùng | R1; K grep; cao |
| CR-10 | Minor | `src/repositories/offerRepository.js:57`; `src/repositories/waitingListRepository.js:5`; `src/db/migrate.js:75` | Khóa sắp xếp đầu là biểu thức CASE của mức ưu tiên, không chỉ mục nào phủ, nên `limit 1` không dừng sớm: mọi mục chờ đang hoạt động của chuyên khoa đi qua 4 truy vấn con `not exists` mỗi lần Engine chạy | Chỉ mục biểu thức theo `(specialization_id, rank, created_at, id) where status = 'active'` hoặc cột hạng lưu sẵn | TECH DEBT: trong quy mô "vài nghìn mục" của `plan.md` chi phí nhỏ | R3; trung bình (chưa `EXPLAIN`) |
| CR-11 | Minor | `src/engine/offerSweeper.js:59` | Lượt quét gọi Engine tuần tự cho từng đề xuất hết hạn (khoảng 12 vòng truy vấn mỗi slot); lượt quét đầu sau thời gian dừng có thể dài, trong lúc đó các lượt sau bị bỏ qua nên bước `superseded` cũng trễ | Gọi Engine song song có giới hạn (3 đến 4, dưới `max` 10 của pool) hoặc giới hạn số slot mỗi lượt | TECH DEBT: số đề xuất hết hạn mỗi lượt nhỏ ở quy mô hiện tại | R3; cao (cấu trúc), thấp (tác động) |
| CR-12 | Minor | `public/js/views/patient.js:399`, `:400` | Polling 30 giây và đồng hồ 1 giây chạy suốt khi bệnh nhân đăng nhập, kể cả khi tab bị ẩn; 1.000 bệnh nhân là khoảng 33 request/giây | Bỏ qua lượt poll khi `document.hidden`, nạp lại khi `visibilitychange` | TECH DEBT: tải nhỏ ở quy mô hiện tại | R3; cao |
| CR-13 | Minor | `src/repositories/offerRepository.js:160`; `src/repositories/waitingListRepository.js:68` | `GET /api/my-offers` và `GET /api/waiting-list` với `status` là `fulfilled` hoặc `removed` không giới hạn số dòng, tăng mãi theo lịch sử | Phân trang hoặc giới hạn lịch sử | TECH DEBT: hợp đồng hiện tại (API-04 "mọi đề xuất", D-14; API-02 không phân trang) quy định trả đủ, đổi cần sửa contracts | R1, R3; cao |
| CR-14 | Minor | `src/services/offerService.js:57` | Bệnh nhân phân biệt được mã đề xuất có tồn tại hay không (403 với đề xuất của người khác, 404 với mã không tồn tại); không lộ nội dung đề xuất | Trả 404 cho cả hai trường hợp | TECH DEBT, chấp nhận theo hợp đồng: thứ tự 404 rồi 403 do `contracts/offers.md` và AC-3.7 quy định; vô nghĩa khi xác thực còn là header demo | R1; cao |
| CR-15 | Minor | `src/routes/doctors.routes.js:68` (không đổi); `src/services/slotService.js:67` (có đổi) | `PUT /api/slots/:id` trải `...req.body` sau `id` nên body ghi đè được mã slot ở đường dẫn; mã đó nay kích hoạt Engine khi mở lại slot | Không cho body ghi đè `id` | TECH DEBT: route cũ, chỉ nhân viên, đã biết (HT-GAP-07, HT-GAP-11); sửa là đổi hợp đồng cũ (Nguyên tắc I) | R1; cao |
| CR-16 | Minor | `src/services/appointmentService.js:72`, `:73` | Hủy lịch ghi `slots.status` mà không khóa dòng slot trước (dòng có từ trước, trong hàm mà diff có sửa); không thấy bế tắc khi dò với chấp nhận, mở lại, Engine | Khóa slot trước khi đổi trạng thái theo thứ tự khóa chung | TECH DEBT: dòng có sẵn, không thấy lỗi cụ thể | R1; trung bình |
| CR-17 | Minor | `src/repositories/appointmentRepository.js:79` (`countActiveBySlot` không còn lời gọi trong `src/`); `src/repositories/waitingListRepository.js:92-104` (giá trị trả về của hai hàm khóa không được đọc) | Code thừa | Xóa hoặc ghi rõ lý do giữ (chú thích ở `:84` nói giữ chữ ký) | TECH DEBT: không ảnh hưởng hành vi | R3; cao |
| CR-18 | Minor | `src/engine/offerEngine.js:21`, `:22`; `src/services/offerService.js:16-18`, `:25`; `src/services/slotService.js:10-11`; `src/services/waitingListService.js:14`, `:30` | Hằng trạng thái (`"available"`, `"pending"`), mã lỗi `23505`, thông báo `Không đủ quyền` định nghĩa lặp ở nhiều file; hiện vẫn khớp contracts | Một file hằng dùng chung | TECH DEBT: nguy cơ lệch về sau, chưa có lỗi | R3; cao |
| CR-19 | Minor | `tests/` (nhiều file) | Chất lượng test: `slotAt` định nghĩa 7 lần, `entry` 6 lần với chữ ký khác nhau; `tests/offerEngine.test.js` 796 dòng (sát giới hạn 800); fixture `createSlot` (`tests/helpers/offerFixtures.js:220`) có thể tạo slot dài 0 giây nếu chạy đúng 23:59:59 giờ Việt Nam; `tests/helpers/checkedOutClientProbe.js:8` và `tests/dbPool.test.js:22` dùng thời gian chờ cố định (500 ms, 1 giây) cho khẳng định phủ định | Gom fixture về `tests/helpers/`; tách `offerEngine.test.js`; chờ theo điều kiện thay cho chờ cố định | TECH DEBT: không ảnh hưởng đúng sai; xác suất lỗi rất thấp | R3; cao (đếm), trung bình (độ chập chờn) |

## 4. Chi tiết các issue chính

### CR-01 (Major): truy vấn kiểm trùng giờ không có chỉ mục

`offerRepository.js:15-19`:

```sql
not exists (
  select 1 from appointments a join slots a_slot on a_slot.id = a.slot_id
  where a.patient_id = w.patient_id and a.status in ('booked', 'confirmed')
    and <a_slot cùng ngày và giao giờ với slot đang xét>
)
```

`migrate.js` chỉ có chỉ mục trên `appointments(slot_id)` (`one_active_appointment_per_slot`) và khóa chính của
`slots`. Kiểm chứng trên CSDL tạm: thêm 120.000 slot (400 ngày, 6 bác sĩ) và 120.000 lịch hẹn, `analyze`, rồi
`EXPLAIN ANALYZE` truy vấn `hasActiveOverlap` của bệnh nhân 1 với slot 3:

| Trạng thái | Kế hoạch | Thời gian |
| --- | --- | --- |
| Trước khi thêm chỉ mục | `Seq Scan on slots a_slot` (đọc 120.012 dòng) | 8,839 ms |
| Sau khi thêm `slots_date_idx` và `appointments_active_patient_idx` | `Index Scan using slots_date_idx` | 0,118 ms |

Chi phí tăng tuyến tính theo số slot từng có (lịch hủy không bị xóa). Truy vấn chạy khi đang giữ khóa dòng slot, và
request hủy lịch chờ Engine xong mới trả lời (R-03), nên thời gian khóa và thời gian phản hồi cùng tăng. Hai chỉ mục
dùng `create index if not exists`, không đổi kết quả truy vấn nào.

### CR-02 (Minor): đề xuất quá hạn chưa quét làm slot khác bị bỏ trống

Thứ tự xen kẽ (TTL 15 phút, chu kỳ quét 30 giây):

1. 09:00 Huy nhận đề xuất O cho slot T.
2. 09:15:00 O quá hạn.
3. 09:15:10 Linh hủy lịch ở slot S cùng chuyên khoa. Engine(S) bỏ qua Huy vì mục chờ của Huy còn đề xuất `pending`
   (`ENTRY_HAS_NO_PENDING`); nếu Huy là ứng viên duy nhất, S không có đề xuất.
4. 09:15:30 lượt quét chuyển O sang `expired` và chỉ gọi Engine(T); Huy bị loại khỏi T vì vừa hết hạn ở T.
5. S còn trống, Huy vẫn đủ điều kiện, nhưng không kích hoạt nào xét lại S; không có log.

FR-018 đã coi đề xuất quá hạn là hết hiệu lực khi bệnh nhân phản hồi, nhưng Engine vẫn coi mục chờ đang bận. Hành vi
khớp câu chữ BR-05 và AC-2.14, nên AI đề xuất TECH DEBT; đây là issue nghiệp vụ đáng cân nhắc nhất.

### CR-03 (Minor): thông báo lỗi kỹ thuật tiếng Anh khi body JSON hỏng

`express.json()` gắn ở mức ứng dụng (`server.js:18`); khi phân tích lỗi, Express bỏ qua mọi router (kể cả bộ xử lý
lỗi an toàn của `offers.routes.js` và `waitingList.routes.js`) và đi thẳng tới bộ xử lý chung (`server.js:47`) trả
`error.message`. Không lộ SQL, stack hay tên bảng. Endpoint cũ cũng vậy, nên sửa ở đây là quyết định theo Nguyên tắc
I (chỉ áp cho đường dẫn mới hay cho cả ứng dụng).

### CR-04 (Minor): Engine chờ khóa không giới hạn

Lượt quét có `lock_timeout` 2 giây (D-49) cho hai giao dịch ngắn của nó, nhưng Engine mà lượt quét gọi thì không.
Vì `runGuardedSweep` (`offerSweeper.js:68`) bỏ qua lượt mới khi lượt cũ chưa xong, một lần Engine bị chặn làm dừng
toàn bộ việc hết hạn đề xuất. Chưa tìm thấy đường nào trong ứng dụng giữ khóa lâu; nguồn chặn phải đến từ bên ngoài.

## 5. Đối chiếu nguyên tắc I đến VIII (constitution v1.0.3)

| Nguyên tắc | Kết quả | Căn cứ |
| --- | --- | --- |
| I. Không phá hợp đồng đang chạy | Đạt | `tests/api.test.js` không đổi so với `7667113`; phản hồi của hủy lịch và `PUT /api/slots/:id` giữ dạng và thứ tự lỗi (R1 so với `git show main:src/services/slotService.js`); T140 K-2. CR-03, CR-15 là hành vi cũ, không do diff gây ra |
| II. Không thêm dependency runtime | Đạt | `package.json` chỉ `express`, `pg` (T139) |
| III. Phân lớp | Đạt, cần ghi rõ diễn giải (CR-08) | Route không có SQL; service không đụng request, response và không gọi service khác; Engine, sweeper chỉ `require` repository, `db/pool`, cấu hình (T139) |
| IV. SQL thuần, tham số hóa | Đạt | Mọi nội suy là hằng hoặc do code sinh; giá trị đi qua `$n` (T139, R1). CR-09 là gia cố |
| V. Đổi trạng thái đồng thời an toàn | Đạt | Chấp nhận khóa slot trước khi đổi; chuyển trạng thái đề xuất, mục chờ đều có điều kiện và kiểm `rowCount`; chỉ mục duy nhất từng phần chặn trùng (R1, R2). CR-06, CR-16 là gia cố thứ tự khóa |
| VI. Mọi quy tắc có mã, nguồn, chủ | Đạt (kiểm theo mẫu) | Chú thích code dẫn BR, D, AC; R1 chỉ kiểm theo mẫu, không rà toàn bộ |
| VII. Tài liệu trước code | Đạt (kiểm theo mẫu) | Mọi thay đổi có task trong `tasks.md`; quyết định ghi D-xx trước khi hiện thực (checkpoint T042, T082, T119, T131) |
| VIII. Kiểm thử chứng minh hành vi | Đạt | 276 test, 53/53 AC có trong tên test, coverage đạt D-54 (bước 22); test quyền, mã sai, đồng thời có đủ |

## 6. Các điểm hướng dẫn yêu cầu kiểm và kết quả

| Câu hỏi | Kết quả | Căn cứ |
| --- | --- | --- |
| SQL injection | Không có | Mọi `${...}` trong `src/` là hằng của module, chỉ số tham số `$${params.length}` do code sinh, hoặc alias bảng qua `assertAlias`; múi giờ, TTL, `lock_timeout` truyền bằng tham số (R1, T139) |
| Bệnh nhân A chấp nhận được đề xuất của B không | Không | `offerService.js:57` so `offer.patientId` với người đăng nhập trước mọi kiểm tra trạng thái; `patientId` luôn lấy từ `req.user`, không từ body hay đường dẫn; `GET /api/my-offers` lọc `o.patient_id = $1`; test `tests/offerAccept.test.js`, `tests/offerDecline.test.js`, `tests/myOffers.test.js` (AC-3.7, AC-2.13). Giới hạn: xác thực header demo (HT-GAP-12) |
| Bệnh nhân gọi được API của nhân viên không | Không | `requireRole("staff")` ở route và `assertStaff` ở service cho API-01 đến API-03 |
| Nhiều bệnh nhân nhận cùng slot | Không đặt trùng được | Mọi đường đặt khóa slot trước; chỉ mục `one_active_appointment_per_slot`; hai lần chấp nhận cùng lúc: một 200, một 409 (AC-3.5); test T135 50 vòng trộn thao tác giữ mọi bất biến |
| Sweeper chạy chồng | An toàn | Cờ `currentSweep` đặt đồng bộ; hai bước khóa slot trước bằng `for update skip locked` (D-51); nhiều tiến trình vẫn an toàn nhờ cập nhật có điều kiện và chỉ mục duy nhất. Rủi ro còn lại về tính sống: CR-04, CR-11 |
| XSS ở giao diện | Không thấy | Mọi chuỗi từ server qua `escapeHtml` (`public/js/api.js`); `toast` dùng `textContent`; lớp CSS của `chip` chỉ lấy từ bảng hằng |
| Hiệu năng khi lớn | CR-01 (Major), CR-10 đến CR-13 | Mục 3, mục 4 |

## 7. Những gì không chắc hoặc không kiểm tra được

- Không có `EXPLAIN` cho truy vấn chọn ứng viên đầy đủ (CR-10) và truy vấn quét `s.status <> 'available' and exists
  (...)` (`offerRepository.js:240`): `slots.status` không có chỉ mục; nếu bộ lập kế hoạch đi từ bảng `slots` thì
  mỗi lượt quét đọc cả bảng hai lần. **Cần xác nhận** bằng `EXPLAIN` trên dữ liệu lớn.
- Khả năng xảy ra của CR-02, CR-04, CR-05 chưa đo; chỉ dựng được thứ tự xen kẽ bằng lý luận.
- Agent review chỉ đọc code; số liệu chạy thật trong tài liệu này chỉ gồm CR-01 và CR-03 (phiên chính).
- Chưa rà toàn bộ `spec.md`, `tasks.md` so với code để tìm lệch (việc của bước 24, `/speckit-converge`).
- Chưa review `public/styles.css` và phần cũ không đổi của `public/js/views/staff.js`.
- Chưa có chứng minh đầy đủ không bế tắc cho mọi tổ hợp Engine, lượt quét, gỡ, chấp nhận, hủy, mở lại; R2 dò các cặp
  chính và không thấy chu trình khóa; T135 và các test có rào chắn chạy thật các cặp chính.
- Không có công cụ quét bảo mật tự động (SAST, `npm audit` với mạng); không thêm dependency nên không có gói mới.
- Mọi kết luận về quyền dựa trên xác thực header demo (HT-GAP-12); với xác thực thật cần review lại `demoAuth`.

## 8. Human quyết định

Đề xuất của AI: sửa ngay CR-01 (thêm hai chỉ mục, kèm test kiểm chỉ mục tồn tại), CR-08 (ghi diễn giải Nguyên tắc
III vào `plan.md`), CR-09 (bỏ hai export); 16 issue còn lại ghi TECH DEBT với lý do ở cột Phân loại.

**Human quyết định ngày 2026-12-15: duyệt đề xuất của AI** (sửa ngay CR-01, CR-08, CR-09; 16 issue còn lại là TECH
DEBT với lý do ở cột Phân loại của mục 3).

| Mã | Quyết định | Kết quả sửa |
| --- | --- | --- |
| CR-01 | FIX NOW | `src/db/migrate.js` thêm `slots_date_idx` và `appointments_active_patient_idx` (`create index if not exists`). Test mới `tests/offers.schema.test.js` "CR-01 BR-03 d FR-027 migrate() creates the indexes used by the overlap checks": đỏ trước khi sửa (không có chỉ mục), xanh sau khi sửa; đột biến bỏ từng chỉ mục (chạy trên CSDL mới, bản gốc khôi phục, sha khớp) đều làm test đỏ |
| CR-08 | FIX NOW | `specs/001-waiting-list/plan.md` dòng III của Constitution Check ghi diễn giải: vị từ SQL của BR-03, BR-04, BR-05 b, BR-09, BR-10 nằm ở repository vì phải chọn theo tập dưới khóa dòng; chủ của luật là CMP-01, CMP-02, CMP-07, repository chỉ là điểm thực thi |
| CR-09 | FIX NOW | Bỏ `offerSelect` khỏi `module.exports` của `src/repositories/offerRepository.js` và `entrySelect` khỏi `src/repositories/waitingListRepository.js`. Test mới `tests/slotOverlap.unit.test.js` "CR-09 Principle IV repositories do not export SELECT builders that take raw SQL where clauses": đỏ trước khi sửa, xanh sau khi sửa |
| CR-02, CR-04 đến CR-07, CR-10 đến CR-15, CR-17 đến CR-19 | TECH DEBT | Không sửa trong nhánh này; lý do ở cột Phân loại của mục 3 |
| CR-03 | TECH DEBT ở bước 23; **sửa ở bước 24** | `/speckit-converge` xếp là gap `contradicts` trái câu MUST "Thông báo lỗi" của constitution, chưa được giải thích; Human quyết định ngày 2026-12-15 thêm task T143 và sửa: `src/middleware/bodyParseErrors.js`, chỉ cho API mới; endpoint cũ giữ hành vi (Nguyên tắc I); test `tests/bodyParseErrors.test.js` |
| CR-16 | TECH DEBT ở bước 23; **sửa ở bước 24** | `/speckit-converge` xếp là gap `contradicts` trái Nguyên tắc V; Human quyết định ngày 2026-12-15 thêm task T144 và sửa: `cancelAppointment` khóa slot bằng `findForUpdate` trước khi đổi trạng thái; test T144 trong `tests/offerTriggers.test.js` |

Kiểm chứng sau khi sửa: `npm test` hai lần trên CSDL kiểm thử riêng mới: 278 test, 278 đạt, 0 lỗi, 0 bỏ qua (thêm 2
test so với 276 trước bước 23); `npx eslint .` sạch; CSDL tạm đã xóa. Sau T143, T144 (bước 24): 283 test, 283 đạt
hai lần.
