"""Colour analysis: dominant colour clusters and a map of pixels near a target colour.

usage: colors.py IN.png OUT_PREFIX [--target R,G,B] [--tol 28]
writes OUT_PREFIX_map.jpg (target-coloured pixels highlighted) and prints the top quantised colours.
"""
import argparse, json
import numpy as np, cv2
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('inp'); ap.add_argument('out')
ap.add_argument('--target', default='167,59,34')
ap.add_argument('--tol', type=float, default=28)
ap.add_argument('--region', default=None)
a = ap.parse_args()

I = np.asarray(Image.open(a.inp).convert('RGB')).astype(np.int32)
H, W = I.shape[:2]
reg = I
if a.region:
    x0, y0, x1, y1 = [int(v) for v in a.region.split(',')]
    reg = I[y0:y1, x0:x1]
q = np.minimum((reg // 12) * 12 + 6, 255)
keys = q[..., 0] * 65536 + q[..., 1] * 256 + q[..., 2]
u, c = np.unique(keys.ravel(), return_counts=True)
order = np.argsort(-c)[:40]
tot = keys.size
print('top colours (quantised 12):')
for i in order:
    k = int(u[i]); r, g, b = k >> 16, (k >> 8) & 255, k & 255
    hsv = cv2.cvtColor(np.uint8([[[r, g, b]]]), cv2.COLOR_RGB2HSV)[0, 0]
    print(f'  ({r:3d},{g:3d},{b:3d}) #{r:02X}{g:02X}{b:02X} h={hsv[0]*2:3d} s={hsv[1]:3d} v={hsv[2]:3d}  {100*c[i]/tot:5.2f}%')

t = np.array([int(v) for v in a.target.split(',')])
d = np.sqrt(((I - t) ** 2).sum(axis=2))
m = d < a.tol
print('pixels within tol of target:', int(m.sum()))
ys, xs = np.where(m)
if len(xs):
    print('bbox', int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))
vis = (I * 0.35 + 165).astype(np.uint8)
vis[m] = (0, 200, 255)
s = 900 / max(H, W)
vis = cv2.resize(vis, (int(W * s), int(H * s)), interpolation=cv2.INTER_AREA)
Image.fromarray(vis).save(a.out + '_map.jpg', quality=88)
