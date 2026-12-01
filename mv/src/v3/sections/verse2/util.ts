// Shared helpers for the Verse2 / Photos / Idle sections (song 19.90-38.83 s).
// Everything is keyed to SONG seconds on the 24 fps animation grid (useSongTime / cue from theme.ts).
import type { CSSProperties } from "react";
import { Easing, interpolate, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import { F } from "../../theme";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** clamped linear (or eased) map of t over [a, b] -> [from, to] */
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
export const easeInOutQuad = Easing.inOut(Easing.quad);

/** heavy display type (Noto Sans SC Black), as the phone scene's giant glyphs and lavender columns */
export const heavy = (size: number, color: string): CSSProperties => ({
  fontFamily: F.sc,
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

// ---------------------------------------------------------------- narrative lyric font
// The original's narrative lyrics (tree scene, photos, 似曾相识) use a chunky rounded pop face.
// ZCOOL KuaiLe (SIL OFL, already fetched by scripts/fetch-fonts.sh) with a same-colour stroke is the closest free match.
export const POP = "V3PopKuaiLe";
loadFont({ family: POP, url: staticFile("fonts/ZCOOLKuaiLe-Regular.ttf") });

export const pop = (size: number, color: string, strokeK = 0.034): CSSProperties => ({
  fontFamily: POP,
  fontWeight: 400,
  fontSize: size,
  lineHeight: 1,
  color,
  whiteSpace: "nowrap",
  WebkitTextStroke: `${(size * strokeK).toFixed(1)}px ${color}`,
  paintOrder: "stroke fill",
});

/** deterministic hash noise in [0, 1) */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
