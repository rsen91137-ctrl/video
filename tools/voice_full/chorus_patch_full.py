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
# outro (second, short dereverb run 108.8-130.6 s): crossfade in at 109.5 s (silence after chorus D's last 'na')
o2, _ = sf.read(V + '/drv2/drv2_out_noreverb.wav', dtype='float64', always_2d=True); o2 = o2.mean(1)
w2 = np.zeros(N); a2 = int(109.45 * SR); F2 = int(0.1 * SR); w2[a2:a2 + F2] = np.linspace(0, 1, F2); w2[a2 + F2:] = 1
full2 = np.zeros(N); j0 = int(round(108.8 * SR)); full2[j0:j0 + len(o2)] = o2[:N - j0]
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
k = int(round((a0 + SH + 0.125) * SR))  # the cover-A lag vs chorus A was +0.125 s
cov[k:k + len(seg)] = seg
SH2 = 125.28 - 0.92   # outro 'hi to wa ne ko' (124.62-125.64): same source
k = int(round((a0 + SH2 + 0.125) * SR)); cov[k:k + len(seg)] = seg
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
    PATCHES.append((f'{sec} ka mi', ka - 0.10, da - 0.04, (ka - 0.08, ka - 0.005), (mi + 0.16, da - 0.03), [ka, mi], (-0.2, 0.2)))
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
for name, a, b, sw, ew, ons, (llo, lhi) in PATCHES:
    lag, c = xcorr_lag(a, b, llo, lhi)
    t_seg0 = a - 0.3
    seg = cov[int((t_seg0 + lag) * SR):int((b + 0.3 + lag) * SR)].copy()
    tc, fc, devs = devs_of(seg, t_seg0, ons, b)
    need = any(d is not None and d > 0.5 for d in devs)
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
    gain = arms(g) / max(1e-9, arms(full_c)); full_c *= gain
    F = int(0.025 * SR); w = np.zeros(N); s0, e0 = int(t_s * SR) - F // 2, int(t_e * SR) - F // 2
    ramp = np.sin(np.linspace(0, np.pi / 2, F)) ** 2
    w[s0:s0 + F] = ramp; w[s0 + F:e0] = 1; w[e0:e0 + F] = ramp[::-1]
    g = g * np.sqrt(1 - w) + full_c * np.sqrt(w)
    rep[name] = {'lag_s': round(float(lag), 3), 'xcorr': round(float(c), 3), 'start': round(t_s, 3), 'end': round(t_e, 3),
                 'gain': round(float(gain), 3), 'pitch_dev_st': [None if d is None else round(d, 2) for d in devs],
                 'retuned': need, 'pitch_dev_after': [None if d is None else round(d, 2) for d in devs2]}
    print(name, rep[name], flush=True)
sf.write(V + '/patched.wav', g.astype(np.float32), SR, subtype='FLOAT')
json.dump(rep, open(V + '/patched.json', 'w'), indent=1)
