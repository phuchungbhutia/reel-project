/**
 * Word-chunk captions (1–4 words each), Remotion `@remotion/captions` Caption shape.
 * Sentence timings measured from public/narration.srt (edge-tts word-aligned export),
 * then split evenly within each sentence. Refine to word level with faster-whisper
 * on public/narration.mp3 if exact karaoke timing is needed.
 */
export type Caption = {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs: number | null;
  confidence: number | null;
};

export const CAPTIONS: Caption[] = [
  { text: "I wasted $200", startMs: 100, endMs: 1620, timestampMs: 100, confidence: null },
  { text: "on eco products", startMs: 1620, endMs: 2920, timestampMs: 1620, confidence: null },
  { text: "that didn't work", startMs: 2920, endMs: 4362, timestampMs: 2920, confidence: null },
  { text: "Then I found", startMs: 4312, endMs: 5240, timestampMs: 4312, confidence: null },
  { text: "one $20 habit", startMs: 5240, endMs: 6570, timestampMs: 5240, confidence: null },
  { text: "that actually stuck", startMs: 6570, endMs: 8050, timestampMs: 6570, confidence: null },
  { text: "First, I stopped", startMs: 8050, endMs: 8880, timestampMs: 8050, confidence: null },
  { text: "buying new things", startMs: 8880, endMs: 10210, timestampMs: 8880, confidence: null },
  { text: "for a week", startMs: 10210, endMs: 11387, timestampMs: 10210, confidence: null },
  { text: "Then I filled", startMs: 11387, endMs: 12250, timestampMs: 11387, confidence: null },
  { text: "one jar with", startMs: 12250, endMs: 13430, timestampMs: 12250, confidence: null },
  { text: "everything I threw away", startMs: 13430, endMs: 14825, timestampMs: 13430, confidence: null },
  { text: "By week two,", startMs: 14825, endMs: 15800, timestampMs: 14825, confidence: null },
  { text: "my trash dropped", startMs: 15800, endMs: 16980, timestampMs: 15800, confidence: null },
  { text: "by half", startMs: 16980, endMs: 17950, timestampMs: 16980, confidence: null },
  { text: "without effort", startMs: 17950, endMs: 18725, timestampMs: 17950, confidence: null },
  { text: "Save this.", startMs: 18725, endMs: 20450, timestampMs: 18725, confidence: null },
  { text: "Start with", startMs: 20450, endMs: 21280, timestampMs: 20450, confidence: null },
  { text: "one jar today", startMs: 21280, endMs: 22950, timestampMs: 21280, confidence: null },
];
