// v3 type system (from the original MV): per-glyph drops, flat one-copy grey shadows, horizontal slice glitch,
// typed charcoal tags, thin outline ghost words and giant cut Latin glyph fragments (P:O, ΔIO, Oꟼ, XM).
// Every component takes the song time `t` (24 fps grid) and is positioned in 1920x1080 frame px.
import React from "react";
import { AF, C, F, easeOutBack, easeOutCubic, prog, rand } from "./theme";

const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0 };

// ---------------------------------------------------------------- basic glyph
export type GlyphStyle = {
  font?: string;
  weight?: number;
  size: number;
  color?: string;
  letterSpacing?: number;
};

/** text whose em box top-left sits at (x, y); line-height 1 */
export const Glyph: React.FC<GlyphStyle & { ch: string; x: number; y: number; style?: React.CSSProperties }> = ({
  ch,
  x,
  y,
  font = F.jp,
  weight = 400,
  size,
  color = C.white,
  letterSpacing = 0,
  style,
}) => (
  <div
    style={{
      ...abs,
      left: x,
      top: y,
      fontFamily: font,
      fontWeight: weight,
      fontSize: size,
      lineHeight: 1,
      color,
      whiteSpace: "pre",
      letterSpacing,
      ...style,
    }}
  >
    {ch}
  </div>
);

/** one flat offset copy (#8F8F96) behind the text: paper cut-out, never a bevel */
export const ShadowText: React.FC<
  GlyphStyle & { ch: string; x: number; y: number; shadow?: [number, number] | null; shadowColor?: string; style?: React.CSSProperties }
> = ({ shadow = [-75, 40], shadowColor = C.grey, ...g }) => (
  <>
    {shadow ? <Glyph {...g} x={g.x + shadow[0]} y={g.y + shadow[1]} color={shadowColor} /> : null}
    <Glyph {...g} />
  </>
);

// ---------------------------------------------------------------- per-glyph drop
/** glyph drops from above at `at` and lands in `dur` (default 4 anim frames, ease-out back 1.4) */
export const GlyphDrop: React.FC<GlyphStyle & { t: number; at: number; ch: string; x: number; y: number; from?: number; dur?: number }> = ({
  t,
  at,
  from = -700,
  dur = 4 * AF,
  ...g
}) => {
  if (t < at - 1e-6) return null;
  // the first visible anim frame is already one frame into the drop (otherwise it is spent fully above the frame)
  const q = prog(t, at - AF, dur);
  const dy = from * (1 - easeOutBack(q, 1.4));
  return <Glyph {...g} y={g.y + dy} />;
};

// ---------------------------------------------------------------- horizontal slice glitch
/**
 * During [at, at+dur) the children are drawn as `bands` horizontal strips over [y0, y1] (frame px),
 * each shifted sideways by a random amount that changes every anim frame. Strips overlap 2 px (no seams).
 */
export const SliceGlitch: React.FC<{
  t: number;
  at: number;
  dur: number;
  y0: number;
  y1: number;
  bands?: number;
  amp?: number;
  seed?: number;
  children: React.ReactNode;
}> = ({ t, at, dur, y0, y1, bands = 7, amp = 46, seed = 1, children }) => {
  if (t < at || t >= at + dur) return <div style={{ ...abs, width: 1920, height: 1080 }}>{children}</div>;
  const f = Math.round((t - at) / AF);
  const decay = 1 - (t - at) / dur;
  const hBand = (y1 - y0) / bands;
  return (
    <div style={{ ...abs, width: 1920, height: 1080 }}>
      {/* everything outside the glitched region stays put */}
      <div style={{ ...abs, width: 1920, height: 1080, clipPath: `polygon(0 0, 1920px 0, 1920px ${y0}px, 0 ${y0}px)` }}>{children}</div>
      <div style={{ ...abs, width: 1920, height: 1080, clipPath: `polygon(0 ${y1}px, 1920px ${y1}px, 1920px 1080px, 0 1080px)` }}>{children}</div>
      {Array.from({ length: bands }).map((_, i) => {
        const r = rand(seed * 97 + i * 13.1 + f * 7.7);
        const on = r > 0.35;
        const dx = on ? (r - 0.5) * 2 * amp * decay : 0;
        const top = y0 + i * hBand - 1;
        const bot = y0 + (i + 1) * hBand + 1;
        return (
          <div
            key={i}
            style={{
              ...abs,
              width: 1920,
              height: 1080,
              clipPath: `polygon(-400px ${top}px, 2320px ${top}px, 2320px ${bot}px, -400px ${bot}px)`,
              transform: `translateX(${dx}px)`,
            }}
          >
            {children}
          </div>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------- typed charcoal tag
export type TagChunk = { text: string; at: number };
/**
 * Charcoal box with condensed light white type that types per syllable.
 * vertical: the box stands upright at (x, y) with size (h x w) and the text reads top-to-bottom.
 */
export const TypedTag: React.FC<{
  t: number;
  x: number;
  y: number;
  /** length along the text direction */
  w: number;
  /** thickness */
  h: number;
  vertical?: boolean;
  chunks: TagChunk[];
  size: number;
  /** appear time + slide offset (px, in the text direction for horizontal / downward for vertical) */
  showAt: number;
  slide?: [number, number];
  hideAt?: number;
  color?: string;
  pad?: number;
}> = ({ t, x, y, w, h, vertical, chunks, size, showAt, slide = [0, -60], hideAt = Infinity, color = C.tag, pad }) => {
  if (t < showAt - 1e-6 || t >= hideAt) return null;
  const q = easeOutCubic(prog(t, showAt, 4 * AF));
  const sx = slide[0] * (1 - q);
  const sy = slide[1] * (1 - q);
  // each chunk starts at its syllable and types one character per anim frame
  const text = chunks
    .filter((c) => t >= c.at - 1e-6)
    .map((c) => c.text.slice(0, Math.floor((t - c.at) / AF + 1e-6) + 1))
    .join("");
  const inner = (
    <div
      style={{
        ...abs,
        width: w,
        height: h,
        background: color,
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        paddingLeft: pad ?? h * 0.18,
        boxSizing: "border-box",
        fontFamily: F.tag,
        fontWeight: 300,
        fontSize: size,
        letterSpacing: size * 0.02,
        color: C.white,
        whiteSpace: "pre",
        lineHeight: 1,
      }}
    >
      {text}
    </div>
  );
  if (!vertical) return <div style={{ ...abs, left: x + sx, top: y + sy }}>{inner}</div>;
  return (
    <div style={{ ...abs, left: x + sx, top: y + sy, width: h, height: w }}>
      <div style={{ ...abs, left: h, transformOrigin: "0 0", transform: "rotate(90deg)" }}>{inner}</div>
    </div>
  );
};

/** split "DALA DA DA" over syllable times: DA|LA| DA| DA */
export const tagChunks = (words: string[], times: number[]): TagChunk[] => words.map((text, i) => ({ text, at: times[i] }));

// ---------------------------------------------------------------- outline ghost word
export const OutlineGhost: React.FC<{
  text: string;
  x: number;
  y: number;
  size: number;
  font?: string;
  weight?: number;
  stroke?: number;
  opacity?: number;
  letterSpacing?: number;
}> = ({ text, x, y, size, font = F.latin, weight = 900, stroke = 3, opacity = 0.55, letterSpacing = 0 }) => (
  <div
    style={{
      ...abs,
      left: x,
      top: y,
      fontFamily: font,
      fontWeight: weight,
      fontSize: size,
      lineHeight: 1,
      color: "transparent",
      WebkitTextStroke: `${stroke}px rgba(244,243,252,1)`,
      opacity,
      whiteSpace: "pre",
      letterSpacing,
    }}
  >
    {text}
  </div>
);

// ---------------------------------------------------------------- cut Latin glyph fragments
export type CutGlyphProps = {
  ch: string;
  /** draw a custom shape instead of the text glyph (same masks / shadow / cuts) */
  shape?: (fill: string) => React.ReactNode;
  /** em box top-left */
  x: number;
  y: number;
  size: number;
  mirror?: boolean;
  rotate?: number;
  scale?: number;
  /** cut positions (% along the gradient axis), angle of the cut axis (deg, CSS linear-gradient) */
  cuts?: number[];
  angle?: number;
  /** gap width in % */
  gap?: number;
  /** per-piece displacement px (pieces = cuts.length + 1) */
  shifts?: [number, number][];
  /** pieces to leave out (cut away) */
  drop?: number[];
  shadow?: [number, number] | null;
  color?: string;
  shadowColor?: string;
  opacity?: number;
  font?: string;
  weight?: number;
};

const pieceMasks = (cuts: number[], gap: number, angle: number) => {
  const edges = [0, ...cuts, 100];
  return edges.slice(0, -1).map((a, i) => {
    const lo = i === 0 ? 0 : a + gap / 2;
    const hi = i === edges.length - 2 ? 100 : edges[i + 1] - gap / 2;
    return `linear-gradient(${angle}deg, rgba(0,0,0,0) ${lo}%, #000 ${lo}%, #000 ${hi}%, rgba(0,0,0,0) ${hi}%)`;
  });
};

export const CutGlyph: React.FC<CutGlyphProps> = ({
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
  shadow = [-30, 30],
  color = C.white,
  shadowColor = C.grey,
  opacity = 1,
  font = F.latin,
  weight = 900,
}) => {
  const masks = (cuts.length ? pieceMasks(cuts, gap, angle) : [null]).map((mk, i) => (drop.includes(i) ? "hide" : mk));
  const glyph = (fill: string, mask: string | null, d: [number, number], key: string) => (
    <div
      key={key}
      style={{
        ...abs,
        left: d[0],
        top: d[1],
        fontFamily: font,
        fontWeight: weight,
        fontSize: size,
        lineHeight: 1,
        color: fill,
        whiteSpace: "pre",
        WebkitMaskImage: mask ?? undefined,
        maskImage: mask ?? undefined,
        transform: mirror ? "scaleX(-1)" : undefined,
      }}
    >
      {shape ? shape(fill) : ch}
    </div>
  );
  return (
    <div style={{ ...abs, left: x, top: y, transformOrigin: `${size * 0.4}px ${size * 0.5}px`, transform: `rotate(${rotate}deg) scale(${scale})`, opacity }}>
      {shadow
        ? masks.map((mk, i) =>
            mk === "hide" ? null : glyph(shadowColor, mk, [shadow[0] + (shifts?.[i]?.[0] ?? 0), shadow[1] + (shifts?.[i]?.[1] ?? 0)], `s${i}`),
          )
        : null}
      {masks.map((mk, i) => (mk === "hide" ? null : glyph(color, mk, [shifts?.[i]?.[0] ?? 0, shifts?.[i]?.[1] ?? 0], `g${i}`)))}
    </div>
  );
};

/** outlined triangle 'Δ' (the A of ΔIO) as an SVG shape for CutGlyph: w x h box, stroke px */
export const deltaShape = (w: number, h: number, stroke: number) => (fill: string) => {
  const side = Math.hypot(w / 2, h);
  const r = (w * h) / (w + 2 * side); // inradius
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

// ---------------------------------------------------------------- small graphic accents
/** small black glitch bar that flickers on/off per anim frame */
export const GlitchBar: React.FC<{ t: number; from: number; to: number; x: number; y: number; w: number; h: number; seed?: number }> = ({
  t,
  from,
  to,
  x,
  y,
  w,
  h,
  seed = 3,
}) => {
  if (t < from || t >= to) return null;
  const f = Math.round(t / AF);
  if (rand(seed + f * 1.37) < 0.3) return null;
  const j = (rand(seed * 5 + f) - 0.5) * 16;
  return <div style={{ ...abs, left: x + j, top: y, width: w, height: h, background: "#141416" }} />;
};

/** thin white zig-zag 'shock' strokes that redraw every 2 anim frames */
export const ShockStrokes: React.FC<{ t: number; from: number; to: number; spots: [number, number, number][] }> = ({ t, from, to, spots }) => {
  if (t < from || t >= to) return null;
  const f = Math.floor((t - from) / (2 * AF));
  return (
    <svg style={{ ...abs }} width={1920} height={1080} viewBox="0 0 1920 1080">
      {spots.map(([cx, cy, ang], i) => {
        const len = 120 + rand(i * 3 + f) * 60;
        const n = 4;
        const pts: string[] = [];
        for (let k = 0; k <= n; k++) {
          const u = (k / n) * len;
          const v = (k % 2 === 0 ? -1 : 1) * (12 + rand(i * 11 + k + f * 5) * 10);
          const a = (ang * Math.PI) / 180;
          pts.push(`${cx + u * Math.cos(a) - v * Math.sin(a)},${cy + u * Math.sin(a) + v * Math.cos(a)}`);
        }
        return <polyline key={i} points={pts.join(" ")} fill="none" stroke={C.white} strokeWidth={4} strokeLinejoin="miter" strokeLinecap="square" />;
      })}
    </svg>
  );
};
