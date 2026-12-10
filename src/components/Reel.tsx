import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BEATS } from "../data/script";
import { BeatScene } from "./BeatScene";
import { CaptionOverlay } from "./CaptionOverlay";

export type ReelProps = {
  /** Render narration.mp3 (public/). File must exist — generate with edge-tts first. */
  withAudio?: boolean;
  /** Show safe-margin guides (top 150 / bottom 250 / sides 80) for QA in Studio. */
  showGuides?: boolean;
};

const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        top: 168,
        left: 80,
        right: 80,
        height: 10,
        borderRadius: 5,
        backgroundColor: "rgba(255,255,255,0.18)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: `${progress * 100}%`,
          height: "100%",
          backgroundColor: "#FFFFFF",
        }}
      />
    </div>
  );
};

const SafeGuides: React.FC = () => {
  const line = (style: React.CSSProperties): React.CSSProperties => ({
    position: "absolute",
    backgroundColor: "rgba(52,211,153,0.85)",
    zIndex: 50,
    ...style,
  });
  return (
    <>
      <div style={line({ top: 150, left: 0, right: 0, height: 3 })} />
      <div style={line({ bottom: 250, left: 0, right: 0, height: 3 })} />
      <div style={line({ left: 80, top: 0, bottom: 0, width: 3 })} />
      <div style={line({ right: 80, top: 0, bottom: 0, width: 3 })} />
      <div
        style={{
          position: "absolute",
          top: 166,
          left: 88,
          color: "#34D399",
          fontSize: 28,
          fontWeight: 700,
          fontFamily: "monospace",
          zIndex: 51,
        }}
      >
        SAFE top150 · bottom250 · sides80
      </div>
    </>
  );
};

export const Reel: React.FC<ReelProps> = ({ withAudio = true, showGuides = false }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0F172A" }}>
      {BEATS.map((beat, i) => (
        <Sequence
          key={beat.id}
          from={beat.fromFrame}
          // +8f overlap (except last) so the next beat crossfades in on top
          // instead of cutting through the dark root background.
          durationInFrames={
            beat.toFrame - beat.fromFrame + (i < BEATS.length - 1 ? 8 : 0)
          }
        >
          <BeatScene beat={beat} isFirst={i === 0} />
        </Sequence>
      ))}

      <ProgressBar />
      <CaptionOverlay />
      {showGuides ? <SafeGuides /> : null}

      {withAudio ? <Audio src={staticFile("narration.mp3")} /> : null}
    </AbsoluteFill>
  );
};
