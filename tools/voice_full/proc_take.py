"""Evaluate one music-cover take: local vocal separation (htdemucs_ft), coarse offset vs the original segment,
per-line CTC onsets (our lyrics) and per-line ASR (faster-whisper large-v3).
usage: proc_take.py NAME   (cover2/cov_NAME.wav; segment letter = NAME[0])"""
import sys, os, json, re, subprocess, numpy as np, soundfile as sf, librosa
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
C = SP + '/work/full/cover2'
name = sys.argv[1]; seg = name[0]
SEG0 = {'A': 12.6, 'B': 58.1, 'C': 58.1}[seg]
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
S = {s['sec']: s['syllables'] for s in L['sections']}
def rng(sec, a, b): return [x['start'] for x in S[sec][a:b]], ''.join(x['text'] for x in S[sec][a:b])
LINES = {
 'A': [('verse1', 0, 2), ('verse1', 2, 8), ('verse1', 8, 12), ('verse1', 12, 18), ('verse2', 0, 4), ('verse2', 4, 10),
       ('verse3', 0, 4), ('verse3', 4, 10), ('pre1', 0, 8), ('pre1', 8, 17), ('pre1', 17, 25), ('pre1b', 0, 7)],
 'B': [('pick', 0, 3), ('bridge1', 0, 7), ('bridge1', 7, 14), ('bridge1', 14, 21), ('bridge1', 21, 28), ('bridge2', 0, 10),
       ('bridge2', 10, 20), ('bridge2', 20, 27), ('bridge2', 27, 34), ('bridge2', 34, 45), ('pre2', 0, 8), ('pre2', 8, 17),
       ('pre2', 17, 25), ('pre2', 25, 29)],
 'C': [('pick', 0, 3), ('bridge1', 0, 7), ('bridge1', 7, 14), ('bridge1', 14, 21), ('bridge1', 21, 28), ('bridge2', 0, 10)]}
S['pick'] = [{'text': '说', 'start': 58.70}, {'text': '白', 'start': 58.92}, {'text': '了', 'start': 59.14}]
# ---------------------------------------------------------------- separation
sep = f'{C}/sep_{name}'
if not os.path.exists(sep + '/vocals.wav'):
    # the MiniMax wav header is not readable by libsndfile: decode with ffmpeg
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{C}/cov_{name}.wav', '-ar', '44100', '-ac', '2', '-c:a', 'pcm_f32le',
                    f'{C}/cov_{name}_44k.wav'], check=True)
    subprocess.run([SP + '/venv/bin/python', '-I', SP + '/scripts/separate.py', SP + '/models/htdemucs_ft', f'{C}/cov_{name}_44k.wav', sep],
                   check=True, capture_output=True)
v, sr = sf.read(sep + '/vocals.wav', dtype='float32', always_2d=True); v = v.mean(1)
# ---------------------------------------------------------------- coarse offset vs the original vocal stem
o, _ = sf.read(SP + '/work/stems/vocals.wav', dtype='float32', always_2d=True); o = o.mean(1)
segdur = {'A': 26.6, 'B': 26.2, 'C': 9.15}[seg]
os_ = o[int(SEG0 * sr):int((SEG0 + segdur) * sr)]
def env(x):
    h = int(0.01 * sr); n = len(x) // h; return np.log(np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-4)
eo, ev = env(os_), env(v)
z = lambda a: (a - a.mean()) / (a.std() + 1e-9)
best = None
for lag in range(-200, 201):
    a0, b0 = max(0, -lag), min(len(eo), len(ev) - lag)
    if b0 - a0 < 500: continue
    c = np.mean(z(eo[a0:b0]) * z(ev[a0 + lag:b0 + lag]))
    if best is None or c > best[1]: best = (lag, c)
lag = best[0] / 100.0
# ---------------------------------------------------------------- per line: CTC onsets + ASR
import onnxruntime, ctc_forced_aligner as cfa
from pypinyin import lazy_pinyin
sess = onnxruntime.InferenceSession(SP + '/models/ctc_aligner.onnx', providers=['CPUExecutionProvider']); tok = cfa.Tokenizer()
v16 = librosa.resample(v, orig_sr=sr, target_sr=16000)
def align(a, b, units):
    em, stride = cfa.generate_emissions(sess, v16[int(a * 16000):int(b * 16000)], batch_size=1)
    ts, tx = [], []
    for u in units:
        r = re.sub(r"[^a-z]", '', ' '.join(lazy_pinyin(u)).lower())
        ts += ['<star>', ' '.join(list(r)) if r else 'a']; tx += ['<star>', u]
    sg, sc, blank = cfa.get_alignments(em, ts, tok); spans = cfa.get_spans(ts, sg, blank)
    return [(a + r['start'], a + r['end'], r['score']) for r in cfa.postprocess_results(tx, spans, stride, sc)]
rows = []
for sec, a, b in LINES[seg]:
    st, txt = rng(sec, a, b)
    nxt = [x['start'] for s_ in ('verse1', 'verse2', 'verse3', 'pre1', 'pre1b', 'pick', 'bridge1', 'bridge2', 'pre2', 'chorusB', 'chorusC') for x in S[s_]]
    later = sorted(t for t in nxt if t > st[-1] + 0.01)
    end_song = min(st[-1] + 1.2, later[0] if later else st[-1] + 1.2)
    wa, wb = max(0.0, st[0] - SEG0 + lag - 0.35), min(len(v) / sr, end_song - SEG0 + lag + 0.35)
    got = align(wa, wb, list(txt))
    rows.append({'sec': sec, 'idx': [a, b], 'text': txt, 'table': st, 'take_on': [round(g[0], 3) for g in got],
                 'take_end': round(got[-1][1], 3), 'score': round(float(np.mean([g[2] for g in got])), 2),
                 'win': [round(wa, 2), round(wb, 2)]})
from faster_whisper import WhisperModel
m = WhisperModel(SP + '/models/fw-large-v3', device='cpu', compute_type='int8', cpu_threads=4)
T2S = str.maketrans('雲藍觀測習總類調查令端鬆緩還淸請領這無們質幾開門說話嗎來頭樣夢術喚數憲裝麼對壇彈單實務詞', '云蓝观测习总类调查令端松缓还清请领这无们质几开门说话吗来头样梦术唤数宪装么对坛弹单实务词')
def norm(h): return ''.join(ch for ch in h.translate(T2S) if '一' <= ch <= '鿿')
def ed(h, r):
    d = np.arange(len(r) + 1)
    for i, c in enumerate(h, 1):
        nd = d.copy(); nd[0] = i
        for j, rc in enumerate(r, 1): nd[j] = min(d[j] + 1, nd[j - 1] + 1, d[j - 1] + (c != rc))
        d = nd
    return int(d[-1])
for r in rows:
    a = max(0, r['take_on'][0] - 0.25); b = r['take_end'] + 0.35
    x = v16[int(a * 16000):int(b * 16000)]
    segs, _ = m.transcribe(x, language='zh', beam_size=5, vad_filter=False, condition_on_previous_text=False, temperature=0.0, without_timestamps=True)
    h = norm(''.join(s_.text for s_ in segs)); ref = r['text']
    r['hyp'] = h; r['acc'] = round(max(0.0, 1 - ed(h, ref) / len(ref)), 2)
    r['pacc'] = round(max(0.0, 1 - ed(lazy_pinyin(h), lazy_pinyin(ref)) / len(ref)), 2)
    print(name, ref, '->', h, r['acc'], r['pacc'], 'offs', round(r['take_on'][0] - (r['table'][0] - SEG0) , 2), flush=True)
json.dump({'name': name, 'seg0': SEG0, 'lag': lag, 'lag_corr': round(float(best[1]), 3), 'lines': rows},
          open(f'{C}/eval_{name}.json', 'w'), ensure_ascii=False, indent=1)
print('lag', lag, 'corr', round(float(best[1]), 3))
