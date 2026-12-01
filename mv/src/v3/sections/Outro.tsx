// Outro (song 109.50-134.10), rebuilt from the original's ending (storyboard gap_98-134):
// wave-warp reveal of the war room -> 'Singer' / "Claude" typed and backspaced -> green scanner lasers ->
// vintage film transition -> painterly Earth with the typed credit "Lyrics & Video" / "Claude" -> backspace,
// fade, 0.5 s black -> hard-cut black credit cards -> 感谢观看 / 祝你们永远幸福.
// Motion runs on the 24 fps anim clock (t); the one-display-frame events (film frames, typed characters,
// lasers, card cuts) are keyed to the display frame (ts), because several of them last a single 30 fps frame
// and a 24 fps cue would drop them.
import React from "react";
import { useCurrentFrame } from "remotion";
import { AF, sf, useSongTime } from "../theme";
import { WarRoom, Grain, type Laser } from "./outro/WarRoom";
import { BlockCursor, BlockName, CUT_N, CutName, SmallLine, cutWidth } from "./outro/Typing";
import { BurnBand, FilmStrip, LightLeak, Scratches, SepiaFrame } from "./outro/Film";
import { CARDS, Card, EarthPlate } from "./outro/Earth";

export const SECTION = { start: 109.5, end: 134.1 };

const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0 };
const full: React.CSSProperties = { ...abs, width: 1920, height: 1080 };

/** display-frame helpers (ts = display time in song s) */
const at = (ts: number, s: number) => ts >= s - 1e-3;
const within = (ts: number, a: number, b: number) => at(ts, a) && !at(ts, b);
function pick<T>(ts: number, keys: [number, T][], before: T): T {
  let v = before;
  for (const [s, val] of keys) if (at(ts, s)) v = val;
  return v;
}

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

// ---------------------------------------------------------------- scanner lasers (screen px, measured)
const laserAt = (ts: number): { lasers: Laser[]; ghost: { y0: number; y1: number; dx: number } | null } => {
  const L: Laser[] = [];
  let ghost: { y0: number; y1: number; dx: number } | null = null;
  if (within(ts, 111.233, 111.267)) L.push({ y: 774, x0: 533, x1: 1385, w: 7 });
  if (within(ts, 111.267, 111.367)) L.push({ y: 325, x0: 403, x1: 1308, w: 9 });
  if (within(ts, 114.6, 114.7)) {
    L.push({ y: 562, x0: 381, x1: 1568, w: 10, rgb: true });
    if (within(ts, 114.6, 114.667)) ghost = { y0: 470, y1: 620, dx: -70 };
  }
  if (within(ts, 114.767, 114.867)) {
    L.push({ y: 673, x0: 388, x1: 1289, w: 7 });
    L.push({ y: 710, x0: 389, x1: 1550, w: 7 });
  }
  if (within(ts, 114.867, 114.9)) L.push({ y: 460, x0: 501, x1: 1279, w: 8 });
  if (within(ts, 114.9, 114.933)) L.push({ y: 860, x0: 414, x1: 1502, w: 7 });
  if (within(ts, 114.933, 115.033)) L.push({ y: 680, x0: 388, x1: 1547, w: 12, band: true, rgb: true });
  if (within(ts, 115.367, 115.433)) L.push({ y: 742, x0: 593, x1: 1327, w: 6 });
  if (within(ts, 115.433, 115.533)) L.push({ y: 550, x0: 400, x1: 1546, w: 12, band: true });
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
const NAME_UNIT = 0.355;
const NAME_BASE = 728;

const RoomText: React.FC<{ ts: number }> = ({ ts }) => {
  const s = pick(ts, SINGER, "");
  const n = pick(ts, NAME_N, 0);
  // the chunk typed on this very display frame shows half-formed (as the original's blur-in)
  const typedNow = NAME_N.find(([s0]) => within(ts, s0, s0 + 1 / 30));
  const prevN = typedNow ? pick(ts - 1 / 30, NAME_N, 0) : n;
  const x = 960 - cutWidth(CUT_N, NAME_UNIT) / 2;
  return (
    <div style={full}>
      {s ? <SmallLine text={s} full="Singer" cx={960} baseline={505} size={86} underscore={within(ts, 110.5, 110.767) || within(ts, 114.1, 114.333)} /> : null}
      {within(ts, 110.9, 111.033) ? <BlockCursor x={x + 14} y={NAME_BASE - 70} w={190} h={68} /> : null}
      {n > 0 || within(ts, 114.367, 114.6) ? (
        <CutName
          n={n}
          x={x}
          baseline={NAME_BASE}
          unit={NAME_UNIT}
          newest={typedNow && n > prevN ? prevN : -1}
          cursor={within(ts, 111.233, 111.3) || within(ts, 114.367, 114.6)}
        />
      ) : null}
    </div>
  );
};

// ---------------------------------------------------------------- Earth credit
const CREDIT: [number, string][] = [
  [116.5, "Lyr"], [116.567, "Lyrics"], [116.633, "Lyrics &"], [116.7, "Lyrics & Vi"], [116.767, "Lyrics & Vide"], [116.833, "Lyrics & Video"],
  [122.967, "Lyrics & Vide"], [123.0, "Lyrics & Vid"], [123.033, "Lyrics & Vi"], [123.067, "Lyrics &"], [123.167, "Lyrics"],
  [123.233, "Lyr"], [123.3, "Ly"], [123.333, "L"], [123.367, ""],
];
const CREDIT_US: [number, number][] = [
  [116.5, 116.867],
  [123.0, 123.267],
  [123.3, 123.367],
];
const NAME: [number, string][] = [
  [117.1, "Cl"], [117.167, "Clau"], [117.233, "Claude"], [123.233, "Cla"], [123.3, "Cl"], [123.333, "C"], [123.4, ""],
];

const EarthCredit: React.FC<{ ts: number }> = ({ ts }) => {
  const line = pick(ts, CREDIT, "");
  const name = pick(ts, NAME, "");
  const fresh = within(ts, 117.233, 117.267);
  return (
    <div style={full}>
      {line ? (
        <SmallLine
          text={line}
          full="Lyrics & Video"
          cx={960}
          baseline={430}
          size={86}
          color="#E3EBF3"
          underscore={CREDIT_US.some(([a, b]) => within(ts, a, b))}
        />
      ) : null}
      {within(ts, 116.9, 117.0) ? <BlockCursor x={330} y={668} w={110} h={40} /> : null}
      {name ? (
        <BlockName text={name} full="Claude" cx={960} top={415} size={320} fresh={fresh} cursor={within(ts, 123.067, 123.2) || within(ts, 123.333, 123.4)} />
      ) : null}
    </div>
  );
};

// ---------------------------------------------------------------- outro
export const Outro: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  const ts = (useCurrentFrame() + sf(SECTION.start)) / 30;

  // ---- cards and black
  if (at(ts, CARDS[0].at)) {
    let card = CARDS[0];
    for (const c of CARDS) if (at(ts, c.at)) card = c;
    return <Card spec={card} />;
  }
  if (at(ts, 123.4)) return <div style={{ ...full, background: "#000" }} />;

  // ---- Earth + credit (clean from 116.03); the Earth fades 123.10-123.40 under the text being deleted
  if (at(ts, 116.033)) {
    const fade = ts < 123.1 ? 1 : Math.max(0, 1 - (ts - 123.1) / 0.3);
    return (
      <div style={{ ...full, background: "#000" }}>
        <div style={{ ...full, opacity: fade }}>
          <EarthPlate t={t} />
        </div>
        <EarthCredit ts={ts} />
        <Grain t={t} opacity={0.08} />
      </div>
    );
  }

  // ---- vintage film transition (115.367-116.033), one look per display frame (measured)
  if (at(ts, 115.367)) {
    const { lasers } = laserAt(ts);
    const f = Math.round(ts * 30);
    if (!at(ts, 115.4)) {
      return (
        <div style={{ ...full, background: "#000" }}>
          <div style={{ ...full, filter: "brightness(1.5) contrast(0.55) saturate(0.45)" }}>
            <WarRoom t={t} lasers={lasers} />
          </div>
          <div style={{ ...full, background: "rgba(226,206,236,0.34)" }} />
          <Scratches t={t} n={4} />
          <Grain t={t} opacity={0.2} />
        </div>
      );
    }
    if (!at(ts, 115.533)) {
      return (
        <div style={{ ...full, background: "#000" }}>
          <div style={{ ...full, filter: "sepia(0.42) saturate(0.85) contrast(0.9) brightness(1.06)" }}>
            <WarRoom t={t} lasers={lasers} />
          </div>
          <div style={{ ...full, background: "rgba(214,170,190,0.14)" }} />
          <Scratches t={t} n={3} />
          <Grain t={t} opacity={0.18} />
        </div>
      );
    }
    if (!at(ts, 115.567)) {
      return (
        <div style={{ ...full, background: "#8A6450" }}>
          <div style={{ ...full, opacity: 0.32, filter: "sepia(1) brightness(1.1)" }}>
            <WarRoom t={t} />
          </div>
          <BurnBand x={180} />
          <Scratches t={t} n={5} />
          <Grain t={t} opacity={0.22} />
        </div>
      );
    }
    if (!at(ts, 115.6)) {
      return (
        <div style={{ ...full, background: "#ECE6DC" }}>
          <LightLeak />
          <Scratches t={t} n={6} light={false} />
          <Grain t={t} opacity={0.24} />
        </div>
      );
    }
    if (!at(ts, 115.667)) {
      const second = at(ts, 115.633);
      return (
        <div style={{ ...full, background: "#9C7B66" }}>
          <div style={{ ...abs, width: 560, height: 1080, background: "linear-gradient(90deg, #8E6E5B 0%, #A88870 70%, #6E5140 100%)", filter: "blur(10px)" }} />
          <FilmStrip x={second ? 380 : 560} w={940} scroll={second ? 140 : 0} blur={second ? 10 : 5} />
          <div style={{ ...full, background: "radial-gradient(ellipse 60% 70% at 40% 40%, rgba(255,226,190,0.28) 0%, rgba(255,226,190,0) 70%)" }} />
          <Scratches t={t} n={4} />
          <Grain t={t} opacity={0.2} />
        </div>
      );
    }
    if (!at(ts, 115.733)) {
      return (
        <div style={{ ...full, background: "#8C6B59" }}>
          <FilmStrip x={-760} w={940} scroll={(f % 6) * 90} blur={14} />
          <Scratches t={t} n={5} />
          <Grain t={t} opacity={0.22} />
        </div>
      );
    }
    if (!at(ts, 115.767)) {
      return (
        <div style={{ ...full, background: "#A9877A" }}>
          <FilmStrip x={-820} w={940} scroll={300} blur={18} />
          <Scratches t={t} n={6} />
          <Grain t={t} opacity={0.22} />
        </div>
      );
    }
    if (!at(ts, 115.833)) {
      return (
        <div style={{ ...full, background: "#EFE9DF" }}>
          {!at(ts, 115.8) ? <LightLeak strength={0.7} /> : null}
          <Scratches t={t} n={5} />
          <Grain t={t} opacity={0.24} />
        </div>
      );
    }
    return (
      <div style={{ ...full, background: "#000" }}>
        <EarthPlate t={t} />
        <SepiaFrame />
        <Scratches t={t} n={4} />
        <Grain t={t} opacity={0.2} />
      </div>
    );
  }

  // ---- war room (wave-warp reveal until 109.73)
  const { lasers, ghost } = laserAt(ts);
  if (!at(ts, 109.733)) {
    const f = Math.floor(t / AF);
    const amp = !at(ts, 109.633) ? 150 : !at(ts, 109.7) ? 130 : 70;
    const split = at(ts, 109.633) ? 16 : 0;
    const bright = !at(ts, 109.567) ? 0.66 : !at(ts, 109.633) ? 0.82 : 0.95;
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
      <RoomText ts={ts} />
    </div>
  );
};
