// Verse2 bedroom (song 19.90-24.2 s): flat lavender bed + pillow + nightstand drawn with soft darker-lavender lines
// (no black outlines), the girl sitting up in bed (pose bed_sit: sleepy -> wake), the wake jolt and the sigh puff.
// Coordinates are frame px at the end of the opening pan (the whole room is moved by the camera in Verse2.tsx).
import React from "react";
import { Puppet, type FaceKey } from "../../Puppet";
import { AF, BEAT, cue, type Syl } from "../../theme";
import { easeOut, ramp } from "./util";

// palette (harmonised with the sprite's lap blanket #BDA6D8 / #A383B8)
const LINE = "#7C6AA8";
const TOP = "#C9B9E2";
const TOP_SHADE = "#B7A5D6";
const PILLOW = "#E2D9F1";
const PILLOW_SHADE = "#CBBDE6";
const STAND_TOP = "#C6B6E0";
const STAND_FRONT = "#A895CC";
const STAND_SIDE = "#9886C0";

/** girl placement: face centre (sprite [1265, 460]) lands here at scale S */
export const GIRL = { x: 930, y: 470, s: 0.54 } as const;

const W = 3.5; // line width

export const BedSet: React.FC = () => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    {/* mattress top surface, receding toward the pillow end */}
    <path
      d="M250 990 L410 650 C 640 636 1180 640 1452 662 L1546 1030 Z"
      fill={TOP}
      stroke={LINE}
      strokeWidth={W}
      strokeLinejoin="round"
    />
    {/* soft fold shading on the sheet */}
    <path d="M410 650 C 520 700 560 820 470 990 L250 990 Z" fill={TOP_SHADE} />
    <path d="M1452 662 C 1380 760 1400 880 1546 1030 L1546 1030 Z" fill={TOP_SHADE} opacity={0.7} />
    {/* bed front (under the lap blanket, visible only at the corners) */}
    <path d="M250 990 L1546 1030 L1546 1200 L250 1200 Z" fill="#A08BC8" stroke={LINE} strokeWidth={W} strokeLinejoin="round" />
    {/* the pillow at the head end, behind her shoulders */}
    <path
      d="M600 668 C 590 610 640 586 720 586 L1190 590 C 1262 592 1292 618 1284 664 C 1278 704 1250 722 1180 722 L702 720 C 640 720 606 704 600 668 Z"
      fill={PILLOW}
      stroke={LINE}
      strokeWidth={W}
      strokeLinejoin="round"
    />
    <path d="M626 690 C 700 708 1100 712 1258 690 C 1240 714 1212 722 1180 722 L702 720 C 664 720 638 708 626 690 Z" fill={PILLOW_SHADE} />
    <path d="M760 604 C 800 618 830 624 870 622" fill="none" stroke={LINE} strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
    <path d="M1150 612 C 1180 622 1206 640 1214 660" fill="none" stroke={LINE} strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
    {/* nightstand on the right */}
    <path d="M1586 786 L1640 742 L1912 742 L1872 786 Z" fill={STAND_TOP} stroke={LINE} strokeWidth={W} strokeLinejoin="round" />
    <path d="M1872 786 L1912 742 L1912 1100 L1872 1100 Z" fill={STAND_SIDE} stroke={LINE} strokeWidth={W} strokeLinejoin="round" />
    <path d="M1586 786 L1872 786 L1872 1100 L1586 1100 Z" fill={STAND_FRONT} stroke={LINE} strokeWidth={W} strokeLinejoin="round" />
    <rect x={1614} y={820} width={230} height={118} rx={10} fill="none" stroke={LINE} strokeWidth={W} />
    <path d="M1700 876 L1758 876" stroke={LINE} strokeWidth={7} strokeLinecap="round" />
    <path d="M1614 968 L1844 968" stroke={LINE} strokeWidth={2.5} strokeLinecap="round" opacity={0.6} />
    {/* a small flat alarm clock on the nightstand (07:01, the phone's time) */}
    <g transform="translate(1826 676)">
      <circle cx={-30} cy={-6} r={12} fill="#E9E1F4" />
      <circle cx={30} cy={-6} r={12} fill="#E9E1F4" />
      <rect x={-48} y={-2} width={96} height={68} rx={22} fill="#F1ECF8" stroke={LINE} strokeWidth={3} />
      <path d="M-30 66 L-38 78 M30 66 L38 78" stroke={LINE} strokeWidth={4} strokeLinecap="round" />
      <rect x={-34} y={14} width={68} height={34} rx={8} fill="#B4E1E0" />
      <path d="M-22 31 L-10 31 M-4 31 L4 31 M10 31 L22 31" stroke="#596F71" strokeWidth={4} strokeLinecap="round" />
    </g>
  </svg>
);

/** small flat sigh puff that pops out on the wake beat and drifts left (tail points back at her) */
export const Puff: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  if (t < at - 1e-6 || t > at + 1.0) return null;
  const q = ramp(t, at - AF, at + 2 * AF, 0, 1);
  const s = q < 1 ? 0.6 + 0.5 * easeOut(q) : 1.1 - 0.1 * ramp(t, at + 2 * AF, at + 4 * AF);
  const dx = -70 * ramp(t, at, at + 0.9, 0, 1, easeOut);
  const dy = 18 * ramp(t, at, at + 0.9, 0, 1);
  const o = ramp(t, at + 0.45, at + 0.95, 0.92, 0);
  return (
    <svg
      width={180}
      height={120}
      viewBox="0 0 180 120"
      style={{
        position: "absolute",
        left: 470 + dx,
        top: 596 + dy,
        opacity: o,
        overflow: "visible",
        transformOrigin: "150px 60px",
        transform: `scale(${s.toFixed(3)})`,
      }}
    >
      <g fill="#E4DCF0">
        <circle cx={46} cy={66} r={30} />
        <circle cx={82} cy={50} r={36} />
        <circle cx={92} cy={82} r={24} />
        <path d="M108 52 L176 64 L110 86 Z" />
      </g>
    </svg>
  );
};

/** the girl in bed: sleepy sway + nod on the beat, lip-sync on 惺忪, wake (star eyes) with a jolt at 22.77 */
export const Girl: React.FC<{ t: number; syls: Syl[] }> = ({ t, syls }) => {
  const wakeAt = cue(22.77);
  const face: FaceKey[] = [
    { at: 0, rest: "sleepy", open: "sleepy_open", o: "sleepy_open" },
    { at: wakeAt, rest: "wake" },
  ];
  // sleepy: slow sway around the (off-screen) blanket bottom and a small nod on every other beat
  const sleepy = t < wakeAt ? 1 : 0;
  const sway = sleepy * 0.75 * Math.sin((2 * Math.PI * (t - 19.9)) / 2.4);
  const k = Math.floor((t - 0.13) / (2 * BEAT));
  const bt = 0.13 + k * 2 * BEAT;
  const dt = t - bt;
  const nod = sleepy * (dt < 2 * AF ? 1 : dt < 9 * AF ? 1 - easeOut((dt - 2 * AF) / (7 * AF)) : 0) * 5;
  // wake jolt: up 28 px for two anim frames, eased back over five
  const j = t - wakeAt;
  const jolt = j < 0 ? 0 : j < 2 * AF ? -28 : j < 7 * AF ? -28 * (1 - easeOut((j - 2 * AF) / (5 * AF))) : 0;
  const pivotX = GIRL.x;
  const pivotY = GIRL.y + (1734 - 460) * GIRL.s;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        transformOrigin: `${pivotX}px ${pivotY}px`,
        transform: `translateY(${(nod + jolt).toFixed(1)}px) rotate(${sway.toFixed(3)}deg)`,
      }}
    >
      <Puppet pose="bed_sit" t={t} pin="face" x={GIRL.x} y={GIRL.y} scale={GIRL.s} face={face} syls={syls} />
    </div>
  );
};
