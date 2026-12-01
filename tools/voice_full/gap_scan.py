"""List stretches where the original vocal stem has energy but no lyric syllable is sung (table + outro tags)."""
import json, numpy as np, soundfile as sf
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
spans = []
for s in L['sections']:
    sy = s['syllables']
    for i, x in enumerate(sy):
        nxt = sy[i + 1]['start'] if i + 1 < len(sy) else x['start'] + 0.6
        spans.append((x['start'] - 0.12, min(nxt, x['start'] + 0.9)))
spans += [(58.45, 59.3), (38.55, 39.15), (115.4, 117.95), (120.95, 122.85), (124.55, 126.4), (127.65, 129.45)]
y, sr = sf.read(SP + '/work/stems/vocals.wav', dtype='float32', always_2d=True); y = y.mean(1)
H = int(0.05 * sr); n = len(y) // H
e = 20 * np.log10(np.sqrt((y[:n * H].reshape(n, H) ** 2).mean(1)) + 1e-9)
t = np.arange(n) * 0.05
cov = np.zeros(n, bool)
for a, b in spans: cov |= (t >= a) & (t < b)
act = (e > -40) & ~cov
i = 0
while i < n:
    if act[i]:
        j = i
        while j < n and act[j]: j += 1
        if (j - i) * 0.05 >= 0.3:
            print(f'{t[i]:7.2f}-{t[j-1]+0.05:7.2f}  {(j-i)*0.05:4.2f}s  max {e[i:j].max():5.1f} dB  mean {e[i:j].mean():5.1f}')
        i = j
    else: i += 1
