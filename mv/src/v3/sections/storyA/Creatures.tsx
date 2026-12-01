// Foreground audience for the HQ shot: our haloed "primitive humans" (Observer) as dark, back-lit silhouettes
// with a pale face disc turned toward her, heavily defocused (the original's bean creatures with antennae).
import React from "react";
import { Observer } from "../../Observers";
import { C } from "../../theme";

export const FgCreature: React.FC<{
  /** feet centre (frame px) */
  x: number;
  y: number;
  scale: number;
  /** +1 = looks to the right (toward a figure right of it), -1 = looks left */
  face: 1 | -1;
  blur?: number;
  tilt?: number;
  opacity?: number;
}> = ({ x, y, scale, face, blur = 10, tilt = 0, opacity = 1 }) => {
  const fx = 120 + face * 24;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, filter: blur > 0 ? `blur(${blur}px)` : undefined, opacity }}>
      <Observer x={x} y={y} scale={scale} fill="#2B2E37" shadow={null} halo={false} tilt={tilt} />
      <svg
        width={240}
        height={560}
        viewBox="0 -40 240 560"
        style={{ position: "absolute", left: x - 120 * scale, top: y - 520 * scale, overflow: "visible", transformOrigin: "0 0", transform: `scale(${scale})` }}
      >
        <g transform={`rotate(${tilt} 120 520)`}>
          {/* small flat halo (thinner than the chorus observers': these are big and close) */}
          <ellipse cx={118} cy={22} rx={34} ry={9} fill="none" stroke={C.haloShadow} strokeWidth={6} />
          <ellipse cx={120} cy={19} rx={34} ry={9} fill="none" stroke={C.halo} strokeWidth={6} />
          {/* lit face disc (the hologram lights them from the front) */}
          <ellipse cx={fx} cy={118} rx={50} ry={56} fill="#D8D4CC" />
          <ellipse cx={fx - face * 10} cy={124} rx={40} ry={44} fill="#E6E2DA" />
          <ellipse cx={fx - 17} cy={116} rx={6.5} ry={9} fill="#4A4A52" />
          <ellipse cx={fx + 17} cy={116} rx={6.5} ry={9} fill="#4A4A52" />
          {/* faint rim light on the far side of the body */}
          <path d={face > 0 ? "M176 230 C 186 300 190 380 190 470" : "M64 230 C 54 300 50 380 50 470"} stroke={C.observer} strokeOpacity={0.35} strokeWidth={8} fill="none" />
        </g>
      </svg>
    </div>
  );
};
