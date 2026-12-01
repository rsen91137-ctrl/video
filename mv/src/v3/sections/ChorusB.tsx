// STUB: replace with the real section. Song 38.83-52.07 s. chorus B (as chorus A)
import React from "react";
import { AbsoluteFill } from "remotion";
import { F, sf, useSongTime } from "../theme";

export const SECTION = { start: 38.83, end: 52.07 };

export const ChorusB: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <AbsoluteFill style={{ background: "#EA9A20", alignItems: "center", justifyContent: "center", color: "white", fontFamily: F.sc, fontSize: 56 }}>
      ChorusB (stub) · {t.toFixed(2)} s
    </AbsoluteFill>
  );
};
