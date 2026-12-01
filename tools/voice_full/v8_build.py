"""v8 dry vocal: from vocal_full_v6 (before the 神 smoothing), (1) shorten only the wa->ka gaps of choruses A-D
(first-pass PSOLA fill, 20 ms closure kept), (2) rebuild the outro (109.25-122.2 s) as our own chorus-D V3 vocal shifted
by +12.98 s (the original outro repeats chorus D 12.98 s later, filtered and quieter) with the original's outro EQ
(low shelf -6 dB @ 350 Hz, high shelf -4 dB @ 7 kHz). Writes vocal_full_v8.wav."""
import numpy as np, soundfile as sf, parselmouth, librosa
from parselmouth.praat import call
from scipy.signal import sosfilt
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'; V = SP + '/work/full/voice'
SR = 44100; S = lambda t: int(round(t * SR))
v, _ = sf.read(V + '/vocal_full_v6.wav', dtype='float64'); out = v.copy(); N = len(v); X = S(0.008)
def fill(sig, s0, e0, keep=0.02):
    pa, t_end = s0 - 0.10, e0 - keep
    snd = parselmouth.Sound(sig[S(pa):S(s0)], SR); man = call(snd, 'To Manipulation', 0.01, 120, 900)
    dt = call(man, 'Extract duration tier'); call(dt, 'Add point', 0.0, (t_end - pa) / (s0 - pa)); call([man, dt], 'Replace duration tier')
    f = call(man, 'Get resynthesis (overlap-add)').values[0]; L = S(t_end) - S(pa); f = np.pad(f, (0, max(0, L - len(f))))[:L]
    w = np.ones(L); w[:X] = np.linspace(0, 1, X); w[-X:] = np.linspace(1, 0, X)
    sig[S(pa):S(t_end)] = sig[S(pa):S(t_end)] * (1 - w) + f * w
for s0, e0, keep in [(0.88, 0.91, 0.0), (39.72, 39.79, 0.02), (84.94, 85.02, 0.02), (97.91, 97.96, 0.02)]:
    fill(out, s0, e0, keep)
def onsets(x, a, b): return [round(a + t, 2) for t in librosa.onset.onset_detect(y=x[S(a):S(b)], sr=SR, hop_length=256, units='time')]
for a, b in [(0.67, 1.57), (39.55, 40.45), (84.75, 85.65), (97.71, 98.61)]:
    print('onsets v6', onsets(v, a, b), '| v8', onsets(out, a, b))
# outro rebuild
LAG = 12.98; A0, A1 = 109.25, 122.2
src = out[S(A0 - LAG):S(A1 - LAG)].copy()
def shelf(x, f0, gain_db, kind):  # RBJ biquad shelf
    A = 10 ** (gain_db / 40); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / 2 * np.sqrt(2); c = np.cos(w0)
    if kind == 'low':
        b = [A*((A+1)-(A-1)*c+2*np.sqrt(A)*al), 2*A*((A-1)-(A+1)*c), A*((A+1)-(A-1)*c-2*np.sqrt(A)*al)]
        a = [(A+1)+(A-1)*c+2*np.sqrt(A)*al, -2*((A-1)+(A+1)*c), (A+1)+(A-1)*c-2*np.sqrt(A)*al]
    else:
        b = [A*((A+1)+(A-1)*c+2*np.sqrt(A)*al), -2*A*((A-1)+(A+1)*c), A*((A+1)+(A-1)*c-2*np.sqrt(A)*al)]
        a = [(A+1)-(A-1)*c+2*np.sqrt(A)*al, 2*((A-1)-(A+1)*c), (A+1)-(A-1)*c-2*np.sqrt(A)*al]
    sos = np.array([b + a]) / a[0]; sos[0, 3] = 1.0; return sosfilt(sos, x)
src = shelf(shelf(src, 350, -6, 'low'), 7000, -4, 'high')
new = np.zeros(N); new[S(A0):S(A0) + len(src)] = src
def quiet(t, win=0.08):
    i0, i1 = S(t - win), S(t + win); p = out[i0:i1] ** 2 + new[i0:i1] ** 2; h = 220; n = len(p) // h
    return i0 + int(np.argmin(p[:n * h].reshape(n, h).sum(1))) * h + h // 2
ia, ib = quiet(A0 + 0.05), quiet(A1 - 0.05); w = np.zeros(N); w[ia:ib] = 1; r = np.sin(np.linspace(0, np.pi / 2, S(0.015))) ** 2
w[ia - len(r):ia] = r; w[ib:ib + len(r)] = r[::-1]; out = out * (1 - w) + new * w
print('outro splice %.3f-%.3f' % (ia / SR, ib / SR))
sf.write(V + '/vocal_full_v8.wav', out.astype(np.float32), SR, subtype='FLOAT')
