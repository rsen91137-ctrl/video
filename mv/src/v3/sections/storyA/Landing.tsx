// 78.90-83.93: the landing. Letterboxed painterly meadow under a blue sky; at the cut our saucer drops into place
// from above (fast ease-out, measured on the original: rim 196 -> 540 px with tau ~0.25 s) and then hovers with a
// slow bob while the camera pushes in (1.0 -> 1.18, linear, about the honour guard; measured by registering the
// original's frames). The underside ring lights at 79.9, the tractor beam switches on at 81.4. The subtitles
// 这开天辟地的行径 (79.0) and 似曾相识 (81.45) are revealed bottom-first IN the world, between the meadow and the
// honour guard (the figures are a separate overlay cut from the same painting).
import React from "react";
import { AF, cue, easeOutCubic, lerp, prog } from "../../theme";
import { Art, GlyphRow, Layer, Letterbox } from "./common";

export const LANDING_START = 78.9;
const BG = "gen/story/landing.jpg";
const FG = "gen/story/landing_fg.webp";
const SAUCER = "gen/story/saucer.webp";
// painting placement (2752 x 1536 at 0.8): horizon ~654, honour guard 742-1000, SUVs ~840
const S = 0.8;
const BX = 960 - (2752 * S) / 2;
const BY = -260;
const FG_BOX = { x: 312, y: 1252, w: 2331 - 312, h: 1538 - 1252 };
/** overlay-local y (px) above which the figures stay behind the subtitle (screen y ~785) */
const FG_MASK = 785 - (BY + FG_BOX.y * S);
// saucer: 2649 x 909 at 0.4; its rim line is at y 505 and the hatch at (1325, 807) in its own px
const SS = 0.4;
const RIM = 500; // world y of the rim once it has landed
const SX = 960 - (2649 * SS) / 2;
const SY = RIM - 505 * SS;
const HATCH = { x: SX + 1325 * SS, y: SY + 807 * SS };
// camera: push-in about the honour guard
const CAM = { ox: 980, oy: 830 };

const Subtitle: React.FC<{ t: number; text: string; at: number; until?: number }> = ({ t, text, at, until = Infinity }) => {
  if (t < cue(at) || t >= cue(until)) return null;
  // bottom-first wipe over 5 anim frames, translucent until it is whole
  const q = easeOutCubic(prog(t, cue(at) - AF, 5 * AF));
  const o = lerp(0.55, 1, prog(t, cue(at) + 3 * AF, 3 * AF));
  const size = 112;
  const pitch = 128;
  const n = Array.from(text).length;
  const x0 = 960 - ((n - 1) * pitch + size) / 2;
  const y = 700;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: o, clipPath: `inset(${(y - 10 + (1 - q) * (size + 24)).toFixed(1)}px 0 0 0)` }}>
      <GlyphRow text={text} x={x0} y={y} size={size} pitch={pitch} style={{ textShadow: "0 4px 16px rgba(20,45,30,0.32)" }} />
    </div>
  );
};

/** warm ring under the hatch (79.9) and the tractor beam (81.4), both pulsing */
const Glow: React.FC<{ t: number }> = ({ t }) => {
  const ring = prog(t, 79.9, 0.25);
  if (ring <= 0) return null;
  const pulse = 0.75 + 0.15 * Math.sin(2 * Math.PI * 1.6 * (t - 79.9));
  const beam = prog(t, cue(81.4), 3 * AF);
  const flick = 0.85 + 0.15 * Math.sin(2 * Math.PI * 3.1 * (t - 81.4));
  return (
    <>
      {beam > 0 ? (
        <div
          style={{
            position: "absolute",
            left: HATCH.x - 230,
            top: HATCH.y,
            width: 460,
            height: 200,
            clipPath: "polygon(140px 0px, 320px 0px, 420px 200px, 40px 200px)",
            background:
              "linear-gradient(180deg, rgba(255,236,190,0.75), rgba(255,226,170,0.28) 75%, rgba(255,226,170,0.1)), repeating-linear-gradient(90deg, rgba(255,255,255,0.18) 0px, rgba(255,255,255,0.18) 6px, rgba(255,255,255,0) 6px, rgba(255,255,255,0) 22px)",
            opacity: beam * flick,
            mixBlendMode: "screen",
            filter: "blur(2px)",
          }}
        />
      ) : null}
      <div
        style={{
          position: "absolute",
          left: HATCH.x - 170,
          top: HATCH.y - 32,
          width: 340,
          height: 64,
          borderRadius: "50%",
          background: "radial-gradient(ellipse at center, rgba(255,246,220,1) 0%, rgba(255,214,140,0.85) 38%, rgba(255,170,80,0) 72%)",
          opacity: ring * pulse,
          mixBlendMode: "screen",
        }}
      />
    </>
  );
};

export const Landing: React.FC<{ t: number }> = ({ t }) => {
  const push = lerp(0.962, 1.135, prog(t, 78.9, 5.0));
  const drop = -344 * Math.exp(-Math.max(0, t - 78.9) / 0.25);
  const bob = 10 * Math.sin(2 * Math.PI * 0.25 * Math.max(0, t - 80.0)) - 25 * easeOutCubic(prog(t, 81.0, 2.9));
  return (
    <Layer style={{ background: "#7FB2E0", overflow: "hidden" }}>
      <Layer style={{ transformOrigin: `${CAM.ox}px ${CAM.oy}px`, transform: `scale(${push})` }}>
        <Layer>
          <Art src={BG} style={{ left: BX, top: BY, width: 2752 * S, height: 1536 * S }} fallback="#6E9C6A" />
          <Subtitle t={t} text="这无法无天的行径" at={79.0} until={81.38} />
          <Subtitle t={t} text="似曾相识" at={81.45} />
          {/* the honour guard stands in front of the subtitle's lower edge only (the painting below still shows them
              behind the glyphs), so the line stays readable */}
          <Art
            src={FG}
            style={{
              left: BX + FG_BOX.x * S,
              top: BY + FG_BOX.y * S,
              width: FG_BOX.w * S,
              height: FG_BOX.h * S,
              WebkitMaskImage: `linear-gradient(180deg, rgba(0,0,0,0) ${FG_MASK - 12}px, #000 ${FG_MASK}px)`,
              maskImage: `linear-gradient(180deg, rgba(0,0,0,0) ${FG_MASK - 12}px, #000 ${FG_MASK}px)`,
            }}
            fallback="transparent"
          />
        </Layer>
        <Layer style={{ transform: `translateY(${drop + bob}px)` }}>
          <Art src={SAUCER} style={{ left: SX, top: SY, width: 2649 * SS, height: 909 * SS }} fallback="#CFC6B8" />
          <Glow t={t} />
        </Layer>
      </Layer>
      <Letterbox />
    </Layer>
  );
};
