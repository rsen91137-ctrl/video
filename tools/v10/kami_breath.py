"""Give 神 ('ka mi') the same breathiness as its neighbours: WORLD analysis of the ka..mi span, its aperiodicity blended toward
the median aperiodicity of our own to/wa/da vowel cores (alpha searched so HNR(ka/mi) ~= HNR(neighbours)), resynthesis,
level re-match, 12 ms crossfades. A chorus is changed only if the onset count of the phrase stays the same.
usage: kami_breath.py IN.wav OUT.wav REPORT.json"""
import sys, json, numpy as np, soundfile as sf, librosa, pyworld as pw, parselmouth
inp, outp, repp = sys.argv[1:4]
SR = 44100; S = lambda t: int(round(t * SR)); FP = 5.0
x, sr = sf.read(inp, dtype='float64'); assert sr == SR; out = x.copy()
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
def hnr(sig, a, b):
    s = parselmouth.Sound(sig[S(a):S(b)], SR)
    if s.duration < 0.06: return np.nan
    v = s.to_harmonicity_cc(time_step=0.005, minimum_pitch=150).values[0]; v = v[v > -50]; return float(np.median(v)) if v.size else np.nan
def world(sig, a, b):
    g = np.ascontiguousarray(sig[S(a):S(b)]); f0, t = pw.harvest(g, SR, f0_floor=150, f0_ceil=1100, frame_period=FP)
    f0 = pw.stonemask(g, f0, t, SR); sp = pw.cheaptrick(g, f0, t, SR); ap = pw.d4c(g, f0, t, SR); return f0, sp, ap
def onsets(sig, a, b): return len(librosa.onset.onset_detect(y=sig[S(a):S(b)], sr=SR, hop_length=256, units='time'))
def hf_onset(sig, tg, win=0.07):
    g = sig[S(tg - win):S(tg + win)]; D = np.abs(librosa.stft(g, n_fft=512, hop_length=64)); f = librosa.fft_frequencies(sr=SR, n_fft=512)
    e = np.log(D[(f >= 2000) & (f < 7000)].sum(0) + 1e-9); return tg - win + (int(np.argmax(np.diff(e))) + 1) * 64 / SR
def rms(g): return float(np.sqrt((g ** 2).mean()) + 1e-12)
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
        h_nb = float(np.nanmean([hnr(out, a, b) for a, b in nb])); kb = [(kon + 0.05, mi['start'] - 0.01), (mi['start'] + 0.03, min(mi_end, mi['start'] + 0.3))]
        h_km = float(np.nanmean([hnr(out, a, b) for a, b in kb])); R = {'chorus': sec['sec'], 'hnr_neigh': round(h_nb, 1), 'hnr_kami_before': round(h_km, 1)}
        if h_km - h_nb < 1.5: R['action'] = 'none (already close)'; rep.append(R); print(R); continue
        aps = []
        for a, b in nb:
            f0n, spn, apn = world(out, a - 0.02, b + 0.02); v = f0n > 0
            if v.sum() > 3: aps.append(apn[v])
        ap_ref = np.median(np.concatenate(aps, 0), 0)
        A0, A1 = kon + 0.03, mi_end + 0.02  # leave the (softened) k burst itself untouched
        f0, sp, ap = world(out, A0 - 0.03, A1 + 0.03); seg_orig = out[S(A0 - 0.03):S(A1 + 0.03)]
        best = None
        for alpha in (0.35, 0.5, 0.65, 0.8, 1.0):
            ap2 = ap.copy(); v = f0 > 0; ap2[v] = (1 - alpha) * ap[v] + alpha * ap_ref[None, :]
            y2 = pw.synthesize(f0, sp, ap2, SR, frame_period=FP)[:len(seg_orig)]; y2 = np.pad(y2, (0, len(seg_orig) - len(y2)))
            y2 *= rms(seg_orig) / rms(y2)
            tmp = out.copy(); tmp[S(A0 - 0.03):S(A0 - 0.03) + len(y2)] = y2
            X = S(0.012); w = np.zeros(len(out)); w[S(A0):S(A1)] = 1; r = np.sin(np.linspace(0, np.pi / 2, X)) ** 2
            w[S(A0) - X:S(A0)] = r; w[S(A1):S(A1) + X] = r[::-1]; cand = out * (1 - w) + tmp * w
            hk = float(np.nanmean([hnr(cand, a, b) for a, b in kb]))
            if onsets(cand, ph0, ph1) != n0: continue
            score = abs(hk - h_nb)
            if best is None or score < best[0]: best = (score, alpha, hk, cand)
            if hk <= h_nb + 0.5: break
        if best is None: R['action'] = 'reverted (onset count changed for every alpha)'
        else:
            out = best[3]; R['action'] = 'aperiodicity blended'; R['alpha'] = best[1]; R['hnr_kami_after'] = round(best[2], 1)
        rep.append(R); print(R)
sf.write(outp, out.astype(np.float32), SR, subtype='FLOAT'); json.dump(rep, open(repp, 'w'), indent=1)
