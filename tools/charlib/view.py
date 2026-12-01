"""Preview / crop helper.

usage:
  view.py IN.png OUT.jpg [--max 900] [--crop x0,y0,x1,y1] [--grid STEP]
  --crop   crop in base pixel coords first (then scale so the long side is --max)
  --grid   draw a labelled grid every STEP base pixels (helps reading coordinates)
"""
import argparse
import numpy as np
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument('inp'); ap.add_argument('out')
ap.add_argument('--max', type=int, default=900)
ap.add_argument('--crop', default=None)
ap.add_argument('--grid', type=int, default=0)
ap.add_argument('--up', action='store_true', help='allow upscaling to --max')
a = ap.parse_args()

im = Image.open(a.inp)
if im.mode in ('RGBA', 'LA', 'P'):
    im = im.convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); im = bg
im = im.convert('RGB')
ox, oy = 0, 0
if a.crop:
    x0, y0, x1, y1 = [int(v) for v in a.crop.split(',')]
    im = im.crop((x0, y0, x1, y1)); ox, oy = x0, y0
s = (a.max / max(im.size) if a.up else min(1.0, a.max / max(im.size))) if a.max > 0 else 1.0
if s != 1.0:
    im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
if a.grid:
    d = ImageDraw.Draw(im)
    W, H = im.size
    gx = (ox // a.grid + 1) * a.grid if ox % a.grid else ox
    x = gx
    while (x - ox) * s < W:
        px = (x - ox) * s
        d.line([(px, 0), (px, H)], fill=(0, 200, 255), width=1)
        d.text((px + 2, 2), str(x), fill=(0, 120, 255))
        x += a.grid
    gy = (oy // a.grid + 1) * a.grid if oy % a.grid else oy
    y = gy
    while (y - oy) * s < H:
        py = (y - oy) * s
        d.line([(0, py), (W, py)], fill=(0, 200, 255), width=1)
        d.text((2, py + 2), str(y), fill=(0, 120, 255))
        y += a.grid
im.save(a.out, quality=90)
print(a.out, im.size, 'scale', round(s, 4))
