# Human Decision Register - WB-3 Activity 2

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 2 - Tổng hợp quyết định Human (Bước 1 đến Bước 4) |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-09 |
| Đầu vào | `qa-context.md`, `test-execution-report.md`, `test-analysis-report.md`, `qa-assessment.md` |
| Đầu ra | Danh sách quyết định do AI đề xuất trong Activity 2 và kết quả nhóm xác nhận (đã xác nhận toàn bộ ngày 2026-12-09) |

**Quy ước**

- Mọi quyết định dưới đây do AI đề xuất theo nguyên tắc "AI đề xuất, Human quyết định". Cột **Nhóm xác nhận** để
  trống cho đến khi nhóm ghi `Đồng ý` hoặc `Sửa: <nội dung>`.
- Mã D3-26 đến D3-30 nối tiếp D3-01 đến D3-25 của Activity 1 (`activity1-development/human-decisions.md`).
- Thứ tự đọc: Nhóm A (đã quyết) -> Nhóm B (kết luận QA) -> Nhóm C (phân loại defect) -> Nhóm D (câu hỏi mở) -> Nhóm E
  (câu trả lời Human checkpoint).

## A. Quyết định đã được nhóm đưa ra trong Activity 2

| Mã | Câu hỏi | AI đề xuất | Nhóm quyết định | Đã áp dụng |
| --- | --- | --- | --- | --- |
| D3-26 | Loại kiểm thử cho CT-01 | (a) Integration Testing + API Testing black-box, không E2E | Đồng ý (a) | 13 kịch bản Integration, 17 kịch bản black-box |
| D3-27 | Xử lý DF-01 (header ngoài khoảng integer trả 500 thay vì 401) | (b) ghi Known Issue, sửa ở backlog | **Sửa: chọn (a)**, sửa ngay | `authService.js:35-41`; TS-05, TS-29 RED rồi GREEN |
| D3-28 | Giữ TS-05 trong `npm test` khi DF-01 còn mở | (a) nếu sửa ngay, (b) `todo` nếu đưa vào backlog | (a), theo lựa chọn sửa ngay ở D3-27 | TS-05 là test hồi quy trong `npm test` |
| D3-30 | Thêm test hồi quy cho endpoint cũ dùng `demoAuth` | (a) file test mới, không sửa `tests/api.test.js` | Đồng ý (a) | `tests/auth.unit.test.js`, `tests/auth.regression.test.js` (RT-01 đến RT-04) |
| D3-29 | Xử lý DF-04 (bản sửa DF-01 từ chối nhầm `-2147483648`) | (b) kiểm đúng khoảng integer | Đồng ý (b), sửa trong phạm vi D3-27 | `validate.js` `isPostgresInt`; RT-02, RT-03 RED rồi GREEN |

## B. Kết luận QA (Bước 4)

| Mã | Nội dung | AI đề xuất | Căn cứ | Nhóm xác nhận |
| --- | --- | --- | --- | --- |
| HQA-01 | Mức sẵn sàng của CT-01 | **Ready with Known Risks** | 7/7 AC và BR trong phạm vi đạt; 30/30 kịch bản; `npm test` 69/69 trên `postgres:16-alpine` và `postgres:16`; 0 defect mở; rủi ro còn lại RK-01, RK-04, RK-05, RK-06, RK-08, RK-09 (`qa-assessment.md` mục 4, 6, 8) | Đồng ý |
| RC-01 | Commit bản sửa và mã test QA trên `feature/waitlist` | Điều kiện của HQA-01 | RK-01 | Đồng ý; đã thực hiện: `43e81ba` (fix), `99cdf4b` (test), `327ed12` (docs) |
| RC-02 | Chạy GitHub Actions trên mã commit (đã chạy tương đương trên máy với image `postgres:16`) | Điều kiện của HQA-01 | RK-01, RK-03 | Đồng ý; đã thực hiện: PR #2: GitHub Actions run `48311128000` trên `7667113` đạt 69/69; sau khi merge vào `main` (`804419b`), run `48311339276` đạt 69/69 |
| RC-05, RC-06 | DF-03 ở backlog D3-17; trả lời QQ-01 và câu hỏi migration nâng cấp trước khi triển khai trên dữ liệu thật | Backlog, trước triển khai | RK-04, RK-06, RK-08 | Đồng ý |

## C. Phân loại defect và hành vi bất thường

| Mã | Nội dung | AI đề xuất | Trạng thái | Nhóm xác nhận |
| --- | --- | --- | --- | --- |
| DF-01 | Header `X-Demo-User-Id` ngoài khoảng integer trả 500 thay vì 401 | Defect; Major theo thang của Bước 2 (sửa từ Minor, IC-01), Medium theo thang workbook | Đã sửa (D3-27) | Đồng ý |
| DF-02 | `id` của mục chờ có khoảng trống sau các lần thêm bị từ chối | Anomaly, không sửa | Không áp dụng | Đồng ý |
| DF-03 | Lỗi của `express.json()` trả thông báo tiếng Anh; `charset=utf-16` sai trả 400 | Known Issue (KI-04, D3-17, D3-24), Low | Backlog | Đồng ý |
| DF-04 | Bản sửa DF-01 đổi thông báo ở header `-2147483648` | Anomaly, Low | Đã sửa (D3-29) | Đồng ý |

## D. Câu hỏi mở của QA Context

| Mã | Câu hỏi | Trạng thái | Nhóm xác nhận |
| --- | --- | --- | --- |
| QQ-01 | Có cần đo thời gian phản hồi API-01, API-02, ngưỡng nào | Mở; không kiểm hiệu năng (QS-10) | Đồng ý |
| QQ-02 | Header sai theo cách khác (số ngoài khoảng integer) trả gì | Đã trả lời: 401 theo hợp đồng (D3-27) | Đồng ý |
| QQ-03 | QA có được tạo tiền điều kiện bằng SQL (TS-09 đến TS-12) | Đã áp dụng theo D3-26; cần nhóm xác nhận | Đồng ý |
| QQ-04 | Giảng viên có yêu cầu E2E qua giao diện demo không | Không chọn E2E (D3-26) | Đồng ý |
| QQ-05 | Nguyên văn thông báo 413, 415 | Đã ghi ở `test-execution-report.md` mục 3.3 | Đồng ý |
| QQ-06 | Gói đặc tả không có Use Case riêng | Dùng US-01, AC-1.1 đến AC-1.7, hợp đồng API | Đồng ý |
| QQ-07 | Môi trường triển khai có ICU không | Đã kiểm hai image `postgres:16-alpine`, `postgres:16`; môi trường khác vẫn cần kiểm | Đồng ý |

## E. Câu trả lời Human checkpoint (xác nhận theo khối)

| Khối | Vị trí | Nội dung AI đã điền | Nhóm xác nhận |
| --- | --- | --- | --- |
| HQ1-01 đến HQ1-03 | `qa-context.md` mục 9 | QA Context đủ sáu câu hỏi; phạm vi QS-01 đến QS-07 (có bổ sung RT-01 đến RT-04 theo D3-30); rủi ro ưu tiên QR-01 đến QR-03 | Đồng ý |
| HQ1-04 | `qa-context.md` mục 9 | Chọn Integration + API Testing | Đồng ý (D3-26) |
| HQ2-01 đến HQ2-03, HQ2-05 | `test-execution-report.md` mục 9 | Kịch bản và mã đạt yêu cầu; chạy trên CSDL tạm riêng; kết quả cuối 30/30; chuyển sang Bước 3 | Đồng ý |
| HQ2-04 | `test-execution-report.md` mục 9 | Ghi nhận DF-01 đến DF-03 | DF-01 đã xác nhận qua D3-27; phân loại còn lại ở nhóm C |
| HQ3-01 đến HQ3-04 | `test-analysis-report.md` mục 7 | Phân tích đủ; mức độ và hướng xử lý như nhóm C; đủ điều kiện sang Bước 4 | Đồng ý |
| HQ4-01 đến HQ4-04 | `qa-assessment.md` mục 7 | Đánh giá đủ; chấp nhận rủi ro còn lại; AC đạt 7/7; Ready with Known Risks | Đồng ý |
