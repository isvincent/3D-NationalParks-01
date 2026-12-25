// 導覽：自動播放與手動切換，語音、字幕、鏡頭與面板同步
import { PARKS } from './data/parks.js';
import * as sp from './speech.js';
import { duck } from './audio.js';
const spk = (p) => p.species.map(s => `${s[0]}，${s[2]}`).join('；');
export const parkSteps = (p) => [
  { t: '認識' + p.short, view: 'dem', spot: -1, tab: 'info', say: `歡迎來到${p.name}。${p.intro}${p.alert ? p.alert : ''}` },
  { t: '地形與氣候', view: 'dem', spot: -1, tab: 'info', far: 1, say: `先看地形與地質。${p.geo}再看氣候。${p.climate}` },
  ...p.spots.map((s, i) => ({ t: s.n, view: 'scene', spot: i, tab: 'spots', say: `第${'一二三四五六'[i]}站，${s.n}。${s.say}`, more: `補充資料：${s.facts.join('；')}。` })),
  { t: '人文歷史', view: 'scene', spot: -1, tab: 'culture', say: `接著認識人文歷史。${p.culture.join('')}` },
  { t: '生態與保育', view: 'scene', spot: -1, tab: 'eco', say: `這裡的代表生物有：${spk(p)}。提醒你：${p.go.rule}${p.go.safe}${p.outro}` },
];
export const allSteps = () => [
  { t: '全臺總覽', home: true, spot: -1, say: '歡迎來到臺灣國家公園三維導覽。臺灣目前有九座國家公園，以及一座國家自然公園，由內政部國家公園署管理。從東北亞第一高峰，到南海上的珊瑚環礁，它們保護了高山、峽谷、火山、濕地、海洋和戰役史蹟。接下來，我們依照成立的順序，從空中一座一座認識。' },
  ...PARKS.map((p) => ({ t: p.short, home: true, park: p.id, spot: -1, say: `${p.no <= 9 ? `第${'一二三四五六七八九'[p.no - 1]}座，` : '最後是'}${p.name}。${p.lead}${p.intro}` })),
  { t: '保育行動', home: true, spot: -1, say: '十座公園都介紹完了。進入國家公園，請記得三件事：不餵食、不採集、不留下垃圾；出發前查詢開放狀況和天氣，進入生態保護區要先申請。現在，請點選任何一座公園，走進立體場景，和裡面的人物說說話吧。' },
];
export class Tour {
  constructor(app) { this.app = app; this.steps = []; this.i = 0; this.playing = false; this.auto = true; this.detail = true; this.chain = false; this.kind = ''; this.run = 0; this.from = 0; }
  load(kind, park) { this.pause(); this.kind = kind; this.park = park; this.steps = kind === 'all' ? allSteps() : parkSteps(park); this.i = 0; this.from = 0; this.ui(); }
  ui() { this.app.ui?.tour(this); }
  text(s) { return s.say + (this.detail && s.more ? s.more : ''); }
  async play(i = this.i, keep) {
    if (!keep) this.from = 0; const my = ++this.run; sp.stop(); this.i = i; this.playing = true; this.ui(); const s = this.steps[i]; if (!s) return this.pause();
    await this.app.goStep(s, keep); if (my !== this.run) return; duck(true);
    const done = await sp.say(this.text(s), { from: this.from, cb: (t, k, n) => { this.from = k; this.app.ui.caption(t, (k + 1) / n); } }); if (my !== this.run || !done) return; duck(false); this.from = 0;
    if (this.auto && i < this.steps.length - 1) { await new Promise(r => setTimeout(r, 700)); if (my === this.run) this.play(i + 1); return; }
    this.playing = false; this.ui(); if (i === this.steps.length - 1) { if (this.auto && this.chain && this.kind === 'park') { const n = PARKS[PARKS.indexOf(this.park) + 1]; if (n) { await this.app.openPark(n.id, 'dem'); this.play(0); return; } } this.app.ui.toast(this.kind === 'all' ? '全臺導覽結束，點選任一座公園繼續探索' : '這座公園導覽完成，試試「測驗」分頁'); }
  }
  pause() { this.run++; sp.stop(); duck(false); this.playing = false; this.ui(); }
  toggle() { if (this.playing) this.pause(); else this.play(this.i, this.from > 0); }
  async step(d) { const n = Math.max(0, Math.min(this.steps.length - 1, this.i + d)); return this.jump(n); }
  jump(n) { return this.play(n); }
}
