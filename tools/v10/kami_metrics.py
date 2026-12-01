"""神 ('ka mi') insertion metrics per chorus phrase 'hi to wa ka mi', ours (dry vocal) vs the original vocal stem
('hi to wa ne ko'). usage: kami_metrics.py VOCAL.wav OUT.json [--png DIR] [--label NAME]
M1 timbre jump ratio (MFCC2-20 cosine distance ka+mi vs hi+to+wa, ours / original)      target <= 1.3
M2 brightness jump (tilt dB 3-8k minus 0.3-3k, (ka+mi - hi+to+wa) ours minus original)  target |.| <= 1.5
M3 level jump (active RMS ka+mi minus hi+to+wa, ours minus original, dB)                 target |.| <= 1.5
M4 pitch (median |F0 ours - F0 orig| over ka+mi, octave folded, semitones)               target <= 0.3
M5 longest dropout inside wa..mi beyond one k-closure (ms)                               target <= 40
   onsets from hi to mi end                                                               must be 5
M6 seam flux ratio at wa->ka and ka->mi (ours / original)                                target <= 1.5"""
import sys, json, argparse, numpy as np, soundfile as sf, librosa, pyworld as pw
ap = argparse.ArgumentParser(); ap.add_argument('vocal'); ap.add_argument('out'); ap.add_argument('--png', default='')
ap.add_argument('--label', default='ours'); a = ap.parse_args()
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
SR = 44100
def mono(p):
    x, sr = sf.read(p, dtype='float64'); x = x.mean(1) if x.ndim > 1 else x
    return librosa.resample(x, orig_sr=sr, target_sr=SR) if sr != SR else x
ours = mono(a.vocal); orig = mono(SP + '/work/stems/vocals.wav')
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
S = lambda t: int(round(t * SR))
def core(x, s, e):  # middle 60 % of a syllable, at least 40 ms
    d = e - s; m = max(0.04, 0.6 * d); c = (s + e) / 2; return x[S(c - m / 2):S(c + m / 2)]
def mfcc_mean(segs):
    M = [librosa.feature.mfcc(y=g, sr=SR, n_mfcc=20, n_fft=1024, hop_length=256)[1:].mean(1) for g in segs if len(g) > 1024]
    return np.mean(M, 0)
def cosd(p, q): return 1 - float(np.dot(p, q) / (np.linalg.norm(p) * np.linalg.norm(q) + 1e-12))
def tilt(segs):
    v = []
    for g in segs:
        P = np.abs(np.fft.rfft(g * np.hanning(len(g)))) ** 2; f = np.fft.rfftfreq(len(g), 1 / SR)
        hi = P[(f >= 3000) & (f < 8000)].sum() + 1e-12; lo = P[(f >= 300) & (f < 3000)].sum() + 1e-12; v.append(10 * np.log10(hi / lo))
    return float(np.mean(v))
def arms(segs):
    x = np.concatenate(segs); return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)
def f0c(x, s, e):
    g = x[S(s):S(e)]
    if len(g) < SR * 0.03: return np.array([])
    f, t = pw.harvest(g, SR, f0_floor=150, f0_ceil=1100, frame_period=5); return np.where(f > 0, 12 * np.log2(np.maximum(f, 1) / 440) + 69, np.nan)
def flux_at(x, t0):
    g = x[S(t0 - 0.05):S(t0 + 0.05)]
    M = np.log(librosa.feature.melspectrogram(y=g, sr=SR, n_fft=1024, hop_length=441, n_mels=64) + 1e-9)
    return float(np.max(np.sqrt((np.diff(M, axis=1).clip(0) ** 2).sum(0)))) if M.shape[1] > 1 else 0.0
res = []
for sec in L['sections']:
    y = sec['syllables']
    for i in range(len(y) - 4):
        if [z['text'] for z in y[i:i + 5]] != ['hi', 'to', 'wa', 'ka', 'mi']: continue
        hi, to, wa, ka, mi = y[i:i + 5]; nxt = y[i + 5]['start'] if i + 5 < len(y) else mi['end'] + 0.4
        mi_end = min(nxt - 0.05, max(mi['end'], mi['start'] + 0.12) + 0.25)
        A = [(hi['start'], hi['end']), (to['start'], to['end']), (wa['start'], wa['end'])]; B = [(ka['start'], ka['end']), (mi['start'], mi['end'])]
        r = {'chorus': sec['sec'], 'hi': hi['start'], 'ka': ka['start'], 'mi': mi['start'], 'mi_end': round(mi_end, 3)}
        oA = [core(orig, s, e) for s, e in A]; oB = [core(orig, s, e) for s, e in B]
        uA = [core(ours, s, e) for s, e in A]; uB = [core(ours, s, e) for s, e in B]
        r['M1'] = round(cosd(mfcc_mean(uB), mfcc_mean(uA)) / max(1e-6, cosd(mfcc_mean(oB), mfcc_mean(oA))), 2)
        r['M2'] = round((tilt(uB) - tilt(uA)) - (tilt(oB) - tilt(oA)), 2)
        r['M3'] = round((arms(uB) - arms(uA)) - (arms(oB) - arms(oA)), 2)
        fo = np.concatenate([f0c(orig, ka['start'], mi['start']), f0c(orig, mi['start'], mi_end)])
        fu = np.concatenate([f0c(ours, ka['start'], mi['start']), f0c(ours, mi['start'], mi_end)])
        n = min(len(fo), len(fu)); m = ~np.isnan(fo[:n]) & ~np.isnan(fu[:n]); d = np.abs(fo[:n][m] - fu[:n][m]); d = np.minimum(d, np.abs(d - 12))
        r['M4'] = round(float(np.median(d)), 2) if d.size else None
        h = 441; segu = ours[S(wa['start']):S(mi_end)]; sego = orig[S(wa['start']):S(mi_end)]; nn = min(len(segu), len(sego)) // h
        eu = 20 * np.log10(np.sqrt((segu[:nn * h].reshape(nn, h) ** 2).mean(1)) + 1e-9); eo = 20 * np.log10(np.sqrt((sego[:nn * h].reshape(nn, h) ** 2).mean(1)) + 1e-9)
        low = (eu < np.median(eu) - 25) & (eo > np.median(eo) - 20)
        best, cur = 0, 0
        for v in low:
            cur = cur + 1 if v else 0; best = max(best, cur)
        r['M5_ms'] = max(0, 10 * best - 40)
        on = librosa.onset.onset_detect(y=ours[S(hi['start'] - 0.06):S(mi_end)], sr=SR, hop_length=256, units='time')
        r['onsets'] = int(len(on))
        on_o = librosa.onset.onset_detect(y=orig[S(hi['start'] - 0.06):S(mi_end)], sr=SR, hop_length=256, units='time')
        r['onsets_orig'] = int(len(on_o))
        def hf(x, t0):
            g = x[S(t0):S(t0 + 0.08)]; P = np.abs(np.fft.rfft(g * np.hanning(len(g)))) ** 2; f = np.fft.rfftfreq(len(g), 1 / SR)
            return 10 * np.log10(P[(f >= 2000) & (f < 7000)].sum() / (P[(f >= 100) & (f < 2000)].sum() + 1e-12) + 1e-12)
        r['Kburst_dB'] = round(float(hf(ours, ka['start']) - hf(orig, ka['start'])), 1)
        r['M6'] = round(max(flux_at(ours, ka['start']) / max(1e-6, flux_at(orig, ka['start'])), flux_at(ours, mi['start']) / max(1e-6, flux_at(orig, mi['start']))), 2)
        miss = sum([r['M1'] > 1.3, abs(r['M2']) > 1.5, abs(r['M3']) > 1.5, (r['M4'] or 0) > 0.3, r['M5_ms'] > 40, r['M6'] > 1.5])
        r['missed'] = int(miss); r['M5_ms'] = int(r['M5_ms']); res.append(r)
        if a.png:
            import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, os
            os.makedirs(a.png, exist_ok=True); fig, ax = plt.subplots(2, 1, figsize=(10, 6), sharex=True)
            for k, (x, nm) in enumerate([(orig, 'original stem (hi to wa ne ko)'), (ours, a.label + ' (hi to wa ka mi)')]):
                t0 = max(0.0, hi['start'] - 0.4); g = x[S(t0):S(mi_end + 0.4)]
                D = librosa.amplitude_to_db(np.abs(librosa.stft(g, n_fft=2048, hop_length=256)), ref=np.max)
                ax[k].imshow(D, origin='lower', aspect='auto', extent=[t0, t0 + len(g) / SR, 0, SR / 2], vmin=-70, vmax=0, cmap='magma')
                ax[k].set_ylim(0, 8000); ax[k].set_title(nm, fontsize=9)
                for t in (hi['start'], to['start'], wa['start'], ka['start'], mi['start'], mi_end): ax[k].axvline(t, color='c', lw=0.6)
            plt.tight_layout(); plt.savefig(f"{a.png}/{a.label}_{sec['sec']}.png", dpi=80); plt.close()
json.dump(res, open(a.out, 'w'), indent=1)
for r in res: print(r)
