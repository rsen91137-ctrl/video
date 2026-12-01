"""v10 dry vocal = the v7 vocal (vocal_full_v8b.wav) with
 (1) the five 神 phrases from the blended versions (k7 for A/B/C/D, kfix2 for the post);
 (2) the outro rebuilt from our own (improved) chorus-D vocal shifted +12.98 s, 109.25-122.23 s, with the original's outro EQ;
     the original's held 'a~' at 115.55-116.78 s (where chorus D rests) made from our chorus-D final held 'na' vowel,
     PSOLA-lengthened and re-pitched to the original outro F0 contour;
 (3) a natural fade 122.08-122.33 s and digital silence after 122.35 s (no soft singing after 2:02).
usage: build_v10.py OUT.wav"""
import sys, json, numpy as np, soundfile as sf, librosa, parselmouth
from parselmouth.praat import call
from scipy.signal import sosfilt
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'; V = SP + '/work/full/voice'; X10 = SP + '/work/full/v10'
SR = 44100; S = lambda t: int(round(t * SR))
rd = lambda p: sf.read(p, dtype='float64')[0]
base = rd(V + '/vocal_full_v8b.wav'); k7 = rd(X10 + '/fix/vocal_k7.wav'); k2 = rd(X10 + '/fix/vocal_kfix2.wav'); v8 = rd(V + '/vocal_full_v8.wav')
N = len(base); out = base.copy()
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
def xfade_in(dst, src, t0, t1, xf=0.015):
    i0, i1, X = S(t0), S(t1), S(xf); w = np.zeros(len(dst)); w[i0:i1] = 1; r = np.sin(np.linspace(0, np.pi / 2, X)) ** 2
    w[i0 - X:i0] = r; w[i1:i1 + X] = r[::-1]; return dst * (1 - w) + src * w
# (1) 神 phrases
spans = []
for sec in L['sections']:
    y = sec['syllables']
    for i in range(len(y) - 4):
        if [z['text'] for z in y[i:i + 5]] != ['hi', 'to', 'wa', 'ka', 'mi']: continue
        if sec['sec'] not in ('chorusA', 'chorusB', 'post', 'chorusC', 'chorusD'): continue
        a = y[i]['start'] - 0.08; b = (y[i + 5]['start'] - 0.03) if i + 5 < len(y) else y[i + 4]['end'] + 0.9
        src = k2 if sec['sec'] == 'post' else k7
        d = np.abs(src - v8); nz = np.where(d > 1e-7)[0] / SR
        inside = nz[(nz >= a - 1.0) & (nz <= b + 1.0)]
        rng = (round(float(inside.min()), 3), round(float(inside.max()), 3)) if inside.size else None
        a2, b2 = (min(a, rng[0] - 0.02), max(b, rng[1] + 0.02)) if rng else (a, b)
        out = xfade_in(out, src, a2, b2, 0.01); spans.append((sec['sec'], round(a2, 3), round(b2, 3), rng))
# guard: the candidates differ from v8 only inside those spans
for nm, src in (('k7', k7), ('kfix2', k2)):
    nz = np.where(np.abs(src - v8) > 1e-7)[0] / SR
    outside = [t for t in nz if not any(a - 0.001 <= t <= b + 0.001 for _, a, b, _ in spans)]
    print(nm, 'changed samples outside the phrase spans:', len(outside))
# (2) outro
LAG = 12.98; A0, A1 = 109.25, 122.23
src = out[S(A0 - LAG):S(A1 - LAG)].copy()
new = np.zeros(N); new[S(A0):S(A0) + len(src)] = src
# held 'a~' insert 115.55-116.78 from the chorus-D final held 'na' (our vocal), re-pitched to the original outro contour
t_f, f_f = np.load(SP + '/work/orig_f0.npy'); dt = t_f[1] - t_f[0]
I0, I1 = 115.55, 116.78
na_a, na_b = 108.62, 109.15   # our chorus-D final 'na' vowel (sustained part)
snd = parselmouth.Sound(out[S(na_a):S(na_b)], SR); man = call(snd, 'To Manipulation', 0.01, 150, 1100)
dtier = call(man, 'Extract duration tier'); call(dtier, 'Add point', 0.0, (I1 - I0 + 0.06) / (na_b - na_a)); call([man, dtier], 'Replace duration tier')
seg_f = f_f[int(I0 / dt):int((I1 + 0.06) / dt)]; st = np.where(seg_f > 0, 12 * np.log2(np.maximum(seg_f, 1) / 440) + 69, np.nan)
st = np.where(np.abs(st - 68) > 9, st - 12 * np.round((st - 68) / 12), st)   # fold only real octave errors (the glide 63->70 is kept)
ok = ~np.isnan(st); st = np.interp(np.arange(len(st)), np.where(ok)[0], st[ok]); st = np.convolve(st, np.ones(9) / 9, mode='same')
pt = call(man, 'Extract pitch tier'); call(pt, 'Remove points between', 0, 99)
scale = (na_b - na_a) / (I1 - I0 + 0.06)
for k_, s_ in enumerate(st):
    call(pt, 'Add point', k_ * dt * scale, 440 * 2 ** ((s_ - 69) / 12))   # pitch points live on the ORIGINAL time axis
call([man, pt], 'Replace pitch tier'); held = call(man, 'Get resynthesis (overlap-add)').values[0]
L_ = S(I1 + 0.06) - S(I0); held = np.pad(held, (0, max(0, L_ - len(held))))[:L_]
ref = np.sqrt((new[S(I0 - 0.25):S(I0 - 0.05)] ** 2).mean()); held *= (ref + 1e-9) / (np.sqrt((held[:S(0.2)] ** 2).mean()) + 1e-9)
env = np.ones(L_); Fi, Fo = S(0.03), S(0.06); env[:Fi] = np.linspace(0, 1, Fi); env[-Fo:] = np.linspace(1, 0, Fo)
ins = np.zeros(N); ins[S(I0):S(I0) + L_] = held * env * 10 ** (5 / 20)   # +5 dB: the original holds this note loudly
w = np.zeros(N); w[S(I0):S(I1 + 0.06)] = 1; new = new * (1 - w * (np.abs(new) < 1e-6)) + ins   # the copy is (near) silent there
def shelf(x, f0, g, kind):
    A = 10 ** (g / 40); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / 2 * np.sqrt(2); c = np.cos(w0); r = 2 * np.sqrt(A) * al
    if kind == 'low': b = [A*((A+1)-(A-1)*c+r), 2*A*((A-1)-(A+1)*c), A*((A+1)-(A-1)*c-r)]; a = [(A+1)+(A-1)*c+r, -2*((A-1)+(A+1)*c), (A+1)+(A-1)*c-r]
    else: b = [A*((A+1)+(A-1)*c+r), -2*A*((A-1)+(A+1)*c), A*((A+1)+(A-1)*c-r)]; a = [(A+1)-(A-1)*c+r, 2*((A-1)-(A+1)*c), (A+1)-(A-1)*c-r]
    s = np.array([b + a]) / a[0]; s[0, 3] = 1.0; return sosfilt(s, x)
new = shelf(shelf(new, 350, -6, 'low'), 7000, -4, 'high')
fo = np.ones(N); fo[S(122.08):S(122.33)] = np.cos(np.linspace(0, np.pi / 2, S(122.33) - S(122.08))) ** 2; fo[S(122.33):] = 0; new *= fo
wq = np.zeros(N); wq[S(A0):] = 1; X = S(0.015); wq[S(A0) - X:S(A0)] = np.sin(np.linspace(0, np.pi / 2, X)) ** 2
out = out * (1 - wq) + new * wq; out[S(122.35):] = 0.0
sf.write(sys.argv[1], out.astype(np.float32), SR, subtype='FLOAT')
print('神 spans:', spans)
print('max |vocal| after 122.35 s:', float(np.abs(out[S(122.35):]).max()))
