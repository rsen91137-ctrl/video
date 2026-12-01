// Chorus B (song 38.83-52.07 s): chorus A's approved design replayed on the original's chorus-B timing.
// The original's chorus B picture is chorus A shifted by exactly 1165 frames (measured), so the shots run on
// chorus-A local time; lip-sync and typed tags follow chorus B's own syllables; the ending (hue journey to purple,
// sink-out, empty purple until the hard cut to the game) is measured on the original. See chorusB/timing.ts.
import React from "react";
import { sf, useSongTime } from "../theme";
import { ChorusBShots } from "./chorusB/shots";
import { B_OFFSET_FRAMES } from "./chorusB/timing";

export const SECTION = { start: 38.83, end: 52.07 };

export const ChorusB: React.FC = () => {
  // chorus-A local time on the 24 fps grid: song time - 38.8333 (exact, the offset is a multiple of 5 frames)
  const tl = useSongTime(sf(SECTION.start) - B_OFFSET_FRAMES);
  return <ChorusBShots t={tl} />;
};
