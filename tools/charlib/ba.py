"""Before/after side-by-side crops.

usage: ba.py BEFORE.png AFTER.png OUT.jpg --crop x0,y0,x1,y1 [--max 1400] [--diff]
--diff adds a third tile with the per-pixel change (x4) so untouched areas are visibly black.
"""
import argparse
import numpy as np
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument('a'); ap.add_argument('b'); ap.add_argument('out')
ap.add_argument('--crop', required=True)
ap.add_argument('--max', type=int, default=1400)
ap.add_argument('--diff', action='store_true')
a = ap.parse_args()

def load(p):
    im = Image.open(p)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); im = bg
    return im.convert('RGB')
A, B = load(a.a), load(a.b)
if B.size != A.size:
    B = B.resize(A.size, Image.LANCZOS)
x0, y0, x1, y1 = [int(v) for v in a.crop.split(',')]
ta, tb = A.crop((x0, y0, x1, y1)), B.crop((x0, y0, x1, y1))
tiles = [ta, tb]
if a.diff:
    d = np.abs(np.asarray(ta).astype(int) - np.asarray(tb).astype(int)).max(2)
    tiles.append(Image.fromarray(np.clip(d * 4, 0, 255).astype(np.uint8)).convert('RGB'))
w, h = ta.size
sheet = Image.new('RGB', (w * len(tiles) + 10 * (len(tiles) - 1), h), (255, 255, 255))
for i, t in enumerate(tiles):
    sheet.paste(t, (i * (w + 10), 0))
s = min(1.0, a.max / sheet.width)
if s < 1:
    sheet = sheet.resize((int(sheet.width * s), int(sheet.height * s)), Image.LANCZOS)
sheet.save(a.out, quality=90)
print(a.out, sheet.size)
