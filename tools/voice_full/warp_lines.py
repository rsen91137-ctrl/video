"""Place the chosen music-cover lines on the original timing (no syllable cutting): consecutive lines taken from the
same take are warped as ONE continuous span; the time map is piecewise-linear at WORD level (anchor = first syllable
of each word, CTC onsets in the take vs lyrics_full.json onsets), applied with Praat PSOLA (DurationTier), stretch
factors kept within 0.6-1.6.  Pitch: the take's own pitch, pulled to the original melody only where a syllable is
> 0.6 st off (40 ms smoothed).  Level: active RMS of each line matched to the original vocal stem.
usage: warp_lines.py SELECTION.json OUT.wav REPORT.json"""
import sys, json, numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
C = SP + '/work/full/cover2'
SR = 44100
sel = json.load(open(sys.argv[1]))          # list of {key, take, words, end_target}
N = int(134.2 * SR); out = np.zeros(N)
ot, of0 = np.load(SP + '/work/orig_f0.npy')
ov = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', always_2d=True)[0].mean(1)
def act_rms(x):
    f = x[:len(x) // 1024 * 1024].reshape(-1, 1024); r = np.sqrt((f ** 2).mean(1)); thr = np.percentile(r, 90) * 0.25
    return float(np.sqrt(np.mean(r[r > thr] ** 2))) if (r > thr).any() else 1e-9
ev = {}
def take_eval(t):
    if t not in ev: ev[t] = json.load(open(f'{C}/eval_{t}.json'))
    return ev[t]
vox = {}
def take_vox(t):
    if t not in vox:
        y, sr = sf.read(f'{C}/sep_{t}/vocals.wav', dtype='float64', always_2d=True); assert sr == SR; vox[t] = y.mean(1)
    return vox[t]
def line_of(t, key):
    for r in take_eval(t)['lines']:
        if r['text'] == key[0] and abs(r['table'][0] - key[1]) < 0.05: return r
    raise KeyError((t, key))
# group consecutive selections of the same take into runs
runs = []
for s in sel:
    if runs and runs[-1]['take'] == s['take'] and s.get('join', True) and runs[-1]['lines'][-1].get('legato_next', False):
        runs[-1]['lines'].append(s)
    else:
        runs.append({'take': s['take'], 'lines': [s]})
rep = []
for R in runs:
    t = R['take']; y = take_vox(t)
    anchors = []          # (src, tgt)
    for s in R['lines']:
        r = line_of(t, (s['text'], s['t0']))
        words = s['words'].split(); k = 0
        for w_ in words:
            anchors.append((r['take_on'][k], r['table'][k])); k += len(w_)
    s_last = R['lines'][-1]; r_last = line_of(t, (s_last['text'], s_last['t0']))
    # end of the last line in the take: energy decay after the last onset (30 dB under the line peak for 60 ms)
    a0 = int(r_last['take_on'][-1] * SR); seg = y[a0:a0 + int(2.0 * SR)]
    h = int(0.01 * SR); n = len(seg) // h; e = 20 * np.log10(np.sqrt((seg[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-9)
    pk = e[:40].max() if n else -60; q = 0; end_k = n
    for i in range(5, n):
        q = q + 1 if e[i] < pk - 30 else 0
        if q >= 6: end_k = i - 5; break
    src_end = r_last['take_on'][-1] + end_k * 0.01
    tgt_end = s_last['end_target']
    anchors.append((src_end, tgt_end))
    # pre-roll: 120 ms before the first anchor, 1:1
    anchors = [(anchors[0][0] - 0.12, anchors[0][1] - 0.12)] + anchors
    # clean: strictly increasing, factors within 0.6-1.6 (drop offending inner anchors)
    def factors(A): return [(A[i + 1][1] - A[i][1]) / max(1e-3, A[i + 1][0] - A[i][0]) for i in range(len(A) - 1)]
    changed = True
    while changed and len(anchors) > 3:
        changed = False; f = factors(anchors)
        for i, fi in enumerate(f):
            if not (0.6 <= fi <= 1.6) or anchors[i + 1][0] <= anchors[i][0]:
                j = i + 1 if 0 < i + 1 < len(anchors) - 1 else i
                if 0 < j < len(anchors) - 1: anchors.pop(j); changed = True; break
    f = factors(anchors)
    s0, s1 = anchors[0][0], anchors[-1][0]
    pad = 0.05
    snd = parselmouth.Sound(y[int((s0 - pad) * SR):int((s1 + pad) * SR)], SR)
    manip = call(snd, 'To Manipulation', 0.01, 100, 1000)
    dt = call('Create DurationTier', 'd', 0, snd.duration)
    call(dt, 'Add point', 0.0, 1.0); call(dt, 'Add point', pad - 0.001, 1.0)
    for i in range(len(anchors) - 1):
        a = anchors[i][0] - s0 + pad; b = anchors[i + 1][0] - s0 + pad
        call(dt, 'Add point', a + 0.001, f[i]); call(dt, 'Add point', b - 0.001, f[i])
    call(dt, 'Add point', snd.duration - pad + 0.001, 1.0); call(dt, 'Add point', snd.duration, 1.0)
    call([manip, dt], 'Replace duration tier')
    # gentle pitch correction toward the original melody (only where a stretch of >= 60 ms is > 0.6 st off)
    pt = call(manip, 'Extract pitch tier'); npts = call(pt, 'Get number of points')
    times = np.array([call(pt, 'Get time from index', i + 1) for i in range(npts)])
    vals = np.array([call(pt, 'Get value at index', i + 1) for i in range(npts)])
    srcs = times + s0 - pad
    A_src = np.array([a for a, _ in anchors]); A_tgt = np.array([b for _, b in anchors])
    tg = np.interp(srcs, A_src, A_tgt)
    fo_i = np.interp(tg, ot, of0, left=0, right=0)
    dev = np.where((fo_i > 0) & (vals > 0), 12 * np.log2(np.maximum(vals, 1) / np.maximum(fo_i, 1)), 0.0)
    dev = dev - 12 * np.round(dev / 12)
    k_ = 4; dsm = np.convolve(np.pad(dev, (k_, k_), mode='edge'), np.ones(2 * k_ + 1) / (2 * k_ + 1), mode='same')[k_:-k_] if len(dev) > 2 * k_ else dev
    corr = np.where(np.abs(dsm) > 0.6, -dsm, 0.0)
    corr = np.convolve(np.pad(corr, (k_, k_), mode='edge'), np.ones(2 * k_ + 1) / (2 * k_ + 1), mode='same')[k_:-k_] if len(corr) > 2 * k_ else corr
    n_corr = int((np.abs(corr) > 0.3).sum())
    if n_corr:
        new = call('Create PitchTier', 'p', 0, snd.duration)
        for ti, vi, ci in zip(times, vals, corr): call(new, 'Add point', ti, vi * 2 ** (ci / 12))
        call([manip, new], 'Replace pitch tier')
    res = call(manip, 'Get resynthesis (overlap-add)').values[0]
    # place: output time 0 == target (anchors[0].tgt - pad)
    k0 = int(round((anchors[0][1] - pad) * SR))
    F = int(0.02 * SR); res = res.copy(); res[:F] *= np.linspace(0, 1, F); res[-F:] *= np.linspace(1, 0, F)
    # level: per line active RMS matched to the original stem
    seg_t = np.zeros(N); seg_t[k0:k0 + len(res)] = res[:N - k0]
    g_curve = np.ones(N)
    for s in R['lines']:
        r = line_of(t, (s['text'], s['t0'])); a, b = r['table'][0] - 0.05, s['end_target']
        g = act_rms(ov[int(a * SR):int(b * SR)]) / max(1e-9, act_rms(seg_t[int(a * SR):int(b * SR)]))
        g_curve[int(a * SR):int(b * SR)] = g
    idx = np.where(g_curve != 1)[0]
    if len(idx):
        g_curve[:idx[0]] = g_curve[idx[0]]; g_curve[idx[-1]:] = g_curve[idx[-1]]
        kk = int(0.08 * SR); g_curve = np.convolve(np.pad(g_curve, (kk, kk), mode='edge'), np.ones(kk) / kk, mode='same')[kk:-kk]
    out += seg_t * g_curve
    rep.append({'take': t, 'lines': [s['text'] for s in R['lines']], 'span': [round(anchors[0][1], 3), round(anchors[-1][1], 3)],
                'factors': [round(x, 2) for x in f], 'n_anchor': len(anchors), 'pitch_corrected_pts': n_corr})
    print(json.dumps(rep[-1], ensure_ascii=False), flush=True)
sf.write(sys.argv[2], out.astype(np.float32), SR, subtype='FLOAT')
json.dump(rep, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
