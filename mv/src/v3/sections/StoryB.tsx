// STUB: replace with the real section. Song 83.93-97.60 s. chorus C under story: meet, handshake, peach gag (renders under ChorusD from 97.17)
import React from "react";
import { AbsoluteFill } from "remotion";
import { F, sf, useSongTime } from "../theme";

export const SECTION = { start: 83.93, end: 97.60 };

export const StoryB: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <AbsoluteFill style={{ background: "#3A5A5C", alignItems: "center", justifyContent: "center", color: "white", fontFamily: F.sc, fontSize: 56 }}>
      StoryB (stub) · {t.toFixed(2)} s
    </AbsoluteFill>
  );
};
