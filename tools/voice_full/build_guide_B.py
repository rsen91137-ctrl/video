"""Method B ('original first') for every Chinese line after verse 1: the ORIGINAL singer's continuous performance (vocal
stem, masked to the sung phrases) for every unchanged character; each changed WORD is a whole-word V3 TTS unit (one
uniform stretch, the original's pitch contour over its span, Praat PSOLA), spliced at the consonant onset found in the
original (energy minimum), 12 ms crossfades, level + brightness matched to the original around it.
Output: full-song guide (guide v5 with these spans replaced) + the B base on the song timeline.
usage: build_guide_B.py OUT_GUIDE.wav OUT_BASE.wav REPORT.json"""
import sys, json, numpy as np, soundfile as sf, parselmouth, librosa
from parselmouth.praat import call
from scipy.signal import butter, sosfiltfilt, stft, istft
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
V = SP + '/work/full/voice'
SR = 44100; END = 131.0; N = int(END * SR)
S = lambda t: int(round(t * SR))
ot, of0 = np.load(SP + '/work/orig_f0.npy'); mo = of0 > 0
melody = lambda t: np.interp(t, ot[mo], of0[mo])
stem = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', always_2d=True)[0].mean(1)[:N]
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
SY = {s['sec']: s['syllables'] for s in L['sections']}
h10 = S(0.01); nE = len(stem) // h10
E = 20 * np.log10(np.sqrt((stem[:nE * h10].reshape(nE, h10) ** 2).mean(1)) + 1e-9)
def splice_pt(t):
    """consonant onset / closure before the syllable at table time t: energy minimum in [t-0.10, t+0.03]"""
    a, b = int((t - 0.10) * 100), int((t + 0.03) * 100); k = a + int(np.argmin(E[a:b])); return (k + 0.5) / 100
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
def tts(path):
    y, sr = sf.read(path, dtype='float64'); return librosa.resample(y, orig_sr=sr, target_sr=SR, res_type='soxr_vhq')
def tilt_match(x, ref):
    def ratio(z):
        f, P = np.fft.rfftfreq(len(z), 1 / SR), np.abs(np.fft.rfft(z)) ** 2
        return 10 * np.log10(P[(f > 3000) & (f < 8000)].sum() / max(1e-12, P[(f > 300) & (f < 3000)].sum()))
    d = float(np.clip(ratio(ref) - ratio(x), -6, 6))
    f_, t_, Z = stft(x, SR, nperseg=1024, noverlap=768)
    g = 10 ** (d * 0.5 * (1 + np.tanh((f_ - 2500) / 700)) / 20)
    _, y = istft(Z * g[:, None], SR, nperseg=1024, noverlap=768); return y[:len(x)], round(d, 1)
def psola_unit(y, a, b, ta, tb, src_on=None, tgt_on=None):
    """continuous PSOLA time map of y[a:b] onto [ta, tb]; with per-syllable anchors (src_on -> tgt_on) the map is
    piecewise linear between syllable onsets (needed where the original holds one syllable as a melisma)"""
    pad = 0.03
    yy = np.concatenate([np.zeros(S(0.2)), y, np.zeros(S(0.2))])
    snd = parselmouth.Sound(yy[S(a + 0.2 - pad):S(b + 0.2 + pad)], SR)
    manip = call(snd, 'To Manipulation', 0.01, 90, 900)
    As = [a] + ([x for x in (src_on or [])[1:]]) + [b]; At = [ta] + ([x for x in (tgt_on or [])[1:]]) + [tb]
    fs = [min(4.0, max(0.45, (At[i + 1] - At[i]) / max(1e-3, As[i + 1] - As[i]))) for i in range(len(As) - 1)]
    # renormalise so that the total output length is exactly tb - ta
    tot = sum(f_ * (As[i + 1] - As[i]) for i, f_ in enumerate(fs)); fs = [f_ * (tb - ta) / tot for f_ in fs]
    dt = call('Create DurationTier', 'd', 0, snd.duration)
    call(dt, 'Add point', 0.0, 1.0); call(dt, 'Add point', pad - 0.001, 1.0)
    for i, f_ in enumerate(fs):
        call(dt, 'Add point', As[i] - a + pad + 0.001, f_); call(dt, 'Add point', As[i + 1] - a + pad - 0.001, f_)
    call(dt, 'Add point', snd.duration - pad + 0.001, 1.0); call(dt, 'Add point', snd.duration, 1.0)
    call([manip, dt], 'Replace duration tier')
    f = (tb - ta) / (b - a)
    pt = call(manip, 'Extract pitch tier'); n = call(pt, 'Get number of points')
    times = np.array([call(pt, 'Get time from index', i + 1) for i in range(n)])
    src_t = a + (times - pad)
    Tm = [ta]
    for i, f_ in enumerate(fs): Tm.append(Tm[-1] + f_ * (As[i + 1] - As[i]))
    fo = melody(np.interp(src_t, As, Tm)); fo = np.exp(np.convolve(np.log(fo), np.ones(5) / 5, mode='same'))
    npt = call('Create PitchTier', 'p', 0, snd.duration)
    for ti, vi in zip(times, fo): call(npt, 'Add point', ti, float(vi))
    call([manip, npt], 'Replace pitch tier')
    out = call(manip, 'Get resynthesis (overlap-add)').values[0]
    return out[S(pad):S(pad) + S(tb - ta)], f
TT = V + '/tts/out/'; TT2 = V + '/tts2/out/'
def ctc(path): return json.load(open(path.replace('/out/', '/ctc_').replace('.wav', '.json')))
# (section, first syllable index, n chars, tts wav, char offset in the take, phrase-final end or None)
UNITS = [('verse2', 4, 2, TT + '000.wav', 4, None),                          # 缓存
         ('verse3', 0, 2, TT + '001.wav', 0, None), ('verse3', 2, 2, TT + '001.wav', 2, None),   # 收起 光环
         ('verse3', 6, 3, TT + '001.wav', 6, None),                           # 微服私
         ('pre1', 1, 4, TT + '002.wav', 1, None), ('pre1', 6, 2, TT + '002.wav', 6, 29.34),      # 无中生有 本领
         ('pre1', 10, 4, TT + '003.wav', 2, None), ('pre1', 18, 4, TT + '004.wav', 1, None),      # 呼风唤雨 开天辟地
         ('bridge1', 0, 2, TT + '007.wav', 0, None), ('bridge1', 2, 2, TT + '007.wav', 2, None), ('bridge1', 4, 3, TT + '007.wav', 4, None),
         ('bridge1', 14, 2, TT2 + '000.wav', 0, None), ('bridge1', 16, 2, TT2 + '000.wav', 2, None), ('bridge1', 18, 3, TT2 + '000.wav', 4, None),
         ('bridge1', 23, 1, TT + '010.wav', 2, None), ('bridge1', 26, 2, TT2 + '001.wav', 5, None),   # 装 务实
         ('bridge2', 0, 2, TT + '011.wav', 0, None), ('bridge2', 22, 2, TT + '013.wav', 2, None),     # 人类 神明
         ('bridge2', 29, 2, TT + '014.wav', 2, None), ('bridge2', 32, 2, TT + '014.wav', 5, None),     # 自己 平常
         ('pre2', 1, 4, TT + '002.wav', 1, None), ('pre2', 6, 2, TT + '002.wav', 6, None),
         ('pre2', 10, 4, TT + '003.wav', 2, None), ('pre2', 18, 4, TT + '004.wav', 1, None)]
ORDER = ['verse1', 'verse2', 'verse3', 'pre1', 'pre1b', 'bridge1', 'bridge2', 'pre2', 'chorusC']
allsy = [(sec, i, x) for sec in ORDER for i, x in enumerate(SY[sec])]
def next_start(sec, i):
    k = [j for j, (s_, i_, _) in enumerate(allsy) if s_ == sec and i_ == i][0]
    return allsy[k + 1][2]['start'] if k + 1 < len(allsy) else None
# ---------------------------------------------------------------- base: original singer on the sung spans only
SPANS = [(19.98, 21.45), (21.45, 23.72), (23.66, 26.62), (26.60, 29.40), (29.55, 32.95), (33.0, 35.95), (35.95, 39.15),
         (58.40, 59.27), (59.25, 65.92), (65.88, 72.82), (72.70, 74.78), (74.74, 78.32), (78.30, 81.12), (81.08, 83.75)]
base = np.zeros(N)
for a, b in SPANS:
    w = np.zeros(N); F = S(0.02); w[S(a):S(b)] = 1; w[S(a):S(a) + F] = np.linspace(0, 1, F); w[S(b) - F:S(b)] = np.linspace(1, 0, F)
    base = base * (1 - w) + stem * w
rep = []
for sec, i0, n, wav, off, pend in UNITS:
    sy = SY[sec]; chars = ''.join(x['text'] for x in sy[i0:i0 + n])
    y = tts(wav); cc = ctc(wav)
    assert ''.join(c['u'] for c in cc[off:off + n]) == chars, (chars, [c['u'] for c in cc[off:off + n]])
    sa = cc[off]['start'] - 0.08
    if off > 0: sa = max(sa, (cc[off - 1]['end'] + cc[off]['start']) / 2)
    sb = cc[off + n - 1]['end'] + 0.10
    if off + n < len(cc): sb = min(sb, (cc[off + n - 1]['end'] + cc[off + n]['start']) / 2)
    ta = splice_pt(sy[i0]['start'])
    if pend is not None: tb = pend
    else:
        ns = sy[i0 + n]['start'] if i0 + n < len(sy) else next_start(sec, i0 + n - 1)
        tb = splice_pt(ns)
    if chars == '务实': tb = 65.80
    if chars == '人类': ta = 65.80
    src_on = [c['start'] - 0.03 for c in cc[off:off + n]]; tgt_on = [x['start'] - 0.03 for x in sy[i0:i0 + n]]
    u, f = psola_unit(y, sa, sb, ta, tb, src_on, tgt_on)
    u, d = tilt_match(u, stem[S(ta - 0.25):S(tb + 0.25)])
    u *= rms(stem[S(ta):S(tb)]) / rms(u)
    seg = np.zeros(N); seg[S(ta):S(ta) + len(u)] = u[:N - S(ta)]
    F = S(0.012); w = np.zeros(N); a_, b_ = S(ta), S(tb)
    w[a_ - F // 2:a_ - F // 2 + F] = np.linspace(0, 1, F); w[a_ - F // 2 + F:b_ - F // 2] = 1; w[b_ - F // 2:b_ - F // 2 + F] = np.linspace(1, 0, F)
    base = base * (1 - w) + seg * w
    rep.append({'word': chars, 'target': [round(ta, 3), round(tb, 3)], 'stretch': round(f, 2), 'tilt_db': d, 'tts': wav.split('/')[-2] + '/' + wav.split('/')[-1]})
    print(json.dumps(rep[-1], ensure_ascii=False), flush=True)
sf.write(sys.argv[2], base.astype(np.float32), SR, subtype='FLOAT')
# ---------------------------------------------------------------- guide: guide v5 song part with the B spans
g5 = sf.read(V + '/guide_full_v5.wav', dtype='float64')[0][:N]
k_orig = json.load(open(V + '/alt_map_v5.json'))['k_orig']
hp = butter(4, 70, 'hp', fs=SR, output='sos'); newg = sosfiltfilt(hp, base * k_orig)
out = g5.copy()
for a, b in [(19.97, 39.15), (58.40, 84.0)]:
    w = np.zeros(N); F = S(0.02); w[S(a):S(b)] = 1; w[S(a):S(a) + F] = np.linspace(0, 1, F); w[S(b) - F:S(b)] = np.linspace(1, 0, F)
    out = out * (1 - w) + newg * w
pk = float(np.abs(out).max())
if pk > 0.97: out *= 0.97 / pk
sf.write(sys.argv[1], out.astype(np.float32), SR, subtype='PCM_16')
json.dump({'units': rep, 'peak': round(pk, 3)}, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
print('peak', round(pk, 3))
