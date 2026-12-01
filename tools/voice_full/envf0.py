"""Print 10 ms envelope (dBFS) and F0 (MIDI, parselmouth ac) for several files in a window.
usage: envf0.py A B name=path[@offset] ..."""
import sys, numpy as np, soundfile as sf, parselmouth
a, b = float(sys.argv[1]), float(sys.argv[2])
step = 0.01
for arg in sys.argv[3:]:
    name, p = arg.split('=', 1); off = 0.0
    if '@' in p: p, o = p.rsplit('@', 1); off = float(o)
    i = sf.info(p); sr = i.samplerate
    y, _ = sf.read(p, start=max(0, int((a - off) * sr)), stop=int((b - off) * sr), dtype='float64', always_2d=True); y = y.mean(1)
    f = int(step * sr); n = len(y) // f
    e = 20 * np.log10(np.sqrt((y[:n * f].reshape(n, f) ** 2).mean(1)) + 1e-9)
    pt = parselmouth.Sound(y, sr).to_pitch_ac(time_step=step, pitch_floor=120, pitch_ceiling=1100)
    tt = pt.xs(); ff = pt.selected_array['frequency']
    fm = np.interp(np.arange(n) * step + step / 2, tt, ff, left=0, right=0)
    # mark unvoiced where nearest frame unvoiced
    near = np.array([ff[np.argmin(np.abs(tt - (k * step + step / 2)))] if len(tt) else 0 for k in range(n)])
    mid = ['%3d' % round(12 * np.log2(v / 440) + 69) if v > 0 else '  .' for v in near]
    print(f'{name:8s} dB ' + ' '.join('%3d' % v for v in e))
    print(f'{name:8s} f0 ' + ' '.join(mid))
print('t        ' + ' '.join('%3d' % (round((a + k * step) * 100) % 1000) for k in range(int((b - a) / step))))
