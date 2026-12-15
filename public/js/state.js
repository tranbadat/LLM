export const state = {
  user: null,
  users: [],
  specializations: [],
  doctors: [],
  selectedDoctorId: null,
};

export const labels = {
  patient: "Bệnh nhân",
  staff: "Nhân viên",
  booked: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  cancelled: "Đã hủy",
  in_person: "Khám trực tiếp",
  online: "Tư vấn online",
  available: "Còn trống",

  // Danh sách chờ (T120; Human D-53, CX-02, bộ A): mức ưu tiên và trạng thái mục chờ.
  urgent: "Khẩn cấp",
  high: "Ưu tiên cao",
  normal: "Bình thường",
  active: "Đang chờ",
  fulfilled: "Đã có lịch",
  removed: "Đã gỡ",

  // Đề xuất (T120; contracts/offers.md, Human D-35, D-53): trạng thái và nguyên nhân superseded.
  pending: "Chờ phản hồi",
  accepted: "Đã chấp nhận",
  declined: "Đã từ chối",
  expired: "Đề xuất đã hết hạn",
  slot_taken: "Khung giờ không còn khả dụng",
  entry_removed: "Đề xuất không còn hiệu lực",
};
