// public/live-app.js
import { api, connect, disconnect, clearViews, recentStats } from "./sheets.js?v=4.3";

// public/pass.js
async function renderPass(ticket, event2, date2, demo, t2) {
  await Promise.allSettled(
    ["Inter", "Lao"].map((face) => document.fonts.load("700 48px " + face))
  );
  const canvas2 = document.createElement("canvas"), ctx2 = canvas2.getContext("2d");
  const navy = "#18365f", muted = "#506780", blue = "#214b85", lime = "#d2f79d";
  const font = (size, weight = 700) => weight + " " + size + "px Inter, Lao, sans-serif";
  const segmenter = typeof Intl.Segmenter === "function" && new Intl.Segmenter("lo");
  function wrap(value, size, width, weight) {
    ctx2.font = font(size, weight);
    const lines = [];
    let line = "";
    const chars = segmenter ? Array.from(segmenter.segment(value), (v) => v.segment) : Array.from(value);
    for (const c of chars) {
      if (line && ctx2.measureText(line + c).width > width) {
        const space = line.lastIndexOf(" ");
        if (space > line.length / 2) {
          lines.push(line.slice(0, space));
          line = line.slice(space + 1);
        } else {
          lines.push(line);
          line = "";
        }
      }
      line += c;
    }
    lines.push(line);
    const step = Math.ceil(size * 1.45);
    return { lines, step, height: step * lines.length, font: ctx2.font };
  }
  const title = wrap(event2.name, 62, 950);
  const when = wrap(
    [date2, event2.venue].filter(Boolean).join("  ·  "),
    38,
    950,
    400
  );
  const name = wrap(ticket.name, 62, 960);
  const codes = [
    [t2("ລະຫັດຮ້ານ", "Store code"), ticket.store_code],
    [t2("ລະຫັດແຂກ", "Guest code"), ticket.guest_code]
  ].filter(([, value]) => value);
  const wide = codes.some(([, value]) => value.length > 12);
  const spans = codes.map(([, value]) => wrap(value, 52, wide ? 960 : 462));
  const band = wide ? spans.reduce((sum, v) => sum + v.height + 78, 0) : Math.max(...spans.map((v) => v.height)) + 78;
  const qr = qrcode(0, "M");
  qr.addData(ticket.token);
  qr.make();
  const n = qr.getModuleCount(), scale = Math.floor(774 / (n + 8)), area = (n + 8) * scale;
  const head = 148 + title.height + when.height;
  const top = head + 104 + name.height;
  const split = top + area + 6;
  canvas2.width = 1080;
  canvas2.height = split + band + 132;
  function text(value, x, y2, style, color, align = "center") {
    ctx2.fillStyle = color;
    ctx2.font = style;
    ctx2.textAlign = align;
    ctx2.textBaseline = "middle";
    ctx2.fillText(value, x, y2);
  }
  function block(v, x, y2, color, align) {
    v.lines.forEach(
      (line, i) => text(line, x, y2 + (i + 0.5) * v.step, v.font, color, align)
    );
  }
  ctx2.fillStyle = "white";
  ctx2.fillRect(0, 0, 1080, canvas2.height);
  ctx2.fillStyle = navy;
  ctx2.fillRect(0, 0, 1080, head);
  text(
    "EVENT HUB   /   " + t2("ບັດເຊີນ", "INVITATION"),
    60,
    66,
    font(34),
    lime,
    "left"
  );
  if (demo) {
    ctx2.fillStyle = lime;
    ctx2.beginPath();
    if (ctx2.roundRect) ctx2.roundRect(862, 36, 158, 58, 16);
    else ctx2.rect(862, 36, 158, 58);
    ctx2.fill();
    text("DEMO", 941, 67, font(32), navy);
  }
  block(title, 60, 100, "white", "left");
  block(when, 60, 110 + title.height, "#d9e8fc", "left");
  text(t2("ຜູ້ຖືກເຊີນ", "Invited guest"), 540, head + 64, font(37, 500), muted);
  block(name, 540, head + 92, navy);
  ctx2.fillStyle = "#000";
  const left = Math.floor((1080 - n * scale) / 2);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (qr.isDark(r, c))
        ctx2.fillRect(left + c * scale, top + (r + 4) * scale, scale, scale);
  ctx2.fillStyle = "#f1f6fd";
  ctx2.fillRect(0, split, 1080, canvas2.height - split);
  ctx2.strokeStyle = "#9bb4d3";
  ctx2.lineWidth = 3;
  ctx2.setLineDash([15, 12]);
  ctx2.beginPath();
  ctx2.moveTo(0, split);
  ctx2.lineTo(1080, split);
  ctx2.stroke();
  const sideBySide = !wide && codes.length === 2;
  if (sideBySide) {
    ctx2.fillStyle = "#c9d9ec";
    ctx2.fillRect(538, split + 42, 4, band - 22);
  }
  let y = split + 28;
  codes.forEach(([label], i) => {
    const x = sideBySide ? 270 + 540 * i : 540;
    text(label, x, y + 30, font(38, 500), muted);
    block(spans[i], x, y + 60, blue);
    if (wide) y += spans[i].height + 78;
  });
  text(
    t2(
      "ຖ້າສະແກນບໍ່ໄດ້ ໃຫ້ແຈ້ງລະຫັດແກ່ພະນັກງານ",
      "If scanning fails, show the code to staff."
    ),
    540,
    canvas2.height - 58,
    font(35, 500),
    navy
  );
  ticket.png = canvas2.toDataURL();
  ticket.blob = await new Promise((resolve) => canvas2.toBlob(resolve));
  return [
    event2.name,
    date2,
    event2.venue,
    ticket.name,
    ...codes.map(([label, value]) => label + " " + value)
  ].filter(Boolean).join(" · ");
}

// public/imports.js
var columns = [
  "full_name",
  "guest_code",
  "department",
  "phone",
  "store_code"
];
var headers = new Map([
  ["name", "full_name"],
  ["ຊື່", "full_name"],
  ["ຊື່ເຕັມ", "full_name"],
  ["ລະຫັດຮ້ານ", "store_code"],
  ["code", "guest_code"],
  ["ລະຫັດແຂກ", "guest_code"],
  ["ພະແນກ", "department"],
  ["ເບີໂທ", "phone"],
  ...columns.map((c) => [c, c])
]);
async function readExcel(file) {
  const worker = new Worker("./excel-worker.js");
  let timer2;
  try {
    return await new Promise((resolve, reject) => {
      timer2 = setTimeout(() => reject(Error("FILE_LIMIT")), 1e4);
      worker.onmessage = ({ data: { data, error } }) => error ? reject(Error(error)) : resolve(data);
      worker.onerror = () => reject(Error("BAD_WORKBOOK"));
      worker.postMessage(file);
    });
  } finally {
    clearTimeout(timer2);
    worker.terminate();
  }
}
function guestTable(table) {
  const [first = [], ...body] = table;
  const keys = first.map(
    (cell) => headers.get(
      String(cell ?? "").trim().toLowerCase().replace(/\s+/g, "_")
    )
  );
  if (!columns.slice(0, 3).every((c) => keys.includes(c)) || keys.some((k) => !k) || new Set(keys).size !== keys.length)
    throw Error("BAD_COLUMNS");
  const rows2 = [], numbers = [];
  body.forEach((cells, index) => {
    if (cells.every((cell) => !String(cell ?? "").trim())) return;
    if (cells.length > keys.length) throw Error("BAD_COLUMNS");
    numbers.push(index + 2);
    const invalid = cells.some(
      (cell) => cell != null && !["string", "number"].includes(typeof cell)
    );
    rows2.push(
      invalid ? {} : Object.fromEntries(
        keys.map((k, i) => [k, String(cells[i] ?? "").trim()])
      )
    );
  });
  if (!rows2.length) throw Error("EMPTY_FILE");
  if (rows2.length > 200 || new TextEncoder().encode(JSON.stringify(rows2)).length > 18e4)
    throw Error("FILE_LIMIT");
  return { rows: rows2, numbers };
}
async function readGuests(file) {
  if (file.size > 1e6) throw Error("FILE_LIMIT");
  if (/\.xlsx$/i.test(file.name)) return guestTable(await readExcel(file));
  if (!/\.csv$/i.test(file.name)) throw Error("BAD_WORKBOOK");
  const parsed = Papa.parse(await file.text(), { delimiter: "," });
  if (parsed.errors.length) throw Error("BAD_COLUMNS");
  return guestTable(parsed.data);
}

// public/camera.js
var stream;
var frame;
var serial = 0;
var on = false;
var canvas = document.createElement("canvas");
var ctx = canvas.getContext("2d", { willReadFrequently: true });
function decode(image, w, h, limit = 1200) {
  const scale = Math.min(1, limit / Math.max(w, h));
  canvas.width = w * scale;
  canvas.height = h * scale;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return jsQR(
    ctx.getImageData(0, 0, canvas.width, canvas.height).data,
    canvas.width,
    canvas.height
  )?.data;
}
async function readImage(file) {
  const image = await createImageBitmap(file);
  try {
    const token = decode(image, image.width, image.height);
    if (token || Math.max(image.width, image.height) <= 1200) return token;
    return decode(image, image.width, image.height, 2e3);
  } finally {
    image.close();
  }
}
function stopCamera() {
  serial++;
  cancelAnimationFrame(frame);
  stream?.getTracks().forEach((x) => x.stop());
  stream = null;
  on = false;
}
async function torch() {
  await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: !on }] });
  on = !on;
}
async function startCamera(video, submit2) {
  const id = ++serial;
  const s = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: "environment" } },
    audio: false
  });
  if (id !== serial) {
    s.getTracks().forEach((x) => x.stop());
    return;
  }
  stream = s;
  video.srcObject = s;
  await video.play();
  if (id !== serial) return;
  if (s.getVideoTracks()[0].getCapabilities?.().torch)
    document.querySelector("#torch").hidden = false;
  let lastFallback = 0, detector, last = 0;
  try {
    if ((await BarcodeDetector.getSupportedFormats()).includes("qr_code"))
      detector = new BarcodeDetector({ formats: ["qr_code"] });
  } catch {
  }
  async function tick(now) {
    if (id !== serial) return;
    if (now - last > 180 && video.readyState >= 2) {
      last = now;
      try {
        let token;
        if (detector) {
          const results = await detector.detect(video);
          if (id !== serial) return;
          token = results.find((r) => /^EH(1|SET1):/.test(r.rawValue))?.rawValue || results[0]?.rawValue;
        }
        if (!token && (!detector || now - lastFallback > 500)) {
          lastFallback = now;
          token = decode(video, video.videoWidth, video.videoHeight);
        }
        if (token && id === serial) {
          stopCamera();
          submit2(token);
          return;
        }
      } catch {
        detector = null;
      }
    }
    if (id === serial) frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}

// public/live-app.js
var $ = (s) => document.querySelector(s);
var main = $("main");
var nav = $("nav");
var dialog = $("dialog");
var lang = "lo";
var user;
var admin;
var events = [];
var event;
var page = "login";
var generation = 0;
var summary;
var filter = "";
var search = "";
var exactCode = false;
var department = "";
var offset = 0;
var selected;
var pass;
var result;
var pending;
var rows;
var batch;
var busy = false;
var delay = 15e3;
var timer;
var t = (lo, en) => lang === "lo" ? lo : en;
var esc = (x) => String(x ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
var icon = (name) => `<i data-lucide="${name}"></i>`;
var btn = (id, label, i = "", cls = "primary") => `<button type="button" data-do="${id}" class="${cls}">${i ? icon(i) : ""}${label}</button>`;
var time = (x) => new Date(x).toLocaleTimeString(lang, {
  timeZone: "Asia/Vientiane",
  hour12: false
});
var date = (x) => (/* @__PURE__ */ new Date(x + "T00:00:00+07:00")).toLocaleDateString(lang, {
  timeZone: "Asia/Vientiane",
  dateStyle: "medium"
});
var draw = () => lucide.createIcons();
var eid = () => ({ eventId: event?.event_id });
var status = (s) => ({
  open: t("ເປີດ", "Open"),
  draft: t("ຮ່າງ", "Draft"),
  closed: t("ປິດ", "Closed")
})[s];
var msg = (c) => ({
  FORBIDDEN: t("ບໍ່ມີສິດເຂົ້າ", "Access denied"),
  PASS_MISSING: t("ບໍ່ພົບບັດໃນເຄື່ອງນີ້", "Pass not on this device"),
  BAD_SETUP: t("ຂໍ້ມູນຕັ້ງຄ່າບໍ່ຖືກຕ້ອງ", "Invalid scanner setup"),
  STALE_SETUP: t(
    "ຊຸດນີ້ເກົ່າແລ້ວ. ຂໍຊຸດລ່າສຸດຈາກຜູ້ອອກບັດ",
    "Outdated list. Request the latest scanner setup."
  ),
  OWN_SETUP: t(
    "ບັດຢູ່ໃນເຄື່ອງນີ້ແລ້ວ. ໃຫ້ອີກເຄື່ອງສະແກນ QR ຕັ້ງຄ່າ",
    "Already on this device. Scan the setup QR on the other device."
  ),
  DEMO_STORAGE: t(
    "ບັນທຶກບໍ່ໄດ້. ກວດພື້ນທີ່ ແລະ ສິດບັນທຶກຂອງບຣາວເຊີ",
    "Cannot save. Check storage space and browser permissions."
  ),
  NO_PASSES: t("ອອກບັດ QR ໃຫ້ແຂກກ່ອນຕັ້ງຄ່າ", "Issue a guest pass first."),
  INVALID_QR: t("QR ບໍ່ຖືກຕ້ອງ", "Invalid QR code"),
  EVENT_CLOSED: t("ງານປິດແລ້ວ", "Event closed or outside check-in hours"),
  LIST_CHANGED: t(
    "ລາຍຊື່ ຫຼື ຍອດເຊັກອິນປ່ຽນແລ້ວ. ກະລຸນາກວດຄືນກ່ອນລົບ.",
    "Guests or arrivals changed. Review the list again before deleting."
  ),
  GUEST_CHECKED_IN: t(
    "ລົບບໍ່ໄດ້ ເພາະແຂກເຊັກອິນແລ້ວ",
    "Checked-in guests cannot be deleted."
  ),
  BAD_COLUMNS: t(
    "ກວດຫົວຖັນໃຫ້ກົງກັບແບບຟອມ",
    "Check the headers and columns against the template."
  ),
  FILE_LIMIT: t(
    "ໄຟລ໌ໃຫຍ່ເກີນໄປ. ກະລຸນາແບ່ງເປັນໄຟລ໌ນ້ອຍລົງ ບໍ່ເກີນ 200 ຄົນຕໍ່ໄຟລ໌.",
    "Split the file into smaller batches of up to 200 guests."
  ),
  BAD_WORKBOOK: t(
    "ເປີດໄຟລ໌ບໍ່ໄດ້. ກະລຸນາບັນທຶກເປັນ .xlsx ຫຼື .csv",
    "Cannot read this file. Save it as .xlsx or .csv."
  ),
  EMPTY_FILE: t("ບໍ່ພົບລາຍຊື່ແຂກໃນໄຟລ໌", "No guests found in the file."),
  DUPLICATE: t("ລະຫັດຊ້ຳ", "Duplicate code"),
  SESSION_EXPIRED: t("ກະລຸນາເຂົ້າໃໝ່", "Session expired. Sign in again."),
  INVALID_INPUT: t("ກວດຂໍ້ມູນອີກຄັ້ງ", "Check your entries"),
  OFFLINE_PENDING: t("ຂາດການເຊື່ອມຕໍ່", "Connection lost"),
  BUSY_RETRY: t("Google Sheets ຍັງບໍ່ຫວ່າງ. ປິດແຖບ Event Hub ທີ່ບໍ່ໄດ້ໃຊ້ ແລ້ວລອງໃໝ່.", "Google Sheets is busy. Close unused Event Hub tabs and retry.")
})[c] || c;
var toastTimer;
function notify(text, success = false) {
  const el = $("aside");
  el.classList.toggle("green", success);
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.hidden = true, 4500);
}
var titles = () => ({
  home: admin ? "Event Hub." : t("ເຊັກອິນ", "Check in."),
  events: t("ງານ", "Events"),
  event: t("ຂໍ້ມູນງານ", "Event details"),
  guests: t("ແຂກ", "Guests"),
  guest: t("ຂໍ້ມູນແຂກ", "Guest details"),
  import: t("ນຳເຂົ້າແຂກ", "Import guests"),
  pass: t("ບັດ QR", "Guest QR pass"),
  scan: t("ສະແກນ QR", "Scan QR"),
  result: t("ຜົນການສະແກນ", "Scan result"),
  manual: t("ຄົ້ນຫາແຂກ", "Find guest"),
  reports: t("ລາຍງານ", "Reports"),
  settings: t("ຕັ້ງຄ່າ", "Settings"),
  offline: msg("OFFLINE_PENDING")
});
var home = () => t("ໜ້າຫຼັກ", "Home");
var next = () => btn("scan", t("ສະແກນຄົນຕໍ່ໄປ", "Scan next guest"), "scan-line", "lime");
var find = () => btn("manual", titles().manual, "search", "clear");
function header() {
  const desc = page === "home" ? (admin ? t("ສະບາຍດີ", "Good day") : t("ພະນັກງານ", "Staff mode")) + " · " + (admin ? user.name : event?.gate_id || "") : event?.name || "Event Hub";
  return `<header>${page === "home" ? "" : btn("back", "", "chevron-left", "icon").replace("<button", '<button aria-label="Back"')}<div><div class="sub">${esc(desc)}</div><h1>${titles()[page]}</h1></div>${refreshButton()}${btn("settings", esc(user.name[0]), "", "avatar icon")}</header>`;
}
function navigation() {
  nav.hidden = !user || !!pending;
  if (!user) return;
  nav.innerHTML = [
    ["home", home(), "house"],
    ["guests", titles().guests, "users"],
    ["scan", t("ສະແກນ", "Scan"), "scan-line"],
    ...admin ? [["reports", titles().reports, "chart-column"]] : [],
    ["settings", t("ເພີ່ມເຕີມ", "More"), "settings"]
  ].map(([key, label, i]) => btn(key, label, i, page === key ? "chosen" : "")).join("");
}
var langBtn = () => btn("language", t("English", "ພາສາລາວ"), "languages", "clear");
var sync = () => '<div class="line green badge sync">Google Sheets · Admin</div>';
var options = (arr, v) => arr.map(
  ([key, label]) => `<option value="${esc(key)}" ${key === v ? "selected" : ""}>${esc(label)}</option>`
).join("");
function hero() {
  const { count, total } = summary, pc = total ? Math.round(count * 100 / total) : 0;
  return `<section class="hero"><div class="line"><span class="sub">${t("ງານທີ່ເລືອກ", "Active event")}</span><span class="badge">● ${status(event.status)}</span></div><select aria-label="Event" id="choose">${options(
    events.map((x) => [x.event_id, x.name]),
    event.event_id
  )}</select><p>${date(event.event_date)} · ${esc(event.venue)}</p><div class="line"><div><strong>${count}</strong> / ${total}</div><h2>${pc}%</h2></div><progress max="100" value="${pc}"></progress><small>${t("ອັດຕາການເຂົ້າຮ່ວມ", "Attendance rate")}</small></section>`;
}
var arrived = () => t("ມາແລ້ວ", "Arrived");
var waiting = () => t("ຍັງບໍ່ມາ", "Pending");
function stats() {
  return [
    ["green", "check-circle", summary.count, arrived()],
    ["amber", "clock", summary.total - summary.count, waiting()]
  ].map(
    ([c, i, n, l]) => `<div class="tile ${c}">${icon(i)}<strong>${n}</strong>${l}</div>`
  ).join("");
}
function chart() {
  const hours = summary.hours, max = Math.max(...hours, 1);
  return `<section><div class="line"><h3>${t("ຈຳນວນຕາມເວລາ", "Arrival activity")}</h3>${btn("refresh", t("ໂຫຼດໃໝ່", "Refresh"), "refresh-cw", "clear")}</div><div class="chart">${hours.map((n, i) => `<div role="img" aria-label="${i}:00 · ${n}" title="${i}:00 · ${n}" class="${n === max ? "peak" : ""}" style="height:${n * 100 / max}%"></div>`).join("")}</div><small class="line"><span>00:00</span><span>12:00</span>23:00</small></section>`;
}
var empty = () => `<p>${t("ບໍ່ມີຂໍ້ມູນ", "No records yet")}</p>`;
function dashboard() {
  const latest = `<section><h3>${t("ເຊັກອິນຫຼ້າສຸດ", "Latest arrivals")}</h3>${summary.latest.map((g) => `<div class="line"><b>${esc(g.full_name)}</b><small>${time(g.checked)}</small></div>`).join("") || empty()}</section>`;
  if (!admin)
    return sync() + hero() + btn("scan", t("ເລີ່ມສະແກນ", "Start scanning"), "scan-line", "lime") + '<div class="grid">' + stats() + "</div>" + latest + find() + btn("refresh", t("ໂຫຼດໃໝ່", "Refresh"), "refresh-cw", "");
  return hero() + `<div class="grid"><button data-do="scan" class="tile scan blue">${icon("scan-line")}<h2>${titles().scan}</h2><small>${t("ເຊັກອິນດ່ວນ", "Fast check-in")}</small><span class="button primary">${icon("camera")} ${t("ເປີດກ້ອງ", "Open scanner")}</span></button>${stats()}${btn("guests", titles().guests, "users", "tile")}${btn("reports", titles().reports, "chart-column", "tile")}</div>${chart()}${latest}<div class="row wide">${btn("events", titles().events, "calendar", "")}</div>`;
}
function reports() {
  return hero() + chart() + `<section><h3>${t("ຕາມພະແນກ", "By department")}</h3>${summary.departments.map((d) => `<div><div class="line">${esc(d.name)}<b>${d.count} / ${d.total}</b></div><progress max="${d.total}" value="${d.count}"></progress></div>`).join("") || empty()}${filters(summary.allDepartments)}${btn("export", t("ສົ່ງອອກ CSV", "Export filtered CSV"), "download")}</section>`;
}
var tabs = (items) => `<div class="tabs">${items.map(([k, l]) => btn("filter:" + k, l, "", filter === k ? "chosen" : "")).join("")}</div>`;
function filters(depts) {
  return tabs([
    ["", t("ທັງໝົດ", "All")],
    ["arrived", arrived()],
    ["pending", waiting()]
  ]) + `<select aria-label="Department" id="dept">${options([["", t("ທຸກພະແນກ", "All departments")], ...depts.map((d) => [d, d])], department)}</select>`;
}
var input = (key, label, value = "", type = "text", required = true) => `<label>${label}<input name="${key}" type="${type}" value="${esc(value)}" maxlength="150" ${required ? "required" : ""}></label>`;
var submit = (label) => `<button class="primary">${icon("check")}${label}</button>`;
var save = () => t("ບັນທຶກ", "Save");
function eventList() {
  return btn("new-event", t("ສ້າງງານ", "Create event"), "plus") + tabs([
    ["", t("ທັງໝົດ", "All")],
    ...["draft", "open", "closed"].map((k) => [k, status(k)])
  ]) + (events.map(
    (x, i) => filter && filter !== x.status ? "" : `<section><div class="line"><h2>${esc(x.name)}</h2><span class="badge">${status(x.status)}</span></div><p>${date(x.event_date)} · ${esc(x.venue)}</p><div class="row">${btn("open:" + i, t("ເລືອກ", "Select"), "calendar")}${btn("edit:" + i, t("ແກ້ໄຂ", "Edit"), "pencil", "")}</div></section>`
  ).join("") || empty());
}
function eventForm() {
  const v = selected || {}, local = (x) => x ? new Date(Date.parse(x) + 252e5).toISOString().slice(0, 16) : "";
  return `<section><form>${input("name", t("ຊື່ງານ", "Event name"), v.name)}${input("event_date", t("ວັນທີ", "Date"), v.event_date, "date")}${input("starts_at", t("ເລີ່ມ", "Start") + " · UTC+7", local(v.starts_at), "datetime-local")}${input("ends_at", t("ສິ້ນສຸດ", "End") + " · UTC+7", local(v.ends_at), "datetime-local")}${input("venue", t("ສະຖານທີ່", "Venue"), v.venue)}${input("capacity", t("ຄວາມຈຸ", "Capacity (optional)"), v.capacity, "number", false)}<label>${t("ສະຖານະ", "Status")}<select name="status">${options(
    ["draft", "open", "closed"].map((k) => [k, status(k)]),
    v.status
  )}</select></label>${submit(save())}</form></section>`;
}
function guestForm() {
  const v = selected || {};
  const remove = !selected ? "" : selected.checked ? `<p>${msg("GUEST_CHECKED_IN")}</p>` : btn("delete-guest", t("ລົບແຂກ", "Delete guest"), "trash-2", "red");
  return `<section><form>${input("full_name", t("ຊື່ເຕັມ", "Full name"), v.full_name)}${input("guest_code", t("ລະຫັດແຂກ", "Guest code"), v.guest_code)}${input("store_code", t("ລະຫັດຮ້ານ (ຖ້າມີ)", "Store code (optional)"), v.store_code, "text", false)}${input("department", t("ພະແນກ", "Department"), v.department)}${input("phone", t("ເບີໂທ", "Phone (optional)"), v.phone, "tel", false)}${submit(selected ? save() : t("ບັນທຶກ ແລະ ສ້າງ QR", "Save & generate QR"))}</form>${remove}</section>`;
}
var guests = [];
var guestCodes = (g) => [
  g.store_code && t("ຮ້ານ ", "Store ") + g.store_code,
  t("ແຂກ ", "Guest ") + g.guest_code
].filter(Boolean).map(esc).join(" · ");
function guestActions() {
  return admin && page === "guests" ? `<div class="row">${btn("new-guest", t("ເພີ່ມແຂກ", "Add guest"), "plus")}${btn("import", t("ນຳເຂົ້າ Excel / CSV", "Import Excel / CSV"), "upload", "")}</div>` : "";
}
async function list(generationId) {
  const r = await api("guests.list", {
    ...eid(),
    ...exactCode ? { code: search } : { search },
    department,
    filter,
    page: offset
  });
  if (generationId !== generation) return "";
  guests = r.rows;
  const clearList = admin && page === "guests" && r.eventTotal ? `<div class="line roster-tools"><b>${t("ແຂກທັງໝົດ", "All guests")} · ${r.eventTotal}</b>
      ${btn("delete-all", t("ລົບລາຍຊື່ທັງໝົດ", "Delete all guests"), "trash-2", "red")}</div>` : "";
  return guestActions() + `<form class="line"><input aria-label="Search" name="search" placeholder="${t("ຊື່ / ລະຫັດແຂກ / ລະຫັດຮ້ານ", "Name / guest code / store code")}" value="${esc(search)}"><button class="icon" aria-label="Search">${icon("search")}</button></form>${filters(r.departments)}<section>${clearList}${guests.map((g, i) => `<div class="person"><span class="avatar">${esc(g.full_name[0])}</span>${btn("person:" + i, esc(g.full_name) + `<small>${esc(g.department)} · ${guestCodes(g)}</small>`, "", "grow")}<span class="badge ${g.checked ? "green" : "amber"}">${g.checked ? arrived() : waiting()}</span>${admin && page === "guests" && !g.checked ? btn("qr:" + i, "", "qr-code", "icon").replace("<button", '<button aria-label="QR"') : ""}</div>`).join("") || empty()}<div class="line">${offset ? btn("prev", "", "chevron-left", "icon") : ""}<small>${offset * 20 + (r.total ? 1 : 0)}–${offset * 20 + guests.length} / ${r.total}</small>${offset * 20 + 20 < r.total ? btn("next", "", "chevron-right", "icon") : ""}</div></section>`;
}
async function reviewDeletion() {
  const current = generation;
  const target = eid();
  const { name, count, arrived: arrived2, revision } = await api(
    "guests.deletePreview",
    target
  );
  if (current !== generation) return;
  if (!count) return go("guests");
  modal(`<h2>${t("ລົບລາຍຊື່ທັງໝົດບໍ?", "Delete all guests?")}</h2>
    <b>${esc(name)}</b>
    <p>${t("ແຂກທັງໝົດ " + count + " ຄົນ ໃນນັ້ນເຊັກອິນແລ້ວ " + arrived2 + " ຄົນ", count + " guests, including " + arrived2 + " already checked in.")}</p>
    <p class="red warning">${t("ລົບທຸກໜ້າ ແລະ ທຸກພະແນກ ເຖິງວ່າຈະກຳລັງກັ່ນຕອງຢູ່. ບັດ QR ເກົ່າຈະໃຊ້ບໍ່ໄດ້ ແລະ ຍອດຈະເປັນ 0. ກູ້ຄືນບໍ່ໄດ້.", "This includes all pages and departments, even with filters on. Old passes will stop working and totals will reset to zero. This cannot be undone.")}</p>
    <small>${t("ບັນທຶກການເຊັກອິນຈະຍັງຢູ່.", "Historical check-in records will be retained.")}</small>
    <button class="red confirm-all" type="submit">${icon("trash-2")}${t("ຢືນຢັນລົບທັງໝົດ", "Confirm deletion of all guests")}</button>`);
  const form = dialog.querySelector("form");
  form.querySelector("[data-do=cancel]").focus();
  form.onsubmit = (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    run(form.querySelector(".confirm-all"), async () => {
      form.querySelector("[data-do=cancel]").disabled = true;
      dialog.oncancel = (e) => e.preventDefault();
      try {
        const result2 = await api("guests.deleteAll", {
          ...target,
          revision,
          count
        });
        selected = summary = null;
        notify(
          t(
            "ລົບແຂກແລ້ວ " + result2.count + " ຄົນ",
            "Deleted " + result2.count + " guests."
          ),
          true
        );
        await go("guests");
      } finally {
        dialog.oncancel = null;
      }
    });
  };
}
function filePicker(id) {
  const photo = id === "photo";
  const title = photo ? t("ອ່ານ QR ຈາກຮູບ", "Scan QR from an image") : t("ນຳເຂົ້າລາຍຊື່ແຂກ", "Upload guest list");
  const choose = photo ? t("ເລືອກຮູບ", "Choose image") : t("ເລືອກໄຟລ໌", "Choose file");
  const hint = photo ? "PNG · JPG · WebP" : "Excel (.xlsx) · CSV UTF-8";
  return `<label class="file-picker ${photo ? "photo-picker" : "sheet-picker"}">
    <input type="file" id="${id}" accept="${photo ? "image/*" : ".xlsx,.csv"}" aria-label="${title}" aria-describedby="${id}-hint">
    <span class="file-art" aria-hidden="true">${icon(photo ? "qr-code" : "sheet")}<span>${icon(photo ? "image" : "plus")}</span></span>
    <span class="file-copy">
      <b>${title}</b>
      <small id="${id}-hint">${hint}${photo ? "" : `<br>${t("ສູງສຸດ 200 ຄົນຕໍ່ໄຟລ໌", "Up to 200 guests")} · 1 MB`}</small>
      <span class="file-state" aria-live="polite"></span>
    </span>
    <span class="file-action">${icon("upload")}<span>${choose}</span></span>
    <span class="drop-hint">${t("ຫຼື ລາກໄຟລ໌ມາວາງທີ່ນີ້", "or drag and drop here")}</span>
    <span class="drop-target" aria-hidden="true">${icon("download")}${t("ວາງໄຟລ໌ທີ່ນີ້", "Drop file here")}</span>
  </label>`;
}
async function processFile(input2, file) {
  if (!file || input2.disabled) return;
  const picker = input2.closest(".file-picker");
  const state = picker.querySelector(".file-state");
  const photo = input2.id === "photo";
  input2.disabled = true;
  picker.dataset.state = "loading";
  state.textContent = photo ? t("ກຳລັງອ່ານ QR…", "Reading QR…") : t("ກຳລັງກວດລາຍຊື່…", "Checking guests…");
  try {
    if (photo) {
      if (!file.type.startsWith("image/")) throw Error("BAD_IMAGE");
      stopCamera();
      const token = await readImage(file).catch(() => {
        throw Error("BAD_IMAGE");
      });
      if (!token) throw Error("NO_QR");
      if (input2.isConnected) await scanToken(token);
      return;
    }
    await preview(file);
    if (!input2.isConnected) return;
    picker.dataset.state = "ready";
    state.textContent = file.name + " · " + Math.max(1, Math.ceil(file.size / 1024)) + " KB";
    picker.querySelector(".file-action span").textContent = t(
      "ປ່ຽນໄຟລ໌",
      "Change file"
    );
  } catch (err) {
    if (!input2.isConnected) return;
    picker.dataset.state = "error";
    state.textContent = file.name;
    const message = photo ? t(
      "ອ່ານຮູບບໍ່ໄດ້ ກະລຸນາເລືອກຮູບ QR ໃໝ່",
      "Cannot open this image. Choose another QR image."
    ) : msg(err.message);
    if (photo) state.textContent = message;
    else
      $("#preview").innerHTML = `<section class="red">${esc(message)}</section>`;
    picker.querySelector(".file-action span").textContent = t(
      "ລອງໃໝ່",
      "Try again"
    );
  } finally {
    input2.value = "";
    input2.disabled = false;
  }
}
for (const type of ["dragenter", "dragover", "dragleave", "drop"]) {
  main.addEventListener(type, (ev) => {
    const picker = ev.target.closest(".file-picker");
    if (!picker) return;
    if (type === "dragleave") {
      if (!picker.contains(ev.relatedTarget))
        picker.classList.remove("dragging");
      return;
    }
    if (!ev.dataTransfer.types.includes("Files")) return;
    ev.preventDefault();
    const input2 = picker.querySelector("input");
    if (type === "drop") {
      picker.classList.remove("dragging");
      const files = ev.dataTransfer.files;
      if (files.length !== 1)
        return notify(t("ເລືອກຄັ້ງລະ 1 ໄຟລ໌", "Choose one file at a time."));
      return processFile(input2, files[0]);
    }
    ev.dataTransfer.dropEffect = input2.disabled ? "none" : "copy";
    picker.classList.toggle("dragging", !input2.disabled);
  });
}
function scanToken(token) {
  return check({ token: token.trim() });
}
function scanner() {
  return sync() + `<section class="camera"><div class="line">${t("ກ້ອງ", "Camera preview")}<div id="torch" hidden>${btn("torch", "Torch", "zap", "lime")}</div></div><div class="frame"><video muted playsinline></video>${icon("scan")}</div><span id="permission"></span>${btn("camera", t("ເປີດກ້ອງ", "Start camera"), "camera", "lime")}</section>
    <section><form>${input("lookupCode", t("ສະແກນບໍ່ໄດ້? ໃສ່ລະຫັດຮ້ານ ຫຼື ລະຫັດແຂກ", "Can't scan? Enter store or guest code"))}<button class="primary">${icon("search")}${t("ຄົ້ນຫາດ້ວຍລະຫັດ", "Find by code")}</button></form></section>
    <div id="scan-stats">${scanStats()}</div><section>${filePicker("photo")}<form>${input("token", t("ລະຫັດ QR", "QR token / USB reader"))}${submit(t("ກວດສອບ", "Verify"))}</form></section>${find()}`;
}
function outcome() {
  const dup = result.result === "ALREADY_CHECKED_IN", bad = result.error;
  const label = bad ? msg(bad) : dup ? t("ເຊັກອິນແລ້ວ", "Already checked in") : t("ເຊັກອິນສຳເລັດ", "Check-in successful");
  return `<section class="result center"><i class="${bad ? "red" : dup ? "amber" : "green"}" data-lucide="${bad ? "x" : dup ? "triangle-alert" : "check"}"></i><h2>${esc(label)}</h2>${bad ? `<p>${bad === "PASS_MISSING" ? t("ກວດຊື່ງານ ແລະ ໃຊ້ບັດລ່າສຸດ. ຖ້າອອກບັດຢູ່ອີກເຄື່ອງ ໃຫ້ສະແກນ QR ຕັ້ງຄ່າລ່າສຸດຈາກເຄື່ອງນັ້ນກ່ອນ.", "Check the event and use the latest pass. For another device, scan its latest setup QR first.") : t("ກວດງານ ຫຼື ຄົ້ນຫາແຂກ", "Check the selected event or search the guest list.")}</p>` : `<h3>${esc(result.name)}</h3><p>${esc(result.gate)} · ${dup ? t("ເວລາເດີມ", "Original time") : t("ເວລາເຊີບເວີ", "Server time")}</p><strong>${time(result.time)}</strong>`}</section>${bad === "PASS_MISSING" ? btn("scan", t("ສະແກນ QR ຕັ້ງຄ່າ", "Scan setup QR"), "scan-line") : next()}${find()}`;
}
async function check(payload) {
  if (busy) return;
  if (payload)
    pending = {
      action: payload.token !== void 0 ? "attendance.checkIn" : "attendance.manualCheckIn",
      data: { ...eid(), gateId: event.gate_id, ...payload },
      id: crypto.randomUUID()
    };
  if (!pending) return;
  stopCamera();
  clearTimeout(timer);
  busy = true;
  nav.hidden = true;
  main.innerHTML = '<section class="sheet-progress" role="status">' + t("ກຳລັງໂຫຼດຂໍ້ມູນ…", "Loading…") + "</section>";
  try {
    const { action, data, id } = pending;
    result = await api(action, data, id);
    if (result.result !== "ALREADY_CHECKED_IN") navigator.vibrate?.(90);
  } catch (e) {
    if (!user) return;
    if (["OFFLINE_PENDING", "BUSY_RETRY", "RATE_LIMIT"].includes(e.message))
      return go("offline");
    result = { error: e.message };
  } finally {
    busy = false;
  }
  pending = null;
  go("result");
}
function offline() {
  return `<section class="result center"><i class="amber" data-lucide="cloud-off"></i><h2>${t("ລໍຖ້າການຢືນຢັນ", "Awaiting confirmation")}</h2><p>${t("ຍັງບໍ່ໄດ້ຢືນຢັນ. ຢ່າປິດໜ້ານີ້", "One pending scan. Keep this page open. Do not count this guest yet.")}</p>${btn("retry", t("ລອງໃໝ່", "Retry sync"), "refresh-cw")}</section>`;
}
async function qrPass() {
  const ticket = pass;
  const alt = await renderPass(
    ticket,
    event,
    date(event.event_date),
    false,
    t
  );
  return `<div class="center pass"><img alt="${esc(alt)}" src="${ticket.png}"><small>${t("ບັນທຶກບັດຕອນນີ້. ການອອກໃໝ່ຈະຍົກເລີກບັດເກົ່າ", "Save now. Reissuing invalidates the previous pass.")}</small></div>${btn("share", t("ແບ່ງປັນ QR", "Share QR image"), "share-2")}<div class="row">${btn("download", t("ບັນທຶກ", "Save PNG"), "download", "")}${btn("print", t("ພິມ", "Print"), "printer", "")}</div>`;
}
function download(url, name) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
}
function csv(data) {
  const url = URL.createObjectURL(
    new Blob(
      [
        "\uFEFF",
        Papa.unparse(data, { escapeFormulae: /^\s*[=+@-]|^[\t\r\n]/ })
      ],
      { type: "text/csv;charset=utf-8" }
    )
  );
  download(url, "event-hub.csv");
  setTimeout(() => URL.revokeObjectURL(url), 5e3);
}
function importer() {
  return `<section>
    <h3>${t("ແບບຟອມລາຍຊື່ແຂກ", "Guest list templates")}</h3>
    <div class="row">${btn("excel-template", "Excel (.xlsx)", "download")}${btn("template", "CSV", "download", "")}</div>
    <p>${t("ຕື່ມຊື່ເຕັມ, ລະຫັດແຂກ, ພະແນກ, ເບີໂທ ແລະ ລະຫັດຮ້ານ (ຖ້າມີ) ໃນແຜ່ນງານທຳອິດ. ໃຊ້ຮູບແບບຂໍ້ຄວາມເພື່ອຮັກສາເລກ 0 ນຳໜ້າ.", "Fill in the first sheet with name, guest code, department and optional phone and store code. Use text for leading zeros.")}</p>
    <small>${columns.join(" · ")}</small>
    </section>
    <section>${filePicker("csv")}</section>
    <div id="preview" aria-live="polite"></div>`;
}
async function preview(file) {
  const pane = $("#preview");
  rows = batch = null;
  pane.replaceChildren();
  const { rows: parsed, numbers } = await readGuests(file);
  if (!pane.isConnected) return;
  const v = await api("guests.importPreview", { ...eid(), rows: parsed });
  if (!pane.isConnected) return;
  const errors = new Map(v.errors.map((x) => [x.row - 2, x.error]));
  rows = parsed.filter((_, i) => !errors.has(i));
  batch = crypto.randomUUID();
  const lines = parsed.map(
    (g, i) => `<div class="person">
      <small>#${numbers[i]}</small>
      <div class="grow"><b>${esc(g.full_name)}</b>
      <small>${[g.guest_code, g.store_code, g.department, g.phone].filter(Boolean).map(esc).join(" · ")}</small>
      ${errors.has(i) ? `<small class="red">${esc(msg(errors.get(i)))}</small>` : ""}</div>
      ${icon(errors.has(i) ? "alert-circle" : "check")}
    </div>`
  ).join("");
  pane.innerHTML = `<section><h2>${t("ກວດການນຳເຂົ້າ", "Import preview")}</h2>
      <div class="grid"><div class="tile green">${t("ຖືກຕ້ອງ", "Valid")}<strong>${v.count}</strong></div><div class="tile amber">${t("ຜິດພາດ", "Errors")}<strong>${v.errors.length}</strong></div></div>
      <div class="import-list" tabindex="0">${lines}</div>
      ${v.count ? btn("commit", t("ຢືນຢັນນຳເຂົ້າ " + v.count + " ຄົນ", "Import " + v.count + " valid guests"), "check") : ""}
      </section>`;
  draw();
}
function settings() {
  return sync() + "<section>" + langBtn() + btn("events", titles().events, "calendar") + btn("refresh", t("ໂຫຼດໃໝ່", "Refresh"), "refresh-cw", "") + btn("disconnect", t("ຕັດການເຊື່ອມຕໍ່", "Disconnect"), "log-out", "clear") + "</section>";
}
function modal(html) {
  dialog.innerHTML = "<form>" + html + btn("cancel", t("ຍົກເລີກ", "Cancel"), "", "clear") + "</form>";
  dialog.showModal();
  draw();
}
function poll() {
  clearTimeout(timer);
  if (!["home", "reports"].includes(page) || !event || document.hidden) return;
  const g = generation;
  timer = setTimeout(async () => {
    if (g !== generation || document.hidden) return;
    try {
      const data = await api(
        "dashboard.get",
        page === "reports" && (department || filter) ? { ...eid(), department, filter } : eid()
      );
      if (g !== generation) return;
      summary = data;
      delay = 15e3;
      if (!main.contains(document.activeElement)) renderSummary();
    } catch (err) {
      if (g !== generation) return;
      delay = Math.min(delay * 2, 12e4);
      notify(msg(err.message));
      if (err.message === "FORBIDDEN") return go("home");
    }
    poll();
  }, delay);
}
function renderSummary() {
  main.innerHTML = header() + (page === "home" ? dashboard() : reports());
  draw();
}
async function go(to, keep = false) {
  const g = ++generation;
  clearTimeout(timer);
  stopCamera();
  dialog.close();
  dialog.innerHTML = "";
  if (to !== "pass") pass = null;
  if (to !== "import") rows = null;
  if (!["guests", "manual"].includes(to)) guests = [];
  if (!keep) {
    filter = department = search = "";
    exactCode = false;
    offset = 0;
  }
  page = to;
  document.documentElement.lang = lang;
  main.className = page === "home" && admin ? "home" : "";
  navigation();
  main.innerHTML = '<section class="sheet-progress" role="status">' + t("ກຳລັງໂຫຼດຂໍ້ມູນ…", "Loading…") + "</section>";
  if (!keep) scrollTo(0, 0);
  try {
    if (["events", "home"].includes(page) || !event && !["settings", "event"].includes(page)) {
      const fresh = await api("events.list");
      if (g !== generation) return;
      events = fresh;
      event = events.find((x) => x.event_id === event?.event_id) || events[0];
    }
    let html;
    if (!event && !["events", "event", "settings", "team"].includes(page))
      html = '<section class="first-event"><h2>' + t("ຍັງບໍ່ມີງານ", "No events yet") + "</h2><p>" + t("ສ້າງງານທຳອິດເພື່ອເພີ່ມແຂກ ແລະ ອອກບັດ QR.", "Create your first event to add guests and issue QR passes.") + "</p>" + btn("new-event", t("ສ້າງງານ", "Create event"), "plus") + "</section>";
    else {
      if (page === "scan") summary = recentStats(eid());
      if (page === "guests") {
        main.innerHTML = header() + guestActions() + main.innerHTML;
        draw();
      }
      if (["home", "reports"].includes(page)) {
        const data = await api(
          "dashboard.get",
          page === "reports" && (department || filter) ? { ...eid(), department, filter } : eid()
        );
        if (g !== generation) return;
        summary = data;
      }
      html = await {
        home: dashboard,
        events: eventList,
        event: eventForm,
        guests: list,
        guest: guestForm,
        manual: list,
        pass: qrPass,
        import: importer,
        scan: scanner,
        result: outcome,
        offline,
        reports,
        settings
      }[page](g);
    }
    if (g !== generation) return;
    main.innerHTML = (page === "offline" ? `<h1>${titles().offline}</h1>` : header()) + html;
    draw();
    poll();
  } catch (err) {
    if (g === generation) {
      main.innerHTML = `<section>${esc(msg(err.message))}${btn("refresh", t("ລອງໃໝ່", "Retry"), "refresh-cw")}</section>`;
      draw();
    }
  }
}
async function act(action) {
  const [k, i] = action.split(":");
  if (Object.hasOwn(titles(), k)) return go(k);
  switch (k) {
    case "back":
      return go(
        {
          guest: "guests",
          import: "guests",
          pass: "guests",
          event: "events",
          result: "scan",
          manual: "scan"
        }[page] || "home"
      );
    case "language":
      lang = lang === "lo" ? "en" : "lo";
      return go(page);
    case "disconnect":
      disconnect();
      return location.reload();
    case "scan-stats": {
      const g = generation;
      const data = await api("dashboard.get", eid());
      const panel = document.getElementById("scan-stats");
      if (g !== generation || !panel) return;
      summary = data;
      panel.innerHTML = '<div class="grid">' + stats() + "</div>";
      draw();
      return;
    }
    case "refresh":
      clearViews();
      return go(page, true);
    case "filter":
      filter = i;
      offset = 0;
      return go(page, true);
    case "prev":
    case "next":
      offset += k === "next" ? 1 : -1;
      return go(page, true);
    case "new-event":
    case "edit":
      selected = events[i];
      return go("event");
    case "open":
      event = events[i];
      return go("home");
    case "new-guest":
      selected = null;
      return go("guest");
    case "delete-all":
      return reviewDeletion();
    case "delete-guest":
      return modal(`<h2>${t("ລົບແຂກຄົນນີ້ບໍ?", "Delete this guest?")}</h2>
        <b>${esc(selected.full_name)} · ${esc(selected.guest_code)}</b>
        <p>${esc(event.name)}</p>
        <p>${t("ຊື່ຈະຖືກລົບອອກຈາກງານນີ້ ແລະ ບັດ QR ເກົ່າຈະໃຊ້ບໍ່ໄດ້ອີກ.", "This removes the guest from this event and invalidates their QR pass.")}</p>
        ${btn("confirm-delete", t("ຢືນຢັນລົບ", "Confirm deletion"), "trash-2", "red")}`);
    case "confirm-delete":
      await api("guests.delete", { ...eid(), guestId: selected.guest_id });
      selected = null;
      notify(t("ລົບແຂກແລ້ວ", "Guest deleted."), true);
      return go("guests");
    case "person":
      selected = guests[i];
      if (admin && page === "guests") return go("guest");
      return modal(
        `<h2>${esc(selected.full_name)}</h2><p>${guestCodes(selected)} · ${esc(selected.department)}</p>${input("reason", t("ເຫດຜົນເຊັກອິນດ້ວຍມື", "Manual check-in reason"), exactCode ? t("ສະແກນ QR ບໍ່ໄດ້", "QR unreadable") : "")}${submit(t("ຢືນຢັນ", "Confirm check-in"))}`
      );
    case "cancel":
      return dialog.close();
    case "qr": {
      const x = guests[i];
      if (x.issued && !confirm(
        t(
          "ຍົກເລີກ QR ເກົ່າ ແລະ ອອກໃໝ່?",
          "Invalidate the old QR and issue a new one?"
        )
      ))
        return;
      pass = await api(x.issued ? "qr.rotate" : "qr.issue", {
        ...eid(),
        guestId: x.guest_id
      });
      return go("pass");
    }
    case "print":
      return print();
    case "share": {
      const file = new File([pass.blob], "pass.png", { type: "image/png" });
      if (pass.blob && navigator.canShare?.({ files: [file] }))
        return navigator.share({ files: [file] });
    }
    case "download":
      return download(pass.png, "pass.png");
    case "excel-template":
      return download("./guests.xlsx", "Event-Hub-Guests.xlsx");
    case "template":
      return csv([columns]);
    case "commit": {
      const input2 = $("#csv");
      input2.disabled = true;
      try {
        const { count } = await api(
          "guests.importCommit",
          { ...eid(), rows },
          batch
        );
        if (!input2.isConnected) return;
        notify(
          t("ນຳເຂົ້າແຂກແລ້ວ " + count + " ຄົນ", "Imported " + count + " guests."),
          true
        );
        return go("guests");
      } finally {
        input2.disabled = false;
      }
    }
    case "export": {
      const data = await api("reports.export", eid());
      return csv([
        ...[columns.concat("checked")],
        ...data.filter(
          (g) => (!filter || (g.checked ? "arrived" : "pending") === filter) && (!department || department === g.department)
        ).map((g) => [...columns.map((c) => g[c]), g.checked])
      ]);
    }
    case "retry":
      return check();
    case "torch":
      return torch();
    case "camera":
      stopCamera();
      try {
        await startCamera($("video"), scanToken);
      } catch {
        stopCamera();
        if ($("#permission"))
          $("#permission").textContent = t(
            "ກ້ອງບໍ່ພ້ອມ. ເລືອກຮູບ ຫຼື ຄົ້ນຫາ",
            "Camera unavailable. Allow access, upload an image or find a guest."
          );
      }
      return;
  }
}
async function submitData(data) {
  if ("lookupCode" in data) {
    search = data.lookupCode.trim();
    if (!search) return;
    exactCode = true;
    offset = 0;
    filter = department = "";
    scrollTo(0, 0);
    return go("manual", true);
  }
  if ("search" in data) {
    exactCode = false;
    search = data.search;
    offset = 0;
    return go(page, true);
  }
  switch (page) {
    case "event":
      for (const k of ["starts_at", "ends_at"])
        data[k] = (/* @__PURE__ */ new Date(data[k] + "+07:00")).toISOString();
      event = await api(selected ? "events.update" : "events.create", {
        event: data,
        ...selected ? { eventId: selected.event_id } : {}
      });
      return go("home");
    case "guest":
      if (selected) {
        await api("guests.update", {
          ...eid(),
          guestId: selected.guest_id,
          guest: data
        });
        return go("guests");
      }
      pass = await api("guests.create", { ...eid(), guest: data });
      return go("pass");
    case "scan":
      return scanToken(data.token);
    default:
      dialog.close();
      return check({ guestId: selected.guest_id, reason: data.reason });
  }
}
async function run(el, fn) {
  if (el?.disabled) return;
  if (el) el.disabled = true;
  try {
    await fn();
  } catch (err) {
    if (err.name !== "AbortError") {
      if (dialog.open) dialog.close();
      notify(msg(err.message));
    }
  } finally {
    if (el) el.disabled = false;
  }
}
document.onclick = (e) => {
  const b = e.target.closest("[data-do]");
  if (b) run(b, () => act(b.dataset.do));
};
document.onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  run(e.submitter, () => submitData(data));
};
document.onchange = (e) => run(null, async () => {
  const x = e.target;
  if (x.id === "choose") {
    event = events.find((v) => v.event_id === x.value);
    return go(page);
  }
  if (x.id === "dept") {
    department = x.value;
    offset = 0;
    return go(page, true);
  }
  if (x.files?.length) return processFile(x, x.files[0]);
});
document.onvisibilitychange = () => {
  if (document.hidden) stopCamera();
  poll();
};
window.onpagehide = stopCamera;
window.ononline = () => {
  if (pending) check();
};
window.onoffline = () => notify(msg("OFFLINE_PENDING"));
function scanStats() {
  return summary ? '<div class="grid">' + stats() + "</div>" : btn("scan-stats", t("ເບິ່ງຍອດເຊັກອິນ", "Show check-in totals"), "chart-column", "clear");
}
function refreshButton() {
  if (!["events", "guests", "manual"].includes(page) && !(page === "home" && !event)) return "";
  const label = t("ໂຫຼດໃໝ່", "Refresh");
  return btn("refresh", "", "refresh-cw", "icon").replace("<button", `<button aria-label="${label}" title="${label}"`);
}
var join = document.querySelector("#join");
var alternate = document.querySelector("#alternate");
var notice = document.querySelector("#notice");
window.addEventListener("sheets-wait", ({ detail }) => {
  const target = notice.isConnected ? notice : main.querySelector(".sheet-progress");
  if (target) target.textContent = t("ກຳລັງລໍຖ້າ Google Sheets · ລອງໃໝ່ ", "Waiting for Google Sheets · Retry ") + detail + "/3";
});
async function enter(popup) {
  join.disabled = alternate.disabled = true;
  notice.removeAttribute("data-error");
  notice.textContent = popup ? "ເປີດໜ້າຕ່າງ Google ຄ້າງໄວ້ ແລ້ວກັບມາໜ້ານີ້." : "ກຳລັງກວດບັນຊີ Google…";
  try {
    await connect(popup);
    notice.textContent = "ກຳລັງໂຫຼດຂໍ້ມູນງານ…";
    user = await api("auth.me");
    admin = user.role === "admin";
    await go("home");
  } catch (err) {
    disconnect();
    notice.dataset.error = "true";
    notice.textContent = {
      BUSY_RETRY: "Google Sheets ຍັງບໍ່ຫວ່າງ. ກະລຸນາປິດແຖບ Event Hub ທີ່ບໍ່ໄດ້ໃຊ້ ແລ້ວລອງໃໝ່.",
      NO_LINK: "ຍັງເຊື່ອມຕໍ່ບໍ່ໄດ້. ກວດວ່າ Apps Script ໃຊ້ EH4 ແລ້ວ ຫຼື ລອງເຂົ້າບັນຊີ Google ໃນໜ້າຕ່າງໃໝ່.",
      BLOCKED: "ກະລຸນາອະນຸຍາດໃຫ້ເວັບນີ້ເປີດໜ້າຕ່າງໃໝ່ ແລ້ວລອງອີກຄັ້ງ.",
      FORBIDDEN: "ກະລຸນາໃຊ້ບັນຊີ Google ຂອງ Admin.",
      SCHEMA: "ກະລຸນາກວດຫົວຖັນໃນ Google Sheets."
    }[err.message] || "ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໄດ້. ກະລຸນາລອງໃໝ່.";
    alternate.hidden = err.message === "BUSY_RETRY";
    alternate.disabled = join.disabled = false;
  }
}
if (window.top === window) {
  join.disabled = false;
  join.onclick = () => enter(false);
  alternate.onclick = () => enter(true);
} else {
  notice.textContent = "ເປີດ Event Hub ໃນແຖບໃໝ່";
}
draw();
