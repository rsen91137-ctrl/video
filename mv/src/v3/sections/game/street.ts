// The 实机演示 pixel street, drawn procedurally on a real pixel grid (1 logical px = PX screen px).
// Two strips: FAR (distant towers + sky, parallax 0.5) and NEAR (brick facades with green glazed-tile eaves, windows,
// AC units, pipes, doors, the 仙丹批发 shops, street trees with white-painted trunks, lamp posts, sidewalk, curb, road).
// Built once per browser tab (module cache); the sign text needs the font loaded first (see useStreet in GameCanvas).
import { F } from "../../theme";
import { hash2, hline, mix, newCanvas, pixelText, px, rect, rng, shade, vline, type Ctx } from "./pixel";

export const LH = 192; // logical rows (960 screen px)
export const WORLD_W = 1800;
export const FAR_W = 1100;
export const BASE_Y = 156; // building base / sidewalk top
export const CURB_Y = 177;
export const ROAD_Y = 180;
/** feet line of the runner and the NPCs */
export const FEET_Y = 171;

const COL = {
  sky: "#A6CDEB",
  skyLow: "#B8D7EF",
  far: ["#93A3B8", "#8797AD", "#A8B7CA", "#9CABBF"],
  brick: "#D8996F",
  brickL: "#E3AB83",
  brickD: "#C5855D",
  mortar: "#EAC9AB",
  belt: "#F0D6C4",
  beltD: "#E0BFAA",
  stripe: "#C8664D",
  plaster: "#F4E0D3",
  plasterD: "#E6CCBC",
  plasterDirt: "#DCC1AF",
  tile: "#F1E8DA",
  tileLine: "#E2D6C3",
  frame: "#EDE9E3",
  frameD: "#BEB6AC",
  glassT: "#A7C4E1",
  glassM: "#83A5CA",
  glassB: "#6C8DB6",
  refl: "#D0E1F1",
  eaveT: "#5DBAAE",
  eave: "#40A096",
  eaveD: "#2C7E76",
  eaveU: "#1F5B56",
  ac: "#EAEAE7",
  acD: "#C9C9C5",
  acGrill: "#6C707A",
  acDark: "#43474F",
  door: "#4C3A35",
  doorF: "#6E544B",
  doorGlass: "#3F5063",
  pipe: "#EFE6D9",
  pipeD: "#CDBFAD",
  walk: "#D5D8DC",
  walkT: "#E7E9EC",
  walkLine: "#C4C8CE",
  walkD: "#C1C5CB",
  curb: "#F3F3F1",
  curbD: "#A8ADB5",
  road: "#4A515C",
  roadD: "#3D434D",
  trunk: "#8C6C50",
  trunkD: "#67513E",
  trunkL: "#A6866C",
  paint: "#ECEAE4",
  paintD: "#C9C6BF",
  leaf: ["#9CCB8C", "#7DB57B", "#63A06B", "#4C875C", "#3A6B51", "#2B5143"],
  pit: "#8F949B",
  pitD: "#767B83",
  lamp: "#2C3039",
  lampL: "#FFF0B0",
  cable: "#3B404A",
  sign: "#C94A3E",
  signD: "#9C3028",
  signText: "#FCEBD0",
  shopBack: "#4D3732",
  shelf: "#7C5C4A",
};

// ---------------------------------------------------------------- far strip
const buildFar = () => {
  const { c, ctx } = newCanvas(FAR_W, LH);
  for (let y = 0; y < BASE_Y; y++) rect(ctx, 0, y, FAR_W, 1, mix(COL.sky, COL.skyLow, y / BASE_Y));
  const r = rng(7);
  let x = -10;
  while (x < FAR_W) {
    const w = 26 + Math.floor(r() * 40);
    const top = 6 + Math.floor(r() * 60);
    const col = COL.far[Math.floor(r() * COL.far.length)];
    rect(ctx, x, top, w, BASE_Y - top, col);
    rect(ctx, x, top, 2, BASE_Y - top, shade(col, 0.93));
    // window grid
    const wc = shade(col, 0.88);
    for (let yy = top + 5; yy < BASE_Y - 6; yy += 6) {
      for (let xx = x + 4; xx < x + w - 4; xx += 5) if (hash2(xx, yy, 3) > 0.35) rect(ctx, xx, yy, 2, 3, wc);
    }
    x += w + Math.floor(r() * 6);
  }
  return c;
};

// ---------------------------------------------------------------- near-strip pieces
const bricks = (ctx: Ctx, x0: number, y0: number, w: number, h: number, seed: number) => {
  rect(ctx, x0, y0, w, h, COL.mortar);
  for (let y = y0; y < y0 + h; y += 3) {
    const row = Math.floor((y - y0) / 3);
    const off = row % 2 === 0 ? 0 : 3;
    for (let x = x0 - off; x < x0 + w; x += 6) {
      const n = hash2(x, y, seed);
      const col = n < 0.18 ? COL.brickD : n > 0.84 ? COL.brickL : COL.brick;
      const bx = Math.max(x, x0);
      const bw = Math.min(x + 5, x0 + w) - bx;
      rect(ctx, bx, y, bw, Math.min(2, y0 + h - y), col);
    }
  }
};

const windowAt = (ctx: Ctx, x: number, y: number, w: number, h: number) => {
  rect(ctx, x - 1, y - 1, w + 2, h + 3, COL.frameD);
  rect(ctx, x, y, w, h, COL.frame);
  const gx = x + 2;
  const gy = y + 2;
  const gw = w - 4;
  const gh = h - 4;
  for (let yy = 0; yy < gh; yy++) rect(ctx, gx, gy + yy, gw, 1, yy < gh * 0.3 ? COL.glassT : yy < gh * 0.7 ? COL.glassM : COL.glassB);
  // cloud reflection: two soft diagonal strips
  for (let k = 0; k < gh; k++) {
    const a = gx + Math.floor(gw * 0.15) + Math.floor(k * 0.6);
    if (a + 3 < gx + gw) rect(ctx, a, gy + gh - 1 - k, 3, 1, COL.refl);
    const b = a + Math.floor(gw * 0.45);
    if (b + 1 < gx + gw && k < gh * 0.7) rect(ctx, b, gy + gh - 1 - k, 1, 1, COL.refl);
  }
  // mullion + sill
  rect(ctx, x + Math.floor(w / 2) - 1, y, 2, h, COL.frame);
  rect(ctx, x - 2, y + h, w + 4, 1, COL.frame);
  rect(ctx, x - 2, y + h + 1, w + 4, 1, COL.frameD);
};

/** green glazed-tile eave with upturned ends */
const eave = (ctx: Ctx, x: number, y: number, w: number) => {
  rect(ctx, x + 1, y + 1, w - 2, 3, COL.eave);
  for (let xx = x + 1; xx < x + w - 1; xx += 3) rect(ctx, xx, y + 1, 1, 3, COL.eaveD);
  hline(ctx, x + 2, x + w - 3, y, COL.eaveT);
  hline(ctx, x, x + w - 1, y + 4, COL.eaveD);
  hline(ctx, x + 1, x + w - 2, y + 5, COL.eaveU);
  // upturned tips
  px(ctx, x - 1, y - 1, COL.eaveT);
  px(ctx, x, y, COL.eave);
  px(ctx, x + w, y - 1, COL.eaveT);
  px(ctx, x + w - 1, y, COL.eave);
  // shadow on the wall
  rect(ctx, x + 1, y + 6, w - 2, 1, "rgba(80,40,30,0.25)");
};

const acUnit = (ctx: Ctx, x: number, y: number) => {
  rect(ctx, x, y, 20, 12, COL.ac);
  rect(ctx, x, y + 11, 20, 1, COL.acD);
  rect(ctx, x + 19, y, 1, 12, COL.acD);
  // fan
  const cx = x + 13;
  const cy = y + 6;
  for (let dy = -4; dy <= 4; dy++) {
    const half = Math.floor(Math.sqrt(16 - dy * dy + 2));
    rect(ctx, cx - half, cy + dy, half * 2 + 1, 1, COL.acGrill);
  }
  rect(ctx, cx - 1, cy - 1, 3, 3, COL.acDark);
  px(ctx, cx - 3, cy - 2, COL.acDark);
  px(ctx, cx + 3, cy + 2, COL.acDark);
  rect(ctx, x + 2, y + 2, 5, 1, COL.acD);
  rect(ctx, x + 2, y + 4, 5, 1, COL.acD);
  // brackets + drip pipe
  rect(ctx, x + 2, y + 12, 1, 2, COL.acGrill);
  rect(ctx, x + 17, y + 12, 1, 2, COL.acGrill);
};

const door = (ctx: Ctx, x: number, w: number) => {
  const y = 121;
  rect(ctx, x - 1, y - 1, w + 2, BASE_Y - y + 1, COL.doorF);
  rect(ctx, x, y, w, BASE_Y - y, COL.door);
  const half = Math.floor(w / 2);
  for (const dx of [0, half]) {
    rect(ctx, x + dx + 2, y + 2, half - 4, 8, COL.doorGlass);
    // lower grid
    for (let yy = y + 13; yy < BASE_Y - 2; yy += 3) rect(ctx, x + dx + 2, yy, half - 4, 1, "#3A2B27");
    for (let xx = x + dx + 3; xx < x + dx + half - 2; xx += 3) rect(ctx, xx, y + 13, 1, BASE_Y - y - 15, "#3A2B27");
  }
  vline(ctx, x + half, y, BASE_Y - 1, COL.doorF);
};

const pipe = (ctx: Ctx, x: number, y0: number, y1: number) => {
  rect(ctx, x, y0, 2, y1 - y0, COL.pipe);
  rect(ctx, x + 1, y0, 1, y1 - y0, COL.pipeD);
  for (let y = y0 + 10; y < y1; y += 22) rect(ctx, x - 1, y, 4, 1, COL.pipeD);
};

// ---------------------------------------------------------------- shop: 仙丹批发
let SIGN: ReturnType<typeof pixelText> | null = null;

const shopFront = (ctx: Ctx, cx: number, seed: number) => {
  const w = 76;
  const x = cx - w / 2;
  // sign board
  rect(ctx, x - 2, 106, w + 4, 15, COL.signD);
  rect(ctx, x - 1, 107, w + 2, 13, COL.sign);
  hline(ctx, x - 1, x + w, 107, "#DB6A5C");
  if (!SIGN) SIGN = pixelText("仙丹批发", `700 {size} ${F.sc}`, 11, COL.signText, 0.46);
  if (SIGN.w > 0) ctx.drawImage(SIGN.canvas, Math.round(cx - SIGN.w / 2), Math.round(113.5 - SIGN.h / 2));
  // awning (green glazed tiles)
  eave(ctx, x - 3, 121, w + 6);
  // interior
  const iy = 128;
  rect(ctx, x, iy, w, BASE_Y - iy, COL.shopBack);
  rect(ctx, x, iy, w, 1, "#3A2925");
  const r = rng(seed);
  const goods = ["#E9BA4B", "#D9684A", "#80C6B9", "#F3E7C9", "#C9A0E0", "#E9BA4B"];
  for (const sy of [133, 141, 149]) {
    rect(ctx, x + 3, sy + 4, w - 30, 1, COL.shelf);
    for (let gx = x + 4; gx < x + w - 28; gx += 3) {
      if (r() < 0.82) {
        const gc = goods[Math.floor(r() * goods.length)];
        const gh = 2 + Math.floor(r() * 2);
        rect(ctx, gx, sy + 4 - gh, 2, gh, gc);
        if (gc === "#E9BA4B") px(ctx, gx, sy + 4 - gh - 1, gc); // gourd neck
      }
    }
  }
  // drinks cooler on the right
  const kx = x + w - 22;
  rect(ctx, kx, iy + 2, 18, BASE_Y - iy - 2, "#DDE6EC");
  rect(ctx, kx + 2, iy + 4, 14, BASE_Y - iy - 8, "#9EC2D8");
  for (let yy = iy + 6; yy < BASE_Y - 6; yy += 5) {
    for (let xx = kx + 3; xx < kx + 15; xx += 2) px(ctx, xx, yy, ["#E05A4A", "#F2C443", "#5FB7E0", "#7BD08E"][(xx + yy) % 4]);
    rect(ctx, kx + 2, yy + 2, 14, 1, "#BFD6E4");
  }
  // counter with a red cloth
  rect(ctx, x + 2, 146, 30, 10, "#A9483B");
  rect(ctx, x + 2, 146, 30, 2, "#C8574A");
  rect(ctx, x + 2, 155, 30, 1, "#7E342B");
  // a little elixir furnace (丹炉) on the counter
  rect(ctx, x + 12, 141, 8, 5, "#B8862A");
  rect(ctx, x + 11, 140, 10, 1, "#E9BA4B");
  rect(ctx, x + 14, 138, 4, 2, "#E9BA4B");
  px(ctx, x + 13, 146, "#7A5418");
  px(ctx, x + 18, 146, "#7A5418");
};

/** a small white hatchback parked on the road (side view, facing left) */
const car = (ctx: Ctx, x: number) => {
  const y = 170; // roof top; wheels touch the bottom row
  const white = "#F3F3F1";
  const grey = "#C9CDD3";
  const dark = "#3A3F48";
  // cabin (sloped front and back)
  for (let r = 0; r < 7; r++) {
    const l = x + 9 - Math.min(r, 4);
    const rr = x + 27 + Math.floor(r / 2);
    rect(ctx, l, y + r, rr - l, 1, white);
  }
  // windows
  for (let r = 1; r < 6; r++) {
    const l = x + 10 - Math.min(r, 4) + 1;
    rect(ctx, l, y + r, 8, 1, r < 3 ? "#A9C6E4" : "#7FA2C9");
    rect(ctx, l + 9, y + r, x + 26 - (l + 9) + Math.floor(r / 2) - 1, 1, r < 3 ? "#A9C6E4" : "#7FA2C9");
  }
  // body
  rect(ctx, x + 1, y + 7, 34, 8, white);
  rect(ctx, x, y + 8, 36, 6, white);
  rect(ctx, x, y + 12, 36, 2, grey);
  rect(ctx, x + 1, y + 14, 34, 1, "#9EA4AC");
  vline(ctx, x + 18, y + 7, y + 13, grey);
  rect(ctx, x + 12, y + 9, 3, 1, grey);
  rect(ctx, x + 22, y + 9, 3, 1, grey);
  px(ctx, x, y + 9, "#FFE38A");
  px(ctx, x + 35, y + 9, "#E0453A");
  px(ctx, x + 35, y + 10, "#E0453A");
  // wheels
  for (const wx of [x + 7, x + 28]) {
    rect(ctx, wx - 3, y + 13, 7, 5, dark);
    rect(ctx, wx - 2, y + 12, 5, 7, dark);
    rect(ctx, wx - 1, y + 14, 3, 3, "#A3A8B0");
  }
  // shadow on the asphalt
  rect(ctx, x - 1, y + 19, 38, 1, "rgba(20,24,30,0.35)");
};

// ---------------------------------------------------------------- buildings
type Lot = { x: number; w: number; kind: "brick" | "tile" | "gap"; shop?: number; seed: number };

const facade = (ctx: Ctx, lot: Lot) => {
  const { x, w, seed } = lot;
  const r = rng(seed);
  if (lot.kind === "brick") bricks(ctx, x, 0, w, 107, seed);
  else {
    rect(ctx, x, 0, w, 107, COL.tile);
    for (let y = 2; y < 107; y += 4) hline(ctx, x, x + w - 1, y, COL.tileLine);
    for (let y = 0; y < 107; y += 4) for (let xx = x + ((y / 4) % 2) * 3; xx < x + w; xx += 6) px(ctx, xx, y, COL.tileLine);
  }
  // edge shading (the building reads as a volume)
  rect(ctx, x, 0, 2, 107, "rgba(90,50,30,0.16)");
  rect(ctx, x + w - 1, 0, 1, 107, "rgba(255,255,255,0.18)");
  // windows: two per floor (top floor cut by the frame)
  const n = w > 210 ? 3 : 2;
  const ww = Math.min(36, Math.floor((w - 16) / n) - 8);
  const gap = (w - n * ww) / (n + 1);
  for (let i = 0; i < n; i++) {
    const wx = Math.round(x + gap + i * (ww + gap));
    for (const [ey, wy] of [
      [2, 9],
      [68, 75],
    ]) {
      eave(ctx, wx - 4, ey, ww + 8);
      windowAt(ctx, wx, wy, ww, 23);
    }
    if (r() < 0.55) acUnit(ctx, wx + Math.floor(r() * (ww - 18)), 38 + Math.floor(r() * 8));
    else if (r() < 0.5) acUnit(ctx, wx + ww - 10, 101 - 14);
  }
  if (r() < 0.7) pipe(ctx, x + (r() < 0.5 ? 3 : w - 6), 0, 150);
  // ground floor: belt, plaster, red stripe
  rect(ctx, x, 107, w, 2, COL.belt);
  rect(ctx, x, 109, w, 1, COL.beltD);
  rect(ctx, x, 110, w, BASE_Y - 110, COL.plaster);
  rect(ctx, x, 115, w, 1, COL.stripe);
  rect(ctx, x, BASE_Y - 3, w, 3, COL.plasterDirt);
  rect(ctx, x, 110, 2, BASE_Y - 110, COL.plasterD);
  if (lot.shop !== undefined) {
    shopFront(ctx, lot.shop, seed);
    const other = lot.shop - x > w / 2 ? x + 10 : x + w - 34;
    door(ctx, other, 22);
  } else {
    const nd = w > 130 ? 2 : 1;
    for (let i = 0; i < nd; i++) door(ctx, Math.round(x + (w / (nd + 1)) * (i + 1) - 11), 22);
  }
};

// ---------------------------------------------------------------- street trees
/** smooth value noise in [0,1): bilinear blend of hashed lattice values every `cell` px */
const vnoise = (x: number, y: number, cell: number, seed: number) => {
  const gx = Math.floor(x / cell);
  const gy = Math.floor(y / cell);
  const fx = x / cell - gx;
  const fy = y / cell - gy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(gx, gy, seed);
  const b = hash2(gx + 1, gy, seed);
  const c = hash2(gx, gy + 1, seed);
  const d = hash2(gx + 1, gy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const tree = (ctx: Ctx, cx: number, seed: number, scale = 1) => {
  const r = rng(seed);
  const baseY = 166;
  // tree pit + white-painted trunk base
  rect(ctx, cx - 13, baseY - 1, 26, 5, COL.pitD);
  rect(ctx, cx - 12, baseY - 1, 24, 3, COL.pit);
  const topY = Math.round(100 - 6 * scale);
  for (let y = topY; y < baseY; y++) {
    const q = (y - topY) / (baseY - topY);
    const sway = Math.round(Math.sin(q * 2.4 + seed) * 2);
    const tw = q > 0.8 ? 6 : q > 0.4 ? 5 : 4;
    const tx = cx - Math.floor(tw / 2) + sway;
    const painted = y > baseY - 13;
    rect(ctx, tx, y, tw, 1, painted ? COL.paint : COL.trunk);
    px(ctx, tx, y, painted ? COL.paintD : COL.trunkD);
    px(ctx, tx + 1, y, painted ? COL.paint : COL.trunkD);
    if (!painted && hash2(tx + 2, y >> 1, seed) > 0.6) px(ctx, tx + tw - 2, y, COL.trunkL);
    if (!painted && hash2(tx, y >> 1, seed + 1) > 0.8) px(ctx, tx + 2, y, COL.trunkD);
  }
  // three branches up into the canopy
  for (const [dir, len, lean] of [
    [-1, 26, 0.75],
    [1, 24, 0.7],
    [0.25, 18, 0.25],
  ] as [number, number, number][]) {
    let bx = cx + Math.round(dir * 2);
    for (let i = 0; i < len; i++) {
      const y = topY + 6 - i;
      if (hash2(i, Math.round(dir * 10), seed) < lean) bx += Math.sign(dir);
      const bw = i < len * 0.5 ? 3 : 2;
      rect(ctx, bx - 1, y, bw, 1, COL.trunk);
      px(ctx, bx - 1, y, COL.trunkD);
    }
  }
  // canopy: a wide cloud of ellipses with lumpy edges, shaded by large leaf clusters + a vertical gradient,
  // quantised to 6 greens with ordered dithering at the cluster borders
  const half = Math.round(70 * scale);
  const blobs: [number, number, number][] = [];
  for (let i = 0; i < 13; i++) {
    const u = i / 12;
    const bx = cx + (u * 2 - 1) * half * 0.78 + (r() - 0.5) * 14;
    const hump = 1 - Math.abs(u * 2 - 1);
    const by = topY - 22 - hump * 22 + (r() - 0.5) * 12;
    blobs.push([bx, by, (17 + hump * 14 + r() * 8) * scale]);
  }
  const x0 = cx - half - 34;
  const x1 = cx + half + 34;
  const y0 = topY - 90;
  const y1 = topY + 14;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      let inside = -1e9;
      for (const [bx, by, br] of blobs) inside = Math.max(inside, br - Math.hypot((x - bx) / 1.3, y - by));
      const edge = (vnoise(x, y, 4, seed + 1) - 0.5) * 10 + (hash2(x >> 1, y >> 1, seed) - 0.5) * 3;
      const v = inside + edge;
      if (v < 0) continue;
      const vy = (y - (topY - 70)) / 84; // 0 top .. 1 bottom
      const cluster = vnoise(x, y, 9, seed + 7) * 0.65 + vnoise(x, y, 4, seed + 3) * 0.35;
      let k = 0.55 + vy * 2.5 + (cluster - 0.5) * 3.3;
      if (v < 3) k += 0.7; // darker rim
      k += 1.1 * Math.max(0, Math.min(1, (y - (topY - 26)) / 26)); // underside in shadow (gradual)
      k += (BAYER[y & 3][x & 3] / 16 - 0.5) * 0.36;
      const idx = Math.max(0, Math.min(5, Math.floor(k)));
      px(ctx, x, y, COL.leaf[idx]);
    }
  }
};

const lampPost = (ctx: Ctx, x: number, dir: 1 | -1) => {
  rect(ctx, x, 82, 2, 170 - 82, COL.lamp);
  rect(ctx, x - 1, 166, 4, 4, COL.lamp);
  // arm + head
  for (let i = 0; i < 9; i++) px(ctx, x + dir * (i + 1) + (dir < 0 ? 1 : 0), 82 - (i < 3 ? 3 - i : 0), COL.lamp);
  const hx = dir > 0 ? x + 8 : x - 12;
  rect(ctx, hx, 81, 6, 3, COL.lamp);
  rect(ctx, hx + 1, 84, 4, 1, COL.lampL);
  // ground shadow on the sidewalk
  rect(ctx, x + 2, 169, 6, 1, "rgba(60,60,70,0.18)");
};

// ---------------------------------------------------------------- street surface
const surface = (ctx: Ctx) => {
  rect(ctx, 0, BASE_Y, WORLD_W, CURB_Y - BASE_Y, COL.walk);
  hline(ctx, 0, WORLD_W - 1, BASE_Y, COL.walkT);
  hline(ctx, 0, WORLD_W - 1, BASE_Y + 1, COL.walkT);
  for (let x = 0; x < WORLD_W; x += 24) vline(ctx, x, BASE_Y + 2, CURB_Y - 1, COL.walkLine);
  hline(ctx, 0, WORLD_W - 1, 166, COL.walkLine);
  rect(ctx, 0, CURB_Y - 2, WORLD_W, 2, COL.walkD);
  // a few stains
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(hash2(i, 1, 77) * WORLD_W);
    const y = BASE_Y + 3 + Math.floor(hash2(i, 2, 77) * 16);
    rect(ctx, x, y, 2, 1, COL.walkLine);
  }
  rect(ctx, 0, CURB_Y, WORLD_W, 1, COL.curb);
  rect(ctx, 0, CURB_Y + 1, WORLD_W, 2, COL.curbD);
  rect(ctx, 0, ROAD_Y, WORLD_W, LH - ROAD_Y, COL.road);
  rect(ctx, 0, ROAD_Y, WORLD_W, 2, COL.roadD);
  for (let x = 6; x < WORLD_W; x += 40) rect(ctx, x, LH - 4, 18, 1, "#8D939C");
};

/** catenary power cables between two x positions */
const cable = (ctx: Ctx, xa: number, xb: number, y: number, sag: number) => {
  for (let x = xa; x <= xb; x++) {
    const q = (x - xa) / (xb - xa);
    px(ctx, x, Math.round(y + sag * 4 * q * (1 - q)), COL.cable);
  }
};

// ---------------------------------------------------------------- build
export type Street = { far: HTMLCanvasElement; near: HTMLCanvasElement };
let STREET: Street | null = null;
export const streetReady = () => STREET !== null;

export const buildStreet = (shops: number[], trees: number[], lamps: number[], cars: number[] = []): Street => {
  if (STREET) return STREET;
  const far = buildFar();
  const { c, ctx } = newCanvas(WORLD_W, LH);
  // lots
  const lots: Lot[] = [];
  const r = rng(42);
  let x = -24;
  let i = 0;
  const pending = [...shops].sort((a, b) => a - b);
  while (x < WORLD_W) {
    const next = pending[0];
    if (next !== undefined && next - 88 - x < 150) {
      const start = Math.round(next - 88);
      if (start - x >= 14) lots.push({ x, w: start - x, kind: "gap", seed: i++ });
      else if (lots.length) lots[lots.length - 1].w += start - x;
      lots.push({ x: start, w: 176, kind: "brick", shop: next, seed: 100 + i++ });
      x = start + 176;
      pending.shift();
      continue;
    }
    const gapW = r() < 0.55 ? 18 + Math.floor(r() * 22) : 0;
    if (gapW) {
      lots.push({ x, w: gapW, kind: "gap", seed: i++ });
      x += gapW;
    }
    const w = 128 + Math.floor(r() * 50);
    lots.push({ x, w, kind: r() < 0.72 ? "brick" : "tile", seed: 100 + i++ });
    x += w;
  }
  for (const lot of lots) if (lot.kind !== "gap") facade(ctx, lot);
  // gaps: a hint of the alley floor in shadow
  for (const lot of lots) if (lot.kind === "gap") rect(ctx, lot.x, BASE_Y - 6, lot.w, 6, "rgba(70,80,95,0.35)");
  surface(ctx);
  // cables across the upper floors between lamp posts
  for (let k = 0; k + 1 < lamps.length; k++) cable(ctx, lamps[k] + 1, lamps[k + 1] + 1, 56 + (k % 3) * 4, 10);
  for (const lx of lamps) lampPost(ctx, lx, hash2(lx, 1, 5) > 0.5 ? 1 : -1);
  trees.forEach((tx, k) => tree(ctx, tx, 300 + k * 17, 0.92 + hash2(k, 4, 1) * 0.16));
  for (const cx of cars) car(ctx, cx);
  STREET = { far, near: c };
  return STREET;
};
