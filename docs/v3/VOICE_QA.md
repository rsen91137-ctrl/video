# Full-song V3 vocal and mix: QA

All numbers below were measured on the final files:
- mix `/home/user/video/mv/public/audio/full_v3.wav` (44.1 kHz, stereo, PCM16, 5914624 frames = the instrumental stem exactly)
- dry vocal `/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad/work/full/voice/vocal_full.wav` (44.1 kHz mono float, same length)

## Verdict per requirement

| check | target | result | status |
|---|---|---|---|
| onset error vs lyrics_full.json | median <= 30 ms per section | all 20 ms; worst section median 20 ms; 88% within 60 ms | PASS |
| clicks | 0 | 5 kurtosis detections, all consonant bursts at syllable onsets (13.677, 13.882, 61.895, 64.944, 86.823 = 叮, 咚, 质, 装, ko), weaker than the original's bursts; 0 away from onsets (original stem: 10) | PASS (0 off-onset) |
| clipping | none | mix peak 0.970, 0 clipped samples (a 20 ms local limiter at the 咚 attack, 13.90 s, max -0.1 dB) | PASS |
| loudness consistency | sections like the original | our mix minus the original mix per section: -1.1 .. -0.3 LU (whole song -16.0 vs -15.4 LUFS) | PASS |
| noise in rests | silent | true rests -45 .. -240 dBFS (table below) | PASS |
| ASR, Chinese lines | char accuracy >= 0.6 | 10/23 new phrases (叮咚 + 19.9 s on) pass; whisper also misreads the ORIGINAL singer on many lines (table) | FAIL for 13 phrases |
| speaker similarity, verse lines | >= 0.88 | verse2+3 0.815, pre1 0.788, pre1b 0.820, bridge1 0.881, bridge2 0.821, pre2 0.769 | FAIL except bridge1 |
| speaker similarity, choruses | as the sample (A 0.840) | chorusA 0.840, chorusB 0.819, chorusC 0.764, chorusD 0.779, post 0.687, outro tags 0.793 | B close; C/D/post lower |
| holes / voicing vs original stem | not choppier | no silent holes inside sung lines any more (the false rests are gone); remaining "holes" are consonant closures and the chorus staccato gaps, the same pattern as the approved chorus A (table) | see table |

Calibration for the speaker metric: the ORIGINAL singer (a different voice) scores 0.64-0.84 against the V3 reference on the same sections, so resemblyzer on sung material has a narrow range; ours is above the original singer in every section.

## What was done

- 0-19.9 s is the approved sample (bit-identical in the mix 0-13.3 s and 15.4-19.9 s); only 叮咚 changed (see below).
- Choruses B/C/D, post, the 说白了 pickup, the 哦 after 难道说, the rap lines of bridge 2 whose lyrics equal the original, and the outro tags: the original vocal stem (dereverb pass applied as in the sample; it changes the stem by only ~-60 dB, the same as for the sample) with ka mi / ha re ru u ya patched in from the MiniMax cover (CTC/xcorr alignment, pitch check, PSOLA retune where > 0.5 st), then RVC.
- Chinese lines with our lyrics: Qwen3-TTS in the V3 voice (local) -> WORLD, mapped onto lyrics_full.json onsets and the original melody (`scripts/sing_full.py`, a generalisation of the sample's sing_tts.py), then RVC.
- RVC: pseudoram/rvc-v2 d18e2e0a, the trained claude_v3 model, index_rate 0.85, protect 0.2, rms_mix_rate 0.25, rmvpe (same as the sample). The rvc4 run had passed the training prediction's output URL (replicate.delivery/.../claude_v3.zip) directly; that URL still served the identical zip (HTTP 200, md5 equal to the local rvc_train.zip) during this work, so it was reused as-is: no re-host, no retraining. (Replicate's Files API could not host it anyway: 100 MB limit, the zip is 229 MB.)
- Mix: the sample's mix_sample_v4 chain extended to the song (`scripts/mix_full.py`): HP 90 Hz, per-phrase active-RMS match to the original vocal stem (the sample's own gain curve for 0-19.9 s), the same light stereo reverb, the instrumental stem, stem-only content restored into the bed (the 16.44-17.27 sine tone and the outro synth pad between the tags), local peak limiting.

## 叮咚 (13.64-14.06)

Cause of the choppiness in the approved sample: the TTS-sung 叮咚 was pasted over 13.45-14.30 without RVC. That (1) cut the held chorus "na" ~190 ms early, leaving digital silence 13.45-13.64 right before 叮 (the original goes straight from "na" into 叮); (2) cut 咚 hard at ~14.07 with a 40 ms fade (the original decays); (3) left 叮 and 咚 almost glued (a 20 ms, 8 dB dip instead of the original's ~30 ms closure); (4) was the only un-converted (WORLD-vocoded) syllable pair, so its texture differed from the RVC-converted neighbours.
Fix: the "na" tail is restored from the approved run (rvc4) up to its natural end (13.635); 叮咚 is re-sung from a new TTS take with a sung 25 ms closure before 咚 (dip, not silence) and a 140 ms natural decay, and goes through the same RVC model inside the full-song guide (spliced in at the na/叮 dip). ASR now reads 叮咚 (1.00).

## Findings

- Chorus C (90.84 s) AND chorus D (103.8 s) both sing 本当にそう (whisper ja and CTC on the stem; chorus A, B and the post sing 絶対にそう). lyrics_full.json was corrected for chorus D by the coordinator; the vocal follows the original.
- 说白了 is sung at 58.48-59.25 (说 58.70, 白 58.92, 了 59.14): kept from the original singer, converted to V3.
- After 难道说 the original sings a falling "哦" (38.62-39.12): kept (original singer, converted).
- The outro has sung tags that lyrics_full.json does not list: 本当にそう ~115.4-117.9, だらららら ~121.0-122.8, 人は猫 ~124.6-125.8 (sung here as 人は神, ka mi patched), 絶対にそう ~127.8-129.3. All are in V3; the stem's synth pad around them is restored, but not inside the tags because stem-minus-lead still carries an intelligible ghost of the original tags (incl. "neko").
- Table vs audio: pre1 这 is at 26.84 in the table, 80 ms before 无; the original sings it at ~26.66. I start it at 26.78 so it gets a 100 ms vowel (this one syllable is -60..-80 ms early). orig_f0.npy has dropouts that look like rests; phrase ends were re-measured with parselmouth (no false rests).
- The cover's chorus-B "mi" is ~5 st off the melody and its B/C "ha re ru u ya" have a 100-140 ms silent gap: chorus B uses the cover's chorus-C ka mi, and B/C use the cover's chorus-D ha re ru u ya. In the post and the outro the original holds "ko" (~0.7 s / 0.55 s): the cover's "mi" is held (WORLD stretch on the original's F0).
- Bridge 2: the two lines whose lyrics equal the original (大模大样装得像模像样, 到头来还不是一模一样) come from the original singer (fewer holes, natural rap flow); the other three are TTS-sung. pre1b 似曾相识难道说 is TTS-sung (higher V3 similarity than the converted original: 0.82 vs 0.73).

## Paid calls (6 of 10, all pseudoram/rvc-v2, no 402)

- 14:30:48 rvc5 ok=True: RVC V3 conversion of the full-song guide (guide_full.wav, 147.8 s incl. alternates)
- 14:48:56 rvc6_85 ok=True: RVC V3 conversion of guide v2 (fixed 叮咚 closure, held post/outro mi, legato TTS lines), index_rate 0.85
- 14:49:21 rvc6_50 ok=True: RVC V3 conversion of guide v2 (fixed 叮咚 closure, held post/outro mi, legato TTS lines), index_rate 0.50
- 14:57:18 rvc7 ok=True: RVC V3 conversion of guide v3 (phrase ends follow the original's voicing: no false rests), index_rate 0.85
- 15:06:34 rvc8 ok=True: RVC V3 conversion of guide v4 (post/outro held mi level, chorus D pi +6 dB), index_rate 0.85
- 15:28:24 rvc9 ok=True: RVC V3 conversion of guide v5 (bridge-2 lines with original lyrics from the original singer), index_rate 0.85

Files: guide `guide_full_v5.wav` (song part 0-131 s + alternates), RVC output `rvc9/rvc9.wav`, aligned with the approved run's latency (-3.0 ms, measured against rvc4_al where both runs had identical input) to `rvc9/rvc9_al2.wav`; scripts in `scripts/` (sing_full, chorus_patch_full, build_guide_full, finalize_vocal, mix_full, qa_full, onset_qa, asr_cmp, spk_cmp).

## Tables

### Onsets (CTC on our vocal, our lyrics vs lyrics_full.json)

| section | n | median abs err (ms) | within 60 ms | worst |
|---|---|---|---|---|
| chorusA | 47 | 0 | 85% | na@11.82:+479, da@1.74:+199, na@11.62:+199 |
| verse1 | 18 | 20 | 89% | 指@15.84:+160, 令@16.08:+80, 云@15.46:+59 |
| verse2 | 10 | 10 | 90% | 零@23.0:+89, 缓@21.52:+50, 清@22.32:-30 |
| verse3 | 10 | 20 | 100% | 光@24.22:+40, 开@24.78:-39, 环@24.38:+20 |
| pre1 | 25 | 20 | 84% | 和@29.68:+200, 那@29.88:+80, 这@26.84:-79 |
| pre1b | 7 | 20 | 86% | 似@36.06:-80, 识@36.58:-39, 说@37.72:-39 |
| chorusB | 47 | 0 | 83% | u@47.28:+280, na@50.76:-219, ru@47.12:+200 |
| post | 10 | 20 | 80% | hi@53.38:+100, mi@54.24:-60, wa@53.8:-39 |
| bridge1 | 28 | 20 | 96% | 咖@59.3:-70, 它@61.54:-50, 修@63.32:-39 |
| bridge2 | 44 | 10 | 98% | 常@70.12:+99, 模@71.52:-59, 多@69.14:+40 |
| pre2 | 29 | 20 | 76% | 似@81.14:-399, 和@74.76:+379, 唤@76.48:-280 |
| chorusC | 46 | 0 | 87% | u@92.48:+380, ya@92.68:+260, ba@93.9:-200 |
| chorusD | 46 | 20 | 87% | u@105.46:+240, ba@106.88:-219, ba@107.08:-200 |
| **all** | 367 | **20** | 88% | |

### Speaker similarity to V3 (resemblyzer cosine, section windows)

| section | ours | original singer (calibration) |
|---|---|---|
| chorusA | 0.840 | 0.828 |
| verse1 | 0.897 | 0.844 |
| verse2+3 | 0.815 | 0.774 |
| pre1 | 0.788 | 0.756 |
| pre1b | 0.820 | 0.686 |
| chorusB | 0.819 | 0.800 |
| post | 0.687 | 0.638 |
| bridge1 | 0.881 | 0.764 |
| bridge2 | 0.821 | 0.702 |
| pre2 | 0.769 | 0.721 |
| chorusC | 0.764 | 0.742 |
| chorusD | 0.779 | 0.722 |
| outro tags | 0.793 | 0.704 |

### ASR per Chinese phrase (faster-whisper large-v3, zh, phrase window +-0.15 s)

| phrase (start s) | ours: hypothesis | char acc | pinyin acc | original singer vs its own lyrics |
|---|---|---|---|---|
| 叮咚 (13.62) | 叮咚 | 1.00 | 1.00 | 1.00: 叮咚 (叮咚) |
| 收到云端指令 (15.00) | 收到云端之力 | 0.67 | 0.83 | 1.00: 收到总部命令 (收到总部命令) |
| 下凡蓝星 (17.22) | 下发来信 | 0.25 ✗ | 0.25 | 0.25: 前往了新地 (前往蓝星) |
| 观测凡人习性 (18.28) | 貫徹凡人喜心 | 0.33 ✗ | 0.67 | 0.67: 调查人类细心 (调查人类习性) |
| 惺忪惺忪 (20.08) | 心酸心酸 | 0.00 ✗ | 0.00 | 0.00: 心松心心松 (惺忪惺忪) |
| 缓存还未清零 (21.50) | 幻策还未清零 | 0.67 | 0.83 | 0.67: 冠军还未清零 (困倦还未清零) |
| 收起光环 (23.66) | 受请过欢开 | 0.00 ✗ | 0.25 | 0.00: 提神偽装开 (披上伪装) |
| 开始微服私行 (24.74) | 开始为父死刑 | 0.33 ✗ | 1.00 | 0.83: 开始秘密渐行 (开始秘密潜行) |
| 这无中生有的本领 (26.74) | 周周深有的本领 | 0.50 ✗ | 0.50 | 0.75: 这独来独往的声音 (这独来独往的身影) |
| 和那呼风唤雨的神情 (29.62) | 和那呼風唤雨的神情 | 0.89 | 1.00 | 0.78: 和那梦中无人的深情 (和那目中无人的神情) |
| 这开天辟地的行径 (33.06) | 这个偏僻的星球 | 0.25 ✗ | 0.50 | 0.75: 这无法无天的心情 (这无法无天的行径) |
| 似曾相识难道说 (35.98) | 丝槽消失难道说 | 0.43 ✗ | 0.71 | 0.29: 公司总消失难道说 (似曾相识难道说) |
| 说白了 (58.45) | 说白了 | 1.00 | 1.00 | 1.00: 说白了 (说白了) |
| 咖啡熬夜提示词 (59.25) | 肺部也提示自探 | 0.14 ✗ | 0.43 | 0.71: 来了泡面辣条充电线 (泡面辣条充电线) |
| 它们本质上就是 (61.50) | 他们本质上就是 | 0.86 | 1.00 | 0.29: 他们本身就是怪人 (它们本质上就是) |
| 仙丹修仙召唤术 (62.48) | 是现代修宪招魂术 | 0.14 ✗ | 0.57 | 0.43: 是罐头猫跳冒险球 (罐头猫条毛线球) |
| 无论装得多凡俗 (64.70) | 五轮状的多凡 | 0.29 ✗ | 0.86 | 0.86: 无论说的多上流 (无论说得多上流) |
| 人类就是喜欢装模作样 (65.88) | 这里就是喜欢装模作样 | 0.80 | 0.80 | 0.30: 就是喜欢这么做一样的 (猫咪就是喜欢装模作样) |
| 大模大样装得像模像样 (67.10) | 有麻木大洋装的像木星一样 | 0.20 ✗ | 0.60 | 0.00: 当我打烊着的香木香烟 (大模大样装得像模像样) |
| 觉得神明多高尚 (68.70) | 这样觉得神明多够受取的 | 0.14 ✗ | 0.14 | 0.57: 觉得我们都高什么 (觉得我们多高尚) |
| 觉得自己多平常 (69.62) | 上去的自己都唱了 | 0.14 ✗ | 0.29 | 0.00: 什么都记当了 (觉得他们多低档) |
| 到头来还不是一模一样 (70.30) | 從头来还不是一模一样的速度 | 0.60 | 0.60 | 0.80: 但本来还不是一模一样 (到头来还不是一模一样) |
| 这无中生有的本领 (72.74) | 这无助者有的本领 | 0.75 | 0.75 | 0.12: 来不忘的声音和 (这独来独往的身影) |
| 和那呼风唤雨的神情 (74.72) | 和她呼呼风花语的深情 | 0.44 ✗ | 0.67 | 1.00: 和那目中无人的神情 (和那目中无人的神情) |
| 这开天辟地的行径 (78.30) | 这个天辟地的心情 | 0.62 | 0.62 | 0.75: 这无法无天的心情 (这无法无天的行径) |
| 似曾相识 (81.08) | 似曾相识 | 1.00 | 1.00 | 0.00: 因此总相是 (似曾相识) |

### Holes / voicing per phrase vs the original vocal stem

holes = 10 ms frames > 25 dB under the phrase median (longest run). The stem is reverberant and doubled; ours is dry (before the mix reverb).

| phrase (start s) | holes ours (longest) | holes orig (longest) | voiced ours / orig | HNR dB ours / orig |
|---|---|---|---|---|
| chorusA hi..da (0.26) | 68 (250 ms) | 43 (190 ms) | 0.84 / 0.66 | 16 / 10 |
| chorusA piko..bibo.. (2.50) | 157 (290 ms) | 90 (260 ms) | 0.71 / 0.86 | 17 / 11 |
| chorusA zet ta i ni sou (6.72) | 19 (80 ms) | 13 (90 ms) | 0.94 / 0.83 | 18 / 8 |
| chorusA ha re ru u ya (7.94) | 12 (80 ms) | 17 (170 ms) | 0.77 / 0.88 | 24 / 18 |
| chorusA bido.. (8.96) | 45 (100 ms) | 13 (70 ms) | 0.82 / 0.87 | 22 / 13 |
| chorusA nino nanana (10.56) | 0 (0 ms) | 0 (0 ms) | 1.00 / 1.00 | 27 / 19 |
| 叮咚 (13.62) | 24 (160 ms) | 17 (150 ms) | 0.83 / 0.79 | 27 / 15 |
| 收到云端指令 (15.00) | 5 (40 ms) | 3 (30 ms) | 0.97 / 0.99 | 21 / 17 |
| 下凡蓝星 (17.22) | 0 (0 ms) | 0 (0 ms) | 0.95 / 1.00 | 21 / 20 |
| 观测凡人习性 (18.28) | 9 (60 ms) | 1 (10 ms) | 0.82 / 1.00 | 24 / 16 |
| 惺忪惺忪 (20.08) | 0 (0 ms) | 0 (0 ms) | 0.95 / 1.00 | 30 / 10 |
| 缓存还未清零 (21.50) | 15 (90 ms) | 3 (30 ms) | 0.95 / 0.94 | 26 / 13 |
| 收起光环 (23.66) | 9 (30 ms) | 1 (10 ms) | 0.92 / 0.97 | 23 / 16 |
| 开始微服私行 (24.74) | 0 (0 ms) | 0 (0 ms) | 1.00 / 1.00 | 26 / 17 |
| 这无中生有的本领 (26.74) | 19 (60 ms) | 1 (10 ms) | 0.97 / 1.00 | 29 / 20 |
| 和那呼风唤雨的神情 (29.62) | 26 (90 ms) | 3 (20 ms) | 0.88 / 1.00 | 29 / 23 |
| 这开天辟地的行径 (33.06) | 18 (70 ms) | 4 (40 ms) | 0.97 / 0.98 | 25 / 21 |
| 似曾相识难道说 (35.98) | 16 (110 ms) | 0 (0 ms) | 1.00 / 1.00 | 28 / 18 |
| 哦 (38.55) | 0 (0 ms) | 0 (0 ms) | 0.80 / 0.80 | 18 / 13 |
| chorusB hi..da (39.20) | 64 (260 ms) | 19 (90 ms) | 0.90 / 0.75 | 21 / 9 |
| chorusB piko..bibo.. (41.38) | 99 (120 ms) | 13 (50 ms) | 0.83 / 0.73 | 19 / 10 |
| chorusB zet ta i ni sou (45.66) | 7 (60 ms) | 2 (20 ms) | 0.93 / 0.98 | 22 / 15 |
| chorusB ha re ru u ya (46.86) | 5 (50 ms) | 0 (0 ms) | 0.95 / 1.00 | 21 / 13 |
| chorusB bido.. (47.90) | 29 (120 ms) | 9 (60 ms) | 0.92 / 0.90 | 22 / 14 |
| chorusB nino nanana (49.52) | 12 (70 ms) | 6 (40 ms) | 0.95 / 0.97 | 24 / 16 |
| post hi to wa ka mi (53.36) | 4 (40 ms) | 0 (0 ms) | 0.97 / 0.87 | 25 / 10 |
| post zettai ni sou (56.44) | 10 (60 ms) | 0 (0 ms) | 0.81 / 0.62 | 16 / 3 |
| 说白了 (58.45) | 17 (90 ms) | 13 (70 ms) | 0.68 / 0.76 | 16 / 6 |
| 咖啡熬夜提示词 (59.25) | 25 (80 ms) | 7 (60 ms) | 0.96 / 0.93 | 25 / 14 |
| 它们本质上就是 (61.50) | 3 (20 ms) | 3 (30 ms) | 1.00 / 1.00 | 14 / 13 |
| 仙丹修仙召唤术 (62.48) | 5 (20 ms) | 10 (70 ms) | 0.98 / 0.94 | 21 / 11 |
| 无论装得多凡俗 (64.70) | 11 (40 ms) | 1 (10 ms) | 0.97 / 0.94 | 24 / 17 |
| 人类就是喜欢装模作样 (65.88) | 5 (40 ms) | 0 (0 ms) | 0.98 / 1.00 | 18 / 13 |
| 大模大样装得像模像样 (67.10) | 9 (60 ms) | 1 (10 ms) | 1.00 / 1.00 | 19 / 13 |
| 觉得神明多高尚 (68.70) | 7 (30 ms) | 5 (30 ms) | 0.97 / 0.99 | 16 / 14 |
| 觉得自己多平常 (69.62) | 5 (20 ms) | 12 (70 ms) | 1.00 / 1.00 | 12 / 16 |
| 到头来还不是一模一样 (70.30) | 6 (40 ms) | 1 (10 ms) | 0.98 / 1.00 | 20 / 12 |
| 这无中生有的本领 2 (72.74) | 13 (60 ms) | 0 (0 ms) | 1.00 / 0.99 | 28 / 11 |
| 和那呼风唤雨的神情 2 (74.72) | 22 (120 ms) | 0 (0 ms) | 0.98 / 0.92 | 28 / 17 |
| 这开天辟地的行径 2 (78.30) | 21 (100 ms) | 0 (0 ms) | 0.98 / 0.97 | 27 / 17 |
| 似曾相识 2 (81.08) | 9 (70 ms) | 0 (0 ms) | 0.97 / 0.90 | 25 / 17 |
| chorusC hi..da (84.34) | 55 (220 ms) | 44 (240 ms) | 0.90 / 0.87 | 21 / 8 |
| chorusC piko..bibo.. (86.60) | 70 (110 ms) | 19 (60 ms) | 0.88 / 0.88 | 20 / 7 |
| chorusC hon tou ni sou (90.82) | 18 (110 ms) | 9 (40 ms) | 0.87 / 0.82 | 22 / 7 |
| chorusC ha re ru u ya (92.02) | 5 (50 ms) | 2 (20 ms) | 0.95 / 1.00 | 20 / 10 |
| chorusC bido.. (93.06) | 22 (80 ms) | 2 (10 ms) | 0.88 / 0.85 | 20 / 9 |
| chorusC nino nanana (94.70) | 19 (100 ms) | 6 (50 ms) | 0.93 / 0.93 | 23 / 15 |
| chorusD hi..da (97.38) | 42 (220 ms) | 18 (180 ms) | 0.93 / 0.85 | 22 / 13 |
| chorusD piko..bibo.. (99.54) | 77 (220 ms) | 34 (160 ms) | 0.84 / 0.81 | 22 / 12 |
| chorusD hon tou ni sou (103.78) | 18 (120 ms) | 8 (80 ms) | 0.97 / 0.94 | 24 / 12 |
| chorusD ha re ru u ya (105.02) | 4 (30 ms) | 0 (0 ms) | 0.96 / 1.00 | 23 / 16 |
| chorusD bido.. (106.04) | 29 (260 ms) | 11 (60 ms) | 0.95 / 0.92 | 22 / 15 |
| chorusD nino nanana (107.66) | 23 (230 ms) | 7 (40 ms) | 0.93 / 1.00 | 22 / 15 |

### Noise in rests of the dry vocal (dBFS)

| rest (s) | RMS | peak |
|---|---|---|
| 0.00-0.20 | -91 | -75 |
| 5.75-6.60 | -45 | -24 |
| 14.30-14.90 | -115 | -88 |
| 16.50-17.10 | -240 | -240 |
| 21.38-21.46 | -240 | -240 |
| 29.38-29.60 | -240 | -240 |
| 32.95-33.05 | -240 | -240 |
| 83.62-84.25 | -52 | -30 |
| 89.70-90.70 | -57 | -35 |
| 102.70-103.70 | -53 | -32 |
| 109.60-115.30 | -133 | -107 |
| 118.10-120.85 | -123 | -101 |
| 123.00-124.40 | -106 | -90 |
| 126.45-127.55 | -102 | -86 |
| 129.60-134.00 | -122 | -99 |

### Mix loudness per section (LUFS)

| section | our mix | original mix | diff |
|---|---|---|---|
| chorusA | -19.0 | -18.6 | -0.4 |
| verse1 | -16.4 | -16.1 | -0.3 |
| verse2+3 | -17.1 | -16.3 | -0.8 |
| pre1 | -14.8 | -14.2 | -0.6 |
| pre1b | -15.8 | -14.7 | -1.1 |
| chorusB | -14.7 | -14.2 | -0.5 |
| post | -21.2 | -20.3 | -0.9 |
| bridge1 | -16.3 | -15.6 | -0.7 |
| bridge2 | -15.3 | -14.6 | -0.7 |
| pre2 | -14.5 | -13.7 | -0.8 |
| chorusC | -21.1 | -20.1 | -1.0 |
| chorusD | -14.6 | -13.8 | -0.8 |

Whole song: -16.02 LUFS (original -15.37); peak 0.970, clipped samples 0; 44100 Hz, 2 ch, 5914624 frames (instrumental 5914624).

Clicks (kurtosis > 25 in 4 ms windows above 5 kHz): ours 5 at [13.677, 13.882, 61.895, 64.944, 86.823]; original stem 10. Max sample step ours 0.324, original 0.378.


## Known issues

- Intelligibility: whisper reads only 10/23 of the new Chinese phrases at >= 0.6 characters. The raw TTS takes read correctly, so the loss comes from singing them on long notes and from RVC; whisper also fails on several of the ORIGINAL singer's lines (惺忪惺忪, 大模大样…, 觉得他们多低档).
- Speaker similarity of the new sung lines is 0.77-0.88 (target 0.88; the approved verse 1 is 0.90). The high-register pre-choruses score lowest; the raw V3 TTS takes themselves score 0.80-0.92 with this metric.
- Choruses C/D (0.76/0.78) and the post (0.69) are less V3-like by this metric than chorus A (0.84); their source is the full vocal stem (the karaoke lead model drops these choruses), which carries the original's doubled/wide vocal.
- Remaining in-phrase "holes" are consonant closures (k/d/t, 40-90 ms) and the chorus staccato gaps; the dry vocal is compared with a reverberant stem, the mix reverb fills part of them.
- 19.88-20.03: the approved sample ends 性 at 19.88 while the original holds it to ~20.05, so there is a ~130 ms gap before 惺 at the verse boundary.
