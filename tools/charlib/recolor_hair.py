"""Recolour the brick-red hair shadow of the Claude-musume character (design B) to burnt orange.

usage: recolor_hair.py IN.png OUT.png [--target C8561E] [--hue-max 13.5] [--debug PREFIX]
                       [--exclude x0,y0,x1,y1 ...] [--include x0,y0,x1,y1 ...]

Works on white-background generations and on RGBA cut-outs (alpha is kept unchanged).

How it decides what is hair (no hand-made masks, so it can be re-applied to other images of the character):
  1. shadow candidates: warm, saturated, mid-dark pixels (hue 2-24 deg, S >= .5, .42 <= V <= .875). This catches
     the brick hair shadow, but also the shading of the red-orange skirt panel / ribbon / underskirt, which has
     exactly the same brick colour.
  2. connected components of that mask; a component is "brick" if its MEDIAN hue is 6..--hue-max (13.5 deg) and
     its MEDIAN saturation >= --sat-min (0.74). Regions whose medians fail (the burnt-orange / muted rust shadows
     that are already fine, e.g. #BC5B39 in the full-body image) are never touched, even when single noisy pixels
     dip below the thresholds.
  3. material test: in cel shading a shadow touches (or sits across one line from) the base colour of the SAME
     material. Each brick component's surrounding ring (2..--ring px, line art ignored) is classified into
       hair base   (hue 20.5-28, V >= .90)      e.g. #F37E36 / #F08A4E
       panel base  (hue 15-20.5, V .82-.935)    e.g. #E7692D  (skirt front panel, ribbon, underskirt)
       gold trim   (hue 30-55, S >= .35)
       background  (white, or transparent in a cut-out)
     score = (hair + 0.5*background - 1.5*panel - 0.7*gold) / ring + 0.1*(12.5 - median hue)
     (the panel shading is ~2 deg more orange than the hair brick); hair when score > 0 and there is some hair or
     background evidence at all. Lips, blush, eyes and the flowers never qualify (wrong hue/saturation or no hair
     evidence); --exclude / --include boxes force a decision for unusual images.
  4. recolour = colour offset (target - brick reference) weighted per pixel by phi = barycentric weight between
     the brick colour and the nearest neutral anchor colour (line art, white, cream, hair base, burnt orange ...).
     Anti-aliased edges and the thin strand lines inside the shadow keep their blend; texture is preserved.

Writes OUT.png and prints a JSON summary. --debug PREFIX also writes PREFIX_map.jpg (magenta = recoloured hair
brick, cyan = brick kept as clothing, blue = already burnt-orange hair shadow) and PREFIX_components.json.
"""
import argparse, json
import numpy as np, cv2
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('inp'); ap.add_argument('out')
ap.add_argument('--target', default='C8561E', help='hex colour of the burnt-orange hair shadow')
ap.add_argument('--hue-max', type=float, default=13.5, help='a component is brick if its median hue (deg) is below this')
ap.add_argument('--sat-min', type=float, default=0.74, help='... and its median saturation is at least this (saturated brick, not the muted rust shadow)')
ap.add_argument('--ring', type=int, default=18, help='ring width (px) used for the material test')
ap.add_argument('--min-area', type=int, default=120)
ap.add_argument('--attach', type=int, default=28, help='small brick specks within this distance of recoloured hair join it')
ap.add_argument('--exclude', nargs='*', default=[], help='boxes x0,y0,x1,y1 that are never recoloured')
ap.add_argument('--include', nargs='*', default=[], help='boxes x0,y0,x1,y1 whose brick components are treated as hair')
ap.add_argument('--debug', default=None)
a = ap.parse_args()

im = Image.open(a.inp)
has_alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
im = im.convert('RGBA') if has_alpha else im.convert('RGB')
A = np.asarray(im)
rgb = A[..., :3].astype(np.float32)
alpha = A[..., 3].astype(np.float32) / 255 if has_alpha else np.ones(A.shape[:2], np.float32)
H, W = rgb.shape[:2]
hsv = cv2.cvtColor(rgb / 255.0, cv2.COLOR_RGB2HSV)
hh, ss, vv = hsv[..., 0], hsv[..., 1], hsv[..., 2]
opaque = alpha > 0.5

def boxes(lst):
    m = np.zeros((H, W), bool)
    for b in lst:
        x0, y0, x1, y1 = [int(float(v)) for v in b.split(',')]
        m[max(0, y0):min(H, y1), max(0, x0):min(W, x1)] = True
    return m
excl = boxes(a.exclude)
incl = boxes(a.include)

# ---------- 1. candidate shadow pixels ----------
cand = (hh >= 2) & (hh <= 24) & (ss >= 0.50) & (vv >= 0.42) & (vv <= 0.875) & opaque
cand8 = cv2.morphologyEx(cand.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(cand8, connectivity=8)

# ---------- ring classes ----------
dark = (vv < 0.35) & opaque
hairbase = (hh >= 20.5) & (hh <= 28) & (ss >= 0.55) & (vv >= 0.90) & opaque
panelbase = (hh >= 15) & (hh < 20.5) & (ss >= 0.65) & (vv >= 0.82) & (vv <= 0.935) & opaque
gold = (hh >= 30) & (hh <= 55) & (ss >= 0.35) & (vv >= 0.55) & opaque
whitebg = ((ss < 0.04) & (vv > 0.97)) | ~opaque

comps = []
R = a.ring
ker_ring = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * R + 1, 2 * R + 1))
ker_in = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
for i in range(1, n):
    x, y, w, h, area = [int(v) for v in st[i]]
    if area < a.min_area:
        continue
    sel = lab[y:y + h, x:x + w] == i
    med_h = float(np.median(hh[y:y + h, x:x + w][sel]))
    med_s = float(np.median(ss[y:y + h, x:x + w][sel]))
    med_v = float(np.median(vv[y:y + h, x:x + w][sel]))
    c = {'id': i, 'bbox': [x, y, x + w, y + h], 'area': area, 'med_hsv': [round(med_h, 2), round(med_s, 3), round(med_v, 3)],
         'brick': (6.0 <= med_h < a.hue_max) and med_s >= a.sat_min}
    # ring (only needed for brick and for burnt-orange regions shown in the debug map)
    x0, y0 = max(0, x - R - 2), max(0, y - R - 2); x1, y1 = min(W, x + w + R + 2), min(H, y + h + R + 2)
    m = (lab[y0:y1, x0:x1] == i).astype(np.uint8)
    ring = (cv2.dilate(m, ker_ring) > 0) & ~(cv2.dilate(m, ker_in) > 0)
    ring &= ~dark[y0:y1, x0:x1]
    nh = int((ring & hairbase[y0:y1, x0:x1]).sum())
    npn = int((ring & panelbase[y0:y1, x0:x1]).sum())
    ng = int((ring & gold[y0:y1, x0:x1]).sum())
    nw = int((ring & whitebg[y0:y1, x0:x1]).sum())
    nr = int(ring.sum())
    c.update({'ring': nr, 'hair': nh, 'panel': npn, 'gold': ng, 'white': nw})
    # hair evidence: hair base and background next to it; clothing evidence: panel base and gold trim.
    # The redder the component the more hair-like (the panel shading is ~2 deg more orange than the hair brick).
    hair_ev = nh + 0.5 * nw
    cloth_ev = 1.5 * npn + 0.7 * ng
    score = (hair_ev - cloth_ev) / max(nr, 1) + 0.1 * (12.5 - med_h)
    is_hair = (hair_ev >= max(25, 0.02 * nr)) and score > 0
    c['score'] = round(float(score), 3)
    cx0, cy0, cx1, cy1 = c['bbox']
    if incl[cy0:cy1, cx0:cx1][sel].mean() > 0.5:
        is_hair = True
    c['hair_material'] = bool(is_hair)
    comps.append(c)

M = np.zeros((H, W), bool)
kept_cloth = np.zeros((H, W), bool)
burnt_hair = np.zeros((H, W), bool)
for c in comps:
    x0, y0, x1, y1 = c['bbox']
    sel = lab[y0:y1, x0:x1] == c['id']
    if c['brick'] and c['hair_material']:
        M[y0:y1, x0:x1] |= sel
    elif c['brick']:
        kept_cloth[y0:y1, x0:x1] |= sel
    elif c['hair_material']:
        burnt_hair[y0:y1, x0:x1] |= sel

# small brick specks next to recoloured hair (tiny shadow slivers between strands)
if M.any() and a.attach > 0:
    near = cv2.dilate(M.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * a.attach + 1, 2 * a.attach + 1))) > 0
    small_ids = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] < a.min_area]
    for i in small_ids:
        x, y, w, h, area = [int(v) for v in st[i]]
        sel = lab[y:y + h, x:x + w] == i
        if np.median(hh[y:y + h, x:x + w][sel]) < a.hue_max and near[y:y + h, x:x + w][sel].mean() > 0.5:
            M[y:y + h, x:x + w] |= sel
M &= ~excl

summary = {'in': a.inp, 'out': a.out, 'size': [W, H], 'components': len(comps),
           'hair_brick_components': int(sum(1 for c in comps if c['brick'] and c['hair_material'])),
           'clothing_brick_components_kept': int(sum(1 for c in comps if c['brick'] and not c['hair_material']))}

out = rgb.copy()
if M.any():
    # brick reference colour from the interior of the mask
    core = cv2.erode(M.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    if core.sum() < 200:
        core = M
    S = np.median(rgb[core], axis=0)
    T = np.array([int(a.target[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
    dS_core = np.sqrt(((rgb[core] - S) ** 2).sum(1))
    rS = float(np.clip(np.percentile(dS_core, 80), 6, 18))
    hb = rgb[hairbase & opaque]
    hair_base_col = np.median(hb, axis=0) if len(hb) > 500 else np.array([243, 126, 54], np.float32)
    anchors = np.array([
        [30, 12, 8], [12, 10, 10], [45, 38, 40],         # line art, black, black satin
        [255, 255, 255], [248, 238, 220], [235, 215, 190],  # white, cream, shaded cream
        hair_base_col, [231, 105, 45], [255, 186, 110],    # hair base, panel base, hair highlight
        T, [196, 91, 45], [188, 91, 57],                   # burnt-orange shadows (target and existing)
        [222, 172, 92], [255, 230, 218],                   # gold, skin
    ], np.float32)
    rA = 6.0
    region = cv2.dilate(M.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) > 0
    region &= ~excl
    P = rgb[region]
    dS = np.maximum(np.sqrt(((P - S) ** 2).sum(1)) - rS, 0)
    dA = np.sqrt(((P[:, None, :] - anchors[None]) ** 2).sum(2)).min(1)
    dA = np.maximum(dA - rA, 0)
    phi = dA / (dS + dA + 1e-6)
    # outside the hard mask only fringe blends may move (never a whole different colour region)
    inM = M[region]
    phi = np.where(inM, phi, np.minimum(phi, 0.85))
    out[region] = np.clip(P + phi[:, None] * (T - S), 0, 255)
    changed = np.abs(out - rgb).max(2) > 2
    summary.update({'brick_ref_rgb': [round(float(v), 1) for v in S], 'target_rgb': T.astype(int).tolist(),
                    'brick_radius': round(rS, 1), 'hair_base_rgb': [round(float(v), 1) for v in hair_base_col],
                    'mask_px': int(M.sum()), 'changed_px': int(changed.sum())})
    if changed.any():
        ys, xs = np.where(changed)
        summary['changed_bbox'] = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
else:
    summary.update({'mask_px': 0, 'changed_px': 0, 'note': 'no brick-red hair shadow found; image copied unchanged'})

res = out.round().clip(0, 255).astype(np.uint8)
if has_alpha:
    res = np.dstack([res, A[..., 3]])
Image.fromarray(res, 'RGBA' if has_alpha else 'RGB').save(a.out, optimize=True)

if a.debug:
    vis = (rgb * 0.35 + 165).astype(np.uint8)
    vis[burnt_hair] = (40, 120, 255)
    vis[kept_cloth] = (0, 220, 220)
    vis[M] = (255, 0, 200)
    s = 1000 / max(H, W)
    Image.fromarray(cv2.resize(vis, (int(W * s), int(H * s)), interpolation=cv2.INTER_AREA)).save(a.debug + '_map.jpg', quality=88)
    big = sorted(comps, key=lambda c: -c['area'])
    json.dump(big, open(a.debug + '_components.json', 'w'), indent=0)
print(json.dumps(summary))
