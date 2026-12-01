"""Highlight 'dark red-orange' pixels (candidate hair-shadow colour) in a crop with a coordinate grid.

usage: brickmap.py IN.png OUT.jpg --crop x0,y0,x1,y1 [--grid 100] [--max 1000]
       [--rgb R,G,B --tol T]   (default: HSV rule for the bust's brick red)
"""
import argparse
import numpy as np, cv2
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument('inp'); ap.add_argument('out')
ap.add_argument('--crop', required=True)
ap.add_argument('--grid', type=int, default=100)
ap.add_argument('--max', type=int, default=1000)
ap.add_argument('--rgb', default=None)
ap.add_argument('--tol', type=float, default=30)
a = ap.parse_args()

I = np.asarray(Image.open(a.inp).convert('RGB'))
x0, y0, x1, y1 = [int(v) for v in a.crop.split(',')]
C = I[y0:y1, x0:x1].astype(np.int32)
if a.rgb:
    t = np.array([int(v) for v in a.rgb.split(',')])
    m = np.sqrt(((C - t) ** 2).sum(2)) < a.tol
else:
    hsv = cv2.cvtColor(C.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.int32)
    h, s, v = hsv[..., 0] * 2, hsv[..., 1], hsv[..., 2]
    m = (h >= 4) & (h <= 18) & (s >= 150) & (v >= 120) & (v <= 195)
vis = (C * 0.4 + 150).astype(np.uint8)
vis[m] = (0, 190, 255)
im = Image.fromarray(vis)
s = min(1.0, a.max / max(im.size))
im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
d = ImageDraw.Draw(im)
g = a.grid
x = (x0 // g + 1) * g
while x < x1:
    px = (x - x0) * s; d.line([(px, 0), (px, im.height)], fill=(255, 0, 0)); d.text((px + 2, 2), str(x), fill=(200, 0, 0)); x += g
y = (y0 // g + 1) * g
while y < y1:
    py = (y - y0) * s; d.line([(0, py), (im.width, py)], fill=(255, 0, 0)); d.text((2, py + 2), str(y), fill=(200, 0, 0)); y += g
im.save(a.out, quality=90)
print(a.out, im.size, int(m.sum()))
