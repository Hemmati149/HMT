/* HMT12856 Service Worker v7 — Cloudflare Pages. قاعده‌ی طلایی: هیچ پاسخ خصوصی/API/نشست هرگز cache نمی‌شود. */
const VER = "hmt-v7-20261129", STATIC = VER + "-static", PAGES = VER + "-pages";
const PRECACHE = ["/offline", "/manifest.json", "/favicon.png", "/apple-touch-icon.png", "/icon-192.png", "/js/hmt-boot.js", "/js/hmt-dock.js", "/js/hmt-timebar.js", "/js/hmt-daily.js"];
const PRIVATE = /^\/(api\/|account(\.html)?$|owner-|decision(\.html)?$|watch(\.html)?$|\.netlify\/)/;
self.addEventListener("install", (e) => { e.waitUntil(caches.open(STATIC).then((c) => Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(VER)).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;           // فقط GET هم‌مبدأ
  if (PRIVATE.test(u.pathname) || r.headers.has("Authorization")) return;   // خصوصی/API: مستقیم به شبکه، بدون cache
  if (r.mode === "navigate") {                                                // صفحات عمومی: شبکه‌اول، سپس cache، سپس offline
    e.respondWith(fetch(r).then((res) => { if (res.ok && !res.headers.get("Cache-Control")?.includes("no-store")) { const c = res.clone(); caches.open(PAGES).then((x) => x.put(r, c)); } return res; })
      .catch(() => caches.match(r).then((h) => h || caches.match("/offline.html"))));
    return;
  }
  if (/\.(png|jpe?g|webp|svg|ico|woff2?|css|js)$/i.test(u.pathname)) {        // دارایی ایستا: cache-first با به‌روزرسانی
    e.respondWith(caches.match(r).then((h) => h || fetch(r).then((res) => { if (res.ok) { const c = res.clone(); caches.open(STATIC).then((x) => x.put(r, c)); } return res; })));
  }
});
