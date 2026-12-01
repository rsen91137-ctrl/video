"""Outro scat (song 108.9-121.5 s) re-conversion: the original outro voice is quiet and filtered, so its RVC output was
breathy with dropouts (110.75, 115.5 s). Take the patched outro guide piece from v1bc/guide_bc.wav, level it to the
chorus-D guide level with a smooth gain envelope (+ mild presence lift), RVC to V3 once, align, and splice it into
vocal_full_v5.wav at the outro scat spans. Writes vocal_full_v6.wav. usage: outro_fix.py"""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
from scipy.ndimage import uniform_filter1d
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
V = SP + '/work/full/voice'
sys.path.insert(0, SP + '/scripts'); import rep
SR = 44100; S = lambda t: int(round(t * SR))
g, sr = sf.read(V + '/v1bc/guide_bc.wav', dtype='float64'); g = g.mean(1) if g.ndim > 1 else g; assert sr == SR
SONG_A, FILE_A, LEN = 108.9, 18.2, 12.6
o = g[S(FILE_A):S(FILE_A + LEN)].copy()
ref, _ = sf.read(V + '/base_dry.wav', dtype='float64'); ref = ref.mean(1) if ref.ndim > 1 else ref
def act_rms(x, h=2205):
    n = len(x) // h; r = np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1)); r = r[r > r.max() * 0.1]; return float(np.sqrt((r ** 2).mean()))
target = act_rms(ref[S(97.4):S(109.0)])
# smooth gain envelope from 50 ms frame RMS, gated to voiced frames, limited to +18 dB
h = 2205; n = len(o) // h; fr = np.sqrt((o[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-9
gate = fr > fr.max() * 0.03
gdb = np.where(gate, np.clip(20 * np.log10(target / fr), -6, 18), np.nan)
idx = np.arange(n); good = ~np.isnan(gdb)
gdb = np.interp(idx, idx[good], gdb[good]); gdb = uniform_filter1d(gdb, 7)  # ~350 ms smoothing
gain = np.interp(np.arange(len(o)), idx * h + h / 2, 10 ** (gdb / 20))
o = o * gain
sos = butter(2, [2000, 5000], 'bandpass', fs=SR, output='sos'); o = o + 0.4 * sosfiltfilt(sos, o)  # ~+3 dB presence
o *= 0.95 / max(0.95, np.abs(o).max())
os.makedirs(V + '/outro_fix', exist_ok=True)
sf.write(V + '/outro_fix/guide_outro.wav', o.astype(np.float32), SR, subtype='FLOAT')
print('target dBFS %.1f, gain range %.1f..%.1f dB' % (20 * np.log10(target), gdb.min(), gdb.max()))
if not os.path.exists(V + '/outro_fix/rvc_outro.wav'):
    inp = json.load(open(V + '/allB/input.json')); inp['input_audio'] = '@' + V + '/outro_fix/guide_outro.wav'
    pred, files = rep.run(None, inp, V + '/outro_fix', 'rvc_outro', version='d18e2e0a6a6d3af183cc09622cebba8555ec9a9e66983261fc64c8b1572b7dce')
    with open(SP + '/work/full/ledger.jsonl', 'a') as f:
        f.write(json.dumps({'agent': 'main', 'model': 'pseudoram/rvc-v2:d18e2e0a', 'purpose': 'RVC V3 of the levelled outro scat guide', 'ok': bool(files)}) + '\n')
    assert files, pred.get('error')
y, ysr = sf.read(V + '/outro_fix/rvc_outro.wav', dtype='float64'); y = y.mean(1) if y.ndim > 1 else y
if ysr != SR:
    import librosa; y = librosa.resample(y, orig_sr=ysr, target_sr=SR)
best, bl = -1, 0
for l in range(-4000, 4001, 20):
    a = o[max(0, l):]; b = y[max(0, -l):]; m = min(len(a), len(b))
    v = np.dot(np.abs(a[:m:10]), np.abs(b[:m:10]))
    if v > best: best, bl = v, l
print('lag ms %.1f' % (bl / SR * 1000))
yal = np.zeros(len(o)); src = y[max(0, -bl):]; d0 = max(0, bl); k = min(len(src), len(o) - d0); yal[d0:d0 + k] = src[:k]
cur, _ = sf.read(V + '/vocal_full_v5.wav', dtype='float64'); cur = cur.mean(1) if cur.ndim > 1 else cur
N = len(cur); new = np.zeros(N); new[S(SONG_A):S(SONG_A) + len(yal)] = yal[:N - S(SONG_A)]
# match level of the new outro to the old one per span (the mix re-matches to the stem anyway)
def quiet_cut(a_, b_, t, win=0.06):
    i0, i1 = S(t - win), S(t + win); p = a_[i0:i1] ** 2 + b_[i0:i1] ** 2; hh = 220; nn = len(p) // hh
    return i0 + int(np.argmin(p[:nn * hh].reshape(nn, hh).sum(1))) * hh + hh // 2
out = cur.copy(); X = S(0.015)
for a, b in [(109.35, 115.35), (117.95, 121.0)]:
    k_ = act_rms(cur[S(a):S(b)]) / max(act_rms(new[S(a):S(b)]), 1e-9); seg = new * k_
    ia, ib = quiet_cut(cur, seg, a), quiet_cut(cur, seg, b)
    w = np.zeros(N); w[ia:ib] = 1; r = np.sin(np.linspace(0, np.pi / 2, X)) ** 2; w[ia - X:ia] = r; w[ib:ib + X] = r[::-1]
    out = out * (1 - w) + seg * w; print('splice %.3f-%.3f gain %.1f dB' % (ia / SR, ib / SR, 20 * np.log10(k_)))
sf.write(V + '/vocal_full_v6.wav', out.astype(np.float32), SR, subtype='FLOAT')
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)
print('per 0.5 s (old -> new):', ' '.join(f'{t:.1f}:{db(cur[S(t):S(t+.5)]):.0f}>{db(out[S(t):S(t+.5)]):.0f}' for t in np.arange(109.5, 121.0, 0.5)))
