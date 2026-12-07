/* Cache sederhana supaya halaman tetap terbuka saat offline. Naikkan VERSION setiap kali file berubah. */
const VERSION = 'snapkita-v5';
const FILES = [
  './', 'index.html', 'booth.html', 'manifest.webmanifest',
  'assets/css/style.css',
  'assets/css/pop.css',
  'assets/js/config.js', 'assets/js/themes.js', 'assets/js/faculties.js', 'assets/js/render.js', 'assets/js/home.js', 'assets/js/booth.js',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // jaringan dulu, cache sebagai cadangan, jadi perubahan file langsung terlihat saat online
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match('booth.html')))
  );
});
