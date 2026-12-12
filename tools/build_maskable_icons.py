#!/usr/bin/env python3
"""Make the maskable app icons for the manifest (Google Play / Android adaptive icons).
Same mark as the 'any' icons (teal ring and V on #080808, 240 unit drawing) but full-bleed and scaled so the whole
ring sits inside the central 80% safe zone, so any mask (circle, squircle, rounded square) keeps it intact.
Run: python3 tools/build_maskable_icons.py     (needs Pillow; writes img/icons/maskable-192.png and maskable-512.png)
Preview at circle and squircle crops: python3 tools/build_maskable_icons.py --preview out.png
"""
import os, sys
from PIL import Image, ImageDraw
BG, TEAL, SS = (8, 8, 8), (0x44, 0xC0, 0xB9), 4
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'icons')

def draw(n):
    big = n * SS; im = Image.new('RGB', (big, big), BG); d = ImageDraw.Draw(im)
    s = 0.37 * big / 115.0            # ring outer radius is 108 + 7 stroke = 115 units; leaves a margin inside the 40% radius safe circle
    c = big / 2.0; P = lambda x, y: (c + (x - 120) * s, c + (y - 120) * s)
    r = 115 * s; d.ellipse([c - r, c - r, c + r, c + r], fill=TEAL)
    r = 101 * s; d.ellipse([c - r, c - r, c + r, c + r], fill=BG)
    d.polygon([P(60, 76), P(88, 76), P(120, 126.2), P(152, 76), P(180, 76), P(120, 170)], fill=TEAL)
    return im.resize((n, n), Image.LANCZOS)

def crop(im, kind, n=256):
    im = im.resize((n, n), Image.LANCZOS); m = Image.new('L', (n * 4, n * 4), 0); d = ImageDraw.Draw(m)
    if kind == 'circle': d.ellipse([0, 0, n * 4 - 1, n * 4 - 1], fill=255)
    else: d.rounded_rectangle([0, 0, n * 4 - 1, n * 4 - 1], radius=int(n * 4 * 0.3), fill=255)   # squircle-ish
    m = m.resize((n, n), Image.LANCZOS); out = Image.new('RGB', (n, n), (236, 236, 236)); out.paste(im, (0, 0), m); return out

if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--preview':
        src = draw(512); sheet = Image.new('RGB', (256 * 3 + 40, 256 + 20), (236, 236, 236))
        for k, im in enumerate([src.resize((256, 256), Image.LANCZOS), crop(src, 'circle'), crop(src, 'squircle')]): sheet.paste(im, (10 + k * 266, 10))
        sheet.save(sys.argv[2]); sys.exit(0)
    os.makedirs(OUT, exist_ok=True)
    for n in (192, 512): draw(n).save(os.path.join(OUT, 'maskable-%d.png' % n), optimize=True)
