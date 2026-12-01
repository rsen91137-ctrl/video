"""Chorus A (0-13.62 s): dereverbed original lead with ONLY the changed syllables patched from the dereverbed cover.
Patch alignment by cross-correlation (onset + log-energy envelopes), pitch check vs the original F0 (PSOLA retune
if any patched syllable is > 0.5 st off), level match, equal-power crossfades at low-energy boundary points.
usage: chorus_patch.py BASE_DRY.wav COVER_DRY.wav OUT.wav"""
import sys, json
import numpy as np, soundfile as sf, librosa, parselmouth
from parselmouth.praat import call
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
SR = 44100
base_p, cov_p, out_p = sys.argv[1:4]
def mono(p):
    y, sr = sf.read(p, dtype='float64', always_2d=True); assert sr == SR; return y.mean(1)
base, cov = mono(base_p), mono(cov_p)
N = len(base)
_p = parselmouth.Sound(base, SR).to_pitch_ac(0.01, 120, 1100)
to, fo = _p.xs(), _p.selected_array['frequency']
syl = [s for s in json.load(open(SP + '/work/orig_syllables_fixed.json')) if s['sec'] == 'chorusA']
HOP = 220  # 5 ms
def envs(y):
    on = librosa.onset.onset_strength(y=y, sr=SR, hop_length=HOP, n_mels=64, fmax=8000)
    e = librosa.feature.rms(y=y, frame_length=1024, hop_length=HOP, center=True)[0]
    return on, np.log(e + 1e-4)
def z(a): return (a - a.mean()) / (a.std() + 1e-9)
def xcorr_lag(a, b, lo, hi, lag_lo=0.0, lag_hi=0.25):
    fa, fb = envs(base[int(a * SR):int(b * SR)]), None
    best = None
    for L in np.arange(lag_lo, lag_hi + 1e-9, 0.005):
        fb = envs(cov[int((a + L) * SR):int((b + L) * SR)])
        n = min(len(fa[0]), len(fb[0]))
        c = np.mean(z(fa[0][:n]) * z(fb[0][:n])) + np.mean(z(fa[1][:n]) * z(fb[1][:n]))
        if best is None or c > best[1]: best = (L, c)
    return best
def frame_db(y, a, b, w=0.005):
    i0, i1 = int(a * SR), int(b * SR); f = int(w * SR)
    seg = y[i0:i1]; n = len(seg) // f
    return 20 * np.log10(np.sqrt((seg[:n * f].reshape(n, f) ** 2).mean(1)) + 1e-9)
def f0_of(y, t0):
    p = parselmouth.Sound(y, SR).to_pitch_ac(0.01, 120, 1100)
    return p.xs() + t0, p.selected_array['frequency']
def st_dev(fc, fo_):
    d = 12 * np.log2(fc / fo_); return d - 12 * np.round(d / 12)
def retune(y, t0, ons, b):
    """PSOLA: map y (starting at song time t0) onto the original F0 contour, keeping y's octave."""
    snd = parselmouth.Sound(y, SR)
    manip = call(snd, 'To Manipulation', 0.01, 200, 1100)
    ps = call(manip, 'Extract pitch tier')
    dur = len(y) / SR
    pt = call('Create PitchTier', 'p', 0, dur)
    n_pts = 0
    for ts in np.arange(0.005, dur, 0.01):
        f_o = np.interp(ts + t0, to, fo)
        f_n = call(ps, 'Get value at time', ts)
        # only where the original is voiced at this time (and its neighbours) and ours is voiced
        t = ts + t0
        if f_o > 0 and np.interp(t - 0.02, to, fo) > 0 and np.interp(t + 0.02, to, fo) > 0 and ons[0] - 0.03 <= t <= b:
            k = oct_shift(t)
            call(pt, 'Add point', ts, f_o * 2 ** k); n_pts += 1
        elif f_n == f_n and f_n > 0:
            call(pt, 'Add point', ts, f_n); n_pts += 1
    if n_pts == 0: return y
    # keep unvoiced/other regions at their own pitch: add own-pitch points just outside corrected spans
    call([manip, pt], 'Replace pitch tier')
    out = call(manip, 'Get resynthesis (overlap-add)').values[0]
    out = np.pad(out, (0, max(0, len(y) - len(out))))[:len(y)]
    return out
rep = {}
g = base.copy()
OCT = []
def oct_shift(t):
    for (a_, b_, k) in OCT:
        if a_ <= t < b_: return k
    return OCT[0][2] if t < OCT[0][0] else OCT[-1][2]
# (name, orig region [a,b], start-boundary search window, end-boundary search window, syllable onsets)
PATCHES = [('ka mi', 0.80, 1.50, (0.84, 0.92), (1.30, 1.48), [0.92, 1.12]),
           ('ha re ru u ya', 7.70, 8.98, (7.76, 7.94), (8.74, 8.96), [7.96, 8.08, 8.20, 8.38, 8.58])]
for name, a, b, sw, ew, ons in PATCHES:
    lag, c = xcorr_lag(a, b, a, b)
    seg = cov[int((a - 0.3 + lag) * SR):int((b + 0.3 + lag) * SR)].copy()  # cover aligned to orig time a-0.3
    t_seg0 = a - 0.3
    # pitch check per syllable (orig-voiced frames)
    tc, fc = f0_of(seg, t_seg0)
    devs = []
    for i, on in enumerate(ons):
        en = ons[i + 1] if i + 1 < len(ons) else min(on + 0.3, b)
        m = (tc >= on + 0.02) & (tc < en - 0.01) & (fc > 0)
        fo_i = np.interp(tc[m], to, fo); mm = fo_i > 0
        devs.append(float(np.median(np.abs(st_dev(fc[m][mm], fo_i[mm])))) if mm.sum() >= 2 else None)
    need = any(d is not None and d > 0.5 for d in devs)
    OCT.clear()
    for i, on in enumerate(ons):
        en = ons[i + 1] if i + 1 < len(ons) else b
        m = (tc >= on) & (tc < en) & (fc > 0); fo_i = np.interp(tc[m], to, fo); mm = fo_i > 0
        k = int(np.round(np.median(np.log2(fc[m][mm] / fo_i[mm])))) if mm.sum() >= 2 else 0
        OCT.append((on - 0.03 if i == 0 else on, en, k))
    if need:
        seg = retune(seg, t_seg0, ons, b)
        tc2, fc2 = f0_of(seg, t_seg0)
        devs2 = []
        for i, on in enumerate(ons):
            en = ons[i + 1] if i + 1 < len(ons) else min(on + 0.3, b)
            m = (tc2 >= on + 0.02) & (tc2 < en - 0.01) & (fc2 > 0)
            fo_i = np.interp(tc2[m], to, fo); mm = fo_i > 0
            devs2.append(float(np.median(np.abs(st_dev(fc2[m][mm], fo_i[mm])))) if mm.sum() >= 2 else None)
    else:
        devs2 = devs
    full_c = np.zeros(N); i0 = int(t_seg0 * SR); full_c[i0:i0 + len(seg)] = seg[:N - i0]
    # boundaries at the minimum of the summed energy
    def bmin(w):
        e = 10 ** (frame_db(g, *w) / 10) + 10 ** (frame_db(full_c, *w) / 10)
        k = int(np.argmin(np.convolve(e, np.ones(3) / 3, 'same'))); return w[0] + (k + 0.5) * 0.005
    t_s, t_e = bmin(sw), bmin(ew)
    # level: active RMS (frames above -40 dB re peak) of the region
    def arms(y):
        s = y[int(t_s * SR):int(t_e * SR)]; f = int(0.02 * SR); n = len(s) // f
        r = np.sqrt((s[:n * f].reshape(n, f) ** 2).mean(1)); r = r[r > r.max() * 0.01]; return np.sqrt(np.mean(r ** 2))
    gain = arms(g) / max(1e-9, arms(full_c))
    full_c *= gain
    # equal-power crossfades (25 ms) centred on the boundaries
    F = int(0.025 * SR); w = np.zeros(N)
    s0, e0 = int(t_s * SR) - F // 2, int(t_e * SR) - F // 2
    ramp = np.sin(np.linspace(0, np.pi / 2, F)) ** 2
    w[s0:s0 + F] = ramp; w[s0 + F:e0] = 1; w[e0:e0 + F] = ramp[::-1]
    g = g * np.sqrt(1 - w) + full_c * np.sqrt(w)
    rep[name] = {'lag_s': round(float(lag), 3), 'xcorr': round(float(c), 3), 'start': round(t_s, 3), 'end': round(t_e, 3),
                 'gain': round(float(gain), 3), 'pitch_dev_st': [None if d is None else round(d, 2) for d in devs],
                 'retuned': need, 'pitch_dev_after': [None if d is None else round(d, 2) for d in devs2]}
    print(name, rep[name], flush=True)
sf.write(out_p, g.astype(np.float32), SR, subtype='FLOAT')
json.dump(rep, open(out_p.replace('.wav', '.json'), 'w'), indent=1)
