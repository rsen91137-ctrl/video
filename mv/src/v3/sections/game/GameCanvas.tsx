// The game screen: one small canvas (LW x LH logical px) redrawn every frame from the deterministic script and shown
// at PX x with image-rendering: pixelated, so everything sits on the same crisp pixel grid.
import React, { useLayoutEffect, useRef, useState, useEffect } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { F } from "../../theme";
import { PX, blit, hash2, px, rect, sprite, type Ctx } from "./pixel";
import { SPR } from "./spriteData";
import { FEET_Y, LH, buildStreet, streetReady } from "./street";
import {
  CARS,
  COINS,
  HIT_T,
  LAMPS,
  NPCS,
  PROPS,
  SHIELD_END,
  SHIELD_T,
  SHOPS,
  TREES,
  camX,
  inJump,
  jumpY,
  npcX,
  runnerX,
  type Npc,
  type Prop,
} from "./script";

export const LW = 319;

const spr = (name: string, flip = false) => {
  const d = SPR[name];
  return sprite(name, d.rows, d.pal, flip);
};

/**
 * Builds the street once the sign font is available. The delayRender handle is released by the canvas effect only
 * after the first frame has actually been drawn.
 */
const useStreet = () => {
  const [ready, setReady] = useState(streetReady());
  const [handle] = useState(() => (streetReady() ? null : delayRender("pixel street")));
  useEffect(() => {
    if (!handle) return;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try {
        buildStreet(SHOPS, TREES, LAMPS, CARS);
        setReady(true);
      } catch (e) {
        cancelRender(e);
      }
    };
    document.fonts
      .load(`700 11px ${F.sc}`, "仙丹批发")
      .then(finish)
      .catch(finish);
  }, [handle]);
  return { ready, handle };
};

// ---------------------------------------------------------------- props
const barrier = (ctx: Ctx, x: number) => {
  const y = FEET_Y;
  // legs
  rect(ctx, x - 14, y - 18, 2, 19, "#44454D");
  rect(ctx, x + 12, y - 18, 2, 19, "#44454D");
  rect(ctx, x - 16, y, 6, 1, "#33343B");
  rect(ctx, x + 10, y, 6, 1, "#33343B");
  // striped board
  const bx = x - 17;
  const by = y - 24;
  rect(ctx, bx - 1, by - 1, 36, 9, "#3A2F55");
  for (let yy = 0; yy < 7; yy++) {
    for (let xx = 0; xx < 34; xx++) px(ctx, bx + xx, by + yy, (xx + yy) % 8 < 4 ? "#F4C531" : "#7A4FD0");
  }
  rect(ctx, bx, by, 34, 1, "rgba(255,255,255,0.35)");
  // blinking warning lamp
  rect(ctx, x - 1, by - 3, 3, 2, "#FF7A3D");
};

const pad = (ctx: Ctx, x: number, t: number) => {
  const y = FEET_Y - 1;
  rect(ctx, x - 14, y - 1, 28, 3, "#3B2F58");
  for (let xx = 0; xx < 26; xx++) px(ctx, x - 13 + xx, y, (xx + Math.floor(t * 12)) % 6 < 3 ? "#F4C531" : "#8B5BE0");
  // chevrons
  for (const cx of [x - 6, x + 2]) {
    px(ctx, cx, y - 3, "#F7E27A");
    px(ctx, cx + 1, y - 2, "#F7E27A");
    px(ctx, cx, y - 1, "#F7E27A");
  }
};

const drawProp = (ctx: Ctx, p: Prop, cam: number, t: number) => {
  const sx = Math.round(p.x - cam);
  if (sx < -30 || sx > LW + 30) return;
  if (p.kind === "cone") {
    const s = spr("cone");
    blit(ctx, s, sx - Math.floor(s.w / 2), FEET_Y - s.h + 1);
  } else if (p.kind === "ticket") {
    const s = spr("ticket");
    const shake = t >= HIT_T && t < HIT_T + 0.25 ? (Math.floor(t * 24) % 2 ? 1 : -1) : 0;
    blit(ctx, s, sx - Math.floor(s.w / 2) + shake, FEET_Y - s.h + 1);
  } else if (p.kind === "barrier") barrier(ctx, sx);
  else pad(ctx, sx, t);
};

// ---------------------------------------------------------------- characters
const shadowUnder = (ctx: Ctx, x: number, w: number, k = 1) => {
  rect(ctx, x - Math.floor((w * k) / 2), FEET_Y + 1, Math.max(2, Math.round(w * k)), 1, "rgba(40,45,60,0.22)");
};

const drawNpc = (ctx: Ctx, n: Npc, cam: number, t: number) => {
  const x = Math.round(npcX(n, t) - cam);
  if (x < -20 || x > LW + 20) return;
  let name: string = n.kind;
  if (n.kind === "sage") {
    const blink = Math.floor((t * 24) % 70) < 3;
    if (blink) name = "sage_blink";
  }
  const s = spr(name, n.flip);
  const step = n.walk !== 0 ? Math.floor(t * 6) % 2 : Math.floor(t * 2) % 2;
  shadowUnder(ctx, x, s.w * 0.8);
  blit(ctx, s, x - Math.floor(s.w / 2), FEET_Y - s.h + 1 - step);
};

const drawRunner = (ctx: Ctx, cam: number, t: number, drawSprite: boolean) => {
  const x = Math.round(runnerX(t) - cam);
  const up = Math.round(jumpY(t));
  shadowUnder(ctx, x, 14, Math.max(0.4, 1 - up / 40));
  if (!drawSprite) return;
  // hit: blink for half a second
  if (t >= HIT_T && t < HIT_T + 0.5 && Math.floor((t - HIT_T) * 24) % 2 === 1) return;
  const frame = inJump(t) ? 4 : Math.floor(t * 12) % 4;
  const s = spr(`run${frame}`);
  const bob = !inJump(t) && frame % 2 === 1 ? -1 : 0;
  blit(ctx, s, x - Math.floor(s.w / 2), FEET_Y - s.h + 3 - up + bob);
};

/** pixel ring around the runner while the shield is up */
const shieldBubble = (ctx: Ctx, cam: number, t: number) => {
  if (t < SHIELD_T || t >= SHIELD_END) return;
  const cx = Math.round(runnerX(t) - cam);
  const cy = FEET_Y - 14 - Math.round(jumpY(t));
  const r = 17;
  const end = SHIELD_END - t < 0.25 && Math.floor(t * 24) % 2 === 0;
  if (end) return;
  for (let a = 0; a < 64; a++) {
    const ang = (a / 64) * Math.PI * 2;
    const xx = Math.round(cx + Math.cos(ang) * r);
    const yy = Math.round(cy + Math.sin(ang) * (r + 1));
    px(ctx, xx, yy, a % 8 < 5 ? "rgba(124,240,194,0.85)" : "rgba(220,255,240,0.9)");
  }
};

/** coin pickup sparkle: a 4-point star that grows and fades over 4 anim frames */
const sparkle = (ctx: Ctx, x: number, y: number, k: number) => {
  const col = k < 2 ? "#FFF6C2" : "#FFD84D";
  const r = 2 + k;
  px(ctx, x, y, col);
  for (let i = 1; i <= r; i++) {
    if (i > r - 2 || k < 2) {
      px(ctx, x + i, y, col);
      px(ctx, x - i, y, col);
      px(ctx, x, y + i, col);
      px(ctx, x, y - i, col);
    }
  }
};

const drawCoins = (ctx: Ctx, cam: number, t: number) => {
  for (const c of COINS) {
    const sx = Math.round(c.x - cam);
    if (sx < -10 || sx > LW + 10) continue;
    const sy = FEET_Y + Math.round(c.y);
    if (t < c.at - 1e-6) {
      // gentle spin + bob, phase per coin
      const ph = hash2(Math.round(c.x), 1, 9);
      const bob = Math.round(Math.sin((t + ph) * 5) * 1);
      const s =
        c.kind === "shield" ? spr("shield") : spr(["coin", "coin", "coin", "coin2", "coin3", "coin2"][Math.floor((t * 8 + ph * 6) % 6)]);
      blit(ctx, s, sx - 6, sy - 6 + bob);
    } else {
      const k = Math.floor((t - c.at) * 24);
      if (k < 4) sparkle(ctx, sx, sy, k);
    }
  }
};

/** collision burst at the runner's front: red/white rays that grow for 4 anim frames */
const impact = (ctx: Ctx, cam: number, t: number) => {
  if (t < HIT_T - 1e-6 || t >= HIT_T + 5 / 24) return;
  const k = Math.floor((t - HIT_T) * 24 + 1e-6);
  const cx = Math.round(runnerX(HIT_T) - cam) + 8;
  const cy = FEET_Y - 16;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ];
  dirs.forEach(([dx, dy], i) => {
    const len = (i < 4 ? 4 : 3) + k * 2;
    for (let s = 2 + k; s < len + 2; s++) px(ctx, cx + dx * s, cy + dy * s, s % 2 ? "#FF5A47" : "#FFF1E0");
  });
  if (k < 2) rect(ctx, cx - 1, cy - 1, 3, 3, "#FFF1E0");
};

// ---------------------------------------------------------------- the canvas
export const GameCanvas: React.FC<{ t: number; drawRunnerSprite: boolean }> = ({ t, drawRunnerSprite }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const { ready, handle } = useStreet();
  const released = useRef(false);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!ready || !c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const street = buildStreet(SHOPS, TREES, LAMPS, CARS);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, LW, LH);
    const cam = Math.round(camX(t));
    ctx.drawImage(street.far, -Math.round(cam * 0.5), 0);
    ctx.drawImage(street.near, -cam, 0);
    for (const p of PROPS) if (p.kind === "pad") drawProp(ctx, p, cam, t);
    for (const n of NPCS) drawNpc(ctx, n, cam, t);
    for (const p of PROPS) if (p.kind !== "pad") drawProp(ctx, p, cam, t);
    drawCoins(ctx, cam, t);
    drawRunner(ctx, cam, t, drawRunnerSprite);
    shieldBubble(ctx, cam, t);
    impact(ctx, cam, t);
    if (handle !== null && !released.current) {
      released.current = true;
      continueRender(handle);
    }
  }, [ready, t, drawRunnerSprite, handle]);
  return (
    <canvas
      ref={ref}
      width={LW}
      height={LH}
      style={{ position: "absolute", left: 0, top: 0, width: LW * PX, height: LH * PX, imageRendering: "pixelated" }}
    />
  );
};
