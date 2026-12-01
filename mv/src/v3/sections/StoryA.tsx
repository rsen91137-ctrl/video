// StoryA (song 72.08-83.93 s), pre-chorus 2 "这无中生有的本领 / 和那呼风唤雨的神情 / 这开天辟地的行径 / 似曾相识",
// rebuilt shot by shot from the original (storyboard gap_59-98):
//   72.08-72.53  VHS glitch on the whiteboard's last frame, then a letterbox zoom-blur (storyA/Glitch)
//   72.53-75.53  HQ command room, dolly-out, lyric in the room, lip-sync (storyA/HQ)
//   75.53-78.90  space: Earth, receding saucer, lyric between them (storyA/Space)
//   78.90-83.93  landing: saucer over the meadow, honour guard, SUVs, subtitles (storyA/Landing)
import React from "react";
import { AbsoluteFill } from "remotion";
import { sf, useSongTime } from "../theme";
import { useGlobalFrame } from "./storyA/common";
import { HQ_FIRST, VhsGlitch } from "./storyA/Glitch";
import { HQ, HQ_END } from "./storyA/HQ";
import { Space, SPACE_END } from "./storyA/Space";
import { Landing } from "./storyA/Landing";

export const SECTION = { start: 72.08, end: 83.93 };

export const StoryA: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  const f = useGlobalFrame(SECTION.start);
  // cuts on the original's display frames: HQ 2176 (72.533), space 2266 (75.533), landing 2367 (78.900)
  let shot: React.ReactNode;
  if (f < HQ_FIRST) shot = <VhsGlitch f={f} />;
  else if (f < sf(HQ_END)) shot = <HQ t={t} />;
  else if (f < sf(SPACE_END)) shot = <Space t={t} />;
  else shot = <Landing t={t} />;
  return <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>{shot}</AbsoluteFill>;
};
