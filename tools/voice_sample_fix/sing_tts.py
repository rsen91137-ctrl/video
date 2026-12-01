"""TTS-sung verse guide: V3 Qwen3-TTS speech (clear articulation) -> WORLD, per-syllable time map onto the
original syllable timing + the original melody (orig_f0.npy). Consonants keep their natural length (>= 50 ms,
1:1 frames), the first 50 ms of each vowel (formant transitions) is kept 1:1, only the vowel middle is stretched.
usage: sing_tts.py OUT.wav"""
import sys, json, numpy as np, soundfile as sf, pyworld as pw, librosa
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
D = SP + '/work/sample/fix/tts'
FP = 2.5  # ms
SR_OUT = 44100
UNV = set('收到端指下凡星观测习性叮咚')  # unvoiced initials (sh d d zh x f x g c f x x)
# phrase: tts file, chars, target starts, end of last vowel
TAKES = {'A': [('002', 0), ('003', 0), ('004', 0), ('000', 0)], 'B': [('000', 2), ('001', 0), ('001', 4), ('000', 0)]}
SEL = sys.argv[2] if len(sys.argv) > 2 else 'AAA'
TXT = [('收到云端指令', [15.02, 15.26, 15.46, 15.66, 15.84, 16.08], 16.32),
       ('下凡蓝星', [17.24, 17.50, 17.68, 17.88], 18.25),
       ('观测凡人习性', [18.30, 18.50, 18.72, 18.92, 19.10, 19.30], 19.88),
       ('叮咚', [13.64, 13.86], 14.06)]
PH = [(TAKES[SEL[i]][i][0], TAKES[SEL[i]][i][1]) + TXT[i] for i in range(len(SEL)) if SEL[i] != '-']
UNASP = set('到端指观叮咚')  # unaspirated stops/affricates: never lengthen
ot, of0 = np.load(SP + '/work/orig_f0.npy')
ov, osr = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', start=int(13 * 44100), stop=int(20.5 * 44100))
ov = ov.mean(1)

def orig_rms(a, b):
    s = ov[int((a - 13) * osr):int((b - 13) * osr)]; f = 882; n = len(s) // f
    r = np.sqrt((s[:n * f].reshape(n, f) ** 2).mean(1)); r = r[r > r.max() * 0.1]
    return float(np.sqrt(np.mean(r ** 2)))

def melody(tt):
    """original f0 at times tt; gaps filled by interpolation between voiced neighbours"""
    m = of0 > 0
    return np.interp(tt, ot[m], of0[m])

out = np.zeros(int(21.0 * SR_OUT))
rep = []
for fid, off, chars, starts, pend in PH:
    y, sr = sf.read(f'{D}/out/{fid}.wav', dtype='float64')
    call = json.load(open(f'{D}/ctc_{fid}.json'))
    ctc = call[off:off + len(chars)]
    ca = 0.0 if off == 0 else (call[off - 1]['end'] + ctc[0]['start']) / 2
    cb = len(y) / sr if off + len(chars) >= len(call) else (ctc[-1]['end'] + call[off + len(chars)]['start']) / 2
    y = y[int(ca * sr):int(cb * sr)].copy()
    ctc = [dict(c, start=c['start'] - ca, end=c['end'] - ca) for c in ctc]
    fo_ = int(0.01 * sr); y[:fo_] *= np.linspace(0, 1, fo_); y[-fo_:] *= np.linspace(1, 0, fo_)
    f0, tt = pw.harvest(y, sr, f0_floor=70, f0_ceil=500, frame_period=FP)
    sp = pw.cheaptrick(y, f0, tt, sr); ap = pw.d4c(y, f0, tt, sr)
    n = len(f0)
    # voicing by band ratio (harvest over-detects voicing on fricatives): low 80-900 Hz vs high 2.5-8 kHz
    fb = np.linspace(0, sr / 2, sp.shape[1])
    P = np.abs(np.fft.rfft(np.stack([np.pad(y, (240, 240))[int(k * FP * sr / 1000):int(k * FP * sr / 1000) + 480] * np.hanning(480)
                                      if int(k * FP * sr / 1000) + 480 <= len(y) + 480 else np.zeros(480) for k in range(n)]), axis=1)) ** 2
    fq = np.fft.rfftfreq(480, 1 / sr)
    Lb = P[:, (fq > 80) & (fq < 900)].sum(1); Hb = P[:, (fq > 2500) & (fq < 8000)].sum(1)
    e = 10 * np.log10(Lb + 1e-12)
    Ef = 10 * np.log10(P.sum(1) + 1e-12)
    voiced = (Lb > 0.6 * Hb) & (e > e.max() - 35)
    def runs(v):
        r = []; i = 0
        while i < len(v):
            j = i
            while j < len(v) and v[j] == v[i]: j += 1
            r.append((v[i], i, j)); i = j
        return r
    for val, i, j in runs(voiced):
        if not val and 0 < i and j < n and (j - i) * FP < 10: voiced[i:j] = True
    for val, i, j in runs(voiced):
        if val and (j - i) * FP < 15: voiced[i:j] = False
    fr = lambda s: int(round(s * 1000 / FP))
    B, Vo = [], []
    for i, (c, cs) in enumerate(zip(chars, ctc)):
        s0 = fr(cs['start'])
        if i == 0:
            k = max(0, s0 - fr(0.12))
            while k < n and not (voiced[k] and voiced[min(n - 1, k + fr(0.03))]): k += 1
            u = k
            while u > 0 and Ef[u - 1] > Ef.max() - 32: u -= 1
            B.append(u); Vo.append(k); continue
        a, b2 = fr(ctc[i - 1]['end']) - fr(0.02), s0 + fr(0.03)
        unv = [k for k in range(a, b2) if not voiced[k]]
        if unv:  # unvoiced initial: the contiguous unvoiced run (+ the low-energy closure just before it)
            u, k = unv[0], unv[-1] + 1
            while u > a and e[u - 1] < max(e[a:b2]) - 12: u -= 1
            B.append(u); Vo.append(k)
        else:
            m = a + int(np.argmin(e[a:b2]))
            thr = min(e[a], e[b2 - 1]) - 6
            u, k = m, m
            while u > a and e[u - 1] < thr: u -= 1
            while k < b2 - 1 and e[k + 1] < thr: k += 1
            if c in UNV and k > u: B.append(u); Vo.append(k + 1)   # voiced stop / affricate closure as a consonant
            else: B.append(m); Vo.append(m)
    last_end = len(f0) - 1
    while last_end > 0 and not voiced[last_end]: last_end -= 1
    # target landmarks
    segs = []  # (src_a, src_b, tgt_a, tgt_b, kind)
    Tv = []; Tc = []
    for i, c in enumerate(chars):
        cl = (Vo[i] - B[i]) * FP / 1000
        cl2 = (cl if c in UNASP else min(0.14, max(0.06, cl))) if Vo[i] > B[i] else 0.0
        tv = starts[i] + (0.04 if cl2 > 0 else 0.0)
        Tv.append(tv); Tc.append(tv - cl2)
    for i, c in enumerate(chars):
        if Vo[i] > B[i]:
            segs.append((B[i], Vo[i], Tc[i], Tv[i], 'C'))
        src_end = B[i + 1] if i + 1 < len(chars) else last_end + 1
        tgt_end = Tc[i + 1] if i + 1 < len(chars) else pend
        segs.append((Vo[i], src_end, Tv[i], tgt_end, 'V'))
    # build the frame map (target frame -> fractional source frame) on the song timeline
    T0 = Tc[0] - 0.03; T1 = pend + 0.06
    nt = int((T1 - T0) * 1000 / FP)
    tgt_t = T0 + np.arange(nt) * FP / 1000
    src = np.full(nt, -1.0); isv = np.zeros(nt, bool)
    for sa, sb, ta, tb, kind in segs:
        Ls = (sb - sa) * FP / 1000; Lt = tb - ta
        m = (tgt_t >= ta) & (tgt_t < tb)
        x = tgt_t[m] - ta
        if kind == 'C' or Lt <= Ls:
            q = x * (Ls / Lt) if kind == 'V' else np.minimum(x * (Ls / Lt) if Lt < Ls else x - (Lt - Ls), Ls) 
            if kind == 'C' and Lt > Ls:  # longer consonant target: hold the first frame (closure/onset), then 1:1
                q = np.maximum(0, x - (Lt - Ls))
        else:
            h = min(0.05, Ls * 0.35); k2 = min(0.08, Ls * 0.3)
            mid_s = Ls - h - k2; mid_t = Lt - h - k2
            q = np.where(x < h, x, np.where(x < h + mid_t, h + (x - h) * mid_s / mid_t, Ls - (Lt - x)))
        src[m] = sa + q * 1000 / FP
        isv[m] = kind == 'V'
    # pre-roll / tail: map to the first/last source frames (silence-ish)
    src[tgt_t < Tc[0]] = max(0, B[0] - fr(0.03)) + (tgt_t[tgt_t < Tc[0]] - T0) * 1000 / FP
    tail = tgt_t >= pend
    src[tail] = np.minimum(n - 1, last_end + 1 + (tgt_t[tail] - pend) * 1000 / FP)
    src = np.clip(src, 0, n - 1.001)
    i0 = np.floor(src).astype(int); w = (src - i0)[:, None]
    sp2 = np.exp((1 - w) * np.log(sp[i0] + 1e-12) + w * np.log(sp[i0 + 1] + 1e-12))
    ap2 = (1 - w) * ap[i0] + w * ap[i0 + 1]
    v2 = voiced[np.clip(np.round(src).astype(int), 0, n - 1)] & isv
    cons = ~isv & (tgt_t >= Tc[0]) & (tgt_t < pend)
    sp2[cons] *= 10 ** (3 / 10)
    f02 = np.where(v2, melody(tgt_t), 0.0)
    # gentle 6-frame (15 ms) glide at vowel onsets so the pitch does not click in
    syn = pw.synthesize(np.ascontiguousarray(f02), np.ascontiguousarray(sp2), np.ascontiguousarray(ap2), sr, FP)
    # fades: last vowel fades over the final 60 ms
    fo = int(0.04 * sr); te = int((pend + 0.03 - T0) * sr)
    if te > fo and te < len(syn): syn[te - fo:te] *= np.linspace(1, 0, fo); syn[te:] = 0
    syn = librosa.resample(syn, orig_sr=sr, target_sr=SR_OUT, res_type='soxr_vhq')
    # level: match the original stem's active RMS on the phrase span
    a, b = Tc[0], pend
    g = orig_rms(a, b) / max(1e-9, float(np.sqrt(np.mean(syn[syn != 0] ** 2))) * 1.4)
    syn *= g
    k0 = int(round(T0 * SR_OUT)); out[k0:k0 + len(syn)] += syn[:len(out) - k0]
    rep.append({'phrase': chars, 'cons_ms': [round((Vo[i] - B[i]) * FP) for i in range(len(chars))],
                'tgt_c': [round(x, 3) for x in Tc], 'tgt_v': [round(x, 3) for x in Tv], 'gain_db': round(20 * np.log10(g), 1)})
sf.write(sys.argv[1], out.astype(np.float32), SR_OUT, subtype='FLOAT')
for r in rep: print(json.dumps(r, ensure_ascii=False))
