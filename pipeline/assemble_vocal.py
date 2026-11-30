"""Relocate a converted vocal (cover timeline) onto the original song timeline.

- Smooth monotone DTW map orig->cover from F0 alignment.
- "Stretch zones" (local slope far from 1) are re-timed continuously with WORLD.
- Elsewhere the vocal is cut into short sub-phrases (split at energy minima) that are
  shifted by their local median offset, with short crossfades.
"""
import sys, json
import numpy as np, soundfile as sf, librosa, pyworld as pw
from scipy.ndimage import median_filter

vocal_path, dtw_path, out_path = sys.argv[1], sys.argv[2], sys.argv[3]
ORIG_DUR = 134.118
MAXLEN = 2.5

y, sr = sf.read(vocal_path)
if y.ndim > 1:
    y = y.mean(1)
wp = np.load(dtw_path)

grid = np.arange(0, ORIG_DUR, 0.02)
svc_of = np.interp(grid, wp[:, 0], wp[:, 1])
off = median_filter(svc_of - grid, size=41, mode='nearest')
svc_of = np.maximum.accumulate(grid + off)
offset = svc_of - grid
slope = median_filter(np.gradient(svc_of, grid), size=51, mode='nearest')

def orig_of_svc(s):
    return np.interp(s, svc_of, grid)

# stretch zones in orig time
zmask = np.abs(slope - 1) > 0.15
zones = []
i = 0
while i < len(grid):
    if zmask[i]:
        j = i
        while j < len(grid) and zmask[j]:
            j += 1
        if grid[j - 1] - grid[i] > 1.2:
            zones.append([float(grid[i]), float(grid[j - 1])])
        i = j
    else:
        i += 1
print('stretch zones (orig):', zones)

def in_zone(t):
    return any(a <= t <= b for a, b in zones)

# energy & phrase segmentation of the vocal
hop = int(0.01 * sr)
rms = librosa.feature.rms(y=y, frame_length=4 * hop, hop_length=hop)[0]
db = 20 * np.log10(rms + 1e-9)
act = db > (np.percentile(db, 95) - 35)
phr = []
i, n = 0, len(act)
while i < n:
    if act[i]:
        j = i
        while j < n and (act[j] or (j + 12 < n and act[j:j + 12].any())):
            j += 1
        phr.append([i, j])
        i = j
    else:
        i += 1

def split(a, b):
    if (b - a) / 100 <= MAXLEN:
        return [[a, b]]
    lo, hi = a + int(0.25 * (b - a)), b - int(0.25 * (b - a))
    k = lo + int(np.argmin(db[lo:hi]))
    return split(a, k) + split(k, b)

subs = []
for a, b in phr:
    if (b - a) > 8:
        subs += split(a, b)
subs = [[a / 100, b / 100] for a, b in subs]

out = np.zeros(int(ORIG_DUR * sr) + sr)

def fade_window(L, f):
    w = np.ones(L)
    f = min(f, L // 2)
    if f > 0:
        r = np.sin(np.linspace(0, np.pi / 2, f)) ** 2
        w[:f] = r
        w[-f:] = r[::-1]
    return w

report = []
XF = 0.02
for s0, s1 in subs:
    o0, o1 = orig_of_svc(s0), orig_of_svc(s1)
    # clip against zones: keep only the part outside zones
    for za, zb in zones:
        if o0 < za < o1:
            o1 = za
        if o0 < zb < o1:
            o0 = zb
        if za <= o0 and o1 <= zb:
            o0 = o1  # fully inside
    if o1 - o0 < 0.05:
        continue
    m = (grid >= o0) & (grid <= o1)
    d = float(np.median(offset[m])) if m.any() else float(np.interp(o0, grid, offset))
    ss0, ss1 = o0 + d, o1 + d
    a = int(max(ss0 - XF, 0) * sr); b = int((ss1 + XF) * sr)
    seg = y[a:b] * fade_window(b - a, int(XF * sr))
    dst = int(max(o0 - XF, 0) * sr)
    e = min(dst + len(seg), len(out))
    out[dst:e] += seg[:e - dst]
    report.append([round(o0, 2), round(o1, 2), round(d, 3)])

# WORLD re-timing for zones
fp = 5.0
for za, zb in zones:
    oa, ob = za - XF, zb + XF
    sa, sb = np.interp(oa, grid, svc_of), np.interp(ob, grid, svc_of)
    a = int(max(sa - 0.1, 0) * sr); b = int((sb + 0.1) * sr)
    seg = y[a:b].astype(np.float64)
    f0, t = pw.harvest(seg, sr, f0_floor=120, f0_ceil=1100, frame_period=fp)
    sp = pw.cheaptrick(seg, f0, t, sr)
    ap = pw.d4c(seg, f0, t, sr)
    out_t = np.arange(oa, ob, fp / 1000)
    src_t = np.interp(out_t, grid, svc_of) - a / sr
    idx = np.clip(np.round(src_t / (fp / 1000)).astype(int), 0, len(f0) - 1)
    syn = pw.synthesize(np.ascontiguousarray(f0[idx]), np.ascontiguousarray(sp[idx]),
                        np.ascontiguousarray(ap[idx]), sr, fp)
    # level match to source segment
    src_rms = np.sqrt(np.mean(y[int(sa * sr):int(sb * sr)] ** 2) + 1e-12)
    syn_rms = np.sqrt(np.mean(syn ** 2) + 1e-12)
    syn = syn * (src_rms / syn_rms) * fade_window(len(syn), int(XF * sr))
    dst = int(oa * sr)
    e = min(dst + len(syn), len(out))
    out[dst:e] += syn[:e - dst]
    report.append(['zone', round(za, 2), round(zb, 2), 'svc', round(float(sa), 2), round(float(sb), 2)])

out = out[:int(ORIG_DUR * sr)]
peak = np.max(np.abs(out))
if peak > 0.99:
    out = out / peak * 0.99
sf.write(out_path, out.astype(np.float32), sr)
json.dump(report, open(out_path.replace('.wav', '_report.json'), 'w'), indent=1)
print('subphrases', len(subs), 'placed', len([r for r in report if r[0] != 'zone']))
for r in report:
    if r[0] == 'zone' or abs(r[2] - 0.1) > 0.15:
        print(r)
