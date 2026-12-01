// 96.10-97.60: the punchline wide shot, no letterbox. She stands at the left (full_smug: 3/4, stick in one hand,
// the other at her chin, smug half-lidded smile) with the 蟠桃 still dangling from the stick tip; the three men in
// black stare with "o" mouths and an orange "??"; 96.17-96.6 a thought cloud fades in: a flat sunburst face with a
// ":3" mouth swatting at the peach. ChorusD slams over this shot from 97.17; it keeps running underneath to 97.60.
import React from "react";
import { POSES, Puppet, type FaceKey } from "../../Puppet";
import { AF, F, cue, easeOutCubic, prog } from "../../theme";
import { Layer } from "../storyA/common";
import { Field, Man } from "./cast";
import { DanglingPeach, Stick, SunDoodle, ThoughtCloud, pendulum } from "./props";

export const GAG_START = 96.1;

// her placement (face pin), shared by the sprite and the stick-tip anchor
const HER = { x: 390, y: 470, s: 0.6 };
const SMUG_FACE: FaceKey[] = [{ at: 0, rest: "smug" }];

/** screen position of the full_smug stick tip (manifest anchor), or a stand-in while the pose is missing */
const stickTip = () => {
  const m = POSES.full_smug;
  const tip = m?.anchors?.stick_tip as number[] | undefined;
  const fc = m?.anchors?.face_center;
  if (!m || !tip || !fc) return null;
  return { x: HER.x + (tip[0] - fc[0]) * HER.s, y: HER.y + (tip[1] - fc[1]) * HER.s };
};

const QQ: React.FC<{ t: number }> = ({ t }) => {
  const k = Math.floor((t - GAG_START) / (4 * AF)) % 2;
  const style: React.CSSProperties = {
    position: "absolute",
    fontFamily: F.latin,
    fontWeight: 900,
    fontSize: 84,
    lineHeight: 1,
    color: "#E8642C",
  };
  return (
    <>
      <div style={{ ...style, left: 1668, top: 596 + (k ? -4 : 0), transform: "rotate(-12deg)" }}>?</div>
      <div style={{ ...style, left: 1718, top: 618 + (k ? 0 : -4), fontSize: 70, transform: "rotate(10deg)" }}>?</div>
    </>
  );
};

export const Gag: React.FC<{ t: number }> = ({ t }) => {
  const tip = stickTip() ?? { x: 950, y: 356 };
  const swing = pendulum(t, GAG_START, 9, 0.85, 0.5, 0.6);
  const cloud = easeOutCubic(prog(t, cue(96.17), 0.43));
  return (
    <Layer style={{ background: "#9FC7D6", overflow: "hidden" }}>
      <Field s={1.0} cx={1250} cy={858} blur={14} haze={0.4} />
      {/* the thought cloud sits behind her and the men (as in the original) */}
      {cloud > 0 ? (
        <ThoughtCloud cx={1215} cy={262} rx={660} ry={390} dots={[[468, 148, 22], [412, 208, 13]]} opacity={cloud}>
          <SunDoodle t={t} t0={96.6} cx={1390} cy={360} R={180} topY={0} />
        </ThoughtCloud>
      ) : null}
      {/* the men in black, small, staring */}
      <Man who="l" x={1170} y={676} s={0.32} mouth="o" />
      <Man who="r" x={1600} y={656} s={0.32} mouth="o" />
      <Man who="c" x={1385} y={668} s={0.32} mouth="o" />
      <QQ t={t} />
      {/* her (the stick is part of the sprite) */}
      {POSES.full_smug ? null : <Stick x0={640} y0={700} x1={tip.x} y1={tip.y} w={9} />}
      <Puppet pose="full_smug" t={t} pin="face" x={HER.x} y={HER.y} scale={HER.s} face={SMUG_FACE} blinks={[96.9]} />
      <DanglingPeach x={tip.x} y={tip.y} len={300} deg={swing} scale={0.62} />
    </Layer>
  );
};
