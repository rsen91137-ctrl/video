"""One dereverb input for everything: original vocal stem (mono mid) 19.6-110.0 s + MiniMax-cover windows for the
chorus B/C/D patches. Writes drv/drv_in.wav (stereo, mono duplicated) and drv/drv_map.json (piece -> file offset)."""
import json, numpy as np, soundfile as sf
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
D = SP + '/work/full/voice/drv'
SR = 44100
def seg(p, a, b):
    with sf.SoundFile(p) as f:
        f.seek(int(round(a * SR))); return f.read(int(round((b - a) * SR)), dtype='float64', always_2d=True).mean(1)
STEM = SP + '/work/stems/vocals.wav'; COV = SP + '/work/cover/sep_v1/cover_v1_vocals.wav'
pieces = [('stem', STEM, 19.6, 110.0),
          ('covB_kami', COV, 38.6, 41.6), ('covB_hare', COV, 45.8, 49.0),
          ('covC_kami', COV, 87.3, 90.3), ('covC_hare', COV, 94.5, 97.6),
          ('covD_kami', COV, 100.3, 103.3), ('covD_hare', COV, 107.5, 110.6)]
out = []; mp = {}; t = 0.0; gap = np.zeros(int(1.0 * SR))
for name, p, a, b in pieces:
    y = seg(p, a, b)
    F = int(0.01 * SR); y[:F] *= np.linspace(0, 1, F); y[-F:] *= np.linspace(1, 0, F)
    mp[name] = {'src': p.split('/')[-1], 'src_start': a, 'src_end': b, 'file_start': round(t, 6)}
    out += [y, gap]; t += (len(y) + len(gap)) / SR
x = np.concatenate(out)
print('total', round(len(x) / SR, 2), 's peak', round(float(np.abs(x).max()), 3))
sf.write(D + '/drv_in.wav', np.stack([x, x], 1).astype(np.float32), SR, subtype='FLOAT')
json.dump(mp, open(D + '/drv_map.json', 'w'), indent=1)
