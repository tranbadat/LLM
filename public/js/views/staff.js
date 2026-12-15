import { state, labels } from "../state.js";
import { api, el, escapeHtml, toast, updateMetric } from "../api.js";
import { appointmentChip, chip, dayLabel, empty, onClick, renderRail, slotChip } from "../ui.js";

export function renderSlotDoctorOptions() {
  el("slotDoctor").innerHTML = state.doctors.length
    ? state.doctors
        .map(
          (doctor) =>
            `<option value="${escapeHtml(doctor.id)}">${escapeHtml(doctor.name)} · ${escapeHtml(doctor.specialization)}</option>`,
        )
        .join("")
    : '<option value="">Chưa có bác sĩ</option>';
}

export async function loadStaffAppointments() {
  if (state.user.role !== "staff") return;

  const date = el("staffDate").value;
  const appointments = await api(
    `/api/appointments${date ? `?date=${encodeURIComponent(date)}` : ""}`,
  );
  updateMetric("staffAppointmentMetric", appointments.length);

  const list = el("staffAppointments");
  renderRail(list, appointments, {
    emptyText: "Không có lịch hẹn nào trong ngày đã chọn.",
    row: (item) => ({
      state:
        item.status === "cancelled"
          ? "is-off"
          : item.status === "confirmed"
            ? "is-done"
            : "is-pending",
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(item.patientName)} · ${escapeHtml(item.doctorName)}</span>
          <span class="rail-meta">
            <span class="mono">${escapeHtml(item.patientPhone)}</span>
            · Phòng ${escapeHtml(item.room)} · ${escapeHtml(labels[item.type])}
          </span>
        </span>
        <span class="rail-actions">
          ${appointmentChip(item.status)}
          ${
            item.status === "booked"
              ? `<button class="btn btn--primary btn--sm" data-confirm="${escapeHtml(item.id)}">Xác nhận</button>`
              : ""
          }
          ${
            item.status === "cancelled"
              ? ""
              : `<button class="btn btn--danger btn--sm" data-cancel="${escapeHtml(item.id)}">Hủy</button>`
          }
        </span>
      `,
    }),
  });

  onClick(list, "[data-confirm]", (button) => confirmAppointment(Number(button.dataset.confirm)));
  onClick(list, "[data-cancel]", (button) => cancelAppointment(Number(button.dataset.cancel)));
}

export async function confirmAppointment(id) {
  await api(`/api/appointments/${id}/confirm`, { method: "POST", body: "{}" });
  toast("Đã xác nhận lịch hẹn");
  window.dispatchEvent(new CustomEvent("medbook:reload"));
}

export async function cancelAppointment(id) {
  await api(`/api/appointments/${id}/cancel`, { method: "POST", body: "{}" });
  toast("Đã hủy lịch hẹn");
  window.dispatchEvent(new CustomEvent("medbook:reload"));
}

export async function loadManageSlots() {
  if (state.user.role !== "staff") return;

  const date = el("staffDate").value;
  const slots = await api(`/api/slots${date ? `?date=${encodeURIComponent(date)}` : ""}`);
  updateMetric(
    "availableSlotMetric",
    slots.filter((slot) => slot.status === "available").length,
  );

  const list = el("manageSlots");
  renderRail(list, slots, {
    emptyText: "Chưa có khung giờ nào cho ngày này. Thêm một khung giờ ở trên.",
    row: (slot) => ({
      state: slot.status === "available" ? "is-open" : "is-taken",
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(slot.doctorName)}</span>
          <span class="rail-meta">Phòng ${escapeHtml(slot.room)} · ${escapeHtml(slot.specialization)}</span>
        </span>
        <span class="rail-actions">
          ${slotChip(slot.status)}
          <button
            class="btn btn--quiet btn--sm"
            data-toggle-slot="${escapeHtml(slot.id)}"
            data-status="${slot.status === "available" ? "booked" : "available"}"
          >
            ${slot.status === "available" ? "Chặn giờ" : "Mở lại"}
          </button>
        </span>
      `,
    }),
  });

  onClick(list, "[data-toggle-slot]", (button) =>
    updateSlot(Number(button.dataset.toggleSlot), { status: button.dataset.status }),
  );
}

export async function createSlot(event) {
  event.preventDefault();
  await api("/api/slots", {
    method: "POST",
    body: JSON.stringify({
      doctorId: Number(el("slotDoctor").value),
      date: el("newSlotDate").value,
      startTime: el("newSlotStart").value,
      endTime: el("newSlotEnd").value,
    }),
  });
  toast("Đã thêm khung giờ");
  await loadManageSlots();
}

export async function updateSlot(id, changes) {
  await api(`/api/slots/${id}`, { method: "PUT", body: JSON.stringify(changes) });
  toast(changes.status === "available" ? "Đã mở lại khung giờ" : "Đã chặn khung giờ");
  // T131 (L6): Engine đã chạy trước khi PUT trả về; nạp lại bảng danh sách chờ để thấy `pendingOffer` mới.
  // loadWaitingList không ném lỗi (lỗi hiện trong khu của nó), nên toast và luồng hiện có không đổi.
  const waitlistReload = loadWaitingList();
  await loadManageSlots();
  await waitlistReload;
}

/* ─────────────  Danh sách chờ (CT-09: T123 đến T125; API-01 đến API-03)  ───────────── */

// Giá trị hợp lệ theo contracts/waiting-list.md; chữ hiển thị lấy từ `labels` (Human D-53).
const PRIORITIES = ["urgent", "high", "normal"];
const ENTRY_STATUSES = ["active", "fulfilled", "removed"];
const DEFAULT_ENTRY_STATUS = "active";
const PRIORITY_CHIPS = { urgent: "chip--off", high: "chip--pending", normal: "chip--busy" };
const ENTRY_STATUS_CHIPS = { active: "chip--open", fulfilled: "chip--done", removed: "chip--busy" };
const WAITLIST_COLUMNS = [
  "Bệnh nhân",
  "Chuyên khoa",
  "Bác sĩ",
  "Mức ưu tiên",
  "Vào lúc",
  "Trạng thái",
  "Đề xuất đang chờ",
  "Thao tác",
];
// T131 (M1): lỗi nạp bảng hiện ngay trong khu Danh sách chờ, kèm thông báo tiếng Việt của API.
const WAITLIST_LOAD_ERROR = "Không tải được danh sách chờ";

// T131 (L4): mã mục chờ đang có yêu cầu gỡ; nút Gỡ của chúng luôn được vẽ ở trạng thái khóa.
const removalsInFlight = new Set();
// T131 (L4): dấu của yêu cầu thêm mục chờ đang chạy (null khi không có); biểu mẫu khóa trong lúc chờ.
let addEntryRequest = null;

// D-21: mốc giờ nghiệp vụ hiển thị theo Asia/Ho_Chi_Minh, không theo múi giờ của máy người dùng.
const VN_DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function vnDateParts(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return Object.fromEntries(VN_DATE_TIME.formatToParts(date).map(({ type, value }) => [type, value]));
}

function formatDateTime(iso) {
  const parts = vnDateParts(iso);
  return parts ? `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}` : "";
}

function formatTime(iso) {
  const parts = vnDateParts(iso);
  return parts ? `${parts.hour}:${parts.minute}` : "";
}

/** `items` là các cặp [giá trị, chữ]; `placeholder` (nếu có) là lựa chọn rỗng đứng đầu. */
function optionsHtml(items, placeholder) {
  const first = placeholder === undefined ? [] : [`<option value="">${escapeHtml(placeholder)}</option>`];
  const rest = items.map(
    ([value, text]) => `<option value="${escapeHtml(value)}">${escapeHtml(text)}</option>`,
  );
  return [...first, ...rest].join("");
}

/** Ô chưa chọn gửi null để API trả đúng lỗi "Thiếu ..." của hợp đồng; còn lại gửi số. */
function idOrNull(value) {
  return value === "" ? null : Number(value);
}

/* T123 (AC-1.1, AC-1.5, AC-1.6; R-11): bệnh nhân từ state.users, chuyên khoa từ state.specializations. */
export function renderWaitlistFormOptions() {
  const patients = state.users.filter((user) => user.role === "patient" && user.patientId);
  el("waitlistPatient").innerHTML = optionsHtml(
    patients.map((user) => [user.patientId, `${user.name} · ${user.email}`]),
    "Chọn bệnh nhân",
  );
  el("waitlistSpecialization").innerHTML = optionsHtml(
    state.specializations.map((item) => [item.id, item.name]),
    "Chọn chuyên khoa",
  );
  el("waitlistPriority").innerHTML = optionsHtml(
    PRIORITIES.map((value) => [value, labels[value]]),
    "Chọn mức ưu tiên",
  );
  el("waitlistStatusFilter").innerHTML = optionsHtml(
    ENTRY_STATUSES.map((value) => [value, labels[value]]),
  );
  el("waitlistStatusFilter").value = DEFAULT_ENTRY_STATUS;
  renderWaitlistDoctorOptions();
}

/* Bác sĩ lọc theo chuyên khoa đã chọn (AC-1.6); bỏ trống nghĩa là không chỉ định bác sĩ. */
export function renderWaitlistDoctorOptions() {
  const specializationId = Number(el("waitlistSpecialization").value);
  const doctors = state.doctors.filter((doctor) => doctor.specializationId === specializationId);
  el("waitlistDoctor").innerHTML = optionsHtml(
    doctors.map((doctor) => [doctor.id, doctor.name]),
    "Không chỉ định bác sĩ",
  );
}

function setWaitlistFormDisabled(isDisabled) {
  el("waitlistForm")
    .querySelectorAll("select, button")
    .forEach((node) => {
      node.disabled = isDisabled;
    });
}

/* API-01; lỗi tiếng Việt của API (400, 404, 409) hiện bằng toast qua guard() của main.js.
   T131 (L3, L4, L13): biểu mẫu khóa trong lúc gửi; thành công phát `medbook:reload` (UI-02), loadAll nạp lại bảng;
   chỉ làm mới khi người bắt đầu thao tác vẫn đang đăng nhập. */
export async function addWaitlistEntry(event) {
  event.preventDefault();
  if (addEntryRequest) return;
  const request = Symbol("addWaitlistEntry");
  const userId = state.user?.id;
  const body = JSON.stringify({
    patientId: idOrNull(el("waitlistPatient").value),
    specializationId: idOrNull(el("waitlistSpecialization").value),
    doctorId: idOrNull(el("waitlistDoctor").value),
    priority: el("waitlistPriority").value,
  });
  addEntryRequest = request;
  setWaitlistFormDisabled(true);
  try {
    await api("/api/waiting-list", { method: "POST", body });
  } finally {
    if (addEntryRequest === request) {
      addEntryRequest = null;
      setWaitlistFormDisabled(false);
    }
  }
  toast("Đã thêm vào danh sách chờ");
  if (state.user?.id !== userId) return;
  el("waitlistForm").reset();
  renderWaitlistDoctorOptions();
  el("waitlistStatusFilter").value = DEFAULT_ENTRY_STATUS;
  window.dispatchEvent(new CustomEvent("medbook:reload"));
}

/* SC-008 (D-36): slot được đề xuất, bác sĩ và hạn phản hồi đọc được trong một lần xem. */
function pendingOfferHtml(offer) {
  if (!offer) return '<span class="wl-sub">Không có</span>';
  return `
    <span class="wl-name">
      <b class="num">${escapeHtml(offer.startTime)}-${escapeHtml(offer.endTime)}</b>
      · ${escapeHtml(dayLabel(offer.date))}
    </span>
    <span class="wl-sub">${escapeHtml(offer.doctorName)}</span>
    <span class="wl-sub">hạn phản hồi <b class="num">${escapeHtml(formatTime(offer.expiresAt))}</b></span>
  `;
}

/* T124, T125 (AC-5.1, AC-6.1; D-43): nút Gỡ chỉ có ở mục `active`; T131 (L4): khóa khi yêu cầu gỡ đang chạy. */
function waitlistRowHtml(entry) {
  const isActive = entry.status === "active";
  const disabled = removalsInFlight.has(Number(entry.id)) ? " disabled" : "";
  const removeButton = `<button class="btn btn--danger btn--sm" type="button" data-remove-entry="${escapeHtml(entry.id)}"${disabled}>Gỡ</button>`;
  return `
    <tr class="${isActive ? "" : "is-closed"}">
      <td>
        <span class="wl-name">${escapeHtml(entry.patientName)}</span>
        <span class="wl-sub num">${escapeHtml(entry.patientPhone)}</span>
      </td>
      <td>${escapeHtml(entry.specialization)}</td>
      <td>${escapeHtml(entry.doctorName || "Không chỉ định")}</td>
      <td>${chip(labels[entry.priority] || entry.priority, PRIORITY_CHIPS[entry.priority])}</td>
      <td class="num">${escapeHtml(formatDateTime(entry.createdAt))}</td>
      <td>${chip(labels[entry.status] || entry.status, ENTRY_STATUS_CHIPS[entry.status])}</td>
      <td>${pendingOfferHtml(entry.pendingOffer)}</td>
      <td>${isActive ? removeButton : ""}</td>
    </tr>
  `;
}

function waitlistTableHtml(entries) {
  const head = WAITLIST_COLUMNS.map((title) => `<th scope="col">${escapeHtml(title)}</th>`).join("");
  return `
    <table class="waitlist-table">
      <thead><tr>${head}</tr></thead>
      <tbody>${entries.map(waitlistRowHtml).join("")}</tbody>
    </table>
  `;
}

function renderWaitlistTable(box, entries) {
  box.innerHTML = entries.length
    ? waitlistTableHtml(entries)
    : empty("Không có mục chờ nào ở trạng thái đã chọn.");

  onClick(box, "[data-remove-entry]", (button) =>
    removeWaitlistEntry(Number(button.dataset.removeEntry)),
  );
}

/* T124 (API-02): thứ tự của API giữ nguyên (chuyên khoa, rồi thứ tự xét BR-04).
   T131 (M1, L2): không bao giờ ném lỗi, nên không ảnh hưởng loadAll và các khu hiện có; lỗi nạp hiện trong khu
   bằng thông báo tiếng Việt của API; bỏ kết quả về muộn khi người dùng đã đăng xuất hoặc đổi tài khoản. */
export async function loadWaitingList() {
  if (state.user?.role !== "staff") return;

  const userId = state.user.id;
  const box = el("waitlistTable");
  try {
    const status = el("waitlistStatusFilter").value || DEFAULT_ENTRY_STATUS;
    const entries = await api(`/api/waiting-list?status=${encodeURIComponent(status)}`);
    if (state.user?.id !== userId) return;
    renderWaitlistTable(box, entries);
  } catch (error) {
    if (state.user?.id !== userId) return;
    box.innerHTML = empty(`${WAITLIST_LOAD_ERROR}: ${error.message}`);
  }
}

function setRemoveButtonsDisabled(id, isDisabled) {
  el("waitlistTable")
    .querySelectorAll(`[data-remove-entry="${Number(id)}"]`)
    .forEach((button) => {
      button.disabled = isDisabled;
    });
}

/* T125 (API-03; AC-6.1, AC-6.3); T131 (L3, L4, L13): nút Gỡ khóa trong lúc gửi; thành công phát `medbook:reload`
   (UI-02), loadAll nạp lại bảng; lỗi 409 (mục đã đóng) hiện bằng toast rồi nạp lại bảng. Chỉ làm mới khi người bắt
   đầu thao tác vẫn đang đăng nhập. */
export async function removeWaitlistEntry(id) {
  if (removalsInFlight.has(id)) return;
  const userId = state.user?.id;
  removalsInFlight.add(id);
  setRemoveButtonsDisabled(id, true);
  let isRemoved = false;
  try {
    await api(`/api/waiting-list/${id}/remove`, { method: "POST", body: "{}" });
    isRemoved = true;
    toast("Đã gỡ mục chờ");
  } catch (error) {
    toast(error.message);
  } finally {
    removalsInFlight.delete(id);
    setRemoveButtonsDisabled(id, false);
  }
  if (state.user?.id !== userId) return;
  if (isRemoved) {
    window.dispatchEvent(new CustomEvent("medbook:reload"));
    return;
  }
  await loadWaitingList();
}

/** T131 (L1): gọi khi đăng xuất; xóa bảng của phiên trước và mọi trạng thái đang chờ của khu Danh sách chờ. */
export function resetWaitlistPanel() {
  removalsInFlight.clear();
  addEntryRequest = null;
  setWaitlistFormDisabled(false);
  el("waitlistTable").innerHTML = "";
}
