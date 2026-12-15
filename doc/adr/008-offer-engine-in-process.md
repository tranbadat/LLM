# ADR-008: Offer Engine in-process, CSDL là nguồn sự thật, sweeper `setInterval`

- **Trạng thái:** Chấp nhận (Human D-24, 2026-11-25)
- **Ngày:** 2026-12-09 (ghi thành ADR trước khi hiện thực CT-02)

## Bối cảnh

Tính năng danh sách chờ (`specs/001-waiting-list/`) cần tự động đề xuất một slot vừa trống cho bệnh nhân phù hợp
nhất, chờ phản hồi có hạn và chuyển cho người kế tiếp khi bị từ chối hoặc hết hạn.

- Có hai điểm kích hoạt nằm trong luồng đang chạy: hủy lịch hẹn và nhân viên mở lại slot (BR-01).
- Hết hạn 15 phút không gắn với request nào nên cần một cơ chế định kỳ (D-09, D-12).
- Ràng buộc bất biến: không đổi hợp đồng 16 endpoint (Nguyên tắc I), không thêm dependency runtime và chạy bằng một
  lệnh (Nguyên tắc II), kiến trúc phân lớp (Nguyên tắc III, ADR-006).

## Các phương án đã cân nhắc

Đánh giá đầy đủ ở `bai-nop/day2/design-context/ArchitectureDecision.md` mục 2 đến 7 và `specs/001-waiting-list/research.md` R-01.

| Phương án | Ưu | Nhược |
| --- | --- | --- |
| **A. Xử lý đồng bộ trong service hiện có** | Ít thành phần nhất | Không xử lý được hết hạn nếu không thêm cơ chế định kỳ; giữ khóa lâu hơn trong luồng hủy; luật mới lặp ở hai service hoặc service gọi service |
| **B. Offer Engine in-process, CSDL là nguồn sự thật, sweeper `setInterval`** (chọn) | Đáp ứng đủ Must; cô lập lỗi; không hạ tầng mới; dễ tắt | Hết hạn trễ tối đa một chu kỳ quét; bỏ lỡ một lần kích hoạt khi Engine lỗi |
| **C. Broker và worker riêng** | Tin cậy, mở rộng tốt | Thêm dependency và hạ tầng, trái Nguyên tắc II và "chạy bằng một lệnh" |

## Quyết định

**Chọn B.** Điểm tổng hợp 4.25 so với A 2.70, C 2.10 (`ArchitectureDecision.md` mục 6, 8). Sáu ràng buộc đi kèm:

1. Gọi Offer Engine SAU `commit` và NGOÀI giao dịch của service gọi nó; lỗi Engine không đổi kết quả thao tác cũ.
2. Không giữ trạng thái nghiệp vụ trong bộ nhớ; CSDL là nguồn sự thật, khởi động lại không mất đề xuất.
3. Engine chỉ gọi xuống repository, không `require` service hay route.
4. Đề xuất (`appointment_offers`) là thực thể độc lập, không phải trạng thái của `appointments`.
5. Bệnh nhân xem đề xuất trong ứng dụng qua `GET /api/my-offers` (D-07).
6. Chỉ THÊM endpoint mới, không sửa endpoint cũ.

### Tầng con `src/engine/`

```
src/engine/
  offerConfig.js    Cấu hình: thời hạn phản hồi, chu kỳ quét, lead time, múi giờ
  offerEngine.js    Chọn ứng viên, tạo đề xuất (handleSlotFreed)
  offerSweeper.js   Lượt quét định kỳ: superseded, expired, gọi Engine
```

`src/engine/` là tầng con dưới tầng service. Service được gọi Engine một chiều, sau `commit`. Engine chỉ gọi
repository, `db/pool`, `errors` và cấu hình của chính nó, không bao giờ gọi service hay route. Sweeper thuộc cùng
tầng con, được gọi Engine, repository, `db/pool` (`getClient` cho các giao dịch ngắn có `lock_timeout`, research
R-07) và cấu hình của tầng con (`offerConfig.js`, chu kỳ quét), không bao giờ gọi service hay route. Vì Engine không
phải service, service gọi Engine không phạm quy tắc "service không gọi service" của Nguyên tắc III (constitution
v1.0.2 ghi rõ điểm này; v1.0.3 ngày 2026-12-10 ghi rõ phụ thuộc được phép của sweeper, finding F4 ở checkpoint sau
Phase 11 của `specs/001-waiting-list/tasks.md`).

## Hệ quả

**Được:**

- Đáp ứng đủ Must US-01 đến US-04, kể cả hết hạn theo thời gian.
- Giữ nguyên 16 endpoint và 14 test cũ; lỗi Engine bị bắt sau `commit` (FR-024, D-32).
- Không thêm dependency, không thêm container (`docker-compose.yml` giữ `db`, `app`).
- Có đường nâng cấp sang B' (transactional outbox) hoặc C mà không phải viết lại dữ liệu.

**Mất (Human chấp nhận):**

- Hết hạn trễ tối đa một chu kỳ quét, không SLA cứng (D-12, D-41).
- Fairness: slot vẫn `available` khi có đề xuất `pending`; người đặt trực tiếp có thể thắng người đang chờ, kể cả mức
  `urgent` (D-18).
- Một lần kích hoạt có thể bị bỏ lỡ nếu Engine lỗi sau `commit`; nhân viên xử lý thủ công (D-32).
- Thao tác hủy và mở lại chậm thêm vài truy vấn vì service chờ Engine chạy xong (research R-03).
- Nếu chạy nhiều bản sao thì mọi bản sao đều quét; vẫn đúng nhờ câu lệnh có điều kiện nhưng tốn việc.

## Khi nào xem lại

Xem lại khi xảy ra ít nhất một điều kiện (`ArchitectureDecision.md` mục 10):

1. Ứng dụng phải chạy nhiều bản sao và việc cùng quét gây tải đáng kể, hoặc cần một điểm điều phối duy nhất.
2. Cần SMS, email, push với gửi lại và bảo đảm giao (đổi D-07).
3. Cần SLA cứng vài giây cho việc chuyển người kế tiếp (đổi D-12).
4. Một lượt quét thường xuyên kéo dài quá 30 giây, hoặc đề xuất quá hạn tồn đọng vượt ngưỡng 60 giây.
5. Có hệ thống khác cần tiêu thụ sự kiện slot hoặc đề xuất.
6. Constitution cho phép dependency runtime và hạ tầng mới (đổi Nguyên tắc II).

Tỉ lệ đề xuất `superseded` cao (Fairness) hoặc tỉ lệ lỗi Engine thực tế cao là tín hiệu chuyển sang B' trước khi
xét C.
