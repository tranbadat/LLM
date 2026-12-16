# Kịch bản kiểm thử nghiệm thu: Waiting List và Offer Engine

**Ngày chạy:** 2026-12-16 · **Kết quả:** 68/68 case API đạt, luồng giao diện đạt · **Bộ test có sẵn:** `npm test` 283/283, ESLint sạch

Kiểm thử hộp đen: gọi HTTP thật vào ứng dụng chạy trên PostgreSQL thật, không dùng test của nhóm phát triển.
Các case lấy từ slide trình bày (Business Rules slide 8, AC slide 9, quyết định slide 10, luồng slide 13 và 19,
đồng thời slide 20) và `specs/001-waiting-list/contracts/`.

Script tự động: [`waitlist-acceptance.js`](./waitlist-acceptance.js). Cách chạy ở [mục cuối](#cách-chạy-lại).

## Môi trường và dữ liệu

| Mục | Giá trị |
| --- | --- |
| Ứng dụng | Instance riêng, `PORT=4310`, `OFFER_TTL_MINUTES=1`, `OFFER_SWEEP_INTERVAL_SECONDS=5` (rút ngắn để thử được case hết hạn) |
| CSDL | `medbook_test` (tách khỏi CSDL demo `medbook`), reset bằng `node src/db/seed.js --reset` trước mỗi nhóm case |
| Nhân viên | Mai (user 2) |
| Bệnh nhân | An (user 1, patient 1), Linh (user 3, patient 2), Huy (user 4, patient 3), Nhi (user 5, patient 4), Nam (user 6, patient 5) |
| Chuyên khoa | Tim mạch (1): BS. Hùng (bác sĩ 1), BS. Tuấn (bác sĩ 4); Da liễu (2) |
| Slot dùng chính | Slot 3: BS. Hùng, 17/12 09:00. Slot 8: BS. Tuấn, 17/12 15:30 |

**Cách làm trống một slot** (giống thao tác thật): bệnh nhân Linh đặt trực tiếp slot rồi tự hủy. Khi đó Offer Engine được kích hoạt.

---

## A. Kiểm đầu vào và phân quyền

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| A-01 | Mai thêm mục chờ, thiếu `patientId` | 400 `Thiếu patientId` | AC-1.5 | ✅ |
| A-02 | Mai thêm mục chờ, `priority = "super"` | 400 `Mức ưu tiên không hợp lệ` | AC-1.5 | ✅ |
| A-03 | Mai thêm An vào Da liễu, chỉ định BS. Hùng (Tim mạch) | 400 `Bác sĩ không thuộc chuyên khoa đã chọn` | AC-1.6 | ✅ |
| A-04 | Mai thêm bệnh nhân không tồn tại (id 999) | 404 | AC-1.6 | ✅ |
| A-05 | An tự gọi API thêm mình vào danh sách chờ | 403 (bệnh nhân tự đăng ký là Won't) | AC-1.7 | ✅ |
| A-06 | Mai gọi `GET /api/my-offers` | 403 | AC-2.13 | ✅ |
| A-07 | Gọi `GET /api/waiting-list` không có header đăng nhập | 401 | HT-BR-02 | ✅ |
| A-08 | Gỡ mục chờ với mã `12abc` | 404 | MA-04 | ✅ |
| A-09 | Gửi body JSON hỏng tới API mới | 400 `Dữ liệu gửi lên không hợp lệ` (tiếng Việt) | FR-025, T143 | ✅ |

## B. Chặn trùng mục chờ

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| B-01 | Mai thêm An vào Tim mạch | 201, `status = active`, `pendingOffer = null` | US-01 | ✅ |
| B-02 | Mai thêm An vào Tim mạch lần 2 | 409 `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` | AC-1.4, BR-02 | ✅ |
| B-03 | Mai thêm An vào Da liễu | 201 (khác chuyên khoa thì được) | BR-02 | ✅ |
| B-04 | Gửi đồng thời 2 yêu cầu thêm Huy vào Tim mạch | Đúng 1 yêu cầu 201, 1 yêu cầu 409 | AC-1.4 | ✅ |
| B-05 | Sau khi thêm, An xem đề xuất (đang có slot trống sẵn) | Không có đề xuất: thêm mục chờ không kích hoạt Engine | BR-01 | ✅ |

## C. Luồng nghiệm thu (slide 19)

Tiền điều kiện: Mai thêm An (Khẩn cấp) và Huy (Bình thường) vào Tim mạch.

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| C-01 | Trước khi có lịch bị hủy, An xem đề xuất | Chưa có đề xuất | BR-01 | ✅ |
| C-02 | Linh hủy lịch slot 3 (09:00) | An nhận đề xuất slot 3 | US-02, BR-03 | ✅ |
| C-03 | Đọc đề xuất của An | `expiresAt − createdAt` = TTL cấu hình | D-01, D-33 | ✅ |
| C-04 | Đọc đề xuất của An | Có `remainingSeconds` > 0 cho đồng hồ đếm ngược | FR-018 | ✅ |
| C-05 | Huy xem đề xuất | Không có (An ưu tiên cao hơn) | BR-04 | ✅ |
| C-06 | Xem trạng thái slot 3 | Vẫn `available`: đề xuất không giữ chỗ | D-18 | ✅ |
| C-07 | Mai xem bảng danh sách chờ | Mục chờ của An có `pendingOffer` đúng đề xuất trên | US-05 | ✅ |
| C-08 | An chấp nhận, không gửi `type` | 400 `Thiếu type` | AC-3.11 | ✅ |
| C-09 | An chấp nhận với `type = "video"` | 400 `Hình thức khám không hợp lệ` | AC-3.11 | ✅ |
| C-10 | Huy chấp nhận đề xuất của An | Bị chặn (403 hoặc 404) | RSK-01, BR-14 | ✅ |
| C-11 | Huy từ chối đề xuất của An | Bị chặn | RSK-01, BR-14 | ✅ |
| C-12 | An chấp nhận, `type = in_person` | 200 | AC-3.1 | ✅ |
| C-13 | Xem slot 3 | `booked` | AC-3.1 | ✅ |
| C-14 | An xem "Lịch của tôi" | Có lịch slot 3, `status = booked`, `type = in_person` | AC-3.1 | ✅ |
| C-15 | Mai lọc danh sách chờ `status = fulfilled` | Mục chờ của An đã `fulfilled` | AC-3.1 | ✅ |
| C-16 | An chấp nhận lại lần 2 | 409 | AC-3.8 | ✅ |
| C-17 | Mai xác nhận lịch vừa tạo | 200, `confirmed` (giống lịch đặt trực tiếp) | Slide 13 | ✅ |
| C-18 | Huy xem đề xuất | Không có: slot đã được lấp | Slide 13 | ✅ |

## D. Từ chối chuyển cho người kế tiếp

Tiền điều kiện: An (Khẩn cấp), Huy (Cao), Nhi (Thường) cùng chờ Tim mạch; Linh hủy slot 3.

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| D-01 | An từ chối | 200, đề xuất `declined` | US-04 | ✅ |
| D-02 | Huy xem đề xuất | Huy tự động nhận đề xuất slot 3 | D-08 | ✅ |
| D-03 | Xem An | Vẫn `active` trong danh sách chờ, không được đề xuất lại | D-09, FR-007e | ✅ |
| D-04 | An từ chối lại lần 2 | 409 | AC-4.8 | ✅ |
| D-05 | Huy từ chối | Nhi nhận đề xuất | D-08 | ✅ |
| D-06 | Nhi từ chối | Không còn ai có đề xuất, slot giữ `available` | Slide 13 | ✅ |

## E. Xếp hạng ưu tiên

Tiền điều kiện: thêm lần lượt Nhi (Thường), Huy (Thường), Nam (Cao); Linh hủy slot 3.

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| E-01 | Xem ai nhận đề xuất | Nam: mức ưu tiên thắng thời gian vào danh sách | FR-008 (1) | ✅ |
| E-02 | Nam từ chối | Nhi nhận, Huy không: cùng mức thì ai vào trước được trước | FR-008 (2) | ✅ |

## F. Điều kiện lọc ứng viên

Tiền điều kiện: tạo slot Y (BS. Hùng, 20/12 09:00) và slot X (BS. Tuấn, 20/12 09:15). Nhi đặt slot X.
Danh sách chờ: An Khẩn cấp Tim mạch chỉ định BS. Tuấn; Nhi Khẩn cấp Tim mạch; Nam Khẩn cấp Da liễu; Huy Thường Tim mạch. Linh đặt rồi hủy slot Y.

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| F-01 | Xem An | Bị loại: chỉ định bác sĩ khác | FR-007c | ✅ |
| F-02 | Xem Nhi | Bị loại: trùng giờ với lịch đang có | FR-007d | ✅ |
| F-03 | Xem Nam | Bị loại: khác chuyên khoa | FR-007b | ✅ |
| F-04 | Xem Huy | Huy nhận đề xuất slot Y (người duy nhất hợp lệ) | FR-007, FR-008 | ✅ |
| F-05 | Tạo slot bắt đầu sau 20 phút, chặn rồi mở lại; Huy đang chờ | Không tạo đề xuất (slot phải còn hơn 30 phút) | FR-009 | ✅ |
| F-06 | An (Khẩn cấp) và Huy (Thường) chờ; làm trống slot 3 rồi slot 8 | An chỉ giữ 1 đề xuất, slot còn lại sang Huy | D-25 | ✅ |

## G. Các nguồn kích hoạt Offer Engine

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| G-01 | Mai chặn slot 8, thêm Huy, rồi mở lại slot 8 | Huy nhận đề xuất | Slide 11, D-37 | ✅ |
| G-02 | Linh đặt slot 3, Mai (nhân viên) hủy lịch đó | Huy nhận đề xuất | Slide 13 | ✅ |

## H. Đặt trực tiếp thắng đề xuất

Tiền điều kiện: An (Khẩn cấp), Huy (Thường); Linh hủy slot 3, An có đề xuất.

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| H-01 | Nam đặt trực tiếp slot 3 | 201: đề xuất không giữ chỗ | D-18 | ✅ |
| H-02 | An chấp nhận đề xuất | 409 `Khung giờ không còn khả dụng` | AC-3.2, D-34 | ✅ |
| H-03 | Sau một chu kỳ quét, xem đề xuất của An | `superseded`, `supersededReason = slot_taken`; Huy không bị xét tiếp | R-27, D-34 | ✅ |
| H-04 | Xem An | Vẫn `active` trong danh sách chờ | FR-032 | ✅ |

Ghi chú: đề xuất chuyển `superseded` khi lượt quét phát hiện (chậm tối đa 1 chu kỳ), không phải ngay lúc Nam đặt. Spec quy định như vậy (spec.md, mục làm rõ về `superseded`).

## I. Gỡ mục chờ

Tiền điều kiện: An (Khẩn cấp), Huy (Thường); Linh hủy slot 3, An có đề xuất.

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| I-01 | Mai gỡ mục chờ của An | 200, `status = removed` | US-06 | ✅ |
| I-02 | An chấp nhận đề xuất cũ | 409: đề xuất hết hiệu lực | D-29, AC-6.3 | ✅ |
| I-03 | Huy xem đề xuất | Huy nhận slot 3 | D-29 | ✅ |
| I-04 | Mai gỡ An lần 2 | 409 `Chỉ gỡ được mục chờ đang hoạt động` | AC-6.2 | ✅ |

## J. Đồng thời (slide 20)

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| J-01 | An gửi 2 lần Chấp nhận cùng lúc | 1 lần 200, 1 lần 409 | AC-3.5 | ✅ |
| J-02 | Đếm lịch hẹn còn hiệu lực trên slot 3 | Đúng 1 | AC-3.5 | ✅ |
| J-03 | An chấp nhận đúng lúc Nam đặt trực tiếp slot 3 | Đúng 1 bên thành công, không có 500 | AC-3.4 | ✅ |
| J-04 | Mai gỡ mục chờ của An đúng lúc An chấp nhận | Đúng 1 bên thành công, không có 500 | MA-07 | ✅ |

## K. Hết hạn đề xuất

Tiền điều kiện: An (Khẩn cấp), Huy (Thường); Linh hủy slot 3, An có đề xuất và không phản hồi.

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| K-01 | Chờ quá hạn phản hồi | Huy nhận đề xuất trong ≤ 60 giây sau hạn (đo được: 1,1 giây) | AC-4.3 | ✅ |
| K-02 | Xem đề xuất của An | `expired`, An không còn đề xuất `pending` | AC-4.3 | ✅ |
| K-03 | An chấp nhận đề xuất đã hết hạn | 409 | AC-3.6 | ✅ |
| K-04 | Xem An | Vẫn `active` trong danh sách chờ | AC-4.3 | ✅ |
| K-05 | Huy từ chối | An không được đề xuất lại slot đã bỏ lỡ | FR-007e | ✅ |

## L. Cấu hình hạn phản hồi

| ID | Bước | Kết quả mong đợi | Nguồn | KQ |
| --- | --- | --- | --- | :-: |
| L-01 | Khởi động với `OFFER_TTL_MINUTES=30` | Ứng dụng từ chối khởi động | D-33 | ✅ |
| L-02 | Khởi động với `OFFER_TTL_MINUTES=0` | Ứng dụng từ chối khởi động | D-33 | ✅ |
| L-03 | Khởi động với `OFFER_TTL_MINUTES=abc` | Ứng dụng từ chối khởi động | D-33 | ✅ |

## M. Giao diện (thử tay trên trình duyệt)

| ID | Bước | Kết quả mong đợi | KQ |
| --- | --- | --- | :-: |
| M-01 | Dựng tiền điều kiện của nhóm C, đăng nhập An | Thẻ đề xuất: 09:00, BS. Phạm Mạnh Hùng, đồng hồ đếm ngược, ô hình thức khám, nút Chấp nhận/Từ chối | ✅ |
| M-02 | Bấm Chấp nhận, mở "Lịch của tôi" | Lịch 09:00 ngày 17/12 trạng thái *Chờ xác nhận* | ✅ |
| M-03 | Đăng nhập Mai, mở Danh sách chờ, lọc "Đang chờ" | An không còn trong danh sách (đã có lịch), còn Huy | ✅ |
| M-04 | Mai thêm Huy vào Tim mạch lần nữa qua form | Thông báo "Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này" | ✅ |

**Phát hiện và đã sửa:** câu mô tả trên thẻ đề xuất ghi "Khung giờ trống được giữ cho bạn trong thời hạn phản hồi". Câu này trái quy tắc D-18, vì case H-01 cho thấy người khác vẫn đặt được. Câu mới: "Khung giờ trống phù hợp với bạn, chưa được giữ chỗ: ai chấp nhận hoặc đặt trước thì được. Tự cập nhật mỗi 30 giây." (sửa ở `public/index.html` và `specs/001-waiting-list/tasks.md`).

---

## Cách chạy lại

Script reset dữ liệu trước mỗi nhóm case, nên chỉ chạy trên CSDL test. Script từ chối chạy nếu tên CSDL không chứa `test`.

1. Bật PostgreSQL và tạo CSDL test (một lần):

```powershell
docker compose up db -d
docker compose exec -T db psql -U medbook -d medbook -c "CREATE DATABASE medbook_test"
```

2. Tạo bảng, rồi bật một instance riêng với hạn phản hồi ngắn (để cửa sổ này chạy):

```powershell
$env:DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook_test"; $env:PORT="4310"; $env:OFFER_TTL_MINUTES="1"; $env:OFFER_SWEEP_INTERVAL_SECONDS="5"; npm run db:migrate; npm start
```

3. Ở cửa sổ khác, chạy script (khoảng 2 phút vì phải chờ đề xuất hết hạn):

```powershell
$env:DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook_test"; $env:BASE_URL="http://localhost:4310/api"; node bai-nop/day4/kiem-thu-nghiem-thu/waitlist-acceptance.js
```

Kết quả in từng dòng `PASS`/`FAIL` và tổng kết `TỔNG: x/68 PASS`; chi tiết ghi ra `results.json` cạnh script.
