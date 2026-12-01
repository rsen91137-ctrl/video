// 90.33-96.10: her point of view. A man's arm in a navy sleeve reaches in from the right and keeps offering a
// handshake while the letterbox slowly tightens (118 -> 172 px). At 94.63 the bars snap off (2 frames) and a stick
// swings in from the lower left with a 蟠桃 dangling on a string like a pendulum, right next to the offered hand.
import React from "react";
import { easeOutCubic, lerp, prog } from "../../theme";
import { Layer, Letterbox } from "../storyA/common";
import { Arm, Field } from "./cast";
import { DanglingPeach, Stick, pendulum } from "./props";

export const POV_START = 90.33;
export const BAIT_AT = 94.63;

/** cuff position of the offered arm: fast entry (90.33-91.2), then a slow creep toward her */
export const cuffAt = (t: number) => {
  const a = easeOutCubic(prog(t, POV_START, 0.87));
  const b = prog(t, 91.2, 3.4);
  const c = prog(t, 94.6, 1.5);
  return {
    x: lerp(2120, 1640, a) - 205 * b - 25 * c,
    y: lerp(740, 500, a) - 68 * b - 8 * c,
  };
};

export const Pov: React.FC<{ t: number }> = ({ t }) => {
  const cuff = cuffAt(t);
  // letterbox tightens, then snaps off on the bait beat (2 display frames)
  const lb = t < BAIT_AT ? lerp(118, 172, prog(t, POV_START, BAIT_AT - POV_START)) : 172 * (1 - prog(t, BAIT_AT, 2 / 30));
  // the stick swings in from the lower left (0.12 s), the string keeps swinging
  const sIn = easeOutCubic(prog(t, BAIT_AT, 0.14));
  const tip = { x: lerp(330, 768, sIn), y: lerp(760, 112, sIn) };
  const base = { x: lerp(-420, -40, sIn), y: lerp(1260, 840, sIn) };
  const swing = pendulum(t, BAIT_AT + 0.1, 15, 0.85, 0.42, Math.PI / 2) + (1 - sIn) * 22;
  return (
    <Layer style={{ background: "#8CC0C4", overflow: "hidden" }}>
      <Field s={1.25} cx={880} cy={972} blur={30} haze={0.6} lift={0.16} />
      <Arm x={cuff.x} y={cuff.y} s={0.38} rot={-23} />
      {t >= BAIT_AT ? (
        <>
          <DanglingPeach x={tip.x} y={tip.y} len={600} deg={swing} scale={0.95} />
          <Stick x0={base.x} y0={base.y} x1={tip.x} y1={tip.y} w={12} />
        </>
      ) : null}
      <Letterbox h={lb} />
    </Layer>
  );
};
