// D-31 (FR-031), checkpoint T082 (F6): định nghĩa duy nhất của điều kiện "hai slot trùng giờ": cùng ngày và giao nhau
// theo khoảng nửa mở [start_time, end_time), chạm mép không trùng. Cả hai là giờ địa phương Asia/Ho_Chi_Minh (D-21) nên
// so trực tiếp. Dùng chung cho truy vấn ứng viên của offerRepository (BR-03 d, f) và
// appointmentRepository.hasActiveOverlap (FR-027). Hàm thuần dựng mảnh SQL từ alias bảng `slots` do code truyền vào;
// alias không phải định danh SQL đơn giản thì ném lỗi, nên không bao giờ ghép dữ liệu người dùng vào câu SQL.
const SQL_ALIAS = /^[a-z_][a-z0-9_]*$/;

function assertAlias(alias) {
  if (typeof alias !== "string" || !SQL_ALIAS.test(alias)) {
    throw new Error(`alias SQL không hợp lệ: ${JSON.stringify(alias)}`);
  }
}

function sameDateOverlapSql(slotAlias, otherSlotAlias) {
  assertAlias(slotAlias);
  assertAlias(otherSlotAlias);
  return (
    `${slotAlias}.date = ${otherSlotAlias}.date` +
    ` and ${slotAlias}.start_time < ${otherSlotAlias}.end_time` +
    ` and ${otherSlotAlias}.start_time < ${slotAlias}.end_time`
  );
}

module.exports = { sameDateOverlapSql };
