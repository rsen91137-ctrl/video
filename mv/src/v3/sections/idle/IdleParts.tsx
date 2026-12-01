// Idle (song 36.00-38.83 s) parts: the 似曾相识 column, the whispered 难道说··, the giant pale 哦 and the flat bulb.
import React from "react";
import { AF } from "../../theme";
import { easeOut, embolden, heavy, pop, ramp } from "../verse2/util";

const WHITE = "#F4F3FC";

/** one tight vertical column, whole line at once (no typewriter), as the original's narrative lyrics */
export const PopColumn: React.FC<{
  text: string;
  cx: number;
  top: number;
  size: number;
  pitch: number;
  opacity: number;
  color?: string;
  strokeK?: number;
}> = ({ text, cx, top, size, pitch, opacity, color = WHITE, strokeK = 0.055 }) => {
  if (opacity <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity }}>
      {Array.from(text).map((ch, i) => (
        <div
          key={i}
          style={{
            ...pop(size, color, strokeK),
            position: "absolute",
            left: cx,
            top: top + i * pitch,
            transform: "translate(-50%, 0)",
            textShadow: "0 3px 6px rgba(0,0,0,0.12)",
          }}
        >
          {ch}
        </div>
      ))}
    </div>
  );
};

/** 似曾相识 (column, right) + 难道说·· (half-white whisper, left); both clear at 37.85 for the tension beat */
export const IdleLyrics: React.FC<{ t: number }> = ({ t }) => {
  if (t >= 37.86) return null;
  const out = ramp(t, 37.7, 37.85, 1, 0);
  const col = ramp(t, 35.99, 36.04, 0, 1) * out;
  const whisper = t >= 36.8 ? ramp(t, 36.8, 36.95, 0, 0.55) * out : 0;
  return (
    <>
      <PopColumn text="似曾相识" cx={1552} top={194} size={82} pitch={86} opacity={col} />
      {whisper > 0 ? (
        <div
          style={{
            ...pop(78, WHITE, 0.055),
            position: "absolute",
            left: 228,
            top: 686,
            opacity: whisper,
            letterSpacing: 2,
          }}
        >
          难道说
          <span style={{ display: "inline-block", width: 52, height: 20, position: "relative", top: -6 }}>
            <span style={{ position: "absolute", left: 8, top: 4, width: 12, height: 12, borderRadius: 6, background: WHITE }} />
            <span style={{ position: "absolute", left: 30, top: 4, width: 12, height: 12, borderRadius: 6, background: WHITE }} />
          </span>
        </div>
      ) : null}
    </>
  );
};

/** the giant pale-yellow 哦 behind the character on the amber flash */
export const OhGlyph: React.FC<{ t: number }> = ({ t }) => {
  const a = 38.333;
  if (t < a - 1e-6 || t >= 38.8) return null;
  const o = ramp(t, a - AF, a + AF, 0, 1) * ramp(t, 38.6, 38.76, 1, 0);
  const s = 1 + 0.05 * ramp(t, a, 38.8, 0, 1, easeOut);
  const size = 690;
  const col = "#FCD373";
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        opacity: o,
        transformOrigin: "640px 470px",
        transform: `scale(${s.toFixed(4)})`,
      }}
    >
      <div
        style={{
          ...heavy(size, col),
          ...embolden(size, col),
          position: "absolute",
          left: 168,
          top: 112,
          transform: "rotate(-3deg) scaleX(1.06)",
          transformOrigin: "0 0",
        }}
      >
        哦
      </div>
    </div>
  );
};

/** flat light bulb (no outline, no glow): pale glass, grey screw base, three short white ray strokes */
export const Bulb: React.FC<{ t: number }> = ({ t }) => {
  const a = 38.375;
  if (t < a - 1e-6 || t >= 38.83) return null;
  const q = ramp(t, a - AF, a + 2 * AF, 0, 1);
  // pop with one small overshoot, then a gentle wobble
  const s = q < 1 ? 0.55 + 0.55 * easeOut(q) : 1.1 - 0.1 * ramp(t, a + 2 * AF, a + 5 * AF, 0, 1);
  const wob = 2.5 * Math.sin((t - a) * 9);
  const raysOn = t >= a + 2 * AF;
  return (
    <svg
      width={300}
      height={380}
      viewBox="0 0 300 380"
      style={{
        position: "absolute",
        left: 1196,
        top: 190,
        overflow: "visible",
        transformOrigin: "150px 300px",
        transform: `rotate(${(15 + wob).toFixed(2)}deg) scale(${(0.74 * s).toFixed(3)})`,
      }}
    >
      {raysOn ? (
        <g stroke="#FFFFFF" strokeWidth={12} strokeLinecap="round">
          <line x1={150} y1={58} x2={150} y2={4} />
          <line x1={92} y1={78} x2={58} y2={34} />
          <line x1={208} y1={78} x2={242} y2={34} />
        </g>
      ) : null}
      {/* glass */}
      <path d="M150 96 C 214 96 246 146 246 196 C 246 236 222 258 204 280 C 194 292 190 304 190 318 L110 318 C 110 304 106 292 96 280 C 78 258 54 236 54 196 C 54 146 86 96 150 96 Z" fill="#FDD974" />
      <path d="M118 140 C 100 150 90 168 90 186" fill="none" stroke="#FFF0C6" strokeWidth={12} strokeLinecap="round" />
      {/* screw base */}
      <rect x={108} y={316} width={84} height={22} rx={8} fill="#8C8C8C" />
      <rect x={112} y={336} width={76} height={20} rx={8} fill="#7A7A7A" />
      <rect x={126} y={354} width={48} height={18} rx={9} fill="#6A6A6A" />
    </svg>
  );
};
