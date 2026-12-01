// Whiteboard kinetic type.
// Part A: one label row (whole words replaced in place) + the two banners.
// Part B: lead-in line that tilts in, a big 4-slot word whose glyphs morph one slot at a time (X模X样),
// a top line that grows and swaps words in place, an inline punch word, dims, and a slow text push.
import React from "react";
import { AF, clamp01, cue, easeOutCubic, prog } from "../../theme";
import { A, B, DF, LABEL_LEAD } from "./timing";
import { WB, WbGlyph, WordRow } from "./Words";

// ---------------------------------------------------------------- part A labels
/** label row: measured glyph pitch 198 px, ink ~155 px, row centre y 290, centred on the board */
const LABEL = { cy: 290, size: 163, pitch: 198 };

type Label = { at: number; text: string; colors?: (string | undefined)[] };

const C_ = WB.coral;
const LABELS: Label[] = [
  { at: cue(A.cut), text: "说白了" },
  { at: cue(A.sylIn[0] - LABEL_LEAD), text: "外卖" },
  { at: cue(A.sylIn[1] - LABEL_LEAD), text: "快递" },
  { at: cue(A.sylIn[2] - LABEL_LEAD), text: "加速器" },
  { at: cue(A.banner1), text: "它们本质上就是", colors: [undefined, undefined, C_, C_, C_] },
  { at: cue(A.sylSwap[0] + DF), text: "丹药" },
  { at: cue(A.sylSwap[1] + DF), text: "飞剑" },
  { at: cue(A.sylSwap[2] + DF), text: "神通力" },
  { at: cue(A.banner2), text: "无论装得多务实" },
];

export const LabelRow: React.FC<{ t: number }> = ({ t }) => {
  let idx = -1;
  for (let i = 0; i < LABELS.length; i++) if (t >= LABELS[i].at) idx = i;
  if (idx < 0) return null;
  const l = LABELS[idx];
  return <WordRow text={l.text} cy={LABEL.cy} size={LABEL.size} pitch={LABEL.pitch} colors={l.colors} seed={idx * 10 + 3} />;
};

/** part A content opacity (everything fades 65.45-65.90 leaving the empty board) */
export const partAOpacity = (t: number) => 1 - prog(t, A.fadeFrom, A.fadeTo - A.fadeFrom);

// ---------------------------------------------------------------- part B layout (scale-1 px, measured)
/** top lines: glyph ink ~139 px; measured pitch 161 (lead-in), 150 (装得 / 觉得…), 157 (到头来还不是) */
const TOP = { cy: 361, size: 146, pitch: 150 };
const LEAD = { x0: 270, pitch: 161 };
const DAO = { x0: 255, pitch: 157 };
const BIG = { cy: 617, size: 330, pitch: 355, x0: 245 };
const PUNCH = { size: 262, pitch: 300, gap: 80 };
const bigCx = (i: number) => BIG.x0 + BIG.size / 2 + i * BIG.pitch;
const topCx = (x0: number, i: number) => x0 + TOP.size / 2 + i * TOP.pitch;
/** ink half height of a Noto Sans SC glyph (em) */
const HALF = 0.4775;

/**
 * in-place glyph morph: the old glyph fades out (drifting up a little), the new one rises in from below.
 * cut: the glyph is simply there from `at` (its line handles the entrance); ch "" = empty slot.
 */
type SlotKey = { at: number; ch: string; rise?: number; dur?: number; cut?: boolean };

const Slot: React.FC<{
  t: number;
  keys: SlotKey[];
  cx: number;
  cy: number;
  size: number;
  opacity: number;
  seed: number;
  color?: string;
  outDur?: number;
}> = ({ t, keys, cx, cy, size, opacity, seed, color, outDur = 4 * AF }) => {
  let k = -1;
  for (let i = 0; i < keys.length; i++) if (t >= keys[i].at) k = i;
  if (k < 0) return null;
  const cur = keys[k];
  const prev = k > 0 ? keys[k - 1] : null;
  const dur = cur.dur ?? 5 * AF;
  const q = cur.cut ? 1 : prog(t, cur.at - AF, dur);
  const qIn = easeOutCubic(q);
  const rise = cur.rise ?? size * 0.16;
  const out: React.ReactNode[] = [];
  if (prev && prev.ch && t < cur.at + outDur) {
    const qo = prog(t, cur.at - AF, outDur);
    out.push(
      <WbGlyph key="o" ch={prev.ch} cx={cx} cy={cy} size={size} color={color} opacity={opacity * (1 - qo)} dy={-size * 0.04 * qo} seed={seed + prev.ch.charCodeAt(0) * 0.01} />,
    );
  }
  if (cur.ch) {
    out.push(
      <WbGlyph key="n" ch={cur.ch} cx={cx} cy={cy} size={size} color={color} opacity={opacity * clamp01(q * 1.25)} dy={rise * (1 - qIn)} seed={seed + cur.ch.charCodeAt(0) * 0.01} />,
    );
  }
  return <>{out}</>;
};

/** whole-line appearance: fade in over `dur` while rising 16 px */
const appear = (t: number, at: number, dur = 2 * AF) => {
  const q = prog(t, at - AF, dur + AF);
  return { o: t >= at ? clamp01(q * 1.1) : 0, dy: 16 * (1 - easeOutCubic(q)) };
};

export const BridgeText: React.FC<{ t: number }> = ({ t }) => {
  if (t < cue(B.leadIn)) return null;
  const tLead = cue(B.leadIn);
  const tBig = cue(B.big);
  const tZd = cue(B.zhuangde);
  const tDao = cue(B.dao);

  // ---- lead-in 人类就是喜欢: tilts in (~16 deg -> 0), fades 25 % -> 100 %, drifts up, then is pushed up by the big word
  let lead: React.ReactNode = null;
  if (t < tZd - DF) {
    const x0 = LEAD.x0;
    const rowC = x0 + TOP.size / 2 + 2.5 * LEAD.pitch;
    const rot = 16.5 * Math.exp(-(t - tLead) / 0.33);
    // it also settles from ~4.5 % larger
    const grow = 1 + 0.045 * Math.exp(-(t - tLead) / 0.4);
    const pre = (s: number) => 380 + 227 * Math.exp(-(s - tLead - 0.067) / 0.5);
    const push = easeOutCubic(prog(t, tBig - AF, 0.3));
    const yPre = pre(Math.min(t, tBig));
    const y = t < tBig ? pre(t) : yPre + (TOP.cy - yPre) * push;
    const fade = 0.25 + 0.75 * prog(t, tLead, 0.35);
    const dim = 1 - 0.5 * prog(t, tBig - 2 * DF, 0.12);
    lead = (
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: `${rowC}px ${TOP.cy}px`, transform: `translateY(${(y - TOP.cy).toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${grow.toFixed(4)})`, opacity: fade * dim }}>
        <WordRow text="人类就是喜欢" x0={x0} cy={TOP.cy} size={TOP.size} pitch={LEAD.pitch} seed={41} />
      </div>
    );
  }

  // ---- big word: rises in on 装, then only the changed glyphs morph
  let big: React.ReactNode = null;
  if (t >= tBig) {
    const qIn = prog(t, tBig - AF * 0.5, 0.32);
    const dy = 200 * Math.pow(1 - qIn, 4);
    const rot = 2.7 * Math.pow(1 - qIn, 3);
    // dims to 50 % when the top line grows (神明多), back to full on the second 一 while the top line dims
    const dim = 1 - 0.5 * prog(t, cue(B.shenming) - DF, 2 * DF) + 0.5 * prog(t, cue(B.yi2), 0.15);
    const slots: SlotKey[][] = [
      [
        { at: tBig, ch: "装", cut: true },
        { at: cue(B.da1), ch: "大" },
        { at: cue(B.xiang1), ch: "像" },
        { at: cue(B.yi1), ch: "一" },
      ],
      [{ at: tBig, ch: "模", cut: true }],
      [
        { at: tBig, ch: "作", cut: true },
        { at: cue(B.da2), ch: "大" },
        // both 大 leave on the first 像: this slot stays EMPTY until the second 像 drops in
        { at: cue(B.xiang1), ch: "" },
        { at: cue(B.xiang2), ch: "像", rise: 80, dur: 9 * AF },
        { at: cue(B.yi2), ch: "一" },
      ],
      [{ at: tBig, ch: "样", cut: true }],
    ];
    big = (
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: `${bigCx(1.5)}px ${BIG.cy}px`, transform: `translateY(${dy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)` }}>
        {slots.map((keys, i) => (
          <Slot key={i} t={t} keys={keys} cx={bigCx(i)} cy={BIG.cy} size={BIG.size} opacity={dim} seed={70 + i * 3.3} />
        ))}
      </div>
    );
  }

  // ---- top line: 装得 -> 觉得 + 神明多 (+ inline punch 高尚) -> 自己 / 平常 -> 到头来还不是
  let top: React.ReactNode = null;
  if (t >= tZd && t < tDao) {
    const x0 = 302;
    const a0 = appear(t, tZd);
    const aSm = appear(t, cue(B.shenming), 3 * AF);
    const glyph = (i: number, keys: SlotKey[], o: number, dy: number) => (
      <div key={i} style={{ position: "absolute", left: 0, top: dy, width: 1920, height: 1080, opacity: o }}>
        <Slot t={t} keys={keys} cx={topCx(x0, i)} cy={TOP.cy} size={TOP.size} opacity={1} seed={90 + i * 2.1} outDur={3 * AF} />
      </div>
    );
    const zi = cue(B.zi);
    const lastCx = topCx(x0, 4);
    const punchCx0 = lastCx + TOP.size * HALF + PUNCH.gap + PUNCH.size / 2;
    const punchCy = TOP.cy + TOP.size * HALF - PUNCH.size * HALF + 20;
    const aP = appear(t, cue(B.gao), 4 * AF);
    top = (
      <>
        {glyph(
          0,
          [
            { at: tZd, ch: "装", cut: true },
            { at: cue(B.jue), ch: "觉" },
          ],
          a0.o,
          a0.dy,
        )}
        {glyph(1, [{ at: tZd, ch: "得", cut: true }], a0.o, a0.dy)}
        {glyph(
          2,
          [
            { at: cue(B.shenming), ch: "神", cut: true },
            { at: zi, ch: "" },
            { at: zi + 3 * AF, ch: "自", dur: 4 * AF },
          ],
          aSm.o,
          aSm.dy,
        )}
        {glyph(
          3,
          [
            { at: cue(B.shenming), ch: "明", cut: true },
            { at: zi, ch: "" },
            { at: zi + 3 * AF, ch: "己", dur: 4 * AF },
          ],
          aSm.o,
          aSm.dy,
        )}
        {glyph(4, [{ at: cue(B.shenming), ch: "多", cut: true }], aSm.o, aSm.dy)}
        {t >= cue(B.gao) ? (
          <div style={{ position: "absolute", left: 0, top: aP.dy * 1.6, width: 1920, height: 1080, opacity: aP.o }}>
            {[0, 1].map((i) => (
              <Slot
                key={i}
                t={t}
                keys={[
                  { at: cue(B.gao), ch: "高尚"[i], cut: true },
                  { at: cue(B.ping), ch: "平常"[i] },
                ]}
                cx={punchCx0 + i * PUNCH.pitch}
                cy={punchCy}
                size={PUNCH.size}
                opacity={1}
                seed={120 + i * 2.7}
              />
            ))}
          </div>
        ) : null}
      </>
    );
  }
  if (t >= tDao) {
    // hard switch (the original replaces the whole top line and drops the punch word in one frame)
    const dim = 1 - 0.5 * prog(t, cue(B.yi2), 0.15);
    top = (
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: dim }}>
        <WordRow text="到头来还不是" x0={DAO.x0} cy={TOP.cy} size={TOP.size} pitch={DAO.pitch} seed={150} />
      </div>
    );
  }

  // ---- slow text push (the original's text grows ~5 % from 68.2 s about a point right of centre), then the
  // accelerating punch-in that hands over to the next section's zoom-blur
  const s1 = 1 + 0.05 * prog(t, 68.2, 3.7);
  // measured: +1.1 %, +2.5 %, +4.2 %, +6.4 % on the last display frames (accelerating)
  const kt = Math.max(0, t - 71.833);
  const s2 = 1 + 0.3 * kt + 0.6 * kt * kt;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "1150px 650px", transform: `scale(${s2.toFixed(4)})` }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "1250px 650px", transform: `scale(${s1.toFixed(4)})` }}>
        {lead}
        {big}
        {top}
      </div>
    </div>
  );
};
