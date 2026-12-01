"""Chorus timbre variants on the RVC vocal: (eq) LTAS match chorus->verse (1/3-oct smoothed, clipped),
(fw) WORLD formant warp of the chorus. usage: timbre.py IN.wav OUTPREFIX"""
import sys, numpy as np, soundfile as sf, pyworld as pw
from scipy.signal import stft, istft
x, sr = sf.read(sys.argv[1], dtype='float64'); pre = sys.argv[2]
S = lambda a: int(a * sr)
CH = (0.0, 13.30)
def ltas(y):
    f, t, Z = stft(y, sr, nperseg=2048, noverlap=1536); P = np.abs(Z) ** 2
    e = P.sum(0); m = e > np.percentile(e, 60)
    return f, 10 * np.log10(P[:, m].mean(1) + 1e-12)
f, Lc = ltas(x[S(0.2):S(12.6)]); _, Lv = ltas(x[S(14.9):S(19.9)])
d = Lv - Lc
# 1/3-octave smoothing in log-frequency
sm = np.zeros_like(d)
for i, fi in enumerate(f):
    if fi < 60: continue
    m = (f > fi * 2 ** (-1 / 6)) & (f < fi * 2 ** (1 / 6)); sm[i] = d[m].mean()
sm = sm - np.median(sm[(f > 300) & (f < 3000)])  # level-neutral
sm = np.clip(sm, -6, 6); sm[f < 700] = 0; sm[f > 12000] = sm[np.argmin(np.abs(f - 12000))]
def apply_eq(y):
    _, _, Z = stft(y, sr, nperseg=2048, noverlap=1536)
    Z *= (10 ** (sm / 20))[:, None]
    _, r = istft(Z, sr, nperseg=2048, noverlap=1536); return r[:len(y)]
def splice(base, seg):
    out = base.copy(); a, b = S(CH[0]), S(CH[1]); F = S(0.04)
    w = np.zeros(len(base)); w[a:b] = 1; w[b:b + F] = np.linspace(1, 0, F)
    return base * (1 - w) + seg * w
eq = apply_eq(x)
sf.write(pre + '_eq.wav', splice(x, eq).astype(np.float32), sr, subtype='FLOAT')
print('eq dB at 250/500/1k/2k/3k/4k/6k/8k:', ' '.join('%.1f' % sm[np.argmin(np.abs(f - q))] for q in (250, 500, 1000, 2000, 3000, 4000, 6000, 8000)))
# formant warp (WORLD) on the chorus span
for warp in (1.05,):
    y = x[:S(13.4)]
    f0, tt = pw.dio(y, sr, f0_floor=100, f0_ceil=1000, frame_period=5); f0 = pw.stonemask(y, f0, tt, sr)
    sp = pw.cheaptrick(y, f0, tt, sr); ap = pw.d4c(y, f0, tt, sr)
    nb = sp.shape[1]; src = np.arange(nb) / warp  # new_sp(f) = sp(f/warp): formants move down by warp
    sp2 = np.stack([np.interp(np.minimum(src, nb - 1), np.arange(nb), r) for r in sp])
    yw = pw.synthesize(f0, sp2, ap, sr, 5)[:len(y)]
    yw *= np.sqrt(np.mean(y ** 2) / np.mean(yw ** 2))
    full = x.copy(); full[:len(yw)] = yw
    sf.write(pre + f'_fw{int(warp*100)}.wav', splice(x, full).astype(np.float32), sr, subtype='FLOAT')
    sf.write(pre + f'_fw{int(warp*100)}eq.wav', splice(x, apply_eq(full)).astype(np.float32), sr, subtype='FLOAT')
