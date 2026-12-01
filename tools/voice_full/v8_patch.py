"""v8 outro patch: the original outro inserts a tag at 115.35-116.7 s that chorus D does not have, and the だらららら
tag at 120.85-122.95; take those from v7 (levelled re-conversion) and v5 (tag conversion), both with the outro EQ."""
import numpy as np, soundfile as sf
from scipy.signal import sosfilt
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'; V = SP + '/work/full/voice'
SR = 44100; S = lambda t: int(round(t * SR))
v8, _ = sf.read(V + '/vocal_full_v8.wav', dtype='float64'); v7, _ = sf.read(V + '/vocal_full_v7.wav', dtype='float64'); v5, _ = sf.read(V + '/vocal_full_v5.wav', dtype='float64')
def shelf(x, f0, g, kind):
    A = 10 ** (g / 40); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / 2 * np.sqrt(2); c = np.cos(w0); r = 2 * np.sqrt(A) * al
    if kind == 'low': b = [A*((A+1)-(A-1)*c+r), 2*A*((A-1)-(A+1)*c), A*((A+1)-(A-1)*c-r)]; a = [(A+1)+(A-1)*c+r, -2*((A-1)+(A+1)*c), (A+1)+(A-1)*c-r]
    else: b = [A*((A+1)+(A-1)*c+r), -2*A*((A-1)+(A+1)*c), A*((A+1)+(A-1)*c-r)]; a = [(A+1)-(A-1)*c+r, 2*((A-1)-(A+1)*c), (A+1)-(A-1)*c-r]
    sos = np.array([b + a]) / a[0]; sos[0, 3] = 1.0; return sosfilt(sos, x)
eq = lambda x: shelf(shelf(x, 350, -6, 'low'), 7000, -4, 'high')
out = v8.copy(); N = len(out)
def put(src, a, b, xf=0.02):
    seg = np.zeros(N); i0 = S(a - 0.3); seg[i0:S(b + 0.3)] = eq(src[i0:S(b + 0.3)])
    w = np.zeros(N); w[S(a):S(b)] = 1; X = S(xf); r = np.sin(np.linspace(0, np.pi / 2, X)) ** 2
    w[S(a) - X:S(a)] = r; w[S(b):S(b) + X] = r[::-1]; return out * (1 - w) + seg * w
out = put(v7, 115.35, 116.70); out = put(v5, 120.85, 122.95)
sf.write(V + '/vocal_full_v8b.wav', out.astype(np.float32), SR, subtype='FLOAT'); print('ok')
