import { MyReelComposition } from "./ReelComposition";
import { BloodOathComposition } from "./videos/blood-oath/BloodOathReel";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyReelComposition />
      <BloodOathComposition />
    </>
  );
};