"""Spectrogram + F0 comparison of several vocals on the song timeline, in windows, with syllable onsets marked.
usage: plot_compare.py OUT_PREFIX t0 t1 LABEL=path[@offset] [LABEL=path ...]"""
import sys, json
import numpy as np, soundfile as sf, librosa, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
outp, t0, t1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
items = []
for a in sys.argv[4:]:
    lab, p = a.split('=', 1)
    off = 0.0
    if '@' in p:
        p, off = p.rsplit('@', 1)
        off = float(off)
    items.append((lab, p, off))
syl = [s for s in json.load(open(SP + '/work/orig_syllables_fixed.json')) if t0 <= s['start'] <= t1 and s['sec'] in ('chorusA', 'verse1')]
to, fo = np.load(SP + '/work/f0_orig_10ms.npy')
fig, ax = plt.subplots(len(items), 1, figsize=(16, 3.0 * len(items)), sharex=True)
ax = np.atleast_1d(ax)
for a, (lab, p, off) in zip(ax, items):
    info = sf.info(p)
    sr = info.samplerate
    with sf.SoundFile(p) as f:
        st = int(max(0, (t0 + off) * sr))
        f.seek(st)
        y = f.read(int((t1 - t0) * sr), dtype='float32', always_2d=True).mean(1)
    S = librosa.amplitude_to_db(np.abs(librosa.stft(y, n_fft=2048, hop_length=256)), ref=np.max)
    a.imshow(S, origin='lower', aspect='auto', extent=[t0, t0 + len(y) / sr, 0, sr / 2], vmin=-75, vmax=0, cmap='magma')
    a.set_ylim(0, 8000)
    m = (to >= t0) & (to <= t1) & (fo > 0)
    a.plot(to[m], fo[m] * 4, '.', ms=1.2, color='cyan', alpha=0.6)  # 4th harmonic of the original F0 for visibility
    for s in syl:
        a.axvline(s['start'], color='w', lw=0.5, alpha=0.6)
    a.set_ylabel(lab, fontsize=9)
plt.tight_layout()
plt.savefig(outp, dpi=55)
print('wrote', outp)
