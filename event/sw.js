// Static allowlist only. Neither API responses nor user data enter CacheStorage.
const version = "event-hub-pages-v8-17f8153ac59307";
const scope = self.registration.scope;
const assets = [
  "index.html",
  "live.webmanifest",
  "beerlao.webp",
  "brewery.webp",
  "vientiane.svg",
  "invitation.js?v=8.2.0",
  "beerlao.css?v=8.2.0",
  "live.js?v=8.2.0",
  "motion.js?v=8.2.0",
  "live.css?v=8.2.0",
  "sheets.js?v=8.2.0",
  "demo.html",
  "style.css",
  "app.js",
  "guests.xlsx",
  "excel-worker.js",
  "192.png",
  "512.png",
  "manifest.webmanifest",
  ...[
    "qrcode.js",
    "read-excel-file.min.js",
    "jsQR.js",
    "papaparse.min.js",
    "lucide.min.js",
    "inter-latin-wght-normal.woff2",
    "noto-sans-lao-lao-wght-normal.woff2",
  ].map((x) => "vendor/" + x),
].map((x) => new URL(x, scope).href);
const index = assets[0];
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await cache.addAll(
        assets.map(
          (url) => new Request(url, { cache: "reload", credentials: "omit" }),
        ),
      );
      await self.skipWaiting();
    })(),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("event-hub-pages-") && key !== version)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
self.onfetch = (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  let key = url.href;
  if (
    req.mode === "navigate" &&
    (url.origin + url.pathname === scope || url.origin + url.pathname === index)
  )
    key = index;
  if (!assets.includes(key)) return;
  e.respondWith(
    caches
      .open(version)
      .then((c) => c.match(key))
      .then((hit) => hit || fetch(req)),
  );
};
