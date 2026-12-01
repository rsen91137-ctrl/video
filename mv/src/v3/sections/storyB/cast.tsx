// StoryB cast and backdrops: the blurred meadow, the three men in black (generated cel-shaded cut-outs with drawn
// mouths), the offered hand (generated navy-sleeve arm) and the pale haloed humanoids of meet 1.
import React from "react";
import { Art, hasStatic } from "../storyA/common";

// ---------------------------------------------------------------- meadow backdrop
export const FIELD = "gen/story/field.jpg";
const FIELD_W = 2752;
const FIELD_H = 1536;
/** painting y of the tree line on the horizon */
const FIELD_HORIZON = 900;

/** the meadow painting, scaled about its own centre and shifted, blurred and graded (teal, low contrast) */
export const Field: React.FC<{
  s?: number;
  /** image point (px) that lands on the frame centre */
  cx?: number;
  cy?: number;
  blur?: number;
  grade?: string;
  mirror?: boolean;
  /** light atmospheric haze over the (dark) tree line, and an overall low-contrast lift */
  haze?: number;
  lift?: number;
}> = ({
  s = 0.8,
  cx = 1376,
  cy = 768,
  blur = 18,
  grade = "saturate(1.1) brightness(1.12) hue-rotate(-8deg)",
  mirror,
  haze = 0.5,
  lift = 0.12,
}) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, overflow: "hidden" }}>
    <div
      style={{
        position: "absolute",
        left: -60,
        top: -60,
        width: 2040,
        height: 1200,
        filter: `blur(${blur}px) ${grade}`,
        transform: mirror ? "scaleX(-1)" : undefined,
      }}
    >
      <Art
        src={FIELD}
        style={{ left: 60 + 960 - cx * s, top: 60 + 540 - cy * s, width: FIELD_W * s, height: FIELD_H * s }}
        fallback="#6FA5A8"
      />
    </div>
    {/* haze over the horizon (screen y of the painting's tree line) + a cool lift toward the original's teal */}
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 540 + (FIELD_HORIZON - cy) * s - 220,
        width: 1920,
        height: 440,
        background: "linear-gradient(180deg, rgba(196,232,240,0), rgba(196,232,240,1) 50%, rgba(170,225,215,0))",
        opacity: haze,
      }}
    />
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, background: "linear-gradient(180deg, #CFEFFF, #9EE3D2)", opacity: lift, mixBlendMode: "screen" }} />
  </div>
);

// ---------------------------------------------------------------- men in black
type ManKey = "l" | "c" | "r";
const MEN: Record<ManKey, { src: string; w: number; h: number; mouth: [number, number]; skin: string }> = {
  l: { src: "gen/story/man_l.webp", w: 705, h: 1385, mouth: [349, 257], skin: "#E9BFA0" },
  c: { src: "gen/story/man_c.webp", w: 704, h: 1371, mouth: [349, 257], skin: "#EDC6A6" },
  r: { src: "gen/story/man_r.webp", w: 704, h: 1385, mouth: [349, 270], skin: "#8A5B43" },
};
export type Mouth = "none" | "o" | "smile";

const MouthShape: React.FC<{ kind: Mouth; x: number; y: number; skin: string }> = ({ kind, x, y, skin }) => {
  if (kind === "none") return null;
  if (kind === "o")
    return (
      <g>
        <ellipse cx={x} cy={y + 4} rx={30} ry={22} fill={skin} />
        <ellipse cx={x} cy={y + 6} rx={15} ry={19} fill="#3C2220" />
        <ellipse cx={x} cy={y + 15} rx={9} ry={7} fill="#B5545A" />
      </g>
    );
  return (
    <g>
      <ellipse cx={x} cy={y + 4} rx={36} ry={20} fill={skin} />
      <path d={`M${x - 26} ${y - 4} Q ${x} ${y + 2} ${x + 26} ${y - 4} Q ${x + 18} ${y + 24} ${x} ${y + 26} Q ${x - 18} ${y + 24} ${x - 26} ${y - 4} Z`} fill="#3C2220" />
      <path d={`M${x - 22} ${y - 2} Q ${x} ${y + 4} ${x + 22} ${y - 2} L ${x + 19} ${y + 5} Q ${x} ${y + 9} ${x - 19} ${y + 5} Z`} fill="#FFFFFF" />
      <ellipse cx={x} cy={y + 19} rx={11} ry={5} fill="#B5545A" />
    </g>
  );
};

/** one man: (x, y) = his face centre x and the top of his head */
export const Man: React.FC<{ who: ManKey; x: number; y: number; s: number; mouth?: Mouth; style?: React.CSSProperties }> = ({
  who,
  x,
  y,
  s,
  mouth = "none",
  style,
}) => {
  const m = MEN[who];
  const left = x - m.mouth[0] * s;
  return (
    <div style={{ position: "absolute", left, top: y, width: m.w * s, height: m.h * s, ...style }}>
      <Art src={m.src} style={{ left: 0, top: 0, width: m.w * s, height: m.h * s }} fallback="#1E2433" />
      {hasStatic(m.src) ? (
        <svg width={m.w * s} height={m.h * s} viewBox={`0 0 ${m.w} ${m.h}`} style={{ position: "absolute", left: 0, top: 0 }}>
          <MouthShape kind={mouth} x={m.mouth[0]} y={m.mouth[1]} skin={m.skin} />
        </svg>
      ) : null}
      {/* faces in shadow (the original's men are featureless and back-lit): a darkened copy of the sprite, masked to
          the head, so the shade never spills past the silhouette */}
      {hasStatic(m.src) ? (
        <Art
          src={m.src}
          style={{
            left: 0,
            top: 0,
            width: m.w * s,
            height: m.h * s,
            filter: "brightness(0.22) sepia(0.4) hue-rotate(-20deg)",
            opacity: 0.5,
            WebkitMaskImage: `radial-gradient(ellipse ${130 * s}px ${150 * s}px at ${m.mouth[0] * s}px ${(m.mouth[1] - 115) * s}px, #000 45%, rgba(0,0,0,0) 100%)`,
            maskImage: `radial-gradient(ellipse ${130 * s}px ${150 * s}px at ${m.mouth[0] * s}px ${(m.mouth[1] - 115) * s}px, #000 45%, rgba(0,0,0,0) 100%)`,
          }}
        />
      ) : null}
    </div>
  );
};

// ---------------------------------------------------------------- the offered hand (navy sleeve, white cuff)
export const ARM = "gen/story/arm.webp";
export const ARM_W = 2248;
export const ARM_H = 1430;
/** landmarks in arm.webp px */
export const ARM_PTS = { cuff: [1340, 688], thumb: [322, 358], tip: [33, 1129] } as const;

/**
 * The arm placed so that its cuff lands on (x, y), scaled and rotated about the cuff. The sleeve is extended past
 * the image's top/right edges with a flat navy band so it always runs off the frame.
 */
export const Arm: React.FC<{ x: number; y: number; s: number; rot: number; blur?: number; flipY?: boolean; opacity?: number; extend?: boolean }> = ({
  x,
  y,
  s,
  rot,
  blur = 0,
  flipY,
  opacity = 1,
  extend = true,
}) => {
  const [cx, cy] = ARM_PTS.cuff;
  return (
    <div
      style={{
        position: "absolute",
        left: x - cx,
        top: y - cy,
        width: ARM_W,
        height: ARM_H,
        transformOrigin: `${cx}px ${cy}px`,
        transform: `rotate(${rot}deg) scale(${s}) ${flipY ? "scaleY(-1)" : ""}`,
        filter: blur ? `blur(${blur / s}px)` : undefined,
        opacity,
      }}
    >
      {/* sleeve continuation beyond the painting's edges (same navy as the sleeve) */}
      {extend ? (
        <svg width={ARM_W} height={ARM_H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <path d="M1880 0 L4271 -1812 L4639 -1146 L2248 666 Z" fill="#2C3148" />
        </svg>
      ) : null}
      <Art src={ARM} style={{ left: 0, top: 0, width: ARM_W, height: ARM_H }} fallback="transparent" />
    </div>
  );
};
