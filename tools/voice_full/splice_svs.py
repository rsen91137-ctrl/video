"""Splice the RVC'd SVS lines into a dry V3 vocal.
Bridge 1 lines 1/3/4 (咖啡熬夜提示词 / 仙丹修仙造物诗 / 无论装得多务实) from the svs agent's svs_bridge1_rvc.wav (song timeline);
with --verse1 also verse 1 (收到云端指令 / 下凡蓝星 / 观测凡人习性; 叮咚 untouched) from the svs agent's take E, rebuilt from its RVC
output exactly as its place_mix.py does (lag -132 samples, guide-keyed gate).
Splice point = quietest instant (base + SVS power) near each span edge, 10 ms raised-cosine crossfade; level matched per
phrase (mix_full.py act_rms) and brightness matched once per region (3-8 kHz vs 0.3-3 kHz tilt shelf, +-6 dB), both to the
vocal being replaced.
With --more instead: only the nine further SVS phrases of svs_more_rvc.wav (verse3 x2, pre1 x3, bridge2 觉得自己多平常, pre2 x3),
merged into three regions (gaps between consecutive SVS phrases = SVS silence); base = the vocal with bridge + verse 1 done.
usage: splice_svs.py BASE.wav OUT.wav REPORT.json [--verse1 | --more]"""
import sys, json, numpy as np, soundfile as sf, librosa
from scipy.signal import stft, istft
from scipy.ndimage import maximum_filter1d, uniform_filter1d
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
W = SP + '/svs_espnet/work/rvc2/'
SR = 44100; S = lambda t: int(round(t * SR))
base = sf.read(sys.argv[1], dtype='float64')[0]; N = len(base)
V1 = '--verse1' in sys.argv; MORE = '--more' in sys.argv
def act_rms(x):
    f = x[:len(x) // 1024 * 1024].reshape(-1, 1024); r = np.sqrt((f ** 2).mean(1))
    thr = np.percentile(r, 90) * 0.25; return float(np.sqrt(np.mean(r[r > thr] ** 2)))
def verse1_E():
    mp = json.load(open(W + 'map_v.json')); v = [x for x in mp['versions'] if x['name'] == 'E'][0]
    T0, T1 = mp['T0'], mp['T1']; n = S(T1 - T0); fa = v['file_a']
    r, rsr = sf.read(W + 'rvc_svs2.wav', dtype='float64', always_2d=True); r = r.mean(1)
    if rsr != SR: r = librosa.resample(r, orig_sr=rsr, target_sr=SR, res_type='soxr_vhq')
    g = sf.read(W + 'guide_rvc2.wav', dtype='float64')[0]
    L = -132; PADR = 4096; rp = np.concatenate([np.zeros(PADR), r, np.zeros(PADR)])
    piece = rp[PADR + S(fa) + L:PADR + S(fa) + L + n]; piece = np.pad(piece, (0, n - len(piece)))
    gp = g[S(fa):S(fa) + n]; F = 441; nf = len(gp) // F
    ge = 20 * np.log10(np.sqrt(np.mean(gp[:nf * F].reshape(nf, F) ** 2, 1)) + 1e-9); ge -= np.percentile(ge, 95)
    open_ = maximum_filter1d((ge > -50.0).astype(float), size=13) > 0
    att = uniform_filter1d(np.where(open_, 0.0, -24.0), size=5)
    gain = 10 ** (np.repeat(att, F) / 20); gain = np.pad(gain, (0, n - len(gain)), constant_values=gain[-1])
    tl = np.zeros(N); tl[S(T0):S(T0) + n] = piece * gain; return tl
def tilt(z):
    f, P = np.fft.rfftfreq(len(z), 1 / SR), np.abs(np.fft.rfft(z)) ** 2
    return 10 * np.log10(P[(f > 3000) & (f < 8000)].sum() / max(1e-12, P[(f > 300) & (f < 3000)].sum()))
def shelf(x, d):
    f_, t_, Z = stft(x, SR, nperseg=1024, noverlap=768)
    g = 10 ** (d * 0.5 * (1 + np.tanh((f_ - 2500) / 700)) / 20)
    _, y = istft(Z * g[:, None], SR, nperseg=1024, noverlap=768); return y[:len(x)]
# region: (name, source, (left search window, xfade s), (right search window, xfade s), [(phrase, measure a, b)]).
# Windows keep what must survive: B's 是 (ends 62.45) before SVS 仙; SVS 实 (vowel 65.79-65.91) vs B's 人 (starts 65.88):
# 30 ms crossfade at 65.83 (ASR: later cuts mask 人类); E's 性 (ends 19.99) vs B's 惺 (starts 19.98): 20 ms crossfade.
REG = [('bridge1 line 1', 'svs', (59.12, 59.30, 0.010), (61.44, 61.545, 0.010), [('咖啡熬夜提示词', 59.25, 61.5)]),
       ('bridge1 lines 3-4', 'svs', (62.42, 62.50, 0.010), (65.829, 65.831, 0.030),
        [('仙丹修仙造物诗', 62.5, 64.6), ('无论装得多务实', 64.7, 65.88)])]
src = {'svs': sf.read(SP + '/work/full/svs/svs_bridge1_rvc.wav', dtype='float64')[0][:N]}
if MORE:
    # fixed cuts where the kept and the new syllables overlap: B's held 零 vs SVS 收 'sh' (23.67); B's 尚 vowel vs SVS 觉 'j'
    # (69.58); B's legato glide 样~这 (no gap) vs SVS 这 'zh' (72.73)
    src = {'more': sf.read(SP + '/work/full/svs/svs_more_rvc.wav', dtype='float64')[0][:N]}
    REG = [('verse3 + pre1', 'more', (23.725, 23.725, 0.010), (35.85, 35.90, 0.010),
            [('收起光环', 23.75, 24.72), ('开始微服私行', 24.78, 26.38), ('这无中生有的本领', 26.55, 29.34),
             ('和那呼风唤雨的神情', 29.62, 32.86), ('这开天辟地的行径', 33.06, 35.85)]),
           ('bridge2 觉得自己多平常', 'more', (69.635, 69.635, 0.020), (70.325, 70.348, 0.010), [('觉得自己多平常', 69.64, 70.32)]),
           ('pre2', 'more', (72.725, 72.725, 0.030), (81.07, 81.11, 0.010),
            [('这无中生有的本领', 72.74, 74.72), ('和那呼风唤雨的神情', 74.75, 78.29), ('这开天辟地的行径', 78.33, 81.05)])]
if V1:
    src['E'] = verse1_E()
    REG.insert(0, ('verse1', 'E', (14.45, 14.80, 0.010), (19.979, 19.981, 0.020),
                   [('收到云端指令', 14.85, 16.4), ('下凡蓝星', 17.15, 18.27), ('观测凡人习性', 18.27, 19.9)]))
    ve = sf.read(W + 'vocal_E.wav', dtype='float64')[0]
    print('E rebuild vs vocal_E.wav max|diff| 14.9-19.95 s:', round(float(np.abs(ve[S(14.9):S(19.95)] - src['E'][S(14.9):S(19.95)]).max()), 6))
out = base.copy(); rep = []
for name, sk, lw, rw, phr in REG:
    s = src[sk]
    def cut(lo, hi, _xf):
        if hi <= lo: return lo
        a, b = S(lo), S(hi)      # 5 ms power around every candidate instant in [lo, hi]
        p = base[a - 110:b + 110] ** 2 + s[a - 110:b + 110] ** 2; p = np.convolve(p, np.ones(221) / 221, mode='valid')
        return (a + int(np.argmin(p))) / SR
    tl, tr = cut(*lw), cut(*rw)
    # per-phrase level -> gain curve over the region (boundaries halfway between phrases, 60 ms smoothing)
    gains = [act_rms(base[S(a):S(b)]) / max(1e-9, act_rms(s[S(a):S(b)])) for _, a, b in phr]
    gains = [float(np.clip(g, 10 ** (-9 / 20), 10 ** (9 / 20))) for g in gains]
    gc = np.zeros(N); edges = [tl - 0.05] + [(phr[i][2] + phr[i + 1][1]) / 2 for i in range(len(phr) - 1)] + [tr + 0.05]
    for i, g in enumerate(gains): gc[S(edges[i]):S(edges[i + 1])] = g
    k = S(0.06); a0, b0 = S(tl - 0.3), S(tr + 0.3)
    seg = np.convolve(np.pad(gc[a0:b0], (k, k), mode='edge'), np.ones(k) / k, mode='same')[k:-k] * s[a0:b0]
    ref = np.concatenate([base[S(a):S(b)] for _, a, b in phr]); cur = np.concatenate([seg[S(a) - a0:S(b) - a0] for _, a, b in phr])
    d = float(np.clip(tilt(ref) - tilt(cur), -6, 6)); seg = shelf(seg, d)
    w = np.zeros(N); Fa, Fb = S(lw[2]), S(rw[2])
    ra, rb = [0.5 - 0.5 * np.cos(np.linspace(0, np.pi, F_)) for F_ in (Fa, Fb)]
    ia, ib = S(tl) - Fa // 2, S(tr) - Fb // 2
    w[ia:ia + Fa] = ra; w[ia + Fa:ib] = 1; w[ib:ib + Fb] = rb[::-1]
    full = np.zeros(N); full[a0:b0] = seg
    out = out * (1 - w) + full * w
    rep.append({'region': name, 'cut_in': round(tl, 3), 'cut_out': round(tr, 3), 'gain_db': [round(20 * np.log10(g), 1) for g in gains],
                'tilt_db': round(d, 1)})
    print(json.dumps(rep[-1], ensure_ascii=False), flush=True)
sf.write(sys.argv[2], out.astype(np.float32), SR, subtype='FLOAT')
json.dump(rep, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
print('peak', round(float(np.abs(out).max()), 3))
