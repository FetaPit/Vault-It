"""Clean the light halo round a cut-out: shrink the edge a little and repaint the edge band with colour from just inside it.
usage: python3 tools/card-kit/defringe.py in.webp out.webp [erode_px=2] [band_px=6]"""
import sys
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]
er = int(sys.argv[3]) if len(sys.argv) > 3 else 2
band = int(sys.argv[4]) if len(sys.argv) > 4 else 6
im = Image.open(src).convert('RGBA')
a = im.getchannel('A')
solid = a.point(lambda v: 255 if v > 250 else 0)
core = solid.filter(ImageFilter.MinFilter(2 * band + 1))            # well inside the edge
rgb = np.asarray(im.convert('RGB'), float)
m = np.asarray(core, float)[..., None] / 255
# colour just inside the edge: blur of the core colours, normalised by the blurred mask (so nothing from outside leaks in)
def blur(arr, r):
    ch = [Image.fromarray(np.uint8(np.clip(arr[..., i], 0, 255))).filter(ImageFilter.GaussianBlur(r)) for i in range(arr.shape[2])]
    return np.stack([np.asarray(c, float) for c in ch], -1)
num = blur(rgb * m, band)
den = blur(np.repeat(m * 255, 3, -1), band) / 255
inner = np.where(den > 0.01, num / np.maximum(den, 0.01), rgb)
edge = 1 - m                                                            # 0 in the core, 1 in the edge band and outside
new_rgb = rgb * m + np.minimum(rgb, inner) * edge                       # never lighter than the interior colour
a2 = a.filter(ImageFilter.MinFilter(2 * er + 1)).filter(ImageFilter.GaussianBlur(0.8))
out = Image.fromarray(np.uint8(np.clip(new_rgb, 0, 255)), 'RGB').convert('RGBA')
out.putalpha(a2)
out.save(dst, quality=92, method=6)
