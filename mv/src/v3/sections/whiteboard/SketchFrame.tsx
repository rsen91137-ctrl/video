// Hand-drawn white marker border of the whiteboard, with line boil (redrawn ~10x per second, as the original).
// Four separate kinked marker strokes that overshoot at the corners, plus one or two doubled strokes per drawing.
import React from "react";
import { rand } from "../../theme";

/** measured corners of the original border at scale 1 (1920x1080 px): TL, TR, BR, BL */
const CORNERS: [number, number][] = [
  [139, 59],
  [1787, 67],
  [1785, 1019],
  [133, 1017],
];
/** centre of the border (zoom origin) */
export const FRAME_C = { x: 962, y: 540 };

type P = [number, number];

/** marker stroke through jittered points: straight runs with slightly rounded kinks (as the original's border) */
const path = (pts: P[]) => {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    // round each kink a little: stop 14 px short, curve through the vertex
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay);
    const l2 = Math.hypot(cx - bx, cy - by);
    const r1 = Math.min(14, l1 / 3) / l1;
    const r2 = Math.min(14, l2 / 3) / l2;
    d += ` L${(bx - (bx - ax) * r1).toFixed(1)} ${(by - (by - ay) * r1).toFixed(1)}`;
    d += ` Q${bx.toFixed(1)} ${by.toFixed(1)} ${(bx + (cx - bx) * r2).toFixed(1)} ${(by + (cy - by) * r2).toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  return d + ` L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
};

/** one edge from a to b, overshooting both corners, `n` inner points with perpendicular wobble */
const edge = (a: P, b: P, seed: number, n: number, wobble: number, over: [number, number], from = 0, to = 1): P[] => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  // perpendicular
  const px = -uy;
  const py = ux;
  const pts: P[] = [];
  const s0 = from * len - (from === 0 ? over[0] : 0);
  const s1 = to * len + (to === 1 ? over[1] : 0);
  for (let i = 0; i <= n + 1; i++) {
    // uneven vertex spacing, perpendicular jitter of +-wobble (the original wanders +-10-15 px with a few kinks)
    const jitterU = i === 0 || i === n + 1 ? 0 : (rand(seed * 4.3 + i * 2.7) - 0.5) * 0.5 / (n + 1);
    const u = i / (n + 1) + jitterU;
    const sPos = s0 + (s1 - s0) * u;
    const end = i === 0 || i === n + 1;
    const w = (rand(seed * 7.3 + i * 1.91) - 0.5) * 2 * wobble * (end ? 0.35 : 1);
    pts.push([a[0] + ux * sPos + px * w, a[1] + uy * sPos + py * w]);
  }
  return pts;
};

export const SketchFrame: React.FC<{ t: number; scale: number; opacity?: number }> = ({ t, scale, opacity = 1 }) => {
  // boil step: the original redraws every 3 display frames
  const k = Math.floor(t * 10 + 1e-6);
  const seed = 11 + k * 17.13;
  const strokes: { d: string; w: number; o: number }[] = [];
  for (let e = 0; e < 4; e++) {
    const a = CORNERS[e];
    const b = CORNERS[(e + 1) % 4];
    const horizontal = e % 2 === 0;
    const over: [number, number] = [4 + rand(seed + e * 2.3) * 12, 4 + rand(seed + e * 4.1) * 12];
    const pts = edge(a, b, seed + e * 31.7, horizontal ? 4 : 3, horizontal ? 15 : 13, over);
    strokes.push({ d: path(pts), w: horizontal ? 7.5 : 8, o: 0.9 });
  }
  // one or two short doubled strokes near a corner (the marker went over the line twice)
  const nDouble = rand(seed * 1.7) > 0.45 ? 2 : 1;
  for (let j = 0; j < nDouble; j++) {
    const e = Math.floor(rand(seed * 2.9 + j * 5.3) * 4);
    const a = CORNERS[e];
    const b = CORNERS[(e + 1) % 4];
    const atStart = rand(seed * 4.4 + j) > 0.5;
    const span = 0.15 + rand(seed * 6.1 + j) * 0.25;
    const from = atStart ? 0 : 1 - span;
    const to = atStart ? span : 1;
    const off = (rand(seed * 8.8 + j) > 0.5 ? 1 : -1) * (5 + rand(seed * 9.9 + j) * 5);
    const pts = edge(a, b, seed + 101 + j * 13, 1, 5, [6, 6], from, to).map(([x, y]): P => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      return [x - (dy / len) * off, y + (dx / len) * off];
    });
    strokes.push({ d: path(pts), w: 6, o: 0.8 });
  }
  return (
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        overflow: "visible",
        opacity,
        transformOrigin: `${FRAME_C.x}px ${FRAME_C.y}px`,
        transform: `scale(${scale})`,
        filter: "blur(1px)",
      }}
    >
      {strokes.map((s, i) => (
        <path key={i} d={s.d} fill="none" stroke="#FFFFFF" strokeOpacity={s.o} strokeWidth={s.w} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
};
