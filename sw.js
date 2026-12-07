/* Voyacosmo service worker: keeps the site on the phone so the Home Screen app opens fast and works offline.
   - Our own pages and scripts: try the network for up to 1.5 s (so edits show up right away),
     otherwise use the saved copy.
   - Fonts, map libraries, map data and book covers: use the saved copy, fetch only the first time.
   - The Google Sheet (Apps Script), GitHub, search lookups: never touched, always live.
   Change VERSION to throw away every saved copy. */
const VERSION = "v1";
const SITE = "vc-site-" + VERSION, LIBS = "vc-libs-" + VERSION, COVERS = "vc-covers-" + VERSION;
const PRECACHE = ["/", "/index.html", "/archive.html", "/passport.html", "/config.js", "/books.js", "/feed.js", "/logo.webp", "/favicon.png"];
const LIB_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];
const MAX_COVERS = 300;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SITE).then(c => Promise.allSettled(PRECACHE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  const keep = [SITE, LIBS, COVERS];
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => !keep.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

/* One saved copy per page, whatever comes after the "?" (passport.html?id=... shares one copy). */
const siteKey = url => url.origin + url.pathname;

async function siteFirst(req, url) {
  const cache = await caches.open(SITE), key = siteKey(url);
  const net = fetch(req).then(res => {
    if (res.ok && res.type === "basic" && !res.redirected) cache.put(key, res.clone());
    return res;
  });
  const timeout = new Promise(r => setTimeout(r, 1500));
  try {
    const res = await Promise.race([net, timeout]);
    if (res) return res;
  } catch (e) {}
  const saved = await cache.match(key);
  if (saved) { net.catch(() => {}); return saved; }
  return net;   // nothing saved yet: wait for the network after all
}

async function savedFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const saved = await cache.match(req.url);
  if (saved) return saved;
  const res = await fetch(req.url, { mode: "cors", credentials: "omit" }).catch(() => null);
  if (!res) return fetch(req);   // host doesn't allow it: plain fetch, not saved
  if (res.ok) {
    await cache.put(req.url, res.clone());
    if (cacheName === COVERS) trim(cache);
  }
  return res;   // a missing cover stays a 404 so the page shows the designed placeholder
}

async function trim(cache) {
  const ks = await cache.keys();
  for (let i = 0; i < ks.length - MAX_COVERS; i++) await cache.delete(ks[i]);
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname === "/sw.js") return;
    e.respondWith(siteFirst(req, url));
  } else if (url.hostname === "covers.openlibrary.org") {
    e.respondWith(savedFirst(req, COVERS));
  } else if (LIB_HOSTS.includes(url.hostname)) {
    e.respondWith(savedFirst(req, LIBS));
  }
  /* everything else goes straight to the network */
});
