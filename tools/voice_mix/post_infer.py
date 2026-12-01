"""Post-process an RVC output: resample to 44.1 kHz, measure/remove any latency vs the guide, cut to the song
window 0-21 s (sample 0 == song 0.0 s).  Optionally attenuate residual noise where the GUIDE is silent
(smooth downward expander keyed by the guide envelope; never touches sung regions).
usage: post_infer.py RVC_OUT.wav GUIDE.wav OUT.wav [--gate] [--gate-db -50] [--max-att 24]"""
import argparse, json
import numpy as np, soundfile as sf, librosa
from scipy.ndimage import maximum_filter1d, uniform_filter1d

ap = argparse.ArgumentParser()
ap.add_argument('rvc')
ap.add_argument('guide')
ap.add_argument('out')
ap.add_argument('--gate', action='store_true')
ap.add_argument('--gate-db', type=float, default=-50.0, help='guide level (dB re guide peak-active) below which we attenuate')
ap.add_argument('--max-att', type=float, default=24.0)
ap.add_argument('--end', type=float, default=21.0)
args = ap.parse_args()
SR = 44100
N = int(args.end * SR)
r, rsr = sf.read(args.rvc, dtype='float64', always_2d=True)
r = r.mean(1)
if rsr != SR:
    r = librosa.resample(r, orig_sr=rsr, target_sr=SR, res_type='soxr_vhq')
g, gsr = sf.read(args.guide, dtype='float64', always_2d=True)
g = g.mean(1)
if gsr != SR:
    g = librosa.resample(g, orig_sr=gsr, target_sr=SR, res_type='soxr_vhq')
H = 220  # 5 ms


def env(x):
    n = len(x) // H
    return np.log(np.sqrt(np.mean(x[:n * H].reshape(n, H) ** 2, 1)) + 1e-5)


eg, er = env(g[:N]), env(r[:N])
n = min(len(eg), len(er))
a = (eg[:n] - eg[:n].mean()) / eg[:n].std()
b = (er[:n] - er[:n].mean()) / er[:n].std()
best = max(range(-40, 41), key=lambda L: np.dot(a[max(0, -L):n - max(0, L)], b[max(0, L):n - max(0, -L)]))
lag_env = best * H / SR
# refine with waveform cross-correlation around the envelope lag (+-6 ms) on band-limited signals
seg = slice(int(0.2 * SR), min(N, len(r), len(g)) - int(0.2 * SR))
gg = g[seg]
cands = range(best * H - 260, best * H + 261, 2)
def xc(L):
    rr = r[seg.start + L: seg.stop + L] if L >= 0 else np.concatenate([np.zeros(-L), r[seg.start:seg.stop + L]])
    m = min(len(rr), len(gg))
    return np.dot(gg[:m], rr[:m]) / (np.linalg.norm(gg[:m]) * np.linalg.norm(rr[:m]) + 1e-9)
xcs = [(L, xc(L)) for L in cands]
Lb, cb = max(xcs, key=lambda t: t[1])
lag = Lb / SR
# output aligned: out[t] = r[t + lag]
k = Lb
if k >= 0:
    y = r[k:]
else:
    y = np.concatenate([np.zeros(-k), r])
y = np.pad(y, (0, max(0, N - len(y))))[:N]
info = {'rvc_sr': rsr, 'rvc_len_s': round(len(r) / SR, 3), 'lag_env_ms': round(lag_env * 1000, 1), 'lag_ms': round(lag * 1000, 2),
        'xcorr_at_lag': round(float(cb), 3)}
if args.gate:
    # guide envelope (10 ms RMS, dB re the guide's 95th percentile), dilated so onsets/tails are never touched
    F = 441
    nf = N // F
    ge = 20 * np.log10(np.sqrt(np.mean(np.pad(g, (0, max(0, N - len(g))))[:nf * F].reshape(nf, F) ** 2, 1)) + 1e-9)
    ge -= np.percentile(ge, 95)
    open_ = ge > args.gate_db
    open_ = maximum_filter1d(open_.astype(float), size=13) > 0  # +-60 ms hold around any guide activity
    att_db = np.where(open_, 0.0, -args.max_att)
    att_db = uniform_filter1d(att_db, size=5)  # ~50 ms smoothing of the gain curve
    gain = 10 ** (np.repeat(att_db, F) / 20)
    gain = np.pad(gain, (0, N - len(gain)), constant_values=gain[-1])
    y = y * gain
    info['gate_closed_pct'] = round(float(np.mean(att_db < -1) * 100), 1)
sf.write(args.out, y.astype(np.float32), SR, subtype='FLOAT')
info['out'] = args.out
print(json.dumps(info))
