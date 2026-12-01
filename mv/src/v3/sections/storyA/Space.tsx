// 75.53-78.90: letterboxed black space. The painterly Earth (shared art) fills the left, half in shadow; our cream
// saucer starts huge in the right foreground and recedes toward the Earth's limb (measured on the original:
// width ~ 700 px * e^(-1.157 (t - 77))). The lyric 和那呼风唤雨 / 的神情 builds per syllable BETWEEN the Earth and
// the saucer (the saucer passes in front of it), then fades 78.5-78.75.
import React from "react";
import { clamp01, lerp, prog } from "../../theme";
import { Art, GlyphRow, Layer, Letterbox, glyphOn, hasStatic } from "./common";

export const SPACE_END = 78.9;
const EARTH = "gen/shared/earth.png";
const ES = 0.711;
const SAUCER = "gen/story/saucer.webp";
const SAUCER_W = 2649;
const SAUCER_H = 909;

/** stand-in globe until the shared Earth exists */
const EarthStandIn: React.FC = () => (
  <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
    <defs>
      <radialGradient id="spEarth" cx="62%" cy="45%" r="60%">
        <stop offset="0" stopColor="#5D8FC8" />
        <stop offset="0.7" stopColor="#2E5E9A" />
        <stop offset="1" stopColor="#1B3560" />
      </radialGradient>
      <linearGradient id="spNight" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0.25" stopColor="#05070C" stopOpacity={0.95} />
        <stop offset="0.45" stopColor="#05070C" stopOpacity={0} />
      </linearGradient>
    </defs>
    <circle cx={640} cy={540} r={450} fill="url(#spEarth)" />
    <circle cx={640} cy={540} r={450} fill="url(#spNight)" />
  </svg>
);

const LINE1 = ["和", "那", "目", "中", "无", "人"];
const LINE2 = ["的", "神", "情"];
const T1 = [74.76, 75.16, 75.36, 76.16, 76.48, 76.76];
const T2 = [76.98, 77.14, 77.54];

const Lyric: React.FC<{ t: number }> = ({ t }) => {
  const fade = 1 - prog(t, 78.5, 0.25);
  if (fade <= 0) return null;
  const size = 100;
  const pitch = 113;
  // the first syllables were sung before the cut: they are there from the first frame
  const on1 = (i: number) => (T1[i] < 75.53 ? 1 : glyphOn(t, T1[i]));
  const on2 = (i: number) => glyphOn(t, T2[i]);
  const shadow: React.CSSProperties = { textShadow: "0 3px 14px rgba(0,0,0,0.35)" };
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: fade }}>
      <GlyphRow text={LINE1.join("")} x={722} y={424} size={size} pitch={pitch} shown={on1} style={shadow} />
      <GlyphRow text={LINE2.join("")} x={722 + 3 * pitch} y={544} size={size} pitch={pitch} shown={on2} style={shadow} />
    </div>
  );
};

/**
 * saucer recession, fitted to the original: width 700 px at 77.0 s, e-folding time 1/1.157 s (80 px at 78.85 s,
 * ~3800 px at the cut, when its near side fills the right two thirds of the frame).
 */
const saucerAt = (t: number) => {
  const e = Math.exp(-1.157 * (t - 77.0));
  const w = 700 * e;
  // before 77 s the hull sweeps in from the upper right so its near side fills the right of the frame at the cut
  const cx = t >= 77 ? 1190 + 260 * e : 1450 + 220 * (e - 1);
  const cy = t >= 77 ? 652 + 46 * e : 698 - 25 * (e - 1);
  return { cx, cy, w, r: lerp(-4, -14, clamp01((t - 75.5) / 2.5)) };
};

export const Space: React.FC<{ t: number }> = ({ t }) => {
  // the Earth drifts slowly up-right and grows a little (as in the original)
  const d = clamp01((t - 75.53) / 3.37);
  const es = lerp(1, 1.03, d);
  const sc = saucerAt(t);
  const s = sc.w / SAUCER_W;
  return (
    <Layer style={{ background: "#000", overflow: "hidden" }}>
      <Layer style={{ transformOrigin: "640px 540px", transform: `translate(${lerp(0, 34, d)}px, ${lerp(0, -40, d)}px) scale(${es})` }}>
        {/* shared painting (2752 x 1536, globe centre (1376, 770), r ~633) -> centre (640, 540), r ~450 */}
        {hasStatic(EARTH) ? (
          <Art src={EARTH} style={{ left: 640 - 1376 * ES, top: 540 - 770 * ES, width: 2752 * ES, height: 1536 * ES }} />
        ) : (
          <EarthStandIn />
        )}
      </Layer>
      <Lyric t={t} />
      <Art
        src={SAUCER}
        style={{
          left: sc.cx - (SAUCER_W * s) / 2,
          top: sc.cy - (SAUCER_H * s) / 2,
          width: SAUCER_W * s,
          height: SAUCER_H * s,
          transform: `rotate(${sc.r}deg)`,
          filter: "brightness(0.92) contrast(1.05)",
        }}
      />
      <Letterbox />
    </Layer>
  );
};
