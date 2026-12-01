// Phone scene (song 13.0-19.9 s): palette, geometry and the 24 fps animation clock.
// All times are SONG seconds. The scene is mounted at composition frame 390 (= 13.0 s).
import type { CSSProperties } from "react";
import { Easing, interpolate } from "remotion";
import { F_SANS } from "../../lib";

/** Noto Sans SC (variable 100-900), loaded by lib.ts */
export const FONT = F_SANS;

export const T0 = 13.0;
/** song time on the 24 fps animation cadence (one duplicated frame in every 5) */
export const animTime = (frame: number) => T0 + Math.floor((frame * 24) / 30) / 24;
/** one animation step (s) */
export const STEP = 1 / 24;

// Measured from the original (flat fills).
export const PC = {
  bg: "#6C3C97",
  white: "#F4F3FC",
  echo: "#551A7C",
  lavender: "#DCCEEA",
  cream: "#FBE8E1",
  creamEdge: "#EFD6CC",
  bezel: "#84827C",
  mint: "#B4E1E0",
  island: "#596F71",
  screenText: "#F8FCFC",
  card: "#E5F4F4",
  cardTitle: "#4D5D5E",
  cardBody: "#77878A",
  icon: "#D97757",
  hand: "#F5EAE4",
  handShade: "#E7D3CA",
  handDeep: "#DCC4BA",
} as const;

// Phone geometry at rest (px, 1920x1080 frame).
export const PH = {
  x: 628,
  w: 660,
  top: 310,
  h: 1360, // runs off the bottom of the frame
  r: 86,
  side: 46, // cream border left/right
  topB: 28, // cream border top
  bezel: 8, // grey line around the screen
} as const;
export const SCREEN = {
  x: PH.x + PH.side + PH.bezel, // 682
  y: PH.top + PH.topB + PH.bezel, // 346
  w: PH.w - 2 * (PH.side + PH.bezel), // 552
} as const;

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const ramp = (t: number, a: number, b: number, from = 0, to = 1, easing?: (x: number) => number) =>
  interpolate(t, [a, b], [from, to], easing ? { ...CL, easing } : CL);

/** piecewise-linear lookup through measured [time, value] points (clamped) */
export const table = (t: number, pts: ReadonlyArray<readonly [number, number]>) =>
  interpolate(
    t,
    pts.map((p) => p[0]),
    pts.map((p) => p[1]),
    CL,
  );

export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeOutQuad = Easing.out(Easing.quad);

/** shared text style for the heavy Chinese display type */
export const heavy = (size: number, color: string): CSSProperties => ({
  fontFamily: FONT,
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1,
  color,
  whiteSpace: "nowrap",
});

/** thicken Noto Sans SC Black towards the original's chunkier display type (same-colour outline) */
export const embolden = (size: number, color: string): CSSProperties => ({
  WebkitTextStroke: `${(size * 0.024).toFixed(1)}px ${color}`,
});
