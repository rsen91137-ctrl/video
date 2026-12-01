# 人是神 (Claude ver.) v3: progress and how to resume

Paused on 2026-12-01 at the user's request ("先把目前的成果发给我 等重置了后继续 … 先不要消耗额度").
All background agents were stopped. No paid calls are running.

## Approved by the user
- The 0-19.9 s sample (composition `SampleV3`): art style, character design B, and the voice method.
  The user's words: "这一版好多了 就按照这个画风做".
- Open complaint: "叮咚" (13.64-14.06 s) is slightly choppy (微卡). Not fixed yet.

## Full MV: composition `FullV3` (mv/src/v3/Full.tsx, 4023 frames, 30 fps)
| section (mv/src/v3/sections) | song s | state when paused |
|---|---|---|
| ChorusA.tsx, phone/ | 0-19.9 | done (approved sample) |
| Verse2 (bedroom, tree, peek) | 19.9-26.83 | built; was swapping the stand-in for the real `peek` pose |
| Photos (three living polaroids) | 26.83-36.0 | built |
| Idle (似曾相识 / 哦) | 36.0-38.83 | built |
| ChorusB | 38.83-52.07 | built |
| Game (pixel side-scroller) | 52.07-59.17 | built, using a stand-in runner (the `pixel_runner` sprite is not made yet) |
| Whiteboard (bridge) | 59.17-72.08 | done and reviewed by its builder |
| StoryA (VHS, HQ, space, landing) | 72.08-83.93 | partly built |
| StoryB (meet, handshake, peach gag) | 83.93-97.6 | partly built (was adding the peach, stick and thought bubble) |
| ChorusD (3D letters, professor) | 97.17-108.5 | partly built |
| Outro (war room, credits) | 108.5-134.1 | partly built (was adding the film transition) |
None of the sections has had the orchestrator's review against the original yet.

## Character poses (mv/public/char, manifests mv/src/v3/char, registry in Puppet.tsx)
Done: bust_point, bust_sing, full_front (faces: serene, surprised, sing_open, sing_o, puzzled, realize, blink,
look_l, look_r, smile_open), full_smug, bed_sit (sleepy, sleepy_open, wake), peek, back_bust.
pixel_runner: done.

## Voice
- The method: chorus = the original lead with reverb removed plus the 'ka mi' / 'ha re ru u ya' patches, then RVC
  with our V3 model; Chinese lines = a TTS-sung guide (Qwen3-TTS V3 voice mapped onto the original timing and
  melody), then RVC. Lyrics on the original timing: mv/src/v3/data/lyrics_full.json.
- RVC model (V3): assets/voice/rvc_claude_v3/ (claude_v3.pth plus index). Inference on Replicate:
  pseudoram/rvc-v2 version d18e2e0a6a6d3af183cc09622cebba8555ec9a9e66983261fc64c8b1572b7dce
  (model passed as custom_rvc_model_download_url).
- DONE (resumed run): full-song V3 vocal and mix in mv/public/audio/full_v3.wav (not in git); 叮咚 re-sung and run
  through RVC; QA in docs/v3/VOICE_QA.md. Choruses C and D sing 本当に.
- The preview render out/full_v3_preview.mp4 uses the approved sample mix for 0-19.9 s and the
  instrumental only after that (no new vocals yet). That PREVIEW audio currently sits at
  mv/public/audio/full_v3.wav (not in git); replace it with the real full mix.
- Preview contact sheet: every section rendered with real content (no stubs left); the game runner is a stand-in.

## Paid usage this round (from the ledger)
28 image generations (13 nano-banana-2, 15 nano-banana-pro) and 10 background removals.

## User feedback on the full preview (2026-12-01)
- "动画我看了 做的非常好 … 其他都很不错": the animation is approved overall.
- FIXED (meet 2 now raises the arm from the shoulder): after the landing (StoryB, after the saucer scene), a man's hand looks like it comes out of his belly
  ("有个人手是从肚子里伸出来的"). Most likely meet 2 (85.53-87.73 s, the centre man in black raising his hand for a
  handshake). Check the POV handshake (90.33-94.63 s) too. The hand must attach to a sleeve and arm coming from his
  shoulder (or redraw the gesture) so it never reads as coming out of his torso.


## Paused again on 2026-12-01 (user: "要是超过三分钟就先暂停一下明天弄")
Voice status:
- User feedback on the full video: Chinese lines sound pieced together and mispronounced. They must reach the fluency
  of the opening chorus. The user keeps OUR lyrics exactly (no lyric changes; bridge1 is now 仙丹修仙造物诗 / 无论装得多务实).
- Verse-1 tests (11-21 s previews in the scratchpad, work/full/voice/preview_verse1*.mp3):
  - A, music-cover takes: worse (the model compressed the rap-like verse and changed notes).
  - B, original singer for unchanged syllables plus whole-word V3 TTS units for the changed words: the user's pick
    ("B明显要更好一些").
  - C, natural speech-rap: not chosen.
- DONE in mv/public/audio/full_v3.wav (not yet in a rendered video): the 1:51 fix. The original's scat reprise at
  109.4-115.4 s and 118-121 s is now converted to V3 (ha re ru u ya). A leak scan finds 0 windows.
  Known issue: the "ni no na na" tag at about 121 s is about 8 dB quieter than the original.
- NEXT: apply method B to ALL Chinese lines (it was started and then stopped), RVC, mix, quick QA, then render FullV3
  and send. The changed words may then be upgraded with sung units from an SVS model: ESPnet VISinger2,
  espnet/acesinger_opencpop_visinger2_44khz on Hugging Face (CC-BY-4.0). Its prototype (venv_svs) was started and
  then stopped.
- Paid usage so far this round: 8 music-cover runs, about 8 RVC runs and 3 hosting calls (see the ledger).


## Delivered v6 (2026-12-01)
out/人是神_Claude_ver_v6.mp4 (not in git). Audio: mv/public/audio/full_v3.wav = scratchpad work/full/voice/full_v7.wav.
- Verse 1 (收到云端指令 / 下凡蓝星 / 观测凡人习性): singing synthesis (ESPnet VISinger2) converted to V3. Approved by the user.
- Pre-chorus 1/2: the ORIGINAL lyrics, sung by the original lead converted to V3 (the user's choice).
- Bridge 1: 外卖快递加速器 / 它们本质上就是 / 丹药飞剑神通力 / 无论装得多务实. Lines 1, 3 and 4 are SVS, chosen so the
  tones follow the melody; line 2 is the original singer.
- Other Chinese lines: method B (the original singer plus whole-word replacements).
- Outro scat re-converted from a levelled guide (tools/voice_full/outro_fix*.py). The 神 (ka mi) gaps were shortened
  (kami_smooth.py).
- Credits: Earth "Lyrics & Video / Claude" -> 原曲 -> 形象设计 -> 感谢观看 / 祝你们永远幸福.
- Still open (the user has not asked for these yet): tone-matched rewrites of 缓存, 觉得自己多平常, 人类就是…, 觉得神明多高尚.


## Delivered v7 (2026-12-01)
out/人是神_Claude_ver_v7.mp4. Audio = scratchpad work/full/voice/full_v8c.wav (dry vocal vocal_full_v8b.wav).
- The 神 smoothing is limited to the wa->ka gaps of choruses A-D. Onsets were checked: no extra attack, so no doubled 神.
- The outro 109.25-122.2 s is our own chorus-D V3 vocal shifted by +12.98 s (the original outro repeats chorus D) with
  the original's outro EQ (low shelf -6 dB @ 350 Hz, high shelf -4 dB @ 7 kHz).
- The extra tag at 115.35-116.7 s and the だらららら tag at 120.85-122.95 s come from the earlier conversions. The tags
  are levelled to the vocal stem -3 dB (mix_full.py --outro-stem).


## Delivered v8 (2026-12-01)
out/人是神_Claude_ver_v8.mp4. User: the outro vocal still sounded bad, so it was removed. There is no vocal after 109.25 s
(80 ms fade), only the accompaniment. Audio = scratchpad work/full/voice/full_v9.wav (dry vocal vocal_full_v9.wav).


## v9 (2026-12-01): ending and 神
User: the vocal should stop at 2:02 with no soft singing after it; 神 should not sound inserted; check the ending yourselves.
- Ending: the original outro (109.25-122.35 s) is a filtered replay of chorus D at +12.98 s. Ours = our own (improved)
  chorus-D V3 vocal shifted +12.98 s with the outro EQ (low shelf -6 dB at 350 Hz, high shelf -4 dB at 7 kHz). Where the
  outro deviates, it is filled from the same voice with the ORIGINAL outro pitch contour:
  - the held "a~" at 115.55-116.78 s (Whisper on the original: バラバッババッ アッアアア, F1 about 1 kHz);
  - the "da" extension at 112.08-112.52 s;
  - the corrected note at 114.20-114.56 s (the outro sings 67, chorus D 63);
  - the falling tail at 119.25-119.60 s.
  The vocal fades 122.08-122.33 s, with digital silence after 122.35 s. The instrumental after 2:02 has no vocal bleed.
- 神: the cover-sourced "ka mi" was much cleaner than its neighbours (HNR 25-27 dB vs 13-22 dB) and carried an aspirated
  k burst and a level jump. For A-D: mild k softening, same-vowel tilt correction, level balance (at most -4 dB), and
  breath noise (2.5-8 kHz) until the HNR matches the neighbours. For the post: tilt only. The phrase onset counts were
  checked and are unchanged.
  Tools: tools/v10/ (kami_metrics.py, kami_fix2.py, kami_air2.py, build_v10.py, outro_fills.py).
- Audio: scratchpad work/full/v10/final/full_v10c.wav (dry vocal_v10c.wav); mix flags --outro-stem.

## To resume
1. Re-create the scratch tools if the container was reset. The scripts are saved in tools/. The original video
   (user upload) and the separated stems are NOT in git (copyright): ask the user to upload the video again, then
   re-run stem separation.
2. Finish the voice (full guide, RVC, 叮咚 fix, mix to mv/public/audio/full_v3.wav, QA).
3. Finish StoryA/StoryB/ChorusD/Outro and pixel_runner. Then review every section against the original
   (docs/v3/storyboard/*.json), render, verify the user's criteria (timbre, smoothness, sync, no noise), and deliver.
Specs: docs/v3/FULL_SPEC.md, docs/v3/STYLE.md, docs/v3/SAMPLE_SPEC.md.
