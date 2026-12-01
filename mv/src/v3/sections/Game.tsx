// STUB: replace with the real section. Song 52.07-59.17 s. 实机演示 pixel game
import React from "react";
import { AbsoluteFill } from "remotion";
import { F, sf, useSongTime } from "../theme";

export const SECTION = { start: 52.07, end: 59.17 };

export const Game: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <AbsoluteFill style={{ background: "#5CB2D5", alignItems: "center", justifyContent: "center", color: "white", fontFamily: F.sc, fontSize: 56 }}>
      Game (stub) · {t.toFixed(2)} s
    </AbsoluteFill>
  );
};
