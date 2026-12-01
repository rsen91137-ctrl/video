// Typewriter credits: a small geometric extra-bold line ('Singer' / 'Lyrics & Video') with an underscore cursor,
// a block cursor that blinks on the next line, then the big name typed in chunks and later backspaced.
import React from "react";
import { C, F, cue } from "../../theme";
import { CUT_ASCENT, CUT_GLYPHS, CUT_UPM } from "./cutGlyphs";

const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0 };

/** the visible text at t: [time, text] keys sampled on the original's display frames */
export const typed = (t: number, keys: [number, string][]) => {
  let v = "";
  for (const [s, txt] of keys) if (t >= cue(s) - 1e-6) v = txt;
  return v;
};
export const within = (t: number, a: number, b: number) => t >= cue(a) - 1e-6 && t < cue(b) - 1e-6;

/** small line, centred on cx; baseline at y; optional underscore cursor after the text */
export const SmallLine: React.FC<{ text: string; full: string; cx: number; baseline: number; size?: number; color?: string; underscore?: boolean }> = ({
  text,
  full,
  cx,
  baseline,
  size = 86,
  color = "#F4F6F8",
  underscore,
}) => {
  // lay the text out left-aligned at the position the FULL text would take when centred (typing grows to the right)
  const style: React.CSSProperties = {
    fontFamily: F.latin,
    fontWeight: 800,
    fontSize: size,
    lineHeight: 1,
    whiteSpace: "pre",
    letterSpacing: -0.5,
  };
  return (
    <div style={{ ...abs, width: 1920, top: baseline - size * 0.858, display: "flex", justifyContent: "center" }}>
      <div style={{ position: "relative" }}>
        <span style={{ ...style, color: "transparent" }}>{full}</span>
        <span style={{ ...style, ...abs, color, textShadow: "0 3px 10px rgba(0,0,0,0.35)" }}>
          {text}
          {underscore ? <span style={{ color }}>_</span> : null}
        </span>
      </div>
    </div>
  );
};

/** white block cursor */
export const BlockCursor: React.FC<{ x: number; y: number; w: number; h: number; color?: string }> = ({ x, y, w, h, color = "#EEF3F8" }) => (
  <div style={{ ...abs, left: x, top: y, width: w, height: h, background: color, opacity: 0.92 }} />
);

// ---------------------------------------------------------------- the big cut-paper name
/** per-letter jitter (deg, px) so it reads hand-cut */
const JIT: [number, number][] = [
  [-3.5, 6],
  [2.5, -4],
  [-2, 8],
  [3, -2],
  [-2.5, 5],
  [3.5, -6],
];

export const CutName: React.FC<{ n: number; x: number; baseline: number; unit: number; color?: string; newest?: number; cursor?: boolean }> = ({
  n,
  x,
  baseline,
  unit,
  color = "#DCE8F2",
  newest = -1,
  cursor,
}) => {
  let cx = x;
  const items: React.ReactNode[] = [];
  CUT_GLYPHS.forEach((g, i) => {
    if (i < n) {
      const [rot, dy] = JIT[i % JIT.length];
      const w = g.adv * unit;
      const fresh = i >= newest && newest >= 0;
      items.push(
        <g
          key={i}
          transform={`translate(${cx} ${baseline - CUT_ASCENT * unit + dy}) rotate(${rot} ${w / 2} ${CUT_ASCENT * unit * 0.6}) scale(${unit})`}
          opacity={fresh ? 0.7 : 1}
        >
          <path d={g.d} fill={color} fillRule="nonzero" />
        </g>,
      );
    }
    if (i < n) cx += g.adv * unit;
  });
  return (
    <svg width={1920} height={1080} style={{ ...abs, overflow: "visible", filter: "drop-shadow(0 10px 14px rgba(0,0,0,0.38))" }}>
      {items}
      {cursor ? <rect x={cx + 22} y={baseline - 56} width={170} height={56} fill={color} /> : null}
    </svg>
  );
};

/** total advance width of the first n cut glyphs */
export const cutWidth = (n: number, unit: number) => CUT_GLYPHS.slice(0, n).reduce((a, g) => a + g.adv * unit, 0);
export const CUT_N = CUT_GLYPHS.length;
export { CUT_UPM };

/** the Earth credit's big blocky name (Dela Gothic One), typed per letter */
export const BlockName: React.FC<{ text: string; full: string; cx: number; top: number; size: number; color?: string; cursor?: boolean; fresh?: boolean }> = ({
  text,
  full,
  cx,
  top,
  size,
  color = "#DCE6EF",
  cursor,
  fresh,
}) => {
  const style: React.CSSProperties = { fontFamily: F.jp, fontSize: size, lineHeight: 1, whiteSpace: "pre", letterSpacing: size * -0.02 };
  const last = text.slice(-1);
  return (
    <div style={{ ...abs, width: 1920, top, display: "flex", justifyContent: "center", left: cx - 960 }}>
      <div style={{ position: "relative" }}>
        <span style={{ ...style, color: "transparent" }}>{full}</span>
        <span style={{ ...style, ...abs, color, filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.45))" }}>
          {fresh ? text.slice(0, -1) : text}
          {fresh ? <span style={{ filter: "blur(5px)", opacity: 0.8 }}>{last}</span> : null}
          {cursor ? (
            <span style={{ display: "inline-block", width: size * 0.38, height: size * 0.14, marginLeft: size * 0.06, background: C.white, opacity: 0.92 }} />
          ) : null}
        </span>
      </div>
    </div>
  );
};
