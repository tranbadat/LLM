# Deliverables - WB-3 Activity 2: AI-Assisted Software Quality Assurance and Release Readiness

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 2 - Trình bày kết quả (5 phút) |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-09 |
| Feature | MedBook - Dynamic Appointment Rescheduling & Waiting List Management; phạm vi kiểm thử: CT-01 "Thêm và xem danh sách chờ" (US-01; API-01, API-02; ENT-01) |
| Nguồn | `qa-context.md`, `test-execution-report.md`, `test-analysis-report.md`, `qa-assessment.md`, `human-decisions.md` |
| Bản trình chiếu | `deliverables.html` |

## 1. QA Strategy

Nhóm chọn **Integration Testing** và **API Testing black-box**, không chọn End-to-End Testing (D3-26).

| Loại | Mã nguồn kiểm thử | Kịch bản | Lý do chọn (rủi ro của QA Context) |
| --- | --- | --- | --- |
| Integration Testing (API + PostgreSQL thật) | `tests/waitlist.qa.test.js`, chạy trong `npm test` | TS-01 đến TS-13 | Rủi ro nằm ở tầng CSDL: chống trùng khi đồng thời (QR-01, 10 yêu cầu cùng lúc), thứ tự hàng chờ (QR-02), ràng buộc ENT-01, thêm lại sau khi mục đã đóng, dữ liệu sau khởi động lại |
| API Testing black-box trên máy chủ thật | `tests/qa/waitlist-api-smoke.js` | TS-14 đến TS-30 | Activity 1 chưa chạy ví dụ curl trên tiến trình máy chủ thật; cần kiểm migration từ CSDL trống, collation ICU, bộ đọc JSON (413, 415), khởi động lại |
| Test hồi quy cho endpoint cũ (D3-30) | `tests/auth.unit.test.js`, `tests/auth.regression.test.js` | RT-01 đến RT-04 | Bản sửa DF-01 chạm mã xác thực dùng chung của 13 endpoint cũ |

- Không chọn E2E: CT-01 không có giao diện (D3-04); giao diện demo trên nhánh `feat/just-demo` không thuộc bài nộp.
- Kịch bản QA không lặp lại 50 test của nhóm phát triển mà phủ các khoảng trống Activity 1 để lại.
- Chỉ dùng `node:test`, `node:assert`, `fetch`; không thêm dependency. Mọi lần chạy dùng CSDL tạm riêng.

## 2. QA Findings

| Mã | Phát hiện | Mức (workbook) | Kết quả |
| --- | --- | --- | --- |
| DF-01 | Header `X-Demo-User-Id` ngoài khoảng integer (ví dụ `2147483648`) làm API-01, API-02 trả 500 thay vì 401; nguyên nhân ở mã xác thực có từ baseline (`authService.js`), PostgreSQL báo `22003` | Medium | Đã sửa (D3-27); TS-05, TS-29 RED rồi GREEN |
| DF-04 | Bản sửa DF-01 dùng `Math.abs` nên từ chối nhầm `-2147483648` (giá trị integer hợp lệ), đổi thông báo của endpoint cũ | Low | Phát hiện ở Bước 3 khi đọc lại bản sửa; đã sửa (D3-29); RT-02, RT-03 RED rồi GREEN |
| DF-03 | Lỗi của `express.json()` trả thông báo tiếng Anh; đã ghi nguyên văn 400, 413, 415 | Low | Known Issue đã chấp nhận (D3-17, D3-24), backlog |
| DF-02 | `id` có khoảng trống sau các lần thêm bị từ chối (sequence không quay lui) | Không áp dụng | Anomaly, không trái tài liệu |

Kết quả đã xác minh:

- Lần chạy đầu 28/30 kịch bản đạt; sau khi sửa: **30/30**.
- `npm test` **69/69** trong 3 lần trên `postgres:16-alpine` và 3 lần trên `postgres:16` (image của CI).
- Black-box 16/16 và 1/1 sau khi khởi động lại.
- 10 yêu cầu thêm đồng thời chỉ tạo đúng một mục chờ.
- Mục đã `removed` hoặc `fulfilled` không chặn mục mới.
- Dữ liệu và luật chống trùng giữ nguyên sau khi khởi động lại.
- Collation `vi-x-icu` có trên cả hai image.

## 3. Human-AI Collaboration

**AI hỗ trợ tốt nhất ở Bước 2 và Bước 3:**

- Thiết kế 30 kịch bản phủ khoảng trống của test phát triển.
- Sinh mã kiểm thử và chạy trên CSDL tạm, máy chủ thật.
- Tìm nguyên nhân DF-01 từ log máy chủ (`22003`).
- Một agent độc lập ở Bước 3 đọc lại bản sửa và phát hiện DF-04 ở giá trị biên.
- Phân tích ảnh hưởng lên 13 endpoint cũ và chỉ ra 5 điểm không nhất quán giữa các tài liệu (IC-01 đến IC-05).

**Human quyết định:**

| Mã | Quyết định |
| --- | --- |
| D3-26 | Chọn Integration + API Testing, không E2E |
| D3-27 | Sửa DF-01 ngay. AI đề xuất ghi Known Issue và sửa ở backlog; nhóm chọn sửa ngay |
| D3-28 | Giữ TS-05 trong `npm test` làm test hồi quy |
| D3-30 | Thêm test hồi quy cho endpoint cũ, dù QA Context ban đầu chỉ giới hạn ở CT-01 |
| HQA-01 | Quyết định cuối cùng về mức sẵn sàng (mục 4) |

## 4. QA Assessment

Khuyến nghị của AI (HQA-01): **Ready with Known Risks**.

| Căn cứ | Bằng chứng |
| --- | --- |
| AC-1.1 đến AC-1.7 (phần CT-01) và BR-02, BR-03 c, BR-04, BR-14 | Đã xác minh ở cả hai mức kiểm thử |
| Defect | 0 defect mở; DF-01, DF-04 đã sửa và có test hồi quy |
| Độ ổn định | `npm test` 69/69 trên hai image PostgreSQL; black-box 16/16 |

**Vì sao chưa phải Ready for Next Stage:**

- Bản sửa chạm mã xác thực dùng chung và được làm sau Quality Gate của Activity 1. Bản sửa đã được commit và GitHub Actions đạt 69/69 trên mã commit (RC-01, RC-02).
- Migration nâng cấp trên CSDL đã có dữ liệu chưa được kiểm (RK-04).
- Chưa có ngưỡng hiệu năng (RK-08).
- Known Issue đã chấp nhận vẫn còn:
  - thông báo tiếng Anh của bộ đọc JSON (DF-03);
  - `pendingOffer` luôn `null` cho tới khi có Offer Engine (KI-01).

**Vì sao không phải Not Ready:**

- Không có AC hay BR trong phạm vi bị hỏng.
- Mọi kịch bản đều đạt trên máy chủ thật với CSDL mới.
- Rủi ro còn lại ở mức Thấp hoặc Trung bình và đã được ghi nhận.

**Quyết định cuối cùng:** HQA-01 **Ready with Known Risks**, nhóm đã xác nhận ngày 2026-12-09 (`human-decisions.md`).
