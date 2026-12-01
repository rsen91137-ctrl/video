// Shared helpers for StoryA / StoryB (song 72.08-97.60 s): letterbox, art loading with a missing-file fallback,
// keyframe tracks, in-world lyric text and the global display frame.
import React from "react";
import { AbsoluteFill, Img, getStaticFiles, staticFile, useCurrentFrame } from "remotion";
import { AF, C, F, clamp01, cue, easeOutCubic, lerp, prog, sf, type Syl, type Vowel } from "../../theme";
import lyricsFull from "../../data/lyrics_full.json";

export const W = 1920;
export const H = 1080;

/** global 30 fps display frame (the glitch transitions and hard cuts that ignore the 24 fps pulldown) */
export const useGlobalFrame = (sectionStart: number) => useCurrentFrame() + sf(sectionStart);

export const Fill: React.FC<{ children?: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill style={{ overflow: "hidden", ...style }}>{children}</AbsoluteFill>
);

/** full-frame layer that does NOT clip (camera containers) */
export const Layer: React.FC<{ children?: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, ...style }}>{children}</div>
);

// ---------------------------------------------------------------- art files
let staticNames: Set<string> | null = null;
export const hasStatic = (p: string) => {
  if (!staticNames) {
    try {
      staticNames = new Set(getStaticFiles().map((f) => f.name));
    } catch {
      staticNames = new Set();
    }
  }
  return staticNames.has(p);
};

/** an image from public/ (absolute box); a flat stand-in when the file does not exist yet */
export const Art: React.FC<{ src: string; style: React.CSSProperties; fallback?: string }> = ({ src, style, fallback = "#2B3440" }) =>
  hasStatic(src) ? (
    <Img src={staticFile(src)} style={{ position: "absolute", display: "block", ...style }} />
  ) : (
    <div style={{ position: "absolute", background: fallback, ...style }} />
  );

// ---------------------------------------------------------------- letterbox
export const LB = 118; // the original's bar height (11 % of the frame)
export const Letterbox: React.FC<{ h?: number; color?: string }> = ({ h = LB, color = "#000" }) =>
  h <= 0 ? null : (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: h, background: color }} />
      <div style={{ position: "absolute", left: 0, top: H - h, width: W, height: h, background: color }} />
    </>
  );

// ---------------------------------------------------------------- keyframe tracks
export type K = { t: number; x?: number; y?: number; r?: number; s?: number; o?: number; e?: (p: number) => number };
export type V = { x: number; y: number; r: number; s: number; o: number };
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

/** scale-about-a-point camera container */
export const Cam: React.FC<{ s: number; ox: number; oy: number; dx?: number; dy?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  s,
  ox,
  oy,
  dx = 0,
  dy = 0,
  children,
  style,
}) => (
  <Layer style={{ transformOrigin: `${ox}px ${oy}px`, transform: `translate(${dx}px, ${dy}px) scale(${s})`, ...style }}>{children}</Layer>
);

// ---------------------------------------------------------------- lyric type
/** heavy Chinese lyric glyphs (Noto Sans SC Black, thickened like the phone scene's display type) */
export const lyricStyle = (size: number, color: string = C.white): React.CSSProperties => ({
  fontFamily: F.sc,
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1,
  color,
  whiteSpace: "pre",
  WebkitTextStroke: `${(size * 0.022).toFixed(1)}px ${color}`,
});

/** a row of glyphs on a fixed pitch; `shown(i)` returns the glyph's opacity (0 = hidden) */
export const GlyphRow: React.FC<{
  text: string;
  x: number;
  y: number;
  size: number;
  pitch: number;
  color?: string;
  shown?: (i: number) => number;
  style?: React.CSSProperties;
}> = ({ text, x, y, size, pitch, color = C.white, shown, style }) => (
  <>
    {Array.from(text).map((ch, i) => {
      const o = shown ? shown(i) : 1;
      if (o <= 0) return null;
      return (
        <div key={i} style={{ position: "absolute", left: x + i * pitch, top: y, opacity: o, ...lyricStyle(size, color), ...style }}>
          {ch}
        </div>
      );
    })}
  </>
);

// ---------------------------------------------------------------- syllables
type RawSyl = { text: string; start: number; end: number; vowel: string };
/** syllables of one section of data/lyrics_full.json (our text on the original vocal timing) */
export const sylsOf = (sec: string): Syl[] =>
  ((lyricsFull.sections.find((s) => s.sec === sec)?.syllables ?? []) as RawSyl[]).map((y) => ({
    text: y.text,
    start: y.start,
    end: y.end,
    vowel: y.vowel as Vowel,
  }));

/** per-glyph reveal: 0 before the syllable's display frame, then a 2-anim-frame fade-in */
export const glyphOn = (t: number, at: number) => (t >= cue(at) ? Math.max(0.35, prog(t, cue(at), 2 * AF)) : 0);
