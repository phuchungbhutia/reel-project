# AGENTS.md — reel-project

Remotion 4.0.549 reel project (9:16). Follow the production rules in `CONTINUITY_BIBLE.md`.

## Commands (run in project root, PowerShell — `&&` does NOT work, chain with `;`)
- `npm run lint` — eslint + tsc (must pass before render)
- `npm run dev` — Remotion Studio preview
- `npm run render:reel` — render `MyReel` → `out/reel-raw.mp4` (1080×1920, 30fps, 690f)
- `npm run still:hook` / `npm run still:cta` — QA stills at frames 45 / 640
- `npm run finish` — loudnorm to −14 LUFS/−1.5 dBTP, contact sheet, SHA256 (`scripts/finish.ps1`)
- `npm run audit` — ffprobe streams, loudness, black/frozen detect, contact sheet (`scripts/audit.ps1`)

## Toolchain quirk (verified)
- **No system `ffmpeg`/`ffprobe` on PATH.** Use the Remotion-bundled binaries:
  `node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe` (+ `ffprobe.exe`).
  `scripts/finish.ps1` / `scripts/audit.ps1` resolve them automatically.
- `edge-tts` IS available (also via `uvx edge-tts`).
- Bundled ffmpeg is **stripped**: no `fps`/`tile`/`select`/`blackdetect`/`freezedetect` filters, no `wrapped_avframe` encoder (`-f null -` fails). Contact sheets = `-ss` seeks + `scripts/contact_sheet.py` (Pillow); decode check = `ffprobe -count_frames`. `scripts/finish.ps1`/`audit.ps1` already handle all of this — don't reinvent.
- Raw Remotion render is `yuvj420p` (full-range, from jpeg stills). `finish.ps1` range-converts to limited `yuv420p` — keep that step or platforms may wash out colors.
- PowerShell 5.1 traps in scripts: `$Input` is reserved (use `$InFile`), `${Var}:` braces required before `:` in filter strings, `$ErrorActionPreference="Stop"` aborts on ffmpeg stderr. Scripts are already fixed for all three.

## Workflow order (do not reorder)
1. Edit narration text in `public/narration.txt`
2. `edge-tts --voice en-US-GuyNeural --file public\narration.txt --write-media public\narration.mp3 --write-subtitles public\narration.srt`
3. Measure: bundled `ffprobe … format=duration public\narration.mp3`
4. Set `TOTAL_FRAMES = round(duration × 30)` in `src/data/script.ts`; update beat frames + `src/data/captions.ts` from the SRT timings (current: 23.016s → 690f)
5. `npm run lint` → `npm run render:reel` → `npm run finish` → `npm run audit`
6. Extract/inspect key frames (`qa/contact-sheet*.png`) — no text clipping/overlap before calling it done

## Output contract
1080×1920, 30fps (60 only for speed-ramp shots), H.264 MP4, AAC 48kHz stereo, −14 LUFS / −1.5 dBTP, A/V duration Δ ≤ 0.15s.
Safe margins: top 150px, bottom 250px, sides 80px — captions sit at bottom 360px, left 80 / right 140 (right icon rail). Debug guides: `showGuides` prop / `npx remotion still MyReel --props='{"showGuides":true}'`.

## Layout
- `src/data/script.ts` — beat sheet (spoken/on-screen/visual/frames); source of truth for timing
- `src/data/captions.ts` — 1–4 word caption chunks (Remotion `Caption` shape); sentence timings evenly split — refine with faster-whisper only if karaoke precision is needed
- `src/components/Reel.tsx` | `BeatScene.tsx` | `CaptionOverlay.tsx`
- `scripts/script.md` (Audit-1 beat sheet), `scripts/finish.ps1`, `scripts/audit.ps1`
- `publish/metadata.md` — titles/captions/hashtags package (update on every new reel)

## Blood Oath 1975 reel (`script-to-reel` contract, equivalents pipeline)
Composition `BloodOath1975` (1080x1920 @30fps, 1876f, silent picture; audio muxed later).
Pixel-art-RPG look (animation-styles 64-inspired 216x384 logical framebuffer, original sprites).
Source package: `scripts/blood-oath/` (research.md, narration_timed.txt, characters.md, shotlist.md).

Pipeline (audio-first, do not reorder):
1. `python scripts/synth_blood_oath.py` — per-beat edge-tts (en-US-AndrewMultilingualNeural, pitch -3Hz, adaptive rate fit), faster-whisper word timings (edge_tts 7.x streams no WordBoundary; decode mp3 -> 16k wav via bundled ffmpeg -> numpy for faster-whisper, PyAV loader is broken in this env). Writes `out/blood-oath-1975/{shots,captions}.json` + `src/videos/blood-oath/timing.generated.ts`.
2. `python scripts/build_mix.py` — voice EQ + procedural score (-6dB duck, 0.6s drop at 46.65-47.25s) + SFX (wind, convoy, footsteps, gunshot on word "shot" 20.99s, door creak, ham static/morse) -> `mix.wav` at -16 LUFS. TRUE-PEAK: tanh soft-limit overshoots intersample ~+2.6 dB (TP +1.6 at 0.891 ceiling!) — script searches ceilings down until TP <= -1.15 dBTP (landed 0.53 -> -1.22).
3. `npm run lint` (tsc must pass) -> fast stills: `$env:REMOTION_TMP="$PWD\.remotion-tmp"; node scripts/fast-stills.mjs BloodOath1975 out/blood-oath-1975/shots.json 0.38 0.38` -> inspect `qa/sheet_stills.jpg`, fix, repeat.
4. Render silent 2K: `$env:TEMP/$env:TMP=.remotion-tmp; npx remotion render BloodOath1975 out/blood-oath-1975/video_silent.mp4 --scale=1.3333333333333333 --gl=angle --overwrite`
5. `python scripts/mux_and_qa.py out/blood-oath-1975/video_silent.mp4 out/blood-oath-1975/mix.wav out/blood-oath-1975/final_2k.mp4 out/blood-oath-1975/qa out/blood-oath-1975/shots.json` — range-converts yuvj420p->yuv420p (CRF10), AAC mux, QA report (streams, LUFS/TP, frame count, black/white/frozen probes at logical res, contact sheet). 12/12 PASS on 2026-12-10 run.

Scene/caption rules learned: captions = inline spans (flex gap + active scale() made word spacing collapse — use marginRight + bg highlight, no transform); `shotProgress` blends smootherstep with linear so camera creep never hits zero at shot tails (pure smootherstep = frozen tails); gunshot kick shot3 @213f local, smear kick shot7 @188f local (`KICKS` in reelkit.tsx).
Caption typography (2026-12-10 restyle): Fredoka 600/700 from `public/fonts/` via @font-face + delayRender/continueRender gate in `ShortCaptions`; dark translucent pill (`rgba(7,9,20,0.82)`, 2px white-32 border, radius 999) at bottom 14%; keyword highlight = solid yellow `#FFD60A` badge, dark text, radius 10; negative/action words in `RED_CAPTION_WORDS` = `#FF453A` (takes precedence over badge); `ALERT_CAPTION_WORDS` (blood/shot/dead/prisoner) adds red × circle badge. Re-render stills + full 2K after any caption-style change.
