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
type ManKey = "l" | "c" | "r" | "c_shake";
type ManArt = {
  src: string;
  w: number;
  h: number;
  /** mouth centre (sprite px) = the face's centre line */
  mouth: [number, number];
  skin: string;
  /** separately animated arm: polygon (sprite px) and its pivot (shoulder) */
  arm?: { poly: number[][]; pivot: [number, number] };
  /** the arm polygon's seam with the torso (pivot side): the body keeps a few px more there so no gap shows */
};
const MEN: Record<ManKey, ManArt> = {
  l: { src: "gen/story/man_l.webp", w: 705, h: 1385, mouth: [349, 257], skin: "#E9BFA0" },
  c: { src: "gen/story/man_c.webp", w: 704, h: 1371, mouth: [349, 257], skin: "#EDC6A6" },
  r: { src: "gen/story/man_r.webp", w: 704, h: 1385, mouth: [349, 270], skin: "#8A5B43" },
  // the middle man offering his right hand (a nano-banana-2 edit of the same painting): the whole arm, from the
  // shoulder seam to the fingertips, is a separate layer so it can rise into place
  c_shake: {
    src: "gen/story/man_c_shake.webp",
    w: 1162,
    h: 1371,
    mouth: [778, 255],
    skin: "#EDC6A6",
    arm: {
      pivot: [522, 430],
      poly: [
        [500, 425], [470, 518], [443, 550], [404, 655], [388, 685], [330, 713], [280, 719], [228, 727], [218, 717], [202, 701],
        [188, 675], [172, 650], [158, 641], [142, 650], [142, 670], [155, 695], [170, 717], [150, 735], [100, 750], [40, 770],
        [25, 783], [20, 810], [28, 835], [48, 851], [80, 859], [170, 855], [225, 861], [252, 875], [310, 863], [380, 848],
        [460, 832], [492, 817], [522, 777], [568, 673], [542, 525], [527, 425],
      ],
    },
  },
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

/**
 * One man: (x, y) = his face centre x and the top of his sprite (sprite y 0). Everything is laid out in sprite px
 * inside a box scaled by s. armRot (deg) rotates the separate arm layer about the shoulder (c_shake only).
 */
export const Man: React.FC<{ who: ManKey; x: number; y: number; s: number; mouth?: Mouth; armRot?: number; style?: React.CSSProperties }> = ({
  who,
  x,
  y,
  s,
  mouth = "none",
  armRot = 0,
  style,
}) => {
  const m = MEN[who];
  const left = x - m.mouth[0] * s;
  const box: React.CSSProperties = { left: 0, top: 0, width: m.w, height: m.h };
  const has = hasStatic(m.src);
  const armPath = m.arm ? `M${m.arm.poly.map(([a, b]) => `${a} ${b}`).join(" L")} Z` : "";
  // the body's hole is the arm polygon with its torso seam (points right of the elbow) pulled 5 px toward the arm, so
  // the body overlaps under the arm's anti-aliased edge (no hairline at the shoulder)
  const holePath = m.arm ? `M${m.arm.poly.map(([a, b]) => `${a >= 500 && b <= 700 ? a - 5 : a} ${b}`).join(" L")} Z` : "";
  const shade = `radial-gradient(ellipse 130px 150px at ${m.mouth[0]}px ${m.mouth[1] - 115}px, #000 45%, rgba(0,0,0,0) 100%)`;
  return (
    <div style={{ position: "absolute", left, top: y, width: m.w, height: m.h, transformOrigin: "0 0", transform: `scale(${s})`, ...style }}>
      {m.arm && has && Math.abs(armRot) > 0.01 ? (
        <>
          {/* body without the arm, then the arm on its own (rotating about the shoulder); settled = one plain image */}
          <Art src={m.src} style={{ ...box, clipPath: `path(evenodd, "M-10 -10 H${m.w + 10} V${m.h + 10} H-10 Z ${holePath}")` }} />
          {/* jacket fill under the shoulder joint, so the rotating arm never opens a gap there */}
          <svg width={m.w} height={m.h} style={{ position: "absolute", left: 0, top: 0 }}>
            <circle cx={m.arm.pivot[0]} cy={m.arm.pivot[1] + 22} r={26} fill="#2B2F42" />
            <path d={`M${m.arm.pivot[0] - 22} ${m.arm.pivot[1] - 9} H${m.arm.pivot[0] + 13} V${m.arm.pivot[1] + 40} H${m.arm.pivot[0] - 34} Z`} fill="#2B2F42" />
          </svg>
          <div
            style={{
              position: "absolute",
              ...box,
              transformOrigin: `${m.arm.pivot[0]}px ${m.arm.pivot[1]}px`,
              transform: `rotate(${armRot}deg)`,
            }}
          >
            <Art src={m.src} style={{ ...box, clipPath: `path("${armPath}")` }} />
          </div>
        </>
      ) : (
        <Art src={m.src} style={box} fallback="#1E2433" />
      )}
      {has ? (
        <svg width={m.w} height={m.h} style={{ position: "absolute", left: 0, top: 0 }}>
          <MouthShape kind={mouth} x={m.mouth[0]} y={m.mouth[1]} skin={m.skin} />
        </svg>
      ) : null}
      {/* faces in shadow (the original's men are featureless and back-lit): a darkened copy of the sprite, masked to
          the head, so the shade never spills past the silhouette */}
      {has ? (
        <Art
          src={m.src}
          style={{
            ...box,
            filter: "brightness(0.22) sepia(0.4) hue-rotate(-20deg)",
            opacity: 0.5,
            WebkitMaskImage: shade,
            maskImage: shade,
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
