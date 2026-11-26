# WB-2 (Day 2): AI-Driven Requirement Engineering & Architecture - System Design

| Mục | Nội dung |
| --- | --- |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân (bài nhóm bắt đầu từ Session 3) |
| Chức năng | Dynamic Appointment Rescheduling & Waiting List Management (MedBook) |
| Hình thức nộp | Tài liệu Markdown (thay cho slide trình bày) |

## 1. Cách thực hiện

| Vai trò | Thực hiện bởi | Ghi chú |
| --- | --- | --- |
| AI-Assisted Business Analyst / Software Architect | Claude Code | Phân tích, đặt câu hỏi, đề xuất user story, AC, phương án kiến trúc, review |
| Công cụ Spec-Driven Development | Spec-Kit v0.16.2 (`specify-cli`) | Lệnh đã chạy: `/speckit-constitution`, `/speckit-specify`, `/speckit-clarify` (5 vòng), `/speckit-plan`, `/speckit-checklist` |
| Human (người quyết định) | Học viên | Mọi quyết định nghiệp vụ và kiến trúc có mã D-01 đến D-37, ghi trong mục Clarifications của `specs/001-waiting-list/spec.md` |

Nguyên tắc xuyên suốt: AI đề xuất, Human quyết định. Mỗi bước tách rõ phần "AI đề xuất" và "Human checkpoint"; nội dung chưa có nguồn quyết định được đánh dấu "Cần xác nhận" (Nguyên tắc VI của constitution).

Nguồn sự thật về hệ thống hiện tại là bộ bối cảnh chung `context/boi-canh-chung/` (suy ra từ code). Phần "Hiện trạng hệ thống" trong đề WB-2 mô tả một số chức năng không có trong code (Đổi lịch, Thông báo, Admin, luật không đặt hai lịch trùng giờ); bài làm phát hiện và xử lý điểm này (HT-GAP-21, HT-GAP-03; BusinessProblem.md, RequirementReview.md R-01).

Phạm vi: chỉ phần yêu cầu và thiết kế (Phần A của hướng dẫn Spec-Kit). Chưa chạy `/speckit-tasks`, `/speckit-implement` và chưa viết code; các bước này thuộc buổi sau.

## 2. Activity 1: Requirement Context (`requirement-context/`)

| Bước | File | Nội dung chính |
| --- | --- | --- |
| 1. Build Business Context | `BusinessProblem.md` | Business Context, đối chiếu đề bài với hệ thống thật, Business Problem Canvas 9 mục, BSC-01 đến BSC-08 |
| 2. Requirement Clarification | `BusinessRules.md` | Luật hiện có HT-BR-01 đến 16; Clarification Log 37 câu (33 Answered, 4 Open); Business Rules BR-01 đến BR-16 |
| 3. User Stories | `UserStories.md` | US-01 đến US-06 (MVP), US-07 đến US-12 (đề xuất không đưa vào MVP) |
| 4. Acceptance Criteria | `AcceptanceCriteria.md` | 3 story quan trọng nhất (US-02, US-03, US-04), 39 AC Given-When-Then, ma trận độ phủ |
| 5. Requirement Review | `RequirementReview.md` | 27 vấn đề R-01 đến R-27 (9 High, 11 Medium, 7 Low) và quyết định của Human |
| 6. Prioritization | `PrioritizedBacklog.md` | MoSCoW: Must US-01 đến US-04, Should US-05, Could US-06, Won't US-07 đến US-12; AI và Human khác nhau ở 3/12 story |

Bản đọc tổng hợp 6 bước (kèm phần tổng hợp deliverable): `TranBaDat_WB-2-Activity-1.html`.

### Câu hỏi thảo luận cuối Activity 1

**AI hỗ trợ tốt nhất ở bước nào? Vì sao?** Bước 2 (Requirement Clarification) và Bước 5 (Requirement Review). Hai bước này cần đối chiếu chéo nhiều nguồn cùng lúc (16 luật HT-BR, 23 khoảng trống HT-GAP, 16 endpoint, spec do Spec-Kit sinh). AI làm việc này nhanh, có hệ thống và không bỏ sót nhóm kiểm tra. Bằng chứng: AI phát hiện Q-18 khi lập log (dẫn tới D-25), ghi các câu hỏi mở khi chạy `/speckit-specify` (dẫn tới D-26 đến D-31), và review tìm ra khoảng trống R-27 (dẫn tới D-34). Giá trị của AI nằm ở việc đặt đúng câu hỏi, không phải trả lời thay.

**Bước nào Human phải quyết định?** Mọi checkpoint, bắt buộc ở Bước 1 (chọn nguồn sự thật là code thay vì phần hiện trạng của đề bài; phê duyệt Canvas), Bước 2 (trả lời câu hỏi bằng quyết định có mã), Bước 5 (quyết định các vấn đề review làm lộ ra, chấp nhận rủi ro và hạn chế đã biết) và Bước 6 (mức ưu tiên cuối cùng). Ở Bước 3 và 4, Human phê duyệt backlog và AC, bác bỏ nội dung sai (story cho Doctor, Admin vốn không phải actor của hệ thống).

## 3. Activity 2: Design Context (`design-context/`)

| Bước | File |
| --- | --- |
| 1. Impact Analysis | `ImpactAnalysis.md` |
| 2. Architecture Exploration | `ArchitectureAlternatives.md` |
| 3. Architecture Evaluation and Decision | `ArchitectureDecision.md` |
| 4. Component and Responsibility Design | `ComponentDesign.md`, `InteractionFlow.md`, `ApiEventCatalogue.md`, `DataModel.md`, `StateTransition.md` |
| 5.1 Security and Reliability Review | `SecurityReliabilityReview.md` |
| 5.2 Requirement Traceability Review | `RequirementTraceability.md` |
| Tổng hợp deliverable | `design-context/README.md` (Requirement Impact, Architecture Decision, Interaction Flow, AI Review Findings, mức đủ ngữ cảnh cho AI Developer) |

Quyết định kiến trúc (Human, D-24): phương án B, Offer Engine chạy trong cùng tiến trình, cơ sở dữ liệu là nguồn sự thật, sweeper định kỳ xử lý đề xuất hết hạn; chỉ thêm endpoint mới, giữ nguyên 16 endpoint và 14 test hiện có, không thêm dependency.

## 4. Spec-Kit artifacts (bằng chứng sử dụng công cụ)

| File (trong repo `medbook/`) | Lệnh tạo |
| --- | --- |
| `.specify/memory/constitution.md` | `/speckit-constitution` (v1.0.0, 8 nguyên tắc I đến VIII) |
| `specs/001-waiting-list/spec.md` | `/speckit-specify`, `/speckit-clarify` (5 vòng) |
| `specs/001-waiting-list/checklists/requirements.md` | `/speckit-specify` |
| `specs/001-waiting-list/plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` | `/speckit-plan` |
| `specs/001-waiting-list/checklists/offer-engine.md` | `/speckit-checklist` |

Trong file nộp (zip), các file này nằm ở thư mục `spec-kit/`.
