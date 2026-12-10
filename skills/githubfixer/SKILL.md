---
name: githubfixer
description: Audit, repair, document, and publish a code repository end-to-end: diagnose why a repo does not build from a fresh clone, fix build blockers, write a comprehensive templated README.md (overview, badges, TOC, features, file tree, deployment workflow, scripts, commit commands, tutorials, resources, stats, contributing, license, contact, acknowledgments), write a troubleshoot.md capturing every production problem and its fix, add repo hygiene (LICENSE, .gitignore, CI lint, optional on-demand render/build workflows), optionally vendor agent skills into skills/, then verify with a real fresh-clone build and publish via gh (create repo, push, trigger CI, verify artifacts). Use when the user says "fix my repo", "make a GitHub repo for this", "write the README / repo docs", "this won't build from a fresh clone", "professionalize this project", "add troubleshooting docs", or pastes the comprehensive README meta-prompt template.
---

# GitHubFixer — repo audit, repair, docs, and publish

Proven on **phuchungbhutia/reel-project** (2026-12-10): a Remotion reel pipeline taken from "works on my machine" to a public repo with templated README + `troubleshoot.md`, CI lint green, a fresh-clone build verified, agent skills vendored, and cloud render workflows proven live (3 successful dispatched runs, artifacts downloaded and probed).

Core rule: **verify, don't assume.** Every claim in the README must be true of the committed tree. The fresh-clone test (Phase 7) is mandatory — it caught real blockers twice in the proven run (vendored skill templates breaking `tsc`; a hardcoded QA size expectation failing CI renders).

## Rules

- Read the repo before asking questions: `package.json`/manifests, tree, git status/log/remote, existing docs. Ask only for irrecoverable choices (license, visibility, repo name) — or apply stated defaults (MIT, public, manifest `name`) and say so in the final report.
- Never commit: secrets, `node_modules`, build outputs (`out/`, `dist/`), caches (`.remotion-tmp/`, `__pycache__/`), or >25 MB binaries without asking. Check staged sizes before committing (`git diff --cached --name-only` + lengths).
- Small conventional commits (`feat:`, `fix:`, `docs:`, `chore:`), imperative subject. Push after each meaningful unit.
- Parameterize environment-specific expectations (sizes, paths, tool locations) via env vars / resolver helpers — never hardcode one machine's values into shared scripts (see Phase 2).
- Windows/PowerShell notes apply when the host is Windows: no `&&` (chain with `;`), no heredocs, `$Input` is reserved (use `$InFile`), `${Var}:` before `:` in double-quoted strings, never `$ErrorActionPreference="Stop"` around ffmpeg (stderr aborts), keep `.ps1` ASCII-only, paths with spaces break several tools (prefer spaceless project paths).

## Phase 0 — Intake

Collect from the repo itself: project name + one-line tagline (manifest `description` or infer), languages/frameworks, entry points, build/run/test commands (manifest `scripts`), layout (`src/`, `scripts/`, `docs/`, tests). Note the user's GitHub username (check `gh auth status` — see Phase 8 multi-account trap) and any template/format the user supplied (e.g. the README meta-prompt below); that format wins.

## Phase 1 — Audit

```console
git status -sb; git log --oneline -5; git remote -v
gh auth status
```

- Tree the project (depth 2-3). List largest files; flag anything that should be git-ignored but isn't (`.gitignore` gaps are the most common hygiene bug).
- Grep scripts for: absolute user paths (`C:\Users\<name>\...`), hardcoded OS-specific tool paths, hardcoded expected values (resolution, ports, counts) that should be env/args, missing dependency manifests (e.g. Python imports with no `requirements.txt`).
- Check manifests for placeholder metadata (`"description": "My Remotion video"`, `"license": "UNLICENSED"`, `"private": true`, empty `repository`).

## Phase 2 — Fix buildability blockers

Fix in this order; each fix gets its own commit and a `troubleshoot.md` entry (Phase 4):

1. **Missing dependency manifests.** Python imports (`edge_tts`, `faster_whisper`, `numpy`, `scipy`, `PIL`) with no `requirements.txt` → create one with sane floors. Same for any ecosystem (lockfile present? `package-lock.json` committed?).
2. **Tool resolution portability.** Replace hardcoded tool paths with a resolver: system `PATH` (`shutil.which`) first, then bundled/vendor paths per-OS, then bare name. Pattern proven in reel-project scripts:

```python
def _resolve_tool(name: str) -> Path:
    on_path = shutil.which(name)
    if on_path:
        return Path(on_path)
    subs = [("compositor-win32-x64-msvc", ".exe"), ("compositor-darwin-arm64", ""),
            ("compositor-darwin-x64", ""), ("compositor-linux-x64-gnu", "")]
    for sub, ext in subs:
        cand = ROOT / "node_modules/@remotion" / sub / f"{name}{ext}"
        if cand.exists():
            return cand
    return Path(name)
```

3. **Type-checker scope leaks.** Default tsconfigs with no `include` type-check *everything* — vendored templates/examples under `skills/`, `references/`, `templates/` will fail on imports the project doesn't install (`three`, `@remotion/google-fonts/...`). Fix: `"exclude": ["node_modules", "skills", ...]` in `tsconfig.json`. Verify with `npm run lint` locally *and* in the fresh clone.
4. **Hardcoded QA expectations.** Checks like "width == 1440" must read an env var (`EXPECTED_SIZE=1440x2560`, default = production value) so lower-quality/dry-run modes don't fail CI. Same pattern for ports, frame counts, loudness bands.
5. **Path/shell traps.** Spaces in project path, CRLF/encoding in scripts, scratch files inside compiled dirs (e.g. `.ts` in `out/` breaking `tsc` → name them `.txt`).

## Phase 3 — README (meta-prompt format)

Generate `README.md` following the comprehensive meta-prompt structure. Skeleton: `references/README-TEMPLATE.md`. Required sections, in order:

1. `# Project Name` + one-sentence tagline + short description paragraph (what it is, who it's for, flagship example if any)
2. Badges row (only badges that resolve: CI badge only if a workflow exists; license; runtime/framework versions from the manifest; star/fork shields are fine post-creation)
3. Repo URL (+ "Live demo / GitHub Pages" line — state honestly if none exists)
4. Table of contents with GitHub-style anchor links
5. Overview (problem → approach; a table of deliverables/examples if the repo ships several)
6. Features (bulleted, concrete — name the scripts/files that implement each)
7. Tech stack table (layer → technology + versions)
8. Project file structure (real tree, annotated; mark generated/ignored dirs)
9. Prerequisites (runtimes, install commands, OS notes, path gotchas)
10. Quick start (install → preview/run → cheapest smoke command)
11. Deployment workflow (numbered steps with exact copy-paste commands in order; call out env vars like `TEMP`/`EXPECTED_SIZE`)
12. Scripts reference table (every script: purpose, inputs, outputs)
13. Git commit commands + the repo's commit convention
14. Tutorials & use cases (2-4 concrete recipes reusing the project)
15. Resources (framework/docs links, upstream tools, license pages for vendored assets)
16. GitHub stats (dynamic shields + links to commit-activity/contributors/pulse graphs)
17. Contributing (fork/branch, code style, quality gate that must pass, generated-file rules, issue guidance pointing at `troubleshoot.md`, PR rules)
18. License (link to `LICENSE`; call out third-party exceptions e.g. OFL fonts)
19. Contact & support (maintainer handle, Issues, Discussions)
20. Acknowledgments (upstream projects, data/asset sources)
21. Self-assessment note (collapsible `<details>`: checklist confirming every meta-prompt section exists + assumptions made)

Accuracy rules: commands copied from manifests/scripts, never invented; ~500-1000 words of prose is the target (code blocks don't count); accessible to beginners but precise for developers; neutral tone, no superiority claims.

## Phase 4 — troubleshoot.md

Create `troubleshoot.md` at repo root using `references/TROUBLESHOOT-TEMPLATE.md`. Capture **every problem that cost >15 minutes to diagnose** during this engagement (and history you can mine from commit messages / project docs):

- Group by area: setup & environment · dependencies · build/typecheck · runtime · media/audio (if any) · QA/finishing · publishing/repo
- Per entry: `### N.M Title` → **Problem** (symptom + exact error) → **Cause** → **Fix** (minimal code/command)
- Include the env traps: stripped bundled toolchains and their workarounds, shell quirks, TEMP/cache bloat, multi-account `gh`, hardcoded-expectation failures
- End with: *"Last updated <date>. Add an entry whenever a problem costs more than 15 minutes to diagnose."*
- Link it from README (prerequisites + contributing + resources)

## Phase 5 — Repo hygiene

- **LICENSE**: default MIT (© year + owner from `gh auth status`); preserve upstream licenses for vendored assets verbatim (e.g. copy the SIL OFL text next to OFL fonts as `OFL.txt`).
- **.gitignore**: `node_modules`, build outputs, caches (`.remotion-tmp/`, `__pycache__/`, `*.pyc`), logs, `.env`; keep intentional assets tracked.
- **Manifest metadata**: real `description`, `license`, `repository.url`, `author`, `private: false` for public repos.
- **CI lint workflow** `.github/workflows/lint.yml`: checkout → setup node (cache: npm) → `npm ci` → `npm run lint` (or ecosystem equivalent). This makes the README CI badge real. Watch the first run to green.
- **Optional on-demand workflow** `.github/workflows/render-reel.yml` (`workflow_dispatch` with inputs: target, quality selector) for expensive artifacts: render in CI, upload MP4/report as artifacts (retention 14d), `if-no-files-found: warn` + `always()` on upload so failed QA still yields its report. Parameterize size expectations via env (Phase 2.4). Prove it with real dispatched runs and downloaded artifacts — see Phase 8.

## Phase 6 — Vendor agent skills (optional, when the project was built with skills)

If the workflow used installed agent skills, vendor the relevant ones so the repo is self-contained:

- Copy into `skills/<id>/`: all files **except** binaries/media (`*.jpg/png/mp4/mp3/ttf/node/dll/exe/zip`), `node_modules/`, `media/`, lockfiles, and files >1 MB. Verify each `SKILL.md` landed.
- Add `skills/README.md`: index table (skill → role in this repo), exclusions rationale, install commands (project-local `.agents/skills/` or global `~/.agents/skills/`).
- Ensure the 2026 updates made during the engagement are in the *installed* copies before vendoring (search for the dated section).
- Exclude `skills/` from tsconfig/typecheck (Phase 2.3) — vendored templates are documentation, not project code.
- Mention `skills/` in root README (features bullet + tree + short section). State the count accurately everywhere.

## Phase 7 — Fresh-clone verification (mandatory)

```console
git clone https://github.com/<owner>/<repo>.git <spaceless-temp-dir>
cd <spaceless-temp-dir>
npm ci --loglevel=error        # or the ecosystem's clean install
npm run lint                   # must be 0 errors
```

- Render/build smoke test per ecosystem (Remotion: one still per composition at low scale + `python -m py_compile` on scripts; CLI: `--help` + a tiny fixture run; library: test suite).
- Eyeball one rendered output (still/screenshot) — installs passing isn't proof the visuals/fonts/timing survived the trip.
- Any failure: fix in the real repo, push, pull in the clone, re-run. Delete the test clone when done.
- Record the outcome (and any blocker found) in `troubleshoot.md` + final report. Distinguish *tested* paths from *untested-but-plausible* ones (e.g. another OS's resolver branch) — never claim the latter.

## Phase 8 — Publish & prove

```console
gh auth status                                  # confirm ACTIVE account (multi-account machines!) 
gh repo create <owner>/<name> --public --source=. --remote=origin --push --description "<one line>"
gh repo view <owner>/<name> --json nameWithOwner,url,visibility,defaultBranchRef
gh run list --limit 3                           # CI on the push must go green
```

- Verify pushed tree via API (`gh api repos/<owner>/<repo>/contents` + subpaths like `skills/`), `git status` clean, tracking set.
- Trigger dispatch workflows you added and **download their artifacts** — probe outputs (ffprobe dimensions/frames) before claiming success.
- Note: PowerShell surfaces `gh`/`git` stderr as `NativeCommandError` with exit code 1 even on success — judge by output text (`[new branch]`, `RUN_PASS` via `--exit-status`), not `$LASTEXITCODE` alone.

## Phase 9 — Final report

Summarize for the user: repo URL; what was added (README/troubleshoot/LICENSE/CI/skills/workflows); blockers found by the fresh-clone test and their fixes; deliberate choices (license, visibility, exclusions — e.g. large renders stay out of git, or attach as Release assets); caveats (untested paths, Windows-only helpers, internet-dependent steps); suggested next steps (topics/social preview, Release with final artifacts).

## Worked example (reel-project, 2026-12-10)

- Audit found: no remote, `UNLICENSED`, default README, `.gitignore` missing cache dirs, Python deps undeclared (no `requirements.txt`, `scipy` missed in docs).
- Fixes: MIT LICENSE + Fredoka OFL vendored; portable `_resolve_tool` in 3 Python scripts; `EXPECTED_SIZE` env in QA; `tsconfig` exclude `skills/` (fresh-clone `tsc` failures from vendored templates — CI failed on the skills commit, green after fix).
- Docs: templated README (21 sections incl. self-assessment) + `troubleshoot.md` (8 areas, 20+ entries incl. true-peak overshoot and caption-spacing lessons).
- Publish: `gh repo create phuchungbhutia/reel-project --public --source=. --push`; CI lint green; render-reel dispatch proven 3× (MyReel 1080p, Blood Oath 1080p, Blood Oath 2K 1440×2560/1876f) with artifacts downloaded and probed.
- Skills: 9 vendored into `skills/` (text/code only, ~1.5 MB) with index + install instructions.

## Pitfalls checklist

- [ ] Fresh clone actually cloned (not the working tree) — spaceless path or reinstall breaks
- [ ] Lint green in clone *and* CI (they differ: CI has no `node_modules` cache of excuses)
- [ ] No generated file hand-edited (regenerate via its script)
- [ ] Staged size audit before commit; no secrets; `gh` active account correct
- [ ] Badges resolve (CI badge only with a workflow; shields for a repo that doesn't exist yet 404)
- [ ] README commands copied from real manifests; tree matches committed tree
- [ ] Untested paths labeled untested in the report
