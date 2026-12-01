// The war room (song 109.50-115.53): the painterly command-room plate (public/gen/shared/war_room.png), the
// character small and full figure behind the table (full_front; the table is the same plate clipped to its
// trapezoid and drawn over her), haloed pawn figures in the foreground with stronger parallax, scanner lasers on
// the hologram board, a slow pull-back, hologram flicker, film grain and a vignette.
import React from "react";
import { Img, staticFile } from "remotion";
import { Puppet, type FaceKey } from "../../Puppet";
import { AF, C, clamp01, easeOutQuad, rand } from "../../theme";

const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0 };

// plate: 2752x1536 scaled to cover 1920x1080
export const PLATE = "gen/shared/war_room.png";
const K = 1080 / 1536;
const X0 = (1920 - 2752 * K) / 2;
const px = (x: number) => x * K + X0;
const py = (y: number) => y * K;
/** the table top: far edge (plate y 1015, x 1051-1698), sides spreading to the frame bottom */
export const TABLE_POLY: [number, number][] = [
  [px(1051), py(1015)],
  [px(1698), py(1015)],
  [px(2662), py(1536)],
  [px(103), py(1536)],
];
export const TABLE_EDGE_Y = py(1015);

/** camera pull-back: zoom 1.46 -> 1.24 (ease-out) from the reveal to the film transition (board width -15 %) */
export const roomZoom = (t: number) => 1.24 + 0.22 * (1 - easeOutQuad(clamp01((t - 109.5) / 5.85)));
const ORIGIN = { x: 960, y: 532 };
/** the whole room sits 18 px lower so the table edge lands at y 815 -> 775 (original) */
const ROOM_DY = 18;
/** pawns (closer to the camera) shrink more than the room: 1.25 -> 1.0 */
const pawnZoom = (t: number) => 1 + 0.25 * (1 - easeOutQuad(clamp01((t - 109.5) / 5.85)));
const PAWN_ORIGIN = { x: 960, y: 600 };

const Plate: React.FC<{ clip?: string; style?: React.CSSProperties }> = ({ clip, style }) => (
  <Img
    src={staticFile(PLATE)}
    style={{ ...abs, left: X0, width: 2752 * K, height: 1080, clipPath: clip, ...style }}
  />
);

// ---------------------------------------------------------------- pawns (halos instead of antennae)
type PawnSpec = { x: number; y: number; r: number; side: 1 | -1 };
// at zoom 1 (end of the pull-back); side = which way they face (1 = toward the right)
const PAWNS: PawnSpec[] = [
  { x: 569, y: 554, r: 62, side: 1 },
  { x: 1358, y: 554, r: 62, side: -1 },
  { x: 296, y: 720, r: 112, side: 1 },
  { x: 1632, y: 712, r: 112, side: -1 },
  { x: -60, y: 800, r: 150, side: 1 },
  { x: 1980, y: 800, r: 150, side: -1 },
];

const Pawn: React.FC<{ p: PawnSpec; id: number; glow: number }> = ({ p, id, glow }) => {
  const s = p.r / 100;
  const lit = "#B5A39C";
  const dark = "#3B3431";
  const gid = `pawnShade${id}`;
  // lit on the side that faces the spotlight / table
  const x1 = p.side === 1 ? "0%" : "100%";
  const x2 = p.side === 1 ? "100%" : "0%";
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${s})`}>
      <defs>
        <linearGradient id={gid} x1={x1} y1="0%" x2={x2} y2="0%">
          <stop offset="0%" stopColor={dark} />
          <stop offset="46%" stopColor={dark} />
          <stop offset="62%" stopColor="#7E706B" />
          <stop offset="100%" stopColor={lit} />
        </linearGradient>
      </defs>
      {/* body: head on a peg-doll body that runs off the frame bottom */}
      <path d="M-46 86 C -58 160 -96 232 -122 332 L -158 1000 L 158 1000 L 122 332 C 96 232 58 160 46 86 Z" fill={`url(#${gid})`} />
      <circle cx={0} cy={0} r={100} fill={`url(#${gid})`} />
      {/* two dot eyes on the side that faces the table */}
      <circle cx={p.side * 38} cy={8} r={8.5} fill="#2A2422" />
      <circle cx={p.side * 74} cy={2} r={7.5} fill="#2A2422" />
      {/* small flat golden halo floating above the head */}
      <g transform="translate(0 -128)" style={{ filter: `drop-shadow(0 0 ${6 / s}px rgba(245,197,66,${0.55 * glow}))` }}>
        <ellipse cx={-3} cy={4} rx={56} ry={14} fill="none" stroke={C.haloShadow} strokeWidth={12} />
        <ellipse cx={0} cy={0} rx={56} ry={14} fill="none" stroke={C.halo} strokeWidth={12} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- scanner lasers (on the board, behind her)
export type Laser = { y: number; x0: number; x1: number; w: number; rgb?: boolean; band?: boolean };
const LaserLine: React.FC<{ l: Laser }> = ({ l }) => (
  <>
    {l.band ? (
      <div style={{ ...abs, left: l.x0, top: l.y - l.w * 1.4, width: l.x1 - l.x0, height: l.w * 2.8, background: "linear-gradient(180deg, rgba(76,255,106,0) 0%, rgba(76,255,106,0.55) 30%, rgba(90,220,255,0.75) 62%, rgba(76,255,106,0) 100%)", filter: "blur(2px)" }} />
    ) : null}
    {l.rgb ? <div style={{ ...abs, left: l.x0 - 14, top: l.y - l.w / 2 - 3, width: l.x1 - l.x0, height: l.w, background: "rgba(255,60,90,0.55)", filter: "blur(1px)" }} /> : null}
    {l.rgb ? <div style={{ ...abs, left: l.x0 + 14, top: l.y - l.w / 2 + 3, width: l.x1 - l.x0, height: l.w, background: "rgba(60,140,255,0.55)", filter: "blur(1px)" }} /> : null}
    <div
      style={{
        ...abs,
        left: l.x0,
        top: l.y - l.w / 2,
        width: l.x1 - l.x0,
        height: l.w,
        borderRadius: l.w,
        background: "#4CFF6A",
        boxShadow: `0 0 ${l.w * 1.5}px ${l.w * 0.6}px rgba(76,255,106,0.75), 0 0 ${l.w * 5}px ${l.w}px rgba(76,255,106,0.35)`,
      }}
    />
    <div style={{ ...abs, left: l.x0 + 10, top: l.y - l.w * 0.18, width: l.x1 - l.x0 - 20, height: Math.max(1, l.w * 0.36), background: "#EFFFF2" }} />
  </>
);

// ---------------------------------------------------------------- hologram flicker
const BoardFlicker: React.FC<{ t: number }> = ({ t }) => {
  const f = Math.floor(t / AF);
  const r = rand(f * 7.31 + 3);
  if (r < 0.72) return null;
  const y = 230 + rand(f * 1.9) * 420;
  const h = 8 + rand(f * 4.4) * 36;
  const dx = (rand(f * 2.7) - 0.5) * 22;
  return (
    <div style={{ ...abs, width: 1920, height: 1080, transform: `translateX(${dx}px)`, mixBlendMode: "screen", opacity: 0.55 }}>
      <Plate clip={`polygon(440px ${y}px, 1490px ${y}px, 1490px ${y + h}px, 440px ${y + h}px)`} style={{ filter: "hue-rotate(-25deg) saturate(1.6)" }} />
    </div>
  );
};

// ---------------------------------------------------------------- grain + vignette (film look)
export const Grain: React.FC<{ t: number; opacity?: number }> = ({ t, opacity = 0.16 }) => {
  const f = Math.floor(t / AF) % 4;
  return (
    <Img
      src={staticFile(`gen/outro/grain_${f}.png`)}
      style={{ ...abs, width: 1920, height: 1080, mixBlendMode: "overlay", opacity, transform: f % 2 ? "scaleX(-1)" : undefined }}
    />
  );
};
export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => (
  <div style={{ ...abs, width: 1920, height: 1080, background: `radial-gradient(ellipse 72% 70% at 50% 46%, rgba(0,0,0,0) 55%, rgba(4,8,16,${strength}) 100%)` }} />
);

// ---------------------------------------------------------------- the character behind the table
const FACE: FaceKey[] = [{ at: 0, rest: "serene" }];
const BLINKS = [110.62, 112.3, 113.55, 114.9];

export const WarRoom: React.FC<{ t: number; lasers?: Laser[]; ghost?: { y0: number; y1: number; dx: number } | null }> = ({ t, lasers = [], ghost }) => {
  const z = roomZoom(t);
  const zp = pawnZoom(t);
  // subtle idle: slow sway of the whole figure
  const sway = 3 * Math.sin((2 * Math.PI * (t - 109.5)) / 3.1);
  const tableClip = `polygon(${TABLE_POLY.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ")})`;
  const cam: React.CSSProperties = {
    ...abs,
    width: 1920,
    height: 1080,
    transformOrigin: `${ORIGIN.x}px ${ORIGIN.y}px`,
    transform: `translateY(${ROOM_DY}px) scale(${z})`,
  };
  const scene = (
    <>
      <div style={cam}>
        <Plate />
        <BoardFlicker t={t} />
      </div>
      {/* scanner lasers sweep the board plane (screen px), behind her */}
      {lasers.map((l, i) => (
        <LaserLine key={i} l={l} />
      ))}
      <div style={cam}>
        {/* small and full figure behind the table (head top ≈290, eyes ≈415 on screen at the start, like the
            original's), the table edge cuts her below the hands (sprite y ≈1510) */}
        <div style={{ ...abs, width: 1920, height: 1080, transform: `translateX(${sway}px)` }}>
          <Puppet pose="full_front" t={t} pin="eyes" x={953.6} y={439.3} scale={0.2466} face={FACE} blinks={BLINKS} breathe />
        </div>
        {/* the table is drawn over her lower body; her shadow falls on it under the spotlight */}
        <Plate clip={tableClip} />
        <div
          style={{
            ...abs,
            left: 960 - 130 + sway,
            top: TABLE_EDGE_Y + 1,
            width: 260,
            height: 90,
            background: "radial-gradient(ellipse 50% 62% at 50% 0%, rgba(40,14,10,0.6) 0%, rgba(40,14,10,0.34) 55%, rgba(40,14,10,0) 100%)",
          }}
        />
      </div>
      <svg width={1920} height={1080} style={{ ...abs, overflow: "visible" }}>
        <g transform={`translate(${PAWN_ORIGIN.x} ${PAWN_ORIGIN.y}) scale(${zp}) translate(${-PAWN_ORIGIN.x} ${-PAWN_ORIGIN.y})`}>
          {PAWNS.map((p, i) => (
            <Pawn key={i} p={p} id={i} glow={0.8 + 0.2 * Math.sin(t * 5 + i)} />
          ))}
        </g>
      </svg>
    </>
  );
  return (
    <div style={{ ...abs, width: 1920, height: 1080, overflow: "hidden", background: "#0A0F1B" }}>
      {scene}
      {/* horizontal double-image ghost (laser hit) */}
      {ghost ? (
        <div
          style={{
            ...abs,
            width: 1920,
            height: 1080,
            opacity: 0.32,
            transform: `translateX(${ghost.dx}px)`,
            clipPath: `polygon(0 ${ghost.y0}px, 980px ${ghost.y0}px, 980px ${ghost.y1}px, 0 ${ghost.y1}px)`,
            WebkitMaskImage: `linear-gradient(90deg, #000 0px, #000 700px, rgba(0,0,0,0) 980px)`,
            maskImage: `linear-gradient(90deg, #000 0px, #000 700px, rgba(0,0,0,0) 980px)`,
          }}
        >
          {scene}
        </div>
      ) : null}
      <Vignette />
      <Grain t={t} />
    </div>
  );
};
