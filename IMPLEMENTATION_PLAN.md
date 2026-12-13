# Mockup Studio — implementation plan

**Revision:** 1.1 · 12 December 2026  
**Status:** Planning only; no application code has been created by this document.  
**Target:** Windows 11 x64, local-first, independently installable by friends.  
**Audience:** Owner and Codex desktop coding agent.

## 0. Read this first

Build a reusable mockup editor and batch renderer, not an AI image generator with a gallery attached. AI makes reusable backgrounds; deterministic composition inserts original artwork into accurately defined poster slots. Normal batch rendering must work without an AI model, internet or dedicated GPU. No Z3RO integration, Docker, WSL, hosted databases, subscriptions or required cloud services.

Primary machines: Ryzen 7 8840U / Radeon 780M / 16 GB shared system RAM (development); Ryzen 7 7700X / RTX 3060 Ti 8 GB / 32 GB RAM (integration); friend's Ryzen 9 / RTX 5070 Ti laptop GPU (12 GB dedicated VRAM; RAM, TGP and cooling unconfirmed). Windows driver and real model compatibility are acceptance tests, not assumptions. Do not install or target the NPU initially.

**Working release sequence:** R0 = startup, imported backgrounds, single poster preview/export. R1 = multiple slots, triptych, portable templates, durable batch queue and setup. R2 = local AI scene generation, model manager, reference prompts, production validation. R3 = optional geometry/lighting automation and desktop packaging. Release R1 is already a useful product even without AI.

## 1. How to use Codex without wasting tokens

Keep this file and `AGENTS.md` at the project root. Open that folder in Codex desktop. Use one task ID from section 9 per request. Keep this file stable except for deliberate requirement changes. Maintain `docs/STATUS.md` as the concise handoff for the current release, completed IDs, next ID, decisions, verification and blockers. Read the full plan at kickoff and use only relevant headings or task ranges afterward. Start fresh threads at milestone boundaries or when context becomes noisy. Continue an existing thread for a focused fix in the same task. Avoid parallel agents touching shared contracts. Use focused diffs, a small shared synthetic fixture set and short logs. Record the exact check and result for verification.

**Lean testing.** Run the smallest relevant existing checks and satisfy the task's acceptance gate. Add unit tests when isolated logic needs precise regression coverage, such as geometry and fitting, or when a concrete bug is otherwise hard to catch. Use API, integration or smoke checks for behavior that depends on real boundaries, such as database migration, archive validation, job recovery and browser persistence. Review visual and interaction details in the rendered app. Reuse fixtures and avoid duplicating the same assertion across test layers. Skip coverage targets and routine tests for trivial wiring or styling. Run the maintained regression suite and build at release gates.

### Coding model selection (separate from inference models)

The current official model selection page recommends GPT-6.2 Sol for typical Codex work. Model names and reasoning options vary by account and version; use the closest available equivalent in your actual desktop picker. These are task allocations, not exact token or rate-limit forecasts.

| Code | Recommended Codex model | Effort | Use |
|---|---|---|---|
| L | GPT-6 Luna or available lightweight coding model | Low/Light | Narrow tests, fixtures, CSS fixes, docs, repetitive edits |
| S | GPT-6.2 Sol | Medium | Default for most implementation and debugging |
| SH | GPT-6.2 Sol | High | Complex state, durability, GPU integration, diagnosis |
| A | GPT-6.3 Astra if available (otherwise strongest available coding model, including GPT-6.2 Astra or Sol High) | High | Geometry contracts, tricky failures, architecture review |
| D | GPT-6.3 Astra if available (otherwise Sol Medium/High) | Medium | Visual design and editor interactions with Impeccable |

Use stronger models only for high-risk tasks or after a focused failure. If a fix fails twice, provide the exact failing test/log and escalate; don't keep asking a weaker model to rewrite the whole feature. Subscription usage and local AI generation are separate: local inference consumes hardware, not Codex tokens. No precise Codex usage estimate is possible without actual sessions and model availability.

### First Codex prompt (copy once)

> Read AGENTS.md and IMPLEMENTATION_PLAN.md. This is a new local Windows mockup studio project. Execute only task T00. Record concise decisions and verification in docs/STATUS.md. Do not start application implementation, download models or run unrelated setup. Stop after the acceptance gate and report changed files, checks and blockers.

### Subsequent prompt template

> Implement only TXX in IMPLEMENTATION_PLAN.md (section 9). Read AGENTS.md, docs/STATUS.md and the relevant contracts. Reuse existing code. Run the task's acceptance checks; fix only failures in scope. Update STATUS.md briefly. Report changed files, tests and blockers; stop before the next task.

For UI tasks add: `Use $impeccable to shape the named surface, preserve PRODUCT.md and DESIGN.md, then verify the actual rendered screen.` Codex uses skills; `/impeccable` is a shorthand from other harnesses. Install and verify the official skill using its current Codex instructions rather than guessing command syntax. Use design review once per surface/milestone, not on every minor edit.

## 2. Product scope and UI

Desktop-first responsive browser workspace. React + TypeScript + Vite, Radix/shadcn primitives when useful, Tailwind design tokens, Zustand selector-based editor/job state, TanStack Query for API cache, React Konva for 2D editor. Use local fonts/assets, accessible keyboard navigation, readable contrast, reduced-motion support, clear error/empty/loading states, no decorative chart dashboards or generic gradient cards. Design via Impeccable: PRODUCT.md defines workflow and user needs; DESIGN.md records typography, palette, spacing and interaction rules; shape each major surface before coding; audit/polish after implementation. References from the owner are not supplied yet; use placeholders and do not invent reference-derived findings.

**Light and dark appearance.** Treat both modes as first-class on all screens, including startup and the activity drawer. Provide an Appearance setting with System, Light and Dark. Default to System, follow Windows appearance changes while it is selected, and restore an explicit selection on relaunch. Use shared semantic tokens for surfaces, text, focus, selection, overlays and status. Canvas controls should stay legible in each mode. Bind appearance tokens to interface surfaces and controls. Keep artwork, background previews and exports on the existing source/render color pipeline.

| Screen | Core behaviour |
|---|---|
| Startup / readiness | Required vs optional tools, installed version, missing/incompatible/failing states, GPU detection, disk/RAM check, repair action and diagnostic logs; continue in non-AI mode when optional tools are absent |
| Home | Recent templates/jobs, import background, create layout, resume batch; no empty analytics |
| Scene Studio | Reference images, scene presets, editable prompts, variants, seed, backend/model, dimensions, preview, approve/reject and save as template |
| Layout Designer | Physical wall dimensions, add slots by size/quantity, drag, resize, rotate, align, snap, duplicate, lock, grouping, undo/redo, wall/furniture clearance, corner mapping |
| Template Library | Search/tags/favourites, thumbnail, slot compatibility, duplicate/version, import/export .mockup, edit and test |
| Assets | Local imports, folder selection, file metadata, thumbnail previews, artwork grouping, original read-only, duplicate hash |
| Batch Studio | Map assets to slots/templates, CSV mapping, preflight, preview sample, output naming, queue/pause/resume/retry/cancel, manifest, output folder |
| System Centre | CPU/GPU/driver, memory, available backends, models, install/repair, benchmark, cache limits and logs |

Global activity drawer + bottom status strip stays visible across screens. Each long job shows state, stage, measurable progress, ETA (or estimating), elapsed time, throughput, item count, errors and actions available for that job type. Support navigation while rendering; show stale/worker disconnected state. Use native notifications and tray only in later desktop packaging. Persistent editor drafts and recent output folders are valuable.

## 3. Native architecture and engineering decisions

```
PowerShell bootstrap / doctor / process supervisor
    -> FastAPI + prebuilt React (same loopback origin in packaged use)
       -> SQLite WAL + content-addressed assets + versioned manifests
       -> durable scheduler / event stream
          -> CPU rendering worker: OpenCV + Pillow initially
          -> native sd.cpp inference worker: Vulkan or CUDA (optional)
          -> optional ComfyUI / Blender / vision workers later
```

During development Vite dev server proxies API and WebSocket. In distribution FastAPI serves `dist/`; friends need no Node.js compiler or dev server. Python 3.12 is the initial candidate, managed by `uv` with project `.venv` and `uv.lock`. Pin a tested Python minor and native runtime release; separate optional AI environments if PyTorch/ComfyUI needs a different version. Pin supported Node LTS and pnpm via packageManager and lockfile. SQLite bundled with Python; SQLAlchemy/Alembic are optional but choose a migration approach in T00; no Redis or separate queue service. One API process with a durable scheduler and isolated bounded worker processes; don't use multiple Uvicorn workers with a single in-process scheduler. Native inference uses compiled C++ binaries; OpenCV already runs native kernels. Start with OpenCV and Pillow, add libvips via an isolated Windows-compatible spike only if profiling shows memory or throughput benefit; custom C++ (pybind11 or separate executable) or Rust (PyO3/maturin or CLI) only after measured need. Do not add empty native crates or introduce a second backend for fashion. Tauri/Rust shell later; no Electron or desktop wrapper required for MVP.

### Files and repository structure

```
apps/web/                   React application
backend/mockup_studio/      API, db, services, events, scheduler, workers
scripts/                    setup/start/stop/doctor/repair/update/benchmark
manifests/                  pinned runtime/model/profile descriptors
schemas/                    layout/template/event/portable-package contracts
fixtures/                   synthetic or licensed tiny sample images
benchmarks/                 reproducible local measurement scripts
tests/                     backend, integration, geometry fixtures (no weights)
docs/                       STATUS.md and narrowly scoped ADRs, API docs
AGENTS.md
PRODUCT.md                  created in T01
DESIGN.md                   created in T01
IMPLEMENTATION_PLAN.md
pyproject.toml / uv.lock
```

Keep mutable data outside the repository in a user-configurable root, default `%LOCALAPPDATA%\MockupStudio\data` (allow D: drive). Suggested subfolders: `assets`, `templates`, `models`, `runtime`, `outputs`, `cache`, `tmp`, `logs`, `db`. Use stable IDs and relative paths internally; store user output-folder choice separately. Originals are never overwritten. Atomic writes: write to same-volume temporary file, flush/close, then replace; reconcile orphan temp/output files on recovery. Backup DB with SQLite backup API, not copying a live WAL database blindly. Migrations and upgrades must preserve data. Do not store large image bytes in SQLite or WebSocket messages.

### Security and portability

Bind loopback only; validate Host/Origin and use a per-launch local session token or equivalent CSRF/auth design for mutations and privileged file actions. No permissive CORS, remote LAN binding, arbitrary command execution or unauthenticated inference ports. Use subprocess argument arrays, no shell interpolation of user prompts/paths. Restrict import/export paths to approved user-selected roots; resolve symlinks/reparse points, validate archive paths/sizes and prevent traversal, decompression bombs, huge pixel allocations and unsafe extensions. No automatic execution from templates or model files; prefer safetensors/GGUF from trusted manifests, not arbitrary pickle checkpoints. Pin official runtime download sources and checksums; where none are verifiable, document trust/require explicit approval. Local logs should avoid secrets and private image contents. Installer should not permanently change execution policy, disable antivirus or silently elevate. Ask approval for driver/system-wide changes and any destructive cleanup. Keep service supervision scoped to owned PID/process identities; never kill unrelated Python processes.

## 4. Layout and geometry specification

### Physical layout (not inferred from AI)

Store millimetres, top-left coordinates in a wall plane, physical width/height and rotation. Standard *artwork* dimensions in portrait: A5 148×210, A4 210×297, A3 297×420, A2 420×594, A1 594×841 mm; landscape swaps dimensions. Also support A3+ as explicit user-entered size (not a universal standard), inches, arbitrary rectangles, 12×18 and 12×24 in. Distinguish artwork dimensions from frame outer dimensions; frame border/mat/visible aperture and gap affect fit. Record wall width/height, obstacles (monitor, desk, shelves), margins, physical calibration status. Example: 3 A3 portrait with two 30 mm gaps spans 951 mm before frame borders. 4 A5 + 1 A3 may be left/right stacks with a central portrait; do not hardcode symmetric arrangement if gaps differ. Validate rotated outer rectangles and collisions, wall bounds, obstacles; allow intentional overlaps only with explicit acknowledgement and depth order.

Slot fields: `id`, `label`, `artworkWidthMm`, `artworkHeightMm`, `xMm`, `yMm`, `rotationDeg`, `frame` (material, border/mat, thickness), `fitMode` (contain / cover with explicit crop / stretch only explicit), `anchor`, `zIndex`, `groupId?`. Layout groups describe independent artwork vs continuous split artwork. Split group defines panel order, source crop rectangles, gap policy (continuous crop across physical gap or no image loss), and overall source ratio. Test on a numbered grid so panel order and continuity are unambiguous.

### Calibrated background and image mapping

An AI room image does not inherently have a physical scale. User marks a planar wall quadrilateral with known physical width/height or trusted calibration anchors; derive homography from physical plane to image. If scale is unknown, label visual approximation and do not claim exact physical size. Existing frames may use individual four-corner calibration, ordered TL/TR/BR/BL in normalised coordinates. Reject degenerate, self-intersecting, out-of-bounds or near-singular quads. Keep coordinate conversion from editor preview to source image consistent; account for orientation and scaling. Off-plane surfaces require a new calibration or individual slot geometry; use Blender for controlled multi-plane scenes later. Output cropping must preserve intended geometry or warn when clipping.

### Rendering pipeline

1. Load background with orientation applied and color profile handling, prepare selected output aspect and transform.
2. Resolve artwork mapping and fitting (contain default; no stretch/crop unless opted in). Decode once, convert to sRGB with ICC-aware library where available, cache small previews.
3. Render frame/mat/contact shadow deterministically. Warp artwork into inner aperture using OpenCV homography; alpha composite with correct premultiplication and antialiasing. Frame and shadows use separate layers.
4. Apply optional foreground occlusion mask (monitor/shelf) and glass reflection/lighting layer without altering originals; product-fidelity default should avoid tinting or over-strong reflections. User can preview fidelity.
5. Encode PNG/JPEG/WebP with metadata policy and atomic save; manifest includes template version, asset hashes, fit/crop, output size, recipe version. Output file naming sanitised and collision policy explicit (skip/suffix/replace only opt-in).

MVP: front-facing/angled single wall, manual calibration and masks, deterministic frame styles. No AI segmentation or physically based rendering dependency initially. Preview and final render share geometry math and layer ordering. Avoid whole-frame caches keyed on unbounded unique inputs. Keep export size independent from AI resolution; label upscaled backgrounds, no promise of true 4K source detail.

## 5. Template and asset contracts

Portable `.mockup` package = versioned ZIP with `manifest.json`, background, optional masks/overlays, preview and layout. No model weights, executable code or absolute paths. Manifest fields: schemaVersion, templateId/version, title/tags, background asset hash/dimensions, calibration, slots, splitGroups, layer references, generation provenance (engine/revision/model hash/prompt/seed/settings/reference IDs), source/licence notes, preview, output presets and renderer minimum version. Include SHA-256 for packaged assets. Imported templates create new local IDs or explicit version merge; validate schema, archive limits, hashes, references before import. Immutable template revision once used by a batch; edits create new revision. Export only required assets; references excluded unless rights and user approval permit inclusion.

Asset library: file URI resolved internally, original hash, dimensions, colour profile, tags, groups, source and import timestamp. Use stable artwork IDs and grouping; no automatic Cartesian expansion of unrelated combo art. Batch set definition maps named slot IDs to artwork IDs or group/split rules. CSV fields example: `set_id,template_id,slot_id,artwork_path,output_name`; validate every row, show grouping preview, prevent silent missing/extra slots. Single artwork, independent multi-art, triptych and mixed-size gallery all supported. Size metadata and aspect ratio checks must distinguish print size from image pixels. Permit contain/cover with user choice and warn on inadequate source resolution.

## 6. Job model, progress and ETA

Persist jobs and batch items separately. States: queued, running, pause_requested, paused, cancel_requested, cancelled, succeeded, failed, interrupted. Only advertise controls a worker supports (AI may cancel at safe boundary; pause may mean stop after current item). Atomic claim with lease/heartbeat, attempt count, owner, idempotency key, retry policy; no duplicate active claims. On restart reconcile leases and outputs; resume remaining items, not the entire batch. Retry transient errors with capped backoff, never infinite retries or automatic retry of deterministic invalid input/OOM without changed settings. Pin input template and assets by revision/hash. Bounded queue generation; use lazy enumeration for large batches, require preflight count/disk budget and explicit user approval for unexpectedly huge expansions.

API contracts (finalize in T02): `/api/readiness`, `/api/system`, `/api/models`, `/api/assets`, `/api/layouts`, `/api/templates`, `/api/jobs`, `/api/jobs/{id}`, `/api/jobs/{id}/cancel|pause|resume|retry`, `/api/events` WebSocket; consistent typed error shape `{code,message,details,retryable}`. Generate TypeScript types from OpenAPI or shared JSON Schema (choose one authoritative schema source for each contract). Backend assigns ordered event sequence; on reconnect fetch snapshot and replay since sequence if retained, otherwise refetch. Ignore stale events. Avoid logging every progress tick to DB: persist stage/item/checkpoints, throttle ephemeral events and previews (e.g. 2–4 updates/s; tune after benchmark). Keep bounded event buffer. Per-job Zustand subscriptions, memoized canvas layers, virtualised grids, lazy image thumbnails, browser workers only for heavy frontend transforms. Do not push base64 full images per tick; send small preview URLs with revision IDs. Use a global job store outside page state so navigation preserves progress.

Normal event fields: jobId, seq, timestamp, state, stage, completedUnits, totalUnits (nullable), progress (nullable, 0–1), elapsedMs, etaMs (nullable), etaConfidence/quality, throughput, message, previewAssetId?, error?. For batch display item counts plus stage; if total units unavailable show indeterminate and elapsed, no invented percentages. ETA = remaining units / recent measured throughput (EWMA), plus measured remaining stages; include model load/unload and encode where known. Warm-up sample before estimate; use historical medians keyed by hardware/model/resolution/steps/renderer recipe; reset estimates when conditions change. Downloads use bytes and observed rate. Setup uses step status and actual reported bytes or indeterminate. Queue ETA accounts for preceding jobs on same resource. No ETA guarantee. Show last update and disconnected state.

## 7. Windows install and resource management

Proposed CLI surfaces (implement only in T00/T04/T14): `setup.ps1 -Profile Auto|Lightweight|AMD|NVIDIA|Developer`, `start.ps1`, `stop.ps1`, `doctor.ps1 [-Json]`, `repair.ps1`, `update.ps1`, `benchmark.ps1`, optional uninstall. Root wrappers can call scripts/ if helpful. Profiles choose capabilities, not fixed assumptions; support override and skip AI/model downloads. Setup detects Windows x64, free disk, Python/uv, pinned runtime, required VC redistributable, graphics adapters and inference smoke test; download with resume, hash verify, unzip atomically; repeated runs reuse correct versions. Never use WMI AdapterRAM as sole VRAM source (may misreport). Query DXGI/Vulkan for adapter and budgets; NVIDIA NVML/nvidia-smi where available; report unknown for unsupported telemetry. Actual device discovery and tiny inference check decide compatibility, not the GPU marketing name. Detect CPU, RAM, disk, driver version, GPU name, dedicated/shared memory separately; report NPU as informational only. Missing driver: direct user to vendor-approved installer; no silent system update.

Use PowerShell console plus machine-readable progress JSON/JSONL before Python is installed; optionally open a static local bootstrap page or native launcher later. Once minimal app dependencies are installed, launch React readiness UI for optional engine/model installation and repair. If core setup fails, PS doctor remains available. Startup health check with bounded timeout, useful log path, safe port handling, no duplicate instance; stop owned processes gracefully, persist queue. Developer gets Node/pnpm, lint/test tools, optional compilers; distribution gets prebuilt UI and native runtimes only. Pin version manifests; offline relaunch and optional offline installer cache. No unnecessary Node or PyTorch for template-only users.

Memory scheduler: one GPU inference at a time initially; AMD integrated VRAM competes with system RAM, so use unified budget and conservative headroom. Avoid concurrent AI/CPU-heavy render on 16 GB until measured. Start with 1 CPU render worker and tune; cap OpenCV/native threads to prevent oversubscription, especially multiprocessing. Keep UI responsive, unload idle models, provide low-memory mode, disk limit, cache LRU, thumbnails, bounded tile/preview sizes. Record per-stage peak working set, GPU memory budget/utilisation where reliable, load duration, render throughput and output sizes. Do not claim exact speed without measuring. Set benchmark targets after baseline; prefer p50/p95, cold vs warm, model load separate from generation.

## 8. Local AI models and reference workflow

Default engine: stable-diffusion.cpp native Windows build with Vulkan on AMD, CUDA on NVIDIA if available and compatible with GPU architecture (RTX 5070 Ti Blackwell requires compatible runtime); CPU fallback only explicitly selected. Verify pinned release supports intended model files and API progress; do not guess CLI flags. Start with provider abstraction and fixture/mock engine. Use subprocess CLI if server unsupported; later persistent server to avoid repeated model loads, isolated loopback only. ComfyUI is optional after first provider works; no installation of two large frameworks by default.

| Profile | Model | Suggested initial settings (tune after smoke test) |
|---|---|---|
| No AI / development tests | Mock fixture provider | deterministic 512 px background, simulated events clearly labeled |
| Radeon 780M 16 GB | SD 1.5 base or commercially suitable photorealistic checkpoint | 512×512 or 512×768, batch 1, ~15–20 steps, Vulkan, quantisation if supported |
| RTX 3060 Ti 8 GB | SDXL base or licensed Lightning variant | 1024 class resolution, batch 1, low-memory mode if needed; steps/sampler per checkpoint |
| RTX 5070 Ti 12 GB | SDXL base initially | 1024 class, batch 1, ~20–30 steps for base; tune |
| Optional quality/editing | FLUX.2 Klein 4B | optimized compatible precision/backend; model-specific settings, verify actual peak memory and reference support; not initial dependency |
| Optional vision | Local lightweight VLM / segmentation | only after manual reference workflow; choose based on actual quality and hardware benchmark |

Check specific model licence and redistribution/commercial use conditions, provenance and revision before use. FLUX.2 Klein 4B base/distilled and variant terms must be verified individually; don't extrapolate 9B licensing. Models stored outside source tree. Model manifest: id, repo/revision, file hashes/sizes, accepted licence, architecture, compatible runtime/backends, capabilities (text-to-image/reference/negative prompt/ControlNet), recommended settings and memory estimate source. Download one model only when selected; show size, disk check, progress, cancel/resume, integrity check. Never auto-fallback to a different provider/model without clear indication. Mock fixtures must not be mistaken for AI outputs.

### Reference prompt catalogue

Owner will provide reference images later. Analyze each into environment, room scale, empty wall location/area, lighting direction, camera angle, lens perspective, material palette, desk/monitor setup, composition and unwanted elements. Store original references separately and editable structured prompt presets. Prefer empty-wall scene generation followed by deterministic frame insertion. Never expect exact frame count/physical dimensions from text alone. For complex layouts use wall guides or optional geometry-conditioned generation later; validate results and provide manual corrections. Generate several variations, approve only clean scenes, save as template. Do not regenerate the environment for each poster. Example prompt (not based on owner's references): `Photorealistic wide modern home office, walnut desk with ultrawide monitor, unobstructed broad warm off-white wall above desk, soft side daylight, eye-level interior photography, realistic straight wall geometry, refined minimal composition, no wall artwork or frames.` Negative prompt for supporting models: `text, watermark, duplicate monitors, bent walls, wall clutter, artwork, frames, extreme perspective`. Presets: warm workstation, dark RGB gaming, dual monitor, minimalist living room, bedroom, garage, gallery wall, cafe; support custom scenes and output crop ratios. Do not put negative prompts into unsupported models as a fake feature.

## 9. Execution checklist — one Codex request per task

Each task has a bounded scope and a gate. Use the model code and lean testing policy in section 1. Dependencies indicate ordering; do not skip a failed gate. If a task is too large for one session, split it at its acceptance checks and record child IDs in STATUS.md. Stop after the current task. All timings and numerical tolerances below are proposed targets to validate, not measured performance.

### R0 — useful no-AI single-poster editor

#### T00 — bootstrap decisions and repository (A; no dependencies)
- [ ] Read plan and AGENTS. Confirm Windows-native architecture, project location, Python/Node version candidates, packaging and data root. Inspect available tools read-only; no heavy installs or application code. Initialize Git if needed with user approval where required. Create docs/STATUS.md and brief ADRs for persistence, schema authority, rendering strategy and local security. Choose migration tooling and define tested version selection process. Record exact local hardware unknowns.
- Gate: approved architecture record; concise status and task dependencies; no Docker/AI weights, no speculative code. This is the only task requiring a broad initial plan read.

#### T01 — product design and navigation brief (D; T00)
- [ ] Use the installed `$impeccable` skill to record product context in PRODUCT.md and shape the startup, editor, library and batch surfaces in Operate mode. Document the approved direction in DESIGN.md, including semantic tokens for both themes, desktop breakpoints, canvas-first layout, keyboard focus, reusable controls and activity states. Use placeholders for reference images.
- Gate: owner can review both theme palettes, appearance behavior, editor layout, startup errors, offline workflow and activity states before application coding begins.

#### T02 — repository foundation and contracts (S; T00–T01)
- [ ] Scaffold React/Vite/TS, FastAPI/uv, pnpm lock, Python lock, lint/typecheck and local Vite proxy. Add a small API and migration smoke fixture. Versioned layout/asset/template/job/event schemas; typed API health/readiness; SQLite migrations and test database. Same-origin production build served by FastAPI, configurable data root, local security controls. No inference frameworks. Keep scheduler out of this task.
- Gate: frontend loads health endpoint, API smoke passes, migrations run on empty and existing test DB, clean locked install; app binds only loopback; typecheck/build succeeds. Record exact commands in README/STATUS.

#### T03 — UI shell and readiness skeleton (S; T02)
- [ ] Implement navigation, resizable workspace panels, the shared light/dark tokens and Appearance setting, keyboard accessibility, global activity drawer and startup state components. Use backend real core health and explicitly label unimplemented checks. Include loading, empty, error and degraded states. Apply the Impeccable design brief.
- Gate: one browser smoke covers route navigation, optional readiness failure and theme selection persisting across reload. Review both rendered themes at supported desktop widths, including keyboard focus, contrast, System reacting to Windows appearance, and explicit selections surviving restart.

#### T04 — minimum setup, diagnostics and launch (S; T02–T03)
- [ ] Implement PowerShell `setup` (Lightweight/Developer), `start`, `stop`, `doctor` and core `repair`; detect uv, Python, VC runtime if required, RAM/disk, existing graphics adapters, log/version status; expose readiness JSON to UI. Build frontend once for distribution; do not download models. PS setup usable before app launches. Safe process cleanup, config and restart handling.
- Gate: fresh Windows install (owner runs if sandbox lacks Windows), second setup is idempotent, missing optional runtime does not block core, stop leaves unrelated processes alone; non-admin path documented. Simulate missing dependency and port conflict. Do not mark Windows verified until actually run.

#### T05 — asset import and library (S; T02–T04)
- Owner-requested large-file fix: remove the 24 MiB encoded-file cap from single/folder asset imports; stream originals into immutable storage, preserve hashes/bytes and report disk exhaustion. Retain decoded-image safety limits (48 megapixels, 10,000 px per edge). No promise of unlimited resolution or portable-package sizes; stop at this T05 follow-up gate.
- [ ] Import JPEG/PNG/WebP with bounded decoded pixel/edge limits, orientation normalization, content hash, thumbnails, duplicate handling, read-only originals, approved folders. Stream file bytes without a fixed byte cap and handle exhausted disk space. Implement asset gallery and upload errors. No recursive scan of whole disk.
- Gate: import valid image, reject corrupted/oversized/path-escape input, hash duplicate correctly, preserve original bytes, recover from cancelled import; thumbnail lazy load.

#### T06 — single-slot geometry and renderer (A; T05)
- [ ] Implement planar homography and four-corner calibration with normalized points, aperture/outer frame distinction, contain and cover fitting, alpha compositing and sRGB conversion. Use focused geometry cases for corner order, invalid quads and fit calculations. Render the shared fixture through the CLI or API. Output PNG/JPEG/WebP. No AI, no shadows beyond simple deterministic layer.
- Gate: numbered grid maps to ordered corners; no stretching by default; reject invalid quad; source unchanged; deterministic repeat render on same pinned environment. Compare output against known synthetic expected coordinates (proposed <=1 px geometry error at fixed test resolution); visual review.

#### T07 — interactive single-poster editor (D; T03,T05,T06)
- [ ] React Konva canvas, background import, zoom/pan, four draggable corner handles, frame and fit controls, original artwork selection, undo/redo, autosaved draft, preview and export. Keep preview responsive and final backend math authoritative. Show calibrated vs approximate status.
- Gate: import room + poster, adjust corners, undo, reload draft and export; preview/final agree; responsive UI during render; keyboard alternatives to dragging for essential operations. Review rendered screenshots in both themes with Impeccable and verify that theme switching preserves the same preview and exported pixels for the fixture.

**R0 release gate:** demonstrate an imported empty room with a single poster export on AMD laptop without AI, Docker or internet after install. Run full tests/build; tag Git only after pass. Record cold launch time, render time and peak memory baseline. Owner validates visual result.

### R1 — reusable layouts and durable batch processing

#### T08 — multi-slot physical layout and triptych (A; T06–T07)
- [ ] Add mm-based wall plane, A-series/custom sizes, frame outer bounds, quantity, orientation, snap/alignment, obstacle and spacing validation. Build presets single, 3 independent A3, triptych and 4 A5 + 1 A3, arbitrary combo. Add grouped crop policy and slot mapping; support explicit overlap and layer order.
- Gate: 3 A3 + 30 mm gaps spans 951 mm before frame borders; mixed layout respects bounds; landscape and custom aspect sizes work; numbered continuous split artwork renders correctly with each gap policy. Validate wall calibration, collisions, rotation, undo/redo and saved round-trip.

#### T08 follow-up — reference-based galleries, grids and two-wall corners (next release)

Owner-requested next-release scope, recorded 2026-12-13. Reference catalogue, category prompts and scenario coverage: [Room template prompt pack](docs/ROOM_TEMPLATE_PROMPTS.md). This is planned work, not a claim of implemented or verified support. Complete this follow-up before the next release sign-off; T17 remains a separate inference-quality task. Execute only the requested gate below, then update status and stop.

**T08-F1 — versioned geometry and renderer** (A; existing T08/T09)

- [ ] Introduce stable plane IDs, per-plane ordered TL/TR/BR/BL calibration and dimensions, and explicit slot-to-plane assignment. Support at least two walls meeting at a corner, each with its own homography and clipping boundary. Unknown dimensions remain visibly approximate; do not infer scale or a ninety-degree physical angle from the photograph.
- [ ] Preserve legacy single-wall templates through an explicit schema version/migration path. Keep immutable revisions and pinned dependencies; opening an old template must preserve its existing geometry and output. Update canonical schemas, generated contracts, validation and portable-package handling together.
- [ ] Add explicit per-slot aperture calibration for independently tilted/leaning frames. Distinguish the inner artwork aperture from an existing outer frame; retain photographed frame thickness and contact shadows without adding a second border.
- [ ] Define deterministic scene-wide layer order, cross-plane overlaps, plane clipping, foreground masks and optional overlays. Reject degenerate, self-intersecting, out-of-bounds and near-singular quads. Keep original artwork bytes/aspect ratio, contain by default, and require an explicit choice for cropping.
- [ ] Keep independent image mappings separate from continuous split groups. Preserve existing horizontal equal-height split behavior. Define cross-corner source intervals and seam/gap policy explicitly before enabling a continuous panorama across planes; otherwise report that arrangement as unsupported. Arbitrary rotated/unequal-height split mosaics remain a documented limitation until their mapping contract and tests exist.
- Gate: synthetic numbered grids map correctly on both planes and independent leaning apertures; verify known projected coordinates against fixed fixtures (target <=1 px at the fixture resolution). Test plane boundaries, seam/gap behavior, collisions, masks and invalid input; repeated rendering is deterministic on the pinned environment. Legacy single-wall fixture output is unchanged. No AI required.

**T08-F2 — grid and collage placement controls** (D; T08-F1)

- [ ] Add grid creation with rows, columns, quantity, paper/custom sizes, orientation, frame style and horizontal/vertical gaps. Preview occupied bounds and overflow before applying. Allow independent artwork per slot or an explicitly chosen supported split group; never silently repeat or crop artwork.
- [ ] Add editable presets for single hero, independent triptych, two-row grid, six-frame gallery, A3/A4/A5 comparison and dense frameless collage. Support portrait/landscape/square mixtures, framed/unframed slots, hero-plus-surrounding prints and two-wall corner arrangements. Keep physical labels deterministic and show approximate scale when uncalibrated.
- [ ] Provide multi-select, duplicate, bulk size/frame changes, align/distribute, snap, explicit overlap/layer order and numeric keyboard placement. Collage creation accepts an ordered artwork selection with a reviewable slot assignment; changing a preset or count must expose affected assignments and allow cancellation before replacement. Preserve manual edits through undo/redo and autosave/reload.
- [ ] Expose plane selection, calibration, selected-slot plane assignment and clear plane boundaries. Make unsupported arrangements and overflow actionable in preflight. Use granular state subscriptions and bounded/lazy previews; measure responsiveness on a 24-print collage without inventing performance targets.
- [ ] Follow PRODUCT.md, DESIGN.md and Impeccable for the changed editor controls; keep artwork and background colors independent of the interface theme. Reuse existing editor/slot abstractions and avoid unrelated redesigns.
- Gate: keyboard and pointer workflows create/edit a 2×5 grid, mixed six-frame gallery, 24-print frameless collage, independent triptych, supported split panorama, leaning insert and two-wall corner collage. Verify undo/redo, assignments, rotation, spacing and overflow. Review actual renders in both themes at desktop/mobile widths and verify essential keyboard alternatives and identical preview/export geometry.

**T08-F3 — reusable templates, batch compatibility and release validation** (S; T08-F1–F2, existing T09/T12/T13)

- [ ] Save/reopen and clone immutable revisions with planes, apertures, mappings, masks, ordering and provenance intact. Portable export/import validates versions, hashes and all referenced assets; unsupported newer geometry receives a clear error without data loss.
- [ ] Extend batch compatibility/preflight to plane and aperture layouts, independent slot mappings and supported split groups. Report missing/extra artwork, incompatible templates and unsupported splits before starting; preserve existing durable cancel/retry/recovery behavior.
- [ ] Cover all reference families: wall close-up, tabletop/leaning frame, wide single print, independent trio, mixed-size gallery, regular grid, dense collage, continuous horizontal panorama, two-wall collage, foreground occlusion and calibrated size comparison. Use synthetic/licensed fixtures; reference uploads do not establish redistribution rights.
- Gate: round-trip an old single-wall template and a new two-wall template through a clean data root; compare mapping/render results, source hashes and batch vs editor output. Verify cancel/retry/restart for representative batch jobs, no overwrite of originals and no AI/model requirement. Record measured timings/memory and actual Windows validation; second-machine checks remain unverified until run.

**T08-F4 — assisted frame/poster edge detection** (A/D; T08-F1–F3; next release)

Owner-requested separate task, recorded 2026-12-13. Complete before next-release sign-off; detection remains optional and manual calibration remains available.

- [ ] Add an explicit Detect frames/posters action for imported room photos using the pinned local OpenCV runtime, bounded-resolution analysis, edge/contour or line-based quadrilateral proposals, geometry validation and duplicate suppression. No cloud service, model download, GPU requirement or diffusion. Handle one or several visible frames/posters; do not promise reliable detection of reflections, occlusion or low-contrast boundaries.
- [ ] Show proposals as unconfirmed suggestions. Let users select, dismiss, manually add and adjust four ordered corners with pointer and numeric keyboard controls, identify inner artwork aperture versus outer frame boundary, and assign the appropriate wall plane. Require explicit confirmation before creating or replacing placement geometry; rerunning detection must preserve existing placements until a reviewed change is confirmed. Support undo/redo and draft recovery without silently accepting proposals.
- [ ] Reuse validated normalized geometry, existing editor controls and immutable template revisions. Detect only visible image geometry: do not infer physical dimensions, wall angles, hidden corners or foreground masks. Preserve original room/artwork bytes and artwork aspect ratio; retain photographed frames and use confirmed inner apertures for insertion without adding a second border.
- [ ] Keep analysis off the UI thread with bounded image/pixel inputs and granular state subscriptions. Show real progress or an indeterminate state; support cancellation/retry and discard stale results when the image changes. Use the existing durable job mechanism if analysis becomes long-running; no fake confidence percentages or telemetry. Follow PRODUCT.md, DESIGN.md and Impeccable for changed controls.
- Gate: evaluate a fixed synthetic/licensed fixture set covering a clear single poster, perspective frame, multi-frame gallery, nested frame/mat edges, low contrast, reflections, partial occlusion and no valid frame. Record proposal precision/recall and corner error against annotated boundaries, plus measured Windows CPU time/memory; document misses and false positives without inventing accuracy targets. Verify manual correction/confirmation, dismissal, no-result fallback, cancel/retry, stale-result rejection, keyboard access, undo/redo, reload and confirmed template/batch round-trip. Confirm invalid quads cannot be applied, existing placements survive unconfirmed proposals, original hashes stay unchanged and preview/export use the same confirmed geometry. Review actual UI renders in both themes at desktop/mobile widths. Stop at this task gate.

**T05-F1 — drag-and-drop import with role selection** (D; existing T05/T07; next release)

Owner-requested separate task, recorded 2026-12-13. Complete before next-release sign-off; can be implemented independently of T08-F1–F4.

- [ ] Accept image files dragged from Windows Explorer onto the studio, with a clear drop-target overlay. After a drop, ask “Use as room or poster?” with explicit Room background and Poster artwork choices plus Cancel. Do not infer or silently assign the role from the filename, image content or current route. Keep the existing file-picker import as an equivalent keyboard-accessible workflow.
- [ ] For multiple files, show a reviewable list with thumbnails and per-file room/poster choices, an apply-to-all option and removal before import. Route confirmed files to the existing room/artwork asset flows. Importing multiple rooms adds them to the library; replacing the active room or assigning artwork to an occupied slot requires an explicit selection and review of affected placement. Preserve the current draft on cancellation or failed import; never silently replace backgrounds, artwork or geometry.
- [ ] Reuse existing bounded JPEG/PNG/WebP validation, content hashes, duplicate handling, orientation rules and read-only originals. Reject unsupported files, folders and dropped URLs with actionable feedback; do not recursively scan directories or fetch remote content. Prevent browser file navigation on file drops without interfering with internal canvas dragging or ordinary controls. Keep staging/previews bounded and release temporary resources on cancellation.
- [ ] Follow PRODUCT.md, DESIGN.md and Impeccable. Provide accessible dialog naming, keyboard role selection, focus trapping/restoration, visible import/error states and a usable narrow-screen file-picker flow. Reuse current import progress/cancel/retry semantics; retain valid staged choices when an individual file fails.
- Gate: verify Windows Explorer single/multiple file drops, mixed room/poster assignments, apply-to-all, cancellation, duplicate and invalid/oversized input, partial failure/retry, active-room/occupied-slot replacement review and unchanged original hashes. Verify accidental drops do not navigate away, existing canvas dragging still works, keyboard file-picker parity, focus restoration and preserved drafts on failure/cancel. Review actual renders in both themes at desktop/mobile widths; record actual Windows browser validation. Stop at this task gate.

**T16 handoff after T08-F4:** integrate the documented room-category prompts and composition choices into Scene Studio using its actual provider capabilities. Background generation remains optional; approve and calibrate once, reuse with many posters. Do not claim image conditioning, automatic masks, exact AI dimensions or unsupported negative prompts. Owner acceptance of representative mockups is required for release readiness, not for saving this plan. T05-F1 is also required before next-release sign-off.

#### T09 — template library and portable packages (SH; T08)
- [ ] Immutable template revisions, metadata, thumbnail, tags/search/duplicate; portable .mockup ZIP import/export with version, hashes and validation. Pin templates and their dependencies. Editor can reopen and clone.
- Gate: export on one clean data root/import on another, same slot mapping/output within tolerance; reject traversal, corrupted hash, unsupported version, missing asset; old version remains usable; no absolute source path leaks.

#### T10 — durable scheduler and worker lifecycle (SH; T02,T06,T09)
- [ ] Persistent jobs/items, leases, atomic claims, bounded concurrency, cancellation, pause/resume at safe item boundaries, retry/error policy, interrupted-job reconciliation, idempotent output commits, single-instance supervision. Use real renderer + mock jobs. Implement event snapshots and ordered seq handling.
- Gate: simulate hard kill between render and DB commit; restart resumes only unfinished work and reconciles output; concurrent claims cannot double process; cancel/pause/retry semantics tested; no unbounded retry or memory queue.

#### T11 — global progress and ETA (S; T10)
- [ ] WebSocket client, snapshot/reconnect and sequence handling; per-job state selectors, elapsed/ETA/throughput, indeterminate stages, background activity drawer, job detail logs, supported controls. Real mock-render measurements and timestamp units. Throttle previews/events.
- Gate: events arrive during navigation; disconnect/reconnect reconciles state; stale events ignored; progress not fabricated; ETA unknown initially and updates with samples; React Profiler verifies unrelated gallery/editor not rerendering on each tick.

#### T12 — batch mapping and preflight (S; T09–T11)
- Owner-requested density follow-up: retain the three preparation steps, expand the working area, group template/manual tools beside folder import, compact review rows and show history alongside preparation on wide desktops. Preserve batch behavior and stack at narrow widths.
- Owner-requested Utilities follow-up: integrate the nine supplied room/frame prompts as an offline catalogue with category selection, exact-text preview and clipboard copy. Keep generation and multi-plane implementation at their separate gates.
- Owner-requested follow-up: expose the existing prefix + four-digit sequence rename workflow in Batch Studio before import and in a standalone Utilities sidebar page; preview, preserve bytes/extensions, prevent overwrites and checkpoint cancellable/resumable operations. Keep the original standalone script.
- [ ] Folder import, single/multi-set mapping, CSV validation, split group handling, compatible templates only, naming rules and collision policy, estimated disk/count/time and representative preview. Persist job manifest. Lazy job items and cancellation; no cross-product of unrelated art.
- Gate: 10 compatible poster sets × 3 templates yields 30 outputs; mixed and split mapping correct; missing files/extra slots reported before start; collisions controlled; one failed item recoverable. Preview final path/names before commit.

#### T13 — high-volume rendering and export (SH; T12)
- [ ] Optimize caching of decoded backgrounds, homographies, thumbnails; bounded queues and workers, thread limits, output manifests and optional ZIP; preview/4K/export presets, disk checks, history, open output folder, error report. Measure memory and throughput; add libvips only if benchmark justifies.
- Gate: run 100 outputs then 500 on actual target hardware (synthetic assets; no costly AI); measure p50/p95, peak RAM, output disk, UI responsiveness; kill/resume test and no accidental overwrites. If disk/memory insufficient report explicitly. 4K export works for supported size, upscaled source labeled; no claim of native 4K AI detail.

**R1 release gate:** owner and friend can run template-only workflow on independent Windows installations; export a template from one and import on the other. Batch results survive interruption. All four core layout types tested. No model download required. Use this version for real work while R2 is developed.

### R2 — local AI scene generation

#### T14 — native runtime and hardware manager (SH; T04,T10)
- [ ] Add Auto/AMD/NVIDIA profile, pinned runtime/model manifests, optional downloads and repair, disk preflight, verified hash, native GPU adapter selection, runtime smoke test, NVML/DXGI/Vulkan/driver detection where feasible, system telemetry and benchmark. On missing driver show manual guidance. Never mislabel shared memory as dedicated. Mock inference remains available.
- Gate: UI/PS identify actual device and backend, display installed/missing/incompatible, correct fallback and skip; re-run setup without re-download; interrupted download resume; unknown telemetry handled; NVIDIA Blackwell support verified in selected runtime. Real Windows tests required; no silent CPU fallback.

#### T15 — inference adapter and SD 1.5 development (SH; T10,T11,T14)
- [ ] Define provider interface: capabilities, check, prepare, generate, cancel, unload, progress, result. Implement deterministic mock provider first if not done, then pinned native sd.cpp CLI/server with argument validation and logs. SD 1.5 model on AMD, 512 class, batch 1. Track stages including loading/encoding. Isolate engine crash; model downloads opt-in.
- Gate: mock contract tests; real 1-image generation on Radeon 780M or explicit failed diagnosis and fixture fallback; worker failure/cancel handled; original artwork never supplied to generative model by default; benchmark cold/warm. No FLUX or PyTorch required.

#### T16 — scene studio and reference prompts (D; T15)
- [ ] Scene presets for desk/single/dual/ultrawide, gaming, gallery, living room, garage, bedroom; reference image import, manually editable structured analysis and prompts, variants/seeds, capability-aware controls, preview, approve/reject and save template. Use owner-supplied samples when available. No automatic reference analysis model yet; record reference usage and licence. Connect to layout calibration and save approved environment.
- Gate: generate/preview via mock and real provider where ready; create a reusable background and render multi-slot posters without AI rerun; clear prompt/model provenance; seed repeatability not guaranteed across engines; UI accessibility and screenshots audited.

Owner reference follow-up: [room prompt pack and scenario requirements](docs/ROOM_TEMPLATE_PROMPTS.md) covers the 28 supplied examples. T16 preset integration and T08 geometry/editor additions require their own implementation gates; corner galleries need separate wall planes, and current split groups are horizontal equal-height rows.

#### T17 — NVIDIA quality profiles (SH; T15,T16)
- [ ] Validate SDXL on RTX 3060 Ti and RTX 5070 Ti, optional licensed Lightning checkpoint with model-specific sampler/steps, model unload/reuse; monitor VRAM/system RAM. Add FLUX.2 Klein 4B only if separate smoke test proves compatible build, licence and memory. Record settings, generation resolution, time, quality review and failure modes per device. No assumption that 12 GB fits all precisions.
- Gate: one approved usable desk/wall background per tested NVIDIA machine; documented model hash, engine revision, driver, cold/warm latency, memory and settings; graceful OOM recovery; template portable to AMD laptop. If friend hardware unavailable mark blocked, not passed. Optional FLUX failure does not block SDXL release.

#### T18 — release hardening, updates and user guide (S; T13–T17)
- Owner-requested focused follow-up: root `update.ps1` combines clean-checkout/upstream validation, fast-forward pull, Developer repair and launch with existing data/port options. This gate covers the source-checkout command only; bundle updates, database backup/rollback, benchmarks and full release hardening remain separate T18 work.
- [ ] Complete PowerShell update/repair/benchmark, preserve data and config, back up DB, rollback compatible application/runtime versions; prebuilt frontend release bundle without models/compiler. Test offline mode, clean setup, diagnostics, duplicate instance, restart, permission failure, missing optional assets, malicious archive/path inputs. Review Impeccable polish/audit/harden (as supported) once across core surfaces.
- Gate: owner/friend fresh-install checklist, reproducible lockfiles and runtime manifests, all acceptance tests pass or blockers documented; instructions for setup, template export/import, batch resume and troubleshooting. Tag release R2 only after required hardware smoke tests.

### R3 — optional improvements (do not start until R2 or explicit reprioritisation)

| ID | Model | Task / acceptance gate |
|---|---|---|
| T19 | A | Foreground masks, contact shadows, glass/matte reflections and light layers; compare approved reference outputs and original colour fidelity; manual override. |
| T20 | A | Geometry-conditioned generation / ControlNet or optional Blender scene builder; validate dimensions and wall perspective against synthetic 3D geometry, no reliance on prompt accuracy. |
| T21 | SH | Optional VLM for reference analysis and segmentation for frame/wall proposals; benchmark on actual GPU, user must confirm suggestions; no required model. |
| T22 | SH | Upscaling and tiled render/export, measured memory ceiling and source-quality labels; compare output to baseline. |
| T23 | SH | Native C++/Rust optimization spike only for proven bottleneck (e.g., decode/composite/asset indexing); benchmark before/after, preserve output correctness, avoid costly data copies across FFI; revert if no meaningful benefit. |
| T24 | D | Tauri desktop packaging and Rust process supervisor; native dialogs, tray, notifications, same React UI; install/update/uninstall on clean Windows; keep browser mode. |
| T25 | S | Optional ComfyUI adapter or folder watch after user demand; same provider/job contracts, isolated dependencies; bounded watch queue and duplicate prevention. |

Remote workers, PSD import, motion mockups and real-time 3D are separate future proposals, not committed features. No distributed service until justified by local workflow usage.

## 10. Quality gates and measurement checklist

| Area | Required evidence |
|---|---|
| Fidelity | Synthetic colour/grid fixture, no source overwrite, fit/crop explicit, aspect/orientation, no invented size claims |
| Geometry | Quad validation, rotated bounds, mixed slots, split continuity, mask layering, preview/export consistency |
| Reliability | DB migration, crash/restart, partial writes, cancel/retry, failed item recovery, clean setup/repair |
| Security | Loopback/session and Origin checks, path/ZIP limits, safe process arguments, verified runtime manifests, no secrets in logs |
| UI | Rendered light/dark review, System and persisted override, keyboard and focus, readable contrast, startup missing-state, error handling, no fake telemetry/ETA, no unrelated rerenders on progress |
| Portability | Transfer .mockup between two data roots/devices, no absolute paths or model weights, offline template rendering |
| Performance | 100/500 batch baseline, 512/1024 generation cold/warm, 4K export peak RAM, CPU/GPU and disk telemetry where reliable, UI responsiveness |
| Models | Runtime/model versions and hashes, supported backend and license, actual per-machine smoke test, OOM recovery |

Benchmark results schema: date, CPU/GPU/driver/RAM, backend/runtime/model, preset/size/steps, worker count, cold/warm, duration p50/p95, peak process RAM, GPU memory if reliable, output bytes, success/failure. Keep synthetic benchmark assets in repo; results can be small JSON files or markdown summary. Measure before optimizing and compare same fixture/settings. No fabricated performance claims. Optional initial targets to validate: smooth editor interactions at 60 Hz on ordinary preview, event display within ~1 s of receipt, no material UI freezes while batch runs, bounded memory as item count grows. Adjust only after owner review of measured baseline. Full test suite at each milestone; focused tests per task. Run Windows-specific commands on Windows; mark unavailable checks honestly.

## 11. Decisions, risks and owner checkpoints

- **No Docker:** explicit owner decision. Trade-off: more native version/driver handling, addressed by locked env and PowerShell diagnostics.
- **No required AI for editing/rendering:** deliberate architecture decision. This is the fastest path to real business value and lower development cost.
- **Python orchestrates; native libraries compute:** choose C++/Rust only after profiling. libvips, Blender, ComfyUI and Tauri optional/deferred; this avoids duplicate runtime stacks and Windows setup complexity.
- **Physical scale:** exact real-world size requires trusted wall calibration or controlled 3D geometry; AI background alone cannot establish this. Manual mapping and review are initial solution.
- **Hardware and runtime:** friend RAM/TGP, AMD driver/available shared memory, exact releases and model support unknown. Do not download every model; validate small model first.
- **Reference images:** pending owner upload. No reference-derived prompts or art direction are final. Initial examples are placeholders.
- **Commercial use:** verify model/checkpoint and input/reference rights, including redistribution of weights or background assets. Do not treat a generated image as automatically free of third-party rights.
- **Memory/storage:** no measured timings or minimum disk guarantee yet; display downloads/output estimate with headroom and allow external data drive.
- **Codex:** actual model picker and usage limits not inspected; names in section 1 are recommendations conditional on availability. No guarantee of token savings; small scopes, pinned contracts and checkpoint files reduce repeated context.

Owner checkpoints: after T01 design review; after R0 test actual poster and background; after T08 approve layout behavior; after R1 try batch on both installations; after T16 supply/approve reference prompt catalogue; after T17 review GPU quality vs performance; after R2 decide optional features. Codex should not implement beyond task scope or silently change major architecture.

## 12. Sources and verification pointers

Consult these when implementing the relevant task; pin actual versions in manifests, not in this planning document. Official public model selection and Impeccable/Codex documentation were checked for planning; no runtime compatibility or model benchmark has been executed here.

- OpenAI model selection: https://developers.openai.com/api/docs/guides/model-selection
- Codex project/context workflow: https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-with-codex
- Codex execution plans: https://developers.openai.com/cookbook/articles/codex_exec_plans
- Impeccable official repository and harness docs: https://github.com/pbakaus/impeccable ; https://github.com/pbakaus/impeccable/blob/main/docs/HARNESSES.md
- Stable Diffusion.cpp (builds, supported models, API): https://github.com/leejet/stable-diffusion.cpp ; https://github.com/leejet/stable-diffusion.cpp/tree/master/examples/server
- uv: https://docs.astral.sh/uv/
- OpenCV: https://docs.opencv.org/ ; libvips: https://www.libvips.org/
- ComfyUI optional: https://docs.comfy.org/ ; Tauri optional: https://v2.tauri.app/

**Start with T00. Do not run T01 or implementation automatically.**
