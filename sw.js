// 離線快取。更新網站內容後，把 VERSION 加一，使用者就會收到更新提示
const VERSION = 'np3d-v6';
const PARKS = ['kenting', 'yushan', 'yangming', 'taroko', 'sheipa', 'kinmen', 'dongsha', 'taijiang', 'penghu', 'shoushan'];
const DEV = ['localhost', '127.0.0.1'].includes(location.hostname); // 本機開發：網路優先
const CORE = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  ...['main', 'panels', 'tour', 'speech', 'audio', 'live', 'map', 'relief', 'stage', 'kit', 'life', 'physics', 'pwa', 'data/parks', 'scenes/common', ...PARKS.map(p => 'scenes/' + p)].map(f => `js/${f}.js`),
  'lib/gsap.min.js', 'lib/Tone.js', 'lib/rapier.mjs', 'lib/three/three.module.js', 'lib/three/three.core.js',
  ...['controls/OrbitControls', 'postprocessing/EffectComposer', 'postprocessing/RenderPass', 'postprocessing/UnrealBloomPass', 'postprocessing/OutputPass', 'postprocessing/Pass', 'postprocessing/ShaderPass', 'postprocessing/MaskPass', 'shaders/CopyShader', 'shaders/LuminosityHighPassShader', 'shaders/OutputShader', 'utils/BufferGeometryUtils'].map(f => `lib/three/addons/${f}.js`),
  'assets/terrain/index.json', ...['taiwan', ...PARKS].flatMap(p => [`assets/terrain/${p}.bin`, `assets/terrain/${p}.jpg`])];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('np3d-') && k !== VERSION) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; // 地圖與即時資料一律走網路
  e.respondWith((async () => { const c = await caches.open(VERSION); if (DEV) try { return await fetch(e.request); } catch { /* 離線時改用快取 */ } const hit = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('index.html')); if (hit) return hit; const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(e.request, r.clone()); return r; })());
});
