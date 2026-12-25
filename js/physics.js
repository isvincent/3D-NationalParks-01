// Rapier 物理：可拖曳、可拋擲、會浮在水面的物品
import { THREE } from './kit.js';
let R = null, ready = null;
const load = () => ready ||= import('../lib/rapier.mjs').then(async (m) => { R = m.default?.World ? m.default : m; await R.init(); return R; });
export class Physics {
  constructor(app, stage) { this.app = app; this.stage = stage; this.items = []; this.grab = null; this.acc = 0; if (stage.toys.length) load().then(() => { if (!this.dead) this.build(); }).catch(e => console.warn('物理引擎無法載入', e)); }
  build() {
    const s = this.stage, w = this.world = new R.World({ x: 0, y: -9.8, z: 0 });
    const done = []; for (const t of s.toys) { const [x, , z] = t.home; if (done.some(d => Math.hypot(d[0] - x, d[1] - z) < 6)) continue; done.push([x, z]); const n = 32, q = 1, v = [], id = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const px = x + (i - n / 2) * q, pz = z + (j - n / 2) * q; v.push(px, s.H(px, pz), pz); if (i < n && j < n) { const a = j * (n + 1) + i, b = a + n + 1; id.push(a, b, a + 1, b, b + 1, a + 1); } } w.createCollider(R.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(id)).setFriction(.8)); }
    for (const [x, y, z, a, b, c, ry] of s.solids) w.createCollider(R.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }));
    for (const t of s.toys) { const [x, y, z] = t.home, b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinearDamping(.25).setAngularDamping(.6)); const c = t.shape[0] === 'ball' ? R.ColliderDesc.ball(t.shape[1]) : t.shape[0] === 'cyl' ? R.ColliderDesc.cylinder(t.shape[1], t.shape[2]) : R.ColliderDesc.cuboid(t.shape[1], t.shape[2], t.shape[3]); w.createCollider(c.setMass(t.mass).setRestitution(t.shape[0] === 'ball' ? .55 : .15).setFriction(.7), b); t.body = b; this.items.push(t); }
  }
  start(t, ray, hit) { if (!t.body) return false; this.grab = { t, d: hit.distance, ray }; t.body.wakeUp(); t.body.setGravityScale(0, true); return true; }
  move(ray) { if (this.grab) this.grab.ray = ray; }
  end() { if (this.grab) { this.grab.t.body.setGravityScale(1, true); this.grab = null; } }
  reset() { for (const t of this.items) { t.body.setTranslation({ x: t.home[0], y: t.home[1] + .3, z: t.home[2] }, true); t.body.setLinvel({ x: 0, y: 0, z: 0 }, true); t.body.setAngvel({ x: 0, y: 0, z: 0 }, true); t.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); } }
  step(dt) {
    if (!this.world) return; this.acc = Math.min(this.acc + dt, .1);
    while (this.acc >= 1 / 60) { this.acc -= 1 / 60;
      if (this.grab) { const { t, d, ray } = this.grab, p = ray.origin.clone().addScaledVector(ray.direction, d), g = this.stage.H(p.x, p.z) + .5; p.y = Math.max(p.y, g); const b = t.body.translation(); let v = new THREE.Vector3(p.x - b.x, p.y - b.y, p.z - b.z).multiplyScalar(10); if (v.length() > 16) v.setLength(16); t.body.setLinvel(v, true); }
      if (this.stage.def.sea) for (const t of this.items) { const p = t.body.translation(); if (p.y < .1 && this.stage.H(p.x, p.z) < 0) { const v = t.body.linvel(), k = Math.min(1, (.1 - p.y) * 2.2); t.body.applyImpulse({ x: -v.x * .03 * t.mass, y: (9.8 * 1.75 * k - v.y * 2.2) * t.mass / 60, z: -v.z * .03 * t.mass }, true); } }
      this.world.step(); }
    for (const t of this.items) { const p = t.body.translation(), q = t.body.rotation(); if (p.y < -40) { t.body.setTranslation({ x: t.home[0], y: t.home[1] + 1, z: t.home[2] }, true); t.body.setLinvel({ x: 0, y: 0, z: 0 }, true); } t.mesh.position.set(p.x, p.y, p.z); t.mesh.quaternion.set(q.x, q.y, q.z, q.w); }
  }
  dispose() { this.dead = true; this.world?.free(); this.world = null; }
}
