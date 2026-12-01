"""Conservative 神 blend (V3 domain, no RVC). Per chorus phrase 'hi to wa ka mi', each step is kept only if the onset count
inside the phrase is unchanged (no doubled syllable):
 1 soften the k burst: -8 dB above 1.8 kHz, -2 dB below, [k_onset-5 ms, k_onset+50 ms], smooth edges
 2 brightness, same-vowel reference: mi (/i/) vs our own /i/ syllables of the same chorus that come from the original singer
   (pi, bi, ni); ka (/a/) vs our /a/ syllables (da, ba, wa); high-shelf at 2.8 kHz, cut up to 8 dB, boost up to 2 dB
 3 level: (ka, mi) vs (wa, first da) in ours, matched to (ne, ko) vs (wa, da) in the original stem, at most +-4 dB
 4 de-scoop: if mi starts with a rising scoop > 1 st in the first 90 ms, flatten that part to the sustained pitch (PSOLA)
usage: kami_fix2.py IN.wav OUT.wav REPORT.json"""
import sys, json, numpy as np, soundfile as sf, librosa, pyworld as pw, parselmouth
from parselmouth.praat import call
from scipy.signal import sosfiltfilt
inp, outp, repp = sys.argv[1:4]
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
SR = 44100; S = lambda t: int(round(t * SR)); h = 441
x, sr = sf.read(inp, dtype='float64'); assert sr == SR; out = x.copy()
O, _ = sf.read(SP + '/work/stems/vocals.wav', dtype='float64'); O = O.mean(1)
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
def act(sig, t0, t1):
    g = sig[S(t0):S(t1)]; n = len(g) // h
    if n < 1: return -120.0
    r = np.sqrt((g[:n * h].reshape(n, h) ** 2).mean(1)); r = r[r > r.max() * 0.15]
    return 20 * np.log10(np.sqrt((r ** 2).mean()) + 1e-12) if r.size else -120.0
def tilt(sig, t0, t1):
    g = sig[S(t0):S(t1)]
    if len(g) < 1024: return None
    P = np.abs(np.fft.rfft(g * np.hanning(len(g)))) ** 2; f = np.fft.rfftfreq(len(g), 1 / SR)
    return 10 * np.log10((P[(f >= 3000) & (f < 8000)].sum() + 1e-12) / (P[(f >= 300) & (f < 3000)].sum() + 1e-12))
def core(s): d = s['end'] - s['start']; m = max(0.05, 0.7 * d); c = s['start'] + max(0.03, d / 2); return c - m / 2 + 0.01, c + m / 2 + 0.01
def onsets(sig, t0, t1): return len(librosa.onset.onset_detect(y=sig[S(t0):S(t1)], sr=SR, hop_length=256, units='time'))
def hf_onset(sig, tg, win=0.07):
    g = sig[S(tg - win):S(tg + win)]; D = np.abs(librosa.stft(g, n_fft=512, hop_length=64)); f = librosa.fft_frequencies(sr=SR, n_fft=512)
    e = np.log(D[(f >= 2000) & (f < 7000)].sum(0) + 1e-9); return tg - win + (int(np.argmax(np.diff(e))) + 1) * 64 / SR
def shelf_sos(f0, gdb):
    A = 10 ** (gdb / 40); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / 2 * np.sqrt(2); c = np.cos(w0); r = 2 * np.sqrt(A) * al
    b = [A*((A+1)+(A-1)*c+r), -2*A*((A-1)+(A+1)*c), A*((A+1)+(A-1)*c-r)]; aa = [(A+1)-(A-1)*c+r, 2*((A-1)-(A+1)*c), (A+1)-(A-1)*c-r]
    s = np.array([b + aa]) / aa[0]; s[0, 3] = 1.0; return s
def blend(dst, src, t0, t1, xf=0.015):
    i0, i1, X = S(t0), S(t1), S(xf); w = np.zeros(len(dst)); w[i0:i1] = 1
    r = np.sin(np.linspace(0, np.pi / 2, X)) ** 2; w[i0 - X:i0] = r; w[i1:i1 + X] = r[::-1]; return dst * (1 - w) + src * w
rep = []
for sec in L['sections']:
    y = sec['syllables']
    for i in range(len(y) - 4):
        if [z['text'] for z in y[i:i + 5]] != ['hi', 'to', 'wa', 'ka', 'mi']: continue
        hi, to, wa, ka, mi = y[i:i + 5]; rest = y[i + 5:]
        da = next((z for z in rest if z['text'] == 'da'), None); nxt = rest[0]['start'] if rest else mi['end'] + 0.8
        ph0, ph1 = hi['start'] - 0.06, min(nxt - 0.03, mi['start'] + 1.0)
        n0 = onsets(out, ph0, ph1); R = {'chorus': sec['sec'], 'onsets_before': n0}
        kon = hf_onset(out, ka['start']); R['k_onset'] = round(kon, 3)
        mi_end = mi['start'] + 0.05
        e = out[S(mi['start']):S(ph1)]; nn = len(e) // h; en = 20 * np.log10(np.sqrt((e[:nn * h].reshape(nn, h) ** 2).mean(1)) + 1e-9)
        idx = np.where(en < en[:5].max() - 25)[0]; mi_end = mi['start'] + (idx[0] if idx.size else nn) * h / SR; R['mi_end'] = round(mi_end, 3)
        def keep(new, label, allow_less=False):
            global out
            n1 = onsets(new, ph0, ph1)
            if n1 == n0 or (allow_less and n0 - 1 <= n1 < n0): out = new; R[label] = 'kept' + ('' if n1 == n0 else ' (one onset less)')
            else: R[label] = f'reverted (onsets {n0} -> {n1})'
        # 1 k burst: extent = from the k onset until the 2-7 kHz energy falls back to the wa vowel's level + 4 dB (max 90 ms)
        D_ = np.abs(librosa.stft(out[S(wa['start']):S(kon + 0.12)], n_fft=512, hop_length=64)); f = librosa.fft_frequencies(sr=SR, n_fft=512)
        ehf = 20 * np.log10(D_[(f >= 2000) & (f < 7000)].sum(0) + 1e-9); tt0 = wa['start'] + np.arange(len(ehf)) * 64 / SR
        ref = np.median(ehf[tt0 < kon - 0.03]) if np.any(tt0 < kon - 0.03) else ehf.min()
        after = np.where((tt0 > kon + 0.015) & (ehf < ref + 4))[0]; kend = min(kon + 0.09, tt0[after[0]] if after.size else kon + 0.09)
        R['k_burst_ms'] = round((kend - kon) * 1000)
        from scipy.signal import butter
        lp = sosfiltfilt(butter(4, 1500, 'low', fs=SR, output='sos'), out)
        soft = lp + 10 ** (-12 / 20) * (out - lp)          # aspiration with its >1.5 kHz part ~12 dB down
        tmp = blend(out, soft, kon + 0.012, kend, 0.01)    # keep the first 12 ms (the plosive transient)
        keep(tmp, 'step1_k', allow_less=True)
        # 2 brightness against same-vowel syllables of this chorus (original-singer source)
        ref_i = [z for z in rest[:40] if z['text'] in ('pi', 'bi', 'ni') and z['start'] < mi['start'] + 14]
        ref_a = [z for z in rest[:40] if z['text'] in ('da', 'ba') and z['start'] < mi['start'] + 14] + [wa]
        def mean_tilt(sig, syls):
            v = [tilt(sig, *core(z)) for z in syls]; v = [q for q in v if q is not None]; return float(np.median(v)) if v else None
        ti_ref, ta_ref = mean_tilt(out, ref_i), mean_tilt(out, ref_a)
        tmi = tilt(out, mi['start'] + 0.04, min(mi_end, mi['start'] + 0.3)); tka = tilt(out, kon + 0.05, mi['start'] - 0.01)
        if ti_ref is not None and tmi is not None:
            gm = float(np.clip(ti_ref - tmi, -8, 2)); R['mi_tilt_vs_own_i'] = round(tmi - ti_ref, 1); R['mi_shelf_db'] = round(gm, 1)
            if abs(gm) > 0.75: keep(blend(out, sosfiltfilt(shelf_sos(2800, gm), out), mi['start'] - 0.01, mi_end + 0.03, 0.02), 'step2_mi')
        if ta_ref is not None and tka is not None:
            ga = float(np.clip(ta_ref - tka, -8, 2)); R['ka_tilt_vs_own_a'] = round(tka - ta_ref, 1); R['ka_shelf_db'] = round(ga, 1)
            if abs(ga) > 0.75: keep(blend(out, sosfiltfilt(shelf_sos(2800, ga), out), kon + 0.04, mi['start'] - 0.005, 0.015), 'step2_ka')
        # 3 level balance vs the original stem
        nb_u = act(out, wa['start'], wa['end'] + 0.04); nb_o = act(O, wa['start'], wa['end'] + 0.04)
        if da is not None: nb_u = (nb_u + act(out, da['start'], da['end'] + 0.04)) / 2; nb_o = (nb_o + act(O, da['start'], da['end'] + 0.04)) / 2
        d_u = act(out, kon, mi_end) - nb_u; d_o = act(O, ka['start'], max(mi['end'] + 0.1, mi_end)) - nb_o
        gl = float(np.clip(d_o - d_u, -4, 4)); R['level_db'] = round(gl, 1)
        if abs(gl) > 0.75: keep(blend(out, out * 10 ** (gl / 20), kon - 0.005, mi_end + 0.03, 0.02), 'step3_level')
        # 4 de-scoop the mi onset
        fq, tq = pw.harvest(out[S(mi['start']):S(min(mi_end, mi['start'] + 0.4))], SR, f0_floor=150, f0_ceil=1100, frame_period=5)
        sq = np.where(fq > 0, 12 * np.log2(np.maximum(fq, 1) / 440) + 69, np.nan)
        if np.sum(~np.isnan(sq)) > 30:
            sus = np.nanmedian(sq[18:]); early = np.nanmedian(sq[:10]) if np.any(~np.isnan(sq[:10])) else sus
            R['mi_scoop_st'] = round(float(sus - early), 2)
            if sus - early > 1.0:
                v0, v1 = mi['start'], min(mi_end, mi['start'] + 0.4)
                snd = parselmouth.Sound(out[S(v0):S(v1)], SR); man = call(snd, 'To Manipulation', 0.01, 150, 1100)
                pt = call(man, 'Extract pitch tier'); call(pt, 'Remove points between', 0, 0.09)
                hz = 440 * 2 ** ((sus - 69) / 12); call(pt, 'Add point', 0.005, hz); call(pt, 'Add point', 0.085, hz)
                call([man, pt], 'Replace pitch tier'); res = call(man, 'Get resynthesis (overlap-add)').values[0]
                tmp = out.copy(); tmp[S(v0):S(v0) + len(res)] = res[:S(v1) - S(v0)]
                keep(blend(out, tmp, v0 + 0.002, v1 - 0.01, 0.01), 'step4_descoop')
        R['onsets_after'] = onsets(out, ph0, ph1); rep.append(R); print(R)
sf.write(outp, out.astype(np.float32), SR, subtype='FLOAT'); json.dump(rep, open(repp, 'w'), indent=1)
