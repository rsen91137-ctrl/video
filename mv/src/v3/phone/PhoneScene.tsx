// Verse-1 phone scene, song 13.0-19.9 s. Mounted in <Sequence from={390} durationInFrames={207}>,
// so song time t = 13.0 + frame / 30; all motion runs on the 24 fps cadence (animTime).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Hand } from "./Hand";
import { BigDingDong, BehindLines, EchoPairs, LyricColumns } from "./Lyrics";
import { BlurDef, Phone, blurOn } from "./Phone";
import { PC, STEP, animTime } from "./style";

// Yank: the hand pulls the phone down-left out of frame with a tilt (accelerating, from 19.60 s).
const YANK_T = 19.62;
const yankX = (t: number) => -21600 * Math.pow(Math.max(0, t - YANK_T), 2.2);

export const PhoneScene: React.FC = () => {
  const frame = useCurrentFrame();
  const t = animTime(frame);

  const dx = yankX(t);
  const dy = -0.18 * dx;
  const rot = -8 * Math.min(1, Math.max(0, t - YANK_T) / 0.21);
  const speed = Math.abs(dx - yankX(t - STEP)); // px per animation step
  const mbx = Math.min(24, Math.max(0, speed - 60) * 0.07);
  const mby = mbx * 0.2;
  const yankBlur = blurOn(mbx, mby);

  return (
    <AbsoluteFill style={{ background: PC.bg, overflow: "hidden" }}>
      <BigDingDong t={t} />
      <EchoPairs t={t} />
      <LyricColumns t={t} />
      <BehindLines t={t} />
      {yankBlur ? <BlurDef id="phone-yank" sx={mbx} sy={mby} /> : null}
      <AbsoluteFill style={{ filter: yankBlur ? "url(#phone-yank)" : undefined }}>
        <AbsoluteFill
          style={{
            transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`,
            transformOrigin: "900px 850px",
          }}
        >
          <Phone t={t} />
          <Hand t={t} />
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
