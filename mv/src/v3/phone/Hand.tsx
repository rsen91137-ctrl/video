// Big flat cream hand (no outline, crisp flat cel shading: one shadow tone, no blur) that slides in along the bottom and grips the phone.
// Shapes are drawn in frame coordinates for the final grip pose; the slide is a translate.
import React from "react";
import { AbsoluteFill } from "remotion";
import { BlurDef, blurOn } from "./Phone";
import { PC, STEP, easeInOut, easeOut, ramp, table } from "./style";

// Fingertips stick out past the phone's right edge (x~1288), stacked on the lower half of the phone.
const FINGERS = [
  { cy: 727, th: 96, tip: 1388 },
  { cy: 824, th: 100, tip: 1447 },
  { cy: 921, th: 98, tip: 1428 },
  { cy: 1014, th: 92, tip: 1362 },
] as const;
const KNUCKLE_X = 1040;

// forearm + back of the hand; the wrist runs off the left edge
const PALM =
  "M -2600 1500 L -2600 796 C -1500 791 -400 782 120 774 C 330 770 470 752 585 722 " +
  "C 720 690 900 668 1060 664 C 1120 662 1165 668 1192 686 C 1214 706 1222 742 1222 782 L 1222 1500 Z";

// broad mitten-like thumb, drawn pointing up from its root, then rolled towards the screen
const THUMB_ROOT = { x: 728, y: 772 };
const THUMB =
  "M -120 70 C -126 -30 -112 -142 -72 -206 C -52 -264 52 -270 72 -206 C 98 -142 112 -40 114 70 Z";

/** horizontal slide offset (px), measured from the original's fingertip positions 19.13-19.63 s */
const SLIDE: ReadonlyArray<readonly [number, number]> = [
  [19.1, -1750],
  [19.135, -1480],
  [19.167, -1150],
  [19.333, -650],
  [19.4, -450],
  [19.433, -300],
  [19.467, -205],
  [19.5, -132],
  [19.533, -72],
  [19.567, -28],
  [19.6, -5],
  [19.633, 0],
];

export const HAND_IN = 19.1;

export const Hand: React.FC<{ t: number }> = ({ t }) => {
  if (t < HAND_IN) return null;
  const ox = table(t, SLIDE);
  const oy = ramp(t, 19.15, 19.55, 22, 0, easeOut);
  const speed = Math.abs(ox - table(t - STEP, SLIDE)); // px per animation step
  // directional blur only while it slides in (the yank blur is applied to the phone group by PhoneScene)
  const mb = t < 19.4 ? Math.min(12, speed * 0.055) : 0;
  const g = ramp(t, 19.44, 19.56, 0, 1, easeInOut); // 0 = reaching, 1 = gripping
  const thumbRoll = 10 + 22 * g;
  const ext = 24 * (1 - g);
  const thumbT = `translate(${THUMB_ROOT.x} ${THUMB_ROOT.y}) rotate(${thumbRoll.toFixed(2)})`;
  const fingers = FINGERS.map((f, i) => (
    <rect key={i} x={KNUCKLE_X} y={f.cy - f.th / 2 + 3} width={f.tip + ext - KNUCKLE_X} height={f.th - 6} rx={f.th * 0.42} />
  ));
  const on = blurOn(mb, 0);
  return (
    <>
      {on ? <BlurDef id="hand-mb" sx={mb} sy={0} /> : null}
      <AbsoluteFill style={{ filter: on ? "url(#hand-mb)" : undefined }}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <defs>
            <clipPath id="hand-body">
              <path d={PALM} />
              {fingers}
            </clipPath>
            <clipPath id="hand-thumb">
              <path d={THUMB} transform={thumbT} />
            </clipPath>
          </defs>
          <g transform={`translate(${ox.toFixed(1)} ${oy.toFixed(1)})`}>
            <g fill={PC.hand}>
              <path d={PALM} />
              {fingers}
            </g>
            {/* one flat shadow tone, crisp: finger undersides, separations, wrist */}
            <g clipPath="url(#hand-body)" fill={PC.handShade}>
              {FINGERS.map((f, i) => (
                <rect key={i} x={KNUCKLE_X + 90} y={f.cy + f.th / 2 - 21} width={f.tip + ext - KNUCKLE_X - 118} height={18} rx={9} />
              ))}
              <ellipse cx={300} cy={1112} rx={1100} ry={66} />
            </g>
            <path d={THUMB} transform={thumbT} fill={PC.hand} />
            <g clipPath="url(#hand-thumb)" fill={PC.handShade}>
              <path d="M 62 -150 C 98 -118 124 -40 132 80 L 84 80 C 80 -20 74 -90 46 -150 Z" transform={thumbT} />
            </g>
          </g>
        </svg>
      </AbsoluteFill>
    </>
  );
};
