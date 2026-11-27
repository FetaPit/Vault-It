#!/usr/bin/env python3
"""Make the gold-gradient QR path for a card address (needs: pip install qrcode opencv-python-headless).
Usage: python3 tools/make_card_qr.py https://ptlive.design/chrisbowsercopy site/chrisbowser/qr-ptlive.path
Writes the SVG path data (one rect per run, 1 unit = 1 module, no quiet zone) and checks it decodes back to the address with OpenCV."""
import sys, re, qrcode, cv2, numpy as np
url, out = sys.argv[1], sys.argv[2]
q = qrcode.QRCode(border=0, error_correction=qrcode.constants.ERROR_CORRECT_M)
q.add_data(url); q.make(fit=True)
m = q.get_matrix(); n = len(m)
d = ''
for y, row in enumerate(m):
    x = 0
    while x < n:
        if row[x]:
            s = x
            while x < n and row[x]: x += 1
            d += f'M{s} {y}h{x-s}v1h-{x-s}z'
        else: x += 1
open(out, 'w').write(d)
# verify: draw with a 4-module quiet zone, decode
sc = 12; img = np.full(((n + 8) * sc,) * 2, 255, np.uint8)
for y in range(n):
    for x in range(n):
        if m[y][x]: img[(y+4)*sc:(y+5)*sc, (x+4)*sc:(x+5)*sc] = 0
got, _, _ = cv2.QRCodeDetector().detectAndDecode(img)
print('modules', n, 'decoded:', got)
sys.exit(0 if got == url else 1)
