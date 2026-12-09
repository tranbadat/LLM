# WB-3 Activity 1 - Deliverables (trình bày 5 phút)

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 1 - AI-Assisted Development - Deliverables |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Chức năng | Dynamic Appointment Rescheduling & Waiting List Management (MedBook) |
| Đầu vào | Gói đặc tả `doc/specs/waitlist-feature.md` (hợp nhất từ output WB-2, D3-02) |
| Chi tiết | `task-plan.md`, `development-context.md`, `coding-log.md`, `unit-test-report.md`, `review-report.md`, `api-specification.md`, `development-handoff.md` |

Phân biệt hai loại sản phẩm:

- **Artifact của activity** (tài liệu `.md` trong `bai-nop/day3/activity1-development/`): kế hoạch, ngữ cảnh, log, báo cáo, quyết định. Đây là đầu vào và bằng chứng cho việc implement và cho QA ở Activity 2.
- **Implementation** (mã nguồn trong `src/`, `tests/`, nhánh `feature/waitlist`): chỉ hiện thực coding task CT-01. Các task còn lại là backlog cho việc implement toàn bộ dự án (Spec-Kit `/speckit-tasks`, `/speckit-implement`), chưa làm trong workshop.

## 1. Task thực hiện

Feature (US-01 đến US-06, 53 AC, BR-01 đến BR-16) được phân rã thành 10 coding task:

| Task | Nội dung | Story | Độ phức tạp | Phụ thuộc |
| --- | --- | --- | --- | --- |
| **CT-01** | **Thêm và xem danh sách chờ (ENT-01, API-01, API-02)** | **US-01** | **Medium** | **Không** |
| CT-02 | Offer Engine: chọn ứng viên, tạo đề xuất, bảng ENT-02 | US-02 | High | CT-01 |
| CT-03 | Hook sau commit khi hủy lịch hoặc mở lại slot | US-02 | Medium | CT-02 |
| CT-04 | Chấp nhận, từ chối đề xuất; xung đột và đồng thời | US-03, US-04 | High | CT-02 |
| CT-05 | Sweeper xử lý đề xuất hết hạn | US-04 | Medium | CT-02, CT-04 |
| CT-06 | API-04 my-offers | US-02, US-04 | Low | CT-02 |
| CT-07 | API-03 gỡ mục chờ, hủy đề xuất liên quan | US-06 | Medium | CT-01, CT-02, CT-04 |
| CT-08 | Theo dõi đề xuất `pending` trong API-02 | US-05 | Low | CT-01, CT-02, CT-04 |
| CT-09 | Giao diện tối thiểu cho nhân viên và bệnh nhân | US-01 đến US-06 | Medium | CT-01, CT-04, CT-06, CT-07, CT-08 |
| CT-10 | Kiểm thử tích hợp và đồng thời liên story | Toàn bộ | Medium | CT-03, CT-05, CT-07, CT-08 |

Task được chọn: **CT-01** (Human D3-01). Lý do: Must, là gốc phụ thuộc của mọi story khác, kiểm thử độc lập được, có đủ AC về kiểm tra dữ liệu, phân quyền và đồng thời (AC-1.1 đến AC-1.7), vừa thời lượng workshop. Offer Engine (CT-02) có độ phức tạp High và phụ thuộc CT-01.

## 2. Implementation Summary

| Loại | File | Vai trò |
| --- | --- | --- |
| Mới | `src/routes/waitingList.routes.js` | `POST /api/waiting-list`, `GET /api/waiting-list`; `demoAuth` + `requireRole("staff")`; bộ xử lý lỗi an toàn của router |
| Mới | `src/services/waitingListService.js` | Kiểm tra dữ liệu (FR-003), kiểm tra tồn tại bệnh nhân, chuyên khoa, bác sĩ và bác sĩ thuộc chuyên khoa, ánh xạ lỗi 23505 -> 409 (BR-02) |
| Mới | `src/repositories/waitingListRepository.js` | SQL tham số hóa; thứ tự BR-04 (tên chuyên khoa theo bảng chữ cái tiếng Việt, hạng ưu tiên, `created_at`, `id`) |
| Mới | `src/utils/safeError.js` | Lỗi ngoài dự kiến -> 500 `Lỗi máy chủ`, không lộ chi tiết kỹ thuật |
| Sửa | `src/db/migrate.js` | Bảng `waiting_list_entries`, CHECK, chỉ mục duy nhất từng phần `one_active_entry_per_patient_specialty` |
| Sửa | `src/db/seed.js`, `src/utils/validate.js`, `src/repositories/doctorRepository.js`, `server.js` | Truncate bảng mới; `toPositiveInt`; tìm chuyên khoa, bác sĩ theo id; đăng ký router |
| Sửa | `package.json`, mới `tests/run-serial.js` | Chạy các file test tuần tự (D3-11) |
| Mới | `tests/waitlist.unit.test.js`, `tests/waitlist.test.js` | 18 unit test (mock repository) và 18 API test trên DB thật |

Không thêm dependency; 16 endpoint và 14 test hiện có giữ nguyên.

## 3. Verification

**Unit Tests và API Tests**

- `npm test`: 50/50 pass (14 test cũ, 18 unit test, 18 API test); `npm run lint` sạch.
- Mỗi API test gắn mã AC; AC-1.1 đến AC-1.7 đều có test, gồm test hai yêu cầu thêm đồng thời: đúng một 201, một 409, một mục `active`.
- Coverage unit test của `waitingListService.js`: 100% dòng, nhánh, hàm.
- Kiểm tra đột biến: cố ý phá 5 luật trong service, cả 5 đều bị test phát hiện.
- Phát hiện quan trọng khi chạy test: hai file test chạy song song cùng reset một DB gây deadlock (40P01). Nguyên nhân gốc đọc từ log PostgreSQL; sửa bằng runner tuần tự, không xóa hay làm yếu test nào.

**Code Review** (chi tiết trong `review-report.md`): 10 issue, 0 Critical, 1 Major, 9 Minor.

| ID | Mức độ | Vấn đề | Quyết định |
| --- | --- | --- | --- |
| RV-01 | Major | Khi `demoAuth` gặp lỗi ngoài dự kiến (ví dụ mất kết nối DB), API-01 và API-02 trả nguyên văn lỗi kỹ thuật `500 {"error":"connect ECONNREFUSED ..."}`, vi phạm FR-025 | Chấp nhận, đã sửa: mọi lỗi của router đi qua `safeError` -> 500 `Lỗi máy chủ` |
| RV-02 | Minor | Nhánh 500 chưa có test qua HTTP (lý do RV-01 lọt qua) | Điều chỉnh: phủ bằng test hồi quy của RV-01 |
| RV-03 | Minor | Id dạng chuỗi số, `doctorId` là `null` hoặc rỗng chưa có test; 2 đột biến lọt qua 32 test ban đầu | Chấp nhận, đã thêm test |
| RV-04 | Minor | Id vượt giới hạn integer chưa có test; nếu bỏ kiểm tra thì trả 500 thay vì 404 hoặc `[]` | Chấp nhận, đã thêm test |
| RV-05, RV-06 | Minor | Comment cũ còn ghi "Cần xác nhận"; `plan.md` chưa cập nhật theo D3-11, D3-12 | Chấp nhận, đã sửa cả hai |
| RV-07 | Minor | Thêm mục chờ tốn 5 lượt truy vấn DB | Tech debt |
| RV-08, RV-09 | Minor | 16 endpoint cũ còn lộ thông báo PostgreSQL, JSON sai định dạng trả tiếng Anh; API-02 chưa phân trang | Hoãn: cần đổi endpoint cũ hoặc contract |
| RV-10 | Minor | Development Context kỳ vọng SELECT kiểm tra trùng trước khi insert | Từ chối: đã quyết định ở D3-15 |

Sau khi sửa: test hồi quy của RV-01 được viết trước và fail trên code cũ (RED), sau đó 49/49 pass trong 3 lần chạy liên tiếp; 5 đột biến bổ sung (M-06 đến M-10) đều bị test phát hiện.

Sau khi nhóm chọn D3-22 (sắp tên chuyên khoa theo tiếng Việt): test I-18 viết trước và fail trên code cũ ("Đa khoa" đứng sau "Tim mạch"), sau khi thêm `collate "vi-x-icu"` thì 50/50 pass trong 3 lần chạy liên tiếp.

## 4. Human-AI Collaboration

**AI làm tốt**

- Phân rã feature thành 10 task, gán đủ 53 AC và 16 BR cho task, chỉ ra thứ tự phụ thuộc.
- Trích xuất Development Context có `file:line`, đánh dấu 8 câu hỏi "Cần xác nhận" thay vì tự giả định.
- Sinh code đúng convention hiện có (Route -> Service -> Repository, SQL tham số hóa, thông báo tiếng Việt).
- Tìm nguyên nhân gốc deadlock khi chạy test; phát hiện 5 điểm mâu thuẫn giữa các output WB-2 (L-01 đến L-05).

**Human phải điều chỉnh hoặc quyết định**

- Chọn task CT-01 và phạm vi (D3-01, D3-04); dùng gói đặc tả WB-2 vì bản đặc tả kèm workbook không có trong tài liệu (D3-02).
- `pendingOffer` luôn `null` trong CT-01 (D3-03); thêm mục chờ không kích hoạt Offer Engine (D3-06).
- Trả lời 8 câu hỏi mở của Development Context (D3-07 đến D3-14), ví dụ id không phải số nguyên dương -> 404 (D3-08).
- Chống trùng chỉ dựa vào chỉ mục duy nhất, không thêm SELECT kiểm tra trước (D3-15): AI ở Development Context đề xuất kiểm tra trước, nhưng một SELECT không khóa được dòng chưa tồn tại.
- Chấp nhận hoặc từ chối từng issue của Code Review; xếp lỗi JSON sai định dạng (thông báo tiếng Anh, có từ trước) ra ngoài phạm vi CT-01 (D3-17).
- Không theo đề xuất của AI ở D3-22: AI đề xuất ghi nhận thứ tự theo collation mặc định là hạn chế đã biết; nhóm yêu cầu sửa để danh sách chờ sắp tên chuyên khoa theo tiếng Việt (D, Đ, ...). Các đề xuất D3-21, D3-23 đến D3-25 được nhóm đồng ý.

## 5. Quality Gate Decision

Quyết định (HD5-01, nhóm xác nhận ngày 2026-12-09): **PASS - Ready for QA**, với các hạn chế đã biết bàn giao cho QA.

Căn cứ:

- Đúng phạm vi CT-01; AC-1.1 đến AC-1.7 đã hiện thực và có test (phần "gỡ mục chờ" của AC-1.7 chuyển sang CT-07).
- 50/50 test pass, lint sạch, 14 test cũ không đổi.
- Code Review đã thực hiện, issue được chấp nhận đã sửa và có test hồi quy.

Hạn chế QA cần biết:

- `pendingOffer` luôn `null` (D3-03).
- Thêm mục chờ không xét lại các slot đang trống.
- JSON sai định dạng trả thông báo tiếng Anh (D3-17).
- `specializationId` không hợp lệ ở API-02 trả `[]` (D3-09).

Quyết định cuối cùng của Human: xem `development-handoff.md`.
