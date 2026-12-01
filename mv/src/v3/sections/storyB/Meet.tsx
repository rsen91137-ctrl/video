// StoryB meet shots (chorus C is sung underneath; no lyric text), letterboxed, all on the blurred meadow:
//   meet 1 (83.93-85.53): hazy bloom clears while the camera tilts up her (3/4, facing right) to her face; two pale
//                         haloed humanoids stand beside her, defocused.
//   meet 2 (85.53-87.73): over her shoulder (back of her head, heavily blurred) at three men in black; at 86.7 the
//                         middle one smiles and raises his hand for a handshake.
//   meet 3 (87.73-90.33): her reaction, frontal mid-shot (surprised, eye darts, blink) while a huge defocused hand
//                         hovers in the right foreground and slowly withdraws.
import React from "react";
import { Observer } from "../../Observers";
import { Puppet, type FaceKey } from "../../Puppet";
import { AF, cue, easeInOutQuad, easeOutCubic, lerp, prog } from "../../theme";
import { Layer, Letterbox } from "../storyA/common";
import { Arm, Field, Man } from "./cast";

export const MEET2_START = 85.53;
export const MEET3_START = 87.73;

// ---------------------------------------------------------------- meet 1
const M1_FACE: FaceKey[] = [{ at: 0, rest: "serene" }];

export const Meet1: React.FC<{ t: number }> = ({ t }) => {
  const t0 = 83.93;
  // tilt up from her legs to her face: the picture moves down 190 px (0.6 s, ease-out)
  const tilt = -190 * (1 - easeOutCubic(prog(t, t0, 0.6)));
  const haze = 0.38 * (1 - prog(t, t0, 0.5));
  const bloom = lerp(1.15, 1, prog(t, t0, 0.5));
  const x = 540;
  return (
    <Layer style={{ background: "#9FC9CC", overflow: "hidden" }}>
      <Layer style={{ filter: `brightness(${bloom.toFixed(3)})` }}>
        <Layer style={{ transform: `translateY(${tilt}px)` }}>
          <Field s={1.25} cx={1300} cy={1036} blur={24} grade="saturate(1.05) brightness(1.14) hue-rotate(-10deg)" lift={0.18} />
          {/* the pale humanoids (our haloed primitive humans), slightly defocused */}
          <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, filter: "blur(8px)" }}>
            <Observer x={1050} y={925} scale={1.22} fill="#B4C2CB" shadow="#93A3B0" shadowOffset={[-16, 8]} halo />
          </div>
          <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, filter: "blur(5px)" }}>
            <Observer x={900} y={985} scale={1.5} fill="#C6D2D9" shadow="#9DABB8" shadowOffset={[-18, 9]} halo />
          </div>
          {/* her, 3/4 view facing right (full_front mirrored about her face) */}
          <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: `${x}px 0px`, transform: "scaleX(-1)" }}>
            <Puppet pose="full_front" t={t} pin="eyes" x={x} y={380} scale={0.52} face={M1_FACE} blinks={[84.95]} />
          </div>
        </Layer>
        {/* white-cyan haze that clears */}
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, background: "radial-gradient(ellipse at 40% 45%, #E8FFFF, #8FE6EE)", opacity: haze }} />
      </Layer>
      <Letterbox />
    </Layer>
  );
};

// ---------------------------------------------------------------- meet 2
const BACK_FACE: FaceKey[] = [{ at: 0, rest: "back" }];

export const Meet2: React.FC<{ t: number }> = ({ t }) => {
  const smile = t >= cue(86.7);
  // the middle man's hand rises for a handshake (10 anim frames, ease-out)
  const hq = easeOutCubic(prog(t, cue(86.7), 10 * AF));
  const drift = 6 * Math.sin(2 * Math.PI * 0.3 * (t - MEET2_START));
  return (
    <Layer style={{ background: "#8DB9B8", overflow: "hidden" }}>
      <Field s={1.25} cx={1150} cy={1076} blur={26} />
      <Man who="r" x={1810} y={146} s={0.7} />
      <Man who="l" x={620} y={160} s={0.7} />
      <Man who="c" x={1205} y={152} s={0.7} mouth={smile ? "smile" : "none"} />
      {hq > 0 ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, clipPath: "polygon(0 0, 1920px 0, 1920px 1080px, 0 1080px)" }}>
          <Arm x={lerp(1140, 1112, hq)} y={lerp(960, 850, hq)} s={0.13} rot={lerp(-48, -26, hq)} extend={false} />
        </div>
      ) : null}
      {/* the back of her head, over the shoulder, heavily defocused */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, filter: "blur(14px)", transform: `translateX(${drift}px)` }}>
        <Puppet pose="back_bust" t={t} pin="face" x={240} y={480} scale={0.62} face={BACK_FACE} />
      </div>
      <Letterbox />
    </Layer>
  );
};

// ---------------------------------------------------------------- meet 3
const M3_FACE: FaceKey[] = [
  { at: 0, rest: "surprised" },
  { at: cue(88.5), rest: "look_r" },
  { at: cue(88.85), rest: "look_l" },
  { at: cue(89.25), rest: "look_r" },
  { at: cue(89.9), rest: "serene" },
];

export const Meet3: React.FC<{ t: number }> = ({ t }) => {
  const t0 = MEET3_START;
  // the big defocused hand hovers, then withdraws right (88.5-90.3)
  const out = easeInOutQuad(prog(t, 88.5, 1.8));
  const sway = 1.2 * Math.sin(2 * Math.PI * 0.35 * (t - t0));
  return (
    <Layer style={{ background: "#9CC6E0", overflow: "hidden" }}>
      <Field s={1.25} cx={1000} cy={884} blur={22} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "560px 1400px", transform: `rotate(${sway}deg)` }}>
        <Puppet pose="full_front" t={t} pin="eyes" x={560} y={430} scale={0.62} face={M3_FACE} blinks={[cue(89.1)]} />
      </div>
      {/* the offered hand turned fingers-up (flipped), coming in from the lower right */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, filter: "brightness(1.18) saturate(0.75)" }}>
        <Arm x={lerp(1700, 1900, out)} y={lerp(1150, 1185, out)} s={0.8} rot={45} flipY blur={28} opacity={0.97} />
      </div>
      <Letterbox />
    </Layer>
  );
};
