import sys, numpy as np, soundfile as sf, parselmouth
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
to, fo = np.load(SP + '/work/f0_orig_10ms.npy')
a, b = float(sys.argv[1]), float(sys.argv[2])
for p in sys.argv[3:]:
    y, sr = sf.read(p, always_2d=True); y = y.mean(1)
    pt = parselmouth.Sound(y[int(a * sr):int(b * sr)], sr).to_pitch_ac(0.01, 120, 1100)
    t = pt.xs() + a; f = pt.selected_array['frequency']
    fo_i = np.interp(t, to, fo); m = (f > 0) & (fo_i > 0)
    d = 12 * np.log2(f[m] / fo_i[m]); d = d - 12 * np.round(d / 12)
    cov = m.sum() / max(1, (fo_i > 0).sum())
    print('%-28s both-voiced %4d (%.0f%% of orig-voiced)  median|d| %.2f st  within0.5 %.0f%%  within1 %.0f%%' % (p[-28:], m.sum(), 100 * cov, np.median(np.abs(d)), 100 * np.mean(np.abs(d) <= 0.5), 100 * np.mean(np.abs(d) <= 1)))
