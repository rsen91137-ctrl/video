"""v4: + per-section vocal level match (--sections) and restore of non-vocal stem elements (--restore A-B,...).
Mix the converted V3 vocal with the original instrumental for the 0-19.9 s sample.

usage: mix_sample.py VOCAL.wav OUT.wav [--vocal-db 0] [--wet 0.12] [--shift-ms 0] [--mp3 OUT.mp3]
  VOCAL.wav : dry converted vocal on the song timeline (sample 0 == song 0.0 s), any sample rate, mono/stereo
Pattern of pipeline/mix.py: high-pass 90 Hz, level-match (active RMS) to the original vocal stem, light stereo
reverb, sum with the instrumental, no clipping. Output: 44.1 kHz stereo PCM16, exactly 19.9 s.
"""
import argparse, json, subprocess
import numpy as np, soundfile as sf, librosa
from scipy.signal import butter, sosfilt, fftconvolve

SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
ap = argparse.ArgumentParser()
ap.add_argument('vocal')
ap.add_argument('out')
ap.add_argument('--vocal-db', type=float, default=0.0, help='extra vocal gain over the level-matched value')
ap.add_argument('--wet', type=float, default=0.12)
ap.add_argument('--decay', type=float, default=0.30)
ap.add_argument('--shift-ms', type=float, default=0.0, help='negative = vocal earlier')
ap.add_argument('--dur', type=float, default=19.9)
ap.add_argument('--mp3', default='')
ap.add_argument('--sections', action='store_true')
ap.add_argument('--restore', default='', help='song spans of the vocal stem that are instrumental (added back to the bed)')
args = ap.parse_args()

SR = 44100
N = int(round(args.dur * SR))  # 877590 samples
inst, sr = sf.read(SP + '/work/stems/instrumental.wav', dtype='float64', frames=N + SR)
assert sr == SR
ov, _ = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', frames=N)
ov = ov.mean(1)
v, vsr = sf.read(args.vocal, dtype='float64', always_2d=True)
v = v.mean(1)
if vsr != SR:
    v = librosa.resample(v, orig_sr=vsr, target_sr=SR, res_type='soxr_vhq')
k = int(round(abs(args.shift_ms) / 1000 * SR))
if k:
    v = np.concatenate([v[k:], np.zeros(k)]) if args.shift_ms < 0 else np.concatenate([np.zeros(k), v])
pad = N + SR
v = np.pad(v, (0, max(0, pad - len(v))))[:pad]
inst = inst[:pad]
# high-pass 90 Hz (as in mix.py)
v = sosfilt(butter(2, 90, 'hp', fs=SR, output='sos'), v)


def act_rms(x):
    f = x[:len(x) // 1024 * 1024].reshape(-1, 1024)
    r = np.sqrt((f ** 2).mean(1))
    thr = np.percentile(r, 90) * 0.25
    return np.sqrt(np.mean(r[r > thr] ** 2))


g = act_rms(ov[:N]) / act_rms(v[:N]) * 10 ** (args.vocal_db / 20)
v = v * g
# (apply_a, apply_b, measure_a, measure_b): lyric phrases; 16.45-17.1 holds an instrumental tone in the stem
SEC = [(0.0, 2.45, 0.2, 2.45), (2.45, 6.5, 2.45, 6.3), (6.5, 9.0, 6.7, 9.0), (9.0, 10.5, 9.0, 10.5), (10.5, 13.4, 10.5, 13.3),
       (13.4, 14.5, 13.5, 14.3), (14.5, 16.45, 14.85, 16.4), (16.45, 18.27, 17.15, 18.27), (18.27, 19.9, 18.27, 19.9)]
sec_db = []
if args.sections:
    curve = np.ones(len(v))
    for a, b, ma, mb in SEC:
        ia, ib, ja, jb = int(a * SR), int(b * SR), int(ma * SR), int(mb * SR)
        gdb = float(np.clip(20 * np.log10(act_rms(ov[ja:jb]) / max(1e-9, act_rms(v[ja:jb]))), -6, 6))
        sec_db.append(round(gdb, 1)); curve[ia:ib] = 10 ** (gdb / 20)
    curve[int(19.9 * SR):] = curve[int(19.9 * SR) - 1]
    k = int(0.06 * SR)
    curve = np.convolve(np.pad(curve, (k, k), mode='edge'), np.ones(k) / k, mode='same')[k:-k]
    v = v * curve
if args.restore:
    for seg in args.restore.split(','):
        a, b = map(float, seg.split('-'))
        ia, ib = int(a * SR), int(b * SR); F = int(0.02 * SR)
        sv = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', start=ia, stop=ib)[0]
        w = np.ones(ib - ia); w[:F] = np.linspace(0, 1, F); w[-F:] = np.linspace(1, 0, F)
        inst[ia:ib] += sv * w[:, None]
# light stereo reverb: exponentially decaying noise IRs (as in mix.py, slightly shorter decay)
rng = np.random.default_rng(0)
L = int(1.2 * SR)
t = np.arange(L) / SR
irL = rng.standard_normal(L) * np.exp(-t / args.decay)
irR = rng.standard_normal(L) * np.exp(-t / args.decay)
pre = int(0.02 * SR)
irL[:pre] = 0
irR[:pre] = 0
# darken the reverb a little (one-pole low-pass ~6 kHz) so it does not add hiss
lp = butter(1, 6000, 'lp', fs=SR, output='sos')
irL = sosfilt(lp, irL)
irR = sosfilt(lp, irR)
irL /= np.sqrt((irL ** 2).sum())
irR /= np.sqrt((irR ** 2).sum())
vl = v + args.wet * fftconvolve(v, irL)[:len(v)]
vr = v + args.wet * fftconvolve(v, irR)[:len(v)]
mix = inst + np.stack([vl, vr], 1)
mix = mix[:N]
peak = float(np.max(np.abs(mix)))
scale = 1.0
if peak > 0.98:
    scale = 0.98 / peak
    mix *= scale
# 15 ms fade-out at the very end (the sample is cut at 19.9 s mid-music; avoids an end click)
fo = int(0.015 * SR)
mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
sf.write(args.out, mix.astype(np.float32), SR, subtype='PCM_16')


def lufs(x):
    import pyloudnorm as pyln
    return float(pyln.Meter(SR).integrated_loudness(x))


vd = np.stack([vl, vr], 1)[:N] * scale
rep = {'section_gain_db': sec_db, 'out': args.out, 'samples': int(len(mix)), 'sec': len(mix) / SR, 'vocal_gain_db': round(20 * np.log10(g), 2),
       'peak_before': round(peak, 4), 'scale': round(scale, 4), 'peak_after': round(float(np.max(np.abs(mix))), 4),
       'lufs_mix': round(lufs(mix), 2), 'lufs_vocal': round(lufs(vd), 2), 'lufs_inst': round(lufs(inst[:N] * scale), 2),
       'lufs_orig_full_mix_0_19.9': round(lufs(sf.read(SP + '/work/audio/orig.wav', dtype='float64', frames=N)[0]), 2)}
rep['vocal_minus_inst_lu'] = round(rep['lufs_vocal'] - rep['lufs_inst'], 2)
ovs = ov[:N]
rep['orig_vocal_minus_inst_lu'] = round(lufs(np.stack([ovs, ovs], 1)) - lufs(inst[:N]), 2)
if args.mp3:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', args.out, '-codec:a', 'libmp3lame', '-b:a', '256k', args.mp3],
                   check=True)
    rep['mp3'] = args.mp3
print(json.dumps(rep, indent=1))
