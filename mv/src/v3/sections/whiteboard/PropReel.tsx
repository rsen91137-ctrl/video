// The three prop slots of part A. Props are flat vector cut-outs (public/gen/whiteboard/*.png, nano-banana-pro).
// They rise from behind an invisible line (y 965) into their slot and accumulate; later each slot works like a
// slot-machine reel: the old prop leaves upward through the top of the window (y 350) while the new one rises in.
// Coffee steam and gourd smoke are separate layers (<file>_puff.png) that breathe.
import React from "react";
import { Img, staticFile } from "remotion";
import { cue, easeInCubic, prog } from "../../theme";
import { A, LABEL_LEAD } from "./timing";

/** the reel window (props are clipped to it while they move): just under the label row, as the original */
const WIN_TOP = 350;
const WIN_BOT = 965;

type PropDef = {
  file: string;
  /** source size (px) */
  w: number;
  h: number;
  /** display height */
  dh: number;
  /** slot centre x (where the prop's main body is centred), settled bottom of the image box */
  cx: number;
  bottom: number;
  tilt: number;
  /** idle bob phase */
  phase: number;
  /** main body centre in the image (fractions): steam puffs, moons and tassels hang off to one side */
  ax: number;
  ay: number;
  /** steam/smoke puff drawn from <file>_puff.png (same canvas), breathing about this base point (fractions) */
  puff?: [number, number];
};

const P = (
  file: string,
  w: number,
  h: number,
  dh: number,
  cx: number,
  bottom: number,
  tilt: number,
  phase: number,
  ax: number,
  ay: number,
  puff?: [number, number],
): PropDef => ({ file, w, h, dh, cx, bottom, tilt, phase, ax, ay, puff });

/** slot centres measured on the original: 24 / 51.5 / 76.5 % of the width */
export const SET1: PropDef[] = [
  P("coffee.png", 550, 760, 600, 468, 963, 0, 0.0, 0.315, 0.66, [0.47, 0.32]), // 咖啡: cup "续命" with a steam puff
  P("clock.png", 577, 700, 480, 990, 944, -9, 0.37, 0.41, 0.6), // 熬夜: alarm clock at 3:00 under the moon
  P("prompt.png", 692, 620, 400, 1470, 905, 4, 0.71, 0.5, 0.45), // 提示词: chat bubble "你是一个…"
];
export const SET2: PropDef[] = [
  P("gourd.png", 503, 760, 600, 470, 958, 0, 0.18, 0.47, 0.68, [0.6, 0.27]), // 仙丹: gourd "长生" with pills and smoke
  P("sword.png", 338, 800, 560, 990, 937, -16, 0.55, 0.5, 0.55), // 修仙: flying sword on a cloud
  P("talisman.png", 408, 700, 500, 1470, 935, 5, 0.9, 0.395, 0.5), // 造物诗: calligraphy scroll
];

/** rise into the slot: quick ease-out (the original covers ~480 px in ~0.3 s, no overshoot; reel swaps are faster) */
const RISE = 0.32;
const RISE_SWAP = 0.22;
const EXIT = 0.24;
const riseEase = (q: number) => 1 - (1 - q) * (1 - q);

const PropImg: React.FC<{ def: PropDef; t: number; enter: number; exit: number; rise?: number }> = ({ def, t, enter, exit, rise = RISE }) => {
  if (t < enter || t >= exit + EXIT) return null;
  const dw = (def.w / def.h) * def.dh;
  const top0 = def.bottom - def.dh;
  // fully hidden below the window bottom at the start of the rise
  const below = WIN_BOT - top0 + 20;
  const above = def.bottom - WIN_TOP + 40;
  const qIn = prog(t, enter, rise);
  const qOut = prog(t, exit, EXIT);
  let dy = below * (1 - riseEase(qIn));
  dy -= above * easeInCubic(qOut);
  // idle: a slow float and a slight rock (the original's props drift by ~+-7 px)
  const bob = 7 * Math.sin(2 * Math.PI * (t / 2.1 + def.phase));
  const rock = 0.9 * Math.sin(2 * Math.PI * (t / 2.7 + def.phase * 1.7));
  const src = (f: string) => staticFile(`gen/whiteboard/${f}`);
  const fill: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" };
  // the puff breathes (the original's steam blob keeps changing shape)
  const breath = 1 + 0.03 * Math.sin(2 * Math.PI * (t / 0.85 + def.phase));
  const sway = 2.2 * Math.sin(2 * Math.PI * (t / 1.3 + def.phase * 0.6));
  return (
    <div
      style={{
        position: "absolute",
        left: def.cx - def.ax * dw,
        top: top0,
        width: dw,
        height: def.dh,
        transformOrigin: `${(def.ax * 100).toFixed(1)}% ${(def.ay * 100).toFixed(1)}%`,
        transform: `translateY(${(dy + bob).toFixed(1)}px) rotate(${(def.tilt + rock).toFixed(2)}deg)`,
      }}
    >
      {def.puff ? (
        <Img
          src={src(def.file.replace(".png", "_puff.png"))}
          style={{
            ...fill,
            transformOrigin: `${(def.puff[0] * 100).toFixed(1)}% ${(def.puff[1] * 100).toFixed(1)}%`,
            transform: `rotate(${sway.toFixed(2)}deg) scale(${breath.toFixed(4)})`,
          }}
        />
      ) : null}
      <Img src={src(def.file)} style={fill} />
    </div>
  );
};

export const PropReel: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, clipPath: `inset(${WIN_TOP}px 0px ${1080 - WIN_BOT}px 0px)` }}>
    {/* the rise starts with its label */}
    {SET1.map((d, k) => (
      <PropImg key={`a${k}`} def={d} t={t} enter={cue(A.sylIn[k] - LABEL_LEAD)} exit={cue(A.sylSwap[k] - 0.14)} />
    ))}
    {SET2.map((d, k) => (
      <PropImg key={`b${k}`} def={d} t={t} enter={cue(A.sylSwap[k])} exit={Infinity} rise={RISE_SWAP} />
    ))}
  </div>
);
