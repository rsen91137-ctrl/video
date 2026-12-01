// 72.53-75.53: the HQ command room. Letterboxed; she stands behind the long table in the spotlight in front of the
// hologram wall, singing (lip-sync on pre2); the lyric 这无中生有 / 的本领 hangs IN the room behind her head; dark
// haloed creatures watch from the defocused foreground. One continuous dolly-out (each depth layer zooms at its own
// rate), 1-frame cyan scanline glitches on the hologram, and the lyric glitch-dissolves 75.1-75.5.
import React from "react";
import { Puppet, type FaceKey } from "../../Puppet";
import { SliceGlitch } from "../../type";
import { AF, clamp01, easeOutQuad, lerp, rand } from "../../theme";
import { Art, Cam, GlyphRow, Layer, Letterbox, hasStatic, sylsOf } from "./common";
import { FgCreature } from "./Creatures";

const PRE2 = sylsOf("pre2");
export const HQ_END = 75.53;
const T0 = 72.5; // first HQ anim time (display frame 2176)
const T1 = 75.4; // dolly-out settles

/** dolly progress 0..1 (ease-out quad, measured on the original: 1.8x -> 1x) */
const dolly = (t: number) => easeOutQuad(clamp01((t - T0) / (T1 - T0)));

// ---------------------------------------------------------------- room
const ROOM = "gen/shared/war_room.png";
// the shared painting (2752 x 1536) at 0.85: hologram screen x 328-1591 / y 201-770, table far edge at y 800
const RS = 0.85;
const RX = (1920 - 2752 * RS) / 2;
const RY = 800 - 1013 * RS;
/** the painting's long table (far edge 1031-1709 at y 1013, sides to the bottom corners), in painting px */
const TABLE_POLY = "polygon(1031px 1012px, 1709px 1012px, 2704px 1537px, 136px 1537px)";

const RoomArt: React.FC<{ table?: boolean }> = ({ table }) => (
  <Art
    src={ROOM}
    style={{
      left: RX,
      top: RY,
      width: 2752,
      height: 1536,
      transformOrigin: "0 0",
      transform: `scale(${RS})`,
      clipPath: table ? TABLE_POLY : undefined,
    }}
  />
);

/** stand-in room until the shared war room exists: dark teal wall, hologram frame, spotlight */
const RoomStandIn: React.FC = () => (
  <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
    <defs>
      <radialGradient id="hqWall" cx="50%" cy="40%" r="70%">
        <stop offset="0" stopColor="#3E7E86" />
        <stop offset="1" stopColor="#14303A" />
      </radialGradient>
    </defs>
    <rect width={1920} height={1080} fill="url(#hqWall)" />
    <rect x={250} y={130} width={1420} height={720} rx={60} fill="#4E9AA0" opacity={0.35} stroke="#9FE6E8" strokeWidth={4} />
  </svg>
);

/** spotlight cone from the top (over the room, under her) */
const Spot: React.FC<{ o: number }> = ({ o }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: 0,
      width: 1920,
      height: 1080,
      background: "linear-gradient(180deg, rgba(220,255,250,0.30), rgba(220,255,250,0.10) 70%, rgba(220,255,250,0))",
      clipPath: "polygon(800px 0px, 1120px 0px, 1330px 1080px, 590px 1080px)",
      filter: "blur(22px)",
      opacity: o,
      mixBlendMode: "screen",
    }}
  />
);

/** 1-frame cyan scanline streaks across the hologram */
const HOLO_GLITCH = [72.96, 73.63, 74.29, 74.92];
const HoloGlitch: React.FC<{ t: number }> = ({ t }) => {
  const k = HOLO_GLITCH.findIndex((g) => t >= g - 1e-6 && t < g + AF - 1e-6);
  if (k < 0) return null;
  return (
    <>
      {[0, 1, 2, 3].map((i) => {
        const y = 200 + rand(k * 31 + i * 7) * 560;
        const x = 260 + rand(k * 13 + i) * 600;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: 400 + rand(k + i * 3) * 700,
              height: 3 + Math.round(rand(k * 5 + i) * 4),
              background: "rgba(120,255,200,0.75)",
              boxShadow: "0 0 10px rgba(120,255,220,0.8)",
            }}
          />
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- table (in front of her)
const Table: React.FC = () => (
  <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    <defs>
      <linearGradient id="hqTableTop" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E7B387" />
        <stop offset="1" stopColor="#C98A5E" />
      </linearGradient>
      <radialGradient id="hqTableSpot" cx="50%" cy="20%" r="60%">
        <stop offset="0" stopColor="#FFE9D2" stopOpacity={0.55} />
        <stop offset="1" stopColor="#FFE9D2" stopOpacity={0} />
      </radialGradient>
    </defs>
    {/* top surface (far edge 860, near edge 960) and the dark front face */}
    <path d="M560 862 L1360 862 L1478 962 L442 962 Z" fill="url(#hqTableTop)" />
    <path d="M560 862 L1360 862 L1478 962 L442 962 Z" fill="url(#hqTableSpot)" />
    <path d="M560 862 L1360 862" stroke="#F3CDA6" strokeWidth={3} />
    <rect x={442} y={962} width={1036} height={140} fill="#7A4B34" />
  </svg>
);

// ---------------------------------------------------------------- lyric in the room
const LINE1 = "这独来独往";
const LINE2 = "的身影";
const Lyric: React.FC<{ t: number }> = ({ t }) => {
  if (t >= 75.5) return null;
  // stepped fade during the glitch-out (75.1-75.5)
  const steps = [1, 0.8, 0.55, 0.55, 0.3, 0.15, 0];
  const o = t < 75.1 ? 1 : steps[Math.min(steps.length - 1, Math.floor((t - 75.1) / (2 * AF)))];
  const size = 118;
  const pitch = 132;
  // opaque glyphs (the stroke would show the variable font's contour overlaps), translucency on the group
  const color = "#EEF9FF";
  const glow: React.CSSProperties = { textShadow: "0 0 18px rgba(170,240,255,0.45)", WebkitTextStroke: `2.6px ${color}` };
  return (
    <SliceGlitch t={t} at={75.1} dur={0.4} y0={120} y1={760} bands={9} amp={60} seed={7}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: 0.9 * o }}>
        <GlyphRow text={LINE1} x={0} y={0} size={size} pitch={pitch} color={color} style={glow} />
        <GlyphRow text={LINE2} x={0} y={146} size={size} pitch={pitch} color={color} style={glow} />
      </div>
    </SliceGlitch>
  );
};

// ---------------------------------------------------------------- her face
const FACE: FaceKey[] = [{ at: 0, rest: "serene", open: "sing_open", o: "sing_o" }];
const BLINKS = [72.6, 74.75, 75.2];

// ---------------------------------------------------------------- creatures (feet positions at the end of the dolly)
const CREATURES: { x: number; y: number; s: number; face: 1 | -1; tilt: number }[] = [
  { x: 130, y: 1180, s: 1.55, face: 1, tilt: 4 },
  { x: 450, y: 1150, s: 1.25, face: 1, tilt: 2 },
  { x: 1470, y: 1150, s: 1.25, face: -1, tilt: -2 },
  { x: 1790, y: 1180, s: 1.55, face: -1, tilt: -4 },
];

export const HQ: React.FC<{ t: number }> = ({ t }) => {
  const q = dolly(t);
  const sRoom = lerp(1.6, 1, q);
  const sText = lerp(1.74, 1, q);
  const sChar = lerp(1.8, 1, q);
  const sFg = lerp(1.95, 1, q);
  // text block: top-left of line 1 travels (60, 28) -> (565, 265) while it shrinks
  const tx = lerp(60, 565, q);
  const ty = lerp(28, 265, q);
  return (
    <Layer style={{ background: "#0E1E24", overflow: "hidden" }}>
      <Cam s={sRoom} ox={960} oy={560}>
        {hasStatic(ROOM) ? <RoomArt /> : <RoomStandIn />}
        <HoloGlitch t={t} />
      </Cam>
      <Layer style={{ transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${sText})` }}>
        <Lyric t={t} />
      </Layer>
      <Cam s={sChar} ox={960} oy={520}>
        <Puppet
          pose="full_front"
          t={t}
          pin="face"
          x={952}
          y={470}
          scale={0.37}
          face={FACE}
          syls={PRE2}
          blinks={BLINKS}
          shadow={{ kind: "soft", dx: 18, dy: 10, blur: 14, opacity: 0.25 }}
        />
      </Cam>
      {/* the spotlight falls on her too */}
      <Cam s={sChar} ox={960} oy={520}>
        <Spot o={hasStatic(ROOM) ? 0.4 : 0.9} />
      </Cam>
      <Cam s={sRoom} ox={960} oy={560}>
        {hasStatic(ROOM) ? <RoomArt table /> : <Table />}
      </Cam>
      <Cam s={sFg} ox={960} oy={560}>
        {CREATURES.map((c, i) => (
          <FgCreature key={i} x={c.x} y={c.y} scale={c.s} face={c.face} tilt={c.tilt} blur={lerp(14, 9, q)} />
        ))}
      </Cam>
      <Letterbox />
    </Layer>
  );
};
