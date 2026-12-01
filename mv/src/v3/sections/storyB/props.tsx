// StoryB props drawn in SVG: the 蟠桃 (immortal peach) on a string, the bait stick, the thought cloud with thought
// dots and its doodle (a flat sunburst face with a ":3" mouth swatting at the peach, dashed motion arrows).
import React from "react";
import { AF } from "../../theme";

// ---------------------------------------------------------------- peach
/**
 * Flat immortal peach hanging by its stem: local box 140 x 150, the stem (string knot) at (70, 6).
 * Pink-to-cream body with a soft cleft, two leaves at the stem, a faint golden aura (it is a divine peach).
 */
export const PeachShape: React.FC<{ aura?: boolean }> = ({ aura = true }) => (
  <g>
    {aura ? <ellipse cx={70} cy={86} rx={74} ry={70} fill="#FFE7A8" opacity={0.35} /> : null}
    <defs>
      <linearGradient id="storyB-peach" x1="0.2" y1="0.1" x2="0.75" y2="1">
        <stop offset="0" stopColor="#FFE6C2" />
        <stop offset="0.45" stopColor="#FBC2A0" />
        <stop offset="1" stopColor="#F07F86" />
      </linearGradient>
    </defs>
    {/* body: round with the stem dimple on top and a soft point at the bottom */}
    <path
      d="M70 30 C 52 14 16 22 12 64 C 8 104 40 134 70 146 C 100 134 132 104 128 64 C 124 22 88 14 70 30 Z"
      fill="url(#storyB-peach)"
    />
    {/* one flat shadow tone on the right half */}
    <path d="M70 30 C 88 14 124 22 128 64 C 132 104 100 134 70 146 C 92 120 100 76 70 30 Z" fill="#E96F7C" opacity={0.35} />
    {/* cleft */}
    <path d="M70 32 C 60 62 60 104 70 144" stroke="#E2737D" strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.8} />
    {/* highlight */}
    <ellipse cx={40} cy={62} rx={11} ry={17} fill="#FFF6E6" opacity={0.85} transform="rotate(-20 40 62)" />
    {/* stem + leaves */}
    <path d="M70 32 L70 6" stroke="#7A5232" strokeWidth={5} strokeLinecap="round" />
    <path d="M70 26 C 54 8 30 10 20 22 C 36 34 56 36 70 26 Z" fill="#7DB86A" />
    <path d="M70 26 C 50 22 36 22 24 22" stroke="#5C9550" strokeWidth={2.5} fill="none" />
    <path d="M71 24 C 88 4 112 8 120 20 C 104 32 84 34 71 24 Z" fill="#8FC77A" />
    <path d="M71 24 C 90 20 104 20 116 20" stroke="#5C9550" strokeWidth={2.5} fill="none" />
  </g>
);

/** pendulum angle (deg) of a string released at t0 with an initial swing */
export const pendulum = (t: number, t0: number, amp = 14, hz = 0.9, damp = 0.45, phase = 0) =>
  t < t0 ? amp * Math.sin(phase) : amp * Math.sin(2 * Math.PI * hz * (t - t0) + phase) * Math.exp(-damp * (t - t0));

/** string from (x, y) of length len hanging at angle `deg` (0 = straight down), with the peach at its end */
export const DanglingPeach: React.FC<{ x: number; y: number; len: number; deg: number; scale?: number; stroke?: string }> = ({
  x,
  y,
  len,
  deg,
  scale = 1,
  stroke = "#3B3230",
}) => (
  <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    <g transform={`translate(${x} ${y}) rotate(${-deg})`}>
      <line x1={0} y1={0} x2={0} y2={len} stroke={stroke} strokeWidth={2.4} strokeLinecap="round" />
      {/* the peach keeps hanging upright-ish (it lags the string a little) */}
      <g transform={`translate(0 ${len}) rotate(${deg * 0.35}) scale(${scale}) translate(-70 -6)`}>
        <PeachShape />
      </g>
    </g>
  </svg>
);

// ---------------------------------------------------------------- stick
/** thin bamboo-ish stick from (x0, y0) to the tip (x1, y1) */
export const Stick: React.FC<{ x0: number; y0: number; x1: number; y1: number; w?: number }> = ({ x0, y0, x1, y1, w = 11 }) => (
  <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#3A2A22" strokeWidth={w} strokeLinecap="round" />
    <line x1={x0} y1={y0 - w * 0.22} x2={x1} y2={y1 - w * 0.18} stroke="#7A5A44" strokeWidth={w * 0.3} strokeLinecap="round" opacity={0.8} />
  </svg>
);

// ---------------------------------------------------------------- cloud
/** scalloped cloud outline around an ellipse */
export const cloudPath = (cx: number, cy: number, rx: number, ry: number, n: number, bulge = 0.55, seed = 0) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[(i + 1) % n];
    const [x0, y0] = pts[i];
    const r = Math.hypot(x1 - x0, y1 - y0) * bulge * (1 + 0.18 * Math.sin(i * 2.3 + seed));
    d += ` A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d + " Z";
};

const RIM = "#F3A53A";
const RIM_DEEP = "#EA8A22";

/** thought cloud (white fill, thick orange rim + glow) with thought dots toward (dx, dy); children = doodle */
export const ThoughtCloud: React.FC<{
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  dots: [number, number, number][];
  opacity: number;
  children?: React.ReactNode;
}> = ({ cx, cy, rx, ry, dots, opacity, children }) => {
  const d = cloudPath(cx, cy, rx, ry, 15, 0.62, 0.35);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity }}>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <defs>
          <filter id="storyB-cloudglow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={16} />
          </filter>
          <clipPath id="storyB-cloudclip">
            <path d={d} />
          </clipPath>
        </defs>
        <path d={d} fill="none" stroke={RIM} strokeWidth={70} strokeLinejoin="round" filter="url(#storyB-cloudglow)" opacity={0.75} />
        <path d={d} fill="none" stroke={RIM_DEEP} strokeWidth={58} strokeLinejoin="round" />
        <path d={d} fill="none" stroke={RIM} strokeWidth={46} strokeLinejoin="round" />
        <path d={d} fill="#FFFFFF" />
        {dots.map(([x, y, r], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={r + 7} fill={RIM} />
            <circle cx={x} cy={y} r={r} fill="#FFFFFF" />
          </g>
        ))}
        <g clipPath="url(#storyB-cloudclip)">{children}</g>
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------- the doodle
/** 12-ray rounded sunburst outline */
const sunPath = (cx: number, cy: number, r0: number, r1: number, n = 12) => {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
    const a2 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const p0 = [cx + r0 * Math.cos(a0), cy + r0 * Math.sin(a0)];
    const p1 = [cx + r1 * Math.cos(a1), cy + r1 * Math.sin(a1)];
    const p2 = [cx + r0 * Math.cos(a2), cy + r0 * Math.sin(a2)];
    d += `${i === 0 ? "M" : "L"}${p0[0].toFixed(1)} ${p0[1].toFixed(1)} Q${p1[0].toFixed(1)} ${p1[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} `;
  }
  return d + "Z";
};

const INK = "#5A3A2A";

/**
 * Flat sunburst face with "| |" eyes and a ":3" mouth, one round paw raised, swatting at the peach that dangles on a
 * dashed string from the top of the cloud (topY); dashed motion arcs show the swing. (cx, cy) = face centre,
 * R = face radius. The paw alternates every 3 anim frames.
 */
export const SunDoodle: React.FC<{ t: number; t0: number; cx: number; cy: number; R: number; topY: number }> = ({ t, t0, cx, cy, R, topY }) => {
  const k = Math.max(0, Math.floor((t - t0) / (3 * AF)));
  const swat = k % 2 === 0;
  const sway = Math.sin(2 * Math.PI * 1.3 * Math.max(0, t - t0)) * 9;
  // the peach hangs left of the face on a dashed string from the cloud's top
  const sx = cx - R * 1.6;
  const px = sx + sway * 2.2;
  const py = cy - R * 0.55;
  const ps = R / 150;
  const paw = swat ? { x: cx - R * 1.12, y: cy - R * 0.3, r: -30 } : { x: cx - R * 1.02, y: cy - R * 0.02, r: -8 };
  const arcY = topY + R * 0.62;
  return (
    <g>
      {/* dashed motion arc with arrow heads (the swing) */}
      <path
        d={`M${sx - R * 0.75} ${arcY + R * 0.28} Q ${sx} ${arcY - R * 0.12} ${sx + R * 0.75} ${arcY + R * 0.28}`}
        stroke={INK}
        strokeWidth={6}
        strokeDasharray="18 13"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={`M${sx + R * 0.75} ${arcY + R * 0.28} l -30 -12 M${sx + R * 0.75} ${arcY + R * 0.28} l -16 -27 M${sx - R * 0.75} ${arcY + R * 0.28} l 30 -12 M${
          sx - R * 0.75
        } ${arcY + R * 0.28} l 16 -27`}
        stroke={INK}
        strokeWidth={6}
        strokeLinecap="round"
      />
      {/* dashed string + the peach */}
      <path d={`M${sx} ${topY - 20} L ${px} ${py - 4}`} stroke={INK} strokeWidth={5} strokeDasharray="14 10" strokeLinecap="round" />
      <g transform={`translate(${px} ${py - 8}) rotate(${sway * 0.8}) scale(${ps}) translate(-70 -6)`}>
        <PeachShape aura={false} />
      </g>
      {/* little swat marks */}
      {swat ? (
        <g stroke={INK} strokeWidth={5} strokeLinecap="round">
          <path d={`M${px - R * 0.62} ${py + R * 0.32} l -34 -10`} />
          <path d={`M${px - R * 0.56} ${py + R * 0.56} l -36 6`} />
        </g>
      ) : null}
      {/* sunburst body */}
      <path d={sunPath(cx, cy, R * 1.12, R * 1.5)} fill="#F2A23C" />
      <path d={sunPath(cx, cy, R * 1.0, R * 1.22)} fill="#F7B955" />
      <circle cx={cx} cy={cy} r={R} fill="#FDE6C4" />
      {/* face */}
      <path d={`M${cx - R * 0.34} ${cy - R * 0.28} v ${R * 0.3} M${cx + R * 0.34} ${cy - R * 0.28} v ${R * 0.3}`} stroke={INK} strokeWidth={R * 0.075} strokeLinecap="round" />
      <path
        d={`M${cx - R * 0.2} ${cy + R * 0.2} q ${R * 0.1} ${R * 0.14} ${R * 0.2} 0 q ${R * 0.1} ${R * 0.14} ${R * 0.2} 0`}
        stroke={INK}
        strokeWidth={R * 0.06}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx={cx - R * 0.6} cy={cy + R * 0.12} rx={R * 0.14} ry={R * 0.08} fill="#F6A9A0" opacity={0.7} />
      <ellipse cx={cx + R * 0.6} cy={cy + R * 0.12} rx={R * 0.14} ry={R * 0.08} fill="#F6A9A0" opacity={0.7} />
      {/* raised paw with pads */}
      <g transform={`translate(${paw.x} ${paw.y}) rotate(${paw.r})`}>
        <path d={`M${R * 0.42} ${R * 0.52} C ${R * 0.12} ${R * 0.44} ${-R * 0.02} ${R * 0.22} 0 0`} stroke="#F7B955" strokeWidth={R * 0.3} strokeLinecap="round" fill="none" />
        <ellipse cx={0} cy={0} rx={R * 0.27} ry={R * 0.3} fill="#FDE6C4" stroke="#F2A23C" strokeWidth={5} />
        <ellipse cx={0} cy={R * 0.06} rx={R * 0.1} ry={R * 0.08} fill="#8A5A40" />
        <circle cx={-R * 0.12} cy={-R * 0.12} r={R * 0.045} fill="#8A5A40" />
        <circle cx={0} cy={-R * 0.17} r={R * 0.045} fill="#8A5A40" />
        <circle cx={R * 0.12} cy={-R * 0.12} r={R * 0.045} fill="#8A5A40" />
      </g>
    </g>
  );
};
