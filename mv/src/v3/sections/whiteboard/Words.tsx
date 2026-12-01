// Whiteboard type: very heavy white CJK glyphs (Noto Sans SC 900, thickened by a same-colour stroke) with a small
// hand-cut irregularity per glyph (rotation, baseline and size jitter), placed by their INK centre.
import React from "react";
import { F, rand } from "../../theme";

/** board colours measured on the original */
export const WB = {
  board: "#54C8E0",
  ink: "#FBFEFE",
  coral: "#E2706F",
} as const;

/** ink centre below the em-box top for Noto Sans SC at line-height 1 (ascent 1.16, descent 0.288, ink -0.86..+0.095) */
const INK_CY = 0.553;
/** horizontal condensing of every glyph */
const CONDENSE = 0.9;

export type GlyphProps = {
  ch: string;
  /** ink centre */
  cx: number;
  cy: number;
  size: number;
  color?: string;
  opacity?: number;
  /** extra transform (applied after the jitter) */
  dx?: number;
  dy?: number;
  rot?: number;
  scale?: number;
  /** jitter seed: same seed = same irregularity (keeps a glyph steady across frames) */
  seed?: number;
  /** jitter amount (1 = default) */
  jitter?: number;
};

/** one glyph; the jitter is deterministic per seed so a glyph never wobbles between frames */
export const WbGlyph: React.FC<GlyphProps> = ({ ch, cx, cy, size, color = WB.ink, opacity = 1, dx = 0, dy = 0, rot = 0, scale = 1, seed = 0, jitter = 1 }) => {
  if (opacity <= 0.001) return null;
  const jr = (rand(seed * 3.7 + 1.3) - 0.5) * 2 * 2.2 * jitter;
  const jy = (rand(seed * 5.1 + 2.9) - 0.5) * 2 * size * 0.03 * jitter;
  const jx = (rand(seed * 6.3 + 0.4) - 0.5) * 2 * size * 0.015 * jitter;
  const js = 1 + (rand(seed * 2.2 + 7.7) - 0.5) * 2 * 0.03 * jitter;
  // Noto's 一 is a full-width bar; the original's is ~0.8 em
  const cond = ch === "一" ? CONDENSE * 0.86 : CONDENSE;
  return (
    <div
      style={{
        position: "absolute",
        left: cx - size / 2,
        top: cy - INK_CY * size,
        width: size,
        height: size,
        fontFamily: F.sc,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1,
        textAlign: "center",
        whiteSpace: "pre",
        color,
        opacity,
        WebkitTextStroke: `${Math.min(size * 0.02, 4).toFixed(1)}px ${color}`,
        transformOrigin: `${size / 2}px ${INK_CY * size}px`,
        // the original's display face is a little narrower than Noto's square glyphs: condense to 90 %
        transform: `translate(${(jx + dx).toFixed(2)}px, ${(jy + dy).toFixed(2)}px) rotate(${(jr + rot).toFixed(2)}deg) scale(${(js * scale * cond).toFixed(4)}, ${(js * scale).toFixed(4)})`,
      }}
    >
      {ch}
    </div>
  );
};

/** a row of glyphs centred on cx (or starting at x0 when given), fixed pitch, optional per-glyph colours */
export const WordRow: React.FC<{
  text: string;
  cx?: number;
  x0?: number;
  cy: number;
  size: number;
  pitch: number;
  colors?: (string | undefined)[];
  opacity?: number;
  seed?: number;
  dy?: number;
}> = ({ text, cx = 960, x0, cy, size, pitch, colors, opacity = 1, seed = 0, dy = 0 }) => {
  const chars = Array.from(text);
  const first = x0 !== undefined ? x0 + size / 2 : cx - ((chars.length - 1) * pitch) / 2;
  return (
    <>
      {chars.map((ch, i) => (
        <WbGlyph key={i} ch={ch} cx={first + i * pitch} cy={cy} size={size} color={colors?.[i] ?? WB.ink} opacity={opacity} seed={seed + i * 1.618 + ch.charCodeAt(0) * 0.001} dy={dy} />
      ))}
    </>
  );
};
