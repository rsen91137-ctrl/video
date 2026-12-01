// Whiteboard (bridge, song 59.17-72.08 s), rebuilt shot by shot from the original (storyboard gap_59-98, shots
// A1/A2/B1/B2/B3) with our bridge lyrics (lyrics_full.json bridge1/bridge2, cues on our syllables).
//  A: cyan board with a boiling hand-drawn border; 说白了 flash; label word + prop per syllable (外卖 / 快递 / 加速器);
//     它们本质上就是 banner (本质上 coral); slot-machine swaps to 丹药 / 飞剑 / 神通力; 无论装得多务实; fade to the
//     empty board.
//  B: 人类就是喜欢 tilts in; 装模作样 -> 大模大样 -> 像模像样 (only the changed glyphs morph, one slot empty until the
//     second 像); 装得 -> 觉得神明多 + inline 高尚 -> 自己 / 平常; 到头来还不是 -> 一模一样; dims; the border is
//     pushed off screen, then a short accelerating punch-in hands over to StoryA's glitch at 72.08.
import React from "react";
import { AbsoluteFill } from "remotion";
import { easeOutCubic, prog, sf, useSongTime } from "../theme";
import { SketchFrame } from "./whiteboard/SketchFrame";
import { PropReel } from "./whiteboard/PropReel";
import { BridgeText, LabelRow, partAOpacity } from "./whiteboard/Kinetic";
import { A } from "./whiteboard/timing";
import { WB } from "./whiteboard/Words";

export const SECTION = { start: 59.17, end: 72.08 };

/** border scale: settles from 1.075 on the cut, then the push-in from 66.0 s (+3.2 %/s, off screen by ~71.1 s) */
const SETTLE_SCALE = 1.075;
export const boardScale = (t: number) => {
  const settle = 1 + (SETTLE_SCALE - 1) * (1 - easeOutCubic(prog(t, A.cut, A.settleEnd - A.cut)));
  const push = t > 66.0 ? 0.032 * (t - 66.0) : 0;
  return settle + push;
};

/** the whole board at song time t (also usable by a later section, e.g. under a transition) */
export const WhiteboardBoard: React.FC<{ t: number }> = ({ t }) => {
  const aOp = partAOpacity(t);
  return (
    <AbsoluteFill style={{ background: WB.board, overflow: "hidden" }}>
      <SketchFrame t={t} scale={boardScale(t)} />
      {aOp > 0 ? (
        <AbsoluteFill style={{ opacity: aOp }}>
          <PropReel t={t} />
          <LabelRow t={t} />
        </AbsoluteFill>
      ) : null}
      <BridgeText t={t} />
    </AbsoluteFill>
  );
};

export const Whiteboard: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  return <WhiteboardBoard t={t} />;
};
