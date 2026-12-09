const userRepository = require("../repositories/userRepository");
const { toInt, isPostgresInt } = require("../utils/validate");
const { httpError } = require("../errors");

function stripPrivateUserFields(user) {
  if (!user) return null;
  const publicUser = { ...user };
  delete publicUser.demo_password;
  return publicUser;
}

async function listDemoUsers() {
  return userRepository.listDemoUsers();
}

async function login({ email, password }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const demoPassword = String(password || "");
  if (!normalizedEmail || !demoPassword) {
    throw httpError(400, "Vui lòng nhập email và mật khẩu");
  }

  const user = await userRepository.findForLoginByEmail(normalizedEmail);
  if (!user || user.demo_password !== demoPassword) {
    throw httpError(401, "Sai email hoặc mật khẩu demo");
  }

  return { user: stripPrivateUserFields(user) };
}

async function authenticateByHeader(userIdHeader) {
  if (!userIdHeader) {
    throw httpError(401, "Thiếu tài khoản demo");
  }
  const id = toInt(userIdHeader);
  // DF-01 (D3-27): mã ngoài kiểu integer của PostgreSQL không thể là tài khoản nào; trả 401 thay vì để truy vấn
  // báo lỗi 22003 thành 500. Mã trong khoảng integer, kể cả hai cận, giữ hành vi cũ của 13 endpoint dùng demoAuth
  // (DF-04, D3-29; Nguyên tắc I).
  if (!id || !isPostgresInt(id)) {
    throw httpError(401, "Tài khoản demo không hợp lệ");
  }
  const user = await userRepository.findPublicById(id);
  if (!user) {
    throw httpError(401, "Không tìm thấy tài khoản demo");
  }
  return user;
}

module.exports = { listDemoUsers, login, authenticateByHeader };
