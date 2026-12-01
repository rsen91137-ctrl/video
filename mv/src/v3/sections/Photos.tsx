// STUB: replace with the real section. Song 26.83-36.00 s. pre-chorus 1: three living photos
import React from "react";
import { AbsoluteFill } from "remotion";
import { F, sf, useSongTime } from "../theme";

export const SECTION = { start: 26.83, end: 36.00 };

export const Photos: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <AbsoluteFill style={{ background: "#67BBB8", alignItems: "center", justifyContent: "center", color: "white", fontFamily: F.sc, fontSize: 56 }}>
      Photos (stub) · {t.toFixed(2)} s
    </AbsoluteFill>
  );
};
