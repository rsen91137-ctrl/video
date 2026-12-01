// Game UI drawn in screen px inside the window: HUD (MULT + bar), 实机演示 label, TOKEN pop-ups, the NPC chat card,
// plus the hand-drawn window line that boils outside it.
import React from "react";
import { AF, C, F, clamp01, easeOutBack, easeOutCubic, prog, rand } from "../../theme";
import { PixelText, textWidth } from "./font";
import { PX } from "./pixel";
import { SPR } from "./spriteData";
import { FEET_Y } from "./street";
import { CARD_OUT, CARD_T, POPUPS, POPUP_LANE, POPUP_LIFE, SAGE_X, multAt } from "./script";

// ---------------------------------------------------------------- HUD
export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const m = multAt(t);
  // the bar eases toward the new value over ~3 anim frames
  const shown = (multAt(t) + multAt(t - AF) + multAt(t - 2 * AF)) / 3;
  const active = m > 1.001;
  const bar = Math.round((clamp01((shown - 1) / 1.5) * 388) / 2) * 2;
  const bump = multAt(t - AF) !== m;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 449,
        height: 157,
        background: "rgba(22,28,44,0.8)",
        borderBottomRightRadius: 26,
      }}
    >
      <div style={{ position: "absolute", left: 47, top: 22, width: 388, height: 14, background: "rgba(58,78,118,0.6)" }} />
      <div style={{ position: "absolute", left: 47, top: 22, width: bar, height: 14, background: active ? "#F2A516" : "transparent" }} />
      <div style={{ position: "absolute", left: 47, top: 22, width: bar, height: 3, background: active ? "#FFD36A" : "transparent" }} />
      <PixelText
        text={`MULT ${m.toFixed(2)}`}
        x={30}
        y={56}
        dot={4}
        color={!active ? "#8C93A4" : bump ? "#FFE08A" : "#F5B53A"}
        shadow={active ? { color: "rgba(0,0,0,0.35)", dx: 1, dy: 1 } : null}
      />
    </div>
  );
};

// ---------------------------------------------------------------- 实机演示
export const DemoLabel: React.FC<{ t: number }> = ({ t }) => {
  const o = prog(t, 52.45, 0.3);
  if (o <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 1290,
        top: 22,
        fontFamily: F.sc,
        fontWeight: 300,
        fontSize: 66,
        letterSpacing: 8,
        lineHeight: 1,
        color: C.white,
        opacity: 0.66 * o,
        whiteSpace: "nowrap",
      }}
    >
      实机演示
    </div>
  );
};

// ---------------------------------------------------------------- score pop-ups (world anchored, rise and fade)
export const Popups: React.FC<{ t: number; cam: number }> = ({ t, cam }) => (
  <>
    {POPUPS.map((p, i) => {
      if (t < p.at - 1e-6 || t >= p.at + POPUP_LIFE) return null;
      const q = (t - p.at) / POPUP_LIFE;
      const dot = 3;
      const w = textWidth(p.text, dot);
      const x = (p.x - cam) * PX - w / 2;
      const y = (FEET_Y + p.y - 14) * PX - 33 * POPUP_LANE[i] - 12 * easeOutCubic(q);
      const o = q < 0.55 ? 1 : 1 - (q - 0.55) / 0.45;
      return (
        <PixelText
          key={i}
          text={p.text}
          x={Math.round(x / dot) * dot}
          y={Math.round(y / dot) * dot}
          dot={dot}
          color={p.color}
          opacity={0.92 * o}
          shadow={{ color: "rgba(60,36,10,0.55)", dx: 1, dy: 1 }}
        />
      );
    })}
  </>
);

// ---------------------------------------------------------------- the NPC chat card
const SpriteSvg: React.FC<{ name: string; rows?: [number, number]; dot: number; flip?: boolean }> = ({ name, rows, dot, flip }) => {
  const d = SPR[name];
  const rs = d.rows.slice(rows?.[0] ?? 0, rows?.[1] ?? d.rows.length);
  const w = Math.max(...rs.map((r) => r.length));
  const rects: React.ReactNode[] = [];
  rs.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const c = r[x];
      if (c === "." || c === " ") continue;
      rects.push(<rect key={`${x}_${y}`} x={flip ? w - 1 - x : x} y={y} width={1} height={1} fill={d.pal[c]} />);
    }
  });
  return (
    <svg width={w * dot} height={rs.length * dot} viewBox={`0 0 ${w} ${rs.length}`} shapeRendering="crispEdges" style={{ display: "block" }}>
      {rects}
    </svg>
  );
};

const CARD_W = 474;
const CARD_H = 178;
const TAIL = 0.72;

export const ChatCard: React.FC<{ t: number; cam: number }> = ({ t, cam }) => {
  if (t < CARD_T - 1e-6 || t >= CARD_OUT) return null;
  const q = prog(t, CARD_T, 3 * AF);
  const s = 0.72 + 0.28 * easeOutBack(q, 1.6);
  const o = clamp01(q * 1.6) * (1 - prog(t, CARD_OUT - 2 * AF, 2 * AF));
  // anchored above the vendor's head: the tail sits 72 % along the card (the shop sign stays visible on the right)
  const sageX = (SAGE_X - cam) * PX;
  const left = Math.round(sageX - CARD_W * TAIL);
  const top = Math.round((FEET_Y - 30) * PX - CARD_H - 34);
  const pressed = t >= 57.5;
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width: CARD_W,
        height: CARD_H,
        opacity: o,
        transformOrigin: `${CARD_W * TAIL}px ${CARD_H + 18}px`,
        transform: `scale(${s})`,
        fontFamily: F.sc,
      }}
    >
      {/* tail */}
      <svg width={40} height={22} style={{ position: "absolute", left: CARD_W * TAIL - 20, top: CARD_H - 2 }}>
        <path d="M0 0 L40 0 L20 20 Z" fill="rgba(15,22,42,0.95)" />
        <path d="M2 0 L20 18 L38 0" fill="none" stroke="rgba(110,140,200,0.55)" strokeWidth={2} />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 16,
          background: "linear-gradient(180deg, rgba(24,34,62,0.96), rgba(13,19,38,0.96))",
          border: "2px solid rgba(110,140,200,0.55)",
          boxShadow: "0 6px 0 rgba(10,14,28,0.35)",
        }}
      />
      {/* avatar */}
      <div
        style={{
          position: "absolute",
          left: 18,
          top: 16,
          width: 66,
          height: 66,
          borderRadius: 8,
          background: "#9FD3E6",
          border: "2px solid #4B6A9E",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", left: 1, top: 4 }}>
          <SpriteSvg name="sage" rows={[0, 16]} dot={4} flip />
        </div>
      </div>
      <div style={{ position: "absolute", left: 98, top: 20, fontSize: 21, fontWeight: 700, color: "#E8EEFF", letterSpacing: 1 }}>丹铺掌柜</div>
      <div
        style={{
          position: "absolute",
          left: 98,
          top: 54,
          fontSize: 15,
          fontWeight: 500,
          color: "#8FA6D6",
          letterSpacing: 1,
        }}
      >
        仙丹批发 · NPC
      </div>
      {/* close */}
      <div
        style={{
          position: "absolute",
          right: 16,
          top: 16,
          width: 30,
          height: 30,
          borderRadius: 6,
          border: "2px solid rgba(143,166,214,0.6)",
          color: "#AFC2EA",
          fontSize: 18,
          lineHeight: "26px",
          textAlign: "center",
          fontWeight: 700,
        }}
      >
        ×
      </div>
      <div style={{ position: "absolute", left: 22, top: 94, fontSize: 25, fontWeight: 600, color: "#FFFFFF", letterSpacing: 1, whiteSpace: "nowrap" }}>
        <span style={{ color: "#7FB3FF", marginRight: 8 }}>›</span>这位仙友，要算力吗？
      </div>
      {/* buttons */}
      <div
        style={{
          position: "absolute",
          left: 222,
          top: 130,
          width: 100,
          height: 36,
          borderRadius: 18,
          border: "2px solid rgba(160,175,205,0.7)",
          color: "#C9D3EA",
          fontSize: 19,
          fontWeight: 600,
          textAlign: "center",
          lineHeight: "33px",
          letterSpacing: 4,
        }}
      >
        拒绝
      </div>
      <div
        style={{
          position: "absolute",
          left: 336,
          top: 130,
          width: 120,
          height: 36,
          borderRadius: 18,
          background: pressed ? "#1F5FB8" : "linear-gradient(180deg, #4C9BFF, #2B78E4)",
          boxShadow: pressed ? "inset 0 3px 0 rgba(0,0,0,0.25)" : "0 3px 0 #1B4E9C",
          transform: pressed ? "translateY(2px)" : undefined,
          color: "#FFFFFF",
          fontSize: 19,
          fontWeight: 700,
          textAlign: "center",
          lineHeight: "36px",
          letterSpacing: 4,
        }}
      >
        接受
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- the hand-drawn window line (boils at 8 fps)
const QUAD: [number, number][] = [
  [133, 53],
  [1786, 61],
  [1771, 1012],
  [137, 1018],
];

const sketchPath = (seed: number, amp: number) => {
  const j = (k: number) => (rand(seed * 31 + k) - 0.5) * 2 * amp;
  const P = QUAD.map(([x, y], i) => [x + j(i * 2), y + j(i * 2 + 1)] as [number, number]);
  let d = "";
  for (let i = 0; i < 4; i++) {
    const a = P[i];
    const b = P[(i + 1) % 4];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const over0 = 6 + rand(seed + i) * 10;
    const over1 = 6 + rand(seed + i + 9) * 10;
    // each side is its own stroke that overshoots both corners, with a slight bow
    const sx = a[0] - ux * over0;
    const sy = a[1] - uy * over0;
    const ex = b[0] + ux * over1;
    const ey = b[1] + uy * over1;
    const bow = j(20 + i) * 1.6;
    const mx = (sx + ex) / 2 - uy * bow;
    const my = (sy + ey) / 2 + ux * bow;
    d += `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} `;
  }
  return d;
};

export const SketchFrame: React.FC<{ t: number }> = ({ t }) => {
  const step = Math.floor(t / (3 * AF));
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <path d={sketchPath(step * 7 + 3, 5)} fill="none" stroke="#EAF6FB" strokeOpacity={0.55} strokeWidth={2.2} strokeLinecap="round" />
      <path d={sketchPath(step * 7, 4)} fill="none" stroke="#F4FBFE" strokeWidth={3.4} strokeLinecap="round" />
    </svg>
  );
};
