---
name: remotion-captions
description: Transcribing, displaying and animating captions
version: 4.0.526
source_repo: remotion-dev/skills
source_type: official
source: remotion-dev
date_added: '2026-09-21'
risk: critical
---
## When to Use
- Use when this upstream workflow matches the user's stated goal.
- Use when the task requires the procedures documented in this skill.

All captions must be processed in JSON. The captions must use the [`Caption`](https://www.remotion.dev/docs/captions/caption.md) type which is the following:

```ts
import type { Caption } from "@remotion/captions";
```

This is the definition:

```ts
type Caption = {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs: number | null;
  confidence: number | null;
  pageBreakAfter?: boolean;
};
```

## Generating captions

To transcribe video and audio files to generate captions, load the [transcribe-captions.md](transcribe-captions.md) file for more instructions.

## Displaying captions

To display captions in your video, load the [display-captions.md](display-captions.md) file for more instructions.

## Importing captions

To import captions from a .srt file, load the [import-srt-captions.md](import-srt-captions.md) file for more instructions.


## Examples

```text
User: Apply this skill to my current task.
Assistant: Follow the workflow in this skill, cite limitations, and ask before risky steps.
```

## Limitations

- Imported upstream skill; verify credentials, permissions, and safety boundaries before execution.
- Does not replace environment-specific validation, testing, or maintainer review.

## Caption typography system — dark pill badges (added 2026-12-10)
Proven on the Blood Oath 1975 pixel-art reel. Use for punchy 1–3 word kinetic captions on dark scenes:

- **Font:** heavy rounded sans (Fredoka 600/700). Ship the TTFs locally (`public/fonts/`) instead of depending on a CDN at render time: declare `@font-face` with `staticFile("fonts/Fredoka-600.ttf")`, then gate rendering with `delayRender()` + `document.fonts.load("600 60px Fredoka")` / `("700 60px Fredoka")` → `continueRender(handle)` (resolve on catch too, so a font failure never hangs the render).
- **Pill banner:** outer container `bottom: 14%`, `left/right: 80px` (safe zone); pill = `background: rgba(7,9,20,0.82)`, `border: 2px solid rgba(255,255,255,0.32)`, `borderRadius: 999`, padding `18px 36px 22px`, `maxWidth: 920`. Crisp white Fredoka at 60 px on the pill — no per-glyph black outline needed (the pill provides contrast).
- **Keyword highlight:** solid yellow badge behind the word — `background: #FFD60A`, dark text `#14101F`, padding `2px 16px 5px`, `borderRadius: 10`, weight 700.
- **Red emphasis:** negative/action words (blood, shot, dead, prisoner, alone, levelled, smeared, knelt, surrounded, disarm…) in bright red `#FF453A` inside the white headline. Red takes precedence over the yellow badge when a word is both highlighted and negative. Active red word gets a faint `rgba(255,69,58,0.22)` wash.
- **Alert badge:** strongest negative words (blood, shot, dead, prisoner) also show a red × circle (44 px, `#ff3b30`, white ×) inline at the pill's left edge.
- **Layout rule (learned the hard way):** render words as inline `<span>`s with explicit `marginRight` and `whiteSpace: nowrap`. Do NOT use flex `gap` + an active-word `scale()` transform — the transform is layout-transparent, so the active scaled word visually merges with its neighbour. Use background washes/badges to mark the active word instead; no transforms.
