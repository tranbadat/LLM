import { state, labels } from "../state.js";
import { api, el, escapeHtml, toast, updateMetric } from "../api.js";
import {
  appointmentChip,
  chip,
  dayLabel,
  empty,
  monogram,
  onClick,
  renderRail,
} from "../ui.js";

export async function loadSpecializations() {
  state.specializations = await api("/api/specializations");
  el("specializationFilter").innerHTML = [
    '<option value="">Tất cả chuyên khoa</option>',
    ...state.specializations.map(
      (item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`,
    ),
  ].join("");
}

export async function loadDoctors() {
  const params = new URLSearchParams();
  if (el("specializationFilter").value) {
    params.set("specializationId", el("specializationFilter").value);
  }
  if (el("doctorSearch").value.trim()) params.set("q", el("doctorSearch").value.trim());

  state.doctors = await api(`/api/doctors?${params.toString()}`);
  updateMetric("doctorMetric", state.doctors.length);
  updateMetric("staffDoctorMetric", state.doctors.length);
  updateMetric(
    "patientSlotMetric",
    state.doctors.reduce((sum, doctor) => sum + Number(doctor.availableSlots || 0), 0),
  );

  const list = el("doctorList");
  list.innerHTML = state.doctors.length
    ? state.doctors
        .map((doctor) => {
          const free = Number(doctor.availableSlots || 0);
          return `
            <article class="doctor">
              <span class="doctor-mono" aria-hidden="true">${escapeHtml(monogram(doctor.name))}</span>
              <div class="doctor-main">
                <span class="doctor-name">${escapeHtml(doctor.name)}</span>
                <p class="doctor-meta">${escapeHtml(doctor.specialization)} · Phòng ${escapeHtml(doctor.room)}</p>
              </div>
              <p class="doctor-slots num ${free ? "" : "is-empty"}">
                <b>${escapeHtml(free)}</b>giờ trống
              </p>
              <button class="btn btn--quiet btn--sm" data-doctor="${escapeHtml(doctor.id)}">
                Xem giờ
              </button>
            </article>
          `;
        })
        .join("")
    : empty("Không có bác sĩ nào khớp bộ lọc hiện tại.");

  onClick(list, "[data-doctor]", (button) => loadSlots(Number(button.dataset.doctor)));
}

export async function loadSlots(doctorId = state.selectedDoctorId) {
  if (!doctorId) return;
  state.selectedDoctorId = doctorId;

  const date = el("slotDate").value;
  const slots = await api(
    `/api/doctors/${doctorId}/slots${date ? `?date=${encodeURIComponent(date)}` : ""}`,
  );

  const doctor = state.doctors.find((item) => item.id === doctorId);
  el("slotHint").textContent = doctor
    ? `${doctor.name} · ${doctor.specialization} · Phòng ${doctor.room}`
    : "Khung giờ còn trống";

  const list = el("slotList");
  renderRail(list, slots, {
    emptyText: "Bác sĩ này không còn giờ trống cho lựa chọn hiện tại.",
    row: (slot) => ({
      state: "is-open",
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(slot.doctorName)}</span>
          <span class="rail-meta">Phòng ${escapeHtml(slot.room)} · ${escapeHtml(slot.specialization)}</span>
        </span>
        <span class="rail-actions">
          <button class="btn btn--primary btn--sm" data-book="${escapeHtml(slot.id)}">Giữ chỗ</button>
        </span>
      `,
    }),
  });

  onClick(list, "[data-book]", (button) => bookAppointment(Number(button.dataset.book)));
}

export async function bookAppointment(slotId) {
  await api("/api/appointments", {
    method: "POST",
    body: JSON.stringify({ slotId, type: el("appointmentType").value }),
  });
  toast("Đã giữ chỗ, chờ nhân viên xác nhận");
  await Promise.all([loadSlots(), loadMyAppointments(), loadDoctors()]);
}

export async function loadMyAppointments() {
  if (state.user.role !== "patient") return;

  const appointments = await api("/api/my-appointments");
  updateMetric(
    "myAppointmentMetric",
    appointments.filter((item) => item.status !== "cancelled").length,
  );

  const list = el("myAppointments");
  renderRail(list, appointments, {
    emptyText: "Bạn chưa có lịch hẹn nào. Chọn một bác sĩ để bắt đầu.",
    row: (item) => ({
      state:
        item.status === "cancelled"
          ? "is-off"
          : item.status === "confirmed"
            ? "is-done"
            : "is-pending",
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(item.doctorName)}</span>
          <span class="rail-meta">
            ${escapeHtml(item.specialization)} · Phòng ${escapeHtml(item.room)} · ${escapeHtml(labels[item.type])}
          </span>
        </span>
        <span class="rail-actions">
          ${appointmentChip(item.status)}
          ${
            item.status === "cancelled"
              ? ""
              : `<button class="btn btn--danger btn--sm" data-cancel="${escapeHtml(item.id)}">Hủy</button>`
          }
        </span>
      `,
    }),
  });

  onClick(list, "[data-cancel]", (button) => cancelAppointment(Number(button.dataset.cancel)));
}

export async function cancelAppointment(id) {
  await api(`/api/appointments/${id}/cancel`, { method: "POST", body: "{}" });
  toast("Đã hủy lịch hẹn");
  window.dispatchEvent(new CustomEvent("medbook:reload"));
}

/* ─────────────  Đề xuất (CT-09: T126 đến T128; API-04 đến API-06; Human D-52, D-53)  ───────────── */

const OFFER_POLL_INTERVAL_MS = 30 * 1000; // R-11, D-07: polling GET /api/my-offers
const COUNTDOWN_TICK_MS = 1000; // D-52: đếm ngược mm:ss giảm mỗi giây trên trình duyệt
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const OFFER_TYPES = ["in_person", "online"];
const DEFAULT_OFFER_TYPE = "in_person"; // D-52: ô "Hình thức" mặc định "Khám trực tiếp"
const CLOSED_CHIP = "chip--busy";
const CLOSED_OFFER_CHIPS = { accepted: "chip--done" };
// T131 (M1): lỗi nạp danh sách hiện ngay trong khu Đề xuất, kèm thông báo tiếng Việt của API.
const OFFERS_LOAD_ERROR = "Không tải được danh sách đề xuất";

// Hẹn giờ riêng của khu Đề xuất: mỗi loại tối đa một bản (startOfferPolling luôn dừng bản cũ trước).
let pollTimer = null;
let tickTimer = null;

// T131 (M2): mã đề xuất đang có yêu cầu chấp nhận hoặc từ chối; thẻ của chúng luôn được vẽ ở trạng thái khóa.
const offersInFlight = new Set();
// T131 (M2): số thứ tự các lần gọi GET /api/my-offers; phản hồi có số không lớn hơn `offerSeqFloor` là cũ, bị bỏ.
let offerRequestSeq = 0;
let offerSeqFloor = 0;
// T131 (L5): khóa của danh sách đang hiện (bỏ `remainingSeconds`); lần nạp cho cùng khóa không dựng lại DOM.
let renderedOffersKey = null;

function formatCountdown(seconds) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(Math.floor(seconds / SECONDS_PER_MINUTE))}:${pad(seconds % SECONDS_PER_MINUTE)}`;
}

function secondsUntil(deadline) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / MS_PER_SECOND));
}

/* Chỉ đề xuất `pending` còn hạn mới có thao tác phản hồi (contracts/offers.md; FR-018). */
function isRespondable(offer) {
  return offer.status === "pending" && Number(offer.remainingSeconds) > 0;
}

/* T128 (AC-4.10, MA-08, FR-018; D-35): thông báo của đề xuất đã đóng. */
function closedOfferText(offer) {
  if (offer.status === "superseded") return labels[offer.supersededReason] || labels.entry_removed;
  // `pending` quá hạn mà lượt quét chưa chạy hiển thị như đã hết hạn.
  if (offer.status === "pending") return labels.expired;
  return labels[offer.status] || offer.status;
}

function pendingStatusHtml(offer, now) {
  const seconds = Number(offer.remainingSeconds);
  const deadline = now + seconds * MS_PER_SECOND;
  return `
    <span class="chip chip--pending">
      ${escapeHtml(labels.pending)} - còn
      <b class="offer-countdown num" data-deadline="${escapeHtml(deadline)}">${escapeHtml(formatCountdown(seconds))}</b>
    </span>
  `;
}

function closedStatusHtml(offer) {
  return chip(closedOfferText(offer), CLOSED_OFFER_CHIPS[offer.status] || CLOSED_CHIP);
}

/* T127 (AC-3.1, AC-3.10; D-26, D-52): ô "Hình thức" có mặc định nên Chấp nhận là một thao tác (SC-007).
   T131 (M2): thẻ đang chờ phản hồi của chấp nhận hoặc từ chối được vẽ khóa, kể cả khi danh sách vẽ lại. */
function offerActionsHtml(offer, chosenType) {
  const id = escapeHtml(offer.id);
  const disabled = offersInFlight.has(Number(offer.id)) ? " disabled" : "";
  const selected = OFFER_TYPES.includes(chosenType) ? chosenType : DEFAULT_OFFER_TYPE;
  const options = OFFER_TYPES.map(
    (type) =>
      `<option value="${type}"${type === selected ? " selected" : ""}>${escapeHtml(labels[type])}</option>`,
  ).join("");
  return `
    <span class="offer-actions">
      <label class="offer-type">
        <span class="field-label">Hình thức</span>
        <select data-offer-type="${id}"${disabled}>${options}</select>
      </label>
      <button class="btn btn--primary btn--sm" type="button" data-accept="${id}"${disabled}>Chấp nhận</button>
      <button class="btn btn--danger btn--sm" type="button" data-decline="${id}"${disabled}>Từ chối</button>
    </span>
  `;
}

function offerHtml(offer, { chosenTypes, now }) {
  const isOpen = isRespondable(offer);
  return `
    <li class="offer ${isOpen ? "" : "is-closed"}" data-offer="${escapeHtml(offer.id)}">
      <span class="offer-when num">
        <b>${escapeHtml(offer.startTime)}</b><i>${escapeHtml(offer.endTime)}</i>
      </span>
      <span class="offer-main">
        <span class="rail-title">${escapeHtml(offer.doctorName)}</span>
        <span class="rail-meta">
          ${escapeHtml(dayLabel(offer.date))} · ${escapeHtml(offer.specialization)} · Phòng ${escapeHtml(offer.room)}
        </span>
        <span class="offer-status">${isOpen ? pendingStatusHtml(offer, now) : closedStatusHtml(offer)}</span>
      </span>
      ${isOpen ? offerActionsHtml(offer, chosenTypes.get(String(offer.id))) : ""}
    </li>
  `;
}

/* Giữ hình thức bệnh nhân đã chọn qua các lần vẽ lại của polling, để Chấp nhận gửi đúng `type`. */
function readChosenTypes(list) {
  return new Map(
    [...list.querySelectorAll("[data-offer-type]")].map((select) => [select.dataset.offerType, select.value]),
  );
}

/* T131 (L5): khóa so sánh của danh sách; `remainingSeconds` được thay bằng việc thẻ còn phản hồi được hay không. */
function offersKey(offers) {
  return JSON.stringify(offers.map((offer) => ({ ...offer, remainingSeconds: isRespondable(offer) })));
}

/* T131 (L5): đặt lại hạn đếm ngược tại chỗ theo `remainingSeconds` mới; trả false khi một thẻ còn hạn không còn
   ô đếm ngược (đếm ngược trên trình duyệt đã đóng thẻ), khi đó danh sách phải dựng lại. */
function syncCountdowns(list, offers) {
  const now = Date.now();
  for (const offer of offers.filter(isRespondable)) {
    const node = list.querySelector(`[data-offer="${Number(offer.id)}"] [data-deadline]`);
    if (!node) return false;
    const seconds = Number(offer.remainingSeconds);
    node.dataset.deadline = String(now + seconds * MS_PER_SECOND);
    node.textContent = formatCountdown(seconds);
  }
  return true;
}

/* T126 (AC-2.1; BR-11): giữ thứ tự của API (mới nhất trước); đề xuất đã đóng ở cùng danh sách (D-52).
   T131 (L5): danh sách không đổi (ngoài `remainingSeconds`) thì chỉ đồng bộ đếm ngược, giữ nguyên DOM, ô chọn đang
   mở và tiêu điểm bàn phím. */
function renderOffers(offers) {
  const list = el("myOffers");
  const key = offersKey(offers);
  if (key === renderedOffersKey && syncCountdowns(list, offers)) return;

  const context = { chosenTypes: readChosenTypes(list), now: Date.now() };
  list.innerHTML = offers.length
    ? `<ol class="offers">${offers.map((offer) => offerHtml(offer, context)).join("")}</ol>`
    : empty("Chưa có đề xuất nào. Khi có khung giờ trống phù hợp, đề xuất sẽ hiện ở đây.");
  renderedOffersKey = key;

  onClick(list, "[data-accept]", acceptOffer);
  onClick(list, "[data-decline]", declineOffer);
}

/* Phản hồi cũ: người dùng đã đăng xuất hoặc đổi tài khoản trong lúc chờ, hoặc đã có phản hồi mới hơn (T131, M2). */
function isStaleOfferResponse(userId, seq) {
  return state.user?.id !== userId || seq <= offerSeqFloor;
}

/* T126; T131 (M1, M2): không bao giờ ném lỗi, nên không ảnh hưởng loadAll và các khu hiện có; lỗi nạp hiện trong
   khu Đề xuất bằng thông báo tiếng Việt của API. */
export async function loadMyOffers() {
  if (state.user?.role !== "patient") return;

  const userId = state.user.id;
  offerRequestSeq += 1;
  const seq = offerRequestSeq;
  try {
    const offers = await api("/api/my-offers");
    if (isStaleOfferResponse(userId, seq)) return;
    offerSeqFloor = seq;
    renderOffers(offers);
  } catch (error) {
    if (isStaleOfferResponse(userId, seq)) return;
    offerSeqFloor = seq;
    renderedOffersKey = null;
    el("myOffers").innerHTML = empty(`${OFFERS_LOAD_ERROR}: ${error.message}`);
  }
}

/* T127, T128; T131 (M2, L3, L13): một lần bấm, một yêu cầu: thẻ khóa tới khi có kết quả, kể cả khi danh sách vẽ lại.
   Sau đó mọi GET /api/my-offers gửi trước lúc này bị coi là cũ. Thành công phát `medbook:reload` (UI-02); lỗi 400,
   409 hiện bằng toast rồi nạp lại danh sách. Chỉ làm mới khi người bắt đầu thao tác vẫn đang đăng nhập. */
async function respondToOffer(card, offerId, request) {
  if (offersInFlight.has(offerId)) return;
  const userId = state.user?.id;
  offersInFlight.add(offerId);
  card.querySelectorAll("button, select").forEach((node) => {
    node.disabled = true;
  });
  let isDone = false;
  try {
    await request();
    isDone = true;
  } catch (error) {
    toast(error.message);
  } finally {
    offersInFlight.delete(offerId);
    offerSeqFloor = offerRequestSeq;
    renderedOffersKey = null;
  }
  if (state.user?.id !== userId) return;
  if (isDone) {
    window.dispatchEvent(new CustomEvent("medbook:reload"));
    return;
  }
  await loadMyOffers();
}

async function acceptOffer(button) {
  const card = button.closest(".offer");
  const offerId = Number(button.dataset.accept);
  const type = card.querySelector("[data-offer-type]").value;
  await respondToOffer(card, offerId, async () => {
    await api(`/api/offers/${offerId}/accept`, { method: "POST", body: JSON.stringify({ type }) });
    toast("Đã chấp nhận đề xuất, lịch hẹn đang chờ nhân viên xác nhận");
  });
}

async function declineOffer(button) {
  const offerId = Number(button.dataset.decline);
  await respondToOffer(button.closest(".offer"), offerId, async () => {
    await api(`/api/offers/${offerId}/decline`, { method: "POST", body: "{}" });
    toast("Đã từ chối đề xuất");
  });
}

/* FR-018, MA-08 (D-52): hết đếm ngược thì thẻ hiện "Đề xuất đã hết hạn" và không còn thao tác phản hồi. */
function expireCard(card) {
  card.classList.add("is-closed");
  card.querySelector(".offer-status").innerHTML = chip(labels.expired, CLOSED_CHIP);
  card.querySelector(".offer-actions")?.remove();
}

function tickCountdowns() {
  el("myOffers")
    .querySelectorAll("[data-deadline]")
    .forEach((node) => {
      const seconds = secondsUntil(Number(node.dataset.deadline));
      if (seconds > 0) {
        node.textContent = formatCountdown(seconds);
        return;
      }
      expireCard(node.closest(".offer"));
    });
}

/** T126, T129 (R-11): gọi khi bệnh nhân đăng nhập. Một hẹn giờ polling và một hẹn giờ đếm ngược cho mọi thẻ.
 *  T131 (M1): lỗi của một lần polling hiện trong khu Đề xuất (loadMyOffers không ném lỗi). */
export function startOfferPolling() {
  stopOfferPolling();
  pollTimer = window.setInterval(loadMyOffers, OFFER_POLL_INTERVAL_MS);
  tickTimer = window.setInterval(tickCountdowns, COUNTDOWN_TICK_MS);
}

/** T131 (L1): gọi khi đăng xuất; xóa thẻ của phiên trước và mọi trạng thái đang chờ của khu Đề xuất. */
export function resetOfferPanel() {
  offersInFlight.clear();
  offerSeqFloor = offerRequestSeq;
  renderedOffersKey = null;
  el("myOffers").innerHTML = "";
}

/** T129: gọi khi đăng xuất và trước mỗi lần đăng nhập, nên không còn hẹn giờ nào chạy sau khi rời vai bệnh nhân. */
export function stopOfferPolling() {
  window.clearInterval(pollTimer);
  window.clearInterval(tickTimer);
  pollTimer = null;
  tickTimer = null;
}
