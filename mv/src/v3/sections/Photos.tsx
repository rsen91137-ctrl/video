// Photos (song 26.83-36.00 s): pre-chorus 1. The tree shot washes out to flat mint while photo 1 is thrown in from the
// right; a translucent ghost frame drifts in behind; the salmon string draws on and binds the pile; photo 2 (29.6) and
// photo 3 (32.87) whip in and land on top so the earlier borders show underneath; one lyric column per line
// (这无中生有的本领 / 和那呼风唤雨的神情 / 这开天辟地的行径); from 34.2 the background dims toward the dark-teal idle shot.
// The photos are living vignettes (photos/Vignettes.tsx).
import React from "react";
import { AbsoluteFill } from "remotion";
import { cue, sf, useSongTime } from "../theme";
import { GhostFrame, PhotoLyric, RedString, Snapshot, type PhotoSpec } from "./photos/Pile";
import { Vignette1, Vignette2, Vignette3 } from "./photos/Vignettes";
import { easeOut, ramp } from "./verse2/util";

export const SECTION = { start: 26.83, end: 36.0 };

// resting poses in pile coordinates (measured on the original at 27.5 / 30.5 / 33.75 s)
const P1: PhotoSpec = { at: 26.758, x: 770, y: 590, rot: -6.7 };
const P2: PhotoSpec = { at: 29.583, x: 794, y: 593, rot: -5.4 };
const P3: PhotoSpec = { at: 32.87, x: 835, y: 595, rot: -3.7 };

/** the pile nudges left as each photo lands, plus a slow drift */
const pileX = (t: number) =>
  -25 * ramp(t, 27.2, 29.6) -
  32 * ramp(t, 29.75, 30.4, 0, 1, easeOut) -
  12 * ramp(t, 32.95, 33.6, 0, 1, easeOut) -
  8 * ramp(t, 33.6, 36.0);

export const Photos: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  // wash: a white flash over the tree shot that settles into flat mint (the tree is gone by 27.2)
  const white = ramp(t, 26.83, 26.97, 0.42, 0);
  const mint = ramp(t, 26.83, 27.2, 0.15, 1);
  const dim = ramp(t, 34.2, 35.95, 0, 0.4);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {white > 0 ? <AbsoluteFill style={{ background: "#FFFFFF", opacity: white }} /> : null}
      <AbsoluteFill style={{ background: "#67BBB8", opacity: mint }} />
      {/* the dim darkens the background only; the snapshots, lyric and string stay bright (as in the original) */}
      {dim > 0 ? <AbsoluteFill style={{ background: "#00322A", opacity: dim }} /> : null}
      <GhostFrame t={t} />
      <AbsoluteFill style={{ transform: `translateX(${pileX(t).toFixed(1)}px)` }}>
        <Snapshot t={t} spec={P1}>
          <Vignette1 t={t} bloomAt={cue(27.84)} />
        </Snapshot>
        <Snapshot t={t} spec={P2}>
          <Vignette2 t={t} t0={29.68} />
        </Snapshot>
        <Snapshot t={t} spec={P3}>
          <Vignette3 t={t} riseAt={cue(33.4)} />
        </Snapshot>
      </AbsoluteFill>
      <PhotoLyric t={t} text="这独来独往的身影" inAt={27.03} outAt={29.72} />
      <PhotoLyric t={t} text="和那目中无人的神情" inAt={29.9} outAt={32.58} />
      <PhotoLyric t={t} text="这无法无天的行径" inAt={33.18} outAt={36.2} />
      <RedString t={t} />
    </AbsoluteFill>
  );
};
