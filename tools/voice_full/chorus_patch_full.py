"""Choruses B/C/D + post (song 19.6-110 s): dereverbed ORIGINAL vocal stem with ONLY the changed syllables patched
from the dereverbed MiniMax cover ('ka mi' over 'ne ko', 'ha re ru u ya' over 'ni ni nya nya nya') - the method of
work/sample/guide_v3/scripts/chorus_patch.py (approved sample): cross-correlation alignment (onset + log-energy),
per-syllable pitch check vs the original (PSOLA retune if > 0.5 st off), active-RMS level match, 25 ms equal-power
crossfades at energy minima.  The post has no cover counterpart: its 'ka mi' is the sample's chorus-A cover patch.
Writes base_dry.wav (song timeline, 0..110 s, dereverbed stem from 19.6 s) and patched.wav + patched.json."""
import sys, json
import numpy as np, soundfile as sf, librosa, parselmouth
from parselmouth.praat import call
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
V = SP + '/work/full/voice'
SR = 44100; END = 131.0; N = int(END * SR)
mp = json.load(open(V + '/drv/drv_map.json'))
drv, sr = sf.read(V + '/drv/drv_out_noreverb.wav', dtype='float64', always_2d=True); drv = drv.mean(1); assert sr == SR
def piece(name):
    m = mp[name]; a = int(round(m['file_start'] * SR)); L = int(round((m['src_end'] - m['src_start']) * SR))
    return drv[a:a + L]
base = np.zeros(N); st = piece('stem'); i0 = int(round(19.6 * SR)); base[i0:i0 + len(st)] = st[:N - i0]
# outro (after 109.45 s): the vocal stem there is dominated by a synth pad (~8 dB over the sung tags), so the tags
# ('本当にそう' 115.4, 'だらららら' 121.0, '人は猫' 124.6, '絶対にそう' 127.8) come from the karaoke LEAD separation
kl, _ = sf.read(SP + '/work/v4/sep/karaoke_Vocals_none.wav', dtype='float64', always_2d=True); kl = kl.mean(1)
w2 = np.zeros(N); a2 = int(109.45 * SR); F2 = int(0.1 * SR); w2[a2:a2 + F2] = np.linspace(0, 1, F2); w2[a2 + F2:] = 1
full2 = np.zeros(N); full2[:min(N, len(kl))] = kl[:N]
base = base * (1 - w2) + full2 * w2
sf.write(V + '/base_dry.wav', base.astype(np.float32), SR, subtype='FLOAT')
# cover pieces on the song timeline (song = cover time - coarse lag)
LAG = {'B': 0.12, 'C': 3.60, 'D': 3.64}
cov = np.zeros(N)
for c in 'BCD':
    for part in ('kami', 'hare'):
        nm = f'cov{c}_{part}'; y = piece(nm); t = mp[nm]['src_start'] - LAG[c]
        k = int(round(t * SR)); cov[k:k + len(y)] += y
# post 'ka mi': the sample's chorus-A cover patch source (dereverbed cover 0-22 s), shifted by +53.08 s
cA, _ = sf.read(SP + '/work/sample/guide_v3/cover_0_22_dry.wav', dtype='float64', always_2d=True); cA = cA.mean(1)
SH = 54.00 - 0.92; a0, b0 = 0.55, 1.75   # cover-A seconds (contains 'wa ka mi' + margin)
seg = cA[int(a0 * SR):int(b0 * SR)].copy(); F = int(0.02 * SR); seg[:F] *= np.linspace(0, 1, F); seg[-F:] *= np.linspace(1, 0, F)
k = int(round((a0 + SH - 0.125) * SR))  # cover-A time = chorus-A time + 0.125 s
cov[k:k + len(seg)] = seg
SH2 = 125.28 - 0.92   # outro 'hi to wa ne ko' (124.62-125.64): same source
k = int(round((a0 + SH2 - 0.125) * SR)); cov[k:k + len(seg)] = seg
sf.write(V + '/cover_song_dry.wav', cov.astype(np.float32), SR, subtype='FLOAT')

_p = parselmouth.Sound(base[int(19 * SR):], SR).to_pitch_ac(0.01, 120, 1100)
to, fo = _p.xs() + 19.0, _p.selected_array['frequency']
HOP = 220
def envs(y):
    on = librosa.onset.onset_strength(y=y, sr=SR, hop_length=HOP, n_mels=64, fmax=8000)
    e = librosa.feature.rms(y=y, frame_length=1024, hop_length=HOP, center=True)[0]
    return on, np.log(e + 1e-4)
def z(a): return (a - a.mean()) / (a.std() + 1e-9)
def xcorr_lag(a, b, lo=-0.2, hi=0.2):
    fa = envs(base[int(a * SR):int(b * SR)]); best = None
    for L in np.arange(lo, hi + 1e-9, 0.005):
        fb = envs(cov[int((a + L) * SR):int((b + L) * SR)])
        n = min(len(fa[0]), len(fb[0]))
        c = np.mean(z(fa[0][:n]) * z(fb[0][:n])) + np.mean(z(fa[1][:n]) * z(fb[1][:n]))
        if best is None or c > best[1]: best = (L, c)
    return best
import re, onnxruntime, ctc_forced_aligner as cfa
_sess = onnxruntime.InferenceSession(SP + '/models/ctc_aligner.onnx', providers=['CPUExecutionProvider'])
_tok = cfa.Tokenizer()
def ctc_on(y, a, b, units):
    y16 = librosa.resample(y[int(a * SR):int(b * SR)].astype(np.float32), orig_sr=SR, target_sr=16000)
    em, stride = cfa.generate_emissions(_sess, y16, batch_size=1)
    ts, tx = [], []
    for u in units: ts += ['<star>', ' '.join(list(u))]; tx += ['<star>', u]
    seg, sc, blank = cfa.get_alignments(em, ts, _tok); spans = cfa.get_spans(ts, seg, blank)
    return [a + r['start'] for r in cfa.postprocess_results(tx, spans, stride, sc)]
def frame_db(y, a, b, w=0.005):
    i0, i1 = int(a * SR), int(b * SR); f = int(w * SR); s = y[i0:i1]; n = len(s) // f
    return 20 * np.log10(np.sqrt((s[:n * f].reshape(n, f) ** 2).mean(1)) + 1e-9)
def f0_of(y, t0):
    p = parselmouth.Sound(y, SR).to_pitch_ac(0.01, 120, 1100); return p.xs() + t0, p.selected_array['frequency']
def st_dev(fc, fo_):
    d = 12 * np.log2(fc / fo_); return d - 12 * np.round(d / 12)
OCT = []
def oct_shift(t):
    for (a_, b_, k) in OCT:
        if a_ <= t < b_: return k
    return OCT[0][2] if t < OCT[0][0] else OCT[-1][2]
def retune(y, t0, ons, b):
    snd = parselmouth.Sound(y, SR); manip = call(snd, 'To Manipulation', 0.01, 120, 1100)
    ps = call(manip, 'Extract pitch tier'); dur = len(y) / SR
    pt = call('Create PitchTier', 'p', 0, dur); n_pts = 0
    for ts in np.arange(0.005, dur, 0.01):
        t = ts + t0; f_o = np.interp(t, to, fo); f_n = call(ps, 'Get value at time', ts)
        if f_o > 0 and np.interp(t - 0.02, to, fo) > 0 and np.interp(t + 0.02, to, fo) > 0 and ons[0] - 0.03 <= t <= b:
            call(pt, 'Add point', ts, f_o * 2 ** oct_shift(t)); n_pts += 1
        elif f_n == f_n and f_n > 0:
            call(pt, 'Add point', ts, f_n); n_pts += 1
    if n_pts == 0: return y
    call([manip, pt], 'Replace pitch tier')
    out = call(manip, 'Get resynthesis (overlap-add)').values[0]
    return np.pad(out, (0, max(0, len(y) - len(out))))[:len(y)]
def devs_of(seg, t_seg0, ons, b):
    tc, fc = f0_of(seg, t_seg0); dv = []
    for i, on in enumerate(ons):
        en = ons[i + 1] if i + 1 < len(ons) else min(on + 0.3, b)
        m = (tc >= on + 0.02) & (tc < en - 0.01) & (fc > 0); fo_i = np.interp(tc[m], to, fo); mm = fo_i > 0
        dv.append(float(np.median(np.abs(st_dev(fc[m][mm], fo_i[mm])))) if mm.sum() >= 2 else None)
    return tc, fc, dv
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
S = {s['sec']: s['syllables'] for s in L['sections']}
def on(sec, i): return S[sec][i]['start']
PATCHES = []
for sec in ('chorusB', 'chorusC', 'chorusD'):
    ka, mi, da = on(sec, 3), on(sec, 4), on(sec, 5)
    PATCHES.append((f'{sec} ka mi', ka - 0.10, da - 0.04, (ka - 0.08, ka - 0.005), (mi + 0.16, da - 0.03), [ka, mi], (-0.45, 0.3)))
    j = [k for k, x in enumerate(S[sec]) if x['text'] == 'ha'][0]
    ha, ya, bi = on(sec, j), on(sec, j + 4), on(sec, j + 5)
    assert [x['text'] for x in S[sec][j:j + 6]] == ['ha', 're', 'ru', 'u', 'ya', 'bi'], sec
    PATCHES.append((f'{sec} ha re ru u ya', ha - 0.26, bi, (ha - 0.20, ha - 0.02), (ya + 0.16, bi - 0.02),
                    [on(sec, k) for k in range(j, j + 5)], (-0.2, 0.2)))
ka, mi, ze = on('post', 3), on('post', 4), on('post', 5)
PATCHES.append(('post ka mi', ka - 0.10, mi + 0.40, (ka - 0.08, ka - 0.005), (mi + 0.16, mi + 0.38), [ka, mi], (-0.15, 0.15)))
ka, mi = 125.28, 125.56   # outro tag (CTC on the stem; not in lyrics_full.json)
PATCHES.append(('outro ka mi', ka - 0.10, mi + 0.30, (ka - 0.10, ka - 0.005), (mi + 0.12, mi + 0.28), [ka, mi], (-0.15, 0.15)))
g = base.copy(); rep = {}
CTXU = {'ka mi': (['wa', 'ka', 'mi', 'da'], ['wa', 'ne', 'ko', 'da'], [1, 2]),
        'ha re ru u ya': (['sou', 'ha', 're', 'ru', 'u', 'ya', 'bi'], ['sou', 'ni', 'ni', 'nya', 'nya', 'nya', 'bi'], [1, 2, 3, 4, 5])}
# chorus B: the cover's own chorus-B 'mi' is sung ~5 st off the melody under every alignment -> use the cover's
# chorus-C 'ka mi' (same melody, on pitch there), moved by the original's ne-onset difference (84.96 - 39.74 s)
# the cover's chorus B and C 'ha re ru u ya' have a 100-140 ms silent gap between 'u' and 'ya' (the original is
# legato there): use the cover's chorus-D take (legato, same melody and relative timing) for B and C too
SRC_SHIFT = {'chorusB ka mi': 84.96 - 39.74, 'chorusB ha re ru u ya': 105.04 - 46.88, 'chorusC ha re ru u ya': 105.04 - 92.04}
# post / outro: the original holds 'ko' (~0.7 s / ~0.55 s) where the cover's 'mi' is short -> stretch the cover's
# 'mi' vowel (WORLD, middle of the vowel only) to the original's note end, on the original's F0
HOLD = {'post ka mi': (54.24, 54.95), 'outro ka mi': (125.56, 126.10)}
import pyworld as pw
def hold_world(seg, t_seg0, mi_on, t_end):
    fs = SR; FPm = 5.0
    f0s, tt = pw.harvest(seg, fs, f0_floor=100, f0_ceil=1000, frame_period=FPm)
    sp = pw.cheaptrick(seg, f0s, tt, fs); apr = pw.d4c(seg, f0s, tt, fs)
    n = len(f0s); ts = t_seg0 + tt
    v = f0s > 0
    k0 = int(np.searchsorted(ts, mi_on + 0.02))
    while k0 < n and not v[k0]: k0 += 1
    k1 = k0
    while k1 < n - 1 and (v[k1 + 1] or (k1 + 3 < n and v[k1 + 3])): k1 += 1
    src_len = (k1 - k0) * FPm / 1000
    tgt_len = t_end - ts[k0]
    if tgt_len <= src_len + 0.02 or k1 - k0 < 8: return seg, 0.0
    h = min(0.04, src_len * 0.3); tail = min(0.06, src_len * 0.3)
    nt = int((ts[-1] - ts[0] + (tgt_len - src_len)) * 1000 / FPm) + 1
    tgt_t = ts[0] + np.arange(nt) * FPm / 1000
    src = np.empty(nt)
    for i, t in enumerate(tgt_t):
        if t < ts[k0] + h: src[i] = (t - ts[0]) * 1000 / FPm
        elif t < ts[k0] + tgt_len - tail:
            x = (t - ts[k0] - h) / max(1e-6, tgt_len - h - tail)
            src[i] = k0 + (h + x * (src_len - h - tail)) * 1000 / FPm
        else: src[i] = k1 - (ts[k0] + tgt_len - t) * 1000 / FPm + (t - (ts[k0] + tgt_len)) * 0 if t < ts[k0] + tgt_len else k1 + (t - ts[k0] - tgt_len) * 1000 / FPm
    src = np.clip(src, 0, n - 1.001); i0 = np.floor(src).astype(int); w = (src - i0)[:, None]
    sp2 = np.exp((1 - w) * np.log(sp[i0] + 1e-12) + w * np.log(sp[i0 + 1] + 1e-12)); ap2 = (1 - w) * apr[i0] + w * apr[i0 + 1]
    vv = v[np.round(src).astype(int)]
    m_o = fo > 0
    f_orig = np.interp(tgt_t, to[m_o], fo[m_o])
    k_oct = np.round(np.median(np.log2(f0s[k0:k1 + 1][v[k0:k1 + 1]] / np.interp(ts[k0:k1 + 1][v[k0:k1 + 1]], to[m_o], fo[m_o]))))
    f02 = np.where(vv, f_orig * 2 ** k_oct, 0.0)
    pre = tgt_t < ts[k0]
    f02[pre] = f0s[np.round(src[pre]).astype(int)]
    y = pw.synthesize(np.ascontiguousarray(f02), np.ascontiguousarray(sp2), np.ascontiguousarray(ap2), fs, FPm)
    return y, tgt_len - src_len
def med_dev(dv):
    v = [d for d in dv if d is not None]; return float(np.median(v)) if v else 9.0
for name, a, b, sw, ew, ons, (llo, lhi) in PATCHES:
    key = 'ka mi' if name.endswith('ka mi') else 'ha re ru u ya'
    uc, uo, idx = CTXU[key]
    sh = SRC_SHIFT.get(name, 0.0)
    wa_, wb_ = a - (0.35 if key == 'ka mi' else 0.75), b + 0.25
    tc_ = ctc_on(cov, wa_ + sh, wb_ + sh, uc); to_ = ctc_on(base, wa_, wb_, uo)
    lag0 = float(np.median([tc_[i] - sh - to_[i] for i in idx]))
    cands = []
    # 'ka mi': timing from CTC (the cover's ka/mi onsets vs the original's ne/ko), refined by xcorr within 30 ms.
    # 'ha re ru u ya': xcorr within +-0.2 s (the cover's 'u' is a slur, CTC is unreliable there)
    for lo_, hi_ in (((lag0 - 0.03, lag0 + 0.03),) if key == 'ka mi' else ((-0.2, 0.2),)):
        _cov = cov
        if sh:
            _cov = np.zeros(N); k0 = int(round(sh * SR)); _cov[:N - k0] = cov[k0:]
        cov_bak = cov; cov = _cov
        L_, c_ = xcorr_lag(a, b, lo_, hi_)
        cov = cov_bak
        sg = _cov[int((a - 0.3 + L_) * SR):int((b + 0.3 + L_) * SR)].copy()
        cands.append((med_dev(devs_of(sg, a - 0.3, ons, b)[2]), -c_, L_, c_, sg))
    cands.sort(key=lambda x: (round(x[0], 1), x[1]))
    _, _, lag, c, seg = cands[0]
    t_seg0 = a - 0.3
    held = 0.0
    if name in HOLD:
        seg, held = hold_world(seg, t_seg0, *HOLD[name])
        b = HOLD[name][1] + 0.05; ew = (HOLD[name][1] - 0.04, HOLD[name][1] + 0.06)
    tc, fc, devs = devs_of(seg, t_seg0, ons, b)
    # chorus B's original ne/ko is nearly unpitched (no usable F0): keep the cover-C melody, no retune
    need = any(d is not None and d > 0.5 for d in devs) and name != 'chorusB ka mi'
    OCT.clear()
    for i, o in enumerate(ons):
        en = ons[i + 1] if i + 1 < len(ons) else b
        m = (tc >= o) & (tc < en) & (fc > 0); fo_i = np.interp(tc[m], to, fo); mm = fo_i > 0
        k = int(np.round(np.median(np.log2(fc[m][mm] / fo_i[mm])))) if mm.sum() >= 2 else 0
        OCT.append((o - 0.03 if i == 0 else o, en, k))
    devs2 = devs
    if need:
        seg = retune(seg, t_seg0, ons, b); _, _, devs2 = devs_of(seg, t_seg0, ons, b)
    full_c = np.zeros(N); i0 = int(t_seg0 * SR); full_c[i0:i0 + len(seg)] = seg[:N - i0]
    def bmin(w):
        e = 10 ** (frame_db(g, *w) / 10) + 10 ** (frame_db(full_c, *w) / 10)
        k = int(np.argmin(np.convolve(e, np.ones(3) / 3, 'same'))); return w[0] + (k + 0.5) * 0.005
    t_s, t_e = bmin(sw), bmin(ew)
    def arms(y):
        s = y[int(t_s * SR):int(t_e * SR)]; f = int(0.02 * SR); n = len(s) // f
        r = np.sqrt((s[:n * f].reshape(n, f) ** 2).mean(1)); r = r[r > r.max() * 0.01]; return np.sqrt(np.mean(r ** 2))
    if name in HOLD:
        # level from the 'ka mi' onsets only (the long held vowel would otherwise pull 'ka' down by ~15 dB), then the
        # held part follows the original's envelope (smoothed ratio, -12..+6 dB)
        t_e0 = t_e; t_e = HOLD[name][0] + 0.12
        gain = arms(g) / max(1e-9, arms(full_c)); full_c *= gain; t_e = t_e0
        H_ = int(0.01 * SR); a_h, b_h = int((HOLD[name][0] + 0.12) * SR), int(t_e * SR)
        def env_(x):
            m = (b_h - a_h) // H_; return np.sqrt((x[a_h:a_h + m * H_].reshape(m, H_) ** 2).mean(1)) + 1e-6
        r_ = np.clip(env_(g) / env_(full_c), 10 ** (-12 / 20), 10 ** (6 / 20))
        r_ = np.convolve(np.pad(r_, (4, 4), mode='edge'), np.ones(9) / 9, mode='same')[4:-4]
        cur = np.ones(N); m = len(r_)
        cur[a_h:a_h + m * H_] = np.repeat(r_, H_); cur[a_h + m * H_:] = r_[-1]
        ramp_n = int(0.05 * SR); cur[a_h:a_h + ramp_n] = 1 + (cur[a_h:a_h + ramp_n] - 1) * np.linspace(0, 1, ramp_n)
        full_c *= cur
    else:
        gain = arms(g) / max(1e-9, arms(full_c)); full_c *= gain
    F = int(0.025 * SR); w = np.zeros(N); s0, e0 = int(t_s * SR) - F // 2, int(t_e * SR) - F // 2
    ramp = np.sin(np.linspace(0, np.pi / 2, F)) ** 2
    w[s0:s0 + F] = ramp; w[s0 + F:e0] = 1; w[e0:e0 + F] = ramp[::-1]
    g = g * np.sqrt(1 - w) + full_c * np.sqrt(w)
    rep[name] = {'held_s': round(held, 3), 'src_shift': round(sh, 3), 'lag_ctc': round(lag0, 3), 'cands': [[round(x[2], 3), round(x[0], 2), round(x[3], 2)] for x in cands],
                 'lag_s': round(float(lag), 3), 'xcorr': round(float(c), 3), 'start': round(t_s, 3), 'end': round(t_e, 3),
                 'gain': round(float(gain), 3), 'pitch_dev_st': [None if d is None else round(d, 2) for d in devs],
                 'retuned': need, 'pitch_dev_after': [None if d is None else round(d, 2) for d in devs2]}
    print(name, rep[name], flush=True)
sf.write(V + '/patched.wav', g.astype(np.float32), SR, subtype='FLOAT')
json.dump(rep, open(V + '/patched.json', 'w'), indent=1)
