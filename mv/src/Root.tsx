import React from "react";
import { Composition } from "remotion";
import { RenShiShen } from "./Video";
import { FPS, H, SONG_SECONDS, W } from "./lib";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="RenShiShen"
      component={RenShiShen}
      durationInFrames={Math.ceil(SONG_SECONDS * FPS)}
      fps={FPS}
      width={W}
      height={H}
    />
  );
};
