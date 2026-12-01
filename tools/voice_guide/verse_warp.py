"""Verse 1: warp the dereverbed cover onto the original syllable timing, phrase by phrase (pauses are inserted, never
stretched), PSOLA duration tier with piecewise-constant factors between syllable anchors; optional retune to the
original F0 (per-syllable octave kept). Anchors = cover onsets from DTW (pitch/energy) + CTC + spectrogram reading.
usage: verse_warp.py COVER_DRY.wav OUT.wav [--pitch] [--shift S]   (--shift: extra global time shift of the output)"""
import sys, json
import numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
SR = 44100
cov_p, out_p = sys.argv[1], sys.argv[2]
do_pitch = '--pitch' in sys.argv
shift = float(sys.argv[sys.argv.index('--shift') + 1]) if '--shift' in sys.argv else 0.0
y, sr = sf.read(cov_p, dtype='float64', always_2d=True); y = y.mean(1); assert sr == SR
to, fo = np.load(SP + '/work/f0_orig_10ms.npy')
# (cover onset, orig onset) per syllable; last pair of each phrase = phrase end
PHRASES = [
    [('叮', 13.56, 13.64), ('咚', 13.90, 13.86), ('|', 14.22, 14.10)],
    [('收', 15.13, 15.02), ('到', 15.38, 15.26), ('云', 15.585, 15.46), ('端', 15.79, 15.66), ('指', 15.93, 15.84),
     ('令', 16.19, 16.08), ('|', 16.38, 16.32)],
    [('下', 16.96, 17.24), ('凡', 17.16, 17.50), ('蓝', 17.47, 17.68), ('星', 17.80, 17.86), ('_', 18.05, 17.96), ('观', 18.37, 18.30),
     ('测', 18.60, 18.50), ('凡', 18.80, 18.72), ('人', 19.00, 18.92), ('习', 19.15, 19.10), ('性', 19.38, 19.30),
     ('|', 19.80, 19.92)],
]
PRE = 0.05
N = int(21.0 * SR)
out = np.zeros(N)
rep = []
for ph in PHRASES:
    S = np.array([p[1] for p in ph]); D = np.array([p[2] for p in ph])
    a = S[0] - PRE; b = S[-1] + 0.01
    seg = y[int(a * SR):int(b * SR)].copy()
    s_loc = S - a  # anchor times inside seg
    dur = len(seg) / SR
    snd = parselmouth.Sound(seg, SR)
    manip = call(snd, 'To Manipulation', 0.01, 150, 1100)
    dt = call('Create DurationTier', 'dur', 0, dur)
    eps = 0.002
    call(dt, 'Add point', 0.0, 1.0); call(dt, 'Add point', s_loc[0] - eps, 1.0)
    facs = []
    for i in range(len(S) - 1):
        f = float(np.clip((D[i + 1] - D[i]) / (S[i + 1] - S[i]), 0.5, 2.0)); facs.append(round(f, 2))
        call(dt, 'Add point', s_loc[i] + eps, f); call(dt, 'Add point', s_loc[i + 1] - eps, f)
    call([manip, dt], 'Replace duration tier')
    if do_pitch:
        ps = call(manip, 'Extract pitch tier')
        pt = call('Create PitchTier', 'p', 0, dur)
        tt = np.arange(0.005, dur, 0.01)
        # octave shift per syllable from medians (orig times via the anchor map)
        def to_orig(t_loc):
            r = np.interp(t_loc, s_loc, D); m0 = t_loc < s_loc[0]; r[m0] = D[0] - (s_loc[0] - t_loc[m0]); return r
        fn = np.array([call(ps, 'Get value at time', t) for t in tt]); fn = np.nan_to_num(fn, nan=0)
        tor = to_orig(tt); fo_at = np.interp(tor, to, fo)
        kk = np.zeros(len(tt))
        for i in range(len(S) - 1):
            m = (tt >= s_loc[i]) & (tt < s_loc[i + 1]) & (fn > 0) & (fo_at > 0)
            k = int(np.round(np.median(np.log2(fn[m] / fo_at[m])))) if m.sum() >= 2 else 0
            kk[(tt >= s_loc[i]) & (tt < s_loc[i + 1])] = k
        for t, f_n, f_o, k, t_o in zip(tt, fn, fo_at, kk, tor):
            ok = f_o > 0 and np.interp(t_o - 0.02, to, fo) > 0 and np.interp(t_o + 0.02, to, fo) > 0 and t >= s_loc[0] - 0.01
            if ok:
                call(pt, 'Add point', t, f_o * 2 ** k)
            elif f_n > 0:
                call(pt, 'Add point', t, f_n)
        call([manip, pt], 'Replace pitch tier')
    w = call(manip, 'Get resynthesis (overlap-add)').values[0]
    start = D[0] - s_loc[0] + shift  # output t=0 <-> orig time (factor 1 before the first anchor)
    # fades at the phrase edges
    fi, fo_n = int(0.012 * SR), int(0.04 * SR)
    w[:fi] *= np.sin(np.linspace(0, np.pi / 2, fi)) ** 2
    w[-fo_n:] *= np.cos(np.linspace(0, np.pi / 2, fo_n)) ** 2
    i0 = int(round(start * SR)); n = min(len(w), N - i0)
    out[i0:i0 + n] += w[:n]
    rep.append({'units': ''.join(p[0] for p in ph[:-1] if p[0] != '_'), 'cover_span': [round(a, 3), round(b, 3)], 'orig_start': round(start, 3),
                'out_dur': round(len(w) / SR, 3), 'factors': facs})
    print(rep[-1], flush=True)
sf.write(out_p, out.astype(np.float32), SR, subtype='FLOAT')
json.dump(rep, open(out_p.replace('.wav', '.json'), 'w'), ensure_ascii=False, indent=1)
