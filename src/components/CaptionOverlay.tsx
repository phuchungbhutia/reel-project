import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CAPTIONS } from "../data/captions";

/**
 * Burned-in phrase captions (1–4 words).
 * Safe zone: left 80px, right 140px (right icon rail), bottom 360px
 * (clears the 250px bottom margin and Reels UI; >=250px required, 380px ideal).
 */
export const CaptionOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeMs = (frame / fps) * 1000;
  const active = CAPTIONS.find((c) => timeMs >= c.startMs && timeMs < c.endMs);

  if (!active) return null;

  const startFrame = Math.round((active.startMs / 1000) * fps);
  const pop = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 18, stiffness: 220, mass: 0.6 },
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 140,
        bottom: 360,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          transform: `scale(${0.9 + pop * 0.1})`,
          backgroundColor: "rgba(0,0,0,0.55)",
          borderRadius: 24,
          padding: "18px 28px",
          maxWidth: 860,
        }}
      >
        <span
          style={{
            fontFamily: "Montserrat, Inter, Arial Black, sans-serif",
            fontWeight: 800,
            fontSize: 60,
            lineHeight: 1.15,
            color: "#FFFFFF",
            textAlign: "center",
            textShadow:
              "3px 3px 0 #000000, -2px -2px 0 #000000, 2px -2px 0 #000000, -2px 2px 0 #000000, 0 4px 12px rgba(0,0,0,0.6)",
          }}
        >
          {active.text}
        </span>
      </div>
    </div>
  );
};
