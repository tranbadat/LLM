# WB-3 (Day 3): AI-Driven Software Development and Testing & Quality Assurance

| Mục | Nội dung |
| --- | --- |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Chức năng | Dynamic Appointment Rescheduling & Waiting List Management (MedBook) |
| Phạm vi bài nộp | Activity 1 - AI-Assisted Development (Activity 2 - QA thực hiện sau) |

## 1. Phân biệt artifact của activity và implementation

| Loại | Vị trí | Mục đích | Người dùng tiếp theo |
| --- | --- | --- | --- |
| Đầu vào (từ WB-2) | `doc/specs/waitlist-feature.md` | AI-Ready Specification Package hợp nhất từ output WB-2 (D3-02) | AI Developer, Developer |
| Artifact của activity | `bai-nop/day3/activity1-development/*.md` | Kế hoạch, ngữ cảnh, log, báo cáo, quyết định Human; là đầu vào và bằng chứng cho implement và QA | Developer, QA (Activity 2) |
| Implementation | `src/`, `tests/`, nhánh `feature/waitlist` | Mã nguồn của coding task CT-01 và test | QA, Code Review |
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

## 3. Kết quả kiểm chứng

- `npm test`: 50/50 pass (14 test cũ, 18 unit test, 18 API test); `npm run lint`: sạch.
- Không thêm dependency; 16 endpoint và 14 test hiện có không đổi hành vi.
- Mã nguồn CT-01 nằm trên nhánh `feature/waitlist` của repo `medbook`.

## 4. Quyết định Human trong Day 3

D3-01 đến D3-17 (ghi tại `development-context.md` mục 9 và `coding-log.md`), D3-21 đến D3-25 (`human-decisions.md` mục A, nhóm đã xác nhận ngày 2026-12-09; D3-22 nhóm chọn sắp tên chuyên khoa theo tiếng Việt thay cho đề xuất của AI), RD-01 đến RD-10 (quyết định cho từng issue review, `review-report.md`), HD5-01 (Quality Gate, `development-handoff.md`). Các quyết định do AI đề xuất và được nhóm xác nhận.

## 5. Việc còn mở

- Activity 2 (QA): `qa-context.md`, `test-execution-report.md`, `test-analysis-report.md`, `qa-assessment.md` dùng Development Package ở trên làm đầu vào.
