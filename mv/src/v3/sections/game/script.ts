// The game's deterministic "gameplay recording": camera scroll, runner, jumps, coins, obstacles, NPCs, HUD values.
// All times are song seconds; positions are logical pixels in world space (see street.ts).
import lyricsFull from "../../data/lyrics_full.json";
import type { Syl, Vowel } from "../../theme";

export const T0 = 52.07;
export const T1 = 59.17;

// ---------------------------------------------------------------- camera (scroll speed in logical px / s)
const smooth = (a: number, b: number, t: number) => {
  const q = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return q * q * (3 - 2 * q);
};
const speed = (t: number) => {
  let v = 150;
  v += (30 - 150) * smooth(54.6, 54.7, t) * (1 - smooth(54.95, 55.3, t)); // the hit: stop-and-go
  v += 60 * smooth(56.02, 56.12, t) * (1 - smooth(56.55, 56.85, t)); // boost pad
  v += -32 * smooth(56.8, 56.95, t) * (1 - smooth(57.8, 58.05, t)); // the NPC chat: easy pace
  return v;
};
const STEP = 1 / 240;
const N = Math.ceil((T1 + 1 - T0) / STEP);
const CAM = new Float64Array(N + 1);
for (let i = 0; i < N; i++) CAM[i + 1] = CAM[i] + speed(T0 + (i + 0.5) * STEP) * STEP;

export const camX = (t: number) => {
  const f = Math.max(0, Math.min(N - 1e-6, (t - T0) / STEP));
  const i = Math.floor(f);
  return CAM[i] + (CAM[i + 1] - CAM[i]) * (f - i);
};

// ---------------------------------------------------------------- runner
export const RUN_X = 96; // runner centre, logical px from the window's left edge
export const HIT_T = 54.66;
export const BOOST_T = 56.05;
export const runnerOffset = (t: number) => {
  const knock = -12 * smooth(HIT_T, HIT_T + 0.08, t) * (1 - smooth(54.95, 55.5, t));
  const boost = 10 * smooth(BOOST_T, BOOST_T + 0.2, t) * (1 - smooth(56.6, 57.0, t));
  return RUN_X + knock + boost;
};
export const runnerX = (t: number) => camX(t) + runnerOffset(t);

export type Jump = { at: number; dur: number; h: number };
export const JUMPS: Jump[] = [
  { at: 52.86, dur: 0.5, h: 30 },
  { at: 53.95, dur: 0.5, h: 32 },
  { at: 55.62, dur: 0.48, h: 30 },
  { at: 58.12, dur: 0.5, h: 30 },
];
/** height above the ground (logical px) */
export const jumpY = (t: number) => {
  for (const j of JUMPS) {
    if (t >= j.at && t < j.at + j.dur) {
      const q = (t - j.at) / j.dur;
      return j.h * 4 * q * (1 - q);
    }
  }
  return 0;
};
export const inJump = (t: number) => JUMPS.some((j) => t >= j.at && t < j.at + j.dur);

// ---------------------------------------------------------------- coins (each collected at its own time by construction)
export type Coin = { x: number; y: number; at: number; kind: "coin" | "shield" };
const CHEST = 18; // coin centre above the feet line
const coinsAt = (times: number[], kind: Coin["kind"] = "coin"): Coin[] =>
  times.map((at) => ({ x: runnerX(at) + 3, y: -(CHEST + jumpY(at)), at, kind }));
const row = (a: number, n: number, dt: number) => Array.from({ length: n }, (_, i) => a + i * dt);
const arc = (j: Jump, n: number) => Array.from({ length: n }, (_, i) => j.at + (j.dur * (i + 0.5)) / n);

/** the shield pickup and how long its bubble lasts (it pops just before the hit) */
export const SHIELD_T = 53.56;
export const SHIELD_END = 54.42;

export const COINS: Coin[] = [
  ...coinsAt(row(52.2, 6, 0.1)),
  ...coinsAt(arc(JUMPS[0], 5)),
  ...coinsAt([SHIELD_T], "shield"),
  ...coinsAt(row(53.66, 3, 0.09)),
  ...coinsAt(arc(JUMPS[1], 5)),
  ...coinsAt(row(54.48, 2, 0.08)),
  ...coinsAt(row(55.28, 3, 0.1)),
  ...coinsAt(arc(JUMPS[2], 5)),
  ...coinsAt(row(56.2, 6, 0.075)),
  ...coinsAt(row(57.3, 5, 0.1)),
  ...coinsAt(row(57.84, 3, 0.09)),
  ...coinsAt(arc(JUMPS[3], 5)),
  ...coinsAt(row(58.74, 5, 0.09)),
  // still ahead of the runner at the cut to the whiteboard
  ...coinsAt(row(59.3, 6, 0.09)),
];

// ---------------------------------------------------------------- obstacles + props on the ground
export type Prop = { kind: "cone" | "ticket" | "barrier" | "pad"; x: number };
export const PROPS: Prop[] = [
  { kind: "cone", x: runnerX(JUMPS[0].at + JUMPS[0].dur / 2) },
  { kind: "barrier", x: runnerX(JUMPS[1].at + JUMPS[1].dur / 2) },
  { kind: "ticket", x: runnerX(HIT_T) + 9 },
  { kind: "cone", x: runnerX(JUMPS[2].at + JUMPS[2].dur / 2) },
  { kind: "pad", x: runnerX(BOOST_T) - 2 },
  { kind: "cone", x: runnerX(JUMPS[3].at + JUMPS[3].dur / 2) },
];

// ---------------------------------------------------------------- NPCs
export type Npc = { kind: "sage" | "kid" | "girl"; x: number; walk: number; flip: boolean };
export const CARD_T = 56.97;
export const CARD_OUT = 57.85;
/** the 仙丹批发 vendor stands in front of the second shop, just ahead of the runner when the chat card pops */
export const SAGE_X = Math.round(runnerX(CARD_T) + 26);
export const NPCS: Npc[] = [
  { kind: "kid", x: runnerX(53.55) + 70, walk: -9, flip: true },
  { kind: "sage", x: SAGE_X, walk: 0, flip: true },
  { kind: "girl", x: runnerX(58.3) + 64, walk: -7, flip: true },
];
export const npcX = (n: Npc, t: number) => n.x + n.walk * (t - T0);

// ---------------------------------------------------------------- the street layout keyed to the gameplay
export const SHOPS = [262, SAGE_X + 50];
/** street trees, kept clear of the shop fronts */
export const TREES = [150, 352, 548, 760, 948, 1150, 1352, 1560, 1745].map((x) => {
  for (const s of SHOPS) if (Math.abs(x - s) < 66) return x < s ? s - 70 : s + 70;
  return x;
});
export const LAMPS = [70, 250, 452, 655, 858, 1052, 1250, 1455, 1655];
/** a parked white car on the road, passing at the end (as in the original) */
export const CARS = [Math.round(camX(59.0) + 165)];

// ---------------------------------------------------------------- HUD: MULT
export type HudEvent = { at: number; mult: number };
const buildMult = (): HudEvent[] => {
  const ev: { at: number; d: number; reset?: boolean }[] = [];
  for (const c of COINS) ev.push({ at: c.at, d: c.kind === "coin" ? 0.02 : 0.1 });
  ev.push({ at: HIT_T, d: 0, reset: true });
  ev.push({ at: BOOST_T, d: 0.2 });
  ev.sort((a, b) => a.at - b.at);
  let m = 1;
  const out: HudEvent[] = [{ at: T0 - 1, mult: 1 }];
  for (const e of ev) {
    m = e.reset ? 1 : Math.min(2.5, m + e.d);
    out.push({ at: e.at, mult: Math.round(m * 100) / 100 });
  }
  return out;
};
export const MULT = buildMult();
export const multAt = (t: number) => {
  let m = 1;
  for (const e of MULT) if (e.at <= t + 1e-6) m = e.mult;
  return m;
};

// ---------------------------------------------------------------- score pop-ups
export type Popup = { at: number; x: number; y: number; text: string; color: string };
export const POPUPS: Popup[] = [
  ...COINS.map((c) => ({
    at: c.at,
    x: c.x,
    y: c.y,
    text: c.kind === "coin" ? "TOKEN +15" : "SHIELD +1",
    color: c.kind === "coin" ? "#FFD84D" : "#7CF0C2",
  })),
  { at: BOOST_T, x: runnerX(BOOST_T), y: -40, text: "BOOST +0.2", color: "#E9A4FF" },
  { at: HIT_T + 0.02, x: runnerX(HIT_T), y: -44, text: "MISS", color: "#FF8A7A" },
];
export const POPUP_LIFE = 0.5;
/** lane (0..2) per pop-up: a pop-up that follows another within 0.3 s moves one lane up, so trails read as a cascade */
export const POPUP_LANE: number[] = (() => {
  const order = POPUPS.map((p, i) => [p.at, i]).sort((a, b) => a[0] - b[0]);
  const lane: number[] = new Array(POPUPS.length).fill(0);
  let prevAt = -1e9;
  let prevLane = -1;
  for (const [at, i] of order) {
    const l = at - prevAt < 0.3 ? (prevLane + 1) % 3 : 0;
    lane[i] = l;
    prevAt = at;
    prevLane = l;
  }
  return lane;
})();

// ---------------------------------------------------------------- the presenter's lip-sync: the post-chorus (人は神 / 絶対にそう)
type RawSyl = { text: string; start: number; end: number; vowel: string };
const post = (lyricsFull as unknown as { sections: { sec: string; syllables: RawSyl[] }[] }).sections.find((s) => s.sec === "post");
export const POST: Syl[] = (post?.syllables ?? []).map((s) => ({ text: s.text, start: s.start, end: s.end, vowel: s.vowel as Vowel }));
