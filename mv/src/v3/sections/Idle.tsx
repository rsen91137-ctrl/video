// Idle (song 36.00-38.83 s): dark-teal front idle (full_front framed as a bust, head ~400 px), puzzled pout with
// mouth shapes on 似曾相识 / 难道说, the 似曾相识 column and the whispered 难道说··, a silent tension beat from 37.85,
// then at 38.27 the amber flash: giant pale 哦 behind her, realize face, flat bulb. Hard cut to the chorus at 38.83.
import React from "react";
import { AbsoluteFill, interpolateColors } from "remotion";
import { Puppet, type FaceKey } from "../Puppet";
import { AF, cue, sf, useSongTime, type Syl } from "../theme";
import { Bulb, IdleLyrics, OhGlyph } from "./idle/IdleParts";
import { PRE1B } from "./verse2/lyrics";
import { easeOut, ramp } from "./verse2/util";

export const SECTION = { start: 36.0, end: 38.83 };

// The original's mouth runs ㅅ -> ~ -> small o through the line: small o on the closed syllables, open on the a's.
const MOUTH_SYLS: Syl[] = PRE1B.map((s) => ({ ...s, vowel: s.vowel === "a" ? "a" : "o" }));

const FACE: FaceKey[] = [
  { at: 0, rest: "puzzled", open: "sing_open", o: "sing_o", keepEyes: true },
  { at: cue(38.4), rest: "realize" },
];

// bust framing: head (hair top to chin) ~400 px, centred on x = 960, hair top at y ~190
const SCALE = 0.87;
const FACE_X = 935 - (893 - 880) * SCALE; // nose line just left of centre: the hair flower weighs the right side
const FACE_Y = 186 + (440 - 50) * SCALE;

export const Idle: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  const flash = cue(38.27);
  const bg =
    t < flash - AF + 0.001
      ? interpolateColors(t, [36.0, 36.4], ["#2D6E6F", "#286567"])
      : interpolateColors(t, [flash - AF + 0.001, flash, flash + 2 * AF, flash + 3 * AF], ["#286567", "#717D44", "#B79311", "#FDAA00"]);
  // idle sway (Live2D-like): a slow lean around a low pivot plus a small drift; tiny push-in on the flash
  const sway = 0.7 * Math.sin((2 * Math.PI * (t - 36.0)) / 3.3);
  const drift = 5 * Math.sin((2 * Math.PI * (t - 36.0)) / 4.1 + 0.6);
  const push = 1 + 0.035 * ramp(t, flash, flash + 0.45, 0, 1, easeOut);
  return (
    <AbsoluteFill style={{ background: bg, overflow: "hidden" }}>
      <OhGlyph t={t} />
      <IdleLyrics t={t} />
      <AbsoluteFill
        style={{
          transformOrigin: "960px 1500px",
          transform: `translateX(${drift.toFixed(2)}px) rotate(${sway.toFixed(3)}deg) scale(${push.toFixed(4)})`,
        }}
      >
        <Puppet
          pose="full_front"
          t={t}
          pin="face"
          x={FACE_X}
          y={FACE_Y}
          scale={SCALE}
          face={FACE}
          syls={MOUTH_SYLS}
          blinks={[36.86]}
        />
      </AbsoluteFill>
      <Bulb t={t} />
    </AbsoluteFill>
  );
};
