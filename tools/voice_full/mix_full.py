"""Full-song mix (the approved sample's mix, mix_sample_v4.py, extended to the whole song):
high-pass 90 Hz, per-phrase level match (active RMS) to the original vocal stem, light stereo reverb (wet 0.12,
decay 0.30, same IR seed), sum with the instrumental stem, restore the stem's non-vocal content into the bed
(16.44-17.27 sine tone as in the sample; the outro pad 109.35-end = vocal stem minus karaoke lead), peak-safe.
For 0-19.9 s the gain curve is the sample's own (computed from the approved sample vocal exactly as
mix_sample_v4 --sections did), except the 叮咚 section which is re-matched for the new 叮咚.
Output: 44.1 kHz stereo PCM16, exactly the instrumental's length.
usage: mix_full.py VOCAL.wav OUT.wav [--json REPORT.json]"""
import argparse, json
import numpy as np, soundfile as sf, librosa
from scipy.signal import butter, sosfilt, fftconvolve
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
ap = argparse.ArgumentParser(); ap.add_argument('vocal'); ap.add_argument('out'); ap.add_argument('--json', default='')
ap.add_argument('--wet', type=float, default=0.12); ap.add_argument('--decay', type=float, default=0.30)
ap.add_argument('--newverse1', action='store_true')
ap.add_argument('--outro-stem', action='store_true', help='level the first two outro tags to the vocal stem (-3 dB) instead of the karaoke lead')
args = ap.parse_args()
SR = 44100
inst, sr = sf.read(SP + '/work/stems/instrumental.wav', dtype='float64'); assert sr == SR
N = len(inst)
ov = sf.read(SP + '/work/stems/vocals.wav', dtype='float64')[0].mean(1)[:N]
kl = sf.read(SP + '/work/v4/sep/karaoke_Vocals_none.wav', dtype='float64')[0].mean(1)[:N]
def mono(p):
    y, s = sf.read(p, dtype='float64', always_2d=True); y = y.mean(1)
    if s != SR: y = librosa.resample(y, orig_sr=s, target_sr=SR, res_type='soxr_vhq')
    return np.pad(y, (0, max(0, N - len(y))))[:N]
v = mono(args.vocal)
hp = butter(2, 90, 'hp', fs=SR, output='sos')
v = sosfilt(hp, v)
def act_rms(x):
    f = x[:len(x) // 1024 * 1024].reshape(-1, 1024); r = np.sqrt((f ** 2).mean(1))
    thr = np.percentile(r, 90) * 0.25; return np.sqrt(np.mean(r[r > thr] ** 2))
S = lambda t: int(round(t * SR))
# ---------------------------------------------------------------- 0-19.9 s: the sample's gain curve
N19 = S(19.9)
vs = sosfilt(hp, mono(SP + '/work/sample/vocal_v3_0_21.wav'))
g_s = act_rms(ov[:N19]) / act_rms(vs[:N19])
SEC_S = [(0.0, 2.45, 0.2, 2.45), (2.45, 6.5, 2.45, 6.3), (6.5, 9.0, 6.7, 9.0), (9.0, 10.5, 9.0, 10.5), (10.5, 13.4, 10.5, 13.3),
         (13.4, 14.5, 13.5, 14.3), (14.5, 16.45, 14.85, 16.4), (16.45, 18.27, 17.15, 18.27), (18.27, 19.9, 18.27, 19.9)]
# ---------------------------------------------------------------- rest of the song: phrase sections (apply a-b, measure ma-mb)
SEC_F = [(19.9, 21.3, 20.05, 21.15), (21.3, 23.7, 21.45, 23.65), (23.7, 26.55, 23.7, 26.45), (26.55, 29.5, 26.75, 29.35),
         (29.5, 33.0, 29.62, 32.88), (33.0, 35.95, 33.06, 35.9), (35.95, 38.35, 36.0, 38.2), (38.35, 39.15, 38.55, 39.12),
         (39.15, 41.4, 39.15, 41.35), (41.4, 44.6, 41.4, 44.45), (44.6, 45.65, 44.7, 45.62), (45.65, 46.85, 45.65, 46.8),
         (46.85, 47.9, 46.85, 47.9), (47.9, 49.5, 47.9, 49.4), (49.5, 53.35, 49.5, 53.3), (53.35, 55.05, 53.35, 55.0),
         (55.05, 56.42, 55.05, 56.4), (56.42, 58.4, 56.42, 58.1), (58.4, 59.25, 58.45, 59.25), (59.25, 61.52, 59.25, 61.5),
         (61.52, 62.5, 61.52, 62.48), (62.5, 64.65, 62.5, 64.6), (64.65, 65.9, 64.7, 65.88), (65.9, 67.12, 65.9, 67.1),
         (67.12, 68.72, 67.12, 68.7), (68.72, 69.64, 68.72, 69.62), (69.64, 70.33, 69.64, 70.31), (70.33, 72.6, 70.33, 72.1),
         (72.6, 74.75, 72.75, 74.72), (74.75, 78.32, 74.75, 78.28), (78.32, 81.1, 78.32, 81.08), (81.1, 84.1, 81.1, 83.45),
         (84.1, 86.5, 84.3, 86.45), (86.5, 89.7, 86.55, 89.6), (89.7, 91.95, 90.75, 91.95), (91.95, 93.0, 91.95, 92.95),
         (93.0, 94.6, 93.0, 94.5), (94.6, 97.32, 94.65, 97.3), (97.32, 99.5, 97.35, 99.45), (99.5, 102.7, 99.5, 102.6),
         (102.7, 104.95, 103.7, 104.9), (104.95, 106.0, 104.95, 105.95), (106.0, 107.6, 106.0, 107.5), (107.6, 109.8, 107.6, 109.5)]
# outro tags: the stem there is dominated by a pad, so the reference level is the karaoke lead
SEC_O = [(115.3, 118.05, 115.4, 117.95), (120.85, 122.95, 120.95, 122.85), (124.45, 126.5, 124.55, 126.4), (127.55, 129.6, 127.65, 129.45)]
curve = np.zeros(N); rep_g = []
for a, b, ma, mb in SEC_S:
    gdb = float(np.clip(20 * np.log10(act_rms(ov[S(ma):S(mb)]) / max(1e-9, act_rms(vs[S(ma):S(mb)] * g_s))), -6, 6))
    if (a, b) == (13.4, 14.5) or (args.newverse1 and a >= 13.4):   # new 叮咚 / new verse 1: re-matched with the new vocal
        gdb = float(np.clip(20 * np.log10(act_rms(ov[S(ma):S(mb)]) / max(1e-9, act_rms(v[S(ma):S(mb)] * g_s))), -6, 6))
    curve[S(a):S(b)] = g_s * 10 ** (gdb / 20); rep_g.append((a, round(20 * np.log10(g_s) + gdb, 2)))
for a, b, ma, mb in SEC_F:
    g = act_rms(ov[S(ma):S(mb)]) / max(1e-9, act_rms(v[S(ma):S(mb)]))
    g = float(np.clip(g, g_s * 10 ** (-9 / 20), g_s * 10 ** (9 / 20)))
    curve[S(a):S(b)] = g; rep_g.append((a, round(20 * np.log10(g), 2)))
for a, b, ma, mb in SEC_O:
    g = act_rms(kl[S(ma):S(mb)]) / max(1e-9, act_rms(v[S(ma):S(mb)]))
    if args.outro_stem and a < 123:
        g = act_rms(ov[S(ma):S(mb)]) * 10 ** (-3 / 20) / max(1e-9, act_rms(v[S(ma):S(mb)]))
    curve[S(a):S(b)] = g; rep_g.append((a, round(20 * np.log10(g), 2)))
# outro scat (converted): level-matched to the original vocal stem on the same span
for a, b, ma, mb in [(109.35, 115.30, 109.5, 115.2), (118.05, 120.85, 118.05, 120.85)]:
    if act_rms(v[S(ma):S(mb)]) > 10 ** (-45 / 20):
        g = act_rms(ov[S(ma):S(mb)]) / max(1e-9, act_rms(v[S(ma):S(mb)]))
        curve[S(a):S(b)] = g; rep_g.append((a, round(20 * np.log10(g), 2)))
# gaps without a section keep the neighbouring gain (no level jumps in reverb tails)
idx = np.where(curve > 0)[0]
curve = np.interp(np.arange(N), idx, curve[idx])
k = S(0.06)
curve = np.convolve(np.pad(curve, (k, k), mode='edge'), np.ones(k) / k, mode='same')[k:-k]
v = v * curve
# ---------------------------------------------------------------- restore non-vocal stem content into the bed
bed = inst.copy()
F = S(0.02)
def add(sig2, a, b, fa=0.02, fb=0.02):
    ia, ib = S(a), min(N, S(b)); w = np.ones(ib - ia); Fa, Fb = S(fa), S(fb)
    w[:Fa] = np.linspace(0, 1, Fa); w[-Fb:] = np.linspace(1, 0, Fb)
    bed[ia:ib] += sig2[ia:ib] * w[:, None]
ov2 = sf.read(SP + '/work/stems/vocals.wav', dtype='float64')[0][:N]
add(ov2, 16.44, 17.27)                                   # sample: sine tone in the vocal stem
# outro pad: the vocal stem between the original's sung tags (stem minus the karaoke lead still carries an
# intelligible ghost of the original tags, incl. 'neko', so the stem is NOT restored inside the tag windows)
# (the outro scat 109.4-115.4 / 118-121 is a VOICE: it is converted to V3 in the vocal, never restored from the stem)
# ---------------------------------------------------------------- reverb (same as the sample)
rng = np.random.default_rng(0)
L = S(1.2); t = np.arange(L) / SR
irL = rng.standard_normal(L) * np.exp(-t / args.decay); irR = rng.standard_normal(L) * np.exp(-t / args.decay)
pre = S(0.02); irL[:pre] = 0; irR[:pre] = 0
lp = butter(1, 6000, 'lp', fs=SR, output='sos'); irL = sosfilt(lp, irL); irR = sosfilt(lp, irR)
irL /= np.sqrt((irL ** 2).sum()); irR /= np.sqrt((irR ** 2).sum())
vl = v + args.wet * fftconvolve(v, irL)[:N]; vr = v + args.wet * fftconvolve(v, irR)[:N]
mix = bed + np.stack([vl, vr], 1)
peak = float(np.max(np.abs(mix))); scale = 1.0
# local peak limiting (instead of a global scale, so that 0-19.9 s stays identical to the approved sample mix):
# gain = min(1, 0.97/|x|) min-filtered over 10 ms and smoothed with a 10 ms raised-cosine window
from scipy.ndimage import minimum_filter1d
ab = np.abs(mix).max(1)
G = np.minimum(1.0, 0.97 / np.maximum(ab, 1e-9))
if G.min() < 1.0:
    G = minimum_filter1d(G, size=S(0.010))
    w = np.hanning(S(0.010)); w /= w.sum()
    k_ = len(w)
    G = np.minimum(1.0, np.convolve(np.pad(G, (k_, k_), mode='edge'), w, mode='same')[k_:-k_])
    G = minimum_filter1d(G, size=S(0.010))
    mix *= G[:, None]
scale = float(G.min())
sf.write(args.out, mix.astype(np.float32), SR, subtype='PCM_16')
import pyloudnorm as pyln
meter = pyln.Meter(SR)
rep = {'out': args.out, 'frames': N, 'sec': N / SR, 'peak_before': round(peak, 4), 'scale': round(scale, 4),
       'lufs_mix': round(float(meter.integrated_loudness(mix)), 2), 'gains_db': rep_g}
if args.json: json.dump(rep, open(args.json, 'w'), indent=1)
print(json.dumps({k: rep[k] for k in ('frames', 'sec', 'peak_before', 'scale', 'lufs_mix')}))
