"""Clean a background-removed sprite.

usage: cutout_clean.py RAW_CUT.png ORIGINAL_WHITE_BG.png OUT.png [--min-island 400]

- alpha from RAW_CUT (851-labs/background-remover output); tiny alphas are zeroed, small islands removed,
  interior holes in large components filled ONLY where the original pixel is clearly not background white
  (protects cream clothing that the remover may have eaten).
- colour: edge pixels are un-matted against white using the ORIGINAL image: F = (I - (1-a)*255) / a,
  which removes the white halo around the hair and lines.
- writes OUT.png (RGBA) and OUT_preview.jpg (sprite over dark grey | over MV orange #EA9A20).
"""
import sys, json, argparse
import numpy as np, cv2
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('raw'); ap.add_argument('orig'); ap.add_argument('out')
ap.add_argument('--min-island', type=int, default=400)
ap.add_argument('--pocket', type=int, default=1200, help='enclosed pure-white pockets larger than this many px become transparent (0 = off)')
a = ap.parse_args()

R = np.asarray(Image.open(a.raw).convert('RGBA')).astype(np.float32)
O = np.asarray(Image.open(a.orig).convert('RGB')).astype(np.float32)
if R.shape[:2] != O.shape[:2]:
    R = cv2.resize(R, (O.shape[1], O.shape[0]), interpolation=cv2.INTER_LINEAR)
al = R[..., 3] / 255.0
al[al < 0.03] = 0
# islands
m = (al > 0.5).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
keep = np.zeros_like(m)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] >= a.min_island:
        keep[lab == i] = 1
soft = cv2.dilate(keep, np.ones((5, 5), np.uint8))
al = al * soft
# holes: inside the silhouette, where the original is NOT near-white, force opaque
ff = (keep * 255).astype(np.uint8).copy(); fm = np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8)
cv2.floodFill(ff, fm, (0, 0), 255)
holes = (cv2.bitwise_not(ff) > 0)
not_white = (O.min(axis=2) < 238)
fix = holes & not_white
al[fix] = 1.0
# enclosed background pockets (white gaps between hair strands that the remover kept opaque)
pockets_cleared = 0
if a.pocket > 0:
    pw = ((O.min(axis=2) >= 250) & (al > 0.5)).astype(np.uint8)
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(pw, 4)
    clr = np.zeros(pw.shape, bool)
    for i in range(1, n2):
        if st2[i, cv2.CC_STAT_AREA] >= a.pocket:
            clr |= (lab2 == i)
            pockets_cleared += 1
    if clr.any():
        clr = cv2.dilate(clr.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        al[clr] = np.minimum(al[clr], np.clip((255 - O[clr].min(axis=1)) / 40.0, 0, 1))
# un-matte edges against white
F = O.copy()
edge = (al > 0.02) & (al < 0.98)
aa = al[edge][:, None]
F[edge] = np.clip((O[edge] - (1 - aa) * 255.0) / np.maximum(aa, 0.05), 0, 255)
out = np.dstack([F, al * 255]).clip(0, 255).astype(np.uint8)
Image.fromarray(out, 'RGBA').save(a.out, optimize=True)

def over(bg):
    b = np.zeros_like(F); b[:] = bg
    return F * al[..., None] + b * (1 - al[..., None])
pv = np.concatenate([over((40, 40, 46)), np.full((F.shape[0], 16, 3), 255.0), over((234, 154, 32))], axis=1)
s = 900 / pv.shape[0]
pv = cv2.resize(pv, (int(pv.shape[1] * s), 900), interpolation=cv2.INTER_AREA)
Image.fromarray(pv.clip(0, 255).astype(np.uint8)).save(a.out.rsplit('.', 1)[0] + '_preview.jpg', quality=88)
ys, xs = np.where(al > 0.5)
print(json.dumps({'out': a.out, 'bbox': [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1] if len(xs) else None,
                  'holes_fixed_px': int(fix.sum()), 'white_pockets_cleared': pockets_cleared}))
