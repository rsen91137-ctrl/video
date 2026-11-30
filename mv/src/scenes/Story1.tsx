import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { BigText, Burst, HLyric, HaloRing, OutlineDecor, Pic, Sparkle, VLyric } from "../components";
import { C, F_BLOCK, F_LABEL, F_SANS, clamp, img, popIn } from "../lib";
import { ext, ratio } from "../assets";

const P = (name: string) => ({ src: ext(name), ratio: ratio(name) });
const at = (sceneStart: number) => (s: number) => Math.round((s - sceneStart) * 30);

/* ===================================================================== */
/* Phone: 叮咚 收到云端指令 下凡蓝星 观测凡人习性   (12.5 – 19.9)           */
/* ===================================================================== */
const PH = at(12.5);
const NOTES = [
  { t: PH(13.45), title: "云端", body: "叮咚～" },
  { t: PH(14.6), title: "云端", body: "新指令已送达" },
  { t: PH(16.4), title: "云端", body: "目的地：蓝星" },
  { t: PH(18.2), title: "云端", body: "任务：观测凡人习性" },
];

const Phone: React.FC = () => {
  const frame = useCurrentFrame();
  const rise = interpolate(frame, [0, 14], [700, 0], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
  const grab = interpolate(frame, [PH(19.45), PH(19.9)], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const shown = NOTES.filter((n) => frame >= n.t);
  return (
    <div style={{ position: "absolute", left: 960 - 230, top: 430, width: 460, height: 860, translate: `${-grab * 900}px ${rise + grab * 120}px`, rotate: `${-grab * 14}deg` }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 78, background: "#F6DCCB", boxShadow: "0 18px 0 rgba(0,0,0,0.12)" }} />
      <div style={{ position: "absolute", left: 22, top: 22, right: 22, bottom: 22, borderRadius: 60, background: "linear-gradient(180deg,#B5ECE0,#9ADBD0)", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: "50%", top: 22, width: 130, height: 34, translate: "-50% 0", borderRadius: 20, background: "#22232A" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 78, textAlign: "center", fontFamily: F_LABEL, fontSize: 30, color: "#fff", opacity: 0.9 }}>Mon Nov 30</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 104, textAlign: "center", fontFamily: F_LABEL, fontWeight: 500, fontSize: 128, color: "#fff" }}>07:01</div>
        <div style={{ position: "absolute", left: 24, top: 270, fontFamily: F_SANS, fontWeight: 700, fontSize: 22, color: "#fff", opacity: 0.85 }}>通知中心</div>
        {shown.reverse().map((n, i) => {
          const p = popIn(frame, n.t, 8);
          return (
            <div key={n.t} style={{ position: "absolute", left: 18, right: 18, top: 306 + i * 112, height: 98, borderRadius: 22, background: "rgba(255,255,255,0.88)", display: "flex", alignItems: "center", gap: 14, padding: "0 16px", scale: `${0.85 + 0.15 * p}`, opacity: p }}>
              <div style={{ width: 62, height: 62, borderRadius: 16, background: C.claude, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Burst size={44} color="#fff" />
              </div>
              <div style={{ fontFamily: F_SANS, lineHeight: 1.25 }}>
                <div style={{ fontWeight: 800, fontSize: 25, color: "#333" }}>{n.title}</div>
                <div style={{ fontWeight: 500, fontSize: 25, color: "#555" }}>{n.body}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Hand: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  if (frame < start) return null;
  const x = interpolate(frame, [start, start + 6, start + 14], [-700, 330, -600], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <svg width={760} height={380} style={{ position: "absolute", left: x, top: 640 }} viewBox="0 0 760 380">
      <path d="M0 120 L470 110 C520 108 560 120 590 140 L700 145 C730 147 735 185 700 190 L600 192 L700 205 C735 208 735 248 700 250 L600 250 L690 262 C720 266 720 300 690 302 L590 302 L660 312 C688 316 686 346 658 348 L520 350 C470 352 420 340 380 330 L0 330 Z" fill="#F7EAD8" stroke="#E6D2B8" strokeWidth={4} />
    </svg>
  );
};

export const PhoneScene: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: C.purple, overflow: "hidden" }}>
      <OutlineDecor text="叮咚" x={-40} y={600} size={300} opacity={0.18} />
      <OutlineDecor text="云端" x={1250} y={640} size={260} opacity={0.15} />
      <BigText text="叮" x={70} y={70} size={300} start={PH(13.3)} end={PH(16.2)} font={F_BLOCK} />
      <BigText text="咚" x={380} y={70} size={300} start={PH(13.7)} end={PH(16.2)} font={F_BLOCK} />
      <BigText text="叮" x={560} y={420} size={110} start={PH(13.9)} end={PH(15.6)} font={F_BLOCK} color={C.purpleDeep} shadow="none" />
      <BigText text="咚" x={1450} y={330} size={120} start={PH(14.1)} end={PH(15.6)} font={F_BLOCK} color={C.purpleDeep} shadow="none" />
      <Phone />
      <VLyric lines={["收到云端", "指令"]} x={1840} y={140} size={118} start={PH(14.0)} end={PH(16.25)} perChar={9} />
      <HLyric text="下凡蓝星" x={960} y={80} size={170} start={PH(16.3)} end={PH(18.05)} perChar={9} align="center" />
      <HLyric text="观测凡人习性" x={960} y={80} size={150} start={PH(18.05)} end={PH(19.6)} perChar={6} align="center" />
      <Hand start={PH(19.4)} />
    </AbsoluteFill>
  );
};

/* ===================================================================== */
/* Bed: 惺忪 惺忪 缓存还未清零   (19.9 – 23.9)                              */
/* ===================================================================== */
const BD = at(19.9);

export const BedScene: React.FC = () => {
  const frame = useCurrentFrame();
  const surprised = frame >= BD(22.85);
  const toTeal = interpolate(frame, [BD(23.3), BD(23.9)], [0, 1], clamp);
  const shake = surprised ? Math.sin(frame * 2.2) * interpolate(frame, [BD(22.85), BD(23.2)], [10, 0], clamp) : 0;
  return (
    <AbsoluteFill style={{ background: C.purple, overflow: "hidden" }}>
      <OutlineDecor text="惺忪惺忪" x={-30} y={250} size={210} opacity={0.14} />
      <OutlineDecor text="惺忪" x={60} y={520} size={210} opacity={0.1} />
      <BigText text="惺忪" x={40} y={40} size={330} start={BD(19.95)} end={BD(23.4)} font={F_BLOCK} />
      <BigText text="惺" x={560} y={420} size={120} start={BD(20.5)} end={BD(21.4)} font={F_BLOCK} color={C.purpleDeep} shadow="none" />
      <BigText text="忪" x={1500} y={160} size={120} start={BD(20.8)} end={BD(21.6)} font={F_BLOCK} color={C.purpleDeep} shadow="none" />
      {/* bed behind */}
      <Pic {...P("bed")} x={1240} y={1150} h={640} enterFrom="none" bob={0} />
      {/* character */}
      <div style={{ position: "absolute", inset: 0, translate: `${shake}px 0` }}>
        {!surprised ? (
          <Pic {...P("ch_bed_sleepy")} x={1130} y={980} h={760} enterFrom="none" bob={4} bobSpeed={0.12} />
        ) : (
          <Pic {...P("ch_surprised")} x={1130} y={980} h={760} enterFrom="none" bob={0} />
        )}
      </div>
      {/* blanket in front */}
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d="M 560 1080 C 600 880, 760 820, 980 840 C 1220 860, 1420 820, 1560 860 C 1700 900, 1760 1000, 1780 1080 Z" fill="#9B86C9" />
        <path d="M 620 1080 C 660 930, 800 890, 1000 900 C 1200 910, 1400 880, 1520 920" stroke="#B9A8E0" strokeWidth={10} fill="none" opacity={0.8} />
      </svg>
      {surprised && <Sparkle x={1450} y={300} size={120} start={BD(22.9)} />}
      {surprised && <div style={{ position: "absolute", left: 820, top: 230, fontFamily: F_BLOCK, fontSize: 150, color: "#fff", scale: `${popIn(frame, BD(22.9), 6)}`, rotate: "-12deg" }}>!</div>}
      <VLyric lines={["缓存", "还未清零"]} x={1860} y={150} size={104} start={BD(21.3)} end={BD(23.5)} perChar={6} />
      <AbsoluteFill style={{ background: C.teal, opacity: toTeal }} />
    </AbsoluteFill>
  );
};

/* ===================================================================== */
/* Sneak: 收起光环 开始微服私行   (23.9 – 26.9)                             */
/* ===================================================================== */
const SN = at(23.9);

const CloudFront: React.FC = () => (
  <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
    {[
      [1180, 980, 210], [1400, 900, 250], [1660, 960, 260], [1880, 880, 260], [1500, 1080, 260], [1260, 1090, 220],
    ].map(([x, y, r], i) => (
      <circle key={i} cx={x} cy={y} r={r} fill="#F7F1E3" />
    ))}
    <path d="M 1000 1000 C 1100 930, 1250 900, 1400 920" stroke="#E9DFC9" strokeWidth={10} fill="none" />
  </svg>
);

export const SneakScene: React.FC = () => {
  const frame = useCurrentFrame();
  const haloOff = SN(24.45);
  const leave = interpolate(frame, [SN(25.05), SN(25.6)], [0, -1300], { ...clamp, easing: Easing.in(Easing.cubic) });
  const h = 980, rr = ratio("ch_proud_smile");
  // halo position relative to the sprite (top ~6% of height, centered ~52%)
  const spriteX = 820, spriteBottom = 1150;
  const haloX = spriteX - (h * rr) / 2 + h * rr * 0.6, haloY = spriteBottom - h + h * 0.05;
  const hp = interpolate(frame, [haloOff, haloOff + 14], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const peekIn = interpolate(frame, [SN(26.0), SN(26.5)], [400, 0], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={img("bg_sky_cloud.jpg")} style={{ position: "absolute", inset: 0, width: 1920, height: 1080 }} />
      <div style={{ position: "absolute", inset: 0, translate: `${leave}px 0` }}>
        <Img
          src={img(ext("ch_proud_smile"))}
          style={{ position: "absolute", left: spriteX - (h * rr) / 2, top: spriteBottom - h, height: h, clipPath: frame >= haloOff ? "inset(11% 0 0 0)" : undefined }}
        />
        {frame >= haloOff && frame < haloOff + 16 && (
          <HaloRing x={haloX + hp * 140} y={haloY + hp * 520} w={300 * (1 - hp * 0.8)} style={{ opacity: 1 - hp * 0.6, rotate: `${hp * 40}deg` }} />
        )}
        {frame >= haloOff + 12 && frame < haloOff + 20 && <Sparkle x={haloX + 140} y={haloY + 520} size={90} start={haloOff + 12} />}
      </div>
      {/* peeking from behind a cloud */}
      <div style={{ position: "absolute", inset: 0, translate: `${peekIn}px 0` }}>
        {frame >= SN(26.0) && <Img src={img(ext("ch_peek"))} style={{ position: "absolute", left: 1210, top: 330, height: 760, clipPath: "inset(0 0 0 9%)" }} />}
      </div>
      {frame >= SN(25.9) && <CloudFront />}
      <HLyric text="收起光环" x={110} y={110} size={150} start={SN(24.0)} end={SN(25.05)} perChar={6} />
      <HLyric text="开始微服私行" x={110} y={110} size={150} start={SN(25.05)} end={SN(26.85)} perChar={6} />
    </AbsoluteFill>
  );
};

/* ===================================================================== */
/* Photos: 这无中生有的本领 / 和那呼风唤雨的神情 / 这开天辟地的行径 (26.9–36) */
/* ===================================================================== */
const PS = at(26.9);
const PHOTOS = [
  { src: "photo_create.jpg", t: PS(27.0), rot: -6 },
  { src: "photo_weather.jpg", t: PS(30.0), rot: 5 },
  { src: "photo_build.jpg", t: PS(33.0), rot: -3 },
];

export const PhotosScene: React.FC = () => {
  const frame = useCurrentFrame();
  const idx = PHOTOS.filter((p) => frame >= p.t).length - 1;
  const pan = interpolate(frame, [PHOTOS[1].t - 4, PHOTOS[1].t + 10, PHOTOS[2].t - 4, PHOTOS[2].t + 10], [0, -330, -330, -660], clamp);
  const dark = interpolate(frame, [PS(35.5), PS(36.0)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: C.teal, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 1040, top: -80, width: 560, height: 520, background: "rgba(255,255,255,0.18)", rotate: "12deg" }} />
      <div style={{ position: "absolute", left: 1280, top: 520, width: 420, height: 420, background: "rgba(255,255,255,0.12)", rotate: "-8deg" }} />
      <div style={{ position: "absolute", inset: 0, translate: `${pan}px 0` }}>
        <svg width={3200} height={500} style={{ position: "absolute", left: -200, top: 0 }}>
          <path d="M 0 210 C 600 90, 1300 70, 3200 40" stroke={C.red} strokeWidth={8} fill="none" opacity={0.85} />
          <path d="M 0 150 C 700 60, 1500 30, 3200 0" stroke={C.red} strokeWidth={6} fill="none" opacity={0.6} />
        </svg>
        {PHOTOS.map((p, i) => {
          if (i > idx) return null;
          const drop = interpolate(frame, [p.t, p.t + 10], [-500, 0], { ...clamp, easing: Easing.out(Easing.back(1.3)) });
          const sway = Math.sin((frame - p.t) * 0.08) * 1.5;
          return (
            <div key={p.src} style={{ position: "absolute", left: 250 + i * 330, top: 170, width: 640, height: 600, translate: `0 ${drop}px`, rotate: `${p.rot + sway}deg`, transformOrigin: "50% 0%" }}>
              <div style={{ position: "absolute", inset: 0, background: "#FFFFFF", borderRadius: 6, boxShadow: "0 16px 30px rgba(0,0,0,0.18)" }} />
              <Img src={img(p.src)} style={{ position: "absolute", left: 30, top: 30, width: 580, height: 435, objectFit: "cover" }} />
              <div style={{ position: "absolute", left: 300, top: -14, width: 40, height: 40, borderRadius: 20, background: C.red, boxShadow: "0 4px 0 rgba(0,0,0,0.2)" }} />
            </div>
          );
        })}
      </div>
      <VLyric lines={["这无中生有", "的本领"]} x={1860} y={110} size={104} start={PS(27.0)} end={PS(29.95)} perChar={8} />
      <VLyric lines={["和那呼风唤雨", "的神情"]} x={1860} y={90} size={98} start={PS(30.0)} end={PS(32.95)} perChar={8} />
      <VLyric lines={["这开天辟地", "的行径"]} x={1860} y={110} size={104} start={PS(33.0)} end={PS(35.95)} perChar={8} />
      <AbsoluteFill style={{ background: C.tealDeep, opacity: dark }} />
    </AbsoluteFill>
  );
};

/* ===================================================================== */
/* Realize: 似曾相识 难道说…   (36.0 – 39.0)                               */
/* ===================================================================== */
const RL = at(36.0);

const Bulb: React.FC<{ x: number; y: number; start: number }> = ({ x, y, start }) => {
  const frame = useCurrentFrame();
  if (frame < start) return null;
  const p = popIn(frame, start, 6);
  return (
    <svg width={160} height={220} viewBox="0 0 160 220" style={{ position: "absolute", left: x, top: y, scale: `${p}` }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = -Math.PI / 2 + (i - 2) * 0.55;
        return <line key={i} x1={80 + Math.cos(a) * 82} y1={80 + Math.sin(a) * 82} x2={80 + Math.cos(a) * 108} y2={80 + Math.sin(a) * 108} stroke="#FFF7D6" strokeWidth={9} strokeLinecap="round" />;
      })}
      <circle cx={80} cy={86} r={56} fill="#FFF3B0" stroke="#3A3A3A" strokeWidth={6} />
      <rect x={58} y={140} width={44} height={34} rx={6} fill="#B9B9C2" stroke="#3A3A3A" strokeWidth={6} />
    </svg>
  );
};

export const RealizeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const flash = frame >= RL(38.4);
  const zoom = interpolate(frame, [0, RL(38.4)], [1, 1.08], clamp);
  return (
    <AbsoluteFill style={{ background: flash ? C.yellow : C.tealDeep, overflow: "hidden" }}>
      {!flash && (
        <AbsoluteFill style={{ scale: `${zoom}` }}>
          <Pic {...P("ch_front_calm")} x={900} y={1130} h={1040} enterFrom="none" bob={3} bobSpeed={0.1} />
        </AbsoluteFill>
      )}
      {!flash && <VLyric lines={["似曾相识"]} x={1600} y={170} size={120} start={RL(36.1)} end={RL(38.4)} perChar={9} />}
      {!flash && <HLyric text="难道说……" x={200} y={640} size={84} start={RL(37.0)} end={RL(38.4)} perChar={4} color="rgba(255,255,255,0.55)" shadow="none" />}
      {flash && (
        <>
          <OutlineDecor text="！" x={180} y={80} size={760} opacity={0.3} />
          <Pic {...P("ch_realize")} x={960} y={1110} h={1020} enter={RL(38.4)} enterFrom="pop" bob={0} />
          <Bulb x={1330} y={170} start={RL(38.45)} />
          <Sparkle x={560} y={300} size={110} start={RL(38.5)} />
        </>
      )}
    </AbsoluteFill>
  );
};
