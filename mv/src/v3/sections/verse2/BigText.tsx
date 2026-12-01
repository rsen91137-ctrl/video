// Verse2 type layers (song 19.90-24.1 s), modelled on the approved phone scene (phone/Lyrics.tsx):
// giant 惺 / 忪 flying in from the left with outline echo trails (the girl later sits in front of 忪), the deep-purple
// 惺/忪 echo grid around her, and the lavender columns 缓存 / 还未清零.
import React from "react";
import { AbsoluteFill } from "remotion";
import { AF } from "../../theme";
import { easeOut, embolden, heavy, ramp, table } from "./util";

const WHITE = "#F4F3FC";
const ECHO = "#551A7C";
const LAVENDER = "#DCCEEA";

// ------------------------------------------------------------------ giant 惺 / 忪
// Centre-x tracks measured from the original (fast fly-in from the left edge, then a slow drift right).
// 忪 leads (enters ~19.93), 惺 follows ~0.2 s behind, as 咚 / 叮 in the phone scene.
const SONG_X: ReadonlyArray<readonly [number, number]> = [
  [19.92, -380], [19.967, -210], [20.0, -95], [20.033, -8], [20.067, 85], [20.1, 170], [20.167, 300],
  [20.233, 405], [20.3, 497], [20.4, 610], [20.5, 705], [20.6, 770], [20.7, 822], [20.85, 875],
  [21.0, 905], [21.5, 952], [22.5, 990], [23.0, 1022], [23.5, 1052], [24.1, 1130],
];
const XING_X: ReadonlyArray<readonly [number, number]> = [
  [20.15, -420], [20.2, -320], [20.25, -240], [20.3, -175], [20.367, -105], [20.433, -40], [20.5, 18],
  [20.6, 92], [20.7, 140], [20.85, 178], [21.0, 200], [21.5, 242], [22.5, 292], [23.0, 335],
  [23.5, 392], [24.1, 470],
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
  { ch: "忪", pts: SONG_X, tIn: 19.92, cy: 266, size: 446, sx: 1.3, rz: 2.5 },
  { ch: "惺", pts: XING_X, tIn: 20.15, cy: 276, size: 506, sx: 1.17, rz: 2 },
];
const TRAIL_N = 3;

const BigGlyph: React.FC<{ spec: BigSpec; t: number; opacity: number }> = ({ spec, t, opacity }) => {
  if (t < spec.tIn) return null;
  const cx = table(t, spec.pts);
  const vx = (cx - table(t - AF, spec.pts)) / AF; // px/s
  const fly = Math.min(1, Math.max(0, vx / 2300)); // 1 while flying fast
  const rz = spec.rz + 4 * fly;
  const ry = 6 + 16 * fly;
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
      <div style={{ ...heavy(spec.size, WHITE), ...embolden(spec.size, WHITE), position: "absolute", left: cx, top: spec.cy, transform: glyphT(1) }}>
        {spec.ch}
      </div>
    </AbsoluteFill>
  );
};

/** fades out under the tree scene's cross-dissolve (23.6-24.05) */
export const BigXingSong: React.FC<{ t: number }> = ({ t }) => {
  if (t < 19.9 || t > 24.1) return null;
  const opacity = ramp(t, 23.62, 24.05, 1, 0);
  return (
    <>
      {BIG.map((s) => (
        <BigGlyph key={s.ch} spec={s} t={t} opacity={opacity} />
      ))}
    </>
  );
};

// ------------------------------------------------------------------ deep-purple echo grid (2 x 2 around her)
// measured: 惺 top-right 20.75, 惺 top-left 20.95, 忪 bottom-right 21.15, 忪 bottom-left 21.35; gone by 21.75
const ECHOES = [
  { ch: "惺", x: 1460, y: 314, t: 20.75 },
  { ch: "惺", x: 466, y: 312, t: 20.95 },
  { ch: "忪", x: 1478, y: 778, t: 21.15 },
  { ch: "忪", x: 460, y: 778, t: 21.35 },
] as const;

export const EchoGrid: React.FC<{ t: number }> = ({ t }) => {
  if (t < 20.75 || t > 21.78) return null;
  const out = ramp(t, 21.5, 21.76, 1, 0);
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
              ...heavy(176, ECHO),
              ...embolden(176, ECHO),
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

// ------------------------------------------------------------------ lavender columns 缓存 / 还未清零
// The original fades the whole staggered block in at 21.5 (困 sung 21.52); smaller pair up-left, main column right.
const COLUMN = [
  { ch: "缓", x: 1508, y: 252, size: 104 },
  { ch: "存", x: 1508, y: 382, size: 104 },
  { ch: "还", x: 1664, y: 338, size: 122 },
  { ch: "未", x: 1664, y: 474, size: 122 },
  { ch: "清", x: 1664, y: 610, size: 122 },
  { ch: "零", x: 1664, y: 746, size: 122 },
] as const;

export const LavenderColumns: React.FC<{ t: number }> = ({ t }) => {
  if (t < 21.47 || t > 24.1) return null;
  const inP = ramp(t, 21.47, 21.8, 0, 1, easeOut);
  const out = ramp(t, 23.7, 24.06, 1, 0);
  // the block slides left a little while the bedroom leaves (23.3-24.1)
  const dx = -110 * ramp(t, 23.3, 24.1, 0, 1);
  return (
    <AbsoluteFill style={{ opacity: inP * out, transform: `translate(${dx.toFixed(1)}px, ${((1 - inP) * 14).toFixed(1)}px)` }}>
      {COLUMN.map((c, i) => (
        <div
          key={i}
          style={{
            ...heavy(c.size, LAVENDER),
            ...embolden(c.size, LAVENDER),
            position: "absolute",
            left: c.x,
            top: c.y,
            transform: "translate(-50%, -52%)",
          }}
        >
          {c.ch}
        </div>
      ))}
    </AbsoluteFill>
  );
};
