// Unit test của src/repositories/slotOverlap.js (checkpoint T082, F6): một định nghĩa duy nhất cho điều kiện trùng giờ
// D-31 (FR-031) mà offerRepository (BR-03 d, f) và appointmentRepository.hasActiveOverlap (FR-027) cùng dùng. Hàm
// thuần, không truy cập CSDL; chỉ nhận alias bảng `slots` do code truyền vào.
const test = require("node:test");
const assert = require("node:assert/strict");
const { sameDateOverlapSql } = require("../src/repositories/slotOverlap");

test("D-31 FR-031 sameDateOverlapSql builds the same-date half-open overlap condition for two slot aliases", () => {
  assert.equal(
    sameDateOverlapSql("a_slot", "s"),
    "a_slot.date = s.date and a_slot.start_time < s.end_time and s.start_time < a_slot.end_time",
  );
  assert.equal(
    sameDateOverlapSql("held_slot", "s"),
    "held_slot.date = s.date and held_slot.start_time < s.end_time and s.start_time < held_slot.end_time",
  );
});

test("D-31 sameDateOverlapSql accepts only plain lower-case SQL identifiers as aliases, never other text", () => {
  for (const alias of ["", "S", "a-slot", "1slot", "s; drop table slots", "s.date", undefined, null, 7]) {
    assert.throws(() => sameDateOverlapSql(alias, "s"), /alias/, `alias ${JSON.stringify(alias)}`);
    assert.throws(() => sameDateOverlapSql("a_slot", alias), /alias/, `alias ${JSON.stringify(alias)}`);
  }
});

// CR-09 (bước 23, Human duyệt sửa ngày 2026-12-15): hàm dựng câu SELECT nhận mệnh đề `where` dạng SQL thô chỉ dùng
// trong chính repository của nó; không được xuất ra để nơi khác không thể ghép dữ liệu người dùng vào câu SQL
// (Nguyên tắc IV). Chỉ require module, không truy vấn CSDL.
test("CR-09 Principle IV repositories do not export SELECT builders that take raw SQL where clauses", () => {
  const offerRepository = require("../src/repositories/offerRepository");
  const waitingListRepository = require("../src/repositories/waitingListRepository");

  assert.equal(Object.hasOwn(offerRepository, "offerSelect"), false);
  assert.equal(Object.hasOwn(waitingListRepository, "entrySelect"), false);
});
