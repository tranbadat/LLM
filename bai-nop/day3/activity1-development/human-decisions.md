# Human Decision Register - WB-3 Activity 1

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 1 - Tổng hợp quyết định Human (Bước 0 đến Bước 5) |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-09 |
| Đầu vào | `task-plan.md`, `development-context.md`, `coding-log.md`, `unit-test-report.md`, `review-report.md`, `api-specification.md`, `development-handoff.md`, `doc/specs/waitlist-feature.md` |
| Đầu ra | Danh sách mọi quyết định do AI đề xuất và kết quả nhóm xác nhận (đã xác nhận toàn bộ ngày 2026-12-09) trước khi bàn giao sang Activity 2 |

**Quy ước**

- Mọi quyết định dưới đây do AI đề xuất theo nguyên tắc "AI đề xuất, Human quyết định". Cột **Nhóm xác nhận** để
  trống cho đến khi nhóm ghi `Đồng ý` hoặc `Sửa: <nội dung>`.
- Mã D3-18 đến D3-20 đã dùng cho phần giao diện demo trên nhánh `feat/just-demo` (không thuộc bài nộp); quyết định mới
  của lần tổng hợp này bắt đầu từ D3-21 để tránh trùng mã.
- Thứ tự ưu tiên đọc: Nhóm A (điểm còn mở thật sự) -> Nhóm B (Quality Gate) -> Nhóm C (Code Review) -> Nhóm D (quyết
  định đã áp dụng vào mã) -> Nhóm E (câu trả lời Human checkpoint).

## A. Quyết định mới (nhóm đã xác nhận ngày 2026-12-09)

| Mã | Câu hỏi | Phương án | AI đề xuất | Ảnh hưởng nếu chọn khác | Nguồn | Nhóm xác nhận |
| --- | --- | --- | --- | --- | --- | --- |
| D3-21 | `GET /api/waiting-list?status=` (tham số rỗng) xử lý thế nào? | (a) coi như không truyền, dùng mặc định `active`; (b) trả 400 `Trạng thái mục chờ không hợp lệ` | (a), đúng hành vi hiện tại, nhất quán với "mặc định `active`" của hợp đồng API-02 | (b): sửa service và thêm test; không đổi hợp đồng | `api-specification.md` LR-06; `coding-log.md` A-05 | Đồng ý (a) |
| D3-22 | Thứ tự theo tên chuyên khoa phụ thuộc collation `en_US.utf8` của CSDL, có thể khác thứ tự chữ cái tiếng Việt | (a) chấp nhận là hạn chế đã biết; (b) thêm `COLLATE` tiếng Việt vào truy vấn | (a): dữ liệu mẫu không bị ảnh hưởng; (b) phụ thuộc collation có sẵn trong image PostgreSQL | (b): sửa repository, thêm test với tên có dấu | `review-report.md` RR-07; `development-handoff.md` KI-11 | **Sửa: chọn (b)**, sắp xếp theo tiếng Việt. Đã áp dụng: `order by sp.name collate "vi-x-icu"` trong `waitingListRepository.js`; test hồi quy I-18; 50/50 test pass (chi tiết mục H) |
| D3-23 | Unit test U-09, U-10 (dữ liệu ghi xuống repository), U-15, U-16 (số lần truy vấn) gắn với cách gọi repository | (a) chấp nhận: đây là đầu ra quan sát được ở ranh giới unit; (b) thay bằng test API tương đương | (a): API test I-01 đến I-17 đã phủ hành vi ngoài; giữ unit test để bắt lỗi sớm | (b): viết lại 4 unit test | `unit-test-report.md` HC3-03 | Đồng ý (a) |
| D3-24 | Body lớn hơn 100 kB hoặc charset không hỗ trợ trả 413, 415 với thông báo tiếng Anh của `express.json()` | (a) gộp vào D3-17 (hành vi có sẵn của cả 16 endpoint, backlog); (b) xử lý riêng cho API-01 | (a): cùng nguyên nhân và cùng cách xử lý với JSON sai cú pháp | (b): đổi middleware cho router mới, lệch hành vi với endpoint cũ | `api-specification.md` E-14 | Đồng ý (a) |
| D3-25 | 12 tiêu chí Handoff Checklist (H-01 đến H-12) của gói đặc tả do AI suy ra vì workbook không liệt kê | (a) chấp nhận danh sách H-01 đến H-12; (b) thay bằng danh sách của giảng viên nếu có | (a); khi xác nhận, H-12 chuyển "Đạt" | (b): chấm lại mục 9 của gói đặc tả | `doc/specs/waitlist-feature.md` mục 9 | Đồng ý (a); H-12 đã chuyển "Đạt" |

## B. Quality Gate (Bước 5) (nhóm đã xác nhận ngày 2026-12-09)

| Mã | Nội dung | AI đề xuất | Căn cứ | Nhóm xác nhận |
| --- | --- | --- | --- | --- |
| HD5-01 | Kết luận bàn giao CT-01 sang QA | **PASS - Ready for QA** | 6/6 tiêu chí QG-1 đến QG-6 đạt; 0 Critical; Major RV-01 đã sửa; 50/50 test, lint sạch; Known Issues KI-01 đến KI-14 (KI-11 đã đóng theo D3-22) (`development-handoff.md` mục 2, 7) | Đồng ý |

## C. Quyết định cho từng issue Code Review (Bước 4) (nhóm đã xác nhận ngày 2026-12-09)

| Mã | Issue | Mức độ | AI đề xuất | Trạng thái | Nhóm xác nhận |
| --- | --- | --- | --- | --- | --- |
| RD-01 | RV-01: lỗi trong `demoAuth` làm lộ thông báo kỹ thuật (`connect ECONNREFUSED ...`) | Major | Accept | Đã sửa, có test hồi quy I-15 | Đồng ý |
| RD-02 | RV-02: nhánh 500 chưa có test qua HTTP | Minor | Adjust: phủ bằng I-15, không thêm unit test riêng | Đã sửa | Đồng ý |
| RD-03 | RV-03: id dạng chuỗi số, `doctorId` rỗng hoặc `null` chưa có test | Minor | Accept | Đã thêm I-16 | Đồng ý |
| RD-04 | RV-04: id vượt giới hạn integer chưa có test | Minor | Accept | Đã thêm I-17 | Đồng ý |
| RD-05 | RV-05: chú thích cũ còn ghi "Cần xác nhận" | Minor | Accept | Đã sửa | Đồng ý |
| RD-06 | RV-06: `plan.md` chưa theo D3-11, D3-12 | Minor | Accept | Đã sửa cả hai (dòng D3-11 bổ sung 2026-12-09) | Đồng ý |
| RD-07 | RV-07: thêm mục chờ tốn 5 lượt truy vấn | Minor | Tech debt | Không sửa, ghi backlog | Đồng ý |
| RD-08 | RV-08: 16 endpoint cũ lộ thông báo PostgreSQL; JSON sai cú pháp trả tiếng Anh | Minor | Defer (sửa sẽ đổi endpoint cũ, Nguyên tắc I) | Backlog, báo QA | Đồng ý |
| RD-09 | RV-09: API-02 chưa phân trang | Minor | Defer (cần đổi hợp đồng trước) | Backlog | Đồng ý |
| RD-10 | RV-10: kiểm tra trùng bằng SELECT trước khi insert | Minor | Reject (theo D3-15) | Không sửa | Đồng ý |

## D. Quyết định đã áp dụng vào mã và tài liệu (nhóm đã xác nhận ngày 2026-12-09)

| Mã | Nội dung | Bước | Nhóm xác nhận |
| --- | --- | --- | --- |
| D3-01 | Chọn coding task CT-01 "Thêm và xem danh sách chờ" (US-01; API-01, API-02; ENT-01) | 0 | Đồng ý |
| D3-02 | Đầu vào là gói đặc tả WB-2, hợp nhất tại `doc/specs/waitlist-feature.md` (bản đặc tả kèm workbook không có trong tài liệu) | 0 | Đồng ý |
| D3-03 | `pendingOffer` của API-02 luôn `null` trong CT-01; bảng `appointment_offers` thuộc CT-02 | 0 | Đồng ý |
| D3-04 | API-03 (gỡ mục chờ) và giao diện nằm ngoài CT-01 | 0 | Đồng ý |
| D3-05 | Unit test với repository giả lập cho service, cộng test API với CSDL thật cho AC-1.1 đến AC-1.7 | 0 | Đồng ý |
| D3-06 | Thêm mục chờ không kích hoạt Offer Engine (BR-01, BR-13) | 0 | Đồng ý |
| D3-07 | Vị trí kiểm tra tồn tại: `waitingListRepository.findPatientById`, `doctorRepository.findSpecializationById`, `findDoctorById` | 1 | Đồng ý |
| D3-08 | Mã trong body không phải số nguyên dương trả 404 "Không tìm thấy ..."; `doctorId` rỗng hoặc `null` là không chỉ định bác sĩ | 1 | Đồng ý |
| D3-09 | `specializationId` không hợp lệ ở API-02 trả 200 với `[]` | 1 | Đồng ý |
| D3-10 | Test của 400 `Trạng thái mục chờ không hợp lệ` trỏ về hợp đồng API-02 (chưa có AC; MA-04 ở backlog) | 1 | Đồng ý |
| D3-11 | `npm test` chạy tuần tự từng file bằng `tests/run-serial.js` (nguyên nhân gốc: bế tắc 40P01 khi hai file cùng reset CSDL) | 1 | Đồng ý |
| D3-12 | `plan.md` cho phép unit test có mock cho service; test tích hợp với CSDL thật vẫn bắt buộc | 1 | Đồng ý |
| D3-13 | Giữ bộ lọc `status` `active`, `fulfilled`, `removed` của API-02 | 1 | Đồng ý |
| D3-14 | Thứ tự kiểm tra: thiếu trường -> `priority` -> tồn tại bệnh nhân, chuyên khoa, bác sĩ -> bác sĩ thuộc chuyên khoa | 1 | Đồng ý |
| D3-15 | Chống trùng chỉ bằng chỉ mục duy nhất từng phần và `23505` -> 409, không SELECT kiểm tra trước | 1 | Đồng ý |
| D3-16 | Mở rộng `doctorRepository.js`, `validate.js` là tái sử dụng module hiện có | 1 | Đồng ý |
| D3-17 | Body JSON sai cú pháp trả 400 tiếng Anh của `express.json()`: ngoài phạm vi CT-01, Known Issue, backlog | 1 | Đồng ý |

## E. Câu trả lời Human checkpoint (nhóm đã xác nhận theo khối ngày 2026-12-09)

| Khối | Vị trí | Nội dung AI đã điền | Nhóm xác nhận |
| --- | --- | --- | --- |
| HC0, HC1 | `task-plan.md` mục 7; `development-context.md` mục 10 | Phân rã task hợp lý, CT-01 vừa thời lượng; Task Context đúng phạm vi, Q1 đến Q8 đã chốt | Đồng ý |
| HC2-01 đến HC2-05 | `coding-log.md` mục 9 | CT-01 hiện thực đủ trong phạm vi; tái sử dụng đúng; sẵn sàng sang Unit Testing | Đồng ý |
| HC3-01 đến HC3-05 | `unit-test-report.md` mục 8 | Test kiểm hành vi; BR quan trọng đã phủ; trường hợp chưa test đã ghi | Đồng ý |
| HC4-01 đến HC4-09 | `review-report.md` mục 11 | Phát hiện giá trị nhất là RV-01; đề xuất không phù hợp là RV-10; sẵn sàng bàn giao QA | Đồng ý |
| HC5-01 đến HC5-07 | `development-handoff.md` mục 9 | Đúng phạm vi, BR/AC đã hiện thực, test đạt, review xong, không còn Critical, đồng ý PASS | Đồng ý |

## F. Không cần quyết định ở Activity 1 (điểm mở từ WB-2, thuộc task sau)

| Mã | Nội dung | Task bị ảnh hưởng | Thời điểm cần quyết |
| --- | --- | --- | --- |
| MB-01, MB-03 | BR-03 (e) áp theo bệnh nhân hay mục chờ; đề xuất `superseded` có loại bệnh nhân khỏi lần xét sau không | CT-02 | Trước khi hiện thực Offer Engine |
| MB-02 | Mục chờ chỉ định bác sĩ khi bác sĩ không còn slot | CT-02 | Trước CT-02 |
| IS-02, MR-02 | Khoảng hợp lệ của `OFFER_SWEEP_INTERVAL_SECONDS` (5 đến 60 hay 5 đến 30) | CT-05 | Trước CT-05 |
| RSK-21 | US-06 có nằm trong phạm vi hiện thực không | CT-07, CT-09 | Trước `/speckit-tasks` |
| MA-03 đến MA-08 | AC còn thiếu (khởi động lại, lỗi API-02, API-03, API-06, đổi giờ slot, chấp nhận cùng lúc gỡ) | CT-05, CT-07, CT-10 | Trước khi viết test tương ứng |
| Thẻ đề xuất | Bố cục thẻ đề xuất phía bệnh nhân | CT-09 | Trước CT-09 |
| IS-03 | Thời điểm soạn ADR-008 cho `src/engine/` | CT-02 | Trước CT-02 |

## G. Việc đã hoàn tất trong lần tổng hợp này (không cần quyết định)

- Bổ sung dòng D3-11 (runner tuần tự) vào `specs/001-waiting-list/plan.md` (đóng RV-06).
- Đồng bộ trạng thái RV-06 trong `review-report.md`, `deliverables.md`, `deliverables.html`.
- Ghi nhận mã đã commit trên `feature/waitlist` (`98b5acd`, `58a7ff4`, `1a70dc9`) trong `development-handoff.md`.
- Thay các điểm "Cần xác nhận" còn lại (LR-06, RR-07, KI-11, HC3-03, H-12) bằng mã quyết định đề xuất D3-21 đến D3-25.
- Ghi kết quả nhóm xác nhận D3-21 đến D3-25 vào các tài liệu liên quan (mục H).

## H. Áp dụng D3-22 (thứ tự tên chuyên khoa theo tiếng Việt)

| Mục | Nội dung |
| --- | --- |
| Căn cứ kỹ thuật | Image `postgres:16-alpine` có sẵn collation ICU `vi-x-icu` và `vi-VN-x-icu` (`pg_collation`). Collation mặc định `en_US.utf8` của CSDL xếp tên theo mã byte: "Đa khoa" đứng sau "Tim mạch", "Ánh", "Âm", "Ăn" đứng sau "Ung" |
| Thay đổi mã | `src/repositories/waitingListRepository.js`: hằng `VIETNAMESE_COLLATION`; mệnh đề `order by sp.name collate "vi-x-icu", <hạng ưu tiên>, w.created_at, w.id`. Các khóa sắp xếp phụ (BR-04) giữ nguyên |
| Phạm vi | Chỉ danh sách chờ (API-02 và phản hồi của API-01 dùng chung câu SELECT). 16 endpoint và 14 test hiện có không đổi (Nguyên tắc I); không thêm dependency; không đổi hợp đồng API (hợp đồng chỉ nêu "theo tên chuyên khoa") |
| Test | I-18 `D3-22 BR-04 API-02 orders specialization names by Vietnamese collation` (`tests/waitlist.test.js:405`): thêm chuyên khoa "Đa khoa", "Dinh dưỡng" và kỳ vọng thứ tự Da liễu, Dinh dưỡng, Đa khoa, Tim mạch |
| RED | Trước khi sửa: `tests 50`, `pass 49`, `fail 1`; I-18 nhận Da liễu, Dinh dưỡng, Tim mạch, Đa khoa |
| GREEN | Sau khi sửa: `tests 50`, `pass 50`, `fail 0`; `npm run lint` sạch. Chạy trên CSDL tạm `medbook_test` (đã xóa sau khi chạy) để không xóa dữ liệu của CSDL `medbook` đang dùng cho ứng dụng |
| Rủi ro còn lại | Truy vấn cần PostgreSQL có ICU. Nếu triển khai trên CSDL không có `vi-x-icu`, API-01 và API-02 trả 500 `Lỗi máy chủ`. Môi trường hiện tại (Docker `postgres:16-alpine`) đáp ứng; ghi vào KI-11 để QA kiểm tra môi trường |
