// Unit test cấu hình đề xuất (T007; CMP-03; research R-08). Không cần CSDL: parseOfferConfig(env) là hàm thuần.
// AC-4.11 (D-33): thời hạn phản hồi OFFER_TTL_MINUTES là số nguyên 1 đến 29 phút, mặc định 15, sai thì báo lỗi.
// FR-017 (D-41): chu kỳ quét OFFER_SWEEP_INTERVAL_SECONDS là số nguyên 5 đến 60 giây, mặc định 30, sai thì báo lỗi.
const test = require("node:test");
const assert = require("node:assert/strict");
const { parseOfferConfig } = require("../src/engine/offerConfig");

const TTL_RANGE_MESSAGE = /OFFER_TTL_MINUTES.*1 đến 29 phút/;
const SWEEP_RANGE_MESSAGE = /OFFER_SWEEP_INTERVAL_SECONDS.*5 đến 60 giây/;
const DEFAULT_TTL_MINUTES = 15;
const DEFAULT_SWEEP_INTERVAL_SECONDS = 30;

test("AC-4.11 OFFER_TTL_MINUTES of 0, 30, 15.5 or abc is rejected with the 1 to 29 minute range, never defaulted", () => {
  for (const value of ["0", "30", "15.5", "abc"]) {
    assert.throws(() => parseOfferConfig({ OFFER_TTL_MINUTES: value }), TTL_RANGE_MESSAGE, value);
  }
});

test("AC-4.11 OFFER_TTL_MINUTES of 1 and 29 are accepted as integers", () => {
  assert.equal(parseOfferConfig({ OFFER_TTL_MINUTES: "1" }).ttlMinutes, 1);
  assert.equal(parseOfferConfig({ OFFER_TTL_MINUTES: "29" }).ttlMinutes, 29);
});

test("AC-4.11 OFFER_TTL_MINUTES defaults to 15 minutes when it is not set", () => {
  assert.equal(parseOfferConfig({}).ttlMinutes, DEFAULT_TTL_MINUTES);
});

test("FR-017 D-41 OFFER_SWEEP_INTERVAL_SECONDS of 4, 61, 30.5 or abc is rejected with the 5 to 60 second range", () => {
  for (const value of ["4", "61", "30.5", "abc"]) {
    assert.throws(
      () => parseOfferConfig({ OFFER_SWEEP_INTERVAL_SECONDS: value }),
      SWEEP_RANGE_MESSAGE,
      value,
    );
  }
});

test("FR-017 D-41 OFFER_SWEEP_INTERVAL_SECONDS of 5 and 60 are accepted and it defaults to 30 when not set", () => {
  assert.equal(parseOfferConfig({ OFFER_SWEEP_INTERVAL_SECONDS: "5" }).sweepIntervalSeconds, 5);
  assert.equal(parseOfferConfig({ OFFER_SWEEP_INTERVAL_SECONDS: "60" }).sweepIntervalSeconds, 60);
  assert.equal(parseOfferConfig({}).sweepIntervalSeconds, DEFAULT_SWEEP_INTERVAL_SECONDS);
});

// D-48 (checkpoint T042): biến được đặt nhưng rỗng là giá trị sai, không phải "không đặt", nên không dùng mặc định.
test("AC-4.11 FR-017 D-48 an empty OFFER_TTL_MINUTES or OFFER_SWEEP_INTERVAL_SECONDS is invalid, not unset", () => {
  assert.throws(() => parseOfferConfig({ OFFER_TTL_MINUTES: "" }), TTL_RANGE_MESSAGE);
  assert.throws(() => parseOfferConfig({ OFFER_SWEEP_INTERVAL_SECONDS: "" }), SWEEP_RANGE_MESSAGE);
});

test("R-08 parseOfferConfig reads only the given env object and returns a frozen config", () => {
  const env = Object.freeze({ OFFER_TTL_MINUTES: "20", OFFER_SWEEP_INTERVAL_SECONDS: "45" });
  const config = parseOfferConfig(env);
  assert.deepEqual(config, { ttlMinutes: 20, sweepIntervalSeconds: 45 });
  assert.ok(Object.isFrozen(config));
});
