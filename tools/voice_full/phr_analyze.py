"""For each Chinese section: per syllable start, next start, end of the original's voicing after the onset,
and whether a rest (unvoiced gap >= GAP s) separates it from the next syllable."""
import json, numpy as np, soundfile as sf
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
ot, of0 = np.load(SP + '/work/orig_f0.npy')
y, sr = sf.read(SP + '/work/stems/vocals.wav', dtype='float32', always_2d=True); y = y.mean(1)
H = int(0.005 * sr); n = len(y) // H
E = 20 * np.log10(np.sqrt((y[:n * H].reshape(n, H) ** 2).mean(1)) + 1e-9)
def vend(t0, t1):
    """last voiced time in [t0, t1) of the first voiced run after t0 (allowing 15 ms dropouts)"""
    m = (ot >= t0) & (ot < t1); tt, ff = ot[m], of0[m]
    v = ff > 0
    if not v.any(): return None
    k = None
    for j in range(len(v) - 6):
        if v[j:j + 6].all(): k = j; break
    if k is None: return None
    last = k; miss = 0
    for j in range(k, len(v)):
        if v[j]: last = j; miss = 0
        else:
            miss += 1
            if miss > 3: break
    return float(tt[last]) + 0.005
GAP = 0.16
for s in L['sections']:
    if s['sec'] not in ('verse2', 'verse3', 'pre1', 'pre1b', 'bridge1', 'bridge2', 'pre2'): continue
    sy = s['syllables']
    print('==', s['sec'])
    row = []
    for i, x in enumerate(sy):
        nxt = sy[i + 1]['start'] if i + 1 < len(sy) else x['start'] + 2.0
        ve = vend(x['start'] - 0.01, nxt - 0.01)
        gap = (nxt - ve) if ve else None
        rest = gap is not None and gap >= GAP
        row.append(f"{x['text']}{x['start']:.2f}" + (f"~{ve:.2f}" if ve else '~?') + (f' |REST {gap:.2f}|' if rest else ''))
    print('  ' + '  '.join(row))
