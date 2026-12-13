# Mockup Studio status

## UI Redesign · Hallmark + Impeccable (Console Calibration Bench)

- Replaced the Workshop Desk visual system with Hallmark's **Console** (`paper` Light + `graphite` Dark) and Impeccable Operate direction (`seed:a9ae795324e07618`), preserving all routes, shortcuts, backend contracts, and full-color room/poster rendering. Created [tokens.css](../apps/web/src/tokens.css), [base.css](../apps/web/src/base.css), and self-hosted variable fonts in `apps/web/src/fonts/`; redesigned [studio.css](../apps/web/src/studio.css) and updated [index.html](../apps/web/index.html), [main.tsx](../apps/web/src/main.tsx), [Studio.tsx](../apps/web/src/Studio.tsx), [Editor.tsx](../apps/web/src/Editor.tsx), [Assets.tsx](../apps/web/src/Assets.tsx), [Batch.tsx](../apps/web/src/Batch.tsx), [Scenes.tsx](../apps/web/src/Scenes.tsx), [DESIGN.md](../DESIGN.md), [.impeccable/design-full.md](../.impeccable/design-full.md), [.impeccable/design.json](../.impeccable/design.json), and the OKLCH expectations in [appearance.spec.ts](../apps/web/tests/appearance.spec.ts).
- Verification: `impeccable doctor --fix` stamped `PRODUCT.md` and final `impeccable doctor --json` returned **0 findings**. `sloplint --kept` dropped from `17 FAIL, 87 REFLEX` to **0 FAIL, 0 REFLEX, 3 WARN** (`kept: 6/6 links, 8/8 fields, 158/158 handlers`); `impeccable detect --json` returned **0 findings**. ESLint, `tsc --noEmit`, and Vite production build passed (bundling all 4 `.woff2` font files). Fresh-context finish review returned `fix` with 7 findings, all 7 resolved and re-verified on recaptured Light/Dark desktop (`1440×900`) and mobile (`390×850`) Edge screenshots with zero overflow or console errors.
- Playwright Edge E2E (isolated temp backends): `batch.spec.ts`, `templates.spec.ts`, `system.spec.ts`, `renames.spec.ts`, and `canvas-scroll.spec.ts` **passed** after final edits. Pre-existing test drift unrelated to this redesign remains in `appearance.spec.ts:48` (expects 2 assets vs 6 seeded), `studio.spec.ts:34` (expects `"Optional · not configured"` vs `"Optional"`), `scenes.spec.ts:18` (expects `"gallery wall"`), and `wall.spec.ts:218` (`ArrowDown` offset with 6 seeded assets). Source UI built; separate installed/offline copies not refreshed. Next suggested implementation ID remains **T08-F1**.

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

## T12 follow-up · Compact Batch Studio

- Kept the owner-selected three steps. `Batch.tsx` and `studio.css` use full available width, side-by-side source tools/folder import above 1000 px, tighter steps/insets/review rows, preview-led export and a 300 px history column at 1440 px. Narrow layouts stack in DOM order; controls retain labels and focus behavior. Direction recorded in `DESIGN.md`, the surface brief and T12 plan.
- TypeScript/production build, ESLint, scoped Impeccable detector (no findings) and `git diff --check` passed. Existing batch Edge test passed (9.2 s): import, focus, search/removal, preview invalidation, queue/download/reload, 43-output review and mobile overflow. Stabilized its two-image import fixture after the expanded fixtures folder exposed an outdated count assumption. Inspected desktop/mobile artwork, review and export captures in both themes; browser/server required execution outside Windows isolation. Existing bundle-size warning remains.
- No feature blocker. Source UI built; separate installed copies not refreshed. Next suggested ID remains T08-F1. Stopped at this T12 design follow-up gate.

## T12 follow-up · Utilities room prompts

- Added `apps/web/src/RoomPrompts.tsx` and `room-prompts.json`, integrated in `Renames.tsx` with existing theme styles in `studio.css`. All nine owner-supplied prompts retain exact wording; category selector, selectable read-only preview, copy confirmation and clipboard failure recovery. Future corner geometry is labelled. Plan records this Utilities-only gate; no generation/geometry expansion.
- TypeScript/production build and ESLint passed; Impeccable detector returned no findings. Edge verified all nine texts and clipboard contents, denied-clipboard recovery and no horizontal overflow at 1440/390 px in both themes. Inspected desktop/mobile renders in `.impeccable/review/room-prompts`. Browser/preview required execution outside Windows isolation. Existing bundle-size warning remains.
- No feature blocker. Source UI built; separate installed copies not refreshed. Next suggested ID remains T08-F1; stopped at this T12 Utilities follow-up gate.


## T03 follow-up · Browser favicon

- Added `apps/web/public/favicon.svg`, matching the existing scan-frame brand mark and neutral masthead palette, and linked it from `apps/web/index.html` using Vite's base URL. No dependencies added.
- Frontend TypeScript/production build passed; built favicon and HTML link verified. Scoped Impeccable detector returned no findings; `git diff --check` passed. Existing bundle-size warning remains. Edge preview at 16/32 px could not launch under Windows isolation (Crashpad pipe failure); rendered/browser-tab verification remains unverified.
- Source UI built; separate installed copies not refreshed. No implementation blocker. Next suggested ID remains T08-F1; stopped at this T03 follow-up gate.


## T16 follow-up · Detailed reference-based Scene Studio prompts

- Expanded all eight existing presets in `apps/web/src/Scenes.tsx` using the owner reference pack: category-specific furniture/materials, camera perspective, realistic lighting, clear display zones and suitable poster compositions. Shared guidance requests coherent blank-wall photographs for later deterministic artwork placement. Existing preset names and editable prompt controls remain; no layout capability added.
- Frontend TypeScript/production build and ESLint passed. Evaluated all eight assembled prompts: 1,134–1,225 characters, within the 2,048-character API limit. `git diff --check` passed. Existing bundle-size warning remains. Copy-only change; rendered UI and actual native-model image quality were not verified. Fixture output does not demonstrate prompt fidelity.
- No implementation blocker. Source UI built; reload Scene Studio and reselect a preset to populate its improved prompt. Separate installed/offline copies not refreshed. Next suggested ID remains T08-F1; stopped at this T16 prompt gate.

## T07 follow-up · Alt + scroll canvas navigation

- `apps/web/src/Editor.tsx` supports Alt + wheel/trackpad panning inside the canvas and Alt + Shift + wheel horizontal panning, without toggling pan mode. Normal scrolling remains unchanged; line/page wheel deltas are normalized. Added both gestures to Shortcuts; existing Space/arrow keyboard alternatives and Fit reset remain.
- Frontend TypeScript/production build, ESLint and Impeccable detector (no findings) passed. Existing bundle-size warning remains. Added `apps/web/tests/canvas-scroll.spec.ts` for modifier handling, pan/reset and unchanged zoom. Edge could not launch under Windows isolation (Crashpad pipe failure), so browser interaction and rendered verification remain unverified.
- Source UI built; separate installed copies not refreshed. No implementation blocker; Windows browser verification remains. Next suggested ID remains T08-F1; stopped at this T07 follow-up gate.

## T05-F1 · Drag-and-drop import planned for next release

- Added separate **T05-F1** in `IMPLEMENTATION_PLAN.md`: dropping images opens a Room background / Poster artwork choice before import, with cancellation, multi-file role review and explicit replacement handling. Reuses existing local asset validation and preserves originals/drafts; includes keyboard file-picker parity and Windows browser acceptance checks.
- Planning only; no runtime changes. Verification: `git diff --check` passed; application tests not run for documentation-only changes. No planning blocker.
- Next suggested implementation ID remains **T08-F1**; T05-F1 is independently requestable and required for next-release sign-off. Stopped at the planning gate.

## T08-F4 · Assisted edge detection planned for next release

- Added the separate **T08-F4** task in `IMPLEMENTATION_PLAN.md`: local OpenCV frame/poster proposals, manual corner adjustment, aperture/frame distinction and explicit confirmation, with manual calibration retained. Includes bounded analysis, cancellation/retry, source fidelity and fixture-based accuracy/performance validation. Next-release scope includes this gate; T16 handoff follows it.
- Planning only; no runtime capability implemented. Verification: `git diff --check` passed; application tests not run for documentation-only changes. No planning blocker.
- Next suggested implementation ID remains **T08-F1**, followed by F2–F4 at separate requested gates. Stopped at the planning gate.

## T08 follow-up · Next-release scenario plan

- Expanded `IMPLEMENTATION_PLAN.md` with the owner-requested next-release scope, linked to `docs/ROOM_TEMPLATE_PROMPTS.md`: T08-F1 versioned multi-plane/aperture geometry, T08-F2 grid/collage editor controls, and T08-F3 template/batch/release validation, followed by the T16 prompt integration handoff. Includes two-wall corners, leaning frames, mixed-size galleries, dense collages, split/seam limitations, compatibility, source fidelity and measurable acceptance gates.
- Documentation only; `git diff --check` passed. No runtime code changed or application tests run. Capabilities remain planned, not implemented.
- No planning blocker. Next suggested implementation ID: T08-F1, then stop at its gate. T17 remains separate; the recorded follow-up precedes next-release sign-off.

## T16 follow-up · Owner reference prompt pack and scenario review

- Added `docs/ROOM_TEMPLATE_PROMPTS.md`: master prompt, nine category prompts, seven composition variants, reference provenance, generation constraints and an app coverage/acceptance matrix for the 28 supplied samples. Plan links the document. No sample files copied and no runtime/UI changes.
- Reviewed current scene request, renderer, wall mapping and layout schema. Single-plane slots, rotation, masks and horizontal equal-height split groups exist; corner multi-plane layouts and arbitrary split mosaics are gaps. `git diff --check` passed; no application tests run for documentation-only changes. Existing capabilities were reviewed in code, not newly verified against all reference images.
- Prompt/requirements deliverable complete. Implementing every scenario remains blocked on a separately scoped T08 geometry/editor task, followed by T16 preset integration; no new capability is claimed. Next suggested owner-reference task: T08 follow-up; overall release task remains T17. Stopped at this documentation gate.

## T05 follow-up · Default room photos

- Added the four owner-supplied original PNGs and provenance notes in `fixtures/rooms`. `backend/mockup_studio/assets.py` imports them into the asset library by content hash on listing, including existing installations; packaging already includes fixtures. README documents selection and manual calibration. Embedded artwork/labels remain intact; no inferred physical scale or template changes.
- Source/copy SHA-256 checks passed for all four images. `tests/test_mockup.py`: **3 passed**, including repeated listing, service restart, thumbnail availability and exact original bytes. Scoped Ruff and `git diff --check` passed. Existing Starlette deprecation warning remains. No UI code changed; rendered UI was not rechecked.
- No blocker. Restart the source service to load the change; separate installed/offline copies were not refreshed. Next suggested ID remains T17; stopped at this T05 follow-up gate.

## T12 follow-up · Folder rename utility

- Added a shared [Rename files UI](../apps/web/src/Renames.tsx) in the Utilities sidebar page and Batch Studio's Artwork disclosure. Folder/prefix inputs preserve the existing script's four-digit sequence and extensions, with before/after review. The [local API](../backend/mockup_studio/renames.py) checkpoints each rename, advances in groups of 25, supports cancellation/resume/retry and restart recovery, and blocks collisions, changed sources, links, network and app/data paths. File bytes are preserved; the original PowerShell script remains available. README, the T12 plan note, generated API contracts and the [surface brief](../.impeccable/surfaces/apps-web-src-renames-tsx.md) record the scope.
- All **20 backend tests**, Ruff, frontend TypeScript/production build, ESLint and diff checks passed. The [real Edge workflow](../apps/web/tests/renames.spec.ts) passed keyboard preview, shared Batch/Utilities state, cancellation at 25/60, reload/resume, navigation, preserved bytes, empty/error states and overflow checks at 1440/390 px in both themes. Inspected renders; impeccable detector returned no findings and independent finish review: **ship**. Generic viewport check passed fold placement; its dead-action report targets the intentionally disabled empty form (populated actions passed Edge). Browser/service checks required execution outside isolation. Existing bundle-size and Starlette warnings remain.
- No feature blocker. Source UI built; restart the source service to load the rename API, then open Utilities. Separate installed/offline copies were not refreshed; a second Windows machine remains unverified. Next suggested ID remains T17; stopped at this T12 follow-up gate.

## T03 follow-up · Animated theme icon

- Replaced the shared Appearance label/dropdown with a 40 px sun/moon button in [Studio](../apps/web/src/Studio.tsx), [theme state](../apps/web/src/theme.ts) and [styles](../apps/web/src/studio.css). One click switches Light/Dark; keyboard name/tooltip describe the action. Windows appearance applies until a manual choice, which persists. Icons crossfade/rotate with opacity-only reduced motion. Updated PRODUCT.md, DESIGN.md, the shell brief and browser helpers/specs.
- TypeScript/production build, ESLint and scoped diff checks passed. Final Edge appearance workflow passed at 1440/390 px across six routes, including keyboard use, persistence, initial OS changes, reduced-motion styling and identical preview pixels. Inspected desktop/mobile renders and normal/reduced motion filmstrips; independent motion review: **ship**, no material fixes. Impeccable detector returned no findings. Browser and temporary loopback service required execution outside isolation; existing bundle-size warning remains.
- No blocker. Source UI built; separate installed/offline copies were not refreshed. Next suggested ID remains T17; stopped at this T03 follow-up gate.

## Commit verification · Studio updates and session recovery

- Verified all pending Batch Studio, Scene Studio, System Centre, appearance and session-recovery changes together for the owner's requested commit/push. All 16 backend tests, Ruff, frontend ESLint and TypeScript/production build passed. Removed trailing blank lines in the scene browser test. Prior rendered/browser checks are recorded below; existing bundle-size and Starlette warnings remain.
- No commit blocker. Optional real GPU/model validation and a second Windows machine remain unverified. Next suggested ID remains T17; no new implementation task started.

## T04 follow-up · Existing-tab session recovery

- Fixed expired launch keys in [API authentication](../backend/mockup_studio/app.py), [browser requests](../apps/web/src/api.ts) and [batch connection](../apps/web/src/Batch.tsx). Plain links renew through a same-origin, custom-header endpoint; rejected API requests retry once. Launcher fragments opened in the same tab are consumed and reload the UI. Host/Origin checks, token authentication, no-store responses and denied framing remain. README records the behavior.
- Four foundation/mockup tests and Ruff passed; TypeScript/production build, ESLint and diff checks passed. Both [Edge session checks](../apps/web/tests/session.spec.ts) passed, including an actual service restart with the same tab, expired/missing keys, same-tab launcher navigation and WebSocket snapshots. Initial browser attempt could not reach the sandbox-only service; reran successfully with a temporary loopback service outside isolation. Existing bundle-size and Starlette warnings remain.
- Gracefully restarted the owner's idle source Studio and reopened its existing Chrome tab at the plain loopback address; observed **Local service ready** and the saved draft. Separate offline bundles were not refreshed. No blocker; next suggested ID remains T17. Stopped at this T04 fix gate.

## T03 follow-up · Appearance dropdown polish

- Updated [shared styles](../apps/web/src/studio.css) so Appearance reuses Placement's native customizable menu: rounded themed surface, spaced options, selected checkmark and blue selection. Header hover/focus stays legible; native selection and fallback remain intact. [Design guidance](../DESIGN.md) records the pattern.
- TypeScript/production build, ESLint and diff checks passed. Edge appearance workflow passed across all six routes, persistence, System changes and unchanged preview pixels. Focused open-menu checks passed in both themes at 1440/390 px, including keyboard selection, Escape and overflow; inspected desktop/mobile captures. Impeccable detector returned no findings; finish review: ship. Edge required running the test browser and temporary loopback service outside the sandbox. Existing bundle-size warning remains.
- No blocker. Built source UI; installed/offline copies were not refreshed. Next suggested ID remains T17; stopped at this T03 follow-up gate.

## T03 follow-up · Light and Dark across all pages

- Confirmed the shared Appearance setting applies to Layout Designer, Assets, Templates, Batch Studio, Scene Studio and System Centre. Light/Dark choices persist across navigation and reload; System follows Windows. Promoted placeholder contrast styling to shared [CSS](../apps/web/src/studio.css), preserving existing design tokens.
- Added the [all-page Edge check](../apps/web/tests/appearance.spec.ts): passed both themes at 1440/390 px, saved choices, opposite OS preference, System changes, and identical artwork canvas pixels. Reviewed rendered desktop/mobile captures. TypeScript/production build, ESLint, design detector (no findings) and diff checks passed. Existing bundle-size warning remains; no blocker. Source build updated; separate installed/offline copies were not refreshed. Next release validation remains T17; stopped at the T03 follow-up gate.

## T14 follow-up · System Centre redesign

- [System Centre](../apps/web/src/SystemCentre.tsx) now leads with readiness and model selection/capabilities beside grouped GPU, storage and diagnostics. Explicit download review, durable installation, cancellation, resume and integrity checks use the [pinned installer](../backend/mockup_studio/model_install.py). Installed selections open Scene Studio. Preserved Workshop Desk tokens; [surface decision](../.impeccable/surfaces/apps-web-src-systemcentre-tsx.md), README and generated API contracts record the change.
- All **15 backend tests**, Ruff, frontend ESLint and TypeScript/production build passed. [Edge workflow](../apps/web/tests/system.spec.ts) passed model selection, explicit consent, cancel/resume, scene handoff and error/offline states at 1440/390 px; inspected light/dark/mobile captures. Impeccable detector returned no findings; independent finish review: **ship**. Generic fold capture could not cross the per-launch token redirect; verified the route with authenticated Edge instead. Existing bundle-size and Starlette warnings remain.
- Full-size downloads, actual GPU inference and a second Windows machine remain unverified; no redesign blocker. Source UI built; restart the source service for new installation endpoints. Separate installed/offline copies were not refreshed. Next release validation remains **T17**; stopped at the T14 follow-up gate.

## T16 follow-up · Scene Studio redesign

- [Scene Studio](../apps/web/src/Scenes.tsx) leads with eight keyboard-accessible preset choices, grouped setup and a large background review area with variant thumbnails. References remain optional and fixtures are labelled. Added queue progress, cancel/retry controls and result-loading recovery. [Styles](../apps/web/src/studio.css), the [surface brief](../.impeccable/surfaces/apps-web-src-scenes-tsx.md) and [ImportButton](../apps/web/src/Assets.tsx) support this scoped change; inherited design tokens remain intact.
- TypeScript/production build, ESLint and diff checks passed. The [Edge scene workflow](../apps/web/tests/scenes.spec.ts) passed preset keyboard selection, validation, three variants, dismissal/reload, reference import and template approval at 1440 and 390 px. Inspected light/dark/mobile captures; Impeccable detector returned no findings and independent finish review returned **ship**. Existing bundle-size warning remains. Real GPU inference and a second Windows machine remain unverified; no redesign blocker. Source UI built; separate installed/offline copies were not refreshed. Next release validation remains T17.

## T12 follow-up · Focused Batch Studio redesign

- [Batch Studio](../apps/web/src/Batch.tsx) now follows Artwork → Review outputs → Export, with folder-first preparation, optional individual mapping, searchable thumbnail rows and a larger preflight preview. Removed CSV controls at the owner's request. [Styles](../apps/web/src/studio.css), [workflow guide](../README.md) and the [surface decision](../.impeccable/surfaces/apps-web-src-batch-tsx.md) record this scoped change; inherited design tokens stay intact.
- TypeScript, production build, ESLint and diff checks passed. The [Edge workflow](../apps/web/tests/batch.spec.ts) passed import, navigation/focus, preview invalidation, queue/reload/download and 43-image review/search/removal at 1280 and 390 px. Inspected light/dark captures; fixed dark placeholder contrast after Impeccable review. Detector returned no findings. Existing bundle-size warning remains; no task blocker. Built source UI only; separate installed/offline copies were not refreshed. Next release validation remains T17.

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
