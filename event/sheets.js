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

export async function api(action, params = {}, id = crypto.randomUUID()) {
  if (!channel || popup?.closed) throw Error("OFFLINE_PENDING");
  if (inflight.has(id)) throw Error("BUSY_RETRY");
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
window.addEventListener("pagehide", disconnect);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
