// CMP-03 Cấu hình đề xuất (research R-08; D-01, D-10, D-21, D-33, D-41). Không đọc cấu hình khi nạp module:
// parseOfferConfig(env) là hàm thuần; getOfferConfig() đọc process.env ở lần gọi đầu và giữ kết quả.
// Thuộc tầng con src/engine/ (ADR-008): không require service hay route.

// D-33: thời hạn phản hồi là số nguyên 1 đến 29 phút (nhỏ hơn lead time 30 phút), mặc định 15.
const TTL_SETTING = Object.freeze({
  name: "OFFER_TTL_MINUTES",
  min: 1,
  max: 29,
  defaultValue: 15,
  unit: "phút",
});

// D-41: chu kỳ quét là số nguyên 5 đến 60 giây, mặc định 30.
const SWEEP_INTERVAL_SETTING = Object.freeze({
  name: "OFFER_SWEEP_INTERVAL_SECONDS",
  min: 5,
  max: 60,
  defaultValue: 30,
  unit: "giây",
});

// D-10 (BR-16): lead time cố định, không cấu hình. D-21 (FR-012): múi giờ tính toán của tính năng.
const LEAD_TIME_MINUTES = 30;
const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";

// Chỉ nhận chuỗi số nguyên thập phân: "15.5", "1e1", " 15", "abc" đều sai.
const DECIMAL_INTEGER_PATTERN = /^\d+$/;

// Không đặt biến thì dùng mặc định; đặt sai thì ném lỗi nêu khoảng hợp lệ, không thay bằng mặc định (D-33).
function parseIntegerSetting(env, setting) {
  const raw = env[setting.name];
  if (raw === undefined) return setting.defaultValue;

  const value = DECIMAL_INTEGER_PATTERN.test(raw) ? Number(raw) : Number.NaN;
  if (!Number.isSafeInteger(value) || value < setting.min || value > setting.max) {
    throw new Error(
      `${setting.name} không hợp lệ (${JSON.stringify(raw)}): ` +
        `phải là số nguyên từ ${setting.min} đến ${setting.max} ${setting.unit}`,
    );
  }
  return value;
}

function parseOfferConfig(env) {
  return Object.freeze({
    ttlMinutes: parseIntegerSetting(env, TTL_SETTING),
    sweepIntervalSeconds: parseIntegerSetting(env, SWEEP_INTERVAL_SETTING),
  });
}

let cachedConfig = null;

function getOfferConfig() {
  if (!cachedConfig) cachedConfig = parseOfferConfig(process.env);
  return cachedConfig;
}

module.exports = { parseOfferConfig, getOfferConfig, LEAD_TIME_MINUTES, APP_TIME_ZONE };
