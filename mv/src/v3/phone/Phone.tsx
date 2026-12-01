// Cream phone with mint lock screen and the stacking notification cards.
import React from "react";
import { FONT, PC, PH, SCREEN, STEP, easeOut, ramp } from "./style";

/** directional gaussian blur usable on HTML via CSS filter:url(#id) */
export const BlurDef: React.FC<{ id: string; sx: number; sy: number }> = ({ id, sx, sy }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <filter id={id} x="-40%" y="-60%" width="180%" height="220%" colorInterpolationFilters="sRGB">
        <feGaussianBlur stdDeviation={`${sx.toFixed(2)} ${sy.toFixed(2)}`} />
      </filter>
    </defs>
  </svg>
);
export const blurOn = (sx: number, sy: number) => sx > 0.3 || sy > 0.3;

/** phone top edge (px): long ease-out rise from the bottom, measured from the original (13.02-14.13 s) */
// starts a hair before 13.0 so the phone already peeks in on display frame 390 (13.0 s): only 12.9-13.0 is empty purple
export const phoneTop = (t: number) => ramp(t, 12.97, 14.13, 1080, PH.top, easeOut);

// ------------------------------------------------------------------ app icon (NOT a real logo)
const AppIcon: React.FC = () => {
  const rays = [0, 45, 90, 135].map((a) => {
    const r = (a * Math.PI) / 180;
    const c = Math.cos(r) * 21;
    const s = Math.sin(r) * 21;
    return <line key={a} x1={35 - c} y1={35 - s} x2={35 + c} y2={35 + s} />;
  });
  return (
    <svg width={70} height={70} viewBox="0 0 70 70" style={{ position: "absolute", left: 18, top: 23 }}>
      <rect x={0} y={0} width={70} height={70} rx={17} fill={PC.icon} />
      <g stroke="#FFFFFF" strokeWidth={7.5} strokeLinecap="round">
        {rays}
      </g>
    </svg>
  );
};

const CARD_W = SCREEN.w - 46;
const CARD_H = 116;
const PITCH = 147;
const CARD_TOP = 349; // first slot, relative to the screen top

const Card: React.FC<{ body: string }> = ({ body }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: CARD_W, height: CARD_H, borderRadius: 24, background: PC.card }}>
    <AppIcon />
    <div
      style={{
        position: "absolute",
        left: 118,
        top: 24,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 25,
        lineHeight: "34px",
        color: PC.cardTitle,
      }}
    >
      云端
    </div>
    <div
      style={{
        position: "absolute",
        left: 118,
        top: 55,
        fontFamily: FONT,
        fontWeight: 400,
        fontSize: 25,
        lineHeight: "34px",
        color: PC.cardBody,
      }}
    >
      {body}
    </div>
  </div>
);

// Notification n arrives at t over d seconds; newer cards enter at the top and push older ones down.
const NOTES = [
  { body: "叮咚", t: 13.98, d: 0.22 },
  { body: "收到云端指令", t: 15.12, d: 0.13 },
  { body: "下凡蓝星", t: 17.4, d: 0.18 },
  { body: "观测凡人习性", t: 18.29, d: 0.15 },
] as const;
const prog = (i: number, t: number) => ramp(t, NOTES[i].t, NOTES[i].t + NOTES[i].d, 0, 1, easeOut);
const slotOf = (i: number, t: number) => {
  let s = 0;
  for (let j = i + 1; j < NOTES.length; j++) s += prog(j, t);
  return s;
};

const Notifications: React.FC<{ t: number }> = ({ t }) => (
  <>
    {NOTES.map((n, i) => {
      if (t < n.t) return null;
      const p = prog(i, t);
      const slot = slotOf(i, t);
      const moved = Math.abs(slot - slotOf(i, t - STEP)) * PITCH; // px per animation step
      let y = CARD_TOP + slot * PITCH;
      let scale = 1;
      let blur = 0;
      if (i === 0) {
        y += (1 - p) * 210; // first card rises into place
        blur = (1 - p) * 14;
      } else {
        y -= (1 - p) * 26; // new card drops into the top slot
        scale = 0.95 + 0.05 * p;
        blur = (1 - p) * 8;
      }
      const opacity = ramp(p, 0, 0.65);
      const by = blur + Math.min(9, moved * 0.12); // vertical motion blur while pushed
      const id = `phone-note-${i}`;
      const on = blurOn(blur, by);
      return (
        <React.Fragment key={i}>
          {on ? <BlurDef id={id} sx={blur} sy={by} /> : null}
          <div
            style={{
              position: "absolute",
              left: 23,
              top: y,
              width: CARD_W,
              height: CARD_H,
              opacity,
              transform: `scale(${scale})`,
              filter: on ? `url(#${id})` : undefined,
            }}
          >
            <Card body={n.body} />
          </div>
        </React.Fragment>
      );
    })}
  </>
);

// ------------------------------------------------------------------ phone body
const BUTTONS = [
  { left: true, y: 168, h: 58 },
  { left: true, y: 252, h: 84 },
  { left: false, y: 236, h: 112 },
] as const;

const centred = (cy: number, size: number, weight: number, extra?: React.CSSProperties): React.CSSProperties => ({
  position: "absolute",
  left: 0,
  width: SCREEN.w,
  top: cy,
  transform: "translateY(-50%)",
  textAlign: "center",
  fontFamily: FONT,
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1,
  color: PC.screenText,
  whiteSpace: "nowrap",
  ...extra,
});

export const Phone: React.FC<{ t: number }> = ({ t }) => {
  const top = phoneTop(t);
  const inset = PH.side + PH.bezel;
  return (
    <div style={{ position: "absolute", left: PH.x, top, width: PH.w, height: PH.h }}>
      {BUTTONS.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: b.left ? -12 : PH.w - 8,
            top: b.y,
            width: 20,
            height: b.h,
            borderRadius: 8,
            background: PC.cream,
            boxShadow: `inset ${b.left ? 3 : -3}px 0 0 ${PC.creamEdge}`,
          }}
        />
      ))}
      <div style={{ position: "absolute", inset: 0, borderRadius: PH.r, background: PC.cream }} />
      <div
        style={{
          position: "absolute",
          left: PH.side,
          right: PH.side,
          top: PH.topB,
          bottom: 30,
          borderRadius: 64,
          background: PC.bezel,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: inset,
          right: inset,
          top: PH.topB + PH.bezel,
          bottom: 38,
          borderRadius: 57,
          background: PC.mint,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: (SCREEN.w - 170) / 2,
            top: 18,
            width: 170,
            height: 38,
            borderRadius: 19,
            background: PC.island,
          }}
        />
        <div style={centred(94, 37, 500, { letterSpacing: 0.5 })}>Sun Feb 30</div>
        <div style={centred(170, 144, 600, { letterSpacing: -1 })}>07:01</div>
        <div
          style={{
            position: "absolute",
            left: 30,
            top: 314,
            transform: "translateY(-50%)",
            fontFamily: FONT,
            fontWeight: 500,
            fontSize: 25,
            lineHeight: 1,
            color: PC.screenText,
            opacity: 0.95,
          }}
        >
          通知中心
        </div>
        <Notifications t={t} />
      </div>
    </div>
  );
};
