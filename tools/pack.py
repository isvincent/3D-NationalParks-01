"""把要上傳 GitHub 的檔案打包成 zip：python tools/pack.py"""
import os, zipfile
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); O = os.path.join(R, '台灣國家公園3D網站.zip')
SKIP = {'.git', '.claude', 'node_modules', '__pycache__'}; n = 0
with zipfile.ZipFile(O, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for d, ds, fs in os.walk(R):
        ds[:] = sorted(x for x in ds if x not in SKIP)
        for f in sorted(fs):
            if f.endswith('.zip'): continue
            p = os.path.join(d, f); z.write(p, os.path.relpath(p, R).replace(os.sep, '/')); n += 1
print(n, '個檔案', round(os.path.getsize(O) / 1e6, 1), 'MB')
