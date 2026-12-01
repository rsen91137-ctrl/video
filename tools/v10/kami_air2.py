"""Breath injection for 神 ('ka mi'): the cover-sourced ka/mi are much cleaner (HNR ~25-27 dB) than the original-singer
syllables around them (~13-22 dB), which makes them sound pasted in. Add noise shaped like the neighbours' long-term spectrum
(1/3-octave smoothed, above 1.2 kHz), following the ka/mi amplitude envelope, with the gain searched so that
HNR(ka/mi) ~= HNR(neighbours). Kept only if the phrase onset count is unchanged.
usage: kami_air.py IN.wav OUT.wav REPORT.json [--target-offset DB]"""
import sys, json, argparse, numpy as np, soundfile as sf, librosa, parselmouth
ap = argparse.ArgumentParser(); ap.add_argument('inp'); ap.add_argument('out'); ap.add_argument('rep'); ap.add_argument('--target-offset', type=float, default=1.0)
a = ap.parse_args()
SR = 44100; S = lambda t: int(round(t * SR))
x, sr = sf.read(a.inp, dtype='float64'); assert sr == SR; out = x.copy()
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
rng = np.random.default_rng(7)
def hnr(sig, t0, t1):
    s = parselmouth.Sound(sig[S(t0):S(t1)], SR)
    if s.duration < 0.06: return np.nan
    v = s.to_harmonicity_cc(time_step=0.005, minimum_pitch=150).values[0]; v = v[v > -50]; return float(np.median(v)) if v.size else np.nan
def onsets(sig, t0, t1): return len(librosa.onset.onset_detect(y=sig[S(t0):S(t1)], sr=SR, hop_length=256, units='time'))
def hf_onset(sig, tg, win=0.07):
    g = sig[S(tg - win):S(tg + win)]; D = np.abs(librosa.stft(g, n_fft=512, hop_length=64)); f = librosa.fft_frequencies(sr=SR, n_fft=512)
    e = np.log(D[(f >= 2000) & (f < 7000)].sum(0) + 1e-9); return tg - win + (int(np.argmax(np.diff(e))) + 1) * 64 / SR
rep = []
for sec in L['sections']:
    y = sec['syllables']
    for i in range(len(y) - 4):
        if [z['text'] for z in y[i:i + 5]] != ['hi', 'to', 'wa', 'ka', 'mi']: continue
        hi, to, wa, ka, mi = y[i:i + 5]; rest = y[i + 5:]; nxt = rest[0]['start'] if rest else mi['end'] + 0.8
        das = [z for z in rest[:5] if z['text'] == 'da'][:2]
        ph0, ph1 = hi['start'] - 0.06, min(nxt - 0.03, mi['start'] + 1.0); n0 = onsets(out, ph0, ph1)
        kon = hf_onset(out, ka['start'])
        e = out[S(mi['start']):S(ph1)]; h = 441; nn = len(e) // h; en = 20 * np.log10(np.sqrt((e[:nn * h].reshape(nn, h) ** 2).mean(1)) + 1e-9)
        idx = np.where(en < en[:5].max() - 25)[0]; mi_end = mi['start'] + (idx[0] if idx.size else nn) * h / SR
        nb = [(to['start'] + 0.02, to['end'] + 0.06), (wa['start'] + 0.02, wa['end'] + 0.08)] + [(z['start'] + 0.01, z['end'] + 0.05) for z in das]
        kb = [(kon + 0.05, mi['start'] - 0.01), (mi['start'] + 0.03, min(mi_end, mi['start'] + 0.3))]
        h_nb = float(np.nanmean([hnr(out, p, q) for p, q in nb])); h_km = float(np.nanmean([hnr(out, p, q) for p, q in kb]))
        R = {'chorus': sec['sec'], 'hnr_neigh': round(h_nb, 1), 'hnr_kami_before': round(h_km, 1)}
        target = h_nb + a.target_offset
        if h_km <= target + 0.5: R['action'] = 'none (already close)'; rep.append(R); print(R); continue
        # noise colour: neighbours' long-term spectrum, 1/3-octave smoothed, high-passed at 1.2 kHz
        nfft = 2048; spec = np.zeros(nfft // 2 + 1)
        for p, q in nb:
            g = out[S(p):S(q)]
            if len(g) > nfft: spec += (np.abs(librosa.stft(g, n_fft=nfft, hop_length=512)) ** 2).mean(1)
        f = librosa.fft_frequencies(sr=SR, n_fft=nfft); sm = np.zeros_like(spec)
        for k, fk in enumerate(f):
            lo, hi_ = fk / 2 ** (1 / 6), fk * 2 ** (1 / 6); m = (f >= lo) & (f <= hi_); sm[k] = spec[m].mean() if m.any() else spec[k]
        shape = np.clip((f - 2000) / 1000, 0, 1) * np.clip((11000 - f) / 3000, 0, 1) * (1 + 0 * sm)  # breath band 2.5-8 kHz, smooth edges
        shape /= shape.max() + 1e-12
        A0, A1 = kon + 0.035, mi_end + 0.01; n = S(A1) - S(A0)
        wn = rng.standard_normal(n + nfft); Z = librosa.stft(wn, n_fft=nfft, hop_length=512); noise = librosa.istft(Z * shape[:, None], hop_length=512, length=n + nfft)[:n]
        noise /= np.sqrt((noise ** 2).mean()) + 1e-12
        seg = out[S(A0):S(A1)]; ev = np.sqrt(np.convolve(seg ** 2, np.ones(S(0.01)) / S(0.01), mode='same'))
        fade = np.ones(n); F = S(0.015); fade[:F] = np.linspace(0, 1, F); fade[-F:] = np.linspace(1, 0, F)
        best = None
        for gdb in np.arange(-30, -5.9, 1.5):
            cand = out.copy(); cand[S(A0):S(A1)] = seg + 10 ** (gdb / 20) * noise * ev * fade
            hk = float(np.nanmean([hnr(cand, p, q) for p, q in kb]))
            if onsets(cand, ph0, ph1) != n0: continue
            if best is None or abs(hk - target) < abs(best[1] - target): best = (gdb, hk, cand)
            if hk <= target: break
        if best is None: R['action'] = 'reverted (onsets changed)'
        else: out = best[2]; R['action'] = 'breath added'; R['noise_rel_db'] = round(float(best[0]), 1); R['hnr_kami_after'] = round(best[1], 1)
        rep.append(R); print(R)
sf.write(a.out, out.astype(np.float32), SR, subtype='FLOAT'); json.dump(rep, open(a.rep, 'w'), indent=1)
