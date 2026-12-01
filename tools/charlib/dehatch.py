"""dehatch.py IMG.png OUT.png --boxes x0,y0,x1,y1 ... [--offset X,Y] [--thr 14] [--k 9] [--dry]
Removes the thin darker hatching strokes the edit model adds inside the pink blush ovals (STYLE: round blush, no hatching).
Inside each box (canvas coords; --offset = patch x,y), a pixel is a stroke if a grey closing (k x k ellipse) makes it
brighter by > thr AND the closed colour is light pink blush AND the pixel itself is rose (hue<=10 or >=330, S>=.12, V>=.6) (hue <=14 or >=335 deg, .10 <= S <= .55, V >= .80).
Stroke pixels (+1 px) are replaced by the closed colour (soft blend). Alpha is kept. Prints the stroke pixel counts."""
import argparse, json
import numpy as np, cv2
from PIL import Image
ap = argparse.ArgumentParser(); ap.add_argument('inp'); ap.add_argument('out')
ap.add_argument('--boxes', nargs='+', required=True); ap.add_argument('--offset', default='0,0')
ap.add_argument('--thr', type=float, default=14); ap.add_argument('--k', type=int, default=9); ap.add_argument('--dry', action='store_true'); ap.add_argument('--debug', default=None)
a = ap.parse_args()
im = Image.open(a.inp); mode = im.mode
A = np.asarray(im.convert('RGBA')).copy(); rgb = A[..., :3].astype(np.float32)
ox, oy = map(int, a.offset.split(',')); H, W = rgb.shape[:2]; counts = []; dbg = []
ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (a.k, a.k))
for b in a.boxes:
    x0, y0, x1, y1 = [int(v) for v in b.split(',')]
    x0, x1, y0, y1 = x0 - ox, x1 - ox, y0 - oy, y1 - oy
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
    if x1 - x0 < 4 or y1 - y0 < 4: counts.append(0); continue
    m = 8; X0, Y0, X1, Y1 = max(0, x0 - m), max(0, y0 - m), min(W, x1 + m), min(H, y1 + m)
    sub = rgb[Y0:Y1, X0:X1]
    cl = cv2.morphologyEx(sub, cv2.MORPH_CLOSE, ker)
    diff = (cl - sub).max(axis=2)
    hsv = cv2.cvtColor(cl / 255.0, cv2.COLOR_RGB2HSV); h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    blush = ((h <= 14) | (h >= 335)) & (s >= 0.10) & (s <= 0.55) & (v >= 0.80)
    ho = cv2.cvtColor(sub / 255.0, cv2.COLOR_RGB2HSV); h0, s0, v0 = ho[..., 0], ho[..., 1], ho[..., 2]
    rose = ((h0 <= 10) | (h0 >= 330)) & (s0 >= 0.12) & (v0 >= 0.60)   # the stroke itself is rose/pink, not orange hair or a brown line
    prot = ((v0 < 0.55) | ((h0 > 14) & (h0 < 45) & (s0 > 0.40))).astype(np.uint8)  # line art, hair, eyes
    prot = cv2.dilate(prot, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) > 0
    st = (diff > a.thr) & blush & rose & ~prot
    inner = np.zeros_like(st); inner[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = True; st &= inner
    counts.append(int(st.sum()))
    before = sub.copy()
    if a.dry or not st.any():
        dbg.append((before, before, st)); continue
    mk = cv2.dilate(st.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))).astype(np.float32)
    mk = np.clip(cv2.GaussianBlur(mk, (0, 0), 0.8) * 1.5, 0, 1)[..., None] * inner[..., None]
    sm = cv2.GaussianBlur(cl, (0, 0), 1.0)
    rgb[Y0:Y1, X0:X1] = sub * (1 - mk) + sm * mk
    dbg.append((before, rgb[Y0:Y1, X0:X1].copy(), st))
A[..., :3] = np.clip(rgb + 0.5, 0, 255).astype(np.uint8)
if not a.dry:
    out = Image.fromarray(A, 'RGBA'); (out if mode == 'RGBA' else out.convert('RGB')).save(a.out)
if a.debug and dbg:
    rows = []
    for b0, b1, st in dbg:
        mm = np.dstack([st * 255.0] * 3)
        row = np.concatenate([b0, np.full((b0.shape[0], 4, 3), 60.0), b1, np.full((b0.shape[0], 4, 3), 60.0), mm], axis=1)
        rows.append(cv2.resize(row, None, fx=2.5, fy=2.5, interpolation=cv2.INTER_NEAREST))
    w = max(r.shape[1] for r in rows)
    rows = [np.pad(r, ((0, 6), (0, w - r.shape[1]), (0, 0)), constant_values=60) for r in rows]
    Image.fromarray(np.clip(np.concatenate(rows, 0), 0, 255).astype(np.uint8)).save(a.debug, quality=88)
print(json.dumps({'in': a.inp.split('/')[-1], 'stroke_px': counts}))
