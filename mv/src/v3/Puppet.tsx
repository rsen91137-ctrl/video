// Manifest-driven character puppet (design B "Claude娘").
// A pose = base_cut.png (RGBA, full canvas) + face patches (RGBA crops placed at x,y on the canvas).
// Assets: public/char/<pose>/{base_cut.png,<expr>.png}; manifest: src/v3/char/<pose>.json (see char/README.md).
import React from "react";
import { Img, staticFile } from "remotion";
import bustPoint from "./char/bust_point.json";
import bustSing from "./char/bust_sing.json";
import fullFront from "./char/full_front.json";
import {
  AF,
  C,
  F,
  beatIndex,
  beatStart,
  easeInCubic,
  easeInOutQuad,
  easeOutBack,
  easeOutCubic,
  easeOutQuad,
  prog,
  type Syl,
} from "./theme";

// ---------------------------------------------------------------- manifests
export type ExprPatch = { patch: string; x: number; y: number; w: number; h: number };
export type PoseManifest = {
  pose: string;
  canvas: number[];
  base_expression: string;
  base_cut: string;
  expressions: Record<string, ExprPatch>;
  anchors: {
    face_center?: number[];
    mouth?: number[];
    chin?: number[];
    head_box?: number[];
    eyes?: { image_left: number[]; image_right: number[] };
    feet_baseline_y?: number;
    center_x?: number;
    [k: string]: unknown;
  };
};

/** Registry: add one line per new pose after copying its assets (char/README.md). */
export const POSES: Record<string, PoseManifest> = {
  bust_point: bustPoint as unknown as PoseManifest,
  bust_sing: bustSing as unknown as PoseManifest,
  full_front: fullFront as unknown as PoseManifest,
};

const baseName = (p: string) => p.split("/").pop() ?? p;
const srcOf = (pose: string, file: string) => staticFile(`char/${pose}/${baseName(file)}`);

type Pin = "face" | "eyes" | "feet" | "mouth";
const pinOf = (m: PoseManifest, pin: Pin): [number, number] => {
  const a = m.anchors;
  if (pin === "eyes" && a.eyes) {
    return [(a.eyes.image_left[0] + a.eyes.image_right[0]) / 2, (a.eyes.image_left[1] + a.eyes.image_right[1]) / 2];
  }
  if (pin === "feet") return [a.center_x ?? m.canvas[0] / 2, a.feet_baseline_y ?? m.canvas[1]];
  if (pin === "mouth" && a.mouth) return [a.mouth[0], a.mouth[1]];
  const fc = a.face_center ?? [m.canvas[0] / 2, m.canvas[1] / 4];
  return [fc[0], fc[1]];
};

// ---------------------------------------------------------------- face timeline + lip-sync
export type FaceKey = {
  /** song seconds from which this key applies */
  at: number;
  /** expression while no syllable is open (closed mouth / held face) */
  rest: string;
  /** expression for open a/e/i syllables; omit = no lip-sync (rest is held) */
  open?: string;
  /** expression for o/u syllables (default: open) */
  o?: string;
  /** keep the rest expression's eyes and swap only the mouth region */
  keepEyes?: boolean;
};

/** open mouth from onset (1 anim frame early) until min(max(end, onset+0.16), next onset - 0.04) */
export const lipShape = (syls: Syl[] | undefined, t: number): "open" | "o" | null => {
  if (!syls) return null;
  for (let i = 0; i < syls.length; i++) {
    const s = syls[i];
    const next = syls[i + 1];
    const until = Math.min(Math.max(s.end, s.start + 0.16), next ? next.start - 0.04 : Infinity);
    if (t >= s.start - 0.03 && t < until) return s.vowel === "o" || s.vowel === "u" ? "o" : "open";
  }
  return null;
};

// ---------------------------------------------------------------- beat motion
/** bust_point hop: up `amp` px in 2 anim frames, eased back over 6 */
const hopCurve = (dt: number) => {
  if (dt < 0) return 0;
  if (dt < 2 * AF) return easeOutQuad(dt / (2 * AF));
  if (dt < 8 * AF) return 1 - easeInOutQuad((dt - 2 * AF) / (6 * AF));
  return 0;
};

export type BeatMotion = {
  kind: "hop" | "dip";
  from: number;
  to: number;
  /** px: hop goes up, dip goes down */
  amp?: number;
  /** degrees of alternating rock per beat (dip) */
  rock?: number;
};

const beatOffset = (b: BeatMotion | undefined, t: number) => {
  if (!b || t < b.from || t >= b.to) return { dy: 0, rot: 0 };
  const k = beatIndex(t);
  if (beatStart(k) < b.from - 1e-6) return { dy: 0, rot: 0 };
  const dt = t - beatStart(k);
  const amp = b.amp ?? (b.kind === "hop" ? 18 : 28);
  const dy = (b.kind === "hop" ? -amp : amp) * hopCurve(dt);
  let rot = 0;
  if (b.rock) {
    const side = k % 2 === 0 ? 1 : -1;
    const firstBeat = beatStart(k - 1) < b.from - 1e-6;
    const prev = firstBeat ? 0 : -side;
    rot = b.rock * (prev + (side - prev) * easeOutQuad(Math.min(1, dt / (3 * AF))));
  }
  return { dy, rot };
};

// ---------------------------------------------------------------- component
export type Shadow =
  | { kind: "silhouette"; dx: number; dy: number }
  | { kind: "soft"; dx: number; dy: number; blur?: number; opacity?: number };

export type PuppetProps = {
  pose: string;
  /** song time (24 fps grid) */
  t: number;
  /** the pose anchor `pin` lands on screen (x, y) at rest */
  x: number;
  y: number;
  pin?: Pin;
  /** sprite px -> screen px */
  scale: number;
  face: FaceKey[];
  syls?: Syl[];
  /** blink starts (s); 3 anim frames, only while the mouth rests */
  blinks?: number[];
  beat?: BeatMotion;
  /** rise from below: dist px, ease-out with a small overshoot; dx = horizontal drift into place */
  enter?: { at: number; dur: number; dist?: number; dx?: number };
  /** sink: ease-in */
  exit?: { at: number; dur: number; dist?: number; dx?: number };
  shadow?: Shadow;
  breathe?: boolean;
  /** extra static offset (e.g. camera moves) */
  dx?: number;
  dy?: number;
  opacity?: number;
};

const layer: React.CSSProperties = { position: "absolute", left: 0, top: 0 };

export const Puppet: React.FC<PuppetProps> = (p) => {
  const { t } = p;
  const m = POSES[p.pose];
  if (p.enter && t < p.enter.at) return null;
  if (p.exit && t >= p.exit.at + p.exit.dur) return null;

  // entrance / exit offsets
  let ox = p.dx ?? 0;
  let oy = p.dy ?? 0;
  if (p.enter) {
    const q = prog(t, p.enter.at, p.enter.dur);
    oy += (p.enter.dist ?? 700) * (1 - easeOutBack(q, 1.1));
    ox += (p.enter.dx ?? 0) * (1 - easeOutCubic(q));
  }
  if (p.exit && t >= p.exit.at) {
    const q = easeInCubic(prog(t, p.exit.at, p.exit.dur));
    oy += (p.exit.dist ?? 900) * q;
    ox += (p.exit.dx ?? 0) * q;
  }
  const bm = beatOffset(p.beat, t);
  oy += bm.dy;

  if (!m) return <Placeholder {...p} ox={ox} oy={oy} />;

  const [cw, ch] = m.canvas;
  const s = p.scale;
  const [px, py] = pinOf(m, p.pin ?? "face");
  const X = p.x - px * s + ox;
  const Y = p.y - py * s + oy;

  // ---- expression at t
  let key = p.face[0];
  for (const k of p.face) if (k.at <= t + 1e-6) key = k;
  let mouth = key.rest;
  if (key.open) {
    const shape = lipShape(p.syls, t);
    if (shape) mouth = shape === "o" ? (key.o ?? key.open) : key.open;
  }
  let eyes = key.keepEyes ? key.rest : mouth;
  if (p.blinks && m.expressions.blink && mouth === key.rest) {
    if (p.blinks.some((b) => t >= b - 1e-6 && t < b + 3 * AF)) eyes = mouth = "blink";
  }
  const has = (e: string) => e === m.base_expression || !!m.expressions[e];
  if (!has(eyes)) eyes = m.base_expression;
  if (!has(mouth)) mouth = eyes;

  // motion pivots (sprite px): rock around the frame-bottom point under the face, breathe from the canvas bottom
  const pivotY = Math.min(ch, (1080 - Y) / s);
  const breath = p.breathe === false ? 1 : 1 + 0.003 * (1 - Math.cos((2 * Math.PI * t) / 3.2));
  const base = srcOf(p.pose, m.base_cut);
  const box: React.CSSProperties = { ...layer, width: cw, height: ch };

  const mouthAnchor = m.anchors.mouth ?? pinOf(m, "face");
  const hb = m.anchors.head_box ?? [0, 0, cw, ch];
  const headW = hb[2] - hb[0];
  const rx = headW * 0.125;
  const ry = headW * 0.092;
  const mask = `radial-gradient(ellipse ${rx}px ${ry}px at ${mouthAnchor[0]}px ${mouthAnchor[1] + 6}px, #000 82%, rgba(0,0,0,0) 100%)`;

  const exprImg = (e: string, style?: React.CSSProperties) => {
    if (e === m.base_expression) return <Img src={base} style={{ ...box, ...style }} />;
    const ex = m.expressions[e];
    return <Img src={srcOf(p.pose, ex.patch)} style={{ ...layer, left: ex.x, top: ex.y, width: ex.w, height: ex.h, ...style }} />;
  };

  let shadowEl: React.ReactNode = null;
  if (p.shadow?.kind === "silhouette") {
    // solid charcoal #242428 copy (brightness(0) -> black, invert(0.141) -> #242424)
    shadowEl = <Img src={base} style={{ ...box, left: p.shadow.dx / s, top: p.shadow.dy / s, filter: "brightness(0) invert(0.141)" }} />;
  } else if (p.shadow?.kind === "soft") {
    const blur = (p.shadow.blur ?? 10) / s;
    shadowEl = (
      <Img
        src={base}
        style={{ ...box, left: p.shadow.dx / s, top: p.shadow.dy / s, filter: `brightness(0) blur(${blur}px)`, opacity: p.shadow.opacity ?? 0.22 }}
      />
    );
  }

  return (
    <div style={{ ...box, transformOrigin: "0 0", transform: `translate(${X}px, ${Y}px) scale(${s})`, opacity: p.opacity ?? 1 }}>
      <div style={{ ...box, transformOrigin: `${px}px ${pivotY}px`, transform: `rotate(${bm.rot}deg)` }}>
        <div style={{ ...box, transformOrigin: `${px}px ${ch}px`, transform: `scaleY(${breath})` }}>
          {shadowEl}
          <Img src={base} style={box} />
          {/* every patch stays mounted (decoded) so swaps are instant hard cuts */}
          {Object.keys(m.expressions).map((e) => (
            <React.Fragment key={e}>{exprImg(e, { opacity: e === eyes ? 1 : 0 })}</React.Fragment>
          ))}
          {mouth !== eyes ? <div style={{ ...box, WebkitMaskImage: mask, maskImage: mask }}>{exprImg(mouth)}</div> : null}
        </div>
      </div>
    </div>
  );
};

/** neutral stand-in for a pose whose assets are not copied yet */
const Placeholder: React.FC<PuppetProps & { ox: number; oy: number }> = (p) => {
  const w = 560;
  const h = 760;
  return (
    <div
      style={{
        ...layer,
        left: p.x - w / 2 + p.ox,
        top: p.y - 160 + p.oy,
        width: w,
        height: h,
        borderRadius: 40,
        background: "rgba(36,36,40,0.35)",
        color: C.white,
        fontFamily: F.tag,
        fontWeight: 300,
        fontSize: 48,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {p.pose}
    </div>
  );
};
