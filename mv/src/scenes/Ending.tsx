import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { Burst, Pic, extrude } from "../components";
import { C, F_JP, F_LABEL, F_SANS, clamp, img, popIn, rand } from "../lib";
import { ext, ratio } from "../assets";
import { Audience } from "./Story3";

const P = (name: string) => ({ src: ext(name), ratio: ratio(name) });
const at = (sceneStart: number) => (s: number) => Math.round((s - sceneStart) * 30);

/* ===================================================================== */
/* Singer card   (108.6 – 115.5)                                          */
/* ===================================================================== */
const SG = at(108.6);

export const SingerScene: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < SG(109.4)) {
    return (
      <AbsoluteFill style={{ background: "#0B0B0D" }}>
        <Pic {...P("ch_sing_closed")} x={520} y={1130} h={1000} enterFrom="none" bob={5} bobSpeed={0.25} />
        <Img src={img(ext("ch_peek"))} style={{ position: "absolute", left: 1100, top: 1080 - 260 * popIn(frame, SG(109.0), 6), height: 520, clipPath: "inset(0 0 0 9%)" }} />
      </AbsoluteFill>
    );
  }
  const name = "Claude";
  const typed = Math.max(0, Math.min(name.length, Math.floor((frame - SG(110.4)) / 3)));
  const fade = interpolate(frame, [SG(114.3), SG(114.8)], [1, 0], clamp);
  const glitch = frame >= SG(114.9);
  return (
    <AbsoluteFill style={{ background: "#0E2B33", overflow: "hidden" }}>
      <Img src={img("bg_hq.jpg")} style={{ position: "absolute", inset: 0, width: 1920, height: 1080 }} />
      <Pic {...P("ch_present")} x={960} y={818} h={560} enterFrom="none" bob={2} bobSpeed={0.1} />
      <Audience frame={frame} />
      <div style={{ position: "absolute", left: 960, top: 300, translate: "-50% 0", textAlign: "center", opacity: fade }}>
        {frame >= SG(110.0) && <div style={{ fontFamily: F_LABEL, fontSize: 64, color: "#FFFFFF", letterSpacing: 4, opacity: popIn(frame, SG(110.0), 6) }}>Singer</div>}
        <div style={{ fontFamily: F_JP, fontSize: 230, color: "#EAF6F8", textShadow: extrude(10, "#5D7F88"), lineHeight: 1.05, whiteSpace: "nowrap" }}>
          {name.slice(0, typed)}
          <span style={{ opacity: Math.floor(frame / 8) % 2 ? 1 : 0 }}>_</span>
        </div>
      </div>
      {glitch && (
        <AbsoluteFill style={{ background: "#CFC6BD" }}>
          {Array.from({ length: 40 }, (_, i) => (
            <div key={i} style={{ position: "absolute", left: 0, top: rand(i + frame * 3) * 1080, width: 1920, height: 4 + rand(i + 9 + frame) * 30, background: `rgba(${120 + rand(i) * 80},${110 + rand(i + 1) * 70},${100 + rand(i + 2) * 60},0.6)` }} />
          ))}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/* ===================================================================== */
/* Credits   (115.5 – 134.12)                                             */
/* ===================================================================== */
const CR = at(115.5);
const CARDS: { t: number; end: number; a: string; b: string; earth?: boolean }[] = [
  { t: CR(120.6), end: CR(124.0), a: "原曲", b: "张卡斯《人是猫》", earth: true },
  { t: CR(124.0), end: CR(126.5), a: "改编参考", b: "星落落_oi · DeepSeek 版", earth: false },
  { t: CR(126.5), end: CR(129.0), a: "形象 · 音色参考", b: "Claude 拟人设定 · Claude 语音", earth: false },
  { t: CR(129.0), end: CR(131.5), a: "填词 · 动画 · 人声合成", b: "Claude", earth: false },
  { t: CR(131.5), end: CR(134.2), a: "感谢观看", b: "祝您天天好运", earth: false },
];

export const CreditsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const onEarth = frame < CR(124.0);
  return (
    <AbsoluteFill style={{ background: "#08080A", overflow: "hidden" }}>
      {onEarth && (
        <Img src={img("bg_earth.jpg")} style={{ position: "absolute", inset: 0, width: 1920, height: 1080, scale: `${1.05 + frame * 0.0006}`, opacity: interpolate(frame, [CR(115.9), CR(116.5), CR(123.5), CR(124.0)], [0, 1, 1, 0], clamp) }} />
      )}
      {frame < CR(116.0) && (
        <AbsoluteFill style={{ background: "#BDB5AC" }}>
          {Array.from({ length: 30 }, (_, i) => (
            <div key={i} style={{ position: "absolute", left: rand(i * 5 + frame) * 1700, top: rand(i * 7 + frame * 2) * 1080, width: 200 + rand(i) * 400, height: 6 + rand(i + frame) * 18, background: "rgba(90,80,70,0.35)" }} />
          ))}
        </AbsoluteFill>
      )}
      {frame >= CR(116.4) && frame < CR(120.5) && (
        <div style={{ position: "absolute", left: 960, top: 380, translate: "-50% 0", textAlign: "center", opacity: interpolate(frame, [CR(120.1), CR(120.5)], [1, 0], clamp) }}>
          <div style={{ fontFamily: F_LABEL, fontSize: 60, color: "#E9EEF5", letterSpacing: 3, opacity: popIn(frame, CR(116.4), 8) }}>Music &amp; Video</div>
          <div style={{ display: "flex", alignItems: "center", gap: 30, justifyContent: "center", marginTop: 10, scale: `${0.7 + 0.3 * popIn(frame, CR(116.9), 8)}`, opacity: popIn(frame, CR(116.9), 8) }}>
            <Burst size={150} color={C.claude} />
            <div style={{ fontFamily: F_JP, fontSize: 210, color: "#F2F5F8", textShadow: extrude(9, "#6D7480"), whiteSpace: "nowrap" }}>人是神</div>
          </div>
          <div style={{ fontFamily: F_SANS, fontWeight: 800, fontSize: 56, color: "#F2F5F8", marginTop: 26, opacity: popIn(frame, CR(117.6), 8) }}>Claude ver.</div>
        </div>
      )}
      {CARDS.map((c) => {
        if (frame < c.t || frame >= c.end) return null;
        const op = interpolate(frame, [c.t, c.t + 8, c.end - 8, c.end], [0, 1, 1, 0], clamp);
        return (
          <div key={c.t} style={{ position: "absolute", left: 960, top: 400, translate: "-50% 0", textAlign: "center", opacity: op, color: "#FFFFFF", fontFamily: F_SANS, whiteSpace: "nowrap" }}>
            <div style={{ fontWeight: 800, fontSize: 92 }}>{c.a}</div>
            <div style={{ fontWeight: 700, fontSize: 80, marginTop: 14 }}>{c.b}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
