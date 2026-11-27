# QR code for a card, as the inline SVG path the card page uses (27 Nov 2026, Chris Bowser card).
# Usage: python3 tools/card-kit/make_qr.py https://cbcopy.ptlive.design site/chrisbowser/quill.png [tilt_degrees=25]
# Needs: segno, numpy, pillow. Error correction Q, version 3 (29 by 29) as long as the address is 32 characters or fewer.
# The quill (or any logo) is cut out of the middle: only the modules the tilted shape touches, plus a 0.4 module margin, are cleared (the code
# recovers from this with error correction). The image goes in the SVG as <image x="13" y="9.75" width="3" height="9.5" transform="rotate(25 14.5 14.5)">.
# ALWAYS decode the finished page with a real reader (zxing-cpp) at several sizes before it goes to a client.
import sys, segno, numpy as np
from PIL import Image, ImageFilter
url, img = sys.argv[1], sys.argv[2]; tilt = float(sys.argv[3]) if len(sys.argv) > 3 else 25
q = segno.make(url, error='q', micro=False, boost_error=False); assert q.version == 3, 'address too long for 29x29: ' + q.designator
M = np.array([[bool(b) for b in r] for r in q.matrix]); S = 40
a = Image.open(img).convert('RGBA').split()[3].resize((3 * S, int(9.5 * S)), Image.LANCZOS)   # the whole 60 by 190 image, not cropped, as shipped
tmp = Image.new('L', (29 * S, 29 * S), 0); tmp.paste(a, (13 * S, int(9.75 * S))); tmp = tmp.rotate(-tilt, center=(14.5 * S, 14.5 * S), resample=Image.BICUBIC)
dil = np.array(Image.fromarray(((np.array(tmp) > 20) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(33))) > 0
C = np.array([[dil[y * S:(y + 1) * S, x * S:(x + 1) * S].any() for x in range(29)] for y in range(29)])
print('cleared modules', int(C.sum()), 'of which dark', int((C & M).sum()))
D = M & ~C; parts = []
for y in range(29):
    x = 0
    while x < 29:
        if D[y][x]:
            x0 = x
            while x < 29 and D[y][x]: x += 1
            parts.append(f'M{x0} {y}h{x - x0}v1h-{x - x0}z')
        else: x += 1
print(''.join(parts))
