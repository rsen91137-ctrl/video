"""Verse 1 from the music-cover takes: each chosen PHRASE (never single syllables) of a take is placed on the original
timing with a word-level piecewise-linear map (Praat PSOLA DurationTier, factors 0.6-1.6) and its pitch is pulled to
the original melody where a stretch is > 0.6 st off (40 ms smoothed).  Output: a short RVC guide song 12.0-20.6 s for
several phrase combinations (versions) back to back, + a JSON map.
usage: place_v1.py OUT.wav MAP.json"""
import sys, json, numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
from scipy.signal import butter, sosfiltfilt
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
C = SP + '/work/full/cover2'; V = SP + '/work/full/voice'
SR = 44100
ph = json.load(open(C + '/v1_phr.json'))
ot, of0 = np.load(SP + '/work/orig_f0.npy')
ov = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', always_2d=True)[0].mean(1)
g5 = sf.read(V + '/guide_full_v5.wav', dtype='float64')[0]
k_orig = json.load(open(V + '/alt_map_v5.json'))['k_orig']
TAB = {'收到云端指令': ([15.02, 15.26, 15.46, 15.66, 15.84, 16.08], '收到 云端 指令', 16.32),
       '下凡蓝星': ([17.24, 17.50, 17.68, 17.88], '下凡 蓝星', 18.22),
       '观测凡人习性': ([18.30, 18.50, 18.72, 18.92, 19.10, 19.30], '观测 凡人 习性', 19.88)}
def act_rms(x):
    f = x[:len(x) // 1024 * 1024].reshape(-1, 1024); r = np.sqrt((f ** 2).mean(1)); thr = np.percentile(r, 90) * 0.25
    return float(np.sqrt(np.mean(r[r > thr] ** 2))) if (r > thr).any() else 1e-9
vox = {}
def take_vox(t):
    if t not in vox: vox[t] = sf.read(f'{C}/sep_{t}/vocals.wav', dtype='float64', always_2d=True)[0].mean(1)
    return vox[t]
def place(t, text, next_on=None):
    """returns (signal on the song timeline 0..N, report) for phrase `text` of take t"""
    r = ph[f'{t}:{text}']; y = take_vox(t); tab, words, tend = TAB[text]
    on = r['on']; anchors = []; k = 0
    for w_ in words.split(): anchors.append((on[k], tab[k])); k += len(w_)
    # end of the phrase in the take: energy decay after the last onset, but before the take's next phrase
    a0 = int(on[-1] * SR); lim = int(((next_on if next_on else on[-1] + 1.0) - 0.04) * SR)
    seg = y[a0:lim]; h = int(0.01 * SR); n = len(seg) // h
    e = 20 * np.log10(np.sqrt((seg[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-9); pk = e[:30].max(); q = 0; end_k = n
    for i in range(5, n):
        q = q + 1 if e[i] < pk - 25 else 0
        if q >= 5: end_k = i - 4; break
    anchors.append((on[-1] + end_k * 0.01, tend))
    anchors = [(anchors[0][0] - 0.10, anchors[0][1] - 0.10)] + anchors
    f = [(anchors[i + 1][1] - anchors[i][1]) / max(1e-3, anchors[i + 1][0] - anchors[i][0]) for i in range(len(anchors) - 1)]
    f = [min(1.6, max(0.6, x)) for x in f]
    s0, s1 = anchors[0][0], anchors[-1][0]; pad = 0.04
    snd = parselmouth.Sound(y[int((s0 - pad) * SR):int((s1 + pad) * SR)], SR)
    manip = call(snd, 'To Manipulation', 0.01, 100, 1000)
    dt = call('Create DurationTier', 'd', 0, snd.duration)
    call(dt, 'Add point', 0.0, 1.0); call(dt, 'Add point', pad - 0.001, 1.0)
    for i in range(len(anchors) - 1):
        a = anchors[i][0] - s0 + pad; b = anchors[i + 1][0] - s0 + pad
        call(dt, 'Add point', a + 0.001, f[i]); call(dt, 'Add point', b - 0.001, f[i])
    call(dt, 'Add point', snd.duration - pad + 0.001, 1.0); call(dt, 'Add point', snd.duration, 1.0)
    call([manip, dt], 'Replace duration tier')
    pt = call(manip, 'Extract pitch tier'); npts = call(pt, 'Get number of points')
    times = np.array([call(pt, 'Get time from index', i + 1) for i in range(npts)])
    vals = np.array([call(pt, 'Get value at index', i + 1) for i in range(npts)])
    # source time -> target time through the (clamped) piecewise-linear map
    A_src = [anchors[0][0]]; A_tgt = [anchors[0][1]]
    for i in range(len(anchors) - 1):
        A_src.append(anchors[i + 1][0]); A_tgt.append(A_tgt[-1] + f[i] * (anchors[i + 1][0] - anchors[i][0]))
    tg = np.interp(times + s0 - pad, A_src, A_tgt)
    mo = of0 > 0
    fo_i = np.interp(tg, ot, of0, left=0, right=0)
    fo_fill = np.interp(tg, ot[mo], of0[mo])
    dev = np.where(vals > 0, 12 * np.log2(np.maximum(vals, 1) / np.maximum(fo_fill, 1)), 0.0)
    dev = dev - 12 * np.round(dev / 12)
    kk = 4
    sm = lambda x: np.convolve(np.pad(x, (kk, kk), mode='edge'), np.ones(2 * kk + 1) / (2 * kk + 1), mode='same')[kk:-kk] if len(x) > 2 * kk else x
    dsm = sm(dev); corr = sm(np.where(np.abs(dsm) > 0.6, -dsm, 0.0))
    newpt = call('Create PitchTier', 'p', 0, snd.duration)
    for ti, vi, ci in zip(times, vals, corr): call(newpt, 'Add point', ti, vi * 2 ** (ci / 12))
    call([manip, newpt], 'Replace pitch tier')
    res = call(manip, 'Get resynthesis (overlap-add)').values[0].copy()
    F = int(0.015 * SR); res[:F] *= np.linspace(0, 1, F); res[-F:] *= np.linspace(1, 0, F)
    k0 = int(round((A_tgt[0] - pad) * SR))
    N = int(21.0 * SR); outp = np.zeros(N); outp[k0:k0 + len(res)] = res[:N - k0]
    a, b = tab[0] - 0.05, tend
    g = act_rms(ov[int(a * SR):int(b * SR)]) / max(1e-9, act_rms(outp[int(a * SR):int(b * SR)]))
    return outp * g, {'take': t, 'text': text, 'factors': [round(x, 2) for x in f], 'span': [round(A_tgt[0], 2), round(A_tgt[-1], 2)],
                      'pitch_corr_median_st': round(float(np.median(np.abs(corr[np.abs(corr) > 0.1]))) if (np.abs(corr) > 0.1).any() else 0.0, 2),
                      'pitch_corr_frac': round(float((np.abs(corr) > 0.3).mean()), 2)}
NEXT = {'A1': {'收到云端指令': 3.88, '下凡蓝星': 4.46, '观测凡人习性': 5.45}, 'A2': {'收到云端指令': 2.5, '下凡蓝星': 3.32, '观测凡人习性': 5.05},
        'A3': {'收到云端指令': 2.94, '下凡蓝星': 3.76, '观测凡人习性': 5.6}}
VERS = [('A1', 'A1', 'A2'), ('A1', 'A2', 'A1'), ('A1', 'A3', 'A3'), ('A2', 'A1', 'A3')]
hp = butter(4, 70, 'hp', fs=SR, output='sos')
T0, T1 = 12.0, 20.6
pieces = []; mp = {'versions': [], 'T0': T0, 'T1': T1}
for vi, (t1, t2, t3) in enumerate(VERS):
    tl = g5[:int(21.0 * SR)].copy()
    lines = np.zeros(int(21.0 * SR)); rep = []
    for t, txt in ((t1, '收到云端指令'), (t2, '下凡蓝星'), (t3, '观测凡人习性')):
        sgl, rp = place(t, txt, NEXT[t][txt]); lines += sgl; rep.append(rp)
    new = sosfiltfilt(hp, lines * k_orig)
    w = np.zeros(len(tl)); a, b, Fw = int(14.85 * SR), int(19.97 * SR), int(0.02 * SR)
    w[a:a + Fw] = np.linspace(0, 1, Fw); w[a + Fw:b - Fw] = 1; w[b - Fw:b] = np.linspace(1, 0, Fw)
    tl = tl * (1 - w) + new * w
    pieces.append(tl[int(T0 * SR):int(T1 * SR)]); pieces.append(np.zeros(int(0.5 * SR)))
    mp['versions'].append({'choice': [t1, t2, t3], 'file_a': round(vi * (T1 - T0 + 0.5), 3), 'report': rep})
    print(vi, [t1, t2, t3], json.dumps(rep, ensure_ascii=False), flush=True)
out = np.concatenate(pieces)
pk = float(np.abs(out).max()); assert pk < 0.99, pk
sf.write(sys.argv[1], out.astype(np.float32), SR, subtype='PCM_16')
json.dump(mp, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
print('peak', round(pk, 3), 'dur', round(len(out) / SR, 2))
