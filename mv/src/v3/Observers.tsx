// The two "primitive humans" from the original (round head, dot eyes, ghost body with stub arms, flat fill,
// flat darker offset shadow, no outline). Ours float a small flat golden halo ring instead of antennae.
// Plus the white speech bubble with one alien glyph per beat.
import React from "react";
import { C } from "./theme";

// local 240 x 520 box, feet at the bottom centre (120, 520)
const BODY =
  "M120 172 C 86 172 70 190 68 214 C 66 236 64 252 60 268 C 48 284 30 300 22 318 C 16 332 24 342 36 336 C 46 330 54 322 60 316 " +
  "C 58 360 56 410 52 452 C 50 480 50 500 54 512 C 70 520 92 516 104 508 C 112 516 128 516 136 508 C 150 516 172 520 186 512 " +
  "C 190 500 190 480 188 452 C 184 410 182 360 180 316 C 186 322 194 330 204 336 C 216 342 224 332 218 318 C 210 300 192 284 180 268 " +
  "C 176 252 174 236 172 214 C 170 190 154 172 120 172 Z";

export const Observer: React.FC<{
  x: number; // feet centre
  y: number;
  scale?: number;
  fill?: string;
  shadow?: string | null;
  shadowOffset?: [number, number];
  halo?: boolean;
  tilt?: number;
  opacity?: number;
}> = ({ x, y, scale = 1, fill = C.observer, shadow = C.observerShadow, shadowOffset = [-24, 12], halo = true, tilt = 0, opacity = 1 }) => {
  const figure = (col: string) => (
    <g>
      <path d={BODY} fill={col} />
      <circle cx={120} cy={112} r={74} fill={col} />
    </g>
  );
  return (
    <svg
      width={240}
      height={560}
      viewBox="0 -40 240 560"
      style={{
        position: "absolute",
        left: x - 120 * scale,
        top: y - 520 * scale,
        overflow: "visible",
        transformOrigin: "0 0",
        transform: `scale(${scale})`,
        opacity,
      }}
    >
      <g transform={`rotate(${tilt} 120 520)`}>
        {shadow ? <g transform={`translate(${shadowOffset[0]} ${shadowOffset[1]})`}>{figure(shadow)}</g> : null}
        {figure(fill)}
        {halo ? (
          <g transform="translate(0 -6)">
            <ellipse cx={116} cy={18} rx={44} ry={12} fill="none" stroke={C.haloShadow} strokeWidth={10} />
            <ellipse cx={120} cy={14} rx={44} ry={12} fill="none" stroke={C.halo} strokeWidth={10} />
          </g>
        ) : null}
        <circle cx={94} cy={118} r={7.5} fill={C.bubbleInk} />
        <circle cx={144} cy={118} r={7.5} fill={C.bubbleInk} />
      </g>
    </svg>
  );
};

// ---------------------------------------------------------------- speech bubble
const Delta: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <path
    d={`M${x} ${y - 0.5 * s} L${x + 0.5 * s} ${y + 0.42 * s} L${x - 0.5 * s} ${y + 0.42 * s} Z`}
    fill="none"
    stroke={C.bubbleInk}
    strokeWidth={s * 0.16}
    strokeLinejoin="miter"
  />
);

const Dots: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g fill={C.bubbleInk}>
    <circle cx={x + 0.08 * s} cy={y - 0.36 * s} r={0.11 * s} />
    <circle cx={x - 0.06 * s} cy={y - 0.08 * s} r={0.07 * s} />
    <circle cx={x + 0.24 * s} cy={y - 0.06 * s} r={0.07 * s} />
    <rect x={x - 0.42 * s} y={y + 0.08 * s} width={0.3 * s} height={0.3 * s} fill="none" stroke={C.bubbleInk} strokeWidth={0.07 * s} />
    <circle cx={x + 0.26 * s} cy={y + 0.24 * s} r={0.15 * s} />
  </g>
);

const Spiral: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => {
  const pts: string[] = [];
  const turns = 3;
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * turns * 2 * Math.PI;
    const r = 0.04 * s + (i / 120) * 0.36 * s;
    pts.push(`${x + r * Math.cos(a)},${y + r * Math.sin(a)}`);
  }
  const dots = Array.from({ length: 9 }).map((_, i) => {
    const a = -Math.PI / 2 + (i / 9) * Math.PI * 0.9;
    return <circle key={i} cx={x + 0.5 * s * Math.cos(a)} cy={y + 0.5 * s * Math.sin(a)} r={0.025 * s} fill={C.bubbleInk} />;
  });
  return (
    <g>
      <polyline points={pts.join(" ")} fill="none" stroke={C.bubbleInk} strokeWidth={0.06 * s} strokeLinecap="round" />
      {dots}
    </g>
  );
};

/** ellipse bubble with a tail pointing right; glyphs appear at the given times */
export const SpeechBubble: React.FC<{
  t: number;
  cx: number;
  cy: number;
  rx?: number;
  ry?: number;
  /** 0..1 ramp from translucent cream to opaque white */
  white: number;
  glyphTimes: [number, number, number];
  opacity?: number;
}> = ({ t, cx, cy, rx = 262, ry = 172, white, glyphTimes, opacity = 1 }) => {
  const mix = (a: number, b: number) => Math.round(a + (b - a) * white);
  const fill = `rgb(${mix(0xf0, 0xff)},${mix(0xce, 0xff)},${mix(0x92, 0xff)})`;
  const alpha = 0.55 + 0.45 * white;
  const s = 96;
  const gy = cy - 12;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity }}>
      <g fill={fill} opacity={alpha}>
        <path
          d={`M${cx + rx * 0.62} ${cy + ry * 0.5} L${cx + rx * 1.2} ${cy + ry * 0.58} L${cx + rx * 0.82} ${cy + ry * 0.2} Z`}
        />
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
      </g>
      {t >= glyphTimes[0] ? <Delta x={cx - 140} y={gy} s={s} /> : null}
      {t >= glyphTimes[1] ? <Dots x={cx - 22} y={gy} s={s} /> : null}
      {t >= glyphTimes[2] ? <Spiral x={cx + 96} y={gy} s={s} /> : null}
    </svg>
  );
};
