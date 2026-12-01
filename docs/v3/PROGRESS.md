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

## To resume
1. Re-create the scratch tools if the container was reset. The scripts are saved in tools/. The original video
   (user upload) and the separated stems are NOT in git (copyright): ask the user to upload the video again, then
   re-run stem separation.
2. Finish the voice (full guide, RVC, 叮咚 fix, mix to mv/public/audio/full_v3.wav, QA).
3. Finish StoryA/StoryB/ChorusD/Outro and pixel_runner. Then review every section against the original
   (docs/v3/storyboard/*.json), render, verify the user's criteria (timbre, smoothness, sync, no noise), and deliver.
Specs: docs/v3/FULL_SPEC.md, docs/v3/STYLE.md, docs/v3/SAMPLE_SPEC.md.
