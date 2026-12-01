"""Coarse lag of the MiniMax cover vs the original for each section (template xcorr of onset+logE envelopes)."""
import sys, numpy as np, soundfile as sf, librosa
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
SR = 16000; HOP = 160  # 10 ms
def env(p):
    y, sr = sf.read(p, dtype='float32', always_2d=True); y = y.mean(1)
    y = librosa.resample(y, orig_sr=sr, target_sr=SR)
    on = librosa.onset.onset_strength(y=y, sr=SR, hop_length=HOP, n_mels=64, fmax=7000)
    S = librosa.feature.rms(y=y, frame_length=640, hop_length=HOP)[0]
    return on, np.log(S + 1e-4)
ro, rl = env(SP + '/work/stems/vocals.wav'); co, cl = env(SP + '/work/cover/sep_v1/cover_v1_vocals.wav')
z = lambda a: (a - a.mean()) / (a.std() + 1e-9)
SECS = [('chorusA', 0.2, 12.7), ('verse1', 13.5, 19.95), ('verse2+3', 20.0, 26.9), ('pre1', 26.8, 36.2), ('pre1b', 36.0, 39.3),
        ('chorusB', 39.1, 51.8), ('post', 53.2, 59.2), ('bridge1', 59.2, 66.2), ('bridge2', 65.9, 72.5), ('pre2', 72.7, 84.2),
        ('chorusC', 84.2, 97.6), ('chorusD', 97.3, 109.3)]
for name, a, b in SECS:
    i0, i1 = int(a * 100), int(b * 100)
    best = []
    for L in range(-1000, 1201, 2):
        j0, j1 = i0 + L, i1 + L
        if j0 < 0 or j1 > len(co): continue
        c = np.mean(z(ro[i0:i1]) * z(co[j0:j1])) + np.mean(z(rl[i0:i1]) * z(cl[j0:j1]))
        best.append((c, L))
    best.sort(reverse=True)
    top = []
    for c, L in best:
        if all(abs(L - l2) > 50 for _, l2 in top): top.append((c, L))
        if len(top) == 3: break
    print(f'{name:9s} {a:6.2f}-{b:6.2f}  ' + '  '.join(f'lag {L/100:+6.2f}s r={c:.2f}' for c, L in top))
