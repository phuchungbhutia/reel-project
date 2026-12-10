import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Beat } from "../data/script";

/**
 * One beat = one action + one sealed camera move (slow push-in via scale).
 * Primary subject kept in the safe band: x 80–1000, y 220–1380.
 * Fade in/out 8 frames for beat-synced transitions (xfade-equivalent in Remotion).
 */
export const BeatScene: React.FC<{ beat: Beat; isFirst: boolean }> = ({
  beat,
  isFirst,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const duration = beat.toFrame - beat.fromFrame;

  // Crossfade: scenes overlap by 8 frames (see Reel.tsx). Non-first beats fade IN
  // over the previous beat, which stays fully opaque underneath until covered.
  // Never fade OUT to the dark root - that reads as a black-frame dip at every cut.
  // First beat starts at full opacity (Frame 0 must be a strong poster frame).
  const opacity = isFirst
    ? 1
    : interpolate(frame, [0, 8], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
  // Sealed camera move: continuous slow push-in so no shot sits frozen.
  const scale = interpolate(frame, [0, duration], [1.0, 1.08], {
    easing: Easing.out(Easing.quad),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const headlinePop = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 160, mass: 0.7 },
  });
  const barGrow = interpolate(frame, [12, 55], [0.25, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const jarFill = interpolate(frame, [15, duration - 16], [8, 62], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        opacity,
        background: beat.background,
        transform: `scale(${scale})`,
        fontFamily: "Montserrat, Inter, Arial, sans-serif",
      }}
    >
      {/* Subject block — inside safe zone (top >= 220px from y=220 anchor) */}
      <div
        style={{
          position: "absolute",
          top: 230,
          left: 80,
          right: 80,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <div
          style={{
            transform: `scale(${headlinePop})`,
            fontSize: 104,
            fontWeight: 900,
            lineHeight: 1.05,
            letterSpacing: 1,
            color: "#FFFFFF",
            textShadow: `0 0 42px ${beat.accent}`,
            textTransform: "uppercase",
          }}
        >
          {beat.onScreen}
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 44,
            fontWeight: 600,
            color: "rgba(255,255,255,0.88)",
          }}
        >
          {beat.sub}
        </div>

        <div style={{ marginTop: 72, height: 460, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {beat.visual === "wasted" && (
            <div style={{ position: "relative" }}>
              <span style={{ fontSize: 210, fontWeight: 900, color: beat.accent }}>$200</span>
              <div
                style={{
                  position: "absolute",
                  left: -24,
                  right: -24,
                  top: "52%",
                  height: 18,
                  backgroundColor: "#EF4444",
                  transform: "rotate(-9deg)",
                  borderRadius: 9,
                }}
              />
            </div>
          )}
          {beat.visual === "habit" && (
            <span
              style={{
                fontSize: 230,
                fontWeight: 900,
                color: beat.accent,
                textShadow: `0 0 70px ${beat.accent}`,
              }}
            >
              $20
            </span>
          )}
          {beat.visual === "nobuy" && (
            <div style={{ display: "flex", gap: 16 }}>
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <div
                  key={i}
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: 20,
                    border: `5px solid ${beat.accent}`,
                    color: "#FFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 42,
                    fontWeight: 800,
                    opacity: 0.35 + barGrow * 0.65,
                  }}
                >
                  {d}
                </div>
              ))}
            </div>
          )}
          {beat.visual === "jar" && (
            <div
              style={{
                width: 300,
                height: 420,
                border: "10px solid rgba(255,255,255,0.85)",
                borderTop: "none",
                borderRadius: "24px 24px 48px 48px",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: `${jarFill}%`,
                  backgroundColor: beat.accent,
                  opacity: 0.75,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: -14,
                  left: -14,
                  right: -14,
                  height: 28,
                  backgroundColor: "rgba(255,255,255,0.85)",
                  borderRadius: 8,
                }}
              />
            </div>
          )}
          {beat.visual === "bars" && (
            <div style={{ display: "flex", alignItems: "flex-end", gap: 40, height: 400 }}>
              <div
                style={{
                  width: 180,
                  height: 400 * barGrow,
                  backgroundColor: "#EF4444",
                  borderRadius: "20px 20px 0 0",
                }}
              />
              <div
                style={{
                  width: 180,
                  height: 200 * barGrow,
                  backgroundColor: beat.accent,
                  borderRadius: "20px 20px 0 0",
                }}
              />
              <div
                style={{
                  alignSelf: "center",
                  fontSize: 84,
                  fontWeight: 900,
                  color: "#FFF",
                }}
              >
                −50%
              </div>
            </div>
          )}
          {beat.visual === "cta" && (
            <div
              style={{
                width: 620,
                padding: "44px 32px",
                borderRadius: 36,
                backgroundColor: beat.accent,
                color: "#0F172A",
                fontSize: 64,
                fontWeight: 900,
                boxShadow: `0 0 80px ${beat.accent}`,
              }}
            >
              ONE JAR · TODAY
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
