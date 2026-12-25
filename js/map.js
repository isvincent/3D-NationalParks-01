// 地圖：Google 地圖嵌入（不需金鑰）＋ MapLibre GL 立體地形
let lib = null, map = null, host = null, marks = [];
export const gq = (p, i) => { const s = i >= 0 ? p.spots[i] : null; return s ? s.q || s.n : p.name; };
export const gEmbed = (p, i, t) => `https://maps.google.com/maps?q=${encodeURIComponent(gq(p, i))}&hl=zh-TW&z=${i >= 0 ? 16 : 11}&t=${t}&output=embed`;
export const gLink = (p, i) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gq(p, i))}`;
export const gDir = (p, i) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(gq(p, i))}`;
export const gView = (s) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${s.lat},${s.lon}`;
export async function terrain(el, p, i, pick) {
  if (!lib) { const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = './lib/maplibre/maplibre-gl.css'; document.head.append(css); lib = await import('../lib/maplibre/maplibre-gl.mjs'); }
  if (!el.isConnected) return; if (host !== el) { map?.remove(); host = el; const src = (u, a) => ({ type: 'raster', tiles: [u], tileSize: 256, maxzoom: 18, attribution: a }), nl = '© <a href="https://maps.nlsc.gov.tw/" target="_blank" rel="noopener">內政部國土測繪中心</a>', dem = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14, attribution: '<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>' };
    map = new lib.Map({ container: el, center: [p.lon, p.lat], zoom: 10, pitch: 62, bearing: -20, maxPitch: 80, attributionControl: { compact: true }, style: { version: 8, sources: { sat: src('https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}', nl), emap: src('https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}', nl), dem, dem2: dem }, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#9fc7d4' } }, { id: 'sat', type: 'raster', source: 'sat' }, { id: 'emap', type: 'raster', source: 'emap', layout: { visibility: 'none' } }, { id: 'hs', type: 'hillshade', source: 'dem2', paint: { 'hillshade-exaggeration': .25 } }], terrain: { source: 'dem', exaggeration: 1.4 } } });
    map.addControl(new lib.NavigationControl({ visualizePitch: true }), 'top-right'); map.addControl(new lib.ScaleControl({ unit: 'metric' })); map.addControl(new lib.FullscreenControl(), 'top-right'); map.on('error', () => { }); }
  marks.forEach(m => m.remove()); marks = p.spots.map((s, k) => { const b = document.createElement('button'); b.className = 'mk' + (k === i ? ' on' : ''); b.textContent = k + 1; b.title = s.n; b.setAttribute('aria-label', s.n); b.onclick = (e) => { e.stopPropagation(); pick(k); }; return new lib.Marker({ element: b }).setLngLat([s.lon, s.lat]).addTo(map); });
  const s = i >= 0 ? p.spots[i] : null, o = s ? { center: [s.lon, s.lat], zoom: 14.2, pitch: 66 } : { center: [p.lon, p.lat], zoom: { yangming: 11.2, shoushan: 12, kinmen: 10.6, penghu: 10.8, taijiang: 10.8 }[p.id] || 10, pitch: 58 }; map.flyTo({ ...o, duration: 1800 });
}
export const style = (k) => { if (map) for (const l of ['sat', 'emap']) map.setLayoutProperty(l, 'visibility', l === k ? 'visible' : 'none'); };
export function close() { map?.remove(); map = null; host = null; marks = []; }
