"""Outro fix, step 2: splice the levelled outro conversion over the whole scat + 本当にそう tag (109.35-121.0 s) and
fill the RVC dropout at about 110.78-111.08 s by PSOLA-lengthening the preceding vowel. Writes vocal_full_v6.wav."""
import numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'; V = SP + '/work/full/voice'
SR = 44100; S = lambda t: int(round(t * SR))
cur, _ = sf.read(V + '/vocal_full_v5.wav', dtype='float64'); N = len(cur)
y, ysr = sf.read(V + '/outro_fix/rvc_outro.wav', dtype='float64'); y = y.mean(1) if y.ndim > 1 else y
if ysr != SR:
    import librosa; y = librosa.resample(y, orig_sr=ysr, target_sr=SR)
new = np.zeros(N); A = S(108.9); new[A:A + len(y)] = y[:N - A]   # lag measured as -0.9 ms: ignore
def act(x, h=2205):
    n = len(x) // h; r = np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1)); r = r[r > r.max() * 0.1]; return float(np.sqrt((r ** 2).mean()))
new *= act(cur[S(109.35):S(121.0)]) / act(new[S(109.35):S(121.0)])
# fill the dropout: lengthen 110.55-110.78 to 110.55-111.08 (PSOLA), crossfade 15 ms at both ends
a, b, c = 110.55, 110.78, 111.08
snd = parselmouth.Sound(new[S(a):S(b)], SR)
man = call(snd, 'To Manipulation', 0.01, 120, 900)
dt = call(man, 'Extract duration tier'); call(dt, 'Add point', 0.0, (c - a) / (b - a)); call([man, dt], 'Replace duration tier')
fill = call(man, 'Get resynthesis (overlap-add)').values[0]
L = S(c) - S(a); fill = np.pad(fill, (0, max(0, L - len(fill))))[:L]
X = S(0.015); w = np.ones(L); w[:X] = np.linspace(0, 1, X); w[-X:] = np.linspace(1, 0, X)
seg = new[S(a):S(c)]; new[S(a):S(c)] = seg * (1 - w) + fill * w
# splice 109.35-121.0 at quiet points
def quiet(t, win=0.06):
    i0, i1 = S(t - win), S(t + win); p = cur[i0:i1] ** 2 + new[i0:i1] ** 2; h = 220; n = len(p) // h
    return i0 + int(np.argmin(p[:n * h].reshape(n, h).sum(1))) * h + h // 2
ia, ib = quiet(109.35), quiet(121.0); w = np.zeros(N); w[ia:ib] = 1; r = np.sin(np.linspace(0, np.pi / 2, X)) ** 2
w[ia - X:ia] = r; w[ib:ib + X] = r[::-1]; out = cur * (1 - w) + new * w
sf.write(V + '/vocal_full_v6.wav', out.astype(np.float32), SR, subtype='FLOAT')
O, _ = sf.read(SP + '/work/stems/vocals.wav', dtype='float64'); O = O.mean(1)
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)
print('splice %.3f-%.3f' % (ia / SR, ib / SR))
for t in list(np.arange(110.5, 111.2, 0.1)) + list(np.arange(115.2, 115.9, 0.1)):
    print(f'{t:6.1f} v5 {db(cur[S(t):S(t+.1)]):6.1f} v6 {db(out[S(t):S(t+.1)]):6.1f} stem {db(O[S(t):S(t+.1)]):6.1f}')
