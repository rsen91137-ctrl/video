import json, re, numpy as np
V='/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad/work/full/voice'
on=json.load(open(V+'/qa_onset.json')); qm=json.load(open(V+'/qa_main.json')); sp=json.load(open(V+'/spk_final.json')); asr=json.load(open(V+'/asr_final.json'))
L=json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
print('### Onsets (CTC on our vocal, our lyrics vs lyrics_full.json)\n\n| section | n | median abs err (ms) | within 60 ms | worst |\n|---|---|---|---|---|')
for k,v in on.items():
    if k=='all': continue
    w=', '.join(f'{u}@{t}:{e:+d}' for u,t,e in v['worst'][:3])
    print(f"| {k} | {v['n']} | {v['median_abs_ms']:.0f} | {v['pct_within_60ms']:.0f}% | {w} |")
print(f"| **all** | {on['all']['n']} | **{on['all']['median_abs_ms']:.0f}** | {on['all']['pct_within_60ms']:.0f}% | |\n")
print('### Speaker similarity to V3 (resemblyzer cosine, section windows)\n\n| section | ours | original singer (calibration) |\n|---|---|---|')
for k in sp['final']: print(f"| {k} | {sp['final'][k]:.3f} | {sp['orig'][k]:.3f} |")
print('\n### ASR per Chinese phrase (faster-whisper large-v3, zh, phrase window +-0.15 s)\n\n| phrase (start s) | ours: hypothesis | char acc | pinyin acc | original singer vs its own lyrics |\n|---|---|---|---|---|')
allsy=[(x['text'],x['orig'],x['start']) for s in L['sections'] for x in s['syllables']]
def ed(h, r):
    d = np.arange(len(r) + 1)
    for i, c in enumerate(h, 1):
        nd = d.copy(); nd[0] = i
        for j, rc in enumerate(r, 1): nd[j] = min(d[j] + 1, nd[j - 1] + 1, d[j - 1] + (c != rc))
        d = nd
    return int(d[-1])
for f,o in zip(asr['final'],asr['orig']):
    a=f['a']; ref=f['phrase']
    if ref=='说白了': ot='说白了'
    else:
        cand=[x for x in allsy if x[2] >= a-0.15 and x[0] in ref]
        ot=''.join(x[1] for x in cand[:len(ref)])
    oacc=max(0.0,1-ed(o['hyp'],ot)/max(1,len(ot)))
    flag='' if f['char_acc']>=0.6 else ' ✗'
    print(f"| {ref} ({a:.2f}) | {f['hyp'] or '(empty)'} | {f['char_acc']:.2f}{flag} | {f['pinyin_acc']:.2f} | {oacc:.2f}: {o['hyp'] or '(empty)'} ({ot}) |")
print('\n### Holes / voicing per phrase vs the original vocal stem\n\nholes = 10 ms frames > 25 dB under the phrase median (longest run). The stem is reverberant and doubled; ours is dry (before the mix reverb).\n\n| phrase (start s) | holes ours (longest) | holes orig (longest) | voiced ours / orig | HNR dB ours / orig |\n|---|---|---|---|---|')
for p in qm['phrases']:
    print(f"| {p['name']} ({p['a']:.2f}) | {p['holes_ours'][0]} ({p['holes_ours'][1]} ms) | {p['holes_orig'][0]} ({p['holes_orig'][1]} ms) | {p['voiced_ours']:.2f} / {p['voiced_orig']:.2f} | {p['hnr_ours']:.0f} / {p['hnr_orig']:.0f} |")
print('\n### Noise in rests of the dry vocal (dBFS)\n\n| rest (s) | RMS | peak |\n|---|---|---|')
import soundfile as sf
v,sr=sf.read(V+'/vocal_full.wav')
R=[(0.0,0.2),(5.75,6.6),(14.3,14.9),(16.5,17.1),(21.38,21.46),(29.38,29.6),(32.95,33.05),(83.62,84.25),(89.70,90.70),(102.70,103.70),(109.60,115.30),(118.10,120.85),(123.00,124.40),(126.45,127.55),(129.60,134.0)]
for a,b in R:
    s=v[int(a*sr):int(b*sr)]
    print(f"| {a:.2f}-{b:.2f} | {20*np.log10(np.sqrt(np.mean(s**2))+1e-12):.0f} | {20*np.log10(np.abs(s).max()+1e-12):.0f} |")
m=qm['mix']
print('\n### Mix loudness per section (LUFS)\n\n| section | our mix | original mix | diff |\n|---|---|---|---|')
for k,vv in m['sections'].items():
    print(f"| {k} | {vv['mix_lufs']:.1f} | {vv['orig_mix_lufs']:.1f} | {vv['mix_lufs']-vv['orig_mix_lufs']:+.1f} |")
print(f"\nWhole song: {m['lufs']:.2f} LUFS (original {m['lufs_orig']:.2f}); peak {m['peak']:.3f}, clipped samples {m['n_clipped']}; {m['sr']} Hz, {m['channels']} ch, {m['frames']} frames (instrumental {m['inst_frames']}).")
print(f"\nClicks (kurtosis > 25 in 4 ms windows above 5 kHz): ours {qm['clicks']['ours']} at {qm['clicks']['ours_times']}; original stem {qm['clicks']['orig']}. Max sample step ours {qm['max_step']['ours']}, original {qm['max_step']['orig']}.")
