// Chorus B timing (song 38.83-52.07 s).
//
// Measured on the original MV: chorus B's PICTURE is a frame-exact copy of chorus A shifted by 1165 display frames
// (38.8333 s; mean abs grey-level difference < 1.1 / 255 between original frame n and n + 1165 for n = 0..388,
// i.e. up to song 51.77 s). After that the original keeps sinking the singer and holds empty purple until 52.07.
// So every visual event of our approved ChorusA is replayed at chorus-A LOCAL time tl = song time - 38.8333
// (1165 is a multiple of 5, so the 24 fps cadence and cue() land on the same display frames).
//
// The VOCAL of chorus B is not a copy: it sits ~0.05-0.55 s later than chorus A + 38.83 (lyrics_full.json,
// confirmed by onset cross-correlation of the original audio, best lag 38.89-38.94 s). Lip-sync and the per-syllable
// typed tags therefore follow chorus B's own syllables, converted to local time here.
import lyricsFull from "../../data/lyrics_full.json";
import type { Syl, Vowel } from "../../theme";
import { AF } from "../../theme";

/** display-frame offset between original chorus A and chorus B */
export const B_OFFSET_FRAMES = 1165;
/** the same offset in seconds (= 932 anim frames / 24) */
export const B_OFFSET = B_OFFSET_FRAMES / 30;

type RawSyl = { text: string; start: number; end: number; vowel: string };
type RawSection = { sec: string; syllables: RawSyl[] };

const raw = (lyricsFull as unknown as { sections: RawSection[] }).sections.find((s) => s.sec === "chorusB");
if (!raw) throw new Error("lyrics_full.json: no chorusB section");

/** chorus B syllables in SONG seconds */
export const CHORUS_B: Syl[] = raw.syllables.map((s) => ({ text: s.text, start: s.start, end: s.end, vowel: s.vowel as Vowel }));

/** chorus B syllables in chorus-A local seconds (what the copied shots and the Puppet lip-sync run on) */
export const CHORUS_B_LOCAL: Syl[] = CHORUS_B.map((s) => ({ ...s, start: s.start - B_OFFSET, end: s.end - B_OFFSET }));

const at = (i: number) => CHORUS_B_LOCAL[i].start;

/**
 * Typed tag chunk times (local s) = chorus B syllable onsets. A chunk whose syllable falls after the tag leaves
 * (the held final "na" at 51.2 s) is typed in the last frames before `hideAt`, one anim frame after its neighbour.
 */
const fit = (idx: number[], hideAt = Infinity) => {
  const out = idx.map(at);
  for (let i = out.length - 1; i >= 0; i--) {
    const latest = (i === out.length - 1 ? hideAt - 3 * AF : out[i + 1] - AF) - 1e-6;
    out[i] = Math.min(out[i], latest);
  }
  return out;
};

export const TAGS = {
  /** DALA DA DA on da da da da (syllables 5-8) */
  dala: fit([5, 6, 7, 8]),
  /** BALA BA BA BA (piko shot), syllables 11-15 */
  bala1: fit([11, 12, 13, 14, 15]),
  /** BALA BA BA BA (bibo shot), syllables 18-22; the tag leaves at 5.7 */
  bala2: fit([18, 19, 20, 21, 22], 5.7),
  /** HA LE LU YA on ha re ru ya (syllables 28, 29, 30, 32; 31 "u" is a slur) */
  hallelujah: fit([28, 29, 30, 32]),
  /** BALA BA BA BA (bido shot), syllables 35-39 */
  bala3: fit([35, 36, 37, 38, 39]),
  /** NALA NA NA NA, syllables 42-46; the tag leaves with the glyphs at 12.1 */
  nala: fit([42, 43, 44, 45, 46], 12.1),
};

// ---------------------------------------------------------------- the ending (measured on the original, local s)
/**
 * Background hue journey amber -> mauve -> purple, one key per 24 fps anim frame (original frames 1528-1554).
 * Before the first key the background is the chorus orange.
 */
export const END_BG: [number, string][] = [
  [12.0417, "#EA9A20"],
  [12.0833, "#DC8F20"],
  [12.125, "#D28A26"],
  [12.1667, "#C7852D"],
  [12.2083, "#C6832C"],
  [12.25, "#B87732"],
  [12.2917, "#B07438"],
  [12.3333, "#AD713E"],
  [12.375, "#A16C42"],
  [12.4167, "#8F5D59"],
  [12.4583, "#895861"],
  [12.5, "#81546A"],
  [12.5417, "#794E70"],
  [12.5833, "#634183"],
  [12.625, "#5C3C8C"],
  [12.7083, "#5D3D8D"],
  [12.875, "#5B3D8D"],
  [12.9167, "#5A3E8D"],
  [12.9583, "#583488"],
];

/** text clears and the singer opens her eyes (excited) on original frame 1530 = song 51.00 */
export const END_EYES = 51.0 - B_OFFSET;
/** the faint outline ghost of the last word lingers two frames after the glyphs leave */
export const END_GHOST_UNTIL = 51.04 - B_OFFSET;
/** sink-out: starts ~51.29, quadratic ease-in (fits the measured head-top track within ~40 px), gone by ~51.77 */
export const END_SINK = { at: 51.29 - B_OFFSET, dur: 0.5, dist: 1100 };
