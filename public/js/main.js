import { state } from "./state.js";
import { el, roleLabel, today, toast } from "./api.js";
import { empty as emptyState } from "./ui.js";
import {
  fillLoginFromQuickAccount,
  loadUsers,
  login,
  restoreSession,
  showLogin,
} from "./views/login.js";
import {
  loadDoctors,
  loadMyAppointments,
  loadMyOffers,
  loadSlots,
  loadSpecializations,
  resetOfferPanel,
  startOfferPolling,
  stopOfferPolling,
} from "./views/patient.js";
import {
  addWaitlistEntry,
  createSlot,
  loadManageSlots,
  loadWaitingList,
  renderSlotDoctorOptions,
  renderWaitlistDoctorOptions,
  renderWaitlistFormOptions,
  resetWaitlistPanel,
  loadStaffAppointments,
} from "./views/staff.js";

/* ─────────────────────────────  Giao diện sáng / tối  ───────────────────────────── */

function syncThemeButton(theme) {
  const dark = theme === "dark";
  el("themeLabel").textContent = dark ? "Giao diện sáng" : "Giao diện tối";
  el("themeToggle").setAttribute("aria-pressed", String(dark));
}

/** Mặc định là giao diện sáng; chỉ chuyển tối khi người dùng tự chọn. */
function activeTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function toggleTheme() {
  const next = activeTheme() === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("medbookTheme", next);
  syncThemeButton(next);
}

/* ─────────────────────────────  Khung ứng dụng  ───────────────────────────── */

// T129: thêm khu Đề xuất (bệnh nhân) và Danh sách chờ (nhân viên), theo thứ tự xuất hiện trên trang.
const NAV = {
  patient: [
    ["patientView", "Tổng quan"],
    ["offerPanel", "Đề xuất"],
    ["doctorList", "Tìm bác sĩ"],
    ["myAppointments", "Lịch của tôi"],
  ],
  staff: [
    ["staffView", "Tổng quan"],
    ["staffAppointments", "Lịch hẹn"],
    ["manageSlots", "Lịch làm việc"],
    ["waitlistPanel", "Danh sách chờ"],
  ],
};

function renderNav() {
  const nav = el("nav");
  nav.innerHTML = NAV[state.user.role]
    .map(
      ([target, label], index) =>
        `<button type="button" class="${index === 0 ? "active" : ""}" data-scroll="${target}">${label}</button>`,
    )
    .join("");

  nav.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      el(button.dataset.scroll).scrollIntoView({ behavior: "smooth", block: "start" });
      nav.querySelectorAll("button").forEach((node) => node.classList.remove("active"));
      button.classList.add("active");
    });
  });
}

function renderUserShell() {
  const patient = state.user.role === "patient";
  el("currentName").textContent = state.user.name;
  el("currentUser").textContent = state.user.email;
  el("roleBadge").textContent = roleLabel(state.user.role);
  el("pageTitle").textContent = patient ? "Đặt lịch khám" : "Điều phối trong ngày";
  el("patientView").classList.toggle("hidden", !patient);
  el("staffView").classList.toggle("hidden", patient);
  renderNav();
}

async function loadAll() {
  el("apiStatus").textContent = "Đang đồng bộ";
  // T131 (M1): khu Đề xuất, Danh sách chờ nạp riêng, ngoài Promise.all hiện có (giữ nguyên như HEAD 7c22e0d). Hai hàm
  // tự bỏ qua khi không đúng vai và không bao giờ ném lỗi (lỗi hiện trong khu của chúng), nên #apiStatus, toast và
  // kết quả của loadAll không đổi.
  loadMyOffers();
  loadWaitingList();
  if (state.user.role === "patient") {
    await Promise.all([loadDoctors(), loadMyAppointments()]);
  } else {
    await Promise.all([loadStaffAppointments(), loadManageSlots()]);
  }
  el("apiStatus").textContent = "Đã kết nối";
}

async function loadAfterLogin() {
  renderUserShell();
  // T129 (R-11): polling và đếm ngược chỉ chạy khi bệnh nhân đăng nhập; luôn dừng bản cũ trước để không chạy trùng.
  stopOfferPolling();
  if (state.user.role === "patient") {
    el("slotList").innerHTML = emptyState("Chọn một bác sĩ để xem khung giờ còn trống.");
    startOfferPolling();
  }
  await loadSpecializations();
  await loadDoctors();
  renderSlotDoctorOptions();
  renderWaitlistFormOptions();
  await loadAll();
}

/* T129: dừng hẹn giờ của khu Đề xuất trước khi về màn hình đăng nhập.
   T131 (L1): xóa thẻ đề xuất, bảng danh sách chờ và trạng thái đang chờ của hai khu, sau khi state.user về null
   để kết quả về muộn của phiên cũ bị bỏ. */
function logout() {
  stopOfferPolling();
  showLogin();
  resetOfferPanel();
  resetWaitlistPanel();
}

/* Mọi handler đều đi qua đây để lỗi API hiện thành toast thay vì im lặng. */
function guard(handler) {
  return async (event) => {
    try {
      await handler(event);
    } catch (error) {
      toast(error.message);
    }
  };
}

function bindEvents() {
  el("quickAccount").addEventListener("change", fillLoginFromQuickAccount);
  el("loginForm").addEventListener("submit", guard((event) => login(event, loadAfterLogin)));
  el("logoutBtn").addEventListener("click", logout);
  el("themeToggle").addEventListener("click", toggleTheme);

  el("searchDoctorsBtn").addEventListener("click", guard(loadDoctors));
  el("specializationFilter").addEventListener("change", guard(loadDoctors));
  el("doctorSearch").addEventListener("keydown", (event) => {
    if (event.key === "Enter") guard(loadDoctors)(event);
  });
  el("slotDate").addEventListener("change", guard(() => loadSlots()));
  el("refreshMyAppointments").addEventListener("click", guard(loadMyAppointments));
  el("refreshMyOffers").addEventListener("click", guard(loadMyOffers));

  el("staffDate").addEventListener("change", guard(loadAll));
  el("loadStaffAppointments").addEventListener("click", guard(loadStaffAppointments));
  el("refreshManageSlots").addEventListener("click", guard(loadManageSlots));
  el("slotForm").addEventListener("submit", guard(createSlot));

  el("waitlistForm").addEventListener("submit", guard(addWaitlistEntry));
  el("waitlistSpecialization").addEventListener("change", renderWaitlistDoctorOptions);
  el("waitlistStatusFilter").addEventListener("change", guard(loadWaitingList));
  el("refreshWaitlist").addEventListener("click", guard(loadWaitingList));

  window.addEventListener("medbook:reload", guard(loadAll));
}

async function boot() {
  try {
    el("slotDate").value = today();
    el("staffDate").value = today();
    el("newSlotDate").value = today();
    syncThemeButton(activeTheme());

    await loadUsers();
    bindEvents();

    if (await restoreSession()) {
      await loadAfterLogin();
    } else {
      showLogin();
    }
  } catch (error) {
    toast(error.message);
  }
}

boot();
