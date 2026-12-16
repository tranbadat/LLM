// Kiểm thử hộp đen các case trong kich-ban-test.md, gọi HTTP thật vào một instance test
// (khuyến nghị: PORT=4310, OFFER_TTL_MINUTES=1, OFFER_SWEEP_INTERVAL_SECONDS=5). Cách chạy: xem kich-ban-test.md.
const path = require("node:path");
const { execSync, spawn } = require("node:child_process");
const PROJECT = path.resolve(__dirname, "../../..");
const DB = process.env.DATABASE_URL || "postgres://medbook:medbook@localhost:55432/medbook_test";
const B = process.env.BASE_URL || "http://localhost:4310/api";
// Script reset dữ liệu trước mỗi nhóm case: chặn chạy nhầm lên CSDL demo hoặc CSDL thật.
const DB_NAME = new URL(DB).pathname.slice(1);
if (!/test/i.test(DB_NAME)) {
  console.error(`Từ chối chạy: CSDL "${DB_NAME}" không phải CSDL test (tên phải chứa "test").`);
  process.exit(2);
}
const U = { an: 1, mai: 2, linh: 3, huy: 4, nhi: 5, nam: 6 };
const P = { an: 1, linh: 2, huy: 3, nhi: 4, nam: 5 };
const TM = 1, DL = 2;
const results = [];
let group = "";

function check(name, cond, detail) {
  results.push({ group, name, ok: !!cond, detail: cond ? "" : JSON.stringify(detail).slice(0, 400) });
  console.log(`${cond ? "PASS" : "FAIL"} [${group}] ${name}${cond ? "" : "  -> " + JSON.stringify(detail).slice(0, 400)}`);
}
async function api(user, method, path, body) {
  const headers = { "Content-Type": "application/json" };
  if (user) headers["X-Demo-User-Id"] = String(U[user] ?? user);
  const r = await fetch(B + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let json = null;
  try { json = await r.json(); } catch { /* empty */ }
  return { status: r.status, body: json };
}
function reset() {
  execSync("node src/db/seed.js --reset", { cwd: PROJECT, env: { ...process.env, DATABASE_URL: DB }, stdio: "ignore" });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const addEntry = (patient, specializationId, priority, doctorId) =>
  api("mai", "POST", "/waiting-list", { patientId: P[patient], specializationId, priority, doctorId });
const myOffers = async (u) => (await api(u, "GET", "/my-offers")).body?.data ?? [];
const pendingOf = async (u) => (await myOffers(u)).filter((o) => o.status === "pending");
const slotStatus = async (id) => (await api("mai", "GET", "/slots")).body.data.find((s) => s.id === id)?.status;
const waitlist = async () => (await api("mai", "GET", "/waiting-list")).body?.data ?? [];
async function createSlot(doctorId, date, startTime, endTime) {
  const r = await api("mai", "POST", "/slots", { doctorId, date, startTime, endTime });
  return r.body.data.id;
}
// Làm trống slot theo đúng luồng hủy lịch: bệnh nhân đặt trực tiếp rồi hủy.
async function bookThenCancel(patient, slotId) {
  const b = await api(patient, "POST", "/appointments", { slotId, type: "in_person" });
  if (b.status !== 201) throw new Error("book failed " + JSON.stringify(b));
  const c = await api(patient, "POST", `/appointments/${b.body.data.id}/cancel`);
  if (c.status !== 200) throw new Error("cancel failed " + JSON.stringify(c));
  await sleep(300);
}
function vnNowPlus(min) {
  const d = new Date(Date.now() + min * 60000);
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
  const g = (t) => f.find((p) => p.type === t).value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}

async function main() {
  // ---------- A. Kiểm đầu vào và phân quyền ----------
  group = "A. Đầu vào & phân quyền"; reset();
  let r = await api("mai", "POST", "/waiting-list", { specializationId: TM, priority: "normal" });
  check("Thiếu patientId -> 400 'Thiếu patientId' (AC-1.5)", r.status === 400 && r.body.error === "Thiếu patientId", r);
  r = await addEntry("an", TM, "super");
  check("Ưu tiên sai -> 400 (AC-1.5)", r.status === 400 && r.body.error === "Mức ưu tiên không hợp lệ", r);
  r = await addEntry("an", DL, "normal", 1);
  check("Bác sĩ không thuộc chuyên khoa -> 400 (AC-1.6)", r.status === 400 && r.body.error === "Bác sĩ không thuộc chuyên khoa đã chọn", r);
  r = await api("mai", "POST", "/waiting-list", { patientId: 999, specializationId: TM, priority: "normal" });
  check("Bệnh nhân không tồn tại -> 404 (AC-1.6)", r.status === 404, r);
  r = await api("an", "POST", "/waiting-list", { patientId: 1, specializationId: TM, priority: "urgent" });
  check("Bệnh nhân tự thêm vào DS chờ -> 403 (AC-1.7, Won't: tự đăng ký)", r.status === 403, r);
  r = await api("mai", "GET", "/my-offers");
  check("Nhân viên gọi my-offers -> 403", r.status === 403, r);
  r = await api(null, "GET", "/waiting-list");
  check("Không có header đăng nhập -> 401", r.status === 401, r);
  r = await api("mai", "POST", "/waiting-list/12abc/remove");
  check("Mã mục chờ '12abc' -> 404", r.status === 404, r);
  r = await fetch(B + "/waiting-list", { method: "POST", headers: { "X-Demo-User-Id": "2", "Content-Type": "application/json" }, body: "{bad json" });
  const rb = await r.json();
  check("Body JSON hỏng -> 400 thông báo tiếng Việt (T143)", r.status === 400 && rb.error === "Dữ liệu gửi lên không hợp lệ", rb);

  // ---------- B. Trùng mục chờ (BR-02, AC-1.4) ----------
  group = "B. Chặn trùng mục chờ"; reset();
  r = await addEntry("an", TM, "urgent");
  check("Thêm An vào Tim mạch -> 201, active, pendingOffer null", r.status === 201 && r.body.data.status === "active" && r.body.data.pendingOffer === null, r);
  r = await addEntry("an", TM, "normal");
  check("Thêm An vào Tim mạch lần 2 -> 409 (AC-1.4)", r.status === 409 && /đã có mục chờ/.test(r.body.error), r);
  r = await addEntry("an", DL, "normal");
  check("An vào chuyên khoa khác (Da liễu) vẫn được -> 201", r.status === 201, r);
  const [c1, c2] = await Promise.all([addEntry("huy", TM, "normal"), addEntry("huy", TM, "high")]);
  check("2 yêu cầu đồng thời thêm Huy -> đúng 1 thành công, 1 bị 409", [c1.status, c2.status].sort().join() === "201,409", [c1.status, c2.status]);
  check("Thêm mục chờ KHÔNG tự tạo đề xuất dù đang có slot trống (BR-01)", (await pendingOf("an")).length === 0, await myOffers("an"));

  // ---------- C. Luồng demo slide 19 ----------
  group = "C. Luồng nghiệm thu (slide 19)"; reset();
  await addEntry("an", TM, "urgent");
  await addEntry("huy", TM, "normal");
  check("Trước khi hủy: An chưa có đề xuất", (await pendingOf("an")).length === 0);
  await bookThenCancel("linh", 3); // Linh hủy lịch 09:00 ngày 17/12, BS. Hùng (Tim mạch)
  let anOffers = await pendingOf("an");
  check("Linh hủy lịch -> An (khẩn cấp) nhận đề xuất slot 09:00", anOffers.length === 1 && anOffers[0].slot?.id === 3 || anOffers[0]?.slotId === 3, anOffers);
  const offer = anOffers[0] || {};
  const ttl = (new Date(offer.expiresAt) - new Date(offer.createdAt)) / 1000;
  check("Hạn phản hồi = createdAt + OFFER_TTL (instance test: 1 phút)", ttl === 60, { ttl, offer });
  check("Có remainingSeconds cho đồng hồ đếm ngược", typeof offer.remainingSeconds === "number" && offer.remainingSeconds > 0 && offer.remainingSeconds <= 60, offer);
  check("Huy (thường) không nhận đề xuất", (await pendingOf("huy")).length === 0);
  check("Đề xuất không giữ chỗ: slot vẫn 'available'", (await slotStatus(3)) === "available");
  const anEntry = (await waitlist()).find((e) => e.patientId === P.an || e.patient?.id === P.an);
  check("Mai thấy đề xuất đang chờ ngay trên bảng DS chờ", anEntry && anEntry.pendingOffer && anEntry.pendingOffer.id === offer.id, anEntry);
  r = await api("an", "POST", `/offers/${offer.id}/accept`, {});
  check("Chấp nhận thiếu type -> 400 'Thiếu type' (AC-3.11)", r.status === 400 && r.body.error === "Thiếu type", r);
  r = await api("an", "POST", `/offers/${offer.id}/accept`, { type: "video" });
  check("Chấp nhận type sai -> 400 (AC-3.11)", r.status === 400 && r.body.error === "Hình thức khám không hợp lệ", r);
  r = await api("huy", "POST", `/offers/${offer.id}/accept`, { type: "in_person" });
  check("Huy chấp nhận đề xuất của An -> bị chặn (403/404, RSK-01)", r.status === 403 || r.status === 404, r);
  r = await api("huy", "POST", `/offers/${offer.id}/decline`);
  check("Huy từ chối đề xuất của An -> bị chặn", r.status === 403 || r.status === 404, r);
  r = await api("an", "POST", `/offers/${offer.id}/accept`, { type: "in_person" });
  check("An chấp nhận (trực tiếp) -> 200 (AC-3.1)", r.status === 200, r);
  check("Slot chuyển 'booked'", (await slotStatus(3)) === "booked");
  const myAppts = (await api("an", "GET", "/my-appointments")).body.data;
  const newAppt = myAppts.find((a) => a.slotId === 3);
  check("Lịch 09:00 xuất hiện trong 'Lịch của tôi', trạng thái booked, type in_person", newAppt && newAppt.status === "booked" && newAppt.type === "in_person", myAppts);
  const anEntryAfter = (await api("mai", "GET", "/waiting-list?status=fulfilled")).body.data.find((e) => e.id === anEntry?.id);
  check("Mục chờ của An chuyển 'fulfilled'", anEntryAfter?.status === "fulfilled", anEntryAfter);
  r = await api("an", "POST", `/offers/${offer.id}/accept`, { type: "in_person" });
  check("Chấp nhận lần 2 -> 409", r.status === 409, r);
  r = await api("mai", "POST", `/appointments/${newAppt?.id}/confirm`);
  check("Nhân viên xác nhận lịch như luồng cũ -> confirmed", r.status === 200 && r.body.data.status === "confirmed", r);
  check("Huy vẫn không có đề xuất (slot đã được lấp)", (await pendingOf("huy")).length === 0);

  // ---------- D. Từ chối -> người kế tiếp ----------
  group = "D. Từ chối chuyển người kế tiếp"; reset();
  await addEntry("an", TM, "urgent"); await addEntry("huy", TM, "high"); await addEntry("nhi", TM, "normal");
  await bookThenCancel("linh", 3);
  let o = (await pendingOf("an"))[0];
  r = await api("an", "POST", `/offers/${o?.id}/decline`);
  check("An từ chối -> 200, trạng thái declined", r.status === 200 && r.body.data.status === "declined", r);
  await sleep(300);
  check("Huy (cao) nhận đề xuất slot 3 tự động", (await pendingOf("huy")).some((x) => (x.slot?.id ?? x.slotId) === 3), await myOffers("huy"));
  check("An vẫn ở DS chờ (active) và không được đề xuất lại", (await waitlist()).some((e) => (e.patientId ?? e.patient?.id) === P.an && e.status === "active") && (await pendingOf("an")).length === 0, await waitlist());
  r = await api("an", "POST", `/offers/${o?.id}/decline`);
  check("Từ chối lần 2 -> 409", r.status === 409, r);
  await api("huy", "POST", `/offers/${(await pendingOf("huy"))[0]?.id}/decline`); await sleep(300);
  check("Huy từ chối -> Nhi (thường) nhận", (await pendingOf("nhi")).length === 1);
  await api("nhi", "POST", `/offers/${(await pendingOf("nhi"))[0]?.id}/decline`); await sleep(300);
  check("Hết ứng viên -> không ai có đề xuất, slot giữ 'available'", (await pendingOf("an")).length === 0 && (await pendingOf("huy")).length === 0 && (await slotStatus(3)) === "available");

  // ---------- E. Xếp hạng ----------
  group = "E. Xếp hạng ưu tiên"; reset();
  await addEntry("nhi", TM, "normal"); await sleep(50);
  await addEntry("huy", TM, "normal"); await sleep(50);
  await addEntry("nam", TM, "high");
  await bookThenCancel("linh", 3);
  check("Ưu tiên thắng thời gian: Nam (cao, vào sau) được chọn trước", (await pendingOf("nam")).length === 1);
  await api("nam", "POST", `/offers/${(await pendingOf("nam"))[0]?.id}/decline`); await sleep(300);
  check("Cùng mức: Nhi (vào trước) thắng Huy", (await pendingOf("nhi")).length === 1 && (await pendingOf("huy")).length === 0);

  // ---------- F. Điều kiện lọc ----------
  group = "F. Điều kiện lọc"; reset();
  const D = "2026-12-20";
  const yDr1 = await createSlot(1, D, "09:00", "09:30");
  const xDr4 = await createSlot(4, D, "09:15", "09:45");
  await api("nhi", "POST", "/appointments", { slotId: xDr4, type: "in_person" }); // Nhi có lịch trùng giờ
  await addEntry("an", TM, "urgent", 4);   // chỉ định BS khác
  await addEntry("nhi", TM, "urgent");     // trùng giờ
  await addEntry("nam", DL, "urgent");     // sai chuyên khoa
  await addEntry("huy", TM, "normal");     // hợp lệ
  await bookThenCancel("linh", yDr1);
  check("Bỏ qua An: chỉ định bác sĩ khác (FR-007c)", (await pendingOf("an")).length === 0);
  check("Bỏ qua Nhi: trùng giờ lịch đang có (FR-007d)", (await pendingOf("nhi")).length === 0);
  check("Bỏ qua Nam: khác chuyên khoa (FR-007b)", (await pendingOf("nam")).length === 0);
  check("Chọn Huy (mức thường nhưng là người duy nhất hợp lệ)", (await pendingOf("huy")).some((x) => (x.slot?.id ?? x.slotId) === yDr1), await myOffers("huy"));

  group = "F2. Quy tắc 30 phút & 1 đề xuất/mục chờ"; reset();
  await addEntry("huy", TM, "normal");
  const soon = vnNowPlus(20), soonEnd = vnNowPlus(45);
  if (soon.date === soonEnd.date) {
    const s = await createSlot(1, soon.date, soon.time, soonEnd.time);
    await api("mai", "PUT", `/slots/${s}`, { status: "booked" });
    await api("mai", "PUT", `/slots/${s}`, { status: "available" }); await sleep(300);
    check(`Slot bắt đầu sau 20 phút (${soon.time}) -> không tạo đề xuất (≤30')`, (await pendingOf("huy")).length === 0, await myOffers("huy"));
  }
  await addEntry("an", TM, "urgent");
  await bookThenCancel("linh", 3);
  await bookThenCancel("linh", 8);
  const anP = await pendingOf("an"), huyP = await pendingOf("huy");
  check("2 slot trống cùng lúc: An chỉ giữ 1 đề xuất (D-25), slot còn lại sang Huy", anP.length === 1 && huyP.length === 1, { anP, huyP });

  // ---------- G. Mở lại slot (nhân viên chặn giờ rồi mở) ----------
  group = "G. Kích hoạt khi mở lại slot"; reset();
  await api("mai", "PUT", "/slots/8", { status: "booked" });
  await addEntry("huy", TM, "normal");
  r = await api("mai", "PUT", "/slots/8", { status: "available" }); await sleep(300);
  check("Mở lại slot bị chặn -> Engine tạo đề xuất cho Huy", r.status === 200 && (await pendingOf("huy")).length === 1, r);
  // Nhân viên hủy lịch của bệnh nhân cũng kích hoạt
  reset(); await addEntry("huy", TM, "normal");
  const appt = await api("linh", "POST", "/appointments", { slotId: 3, type: "online" });
  r = await api("mai", "POST", `/appointments/${appt.body.data.id}/cancel`); await sleep(300);
  check("Nhân viên hủy lịch -> Engine tạo đề xuất", r.status === 200 && (await pendingOf("huy")).length === 1, r);

  // ---------- H. Bị thay thế (superseded) ----------
  group = "H. Đặt trực tiếp thắng đề xuất (D-18, D-34)"; reset();
  await addEntry("an", TM, "urgent"); await addEntry("huy", TM, "normal");
  await bookThenCancel("linh", 3);
  o = (await pendingOf("an"))[0];
  r = await api("nam", "POST", "/appointments", { slotId: 3, type: "in_person" });
  check("Nam đặt trực tiếp slot đang có đề xuất -> 201 (không giữ chỗ)", r.status === 201, r);
  r = await api("an", "POST", `/offers/${o?.id}/accept`, { type: "in_person" });
  check("An chấp nhận sau đó -> 409 'Khung giờ không còn khả dụng'", r.status === 409 && r.body.error === "Khung giờ không còn khả dụng", r);
  const anAll = await myOffers("an");
  check("Đề xuất của An -> superseded, Huy không bị xét tiếp (R-27)", (anAll.find((x) => x.id === o?.id)?.status ?? "superseded") === "superseded" && (await pendingOf("huy")).length === 0, anAll);
  check("An vẫn active trong DS chờ", (await waitlist()).some((e) => (e.patientId ?? e.patient?.id) === P.an && e.status === "active"));

  // ---------- I. Gỡ mục chờ ----------
  group = "I. Gỡ mục chờ (US-06, D-29)"; reset();
  const anE = (await addEntry("an", TM, "urgent")).body.data; await addEntry("huy", TM, "normal");
  await bookThenCancel("linh", 3);
  o = (await pendingOf("an"))[0];
  r = await api("mai", "POST", `/waiting-list/${anE.id}/remove`); await sleep(300);
  check("Gỡ An -> 200, status removed", r.status === 200 && r.body.data.status === "removed", r);
  r = await api("an", "POST", `/offers/${o?.id}/accept`, { type: "in_person" });
  check("Đề xuất của An hết hiệu lực -> chấp nhận bị 409", r.status === 409, r);
  check("Slot chuyển cho Huy", (await pendingOf("huy")).length === 1);
  r = await api("mai", "POST", `/waiting-list/${anE.id}/remove`);
  check("Gỡ lần 2 -> 409 'Chỉ gỡ được mục chờ đang hoạt động'", r.status === 409, r);

  // ---------- J. Đồng thời ----------
  group = "J. Đồng thời (slide 20)"; reset();
  await addEntry("an", TM, "urgent");
  await bookThenCancel("linh", 3);
  o = (await pendingOf("an"))[0];
  const [a1, a2] = await Promise.all([api("an", "POST", `/offers/${o?.id}/accept`, { type: "in_person" }), api("an", "POST", `/offers/${o?.id}/accept`, { type: "online" })]);
  check("An bấm Chấp nhận 2 lần cùng lúc -> 1 thành công, 1 bị 409 (AC-3.5)", [a1.status, a2.status].sort().join() === "200,409", [a1, a2]);
  check("Chỉ 1 lịch hẹn trên slot 3", (await api("mai", "GET", "/appointments")).body.data.filter((x) => x.slotId === 3 && x.status !== "cancelled").length === 1);
  reset(); await addEntry("an", TM, "urgent");
  await bookThenCancel("linh", 3);
  o = (await pendingOf("an"))[0];
  const [x1, x2] = await Promise.all([api("an", "POST", `/offers/${o?.id}/accept`, { type: "in_person" }), api("nam", "POST", "/appointments", { slotId: 3, type: "in_person" })]);
  const okCount = [x1.status === 200, x2.status === 201].filter(Boolean).length;
  check("An chấp nhận đúng lúc Nam đặt trực tiếp -> đúng 1 bên thành công (AC-3.4)", okCount === 1 && ![x1.status, x2.status].includes(500), [x1, x2]);
  reset(); const anE2 = (await addEntry("an", TM, "urgent")).body.data;
  await bookThenCancel("linh", 3);
  o = (await pendingOf("an"))[0];
  const [y1, y2] = await Promise.all([api("an", "POST", `/offers/${o?.id}/accept`, { type: "in_person" }), api("mai", "POST", `/waiting-list/${anE2.id}/remove`)]);
  check("Gỡ mục chờ đúng lúc An chấp nhận -> đúng 1 bên thành công, không 500 (MA-07)", [y1.status === 200, y2.status === 200].filter(Boolean).length === 1 && ![y1.status, y2.status].includes(500), [y1, y2]);

  // ---------- K. Hết hạn (AC-4.3) ----------
  group = "K. Hết hạn đề xuất (AC-4.3)"; reset();
  await addEntry("an", TM, "urgent"); await addEntry("huy", TM, "normal");
  await bookThenCancel("linh", 3);
  o = (await pendingOf("an"))[0];
  console.log(`   ... chờ đề xuất hết hạn (TTL 1 phút, hạn ${o?.expiresAt})`);
  const deadline = new Date(o.expiresAt).getTime();
  let huyGotAt = null;
  while (Date.now() < deadline + 70000) {
    await sleep(2000);
    if ((await pendingOf("huy")).length) { huyGotAt = Date.now(); break; }
  }
  check("Quá hạn -> chuyển cho Huy, trong ≤ 60 giây sau hạn", huyGotAt && huyGotAt - deadline <= 60000, { lagMs: huyGotAt && huyGotAt - deadline });
  if (huyGotAt) console.log(`   độ trễ sau hạn: ${((huyGotAt - deadline) / 1000).toFixed(1)}s`);
  const anOld = (await myOffers("an")).find((x) => x.id === o.id);
  check("Đề xuất của An -> expired (nếu còn hiển thị) và An không còn đề xuất pending", (!anOld || anOld.status === "expired") && (await pendingOf("an")).length === 0, anOld);
  r = await api("an", "POST", `/offers/${o.id}/accept`, { type: "in_person" });
  check("An chấp nhận đề xuất đã hết hạn -> 409", r.status === 409, r);
  check("An vẫn active trong DS chờ", (await waitlist()).some((e) => (e.patientId ?? e.patient?.id) === P.an && e.status === "active"));
  await api("huy", "POST", `/offers/${(await pendingOf("huy"))[0]?.id}/decline`); await sleep(300);
  check("Huy từ chối -> An KHÔNG được đề xuất lại slot đã bỏ lỡ (FR-007e)", (await pendingOf("an")).length === 0);

  // ---------- L. Cấu hình sai thì không khởi động (D-33) ----------
  group = "L. Cấu hình (D-01, D-33)";
  for (const v of ["30", "0", "abc"]) {
    const code = await new Promise((resolve) => {
      const p = spawn("node", ["server.js"], { cwd: PROJECT, env: { ...process.env, DATABASE_URL: DB, PORT: "4321", OFFER_TTL_MINUTES: v } });
      const t = setTimeout(() => { p.kill(); resolve("still-running"); }, 6000);
      p.on("exit", (c) => { clearTimeout(t); resolve(c); });
    });
    check(`OFFER_TTL_MINUTES=${v} -> ứng dụng từ chối khởi động`, code !== "still-running" && code !== 0, code);
  }

  const fail = results.filter((x) => !x.ok);
  console.log(`\nTỔNG: ${results.length - fail.length}/${results.length} PASS`);
  require("node:fs").writeFileSync(__dirname + "/results.json", JSON.stringify(results, null, 1));
}
main().catch((e) => { console.error("SCRIPT ERROR", e); process.exit(2); });
