# README.md skeleton — Comprehensive GitHub Repository README

Copy, replace every bracketed placeholder with facts read from the repo (manifests, scripts, tree). Delete guidance comments. Target: 500–1000 words of prose plus code blocks. All sections below are required by the meta-prompt format; keep the order.

```markdown
# [Project Name]

**[One-sentence tagline: what it does, for whom.]**

[2-4 sentence description: flagship example / why it exists / differentiator.]

[![Lint](https://github.com/[owner]/[repo]/actions/workflows/lint.yml/badge.svg)](https://github.com/[owner]/[repo]/actions/workflows/lint.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![[Framework]](https://img.shields.io/badge/[Framework]-[version]-[color])]([docs url])
[![Node](https://img.shields.io/badge/Node-%5E[range]-green)](https://nodejs.org/)
[![Stars](https://img.shields.io/github/stars/[owner]/[repo]?style=social)](https://github.com/[owner]/[repo]/stargazers)

> [Live demo / GitHub Pages line — or honest "No hosted demo; run locally via ...".]
> Repository: <https://github.com/[owner]/[repo]>

## Table of Contents
- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project File Structure](#project-file-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Deployment Workflow](#deployment-workflow)
- [Scripts Reference](#scripts-reference)
- [Git Commit Commands](#git-commit-commands)
- [Tutorials & Use Cases](#tutorials--use-cases)
- [Resources](#resources)
- [GitHub Stats](#github-stats)
- [Agent Skills](#agent-skills)            <!-- only if skills/ is vendored -->
- [Contributing](#contributing)
- [License](#license)
- [Contact & Support](#contact--support)
- [Acknowledgments](#acknowledgments)

## Overview
[Problem → approach. Table of deliverables/examples if several.]

## Features
- **[Feature]** — [what + which file/script implements it]
- ...

## Tech Stack
| Layer | Technology |
|---|---|
| ... | ... (versions from manifests) |

## Project File Structure
```text
[real annotated tree; mark generated/git-ignored dirs]
```

## Prerequisites
- [Runtime + version from manifest engines]
- [Dependency install command, e.g. pip install -r requirements.txt]
- [OS/shell notes; path gotchas; env vars]

## Quick Start
```console
[install]
[run/preview]
[cheapest smoke command]
```

## Deployment Workflow
[Numbered steps in execution order, exact commands, env vars inline.]

### Render on demand — GitHub Actions (if a dispatch workflow exists)
[Where to click, inputs, where artifacts appear, retention.]

## Scripts Reference
| Script | What it does |
|---|---|
| `scripts/[name]` | [purpose, inputs → outputs] |

## Git Commit Commands
```console
git status
git add -A && git commit -m "feat: ..."
git log --oneline -10
```
[State the convention: Conventional Commits, imperative ≤72 chars.]

## Tutorials & Use Cases
1. **[Recipe]** — [steps referencing real files]
2. ...

## Resources
- [Framework docs](...)
- [Key upstream tools]
- [Project docs: AGENTS.md / troubleshoot.md / CONTINUITY_BIBLE.md]

## GitHub Stats
[![Stars](https://img.shields.io/github/stars/[owner]/[repo]?style=social)](...)
[![Forks](https://img.shields.io/github/forks/[owner]/[repo]?style=social)](...)
[![Issues](https://img.shields.io/github/issues/[owner]/[repo])](...)
Live charts: commit activity · contributors · pulse (github.com/[owner]/[repo]/graphs/...)

## Agent Skills
[Only if vendored: list skills/, what updates they carry, link to skills/README.md install steps.]

## Contributing
1. Fork & branch
2. Code style (from project docs)
3. Quality gate (exact lint/test command — must pass)
4. Generated-file rules
5. Issues: required info; check troubleshoot.md first
6. PR rules (small, visual before/after, CI green)

## License
[SPDX name] — see [LICENSE](LICENSE). [Third-party exceptions with license file paths.]

## Contact & Support
- Maintainer: [@owner](https://github.com/[owner])
- Bugs: [Issues](...)
- Questions: [Discussions](...)

## Acknowledgments
- [Upstream projects, asset/font sources, data sources]

---
<details>
<summary>README self-assessment (template QA)</summary>
[Checklist: every required section present; commands copied from real manifests;
tree matches committed tree; assumes/defaults made explicit (license, visibility,
no Pages demo, primary OS).]
</details>
```

## Accuracy rules (from the meta-prompt)

- Commands must be correct and copy-pasteable; links syntactically valid.
- Badges only for things that exist (CI badge ⇔ workflow file committed).
- Neutral tone; no superiority claims without evidence.
- Write for two readers at once: a beginner who needs the happy path first, and a developer who needs exact commands, scripts, and gotchas.
- Assumptions are stated, not hidden (license choice, visibility, OS support, untested platforms).
