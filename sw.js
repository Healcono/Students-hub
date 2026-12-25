// Network first, so a new release shows at once; the saved copy is used offline.
const CACHE = 'defayar-3';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest', 'fonts/vazirmatn.woff2', 'icons/icon-192.png', 'icons/icon-512.png'];
// Larger files; a failed download here must not stop the app from installing.
const DOCS = ['files/proposal-slides-guide.pdf', 'files/body-language.jpg', 'files/oath-form-phd.jpg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).then(() => c.addAll(DOCS).catch(() => {}))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('defayar-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
