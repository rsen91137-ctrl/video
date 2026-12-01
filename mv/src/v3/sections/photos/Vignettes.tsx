// The three living photos (flat pastel vector, no outlines, faceless grey silhouettes), 1264 x 848 image space.
// Art: google/nano-banana-pro vignettes split into layers by flat-colour segmentation (work/vpi/scripts/layers.py):
//  1 无中生有: a castle blooms out of a blank canvas while a family watches; sparkles twinkle.
//  2 呼风唤雨: a silhouette on a hill raises a hand; sun rays pulse on one side, rain pours on the other.
//  3 开天辟地: a child raises both arms; mountains rise out of the flat plain, the sea's waves roll, the cloud drifts.
// Small looping motion steps at 8 fps like the original's living photos.
import React from "react";
import { Img, staticFile } from "remotion";
import { LAYERS } from "./layers";
import { easeOut, hash, ramp } from "../verse2/util";

export const IMG_W = 1264;
export const IMG_H = 848;

type Box = { x: number; y: number; w: number; h: number };
const L = LAYERS as unknown as {
  p1: { canvas_top: number; sparkles: { x: number; y: number; r: number }[]; castle: Box };
  p2: { sun: [number, number, number]; rays: Box; rain_box: [number, number, number, number]; hand: [number, number]; figure: Box };
  p3: { horizon: number; mountains: Box; child: Box; cloud: Box; sun: Box; waves: Box };
};

const src = (f: string) => staticFile(`gen/photos/${f}`);
const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0 };
const step8 = (t: number) => Math.floor(t * 8) / 8;

const Layer: React.FC<{ file: string; box: Box; style?: React.CSSProperties }> = ({ file, box, style }) => (
  <Img src={src(file)} style={{ ...abs, left: box.x, top: box.y, width: box.w, height: box.h, ...style }} />
);

/** four-point sparkle */
const Spark: React.FC<{ x: number; y: number; r: number; s: number }> = ({ x, y, r, s }) =>
  s <= 0.02 ? null : (
    <path
      transform={`translate(${x} ${y}) scale(${(r * s).toFixed(2)})`}
      d="M0 -1 C 0.12 -0.24 0.24 -0.12 1 0 C 0.24 0.12 0.12 0.24 0 1 C -0.12 0.24 -0.24 0.12 -1 0 C -0.24 -0.12 -0.12 -0.24 0 -1 Z"
      fill="#FFFFFF"
    />
  );

// ------------------------------------------------------------------ 1 · 这无中生有的本领 (castle from a blank canvas)
export const Vignette1: React.FC<{ t: number; bloomAt: number }> = ({ t, bloomAt }) => {
  const c = L.p1.castle;
  // bloom: grows up out of the canvas top with one overshoot, towers first (scaleY leads scaleX)
  const q = ramp(t, bloomAt, bloomAt + 0.42, 0, 1);
  const sy = q <= 0 ? 0 : q < 0.7 ? 1.12 * easeOut(q / 0.7) : 1.12 - 0.12 * easeOut((q - 0.7) / 0.3);
  const sx = q <= 0 ? 0 : 0.72 + 0.28 * easeOut(Math.min(1, q * 1.3));
  const breathe = q >= 1 ? 1 + 0.012 * Math.sin(step8(t) * 2 * Math.PI * 0.7) : 1;
  const t8 = step8(t);
  return (
    <div style={{ ...abs, width: IMG_W, height: IMG_H }}>
      <Img src={src("p1_plate.png")} style={{ ...abs, width: IMG_W, height: IMG_H }} />
      {sy > 0 ? (
        <Layer
          file="p1_castle.png"
          box={c}
          style={{ transformOrigin: `${c.w / 2}px ${c.h}px`, transform: `scale(${(sx * breathe).toFixed(4)}, ${(sy * breathe).toFixed(4)})` }}
        />
      ) : null}
      <svg width={IMG_W} height={IMG_H} style={{ ...abs }}>
        {L.p1.sparkles.map((p, i) => {
          if (t < bloomAt + 0.2 + 0.05 * i) return null;
          // each sparkle twinkles on its own 8 fps cycle
          const ph = (t8 * 1.6 + hash(i + 3)) % 1;
          const s = 0.35 + 0.95 * Math.abs(Math.sin(Math.PI * ph));
          return <Spark key={i} x={p.x} y={p.y} r={p.r * 1.25} s={s} />;
        })}
        {/* a new spark pops near the castle top now and then */}
        {t >= bloomAt + 0.4 ? <Spark x={350 + 120 * hash(Math.floor(t8 * 1.25))} y={60 + 50 * hash(Math.floor(t8 * 1.25) + 9)} r={14} s={Math.sin(Math.PI * ((t8 * 1.25) % 1))} /> : null}
      </svg>
    </div>
  );
};

// ------------------------------------------------------------------ 2 · 和那呼风唤雨的神情 (sun on one side, rain on the other)
// rain area: below the lavender cloud, above the hill crest (sampled from the plate)
const HILL: [number, number][] = [
  [660, 571], [710, 560], [760, 554], [810, 551], [860, 551], [910, 556], [960, 564], [1010, 577], [1060, 593], [1110, 610],
  [1160, 635], [1210, 660], [1260, 685],
];
const RAIN_CLIP = `M668 236 L1236 236 L1236 ${HILL[HILL.length - 1][1]} ${HILL.slice()
  .reverse()
  .map(([x, y]) => `L${x} ${y}`)
  .join(" ")} Z`;
const RAIN_N = 34;

export const Vignette2: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const [sx, sy] = L.p2.sun;
  const t8 = step8(t);
  const pulse = 1 + 0.05 * Math.sin(t8 * 2 * Math.PI * 1.25);
  const sway = 3 * Math.sin(t8 * 2 * Math.PI * 0.5);
  const f = L.p2.figure;
  // the commanding figure lifts on every other beat (a little hop with the raised hand)
  const beat = ((t - t0) / 0.4) % 2;
  const lift = beat < 0.25 ? -5 : 0;
  const [hx, hy] = L.p2.hand;
  return (
    <div style={{ ...abs, width: IMG_W, height: IMG_H }}>
      <Img src={src("p2_plate.png")} style={{ ...abs, width: IMG_W, height: IMG_H }} />
      <Layer
        file="p2_rays.png"
        box={L.p2.rays}
        style={{ transformOrigin: `${sx - L.p2.rays.x}px ${sy - L.p2.rays.y}px`, transform: `rotate(${sway.toFixed(2)}deg) scale(${pulse.toFixed(4)})` }}
      />
      <svg width={IMG_W} height={IMG_H} style={{ ...abs }}>
        <defs>
          <clipPath id="p2rain">
            <path d={RAIN_CLIP} />
          </clipPath>
        </defs>
        <g clipPath="url(#p2rain)" stroke="#A0C0DC" strokeWidth={5} strokeLinecap="round">
          {Array.from({ length: RAIN_N }).map((_, i) => {
            const len = 50 + 70 * hash(i * 3.1);
            const speed = 820 + 260 * hash(i * 5.7);
            const x0 = 672 + 560 * hash(i * 1.3);
            const span = 480;
            const y = 230 + ((t8 * speed + span * hash(i * 9.1)) % span);
            return <line key={i} x1={x0} y1={y} x2={x0 - 0.14 * len} y2={y + len} />;
          })}
        </g>
        {/* rings pulse out of the raised hand (flat, no glow) */}
        {[0, 1].map((k) => {
          const u = (((t - t0) / 0.8 + k * 0.5) % 1 + 1) % 1;
          return <circle key={k} cx={hx} cy={hy} r={10 + 55 * u} fill="none" stroke="#FFFFFF" strokeWidth={5 * (1 - u)} opacity={0.9 * (1 - u)} />;
        })}
      </svg>
      <Layer file="p2_fig.png" box={f} style={{ transform: `translateY(${lift}px)` }} />
    </div>
  );
};

// ------------------------------------------------------------------ 3 · 这开天辟地的行径 (a world rising out of a flat plain)
export const Vignette3: React.FC<{ t: number; riseAt: number }> = ({ t, riseAt }) => {
  const P = L.p3;
  const t8 = step8(t);
  // mountains rise out of the ground (clipped at the horizon) with a small overshoot, then keep breathing upward
  const q = ramp(t, riseAt, riseAt + 0.75, 0, 1);
  const rise = q < 0.8 ? P.mountains.h * (1 - easeOut(q / 0.8)) * 1.05 - 8 * easeOut(q / 0.8) : -8 * (1 - easeOut((q - 0.8) / 0.2));
  const settle = q >= 1 ? 2.5 * Math.sin(t8 * 2 * Math.PI * 0.6) : 0;
  const hop = ((t - riseAt) / 0.4) % 1 < 0.3 && t > riseAt - 0.4 ? -9 : 0;
  const waveX = 10 * Math.sin(t8 * 2 * Math.PI * 0.55);
  const waveY = 3 * Math.sin(t8 * 2 * Math.PI * 1.1);
  const cloudX = 26 * ramp(t, riseAt - 0.6, riseAt + 3.4);
  const sunS = 1 + 0.045 * Math.sin(t8 * 2 * Math.PI * 0.9);
  return (
    <div style={{ ...abs, width: IMG_W, height: IMG_H }}>
      <Img src={src("p3_plate.png")} style={{ ...abs, width: IMG_W, height: IMG_H }} />
      <Layer file="p3_sun.png" box={P.sun} style={{ transform: `scale(${sunS.toFixed(4)})` }} />
      <Layer file="p3_cloud.png" box={P.cloud} style={{ transform: `translateX(${cloudX.toFixed(1)}px)` }} />
      <div style={{ ...abs, width: IMG_W, height: P.horizon + 1, overflow: "hidden" }}>
        <Layer file="p3_mountains.png" box={P.mountains} style={{ transform: `translateY(${(rise + settle).toFixed(1)}px)` }} />
      </div>
      <Layer file="p3_waves.png" box={P.waves} style={{ transform: `translate(${waveX.toFixed(1)}px, ${waveY.toFixed(1)}px)` }} />
      <Layer file="p3_child.png" box={P.child} style={{ transform: `translateY(${hop}px)` }} />
    </div>
  );
};
