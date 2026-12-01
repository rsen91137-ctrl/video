// Stand-alone preview of song 83.9-134.1 s (StoryB under ChorusD's slam, ChorusD, Outro) on the FullV3 frame
// numbering, so still frame N here = frame N of FullV3. Does not touch Root.tsx.
// npx remotion still src/v3/sections/chorusD/preview-entry.ts CDOPreview out/cdo/f_<n>.png --frame=<n>
import React from "react";
import { AbsoluteFill, Composition, Sequence } from "remotion";
import { C, sf } from "../../theme";
import { StoryB, SECTION as S_STORYB } from "../StoryB";
import { ChorusD, SECTION as S_CHORUSD } from "../ChorusD";
import { Outro, SECTION as S_OUTRO } from "../Outro";

const PARTS = [
  { name: "StoryB", s: S_STORYB, El: StoryB },
  { name: "ChorusD", s: S_CHORUSD, El: ChorusD },
  { name: "Outro", s: S_OUTRO, El: Outro },
];

const Preview: React.FC = () => (
  <AbsoluteFill style={{ background: C.orange }}>
    {PARTS.map(({ name, s, El }) => (
      <Sequence key={name} from={sf(s.start)} durationInFrames={sf(s.end) - sf(s.start)} name={name}>
        <El />
      </Sequence>
    ))}
  </AbsoluteFill>
);

export const CDOPreviewRoot: React.FC = () => (
  <Composition id="CDOPreview" component={Preview} durationInFrames={sf(134.1)} fps={30} width={1920} height={1080} />
);
