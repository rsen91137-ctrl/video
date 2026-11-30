import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { C, F_BLOCK, F_JP, F_LABEL, F_SANS, clamp, img, popIn, rand } from "./lib";

/* ------------------------------------------------------------------ */
/* Character / prop image placed by its bottom-center or center point */
/* ------------------------------------------------------------------ */
export const Pic: React.FC<{
  src: string;
  x: number; // center x
  y: number; // anchor y
  h: number; // display height
  anchor?: "bottom" | "center";
  enter?: number; // frame where it pops in
  enterFrom?: "pop" | "bottom" | "left" | "right" | "fade" | "none";
  bob?: number; // px amplitude of idle bob
  bobSpeed?: number;
  flip?: boolean;
  rotate?: number;
  opacity?: number;
  style?: React.CSSProperties;
  ratio: number; // width / height of the image
}> = ({ src, x, y, h, anchor = "bottom", enter = 0, enterFrom = "pop", bob = 6, bobSpeed = 0.18, flip, rotate = 0, opacity = 1, style, ratio }) => {
  const frame = useCurrentFrame();
  const p = popIn(frame, enter, 9);
  const w = h * ratio;
  let dx = 0, dy = 0, sc = 1, op = opacity;
  if (enterFrom === "pop") { sc = 0.6 + 0.4 * p; op *= interpolate(frame, [enter, enter + 4], [0, 1], clamp); }
  if (enterFrom === "bottom") dy = (1 - p) * (h * 0.6);
  if (enterFrom === "left") dx = -(1 - p) * 700;
  if (enterFrom === "right") dx = (1 - p) * 700;
  if (enterFrom === "fade") op *= interpolate(frame, [enter, enter + 8], [0, 1], clamp);
  if (frame < enter && enterFrom !== "none") op = 0;
  const b = Math.sin((frame - enter) * bobSpeed) * bob;
  const top = anchor === "bottom" ? y - h : y - h / 2;
  return (
    <Img
      src={img(src)}
      style={{
        position: "absolute",
        left: x - w / 2,
        top,
        width: w,
        height: h,
        opacity: op,
        translate: `${dx}px ${dy + b}px`,
        scale: `${flip ? -sc : sc} ${sc}`,
        rotate: `${rotate}deg`,
        transformOrigin: anchor === "bottom" ? "50% 100%" : "50% 50%",
        ...style,
      }}
    />
  );
};

/* ------------------------------------------------------------------ */
/* Big blocky white text with grey extruded shadow (kinetic type)     */
/* ------------------------------------------------------------------ */
export const extrude = (depth = 14, color = C.shadow, dx = -1, dy = 1) =>
  Array.from({ length: depth }, (_, i) => `${dx * (i + 1)}px ${dy * (i + 1)}px 0 ${color}`).join(",");

export const BigText: React.FC<{
  text: string;
  x: number;
  y: number;
  size: number;
  start: number;
  end?: number;
  font?: string;
  color?: string;
  shadow?: string;
  rotate?: number;
  align?: "left" | "center" | "right";
  slam?: boolean;
  letterSpacing?: number;
  vertical?: boolean;
}> = ({ text, x, y, size, start, end = 1e9, font = F_JP, color = C.white, shadow, rotate = 0, align = "left", slam = true, letterSpacing = 0, vertical }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame >= end) return null;
  const p = popIn(frame, start, 7);
  const sc = slam ? interpolate(p, [0, 1], [1.5, 1]) : 1;
  const op = interpolate(frame, [start, start + 3], [0, 1], clamp);
  const tx = align === "center" ? "-50%" : align === "right" ? "-100%" : "0%";
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: `${tx} 0`,
        fontFamily: font,
        fontSize: size,
        lineHeight: 1,
        color,
        whiteSpace: "nowrap",
        letterSpacing,
        textShadow: shadow ?? extrude(Math.round(size / 18)),
        scale: `${sc}`,
        rotate: `${rotate}deg`,
        opacity: op,
        writingMode: vertical ? "vertical-rl" : undefined,
        transformOrigin: "50% 50%",
      }}
    >
      {text}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Glitchy alien word made of sliced, offset copies                    */
/* ------------------------------------------------------------------ */
export const GlitchWord: React.FC<{ text: string; x: number; y: number; size: number; start: number; end: number; seed?: number }> = ({ text, x, y, size, start, end, seed = 1 }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame >= end) return null;
  const local = frame - start;
  const p = popIn(frame, start, 6);
  const jitter = Math.floor(local / 3);
  const slices = [0, 0.33, 0.66];
  const base: React.CSSProperties = { position: "absolute", left: 0, top: 0, fontFamily: F_JP, fontSize: size, lineHeight: 1, whiteSpace: "nowrap", letterSpacing: -size * 0.04 };
  return (
    <div style={{ position: "absolute", left: x, top: y, scale: `${interpolate(p, [0, 1], [1.35, 1])}`, opacity: interpolate(local, [0, 2], [0, 1], clamp) }}>
      {/* outline ghost behind */}
      <div style={{ ...base, color: "transparent", WebkitTextStroke: `3px rgba(255,255,255,0.55)`, translate: `${size * 0.22}px ${-size * 0.12}px`, opacity: 0.8 }}>{text}</div>
      {slices.map((s, i) => {
        const off = (rand(seed * 13 + i * 7 + jitter) - 0.5) * size * 0.18;
        return (
          <div key={i} style={{ ...base, color: C.white, textShadow: extrude(Math.round(size / 16)), clipPath: `inset(${s * 100}% 0 ${(1 - s - 0.34) * 100}% 0)`, translate: `${off}px 0` }}>
            {text}
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Dark tag label: "BALA BA BA BA"                                      */
/* ------------------------------------------------------------------ */
export const Label: React.FC<{ text: string; x: number; y: number; start: number; end: number; vertical?: boolean; size?: number }> = ({ text, x, y, start, end, vertical, size = 44 }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame >= end) return null;
  const local = frame - start;
  const chars = Math.min(text.length, Math.floor(local * 1.6) + 1);
  const p = popIn(frame, start, 6);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        background: "rgba(40,40,44,0.92)",
        color: "#F1F1F1",
        fontFamily: F_LABEL,
        fontWeight: 400,
        fontSize: size,
        letterSpacing: 2,
        padding: vertical ? "16px 8px" : "6px 16px",
        writingMode: vertical ? "vertical-rl" : undefined,
        whiteSpace: "nowrap",
        scale: `${0.8 + 0.2 * p}`,
        opacity: p,
      }}
    >
      {text.slice(0, chars)}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Vertical lyric text revealed character by character                 */
/* ------------------------------------------------------------------ */
export const VLyric: React.FC<{
  lines: string[];
  x: number; // right edge x of first column
  y: number;
  size: number;
  start: number;
  end: number;
  perChar?: number; // frames per char
  color?: string;
  font?: string;
  gap?: number;
  fadeOut?: number;
}> = ({ lines, x, y, size, start, end, perChar = 4, color = C.white, font = F_BLOCK, gap = 0.25, fadeOut = 6 }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame >= end) return null;
  const local = frame - start;
  const op = interpolate(frame, [end - fadeOut, end], [1, 0], clamp);
  let idx = 0;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity: op }}>
      {lines.map((line, li) => (
        <div key={li} style={{ position: "absolute", left: x - (li + 1) * size * (1 + gap), top: y + li * size * 0.6 }}>
          {line.split("").map((ch, ci) => {
            const myIdx = idx++;
            const t = local - myIdx * perChar;
            const p = popIn(t, 0, 6);
            return (
              <div
                key={ci}
                style={{
                  position: "absolute",
                  top: ci * size * 1.05,
                  left: 0,
                  width: size,
                  textAlign: "center",
                  fontFamily: font,
                  fontSize: size,
                  lineHeight: 1,
                  color,
                  opacity: t < 0 ? 0 : p,
                  scale: `${0.4 + 0.6 * p}`,
                  textShadow: "0 3px 0 rgba(0,0,0,0.12)",
                }}
              >
                {ch}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/* Horizontal lyric, typewriter style */
export const HLyric: React.FC<{
  text: string; x: number; y: number; size: number; start: number; end: number; perChar?: number; color?: string; font?: string; align?: "left" | "center"; shadow?: string; highlight?: { from: number; to: number; color: string };
}> = ({ text, x, y, size, start, end, perChar = 3, color = C.white, font = F_BLOCK, align = "left", shadow = "0 4px 0 rgba(0,0,0,0.15)", highlight }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame >= end) return null;
  const local = frame - start;
  const op = interpolate(frame, [end - 5, end], [1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: align === "center" ? "-50% 0" : undefined, whiteSpace: "nowrap", opacity: op }}>
      {text.split("").map((ch, i) => {
        const t = local - i * perChar;
        const p = popIn(t, 0, 6);
        const hl = highlight && i >= highlight.from && i < highlight.to;
        return (
          <span key={i} style={{ display: "inline-block", fontFamily: font, fontSize: size, lineHeight: 1.1, color: hl ? highlight!.color : color, opacity: t < 0 ? 0 : p, scale: `${0.5 + 0.5 * p}`, textShadow: shadow }}>
            {ch}
          </span>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Speech bubble                                                        */
/* ------------------------------------------------------------------ */
export const Bubble: React.FC<{ x: number; y: number; w: number; h: number; start: number; end: number; children: React.ReactNode; tail?: "left" | "right"; color?: string; opacityMax?: number }> = ({ x, y, w, h, start, end, children, tail = "right", color = "#FFFFFF", opacityMax = 1 }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame >= end) return null;
  const p = popIn(frame, start, 7);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, scale: `${0.5 + 0.5 * p}`, opacity: p * opacityMax, transformOrigin: tail === "right" ? "90% 100%" : "10% 100%" }}>
      <svg width={w} height={h + 40} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={color} />
        {tail === "right" ? <path d={`M ${w * 0.72} ${h * 0.85} L ${w * 0.95} ${h + 30} L ${w * 0.55} ${h * 0.95} Z`} fill={color} /> : <path d={`M ${w * 0.28} ${h * 0.85} L ${w * 0.05} ${h + 30} L ${w * 0.45} ${h * 0.95} Z`} fill={color} />}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Hand-drawn wobbly white frame (boiling line)                         */
/* ------------------------------------------------------------------ */
export const SketchFrame: React.FC<{ inset?: number; color?: string; width?: number }> = ({ inset = 60, color = "#FFFFFF", width = 6 }) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 4);
  const x0 = inset, y0 = inset, x1 = 1920 - inset, y1 = 1080 - inset;
  const j = (k: number) => (rand(seed * 31 + k) - 0.5) * 8;
  const line = (ax: number, ay: number, bx: number, by: number, k: number) => {
    const n = 6;
    let d = `M ${ax + j(k)} ${ay + j(k + 1)}`;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      d += ` L ${ax + (bx - ax) * t + j(k + i * 2)} ${ay + (by - ay) * t + j(k + i * 2 + 1)}`;
    }
    return d;
  };
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      {[0, 1].map((r) => (
        <g key={r} opacity={r ? 0.55 : 1}>
          <path d={line(x0, y0 + r * 6, x1, y0 - r * 4, 10 + r * 50)} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" />
          <path d={line(x1 + r * 5, y0, x1 - r * 3, y1, 20 + r * 50)} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" />
          <path d={line(x1, y1 - r * 5, x0, y1 + r * 3, 30 + r * 50)} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" />
          <path d={line(x0 - r * 4, y1, x0 + r * 5, y0, 40 + r * 50)} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* Claude sunburst mark (simple vector)                                 */
/* ------------------------------------------------------------------ */
export const Burst: React.FC<{ size: number; color?: string; rays?: number; style?: React.CSSProperties }> = ({ size, color = C.claude, rays = 10, style }) => {
  const r = size / 2;
  const paths = Array.from({ length: rays }, (_, i) => {
    const a = (i / rays) * Math.PI * 2;
    const len = r * (i % 2 ? 0.82 : 1);
    const wdt = r * 0.13;
    const x2 = r + Math.cos(a) * len, y2 = r + Math.sin(a) * len;
    const px = Math.cos(a + Math.PI / 2) * wdt, py = Math.sin(a + Math.PI / 2) * wdt;
    return `M ${r + px * 0.6} ${r + py * 0.6} L ${x2 + px * 0.25} ${y2 + py * 0.25} L ${x2 - px * 0.25} ${y2 - py * 0.25} L ${r - px * 0.6} ${r - py * 0.6} Z`;
  });
  return (
    <svg width={size} height={size} style={style}>
      {paths.map((d, i) => <path key={i} d={d} fill={color} strokeLinejoin="round" />)}
      <circle cx={r} cy={r} r={r * 0.16} fill={color} />
    </svg>
  );
};

/* Sparkle star */
export const Sparkle: React.FC<{ x: number; y: number; size: number; start: number; color?: string }> = ({ x, y, size, start, color = "#FFF6C8" }) => {
  const frame = useCurrentFrame();
  if (frame < start) return null;
  const t = frame - start;
  const s = interpolate(t, [0, 5, 14], [0, 1.2, 0.9], clamp) * (1 + 0.08 * Math.sin(t * 0.5));
  return (
    <svg width={size} height={size} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, scale: `${s}`, rotate: `${t * 2}deg` }} viewBox="-50 -50 100 100">
      <path d="M0,-50 C6,-8 8,-6 50,0 C8,6 6,8 0,50 C-6,8 -8,6 -50,0 C-8,-6 -6,-8 0,-50 Z" fill={color} />
    </svg>
  );
};

/* Small golden halo ring (for prop animation) */
export const HaloRing: React.FC<{ x: number; y: number; w: number; style?: React.CSSProperties }> = ({ x, y, w, style }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - w * 0.14, width: w, height: w * 0.28, borderRadius: "50%", border: `${Math.max(4, w * 0.05)}px solid #FFE08A`, boxShadow: "0 0 18px 6px rgba(255,214,110,0.7), inset 0 0 10px 3px rgba(255,214,110,0.6)", ...style }} />
);

/* Top-right watermark */
export const Watermark: React.FC = () => (
  <div style={{ position: "absolute", right: 46, top: 30, display: "flex", alignItems: "center", gap: 10, opacity: 0.85 }}>
    <Burst size={34} color="#FFFFFF" />
    <div style={{ fontFamily: F_SANS, fontWeight: 700, fontSize: 26, color: "#FFFFFF", textShadow: "0 1px 3px rgba(0,0,0,0.35)" }}>人是神 · Claude ver.</div>
  </div>
);

/* Full screen flash */
export const Flash: React.FC<{ at: number; color?: string; dur?: number }> = ({ at, color = "#FFFFFF", dur = 6 }) => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [at - 1, at, at + dur], [0, 0.9, 0], clamp);
  if (op <= 0) return null;
  return <AbsoluteFill style={{ background: color, opacity: op }} />;
};

/* Wipe-in background color block */
export const ColorWipe: React.FC<{ color: string; start: number; dur?: number; from?: "left" | "right" | "bottom" | "circle" }> = ({ color, start, dur = 8, from = "left" }) => {
  const frame = useCurrentFrame();
  if (frame < start) return null;
  const p = interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  let clip = "";
  if (from === "left") clip = `inset(0 ${(1 - p) * 100}% 0 0)`;
  if (from === "right") clip = `inset(0 0 0 ${(1 - p) * 100}%)`;
  if (from === "bottom") clip = `inset(${(1 - p) * 100}% 0 0 0)`;
  if (from === "circle") clip = `circle(${p * 120}% at 50% 50%)`;
  return <AbsoluteFill style={{ background: color, clipPath: clip }} />;
};

/* Faint outline letters in the background (decor) */
export const OutlineDecor: React.FC<{ text: string; x: number; y: number; size: number; opacity?: number; rotate?: number }> = ({ text, x, y, size, opacity = 0.35, rotate = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: F_JP, fontSize: size, color: "transparent", WebkitTextStroke: "2px rgba(255,255,255,0.9)", opacity, rotate: `${rotate}deg`, whiteSpace: "nowrap", lineHeight: 1 }}>{text}</div>
);
