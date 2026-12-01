// v3 theme: palette, fonts, 24 fps animation clock, beat grid and syllable data.
// Everything in v3 is keyed to SONG SECONDS (composition frame 0 = song 0.0 s).
import { useCurrentFrame, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import { CHORUS_A, VERSE_1, type Syl, type Vowel } from "./data/lyrics";

export { CHORUS_A, VERSE_1 };
export type { Syl, Vowel };

export const FPS = 30;
export const W = 1920;
export const H = 1080;
/** SampleV3 = song 0.0-19.9 s */
export const SAMPLE_FRAMES = 597;

// ---------------------------------------------------------------- palette
// Measured from the original MV (flat fills, std ~0).
export const C = {
  orange: "#EA9A20",
  purple: "#6C3C97",
  teal: "#57AEB1",
  white: "#F4F3FC", // text white
  grey: "#8F8F96", // the one flat offset copy behind slammed type
  charcoal: "#242428", // character silhouette shadow
  tag: "#2F2F33", // typed tag boxes
  block: "#35343B", // block behind そう
  echo: "#551A7C", // deep purple echo glyphs
  lavender: "#DCCEEA", // narrative lyric text
  observer: "#B9BCC7",
  observerShadow: "#8E93A3",
  observerTan: "#D9BE8E", // observers while they fade in (5.7-6.0)
  halo: "#F5C542",
  haloShadow: "#D49B1F",
  bubbleCream: "#F0CE92",
  bubbleInk: "#3C3C42",
  cream: "#FBE8E1", // phone frame, hand
  mint: "#B4E1E0", // phone screen
  claude: "#D97757", // app icon
} as const;

// ---------------------------------------------------------------- fonts
// All SIL OFL from github.com/google/fonts (fetched by scripts/fetch-fonts.sh).
export const F = {
  jp: "V3Dela", // Dela Gothic One: 人は神 / 絶対に / そう (kana + kanji)
  latin: "V3Montserrat", // geometric heavy sans for the giant scat glyph fragments (use weight 900)
  tag: "V3Oswald", // condensed light sans in the charcoal tags (use weight 300)
  sc: "V3NotoSC", // wide heavy gothic for Chinese lyrics (weights 100-900)
} as const;

loadFont({ family: F.jp, url: staticFile("fonts/DelaGothicOne-Regular.ttf") });
loadFont({ family: F.latin, url: staticFile("fonts/Montserrat.ttf"), weight: "100 900" });
loadFont({ family: F.tag, url: staticFile("fonts/Oswald.ttf"), weight: "200 700" });
loadFont({ family: F.sc, url: staticFile("fonts/NotoSansSC.ttf"), weight: "100 900" });

// ---------------------------------------------------------------- 24 fps clock
// The original animates at 24 fps inside a 30 fps file (one duplicated frame in every 5).
// ALL character and text motion uses animTime().
export const ANIM_FPS = 24;
export const animFrame = (frame: number) => Math.floor((frame * ANIM_FPS) / FPS + 1e-9);
export const animTime = (frame: number) => animFrame(frame) / ANIM_FPS;
/** song time (s) on the 24 fps grid; offsetFrames = global frame where the caller's Sequence starts */
export const useSongTime = (offsetFrames = 0) => animTime(useCurrentFrame() + offsetFrames);
/** one animation frame in seconds */
export const AF = 1 / ANIM_FPS;
/**
 * A discrete cue measured on the original's 30 fps display (song s) -> the 24 fps anim time shown on that display
 * frame. animTime() lags frame/30 by up to 0.8 AF, so `t >= s` fires one or two display frames late; `t >= cue(s)`
 * fires on display frame round(s*30) (or the next one when that frame repeats the previous anim frame), as in the
 * original, which uses the same floor pulldown (its duplicate pairs are 5m, 5m+1).
 * Use it for appearances, cuts, face/pose swaps and beat snaps; continuous motion keeps plain anim time.
 */
export const cue = (s: number) => {
  const n = Math.round(s * FPS - 1e-6);
  // display frames 5m and 5m+1 show the same anim frame: a cue on 5m+1 lands on 5m+2 (never a frame early)
  return animFrame(n - 1) < animFrame(n) ? animTime(n) : animTime(n + 1);
};
/** seconds -> 30 fps frame */
export const sf = (s: number) => Math.round(s * FPS);

// ---------------------------------------------------------------- beat grid
// 150 BPM, beats at 0.13 + 0.4 k s (measured hops at 1.73 s and 2.13 s).
export const BPM = 150;
export const BEAT = 60 / BPM;
export const BEAT0 = 0.13;
export const beatIndex = (t: number) => Math.floor((t - BEAT0) / BEAT + 1e-6);
export const beatStart = (k: number) => BEAT0 + k * BEAT;
/** seconds since the most recent beat */
export const sinceBeat = (t: number) => t - beatStart(beatIndex(t));

// ---------------------------------------------------------------- helpers
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** linear 0..1 progress of t over [a, a+dur] */
export const prog = (t: number, a: number, dur: number) => (dur <= 0 ? (t >= a ? 1 : 0) : clamp01((t - a) / dur));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);
export const easeInCubic = (p: number) => p * p * p;
export const easeOutQuad = (p: number) => 1 - (1 - p) * (1 - p);
export const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
export const easeInOutQuad = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
/** ease-out with a small overshoot (s=1.1 -> ~4.5 %) */
export const easeOutBack = (p: number, s = 1.1) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2);
/** deterministic pseudo random in [0,1) */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
/** syllable index active at t (start <= t < next start), or -1 */
export const sylAt = (syls: Syl[], t: number) => {
  let k = -1;
  for (let i = 0; i < syls.length; i++) if (syls[i].start <= t + 1e-6) k = i;
  return k;
};
