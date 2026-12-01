// Stand-alone preview of the phone scene (does not touch Root.tsx).
import React from "react";
import { Composition } from "remotion";
import { PhoneScene } from "./PhoneScene";

export const PhonePreviewRoot: React.FC = () => (
  <Composition id="PhonePreview" component={PhoneScene} durationInFrames={207} fps={30} width={1920} height={1080} />
);
