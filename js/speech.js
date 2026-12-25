// 語音解說：瀏覽器內建語音（臺灣華語優先），逐句朗讀並同步字幕；沒有語音時依字數計時
const syn = window.speechSynthesis || null;
export const speech = { on: true, rate: 1, vol: 1, voiceName: '', busy: false };
let voices = [], token = 0, wake = null;
const score = (v) => { const l = v.lang.replace('_', '-').toLowerCase(), n = v.name; if (!/^(zh|cmn)/.test(l)) return -1; let s = /tw|hant/.test(l) ? 100 : /cn|hans/.test(l) ? 20 : 5; if (/natural|online|neural/i.test(n)) s += 12; if (/HsiaoChen|曉臻|Google|Meijia|美佳/i.test(n)) s += 8; return s; };
const refresh = () => { voices = syn ? syn.getVoices().filter(v => score(v) >= 0).sort((a, b) => score(b) - score(a)) : []; speech.changed?.(); };
if (syn) { refresh(); syn.addEventListener?.('voiceschanged', refresh); }
export const listVoices = () => voices;
export const split = (s) => (s.match(/[^。！？!?；]+[。！？!?；]?」?/g) || [s]).map(x => x.trim()).filter(Boolean);
export function stop() { token++; speech.busy = false; wake?.(); wake = null; if (syn) syn.cancel(); }
// 依序念完 text；cb(句子, 第幾句, 總句數)。回傳 true 表示完整念完、false 表示被中斷
export async function say(text, { cb, pitch = 1, from = 0 } = {}) {
  stop(); const my = token, list = split(text); speech.busy = true;
  for (let i = from; i < list.length; i++) { const s = list[i]; cb?.(s, i, list.length); await one(s, pitch, my); if (my !== token) return false; }
  speech.busy = false; return true;
}
const wait = (ms) => new Promise(r => { const id = setTimeout(r, ms); wake = () => { clearTimeout(id); r(); }; });
async function one(s, pitch, my) {
  const n = s.length, min = n * 105 / speech.rate, read = Math.max(1300, n * 215 / speech.rate), t0 = performance.now(); let ok = false;
  if (speech.on && syn && voices.length) await new Promise((res) => {
    const u = new SpeechSynthesisUtterance(s), v = voices.find(v => v.name === speech.voiceName) || voices[0]; u.voice = v; u.lang = v.lang; u.rate = speech.rate; u.pitch = pitch; u.volume = speech.vol; const id = setTimeout(res, n * 520 / speech.rate + 5000); const end = () => { clearTimeout(id); res(); }; u.onend = () => { ok = performance.now() - t0 > min; end(); }; u.onerror = end; wake = end; speech.last = u; syn.speak(u);
  });
  if (my !== token) return; if (!ok) { const left = read - (performance.now() - t0); if (left > 0) await wait(left); } else await wait(160);
}
