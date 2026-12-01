"""DTW (pitch + voicing + energy, 10 ms) of the cover verse vs the original vocal stem -> cover time for each table onset."""
import sys, json
import numpy as np, soundfile as sf, parselmouth, librosa
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
orig_p, cov_p = SP + '/work/stems/vocals.wav', sys.argv[1]
T0, T1 = 13.4, 20.3
def feats(p, a, b):
    sr = sf.info(p).samplerate
    with sf.SoundFile(p) as f:
        f.seek(int(a * sr)); y = f.read(int((b - a) * sr), dtype='float64', always_2d=True).mean(1)
    pt = parselmouth.Sound(y, sr).to_pitch_ac(0.01, 120, 1100)
    f0 = pt.selected_array['frequency']; t = pt.xs() + a
    st = np.where(f0 > 0, 12 * np.log2(np.maximum(f0, 1) / 440) + 69, np.nan)
    e = librosa.feature.rms(y=y, frame_length=int(0.03 * sr), hop_length=int(0.01 * sr), center=True)[0]
    e = 20 * np.log10(e + 1e-6); e = np.interp(t - a, np.arange(len(e)) * 0.01, e)
    e = np.clip((e - np.percentile(e, 95)) / 20, -2, 0.5)
    return t, st, e
to, so, eo = feats(orig_p, T0, T1)
so[(to > 16.35) & (to < 17.2)] = np.nan   # not part of the lead line (noise / low effect voice)
so[(to > 14.08) & (to < 15.0)] = np.nan
tc, sc, ec = feats(cov_p, T0 - 0.2, T1 + 0.6)
vo, vc = ~np.isnan(so), ~np.isnan(sc)
D = np.abs(so[:, None] - sc[None, :]); D = np.minimum(np.nan_to_num(D, nan=4.0), 4.0) / 4.0
C = np.where(vo[:, None] & vc[None, :], D, np.where(vo[:, None] ^ vc[None, :], 1.0, 0.15))
C = C + 0.4 * np.abs(eo[:, None] - ec[None, :])
# band around a +0.1 s lag
I, J = np.meshgrid(np.arange(len(to)), np.arange(len(tc)), indexing='ij')
lagf = (to[:, None] + 0.10 - tc[None, :]) / 0.01
C[np.abs(lagf) > 65] = 50.0
Dacc, wp = librosa.sequence.dtw(C=C, step_sizes_sigma=np.array([[1, 1], [0, 1], [1, 0]]), weights_add=np.array([0, 0.3, 0.3]))
wp = wp[::-1]
po, pc = to[wp[:, 0]], tc[wp[:, 1]]
syl = [s for s in json.load(open(SP + '/work/orig_syllables_fixed.json')) if s['sec'] == 'verse1']
NEW = '叮咚收到云端指令下凡蓝星观测凡人习性'
out = []
for s, u in zip(syl, NEW):
    m = np.abs(po - s['start']) <= 0.011
    c = float(np.median(pc[m])); out.append({'u': u, 'orig': s['start'], 'cover': round(c, 3), 'lag': round(c - s['start'], 3)})
    print(u, s['start'], '->', round(c, 3), 'lag %+.3f' % (c - s['start']))
for t in (14.10, 16.32, 18.27, 19.95):
    m = np.abs(po - t) <= 0.011; print('end', t, '->', round(float(np.median(pc[m])), 3))
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False)
