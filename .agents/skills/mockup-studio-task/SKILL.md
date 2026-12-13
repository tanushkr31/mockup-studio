---
name: mockup-studio-task
description: >-
  Execute a bounded Mockup Studio task ID from IMPLEMENTATION_PLAN.md with minimal
  context and token overhead. Use when asked to implement, plan, or fix a specific
  task ID (e.g., T08-F1, T08-F2, T05-F1, T17, T18).
---

# Mockup Studio Task Workflow

Follow `AGENTS.md` and `GEMINI.md` strictly. Do not start the next task ID automatically.

## 1. Context Kickoff (Minimal Reads)

1. Read [docs/STATUS.md](../../../docs/STATUS.md) to confirm current state, known caveats, and next suggested ID.
2. Read [docs/CODEBASE_MAP.md](../../../docs/CODEBASE_MAP.md) to get exact file paths, test names, and line numbers in `IMPLEMENTATION_PLAN.md`.
3. Read ONLY the target task's line range in [IMPLEMENTATION_PLAN.md](../../../IMPLEMENTATION_PLAN.md) (do not read the full 63 KB plan unless executing `T00`).
4. Read only the specific source files and test files you need to modify, using line ranges for large files (`studio.css`, `Editor.tsx`, `templates.py`, `batches.py`).

## 2. Implementation Rules

- **Preserve originals:** Never mutate/overwrite original poster or room bytes; keep aspect ratio explicit; never use diffusion on poster artwork.
- **Contracts:** If any Pydantic response/request model, FastAPI endpoint, or `schemas/*.schema.json` changes, regenerate TypeScript contracts (`mockup-studio-verify`).
- **UI changes:** Read `DESIGN.md` and the relevant `.impeccable/surfaces/*.md` brief (only read `.impeccable/design-full.md` if token/component detail is missing). Activate `$impeccable` for visual shaping/review of changed surfaces; do not redesign unrelated pages.
- **Scope:** Reuse existing abstractions (`api.ts`, `editorState.ts`, `wallLayout.ts`, `Scheduler`, `atomic_bytes`/`atomic_copy`). Keep edits focused.

## 3. Verification & Gate Closeout

1. Run only the targeted backend/frontend/Edge checks for your task gate (see `mockup-studio-verify`).
2. Update `docs/STATUS.md` concisely (completed task ID, key files, exact checks run + results, remaining unverified items/blockers, next suggested ID). Keep `docs/STATUS.md` short by moving superseded entries to `docs/STATUS_ARCHIVE.md` when it grows beyond ~4 KB.
3. Stop at the task gate and report: changed files, verification results, and remaining blockers/unverified items.
