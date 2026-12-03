// Bump this version whenever you change any site files so visitors get the update.
const CACHE = 'drews-tool-v2';

// Paths are relative to this file, so it works in a GitHub Pages subfolder.
const PRECACHE = [
  './',
  './index.html',
  './watermark.html',
  './video-to-gif.html',
  './qr-code.html',
  './meme-generator.html',
  './video-clip-cutter.html',
  './file-converter.html',
  './file-compressor.html',
  './pdf-combiner.html',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon.png',
  './assets/thief.png',
  './assets/spinny.gif',
  './assets/qr.webp',
  './assets/meme.png',
  './assets/clip-cutter.png',
  './assets/file-convert.png',
  './assets/file-compress.png',
  './apple-touch-icon.png',
  // QR library used by qr-code.html (cached so the QR tool works offline)
  'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      // allSettled: one missing file won't break the whole install
      // 'reload' skips the browser's HTTP cache so a new version gets fresh files
      Promise.allSettled(PRECACHE.map(url => cache.add(new Request(url, { cache: 'reload' }))))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isLibrary = url.hostname === 'cdnjs.cloudflare.com';
  if (!sameOrigin && !isLibrary) return;

  // Pages: try the network first so updates show up, fall back to cache offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) {   // don't save error pages over good copies
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // Everything else: serve from cache instantly, refresh in the background.
  event.respondWith(
    caches.match(req).then(hit => {
      const network = fetch(req)
        .then(res => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
