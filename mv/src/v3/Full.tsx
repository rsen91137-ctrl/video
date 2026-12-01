// FullV3: the whole MV, song 0.0-134.1 s. Each section lives in its own file and reads song time with
// useSongTime(sf(SECTION.start)). Later Sequences render on top (StoryB keeps running under ChorusD's slam).
import React from "react";
import { AbsoluteFill, Sequence, getStaticFiles, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { ChorusA } from "./ChorusA";
import { PhoneScene } from "./phone/PhoneScene";
import { C, F, sf } from "./theme";
import { Verse2, SECTION as S_VERSE2 } from "./sections/Verse2";
import { Photos, SECTION as S_PHOTOS } from "./sections/Photos";
import { Idle, SECTION as S_IDLE } from "./sections/Idle";
import { ChorusB, SECTION as S_CHORUSB } from "./sections/ChorusB";
import { Game, SECTION as S_GAME } from "./sections/Game";
import { Whiteboard, SECTION as S_WHITEBOARD } from "./sections/Whiteboard";
import { StoryA, SECTION as S_STORYA } from "./sections/StoryA";
import { StoryB, SECTION as S_STORYB } from "./sections/StoryB";
import { ChorusD, SECTION as S_CHORUSD } from "./sections/ChorusD";
import { Outro, SECTION as S_OUTRO } from "./sections/Outro";

export const FULL_SECONDS = 134.1;
export const FULL_FRAMES = sf(FULL_SECONDS);
const AUDIO = "audio/full_v3.wav";

const hasAudio = () => {
  try {
    return getStaticFiles().some((f) => f.name === AUDIO);
  } catch {
    return false;
  }
};

const Watermark: React.FC = () => (
  <div
    style={{
      position: "absolute",
      right: 34,
      top: 22,
      fontFamily: F.sc,
      fontWeight: 500,
      fontSize: 26,
      letterSpacing: 1,
      color: C.white,
      opacity: 0.82,
      whiteSpace: "nowrap",
    }}
  >
    人是神 · Claude ver.
  </div>
);

const SECTIONS: { name: string; s: { start: number; end: number }; El: React.FC }[] = [
  { name: "Verse2", s: S_VERSE2, El: Verse2 },
  { name: "Photos", s: S_PHOTOS, El: Photos },
  { name: "Idle", s: S_IDLE, El: Idle },
  { name: "ChorusB", s: S_CHORUSB, El: ChorusB },
  { name: "Game", s: S_GAME, El: Game },
  { name: "Whiteboard", s: S_WHITEBOARD, El: Whiteboard },
  { name: "StoryA", s: S_STORYA, El: StoryA },
  { name: "StoryB", s: S_STORYB, El: StoryB },
  { name: "ChorusD", s: S_CHORUSD, El: ChorusD },
  { name: "Outro", s: S_OUTRO, El: Outro },
];

export const Full: React.FC = () => (
  <AbsoluteFill style={{ background: C.orange }}>
    <Sequence durationInFrames={390} name="ChorusA">
      <ChorusA />
    </Sequence>
    <Sequence from={390} durationInFrames={207} name="Phone">
      <PhoneScene />
    </Sequence>
    {SECTIONS.map(({ name, s, El }) => (
      <Sequence key={name} from={sf(s.start)} durationInFrames={sf(s.end) - sf(s.start)} name={name}>
        <El />
      </Sequence>
    ))}
    <Watermark />
    {hasAudio() ? <Audio src={staticFile(AUDIO)} /> : null}
  </AbsoluteFill>
);
