// IndexedDB stores only encrypted data and opaque scope, time and index fields.
// Pending items use a per-user key independent of the expiring view cache.
const encode = new TextEncoder(),
  decode = new TextDecoder();
const pointer = "event-hub-trusted-v8";
const local = "event-hub-tab-v8";
let db;
function open() {
  if (!db)
    db = new Promise((resolve, reject) => {
      const req = indexedDB.open("event-hub-express-v8", 1);
      req.onupgradeneeded = () => {
        const store = (name) =>
          req.result.createObjectStore(name, { keyPath: "id" });
        store("keys");
        store("sessions").createIndex("expiry", "expires");
        store("manifest").createIndex("session", "session");
        const pages = store("pages");
        pages.createIndex("session", "session");
        pages.createIndex("qr", "tags", { multiEntry: true });
        pages.createIndex("event", "scope");
        const scans = store("scans");
        scans.createIndex("owner", "owner");
        scans.createIndex("queue", ["owner", "state", "at"]);
        scans.createIndex("active", "active", { unique: true });
        scans.createIndex("history", ["scope", "at"]);
      };
      req.onsuccess = () => {
        req.result.onversionchange = () => {
          req.result.close();
          db = null;
        };
        resolve(req.result);
      };
      req.onerror = () => reject(req.error);
    });
  return db;
}
async function tx(names, write, fn) {
  const conn = await open();
  return new Promise((resolve, reject) => {
    const tr = conn.transaction(names, write ? "readwrite" : "readonly");
    const s = (name) => tr.objectStore(name);
    tr.onabort = () => reject(tr.error || Error("STORAGE"));
    let q;
    try {
      q = fn(s);
    } catch (e) {
      tr.abort();
      reject(e);
    }
    tr.oncomplete = () => resolve(q?.result);
  });
}
const get = (name, id) => tx(name, false, (s) => s(name).get(id));
const put = (name, row) => tx(name, true, (s) => s(name).put(row));
const random = () => crypto.randomUUID();
const aes = () =>
  crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
const algo = (id, iv) => ({
  name: "AES-GCM",
  iv,
  additionalData: encode.encode(id),
});
async function seal(key, id, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return {
    id,
    iv,
    body: await crypto.subtle.encrypt(
      algo(id, iv),
      key,
      encode.encode(JSON.stringify(data)),
    ),
  };
}
async function unseal(key, row) {
  if (!row) return;
  return JSON.parse(
    decode.decode(
      await crypto.subtle.decrypt(algo(row.id, row.iv), key, row.body),
    ),
  );
}
export async function digest(text) {
  const bytes = await crypto.subtle.digest("SHA-256", encode.encode(text));
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
async function purge(id) {
  if (localStorage.getItem(pointer) === id) localStorage.removeItem(pointer);
  if (sessionStorage.getItem(local) === id) sessionStorage.removeItem(local);
  await tx(["sessions", "manifest", "pages"], true, (s) => {
    s("sessions").delete(id);
    for (const name of ["pages", "manifest"]) {
      const cursor = s(name).index("session").openCursor(id);
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (row) {
          row.delete();
          row.continue();
        }
      };
    }
  });
}
async function forgetResults(owner) {
  await tx("scans", true, (s) => {
    const c = s("scans").index("owner").openCursor(owner);
    c.onsuccess = () => {
      const row = c.result;
      if (row) {
        if (row.value.state !== "pending") row.delete();
        row.continue();
      }
    };
  });
}
async function expired() {
  const ids = await tx("sessions", false, (s) =>
    s("sessions")
      .index("expiry")
      .getAllKeys(IDBKeyRange.upperBound(Date.now())),
  );
  for (const id of ids) {
    const row = await get("sessions", id);
    await purge(id);
    if (row?.uid) await forgetResults(row.uid);
  }
}
async function queueKey(owner) {
  const found = await get("keys", owner);
  if (found) return found.key;
  const key = await aes();
  try {
    await tx("keys", true, (s) => s("keys").add({ id: owner, key }));
    return key;
  } catch (e) {
    const race = await get("keys", owner);
    if (!race) throw e;
    return race.key;
  }
}
function scopeOf(uid, eventId) {
  return JSON.stringify([uid, eventId]);
}
export class Vault {
  static async create({ home, ticket }) {
    const v = new Vault();
    v.id = random();
    v.key = await aes();
    v.expires = Date.now() + 6 * 3600000;
    v.uid = home.user.id;
    v.ticket = ticket;
    v.outbox = await queueKey(v.uid);
    v.home = home;
    v.last = Date.now();
    await v.save();
    sessionStorage.setItem(local, v.id);
    return v;
  }
  static async restore() {
    await expired();
    const id = sessionStorage.getItem(local) || localStorage.getItem(pointer);
    if (!id) return;
    const row = await get("sessions", id);
    if (!row || row.expires <= Date.now()) {
      await purge(id);
      return;
    }
    const data = await unseal(row.key, row);
    if (!data || data.expires !== row.expires || data.home.user.id !== data.uid)
      return;
    const v = Object.assign(new Vault(), data, { key: row.key, id });
    v.outbox = await queueKey(v.uid);
    sessionStorage.setItem(local, id);
    return v;
  }
  valid() {
    return (
      !this.closed &&
      Date.now() < this.expires &&
      sessionStorage.getItem(local) === this.id
    );
  }
  trust() {
    if (this.valid()) localStorage.setItem(pointer, this.id);
  }
  async close() {
    this.closed = true;
    await purge(this.id);
    await forgetResults(this.uid);
  }
  save() {
    const { id, key, expires, uid, ticket, home, last } = this;
    // Serialize encrypted snapshots so an earlier encryption cannot finish last.
    const work = async () => {
      const data = await seal(key, id, { expires, uid, ticket, home, last });
      if (!this.closed) await put("sessions", { ...data, key, uid, expires });
    };
    this.saving = (this.saving || Promise.resolve()).catch(() => {}).then(work);
    return this.saving;
  }
  scope(e) {
    return this.id + ":" + scopeOf(this.uid, e);
  }
  async meta(e) {
    return unseal(this.key, await get("manifest", this.scope(e)));
  }
  async update(e, request, onProgress) {
    const run = () => this.updatePages(e, request, onProgress);
    return navigator.locks
      ? navigator.locks.request("eh8-roster-" + this.scope(e), run)
      : run();
  }
  async updatePages(e, request, onProgress) {
    const scope = this.scope(e);
    const prev = await this.meta(e);
    let known = prev?.versions.slice() || [];
    const staged = new Map();
    for (let i = 0; i < 252; i++) {
      const data = await request("roster.sync", {
        eventId: e,
        versions: known,
      });
      if (!this.valid() || data.event.event_id !== e)
        throw Error("SESSION_EXPIRED");
      if (
        data.user &&
        (data.user.id !== this.uid || data.user.role !== this.home.user.role)
      )
        throw Error("SESSION_EXPIRED");
      const { versions, chunks, version, total, departments } = data;
      for (const chunk of chunks) {
        const id = scope + ":" + chunk.page;
        const tags = chunk.rows
          .filter((g) => g.validation)
          .map((g) => scope + ":" + g.validation);
        staged.set(chunk.page, {
          ...(await seal(this.key, id, chunk.rows)),
          session: this.id,
          scope,
          tags,
        });
        known[chunk.page] = versions[chunk.page];
      }
      known.length = versions.length;
      const left = versions.filter((v, j) => known[j] !== v).length;
      onProgress?.(versions.length - left, versions.length);
      if (left) continue;
      const meta = {
        version,
        versions,
        total,
        departments,
        totals: data.totals,
        at: Date.now(),
      };
      const encoded = await seal(this.key, scope, meta);
      if (prev && prev.version === version && staged.size === 0) return data;
      if (!this.valid()) throw Error("SESSION_EXPIRED");
      // Publish rows and their version together. Interrupted downloads leave
      // the entire previous roster usable, including its QR index.
      await tx(["manifest", "pages"], true, (s) => {
        s("manifest").put({ ...encoded, session: this.id });
        for (const [j, row] of staged)
          if (j < versions.length) s("pages").put(row);
        for (let j = versions.length; j < (prev?.versions.length || 0); j++)
          s("pages").delete(scope + ":" + j);
      });
      return data;
    }
    throw Error("BUSY_RETRY");
  }
  async lookup(e, hash) {
    const tag = this.scope(e) + ":" + hash;
    const row = await tx("pages", false, (s) =>
      s("pages").index("qr").get(tag),
    );
    const rows = await unseal(this.key, row);
    return rows?.find((g) => g.validation === hash);
  }
  async list(p) {
    const meta = await this.meta(p.eventId);
    if (!meta) throw Error("OFFLINE_PENDING");
    const scope = this.scope(p.eventId);
    const from = p.page * 50;
    const read = async (i) =>
      (await unseal(this.key, await get("pages", scope + ":" + i))) || [];
    let rows, total;
    if (!p.search && !p.filter && !p.department && !p.code) {
      rows = await read(p.page);
      total = meta.total;
    } else {
      const needle = p.search?.trim().toLowerCase() || "";
      const code = p.code?.trim().normalize("NFKC").toUpperCase();
      const all = (await Promise.all(meta.versions.map((_, i) => read(i))))
        .flat()
        .filter(
          (g) =>
            (!p.department || g.department === p.department) &&
            (!p.filter || p.filter === (g.checked ? "arrived" : "pending")) &&
            (code
              ? g.guest_code === code || g.store_code === code
              : [g.full_name, g.guest_code, g.store_code]
                  .join(" ")
                  .toLowerCase()
                  .includes(needle)),
        );
      rows = all.slice(from, from + 50);
      total = all.length;
    }
    return {
      rows: rows.map(({ validation, ...g }) => g),
      total,
      departments: meta.departments,
      local: true,
    };
  }
  async enqueue(event, payload) {
    if (!this.valid()) throw Error("SESSION_EXPIRED");
    const e = event.event_id,
      scope = scopeOf(this.uid, e);
    const started = performance.now();
    const hash = payload.token ? await digest(payload.token) : null;
    const guest = hash ? await this.lookup(e, hash) : null;
    if (hash)
      try {
        performance.clearMeasures("eh-lookup");
        performance.measure("eh-lookup", { start: started });
      } catch {}
    const identity = guest?.guest_id || payload.guestId || hash;
    const active = scope + ":" + identity;
    const id = random();
    const item = { id, ...payload };
    const data = await seal(this.outbox, id, {
      eventId: e,
      gateId: event.gate_id,
      item,
      name: guest?.full_name,
    });
    const row = {
      ...data,
      owner: this.uid,
      active,
      scope,
      state: "pending",
      at: Date.now(),
    };
    try {
      await tx("scans", true, (s) => s("scans").add(row));
    } catch (err) {
      if (err.name === "ConstraintError") return { duplicate: true, guest };
      throw err;
    }
    return { id, guest, unknown: hash && !guest };
  }
  async counts(e) {
    const prefix = scopeOf(this.uid, e) + ":";
    const active = IDBKeyRange.bound(prefix, prefix + "\uffff");
    const all = IDBKeyRange.bound(
      [this.uid, "pending", 0],
      [this.uid, "pending", Number.MAX_SAFE_INTEGER],
    );
    return Promise.all([
      tx("scans", false, (s) => s("scans").index("active").count(active)),
      tx("scans", false, (s) => s("scans").index("queue").count(all)),
    ]);
  }
  async pending() {
    const range = IDBKeyRange.bound(
      [this.uid, "pending", 0],
      [this.uid, "pending", Number.MAX_SAFE_INTEGER],
    );
    return tx("scans", false, (s) =>
      s("scans").index("queue").getAll(range, 25),
    );
  }
  async recent(e) {
    const scope = scopeOf(this.uid, e);
    const range = IDBKeyRange.bound(
      [scope, 0],
      [scope, Number.MAX_SAFE_INTEGER],
    );
    const rows = [];
    await tx("scans", false, (s) => {
      const c = s("scans").index("history").openCursor(range, "prev");
      c.onsuccess = () => {
        const r = c.result;
        if (r && rows.length < 4) {
          rows.push(r.value);
          r.continue();
        }
      };
    });
    return Promise.all(
      rows.map(async (r) => ({
        state: r.state,
        id: r.id,
        ...(await unseal(this.outbox, r)),
      })),
    );
  }
  async drain(request, done) {
    if (!this.valid()) return;
    const pending = await this.pending();
    if (!pending.length) return;
    const batch = pending
      .filter((r) => r.scope === pending[0].scope)
      .slice(0, 25);
    const data = await Promise.all(
      batch.map((row) => unseal(this.outbox, row)),
    );
    const { eventId, gateId } = data[0];
    const items = data
      .filter((d) => d.gateId === gateId && d.eventId === eventId)
      .map((d) => d.item);
    const { results } = await request("attendance.batch", {
      eventId,
      gateId,
      items,
    });
    if (!this.valid()) return;
    const records = [];
    for (const { id } of items) {
      const answer = results.find((x) => x.id === id);
      if (
        !answer ||
        (!answer.error &&
          !["CHECKED_IN", "IDEMPOTENT_REPLAY", "ALREADY_CHECKED_IN"].includes(
            answer.result,
          ))
      )
        throw Error("OFFLINE_PENDING");
      const state = answer.error
        ? "failed"
        : answer.result === "ALREADY_CHECKED_IN"
          ? "duplicate"
          : "confirmed";
      const orig = batch.find((row) => row.id === id);
      records.push({
        ...(await seal(this.outbox, id, { answer })),
        state,
        scope: orig.scope,
        owner: this.uid,
        at: orig.at,
      });
    }
    await tx("scans", true, (s) => {
      for (const row of records) s("scans").put(row);
    });
    done(eventId, results);
    return true;
  }
}
