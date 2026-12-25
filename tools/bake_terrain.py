"""把公開的高程圖磚與衛星影像烘焙成網站用的小檔（只在要重做地形時才需要執行）。
高程：AWS Terrain Tiles（terrarium）。影像：Sentinel-2 cloudless 2016 by EOX（CC BY 4.0）。
用法：python tools/bake_terrain.py [id ...]"""
import sys, math, io, os, json, urllib.request, concurrent.futures as cf, time
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'terrain')
#       id: (經度, 緯度, 邊長公里, 高程 zoom, 影像 zoom, 影像像素, 高程格數)
R = {
 'taiwan':  (120.25, 23.65, 460, 9, 9, 1536, 384),
 'kenting': (120.80, 21.985, 27, 12, 13, 1024, 256),
 'yushan':  (121.03, 23.37, 46, 11, 12, 1024, 256),
 'yangming':(121.555, 25.18, 22, 12, 13, 1024, 256),
 'taroko':  (121.47, 24.22, 46, 11, 12, 1024, 256),
 'sheipa':  (121.17, 24.41, 40, 11, 12, 1024, 256),
 'kinmen':  (118.345, 24.46, 28, 12, 13, 1024, 256),
 'dongsha': (116.83, 20.70, 34, 11, 12, 1024, 256),
 'taijiang':(120.09, 23.05, 26, 12, 13, 1024, 256),
 'penghu':  (119.595, 23.26, 24, 12, 13, 1024, 256),
 'shoushan':(120.275, 22.665, 13, 13, 14, 1024, 256),
}
U = {'d': 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
     's': 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'}
def get(a):
    k, z, x, y = a
    for i in range(4):
        try:
            r = urllib.request.Request(U[k].format(z=z, x=x, y=y), headers={'User-Agent': 'terrain-bake/1.0'})
            return a, Image.open(io.BytesIO(urllib.request.urlopen(r, timeout=20).read())).convert('RGB')
        except Exception: time.sleep(1 + i)
    print('miss', a); return a, Image.new('RGB', (256, 256), (128, 0, 0))
def merc(lon, lat, z):
    n = 256 * 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
def mosaic(k, lon, lat, km, z, size, ex):
    dx = km / 2 / (111.32 * math.cos(math.radians(lat))); dy = km / 2 / 110.8
    x0, y0 = merc(lon - dx, lat + dy, z); x1, y1 = merc(lon + dx, lat - dy, z)
    T = [(k, z, x, y) for x in range(int(x0 // 256), int(x1 // 256) + 1) for y in range(int(y0 // 256), int(y1 // 256) + 1)]
    im = Image.new('RGB', ((int(x1 // 256) - int(x0 // 256) + 1) * 256, (int(y1 // 256) - int(y0 // 256) + 1) * 256))
    ox, oy = int(x0 // 256) * 256, int(y0 // 256) * 256
    for (a, t) in ex.map(get, T): im.paste(t, (a[2] * 256 - ox, a[3] * 256 - oy))
    return im, (x0 - ox, y0 - oy, x1 - ox, y1 - oy)
def bake(i, ex):
    lon, lat, km, zd, zs, px, n = R[i]
    im, b = mosaic('d', lon, lat, km, zd, n, ex)
    a = np.asarray(im).astype(np.float32); h = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    f = Image.fromarray(h).resize((n, n), Image.BILINEAR if (b[2]-b[0]) < n*1.5 else Image.BOX, box=b)
    h = np.asarray(f); np.clip(np.round(h), -9000, 9000).astype('<i2').tofile(f'{OUT}/{i}.bin')
    im, b = mosaic('s', lon, lat, km, zs, px, ex)
    im.crop(tuple(map(int, b))).resize((px, px), Image.LANCZOS).save(f'{OUT}/{i}.jpg', quality=84)
    print(i, float(h.min()), float(h.max()), os.path.getsize(f'{OUT}/{i}.jpg') // 1024, 'KB', flush=True)
with cf.ThreadPoolExecutor(12) as ex:
    for i in (sys.argv[1:] or R): bake(i, ex)
json.dump({k: dict(lon=v[0], lat=v[1], km=v[2], n=v[6]) for k, v in R.items()}, open(f'{OUT}/index.json', 'w'))
