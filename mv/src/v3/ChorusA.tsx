// Chorus A (song 0.0-13.0 s), rebuilt shot by shot from the original MV (gap analysis "gap:0-27").
// Everything is keyed to song seconds on the 24 fps animation grid (useSongTime()).
import React from "react";
import { AbsoluteFill, interpolateColors } from "remotion";
import { Puppet, type FaceKey } from "./Puppet";
import { Observer, SpeechBubble } from "./Observers";
import { CutGlyph, GlitchBar, Glyph, GlyphDrop, OutlineGhost, ShadowText, ShockStrokes, SliceGlitch, TypedTag, deltaShape, tagChunks } from "./type";
import {
  AF,
  C,
  CHORUS_A,
  F,
  clamp01,
  cue,
  easeInCubic,
  easeInOutQuad,
  easeInOutCubic,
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
  if (t < cue(0.4) || t >= cue(1.1)) return null;
  // the block slides down (ease-in-out) from 0.86 and is replaced by 神 at 1.10; a faint echo trails it
  const slide = 260 * easeInOutQuad(prog(t, 0.86, 0.21));
  const g = { size: 632, font: F.jp };
  const block = (dy: number, o: number, key: string) => (
    <div key={key} style={{ position: "absolute", left: 0, top: dy, width: 1920, height: 1080, opacity: o }}>
      <GlyphDrop t={t} at={cue(0.4)} ch="人" x={-6} y={77} {...g} />
      <GlyphDrop t={t} at={cue(0.6)} ch="は" x={623} y={4} {...g} />
    </div>
  );
  return (
    <Fill>
      {t >= 0.93 ? block(slide * 0.2, 0.1, "echo") : null}
      {block(slide, 1, "main")}
    </Fill>
  );
};

// ---------------------------------------------------------------- shot 2: 神 slam + DALA DA DA (1.07-2.57)
const Kami: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(1.1) || t >= cue(2.57)) return null;
  // lands at its final size on the slam frame (as the original 猫): only a 4-anim-frame slice glitch + a slow 2 % push
  const s = 1 + 0.02 * prog(t, 1.25, 1.3);
  return (
    <Fill>
      <SliceGlitch t={t} at={cue(1.1)} dur={4 * AF} y0={0} y1={800} bands={7} amp={34} seed={4}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "420px 380px", transform: `scale(${s})` }}>
          <ShadowText ch="神" x={-40} y={-140} size={960} font={F.jp} shadow={[-75, 40]} />
        </div>
      </SliceGlitch>
      <TypedTag
        t={t}
        x={916}
        y={118}
        w={318}
        h={147}
        vertical
        size={79}
        pad={21}
        showAt={1.46}
        slide={[0, -420]}
        hideAt={cue(2.57)}
        chunks={tagChunks(["DA", "LA", " DA", " DA"], [1.52, 1.64, 1.74, 2.14])}
      />
    </Fill>
  );
};

// ---------------------------------------------------------------- glyph fragments: P:O (2.55-4.07)
/** the ':' of P:O = two pie-slice wedges pointing left */
const Wedges: React.FC<{ x: number; y: number; shadow?: [number, number] }> = ({ x, y, shadow = [-46, 40] }) => {
  const shape = (col: string, d: [number, number]) => (
    <svg width={120} height={380} viewBox="0 0 120 380" style={{ position: "absolute", left: d[0], top: d[1], overflow: "visible" }}>
      <path d="M0 58 L92 0 A 108 108 0 0 1 92 92 Z" fill={col} />
      <path d="M0 226 L96 150 A 150 150 0 0 1 92 362 Z" fill={col} />
    </svg>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y }}>
      {shape(C.grey, shadow)}
      {shape(C.white, [0, 0])}
    </div>
  );
};

const Piko: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(2.57) || t >= 4.07) return null;
  const P = track(t, [
    { t: 2.55, x: -260, y: -360, r: -34, s: 1.1 },
    { t: 2.72, x: -23, y: 64, r: 0, s: 1 },
    { t: 3.98, x: -3, y: 68, e: lin },
    { t: 4.06, x: -150, y: 300, s: 1.22 },
  ]);
  const Col = track(t, [
    { t: 2.6, x: 505, y: -420, r: 0 },
    { t: 2.76, x: 505, y: 248 },
    { t: 3.98, x: 525, y: 252, e: lin },
    { t: 4.06, x: 475, y: 470 },
  ]);
  // the O lands low-left, then jumps up-right on the 2.73 beat (hard offset, as in the original)
  const O = track(t, [
    { t: 2.57, x: 415, y: 790, r: -22, s: 1.05 },
    { t: 2.7, x: 569, y: 88, r: 0, s: 1 },
    { t: 3.98, x: 589, y: 90, e: lin },
    { t: 4.06, x: 735, y: -80, s: 1.08 },
  ]);
  const oJump = t >= cue(2.73) ? [40, -30] : [0, 0];
  const pJump = t >= cue(3.4) ? [-20, 30] : [0, 0];
  const tagDy = 200 * easeOutCubic(prog(t, 3.98, 2 * AF));
  return (
    <Fill>
      <OutlineGhost text="BIBO" x={650 + 40 * prog(t, 2.55, 1.5)} y={-22} size={430} />
      <CutGlyph ch="P" x={P.x + pJump[0]} y={P.y + pJump[1]} size={700} rotate={P.r} scale={P.s} cuts={[17]} angle={40} gap={0} drop={[0]} shadow={[-46, 40]} />
      <Wedges x={Col.x} y={Col.y} />
      <CutGlyph ch="O" x={O.x + oJump[0]} y={O.y + oJump[1]} size={690} rotate={O.r} scale={O.s} shadow={[-48, 42]} />
      <GlitchBar t={t} from={2.9} to={3.7} x={92} y={480} w={13} h={140} />
      <TypedTag
        t={t}
        x={222}
        y={612 + tagDy}
        w={422}
        h={128}
        size={79}
        pad={20}
        showAt={3.12}
        slide={[-80, 0]}
        chunks={tagChunks(["BA", "LA", " BA", " BA", " BA"], [3.12, 3.26, 3.36, 3.46, 3.74])}
      />
    </Fill>
  );
};

// ---------------------------------------------------------------- ΔIO (4.07-5.87, in-shot morph out at 5.70)
const Bibo: React.FC<{ t: number }> = ({ t }) => {
  if (t < 4.07 || t >= 5.8) return null;
  const dolly = prog(t, 4.1, 1.5);
  const morph = prog(t, 5.7, 2 * AF);
  const mo = 1 - morph;
  const ms = 1 - 0.1 * morph;
  return (
    <Fill style={{ opacity: mo }}>
      <div style={{ position: "absolute", width: 1920, height: 1080, transformOrigin: "700px 500px", transform: `scale(${ms})` }}>
        <OutlineGhost text="BIBO" x={690 + 30 * dolly} y={-22} size={430} />
        <CutGlyph
          ch=""
          shape={deltaShape(312, 352, 58)}
          x={56}
          y={150 + 50 * dolly}
          size={352}
          cuts={[30]}
          angle={225}
          gap={5}
          shifts={[[6, -8], [0, 0]]}
          shadow={[-30, 28]}
        />
        <CutGlyph ch="]" x={420 + 10 * dolly} y={62 + 24 * dolly} size={560} cuts={[78]} angle={20} gap={6} shifts={[[0, 0], [12, 8]]} shadow={[-30, 28]} />
        <CutGlyph
          ch="O"
          x={560 + 80 * dolly}
          y={150 - 50 * dolly}
          size={760}
          scale={1 + 0.15 * dolly}
          shadow={[-40, 36]}
        />
        <TypedTag
          t={t}
          x={220}
          y={617}
          w={431}
          h={128}
          size={79}
          pad={20}
          showAt={4.7}
          slide={[-80, 0]}
          hideAt={5.7}
          chunks={tagChunks(["BA", "LA", " BA", " BA", " BA"], [4.76, 4.86, 4.96, 5.08, 5.36])}
        />
        {t >= 5.58 && t < 5.7 ? <Cursor x={1150} y={330} /> : null}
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
const ZOOM_C = { x: 620, y: 0 };

const WideShot: React.FC<{ t: number }> = ({ t }) => {
  if (t < 5.7 || t >= cue(7.34)) return null;
  // in-shot morph at 1.15 zoom, then the zoom-out reveal (jumps most of the way on the cut at 6.0)
  const zoom = t < 6.0 ? 1.25 : lerp(1.05, 1, easeOutCubic(prog(t, 6.0, 4 * AF)));
  const appear = easeOutCubic(prog(t, 5.7, 3 * AF)); // observers fade/scale in
  const grey = t >= 6.0 ? 1 : 0; // tan -> #B9BCC7 with shadows on the cut
  const dim = prog(t, 7.1, 0.25); // the wide shot browns and fades behind 絶対に
  const fade = 1 - 0.4 * dim;
  const wide = t >= 6.0;
  const obsFill = interpolateColors(grey, [0, 1], [C.observerTan, C.observer]);
  const obsOpacity = lerp(0.85 * appear, 1, grey);
  return (
    <Fill style={{ opacity: fade, filter: dim > 0 ? `brightness(${1 - 0.42 * dim}) sepia(${0.55 * dim})` : undefined }}>
      <div style={{ position: "absolute", width: 1920, height: 1080, transformOrigin: `${ZOOM_C.x}px ${ZOOM_C.y}px`, transform: `scale(${zoom})` }}>
        {OBS.map((o, i) => (
          <Observer
            key={i}
            x={o.x}
            y={o.y}
            tilt={o.tilt}
            scale={0.97 * lerp(0.85, 1, appear)}
            fill={obsFill}
            shadow={grey > 0 ? C.observerShadow : null}
            halo
            opacity={obsOpacity}
          />
        ))}
        {wide ? (
          <>
            <SpeechBubble t={t} cx={750} cy={292} white={prog(t, 6.0, 0.5)} glyphTimes={[6.25, 6.5, 6.75]} opacity={1 - 0.5 * dim} />
            <Puppet
              pose="full_front"
              t={t}
              pin="feet"
              x={1300}
              y={975}
              scale={0.3025}
              face={[
                { at: 0, rest: "surprised" },
                { at: 6.6, rest: "serene" },
              ]}
              shadow={{ kind: "soft", dx: 28, dy: 10, blur: 6, opacity: 0.2 }}
              beat={{ kind: "hop", from: 6.1, to: 7.4, amp: 10 }}
            />
          </>
        ) : null}
      </div>
    </Fill>
  );
};

// ---------------------------------------------------------------- 絶対に (6.75-7.38)
const Zettai: React.FC<{ t: number }> = ({ t }) => {
  if (t < 6.83 || t >= cue(7.34)) return null;
  const glyphs = [
    { ch: "絶", at: 6.84 },
    { ch: "対", at: 6.94 },
    { ch: "に", at: 7.15 },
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
      <g transform="translate(-560 14)" fill="none" stroke={C.white} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.95}>
        <rect x={560} y={846} width={430} height={300} rx={46} />
        <path d={`M600 1010 C 680 ${960 + wob * 6} 760 1060 850 1000 S 990 ${930 + wob * 6} 1060 990`} />
        <path d="M980 900 C 1010 870 1050 880 1046 912 C 1042 944 1000 950 990 926" />
      </g>
    </svg>
  );
};

const Sou: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(7.34) || t >= 8.98) return null;
  const q = prog(t, cue(7.34), 2 * AF);
  const s = 1;
  const drop = -300 * (1 - easeOutCubic(q));
  const drift = 120 * prog(t, 7.4, 1.6);
  return (
    <Fill>
      <Doodles t={t} />
      <div style={{ position: "absolute", width: 1920, height: 1080, left: drift, top: drop, transformOrigin: "1330px 430px", transform: `scale(${s})` }}>
        <div style={{ position: "absolute", left: 911, top: 372, width: 640, height: 334, background: C.block }} />
        <Glyph ch="そう" x={690} y={119} size={540} font={F.jp} />
      </div>
      <TypedTag
        t={t}
        x={918}
        y={192}
        w={400}
        h={146}
        vertical
        size={79}
        pad={20}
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
    { t: 9.12, x: 722, y: 115, r: 0, s: 1 },
    { t: 10.57, x: 760, y: 124, e: lin },
  ]);
  const Pm = track(t, [
    { t: 9.06, x: 1700, y: -300, r: 30, s: 1.1 },
    { t: 9.2, x: 1396, y: 22, r: 0, s: 1 },
    { t: 10.57, x: 1434, y: 30, e: lin },
  ]);
  return (
    <Fill>
      <OutlineGhost text="BO" x={-120 + 30 * prog(t, 9, 1.5)} y={470} size={820} opacity={0.6} />
      <OutlineGhost text="8" x={1180} y={560} size={700} opacity={0.45} />
      <CutGlyph ch="O" x={O.x} y={O.y} size={640} rotate={O.r} scale={O.s} cuts={[70]} angle={30} gap={6} shifts={[[0, 0], [10, 0]]} shadow={[-56, 48]} />
      {t >= 9.12 ? <Wedges x={1300 + 38 * prog(t, 9.12, 1.45)} y={300} shadow={[-56, 48]} /> : null}
      <CutGlyph ch="P" mirror x={Pm.x} y={Pm.y} size={680} rotate={Pm.r} scale={Pm.s} cuts={[36]} angle={115} gap={6} shifts={[[-6, 6], [0, 0]]} shadow={[-56, 48]} />
      <TypedTag
        t={t}
        x={876}
        y={613}
        w={430}
        h={125}
        size={79}
        pad={20}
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
    { t: 10.76, x: 770, y: 60, r: 0, s: 1 },
    { t: 12.0, x: 795, y: 66, e: lin },
    { t: 12.12, x: 420, y: -260, s: 1.5, e: easeInCubic },
  ]);
  const M = track(t, [
    { t: 10.7, x: 1900, y: 45, r: 0, s: 1.15 },
    { t: 10.84, x: 1290, y: 60, s: 1 },
    { t: 12.0, x: 1318, y: 66, e: lin },
    { t: 12.12, x: 1500, y: 20, s: 1.7, e: easeInCubic },
  ]);
  return (
    <Fill>
      <OutlineGhost text="O" x={730 + 20 * prog(t, 10.57, 1.5)} y={560} size={760} opacity={0.55} />
      {t >= 10.62 ? (
        <CutGlyph ch="X" x={X.x} y={X.y} size={700} rotate={X.r} scale={X.s} cuts={[48]} angle={160} gap={5} shifts={[[0, 0], [0, 10]]} shadow={[-60, 40]} />
      ) : null}
      {t >= 10.7 ? (
        <CutGlyph ch="M" x={M.x} y={M.y} size={700} scale={M.s} cuts={[14, 52]} angle={110} gap={6} shifts={[[-14, 0], [0, 0], [8, 8]]} shadow={[-60, 40]} />
      ) : null}
      <TypedTag
        t={t}
        x={874}
        y={613}
        w={437}
        h={128}
        size={79}
        pad={20}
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
  { at: cue(1.1), rest: "shout" }, // on the slam frame
  { at: 1.46, rest: "sing_m", open: "shout", o: "sing_o" },
  { at: 4.07, rest: "pout", open: "shout", o: "sing_o", keepEyes: true },
  { at: 5.7, rest: "sing_m" },
];

/** bust_point's extended arm + hand (sprite px): hidden while she rises, so it snaps out at 0.767 as in the original */
const POINT_ARM = [
  [-300, 440],
  [748, 440],
  [748, 700],
  [672, 736],
  [770, 905],
  [690, 962],
  [300, 905],
  [-300, 862],
];

const SING_FACE: FaceKey[] = [
  { at: 0, rest: "closed_m", open: "sing_closed", o: "sing_closed" },
  { at: 12.17, rest: "happy" },
];

// ---------------------------------------------------------------- chorus A
export const ChorusA: React.FC = () => {
  const t = useSongTime();
  const bg = interpolateColors(t, [12.17, 12.55], [C.orange, C.purple]);
  return (
    <AbsoluteFill style={{ background: bg, overflow: "hidden" }}>
      <HitoWa t={t} />
      <Kami t={t} />
      <Piko t={t} />
      <Bibo t={t} />
      <WideShot t={t} />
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
          blinks={[5.8]}
          beat={{ kind: "snap", from: 1.3, to: 5.95, amp: 20 }}
          enter={{ at: 0.6, dur: 0.167, dist: 920, dx: -40, style: "peek" }}
          hide={{ until: 0.767, poly: POINT_ARM }}
          exit={{ at: 5.94, dur: 0.185, dist: 950, ease: (q) => 0.6 * q + 0.4 * q * q, scale: 0.87 }}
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
          beat={{ kind: "dip", from: 7.4, to: 12.6, amp: 26, rock: 3, phase: 0.33 }}
          enter={{ at: 6.96, dur: 0.19, dist: 900, dx: 180, style: "peek" }}
          exit={{ at: 12.65, dur: 0.3, dist: 860, ease: easeInOutCubic }}
          shadow={{ kind: "silhouette", dx: -80, dy: 12 }}
        />
      </Fill>
      {/* 絶対に sits in front of the rising singer (as in the original) */}
      <Zettai t={t} />
    </AbsoluteFill>
  );
};

// re-exported for stills/debug
export const CHORUS_A_END = 13.0;
