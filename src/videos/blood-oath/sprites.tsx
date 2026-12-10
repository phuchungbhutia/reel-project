import React from "react";

/** Pixel rect helper (216x384 logical framebuffer, upscaled 5x to 1080x1920). */
export const R: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  opacity?: number;
}> = ({ x, y, w, h, fill, opacity }) => (
  <rect x={x} y={y} width={Math.max(0, w)} height={Math.max(0, h)} fill={fill} opacity={opacity} />
);

export type Pose =
  | "stand"
  | "walk"
  | "kneel"
  | "aim"
  | "slump"
  | "oath"
  | "reach"
  | "sit"
  | "lean";

const PersonProps = {
  x: 0,
  y: 300,
  h: 80,
  frame: 0,
  pose: "stand" as Pose,
  skin: "#d2924f",
  hair: "#2c2140",
  uniform: "#a08b57",
  pants: "#7d6b48",
  cap: true,
  facing: 1,
  greyHair: false,
  showMark: false,
};

/**
 * Original chibi pixel sprite (big head, axis-aligned rects, crisp edges).
 * x = centre, y = feet ground line, h = total height in logical px.
 */
export const Person: React.FC<{
  x: number;
  y: number;
  h: number;
  frame: number;
  pose?: Pose;
  skin?: string;
  hair?: string;
  uniform?: string;
  pants?: string;
  cap?: boolean;
  facing?: number;
  greyHair?: boolean;
  showMark?: boolean;
}> = (p) => {
  const skin = p.skin ?? PersonProps.skin;
  const hair = p.hair ?? PersonProps.hair;
  const uniform = p.uniform ?? PersonProps.uniform;
  const pants = p.pants ?? PersonProps.pants;
  const cap = p.cap ?? true;
  const facing = p.facing ?? 1;
  const greyHair = p.greyHair ?? false;
  const showMark = p.showMark ?? false;
  const pose = p.pose ?? "stand";
  const { x, y, h, frame } = p;

  const headW = Math.round(h * 0.3);
  const headH = Math.round(h * 0.3);
  const torsoW = Math.round(h * 0.36);
  const walkPhase = Math.floor(frame / 7) % 2;
  const bob = pose === "walk" ? walkPhase * Math.max(1, h * 0.02) : 0;
  const kneeling = pose === "kneel" || pose === "oath";
  const slumped = pose === "slump";
  const hipY = kneeling ? y - h * 0.2 : slumped ? y - h * 0.3 : y - h * 0.34;
  const headTop = hipY - h * 0.62 - bob;
  const headX = x - headW / 2 + (slumped ? facing * headW * 0.18 : 0);
  const headDrop = slumped ? h * 0.05 : 0;
  const torsoTop = headTop + headH + headDrop - h * 0.02;
  const torsoH = Math.max(4, hipY - torsoTop);
  const armW = Math.max(2, h * 0.09);
  const legH = Math.max(2, y - hipY);

  return (
    <g shapeRendering="crispEdges">
      {/* legs */}
      {kneeling ? (
        <>
          <R x={x - torsoW / 2 - 3} y={y - 5} w={torsoW + 6} h={5} fill="#15101f" />
          <R x={x - torsoW / 2} y={y - 8} w={armW + 2} h={5} fill={pants} />
          <R x={x + torsoW / 2 - armW - 2} y={y - 8} w={armW + 2} h={5} fill={pants} />
          <R x={x - torsoW / 2 - 4} y={y - 3} w={4} h={3} fill="#241a12" />
          <R x={x + torsoW / 2} y={y - 3} w={4} h={3} fill="#241a12" />
        </>
      ) : pose === "sit" ? (
        <>
          <R x={x - torsoW / 2} y={hipY} w={torsoW} h={armW} fill={pants} />
          <R x={x - torsoW / 2} y={hipY + armW} w={armW} h={legH - armW} fill={pants} />
          <R x={x + torsoW / 2 - armW} y={hipY + armW} w={armW} h={legH - armW} fill={pants} />
        </>
      ) : (
        <>
          {pose === "walk" ? (
            <>
              <R x={x - torsoW / 2 + (walkPhase ? 2 : -2)} y={hipY} w={armW + 1} h={legH - 2} fill={pants} />
              <R x={x + torsoW / 2 - armW - 1 + (walkPhase ? -2 : 2)} y={hipY} w={armW + 1} h={legH - 4} fill={pants} />
            </>
          ) : (
            <>
              <R x={x - torsoW / 2 + 1} y={hipY} w={armW + 1} h={legH - 3} fill={pants} />
              <R x={x + torsoW / 2 - armW - 2} y={hipY} w={armW + 1} h={legH - 3} fill={pants} />
            </>
          )}
          <R x={x - torsoW / 2 + (walkPhase && pose === "walk" ? 1 : 0)} y={y - 3} w={armW + 3} h={3} fill="#241a12" />
          <R x={x + torsoW / 2 - armW - 3 - (walkPhase && pose === "walk" ? 1 : 0)} y={y - 3} w={armW + 3} h={3} fill="#241a12" />
        </>
      )}

      {/* torso / tunic */}
      <R x={x - torsoW / 2} y={torsoTop} w={torsoW} h={torsoH} fill={uniform} />
      <R x={x - torsoW / 2} y={hipY - Math.max(2, h * 0.05)} w={torsoW} h={Math.max(2, h * 0.05)} fill="#3a2a18" />
      <R x={x - 1} y={torsoTop + 2} w={2} h={Math.max(2, torsoH - 5)} fill="#f5c96a" />
      <R x={x - torsoW / 2} y={torsoTop + 1} w={3} h={3} fill="#b3532c" />
      <R x={x + torsoW / 2 - 3} y={torsoTop + 1} w={3} h={3} fill="#b3532c" />

      {/* arms per pose */}
      {pose === "aim" ? (
        <>
          <R x={x + facing * (torsoW / 2 - 1)} y={torsoTop + 3} w={h * 0.3} h={armW} fill={uniform} />
          <R x={x + facing * (torsoW / 2 - 2)} y={torsoTop + 6} w={h * 0.42} h={2} fill="#241a12" />
          <R x={x + facing * (torsoW / 2)} y={torsoTop + 5} w={4} h={3} fill={skin} />
          <R x={x - torsoW / 2 - armW + 1} y={torsoTop + 2} w={armW} h={torsoH - 6} fill={uniform} />
        </>
      ) : pose === "oath" ? (
        <>
          <R x={x - torsoW / 2 - armW + 1} y={torsoTop + 2} w={armW} h={torsoH - 5} fill={uniform} />
          {/* right arm raised beside head, hand to forehead */}
          <R x={x + torsoW / 2 - 1} y={headTop + headH * 0.35} w={armW} h={torsoTop + 3 - headTop - headH * 0.35} fill={uniform} />
          <R x={x + torsoW / 2 - headW * 0.18} y={headTop + headH * 0.32} w={headW * 0.34} h={armW} fill={skin} />
        </>
      ) : pose === "reach" || pose === "lean" ? (
        <>
          <R x={x + facing * (torsoW / 2 - 1)} y={torsoTop + 4} w={h * 0.34} h={armW} fill={uniform} />
          <R x={x + facing * (torsoW / 2 + h * 0.3)} y={torsoTop + 3} w={4} h={armW + 1} fill={skin} />
          <R x={x - torsoW / 2 - armW + 1} y={torsoTop + 2} w={armW} h={torsoH - 6} fill={uniform} />
        </>
      ) : pose === "kneel" ? (
        <>
          <R x={x - torsoW / 2 - armW + 1} y={torsoTop + 2} w={armW} h={torsoH - 4} fill={uniform} />
          <R x={x + torsoW / 2 - 1} y={torsoTop + torsoH * 0.55} w={armW} h={torsoH * 0.42} fill={uniform} />
          <R x={x + torsoW / 2 - 1} y={y - 5} w={armW} h={4} fill={skin} />
        </>
      ) : (
        <>
          <R x={x - torsoW / 2 - armW + 1} y={torsoTop + 2} w={armW} h={torsoH - 6} fill={uniform} />
          <R x={x + torsoW / 2 - 1} y={torsoTop + 2} w={armW} h={torsoH - 6} fill={uniform} />
          <R x={x - torsoW / 2 - armW + 1} y={torsoTop + torsoH - 5} w={armW} h={4} fill={skin} />
          <R x={x + torsoW / 2 - 1} y={torsoTop + torsoH - 5} w={armW} h={4} fill={skin} />
        </>
      )}

      {/* head */}
      <R x={headX} y={headTop + headDrop} w={headW} h={headH} fill={skin} />
      <R x={headX + 2} y={headTop + headDrop + headH * 0.52} w={3} h={3} fill="#15101f" />
      <R x={headX + headW - 5} y={headTop + headDrop + headH * 0.52} w={3} h={3} fill="#15101f" />
      <R x={headX + headW / 2 - 3} y={headTop + headDrop + headH * 0.78} w={6} h={2} fill="#7d2f1e" />
      {greyHair ? (
        <>
          <R x={headX} y={headTop + headDrop} w={headW} h={Math.max(2, headH * 0.3)} fill="#9a958c" />
          <R x={headX} y={headTop + headDrop} w={3} h={headH * 0.55} fill="#9a958c" />
          <R x={headX + headW - 3} y={headTop + headDrop} w={3} h={headH * 0.55} fill="#9a958c" />
        </>
      ) : (
        <R x={headX} y={headTop + headDrop} w={headW} h={Math.max(2, headH * 0.26)} fill={hair} />
      )}
      {cap ? (
        <>
          <R x={headX - 2} y={headTop + headDrop - Math.max(3, h * 0.07)} w={headW + 4} h={Math.max(3, h * 0.08)} fill={uniform} />
          <R x={headX + headW / 2 - 2} y={headTop + headDrop - Math.max(3, h * 0.07)} w={4} h={2} fill="#f5c96a" />
        </>
      ) : null}
      {showMark ? (
        <>
          <R x={headX + headW * 0.4} y={headTop + headDrop + headH * 0.18} w={headW * 0.28} h={3} fill="#a01616" />
          <R x={headX + headW * 0.48} y={headTop + headDrop + headH * 0.18 + 3} w={3} h={3} fill="#a01616" />
        </>
      ) : null}
    </g>
  );
};

export const Pine: React.FC<{ x: number; y: number; h: number; fill?: string }> = ({
  x,
  y,
  h,
  fill = "#16283a",
}) => (
  <g shapeRendering="crispEdges">
    <R x={x - 1} y={y - h * 0.18} w={3} h={h * 0.18} fill="#3a2a18" />
    {[0.85, 0.68, 0.5, 0.32].map((s, i) => (
      <R key={i} x={x - (h * s) / 2} y={y - h * 0.18 - h * 0.2 * (i + 1)} w={Math.round(h * s)} h={Math.round(h * 0.2)} fill={fill} />
    ))}
    <R x={x - 1} y={y - h} w={3} h={h * 0.08} fill={fill} />
  </g>
);

/** Yellow upturned-roof triple gateway (stylised, no emblems/insignia). */
export const TripleGate: React.FC<{ x: number; y: number; w: number }> = ({ x, y, w }) => {
  const archW = w * 0.22;
  const pillarW = w * 0.09;
  const archH = w * 0.42;
  return (
    <g shapeRendering="crispEdges">
      {[0, 1, 2, 3].map((i) => (
        <R key={i} x={x + i * (pillarW + archW) + (i === 0 ? 0 : -pillarW * 0)} y={y - archH} w={pillarW} h={archH} fill="#e8dcc0" />
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <R x={x + pillarW + i * (pillarW + archW)} y={y - archH} w={archW} h={archH} fill="#241d33" />
          <R x={x + pillarW + i * (pillarW + archW)} y={y - archH} w={archW} h={3} fill="#b3532c" />
        </g>
      ))}
      <R x={x - w * 0.04} y={y - archH - w * 0.08} w={w * 1.08} h={w * 0.07} fill="#b3532c" />
      <R x={x + w * 0.04} y={y - archH - w * 0.15} w={w * 0.92} h={w * 0.07} fill="#df8545" />
      <R x={x + w * 0.16} y={y - archH - w * 0.21} w={w * 0.68} h={w * 0.06} fill="#f5c96a" />
      <R x={x - w * 0.07} y={y - archH - w * 0.2} w={5} h={w * 0.1} fill="#f5c96a" />
      <R x={x + w - w * 0.02} y={y - archH - w * 0.2} w={5} h={w * 0.1} fill="#f5c96a" />
      <R x={x + w / 2 - 2} y={y - archH - w * 0.27} w={4} h={w * 0.06} fill="#f5c96a" />
    </g>
  );
};

/** Cream-stone palace bungalow with scarlet/blue trim (stylised). */
export const Palace: React.FC<{ x: number; y: number; w: number; kingInWindow?: boolean }> = ({
  x,
  y,
  w,
  kingInWindow,
}) => {
  const hgt = w * 0.38;
  return (
    <g shapeRendering="crispEdges">
      <R x={x} y={y - hgt} w={w} h={hgt} fill="#ddc99e" />
      <R x={x - 4} y={y - hgt - 6} w={w + 8} h={7} fill="#5a2d10" />
      <R x={x} y={y - hgt} w={w} h={4} fill="#b3532c" />
      <R x={x} y={y - hgt + 5} w={w} h={3} fill="#1f4a72" />
      {[0.12, 0.3, 0.48, 0.66, 0.84].map((fx, i) => (
        <R key={i} x={x + w * fx} y={y - hgt + 12} w={Math.max(4, w * 0.09)} h={hgt * 0.3} fill="#241d33" />
      ))}
      {[0.2, 0.55, 0.8].map((fx, i) => (
        <R key={i} x={x + w * fx} y={y - hgt * 0.42} w={Math.max(4, w * 0.09)} h={hgt * 0.28} fill="#241d33" />
      ))}
      <R x={x + w * 0.44} y={y - hgt * 0.38} w={w * 0.12} h={hgt * 0.38} fill="#3a2a18" />
      {kingInWindow ? (
        <g>
          <R x={x + w * 0.3} y={y - hgt + 12} w={Math.max(4, w * 0.09)} h={hgt * 0.3} fill="#f5c96a" />
          <R x={x + w * 0.3 + 2} y={y - hgt + 15} w={Math.max(4, w * 0.09) - 4} h={7} fill="#d2924f" />
          <R x={x + w * 0.3 + 2} y={y - hgt + 14} w={Math.max(4, w * 0.09) - 4} h={2} fill="#9a958c" />
        </g>
      ) : null}
    </g>
  );
};

/** Sentry box; door swings open as `open` goes 0->1. Flag mound inside when `flag`. */
export const SentryBox: React.FC<{
  x: number;
  y: number;
  w: number;
  open: number;
  flag?: boolean;
}> = ({ x, y, w, open, flag }) => {
  const hgt = w * 1.25;
  const doorW = w * 0.42;
  return (
    <g shapeRendering="crispEdges">
      <R x={x} y={y - hgt} w={w} h={hgt} fill="#3e5a44" />
      <R x={x - 3} y={y - hgt - 5} w={w + 6} h={6} fill="#5a2d10" />
      <R x={x + 3} y={y - hgt + 4} w={w - 6} h={hgt - 8} fill={flag && open > 0.5 ? "#2c2140" : "#241d33"} />
      {flag && open > 0.15 ? (
        <g opacity={Math.min(1, open * 1.4)}>
          <R x={x + 8} y={y - 44} w={w - 16} h={34} fill="#eafcff" />
          <R x={x + 8} y={y - 44} w={w - 16} h={5} fill="#c62f3b" />
          <R x={x + 8} y={y - 15} w={w - 16} h={5} fill="#c62f3b" />
          <R x={x + w * 0.3} y={y - 32} w={7} h={7} fill="#f5c96a" />
          <R x={x + w * 0.38} y={y - 28} w={4} h={4} fill="#a01616" />
          <R x={x + w * 0.55} y={y - 24} w={9} h={6} fill="#7d1010" />
          <R x={x + w * 0.18} y={y - 26} w={6} h={4} fill="#7d1010" />
          <R x={x + w * 0.45} y={y - 18} w={5} h={4} fill="#a01616" />
        </g>
      ) : null}
      <R
        x={x + 2 - open * doorW * 0.95}
        y={y - hgt + 6}
        w={doorW}
        h={hgt - 10}
        fill="#6b3b2a"
        opacity={1 - open * 0.15}
      />
      <R x={x + 2} y={y - hgt + 6} w={2} h={hgt - 10} fill="#241a12" />
    </g>
  );
};

export const Truck: React.FC<{ x: number; y: number; w: number }> = ({ x, y, w }) => {
  const hgt = w * 0.42;
  return (
    <g shapeRendering="crispEdges">
      <R x={x} y={y - hgt} w={w * 0.72} h={hgt * 0.72} fill="#4c5a3a" />
      <R x={x + w * 0.72} y={y - hgt * 0.62} w={w * 0.28} h={hgt * 0.62} fill="#5a6b46" />
      <R x={x + w * 0.78} y={y - hgt * 0.55} w={w * 0.16} h={hgt * 0.3} fill="#8fd6df" />
      {[0.12, 0.3, 0.48].map((fx, i) => (
        <g key={i}>
          <R x={x + w * fx} y={y - hgt - 5} w={6} h={6} fill="#d2924f" />
          <R x={x + w * fx - 1} y={y - hgt - 7} w={8} h={3} fill="#3c4a2e" />
        </g>
      ))}
      <R x={x + 3} y={y - 6} w={8} h={6} fill="#15101f" />
      <R x={x + w - 11} y={y - 6} w={8} h={6} fill="#15101f" />
    </g>
  );
};
