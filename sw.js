// =====================================================
// sw.js  -  LETS THE GAME WORK WITHOUT INTERNET
// It keeps a copy of all files on the phone.
// With internet it always takes the newest files.
// If you add a new file to the game, add its name to this list.
// =====================================================
const CACHE = 'druk-penalty-2';
const FILES = [
  './', 'index.html', 'about.html', 'style.css', 'manifest.webmanifest',
  'models/player.glb', 'audio/chant1.mp3', 'audio/chant2.mp3', 'audio/crowd.mp3', 'audio/goal.mp3',
  'audio/kick.mp3', 'audio/music.mp3', 'audio/net.mp3', 'audio/ooh.mp3', 'audio/post.mp3',
  'audio/save.mp3', 'audio/whistle.mp3', 'audio/whistle3.mp3', 'icons/icon-180.png', 'icons/icon-192.png',
  'icons/icon-512.png', 'icons/icon-mask-512.png', 'js/camera.js', 'js/commentary.js', 'js/competitions.js',
  'js/controllers.js', 'js/input.js', 'js/kits.js', 'js/main.js', 'js/match.js',
  'js/player.js', 'js/random.js', 'js/shootout.js', 'js/sound.js', 'js/stadium.js',
  'js/storage.js', 'js/teams.js', 'js/ui.js', 'lib/BufferGeometryUtils.js', 'lib/GLTFLoader.js',
  'lib/three.module.min.js', 'textures/cloth.jpg', 'textures/face.jpg', 'textures/face_bump.jpg', 'textures/hair.png',
  'textures/hairmask.png', 'textures/scalp.jpg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n.startsWith('druk-penalty-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then((r) => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!saved) return fresh;
    // Slow or no internet: after 3 seconds use the saved copy
    const wait = new Promise((done) => setTimeout(() => done(saved), 3000));
    return Promise.race([fresh.catch(() => saved), wait]);
  })());
});
