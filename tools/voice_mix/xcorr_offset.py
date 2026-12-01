"""Estimate the time offset of a vocal (e.g. the cover) vs the original vocal by cross-correlating
log-energy / onset envelopes in windows.  usage: xcorr_offset.py REF.wav CAND.wav [win_s] [t0] [t1]
Positive lag = CAND is LATE vs REF (cand_time = orig_time + lag)."""
import sys, numpy as np, soundfile as sf, librosa
ref_p, cand_p = sys.argv[1], sys.argv[2]
win = float(sys.argv[3]) if len(sys.argv) > 3 else 6.0
t0 = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0
t1 = float(sys.argv[5]) if len(sys.argv) > 5 else 66.0
SR = 16000; HOP = 80  # 5 ms
def env(p):
    y, sr = sf.read(p, dtype='float32', always_2d=True); y = y.mean(1)
    y = librosa.resample(y, orig_sr=sr, target_sr=SR)
    on = librosa.onset.onset_strength(y=y, sr=SR, hop_length=HOP, n_mels=64, fmax=7000)
    S = librosa.feature.rms(y=y, frame_length=400, hop_length=HOP)[0]
    return on, np.log(S + 1e-4)
ro, rl = env(ref_p); co, cl = env(cand_p)
fps = SR / HOP
maxlag = int(0.4 * fps)
def best(a, b):
    a = (a - a.mean()) / (a.std() + 1e-9); b = (b - b.mean()) / (b.std() + 1e-9)
    lags = range(-maxlag, maxlag + 1); cs = []
    for L in lags:
        if L >= 0: x, z = a[:len(a) - L], b[L:]
        else: x, z = a[-L:], b[:len(b) + L]
        n = min(len(x), len(z)); cs.append(np.dot(x[:n], z[:n]) / n)
    i = int(np.argmax(cs)); return list(lags)[i] / fps, cs[i]
for s in np.arange(t0, t1 - win + 1e-6, win / 2):
    a, b = int(s * fps), int((s + win) * fps)
    lo, co_ = best(ro[a:b], co[a:b + 0])
    ll, cl_ = best(rl[a:b], cl[a:b])
    print(f"{s:6.1f}-{s+win:6.1f}s  onset-lag {lo*1000:+5.0f} ms (r={co_:.2f})  logE-lag {ll*1000:+5.0f} ms (r={cl_:.2f})")
