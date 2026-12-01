import React from "react";
import { Composition } from "remotion";
import { RenShiShen } from "./Video";
import { FPS, H, SONG_SECONDS, W } from "./lib";
import { Sample } from "./v3/Sample";
import { SAMPLE_FRAMES } from "./v3/theme";
import { Full, FULL_FRAMES } from "./v3/Full";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="RenShiShen"
        component={RenShiShen}
        durationInFrames={Math.ceil(SONG_SECONDS * FPS)}
        fps={FPS}
        width={W}
        height={H}
      />
      {/* v3 sample: song 0.0-19.9 s (chorus A + verse 1) */}
      <Composition id="SampleV3" component={Sample} durationInFrames={SAMPLE_FRAMES} fps={30} width={1920} height={1080} />
      {/* v3 full MV: song 0.0-134.1 s */}
      <Composition id="FullV3" component={Full} durationInFrames={FULL_FRAMES} fps={30} width={1920} height={1080} />
    </>
  );
};
