"""Full-song QA of the V3 vocal + mix (copy of scripts/qa_audio.py extended to the whole song).
usage: qa_full.py VOCAL.wav MIX.wav OUT.json [--skip asr,spk,onset]
Per phrase: holes (10 ms frames > 25 dB under the phrase median) ours vs the original vocal stem, voiced fraction
(harvest), F0 jumps > 3 st, HNR.  Per section: CTC onset error vs lyrics_full.json, speaker similarity to V3
(resemblyzer), ASR character accuracy of Chinese lines (faster-whisper large-v3), mix loudness vs the original mix.
Whole song: clicks (kurtosis > 25 in 4 ms windows above 5 kHz), max sample step, noise in rests, clipping."""
import sys, json, re, subprocess, argparse
import numpy as np, soundfile as sf, librosa, pyworld as pw, parselmouth
from scipy.signal import butter, sosfiltfilt
from scipy.stats import kurtosis
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
ap = argparse.ArgumentParser(); ap.add_argument('vocal'); ap.add_argument('mix'); ap.add_argument('out')
ap.add_argument('--skip', default='')
args = ap.parse_args(); SKIP = set(args.skip.split(','))
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
S = {s['sec']: s['syllables'] for s in L['sections']}
sr = 44100

def mono(p, r=44100):
    x, s = sf.read(p, dtype='float64', always_2d=True); x = x.mean(1)
    return librosa.resample(x, orig_sr=s, target_sr=r) if s != r else x
def db(v): return 20 * np.log10(np.maximum(v, 1e-9))
O = mono(args.vocal); R = mono(SP + '/work/stems/vocals.wav'); n = min(len(O), len(R)); O, R = O[:n], R[:n]

# ------------------------------------------------------------------ phrase list
def chorus_phrases(sec):
    sy = S[sec]; t = [x['text'] for x in sy]; s = [x['start'] for x in sy]
    j = t.index('sou'); h = t.index('ha'); b2 = h + 5
    return [(f'{sec} hi..da', s[0] - 0.02, s[8] + 0.28), (f'{sec} piko..bibo..', s[9] - 0.02, s[22] + 0.20),
            (f'{sec} {" ".join(t[23:j + 1])}', s[23] - 0.02, s[j] + 0.52), (f'{sec} ha re ru u ya', s[h] - 0.02, s[h + 4] + 0.34),
            (f'{sec} bido..', s[b2] - 0.02, s[b2 + 6] + 0.28), (f'{sec} nino nanana', s[b2 + 7] - 0.02, min(s[-1] + 0.6, sy[-1]['end']))]
PH = chorus_phrases('chorusA') + [
    ('叮咚', 13.62, 14.20), ('收到云端指令', 15.00, 16.35), ('下凡蓝星', 17.22, 18.20), ('观测凡人习性', 18.28, 19.88),
    ('惺忪惺忪', 20.08, 21.15), ('缓存还未清零', 21.50, 23.70), ('收起光环', 23.66, 24.77), ('开始微服私行', 24.74, 26.40),
    ('这无中生有的本领', 26.74, 29.35), ('和那呼风唤雨的神情', 29.62, 32.88), ('这开天辟地的行径', 33.06, 35.90),
    ('似曾相识难道说', 35.98, 38.20), ('哦', 38.55, 39.15)] + chorus_phrases('chorusB') + [
    ('post hi to wa ka mi', 53.36, 54.62), ('post zettai ni sou', 56.44, 58.00), ('说白了', 58.45, 59.25),
    ('咖啡熬夜提示词', 59.25, 61.53), ('它们本质上就是', 61.50, 62.48), ('仙丹修仙召唤术', 62.48, 64.62), ('无论装得多凡俗', 64.70, 65.90),
    ('人类就是喜欢装模作样', 65.88, 67.12), ('大模大样装得像模像样', 67.10, 68.72), ('觉得神明多高尚', 68.70, 69.64),
    ('觉得自己多平常', 69.62, 70.33), ('到头来还不是一模一样', 70.30, 72.08),
    ('这无中生有的本领 2', 72.74, 74.74), ('和那呼风唤雨的神情 2', 74.72, 78.30), ('这开天辟地的行径 2', 78.30, 81.10),
    ('似曾相识 2', 81.08, 83.45)] + chorus_phrases('chorusC') + chorus_phrases('chorusD')
PH.sort(key=lambda p: p[1])
SECS = [('chorusA', 0.2, 12.7), ('verse1', 13.5, 19.95), ('verse2+3', 20.0, 26.45), ('pre1', 26.7, 35.95), ('pre1b', 35.95, 39.2),
        ('chorusB', 39.15, 51.8), ('post', 53.3, 58.1), ('bridge1', 59.2, 65.95), ('bridge2', 65.85, 72.1), ('pre2', 72.7, 83.5),
        ('chorusC', 84.25, 97.4), ('chorusD', 97.3, 109.3)]
R_ = {'phrases': [], 'sections': {}}

# ------------------------------------------------------------------ holes / voicing / F0 jumps / HNR
def frame_rms(x, hop=0.01):
    h = int(sr * hop); m = len(x) // h
    return db(np.sqrt((x[:m * h].reshape(m, h) ** 2).mean(1)))
eo, er = frame_rms(O), frame_rms(R)
fo = pw.harvest(O, sr, f0_floor=90, f0_ceil=1100, frame_period=10)[0]
fr = pw.harvest(R, sr, f0_floor=90, f0_ceil=1100, frame_period=10)[0]
def hnr(x, a, b):
    s = parselmouth.Sound(x[int(a * sr):int(b * sr)], sr)
    h = s.to_harmonicity_cc(time_step=0.01, minimum_pitch=100).values[0]; h = h[h > -100]
    return float(np.median(h)) if h.size else float('nan')
for name, a, b in PH:
    i0, i1 = int(a * 100), int(b * 100)
    def holes(e):
        seg = e[i0:i1]; med = np.median(seg[seg > -60]) if (seg > -60).any() else -60
        low = seg < med - 25; runs, cur = [], 0
        for v in low:
            cur = cur + 1 if v else 0; runs.append(cur)
        return int(low.sum()), 10 * max(runs + [0])
    def jumps(f):
        g = f[i0:i1]; v = (g[1:] > 0) & (g[:-1] > 0)
        return int((np.abs(12 * np.log2(np.maximum(g[1:], 1) / np.maximum(g[:-1], 1)))[v] > 3).sum())
    vf = lambda f: round(float((f[i0:i1] > 0).mean()), 2)
    R_['phrases'].append({'name': name, 'a': a, 'b': b, 'holes_ours': holes(eo), 'holes_orig': holes(er),
                          'voiced_ours': vf(fo), 'voiced_orig': vf(fr), 'jumps_ours': jumps(fo), 'jumps_orig': jumps(fr),
                          'hnr_ours': round(hnr(O, a, b), 1), 'hnr_orig': round(hnr(R, a, b), 1)})

# ------------------------------------------------------------------ clicks, steps, rests
sos = butter(4, 5000, 'hp', fs=sr, output='sos')
def clicks(x):
    hp = sosfiltfilt(sos, x); w = int(0.004 * sr); out = []
    for i in range(0, len(hp) - w, w // 2):
        s = hp[i:i + w]
        if np.sqrt((s ** 2).mean()) > 10 ** (-60 / 20) and kurtosis(s) > 25: out.append(round(i / sr, 3))
    return out
co, cr = clicks(O), clicks(R)
R_['clicks'] = {'ours': len(co), 'ours_times': co[:30], 'orig': len(cr)}
R_['max_step'] = {'ours': round(float(np.abs(np.diff(O)).max()), 3), 'orig': round(float(np.abs(np.diff(R)).max()), 3)}
ph = sorted([(a, b) for _, a, b in PH])
rests = [(0.0, 0.2)]
for (a0, b0), (a1, b1) in zip(ph[:-1], ph[1:]):
    if a1 - b0 >= 0.3: rests.append((round(b0 + 0.08, 2), round(a1 - 0.08, 2)))
rests.append((109.7, n / sr - 0.1))
R_['rests'] = []
for a, b in rests:
    s = O[int(a * sr):int(b * sr)]
    if len(s) < 100: continue
    R_['rests'].append({'a': a, 'b': b, 'rms_dbfs': round(float(db(np.sqrt((s ** 2).mean()))), 1), 'peak_dbfs': round(float(db(np.abs(s).max())), 1)})

# ------------------------------------------------------------------ onsets (CTC) vs the table
if 'onset' not in SKIP:
    import onnxruntime, ctc_forced_aligner as cfa
    from pypinyin import lazy_pinyin
    sess = onnxruntime.InferenceSession(SP + '/models/ctc_aligner.onnx', providers=['CPUExecutionProvider'])
    tok = cfa.Tokenizer(); y16 = librosa.resample(O, orig_sr=sr, target_sr=16000).astype(np.float32)
    def align(a, b, units, lang):
        em, stride = cfa.generate_emissions(sess, y16[int(a * 16000):int(b * 16000)], batch_size=1)
        ts, tx = [], []
        for u in units:
            r = ' '.join(lazy_pinyin(u)) if lang == 'chi' else u
            r = re.sub(r"[^a-z' ]", '', r.lower()).replace(' ', '')
            ts += ['<star>', ' '.join(list(r)) if r else 'a']; tx += ['<star>', u]
        seg, sc, blank = cfa.get_alignments(em, ts, tok); spans = cfa.get_spans(ts, seg, blank)
        res = cfa.postprocess_results(tx, spans, stride, sc)
        return [(a + r['start'], r['score']) for r in res]
    ON = [('chorusA', 0.0, 12.9), ('verse1', 13.0, 19.95), ('verse2', 19.95, 23.72), ('verse3', 23.6, 26.6), ('pre1', 26.6, 35.95),
          ('pre1b', 35.9, 38.4), ('chorusB', 39.0, 51.9), ('post', 53.2, 58.3), ('bridge1', 59.15, 65.95), ('bridge2', 65.85, 72.3),
          ('pre2', 72.6, 83.6), ('chorusC', 84.2, 97.5), ('chorusD', 97.3, 109.4)]
    R_['onset'] = {}; allerr = []
    for sec, a, b in ON:
        sy = S[sec]; units = [x['text'] for x in sy]; lang = 'jpn' if re.search('[a-z]', units[0]) else 'chi'
        tab = [x['start'] for x in sy]; skip = set()
        if sec == 'chorusD':   # the original (and so our vocal) sings 本当に here, the table has 絶対に
            k = units.index('zet'); units = units[:k] + ['hon', 'tou'] + units[k + 3:]
            tab = tab[:k] + [tab[k], tab[k + 1]] + tab[k + 3:]
        got = align(a, b, units, lang)
        err = np.array([(g[0] - t) * 1000 for g, t in zip(got, tab)])
        allerr += list(err)
        R_['onset'][sec] = {'n': len(err), 'median_abs_ms': round(float(np.median(np.abs(err))), 1),
                            'pct_within_60ms': round(float(np.mean(np.abs(err) <= 60) * 100), 1),
                            'per_syllable': ' '.join(f'{u}{e:+.0f}' for u, e in zip(units, err))}
    allerr = np.array(allerr)
    R_['onset']['all'] = {'n': len(allerr), 'median_abs_ms': round(float(np.median(np.abs(allerr))), 1),
                          'pct_within_60ms': round(float(np.mean(np.abs(allerr) <= 60) * 100), 1)}

# ------------------------------------------------------------------ speaker similarity
if 'spk' not in SKIP:
    from resemblyzer import VoiceEncoder, preprocess_wav
    enc = VoiceEncoder(device='cpu', verbose=False)
    O16 = librosa.resample(O, orig_sr=sr, target_sr=16000).astype(np.float32)
    ref_y, ref_sr = sf.read(SP + '/work/voices/V3_温柔御姐.wav', dtype='float32')
    ref = enc.embed_utterance(preprocess_wav(librosa.resample(ref_y, orig_sr=ref_sr, target_sr=16000), source_sr=16000))
    cos = lambda u, v: float(np.dot(u, v) / np.linalg.norm(u) / np.linalg.norm(v))
    R_['spk'] = {}
    for sec, a, b in SECS + [('chorusA sample window', 0.0, 12.6), ('verse1 sample window', 13.5, 19.9)]:
        e = enc.embed_utterance(preprocess_wav(O16[int(a * 16000):int(b * 16000)], source_sr=16000))
        R_['spk'][sec] = round(cos(e, ref), 3)

# ------------------------------------------------------------------ ASR (Chinese lines)
if 'asr' not in SKIP:
    from faster_whisper import WhisperModel
    from pypinyin import lazy_pinyin
    m = WhisperModel(SP + '/models/fw-large-v3', device='cpu', compute_type='int8', cpu_threads=3)
    T2S = str.maketrans('雲藍觀測習總類調查令雲端鬆緩還淸請領這無們質們幾開門們說話嗎嗎們來頭還樣夢這', '云蓝观测习总类调查令云端松缓还清请领这无们质们几开门们说话吗吗们来头还样梦这')
    def norm(h): return ''.join(ch for ch in h.translate(T2S) if '一' <= ch <= '鿿')
    def ed(h, r):
        d = np.arange(len(r) + 1)
        for i, c in enumerate(h, 1):
            nd = d.copy(); nd[0] = i
            for j, rc in enumerate(r, 1): nd[j] = min(d[j] + 1, nd[j - 1] + 1, d[j - 1] + (c != rc))
            d = nd
        return int(d[-1])
    R_['asr'] = []
    O16 = librosa.resample(O, orig_sr=sr, target_sr=16000).astype(np.float32)
    for name, a, b in PH:
        ref = re.sub(r'[^一-鿿]', '', name)
        if not ref or name == '哦': continue
        x = O16[int(max(0, a - 0.15) * 16000):int((b + 0.15) * 16000)]
        segs, _ = m.transcribe(x, language='zh', beam_size=5, vad_filter=False, condition_on_previous_text=False,
                               temperature=0.0, without_timestamps=True)
        h = norm(''.join(s.text for s in segs))
        acc = 1 - ed(h, ref) / len(ref)
        pacc = 1 - ed(lazy_pinyin(h), lazy_pinyin(ref)) / len(ref)
        R_['asr'].append({'phrase': ref, 'hyp': h, 'char_acc': round(max(0.0, acc), 2), 'pinyin_acc': round(max(0.0, pacc), 2)})
        print('asr', ref, '->', h, round(acc, 2), flush=True)

# ------------------------------------------------------------------ mix: clipping + loudness per section
import pyloudnorm as pyln
M, msr = sf.read(args.mix, dtype='float64', always_2d=True)
OM, _ = sf.read(SP + '/work/audio/orig.wav', dtype='float64', always_2d=True)
inst_info = sf.info(SP + '/work/stems/instrumental.wav')
meter = pyln.Meter(msr)
R_['mix'] = {'sr': msr, 'channels': M.shape[1], 'frames': len(M), 'inst_frames': inst_info.frames,
             'peak': round(float(np.abs(M).max()), 4), 'n_clipped': int((np.abs(M) >= 0.999).sum()),
             'lufs': round(float(meter.integrated_loudness(M)), 2), 'lufs_orig': round(float(meter.integrated_loudness(OM[:len(M)])), 2)}
ovs = sf.read(SP + '/work/stems/vocals.wav', dtype='float64', always_2d=True)[0]
R_['mix']['sections'] = {}
for sec, a, b in SECS:
    i0, i1 = int(a * msr), int(b * msr)
    lv = lambda x: round(float(meter.integrated_loudness(x[i0:i1])), 1)
    ours_v = np.stack([O[i0:i1], O[i0:i1]], 1)
    R_['mix']['sections'][sec] = {'mix_lufs': lv(M), 'orig_mix_lufs': lv(OM),
                                  'vocal_dry_lufs': round(float(meter.integrated_loudness(ours_v)), 1), 'orig_vocal_lufs': lv(ovs)}
json.dump(R_, open(args.out, 'w'), ensure_ascii=False, indent=1)
print('wrote', args.out)
