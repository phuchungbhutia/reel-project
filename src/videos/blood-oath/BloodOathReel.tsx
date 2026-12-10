import React from "react";
import {
  AbsoluteFill,
  Composition,
  Sequence,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { SHOTS, TOTAL_FRAMES, type BloodOathShot } from "./timing.generated";
import { ShotScene } from "./scenes";
import {
  CameraMove,
  FilterOverlay,
  ShortCaptions,
  TransitionOverlay,
} from "./reelkit";

const ShotLayer: React.FC<{ shot: BloodOathShot; isFirst: boolean }> = ({
  shot,
  isFirst,
}) => {
  const frame = useCurrentFrame();
  const duration = shot.endFrame - shot.startFrame;
  // 8f crossfade-in over the previous shot (never fade out to the dark root).
  const opacity = isFirst
    ? 1
    : interpolate(frame, [0, 8], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
  return (
    <AbsoluteFill style={{ opacity }}>
      <CameraMove camera={shot.camera} shotId={shot.id} frame={frame} duration={duration}>
        <ShotScene shot={shot} frame={frame} />
      </CameraMove>
      <FilterOverlay filter={shot.filter} />
      {!isFirst ? <TransitionOverlay type={shot.transition} frame={frame} /> : null}
    </AbsoluteFill>
  );
};

/** Silent picture track; narration/score/SFX are muxed from mix.wav in QA step. */
export const BloodOathReel: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0a0818", overflow: "hidden" }}>
    {SHOTS.map((shot, i) => (
      <Sequence
        key={shot.id}
        from={shot.startFrame}
        durationInFrames={
          shot.endFrame - shot.startFrame + (i < SHOTS.length - 1 ? 8 : 0)
        }
      >
        <ShotLayer shot={shot} isFirst={i === 0} />
      </Sequence>
    ))}
    <ShortCaptions />
  </AbsoluteFill>
);

export const BloodOathComposition: React.FC = () => (
  <Composition
    id="BloodOath1975"
    component={BloodOathReel}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);
