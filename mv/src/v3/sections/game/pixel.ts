// Pixel-art helpers for the 实机演示 game: one logical pixel = PX screen px, drawn crisp (image-rendering: pixelated).
// Sprites are ASCII grids + a palette, compiled once to offscreen canvases.

/** screen px per logical pixel */
export const PX = 5;

/** deterministic PRNG (mulberry32) */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** hash noise in [0,1) for integer coords */
export const hash2 = (x: number, y: number, seed = 0) => {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

export type Palette = Record<string, string>;

export type Sprite = { w: number; h: number; canvas: HTMLCanvasElement };

const cache = new Map<string, Sprite>();

/** ASCII rows -> canvas; '.' and ' ' are transparent; unknown chars throw (catches typos early) */
export const sprite = (key: string, rows: string[], pal: Palette, flip = false): Sprite => {
  const ck = key + (flip ? ":f" : "");
  const hit = cache.get(ck);
  if (hit) return hit;
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no 2d context");
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const c = row[x];
      if (c === "." || c === " ") continue;
      const col = pal[c];
      if (!col) throw new Error(`sprite ${key}: no colour for '${c}' (row ${y})`);
      ctx.fillStyle = col;
      ctx.fillRect(flip ? w - 1 - x : x, y, 1, 1);
    }
  }
  const s = { w, h, canvas };
  cache.set(ck, s);
  return s;
};

/** draw a sprite with its top-left at integer (x, y) */
export const blit = (ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number) => {
  ctx.drawImage(s.canvas, Math.round(x), Math.round(y));
};

// ---------------------------------------------------------------- colours
export const hex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const rgbOf = (c: string): [number, number, number] => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** mix two hex colours */
export const mix = (a: string, b: string, q: number) => {
  const A = rgbOf(a);
  const B = rgbOf(b);
  return hex(A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q);
};
/** multiply brightness */
export const shade = (c: string, k: number) => {
  const A = rgbOf(c);
  return hex(A[0] * k, A[1] * k, A[2] * k);
};

// ---------------------------------------------------------------- canvas drawing primitives (logical px)
export type Ctx = CanvasRenderingContext2D;
export const rect = (ctx: Ctx, x: number, y: number, w: number, h: number, col: string) => {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
export const px = (ctx: Ctx, x: number, y: number, col: string) => rect(ctx, x, y, 1, 1, col);
export const hline = (ctx: Ctx, x0: number, x1: number, y: number, col: string) => rect(ctx, x0, y, x1 - x0 + 1, 1, col);
export const vline = (ctx: Ctx, x: number, y0: number, y1: number, col: string) => rect(ctx, x, y0, 1, y1 - y0 + 1, col);

/** filled disc of radius r (pixel-art circle) */
export const disc = (ctx: Ctx, cx: number, cy: number, r: number, col: string) => {
  ctx.fillStyle = col;
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y + r * 0.6));
    ctx.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
  }
};

export const newCanvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("no 2d context");
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
};

/**
 * Text rasterised onto the pixel grid: drawn with the (already loaded) font at `size` logical px, then the alpha is
 * thresholded so every pixel is either fully on or off (no anti-aliasing), coloured `col`.
 */
export const pixelText = (text: string, font: string, size: number, col: string, threshold = 0.42) => {
  const pad = 4;
  const probe = newCanvas(8, 8).ctx;
  probe.font = font.replace("{size}", `${size}px`);
  const w = Math.ceil(probe.measureText(text).width) + pad * 2;
  const h = Math.ceil(size * 1.3) + pad * 2;
  const { c, ctx } = newCanvas(w, h);
  ctx.font = font.replace("{size}", `${size}px`);
  ctx.textBaseline = "top";
  ctx.fillStyle = "#000";
  ctx.fillText(text, pad, pad);
  const img = ctx.getImageData(0, 0, w, h);
  const [r, g, b] = rgbOf(col);
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const on = img.data[i + 3] / 255 >= threshold;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = on ? 255 : 0;
      if (on) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  if (maxX < 0) return { canvas: c, w: 0, h: 0, ox: 0, oy: 0 };
  const out = newCanvas(maxX - minX + 1, maxY - minY + 1);
  out.ctx.drawImage(c, -minX, -minY);
  return { canvas: out.c, w: maxX - minX + 1, h: maxY - minY + 1, ox: minX, oy: minY };
};
