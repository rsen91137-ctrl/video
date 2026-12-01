"""ASR (faster-whisper large-v3, int8 CPU) of song windows of several vocals, with pinyin syllable error vs our lyrics.
usage: asr_cmp.py LABEL=path[@t0file] ..."""
import sys, re
import numpy as np, soundfile as sf, librosa
from faster_whisper import WhisperModel
from pypinyin import lazy_pinyin
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
asr = WhisperModel(SP + '/models/fw-large-v3', device='cpu', compute_type='int8', cpu_threads=4)
WIN = [('verse', 13.4, 20.0, 'zh', '叮咚收到云端指令下凡蓝星观测凡人习性'), ('chorus', 0.0, 12.8, 'ja', None)]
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
    for name, a, b, lang, ref in WIN:
        seg = librosa.resample(y[int(a * sr):int(b * sr)], orig_sr=sr, target_sr=16000)
        segs, _ = asr.transcribe(seg, language=lang, beam_size=5, vad_filter=False, condition_on_previous_text=False,
                                 initial_prompt=None)
        txt = ''.join(s.text for s in segs).strip()
        msg = ''
        if ref:
            hp = [x for x in lazy_pinyin(re.sub(r'[^一-鿿]', '', txt))]; rp = lazy_pinyin(ref)
            msg = ' | pinyin err %.2f (%d/%d)' % (lev(hp, rp) / len(rp), lev(hp, rp), len(rp))
        print('%-8s %-6s %s%s' % (lab, name, txt, msg), flush=True)
