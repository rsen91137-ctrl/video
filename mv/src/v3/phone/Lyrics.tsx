// Type layers of the phone scene: giant 叮咚 fly-in with outline echo trails, deep-purple echo pairs,
// lavender vertical lyric columns, and the two lines that sit behind the phone.
import React from "react";
import { AbsoluteFill } from "remotion";
import { PC, STEP, easeOut, embolden, heavy, ramp, table } from "./style";

// ------------------------------------------------------------------ giant 叮 / 咚
// Centre-x tracks measured from the original (fast fly-in from the left edge, then a slow drift right).
const DING_X: ReadonlyArray<readonly [number, number]> = [
  [13.7, -340], [13.767, -267], [13.8, -215], [13.833, -171], [13.867, -126], [13.9, -85], [13.933, -48],
  [13.967, -12], [14.0, 22], [14.033, 51], [14.067, 78], [14.1, 102], [14.133, 123], [14.167, 144],
  [14.2, 162], [14.233, 174], [14.5, 222], [15.0, 271], [15.5, 302], [16.0, 322], [16.5, 334],
  [16.9, 372], [17.45, 470],
];
const DONG_X: ReadonlyArray<readonly [number, number]> = [
  [13.4, -340], [13.433, -271], [13.467, -196], [13.5, -118], [13.533, -43], [13.567, 29], [13.6, 98],
  [13.633, 161], [13.667, 224], [13.7, 281], [13.733, 338], [13.767, 389], [13.8, 443], [13.833, 488],
  [13.867, 533], [13.9, 572], [13.933, 611], [13.967, 647], [14.0, 680], [14.033, 710], [14.067, 737],
  [14.1, 761], [14.133, 785], [14.167, 803], [14.2, 821], [14.233, 833], [14.5, 883], [15.0, 931],
  [15.5, 963], [16.0, 983], [16.5, 995], [16.9, 1036], [17.45, 1140],
];

type BigSpec = {
  ch: string;
  pts: ReadonlyArray<readonly [number, number]>;
  tIn: number;
  cy: number;
  size: number;
  sx: number; // horizontal stretch: the original type is wide and chunky
  rz: number; // resting roll (deg)
};
const BIG: BigSpec[] = [
  { ch: "咚", pts: DONG_X, tIn: 13.42, cy: 225, size: 560, sx: 1.05, rz: 3 },
  { ch: "叮", pts: DING_X, tIn: 13.72, cy: 263, size: 492, sx: 1.22, rz: 2 },
];
const TRAIL_N = 3;

const BigGlyph: React.FC<{ spec: BigSpec; t: number }> = ({ spec, t }) => {
  if (t < spec.tIn) return null;
  const cx = table(t, spec.pts);
  const vx = (cx - table(t - STEP, spec.pts)) / STEP; // px/s
  const fly = Math.min(1, Math.max(0, vx / 2300)); // 1 while flying fast
  const rz = spec.rz + 4 * fly;
  const ry = 8 + 16 * fly;
  const opacity = ramp(t, 16.9, 17.35, 1, 0);
  const glyphT = (extraScale: number) =>
    `translate(-50%, -52%) perspective(1500px) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${(
      spec.sx * extraScale
    ).toFixed(4)}, ${extraScale.toFixed(4)})`;
  // outline copies step down-left; while flying they stretch out behind the glyph
  const stepX = -14 - 0.008 * vx;
  const stepY = 44 + 0.004 * vx;
  const trail = [];
  for (let k = TRAIL_N; k >= 1; k--) {
    trail.push(
      <div
        key={k}
        style={{
          ...heavy(spec.size, "transparent"),
          position: "absolute",
          left: cx + k * stepX,
          top: spec.cy + k * stepY,
          transform: glyphT(1 - 0.018 * k),
          WebkitTextStroke: `2.2px rgba(244,243,252,${(0.56 - 0.13 * k).toFixed(2)})`,
        }}
      >
        {spec.ch}
      </div>,
    );
  }
  return (
    <AbsoluteFill style={{ opacity }}>
      {trail}
      <div style={{ ...heavy(spec.size, PC.white), ...embolden(spec.size, PC.white), position: "absolute", left: cx, top: spec.cy, transform: glyphT(1) }}>
        {spec.ch}
      </div>
    </AbsoluteFill>
  );
};

export const BigDingDong: React.FC<{ t: number }> = ({ t }) => {
  if (t < 13.4 || t > 17.45) return null;
  return (
    <>
      {BIG.map((s) => (
        <BigGlyph key={s.ch} spec={s} t={t} />
      ))}
    </>
  );
};

// ------------------------------------------------------------------ deep-purple echo pairs
const ECHOES = [
  { ch: "叮", x: 1468, y: 312, t: 14.48 },
  { ch: "叮", x: 460, y: 313, t: 14.64 },
  { ch: "咚", x: 1468, y: 780, t: 14.88 },
  { ch: "咚", x: 460, y: 781, t: 15.02 },
] as const;

export const EchoPairs: React.FC<{ t: number }> = ({ t }) => {
  if (t < 14.48 || t > 15.52) return null;
  const out = ramp(t, 15.3, 15.5, 1, 0);
  return (
    <>
      {ECHOES.map((e, i) => {
        if (t < e.t) return null;
        const p = ramp(t, e.t, e.t + 0.125, 0, 1, easeOut);
        const s = 1.4 - 0.4 * p;
        return (
          <div
            key={i}
            style={{
              ...heavy(172, PC.echo),
              ...embolden(172, PC.echo),
              position: "absolute",
              left: e.x,
              top: e.y,
              opacity: Math.min(1, p * 2.2) * out,
              transform: `translate(-50%, -52%) scale(${(1.2 * s).toFixed(4)}, ${s.toFixed(4)})`,
            }}
          >
            {e.ch}
          </div>
        );
      })}
    </>
  );
};

// ------------------------------------------------------------------ lavender vertical columns
// 收到云端 (large) + 指令 (smaller, offset up-left), each character typed on its sung syllable.
const COLUMN = [
  { ch: "收", x: 1665, y: 316, size: 130, t: 15.02 },
  { ch: "到", x: 1665, y: 457, size: 130, t: 15.26 },
  { ch: "云", x: 1665, y: 598, size: 130, t: 15.46 },
  { ch: "端", x: 1665, y: 739, size: 130, t: 15.66 },
  { ch: "指", x: 1521, y: 238, size: 112, t: 15.84 },
  { ch: "令", x: 1521, y: 377, size: 112, t: 16.08 },
] as const;

export const LyricColumns: React.FC<{ t: number }> = ({ t }) => {
  if (t < 15.02 || t > 17.47) return null;
  // fade out while 下凡蓝星 lands (the original's columns are mostly gone by then)
  const out = ramp(t, 17.25, 17.45, 1, 0);
  return (
    <>
      {COLUMN.map((c, i) => {
        if (t < c.t) return null;
        const p = ramp(t, c.t, c.t + 0.1, 0, 1, easeOut);
        return (
          <div
            key={i}
            style={{
              ...heavy(c.size, PC.lavender),
              ...embolden(c.size, PC.lavender),
              position: "absolute",
              left: c.x,
              top: c.y,
              opacity: p * out,
              transform: `translate(-50%, -52%) translateY(${((1 - p) * -14).toFixed(1)}px) scale(${(1.12 - 0.12 * p).toFixed(4)})`,
            }}
          >
            {c.ch}
          </div>
        );
      })}
    </>
  );
};

// ------------------------------------------------------------------ lines behind the phone
const Line: React.FC<{ chars: string; x0: number; pitch: number; cy: number; size: number; opacity: number; scale: number }> = ({
  chars,
  x0,
  pitch,
  cy,
  size,
  opacity,
  scale,
}) => (
  <AbsoluteFill style={{ opacity, transform: `scale(${scale})`, transformOrigin: `960px ${cy}px` }}>
    {Array.from(chars).map((ch, i) => (
      <div key={i} style={{ ...heavy(size, PC.white), ...embolden(size, PC.white), position: "absolute", left: x0 + i * pitch, top: cy, transform: "translate(-50%, -52%)" }}>
        {ch}
      </div>
    ))}
  </AbsoluteFill>
);

export const BehindLines: React.FC<{ t: number }> = ({ t }) => {
  // 下凡蓝星: whole line fades in at 17.16 (as the original), wide letter spacing, phone hides its foot
  const a = t >= 17.16 && t < 18.45 ? ramp(t, 17.16, 17.29, 0, 1) * ramp(t, 18.4, 18.45, 1, 0) : 0;
  // 观测凡人习性: fades in from 18.41, fades out before the yank
  const b = t >= 18.41 ? ramp(t, 18.41, 18.72, 0, 1, easeOut) * ramp(t, 19.52, 19.64, 1, 0) : 0;
  return (
    <>
      {a > 0 ? <Line chars="下凡蓝星" x0={464} pitch={329} cy={219} size={230} opacity={a} scale={1.04 - 0.04 * ramp(t, 17.16, 17.4, 0, 1, easeOut)} /> : null}
      {b > 0 ? <Line chars="观测凡人习性" x0={330} pitch={252} cy={221} size={206} opacity={b} scale={1} /> : null}
    </>
  );
};
