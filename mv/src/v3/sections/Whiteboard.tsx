// STUB: replace with the real section. Song 59.17-72.08 s. bridge: whiteboard
import React from "react";
import { AbsoluteFill } from "remotion";
import { F, sf, useSongTime } from "../theme";

export const SECTION = { start: 59.17, end: 72.08 };

export const Whiteboard: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <AbsoluteFill style={{ background: "#56C6DE", alignItems: "center", justifyContent: "center", color: "white", fontFamily: F.sc, fontSize: 56 }}>
      Whiteboard (stub) · {t.toFixed(2)} s
    </AbsoluteFill>
  );
};
