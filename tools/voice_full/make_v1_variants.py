"""Two more verse-1 guide variants + the outro scat, for ONE RVC run.
B 'original first': the original singer's continuous verse 1; only the changed WORDS (云端指, 下凡, 观测凡人) are whole-word
  units from the V3 TTS takes: one uniform stretch per word + the original's pitch contour over that span (Praat PSOLA),
  spliced at the consonant onsets with 12 ms crossfades, level + brightness matched to the original around them.
C 'natural speech-rap': the V3 TTS phrases in their own spoken rhythm/intonation: one uniform stretch per phrase (start and
  end aligned only), register shifted to the melody and the contour blended 50 % toward it (PSOLA, no WORLD).
O outro scat (108.9-121.5): the vocal stem; 'ni ni nya nya nya' (118.07) replaced by the cover's 'ha re ru u ya' (chorus-D take).
usage: make_v1_variants.py OUT.wav MAP.json"""
import sys, json, numpy as np, soundfile as sf, parselmouth, librosa
from parselmouth.praat import call
from scipy.signal import butter, sosfiltfilt, stft, istft
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
V = SP + '/work/full/voice'; T = SP + '/work/sample/fix/tts'
SR = 44100
S = lambda t: int(round(t * SR))
ot, of0 = np.load(SP + '/work/orig_f0.npy'); mo = of0 > 0
g5 = sf.read(V + '/guide_full_v5.wav', dtype='float64')[0]
k_orig = json.load(open(V + '/alt_map_v5.json'))['k_orig']
stem = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', always_2d=True)[0].mean(1)
sv = np.zeros(S(21.0)); _s = sf.read(SP + '/work/sample/guide_v3/stemverse_12_21_dry.wav', dtype='float64', always_2d=True)[0].mean(1)
sv[S(12.0):S(12.0) + len(_s)] = _s[:S(21.0) - S(12.0)]
def tts(fid):
    y, sr = sf.read(f'{T}/out/{fid}.wav', dtype='float64'); return librosa.resample(y, orig_sr=sr, target_sr=SR, res_type='soxr_vhq')
def ctc(fid): return json.load(open(f'{T}/ctc_{fid}.json'))
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
def psola(y, a, b, tgt_len, pitch_fn):
    """PSOLA: segment y[a:b] (s) stretched uniformly to tgt_len, pitch tier values replaced by pitch_fn(src_times, vals)"""
    pad = 0.03
    yy = np.concatenate([np.zeros(S(0.2)), y, np.zeros(S(0.2))]); a, b = a + 0.2, b + 0.2
    snd = parselmouth.Sound(yy[S(a - pad):S(b + pad)], SR)
    manip = call(snd, 'To Manipulation', 0.01, 90, 900)
    f = tgt_len / (b - a)
    dt = call('Create DurationTier', 'd', 0, snd.duration)
    call(dt, 'Add point', 0.0, 1.0); call(dt, 'Add point', pad - 0.001, 1.0)
    call(dt, 'Add point', pad + 0.001, f); call(dt, 'Add point', snd.duration - pad - 0.001, f)
    call(dt, 'Add point', snd.duration - pad + 0.001, 1.0); call(dt, 'Add point', snd.duration, 1.0)
    call([manip, dt], 'Replace duration tier')
    pt = call(manip, 'Extract pitch tier'); n = call(pt, 'Get number of points')
    times = np.array([call(pt, 'Get time from index', i + 1) for i in range(n)])
    vals = np.array([call(pt, 'Get value at index', i + 1) for i in range(n)])
    newv = pitch_fn(times - pad, vals, f)
    npt = call('Create PitchTier', 'p', 0, snd.duration)
    for ti, vi in zip(times, newv): call(npt, 'Add point', ti, float(vi))
    call([manip, npt], 'Replace pitch tier')
    out = call(manip, 'Get resynthesis (overlap-add)').values[0]
    k = S(pad); return out[k:k + S(tgt_len)]
def melody(t):
    return np.interp(t, ot[mo], of0[mo])
def tilt_match(x, ref):
    """match the HF (3-8 kHz) / mid (0.3-3 kHz) balance of x to ref with a smooth shelf (+-6 dB)"""
    def ratio(z):
        f, P = np.fft.rfftfreq(len(z), 1 / SR), np.abs(np.fft.rfft(z)) ** 2
        return 10 * np.log10(P[(f > 3000) & (f < 8000)].sum() / max(1e-12, P[(f > 300) & (f < 3000)].sum()))
    d = float(np.clip(ratio(ref) - ratio(x), -6, 6))
    f_, t_, Z = stft(x, SR, nperseg=1024, noverlap=768)
    g = 10 ** (d * 0.5 * (1 + np.tanh((f_ - 2500) / 700)) / 20)
    _, y = istft(Z * g[:, None], SR, nperseg=1024, noverlap=768); return y[:len(x)], round(d, 1)
# ------------------------------------------------------------------ B
B = np.zeros(S(21.0))
for a, b in [(13.50, 14.40), (14.85, 16.45), (17.20, 18.28), (18.28, 19.95)]:   # sung spans only (no 16.44-17.27 sine tone)
    w = np.zeros(len(B)); F = S(0.02); w[S(a):S(b)] = 1; w[S(a):S(a) + F] = np.linspace(0, 1, F); w[S(b) - F:S(b)] = np.linspace(1, 0, F)
    B = B + sv * w
UNITS = [('云端指', '002', 0.41, 0.885, 15.435, 16.035), ('下凡', '003', 0.25, 0.62, 17.235, 17.665), ('观测凡人', '004', 0.05, 0.79, 18.300, 19.050)]
repB = []
for word, fid, sa, sb, ta, tb in UNITS:
    y = tts(fid)
    def pf(st, vals, f, ta=ta):
        tg = ta + st * f                      # target time of each pitch point
        fo = melody(tg); sm = np.convolve(np.log(fo), np.ones(5) / 5, mode='same'); return np.exp(sm)
    u = psola(y, sa, sb, tb - ta, pf)
    ref = sv[S(ta - 0.25):S(tb + 0.25)]
    u, d = tilt_match(u, ref)
    u *= rms(sv[S(ta):S(tb)]) / rms(u)
    seg = np.zeros(len(B)); seg[S(ta):S(ta) + len(u)] = u[:len(B) - S(ta)]
    F = S(0.012); w = np.zeros(len(B)); i0, i1 = S(ta), S(tb)
    w[i0 - F // 2:i0 - F // 2 + F] = np.linspace(0, 1, F); w[i0 - F // 2 + F:i1 - F // 2] = 1; w[i1 - F // 2:i1 - F // 2 + F] = np.linspace(1, 0, F)
    B = B * (1 - w) + seg * w
    repB.append({'word': word, 'tts': fid, 'stretch': round((tb - ta) / (sb - sa), 2), 'tilt_db': d})
# ------------------------------------------------------------------ C
PHR = [('叮咚', '000', 0.02, None, 13.62, 14.06, 2), ('收到云端指令', '002', 0.08, None, 14.98, 16.30, 6),
       ('下凡蓝星', '003', 0.24, None, 17.20, 18.20, 4), ('观测凡人习性', '004', 0.04, None, 18.27, 19.86, 6)]
Cv = np.zeros(S(21.0)); repC = []
for txt, fid, sa, _, ta, tb, nch in PHR:
    y = tts(fid); cc = ctc(fid)
    last = cc[nch - 1]['end']
    # end of the phrase in the take: energy decay after the last character
    a0 = S(cc[nch - 1]['start']); seg = y[a0:a0 + S(0.8)]; h = S(0.01); n = len(seg) // h
    e = 20 * np.log10(np.sqrt((seg[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-9); pk = e.max(); q = 0; k_end = n
    for i in range(3, n):
        q = q + 1 if e[i] < pk - 30 else 0
        if q >= 4: k_end = i - 3; break
    if nch < len(cc): k_end = min(k_end, int((cc[nch]['start'] - 0.03 - cc[nch - 1]['start']) * 100))
    sb = cc[nch - 1]['start'] + k_end * 0.01
    f_ = (tb - ta) / (sb - sa)
    # register shift to the melody, contour blended 50 % toward it
    snd = parselmouth.Sound(y[S(sa):S(sb)], SR); p = snd.to_pitch_ac(0.01, 90, 900); fv = p.selected_array['frequency']
    tts_med = np.median(12 * np.log2(fv[fv > 0] / 440)) if (fv > 0).any() else 0
    tg = np.linspace(ta, tb, 200); mel_med = np.median(12 * np.log2(melody(tg) / 440))
    shift = mel_med - tts_med
    def pf(st, vals, f, ta=ta, shift=shift):
        tgt = ta + st * f; fo = melody(tgt)
        lv = np.log2(np.maximum(vals, 1.0)) + shift / 12
        return 2 ** (0.5 * lv + 0.5 * np.log2(fo))
    u = psola(y, sa, sb, tb - ta, pf)
    u *= rms(stem[S(ta):S(tb)]) / rms(u) / 1.4
    F = S(0.015); u[:F] *= np.linspace(0, 1, F); u[-S(0.04):] *= np.linspace(1, 0, S(0.04))
    Cv[S(ta):S(ta) + len(u)] += u[:len(Cv) - S(ta)]
    repC.append({'phrase': txt, 'tts': fid, 'stretch': round(f_, 2), 'register_shift_st': round(float(shift), 1)})
# ------------------------------------------------------------------ outro scat with the hareruya patch
cov = sf.read(V + '/cover_song_dry.wav', dtype='float64')[0]
O = stem[S(108.9):S(121.5)].copy()
sh = 118.07 - 105.04
# xcorr refine of the patch position (+-0.12 s) on the log-energy envelope
def env(x):
    h = S(0.005); n = len(x) // h; return np.log(np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-4)
src = cov[S(104.75):S(106.0)]
best = None
for L in np.arange(-0.12, 0.121, 0.005):
    tgt = stem[S(104.75 + sh + L):S(106.0 + sh + L)]
    a_, b_ = env(src), env(tgt); n = min(len(a_), len(b_))
    c = np.corrcoef(a_[:n], b_[:n])[0, 1]
    if best is None or c > best[1]: best = (L, c)
L = best[0]
pa, pb = 117.98 + 0.0, 118.98        # patch span in song time (from the end of 'sou' to before 'bi')
seg = cov[S(pa - sh - L):S(pb - sh - L)].copy()
# pitch: PSOLA onto the stem's melody over the span (the cover-D take is already on the chorus melody)
segs_ = parselmouth.Sound(seg, SR); man = call(segs_, 'To Manipulation', 0.01, 120, 1100); ptt = call(man, 'Extract pitch tier')
n_ = call(ptt, 'Get number of points'); tms = np.array([call(ptt, 'Get time from index', i + 1) for i in range(n_)])
vls = np.array([call(ptt, 'Get value at index', i + 1) for i in range(n_)])
fo = melody(pa + tms); d = 12 * np.log2(vls / fo); d = d - 12 * np.round(d / 12)
npt = call('Create PitchTier', 'p', 0, segs_.duration)
for ti, vi, di in zip(tms, vls, d): call(npt, 'Add point', ti, float(vi * 2 ** (-di / 12) if abs(di) > 0.5 else vi))
call([man, npt], 'Replace pitch tier'); seg = call(man, 'Get resynthesis (overlap-add)').values[0][:len(seg)]
seg *= rms(stem[S(pa):S(pb)]) / rms(seg)
w = np.zeros(len(O)); i0, i1, F = S(pa - 108.9), S(pb - 108.9), S(0.025)
w[i0 - F // 2:i0 - F // 2 + F] = np.linspace(0, 1, F); w[i0 - F // 2 + F:i1 - F // 2] = 1; w[i1 - F // 2:i1 - F // 2 + F] = np.linspace(1, 0, F)
pseg = np.zeros(len(O)); pseg[i0:i0 + len(seg)] = seg[:len(O) - i0]
O = O * (1 - w) + pseg * w
# ------------------------------------------------------------------ guide
hp = butter(4, 70, 'hp', fs=SR, output='sos')
def tl(var, scale):
    x = g5[:S(21.0)].copy(); new = sosfiltfilt(hp, var * scale)
    w = np.zeros(len(x)); a, b, F = S(13.48), S(19.97), S(0.02)
    w[a:a + F] = np.linspace(0, 1, F); w[a + F:b - F] = 1; w[b - F:b] = np.linspace(1, 0, F)
    return (x * (1 - w) + new * w)[S(12.0):S(20.6)]
k_tts = json.load(open(V + '/alt_map_v5.json'))['k_tts']
parts = [tl(B, k_orig), np.zeros(S(0.5)), tl(Cv, k_tts), np.zeros(S(0.5)), sosfiltfilt(hp, O * k_orig)]
out = np.concatenate(parts); pk = float(np.abs(out).max())
if pk > 0.95: out *= 0.95 / pk
sf.write(sys.argv[1], out.astype(np.float32), SR, subtype='PCM_16')
mp = {'B': {'file_a': 0.0, 'song_a': 12.0, 'len': 8.6, 'units': repB}, 'C': {'file_a': 9.1, 'song_a': 12.0, 'len': 8.6, 'phrases': repC},
      'O': {'file_a': 18.2, 'song_a': 108.9, 'len': 12.6, 'patch_lag_s': round(float(L), 3), 'patch_corr': round(float(best[1]), 3)},
      'peak': round(pk, 3)}
json.dump(mp, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
print(json.dumps(mp, ensure_ascii=False))
