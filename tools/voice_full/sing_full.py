"""TTS-sung guide for the Chinese lines (generalises work/sample/fix/sing_tts.py, the approved sample's method):
V3 Qwen3-TTS speech -> WORLD analysis -> per-syllable time map onto the lyric table timing -> the ORIGINAL melody
(orig_f0.npy) -> WORLD synthesis.  Changes vs sing_tts.py (all aimed at smoothness):
  * pauses inside a TTS take are dropped (a vowel never stretches over TTS silence -> no holes inside a phrase);
  * stop closures are capped at 40 ms; the closure before a stop is synthesised as a short dip, not a gap;
  * consonants inside a phrase keep the melody's voicing context (no long unvoiced gaps: aspirated/fricative
    consonants are capped at 110 ms, unaspirated stops at their natural length);
  * phrase ends decay over 90 ms (the TTS coda is kept 1:1) instead of a 40 ms cut;
  * optional per-syllable rest ends (the original's voicing) so held notes stop where the original stops.
usage: sing_full.py SPEC.json OUT.wav [--only NAME,NAME]
SPEC: list of {name, tts, off, chars, starts, [ends], pend, [gain_db]}   (ends[i] = vowel end or null = legato)"""
import sys, json, argparse, numpy as np, soundfile as sf, pyworld as pw, librosa
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
D = SP + '/work/full/voice/tts'
FP = 2.5
SR_OUT = 44100
ap = argparse.ArgumentParser(); ap.add_argument('spec'); ap.add_argument('out'); ap.add_argument('--only', default='')
ap.add_argument('--dur', type=float, default=134.2)
ap.add_argument('--debug', action='store_true')
args = ap.parse_args()
SPEC = json.load(open(args.spec))
if args.only:
    keep = set(args.only.split(',')); SPEC = [p for p in SPEC if p['name'] in keep]
# pinyin initials: unaspirated stops/affricates (never lengthened), other unvoiced initials
from pypinyin import pinyin, Style
def initial(c):
    i = pinyin(c, style=Style.INITIALS, strict=False)[0][0]
    return i
UNASP_I = {'b', 'd', 'g', 'j', 'zh', 'z'}
UNV_I = {'b', 'd', 'g', 'j', 'zh', 'z', 'p', 't', 'k', 'q', 'ch', 'c', 'f', 'h', 'x', 'sh', 's'}
ot, of0 = np.load(SP + '/work/orig_f0.npy')
ov, osr = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', always_2d=True); ov = ov.mean(1)

def orig_rms(a, b):
    s = ov[int(a * osr):int(b * osr)]; f = 882; n = len(s) // f
    r = np.sqrt((s[:n * f].reshape(n, f) ** 2).mean(1)); r = r[r > r.max() * 0.1]
    return float(np.sqrt(np.mean(r ** 2)))

def melody(tt):
    m = of0 > 0
    return np.interp(tt, ot[m], of0[m])

def runs(v):
    r = []; i = 0
    while i < len(v):
        j = i
        while j < len(v) and v[j] == v[i]: j += 1
        r.append((v[i], i, j)); i = j
    return r

out = np.zeros(int(args.dur * SR_OUT))
rep = []
for P in SPEC:
    chars, starts, pend = P['chars'], P['starts'], P['pend']
    ends = P.get('ends') or [None] * len(chars)
    fid, off = P['tts'], P['off']
    y, sr = sf.read(f'{D}/out/{fid}.wav', dtype='float64')
    call = json.load(open(f'{D}/ctc_{fid}.json'))
    ctc = call[off:off + len(chars)]
    assert ''.join(c['u'] for c in ctc) == chars, (P['name'], [c['u'] for c in ctc], chars)
    ca = max(0.0, ctc[0]['start'] - 0.25) if off == 0 else (call[off - 1]['end'] + ctc[0]['start']) / 2
    cb = len(y) / sr if off + len(chars) >= len(call) else (ctc[-1]['end'] + call[off + len(chars)]['start']) / 2
    if off > 0: ca = max(ca, ctc[0]['start'] - 0.25)
    y = y[int(ca * sr):int(cb * sr)].copy()
    ctc = [dict(c, start=c['start'] - ca, end=c['end'] - ca) for c in ctc]
    fo_ = int(0.01 * sr); y[:fo_] *= np.linspace(0, 1, fo_); y[-fo_:] *= np.linspace(1, 0, fo_)
    f0, tt = pw.harvest(y, sr, f0_floor=70, f0_ceil=500, frame_period=FP)
    sp = pw.cheaptrick(y, f0, tt, sr); ap_ = pw.d4c(y, f0, tt, sr)
    n = len(f0)
    hop = int(FP * sr / 1000)
    yp = np.pad(y, (240, 240 + 480))
    P_ = np.abs(np.fft.rfft(np.stack([yp[k * hop:k * hop + 480] * np.hanning(480) for k in range(n)]), axis=1)) ** 2
    fq = np.fft.rfftfreq(480, 1 / sr)
    Lb = P_[:, (fq > 80) & (fq < 900)].sum(1); Hb = P_[:, (fq > 2500) & (fq < 8000)].sum(1)
    e = 10 * np.log10(Lb + 1e-12); Ef = 10 * np.log10(P_.sum(1) + 1e-12)
    emax = Ef.max()
    voiced = (Lb > 0.6 * Hb) & (e > e.max() - 35)
    for val, i, j in runs(voiced):
        if not val and 0 < i and j < n and (j - i) * FP < 10: voiced[i:j] = True
    for val, i, j in runs(voiced):
        if val and (j - i) * FP < 15: voiced[i:j] = False
    audible = Ef > emax - 42            # anything above this is speech (consonant noise included)
    fr = lambda s: int(round(s * 1000 / FP))
    B, Vo, Ve = [], [], []
    for i, (c, cs) in enumerate(zip(chars, ctc)):
        s0 = fr(cs['start'])
        ini = initial(c)
        if i == 0:
            k = max(0, s0 - fr(0.15))
            while k < n and not (voiced[k] and voiced[min(n - 1, k + fr(0.03))]): k += 1
            u = k
            while u > 0 and audible[u - 1] and (k - u) * FP < 160: u -= 1
            if ini in UNASP_I: u = max(u, k - fr(0.04))
            B.append(u if ini in UNV_I else k); Vo.append(k); continue
        a, b2 = max(fr(ctc[i - 1]['end']) - fr(0.03), Vo[-1] + fr(0.03)), min(n - 1, s0 + fr(0.04))
        unv = [k for k in range(a, b2) if not voiced[k]]
        if unv and ini in UNV_I:
            # last contiguous unvoiced run before the vowel = the consonant (+ closure)
            k = unv[-1] + 1; u = unv[-1]
            while k < n - 1 and not voiced[k]: k += 1
            while u > a and not voiced[u - 1]: u -= 1
            # drop silence (pause) at the start of the run: keep only audible frames + <= 40 ms closure
            u2 = u
            while u2 < k and not audible[u2]: u2 += 1
            u = max(u, u2 - fr(0.04)) if ini in UNASP_I else u2
            # the consonant proper = the last loud block before the vowel (pauses / breaths before it are dropped)
            j2 = k - 1; quiet = 0
            while j2 > u:
                if Ef[j2 - 1] > emax - 32: quiet = 0
                else:
                    quiet += 1
                    if quiet * FP > 10: break
                j2 -= 1
            u = max(u, j2 + quiet - fr(0.03 if ini in UNASP_I else 0.01))
            u = max(u, k - fr(0.06 if ini in UNASP_I else 0.16))
            B.append(min(u, k)); Vo.append(k)
        elif unv:
            # voiced initial with a pause in front: vowel starts after the pause
            k = unv[-1] + 1
            while k < n - 1 and not voiced[k]: k += 1
            B.append(k); Vo.append(k)
        else:
            m = a + int(np.argmin(e[a:b2])); B.append(m); Vo.append(m)
    for i in range(len(chars)):
        lim = B[i + 1] if i + 1 < len(chars) else n
        j = Vo[i]
        # end of this syllable's voiced run (allow 20 ms dropouts), then its audible decay (coda/nasal)
        last = j; miss = 0
        while j < lim:
            if voiced[j]: last = j; miss = 0
            else:
                miss += 1
                if miss * FP > 20: break
            j += 1
        k = last + 1
        if i + 1 == len(chars) or (ends[i] is not None and (starts[i + 1] - ends[i]) > 0.1):
            while k < lim and audible[k] and (k - last) * FP < 60: k += 1   # decay only before real rests
        Ve.append(k if (i + 1 == len(chars) or lim - k > fr(0.03)) else lim)
    # ---------------------------------------------------------------- target landmarks
    Tc, Tv = [], []
    for i, c in enumerate(chars):
        cl = (Vo[i] - B[i]) * FP / 1000
        ini = initial(c)
        if Vo[i] > B[i]:
            cl2 = cl if ini in UNASP_I else min(0.11, max(0.05, cl))
            cl2 = min(cl2, 0.06) if ini in UNASP_I else cl2
        else:
            cl2 = 0.0
        if cl2 > 0 and i > 0:
            cl2 = min(cl2, 0.5 * (starts[i] - starts[i - 1]))   # fast passages: the previous vowel keeps >= half its slot
        tv = starts[i] + (0.04 if cl2 > 0 else 0.0)
        Tv.append(tv); Tc.append(tv - cl2)
    Te = []
    for i in range(len(chars)):
        if i + 1 < len(chars):
            te = Tc[i + 1] if ends[i] is None else min(ends[i], Tc[i + 1])
        else:
            te = pend
        Te.append(max(te, Tv[i] + 0.03))
    segs = []
    for i in range(len(chars)):
        if Vo[i] > B[i]: segs.append((B[i], Vo[i], Tc[i], Tv[i], 'C'))
        segs.append((Vo[i], Ve[i], Tv[i], Te[i], 'V'))
    T0 = Tc[0] - 0.03; T1 = pend + 0.12
    nt = int((T1 - T0) * 1000 / FP)
    tgt_t = T0 + np.arange(nt) * FP / 1000
    src = np.full(nt, -1.0); isv = np.zeros(nt, bool); gap = np.ones(nt, bool)
    for sa, sb, ta, tb, kind in segs:
        Ls = max(FP / 1000, (sb - sa) * FP / 1000); Lt = tb - ta
        m = (tgt_t >= ta) & (tgt_t < tb)
        x = tgt_t[m] - ta
        if kind == 'C':
            q = np.maximum(0, x - (Lt - Ls)) if Lt > Ls else x * (Ls / Lt)
        elif Lt <= Ls:
            # target shorter than the source vowel (fast passages): keep the first 25 ms, compress the rest
            h = min(0.025, Lt * 0.3, Ls * 0.3)
            q = np.where(x < h, x, h + (x - h) * (Ls - h) / max(1e-6, Lt - h))
        else:
            h = min(0.05, Ls * 0.35); k2 = min(0.08, Ls * 0.3)
            mid_s = Ls - h - k2; mid_t = Lt - h - k2
            q = np.where(x < h, x, np.where(x < h + mid_t, h + (x - h) * mid_s / mid_t, Ls - (Lt - x)))
        src[m] = sa + q * 1000 / FP
        isv[m] = kind == 'V'; gap[m] = False
    # short closures (< 50 ms, e.g. the stop between 叮 and 咚): no silent hole - keep the previous vowel's last
    # frame voiced through the closure and dip it by up to 20 dB (raised cosine), like a sung legato stop
    dip = np.zeros(nt)
    for val, i, j in runs(gap):
        if val and i > 0 and j < nt and (j - i) * FP < 50 and isv[i - 1]:
            src[i:j] = src[i - 1]; isv[i:j] = True; gap[i:j] = False
            ext = fr(0.012); a_, b_ = max(0, i - ext), min(nt, j + ext)
            dip[a_:b_] = np.maximum(dip[a_:b_], np.sin(np.linspace(0, np.pi, b_ - a_)))
    pre = tgt_t < Tc[0]
    src[pre] = max(0, B[0] - fr(0.03)) + (tgt_t[pre] - T0) * 1000 / FP
    tail = tgt_t >= pend
    src[tail] = np.minimum(n - 1, Ve[-1] + (tgt_t[tail] - pend) * 1000 / FP)
    gap[pre] = False; gap[tail] = False
    src = np.where(src < 0, 0, src)
    src = np.clip(src, 0, n - 1.001)
    i0 = np.floor(src).astype(int); w = (src - i0)[:, None]
    sp2 = np.exp((1 - w) * np.log(sp[i0] + 1e-12) + w * np.log(sp[i0 + 1] + 1e-12))
    ap2 = (1 - w) * ap_[i0] + w * ap_[i0 + 1]
    # every frame of a vowel segment is voiced (a breathy / mis-detected frame inside a vowel must not become a
    # voicing hole); only near-silent source frames stay unvoiced
    v2 = isv & (Ef[np.clip(np.round(src).astype(int), 0, n - 1)] > emax - 50)
    # frames we voice but harvest found unvoiced in the source carry D4C aperiodicity 1.0 (pure noise when
    # synthesised): give them the phrase's typical voiced aperiodicity instead
    si = np.clip(np.round(src).astype(int), 0, n - 1)
    hv = f0 > 0
    if hv.any():
        ap_med = np.median(ap_[hv], axis=0)
        fix = v2 & ~hv[si]
        ap2[fix] = np.minimum(ap2[fix], ap_med[None, :])
    cons = ~isv & ~gap & (tgt_t >= Tc[0]) & (tgt_t < pend)
    sp2[cons] *= 10 ** (3 / 10)
    sp2[gap] *= 1e-6
    sp2 *= (10 ** (-20 * dip / 10))[:, None]
    f02 = np.where(v2, melody(tgt_t), 0.0)
    if args.debug:
        for k in range(0, nt, 4):
            print(f'  {tgt_t[k]:.3f} src {src[k]:7.1f} ({src[k]*FP/1000+ca:.3f}s) isv {int(isv[k])} gap {int(gap[k])} v2 {int(v2[k])} '
                  f'f0 {f02[k]:6.1f} Ef {Ef[int(round(src[k]))]-emax:6.1f} ap {ap2[k, 40]:.2f}')
    syn = pw.synthesize(np.ascontiguousarray(f02), np.ascontiguousarray(sp2), np.ascontiguousarray(ap2), sr, FP)
    # rests inside the phrase: short fades instead of hard edges
    g_env = np.ones(len(syn))
    for val, i, j in runs(gap):
        if val:
            a_, b_ = int(i * FP / 1000 * sr), int(j * FP / 1000 * sr)
            F = int(min(0.025, (j - i) * FP / 1000 / 3) * sr)
            g_env[a_:b_] = 0
            g_env[max(0, a_ - F):a_] *= np.linspace(1, 0, a_ - max(0, a_ - F))
            g_env[b_:b_ + F] *= np.linspace(0, 1, len(g_env[b_:b_ + F]))
    syn *= g_env[:len(syn)]
    fo = int(P.get('fade', 0.09) * sr); te = int((pend + 0.05 - T0) * sr)
    if te > fo and te < len(syn): syn[te - fo:te] *= np.linspace(1, 0, fo) ** 1.5; syn[te:] = 0
    syn = librosa.resample(syn, orig_sr=sr, target_sr=SR_OUT, res_type='soxr_vhq')
    a, b = Tc[0], pend
    g = orig_rms(a, b) / max(1e-9, float(np.sqrt(np.mean(syn[np.abs(syn) > 1e-5] ** 2))) * 1.4)
    g *= 10 ** (P.get('gain_db', 0.0) / 20)
    syn *= g
    k0 = int(round(T0 * SR_OUT)); out[k0:k0 + len(syn)] += syn[:len(out) - k0]
    rep.append({'name': P['name'], 'phrase': chars, 'cons_ms': [round((Vo[i] - B[i]) * FP) for i in range(len(chars))],
                'src_vowel_ms': [round((Ve[i] - Vo[i]) * FP) for i in range(len(chars))],
                'tgt_c': [round(x, 3) for x in Tc], 'tgt_v': [round(x, 3) for x in Tv], 'tgt_e': [round(x, 3) for x in Te],
                'gain_db': round(20 * np.log10(g), 1)})
sf.write(args.out, out.astype(np.float32), SR_OUT, subtype='FLOAT')
for r in rep: print(json.dumps(r, ensure_ascii=False))
