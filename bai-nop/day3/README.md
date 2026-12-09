# WB-3 (Day 3): AI-Driven Software Development and Testing & Quality Assurance

| Mục | Nội dung |
| --- | --- |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Chức năng | Dynamic Appointment Rescheduling & Waiting List Management (MedBook) |
| Phạm vi bài nộp | Activity 1 - AI-Assisted Development; Activity 2 - AI-Assisted Software Quality Assurance and Release Readiness |

## 1. Phân biệt artifact của activity và implementation

| Loại | Vị trí | Mục đích | Người dùng tiếp theo |
| --- | --- | --- | --- |
| Đầu vào (từ WB-2) | `doc/specs/waitlist-feature.md` | AI-Ready Specification Package hợp nhất từ output WB-2 (D3-02) | AI Developer, Developer |
| Artifact của activity | `bai-nop/day3/activity1-development/*.md` | Kế hoạch, ngữ cảnh, log, báo cáo, quyết định Human; là đầu vào và bằng chứng cho implement và QA | Developer, QA (Activity 2) |
| Artifact của activity (QA) | `bai-nop/day3/activity2-qa/*.md` | QA Context, báo cáo thực thi, phân tích, đánh giá sẵn sàng, quyết định Human | QA Lead, nhóm, giai đoạn phát hành |
| Implementation | `src/`, `tests/`, nhánh `feature/waitlist` | Mã nguồn của coding task CT-01 và test; Activity 2 thêm mã kiểm thử QA (`tests/waitlist.qa.test.js`, `tests/qa/`, `tests/auth.*.test.js`) và bản sửa DF-01, DF-04 (`authService.js`, `validate.js`) | QA, Code Review |
| Backlog implement | CT-02 đến CT-10 trong `task-plan.md` | Phần còn lại của feature, thực hiện bằng `/speckit-tasks`, `/speckit-implement` (hướng dẫn Phần B, bước 13-25) | Các buổi sau |

## 2. Activity 1 - các bước và file

| Bước | File | Nội dung chính |
| --- | --- | --- |
| 0. Task Planning và Decomposition | `task-plan.md` | 10 coding task CT-01 đến CT-10, phụ thuộc, thứ tự; chọn CT-01 (D3-01) |
| 1. Development Context | `development-context.md` | Task Context của CT-01; 8 câu hỏi Cần xác nhận, đã chốt bằng D3-07 đến D3-14 |
| 2. AI-Assisted Coding | Source Code + `coding-log.md` | Migration ENT-01, repository, service, route API-01, API-02 |
| 3. AI-Assisted Unit Testing | Test source + `unit-test-report.md` | 18 unit test (mock repository), 14 API test; runner tuần tự (D3-11) |
| 4. AI-Assisted Code Review | `review-report.md` | 10 issue (0 Critical, 1 Major, 9 Minor); sửa RV-01, thêm 3 test hồi quy |
| 5. Development Quality Gate | `development-handoff.md` | 6/6 tiêu chí Đạt; PASS - Ready for QA (HD5-01, nhóm đã xác nhận) |
| Development Package | `api-specification.md` | Đặc tả API-01, API-02 đúng như đã hiện thực, bàn giao cho QA |
| Deliverables | `deliverables.md` | Nội dung trình bày 5 phút theo 5 câu hỏi của workbook |

## 3. Activity 2 - các bước và file (`activity2-qa/`)

| Bước | File | Nội dung chính |
| --- | --- | --- |
| 1. QA Context | `qa-context.md` | Phạm vi QS-01 đến QS-11, rủi ro QR-01 đến QR-12; chọn Integration + API Testing, không E2E (D3-26) |
| 2. Test Design & Execution | Test source + `test-execution-report.md` | 30 kịch bản TS-01 đến TS-30; lần đầu 28/30, sau khi sửa DF-01 30/30 |
| 3. Test Analysis | `test-analysis-report.md` | DF-01 đến DF-04, mức độ, nguyên nhân, test hồi quy RT-01 đến RT-05 |
| 4. QA Assessment | `qa-assessment.md` | AI đề xuất Ready with Known Risks (HQA-01) |
| Quyết định | `human-decisions.md` | D3-26 đến D3-30, HQA-01, phân loại defect, câu hỏi mở |
| Deliverables | `deliverables.md`, `deliverables.html` | Trình bày 5 phút theo 4 câu hỏi của workbook |

## 4. Kết quả kiểm chứng

- Cuối Activity 1: `npm test` 50/50 pass (14 test cũ, 18 unit test, 18 API test); `npm run lint`: sạch.
- Cuối Activity 2: `npm test` 69/69 pass (thêm 13 test QA, 3 unit test và 3 test hồi quy của xác thực) trên
  `postgres:16-alpine` và `postgres:16` (image CI), mỗi image 3 lần; black-box 16/16 và 1/1 trên máy chủ thật.
- Không thêm dependency; 14 test hiện có không sửa và vẫn đạt. 16 endpoint hiện có giữ hành vi, trừ ngoại lệ đã duyệt
  ở Activity 2: header `X-Demo-User-Id` ngoài khoảng integer trả 401 thay vì 500 (D3-27, D3-29).
- Mã nguồn CT-01 nằm trên nhánh `feature/waitlist` của repo `medbook`.

## 5. Quyết định Human trong Day 3

D3-01 đến D3-17 (ghi tại `development-context.md` mục 9 và `coding-log.md`), D3-21 đến D3-25 (`human-decisions.md` mục A, nhóm đã xác nhận ngày 2026-12-09; D3-22 nhóm chọn sắp tên chuyên khoa theo tiếng Việt thay cho đề xuất của AI), RD-01 đến RD-10 (quyết định cho từng issue review, `review-report.md`), HD5-01 (Quality Gate, `development-handoff.md`). Các quyết định do AI đề xuất và được nhóm xác nhận. Activity 2: D3-26 đến D3-30 và HQA-01 Ready with Known Risks (`activity2-qa/human-decisions.md`), nhóm đã xác nhận ngày 2026-12-09.

## 6. Việc còn mở

- Backlog: DF-03 cùng hạng mục D3-17 (RC-05); migration nâng cấp và ngưỡng hiệu năng trước khi triển khai (RC-06).
- CT-02 đến CT-10 của `activity1-development/task-plan.md`: ngày 2026-12-09 đã qua bước 13 đến 17 của hướng dẫn
  (`specs/001-waiting-list/tasks.md` 142 task, checklist 34/34, `/speckit-analyze` với finding CRITICAL, HIGH đã xử lý ở
  tài liệu; quyết định D-38 đến D-46; constitution v1.0.1). Việc kế tiếp: T004, rồi `/speckit-implement` đợt 1 (CT-02).
