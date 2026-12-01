// The pixel runner sprite `char/pixel_runner` (made by the asset agent): run_<i>.png frames + pixel_runner.json.
// Until pixel_runner.json is in public/, GameCanvas draws the built-in placeholder runner instead.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Img, cancelRender, continueRender, delayRender, getStaticFiles, staticFile } from "remotion";
import { PX } from "./pixel";
import { FEET_Y } from "./street";
import { HIT_T, camX, inJump, jumpY, runnerX } from "./script";

const DIR = "char/pixel_runner";
const JSON_FILE = `${DIR}/pixel_runner.json`;

type Meta = {
  frames: string[];
  jump?: string;
  fps: number;
  /** native sprite height in px and the feet row (px from the top) */
  h?: number;
  feet?: number;
  /** horizontal anchor in px from the left (default: centre) */
  cx?: number;
  w?: number;
};

const listed = () => {
  try {
    return getStaticFiles().map((f) => f.name);
  } catch {
    return [] as string[];
  }
};

/** true when the asset agent has delivered the sprite */
export const hasRunnerSprite = () => listed().includes(JSON_FILE);

const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : undefined);

/** reads pixel_runner.json (any reasonable shape) + the run_<i>.png list */
const parseMeta = (raw: Record<string, unknown>, files: string[]): Meta => {
  const runFiles = files
    .filter((n) => new RegExp(`^${DIR}/run_\\d+\\.png$`).test(n))
    .sort((a, b) => Number(a.match(/(\d+)\.png$/)?.[1]) - Number(b.match(/(\d+)\.png$/)?.[1]))
    .map((n) => n.slice(DIR.length + 1));
  const list = Array.isArray(raw.files) ? raw.files : Array.isArray(raw.frames) ? raw.frames : [];
  const listedFrames = (list as unknown[])
    .map((f) => (typeof f === "string" ? f : typeof f === "object" && f ? String((f as Record<string, unknown>).file ?? "") : ""))
    .filter(Boolean);
  const frames = (listedFrames.length ? listedFrames : runFiles).map((f) => f.split("/").pop() ?? f);
  const size = (raw.size ?? raw.native_size ?? raw.frame_size ?? raw.canvas) as number[] | undefined;
  const anchor = (raw.anchor ?? raw.feet_anchor) as number[] | Record<string, number> | undefined;
  // feet = last row of the boots; ground_y (the asset agent's field) = the row under them
  const ground = num(raw.ground_y);
  let feet: number | undefined = num(raw.feet_y) ?? num(raw.feet) ?? (ground !== undefined ? ground - 1 : undefined);
  let cx: number | undefined = num(raw.center_x) ?? num(raw.cx);
  if (Array.isArray(anchor)) {
    cx = cx ?? num(anchor[0]);
    feet = feet ?? num(anchor[1]);
  } else if (anchor && typeof anchor === "object") {
    cx = cx ?? num(anchor.x);
    feet = feet ?? num(anchor.y);
  }
  const jump = typeof raw.jump === "string" ? raw.jump : files.includes(`${DIR}/jump.png`) ? "jump.png" : undefined;
  return {
    frames,
    jump,
    fps: num(raw.fps) ?? num(raw.suggested_fps) ?? 12,
    w: num(raw.width) ?? num(raw.w) ?? size?.[0],
    h: num(raw.height) ?? num(raw.h) ?? size?.[1],
    feet,
    cx,
  };
};

let META: Meta | null = null;

const useMeta = (enabled: boolean) => {
  const [meta, setMeta] = useState<Meta | null>(META);
  const [handle] = useState(() => (enabled && !META ? delayRender("pixel_runner.json") : null));
  useEffect(() => {
    if (!handle) return;
    fetch(staticFile(JSON_FILE))
      .then((r) => r.json())
      .then((raw: Record<string, unknown>) => {
        META = parseMeta(raw, listed());
        setMeta(META);
      })
      .catch((e) => cancelRender(e));
  }, [handle]);
  // release only after the commit that mounts the frames (their <Img> hold their own delayRender until decoded)
  const released = useRef(false);
  useLayoutEffect(() => {
    if (handle !== null && meta && !released.current) {
      released.current = true;
      continueRender(handle);
    }
  }, [handle, meta]);
  return meta;
};

/** on-screen height of the runner (the original's is ~150 px at 1080p); the native grid is scaled by an integer */
const TARGET_H = 140;

export const RunnerSprite: React.FC<{ t: number }> = ({ t }) => {
  const meta = useMeta(true);
  if (!meta || meta.frames.length === 0) return null;
  const hidden = t >= HIT_T && t < HIT_T + 0.5 && Math.floor((t - HIT_T) * 24) % 2 === 1;
  const jumping = inJump(t) && !!meta.jump;
  const current = jumping ? (meta.jump as string) : meta.frames[Math.floor(t * meta.fps + 1e-6) % meta.frames.length];
  // integer upscale of the native pixel grid when the native height is known
  const nativeH = meta.h ?? 0;
  const k = nativeH > 0 ? Math.max(1, Math.round(TARGET_H / nativeH)) : 0;
  const h = k ? nativeH * k : TARGET_H;
  const w = k && meta.w ? meta.w * k : undefined;
  const feetPx = meta.feet !== undefined && k ? (meta.feet + 1) * k : h;
  const cxPx = meta.cx !== undefined && k ? (meta.cx + 0.5) * k : w !== undefined ? w / 2 : h * 0.4;
  const cam = Math.round(camX(t));
  const x = (Math.round(runnerX(t)) - cam) * PX;
  const y = (FEET_Y + 1 - Math.round(jumpY(t))) * PX;
  const files = meta.jump ? [...meta.frames, meta.jump] : meta.frames;
  // every frame stays mounted (decoded) so frame swaps are instant
  return (
    <>
      {files.map((f) => (
        <Img
          key={f}
          src={staticFile(`${DIR}/${f}`)}
          style={{
            position: "absolute",
            left: Math.round(x - cxPx),
            top: Math.round(y - feetPx),
            height: h,
            width: w,
            imageRendering: "pixelated",
            opacity: f === current && !hidden ? 1 : 0,
          }}
        />
      ))}
    </>
  );
};
