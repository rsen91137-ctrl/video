// STUB: replace with the real section. Song 108.50-134.10 s. black break, war room, Earth credit, credit cards, thanks
import React from "react";
import { AbsoluteFill } from "remotion";
import { F, sf, useSongTime } from "../theme";

export const SECTION = { start: 108.50, end: 134.10 };

export const Outro: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <AbsoluteFill style={{ background: "#0B0B0B", alignItems: "center", justifyContent: "center", color: "white", fontFamily: F.sc, fontSize: 56 }}>
      Outro (stub) · {t.toFixed(2)} s
    </AbsoluteFill>
  );
};
