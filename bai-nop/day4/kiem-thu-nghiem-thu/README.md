# Kiểm thử nghiệm thu và kịch bản demo: Waiting List

Thư mục này chứa kết quả kiểm thử lại tính năng danh sách chờ và đề xuất slot trống (ngày 2026-12-16), cùng thứ tự
thao tác để demo trước lớp.

| File | Nội dung |
| --- | --- |
| [kich-ban-test.md](./kich-ban-test.md) | 72 case kiểm thử (68 case API, 4 case giao diện): bước, kết quả mong đợi, nguồn trong spec, kết quả thực tế, cách chạy lại |
| [waitlist-acceptance.js](./waitlist-acceptance.js) | Script chạy tự động 68 case API trên CSDL test |
| README.md | Thứ tự thao tác demo (file này) |

**Kết quả tóm tắt:** `npm test` 283/283, kiểm thử hộp đen 68/68, luồng giao diện đạt, ESLint sạch. Phát hiện một lỗi
câu chữ trên thẻ đề xuất ("được giữ cho bạn", trái quy tắc đề xuất không giữ slot, D-18), đã sửa ở `public/index.html`
và `specs/001-waiting-list/tasks.md`.

---

## Thứ tự thao tác demo

Demo theo luồng nghiệm thu ở slide 19, trên ứng dụng chạy bằng Docker tại http://localhost:4300.
Mật khẩu chung cho mọi tài khoản: `demo123`.

| Vai | Tài khoản |
| --- | --- |
| Nhân viên điều phối Mai | `mai.staff@medbook.local` |
| Bệnh nhân An | `an@medbook.local` |
| Bệnh nhân Huy | `huy@medbook.local` |
| Bệnh nhân Linh | `linh@medbook.local` |
| Bệnh nhân Nam | `nam@medbook.local` |

### Chuẩn bị (trước giờ demo)

1. Bật ứng dụng (nếu chưa chạy):

   ```powershell
   docker compose up -d
   ```

2. Reset dữ liệu về ban đầu, để các lần thử trước không ảnh hưởng tới demo:

   ```powershell
   docker compose exec app node src/db/seed.js --reset
   ```

3. Mở 2 cửa sổ trình duyệt: một cửa sổ thường cho **nhân viên Mai**, một cửa sổ ẩn danh cho **bệnh nhân**. Hai vai
   đứng song song, không phải đăng xuất rồi đăng nhập lại liên tục.

4. Dữ liệu mẫu chưa có lịch nào ở khung 09:00 để hủy, nên cần tạo trước một lịch:
   - Ở cửa sổ ẩn danh, đăng nhập **Linh**.
   - Vào **Tìm bác sĩ**, chọn **BS. Phạm Mạnh Hùng** (Tim mạch), bấm **Xem giờ**.
   - Ở ô ngày, chọn **ngày mai** (dữ liệu mẫu tính theo ngày reset), rồi bấm **Giữ chỗ** khung **09:00**.
   - Linh giữ nguyên trạng thái đăng nhập, chờ tới bước 2.

### Bước 1: Mai thêm bệnh nhân vào danh sách chờ (cửa sổ thường)

1. Đăng nhập **Mai**, mở **Danh sách chờ**.
2. Thêm **Nguyễn Minh An**: chuyên khoa Tim mạch, không chỉ định bác sĩ, mức **Khẩn cấp**.
3. Thêm **Lê Quang Huy**: chuyên khoa Tim mạch, mức **Bình thường**.
4. *Tùy chọn:* thêm An vào Tim mạch lần nữa để thấy thông báo "Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa
   này" (AC-1.4).
5. Ý cần nói: thêm vào danh sách chờ chưa tạo đề xuất nào. Hệ thống chỉ đề xuất khi có slot trống (BR-01).

### Bước 2: Linh hủy lịch, hệ thống tự chọn bệnh nhân (cửa sổ ẩn danh)

1. Linh mở **Lịch của tôi**, bấm **Hủy** lịch 09:00 ngày mai.
2. Sang cửa sổ Mai, bấm **Tải lại** ở Danh sách chờ: mục của An hiện đề xuất đang chờ phản hồi. Mai không phải gọi
   điện cho ai.
3. Ý cần nói: hệ thống chọn An vì đúng chuyên khoa và mức ưu tiên cao hơn Huy (BR-03, BR-04).

### Bước 3: An nhận và chấp nhận đề xuất (cửa sổ ẩn danh)

1. Đăng xuất Linh, đăng nhập **An**.
2. Khu **Đề xuất** hiện thẻ 09:00 · BS. Phạm Mạnh Hùng, có đồng hồ đếm ngược 15 phút.
3. Ý cần nói: đề xuất **không giữ chỗ**, ai chấp nhận hoặc đặt trước thì được (D-18).
4. Chọn **Khám trực tiếp**, bấm **Chấp nhận**.
5. Mở **Lịch của tôi**: lịch 09:00 ngày mai ở trạng thái **Chờ xác nhận**.

### Bước 4: Nhân viên xác nhận như lịch thường (cửa sổ thường)

1. Mai mở **Lịch hẹn**, thấy lịch của An, bấm **Xác nhận**.
2. Ở **Danh sách chờ**, đổi bộ lọc sang **Đã có lịch**: mục chờ của An nằm ở đây. Lọc **Đang chờ** thì chỉ còn Huy.
3. Ý cần nói: lịch tạo từ đề xuất đi qua luồng xác nhận cũ, 16 API hiện có giữ nguyên.

### Demo thêm, nếu còn thời gian

Mỗi tình huống dưới đây bắt đầu lại từ phần Chuẩn bị và Bước 1 đến Bước 2.

- **Từ chối thì chuyển người kế tiếp:** ở bước 3, An bấm **Từ chối**. Đăng nhập **Huy**: Huy đã nhận đề xuất cùng
  khung giờ (bấm Tải lại, hoặc chờ tối đa 30 giây). An vẫn ở danh sách chờ nhưng không được đề xuất lại slot đó (D-08, D-09).
- **Đặt trực tiếp thắng đề xuất:** khi An đang có đề xuất mà chưa bấm gì, đăng nhập **Nam** và đặt trực tiếp khung
  09:00 đó. Quay lại An bấm Chấp nhận: hệ thống báo "Khung giờ không còn khả dụng" (D-34).
- **Hết hạn:** hạn phản hồi trên app demo là 15 phút, quá lâu để chờ khi trình bày. Muốn demo trực tiếp thì chạy
  instance cổng 4310 với hạn 1 phút (xem mục "Cách chạy lại" trong [kich-ban-test.md](./kich-ban-test.md)). Hoặc chỉ
  nêu kết quả đo được: đề xuất chuyển cho người kế tiếp 1,1 giây sau khi hết hạn (yêu cầu ≤ 60 giây, AC-4.3).

### Lưu ý khi demo

- Thẻ đề xuất tự cập nhật mỗi 30 giây. Muốn thấy ngay thì bấm **Tải lại**.
- Đừng dùng lịch hôm nay để hủy: slot chỉ được đề xuất khi còn hơn 30 phút nữa mới tới giờ, nên lịch trong ngày dễ
  không sinh đề xuất. Luôn dùng khung 09:00 ngày mai.
- Muốn demo lại từ đầu thì chạy lại lệnh reset ở phần Chuẩn bị.
