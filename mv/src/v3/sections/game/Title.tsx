// The 人は神 title over the game start, timed and placed from the original's frames (measured ink boxes):
//  人 slides in from above at 52.27 (ink x 12-610, settles at y ~150 by 52.47, then drifts down),
//  は slides in from far above at 52.47 and lands level with 人 by ~52.8 (ink x 656-1250),
//  the block dips at 52.93, 神 slams at 52.97 (one oversized frame, then its rest size: ink x 170-1000, y 35-735)
//  and keeps stepped horizontal slice offsets while it holds; it fades 53.60-53.83.
// Flat white, no shadow, cropped by the frame edges.
import React from "react";
import { AbsoluteFill } from "remotion";
import { AF, F, cue, easeOutCubic, prog, rand } from "../../theme";
import { Glyph } from "../../type";

export const TITLE = { hito: 52.27, wa: 52.47, dip: 52.93, kami: 52.97, fadeAt: 53.6, fadeDur: 0.23 };

const Slide: React.FC<{ t: number; at: number; dur: number; from: number; ch: string; x: number; y: number; size: number }> = ({
  t,
  at,
  dur,
  from,
  ch,
  x,
  y,
  size,
}) => {
  if (t < at - 1e-6) return null;
  // the first visible frame shows the glyph's lower part below the frame top, as in the original
  const q = easeOutCubic(prog(t, at, dur));
  return <Glyph ch={ch} x={x} y={y - from * (1 - q)} size={size} font={F.jp} />;
};

/** horizontal bands of the children shifted sideways: big random jumps on the slam, then small fixed steps */
const Slices: React.FC<{ t: number; at: number; children: React.ReactNode }> = ({ t, at, children }) => {
  const bands = 7;
  const y0 = 0;
  const y1 = 900;
  const h = (y1 - y0) / bands;
  const f = Math.floor((t - at) / AF + 1e-6);
  const live = f < 4;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, clipPath: `polygon(0 ${y1}px, 1920px ${y1}px, 1920px 1080px, 0 1080px)` }}>{children}</div>
      {Array.from({ length: bands }).map((_, i) => {
        const r = rand(17 + i * 13.7 + (live ? f * 5.3 : 0));
        const dx = live ? (r - 0.5) * 2 * 46 * (1 - f / 5) : r < 0.45 ? 0 : (r - 0.7) * 60;
        const top = y0 + i * h - 1;
        const bot = y0 + (i + 1) * h + 1;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              clipPath: `polygon(-400px ${top}px, 2320px ${top}px, 2320px ${bot}px, -400px ${bot}px)`,
              transform: `translateX(${Math.round(dx)}px)`,
            }}
          >
            {children}
          </div>
        );
      })}
    </>
  );
};

export const Title: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(TITLE.hito) || t >= TITLE.fadeAt + TITLE.fadeDur) return null;
  const kamiAt = cue(TITLE.kami);
  const kamiOn = t >= kamiAt;
  const drift = 42 * prog(t, 52.47, 0.46) + (t >= cue(TITLE.dip) ? 120 : 0);
  // 神: one oversized frame, then rest size; slow sink while it holds; fade with a slight push
  const first = t < kamiAt + AF;
  const fade = prog(t, TITLE.fadeAt, TITLE.fadeDur);
  const ks = (first ? 1.38 : 1) * (1 + 0.05 * fade);
  const sink = 26 * prog(t, kamiAt + 4 * AF, 0.5);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {!kamiOn || first ? (
        <div style={{ position: "absolute", left: 0, top: drift, width: 1920, height: 1080, opacity: kamiOn ? 0.6 : 1 }}>
          <Slide t={t} at={cue(TITLE.hito)} dur={6 * AF} from={215} ch="人" x={-34} y={44} size={640} />
          <Slide t={t} at={cue(TITLE.wa)} dur={8 * AF} from={533} ch="は" x={623} y={72} size={640} />
        </div>
      ) : null}
      {kamiOn ? (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - fade }}>
          <Slices t={t} at={kamiAt}>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: sink,
                width: 1920,
                height: 1080,
                transformOrigin: "585px 385px",
                transform: `scale(${ks})`,
              }}
            >
              <Glyph ch="神" x={135} y={-27} size={880} font={F.jp} />
            </div>
          </Slices>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
