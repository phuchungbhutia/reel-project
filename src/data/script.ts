/**
 * Beat sheet locked to narration.mp3 (23.016s @ ffprobe).
 * Sentence timings come from public/narration.srt (edge-tts).
 * Frame boundaries = seconds * 30fps, rounded.
 * Total: 690 frames = 23.0s (audio/video delta 0.016s, tolerance ±0.15s).
 */
export type Beat = {
  id: string;
  fromFrame: number;
  toFrame: number;
  spoken: string;
  onScreen: string;
  sub: string;
  accent: string;
  background: string;
  visual: "wasted" | "habit" | "nobuy" | "jar" | "bars" | "cta";
};

export const FPS = 30;
export const TOTAL_FRAMES = 690;
export const AUDIO_DURATION_SECONDS = 23.016;

export const BEATS: Beat[] = [
  {
    id: "hook",
    fromFrame: 0,
    toFrame: 131,
    spoken: "I wasted two hundred dollars on eco products that did not work.",
    onScreen: "I WASTED $200",
    sub: "Spent. Thrown. Forgotten.",
    accent: "#F87171",
    background: "linear-gradient(180deg,#450A0A 0%,#0F172A 100%)",
    visual: "wasted",
  },
  {
    id: "habit",
    fromFrame: 131,
    toFrame: 242,
    spoken: "Then I found one twenty dollar habit that actually stuck.",
    onScreen: "ONE $20 HABIT",
    sub: "Simple. Cheap. It stuck.",
    accent: "#34D399",
    background: "linear-gradient(180deg,#052E22 0%,#0F172A 100%)",
    visual: "habit",
  },
  {
    id: "nobuy",
    fromFrame: 242,
    toFrame: 342,
    spoken: "First, I stopped buying new things for a week.",
    onScreen: "NO-BUY WEEK",
    sub: "Nothing new came home.",
    accent: "#FBBF24",
    background: "linear-gradient(180deg,#451A03 0%,#0F172A 100%)",
    visual: "nobuy",
  },
  {
    id: "jar",
    fromFrame: 342,
    toFrame: 445,
    spoken: "Then I filled one jar with everything I threw away.",
    onScreen: "ONE JAR TEST",
    sub: "Everything thrown away goes in.",
    accent: "#60A5FA",
    background: "linear-gradient(180deg,#172554 0%,#0F172A 100%)",
    visual: "jar",
  },
  {
    id: "payoff",
    fromFrame: 445,
    toFrame: 562,
    spoken: "By week two, my trash dropped by half, without effort.",
    onScreen: "TRASH CUT IN HALF",
    sub: "Half the trash. Zero effort.",
    accent: "#A78BFA",
    background: "linear-gradient(180deg,#2E1065 0%,#0F172A 100%)",
    visual: "bars",
  },
  {
    id: "cta",
    fromFrame: 562,
    toFrame: 690,
    spoken: "Save this. Start with one jar today.",
    onScreen: "SAVE THIS",
    sub: "Start with one jar today.",
    accent: "#F472B6",
    background: "linear-gradient(180deg,#500724 0%,#0F172A 100%)",
    visual: "cta",
  },
];
