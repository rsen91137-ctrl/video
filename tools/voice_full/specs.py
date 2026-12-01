"""Stacked spectrograms of several files in a window. usage: specs.py A B OUT.png name=path[@off] ..."""
import sys, numpy as np, soundfile as sf, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.signal import stft
a, b, out = float(sys.argv[1]), float(sys.argv[2]), sys.argv[3]
items = sys.argv[4:]
fig, axs = plt.subplots(len(items), 1, figsize=(14, 2.3 * len(items)), sharex=True)
for ax, arg in zip(np.atleast_1d(axs), items):
    name, p = arg.split('=', 1); off = 0.0
    if '@' in p: p, o = p.rsplit('@', 1); off = float(o)
    sr = sf.info(p).samplerate
    y, _ = sf.read(p, start=max(0, int((a - off) * sr)), stop=int((b - off) * sr), dtype='float64', always_2d=True); y = y.mean(1)
    f, t, Z = stft(y, sr, nperseg=1024, noverlap=1024 - 128)
    S = 20 * np.log10(np.abs(Z) + 1e-9); S -= S.max()
    m = f < 8000
    ax.pcolormesh(a + t, f[m], np.maximum(S[m], -80), shading='auto', cmap='magma')
    ax.set_ylabel(name); ax.set_ylim(0, 8000)
plt.tight_layout(); plt.savefig(out, dpi=70)
