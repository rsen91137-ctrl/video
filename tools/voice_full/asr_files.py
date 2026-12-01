"""Whisper (zh) on whole files: prints hypothesis per file. usage: asr_files.py f1.wav f2.wav ..."""
import sys, subprocess, numpy as np
from faster_whisper import WhisperModel
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
m = WhisperModel(SP + '/models/fw-large-v3', device='cpu', compute_type='int8', cpu_threads=4)
for p in sys.argv[1:]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32)
    segs, _ = m.transcribe(x, language='zh', beam_size=5, vad_filter=False, condition_on_previous_text=False, temperature=0.0, without_timestamps=True)
    print(p.split('/')[-1], '|', ''.join(s.text for s in segs), flush=True)
