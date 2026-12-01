// Outro (song 109.50-134.10), rebuilt from the original's ending (storyboard gap_98-134):
// wave-warp reveal of the war room -> 'Singer' / "Claude" typed and backspaced -> green scanner lasers ->
// vintage film transition -> painterly Earth with the typed credit "Lyrics & Video" / "Claude" -> backspace,
// fade, 0.5 s black -> hard-cut black credit cards -> 感谢观看 / 祝您天天好运.
import React from "react";
import { AF, cue, sf, useSongTime } from "../theme";
import { WarRoom, Grain, type Laser } from "./outro/WarRoom";
import { BlockCursor, BlockName, CUT_N, CutName, SmallLine, cutWidth, typed, within } from "./outro/Typing";
import { BurnBand, FilmStrip, LightLeak, Scratches, SepiaFrame } from "./outro/Film";
import { CARDS, Card, EarthPlate } from "./outro/Earth";

export const SECTION = { start: 109.5, end: 134.1 };

const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0 };
const full: React.CSSProperties = { ...abs, width: 1920, height: 1080 };

// ---------------------------------------------------------------- wave-warp reveal (109.50-109.73)
/** smooth horizontal wave displacement (noise varying only along y) + optional RGB split */
const WaveFilter: React.FC<{ id: string; amp: number; seed: number; split: number }> = ({ id, amp, seed, split }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <filter id={id} x="-15%" y="0%" width="130%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0 0.0052" numOctaves={1} seed={seed} result="noise" />
        <feColorMatrix in="noise" type="matrix" values="2.2 0 0 0 -0.6  0 0 0 0 0.5  0 0 0 0 0  0 0 0 0 1" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale={amp * 2} xChannelSelector="R" yChannelSelector="G" result="warp" />
        <feColorMatrix in="warp" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
        <feOffset in="r" dx={split} dy={0} result="ro" />
        <feColorMatrix in="warp" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
        <feColorMatrix in="warp" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
        <feOffset in="b" dx={-split} dy={0} result="bo" />
        <feBlend in="ro" in2="g" mode="screen" result="rg" />
        <feBlend in="rg" in2="bo" mode="screen" />
      </filter>
    </defs>
  </svg>
);

// ---------------------------------------------------------------- lasers (board plane, behind her)
const laserAt = (t: number): { lasers: Laser[]; ghost: { y0: number; y1: number; dx: number } | null } => {
  const L: Laser[] = [];
  let ghost: { y0: number; y1: number; dx: number } | null = null;
  if (within(t, 111.233, 111.3)) L.push({ y: 707, x0: 410, x1: 1530, w: 4 });
  if (within(t, 111.3, 111.367)) L.push({ y: 300, x0: 440, x1: 1490, w: 3 });
  if (within(t, 114.6, 114.7)) {
    L.push({ y: 468, x0: 390, x1: 1560, w: 8, rgb: true });
    if (within(t, 114.6, 114.633)) ghost = { y0: 360, y1: 600, dx: -70 };
  }
  if (within(t, 114.8, 114.833)) L.push({ y: 640, x0: 400, x1: 1560, w: 4 });
  if (within(t, 114.867, 114.9)) L.push({ y: 430, x0: 400, x1: 1560, w: 3 });
  if (within(t, 114.933, 115.033)) L.push({ y: 676, x0: 390, x1: 1500, w: 10, band: true, rgb: true });
  if (within(t, 115.4, 115.433)) L.push({ y: 640, x0: 400, x1: 1540, w: 5 });
  if (within(t, 115.467, 115.533)) L.push({ y: 470, x0: 420, x1: 1520, w: 7 });
  return { lasers: L, ghost };
};

// ---------------------------------------------------------------- typed credit over the war room
const SINGER: [number, string][] = [
  [110.5, "S"], [110.533, "Si"], [110.567, "Sin"], [110.6, "Sing"], [110.667, "Singe"], [110.7, "Singer"],
  [114.133, "Singe"], [114.167, "Sing"], [114.2, "Sin"], [114.233, "Si"], [114.267, "S"], [114.3, ""],
];
const NAME_N: [number, number][] = [
  [111.1, 3], [111.167, 5], [111.233, 6], [114.4, 5], [114.433, 3], [114.5, 2], [114.533, 1], [114.6, 0],
];
const NAME_UNIT = 0.3;

const RoomText: React.FC<{ t: number }> = ({ t }) => {
  const s = typed(t, SINGER);
  let n = 0;
  let prev = 0;
  for (const [at, k] of NAME_N) {
    if (t >= cue(at) - 1e-6) {
      prev = n;
      n = k;
    }
  }
  const grew = n > prev && NAME_N.some(([at]) => t >= cue(at) - 1e-6 && t < cue(at) + AF - 1e-6);
  const x = 960 - cutWidth(CUT_N, NAME_UNIT) / 2;
  return (
    <div style={full}>
      {s ? <SmallLine text={s} full="Singer" cx={960} baseline={484} size={72} underscore={within(t, 110.5, 110.767) || within(t, 114.1, 114.333)} /> : null}
      {within(t, 110.9, 111.0) ? <BlockCursor x={414} y={650} w={170} h={56} /> : null}
      {n > 0 || within(t, 114.367, 114.6) ? (
        <CutName n={n} x={x} baseline={712} unit={NAME_UNIT} newest={grew ? prev : -1} cursor={within(t, 111.233, 111.3) || within(t, 114.367, 114.6)} />
      ) : null}
    </div>
  );
};

// ---------------------------------------------------------------- Earth credit
const CREDIT: [number, string][] = [
  [116.5, "Lyr"], [116.567, "Lyrics"], [116.633, "Lyrics &"], [116.7, "Lyrics & Vi"], [116.767, "Lyrics & Vide"], [116.833, "Lyrics & Video"],
  [122.967, "Lyrics & Vid"], [123.033, "Lyrics &"], [123.1, "Lyrics"], [123.167, "Lyr"], [123.233, "L"], [123.3, ""],
];
const NAME: [number, string][] = [
  [117.1, "Cl"], [117.167, "Clau"], [117.233, "Claude"], [123.0, "Claud"], [123.1, "Cla"], [123.2, "Cl"], [123.267, "C"],
];

const EarthCredit: React.FC<{ t: number }> = ({ t }) => {
  const line = typed(t, CREDIT);
  const name = typed(t, NAME);
  const fresh = within(t, 117.233, 117.267);
  return (
    <div style={full}>
      {line ? (
        <SmallLine text={line} full="Lyrics & Video" cx={960} baseline={432} size={72} color="#E3EBF3" underscore={within(t, 116.5, 116.867) || within(t, 122.967, 123.333)} />
      ) : null}
      {within(t, 116.9, 117.0) ? <BlockCursor x={310} y={668} w={110} h={40} /> : null}
      {name ? <BlockName text={name} full="Claude" cx={960} top={415} size={320} fresh={fresh} cursor={within(t, 123.0, 123.45)} /> : null}
    </div>
  );
};

// ---------------------------------------------------------------- outro
export const Outro: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));

  // ---- cards and black
  if (t >= cue(123.98) - 1e-6) {
    let card = CARDS[0];
    for (const c of CARDS) if (t >= cue(c.at) - 1e-6) card = c;
    return <Card spec={card} />;
  }
  if (t >= 123.45) return <div style={{ ...full, background: "#000" }} />;

  // ---- Earth + credit (clean from 116.03), fading out 123.25-123.45
  if (t >= cue(116.033) - 1e-6) {
    const fade = t < 123.25 ? 1 : Math.max(0, 1 - (t - 123.25) / 0.2);
    return (
      <div style={{ ...full, background: "#000" }}>
        <div style={{ ...full, opacity: fade }}>
          <EarthPlate t={t} />
          <EarthCredit t={t} />
          <Grain t={t} opacity={0.08} />
        </div>
      </div>
    );
  }

  // ---- vintage film transition (115.367-116.03)
  if (t >= cue(115.367) - 1e-6) {
    const { lasers } = laserAt(t);
    const f = Math.floor(t / AF);
    if (t < cue(115.4) - 1e-6) {
      return (
        <div style={{ ...full, background: "#000" }}>
          <div style={{ ...full, filter: "brightness(1.55) contrast(0.58) saturate(0.4) sepia(0.3)" }}>
            <WarRoom t={t} lasers={[{ y: 707, x0: 410, x1: 1530, w: 4 }]} />
          </div>
          <div style={{ ...full, background: "rgba(240,196,206,0.28)" }} />
          <Scratches t={t} n={4} />
          <Grain t={t} opacity={0.32} />
        </div>
      );
    }
    if (t < cue(115.533) - 1e-6) {
      return (
        <div style={{ ...full, background: "#000" }}>
          <div style={{ ...full, filter: "sepia(0.42) saturate(0.85) contrast(0.92) brightness(1.04)" }}>
            <WarRoom t={t} lasers={lasers} />
          </div>
          <Scratches t={t} n={3} />
          <Grain t={t} opacity={0.3} />
        </div>
      );
    }
    if (t < cue(115.567) - 1e-6) {
      return (
        <div style={{ ...full, background: "#8A6450" }}>
          <div style={{ ...full, opacity: 0.32, filter: "sepia(1) brightness(1.1)" }}>
            <WarRoom t={t} />
          </div>
          <BurnBand x={230} />
          <Scratches t={t} n={5} />
          <Grain t={t} opacity={0.35} />
        </div>
      );
    }
    if (t < cue(115.6) - 1e-6) {
      return (
        <div style={{ ...full, background: "#ECE6DC" }}>
          <LightLeak />
          <Scratches t={t} n={6} light={false} />
          <Grain t={t} opacity={0.4} />
        </div>
      );
    }
    if (t < cue(115.667) - 1e-6) {
      return (
        <div style={{ ...full, background: "#7D5C49" }}>
          <div style={{ ...full, width: 600, background: "#5E4334" }} />
          <FilmStrip x={640} w={330} scroll={(f % 40) * 110} blur={t < cue(115.633) ? 4 : 9} />
          <Scratches t={t} n={4} />
          <Grain t={t} opacity={0.35} />
        </div>
      );
    }
    if (t < cue(115.733) - 1e-6) {
      return (
        <div style={{ ...full, background: "#8C6B59" }}>
          <FilmStrip x={-250} w={330} scroll={(f % 40) * 90} blur={12} />
          <Scratches t={t} n={5} />
          <Grain t={t} opacity={0.35} />
        </div>
      );
    }
    if (t < cue(115.767) - 1e-6) {
      return (
        <div style={{ ...full, background: "#9E7C6A" }}>
          <Scratches t={t} n={6} />
          <Grain t={t} opacity={0.35} />
        </div>
      );
    }
    if (t < cue(115.833) - 1e-6) {
      return (
        <div style={{ ...full, background: "#EFE9DF" }}>
          {t < cue(115.8) ? <LightLeak strength={0.7} /> : null}
          <Scratches t={t} n={5} />
          <Grain t={t} opacity={0.4} />
        </div>
      );
    }
    return (
      <div style={{ ...full, background: "#000" }}>
        <EarthPlate t={t} />
        <SepiaFrame />
        <Scratches t={t} n={4} />
        <Grain t={t} opacity={0.32} />
      </div>
    );
  }

  // ---- war room (wave-warp reveal until 109.73)
  const { lasers, ghost } = laserAt(t);
  const warping = t < cue(109.733) - 1e-6;
  const f = Math.floor(t / AF);
  if (warping) {
    const amp = t < cue(109.6) ? 150 : t < cue(109.667) ? 120 : 70;
    const split = t >= cue(109.633) - 1e-6 ? 16 : 0;
    const bright = t < cue(109.567) ? 0.62 : t < cue(109.633) ? 0.8 : 0.95;
    return (
      <div style={{ ...full, background: "#000" }}>
        <WaveFilter id="outroWave" amp={amp} seed={(f % 17) + 3} split={split} />
        <div style={{ ...full, filter: `url(#outroWave) brightness(${bright})` }}>
          <WarRoom t={t} />
        </div>
      </div>
    );
  }
  return (
    <div style={{ ...full, background: "#000" }}>
      <WarRoom t={t} lasers={lasers} ghost={ghost} />
      <RoomText t={t} />
    </div>
  );
};
