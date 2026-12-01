// Vintage film transition (song 115.35-116.03): overexposed flash, sepia-tinted room with the laser, a white
// film burn, bleached frames with light leaks, a sprocket film strip sliding past with a jagged burn edge, and
// the Earth inside a brown scratched film frame, then a hard cut to the clean Earth.
import React from "react";
import { AF, rand } from "../../theme";

const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0 };

/** vertical scratches + dust specks, re-drawn every anim frame */
export const Scratches: React.FC<{ t: number; n?: number; light?: boolean; opacity?: number }> = ({ t, n = 5, light, opacity = 0.7 }) => {
  const f = Math.floor(t / AF);
  return (
    <svg width={1920} height={1080} style={{ ...abs, opacity }}>
      {Array.from({ length: n }).map((_, i) => {
        const x = rand(f * 13.1 + i * 7.7) * 1920;
        const w = 1 + rand(f + i * 3.3) * 2.2;
        const wob = (rand(f * 2 + i) - 0.5) * 10;
        const col = light || rand(i * 5 + f) > 0.5 ? "rgba(250,245,235,0.65)" : "rgba(40,28,22,0.55)";
        return <path key={i} d={`M${x} -10 Q ${x + wob} 540 ${x - wob * 0.6} 1090`} stroke={col} strokeWidth={w} fill="none" />;
      })}
      {Array.from({ length: 26 }).map((_, i) => {
        const x = rand(f * 3.7 + i * 1.31) * 1920;
        const y = rand(f * 5.9 + i * 2.17) * 1080;
        const r = 1 + rand(f + i * 9.1) * 3.2;
        return <ellipse key={`d${i}`} cx={x} cy={y} rx={r} ry={r * (0.5 + rand(i + f * 2))} fill={rand(i * 3 + f) > 0.35 ? "rgba(25,18,14,0.7)" : "rgba(255,250,240,0.7)"} />;
      })}
    </svg>
  );
};

/** white wavy vertical burn band */
export const BurnBand: React.FC<{ x: number }> = ({ x }) => {
  const pts: string[] = [];
  for (let y = -20; y <= 1100; y += 40) pts.push(`${x + Math.sin(y / 140) * 70 + Math.sin(y / 37) * 6},${y}`);
  const back: string[] = [];
  for (let y = 1100; y >= -20; y -= 40) back.push(`${x + 95 + Math.sin(y / 140 + 0.4) * 70 + Math.sin(y / 29) * 7},${y}`);
  return (
    <svg width={1920} height={1080} style={{ ...abs }}>
      <polygon points={[...pts, ...back].join(" ")} fill="#F4EEE2" style={{ filter: "blur(2px)" }} />
    </svg>
  );
};

/** brown film strip with sprocket holes and a jagged white burn edge, sliding up */
export const FilmStrip: React.FC<{ x: number; w: number; scroll: number; blur?: number }> = ({ x, w, scroll, blur = 6 }) => {
  const holes: React.ReactNode[] = [];
  const pitch = 150;
  for (let k = -2; k < 10; k++) {
    const y = ((k * pitch - scroll) % (pitch * 9)) + pitch;
    holes.push(<rect key={k} x={x + 40} y={y} width={w * 0.38} height={70} rx={10} fill="#F6EFE4" />);
  }
  const edge: string[] = [];
  for (let y = -20; y <= 1100; y += 18) edge.push(`${x + w + 40 + rand(y * 0.37) * 34 + Math.sin(y / 90) * 18},${y}`);
  return (
    <svg width={1920} height={1080} style={{ ...abs, filter: `blur(${blur}px)` }}>
      <rect x={x} y={-20} width={w} height={1120} fill="#6E5140" />
      <rect x={x + w} y={-20} width={60} height={1120} fill="#86644E" />
      {holes}
      <polygon points={[`${x + w + 20},-20`, ...edge, `${x + w + 20},1100`, `${x + w + 320},1100`, `${x + w + 320},-20`].join(" ")} fill="#F2ECE2" />
    </svg>
  );
};

/** pink / purple light leaks */
export const LightLeak: React.FC<{ strength?: number }> = ({ strength = 1 }) => (
  <div
    style={{
      ...abs,
      width: 1920,
      height: 1080,
      opacity: strength,
      background:
        "radial-gradient(ellipse 45% 30% at 22% 100%, rgba(236,120,170,0.75) 0%, rgba(236,120,170,0) 100%), radial-gradient(ellipse 40% 26% at 85% 96%, rgba(150,110,220,0.6) 0%, rgba(150,110,220,0) 100%)",
      mixBlendMode: "multiply",
    }}
  />
);

/** brown sepia wash + vignette (the Earth inside the old film frame) */
export const SepiaFrame: React.FC = () => (
  <>
    <div style={{ ...abs, width: 1920, height: 1080, background: "#9A6A55", mixBlendMode: "multiply", opacity: 0.7 }} />
    <div style={{ ...abs, width: 1920, height: 1080, background: "#7A4A3A", mixBlendMode: "screen", opacity: 0.45 }} />
    <div style={{ ...abs, width: 1920, height: 1080, background: "radial-gradient(ellipse 62% 66% at 50% 50%, rgba(0,0,0,0) 50%, rgba(40,20,14,0.6) 100%)" }} />
  </>
);
