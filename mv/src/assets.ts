import sizes from "./assets.json";

const S = sizes as Record<string, number[]>;

/** width/height ratio of an exported asset (name without extension) */
export const ratio = (name: string) => {
  const s = S[name];
  if (!s) throw new Error(`unknown asset ${name}`);
  return s[0] / s[1];
};

export const ext = (name: string) => (name.startsWith("bg_") || name.startsWith("photo_") || name === "ref_sheet" ? `${name}.jpg` : `${name}.webp`);
