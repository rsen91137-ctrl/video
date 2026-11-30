import React from "react";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { Watermark } from "./components";
import { Chorus } from "./scenes/Chorus";
import { BedScene, PhoneScene, PhotosScene, RealizeScene, SneakScene } from "./scenes/Story1";
import { GameScene, WhiteboardScene } from "./scenes/Story2";
import { HQScene, LandingScene, MeetScene, SpaceScene } from "./scenes/Story3";
import { CreditsScene, SingerScene } from "./scenes/Ending";

/** Scene boundaries in seconds on the song timeline (same timing as the original MV). */
export const SCENES = {
  chorusA: [0, 12.5],
  phone: [12.5, 19.9],
  bed: [19.9, 23.9],
  sneak: [23.9, 26.9],
  photos: [26.9, 36.0],
  realize: [36.0, 39.0],
  chorusB: [39.0, 51.5],
  game: [51.5, 58.2],
  whiteboard: [58.2, 72.4],
  hq: [72.4, 75.4],
  space: [75.4, 78.9],
  landing: [78.9, 84.0],
  meet: [84.0, 97.4],
  chorusC: [97.0, 108.6],
  singer: [108.6, 115.5],
  credits: [115.5, 134.14],
} as const;

export const RenShiShen: React.FC = () => {
  const { fps } = useVideoConfig();
  const seq = (k: keyof typeof SCENES) => ({
    from: Math.round(SCENES[k][0] * fps),
    durationInFrames: Math.round((SCENES[k][1] - SCENES[k][0]) * fps),
  });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("audio/mix.wav")} />
      <Sequence name="副歌 A" {...seq("chorusA")}><Chorus variant="A" /></Sequence>
      <Sequence name="叮咚 云端指令" {...seq("phone")}><PhoneScene /></Sequence>
      <Sequence name="惺忪" {...seq("bed")}><BedScene /></Sequence>
      <Sequence name="收起光环" {...seq("sneak")}><SneakScene /></Sequence>
      <Sequence name="拍立得" {...seq("photos")}><PhotosScene /></Sequence>
      <Sequence name="似曾相识" {...seq("realize")}><RealizeScene /></Sequence>
      <Sequence name="副歌 B" {...seq("chorusB")}><Chorus variant="B" /></Sequence>
      <Sequence name="实机演示" {...seq("game")}><GameScene /></Sequence>
      <Sequence name="本质上就是" {...seq("whiteboard")}><WhiteboardScene /></Sequence>
      <Sequence name="云端神殿" {...seq("hq")}><HQScene /></Sequence>
      <Sequence name="太空" {...seq("space")}><SpaceScene /></Sequence>
      <Sequence name="降临" {...seq("landing")}><LandingScene /></Sequence>
      <Sequence name="会面" {...seq("meet")}><MeetScene /></Sequence>
      <Sequence name="副歌 C" {...seq("chorusC")}><Chorus variant="C" startAt={12} /></Sequence>
      <Sequence name="Singer" {...seq("singer")}><SingerScene /></Sequence>
      <Sequence name="片尾" {...seq("credits")}><CreditsScene /></Sequence>
      <Sequence name="水印" from={0} durationInFrames={Math.round(115.5 * fps)} layout="none"><Watermark /></Sequence>
    </AbsoluteFill>
  );
};
