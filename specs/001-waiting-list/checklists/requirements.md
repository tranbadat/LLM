# Specification Quality Checklist: Quản lý linh hoạt danh sách chờ (Waiting List)

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-25
**Feature**: [spec.md](../spec.md)
**Người thực hiện**: Trần Bá Đạt - MSSV 20252129M - Cá nhân - IT5433, Day 2 (WB-2)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- Items marked incomplete require spec updates before `/speckit-clarify` or `/speckit-plan`
- **Vòng kiểm tra 1 (sau khi sinh spec)**: 15/16 mục đạt. Mục chưa đạt: mục về dấu hiệu cần làm rõ
  (còn 3 điểm cần làm rõ ở FR-001, FR-016, FR-019). Ba câu hỏi đã được đưa cho Human theo đúng
  khuôn của lệnh specify; Human trả lời bằng quyết định đã chốt (bước 4 của hướng dẫn):
  - Q1 (FR-001) Ai gán mức ưu tiên y tế và có bao nhiêu mức? -> Human chọn: nhân viên gán khi thêm vào
    danh sách chờ, 3 mức `urgent` > `high` > `normal` (D-02).
  - Q2 (FR-016) Bệnh nhân từ chối có bị gỡ khỏi danh sách chờ và có được đề xuất lại đúng slot đó không?
    -> Human chọn: vẫn ở trong danh sách chờ, không được đề xuất lại đúng slot đó (D-08).
  - Q3 (FR-019) Phạm vi xử lý xung đột khi đề xuất đang chờ phản hồi? -> Human chọn: slot vẫn
    `available`, luồng đặt trực tiếp không đổi, ai giữ slot trước thắng, đề xuất còn lại `superseded`
    (D-18).
- **Vòng kiểm tra 2 (sau khi thay 3 điểm)**: 16/16 mục đạt.
- Ghi chú về "No implementation details": spec chỉ nêu khái niệm nghiệp vụ (thao tác nguyên tử, cơ chế
  quét định kỳ, cấu hình thời hạn). Tên kỹ thuật cụ thể (đường dẫn endpoint, tên biến môi trường) chỉ
  xuất hiện ở mục Clarifications dưới dạng nguyên văn câu trả lời của Human.
- Các điểm chưa có nguồn quyết định được ghi thành câu hỏi mở `OQ-xx` (Cần xác nhận) ở cuối spec; chúng
  không chặn lập kế hoạch nhưng phải được Human trả lời trước `/speckit-tasks`.
