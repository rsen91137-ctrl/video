"""New RVC guide: guide_hybrid chorus (+ 'hi' +6 dB, 'bi' restored from the stem) + TTS-sung verse (sung_BBB)."""
import numpy as np, soundfile as sf, json
from scipy.signal import butter, sosfiltfilt
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
SR = 44100; N = int(21 * SR)
g, _ = sf.read(SP + '/work/sample/guide_v3/guide_hybrid.wav', dtype='float64')
st, _ = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', frames=N); st = st.mean(1)
sv, _ = sf.read(SP + '/work/sample/fix/sung_BBB.wav', dtype='float64')
S = lambda a: int(round(a * SR))
rms = lambda x: float(np.sqrt(np.mean(x ** 2)))
k = rms(g[S(13.6):S(14.1)]) / rms(st[S(13.6):S(14.1)])
def ramp_env(a, b, f, db):
    e = np.ones(N); i0, i1, F = S(a), S(b), S(f)
    e[i0:i1] = 10 ** (db / 20); e[i0 - F:i0] = np.linspace(1, 10 ** (db / 20), F); e[i1:i1 + F] = np.linspace(10 ** (db / 20), 1, F)
    return e
out = g.copy()
out *= ramp_env(0.22, 0.38, 0.02, 6.0)                      # 'hi'
kb = rms(g[S(4.34):S(4.46)]) / rms(st[S(4.34):S(4.46)])     # 'bi' level from 'bo'
w = np.zeros(N); a, b, F = S(4.12), S(4.28), S(0.015)
w[a:b] = 1; w[a - F:a] = np.linspace(0, 1, F); w[b:b + F] = np.linspace(1, 0, F)
out = out * (1 - w) + st * kb * w
fo = np.ones(N); fo[S(14.40):S(14.50)] = np.linspace(1, 0, S(14.50) - S(14.40)); fo[S(14.50):] = 0
out = out * fo + sv[:N] * k
out = sosfiltfilt(butter(4, 70, 'hp', fs=SR, output='sos'), out)
pk = float(np.max(np.abs(out)))
if pk > 0.9: out *= 0.9 / pk
sf.write(SP + '/work/sample/fix/guide_v4.wav', out.astype(np.float32), SR, subtype='PCM_16')
print(json.dumps({'k_stem_to_guide_db': round(20 * np.log10(k), 1), 'k_bi_db': round(20 * np.log10(kb), 1), 'peak': round(pk, 3)}))
