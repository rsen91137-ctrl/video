"""Resemblyzer cosine similarity to the V3 reference per section for several vocal files.
usage: spk_cmp.py OUT.json name=file.wav ..."""
import sys, json, numpy as np, soundfile as sf, librosa
from resemblyzer import VoiceEncoder, preprocess_wav
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
SECS = [('chorusA', 0.0, 12.6), ('verse1', 13.5, 19.9), ('verse2+3', 20.0, 26.45), ('pre1', 26.7, 35.95), ('pre1b', 35.95, 39.2),
        ('chorusB', 39.15, 51.8), ('post', 53.3, 58.1), ('bridge1', 59.2, 65.95), ('bridge2', 65.85, 72.1), ('pre2', 72.7, 83.5),
        ('chorusC', 84.25, 97.4), ('chorusD', 97.3, 109.3), ('outro tags', 115.3, 129.5)]
enc = VoiceEncoder(device='cpu', verbose=False)
ry, rsr = sf.read(SP + '/work/voices/V3_温柔御姐.wav', dtype='float32')
ref = enc.embed_utterance(preprocess_wav(librosa.resample(ry, orig_sr=rsr, target_sr=16000), source_sr=16000))
cos = lambda u, v: float(np.dot(u, v) / np.linalg.norm(u) / np.linalg.norm(v))
res = {}
for arg in sys.argv[2:]:
    name, p = arg.split('=', 1)
    y, sr = sf.read(p, dtype='float32', always_2d=True); y = librosa.resample(y.mean(1), orig_sr=sr, target_sr=16000)
    if name.startswith('outro'): pass
    r = {}
    for sec, a, b in SECS:
        seg = y[int(a * 16000):int(b * 16000)]
        if sec == 'outro tags':
            seg = np.concatenate([y[int(x * 16000):int(z * 16000)] for x, z in ((115.4, 117.95), (120.95, 122.85), (124.55, 126.4), (127.65, 129.45))])
        r[sec] = round(cos(enc.embed_utterance(preprocess_wav(seg, source_sr=16000)), ref), 3)
    res[name] = r
    print(name, ' '.join(f'{k}:{v}' for k, v in r.items()), flush=True)
json.dump(res, open(sys.argv[1], 'w'), indent=1)
