# WB-3 (Day 3): AI-Driven Software Development and Testing & Quality Assurance

| Mục | Nội dung |
| --- | --- |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-02 |
| Chức năng | Dynamic Appointment Rescheduling & Waiting List Management (MedBook) |
| Phạm vi bài nộp | Activity 1 - AI-Assisted Development; Activity 2 - AI-Assisted Software Quality Assurance and Release Readiness; Phần B của hướng dẫn Spec-Kit (bước 13 đến 25, 2026-12-09 đến 2026-12-15) |

## 1. Phân biệt artifact của activity và implementation

| Loại | Vị trí | Mục đích | Người dùng tiếp theo |
| --- | --- | --- | --- |
| Đầu vào (từ WB-2) | `doc/specs/waitlist-feature.md` | AI-Ready Specification Package hợp nhất từ output WB-2 (D3-02) | AI Developer, Developer |
| Artifact của activity | `bai-nop/day3/activity1-development/*.md` | Kế hoạch, ngữ cảnh, log, báo cáo, quyết định Human; là đầu vào và bằng chứng cho implement và QA | Developer, QA (Activity 2) |
| Artifact của activity (QA) | `bai-nop/day3/activity2-qa/*.md` | QA Context, báo cáo thực thi, phân tích, đánh giá sẵn sàng, quyết định Human | QA Lead, nhóm, giai đoạn phát hành |
| Implementation | `src/`, `tests/`, nhánh `feature/waitlist` | Mã nguồn của coding task CT-01 và test; Activity 2 thêm mã kiểm thử QA (`tests/waitlist.qa.test.js`, `tests/qa/`, `tests/auth.*.test.js`) và bản sửa DF-01, DF-04 (`authService.js`, `validate.js`) | QA, Code Review |
| Phần B Spec-Kit | `specs/001-waiting-list/tasks.md`, nhánh `feature/waitlist-offer-engine`, `bai-nop/day3/01-development-package.md`, `03-testing-package.md`, `04-code-review-report.md` | CT-02 đến CT-10 của `task-plan.md`, hiện thực bằng `/speckit-tasks`, `/speckit-analyze`, `/speckit-implement`, `/speckit-converge` (mục 6) | QA, Code Review, Day 4 |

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

Phần B (Spec-Kit): D-38 đến D-46 (bước 17, 2026-12-09), D-47 đến D-54 (các checkpoint của đợt implement, 2026-12-09 đến
2026-12-10), ghi ở mục Clarifications của `specs/001-waiting-list/spec.md`; quyết định ở các Human checkpoint T042,
T082, T119, T131, T140, T141 và Phase 15 ghi ngay tại dòng task trong `tasks.md`; quyết định FIX NOW, TECH DEBT của
bước 23 ở `04-code-review-report.md` mục 8; quyết định sửa P-1 (2026-12-15) ở `tasks.md` ghi chú dưới T131.

## 6. Phần B: Spec-Kit, bước 13 đến 25

Tài liệu nộp của phần này: `01-development-package.md` (API mới, quyết định hiện thực, file đã thêm và sửa, cách
chạy), `03-testing-package.md` (bước 22), `04-code-review-report.md` (bước 23). Không có `02-...`: hướng dẫn không
yêu cầu file này trong Phần B.

### 6.1 Checklist cuối ngày theo hướng dẫn

Tiêu chí lấy từ dòng "Kiểm tra" của từng bước trong `HUONG-DAN-DAY-DU.md`. Kết quả ghi bằng chữ "Đạt", "Chưa đạt"
thay cho ký hiệu, theo quy ước trình bày của bài nộp.

| Bước | Tiêu chí kiểm tra | Kết quả | Dẫn chứng |
| --- | --- | --- | --- |
| 13. Tasks | Mỗi story có nhóm task; mỗi task có đường dẫn file | Đạt | `tasks.md` Phase 3 đến 11 theo US-01 đến US-06; commit `367d2c0` |
| 14. Analyze | Đọc báo cáo; CRITICAL phải sửa trước khi implement | Đạt | Finding CRITICAL, HIGH xử lý ở tài liệu trước T004 (commit `367d2c0`) |
| 15. Sửa finding | Hết CRITICAL | Đạt | Như trên; chạy lại ngày 2026-12-15 sau Phase 15: 0 CRITICAL, HIGH C1 ghi ở `plan.md` Complexity Tracking, lệch tài liệu đã sửa (`tasks.md` ghi chú sau Phase 15) |
| 16. Duyệt checklist | Biết mục nào cần Human quyết | Đạt | `checklists/offer-engine.md` 34/34, `checklists/requirements.md` 16/16 |
| 17. Quyết định Human | Checklist đều `[x]` | Đạt | D-38 đến D-46 trong `spec.md`; không còn mục `[ ]` |
| 18. Implement đợt 1 | Đọc `git diff`; `npm test`, `npm run lint` | Đạt | CT-02, commit `cc52e72`: 124/124 hai lượt, lint sạch; checkpoint T042 |
| 19. Test và nguyên nhân gốc | 14 test cũ và test mới đều xanh | Đạt | `git diff 7667113 -- tests/api.test.js` rỗng; bế tắc `40P01` thật của Engine tìm ra và sửa gốc bằng D-47, không xóa test |
| 20. Implement đợt 2 | `npm test`, `npm run lint` xanh | Đạt | CT-03 `092cdba` (146/146), CT-04 `a22329f` (206/206) |
| 21. Implement đợt 3 | Toàn bộ task được tick | Đạt | `7c22e0d` (262/262), `3a0b843` (263/263); nay 144/144 task `[X]` |
| 22. Kiểm thử từ AC | Bảng AC -> test, không còn AC trống | Đạt | `03-testing-package.md` mục 1: 53/53 AC; test mới ở `tests/offerFlows.test.js` thay cho `tests/waitlist.test.js` (lý do ở phần mở đầu của file đó) |
| 23. Code review | Ít nhất 3 issue có severity và file:dòng | Đạt | `04-code-review-report.md`: 19 issue; Human duyệt FIX NOW CR-01, CR-08, CR-09 (commit `b6a04a8`) |
| 24. Converge | Không còn gap hoặc đã có task cho gap | Đạt | Không còn gap so với spec; 2 điểm trái constitution thành T143, T144, đã sửa (commit `1200a61`) |
| 25. Đóng gói | `npm test && npm run lint`, thử tay giao diện, commit, tag `day3-done` | Đạt | Mục 6.4 |

### 6.2 AI sinh đúng gì

- **Phân rã và truy vết**: 142 task ban đầu theo user story, mỗi task có file đích, mã AC, FR; ma trận phủ AC trong
  `tasks.md` giữ được tới cuối (53/53 AC có test).
- **Tuân thủ ràng buộc cứng**: không thêm dependency, SQL chỉ dùng tham số `$n`, 14 test gốc và 16 endpoint hiện có
  giữ nguyên hợp đồng (T136, T139). Kiến trúc B (D-24) được hiện thực đúng: Engine trong tiến trình, CSDL là nguồn sự
  thật, gọi sau commit.
- **Test có giá trị**: nhiều test viết đúng ngay và được chứng minh bằng đột biến (5 đột biến ở T042, 7 ở T117, các
  đột biến của bước 22 trong `03-testing-package.md` mục 3.1). Test đồng thời T135 trộn 8 loại thao tác trên một slot,
  không bế tắc, không 500.
- **Rà soát độc lập**: các agent review chỉ đọc tìm ra lỗi thật mà test xanh chưa lộ: bế tắc khi hai lượt xét song
  song (M1, T042), lượt quét mất đề xuất khi chạy xen với hủy lịch (F1, sau Phase 11), lỗi biên của mã đề xuất (F1, F2
  của T082).

### 6.3 Cần sửa gì, vì sao

| Điểm phải sửa | Phát hiện bằng | Vì sao AI sinh sai | Cách xử lý |
| --- | --- | --- | --- |
| Engine giữ khóa bệnh nhân của ứng viên bị loại, bế tắc `40P01` | Review độc lập M1, test đỏ | Lường thiếu thứ tự khóa khi hai giao dịch chạy song song | D-47: savepoint cho từng ứng viên |
| Lượt quét đọc trạng thái slot không khóa, slot trống mà không có đề xuất | Review độc lập F1, 3 test đỏ | Như trên: điều kiện xét ngoài khóa | D-51: `for update skip locked` theo thứ tự mã slot |
| Mã đề xuất hỏng trả 400 tiếng Anh; đọc phản hồi lỗi làm Engine không chạy | Review T082 F1, F2 | Không biết hành vi `URIError` của Express và luồng `finally` | 404 tiếng Việt; gọi Engine trong `finally` |
| `pg` pool không có trình bắt lỗi, CSDL cắt kết nối làm sập tiến trình | Thử tay K-8 (không phải test) | Không xét sự kiện `error` của pool và của kết nối đang mượn | P-1: `pool.on("error")`, `client.on("error")`, test tiến trình con |
| Truy vấn kiểm trùng giờ quét toàn bảng | Code review CR-01, đo `EXPLAIN ANALYZE` | Test dữ liệu nhỏ không lộ vấn đề hiệu năng | Hai chỉ mục; 8,8 ms -> 0,12 ms trên khoảng 120 nghìn dòng |
| Body JSON hỏng ở API mới trả thông báo tiếng Anh; hủy lịch đổi `slots.status` không khóa slot | Converge đối chiếu constitution (CR-03, CR-16) | Lỗi nằm ở đường mặc định của framework và ở code cũ; `tasks.md` không có task cho hai điểm này | T143, T144 (Phase 15), TDD |
| Test không ép hai giao dịch chồng nhau (M2); test phụ thuộc biến `OFFER_*` của shell (L6); T135 lần đầu trộn yếu | Review, chạy lại với shell khác, đếm kết quả | Test xanh nhưng không chạy tới nhánh cần kiểm | Test tất định có barrier; cô lập biến môi trường; chỉnh kịch bản T135 |
| Tài liệu lệch code ("32 FR", cây file thiếu file mới, dòng trạng thái cũ) | Converge, `/speckit-analyze` chạy lại | Code đổi sau khi tài liệu đã viết | Cập nhật `plan.md`, `spec.md` ở bước 24, 25 |

Nhận xét chung: AI làm đúng những gì đặc tả nói rõ. Lỗi tập trung ở bốn chỗ đặc tả không nói tới: đồng thời và thứ tự
khóa, hành vi biên của thư viện (Express, `pg`), hiệu năng ở dữ liệu lớn, và đồng bộ tài liệu sau khi code đổi. Cả bốn
được bắt bởi các lớp kiểm tra do Human đặt ra (review độc lập ở checkpoint, thử tay, code review, converge), không phải
bởi lần sinh code đầu tiên. Mọi quyết định sửa hay hoãn đều do Human chọn từ đề xuất của AI.

### 6.4 Kiểm chứng cuối (bước 25)

| Hạng mục | Kết quả | Ghi chú |
| --- | --- | --- |
| `npm test` | 283/283 đạt, 0 lỗi, 0 bỏ qua; mã thoát 0 ở ba lượt, mỗi lượt trên CSDL tạm mới | Code giống commit `1200a61`; lượt thứ ba ghi đủ số liệu (`duration_ms` 34637) |
| `npm run lint` | Sạch | `ESLint: No issues found` |
| Thử tay giao diện | Đạt (Human xác nhận 2026-12-15) | Luồng nghiệm thu của hướng dẫn (mục 6 "Nghiệm thu cuối") trên máy chủ tạm cổng 4391, CSDL tạm `medbook_day3ui` (đã xóa sau khi thử): Mai thêm An mức `urgent`; Linh đặt rồi hủy slot 3; An chấp nhận đề xuất và thấy lịch trong "Lịch của tôi". Trạng thái CSDL sau khi thử: đề xuất 1 (An, slot 3) `accepted`, lịch 4 của An `booked` `in_person`, lịch 3 của Linh `cancelled`, mục chờ của An `fulfilled`, slot 3 `booked` |
| Commit, tag `day3-done` | Đạt | Tag cục bộ trên commit đóng gói bước 25; nhánh chưa push |

## 7. Việc còn mở

- Backlog: DF-03 cùng hạng mục D3-17 (RC-05); migration nâng cấp và ngưỡng hiệu năng trước khi triển khai (RC-06).
- 14 issue Minor của code review là TECH DEBT (`04-code-review-report.md` mục 8).
- Nhánh `feature/waitlist-offer-engine` chưa push, chưa mở pull request vào `main`.
- Phần C (bước 26 đến 33, tùy chọn, Day 4) chưa làm.
