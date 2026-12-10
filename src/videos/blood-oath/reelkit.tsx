import React, { useEffect, useState } from "react";
import {
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CAPTIONS } from "./timing.generated";

/** smootherstep easing (zero velocity at both ends) for camera creep. */
export const smoother = (t: number): number => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** 0..1 progress of a shot. Blended smootherstep+linear: eased ends, but the
 *  linear term keeps camera creep >= 50% of average rate at the tails
 *  (pure smootherstep has zero derivative at both ends = static holds). */
export const shotProgress = (frame: number, duration: number): number => {
  const t = Math.min(1, Math.max(0, frame / Math.max(1, duration - 1)));
  return (smoother(t) + t) / 2;
};

/**
 * Impact kicks: 7-frame shakes at narrative hits.
 * Shot 3 gunshot on the word "shot" (20.99s), shot 7 smear (53.55s).
 */
export const KICKS: Record<number, { atFrame: number; strength: number }> = {
  3: { atFrame: 213, strength: 16 },
  7: { atFrame: 188, strength: 10 },
};

export const kickOffset = (shotId: number, localFrame: number) => {
  const kick = KICKS[shotId];
  if (!kick) return { x: 0, y: 0 };
  const d = localFrame - kick.atFrame;
  if (d < 0 || d > 7) return { x: 0, y: 0 };
  const decay = 1 - d / 7;
  return {
    x: Math.sin(d * 2.7) * kick.strength * decay,
    y: Math.cos(d * 3.4) * kick.strength * 0.7 * decay,
  };
};

/** Continuous camera move per shot type (0.15-0.6%/f creep, eased smoother). */
export const CameraMove: React.FC<{
  camera: string;
  shotId: number;
  frame: number;
  duration: number;
  children: React.ReactNode;
}> = ({ camera, shotId, frame, duration, children }) => {
  const p = shotProgress(frame, duration);
  const kick = kickOffset(shotId, frame);
  let scale = 1.05;
  let tx = 0;
  let ty = 0;
  let origin = "50% 50%";
  switch (camera) {
    case "tracking-creep":
      scale = 1.03 + 0.07 * p; tx = -24 * p; ty = 12 * p; origin = "50% 55%";
      break;
    case "zoom-creep":
      scale = 1.04 + 0.15 * p; origin = "50% 45%";
      break;
    case "push-in":
      scale = 1.0 + 0.24 * p; origin = "50% 48%";
      break;
    case "lateral-pan-creep":
      scale = 1.16; tx = 110 - 220 * p; origin = "50% 50%";
      break;
    case "dolly-back":
      scale = 1.2 - 0.18 * p; origin = "50% 50%";
      break;
    case "tilt-up-creep":
      scale = 1.18; ty = 70 - 140 * p; origin = "50% 55%";
      break;
    default:
      scale = 1.04 + 0.08 * p;
  }
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `translate(${tx + kick.x}px, ${ty + kick.y}px) scale(${scale})`,
        transformOrigin: origin,
      }}
    >
      {children}
    </div>
  );
};

const FILTER_STYLES: Record<string, React.CSSProperties> = {
  "warm-film": {
    background:
      "linear-gradient(180deg, rgba(255,170,80,0.20) 0%, rgba(120,60,20,0.10) 60%, rgba(40,16,8,0.28) 100%)",
  },
  "cool-mystery": {
    background:
      "linear-gradient(180deg, rgba(80,130,210,0.22) 0%, rgba(30,50,110,0.16) 60%, rgba(8,12,34,0.34) 100%)",
  },
  "golden-cinema": {
    background:
      "radial-gradient(ellipse at 50% 78%, rgba(255,196,80,0.30) 0%, rgba(120,70,10,0.12) 55%, rgba(20,10,2,0.30) 100%)",
  },
  "crimson-tension": {
    background:
      "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 52%, rgba(150,16,16,0.34) 100%)",
  },
};

export const FilterOverlay: React.FC<{ filter: string }> = ({ filter }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      pointerEvents: "none",
      zIndex: 20,
      ...(FILTER_STYLES[filter] ?? {}),
    }}
  />
);

/** Lightweight entry transition (first 14 frames of a shot, never on shot 1). */
export const TransitionOverlay: React.FC<{
  type: string;
  frame: number;
}> = ({ type, frame }) => {
  if (frame > 14) return null;
  const p = frame / 14;
  if (type === "flash") {
    const opacity = interpolate(frame, [0, 4, 8, 14], [0, 0.85, 0.3, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return <div style={{ position: "absolute", inset: 0, background: "#fff6e0", opacity, zIndex: 30 }} />;
  }
  if (type === "dip") {
    const opacity = Math.sin(Math.min(1, p) * Math.PI) * 0.6;
    return <div style={{ position: "absolute", inset: 0, background: "#000", opacity, zIndex: 30 }} />;
  }
  if (type.startsWith("whip")) {
    const dir = type === "whip-left" ? 1 : type === "whip-right" ? -1 : 0;
    const isUp = type === "whip-up";
    const sweep = -1.3 + 2.6 * smoother(p);
    const bandStyle: React.CSSProperties = isUp
      ? {
          position: "absolute", left: 0, right: 0, height: "34%", top: "33%",
          transform: `translateY(${sweep * 900}px)`,
          background: "linear-gradient(180deg, transparent, rgba(12,10,24,0.85) 45%, rgba(12,10,24,0.85) 55%, transparent)",
        }
      : {
          position: "absolute", top: 0, bottom: 0, width: "36%", left: "32%",
          transform: `translateX(${sweep * 820 * (dir === 0 ? 1 : dir)}px) skewX(${dir * -8}deg)`,
          background: "linear-gradient(90deg, transparent, rgba(12,10,24,0.85) 45%, rgba(12,10,24,0.85) 55%, transparent)",
        };
    return <div style={{ position: "absolute", inset: 0, overflow: "hidden", zIndex: 30 }}><div style={bandStyle} /></div>;
  }
  return null;
};

/** Negative / action words rendered in bright red inside the white headline. */
const RED_CAPTION_WORDS = new Set([
  "blood",
  "blood-stained",
  "shot",
  "dead",
  "prisoner",
  "alone",
  "levelled",
  "smeared",
  "knelt",
  "surrounded",
  "disarm",
]);

/** Strongest negative words also trigger the red × alert badge on the pill. */
const ALERT_CAPTION_WORDS = new Set([
  "blood",
  "blood-stained",
  "shot",
  "dead",
  "prisoner",
]);

const normalizeCaptionWord = (word: string): string =>
  word.replace(/[^a-z'-]/gi, "").toLowerCase();

/**
 * Short kinetic captions: 1-3 word chunks from WordBoundary timings, in a
 * dark translucent pill banner (Fredoka, crisp white) in the lower safe zone
 * (bottom 14%). Keyword highlights get a solid yellow badge with dark text;
 * negative/action words are bright red. Deep background, vibrant accents.
 */
export const ShortCaptions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [fontHandle] = useState(() =>
    delayRender("Loading Fredoka caption font"),
  );
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      document.fonts.load("600 60px Fredoka"),
      document.fonts.load("700 60px Fredoka"),
    ])
      .then(() => {
        if (!cancelled) continueRender(fontHandle);
      })
      .catch(() => {
        if (!cancelled) continueRender(fontHandle);
      });
    return () => {
      cancelled = true;
    };
  }, [fontHandle]);
  const timeMs = (frame / fps) * 1000;
  const caption = CAPTIONS.find((c) => timeMs >= c.startMs && timeMs < c.endMs);
  if (!caption) return null;
  const hasAlert = caption.words.some((w) =>
    ALERT_CAPTION_WORDS.has(normalizeCaptionWord(w.w)),
  );
  return (
    <>
      <style>{`
        @font-face { font-family: 'Fredoka'; src: url('${staticFile("fonts/Fredoka-600.ttf")}') format('truetype'); font-weight: 600; font-style: normal; }
        @font-face { font-family: 'Fredoka'; src: url('${staticFile("fonts/Fredoka-700.ttf")}') format('truetype'); font-weight: 700; font-style: normal; }
      `}</style>
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        bottom: "14%",
        display: "flex",
        justifyContent: "center",
        zIndex: 50,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          background: "rgba(7,9,20,0.82)",
          border: "2px solid rgba(255,255,255,0.32)",
          borderRadius: 999,
          boxShadow:
            "0 18px 50px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.12)",
          padding: "18px 36px 22px",
          maxWidth: 920,
        }}
      >
        {hasAlert ? (
          <span
            aria-hidden
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 44,
              height: 44,
              flexShrink: 0,
              borderRadius: "50%",
              background: "#ff3b30",
              color: "#ffffff",
              fontFamily: '"Fredoka", "Poppins", "Montserrat", sans-serif',
              fontWeight: 700,
              fontSize: 30,
              lineHeight: 1,
              boxShadow: "0 4px 14px rgba(255,59,48,0.55)",
            }}
          >
            ×
          </span>
        ) : null}
        <div style={{ textAlign: "center" }}>
          {caption.words.map((w, i) => {
            const active = timeMs >= w.startMs && timeMs < w.endMs;
            const normalized = normalizeCaptionWord(w.w);
            const isRed = RED_CAPTION_WORDS.has(normalized);
            const isBadge = w.highlight && !isRed;
            const color = isRed ? "#FF453A" : isBadge ? "#14101F" : "#FFFFFF";
            const background = isBadge
              ? "#FFD60A"
              : active && isRed
                ? "rgba(255,69,58,0.22)"
                : active
                  ? "rgba(255,255,255,0.18)"
                  : "transparent";
            return (
              <span
                key={i}
                style={{
                  fontFamily: '"Fredoka", "Poppins", "Montserrat", sans-serif',
                  fontWeight: isBadge || isRed ? 700 : 600,
                  fontSize: 60,
                  lineHeight: 1.08,
                  letterSpacing: 0.4,
                  whiteSpace: "nowrap",
                  marginRight: i < caption.words.length - 1 ? 22 : 0,
                  padding: isBadge ? "2px 16px 5px" : "0 8px",
                  borderRadius: isBadge ? 10 : 8,
                  background,
                  color,
                  boxShadow: isBadge ? "0 4px 0 rgba(0,0,0,0.45)" : undefined,
                }}
              >
                {w.w}
              </span>
            );
          })}
        </div>
      </div>
    </div>
    </>
  );
};
