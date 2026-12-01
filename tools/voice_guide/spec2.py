"""spec2.py OUT.jpg T0 T1 LABEL=path[@offset] ...  : spectrogram (0-6 kHz) + own F0 (x3, cyan) + table syllables (labels)."""
import sys, json
import numpy as np, soundfile as sf, librosa, parselmouth
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
outp, t0, t1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
items = []
for a in sys.argv[4:]:
    lab, p = a.split('=', 1); off = 0.0
    if '@' in p: p, off = p.rsplit('@', 1); off = float(off)
    items.append((lab, p, off))
syl = [s for s in json.load(open(SP + '/work/orig_syllables_fixed.json')) if t0 <= s['start'] <= t1 and s['sec'] in ('chorusA', 'verse1')]
NEW = dict(zip([(s['sec'], s['idx']) for s in syl], [None] * len(syl)))
fig, ax = plt.subplots(len(items), 1, figsize=(18, 3.6 * len(items)), sharex=True)
ax = np.atleast_1d(ax)
for a, (lab, p, off) in zip(ax, items):
    sr = sf.info(p).samplerate
    with sf.SoundFile(p) as f:
        st = int(max(0, (t0 + off) * sr)); f.seek(st)
        y = f.read(int((t1 - t0) * sr), dtype='float64', always_2d=True).mean(1)
    S = librosa.amplitude_to_db(np.abs(librosa.stft(y, n_fft=2048, hop_length=256)), ref=np.max)
    a.imshow(S, origin='lower', aspect='auto', extent=[t0, t0 + len(y) / sr, 0, sr / 2], vmin=-70, vmax=0, cmap='magma')
    a.set_ylim(0, 6000)
    pt = parselmouth.Sound(y, sr).to_pitch_ac(0.01, 120, 1100)
    f0 = pt.selected_array['frequency']; tt = pt.xs() + t0
    m = f0 > 0
    a.plot(tt[m], f0[m] * 3, '.', ms=1.5, color='cyan')
    for s in syl:
        a.axvline(s['start'], color='w', lw=0.6, alpha=0.7)
        a.text(s['start'] + 0.01, 5500, s['text'], color='yellow', fontsize=9)
    a.set_ylabel(lab, fontsize=9)
    a.set_xticks(np.arange(np.ceil(t0 * 10) / 10, t1, 0.1), minor=True)
    a.set_xticks(np.arange(np.ceil(t0 * 2) / 2, t1, 0.5))
    a.grid(axis='x', which='both', color='w', alpha=0.15)
plt.tight_layout()
plt.savefig(outp, dpi=55, pil_kwargs={'quality': 80})
print('wrote', outp)
