// The public deployment URL identifies the service. Google authenticates the owner.
// No Sheet IDs, account details, credentials or guest records are stored here.
const endpoint =
  "https://script.google.com/macros/s/AKfycbwQntyar3ls1lLg_BFarvv7lvsm6uPzsFCSqr6jzc0QVzS0tsf958i_5JYgFMMsTr2pRA/exec";
let frame, popup, channel;
const inflight = new Map();

function descendant(source, container) {
  // Apps Script runs the relay in a Google-controlled child of the web app.
  try {
    for (let i = 0; source && i < 8; i++) {
      if (source === container) return true;
      if (source === source.parent) break;
      source = source.parent;
    }
  } catch {
    return false;
  }
  return false;
}

function receive({ data }) {
  const pending = inflight.get(data?.id);
  if (!pending) return;
  inflight.delete(data.id);
  clearTimeout(pending.timer);
  if (data.result?.ok) pending.resolve(data.result.data);
  else pending.reject(Error(data.result?.errorCode || "OFFLINE_PENDING"));
}

export function disconnect() {
  clearViews();
  channel?.close();
  channel = null;
  frame?.remove();
  frame = null;
  if (popup && !popup.closed) popup.close();
  popup = null;
  for (const id of inflight.keys()) receive({ data: { id } });
}

export function connect(inWindow) {
  if (window !== window.top) throw Error("FRAME");
  disconnect();
  const key = crypto.randomUUID().replaceAll("-", "");
  const url = new URL(endpoint);
  url.searchParams.set("ehpages", key);
  if (inWindow) url.searchParams.set("mode", "popup");
  return new Promise((resolve, reject) => {
    function cleanup() {
      clearTimeout(timer);
      window.removeEventListener("message", ready);
    }
    function fail(code) {
      cleanup();
      disconnect();
      reject(Error(code));
    }
    function ready(e) {
      if (
        e.data?.kind !== "event-hub-4" ||
        e.data.key !== key ||
        e.ports.length !== 1
      )
        return;
      if (
        !/^https:\/\/(?:script\.google\.com|(?:[a-z0-9-]+\.)*googleusercontent\.com)$/.test(
          e.origin,
        )
      )
        return;
      if (!descendant(e.source, inWindow ? popup : frame?.contentWindow))
        return;
      cleanup();
      channel = e.ports[0];
      channel.onmessage = receive;
      resolve();
    }
    const timer = setTimeout(() => fail("NO_LINK"), inWindow ? 90000 : 14000);
    window.addEventListener("message", ready);
    if (inWindow) {
      popup = window.open(url.href, "_blank", "popup,width=525,height=630");
      if (!popup) fail("BLOCKED");
    } else {
      frame = document.createElement("iframe");
      frame.hidden = true;
      frame.title = "Google Sheets";
      frame.referrerPolicy = "no-referrer";
      frame.src = url.href;
      document.body.appendChild(frame);
    }
  });
}

function send(action, params, id) {
  if (!channel || popup?.closed) throw Error("OFFLINE_PENDING");

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => receive({ data: { id } }), 35000);
    inflight.set(id, { resolve, reject, timer });
    try {
      channel.postMessage({ action, params, id });
    } catch {
      receive({ data: { id } });
    }
  });
}
// The original Apps Script also takes the write lock for reads. Queue calls
// from this tab and coordinate with other Event Hub tabs when Web Locks exist.
let tail = Promise.resolve();
const reads = new Map();
const repeatable = new Set([
  "auth.me",
  "events.list",
  "guests.list",
  "dashboard.get",
  "attendance.list",
]);

// Keep only short-lived display data in this connection. Never store a QR
// pass, credentials, or an attendance decision, even for a repeat scan.
const views = new Map();
const lifetimes = new Map([
  ["events.list", 60000],
  ["dashboard.get", 10000],
  ["guests.list", 10000],
]);
const viewKey = (action, params) => JSON.stringify([action, params]);

export function clearViews(keepEvents = false) {
  // Removing the in-flight markers also prevents earlier reads from
  // repopulating the cache after refresh, disconnect, or a queued mutation.
  reads.clear();
  for (const [key, view] of views) {
    if (!keepEvents || view.action !== "events.list") views.delete(key);
  }
}

function recent(key) {
  if (!channel || popup?.closed) return;
  const view = views.get(key);
  if (view && view.expires > Date.now()) return view.data;
  if (view?.action !== "dashboard.get" || Date.now() - view.expires > 50000)
    views.delete(key);
}

// For display only while a fresh request runs. Never used by scan or API calls.
export function previousTotals(params) {
  if (!channel || popup?.closed) return;
  const view = views.get(viewKey("dashboard.get", params));
  if (view && Date.now() - view.expires <= 50000) return view.data;
}

export function recentRoster(eventId) {
  return recent(
    viewKey("guests.list", {
      eventId,
      search: "",
      department: "",
      filter: "",
      page: 0,
    }),
  );
}

export function recentStats(params) {
  return recent(viewKey("dashboard.get", params));
}

export function api(action, params = {}, id = crypto.randomUUID()) {
  const session = channel;
  const key = repeatable.has(action) ? viewKey(action, params) : null;
  const lifetime = lifetimes.get(action);
  if (lifetime) {
    const data = recent(key);
    if (data !== undefined) return Promise.resolve(data);
  }
  if (key && reads.has(key)) return reads.get(key);
  if (!key) clearViews(!action.startsWith("events."));
  const once = () => {
    if (!session || channel !== session) throw Error("OFFLINE_PENDING");
    return send(action, params, id);
  };
  async function run() {
    for (let attempt = 0; ; attempt++) {
      try {
        return await (navigator.locks
          ? navigator.locks.request("beertheam-event-sheets", once)
          : once());
      } catch (err) {
        // BUSY_RETRY is returned before the server starts the operation.
        // Never automatically repeat writes after an uncertain response.
        if (err.message !== "BUSY_RETRY" || attempt >= 3) throw err;
        window.dispatchEvent(
          new CustomEvent("sheets-wait", { detail: attempt + 1 }),
        );
        await new Promise((resolve) =>
          setTimeout(resolve, 500 * 2 ** attempt + Math.random() * 450),
        );
      }
    }
  }
  const result = tail.then(run).then(
    (data) => {
      if (lifetime && reads.get(key) === result && channel === session) {
        if (views.size >= 24) views.delete(views.keys().next().value);
        views.set(key, { action, data, expires: Date.now() + lifetime });
      }
      return data;
    },
    (err) => {
      if (
        channel === session &&
        ["FORBIDDEN", "OFFLINE_PENDING"].includes(err.message)
      )
        clearViews();
      throw err;
    },
  );
  const done = () => {
    if (key && reads.get(key) === result) reads.delete(key);
  };
  tail = result.then(done, done);
  if (key) reads.set(key, result);
  return result;
}

window.addEventListener("pagehide", disconnect);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
