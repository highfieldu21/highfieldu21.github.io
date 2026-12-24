// Keeps a copy of the page and its pictures on the device, so the app opens with no signal.
// The matches and tables are saved by the page itself (see get() in index.html), not here.
const SHELL = "hrfc-test-shell";
const PAGE = "./";
const FILES = [PAGE, "manifest.webmanifest", "icons/icon-192.png", "/hero.jpg", "/Highfield%20Crest%20160%20x%20160.jpg"];
const WAIT = 4000;                     // on a weak signal, open the saved page after this many milliseconds

self.addEventListener("install", e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES))));

self.addEventListener("fetch", e => {
  const { request } = e;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  const key = request.mode === "navigate" ? PAGE : request;
  const live = fetchAndSave(request, key);
  e.waitUntil(live.catch(() => {}));
  e.respondWith(answer(live, key));
});

// The live file, or the saved copy if the live one fails or is slow
async function answer(live, key){
  const saved = await (await caches.open(SHELL)).match(key);
  if (!saved) return live;
  const slow = new Promise(done => setTimeout(done, WAIT, saved));
  return Promise.race([live.then(r => r.ok ? r : saved, () => saved), slow]);
}
async function fetchAndSave(request, key){
  const r = await fetch(request);
  const copy = r.clone();
  if (r.ok) caches.open(SHELL).then(c => c.put(key, copy)).catch(() => {});
  return r;
}
