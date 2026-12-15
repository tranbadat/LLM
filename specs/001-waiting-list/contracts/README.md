# Contracts: Quản lý linh hoạt danh sách chờ

**Feature**: `001-waiting-list` | **Date**: 2026-11-25 | **Spec**: [../spec.md](../spec.md)

**Người thực hiện**: Trần Bá Đạt - MSSV 20252129M - Cá nhân - IT5433, Day 2 (WB-2)

**Nguồn**: đường dẫn `GET /api/my-offers` và nguyên tắc "chỉ thêm endpoint mới" là Human quyết định (D-07,
D-24); `type` bắt buộc khi chấp nhận (D-26), kiểm tra lại trùng giờ khi chấp nhận (D-27), xử lý đề xuất khi
gỡ mục chờ (D-29) và việc không có endpoint sửa mục chờ (D-30) cũng là Human quyết định. Các đường dẫn, thân yêu cầu, mã lỗi và thông báo còn lại là **AI đề xuất**, theo quy ước của 16
endpoint hiện có (`context/boi-canh-chung/05-api.md` §1); không có mã quyết định riêng, đã hiện thực và kiểm bằng
test (`tasks.md`).

## 1. Phạm vi

- 16 endpoint hiện có (`HT-API-01` đến `HT-API-16`) **giữ nguyên** request, response, mã lỗi và thông báo
  (Nguyên tắc I). Ngoại lệ đã được Human duyệt (D3-27, D3-29, Activity 2 của WB-3): header `X-Demo-User-Id` ngoài khoảng
  integer của PostgreSQL trả 401 `Tài khoản demo không hợp lệ` theo HT-BR-02 thay vì 500. Hai endpoint `POST /api/appointments/:id/cancel` và `PUT /api/slots/:id` chỉ đổi phần nội
  bộ (gọi Offer Engine sau commit; nhánh mở lại chạy trong giao dịch; hủy lịch khóa dòng slot bằng `select ... for update`
  trước khi đổi `slots.status`, T144), không đổi hợp đồng.
- Tính năng **thêm** 6 endpoint, tổng số endpoint sau tính năng là 22.

| ID | Method | Đường dẫn | Ai gọi được | Mã thành công | File | Story / FR |
| --- | --- | --- | --- | :---: | --- | --- |
| API-01 | POST | `/api/waiting-list` | staff | 201 | [waiting-list.md](./waiting-list.md) | US-01; FR-001 đến FR-004 |
| API-02 | GET | `/api/waiting-list` | staff | 200 | [waiting-list.md](./waiting-list.md) | US-01, US-05; FR-022 |
| API-03 | POST | `/api/waiting-list/:id/remove` | staff | 200 | [waiting-list.md](./waiting-list.md) | US-06; FR-023 (Could), FR-029 |
| API-04 | GET | `/api/my-offers` | patient | 200 | [offers.md](./offers.md) | US-02, US-04; FR-014, FR-021, FR-032 |
| API-05 | POST | `/api/offers/:id/accept` | patient (chủ sở hữu) | 200 | [offers.md](./offers.md) | US-03; FR-015, FR-018, FR-019, FR-026, FR-027 |
| API-06 | POST | `/api/offers/:id/decline` | patient (chủ sở hữu) | 200 | [offers.md](./offers.md) | US-04; FR-016, FR-018, FR-032 |

Offer Engine và sweeper không có endpoint (không có API kích hoạt thủ công); giao diện nội bộ của chúng
được mô tả trong `plan.md`.

## 2. Quy ước chung (kế thừa hiện trạng)

- JSON hai chiều. Thành công `{ "data": ... }`; lỗi `{ "error": "<tiếng Việt>" }`.
- Khai báo người dùng bằng header `X-Demo-User-Id`; thiếu hoặc sai trả 401 như HT-BR-02. Sai vai trò trả
  403 `Không đủ quyền` (middleware `requireRole` hiện có).
- Kiểm tra quyền sở hữu đề xuất nằm ở tầng service (BR-14, Constitution), dùng danh tính đã xác thực
  (`req.user`), không dựa vào mã bệnh nhân trong thân yêu cầu hoặc tham số (HT-GAP-12: xác thực demo giả mạo
  được).
- Tham số `:id` trên đường dẫn phải là số nguyên dương viết đầy đủ (ví dụ `"12abc"` không hợp lệ, tránh
  HT-GAP-11); không hợp lệ thì xử lý như không tìm thấy.
- Route không ghép `...req.body` vào tham số (tránh HT-GAP-07); chỉ đọc đúng các trường đã khai báo.
- Lỗi không lường trước trả 500 `Lỗi máy chủ`, không lộ thông báo PostgreSQL (HT-GAP-06).
- Body JSON hỏng, quá lớn hoặc dùng charset, encoding lạ gửi tới endpoint mới trả thông báo tiếng Việt cố định
  (400, 413, 415), không lộ thông điệp kỹ thuật của body-parser; 16 endpoint hiện có giữ hành vi cũ (Nguyên tắc I;
  T143, Human quyết định ngày 2026-12-15 sau `/speckit-converge`).
- Lỗi của Offer Engine khi được gọi sau commit (sau hủy, mở lại, từ chối, gỡ mục chờ) không đổi response
  của endpoint gọi nó; chỉ được ghi log mức error kèm mã slot và lý do kích hoạt (D-32).
- `expiresAt` của mọi đề xuất bằng `createdAt` cộng `OFFER_TTL_MINUTES`, là số nguyên 1 đến 29 phút, mặc định
  15 (D-33).
- Thời gian: `date` dạng `YYYY-MM-DD` và `startTime`, `endTime` dạng `HH:MM` là giờ địa phương
  Asia/Ho_Chi_Minh (D-21); `createdAt`, `expiresAt` dạng ISO 8601 UTC; `remainingSeconds` là số giây còn lại
  tính tại máy chủ lúc đọc.

## 3. Bảng thông báo lỗi mới

| HTTP | Thông báo | Endpoint | Tiêu chí |
| :---: | --- | --- | --- |
| 400 | `Thiếu patientId` / `Thiếu specializationId` / `Thiếu priority` | API-01 | AC-1.5 |
| 400 | `Mức ưu tiên không hợp lệ` | API-01 | AC-1.5 |
| 400 | `Bác sĩ không thuộc chuyên khoa đã chọn` | API-01 | AC-1.6 |
| 400 | `Trạng thái mục chờ không hợp lệ` | API-02 | MA-04 (D-44) |
| 400 | `Thiếu type` | API-05 | AC-3.11 |
| 400 | `Hình thức khám không hợp lệ` | API-05 | AC-3.11 |
| 403 | `Không đủ quyền` (đã có) | mọi endpoint mới | AC-1.7, AC-2.13, AC-3.7, AC-3.9 |
| 404 | `Không tìm thấy bệnh nhân` / `Không tìm thấy chuyên khoa` / `Không tìm thấy bác sĩ` | API-01 | AC-1.6 |
| 404 | `Không tìm thấy mục chờ` | API-03 | MA-04 (D-44) |
| 404 | `Không tìm thấy đề xuất` | API-05, API-06 | AC-3.8 (API-05); MA-04 (API-06, D-44) |
| 409 | `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` | API-01 | AC-1.4 |
| 409 | `Chỉ gỡ được mục chờ đang hoạt động` | API-03 | AC-6.2 |
| 409 | `Đề xuất không còn hiệu lực` | API-05, API-06 | AC-3.5, AC-3.8, AC-4.8, AC-4.10, AC-6.3 |
| 409 | `Đề xuất đã hết hạn` | API-05, API-06 | AC-3.6 (API-05); MA-04 (API-06, D-44) |
| 409 | `Khung giờ không còn khả dụng` | API-05, API-06 (D-34); API-05 khi slot đã bắt đầu (D-46) | AC-3.2, AC-3.3, AC-3.4, AC-4.9; FR-033 |
| 409 | `Đã có lịch hẹn khác trùng giờ` | API-05 | AC-3.12 |
| 400 | `Dữ liệu gửi lên không hợp lệ` (body JSON hỏng hoặc không đọc được) | API-01 đến API-06 (API-02, API-04 chỉ khi request kèm body JSON) | FR-025; T143 (CR-03) |
| 413 | `Dữ liệu gửi lên quá lớn` | API-01 đến API-06 (như trên) | FR-025; T143 (CR-03) |
| 415 | `Định dạng dữ liệu không được hỗ trợ` (charset hoặc encoding lạ) | API-01 đến API-06 (như trên) | FR-025; T143 (CR-03) |
| 500 | `Lỗi máy chủ` | mọi endpoint mới | FR-025 |

Cột "Tiêu chí" ghi MA-04 cho lỗi không có AC riêng: MA-xx là điểm còn thiếu AC của
`bai-nop/day2/design-context/RequirementTraceability.md` mục 3, kiểm bằng task kiểm thử riêng theo Human D-44
(`tasks.md`), không thêm AC.
