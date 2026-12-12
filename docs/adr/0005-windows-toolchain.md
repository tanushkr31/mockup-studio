# ADR 0005 — Windows packaging and version selection

Accepted for R0 · 2026-12-12

Build for Windows 11 x64. Use PowerShell for user-level setup and launch. Ship a release bundle with the prebuilt React UI served by FastAPI and provision the pinned Python runtime through setup. Keep Node and pnpm in the developer toolchain. The installed core workflow must relaunch offline. GPU inference remains opt-in. Desktop wrapping is deferred to T24.

Start T02 with CPython 3.12 x64 managed by uv and Node.js 24 LTS for development. Select the exact patches and pnpm/uv versions against the chosen dependency releases. Check Windows x64 wheels for FastAPI dependencies, SQLAlchemy, OpenCV and Pillow. Confirm the chosen Vite release supports the Node patch. [Python support schedule](https://devguide.python.org/versions/) · [uv Python version management](https://docs.astral.sh/uv/concepts/python-versions/) · [Node.js releases](https://nodejs.org/en/about/previous-releases) · [Vite prerequisites](https://vite.dev/guide/#scaffolding-your-first-vite-project)

Once a clean Windows install, build, API smoke, and migration smoke pass, record exact versions in the project version files, lockfiles and setup manifests as applicable. Record the commands and machine used in status. T04 validates the prebuilt bundle on Windows with a fresh profile and offline relaunch. T14 selects and verifies inference runtime versions separately on the target hardware.
