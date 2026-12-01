// STUB: replace with the real section. Song 97.17-108.50 s. chorus D: 3D letters, professor vignette (transparent until its orange wipe)
import React from "react";
import { AbsoluteFill } from "remotion";
import { F, sf, useSongTime } from "../theme";

export const SECTION = { start: 97.17, end: 108.50 };

export const ChorusD: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return (
    <AbsoluteFill style={{ background: "#EC9B24", alignItems: "center", justifyContent: "center", color: "white", fontFamily: F.sc, fontSize: 56 }}>
      ChorusD (stub) · {t.toFixed(2)} s
    </AbsoluteFill>
  );
};
