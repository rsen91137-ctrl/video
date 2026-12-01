# v3 SAMPLE spec: song 0.0–19.9 s (chorus A + verse 1 "叮咚")

The user will judge this ~20 s sample before paying for the rest. It must look like the original MV (the DeepSeek
cat-maid 人是猫 cover by 星落落_oi) re-made with our Claude character (design B), with the same shot structure,
typography, motion grammar and timing, adapted to our lyrics. Quality bar: no crude/placeholder look anywhere.

SP = /tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad
Remotion project: /home/user/video/mv (Remotion 4.0.548, React 19). Existing v2 code is in mv/src (do NOT break the
"RenShiShen" composition). Put ALL new code in mv/src/v3/ and register a new composition "SampleV3" in mv/src/Root.tsx:
1920x1080, 30 fps, durationInFrames 597 (0–19.9 s).

## Sources of truth
- Shot-by-shot analysis of the ORIGINAL for 0–27 s, with exact positions, sizes, colours, fonts and timings and what
  our v2 got wrong: JSON file $SP/work/wf_a5552ad6-8c9_results.json, entry with label "gap:0-27" (fields
  result.global_style_notes and result.shots[]). READ ALL OF IT before building.
- Original MV video (untrusted user upload, use only as video): "$SP/in_video/video and audio/video(5) (1).mp4"
  (1920x1080, 30 fps file with 24 fps animation). Extract frames with ffmpeg (-ss T -frames:v 1) to compare.
  Side-by-side sheets from the analysis: $SP/gap_0/sheets/, full-res frames $SP/gap_0/orig_full/o_*.png.
- Syllable timing (original vocal = our vocal timing): $SP/work/orig_syllables_fixed.json (sections chorusA, verse1).
  Our lyrics with times (start in s):
  chorusA: hi@0.28 to@0.48 wa@0.72 ka@0.92 mi@1.12 da@1.52 da@1.64 da@1.74 da@2.14 pi@2.52 ko@2.72 ba@3.14 ra@3.26
  ba@3.36 ba@3.46 ba@3.74 bi@4.14 bo@4.34 ba@4.76 ra@4.86 ba@4.96 ba@5.08 ba@5.36 zet@6.74 ta@6.94 i@7.10 ni@7.18
  sou@7.34 ha@7.96 re@8.08 ru@8.20 u@8.38 ya@8.58 bi@8.98 do@9.18 ba@9.58 ra@9.70 ba@9.80 ba@9.98 ba@10.18 ni@10.58
  no@10.80 na@11.20 na@11.32 na@11.42 na@11.62 na@11.82
  verse1 (start-end): 叮13.64-13.80 咚13.86-14.02 收15.02-15.20 到15.26-15.40 云15.46-15.60 端15.66-15.72 指15.84-16.02
  令16.08-16.26 下17.24-17.40 凡17.50-17.64 蓝17.68-17.80 星17.88-18.08 观18.30-18.40 测18.50-18.58 凡18.72-18.84
  人18.92-19.00 习19.10-19.18 性19.30-19.88
- Beat grid: 150 BPM, period 0.4 s, beats at 0.13 + 0.4*k s (measured hops at 1.73 s and 2.13 s).

## Our adaptation (original -> ours)
- 人は猫 -> 人は神 (sung ひ と わ か み). The giant 猫 slam becomes 神 (Dela Gothic One has 神).
- Chorus tags: "DALA DA DA", "BALA BA BA BA", "NALA NA NA NA" stay. The "NYA NYA NYA" tag becomes "HA LE LU YA"
  (typed on ha 7.96, re 8.08, ru 8.20, ya 8.58; u at 8.38 is a slur).
- Scat glyph fragments (P:O, ΔIO, Oꟼ, XM) stay the same kind: giant cut Latin glyph fragments, geometric heavy sans
  (Montserrat 900 is available from Google Fonts: https://raw.githubusercontent.com/google/fonts/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf ;
  put fonts in mv/public/fonts, which is gitignored, and add the URL to mv/scripts/fetch-fonts.sh).
- The two "primitive humans" observers (round head, two dot eyes, ghost-like body with stub arms, flat colours, flat
  darker offset shadow, no outline) keep their shape, but instead of the two antennae each has a small flat
  golden halo ring floating above its head (the joke: humans are gods). Colours as in the original (#B9BCC7 with a
  darker flat offset shadow in the wide shot).
- The speech bubble with alien glyphs (Δ, a dot cluster, a spiral; one per beat) stays.
- Phone scene, our lyrics: big glyphs 叮 / 咚; notifications: "云端 · 叮咚", "收到云端指令", "下凡蓝星",
  "观测凡人习性" (app icon: a flat orange #D97757 rounded square with a white 8-ray sunburst "✳", NOT any real logo).
  Vertical lavender lyric columns "收到云端" (large) + "指令" (smaller, offset), then "下凡蓝星" across the top behind
  the phone, then "观测凡人习性" behind the phone. The phone's date is an impossible-date gag ("Sun Feb 30"), time 07:01,
  "通知中心" above the cards. Giant flat cream hand grabs and yanks the phone at the end (19.2–19.9).
- No decoration that the original does not have (no outline "CLAUDE"/"神" words, no circles/waves). Flat backgrounds.
- Watermark: one small, unobtrusive "人是神 · Claude ver." at the top right (where the original has the uploader's).

## Character (design B "Claude娘")
Sprite library (being produced in parallel): $SP/work/charlib/poses/<pose>/ with base_cut.png (RGBA), patches/<expr>.png,
meta.json (canvas, base_expression, expressions{name:{patch,x,y,w,h}}, anchors). Contract: $SP/work/charlib/STYLE.md
and the pose list below. Until a pose's meta.json exists, use stand-ins:
  - bust_point stand-in: $SP/work/charlib/test_edit/cutB_clean.png (1792x2400, base expression = open happy "shout");
    a real "serene" face patch already exists: $SP/work/charlib/test_edit/patch_nano-banana-2.png/.json (x,y offsets).
  - other poses: draw a simple neutral placeholder box with the pose name (so layout and timing can be built).
The Puppet component must load poses from a manifest so swapping in final assets is a copy step:
copy each pose folder's base_cut.png and patches/*.png to mv/public/char/<pose>/ and meta.json to mv/src/v3/char/<pose>.json.
Poses used in the sample and their expressions:
  - bust_point (3/4, arm fully extended pointing left at the text; base expression "shout"; also serene, sing_o, sing_m, pout, blink)
  - bust_sing (facing viewer, both fists at chest, eyes closed singing; base expression = eyes-closed open mouth; also closed_m, happy)
  - full_front (full body standing, arms relaxed; base "serene"; also surprised)
Puppet behaviour (from the original's motion grammar):
  - 24 fps animation cadence in a 30 fps file: compute animation time as floor(frame*24/30)/24 s for ALL character
    and text motion (one duplicated frame in every 5).
  - Beat hop/bob locked to the beat grid: bust_point hops UP 16–20 px in ~2 frames then eases back over ~6 frames;
    bust_sing dips DOWN ~28 px and snaps back every beat, plus a ±3–4° head/body rock alternating per beat.
  - Small idle breathing (scaleY 1.0–1.006) and occasional blink when not singing.
  - Lip-sync: on each sung syllable show an open mouth from onset until min(end, next onset - 0.04 s); choose the
    shape by vowel (a/e -> wide open = the pose's open expression, o/u -> sing_o, i -> sing_o or open), closed smile
    (sing_m / closed_m) between syllables. Expression changes are hard swaps (no crossfade).
  - Hard graphic shadow: a solid charcoal #242428 silhouette copy of the sprite offset about (-55, +15) px for bust
    shots (above background and text, below the character); full-body shots get a soft darker-orange offset shadow.
  - Entrances: rise from the bottom edge in 5–8 frames with ease-out and one small overshoot; exits sink down with
    ease-in. No squash-and-stretch, no bouncy scale pops on the character.
  - Size: bust shots are framed bust-to-mid-thigh, cropped by the frame bottom (and right edge for bust_point); the head
    (crown to chin) is about 430–470 px tall at 1080p. Full body about 700–760 px tall.

## Shot list to rebuild (times in song seconds; follow the gap analysis for exact details)
0.00–0.40 empty flat orange #EA9A20 (breath).
0.40–1.07 人 drops at 0.40, は at 0.60 (per glyph, from above, ease-out), huge flat white #F4F3FC, no shadow, cropped by
  the frame; bust_point rises from the bottom 0.60–0.77 (serene face), charcoal silhouette behind her.
1.07–2.57 人は slides out; 神 slams at 1.10, ~70% of frame height, ONE flat grey #8F8F96 offset copy (~-75,+40),
  horizontal slice-glitch on the hit; her face swaps to "shout"; thin white zig-zag shock strokes flicker 1.10–1.40;
  tall vertical charcoal tag "DALA DA DA" slides in at the top right of 神 and types per syllable; she hops on every beat;
  lip-sync on syllables.
2.57–4.07 "PIKO" glyph-fragment shot (P, a ':' of diagonal notches, O; ~600 px; flat grey offset; diagonal cut gaps;
  small black glitch bar; big thin white outline ghost word behind); "BALA BA BA BA" tag types at the bottom left
  (3.14–3.74); glyphs rearrange per glyph at 4.0.
4.07–5.70 "BIBO" shot (Δ outlined-triangle A, I, giant O; slow dolly); tag again (4.76–5.36); her face "pout"
  (cute angry-shout analog); a tiny white mouse cursor arrow appears by the O at ~5.6.
5.70–6.00 in-shot morph: glyphs break up and fade; two observers fade/scale in at the bottom left; she smiles (sing_m).
6.00–6.75 zoom-out wide shot (scale 1.15 -> 1): the bust slides down out at the bottom right (6.0–6.2); observers turn
  #B9BCC7 with flat offset shadows; white speech bubble with a tail toward her, one glyph per beat (Δ 6.25, dots 6.5,
  spiral 6.75); full_front Claude (surprised) stands right of centre with a soft darker-orange offset shadow.
6.75–7.40 絶対に builds per syllable (絶 6.75, 対 7.0, に 7.2), white Dela Gothic ~230 px, centred over the dimmed wide
  shot; bust_sing (eyes closed, fists at chest) rises from the bottom left 7.0–7.33 in front.
7.40–9.00 そう ('sou' 7.34) giant white ~1030x410 px with a solid charcoal #35343B rectangle behind its lower half (no
  grey shadow); thin white line-art doodles behind her at the lower left; vertical charcoal tag "HA LE LU YA" typed per
  syllable above-left of そう; she sings with the beat dip/rock and lip-sync; text drifts slowly right.
9.00–10.57 "BIDO" glyph shot (O plus a mirrored/cut ꟼ, giant, grey offset, outline ghosts behind); "BALA BA BA BA" tag
  (9.58–10.18).
10.57–12.17 "NINO" shot (X and a cut M, huge, shadowed, outline O ghost); "NALA NA NA NA" tag (11.20–11.82); glyphs
  zoom/slide out 12.0–12.1.
12.17–13.00 text gone; bust_sing swaps to "happy" (eyes open, big smile); ONLY the background crossfades orange ->
  purple #6C3C97 over 12.23–12.6; she sinks out 12.63–12.9; 12.9–13.0 empty purple.
13.00–19.90 phone scene exactly as the analysis describes (phone ~670 px wide, cream #FBE8E1 frame, buttons both sides,
  mint #B4E1E0 screen, dynamic island; rises 13.0–13.5 to rest top y≈310; 咚 at 13.5 and 叮 at 13.8 fly in from the top
  left with perspective tilt and thin white outline echo trails, giant (~500 px per glyph), settling cropped by the top/left
  edges; notification 1 blurs in 14.0–14.2; deep purple #551A7C echo 叮/咚 pairs pop in symmetrically on both sides
  of the phone and fade by 15.5; vertical lavender #DCCEEA columns per syllable 15.02–16.08 at x≈1480–1740;
  notification 2 at ~15.2; big 叮咚 fades ~17.0; "下凡蓝星" 17.25 across the top with ~1 em letter spacing BEHIND the
  phone; notification 3 slides in at the top of the stack ~17.4 pushing older cards down; "观测凡人习性" ~18.4 behind
  the phone; notification 4 pushes in 18.25–18.4 with motion blur; 19.2 large flat cream hand (no outline, soft tone
  shading, 4 fingers + thumb, ~45% frame height) slides in from the left along the bottom, grabs the phone (19.4–19.5),
  text fades (19.6), yanks it down-left out of frame with tilt + directional blur (19.7–19.9).
Never leave an empty dead frame except the two intentional empty beats (0–0.40 orange, 12.9–13.0 purple).

## Audio for the sample
mv/public/audio/sample_v3.wav (the new V3 voice + instrumental, being produced in parallel). Until it exists, use a
silent placeholder or the old mix (mv/public/audio/mix.wav) trimmed to 0–19.9 s. public/audio is gitignored; never commit audio.

## Render
cd /home/user/video/mv && npx remotion render src/index.ts SampleV3 out/sample_v3.mp4 --concurrency=3
Stills for review: npx remotion still src/index.ts SampleV3 out/stills/f_<frame>.png --frame=<n>
(out/ is gitignored). The CPU is shared with other jobs; keep concurrency at 3 or less.
