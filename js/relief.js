// 立體地形模型：真實高程＋衛星影像（全臺灣與各園區）
import { THREE, U, G } from './kit.js';
import * as L from './life.js';
let META = null;
const meta = async () => META ||= await (await fetch('./assets/terrain/index.json')).json();
const SIZE = 100;
export class Relief {
  static async load(app, id, o = {}) {
    const m = (await meta())[id], [buf, img] = await Promise.all([fetch(`./assets/terrain/${id}.bin`).then(r => { if (!r.ok) throw Error('terrain ' + r.status); return r.arrayBuffer(); }), new THREE.TextureLoader().loadAsync(`./assets/terrain/${id}.jpg`)]);
    return new Relief(app, id, m, new Int16Array(buf), img, o);
  }
  constructor(app, id, m, data, img, o) {
    this.app = app; this.id = id; this.m = m; this.ex = o.ex || 6; this.k = SIZE / m.km / 1000 * this.ex; this.scene = new THREE.Scene(); this.home = o.home; this.ticks = [];
    const all = id === 'taiwan', n = m.n; this.n = n; this.d = new Float32Array(n * n); for (let i = 0; i < n * n; i++) this.d[i] = Math.max(-6000, Math.min(4000, data[i]));
    if (id === 'dongsha') img = this.atoll(img);
    const bg = all ? 0x0d2b38 : 0x142a2c; this.scene.background = new THREE.Color(bg); this.scene.fog = new THREE.Fog(bg, 130, 330);
    // 高程貼圖供著色器判斷海陸與等高線
    const hf = new Uint16Array(n * n); for (let i = 0; i < n * n; i++) hf[i] = THREE.DataUtils.toHalfFloat(this.d[i]); const hT = new THREE.DataTexture(hf, n, n, THREE.RedFormat, THREE.HalfFloatType); hT.minFilter = hT.magFilter = THREE.LinearFilter; hT.needsUpdate = true;
    const pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx = []; for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { const h = Math.max(0, this.d[q]); pos[q * 3] = (i / (n - 1) - .5) * SIZE; pos[q * 3 + 1] = h * this.k; pos[q * 3 + 2] = (j / (n - 1) - .5) * SIZE; uv[q * 2] = i / (n - 1); uv[q * 2 + 1] = 1 - j / (n - 1); if (i < n - 1 && j < n - 1) idx.push(q, q + n, q + 1, q + n, q + n + 1, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    img.colorSpace = THREE.SRGBColorSpace; img.anisotropy = 8; const mat = new THREE.MeshStandardMaterial({ map: img, roughness: .93 });
    const ci = all ? 0 : id === 'dongsha' ? 0 : ['taroko', 'sheipa', 'yushan'].includes(id) ? 500 : id === 'yangming' || id === 'kenting' ? 100 : 20;
    mat.onBeforeCompile = (s) => { s.uniforms.hT = { value: hT }; s.uniforms.uT = U.t; s.uniforms.cI = this.ci = { value: ci }; s.uniforms.edge = { value: all ? 1 : 0 }; s.uniforms.keep = { value: id === 'dongsha' ? 1 : 0 };
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D hT;uniform float cI,edge,uT,keep;').replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);float hh=texture2D(hT,vec2(vMapUv.x,1.-vMapUv.y)).r;vec3 ld=pow(tx.rgb,vec3(.74))*1.22;float lum=dot(ld,vec3(.3,.6,.1));ld=mix(vec3(lum),ld,1.22);
float dp=clamp(log(1.+max(0.,-hh))/8.6,0.,1.);vec3 se=mix(vec3(.045,.21,.25),vec3(.012,.075,.125),smoothstep(.1,.95,dp));float land=smoothstep(.2,1.4,hh);if(keep>.5){land=1.;ld=tx.rgb*.72;}vec3 cc=mix(se,ld,land);
if(cI>0.&&land>.5){float q=hh/cI,f=abs(fract(q-.5)-.5)/max(fwidth(q),1e-4);cc=mix(cc,vec3(1.,.96,.82),(1.-smoothstep(.4,1.3,f))*.13);}
if(edge>.5){float e=max(abs(vMapUv.x-.5),abs(vMapUv.y-.5));cc=mix(cc,vec3(.012,.075,.125),smoothstep(.40,.495,e));}diffuseColor.rgb*=cc;`); };
    this.mesh = new THREE.Mesh(g, mat); this.scene.add(this.mesh);
    if (all) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(.012, .075, .125), roughness: .93 })); sea.position.y = -.03; this.scene.add(sea); this.traffic(); }
    else this.skirt(n, pos);
    this.scene.add(new THREE.HemisphereLight(0xdfeefa, 0x6a7a66, 1.75)); const sun = new THREE.DirectionalLight(0xfff0d8, 2.9); sun.position.set(-70, 58, all ? 34 : 8); this.scene.add(sun);
    this.pins = G(); this.scene.add(this.pins);
  }
  atoll(img) { // 東沙：衛星影像水色不明顯，依文獻的直徑、寬度與島的位置繪製
    const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = '#0b3a5c'; g.fillRect(0, 0, S, S); const px = S / this.m.km, [ix, iz] = this.xz(116.7288, 20.7034), X = (ix / SIZE + .5) * S, Y = (iz / SIZE + .5) * S, cx = X + 12.2 * px, cy = Y, R = 12 * px;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, '#1c7f9d'); gr.addColorStop(.75, '#2a97aa'); gr.addColorStop(1, '#3db4b8'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); for (let i = 0; i < 160; i++) { const a = Math.random() * 6.28, r = Math.random() * R * .85; g.fillStyle = 'rgba(120,200,180,.28)'; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 + Math.random() * 6, 0, 7); g.fill(); }
    for (const [w, col] of [[3.4, 'rgba(60,170,180,.45)'], [2.3, '#58c0b6'], [1.5, '#a9ddc4'], [.5, '#e4f1dc']]) { g.strokeStyle = col; g.lineCap = 'round'; for (let a = -2.72; a < 2.72; a += .03) { g.lineWidth = w * px * (.8 + .3 * Math.sin(a * 7) * Math.sin(a * 3.1)); g.beginPath(); g.arc(cx, cy, R + Math.sin(a * 5) * 5, a, a + .034); g.stroke(); } }
    g.fillStyle = '#f3ecd2'; g.beginPath(); g.ellipse(X, Y, 1.55 * px, .62 * px, 0, 0, 7); g.fill(); g.fillStyle = '#4f7f45'; g.beginPath(); g.ellipse(X, Y, 1.35 * px, .44 * px, 0, 0, 7); g.fill(); g.fillStyle = '#5fc6bd'; g.beginPath(); g.ellipse(X - .7 * px, Y, .62 * px, .2 * px, 0, 0, 7); g.fill(); for (let i = 0; i < this.d.length; i++) this.d[i] = 0; img.dispose(); return new THREE.CanvasTexture(c);
  }
  skirt(n, p) { const v = [], id = [], B = -3.2; const e = [[...Array(n).keys()], [...Array(n).keys()].map(i => (n - 1) * n + n - 1 - i), [...Array(n).keys()].map(i => (n - 1 - i) * n), [...Array(n).keys()].map(i => i * n + n - 1)]; for (const l of e) { const o = v.length / 3; l.forEach((q, i) => { v.push(p[q * 3], p[q * 3 + 1], p[q * 3 + 2], p[q * 3], B, p[q * 3 + 2]); if (i) { const a = o + i * 2; id.push(a - 2, a, a - 1, a - 1, a, a + 1); } }); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals(); this.scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x5b4a38, roughness: 1, side: THREE.DoubleSide }))); const f = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1b3334, roughness: 1 })); f.position.y = B; this.scene.add(f); }
  traffic() { // 環島飛行的客機與海上船隻
    const p = L.plane(); p.scale.multiplyScalar(.09); this.scene.add(p); const b = L.boat('fish', 0xc8512f); b.scale.multiplyScalar(.2); this.scene.add(b); this.ticks.push((t) => { const a = t * .045; p.position.set(16 + Math.cos(a) * 25, 11, 2 + Math.sin(a) * 40); p.rotation.y = Math.atan2(-Math.sin(a) * 25, Math.cos(a) * 40); const q = t * .03; b.position.set(-6 + Math.sin(q) * 6, .02, 6 + Math.cos(q) * 14); b.rotation.y = Math.atan2(Math.cos(q) * 6, -Math.sin(q) * 14); });
  }
  xz(lon, lat) { const { lon: a, lat: b, km } = this.m; return [(lon - a) * 111.32 * Math.cos(b * Math.PI / 180) / km * SIZE, -(lat - b) * 110.8 / km * SIZE]; }
  H(x, z) { const n = this.n, u = Math.min(n - 1.001, Math.max(0, (x / SIZE + .5) * (n - 1))), v = Math.min(n - 1.001, Math.max(0, (z / SIZE + .5) * (n - 1))), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, d = this.d, q = j * n + i; return Math.max(0, (d[q] * (1 - a) + d[q + 1] * a) * (1 - b) + (d[q + n] * (1 - a) + d[q + n + 1] * a) * b) * this.k; }
  pin(lon, lat, color, h = 4) { // 旗標
    let [x, z] = this.xz(lon, lat); const far = Math.abs(x) > 50 || Math.abs(z) > 50; x = far ? -26 : x; z = far ? 36 : z; /* 東沙在圖幅外，改放在西南角示意 */ const y = this.H(x, z), g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, roughness: .4, emissive: color, emissiveIntensity: .35 }); const rod = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, h, 6), new THREE.MeshStandardMaterial({ color: 0xf5f0e0 })); rod.position.y = h / 2; const ball = new THREE.Mesh(new THREE.OctahedronGeometry(.62), m); ball.position.y = h; const ring = new THREE.Mesh(new THREE.RingGeometry(.7, .95, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, depthWrite: false })); ring.position.y = .12; g.add(rod, ball, ring); g.position.set(x, y, z); this.pins.add(g); const p = { g, ball, ring, top: new THREE.Vector3(x, y + h + .9, z), at: new THREE.Vector3(x, y, z), on: false }; this.ticks.push((t) => { ball.rotation.y = t * 1.2; const s = p.on ? 1.5 + Math.sin(t * 4) * .25 : 1; ball.scale.setScalar(s); ring.scale.setScalar(p.on ? 1.4 + (t * .8 % 1) * 1.6 : 1); ring.material.opacity = p.on ? 1 - (t * .8 % 1) : .8; }); return p;
  }
  update(t, dt) { for (const f of this.ticks) f(t, dt); }
  dispose() { this.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose?.(); } }); }
}
