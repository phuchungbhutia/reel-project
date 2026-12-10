# troubleshoot.md skeleton — problems & solutions log

One file at repo root, named exactly `troubleshoot.md`. Group by area; every entry: **Problem** (symptom + exact error), **Cause**, **Fix** (minimal code/command). Add an entry whenever a problem costs >15 minutes to diagnose. Seed it from git history, CI failures, and project docs — not just the current session.

```markdown
# Troubleshooting — [Project Name]

Every problem hit while building/running [project], with cause and the fix that shipped.
Read this before debugging — most traps are environment-specific and repeat.

---

## 1. Setup & environment
### 1.1 [Short title]
- **Problem:** [exact symptom / error text]
- **Cause:** [one or two sentences]
- **Fix:** [command or minimal code block]

### 1.2 [Paths with spaces / missing tools on PATH / stripped bundled toolchains]
...

## 2. Dependencies
### 2.1 [Missing manifest / version trap / platform binary]
...

## 3. Build & typecheck
### 3.1 [Scope leaks from templates/examples / scratch files in build dirs]
...

## 4. Runtime
### 4.1 [Shell quirks: no `&&`, reserved vars, stderr-as-error / cache & TEMP bloat]
...

## 5. Media / data pipeline (if applicable)
### 5.1 [Tool does not emit the data you need → workaround pipeline]
### 5.2 [Mastering/encoding overshoot: sample peak != true peak → ceiling search, env-tunable expectations]
...

## 6. QA & finishing
### 6.1 [Missing check tools → seek-and-probe reimplementation]
### 6.2 [Range/colour-space metadata washout → convert at mux]
...

## 7. Publishing & repo
### 7.1 [Multi-account gh / wrong active account]
### 7.2 [Sensitive content handling]
...

---
*Last updated [YYYY-MM-DD] alongside [milestone]. Add an entry whenever a problem costs more than 15 minutes to diagnose.*
```

## Entry quality bar

- Quote the **exact** error string people will search for.
- The fix must be reproducible from the entry alone (command or diff-sized snippet).
- If a fix introduces a convention (env var name, threshold, exclusion), name it here and reference it from code comments + README.
- Prefer one entry per root cause; cross-link related entries instead of duplicating.
