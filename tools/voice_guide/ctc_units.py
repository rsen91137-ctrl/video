"""CTC forced alignment (same MMS aligner as the syllable table) of lyric units in a window of a wav.
usage: ctc_units.py WAV T0 T1 "UNITS" [--sec SECTION] [--t0file 0]
  UNITS: romaji separated by spaces, or a Chinese string (one char per unit)
  --sec: compare with the table section (prints error ms per unit, needs same count)
Prints unit start-end (file time + t0file = song time) and score."""
import sys, re, json, argparse
import numpy as np, soundfile as sf, librosa, onnxruntime
import ctc_forced_aligner as cfa
from pypinyin import lazy_pinyin
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
ap = argparse.ArgumentParser(); ap.add_argument('wav'); ap.add_argument('t0', type=float); ap.add_argument('t1', type=float)
ap.add_argument('units'); ap.add_argument('--sec', default=''); ap.add_argument('--t0file', type=float, default=0.0)
ap.add_argument('--json', default='')
a = ap.parse_args()
lang = 'jpn' if re.search(r'[a-z]', a.units) else 'chi'
units = a.units.split() if lang == 'jpn' else [c for c in a.units if not c.isspace()]
info = sf.info(a.wav)
with sf.SoundFile(a.wav) as f:
    s0 = max(0, int((a.t0 - a.t0file) * info.samplerate)); f.seek(s0)
    y = f.read(int((a.t1 - a.t0) * info.samplerate), dtype='float32', always_2d=True).mean(1)
y16 = librosa.resample(y, orig_sr=info.samplerate, target_sr=16000)
sess = onnxruntime.InferenceSession(SP + '/models/ctc_aligner.onnx', providers=['CPUExecutionProvider'])
tok = cfa.Tokenizer()
em, stride = cfa.generate_emissions(sess, y16, batch_size=1)
ts, tx = [], []
for u in units:
    r = ' '.join(lazy_pinyin(u)) if lang == 'chi' else u
    r = re.sub(r"[^a-z' ]", '', r.lower()).replace(' ', '')
    ts += ['<star>', ' '.join(list(r)) if r else 'a']; tx += ['<star>', u]
seg, sc, blank = cfa.get_alignments(em, ts, tok)
spans = cfa.get_spans(ts, seg, blank)
res = cfa.postprocess_results(tx, spans, stride, sc)
base = s0 / info.samplerate + a.t0file
out = [(u, base + r['start'], base + r['end'], r['score']) for u, r in zip(units, res)]
tab = None
if a.sec:
    tab = [s for s in json.load(open(SP + '/work/orig_syllables_fixed.json')) if s['sec'] == a.sec]
    assert len(tab) == len(units), (len(tab), len(units))
errs = []
for i, (u, st, en, scv) in enumerate(out):
    e = '' if tab is None else ' err %+5.0f ms (tab %.2f)' % ((st - tab[i]['start']) * 1000, tab[i]['start'])
    if tab is not None: errs.append((st - tab[i]['start']) * 1000)
    print('%-3s %6.3f-%6.3f sc %5.1f%s' % (u, st, en, scv, e))
if errs:
    e = np.array(errs); print('median abs %.0f ms, mean %.0f ms, max abs %.0f' % (np.median(np.abs(e)), e.mean(), np.abs(e).max()))
if a.json:
    json.dump([{'u': u, 'start': st, 'end': en, 'score': scv} for u, st, en, scv in out], open(a.json, 'w'), ensure_ascii=False)
