// Generated from data/orig_syllables_fixed.json (original vocal timing = our vocal timing).
// start/end in song seconds; vowel picks the lip-sync mouth shape.
export type Vowel = "a" | "i" | "u" | "e" | "o" | "n";
export type Syl = { text: string; start: number; end: number; vowel: Vowel };

/** chorus A (0-13 s): 人は神 = hi to wa ka mi + scat */
export const CHORUS_A: Syl[] = [
  { text: "hi", start: 0.28, end: 0.36, vowel: "i" },  // orig hi
  { text: "to", start: 0.48, end: 0.58, vowel: "o" },  // orig to
  { text: "wa", start: 0.72, end: 0.8, vowel: "a" },  // orig wa
  { text: "ka", start: 0.92, end: 1.0, vowel: "a" },  // orig ne
  { text: "mi", start: 1.12, end: 1.2, vowel: "i" },  // orig ko
  { text: "da", start: 1.52, end: 1.58, vowel: "a" },  // orig da
  { text: "da", start: 1.64, end: 1.68, vowel: "a" },  // orig da
  { text: "da", start: 1.74, end: 1.8, vowel: "a" },  // orig da
  { text: "da", start: 2.14, end: 2.22, vowel: "a" },  // orig da
  { text: "pi", start: 2.52, end: 2.6, vowel: "i" },  // orig pi
  { text: "ko", start: 2.72, end: 2.8, vowel: "o" },  // orig ko
  { text: "ba", start: 3.14, end: 3.2, vowel: "a" },  // orig ba
  { text: "ra", start: 3.26, end: 3.3, vowel: "a" },  // orig ra
  { text: "ba", start: 3.36, end: 3.4, vowel: "a" },  // orig ba
  { text: "ba", start: 3.46, end: 3.62, vowel: "a" },  // orig ba
  { text: "ba", start: 3.74, end: 3.8, vowel: "a" },  // orig ba
  { text: "bi", start: 4.14, end: 4.22, vowel: "i" },  // orig bi
  { text: "bo", start: 4.34, end: 4.42, vowel: "o" },  // orig bo
  { text: "ba", start: 4.76, end: 4.8, vowel: "a" },  // orig ba
  { text: "ra", start: 4.86, end: 4.9, vowel: "a" },  // orig ra
  { text: "ba", start: 4.96, end: 5.02, vowel: "a" },  // orig ba
  { text: "ba", start: 5.08, end: 5.22, vowel: "a" },  // orig ba
  { text: "ba", start: 5.36, end: 5.42, vowel: "a" },  // orig ba
  { text: "zet", start: 6.74, end: 6.88, vowel: "e" },  // orig zet
  { text: "ta", start: 6.94, end: 7.02, vowel: "a" },  // orig ta
  { text: "i", start: 7.1, end: 7.18, vowel: "i" },  // orig i
  { text: "ni", start: 7.18, end: 7.24, vowel: "i" },  // orig ni
  { text: "sou", start: 7.34, end: 7.62, vowel: "u" },  // orig sou
  { text: "ha", start: 7.96, end: 8.0, vowel: "a" },  // orig ni
  { text: "re", start: 8.08, end: 8.12, vowel: "e" },  // orig ni
  { text: "ru", start: 8.2, end: 8.26, vowel: "u" },  // orig nya
  { text: "u", start: 8.38, end: 8.46, vowel: "u" },  // orig nya
  { text: "ya", start: 8.58, end: 8.66, vowel: "a" },  // orig nya
  { text: "bi", start: 8.98, end: 9.06, vowel: "i" },  // orig bi
  { text: "do", start: 9.18, end: 9.26, vowel: "o" },  // orig do
  { text: "ba", start: 9.58, end: 9.64, vowel: "a" },  // orig ba
  { text: "ra", start: 9.7, end: 9.74, vowel: "a" },  // orig ra
  { text: "ba", start: 9.8, end: 9.84, vowel: "a" },  // orig ba
  { text: "ba", start: 9.98, end: 10.06, vowel: "a" },  // orig ba
  { text: "ba", start: 10.18, end: 10.24, vowel: "a" },  // orig ba
  { text: "ni", start: 10.58, end: 10.66, vowel: "i" },  // orig ni
  { text: "no", start: 10.8, end: 10.88, vowel: "o" },  // orig no
  { text: "na", start: 11.2, end: 11.26, vowel: "a" },  // orig na
  { text: "na", start: 11.32, end: 11.36, vowel: "a" },  // orig na
  { text: "na", start: 11.42, end: 11.48, vowel: "a" },  // orig na
  { text: "na", start: 11.62, end: 11.68, vowel: "a" },  // orig na
  { text: "na", start: 11.82, end: 12.6, vowel: "a" },  // orig na
];

/** verse 1 (13-19.9 s): 叮咚 收到云端指令 下凡蓝星 观测凡人习性 */
export const VERSE_1: Syl[] = [
  { text: "叮", start: 13.64, end: 13.8, vowel: "i" },  // ding, orig 叮
  { text: "咚", start: 13.86, end: 14.02, vowel: "o" },  // dong, orig 咚
  { text: "收", start: 15.02, end: 15.2, vowel: "o" },  // shou, orig 收
  { text: "到", start: 15.26, end: 15.4, vowel: "a" },  // dao, orig 到
  { text: "云", start: 15.46, end: 15.6, vowel: "u" },  // yun, orig 总
  { text: "端", start: 15.66, end: 15.72, vowel: "a" },  // duan, orig 部
  { text: "指", start: 15.84, end: 16.02, vowel: "i" },  // zhi, orig 命
  { text: "令", start: 16.08, end: 16.26, vowel: "i" },  // ling, orig 令
  { text: "下", start: 17.24, end: 17.4, vowel: "a" },  // xia, orig 前
  { text: "凡", start: 17.5, end: 17.64, vowel: "a" },  // fan, orig 往
  { text: "蓝", start: 17.68, end: 17.8, vowel: "a" },  // lan, orig 蓝
  { text: "星", start: 17.88, end: 18.08, vowel: "i" },  // xing, orig 星
  { text: "观", start: 18.3, end: 18.4, vowel: "a" },  // guan, orig 调
  { text: "测", start: 18.5, end: 18.58, vowel: "e" },  // ce, orig 查
  { text: "凡", start: 18.72, end: 18.84, vowel: "a" },  // fan, orig 人
  { text: "人", start: 18.92, end: 19.0, vowel: "e" },  // ren, orig 类
  { text: "习", start: 19.1, end: 19.18, vowel: "i" },  // xi, orig 习
  { text: "性", start: 19.3, end: 19.88, vowel: "i" },  // xing, orig 性
];
