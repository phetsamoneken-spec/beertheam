// The image carries the invitation details. Only the opaque token is machine-readable.
export async function renderPass(ticket, event, date, demo, t) {
  const [office, logo] = await Promise.all(
    ["brewery.webp", "beerlao.webp"].map(async (path) => {
      const image = new Image();
      image.src = new URL(path, import.meta.url).href;
      try {
        await image.decode();
        return image;
      } catch {
        return null;
      }
    }),
  );
  await Promise.allSettled(
    ["Inter", "Lao"].map((face) => document.fonts.load("700 48px " + face)),
  );
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  const navy = "#192e26",
    muted = "#59655c",
    blue = "#142e25",
    lime = "#ffce02";
  const font = (size, weight = 700) =>
    weight + " " + size + "px Inter, Lao, sans-serif";
  const segmenter =
    typeof Intl.Segmenter === "function" && new Intl.Segmenter("lo");
  function wrap(value, size, width, weight) {
    ctx.font = font(size, weight);
    const lines = [];
    let line = "";
    const chars = segmenter
      ? Array.from(segmenter.segment(value), (v) => v.segment)
      : Array.from(value);
    for (const c of chars) {
      if (line && ctx.measureText(line + c).width > width) {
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
    return { lines, step, height: step * lines.length, font: ctx.font };
  }
  const title = wrap(event.name, 72, 950);
  const when = wrap(
    [date, event.venue].filter(Boolean).join("  ·  "),
    38,
    950,
    400,
  );
  const name = wrap(ticket.name, 60, 960);
  const codes = [
    [t("ລະຫັດຮ້ານ", "Store code"), ticket.store_code],
    [t("ລະຫັດແຂກ", "Guest code"), ticket.guest_code],
  ].filter(([, value]) => value);
  const wide = codes.some(([, value]) => value.length > 12);
  const spans = codes.map(([, value]) => wrap(value, 52, wide ? 960 : 462));
  const band = wide
    ? spans.reduce((sum, v) => sum + v.height + 78, 0)
    : Math.max(0, ...spans.map((v) => v.height)) + 78;
  const qr = qrcode(0, "M");
  qr.addData(ticket.token);
  qr.make();
  const n = qr.getModuleCount(),
    scale = Math.floor(676 / (n + 8)),
    area = (n + 8) * scale;
  const head = 474 + title.height + when.height;
  const top = head + 100 + name.height;
  const split = top + area + 15;
  canvas.width = 1080;
  canvas.height = split + band + 132;
  function text(value, x, y, style, color, align = "center") {
    ctx.fillStyle = color;
    ctx.font = style;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
  }
  function block(v, x, y, color, align) {
    v.lines.forEach((line, i) =>
      text(line, x, y + (i + 0.5) * v.step, v.font, color, align),
    );
  }
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1080, canvas.height);
  function box(x, y, w, h, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    ctx.fill();
  }
  ctx.fillStyle = navy;
  ctx.fillRect(0, 0, 1080, 428);
  if (office) paintCover(ctx, office, 0, 0, 1080, 428, 0.3);
  const shadow = ctx.createLinearGradient(0, 120, 0, 428);
  shadow.addColorStop(0, "rgba(10,29,21,0)");
  shadow.addColorStop(1, "rgba(10,29,21,.87)");
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 0, 1080, 428);
  if (logo) {
    const ratio = Math.min(310 / logo.width, 166 / logo.height);
    ctx.drawImage(logo, 25, 29, logo.width * ratio, logo.height * ratio);
  }
  if (demo) {
    box(853, 48, 178, 60, 30, "#ffdc31");
    text("DEMO", 942, 81, font(31, 800), navy);
  }
  text("EVENT HUB", 52, 364, font(33, 850), "#fff", "left");
  text(t("ບັດເຊີນ", "INVITATION"), 1024, 364, font(39, 740), "#fff", "right");
  ctx.fillStyle = lime;
  ctx.fillRect(0, 428, 1080, head - 428);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 428, 1080, head - 428);
  ctx.clip();
  ctx.strokeStyle = "#ffffff61";
  ctx.lineWidth = 2;
  for (let j = 0; j < 11; j++) {
    ctx.beginPath();
    ctx.arc(1120, head + 48, 115 + j * 19, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  block(title, 540, 448, navy);
  block(when, 540, 451 + title.height, navy);
  text(t("ຜູ້ຖືກເຊີນ", "Invited guest"), 540, head + 60, font(37, 500), muted);
  block(name, 540, head + 86, navy);
  ctx.fillStyle = "#000";
  const left = Math.floor((1080 - n * scale) / 2);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (qr.isDark(r, c))
        ctx.fillRect(left + c * scale, top + (r + 4) * scale, scale, scale);
  ctx.fillStyle = "#fff9e1";
  ctx.fillRect(0, split, 1080, canvas.height - split);
  ctx.strokeStyle = "#ceac47";
  ctx.lineWidth = 3;
  ctx.setLineDash([15, 12]);
  ctx.beginPath();
  ctx.moveTo(0, split);
  ctx.lineTo(1080, split);
  ctx.stroke();
  const sideBySide = !wide && codes.length === 2;
  if (sideBySide) {
    ctx.fillStyle = "#e6d599";
    ctx.fillRect(538, split + 42, 4, band - 22);
  }
  let y = split + 28;
  codes.forEach(([label], i) => {
    const x = sideBySide ? 270 + 540 * i : 540;
    text(label, x, y + 30, font(38, 500), muted);
    block(spans[i], x, y + 60, blue);
    if (wide) y += spans[i].height + 78;
  });
  text(
    t(
      "ຖ້າສະແກນບໍ່ໄດ້ ໃຫ້ແຈ້ງລະຫັດແກ່ພະນັກງານ",
      "If scanning fails, show the code to staff.",
    ),
    540,
    canvas.height - 58,
    font(35, 500),
    navy,
  );
  ctx.fillStyle = lime;
  ctx.fillRect(0, canvas.height - 14, 1080, 14);
  ticket.png = canvas.toDataURL();
  ticket.blob = await new Promise((resolve) => canvas.toBlob(resolve));
  return [
    event.name,
    date,
    event.venue,
    ticket.name,
    ...codes.map(([label, value]) => label + " " + value),
  ]
    .filter(Boolean)
    .join(" · ");
}

function paintCover(ctx, img, x, y, w, h, offset = 0.45) {
  const sc = Math.max(w / img.width, h / img.height);
  const iw = w / sc,
    ih = h / sc;
  ctx.drawImage(
    img,
    (img.width - iw) * 0.5,
    (img.height - ih) * offset,
    iw,
    ih,
    x,
    y,
    w,
    h,
  );
}
