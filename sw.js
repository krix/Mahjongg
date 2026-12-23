/* Keeps the whole game on the device, so it starts instantly and plays offline.
   Raise VERSION with every change to any file: that is what makes installed copies update. */
const VERSION = '1.4.0';
const CACHE = 'mahjongg-' + VERSION;
const FILES = [
  './', 'manifest.webmanifest',
  'rules.js', 'tiles.js', 'text.js', 'effects.js', 'game.js', 'pwa.js', 'solver-worker.js',
  'fonts/serif-800.woff2', 'fonts/sans-500.woff2', 'fonts/sans-700.woff2', 'fonts/sans-800.woff2',
  'icons/icon-32.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
];

addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));

// A new version takes over once the old one is closed, or when the player taps the update button (see pwa.js).
addEventListener('message', e => { if (e.data === 'activate') skipWaiting(); });
addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('mahjongg-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => clients.claim())));

addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c =>
    await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
