/* Let Me Finish service worker: offline lessons and tools. Never caches API calls or conversation content. */
const BUILD = new URL(self.location).searchParams.get("v") || "dev";
const CACHE = "lmf-" + BUILD;
/* Recordings of the partner's voice. They outlive builds: a changed line gets a new name. */
const VOICES = "voices-1";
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
      .then((keys) => Promise.all(keys.filter((k) => /^(lmf|voices)-/.test(k) && k !== CACHE && k !== VOICES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/* Scripts the page had loaded before this worker existed. */
self.addEventListener("message", (e) => {
  const paths = Array.isArray(e.data?.keep) ? e.data.keep : [];
  const files = paths.filter((path) => typeof path === "string" && path.startsWith("/_next/static/"));
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.allSettled(files.map(async (path) => (await c.match(path)) || c.add(path)))),
  );
});

async function fromNetwork(req, name = CACHE) {
  const res = await fetch(req);
  // Only a whole file is worth keeping.
  if (res.status === 200) {
    const copy = res.clone();
    caches.open(name).then((c) => c.put(req, copy));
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
  if (url.pathname.startsWith("/voice/")) {
    e.respondWith(caches.match(req).then((hit) => hit || fromNetwork(req, VOICES)));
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
