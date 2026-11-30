"""Transcribe fixed time chunks of a 16 kHz mono wav with faster-whisper (no temperature fallback)."""
import sys, json
import soundfile as sf, numpy as np
from faster_whisper import WhisperModel

model_dir, wav, out_json = sys.argv[1], sys.argv[2], sys.argv[3]
chunks = json.loads(sys.argv[4])  # [[start, end, lang, prompt?], ...]
model = WhisperModel(model_dir, device="cpu", compute_type="int8", cpu_threads=4)
audio, sr = sf.read(wav, dtype="float32")
assert sr == 16000
res = []
for ch in chunks:
    a, b, lang = ch[:3]
    prompt = ch[3] if len(ch) > 3 else None
    seg_audio = audio[int(a * sr):int(b * sr)]
    segs, info = model.transcribe(
        seg_audio, language=lang, word_timestamps=True, vad_filter=False, beam_size=5,
        temperature=0.0, condition_on_previous_text=False, initial_prompt=prompt, compression_ratio_threshold=None,
        log_prob_threshold=None, no_speech_threshold=None, no_repeat_ngram_size=4,
    )
    text, words = "", []
    for s in segs:
        text += s.text
        for w in (s.words or []):
            words.append({"w": w.word, "s": round(a + w.start, 2), "e": round(a + w.end, 2), "p": round(w.probability, 2)})
    res.append({"start": a, "end": b, "lang": lang, "text": text, "words": words})
    print(f"[{a:6.1f}-{b:6.1f}] ({lang}) {text}", flush=True)
json.dump(res, open(out_json, "w"), ensure_ascii=False, indent=1)
