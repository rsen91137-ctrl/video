"""Pre-chorus 1/2 (and, for option A, bridge 1) back to the ORIGINAL lyrics: the original lead's continuous
performance (base_dry.wav = dereverbed vocal stem on the song timeline) converted to V3 with one RVC run, aligned,
then spliced into the current dry vocal (vocal_full_svsverse1.wav) with short crossfades at quiet points.
Writes vocal_full_preorig.wav and vocal_full_preorig_bridgeA.wav. usage: pre_orig.py"""
import sys, json, numpy as np, soundfile as sf
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
V = SP + '/work/full/voice'
sys.path.insert(0, SP + '/scripts'); import rep
SR = 44100
PRE = [(26.55, 39.15), (72.65, 84.30)]
BRIDGE_A = [(58.25, 65.83)]
base, sr = sf.read(V + '/base_dry.wav', dtype='float64'); assert sr == SR
base = base.mean(1) if base.ndim > 1 else base

def gate(spans, n, fade=0.03):
    w = np.zeros(n); F = int(fade * SR)
    for a, b in spans:
        i0, i1 = int(a * SR), int(b * SR); w[i0:i1] = 1
        w[i0 - F:i0] = np.linspace(0, 1, F); w[i1:i1 + F] = np.linspace(1, 0, F)
    return w

spans = PRE + BRIDGE_A
guide = base * gate(spans, len(base))
sf.write(V + '/pre_orig_guide.wav', guide.astype(np.float32), SR, subtype='FLOAT')
inp = json.load(open(V + '/allB/input.json')); inp['input_audio'] = '@' + V + '/pre_orig_guide.wav'
import os
if os.path.exists(V + '/pre_orig/rvc_pre.wav'):
    files = [V + '/pre_orig/rvc_pre.wav']
else:
    pred, files = rep.run(None, inp, V + '/pre_orig', 'rvc_pre', version='d18e2e0a6a6d3af183cc09622cebba8555ec9a9e66983261fc64c8b1572b7dce')
    print('status', pred.get('status'), pred.get('error'))
    assert files, 'RVC failed'
    with open(SP + '/work/full/ledger.jsonl', 'a') as f:
        f.write(json.dumps({'agent': 'main', 'model': 'pseudoram/rvc-v2:d18e2e0a', 'purpose': 'RVC V3 of the original lead for pre1/pre2/bridge1 (original lyrics)', 'ok': bool(files)}) + '\n')
out_path = files[0]
y, ysr = sf.read(out_path, dtype='float64'); y = y.mean(1) if y.ndim > 1 else y
if ysr != SR:
    import librosa; y = librosa.resample(y, orig_sr=ysr, target_sr=SR)
# align by envelope cross-correlation (lag within +-80 ms)
def env(x): h = 441; n = len(x) // h; return np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1))
eg, ey = env(guide), env(y); m = min(len(eg), len(ey))
lags = range(-8, 9); c = [np.dot(eg[max(0, l):m + min(0, l)], ey[max(0, -l):m - max(0, l)]) for l in lags]
lag10 = list(lags)[int(np.argmax(c))]
# fine lag in samples around the coarse one
best, bl = -1, 0
for l in range(lag10 * 441 - 600, lag10 * 441 + 601, 20):
    a = guide[max(0, l):]; b = y[max(0, -l):]; n = min(len(a), len(b))
    v = np.dot(np.abs(a[:n:10]), np.abs(b[:n:10]))
    if v > best: best, bl = v, l
yal = np.zeros(len(base)); src = y[max(0, -bl):]; dst0 = max(0, bl)
k = min(len(src), len(yal) - dst0); yal[dst0:dst0 + k] = src[:k]
print('lag samples', bl, '(%.1f ms)' % (bl / SR * 1000))
sf.write(V + '/pre_orig/rvc_pre_al.wav', yal.astype(np.float32), SR, subtype='FLOAT')

cur, csr = sf.read(V + '/vocal_full_svsverse1.wav', dtype='float64'); cur = cur.mean(1) if cur.ndim > 1 else cur
N = len(cur); yal = np.pad(yal, (0, max(0, N - len(yal))))[:N]

def quiet_cut(sig_a, sig_b, t, win=0.06):
    """quietest 5 ms instant of (a^2+b^2) within +-win of t"""
    i0, i1 = int((t - win) * SR), int((t + win) * SR); p = sig_a[i0:i1] ** 2 + sig_b[i0:i1] ** 2
    h = 220; n = len(p) // h; e = p[:n * h].reshape(n, h).sum(1); return i0 + int(np.argmin(e)) * h + h // 2

def splice(cur, new, spans, xf=0.015):
    out = cur.copy(); X = int(xf * SR)
    for a, b in spans:
        ia, ib = quiet_cut(cur, new, a), quiet_cut(cur, new, b)
        w = np.zeros(N); w[ia:ib] = 1
        r = np.sin(np.linspace(0, np.pi / 2, X)) ** 2
        w[ia - X:ia] = r; w[ib:ib + X] = r[::-1]
        out = out * (1 - w) + new * w
        print('splice %.3f-%.3f' % (ia / SR, ib / SR))
    return out

v1 = splice(cur, yal, PRE); sf.write(V + '/vocal_full_preorig.wav', v1.astype(np.float32), SR, subtype='FLOAT')
v2 = splice(v1, yal, BRIDGE_A); sf.write(V + '/vocal_full_preorig_bridgeA.wav', v2.astype(np.float32), SR, subtype='FLOAT')
print('ok')
