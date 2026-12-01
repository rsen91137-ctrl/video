// SampleV3: song 0.0-19.9 s = chorus A (0-13.0 s) + verse 1 phone scene (13.0-19.9 s).
import React from "react";
import { AbsoluteFill, Sequence, getStaticFiles, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { ChorusA } from "./ChorusA";
import { PhoneScene } from "./PhoneStub"; // TEMP during build; final: ./phone/PhoneScene
import { C, F } from "./theme";

const AUDIO = "audio/sample_v3.wav";

const hasAudio = () => {
  try {
    return getStaticFiles().some((f) => f.name === AUDIO);
  } catch {
    return false;
  }
};

/** one small watermark where the original has the uploader's */
const Watermark: React.FC = () => (
  <div
    style={{
      position: "absolute",
      right: 34,
      top: 22,
      fontFamily: F.sc,
      fontWeight: 500,
      fontSize: 26,
      letterSpacing: 1,
      color: C.white,
      opacity: 0.82,
      whiteSpace: "nowrap",
    }}
  >
    人是神 · Claude ver.
  </div>
);

export const Sample: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: C.orange }}>
      <Sequence durationInFrames={390} name="ChorusA">
        <ChorusA />
      </Sequence>
      <Sequence from={390} durationInFrames={207} name="Phone">
        <PhoneScene />
      </Sequence>
      <Watermark />
      {hasAudio() ? <Audio src={staticFile(AUDIO)} /> : null}
    </AbsoluteFill>
  );
};
