// Dữ liệu và thông báo dùng chung cho kiểm thử QA của CT-01 (WB-3 Activity 2, Bước 2).
// Mã lấy từ dữ liệu mẫu src/db/seed.js (api-specification.md mục 2); thông báo lấy nguyên văn từ
// specs/001-waiting-list/contracts/waiting-list.md, contracts/README.md và src/services/authService.js.

const USERS = Object.freeze({
  AN_PATIENT: 1,
  MAI_STAFF: 2,
  LINH_PATIENT: 3,
  KHANH_STAFF: 7,
  LAN_STAFF: 8,
});

const PATIENTS = Object.freeze({ AN: 1, LINH: 2, HUY: 3, NHI: 4, NAM: 5 });

const SPECIALIZATIONS = Object.freeze({
  TIM_MACH: 1,
  DA_LIEU: 2,
  NHI_KHOA: 3,
  TAI_MUI_HONG: 4,
  CO_XUONG_KHOP: 5,
});

const DOCTORS = Object.freeze({ HUNG_TIM_MACH: 1, MAI_DA_LIEU: 2, TUAN_TIM_MACH: 4 });

const MISSING_ID = 999;
// Lớn hơn giới hạn kiểu integer của PostgreSQL (2147483647).
const OUT_OF_RANGE_ID = "2147483648";
// Nhỏ hơn cận dưới của kiểu integer (-2147483648); bổ sung khi sửa DF-01 (D3-27).
const BELOW_INT_RANGE_ID = "-2147483649";

const MESSAGES = Object.freeze({
  DUPLICATE: "Bệnh nhân đã có mục chờ đang hoạt động ở chuyên khoa này",
  FORBIDDEN: "Không đủ quyền",
  INVALID_PRIORITY: "Mức ưu tiên không hợp lệ",
  INVALID_STATUS: "Trạng thái mục chờ không hợp lệ",
  DOCTOR_NOT_IN_SPECIALIZATION: "Bác sĩ không thuộc chuyên khoa đã chọn",
  PATIENT_NOT_FOUND: "Không tìm thấy bệnh nhân",
  SPECIALIZATION_NOT_FOUND: "Không tìm thấy chuyên khoa",
  DOCTOR_NOT_FOUND: "Không tìm thấy bác sĩ",
  MISSING_PATIENT: "Thiếu patientId",
  MISSING_SPECIALIZATION: "Thiếu specializationId",
  API_NOT_FOUND: "Không tìm thấy API",
  DEMO_USER_MISSING: "Thiếu tài khoản demo",
  DEMO_USER_INVALID: "Tài khoản demo không hợp lệ",
  DEMO_USER_UNKNOWN: "Không tìm thấy tài khoản demo",
});

// Các thông báo 401 đã ghi ở api-specification.md mục 2 (HT-BR-02).
const DEMO_AUTH_MESSAGES = Object.freeze([
  MESSAGES.DEMO_USER_MISSING,
  MESSAGES.DEMO_USER_INVALID,
  MESSAGES.DEMO_USER_UNKNOWN,
]);

// Đối tượng Mục chờ của hợp đồng (contracts/waiting-list.md:12-43), sắp theo tên trường.
const ENTRY_FIELDS = Object.freeze(
  [
    "createdAt",
    "doctorId",
    "doctorName",
    "id",
    "patientId",
    "patientName",
    "patientPhone",
    "pendingOffer",
    "priority",
    "specialization",
    "specializationId",
    "status",
  ].sort(),
);

// FR-025, NFR-06: thông báo lỗi không được chứa câu lệnh, tên bảng, tên ràng buộc hay dấu vết kỹ thuật.
const TECHNICAL_DETAIL_PATTERN =
  /select|insert|update|delete|waiting_list|constraint|violates|sql|null value|out of range|ECONNREFUSED|stack|at \w+ \(/i;
const ISO_UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const ENTRY_STATUSES = Object.freeze(["active", "fulfilled", "removed"]);

module.exports = {
  USERS,
  PATIENTS,
  SPECIALIZATIONS,
  DOCTORS,
  MISSING_ID,
  OUT_OF_RANGE_ID,
  BELOW_INT_RANGE_ID,
  MESSAGES,
  DEMO_AUTH_MESSAGES,
  ENTRY_FIELDS,
  TECHNICAL_DETAIL_PATTERN,
  ISO_UTC_PATTERN,
  ENTRY_STATUSES,
};
