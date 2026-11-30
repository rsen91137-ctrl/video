"""Splice re-sung segments (already timbre-converted) into the aligned vocal track.

usage: splice.py base_vocal.wav out.wav seg.wav:clip_start:region_a:region_b [...]
Each segment's clip time 0 corresponds to original time clip_start. A fine offset is
estimated by matching its F0 contour to the original vocal F0 in the region.
"""
import os
import sys
import numpy as np, soundfile as sf, parselmouth

SP = os.environ.get('MV_WORK', os.path.abspath('.'))
base_path, out_path = sys.argv[1], sys.argv[2]
segs = [s.split(':') for s in sys.argv[3:]]

base, sr = sf.read(base_path)
base = base.mean(1) if base.ndim > 1 else base
to, fo = np.load(SP + '/work/f0_orig_10ms.npy')

def semis(f):
    return np.where(f > 0, 12 * np.log2(np.maximum(f, 1) / 440), np.nan)

so = semis(fo)
XF = int(0.04 * sr)

for path, cs, ra, rb in segs:
    cs, ra, rb = float(cs), float(ra), float(rb)
    y, s2 = sf.read(path)
    y = y.mean(1) if y.ndim > 1 else y
    if s2 != sr:
        import librosa
        y = librosa.resample(y, orig_sr=s2, target_sr=sr)
    p = parselmouth.Sound(y, sr).to_pitch_ac(time_step=0.01, pitch_floor=120, pitch_ceiling=1100, voicing_threshold=0.5)
    tc, fc = p.xs() + cs, p.selected_array['frequency']
    sc = semis(fc)
    best = (0.0, 9e9, 0)
    for lag in np.arange(-0.4, 0.401, 0.01):
        m = (to >= ra) & (to <= rb)
        x = so[m]
        z = np.interp(to[m], tc + lag, np.nan_to_num(sc, nan=-99))
        z[z < -90] = np.nan
        v = ~np.isnan(x) & ~np.isnan(z)
        if v.sum() < 40:
            continue
        d = np.abs(x[v] - z[v]); d = np.minimum(d, np.abs(d - 12))
        med = float(np.median(d))
        if med < best[1]:
            best = (float(lag), med, int(v.sum()))
    lag = best[0]
    print(f'{path.split("/")[-1]}: best lag {lag*1000:.0f} ms, median |dSemi| {best[1]:.2f} over {best[2]} frames')
    # place segment: orig time t <- clip time (t - cs - lag)
    a, b = int(ra * sr), int(rb * sr)
    src_a = int((ra - cs - lag) * sr)
    seg = np.zeros(b - a)
    lo = max(0, -src_a)
    hi = min(b - a, len(y) - src_a)
    if hi > lo:
        seg[lo:hi] = y[src_a + lo: src_a + hi]
    # level-match to the existing vocal level around the region (use active RMS of whole base)
    w = np.ones(b - a)
    w[:XF] = np.linspace(0, 1, XF); w[-XF:] = np.linspace(1, 0, XF)
    base[a:b] = base[a:b] * (1 - w) + seg * w

sf.write(out_path, base.astype(np.float32), sr)
print('wrote', out_path)
