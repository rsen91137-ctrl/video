// 72.08-72.53: the whiteboard's last frame breaks up like a VHS tape (three grey tracking-noise frames, one navy
// inverted frame), then the letterbox slides in while the frame zooms fast toward the text with bloom, an RGB split
// and growing blur (green tint on the last frame). Frame-exact on the 30 fps display (the original's glitch frames
// ignore the 24 fps pulldown). Hard cut into the HQ shot on display frame 2176 (72.533 s).
import React from "react";
import { Freeze } from "remotion";
import { Whiteboard, SECTION as WB } from "../Whiteboard";
import { easeInCubic, easeOutCubic, rand, sf } from "../../theme";
import { H, Layer, Letterbox, W } from "./common";

export const GLITCH_FIRST = 2163; // 72.100 s: first VHS frame
export const HQ_FIRST = 2176; // 72.533 s: first HQ frame

/** the whiteboard frozen on its own last frame */
const Board: React.FC = () => (
  <Freeze frame={Math.max(0, sf(WB.end) - sf(WB.start) - 1)}>
    <Whiteboard />
  </Freeze>
);

const scan: React.CSSProperties = {
  position: "absolute",
  left: 0,
  top: 0,
  width: W,
  height: H,
  background:
    "repeating-linear-gradient(0deg, rgba(0,0,0,0.25) 0px, rgba(0,0,0,0.25) 1px, rgba(255,255,255,0.07) 1px, rgba(255,255,255,0.07) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 4px)",
};

/** fine horizontal tape noise: many short faint streaks */
const TapeNoise: React.FC<{ seed: number }> = ({ seed }) => (
  <>
    {Array.from({ length: 70 }).map((_, i) => {
      const y = rand(seed + i * 1.7) * H;
      const x = rand(seed * 3 + i * 2.3) * W - 100;
      const w = 60 + rand(seed + i * 5.1) * 520;
      const o = 0.12 + rand(seed * 7 + i) * 0.3;
      const light = rand(seed + i * 9.3) > 0.45;
      return (
        <div
          key={i}
          style={{ position: "absolute", left: x, top: y, width: w, height: 1 + Math.round(rand(seed + i * 4.4) * 2), background: light ? `rgba(225,225,225,${o})` : `rgba(10,10,10,${o})` }}
        />
      );
    })}
  </>
);

/** a horizontal strip of the (filtered) board shifted sideways */
const Tear: React.FC<{ y: number; h: number; dx: number; filter: string }> = ({ y, h, dx, filter }) => (
  <Layer style={{ clipPath: `polygon(-200px ${y}px, 2120px ${y}px, 2120px ${y + h}px, -200px ${y + h}px)`, transform: `translateX(${dx}px)`, filter }}>
    <Board />
  </Layer>
);

/** thin bright dashed tracking streak */
const Streak: React.FC<{ y: number; seed: number; h?: number; o?: number }> = ({ y, seed, h = 3, o = 0.85 }) => {
  const segs = Array.from({ length: 14 }).map((_, i) => {
    const x0 = rand(seed + i * 3.1) * W;
    const len = 30 + rand(seed + i * 7.7) * 260;
    return <div key={i} style={{ position: "absolute", left: x0, top: y + (rand(seed + i) - 0.5) * 4, width: len, height: h, background: `rgba(235,235,235,${o})` }} />;
  });
  return <>{segs}</>;
};

/** bright head-switching noise band (bottom of the tape frame) */
const HeadSwitch: React.FC<{ y: number; h: number; seed: number }> = ({ y, h, seed }) => (
  <div
    style={{
      position: "absolute",
      left: -40,
      top: y,
      width: W + 80,
      height: h,
      transform: `translateX(${(rand(seed) - 0.5) * 60}px)`,
      background: `repeating-linear-gradient(90deg, rgba(250,250,250,0.95) 0px, rgba(250,250,250,0.95) ${6 + rand(seed + 1) * 20}px, rgba(120,120,120,0.9) ${
        26 + rand(seed + 2) * 20
      }px, rgba(250,250,250,0.95) ${60 + rand(seed + 3) * 40}px)`,
      filter: "blur(1px)",
    }}
  />
);

// the tape frames are luminance-inverted: mid-grey ground, dark type (as in the original)
const GREY = "grayscale(1) invert(1) contrast(0.5) brightness(0.95)";

const VhsFrame: React.FC<{ k: number }> = ({ k }) => {
  // k = 0, 1, 2 (72.100, 72.133, 72.167)
  const shift = [
    { dx: 6, dy: 8, s: 1.0 },
    { dx: -14, dy: 34, s: 1.04 },
    { dx: -34, dy: 4, s: 1.03 },
  ][k];
  const seed = 11 + k * 17;
  const tears = [0, 1, 2, 3].map((i) => ({
    y: 120 + rand(seed + i * 5.3) * 860,
    h: 10 + rand(seed + i * 2.9) * 46,
    dx: (rand(seed + i * 8.1) - 0.5) * 90,
  }));
  return (
    <Layer style={{ background: "#3A3A3D" }}>
      <Layer style={{ transformOrigin: "960px 540px", transform: `translate(${shift.dx}px, ${shift.dy}px) scale(${shift.s})` }}>
        <Layer style={{ filter: GREY }}>
          <Board />
        </Layer>
        {tears.map((tr, i) => (
          <Tear key={i} y={tr.y} h={tr.h} dx={tr.dx} filter={GREY} />
        ))}
      </Layer>
      <TapeNoise seed={seed} />
      <Streak y={300 + rand(seed) * 200} seed={seed} />
      <Streak y={560 + rand(seed + 9) * 160} seed={seed + 40} h={2} o={0.6} />
      {k === 1 ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 46, background: "rgba(236,236,236,0.92)" }} />
      ) : (
        <HeadSwitch y={1018 + k * 8} h={26} seed={seed} />
      )}
      <div style={{ position: "absolute", left: 0, top: H - 18, width: W, height: 18, background: k === 1 ? "#1A1A1A" : "#EDEDED" }} />
      <div style={scan} />
    </Layer>
  );
};

const NavyFrame: React.FC = () => (
  <Layer style={{ background: "#1D4E7B" }}>
    <Layer style={{ transformOrigin: "960px 540px", transform: "translate(-30px, 10px) scale(1.06)", filter: "grayscale(1) invert(1) brightness(1.02) blur(1.5px)" }}>
      <Board />
    </Layer>
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: "#2A6FB0", mixBlendMode: "color" }} />
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 40, background: "rgba(240,240,240,0.9)" }} />
    <div style={{ position: "absolute", left: 0, top: H - 30, width: W, height: 30, background: "rgba(240,240,240,0.85)" }} />
    <div style={scan} />
  </Layer>
);

/** RGB split filter (red channel right, cyan left) */
const SplitDefs: React.FC<{ d: number }> = ({ d }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id="storyA-rgbsplit" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
      <feOffset in="r" dx={d} dy={0} result="r2" />
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
      <feOffset in="gb" dx={-d} dy={0} result="gb2" />
      <feBlend in="r2" in2="gb2" mode="screen" />
    </filter>
  </svg>
);

/** zoom toward the text (default: the left-centre of the frame, where the last line sits) */
const ZoomFrame: React.FC<{ k: number; zx: number; zy: number }> = ({ k, zx, zy }) => {
  // k = 0..8 (72.233 .. 72.500)
  const q = k / 8;
  const s = 1.22 + 1.05 * easeInCubic(q) + 0.25 * q;
  const tx = -330 * easeInCubic(q) - 60 * q;
  const blur = 0.8 + 5 * q * q;
  const bar = 72 + 46 * easeOutCubic(Math.min(1, q * 1.4));
  const green = k === 8;
  return (
    <Layer style={{ background: "#000" }}>
      <SplitDefs d={4 + 6 * q} />
      <Layer style={{ transformOrigin: `${zx}px ${zy}px`, transform: `translateX(${tx}px) scale(${s})` }}>
        <Layer style={{ filter: `url(#storyA-rgbsplit) blur(${blur.toFixed(2)}px)${green ? " hue-rotate(-38deg) saturate(1.25) brightness(0.92)" : ""}` }}>
          <Board />
        </Layer>
        {/* bloom on the white type */}
        <Layer style={{ filter: `blur(${(10 + 8 * q).toFixed(1)}px) brightness(1.3)`, opacity: green ? 0.2 : 0.36, mixBlendMode: "screen" }}>
          <Board />
        </Layer>
      </Layer>
      <Letterbox h={bar} />
    </Layer>
  );
};

/** zoom target: the 模 of the whiteboard's last line (一模一样) */
export const VhsGlitch: React.FC<{ f: number; zx?: number; zy?: number }> = ({ f, zx = 700, zy = 610 }) => {
  if (f >= HQ_FIRST) return null;
  if (f < GLITCH_FIRST) return <Board />;
  if (f <= GLITCH_FIRST + 2) return <VhsFrame k={f - GLITCH_FIRST} />;
  if (f === GLITCH_FIRST + 3) return <NavyFrame />;
  return <ZoomFrame k={f - (GLITCH_FIRST + 4)} zx={zx} zy={zy} />;
};
