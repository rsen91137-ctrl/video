// Game (song 52.07-59.17 s): the 实机演示 pixel side-scroller, rebuilt from the original's shot.
// Flat sky outside; inside a large-radius rounded window with a boiling hand-drawn white line: a procedurally drawn
// pixel street on a true 5 px grid (brick facades, green glazed-tile eaves, the 仙丹批发 shop, street trees, lamps),
// our heroine as a pixel runner collecting TOKEN coins, HUD (MULT + bar), 实机演示 label, NPCs and the vendor's chat card.
// Outside the window: haloed observers (bottom left) and the presenter (bottom right); the 人は神 title opens it.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Puppet, type FaceKey } from "../Puppet";
import { Observer } from "../Observers";
import { C, easeOutBack, prog, sf, useSongTime } from "../theme";
import { GameCanvas } from "./game/GameCanvas";
import { ChatCard, DemoLabel, Hud, Popups, SketchFrame } from "./game/overlays";
import { RunnerSprite, hasRunnerSprite } from "./game/RunnerSprite";
import { POST, camX } from "./game/script";
import { Title } from "./game/Title";

export const SECTION = { start: 52.07, end: 59.17 };

/** measured on the original: outside sky and the game window's content rect (5 px grid: 319 x 192 logical px) */
const SKY = "#5CB3D6";
const WIN = { x: 163, y: 61, w: 1595, h: 960, r: 120 };

const PRESENTER_FACE: FaceKey[] = [{ at: 0, rest: "sing_m", open: "shout", o: "sing_o" }];

const OBS = [
  { x: 128, y: 1166, s: 0.68, tilt: -3, at: 52.63 },
  { x: 292, y: 1154, s: 0.66, tilt: 2, at: 52.68 },
];

export const Game: React.FC = () => {
  const t = useSongTime(sf(SECTION.start));
  const cam = Math.round(camX(t));
  const sprite = hasRunnerSprite();
  return (
    <AbsoluteFill style={{ background: SKY, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, borderRadius: WIN.r, overflow: "hidden" }}>
        <GameCanvas t={t} drawRunnerSprite={!sprite} />
        {sprite ? <RunnerSprite t={t} /> : null}
        <Popups t={t} cam={cam} />
        <ChatCard t={t} cam={cam} />
        <Hud t={t} />
        <DemoLabel t={t} />
      </div>
      <SketchFrame t={t} />
      {OBS.map((o, i) => {
        const q = prog(t, o.at, 0.2);
        if (q <= 0) return null;
        const rise = 240 * (1 - easeOutBack(q, 1.2));
        const sway = Math.sin((t - o.at) * 2.4 + i * 1.7) * 1.5;
        return (
          <Observer
            key={i}
            x={o.x}
            y={o.y + rise}
            scale={o.s}
            tilt={o.tilt + sway}
            fill={C.observer}
            shadow={C.observerShadow}
            shadowOffset={[-16, 8]}
            halo
          />
        );
      })}
      <Puppet
        pose="bust_point"
        t={t}
        pin="eyes"
        x={1716}
        y={774}
        scale={0.325}
        face={PRESENTER_FACE}
        syls={POST}
        blinks={[53.0, 55.3, 56.86, 58.42]}
        beat={{ kind: "dip", from: 52.9, to: 60, amp: 6, rock: 1.5, phase: 0.08 }}
        enter={{ at: 52.55, dur: 0.3, dist: 560, style: "rise" }}
        shadow={{ kind: "soft", dx: -14, dy: 8, blur: 6, opacity: 0.22 }}
      />
      <Title t={t} />
    </AbsoluteFill>
  );
};
