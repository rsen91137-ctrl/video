"""Whisper (faster-whisper large-v3, int8) transcriptions of windows. usage: whisper_win.py LANG path a-b [a-b ...]"""
import sys, subprocess, numpy as np
from faster_whisper import WhisperModel
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
lang, p = sys.argv[1], sys.argv[2]
m = WhisperModel(SP + '/models/fw-large-v3', device='cpu', compute_type='int8', cpu_threads=3)
for w in sys.argv[3:]:
    a, b = map(float, w.split('-'))
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-t', str(b - a), '-i', p, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32)
    for temp in (0.0,):
        segs, _ = m.transcribe(x, language=lang, beam_size=5, vad_filter=False, condition_on_previous_text=False, temperature=temp, without_timestamps=True)
        print(w, '|', ''.join(s.text for s in segs), flush=True)
