"""Objective QA of a sung vocal against the original vocal stem (same timing).
usage: qa_audio.py OURS_VOCAL.wav ORIG_VOCAL.wav [MIX.wav] [MP4]
Per phrase: holes (frames >25 dB under the phrase median, i.e. stutter gaps), voiced fraction, F0 jumps,
HNR (harmonicity, lower = noisier/raspier); clicks (spiky kurtosis in the >5 kHz band); noise floor in the
vocal rests; mp4-vs-wav audio offset."""
import sys, subprocess, numpy as np, soundfile as sf, librosa, pyworld as pw, parselmouth
from scipy.signal import butter, sosfiltfilt
from scipy.stats import kurtosis

PH = [('hi to wa ka mi dadada', 0.26, 2.42), ('piko bara..bibo bara..', 2.50, 5.62), ('zettai ni sou', 6.72, 7.86),
      ('ha re ru u ya', 7.94, 8.92), ('bido bara..', 8.96, 10.50), ('nino nanana..', 10.56, 12.40),
      ('叮咚', 13.62, 14.20), ('收到云端指令', 15.00, 16.35), ('下凡蓝星', 17.22, 18.20), ('观测凡人习性', 18.28, 19.88)]
RESTS = [(0.0, 0.2), (5.75, 6.6), (14.3, 14.9), (16.5, 17.1)]

def mono(p, sr=44100):
    x, s = sf.read(p, dtype='float64'); x = x.mean(1) if x.ndim > 1 else x
    return librosa.resample(x, orig_sr=s, target_sr=sr) if s != sr else x

def db(v): return 20 * np.log10(np.maximum(v, 1e-9))

def frame_rms(x, sr, hop=0.01):
    h = int(sr * hop); n = len(x) // h
    return db(np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1)))

def f0(x, sr):
    f, t = pw.harvest(x, sr, f0_floor=90, f0_ceil=1100, frame_period=10); return f

def hnr(x, sr, a, b):
    s = parselmouth.Sound(x[int(a * sr):int(b * sr)], sr)
    h = s.to_harmonicity_cc(time_step=0.01, minimum_pitch=100).values[0]
    h = h[h > -100]; return float(np.median(h)) if h.size else float('nan')

sr = 44100
O = mono(sys.argv[1]); R = mono(sys.argv[2]); n = min(len(O), len(R)); O, R = O[:n], R[:n]
eo, er = frame_rms(O, sr), frame_rms(R, sr); fo, fr = f0(O, sr), f0(R, sr)
print(f'{"phrase":24s} | holes ours/orig (longest ms) | voiced ours/orig | F0 jumps>3st ours/orig | HNR dB ours/orig')
for name, a, b in PH:
    i0, i1 = int(a * 100), int(b * 100)
    def holes(e):
        seg = e[i0:i1]; med = np.median(seg[seg > -60]) if (seg > -60).any() else -60
        low = seg < med - 25; runs, cur = [], 0
        for v in low:
            cur = cur + 1 if v else 0; runs.append(cur)
        return int(low.sum()), 10 * max(runs + [0])
    def jumps(f):
        g = f[i0:i1]; v = (g[1:] > 0) & (g[:-1] > 0)
        return int((np.abs(12 * np.log2(np.maximum(g[1:], 1) / np.maximum(g[:-1], 1)))[v] > 3).sum())
    vf = lambda f: float((f[i0:i1] > 0).mean())
    ho, hr = holes(eo), holes(er)
    print(f'{name:24s} | {ho[0]:3d}({ho[1]:3d}) / {hr[0]:3d}({hr[1]:3d}) | {vf(fo):.2f} / {vf(fr):.2f} | {jumps(fo):2d} / {jumps(fr):2d} | {hnr(O, sr, a, b):5.1f} / {hnr(R, sr, a, b):5.1f}')

sos = butter(4, 5000, 'hp', fs=sr, output='sos')
def clicks(x):
    hp = sosfiltfilt(sos, x); w = int(0.004 * sr); out = []
    for i in range(0, len(hp) - w, w // 2):
        s = hp[i:i + w]
        if np.sqrt((s ** 2).mean()) > 10 ** (-60 / 20) and kurtosis(s) > 25: out.append(round(i / sr, 3))
    return out
co, cr = clicks(O), clicks(R)
print('clicks (kurtosis>25 in 4 ms, >5 kHz): ours', len(co), co[:12], '| orig', len(cr))
d1 = np.abs(np.diff(O)); print('max sample step ours %.3f, orig %.3f' % (d1.max(), np.abs(np.diff(R)).max()))
for a, b in RESTS:
    s = O[int(a * sr):int(b * sr)]; print(f'rest {a:.2f}-{b:.2f}: vocal RMS {db(np.sqrt((s**2).mean())):.1f} dBFS, peak {db(np.abs(s).max()):.1f}')

if len(sys.argv) > 4:
    M = mono(sys.argv[3], 16000)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[4], '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
    V = np.frombuffer(raw, np.float32).astype(np.float64); m = min(len(M), len(V))
    ea, eb = np.abs(M[:m]), np.abs(V[:m]); k = 1600
    lags = range(-k, k + 1, 4); c = [np.dot(ea[max(0, l):m + min(0, l)], eb[max(0, -l):m - max(0, l)]) for l in lags]
    best = list(lags)[int(np.argmax(c))]
    print(f'mp4 audio vs wav offset: {best / 16:.2f} ms (positive = mp4 later); mp4 audio {len(V)/16000:.3f}s, wav {len(M)/16000:.3f}s')
