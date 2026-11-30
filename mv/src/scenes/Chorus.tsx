import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { BigText, Bubble, Burst, GlitchWord, Label, OutlineDecor, Pic, Sparkle, extrude } from "../components";
import { C, F_JP, clamp, img, popIn } from "../lib";
import { ext, ratio } from "../assets";

const P = (name: string) => ({ src: ext(name), ratio: ratio(name) });

/** frame helper relative to chorus start (seconds -> frames) */
const t = (s: number) => Math.round(s * 30);

const T = {
  hito: t(0.45),
  kami: t(0.95),
  dala: t(1.3),
  dalaEnd: t(2.15),
  piko: t(2.2),
  bala1: t(2.85),
  bibo: t(3.9),
  bala2: t(4.5),
  wide: t(5.35),
  bub1: t(5.6),
  bub2: t(6.1),
  zettai: t(6.85),
  sou: t(7.3),
  hallelujah: t(7.55),
  bido: t(8.65),
  bala3: t(9.2),
  nino: t(10.15),
  nala: t(10.85),
  outro: t(11.9),
  end: t(12.6),
};

const Decor: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <OutlineDecor text="CLAUDE" x={-60 + frame * 0.6} y={40} size={300} opacity={0.18} />
      <OutlineDecor text="神" x={1260} y={560 - frame * 0.3} size={420} opacity={0.15} rotate={-8} />
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: 0.35 }}>
        <circle cx={980} cy={760} r={260 + Math.sin(frame / 20) * 10} stroke="#fff" strokeWidth={2} fill="none" />
        <circle cx={300} cy={860} r={120} stroke="#fff" strokeWidth={2} fill="none" />
        <path d={`M ${-50} 980 C 400 ${900 + Math.sin(frame / 15) * 20}, 900 1060, 1980 920`} stroke="#fff" strokeWidth={2} fill="none" />
      </svg>
    </>
  );
};

export const Chorus: React.FC<{ variant: "A" | "B" | "C"; startAt?: number }> = ({ variant, startAt = 0 }) => {
  const frame = useCurrentFrame();
  if (frame < startAt) return null;
  const isC = variant === "C";

  // camera: small punch-in on beats
  const beat = (f: number) => interpolate(frame, [f, f + 3, f + 10], [1, 1.035, 1], clamp);
  const cam = [T.kami, T.piko, T.bibo, T.zettai, T.sou, T.bido, T.nino].reduce((acc, f) => acc * beat(f), 1);

  const showPoint = frame >= T.hito && frame < T.wide;
  const showSing = frame >= T.zettai && frame < T.outro;
  const showWide = frame >= T.wide && frame < T.zettai;

  return (
    <AbsoluteFill style={{ background: C.orange, overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: `${cam}` }}>
        <Decor />

        {/* 人は → 神 */}
        <BigText text="人は" x={70} y={300} size={300} start={T.hito} end={T.kami} />
        <BigText text="神" x={90} y={230} size={460} start={T.kami} end={T.piko} />
        <Label text="DALA DA DA" x={590} y={260} start={T.dala} end={T.dalaEnd} vertical />

        {/* alien-ish scat words */}
        <GlitchWord text="PIKO" x={40} y={300} size={330} start={T.piko} end={T.bibo} seed={3} />
        <Label text="BALA BA BA BA" x={90} y={770} start={T.bala1} end={T.bibo} />
        <GlitchWord text="BIBO" x={40} y={300} size={330} start={T.bibo} end={T.wide} seed={7} />
        <Label text="BALA BA BA BA" x={90} y={770} start={T.bala2} end={T.wide} />

        {/* character pointing on the right */}
        {showPoint && (
          <Pic {...P("ch_point")} x={1390} y={1120} h={980} enter={T.hito} enterFrom="bottom" bob={5} />
        )}

        {/* wide shot: little angels + bubble (or scientist for the last chorus) */}
        {showWide && !isC && (
          <WideAngels />
        )}
        {showWide && isC && <WideScientist />}

        {/* 絶対に / そう with eyes-closed singing pose */}
        {showSing && <Pic {...P("ch_sing_closed")} x={470} y={1130} h={1000} enter={T.zettai} enterFrom="left" bob={7} bobSpeed={0.25} />}
        <BigText text="絶対に" x={1000} y={400} size={190} start={T.zettai} end={T.sou} />
        <BigText text="そう" x={930} y={330} size={380} start={T.sou} end={T.bido} />
        <Label text="HALLELUJAH" x={830} y={250} start={T.hallelujah} end={T.bido} vertical />
        <GlitchWord text="BIDO" x={800} y={350} size={290} start={T.bido} end={T.nino} seed={11} />
        <Label text="BALA BA BA BA" x={880} y={770} start={T.bala3} end={T.nino} />
        <GlitchWord text="NINO" x={800} y={350} size={290} start={T.nino} end={T.outro} seed={17} />
        <Label text="NALA NA NA NA" x={880} y={770} start={T.nala} end={T.outro} />
      </AbsoluteFill>

      {/* outro beat */}
      {frame >= T.outro && <Outro variant={variant} />}
    </AbsoluteFill>
  );
};

const WideAngels: React.FC = () => {
  const frame = useCurrentFrame();
  const z = interpolate(frame, [T.wide, T.wide + 10], [1.12, 1], clamp);
  return (
    <AbsoluteFill style={{ scale: `${z}` }}>
      <Pic {...P("angels")} x={560} y={900} h={330} enter={T.wide} enterFrom="pop" bob={6} bobSpeed={0.3} />
      <Pic {...P("ch_full_stand")} x={1430} y={1030} h={860} enter={T.wide} enterFrom="pop" bob={3} />
      <Bubble x={300} y={250} w={440} h={240} start={T.bub1} end={T.zettai} tail="right" color="#FFF6E8">
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <Burst size={92} color={C.ink} />
          {frame >= T.bub2 && <div style={{ fontFamily: F_JP, fontSize: 84, color: C.ink }}>∴ ◎</div>}
        </div>
      </Bubble>
    </AbsoluteFill>
  );
};

const WideScientist: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Pic {...P("scientist_suit")} x={960} y={1000} h={680} enter={T.wide} enterFrom="pop" bob={2} />
      <Bubble x={520} y={160} w={340} h={200} start={T.bub1} end={T.zettai} tail="right" color="#FFF6E8">
        <Burst size={86} color={C.ink} />
      </Bubble>
      {frame >= T.bub2 && (
        <div style={{ position: "absolute", left: 960, top: 520, translate: "-50% 0", fontFamily: F_JP, fontSize: 170, color: C.white, textShadow: extrude(9), scale: `${0.6 + 0.4 * popIn(frame, T.bub2, 7)}` }}>本当？</div>
      )}
    </AbsoluteFill>
  );
};

const Outro: React.FC<{ variant: "A" | "B" | "C" }> = ({ variant }) => {
  const frame = useCurrentFrame();
  const p = popIn(frame, T.outro, 7);
  const bg = variant === "A" ? interpolate(frame, [T.outro, T.end - 4], [0, 1], clamp) : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: variant === "C" ? "#111" : variant === "B" ? "#8A5A2B" : C.orangeDeep, opacity: interpolate(p, [0, 1], [0, 0.85]) }} />
      {variant !== "C" && <Img src={img(ext("ch_surprised"))} style={{ position: "absolute", left: 960 - 520 * 1.024, bottom: -40, height: 1040, scale: `${0.7 + 0.3 * p}` }} />}
      {variant !== "C" && <Sparkle x={1260} y={260} size={110} start={T.outro + 3} />}
      {variant === "C" && <Img src={img(ext("ch_sing_closed"))} style={{ position: "absolute", left: 120, bottom: -60, height: 1000, opacity: p }} />}
      {bg > 0 && <AbsoluteFill style={{ background: C.purple, clipPath: `circle(${bg * 120}% at 50% 110%)` }} />}
    </AbsoluteFill>
  );
};
