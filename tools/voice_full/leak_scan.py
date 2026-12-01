"""Leak scan: 1 s windows (hop 0.5 s) where (mix - instrumental) correlates > 0.9 with the original vocal stem while
our dry vocal is silent (< -50 dBFS) = original voice reaching the mix unconverted.
usage: leak_scan.py MIX.wav VOCAL.wav"""
import sys, numpy as np, soundfile as sf
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
m, sr = sf.read(sys.argv[1], dtype='float64', always_2d=True); m = m.mean(1)
i = sf.read(SP + '/work/stems/instrumental.wav', dtype='float64', always_2d=True)[0].mean(1)
o = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', always_2d=True)[0].mean(1)
v = sf.read(sys.argv[2], dtype='float64', always_2d=True)[0].mean(1)
n = min(len(m), len(i), len(o), len(v)); d = m[:n] - i[:n]
W, H = sr, sr // 2; flag = []
for k in range(0, n - W, H):
    x, y, z = d[k:k + W], o[k:k + W], v[k:k + W]
    if np.sqrt(np.mean(y ** 2)) < 10 ** (-50 / 20): continue
    c = float(np.dot(x, y) / (np.linalg.norm(x) * np.linalg.norm(y) + 1e-12))
    vz = 20 * np.log10(np.sqrt(np.mean(z ** 2)) + 1e-12)
    if c > 0.9 and vz < -50: flag.append((round(k / sr, 1), round(c, 3), round(vz, 1)))
print('leak windows (start s, corr, our vocal dBFS):', flag if flag else 'none')
