# Mockup Studio — agent instructions

- This is a Windows-native, local-only, independent poster mockup studio. No Docker/WSL, Z3RO integration, required cloud or hosted services.
- Execute only the requested task ID from `IMPLEMENTATION_PLAN.md`; read its relevant section and `docs/STATUS.md` if present. On initial T00 read the complete plan once. Do not implement next tasks automatically.
- Stack: React/TypeScript/Vite, FastAPI/Python managed with uv, SQLite, OpenCV/Pillow, optional native sd.cpp GPU worker. C++/Rust only when a measured bottleneck justifies custom code. Keep AI optional for layout/template/batch workflows.
- Preserve artwork bytes and aspect ratio. Never use diffusion to replace original poster artwork. Use explicit fitting, geometry/calibration, immutable template versions and deterministic rendering.
- For visual work use installed `$impeccable` skill as applicable, follow PRODUCT.md and DESIGN.md, verify rendered UI and accessibility. Do not redesign unrelated surfaces.
- Long-running tasks require durable state, supported cancel/retry semantics, measured progress and ETA or indeterminate state; no fake telemetry. Use granular React state subscriptions.
- Bind local services to loopback; validate paths, archives, input sizes, model/runtime provenance and process arguments. Do not silently install drivers, elevate, download heavy models, overwrite originals or expose the app to the network. Ask for approval when required.
- Pin dependencies and runtime/model manifests; avoid unnecessary dependencies and duplicated native frameworks. Keep models/assets/outputs out of Git. Benchmark before claiming performance.
- Make focused changes, reuse existing abstractions, run targeted tests and report actual results. No full repository dumps, repeated broad scans, long logs or speculative refactors. If Windows/GPU validation unavailable, mark it unverified.
- Before stopping, update `docs/STATUS.md` (short): completed task ID, files/decision references, tests run/results, blockers, next suggested ID. Keep architecture in the plan, not duplicated in status. Final response: concise changed files, verification, remaining blockers. Stop at task gate.
