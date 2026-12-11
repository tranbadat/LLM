# Contract: Đề xuất lịch hẹn (bệnh nhân)

**Feature**: `001-waiting-list` | **Quy ước chung**: [README.md](./README.md) | **Dữ liệu**: [../data-model.md](../data-model.md)

**Người thực hiện**: Trần Bá Đạt - MSSV 20252129M - Cá nhân - IT5433, Day 2 (WB-2)

Cả ba endpoint chỉ dành cho `patient` (`requireRole('patient')`); nhân viên gọi nhận 403 `Không đủ quyền`
(AC-2.13, AC-3.9). Quyền sở hữu đề xuất được kiểm ở tầng service bằng `offer.patient_id` so với
`patientId` của người đang gọi; route lấy `patientId` từ `req.user` và truyền vào service, service không đọc
`req` (BR-14, D-22).

## Đối tượng Đề xuất

```json
{
  "id": 31,
  "status": "pending",
  "supersededReason": null,
  "slotId": 3,
  "doctorId": 1,
  "doctorName": "BS. Phạm Mạnh Hùng",
  "specialization": "Tim mạch",
  "room": "A-201",
  "date": "2026-11-26",
  "startTime": "09:00",
  "endTime": "09:30",
  "createdAt": "2026-11-25T02:30:00.000Z",
  "expiresAt": "2026-11-25T02:45:00.000Z",
  "remainingSeconds": 812,
  "appointmentId": null
}
```

- `status` thuộc `pending`, `accepted`, `declined`, `expired`, `superseded`.
- `remainingSeconds` lớn hơn 0 chỉ khi `status = "pending"` và chưa quá hạn; còn lại là 0.
- `appointmentId` có giá trị khi và chỉ khi `status = "accepted"`.
- `supersededReason` có giá trị khi và chỉ khi `status = "superseded"`: `slot_taken` (slot đã có chủ, D-18,
  D-34) hoặc `entry_removed` (nhân viên gỡ mục chờ, D-29); `null` với trạng thái khác (D-35).
- Đề xuất `superseded` vẫn được trả về trong danh sách (không bị ẩn); giao diện hiển thị thông báo theo
  nguyên nhân (Human D-35): `slot_taken` là "Khung giờ không còn khả dụng", `entry_removed` là "Đề xuất không
  còn hiệu lực"; cả hai không hiện nút Chấp nhận, Từ chối (Human D-18, D-34). Đề xuất `expired`
  hiển thị "Đề xuất đã hết hạn". Chỉ đề xuất `pending` còn hạn mới có thao tác phản hồi. Đề xuất còn
  `pending` nhưng đã quá `expiresAt` (`remainingSeconds` bằng 0, lượt quét chưa chạy) hiển thị như `expired`
  (FR-018). Nhãn của các trạng thái còn lại (AI đề xuất, Human xác nhận ngày 2026-12-10 tại checkpoint T119, D-53):
  `pending` còn hạn là "Chờ phản hồi" kèm đếm ngược, `accepted` là "Đã chấp nhận", `declined` là "Đã từ chối".
  Bố cục thẻ đề xuất (ô chọn "Hình thức" mặc định `in_person`, đếm ngược mm:ss, đề xuất đã đóng làm mờ trong cùng
  danh sách) theo Human D-52 (`research.md` R-11); API không đổi.
- Đề xuất có slot đã bị đặt trực tiếp chuyển `superseded` chậm nhất ở lượt quét kế tiếp (tối đa 60 giây với
  chu kỳ quét mặc định, D-41) hoặc ngay khi bệnh nhân chấp nhận hay từ chối (D-34); trong khoảng trễ đó danh sách có thể vẫn trả
  `pending`.
- Không có trường nào về danh sách chờ, vị trí trong hàng chờ, mức ưu tiên hay bệnh nhân khác (D-22).

## API-04 `GET /api/my-offers` - Danh sách đề xuất của bệnh nhân

**Query**: không có.

**Thành công** `200 { "data": [<Đề xuất>, ...] }`: mọi đề xuất của bệnh nhân đang đăng nhập, sắp xếp mới
nhất trước theo `createdAt` giảm dần, rồi `id` giảm dần (BR-11, D-14). Không có trạng thái đã đọc. Danh
sách rỗng trả `[]`. Giao diện gọi theo chu kỳ (polling) để thấy đề xuất mới (D-07, D-12).

**Lỗi**: 401 theo HT-BR-02; 403 `Không đủ quyền` khi người gọi không phải bệnh nhân.

**Tiêu chí**: AC-2.1, AC-2.13, AC-4.10; dùng để kiểm chứng AC-2.2 đến AC-2.17, AC-4.1 đến AC-4.5, AC-4.9.

## API-05 `POST /api/offers/:id/accept` - Chấp nhận đề xuất

**Body**

| Trường | Kiểu | Bắt buộc | Ghi chú |
| --- | --- | :---: | --- |
| `type` | chuỗi | **có** | Hình thức khám do bệnh nhân chọn: `in_person` hoặc `online` (Human D-26). Thiếu hoặc giá trị khác bị từ chối 400 bằng thông báo tiếng Việt, không đổi âm thầm (khác HT-GAP-09); đề xuất giữ `pending` |

Ví dụ: `{ "type": "in_person" }`.

**Xử lý** (BR-07, D-17, D-18, D-26, D-27; thứ tự chi tiết ở `research.md` R-13):

1. Kiểm tra `type` trước khi mở giao dịch (400 nếu thiếu hoặc sai).
2. Một giao dịch: đọc đề xuất, kiểm tra quyền sở hữu, kiểm tra `pending` và hạn (trả lỗi sớm).
3. Khóa slot, rồi khóa dòng bệnh nhân (thứ tự khóa toàn cục slot -> bệnh nhân -> đề xuất -> mục chờ).
4. Đọc lại đề xuất `for update`: không còn `pending` thì hoàn tác, trả 409 `Đề xuất không còn hiệu lực` TRƯỚC
   khi xét slot (yêu cầu thứ hai gửi đồng thời dừng ở đây); quá hạn thì 409 `Đề xuất đã hết hạn`.
5. Nếu slot không còn `available` thì đề xuất chuyển `superseded` (`supersededReason = slot_taken`), commit,
   trả 409 (BR-10).
5b. Giờ bắt đầu slot theo giờ Asia/Ho_Chi_Minh đã qua (slot bị đổi giờ sau khi tạo đề xuất) thì hoàn tác, trả
   409 `Khung giờ không còn khả dụng`, đề xuất giữ `pending` (D-46).
6. Kiểm tra lại trùng giờ theo D-31 với các lịch hẹn đang hoạt động của bệnh nhân; trùng thì hoàn tác, trả 409,
   đề xuất giữ `pending` (D-27).
7. Tạo lịch hẹn `booked` với `type` đã chọn (tái dùng hàm tạo lịch hẹn hiện có); slot sang `booked`; cập nhật
   có điều kiện đề xuất sang `accepted` kèm `appointmentId` trong cùng một câu (CHECK của ENT-02 không hoãn
   được); mục chờ `active` sang `fulfilled`; mọi câu lệnh có điều kiện phải
   đổi đúng 1 dòng, 0 dòng (ví dụ mục chờ vừa bị gỡ) thì hoàn tác và trả 409 `Đề xuất không còn hiệu lực`;
   commit.

**Thành công** `200 { "data": { "offer": <Đề xuất>, "appointment": <Lịch hẹn> } }`. `appointment` có
đúng hình dạng đối tượng lịch hẹn hiện có (`05-api.md` §2) với `status = "booked"` và `type` đúng giá trị
bệnh nhân đã chọn; lịch này xuất hiện ở `GET /api/my-appointments` và `GET /api/appointments` như mọi lịch
khác (AC-3.1, AC-3.10, AC-5.2).

**Lỗi** (thứ tự kiểm tra: vai trò, dữ liệu vào, tồn tại, quyền sở hữu, trạng thái và hạn, slot)

| HTTP | Thông báo | Khi nào | Tiêu chí |
| :---: | --- | --- | --- |
| 400 | `Thiếu type` | Không gửi `type` (D-26) | AC-3.11 |
| 400 | `Hình thức khám không hợp lệ` | `type` khác `in_person` và `online` (D-26) | AC-3.11 |
| 403 | `Không đủ quyền` | Người gọi không phải bệnh nhân, hoặc đề xuất thuộc bệnh nhân khác; không tiết lộ nội dung đề xuất. Dùng 403 thay vì 404 theo quy ước hiện có khi bệnh nhân hủy lịch hẹn của người khác (HT-BR-09) | AC-3.7, AC-3.9 |
| 404 | `Không tìm thấy đề xuất` | Mã không tồn tại hoặc không hợp lệ | AC-3.8 |
| 409 | `Đề xuất không còn hiệu lực` | Đề xuất đã `accepted`, `declined`, `expired`, `superseded` (kể cả yêu cầu thứ hai khi gửi đồng thời, đề xuất đã bị thay thế do mục chờ bị gỡ, và đề xuất đã `superseded` vì slot bị đặt trực tiếp) | AC-3.5, AC-3.8, AC-4.10, AC-6.3 |
| 409 | `Đề xuất đã hết hạn` | `pending` nhưng `expiresAt` đã qua (sweeper chưa chạy) | AC-3.6, AC-4.6 |
| 409 | `Khung giờ không còn khả dụng` | Slot đã bị đặt trực tiếp hoặc bị chặn giờ; đề xuất thành `superseded` | AC-3.2, AC-3.3, AC-3.4 |
| 409 | `Khung giờ không còn khả dụng` | Giờ bắt đầu slot đã qua (slot bị đổi giờ sau khi tạo đề xuất); đề xuất giữ `pending` (D-46) | FR-033 |
| 409 | `Đã có lịch hẹn khác trùng giờ` | Bệnh nhân đã có lịch hẹn đang hoạt động trùng giờ với slot theo khoảng nửa mở D-31; đề xuất giữ `pending` (D-27) | AC-3.12 |

**Đồng thời**: chấp nhận cùng lúc với đặt trực tiếp `POST /api/appointments` cho cùng slot: đúng một bên
thành công nhờ khóa dòng slot và chỉ mục `one_active_appointment_per_slot`; bên đặt trực tiếp thua nhận
409 `Khung giờ đã được đặt` như hiện có (AC-3.4). Chấp nhận cùng lúc với lượt quét hết hạn: câu lệnh có
điều kiện bảo đảm chỉ một kết quả (AC-4.6). Giới hạn đã biết: luồng đặt trực tiếp hiện có không có luật
trùng giờ (HT-GAP-03), nên lần đặt trực tiếp trùng giờ của chính bệnh nhân xảy ra đúng cùng lúc với thao tác
chấp nhận có thể không bị bước 6 phát hiện (`research.md` R-13). Chấp nhận cùng lúc với nhân viên gỡ mục chờ: cả
hai khóa slot trước nên tuần tự hóa, bên đến sau nhận 409.

## API-06 `POST /api/offers/:id/decline` - Từ chối đề xuất

**Body**: không có.

**Xử lý** (BR-08, D-08, D-34): kiểm tra quyền sở hữu, kiểm `pending` và hạn trước (quá hạn thì 409 `Đề xuất đã
hết hạn` dù slot đã có chủ); một giao dịch: khóa slot, đọc lại đề xuất `for update` (không còn `pending` thì 409
`Đề xuất không còn hiệu lực`; còn `pending` nhưng đã quá hạn trong khoảng giữa bước kiểm sớm và lúc mở giao dịch thì
409 `Đề xuất đã hết hạn`, đề xuất giữ `pending`; AI đề xuất, Human duyệt ở T082). Nếu slot không còn `available` (đã bị đặt trực tiếp hoặc bị chặn) và đề xuất còn
`pending`, còn hạn: đề xuất chuyển `superseded` (`supersededReason = slot_taken`),
commit, trả 409 `Khung giờ không còn khả dụng`, KHÔNG xét người kế tiếp (D-34). Ngược lại: cập nhật có điều
kiện sang `declined`, mục chờ giữ `active`, commit; sau đó service gọi Offer Engine xét người kế tiếp cho
slot; lỗi của Engine không đổi kết quả từ chối và được ghi log mức error kèm mã slot, lý do kích hoạt
(D-32).

**Thành công** `200 { "data": <Đề xuất> }` với `status = "declined"`.

**Lỗi**

| HTTP | Thông báo | Khi nào | Tiêu chí |
| :---: | --- | --- | --- |
| 403 | `Không đủ quyền` | Không phải bệnh nhân, hoặc không phải chủ sở hữu (403 theo quy ước HT-BR-09, như API-05) | AC-3.7, AC-3.9 |
| 404 | `Không tìm thấy đề xuất` | Mã không tồn tại hoặc không hợp lệ | MA-04 (D-44) |
| 409 | `Đề xuất không còn hiệu lực` | Đề xuất đã ở trạng thái cuối, kể cả `superseded` | AC-4.8, AC-4.10 |
| 409 | `Đề xuất đã hết hạn` | `pending` nhưng đã quá hạn | MA-04 (D-44) |
| 409 | `Khung giờ không còn khả dụng` | `pending`, còn hạn, nhưng slot đã bị giữ; đề xuất chuyển `superseded`, không tạo đề xuất mới (D-34) | AC-4.9 |

**Tiêu chí**: AC-4.1, AC-4.2, AC-4.8, AC-4.9, AC-4.10.
