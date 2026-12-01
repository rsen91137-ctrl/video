"""Align a raw RVC output exactly like the approved sample's rvc4_al.wav (lag measured against rvc4_al on 1-12 s,
where both runs had identical input), then apply post_infer.py's guide-keyed gate (-50 dB, 24 dB, +-60 ms hold).
usage: align_to_sample.py RVC_RAW.wav GUIDE.wav OUT.wav"""
import sys, json, numpy as np, soundfile as sf, librosa
from scipy.ndimage import maximum_filter1d, uniform_filter1d
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
SR = 44100
r, rsr = sf.read(sys.argv[1], dtype='float64', always_2d=True); r = librosa.resample(r.mean(1), orig_sr=rsr, target_sr=SR, res_type='soxr_vhq')
g, gsr = sf.read(sys.argv[2], dtype='float64', always_2d=True); g = g.mean(1); assert gsr == SR
ref, _ = sf.read(SP + '/work/sample/fix/rvc4/rvc4_al.wav', dtype='float64')
a, b = int(1 * SR), int(12 * SR); x = ref[a:b]; best = None
for L in range(-600, 601):
    y = r[a + L:b + L]; c = np.dot(x, y) / (np.linalg.norm(x) * np.linalg.norm(y) + 1e-12)
    if best is None or c > best[1]: best = (L, c)
L = best[0]
N = len(g)
y = r[L:] if L >= 0 else np.concatenate([np.zeros(-L), r])
y = np.pad(y, (0, max(0, N - len(y))))[:N]
F = 441; nf = N // F
ge = 20 * np.log10(np.sqrt(np.mean(g[:nf * F].reshape(nf, F) ** 2, 1)) + 1e-9); ge -= np.percentile(ge, 95)
open_ = maximum_filter1d((ge > -50.0).astype(float), size=13) > 0
att = uniform_filter1d(np.where(open_, 0.0, -24.0), size=5)
gain = 10 ** (np.repeat(att, F) / 20); gain = np.pad(gain, (0, N - len(gain)), constant_values=gain[-1])
sf.write(sys.argv[3], (y * gain).astype(np.float32), SR, subtype='FLOAT')
print(json.dumps({'lag_samples': int(L), 'lag_ms': round(L / SR * 1000, 2), 'corr_vs_rvc4_al': round(float(best[1]), 4)}))
