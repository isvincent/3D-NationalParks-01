// 主程式：算圖、鏡頭、互動、場景切換與漫步
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { U } from './kit.js';
import { Stage, Env } from './stage.js';
import { Physics } from './physics.js';
import { Relief } from './relief.js';
import { PARKS } from './data/parks.js';
import { Tour } from './tour.js';
import { UI } from './panels.js';
import * as speech from './speech.js';
import * as audio from './audio.js';
import * as live from './live.js';
const gsap = window.gsap, $ = (s) => document.querySelector(s), V = (a) => new THREE.Vector3(...a);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('np3d.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('np3d.' + k, JSON.stringify(v)); } catch { /* 無痕模式 */ } } };
const touch = matchMedia('(pointer:coarse)').matches, reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const opt = { quality: 'auto', motion: !reduced, labels: true, dots: true, detail: true, chain: false, rate: 1, vol: .7, speech: true, amb: true, music: false, voice: '', ...store.get('opt', {}) };
const app = { opt, store, live: null, mode: '', park: null, spot: -1, walk: null, sfx: audio.sfx, low: opt.quality === 'low' || (opt.quality === 'auto' && touch), seen: new Set(store.get('seen', [])), pass: store.get('pass', {}) };
window.__np = app;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }); } catch { $('#veilT').textContent = '無法啟動 3D'; $('#veilS').textContent = '請更新瀏覽器，或在設定中開啟硬體加速（WebGL 2）。'; throw Error('no webgl'); }
const gi = renderer.getContext().getExtension('WEBGL_debug_renderer_info'), weak = /Intel|SwiftShader|Basic Render|llvmpipe/i.test(gi ? renderer.getContext().getParameter(gi.UNMASKED_RENDERER_WEBGL) : ''); // 內建顯示晶片預設不開泛光
app.renderer = renderer; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const cam = app.camera = new THREE.PerspectiveCamera(50, 1, .1, 2000), ctl = app.ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = true; ctl.dampingFactor = .08; ctl.rotateSpeed = .62; ctl.zoomSpeed = .9; ctl.maxPolarAngle = Math.PI * .94; ctl.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
const env = app.env = new Env(app); let stage = null, relief = null, phys = null, reliefTW = null, composer = null, bloom = null, scale = 1, W = 1, H = 1, tween = null;
const scene = () => app.mode === 'scene' ? stage?.scene : relief?.scene;

/* ---------- 版面與畫質 ---------- */
function quality() { const q = opt.quality, hi = q === 'high' || (q === 'auto' && !touch && !weak && scale === 1); const pr = Math.min(devicePixelRatio, q === 'high' ? 2 : q === 'low' ? 1 : 1.5) * (q === 'auto' ? scale : 1); renderer.setPixelRatio(pr); renderer.shadowMap.enabled = true; env.sun.castShadow = q !== 'low'; const ms = q === 'high' ? 4096 : app.low ? 1024 : 2048; if (env.sun.shadow.mapSize.x !== ms) { env.sun.shadow.mapSize.set(ms, ms); env.sun.shadow.map?.dispose(); env.sun.shadow.map = null; }
  composer?.dispose(); composer = null; if (hi) { const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); composer = new EffectComposer(renderer, rt); composer.setPixelRatio(pr); composer.rp = new RenderPass(new THREE.Scene(), cam); composer.addPass(composer.rp); bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), .2, .5, .95); composer.addPass(bloom); composer.addPass(new OutputPass()); } size(); }
function size() { W = innerWidth; H = innerHeight; const mob = matchMedia('(max-width:820px),(max-height:520px)').matches, pw = mob || document.body.classList.contains('nop') ? 0 : $('#panel').offsetWidth, sheet = mob && document.body.classList.contains('sheet') && W <= 820 ? $('#panel').offsetHeight : 0, bar = $('#bar').offsetHeight * (mob ? .8 : .45);
  renderer.setSize(W, H, false); composer?.setSize(W, H); const eff = (W - pw) / Math.max(200, H - sheet); cam.fov = Math.min(74, Math.max(46, 2 * Math.atan(Math.tan(27 * Math.PI / 180) / eff) * 180 / Math.PI)); cam.aspect = W / H; cam.setViewOffset(W, H, pw / 2, (sheet || bar) / 2, W, H); cam.updateProjectionMatrix(); }
app.size = size; app.quality = quality; new ResizeObserver(size).observe($('#panel')); addEventListener('resize', size);

/* ---------- 鏡頭 ---------- */
function fly(t, c, dur = 2.4) { if (app.walk) app.endWalk(); tween?.kill(); t = t.clone(); c = c.clone(); if (!opt.motion) dur = Math.min(dur, .35); const d = cam.position.distanceTo(c); if (d < .01) dur = .01; ctl.enabled = false; return new Promise((res) => { const s = { k: 0 }, p0 = cam.position.clone(), t0 = ctl.target.clone(), up = app.mode === 'scene' && c.y > 0 && p0.y > 0 ? Math.min(14, d * .14) : 0; tween = gsap.to(s, { k: 1, duration: dur, ease: 'power2.inOut', onUpdate() { cam.position.lerpVectors(p0, c, s.k); cam.position.y += Math.sin(s.k * Math.PI) * up; ctl.target.lerpVectors(t0, t, Math.min(1, s.k * 1.15)); cam.lookAt(ctl.target); }, onComplete() { ctl.enabled = true; res(true); }, onInterrupt() { ctl.enabled = true; res(false); } }); }); }
app.fly = fly;
const view = () => { if (app.mode === 'home' && W < H) return { t: V([15, 0, 4]), c: V([10, 78, 62]) }; if (app.mode === 'scene') { const s = app.spot >= 0 ? stage.spots[app.spot] : null; return s || { t: V(stage.def.home.t), c: V(stage.def.home.c) }; } return { t: V(app.mode === 'home' ? [-7, 0, 9] : [0, 3, 2]), c: V(app.mode === 'home' ? [-16, 84, 74] : W < H ? [26, 76, 92] : [22, 54, 74]) }; };
app.home = () => { app.spot = -1; app.talkEnd(); label(); app.ui.sync(); const v = view(); return fly(v.t, v.c, 1.8); };

/* ---------- 切換場景 ---------- */
const veil = (t, s) => { $('#veilT').textContent = t; $('#veilS').textContent = s; $('#veil').classList.remove('off'); return new Promise(r => setTimeout(r, 380)); }, unveil = () => setTimeout(() => $('#veil').classList.add('off'), 120);
let busy = Promise.resolve(); const queue = (f) => busy = busy.then(f, f);
function clear() { tween?.kill(); if (app.walk) app.endWalk(); app.talkEnd(); phys?.dispose(); phys = null; stage?.dispose(); stage = app.stage = null; if (relief && relief !== reliefTW) relief.dispose(); relief = app.relief = null; labels(null); audio.duck(false); }
app.openHome = () => queue(async () => { if (app.mode === 'home') return; await veil('臺灣國家公園', '九座國家公園與一座國家自然公園'); clear(); app.park = null; app.spot = -1; app.live = null; reliefTW ||= await Relief.load(app, 'taiwan', { ex: 7 }); relief = app.relief = reliefTW; app.mode = 'home'; if (!relief.ps) relief.ps = PARKS.map(p => relief.pin(p.lon, p.lat, p.color, 3.4)); label(); limits(); snap(); audio.ambience('sea'); app.ui.open(null); hash(); if (app.tour.kind !== 'all') app.tour.load('all'); unveil(); });
app.openPark = (id, v = 'scene', spot = -1) => queue(async () => {
  const p = PARKS.find(q => q.id === id); if (!p) return; if (app.park === p && app.mode === v) { if (spot !== app.spot) return go(spot); return; }
  const fresh = app.park !== p; await veil(p.name, v === 'scene' ? '正在搭建實境場景…' : '正在載入高程與衛星影像…'); let m = null, r = null;
  try { if (v === 'scene') m = (await import(`./scenes/${id}.js`)).default; else r = await Relief.load(app, id, { ex: p.ex }); } catch (e) { console.warn(e); app.ui.toast('載入失敗，請檢查網路後再試'); unveil(); return; }
  clear(); app.park = p; app.mode = v; app.spot = spot; if (fresh) { app.live = null; live.park(p).then(d => { if (app.park === p) { app.live = d; app.ui.live?.(); } }).catch(() => { }); }
  if (v === 'scene') { env.hour = m.hour; env.weather = 'clear'; stage = app.stage = new Stage(app, env, m); env.makePrecip(); phys = new Physics(app, stage); audio.ambience(m.amb); }
  else { relief = app.relief = r; r.ps = p.spots.map(s => r.pin(s.lon, s.lat, p.color, 3)); audio.ambience(id === 'dongsha' || id === 'penghu' ? 'sea' : 'alpine'); }
  label(); limits(); snap(); if (fresh) { app.ui.open(p); if (app.tour.park !== p && app.tour.kind !== 'all' || !app.tour.playing) app.tour.load('park', p); } app.ui.sync(); hash(); visit(); unveil();
});
const limits = () => { const s = app.mode === 'scene'; ctl.minDistance = s ? 1.6 : 7; ctl.maxDistance = s ? 175 : 150; ctl.maxPolarAngle = Math.PI * (s ? .94 : .49); env.scene = s ? stage.scene : null; };
const snap = () => { const v = view(); ctl.target.copy(v.t); cam.position.copy(v.c); cam.lookAt(v.t); ctl.update(); };
async function go(spot) { app.spot = spot; app.talkEnd(); label(); app.ui.sync(); hash(); visit(); if (app.mode === 'scene') { const v = view(), a = cam.position.y < 0 !== v.c.y < 0; if (a) { await veil(app.park.spots[spot]?.n || app.park.name, v.c.y < 0 ? '潛入海中…' : '浮上海面…'); snap(); unveil(); return; } return fly(v.t, v.c, Math.min(3.4, 1.4 + cam.position.distanceTo(v.c) / 60)); } if (spot >= 0) { const q = relief.ps[spot].at; return fly(q.clone().add(V([0, 1, 0])), q.clone().add(V([8, 17, 24])), 2); } const v = view(); return fly(v.t, v.c, 2); }
app.goSpot = (i) => app.mode === 'home' ? null : queue(() => go(i));
app.setView = (v) => app.openPark(app.park.id, v, app.spot);
const visit = () => { if (app.mode === 'scene' && app.spot >= 0) { const k = app.park.id + app.spot; if (!app.seen.has(k)) { app.seen.add(k); store.set('seen', [...app.seen]); app.ui.sync(); } } };
app.goStep = async (s) => { if (s.home) { await app.openHome(); app.ui.tab(null, s); const p = PARKS.findIndex(q => q.id === s.park); app.spot = p; label(); if (p >= 0) { const q = relief.ps[p].at; await fly(q.clone().add(V([0, 1, 0])), q.clone().add(V([5, 24, 27])), 2.6); } else { const v = view(); await fly(v.t, v.c, 2); } return; }
  const p = app.tour.park; if (app.park !== p || app.mode !== s.view) await app.openPark(p.id, s.view, s.spot); else await queue(() => go(s.spot)); if (s.far && app.mode === 'dem') await fly(V([0, 2, 0]), V([-30, 26, 52]), 3); app.ui.tab(s.tab, s); };
/* 網址：#公園/檢視或景點編號 */
let mute = false; const hash = () => { const h = app.park ? `#${app.park.id}/${app.mode === 'dem' ? 'dem' : app.spot >= 0 ? app.spot + 1 : 'scene'}` : '#'; if (location.hash !== h && !(h === '#' && !location.hash)) { mute = true; history.pushState(null, '', h === '#' ? location.pathname + location.search : h); mute = false; } };
const route = () => { const [id, v] = location.hash.slice(1).split('/'), p = PARKS.find(q => q.id === id); if (!p) return app.openHome(); const n = parseInt(v, 10); return app.openPark(id, v === 'dem' ? 'dem' : 'scene', n >= 1 && n <= 6 ? n - 1 : -1); };
addEventListener('popstate', () => { if (!mute) { app.tour.pause(); route(); } });

/* ---------- 標籤與熱點 ---------- */
const box = $('#labels'); let LB = [], dots = [];
function labels(l) { LB.forEach(q => q.el.remove()); dots.forEach(q => q.el.remove()); LB = l || []; dots = []; }
const mk = (cls, html, f, name) => { const el = document.createElement('button'); el.className = cls; el.innerHTML = html; if (name) el.setAttribute('aria-label', name); el.onclick = f; el.style.transform = 'translate(-999px,0)'; box.append(el); return el; };
function label() {
  labels(null); if (app.mode === 'home') { relief.ps.forEach((p, i) => { p.on = i === app.spot; LB.push({ v: p.top, el: mk('lb' + (p.on ? ' on' : ''), `<i>${i + 1}</i>${PARKS[i].short}${PARKS[i].id === 'dongsha' ? '<small>（實際更遠）</small>' : ''}`, () => { app.tour.pause(); app.openPark(PARKS[i].id); }) }); LB[i].el.style.setProperty('--c', PARKS[i].color); }); return; }
  if (app.mode === 'dem') relief.ps.forEach((p, i) => { p.on = i === app.spot; LB.push({ v: p.top, el: mk('lb' + (p.on ? ' on' : ''), `<i>${i + 1}</i>${app.park.spots[i].n}`, () => { app.tour.pause(); app.goSpot(i); }) }); });
  if (app.mode === 'scene') { stage.spots.forEach((s, i) => LB.push({ spot: 1, far: i === app.spot, v: s.t.clone().add(V([0, s.t.y < 0 ? 2.5 : 5, 0])), el: mk('lb' + (i === app.spot ? ' on' : ''), `<i>${i + 1}</i>${app.park.spots[i].n}`, () => { app.tour.pause(); app.goSpot(i); }) })); stage.hots.forEach(h => dots.push({ h, v: new THREE.Vector3(), el: mk('dot' + (h.person ? ' p' : ''), `<span>${h.title}</span>`, () => hit(h), h.title) })); }
}
app.relabel = () => { if (app.mode) label(); };
const P = new THREE.Vector3(), hid = (v) => { const c = cam.position, f = app.mode === 'scene' ? stage.H : (x, z) => relief.H(x, z); for (let i = 1; i < 14; i++) { const k = i / 14, y = c.y + (v.y - c.y) * k; if (f(c.x + (v.x - c.x) * k, c.z + (v.z - c.z) * k) > y + .3) return true; } return false; };
const place = (q, show) => { let ok = show; if (ok) { P.copy(q.v).project(cam); ok = P.z < 1 && Math.abs(P.x) < 1.05 && Math.abs(P.y) < 1.05; } if (!ok) { if (!q.off) { q.off = true; q.el.style.visibility = 'hidden'; } return; } if (q.off !== false) { q.off = false; q.el.style.visibility = ''; } const x = (P.x * .5 + .5) * W, y = (-P.y * .5 + .5) * H; q.el.style.transform = q.h ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` : `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; };
let lf = 0; function layout() { lf++; const under = cam.position.y < 0; for (let i = 0; i < LB.length; i++) { const q = LB[i], d = cam.position.distanceTo(q.v); if (lf % 12 === i % 12 || q.hid === undefined) q.hid = app.mode === 'scene' && hid(q.v); place(q, opt.labels && !app.walk && !q.hid && !(q.spot && (d < 16 || (q.v.y < 0) !== under || q.far))); }
  for (let i = 0; i < dots.length; i++) { const q = dots[i]; q.h.p.getWorldPosition(q.v); const d = cam.position.distanceTo(q.v); if (lf % 15 === i % 15 || q.hid === undefined) q.hid = d > 60 || hid(q.v); place(q, opt.dots && d > 1.2 && d < 60 && !q.hid && !(under && q.v.y > 0)); } }

/* ---------- 點選、對話、拖曳 ---------- */
const ray = new THREE.Raycaster(), m2 = new THREE.Vector2(), aim = (e) => { m2.set(e.clientX / W * 2 - 1, -e.clientY / H * 2 + 1); ray.setFromCamera(m2, cam); return ray.ray; };
const pick = (e) => { if (app.mode !== 'scene') return null; aim(e); const l = ray.intersectObjects(stage.pickers, false), toy = l.find(a => a.object.userData.toy && a.distance < 60); /* 看得見的物品優先於隱形的感應範圍 */ return toy || l.find(a => !hid(a.point)) || null; };
let down = null; const cv = renderer.domElement; ctl.addEventListener('start', () => { tween?.kill(); app.idle = 0; });
cv.addEventListener('pointerdown', (e) => { audio.unlock(); app.ui.closePop(); down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (e.button) return; const a = pick(e), t = a?.object.userData.toy; if (t && phys?.start(t, ray.ray.clone(), a)) { down.toy = t; ctl.enabled = false; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; } }, true);
let hv = 0; cv.addEventListener('pointermove', (e) => { if (down?.toy) { phys?.move(aim(e).clone()); return; } if (e.pointerType === 'mouse' && !e.buttons && performance.now() - hv > 70) { hv = performance.now(); const a = pick(e); cv.style.cursor = a ? (a.object.userData.toy ? 'grab' : 'pointer') : ''; cv.title = a ? a.object.userData.toy?.name || a.object.userData.hot?.title || '' : ''; } });
const up = (e) => { if (!down) return; const d = down; down = null; if (d.toy) { phys?.end(); ctl.enabled = !app.walk; cv.style.cursor = ''; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) hit({ title: d.toy.name, text: [d.toy.text || '這個物品可以拖曳、堆疊或拋出去。'] }); return; } if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7 && performance.now() - d.t < 500) { const a = pick(e); if (a?.object.userData.hot) hit(a.object.userData.hot); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
app.hit = hit; let who = null;
function hit(h) { audio.unlock(); if (app.tour.playing) app.tour.pause(); app.talkEnd(); h.act?.(); audio.sfx(h.person ? 'pop' : h.act ? '' : 'pop'); who = h; const T = [].concat(h.text); h.i = h.i == null ? 0 : (h.i + 1) % T.length; if (h.person) { for (let o = h.person; o && o !== stage.root; o = o.parent) o.userData.hold = true; h.person.userData.look = true; h.person.userData.pm = h.person.userData.mode; h.person.userData.mode = 'idle'; const q = h.person.getWorldPosition(new THREE.Vector3()); if (cam.position.distanceTo(q) > 16 && !app.walk) { const d = cam.position.clone().sub(q).setY(0).normalize(); fly(q.clone().setY(q.y + 1.3), q.clone().addScaledVector(d, 7).setY(q.y + 3.4), 1.4); } } app.ui.talk(h, h.person ? T[h.i] : T.join('')); read(h.person ? T[h.i] : T.join('')); }
function read(t) { audio.duck(true); const h = who; speech.say(t, { pitch: h?.voice || 1 }).then((ok) => { if (ok && who === h) { audio.duck(false); app.spk = null; } }); app.spk = h?.person || null; }
app.ask = (k) => { const p = app.park, h = who; let i = 0, b = 1e9; const q = h.p.getWorldPosition(new THREE.Vector3()); stage.spots.forEach((s, j) => { const d = s.t.distanceTo(q); if (d < b) { b = d; i = j; } }); const s = p.spots[i], t = { here: `這附近是${s.n}，${s.sub}。`, fact: `告訴你三個重點：${s.facts.join('；')}。`, eco: `運氣好的話，可以遇見${p.species[i % 5][0]}。${p.species[i % 5][2]}。`, safe: p.go.safe + p.go.rule }[k]; app.ui.talk(h, t); read(t); };
app.talkNext = () => { const h = who; if (h) { const T = [].concat(h.text); h.i = (h.i + 1) % T.length; app.ui.talk(h, T[h.i]); read(T[h.i]); } };
app.act = () => { who?.act?.(); };
app.talkEnd = () => { if (!who) return; const h = who; who = null; app.spk = null; if (h.person) { for (let o = h.person; o; o = o.parent) o.userData.hold = false; h.person.userData.look = false; h.person.userData.mode = h.person.userData.pm; } speech.stop(); audio.duck(false); app.ui.talk(null); };
app.resetToys = () => { phys?.reset(); app.ui.toast('物品已回到原位'); };
app.setHour = (h) => env.setHour(h); app.setWeather = (w) => env.setWeather(w);

/* ---------- 漫步／潛水 ---------- */
const key = {}, joy = { x: 0, y: 0 }; const typing = (e) => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
addEventListener('keydown', (e) => { if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; key[e.code] = true; if (app.walk) { if (e.code === 'Escape') app.endWalk(); if (/Arrow|Space/.test(e.code)) e.preventDefault(); return; } if (e.target.tagName === 'BUTTON' && e.code === 'Space') return; if (e.code === 'Space') { e.preventDefault(); audio.unlock(); app.tour.toggle(); } else if (e.code === 'ArrowRight') app.tour.step(1); else if (e.code === 'ArrowLeft') app.tour.step(-1); else if (e.code === 'KeyH' || e.code === 'Home') { app.tour.pause(); app.home(); } else if (e.code === 'Escape') { app.talkEnd(); app.ui.closePop(); } });
addEventListener('keyup', (e) => { key[e.code] = false; }); addEventListener('blur', () => { for (const k in key) key[k] = false; });
app.startWalk = () => { if (app.mode !== 'scene') return; app.tour.pause(); app.talkEnd(); tween?.kill(); const swim = cam.position.y < 0, t = ctl.target, d = new THREE.Vector3().subVectors(t, cam.position); let x = cam.position.x, z = cam.position.z; if (!swim) { const k = Math.max(0, 1 - 9 / Math.max(9, d.length())); let i = 0; do { const q = k * (1 - i / 10); x = cam.position.x + d.x * q; z = cam.position.z + d.z * q; } while (stage.H(x, z) < .2 && ++i < 10); } app.walk = { swim, yaw: Math.atan2(-d.x, -d.z), pitch: swim ? -.1 : 0, x, z, y: swim ? cam.position.y : stage.H(x, z) + 1.7 }; ctl.enabled = false; $('#stick').hidden = !touch; app.ui.walk(app.walk); };
app.endWalk = () => { if (!app.walk) return; const f = cam.getWorldDirection(new THREE.Vector3()); app.walk = null; ctl.target.copy(cam.position).addScaledVector(f, 9); ctl.enabled = true; $('#stick').hidden = true; app.ui.walk(null); };
let lk = null; cv.addEventListener('pointerdown', (e) => { if (app.walk && !down?.toy) lk = { id: e.pointerId, x: e.clientX, y: e.clientY }; }); addEventListener('pointermove', (e) => { if (!lk || !app.walk || e.pointerId !== lk.id) return; const s = .0042; app.walk.yaw += (e.clientX - lk.x) * s; app.walk.pitch = Math.max(-1.2, Math.min(1.2, app.walk.pitch + (e.clientY - lk.y) * s)); lk.x = e.clientX; lk.y = e.clientY; }); addEventListener('pointerup', () => lk = null);
{ const s = $('#stick'), b = s.firstElementChild, mv = (e) => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; b.style.transform = `translate(${x * 36}px,${y * 36}px)`; }; let on = false; s.onpointerdown = (e) => { on = true; s.setPointerCapture(e.pointerId); mv(e); }; s.onpointermove = (e) => on && mv(e); s.onpointerup = s.onpointercancel = () => { on = false; joy.x = joy.y = 0; b.style.transform = ''; }; }
function stride(dt) { const w = app.walk, f = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0) - joy.y, r = (key.KeyD ? 1 : 0) - (key.KeyA ? 1 : 0) + joy.x; w.yaw += ((key.ArrowLeft ? 1 : 0) - (key.ArrowRight ? 1 : 0)) * dt * 1.6; const v = (key.ShiftLeft ? 11 : 5) * dt, sn = Math.sin(w.yaw), cs = Math.cos(w.yaw), nx = w.x + (-sn * f + cs * r) * v, nz = w.z + (-cs * f - sn * r) * v, h = stage.H(nx, nz), L = (stage.def.core || 90) * 1.05;
  if (Math.abs(nx) < L && Math.abs(nz) < L) { if (w.swim) { if (h < -1.6) { w.x = nx; w.z = nz; } w.y += Math.sin(w.pitch) * f * v; w.y = Math.min(-.6, Math.max(stage.H(w.x, w.z) + 1, w.y)); } else if ((!stage.def.sea || h > -.7) && h - stage.H(w.x, w.z) < Math.max(.5, v * 3.2)) { w.x = nx; w.z = nz; } } if (!w.swim) w.y += (Math.max(stage.H(w.x, w.z), -.2) + 1.7 - w.y) * Math.min(1, dt * 9);
  cam.position.set(w.x, w.y, w.z); cam.rotation.set(w.pitch, w.yaw, 0, 'YXZ'); ctl.target.copy(cam.position).addScaledVector(cam.getWorldDirection(P), 6); }

/* ---------- 主迴圈 ---------- */
let last = performance.now(), T = 0, fr = 0, wet = false, fps = [0, 0, 0]; app.idle = 0; const uw = new THREE.Color(0x2a8fae);
function frame() {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000), real = (now - last) / 1000; last = now; T += dt; U.t.value = T; const sc = scene(); if (!sc) return;
  if (app.walk) stride(dt); else { ctl.autoRotate = opt.motion && app.tour.playing && !tween?.isActive(); ctl.autoRotateSpeed = app.mode === 'scene' ? .28 : .4; if (ctl.enabled) ctl.update(dt); const h = app.mode === 'scene' ? stage.H(cam.position.x, cam.position.z) + .7 : relief.H(cam.position.x, cam.position.z) + 1.4; if (cam.position.y < h) cam.position.y = h; }
  if (stage && app.mode === 'scene') { env.update(dt, cam, ctl.target); const under = !!stage.def.sea && cam.position.y < -.05; if (under !== wet) { wet = under; env.apply(); audio.ambience(under ? 'sea' : stage.def.amb); } if (under) { env.fog.near = 2; env.fog.far = 46; env.fog.color.copy(uw).multiplyScalar(1 - env.w.night * .75); } phys?.step(dt); stage.update(T, dt, app.spk); if (wet !== env.dome.wet) { env.dome.visible = !wet; env.dome.wet = wet; stage.scene.background = wet ? env.fog.color : null; } }
  else relief?.update(T, dt);
  if (fr++ % 2 === 0 || tween?.isActive()) renderer.shadowMap.needsUpdate = true; cam.updateMatrixWorld(); if (composer) { composer.rp.scene = sc; bloom.strength = app.mode === 'scene' ? .12 + env.w.night * .3 : .08; composer.render(); } else renderer.render(sc, cam); layout();
  if (app.shot) { const f = app.shot; app.shot = null; cv.toBlob(f, 'image/png'); }
  if (opt.quality === 'auto' && real < .5) { fps[0]++; fps[1] += real; if (fps[1] > 4) { const f = fps[0] / fps[1]; app.fps = f; fps = [0, 0]; if (f < 30 && scale > .6 && ++app.slow > 1) { scale = scale === 1 ? .8 : scale * .82; app.slow = 0; quality(); } else if (f >= 30) app.slow = 0; } }
}
app.slow = 0; app.info = () => ({ fps: Math.round(app.fps || 0), calls: renderer.info.render.calls, tri: renderer.info.render.triangles });
app.photo = () => new Promise(r => app.shot = r);
app.save = () => { store.set('opt', opt); speech.speech.on = opt.speech; speech.speech.rate = opt.rate; speech.speech.vol = Math.min(1, opt.vol + .3); speech.speech.voiceName = opt.voice; app.tour.detail = opt.detail; app.tour.chain = opt.chain; };
app.savePass = () => store.set('pass', app.pass);
app.tour = new Tour(app); app.ui = new UI(app); audio.audio.vol = opt.vol; audio.audio.amb = opt.amb; audio.audio.music = opt.music; app.save(); renderer.info.autoReset = true; quality();
addEventListener('pointerdown', () => audio.unlock(), { once: true }); document.addEventListener('visibilitychange', () => { if (document.hidden && app.tour.playing) app.tour.pause(); });
cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); app.ui.toast('顯示卡資源不足，正在重新載入'); setTimeout(() => location.reload(), 1500); });
renderer.setAnimationLoop(frame); route();
