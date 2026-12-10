# Agent Skills — Reel Project

This folder vendors the agent skills this repository's pipeline was built with, so the workflow is reproducible from a fresh clone — no reliance on whatever happens to be installed globally on the author's machine.

## Vendored skills

| Skill (`skills/<id>/SKILL.md`) | Role in this repo |
|---|---|
| `cartoon-3d-short` | Primary production workflow for 2D-on-3D / animated story shorts. **Contains our "Production update — Blood Oath 1975" section**: audio-first lock quirks, true-peak ceiling search, blended camera easing, range conversion, probe-frame QA. |
| `remotion-captions` | Caption import/display. **Contains our Fredoka pill-badge typography system**: local fonts + `delayRender` gate, yellow keyword badges, red negative/action words, red × alert badge, no-transform word layout. |
| `animation-styles` | The 39-style code-animation catalog; the pixel-art family inspired the Blood Oath look. **Contains our pixel-RPG production note** (216×384 logical framebuffer, original sprites). |
| `edge-tts` | Neural text-to-speech used for narration (`en-US-AndrewMultilingualNeural`). |
| `audio-mixing-mastering` | Loudness/true-peak-aware mixing & mastering guidance behind `scripts/build_mix.py`. |
| `ffmpeg-media-finishing` | Final encode/mux/QA finishing behind `scripts/mux_and_qa.py`. |
| `githubfixer` | **Our own skill:** audit/repair/publish any repo — fresh-clone build verification, templated README (meta-prompt format), `troubleshoot.md`, LICENSE/CI hygiene, `gh` publish + artifact proof. Born from packaging this repo. |
| `remotion-render` | Remotion render/export workflow used for stills and the 2K master. |
| `remotion-best-practices` | General Remotion component/composition guidance. |
| `cartoon-short-studio` | Remotion + Three.js 2D-on-3D studio bootstrap/verification companion. |

## What's intentionally excluded

Binary/media payloads are **not** vendored (reference sheet JPGs, rendered style galleries, `node_modules`, package locks — several hundred MB). Everything needed to *follow* the skills is text: `SKILL.md`, reference docs, templates, and helper scripts. If you need the full upstream skill (e.g. the animation-styles render gallery), install it from its original source and merge the 2026-12-10 updates noted above.

## How to use

**As project-local skills** (agents working in this repo pick them up automatically — copy once):

```powershell
New-Item -ItemType Directory -Force .agents\skills | Out-Null
Copy-Item skills\* .agents\skills\ -Recurse -Force
```

**As global skills** (merge into your user skill root, e.g. `~/.agents/skills/`):

```powershell
Copy-Item skills\* "$HOME\.agents\skills\" -Recurse -Force
```

Then invoke by name as usual (e.g. “use cartoon-3d-short”, “load remotion-captions”) — the vendored copies include this project's production updates, so future reels inherit the caption system, mastering fix, and QA workflow documented in [`../troubleshoot.md`](../troubleshoot.md).
