// Chorus D (song 97.17-109.50), rebuilt shot by shot from the original's last chorus (storyboard gap_98-134).
// It starts OVER StoryB's gag shot (transparent until the orange panel wipe covers the frame at 97.60), reuses
// chorus A's layouts with the original's chorus-D timing (measured frame by frame), and ends on the black break
// where the singer sinks out (109.33). The scat words are solid extruded slab letters (chained drop-shadow walls).
import React from "react";
import { Puppet, type FaceKey } from "../Puppet";
import { Glyph, ShadowText, ShockStrokes, SliceGlitch } from "../type";
import lyricsFull from "../data/lyrics_full.json";
import { AF, C, F, clamp01, cue, easeInCubic, easeOutCubic, prog, rand, sf, useSongTime, type Syl, type Vowel } from "../theme";
import { Doodles, Fill, Ghost, GrowTag, Wedges, XGlyph, abs, deltaShape, extrudeFilter, lin, ramp, steps, track, type TagChunk } from "./chorusD/kit";
import { Vignette } from "./chorusD/Vignette";

export const SECTION = { start: 97.17, end: 109.5 };

/** our vocal (= the original's timing) for chorus D, for lip-sync */
const CHORUS_D: Syl[] = (lyricsFull.sections.find((s) => s.sec === "chorusD")?.syllables ?? []).map((s) => ({
  text: s.text,
  start: s.start,
  end: s.end,
  vowel: s.vowel as Vowel,
}));

const chunks = (words: string[], times: number[]): TagChunk[] => words.map((text, i) => ({ text, at: times[i] }));

/** slow 'camera orbit' of the extrusions: the wall vector turns and breathes a little during each hold */
const orbit = (t: number, base: [number, number], t0: number, turn = 0.18): [number, number] => {
  const q = clamp01((t - t0) / 1.5);
  const a = turn * (q - 0.5);
  const k = 1 + 0.08 * Math.sin(q * Math.PI);
  return [k * (base[0] * Math.cos(a) - base[1] * Math.sin(a)), k * (base[0] * Math.sin(a) + base[1] * Math.cos(a))];
};

// ---------------------------------------------------------------- background
const Background: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(97.333) - 1e-6) return null;
  if (t < cue(97.6) - 1e-6) {
    // the orange panel wipes down from the top while the gag shot dissolves under an orange veil
    const band = steps(t, [[97.333, 60], [97.367, 120], [97.4, 150], [97.5, 270], [97.533, 450], [97.567, 480]], 0);
    const veil = steps(t, [[97.5, 0.42], [97.533, 0.66], [97.567, 0.86]], 0);
    return (
      <Fill>
        {veil > 0 ? <div style={{ ...abs, width: 1920, height: 1080, background: C.orange, opacity: veil }} /> : null}
        <div style={{ ...abs, width: 1920, height: band, background: C.orange }} />
      </Fill>
    );
  }
  if (t < cue(108.1) - 1e-6) return <Fill style={{ background: C.orange }}>{null}</Fill>;
  if (t < cue(108.367) - 1e-6) {
    // CRT stripes over the background only (≈37 px period, darker orange bands, slow scroll)
    const off = ((t - 108.1) * 40) % 37;
    return (
      <Fill
        style={{
          background: `repeating-linear-gradient(180deg, #E9A123 ${-off}px, #EEA42A ${8 - off}px, #D69019 ${22 - off}px, #E9A123 ${37 - off}px)`,
        }}
      >
        {null}
      </Fill>
    );
  }
  if (t < cue(108.5) - 1e-6) return <Fill style={{ background: "#F6F5FA" }}>{null}</Fill>;
  // black break with faint horizontal noise streaks
  const f = Math.floor(t / AF);
  return (
    <Fill style={{ background: "#020202" }}>
      {t < cue(109.333)
        ? Array.from({ length: 7 }).map((_, i) => {
            const r = rand(f * 3.1 + i * 17.7);
            return (
              <div
                key={i}
                style={{
                  ...abs,
                  top: Math.floor(rand(f * 1.7 + i * 5.3) * 1080),
                  left: Math.floor(r * 900),
                  width: 300 + r * 900,
                  height: 1 + Math.floor(rand(i + f) * 2),
                  background: "rgba(255,255,255,0.05)",
                }}
              />
            );
          })
        : null}
    </Fill>
  );
};

// ---------------------------------------------------------------- shot 1: block + 人は over the gag shot (97.20-98.10)
const BLOCK_X: [number, [number, number]][] = [
  [97.2, [659, 709]],
  [97.3, [576, 791]],
  [97.333, [368, 1008]],
  [97.367, [213, 1139]],
  [97.4, [201, 1163]],
  [97.433, [186, 1173]],
  [97.5, [159, 1209]],
  [97.533, [150, 1216]],
  [97.667, [154, 1212]],
  [97.7, [159, 1206]],
  [97.733, [163, 1203]],
  [97.767, [169, 1195]],
  [97.833, [176, 1186]],
  [97.9, [213, 1151]],
  [97.933, [234, 1129]],
  [97.967, [262, 1099]],
  [98.0, [354, 943]],
  [98.033, [365, 934]],
];
// glyph em-box y offsets from chorus A's layout (人 at y 77, は at y 4), measured per display frame
const HITO_DY: [number, number][] = [
  [97.3, -169], [97.333, -102], [97.367, -59], [97.4, -51], [97.433, -46], [97.5, -27], [97.533, -19], [97.567, -14],
  [97.667, -7], [97.7, 0], [97.733, 9], [97.767, 32], [97.8, 61], [97.833, 67], [97.9, 249], [97.933, 413],
];
const WA_DY: [number, number][] = [
  [97.5, -396], [97.533, -203], [97.567, -148], [97.6, -145], [97.667, -56], [97.7, -8], [97.733, 14], [97.767, 25],
  [97.8, 33], [97.833, 35], [97.9, 248], [97.933, 420],
];

const HitoWa: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(97.2) - 1e-6 || t >= cue(98.1) - 1e-6) return null;
  const [bx0, bx1] = steps(t, BLOCK_X, [659, 709] as [number, number]);
  const g = { size: 632, font: F.jp };
  const glyphsOn = t < cue(97.967) - 1e-6;
  return (
    <Fill>
      <div style={{ ...abs, left: bx0, top: 165, width: bx1 - bx0, height: 428, background: C.block, opacity: t < cue(97.233) - 1e-6 ? 0.55 : 1 }} />
      {glyphsOn && t >= cue(97.3) - 1e-6 ? <Glyph ch="人" x={-6} y={77 + steps(t, HITO_DY, 0)} {...g} /> : null}
      {glyphsOn && t >= cue(97.5) - 1e-6 ? <Glyph ch="は" x={623} y={4 + steps(t, WA_DY, 0)} {...g} /> : null}
    </Fill>
  );
};

// ---------------------------------------------------------------- shot 2: 神 slam + DALA DA DA (98.10-99.55)
const Kami: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(98.1) - 1e-6 || t >= cue(99.567) - 1e-6) return null;
  const s = 1 + 0.02 * prog(t, 98.25, 1.3);
  // exit: the strips jump up and smear sideways, then cut
  const exiting = t >= cue(99.433) - 1e-6;
  const up = exiting ? -70 * prog(t, cue(99.433), 3 * AF) : 0;
  return (
    <Fill>
      <SliceGlitch
        t={t}
        at={exiting ? cue(99.433) : cue(98.1)}
        dur={exiting ? 4 * AF : 4 * AF}
        y0={0}
        y1={820}
        bands={exiting ? 9 : 7}
        amp={exiting ? 150 : 34}
        seed={exiting ? 9 : 4}
      >
        <div style={{ ...abs, width: 1920, height: 1080, top: up, transformOrigin: "420px 380px", transform: `scale(${s})` }}>
          <div style={{ ...abs, width: 1920, height: 1080, filter: extrudeFilter(-82, 42) }}>
            <ShadowText ch="神" x={-40} y={-140} size={960} font={F.jp} shadow={null} />
          </div>
        </div>
      </SliceGlitch>
      <GrowTag
        t={t}
        x={916}
        y={ramp(t, [[98.5, 70], [98.7, 84], [99.0, 150], [99.3, 172], [99.45, 205]])}
        h={147}
        size={79}
        pad={21}
        vertical
        showAt={98.5}
        chunks={chunks(["DA", "LA", " DA", " DA"], [98.567, 98.633, 98.733, 98.8])}
        wipe={exiting ? prog(t, cue(99.333), 0.22) : 0}
      />
    </Fill>
  );
};

// ---------------------------------------------------------------- glyph fragments: P:O (99.57-101.07)
const Piko: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(99.567) - 1e-6 || t >= 101.07) return null;
  const P = track(t, [
    { t: 99.55, x: -260, y: -360, r: -34, s: 1.1 },
    { t: 99.72, x: -23, y: 64, r: 0, s: 1 },
    { t: 100.98, x: -3, y: 68, e: lin },
    { t: 101.06, x: -150, y: 300, s: 1.22 },
  ]);
  const Col = track(t, [
    { t: 99.6, x: 505, y: -420, r: 0 },
    { t: 99.76, x: 505, y: 248 },
    { t: 100.98, x: 525, y: 252, e: lin },
    { t: 101.06, x: 475, y: 470 },
  ]);
  const O = track(t, [
    { t: 99.57, x: 415, y: 790, r: -22, s: 1.05 },
    { t: 99.7, x: 569, y: 88, r: 0, s: 1 },
    { t: 100.98, x: 589, y: 90, e: lin },
    { t: 101.06, x: 735, y: -80, s: 1.08 },
  ]);
  const oJump = t >= cue(99.733) ? [40, -30] : [0, 0];
  const pJump = t >= cue(100.4) ? [-20, 30] : [0, 0];
  const tagDy = 200 * easeOutCubic(prog(t, 100.98, 2 * AF));
  const dv = orbit(t, [-62, 52], 99.7);
  return (
    <Fill>
      <Ghost text="BIBO" x={650 + 40 * prog(t, 99.55, 1.5)} y={-22} size={430} />
      <XGlyph ch="P" x={P.x + pJump[0]} y={P.y + pJump[1]} size={700} rotate={P.r} scale={P.s} cuts={[17]} angle={40} gap={0} drop={[0]} depth={dv} />
      <Wedges x={Col.x} y={Col.y} depth={[dv[0] * 0.8, dv[1] * 0.8]} />
      <XGlyph ch="O" x={O.x + oJump[0]} y={O.y + oJump[1]} size={690} rotate={O.r} scale={O.s} depth={[dv[0] * 1.05, dv[1] * 1.05]} />
      <GrowTag
        t={t}
        x={222}
        y={612}
        h={128}
        size={79}
        pad={20}
        showAt={99.967}
        dy={tagDy}
        chunks={chunks(["BA", "LA", " BA", " BA", " BA"], [100.0, 100.167, 100.2, 100.267, 100.4])}
      />
    </Fill>
  );
};

// ---------------------------------------------------------------- ΔIO (101.07-102.50), split exit at 102.467
const Bibo: React.FC<{ t: number }> = ({ t }) => {
  if (t < 101.07 || t >= cue(102.533) - 1e-6) return null;
  const dolly = prog(t, 101.1, 1.5);
  const split = t >= cue(102.467) - 1e-6;
  const dv = orbit(t, [-44, 40], 101.1);
  const big = orbit(t, [-56, 50], 101.1);
  const lettersOn = t < cue(102.5) - 1e-6;
  return (
    <Fill>
      <Ghost text="BIBO" x={690 + 30 * dolly} y={-22} size={430} />
      {lettersOn ? (
        <>
          <XGlyph
            ch=""
            shape={deltaShape(312, 352, 58)}
            x={56}
            y={150 + 50 * dolly + (split ? 230 : 0)}
            size={352}
            cuts={[30]}
            angle={225}
            gap={5}
            shifts={[[6, -8], [0, 0]]}
            depth={dv}
          />
          <XGlyph
            ch="]"
            x={420 + 10 * dolly}
            y={62 + 24 * dolly + (split ? 250 : 0)}
            size={560}
            cuts={[78]}
            angle={20}
            gap={6}
            shifts={[[0, 0], [12, 8]]}
            depth={dv}
          />
          <XGlyph ch="O" x={560 + 80 * dolly} y={150 - 50 * dolly - (split ? 260 : 0)} size={760} scale={1 + 0.15 * dolly} depth={big} />
          <GrowTag
            t={t}
            x={220}
            y={617}
            h={128}
            size={79}
            pad={20}
            showAt={101.467}
            dy={split ? 160 : 0}
            chunks={chunks(["BA", "LA", " BA", " BA", " BA"], [101.533, 101.633, 101.667, 101.733, 101.833])}
          />
        </>
      ) : null}
    </Fill>
  );
};

// ---------------------------------------------------------------- 本当に (103.57-104.13), in front of the rising singer
const HONTOU = [
  { ch: "本", at: 103.567 },
  { ch: "当", at: 103.733 },
  { ch: "に", at: 103.933 },
];
const Hontou: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(103.567) - 1e-6 || t >= cue(104.133) - 1e-6) return null;
  const shown = HONTOU.filter((g) => t >= cue(g.at) - 1e-6);
  const size = 266;
  const x0 = 960 - (shown.length * size) / 2;
  const last = shown[shown.length - 1];
  return (
    <Fill>
      <SliceGlitch t={t} at={cue(last.at)} dur={3 * AF} y0={400} y1={700} bands={6} amp={44} seed={Math.round(last.at * 10)}>
        {shown.map((g, i) => (
          <React.Fragment key={g.ch}>
            <Glyph ch={g.ch} x={x0 + i * size} y={414} size={size} font={F.jp} />
          </React.Fragment>
        ))}
        {/* a couple of strips stay offset (as in the original) */}
        <div style={{ ...abs, left: 0, top: 0, width: 1920, height: 1080, clipPath: "polygon(0 528px, 1920px 528px, 1920px 556px, 0 556px)", transform: "translateX(14px)" }}>
          {shown.map((g, i) => (
            <React.Fragment key={g.ch}>
              <Glyph ch={g.ch} x={x0 + i * size} y={414} size={size} font={F.jp} />
            </React.Fragment>
          ))}
        </div>
      </SliceGlitch>
    </Fill>
  );
};

// ---------------------------------------------------------------- そう + bar + HA LE LU YA (104.10-105.65)
const Sou: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(104.1) - 1e-6 || t >= cue(105.667) - 1e-6) return null;
  // slide in from the right (3 frames), hold, then slide down with a smear and cut at 105.633
  const inQ = easeOutCubic(prog(t, cue(104.1) - AF, 3 * AF));
  const sx = 760 * (1 - inQ);
  const exitY = steps(t, [[105.567, 40], [105.6, 150]], 0);
  const smear = t >= cue(105.567) - 1e-6 && t < cue(105.633) - 1e-6;
  const glyphOn = t < cue(105.633) - 1e-6;
  // the bar: a thin vertical bar that widens to the full bar, then shrinks into a tall narrow bar for the exit
  const bar = steps<[number, number, number, number]>(
    t,
    [
      [104.133, [1324, 1386, 371, 704]],
      [104.167, [1296, 1416, 371, 704]],
      [104.2, [1085, 1642, 371, 704]],
      [104.233, [1003, 1705, 371, 704]],
      [104.333, [970, 1740, 371, 704]],
      [104.4, [940, 1770, 371, 704]],
      [105.4, [960, 1680, 360, 704]],
      [105.433, [1000, 1663, 330, 704]],
      [105.467, [1080, 1615, 300, 704]],
      [105.5, [1130, 1586, 270, 708]],
      [105.533, [1170, 1584, 262, 711]],
      [105.6, [1270, 1443, 330, 690]],
      [105.633, [1300, 1400, 450, 661]],
    ],
    [1330, 1380, 371, 704],
  );
  const tagTop = t < 105.333 ? ramp(t, [[104.633, 97], [105.0, 173], [105.3, 193]]) : steps(t, [[105.433, 209], [105.5, 260], [105.6, 366], [105.633, 450]], 193);
  const tagClip = t >= cue(105.6) - 1e-6 ? "polygon(0 0, 1920px 0, 1920px 666px, 0 666px)" : undefined;
  return (
    <Fill>
      <Doodles t={t} opacity={clamp01((t - 104.25) / 0.1) * 0.95} />
      {t >= cue(104.133) - 1e-6 ? <div style={{ ...abs, left: bar[0], top: bar[2], width: bar[1] - bar[0], height: bar[3] - bar[2], background: C.block }} /> : null}
      {glyphOn ? (
        <div style={{ ...abs, width: 1920, height: 1080, left: sx, top: exitY }}>
          {smear ? (
            <div style={{ ...abs, width: 1920, height: 1080, left: -60, opacity: 0.45 }}>
              <Glyph ch="そう" x={803} y={234} size={540} font={F.jp} />
            </div>
          ) : null}
          <SliceGlitch t={t} at={cue(104.433)} dur={2 * AF} y0={480} y1={760} bands={3} amp={30} seed={7}>
            <Glyph ch="そう" x={803} y={234} size={540} font={F.jp} />
          </SliceGlitch>
        </div>
      ) : null}
      <div style={{ ...abs, width: 1920, height: 1080, clipPath: tagClip }}>
        <GrowTag
          t={t}
          x={916}
          y={tagTop}
          h={146}
          size={79}
          pad={20}
          vertical
          showAt={104.633}
          chunks={chunks(["HA", " LE", " LU", " YA"], [104.767, 104.8, 104.833, 104.9])}
        />
      </div>
    </Fill>
  );
};

// ---------------------------------------------------------------- Oꟼ (105.70-107.17)
const Bido: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(105.7) - 1e-6 || t >= cue(107.2) - 1e-6) return null;
  const O = track(t, [
    { t: 105.68, x: 860, y: -380, r: -20, s: 1.1 },
    { t: 105.82, x: 722, y: 115, r: 0, s: 1 },
    { t: 107.05, x: 752, y: 122, e: lin },
    { t: 107.15, x: 700, y: -330, s: 1.06 },
  ]);
  const Pm = track(t, [
    { t: 105.72, x: 1700, y: -300, r: 30, s: 1.1 },
    { t: 105.86, x: 1396, y: 22, r: 0, s: 1 },
    { t: 107.05, x: 1426, y: 28, e: lin },
    { t: 107.15, x: 1500, y: 420, s: 1.06 },
  ]);
  const fade = t >= cue(107.167) - 1e-6 ? 0.35 : 1;
  const dv = orbit(t, [-80, 64], 105.8, 0.25);
  const tagTop = t < 107.0 ? ramp(t, [[106.233, 621], [106.5, 574], [106.6, 578], [106.9, 601], [107.0, 626]]) : steps(t, [[107.067, 698], [107.1, 807], [107.133, 903]], 626);
  return (
    <Fill>
      <Ghost text="BO" x={-120 + 30 * prog(t, 105.7, 1.5)} y={470} size={820} opacity={0.6} />
      <Ghost text="8" x={1180} y={560} size={700} opacity={0.45} />
      <div style={{ ...abs, width: 1920, height: 1080, opacity: fade }}>
        <XGlyph ch="O" x={O.x} y={O.y} size={640} rotate={O.r} scale={O.s} cuts={[70]} angle={30} gap={6} shifts={[[0, 0], [10, 0]]} depth={dv} />
        {t >= cue(105.833) ? <Wedges x={1300 + 38 * prog(t, 105.83, 1.2)} y={300 + (O.y - 115) * 0.3} depth={[dv[0] * 0.9, dv[1] * 0.9]} /> : null}
        <XGlyph ch="P" mirror x={Pm.x} y={Pm.y} size={680} rotate={Pm.r} scale={Pm.s} cuts={[36]} angle={115} gap={6} shifts={[[-6, 6], [0, 0]]} depth={dv} />
      </div>
      {/* the tag overlaps the bottom of the letters and slides down with them at the split */}
      <GrowTag
        t={t}
        x={876}
        y={tagTop}
        h={142}
        size={82}
        pad={20}
        showAt={106.233}
        chunks={chunks(["BA", "LA", " BA", " BA", " BA"], [106.3, 106.4, 106.433, 106.5, 106.567])}
      />
    </Fill>
  );
};

// ---------------------------------------------------------------- XM (107.27-108.63)
const Nino: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(107.267) - 1e-6 || t >= cue(108.667) - 1e-6) return null;
  const X = track(t, [
    { t: 107.22, x: 795, y: -500, r: -16, s: 1.1 },
    { t: 107.3, x: 770, y: 60, r: 0, s: 1 },
    { t: 108.47, x: 795, y: 66, e: lin },
    { t: 108.62, x: 420, y: -260, s: 1.5, e: easeInCubic },
  ]);
  const M = track(t, [
    { t: 107.24, x: 1900, y: 45, r: 0, s: 1.15 },
    { t: 107.32, x: 1290, y: 60, s: 1 },
    { t: 108.47, x: 1318, y: 66, e: lin },
    { t: 108.62, x: 1560, y: 260, s: 1.7, e: easeInCubic },
  ]);
  const lettersOn = t < cue(108.633) - 1e-6;
  const ghostO = t < cue(108.633) - 1e-6 ? 0.55 : 0.25;
  const dv = orbit(t, [-82, 70], 107.3, 0.22);
  const tagTop = t < 108.5 ? ramp(t, [[107.7, 624], [107.767, 540], [107.9, 552], [108.0, 573], [108.2, 589], [108.4, 606]]) : 606 + 440 * prog(t, 108.5, 0.12);
  return (
    <Fill>
      <Ghost text="O" x={730 + 20 * prog(t, 107.27, 1.5)} y={560} size={760} opacity={ghostO} />
      {lettersOn ? (
        <>
          <XGlyph ch="X" x={X.x} y={X.y} size={700} rotate={X.r} scale={X.s} cuts={[48]} angle={160} gap={5} shifts={[[0, 0], [0, 10]]} depth={dv} />
          <XGlyph ch="M" x={M.x} y={M.y} size={700} scale={M.s} cuts={[14, 52]} angle={110} gap={6} shifts={[[-14, 0], [0, 0], [8, 8]]} depth={dv} />
          <GrowTag
            t={t}
            x={872}
            y={tagTop}
            h={142}
            size={82}
            pad={20}
            showAt={107.7}
            chunks={chunks(["NA", "LA", " NA", " NA", " NA"], [107.7, 107.733, 107.767, 107.833, 108.0])}
          />
        </>
      ) : null}
    </Fill>
  );
};

// ---------------------------------------------------------------- the two busts
const POINT_FACE: FaceKey[] = [
  { at: 0, rest: "shout" },
  { at: 98.47, rest: "sing_m", open: "shout", o: "sing_o" },
  { at: 101.07, rest: "pout", open: "shout", o: "sing_o", keepEyes: true },
  { at: 102.47, rest: "shout" },
];
// rise from below (offset from rest, measured per display frame)
const POINT_RISE: [number, number][] = [
  [97.667, 795], [97.7, 556], [97.733, 407], [97.767, 266], [97.8, 175], [97.833, 158], [97.9, 13], [97.933, -4], [98.0, -1], [98.033, 0],
];

const SING_FACE: FaceKey[] = [{ at: 0, rest: "closed_m", open: "sing_closed", o: "sing_closed" }];
// rise from the bottom left (dy, dx from rest) and the two-step sink at the end, measured per display frame
const SING_RISE: [number, [number, number]][] = [
  [103.733, [725, 392]], [103.767, [615, 364]], [103.8, [521, 298]], [103.833, [442, 278]], [103.867, [432, 278]],
  [103.933, [169, 90]], [103.967, [104, 74]], [104.0, [57, 60]], [104.033, [-1, 14]], [104.067, [-6, 14]],
  [104.133, [-20, 6]], [104.167, [1, 1]], [104.2, [0, 0]],
  [108.967, [41, 21]], [109.0, [80, 59]], [109.033, [132, 57]], [109.067, [138, 66]], [109.133, [352, 176]],
  [109.167, [445, 217]], [109.2, [545, 234]], [109.233, [640, 288]],
];

const PointBust: React.FC<{ t: number; trail?: boolean }> = ({ t, trail }) => {
  if (t < cue(97.667) - 1e-6 - 1.2 || t >= 102.87) return null;
  const hidden = t < cue(97.667) - 1e-6;
  const dy = steps(t, POINT_RISE, 900) + (t >= cue(102.533) - 1e-6 && t < 102.64 ? -9 : 0);
  return (
    <Puppet
      pose="bust_point"
      t={t}
      pin="eyes"
      x={1555}
      y={490}
      scale={0.74}
      face={POINT_FACE}
      syls={CHORUS_D}
      dy={dy}
      opacity={hidden ? 0 : trail ? 0.16 : 1}
      beat={{ kind: "snap", from: 98.3, to: 102.5, amp: 14, phase: 0.33 }}
      exit={{ at: 102.64, dur: 0.22, dist: 1050, ease: (q) => Math.pow(q, 1.5) }}
      shadow={{ kind: "silhouette", dx: -55, dy: 15 }}
    />
  );
};

const SingBust: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(103.733) - 1e-6 - 1.2 || t >= cue(109.333) - 1e-6) return null;
  const hidden = t < cue(103.733) - 1e-6;
  const [dy, dx] = steps<[number, number]>(t, SING_RISE, [900, 400]);
  const onBlack = t >= cue(108.5) - 1e-6;
  const props = {
    pose: "bust_sing",
    t,
    pin: "eyes" as const,
    x: 470,
    y: 545,
    scale: 0.73,
    face: SING_FACE,
    syls: CHORUS_D,
    dx,
    dy,
    opacity: hidden ? 0 : 1,
    beat: { kind: "dip" as const, from: 104.3, to: 108.95, amp: 14, rock: 2, phase: 0.27 },
  };
  return (
    <>
      {/* on black the offset silhouette reads as a dark grey #363636 copy (measured on the original) */}
      {onBlack ? (
        <div style={{ ...abs, width: 1920, height: 1080, transform: "translate(-80px, 12px)", filter: "brightness(0) invert(0.212)" }}>
          <Puppet {...props} />
        </div>
      ) : null}
      <Puppet {...props} shadow={onBlack ? undefined : { kind: "silhouette", dx: -80, dy: 12 }} />
    </>
  );
};

// ---------------------------------------------------------------- chorus D
export const ChorusD: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <div style={{ ...abs, width: 1920, height: 1080, overflow: "hidden" }}>
      <Background t={t} />
      <HitoWa t={t} />
      <Kami t={t} />
      <Piko t={t} />
      <Bibo t={t} />
      <Vignette t={t} />
      <Sou t={t} />
      <Bido t={t} />
      <Nino t={t} />
      <Fill>
        <ShockStrokes
          t={t}
          from={cue(98.1)}
          to={98.4}
          spots={[
            [1180, 300, -150],
            [1120, 470, 200],
            [1790, 300, -40],
            [1830, 470, 20],
          ]}
        />
      </Fill>
      <Fill>
        {t >= 102.68 && t < 102.87 ? <PointBust t={t - AF} trail /> : null}
        <PointBust t={t} />
      </Fill>
      <Fill>
        <SingBust t={t} />
      </Fill>
      <Hontou t={t} />
    </div>
  );
};
