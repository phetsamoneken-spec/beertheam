// The public deployment URL identifies the service. Google authenticates the owner.
// No Sheet IDs, account details, credentials or guest records are stored here.
const endpoint =
  "https://script.google.com/macros/s/AKfycbwQntyar3ls1lLg_BFarvv7lvsm6uPzsFCSqr6jzc0QVzS0tsf958i_5JYgFMMsTr2pRA/exec";
let frame, popup, channel;
let homeBatch = false;
let teamVersion = 0;
export function teamEnabled() {
  return teamVersion === 6 || passwordEnabled();
}
export function passwordEnabled() {
  return teamVersion === 7;
}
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
  homeBatch = false;
  teamVersion = 0;
  frame?.remove();
  frame = null;
  if (popup && !popup.closed) popup.close();
  popup = null;
  for (const id of inflight.keys()) receive({ data: { id } });
}

export function connect(inWindow, member = false) {
  if (window !== window.top) throw Error("FRAME");
  disconnect();
  const key = crypto.randomUUID().replaceAll("-", "");
  const url = new URL(endpoint);
  url.searchParams.set("ehpages", key);
  if (member) url.searchParams.set("member", "1");
  if (inWindow) url.searchParams.set("mode", "popup");
  return new Promise((resolve, reject) => {
    let closeWatch;
    function cleanup() {
      clearInterval(closeWatch);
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
      teamVersion = e.data.teamVersion || 0;
      homeBatch = e.data.homeBatch === 1;
      channel = e.ports[0];
      channel.onmessage = receive;
      resolve();
    }
    const timer = setTimeout(() => fail("NO_LINK"), inWindow ? 90000 : 14000);
    window.addEventListener("message", ready);
    if (inWindow) {
      popup = window.open(url.href, "_blank", "popup,width=525,height=630");
      if (!popup) return fail("BLOCKED");
      closeWatch = setInterval(() => {
        if (popup?.closed) fail("CLOSED");
      }, 400);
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
  "home.open",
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
  if (
    !["dashboard.get", "guests.list"].includes(view?.action) ||
    Date.now() - view.expires > 50000
  )
    views.delete(key);
}

// For display only while a fresh request runs. Never used by scan or API calls.
function preview(key) {
  if (!channel || popup?.closed) return;
  const view = views.get(key);
  if (view && Date.now() - view.expires <= 50000) return view.data;
}

export function previousTotals(params) {
  return preview(viewKey("dashboard.get", params));
}

export function previousRoster(eventId) {
  return preview(viewKey("guests.list", rosterParams(eventId)));
}

function rosterParams(eventId) {
  return { eventId, search: "", department: "", filter: "", page: 0 };
}

export function recentRoster(eventId) {
  return recent(viewKey("guests.list", rosterParams(eventId)));
}

function remember(action, params, data) {
  const key = viewKey(action, params);
  views.delete(key);
  if (views.size >= 24) views.delete(views.keys().next().value);
  views.set(key, { action, data, expires: Date.now() + lifetimes.get(action) });
}

// Older deployments keep their original authenticated flow. Only use the
// batched method after the verified Apps Script channel advertises it.
export async function startSession() {
  if (!homeBatch) return api("auth.me");
  return (await api("home.open")).user;
}

export async function homeEvents(eventId) {
  const current = recent(viewKey("events.list", {}));
  if (current) return current;
  if (!homeBatch) return api("events.list");
  return (await api("home.open", eventId ? { eventId } : {})).events;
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
      if (key && reads.get(key) === result && channel === session) {
        if (action === "home.open") {
          remember("events.list", {}, data.events);
          if (data.eventId && data.totals) {
            remember("dashboard.get", { eventId: data.eventId }, data.totals);
            if (data.roster)
              remember("guests.list", rosterParams(data.eventId), data.roster);
          }
        } else if (lifetime) remember(action, params, data);
      }
      return data;
    },
    (err) => {
      if (
        channel === session &&
        ["FORBIDDEN", "SESSION_EXPIRED", "OFFLINE_PENDING"].includes(
          err.message,
        )
      )
        clearViews();
      if (channel === session && err.message === "SESSION_EXPIRED")
        window.dispatchEvent(new CustomEvent("session-ended"));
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
