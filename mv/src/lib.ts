import { Easing, interpolate, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const SONG_SECONDS = 134.12;

// Fonts (all SIL Open Font License, from github.com/google/fonts)
export const F_JP = "DelaGothic"; // heavy display font with kana + kanji
export const F_BLOCK = "ZcoolQingKe"; // blocky Chinese display
export const F_CUTE = "ZcoolKuaiLe"; // rounded handwritten Chinese
export const F_SANS = "NotoSC"; // clean sans for credits / UI
export const F_LABEL = "Oswald"; // condensed latin labels

loadFont({ family: F_JP, url: staticFile("fonts/DelaGothicOne-Regular.ttf") });
loadFont({ family: F_BLOCK, url: staticFile("fonts/ZCOOLQingKeHuangYou-Regular.ttf") });
loadFont({ family: F_CUTE, url: staticFile("fonts/ZCOOLKuaiLe-Regular.ttf") });
loadFont({ family: F_SANS, url: staticFile("fonts/NotoSansSC.ttf"), weight: "100 900" });
loadFont({ family: F_LABEL, url: staticFile("fonts/Oswald.ttf"), weight: "200 700" });

export const C = {
  orange: "#E1913B",
  orangeDeep: "#C9742A",
  purple: "#6A3E9C",
  purpleDeep: "#4E2A78",
  teal: "#6DC4B9",
  tealDeep: "#2F6C66",
  sky: "#5CC6DA",
  yellow: "#F4B740",
  white: "#FFFFFF",
  ink: "#2A2A2E",
  shadow: "#8F8F96",
  red: "#E2574C",
  claude: "#D97757",
};

export const img = (name: string) => staticFile(`img/${name}`);

/** seconds -> frames */
export const sf = (s: number) => Math.round(s * FPS);

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0..1 progress of a pop-in that starts at frame `start` and lasts `dur` frames */
export const popIn = (frame: number, start: number, dur = 8) =>
  interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2.2)) });

export const easeOut = (frame: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(frame, [a, b], [from, to], { ...clamp, easing: Easing.out(Easing.cubic) });

export const easeInOut = (frame: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(frame, [a, b], [from, to], { ...clamp, easing: Easing.inOut(Easing.cubic) });

/** visible window helper: 1 while start<=frame<end, with optional fade frames */
export const windowOpacity = (frame: number, start: number, end: number, fadeIn = 0, fadeOut = 0) => {
  if (frame < start || frame >= end) return 0;
  const a = fadeIn > 0 ? interpolate(frame, [start, start + fadeIn], [0, 1], clamp) : 1;
  const b = fadeOut > 0 ? interpolate(frame, [end - fadeOut, end], [1, 0], clamp) : 1;
  return Math.min(a, b);
};

/** deterministic pseudo random in [0,1) */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
