// Кэшируем оболочку приложения; запросы к YouTube и NHTSA всегда идут в сеть
const CACHE = "avto-v48";
const SHELL = ["./", "./index.html", "./manifest.json", "./icon.svg", "./img/icon-192.png",
  "./fonts/manrope-cyr.woff2", "./fonts/manrope-lat.woff2", "./fonts/jbmono-cyr.woff2", "./fonts/jbmono-lat.woff2",
  "./img/servis-640.avif", "./img/servis-640.webp", "./car3d.jpg", "./legal/company.js"];
// Шрифты, картинки и библиотеки не меняются: берём из кэша сразу, без лишнего запроса к серверу
const STATIC = /\/(fonts|img|vendor|ocr)\/|\.(woff2|avif|webp|png|jpg|glb|wasm)$/;
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // видео грузится частями (Range) — его не кэшируем, отдаём как есть
  if (e.request.headers.has("range") || u.pathname.endsWith(".mp4")) return;
  const save = r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; };
  if (STATIC.test(u.pathname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(save)));
    return;
  }
  // страницы и скрипты всегда сверяем с сервером (иначе браузер до 10 минут показывает старую версию)
  e.respondWith(fetch(e.request, {cache: "no-cache"}).then(save)
    .catch(() => caches.match(e.request).then(r => r || (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});
