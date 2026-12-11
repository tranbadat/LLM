# Quickstart: Kiểm chứng tính năng danh sách chờ

**Feature**: `001-waiting-list` | **Date**: 2026-11-25 | **Spec**: [spec.md](./spec.md) | **Contracts**: [contracts/](./contracts/README.md) | **Data model**: [data-model.md](./data-model.md)

**Người thực hiện**: Trần Bá Đạt - MSSV 20252129M - Cá nhân - IT5433, Day 2 (WB-2)

Hướng dẫn này mô tả các kịch bản chứng minh tính năng chạy đúng từ đầu đến cuối, sau khi hiện thực xong
(Phần B của hướng dẫn khóa học). Trạng thái ngày 2026-12-09: CT-01 (API-01, API-02) đã hiện thực ở workshop Day 3
nên K-1 chạy được (trừ `pendingOffer` thật, CT-08); các kịch bản còn lại chạy được sau khi hiện thực các CT tương ứng
của `tasks.md` (T140, T141). Kết quả kỳ vọng là căn cứ để viết test (Nguyên tắc VIII) và để thử tay. Kịch bản và
giá trị cấu hình thử nghiệm là **AI đề xuất**.

## 1. Điều kiện trước

- Node.js 20, Docker (hoặc PostgreSQL 16 cài sẵn), git.
- Dùng cơ sở dữ liệu riêng cho bài tập: `npm test` xóa sạch mọi bảng (HT-GAP-14).
- Dữ liệu mẫu dùng trong kịch bản: người dùng 1 An (bệnh nhân 1), 2 Mai (staff), 3 Linh (bệnh nhân 2),
  4 Huy (bệnh nhân 3), 5 Nhi (bệnh nhân 4); chuyên khoa 1 Tim mạch; bác sĩ 1 Hùng và 4 Tuấn (Tim mạch);
  slot 3 của bác sĩ Hùng (ngày mai 09:00), slot 8 của bác sĩ Tuấn (ngày mai 15:30).

## 2. Khởi động

```bash
cd medbook
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"
npm ci && npm run db:migrate && npm run db:seed
OFFER_TTL_MINUTES=15 OFFER_SWEEP_INTERVAL_SECONDS=30 npm start   # http://localhost:4300
```

Biến môi trường mới (đều tùy chọn): `OFFER_TTL_MINUTES` (D-01, D-33: số nguyên 1 đến 29, mặc định 15),
`OFFER_SWEEP_INTERVAL_SECONDS` (mặc định 30, khoảng 5 đến 60). Giá trị ngoài khoảng làm ứng dụng báo lỗi và
không khởi động (K-0). Không có dependency mới: `npm ci` cài đúng `express`, `pg` và công cụ dev hiện có.

Rút gọn dùng trong các lệnh dưới đây:

```bash
API=http://localhost:4300/api
JSON='Content-Type: application/json'
```

## 3. Kịch bản kiểm chứng

### K-0 Cấu hình thời hạn phản hồi và chu kỳ quét (D-33, D-41)

```bash
OFFER_TTL_MINUTES=30 npm start     # kỳ vọng: báo lỗi nêu khoảng 1 đến 29, tiến trình thoát mã 1
OFFER_TTL_MINUTES=abc npm start    # kỳ vọng: như trên
OFFER_TTL_MINUTES=29 npm start     # kỳ vọng: khởi động bình thường
OFFER_SWEEP_INTERVAL_SECONDS=61 npm start   # kỳ vọng: báo lỗi nêu khoảng 5 đến 60 giây, thoát mã 1 (D-41)
```

Không đặt biến: thời hạn 15 phút (`remainingSeconds` khoảng 900 ở K-2) (AC-4.11).

### K-1 Nhân viên thêm vào danh sách chờ (US-01)

```bash
curl -s -X POST $API/waiting-list -H "$JSON" -H 'X-Demo-User-Id: 2' \
  -d '{"patientId":1,"specializationId":1,"priority":"urgent"}'
```

- Kỳ vọng: 201, `status = "active"`, `pendingOffer = null` (AC-1.1). `GET $API/waiting-list` trả mục này kèm
  `patientName`, `patientPhone` (D-36).
- Gửi lại đúng lệnh trên: 409 `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` (AC-1.4).
- `priority` là `"rat-gap"`: 400 `Mức ưu tiên không hợp lệ` (AC-1.5).
- `doctorId` là 2 (bác sĩ Da liễu) với `specializationId` 1: 400 `Bác sĩ không thuộc chuyên khoa đã chọn`
  (AC-1.6).
- Header `X-Demo-User-Id: 1` (bệnh nhân): 403 `Không đủ quyền` (AC-1.7).

### K-2 Hủy lịch tạo đề xuất cho người đứng đầu (US-02)

```bash
# Linh đặt slot 3 rồi hủy
curl -s -X POST $API/appointments -H "$JSON" -H 'X-Demo-User-Id: 3' -d '{"slotId":3}'
curl -s -X POST $API/appointments/<ID_LỊCH_VỪA_TẠO>/cancel -H 'X-Demo-User-Id: 3'
# An xem đề xuất
curl -s $API/my-offers -H 'X-Demo-User-Id: 1'
```

- Kỳ vọng: phản hồi đặt và hủy giống hệt trước khi có tính năng (Nguyên tắc I); An thấy đúng một đề xuất
  `pending` cho slot 3, `remainingSeconds` khoảng 900; slot 3 vẫn `available` (AC-2.1).
- `GET $API/my-offers` với `X-Demo-User-Id: 2` (staff): 403 (AC-2.13).
- Lặp lại với nhân viên chặn giờ rồi mở lại slot qua `PUT $API/slots/3` (`{"status":"booked"}` rồi
  `{"status":"available"}`) thay cho đặt và hủy: đề xuất được tạo khi mở lại (AC-2.2). Chỉ đổi giờ slot
  hoặc tạo slot mới bằng `POST $API/slots`: không có đề xuất (AC-2.9).

### K-3 Chấp nhận đề xuất (US-03)

```bash
curl -s -X POST $API/offers/<ID_ĐỀ_XUẤT>/accept -H "$JSON" -H 'X-Demo-User-Id: 1' -d '{"type":"in_person"}'
curl -s $API/my-appointments -H 'X-Demo-User-Id: 1'
curl -s "$API/waiting-list?status=fulfilled" -H 'X-Demo-User-Id: 2'
```

- Kỳ vọng: 200 với `offer.status = "accepted"` và `appointment.status = "booked"`; lịch xuất hiện trong
  danh sách lịch hẹn của An và trong `GET $API/appointments` của nhân viên, xác nhận được bằng
  `POST $API/appointments/:id/confirm`; mục chờ của An ở danh sách `fulfilled` (AC-3.1, AC-5.2).
- Gửi lại lệnh chấp nhận: 409 `Đề xuất không còn hiệu lực` (AC-3.5, AC-3.8).
- Linh (`X-Demo-User-Id: 3`) chấp nhận đề xuất của An: 403 (AC-3.7).
- Trước khi chấp nhận thành công, gửi body `{}`: 400 `Thiếu type`; gửi `{"type":"video"}`: 400
  `Hình thức khám không hợp lệ`; đề xuất vẫn `pending` (AC-3.11, D-26). Gửi `{"type":"online"}`: lịch hẹn có
  `type = "online"` (AC-3.10).

### K-4 Xung đột: slot bị giữ trước (US-03)

1. Tạo lại tình huống K-2 để An có đề xuất `pending` cho slot 3.
2. Linh đặt trực tiếp slot 3: 201 như hiện có (luồng đặt không đổi, D-18).
3. An chấp nhận: 409 `Khung giờ không còn khả dụng`; `GET $API/my-offers` cho thấy `superseded`; mục chờ của
   An vẫn `active` (AC-3.2). Làm tương tự với nhân viên chặn giờ thay cho bước 2 (AC-3.3).

### K-4b Trùng giờ khi chấp nhận (US-03, D-27)

1. Tạo lại tình huống K-2 để An có đề xuất `pending` cho slot 3 (ngày mai 09:00-09:30).
2. Mai tạo một slot cho bác sĩ khác (ví dụ bác sĩ 5) ngày mai 09:15-09:45; An đặt trực tiếp slot đó.
3. An chấp nhận đề xuất cho slot 3: 409 `Đã có lịch hẹn khác trùng giờ`; đề xuất vẫn `pending`, slot 3 vẫn
   `available`; An vẫn từ chối được (AC-3.12). Nếu slot ở bước 2 là 09:30-10:00 (chỉ chạm mép) thì chấp
   nhận thành công (D-31).

### K-5 Từ chối và chuyển người kế tiếp (US-04)

1. Mai thêm Huy (`patientId` 3, `normal`) rồi Nhi (`patientId` 4, `normal`) vào Tim mạch.
2. Làm trống một slot Tim mạch (đặt rồi hủy như K-2): Huy nhận đề xuất (vào trước Nhi, AC-2.4).
3. Huy từ chối: `POST $API/offers/<ID>/decline` với `X-Demo-User-Id: 4`. Kỳ vọng: đề xuất của Huy
   `declined`, Nhi có đề xuất `pending` mới cho cùng slot, mục chờ của Huy vẫn `active` (AC-4.1).
4. Nhi từ chối: không còn đề xuất `pending` cho slot; slot vẫn `available` (AC-4.4).

### K-5b Slot đã bị đặt trực tiếp rồi bệnh nhân từ chối hoặc hết hạn (US-04, D-34)

1. Mai thêm An (`urgent`) và Huy (`normal`) vào Tim mạch; làm trống slot 3 như K-2: An có đề xuất `pending`.
2. Linh đặt trực tiếp slot 3 ngay sau đó (201 như hiện có).
3. Trong vòng 60 giây trước lượt quét kế tiếp, An từ chối đề xuất: 409 `Khung giờ không còn khả dụng`; đề
   xuất của An thành `superseded` (không phải `declined`); Huy không nhận đề xuất nào cho slot 3; mục chờ của
   An vẫn `active` (AC-4.9). Biến thể: không thao tác gì và chờ một lượt quét (hoặc với `OFFER_TTL_MINUTES=1`,
   chờ quá hạn): đề xuất thành `superseded`, không có đề xuất mới.
4. An gọi `GET $API/my-offers`: đề xuất vẫn có trong danh sách với `status = "superseded"`, `supersededReason =
   "slot_taken"`; giao diện hiện
   "Khung giờ không còn khả dụng" và không có nút phản hồi. Gửi lại chấp nhận hoặc từ chối: 409
   `Đề xuất không còn hiệu lực` (AC-4.10).

### K-6 Hết hạn (US-04)

Khởi động lại ứng dụng với `OFFER_TTL_MINUTES=1 OFFER_SWEEP_INTERVAL_SECONDS=10`, tạo một đề xuất như K-2
rồi không phản hồi. Sau tối đa khoảng 70 giây: đề xuất `expired`, người kế tiếp (nếu có) nhận đề xuất mới
(AC-4.3). Chấp nhận đề xuất đã quá hạn trước khi lượt quét chạy: 409 `Đề xuất đã hết hạn` (AC-3.6).

### K-7 Lead time (US-02)

Mai tạo một slot cho bác sĩ Hùng bắt đầu sau 20 phút theo giờ Việt Nam (`POST $API/slots`), Linh đặt rồi
hủy slot đó: không có đề xuất (AC-2.8). Lặp lại với slot bắt đầu sau 40 phút: có đề xuất.

### K-7b Gỡ mục chờ đang có đề xuất (US-06, D-29)

Khi An có đề xuất `pending` (K-2) và Huy là ứng viên kế tiếp, Mai gọi
`POST $API/waiting-list/<ID_MỤC_CHỜ_CỦA_AN>/remove`: mục chờ `removed`, đề xuất của An `superseded` với `supersededReason =
"entry_removed"` (giao diện hiện "Đề xuất không còn hiệu lực", D-35), Huy có đề
xuất `pending` mới cho cùng slot; An chấp nhận đề xuất cũ: 409 `Đề xuất không còn hiệu lực` (AC-6.3).

### K-8 Giao diện (thử tay, theo mục 6 của hướng dẫn khóa học)

Đăng nhập `mai.staff@medbook.local` (mật khẩu `demo123`), thêm `an@medbook.local` vào danh sách chờ mức
`urgent` (nhãn "Khẩn cấp", D-53); đăng nhập `linh@medbook.local`, đặt rồi hủy một slot Tim mạch; đăng nhập
`an@medbook.local`: thấy thẻ đề xuất có đếm ngược ("Chờ phản hồi - còn mm:ss", giảm mỗi giây) trong vòng một chu kỳ polling;
giữ ô chọn "Hình thức" ở mặc định "Khám trực tiếp" hoặc đổi sang "Tư vấn online", bấm Chấp nhận (D-52); thấy lịch
trong danh sách lịch hẹn của mình với đúng hình thức đã chọn. Nhân viên thấy mục chờ và đề xuất `pending` trong khu
Danh sách chờ (AC-5.1).

Lưu ý khi thử mở lại slot (ghi nhận khi thử tay K-8 tại T131, 2026-12-10): nút "Mở lại" chỉ thành công với slot đã
"Chặn giờ"; slot đang có lịch hẹn bị từ chối "Không thể mở lại khung giờ đang có lịch hẹn" (HT-API-16, Nguyên tắc
I). Slot dùng để thử phải bắt đầu sau thời điểm hiện tại ít nhất 30 phút (FR-017, `LEAD_TIME_MINUTES`); slot đã
bắt đầu hoặc bắt đầu trong vòng 30 phút không được đề xuất, đó là hành vi đúng.

Đo SC-007 (D-45): bấm giờ từ lúc An mở danh sách đề xuất tới khi thao tác Chấp nhận (hoặc Từ chối) hoàn tất bằng
một thao tác trên thẻ; đạt khi dưới 1 phút. SC-008: nhân viên biết slot, người được đề xuất và hạn phản hồi chỉ
bằng một lần xem khu Danh sách chờ.

## 4. Hồi quy và tuân thủ

```bash
npm test          # chạy tuần tự mọi tests/*.test.js qua tests/run-serial.js: 14 test cũ và test mới đều đạt
npm run lint      # sạch
node -e "console.log(Object.keys(require('./package.json').dependencies))"   # chỉ [ 'express', 'pg' ]
grep -rn "services/" src/engine/ || echo "Engine không phụ thuộc service"     # Nguyên tắc III
```

Truy vấn kiểm tra bất biến (chạy bằng `psql "$DATABASE_URL"`, mỗi truy vấn trả 0 dòng là đạt):

```sql
-- I-W1: slot có hơn một đề xuất pending
select slot_id from appointment_offers where status = 'pending' group by slot_id having count(*) > 1;
-- I-W2: mục chờ có hơn một đề xuất pending
select waiting_list_entry_id from appointment_offers where status = 'pending'
  group by waiting_list_entry_id having count(*) > 1;
-- I-W3: bệnh nhân có hơn một mục chờ active trong một chuyên khoa
select patient_id, specialization_id from waiting_list_entries where status = 'active'
  group by patient_id, specialization_id having count(*) > 1;
-- I-W4: đề xuất accepted mà mục chờ chưa fulfilled
select o.id from appointment_offers o join waiting_list_entries e on e.id = o.waiting_list_entry_id
  where o.status = 'accepted' and e.status <> 'fulfilled';
-- I-H1 (hiện có): slot có hơn một lịch hẹn đang hoạt động
select slot_id from appointments where status in ('booked','confirmed') group by slot_id having count(*) > 1;
```

## 5. Ánh xạ kịch bản và tiêu chí

| Kịch bản | Tiêu chí chấp nhận |
| --- | --- |
| K-0 | AC-4.11; FR-017 (chu kỳ quét sai, D-41) |
| K-1 | AC-1.1, AC-1.4, AC-1.5, AC-1.6, AC-1.7 |
| K-2 | AC-2.1, AC-2.2, AC-2.9, AC-2.13 |
| K-3 | AC-3.1, AC-3.5, AC-3.7, AC-3.8, AC-3.10, AC-3.11, AC-5.2 |
| K-4 | AC-3.2, AC-3.3 |
| K-4b | AC-3.12 (và biên chạm mép của D-31) |
| K-5 | AC-2.4, AC-4.1, AC-4.4 |
| K-5b | AC-4.9, AC-4.10 |
| K-6 | AC-3.6, AC-4.3 |
| K-7 | AC-2.8 |
| K-7b | AC-6.3 |
| K-8 | AC-5.1 và luồng đầu cuối |

Các tiêu chí đồng thời (AC-1.4 phần đồng thời, AC-2.11, AC-3.4, AC-4.6, AC-4.7), AC-2.12 (giả lập lỗi Offer
Engine sau commit, kiểm tra thao tác gốc vẫn thành công và có log mức error, D-32), AC-2.14 đến AC-2.17 và các
tiêu chí còn lại chỉ kiểm chứng tin cậy được bằng test tự động (Nguyên tắc VIII); danh sách file test ở cây file
của `plan.md` và ma trận phủ AC của `tasks.md`.
