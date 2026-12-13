# Antigravity Workspace Guide — Mockup Studio

Follow `AGENTS.md` first. Use these project rules to minimize context and token usage:

1. **Read the map first, not the whole repo.** Start task work by reading `docs/STATUS.md` and `docs/CODEBASE_MAP.md`. Only read `IMPLEMENTATION_PLAN.md` at the exact line range for your requested task ID (indexed in `docs/CODEBASE_MAP.md`).
2. **Never read large/generated files in full.** Use targeted search (`rg`/`Select-String`) and line-ranged `read_file` on:
   - `IMPLEMENTATION_PLAN.md` (~63 KB)
   - `schemas/openapi.json` (~138 KB, generated)
   - `apps/web/src/contracts/api.ts` (~71 KB, generated)
   - `apps/web/src/studio.css` (~43 KB)
   - `docs/STATUS_ARCHIVE.md` (~40 KB)
   - `.impeccable/design-full.md` (~12 KB; read `DESIGN.md` and `.impeccable/surfaces/*.md` first)
3. **Never scan dependency or output folders.** Exclude `node_modules`, `.venv`, `dist`, `playwright-report`, `test-results`, `__pycache__` in any `Get-ChildItem` or search.
4. **Use project skills on demand:**
   - `.agents/skills/mockup-studio-task/SKILL.md` for implementing a plan task gate.
   - `.agents/skills/mockup-studio-verify/SKILL.md` for running PowerShell checks, contract regeneration, or Edge Playwright tests.
5. **Windows PowerShell 5.1:** Use `;` (never `&&`/`||`), check `$LASTEXITCODE`, and keep `docs/STATUS.md` under ~3 KB by archiving older entries to `docs/STATUS_ARCHIVE.md`.
