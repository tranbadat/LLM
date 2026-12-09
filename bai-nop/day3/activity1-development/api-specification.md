# API Specification - CT-01 "Thêm và xem danh sách chờ"

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 1 - Development Package: API Specification (định nghĩa API sinh ở Bước 2, hoàn thiện sau các quyết định Human D3-07 đến D3-17, trước Bước 5) |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Đầu vào | Mã nguồn CT-01: `src/routes/waitingList.routes.js`, `src/services/waitingListService.js`, `src/repositories/waitingListRepository.js`, `src/repositories/doctorRepository.js`, `src/utils/validate.js`, `src/utils/safeError.js`, `src/db/migrate.js`, `src/db/seed.js`, `server.js`; mã hiện có được tái sử dụng: `src/middleware/demoAuth.js`, `src/middleware/requireRole.js`, `src/services/authService.js`; kiểm thử `tests/waitlist.test.js` (I-01 đến I-14, cùng 3 test bổ sung sau code review ở dòng 333, 358, 382) và `tests/waitlist.unit.test.js` (U-01 đến U-18), mã test theo `unit-test-report.md`; hợp đồng WB-2 `specs/001-waiting-list/contracts/README.md`, `contracts/waiting-list.md`; `specs/001-waiting-list/spec.md` (US-01, AC-1.1 đến AC-1.7, FR-001 đến FR-004, FR-022, FR-025); quyết định D3-01 đến D3-17 |
| Đầu ra | File này: đặc tả API-01, API-02 đúng như CT-01 đã hiện thực, thuộc Development Package bàn giao cho QA (Activity 2) |
| Người dùng tài liệu | QA ở Activity 2 (Bước 1: QA Context; Bước 2: Test Design & Execution) |

**Quy ước**

- Mục 0 đến 8 là **AI đề xuất** (AI đọc mã nguồn, test và đối chiếu hợp đồng WB-2); mục 9 là **Human checkpoint**.
- Mọi hành vi được đọc từ mã nguồn tại thời điểm ghi ở mục 0 và dẫn `file:dòng`. Hành vi có test chứng minh ghi mã
  test (`I-xx` là test API với CSDL thật trong `tests/waitlist.test.js`, `U-xx` là unit test với repository giả lập
  trong `tests/waitlist.unit.test.js`). Ba test API bổ sung sau code review chưa có mã `I-xx` nên được dẫn bằng
  `waitlist.test.js:<dòng>`. Hành vi chỉ đọc từ mã, chưa có test riêng, ghi "đọc mã". Điểm không kiểm
  chứng được ghi **Cần xác nhận**.
- File này mô tả phần đã hiện thực, không phải hợp đồng mới. Hợp đồng gốc vẫn là `specs/001-waiting-list/contracts/`
  (Nguyên tắc VII); khác biệt ghi ở mục 7.

---

## 0. Thời điểm kiểm chứng và trạng thái mã nguồn đã đọc

| Mục | Giá trị |
| --- | --- |
| Thời điểm đọc mã | Lần 1: 2026-12-02 19:30 (+07). Lần 2: 2026-12-02 19:39 (+07), sau khi Bước 4 sửa `src/routes/waitingList.routes.js` (bộ xử lý lỗi cấp router, RV-01), `src/services/waitingListService.js` (chỉ đổi chú thích dòng 102) và `tests/waitlist.test.js` (thêm 3 test, dòng 323-401). File này phản ánh lần đọc 2 |
| Nhánh, commit | `feature/waitlist`, HEAD `3422b4a`; thay đổi của CT-01 chưa commit |
| `git status --short` (tóm tắt, lần đọc 2) | Sửa (`M`): `package.json`, `server.js`, `specs/001-waiting-list/plan.md`, `src/db/migrate.js`, `src/db/seed.js`, `src/repositories/doctorRepository.js`, `src/utils/validate.js`. Chưa theo dõi (`??`): `src/repositories/waitingListRepository.js`, `src/routes/waitingList.routes.js`, `src/services/waitingListService.js`, `src/utils/safeError.js`, `tests/run-serial.js`, `tests/waitlist.test.js`, `tests/waitlist.unit.test.js`, `bai-nop/day3/activity1-development/`, `doc/specs/`, `bai-nop/day2/WB2-1-requirement-context.zip` |
| Bước 4 (Code Review) | Chưa đóng tại lần đọc 2 (`review-report.md` chưa có trong thư mục); nếu review tiếp tục sửa mã, đối chiếu lại các mục 2 đến 7 theo dấu vân tay dưới đây |

Dấu vân tay SHA-256 (12 ký tự đầu) của các file đã đọc (lần đọc 2):

| File | SHA-256 |
| --- | --- |
| `src/routes/waitingList.routes.js` | `f659b387615c` |
| `src/services/waitingListService.js` | `d1dcc0923e44` |
| `src/repositories/waitingListRepository.js` | `55e1b8ebbdaf` |
| `src/repositories/doctorRepository.js` | `06c4ed0a321e` |
| `src/utils/validate.js` | `615bb160e75d` |
| `src/utils/safeError.js` | `4c036b04793c` |
| `src/db/migrate.js` | `0cdab29cc31e` |
| `src/db/seed.js` | `e3b6c1ffbb8d` |
| `server.js` | `4355819f3009` |
| `tests/waitlist.test.js` | `d20cb44ae21f` |
| `tests/waitlist.unit.test.js` | `68d84c859657` |
| `tests/run-serial.js` | `75c70c93d19c` |

## 1. Tổng quan

| ID | Method | Đường dẫn đầy đủ | Vai trò | Thành công | Route | Service | Story, FR |
| --- | --- | --- | --- | :---: | --- | --- | --- |
| API-01 | POST | `/api/waiting-list` | staff | 201 | `waitingList.routes.js:10-23` | `addEntry` (`waitingListService.js:66-85`) | US-01; FR-001 đến FR-004 |
| API-02 | GET | `/api/waiting-list` | staff | 200 | `waitingList.routes.js:26-38` | `listEntries` (`waitingListService.js:96-109`) | US-01, US-05 (phần không có đề xuất); FR-022 |

- **Base path**: `/api`. Router được gắn bằng `app.use("/api", waitingListRoutes)` (`server.js:30`), trước handler
  404 `Không tìm thấy API` (`server.js:32-34`). Máy chủ mặc định `http://localhost:4300` (`PORT`, `server.js:11`;
  `docker-compose.yml` ánh xạ `4300:4300`).
- **Định dạng**: JSON hai chiều. Body được đọc bởi `express.json()` toàn cục (`server.js:15`), nên yêu cầu POST phải
  có header `Content-Type: application/json`; thiếu header này thì body được coi là rỗng và API-01 trả 400
  `Thiếu patientId` (đọc mã `node_modules/body-parser/lib/types/json.js:112`, `:124`). Thành công `{ "data": ... }`;
  lỗi `{ "error": "<thông báo>" }` do bộ xử lý lỗi chung trả (`server.js:40-44`).
- **Lỗi**: mọi lỗi phát sinh trong router này, kể cả lỗi của `demoAuth` trước khi vào route, đi qua `toSafeError` ở bộ
  xử lý lỗi cấp router (`waitingList.routes.js:40-45`, RV-01): lỗi nghiệp vụ 4xx giữ nguyên, lỗi khác thành 500
  `Lỗi máy chủ`. Lỗi của `express.json()` xảy ra trước router nên không đi qua bộ xử lý này (D3-17).
- CT-01 chỉ thêm hai endpoint trên; 16 endpoint hiện có không đổi (D3-01, D3-04; `server.js` chỉ thêm dòng 9 và 30).
  Cập nhật sau Activity 2: `authService.js` được sửa theo DF-01, DF-04 (D3-27, D3-29): header `X-Demo-User-Id` ngoài
  khoảng integer trả 401 `Tài khoản demo không hợp lệ` thay vì 500 ở API-01, API-02 và 13 endpoint cũ dùng `demoAuth`;
  mọi giá trị khác giữ hành vi cũ (RT-01 đến RT-04, `activity2-qa/test-analysis-report.md`).

## 2. Xác thực và phân quyền

- **Xác thực demo**: header `X-Demo-User-Id: <users.id>` (cơ chế hiện có, HT-BR-02). `demoAuth`
  (`src/middleware/demoAuth.js:3-10`) gọi `authService.authenticateByHeader` (`src/services/authService.js:31-47`).
  Không có token, mật khẩu hay phiên.
- **Phân quyền**: `requireRole("staff")` (`src/middleware/requireRole.js:1-8`) chỉ cho người dùng `role = staff`
  (`waitingList.routes.js:10`, `:26`). Service kiểm tra lại bằng `assertStaff` (`waitingListService.js:15-19`), cùng
  thông báo, để luật không phụ thuộc cách gắn route (BR-14, FR-004).
- **Thứ tự**: 401 (xác thực) -> 403 (vai trò) -> kiểm tra dữ liệu của từng endpoint.

| HTTP | Thông báo (nguyên văn) | Điều kiện | Nguồn | Kiểm chứng |
| :---: | --- | --- | --- | --- |
| 401 | `Thiếu tài khoản demo` | Không gửi header hoặc header rỗng | `contracts/README.md:34-35`; HT-BR-02; `authService.js:32-34` | I-11 |
| 401 | `Tài khoản demo không hợp lệ` | `parseInt` của header không cho số khác 0 (ví dụ `abc`, `0`), hoặc cho số ngoài khoảng integer từ -2147483648 đến 2147483647 (bổ sung khi sửa DF-01, DF-04; D3-27, D3-29; Activity 2) | `authService.js:35-41` | Đọc mã; TS-05, TS-29, RT-01 đến RT-03 (Activity 2) |
| 401 | `Không tìm thấy tài khoản demo` | Mã đọc được nhưng không có người dùng tương ứng | `authService.js:42-45` | Đọc mã |
| 403 | `Không đủ quyền` | Người dùng không phải staff (ví dụ bệnh nhân) | AC-1.7, BR-14, FR-004; `requireRole.js:4` | I-10, U-01, U-13 |
| 500 | `Lỗi máy chủ` | Lỗi không lường trước khi xác thực (ví dụ CSDL mất kết nối lúc tìm người dùng) | FR-025; `waitingList.routes.js:40-45` (RV-01) | `waitlist.test.js:333` (POST và GET) |

Hành vi kế thừa, không sửa trong CT-01: header được đọc bằng `toInt` (`parseInt`), nên `2abc` được hiểu là người
dùng 2 (HT-GAP-11; áp dụng cho cả 16 endpoint hiện có).

**Dữ liệu demo sau seed** (`src/db/seed.js:23-66`). `patientId` trong body là `patients.id`, không phải `users.id`
(khóa ngoại `waiting_list_entries.patient_id -> patients(id)`, `src/db/migrate.js:58-60`).

| `users.id` (header) | Tên | Vai trò | `patients.id` liên kết |
| ---: | --- | --- | ---: |
| 1 | Nguyễn Minh An | patient | 1 |
| 2 | Điều phối viên Mai | staff | - |
| 3 | Trần Hà Linh | patient | 2 |
| 4 | Lê Quang Huy | patient | 3 |
| 5 | Phạm Thảo Nhi | patient | 4 |
| 6 | Đỗ Hoàng Nam | patient | 5 |
| 7 | Trưởng ca Khánh | staff | - |
| 8 | Lễ tân Lan | staff | - |

| `specializations.id` | Chuyên khoa | Bác sĩ (`doctors.id` tên) |
| ---: | --- | --- |
| 1 | Tim mạch | 1 BS. Phạm Mạnh Hùng; 4 BS. Hoàng Anh Tuấn |
| 2 | Da liễu | 2 BS. Nguyễn Thu Mai |
| 3 | Nhi khoa | 3 BS. Lê Minh Quân |
| 4 | Tai mũi họng | 5 BS. Vũ Ngọc Hà |
| 5 | Cơ xương khớp | 6 BS. Đặng Quốc Bảo |

Seed không tạo mục chờ nào; `resetData()` xóa `waiting_list_entries` và đặt lại bộ đếm mã (`seed.js:3-15`,
`restart identity`), nên sau khi reset danh sách chờ rỗng và mục đầu tiên có `id = 1`.

## 3. Đối tượng Mục chờ (response)

Do `entrySelect` trả về (`waitingListRepository.js:11-33`), dùng chung cho API-01 và API-02.

| Trường | Kiểu | Nguồn dữ liệu | Ghi chú |
| --- | --- | --- | --- |
| `id` | số nguyên | `w.id` (serial) | |
| `patientId` | số nguyên | `w.patient_id` | `patients.id` |
| `patientName` | chuỗi | `patients.name` | D-36 |
| `patientPhone` | chuỗi | `patients.phone` | D-36 |
| `specializationId` | số nguyên | `w.specialization_id` | |
| `specialization` | chuỗi | `specializations.name` | |
| `doctorId` | số nguyên hoặc `null` | `w.doctor_id` | `null` khi không chỉ định bác sĩ |
| `doctorName` | chuỗi hoặc `null` | `doctors.name` (left join) | `null` khi không chỉ định bác sĩ |
| `priority` | chuỗi | `w.priority` | `urgent`, `high` hoặc `normal` |
| `status` | chuỗi | `w.status` | CT-01 chỉ tạo `active` |
| `createdAt` | chuỗi ISO 8601 UTC có mili giây | `w.created_at` (`timestamptz default now()`, `migrate.js:65`) | Thời điểm máy chủ CSDL ghi nhận (BR-04, FR-001); I-01 kiểm định dạng `YYYY-MM-DDTHH:MM:SS.sssZ` |
| `pendingOffer` | luôn `null` | `null as "pendingOffer"` (`waitingListRepository.js:25`) | D3-03: bảng `appointment_offers` (ENT-02) chưa tồn tại trong CT-01 |

Cột `closed_at` của ENT-01 (`migrate.js:66`) không được trả về, giống đối tượng Mục chờ của hợp đồng.

Ví dụ (giá trị `id`, `createdAt` chỉ để minh họa):

```json
{
  "id": 1,
  "patientId": 1,
  "patientName": "Nguyễn Minh An",
  "patientPhone": "0901 000 001",
  "specializationId": 1,
  "specialization": "Tim mạch",
  "doctorId": 4,
  "doctorName": "BS. Hoàng Anh Tuấn",
  "priority": "high",
  "status": "active",
  "createdAt": "2026-12-02T12:30:00.000Z",
  "pendingOffer": null
}
```

## 4. API-01 `POST /api/waiting-list` - Thêm bệnh nhân vào danh sách chờ

**Header**: `X-Demo-User-Id` của một staff; `Content-Type: application/json`.

**Body** (route chỉ đọc đúng bốn trường dưới đây, `waitingList.routes.js:9-18`; trường khác như `id`, `status`,
`createdAt` bị bỏ qua, tránh HT-GAP-07; đọc mã)

| Trường | Kiểu chấp nhận | Bắt buộc | Quy tắc đúng như mã | Nguồn | Kiểm chứng |
| --- | --- | :---: | --- | --- | --- |
| `patientId` | Số nguyên dương: số JSON (`1`) hoặc chuỗi chữ số thập phân (`"1"`) | có | Vắng, `null` hoặc `""` -> 400 `Thiếu patientId`. Không phải số nguyên dương viết đầy đủ (ví dụ `"12abc"`, `1.5`, `0`, `-1`, `"01"`, `true`, số lớn hơn 2147483647) -> 404 `Không tìm thấy bệnh nhân`. Phải tồn tại trong `patients` | FR-003; AC-1.5, AC-1.6; D3-08; `validate.js:12-30`; `waitingListService.js:23-38`, `:47-48` | I-06, I-08, U-02, U-04, U-08; `waitlist.test.js:358` (chuỗi chữ số), `:382` (vượt giới hạn) |
| `specializationId` | Như `patientId` | có | Vắng, `null` hoặc `""` -> 400 `Thiếu specializationId`. Không phải số nguyên dương viết đầy đủ hoặc không tồn tại -> 404 `Không tìm thấy chuyên khoa` | FR-003; AC-1.5, AC-1.6; D3-08; `waitingListService.js:49-53` | I-06, I-08, U-02, U-05; `waitlist.test.js:358`, `:382` |
| `doctorId` | Số nguyên dương như trên, hoặc `null` | không | Vắng, `null` hoặc `""` -> không chỉ định bác sĩ (`doctorId = null`). Giá trị khác không phải số nguyên dương viết đầy đủ (ví dụ `"abc"`, `0`) -> 404 `Không tìm thấy bác sĩ`, không bị đổi âm thầm thành "không chỉ định". Phải tồn tại và thuộc `specializationId`, nếu không -> 400 `Bác sĩ không thuộc chuyên khoa đã chọn` | FR-003; AC-1.2, AC-1.5, AC-1.6; BR-03 (c); D3-08; `waitingListService.js:30-35`, `:54-58` | I-02, I-08, I-09, U-06, U-07, U-08, U-10; `waitlist.test.js:358` (`null`, `""`, chuỗi chữ số), `:382` |
| `priority` | Chuỗi | có | Vắng, `null` hoặc `""` -> 400 `Thiếu priority`. Phải đúng một trong `urgent`, `high`, `normal`: phân biệt hoa thường, không cắt khoảng trắng, không có giá trị mặc định (`"URGENT"`, `" urgent"`, `"low"`, số `1` -> 400 `Mức ưu tiên không hợp lệ`) | FR-001, FR-003; AC-1.5; BR-02; `waitingListService.js:7`, `:26-29` | I-06, I-07, U-02, U-03 |

**Thứ tự kiểm tra** (D3-14; `waitingListService.js:66-85`). Chỉ lỗi đầu tiên được trả về.

1. 401 xác thực, rồi 403 vai trò (mục 2).
2. Thiếu `patientId` -> thiếu `specializationId` -> thiếu `priority` (400).
3. Giá trị `priority` (400).
4. Bệnh nhân tồn tại -> chuyên khoa tồn tại -> bác sĩ tồn tại, nếu có `doctorId` (404). Mã sai định dạng (D3-08) bị
   phát hiện ở bước này, không ở bước 2.
5. Bác sĩ thuộc chuyên khoa (400).
6. Chèn dòng; trùng mục `active` -> 409.

Ví dụ suy từ thứ tự trên (đọc mã, chưa có test nhiều lỗi cùng lúc): thiếu `patientId` và `priority = "low"` -> 400
`Thiếu patientId`; `patientId = "abc"` và `priority = "low"` -> 400 `Mức ưu tiên không hợp lệ`.

**Thành công**: `201 { "data": <Mục chờ> }` với `status = "active"`, `pendingOffer = null`, `createdAt` do máy chủ
ghi; dòng vừa chèn được đọc lại đầy đủ bằng `findDetailedById` (`waitingListRepository.js:56-64`). Kiểm chứng: I-01
(không bác sĩ, `urgent`), I-02 (bác sĩ Tuấn, `high`), U-09, U-10.

- Cùng bệnh nhân ở chuyên khoa khác: 201, giới hạn chỉ áp dụng trong một chuyên khoa (AC-1.3; I-03).
- Thêm mục chờ không gọi Offer Engine, không đổi slot hay lịch hẹn (D3-06, BR-01, BR-13; I-14).

**Trùng lặp và đồng thời** (AC-1.4, FR-002, BR-02, D3-15): chỉ mục duy nhất từng phần
`one_active_entry_per_patient_specialty` trên `(patient_id, specialization_id) where status = 'active'`
(`migrate.js:71-73`) quyết định; service không đọc trước để kiểm tra trùng, chỉ đổi lỗi `23505` của đúng chỉ mục này
thành 409 (`waitingListService.js:61-63`, `:78-84`). Trùng bị chặn dù có hay không chỉ định bác sĩ (I-04); hai yêu cầu
đồng thời cho đúng một 201 và một 409, chỉ còn một mục `active` (I-05; U-11). Lỗi CSDL khác (kể cả `23505` của ràng
buộc khác) không bị đổi thành 409 mà thành 500 `Lỗi máy chủ` (U-12).

**Bảng lỗi đầy đủ của API-01**

| Mã | HTTP | Thông báo (nguyên văn) | Điều kiện | Nguồn | Kiểm chứng |
| --- | :---: | --- | --- | --- | --- |
| E-01 | 401 | `Thiếu tài khoản demo` / `Tài khoản demo không hợp lệ` / `Không tìm thấy tài khoản demo` | Xem mục 2 | `contracts/README.md:34-35`; HT-BR-02 | Đọc mã: cùng middleware `demoAuth` với API-02 (I-11 chỉ gọi API-02) |
| E-02 | 403 | `Không đủ quyền` | Người gọi không phải staff | AC-1.7; BR-14; FR-004 | I-10, U-01 |
| E-03 | 400 | `Thiếu patientId` | `patientId` vắng, `null` hoặc `""` | AC-1.5; FR-003 | I-06, U-02 |
| E-04 | 400 | `Thiếu specializationId` | `specializationId` vắng, `null` hoặc `""` | AC-1.5; FR-003 | I-06, U-02 |
| E-05 | 400 | `Thiếu priority` | `priority` vắng, `null` hoặc `""` | AC-1.5; FR-003 | I-06 (cả `""`), U-02 |
| E-06 | 400 | `Mức ưu tiên không hợp lệ` | `priority` khác đúng ba chuỗi `urgent`, `high`, `normal` | AC-1.5; FR-003 | I-07, U-03 |
| E-07 | 404 | `Không tìm thấy bệnh nhân` | `patientId` không tồn tại hoặc không phải số nguyên dương viết đầy đủ | AC-1.6; FR-003; D3-08 | I-08, U-04, U-08; `waitlist.test.js:382` |
| E-08 | 404 | `Không tìm thấy chuyên khoa` | `specializationId` không tồn tại hoặc không phải số nguyên dương viết đầy đủ | AC-1.6; FR-003; D3-08 | I-08, U-05; `waitlist.test.js:382` |
| E-09 | 404 | `Không tìm thấy bác sĩ` | `doctorId` có giá trị nhưng không tồn tại hoặc không phải số nguyên dương viết đầy đủ | AC-1.6; FR-003; D3-08 | I-08, U-06, U-08; `waitlist.test.js:382` |
| E-10 | 400 | `Bác sĩ không thuộc chuyên khoa đã chọn` | Bác sĩ tồn tại nhưng thuộc chuyên khoa khác `specializationId` | AC-1.6; BR-03 (c) | I-09, U-07 |
| E-11 | 409 | `Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này` | Bệnh nhân đã có mục `active` ở cùng chuyên khoa (có hoặc không bác sĩ), kể cả hai yêu cầu đồng thời | AC-1.4; FR-002; BR-02 (D-20); D3-15 | I-04, I-05, U-11 |
| E-12 | 500 | `Lỗi máy chủ` | Lỗi không lường trước (lỗi CSDL khác, mất kết nối, kể cả trong `demoAuth`); lỗi gốc giữ ở `cause` để ghi log, không lộ thông báo PostgreSQL | FR-025; HT-GAP-06; `safeError.js:8-13`; `waitingList.routes.js:40-45` (RV-01) | `waitlist.test.js:333`, U-12, U-18 |
| E-13 | 400 | Thông báo tiếng Anh của `express.json()` (đã thử tay: `Expected property name or '}' in JSON at position 1`) | Body không phải JSON hợp lệ; bị chặn trước khi tới route | D3-17 (ngoài phạm vi CT-01, lệch FR-025) | `coding-log.md` mục 7; không có test |
| E-14 | 413, 415 | Thông báo tiếng Anh của `express.json()` | Body lớn hơn 100 kB (giới hạn mặc định, `body-parser/lib/types/json.js:56-58`) hoặc charset không hỗ trợ | Cùng loại với D3-17; đã xác nhận D3-24 (2026-12-09): gộp vào D3-17, backlog | Đọc mã thư viện; nguyên văn thông báo chưa thử, QA kiểm ở Activity 2 |

**Tiêu chí**: AC-1.1 đến AC-1.7 (phần "gỡ" của AC-1.7 thuộc API-03, ngoài phạm vi theo D3-04).

## 5. API-02 `GET /api/waiting-list` - Xem danh sách chờ

**Header**: `X-Demo-User-Id` của một staff.

**Query** (đều tùy chọn)

| Tham số | Giá trị | Mặc định | Quy tắc đúng như mã | Nguồn | Kiểm chứng |
| --- | --- | --- | --- | --- | --- |
| `status` | `active`, `fulfilled`, `removed` (chữ thường, khớp đúng) | `active` | Vắng hoặc rỗng (`?status=`) -> `active`. Giá trị khác (ví dụ `pending`, `ACTIVE`) -> 400 `Trạng thái mục chờ không hợp lệ` | FR-022; `contracts/waiting-list.md:76-84`; D3-10, D3-13; `waitingListService.js:87-93` | I-13, U-14, U-15 |
| `specializationId` | Số nguyên dương viết đầy đủ | mọi chuyên khoa | Vắng hoặc rỗng -> không lọc. Hợp lệ -> chỉ mục của chuyên khoa đó; hợp lệ nhưng không tồn tại -> `[]`. Không hợp lệ (ví dụ `abc`, `2abc`, `0`, `-1`) -> 200 với `[]`, không báo lỗi, không truy vấn CSDL | D3-09; `waitingListService.js:99-108` | I-13 (lọc hợp lệ), U-16 (lọc hợp lệ và không hợp lệ), `waitlist.test.js:382` (vượt giới hạn integer) |

**Thứ tự kiểm tra**: 401 -> 403 -> `status` -> `specializationId` (`waitingListService.js:96-109`).

**Thành công**: `200 { "data": [<Mục chờ>, ...] }`; không có mục nào khớp thì `{ "data": [] }`. Không phân trang:
trả mọi mục khớp bộ lọc (đọc mã `waitingListRepository.js:45-53`; hợp đồng cũng không có phân trang).

**Thứ tự sắp xếp** (`waitingListRepository.js:4`, `:8`, `:31`: `order by sp.name collate "vi-x-icu", <hạng ưu tiên>, w.created_at, w.id`,
đều tăng dần; khớp `contracts/waiting-list.md:81-82` và BR-04, D-03):

1. Tên chuyên khoa theo bảng chữ cái tiếng Việt (collation ICU `vi-x-icu`, Human D3-22), không theo collation mặc định
   `en_US.utf8` của CSDL. Ví dụ: `Da liễu`, `Dinh dưỡng`, `Đa khoa`, `Tim mạch` (I-18).
2. Hạng ưu tiên: `urgent` (1) trước `high` (2) trước `normal` (3), tính trong truy vấn, không lưu cột.
3. `createdAt` tăng dần: vào danh sách chờ trước thì đứng trước.
4. `id` tăng dần khi trùng thời điểm.

Kiểm chứng: I-12 (5 mục, thứ tự `[Nam (Da liễu), Linh urgent, An high, Nhi high, Huy normal]`). Thứ tự này áp dụng
cho mọi giá trị `status`.

Trong CT-01, `status=fulfilled` và `status=removed` luôn trả `[]` vì chưa có thao tác nào tạo hai trạng thái này
(API-03 ngoài phạm vi theo D3-04; Offer Engine là task khác theo D3-01); bộ lọc vẫn được giữ theo hợp đồng (D3-13).

**Bảng lỗi đầy đủ của API-02**

| Mã | HTTP | Thông báo (nguyên văn) | Điều kiện | Nguồn | Kiểm chứng |
| --- | :---: | --- | --- | --- | --- |
| E-21 | 401 | `Thiếu tài khoản demo` / `Tài khoản demo không hợp lệ` / `Không tìm thấy tài khoản demo` | Xem mục 2 | `contracts/README.md:34-35`; HT-BR-02 | I-11 (gọi đúng API-02, thông báo đầu); hai thông báo còn lại đọc mã |
| E-22 | 403 | `Không đủ quyền` | Người gọi không phải staff | AC-1.7; BR-14; FR-004 | I-10, U-13 |
| E-23 | 400 | `Trạng thái mục chờ không hợp lệ` | `status` có giá trị khác `active`, `fulfilled`, `removed` | Bảng lỗi API-02 của `contracts/waiting-list.md:84` (chưa có AC; D3-10, MA-04) | I-13, U-15 |
| E-24 | 500 | `Lỗi máy chủ` | Lỗi không lường trước (trong route hoặc `demoAuth`) | FR-025; `safeError.js:8-13`; `waitingList.routes.js:40-45` (RV-01) | `waitlist.test.js:333`, U-18 |

Không có lỗi 404 cho `specializationId` (D3-09).

**Tiêu chí**: AC-1.1 (mục vừa thêm xuất hiện trong danh sách), AC-1.7 (xem). AC-5.1 đến AC-5.3 của hợp đồng cần
`pendingOffer` có giá trị nên chưa đáp ứng trong CT-01 (D3-03, mục 8).

## 6. Hành vi theo quyết định Human

| Quyết định | Hành vi hiện thực | Vị trí mã | Kiểm chứng |
| --- | --- | --- | --- |
| D3-03 | `pendingOffer` luôn `null` ở API-01 và API-02 | `waitingListRepository.js:10`, `:21` | I-01 |
| D3-06 | Thêm mục chờ không gọi Offer Engine, không đổi slot, lịch hẹn | `waitingListService.js:1-4` (không import Engine), `:65-85` | I-14 |
| D3-08 | Mã trong body không phải số nguyên dương viết đầy đủ -> 404 với cùng thông báo "Không tìm thấy ..." như khi không tồn tại; `doctorId` rỗng hoặc `null` = không chỉ định bác sĩ | `validate.js:23-30`; `waitingListService.js:30-44` | I-08, U-08; `waitlist.test.js:358`, `:382` |
| D3-09 | `specializationId` không hợp lệ hoặc không tồn tại ở API-02 -> 200 `[]` | `waitingListService.js:102-104` | U-16; `waitlist.test.js:382` |
| D3-10 | Test của 400 `Trạng thái mục chờ không hợp lệ` trỏ về bảng lỗi API-02 của hợp đồng, chưa có AC (MA-04) | `waitingListService.js:87-93` | I-13, U-15 |
| D3-13 | Giữ bộ lọc `status` `active`, `fulfilled`, `removed` | `waitingListService.js:8`, `:87-93` | I-13, U-15 |
| D3-14 | Thứ tự kiểm tra: thiếu trường -> giá trị `priority` -> tồn tại bệnh nhân, chuyên khoa, bác sĩ -> bác sĩ thuộc chuyên khoa | `waitingListService.js:23-38`, `:47-59`, `:66-69` | Từng nhánh có test (mục 4); thứ tự giữa các nhánh: đọc mã |
| D3-15 | Chống trùng chỉ dựa vào chỉ mục duy nhất từng phần và `23505` -> 409, không đọc trước | `waitingListRepository.js:55-64`; `waitingListService.js:61-63`, `:78-84`; `migrate.js:71-73` | I-04, I-05, U-11, U-12 |
| D3-17 | Body JSON sai cú pháp -> 400 tiếng Anh của `express.json()` (hành vi có sẵn, lệch FR-025), ngoài phạm vi CT-01, backlog | `server.js:15`, `:40-44` (không sửa) | Thử tay ở `coding-log.md` mục 7 |

## 7. Khác biệt so với contract WB-2

**7.1 Không đổi.** Method, đường dẫn, vai trò, tên và kiểu trường của request và response, mã HTTP thành công, và
toàn bộ thông báo lỗi tiếng Việt của API-01, API-02 khớp nguyên văn `contracts/waiting-list.md:45-86` và bảng lỗi
`contracts/README.md:53-56`, `:59-60`, `:63`, `:69`. Không thêm endpoint, không thêm trường.

**7.2 Khác biệt đã được Human chấp nhận** (phải báo cho QA)

| Mã | Hợp đồng WB-2 | Hiện thực CT-01 | Quyết định |
| --- | --- | --- | --- |
| KB-01 | `pendingOffer` là đối tượng đề xuất khi mục có đề xuất `pending` (`contracts/waiting-list.md:25-40`) | Luôn `null`; ENT-02 chưa tồn tại | D3-03 (DV-04); đủ trường ở task CT-08 |
| KB-02 | Lỗi trả `{ "error": "<tiếng Việt>" }` (`contracts/README.md:33`; FR-025) | Body JSON sai cú pháp (và lỗi 413, 415 của `express.json()`) trả thông báo tiếng Anh | D3-17; hành vi có sẵn của cả 16 endpoint, backlog |

**7.3 Làm rõ điểm hợp đồng bỏ ngỏ** (không đổi hợp đồng)

| Mã | Điểm hợp đồng không quy định | Hiện thực CT-01 | Quyết định |
| --- | --- | --- | --- |
| LR-01 | Mã trong body sai định dạng (hợp đồng chỉ quy định cho `:id` trên đường dẫn, `contracts/README.md:37-38`) | 404 "Không tìm thấy ..." tương ứng | D3-08 (A-03) |
| LR-02 | Kiểu "số nguyên" có nhận chuỗi chữ số không | Nhận chuỗi `"1"` như số `1`; không nhận chuỗi `"01"`, `"1.0"`, `" 1"`. Số JSON `1.0` được `JSON.parse` đọc thành `1` nên được nhận (đọc mã). Kiểm chứng chuỗi chữ số: `waitlist.test.js:358` | D3-08 (A-03) |
| LR-03 | `doctorId = ""` | Như không chỉ định bác sĩ (`waitlist.test.js:358`) | D3-08 (A-04) |
| LR-04 | `specializationId` không hợp lệ ở API-02 | 200 `[]` | D3-09 (A-05, DV-06) |
| LR-05 | Thứ tự kiểm tra khi có nhiều lỗi | Như mục 4 | D3-14 (A-06) |
| LR-06 | `?status=` rỗng | Dùng mặc định `active` | Đã xác nhận D3-21 (2026-12-09): giữ mặc định `active`; trước đó thuộc A-05 nhưng D3-09 chỉ nêu phần `specializationId` |

## 8. Ngoài phạm vi CT-01

| Nội dung | Trạng thái trong mã hiện tại | Thuộc task | Căn cứ |
| --- | --- | --- | --- |
| API-03 `POST /api/waiting-list/:id/remove` (US-06, FR-023) và phần "gỡ" của AC-1.7 | Không có route; yêu cầu rơi vào handler 404 `Không tìm thấy API` (`server.js:32-34`; đọc mã) | CT-07 | D3-04 |
| API-04 `GET /api/my-offers`, API-05 `POST /api/offers/:id/accept`, API-06 `POST /api/offers/:id/decline` (`contracts/offers.md`; US-02 đến US-04) | Không có route; 404 `Không tìm thấy API` (đọc mã) | CT-04, CT-06 | D3-01 |
| `pendingOffer` có giá trị (FR-022 phần đề xuất; AC-5.1 đến AC-5.3) và bảng `appointment_offers` (ENT-02) | `pendingOffer` luôn `null`; `migrate.js` chỉ tạo ENT-01 | CT-02, CT-08 | D3-03 |
| Offer Engine, sweeper, biến `OFFER_TTL_MINUTES`, `OFFER_SWEEP_INTERVAL_SECONDS` | Không có trong `src/` | CT-02 đến CT-05 | D3-01, D3-06 |
| AC-1.2 vế "chỉ khung giờ của bác sĩ Tuấn được coi là phù hợp" (lọc ứng viên BR-03 c) | `doctor_id` được ghi đúng; chưa có Engine dùng dữ liệu này | CT-02 | D3-01 |
| Giao diện thêm và xem danh sách chờ | `public/` không đổi | CT-09 | D3-04 |

**Lưu ý cho QA khi kiểm thử API-01, API-02**

- `pendingOffer` luôn `null` là hạn chế đã biết, không phải lỗi (D3-03).
- Thêm mục chờ không xét lại các slot đang trống; bệnh nhân vừa thêm chỉ được xét ở lần kích hoạt kế tiếp khi Offer
  Engine có mặt (D3-06, BR-01, BR-13).
- `npm test` gọi `migrateAndSeed({ reset: true })` nên xóa dữ liệu của CSDL đang dùng (HT-GAP-14); không chạy
  `npm test` trên CSDL có dữ liệu demo cần giữ. Script `test` chạy tuần tự từng file qua `tests/run-serial.js`
  (D3-11).

**Ví dụ curl** (dữ liệu demo ở mục 2; máy chủ đã chạy theo `specs/001-waiting-list/quickstart.md` mục 2)

```bash
API=http://localhost:4300/api
JSON='Content-Type: application/json'

# API-01: staff Mai (users.id 2) thêm bệnh nhân An (patients.id 1) vào Tim mạch (1), bác sĩ Tuấn (4), mức high
curl -s -i -X POST $API/waiting-list -H "$JSON" -H 'X-Demo-User-Id: 2' \
  -d '{"patientId":1,"specializationId":1,"doctorId":4,"priority":"high"}'
# Kỳ vọng: 201, data như ví dụ mục 3 (I-02)

# Gửi lại đúng lệnh trên -> 409 "Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này" (I-04)

# Bác sĩ Mai (2, Da liễu) cho chuyên khoa Tim mạch -> 400 "Bác sĩ không thuộc chuyên khoa đã chọn" (I-09)
curl -s -i -X POST $API/waiting-list -H "$JSON" -H 'X-Demo-User-Id: 2' \
  -d '{"patientId":2,"specializationId":1,"doctorId":2,"priority":"urgent"}'

# Mã sai định dạng -> 404 "Không tìm thấy bệnh nhân" (D3-08, I-08)
curl -s -i -X POST $API/waiting-list -H "$JSON" -H 'X-Demo-User-Id: 2' \
  -d '{"patientId":"12abc","specializationId":1,"priority":"urgent"}'

# Bệnh nhân An (users.id 1) gọi -> 403 "Không đủ quyền" (I-10)
curl -s -i -X POST $API/waiting-list -H "$JSON" -H 'X-Demo-User-Id: 1' \
  -d '{"patientId":1,"specializationId":2,"priority":"normal"}'
```

```bash
# API-02: staff Mai xem danh sách active của mọi chuyên khoa -> 200 (I-01, I-12)
curl -s -i "$API/waiting-list" -H 'X-Demo-User-Id: 2'

# Staff Khánh (users.id 7) lọc Tim mạch -> 200, chỉ mục của chuyên khoa 1 (I-13)
curl -s -i "$API/waiting-list?status=active&specializationId=1" -H 'X-Demo-User-Id: 7'

# status sai -> 400 "Trạng thái mục chờ không hợp lệ" (I-13)
curl -s -i "$API/waiting-list?status=pending" -H 'X-Demo-User-Id: 2'

# specializationId sai định dạng -> 200 {"data":[]} (D3-09, U-16)
curl -s -i "$API/waiting-list?specializationId=abc" -H 'X-Demo-User-Id: 2'

# Không có header -> 401 "Thiếu tài khoản demo" (I-11)
curl -s -i "$API/waiting-list"
```

Các lệnh curl trên chưa được chạy trên máy chủ thật trong lúc lập tài liệu (để không ghi dữ liệu vào CSDL kiểm thử
dùng chung trong lúc Bước 4 có thể đang chạy test); kết quả kỳ vọng lấy từ test API tương ứng, vốn gọi HTTP thật trên cùng mã
nguồn. Chạy lại các lệnh trên máy chủ demo: **Cần xác nhận** (thực hiện ở Activity 2).

## 9. Human checkpoint

Workbook không có danh sách Human Review riêng cho `api-specification.md`; các câu dưới đây lấy từ câu hỏi Human
review của Bước 2 ("AI có đưa ra giả định hoặc thay đổi nào ngoài Development Context không?") và từ mục đích của
Development Package (nguồn ngữ cảnh chính cho QA ở Activity 2).

| Câu hỏi | Kết luận đề xuất | Quyết định và căn cứ |
| --- | --- | --- |
| Đặc tả có mô tả đúng hành vi của mã nguồn CT-01 không? | Đạt tại lần đọc 2 ở mục 0 | Mỗi quy tắc dẫn `file:dòng` và mã test; phạm vi API-01, API-02 theo D3-01. Thay đổi RV-01 của Bước 4 đã được đưa vào (mục 1, 2, 4, 5); nếu Bước 4 tiếp tục sửa mã, đối chiếu lại theo dấu vân tay ở mục 0 |
| Có thay đổi hợp đồng WB-2 nào chưa được Human quyết định không? | Không | Khác biệt KB-01 theo D3-03, KB-02 theo D3-17; điểm bỏ ngỏ LR-01 đến LR-05 theo D3-08, D3-09, D3-14; LR-06 theo D3-21 (đã xác nhận 2026-12-09) |
| Phần ngoài phạm vi đã được nêu rõ để QA không kiểm thử nhầm chưa? | Đạt | Mục 8: API-03 đến API-06, `pendingOffer`, Offer Engine, giao diện (D3-03, D3-04, D3-06) |
| Hạn chế đã biết và hành vi đặc biệt đã được nêu để QA đặt đúng kỳ vọng chưa? | Đạt | D3-03, D3-06, D3-09, D3-17 (mục 6, 7, 8) |
| Còn điểm nào chưa kiểm chứng? | Có, đã đánh dấu | (1) Curl chưa chạy trên máy chủ thật; (2) LR-06 `?status=` rỗng đã chốt theo D3-21; (3) nguyên văn thông báo 413, 415 (E-14, D3-24); (4) thứ tự giữa các nhánh lỗi chỉ đọc mã, chưa có test nhiều lỗi cùng lúc (D3-14 đã chấp nhận thứ tự này) |
