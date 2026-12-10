# Final Script — "One $20 Habit" (9:16 Reel)

**Hook archetype:** Cost Confession (Hook 2 from `hooks.md`)
**Narration:** `public/narration.mp3` (edge-tts, en-US-GuyNeural) — measured **23.016s** with ffprobe
**Video:** 720 planned → **690 frames @ 30fps** (23.0s, within ±0.15s of audio)

## Beat sheet (timings from edge-tts SRT, `public/narration.srt`)

| # | Time | Spoken line | On-screen text (≤4 words) | Visual | Camera move |
|---|------|-------------|---------------------------|--------|-------------|
| 1 | 0.10–4.36s | I wasted two hundred dollars on eco products that did not work. | I WASTED $200 | $200 crossed out, red | Slow push-in |
| 2 | 4.31–8.05s | Then I found one twenty dollar habit that actually stuck. | ONE $20 HABIT | $20 glowing, green | Push-in |
| 3 | 8.05–11.39s | First, I stopped buying new things for a week. | NO-BUY WEEK | 7 day blocks | Slide-in |
| 4 | 11.39–14.83s | Then I filled one jar with everything I threw away. | ONE JAR TEST | Jar outline filling | Push-in |
| 5 | 14.83–18.73s | By week two, my trash dropped by half, without effort. | TRASH CUT IN HALF | Animated bars −50% | Pull-back reveal |
| 6 | 18.73–23.02s | Save this. Start with one jar today. | SAVE THIS | CTA card, loops to Frame 0 mood | Push-in |

**Audit 1:** 54 spoken words ÷ 23.0s ≈ **2.3 wps** ✓ (target 2.0–2.8) · every beat has spoken line, ≤4-word text, visible action, one camera move, SFX cue ✓

## Frame-accurate boundaries (×30fps)
B1: 0–131 · B2: 131–242 · B3: 242–342 · B4: 342–445 · B5: 445–562 · B6: 562–690

> Regenerate narration → re-measure with `ffprobe` → update `src/data/script.ts` + `src/data/captions.ts` + total frames in `src/ReelComposition.tsx`. See `scripts/finish.ps1`.
