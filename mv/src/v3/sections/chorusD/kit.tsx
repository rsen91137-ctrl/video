// Chorus D helpers: keyframe tracks, solid 3D extrusion (chained drop-shadows), extruded cut glyphs,
// tags whose charcoal box grows with the typed text, and the small graphic pieces shared with chorus A.
import React from "react";
import { AF, C, F, clamp01, cue, easeOutCubic, lerp } from "../../theme";

export const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0 };

export const Fill: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ ...abs, width: 1920, height: 1080, overflow: "hidden", ...style }}>{children}</div>
);

// ---------------------------------------------------------------- keyframe tracks
export type K = { t: number; x?: number; y?: number; r?: number; s?: number; o?: number; e?: (p: number) => number };
export type V = { x: number; y: number; r: number; s: number; o: number };
/** eased keyframe track (ease of a key = the ease INTO that key; default ease-out cubic) */
export const track = (t: number, keys: K[]): V => {
  const full: V[] = [];
  let cur: V = { x: 0, y: 0, r: 0, s: 1, o: 1 };
  for (const k of keys) {
    cur = { x: k.x ?? cur.x, y: k.y ?? cur.y, r: k.r ?? cur.r, s: k.s ?? cur.s, o: k.o ?? cur.o };
    full.push(cur);
  }
  if (t <= keys[0].t) return full[0];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i].t) {
      const q = (keys[i].e ?? easeOutCubic)(clamp01((t - keys[i - 1].t) / (keys[i].t - keys[i - 1].t)));
      const a = full[i - 1];
      const b = full[i];
      return { x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), r: lerp(a.r, b.r, q), s: lerp(a.s, b.s, q), o: lerp(a.o, b.o, q) };
    }
  }
  return full[full.length - 1];
};
export const lin = (p: number) => p;

/**
 * Values sampled from the original on its 30 fps display frames: returns the value of the last key whose display
 * frame (cue) has been reached, so every display frame shows the measured value (the original holds frames too).
 */
export function steps<T>(t: number, keys: [number, T][], before: T): T {
  let v = before;
  for (const [s, val] of keys) if (t >= cue(s) - 1e-6) v = val;
  return v;
}

/** piecewise-linear interpolation of [time, value] keys in anim time */
export const ramp = (t: number, keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
  }
  return keys[keys.length - 1][1];
};

// ---------------------------------------------------------------- solid extrusion
/**
 * A solid flat-grey extrusion behind any content: `steps` chained drop-shadows at 1/32, 2/32, 4/32 ... of the
 * extrusion vector union to 31 stacked copies, i.e. continuous side walls (not one offset copy).
 */
export const extrudeFilter = (dx: number, dy: number, color: string = C.grey, n = 5) => {
  const total = 1 << n;
  const parts: string[] = [];
  for (let i = 0; i < n; i++) {
    const k = (1 << i) / total;
    parts.push(`drop-shadow(${(dx * k).toFixed(2)}px ${(dy * k).toFixed(2)}px 0 ${color})`);
  }
  return parts.join(" ");
};

// ---------------------------------------------------------------- extruded cut glyphs (P:O, ΔIO, Oꟼ, XM, 神)
export type XGlyphProps = {
  ch: string;
  shape?: (fill: string) => React.ReactNode;
  x: number;
  y: number;
  size: number;
  mirror?: boolean;
  rotate?: number;
  scale?: number;
  cuts?: number[];
  angle?: number;
  gap?: number;
  shifts?: [number, number][];
  drop?: number[];
  /** extrusion vector in SCREEN px (the face sits on top, the walls run toward this offset) */
  depth?: [number, number] | null;
  color?: string;
  wall?: string;
  opacity?: number;
  font?: string;
  weight?: number;
  /** squash along x (perspective turn of the letter) */
  turn?: number;
};

const pieceMasks = (cuts: number[], gap: number, angle: number) => {
  const edges = [0, ...cuts, 100];
  return edges.slice(0, -1).map((a, i) => {
    const lo = i === 0 ? 0 : a + gap / 2;
    const hi = i === edges.length - 2 ? 100 : edges[i + 1] - gap / 2;
    return `linear-gradient(${angle}deg, rgba(0,0,0,0) ${lo}%, #000 ${lo}%, #000 ${hi}%, rgba(0,0,0,0) ${hi}%)`;
  });
};

export const XGlyph: React.FC<XGlyphProps> = ({
  ch,
  shape,
  x,
  y,
  size,
  mirror,
  rotate = 0,
  scale = 1,
  cuts = [],
  angle = 120,
  gap = 5,
  shifts,
  drop = [],
  depth = [-60, 44],
  color = C.white,
  wall = C.grey,
  opacity = 1,
  font = F.latin,
  weight = 900,
  turn = 1,
}) => {
  const masks = (cuts.length ? pieceMasks(cuts, gap, angle) : [null]).map((mk, i) => (drop.includes(i) ? "hide" : mk));
  // the walls are drawn inside the rotated/scaled box: counter-rotate and un-scale the screen-space vector
  const a = (-rotate * Math.PI) / 180;
  const sx = scale * turn;
  const sy = scale;
  const dx = depth ? (depth[0] * Math.cos(a) - depth[1] * Math.sin(a)) / sx : 0;
  const dy = depth ? (depth[0] * Math.sin(a) + depth[1] * Math.cos(a)) / sy : 0;
  const box = { width: size * 1.6, height: size * 1.4 };
  return (
    <div
      style={{
        ...abs,
        left: x,
        top: y,
        ...box,
        transformOrigin: `${size * 0.4}px ${size * 0.5}px`,
        transform: `rotate(${rotate}deg) scale(${sx}, ${sy})`,
        opacity,
      }}
    >
      {masks.map((mk, i) =>
        mk === "hide" ? null : (
          <div
            key={i}
            style={{
              ...abs,
              ...box,
              left: shifts?.[i]?.[0] ?? 0,
              top: shifts?.[i]?.[1] ?? 0,
              filter: depth ? extrudeFilter(dx, dy, wall) : undefined,
            }}
          >
            <div
              style={{
                ...abs,
                fontFamily: font,
                fontWeight: weight,
                fontSize: size,
                lineHeight: 1,
                color,
                whiteSpace: "pre",
                WebkitMaskImage: mk ?? undefined,
                maskImage: mk ?? undefined,
                transform: mirror ? "scaleX(-1)" : undefined,
              }}
            >
              {shape ? shape(color) : ch}
            </div>
          </div>
        ),
      )}
    </div>
  );
};

/** outlined triangle 'Δ' (shape for XGlyph) */
export const deltaShape = (w: number, h: number, stroke: number) => (fill: string) => {
  const side = Math.hypot(w / 2, h);
  const r = (w * h) / (w + 2 * side);
  const cx = w / 2;
  const cy = h - r;
  const k = (r - stroke) / r;
  const v: [number, number][] = [
    [0, h],
    [w / 2, 0],
    [w, h],
  ];
  const inner = v.map(([px, py]) => [cx + k * (px - cx), cy + k * (py - cy)]);
  const d = `M${v.map((p) => p.join(" ")).join(" L")} Z M${inner.map((p) => p.join(" ")).join(" L")} Z`;
  return (
    <svg width={w} height={h} style={{ display: "block" }}>
      <path d={d} fill={fill} fillRule="evenodd" />
    </svg>
  );
};

/** the ':' of P:O = the K seen edge-on: two pie-slice wedges pointing left, with a solid extrusion */
export const Wedges: React.FC<{ x: number; y: number; depth?: [number, number] }> = ({ x, y, depth = [-46, 40] }) => (
  <div style={{ ...abs, left: x, top: y, width: 200, height: 420, filter: extrudeFilter(depth[0], depth[1]) }}>
    <svg width={120} height={380} viewBox="0 0 120 380" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <path d="M0 58 L92 0 A 108 108 0 0 1 92 92 Z" fill={C.white} />
      <path d="M0 226 L96 150 A 150 150 0 0 1 92 362 Z" fill={C.white} />
    </svg>
  </div>
);

// ---------------------------------------------------------------- typed tag with a growing box
export type TagChunk = { text: string; at: number };
export const typedText = (t: number, chunks: TagChunk[]) =>
  chunks
    .filter((c) => t >= cue(c.at) - 1e-6)
    .map((c) => c.text.slice(0, Math.floor((t - cue(c.at)) / AF + 1e-6) + 1))
    .join("");

/**
 * Charcoal tag whose box grows with the typed text (as in the original chorus D): before the first character it
 * is a thin line. vertical = reads top to bottom (box rotated 90° about its top-left corner, placed at x..x+h).
 */
export const GrowTag: React.FC<{
  t: number;
  x: number;
  y: number;
  h: number;
  size: number;
  showAt: number;
  chunks: TagChunk[];
  vertical?: boolean;
  hideAt?: number;
  pad?: number;
  /** clip away this fraction of the box from its start (wipe-out) */
  wipe?: number;
  dx?: number;
  dy?: number;
  opacity?: number;
}> = ({ t, x, y, h, size, showAt, chunks, vertical, hideAt = Infinity, pad = 20, wipe = 0, dx = 0, dy = 0, opacity = 1 }) => {
  if (t < cue(showAt) - 1e-6 || t >= hideAt) return null;
  const text = typedText(t, chunks);
  // the box opens from a thin line over 2 anim frames before the first character
  const open = easeOutCubic(clamp01((t - cue(showAt)) / (2 * AF) + 0.25));
  const inner = (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: h * (text ? 1 : open),
        marginTop: text ? 0 : (h * (1 - open)) / 2,
        paddingLeft: pad,
        paddingRight: text ? pad * 0.75 : 0,
        minWidth: 6,
        boxSizing: "border-box",
        background: C.tag,
        fontFamily: F.tag,
        fontWeight: 300,
        fontSize: size,
        letterSpacing: size * 0.02,
        color: C.white,
        whiteSpace: "pre",
        lineHeight: 1,
        clipPath: wipe > 0 ? `inset(0 0 0 ${(wipe * 100).toFixed(1)}%)` : undefined,
      }}
    >
      {text}
    </div>
  );
  if (!vertical) return <div style={{ ...abs, left: x + dx, top: y + dy, opacity }}>{inner}</div>;
  return (
    <div style={{ ...abs, left: x + dx, top: y + dy, width: h, opacity }}>
      <div style={{ ...abs, left: h, transformOrigin: "0 0", transform: "rotate(90deg)" }}>{inner}</div>
    </div>
  );
};

// ---------------------------------------------------------------- thin outline ghost words
export const Ghost: React.FC<{ text: string; x: number; y: number; size: number; opacity?: number; stroke?: number }> = ({
  text,
  x,
  y,
  size,
  opacity = 0.55,
  stroke = 3,
}) => (
  <div
    style={{
      ...abs,
      left: x,
      top: y,
      fontFamily: F.latin,
      fontWeight: 900,
      fontSize: size,
      lineHeight: 1,
      color: "transparent",
      WebkitTextStroke: `${stroke}px rgba(244,243,252,1)`,
      opacity,
      whiteSpace: "pre",
    }}
  >
    {text}
  </div>
);

/** thin white line doodles behind the singer (as chorus A) */
export const Doodles: React.FC<{ t: number; opacity?: number }> = ({ t, opacity = 0.95 }) => {
  const wob = Math.floor(t / (3 * AF)) % 2;
  return (
    <svg width={1920} height={1080} style={{ ...abs, opacity }}>
      <g transform="translate(-560 14)" fill="none" stroke={C.white} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <rect x={560} y={846} width={430} height={300} rx={46} />
        <path d={`M600 1010 C 680 ${960 + wob * 6} 760 1060 850 1000 S 990 ${930 + wob * 6} 1060 990`} />
        <path d="M980 900 C 1010 870 1050 880 1046 912 C 1042 944 1000 950 990 926" />
      </g>
    </svg>
  );
};
