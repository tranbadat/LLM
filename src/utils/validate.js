const { httpError } = require("../errors");

// Giới hạn của kiểu integer trong PostgreSQL; số ngoài khoảng này không thể là mã của một dòng nào.
const POSTGRES_INT_MAX = 2147483647;
const POSTGRES_INT_MIN = -2147483648;
const POSITIVE_INT_PATTERN = /^[1-9]\d*$/;

function toInt(value, fallback = null) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? number : fallback;
}

function isPostgresInt(number) {
  return number >= POSTGRES_INT_MIN && number <= POSTGRES_INT_MAX;
}

function isBlank(value) {
  return value === undefined || value === null || value === "";
}

function required(value, name) {
  if (isBlank(value)) {
    throw httpError(400, `Thiếu ${name}`);
  }
  return value;
}

// Chỉ nhận số nguyên dương viết đầy đủ (1, "12"); "12abc", "1.5", -1, 0 trả null
// thay vì bị cắt âm thầm như toInt (tránh HT-GAP-11).
function toPositiveInt(value) {
  const text = typeof value === "number" ? String(value) : value;
  if (typeof text !== "string" || !POSITIVE_INT_PATTERN.test(text)) return null;
  const number = Number(text);
  return number <= POSTGRES_INT_MAX ? number : null;
}

module.exports = { toInt, required, isBlank, toPositiveInt, isPostgresInt };
