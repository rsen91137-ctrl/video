// STUB: replace with the real section. Song 19.90-26.83 s. 惺忪惺忪 / 收起光环 (bedroom, tree, peek)
import React from "react";
import { AbsoluteFill } from "remotion";
import { F, sf, useSongTime } from "../theme";

export const SECTION = { start: 19.90, end: 26.83 };

export const Verse2: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <AbsoluteFill style={{ background: "#7E5AA8", alignItems: "center", justifyContent: "center", color: "white", fontFamily: F.sc, fontSize: 56 }}>
      Verse2 (stub) · {t.toFixed(2)} s
    </AbsoluteFill>
  );
};
