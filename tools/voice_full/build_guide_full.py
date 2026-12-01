"""Full-song RVC guide (song timeline 0..END) + alternates appended after the song.
  0-13.63 s   : the approved sample's guide (work/sample/fix/guide_v4.wav) unchanged (chorus A)
  13.63-14.40 : NEW TTS-sung 叮咚 (sing_full 'ding') - the sample used the original singer here, then pasted an un-converted
                TTS 叮咚 over the RVC output (the choppy spot)
  14.40-19.98 : guide_v4 unchanged (TTS-sung verse 1)
  19.98-35.95 : TTS-sung verse2/verse3/pre1 (sung_main)
  35.95-59.245: dereverbed original vocal with patched chorus syllables (pre1b 似曾相识难道说 + 哦, chorus B, post, 说白了)
  59.245-84.0 : TTS-sung bridge1/bridge2/pre2
  84.0-109.7  : dereverbed original + patches (chorus C, chorus D)
Alternates (alt_map.json): TTS pre1b, TTS 说白了, old-take 叮咚, bridge2 hybrid (original singer + TTS for changed words).
usage: build_guide_full.py OUT.wav"""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
V = SP + '/work/full/voice'
SR = 44100; END = 131.0; N = int(END * SR)
S = lambda t: int(round(t * SR))
def rd(p, n=None):
    y, sr = sf.read(p, dtype='float64', always_2d=True); assert sr == SR, p; y = y.mean(1)
    if n: y = np.pad(y, (0, max(0, n - len(y))))[:n]
    return y
g4 = rd(SP + '/work/sample/fix/guide_v4.wav', N)
bbb = rd(SP + '/work/sample/fix/sung_BBB.wav', N)
sung = rd(V + '/sung_main.wav', N)
alt = rd(V + '/sung_alt.wav', N)
orig = rd(V + '/patched.wav', N)
rms = lambda y: float(np.sqrt(np.mean(y ** 2)))
def arms(y, a, b):
    s = y[S(a):S(b)]; f = 882; n = len(s) // f
    r = np.sqrt((s[:n * f].reshape(n, f) ** 2).mean(1)); r = r[r > r.max() * 0.03]; return float(np.sqrt(np.mean(r ** 2)))
# level conventions of guide_v4: its verse = sung_BBB * k_tts ; its chorus active RMS = ref_ch
k_tts = rms(g4[S(15.0):S(19.9)]) / rms(bbb[S(15.0):S(19.9)])
ref_ch = arms(g4, 0.2, 12.6)
k_orig = ref_ch / arms(orig, 39.2, 51.7)
def win(a, b, fa, fb, n=N):
    """0..1 window: rises over [a-fa/2, a+fa/2], falls over [b-fb/2, b+fb/2] (equal-power sin^2 ramps)"""
    w = np.zeros(n); ia, ib = S(a), S(b); Fa, Fb = max(1, S(fa)), max(1, S(fb))
    w[ia - Fa // 2:ia - Fa // 2 + Fa] = np.sin(np.linspace(0, np.pi / 2, Fa)) ** 2
    w[ia - Fa // 2 + Fa:ib - Fb // 2] = 1
    w[ib - Fb // 2:ib - Fb // 2 + Fb] = np.cos(np.linspace(0, np.pi / 2, Fb)) ** 2
    return w
old_part = g4 * win(0.0, 13.635, 0.0, 0.02) + g4 * win(14.40, 19.98, 0.02, 0.04)   # approved guide (already high-passed)
out = np.zeros(N)
out += sung * k_tts * win(13.635, 14.40, 0.02, 0.02)  # new 叮咚
out += sung * k_tts * win(19.98, 35.95, 0.04, 0.03)
out += orig * k_orig * win(35.95, 59.245, 0.03, 0.012)
out += sung * k_tts * win(59.245, 84.0, 0.012, 0.04)
out += orig * k_orig * win(84.0, 109.7, 0.04, 0.10)
# chorus D 'pi' (99.56): RVC renders it ~10 dB weak (like the sample's 'bi'/'hi') -> +6 dB in the guide
_e = np.ones(N); _a, _b, _F = S(99.54), S(99.67), S(0.012); _g = 10 ** (6 / 20)
_e[_a:_b] = _g; _e[_a - _F:_a] = np.linspace(1, _g, _F); _e[_b:_b + _F] = np.linspace(_g, 1, _F)
out *= _e
# bridge 2: the two rap lines whose lyrics are IDENTICAL to the original ('大模大样装得像模像样', '到头来还不是一模一样')
# come from the original singer (natural rap flow, fewer holes, better ASR); spliced at the 'd' closures of 大/到 and
# the 'j' closure of 觉; 样 is held into pre2 as in the original (to 72.78)
for a, b in [(67.125, 68.725), (70.325, 72.785)]:
    w = win(a, b, 0.012, 0.012)
    out = out * (1 - w) + orig * k_orig * w
# outro tags (karaoke-lead based, quiet in the original): each normalised to the chorus guide level
OUTRO = [(115.40, 117.95), (120.95, 122.85), (124.55, 126.40), (127.65, 129.45)]
for a, b in OUTRO:
    g_ = min(10.0, ref_ch / max(1e-9, arms(orig, a, b)))
    out += orig * g_ * win(a, b, 0.06, 0.08)
# ---------------------------------------------------------------- alternates after the song
amap = {}
ALT = [('p1b_tts', alt * k_tts, 35.85, 39.20), ('shuobaile_tts', alt * k_tts, 58.30, 59.40), ('ding_old', alt * k_tts, 13.45, 14.30)]
# bridge2 hybrid: original singer, changed words (人类 神明 自己 平常) from the TTS-sung bridge2
hyb = orig * k_orig
for a, b in [(65.885, 66.05), (68.915, 69.125), (69.775, 69.965), (70.03, 70.325)]:
    w = win(a, b, 0.012, 0.012)
    loc = arms(orig * k_orig, a - 0.3, b + 0.3) / max(1e-9, arms(sung * k_tts, a, b))
    hyb = hyb * (1 - w) + sung * k_tts * min(2.0, max(0.5, loc)) * w
ALT.append(('bridge2_hybrid', hyb, 65.80, 72.30))
ALT.append(('bridge2_tts', sung * k_tts, 65.80, 72.80))
t = END + 1.0
segs = []
for name, sig, a, b in ALT:
    seg = sig[S(a):S(b)].copy(); F = S(0.02); seg[:F] *= np.linspace(0, 1, F); seg[-F:] *= np.linspace(1, 0, F)
    amap[name] = {'song_a': a, 'song_b': b, 'file_a': round(t, 4)}
    segs.append((S(t), seg)); t += (b - a) + 1.0
tot = S(t)
full = np.zeros(tot); full[:N] = out
for k, seg in segs: full[k:k + len(seg)] += seg
full = sosfiltfilt(butter(4, 70, 'hp', fs=SR, output='sos'), full)
full[:N] += old_part
pk = float(np.max(np.abs(full)))
assert pk < 0.99, pk
sf.write(sys.argv[1], full.astype(np.float32), SR, subtype='PCM_16')
json.dump({'end': END, 'alts': amap, 'k_tts': k_tts, 'k_orig': k_orig, 'peak_before': pk}, open(V + '/alt_map.json', 'w'), indent=1)
print(json.dumps({'k_tts_db': round(20 * np.log10(k_tts), 2), 'k_orig_db': round(20 * np.log10(k_orig), 2), 'peak': round(pk, 3),
                  'dur': round(tot / SR, 2), 'alts': amap}))
