// Verse2 tree scene (song 23.6-27.25 s): flat-vector tree (olive scalloped canopy with squiggle marks, brown trunk with
// tapered bark strokes and a knothole, teal sky; no outlines, no gradients), the halo gag on 收起光环 (a small flat gold
// halo hovering over the canopy crown glints, then is yanked down into the leaves), and the peek from behind the trunk.
// World coordinates = frame px while the camera rests (24.2-25.8 s); Verse2.tsx applies the camera.
import React from "react";
import { POSES, Puppet } from "../../Puppet";
import { AF, cue } from "../../theme";
import { easeOut, hash, pop, ramp } from "./util";

export const TREE = {
  sky: "#57AEB6",
  leaf: "#838740",
  leafInk: "#5C6127",
  bark: "#875039",
  barkInk: "#5A2E1E",
  hole: "#6B3826",
} as const;

type P = readonly [number, number];

/** scalloped edge: resample the polyline every ~step px and join the samples with circular bumps */
const scallop = (pts: P[], step: number, sweep: 0 | 1, seed: number) => {
  const seg: number[] = [0];
  for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = seg[seg.length - 1];
  const at = (d: number): P => {
    let i = 1;
    while (i < seg.length - 1 && seg[i] < d) i++;
    const q = (d - seg[i - 1]) / Math.max(1e-6, seg[i] - seg[i - 1]);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q];
  };
  const samples: P[] = [pts[0]];
  let d = 0;
  let k = 0;
  while (d < total) {
    d = Math.min(total, d + step * (0.78 + 0.44 * hash(seed + k)));
    samples.push(at(d));
    k++;
  }
  let path = "";
  for (let i = 1; i < samples.length; i++) {
    const [x0, y0] = samples[i - 1];
    const [x1, y1] = samples[i];
    const r = (Math.hypot(x1 - x0, y1 - y0) / 2) * (1.04 + 0.3 * hash(seed * 7 + i));
    path += ` A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${sweep} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return { d: path, start: samples[0] };
};

/** filled tapered stroke along a polyline (hand-drawn bark / squiggle look) */
const taper = (pts: P[], wMax: number, wEnd = 0.25) => {
  const n = pts.length;
  const L: string[] = [];
  const R: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const u = i / (n - 1);
    const w = (wMax / 2) * (wEnd + (1 - wEnd) * Math.sin(Math.PI * u));
    const nx = -dy / len;
    const ny = dx / len;
    L.push(`${(pts[i][0] + nx * w).toFixed(1)} ${(pts[i][1] + ny * w).toFixed(1)}`);
    R.push(`${(pts[i][0] - nx * w).toFixed(1)} ${(pts[i][1] - ny * w).toFixed(1)}`);
  }
  return `M${L.join(" L")} L${R.reverse().join(" L")} Z`;
};

/** smooth a polyline with Catmull-Rom samples so tapered strokes curve */
const smooth = (pts: P[], per = 6): P[] => {
  const out: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const s = k / per;
      const s2 = s * s;
      const s3 = s2 * s;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * s + (2 * a - 5 * b + 4 * c - d) * s2 + (-a + 3 * b - 3 * c + d) * s3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

// ------------------------------------------------------------------ static geometry (built once)
const CANOPY_EDGE: P[] = [
  [900, -60], [820, 40], [720, 104], [610, 136], [500, 142], [412, 162], [342, 210], [302, 276], [308, 350],
  [356, 410], [436, 470], [520, 540], [622, 610], [742, 668], [872, 712], [1000, 742], [1110, 772], [1202, 800],
  [1292, 800], [1372, 770], [1470, 752], [1610, 746],
];
const canopyMain = (() => {
  const s = scallop(CANOPY_EDGE, 66, 0, 3);
  return `M900 -520 L${s.start[0]} ${s.start[1]}${s.d} L1660 746 L1660 -520 Z`;
})();
const LOBE_EDGE: P[] = [
  [1176, -40], [1196, 64], [1262, 112], [1336, 142], [1424, 190], [1502, 238], [1572, 284], [1612, 300],
];
const canopyLobe = (() => {
  const s = scallop(LOBE_EDGE, 60, 0, 11);
  return `M1170 -520 L${s.start[0]} ${s.start[1]}${s.d} L1650 300 L1650 -520 Z`;
})();
const RIGHT_EDGE: P[] = [
  [2096, 660], [2156, 712], [2226, 776], [2330, 800], [2440, 792], [2560, 802], [2700, 790], [2860, 800],
];
const canopyRight = (() => {
  const s = scallop(RIGHT_EDGE, 96, 1, 23);
  return `M2090 -520 L${s.start[0]} ${s.start[1]}${s.d} L2900 800 L2900 -520 Z`;
})();

const TRUNK =
  "M1612 -520 L1604 250 L1600 330 C 1598 480 1592 600 1578 672 C 1574 690 1572 700 1572 712 L1572 1060 " +
  "C 1568 1200 1556 1350 1540 1700 L2300 1700 C 2280 1400 2250 1160 2200 900 C 2172 760 2152 620 2150 470 L2140 -520 Z";
const BRANCH_L =
  "M1602 346 C 1540 300 1460 236 1380 196 C 1280 146 1160 92 1078 58 C 1052 48 1050 26 1074 22 " +
  "C 1180 56 1300 104 1420 156 C 1500 192 1560 224 1606 252 Z";
const BRANCH_R = "M2150 300 C 2230 210 2400 40 2560 -120 L2720 -120 C 2560 60 2330 300 2152 490 Z";

const BARK: P[][] = [
  [[1688, -80], [1694, 120], [1712, 330], [1742, 520], [1790, 736]],
  [[1642, 226], [1647, 280], [1651, 332]],
  [[1638, 698], [1672, 770], [1684, 862], [1678, 940], [1660, 994]],
  [[2074, 572], [2096, 650], [2118, 726]],
  [[2116, 764], [2160, 900], [2214, 1060], [2280, 1220]],
  [[2112, 296], [2170, 228], [2258, 140]],
];
const SQUIGGLES: P[][] = [
  [[826, 396], [850, 418], [874, 440]],
  [[928, 344], [936, 358], [946, 374]],
  [[912, 420], [924, 436], [948, 444], [990, 444], [1024, 440], [1060, 436]],
];

const barkPaths = BARK.map((b) => taper(smooth(b), 13, 0.3));
const squigglePaths = SQUIGGLES.map((b) => taper(smooth(b), 19, 0.55));

// ------------------------------------------------------------------ halo gag (收 23.74 起 23.96 光 24.22 环 24.38)
const HALO = { x: 520, y: 82 };

const Halo: React.FC<{ t: number }> = ({ t }) => {
  const yank = cue(24.38);
  if (t > yank + 0.3) return null;
  const bob = 5 * Math.sin((t - 23.6) * 5.2);
  // yank: a tiny anticipation hop, then pulled straight down into the crown (ease-in), tipping over
  const pre = t >= yank - AF && t < yank ? -10 : 0;
  // a sharp pull: most of the drop happens within the first two anim frames
  const q = Math.pow(ramp(t, yank - 0.5 * AF, yank + 2.5 * AF, 0, 1), 1.4);
  const dy = pre + 200 * q;
  const tilt = -8 + 30 * q;
  return (
    <g transform={`translate(${HALO.x} ${(HALO.y + bob * (1 - q) + dy).toFixed(1)}) rotate(${tilt.toFixed(1)})`}>
      <ellipse cx={-4} cy={6} rx={50} ry={14} fill="none" stroke="#D49B1F" strokeWidth={11} />
      <ellipse cx={0} cy={0} rx={50} ry={14} fill="none" stroke="#F5C542" strokeWidth={11} />
    </g>
  );
};

/** white four-point glint on 光 (24.22), at the halo's right end */
const Glint: React.FC<{ t: number }> = ({ t }) => {
  const a = cue(24.22);
  if (t < a - 1e-6 || t > a + 6 * AF) return null;
  const u = (t - a) / (6 * AF);
  const s = Math.sin(Math.PI * Math.min(1, u)) * 1.15;
  const bob = 5 * Math.sin((t - 23.6) * 5.2);
  return (
    <g transform={`translate(${HALO.x + 44} ${HALO.y - 10 + bob}) scale(${s.toFixed(3)}) rotate(${(u * 30).toFixed(1)})`}>
      <path d="M0 -34 C 4 -8 8 -4 34 0 C 8 4 4 8 0 34 C -4 8 -8 4 -34 0 C -8 -4 -4 -8 0 -34 Z" fill="#FFFFFF" />
    </g>
  );
};

/** a few leaves knocked up out of the crown by the yank */
const LeafPuff: React.FC<{ t: number }> = ({ t }) => {
  const a = cue(24.38) + 3 * AF;
  if (t < a || t > a + 0.75) return null;
  const u = t - a;
  const leaves = [
    { vx: -150, vy: -330, r: 17 },
    { vx: 40, vy: -390, r: 14 },
    { vx: 170, vy: -300, r: 15 },
  ];
  return (
    <g>
      {leaves.map((l, i) => {
        const x = HALO.x + l.vx * u;
        const y = 160 + l.vy * u + 900 * u * u;
        const o = ramp(u, 0.45, 0.75, 1, 0);
        return <ellipse key={i} cx={x} cy={y} rx={l.r} ry={l.r * 0.7} fill={TREE.leaf} opacity={o} transform={`rotate(${(u * 400 + i * 60).toFixed(0)} ${x} ${y})`} />;
      })}
    </g>
  );
};

// ------------------------------------------------------------------ the peek (26.43): she pops out where the knothole was
// pose `peek`: head tilted ~69 deg, cut by a straight vertical edge at sprite x = cut_edge.x (occluder on the right);
// placed with that edge on the trunk's (straight) left edge, in front of the trunk so the fingertips grip the bark.
const EDGE_X = 1572; // the trunk's left edge is vertical here (world y 700-1060)
const PEEK_AT = cue(26.43);
const PEEK_S = 0.33;

const Peek: React.FC<{ t: number }> = ({ t }) => {
  const m = POSES.peek;
  if (!m || t < PEEK_AT - 1.2) return null;
  const edge = (m.anchors.cut_edge as { x: number } | undefined)?.x ?? 1005;
  const hb = m.anchors.head_box ?? [198, 367, 1005, 1300];
  const fc = m.anchors.face_center ?? [790, 1010];
  const x0 = EDGE_X - edge * PEEK_S;
  const y0 = 800 - ((hb[1] + hb[3]) / 2) * PEEK_S;
  // pop out from behind the edge: fast slide with one small overshoot, then a tiny curious bob on the beat
  const u = t - PEEK_AT;
  const dx = u < 0 ? 260 : u < 3 * AF ? 260 * (1 - easeOut(u / (3 * AF))) - 14 * easeOut(u / (3 * AF)) : -14 * (1 - easeOut(Math.min(1, (u - 3 * AF) / (3 * AF))));
  const bob = u > 0.2 && ((u - 0.2) / 0.4) % 1 < 0.3 ? -4 : 0;
  const landed = u >= 3 * AF;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        opacity: u < 0 ? 0 : 1,
        // while she slides out, everything right of the trunk edge is still behind the trunk
        clipPath: landed ? undefined : `polygon(-3000px -3000px, ${EDGE_X}px -3000px, ${EDGE_X}px 4000px, -3000px 4000px)`,
      }}
    >
      <Puppet
        pose="peek"
        t={t}
        pin="face"
        x={x0 + fc[0] * PEEK_S + dx}
        y={y0 + fc[1] * PEEK_S + bob}
        scale={PEEK_S}
        face={[{ at: 0, rest: m.base_expression }]}
        breathe={false}
      />
    </div>
  );
};

/** the cyan swoosh that shoots out of the knothole one frame before she appears */
const Swoosh: React.FC<{ t: number }> = ({ t }) => {
  const a = cue(26.4);
  if (t < a - 1e-6 || t >= PEEK_AT) return null;
  return <path d={taper(smooth([[1640, 780], [1606, 820], [1626, 868], [1596, 914], [1560, 950]]), 34, 0.2)} fill="#8CDDE6" />;
};

// ------------------------------------------------------------------ the whole tree world
export const TreeWorld: React.FC<{ t: number; peek?: React.ReactNode }> = ({ t, peek }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080 }}>
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <rect x={-1200} y={-1200} width={4800} height={3600} fill={TREE.sky} />
      <Halo t={t} />
      <path d={canopyRight} fill={TREE.leaf} />
      <path d={canopyMain} fill={TREE.leaf} />
      {squigglePaths.map((d, i) => (
        <path key={i} d={d} fill={TREE.leafInk} />
      ))}
      <LeafPuff t={t} />
      <path d={BRANCH_L} fill={TREE.bark} />
      <path d={canopyLobe} fill={TREE.leaf} />
      <path d={BRANCH_R} fill={TREE.bark} />
    </svg>
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <path d={TRUNK} fill={TREE.bark} />
      {t < PEEK_AT ? <ellipse cx={1612} cy={852} rx={36} ry={116} fill={TREE.hole} /> : null}
      {barkPaths.map((d, i) => (
        <path key={i} d={d} fill={TREE.barkInk} />
      ))}
      <Swoosh t={t} />
    </svg>
    {peek ?? <Peek t={t} />}
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <Glint t={t} />
    </svg>
  </div>
);

// ------------------------------------------------------------------ the tree-scene lyrics (frame space, centred on the canopy)
const LYRIC_WHITE = "#F4F3FC";

const Line: React.FC<{ text: string; cx: number; cy: number; size: number; gap: number; opacity: number }> = ({ text, cx, cy, size, gap, opacity }) => {
  const chars = Array.from(text);
  const adv = size * 0.92 + gap;
  const x0 = cx - (adv * (chars.length - 1)) / 2;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity }}>
      {chars.map((ch, i) => (
        <div
          key={i}
          style={{
            ...pop(size, LYRIC_WHITE, 0.04),
            position: "absolute",
            left: x0 + i * adv,
            top: cy,
            transform: "translate(-50%, -50%)",
            textShadow: "0 3px 6px rgba(0,0,0,0.12)",
          }}
        >
          {ch}
        </div>
      ))}
    </div>
  );
};

/** 收起光环 fades in during the dissolve (23.8), 开始微服私行 replaces it at 25.0, fades at 25.85 */
export const TreeLyrics: React.FC<{ t: number }> = ({ t }) => {
  const swap = cue(24.98);
  if (t < 23.74 || t > 25.98) return null;
  if (t < swap) {
    return <Line text="收起光环" cx={900} cy={628} size={156} gap={48} opacity={ramp(t, 23.75, 23.95, 0, 1)} />;
  }
  return <Line text="开始微服私行" cx={905} cy={626} size={150} gap={4} opacity={ramp(t, 25.84, 25.96, 1, 0)} />;
};
