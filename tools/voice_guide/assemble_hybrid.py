"""Guide v2: chorus = patched dry original lead; verse = ORIGINAL singer (dry stem) for the syllables our lyrics share
with the original (叮咚 收到 . . . . 令? no; 星, 习性) + the warped/retuned cover for the changed words, spliced only at
natural breaks / unvoiced fricative onsets. Per-segment level match against the original on the same time span.
usage: assemble_hybrid.py CHORUS.wav COVER_VERSE.wav STEMVERSE_DRY(12-21s).wav OUT.wav"""
import sys, json
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
SR = 44100; N = int(21.0 * SR)
ch_p, cv_p, sv_p, out_p = sys.argv[1:5]
def mono(p, off=0.0):
    y, sr = sf.read(p, dtype='float64', always_2d=True); assert sr == SR; y = y.mean(1)
    y = np.concatenate([np.zeros(int(round(off * SR))), y]); return np.pad(y, (0, max(0, N - len(y))))[:N]
ch, cv, ov = mono(ch_p), mono(cv_p), mono(sv_p, 12.0)
def arms(y, a, b):
    s = y[int(a * SR):int(b * SR)]; f = int(0.02 * SR); n = len(s) // f
    r = np.sqrt((s[:n * f].reshape(n, f) ** 2).mean(1)); r = r[r > r.max() * 0.03]; return float(np.sqrt(np.mean(r ** 2)))
# level of the dry stem relative to the chorus base where they are the same signal (12.8-13.3 s, held 'na')
g_ov = arms(ch, 12.8, 13.3) / arms(ov, 12.8, 13.3)
ov *= g_ov
def hband_db(y, a, b, w=0.005):
    """per 5 ms: voiced-band (100-1000 Hz) energy, used to find unvoiced splice points"""
    from scipy.signal import sosfilt
    s = sosfilt(butter(4, [100, 1000], 'bp', fs=SR, output='sos'), y[int((a - 0.05) * SR):int(b * SR)])[int(0.05 * SR):]
    f = int(w * SR); n = len(s) // f
    return 10 * np.log10((s[:n * f].reshape(n, f) ** 2).mean(1) + 1e-12)
def splice_point(a, b):
    e = 10 ** (hband_db(ov, a, b) / 10) + 10 ** (hband_db(cv * 0.5, a, b) / 10)
    e = np.convolve(e, np.ones(3) / 3, 'same'); return a + (int(np.argmin(e)) + 0.5) * 0.005
# segments: (source, start, end); boundaries searched in windows
P = {}
P['ch_end'] = 13.30
P['dong_end'] = 14.14
P['shou_start'] = 14.90
P['dao_yun'] = splice_point(15.36, 15.455)
P['ling_end'] = 16.42
P['xia_start'] = 17.10
P['lan_xing'] = splice_point(17.78, 17.92)
P['xing_guan'] = splice_point(18.24, 18.305)
P['ren_xi'] = splice_point(19.00, 19.12)
P['xing_end'] = 19.97
SEG = [('O', P['ch_end'], P['dong_end']), ('O', P['shou_start'], P['dao_yun']), ('C', P['dao_yun'], P['ling_end']),
       ('C', P['xia_start'], P['lan_xing']), ('O', P['lan_xing'], P['xing_guan']), ('C', P['xing_guan'], P['ren_xi']),
       ('O', P['ren_xi'], P['xing_end'])]
out = np.zeros(N)
F = int(0.025 * SR)
ramp = np.sin(np.linspace(0, np.pi / 2, F)) ** 2
rep = {'g_ov': round(g_ov, 3), 'points': {k: round(v, 3) for k, v in P.items()}, 'segments': []}
# chorus part with a 40 ms linear crossfade into the dry stem at 13.30 (same singer, same note)
w = np.zeros(N); i0 = int(P['ch_end'] * SR); Fl = int(0.04 * SR)
w[:i0 - Fl // 2] = 1; w[i0 - Fl // 2:i0 - Fl // 2 + Fl] = np.linspace(1, 0, Fl)
out += ch * w
for k, (src, a, b) in enumerate(SEG):
    sig = ov if src == 'O' else cv
    g = 1.0
    if src == 'C':
        g = arms(ov, a, b) / max(1e-9, arms(cv, a, b))
    m = np.zeros(N); ia, ib = int(a * SR), int(b * SR)
    if k == 0:
        m[ia - Fl // 2:ia - Fl // 2 + Fl] = np.linspace(0, 1, Fl); m[ia - Fl // 2 + Fl:ib - F // 2] = 1
    else:
        m[ia - F // 2:ia - F // 2 + F] = ramp; m[ia - F // 2 + F:ib - F // 2] = 1
    m[ib - F // 2:ib - F // 2 + F] = ramp[::-1]
    # equal-power at internal splices (two different signals), linear at the very first (same signal)
    out += sig * g * (np.sqrt(m) if k > 0 else m)
    rep['segments'].append([src, round(a, 3), round(b, 3), round(g, 3)])
out = sosfiltfilt(butter(4, 70, 'hp', fs=SR, output='sos'), out)
fi = int(0.01 * SR); out[:fi] *= np.linspace(0, 1, fi); out[int(20.3 * SR):] = 0
out *= 0.5 / np.max(np.abs(out))
sf.write(out_p, out.astype(np.float32), SR, subtype='PCM_16')
json.dump(rep, open(out_p.replace('.wav', '.json'), 'w'), indent=1)
print(json.dumps(rep))
