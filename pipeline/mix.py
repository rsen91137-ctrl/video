import os
import sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SP = os.environ.get('MV_WORK', os.path.abspath('.'))
voc_path, out_path = sys.argv[1], sys.argv[2]
shift_ms = float(sys.argv[3]) if len(sys.argv) > 3 else -20
inst, sr = sf.read(SP+'/work/stems/instrumental.wav')
ov, _ = sf.read(SP+'/work/stems/vocals.wav'); ov = ov.mean(1)
v, sr2 = sf.read(voc_path); assert sr2 == sr
v = v.mean(1) if v.ndim > 1 else v
# shift
k = int(abs(shift_ms) / 1000 * sr)
v = np.concatenate([v[k:], np.zeros(k)]) if shift_ms < 0 else np.concatenate([np.zeros(k), v[:-k]])
v = v[:len(inst)]; v = np.pad(v, (0, len(inst) - len(v)))
# high-pass 90 Hz, gentle presence
v = sosfilt(butter(2, 90, 'hp', fs=sr, output='sos'), v)
# level match: RMS over frames where each is active
def act_rms(x):
    f = x[:len(x)//1024*1024].reshape(-1, 1024); r = np.sqrt((f**2).mean(1)); thr = np.percentile(r, 90) * 0.25
    return np.sqrt(np.mean(r[r > thr]**2))
g = act_rms(ov) / act_rms(v)
v = v * g
# simple stereo reverb: exponentially decaying noise IR
rng = np.random.default_rng(0)
L = int(1.3 * sr); t = np.arange(L) / sr
irL = rng.standard_normal(L) * np.exp(-t / 0.35); irR = rng.standard_normal(L) * np.exp(-t / 0.35)
pre = int(0.02 * sr); irL[:pre] = 0; irR[:pre] = 0
irL /= np.sqrt((irL**2).sum()); irR /= np.sqrt((irR**2).sum())
wet = 0.14
vl = v + wet * fftconvolve(v, irL)[:len(v)]
vr = v + wet * fftconvolve(v, irR)[:len(v)]
mix = inst + np.stack([vl, vr], 1)
peak = np.max(np.abs(mix))
if peak > 0.98: mix = mix / peak * 0.98
sf.write(out_path, mix.astype(np.float32), sr)
print('vocal gain', round(g, 3), 'peak', round(peak, 3))
