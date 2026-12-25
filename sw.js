/* Caisse V19 - fonctionnement hors ligne */
const CACHE = 'caisse-v19';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-512.png'];
const CDN = ['cdn.jsdelivr.net', 'storage.googleapis.com', 'tfhub.dev', 'www.kaggle.com'];
const LIBS = [
  'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js',
  'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js',
  'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(async c => {
  await c.addAll(CORE);
  await Promise.allSettled(LIBS.map(u => c.add(u)));
}).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n.startsWith('caisse-') && n !== CACHE).map(n => caches.delete(n))))
  .then(() => self.clients.claim())));
const garder = (req, res) => {
  if (res.ok || res.type === 'opaque') { const copie = res.clone(); caches.open(CACHE).then(c => c.put(req, copie)); }
  return res;
};
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin === location.origin) {
    if (url.pathname.includes('/api/')) return;
    e.respondWith(fetch(req).then(r => garder(req, r)).catch(async () =>
      (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
  } else if (CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => garder(req, r))));
  }
});
