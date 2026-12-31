import base64, io, os
from PIL import Image
K = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
NB, DB = (8, 8, 8, 255), (244, 241, 234, 255)
def load(n): return Image.open(K + n).convert('RGBA')
def on(im, bg):
    b = Image.new('RGBA', im.size, bg); b.alpha_composite(im); return b
night, day = load('vi-keyring-night-1200.png'), load('vi-keyring-day-1200.png')
c = Image.new('RGB', (2400, 1200)); c.paste(on(night, NB), (0, 0)); c.paste(on(day, DB), (1200, 0))
c.save(K + 'vi-keyring-v2.png', optimize=True)
kn, kd = load('vi-key-night-768.png'), load('vi-key-day-768.png')
def rs(im, s): return im.convert('RGBa').resize((s, s), Image.LANCZOS).convert('RGBA')
sheet = Image.new('RGBA', (384, 128))
for i, (k, bg) in enumerate(((kn, NB), (kd, DB))):
    p = Image.new('RGBA', (192, 128), bg)
    p.alpha_composite(rs(k, 96), (18, 16)); p.alpha_composite(rs(k, 48), (130, 40))
    sheet.paste(p, (i*192, 0))
sheet.convert('RGB').save(K + 'vi-keyring-small.png')
sheet.resize((1536, 512), Image.NEAREST).convert('RGB').save(os.path.dirname(os.path.abspath(__file__)) + '/zoom-small.png')
for n, k in (('night', kn), ('day', kd)):
    for s in (48, 96): rs(k, s).save(K + f'vi-key-{n}-{s}.png', optimize=True)
b = io.BytesIO(); rs(kd, 192).save(b, 'PNG', optimize=True)
open(K + 'vi-keyring-small.svg', 'w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" width="96" height="96" role="img" aria-label="Brass key">'
    f'<image width="192" height="192" href="data:image/png;base64,{base64.b64encode(b.getvalue()).decode()}"/></svg>')
for n, im in (('night', night), ('day', day)):
    for s in (1200, 800):
        p = K + f'vi-keyring-{n}-{s}.webp'; rs(im, s).save(p, 'WEBP', quality=86, method=6)
for f in sorted(os.listdir(K)):
    if f.startswith(('vi-keyring-', 'vi-key-')) and not f.endswith('keyring.png'): print(f'{os.path.getsize(K+f)//1024:6d} KB  {f}')
