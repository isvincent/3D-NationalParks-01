import * as K from '../kit.js';
import * as C from './common.js';
const { THREE, M, G, P, at, dyn, box, cyl, sph, rod, rock, bump, ss, lerp, pad, fbm, ridge, noise, plate, sign, house, visitorCenter, bench, lamp, bake, tbox, gable } = K;
const trail = [[-74, 44], [-58, 32], [-44, 30], [-30, 20], [-14, 14], [-6, 4], [2, -8], [8, -18], [6, -27], [1, -33]];
function H(x, z) {
  const d = Math.hypot(x, z + 34); let h = 6 + 7 * fbm(x * .03, z * .03) + 26 * Math.pow(Math.max(0, 1 - d / 78), 1.25) + bump(x, z, 0, -34, 26, 24, .3) * (.55 + .75 * ridge(x * .07 + 3, z * .07)) + bump(x, z, 44, -58, 24, 24, .5) * (.7 + .5 * ridge(x * .08, z * .08)) + bump(x, z, -34, -58, 24, 16, .5) * (.7 + .5 * ridge(x * .08 + 9, z * .08));
  h += ss(100, 210, Math.hypot(x, z)) * (92 * Math.pow(ridge(x * .012 + 2, z * .012), 1.6) - 14); h -= ss(24, 80, z) * 5;
  h = pad(h, x, z, -72, 40, 12, 9); h = pad(h, x, z, -14, 10, 8, 21, .9); h = pad(h, x, z, 0, -34, 3.2, 61, .8); h = pad(h, x, z, 44, -58, 5, 48, .8); h = pad(h, x, z, 64, 4, 17, 14, .7);
  const g = Math.abs(x - 40 - (z - 56) * .15); h -= ss(13, 3, g) * ss(28, 40, z) * 15; return h;
}
export default {
  H, seed: 23, core: 100, hour: 7.2, amb: 'alpine', windDir: 290, fog: [130, 520], shadow: 50,
  color: C.paint({ sea: false, grass: 0x7f9150, grass2: 0x5d7740, rock: 0x8b8880, rock2: 0x67655f, soil: 0x8f8264, slope: [.95, 1.6], extra: (x, z, h, s, c) => { c.lerp(C.tone(0x8c8a84), ss(32, 44, h + noise(x * .2, z * .2) * 6) * .85); if (noise(x * .35, z * .35) > .8 && h > 44) c.lerp(C.tone(0xf2f5f8), .5); } }),
  home: { t: [0, 24, -14], c: [64, 62, 88] },
  build(S, L) {
    // 雲海
    for (const [x, z, y] of [[-120, -20, 10], [-90, -110, 14], [110, -90, 13], [130, 30, 9], [0, 130, 6], [-130, 90, 7], [90, 110, 7], [30, -140, 16]]) S.steam(x, y, z, { n: 34, h: 6, r: 42, s: 52, op: .5, sp: .035, drift: 12 });
    // 1 塔塔加
    S.add(at(visitorCenter('塔塔加遊客中心', { w: 16, roof: 0x4a5c50 }), -78, 9, 36, .9)); C.road(S, [[-100, 62], [-84, 52], [-70, 48], [-52, 52], [-40, 66]], 5); S.put(sign(['玉山登山口', '海拔二千六百公尺'], 3.2, 1.3), -62, 38, .5); S.put(L.monitor(3, 1.8, C.scrWeather('塔塔加測站')), -66, 44, .6, 1, 2);
    const v = S.put(L.car(0xe9e9e4, { light: true }), -74, 50, 1.2); S.hot(v, 2.4, '巡山車', ['保育巡查員每天沿新中橫公路巡視，路面也常有臺灣獼猴，請減速，不要餵食。'], () => S.app.sfx('horn'), { y: 1 });
    // 2 排雲山莊
    const pv = G(tbox(13, 3.2, 6.5, 'stone', 0xb8b0a0, 0, 1.6, 0, 0, .3), box(12.8, 1.6, 6.3, 0x8f6a48, 0, 4, 0), at(gable(13, 6.5, 2.2, 0x9b3e2e, .7), 0, 4.8, 0), plate('排雲山莊', 3.4, .9, 0, 4, 3.3)); for (const s of [-1, 1]) { const q = K.poly([[-3.2, 0], [3.2, 0], [0, 2.1]], .2, 0x8f6a48); q.rotation.y = 1.5708; q.position.set(s * 6.4, 4.8, 0); pv.add(q); } K.windowRow(pv, 5, 2.4, 1.9, 3.3, 1.1, 1.2); K.windowRow(pv, 5, 2.4, 4, 3.2, 1.1, .8); pv.add(box(1.2, 2.2, .2, 0x5a3622, 0, 1.1, 3.35)); S.add(at(pv, -16, 21, 7, .35)); S.steam(-20, 28, 6, { n: 16, h: 5, r: .2, s: 1.4, op: .35 }); S.hot([-16, 24, 7], [13, 6, 7], '排雲山莊', ['海拔三千四百零二公尺，是攀登玉山主峰最常用的高山山莊，床位必須事先抽籤申請。']);
    S.add(box(3, .1, 1.6, 0x1c355c, -11, 26.8, 8.5, .35)); 
    // 3 主峰
    S.put(C.stele('玉山主峰', 2.6), 0, -34.6, .2, .8); S.hot([0, 62.5, -34], 2.4, '玉山主峰石碑', ['碑上標示海拔三千九百五十二公尺，是臺灣也是東北亞的最高峰。'], () => S.app.sfx('chime')); C.path(S, trail, 1.3, 0xb0a48c, 120); for (let i = 0; i < 46; i++) { const a = i * 2.4, d = 3.5 + i * .5; const x = Math.cos(a) * d, z = -34 + Math.sin(a) * d; S.add(at(rock(.6 + (i % 5) * .35, 0x7d7a73, i, .8, M.rock, 1), x, S.H(x, z), z, a)); }
    C.rail(S, trail.slice(6).map(([x, z]) => [x + 1.1, z]), { h: 1, step: 1.6, c: 0x8a8f90, post: .035 });
    // 4 北峰氣象站
    const ws = G(tbox(8, 3, 5, 'stone', 0xc9c4b8, 0, 1.5, 0, 0, .3), box(8.6, .3, 5.6, 0x5d6468, 0, 3.15, 0), cyl(1.5, 1.5, 2.2, 0xe9e7df, 2, 4.4, 0, 20), P(new THREE.SphereGeometry(1.55, 20, 10, 0, 6.3, 0, 1.57), 0xdfe4e6, 2, 5.5, 0), plate('玉山氣象站', 2.6, .6, -1.6, 2.5, 2.55)); K.windowRow(ws, 3, 2.4, 1.5, 2.55); S.add(at(ws, 42, 48, -60, .3)); S.put(L.weatherStation(), 49, -56); S.put(L.monitor(2.6, 1.6, C.scrWave('高山地震與氣象', '即時波形示意', { quake: .8 })), 45, -54, .3, 1, 2); S.hot([42, 51, -60], [8, 6, 6], '玉山氣象站', ['一九四三年起在北峰設站觀測，海拔約三千八百五十公尺，是臺灣最高的氣象站，全年有人駐守。']);
    // 5 八通關草原
    S.scatter('silver', 260, (x, z) => Math.hypot(x - 64, z - 4) < 19 && Math.hypot(x - 64, z - 4) > 5, { R: 20, cx: 64, cz: 4, s: [.5, .85] }); S.put(sign(['八通關古道', '清代與日治古道交會'], 3, 1.3), 60, 9, .2); C.path(S, [[48, 12], [58, 7], [66, 4], [76, -4], [84, -12]], 1.4, 0xa9966f); S.add(at(C.stoneHouse({ w: 5, d: 4, h: 1.8, ruin: true }), 70, 14, -4, .4)); S.hot([70, 15, -4], 3.4, '駐在所遺址', ['八通關古道在一八七五年由總兵吳光亮開鑿，日治時期另開越嶺道並沿線設警官駐在所，如今多半只剩石牆。']);
    for (const [x, z, n] of [[58, -2, 1], [68, 8, 0], [73, 2, 0]]) S.beast('sambar', x, z, { name: '臺灣水鹿', r: 1.2, say: ['臺灣水鹿是全臺體型最大的草食動物，常在草原邊緣的森林活動。'], ...(n ? { path: [[58, -2], [66, -6], [72, -1], [62, 4]], sp: .55 } : {}) });
    // 6 山風吊橋與黑熊
    const by = 9.5, br = C.suspension([28, by, 58], [54, by, 54], 1.7, 1.2); S.add(br); S.hot([41, by, 56], [24, 3, 3], '山風吊橋', ['瓦拉米步道是日治八通關越嶺道的東段，山風吊橋跨過深谷，走到瓦拉米山屋約十三點六公里。']); S.river([[38, 34], [39, 46], [41, 60], [46, 80], [52, 100]], 5, (x, z) => S.H(40 + (z - 56) * .15, z) + .5, { flow: 1.4, white: .3 }); S.fall(43, 8, S.H(42, 66) + 1, 38, 2.2, 0);
    S.beast('bear', 24, 48, { path: [[24, 48], [18, 55], [22, 64], [30, 68]], loop: false, sp: .6, name: '臺灣黑熊', r: 1.3, say: ['胸前的Ｖ字白斑是牠的特徵。東部園區的大分是黑熊重要棲地，秋冬會來吃青剛櫟的果實。', '在山裡遇見熊：保持冷靜、慢慢後退，不要奔跑，也不要餵食。'], snd: 'growl' });
    // 植栽
    S.scatter('conifer', 420, (x, z, h) => h > 7 && h < 30 && Math.hypot(x - 64, z - 4) > 18 && Math.hypot(x + 74, z - 40) > 15 && Math.hypot(x + 15, z - 9) > 11 && K.segDist(x, z, trail)[0] > 2.4 && Math.abs(x - 41) > 5, { R: 100, s: [.75, 1.35] }); S.scatter('dead', 34, (x, z, h) => h > 16 && h < 34 && x < 10 && Math.hypot(x + 15, z - 9) > 9, { R: 60, cx: -20 }); S.scatter('juniper', 170, (x, z, h) => h > 33 && h < 56, { R: 48, cz: -36, s: [.7, 1.2] }); S.scatter('azalea', 90, (x, z, h) => h > 20 && h < 42 && K.segDist(x, z, trail)[0] < 12 && K.segDist(x, z, trail)[0] > 1.6 && Math.hypot(x + 15, z - 9) > 9, { R: 50, cz: -8, s: [.7, 1.1] }); S.scatter('grass', 800, (x, z, h) => h > 7 && h < 34, { R: 80, shadow: false, s: [.5, 1] }); S.scatter('forest', 90, (x, z, h) => z > 40 && x > 8 && Math.abs(x - 41) > 7, { R: 46, cx: 40, cz: 70 });
    S.scatter('conifer', 260, (x, z, h) => h > 9 && h < 26 && Math.hypot(x, z) > 100, { R: 190, s: [1.4, 2.4], shadow: false });
    // 人物
    S.person('ranger', -64, 40.5, { name: '保育巡查員', face: .6, say: ['進入生態保護區要先申請入園，還要辦入山許可。', '高山午後常有雷雨，請在中午前往回走。', '玉山園區的溪流分別流向濁水溪、高屏溪和秀姑巒溪。'] }); S.person('porter', -9, 12, { name: '布農族協作員', face: 1, say: ['我們布農族稱玉山為 Tongku Saveq，相傳是大洪水時族人避難的地方。', '背負重物走這條路，腳步要小，呼吸要穩。'] });
    S.person('hiker', -30, 20, { path: trail.slice(1, 9), loop: false, sp: .8, name: '山友 大山', say: ['我們半夜兩點多從排雲出發，準備在山頂看日出。'] }); S.person('hikerF', -20, 16, { path: trail.slice(2, 9), loop: false, sp: .7, name: '山友 小玉', say: ['覺得頭痛想吐，可能是高山症，最好的方法就是下降高度。'] }); S.person('hiker', 2.4, -32.6, { name: '登頂的山友', face: 1.2, mode: 'wave', look: { shirt: 0xe0a02a }, say: ['登頂了！從這裡可以同時看到中央山脈和雲海。'] }); S.person('scientist', 47.5, -53, { name: '氣象觀測員', face: .5, mode: 'work', say: ['這裡空氣稀薄，煮水不到九十度就沸騰。', '冬天要先除冰，風杯才轉得動。'] }); S.person('scientistF', 30, 50, { name: '黑熊研究員', face: -2, say: ['我們用自動相機和掉落的毛髮估計黑熊的數量。'] });
    S.toy(C.backpack(0xc8512f), -10, 22.5, 16, ['box', .26, .42, .26], 6, '登山背包', '拖曳試試看，它有好幾公斤重。'); S.toy(C.backpack(0x2f6d9a), -8.6, 22.5, 15, ['box', .26, .42, .26], 6, '登山背包'); S.toy(C.barrel(0xc2482e), -12, 23, 17, ['cyl', .45, .32], 5, '補給桶'); S.toy(C.crate(.6), -7, 22.5, 14, ['box', .3, .3, .3], 3, '補給木箱');
    S.flock('bird', 8, { x: 0, y: 52, z: -10, r: 34, s: 1.2, c: [0x3a342c, 0x5a4a38], sp: .15, flap: 3, fa: .25 }); S.beast('serow', -26, -24, { name: '臺灣野山羊', say: ['臺灣野山羊是特有種，善於在崩塌的陡坡上行走。'], face: 1 });
    S.spot(0, [-73, 11, 39], [-48, 21, 62]); S.spot(1, [-15, 23, 8], [2, 31, 30]); S.spot(2, [0, 59, -34], [17, 69, -14]); S.spot(3, [44, 50, -58], [60, 57, -38]); S.spot(4, [65, 15, 2], [86, 25, 24]); S.spot(5, [41, 9, 56], [60, 17, 76]);
  },
};
