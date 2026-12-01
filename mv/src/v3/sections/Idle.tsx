// STUB: replace with the real section. Song 36.00-38.83 s. 似曾相识 / 难道说 + 哦 flash
import React from "react";
import { AbsoluteFill } from "remotion";
import { F, sf, useSongTime } from "../theme";

export const SECTION = { start: 36.00, end: 38.83 };

export const Idle: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <AbsoluteFill style={{ background: "#286567", alignItems: "center", justifyContent: "center", color: "white", fontFamily: F.sc, fontSize: 56 }}>
      Idle (stub) · {t.toFixed(2)} s
    </AbsoluteFill>
  );
};
