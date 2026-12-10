import { CalculateMetadataFunction, Composition } from "remotion";
import { Reel, ReelProps } from "./components/Reel";
import { FPS, TOTAL_FRAMES } from "./data/script";

const calculateMetadata: CalculateMetadataFunction<ReelProps> = () => {
  return {};
};

/**
 * 1080x1920 (9:16), 30fps, 690 frames (23.0s).
 * Duration locked to narration.mp3 = 23.016s via ffprobe (23.016 * 30 = 690.5 → 690).
 * Regenerate narration → re-measure → update TOTAL_FRAMES in src/data/script.ts.
 */
export const MyReelComposition = () => {
  return (
    <Composition
      id="MyReel"
      component={Reel}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={1080}
      height={1920}
      calculateMetadata={calculateMetadata}
      defaultProps={{ withAudio: true, showGuides: false }}
    />
  );
};
