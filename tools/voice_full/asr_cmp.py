"""Per-phrase ASR (faster-whisper large-v3, zh) for several vocal files; one model load.
usage: asr_cmp.py OUT.json name=file.wav ..."""
import sys, json, re, numpy as np, soundfile as sf, librosa
from faster_whisper import WhisperModel
from pypinyin import lazy_pinyin
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
PH = [('叮咚', 13.62, 14.20), ('收到云端指令', 15.00, 16.35), ('下凡蓝星', 17.22, 18.20), ('观测凡人习性', 18.28, 19.88),
      ('惺忪惺忪', 20.08, 21.15), ('缓存还未清零', 21.50, 23.70), ('收起光环', 23.66, 24.77), ('开始微服私行', 24.74, 26.40),
      ('这无中生有的本领', 26.74, 29.35), ('和那呼风唤雨的神情', 29.62, 32.88), ('这开天辟地的行径', 33.06, 35.90),
      ('似曾相识难道说', 35.98, 38.20), ('说白了', 58.45, 59.25),
      ('咖啡熬夜提示词', 59.25, 61.53), ('它们本质上就是', 61.50, 62.48), ('仙丹修仙造物诗', 62.48, 64.62), ('无论装得多务实', 64.70, 65.90),
      ('人类就是喜欢装模作样', 65.88, 67.12), ('大模大样装得像模像样', 67.10, 68.72), ('觉得神明多高尚', 68.70, 69.64),
      ('觉得自己多平常', 69.62, 70.33), ('到头来还不是一模一样', 70.30, 72.08),
      ('这无中生有的本领', 72.74, 74.74), ('和那呼风唤雨的神情', 74.72, 78.30), ('这开天辟地的行径', 78.30, 81.10), ('似曾相识', 81.08, 83.45)]
T2S = str.maketrans('雲藍觀測習總類調查令端鬆緩還淸請領這無們質幾開門說話嗎來頭樣夢術喚數憲裝麼對壇彈單', '云蓝观测习总类调查令端松缓还清请领这无们质几开门说话吗来头样梦术唤数宪装么对坛弹单')
def norm(h): return ''.join(ch for ch in h.translate(T2S) if '一' <= ch <= '鿿')
def ed(h, r):
    d = np.arange(len(r) + 1)
    for i, c in enumerate(h, 1):
        nd = d.copy(); nd[0] = i
        for j, rc in enumerate(r, 1): nd[j] = min(d[j] + 1, nd[j - 1] + 1, d[j - 1] + (c != rc))
        d = nd
    return int(d[-1])
import os
RG = [tuple(map(float, r.split('-'))) for r in os.environ.get('ASR_RANGES', '').split(',') if r]
if RG: PH = [p for p in PH if any(lo <= p[1] < hi for lo, hi in RG)]
m = WhisperModel(SP + '/models/fw-large-v3', device='cpu', compute_type='int8', cpu_threads=4)
res = {}
files = [a.split('=', 1) for a in sys.argv[2:]]
for name, p in files:
    y, sr = sf.read(p, dtype='float32', always_2d=True); y = librosa.resample(y.mean(1), orig_sr=sr, target_sr=16000)
    rows = []
    for ref, a, b in PH:
        x = y[int(max(0, a - 0.15) * 16000):int((b + 0.15) * 16000)]
        segs, _ = m.transcribe(x, language='zh', beam_size=5, vad_filter=False, condition_on_previous_text=False, temperature=0.0, without_timestamps=True)
        h = norm(''.join(s.text for s in segs))
        acc = max(0.0, 1 - ed(h, ref) / len(ref)); pacc = max(0.0, 1 - ed(lazy_pinyin(h), lazy_pinyin(ref)) / len(ref))
        rows.append({'phrase': ref, 'a': a, 'hyp': h, 'char_acc': round(acc, 2), 'pinyin_acc': round(pacc, 2)})
        print(name, ref, '->', h, round(acc, 2), round(pacc, 2), flush=True)
    res[name] = rows
    json.dump(res, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
