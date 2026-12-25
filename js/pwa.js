// PWA：離線快取、更新提示與安裝按鈕
export const pwa = { prompt: null };
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pwa.prompt = e; dispatchEvent(new Event('pwa')); });
addEventListener('appinstalled', () => { pwa.prompt = null; dispatchEvent(new Event('pwa')); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) addEventListener('load', async () => {
  try {
    const reg = await navigator.serviceWorker.register('./sw.js'); const ask = (w) => { const t = document.getElementById('toast'); t.innerHTML = '網站有新版本<button>立即更新</button>'; t.hidden = false; t.querySelector('button').onclick = () => w.postMessage('skip'); };
    if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
    let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
  } catch (e) { console.warn('離線功能未啟用', e.message); }
});
