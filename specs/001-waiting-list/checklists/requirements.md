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
- Ghi chú về "No implementation details" (sửa ngày 2026-12-09 theo finding I7 của `/speckit-analyze`): phần lớn
  spec chỉ nêu khái niệm nghiệp vụ (thao tác nguyên tử, cơ chế quét định kỳ, cấu hình thời hạn). Câu cũ "tên kỹ
  thuật chỉ xuất hiện ở mục Clarifications" không còn đúng: tên kỹ thuật còn có ở FR-011 (`OFFER_TTL_MINUTES`),
  FR-017 (`OFFER_SWEEP_INTERVAL_SECONDS`, `GET /health`), FR-021 (`patient_id`, `req.user`), FR-024 (lỗi 500),
  FR-033 và Edge Cases (mã 409), bảng câu hỏi mở (mã 400). Các tên này là nguyên văn quyết định của Human (D-01,
  D-22, D-33, D-41, D-42, D-46; Nguyên tắc I v1.0.1 cho FR-024) hoặc cần để kiểm thử, được ghi nhận là ngoại lệ có
  nguồn; trạng thái tick của mục này giữ nguyên.
- Các điểm chưa có nguồn quyết định được ghi thành câu hỏi mở `OQ-xx` (Cần xác nhận) ở cuối spec; chúng
  không chặn lập kế hoạch nhưng phải được Human trả lời trước `/speckit-tasks`.
