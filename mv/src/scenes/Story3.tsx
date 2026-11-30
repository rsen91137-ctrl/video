import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { Bubble, HLyric, Pic, Sparkle } from "../components";
import { C, F_BLOCK, F_CUTE, F_SANS, clamp, img, popIn, rand } from "../lib";
import { ext, ratio } from "../assets";

const P = (name: string) => ({ src: ext(name), ratio: ratio(name) });
const at = (sceneStart: number) => (s: number) => Math.round((s - sceneStart) * 30);

/* Dark silhouettes of the little angels in the foreground */
export const Audience: React.FC<{ frame: number }> = ({ frame }) => {
  const heads = [
    { x: 120, y: 820, s: 1.25 }, { x: 420, y: 900, s: 1.0 }, { x: 1500, y: 900, s: 1.0 }, { x: 1800, y: 820, s: 1.25 },
  ];
  return (
    <>
      {heads.map((h, i) => {
        const b = Math.sin(frame * 0.12 + i) * 5;
        return (
          <div key={i} style={{ position: "absolute", left: h.x - 120 * h.s, top: h.y + b, width: 240 * h.s, height: 420 * h.s }}>
            <div style={{ position: "absolute", left: 30 * h.s, top: -26 * h.s, width: 180 * h.s, height: 44 * h.s, borderRadius: "50%", border: `${7 * h.s}px solid rgba(255,214,110,0.55)` }} />
            <div style={{ position: "absolute", inset: 0, borderRadius: `${120 * h.s}px ${120 * h.s}px 30px 30px`, background: "#23292F" }} />
          </div>
        );
      })}
    </>
  );
};

/* ===================================================================== */
/* HQ briefing: 这无中生有的本领   (72.4 – 75.4)                            */
/* ===================================================================== */
const HQ = at(72.4);

export const HQScene: React.FC<{ caption?: boolean }> = ({ caption = true }) => {
  const frame = useCurrentFrame();
  const z = interpolate(frame, [0, 90], [1.06, 1.0], clamp);
  const scan = interpolate(frame, [0, 10], [0, 1080], clamp);
  return (
    <AbsoluteFill style={{ background: "#0E2B33", overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: `${z}` }}>
        <Img src={img("bg_hq.jpg")} style={{ position: "absolute", inset: 0, width: 1920, height: 1080 }} />
        <Pic {...P("ch_present")} x={960} y={818} h={560} enterFrom="none" bob={2} bobSpeed={0.1} />
        <Audience frame={frame} />
      </AbsoluteFill>
      {frame < 12 && <div style={{ position: "absolute", left: 0, top: scan, width: 1920, height: 6, background: "#7CF2C8", boxShadow: "0 0 24px 8px rgba(124,242,200,0.7)" }} />}
      {caption && <HLyric text="这无中生有" x={120} y={90} size={110} start={HQ(72.5)} end={HQ(75.4)} perChar={5} font={F_BLOCK} />}
      {caption && <HLyric text="的本领" x={170} y={220} size={110} start={HQ(73.6)} end={HQ(75.4)} perChar={5} font={F_BLOCK} />}
    </AbsoluteFill>
  );
};

/* ===================================================================== */
/* Space: 和那呼风唤雨的神情   (75.4 – 78.9)                                */
/* ===================================================================== */
const SPC = at(75.4);

export const SpaceScene: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, SPC(78.9)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const x = interpolate(p, [0, 1], [2050, 1080]);
  const y = interpolate(p, [0, 1], [820, 470]);
  const s = interpolate(p, [0, 1], [1.7, 0.35]);
  const stars = Array.from({ length: 70 }, (_, i) => ({ x: rand(i) * 1920, y: rand(i + 100) * 1080, r: 1 + rand(i + 200) * 2.4 }));
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {stars.map((st, i) => <div key={i} style={{ position: "absolute", left: st.x, top: st.y, width: st.r, height: st.r, borderRadius: st.r, background: "#fff", opacity: 0.4 + 0.5 * rand(i + 300 + Math.floor(frame / 8)) }} />)}
      <Img src={img("bg_earth.jpg")} style={{ position: "absolute", left: -280, top: -100, width: 2200, height: 1238, mixBlendMode: "screen", scale: `${1 + frame * 0.0008}` }} />
      <div style={{ position: "absolute", left: x, top: y, width: 600, height: 600, translate: "-50% -50%", scale: `${s}`, rotate: `${frame * 1.2}deg` }}>
        <div style={{ position: "absolute", inset: -60, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,190,120,0.55) 0%, rgba(255,150,80,0) 65%)" }} />
        <Img src={img(ext("ship"))} style={{ position: "absolute", inset: 0, width: 600, height: 600 }} />
      </div>
      <HLyric text="和那呼风唤雨" x={960} y={400} size={104} start={SPC(75.5)} end={SPC(78.9)} perChar={5} align="center" />
      <HLyric text="的神情" x={960} y={530} size={104} start={SPC(76.9)} end={SPC(78.9)} perChar={6} align="center" />
    </AbsoluteFill>
  );
};

/* ===================================================================== */
/* Landing: 这开天辟地的行径 似曾相识   (78.9 – 84.0)                        */
/* ===================================================================== */
const LD = at(78.9);

const Crowd: React.FC<{ frame: number }> = ({ frame }) => {
  const r = ratio("suits");
  const groups = [
    { x: 260, y: 905, h: 110 }, { x: 470, y: 925, h: 125 }, { x: 690, y: 900, h: 105 },
    { x: 1240, y: 900, h: 105 }, { x: 1460, y: 925, h: 125 }, { x: 1680, y: 905, h: 110 },
  ];
  return (
    <>
      {groups.map((g, i) => (
        <Img key={i} src={img(ext("suits"))} style={{ position: "absolute", left: g.x - (g.h * r) / 2, top: g.y - g.h + Math.sin(frame * 0.2 + i) * 1.5, height: g.h }} />
      ))}
    </>
  );
};

export const LandingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const descend = interpolate(frame, [0, 40], [-260, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const beam = interpolate(frame, [30, 45], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={img("bg_field.jpg")} style={{ position: "absolute", inset: 0, width: 1920, height: 1080 }} />
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: beam * (0.75 + 0.1 * Math.sin(frame * 0.3)) }}>
        <defs>
          <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFE2A8" stopOpacity="0.85" />
            <stop offset="1" stopColor="#FFE2A8" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <path d="M 900 400 L 1020 400 L 1180 930 L 740 930 Z" fill="url(#beam)" />
        <ellipse cx={960} cy={930} rx={240} ry={34} fill="#FFF1CF" opacity={0.55} />
      </svg>
      <Crowd frame={frame} />
      <div style={{ position: "absolute", left: 960, top: 230 + descend + Math.sin(frame * 0.1) * 10, width: 430, height: 430, translate: "-50% -50%", rotate: `${frame * 0.8}deg` }}>
        <div style={{ position: "absolute", inset: -50, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,200,130,0.6) 0%, rgba(255,150,80,0) 65%)" }} />
        <Img src={img(ext("ship"))} style={{ position: "absolute", inset: 0, width: 430, height: 430 }} />
      </div>
      <HLyric text="这开天辟地的行径" x={960} y={930} size={96} start={LD(79.0)} end={LD(81.95)} perChar={5} align="center" shadow="0 4px 10px rgba(0,0,0,0.45)" />
      <HLyric text="似曾相识" x={960} y={930} size={104} start={LD(82.0)} end={LD(84.0)} perChar={7} align="center" shadow="0 4px 10px rgba(0,0,0,0.45)" />
    </AbsoluteFill>
  );
};

/* ===================================================================== */
/* Meet the humans (chorus sung)   (84.0 – 97.4)                           */
/* ===================================================================== */
const MT = at(84.0);

const ReachHand: React.FC<{ x: number; y: number; scale: number; laptopAt?: number }> = ({ x, y, scale, laptopAt }) => {
  const frame = useCurrentFrame();
  const lp = laptopAt !== undefined ? interpolate(frame, [laptopAt, laptopAt + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.3)) }) : 0;
  const text = "帮我写个周报";
  const typed = laptopAt !== undefined ? Math.max(0, Math.min(text.length, Math.floor((frame - laptopAt - 8) / 3))) : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, scale: `${scale}`, transformOrigin: "100% 50%" }}>
      {/* sleeve */}
      <div style={{ position: "absolute", left: 520, top: -60, width: 600, height: 260, background: "#1E2433", borderRadius: "40px 0 0 40px", rotate: "-8deg" }} />
      <div style={{ position: "absolute", left: 500, top: -30, width: 60, height: 210, background: "#F3F3F3", borderRadius: 14, rotate: "-8deg" }} />
      {/* hand */}
      <svg width={560} height={300} viewBox="0 0 560 300" style={{ position: "absolute", left: 0, top: -40 }}>
        <path d="M 540 90 C 470 70, 400 60, 330 80 L 120 90 C 90 92, 88 124, 118 126 L 300 130 L 90 150 C 58 154, 60 186, 92 186 L 300 180 L 110 205 C 80 210, 84 240, 114 238 L 310 222 L 170 250 C 140 256, 146 286, 176 282 L 380 258 C 440 250, 500 230, 540 210 Z" fill="#EBC7A6" stroke="#C99D78" strokeWidth={5} />
      </svg>
      {lp > 0 && (
        <div style={{ position: "absolute", left: -330, top: -330, width: 560, height: 380, scale: `${lp}`, transformOrigin: "100% 100%", rotate: "-4deg" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 560, height: 340, borderRadius: 20, background: "#C9CDD6", border: "6px solid #9EA3AE" }} />
          <div style={{ position: "absolute", left: 26, top: 24, width: 508, height: 290, borderRadius: 8, background: "#1E1F24", padding: 26, boxSizing: "border-box" }}>
            <div style={{ fontFamily: F_SANS, fontWeight: 700, fontSize: 28, color: "#9BA3B5" }}>&gt; 新对话</div>
            <div style={{ fontFamily: F_SANS, fontWeight: 800, fontSize: 64, color: "#FFFFFF", marginTop: 26 }}>
              {text.slice(0, typed)}
              <span style={{ opacity: Math.floor(frame / 8) % 2 ? 1 : 0 }}>▍</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const MeetScene: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = frame < MT(85.6) ? 1 : frame < MT(87.6) ? 2 : frame < MT(90.3) ? 3 : frame < MT(95.0) ? 4 : 5;
  const blurBg = (px: number) => (
    <Img src={img("bg_field.jpg")} style={{ position: "absolute", inset: -40, width: 2000, height: 1160, filter: `blur(${px}px)` }} />
  );
  return (
    <AbsoluteFill style={{ background: "#9BD", overflow: "hidden" }}>
      {shot === 1 && (
        <>
          {blurBg(5)}
          <Pic {...P("angels")} x={980} y={980} h={260} enterFrom="none" bob={5} bobSpeed={0.3} style={{ filter: "blur(2px)" }} />
          <div style={{ position: "absolute", inset: 0, translate: `${interpolate(frame, [0, MT(85.6)], [-140, 0], clamp)}px 0` }}>
            <Pic {...P("ch_full_stand")} x={560} y={1080} h={900} enterFrom="none" bob={8} bobSpeed={0.5} />
          </div>
        </>
      )}
      {shot === 2 && (
        <>
          {blurBg(8)}
          <Pic {...P("suits")} x={1180} y={1180} h={980} enterFrom="none" bob={2} />
          <Img src={img(ext("ch_full_stand"))} style={{ position: "absolute", left: -300, top: 160, height: 1300, filter: "blur(6px)", opacity: 0.95 }} />
        </>
      )}
      {shot === 3 && (
        <>
          {blurBg(10)}
          <Pic {...P("ch_front_calm")} x={700} y={1120} h={980} enterFrom="none" bob={3} bobSpeed={0.12} />
          <ReachHand x={interpolate(frame, [MT(87.6), MT(88.6)], [2000, 1280], { ...clamp, easing: Easing.out(Easing.cubic) })} y={720} scale={0.9} />
        </>
      )}
      {shot === 4 && (
        <>
          {blurBg(12)}
          <ReachHand x={interpolate(frame, [MT(90.3), MT(91.0)], [1400, 900], { ...clamp, easing: Easing.out(Easing.cubic) })} y={540} scale={1.35} laptopAt={MT(92.9)} />
        </>
      )}
      {shot === 5 && (
        <>
          {blurBg(4)}
          <Pic {...P("ch_deadpan_laptop")} x={600} y={1120} h={900} enterFrom="none" bob={2} />
          <Pic {...P("suits")} x={1480} y={1020} h={520} enterFrom="none" bob={2} />
          {[0, 1].map((i) => (
            <div key={i} style={{ position: "absolute", left: 1330 + i * 230, top: 420 - Math.abs(Math.sin(frame * 0.2 + i)) * 20, fontFamily: F_CUTE, fontSize: 90, color: "#E2574C", scale: `${popIn(frame, MT(95.2) + i * 4, 6)}` }}>??</div>
          ))}
          <Bubble x={170} y={50} w={760} h={300} start={MT(95.6)} end={MT(97.5)} tail="right" color="#FFFFFF">
            <div style={{ fontFamily: F_CUTE, fontSize: 64, color: C.ink, textAlign: "center", lineHeight: 1.25 }}>
              原来……<br />
              <span style={{ color: C.claude }}>人类才是神</span>
            </div>
          </Bubble>
          <Sparkle x={980} y={110} size={80} start={MT(96.2)} />
        </>
      )}
    </AbsoluteFill>
  );
};
