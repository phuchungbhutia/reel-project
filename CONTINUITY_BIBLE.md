# Continuity Bible — Reel Production

## Project Overview
- Format: 1080x1920 (9:16 vertical), 30fps or 60fps, H.264 MP4
- Aspect ratio: 9:16 vertical
- Duration: Target 15-45s (spoken script at 2.3-2.6 words/sec)

## Safe Zones (Instagram/Shorts UI)
- Critical zone: x: 80-940px, y: 220-1380px (upper-center/middle band)
- Top margin: 150px
- Bottom margin: 250px (clear of Reels UI)
- Side margin: 80px
- Caption MarginV: >= 380px at 1920px height
- Caption MarginR: >= 140px (right-side icon rail)

## Subject Locks
- One clear subject per shot
- No abstract feelings — translate to physical blocking, lighting, framing
- Alternate shot sizes: Wide -> Medium -> Tight Close-up -> Wide Payoff

## Color Palette (3-4 hexes)
- Background tone: TBD per shot
- Midground tone: TBD per shot  
- Hero accent: TBD per shot
- Text/subtitle pair: White text with dark outline (4-5px outline, 2px shadow)

## Lighting & Lens
- 24mm dynamic wide (wide shots) / 50mm portrait (medium) / 85mm dramatic close-up
- Key direction: TBD
- Rim light: TBD
- Color temperature: TBD

## Typography Pair
- Display/Hook/Accent: Expressive calligraphic/editorial serif/brush font (e.g., Cormorant Garamond, Playfair Display, Cinzel, Kaushan Script, Ma Shan Zheng)
- Body Subtitles: Montserrat ExtraBold / Inter Bold / Arial Black
- Subtitle style: White text, Outline=4-5, Shadow=2, size ~44px

## Camera Moves
- One sealed camera move per shot: smoothleft, slideleft, fadeblack, radial, circleopen, or dissolve
- Subtle continuous motion — no frozen shots
- J-cuts / L-cuts: 0.15-0.3s audio lead-in across visual cuts

## Transitions (xfade)
- 0.18s-0.35s matched to cut energy
- -12 dB SFX whoosh/hit spanning each cut

## Audio Target
- Voiceover + transition SFX + ducked BGM
- Normalized to -14 LUFS, -1.5 dBTP
- Narration generated first with edge-tts
- Duration measured with ffprobe before scene timing

## Output Structure
```
/scripts/
/scripts/hooks.md
/scripts/script-template.md
/CONTINUITY_BIBLE.md
/AGENTS.md
```

---

*Set up with animated-reels-director skill workflow.*