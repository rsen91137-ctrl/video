// The painterly Earth (public/gen/shared/earth.png) with the typed credit "Lyrics & Video" / "Claude",
// and the black credit cards (hard cuts, medium-weight type on a faint grunge texture).
import React from "react";
import { Img, staticFile } from "remotion";
import { F } from "../../theme";

const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0 };

export const EARTH = "gen/shared/earth.png";
const K = 1080 / 1536;
const X0 = (1920 - 2752 * K) / 2;

/** Earth plate covering the frame; globe centre lands at (960, 526), diameter ≈ 890 px (as the original) */
export const EarthPlate: React.FC<{ t: number; style?: React.CSSProperties }> = ({ t, style }) => {
  const z = 1 + 0.012 * Math.min(1, Math.max(0, (t - 116.0) / 7.5));
  return (
    <div style={{ ...abs, width: 1920, height: 1080, background: "#000", overflow: "hidden", ...style }}>
      <Img
        src={staticFile(EARTH)}
        style={{
          ...abs,
          left: X0,
          top: -18,
          width: 2752 * K,
          height: 1080,
          transformOrigin: "960px 544px",
          transform: `scale(${z})`,
          // muted toward the original's soft painterly globe
          filter: "saturate(0.8) brightness(0.95) contrast(0.96)",
        }}
      />
    </div>
  );
};

// ---------------------------------------------------------------- black credit cards
type CardLine = { text: string; size: number; top: number };
export type CardSpec = { at: number; lines: CardLine[] };

// sizes measured on Noto Sans SC Medium so every line fits 1760 px; ink tops follow the original's layout
// (role line ink 308-494, name line ink from ~530)
export const CARDS: CardSpec[] = [
  {
    at: 123.98,
    lines: [
      { text: "原曲", size: 200, top: 308 },
      { text: "洛天依《人是猫》 词曲：张卡斯", size: 122, top: 548 },
    ],
  },
  {
    at: 125.68,
    lines: [
      { text: "形象设计", size: 200, top: 308 },
      { text: "@ZipZipPipe（Claude娘）", size: 140, top: 538 },
    ],
  },
  {
    at: 127.4,
    lines: [
      { text: "音色", size: 200, top: 308 },
      { text: "AI 合成（Qwen3-TTS 音色设计 + RVC）", size: 96, top: 556 },
    ],
  },
  {
    at: 129.27,
    lines: [
      { text: "填词 · 动画", size: 200, top: 308 },
      { text: "Claude", size: 170, top: 540 },
    ],
  },
  {
    at: 131.23,
    lines: [
      { text: "感谢观看", size: 196, top: 314 },
      { text: "祝您天天好运", size: 188, top: 532 },
    ],
  },
];

/** CJK ink top of Noto Sans SC sits ≈0.086 em below the line box top at line-height 1 (hhea 1160/-288) */
const INK = 0.086;

export const Card: React.FC<{ spec: CardSpec }> = ({ spec }) => (
  <div style={{ ...abs, width: 1920, height: 1080, background: "#0B0B0B" }}>
    <Img src={staticFile("gen/outro/grunge.png")} style={{ ...abs, width: 1920, height: 1080 }} />
    {spec.lines.map((l, i) => (
      <div
        key={i}
        style={{
          ...abs,
          width: 1920,
          top: l.top - INK * l.size,
          textAlign: "center",
          fontFamily: F.sc,
          fontWeight: 500,
          fontSize: l.size,
          lineHeight: 1,
          color: "#F2F2F2",
          whiteSpace: "pre",
        }}
      >
        {/* a CJK font sets "·" full width: pull the spaces around it in so "填词 · 动画" reads as one role */}
        {l.text.split(" · ").map((part, k) => (
          <React.Fragment key={k}>
            {k > 0 ? <span style={{ margin: "0 -0.28em" }}> · </span> : null}
            {part}
          </React.Fragment>
        ))}
      </div>
    ))}
  </div>
);
