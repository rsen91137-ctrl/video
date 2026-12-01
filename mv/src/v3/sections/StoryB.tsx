// StoryB (song 83.93-97.60 s): chorus C is sung underneath with NO lyric text, while the story plays out
// (storyboard gap_59-98, shots 83.93-97.25):
//   83.93-85.53  meet 1: tilt up her (3/4) through a hazy bloom, pale haloed humanoids beside her (storyB/Meet)
//   85.53-87.73  meet 2: over her shoulder at three men in black, the middle one smiles and offers a hand
//   87.73-90.33  meet 3: her surprised reaction, a huge defocused hand in the foreground
//   90.33-96.10  POV handshake, letterbox tightening, then the bars snap off and a 蟠桃 on a stick swings in (storyB/Pov)
//   96.10-97.60  punchline wide shot: smug her with the peach, staring men, "??", thought cloud (storyB/Gag);
//                ChorusD slams over it from 97.17 (this section keeps rendering underneath until 97.60)
import React from "react";
import { AbsoluteFill } from "remotion";
import { sf, useSongTime } from "../theme";
import { useGlobalFrame } from "./storyA/common";
import { MEET2_START, MEET3_START, Meet1, Meet2, Meet3 } from "./storyB/Meet";
import { POV_START, Pov } from "./storyB/Pov";
import { GAG_START, Gag } from "./storyB/Gag";

export const SECTION = { start: 83.93, end: 97.6 };

export const StoryB: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  const f = useGlobalFrame(SECTION.start);
  // hard cuts on the original's display frames (2566, 2632, 2710, 2883)
  let shot: React.ReactNode;
  if (f < sf(MEET2_START)) shot = <Meet1 t={t} />;
  else if (f < sf(MEET3_START)) shot = <Meet2 t={t} />;
  else if (f < sf(POV_START)) shot = <Meet3 t={t} />;
  else if (f < sf(GAG_START)) shot = <Pov t={t} />;
  else shot = <Gag t={t} />;
  return <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>{shot}</AbsoluteFill>;
};
