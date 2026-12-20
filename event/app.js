// node_modules/@noble/hashes/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
function abytes(value, length, title = "") {
  const bytes = isBytes(value);
  const len = value?.length;
  const needsLen = length !== void 0;
  if (!bytes || needsLen && len !== length) {
    const prefix = title && `"${title}" `;
    const ofLen = needsLen ? ` of length ${length}` : "";
    const got = bytes ? `length=${len}` : `type=${typeof value}`;
    throw new Error(prefix + "expected Uint8Array" + ofLen + ", got " + got);
  }
  return value;
}
function aexists(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("Hash instance has been destroyed");
  if (checkFinished && instance.finished)
    throw new Error("Hash#digest() has already been called");
}
function aoutput(out, instance) {
  abytes(out, void 0, "digestInto() output");
  const min = instance.outputLen;
  if (out.length < min) {
    throw new Error('"digestInto() output" expected to be of length >=' + min);
  }
}
function clean(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function rotr(word, shift) {
  return word << 32 - shift | word >>> shift;
}
var hasHexBuiltin = /* @__PURE__ */ (() => (
  // @ts-ignore
  typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
))();
var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
function bytesToHex(bytes) {
  abytes(bytes);
  if (hasHexBuiltin)
    return bytes.toHex();
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += hexes[bytes[i]];
  }
  return hex;
}
function createHasher(hashCons, info = {}) {
  const hashC = (msg2, opts) => hashCons(opts).update(msg2).digest();
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.create = (opts) => hashCons(opts);
  Object.assign(hashC, info);
  return Object.freeze(hashC);
}
var oidNist = (suffix) => ({
  oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
});

// node_modules/@noble/hashes/_md.js
function Chi(a, b, c) {
  return a & b ^ ~a & c;
}
function Maj(a, b, c) {
  return a & b ^ a & c ^ b & c;
}
var HashMD = class {
  blockLen;
  outputLen;
  padOffset;
  isLE;
  // For partial updates less than block size
  buffer;
  view;
  finished = false;
  length = 0;
  pos = 0;
  destroyed = false;
  constructor(blockLen, outputLen, padOffset, isLE) {
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        continue;
      }
      buffer.set(data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
      }
    }
    this.length += data.length;
    this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    clean(this.buffer.subarray(pos));
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      pos = 0;
    }
    for (let i = pos; i < blockLen; i++)
      buffer[i] = 0;
    view.setBigUint64(blockLen - 8, BigInt(this.length * 8), isLE);
    this.process(view, 0);
    const oview = createView(out);
    const len = this.outputLen;
    if (len % 4)
      throw new Error("_sha2: outputLen must be aligned to 32bit");
    const outLen = len / 4;
    const state = this.get();
    if (outLen > state.length)
      throw new Error("_sha2: outputLen bigger than state");
    for (let i = 0; i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneInto(to) {
    to ||= new this.constructor();
    to.set(...this.get());
    const { blockLen, buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (length % blockLen)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);

// node_modules/@noble/hashes/sha2.js
var SHA256_K = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
var SHA2_32B = class extends HashMD {
  constructor(outputLen) {
    super(64, outputLen, 8, false);
  }
  get() {
    const { A, B, C, D, E, F, G, H } = this;
    return [A, B, C, D, E, F, G, H];
  }
  // prettier-ignore
  set(A, B, C, D, E, F, G, H) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  process(view, offset2) {
    for (let i = 0; i < 16; i++, offset2 += 4)
      SHA256_W[i] = view.getUint32(offset2, false);
    for (let i = 16; i < 64; i++) {
      const W15 = SHA256_W[i - 15];
      const W2 = SHA256_W[i - 2];
      const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
      const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
      SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
    }
    let { A, B, C, D, E, F, G, H } = this;
    for (let i = 0; i < 64; i++) {
      const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
      const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
      const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
      const T2 = sigma0 + Maj(A, B, C) | 0;
      H = G;
      G = F;
      F = E;
      E = D + T1 | 0;
      D = C;
      C = B;
      B = A;
      A = T1 + T2 | 0;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E = E + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A, B, C, D, E, F, G, H);
  }
  roundClean() {
    clean(SHA256_W);
  }
  destroy() {
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean(this.buffer);
  }
};
var _SHA256 = class extends SHA2_32B {
  // We cannot use array here since array allows indexing by variable
  // which means optimizer/compiler cannot use registers.
  A = SHA256_IV[0] | 0;
  B = SHA256_IV[1] | 0;
  C = SHA256_IV[2] | 0;
  D = SHA256_IV[3] | 0;
  E = SHA256_IV[4] | 0;
  F = SHA256_IV[5] | 0;
  G = SHA256_IV[6] | 0;
  H = SHA256_IV[7] | 0;
  constructor() {
    super(32);
  }
};
var sha256 = /* @__PURE__ */ createHasher(
  () => new _SHA256(),
  /* @__PURE__ */ oidNist(1)
);

// demo:fixture
var randomUUID = () => crypto.randomUUID();
var schema = {
  Events: [
    "event_id",
    "name",
    "event_date",
    "starts_at",
    "ends_at",
    "venue",
    "capacity",
    "status",
    "created_at",
    "created_by",
    "updated_at"
  ],
  Guests: [
    "guest_id",
    "event_id",
    "guest_code",
    "full_name",
    "department",
    "phone",
    "qr_token_hash",
    "qr_version",
    "status",
    "created_at",
    "updated_at",
    "store_code"
  ],
  Attendance: [
    "attendance_id",
    "event_id",
    "guest_id",
    "request_id",
    "checked_in_at",
    "checked_in_by",
    "gate_id",
    "method",
    "reason",
    "state"
  ],
  Users: [
    "user_id",
    "email",
    "auth_subject",
    "display_name",
    "role",
    "status",
    "created_at",
    "updated_at"
  ],
  EventAccess: ["event_id", "user_id", "gate_id", "status"],
  AuditLog: [
    "audit_id",
    "event_id",
    "actor_id",
    "action",
    "target_id",
    "outcome",
    "timestamp",
    "request_id",
    "detail_redacted"
  ],
  ImportBatches: [
    "batch_id",
    "event_id",
    "actor_id",
    "request_id",
    "state",
    "row_count",
    "created_at"
  ],
  Settings: ["key", "value"]
};
function need(ok, code = "INVALID_INPUT") {
  if (!ok) throw new Error(code);
}
function field(x, optional = false) {
  need(
    typeof x === "string" && x.length <= 150 && !/[\x00-\x1f]/.test(x) && (optional || x.trim())
  );
  return x.trim();
}
function only(p, keys) {
  need(
    p && typeof p === "object" && !Array.isArray(p) && Object.keys(p).every((k) => keys.split(" ").includes(k))
  );
}
function guestFields(p) {
  only(p, "full_name guest_code department phone store_code");
  return {
    full_name: field(p.full_name),
    guest_code: field(p.guest_code).normalize("NFKC").toUpperCase(),
    store_code: field(p.store_code ?? "", true).normalize("NFKC").toUpperCase(),
    department: field(p.department),
    phone: field(p.phone || "", true)
  };
}
function execute(db, q, io) {
  const { action: a, p, subject: subject2, id, hash } = q, now = (/* @__PURE__ */ new Date()).toISOString();
  need(
    typeof subject2 === "string" && subject2.length > 0 && /^[a-f0-9-]{36}$/.test(id)
  );
  const u = db.Users.find(
    (x) => x.auth_subject === subject2 && x.status === "active"
  );
  need(u, "FORBIDDEN");
  const owner = u.role === "admin", admin2 = owner || u.role === "manager", actor = u.user_id;
  need(admin2 || u.role === "staff", "FORBIDDEN");
  const keys = {
    "auth.me": "",
    "settings.get": "",
    "settings.update": "locale",
    "events.list": "",
    "events.create": "event",
    "events.update": "eventId event",
    "users.list": "",
    "users.update": "user",
    "access.assign": "eventId userId gateId",
    "access.revoke": "eventId userId",
    "guests.list": "eventId search code department filter page",
    "guests.create": "eventId guest",
    "guests.delete": "eventId guestId",
    "guests.deletePreview": "eventId",
    "guests.deleteAll": "eventId revision count",
    "guests.update": "eventId guest guestId",
    "guests.importPreview": "eventId rows",
    "guests.importCommit": "eventId rows",
    "qr.issue": "eventId guestId",
    "qr.rotate": "eventId guestId",
    "attendance.checkIn": "eventId gateId",
    "attendance.manualCheckIn": "eventId guestId reason gateId",
    "dashboard.get": "eventId department filter",
    "attendance.list": "eventId page",
    "reports.export": "eventId"
  };
  need(Object.prototype.hasOwnProperty.call(keys, a));
  only(p, keys[a]);
  const save2 = (table, row2) => io.put(table, [row2]);
  function auditEntry(target, action = a, request = id, detail = "") {
    return {
      audit_id: io.uuid(),
      event_id: p.eventId || "",
      actor_id: actor,
      action,
      target_id: target,
      outcome: "ok",
      timestamp: now,
      request_id: request,
      detail_redacted: detail
    };
  }
  function audit(target, action = a, request = id) {
    try {
      save2("AuditLog", auditEntry(target, action, request));
    } catch (e2) {
    }
  }
  if (a === "auth.me") return { name: u.display_name, role: u.role };
  if (a === "settings.get") {
    need(admin2, "FORBIDDEN");
    return db.Settings;
  }
  if (a === "events.list")
    return db.Events.flatMap((e2) => {
      const grant = db.EventAccess.find(
        (x) => x.event_id === e2.event_id && x.user_id === actor && x.status === "active"
      );
      const { event_id, name, event_date, venue, status: status2 } = e2;
      return admin2 ? [{ ...e2, gate_id: owner ? "Admin" : "Manager" }] : grant && status2 === "open" ? [
        {
          event_id,
          name,
          event_date,
          venue,
          status: status2,
          gate_id: grant.gate_id
        }
      ] : [];
    });
  if (a === "users.list") {
    need(owner, "FORBIDDEN");
    return {
      users: db.Users,
      access: db.EventAccess,
      audit: db.AuditLog.slice(-20)
    };
  }
  if (a === "users.update") {
    need(owner, "FORBIDDEN");
    const x = p.user;
    only(x, "email display_name auth_subject status");
    const sub = field(x.auth_subject), old = db.Users.find((y) => y.auth_subject === sub);
    need(old?.role !== "admin" && ["active", "disabled"].includes(x.status));
    const row2 = {
      user_id: old?.user_id || io.uuid(),
      auth_subject: sub,
      email: field(x.email),
      display_name: field(x.display_name),
      status: x.status,
      role: "staff",
      created_at: old?.created_at || now,
      updated_at: now
    };
    save2("Users", row2);
    audit(row2.user_id);
    return row2;
  }
  if (a === "settings.update") {
    need(admin2, "FORBIDDEN");
    need(["lo", "en"].includes(p.locale));
    save2("Settings", { key: "locale", value: p.locale });
    audit("locale");
    return {};
  }
  const e = db.Events.find((x) => x.event_id === p.eventId);
  if (a === "events.create" || a === "events.update") {
    need(admin2, "FORBIDDEN");
    need(e || a === "events.create");
    const v = p.event;
    only(v, "name venue event_date starts_at ends_at capacity status");
    for (const k of ["name", "venue", "event_date", "starts_at", "ends_at"])
      v[k] = field(v[k]);
    need(
      typeof v.capacity === "string" && v.capacity.length <= 9 && [v.starts_at, v.ends_at].every(
        (x) => /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)
      ) && Number.isFinite(Date.parse(v.event_date))
    );
    need(
      ["draft", "open", "closed"].includes(v.status) && /^\d{4}-\d\d-\d\d$/.test(v.event_date) && /^\d*$/.test(v.capacity) && Date.parse(v.starts_at) < Date.parse(v.ends_at)
    );
    const row2 = {
      ...e,
      ...v,
      event_id: e?.event_id || io.uuid(),
      created_at: e?.created_at || now,
      created_by: e?.created_by || actor,
      updated_at: now
    };
    save2("Events", row2);
    audit(row2.event_id);
    return row2;
  }
  need(e, "FORBIDDEN");
  const same = (x) => x.event_id === e.event_id;
  if (a.startsWith("access.")) {
    need(owner, "FORBIDDEN");
    need(db.Users.some((x) => x.user_id === p.userId && x.role === "staff"));
    const grant = a === "access.assign";
    save2("EventAccess", {
      event_id: p.eventId,
      user_id: p.userId,
      gate_id: grant ? field(p.gateId) : "",
      status: grant ? "active" : "disabled"
    });
    audit(p.userId);
    return {};
  }
  const gate = admin2 ? owner ? "Admin" : "Manager" : db.EventAccess.find(
    (x) => same(x) && x.user_id === actor && x.status === "active"
  )?.gate_id;
  need(
    gate && (admin2 || e.status === "open" || a.startsWith("attendance.")),
    "FORBIDDEN"
  );
  const all = db.Guests.filter(same), guests2 = all.filter((x) => x.status === "active");
  const confirmed = new Map(
    db.Attendance.filter((x) => same(x) && x.state === "confirmed").map((x) => [
      x.guest_id,
      x
    ])
  );
  const view = (g) => ({
    guest_id: g.guest_id,
    full_name: g.full_name,
    guest_code: g.guest_code,
    store_code: g.store_code || "",
    department: g.department,
    checked: confirmed.get(g.guest_id)?.checked_in_at || "",
    ...admin2 ? { phone: g.phone, issued: !!g.qr_token_hash } : {}
  });
  if (p.department !== void 0) field(p.department, true);
  if (p.filter !== void 0)
    need(["", "arrived", "pending"].includes(p.filter));
  const page2 = Number(p.page || 0);
  need(Number.isInteger(page2) && page2 >= 0 && page2 < 1e5);
  if (a === "guests.list") {
    const search2 = field(p.search || "", true).toLowerCase();
    const code = p.code === void 0 ? "" : field(p.code).normalize("NFKC").toUpperCase();
    const limit = io.limit || 20;
    const matches = guests2.filter(
      (g) => (!p.department || p.department === g.department) && (!p.filter || p.filter === (confirmed.has(g.guest_id) ? "arrived" : "pending")) && (code ? g.store_code === code || g.guest_code === code : [g.full_name, g.guest_code, g.store_code].join(" ").toLowerCase().includes(search2))
    );
    return {
      rows: matches.slice(page2 * limit, (page2 + 1) * limit).map((g) => ({
        ...view(g),
        ...io.lookup ? { validation: g.qr_token_hash || "" } : {}
      })),
      total: matches.length,
      ...admin2 ? { eventTotal: guests2.length } : {},
      departments: [...new Set(guests2.map((g) => g.department))]
    };
  }
  if (a === "dashboard.get" || a === "reports.export" || a === "attendance.list") {
    need(admin2 || a === "dashboard.get", "FORBIDDEN");
    need(admin2 || !p.department && !p.filter, "FORBIDDEN");
    const rows2 = guests2.map(view).filter(
      (g) => (!p.department || p.department === g.department) && (!p.filter || p.filter === (g.checked ? "arrived" : "pending"))
    ), arrived2 = rows2.filter((x) => x.checked).sort((x, y) => y.checked.localeCompare(x.checked));
    if (a === "reports.export") {
      need(rows2.length <= 5e3);
      audit(e.event_id);
      return rows2;
    }
    if (a === "attendance.list")
      return arrived2.slice(page2 * 20, page2 * 20 + 20);
    const hours = Array(24).fill(0), departments = /* @__PURE__ */ new Map();
    for (const g of rows2) {
      if (g.checked) hours[(new Date(g.checked).getUTCHours() + 7) % 24]++;
      const d = departments.get(g.department) || {
        name: g.department,
        total: 0,
        count: 0
      };
      d.total++;
      if (g.checked) d.count++;
      departments.set(d.name, d);
    }
    return {
      total: rows2.length,
      count: arrived2.length,
      latest: arrived2.slice(0, 3),
      ...admin2 ? {
        hours,
        allDepartments: [...new Set(guests2.map((g) => g.department))],
        departments: [...departments.values()]
      } : {}
    };
  }
  const guest = guests2.find((x) => x.guest_id === p.guestId);
  if (a.startsWith("attendance.")) {
    const manual = a === "attendance.manualCheckIn", method = manual ? "manual" : "qr";
    need(p.gateId === gate, "FORBIDDEN");
    if (e.status !== "open" && !db.Attendance.some((x) => x.request_id === id))
      need(false, "EVENT_CLOSED");
    const g = manual ? guest : guests2.find((x) => hash && x.qr_token_hash === hash);
    need(g, "INVALID_QR");
    const reason = manual ? field(p.reason) : "";
    const prior = db.Attendance.find((x) => x.request_id === id);
    if (prior)
      need(
        same(prior) && prior.guest_id === g.guest_id && prior.method === method && prior.checked_in_by === actor && prior.reason === reason && prior.gate_id === gate && prior.state === "confirmed",
        "REQUEST_CONFLICT"
      );
    if (!prior)
      need(
        e.status === "open" && Date.parse(e.starts_at) <= Date.now() && Date.now() <= Date.parse(e.ends_at),
        "EVENT_CLOSED"
      );
    const original = prior || confirmed.get(g.guest_id);
    if (!original) {
      const row2 = {
        attendance_id: io.uuid(),
        event_id: p.eventId,
        guest_id: g.guest_id,
        request_id: id,
        checked_in_at: now,
        checked_in_by: actor,
        gate_id: gate,
        method,
        reason,
        state: "confirmed"
      };
      save2("Attendance", row2);
      audit(row2.attendance_id);
    } else if (!prior) {
      audit(original.attendance_id, "attendance.duplicate");
    }
    return {
      result: prior ? "IDEMPOTENT_REPLAY" : original ? "ALREADY_CHECKED_IN" : "CHECKED_IN",
      guestId: g.guest_id,
      name: g.full_name,
      time: original?.checked_in_at || now,
      gate: original?.gate_id || gate
    };
  }
  need(admin2, "FORBIDDEN");
  const deletedGuest = (target) => ({
    ...target,
    status: "deleted",
    full_name: "",
    guest_code: "",
    store_code: "",
    phone: "",
    department: "",
    qr_token_hash: "",
    updated_at: now
  });
  if (a === "guests.deletePreview" || a === "guests.deleteAll") {
    const arrived2 = guests2.filter((g) => confirmed.has(g.guest_id)).length;
    const revision = io.digest(
      JSON.stringify([
        actor,
        e.event_id,
        e.name,
        guests2,
        guests2.map((g) => confirmed.get(g.guest_id)?.attendance_id || null)
      ])
    );
    if (a === "guests.deletePreview")
      return { name: e.name, count: guests2.length, arrived: arrived2, revision };
    need(
      Number.isInteger(p.count) && p.count > 0 && typeof p.revision === "string"
    );
    const fingerprint = io.digest(JSON.stringify([p.revision, p.count]));
    const previous = db.AuditLog.find((entry) => entry.request_id === id);
    if (previous) {
      need(
        same(previous) && previous.actor_id === actor && previous.action === a && JSON.parse(previous.detail_redacted).fingerprint === fingerprint,
        "REQUEST_CONFLICT"
      );
      return { count: p.count };
    }
    need(guests2.length === p.count && revision === p.revision, "LIST_CHANGED");
    const detail = JSON.stringify({
      count: p.count,
      arrived: arrived2,
      fingerprint
    });
    (io.deleteGuestRows || io.clearGuests)(
      io.deleteGuestRows ? guests2 : guests2.map(deletedGuest),
      auditEntry(e.event_id, a, id, detail)
    );
    return { count: p.count };
  }
  if (a === "guests.delete") {
    const target = all.find((g) => g.guest_id === field(p.guestId));
    need(target, "INVALID_INPUT");
    if (io.deleteGuestRows) {
      need(target.status === "active");
      io.deleteGuestRows([target], auditEntry(target.guest_id));
      return { guest_id: target.guest_id };
    }
    need(!confirmed.has(target.guest_id), "GUEST_CHECKED_IN");
    if (target.status === "deleted") return { guest_id: target.guest_id };
    need(target.status === "active");
    save2("Guests", deletedGuest(target));
    audit(target.guest_id);
    return { guest_id: target.guest_id };
  }
  const make = (v, old) => ({
    ...old,
    ...v,
    event_id: p.eventId,
    guest_id: old?.guest_id || io.uuid(),
    created_at: old?.created_at || now,
    updated_at: now,
    status: "active"
  });
  const codes = new Set(
    all.filter((g) => a !== "guests.update" || g !== guest).map((g) => g.guest_code.trim().normalize("NFKC").toUpperCase())
  );
  if (a.startsWith("guests.import")) {
    need(Array.isArray(p.rows) && p.rows.length && p.rows.length <= 200);
    const batch2 = db.ImportBatches.find((x) => x.request_id === id);
    const fingerprint = io.digest(
      JSON.stringify([id, p.eventId, actor, p.rows])
    );
    if (batch2) {
      need(
        same(batch2) && batch2.actor_id === actor && batch2.batch_id === fingerprint,
        "REQUEST_CONFLICT"
      );
      return { count: Number(batch2.row_count) };
    }
    const valid2 = [], errors = [];
    p.rows.forEach((row2, i) => {
      try {
        const v = guestFields(row2);
        need(!codes.has(v.guest_code), "DUPLICATE");
        codes.add(v.guest_code);
        valid2.push(make(v));
      } catch (err) {
        errors.push({ row: i + 2, error: err.message });
      }
    });
    if (a === "guests.importCommit") {
      need(valid2.length);
      io.put("Guests", valid2);
      save2("ImportBatches", {
        batch_id: fingerprint,
        event_id: p.eventId,
        actor_id: actor,
        request_id: id,
        state: "confirmed",
        row_count: valid2.length,
        created_at: now
      });
      audit(id);
    }
    return { count: valid2.length, errors };
  }
  need(guest || a === "guests.create");
  let row = guest;
  if (a.startsWith("guests.")) {
    const v = guestFields(p.guest);
    need(!codes.has(v.guest_code), "DUPLICATE");
    row = make(v, guest);
  }
  if (a !== "guests.update") {
    need(
      hash && !confirmed.has(row.guest_id) && !db.Guests.some((g) => g.qr_token_hash === hash)
    );
    need(!row.qr_token_hash || a === "qr.rotate", "ROTATION_REQUIRED");
    row = {
      ...row,
      qr_token_hash: hash,
      qr_version: Number(row.qr_version || 0) + 1,
      updated_at: now
    };
  }
  save2("Guests", row);
  audit(row.guest_id);
  return {
    guest_id: row.guest_id,
    name: row.full_name,
    guest_code: row.guest_code,
    store_code: row.store_code || ""
  };
}
function fixture() {
  const db = Object.fromEntries(Object.keys(schema).map((k) => [k, []]));
  const day = new Date(Date.now() + 252e5).toISOString().slice(0, 10);
  db.Events = ["Annual Meeting 2026", "Team Party"].map((name, i) => ({
    event_id: "e" + i,
    name,
    event_date: day,
    venue: "Vientiane",
    starts_at: new Date(Date.now() - 864e5).toISOString(),
    ends_at: new Date(Date.now() + 864e5).toISOString(),
    status: i ? "draft" : "open",
    capacity: "150"
  }));
  db.Users = ["admin", "staff"].map((role, i) => ({
    user_id: role,
    role,
    auth_subject: "demo-" + role,
    display_name: i ? "Staff 01" : "Ken",
    email: role + "@example.invalid",
    status: "active"
  }));
  db.EventAccess.push({
    user_id: "staff",
    gate_id: "Gate 01",
    event_id: "e0",
    status: "active"
  });
  for (let i = 0; i < 150; i++) {
    const guest_id = "g" + i, department2 = i < 60 ? "Sales" : i < 100 ? "Marketing" : "Finance";
    db.Guests.push({
      guest_id,
      event_id: "e0",
      full_name: ["Somphone", "Anousone", "Vilay", "Khampheng", "Bounmy", "Sengdao"][i % 6] + (i >= 6 ? " " + i : ""),
      department: department2,
      store_code: "ST-" + String(i + 1).padStart(4, "0"),
      guest_code: "EMP-" + String(i + 1).padStart(3, "0"),
      phone: "020000000",
      status: "active"
    });
    if (i < 45 || i >= 60 && i < 90 || i >= 100 && i < 133)
      db.Attendance.push({
        attendance_id: randomUUID(),
        event_id: "e0",
        guest_id,
        request_id: randomUUID(),
        state: "confirmed",
        checked_in_at: Date.now() - (133 - i) * 19e4 - Math.abs(Math.sin(i / 12)) * 12e5
      });
  }
  for (const x of db.Attendance)
    x.checked_in_at = new Date(x.checked_in_at).toISOString();
  const io = {
    uuid: randomUUID,
    digest,
    clearGuests(rows2, audit) {
      const changes = new Map(rows2.map((row) => [row.guest_id, row]));
      db.Guests = db.Guests.map((g) => changes.get(g.guest_id) || g);
      db.AuditLog.push(audit);
    },
    put(k, rows2) {
      for (const row of rows2) {
        const keys = schema[k].slice(0, k === "EventAccess" ? 2 : 1);
        const old = db[k].find((x) => keys.every((key) => x[key] === row[key]));
        if (old) Object.assign(old, row);
        else db[k].push(row);
      }
    }
  };
  return { db, io, run: (q) => execute(db, q, io) };
}

// scripts/pages-store.js
var connection;
function openStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("beertheam-event-demo", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("events");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(Error("DEMO_STORAGE"));
  });
}
async function transaction(run2) {
  const db = await (connection ??= openStore());
  return new Promise((resolve, reject) => {
    const tx = db.transaction("events", "readwrite");
    const store = tx.objectStore("events");
    const request = store.get("demo");
    let answer;
    request.onsuccess = () => {
      try {
        const record = request.result || { scanners: {} };
        const result2 = run2(record);
        answer = result2.data;
        if (result2.clear) store.clear();
        else if (result2.write || !request.result) store.put(record, "demo");
      } catch (e) {
        reject(e);
        tx.abort();
      }
    };
    tx.onabort = () => reject(Error("DEMO_STORAGE"));
    tx.oncomplete = () => resolve(answer);
  });
}
var uuid = /^[a-f0-9-]{36}$/;
var valid = (condition) => {
  if (!condition) throw Error("BAD_SETUP");
};
var validText = (v, optional = false) => typeof v === "string" && v.length <= 150 && (optional || v.trim()) && !/[\x00-\x1f]/.test(v);
var validTime = (v) => typeof v === "string" && v.length <= 30 && Number.isFinite(Date.parse(v));
function pack(db, id) {
  const event2 = db.Events.find((e) => e.event_id === id);
  if (!event2 || event2.status !== "open") throw Error("EVENT_CLOSED");
  const arrived2 = new Map(
    db.Attendance.filter(
      (a) => a.event_id === id && a.state === "confirmed"
    ).map((a) => [a.guest_id, a.checked_in_at])
  );
  const rows2 = db.Guests.filter(
    (g) => g.event_id === id && g.status === "active" && g.qr_token_hash
  ).map((g) => [
    g.guest_id,
    g.full_name,
    g.guest_code,
    g.store_code || "",
    g.qr_token_hash,
    arrived2.get(g.guest_id) || ""
  ]);
  if (!rows2.length && !event2.transferId) throw Error("NO_PASSES");
  event2.transferId ??= crypto.randomUUID();
  event2.revision = (event2.revision || 0) + 1;
  const packet = [
    event2.transferId,
    event2.revision,
    event2.name,
    event2.event_date,
    event2.starts_at,
    event2.ends_at,
    rows2
  ];
  const encoded = new TextEncoder().encode(JSON.stringify(packet));
  if (encoded.length > 4e6 || rows2.length > 5e3)
    throw Error("FILE_LIMIT");
  let binary = "";
  for (let i = 0; i < encoded.length; i += 8192)
    binary += String.fromCharCode(...encoded.subarray(i, i + 8192));
  return { code: "EHSET1:" + btoa(binary), count: rows2.length };
}
function unpack(code) {
  valid(
    typeof code === "string" && code.startsWith("EHSET1:") && code.length < 55e5
  );
  let packet;
  try {
    const bytes = Uint8Array.from(atob(code.slice(7)), (c) => c.charCodeAt(0));
    packet = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes)
    );
  } catch {
    throw Error("BAD_SETUP");
  }
  valid(Array.isArray(packet) && packet.length === 7);
  const [id, revision, name, day, start, end, rows2] = packet;
  valid(
    typeof id === "string" && uuid.test(id) && Number.isSafeInteger(revision) && revision > 0
  );
  valid(
    validText(name) && validTime(day) && /^\d{4}-\d\d-\d\d$/.test(day) && validTime(start) && validTime(end) && Date.parse(start) < Date.parse(end)
  );
  valid(Array.isArray(rows2) && rows2.length <= 5e3);
  const ids = /* @__PURE__ */ new Set(), hashes = /* @__PURE__ */ new Set(), codes = /* @__PURE__ */ new Set();
  for (const row of rows2) {
    valid(Array.isArray(row) && row.length === 6);
    const [gid, guest, guestCode, store, hash, time2] = row;
    valid(
      typeof gid === "string" && /^(?:g\d{1,4}|[a-f0-9-]{36})$/.test(gid) && !ids.has(gid)
    );
    valid(
      validText(guest) && validText(guestCode) && !codes.has(guestCode) && validText(store, true)
    );
    valid(
      typeof hash === "string" && /^[a-f0-9]{64}$/.test(hash) && !hashes.has(hash) && (time2 === "" || validTime(time2))
    );
    ids.add(gid);
    hashes.add(hash);
    codes.add(guestCode);
  }
  return { id, revision, name, day, start, end, rows: rows2 };
}
function receive(record, code, commit) {
  const { id, revision, name, day, start, end, rows: rows2 } = unpack(code);
  const current = record.scanners[id];
  if (current && revision < current.revision) throw Error("STALE_SETUP");
  if (record.main.Events.some((e) => e.transferId === id))
    throw Error("OWN_SETUP");
  const info = { id, name, count: rows2.length, revision, day };
  if (!commit) return info;
  const event2 = {
    event_id: id,
    name,
    event_date: day,
    venue: "Demo",
    starts_at: start,
    ends_at: end,
    status: "open"
  };
  const attendance = current?.attendance || [];
  const seen = new Set(attendance.map((a) => a.guest_id));
  const guests2 = rows2.map(
    ([guest_id, full_name, guest_code, store_code, qr_token_hash, time2]) => {
      if (time2 && !seen.has(guest_id))
        attendance.push({
          attendance_id: crypto.randomUUID(),
          event_id: id,
          guest_id,
          checked_in_at: time2,
          gate_id: "Demo",
          state: "confirmed"
        });
      return {
        event_id: id,
        guest_id,
        full_name,
        guest_code,
        store_code,
        qr_token_hash,
        department: "Demo",
        status: "active"
      };
    }
  );
  record.scanners[id] = { revision, event: event2, guests: guests2, attendance };
  record.active = id;
  return info;
}

// scripts/pages-api.js
var digest = (value) => bytesToHex(sha256(new TextEncoder().encode(value)));
var seed = fixture();
var subject;
var scanner;
var reads = /* @__PURE__ */ new Set([
  "events.list",
  "settings.get",
  "users.list",
  "guests.list",
  "guests.deletePreview",
  "guests.importPreview",
  "dashboard.get",
  "attendance.list",
  "auth.me",
  "demo.preview"
]);
async function api(action, p = {}, id = crypto.randomUUID()) {
  if (action === "config") return { demo: true, portable: true };
  if (action === "auth.logout") {
    subject = scanner = null;
    return {};
  }
  const login2 = action === "auth.login";
  if (login2 && !["demo-admin", "demo-staff"].includes(p.account))
    throw Error("FORBIDDEN");
  const actor = login2 ? p.account : subject;
  if (!actor) throw Error("SESSION_EXPIRED");
  let hash, token;
  if (action === "attendance.checkIn") {
    if (!/^EH1:[\w-]{43}$/.test(p.token)) throw Error("INVALID_QR");
    hash = digest(p.token);
    p = { ...p };
    delete p.token;
  }
  if (["qr.issue", "qr.rotate", "guests.create"].includes(action)) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    token = "EH1:" + btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    hash = digest(token);
  }
  const answer = await transaction((record) => {
    record.main ??= structuredClone(seed.db);
    const selected2 = login2 ? actor === "demo-staff" && record.active : scanner;
    const remote = record.scanners[selected2];
    if (action === "demo.clear" && actor === "demo-admin")
      return { clear: true };
    if (action === "demo.pack" && actor === "demo-admin")
      return { data: pack(record.main, p.eventId), write: true };
    if (action === "demo.preview" || action === "demo.receive") {
      const commit = action === "demo.receive";
      return { data: receive(record, p.code, commit), write: commit };
    }
    if (action === "demo.detach" && actor === "demo-staff") {
      delete record.active;
      return { write: true };
    }
    if (selected2 && !remote) throw Error("SESSION_EXPIRED");
    const state = fixture();
    if (remote) {
      state.db.Events = [remote.event];
      state.db.Guests = remote.guests;
      state.db.Attendance = remote.attendance;
      state.db.EventAccess = [
        {
          event_id: selected2,
          user_id: "staff",
          gate_id: "Gate 01",
          status: "active"
        }
      ];
    } else Object.assign(state.db, record.main);
    const a = login2 ? "auth.me" : action;
    let data;
    try {
      data = state.run({
        action: a,
        p: login2 ? {} : p,
        subject: actor,
        id,
        hash
      });
    } catch (e) {
      if (e.message === "INVALID_QR" && hash) throw Error("PASS_MISSING");
      throw e;
    }
    if (!remote) record.main = state.db;
    if (login2) data.scanner = selected2 || null;
    return {
      data: structuredClone(token ? { ...data, token } : data),
      write: !reads.has(a)
    };
  });
  if (login2) {
    subject = actor;
    scanner = answer.scanner;
  }
  if (action === "demo.receive") {
    subject = "demo-staff";
    scanner = answer.id;
  }
  if (action === "demo.detach" || action === "demo.clear")
    subject = scanner = null;
  return answer;
}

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
    [date2, event2.venue].filter(Boolean).join("  \xB7  "),
    38,
    950,
    400
  );
  const name = wrap(ticket.name, 62, 960);
  const codes = [
    [t2("\u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EAE\u0EC9\u0EB2\u0E99", "Store code"), ticket.store_code],
    [t2("\u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EC1\u0E82\u0E81", "Guest code"), ticket.guest_code]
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
    "EVENT HUB   /   " + t2("\u0E9A\u0EB1\u0E94\u0EC0\u0E8A\u0EB5\u0E99", "INVITATION"),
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
  text(t2("\u0E9C\u0EB9\u0EC9\u0E96\u0EB7\u0E81\u0EC0\u0E8A\u0EB5\u0E99", "Invited guest"), 540, head + 64, font(37, 500), muted);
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
      "\u0E96\u0EC9\u0EB2\u0EAA\u0EB0\u0EC1\u0E81\u0E99\u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9 \u0EC3\u0EAB\u0EC9\u0EC1\u0E88\u0EC9\u0E87\u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EC1\u0E81\u0EC8\u0E9E\u0EB0\u0E99\u0EB1\u0E81\u0E87\u0EB2\u0E99",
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
  ].filter(Boolean).join(" \xB7 ");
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
  ["\u0E8A\u0EB7\u0EC8", "full_name"],
  ["\u0E8A\u0EB7\u0EC8\u0EC0\u0E95\u0EB1\u0EA1", "full_name"],
  ["\u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EAE\u0EC9\u0EB2\u0E99", "store_code"],
  ["code", "guest_code"],
  ["\u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EC1\u0E82\u0E81", "guest_code"],
  ["\u0E9E\u0EB0\u0EC1\u0E99\u0E81", "department"],
  ["\u0EC0\u0E9A\u0EB5\u0EC2\u0E97", "phone"],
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
  if (!stream?.getVideoTracks()[0]?.getCapabilities?.().torch) return;
  await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: !on }] });
  on = !on;
}
async function startCamera(video, submit2, continuous = false) {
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
  const track = s.getVideoTracks()[0];
  const caps = track.getCapabilities?.();
  if (caps?.focusMode?.includes("continuous"))
    try {
      await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] });
    } catch {
    }
  if (id !== serial) return;
  let seen = "", lastSeen = 0;
  if (caps?.torch) document.querySelector("#torch").hidden = false;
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
          if (!continuous) {
            stopCamera();
            submit2(token);
            return;
          }
          if (seen !== token || now - lastSeen > 1250) submit2(token);
          seen = token;
          lastSeen = now;
        }
      } catch {
        detector = null;
      }
    }
    if (id === serial) frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}

// pages.js
var $ = (s) => document.querySelector(s);
var main = $("main");
var nav = $("nav");
var dialog = $("dialog");
var lang = localStorage.lang || "lo";
var config;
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
var team;
var busy = false;
var delay = 15e3;
var timer;
var install;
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
  open: t("\u0EC0\u0E9B\u0EB5\u0E94", "Open"),
  draft: t("\u0EAE\u0EC8\u0EB2\u0E87", "Draft"),
  closed: t("\u0E9B\u0EB4\u0E94", "Closed")
})[s];
var msg = (c) => ({
  FORBIDDEN: t("\u0E9A\u0ECD\u0EC8\u0EA1\u0EB5\u0EAA\u0EB4\u0E94\u0EC0\u0E82\u0EBB\u0EC9\u0EB2", "Access denied"),
  PASS_MISSING: t("\u0E9A\u0ECD\u0EC8\u0E9E\u0EBB\u0E9A\u0E9A\u0EB1\u0E94\u0EC3\u0E99\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0E99\u0EB5\u0EC9", "Pass not on this device"),
  BAD_SETUP: t("\u0E82\u0ECD\u0EC9\u0EA1\u0EB9\u0E99\u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2\u0E9A\u0ECD\u0EC8\u0E96\u0EB7\u0E81\u0E95\u0EC9\u0EAD\u0E87", "Invalid scanner setup"),
  STALE_SETUP: t(
    "\u0E8A\u0EB8\u0E94\u0E99\u0EB5\u0EC9\u0EC0\u0E81\u0EBB\u0EC8\u0EB2\u0EC1\u0EA5\u0EC9\u0EA7. \u0E82\u0ECD\u0E8A\u0EB8\u0E94\u0EA5\u0EC8\u0EB2\u0EAA\u0EB8\u0E94\u0E88\u0EB2\u0E81\u0E9C\u0EB9\u0EC9\u0EAD\u0EAD\u0E81\u0E9A\u0EB1\u0E94",
    "Outdated list. Request the latest scanner setup."
  ),
  OWN_SETUP: t(
    "\u0E9A\u0EB1\u0E94\u0EA2\u0EB9\u0EC8\u0EC3\u0E99\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0E99\u0EB5\u0EC9\u0EC1\u0EA5\u0EC9\u0EA7. \u0EC3\u0EAB\u0EC9\u0EAD\u0EB5\u0E81\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0EAA\u0EB0\u0EC1\u0E81\u0E99 QR \u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2",
    "Already on this device. Scan the setup QR on the other device."
  ),
  DEMO_STORAGE: t(
    "\u0E9A\u0EB1\u0E99\u0E97\u0EB6\u0E81\u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9. \u0E81\u0EA7\u0E94\u0E9E\u0EB7\u0EC9\u0E99\u0E97\u0EB5\u0EC8 \u0EC1\u0EA5\u0EB0 \u0EAA\u0EB4\u0E94\u0E9A\u0EB1\u0E99\u0E97\u0EB6\u0E81\u0E82\u0EAD\u0E87\u0E9A\u0EA3\u0EB2\u0EA7\u0EC0\u0E8A\u0EB5",
    "Cannot save. Check storage space and browser permissions."
  ),
  NO_PASSES: t("\u0EAD\u0EAD\u0E81\u0E9A\u0EB1\u0E94 QR \u0EC3\u0EAB\u0EC9\u0EC1\u0E82\u0E81\u0E81\u0EC8\u0EAD\u0E99\u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2", "Issue a guest pass first."),
  INVALID_QR: t("QR \u0E9A\u0ECD\u0EC8\u0E96\u0EB7\u0E81\u0E95\u0EC9\u0EAD\u0E87", "Invalid QR code"),
  EVENT_CLOSED: t("\u0E87\u0EB2\u0E99\u0E9B\u0EB4\u0E94\u0EC1\u0EA5\u0EC9\u0EA7", "Event closed or outside check-in hours"),
  LIST_CHANGED: t(
    "\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8 \u0EAB\u0EBC\u0EB7 \u0E8D\u0EAD\u0E94\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0E9B\u0EC8\u0EBD\u0E99\u0EC1\u0EA5\u0EC9\u0EA7. \u0E81\u0EB0\u0EA5\u0EB8\u0E99\u0EB2\u0E81\u0EA7\u0E94\u0E84\u0EB7\u0E99\u0E81\u0EC8\u0EAD\u0E99\u0EA5\u0EBB\u0E9A.",
    "Guests or arrivals changed. Review the list again before deleting."
  ),
  GUEST_CHECKED_IN: t(
    "\u0EA5\u0EBB\u0E9A\u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9 \u0EC0\u0E9E\u0EB2\u0EB0\u0EC1\u0E82\u0E81\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0EC1\u0EA5\u0EC9\u0EA7",
    "Checked-in guests cannot be deleted."
  ),
  BAD_COLUMNS: t(
    "\u0E81\u0EA7\u0E94\u0EAB\u0EBB\u0EA7\u0E96\u0EB1\u0E99\u0EC3\u0EAB\u0EC9\u0E81\u0EBB\u0E87\u0E81\u0EB1\u0E9A\u0EC1\u0E9A\u0E9A\u0E9F\u0EAD\u0EA1",
    "Check the headers and columns against the template."
  ),
  FILE_LIMIT: t(
    "\u0EC4\u0E9F\u0EA5\u0ECC\u0EC3\u0EAB\u0E8D\u0EC8\u0EC0\u0E81\u0EB5\u0E99\u0EC4\u0E9B. \u0E81\u0EB0\u0EA5\u0EB8\u0E99\u0EB2\u0EC1\u0E9A\u0EC8\u0E87\u0EC0\u0E9B\u0EB1\u0E99\u0EC4\u0E9F\u0EA5\u0ECC\u0E99\u0EC9\u0EAD\u0E8D\u0EA5\u0EBB\u0E87 \u0E9A\u0ECD\u0EC8\u0EC0\u0E81\u0EB5\u0E99 200 \u0E84\u0EBB\u0E99\u0E95\u0ECD\u0EC8\u0EC4\u0E9F\u0EA5\u0ECC.",
    "Split the file into smaller batches of up to 200 guests."
  ),
  BAD_WORKBOOK: t(
    "\u0EC0\u0E9B\u0EB5\u0E94\u0EC4\u0E9F\u0EA5\u0ECC\u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9. \u0E81\u0EB0\u0EA5\u0EB8\u0E99\u0EB2\u0E9A\u0EB1\u0E99\u0E97\u0EB6\u0E81\u0EC0\u0E9B\u0EB1\u0E99 .xlsx \u0EAB\u0EBC\u0EB7 .csv",
    "Cannot read this file. Save it as .xlsx or .csv."
  ),
  EMPTY_FILE: t("\u0E9A\u0ECD\u0EC8\u0E9E\u0EBB\u0E9A\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0EC1\u0E82\u0E81\u0EC3\u0E99\u0EC4\u0E9F\u0EA5\u0ECC", "No guests found in the file."),
  DUPLICATE: t("\u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0E8A\u0EC9\u0EB3", "Duplicate code"),
  SESSION_EXPIRED: t("\u0E81\u0EB0\u0EA5\u0EB8\u0E99\u0EB2\u0EC0\u0E82\u0EBB\u0EC9\u0EB2\u0EC3\u0EDD\u0EC8", "Session expired. Sign in again."),
  INVALID_INPUT: t("\u0E81\u0EA7\u0E94\u0E82\u0ECD\u0EC9\u0EA1\u0EB9\u0E99\u0EAD\u0EB5\u0E81\u0E84\u0EB1\u0EC9\u0E87", "Check your entries"),
  OFFLINE_PENDING: t("\u0E82\u0EB2\u0E94\u0E81\u0EB2\u0E99\u0EC0\u0E8A\u0EB7\u0EC8\u0EAD\u0EA1\u0E95\u0ECD\u0EC8", "Connection lost"),
  BUSY_RETRY: t("\u0EA5\u0EB0\u0E9A\u0EBB\u0E9A\u0E9A\u0ECD\u0EC8\u0EAB\u0EA7\u0EC8\u0EB2\u0E87", "Busy. Retry shortly.")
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
function reset() {
  guests = [];
  user = pass = selected = team = summary = pending = rows = result = event = null;
  events = [];
  dialog.close();
  dialog.innerHTML = "";
  go("login");
}
var titles = () => ({
  home: admin ? "Event Hub." : t("\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99", "Check in."),
  events: t("\u0E87\u0EB2\u0E99", "Events"),
  event: t("\u0E82\u0ECD\u0EC9\u0EA1\u0EB9\u0E99\u0E87\u0EB2\u0E99", "Event details"),
  guests: t("\u0EC1\u0E82\u0E81", "Guests"),
  guest: t("\u0E82\u0ECD\u0EC9\u0EA1\u0EB9\u0E99\u0EC1\u0E82\u0E81", "Guest details"),
  import: t("\u0E99\u0EB3\u0EC0\u0E82\u0EBB\u0EC9\u0EB2\u0EC1\u0E82\u0E81", "Import guests"),
  pass: t("\u0E9A\u0EB1\u0E94 QR", "Guest QR pass"),
  scan: t("\u0EAA\u0EB0\u0EC1\u0E81\u0E99 QR", "Scan QR"),
  result: t("\u0E9C\u0EBB\u0E99\u0E81\u0EB2\u0E99\u0EAA\u0EB0\u0EC1\u0E81\u0E99", "Scan result"),
  manual: t("\u0E84\u0EBB\u0EC9\u0E99\u0EAB\u0EB2\u0EC1\u0E82\u0E81", "Find guest"),
  reports: t("\u0EA5\u0EB2\u0E8D\u0E87\u0EB2\u0E99", "Reports"),
  team: t("\u0E97\u0EB5\u0EA1\u0E87\u0EB2\u0E99", "Team access"),
  settings: t("\u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2", "Settings"),
  offline: msg("OFFLINE_PENDING")
});
var home = () => t("\u0EDC\u0EC9\u0EB2\u0EAB\u0EBC\u0EB1\u0E81", "Home");
var next = () => btn("scan", t("\u0EAA\u0EB0\u0EC1\u0E81\u0E99\u0E84\u0EBB\u0E99\u0E95\u0ECD\u0EC8\u0EC4\u0E9B", "Scan next guest"), "scan-line", "lime");
var find = () => btn("manual", titles().manual, "search", "clear");
function header() {
  const desc = page === "home" ? (admin ? t("\u0EAA\u0EB0\u0E9A\u0EB2\u0E8D\u0E94\u0EB5", "Good day") : t("\u0E9E\u0EB0\u0E99\u0EB1\u0E81\u0E87\u0EB2\u0E99", "Staff mode")) + " \xB7 " + (admin ? user.name : event?.gate_id || "") : event?.name || "Event Hub";
  return `<header>${page === "home" ? "" : btn("back", "", "chevron-left", "icon").replace("<button", '<button aria-label="Back"')}<div><div class="sub">${esc(desc)}</div><h1>${titles()[page]}</h1></div>${btn("settings", esc(user.name[0]), "", "avatar icon")}</header>`;
}
function navigation() {
  nav.hidden = !user || !!pending;
  if (!user) return;
  nav.innerHTML = [
    ["home", home(), "house"],
    ["guests", titles().guests, "users"],
    ["scan", t("\u0EAA\u0EB0\u0EC1\u0E81\u0E99", "Scan"), "scan-line"],
    ...admin ? [["reports", titles().reports, "chart-column"]] : [],
    ["settings", t("\u0EC0\u0E9E\u0EB5\u0EC8\u0EA1\u0EC0\u0E95\u0EB5\u0EA1", "More"), "settings"]
  ].map(([key, label, i]) => btn(key, label, i, page === key ? "chosen" : "")).join("");
}
var langBtn = () => btn("language", t("English", "\u0E9E\u0EB2\u0EAA\u0EB2\u0EA5\u0EB2\u0EA7"), "languages", "clear");
function login() {
  main.className = "login";
  main.innerHTML = `<div class="center stack"><img src="192.png" alt=""><h1>Event Hub.</h1><p>${t("\u0EA5\u0EB0\u0E9A\u0EBB\u0E9A\u0EA5\u0EBB\u0E87\u0E97\u0EB0\u0E9A\u0EBD\u0E99\u0EC0\u0E82\u0EBB\u0EC9\u0EB2\u0EAE\u0EC8\u0EA7\u0EA1\u0E87\u0EB2\u0E99", "Event attendance management")}</p></div><section><h2>${t("\u0E8D\u0EB4\u0E99\u0E94\u0EB5\u0E95\u0EC9\u0EAD\u0E99\u0EAE\u0EB1\u0E9A", "Welcome back")}</h2><p>${t("\u0EC3\u0E8A\u0EC9\u0E9A\u0EB1\u0E99\u0E8A\u0EB5\u0E97\u0EB5\u0EC8\u0EC4\u0E94\u0EC9\u0EAE\u0EB1\u0E9A\u0EAA\u0EB4\u0E94", "Sign in with your assigned account.")}</p>${config.demo ? btn("demo-admin", t("\u0EC0\u0E82\u0EBB\u0EC9\u0EB2\u0EAA\u0EB9\u0EC8\u0EA5\u0EB0\u0E9A\u0EBB\u0E9A \xB7 Demo", "Continue as Ken \xB7 Demo"), "lock") + btn("demo-staff", t("\u0E9E\u0EB0\u0E99\u0EB1\u0E81\u0E87\u0EB2\u0E99 \xB7 Demo", "Preview Staff mode \xB7 Demo"), "scan-line", "") : '<div id="google"></div>'}<small>${t("\u0EC3\u0E8A\u0EC9\u0E82\u0ECD\u0EC9\u0EA1\u0EB9\u0E99\u0E97\u0EBB\u0E94\u0EA5\u0EAD\u0E87. \u0E96\u0EC9\u0EB2\u0EC3\u0E8A\u0EC9\u0EAD\u0EB5\u0E81\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87 \u0EC3\u0EAB\u0EC9\u0EAA\u0EBB\u0EC8\u0E87\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0E9A\u0EB1\u0E94\u0EC4\u0E9B\u0E81\u0EC8\u0EAD\u0E99.", "Sample data stays in this browser. For a second device, transfer the scanner list first.")}</small></section><div class="center stack">${langBtn()}</div>`;
  if (!config.demo) {
    let init = function() {
      if (!$("#google")) return;
      google.accounts.id.initialize({
        client_id: config.clientId,
        callback: (x) => signIn({ credential: x.credential }).catch(
          (err) => notify(msg(err.message))
        )
      });
      google.accounts.id.renderButton($("#google"), { theme: "outline" });
    };
    if (!config.clientId) {
      $("#google").textContent = "Google OAuth configuration required";
      return;
    }
    if (window.google) init();
    else {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.onload = init;
      s.onerror = () => notify(msg("OFFLINE_PENDING"));
      document.head.append(s);
    }
  }
}
async function signIn(p) {
  user = await api(p ? "auth.login" : "auth.me", p);
  admin = user.role === "admin";
  await go("home");
}
var sync = () => `<div class="line green badge sync">${icon("cloud")} ${config.demo ? t("\u0E82\u0ECD\u0EC9\u0EA1\u0EB9\u0E99\u0E97\u0EBB\u0E94\u0EA5\u0EAD\u0E87 \xB7 Demo", "Demo connection") : t("\u0EC0\u0E8A\u0EB7\u0EC8\u0EAD\u0EA1\u0E95\u0ECD\u0EC8\u0EC1\u0EA5\u0EC9\u0EA7", "Connected")} \u25CF</div>`;
var options = (arr, v) => arr.map(
  ([key, label]) => `<option value="${esc(key)}" ${key === v ? "selected" : ""}>${esc(label)}</option>`
).join("");
function hero() {
  const { count, total } = summary, pc = total ? Math.round(count * 100 / total) : 0;
  return `<section class="hero"><div class="line"><span class="sub">${t("\u0E87\u0EB2\u0E99\u0E97\u0EB5\u0EC8\u0EC0\u0EA5\u0EB7\u0EAD\u0E81", "Active event")}</span><span class="badge">\u25CF ${status(event.status)}</span></div><select aria-label="Event" id="choose">${options(
    events.map((x) => [x.event_id, x.name]),
    event.event_id
  )}</select><p>${date(event.event_date)} \xB7 ${esc(event.venue)}</p><div class="line"><div><strong>${count}</strong> / ${total}</div><h2>${pc}%</h2></div><progress max="100" value="${pc}"></progress><small>${t("\u0EAD\u0EB1\u0E94\u0E95\u0EB2\u0E81\u0EB2\u0E99\u0EC0\u0E82\u0EBB\u0EC9\u0EB2\u0EAE\u0EC8\u0EA7\u0EA1", "Attendance rate")}</small></section>`;
}
var arrived = () => t("\u0EA1\u0EB2\u0EC1\u0EA5\u0EC9\u0EA7", "Arrived");
var waiting = () => t("\u0E8D\u0EB1\u0E87\u0E9A\u0ECD\u0EC8\u0EA1\u0EB2", "Pending");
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
  return `<section><div class="line"><h3>${t("\u0E88\u0EB3\u0E99\u0EA7\u0E99\u0E95\u0EB2\u0EA1\u0EC0\u0EA7\u0EA5\u0EB2", "Arrival activity")}</h3>${btn("refresh", t("\u0EC2\u0EAB\u0EBC\u0E94\u0EC3\u0EDD\u0EC8", "Refresh"), "refresh-cw", "clear")}</div><div class="chart">${hours.map((n, i) => `<div role="img" aria-label="${i}:00 \xB7 ${n}" title="${i}:00 \xB7 ${n}" class="${n === max ? "peak" : ""}" style="height:${n * 100 / max}%"></div>`).join("")}</div><small class="line"><span>00:00</span><span>12:00</span>23:00</small></section>`;
}
var empty = () => `<p>${t("\u0E9A\u0ECD\u0EC8\u0EA1\u0EB5\u0E82\u0ECD\u0EC9\u0EA1\u0EB9\u0E99", "No records yet")}</p>`;
function dashboard() {
  const latest = `<section><h3>${t("\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0EAB\u0EBC\u0EC9\u0EB2\u0EAA\u0EB8\u0E94", "Latest arrivals")}</h3>${summary.latest.map((g) => `<div class="line"><b>${esc(g.full_name)}</b><small>${time(g.checked)}</small></div>`).join("") || empty()}</section>`;
  if (!admin)
    return sync() + hero() + btn("scan", t("\u0EC0\u0EA5\u0EB5\u0EC8\u0EA1\u0EAA\u0EB0\u0EC1\u0E81\u0E99", "Start scanning"), "scan-line", "lime") + '<div class="grid">' + stats() + "</div>" + latest + find() + btn("refresh", t("\u0EC2\u0EAB\u0EBC\u0E94\u0EC3\u0EDD\u0EC8", "Refresh"), "refresh-cw", "");
  return hero() + `<div class="grid"><button data-do="scan" class="tile scan blue">${icon("scan-line")}<h2>${titles().scan}</h2><small>${t("\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0E94\u0EC8\u0EA7\u0E99", "Fast check-in")}</small><span class="button primary">${icon("camera")} ${t("\u0EC0\u0E9B\u0EB5\u0E94\u0E81\u0EC9\u0EAD\u0E87", "Open scanner")}</span></button>${stats()}${btn("guests", titles().guests, "users", "tile")}${btn("reports", titles().reports, "chart-column", "tile")}</div>${chart()}${latest}<div class="row wide">${btn("events", titles().events, "calendar", "")}${btn("team", titles().team, "shield", "")}</div>`;
}
function reports() {
  return hero() + chart() + `<section><h3>${t("\u0E95\u0EB2\u0EA1\u0E9E\u0EB0\u0EC1\u0E99\u0E81", "By department")}</h3>${summary.departments.map((d) => `<div><div class="line">${esc(d.name)}<b>${d.count} / ${d.total}</b></div><progress max="${d.total}" value="${d.count}"></progress></div>`).join("") || empty()}${filters(summary.allDepartments)}${btn("export", t("\u0EAA\u0EBB\u0EC8\u0E87\u0EAD\u0EAD\u0E81 CSV", "Export filtered CSV"), "download")}</section>`;
}
var tabs = (items) => `<div class="tabs">${items.map(([k, l]) => btn("filter:" + k, l, "", filter === k ? "chosen" : "")).join("")}</div>`;
function filters(depts) {
  return tabs([
    ["", t("\u0E97\u0EB1\u0E87\u0EDD\u0EBB\u0E94", "All")],
    ["arrived", arrived()],
    ["pending", waiting()]
  ]) + `<select aria-label="Department" id="dept">${options([["", t("\u0E97\u0EB8\u0E81\u0E9E\u0EB0\u0EC1\u0E99\u0E81", "All departments")], ...depts.map((d) => [d, d])], department)}</select>`;
}
var input = (key, label, value = "", type = "text", required = true) => `<label>${label}<input name="${key}" type="${type}" value="${esc(value)}" maxlength="150" ${required ? "required" : ""}></label>`;
var submit = (label) => `<button class="primary">${icon("check")}${label}</button>`;
var save = () => t("\u0E9A\u0EB1\u0E99\u0E97\u0EB6\u0E81", "Save");
function eventList() {
  return btn("new-event", t("\u0EAA\u0EC9\u0EB2\u0E87\u0E87\u0EB2\u0E99", "Create event"), "plus") + tabs([
    ["", t("\u0E97\u0EB1\u0E87\u0EDD\u0EBB\u0E94", "All")],
    ...["draft", "open", "closed"].map((k) => [k, status(k)])
  ]) + (events.map(
    (x, i) => filter && filter !== x.status ? "" : `<section><div class="line"><h2>${esc(x.name)}</h2><span class="badge">${status(x.status)}</span></div><p>${date(x.event_date)} \xB7 ${esc(x.venue)}</p><div class="row">${btn("open:" + i, t("\u0EC0\u0EA5\u0EB7\u0EAD\u0E81", "Select"), "calendar")}${btn("edit:" + i, t("\u0EC1\u0E81\u0EC9\u0EC4\u0E82", "Edit"), "pencil", "")}</div></section>`
  ).join("") || empty());
}
function eventForm() {
  const v = selected || {}, local = (x) => x ? new Date(Date.parse(x) + 252e5).toISOString().slice(0, 16) : "";
  return `<section><form>${input("name", t("\u0E8A\u0EB7\u0EC8\u0E87\u0EB2\u0E99", "Event name"), v.name)}${input("event_date", t("\u0EA7\u0EB1\u0E99\u0E97\u0EB5", "Date"), v.event_date, "date")}${input("starts_at", t("\u0EC0\u0EA5\u0EB5\u0EC8\u0EA1", "Start") + " \xB7 UTC+7", local(v.starts_at), "datetime-local")}${input("ends_at", t("\u0EAA\u0EB4\u0EC9\u0E99\u0EAA\u0EB8\u0E94", "End") + " \xB7 UTC+7", local(v.ends_at), "datetime-local")}${input("venue", t("\u0EAA\u0EB0\u0E96\u0EB2\u0E99\u0E97\u0EB5\u0EC8", "Venue"), v.venue)}${input("capacity", t("\u0E84\u0EA7\u0EB2\u0EA1\u0E88\u0EB8", "Capacity (optional)"), v.capacity, "number", false)}<label>${t("\u0EAA\u0EB0\u0E96\u0EB2\u0E99\u0EB0", "Status")}<select name="status">${options(
    ["draft", "open", "closed"].map((k) => [k, status(k)]),
    v.status
  )}</select></label>${submit(save())}</form></section>`;
}
function guestForm() {
  const v = selected || {};
  const remove = !selected ? "" : selected.checked ? `<p>${msg("GUEST_CHECKED_IN")}</p>` : btn("delete-guest", t("\u0EA5\u0EBB\u0E9A\u0EC1\u0E82\u0E81", "Delete guest"), "trash-2", "red");
  return `<section><form>${input("full_name", t("\u0E8A\u0EB7\u0EC8\u0EC0\u0E95\u0EB1\u0EA1", "Full name"), v.full_name)}${input("guest_code", t("\u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EC1\u0E82\u0E81", "Guest code"), v.guest_code)}${input("store_code", t("\u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EAE\u0EC9\u0EB2\u0E99 (\u0E96\u0EC9\u0EB2\u0EA1\u0EB5)", "Store code (optional)"), v.store_code, "text", false)}${input("department", t("\u0E9E\u0EB0\u0EC1\u0E99\u0E81", "Department"), v.department)}${input("phone", t("\u0EC0\u0E9A\u0EB5\u0EC2\u0E97", "Phone (optional)"), v.phone, "tel", false)}${submit(selected ? save() : t("\u0E9A\u0EB1\u0E99\u0E97\u0EB6\u0E81 \u0EC1\u0EA5\u0EB0 \u0EAA\u0EC9\u0EB2\u0E87 QR", "Save & generate QR"))}</form>${remove}</section>`;
}
var guests = [];
var guestCodes = (g) => [
  g.store_code && t("\u0EAE\u0EC9\u0EB2\u0E99 ", "Store ") + g.store_code,
  t("\u0EC1\u0E82\u0E81 ", "Guest ") + g.guest_code
].filter(Boolean).map(esc).join(" \xB7 ");
function guestActions() {
  return admin && page === "guests" ? `<div class="row">${btn("new-guest", t("\u0EC0\u0E9E\u0EB5\u0EC8\u0EA1\u0EC1\u0E82\u0E81", "Add guest"), "plus")}${btn("import", t("\u0E99\u0EB3\u0EC0\u0E82\u0EBB\u0EC9\u0EB2 Excel / CSV", "Import Excel / CSV"), "upload", "")}</div>` : "";
}
function guestSearch() {
  return `<form class="line"><input aria-label="Search" name="search" placeholder="${t("\u0E8A\u0EB7\u0EC8 / \u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EC1\u0E82\u0E81 / \u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EAE\u0EC9\u0EB2\u0E99", "Name / guest code / store code")}" value="${esc(search)}"><button class="icon" aria-label="Search">${icon("search")}</button></form>`;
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
  const clearList = admin && page === "guests" && r.eventTotal ? `<div class="line roster-tools"><b>${t("\u0EC1\u0E82\u0E81\u0E97\u0EB1\u0E87\u0EDD\u0EBB\u0E94", "All guests")} \xB7 ${r.eventTotal}</b>
      ${btn("delete-all", t("\u0EA5\u0EBB\u0E9A\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0E97\u0EB1\u0E87\u0EDD\u0EBB\u0E94", "Delete all guests"), "trash-2", "red")}</div>` : "";
  return guestActions() + `${guestSearch()}${filters(r.departments)}<section>${clearList}${guests.map((g, i) => `<div class="person"><span class="avatar">${esc(g.full_name[0])}</span>${btn("person:" + i, esc(g.full_name) + `<small>${esc(g.department)} \xB7 ${guestCodes(g)}</small>`, "", "grow")}<span class="badge ${g.checked ? "green" : "amber"}">${g.checked ? arrived() : waiting()}</span>${admin && page === "guests" && !g.checked ? btn("qr:" + i, "", "qr-code", "icon").replace("<button", '<button aria-label="QR"') : ""}</div>`).join("") || empty()}<div class="line">${offset ? btn("prev", "", "chevron-left", "icon") : ""}<small>${offset * 20 + (r.total ? 1 : 0)}\u2013${offset * 20 + guests.length} / ${r.total}</small>${offset * 20 + 20 < r.total ? btn("next", "", "chevron-right", "icon") : ""}</div></section>`;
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
  modal(`<h2>${t("\u0EA5\u0EBB\u0E9A\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0E97\u0EB1\u0E87\u0EDD\u0EBB\u0E94\u0E9A\u0ECD?", "Delete all guests?")}</h2>
    <b>${esc(name)}</b>
    <p>${t("\u0EC1\u0E82\u0E81\u0E97\u0EB1\u0E87\u0EDD\u0EBB\u0E94 " + count + " \u0E84\u0EBB\u0E99 \u0EC3\u0E99\u0E99\u0EB1\u0EC9\u0E99\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0EC1\u0EA5\u0EC9\u0EA7 " + arrived2 + " \u0E84\u0EBB\u0E99", count + " guests, including " + arrived2 + " already checked in.")}</p>
    <p class="red warning">${t("\u0EA5\u0EBB\u0E9A\u0E97\u0EB8\u0E81\u0EDC\u0EC9\u0EB2 \u0EC1\u0EA5\u0EB0 \u0E97\u0EB8\u0E81\u0E9E\u0EB0\u0EC1\u0E99\u0E81 \u0EC0\u0E96\u0EB4\u0E87\u0EA7\u0EC8\u0EB2\u0E88\u0EB0\u0E81\u0EB3\u0EA5\u0EB1\u0E87\u0E81\u0EB1\u0EC8\u0E99\u0E95\u0EAD\u0E87\u0EA2\u0EB9\u0EC8. \u0E9A\u0EB1\u0E94 QR \u0EC0\u0E81\u0EBB\u0EC8\u0EB2\u0E88\u0EB0\u0EC3\u0E8A\u0EC9\u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9 \u0EC1\u0EA5\u0EB0 \u0E8D\u0EAD\u0E94\u0E88\u0EB0\u0EC0\u0E9B\u0EB1\u0E99 0. \u0E81\u0EB9\u0EC9\u0E84\u0EB7\u0E99\u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9.", "This includes all pages and departments, even with filters on. Old passes will stop working and totals will reset to zero. This cannot be undone.")}</p>
    <small>${t("\u0E9A\u0EB1\u0E99\u0E97\u0EB6\u0E81\u0E81\u0EB2\u0E99\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0E88\u0EB0\u0E8D\u0EB1\u0E87\u0EA2\u0EB9\u0EC8.", "Historical check-in records will be retained.")}</small>
    <button class="red confirm-all" type="submit">${icon("trash-2")}${t("\u0EA2\u0EB7\u0E99\u0EA2\u0EB1\u0E99\u0EA5\u0EBB\u0E9A\u0E97\u0EB1\u0E87\u0EDD\u0EBB\u0E94", "Confirm deletion of all guests")}</button>`);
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
            "\u0EA5\u0EBB\u0E9A\u0EC1\u0E82\u0E81\u0EC1\u0EA5\u0EC9\u0EA7 " + result2.count + " \u0E84\u0EBB\u0E99",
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
  const title = photo ? t("\u0EAD\u0EC8\u0EB2\u0E99 QR \u0E88\u0EB2\u0E81\u0EAE\u0EB9\u0E9A", "Scan QR from an image") : t("\u0E99\u0EB3\u0EC0\u0E82\u0EBB\u0EC9\u0EB2\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0EC1\u0E82\u0E81", "Upload guest list");
  const choose = photo ? t("\u0EC0\u0EA5\u0EB7\u0EAD\u0E81\u0EAE\u0EB9\u0E9A", "Choose image") : t("\u0EC0\u0EA5\u0EB7\u0EAD\u0E81\u0EC4\u0E9F\u0EA5\u0ECC", "Choose file");
  const hint = photo ? "PNG \xB7 JPG \xB7 WebP" : "Excel (.xlsx) \xB7 CSV UTF-8";
  return `<label class="file-picker ${photo ? "photo-picker" : "sheet-picker"}">
    <input type="file" id="${id}" accept="${photo ? "image/*" : ".xlsx,.csv"}" aria-label="${title}" aria-describedby="${id}-hint">
    <span class="file-art" aria-hidden="true">${icon(photo ? "qr-code" : "sheet")}<span>${icon(photo ? "image" : "plus")}</span></span>
    <span class="file-copy">
      <b>${title}</b>
      <small id="${id}-hint">${hint}${photo ? "" : `<br>${t("\u0EAA\u0EB9\u0E87\u0EAA\u0EB8\u0E94 200 \u0E84\u0EBB\u0E99\u0E95\u0ECD\u0EC8\u0EC4\u0E9F\u0EA5\u0ECC", "Up to 200 guests")} \xB7 1 MB`}</small>
      <span class="file-state" aria-live="polite"></span>
    </span>
    <span class="file-action">${icon("upload")}<span>${choose}</span></span>
    <span class="drop-hint">${t("\u0EAB\u0EBC\u0EB7 \u0EA5\u0EB2\u0E81\u0EC4\u0E9F\u0EA5\u0ECC\u0EA1\u0EB2\u0EA7\u0EB2\u0E87\u0E97\u0EB5\u0EC8\u0E99\u0EB5\u0EC9", "or drag and drop here")}</span>
    <span class="drop-target" aria-hidden="true">${icon("download")}${t("\u0EA7\u0EB2\u0E87\u0EC4\u0E9F\u0EA5\u0ECC\u0E97\u0EB5\u0EC8\u0E99\u0EB5\u0EC9", "Drop file here")}</span>
  </label>`;
}
async function processFile(input2, file) {
  if (!file || input2.disabled) return;
  const picker = input2.closest(".file-picker");
  const state = picker.querySelector(".file-state");
  const photo = input2.id === "photo";
  input2.disabled = true;
  picker.dataset.state = "loading";
  state.textContent = photo ? t("\u0E81\u0EB3\u0EA5\u0EB1\u0E87\u0EAD\u0EC8\u0EB2\u0E99 QR\u2026", "Reading QR\u2026") : t("\u0E81\u0EB3\u0EA5\u0EB1\u0E87\u0E81\u0EA7\u0E94\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u2026", "Checking guests\u2026");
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
    state.textContent = file.name + " \xB7 " + Math.max(1, Math.ceil(file.size / 1024)) + " KB";
    picker.querySelector(".file-action span").textContent = t(
      "\u0E9B\u0EC8\u0EBD\u0E99\u0EC4\u0E9F\u0EA5\u0ECC",
      "Change file"
    );
  } catch (err) {
    if (!input2.isConnected) return;
    picker.dataset.state = "error";
    state.textContent = file.name;
    const message = photo ? t(
      "\u0EAD\u0EC8\u0EB2\u0E99\u0EAE\u0EB9\u0E9A\u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9 \u0E81\u0EB0\u0EA5\u0EB8\u0E99\u0EB2\u0EC0\u0EA5\u0EB7\u0EAD\u0E81\u0EAE\u0EB9\u0E9A QR \u0EC3\u0EDD\u0EC8",
      "Cannot open this image. Choose another QR image."
    ) : msg(err.message);
    if (photo) state.textContent = message;
    else
      $("#preview").innerHTML = `<section class="red">${esc(message)}</section>`;
    picker.querySelector(".file-action span").textContent = t(
      "\u0EA5\u0EAD\u0E87\u0EC3\u0EDD\u0EC8",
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
        return notify(t("\u0EC0\u0EA5\u0EB7\u0EAD\u0E81\u0E84\u0EB1\u0EC9\u0E87\u0EA5\u0EB0 1 \u0EC4\u0E9F\u0EA5\u0ECC", "Choose one file at a time."));
      return processFile(input2, files[0]);
    }
    ev.dataTransfer.dropEffect = input2.disabled ? "none" : "copy";
    picker.classList.toggle("dragging", !input2.disabled);
  });
}
var setupCode;
var setupButton = () => config.portable && admin ? btn(
  "prepare-scanner",
  t("\u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0EAA\u0EB0\u0EC1\u0E81\u0E99", "Set up another scanner"),
  "smartphone",
  ""
) : "";
async function showSetup() {
  stopCamera();
  const current = generation;
  const { code, count } = await api("demo.pack", eid());
  if (current !== generation) return;
  let image = "";
  if (code.length <= 1100) {
    const qr = qrcode(0, "M");
    qr.addData(code);
    qr.make();
    image = `<img class="setup-qr" src="${qr.createDataURL(6, 24)}" alt="${t("QR \u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2", "Scanner setup QR")}">`;
  }
  setupCode = code;
  modal(`<h2>${t("\u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0EAA\u0EB0\u0EC1\u0E81\u0E99", "Set up another scanner")}</h2><b>${esc(event.name)} \xB7 ${count} ${t("\u0E9A\u0EB1\u0E94", "passes")}</b>
  <p>${image ? t("\u0EC3\u0E8A\u0EC9\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0E97\u0EB5 2 \u0EC0\u0E82\u0EBB\u0EC9\u0EB2 \u0EAA\u0EB0\u0EC1\u0E81\u0E99 \u2192 \u0EC0\u0E9B\u0EB5\u0E94\u0E81\u0EC9\u0EAD\u0E87 \u0EC1\u0EA5\u0EC9\u0EA7\u0EAA\u0EB0\u0EC1\u0E81\u0E99 QR \u0E99\u0EB5\u0EC9\u0E81\u0EC8\u0EAD\u0E99\u0EAA\u0EB0\u0EC1\u0E81\u0E99\u0E9A\u0EB1\u0E94\u0EC1\u0E82\u0E81.", "On device 2, open Scan \u2192 Start camera. Scan this setup QR before guest passes.") : t("\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0E8D\u0EB2\u0EA7\u0EC0\u0E81\u0EB5\u0E99 QR. \u0EAA\u0EBB\u0EC8\u0E87\u0EC4\u0E9F\u0EA5\u0ECC\u0EC3\u0EAB\u0EC9\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0E97\u0EB5 2 \u0EC1\u0EA5\u0EC9\u0EA7\u0EC0\u0EA5\u0EB7\u0EAD\u0E81 \u0EAA\u0EB0\u0EC1\u0E81\u0E99 \u2192 \u0EAE\u0EB1\u0E9A\u0EC4\u0E9F\u0EA5\u0ECC\u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2.", "Too many details for one QR. Transfer the file to device 2 and use Scan \u2192 Load setup file.")}</p>
  ${image}
  <small>${t("\u0EA1\u0EB5\u0E8A\u0EB7\u0EC8\u0EC1\u0E82\u0E81 \u0EC3\u0EAB\u0EC9\u0EAA\u0EB0\u0EC0\u0E9E\u0EB2\u0EB0\u0E9E\u0EB0\u0E99\u0EB1\u0E81\u0E87\u0EB2\u0E99. \u0EAA\u0EBB\u0EC8\u0E87\u0E84\u0EB7\u0E99\u0EAB\u0EBC\u0EB1\u0E87\u0EC0\u0E9E\u0EB5\u0EC8\u0EA1, \u0EAD\u0EAD\u0E81\u0EC3\u0EDD\u0EC8 \u0EAB\u0EBC\u0EB7 \u0EA5\u0EBB\u0E9A\u0E9A\u0EB1\u0E94. \u0E8D\u0EAD\u0E94\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0EA2\u0EB9\u0EC8\u0EC3\u0E99\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0EAA\u0EB0\u0EC1\u0E81\u0E99\u0EC0\u0E97\u0EBB\u0EC8\u0EB2\u0E99\u0EB1\u0EC9\u0E99.", "Staff only. Contains guest names. Send a fresh list after adding, changing or removing passes. Arrivals stay on the scanner.")}</small>
  ${btn("save-setup", t("\u0E9A\u0EB1\u0E99\u0E97\u0EB6\u0E81\u0EC4\u0E9F\u0EA5\u0ECC\u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2", "Save setup file"), "download")}`);
}
async function previewSetup(code) {
  stopCamera();
  const current = generation;
  const info = await api("demo.preview", { code });
  if (current !== generation) return;
  setupCode = code;
  modal(`<h2>${t("\u0EAE\u0EB1\u0E9A\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0E9A\u0EB1\u0E94?", "Load scanner list?")}</h2>
  <b>${esc(info.name)} \xB7 ${esc(info.day)}</b>
  <strong>${info.count} ${t("\u0E9A\u0EB1\u0E94", "passes")} \xB7 #${info.revision}</strong>
  <p>${t("\u0EAE\u0EB1\u0E9A\u0EAA\u0EB0\u0EC0\u0E9E\u0EB2\u0EB0\u0E8A\u0EB8\u0E94\u0E88\u0EB2\u0E81\u0E9C\u0EB9\u0EC9\u0E88\u0EB1\u0E94\u0E87\u0EB2\u0E99. \u0E88\u0EB0\u0EC0\u0E82\u0EBB\u0EC9\u0EB2\u0EC2\u0EDD\u0E94\u0E9E\u0EB0\u0E99\u0EB1\u0E81\u0E87\u0EB2\u0E99 \u0EC1\u0EA5\u0EB0 \u0EC3\u0E8A\u0EC9\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0E99\u0EB5\u0EC9\u0EC1\u0E97\u0E99\u0E8A\u0EB8\u0E94\u0E81\u0EC8\u0EAD\u0E99. \u0EC3\u0E8A\u0EC9\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0E94\u0EBD\u0EA7\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99 \u0EC0\u0E9E\u0EB2\u0EB0\u0E8D\u0EAD\u0E94\u0E9A\u0ECD\u0EC8\u0E8A\u0EB4\u0E87\u0E81\u0EB1\u0E99.", "Only accept lists from the organizer. Staff mode will use this list in place of the previous one. Use one scanner. Attendance does not sync.")}</p>
  ${btn("receive-setup", t("\u0EAE\u0EB1\u0E9A\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8", "Load passes"), "check")}`);
}
async function scanToken(raw) {
  const token = raw.trim();
  if (config.portable && token.startsWith("EHSET1:")) {
    try {
      await previewSetup(token);
    } catch (e) {
      notify(msg(e.message));
    }
    return;
  }
  return check({ token });
}
function scannerTools() {
  if (!config.portable) return "";
  return `<section class="scanner-tools"><strong>${user.scanner ? t("\u0E81\u0EB3\u0EA5\u0EB1\u0E87\u0EC3\u0E8A\u0EC9\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0E97\u0EB5\u0EC8\u0EAE\u0EB1\u0E9A\u0EA1\u0EB2", "Using transferred passes") : t("\u0EAA\u0EB0\u0EC1\u0E81\u0E99\u0E82\u0EC9\u0EB2\u0EA1\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87", "Scanning on another device")}</strong>
 <small>${user.scanner ? t("\u0E8D\u0EAD\u0E94\u0EA2\u0EB9\u0EC8\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0E99\u0EB5\u0EC9. \u0EAA\u0EB0\u0EC1\u0E81\u0E99 QR \u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2\u0E84\u0EB7\u0E99\u0EC0\u0EA1\u0EB7\u0EC8\u0EAD\u0E9A\u0EB1\u0E94\u0E9B\u0EC8\u0EBD\u0E99.", "Arrivals stay here. Scan a new setup QR when passes change.") : t("\u0EC0\u0E9B\u0EB5\u0E94\u0E81\u0EC9\u0EAD\u0E87\u0EAA\u0EB0\u0EC1\u0E81\u0E99 QR \u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2\u0E88\u0EB2\u0E81\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0EAD\u0EAD\u0E81\u0E9A\u0EB1\u0E94\u0E81\u0EC8\u0EAD\u0E99.", "First scan the setup QR from the issuing device.")}</small>
 ${setupButton()}${btn("load-setup", t("\u0EAE\u0EB1\u0E9A\u0EC4\u0E9F\u0EA5\u0ECC\u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2", "Load setup file"), "upload", "")}<input type="file" hidden id="setup-file" accept=".ehlist,.txt,text/plain"></section>`;
}
function scanner2() {
  return sync() + `<section class="camera"><div class="line">${t("\u0E81\u0EC9\u0EAD\u0E87", "Camera preview")}<div id="torch" hidden>${btn("torch", "Torch", "zap", "lime")}</div></div><div class="frame"><video muted playsinline></video>${icon("scan")}</div><span id="permission"></span>${btn("camera", t("\u0EC0\u0E9B\u0EB5\u0E94\u0E81\u0EC9\u0EAD\u0E87", "Start camera"), "camera", "lime")}</section>${scannerTools()}
    <section><form>${input("lookupCode", t("\u0EAA\u0EB0\u0EC1\u0E81\u0E99\u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9? \u0EC3\u0EAA\u0EC8\u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EAE\u0EC9\u0EB2\u0E99 \u0EAB\u0EBC\u0EB7 \u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EC1\u0E82\u0E81", "Can't scan? Enter store or guest code"))}<button class="primary">${icon("search")}${t("\u0E84\u0EBB\u0EC9\u0E99\u0EAB\u0EB2\u0E94\u0EC9\u0EA7\u0E8D\u0EA5\u0EB0\u0EAB\u0EB1\u0E94", "Find by code")}</button></form></section>
    <div class="grid">${stats()}</div><section>${filePicker("photo")}<form>${input("token", t("\u0EA5\u0EB0\u0EAB\u0EB1\u0E94 QR", "QR token / USB reader"))}${submit(t("\u0E81\u0EA7\u0E94\u0EAA\u0EAD\u0E9A", "Verify"))}</form></section>${find()}`;
}
function outcome() {
  const dup = result.result === "ALREADY_CHECKED_IN", bad = result.error;
  const label = bad ? msg(bad) : dup ? t("\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0EC1\u0EA5\u0EC9\u0EA7", "Already checked in") : t("\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0EAA\u0EB3\u0EC0\u0EA5\u0EB1\u0E94", "Check-in successful");
  return `<section class="result center"><i class="${bad ? "red" : dup ? "amber" : "green"}" data-lucide="${bad ? "x" : dup ? "triangle-alert" : "check"}"></i><h2>${esc(label)}</h2>${bad ? `<p>${bad === "PASS_MISSING" ? t("\u0E81\u0EA7\u0E94\u0E8A\u0EB7\u0EC8\u0E87\u0EB2\u0E99 \u0EC1\u0EA5\u0EB0 \u0EC3\u0E8A\u0EC9\u0E9A\u0EB1\u0E94\u0EA5\u0EC8\u0EB2\u0EAA\u0EB8\u0E94. \u0E96\u0EC9\u0EB2\u0EAD\u0EAD\u0E81\u0E9A\u0EB1\u0E94\u0EA2\u0EB9\u0EC8\u0EAD\u0EB5\u0E81\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87 \u0EC3\u0EAB\u0EC9\u0EAA\u0EB0\u0EC1\u0E81\u0E99 QR \u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2\u0EA5\u0EC8\u0EB2\u0EAA\u0EB8\u0E94\u0E88\u0EB2\u0E81\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0E99\u0EB1\u0EC9\u0E99\u0E81\u0EC8\u0EAD\u0E99.", "Check the event and use the latest pass. For another device, scan its latest setup QR first.") : t("\u0E81\u0EA7\u0E94\u0E87\u0EB2\u0E99 \u0EAB\u0EBC\u0EB7 \u0E84\u0EBB\u0EC9\u0E99\u0EAB\u0EB2\u0EC1\u0E82\u0E81", "Check the selected event or search the guest list.")}</p>` : `<h3>${esc(result.name)}</h3><p>${esc(result.gate)} \xB7 ${dup ? t("\u0EC0\u0EA7\u0EA5\u0EB2\u0EC0\u0E94\u0EB5\u0EA1", "Original time") : t("\u0EC0\u0EA7\u0EA5\u0EB2\u0E97\u0EBB\u0E94\u0EA5\u0EAD\u0E87", "Demo time")}</p><strong>${time(result.time)}</strong>`}</section>${bad === "PASS_MISSING" ? btn("scan", t("\u0EAA\u0EB0\u0EC1\u0E81\u0E99 QR \u0E95\u0EB1\u0EC9\u0E87\u0E84\u0EC8\u0EB2", "Scan setup QR"), "scan-line") : next()}${find()}`;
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
  main.innerHTML = '<div class="skeleton"></div>';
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
  return `<section class="result center"><i class="amber" data-lucide="cloud-off"></i><h2>${t("\u0EA5\u0ECD\u0E96\u0EC9\u0EB2\u0E81\u0EB2\u0E99\u0EA2\u0EB7\u0E99\u0EA2\u0EB1\u0E99", "Awaiting confirmation")}</h2><p>${t("\u0E8D\u0EB1\u0E87\u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9\u0EA2\u0EB7\u0E99\u0EA2\u0EB1\u0E99. \u0EA2\u0EC8\u0EB2\u0E9B\u0EB4\u0E94\u0EDC\u0EC9\u0EB2\u0E99\u0EB5\u0EC9", "One pending scan. Keep this page open. Do not count this guest yet.")}</p>${btn("retry", t("\u0EA5\u0EAD\u0E87\u0EC3\u0EDD\u0EC8", "Retry sync"), "refresh-cw")}</section>`;
}
async function qrPass() {
  const ticket = pass;
  const alt = await renderPass(
    ticket,
    event,
    date(event.event_date),
    config.demo,
    t
  );
  return `<div class="center pass"><img alt="${esc(alt)}" src="${ticket.png}"><small>${t("\u0E9A\u0EB1\u0E99\u0E97\u0EB6\u0E81\u0E9A\u0EB1\u0E94\u0E95\u0EAD\u0E99\u0E99\u0EB5\u0EC9. \u0E81\u0EB2\u0E99\u0EAD\u0EAD\u0E81\u0EC3\u0EDD\u0EC8\u0E88\u0EB0\u0E8D\u0EBB\u0E81\u0EC0\u0EA5\u0EB5\u0E81\u0E9A\u0EB1\u0E94\u0EC0\u0E81\u0EBB\u0EC8\u0EB2", "Save now. Reissuing invalidates the previous pass.")}</small></div>${btn("share", t("\u0EC1\u0E9A\u0EC8\u0E87\u0E9B\u0EB1\u0E99 QR", "Share QR image"), "share-2")}<div class="row">${btn("download", t("\u0E9A\u0EB1\u0E99\u0E97\u0EB6\u0E81", "Save PNG"), "download", "")}${btn("print", t("\u0E9E\u0EB4\u0EA1", "Print"), "printer", "")}</div>${setupButton()}`;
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
    <h3>${t("\u0EC1\u0E9A\u0E9A\u0E9F\u0EAD\u0EA1\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0EC1\u0E82\u0E81", "Guest list templates")}</h3>
    <div class="row">${btn("excel-template", "Excel (.xlsx)", "download")}${btn("template", "CSV", "download", "")}</div>
    <p>${t("\u0E95\u0EB7\u0EC8\u0EA1\u0E8A\u0EB7\u0EC8\u0EC0\u0E95\u0EB1\u0EA1, \u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EC1\u0E82\u0E81, \u0E9E\u0EB0\u0EC1\u0E99\u0E81, \u0EC0\u0E9A\u0EB5\u0EC2\u0E97 \u0EC1\u0EA5\u0EB0 \u0EA5\u0EB0\u0EAB\u0EB1\u0E94\u0EAE\u0EC9\u0EB2\u0E99 (\u0E96\u0EC9\u0EB2\u0EA1\u0EB5) \u0EC3\u0E99\u0EC1\u0E9C\u0EC8\u0E99\u0E87\u0EB2\u0E99\u0E97\u0EB3\u0EAD\u0EB4\u0E94. \u0EC3\u0E8A\u0EC9\u0EAE\u0EB9\u0E9A\u0EC1\u0E9A\u0E9A\u0E82\u0ECD\u0EC9\u0E84\u0EA7\u0EB2\u0EA1\u0EC0\u0E9E\u0EB7\u0EC8\u0EAD\u0EAE\u0EB1\u0E81\u0EAA\u0EB2\u0EC0\u0EA5\u0E81 0 \u0E99\u0EB3\u0EDC\u0EC9\u0EB2.", "Fill in the first sheet with name, guest code, department and optional phone and store code. Use text for leading zeros.")}</p>
    <small>${columns.join(" \xB7 ")}</small>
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
      <small>${[g.guest_code, g.store_code, g.department, g.phone].filter(Boolean).map(esc).join(" \xB7 ")}</small>
      ${errors.has(i) ? `<small class="red">${esc(msg(errors.get(i)))}</small>` : ""}</div>
      ${icon(errors.has(i) ? "alert-circle" : "check")}
    </div>`
  ).join("");
  pane.innerHTML = `<section><h2>${t("\u0E81\u0EA7\u0E94\u0E81\u0EB2\u0E99\u0E99\u0EB3\u0EC0\u0E82\u0EBB\u0EC9\u0EB2", "Import preview")}</h2>
      <div class="grid"><div class="tile green">${t("\u0E96\u0EB7\u0E81\u0E95\u0EC9\u0EAD\u0E87", "Valid")}<strong>${v.count}</strong></div><div class="tile amber">${t("\u0E9C\u0EB4\u0E94\u0E9E\u0EB2\u0E94", "Errors")}<strong>${v.errors.length}</strong></div></div>
      <div class="import-list" tabindex="0">${lines}</div>
      ${v.count ? btn("commit", t("\u0EA2\u0EB7\u0E99\u0EA2\u0EB1\u0E99\u0E99\u0EB3\u0EC0\u0E82\u0EBB\u0EC9\u0EB2 " + v.count + " \u0E84\u0EBB\u0E99", "Import " + v.count + " valid guests"), "check") : ""}
      </section>`;
  draw();
}
function settings() {
  return sync() + `<section><h3>${esc(user.name)} \xB7 ${admin ? "Admin" : "Staff"}</h3>${langBtn()}<small>Asia/Vientiane \xB7 ${t("\u0EC2\u0EAB\u0EBC\u0E94\u0E97\u0EB8\u0E81 15 \u0EA7\u0EB4\u0E99\u0EB2\u0E97\u0EB5", "Refresh every 15 seconds")}</small>${btn("refresh", t("\u0EC2\u0EAB\u0EBC\u0E94\u0EC3\u0EDD\u0EC8", "Refresh"), "refresh-cw", "")}${admin ? btn("events", titles().events, "calendar", "") + btn("team", titles().team, "users", "") : ""}</section><section><h3>PWA \xB7 ${t("\u0EAD\u0EAD\u0E9A\u0EA5\u0EB2\u0E8D", "Offline")}</h3><p>${t("\u0E9A\u0ECD\u0EC8\u0EAE\u0EB1\u0E9A\u0E81\u0EB2\u0E99\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0EAD\u0EAD\u0E9A\u0EA5\u0EB2\u0E8D. \u0EC3\u0E8A\u0EC9\u0EC0\u0EA1\u0E99\u0EB9\u0EC0\u0E9E\u0EB5\u0EC8\u0EA1\u0EC3\u0EAA\u0EC8\u0EDC\u0EC9\u0EB2\u0EAB\u0EBC\u0EB1\u0E81", "No offline acceptance. Use the browser menu \u2192 Add to Home Screen.")}</p>${install ? btn("install", t("\u0E95\u0EB4\u0E94\u0E95\u0EB1\u0EC9\u0E87", "Install"), "download", "lime") : ""}</section>${config.portable && admin ? btn("clear-local", t("\u0EA5\u0EC9\u0EB2\u0E87\u0E82\u0ECD\u0EC9\u0EA1\u0EB9\u0E99 Demo \u0EC3\u0E99\u0EC0\u0E84\u0EB7\u0EC8\u0EAD\u0E87\u0E99\u0EB5\u0EC9", "Reset demo on this device"), "trash-2", "red") : ""}${user.scanner ? btn("detach", t("\u0E81\u0EB1\u0E9A\u0EC4\u0E9B\u0EC3\u0E8A\u0EC9\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0EC0\u0E94\u0EB5\u0EA1", "Use original demo list"), "undo-2", "") : ""}${btn("logout", t("\u0EAD\u0EAD\u0E81\u0E88\u0EB2\u0E81\u0EA5\u0EB0\u0E9A\u0EBB\u0E9A", "Sign out"), "log-out", "clear")}`;
}
async function users() {
  team = await api("users.list");
  return btn("invite", t("\u0EC0\u0E9E\u0EB5\u0EC8\u0EA1\u0E9E\u0EB0\u0E99\u0EB1\u0E81\u0E87\u0EB2\u0E99", "Add staff"), "plus") + `<section>${team.users.map((x, i) => {
    const grant = team.access.find(
      (g) => g.user_id === x.user_id && g.event_id === event?.event_id && g.status === "active"
    );
    return `<div class="line"><div><b>${esc(x.display_name)}</b><p>${x.role} \xB7 ${x.status} \xB7 ${esc(grant?.gate_id)}</p></div>${x.role === "staff" ? btn("staff:" + i, t("\u0E88\u0EB1\u0E94\u0E81\u0EB2\u0E99", "Manage"), "settings", "clear") : ""}</div>`;
  }).join("")}</section><section><h3>${t("\u0E9B\u0EB0\u0EAB\u0EA7\u0EB1\u0E94", "Recent audit")}</h3>${team.audit.reverse().map(
    (a) => `<small>${esc(a.action)} \xB7 ${time(a.timestamp)} \xB7 ${esc(a.actor_id)}</small>`
  ).join("") || empty()}</section>`;
}
function modal(html) {
  dialog.innerHTML = "<form>" + html + btn("cancel", t("\u0E8D\u0EBB\u0E81\u0EC0\u0EA5\u0EB5\u0E81", "Cancel"), "", "clear") + "</form>";
  dialog.showModal();
  draw();
}
function staffForm(x) {
  selected = x;
  modal(
    x ? `<h2>${esc(x.display_name)}</h2>${btn("toggle", x.status === "active" ? t("\u0E9B\u0EB4\u0E94\u0E9A\u0EB1\u0E99\u0E8A\u0EB5", "Disable") : t("\u0EC0\u0E9B\u0EB5\u0E94\u0E9A\u0EB1\u0E99\u0E8A\u0EB5", "Enable"), "user")}${event ? `<p>${esc(event.name)}</p>${input("gateId", t("\u0E9B\u0EB0\u0E95\u0EB9", "Gate"), "Gate 01")}${submit(t("\u0EC3\u0EAB\u0EC9\u0EAA\u0EB4\u0E94", "Assign access"))}${btn("revoke", t("\u0E96\u0EAD\u0E99\u0EAA\u0EB4\u0E94", "Revoke access"), "", "red")}` : ""}` : input("display_name", t("\u0E8A\u0EB7\u0EC8", "Name")) + input("email", "Email", "", "email") + input("auth_subject", "Google subject ID") + submit(save())
  );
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
  setupCode = null;
  const g = ++generation;
  clearTimeout(timer);
  stopCamera();
  dialog.close();
  dialog.innerHTML = "";
  if (to !== "pass") pass = null;
  if (to !== "import") rows = null;
  if (to !== "team") team = null;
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
  main.innerHTML = '<div class="skeleton"></div>';
  if (!keep) scrollTo(0, 0);
  try {
    if (page === "login") {
      login();
      draw();
      return;
    }
    if (["events", "home", "settings"].includes(page) || !events.length) {
      const fresh = await api("events.list");
      if (g !== generation) return;
      events = fresh;
      event = events.find((x) => x.event_id === event?.event_id) || events[0];
    }
    let html;
    if (!event && !["events", "event", "settings", "team"].includes(page))
      html = empty() + (admin ? btn("events", titles().events, "calendar") : btn("refresh", t("\u0EC2\u0EAB\u0EBC\u0E94\u0EC3\u0EDD\u0EC8", "Refresh"), "refresh-cw"));
    else {
      if (["home", "scan", "reports"].includes(page)) {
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
        scan: scanner2,
        result: outcome,
        offline,
        reports,
        settings,
        team: users
      }[page](g);
    }
    if (g !== generation) return;
    main.innerHTML = (page === "offline" ? `<h1>${titles().offline}</h1>` : header()) + html;
    draw();
    poll();
  } catch (err) {
    if (g === generation) {
      main.innerHTML = `<section>${esc(msg(err.message))}${btn("refresh", t("\u0EA5\u0EAD\u0E87\u0EC3\u0EDD\u0EC8", "Retry"), "refresh-cw")}</section>`;
      draw();
    }
  }
}
async function act(action) {
  const [k, i] = action.split(":");
  if (k === "demo-admin" || k === "demo-staff") return signIn({ account: k });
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
      localStorage.lang = lang = lang === "lo" ? "en" : "lo";
      return go(page);
    case "prepare-scanner":
      return showSetup();
    case "save-setup": {
      const url = URL.createObjectURL(
        new Blob([setupCode], { type: "text/plain" })
      );
      download(url, "Event-Hub-Scanner.txt");
      setTimeout(() => URL.revokeObjectURL(url), 5e3);
      return;
    }
    case "load-setup":
      stopCamera();
      return $("#setup-file").click();
    case "receive-setup": {
      const info = await api("demo.receive", { code: setupCode });
      user = { ...await api("auth.me"), scanner: info.id };
      admin = false;
      events = [];
      event = null;
      await go("scan");
      notify(
        t("\u0EAE\u0EB1\u0E9A\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8\u0EC1\u0EA5\u0EC9\u0EA7. \u0EAA\u0EB0\u0EC1\u0E81\u0E99\u0E9A\u0EB1\u0E94\u0EC1\u0E82\u0E81\u0EC4\u0E94\u0EC9\u0EC0\u0EA5\u0EB5\u0E8D", "Passes loaded. Scan a guest now."),
        true
      );
      return;
    }
    case "detach":
      await api("demo.detach");
      return reset();
    case "clear-local":
      if (!confirm(
        t(
          "\u0EA5\u0EC9\u0EB2\u0E87\u0EA5\u0EB2\u0E8D\u0E8A\u0EB7\u0EC8, \u0E9A\u0EB1\u0E94 \u0EC1\u0EA5\u0EB0 \u0E8D\u0EAD\u0E94\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99 Demo \u0E97\u0EB1\u0E87\u0EDD\u0EBB\u0E94\u0EC3\u0E99\u0E9A\u0EA3\u0EB2\u0EA7\u0EC0\u0E8A\u0EB5\u0E99\u0EB5\u0EC9?",
          "Erase all demo lists, passes and check-ins in this browser?"
        )
      ))
        return;
      await api("demo.clear");
      return reset();
    case "logout":
      await api("auth.logout");
      return reset();
    case "refresh":
      return config ? go(page, true) : boot();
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
      return modal(`<h2>${t("\u0EA5\u0EBB\u0E9A\u0EC1\u0E82\u0E81\u0E84\u0EBB\u0E99\u0E99\u0EB5\u0EC9\u0E9A\u0ECD?", "Delete this guest?")}</h2>
        <b>${esc(selected.full_name)} \xB7 ${esc(selected.guest_code)}</b>
        <p>${esc(event.name)}</p>
        <p>${t("\u0E8A\u0EB7\u0EC8\u0E88\u0EB0\u0E96\u0EB7\u0E81\u0EA5\u0EBB\u0E9A\u0EAD\u0EAD\u0E81\u0E88\u0EB2\u0E81\u0E87\u0EB2\u0E99\u0E99\u0EB5\u0EC9 \u0EC1\u0EA5\u0EB0 \u0E9A\u0EB1\u0E94 QR \u0EC0\u0E81\u0EBB\u0EC8\u0EB2\u0E88\u0EB0\u0EC3\u0E8A\u0EC9\u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9\u0EAD\u0EB5\u0E81.", "This removes the guest from this event and invalidates their QR pass.")}</p>
        ${btn("confirm-delete", t("\u0EA2\u0EB7\u0E99\u0EA2\u0EB1\u0E99\u0EA5\u0EBB\u0E9A", "Confirm deletion"), "trash-2", "red")}`);
    case "confirm-delete":
      await api("guests.delete", { ...eid(), guestId: selected.guest_id });
      selected = null;
      notify(t("\u0EA5\u0EBB\u0E9A\u0EC1\u0E82\u0E81\u0EC1\u0EA5\u0EC9\u0EA7", "Guest deleted."), true);
      return go("guests");
    case "person":
      selected = guests[i];
      if (admin && page === "guests") return go("guest");
      return modal(
        `<h2>${esc(selected.full_name)}</h2><p>${guestCodes(selected)} \xB7 ${esc(selected.department)}</p>${input("reason", t("\u0EC0\u0EAB\u0E94\u0E9C\u0EBB\u0E99\u0EC0\u0E8A\u0EB1\u0E81\u0EAD\u0EB4\u0E99\u0E94\u0EC9\u0EA7\u0E8D\u0EA1\u0EB7", "Manual check-in reason"), exactCode ? t("\u0EAA\u0EB0\u0EC1\u0E81\u0E99 QR \u0E9A\u0ECD\u0EC8\u0EC4\u0E94\u0EC9", "QR unreadable") : "")}${submit(t("\u0EA2\u0EB7\u0E99\u0EA2\u0EB1\u0E99", "Confirm check-in"))}`
      );
    case "cancel":
      return dialog.close();
    case "qr": {
      const x = guests[i];
      if (x.issued && !confirm(
        t(
          "\u0E8D\u0EBB\u0E81\u0EC0\u0EA5\u0EB5\u0E81 QR \u0EC0\u0E81\u0EBB\u0EC8\u0EB2 \u0EC1\u0EA5\u0EB0 \u0EAD\u0EAD\u0E81\u0EC3\u0EDD\u0EC8?",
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
          t("\u0E99\u0EB3\u0EC0\u0E82\u0EBB\u0EC9\u0EB2\u0EC1\u0E82\u0E81\u0EC1\u0EA5\u0EC9\u0EA7 " + count + " \u0E84\u0EBB\u0E99", "Imported " + count + " guests."),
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
    case "invite":
    case "staff":
      return staffForm(team.users[i]);
    case "toggle": {
      const { display_name, email, auth_subject, status: status2 } = selected;
      await api("users.update", {
        user: {
          display_name,
          email,
          auth_subject,
          status: status2 === "active" ? "disabled" : "active"
        }
      });
      return go("team");
    }
    case "revoke":
      await api("access.revoke", { ...eid(), userId: selected.user_id });
      return go("team");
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
            "\u0E81\u0EC9\u0EAD\u0E87\u0E9A\u0ECD\u0EC8\u0E9E\u0EC9\u0EAD\u0EA1. \u0EC0\u0EA5\u0EB7\u0EAD\u0E81\u0EAE\u0EB9\u0E9A \u0EAB\u0EBC\u0EB7 \u0E84\u0EBB\u0EC9\u0E99\u0EAB\u0EB2",
            "Camera unavailable. Allow access, upload an image or find a guest."
          );
      }
      return;
    case "install":
      await install.prompt();
      install = null;
      return go("settings");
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
    case "team":
      if (selected)
        await api("access.assign", {
          ...eid(),
          userId: selected.user_id,
          ...data
        });
      else await api("users.update", { user: { ...data, status: "active" } });
      return go("team");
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
  if (x.id === "setup-file" && x.files?.length) {
    const file = x.files[0];
    x.value = "";
    if (file.size > 55e5) throw Error("FILE_LIMIT");
    const code = await file.text();
    if (x.isConnected) await previewSetup(code.trim());
    return;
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
  else if (!config) boot();
};
window.onoffline = () => notify(msg("OFFLINE_PENDING"));
window.onbeforeinstallprompt = (e) => {
  e.preventDefault();
  install = e;
};
async function boot() {
  try {
    config = await api("config");
    await signIn();
  } catch (err) {
    if (config) return go("login");
    main.innerHTML = `<section>${msg("OFFLINE_PENDING")}${btn("refresh", t("\u0EA5\u0EAD\u0E87\u0EC3\u0EDD\u0EC8", "Retry"))}</section>`;
  }
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").then((r) => {
    function update() {
      if (r.waiting && !pending && confirm(t("\u0EAD\u0EB1\u0E9A\u0EC0\u0E94\u0E94 Event Hub?", "Update Event Hub?"))) {
        navigator.serviceWorker.oncontrollerchange = () => location.reload();
        r.waiting.postMessage("activate");
      }
    }
    update();
    r.onupdatefound = () => {
      const w = r.installing;
      w.onstatechange = () => {
        if (w.state === "installed" && navigator.serviceWorker.controller)
          update();
      };
    };
  });
boot();
/*! Bundled license information:

@noble/hashes/utils.js:
  (*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) *)
*/
