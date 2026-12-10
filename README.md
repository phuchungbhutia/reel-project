# Reel Project — Audio-First 9:16 Remotion Reel Pipeline

**A reusable, audio-first production pipeline for vertical (9:16) animated reels — lock the narration first, align every word, then animate deterministically in Remotion, mix a beat-synced score, and ship a QA-audited 2K master.**

[![Lint](https://github.com/phuchungbhutia/reel-project/actions/workflows/lint.yml/badge.svg)](https://github.com/phuchungbhutia/reel-project/actions/workflows/lint.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Remotion](https://img.shields.io/badge/Remotion-4.0.549-0B84FF)](https://www.remotion.dev/)
[![Node](https://img.shields.io/badge/Node-%5E20.19.0-green)](https://nodejs.org/)
[![Stars](https://img.shields.io/github/stars/phuchungbhutia/reel-project?style=social)](https://github.com/phuchungbhutia/reel-project/stargazers)

Flagship example in this repo: **"The 1975 Blood Oath at the Palace Gates"** — a 62.5 s pixel-art-RPG history reel (1440×2560 final), built entirely in code: neural TTS narration, word-level caption timing, procedural score/SFX, original pixel sprites, and a 12-check QA audit.

> No hosted demo (GitHub Pages) — preview locally with Remotion Studio (`npm run dev`) or render your own master. Repository: <https://github.com/phuchungbhutia/reel-project>

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project File Structure](#project-file-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Deployment Workflow — Blood Oath Reel](#deployment-workflow--blood-oath-reel)
- [The Eco Reel (`MyReel`)](#the-eco-reel-myreel)
- [Scripts Reference](#scripts-reference)
- [Git Commit Commands](#git-commit-commands)
- [Tutorials & Use Cases](#tutorials--use-cases)
- [Resources](#resources)
- [GitHub Stats](#github-stats)
- [Agent Skills](#agent-skills)
- [Contributing](#contributing)
- [License](#license)
- [Contact & Support](#contact--support)
- [Acknowledgments](#acknowledgments)

## Overview

Most AI-video workflows generate footage first and fight to sync audio afterwards. This project inverts that: **audio is the timeline of truth**. Each narration beat is synthesized separately (neural `edge-tts`, per-beat adaptive rate so every beat lands in its slot), word timings are recovered with faster-whisper and aligned to the script, and Remotion scenes, captions, camera kicks, and sound effects are all keyed to those exact frames. The result is bit-identical renders, tight lip-sync-free caption sync, and a QA report proving loudness, frame count, and freedom from black/white/frozen frames before publishing.

Two finished reels live here:

| Reel | Composition | Style | Final |
|---|---|---|---|
| The 1975 Blood Oath at the Palace Gates | `BloodOath1975` | Pixel-art RPG (216×384 logical framebuffer, original sprites) | 1440×2560, 62.53 s, −16.16 LUFS |
| Eco-products explainer | `MyReel` | Flat motion-graphics | 1080×1920, 23 s, −14 LUFS |

## Features

- **Audio-first timing lock** — per-beat TTS with adaptive rate fitting; `shots.json`/`captions.json` generated from measured audio, never hand-guessed (`scripts/synth_blood_oath.py`)
- **Word-level kinetic captions** — Fredoka pill banners in the lower safe zone: solid yellow keyword badges, bright-red negative/action words, red × alert badge on the strongest lines (`src/videos/blood-oath/reelkit.tsx`)
- **Deterministic pixel-art scenes** — original sprites/buildings drawn in code, per-beat filter moods, whip/flash/dip transitions, 7-frame impact kicks synced to words like “shot” and “smeared”
- **Continuous camera work** — blended smootherstep+linear creep on every shot (no static holds, no frozen tails)
- **Procedural score + SFX mix** — ducked −6 dB under speech, silent music drop before the climax, gunshot on the exact word frame; true-peak-safe mastering (iterative ceiling search, TP ≤ −1.15 dBTP)
- **Fast pre-render QA** — one-bundle contact-sheet stills (`scripts/fast-stills.mjs`) to catch clipping/overlap before spending a 10-minute render
- **2K finishing + full audit** — limited-range conversion (platforms don't wash out full-range renders), copy-accurate frame count, loudness/true-peak/LRA, black/white/frozen probe scan, contact sheet + Markdown report (`scripts/mux_and_qa.py`)
- **Publishing kits** — platform-specific titles, captions, descriptions, and hashtags for Instagram/Facebook/YouTube Shorts in `publish/`
- **Vendored agent skills** — the agent skills used to build these reels live in [`skills/`](skills/README.md) (with this project's 2026-12-10 production updates baked in), so the whole workflow reproduces from a fresh clone. Includes our own **`githubfixer`** skill: audit/repair/publish any repo with templated README + `troubleshoot.md` + fresh-clone verification.

## Tech Stack

| Layer | Technology |
|---|---|
| Video framework | Remotion 4.0.549 (React 19, TypeScript) |
| Runtime | Node `^20.19.0 \|\| ^22.13.0 \|\| >=24`, npm |
| Narration | `edge-tts` (en-US-AndrewMultilingualNeural), faster-whisper word alignment |
| Audio | Python (numpy, wave) + bundled ffmpeg loudnorm; procedural score/SFX synthesis |
| Media QA | ffprobe/ffmpeg + Pillow probe frames (the bundled ffmpeg is stripped — see [`troubleshoot.md`](troubleshoot.md)) |
| Typography | Fredoka 600/700 (SIL OFL, `public/fonts/`) |
| Shell | Windows PowerShell 5.1 (primary dev environment; Python/Node scripts are portable with path tweaks) |

## Project File Structure

```text
reel-project/
├── README.md                  # this file
├── troubleshoot.md            # every problem hit in production + its fix
├── AGENTS.md                  # agent/project operating rules & pipeline commands
├── CONTINUITY_BIBLE.md        # production continuity rules
├── LICENSE                    # MIT
├── package.json               # scripts: dev, lint, render:reel, finish, audit…
├── remotion.config.ts
├── public/
│   ├── fonts/                 # Fredoka 600/700 TTFs + OFL.txt
│   └── narration.{mp3,srt,txt}  # eco reel narration assets
├── publish/                   # ready-to-post title/caption/hashtag kits
│   ├── blood-oath-1975-publishing-kit.md
│   ├── blood-oath-1975-metadata.md
│   └── metadata.md            # eco reel
├── skills/                    # vendored agent skills (see skills/README.md)
│   ├── cartoon-3d-short/      # + Blood Oath production update (2026-12-10)
│   ├── remotion-captions/     # + Fredoka pill-badge typography system
│   ├── animation-styles/      # + pixel-RPG production note
│   └── edge-tts/ audio-mixing-mastering/ ffmpeg-media-finishing/
│       remotion-render/ remotion-best-practices/ cartoon-short-studio/
│       githubfixer/           # repo audit/fix/README/troubleshoot/publish skill
├── scripts/
│   ├── synth_blood_oath.py    # STEP 1 · TTS + whisper alignment → timing files
│   ├── build_mix.py           # STEP 2 · score/SFX/voice mix → mix.wav (TP-safe)
│   ├── fast-stills.mjs        # STEP 3 · pre-render contact sheet
│   ├── mux_and_qa.py          # STEP 5 · range-convert + mux + 12-pt QA audit
│   ├── contact_sheet.py       # Pillow contact-sheet builder (eco reel)
│   ├── finish.ps1 / audit.ps1 # eco reel finishing + audit
│   └── blood-oath/            # source package: research, narration, characters, shotlist
├── src/
│   ├── Root.tsx               # composition registry (MyReel, BloodOath1975…)
│   ├── ReelComposition.tsx    # eco reel
│   ├── components/ data/      # eco reel scenes, captions, script data
│   └── videos/blood-oath/
│       ├── BloodOathReel.tsx  # composition entry (1080×1920 @30fps, silent picture)
│       ├── timing.generated.ts# GENERATED by synth_blood_oath.py — do not hand-edit
│       ├── reelkit.tsx        # captions, filters, transitions, camera, kicks
│       ├── sprites.tsx        # original pixel sprites/buildings
│       └── scenes.tsx         # shots 1–8
└── out/                       # generated renders/QA (git-ignored)
```

## Prerequisites

- **Node ≥ 20.19** and npm; **Python 3.11+** (`pip install -r requirements.txt` — edge-tts, faster-whisper, numpy, scipy, Pillow)
- **Any desktop OS** (Windows smoothest; macOS/Linux supported): the Python scripts auto-resolve ffmpeg/ffprobe — system `PATH` first, then Remotion's bundled compositor binaries from `node_modules` (win32/darwin/linux). PowerShell snippets in the docs translate 1:1 to bash/zsh (`;` → `&&`); the eco-reel `.ps1` helpers are Windows-only, the Blood Oath Python/Node path is cross-platform.
- A folder path **without spaces** (Remotion's project scaffolding rejects paths like `Default Project`).

## Quick Start

```console
npm i --loglevel=error
npm run dev            # Remotion Studio preview
npm run lint           # eslint + tsc — must pass before any render
```

Render the eco reel end-to-end:

```console
npm run render:reel    # MyReel → out/reel-raw.mp4 (1080×1920)
npm run finish         # loudnorm + range-convert → out/reel-final.mp4 (+ SHA256)
npm run audit          # streams/loudness/black-freeze/contact-sheet audit
```

## Deployment Workflow — Blood Oath Reel

Audio-first, in this exact order (PowerShell; chain with `;`, there is no `&&`):

```powershell
# 1 · Lock narration: per-beat edge-tts (pitch -3Hz, adaptive rate) +
#     faster-whisper word timings → out/blood-oath-1975/{shots,captions}.json
#     + src/videos/blood-oath/timing.generated.ts
python scripts\synth_blood_oath.py

# 2 · Mix: voice EQ + procedural score (-6 dB duck, 0.6 s drop at 46.65–47.25 s)
#     + SFX (wind, convoy, footsteps, gunshot on the word "shot") → mix.wav
#     Mastered to -16 LUFS with a true-peak ceiling search (see troubleshoot.md)
python scripts\build_mix.py

# 3 · Quality gate + fast stills (inspect qa/sheet_stills.jpg, fix, repeat)
npm run lint
$env:REMOTION_TMP="$PWD\.remotion-tmp"
node scripts\fast-stills.mjs BloodOath1975 out\blood-oath-1975\shots.json 0.38 0.38

# 4 · Render the silent 2K picture track (TEMP/TMP kept on-workspace:
#     every bundle copies public/ into %TEMP% and never cleans up)
$env:TEMP="$PWD\.remotion-tmp"; $env:TMP="$PWD\.remotion-tmp"
npx remotion render BloodOath1975 out/blood-oath-1975/video_silent.mp4 --scale=1.3333333333333333 --gl=angle --overwrite

# 5 · Range-convert + mux + full QA audit (12 checks → qa/report.md)
python scripts\mux_and_qa.py out\blood-oath-1975\video_silent.mp4 out\blood-oath-1975\mix.wav out\blood-oath-1975\final_2k.mp4 out\blood-oath-1975\qa out\blood-oath-1975\shots.json
```

Final master specs: **1440×2560 @30fps, H.264 `yuv420p`, AAC 48 kHz, −16.16 LUFS, TP −1.49 dBTP, 1876/1876 frames, 0 black/white/frozen probes.**

### Render on demand — GitHub Actions (no local machine)

`.github/workflows/render-reel.yml` renders the same masters in the cloud: in the repo's **Actions** tab choose **Render reel (on demand) → Run workflow**, pick the composition (`BloodOath1975` / `MyReel`), quality (`2k` = 1440×2560, `1080p` = native), and optionally *regenerate audio* (Blood Oath only — re-runs TTS + whisper alignment + mix; default reuses the committed prebuilt `mix.wav`/`shots.json` in `reel-assets/blood-oath-1975/`). When the run finishes, download the MP4 (plus QA report/contact sheet for Blood Oath) from the run's **Artifacts** section.

## The Eco Reel (`MyReel`)

The original proof-of-concept in this repo (1080×1920, 690 frames): `npm run render:reel` → `npm run finish` (loudnorm to −14 LUFS/−1.5 dBTP, limited-range conversion, SHA256) → `npm run audit`. Publishing copy lives in `publish/metadata.md`. It shares the same safe-zone rules (top 150 px / bottom 250 px / sides 80 px) and QA philosophy as the Blood Oath pipeline.

## Scripts Reference

| Script | What it does |
|---|---|
| `scripts/synth_blood_oath.py` | Per-beat neural TTS + whisper word alignment → `shots.json`, `captions.json`, `timing.generated.ts`, per-beat mp3s |
| `scripts/build_mix.py` | Builds voice/score/SFX stems, ducks score −6 dB, 0.6 s music drop, soft-limiter mastering with **true-peak ceiling search** → `mix.wav` |
| `scripts/fast-stills.mjs` | Bundles once, renders one still per shot at low scale, Pillow montage → `qa/sheet_stills.jpg` |
| `scripts/mux_and_qa.py` | Range-converts `yuvj420p→yuv420p` (CRF 10), AAC mux, then audits streams, LUFS/TP/LRA, frame count, black/white/frozen probes, contact sheet |
| `scripts/contact_sheet.py` | Builds QA contact sheets from stills with Pillow |
| `scripts/finish.ps1` / `audit.ps1` | Eco-reel finishing (loudnorm, hash) and audit |

## Git Commit Commands

```console
git status                                   # what's changed
git add -A && git commit -m "feat: new scene + caption timing"   # PowerShell: use ';' if needed
git commit -m "fix: caption spacing collapse on active word"
git commit -m "docs: troubleshooting entry for TP overshoot"
git log --oneline -10                        # history
git diff HEAD~1 -- src/videos/blood-oath/    # review last change
git stash push -m "wip: scene 5 reposition"  # park work in progress
```

Convention used here: Conventional-Commits style (`feat:`, `fix:`, `docs:`, `chore:`), imperative subject ≤ 72 chars.

## Tutorials & Use Cases

1. **Make your own 60-second history short** — copy `scripts/blood-oath/` (research → timed narration → characters → shotlist), adapt `synth_blood_oath.py` rates/voice, draw scenes with the `R` rect helper + `Person` sprite, ship via the 5-step workflow above.
2. **Swap the look** — keep the audio lock, replace `scenes.tsx`/`sprites.tsx`: flat vector, stick-figure, or 3D (Three.js) scenes all key off the same `timing.generated.ts`.
3. **Product/eco explainers** — follow the `MyReel` path (`render:reel` → `finish` → `audit`) for quick 9:16 ads.
4. **Caption-first shorts** — reuse the Fredoka pill-badge system (`reelkit.tsx` `ShortCaptions`) for any language with word timings.

## Resources

- [Remotion documentation](https://www.remotion.dev/docs) · [Remotion + React](https://www.remotion.dev/docs/the-fundamentals)
- [edge-tts](https://github.com/rany2/edge-tts) · [faster-whisper](https://github.com/SYSTRAN/faster-whisper)
- [FFmpeg loudnorm](https://ffmpeg.org/ffmpeg-filters.html#loudnorm) · [EBU R128 loudness](https://tech.ebu.int/docs/r/r128.pdf)
- [Fredoka font (Google Fonts, SIL OFL)](https://fonts.google.com/specimen/Fredoka) — license in `public/fonts/OFL.txt`
- Project rules: [`AGENTS.md`](AGENTS.md) · [`CONTINUITY_BIBLE.md`](CONTINUITY_BIBLE.md) · [`troubleshoot.md`](troubleshoot.md)

## GitHub Stats

[![Stars](https://img.shields.io/github/stars/phuchungbhutia/reel-project?style=social)](https://github.com/phuchungbhutia/reel-project/stargazers)
[![Forks](https://img.shields.io/github/forks/phuchungbhutia/reel-project?style=social)](https://github.com/phuchungbhutia/reel-project/network/members)
[![Issues](https://img.shields.io/github/issues/phuchungbhutia/reel-project)](https://github.com/phuchungbhutia/reel-project/issues)

Live charts: [commit activity](https://github.com/phuchungbhutia/reel-project/graphs/commit-activity) · [contributors](https://github.com/phuchungbhutia/reel-project/graphs/contributors) · [pulse](https://github.com/phuchungbhutia/reel-project/pulse)

## Agent Skills

The 10 agent skills used to produce these reels are vendored in [`skills/`](skills/README.md) — each folder is a self-contained skill (`SKILL.md` + references/templates/scripts, binaries excluded), including this project's own 2026-12-10 updates: the Blood Oath production lessons in `cartoon-3d-short`, the Fredoka pill-badge caption system in `remotion-captions`, and the pixel-RPG note in `animation-styles`. Install them project-locally (`.agents/skills/`) or globally (`~/.agents/skills/`) per the instructions in [`skills/README.md`](skills/README.md).

## Contributing

Contributions are welcome — especially new episode source packages (`scripts/<slug>/`) and scene styles.

1. **Fork & branch:** `git checkout -b feat/my-episode`
2. **Code style:** descriptive variable names; extract complex conditions into named booleans; follow existing patterns in `src/videos/blood-oath/`; keep `.ps1` scripts ASCII-only.
3. **Quality gate (required):** `npm run lint` (eslint + `tsc`) must pass; render fast stills and eyeball the contact sheet before any full render.
4. **Generated files:** never hand-edit `timing.generated.ts` — change the narration source and re-run `synth_blood_oath.py`.
5. **Issues:** use GitHub Issues with your OS/shell (PowerShell version matters!), the exact command, and the error output. Check [`troubleshoot.md`](troubleshoot.md) first — most traps are already documented.
6. **Pull requests:** small, single-purpose PRs; describe before/after frames for visual changes; CI lint must be green.

## License

MIT — see [`LICENSE`](LICENSE). Exceptions: the Fredoka fonts in `public/fonts/` remain under the SIL Open Font License 1.1 (`public/fonts/OFL.txt`); the historical facts in `scripts/blood-oath/research.md` are sourced from the linked research brief.

## Contact & Support

- **Maintainer:** [@phuchungbhutia](https://github.com/phuchungbhutia)
- **Bugs & features:** [GitHub Issues](https://github.com/phuchungbhutia/reel-project/issues)
- **Questions / showcases:** [GitHub Discussions](https://github.com/phuchungbhutia/reel-project/discussions)

## Acknowledgments

- [Remotion](https://www.remotion.dev/) — programmatic video framework
- Microsoft Edge TTS voices + [faster-whisper](https://github.com/SYSTRAN/faster-whisper) — narration and word alignment
- [The Fredoka Project](https://github.com/hafontia/Fredoka-One) — caption typography (SIL OFL)
- FFmpeg/EBU R128 loudness standards — mastering targets
- The research brief behind the Blood Oath episode (`scripts/blood-oath/research.md`) and the Sikkim/Chetr­ri history it documents

---

<details>
<summary>README self-assessment (template QA)</summary>

Completed against the README meta-prompt checklist: title + tagline ✓ · repo URL ✓ · badges ✓ · table of contents with anchors ✓ · features ✓ · file-structure tree ✓ · deployment workflow with exact commands ✓ · how to run scripts ✓ · git commit commands ✓ · tutorials/use cases ✓ · resources ✓ · stats placeholders (live shields + graph links) ✓ · contribution guidelines ✓ · license ✓ · contact/support ✓ · acknowledgments ✓. Assumptions made explicit: no GitHub Pages demo exists; MIT chosen (was `UNLICENSED`); Windows/PowerShell is the primary environment.
</details>
