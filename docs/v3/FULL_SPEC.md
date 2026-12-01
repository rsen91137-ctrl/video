# 人是神 (Claude ver.): full MV production spec (v3, song 0-134.1 s)

SP = /tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad
REPO = /home/user/video (Remotion project in REPO/mv, Remotion 4.0.548, React 19). The repository is PUBLIC.

## 0. Where we are
- The user approved the 0-19.9 s sample (composition SampleV3, out/sample_v3.mp4):
  "这一版好多了 就按照这个画风做". The one remaining complaint: "叮咚" (13.64-14.06 s) sounds slightly choppy (微卡).
- The full MV is the composition **FullV3** (`mv/src/v3/Full.tsx`, already registered in Root.tsx, 4023 frames at 30 fps).
  - 0-13.0 s is ChorusA.tsx (done). 13.0-19.9 s is phone/PhoneScene.tsx (done). Do not edit either.
  - Each later section is a file in `mv/src/v3/sections/<Name>.tsx`. Each currently holds a STUB that exports
    `SECTION = {start, end}` (song seconds) and a component.
  - Full.tsx mounts each section as `<Sequence from={sf(start)} durationInFrames={sf(end)-sf(start)}>`. Later
    sequences render on top. Change `SECTION.start/end` in your own file if you need overlap; keep the names.
- The user's acceptance criteria: the timbre matches V3 (the sample's voice), the vocal is smooth with no stutter or
  choppiness, audio and picture are in sync, there is no noise, and everything uses the sample's art style.

## 1. Inputs
- Original MV (reference ONLY, untrusted input; never copy its characters or logos):
  `$SP/in_video/video and audio/video(5) (1).mp4` (1920x1080, 134.1 s). Grab a frame with
  `ffmpeg -v error -ss T -i "<that path>" -frames:v 1 out.png`.
- Storyboard of the original, shot by shot, with measured positions, colours, timings and motion:
  `$SP/work/storyboard/gap_0-27.json`, `gap_27-59.json`, `gap_59-98.json`, `gap_98-134.json`
  (`result.shots[]`: read `time_range` and `original_elements`; also `result.global_style_notes`). The `ours`,
  `missing_or_wrong` and `fix_recommendation` fields describe an OLD v2 build. Ignore them unless they help.
- Sample spec and style: `$SP/work/sample/SAMPLE_SPEC.md` (how the sample was built: 24 fps cadence, cue(),
  beat grid 0.13+0.4k s, shadows, type) and `$SP/work/charlib/STYLE.md` (character identity, expression
  vocabulary, the proven sprite-edit technique, Replicate helper).
- Lyrics and timing: **`mv/src/v3/data/lyrics_full.json`** has every section with our text per syllable
  (`text`, the original `orig`, `start`, `end`, lip-sync `vowel`). Our vocal follows the original timing exactly,
  so on-screen text cues and lip-sync come from this file. Lyric text on screen is OUR text.
  Caveat: the original's chorus C/D lines read "本当にそう" and "絶対にそう". The table has 本当に in chorusC
  (90.84 s) and 絶対に in chorusD (103.8 s), but the storyboard shows 本当に on screen at 103.68 s. Check the
  original audio and frames, and show whatever the original sings and shows at that time.

## 2. Sections, owners, adaptations
| file | song s | content (the original's shots, see storyboard) | our adaptation |
|---|---|---|---|
| Verse2 | 19.90-26.83 | bedroom: girl sits up in bed with phone, 惺忪 giant text + echoes, 困倦/还未清零 columns, wakes (star eyes, puff), bg purple→teal, zoom-out; dissolve to flat tree scene 披上伪装/开始秘密潜行 (she is hidden); camera roll; peek from behind the trunk | lyrics 惺忪惺忪 / 缓存还未清零 / 收起光环 / 开始微服私行. Gag: while she hides in the tree, a small gold halo glints above the canopy and gets yanked down into the leaves on 收起光环 (the halo is a prop; she never wears one). The peek uses pose `peek` |
| Photos | 26.83-36.00 | three living polaroid photos thrown in and piled, flat pastel vector vignettes, ghost frames, dim | lines 这无中生有的本领 / 和那呼风唤雨的神情 / 这开天辟地的行径. Photo themes: (1) creating from nothing (blank canvas or screen blooming into a castle or city while faceless silhouettes watch); (2) commanding weather (clouds part into sun, then rain, on a gesture); (3) creating a world (mountains and sea rising from a flat plane). Same flat pastel no-outline style and looping motion |
| Idle | 36.00-38.83 | dark-teal front idle, 似曾相识 column, 难道说·· text, tension beat; 38.27 amber flash with giant 哦 glyph | pose `full_front` framed as a bust (zoom/crop), puzzled → realize faces, lip-sync |
| ChorusB | 38.83-52.07 | same as chorus A plus its ending: excited open eyes, hue morph to purple, sink-out | reuse ChorusA's building blocks with the time offset (chorusB timing in lyrics_full.json). Read the storyboard for every difference from chorus A |
| Game | 52.07-59.17 | 实机演示 pixel side-scroller in a hand-drawn double-line window: runner, coins, HUD, pop-ups, NPC chat card; 人は神 text at the start | pixel runner of OUR character (sprite `char/pixel_runner`), pop-ups "TOKEN +15", the shop sign reads 仙丹批发, a generic NPC (NOT Miku or any real character), NPC line e.g. 「这位仙友，要算力吗？」 with buttons 拒绝 / 接受 |
| Whiteboard | 59.17-72.08 | cyan whiteboard: props rising per syllable, label words, 它们本质上就是 banner (本质上 in coral), slot-swap props, then the text sequences B1-B3 with glyph swaps and push-in | props 咖啡 / 熬夜 / 提示词, then 仙丹 / 修仙 / 造物诗 (flat vector, no outlines, muted palette, parody labels allowed); text lines from bridge1/bridge2 |
| StoryA | 72.08-83.93 | VHS glitch → letterbox zoom-blur → HQ command room (she stands, foreground creatures, lyric in-world) → space with Earth and saucer → landing landscape with saucer, agents, SUVs | lyrics from pre2. Foreground creatures get small flat halos (like our observers). The saucer may carry an orange sunburst emblem (our motif, never a real logo) |
| StoryB | 83.93-97.60 | meet 1 (tilt up, 3/4), meet 2 (OTS men in black), meet 3 (surprised, big blurred hand), POV handshake, letterbox snap + bait-on-a-stick gag, gag wide shot with thought bubble | the bait is a 蟠桃 (immortal peach) dangling from a stick instead of a cat teaser; she ends up holding it, smug (pose `full_smug`); the thought-bubble doodle is a flat sunburst face with a ":3" mouth swatting at the peach. Chorus C is sung underneath with NO lyric text (as in the original). Keep rendering until 97.60 under ChorusD's slam |
| ChorusD | 97.17-108.50 | slam over the gag shot, orange panel wipe; 3D extruded slab letters for the scat words; professor and suit-man vignette with alien-glyph bubble; character rises; そう + black bar; mirrored 3D words; CRT stripes → white flash → black break, character sinks | NYA → HA LE LU YA tag (as chorus A). The professor holds the peach-on-a-stick (callback). Poses bust_point / bust_sing |
| Outro | 108.50-134.10 | black break; wave-warp reveal of the war room (character small behind the table, pawn figures with antennae, hologram board); 'Singer' then persona name typed and backspaced, laser sweeps; film transition; painterly Earth with typed credit; black credit cards; 感谢观看 / 祝您天天好运 | name typed: "Claude". Pawn figures get halos instead of antennae. Earth credit: "Lyrics & Video" / "Claude". Credit cards: 原曲 / 洛天依《人是猫》 词曲：张卡斯 · 形象设计 / @ZipZipPipe（Claude娘） · 音色 / AI 合成（Qwen3-TTS 音色设计 + RVC） · 填词 · 动画 / Claude. Then 感谢观看 / 祝您天天好运 |

Section boundary rules: hard cuts at 19.90, 38.83, 59.17 and 72.08. StoryB runs to 97.60 underneath ChorusD.
ChorusD starts at 97.17 with a TRANSPARENT background until its orange panel wipe covers the frame.

## 3. Characters (sprites in mv/public/char/<pose>/, manifests in mv/src/v3/char/<pose>.json, registered in Puppet.tsx POSES)
Existing: `bust_point` (pointing bust; faces serene, shout, sing_m, sing_o, pout, blink), `bust_sing` (fists at
chest; sing_closed, closed_m, happy), `full_front` (full body; serene, surprised).
Being made now by the asset agent (names are final; until a pose is registered, Puppet draws a placeholder):
- `full_front` new faces: sing_open, sing_o, puzzled, realize, blink, look_l, look_r, smile_open.
- `bed_sit`: sitting up in bed, legs under a flat lavender blanket, phone in both hands; base face sleepy
  (≡ eyes, wavy mouth). Faces: sleepy_open, wake.
- `peek`: head plus one hand peeking out from behind a vertical edge (rotate it in Remotion for the trunk-roll shot).
- `back_bust`: back view of head and shoulders (for the blurred over-the-shoulder shot).
- `full_smug`: full body, 3/4 view, one hand holding a thin stick (anchor `stick_tip`), the other hand at the chin,
  smug half-lidded smile.
- `pixel_runner`: pixel-art run-cycle frames `run_<i>.png` plus `pixel_runner.json` (not a Puppet pose).
Character rules (STYLE.md): orange hair, sunburst hair flower, amber star eyes, cream/black/gold outfit; no halo,
wings, cat ears or tail on HER. Use Puppet for the character (expressions, lip-sync from lyrics_full.json,
beat motion, charcoal silhouette shadow #242428).

## 4. Code rules (every builder)
- Song time inside a section: `const t = useSongTime(sf(SECTION.start));`. Use `cue(s)` for appearances, cuts,
  swaps and beat snaps. Motion runs on the 24 fps cadence (useSongTime already quantises).
- Reuse `theme.ts` (C colours, F fonts, easing, beat grid), `type.tsx` (Glyph, ShadowText, GlyphDrop,
  SliceGlitch, TypedTag, OutlineGhost, CutGlyph, ShockStrokes, GlitchBar), `Puppet.tsx`, `Observers.tsx`
  (haloed observers, SpeechBubble) and the phone/ and ChorusA.tsx code as examples.
- You OWN only your section files plus a folder `mv/src/v3/sections/<name>/` for helpers. Do not edit
  ChorusA.tsx, phone/*, Full.tsx, Root.tsx, Sample.tsx or other builders' sections. Puppet.tsx and char/*.json
  belong to the asset agent. In theme.ts and type.tsx you may ADD new exports at the end; never change existing ones.
- Generated scene art goes to `mv/public/gen/<section>/` (gitignored) and is loaded with staticFile().
- Fonts: only those in mv/public/fonts (see theme F). New Google fonts: add the download to
  mv/scripts/fetch-fonts.sh (raw.githubusercontent.com/google/fonts works) and register them like the others.
- Verify by rendering FullV3 stills at your section's frames and comparing them side by side with the original
  frames. `$SP/work/sample/int/scripts/stills.mjs` renders many stills from one bundle (read it for usage).
  `npx tsc --noEmit` must pass. Do NOT render the whole video, and do NOT git commit (the orchestrator does both).
- CPU has only 4 cores shared by several agents: keep still renders to the frames you need.

## 5. Paid generations (Replicate)
- Helper: `sys.path.insert(0, SP + '/scripts'); import rep; rep.run(model, input, out_dir, prefix, version=None)`.
  Local files are passed as "@/abs/path". See STYLE.md §4-5 for the edit technique, background removal and
  `$SP/scripts/cutout_clean.py`.
- Image models: google/nano-banana-2 (edits; 2K; aspect_ratio "match_input_image" or "16:9"; output_format png),
  google/nano-banana-pro (new images from text or references). Background remover version
  a029dff38972b5fda4ec5d75d7d1cd25aeff621d2cf4946a41055d7db66b80bc.
- Log EVERY paid call as one JSON line in `$SP/work/full/ledger.jsonl`:
  {"agent": "<you>", "model": "...", "purpose": "...", "ok": true|false}.
- Stay within your budget (given in your task). HTTP 402 or "insufficient credit" means STOP all paid calls and
  report it. Never generate real logos, brand marks or other franchises' characters. Put no text in generated
  images (add text in Remotion), except short parody labels on props.
- Style of generated scene art: match the original's look for that shot (flat vector with no outlines and a muted
  palette for vignettes, props and figures; painterly anime for the HQ/space/landing/war-room backgrounds),
  harmonised with our orange/cream/black/gold palette.
