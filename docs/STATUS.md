# Mockup Studio status

## Commit verification · Current Studio delivery

- Verified the pending batch, scene, finishing-layer, import and editor changes together before committing. All 12 backend tests, Ruff, frontend ESLint and TypeScript passed. The existing Starlette test-client deprecation warning remains. Next release validation remains T17.

## T12 follow-up · Folder to batch

- Batch Studio imports a folder for the selected template revision and prepares one named output per image. Multi-slot templates repeat each image across their slots. Uses the existing cancellable uploader and batch queue. Updated README and offline bundle.
- TypeScript, ESLint, production build and the Edge batch workflow passed. Two folder images plus one manual output completed and survived reload. Checked narrow-width rendering and Impeccable detection. No blocker. Next release validation remains T17.

## T07 follow-up · Space to pan

- Updated the canvas keyboard handler, tooltip and shortcut list. Space toggles pan while the canvas has focus. Refreshed the offline bundle and ZIP.
- TypeScript, production build and the Edge editor workflow passed, including both Space toggles and retirement of P. No blocker. Next release validation remains T17.

## T07 follow-up · Finish editing poster edges

- [Editor canvas](../apps/web/src/Editor.tsx) hides the single-poster outline and handles on deselection or **Done editing edges**. **Edit edges** restores them. The room preview remembers the choice across reloads in the same tab.
- TypeScript, production build and the [Edge workflow](../apps/web/tests/studio.spec.ts) passed, including canvas pixel comparisons, keyboard controls, reload and export in both themes. Inspected the rendered preview. Impeccable reported no findings. No blocker. Next release validation remains T17.

## T05 follow-up · Larger image imports

- Raised the import and render source limits in [assets.py](../backend/mockup_studio/assets.py) to 48 MP and 10,000 px per edge. Refreshed the local offline bundle and verified the ZIP module hash. The upload cap remains 24 MiB.
- Imported the owner's 27.9 MP JPEG through the API, checked stored bytes and rendered the room. The API accepted 48 MP and rejected inputs over either dimension limit. Both mockup tests and Ruff passed. No blocker. Next release validation remains T17.

## T05–T06 usage · Corralejo room mockups

- Rendered 42 local 4,464 × 6,250 posters using in-memory working copies and the single-slot renderer. Outputs are in `Downloads/Corralejo Room Mockups`. Reopened all 42 PNGs and verified template dimensions and pixel changes confined to the frame area. Next release validation remains T17.

## T07–T08 follow-up · Drag poster and wall slots

- [Canvas](../apps/web/src/Editor.tsx) supports dragging the interior of a single poster or an individual wall slot with Pan off. [Wall geometry](../apps/web/src/wallLayout.ts) maps the drop into physical coordinates. Each move commits one undoable draft change.
- ESLint, TypeScript, production build and both packaged Edge editor and wall smoke tests passed. Tests exercised interior drags, corner drags, undo and preservation of a neighbouring slot. Updated the installed offline UI and verified the ZIP assets against the build. The running studio serves the updated bundle. No blocker for this fix. Next release validation remains T17.

## 2026-12-12 · Windows offline build · T10–T19 delivery and outstanding gates

- [Batch scheduler](../backend/mockup_studio/batches.py), migration 0004 and [Batch Studio](../apps/web/src/Batch.tsx) implement durable single-worker rendering, crash recovery, ordered WebSocket snapshots, CSV and manual mappings, folder import, preflight, size presets, ZIPs and manifests. Windows file locking provides single scheduler ownership for each data root. Pause and cancel take effect between items.
- [Scene Studio](../apps/web/src/Scenes.tsx) supports offline fixtures, reference notes, variants, approval and template creation. The [optional Vulkan adapter](../backend/mockup_studio/scenes.py), [pinned catalogue](../manifests/scene-runtime.json) and [installer](../scripts/install-scene.ps1) support explicit SD 1.5 and SDXL setup. Manual foreground masks, reflection overlays and contact shadows are included in template packages.
- Distributed a self-contained Windows x64 ZIP with CPython, locked production dependencies and prebuilt UI. The [README](../README.md) covers offline launch, batch recovery and opt-in AI. Four packaged Edge workflows passed on separate fresh local data roots. TypeScript, ESLint, Ruff and the production build passed. Backend checks included abrupt process exit after image publication, restart without rewriting the image, collision recovery, ZIP contents and portable finishing layers. Impeccable changed-file detection returned no findings.
- [Synthetic benchmark](../benchmarks/batch.py) completed 100 and 500 renders at 640 × 360, plus a 3840 × 2160 export. In the later run, 500 outputs took 24.92 s and used 971,000 output bytes. The 4K run took 1.59 s. Concurrent packaging affected these measurements. Peak worker memory and React Profiler results remain unmeasured.
- Release gates still open include a second independent Windows machine, real GPU inference and quality approval for T15–T17, R2 rollback validation, and reference-based approval for T19. Next validation ID is **T17** after optional runtime/model installation on the target GPUs. T20–T25 advanced generation, segmentation, tiled export, native optimization, Tauri and ComfyUI/watch remain outside this build. No R2/R3 release tag.

## 2026-12-12 · T07 follow-up complete · Corner visibility

- The [editor](../apps/web/src/Editor.tsx) uses hollow square handles for poster and wall corners. Names and numbers stay in Placement. [Design](../DESIGN.md) records the 8 px marker and 32 px drag target.
- ESLint, TypeScript, production build and the Edge editor smoke test passed. Reviewed Light, Dark and compact renders. No blockers. Next suggested task is T10.

## 2026-12-12 · T07–T08 follow-up complete · Keyboard and dropdowns

- [Layout Designer](../apps/web/src/Studio.tsx) routes Delete, undo, redo, export, zoom, fit and pan to the existing controls. The [canvas toolbar](../apps/web/src/Editor.tsx) lists the shortcuts. Delete clears single-poster artwork or removes the selected wall slot. Focused edit fields keep their standard keys.
- [Placement dropdowns](../apps/web/src/studio.css) use native keyboard navigation, theme colors, a checkmark for the current choice and scrollable option lists. The [artwork picker](../apps/web/src/WallPlacement.tsx) groups imported images.
- ESLint, TypeScript, production build and both Edge smoke tests passed. Reviewed desktop Light and Dark and 390 px renders. Verified keyboard selection, Escape, focus, deletion, history and export. Other browsers and a separate Windows machine remain unverified. Next suggested task is T10.

## 2026-12-12 · T08 follow-up complete · Exit wall layout

- [Placement](../apps/web/src/Editor.tsx) shows **Switch to single poster** directly below its heading in wall mode. The switch uses existing Undo history and returns keyboard focus to Placement. [Change layout](../apps/web/src/WallPlacement.tsx) still offers wall presets.
- ESLint, TypeScript, production build and the Edge wall smoke test passed. Reviewed desktop and 390 px renders. The smoke test verified keyboard exit, focus and Undo. A separate Windows machine remains unverified. Next suggested task is T10.

## 2026-12-12 · README · Export a series from a template

- Documented the manual import, artwork mapping, and repeat-export workflow in the [README](../README.md). Verified control labels and export behavior against the source. No runtime tests were run for this documentation change. Automatic batch rendering remains planned for T12–T13. Next suggested task is T10.

## 2026-12-12 · T07–T08 follow-up complete · Slot controls

- [Wall Placement](../apps/web/src/WallPlacement.tsx) exposes clear, reset and remove actions beside the slot picker. Clearing one split panel detaches it. Removing or detaching a panel converts a lone survivor to an independent slot with the shared artwork. The [corner editor](../apps/web/src/Editor.tsx) can clear artwork or reset placement.
- Empty walls keep calibration and autosave through the [layout contract](../schemas/layout.schema.json). Preview stays available and export requires a slot. Wall resets restore rotation, frame and fit while preserving size, position and artwork mapping.
- Nine pytest cases, Ruff, ESLint, TypeScript, the production build and three Edge smoke specs passed on Windows. Reviewed Light, Dark and 390 px views and checked keyboard focus after removal. A separate Windows machine remains unverified. Next suggested task is T10.

## 2026-12-12 · T04 follow-up · Reopen a running studio

- [Start](../scripts/start.ps1) records the configured Python executable. [Process matching](../scripts/common.ps1) also recognizes older records with a missing executable path, so start and [stop](../scripts/stop.ps1) can identify the running session.
- Verified live session reuse and readiness on port 8765. Windows PowerShell 5.1 passed script parsing, fresh launch, repeat launch with both record formats, and graceful shutdown in an isolated data root. A separate Windows machine remains unverified. Next suggested task is T10.

## 2026-12-12 · T04 follow-up · Port conflict help

- [The Windows launcher](../scripts/start.ps1) prints a PID-specific PowerShell stop command for a detected port owner and offers a different `-Port`.
- On Windows 11, PowerShell 5.1 reported the correct PID for loopback, IPv4 wildcard, and exclusive dual-stack conflicts and left each listener running. A free-port launch reached readiness, reused the same Studio process on a second launch, and stopped cleanly. Next suggested task is T10.

## 2026-12-12 · Standalone file renamer

- Added [rename-files.ps1](../scripts/rename-files.ps1). It prompts for a folder and prefix, numbers files in filename order starting at 0001, and keeps their extensions.
- Windows PowerShell smoke checks passed for empty folders, ordering, byte preservation, nested folders, repeat runs, case changes, invalid prefixes, and destination collisions. Next suggested task is T10.

## 2026-12-12 · One-command source launch

- Added [run.ps1](../run.ps1) to provision a fresh source checkout and launch the studio. Updated the [README](../README.md) with the clone-and-run command.
- On Windows 11 with PowerShell 5.1, a clean source copy and fresh data root passed dependency setup, build, UI and health checks, running-process reuse, and restart without setup. A separate Windows machine remains unverified. Next suggested task is T10.

## 2026-12-12 · README refresh

- Updated the [README](../README.md) with source and bundle setup, run and repair steps, development checks, and the layout and template workflows through T09.
- Verified Developer setup from the working checkout and Lightweight setup from a newly packaged ZIP on Windows 11 with separate fresh data roots. Both builds served the UI and health endpoint and stopped cleanly. Eight pytest tests, Ruff, ESLint, the production build, and the Edge editor smoke test passed. A separate Windows machine remains unverified. Next suggested task is T10.

## 2026-12-12 · R1 · T09 complete

- The [template library](../apps/web/src/Templates.tsx) supports title and tag search, thumbnails, source notes, revision history, duplication, and reopening in the editor. The editor retains the revision associated with the draft across reloads.
- [Template persistence and package validation](../backend/mockup_studio/templates.py), [migration 0003](../backend/mockup_studio/migrations/versions/0003_templates.py), and the [package schema](../schemas/template.schema.json) pin immutable revisions and their active assets. `.mockup` packages include the room, any mapped artwork, and a preview. Import assigns a new local template ID at version 1. The package limit is 128 MiB.
- Eight pytest tests, Ruff, ESLint, the production build, and three Edge smoke tests passed on Windows. Two clean data roots produced byte-identical triptych renders after export and import. Tests covered prior revision access, concurrent revision appends, draft migration, and rejection of traversal, corrupted hashes, unsupported versions, and missing assets. Reviewed Light, Dark, and 390 px renders. Vite reports a 575 kB chunk and Starlette reports the existing test-client deprecation.
- A separate Windows machine remains unverified. Next suggested task is T10, durable scheduler and worker lifecycle.

## 2026-12-12 · R1 · T08 complete

- [Wall geometry](../backend/mockup_studio/wall.py), [renderer](../backend/mockup_studio/rendering.py), and the [layout schema](../schemas/layout.schema.json) add a measured wall plane, rotated frame bounds, clearance and obstacle checks, and back-to-front layering. Existing drafts can open without a wall. Split groups use equal-height, level panels ordered left to right and offer both physical gap policies.
- The [Placement inspector](../apps/web/src/WallPlacement.tsx) adds single, independent A3, triptych, mixed A5/A3, and custom presets, artwork mapping, and measurement controls. [Design](../DESIGN.md) documents the slot badges and scrollable desktop inspector.
- Ruff and all six pytest cases passed. The numbered-grid tests verified per-policy pixels, panel order, deterministic exports, and unchanged source bytes. The layout checks include the 951 mm A3 span, rotated collisions, mixed bounds, and draft round-trip. ESLint and the production build passed. Vite reports a 566 kB chunk and Starlette reports the existing test-client deprecation.
- Both Microsoft Edge smoke tests passed on Windows. Checked the single-poster workflow, wall presets, keyboard controls, preview retry, undo/redo, reload, and theme-identical export bytes. Reviewed desktop Light and Dark and the 390 px layout.
- Owner review of layout behavior is pending. A separate Windows machine remains unverified. Next suggested task is T09 after the checkpoint.

## 2026-12-12 · Windows PowerShell 5.1 compatibility fix

- Reproduced the diagnostics parse failure in Windows PowerShell 5.1. Moved conditional values outside the report hashtable and made missing diagnostic fields serialize as JSON null.
- Parsed all seven scripts with the 5.1 parser. Ran Lightweight setup from the corrected extracted bundle against a fresh data root, verified diagnostics before and after setup, served the preview and health endpoint, and stopped the test service. Updated the existing extracted copy and preview ZIP.

## 2026-12-12 · R0 preview · T01–T07 complete

| Task | Delivered and verified |
| --- | --- |
| T01 | The owner selected Workshop Desk with the gray and blue palette. [Product](../PRODUCT.md), [design](../DESIGN.md), and the editor surface brief record the empty-first workflow, optional sample and both themes. The Impeccable reviewer cleared the final narrow-width fixes. |
| T02 | Locked CPython 3.12.16, uv 0.13.14, Node.js 24.24.0 and pnpm 11.25.0. Verified clean locked installs, empty and prior SQLite migrations, preserved rows, authenticated Vite proxy, and production loopback service. Generated the TypeScript API and versioned document contracts. |
| T03 | Checked route navigation, readiness with optional AI absent, keyboard focus, Light/Dark override surviving reload, and System theme changes simulated in Edge. Inspected 1440 and 1050 px desktop layouts plus 390 and 320 px narrow layouts. |
| T04 | Both PowerShell setup profiles passed on Windows 11 with fresh data roots and a non-elevated shell. Verified repeated Lightweight setup, missing Python and port-conflict messages, duplicate launch reuse, scoped stop, and packaged restart with the prior draft. The R0 preview ZIP includes the prebuilt interface. |
| T05 | Browser import and lazy asset thumbnails use the local asset store. Verified invalid, oversized and out-of-root names, cancelled upload recovery, duplicate IDs and byte preservation. Imported the owner's `Mockups sample/images (13).jpg` as a local smoke input. The bundle includes its own paired room and poster fixtures. |
| T06 | Numbered synthetic grid confirms the corner ordering and the expected one-pixel boundary. API smoke checked invalid quads, preview and export equality for the small fixture, repeatable PNG and JPEG/WebP output. |
| T07 | Packaged Edge smoke loaded the sample, imported both sources, dragged a corner, edited with the keyboard, undid and redid, restored the draft, and downloaded an export. Theme switching produced identical canvas pixels and PNG bytes. Browser requests were restricted to loopback. |

- **Checks** — `uv sync --locked`, `python -m pytest -q` (3 passed), `ruff check backend tests`, `pnpm --dir apps/web install --frozen-lockfile`, `pnpm --dir apps/web lint`, `pnpm --dir apps/web build`, and `pnpm --dir apps/web exec playwright test tests/studio.spec.ts --reporter=list` (1 passed). Vite reports a 548 kB editor chunk and Starlette reports a test-client deprecation.
- **AMD laptop baseline** — 4.75 s from cold packaged launch to readiness, 599 ms for a sample export request, 133.6 MiB peak backend working set during the smoke run. One local measurement for each value.
- **Release gate** — R0 tagging awaits owner visual validation. All installation checks used this AMD laptop and fresh local data roots. A separate Windows machine remains unverified. T08 is the next implementation task.

## 2026-12-12 · R0 · T00 complete

- **Decisions** — [Persistence and migrations](adr/0001-persistence.md), [schema authority](adr/0002-schema-authority.md), [CPU rendering](adr/0003-rendering.md), [local security](adr/0004-local-security.md), and [Windows packaging and toolchain](adr/0005-windows-toolchain.md). Initial candidates are uv-managed CPython 3.12 x64 and Node.js 24 LTS.
- **Verified** — Initialized local Git on `main` with no remote. `git check-ignore` confirmed local dependencies, build output, data, models and outputs are ignored while fixtures, schemas and lockfiles can be tracked. Checked the five ADRs and `.gitignore` for trailing whitespace. Application tests await the scaffold.
- **Windows inventory** — Windows 11 x64 build 26300, Ryzen 7 8840U, Radeon 780M driver 32.0.32029.2010, 16 GiB installed and 15.31 GiB visible to Windows, 88.4 GiB free on C: when checked. Git 2.48.1, PowerShell 7.7.0, Node 23.8.0, Codex-bundled pnpm 11.25.0 and Python 3.10.11 are available. uv was absent from PATH. `py -0p` listed only Python 3.10.
- **Pending verification** — T02 needs the selected Windows toolchain. Live Radeon shared-memory budget and Vulkan/inference compatibility are unmeasured. NVIDIA systems were unavailable. Their actual driver, runtime behavior and memory budgets, plus the friend's RAM, GPU power limit and cooling, remain unverified.
- **Next** — T01 design with Impeccable, including both appearance modes. T02 follows T00 and T01.

## 2026-12-12 · R0 planning

- **Completed** — Read both original documents from Downloads. Copied `AGENTS.md` to the project root and revised `IMPLEMENTATION_PLAN.md` to 1.1. No implementation task IDs are complete.
- **Decisions** — Keep unit tests for logic that needs focused regression coverage. Use smoke, integration and rendered checks for the relevant task gates. Apply Impeccable's Operate guidance in T01. In T03, default appearance to System and persist explicit Light or Dark selections. Check both themes and preserve preview/export colors.
- **Verified** — Impeccable 4.13.8 loaded project context. The workspace `AGENTS.md` matches the original, and the plan diff retains T00–T25 in order. Application tests and rendered theme checks are pending implementation.
- **Next** — T00 bootstrap decisions and repository setup. T01 covers design and T03 implements theming.
