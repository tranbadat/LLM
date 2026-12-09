# Contract: Danh sách chờ (nhân viên)

**Feature**: `001-waiting-list` | **Quy ước chung**: [README.md](./README.md) | **Dữ liệu**: [../data-model.md](../data-model.md)

**Người thực hiện**: Trần Bá Đạt - MSSV 20252129M - Cá nhân - IT5433, Day 2 (WB-2)

Cả ba endpoint chỉ dành cho `staff` (BR-02, BR-14; Human D-19, D-22). Bệnh nhân gọi bất kỳ endpoint nào
dưới đây nhận 403 `Không đủ quyền` (AC-1.7).

## Đối tượng Mục chờ

```json
{
  "id": 7,
  "patientId": 1,
  "patientName": "Nguyễn Minh An",
  "patientPhone": "0901 000 001",
  "specializationId": 1,
  "specialization": "Tim mạch",
  "doctorId": 4,
  "doctorName": "BS. Hoàng Anh Tuấn",
  "priority": "urgent",
  "status": "active",
  "createdAt": "2026-11-25T02:15:00.000Z",
  "pendingOffer": {
    "id": 31,
    "slotId": 8,
    "doctorName": "BS. Hoàng Anh Tuấn",
    "date": "2026-11-26",
    "startTime": "15:30",
    "endTime": "16:00",
    "expiresAt": "2026-11-25T02:45:00.000Z",
    "remainingSeconds": 540
  }
}
```

- `doctorId`, `doctorName` là `null` khi không chỉ định bác sĩ.
- `pendingOffer` là `null` khi mục chờ không có đề xuất `pending`. Lịch sử đề xuất đã từ chối hoặc hết hạn
  không được trả về (D-13). Mỗi mục chờ có tối đa một đề xuất `pending` (BR-05, D-25).
- Trả tên và số điện thoại bệnh nhân (`patientName`, `patientPhone`), nhất quán với danh sách lịch hẹn hiện có
  của nhân viên và cần cho xử lý thủ công khi Engine lỗi (Human D-36, D-32); không trả dữ liệu khác của bệnh
  nhân. Chỉ staff gọi được (D-22).

## API-01 `POST /api/waiting-list` - Thêm bệnh nhân vào danh sách chờ

**Body**

| Trường | Kiểu | Bắt buộc | Ràng buộc |
| --- | --- | :---: | --- |
| `patientId` | số nguyên | có | Bệnh nhân tồn tại |
| `specializationId` | số nguyên | có | Chuyên khoa tồn tại |
| `doctorId` | số nguyên hoặc `null` | không | Nếu có: bác sĩ tồn tại và thuộc `specializationId` |
| `priority` | chuỗi | có | Một trong `urgent`, `high`, `normal`; không đổi âm thầm |

**Thành công** `201 { "data": <Mục chờ> }` với `status = "active"`, `pendingOffer = null`, `createdAt` là
thời điểm máy chủ ghi nhận (BR-04). Thêm mục chờ KHÔNG kích hoạt Offer Engine (BR-01, BR-13).

**Lỗi**

| HTTP | Thông báo | Khi nào |
| :---: | --- | --- |
| 400 | `Thiếu patientId` / `Thiếu specializationId` / `Thiếu priority` | Thiếu trường bắt buộc |
| 400 | `Mức ưu tiên không hợp lệ` | `priority` ngoài ba giá trị |
| 400 | `Bác sĩ không thuộc chuyên khoa đã chọn` | `doctorId` thuộc chuyên khoa khác |
| 403 | `Không đủ quyền` | Người gọi không phải staff |
| 404 | `Không tìm thấy bệnh nhân` / `Không tìm thấy chuyên khoa` / `Không tìm thấy bác sĩ` | Tham chiếu không tồn tại |
| 409 | `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` | Vi phạm BR-02 (D-20), kể cả khi hai yêu cầu đồng thời: đúng một yêu cầu thành công |

**Tiêu chí**: AC-1.1 đến AC-1.7.

## API-02 `GET /api/waiting-list` - Xem danh sách chờ

**Query** (đều tùy chọn)

| Tham số | Giá trị | Mặc định |
| --- | --- | --- |
| `status` | `active`, `fulfilled`, `removed` | `active` |
| `specializationId` | số nguyên | tất cả chuyên khoa |

**Thành công** `200 { "data": [<Mục chờ>, ...] }`, sắp theo tên chuyên khoa (bảng chữ cái tiếng Việt, ví dụ
`Da liễu`, `Dinh dưỡng`, `Đa khoa`; Human D3-22), rồi thứ tự chọn BR-04 (hạng
ưu tiên, `createdAt`, `id`), để nhân viên thấy ai sẽ được xét trước. Danh sách rỗng trả `[]`.

**Lỗi**: 400 `Trạng thái mục chờ không hợp lệ`; 403 `Không đủ quyền`.

**Tiêu chí**: AC-1.1, AC-5.1, AC-5.2, AC-5.3.

## API-03 `POST /api/waiting-list/:id/remove` - Gỡ mục chờ (Could Have)

**Body**: không có.

**Thành công** `200 { "data": <Mục chờ> }` với `status = "removed"`. Cập nhật có điều kiện chỉ khi mục
đang `active` (Nguyên tắc V).

**Lỗi**

| HTTP | Thông báo | Khi nào |
| :---: | --- | --- |
| 403 | `Không đủ quyền` | Người gọi không phải staff |
| 404 | `Không tìm thấy mục chờ` | Mã không tồn tại hoặc không hợp lệ |
| 409 | `Chỉ gỡ được mục chờ đang hoạt động` | Mục đã `fulfilled` hoặc `removed` |

**Mục chờ đang có đề xuất `pending`** (Human D-29): trong cùng giao dịch gỡ, theo thứ tự khóa toàn cục (khóa slot
của đề xuất, khóa dòng bệnh nhân, đọc lại đề xuất `for update`, đổi đề xuất rồi mới đổi mục chờ), đề xuất đó chuyển
`superseded` với `supersededReason = entry_removed`; sau commit, service gọi Offer Engine xét người kế tiếp cho slot (lý do `entry_removed`); lỗi của
Engine không đổi kết quả gỡ và được ghi log mức error kèm mã slot, lý do kích hoạt (D-32). Phản hồi trả mục chờ với `pendingOffer = null`. Bệnh nhân thấy đề xuất ở trạng
thái `superseded` với thông báo "Đề xuất không còn hiệu lực" (Human D-35), không còn thao tác phản hồi; chấp nhận
đề xuất đó sau khi gỡ nhận 409 `Đề xuất không còn hiệu lực`.

**Không có endpoint sửa mục chờ** (Human D-30): `priority` và `doctorId` chỉ được đặt khi thêm (API-01);
muốn đổi thì gỡ rồi thêm lại.

**Tiêu chí**: AC-6.1, AC-6.2, AC-6.3.
