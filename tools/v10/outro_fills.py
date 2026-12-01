"""Fill the outro spots where the original keeps singing but our chorus-D copy rests or sings another note: PSOLA-lengthen
the preceding vowel over the span, with the ORIGINAL outro pitch contour, then fade out before the next syllable.
Each fill is kept only if it adds no onset. usage: outro_fills.py IN.wav OUT.wav"""
import sys, numpy as np, soundfile as sf, librosa, parselmouth
from parselmouth.praat import call
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
SR = 44100; S = lambda t: int(round(t * SR))
x, _ = sf.read(sys.argv[1], dtype='float64'); out = x.copy()
t_f, f_f = np.load(SP + '/work/orig_f0.npy'); dt = t_f[1] - t_f[0]
FILLS = [(112.08, 112.24, 112.52), (114.20, 114.33, 114.56), (119.25, 119.38, 119.60)]  # (vowel a, vowel b, fill until)
def onsets(sig, a, b): return len(librosa.onset.onset_detect(y=sig[S(a):S(b)], sr=SR, hop_length=256, units='time'))
for va, vb, ve in FILLS:
    snd = parselmouth.Sound(out[S(va):S(vb)], SR); man = call(snd, 'To Manipulation', 0.01, 150, 1100)
    k = (ve - va) / (vb - va); dtier = call(man, 'Extract duration tier'); call(dtier, 'Add point', 0.0, k); call([man, dtier], 'Replace duration tier')
    seg = f_f[int(va / dt):int(ve / dt)]; st = np.where(seg > 0, 12 * np.log2(np.maximum(seg, 1) / 440) + 69, np.nan)
    ok = ~np.isnan(st); st = np.interp(np.arange(len(st)), np.where(ok)[0], st[ok]); st = np.convolve(st, np.ones(5) / 5, mode='same')
    pt = call(man, 'Extract pitch tier'); call(pt, 'Remove points between', 0, 99)
    for i_, s_ in enumerate(st): call(pt, 'Add point', i_ * dt / k, 440 * 2 ** ((s_ - 69) / 12))
    call([man, pt], 'Replace pitch tier'); y = call(man, 'Get resynthesis (overlap-add)').values[0]
    L = S(ve) - S(va); y = np.pad(y, (0, max(0, L - len(y))))[:L]
    ref = np.sqrt((out[S(va):S(vb)] ** 2).mean()); y *= (ref + 1e-9) / (np.sqrt((y[:S(vb - va)] ** 2).mean()) + 1e-9)
    w = np.ones(L); Fi, Fo = S(0.015), S(0.03); w[:Fi] = np.linspace(0, 1, Fi); w[-Fo:] = np.linspace(1, 0, Fo)
    cand = out.copy(); cand[S(va):S(ve)] = out[S(va):S(ve)] * (1 - w) + y * w
    after = cand[S(ve):S(ve + 0.03)]; cand[S(ve):S(ve + 0.03)] = after   # leave what follows untouched
    n0, n1 = onsets(out, va - 0.15, ve + 0.12), onsets(cand, va - 0.15, ve + 0.12)
    O_, _ = sf.read(SP + '/work/stems/vocals.wav', dtype='float64'); n_orig = onsets(O_.mean(1), va - 0.15, ve + 0.12)
    if n1 <= max(n0, n_orig): out = cand; print(f'fill {va}-{ve}: kept (onsets {n0}->{n1}, original has {n_orig})')
    else: print(f'fill {va}-{ve}: REVERTED (onsets {n0}->{n1}, original has {n_orig})')
sf.write(sys.argv[2], out.astype(np.float32), SR, subtype='FLOAT')
