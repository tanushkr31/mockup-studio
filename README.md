# Mockup Studio

A local poster mockup studio for Windows 11 x64. Place original artwork into a room photo, arrange single posters or multi-frame layouts, and export PNG, JPEG or WebP. Save layouts as reusable templates and share them as `.mockup` packages.

## Install and run on Windows

Use a regular PowerShell window on Windows 11 x64. Setup installs pinned dependencies for the current user and needs internet access on the first run. Once installed, the editor runs offline using CPU rendering.

### From the GitHub source checkout

Install Git if needed, then run the following in the folder where you want the checkout. If you already cloned the repo, run `.\run.ps1` from its root.

```powershell
git clone https://github.com/tanushkr31/mockup-studio.git
Set-Location mockup-studio
.\run.ps1
```

On first launch, `run.ps1` provisions uv 0.13.14, CPython 3.12.16, Node.js 24.24.0 and pnpm 11.25.0, installs the locked dependencies, builds the interface, and opens Mockup Studio in your browser. Use the same command on later runs. If PowerShell blocks local scripts, run `powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\run.ps1` for that launch.

After pulling updates, run `.\scripts\repair.ps1 -Profile Developer` to stop the app, sync dependencies, and rebuild. Then run `.\run.ps1` again.

### From a prebuilt Windows bundle

If you have a prebuilt Windows ZIP, extract it and open PowerShell in the extracted `MockupStudio` folder. The Lightweight profile uses the bundled interface and provisions the Python runtime and dependencies.

```powershell
.\scripts\setup.ps1 -Profile Lightweight
.\scripts\start.ps1
```

The launcher opens your browser at `http://127.0.0.1:8765` with a session token. For an installed bundle, use `start.ps1` on later runs. From either install, use `.\scripts\stop.ps1` to shut down the service.

## Data and troubleshooting

- The default data folder is `%LOCALAPPDATA%\MockupStudio\data`. For a different location, pass the same `-DataRoot` to `run.ps1` and any scripts you call directly.
- If port 8765 is busy, run `.\run.ps1 -Port 8766` from source or `.\scripts\start.ps1 -Port 8766` from the bundle.
- Run `.\scripts\doctor.ps1 -Json` to check the Python runtime, renderer imports, Visual C++ x64 runtime, web build and log path. If the app fails to start, check `logs\studio-error.log` under your data folder.
- To repair the installation, run `.\scripts\repair.ps1 -Profile Developer` from source or `.\scripts\repair.ps1 -Profile Lightweight` from the bundle. Repair stops the local service and reruns setup. Start the app again when setup finishes.

## Make a mockup

1. Import a room photo and a poster, or choose **Try a sample** in the empty editor.
2. Drag the four numbered corners or edit their coordinates under **Corner positions**. For a measured layout, use the **Placement** panel to calibrate the wall and choose a preset such as a triptych.
3. Choose a fit and frame, select PNG, JPEG or WebP, and click **Export**. The editor saves the draft locally.
4. Use **Save template** to keep the layout. Open **Templates** to reopen a saved revision or import and export a `.mockup` package. Use **Assets** to reuse imported images.

## Generate multiple mockups from an imported template

Automatic batch rendering is planned for T12–T13. In the current version, export each artwork or artwork set from the same template.

1. Open **Templates**, click **Import package**, and select your `.mockup` file. If it is already in the library, use the existing entry.
2. Find the imported template and click **Open in editor** to load its room and poster placement.
3. Swap in the artwork for the first mockup. For a single poster, use **Replace poster** (or **Import poster** if the template has no artwork). For a wall layout, import images from **Assets** using **Import image**, return to the editor, and choose each image under **Placement** using **Slot artwork** for individual frames or **Group artwork** for a split design such as a triptych.
4. Check the canvas, choose PNG, JPEG, or WebP under **Export format**, and click **Export**. Save each download with a distinct name so you can tell the results apart.
5. Repeat steps 3–4 for each artwork or artwork set. The saved template stays available in **Templates** while you edit the draft.

AI scene generation is also planned.

## Development checks

Run these commands from the source checkout after Developer setup. Set `$dataRoot` to match the location you used for setup. The tools are installed under that folder.

```powershell
$dataRoot = Join-Path $env:LOCALAPPDATA 'MockupStudio\data'
$python = Join-Path $dataRoot 'runtime\venv\Scripts\python.exe'
$node = Join-Path $dataRoot 'runtime\tools\node\node-v24.24.0-win-x64'
$pnpm = Join-Path $dataRoot 'runtime\tools\pnpm\node_modules\.bin\pnpm.cmd'
$env:PATH = "$node;$env:PATH"

& $python -m pytest -q
& $python -m ruff check backend tests
& $pnpm --dir apps/web lint
& $pnpm --dir apps/web build
```

To regenerate TypeScript contracts after changing the API or schemas, run the following in the same PowerShell session.

```powershell
$env:PYTHONPATH = Join-Path $PWD 'backend'
& $python -m mockup_studio.export_contracts
& $pnpm --dir apps/web contracts
```

The browser smoke tests use Microsoft Edge. Run each spec on a fresh data root because the tests exercise the saved draft. This example runs the editor smoke test on a separate port.

```powershell
$testRoot = Join-Path $env:TEMP ('MockupStudio-smoke-' + [Guid]::NewGuid().ToString('N'))
.\scripts\setup.ps1 -DataRoot $testRoot
try {
    $launch = .\scripts\start.ps1 -DataRoot $testRoot -Port 8766 -NoBrowser -PassThru
    $env:MOCKUP_SMOKE_URL = $launch.Url
    & $pnpm --dir apps/web exec playwright test tests/studio.spec.ts
} finally {
    Remove-Item Env:MOCKUP_SMOKE_URL -ErrorAction SilentlyContinue
    .\scripts\stop.ps1 -DataRoot $testRoot
}
```
