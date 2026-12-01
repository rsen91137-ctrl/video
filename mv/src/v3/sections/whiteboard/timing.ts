// Whiteboard (bridge, song 59.17-72.08 s): every cue, keyed to our syllables (lyrics_full.json bridge1/bridge2).
//
// Measured on the original (30 fps display frames, 24 fps animation):
//  - hard cut at 59.17 onto a cyan board (#54C8E0) whose hand-drawn border settles from 1.075x to 1x in 4 frames;
//    "说白了" flashes for 2 frames, then each label word appears ~2 frames before its syllable and its prop rises
//    one frame later from behind an invisible line (y~945) in ~0.3 s; props accumulate in three slots.
//  - 它们本质上就是 replaces the label row on 它; on each of 罐/猫/毛 the slot works like a slot-machine reel: the old
//    prop leaves upward (clipped at y~345) while the new one rises into the same slot, and the label swaps in place.
//  - 无论… banner on 无; everything fades 65.45-65.90 leaving the empty board.
//  - B: lead-in tilts in (12 deg, 25 % opacity) and drifts up; the big word rises in; only changed glyphs morph
//    (X模X样); lines dim to 50 % and stay; the border is pushed off screen (1 + 0.032/s from 66.0 s).
//  The original's text in 66.5-71 s lags its own vocal by 0.3-0.6 s; ours follows the syllables (the storyboard's
//  fix), with the original's choreography relative to each syllable.
import lyricsFull from "../../data/lyrics_full.json";

type RawSyl = { text: string; start: number; end: number };
type RawSection = { sec: string; syllables: RawSyl[] };
const sections = (lyricsFull as unknown as { sections: RawSection[] }).sections;

const sylsOf = (sec: string) => {
  const s = sections.find((x) => x.sec === sec);
  if (!s) throw new Error(`lyrics_full.json: no ${sec} section`);
  return s.syllables;
};
const B1 = sylsOf("bridge1");
const B2 = sylsOf("bridge2");

/** onset (song s) of syllable i of a bridge line; throws if the lyrics file no longer has that text there */
const on = (syls: RawSyl[], i: number, text: string) => {
  const s = syls[i];
  if (!s || s.text !== text) throw new Error(`whiteboard timing: expected ${text} at ${i}, got ${s?.text}`);
  return s.start;
};

/** display frame length */
export const DF = 1 / 30;

// ---------------------------------------------------------------- part A (props)
export const A = {
  cut: 59.17,
  /** the border settles from SETTLE_SCALE to 1 over this span */
  settleEnd: 59.3,
  /** syllables 咖 熬 提 */
  sylIn: [on(B1, 0, "咖"), on(B1, 2, "熬"), on(B1, 4, "提")] as const,
  banner1: on(B1, 7, "它"),
  /** syllables 仙 修 召 (the reel swaps) */
  sylSwap: [on(B1, 14, "仙"), on(B1, 16, "修"), on(B1, 18, "召")] as const,
  banner2: on(B1, 21, "无"),
  fadeFrom: 65.45,
  fadeTo: 65.9,
} as const;

/** label words lead their syllable by 2 display frames (as the original's 泡面 / 辣条) */
export const LABEL_LEAD = 2 * DF;

// ---------------------------------------------------------------- part B (kinetic type)
export const B = {
  leadIn: on(B2, 0, "人"),
  big: on(B2, 6, "装"),
  da1: on(B2, 10, "大"),
  da2: on(B2, 12, "大"),
  zhuangde: on(B2, 14, "装"),
  xiang1: on(B2, 16, "像"),
  xiang2: on(B2, 18, "像"),
  jue: on(B2, 20, "觉"),
  shenming: on(B2, 22, "神"),
  gao: on(B2, 25, "高"),
  zi: on(B2, 29, "自"),
  ping: on(B2, 32, "平"),
  dao: on(B2, 34, "到"),
  yi1: on(B2, 40, "一"),
  yi2: on(B2, 42, "一"),
} as const;
