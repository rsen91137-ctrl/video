// Photos pile parts: the white-bordered snapshots (thrown in from the right, landing in a pile), the translucent
// ghost frame behind them, the salmon string that draws on and binds the pile, and the lyric column.
import React from "react";
import { AF } from "../../theme";
import { PopColumn } from "../idle/IdleParts";
import { easeOut, ramp, table } from "../verse2/util";
import { IMG_H, IMG_W } from "./Vignettes";

// snapshot geometry (measured on the original: ~980 x 680 incl. the white border, inner window ~830 x 566)
export const PH = { w: 978, h: 682, bl: 72, bt: 54, br: 76, bb: 62 } as const;
const INNER_W = PH.w - PH.bl - PH.br;
const INNER_H = PH.h - PH.bt - PH.bb;
const COVER = Math.max(INNER_W / IMG_W, INNER_H / IMG_H);

/** horizontal offset (px) still to travel after a throw starts, from the original's photo 2 (29.6 s) */
const THROW: ReadonlyArray<readonly [number, number]> = [
  [-0.04, 1760], [0.0, 1330], [0.033, 1060], [0.067, 900], [0.1, 735], [0.133, 610], [0.167, 520], [0.2, 450],
  [0.233, 390], [0.267, 330], [0.333, 245], [0.4, 175], [0.533, 82], [0.667, 30], [0.8, 8], [1.0, 0],
];

export type PhotoSpec = { at: number; x: number; y: number; rot: number };

export const Snapshot: React.FC<{ t: number; spec: PhotoSpec; children: React.ReactNode }> = ({ t, spec, children }) => {
  if (t < spec.at - 0.04) return null;
  const off = table(t - spec.at, THROW);
  // flat while flying, rotating into its resting tilt as it lands
  const rot = spec.rot * (1 - Math.min(1, off / 1330)) + 1.5 * Math.min(1, off / 1330);
  return (
    <div
      style={{
        position: "absolute",
        left: spec.x + off - PH.w / 2,
        top: spec.y - PH.h / 2,
        width: PH.w,
        height: PH.h,
        background: "#FFFFFF",
        transform: `rotate(${rot.toFixed(3)}deg)`,
        boxShadow: "0 10px 24px rgba(0,0,0,0.15)",
      }}
    >
      <div style={{ position: "absolute", left: PH.bl, top: PH.bt, width: INNER_W, height: INNER_H, overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            left: (INNER_W - IMG_W * COVER) / 2,
            top: (INNER_H - IMG_H * COVER) / 2,
            width: IMG_W,
            height: IMG_H,
            transformOrigin: "0 0",
            transform: `scale(${COVER.toFixed(5)})`,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

/** the empty translucent frame behind the pile (thrown in with photo 1, rests at the top right, tilted +20 deg) */
export const GhostFrame: React.FC<{ t: number }> = ({ t }) => {
  const a = 27.03;
  if (t < a) return null;
  const off = 676 * Math.exp(-(t - 27.07) / 0.37);
  const o = ramp(t, a, a + 0.12, 0, 1);
  return (
    <div
      style={{
        position: "absolute",
        left: 1092 + off - 395,
        top: 398 - 255,
        width: 790,
        height: 510,
        boxSizing: "border-box",
        borderStyle: "solid",
        borderColor: "rgba(255,255,255,0.38)",
        borderWidth: "52px 58px 60px 56px",
        background: "rgba(183,193,186,0.5)",
        backgroundClip: "padding-box",
        opacity: o,
        transform: "rotate(20.4deg)",
      }}
    />
  );
};

/** the salmon string: two strands from the top edge sweep down to a knot at the pile's corner, one leaves left */
const STRANDS = [
  "M640 -12 C 600 90 520 210 418 316",
  "M1184 -12 C 1080 130 860 270 640 300 C 540 312 470 318 418 318",
  "M1096 -12 C 990 150 800 262 600 296 C 520 308 466 316 418 320",
  "M418 318 C 330 400 190 520 -14 690",
];

export const RedString: React.FC<{ t: number }> = ({ t }) => {
  const a = 27.35;
  if (t < a) return null;
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      {STRANDS.map((d, i) => {
        const p = ramp(t, a + 0.06 * i, a + 0.42 + 0.06 * i, 0, 1, easeOut);
        const o = ramp(t, a + 0.06 * i, a + 0.06 * i + 3 * AF, 0, 1);
        return (
          <path
            key={i}
            d={d}
            pathLength={1}
            fill="none"
            stroke="#E8636B"
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={`${p.toFixed(4)} 2`}
            opacity={o}
          />
        );
      })}
      {t >= a + 0.3 ? (
        <g opacity={ramp(t, a + 0.3, a + 0.3 + 2 * AF, 0, 1)}>
          <circle cx={418} cy={318} r={24} fill="#E8636B" />
          <circle cx={411} cy={311} r={12} fill="#F29096" />
        </g>
      ) : null}
    </svg>
  );
};

/** one tight lyric column at x ~1552 (whole line at once, short fade) */
export const PhotoLyric: React.FC<{ t: number; text: string; inAt: number; outAt: number }> = ({ t, text, inAt, outAt }) => {
  if (t < inAt || t > outAt + 0.2) return null;
  const o = ramp(t, inAt, inAt + 0.1, 0, 1) * ramp(t, outAt, outAt + 0.1, 1, 0);
  return <PopColumn text={text} cx={1552} top={192} size={82} pitch={86} opacity={o} strokeK={0.055} />;
};
