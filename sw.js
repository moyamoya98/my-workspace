const CACHE = 'mochi-v19';
// 3D 캐릭터와 풍경을 찍어 둔 그림
const MOODS = ['happy', 'think', 'cheer', 'oops'], HATS = ['', '-ribbon', '-glasses', '-scarf', '-berry', '-wizard', '-crown'], PLACES = ['meadow', 'sea', 'night', 'candy', 'snow', 'autumn', 'forest', 'sunset'];
const ART = [...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `f${i}`), 'm-cloud', ...MOODS.flatMap(m => HATS.map(h => `m-${m}${h}`)), ...PLACES.flatMap(p => [`bg-${p}`, `bp-${p}`]), ...['owl', 'bunny', 'fox', 'peng', 'snail', 'puff', 'king', 'mushking', 'snowking', 'crabking', 'storm', 'chest', 'catback', 'catlook'].map(p => `p-${p}`), ...['cookie', 'gold', 'chili', 'fish', 'carrot', 'milk', 'berry', 'cup', 'tile', 'tile2', 'tile3', 'ice', 'crate', 'bush', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'].map(t => `t-${t}`)].map(n => `art/${n}.webp`);
const FILES = [...ART, './', 'index.html', 'style.css', 'manifest.webmanifest', 'js/app.js', 'js/ui.js', 'js/game-friends.js', 'js/fx.js', 'js/game-ice.js', 'js/game-jars.js', 'js/ice.js', 'js/jars.js', 'js/blocks.js', 'js/push.js', 'js/match.js', 'js/kart.js', 'js/kart3d.js', 'js/race.js', 'js/home.js', 'js/title3d.js', 'js/intro3d.js', 'js/kit3d.js', 'js/cast3d.js', 'js/rpg.js', 'js/tale.js', 'js/prologue3d.js', 'js/game-story.js', 'js/vendor/three.js', 'js/mini.js', 'js/mini-draw.js', 'js/game-party.js', 'js/kart-art.js', 'js/game-kart.js', 'js/road.js', 'js/quests.js', 'js/game-match.js', 'js/game-road.js', 'js/push-levels.js', 'js/game-blocks.js', 'js/game-push.js', 'js/puzzle.js', 'js/art.js', 'js/sound.js', 'js/state.js', 'js/mochi.js', 'icons/192.png', 'icons/512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mochi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
