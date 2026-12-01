// Chorus A (song 0.0-13.0 s), rebuilt shot by shot from the original MV (gap analysis "gap:0-27").
// Everything is keyed to song seconds on the 24 fps animation grid (useSongTime()).
import React from "react";
import { AbsoluteFill, interpolateColors } from "remotion";
import { Puppet, type FaceKey } from "./Puppet";
import { Observer, SpeechBubble } from "./Observers";
import { CutGlyph, GlitchBar, Glyph, GlyphDrop, OutlineGhost, ShadowText, ShockStrokes, SliceGlitch, TypedTag, tagChunks } from "./type";
import {
  AF,
  C,
  CHORUS_A,
  F,
  clamp01,
  easeInCubic,
  easeInOutQuad,
  easeOutCubic,
  lerp,
  prog,
  useSongTime,
} from "./theme";

// ---------------------------------------------------------------- keyframe tracks
type K = { t: number; x?: number; y?: number; r?: number; s?: number; o?: number; e?: (p: number) => number };
type V = { x: number; y: number; r: number; s: number; o: number };
const track = (t: number, keys: K[]): V => {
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
const lin = (p: number) => p;

const Fill: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill style={{ overflow: "hidden", ...style }}>{children}</AbsoluteFill>
);

// ---------------------------------------------------------------- shot 1: 人は drop (0.40-1.10)
const HitoWa: React.FC<{ t: number }> = ({ t }) => {
  if (t < 0.4 || t >= 1.1) return null;
  // slow settle, then the block slides down and out from 0.93
  const drift = 30 * easeInOutQuad(prog(t, 0.47, 0.46));
  const out = 760 * easeInCubic(prog(t, 0.93, 0.15));
  const g = { size: 632, font: F.jp };
  return (
    <Fill>
      <div style={{ position: "absolute", left: 0, top: drift + out, width: 1920, height: 1080 }}>
        <GlyphDrop t={t} at={0.4} ch="人" x={-6} y={77} {...g} />
        <GlyphDrop t={t} at={0.6} ch="は" x={623} y={4} {...g} />
      </div>
    </Fill>
  );
};

// ---------------------------------------------------------------- shot 2: 神 slam + DALA DA DA (1.07-2.57)
const Kami: React.FC<{ t: number }> = ({ t }) => {
  if (t < 1.08 || t >= 2.58) return null;
  const q = prog(t, 1.1, 3 * AF);
  const s = lerp(1.25, 1, easeOutCubic(q)) * (1 + 0.02 * prog(t, 1.25, 1.3));
  const size = 900;
  return (
    <Fill>
      <SliceGlitch t={t} at={1.1} dur={6 * AF} y0={0} y1={800} bands={8} amp={56} seed={4}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "550px 410px", transform: `scale(${s})` }}>
          <ShadowText ch="神" x={122} y={-89} size={size} font={F.jp} shadow={[-75, 40]} />
        </div>
      </SliceGlitch>
      <TypedTag
        t={t}
        x={915}
        y={110}
        w={340}
        h={150}
        vertical
        size={84}
        showAt={1.46}
        slide={[0, -420]}
        hideAt={2.58}
        chunks={tagChunks(["DA", "LA", " DA", " DA"], [1.52, 1.64, 1.74, 2.14])}
      />
    </Fill>
  );
};

/** DALA tag sliding down and out while PIKO arrives */
const KamiTagOut: React.FC<{ t: number }> = ({ t }) => {
  if (t < 2.58 || t >= 2.8) return null;
  const dy = 900 * easeInCubic(prog(t, 2.58, 0.2));
  return (
    <Fill>
      <TypedTag
        t={t}
        x={915}
        y={110 + dy}
        w={340}
        h={150}
        vertical
        size={84}
        showAt={0}
        slide={[0, 0]}
        chunks={[{ text: "DALA DA DA", at: 0 }]}
      />
    </Fill>
  );
};

// ---------------------------------------------------------------- glyph fragments: P:O (2.55-4.07)
/** the ':' of P:O = two diagonal notches */
const Notches: React.FC<{ x: number; y: number; s?: number; shadow?: [number, number] }> = ({ x, y, s = 1, shadow = [-30, 30] }) => {
  const shape = (col: string, d: [number, number]) => (
    <svg width={160} height={300} viewBox="0 0 160 300" style={{ position: "absolute", left: d[0], top: d[1], overflow: "visible" }}>
      <polygon points="40,10 150,10 110,110 0,110" fill={col} />
      <polygon points="40,180 150,180 110,280 0,280" fill={col} />
    </svg>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${s})` }}>
      {shape(C.grey, shadow)}
      {shape(C.white, [0, 0])}
    </div>
  );
};

const Piko: React.FC<{ t: number }> = ({ t }) => {
  if (t < 2.55 || t >= 4.07) return null;
  const P = track(t, [
    { t: 2.55, x: -160, y: -330, r: -34, s: 1.1 },
    { t: 2.72, x: 90, y: 95, r: 0, s: 1 },
    { t: 3.98, x: 110, y: 100, e: lin },
    { t: 4.06, x: -40, y: 330, s: 1.22 },
  ]);
  const Col = track(t, [
    { t: 2.6, x: 470, y: -260, r: 0 },
    { t: 2.76, x: 478, y: 300 },
    { t: 3.98, x: 498, y: 305, e: lin },
    { t: 4.06, x: 470, y: 520 },
  ]);
  const O = track(t, [
    { t: 2.57, x: 980, y: -420, r: 24, s: 1.05 },
    { t: 2.74, x: 603, y: 94, r: 0, s: 1 },
    { t: 3.98, x: 623, y: 96, e: lin },
    { t: 4.06, x: 760, y: -70, s: 1.08 },
  ]);
  const tagDy = 40 * easeOutCubic(prog(t, 3.98, 2 * AF));
  return (
    <Fill>
      <OutlineGhost text="BIBO" x={650 + 40 * prog(t, 2.55, 1.5)} y={-22} size={430} />
      <CutGlyph ch="P" x={P.x} y={P.y} size={600} rotate={P.r} scale={P.s} cuts={[58]} angle={125} gap={6} shifts={[[0, 0], [10, 6]]} />
      <Notches x={Col.x} y={Col.y} />
      <CutGlyph ch="O" x={O.x} y={O.y} size={620} rotate={O.r} scale={O.s} cuts={[30]} angle={60} gap={6} shifts={[[-8, 4], [0, 0]]} />
      <GlitchBar t={t} from={2.9} to={3.55} x={228} y={570} w={20} h={82} />
      <TypedTag
        t={t}
        x={220}
        y={605 + tagDy}
        w={440}
        h={104}
        size={64}
        showAt={3.08}
        slide={[-80, 0]}
        chunks={tagChunks(["BA", "LA", " BA", " BA", " BA"], [3.14, 3.26, 3.36, 3.46, 3.74])}
      />
    </Fill>
  );
};

// ---------------------------------------------------------------- ΔIO (4.07-5.87, in-shot morph out at 5.70)
const Bibo: React.FC<{ t: number }> = ({ t }) => {
  if (t < 4.07 || t >= 5.88) return null;
  const dolly = easeInOutQuad(prog(t, 4.1, 1.5));
  const morph = prog(t, 5.7, 4 * AF);
  const mo = 1 - morph;
  const ms = 1 - 0.1 * morph;
  return (
    <Fill style={{ opacity: mo }}>
      <div style={{ position: "absolute", width: 1920, height: 1080, transformOrigin: "700px 500px", transform: `scale(${ms})` }}>
        <OutlineGhost text="BIBO" x={690 + 30 * dolly} y={-22} size={430} />
        <CutGlyph ch={"Δ"} x={48} y={76 + 70 * dolly} size={470} cuts={[64]} angle={150} gap={6} shifts={[[0, 0], [8, 10]]} shadow={[-26, 26]} />
        <CutGlyph ch="]" x={440 + 10 * dolly} y={80 + 24 * dolly} size={560} cuts={[42]} angle={35} gap={7} shifts={[[0, 0], [6, -8]]} shadow={[-26, 26]} />
        <CutGlyph
          ch="O"
          x={612 + 70 * dolly}
          y={216 - 60 * dolly}
          size={760}
          scale={1 + 0.15 * dolly}
          cuts={[22]}
          angle={70}
          gap={5}
          shifts={[[-10, 6], [0, 0]]}
          shadow={[-34, 34]}
        />
        <TypedTag
          t={t}
          x={220}
          y={612}
          w={440}
          h={104}
          size={64}
          showAt={4.7}
          slide={[-80, 0]}
          hideAt={5.7}
          chunks={tagChunks(["BA", "LA", " BA", " BA", " BA"], [4.76, 4.86, 4.96, 5.08, 5.36])}
        />
        {t >= 5.58 && t < 5.7 ? <Cursor x={1230} y={600} /> : null}
      </div>
    </Fill>
  );
};

const Cursor: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <svg width={40} height={56} viewBox="0 0 20 28" style={{ position: "absolute", left: x, top: y }}>
    <path d="M1 1 L1 22 L6 17 L10 26 L13 25 L9 16 L16 16 Z" fill="#FFFFFF" stroke="#1E1E22" strokeWidth={1.4} strokeLinejoin="round" />
  </svg>
);

// ---------------------------------------------------------------- wide shot (5.70-7.38)
const OBS = [
  { x: 475, y: 965, tilt: -2 },
  { x: 755, y: 955, tilt: 2 },
];
const ZOOM_C = { x: 640, y: 1000 };

const WideShot: React.FC<{ t: number }> = ({ t }) => {
  if (t < 5.7 || t >= 7.4) return null;
  const zoom = t < 6.0 ? 1.15 : lerp(1.15, 1, easeOutCubic(prog(t, 6.0, 8 * AF)));
  const appear = easeOutCubic(prog(t, 5.7, 6 * AF)); // observers fade/scale in
  const grey = prog(t, 6.0, 4 * AF); // tan -> #B9BCC7, shadows on
  const dim = 0.4 * prog(t, 7.0, 0.3);
  const fade = 1 - prog(t, 7.29, 0.09);
  const wide = t >= 6.0;
  const obsFill = interpolateColors(grey, [0, 1], [C.observerTan, C.observer]);
  const obsOpacity = lerp(0.6 * appear, 1, grey);
  return (
    <Fill style={{ opacity: fade }}>
      <div style={{ position: "absolute", width: 1920, height: 1080, transformOrigin: `${ZOOM_C.x}px ${ZOOM_C.y}px`, transform: `scale(${zoom})` }}>
        {OBS.map((o, i) => (
          <Observer
            key={i}
            x={o.x}
            y={o.y}
            tilt={o.tilt}
            scale={0.92 * lerp(0.6, 1, appear)}
            fill={obsFill}
            shadow={grey > 0 ? C.observerShadow : null}
            halo
            opacity={obsOpacity}
          />
        ))}
        {wide ? (
          <>
            <SpeechBubble t={t} cx={750} cy={292} white={prog(t, 6.0, 0.4)} glyphTimes={[6.25, 6.5, 6.75]} opacity={1 - 0.45 * prog(t, 7.0, 0.3)} />
            <Puppet
              pose="full_front"
              t={t}
              pin="feet"
              x={1300}
              y={975}
              scale={0.3025}
              face={[{ at: 0, rest: "surprised" }]}
              shadow={{ kind: "soft", dx: 28, dy: 10, blur: 6, opacity: 0.2 }}
              beat={{ kind: "hop", from: 6.1, to: 7.4, amp: 10 }}
            />
          </>
        ) : null}
      </div>
      {dim > 0 ? <AbsoluteFill style={{ background: `rgba(60,30,0,${dim})` }} /> : null}
    </Fill>
  );
};

// ---------------------------------------------------------------- 絶対に (6.75-7.38)
const Zettai: React.FC<{ t: number }> = ({ t }) => {
  if (t < 6.74 || t >= 7.38) return null;
  const glyphs = [
    { ch: "絶", at: 6.75 },
    { ch: "対", at: 7.0 },
    { ch: "に", at: 7.2 },
  ].filter((g) => t >= g.at - 1e-6);
  const size = 262;
  const x0 = 970 - (glyphs.length * size) / 2;
  return (
    <Fill>
      {glyphs.map((g, i) => (
        <GlyphDrop key={g.ch} t={t} at={g.at} ch={g.ch} x={x0 + i * size} y={396} size={size} from={-70} dur={3 * AF} />
      ))}
    </Fill>
  );
};

// ---------------------------------------------------------------- そう + HA LE LU YA (7.38-8.98)
const Doodles: React.FC<{ t: number }> = ({ t }) => {
  const wob = Math.floor(t / (3 * AF)) % 2;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      <g fill="none" stroke={C.white} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.95}>
        <rect x={560} y={846} width={430} height={300} rx={46} />
        <path d={`M600 1010 C 680 ${960 + wob * 6} 760 1060 850 1000 S 990 ${930 + wob * 6} 1060 990`} />
        <path d="M980 900 C 1010 870 1050 880 1046 912 C 1042 944 1000 950 990 926" />
      </g>
    </svg>
  );
};

const Sou: React.FC<{ t: number }> = ({ t }) => {
  if (t < 7.38 || t >= 8.98) return null;
  const q = prog(t, 7.38, 3 * AF);
  const s = lerp(1.18, 1, easeOutCubic(q));
  const drift = 120 * prog(t, 7.4, 1.6);
  return (
    <Fill>
      <Doodles t={t} />
      <div style={{ position: "absolute", width: 1920, height: 1080, left: drift, transformOrigin: "1330px 430px", transform: `scale(${s})` }}>
        <div style={{ position: "absolute", left: 1040, top: 372, width: 640, height: 334, background: C.block }} />
        <Glyph ch="そう" x={819} y={119} size={540} font={F.jp} />
      </div>
      <TypedTag
        t={t}
        x={917 + drift * 0.5}
        y={165}
        w={360}
        h={150}
        vertical
        size={84}
        showAt={7.9}
        slide={[0, -420]}
        chunks={tagChunks(["HA", " LE", " LU", " YA"], [7.96, 8.08, 8.2, 8.58])}
      />
    </Fill>
  );
};

// ---------------------------------------------------------------- Oꟼ (8.98-10.57)
const Bido: React.FC<{ t: number }> = ({ t }) => {
  if (t < 8.98 || t >= 10.57) return null;
  const O = track(t, [
    { t: 8.98, x: 860, y: -380, r: -20, s: 1.1 },
    { t: 9.12, x: 700, y: 61, r: 0, s: 1 },
    { t: 10.57, x: 740, y: 70, e: lin },
  ]);
  const Pm = track(t, [
    { t: 9.06, x: 1700, y: -300, r: 30, s: 1.1 },
    { t: 9.2, x: 1262, y: 40, r: 0, s: 1 },
    { t: 10.57, x: 1300, y: 48, e: lin },
  ]);
  return (
    <Fill>
      <OutlineGhost text="BO" x={-120 + 30 * prog(t, 9, 1.5)} y={470} size={820} opacity={0.6} />
      <OutlineGhost text="8" x={1180} y={560} size={700} opacity={0.45} />
      <CutGlyph ch="O" x={O.x} y={O.y} size={600} rotate={O.r} scale={O.s} cuts={[70]} angle={30} gap={6} shifts={[[0, 0], [10, 0]]} shadow={[-40, 36]} />
      <CutGlyph ch="P" mirror x={Pm.x} y={Pm.y} size={640} rotate={Pm.r} scale={Pm.s} cuts={[36]} angle={115} gap={6} shifts={[[-6, 6], [0, 0]]} shadow={[-40, 36]} />
      <TypedTag
        t={t}
        x={890}
        y={605}
        w={440}
        h={104}
        size={64}
        showAt={9.52}
        slide={[-80, 0]}
        chunks={tagChunks(["BA", "LA", " BA", " BA", " BA"], [9.58, 9.7, 9.8, 9.98, 10.18])}
      />
    </Fill>
  );
};

// ---------------------------------------------------------------- XM (10.57-12.12)
const Nino: React.FC<{ t: number }> = ({ t }) => {
  if (t < 10.57 || t >= 12.13) return null;
  const X = track(t, [
    { t: 10.62, x: 795, y: -500, r: -16, s: 1.1, o: 1 },
    { t: 10.76, x: 795, y: 45, r: 0, s: 1 },
    { t: 12.0, x: 820, y: 50, e: lin },
    { t: 12.12, x: 420, y: -260, s: 1.5, e: easeInCubic },
  ]);
  const M = track(t, [
    { t: 10.7, x: 1900, y: 45, r: 0, s: 1.15 },
    { t: 10.84, x: 1262, y: 45, s: 1 },
    { t: 12.0, x: 1290, y: 50, e: lin },
    { t: 12.12, x: 1500, y: 20, s: 1.7, e: easeInCubic },
  ]);
  return (
    <Fill>
      <OutlineGhost text="O" x={730 + 20 * prog(t, 10.57, 1.5)} y={560} size={760} opacity={0.55} />
      {t >= 10.62 ? (
        <CutGlyph ch="X" x={X.x} y={X.y} size={660} rotate={X.r} scale={X.s} cuts={[48]} angle={160} gap={5} shifts={[[0, 0], [0, 10]]} shadow={[-60, 40]} />
      ) : null}
      {t >= 10.7 ? (
        <CutGlyph ch="M" x={M.x} y={M.y} size={660} scale={M.s} cuts={[14, 52]} angle={110} gap={6} shifts={[[-14, 0], [0, 0], [8, 8]]} shadow={[-60, 40]} />
      ) : null}
      <TypedTag
        t={t}
        x={880}
        y={612}
        w={460}
        h={104}
        size={64}
        showAt={11.15}
        slide={[-80, 0]}
        hideAt={12.1}
        chunks={tagChunks(["NA", "LA", " NA", " NA", " NA"], [11.2, 11.32, 11.42, 11.62, 11.82])}
      />
    </Fill>
  );
};

// ---------------------------------------------------------------- the two busts
const POINT_FACE: FaceKey[] = [
  { at: 0, rest: "serene" },
  { at: 1.1, rest: "shout" },
  { at: 1.46, rest: "sing_m", open: "shout", o: "sing_o" },
  { at: 4.07, rest: "pout", open: "shout", o: "sing_o", keepEyes: true },
  { at: 5.7, rest: "sing_m" },
];

const SING_FACE: FaceKey[] = [
  { at: 0, rest: "closed_m", open: "sing_closed", o: "sing_closed" },
  { at: 12.17, rest: "happy" },
];

// ---------------------------------------------------------------- chorus A
export const ChorusA: React.FC = () => {
  const t = useSongTime();
  const bg = interpolateColors(t, [12.23, 12.6], [C.orange, C.purple]);
  return (
    <AbsoluteFill style={{ background: bg, overflow: "hidden" }}>
      <HitoWa t={t} />
      <Kami t={t} />
      <KamiTagOut t={t} />
      <Piko t={t} />
      <Bibo t={t} />
      <WideShot t={t} />
      <Zettai t={t} />
      <Sou t={t} />
      <Bido t={t} />
      <Nino t={t} />
      <Fill>
        <ShockStrokes
          t={t}
          from={1.1}
          to={1.4}
          spots={[
            [1180, 300, -150],
            [1120, 470, 200],
            [1790, 300, -40],
            [1830, 470, 20],
          ]}
        />
      </Fill>
      <Fill>
        <Puppet
          pose="bust_point"
          t={t}
          pin="eyes"
          x={1555}
          y={490}
          scale={0.74}
          face={POINT_FACE}
          syls={CHORUS_A}
          blinks={[0.92]}
          beat={{ kind: "hop", from: 1.3, to: 5.95, amp: 18 }}
          enter={{ at: 0.6, dur: 4 * AF, dist: 760, dx: -40 }}
          exit={{ at: 6.0, dur: 6 * AF, dist: 820, dx: 140 }}
          shadow={{ kind: "silhouette", dx: -55, dy: 15 }}
        />
      </Fill>
      <Fill>
        <Puppet
          pose="bust_sing"
          t={t}
          pin="eyes"
          x={470}
          y={545}
          scale={0.73}
          face={SING_FACE}
          syls={CHORUS_A}
          beat={{ kind: "dip", from: 7.4, to: 12.6, amp: 28, rock: 3 }}
          enter={{ at: 7.0, dur: 8 * AF, dist: 760, dx: -60 }}
          exit={{ at: 12.63, dur: 0.27, dist: 900 }}
          shadow={{ kind: "silhouette", dx: -80, dy: 12 }}
        />
      </Fill>
    </AbsoluteFill>
  );
};

// re-exported for stills/debug
export const CHORUS_A_END = 13.0;
