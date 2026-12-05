const { httpError } = require("../errors");

const SERVER_ERROR_MESSAGE = "Lỗi máy chủ";

// Dùng cho route mới (research R-09, FR-025): lỗi nghiệp vụ 4xx giữ nguyên; lỗi không lường trước
// thành 500 "Lỗi máy chủ" để không lộ thông báo PostgreSQL (HT-GAP-06). Lỗi gốc giữ ở `cause`
// nên bộ xử lý lỗi chung (không sửa) vẫn ghi log đầy đủ ở máy chủ.
function toSafeError(error) {
  if (error && error.statusCode && error.statusCode < 500) return error;
  const safeError = httpError(500, SERVER_ERROR_MESSAGE);
  safeError.cause = error;
  return safeError;
}

module.exports = { toSafeError, SERVER_ERROR_MESSAGE };
