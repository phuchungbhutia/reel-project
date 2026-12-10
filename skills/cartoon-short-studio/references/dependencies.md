# Locked Dependencies & Compatibility Notes

These versions were verified together on Windows (Node v26.13.1, npm 11.20.0, Python 3.14.7, Chrome ANGLE WebGL):

## Node.js (`cartoon-short-kit/package.json`)

- **React 18 + Remotion 4 + R3F 8 + Postprocessing 6.37** (zero peer conflicts, exact Remotion version pin):
  - `react`: `18.3.1`
  - `react-dom`: `18.3.1`
  - `remotion`: `4.0.290`
  - `@remotion/cli`: `4.0.290`
  - `@remotion/bundler`: `4.0.290`
  - `@remotion/renderer`: `4.0.290`
  - `@remotion/three`: `4.0.290`
  - `three`: `0.170.0` (`@types/three`: `^0.170.0`)
  - `@react-three/fiber`: `8.17.10`
  - `@react-three/postprocessing`: `2.16.3`
  - `postprocessing`: `6.37.3` (required for `ToneMappingMode.NEUTRAL` and `GradeEffect`)
  - `typescript`: `^5.7.3`

### Required TypeScript Fix (`src/videos/bridge/Bridge.tsx`)

`@react-three/postprocessing@2.16.3` types `<EffectComposer>` children as `JSX.Element | JSX.Element[]` and rejects `null` under `strict: true`. Collect active `<primitive>` passes into a typed `React.ReactElement[]` array before passing to `<EffectComposer multisampling={4}>{passes}</EffectComposer>`.

## Python (`cartoon-short-kit/requirements.txt`)

- `numpy` — audio synthesis (`audio/*.py`), frame-by-frame QA (`scripts/short_qa.py`)
- `scipy` — filters, DSP, loudness, and sound effects (`audio/dsp.py`, `instruments.py`, `sfx_gen.py`, `mix.py`)
- `Pillow` — contact sheets and side-by-side comparisons (`scripts/sbs_sheet.py`, `scripts/short_qa.py`)
- `opencv-python` (`cv2`) — video analysis / frame inspection
- `playwright` — `skills/webapp-testing` browser automation
- `yt-dlp` — `skills/watch` media downloads

## System Binaries

- `git`
- `node` / `npm`
- `python` (3.10+)
- `ffmpeg` / `ffprobe`
- Google Chrome (for ANGLE GPU rendering in `scripts/bridge-stills.mjs`; automatically falls back to Remotion's bundled headless browser if absent)
