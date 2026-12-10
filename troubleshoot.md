# Troubleshooting — Reel Project

Every problem hit while building the eco reel and **The 1975 Blood Oath** pixel-art reel, with its cause and the fix that shipped. Read this before debugging — most traps are environment-specific (Windows + PowerShell 5.1 + Remotion's bundled ffmpeg) and repeat across episodes.

---

## 1. Setup & environment

### 1.1 Remotion scaffolding rejects the folder path
- **Problem:** `npx create-video` fails when the project lives under `C:\Users\phuch\OneDrive\Documents\Default Project`.
- **Cause:** the path contains a space; parts of the toolchain quote it incorrectly.
- **Fix:** work from a spaceless path — this project lives at `C:\Users\phuch\Documents\reel-project`.

### 1.2 `ffmpeg` / `ffprobe` not found
- **Problem:** `ffmpeg: command not found` in PowerShell; nothing is on `PATH`.
- **Cause:** no system ffmpeg installed.
- **Fix:** use Remotion's bundled binaries (the Python scripts resolve them automatically):

```text
node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe
node_modules\@remotion\compositor-win32-x64-msvc\ffprobe.exe
```

### 1.3 Bundled ffmpeg is stripped of key filters
- **Problem:** `blackdetect`, `freezedetect`, `fps`, `tile`, `select` filters and the `wrapped_avframe` encoder are missing; piping `f32le` audio out also fails.
- **Cause:** `@remotion/compositor-win32-x64-msvc` ships a minimal ffmpeg build.
- **Fix:** reimplement QA with `-ss` seeks + Pillow probe frames (see `scripts/mux_and_qa.py` / `scripts/contact_sheet.py`), and decode audio to intermediate **wav files** instead of pipes.

### 1.4 System drive fills up during renders (ENOSPC)
- **Problem:** renders die with `ENOSPC`; `%TEMP%` grows by gigabytes per bundle.
- **Cause:** every Remotion bundle copies `public/` into a `remotion-webpack-bundle-*` folder under TEMP and never deletes it.
- **Fix:** pin TEMP/TMP to the workspace before rendering, and sweep old bundles when a project is finished:

```powershell
$env:TEMP="$PWD\.remotion-tmp"; $env:TMP="$PWD\.remotion-tmp"; $env:REMOTION_TMP="$PWD\.remotion-tmp"
npx remotion render BloodOath1975 out/blood-oath-1975/video_silent.mp4 --scale=1.3333333333333333 --gl=angle --overwrite
```

### 1.5 PowerShell 5.1 traps
- **Problem:** `&&` and heredocs fail; scripts abort on ffmpeg's stderr output; `${Var}:` needed before `:` in filter strings; `$Input` is a reserved automatic variable.
- **Cause:** PS 5.1 has no `&&`; `$ErrorActionPreference="Stop"` treats native-command stderr as fatal; `$Input` is reserved.
- **Fix:** chain with `;`; never set `$ErrorActionPreference="Stop"` around ffmpeg calls; write `${Var}:` (e.g. `"${InFile}:"`) inside double-quoted filter strings; name file variables `$InFile`, not `$Input`; keep `.ps1` files **ASCII-only** (curly quotes/em-dashes break PS 5.1 parsing); feed Python via `@'...'@ | python -` instead of heredocs.

### 1.6 Scratch `.ts` files inside `out/` break `tsc`
- **Problem:** `tsc --noEmit` suddenly reports errors in files you only meant as notes.
- **Cause:** `out/` is inside the tsconfig include graph.
- **Fix:** name scratch files `.txt`.

### 1.7 Vendored skill templates break `tsc` after cloning fresh
- **Problem:** `npm run lint` fails with `Cannot find module 'three'` / `@remotion/google-fonts/Inter` inside `skills/cartoon-3d-short/templates/...` even though the project code is untouched.
- **Cause:** the default tsconfig has no `include`, so `tsc` type-checks **every** `.ts/.tsx` in the repo — including example/template files vendored under `skills/`, which reference packages this project doesn't install.
- **Fix:** exclude the vendored skills from the project graph in `tsconfig.json`:

```json
"exclude": ["remotion.config.ts", "node_modules", "skills"]
```

Verified with a fresh clone: `npm ci` → `npm run lint` passes once `skills/` is excluded. (ESLint only runs on `src/`, so it was never affected.)

---

## 2. Narration synthesis (TTS + word timings)

### 2.1 No per-word timings from edge-tts
- **Problem:** `edge_tts` 7.4.2 streams only `SentenceBoundary` events — there is no `WordBoundary`, so word-level caption timing is impossible from TTS alone.
- **Cause:** upstream API change/removal.
- **Fix:** synthesize per-beat mp3s, transcribe with **faster-whisper**, and align the whisper words back to the script tokens in order (`scripts/synth_blood_oath.py`). Normalise tokens by stripping `[^a-z'-]` before matching so punctuation/hyphenation differences don't misalign.

### 2.2 faster-whisper crashes loading mp3 via PyAV
- **Problem:** PyAV loader rejects metadata kwargs; bundled ffmpeg can't emit `f32le` to a pipe either.
- **Cause:** broken default audio loader in this environment (see 1.3).
- **Fix:** decode mp3 → 16 kHz wav with the bundled ffmpeg, read samples with Python's `wave` module, pass a float32 numpy array to faster-whisper.

### 2.3 Beats don't land in their time slots
- **Problem:** a fixed TTS rate makes the hook come out long/short versus the shot plan.
- **Cause:** different sentences speak at different speeds at the same rate setting.
- **Fix:** per-beat **adaptive rate fit** — binary-search the rate per beat until the measured duration hits the slot (e.g. hook beat at +50% → 6.38 s). Segments are then placed back-to-back with a 0.15 s breath + 0.5 s tail. Voice: `en-US-AndrewMultilingualNeural`, pitch `-3Hz`.

---

## 3. Mixing & mastering

### 3.1 Gain changes have no effect on loudness
- **Problem:** raising pre-limiter gain leaves integrated loudness unchanged.
- **Cause:** the soft limiter simply pulls the extra level back down — linear peak scaling “cancels” the gain.
- **Fix:** iterate: apply gain → soft-limit → measure with ffmpeg `loudnorm` → adjust gain by the measured delta (implemented in `scripts/build_mix.py`).

### 3.2 True peak overshoots after “−1 dB” limiting ⚠️
- **Problem:** a mix limited to sample peak 0.891 (−1.0 dBFS) measures **+1.61 dBTP** true peak; the AAC encode adds a bit more (+1.66 dBTP) and fails the ≤ −1.0 dBTP spec.
- **Cause:** heavy tanh soft-limiting creates intersample peaks far above the sample ceiling (~+2.6 dB overshoot).
- **Fix:** **true-peak ceiling search** — rebuild at ceilings 0.891 → 0.75 → 0.63 → 0.53 → 0.45 until loudnorm `input_tp ≤ −1.15 dBTP` (leaves margin for AAC's ~+0.05 dB). Landed: ceiling 0.53 → WAV −1.22 dBTP → final AAC −1.49 dBTP at −16.16 LUFS. Measuring `input_tp` from loudnorm JSON is mandatory — sample peak tells you nothing here.

### 3.3 Score masks the narration
- **Problem:** procedural score competes with speech intelligibility.
- **Fix:** duck the score **−6 dB under speech**, and insert a **0.6 s silent music drop** (46.65–47.25 s) immediately before the climax (“blood.” at 47.268 s). SFX (wind, convoy rumble, footsteps, door creak, ham static/morse) stay sparse; the gunshot is placed on the exact word frame (“shot”, 20.992 s) and doubled by a 7-frame visual impact kick.

---

## 4. Remotion rendering & captions

### 4.1 Caption word spacing collapses around the active word
- **Problem:** the currently-spoken word visually merges with its neighbour (“walkedalone”).
- **Cause:** flex `gap` + `transform: scale(1.14)` on the active word — transforms don't affect layout, so the scaled glyphs overflow into the gap. Confirmed by Pillow column-projection on a caption crop.
- **Fix:** words are inline `<span>`s with explicit `marginRight`; mark the active word with a background wash only — **no transforms**. (Current system: Fredoka pill badges, see 4.2.)

### 4.2 Caption font falls back / renders late
- **Problem:** wrong typeface in stills/renders, or font pops in a few frames late.
- **Cause:** relying on system fonts (`Courier New`) or a CDN font that hasn't loaded when frames render.
- **Fix:** ship Fredoka 600/700 TTFs in `public/fonts/`, declare `@font-face` via `staticFile(...)`, and gate with `delayRender()` + `document.fonts.load(...)` → `continueRender()` (resolve on catch too, so a font failure can never hang the render). Verify with a caption crop — rounded Fredoka letterforms are unmistakable vs fallback.

### 4.3 Near-black dips at shot cuts
- **Problem:** QA probe frames at transitions read almost black.
- **Cause:** scenes crossfaded through the dark root background.
- **Fix:** overlap scenes by 8 frames — the incoming shot fades in **over** the previous one, never to black.

### 4.4 `tsc` prop mismatch after a scene refactor
- **Problem:** `TS2741: Property 'duration' is missing…` after removing an unused prop from `Scene7`.
- **Fix:** run `npx tsc --noEmit` before every stills/render pass (it's in `npm run lint`); fix the call site or the type, then re-run. Cheap insurance against a wasted 10-minute render.

### 4.5 Image elements cropped at the frame edge
- **Problem:** soldiers/watchers clipped by the frame sides; hanging lamp out of shot; heads cropped (seen on the first contact sheet).
- **Cause:** positioning in the 216-wide logical framebuffer without checking the upscaled result — e.g. a `u` loop `[28, 72, 116, 160, 198]` pushing the last tree/person off-frame.
- **Fix:** inspect the fast-stills contact sheet every iteration (see §6) and nudge coordinates inside the frame; negative `rect` heights in the `R` helper are clamped to 0.

---

## 5. Scene/readability issues caught by contact-sheet QA

| Symptom on sheet | Cause | Fix |
|---|---|---|
| Rifle line crosses the troop sprites | troop row drawn over the aiming line | move troop positions right/down, sentry box up |
| Flag invisible in sentry box | flag strip too thin, door opens too late | enlarge flag (full box width), open door at progress 0.1–0.2, door slides left |
| Grey hair reads blue-grey | `#8a8f98` against purple scene | warm it: `#9a958c` |
| Cap side-brim looks like a flap | stray rect in `Person` sprite | remove side brim rects |
| King's arm overlaps Sienna | both `reach` pose at same x | stagger x positions (84 vs 128) |
| Kneeling king sinks behind caption pill | character origin too low | raise `y`, enlarge head/torso |
| Stray invisible rects (`opacity={0}`) | leftover debug shapes | delete them |

---

## 6. Camera motion & frozen-frame QA

### 6.1 Pure smootherstep = frozen shot tails
- **Problem:** QA flags a frozen span at 47.25 s (mean abs diff 0.169–0.197 over a 0.5 s probe gap) right before the oathline.
- **Cause:** smootherstep easing has **zero derivative at both ends**, so camera creep stops at shot tails — a static hold, against the “no static holds” rule.
- **Fix:** blend easing with linear time so creep never drops below ~50% of average rate, and add continuous micro-motion in late-shot scenes (drifting mist bands, swaying sentry-box door, king walking on raw progress):

```ts
export const shotProgress = (frame: number, duration: number): number => {
  const t = Math.min(1, Math.max(0, frame / Math.max(1, duration - 1)));
  return (smoother(t) + t) / 2;
};
```

### 6.2 Frozen threshold mis-calibrated for logical resolution
- **Problem:** slow-but-alive dark scenes get flagged as frozen.
- **Cause:** threshold 0.35 (of 255) tuned for full-res frames; probes here are 216 px logical width.
- **Fix:** threshold **0.15** at logical resolution — truly frozen JPEG probes differ by < 0.05, while real creep exceeds 0.15.

---

## 7. Finishing, muxing & QA

### 7.1 Washed-out colours on platforms (full-range `yuvj420p`)
- **Problem:** Remotion's silent render is full-range `yuvj420p`; Instagram/YouTube can misinterpret it and wash the picture out.
- **Fix:** range-convert during the mux and re-encode near-losslessly (flat pixel art survives CRF 10 easily):

```powershell
ffmpeg -i video_silent.mp4 -i mix.wav -map 0:v:0 -map 1:a:0 `
  -vf "scale=in_range=pc:out_range=tv,format=yuv420p" `
  -c:v libx264 -crf 10 -preset medium -c:a aac -b:a 192k -ar 48000 -ac 2 `
  -movflags +faststart final_2k.mp4
```

### 7.2 Frame-count verification
- **Problem:** a mux/re-encode can silently drop or duplicate frames (1876 expected @30fps for 62.533 s).
- **Fix:** count with `ffprobe -count_frames` and assert equality in QA (`scripts/mux_and_qa.py`); also verify A/V duration delta ≤ 0.15 s (ours: 0.000 s).

### 7.3 QA without blackdetect/freezedetect
- **Problem:** the bundled ffmpeg has no `blackdetect`/`freezedetect` filters (§1.3).
- **Fix:** probe-luminance method — seek to per-shot probes with `-ss`, compute mean luminance (near-black ≈ flags) and inter-probe mean-abs-diff (frozen detection) in Pillow. Slower than filters but honest; documented in `qa/report.md`.

### 7.4 Skipping the stills pass costs a full render
- **Problem:** a layout bug (clipped heads, caption overlap) discovered only after a ~10 min 2K render.
- **Fix:** always run the fast-stills gate first (`scripts/fast-stills.mjs ... 0.38 0.38`), inspect `qa/sheet_stills.jpg`, fix, and only then render once.

---

## 8. Publishing & repo housekeeping

### 8.1 Sensitive historical content
- **Problem:** depicting a real killing risks platform strikes / age-restriction.
- **Fix:** keep it non-graphic by design — the fallen sentry appears only as a flag-draped form (stylised white-and-crimson cloth, no emblem, no gore); disclosure lines are baked into every platform caption in `publish/blood-oath-1975-publishing-kit.md`. Characters are original sprites, not likenesses; no real insignia is reproduced.

### 8.2 Multiple GitHub accounts on this machine
- **Problem:** `gh` is signed into both `phuchungbhutia` (active) and `sikkimlfa`.
- **Fix:** confirm the active account before creating repos (`gh auth status`); create with an explicit owner: `gh repo create phuchungbhutia/reel-project --public --source=. --push`.

---

*Last updated 2026-12-10 alongside the Blood Oath 1975 production run (QA 12/12). Add new entries here whenever a production problem costs more than 15 minutes to diagnose.*
