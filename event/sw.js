const cache = "event-hub-pages-v4";
const shell = [
  "/demo.html",
  "/style.css",
  "/app.js",
  "/guests.xlsx",
  "/excel-worker.js",
  "/192.png",
  "/512.png",
  "/manifest.webmanifest",
  ...[
    "qrcode.js",
    "read-excel-file.min.js",
    "jsQR.js",
    "papaparse.min.js",
    "lucide.min.js",
    "inter-latin-wght-normal.woff2",
    "noto-sans-lao-lao-wght-normal.woff2",
  ].map((x) => "/vendor/" + x),
].map(path=>new URL("."+path,self.registration.scope).pathname);
self.oninstall = (e) =>
  e.waitUntil(caches.open(cache).then((c) => c.addAll(shell)).then(() => self.skipWaiting()));
self.onmessage = (e) => {
  if (e.data === "activate") self.skipWaiting();
};
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("event-hub-pages-") && k !== cache)
            .map((k) => caches.delete(k)),
        ),
      ),
  );
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method === "GET" &&
    url.origin === self.location.origin &&
    shell.includes(url.pathname) &&
    !url.search
  )
    e.respondWith(
      caches
        .open(cache)
        .then((c) => c.match(e.request))
        .then((r) => r || fetch(e.request)),
    );
};
