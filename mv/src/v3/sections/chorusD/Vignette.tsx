// The professor and suit-man vignette (song 102.67-104.30): flat vector figures with no outlines on plain orange,
// a cream speech bubble that types alien glyphs, red-orange "??" over the professor, and the callback gag:
// the professor holds a stick with an immortal peach (蟠桃) dangling from a string instead of a cat teaser.
import React from "react";
import { Img, staticFile } from "remotion";
import { AF, clamp01, cue, easeOutCubic, prog } from "../../theme";
import { abs, steps } from "./kit";

// sprite sizes (public/gen/chorusD/*.png, 8 px margin): professor 751x1171, suit man 732x1282
const SCALE = 0.611;
const PROF = { x: 452, y: 292, w: 751, h: 1171 };
const SUIT = { x: 990, y: 223, w: 732, h: 1282 };
/** the stick's upper-right end in professor sprite px */
const STICK_TIP: [number, number] = [736, 244];
export const tipXY = (): [number, number] => [PROF.x + STICK_TIP[0] * SCALE, PROF.y + STICK_TIP[1] * SCALE];

const INK = "#3C3C42";

/** immortal peach: flat pastel shapes, no outline; (0,0) = where the string attaches */
const Peach: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    {/* stem knot + leaves */}
    <path d="M-2 0 L2 0 L3 10 L-3 10 Z" fill="#7A5A3A" />
    <path d="M2 8 C 20 -2 40 2 46 12 C 30 20 12 18 2 8 Z" fill="#7FAF6A" />
    <path d="M2 8 C 14 6 30 8 46 12" fill="none" stroke="#5E8F52" strokeWidth={2} strokeLinecap="round" />
    <path d="M-2 9 C -16 2 -30 6 -34 14 C -22 18 -10 16 -2 9 Z" fill="#94C27C" />
    {/* body: round with a pointed tip at the bottom, pink blush on the right */}
    <path d="M0 10 C 34 10 46 40 40 62 C 34 82 14 92 0 104 C -14 92 -34 82 -40 62 C -46 40 -34 10 0 10 Z" fill="#F7C9B4" />
    <path d="M6 14 C 34 18 44 42 38 62 C 32 80 16 90 0 104 C 10 86 22 62 6 14 Z" fill="#F08E8A" />
    <path d="M0 16 C 8 40 8 70 0 102" fill="none" stroke="#E4796F" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
    <ellipse cx={-20} cy={44} rx={8} ry={12} fill="#FFF3EA" opacity={0.75} />
  </g>
);

/** stick-end string with the peach, swinging like a slow pendulum */
const PeachOnString: React.FC<{ t: number; len?: number }> = ({ t, len = 118 }) => {
  const [tx, ty] = tipXY();
  const ang = 7 * Math.sin((2 * Math.PI * (t - 102.6)) / 1.3); // degrees
  return (
    <svg width={1920} height={1080} style={{ ...abs, overflow: "visible" }}>
      <g transform={`translate(${tx} ${ty}) rotate(${ang})`}>
        <line x1={0} y1={0} x2={0} y2={len} stroke="#2B2B30" strokeWidth={2.2} />
        <g transform={`translate(0 ${len})`}>
          <Peach s={0.72} />
        </g>
      </g>
    </svg>
  );
};

// ---------------------------------------------------------------- alien glyphs: Δ, ஃ, ◎
const Glyphs: React.FC<{ t: number; cx: number; cy: number; times: [number, number, number] }> = ({ t, cx, cy, times }) => {
  const s = 44;
  return (
    <g>
      {t >= cue(times[0]) ? (
        <path
          d={`M${cx - 70} ${cy - 0.46 * s} L${cx - 70 + 0.5 * s} ${cy + 0.4 * s} L${cx - 70 - 0.5 * s} ${cy + 0.4 * s} Z`}
          fill="none"
          stroke={INK}
          strokeWidth={6}
          strokeLinejoin="miter"
        />
      ) : null}
      {t >= cue(times[1]) ? (
        <g fill={INK}>
          <circle cx={cx - 4} cy={cy - 12} r={6} />
          <circle cx={cx - 16} cy={cy + 12} r={6} />
          <circle cx={cx + 8} cy={cy + 12} r={6} />
        </g>
      ) : null}
      {t >= cue(times[2]) ? (
        <g fill="none" stroke={INK} strokeWidth={4}>
          <circle cx={cx + 62} cy={cy} r={19} />
          <circle cx={cx + 62} cy={cy} r={9} />
        </g>
      ) : null}
    </g>
  );
};

/** cream bubble with a tail toward the suit man; translucent cream first, opaque white from `whiteAt` */
const Bubble: React.FC<{ t: number; cx: number; cy: number; whiteAt: number; times: [number, number, number] }> = ({ t, cx, cy, whiteAt, times }) => {
  const rx = 150;
  const ry = 112;
  const w = clamp01((t - cue(whiteAt)) / (2 * AF) + 0.5);
  const white = t >= cue(whiteAt) - 1e-6 ? w : 0;
  const fadeIn = clamp01((t - cue(102.93)) / 0.12);
  const fill = white > 0 ? `rgba(250,248,244,${0.75 + 0.25 * white})` : `rgba(245,232,205,${0.86 * fadeIn})`;
  return (
    <svg width={1920} height={1080} style={{ ...abs }}>
      <g fill={fill}>
        <path d={`M${cx + rx * 0.62} ${cy + ry * 0.42} L${cx + rx * 1.28} ${cy + ry * 0.55} L${cx + rx * 0.84} ${cy + ry * 0.08} Z`} />
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
      </g>
      <Glyphs t={t} cx={cx - 8} cy={cy - 6} times={times} />
    </svg>
  );
};

/** hand-drawn red-orange "??" with a slight bob */
const Quest: React.FC<{ t: number; x: number; y: number }> = ({ t, x, y }) => {
  const bob = Math.sin((2 * Math.PI * (t - 103.2)) / 0.8) * 4;
  const q = (dx: number, dy: number, s: number, key: string) => (
    <g key={key} transform={`translate(${dx} ${dy}) scale(${s})`} fill="none" stroke="#E06A48" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.88}>
      <path d="M0 18 C 0 -6 40 -8 40 16 C 40 34 20 34 20 52 L20 60" />
      <circle cx={20} cy={80} r={4.5} fill="#E06A48" stroke="none" />
    </g>
  );
  return (
    <svg width={220} height={180} style={{ ...abs, left: x, top: y + bob, overflow: "visible" }}>
      {q(0, 0, 1, "a")}
      {q(54, 22, 0.82, "b")}
    </svg>
  );
};

export const Vignette: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(102.667) || t >= 104.32) return null;
  // figures cross-dissolve in behind the dropping singer (they read brownish while translucent), snap to full at 102.90
  const inQ = t >= cue(102.9) ? 1 : steps(t, [[102.667, 0.25], [102.7, 0.38], [102.733, 0.52], [102.767, 0.66], [102.8, 0.74], [102.867, 0.82]], 0);
  // fade out under 本当に / そう
  const outQ = 1 - clamp01((t - 103.95) / 0.35);
  const o = inQ * outQ;
  // they slide up into place while they fade in (measured: head top 480 -> 380 -> 340)
  const rise = 140 * (1 - easeOutCubic(clamp01((t - 102.667) / 0.38)));
  const fig = (src: string, p: { x: number; y: number; w: number; h: number }) => (
    <Img src={staticFile(src)} style={{ ...abs, left: p.x, top: p.y, width: p.w * SCALE, height: p.h * SCALE }} />
  );
  return (
    <div style={{ ...abs, width: 1920, height: 1080, opacity: o, transform: `translateY(${rise}px)` }}>
      {fig("gen/chorusD/suitman.png", SUIT)}
      {fig("gen/chorusD/professor.png", PROF)}
      <PeachOnString t={t} />
      {t >= cue(102.933) ? <Bubble t={t} cx={850} cy={196} whiteAt={103.367} times={[103.133, 103.367, 103.6]} /> : null}
      {t >= cue(103.2) ? <Quest t={t} x={470} y={232 + 10 * (1 - prog(t, 103.2, 3 * AF))} /> : null}
    </div>
  );
};
