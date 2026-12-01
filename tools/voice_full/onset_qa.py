"""CTC onset error of OUR lyrics vs lyrics_full.json, per section (same MMS aligner as the syllable table).
usage: onset_qa.py VOCAL.wav OUT.json"""
import sys, re, json, numpy as np, soundfile as sf, librosa, onnxruntime
import ctc_forced_aligner as cfa
from pypinyin import lazy_pinyin
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
S = {s['sec']: s['syllables'] for s in L['sections']}
y, sr = sf.read(sys.argv[1], dtype='float32', always_2d=True); y16 = librosa.resample(y.mean(1), orig_sr=sr, target_sr=16000)
sess = onnxruntime.InferenceSession(SP + '/models/ctc_aligner.onnx', providers=['CPUExecutionProvider']); tok = cfa.Tokenizer()
def align(a, b, units, lang):
    em, stride = cfa.generate_emissions(sess, y16[int(a * 16000):int(b * 16000)], batch_size=1)
    ts, tx = [], []
    for u in units:
        r = ' '.join(lazy_pinyin(u)) if lang == 'chi' else u
        r = re.sub(r"[^a-z' ]", '', r.lower()).replace(' ', '')
        ts += ['<star>', ' '.join(list(r)) if r else 'a']; tx += ['<star>', u]
    seg, sc, blank = cfa.get_alignments(em, ts, tok); spans = cfa.get_spans(ts, seg, blank)
    return [(a + r['start'], r['score']) for r in cfa.postprocess_results(tx, spans, stride, sc)]
ON = [('chorusA', 0.0, 12.9), ('verse1', 13.0, 19.95), ('verse2', 19.95, 23.72), ('verse3', 23.6, 26.6), ('pre1', 26.6, 35.95),
      ('pre1b', 35.9, 38.4), ('chorusB', 39.0, 51.9), ('post', 53.2, 58.3), ('bridge1', 59.15, 65.95), ('bridge2', 65.85, 72.3),
      ('pre2', 72.6, 83.6), ('chorusC', 84.2, 97.5), ('chorusD', 97.3, 109.4)]
R = {}; allerr = []
import os
SECS = [x for x in os.environ.get("ONSET_SECS", "").split(",") if x]
for sec, a, b in ON:
    if SECS and sec not in SECS: continue
    sy = S[sec]; units = [x['text'] for x in sy]; lang = 'jpn' if re.search('[a-z]', units[0]) else 'chi'
    # windows of <= 12 syllables (the aligner's C extension corrupts memory on long fast sections)
    got = []
    for k0 in range(0, len(units), 12):
        k1 = min(len(units), k0 + 12)
        wa = max(a, sy[k0]['start'] - 0.3) if k0 > 0 else a
        wb = min(b, sy[k1]['start'] - 0.02) if k1 < len(units) else b
        got += align(wa, wb, units[k0:k1], lang)
    err = np.array([(g[0] - x['start']) * 1000 for g, x in zip(got, sy)]); allerr += list(err)
    R[sec] = {'n': len(err), 'median_abs_ms': round(float(np.median(np.abs(err))), 1), 'mean_signed_ms': round(float(err.mean()), 1),
              'pct_within_60ms': round(float(np.mean(np.abs(err) <= 60) * 100), 1),
              'worst': sorted([(u, round(x['start'], 2), int(e)) for u, x, e in zip(units, sy, err)], key=lambda t: -abs(t[2]))[:4],
              'per_syllable': ' '.join(f'{u}{e:+.0f}' for u, e in zip(units, err))}
    print(sec, R[sec]['median_abs_ms'], R[sec]['pct_within_60ms'], R[sec]['worst'], flush=True)
allerr = np.array(allerr)
R['all'] = {'n': len(allerr), 'median_abs_ms': round(float(np.median(np.abs(allerr))), 1), 'pct_within_60ms': round(float(np.mean(np.abs(allerr) <= 60) * 100), 1)}
print('all', R['all'])
json.dump(R, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
