# Architecture Alternatives - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Bước 2: Architecture Exploration |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `ImpactAnalysis.md` (Bước 1, đã qua Human checkpoint) |
| Bước kế tiếp | `ArchitectureDecision.md` (Bước 3) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `ImpactAnalysis.md` mục 1 đến 5 | Task-specific Context, Impact Analysis Matrix, ba câu hỏi kiến trúc mở |
| 2 | `specs/001-waiting-list/research.md` R-01 | Ba phương án A, B, C do Spec-Kit (`/speckit-plan`) sinh ra; tài liệu này giữ đúng nhãn A, B, C |
| 3 | `context/boi-canh-chung/06-thanh-phan-va-luong.md`, `07-phi-chuc-nang-va-cau-hinh.md` | Kiến trúc phân lớp hiện có, luồng F-1 đến F-6, không có tác vụ nền |
| 4 | `.specify/memory/constitution.md` | Nguyên tắc I đến VIII dùng để nêu trade-off, chưa dùng để chọn |
| 5 | `doc/adr/README.md` (ADR-001 đến ADR-007) | Quyết định kiến trúc đang có hiệu lực (SQL thuần, xác thực demo, `slots.status` lưu riêng, khóa bi quan, phân lớp, frontend thuần) |

**Quy ước:** Toàn bộ mục 1 đến 4 là **AI đề xuất**; tài liệu này **không** chọn phương án cuối cùng (đề bài Bước 2). Mục 5 là **Human checkpoint**. Mọi phương án tuân theo BR-01 đến BR-16 và D-01 đến D-31 đã có; điểm nào phương án phụ thuộc thông tin chưa có được ghi "Cần xác nhận".

**Nguồn của ba phương án (ghi trung thực):** ba phương án do AI sinh ra trong lệnh `/speckit-plan` (`research.md` R-01); bản research đó đã kèm khuyến nghị chọn B và ma trận chấm điểm của AI. Ở Bước 2, Human dùng ba phương án làm không gian thiết kế, **chưa** chấp nhận khuyến nghị đó: quyết định được giữ tới Bước 3 và chỉ chốt sau khi có tiêu chí cổng, ma trận 10 tiêu chí và phản biện độc lập (D-24, `ArchitectureDecision.md`). Mục 2.1 mô tả A và C ở cùng độ sâu với B ở những điểm ảnh hưởng tới quyết định.

**Prompt đã dùng** (theo đề bài)

```text
Bạn là Software Architect đang khám phá các phương án mở rộng kiến trúc cho hệ thống MedBook.
Dựa trên Task-specific Context và Impact Analysis đã được xác nhận ở Bước 1 (ImpactAnalysis.md), hãy đề
xuất 03 phương án kiến trúc khác nhau để hiện thực hóa chức năng Dynamic Appointment Rescheduling and
Waiting List Management. Các phương án phải khác nhau về cách tổ chức hoặc phối hợp các thành phần của
hệ thống, không chỉ khác nhau về implementation detail. Với mỗi phương án, hãy xác định: ý tưởng kiến
trúc chính; các component/service hiện có được Reuse; các component/service cần Extend hoặc bổ sung
mới; cách tích hợp với hệ thống hiện tại; những thay đổi chính đối với API, interaction hoặc data;
Requirement / Acceptance Criteria / Business Rule chính mà phương án giải quyết; ưu điểm; hạn chế;
trade-off và rủi ro chính. Ưu tiên Reuse, giảm thiểu ảnh hưởng tới chức năng đang vận hành, hạn chế
thay đổi database và public API không cần thiết, duy trì backward compatibility, không tạo thêm
component/service nếu không có lý do rõ ràng. Không lựa chọn phương án cuối cùng. Không tự bổ sung
Requirement hoặc Business Rule; nếu phương án phụ thuộc thông tin chưa có, đánh dấu "Cần xác nhận".
```

---

## 1. Ba trục khác biệt giữa các phương án (AI đề xuất)

Ba câu hỏi kiến trúc mở ở `ImpactAnalysis.md` mục 5 được trả lời khác nhau ở mỗi phương án. Đây là khác biệt về cách tổ chức và phối hợp thành phần, không phải chi tiết hiện thực:

| Trục | Option A | Option B | Option C |
| --- | --- | --- | --- |
| Vị trí logic chọn ứng viên | Bên trong các service hiện có (`appointmentService`, `slotService`) | Một module Offer Engine riêng trong cùng tiến trình, là thành phần lá dưới tầng service | Một tiến trình worker riêng, tách khỏi tiến trình web |
| Quan hệ với giao dịch của thao tác kích hoạt | Cùng giao dịch (đồng bộ, nguyên tử với thao tác hủy) | Sau `commit`, ngoài giao dịch, gọi hàm trực tiếp | Sau `commit`, bất đồng bộ qua bảng outbox và message broker |
| Cơ chế hết hạn theo thời gian | "Lười": chỉ xét khi có request kế tiếp | Sweeper `setInterval` trong tiến trình, CSDL là nguồn sự thật | Tin nhắn trễ hoặc hàng đợi có TTL của broker |

Phần giống nhau ở cả ba (không phải điểm phân biệt): hai thực thể mới Mục chờ và Đề xuất, sáu endpoint mới chỉ THÊM (API-01 đến API-06 theo `contracts/README.md`), luồng đặt trực tiếp HT-API-12 giữ nguyên (D-18), quyền sở hữu kiểm ở service (D-22).

## 2. Architecture Alternatives (AI đề xuất)

| Khía cạnh | Option A | Option B | Option C |
| --- | --- | --- | --- |
| Ý tưởng chính | Xử lý đồng bộ trong service hiện có: chọn ứng viên và chèn đề xuất ngay trong giao dịch hủy lịch (`cancelAppointment`) và trong lần cập nhật slot (`updateSlot`); đề xuất quá hạn được xét "lười" khi có request kế tiếp (mở danh sách đề xuất, chấp nhận, một lần hủy khác). Không có tiến trình nền. | Offer Engine in-process, CSDL là nguồn sự thật: một module Engine trong cùng tiến trình Node; service hiện có gọi Engine SAU `commit` và NGOÀI giao dịch của mình; Engine mở giao dịch riêng, không giữ trạng thái nghiệp vụ trong bộ nhớ; một sweeper `setInterval` khởi động trong `start()` quét đề xuất quá hạn bằng câu lệnh có điều kiện rồi gọi Engine xét người kế tiếp. | Message broker và worker riêng: service ghi sự kiện "slot trở nên khả dụng" vào bảng outbox trong cùng giao dịch; bộ phát đẩy sự kiện lên broker; worker riêng tiêu thụ, chọn ứng viên, tạo đề xuất; hết hạn bằng tin nhắn trễ hoặc hàng đợi có TTL. |
| Reuse | `slotRepository.findForUpdate`, `updateStatus`; `appointmentRepository.create`, `findDetailedById`; `db/pool.getClient`; `demoAuth`, `requireRole`; `httpError`; chỉ mục `one_active_appointment_per_slot`; HT-API-12 đến HT-API-15 cho vòng đời lịch hẹn; HT-API-02, 05, 06 cho biểu mẫu | Như A, cộng: luồng F-2 giữ nguyên tới `commit`; mẫu giao dịch `begin -> khóa -> kiểm -> ghi -> commit` và câu lệnh có điều kiện của `appointmentRepository.confirmBooked`; module `timers` có sẵn của Node (không phải dependency); sự kiện `medbook:reload` ở giao diện | CSDL, hai bảng mới và repository như B; service hiện có; 16 endpoint; mẫu giao dịch hiện có |
| Extend/New | Extend: `appointmentService` và `slotService` chứa logic chọn ứng viên (chép ở hai nơi, hoặc một service gọi service kia); `migrate.js`, `seed.js`. New: `waitingListRepository`, `offerRepository`, service và route cho danh sách chờ, đề xuất; giao diện | New: `src/engine/offerEngine.js`, `offerSweeper.js`, `offerConfig.js`; hai repository, hai service, hai route; `utils/safeError.js`; giao diện. Extend nội bộ: `appointmentService` (một lời gọi sau `commit`), `slotService` (giao dịch cho nhánh mở lại và một lời gọi), `slotRepository`, `appointmentRepository` (hàm mới nhận `client`), `migrate.js`, `seed.js` (`resetData`), `server.js` | New: dịch vụ broker trong `docker-compose.yml`; thư viện client của broker (dependency runtime mới); tiến trình worker; bảng outbox và bộ phát; cấu hình kết nối; hai repository, service, route như B. Extend: `appointmentService`, `slotService` (ghi outbox trong giao dịch), `server.js`, `Dockerfile` hoặc compose cho worker |
| Integration Approach | Đồng bộ, cùng giao dịch: hủy + chọn ứng viên + chèn đề xuất cùng `commit`; hết hạn đánh giá lúc đọc (`GET /api/my-offers` có tác dụng phụ ghi) | Lời gọi hàm trong tiến trình sau `commit`, đặt trong khối bắt lỗi riêng (lỗi chỉ ghi log); sweeper theo chu kỳ; bệnh nhân polling `GET /api/my-offers` (D-07) | Bất đồng bộ qua broker, giao ít nhất một lần; worker phải idempotent; outbox bảo đảm không mất sự kiện giữa `commit` và `publish` |
| Requirement (US/AC/BR) | US-01, US-02, US-03, US-05, US-06 đầy đủ; US-04 chỉ phần từ chối (AC-4.1, AC-4.2, AC-4.8). Không đáp ứng AC-4.3, AC-4.5, AC-4.7 khi không có request (BR-09, D-09, D-12). AC-2.12 chỉ đạt nếu phần chọn ứng viên được bọc bằng `SAVEPOINT` (lỗi thì `rollback to savepoint`, thao tác hủy vẫn `commit`); nếu không, lỗi chọn ứng viên làm hủy thất bại (FR-024) | US-01 đến US-06; BR-01 đến BR-16; AC-2.12 (lỗi Engine không đổi kết quả hủy, mở lại); AC-4.3 đến AC-4.7 (hết hạn không phụ thuộc request); AC-2.11, AC-4.7 nhờ chỉ mục duy nhất từng phần | US-01 đến US-06; BR-01 đến BR-16 với điều kiện worker idempotent (BR-05); AC-2.12 đạt mạnh hơn B nhờ outbox; nhưng mâu thuẫn ràng buộc Nguyên tắc II và "chạy bằng một lệnh" |
| Trade-off | Ít thành phần nhất, nhất quán mạnh (đề xuất và hủy cùng một giao dịch) đổi lấy: không có hết hạn theo thời gian nếu không thêm cơ chế định kỳ; đổi hành vi HT-API-16 khi lỗi nếu không dùng `SAVEPOINT` (Nguyên tắc I); giao dịch hủy dài hơn, giữ khóa lâu hơn; logic trùng lặp hoặc service gọi service (Nguyên tắc III) | Thêm một module và một tác vụ nền đơn giản đổi lấy: đáp ứng hết hạn, cô lập lỗi khỏi luồng cũ, khởi động lại không mất trạng thái. Chấp nhận: độ trễ hết hạn phụ thuộc chu kỳ quét; một lần kích hoạt có thể bị bỏ lỡ nếu Engine lỗi sau `commit`; phản hồi của hủy và mở lại chậm thêm vài truy vấn | Mở rộng ngang, tách tải khỏi tiến trình web, không mất sự kiện, sẵn hạ tầng cho kênh ngoài đổi lấy: hạ tầng mới, dependency mới, độ phức tạp vận hành cao nhất, khó kiểm thử bằng `node --test`, gỡ bỏ phải gỡ cả hạ tầng |
| Risk/Assumption | Giả định có request đều đặn để kích hoạt hết hạn (không đúng với D-12). Rủi ro: lỗi chọn ứng viên rollback thao tác hủy (tránh được bằng `SAVEPOINT`); khóa slot giữ lâu hơn trong F-2. Cần xác nhận: chấp nhận "hết hạn lười" hay không (mâu thuẫn D-09 nếu giữ nguyên quyết định) | Giả định chạy một tiến trình (nhiều bản sao vẫn đúng nhờ câu lệnh có điều kiện nhưng quét trùng). Rủi ro: bỏ lỡ kích hoạt khi Engine lỗi (OQ-07, Cần xác nhận); thời hạn cấu hình vượt lead time (OQ-05, Cần xác nhận); chu kỳ quét phải bảo đảm trễ tối đa 60 giây (D-12) | Giả định được phép sửa constitution (Nguyên tắc II) và thêm hạ tầng: Cần xác nhận (Human). Rủi ro: giao trùng tin nhắn, thứ tự sự kiện, broker ngừng hoạt động. Cần xác nhận: chọn broker nào (không có nguồn quyết định) |

### 2.1 Cơ chế ở cùng độ sâu cho ba phương án (AI đề xuất)

| Khía cạnh | Option A | Option B | Option C |
| --- | --- | --- | --- |
| Ranh giới giao dịch | Chọn ứng viên và chèn đề xuất nằm trong giao dịch hủy (F-2) hoặc giao dịch cập nhật slot; có thể bọc phần chọn ứng viên bằng `SAVEPOINT` | Giao dịch của thao tác cũ `commit` trước; Engine mở giao dịch riêng | Giao dịch của thao tác cũ ghi thêm một dòng outbox rồi `commit`; worker mở giao dịch riêng khi nhận sự kiện |
| Cô lập lỗi chọn ứng viên | `SAVEPOINT`: lỗi thì `rollback to savepoint`, hủy vẫn thành công; không có `SAVEPOINT` thì hủy thất bại | Khối bắt lỗi sau `commit`, lỗi chỉ ghi log; kích hoạt bị bỏ lỡ (OQ-07) | Sự kiện nằm trong outbox, worker thử lại tới khi thành công; không bỏ lỡ kích hoạt |
| Thời gian giữ khóa trong F-2 | Dài hơn: khóa lịch hẹn và slot được giữ suốt truy vấn ứng viên, khóa dòng bệnh nhân, chèn đề xuất | Không đổi: F-2 kết thúc như hiện tại rồi mới gọi Engine | Không đổi đáng kể: chỉ thêm một lệnh chèn outbox |
| Hết hạn 15 phút | Chỉ xét khi có request; muốn đúng D-12 phải thêm một cơ chế định kỳ riêng, khi đó A mang thêm đúng thành phần nền của B | Sweeper `setInterval` trong tiến trình, câu lệnh có điều kiện | Tin nhắn trễ hoặc hàng đợi có TTL của broker |
| Đồng thời, idempotency | Khóa dòng, chỉ mục duy nhất từng phần như B | Khóa dòng theo một thứ tự toàn cục, câu lệnh có điều kiện, chỉ mục duy nhất từng phần | Như B, thêm khóa idempotency theo mã sự kiện vì broker giao ít nhất một lần |
| Khởi động lại | Đề xuất trong CSDL không mất; đề xuất quá hạn chỉ được xử lý khi có request | Đề xuất không mất; lượt quét đầu xử lý quá hạn tồn đọng | Sự kiện chưa xử lý còn trong outbox hoặc broker; worker xử lý tiếp |
| Kiểm thử bằng `node --test` | Dễ: mọi thứ đồng bộ | Dễ: Engine chờ được, gọi `sweepOnce()` trực tiếp | Khó: cần broker thật hoặc giả lập, kết quả bất đồng bộ |
| Vị trí logic (Nguyên tắc III) | Trong service hiện có, lặp ở hai nơi hoặc service gọi service | Thành phần riêng dưới tầng service, chỉ gọi repository | Tiến trình riêng, chỉ dùng repository |

## 3. Ưu điểm và hạn chế (AI đề xuất)

| Option | Ưu điểm | Hạn chế |
| --- | --- | --- |
| A | Ít thành phần; không có tác vụ nền; đề xuất nhất quán tuyệt đối với thao tác hủy; lỗi chọn ứng viên có thể cô lập bằng `SAVEPOINT` | Không xử lý hết hạn khi không ai dùng ứng dụng nếu không thêm một cơ chế định kỳ riêng; giữ khóa lịch hẹn và slot lâu hơn trong F-2; logic nghiệp vụ mới nằm trong service hiện có và bị lặp hoặc phải để service gọi service (Nguyên tắc III); khó tắt hoặc gỡ |
| B | Đáp ứng D-09, D-12; không thêm dependency; lỗi Engine không ảnh hưởng thao tác cũ; trạng thái trong CSDL nên khởi động lại không mất; tắt được bằng cách không gọi Engine, không khởi động sweeper | Trễ hết hạn phụ thuộc chu kỳ quét; bỏ lỡ một lần kích hoạt nếu Engine lỗi hoặc tiến trình dừng giữa `commit` và lời gọi; mọi bản sao đều quét |
| C | Mở rộng ngang tốt; outbox bảo đảm không mất sự kiện; tách tải; nền tảng cho SMS, email, push nếu D-07 đổi | Vi phạm Nguyên tắc II và cam kết chạy bằng một lệnh; phức tạp nhất; cần outbox, idempotency, giám sát broker; kiểm thử tích hợp khó |

## 4. Thay đổi chính đối với API, interaction và data theo phương án (AI đề xuất)

| Khía cạnh | Option A | Option B | Option C |
| --- | --- | --- | --- |
| API | 6 endpoint mới; `GET /api/my-offers` có tác dụng phụ ghi (hết hạn lười) | 6 endpoint mới, chỉ đọc là chỉ đọc | 6 endpoint mới; không có endpoint cho broker |
| Interaction | Lời gọi trong giao dịch | Lời gọi hàm sau `commit`; sweeper theo chu kỳ | Sự kiện qua broker; tin nhắn trễ |
| Data | 2 bảng mới, chỉ mục duy nhất từng phần | 2 bảng mới, chỉ mục duy nhất từng phần (`data-model.md`) | 2 bảng mới và bảng outbox |
| Hạ tầng | Không đổi | Không đổi | Thêm broker, tiến trình worker |

### 4.1 Phương án AI đã cân nhắc nhưng không đưa thành Option

| Ý tưởng | Lý do không đưa thành phương án kiến trúc |
| --- | --- |
| Giữ slot cho người được đề xuất bằng trạng thái slot mới (ví dụ "đang giữ") | Đổi Business Rule đã chốt (D-18, BR-10) và đổi giá trị `slots.status` mà 16 endpoint đang dùng (Nguyên tắc I); không thuộc quyền của bước thiết kế |
| Một `setTimeout` cho mỗi đề xuất | Biến thể hiện thực của B, giữ trạng thái trong bộ nhớ nên mất khi khởi động lại (research R-07) |
| `pg_cron` trong PostgreSQL | Cần extension, đổi hạ tầng CSDL (research R-07); về bản chất là biến thể của "tác vụ nền" |
| `EventEmitter` có sẵn của Node để phát sự kiện "slot trống" | Biến thể giao tiếp của B; che luồng điều khiển, khó bảo đảm "sau commit" và khó kiểm thử tất định (research R-02) |

---

## 5. Human checkpoint

| Câu hỏi checkpoint (đề bài) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Các phương án có thực sự khác nhau về architectural approach không? | Đạt | Ba phương án khác nhau trên ba trục ở mục 1 (vị trí logic, quan hệ với giao dịch, cơ chế hết hạn). Human bác bỏ một phương án thứ tư trong bản nháp AI ("A có thêm `setTimeout`") vì chỉ là biến thể hiện thực, chuyển xuống mục 4.1. |
| Mỗi phương án có giải quyết các Requirement quan trọng không? | Một phần, đã ghi rõ | B và C giải quyết đủ US-01 đến US-04 (Must). A không đáp ứng phần hết hạn của US-04 (AC-4.3, AC-4.5, AC-4.7); AC-2.12 của A chỉ đạt khi dùng `SAVEPOINT`; Human giữ A trong danh sách để làm mốc so sánh, không loại ở bước này (đề bài: không chọn phương án ở Bước 2). |
| AI có bỏ sót khả năng Reuse thành phần hiện tại không? | Đạt, sau khi sửa | Human yêu cầu ghi rõ Reuse mẫu câu lệnh có điều kiện của `confirmBooked`, sự kiện `medbook:reload` và HT-API-02, 05, 06 cho biểu mẫu (không cần endpoint liệt kê bệnh nhân mới, research R-11). |
| Có component/service mới nào được tạo ra nhưng chưa thực sự cần thiết không? | Có ở C | Broker, worker, outbox của C chỉ cần khi có yêu cầu mở rộng ngang, kênh ngoài hoặc SLA cứng; hiện không có yêu cầu nào như vậy (D-07, D-12). Ở B, `utils/safeError.js` được giữ vì FR-025 và HT-GAP-06. |
| Có phương án nào gây thay đổi quá lớn so với Requirement? | Có: C | C thêm hạ tầng và dependency cho một tính năng chạy ở quy mô demo (5 bệnh nhân, 12 slot mẫu). A thì ngược lại, thay đổi nhỏ nhưng đổi hành vi endpoint cũ. |
| Assumption hoặc Open Question nào có thể làm thay đổi tính khả thi của phương án? | Đã ghi nhận | (1) Constitution không cho thêm dependency (Nguyên tắc II): C chỉ khả thi nếu Human sửa constitution. (2) OQ-07: quyết định chấp nhận hay không việc bỏ lỡ kích hoạt ảnh hưởng mạnh tới B (đánh giá ở Bước 3, quyết ở Bước 5.1). (3) Số tiến trình ứng dụng: B giả định một tiến trình theo `docker-compose.yml` hiện có. (4) D-09, D-12: nếu Human nới yêu cầu hết hạn, A trở lại khả thi. Human phê duyệt chuyển ba phương án sang Bước 3. |
