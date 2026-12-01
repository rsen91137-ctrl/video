"""Final V3 vocal from the rvc4 run: 'hi' +7 dB (0.24-0.37), 'ko' onset +6 dB (2.72-2.79), optional TTS-sung 叮咚.
usage: final_vocal.py OUT.wav [--ding]"""
import sys, numpy as np, soundfile as sf
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
x, sr = sf.read(SP + '/work/sample/fix/rvc4/rvc4_al.wav', dtype='float64'); N = len(x)
S = lambda a: int(round(a * sr))
def gain(a, b, f, db):
    e = np.ones(N); i0, i1, F = S(a), S(b), S(f); g = 10 ** (db / 20)
    e[i0:i1] = g; e[i0 - F:i0] = np.linspace(1, g, F); e[i1:i1 + F] = np.linspace(g, 1, F); return e
x = x * gain(0.24, 0.37, 0.015, 7.0) * gain(2.72, 2.79, 0.01, 6.0)
if '--ding' in sys.argv:
    d, _ = sf.read(SP + '/work/sample/fix/sung_ding.wav', dtype='float64')
    rms = lambda y: np.sqrt(np.mean(y[np.abs(y) > 1e-4] ** 2))
    a, b = S(13.45), S(14.30)
    d = d[:N] * rms(x[a:b]) / rms(d[a:b])
    w = np.zeros(N); F = S(0.03); w[a:b] = 1; w[a - F:a] = np.linspace(0, 1, F); w[b:b + F] = np.linspace(1, 0, F)
    x = x * (1 - w) + d * w
sf.write(sys.argv[1], x.astype(np.float32), sr, subtype='FLOAT')
print('ok', sys.argv[1])
