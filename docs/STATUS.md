# Mockup Studio status

> **Baseline:** R0 (`T00–T07`), R1 (`T08–T13` + renamer, room prompts, large-poster streaming), and R2 partial (`T14–T16`, `T18` `update.ps1`) are implemented. **Next suggested ID:** `T08-F1` (followed by `T08-F2..F4`, `T05-F1`, `T17`, `T18`). **Open release/hardware checks:** real GPU inference (`T17`), second Windows machine, owner exact poster/offline-bundle refresh. Older logs: [STATUS_ARCHIVE.md](STATUS_ARCHIVE.md).

## T05 follow-up · Large poster imports

- Removed the 24 MiB byte cap in `editorState.ts` and `assets.py` for single/folder imports. Originals now use an atomic streamed copy; disk exhaustion returns actionable HTTP 507 feedback. `templates.py` and `schemas/template.schema.json` accept larger members within the existing 128 MiB package budget. README and T05 plan record the scope; decoded-image limits remain 48 megapixels / 10,000 px per edge.
- Verification: `pytest -q tests/test_large_assets.py tests/test_mockup.py` **6 passed**, including a real 27 MB PNG, original hashes/bytes/dimensions, thumbnails, duplicates, package round-trip, disk-full retry, resolution rejection and immutable streamed copying. Scoped Ruff, TypeScript/production build, ESLint and diff check passed. Edge `large-import.spec.ts` **1 passed (6.3 s)** for single/folder files above 24 MiB; browser/server required execution outside Windows isolation. Initial browser assertion was corrected for Chromium inspector-cache eviction. Existing bundle-size and Starlette warnings remain.
- No blocker for this fix. Broader `tests/test_templates.py` run had **2 failures** on unchanged expectations that the library is empty, while four default rooms are now seeded; left outside this gate. Owner's exact poster and separate installed copies remain unverified. Source UI built; restart the source service and reload to activate. Next suggested ID remains T08-F1. Stopped at this requested T05 follow-up gate.

## T18 follow-up · Single-command source updater

- Added root `update.ps1`: clean checkout/branch/upstream checks, fast-forward-only pull, Developer repair and relaunch; forwards DataRoot, Port, NoBrowser and PassThru. Reuses the setup lock and existing repair/start behavior. Failed pulls leave the app running; repair failures stop before launch and allow retry. README documents usage and the initial pull needed to receive the command; T18 records this limited gate.
- Windows PowerShell integration tests in `tests/test_update_script.py`: **5 passed**, using temporary local Git remotes and stub repair/launch scripts; covers fast-forward/repeat, options/data preservation, dirty checkout, missing remote, divergent history and repair failure/retry. Git fixture tests required execution outside Windows isolation because MSYS process creation was blocked. Scoped Ruff passed. Real dependency rebuild/service restart and a second Windows machine remain unverified; no real checkout pull or app restart performed.
- No implementation blocker. Full T18 backup/rollback, bundle updates, benchmark and release hardening remain outside this request. Next suggested ID remains T08-F1. Stopped at the requested T18 updater gate.

## T01 follow-up · Impeccable setup maintenance

- Filled missing `PRODUCT.md` sections using owner-confirmed local Windows/template/batch requirements. Saved the owner's code-first preference in `.impeccable/config.json`. Compacted `DESIGN.md` from 11,865 to 5,176 bytes; full text preserved in `.impeccable/design-full.md`. Refreshed `.impeccable/design.json` narrative, theme motion and batch breakpoints. Installed `.codex/hooks.json` using Impeccable's hook command; local consent remains gitignored.
- Verification: `impeccable doctor --json` reports zero findings; hook status reports enabled and Codex/.agents wired; `git diff --check` passed. Documentation/configuration only; no application tests rerun. Codex settings reload and any `/hooks` trust approval remain user-side activation steps.
- No code blocker. Next suggested implementation ID remains T08-F1; stopped at this maintenance gate.
