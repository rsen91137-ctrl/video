"""Fallback guide for song 0-21 s (only used if the other workflow's guide_vocal.wav is not available in time).

chorus A  : clean ORIGINAL lead vocal (karaoke lead; the held final 'na' 10.95-13.6 s, which the karaoke model lost,
            from the htdemucs vocal stem), with ONLY the changed syllables patched from the cover
            ('ka mi' over 'ne ko' at 0.92/1.12 and 'ha re ru u ya' over 'ni ni nya nya nya' at 7.96-8.58).
            Patches come from the cover's chorus warped onto the original syllable timing + retuned (warp_to_orig.py).
verse 1   : the cover's verse (叮咚收到云端指令下凡蓝星观测凡人习性) warped onto the original timing (warp_to_orig.py --pitch).
usage: build_guide.py OUT.wav [--base KARAOKE.wav] [--held HTDEMUCS.wav]
"""
import argparse, json, os, subprocess, sys
import numpy as np, soundfile as sf, librosa
from scipy.signal import butter, sosfiltfilt

SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
W = SP + '/work'
T = W + '/sample/guide_build'
os.makedirs(T, exist_ok=True)
PY = SP + '/venv/bin/python'
ap = argparse.ArgumentParser()
ap.add_argument('out')
ap.add_argument('--base', default=W + '/v4/sep/karaoke_Vocals_none.wav')
ap.add_argument('--held', default=W + '/stems/vocals.wav')
ap.add_argument('--cover', default=W + '/cover/sep_v1/cover_v1_vocals.wav')
ap.add_argument('--lagA', type=float, default=0.10, help='cover time - orig time in chorus A (approx)')
ap.add_argument('--lagV', type=float, default=0.12)
ap.add_argument('--switch', type=float, default=10.95, help='orig time where the base switches to the held source')
ap.add_argument('--verse-in', type=float, default=13.60)
args = ap.parse_args()
SR = 44100
END = 21.0
N = int(END * SR)
CHORUS_NEW = ("hi to wa ka mi da da da da pi ko ba ra ba ba ba bi bo ba ra ba ba ba zet ta i ni sou "
              "ha re ru u ya bi do ba ra ba ba ba ni no na na na na na")
VERSE1_NEW = '叮咚收到云端指令下凡蓝星观测凡人习性'


def read_seg(p, a, b):
    """mono float64 segment [a, b) seconds of file p (zero-padded)."""
    info = sf.info(p)
    sr = info.samplerate
    a0 = max(0, int(round(a * sr)))
    with sf.SoundFile(p) as f:
        f.seek(a0)
        y = f.read(int(round((b - a) * sr)) - (a0 - int(round(a * sr))), dtype='float64', always_2d=True).mean(1)
    if a < 0:
        y = np.concatenate([np.zeros(int(round(-a * sr))), y])
    if sr != SR:
        y = librosa.resample(y, orig_sr=sr, target_sr=SR, res_type='soxr_vhq')
    n = int(round((b - a) * SR))
    return np.pad(y, (0, max(0, n - len(y))))[:n]


def warp(name, c0, c1, lag, sections, units):
    clip = f'{T}/cover_{name}_clip.wav'
    outw = f'{T}/cover_{name}_warped.wav'
    if not os.path.exists(outw):
        sf.write(clip, read_seg(args.cover, c0, c1).astype(np.float32), SR, subtype='FLOAT')
        cmd = [PY, '-I', SP + '/scripts/warp_to_orig.py', clip, str(round(c0 - lag, 3)), outw, sections, units, '--pitch']
        print(' '.join(cmd), flush=True)
        subprocess.run(['nice', '-n', '5'] + cmd, check=True)
    rep = json.load(open(outw.replace('.wav', '.json')))
    y, sr = sf.read(outw, dtype='float64')
    assert sr == SR
    # place on the song timeline
    s0 = int(round(rep['start_orig'] * SR))
    full = np.zeros(N)
    if s0 >= 0:
        n = min(len(y), N - s0)
        full[s0:s0 + n] = y[:n]
    else:
        n = min(len(y) + s0, N)
        full[:n] = y[-s0:-s0 + n]
    print(name, 'warped: start_orig', round(rep['start_orig'], 3), 'src', rep['src'][:6], '... scores', rep['scores'][:8], flush=True)
    return full, rep


# ---------------------------------------------------------------- sources on the song timeline
base = read_seg(args.base, 0, END)
held = read_seg(args.held, 0, END)
cA, repA = warp('chorusA', 0.10, 12.62, args.lagA, 'chorusA', CHORUS_NEW)
cV, repV = warp('verse1', 13.00, 21.60, args.lagV, 'verse1', VERSE1_NEW)


def rms(x):
    return float(np.sqrt(np.mean(x ** 2) + 1e-12))


def ramp(n, kind='lin'):
    t = np.linspace(0, 1, n)
    return t if kind == 'lin' else np.sin(t * np.pi / 2)


def xfade(dst, src, a, b, fade_in, fade_out, kind='pow'):
    """replace dst[a:b] (seconds) by src with fades of fade_in/fade_out seconds (centred on a and b)."""
    out = dst.copy()
    ia, ib = int(round(a * SR)), int(round(b * SR))
    fi, fo = int(round(fade_in * SR)), int(round(fade_out * SR))
    w = np.zeros(len(dst))
    w[ia + fi // 2:ib - fo // 2] = 1
    w[ia - fi // 2:ia + fi - fi // 2] = ramp(fi, 'lin' if kind == 'lin' else 'pow')
    w[ib - fo // 2:ib + fo - fo // 2] = ramp(fo, 'lin' if kind == 'lin' else 'pow')[::-1]
    wd = np.sqrt(np.clip(1 - w ** 2, 0, 1)) if kind == 'pow' else 1 - w
    return out * wd + src * w


# ---------------------------------------------------------------- base chorus: karaoke lead + held 'na' from htdemucs
sw = args.switch
g_h = rms(base[int((sw - 0.10) * SR):int(sw * SR)]) / max(1e-6, rms(held[int((sw - 0.10) * SR):int(sw * SR)]))
print('held-source gain to match base at the switch', round(g_h, 3))
g = base.copy()
# coherent sources (same lead) -> linear crossfade 40 ms at the switch, held source until the verse
g = xfade(g, held * g_h, sw, args.verse_in, 0.04, 0.03, kind='lin')
# ---------------------------------------------------------------- patches from the warped cover chorus
PATCHES = [(0.87, 1.44, 'ka mi'), (7.90, 8.90, 'ha re ru u ya')]
for a, b, what in PATCHES:
    seg_o = g[int(a * SR):int(b * SR)]
    seg_c = cA[int(a * SR):int(b * SR)]
    gg = rms(seg_o) / max(1e-6, rms(seg_c))
    print(f'patch {what}: {a}-{b} s, cover gain {gg:.3f}')
    g = xfade(g, cA * gg, a, b, 0.03, 0.04, kind='pow')
# ---------------------------------------------------------------- verse from the warped cover
gv = rms(base[int(0.3 * SR):int(10.5 * SR)]) / max(1e-6, rms(cV[int(13.6 * SR):int(19.9 * SR)]))
print('verse gain', round(gv, 3))
g = xfade(g, cV * gv, args.verse_in, END - 0.06, 0.03, 0.10, kind='pow')
# ---------------------------------------------------------------- clean-up: high-pass 70 Hz, normalise
g = sosfiltfilt(butter(4, 70, 'hp', fs=SR, output='sos'), g)
g[:int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))
g[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))
g *= 0.5 / np.max(np.abs(g))
sf.write(args.out, g.astype(np.float32), SR, subtype='FLOAT')
json.dump({'patches': PATCHES, 'switch': sw, 'verse_in': args.verse_in, 'held_gain': g_h, 'verse_gain': gv,
           'warpA': repA, 'warpV': repV}, open(args.out.replace('.wav', '_build.json'), 'w'), ensure_ascii=False, indent=1)
print('wrote', args.out, len(g) / SR, 's')
