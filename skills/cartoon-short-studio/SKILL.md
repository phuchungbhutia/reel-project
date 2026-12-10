---
name: cartoon-short-studio
description: >-
  Bootstrap, verify, and operate the Remotion + Three.js + React Three Fiber 2D-on-3D
  animated story shorts studio (cartoon-short-kit) together with its six companion
  skill repositories (claude-animated-shorts, threejs-skills, watch, rea-video,
  cinematic-skills, and webapp-testing). Use whenever the user asks to set up,
  scaffold, clone, verify, or produce a 2D-on-3D animated short using the
  cartoon-short-kit studio workspace.
---

# Cartoon Short Studio (2D-on-3D Remotion + Three.js + R3F)

End-to-end workspace bootstrap and production runbook for making 55–70 s vertical (`1080x1920`, 2K export `1440x2560`) 2D-characters-in-a-3D-world animated story shorts using `cartoon-short-kit` (derived from `claude-animated-shorts`) and five companion reference/QA skills.

## Installing This Skill

Extract `cartoon-short-studio/` into either:
- Global skills folder: `~/.agents/skills/cartoon-short-studio/` (or `~/.gemini/config/skills/cartoon-short-studio/`)
- Project-specific skills folder: `<project>/.agents/skills/cartoon-short-studio/`

---

## 1. Bootstrap a Workspace

Run [scaffold_workspace.ps1](./scripts/scaffold_workspace.ps1) with your desired workspace directory (replace `<skill-dir>` with the directory containing this `SKILL.md`):

```powershell
powershell -ExecutionPolicy Bypass -File "<skill-dir>\scripts\scaffold_workspace.ps1" -TargetDir "C:\path\to\cartoon-short-studio"
```

What it creates:
1. `<TargetDir>\skills\` with all 6 companion repositories:
   - `claude-animated-shorts` (`mromidev/claude-animated-shorts`)
   - `threejs-skills` (`CloudAI-X/threejs-skills`)
   - `watch` (`bradautomates/claude-video` → `skills/watch`)
   - `rea-video` (`JuneYaooo/rea-video`)
   - `cinematic-skills` (`AustinZ21/cinematic-skills`)
   - `webapp-testing` (`anthropics/skills` → `skills/webapp-testing`)
2. `<TargetDir>\cartoon-short-kit\` scaffolded with pinned compatible dependencies (see [dependencies.md](./references/dependencies.md)), `src/index.ts`, `src/Root.tsx`, `remotion.config.ts`, `src/videos/bridge/`, `scripts/`, `audio/`, and `public/bridge/kenney/`.
3. Automatically applies verified compatibility fixes:
   - Strict TypeScript fix for `<EffectComposer>` children array in `src/videos/bridge/Bridge.tsx`
   - Dynamic `ROOT` resolution in `scripts/bridge_merge.py`
   - Auto-creation of output directories and Chrome fallback in `scripts/bridge-stills.mjs` and `scripts/bridge_shots.py`

Then install Node.js and Python dependencies:

```powershell
npm --prefix "<TargetDir>\cartoon-short-kit" install
python -m pip install -r "<TargetDir>\cartoon-short-kit\requirements.txt"
```

---

## 2. Verify the Studio

Run [verify_studio.ps1](./scripts/verify_studio.ps1) to validate the full toolchain:

```powershell
powershell -ExecutionPolicy Bypass -File "<skill-dir>\scripts\verify_studio.ps1" -KitDir "<TargetDir>\cartoon-short-kit"
```

Verification checks:
1. `npm run typecheck` (`tsc --noEmit`) — zero TypeScript errors.
2. Python libraries (`numpy`, `scipy`, `PIL`, `cv2`, `playwright`, `yt_dlp`) and audio DSP module imports (`dsp`, `instruments`, `timeline`, `sfx_gen`, `sfx`, `music`).
3. `python scripts/bridge_shots.py` — generates `out/bridge/shots.json`.
4. `npm run stills` — renders half-scale WebGL/ANGLE JPEG test stills (`out/bridge/still_100.jpg`, `still_400.jpg`, `still_1200.jpg`).
5. `python scripts/sbs_sheet.py` — stitches a review contact sheet (`out/bridge/test_sheet.jpg`).

> **Note:** `git clone`, `npm install`, `pip install`, and headless Chrome still renders require network / localhost DevTools access if running inside a restricted sandbox.

---

## 3. Starting a New Short

Consult [skills-map.md](./references/skills-map.md) to combine all six skills across the pipeline:

1. **Research & Deconstruct References** — Use `skills/watch` or `skills/rea-video` to inspect reference videos, pacing, audio, and shot lists.
2. **Plan Shots & Camera Moves** — Use `skills/cinematic-skills` (`shot-director`, `still-to-film`) and `skills/claude-animated-shorts/references/STYLE_BIBLE.md`.
3. **Clone the Proven Template** — Copy `cartoon-short-kit/src/videos/bridge/` to `src/videos/<slug>/` and register a new `<Composition>` in `src/Root.tsx`.
4. **Customize 3D World & Shaders** — Use `skills/threejs-skills` for Three.js/R3F lighting, shaders, materials, postprocessing, and performance.
5. **Render Look-Check Stills** —
   ```powershell
   $env:BRIDGE_COMP = "<CompId>"
   node scripts/bridge-stills.mjs out/<slug>/still_ 100,400,1200 0.5
   ```
   Optional: set `$env:REMOTION_TMP = "D:/remotion-tmp"` (use forward slashes in JS strings) when `public/` grows large.
6. **Synthesize Audio & Final 2K Render** — Adapt `audio/*.py`, render at `--scale 1.3333` (`1440x2560`), mux with `ffmpeg -map 0:v:0 -map 1:a:0`, and run `python scripts/short_qa.py`.
7. **Browser / UI Verification** — Use `skills/webapp-testing` (Playwright) to inspect interactive Remotion Studio previews or custom web tools.
