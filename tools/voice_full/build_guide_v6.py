"""Guide v6: guide v5's song part with ALL Chinese lines replaced by the aligned music-cover lines (lines.wav), plus the
outro voice that the karaoke split had called 'pad' (109.40-115.35, 117.95-120.95, from the vocal stem) so it is
converted to V3 instead of being restored as the original voice.
usage: build_guide_v6.py LINES.wav OUT.wav"""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
V = SP + '/work/full/voice'
SR = 44100; END = 131.0; N = int(END * SR)
S = lambda t: int(round(t * SR))
def rd(p, n=N):
    y, sr = sf.read(p, dtype='float64', always_2d=True); assert sr == SR, p; y = y.mean(1)
    return np.pad(y, (0, max(0, n - len(y))))[:n]
g5 = rd(V + '/guide_full_v5.wav'); lines = rd(sys.argv[1]); stem = rd(SP + '/work/stems/vocals.wav')
k_orig = json.load(open(V + '/alt_map_v5.json'))['k_orig']
def win(a, b, fa, fb):
    w = np.zeros(N); ia, ib = S(a), S(b); Fa, Fb = max(1, S(fa)), max(1, S(fb))
    w[ia - Fa // 2:ia - Fa // 2 + Fa] = np.sin(np.linspace(0, np.pi / 2, Fa)) ** 2
    w[ia - Fa // 2 + Fa:ib - Fb // 2] = 1
    w[ib - Fb // 2:ib - Fb // 2 + Fb] = np.cos(np.linspace(0, np.pi / 2, Fb)) ** 2
    return w
hp = butter(4, 70, 'hp', fs=SR, output='sos')
new = sosfiltfilt(hp, lines * k_orig)
SPANS = [(13.635, 14.40), (14.85, 19.97), (19.97, 35.95), (35.95, 38.40), (58.40, 84.0)]
out = g5.copy()
for a, b in SPANS:
    w = win(a, b, 0.02, 0.02); out = out * (1 - w) + new * w
pad = sosfiltfilt(hp, stem * k_orig)
for a, b in [(109.40, 115.35), (117.95, 120.95)]:
    w = win(a, b, 0.08, 0.08); out = out * (1 - w) + pad * w
pk = float(np.abs(out).max()); assert pk < 0.99, pk
sf.write(sys.argv[2], out.astype(np.float32), SR, subtype='PCM_16')
print(json.dumps({'peak': round(pk, 3), 'k_orig_db': round(20 * np.log10(k_orig), 2), 'dur': END}))
