// T143 (Phase 15 Convergence; CR-03; Human quyết định ngày 2026-12-15): express.json() gắn ở mức ứng dụng nên lỗi đọc
// body đi thẳng tới bộ xử lý lỗi chung, bỏ qua bộ xử lý lỗi an toàn của các router mới, và trả nguyên thông điệp kỹ
// thuật tiếng Anh của body-parser. Middleware này đổi các lỗi đó sang thông báo tiếng Việt cố định (contracts/README.md
// mục 3; Constitution "Thông báo lỗi"; FR-025), chỉ cho đường dẫn của API-01 đến API-06; endpoint hiện có giữ hành vi
// cũ (Nguyên tắc I) nên lỗi của chúng được chuyển tiếp nguyên vẹn.
const NEW_API_PATH = /^\/api\/(waiting-list|my-offers|offers)(\/|$)/;

const INVALID_BODY = Object.freeze({ status: 400, message: "Dữ liệu gửi lên không hợp lệ" });
const BODY_TOO_LARGE = Object.freeze({ status: 413, message: "Dữ liệu gửi lên quá lớn" });
const UNSUPPORTED_BODY = Object.freeze({ status: 415, message: "Định dạng dữ liệu không được hỗ trợ" });

// Mã `type` mà body-parser gắn vào lỗi 4xx của nó.
const BODY_PARSER_ERRORS = Object.freeze({
  "entity.parse.failed": INVALID_BODY,
  "request.aborted": INVALID_BODY,
  "request.size.invalid": INVALID_BODY,
  "entity.too.large": BODY_TOO_LARGE,
  "charset.unsupported": UNSUPPORTED_BODY,
  "encoding.unsupported": UNSUPPORTED_BODY,
});

function bodyParseErrors(error, req, res, next) {
  const mapped = error ? BODY_PARSER_ERRORS[error.type] : undefined;
  if (!mapped || !NEW_API_PATH.test(req.path)) return next(error);
  return res.status(mapped.status).json({ error: mapped.message });
}

module.exports = { bodyParseErrors };
