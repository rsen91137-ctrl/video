"""guide_0_21.wav = patched chorus (dry original lead) + warped/retuned verse (dry cover), level-matched, 44.1 kHz mono."""
import sys, json
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
SR = 44100; N = int(21.0 * SR)
ch_p, ve_p, out_p = sys.argv[1:4]
def mono(p, n=N):
    y, sr = sf.read(p, dtype='float64', always_2d=True); assert sr == SR; y = y.mean(1); return np.pad(y, (0, max(0, n - len(y))))[:n]
ch, ve = mono(ch_p), mono(ve_p)
stem = mono(SP + '/work/stems/vocals.wav')
def arms(y, a, b):
    s = y[int(a * SR):int(b * SR)]; f = int(0.02 * SR); n = len(s) // f
    r = np.sqrt((s[:n * f].reshape(n, f) ** 2).mean(1)); r = r[r > r.max() * 0.03]; return float(np.sqrt(np.mean(r ** 2)))
r_o = arms(stem, 13.6, 19.95) / arms(stem, 0.2, 12.6)
g_v = r_o * arms(ch, 0.2, 12.6) / arms(ve, 13.6, 19.95)
# chorus ends with the held 'na' (fade 13.60-13.64); verse starts with the 'd' closure of 叮
e0, fl = int(13.60 * SR), int(0.04 * SR)
ch[e0:e0 + fl] *= np.cos(np.linspace(0, np.pi / 2, fl)) ** 2; ch[e0 + fl:] = 0
g = ch + ve * g_v
g = sosfiltfilt(butter(4, 70, 'hp', fs=SR, output='sos'), g)
fi = int(0.01 * SR); g[:fi] *= np.linspace(0, 1, fi)
g[int(20.3 * SR):] *= 0  # nothing after the verse line in this window
g *= 0.5 / np.max(np.abs(g))
sf.write(out_p, g.astype(np.float32), SR, subtype='PCM_16')
print('verse gain', round(g_v, 3), 'r_o', round(r_o, 3), 'peak-normalised to -6 dBFS; dur', len(g) / SR)
