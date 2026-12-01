// Syllable timing for Verse2 / Photos / Idle from data/lyrics_full.json (our text on the original vocal timing).
import full from "../../data/lyrics_full.json";
import type { Syl, Vowel } from "../../theme";

type RawSyl = { text: string; orig: string; start: number; end: number; vowel: string };
type RawSec = { sec: string; start: number; end: number; text: string; syllables: RawSyl[] };

const sections = (full as unknown as { sections: RawSec[] }).sections;

export const sylsOf = (sec: string): Syl[] => {
  const s = sections.find((x) => x.sec === sec);
  if (!s) return [];
  return s.syllables.map((y) => ({ text: y.text, start: y.start, end: y.end, vowel: y.vowel as Vowel }));
};

/** 惺忪惺忪缓存还未清零 (20.10-23.88) */
export const VERSE2 = sylsOf("verse2");
/** 收起光环开始微服私行 (23.74-26.88) */
export const VERSE3 = sylsOf("verse3");
/** 这无中生有的本领 / 和那呼风唤雨的神情 / 这开天辟地的行径 (26.84-36.18) */
export const PRE1 = sylsOf("pre1");
/** 似曾相识难道说 (36.06-39.28) */
export const PRE1B = sylsOf("pre1b");

/** onset of the n-th occurrence (0-based) of a syllable's text in a section */
export const onset = (syls: Syl[], text: string, n = 0, fallback = 0) => {
  let k = 0;
  for (const s of syls) {
    if (s.text === text) {
      if (k === n) return s.start;
      k++;
    }
  }
  return fallback;
};
