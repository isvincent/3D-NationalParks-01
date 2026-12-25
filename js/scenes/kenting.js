import * as K from '../kit.js';
import * as C from './common.js';
const { THREE, M, G, P, at, dyn, box, cyl, sph, rod, rock, bump, ss, lerp, pad, fbm, ridge, noise, plate, sign, house, visitorCenter, bench, lamp, bake } = K;
const shore = (x) => 34 + 7 * Math.sin(x * .055) + 4 * Math.sin(x * .13 + 1);
function H(x, z) {
  const d = shore(x) - z, e = 92 + 4 * Math.sin(z * .09) - x, w = x + 128; let l = Math.min(d, e, w);
  let h = l > 0 ? lerp(-.6, 4.4, ss(-2, 20, l)) + fbm(x * .05, z * .05) * 1.6 * ss(6, 26, l) : lerp(-.6, -9, ss(0, 46, -l)) + fbm(x * .16, z * .16) * 1.5 * ss(0, 14, -l);
  if (l > 0) { h += bump(x, z, -8, -64, 36, 25) + bump(x, z, -8, -66, 15, 30, .15) * (.75 + .5 * ridge(x * .1, z * .1, 3)) + ss(-80, -150, z) * (18 + 34 * ridge(x * .012, z * .012)) + bump(x, z, -44, -96, 40, 18);
    const cl = ss(48, 66, x) * ss(12, -10, z) * ss(2, 7, e); h += cl * (12 + fbm(x * .07, z * .07) * 5); h -= bump(x, z, 68, -34, 7, 4.5) + bump(x, z, 58, -46, 5, 3); }
  if (l > 6) { h = pad(h, x, z, 52, 14, 9, 7.2); h = pad(h, x, z, -72, 2, 9, 4.6); const q = Math.hypot((x + 56) / 24, (z + 18) / 17); h = lerp(1.6, h, ss(.82, 1.16, q)); }
  return h;
}
export default {
  H, seed: 11, core: 115, hour: 15.6, amb: 'coast', windDir: 30, fog: [120, 480],
  color: C.paint({ grass: 0x86a04c, grass2: 0x64873d, sand: 0xf0e0bb, rock: 0x9b9384, rock2: 0x746d60, soil: 0xa8613c, extra: (x, z, h, s, c) => { if (x > 58 && z < 6 && h > 6 && noise(x * .3, z * .3) > .68) c.lerp(C.tone(0xb0633a), .55); if (h < -1) c.lerp(C.tone(0x8fa88f), .3 * noise(x * .4, z * .4)); } }),
  sea: { deep: 0x0b4f7c, shal: 0x4fd0c4, R: 150, maxDepth: 7 },
  home: { t: [0, 6, 0], c: [70, 62, 118] },
  build(S, L) {
    // 1 鵝鑾鼻燈塔與砲座圍牆
    const lh = S.put(L.lighthouse({ H: 13, r: 1.9 }), 52, 14); S.hot([52, 14, 14], [5, 15, 5], '鵝鑾鼻燈塔', ['塔身白色鐵造，圍牆上留有射擊用的槍眼，四周還有壕溝，因此被稱為武裝燈塔。點一下就能點亮或熄滅光束。'], () => { lh.userData.on = lh.userData.on === false; S.app.sfx('switch'); });
    const ring = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.283; ring.push([52 + Math.cos(a) * 7.6, 14 + Math.sin(a) * 7.6]); } for (let i = 0; i < 20; i++) { if (i === 5) continue; const [a, b] = ring[i], [c, d] = ring[i + 1], m = box(Math.hypot(c - a, d - b) + .1, 2, .5, 0xf3f0e6, (a + c) / 2, 8.2, (b + d) / 2, -Math.atan2(d - b, c - a)); S.add(m, box(.35, .5, .6, 0x3a3835, (a + c) / 2, 8.5, (b + d) / 2, -Math.atan2(d - b, c - a))); }
    S.add(at(house({ w: 7, d: 4, h: 2.8, wall: 0xf4f1e8, roof: 0x8f4a3a, win: 4 }), 44, S.H(44, 6), 6, .5)); S.put(sign(['鵝鑾鼻燈塔', '臺灣本島南端'], 3.4, 1.3), 50, 25, .1);
    C.path(S, [[50, 24], [51, 20], [52, 17]], 2.2, 0xcfc4ad); C.path(S, [[50, 24], [38, 20], [22, 22], [8, 24], [-8, 20]], 2.2, 0xcfc4ad);
    // 2 船帆石
    const sail = G(at(rock(3.8, 0x857d6e, 3, 1.9, M.rock, 3), 0, 3, 0), at(rock(2.6, 0x7a7264, 8, 1.4, M.rock, 3), 1.2, 7.6, .3), at(rock(1.7, 0x8c8474, 5, 1.1, M.rock, 3), -.9, 9.8, 0), at(rock(2.4, 0x6f685b, 6, .5, M.rock, 2), -3.6, .3, 2), at(rock(2, 0x6f685b, 9, .5, M.rock, 2), 4, .2, -1)); at(sail, 12, -.5, 50); S.add(sail); S.hot([12, 5, 50], 6, '船帆石', ['這塊珊瑚礁巨岩是從鄰近臺地崩落滾入海中的。遠看像張開的船帆，也有人說像側臉。']); S.plant('bush', [[11.5, 50.4, .01]]);
    // 3 珊瑚礁
    C.coralGarden(S, [[-34, 66, 95, 11], [-44, 60, 40, 7], [-25, 72, 40, 7]], 4); C.reefLife(S, -34, -3.8, 66, 9); const tt = L.turtle(); S.live(tt, 0, 0, 0); S.tick((t) => { const a = t * .12; tt.position.set(-34 + Math.cos(a) * 9, -3 + Math.sin(t * .3) * .8, 66 + Math.sin(a) * 7); tt.rotation.y = -a; }); S.hot(tt, 1, '綠蠵龜', ['綠蠵龜成龜以海草和藻類為主食。遇見牠請保持距離，不追逐、不觸摸。'], () => S.app.sfx('bubble'));
    const dv = S.person('diver', -30, 69, { name: '珊瑚調查員', y: -4.6, mode: 'paddle', face: 3, say: ['我們每年檢查珊瑚覆蓋率和白化情形。', '水溫太高時，珊瑚會排出體內的共生藻而變白，這叫白化。', '請選用對珊瑚友善的防曬，踢水時別碰到珊瑚。'] }); S.tick((t) => { dv.position.y = -4.4 + Math.sin(t * .8) * .25; }); S.steam(-30, -3, 69, { n: 26, h: 4, r: .15, s: .22, op: .8, sp: .35, drift: 0 });
    S.float(L.boat('fish', 0xd9502c), -20, 54, .5); S.float(L.boat('ferry', 0x2f7fb0), -52, 88, 1.2);
    // 4 大尖山草原
    C.rail(S, [[-34, -14], [-18, -10], [0, -9], [18, -12]], { h: 1.1, step: 2.4 }); for (const [x, z, n] of [[-20, -22, 1], [-10, -28, 0], [2, -20, 1], [12, -26, 0], [-4, -16, 0], [-26, -30, 0]]) S.beast('cow', x, z, { name: '放牧的牛', say: ['草原是長期放牧與強風共同維持的景觀。'], r: 1.3, snd: 'moo', ...(n ? { path: [[x, z], [x + 9, z - 5], [x + 4, z - 11]], sp: .45 } : {}) });
    S.hot([-8, 34, -66], 13, '大尖山', ['大尖山海拔約三百一十八公尺，是恆春層泥岩裡夾帶的巨大外來岩塊，周圍較軟的泥岩被侵蝕後，它就突出地表。']); S.beast('sika', 24, -34, { name: '梅花鹿', say: ['臺灣梅花鹿野外族群曾在一九六九年前後消失，墾丁自一九八四年起復育，後來野放到社頂一帶。'], path: [[24, -34], [32, -42], [22, -46]], sp: .5 }); S.beast('sika', 29, -37, { look: { horn: null }, name: '梅花鹿母鹿', say: ['母鹿沒有角。看見鹿群時請放輕腳步。'] });
    // 5 龍鑾潭
    S.pond(-56, -18, 25, 18, 2.35, { deep: 0x2d5f66, shal: 0x6f9a86, maxDepth: .8 }); S.add(at(visitorCenter('龍鑾潭自然中心', { w: 14, roof: 0x5d6b62 }), -72, 4.6, 4, 2.5)); S.put(L.telescope(), -62, 3.5, 2.6); S.put(L.telescope(), -58, 4, 2.9); S.flock('bird', 22, { x: -56, y: 12, z: -20, r: 18, s: .9, c: [0x5b4a3a, 0x7a6a55, 0x3a332c], sp: .3, flap: 11 });
    for (let i = 0; i < 16; i++) { const a = i * 2.1, d = 5 + (i * 3.7) % 13, k = G(sph(.2, 0x7a5f45, 0, .1, 0, .8, .7, 1.4), sph(.1, i % 2 ? 0x2f6a4a : 0x6a4a35, 0, .32, .22), P(new THREE.ConeGeometry(.04, .12, 6), 0xd9a03a, 0, .3, .36, 1.57)); bake(k); S.live(k, 0, 2.35, 0); S.tick((t) => { const q = a + t * .02 * (i % 2 ? 1 : -1); k.position.set(-56 + Math.cos(q) * d * 1.2, 2.33 + Math.sin(t * 2 + i) * .02, -18 + Math.sin(q) * d * .85); k.rotation.y = -q + (i % 2 ? 0 : 3.14); }); } S.hot([-50, 3, -18], [18, 2, 14], '度冬的雁鴨', ['每年秋冬，澤鳧等雁鴨會到龍鑾潭度冬，旁邊的自然中心設有望遠鏡可以觀察。']);
    // 6 龍磐草原
    for (let i = 0; i < 16; i++) { const x = 60 + (i * 7.3) % 26, z = -8 - (i * 11.7) % 52; S.add(at(rock(.8 + i % 3 * .6, 0xb3aa98, i, .8), x, S.H(x, z), z)); } S.hot([68, 13, -34], 5, '崩崖與滲穴', ['石灰岩被雨水慢慢溶蝕後，地面塌陷形成滲穴。龍磐也因為臨海崖面不斷崩落，留下一階一階的崩崖。']); C.path(S, [[52, 8], [60, -4], [70, -14], [74, -30], [70, -48]], 1.8, 0xb57850);
    S.put(L.weatherStation(), 78, -20); S.put(L.monitor(2.8, 1.7, C.scrWeather('墾丁氣象看板')), 73, -17, .5, 1, 2);
    // 植栽
    S.scatter('palm', 34, (x, z, h) => h > 1.6 && h < 5 && z > 12 && Math.hypot(x - 52, z - 14) > 12, { R: 90, cz: 20 }); S.scatter('pandan', 60, (x, z, h) => h > 1.1 && h < 3.6 && z > 14, { R: 100, cz: 20, s: [1.2, 2] }); S.scatter('broad', 120, (x, z, h) => h > 4 && (z < -44 || (x < -84)) && h < 26, { R: 105, cz: -30 }); S.scatter('forest', 260, (x, z, h) => h > 7 && h < 40 && z < -62 && Math.hypot(x + 8, z + 66) > 12, { R: 130, cz: -100, Rz: 50, s: [.9, 1.7] }); S.scatter('casuarina', 40, (x, z, h) => h > 2.5 && x < -30 && z > 6 && Math.hypot(x + 72, z - 4) > 13, { R: 95, cz: 15 }); S.scatter('grass', 1500, (x, z, h) => h > 2.6 && h < 22 && Math.hypot(x - 52, z - 14) > 9, { R: 88, cz: -20, s: [.6, 1.2], shadow: false }); S.scatter('silver', 160, (x, z, h) => h > 2 && Math.hypot((x + 56) / 27, (z + 18) / 20) < 1.25 && Math.hypot((x + 56) / 27, (z + 18) / 20) > .98, { R: 34, cx: -56, cz: -18 });
    // 人物與物品
    S.person('ranger', 48, 24.5, { name: '解說員 阿南', face: .3, say: ['歡迎來到墾丁，這是戰後臺灣第一座國家公園。', '十月到隔年三月，從山上直撲下來的強風，當地人叫落山風。', '貝殼和砂粒都不能帶走，砂島的貝殼砂就是靠大家保護的。'] });
    S.person('birder', -61, 1, { name: '賞鳥志工', face: 3, mode: 'scope', say: ['秋天過境的灰面鵟鷹會從滿州、社頂上空南飛，十月最多。', '紅尾伯勞和赤腹鷹則在九月比較常見。'] }); S.person('farmer', -12, -13, { name: '牧場主人', face: .4, say: ['早年恆春半島盛產瓊麻，拿來做船用的繩索。', '尼龍繩普及以後，瓊麻田才慢慢變成現在的草原。'] });
    S.person('touristF', 30, 25, { path: [[46, 24], [36, 20], [22, 22], [8, 24], [-6, 21]], loop: false, name: '旅客 小晴', say: ['我想等夕陽，聽說關山和貓鼻頭的落日很美。'] }); S.person('tourist', 72, -28, { path: [[60, -4], [70, -14], [74, -30], [70, -46]], loop: false, name: '旅客 阿哲', say: ['龍磐晚上幾乎沒有光害，是看星星的好地方。'] }); S.person('kid', 6, 36, { name: '玩沙的孩子', mode: 'work', say: ['我把浮球丟進海裡，它會浮起來！你也試試看。'] }); S.person('coast', -4, 30, { name: '救生員', face: .2, say: ['下水前先看旗號和浪況，不要在礁岩區單獨潛水。'] });
    S.toy(C.ball(.5, 0xe8502c), 4, 4, 34, ['ball', .5], 2, '海灘球', '拖曳可以拋出去，落到海裡會浮起來。'); S.toy(C.ball(.42, 0xf0a22a), 7, 4, 36, ['ball', .42], 3, '漁用浮球'); S.toy(C.crate(.8), 0, 4, 33, ['box', .4, .4, .4], 4, '漂流木箱'); S.toy(C.barrel(0x2f8fb0), 9, 4, 33, ['cyl', .45, .32], 5, '藍色塑膠桶');
    const road = [[-96, 16], [-60, 24], [-30, 14], [-4, 13], [24, 14], [38, 12], [44, -4], [30, -4], [0, 2], [-40, 6], [-80, 14]]; C.road(S, road.slice(0, 6), 5); const b = L.bus(0x2b7fa8, '墾丁街車'); S.root.add(b); S.follow(b, C.loopRoad(road.slice(0, 6), 50), 6, { loop: false }); S.hot(b, 4, '墾丁街車', ['客運沿臺二十六線串連恆春、南灣、船帆石和鵝鑾鼻。'], () => S.app.sfx('horn'), { y: 1.8 });
    S.put(lamp(), 46, 27); S.put(bench(), 41, 24, .2); S.flock('bird', 10, { x: 10, y: 15, z: 46, r: 22, s: 1.1, c: [0xf4f4f0] });
    S.spot(0, [52, 13, 14], [30, 17, 40]); S.spot(1, [12, 5, 50], [-10, 8, 66]); S.spot(2, [-34, -4.6, 66], [-23, -2.6, 76]); S.spot(3, [-8, 18, -52], [16, 13, 8]); S.spot(4, [-56, 4, -16], [-26, 17, 12]); S.spot(5, [70, 13, -30], [96, 26, 2]);
  },
};
