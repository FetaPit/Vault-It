# App icons and favicon from the client's mark (27 Nov 2026, Chris Bowser card): gold quill on black.
# Usage: python3 tools/card-kit/make_icons.py site/<slug>/quill.png site/<slug>   (writes icon-192/512, icon-maskable-512, favicon-32/48 and favicon.ico)
# Needs: numpy, pillow. The mark is read from its alpha channel, tilted 25 degrees, filled with the brand gold gradient. Change GOLD for another brand.
import sys, numpy as np
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
a = Image.open(src).convert('RGBA').split()[3]; a = a.crop(a.getbbox())
GOLD = [(0, (122, 90, 27)), (.25, (201, 162, 74)), (.5, (243, 220, 138)), (.75, (184, 134, 46)), (1, (233, 203, 116))]
def fill(S):
    yy = np.linspace(0, 1, S)[:, None]; xx = np.linspace(0, 1, S)[None, :]; t = xx * .4 + yy * .6; g = np.zeros((S, S, 3), np.uint8)
    for c in range(3): g[..., c] = np.interp(t, [s[0] for s in GOLD], [s[1][c] for s in GOLD]).astype(np.uint8)
    return Image.fromarray(g)
def mark(S, scale):
    h = int(S * scale); w = int(a.size[0] * h / a.size[1]); big = Image.new('L', (S, S), 0); big.paste(a.resize((w, h), Image.LANCZOS), ((S - w) // 2, (S - h) // 2))
    return big.rotate(-25, resample=Image.BICUBIC, center=(S / 2, S / 2))
def square(S, scale, ring):
    bg = Image.new('RGB', (S, S), (0, 0, 0))
    if ring: m = int(S * .07); ImageDraw.Draw(bg).rounded_rectangle([m, m, S - m, S - m], radius=int(S * .2), outline=(160, 128, 52), width=max(2, S // 64))
    bg.paste(fill(S), (0, 0), mark(S, scale)); return bg
def disc(size):
    S = size * 8; base = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(base); d.ellipse([0, 0, S - 1, S - 1], fill=(0, 0, 0, 255))
    d.ellipse([0, 0, S - 1, S - 1], outline=(201, 162, 74, 255), width=max(int(S * .075), 2)); base.paste(fill(S), (0, 0), mark(S, .64)); return base.resize((size, size), Image.LANCZOS)
square(192, .62, True).save(out + '/icon-192.png'); square(512, .62, True).save(out + '/icon-512.png'); square(512, .5, False).save(out + '/icon-maskable-512.png')
disc(32).save(out + '/favicon-32.png'); disc(48).save(out + '/favicon-48.png'); disc(256).save(out + '/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
print('icons written to', out)
