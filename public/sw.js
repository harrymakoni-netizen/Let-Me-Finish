/* Let Me Finish service worker: offline lessons and tools. Never caches API calls or conversation content. */
const BUILD = new URL(self.location).searchParams.get("v") || "dev";
const CACHE = "lmf-" + BUILD;
const SHELL = [
  "/",
  "/home",
  "/talk",
  "/talk/scene",
  "/talk/session",
  "/practice",
  "/practice/view",
  "/practice/words",
  "/journeys",
  "/journeys/view",
  "/progress",
  "/progress/view",
  "/card",
  "/support",
  "/settings",
  "/start",
  "/privacy",
];

/** Save a page together with the scripts, styles and fonts it needs, so its first offline visit works. */
async function savePage(cache, path) {
  const res = await fetch(path, { cache: "reload" });
  if (!res.ok) return;
  await cache.put(path, res.clone());
  const html = await res.text();
  const assets = new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) || []);
  await Promise.allSettled(
    [...assets].map(async (url) => {
      if (!(await cache.match(url))) await cache.add(url);
    }),
  );
}

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.allSettled(SHELL.map((path) => savePage(c, path))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("lmf-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function fromNetwork(req) {
  const res = await fetch(req);
  if (res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
}

/** The page itself, whatever its query string says; Today if it was never saved. */
async function pageFromCache(req) {
  const cache = await caches.open(CACHE);
  const path = new URL(req.url).pathname;
  return (await cache.match(path)) || (await cache.match("/home")) || Response.error();
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  // Files under /_next/static never change once built: the saved copy is always right.
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.match(req).then((hit) => hit || fromNetwork(req)));
    return;
  }
  // Pages: fresh when possible. Addresses can hold a person's own ids, so
  // visited URLs are not stored; the shell saved at install covers them.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => pageFromCache(req)));
    return;
  }
  e.respondWith(fromNetwork(req).catch(() => caches.match(req).then((hit) => hit || Response.error())));
});
