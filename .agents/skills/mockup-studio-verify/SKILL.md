---
name: mockup-studio-verify
description: >-
  Run targeted Windows PowerShell 5.1 verification for Mockup Studio: pytest, ruff,
  TypeScript/ESLint/Vite build, contract regeneration, and isolated Microsoft Edge
  Playwright smoke tests. Use when verifying edits or regenerating API/schema contracts.
---

# Mockup Studio Verification (Windows PowerShell 5.1)

Do not chain commands with `&&` or `||`; use `;` and check `$LASTEXITCODE`.

## 1. Environment Setup (Reuse Installed Toolchain)

```powershell
$dataRoot = Join-Path $env:LOCALAPPDATA 'MockupStudio\data'
$python = Join-Path $dataRoot 'runtime\venv\Scripts\python.exe'
$node = Join-Path $dataRoot 'runtime\tools\node\node-v24.24.0-win-x64'
$pnpm = Join-Path $dataRoot 'runtime\tools\pnpm\node_modules\.bin\pnpm.cmd'
$env:PATH = "$node;$env:PATH"
```

If `$dataRoot` is not initialized yet, fall back to `.venv\Scripts\python.exe` or run `.\scripts\setup.ps1` only if requested/required.

## 2. Targeted Checks (Run Only Relevant Scope)

- **Python tests (targeted):**
  `& $python -m pytest -q tests/test_<area>.py`
- **Python lint (scoped to touched files):**
  `& $python -m ruff check backend/mockup_studio/<file>.py tests/test_<area>.py`
- **Frontend lint + typecheck + build (also required before Edge tests serving `apps/web/dist`):**
  `& $pnpm --dir apps/web lint; if ($LASTEXITCODE -eq 0) { & $pnpm --dir apps/web build }`
- **Whitespace / diff check:**
  `git diff --check`

## 3. Regenerate Contracts (After API / Schema Changes)

```powershell
$env:PYTHONPATH = Join-Path $PWD 'backend'
& $python -m mockup_studio.export_contracts; if ($LASTEXITCODE -ne 0) { throw "export_contracts failed" }
& $pnpm --dir apps/web contracts
```

## 4. Isolated Edge Playwright Smoke Test

Always use a temporary `-DataRoot` and a non-default `-Port` (e.g. `8766`) so the user's running Studio and draft are untouched. Build `apps/web` first so FastAPI serves updated `dist/`.

```powershell
$testRoot = Join-Path $env:TEMP ('MockupStudio-smoke-' + [Guid]::NewGuid().ToString('N'))
.\scripts\setup.ps1 -DataRoot $testRoot
try {
    $launch = .\scripts\start.ps1 -DataRoot $testRoot -Port 8766 -NoBrowser -PassThru
    $env:MOCKUP_SMOKE_URL = $launch.Url
    & $pnpm --dir apps/web exec playwright test tests/<spec>.spec.ts --reporter=list
} finally {
    Remove-Item Env:MOCKUP_SMOKE_URL -ErrorAction SilentlyContinue
    .\scripts\stop.ps1 -DataRoot $testRoot
}
```

### Known Windows Sandbox / Isolation Caveats

- Edge headless launch (`playwright`) and MSYS git subprocesses (`test_update_script.py`) may fail under restricted Windows isolation (e.g. Crashpad pipe failure). Report honestly as unverified if blocked by sandbox isolation, or run outside isolation if permitted.
- `tests/test_templates.py` currently has 2 pre-existing failures when asserting an empty library because `assets.py` seeds 4 default rooms (`STATUS.md`).
