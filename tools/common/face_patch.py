"""Extract a seamless local patch (face / mouth / arm ...) from an edited variant of a base sprite.

usage:
  face_patch.py BASE.png VARIANT.png OUT_PREFIX --region x0,y0,x1,y1 [--alpha BASE_RGBA.png]
                [--thr 22] [--pad 18] [--feather 7] [--max-shift 40]

  BASE.png      the original (un-cut, white-background) generation the variant was edited from
  VARIANT.png   the edit result (same scene, only the region should differ)
  --region      generous box (base pixel coords) that is ALLOWED to change (e.g. whole head for an
                expression, the arm for a wave). Changes outside it are measured and reported, never pasted.
  --alpha       the cut-out RGBA sprite of BASE; the patch alpha is multiplied by its alpha so the
                patch never paints background pixels.

Steps: resize variant to base size -> estimate a similarity transform (shift/scale/small rotation) of the
variant onto the base with ECC, using only pixels OUTSIDE the region -> warp -> per-pixel colour difference
inside the region -> threshold, close, fill, dilate (pad), feather -> RGBA patch cropped to its bbox.

Writes:
  OUT_PREFIX.png        RGBA patch (cropped)
  OUT_PREFIX.json       {x, y, w, h, base_w, base_h, warp, outside_diff_mean, outside_diff_p99, changed_px, ...}
  OUT_PREFIX_check.jpg  [base | variant aligned | base+patch | diff heat] for visual QA
Exit code 0 always; read 'ok' and 'warnings' in the JSON.
"""
import sys, json, argparse
import numpy as np
import cv2
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('base'); ap.add_argument('variant'); ap.add_argument('out')
ap.add_argument('--region', required=True)
ap.add_argument('--alpha', default=None)
ap.add_argument('--thr', type=float, default=22.0)
ap.add_argument('--pad', type=int, default=18)
ap.add_argument('--feather', type=float, default=7.0)
ap.add_argument('--max-shift', type=float, default=40.0)
a = ap.parse_args()

def load_rgb(p):
    im = Image.open(p)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); im = bg
    return np.asarray(im.convert('RGB')).astype(np.float32)

B = load_rgb(a.base)
V = load_rgb(a.variant)
H, W = B.shape[:2]
if V.shape[:2] != (H, W):
    V = cv2.resize(V, (W, H), interpolation=cv2.INTER_LANCZOS4)
x0, y0, x1, y1 = [int(round(float(v))) for v in a.region.split(',')]
x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(W, x1), min(H, y1)
warnings = []

# ---------- alignment (ECC, euclidean = shift + rotation; then refine scale by a small search) ----------
s = 1024 / max(H, W)
bs = cv2.resize(cv2.cvtColor(B.astype(np.uint8), cv2.COLOR_RGB2GRAY), None, fx=s, fy=s, interpolation=cv2.INTER_AREA).astype(np.float32) / 255
vs = cv2.resize(cv2.cvtColor(V.astype(np.uint8), cv2.COLOR_RGB2GRAY), None, fx=s, fy=s, interpolation=cv2.INTER_AREA).astype(np.float32) / 255
msk = np.ones_like(bs, dtype=np.uint8)
mx0, my0, mx1, my1 = [int(v * s) for v in (x0, y0, x1, y1)]
msk[max(0, my0 - 4):my1 + 4, max(0, mx0 - 4):mx1 + 4] = 0
# ignore pure-white background (no texture) to make ECC focus on the figure
msk[(bs > 0.985) & (vs > 0.985)] = 0
warp = np.eye(2, 3, dtype=np.float32)
try:
    cc, warp = cv2.findTransformECC(bs, vs, warp, cv2.MOTION_AFFINE,
                                    (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), msk, 5)
except cv2.error as e:
    warnings.append(f'ECC failed ({e.__class__.__name__}); using identity')
    warp = np.eye(2, 3, dtype=np.float32); cc = None
Wf = warp.copy(); Wf[:, 2] /= s  # to full resolution
shift = float(np.hypot(Wf[0, 2], Wf[1, 2])); scl = float(np.sqrt(abs(np.linalg.det(Wf[:, :2]))))
if shift > a.max_shift or abs(scl - 1) > 0.05:
    warnings.append(f'large misalignment (shift {shift:.1f}px, scale {scl:.3f}); the edit moved the whole image')
Va = cv2.warpAffine(V, Wf, (W, H), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)

# ---------- difference ----------
D = np.abs(cv2.GaussianBlur(B, (0, 0), 1.2) - cv2.GaussianBlur(Va, (0, 0), 1.2)).max(axis=2)
outside = np.ones((H, W), bool); outside[y0:y1, x0:x1] = False
fig = ~((B > 245).all(axis=2) & (Va > 245).all(axis=2))  # ignore white background when reporting
od = D[outside & fig]
outside_mean = float(od.mean()) if od.size else 0.0
outside_p99 = float(np.percentile(od, 99)) if od.size else 0.0
if outside_mean > 6.0:
    warnings.append(f'variant differs outside the region (mean {outside_mean:.1f}); swapping whole images would jitter, patch is still valid')

m = np.zeros((H, W), np.uint8)
m[y0:y1, x0:x1] = (D[y0:y1, x0:x1] > a.thr).astype(np.uint8) * 255
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k, iterations=3)
# drop tiny islands (noise), keep components with area > 0.02% of region
n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
keep = np.zeros_like(m)
min_area = max(60, 0.0002 * (x1 - x0) * (y1 - y0))
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] >= min_area:
        keep[lab == i] = 255
m = keep
# fill holes
ff = m.copy(); h2, w2 = m.shape; fm = np.zeros((h2 + 2, w2 + 2), np.uint8)
cv2.floodFill(ff, fm, (0, 0), 255); m = m | cv2.bitwise_not(ff)
changed = int((m > 0).sum())
if changed == 0:
    warnings.append('no change detected inside the region (edit did nothing?)')
if a.pad > 0:
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * a.pad + 1, 2 * a.pad + 1)))
# keep the patch inside the region with a soft edge
reg = np.zeros((H, W), np.float32); reg[y0:y1, x0:x1] = 1
alpha = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), a.feather) * cv2.GaussianBlur(reg, (0, 0), 3)
if a.alpha:
    sa = np.asarray(Image.open(a.alpha).convert('RGBA')).astype(np.float32)[..., 3] / 255
    if sa.shape != (H, W):
        sa = cv2.resize(sa, (W, H), interpolation=cv2.INTER_LINEAR)
    alpha = alpha * sa
alpha = np.clip(alpha, 0, 1)
ys, xs = np.where(alpha > 0.004)
if len(xs) == 0:
    bx0 = by0 = 0; bx1 = by1 = 1
else:
    bx0, bx1, by0, by1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1
P = np.dstack([Va, alpha * 255]).clip(0, 255).astype(np.uint8)[by0:by1, bx0:bx1]
Image.fromarray(P, 'RGBA').save(a.out + '.png', optimize=True)

# ---------- QA sheet ----------
comp = B * (1 - alpha[..., None]) + Va * alpha[..., None]
heat = cv2.applyColorMap(np.clip(D * 4, 0, 255).astype(np.uint8), cv2.COLORMAP_INFERNO)[..., ::-1].astype(np.float32)
cv2.rectangle(heat, (x0, y0), (x1, y1), (0, 255, 0), 4)
cx0, cy0 = max(0, min(x0, bx0) - 60), max(0, min(y0, by0) - 60)
cx1, cy1 = min(W, max(x1, bx1) + 60), min(H, max(y1, by1) + 60)
tiles = [t[cy0:cy1, cx0:cx1] for t in (B, Va, comp, heat)]
th = 520
tiles = [cv2.resize(t, (int(t.shape[1] * th / t.shape[0]), th), interpolation=cv2.INTER_AREA) for t in tiles]
sheet = np.concatenate([np.pad(t, ((0, 0), (0, 8), (0, 0)), constant_values=255) for t in tiles], axis=1)
Image.fromarray(sheet.clip(0, 255).astype(np.uint8)).save(a.out + '_check.jpg', quality=88)

info = {
    'x': bx0, 'y': by0, 'w': bx1 - bx0, 'h': by1 - by0, 'base_w': W, 'base_h': H,
    'region': [x0, y0, x1, y1], 'warp_full_res': np.round(Wf, 4).tolist(), 'ecc': cc,
    'shift_px': round(shift, 2), 'scale': round(scl, 4),
    'outside_diff_mean': round(outside_mean, 2), 'outside_diff_p99': round(outside_p99, 2),
    'changed_px': changed, 'warnings': warnings, 'ok': changed > 0 and shift <= a.max_shift,
}
json.dump(info, open(a.out + '.json', 'w'), indent=1)
print(json.dumps(info))
