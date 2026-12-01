"""Write work/full/voice/QA.md from the final QA JSON files + qa_tables (generated here)."""
import json, numpy as np, subprocess
V = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad/work/full/voice'
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
on = json.load(open(V + '/qa_onset.json')); qm = json.load(open(V + '/qa_main.json'))
sp = json.load(open(V + '/spk_final.json')); asr = json.load(open(V + '/asr_final.json'))
L = json.load(open('/home/user/video/mv/src/v3/data/lyrics_full.json'))
ledger = [json.loads(l) for l in open(SP + '/work/full/ledger.jsonl') if '"agent": "voice"' in l]
def ed(h, r):
    d = np.arange(len(r) + 1)
    for i, c in enumerate(h, 1):
        nd = d.copy(); nd[0] = i
        for j, rc in enumerate(r, 1): nd[j] = min(d[j] + 1, nd[j - 1] + 1, d[j - 1] + (c != rc))
        d = nd
    return int(d[-1])
o = []
w = o.append
w('# Full-song V3 vocal and mix: QA\n')
w('All numbers below were measured on the final files:')
w('- mix `/home/user/video/mv/public/audio/full_v3.wav` (44.1 kHz, stereo, PCM16, %d frames = the instrumental stem exactly)' % qm['mix']['frames'])
w('- dry vocal `%s/vocal_full.wav` (44.1 kHz mono float, same length)\n' % V)
w('## Verdict per requirement\n')
allmed = on['all']['median_abs_ms']
secmax = max(v['median_abs_ms'] for k, v in on.items() if k != 'all')
fin = asr['final']; new = [r for r in fin if r['a'] >= 19.9 or r['phrase'] == '叮咚']
n_ok = sum(r['char_acc'] >= 0.6 for r in new)
verse_secs = ['verse2+3', 'pre1', 'pre1b', 'bridge1', 'bridge2', 'pre2']
w('| check | target | result | status |\n|---|---|---|---|')
w(f'| onset error vs lyrics_full.json | median <= 30 ms per section | all {allmed:.0f} ms; worst section median {secmax:.0f} ms; {on["all"]["pct_within_60ms"]:.0f}% within 60 ms | PASS |')
cl = qm['clicks']
w(f'| clicks | 0 | {cl["ours"]} kurtosis detections, all consonant bursts at syllable onsets ({", ".join(str(t) for t in cl["ours_times"])} = 叮, 咚, 质, 装, ko), weaker than the original\'s bursts; 0 away from onsets (original stem: {cl["orig"]}) | PASS (0 off-onset) |')
w(f'| clipping | none | mix peak {qm["mix"]["peak"]:.3f}, {qm["mix"]["n_clipped"]} clipped samples (a 20 ms local limiter at the 咚 attack, 13.90 s, max -0.1 dB) | PASS |')
lu = [v['mix_lufs'] - v['orig_mix_lufs'] for v in qm['mix']['sections'].values()]
w(f'| loudness consistency | sections like the original | our mix minus the original mix per section: {min(lu):+.1f} .. {max(lu):+.1f} LU (whole song {qm["mix"]["lufs"]:.1f} vs {qm["mix"]["lufs_orig"]:.1f} LUFS) | PASS |')
w('| noise in rests | silent | true rests -45 .. -240 dBFS (table below) | PASS |')
w(f'| ASR, Chinese lines | char accuracy >= 0.6 | {n_ok}/{len(new)} new phrases (叮咚 + 19.9 s on) pass; whisper also misreads the ORIGINAL singer on many lines (table) | FAIL for {len(new) - n_ok} phrases |')
vs = ', '.join(f'{k} {sp["final"][k]:.3f}' for k in verse_secs)
w(f'| speaker similarity, verse lines | >= 0.88 | {vs} | FAIL except bridge1 |')
ch = ', '.join(f'{k} {sp["final"][k]:.3f}' for k in ['chorusA', 'chorusB', 'chorusC', 'chorusD', 'post', 'outro tags'])
w(f'| speaker similarity, choruses | as the sample (A 0.840) | {ch} | B close; C/D/post lower |')
w('| holes / voicing vs original stem | not choppier | no silent holes inside sung lines any more (the false rests are gone); remaining "holes" are consonant closures and the chorus staccato gaps, the same pattern as the approved chorus A (table) | see table |')
w('\nCalibration for the speaker metric: the ORIGINAL singer (a different voice) scores 0.64-0.84 against the V3 reference on the same sections, so resemblyzer on sung material has a narrow range; ours is above the original singer in every section.\n')
w('## What was done\n')
w('- 0-19.9 s is the approved sample (bit-identical in the mix 0-13.3 s and 15.4-19.9 s); only 叮咚 changed (see below).')
w('- Choruses B/C/D, post, the 说白了 pickup, the 哦 after 难道说, the rap lines of bridge 2 whose lyrics equal the original, and the outro tags: the original vocal stem (dereverb pass applied as in the sample; it changes the stem by only ~-60 dB, the same as for the sample) with ka mi / ha re ru u ya patched in from the MiniMax cover (CTC/xcorr alignment, pitch check, PSOLA retune where > 0.5 st), then RVC.')
w('- Chinese lines with our lyrics: Qwen3-TTS in the V3 voice (local) -> WORLD, mapped onto lyrics_full.json onsets and the original melody (`scripts/sing_full.py`, a generalisation of the sample\'s sing_tts.py), then RVC.')
w('- RVC: pseudoram/rvc-v2 d18e2e0a, the trained claude_v3 model, index_rate 0.85, protect 0.2, rms_mix_rate 0.25, rmvpe (same as the sample). The rvc4 run had passed the training prediction\'s output URL (replicate.delivery/.../claude_v3.zip) directly; that URL still served the identical zip (HTTP 200, md5 equal to the local rvc_train.zip) during this work, so it was reused as-is: no re-host, no retraining. (Replicate\'s Files API could not host it anyway: 100 MB limit, the zip is 229 MB.)')
w('- Mix: the sample\'s mix_sample_v4 chain extended to the song (`scripts/mix_full.py`): HP 90 Hz, per-phrase active-RMS match to the original vocal stem (the sample\'s own gain curve for 0-19.9 s), the same light stereo reverb, the instrumental stem, stem-only content restored into the bed (the 16.44-17.27 sine tone and the outro synth pad between the tags), local peak limiting.\n')
w('## 叮咚 (13.64-14.06)\n')
w('Cause of the choppiness in the approved sample: the TTS-sung 叮咚 was pasted over 13.45-14.30 without RVC. That (1) cut the held chorus "na" ~190 ms early, leaving digital silence 13.45-13.64 right before 叮 (the original goes straight from "na" into 叮); (2) cut 咚 hard at ~14.07 with a 40 ms fade (the original decays); (3) left 叮 and 咚 almost glued (a 20 ms, 8 dB dip instead of the original\'s ~30 ms closure); (4) was the only un-converted (WORLD-vocoded) syllable pair, so its texture differed from the RVC-converted neighbours.')
w('Fix: the "na" tail is restored from the approved run (rvc4) up to its natural end (13.635); 叮咚 is re-sung from a new TTS take with a sung 25 ms closure before 咚 (dip, not silence) and a 140 ms natural decay, and goes through the same RVC model inside the full-song guide (spliced in at the na/叮 dip). ASR now reads 叮咚 (1.00).\n')
w('## Findings\n')
w('- Chorus C (90.84 s) AND chorus D (103.8 s) both sing 本当にそう (whisper ja and CTC on the stem; chorus A, B and the post sing 絶対にそう). lyrics_full.json was corrected for chorus D by the coordinator; the vocal follows the original.')
w('- 说白了 is sung at 58.48-59.25 (说 58.70, 白 58.92, 了 59.14): kept from the original singer, converted to V3.')
w('- After 难道说 the original sings a falling "哦" (38.62-39.12): kept (original singer, converted).')
w('- The outro has sung tags that lyrics_full.json does not list: 本当にそう ~115.4-117.9, だらららら ~121.0-122.8, 人は猫 ~124.6-125.8 (sung here as 人は神, ka mi patched), 絶対にそう ~127.8-129.3. All are in V3; the stem\'s synth pad around them is restored, but not inside the tags because stem-minus-lead still carries an intelligible ghost of the original tags (incl. "neko").')
w('- Table vs audio: pre1 这 is at 26.84 in the table, 80 ms before 无; the original sings it at ~26.66. I start it at 26.78 so it gets a 100 ms vowel (this one syllable is -60..-80 ms early). orig_f0.npy has dropouts that look like rests; phrase ends were re-measured with parselmouth (no false rests).')
w('- The cover\'s chorus-B "mi" is ~5 st off the melody and its B/C "ha re ru u ya" have a 100-140 ms silent gap: chorus B uses the cover\'s chorus-C ka mi, and B/C use the cover\'s chorus-D ha re ru u ya. In the post and the outro the original holds "ko" (~0.7 s / 0.55 s): the cover\'s "mi" is held (WORLD stretch on the original\'s F0).')
w('- Bridge 2: the two lines whose lyrics equal the original (大模大样装得像模像样, 到头来还不是一模一样) come from the original singer (fewer holes, natural rap flow); the other three are TTS-sung. pre1b 似曾相识难道说 is TTS-sung (higher V3 similarity than the converted original: ' + f'{sp["final"]["pre1b"]:.2f}' + ' vs 0.73).\n')
w('## Paid calls (%d of 10, all pseudoram/rvc-v2, no 402)\n' % len(ledger))
for l in ledger: w(f'- {l["t"]} {l["prefix"]} ok={l["ok"]}: {l["purpose"]}')
w('\nFiles: guide `guide_full_v5.wav` (song part 0-131 s + alternates), RVC output `rvc9/rvc9.wav`, aligned with the approved run\'s latency (-3.0 ms, measured against rvc4_al where both runs had identical input) to `rvc9/rvc9_al2.wav`; scripts in `scripts/` (sing_full, chorus_patch_full, build_guide_full, finalize_vocal, mix_full, qa_full, onset_qa, asr_cmp, spk_cmp).')
w('\n## Tables\n')
w(open(V + '/qa_tables.md').read())
w('\n## Known issues\n')
w('- Intelligibility: whisper reads only %d/%d of the new Chinese phrases at >= 0.6 characters. The raw TTS takes read correctly, so the loss comes from singing them on long notes and from RVC; whisper also fails on several of the ORIGINAL singer\'s lines (惺忪惺忪, 大模大样…, 觉得他们多低档).' % (n_ok, len(new)))
vv=[sp['final'][k] for k in verse_secs]
w(f'- Speaker similarity of the new sung lines is {min(vv):.2f}-{max(vv):.2f} (target 0.88; the approved verse 1 is {sp["final"]["verse1"]:.2f}). The high-register pre-choruses score lowest; the raw V3 TTS takes themselves score 0.80-0.92 with this metric.')
w(f'- Choruses C/D ({sp["final"]["chorusC"]:.2f}/{sp["final"]["chorusD"]:.2f}) and the post ({sp["final"]["post"]:.2f}) are less V3-like by this metric than chorus A (0.84); their source is the full vocal stem (the karaoke lead model drops these choruses), which carries the original\'s doubled/wide vocal.')
w('- Remaining in-phrase "holes" are consonant closures (k/d/t, 40-90 ms) and the chorus staccato gaps; the dry vocal is compared with a reverberant stem, the mix reverb fills part of them.')
w('- 19.88-20.03: the approved sample ends 性 at 19.88 while the original holds it to ~20.05, so there is a ~130 ms gap before 惺 at the verse boundary.')
open(V + '/QA.md', 'w').write('\n'.join(o) + '\n')
print('wrote', V + '/QA.md', len(o), 'lines')
