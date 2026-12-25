// 建模工具組：材質、貼圖、合併、植栽、岩石、建築零件
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE };
export const U = { t: { value: 0 }, wind: { value: 1 }, night: { value: 0 } };

/* ---------- 亂數與雜訊 ---------- */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, o = 4) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return s / n; }
export const ridge = (x, y, o = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(noise(x, y) * 2 - 1)); n += a; x = x * 2.07 + 5.3; y = y * 2.07 + 1.9; a *= .5; } return s / n; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const bump = (x, z, cx, cz, r, h, p = 1) => { const d = Math.hypot(x - cx, z - cz) / r; return d >= 1 ? 0 : h * Math.pow(1 - d * d, 1 + p); };
export const pad = (h, x, z, cx, cz, r, y, soft = .6) => lerp(y, h, ss(r, r * (1 + soft), Math.hypot(x - cx, z - cz)));
export function segDist(px, pz, pts) {
  let best = 1e9, bt = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(px - ax - dx * t, pz - az - dz * t);
    if (d < best) { best = d; bt = (i + t) / (pts.length - 1); }
  }
  return [best, bt];
}

/* ---------- 畫布貼圖 ---------- */
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(w, h, draw, rep, srgb = true) {
  const t = new THREE.CanvasTexture(canvas(w, h, draw));
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4; return t;
}
const grain = (g, w, h, n, a, seed = 3) => { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * a})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } };
let TX = null;
export function textures() {
  if (TX) return TX;
  const leafCard = (n, len, wid, tones, spread, needle) => tex(256, 256, (g) => {
    const r = rng(n + len);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 108 * spread, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
      g.save(); g.translate(x, y); g.rotate(needle ? a + (r() - .5) : r() * 6.28);
      const v = tones[0] + r() * (tones[1] - tones[0]); g.fillStyle = `rgb(${v * .94},${v},${v * .86})`;
      g.beginPath(); g.ellipse(0, 0, len * (.6 + r() * .6), wid * (.7 + r() * .5), 0, 0, 7); g.fill(); g.restore();
    }
  });
  TX = {
    leaf: leafCard(250, 13, 6.5, [110, 255], 1),
    fine: leafCard(560, 9, 3, [110, 255], 1),
    needle: tex(256, 256, (g) => { // 針葉枝：由上往下垂
      const r = rng(9);
      for (let b = 0; b < 9; b++) {
        const x0 = 128, y0 = 18, x1 = 128 + (b - 4) * 27, y1 = 225 - Math.abs(b - 4) * 24;
        for (let i = 0; i < 80; i++) { const t = i / 80, x = lerp(x0, x1, t), y = lerp(y0, y1, t); const v = 105 + r() * 150; g.strokeStyle = `rgb(${v * .9},${v},${v * .9})`; g.lineWidth = 2.6; const s = r() < .5 ? -1 : 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * (6 + r() * 13), y + 5 + r() * 12); g.stroke(); }
      }
    }),
    frond: tex(256, 64, (g) => { const r = rng(4); g.strokeStyle = '#a9b67c'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 32); g.lineTo(250, 32); g.stroke(); for (let x = 4; x < 250; x += 3.4) { const l = 30 * Math.sin(Math.PI * Math.min(1, x / 250 * .9 + .1)) ** .6; for (const s of [-1, 1]) { const v = 140 + r() * 110; g.strokeStyle = `rgb(${v * .9},${v},${v * .72})`; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 32); g.lineTo(Math.min(255, x + 11), 32 + s * l); g.stroke(); } } }),
    grass: tex(128, 128, (g) => { const r = rng(6); for (let i = 0; i < 46; i++) { const x = 14 + r() * 100, h = 50 + r() * 74, v = 130 + r() * 120; g.strokeStyle = `rgb(${v * .95},${v},${v * .7})`; g.lineWidth = 2 + r() * 2.4; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - h * .6, x + (r() - .5) * 46, 128 - h); g.stroke(); } }),
    plume: tex(128, 256, (g) => { const r = rng(8); for (let i = 0; i < 34; i++) { const x = 34 + r() * 60, v = 105 + r() * 70; g.strokeStyle = `rgb(${v * .88},${v},${v * .5})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x, 170, x + (r() - .5) * 90, 120 + r() * 90); g.stroke(); } for (let i = 0; i < 6; i++) { const x = 40 + r() * 48, y = 10 + r() * 46, dx = 14 + r() * 20; g.strokeStyle = '#a99c70'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(64, 256); g.quadraticCurveTo(x, 150, x, y + 58); g.stroke(); for (let k = 0; k < 54; k++) { const t = k / 54, px = x + dx * (1 - t) ** 2, py = y + t * 62; g.strokeStyle = `rgba(${188 + r() * 40},${172 + r() * 36},${142 + r() * 34},.95)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 3 + r() * 11 * Math.sin(Math.PI * (t * .8 + .2)), py - 9); g.stroke(); } } }),
    noise: tex(256, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const wx = Math.min(x, w - x) / 9, wy = Math.min(y, h - y) / 9; const v = 150 + 105 * (.55 * fbm(wx, wy, 4) + .45 * hash(x, y)) - 40; const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }, true),
    brick: tex(128, 128, (g) => { const r = rng(2); g.fillStyle = '#b9a48e'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = 150 + r() * 40; g.fillStyle = `rgb(${v},${v * .66},${v * .56})`; g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); } grain(g, 128, 128, 500, .14); }, true),
    tile: tex(128, 128, (g) => { for (let x = 0; x < 8; x++) { const gr = g.createLinearGradient(x * 16, 0, x * 16 + 16, 0); gr.addColorStop(0, '#6a6a6a'); gr.addColorStop(.35, '#fff'); gr.addColorStop(.75, '#c4c4c4'); gr.addColorStop(1, '#585858'); g.fillStyle = gr; g.fillRect(x * 16, 0, 16, 128); } g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < 8; y++) g.fillRect(0, y * 16, 128, 2.5); grain(g, 128, 128, 300, .15); }, true),
    wood: tex(128, 128, (g) => { const r = rng(5); for (let x = 0; x < 8; x++) { const v = 190 + r() * 60; g.fillStyle = `rgb(${v},${v * .96},${v * .9})`; g.fillRect(x * 16, 0, 15, 128); for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(60,30,10,${r() * .2})`; g.fillRect(x * 16 + r() * 14, 0, 1, 128); } } g.fillStyle = 'rgba(0,0,0,.45)'; for (let x = 0; x < 8; x++) g.fillRect(x * 16 + 15, 0, 1, 128); }, true),
    stone: tex(256, 256, (g) => { const r = rng(12); g.fillStyle = '#6f6a62'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) { let x = -10; while (x < 256) { const w = 22 + r() * 34, v = 165 + r() * 75; g.fillStyle = `rgb(${v},${v * .97},${v * .92})`; g.beginPath(); g.roundRect(x, y * 32 + 2 + r() * 2, w - 3, 27 + r() * 3, 7); g.fill(); x += w; } } grain(g, 256, 256, 1800, .13); }, true),
    puff: tex(128, 128, (g) => { const r = rng(3); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() * 30, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d * .8, s = 16 + r() * 18; const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } }),
    glow: tex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.3, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }),
  };
  return TX;
}

/* ---------- 共用材質 ---------- */
const NOISE_GLSL = 'float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);} float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}';
function weathered(m, amt = .2, scale = 1.3) { // 依位置加上細微髒污，讓單色模型不死板
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;' + NOISE_GLSL).replace('#include <color_fragment>', `#include <color_fragment>\nfloat nz=n3(vWp*${scale.toFixed(2)})*.6+n3(vWp*${(scale * 6).toFixed(2)})*.4;diffuseColor.rgb*=1.-${amt.toFixed(2)}+nz*${(amt * 1.7).toFixed(2)};`);
  };
  m.customProgramCacheKey = () => 'w' + amt + scale; return m;
}
const S = THREE.MeshStandardMaterial;
export const M = {
  vc: weathered(new S({ vertexColors: true, roughness: .86 })),
  sm: new S({ vertexColors: true, roughness: .72 }),
  metal: weathered(new S({ vertexColors: true, roughness: .38, metalness: .75 }), .1),
  rock: weathered(new S({ vertexColors: true, roughness: .95, flatShading: true }), .34, .8),
  glass: new S({ color: 0x9fc6d6, roughness: .08, metalness: .3, transparent: true, opacity: .42 }),
  win: new S({ color: 0x2c4350, roughness: .12, metalness: .5, emissive: 0xffc46b, emissiveIntensity: 0 }),
  lamp: new S({ color: 0xfff2d0, emissive: 0xffd48a, emissiveIntensity: .3 }),
  red: new S({ color: 0xff5a3c, emissive: 0xff3a1c, emissiveIntensity: .8 }),
  marble: weathered(new S({ vertexColors: true, roughness: .55 }), .3, .5),
};
const txm = {};
export function TM(kind, color = 0xffffff, rough = .85) { const k = kind + color; return txm[k] ||= new S({ map: textures()[kind], color, roughness: rough }); }
export function setNight(n) { U.night.value = n; M.win.emissiveIntensity = n * 1.5; M.lamp.emissiveIntensity = .25 + n * 3; }

/* ---------- 幾何零件 ---------- */
const _c = new THREE.Color();
export function tint(geo, color, vary = 0) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3); _c.set(color);
  for (let i = 0; i < n; i++) { const k = vary ? 1 + (hash(i * 7, n) - .5) * vary : 1; a[i * 3] = _c.r * k; a[i * 3 + 1] = _c.g * k; a[i * 3 + 2] = _c.b * k; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
export function P(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, mat = M.vc) {
  const m = new THREE.Mesh(tint(geo, color), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; return m;
}
export const box = (w, h, d, c, x, y, z, ry = 0, mat) => P(new THREE.BoxGeometry(w, h, d), c, x, y, z, 0, ry, 0, mat);
export const cyl = (r1, r2, h, c, x, y, z, seg = 14, mat) => P(new THREE.CylinderGeometry(r1, r2, h, seg), c, x, y, z, 0, 0, 0, mat);
export const sph = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, mat) => { const m = P(new THREE.SphereGeometry(r, 16, 12), c, x, y, z, 0, 0, 0, mat); m.scale.set(sx, sy, sz); return m; };
export const G = (...c) => { const g = new THREE.Group(); if (c.length) g.add(...c); return g; };
export const at = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); return o; };
export const dyn = (o) => { o.userData.dyn = true; return o; };
export function rod(a, b, r, c, mat, r2 = r, seg = 7) { // 兩點之間的桿件
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), m = P(new THREE.CylinderGeometry(r2, r, d.length(), seg), c, 0, 0, 0, 0, 0, 0, mat);
  m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
}
export function tbox(w, h, d, kind, color, x, y, z, ry = 0, scale = .5) { // 依實際尺寸鋪貼圖的方塊
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) { const s = dims[i >> 2]; uv.setXY(i, uv.getX(i) * s[0] * scale, uv.getY(i) * s[1] * scale); }
  const m = new THREE.Mesh(g, TM(kind, color)); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; return m;
}
export function poly(pts, depth, c, mat = M.vc) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return P(g, c, 0, 0, 0, 0, 0, 0, mat); }
export function gable(w, d, h, color, over = .5, kind = 'tile', curve = 0) { // 斜屋頂；curve 為閩南屋脊起翹
  const g = G(), hw = w / 2 + over, hd = d / 2 + over, seg = curve ? 12 : 1;
  for (const s of [1, -1]) {
    const pos = [], uv = [], idx = [], L = Math.hypot(hd, h);
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= 4; j++) {
      const u = i / seg * 2 - 1, v = j / 4, up = curve * Math.pow(Math.abs(u), 3), sag = curve ? -Math.sin(v * Math.PI) * h * .1 : 0;
      pos.push(u * hw, h * (1 - v) + up * (1 - v * .5) + sag, s * hd * v); uv.push((u * hw) * .5, v * L * .5);
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; s > 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.setIndex(idx); b.computeVertexNormals();
    const mt = TM(kind, color); mt.side = THREE.DoubleSide; const m = new THREE.Mesh(b, mt); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}
export function rock(r, c, seed = 1, flat = .7, mat = M.rock, det = 2) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = .72 + .55 * fbm(v.x * 1.5 + seed * 3.1 + 9, v.y * 1.5 + v.z * 1.3 + seed, 3); p.setXYZ(i, v.x * k * r, v.y * k * r * flat, v.z * k * r); }
  g.computeVertexNormals(); return P(g, c, 0, 0, 0, 0, 0, 0, mat);
}
export function lathe(pts, c, seg = 24, mat) { return P(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), c, 0, 0, 0, 0, 0, 0, mat); }
export function tube(pts, r, c, mat, seg = 40, closed = false) { return P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), seg, r, 7, closed), c, 0, 0, 0, 0, 0, 0, mat); }
export function ribbon(pts, w, yf, color, mat = M.vc, seg = 90, lift = .06) { // 貼地道路／步道
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))), pos = [], uv = [], idx = [], n = 6;
  for (let i = 0; i <= seg; i++) { const p = cv.getPointAt(i / seg), t = cv.getTangentAt(i / seg); for (let k = 0; k <= n; k++) { const o = (k / n - .5) * w, x = p.x - t.z * o, z = p.z + t.x * o; pos.push(x, yf(x, z) + lift, z); uv.push(k / n, i / seg * cv.getLength() / w); } }
  for (let i = 0; i < seg; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = P(g, color, 0, 0, 0, 0, 0, 0, mat); m.castShadow = false; m.userData.curve = cv; return m;
}

/* ---------- 合併靜態模型 ---------- */
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), by = new Map(), kill = [];
  (function walk(o) { for (const c of o.children) { if (c.userData.dyn || c.isInstancedMesh || c.isPoints || c.isSprite || c.isLight) continue; if (c.isMesh && !c.children.length) { const k = c.material.uuid; (by.get(k) || by.set(k, []).get(k)).push(c); kill.push(c); } else walk(c); } })(root);
  for (const list of by.values()) {
    const vc = list[0].material.vertexColors, gs = list.map(m => {
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', vc ? 'color' : ''].includes(a)) g.deleteAttribute(a);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.morphAttributes = {}; return g.applyMatrix4(inv.clone().multiply(m.matrixWorld));
    });
    const m = new THREE.Mesh(mergeGeometries(gs), list[0].material); m.castShadow = !list[0].material.transparent; m.receiveShadow = true; m.userData.merged = true; root.add(m);
  }
  kill.forEach(m => { m.removeFromParent(); m.geometry.dispose(); }); return root;
}
export function mergeOne(g) { // 全部頂點色的群組 → 單一幾何（給實體化用）
  g.updateMatrixWorld(true); const l = []; g.traverse(m => { if (m.isMesh) { let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); l.push(q.applyMatrix4(m.matrixWorld)); } }); return mergeGeometries(l);
}

/* ---------- 植栽：枝幹＋葉片卡 ---------- */
function windy(m, amp) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.t; s.uniforms.uW = U.wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uW;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
 vec2 ip=instanceMatrix[3].xz; float sw=sin(uT*1.4+ip.x*.21+ip.y*.17)+.5*sin(uT*3.1+position.x*2.+ip.x);
 transformed.xz+=vec2(sw,sw*.6)*${amp.toFixed(3)}*uW*max(0.,position.y)*.1; transformed.y+=.02*uW*sin(uT*4.+position.x*3.+position.z*2.);
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=1.55;');
  }; m.customProgramCacheKey = () => 'wind' + amp; return m;
}
const fm = {};
const foliage = (k, amp = .12) => fm[k] ||= windy(new S({ map: textures()[k], vertexColors: true, alphaTest: .42, side: THREE.DoubleSide, roughness: .9 }), amp);
function card(w, h, x, y, z, rx, ry, rz, c, nrm) { // nrm：以樹冠中心向外的法線，受光比較柔和
  const g = new THREE.PlaneGeometry(w, h); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); tint(g, c);
  const N = g.attributes.normal, p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < 4; i++) { v.set(p.getX(i) - nrm[0], p.getY(i) - nrm[1], p.getZ(i) - nrm[2]).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g;
}
function crown(r, n, cx, cy, cz, rx, ry, size, cols, shade = .5) {
  const l = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, u = r() * 2 - 1, q = Math.sqrt(1 - u * u), d = .55 + r() * .45; const x = cx + Math.cos(a) * q * rx * d, y = cy + u * ry * d, z = cz + Math.sin(a) * q * rx * d; _c.set(cols[Math.floor(r() * cols.length)]).multiplyScalar(lerp(shade, 1.1, clamp((u * d + 1) / 2 + .1))); l.push(card(size * (.8 + r() * .5), size * (.8 + r() * .5), x, y, z, r() * 3, r() * 6, r() * 3, _c.getHex(), [cx, cy - ry * .6, cz])); } return l;
}
const VEG = {
  broad: (r) => ({ f: 'leaf', w: G(rod([0, 0, 0], [.15, 3.4, 0], .3, 0x5d4a38, M.vc, .17), rod([.1, 2.4, 0], [1.4, 4.4, .5], .13, 0x5d4a38), rod([.1, 2.6, 0], [-1.2, 4.4, -.6], .13, 0x5d4a38)), l: [...crown(r, 34, 0, 5.2, 0, 2.7, 1.9, 2.3, [0x4d7a34, 0x5c8a3b, 0x3f6b30]), ...crown(r, 12, 1.4, 4.3, .8, 1.5, 1, 1.8, [0x55823a, 0x47732f])] }),
  forest: (r) => ({ f: 'leaf', w: G(rod([0, 0, 0], [0, 6, 0], .28, 0x64523f, M.vc, .16)), l: [...crown(r, 30, 0, 7.6, 0, 2.6, 2.6, 2.6, [0x34602c, 0x3f7032, 0x2c5427], .42)] }),
  conifer: (r) => { const l = []; for (let k = 0; k < 7; k++) { const y = 2 + k * 1.25, R = 2.2 * (1 - k / 8); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + k * .5; _c.set([0x2f5236, 0x365c3a, 0x29492f][i % 3]).multiplyScalar(.7 + k * .07); l.push(card(R * 1.45, 2, Math.cos(a) * R * .5, y, Math.sin(a) * R * .5, -.75, -a + Math.PI / 2, 0, _c.getHex(), [0, y - 1.4, 0])); } } return { f: 'needle', w: G(rod([0, 0, 0], [0, 10.6, 0], .24, 0x574536, M.vc, .05)), l }; },
  pine: (r) => ({ f: 'fine', w: G(rod([0, 0, 0], [.4, 5, 0], .26, 0x6d5140, M.vc, .15), rod([.3, 3.6, 0], [2, 4.6, .4], .1, 0x6d5140), rod([.3, 4, 0], [-1.6, 5.2, -.3], .1, 0x6d5140)), l: [...crown(r, 12, .4, 5.9, 0, 1.8, .6, 1.8, [0x456b3a, 0x3a5f35]), ...crown(r, 8, 2, 4.9, .4, 1.2, .4, 1.4, [0x456b3a]), ...crown(r, 8, -1.6, 5.4, -.3, 1.2, .4, 1.4, [0x3a5f35])] }),
  casuarina: (r) => ({ f: 'needle', w: G(rod([0, 0, 0], [0, 8, 0], .2, 0x6b5a48, M.vc, .05)), l: Array.from({ length: 26 }, (_, i) => { const y = 2.4 + i * .23, a = i * 2.4, R = 1.5 * (1 - (y - 2) / 8.5); return card(2.1, 2.3, Math.cos(a) * R * .7, y, Math.sin(a) * R * .7, -.4, -a + 1.57, 0, i % 2 ? 0x5e7a4d : 0x6d8a58, [0, y - 1, 0]); }) }),
  palm: (r) => { const l = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, up = .55 - (i % 3) * .45, g = new THREE.PlaneGeometry(3.6, .95, 6, 1); g.rotateX(-Math.PI / 2); g.translate(1.8, 0, 0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setY(k, x * up - x * x * .17 - Math.abs(p.getZ(k)) * .25); } g.rotateY(a); g.translate(.7, 6.6, 0); g.computeVertexNormals(); tint(g, i % 2 ? 0x6f9a45 : 0x5c8a3c); l.push(g); } return { f: 'frond', w: G(tube([[0, 0, 0], [.15, 2.2, 0], [.45, 4.6, 0], [.7, 6.6, 0]], .17, 0x8a7458, M.vc, 14), sph(.16, 0x7a8a3a, .55, 6.35, .2), sph(.16, 0x7a8a3a, .85, 6.35, -.2), sph(.16, 0x86692f, .9, 6.3, .15)), l }; },
  fern: (r) => { const l = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, g = new THREE.PlaneGeometry(2.6, .9, 5, 1); g.rotateX(-Math.PI / 2); g.translate(1.3, 0, 0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setY(k, x * .55 - x * x * .24); } g.rotateY(a); g.translate(0, 4, 0); g.computeVertexNormals(); tint(g, i % 2 ? 0x5a9440 : 0x4a8237); l.push(g); } return { f: 'frond', w: G(rod([0, 0, 0], [0, 4, 0], .17, 0x4a3c2d, M.vc, .14)), l }; },
  pandan: (r) => { const l = []; for (let i = 0; i < 20; i++) { const a = i * 2.4, g = new THREE.PlaneGeometry(1.7, .3, 5, 1); g.rotateX(-Math.PI / 2); g.translate(.85, 0, 0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setY(k, x * (1.3 - (i % 4) * .3) - x * x * .5); } g.rotateY(a); g.translate(0, 1 + (i % 3) * .3, 0); g.computeVertexNormals(); tint(g, i % 2 ? 0x5f9148 : 0x7da356); l.push(g); } return { f: 'frond', w: G(rod([0, 0, 0], [0, 1.3, 0], .13, 0x8a775a), rod([.5, 0, .2], [0, .8, 0], .05, 0x8a775a), rod([-.4, 0, .3], [0, .8, 0], .05, 0x8a775a), rod([0, 0, -.5], [0, .8, 0], .05, 0x8a775a), sph(.2, 0xd98932, .35, 1.05, .25)), l }; },
  mangrove: (r) => { const w = G(rod([0, .9, 0], [.1, 2.8, 0], .13, 0x6f5743)); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; w.add(tube([[Math.cos(a) * 1.15, -.5, Math.sin(a) * 1.15], [Math.cos(a) * .8, .6, Math.sin(a) * .8], [0, 1.4, 0]], .05, 0x6f5743, M.vc, 6)); } return { f: 'leaf', w, l: crown(r, 26, 0, 3.4, 0, 2.1, 1.3, 1.9, [0x4f8038, 0x62933f, 0x416c31]) }; },
  bush: (r) => ({ f: 'leaf', w: null, l: crown(r, 12, 0, .55, 0, .9, .6, 1.1, [0x4f7a36, 0x5e8a3e]) }),
  juniper: (r) => ({ f: 'fine', w: G(rod([0, 0, 0], [.5, .6, 0], .11, 0x6d5442)), l: crown(r, 18, .2, .7, 0, 1.3, .55, 1.2, [0x3c5c3a, 0x4a6b44, 0x33502f]) }),
  azalea: (r) => ({ f: 'leaf', w: null, l: [...crown(r, 9, 0, .5, 0, .8, .5, 1, [0x44682f, 0x537a38]), ...crown(r, 9, 0, .75, 0, .8, .4, .7, [0xe88fae, 0xf3b7cb, 0xd96f98], .85)] }),
  sakura: (r) => ({ f: 'fine', w: G(rod([0, 0, 0], [0, 2.4, 0], .2, 0x5a4038, M.vc, .13), rod([0, 2, 0], [1.3, 3.8, .4], .09, 0x5a4038), rod([0, 2, 0], [-1.2, 3.7, .5], .09, 0x5a4038), rod([0, 2, 0], [.1, 4, -1.1], .09, 0x5a4038)), l: crown(r, 34, 0, 4, 0, 2.2, 1.3, 1.8, [0xf1a9c0, 0xe987a9, 0xf8cfdc], .8) }),
  maple: (r) => ({ f: 'leaf', w: G(rod([0, 0, 0], [0, 3, 0], .2, 0x64503f, M.vc, .12)), l: crown(r, 32, 0, 4.5, 0, 2.2, 1.8, 1.9, [0xc8622a, 0xd98a33, 0xb0442a, 0x9a8a3a], .6) }),
  grass: (r) => ({ f: 'grass', w: null, l: [0, 1, 2].map(i => card(1.3, .9, 0, .42, 0, 0, i * 1.05, 0, [0x86a552, 0x779a48, 0x94b05c][i], [0, -2, 0])) }),
  silver: (r) => ({ f: 'plume', w: null, l: [0, 1, 2].map(i => card(1.7, 2.5, 0, 1.2, 0, 0, i * 1.05, 0, [0xb9b58e, 0xaeac84, 0xc4bd98][i], [0, -2, 0])) }),
  agave: (r) => { const l = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, g = new THREE.ConeGeometry(.12, 1.3, 4); g.translate(0, .65, 0); g.rotateZ(-.35 - (i % 4) * .28); g.rotateY(a); l.push(P(g, i % 2 ? 0x7c9c78 : 0x6a8d6b)); } return { f: null, w: G(...l), l: [] }; },
  dead: (r) => { const w = G(rod([0, 0, 0], [.2, 7.5, 0], .2, 0xd9d4c8, M.vc, .05)); for (let i = 0; i < 9; i++) { const y = 2.4 + i * .55, a = i * 2.2, L = 1.7 - i * .12; w.add(rod([.1, y, 0], [Math.cos(a) * L, y + .5, Math.sin(a) * L], .06, 0xcfcabd, M.vc, .02, 5)); } return { f: null, w, l: [] }; },
  bamboo: (r) => { const w = G(), l = []; for (let i = 0; i < 6; i++) { const x = (r() - .5) * 1.2, z = (r() - .5) * 1.2; w.add(rod([x, 0, z], [x * 2, 6 + r() * 2, z * 2], .06, 0x86a04e, M.vc, .03, 5)); l.push(...crown(r, 4, x * 1.9, 5.6, z * 1.9, .8, 1.3, 1.4, [0x86a84e, 0x769a45])); } return { f: 'fine', w, l }; },
};
const vegGeo = {};
export function veg(kind) {
  if (vegGeo[kind]) return vegGeo[kind];
  const v = VEG[kind](rng(kind.length * 31 + kind.charCodeAt(0)));
  return vegGeo[kind] = { w: v.w && mergeOne(v.w), l: v.l.length ? mergeGeometries(v.l.map(g => g.index ? g.toNonIndexed() : g)) : null, f: v.f };
}
export function plant(parent, kind, list, shadow = true) { // list: [x,y,z,scale,rot]
  if (!list.length) return; const v = veg(kind), o = new THREE.Object3D(), col = new THREE.Color();
  for (const [g, m] of [[v.w, M.sm], [v.l, v.f && foliage(v.f, ['grass', 'plume'].includes(v.f) ? .9 : .13)]]) {
    if (!g) continue; const im = new THREE.InstancedMesh(g, m, list.length);
    list.forEach((p, i) => { o.position.set(p[0], p[1] - .05, p[2]); o.rotation.set(0, p[4] ?? i * 2.399, 0); const s = p[3] || 1; o.scale.set(s, s * (.9 + hash(i, 5) * .2), s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const k = .82 + hash(i, 11) * .32; im.setColorAt(i, col.setRGB(k, k, k * (.92 + hash(i, 3) * .1))); });
    im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); parent.add(im);
  }
}

/* ---------- 文字看板 ---------- */
export function textTex(lines, o = {}) {
  const { w = 512, h = 256, bg = '#5a3a22', fg = '#fff8ea', size = 64, border = true, vertical = false } = o;
  return tex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24); g.globalAlpha = 1; }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = [].concat(lines);
    if (vertical) { const cs = [...L[0]], st = (h - 40) / cs.length; g.font = `700 ${Math.min(st * .9, w * .7)}px "Noto Serif TC","PMingLiU",serif`; cs.forEach((c, i) => g.fillText(c, w / 2, 20 + st * (i + .5))); return; }
    L.forEach((t, i) => { let s = i ? size * .5 : size; g.font = `700 ${s}px "Noto Sans TC","Microsoft JhengHei",sans-serif`; const m = g.measureText(t).width; if (m > w - 60) { s *= (w - 60) / m; g.font = `700 ${s}px "Noto Sans TC","Microsoft JhengHei",sans-serif`; } g.fillText(t, w / 2, h / 2 + (i - (L.length - 1) / 2) * size * .95); });
  });
}
export function plate(lines, w, h, x, y, z, ry = 0, o = {}) { const t = textTex(lines, { w: 512, h: Math.round(512 * h / w), size: Math.min(110, 420 * h / w / (([].concat(lines)).length + .4)), ...o }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new S({ map: t, roughness: .7 })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; return m; }
export function sign(lines, w = 3, h = 1.3) { return G(tbox(.18, h + 1.5, .18, 'wood', 0x7a5638, -w / 2 + .15, (h + 1.5) / 2, 0), tbox(.18, h + 1.5, .18, 'wood', 0x7a5638, w / 2 - .15, (h + 1.5) / 2, 0), box(w + .1, h + .1, .1, 0x4a2f1c, 0, 1.2 + h / 2, .08), plate(lines, w, h, 0, 1.2 + h / 2, .15), gable(w + .3, .5, .25, 0x5f4633, .1, 'wood').translateY(1.35 + h)); }

/* ---------- 通用建築 ---------- */
export function windowRow(g, n, w, y, z, ww = .8, hh = 1, frame = 0xf2efe6) { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w; g.add(box(ww + .18, hh + .18, .08, frame, x, y, z)); const m = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, .1), M.win); m.position.set(x, y, z + Math.sign(z || 1) * .02); g.add(m); } }
export function house(o = {}) { // 一般房舍
  const { w = 7, d = 5, h = 3, wall = 0xe9e2d2, roof = 0xa8553c, rh = 1.7, kind = 'plaster', win = 3, door = 0x6a432a, curve = 0, base = true } = o, g = G();
  g.add(kind === 'plaster' ? box(w, h, d, wall, 0, h / 2, 0) : tbox(w, h, d, kind, wall, 0, h / 2, 0));
  if (base) g.add(box(w + .4, .5, d + .4, 0x8d877c, 0, .05, 0));
  for (const s of [1, -1]) { const p = poly([[-d / 2, 0], [d / 2, 0], [0, rh]], .15, wall); p.rotation.y = Math.PI / 2; p.position.set(s * (w / 2 - .08), h, 0); g.add(p); }
  g.add(at(gable(w, d, rh, roof, .5, 'tile', curve), 0, h, 0));
  windowRow(g, win, w / win, h * .56, d / 2 + .02); windowRow(g, win, w / win, h * .56, -d / 2 - .02);
  g.add(box(1.1, 2.1, .16, door, 0, 1.15, d / 2 + .06)); return g;
}
export function visitorCenter(name, o = {}) { // 遊客中心
  const { wall = 0xd9d0bd, roof = 0x4f5f58, w = 16, d = 8 } = o, g = G();
  g.add(box(w + 3, .6, d + 5, 0xb5ada0, 0, .1, .8), tbox(w, 1.2, d, 'stone', 0xb9b0a2, 0, .9, 0), box(w - .3, 3, d - .3, wall, 0, 2.9, 0));
  const gl = new THREE.Mesh(new THREE.BoxGeometry(w - 1.6, 2.4, .2), M.win); gl.position.set(0, 2.5, d / 2 - .05); g.add(gl);
  for (let i = 0; i <= 8; i++) g.add(box(.16, 2.6, .3, 0x6b4a30, -w / 2 + .8 + i * (w - 1.6) / 8, 2.5, d / 2));
  g.add(at(gable(w, d + 1.5, 2.4, roof, 1.1), 0, 4.3, .5)); for (const s of [1, -1]) { const p = poly([[-d / 2 - .6, 0], [d / 2 + .6, 0], [0, 2]], .15, wall); p.rotation.y = Math.PI / 2; p.position.set(s * w / 2, 4.3, .5); g.add(p); }
  for (const x of [-w / 2 + .5, -w / 4, w / 4, w / 2 - .5]) g.add(tbox(.35, 4, .35, 'wood', 0x7b5437, x, 2.4, d / 2 + 2));
  g.add(plate(name, w * .5, 1, 0, 4.2, d / 2 + 2.2)); return g;
}
export function lamp(h = 3.6) { const b = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 8), M.lamp); b.position.y = h; return G(cyl(.05, .08, h, 0x39423f, 0, h / 2, 0, 8, M.metal), cyl(.3, .12, .12, 0x39423f, 0, h + .26, 0, 10, M.metal), b); }
export function bench() { return G(tbox(1.8, .1, .5, 'wood', 0x9a6c42, 0, .48, 0), tbox(1.8, .4, .07, 'wood', 0x9a6c42, 0, .85, -.24), box(.1, .48, .45, 0x4b4b48, -.7, .24, 0), box(.1, .48, .45, 0x4b4b48, .7, .24, 0)); }
export function fence(pts, yf, o = {}) { const { h = 1, step = 2, c = 0x8a6344, rails = 2, post = .07 } = o, g = G(); for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step)); for (let k = 0; k < n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n), x2 = lerp(ax, bx, (k + 1) / n), z2 = lerp(az, bz, (k + 1) / n), y = yf(x, z), y2 = yf(x2, z2); g.add(rod([x, y, z], [x, y + h, z], post, c, M.vc, post, 6)); for (let r = 1; r <= rails; r++) g.add(rod([x, y + h * r / rails * .93, z], [x2, y2 + h * r / rails * .93, z2], post * .6, c, M.vc, post * .6, 5)); } } return g; }
