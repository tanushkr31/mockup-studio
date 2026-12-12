# ADR 0003 — Deterministic CPU rendering

Accepted for R0 · 2026-12-12

Use Pillow for decoding, orientation and color handling, and OpenCV for planar mapping and compositing. Keep the original artwork bytes. Default to contain fitting, with any crop or stretch selected explicitly. Use normalized, ordered wall corners, a consistent aperture and frame model, and explicit layer order. The backend renderer defines final pixels and produces reference previews. The interactive canvas consumes the same geometry and fit inputs.

Start with one bounded CPU render worker on Windows. Use an imported room background for core preview and export. Optional native inference supplies reusable backgrounds in R2 and leaves the render path independent of GPU and model availability.

T06 checks corner ordering, invalid geometry, fitting and repeatability using a numbered synthetic fixture. T07 verifies editor preview and export agreement. T13 measures throughput and memory before adding native dependencies or increasing concurrency.
