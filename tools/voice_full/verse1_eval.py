"""Verse 1 only: for each segment-A take, CTC-align the whole verse (18 syllables) in one pass (take time = song - 12.6
+ lag search), then per-phrase ASR (faster-whisper) in windows built from those onsets.  Writes cover2/eval_v1_<take>.json
usage: verse1_eval.py A1 A2 A3"""
import sys, json, re, numpy as np, soundfile as sf, librosa
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
C = SP + '/work/full/cover2'
SEG0 = 12.6
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
sy = [s for s in L['sections'] if s['sec'] == 'verse1'][0]['syllables']
text = ''.join(x['text'] for x in sy); tab = [x['start'] for x in sy]
PH = [(0, 2), (2, 8), (8, 12), (12, 18)]
import onnxruntime, ctc_forced_aligner as cfa
from pypinyin import lazy_pinyin
sess = onnxruntime.InferenceSession(SP + '/models/ctc_aligner.onnx', providers=['CPUExecutionProvider']); tok = cfa.Tokenizer()
def align(y16, a, b, units):
    em, stride = cfa.generate_emissions(sess, y16[int(a * 16000):int(b * 16000)], batch_size=1)
    ts, tx = [], []
    for u in units:
        r = re.sub(r"[^a-z]", '', ' '.join(lazy_pinyin(u)).lower()); ts += ['<star>', ' '.join(list(r))]; tx += ['<star>', u]
    sg, sc, blank = cfa.get_alignments(em, ts, tok); spans = cfa.get_spans(ts, sg, blank)
    return [(a + r['start'], a + r['end'], r['score']) for r in cfa.postprocess_results(tx, spans, stride, sc)]
from faster_whisper import WhisperModel
m = WhisperModel(SP + '/models/fw-large-v3', device='cpu', compute_type='int8', cpu_threads=4)
T2S = str.maketrans('雲藍觀測習總類調查令端說話來頭樣夢', '云蓝观测习总类调查令端说话来头样梦')
def norm(h): return ''.join(ch for ch in h.translate(T2S) if '一' <= ch <= '鿿')
def ed(h, r):
    d = np.arange(len(r) + 1)
    for i, c in enumerate(h, 1):
        nd = d.copy(); nd[0] = i
        for j, rc in enumerate(r, 1): nd[j] = min(d[j] + 1, nd[j - 1] + 1, d[j - 1] + (c != rc))
        d = nd
    return int(d[-1])
def asr(y16, a, b):
    segs, _ = m.transcribe(y16[int(max(0, a) * 16000):int(b * 16000)], language='zh', beam_size=5, vad_filter=False,
                           condition_on_previous_text=False, temperature=0.0, without_timestamps=True)
    return norm(''.join(s.text for s in segs))
for t in sys.argv[1:]:
    y, sr = sf.read(f'{C}/sep_{t}/vocals.wav', dtype='float32', always_2d=True); y16 = librosa.resample(y.mean(1), orig_sr=sr, target_sr=16000)
    whole = asr(y16, 0.6, 8.4)
    got = align(y16, 0.6, 8.4, list(text))
    on = [g[0] for g in got]
    rows = []
    for a, b in PH:
        ref = text[a:b]
        wa = on[a] - 0.2; wb = (on[b] - 0.1) if b < len(on) else on[-1] + 0.9
        h = asr(y16, wa, wb)
        rows.append({'text': ref, 'take_on': [round(x, 3) for x in on[a:b]], 'table': tab[a:b], 'hyp': h,
                     'acc': round(max(0.0, 1 - ed(h, ref) / len(ref)), 2),
                     'pacc': round(max(0.0, 1 - ed(lazy_pinyin(h), lazy_pinyin(ref)) / len(ref)), 2),
                     'offs': [round(o - (tt - SEG0), 3) for o, tt in zip(on[a:b], tab[a:b])]})
        print(t, ref, '->', h, rows[-1]['acc'], rows[-1]['pacc'], 'offs', rows[-1]['offs'], flush=True)
    print(t, 'WHOLE:', whole, flush=True)
    json.dump({'take': t, 'whole': whole, 'lines': rows}, open(f'{C}/eval_v1_{t}.json', 'w'), ensure_ascii=False, indent=1)
