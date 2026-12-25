// 場景舞台：天空、光線、地形、水面、天氣、粒子、動物群與互動登錄
import { THREE, U, M, G, textures, setNight, clamp, lerp, ss, fbm, noise, plant, bake, rng, ribbon, dyn, segDist } from './kit.js';
import * as L from './life.js';

/* ---------- 天空與時間 ---------- */
const KEY = [ // 時、天頂、地平線、日光色、日光強度、天光強度、夜
  [0, 0x070d1f, 0x15223c, 0x8fa8d8, .55, .34, 1], [4.6, 0x0b1430, 0x27324f, 0x8fa8d8, .5, .34, 1], [5.6, 0x31527f, 0xf0a878, 0xffa066, 1.1, .6, .55], [6.6, 0x4f83bd, 0xf6d3ab, 0xffd2a0, 2.3, .9, .08], [9, 0x2f74c4, 0xa8d0ec, 0xfff1dc, 3.3, 1.05, 0], [13, 0x2a6cc0, 0xa4cdec, 0xfffaf0, 3.6, 1.1, 0], [16, 0x3578c2, 0xb0d0e4, 0xffe6bd, 3, 1, 0], [17.4, 0x47689c, 0xf4b981, 0xffb06a, 2, .8, .1], [18.3, 0x2c3f6e, 0xe8825a, 0xff7f4c, .9, .55, .55], [19.3, 0x101a36, 0x3a3f5e, 0x8fa8d8, .5, .36, 1], [24, 0x070d1f, 0x15223c, 0x8fa8d8, .55, .34, 1]];
const SKYF = `varying vec3 vD;uniform vec3 top,hor,sunC,sunD;uniform float night,cloud,uT;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.04+7.3;a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(hor,top,pow(y,.4));float sd=max(dot(d,sunD),0.);c+=sunC*(pow(sd,900.)*(night>.6?1.6:9.)+pow(sd,26.)*.2*(1.-night*.8)+pow(sd,5.)*.07*(1.-night));
if(night>.05){vec2 s=vec2(atan(d.z,d.x)*60.,d.y*90.);vec2 id=floor(s);float r=h(id);float st=step(.965,r)*smoothstep(.45,.0,length(fract(s)-.5-.3*(vec2(h(id+3.),h(id+9.))-.5)));c+=st*night*smoothstep(.03,.3,d.y)*(.6+.4*sin(uT*2.+r*90.));}
if(d.y>.015){vec2 q=d.xz/(d.y+.11)*1.25+uT*.006;float f=fb(q),f2=fb(q+vec2(.18,.12));float a=smoothstep(1.-cloud*.95,1.28-cloud*.72,f+.28)*smoothstep(.015,.22,d.y);vec3 cc=mix(mix(hor,vec3(1.),.62)*(1.-night*.86),mix(top,hor,.5)*.8,clamp((f2-f)*2.6+.35,0.,1.));cc+=sunC*pow(sd,8.)*.18*(1.-night);c=mix(c,cc,a*.92);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export class Env {
  constructor(app) {
    this.app = app; this.hour = 9.5; this.weather = 'clear'; this.w = { wind: 3, dir: 45, night: 0 };
    this.u = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(0, 1, 0) }, night: U.night, cloud: { value: .45 }, uT: U.t };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKYF }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .06;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x556044, 1); this.fog = new THREE.Fog(0xffffff, 80, 420);
    this.group = new THREE.Group(); this.group.add(this.dome, this.sun, this.sun.target, this.hemi);
    this.pm = new THREE.PMREMGenerator(app.renderer); this.skyScene = new THREE.Scene(); this.fogMul = 1; this.precip = null; this.envT = 0;
  }
  attach(scene, o = {}) { this.scene = scene; this.range = o.fog || [90, 420]; this.shadowR = o.shadow || 46; this.hemiK = o.hemi || 1; scene.add(this.group); scene.fog = this.fog; this.apply(true); }
  setHour(h) { this.hour = ((h % 24) + 24) % 24; this.apply(); }
  setWeather(w) { this.weather = w; this.apply(); this.makePrecip(); }
  apply(now) {
    const h = this.hour; let i = 0; while (i < KEY.length - 2 && h > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0])), c = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), t), W = this.weather;
    const grey = { clear: 0, cloud: .45, fog: .6, rain: .8, snow: .7, wind: .15 }[W], night = lerp(a[6], b[6], t), g = new THREE.Color(0x9aa4ab).multiplyScalar(1 - night * .85);
    this.u.top.value.copy(c(a[1], b[1])).lerp(g.clone().multiplyScalar(.75), grey); this.u.hor.value.copy(c(a[2], b[2])).lerp(g, grey); this.u.sunC.value.copy(c(a[3], b[3])).multiplyScalar(1 - grey * .9); this.u.cloud.value = { clear: .46, cloud: .75, fog: .85, rain: .98, snow: .95, wind: .62 }[W];
    const day = night < .6, el = day ? Math.sin((h - 5.4) / 13.4 * Math.PI) : .62, az = day ? lerp(1.35, -1.35, (h - 5.4) / 13.4) : .7; const e = Math.max(.09, el) * 1.12; this.u.sunD.value.set(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e) * .75 + .25).normalize();
    this.sun.color.copy(c(a[3], b[3])); this.sun.intensity = lerp(a[4], b[4], t) * (1 - grey * .72); this.hemi.color.copy(this.u.hor.value).lerp(new THREE.Color(1, 1, 1), .35); this.hemi.groundColor.set(0x5d6248); this.hemi.intensity = lerp(a[5], b[5], t) * (1 + grey * .35) * (this.hemiK || 1);
    this.fog.color.copy(this.u.hor.value); const k = { clear: 1, cloud: .85, fog: .2, rain: .5, snow: .42, wind: .9 }[W]; if (this.range) { this.fog.near = this.range[0] * k; this.fog.far = this.range[1] * k; }
    this.w.night = night; setNight(night); U.wind.value = { clear: 1, cloud: 1.2, fog: .4, rain: 2, snow: 1.1, wind: 3.4 }[W]; this.w.wind = { clear: 3, cloud: 4.5, fog: 1, rain: 7, snow: 4, wind: 15 }[W]; if (now) this.bakeEnv(); else this.envT = .25;
  }
  bakeEnv() { if (!this.scene) return; this.skyScene.add(this.dome); const rt = this.pm.fromScene(this.skyScene, .02, 1, 1000); this.group.add(this.dome); this.scene.environment = rt.texture; this.scene.environmentIntensity = .42; this.rt?.dispose(); this.rt = rt; }
  makePrecip() {
    if (this.precip) { this.precip.removeFromParent(); this.precip.geometry.dispose(); this.precip = null; } const s = this.weather === 'snow', r = this.weather === 'rain'; if (!s && !r) return;
    const n = this.app.low ? 1800 : 4200, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.precip = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.t, c: { value: new THREE.Vector3() }, s: { value: s ? 1 : 0 } }, vertexShader: 'uniform float uT,s;uniform vec3 c;varying float a;void main(){vec3 b=vec3(50.,34.,50.);vec3 p=position*b;p.y-=uT*mix(34.,3.2,s)*(.8+position.x*.4);p.x+=mix(uT*3.,sin(uT+position.z*40.)*1.5,s);p=mod(p-c,b)-b*.5+c;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(mix(110.,46.,s)*(.6+position.y)/-v.z,40.);a=smoothstep(25.,8.,-v.z);}', fragmentShader: 'uniform float s;varying float a;void main(){vec2 q=gl_PointCoord-.5;float k=mix(smoothstep(.035,.0,abs(q.x+q.y*.08))*smoothstep(.5,.1,abs(q.y))*.42,smoothstep(.5,.1,length(q))*.9,s);gl_FragColor=vec4(vec3(.86,.92,.98),k*a);}' })); this.precip.renderOrder = 20; this.scene.add(this.precip);
  }
  update(dt, cam, tgt) {
    if (this.envT > 0 && (this.envT -= dt) <= 0) this.bakeEnv();
    this.dome.position.copy(cam.position); const d = this.u.sunD.value, r = this.shadowR * clamp(cam.position.distanceTo(tgt) / 38, .55, 2.6), sc = this.sun.shadow.camera, st = r / 512; const T = this.sun.target.position; T.set(Math.round(tgt.x / st) * st, Math.round(tgt.y / st) * st, Math.round(tgt.z / st) * st); this.sun.position.copy(T).addScaledVector(d, 160);
    if (Math.abs(sc.right - r) > r * .08) { sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.near = 1; sc.far = 340; sc.updateProjectionMatrix(); } if (this.precip) { this.precip.material.uniforms.c.value.copy(cam.position); this.precip.visible = cam.position.y > 0 || !this.stage?.def.sea; }
  }
}

/* ---------- 水面 ---------- */
const WAVE = 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float wv(vec2 p,float t){return nn(p*.55+vec2(t*.35,t*.2))*.5+nn(p*1.3-vec2(t*.5,-t*.3))*.28+nn(p*3.1+vec2(t*.6,-t*.7))*.14+nn(p*7.+t)*.06;}';
function waterMat(env, o) {
  return new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: o.depthWrite ?? true, uniforms: { uT: U.t, sunD: env.u.sunD, sunC: env.u.sunC, hor: env.u.hor, top: env.u.top, night: U.night, deep: { value: new THREE.Color(o.deep ?? 0x0c4a68) }, shal: { value: new THREE.Color(o.shal ?? 0x3fb6ae) }, hm: { value: o.hm || null }, hs: { value: o.hs || 0 }, amp: { value: o.amp ?? 1 }, flow: { value: o.flow || 0 }, white: { value: o.white || 0 }, fn: { value: 0 }, ff: { value: 0 }, fc: { value: env.fog.color }, fk: { value: o.foam ?? 1 }, md: { value: o.maxDepth || 9 }, oa: { value: o.alpha ?? .93 } },
    vertexShader: `uniform float uT,amp;varying vec3 vW;varying vec2 vU;varying float vF;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);w.y+=amp*(sin(w.x*.16+uT*.9)*.09+sin(w.z*.21+uT*1.1+w.x*.05)*.08);vW=w.xyz;vec4 v=viewMatrix*w;vF=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform float uT,hs,flow,white,night,fn,ff,md,oa,amp,fk;uniform vec3 sunD,sunC,hor,top,deep,shal,fc;uniform sampler2D hm;varying vec3 vW;varying vec2 vU;varying float vF;${WAVE}
void main(){vec2 p=vW.xz;float t=uT;if(flow>0.){p=vec2(vU.x*3.5,vU.y*3.2-uT*flow);t=uT*.4;}float e=.12;float a=wv(p,t);vec2 g=vec2(wv(p+vec2(e,0.),t)-a,wv(p+vec2(0.,e),t)-a)/e;float fd=1./(1.+vF*.012);vec3 N=normalize(vec3(-g.x*.34*fd,1.,-g.y*.34*fd));vec3 V=normalize(cameraPosition-vW);bool und=V.y<0.;if(und)N=-N;
float dep=md;if(hs>0.){vec2 q=vW.xz/hs*.5+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)dep=max(0.,-texture2D(hm,q).r);}float k=smoothstep(0.,md,dep);vec3 day=mix(shal,deep,k)*(1.-night*.82);
float fr=.03+.75*pow(1.-max(dot(N,V),0.),4.5);vec3 R=reflect(-V,N);vec3 sky=mix(hor,top,pow(max(R.y,0.),.5));vec3 c=mix(day*(.55+.5*max(dot(N,sunD),0.)),sky,fr);c+=sunC*pow(max(dot(normalize(sunD+V),N),0.),260.)*2.6*(1.-night*.6);
float foam=0.;if(hs>0.){float w=sin(dep*3.4-uT*1.25+a*5.);foam=smoothstep(1.3*fk,.0,dep)*smoothstep(.15,.9,w*.5+.5+(1.-dep)*.25)*smoothstep(.32,.62,nn(p*2.4+uT*.3)+.2);foam+=smoothstep(.72,.8,a)*.16*amp;}
if(white>0.){float s=nn(vec2(vU.x*13.,vU.y*7.-uT*flow*2.2))*.6+nn(vec2(vU.x*31.,vU.y*15.-uT*flow*3.4))*.4;foam=max(foam,smoothstep(1.-white,1.35-white*.7,s+.2));}
c=mix(c,vec3(.95,.98,1.)*(1.-night*.75),clamp(foam,0.,1.)*.88);float al=mix(.5,oa,smoothstep(0.,md*.55,dep));al=max(al,max(fr,foam));if(und){c=mix(shal,vec3(.85,1.,1.),.35+.4*pow(max(dot(-V,sunD),0.),6.))*(1.-night*.8);al=.75;}
float fg=smoothstep(fn,ff,vF);c=mix(c,fc,fg);gl_FragColor=vec4(c,mix(al,1.,fg));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
}

/* ---------- 舞台 ---------- */
export class Stage {
  constructor(app, env, def) {
    this.app = app; this.env = env; this.def = def; this.H = def.H; this.scene = new THREE.Scene(); this.root = G(); this.scene.add(this.root); env.stage = this;
    this.ticks = []; this.people = []; this.beasts = []; this.waders = []; this.hots = []; this.toys = []; this.solids = []; this.waters = []; this.floats = []; this.spots = []; this.stat = G(); this.root.add(this.stat); this.r = rng(def.seed || 7);
    this.pickers = []; this.pm = new THREE.MeshBasicMaterial({ visible: false });
    this.terrain(def); if (def.sea) this.sea(def.sea); this.veg = []; this.noveg = []; def.build(this, L); this.growAll(); bake(this.stat); env.attach(this.scene, { fog: def.fog, shadow: def.shadow, hemi: def.hemi }); env.w.dir = def.windDir ?? 45;
    L.SCREENS.forEach(s => s.last = 0);
  }
  terrain(d) {
    const n = d.seg || (this.app.low ? 170 : 240), R = d.R || 300, C = d.core || 90, pos = new Float32Array((n + 1) ** 2 * 3), col = new Float32Array(pos.length), uv = new Float32Array((n + 1) ** 2 * 2), idx = [], c = new THREE.Color();
    const w = (u) => Math.sign(u) * (Math.abs(u) * C + (R - C) * Math.pow(Math.abs(u), 3.6)); let k = 0;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) { const x = w(i / n * 2 - 1), z = w(j / n * 2 - 1), h = this.H(x, z), e = .7, sl = Math.hypot(this.H(x + e, z) - this.H(x - e, z), this.H(x, z + e) - this.H(x, z - e)) / (2 * e); pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; d.color(x, z, h, sl, c); const g = .86 + .28 * fbm(x * .35, z * .35, 3); c.multiplyScalar(g); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 5; uv[k * 2 + 1] = z / 5; if (i < n && j < n) { const a = k, b = k + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, map: textures().noise, bumpMap: textures().noise, bumpScale: 1.6 });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec3 tA=texture2D(map,vMapUv).rgb,tB=texture2D(map,vMapUv*.17+.3).rgb,tC=texture2D(map,vMapUv*3.7).rgb;diffuseColor.rgb*=.42+(tA*.45+tB*.45+tC*.3)*1.02;'); };
    this.ground = new THREE.Mesh(g, m); this.ground.receiveShadow = true; this.ground.castShadow = true; this.root.add(this.ground);
  }
  hmap(R) { const n = 256, a = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = this.H((i / (n - 1) * 2 - 1) * R, (j / (n - 1) * 2 - 1) * R); const ha = new Uint16Array(n * n); for (let i = 0; i < a.length; i++) ha[i] = THREE.DataUtils.toHalfFloat(clamp(a[i], -100, 100)); const t = new THREE.DataTexture(ha, n, n, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
  sea(o) { const R = o.R || 130, m = waterMat(this.env, { ...o, hm: this.hmap(R), hs: R }), q = new THREE.Mesh(new THREE.PlaneGeometry(1700, 1700, 180, 180).rotateX(-Math.PI / 2), m); q.position.y = o.y || 0; q.renderOrder = 5; this.root.add(q); this.waters.push(m); this.seaMesh = q; }
  pond(x, z, rx, rz, y, o = {}) { const g = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2); const m = waterMat(this.env, { amp: 0, deep: 0x1c4a4a, shal: 0x4e8a7c, maxDepth: 1, ...o }); const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.scale.set(rx, 1, rz); q.renderOrder = 5; this.root.add(q); this.waters.push(m); return q; }
  river(pts, w, yf, o = {}) { const r = ribbon(pts, w, (x, z) => yf(x, z), 0xffffff, undefined, o.seg || 90, 0); const m = waterMat(this.env, { amp: 0, flow: 1, white: .28, deep: 0x2c6a70, shal: 0x6fb8ae, maxDepth: 1, ...o }); r.material = m; const uv = r.geometry.attributes.uv; r.renderOrder = 5; r.receiveShadow = false; this.root.add(r); this.waters.push(m); return r; }
  fall(x, y0, y1, z, w, ry = 0, out = 1) { const n = 14, g = new THREE.PlaneGeometry(w, 1, 5, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = .5 - p.getY(i); p.setXYZ(i, p.getX(i) * (1 + t * .25), lerp(y0, y1, t * t * .5 + t * .5), out * Math.sqrt(t)); } g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, (1 - u.getY(i)) * Math.abs(y0 - y1) * .3); const m = waterMat(this.env, { amp: 0, flow: 2.4, white: .85, maxDepth: 1, deep: 0x8fc0c4, shal: 0xb8dcdc, depthWrite: false }); const q = new THREE.Mesh(g, m); q.position.set(x, 0, z); q.rotation.y = ry; q.renderOrder = 6; this.root.add(q); this.waters.push(m); this.steam(x + Math.sin(ry) * out, y1, z + Math.cos(ry) * out, { n: 18, h: w * .7, r: w * .6, op: .22, s: w * .7 }); return q; }
  steam(x, y, z, o = {}) { // 蒸氣、雲霧、水花、煙
    const { n = 40, h = 7, r = 1, op = .42, c = 0xffffff, s = 3, sp = .22, drift = 1.6 } = o, p = new Float32Array(n * 3), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const q = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r; p[i * 3] = Math.cos(q) * d; p[i * 3 + 1] = 0; p[i * 3 + 2] = Math.sin(q) * d; a[i * 2] = Math.random(); a[i * 2 + 1] = .6 + Math.random() * .8; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 2)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h / 2, 0), h + r + s);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.t, W: U.wind, map: { value: textures().puff }, h: { value: h }, s: { value: s }, op: { value: op }, sp: { value: sp }, d: { value: drift }, c: { value: new THREE.Color(c) }, hor: this.env.u.hor, pr: { value: innerHeight * .9 }, night: U.night }, vertexShader: 'attribute vec2 a;uniform float uT,h,s,sp,d,pr,W;varying float v;void main(){float l=fract(uT*sp*a.y+a.x);vec3 p=position*(1.+l*1.3);p.y+=l*h*a.y;p.x+=l*l*d*min(W,2.);p.z+=sin(l*5.+a.x*20.)*.3;v=smoothstep(0.,.14,l)*(1.-l)*1.2;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(s*(.45+l*1.1)*pr/-q.z,700.);v*=smoothstep(1.,5.,-q.z);}', fragmentShader: 'uniform sampler2D map;uniform vec3 c,hor;uniform float op,night;varying float v;void main(){float t=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(mix(c,hor,.25)*(1.-night*.6),min(1.,t*op*v*1.7));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const q = new THREE.Points(g, m); q.position.set(x, y, z); q.renderOrder = 9; this.root.add(q); return q;
  }
  add(...o) { this.stat.add(...o); return o[0]; }
  put(o, x, z, ry = 0, s = 1, dy = 0) { o.position.set(x, this.H(x, z) + dy, z); o.rotation.y = ry; o.scale.multiplyScalar(s); (o.userData.dyn ? this.root : this.stat).add(o); if (o.userData.anim) this.ticks.push((t, dt) => o.userData.anim(t, dt, this.env.w)); return o; }
  live(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; dyn(o); this.root.add(o); if (o.userData.anim) this.ticks.push((t, dt) => o.userData.anim(t, dt, this.env.w)); return o; }
  tick(f) { this.ticks.push(f); }
  scatter(kind, n, test, o = {}) { // 依條件隨機種植
    const { R = 80, cx = 0, cz = 0, s = [.8, 1.3], shadow = true, dy = 0 } = o, l = []; if (this.app.low) n = Math.round(n * .55); for (let i = 0, k = 0; i < n && k < n * 14; k++) { const x = cx + (this.r() * 2 - 1) * R, z = cz + (this.r() * 2 - 1) * (o.Rz || R), h = this.H(x, z); if (!test(x, z, h)) continue; l.push([x, h + dy, z, s[0] + this.r() * (s[1] - s[0]), this.r() * 6.28]); i++; } this.veg.push([kind, l, shadow]); return l;
  }
  plant(kind, l, s = 1) { this.veg.push([kind, l.map(p => [p[0], this.H(p[0], p[1]), p[1], p[2] || s, p[3]]), true]); }
  growAll() { // 種植時避開每個鏡頭到主題之間的視線
    const hs = { conifer: 10.6, forest: 10, broad: 7.4, casuarina: 8.5, palm: 7.6, fern: 5.4, pine: 6.8, dead: 8, sakura: 5.6, maple: 6.6, bamboo: 8, mangrove: 5, silver: 2.4, pandan: 2.6 }, views = [...this.spots]; if (this.def.home) views.push({ t: new THREE.Vector3(...this.def.home.t), c: new THREE.Vector3(...this.def.home.c), home: 1 });
    for (const [kind, l, sh] of this.veg) { const top = hs[kind] || .8, k2 = l.filter(([x, y, z, s]) => { for (const [p, w] of this.noveg) if (segDist(x, z, p)[0] < w + (top > 3 ? 1.2 : 0)) return false; for (const { c, t, home } of views) { const dx = t.x - c.x, dz = t.z - c.z, q = ((x - c.x) * dx + (z - c.z) * dz) / (dx * dx + dz * dz); if (Math.hypot(x - c.x, z - c.z) < top * .5 * s + 2 && y + top * s > c.y - 5) return false; if (home || q < 0 || q > .93) continue; const d = Math.hypot(x - c.x - dx * q, z - c.z - dz * q); if (d < top * .3 * s + lerp(1.5, 5, q) && y + top * s > lerp(c.y, t.y, q) - 1.5 - 2 * q) return false; } return true; }); plant(this.root, kind, k2, sh); }
  }
  hot(o, r, title, text, act, opt = {}) { // 可點擊物件
    const g = Array.isArray(r) ? new THREE.BoxGeometry(...r) : new THREE.SphereGeometry(r, 8, 6), p = new THREE.Mesh(g, this.pm); if (Array.isArray(o)) { p.position.set(...o); this.root.add(p); } else { p.position.y = opt.y ?? 0; o.add(p); } const h = { p, title, text, act, ...opt }; p.userData.hot = h; this.hots.push(h); this.pickers.push(p); return h;
  }
  person(role, x, z, o = {}) {
    const g = L.person({ ...L.ROLE[role], ...o.look }); const y = o.y ?? this.H(x, z); g.position.set(x, y, z); g.rotation.y = o.face ?? 0; (o.on || this.root).add(g); g.userData.mode = o.mode || (o.path ? 'walk' : 'idle'); g.userData.home = g.rotation.y; g.userData.base = g.userData.mode; if (o.sp) g.userData.sp = o.sp;
    if (o.path) this.follow(g, o.path, (o.sp || 1) * 1.25, o); this.people.push(g); const h = this.hot(g, .95, o.name || '遊客', o.say || ['你好！祝你今天玩得愉快。'], null, { y: .95, person: g, voice: o.voice ?? ((L.ROLE[role] || {}).female ? 1.18 : .92), role: o.role }); g.userData.hot = h; return g;
  }
  follow(g, path, speed, o = {}) { // 沿路徑移動；loop=false 時來回走
    const pts = path.map(p => new THREE.Vector2(p[0], p[1])); if (o.loop !== false) pts.push(pts[0].clone()); const seg = []; let len = 0; for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push([len, l]); len += l; } let d = (o.start ?? Math.random()) * len, dir = 1;
    const yf = o.yf || ((x, z) => this.H(x, z)); this.ticks.push((t, dt) => { if (g.userData.hold) return; d += dt * speed * dir; if (o.loop === false) { if (d > len) { d = len; dir = -1; } if (d < 0) { d = 0; dir = 1; } } else d %= len; let i = seg.findIndex(s => d <= s[0] + s[1]); if (i < 0) i = seg.length - 1; const a = pts[i], b = pts[i + 1], q = clamp((d - seg[i][0]) / (seg[i][1] || 1)), x = lerp(a.x, b.x, q), z = lerp(a.y, b.y, q); g.position.set(x, yf(x, z) + (o.dy || 0), z); let ry = Math.atan2((b.x - a.x) * dir, (b.y - a.y) * dir), k = ry - g.rotation.y; k = Math.atan2(Math.sin(k), Math.cos(k)); g.rotation.y += k * Math.min(1, dt * (o.turn || 5)); (g.userData.wheels || []).forEach(w => w.rotation.x += dt * speed * 2); });
  }
  beast(kind, x, z, o = {}) { const g = L.beast({ ...L.BEAST[kind], ...o.look }); if (o.s) g.scale.setScalar(o.s); g.position.set(x, o.y ?? this.H(x, z), z); g.rotation.y = o.face ?? this.r() * 6; this.root.add(g); if (o.path) { g.userData.mode = 'walk'; this.follow(g, o.path, o.sp || .7, { ...o, turn: 2.5 }); } else g.userData.mode = o.mode || 'graze'; this.beasts.push(g); if (o.name) this.hot(g, o.r || .9, o.name, o.say, () => { g.userData.mode = g.userData.mode === 'walk' ? 'walk' : 'idle'; this.app.sfx(o.snd || 'pop'); }, { y: .6, animal: true }); return g; }
  wader(x, z, look, o = {}) { const g = L.wader(look); g.position.set(x, o.y ?? this.H(x, z), z); g.rotation.y = o.face ?? this.r() * 6.28; this.root.add(g); this.waders.push(g); return g; }
  flock(kind, n, o = {}) { // 成群的鳥、魚、蝴蝶
    const { c = [0xffffff], x = 0, y = 12, z = 0, r = 20, h = 4, s = 1, sp = .25, flap = 7, fa = .55 } = o; if (this.app.low) n = Math.ceil(n * .6); const g = L.flyGeo(kind), ph = new Float32Array(n); for (let i = 0; i < n; i++) ph[i] = Math.random() * 6.28; g.setAttribute('ph', new THREE.InstancedBufferAttribute(ph, 1));
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .7 }); m.onBeforeCompile = (q) => { q.uniforms.uT = U.t; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float aF,ph;uniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${kind === 'fish' ? `transformed.x+=aF*sin(uT*${flap.toFixed(1)}+ph)*.09;` : `float fl=sin(uT*${flap.toFixed(1)}+ph)*${fa.toFixed(2)};transformed.y+=abs(aF)*fl*abs(position.x);`}`); }; m.customProgramCacheKey = () => kind + flap + fa;
    const im = new THREE.InstancedMesh(g, m, n), O = new THREE.Object3D(), I = [], col = new THREE.Color(); im.frustumCulled = false; for (let i = 0; i < n; i++) { I.push({ a: Math.random() * 6.28, r: r * (.35 + Math.random() * .75), h: (Math.random() - .5) * h, s: s * (.75 + Math.random() * .5), v: sp * (.8 + Math.random() * .4), w: Math.random() * 6 }); im.setColorAt(i, col.set(c[i % c.length])); } im.castShadow = kind !== 'fish'; this.root.add(im);
    const school = o.school; this.ticks.push((t) => { for (let i = 0; i < n; i++) { const q = I[i], a = school ? t * sp + q.a * school : q.a + t * q.v, R = school ? r + (q.r - r * .7) * .5 : q.r, wx = o.wander ? Math.sin(t * .7 * q.v * 4 + q.w) * r * .35 : 0; const px = x + Math.cos(a) * R + wx, pz = z + Math.sin(a) * R * (o.oval || .8), py = y + q.h + Math.sin(t * .8 + q.w) * h * .14; if (kind !== 'fish' && !o.wander) { O.rotation.set(0, -a, 0); } O.position.set(px, py, pz); O.rotation.set(0, Math.atan2(-Math.sin(a), Math.cos(a) * (o.oval || .8)), 0); O.scale.setScalar(q.s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); } im.instanceMatrix.needsUpdate = true; }); return im;
  }
  toy(mesh, x, y, z, shape, mass, name, text) { mesh.position.set(x, y, z); dyn(mesh); this.root.add(mesh); const t = { mesh, shape, mass, name, home: [x, y, z] }; mesh.traverse(m => { if (m.isMesh) { m.userData.toy = t; this.pickers.push(m); } }); t.text = text; this.toys.push(t); return t; }
  solid(x, y, z, w, h, d, ry = 0) { this.solids.push([x, y, z, w / 2, h / 2, d / 2, ry]); }
  float(o, x, z, ry = 0, y = 0, amp = .12) { o.position.set(x, y, z); o.rotation.y = ry; dyn(o); this.root.add(o); this.floats.push({ o, y, amp, p: Math.random() * 6 }); if (o.userData.anim) this.ticks.push((t, dt) => o.userData.anim(t, dt, this.env.w)); return o; }
  spot(i, t, c) { this.spots[i] = { t: new THREE.Vector3(...t), c: new THREE.Vector3(...c) }; }
  update(t, dt, speaking) {
    const cam = this.app.camera, near = (o) => o.getWorldPosition(this._v ||= new THREE.Vector3()).distanceToSquared(cam.position);
    for (const f of this.ticks) f(t, dt); for (const g of this.people) { const d = near(g); g.visible = d < 26000; if (d < 7000) L.animPerson(g, t, dt, g === speaking); if (g.userData.look && !g.userData.moving) { const a = Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z); let k = a - g.rotation.y; k = Math.atan2(Math.sin(k), Math.cos(k)); g.rotation.y += k * Math.min(1, dt * 5); } }
    for (const b of this.beasts) if (near(b) < 9000) L.animBeast(b, t, dt); for (const w of this.waders) L.animWader(w, t);
    for (const f of this.floats) { const k = this.env.weather === 'wind' || this.env.weather === 'rain' ? 2 : 1; if (f.o.userData.path !== 1) f.o.position.y = f.y + Math.sin(t * 1.1 + f.p) * f.amp * k; f.o.rotation.z = Math.sin(t * .9 + f.p) * .035 * k; f.o.rotation.x = Math.sin(t * .7 + f.p * 2) * .025 * k; }
    for (const m of this.waters) { m.uniforms.fn.value = this.env.fog.near; m.uniforms.ff.value = this.env.fog.far; }
    for (const s of L.SCREENS) if (t - s.last > .12 || s.last === 0) { if (s.m.parent && this.root && isIn(s.m, this.root) && near(s.m) < 6000) { s.last = t + .0001; s.draw(s.g, s.w, s.h, t, this.app.live); s.t.needsUpdate = true; } }
  }
  dispose() { for (let i = L.SCREENS.length - 1; i >= 0; i--) if (isIn(L.SCREENS[i].m, this.root)) { L.SCREENS[i].t.dispose(); L.SCREENS.splice(i, 1); } this.scene.traverse(o => { if (o.isMesh || o.isPoints) { if (!o.isInstancedMesh) o.geometry.dispose(); else o.dispose(); } }); this.scene.remove(this.env.group); }
}
const isIn = (o, r) => { while (o) { if (o === r) return true; o = o.parent; } return false; };
export { segDist };
