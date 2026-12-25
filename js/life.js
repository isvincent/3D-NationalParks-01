// 人物、動物、載具與儀器
import { THREE, M, P, G, at, dyn, box, cyl, sph, rod, tube, lathe, poly, tbox, plate, mergeOne, tint, rng, lerp, bake, gable, canvas } from './kit.js';

const limb = (...parts) => { const m = new THREE.Mesh(mergeOne(G(...parts)), M.sm); m.castShadow = true; return m; };
const cap = (r, l, c, x, y, z, rx = 0, rz = 0) => P(new THREE.CapsuleGeometry(r, l, 4, 10), c, x, y, z, rx, 0, rz);

/* ---------- 人物 ---------- */
export function person(o = {}) {
  const { shirt = 0x3f6b8c, pants = 0x3a4250, skin = 0xd9a67f, hair = 0x1f1a18, hat, pack, h = 1.7, female = false, vest, skirt, prop, shoes = 0x2b2622 } = o;
  const g = dyn(G()), k = h / 1.7, hip = G(), A = {};
  g.scale.setScalar(k); g.add(hip); hip.position.y = .88;
  const t = [cap(.155, .3, vest || shirt, 0, .3, 0), sph(.16, pants, 0, .02, 0, 1.05, .75, .82), cyl(.055, .06, .12, skin, 0, .56, 0)];
  t[0].scale.set(1.12, 1, .74); if (vest) t.push(box(.05, .34, .02, 0xf2e6b8, -.09, .3, .118), box(.05, .34, .02, 0xf2e6b8, .09, .3, .118));
  t.push(box(.32, .045, .24, 0x2f241b, 0, .1, 0)); if (skirt) t.push(cyl(.16, .3, .5, skirt, 0, -.16, 0, 14));
  if (pack) t.push(P(new THREE.CapsuleGeometry(.15, .24, 4, 10), pack, 0, .32, -.2), box(.24, .1, .12, 0x333b3b, 0, .54, -.2), box(.04, .4, .02, 0x2b2f2f, -.1, .32, .125), box(.04, .4, .02, 0x2b2f2f, .1, .32, .125));
  A.torso = limb(...t); hip.add(A.torso);
  A.head = G(); A.head.position.y = .7;
  const hd = [sph(.115, skin, 0, 0, 0, .92, 1.1, 1), sph(.013, 0x1a1412, -.04, .015, .108), sph(.013, 0x1a1412, .04, .015, .108), sph(.017, skin, 0, -.015, .116), box(.035, .006, .008, 0x2a1d18, -.04, .042, .108), box(.035, .006, .008, 0x2a1d18, .04, .042, .108), box(.042, .009, .01, 0xa3524a, 0, -.055, .104), sph(.026, skin, -.108, 0, 0), sph(.026, skin, .108, 0, 0)];
  const hr = P(new THREE.SphereGeometry(.127, 16, 10, 0, 6.3, 0, 1.75), hair, 0, .022, -.012, -.28); hd.push(hr); if (female) hd.push(cap(.085, .16, hair, 0, -.1, -.075));
  if (hat === 'ranger') hd.push(cyl(.25, .25, .015, 0x9c8455, 0, .075, 0, 20), cyl(.1, .135, .12, 0x9c8455, 0, .13, 0, 16), cyl(.137, .137, .025, 0x4a3323, 0, .085, 0, 16));
  if (hat === 'cap') hd.push(P(new THREE.SphereGeometry(.135, 16, 8, 0, 6.3, 0, 1.45), o.hatc || 0xc2482e, 0, .03, 0), box(.16, .015, .12, o.hatc || 0xc2482e, 0, .05, .15));
  if (hat === 'bamboo') hd.push(P(new THREE.ConeGeometry(.3, .16, 20), 0xd9bf83, 0, .13, 0));
  if (hat === 'helmet') hd.push(P(new THREE.SphereGeometry(.148, 16, 8, 0, 6.3, 0, 1.6), o.hatc || 0x56613f, 0, .02, 0));
  if (hat === 'beanie') hd.push(P(new THREE.SphereGeometry(.137, 16, 8, 0, 6.3, 0, 1.5), o.hatc || 0x8a3a3a, 0, .02, 0), sph(.03, 0xf2ead8, 0, .16, 0));
  A.head.add(limb(...hd)); hip.add(A.head);
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
    const a = G(), f = G(); a.position.set(s * .205, .5, 0); f.position.y = -.27;
    a.add(limb(sph(.062, shirt, 0, 0, 0), cap(.05, .2, shirt, 0, -.13, 0))); f.add(limb(cap(.038, .19, o.short ? skin : shirt, 0, -.11, 0), sph(.043, skin, 0, -.255, 0, .8, 1.1, .7))); a.add(f); hip.add(a); A['a' + n] = a; A['f' + n] = f;
    const l = G(), q = G(); l.position.set(s * .09, 0, 0); q.position.y = -.42; l.add(limb(cap(.075, .3, pants, 0, -.2, 0))); q.add(limb(cap(.054, .3, o.shorts ? skin : pants, 0, -.19, 0), box(.09, .08, .24, shoes, 0, -.42, .045))); l.add(q); hip.add(l); A['l' + n] = l; A['s' + n] = q;
  }
  if (prop) { const p = PROPS[prop](); p.position.y = -.26; A.fR.add(p); }
  g.userData.p = A; g.userData.mode = 'idle'; g.userData.ph = Math.random() * 9; return g;
}
const PROPS = {
  pole: () => limb(rod([0, .35, .05], [0, -.62, .25], .014, 0x9aa3a6)),
  clip: () => limb(box(.22, .3, .02, 0x7d5a38, 0, 0, .06), box(.18, .24, .01, 0xf5f2e8, 0, 0, .075)),
  scope: () => limb(box(.13, .08, .14, 0x22282a, 0, 0, .06)),
  net: () => limb(rod([0, 0, 0], [0, .9, .5], .014, 0xb99a62), P(new THREE.ConeGeometry(.2, .4, 12, 1, true), 0xdfe8dc, 0, 1, .6, -1)),
  flag: () => limb(rod([0, 0, 0], [0, .8, .1], .012, 0xcfc6b2), box(.3, .2, .01, 0xd9772b, .15, .7, .1)),
  basket: () => limb(cyl(.16, .12, .16, 0xb98f52, 0, -.1, .08, 12)),
  oar: () => limb(rod([0, .7, 0], [0, -1.3, .1], .02, 0x9a7347), box(.14, .5, .02, 0x9a7347, 0, -1.4, .1)),
};
export function animPerson(g, t, dt, speak) {
  const A = g.userData.p, u = g.userData, s = Math.sin, p = t + u.ph; let m = speak ? 'talk' : u.mode;
  const set = (j, x, z = 0, y = 0) => { const r = A[j].rotation, k = Math.min(1, dt * 9); r.x += (x - r.x) * k; r.z += (z - r.z) * k; r.y += (y - r.y) * k; };
  let hy = .88;
  if (m === 'walk') { const w = p * 6.2 * (u.sp || 1), a = s(w); set('lL', -a * .55); set('lR', a * .55); set('sL', Math.max(0, s(w + 2.2)) * .9); set('sR', Math.max(0, s(w + 5.34)) * .9); set('aL', a * .5, -.08); set('aR', -a * .5, .08); set('fL', -.35); set('fR', -.35); hy += Math.abs(s(w)) * .025 - .02; set('head', 0, 0, s(p * .4) * .25); }
  else if (m === 'sit') { hy = .52; set('lL', -1.5, -.06); set('lR', -1.5, .06); set('sL', 1.45); set('sR', 1.45); set('aL', -.5, -.1); set('aR', -.5, .1); set('fL', -.7); set('fR', -.7); set('head', .05, 0, s(p * .5) * .35); }
  else if (m === 'paddle') { hy = .5; set('lL', -1.4, -.1); set('lR', -1.4, .1); set('sL', .7); set('sR', .7); const a = s(p * 2.4); set('aL', -1.1 + a * .5, .2); set('aR', -1.1 - a * .5, -.2); set('fL', -.7); set('fR', -.7); }
  else {
    set('lL', 0, -.03); set('lR', 0, .03); set('sL', .02); set('sR', .02);
    if (m === 'talk') { set('aR', -.95 + s(p * 3.1) * .3, .3); set('fR', -1 + s(p * 4.3) * .3); set('aL', -.2 + s(p * 1.7) * .1, -.12); set('fL', -.5); set('head', s(p * 5) * .05, s(p * 1.3) * .05, 0); }
    else if (m === 'wave') { set('aR', 0, 2.6); set('fR', 0, s(p * 9) * .5); set('aL', 0, -.1); set('head', -.05, 0, 0); }
    else if (m === 'scope') { set('aL', -1.45, .35); set('aR', -1.45, -.35); set('fL', -1.15); set('fR', -1.15); set('head', 0, 0, s(p * .4) * .2); }
    else if (m === 'work') { set('aL', -.9 + s(p * 3) * .3, .1); set('aR', -.9 + s(p * 3 + 1) * .3, -.1); set('fL', -.8); set('fR', -.8); set('head', .35, 0, 0); set('torso', .2); }
    else if (m === 'point') { set('aR', -1.45, -.15); set('fR', -.05); set('aL', 0, -.1); set('fL', -.2); set('head', 0, 0, s(p * .7) * .2); }
    else { set('aL', s(p * 1.1) * .05, -.09); set('aR', -s(p * 1.1) * .05, .09); set('fL', -.18); set('fR', -.18); set('head', 0, 0, s(p * .37) * .5); }
  }
  g.children[0].position.y += (hy - g.children[0].position.y) * Math.min(1, dt * 8); A.torso.scale.y = 1 + s(p * 1.9) * .008;
}
export const ROLE = {
  ranger: { shirt: 0x7a8450, pants: 0x4a4a38, hat: 'ranger', vest: 0x59683c },
  hiker: { shirt: 0xc8512f, pants: 0x34404a, pack: 0x2f6d7a, hat: 'cap', prop: 'pole' },
  hikerF: { shirt: 0x7a4f93, pants: 0x2f3440, pack: 0xd98a2e, female: true, hat: 'cap', hatc: 0xe7dcc4, h: 1.6, prop: 'pole' },
  student: { shirt: 0xf0eee6, pants: 0x27407a, pack: 0xb33a3a, h: 1.5, short: true },
  studentF: { shirt: 0xf0eee6, pants: 0x27407a, skirt: 0x27407a, female: true, h: 1.46, short: true },
  scientist: { shirt: 0xeef1f0, pants: 0x3b4650, prop: 'clip' },
  scientistF: { shirt: 0xeef1f0, pants: 0x3b4650, female: true, prop: 'clip', h: 1.62 },
  birder: { shirt: 0x5f6b45, pants: 0x4b4636, hat: 'cap', hatc: 0x4c5638, prop: 'scope' },
  tourist: { shirt: 0x2f93a8, pants: 0xb9a37c, short: true, shorts: true, hat: 'cap', hatc: 0xe8e2d0 },
  touristF: { shirt: 0xe7b13c, pants: 0xe8e2d5, skirt: 0xd9604a, female: true, short: true, shorts: true, h: 1.6 },
  elder: { shirt: 0x8a7a64, pants: 0x3b3a36, hair: 0xc9c6c0, h: 1.6 },
  elderF: { shirt: 0x9a5a6a, pants: 0x3c3a44, hair: 0xb8b4ae, female: true, h: 1.52, hat: 'bamboo' },
  fisher: { shirt: 0x3e6c82, pants: 0x2f3b40, hat: 'bamboo', skin: 0xb98058 },
  diver: { shirt: 0x1c2328, pants: 0x1c2328, pack: 0xe0b020, hair: 0x1c2328 },
  soldier: { shirt: 0x5f6b45, pants: 0x4f5a3a, hat: 'helmet' },
  porter: { shirt: 0x37705a, pants: 0x2f3034, pack: 0x7a3a2a, hat: 'beanie', skin: 0xb98058 },
  farmer: { shirt: 0x5b7f8f, pants: 0x3d4138, hat: 'bamboo', prop: 'basket', skin: 0xc08a62 },
  coast: { shirt: 0xe06a2b, pants: 0x1f2f45, hat: 'cap', hatc: 0x1f2f45 },
  kid: { shirt: 0xf0a52e, pants: 0x3a6fa0, short: true, shorts: true, h: 1.15 },
};

/* ---------- 四足動物 ---------- */
export function beast(o) {
  const { c = 0x7a5a3c, belly = c, L = 1.1, H = .75, R = .2, neck = .35, nk = .8, head = .13, muzzle = .12, ear = .09, tail = .15, leg = .045, horn, chest, foot = 0x2a2320, tailUp, s = 1 } = o;
  const g = dyn(G()), body = G(), hd = G(), legs = []; g.add(body);
  const b = [sph(1, c, 0, H + R * .2, 0, R, R * 1.08, L * .52), sph(R * .92, c, 0, H + R * .25, L * .3), sph(R * .95, c, 0, H + R * .25, -L * .3), sph(1, belly, 0, H - R * .15, 0, R * .8, R * .8, L * .4)];
  const nx = [0, H + R * .5 + neck * Math.sin(nk), L * .42 + neck * Math.cos(nk)]; b.push(rod([0, H + R * .2, L * .36], nx, R * .66, c, M.sm, head * .85, 10));
  if (chest) b.push(box(R * 1.1, .05, .03, 0xf2ead8, 0, H + R * .1, L * .5 + .06));
  const tl = tail > .3 ? tube([[0, H + R * .5, -L * .48], [0, H + (tailUp ? .4 : -.05), -L * .5 - tail * .6], [0, H + (tailUp ? .7 : -.3), -L * .5 - tail]], .035, c, M.sm, 8) : sph(tail * .5, belly, 0, H + R * .4, -L * .52); b.push(tl); body.add(limb(...b));
  hd.position.set(...nx); const hp = [sph(head, c, 0, 0, 0, .9, .95, 1.1), sph(head * .62, o.face || c, 0, -head * .25, head * .9 + muzzle * .4, .85, .8, 1 + muzzle * 3), sph(.02, 0x111111, 0, -head * .15, head * 1.5 + muzzle), sph(.017, 0x15100c, -head * .7, head * .2, head * .6), sph(.017, 0x15100c, head * .7, head * .2, head * .6)];
  for (const q of [-1, 1]) { hp.push(sph(ear, c, q * head * .85, head * .85, -head * .2, .5, 1, .35)); if (horn === 'antler') hp.push(rod([q * .06, .1, 0], [q * .24, .5, -.16], .02, 0x8b6b48, M.sm, .012), rod([q * .11, .22, -.04], [q * .15, .36, .16], .015, 0x8b6b48, M.sm, .007), rod([q * .21, .42, -.13], [q * .32, .6, -.02], .014, 0x8b6b48, M.sm, .006), rod([q * .24, .5, -.16], [q * .2, .68, -.28], .013, 0x8b6b48, M.sm, .006)); if (horn === 'goat') hp.push(rod([q * .05, .09, 0], [q * .08, .28, -.12], .025, 0x2c2622, M.sm, .008)); if (horn === 'cow') hp.push(tube([[q * .1, .1, 0], [q * .34, .16, -.05], [q * .42, .34, -.1]], .032, 0x3a332c, M.sm, 8)); }
  hd.add(limb(...hp)); body.add(hd);
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const l = G(), y = H - R * .2; l.position.set(x * R * .62, y, z * L * .34); l.add(limb(rod([0, .02, 0], [0, -y * .5, -z * .02], leg * 1.7, c, M.sm, leg), rod([0, -y * .5, -z * .02], [0, -y + .03, 0], leg, c, M.sm, leg * .85), sph(leg * 1.15, foot, 0, -y + leg * .7, .01, 1, .7, 1.3))); body.add(l); legs.push(l); }
  g.scale.setScalar(s); g.userData.b = { legs, hd, body }; g.userData.mode = 'graze'; g.userData.ph = Math.random() * 9; return g;
}
export function animBeast(g, t, dt) {
  const { legs, hd, body } = g.userData.b, m = g.userData.mode, p = t + g.userData.ph, k = Math.min(1, dt * 5);
  legs.forEach((l, i) => { const a = m === 'walk' ? Math.sin(p * 5 * (g.userData.sp || 1) + [0, 3.14, 3.14, 0][i]) * .45 : 0; l.rotation.x += (a - l.rotation.x) * k; });
  const down = m === 'graze' ? .5 + .55 * Math.sin(p * .35) : 0; hd.rotation.x += (Math.max(0, down) * .7 - hd.rotation.x) * k; hd.rotation.y = Math.sin(p * .6) * .3; body.position.y = m === 'walk' ? Math.abs(Math.sin(p * 5)) * .02 : 0;
}
export const BEAST = {
  sika: { c: 0xa8693a, belly: 0xd9b98a, L: 1.3, H: .85, R: .2, neck: .45, nk: 1, horn: 'antler', leg: .035 },
  sambar: { c: 0x5f4632, belly: 0x7a5c44, L: 1.6, H: 1.02, R: .27, neck: .5, nk: .95, horn: 'antler', leg: .045, tail: .25 },
  muntjac: { c: 0x9a5a30, belly: 0xd8b288, L: .8, H: .48, R: .14, neck: .24, nk: .9, head: .09, leg: .024, horn: 'goat' },
  serow: { c: 0x4e3a2b, belly: 0x7a5a3e, L: 1, H: .62, R: .2, neck: .28, nk: .9, horn: 'goat', leg: .04 },
  bear: { c: 0x1b1a1c, L: 1.35, H: .62, R: .34, neck: .2, nk: .45, head: .2, muzzle: .14, ear: .08, chest: true, leg: .09, face: 0x5a4a3c, tail: .1 },
  buffalo: { c: 0x4a4744, L: 1.9, H: .95, R: .42, neck: .35, nk: .35, head: .2, muzzle: .2, horn: 'cow', leg: .075, tail: .5, ear: .12 },
  cow: { c: 0xa8713f, L: 1.7, H: .9, R: .36, neck: .35, nk: .5, head: .17, muzzle: .18, horn: 'cow', leg: .065, tail: .5, ear: .11 },
  monkey: { c: 0x7d7264, belly: 0xb8a890, L: .5, H: .34, R: .115, neck: .1, nk: 1, head: .1, muzzle: .04, ear: .035, tail: .4, tailUp: true, leg: .03, face: 0xd9a590 },
  goat: { c: 0xe9e4d8, belly: 0xffffff, L: .8, H: .5, R: .18, neck: .22, nk: .9, horn: 'goat', leg: .032 },
  otter: { c: 0x5b4636, belly: 0xb8a48a, L: .75, H: .16, R: .1, neck: .14, nk: .5, head: .075, ear: .02, tail: .42, leg: .026 },
};

/* ---------- 鳥、魚、龜、蝶 ---------- */
export function wader(o = {}) { // 站立水鳥
  const { c = 0xf6f5ef, bill = 'spoon', bc = 0x22201e, leg = .42, lc = 0x2a2826, s = 1, mask, crest, tail = c } = o, g = dyn(G()), hd = G(), y = leg;
  const b = [sph(.17, c, 0, y + .15, 0, .8, .85, 1.55), P(new THREE.ConeGeometry(.1, .3, 8), tail, 0, y + .16, -.32, -1.45), rod([-.05, y + .05, 0], [-.05, 0, .02], .011, lc, M.sm), rod([.05, y + .05, 0], [.05, 0, .02], .011, lc, M.sm)];
  g.add(limb(...b)); hd.position.set(0, y + .22, .2); const n = o.neck ?? .3, top = [0, n, .06];
  const h = [tube([[0, -.05, -.06], [0, n * .4, .06], [0, n * .75, -.01], top], .035, c, M.sm, 10), sph(.055, c, ...top, 1, 1, 1.2)];
  if (mask) h.push(sph(.042, 0x1b1917, 0, n - .005, .105, .95, .9, 1)); if (crest) h.push(rod([0, n + .03, .02], [0, n - .02, -.16], .02, 0xe8cf7a, M.sm, .006)); h.push(sph(.009, 0xb02a20, -.045, n + .012, .09), sph(.009, 0xb02a20, .045, n + .012, .09));
  if (bill === 'spoon') h.push(box(.028, .016, .2, bc, 0, n - .015, .2), sph(.042, bc, 0, n - .02, .32, .95, .28, 1.4)); else h.push(P(new THREE.ConeGeometry(.013, o.bl || .2, 6), bc, 0, n - .01, .1 + (o.bl || .2) / 2, 1.6));
  hd.add(limb(...h)); g.add(hd); g.scale.setScalar(s); g.userData.w = hd; g.userData.feed = o.feed ?? true; g.userData.ph = Math.random() * 20; return g;
}
export function animWader(g, t) { const p = t + g.userData.ph, f = g.userData.feed && Math.sin(p * .3) > -.1; g.userData.w.rotation.x = lerp(g.userData.w.rotation.x, f ? 1.75 : 0, .06); g.userData.w.rotation.y = f ? Math.sin(p * 3) * .5 : Math.sin(p * .5) * .6; }
export function flyGeo(kind) { // aFlap：翅膀拍動量
  const v = [], c = [], f = []; const C = new THREE.Color();
  const tri = (a, b, d, col, fl) => { C.set(col); [a, b, d].forEach((p, i) => { v.push(...p); c.push(C.r, C.g, C.b); f.push(fl[i]); }); };
  if (kind === 'fish') { const q = [[0, .09, .1], [0, -.09, .1], [.035, 0, .08], [-.035, 0, .08], [0, 0, .26], [0, 0, -.2]]; for (const [a, b] of [[0, 2], [2, 1], [1, 3], [3, 0]]) { tri(q[a], q[b], q[4], 0xffffff, [0, 0, 0]); tri(q[b], q[a], q[5], 0xe8e8e8, [0, 0, .5]); } tri([0, 0, -.18], [0, .1, -.32], [0, -.1, -.32], 0xffffff, [.4, 1, 1]); }
  else if (kind === 'fly') { for (const s of [-1, 1]) { tri([0, 0, .1], [s * .2, 0, .17], [s * .17, 0, -.02], 0xffffff, [0, s, s]); tri([0, 0, -.02], [s * .17, 0, -.02], [s * .1, 0, -.16], 0xdadada, [0, s, s]); } tri([-.012, 0, .12], [.012, 0, .12], [0, 0, -.12], 0x1a1412, [0, 0, 0]); }
  else { for (const s of [-1, 1]) { tri([0, 0, .13], [s * .42, 0, .12], [0, 0, -.1], 0xffffff, [0, .5 * s, 0]); tri([s * .42, 0, .12], [s * .9, 0, -.04], [0, 0, -.1], 0xc9c9c9, [.5 * s, s, 0]); } const b = 0xf4f4f4; tri([-.06, 0, 0], [0, .06, 0], [0, 0, .4], b, [0, 0, 0]); tri([.06, 0, 0], [0, 0, .4], [0, .06, 0], b, [0, 0, 0]); tri([-.06, 0, 0], [0, 0, .4], [0, -.06, 0], b, [0, 0, 0]); tri([.06, 0, 0], [0, -.06, 0], [0, 0, .4], b, [0, 0, 0]); tri([-.06, 0, 0], [.06, 0, 0], [0, 0, -.36], b, [0, 0, 0]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(f, 1)); g.computeVertexNormals(); return g;
}
export function turtle() {
  const g = dyn(G()), b = [sph(.5, 0x5d6b3c, 0, .1, 0, .85, .38, 1.1), sph(.47, 0xd8cd9c, 0, .02, 0, .84, .28, 1.08), sph(.14, 0x7a7a4e, 0, .08, .62, .85, .8, 1.15), sph(.02, 0x111111, -.09, .12, .7), sph(.02, 0x111111, .09, .12, .7)];
  for (let i = 0; i < 9; i++) { const a = i * .7; b.push(sph(.1, i % 2 ? 0x74814a : 0x4c5a32, Math.cos(a) * .22, .235, Math.sin(a) * .3, 1, .35, 1)); }
  g.add(limb(...b)); const fl = []; for (const s of [-1, 1]) { const f = G(); f.position.set(s * .36, .05, .3); f.add(limb(sph(.3, 0x6f7a4a, s * .28, 0, -.08, 1.15, .13, .42))); g.add(f); fl.push(f); const r = limb(sph(.14, 0x6f7a4a, s * .36, .03, -.42, 1, .2, .8)); g.add(r); }
  g.userData.anim = (t) => { fl[0].rotation.z = Math.sin(t * 1.5) * .5; fl[1].rotation.z = -Math.sin(t * 1.5) * .5; }; return g;
}
export function shark() { const g = dyn(G()), tl = G(); g.add(limb(sph(.2, 0xb0a67c, 0, 0, 0, .8, .8, 3), sph(.18, 0xe8e2c8, 0, -.05, 0, .75, .7, 2.7), P(new THREE.ConeGeometry(.12, .3, 4), 0xa39a72, 0, .22, .05, -.3, 0, 0), P(new THREE.ConeGeometry(.1, .4, 4), 0xa39a72, .22, -.06, .2, 0, 0, -1.8), P(new THREE.ConeGeometry(.1, .4, 4), 0xa39a72, -.22, -.06, .2, 0, 0, 1.8))); tl.position.z = -.5; tl.add(limb(rod([0, 0, 0], [0, .02, -.35], .08, 0xb0a67c, M.sm, .03), P(new THREE.ConeGeometry(.07, .42, 4), 0xa39a72, 0, .16, -.45, -.7), P(new THREE.ConeGeometry(.05, .24, 4), 0xa39a72, 0, -.08, -.42, -2.4))); g.add(tl); g.userData.anim = (t) => { tl.rotation.y = Math.sin(t * 3) * .4; }; return g; }
export function salmon(s = 1) { const g = dyn(G()), tl = G(), b = [sph(.1, 0x8a8a5a, 0, 0, 0, .62, 1, 2.9), sph(.095, 0xe6dfc6, 0, -.02, .01, .6, .85, 2.75), sph(.012, 0x101010, -.05, .02, .22), sph(.012, 0x101010, .05, .02, .22), P(new THREE.ConeGeometry(.05, .1, 4), 0x9a9562, 0, .1, 0, -.4)]; for (let i = 0; i < 9; i++) for (const q of [-1, 1]) b.push(sph(.022, 0x4b5338, q * .056, .005, .17 - i * .045, .3, 1.3, .7)); g.add(limb(...b)); tl.position.z = -.26; tl.add(limb(sph(.05, 0x8a8a5a, 0, 0, -.02, .5, .8, 1.6), P(new THREE.ConeGeometry(.09, .16, 4), 0xa5985f, 0, 0, -.13, 1.57))); g.add(tl); g.scale.setScalar(s); g.userData.anim = (t) => { tl.rotation.y = Math.sin(t * 7) * .5; }; return g; }

/* ---------- 載具 ---------- */
function wheel(r, w, x, y, z) { const g = dyn(G()); g.position.set(x, y, z); const t = P(new THREE.CylinderGeometry(r, r, w, 18), 0x1c1c1d, 0, 0, 0, 0, 0, Math.PI / 2), h = P(new THREE.CylinderGeometry(r * .55, r * .55, w + .03, 10), 0xb7bcc0, 0, 0, 0, 0, 0, Math.PI / 2); g.add(limb(t, h, box(w + .05, r, .06, 0x8a8f94, 0, 0, 0))); return g; }
const winM = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.win); m.position.set(x, y, z); return m; };
export function bus(c = 0x2f7d5a, name = '台灣好行') {
  const g = dyn(G()), W = []; g.add(P(new THREE.BoxGeometry(2.4, 2.3, 8), c, 0, 1.7, 0), box(2.44, .5, 8.04, 0xf2efe4, 0, 1.25, 0), box(2.2, .25, 5, 0xdfe3e0, 0, 2.95, -.5), winM(2.44, .85, 6.8, 0, 2.2, -.2), winM(2.1, 1.25, .1, 0, 2.05, 4), winM(1.9, .8, .1, 0, 2.2, -4), box(.3, .2, .06, 0xfff4cc, -.85, .95, 4.02), box(.3, .2, .06, 0xfff4cc, .85, .95, 4.02), box(.25, .25, .06, 0xc62f22, -.95, 1, -4.02), box(.25, .25, .06, 0xc62f22, .95, 1, -4.02), box(2.3, .3, 7.7, 0x2b2d2e, 0, .55, 0), plate(name, 1.6, .32, 0, 2.86, 4.03, 0, { bg: '#111', fg: '#ffb54a', border: false }));
  for (const x of [-1.1, 1.1]) for (const z of [2.6, -2.5]) W.push(wheel(.48, .3, x, .48, z)); g.add(...W); bake(g); g.userData.wheels = W; return g;
}
export function car(c = 0xd8dadd, o = {}) {
  const g = dyn(G()), W = [], b = poly([[-2.1, .45], [2.1, .45], [2.15, .85], [1.5, 1], [.8, 1.5], [-1.2, 1.55], [-1.95, 1.05], [-2.15, .9]], 1.7, c, M.metal); b.rotation.y = -Math.PI / 2; g.add(b);
  const w = poly([[1.3, 1.02], [.74, 1.43], [-1.1, 1.47], [-1.7, 1.06]], 1.74, 0x16232b, M.metal); w.rotation.y = -Math.PI / 2; g.add(w, box(.4, .14, .05, 0xfff4cc, -.55, .78, 2.13), box(.4, .14, .05, 0xfff4cc, .55, .78, 2.13), box(.4, .14, .05, 0xc62f22, -.55, .85, -2.13), box(.4, .14, .05, 0xc62f22, .55, .85, -2.13));
  if (o.light) { g.add(box(1, .12, .25, 0xe89a1c, 0, 1.6, 0)); } for (const x of [-.8, .8]) for (const z of [1.3, -1.3]) W.push(wheel(.33, .22, x, .33, z)); g.add(...W); bake(g); g.userData.wheels = W; return g;
}
export function boat(kind = 'fish', c = 0x2f6fa3) {
  const g = dyn(G()), hull = (L, W, H, col) => { const n = 14, pos = [], idx = []; for (let i = 0; i <= n; i++) { const t = i / n, z = (t - .5) * L, w = W / 2 * Math.pow(Math.sin(Math.min(1, (1 - t) * 1.9 + .08) * Math.PI / 2), .8), y = H * (1 + .5 * t * t * t); pos.push(-w, y, z, -w * .62, 0, z, 0, -H * .35, z, w * .62, 0, z, w, y, z); } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = a + 5; idx.push(a, b, a + 1, b, b + 1, a + 1); } for (let k = 1; k < 4; k++) idx.push(0, k, k + 1); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); const m = P(q, col, 0, 0, 0, 0, 0, 0, M.hull ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide })); return m; };
  if (kind === 'fish') g.add(hull(9, 2.8, 1.1, c), box(2.3, .1, 7.4, 0xb08a5a, 0, .8, -.6), box(1.8, 1.7, 2.2, 0xf3f1ea, 0, 1.8, -1.6), winM(1.84, .5, 1.6, 0, 2.15, -1.45), box(2.1, .12, 2.6, c, 0, 2.7, -1.6), rod([0, 2.7, -1.6], [0, 5, -1.6], .05, 0xdad7cc), rod([0, 4, -1.6], [0, 2, 3], .03, 0xdad7cc), ...[-1, 0, 1].map(i => sph(.2, 0xe8642c, 1.25, .9, i * 1.1 + 1)), ...[-1, 0, 1].map(i => sph(.13, 0xfff0c2, 0, 3.3, i * .5 + 1, 1, 1, 1, M.lamp)));
  else if (kind === 'raft') { for (let i = 0; i < 9; i++) g.add(rod([(i - 4) * .3, .1, -3.4], [(i - 4) * .3, .1, 3], .15, 0xdfe5e2), rod([(i - 4) * .3, .1, 3], [(i - 4) * .3, .6, 4], .15, 0xdfe5e2)); for (const x of [-1.25, 1.25]) for (const z of [-2.6, 0, 2.4]) g.add(rod([x, .2, z], [x, 2.3, z], .045, 0xcfd6d6)); g.add(at(gable(2.7, 5.6, .35, 0x4f8f7a, .15, 'wood'), 0, 2.3, -.1), box(.4, .45, 4.4, 0xb58a58, -.8, .45, -.1), box(.4, .45, 4.4, 0xb58a58, .8, .45, -.1), box(.4, .8, .4, 0x33383a, 0, .6, -3.5)); }
  else if (kind === 'kayak') g.add(hull(4.2, .8, .3, c));
  else if (kind === 'ferry') g.add(hull(16, 4.6, 1.8, 0xf4f4f0), box(4.4, .35, 15, c, 0, 1.25, -.4), box(3.8, 2, 9.5, 0xf6f5f0, 0, 2.7, -1), winM(3.86, .9, 8.6, 0, 2.95, -1), box(3.2, 1.5, 4, 0xf6f5f0, 0, 4.4, .8), winM(3.26, .7, 3.4, 0, 4.6, .95), rod([0, 5.1, 0], [0, 7.4, 0], .06, 0xd8d8d4), box(1.5, .1, .4, 0xe9e9e4, 0, 6.6, 0));
  bake(g); g.userData.bob = Math.random() * 6; return g;
}
export function plane(c = 0x2f8f6a) { const g = dyn(G()), f = P(new THREE.CapsuleGeometry(1.35, 17, 8, 18), 0xf6f6f3, 0, 0, 0, Math.PI / 2); g.add(f, box(2.72, .3, 17, c, 0, -.1, -.4), box(27, .25, 2.2, 0xe7e9e8, 0, 1.4, 1.2), poly([[-11.5, 0], [-9, 0], [-9.4, 4.6], [-11, 4.6]], .3, c).rotateY(-Math.PI / 2), box(7.4, .18, 1.5, 0xe7e9e8, 0, 5.1, -10.1), winM(2.74, .35, 13, 0, .5, -.6), winM(1.7, .5, .8, 0, .75, 9), ...[-1, 1].flatMap(s => [P(new THREE.CapsuleGeometry(.55, 3, 6, 12), 0xf6f6f3, s * 4.4, 1, 2, Math.PI / 2), cyl(.4, .4, .3, 0x1c1c1d, s * 1.6, -2, -.4).rotateZ(1.57), rod([s * 1.5, -1, -.4], [s * 1.6, -2, -.4], .1, 0x888888)]), cyl(.32, .32, .25, 0x1c1c1d, 0, -2.05, 7.4).rotateZ(1.57), rod([0, -1, 7.4], [0, -2, 7.4], .09, 0x888888)); bake(g); const pr = [-1, 1].map(s => { const p = dyn(G()); p.position.set(s * 4.4, 1, 4.2); p.add(limb(sph(.25, 0x333333, 0, 0, 0), ...[0, 1, 2].map(i => { const b = box(.22, 3.6, .06, 0x2a2a2a, 0, 0, 0); b.rotation.z = i * 1.047; return b; }))); g.add(p); return p; }); g.userData.anim = (t) => pr.forEach(p => p.rotation.z = t * 24 * (g.userData.on ?? 1)); return g; }
export function tank() { const g = G(), c = 0x5b6541, d = 0x474f33; g.add(box(2.4, .8, 4.4, c, 0, 1.15, 0), box(2.3, .45, 2.4, c, 0, 1.75, -.7)); for (const s of [-1, 1]) { g.add(box(.42, .8, 4.6, 0x2c2d28, s * 1.2, .65, 0)); for (let i = 0; i < 5; i++) { const w = cyl(.36, .36, .5, d, s * 1.2, .45, -1.7 + i * .85, 14); w.rotation.z = 1.57; g.add(w); } } bake(g); const t = dyn(G()); t.position.set(0, 2, .1); t.add(cyl(.8, .95, .7, c, 0, .35, 0, 10), rod([0, .4, .7], [0, .5, 3], .09, d), cyl(.3, .3, .15, d, .25, .78, -.2)); bake(t); g.add(t); g.userData.turret = t; return dyn(g); }

/* ---------- 儀器與螢幕 ---------- */
export const SCREENS = [];
export function monitor(w, h, draw, x = 0, y = 0, z = 0, ry = 0, stand = true) { // 即時繪製的顯示器
  const c = canvas(384, Math.round(384 * h / w), () => {}), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .85, roughness: .3 })); scr.position.z = .075;
  const g = G(box(w + .16, h + .16, .12, 0x23282a, 0, 0, 0), scr); if (stand) g.add(box(.14, 1.2, .1, 0x3a4043, -w * .3, -h / 2 - .55, 0), box(.14, 1.2, .1, 0x3a4043, w * .3, -h / 2 - .55, 0)); at(g, x, y, z, ry); dyn(g); SCREENS.push({ g: c.getContext('2d'), w: c.width, h: c.height, t, draw, m: scr, last: 0 }); return g;
}
export function weatherStation() { // 風杯、風向標、百葉箱、太陽能板、雨量筒
  const g = G(), cup = dyn(G()), vane = dyn(G());
  g.add(cyl(.06, .08, 5, 0xc9ced0, 0, 2.5, 0, 10, M.metal), rod([-.9, 4.7, 0], [.9, 4.7, 0], .04, 0xc9ced0, M.metal), box(.9, .06, .6, 0x18305a, 0, 3.1, .35).rotateX(.7), box(.4, .5, .25, 0xe8e8e2, 0, 1.6, .15), cyl(.16, .16, .5, 0xd9dddd, 1.3, .9, .4, 16, M.metal), cyl(.03, .03, .7, 0x999999, 1.3, .35, .4));
  for (let i = 0; i < 6; i++) g.add(box(.8, .06, .7, 0xf5f4ee, -1.5, 1.25 + i * .13, 0)); g.add(box(.9, .06, .8, 0xf5f4ee, -1.5, 2.08, 0), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => rod([-1.5 + a * .36, 0, b * .3], [-1.5 + a * .36, 2.05, b * .3], .03, 0xf5f4ee)));
  bake(g); cup.position.set(-.9, 4.95, 0); cup.add(limb(...[0, 1, 2].flatMap(i => { const a = i * 2.094; return [rod([0, 0, 0], [Math.cos(a) * .35, 0, Math.sin(a) * .35], .014, 0x333333), sph(.09, 0x222222, Math.cos(a) * .37, 0, Math.sin(a) * .37)]; }))); vane.position.set(.9, 4.95, 0); vane.add(limb(rod([0, 0, -.4], [0, 0, .45], .018, 0x333333), box(.015, .22, .25, 0xc2482e, 0, 0, -.42), P(new THREE.ConeGeometry(.05, .14, 8), 0x333333, 0, 0, .5, 1.57))); g.add(cup, vane);
  g.userData.anim = (t, dt, w) => { cup.rotation.y += dt * (1 + w.wind * 1.3); vane.rotation.y += ((-w.dir * Math.PI / 180 + Math.PI + Math.sin(t * 1.7) * .12) - vane.rotation.y) * .05; }; return dyn(g);
}
export function telescope() { const g = G(cyl(.05, .3, .1, 0x4a5a5a, 0, .05, 0, 14, M.metal), cyl(.07, .07, 1.2, 0x4a5a5a, 0, .65, 0, 12, M.metal)), t = dyn(G()); bake(g); t.position.y = 1.38; t.add(limb(P(new THREE.CylinderGeometry(.09, .13, .75, 14), 0x3f7f86, 0, 0, .08, 1.57), box(.2, .16, .25, 0x2f3b3c, 0, 0, -.2))); g.add(t); g.userData.anim = (tt) => { t.rotation.y = Math.sin(tt * .3) * .7; t.rotation.x = Math.sin(tt * .23) * .1; }; return dyn(g); }
export function lighthouse(o = {}) { const { H = 14, r = 1.7, c = 0xf6f5ef, cap = 0x2d3133, oct } = o, g = G(), seg = oct ? 8 : 26, b = dyn(G()); g.add(P(new THREE.CylinderGeometry(r * .68, r, H, seg), c, 0, H / 2, 0), cyl(r * 1.02, r * .95, .25, cap, 0, H, 0, seg), cyl(r * .5, r * .5, .9, 0xe9e7de, 0, H + .5, 0, 18), cyl(r * .75, .06, 1, cap, 0, H + 2.7, 0, 18).rotateX(Math.PI), sph(.16, cap, 0, H + 3.3, 0), box(.9, 1.9, .2, 0x4c3626, 0, .95, r * .95)); const gl = new THREE.Mesh(new THREE.CylinderGeometry(r * .46, r * .46, 1.3, 18, 1, true), M.glass); gl.position.y = H + 1.55; g.add(gl); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.add(rod([Math.cos(a) * r, H + .1, Math.sin(a) * r], [Math.cos(a) * r, H + 1, Math.sin(a) * r], .025, cap)); } const rr = P(new THREE.TorusGeometry(r, .03, 6, 32), cap, 0, H + 1, 0, Math.PI / 2); g.add(rr); for (let y = H * .3; y < H * .9; y += H * .28) { const a = y; g.add(box(.5, .8, .2, 0x3a4a52, 0, y, r * (1 - .32 * y / H) + .02)); } bake(g);
  b.position.y = H + 1.55; const mt = new THREE.MeshBasicMaterial({ color: 0xfff0b8, vertexColors: true, transparent: true, opacity: .0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); for (const s of [0, Math.PI]) { const q = new THREE.CylinderGeometry(.12, 4.5, 60, 18, 1, true); q.translate(0, -30, 0); { const y = q.attributes.position, cc = new Float32Array(y.count * 3); for (let i = 0; i < y.count; i++) cc.fill(Math.pow(1 + y.getY(i) / 60, 1.5), i * 3, i * 3 + 3); q.setAttribute('color', new THREE.BufferAttribute(cc, 3)); } q.rotateX(-Math.PI / 2 + .02); const m = new THREE.Mesh(q, mt); m.rotation.y = s; b.add(m); } b.add(new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), M.lamp)); g.add(b); g.userData.anim = (t, dt, w) => { b.rotation.y = t * .7; mt.opacity = (.004 + w.night * .2) * (g.userData.on === false ? 0 : 1); }; g.userData.beam = b; return dyn(g); }
