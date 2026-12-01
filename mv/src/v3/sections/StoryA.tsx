// STUB: replace with the real section. Song 72.08-83.93 s. pre-chorus 2: VHS, HQ, space, landing
import React from "react";
import { AbsoluteFill } from "remotion";
import { F, sf, useSongTime } from "../theme";

export const SECTION = { start: 72.08, end: 83.93 };

export const StoryA: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <AbsoluteFill style={{ background: "#1B3A3C", alignItems: "center", justifyContent: "center", color: "white", fontFamily: F.sc, fontSize: 56 }}>
      StoryA (stub) · {t.toFixed(2)} s
    </AbsoluteFill>
  );
};
