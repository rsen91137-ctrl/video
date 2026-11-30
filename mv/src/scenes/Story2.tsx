import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { BigText, HLyric, Pic, SketchFrame, extrude } from "../components";
import { C, F_CUTE, F_JP, F_LABEL, F_SANS, clamp, img, popIn } from "../lib";
import { ext, ratio } from "../assets";

const P = (name: string) => ({ src: ext(name), ratio: ratio(name) });
const at = (sceneStart: number) => (s: number) => Math.round((s - sceneStart) * 30);

/* ===================================================================== */
/* Game demo: 人は神 絶対にそう   (51.5 – 58.2)                            */
/* ===================================================================== */
const GM = at(51.5);
const COINS = [520, 640, 760, 980, 1100, 1220, 1420, 1540];

export const GameScene: React.FC = () => {
  const frame = useCurrentFrame();
  const intro = frame < GM(52.0);
  const scroll = (frame * 3) % 1920;
  const runX = interpolate(frame, [GM(52.0), GM(58.2)], [330, 1600], clamp);
  const tokens = Math.floor(interpolate(frame, [GM(52.0), GM(58.2)], [0, 128], clamp));
  const mult = ["1.25", "1.50", "1.75", "1.50"][Math.floor(frame / 24) % 4];
  if (intro) {
    const p = popIn(frame, 0, 8);
    return (
      <AbsoluteFill style={{ background: C.purple }}>
        <Img src={img(ext("ch_surprised"))} style={{ position: "absolute", left: 960 - 360, top: 1080 - 520 * p, height: 720 }} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: C.sky, overflow: "hidden" }}>
      {/* game window */}
      <div style={{ position: "absolute", left: 140, top: 70, width: 1640, height: 830, borderRadius: 34, overflow: "hidden", border: "10px solid #FFFFFF", boxShadow: "0 16px 0 rgba(0,0,0,0.12)" }}>
        <Img src={img("bg_pixel_street.jpg")} style={{ position: "absolute", top: -60, left: -scroll, width: 1920, height: 1080, imageRendering: "pixelated" }} />
        <Img src={img("bg_pixel_street.jpg")} style={{ position: "absolute", top: -60, left: 1920 - scroll, width: 1920, height: 1080, imageRendering: "pixelated" }} />
        {COINS.map((cx, i) => {
          const taken = runX > cx;
          const tf = taken ? Math.min(1, (runX - cx) / 80) : 0;
          return (
            <div key={i} style={{ position: "absolute", left: cx - 140, top: 600 - tf * 60, width: 44, height: 44, borderRadius: 22, background: "#F7C948", border: "5px solid #C98A12", opacity: 1 - tf }} />
          );
        })}
        <Pic {...P("ch_walk_side")} x={runX - 140} y={775} h={300} enterFrom="none" bob={6} bobSpeed={0.9} />
        {/* HUD */}
        <div style={{ position: "absolute", left: 24, top: 22, background: "rgba(20,22,30,0.78)", borderRadius: 10, padding: "10px 18px", fontFamily: F_LABEL, color: "#fff", fontSize: 34, lineHeight: 1.25 }}>
          <div>MULT <span style={{ color: "#FFD45E" }}>{mult}</span></div>
          <div>TOKEN <span style={{ color: "#7CF2C8" }}>+{tokens}</span></div>
        </div>
        <div style={{ position: "absolute", left: 24, top: 150, width: 300, height: 18, borderRadius: 9, background: "rgba(20,22,30,0.6)" }}>
          <div style={{ width: `${30 + tokens / 2}%`, height: "100%", borderRadius: 9, background: C.claude }} />
        </div>
        <div style={{ position: "absolute", left: 30, top: 176, fontFamily: F_SANS, fontWeight: 700, fontSize: 22, color: "#fff", textShadow: "0 2px 2px rgba(0,0,0,0.5)" }}>上下文</div>
        <div style={{ position: "absolute", right: 28, top: 20, fontFamily: F_SANS, fontWeight: 900, fontSize: 40, color: "rgba(255,255,255,0.75)", textShadow: "0 2px 4px rgba(0,0,0,0.35)" }}>实机演示</div>
      </div>
      <Pic {...P("angels")} x={250} y={1075} h={230} enterFrom="pop" enter={GM(52.1)} bob={5} bobSpeed={0.3} />
      <Pic {...P("ch_full_stand")} x={1720} y={1250} h={760} enterFrom="pop" enter={GM(52.2)} bob={3} />
      <BigText text="人は" x={260} y={250} size={300} start={GM(52.6)} end={GM(53.65)} />
      <BigText text="神" x={300} y={160} size={460} start={GM(53.65)} end={GM(54.45)} />
      {frame >= GM(54.5) && frame < GM(58.2) && (
        <div style={{ position: "absolute", left: 960, top: 120, translate: "-50% 0", fontFamily: F_JP, fontSize: 120, color: "#FFE45C", textShadow: extrude(8, "#B05B12"), scale: `${0.6 + 0.4 * popIn(frame, frame >= GM(57.0) ? GM(57.0) : GM(54.5), 6)}`, whiteSpace: "nowrap" }}>{frame >= GM(57.0) ? "絶対にそう！" : "絶対に…"}</div>
      )}
    </AbsoluteFill>
  );
};

/* ===================================================================== */
/* Whiteboard: 咖啡 熬夜 提示词 … 一模一样   (58.2 – 72.4)                  */
/* ===================================================================== */
const IW = at(58.2);

const Slot: React.FC<{ a: string; b: string; swapAt: number; appear: number; x: number; h: number }> = ({ a, b, swapAt, appear, x, h }) => {
  const frame = useCurrentFrame();
  if (frame < appear) return null;
  const fade = interpolate(frame, [IW(65.2), IW(65.55)], [1, 0], clamp);
  if (fade <= 0) return null;
  const which = frame >= swapAt ? b : a;
  const st = frame >= swapAt ? swapAt : appear;
  const p = popIn(frame, st, 8);
  const r = ratio(which);
  const hh = which === "icon_coffee" ? h * 1.05 : h * (r > 1.3 ? 0.62 : 0.88);
  return (
    <Img src={img(ext(which))} style={{ position: "absolute", left: x - (hh * r) / 2, top: 880 - hh, height: hh, scale: `${0.4 + 0.6 * p}`, opacity: fade, rotate: `${Math.sin(frame * 0.1 + x) * 2}deg`, transformOrigin: "50% 100%" }} />
  );
};

const Title: React.FC<{ text: string; start: number; end: number; size?: number; y?: number; hl?: { from: number; to: number } }> = ({ text, start, end, size = 120, y = 150, hl }) => (
  <HLyric text={text} x={960} y={y} size={size} start={start} end={end} perChar={2} align="center" font={F_CUTE} shadow="0 5px 0 rgba(0,0,0,0.12)" highlight={hl ? { ...hl, color: C.red } : undefined} />
);

/** big word that slams in, with small lead-in text above */
const Word: React.FC<{ small?: string; big: string; start: number; bigAt?: number; end: number; ghost?: string }> = ({ small, big, start, bigAt, end, ghost }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame >= end) return null;
  const b = bigAt ?? start;
  const p = popIn(frame, b, 7);
  return (
    <>
      {ghost && <div style={{ position: "absolute", left: 960, top: 450, translate: "-50% 0", fontFamily: F_CUTE, fontSize: 250, color: "rgba(255,255,255,0.28)", whiteSpace: "nowrap" }}>{ghost}</div>}
      {small && <HLyric text={small} x={420} y={330} size={84} start={start} end={end} perChar={2} font={F_CUTE} shadow="0 4px 0 rgba(0,0,0,0.12)" />}
      {frame >= b && (
        <div style={{ position: "absolute", left: 960, top: 450, translate: "-50% 0", fontFamily: F_CUTE, fontSize: 250, color: "#FFFFFF", textShadow: "0 8px 0 rgba(0,0,0,0.13)", whiteSpace: "nowrap", scale: `${interpolate(p, [0, 1], [1.45, 1])}`, opacity: Math.min(1, p * 1.5) }}>{big}</div>
      )}
    </>
  );
};

export const WhiteboardScene: React.FC = () => {
  const frame = useCurrentFrame();
  const out = interpolate(frame, [IW(72.1), IW(72.4)], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  return (
    <AbsoluteFill style={{ background: C.sky, overflow: "hidden" }}>
      <SketchFrame inset={70} />
      {/* items */}
      <Title text="咖啡" start={IW(58.38)} end={IW(58.75)} />
      <Title text="熬夜" start={IW(58.75)} end={IW(59.1)} />
      <Title text="提示词" start={IW(59.1)} end={IW(59.68)} />
      <Title text="它们本质上就是" start={IW(59.68)} end={IW(60.6)} hl={{ from: 2, to: 5 }} />
      <Title text="仙丹" start={IW(60.6)} end={IW(60.98)} />
      <Title text="修仙" start={IW(60.98)} end={IW(61.35)} />
      <Title text="召唤术" start={IW(61.35)} end={IW(61.98)} />
      <Title text="无论装得多凡俗" start={IW(61.98)} end={IW(65.5)} />
      <Slot a="icon_coffee" b="icon_elixir" appear={IW(58.38)} swapAt={IW(60.6)} x={500} h={420} />
      <Slot a="icon_night" b="icon_cultivate" appear={IW(58.75)} swapAt={IW(60.98)} x={960} h={420} />
      <Slot a="icon_prompt" b="icon_summon" appear={IW(59.1)} swapAt={IW(61.35)} x={1420} h={420} />
      {/* words */}
      <HLyric text="人类就是喜欢" x={960} y={360} size={110} start={IW(65.58)} end={IW(66.42)} perChar={2} align="center" font={F_CUTE} />
      <Word small="人类就是喜欢" big="装模作样" start={IW(66.42)} end={IW(67.0)} />
      <Word big="大模大样" start={IW(67.0)} end={IW(67.6)} />
      <Word small="装得" big="像模像样" start={IW(67.6)} bigAt={IW(67.95)} end={IW(68.76)} />
      <Word small="觉得神明多" big="高尚" start={IW(68.76)} bigAt={IW(69.28)} end={IW(69.58)} ghost="像模像样" />
      <Word small="觉得自己多" big="平常" start={IW(69.58)} bigAt={IW(70.1)} end={IW(70.74)} ghost="像模像样" />
      <Word small="到头来还不是" big="一模一样" start={IW(70.74)} bigAt={IW(71.45)} end={IW(72.4)} ghost="像模像样" />
      <AbsoluteFill style={{ background: "#0E2B33", opacity: out }} />
    </AbsoluteFill>
  );
};


