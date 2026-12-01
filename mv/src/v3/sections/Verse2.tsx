// Verse2 (song 19.90-26.83 s, kept rendering to 27.25 under the Photos wash):
//  19.90 bedroom: the room pans in from the right (ease-out, measured), giant 惺 / 忪 fly in from the left with outline
//        trails, the girl sits up in bed (bed_sit, sleepy, lip-sync on 惺忪) in front of 忪; deep-purple 惺/忪 echo grid;
//        lavender columns 缓存 / 还未清零 from 21.5.
//  22.77 wake: star eyes, jolt, sigh puff. 23.0-23.4 only the background shifts purple -> slate -> teal.
//  23.3  the bedroom slides out left (accelerating) while the flat tree scene cross-dissolves in (23.6-24.0);
//        收起光环 with the halo gag (a small gold halo over the canopy glints on 光 and is yanked into the leaves on 环),
//        开始微服私行 at 25.0; 25.8-26.5 the camera pans along the trunk with a slight roll; 26.45 she peeks out.
import React from "react";
import { AbsoluteFill, interpolateColors } from "remotion";
import { cue, sf, useSongTime } from "../theme";
import { BedSet, Girl, Puff } from "./verse2/Bedroom";
import { BigXingSong, EchoGrid, LavenderColumns } from "./verse2/BigText";
import { VERSE2 } from "./verse2/lyrics";
import { TreeLyrics, TreeWorld } from "./verse2/Tree";
import { easeInOutQuad, easeOut, ramp, table } from "./verse2/util";

export const SECTION = { start: 19.9, end: 27.25 };

const XING_SONG = VERSE2.slice(0, 4); // lip-sync only on 惺忪惺忪

/** the opening pan: the room starts ~1400 px to the right and eases in (fit to the original's bed edge, 19.9-21.3) */
const panX = (t: number) => {
  const p = Math.min(1, Math.max(0, (t - 19.9) / 1.4));
  return 1400 * Math.pow(1 - p, 2.2);
};

/** the bedroom leaves to the left, accelerating (the original's phone x, 23.3-23.9, then off frame by 24.2) */
const EXIT_X: ReadonlyArray<readonly [number, number]> = [
  [23.3, 0], [23.4, -30], [23.5, -73], [23.6, -142], [23.7, -205], [23.8, -384], [23.9, -591], [24.0, -900],
  [24.1, -1300], [24.2, -1750],
];
const exitX = (t: number) => table(t, EXIT_X);

/** tree camera: settle during the dissolve, slow drift, then the pan along the trunk with a slight roll */
const treeCam = (t: number) => {
  if (t < 24.15) {
    const q = easeOut(ramp(t, 23.6, 24.15));
    return { x: 320 * (1 - q), y: 0, r: 0, s: 1.04 - 0.04 * q };
  }
  if (t < 25.8) {
    const q = ramp(t, 24.15, 25.8);
    return { x: -52 * q, y: 22 * q, r: 0, s: 1 };
  }
  const q = easeInOutQuad(ramp(t, 25.8, 26.5));
  return { x: -52 - 473 * q, y: 22 - 162 * q, r: 2.4 * q, s: 1 };
};

const BG_T = [22.96, 23.0, 23.1, 23.2, 23.3, 23.4];
const BG_C = ["#66418E", "#645E98", "#5F6D9C", "#5D81A2", "#5B9BA8", "#57AEB4"];

export const Verse2: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  const bg = interpolateColors(t, BG_T, BG_C);
  const wakeAt = cue(22.77);

  const roomX = panX(t) + exitX(t);
  const roomS = 1 - 0.03 * ramp(t, 23.3, 24.1);
  const roomO = ramp(t, 24.04, 24.2, 1, 0);

  const treeO = ramp(t, 23.6, 24.0);
  const cam = treeCam(t);

  return (
    <AbsoluteFill style={{ background: bg, overflow: "hidden" }}>
      {t < 24.12 ? (
        <>
          <BigXingSong t={t} />
          <LavenderColumns t={t} />
        </>
      ) : null}
      {t >= 23.55 ? (
        <AbsoluteFill style={{ opacity: treeO }}>
          <AbsoluteFill
            style={{
              transformOrigin: "960px 540px",
              transform: `translate(${cam.x.toFixed(1)}px, ${cam.y.toFixed(1)}px) rotate(${cam.r.toFixed(3)}deg) scale(${cam.s.toFixed(4)})`,
            }}
          >
            <TreeWorld t={t} />
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}
      <TreeLyrics t={t} />
      {roomO > 0 ? (
        <AbsoluteFill
          style={{
            opacity: roomO,
            transformOrigin: "930px 1080px",
            transform: `translateX(${roomX.toFixed(1)}px) scale(${roomS.toFixed(4)})`,
          }}
        >
          <BedSet />
          {/* the echo grid sits on the furniture, behind the girl (frame-space positions, so undo the room pan) */}
          <AbsoluteFill style={{ transform: `translateX(${(-roomX).toFixed(1)}px)` }}>
            <EchoGrid t={t} />
          </AbsoluteFill>
          <Girl t={t} syls={XING_SONG} />
          <Puff t={t} at={wakeAt} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
