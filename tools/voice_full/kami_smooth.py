"""Smooth the 'ka mi' (神) patches: the splice leaves 40-70 ms silent gaps (deeper than a natural k closure) at
wa->ka and sometimes mi->da. Each gap run (our envelope > 15 dB under the original's, relative) is shortened to a
~20 ms closure by PSOLA-lengthening the preceding voiced 100 ms over it. vocal_full_v6.wav -> vocal_full_v7.wav"""
import json, numpy as np, soundfile as sf
from parselmouth.praat import call
import parselmouth
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'; V = SP + '/work/full/voice'
SR = 44100; S = lambda t: int(round(t * SR))
v, _ = sf.read(V + '/vocal_full_v6.wav', dtype='float64'); O, _ = sf.read(SP + '/work/stems/vocals.wav', dtype='float64'); O = O.mean(1)
h = 441
def env(x): n = len(x) // h; return 20 * np.log10(np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-9)
def runs(v, a, b):
    ev, eo = env(v), env(O); i0, i1 = int(a * 100), int(b * 100); dv, do = ev[i0:i1], eo[i0:i1]
    rel = dv - do - np.median((dv - do)[do > do.max() - 25]); bad = (rel < -15) & (do > do.max() - 20)
    out, k = [], 0
    while k < len(bad):
        if bad[k]:
            j = k
            while j + 1 < len(bad) and bad[j + 1]: j += 1
            if j - k + 1 >= 2: out.append(((i0 + k) / 100, (i0 + j + 1) / 100))
            k = j + 1
        else: k += 1
    return out
d = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
regions = []
for s in d['sections']:
    y = s['syllables']
    for i in range(1, len(y) - 2):
        if y[i]['text'] == 'ka' and y[i + 1]['text'] == 'mi': regions.append((y[i - 1]['start'], y[i + 2]['start'] + 0.1))
regions.append((110.6, 111.5))  # outro hito wa ka mi
out = v.copy(); X = S(0.008); log = []
for a, b in regions:
    for s0, e0 in runs(out, a, b):
        keep = 0.02 if e0 - s0 > 0.04 else 0.0
        t_end = e0 - keep
        if t_end - s0 < 0.02: continue
        pa = s0 - 0.10
        snd = parselmouth.Sound(out[S(pa):S(s0)], SR)
        try:
            man = call(snd, 'To Manipulation', 0.01, 120, 900); dt = call(man, 'Extract duration tier')
            call(dt, 'Add point', 0.0, (t_end - pa) / (s0 - pa)); call([man, dt], 'Replace duration tier')
            fill = call(man, 'Get resynthesis (overlap-add)').values[0]
        except Exception as ex:
            log.append(f'skip {s0:.2f} ({ex.__class__.__name__})'); continue
        L = S(t_end) - S(pa); fill = np.pad(fill, (0, max(0, L - len(fill))))[:L]
        w = np.ones(L); w[:X] = np.linspace(0, 1, X); w[-X:] = np.linspace(1, 0, X)  # fade out into the closure
        seg = out[S(pa):S(t_end)]; m = np.zeros(L); m[:X] = 1 - np.linspace(0, 1, X)
        out[S(pa):S(t_end)] = seg * m + fill * w * (1 - m) if False else seg * (1 - w) + fill * w
        log.append(f'fill {s0:.2f}-{e0:.2f} -> closure {keep*1000:.0f} ms')
sf.write(V + '/vocal_full_v7.wav', out.astype(np.float32), SR, subtype='FLOAT')
for a, b in regions:
    for s0, e0 in runs(out, a, b):
        if e0 - s0 < 0.05: continue
        t_end = e0 - 0.02
        i0, i1 = S(s0 - 0.25), S(s0 - 0.02); seg_ = out[i0:i1]; w8 = S(0.08)
        en = np.convolve(seg_ ** 2, np.ones(w8), 'valid'); k0 = i0 + int(np.argmax(en)); src = out[k0:k0 + w8]
        snd = parselmouth.Sound(src, SR)
        try:
            man = call(snd, 'To Manipulation', 0.01, 120, 900); dt = call(man, 'Extract duration tier')
            call(dt, 'Add point', 0.0, (t_end - s0 + 0.03) / 0.08); call([man, dt], 'Replace duration tier')
            fill = call(man, 'Get resynthesis (overlap-add)').values[0]
        except Exception as ex:
            log.append(f'skip2 {s0:.2f}'); continue
        L = S(t_end) - S(s0 - 0.03); fill = np.pad(fill, (0, max(0, L - len(fill))))[:L]
        ref = np.sqrt((out[S(s0 - 0.06):S(s0 - 0.03)] ** 2).mean()) + 1e-9; fill *= ref / (np.sqrt((fill[:S(0.03)] ** 2).mean()) + 1e-9)
        w = np.ones(L); w[:X] = np.linspace(0, 1, X); w[-X:] = np.linspace(1, 0, X)
        seg = out[S(s0 - 0.03):S(t_end)]; out[S(s0 - 0.03):S(t_end)] = seg * (1 - w) + fill * w
        log.append(f'fill2 {s0:.2f}-{e0:.2f}')
sf.write(V + '/vocal_full_v7.wav', out.astype(np.float32), SR, subtype='FLOAT')
print('\n'.join(log))
left = [(a, runs(out, a, b)) for a, b in regions]
print('remaining gap runs:', [(round(a, 2), r) for a, r in left if r])
