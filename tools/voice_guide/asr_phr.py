"""Per-phrase ASR (faster-whisper large-v3) of the verse phrases; usage: asr_phr.py LABEL=path ..."""
import sys, re
import numpy as np, soundfile as sf, librosa
from faster_whisper import WhisperModel
from pypinyin import lazy_pinyin
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
asr = WhisperModel(SP + '/models/fw-large-v3', device='cpu', compute_type='int8', cpu_threads=4)
PH = [(13.45, 14.35, '叮咚'), (14.85, 16.5, '收到云端指令'), (17.1, 18.3, '下凡蓝星'), (18.2, 20.0, '观测凡人习性')]
def lev(a, b):
    d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        p, d[0] = d[0], i
        for j in range(1, len(b) + 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] != b[j - 1]))
    return d[len(b)]
for arg in sys.argv[1:]:
    lab, p = arg.split('=', 1)
    y, sr = sf.read(p, dtype='float32', always_2d=True); y = y.mean(1)
    out, E, T = [], 0, 0
    for a, b, ref in PH:
        seg = librosa.resample(y[int(a * sr):int(b * sr)], orig_sr=sr, target_sr=16000)
        seg = np.concatenate([np.zeros(8000, np.float32), seg, np.zeros(8000, np.float32)])
        segs, _ = asr.transcribe(seg, language='zh', beam_size=5, vad_filter=False, condition_on_previous_text=False)
        txt = re.sub(r'[^一-鿿]', '', ''.join(s.text for s in segs))
        e = lev(lazy_pinyin(txt), lazy_pinyin(ref)); E += e; T += len(ref)
        out.append('%s[%s]' % (txt or '-', e))
    print('%-8s %s  | total pinyin err %d/%d' % (lab, ' '.join(out), E, T), flush=True)
