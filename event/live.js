// public/live-app.js
import { api, connect, disconnect, clearViews, recentStats, recentRoster, previousTotals, previousRoster, startSession, homeEvents, teamEnabled, passwordEnabled } from "./sheets.js?v=7.0";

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

// node_modules/lucide/dist/esm/createElement.js
var createElement = (tag, attrs, children = []) => {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.keys(attrs).forEach((name) => {
    element.setAttribute(name, String(attrs[name]));
  });
  if (children.length) {
    children.forEach((child) => {
      const childElement = createElement(...child);
      element.appendChild(childElement);
    });
  }
  return element;
};
var createElement$1 = ([tag, attrs, children]) => createElement(tag, attrs, children);

// node_modules/lucide/dist/esm/defaultAttributes.js
var defaultAttributes = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": 2,
  "stroke-linecap": "round",
  "stroke-linejoin": "round"
};

// node_modules/lucide/dist/esm/icons/calendar.js
var Calendar = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M8 2v4" }],
    ["path", { d: "M16 2v4" }],
    ["rect", { width: "18", height: "18", x: "3", y: "4", rx: "2" }],
    ["path", { d: "M3 10h18" }]
  ]
];

// node_modules/lucide/dist/esm/icons/camera.js
var Camera = [
  "svg",
  defaultAttributes,
  [
    [
      "path",
      {
        d: "M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"
      }
    ],
    ["circle", { cx: "12", cy: "13", r: "3" }]
  ]
];

// node_modules/lucide/dist/esm/icons/chart-column.js
var ChartColumn = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M3 3v16a2 2 0 0 0 2 2h16" }],
    ["path", { d: "M18 17V9" }],
    ["path", { d: "M13 17V5" }],
    ["path", { d: "M8 17v-3" }]
  ]
];

// node_modules/lucide/dist/esm/icons/check.js
var Check = ["svg", defaultAttributes, [["path", { d: "M20 6 9 17l-5-5" }]]];

// node_modules/lucide/dist/esm/icons/chevron-down.js
var ChevronDown = ["svg", defaultAttributes, [["path", { d: "m6 9 6 6 6-6" }]]];

// node_modules/lucide/dist/esm/icons/chevron-left.js
var ChevronLeft = ["svg", defaultAttributes, [["path", { d: "m15 18-6-6 6-6" }]]];

// node_modules/lucide/dist/esm/icons/chevron-right.js
var ChevronRight = ["svg", defaultAttributes, [["path", { d: "m9 18 6-6-6-6" }]]];

// node_modules/lucide/dist/esm/icons/circle-alert.js
var CircleAlert = [
  "svg",
  defaultAttributes,
  [
    ["circle", { cx: "12", cy: "12", r: "10" }],
    ["line", { x1: "12", x2: "12", y1: "8", y2: "12" }],
    ["line", { x1: "12", x2: "12.01", y1: "16", y2: "16" }]
  ]
];

// node_modules/lucide/dist/esm/icons/circle-check-big.js
var CircleCheckBig = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M21.801 10A10 10 0 1 1 17 3.335" }],
    ["path", { d: "m9 11 3 3L22 4" }]
  ]
];

// node_modules/lucide/dist/esm/icons/clock.js
var Clock = [
  "svg",
  defaultAttributes,
  [
    ["circle", { cx: "12", cy: "12", r: "10" }],
    ["polyline", { points: "12 6 12 12 16 14" }]
  ]
];

// node_modules/lucide/dist/esm/icons/cloud-off.js
var CloudOff = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "m2 2 20 20" }],
    ["path", { d: "M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193" }],
    ["path", { d: "M21.532 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07" }]
  ]
];

// node_modules/lucide/dist/esm/icons/copy.js
var Copy = [
  "svg",
  defaultAttributes,
  [
    ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }],
    ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }]
  ]
];

// node_modules/lucide/dist/esm/icons/download.js
var Download = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }],
    ["polyline", { points: "7 10 12 15 17 10" }],
    ["line", { x1: "12", x2: "12", y1: "15", y2: "3" }]
  ]
];

// node_modules/lucide/dist/esm/icons/external-link.js
var ExternalLink = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M15 3h6v6" }],
    ["path", { d: "M10 14 21 3" }],
    ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }]
  ]
];

// node_modules/lucide/dist/esm/icons/eye-off.js
var EyeOff = [
  "svg",
  defaultAttributes,
  [
    [
      "path",
      {
        d: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"
      }
    ],
    ["path", { d: "M14.084 14.158a3 3 0 0 1-4.242-4.242" }],
    [
      "path",
      {
        d: "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"
      }
    ],
    ["path", { d: "m2 2 20 20" }]
  ]
];

// node_modules/lucide/dist/esm/icons/eye.js
var Eye = [
  "svg",
  defaultAttributes,
  [
    [
      "path",
      {
        d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"
      }
    ],
    ["circle", { cx: "12", cy: "12", r: "3" }]
  ]
];

// node_modules/lucide/dist/esm/icons/globe.js
var Globe = [
  "svg",
  defaultAttributes,
  [
    ["circle", { cx: "12", cy: "12", r: "10" }],
    ["path", { d: "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" }],
    ["path", { d: "M2 12h20" }]
  ]
];

// node_modules/lucide/dist/esm/icons/house.js
var House = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" }],
    [
      "path",
      {
        d: "M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
      }
    ]
  ]
];

// node_modules/lucide/dist/esm/icons/image.js
var Image = [
  "svg",
  defaultAttributes,
  [
    ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", ry: "2" }],
    ["circle", { cx: "9", cy: "9", r: "2" }],
    ["path", { d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" }]
  ]
];

// node_modules/lucide/dist/esm/icons/languages.js
var Languages = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "m5 8 6 6" }],
    ["path", { d: "m4 14 6-6 2-3" }],
    ["path", { d: "M2 5h12" }],
    ["path", { d: "M7 2h1" }],
    ["path", { d: "m22 22-5-10-5 10" }],
    ["path", { d: "M14 18h6" }]
  ]
];

// node_modules/lucide/dist/esm/icons/lock-keyhole.js
var LockKeyhole = [
  "svg",
  defaultAttributes,
  [
    ["circle", { cx: "12", cy: "16", r: "1" }],
    ["rect", { x: "3", y: "10", width: "18", height: "12", rx: "2" }],
    ["path", { d: "M7 10V7a5 5 0 0 1 10 0v3" }]
  ]
];

// node_modules/lucide/dist/esm/icons/log-in.js
var LogIn = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" }],
    ["polyline", { points: "10 17 15 12 10 7" }],
    ["line", { x1: "15", x2: "3", y1: "12", y2: "12" }]
  ]
];

// node_modules/lucide/dist/esm/icons/log-out.js
var LogOut = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" }],
    ["polyline", { points: "16 17 21 12 16 7" }],
    ["line", { x1: "21", x2: "9", y1: "12", y2: "12" }]
  ]
];

// node_modules/lucide/dist/esm/icons/map-pin.js
var MapPin = [
  "svg",
  defaultAttributes,
  [
    [
      "path",
      {
        d: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"
      }
    ],
    ["circle", { cx: "12", cy: "10", r: "3" }]
  ]
];

// node_modules/lucide/dist/esm/icons/pencil.js
var Pencil = [
  "svg",
  defaultAttributes,
  [
    [
      "path",
      {
        d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"
      }
    ],
    ["path", { d: "m15 5 4 4" }]
  ]
];

// node_modules/lucide/dist/esm/icons/plus.js
var Plus = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M5 12h14" }],
    ["path", { d: "M12 5v14" }]
  ]
];

// node_modules/lucide/dist/esm/icons/printer.js
var Printer = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" }],
    ["path", { d: "M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" }],
    ["rect", { x: "6", y: "14", width: "12", height: "8", rx: "1" }]
  ]
];

// node_modules/lucide/dist/esm/icons/qr-code.js
var QrCode = [
  "svg",
  defaultAttributes,
  [
    ["rect", { width: "5", height: "5", x: "3", y: "3", rx: "1" }],
    ["rect", { width: "5", height: "5", x: "16", y: "3", rx: "1" }],
    ["rect", { width: "5", height: "5", x: "3", y: "16", rx: "1" }],
    ["path", { d: "M21 16h-3a2 2 0 0 0-2 2v3" }],
    ["path", { d: "M21 21v.01" }],
    ["path", { d: "M12 7v3a2 2 0 0 1-2 2H7" }],
    ["path", { d: "M3 12h.01" }],
    ["path", { d: "M12 3h.01" }],
    ["path", { d: "M12 16v.01" }],
    ["path", { d: "M16 12h1" }],
    ["path", { d: "M21 12v.01" }],
    ["path", { d: "M12 21v-1" }]
  ]
];

// node_modules/lucide/dist/esm/icons/refresh-cw.js
var RefreshCw = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" }],
    ["path", { d: "M21 3v5h-5" }],
    ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" }],
    ["path", { d: "M8 16H3v5" }]
  ]
];

// node_modules/lucide/dist/esm/icons/scan-line.js
var ScanLine = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M3 7V5a2 2 0 0 1 2-2h2" }],
    ["path", { d: "M17 3h2a2 2 0 0 1 2 2v2" }],
    ["path", { d: "M21 17v2a2 2 0 0 1-2 2h-2" }],
    ["path", { d: "M7 21H5a2 2 0 0 1-2-2v-2" }],
    ["path", { d: "M7 12h10" }]
  ]
];

// node_modules/lucide/dist/esm/icons/scan.js
var Scan = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M3 7V5a2 2 0 0 1 2-2h2" }],
    ["path", { d: "M17 3h2a2 2 0 0 1 2 2v2" }],
    ["path", { d: "M21 17v2a2 2 0 0 1-2 2h-2" }],
    ["path", { d: "M7 21H5a2 2 0 0 1-2-2v-2" }]
  ]
];

// node_modules/lucide/dist/esm/icons/search.js
var Search = [
  "svg",
  defaultAttributes,
  [
    ["circle", { cx: "11", cy: "11", r: "8" }],
    ["path", { d: "m21 21-4.3-4.3" }]
  ]
];

// node_modules/lucide/dist/esm/icons/settings.js
var Settings = [
  "svg",
  defaultAttributes,
  [
    [
      "path",
      {
        d: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
      }
    ],
    ["circle", { cx: "12", cy: "12", r: "3" }]
  ]
];

// node_modules/lucide/dist/esm/icons/share-2.js
var Share2 = [
  "svg",
  defaultAttributes,
  [
    ["circle", { cx: "18", cy: "5", r: "3" }],
    ["circle", { cx: "6", cy: "12", r: "3" }],
    ["circle", { cx: "18", cy: "19", r: "3" }],
    ["line", { x1: "8.59", x2: "15.42", y1: "13.51", y2: "17.49" }],
    ["line", { x1: "15.41", x2: "8.59", y1: "6.51", y2: "10.49" }]
  ]
];

// node_modules/lucide/dist/esm/icons/sheet.js
var Sheet = [
  "svg",
  defaultAttributes,
  [
    ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", ry: "2" }],
    ["line", { x1: "3", x2: "21", y1: "9", y2: "9" }],
    ["line", { x1: "3", x2: "21", y1: "15", y2: "15" }],
    ["line", { x1: "9", x2: "9", y1: "9", y2: "21" }],
    ["line", { x1: "15", x2: "15", y1: "9", y2: "21" }]
  ]
];

// node_modules/lucide/dist/esm/icons/shield-check.js
var ShieldCheck = [
  "svg",
  defaultAttributes,
  [
    [
      "path",
      {
        d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
      }
    ],
    ["path", { d: "m9 12 2 2 4-4" }]
  ]
];

// node_modules/lucide/dist/esm/icons/tickets.js
var Tickets = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "m4.5 8 10.58-5.06a1 1 0 0 1 1.342.488L18.5 8" }],
    ["path", { d: "M6 10V8" }],
    ["path", { d: "M6 14v1" }],
    ["path", { d: "M6 19v2" }],
    ["rect", { x: "2", y: "8", width: "20", height: "13", rx: "2" }]
  ]
];

// node_modules/lucide/dist/esm/icons/trash-2.js
var Trash2 = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M3 6h18" }],
    ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" }],
    ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" }],
    ["line", { x1: "10", x2: "10", y1: "11", y2: "17" }],
    ["line", { x1: "14", x2: "14", y1: "11", y2: "17" }]
  ]
];

// node_modules/lucide/dist/esm/icons/triangle-alert.js
var TriangleAlert = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" }],
    ["path", { d: "M12 9v4" }],
    ["path", { d: "M12 17h.01" }]
  ]
];

// node_modules/lucide/dist/esm/icons/upload.js
var Upload = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }],
    ["polyline", { points: "17 8 12 3 7 8" }],
    ["line", { x1: "12", x2: "12", y1: "3", y2: "15" }]
  ]
];

// node_modules/lucide/dist/esm/icons/user-plus.js
var UserPlus = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }],
    ["circle", { cx: "9", cy: "7", r: "4" }],
    ["line", { x1: "19", x2: "19", y1: "8", y2: "14" }],
    ["line", { x1: "22", x2: "16", y1: "11", y2: "11" }]
  ]
];

// node_modules/lucide/dist/esm/icons/user-round.js
var UserRound = [
  "svg",
  defaultAttributes,
  [
    ["circle", { cx: "12", cy: "8", r: "5" }],
    ["path", { d: "M20 21a8 8 0 0 0-16 0" }]
  ]
];

// node_modules/lucide/dist/esm/icons/users.js
var Users = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }],
    ["circle", { cx: "9", cy: "7", r: "4" }],
    ["path", { d: "M22 21v-2a4 4 0 0 0-3-3.87" }],
    ["path", { d: "M16 3.13a4 4 0 0 1 0 7.75" }]
  ]
];

// node_modules/lucide/dist/esm/icons/x.js
var X = [
  "svg",
  defaultAttributes,
  [
    ["path", { d: "M18 6 6 18" }],
    ["path", { d: "m6 6 12 12" }]
  ]
];

// node_modules/lucide/dist/esm/icons/zap.js
var Zap = [
  "svg",
  defaultAttributes,
  [
    [
      "path",
      {
        d: "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"
      }
    ]
  ]
];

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
var symbols = {
  Scan,
  ScanLine,
  Search,
  ChevronLeft,
  Settings,
  House,
  Users,
  ChartColumn,
  Languages,
  CheckCircle: CircleCheckBig,
  Clock,
  RefreshCw,
  Camera,
  Calendar,
  Download,
  Check,
  Plus,
  Pencil,
  Trash2,
  Upload,
  QrCode,
  ChevronRight,
  Sheet,
  Image,
  Copy,
  Zap,
  X,
  TriangleAlert,
  CloudOff,
  Share2,
  Printer,
  AlertCircle: CircleAlert,
  LogOut,
  Tickets,
  Globe,
  Eye,
  EyeOff,
  LogIn,
  UserRound,
  LockKeyhole,
  ExternalLink,
  ShieldCheck,
  MapPin,
  ChevronDown,
  UserPlus
};
function draw() {
  for (const target of document.querySelectorAll("i[data-lucide]")) {
    const id = target.dataset.lucide.replace(
      /(^|-)(.)/g,
      (_, prefix, c) => c.toUpperCase()
    );
    if (!Object.hasOwn(symbols, id)) continue;
    const svg = createElement$1(symbols[id]);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", target.className);
    target.replaceWith(svg);
  }
}
var eid = () => ({ eventId: event?.event_id });
var status = (s) => ({
  open: t("ເປີດ", "Open"),
  draft: t("ຮ່າງ", "Draft"),
  closed: t("ປິດ", "Closed")
})[s];
var msg = (c) => ({
  EMAIL_TAKEN: t("ອີເມວນີ້ມີແລ້ວ", "Email already in use"),
  ENABLE_SHEETS: t("ເປີດ Google Sheets API ໃນ Apps Script ກ່ອນ", "Enable the Google Sheets API service in Apps Script."),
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
  home: admin ? t("ພາບລວມງານ", "Event overview") : t("ເຊັກອິນ", "Check in."),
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
  team: t("ສະມາຊິກ", "Members"),
  settings: t("ຕັ້ງຄ່າ", "Settings"),
  offline: msg("OFFLINE_PENDING")
});
var home = () => t("ໜ້າຫຼັກ", "Home");
var next = () => btn("scan", t("ສະແກນຄົນຕໍ່ໄປ", "Scan next guest"), "scan-line", "lime");
var find = () => btn("manual", titles().manual, "search", "clear");
function header() {
  const desc = page === "home" ? (admin ? t("ສະບາຍດີ", "Good day") : t("ພະນັກງານ", "Staff mode")) + " · " + user.name : event?.name || "Event Hub";
  return `<header>${page === "home" ? "" : btn("back", "", "chevron-left", "icon").replace("<button", '<button aria-label="Back"')}<div><div class="sub">${esc(desc)}</div><h1>${titles()[page]}</h1></div>${refreshButton()}${btn("settings", esc(user.name[0]), "", "avatar icon")}</header>`;
}
function navigation() {
  nav.hidden = !user || !!pending;
  if (!user) return;
  nav.innerHTML = '<div class="wordmark"><i data-lucide="tickets"></i>Event Hub</div>' + [
    ["home", home(), "house"],
    ["guests", titles().guests, "users"],
    ["scan", t("ສະແກນ", "Scan"), "scan-line"],
    ...admin ? [["reports", titles().reports, "chart-column"]] : [],
    ["settings", t("ເພີ່ມເຕີມ", "More"), "settings"]
  ].map(([key, label, i]) => btn(key, label, i, page === key ? "chosen" : "")).join("");
  if (admin) nav.insertAdjacentHTML("beforeend", btn("team", titles().team, "users", page === "team" ? "chosen" : ""));
  if (admin) nav.insertAdjacentHTML("beforeend", btn("events", titles().events, "calendar", ["event", "events"].includes(page) ? "chosen" : ""));
  nav.insertAdjacentHTML("beforeend", '<div class="service"><i></i>Google Sheets</div>');
  draw();
}
var langBtn = () => btn("language", t("English", "ພາສາລາວ"), "languages", "clear");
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
function eventStrip() {
  return `<section class="event-strip">
    <div>
      <div class="event-status ${esc(event.status)}"><i></i>${status(event.status)}</div>
      <div class="choose"><select aria-label="${titles().events}" id="choose">${options(events.map((x) => [x.event_id, x.name]), event.event_id)}</select>${icon("chevron-down")}</div>
      <div class="details"><span>${icon("calendar")}${date(event.event_date)}</span><span>${icon("map-pin")}${esc(event.venue)}</span></div>
    </div>
    ${btn("scan", t("ສະແກນ QR", "Scan QR"), "scan-line", "lime")}
  </section>`;
}
function dashboard() {
  const percent = summary.total ? Math.round(100 * summary.count / summary.total) : 0;
  return eventStrip() + `
    <section class="hero totals">
      <div class="metric"><div class="symbol">${icon("users")}</div><div><small>${t("ແຂກທັງໝົດ", "All guests")}</small><b>${summary.total}</b></div></div>
      <div class="metric"><div class="symbol green">${icon("check-circle")}</div><div><small>${arrived()}</small><strong>${summary.count}</strong></div></div>
      <div class="metric"><div class="symbol amber">${icon("clock")}</div><div><small>${waiting()}</small><b>${summary.total - summary.count}</b></div></div>
      <div class="rate"><div class="line"><small>${t("ອັດຕາການເຂົ້າຮ່ວມ", "Attendance rate")}</small><b>${percent}%</b></div><progress max="100" value="${percent}"></progress></div>
    </section>
    <div class="shortcuts">
      ${btn("guests", titles().guests, "users", "")}
      ${admin ? btn("new-guest", t("ເພີ່ມແຂກ", "Add guest"), "user-plus", "") + btn("import", t("ນຳເຂົ້າ Excel", "Import Excel"), "sheet", "") : find()}
    </div>
    ${admin ? chart() : ""}
    <section class="latest">
      <div class="line"><h3>${t("ເຊັກອິນຫຼ້າສຸດ", "Latest arrivals")}</h3>${admin ? btn("reports", titles().reports, "chart-column", "clear") : ""}</div>
      ${summary.latest.map((x) => `<div class="arrival"><span class="avatar">${esc(x.full_name[0])}</span><b>${esc(x.full_name)}</b><small>${time(x.checked)}</small></div>`).join("") || `<div class="no-data">${icon("clock")}${t("ຍັງບໍ່ມີການເຊັກອິນ", "No check-ins yet")}</div>`}
    </section>
    ${admin ? btn("events", titles().events, "calendar", "mobile-events") : ""}`;
}
function rosterPreview() {
  if (offset || search || filter || department || exactCode) return "";
  const id = event.event_id;
  if (recentRoster(id)) return "";
  const prior = previousRoster(id);
  if (!prior?.rows.length) return "";
  return `<section inert><small>${t("ລາຍຊື່ກ່ອນອັບເດດ", "Previous list")}</small>${prior.rows.map(
    (g) => `<div class="person"><span class="avatar">${esc(g.full_name[0])}</span>${esc(g.full_name)}</div>`
  ).join("")}</section>`;
}
function findGuests(params) {
  const { eventId, search: search2, filter: filter2, department: department2, page: page2 } = params;
  if (!page2 && search2 !== void 0 && (search2 || filter2 || department2) && search2.length <= 150 && !/[\x00-\x1f]/.test(search2)) {
    const all = recentRoster(eventId);
    if (all && all.rows.length === all.eventTotal) {
      const needle = search2.trim().toLowerCase();
      const rows2 = all.rows.filter((g) => (!department2 || g.department === department2) && (!filter2 || filter2 === (g.checked ? "arrived" : "pending")) && [g.full_name, g.guest_code, g.store_code].join(" ").toLowerCase().includes(needle));
      return { ...all, rows: rows2, total: rows2.length };
    }
  }
  return api("guests.list", params);
}
var vendors = /* @__PURE__ */ new Map();
function loadVendor(name) {
  if (!vendors.has(name)) {
    vendors.set(name, new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = "./vendor/" + name + ".js";
      el.onload = () => resolve();
      el.onerror = () => {
        vendors.delete(name);
        el.remove();
        reject(Error("OFFLINE_PENDING"));
      };
      document.head.append(el);
    }));
  }
  return vendors.get(name);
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
  const remove = !selected ? "" : selected.checked && !teamEnabled() ? `<p>${msg("GUEST_CHECKED_IN")}</p>` : btn("delete-guest", t("ລົບແຂກ", "Delete guest"), "trash-2", "red");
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
function guestSearch() {
  return `<form class="line"><input aria-label="Search" name="search" placeholder="${t("ຊື່ / ລະຫັດແຂກ / ລະຫັດຮ້ານ", "Name / guest code / store code")}" value="${esc(search)}"><button class="icon" aria-label="Search">${icon("search")}</button></form>`;
}
async function list(generationId) {
  const r = await findGuests({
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
  return (page === "manual" ? guestSearch() : "") + `${filters(r.departments)}<section>${clearList}${guests.map((g, i) => `<div class="person"><span class="avatar">${esc(g.full_name[0])}</span>${btn("person:" + i, esc(g.full_name) + `<small>${esc(g.department)} · ${guestCodes(g)}</small>`, "", "grow")}<span class="badge ${g.checked ? "green" : "amber"}">${g.checked ? arrived() : waiting()}</span>${admin && page === "guests" && !g.checked ? btn("qr:" + i, "", "qr-code", "icon").replace("<button", '<button aria-label="QR"') : ""}</div>`).join("") || empty()}<div class="line">${offset ? btn("prev", "", "chevron-left", "icon") : ""}<small>${offset * 20 + (r.total ? 1 : 0)}–${offset * 20 + guests.length} / ${r.total}</small>${offset * 20 + 20 < r.total ? btn("next", "", "chevron-right", "icon") : ""}</div></section>`;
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
      await loadVendor("jsQR");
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
async function csv(data) {
  await loadVendor("papaparse.min");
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
  if (/\.csv$/i.test(file.name)) await loadVendor("papaparse.min");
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
var members;
var managerTools = () => user?.role === "admin";
function roleLabel(role) {
  return role === "admin" ? "Admin" : role === "manager" ? t("ຜູ້ຈັດການ", "Manager") : t("ທີມງານ", "Staff");
}
function sync() {
  return '<div class="badge green sync">' + icon("sheet") + "Google Sheets · " + roleLabel(user.role) + "</div>";
}
function settings() {
  return `<section class="account"><span class="avatar">${esc(user.name[0])}</span><div><h2>${esc(user.name)}</h2>${sync()}</div></section>
    <section>${langBtn()}${admin ? btn("team", titles().team, "users") + btn("events", titles().events, "calendar", "") : ""}
    ${btn("refresh", t("ໂຫຼດໃໝ່", "Refresh"), "refresh-cw", "")}${btn("disconnect", t("ອອກຈາກລະບົບ", "Log out"), "log-out", "clear")}</section>`;
}
async function memberList(g) {
  if (!admin) throw Error("FORBIDDEN");
  if (!teamEnabled())
    return `<section>${t("ກະລຸນາອັບເດດ Code.gs ເປັນ V6 ເພື່ອໃຊ້ງານລະບົບສະມາຊິກ", "Update Code.gs to V6 to manage members.")}</section>`;
  const result2 = await api("members.list");
  if (g !== generation) return "";
  members = result2;
  return `<section class="team-head"><div class="line"><h2>${members.rows.length} ${t("ສະມາຊິກ", "members")}</h2>
    ${managerTools() ? btn("member-add", t("ເພີ່ມສະມາຊິກ", "Add member"), "user-plus") : ""}</div>
    <p>${t("ສະເພາະ Admin ເພີ່ມ, ປ່ຽນສິດ ແລະ ລົບສະມາຊິກໄດ້", "Only the admin can add members, change access and remove members.")}</p></section>
    <section class="member-list">${members.rows.map((m, i) => {
    const scope = m.role === "staff" ? members.events.filter((x) => m.grants.includes(x.id)).map((x) => x.name).join(", ") || t("ຍັງບໍ່ໄດ້ມອບໝາຍ", "Unassigned") : t("ທຸກງານ", "All events");
    return `<div class="member"><span class="avatar">${esc(m.name[0])}</span><div class="member-info"><b>${esc(m.name)}</b>
        <small>${esc(m.username || m.email)}</small><small>${esc(scope)}</small></div>
        <span class="badge ${m.role}">${roleLabel(m.role)}</span>
        ${managerTools() && m.role !== "admin" ? `<div class="row">${passwordEnabled() ? btn("member-activate:" + i, t("ອອກລະຫັດ", "Issue code"), "lock-keyhole", "") : ""}${btn("member-edit:" + i, t("ແກ້ໄຂ", "Edit"), "pencil", "clear")}${btn("member-remove:" + i, t("ລົບ", "Remove"), "trash-2", "red")}</div>` : ""}</div>`;
  }).join("")}</section>`;
}
function showActivation(result2) {
  modal(`<h2>${t("ລະຫັດເປີດບັນຊີ", "Activation code")}</h2>
    <b>${t("ຊື່ຜູ້ໃຊ້", "Username")} · ${esc(result2.username)}</b>
    <input id="issued-code" readonly aria-label="Activation code" value="${esc(result2.activation)}">
    <p>${t("ສົ່ງໃຫ້ສະມາຊິກຄົນນີ້ໂດຍກົງ. ໃຊ້ໄດ້ຄັ້ງດຽວພາຍໃນ 24 ຊົ່ວໂມງ.", "Send privately to this member. Valid once within 24 hours.")}</p>
    <button type="button" id="copy-code" class="primary">${icon("copy")}${t("ຄັດລອກລະຫັດ", "Copy code")}</button>`);
  const code = $("#issued-code"), copy = $("#copy-code");
  dialog.querySelector("[data-do=cancel]").textContent = t("ປິດ", "Close");
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };
  copy.onclick = async () => {
    code.select();
    try {
      await navigator.clipboard.writeText(code.value);
      copy.textContent = t("ຄັດລອກແລ້ວ", "Copied");
    } catch {
      copy.textContent = t("ກົດຄ້າງເພື່ອຄັດລອກ", "Press and hold to copy");
    }
  };
  function clearCode() {
    if (dialog.open && code.isConnected) return;
    code.remove();
    dialog.removeEventListener("close", clearCode);
  }
  dialog.addEventListener("close", clearCode);
}
function memberDialog(action, i) {
  if (!managerTools() || !members) throw Error("FORBIDDEN");
  const adding = action === "member-add", removing = action === "member-remove";
  const m = adding ? { name: "", role: "staff", grants: [] } : members.rows[i];
  if (!m || m.role === "admin") throw Error("FORBIDDEN");
  const issuing = action === "member-activate";
  const heading = issuing ? t("ອອກລະຫັດເປີດບັນຊີ?", "Issue activation code?") : adding ? t("ເພີ່ມສະມາຊິກ", "Add member") : removing ? t("ລົບສະມາຊິກບໍ?", "Remove member?") : t("ແກ້ໄຂສິດ", "Edit member");
  modal(`<h2>${heading}</h2>${adding ? passwordEnabled() ? input("username", t("ຊື່ຜູ້ໃຊ້ · 3–40 ຕົວ", "Username · 3–40 characters")).replace('maxlength="150"', 'maxlength="40" minlength="3" autocapitalize="none" autocomplete="off"') : input("email", t("ອີເມວຮັບລະຫັດ", "Email for sign-in codes"), "", "email") : `<b>${esc(m.username || m.email)}</b>`}
    ${issuing ? `<p>${t("ລະຫັດເກົ່າຈະໃຊ້ບໍ່ໄດ້ ແລະ ສະມາຊິກຕ້ອງເປີດບັນຊີໃໝ່.", "This signs the member out and replaces their password or previous code.")}</p>${submit(t("ອອກລະຫັດ", "Issue code"))}` : removing ? `<p>${t("ລົບບັນຊີ ແລະ ສິດເຂົ້າງານອອກຈາກ Google Sheets ທັນທີ", "This removes the account and event access from Google Sheets immediately.")}</p>
      <button type="submit" class="red confirm-all">${t("ຢືນຢັນລົບ", "Confirm removal")}</button>` : input("name", t("ຊື່", "Name"), m.name) + `<label>${t("ສິດໃຊ້ງານ", "Role")}
      <select name="role">${options(
    ["staff", "manager"].map((k) => [k, roleLabel(k)]),
    m.role
  )}</select></label>
      <p class="manager-note">${t("ຈັດການທຸກງານ, ແຂກ ແລະ ລາຍງານ. ເບິ່ງລາຍຊື່ສະມາຊິກໄດ້ຢ່າງດຽວ.", "Manage all events, guests and reports. Read-only member list.")}</p>
      <div class="grants"><p>${t("ເລືອກງານໃຫ້ທີມງານກວດລາຍຊື່ ແລະ ເຊັກອິນ", "Select events for guest lookup and check-in.")}</p>
      ${members.events.map((x) => `<label><input type="checkbox" name="grants" value="${esc(x.id)}" ${m.grants.includes(x.id) ? "checked" : ""}>${esc(x.name)}</label>`).join("") || t("ສ້າງງານກ່ອນ", "Create an event first.")}</div>
      ${submit(save())}`}
      <p class="form-warning" role="alert"></p>`);
  const form = dialog.querySelector("form");
  const role = form.elements.namedItem("role");
  if (role) {
    role.onchange = () => {
      form.querySelector(".grants").hidden = role.value === "manager";
      form.querySelector(".manager-note").hidden = role.value !== "manager";
    };
    role.onchange();
  }
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const button = form.querySelector("[type=submit],button.primary");
    if (button.disabled) return;
    const fields = new FormData(form);
    const data = adding ? passwordEnabled() ? { username: fields.get("username") } : { email: fields.get("email") } : { id: m.id };
    const warning = form.querySelector(".form-warning");
    if (!removing && !issuing) {
      data.role = role.value;
      data.name = fields.get("name");
      data.grants = role.value === "staff" ? fields.getAll("grants") : [];
      if (role.value === "staff" && !data.grants.length) {
        warning.textContent = t(
          "ເລືອກຢ່າງໜ້ອຍໜຶ່ງງານ",
          "Choose at least one event."
        );
        return;
      }
    }
    button.disabled = true;
    form.querySelector("[data-do=cancel]").disabled = true;
    dialog.oncancel = (e) => e.preventDefault();
    try {
      const result2 = await api(
        issuing ? "members.activate" : removing ? "members.remove" : adding ? "members.add" : "members.edit",
        data
      );
      notify(t("ບັນທຶກໃນ Google Sheets ແລ້ວ", "Saved to Google Sheets."), true);
      await go("team");
      if (result2.activation && page === "team" && managerTools())
        showActivation(result2);
    } catch (err) {
      warning.textContent = {
        USERNAME_TAKEN: t("ມີຊື່ຜູ້ໃຊ້ນີ້ແລ້ວ", "Username already in use."),
        BAD_USERNAME: t(
          "ໃຊ້ອັກສອນລາວ ຫຼື ອັງກິດ, ຕົວເລກ ແລະ . _ - ລວມ 3–40 ຕົວ",
          "Use 3–40 Lao or English letters, digits, dots, underscores or hyphens."
        )
      }[err.message] || msg(err.message);
    } finally {
      button.disabled = false;
      form.querySelector("[data-do=cancel]").disabled = false;
      dialog.oncancel = null;
    }
  };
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
  main.removeAttribute("data-screen");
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
  if (to !== "team") members = null;
  page = to;
  main.dataset.screen = page;
  document.documentElement.lang = lang;
  main.className = page === "home" ? admin ? "home" : "home staff-home" : "";
  navigation();
  main.innerHTML = '<section class="sheet-progress" role="status">' + t("ກຳລັງໂຫຼດຂໍ້ມູນ…", "Loading…") + "</section>";
  if (!keep) scrollTo(0, 0);
  try {
    if (["events", "home"].includes(page) || !event && !["settings", "event", "team"].includes(page)) {
      const fresh = page === "home" ? await homeEvents(event?.event_id) : await api("events.list");
      if (g !== generation) return;
      events = fresh;
      event = events.find((x) => x.event_id === event?.event_id) || events[0];
    }
    let html;
    if (!event && !["events", "event", "settings", "team"].includes(page))
      html = !admin ? '<section class="first-event"><h2>' + t("ຍັງບໍ່ມີງານທີ່ເປີດໃຫ້ທ່ານ", "No open events assigned") + "</h2>" + btn("refresh", t("ໂຫຼດໃໝ່", "Refresh"), "refresh-cw") + "</section>" : '<section class="first-event"><h2>' + t("ຍັງບໍ່ມີງານ", "No events yet") + "</h2><p>" + t("ສ້າງງານທຳອິດເພື່ອເພີ່ມແຂກ ແລະ ອອກບັດ QR.", "Create your first event to add guests and issue QR passes.") + "</p>" + btn("new-event", t("ສ້າງງານ", "Create event"), "plus") + "</section>";
    else {
      if (page === "scan") summary = recentStats(eid());
      if (page === "guests") {
        main.innerHTML = header() + guestActions() + guestSearch() + '<div id="roster" class="stack" aria-busy="true">' + main.innerHTML + rosterPreview() + "</div>";
        draw();
        const html2 = await list(g);
        if (g !== generation) return;
        const target = document.getElementById("roster");
        target.innerHTML = html2;
        target.setAttribute("aria-busy", "false");
        draw();
        return;
      }
      if (page === "guest" && !selected) loadVendor("qrcode").catch(() => {
      });
      if (page === "home" && !recentStats(eid())) {
        summary = previousTotals(eid());
        const pendingInfo = main.innerHTML;
        main.innerHTML = header() + (summary ? dashboard() : eventStrip()) + pendingInfo;
        if (summary) {
          const note = main.querySelector(".sheet-progress");
          note.textContent = t("ກຳລັງອັບເດດ", "Updating");
          main.querySelector(".rate .line").prepend(note);
        }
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
        settings,
        team: memberList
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
    case "member-add":
    case "member-activate":
    case "member-edit":
    case "member-remove":
      return memberDialog(k, i);
    case "disconnect":
      clearTimeout(timer);
      ++generation;
      stopCamera();
      const wasMember = passwordEnabled() || user.role !== "admin";
      user = null;
      nav.hidden = true;
      main.replaceChildren();
      if (wasMember) await api("team.logout").catch(() => {
      });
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
      const issuing = generation;
      await loadVendor("qrcode");
      if (issuing !== generation) return;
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
        const video = $("video");
        await loadVendor("jsQR");
        if (video?.isConnected) await startCamera(video, scanToken);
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
      const issuing = generation;
      await loadVendor("qrcode");
      if (issuing !== generation) return;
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
  return summary ? '<div class="grid">' + stats() + "</div>" : btn(
    "scan-stats",
    t("ເບິ່ງຍອດເຊັກອິນ", "Show check-in totals"),
    "chart-column",
    "clear"
  );
}
function refreshButton() {
  if (!["events", "guests", "manual"].includes(page) && page !== "home")
    return "";
  const label = t("ໂຫຼດໃໝ່", "Refresh");
  return btn("refresh", "", "refresh-cw", "icon").replace(
    "<button",
    `<button aria-label="${label}" title="${label}"`
  );
}
var join = document.querySelector("#join");
var alternate = document.querySelector("#alternate");
var notice = document.querySelector("#notice");
var locale = $("#locale");
var ownerTab = $("#owner-tab");
var teamTab = $("#team-tab");
var memberLogin = $("#member-login");
var memberEmail = $("#member-email");
var otp = $("#otp");
var memberSubmit = $("#member-submit");
var restart = $("#restart");
var accountForm = $("#credentials");
var classic = $("#classic");
var methods = $("#methods");
var loginButton = $("#sign-in");
var loginPopup = $("#retry-login");
var activate = $("#activate");
var password = $("#password");
var showPassword = $("#reveal");
var confirmation = $("#confirm-password");
var activation = $("#activation");
var loginUser = $("#username");
var formLabels = [
  ["#username-label", "Username"],
  ["#password-label", "Password"],
  ["#activate summary", "Activate existing account"],
  ["#repeat-label", "Confirm new password"],
  ["#activation-label", "One-time activation code"],
  [
    "#activation-help",
    "Set a password of at least 10 characters above. Use the code from your admin or, for the owner, the admin inbox."
  ],
  ["#sign-in span", "Sign in"],
  ["#retry-login", "Retry in a new window"]
].map(([selector, en]) => [selector, $(selector).textContent, en]);
function updateMethods() {
  methods.textContent = classic.hidden ? t("ເຂົ້າດ້ວຍວິທີເດີມ · Google / OTP", "Previous login · Google / OTP") : t("ໃຊ້ຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານ", "Use username and password");
  showPassword.setAttribute(
    "aria-label",
    password.type === "password" ? t("ສະແດງລະຫັດຜ່ານ", "Show password") : t("ເຊື່ອງລະຫັດຜ່ານ", "Hide password")
  );
}
function maskPassword(mask) {
  password.type = mask ? "password" : "text";
  showPassword.innerHTML = icon(mask ? "eye" : "eye-off");
  updateMethods();
  draw();
}
function updateActivation() {
  confirmation.disabled = activation.disabled = !activate.open;
  password.autocomplete = activate.open ? "new-password" : "current-password";
  if (!activate.open) confirmation.value = activation.value = "";
}
var signingIn = false;
async function signInWithPassword(popup) {
  if (signingIn || !accountForm.reportValidity()) return;
  notice.dataset.error = "true";
  const data = { username: loginUser.value.trim(), password: password.value };
  if (!data.username || data.password.length < 10) {
    notice.textContent = t(
      "ໃສ່ຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານຢ່າງໜ້ອຍ 10 ຕົວ",
      "Enter a username and a password of at least 10 characters."
    );
    return;
  }
  if (activate.open) {
    data.activation = activation.value.trim().toLowerCase();
    if (confirmation.value !== data.password || !/^[a-f0-9]{24}$/.test(data.activation)) {
      notice.textContent = t(
        "ກວດວ່າລະຫັດຜ່ານທັງສອງກົງກັນ ແລະ ໃສ່ລະຫັດເປີດບັນຊີ 24 ຕົວ",
        "Check that the passwords match and enter your 24-character activation code."
      );
      return;
    }
  }
  maskPassword(true);
  loginPopup.hidden = true;
  signingIn = true;
  accountForm.inert = true;
  loginButton.disabled = locale.disabled = methods.disabled = true;
  notice.removeAttribute("data-error");
  notice.textContent = popup ? t(
    "ເປີດໜ້າຕ່າງໃໝ່ຄ້າງໄວ້ ແລ້ວກັບມາໜ້ານີ້",
    "Keep the new window open and return here."
  ) : t("ກຳລັງກວດບັນຊີ…", "Checking your account…");
  try {
    await connect(popup, true);
    if (!passwordEnabled()) throw Error("UPDATE");
    await api("team.login", data);
    accountForm.reset();
    activate.open = false;
    notice.textContent = t("ກຳລັງໂຫຼດຂໍ້ມູນງານ…", "Loading events…");
    const profile = await startSession();
    if (!["admin", "manager", "staff"].includes(profile?.role) || typeof profile.name !== "string")
      throw Error("FORBIDDEN");
    user = profile;
    admin = user.role !== "staff";
    document.title = "Event Hub";
    await go("home");
  } catch (err) {
    disconnect();
    notice.dataset.error = "true";
    const errors = {
      BAD_LOGIN: t(
        "ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກ. ຖ້າເປັນຄັ້ງທຳອິດ ໃຫ້ກວດລະຫັດເປີດບັນຊີ.",
        "Check your username and password. For first use, check your activation code."
      ),
      UPDATE: t(
        "ຕ້ອງອັບເດດ Code.gs ເປັນ V7 ກ່ອນ. ລະຫວ່າງນີ້ໃຊ້ວິທີເດີມດ້ານລຸ່ມ.",
        "Install Code.gs V7 for password login. Until then, use the previous login below."
      ),
      RATE_LIMIT: t(
        "ລອງຫຼາຍຄັ້ງເກີນໄປ. ລໍຖ້າ 5 ນາທີ ແລ້ວລອງໃໝ່.",
        "Too many attempts. Wait five minutes and retry."
      ),
      BLOCKED: t(
        "ອະນຸຍາດໃຫ້ເປີດໜ້າຕ່າງໃໝ່ ແລ້ວລອງອີກຄັ້ງ.",
        "Allow pop-ups and try again."
      )
    };
    loginPopup.hidden = ["BAD_LOGIN", "RATE_LIMIT", "UPDATE"].includes(
      err.message
    );
    notice.textContent = errors[err.message] || t(
      "ຕິດຕໍ່ເຊີບເວີບໍ່ໄດ້. ກວດອິນເຕີເນັດ ຫຼື ລອງເປີດໜ້າຕ່າງໃໝ່.",
      "Cannot reach Event Hub. Check your connection or retry in a new window."
    );
  } finally {
    signingIn = accountForm.inert = loginButton.disabled = locale.disabled = methods.disabled = false;
  }
}
var labels = [
  ...formLabels,
  ["#team-tab", teamTab.textContent, "Manager & staff"],
  ["#email-label", $("#email-label").textContent, "Member email"],
  ["#otp-label", $("#otp-label").textContent, "Six-digit code from your email"],
  ["#restart", restart.textContent, "Change email or request a new code"],
  ["#locale span", "English", "ພາສາລາວ"],
  ["#greeting", $("#greeting").textContent, "Log in"],
  [
    "#intro",
    $("#intro").textContent,
    "Use the event organizer’s Google account to access Event Hub."
  ],
  ["#join span", $("#join span").textContent, "Sign in with Google"],
  [
    "#alternate span",
    $("#alternate span").textContent,
    "Sign in in a new window"
  ],
  [
    ".sign-in small span",
    $(".sign-in small span").textContent,
    "Authorized accounts only"
  ]
];
locale.onclick = () => {
  lang = lang === "lo" ? "en" : "lo";
  document.documentElement.lang = lang;
  document.title = t("ເຂົ້າສູ່ລະບົບ", "Log in") + " · Event Hub";
  for (const [selector, lo, en] of labels) $(selector).textContent = t(lo, en);
  updateLogin();
  updateMethods();
};
window.addEventListener("sheets-wait", ({ detail }) => {
  const target = notice.isConnected ? notice : main.querySelector(".sheet-progress");
  if (target)
    target.textContent = t(
      "ກຳລັງລໍຖ້າ Google Sheets · ລອງໃໝ່ ",
      "Waiting for Google Sheets · Retry "
    ) + detail + "/3";
});
async function enter(popup) {
  lockLogin(true);
  notice.removeAttribute("data-error");
  notice.textContent = popup ? t(
    "ເປີດໜ້າຕ່າງ Google ຄ້າງໄວ້ ແລ້ວກັບມາໜ້ານີ້.",
    "Keep the Google window open and return here."
  ) : t("ກຳລັງກວດບັນຊີ Google…", "Checking Google account…");
  try {
    const member = !memberLogin.hidden;
    if (!member || otp.disabled) await connect(popup, member);
    if (member) {
      if (passwordEnabled()) throw Error("PASSWORD_ONLY");
      if (!teamEnabled()) throw Error("UPDATE");
      const email = memberEmail.value.trim();
      if (otp.disabled) {
        await api("team.request", { email });
        memberEmail.readOnly = true;
        otp.disabled = false;
        notice.dataset.error = "false";
        notice.textContent = t(
          "ຖ້າມີສິດ ຈະໄດ້ຮັບລະຫັດທີ່ໃຊ້ໄດ້ 5 ນາທີ. ກວດເບິ່ງອີເມວ.",
          "If invited, check your inbox for a code valid for 5 minutes."
        );
        lockLogin(false);
        updateLogin();
        otp.focus();
        return;
      }
      await api("team.verify", { email, code: otp.value });
      otp.value = "";
    }
    notice.textContent = t("ກຳລັງໂຫຼດຂໍ້ມູນງານ…", "Loading events…");
    const profile = await startSession();
    if (!(member ? ["manager", "staff"] : ["admin"]).includes(profile?.role) || typeof profile.name !== "string")
      throw Error("FORBIDDEN");
    user = profile;
    document.title = "Event Hub";
    admin = user.role !== "staff";
    await go("home");
  } catch (err) {
    if (err.message !== "BAD_OTP") {
      disconnect();
      otp.disabled = true;
      memberEmail.readOnly = false;
    }
    otp.value = "";
    updateLogin();
    notice.dataset.error = "true";
    notice.textContent = {
      BUSY_RETRY: "Google Sheets ຍັງບໍ່ຫວ່າງ. ກະລຸນາປິດແຖບ Event Hub ທີ່ບໍ່ໄດ້ໃຊ້ ແລ້ວລອງໃໝ່.",
      NO_LINK: "ຍັງຢືນຢັນບັນຊີບໍ່ໄດ້. ລອງເຂົ້າບັນຊີ Google ໃນໜ້າຕ່າງໃໝ່.",
      CLOSED: "ປິດໜ້າຕ່າງກ່ອນຢືນຢັນບັນຊີ. ກະລຸນາລອງໃໝ່.",
      BLOCKED: "ກະລຸນາອະນຸຍາດໃຫ້ເວັບນີ້ເປີດໜ້າຕ່າງໃໝ່ ແລ້ວລອງອີກຄັ້ງ.",
      FORBIDDEN: "ກະລຸນາໃຊ້ບັນຊີ Google ຂອງ Admin.",
      SCHEMA: "ກະລຸນາກວດຫົວຖັນໃນ Google Sheets."
    }[err.message] || "ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໄດ້. ກະລຸນາລອງໃໝ່.";
    if (lang === "en")
      notice.textContent = {
        BUSY_RETRY: "Google Sheets is busy. Close other Event Hub tabs and try again.",
        NO_LINK: "Unable to connect. Try signing in through a new window.",
        CLOSED: "The sign-in window was closed. Try again.",
        BLOCKED: "Allow pop-ups for this site and try again.",
        FORBIDDEN: "Sign in with the administrator’s Google account.",
        SCHEMA: "Check the column headers in Google Sheets."
      }[err.message] || "Unable to load the data. Try again.";
    if (!memberLogin.hidden) {
      const special = {
        PASSWORD_ONLY: t(
          "ກັບໄປໃຊ້ຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານ. ຂໍລະຫັດເປີດບັນຊີຈາກ Admin.",
          "Use your username and password. Ask your admin for an activation code."
        ),
        BAD_OTP: t(
          "ລະຫັດບໍ່ຖືກ ຫຼື ໝົດອາຍຸ. ກວດອີເມວ ຫຼື ຂໍໃໝ່.",
          "Invalid or expired code. Check your email or request another."
        ),
        UPDATE: t(
          "Admin ຕ້ອງອັບເດດ Code.gs V6 ກ່ອນ",
          "Ask the admin to install Code.gs V6."
        ),
        RATE_LIMIT: t(
          "ກະລຸນາລໍຖ້າກ່ອນຂໍລະຫັດໃໝ່",
          "Please wait before requesting another code."
        ),
        FORBIDDEN: msg("FORBIDDEN")
      };
      notice.textContent = special[err.message] || notice.textContent;
    }
    lockLogin(false);
  }
}
function lockLogin(value) {
  for (const el of [
    methods,
    ownerTab,
    teamTab,
    memberSubmit,
    locale,
    join,
    alternate,
    restart
  ])
    el.disabled = value;
  memberEmail.readOnly = value || !otp.disabled;
  otp.readOnly = value;
}
function updateLogin() {
  const member = !memberLogin.hidden;
  join.hidden = member;
  $("#intro").hidden = member;
  alternate.hidden = !otp.disabled;
  $("#otp-field").hidden = restart.hidden = otp.disabled;
  memberSubmit.textContent = otp.disabled ? t("ຂໍລະຫັດທາງອີເມວ", "Send sign-in code") : t("ຢືນຢັນລະຫັດ", "Verify code");
  $("#alternate span").textContent = member ? t("ຂໍລະຫັດຜ່ານໜ້າຕ່າງໃໝ່", "Request code in a new window") : t("ເຂົ້າບັນຊີ Google ໃນໜ້າຕ່າງໃໝ່", "Sign in in a new window");
  teamTab.setAttribute("aria-pressed", String(member));
  ownerTab.setAttribute("aria-pressed", String(!member));
}
function switchLogin(member) {
  disconnect();
  otp.disabled = true;
  otp.value = "";
  memberEmail.readOnly = false;
  memberLogin.hidden = !member;
  notice.textContent = "";
  updateLogin();
}
window.addEventListener("session-ended", () => {
  if (user) {
    nav.hidden = true;
    main.replaceChildren();
    disconnect();
    location.reload();
  }
});
if (window.top === window) {
  loginButton.disabled = false;
  accountForm.onsubmit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    signInWithPassword(false);
  };
  loginPopup.onclick = () => signInWithPassword(true);
  activate.ontoggle = updateActivation;
  showPassword.onclick = () => maskPassword(password.type !== "password");
  methods.onclick = () => {
    accountForm.reset();
    activate.open = false;
    classic.hidden = !classic.hidden;
    accountForm.hidden = !classic.hidden;
    switchLogin(false);
    loginPopup.hidden = true;
    maskPassword(true);
    if (classic.hidden) loginUser.focus();
  };
  ownerTab.onclick = () => switchLogin(false);
  teamTab.onclick = restart.onclick = () => switchLogin(true);
  memberLogin.onsubmit = (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (!memberSubmit.disabled) enter(false);
  };
  join.disabled = alternate.disabled = false;
  join.onclick = () => enter(false);
  alternate.onclick = () => {
    if (memberLogin.hidden || memberLogin.reportValidity()) enter(true);
  };
} else {
  notice.textContent = "ເປີດ Event Hub ໃນແຖບໃໝ່";
}
draw();
/*! Bundled license information:

lucide/dist/esm/createElement.js:
lucide/dist/esm/defaultAttributes.js:
lucide/dist/esm/icons/calendar.js:
lucide/dist/esm/icons/camera.js:
lucide/dist/esm/icons/chart-column.js:
lucide/dist/esm/icons/check.js:
lucide/dist/esm/icons/chevron-down.js:
lucide/dist/esm/icons/chevron-left.js:
lucide/dist/esm/icons/chevron-right.js:
lucide/dist/esm/icons/circle-alert.js:
lucide/dist/esm/icons/circle-check-big.js:
lucide/dist/esm/icons/clock.js:
lucide/dist/esm/icons/cloud-off.js:
lucide/dist/esm/icons/copy.js:
lucide/dist/esm/icons/download.js:
lucide/dist/esm/icons/external-link.js:
lucide/dist/esm/icons/eye-off.js:
lucide/dist/esm/icons/eye.js:
lucide/dist/esm/icons/globe.js:
lucide/dist/esm/icons/house.js:
lucide/dist/esm/icons/image.js:
lucide/dist/esm/icons/languages.js:
lucide/dist/esm/icons/lock-keyhole.js:
lucide/dist/esm/icons/log-in.js:
lucide/dist/esm/icons/log-out.js:
lucide/dist/esm/icons/map-pin.js:
lucide/dist/esm/icons/pencil.js:
lucide/dist/esm/icons/plus.js:
lucide/dist/esm/icons/printer.js:
lucide/dist/esm/icons/qr-code.js:
lucide/dist/esm/icons/refresh-cw.js:
lucide/dist/esm/icons/scan-line.js:
lucide/dist/esm/icons/scan.js:
lucide/dist/esm/icons/search.js:
lucide/dist/esm/icons/settings.js:
lucide/dist/esm/icons/share-2.js:
lucide/dist/esm/icons/sheet.js:
lucide/dist/esm/icons/shield-check.js:
lucide/dist/esm/icons/tickets.js:
lucide/dist/esm/icons/trash-2.js:
lucide/dist/esm/icons/triangle-alert.js:
lucide/dist/esm/icons/upload.js:
lucide/dist/esm/icons/user-plus.js:
lucide/dist/esm/icons/user-round.js:
lucide/dist/esm/icons/users.js:
lucide/dist/esm/icons/x.js:
lucide/dist/esm/icons/zap.js:
lucide/dist/esm/lucide.js:
  (**
   * @license lucide v0.468.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/
