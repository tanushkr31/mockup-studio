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

To update and reopen Studio, run one command from the checkout:

```powershell
.\update.ps1
```

This checks for local changes, pulls the current branch's upstream with fast-forward only, stops Studio, syncs locked dependencies, rebuilds the interface and launches it again. Internet access is required to pull updates and any missing dependencies. It stops on errors; after a repair failure, fix the reported issue and rerun the command. Your selected data folder is reused. Pass the same `-DataRoot` and `-Port` you normally use, if customized; `-NoBrowser` is also supported. Commit or move local changes before updating. This command is for Git source checkouts; ZIP installations still use replacement bundles. Existing checkouts need one initial `git pull` to receive `update.ps1`.

### From a prebuilt Windows bundle

For the **Windows offline ZIP**, extract the entire archive and double-click **Mockup Studio.cmd** inside the MockupStudio folder. This edition includes Python, the CPU renderer and the built interface. It runs without a model download or developer tools. Close the previous Studio session with its stop script before switching builds. Your library and queue live in the selected data folder.

If you have a prebuilt Windows ZIP, extract it and open PowerShell in the extracted `MockupStudio` folder. The Lightweight profile uses the bundled interface and provisions the Python runtime and dependencies.

```powershell
.\scripts\setup.ps1 -Profile Lightweight
.\scripts\start.ps1
```

The launcher opens your browser at `http://127.0.0.1:8765` with a session token. For an installed bundle, use `start.ps1` on later runs. From either install, use `.\scripts\stop.ps1` to shut down the service.

While the service is running, plain Studio bookmarks and existing tabs reconnect automatically, including after a service restart. Launcher links also work in the same tab. Session renewal is restricted to the local Studio origin; API and WebSocket requests still require the current launch token.

## Data and troubleshooting

- The default data folder is `%LOCALAPPDATA%\MockupStudio\data`. For a different location, pass the same `-DataRoot` to `run.ps1` and any scripts you call directly.
- If port 8765 is busy, run `.\run.ps1 -Port 8766` from source or `.\scripts\start.ps1 -Port 8766` from the bundle.
- Run `.\scripts\doctor.ps1 -Json` to check the Python runtime, renderer imports, Visual C++ x64 runtime, web build and log path. If the app fails to start, check `logs\studio-error.log` under your data folder.
- To repair the installation, run `.\scripts\repair.ps1 -Profile Developer` from source or `.\scripts\repair.ps1 -Profile Lightweight` from the bundle. Repair stops the local service and reruns setup. Start the app again when setup finishes.

## Make a mockup

PNG, JPEG and WebP imports have no fixed file-byte limit, including folder imports. Originals are preserved byte for byte and streamed to disk. Images must still fit the renderer's decoded-image limits: 48 megapixels and 10,000 pixels per edge. Large files need sufficient space on both the temporary and Studio data drives; free space and retry if an import reports a full disk. Portable `.mockup` packages retain their separate 128 MiB limit.

1. Import a room photo and a poster, or choose **Try a sample** in the empty editor.
2. Drag the four numbered corners or edit their coordinates under **Corner positions**. For a measured layout, use the **Placement** panel to calibrate the wall and choose a preset such as a triptych.
3. Choose a fit and frame, select PNG, JPEG or WebP, and click **Export**. The editor saves the draft locally.
4. Use **Save template** to keep the layout. Open **Templates** to reopen a saved revision or import and export a `.mockup` package. Use **Assets** to reuse imported images.

## Generate multiple mockups from an imported template

In **Batch Studio**, the **Artwork** step lets you choose a saved template and select **Add folder of images**. Studio prepares one output for each PNG, JPEG or WebP, named after its source file. Each output uses its image in every artwork slot of the selected template. Select **Review outputs** to search and remove outputs, then **Continue to export**. Choose the format and output size, select **Check outputs** to review the first preview and destination, then select **Queue batch**.

To rename a collection first, open **Utilities → Rename files**, or expand **Rename source files before importing** in Batch Studio. Enter an absolute local folder path and prefix, then select **Preview names**. Like `scripts/rename-files.ps1`, files are sorted by name and become `TRAVEL0001.jpg`, `TRAVEL0002.png`, etc., retaining extensions and file bytes. All direct files, including hidden files, are included; subfolders are skipped. Review the table and select **Rename files** to apply in place. Existing destinations and changed sources stop the operation without overwriting them. Cancel stops after the current group (up to 25 files); completed renames remain. Resume or retry processes the remainder, including after relaunch with the same data folder. The tool handles up to 2,000 files and excludes network paths, links/junctions and Studio's app/data folders. Import the folder after renaming; already prepared outputs keep their names. The original PowerShell script remains available independently.

For sets with different images in different slots, open **Add an individual output** in the Artwork step, choose artwork for each slot or split group and select **Add output**.

Activity shows completed counts, measured render time and available controls. Pause and cancel take effect at item boundaries. Relaunch with the same data folder to continue interrupted work. A failed job retains completed images. Resolve the recorded problem and select **Retry**. **Open output folder** takes you to every generated image. **Download ZIP** includes the completed files and a manifest.

For a manual series in the editor, follow the steps below.

1. Open **Templates**, click **Import package**, and select your `.mockup` file. If it is already in the library, use the existing entry.
2. Find the imported template and click **Open in editor** to load its room and poster placement.
3. Swap in the artwork for the first mockup. For a single poster, use **Replace poster** (or **Import poster** if the template has no artwork). For a wall layout, import images from **Assets** using **Import image**, return to the editor, and choose each image under **Placement** using **Slot artwork** for individual frames or **Group artwork** for a split design such as a triptych.
4. Check the canvas, choose PNG, JPEG, or WebP under **Export format**, and click **Export**. Save each download with a distinct name so you can tell the results apart.
5. Repeat steps 3–4 for each artwork or artwork set. The saved template stays available in **Templates** while you edit the draft.

Four owner-supplied Scandinavian room photos are bundled in `fixtures/rooms` and appear automatically in **Assets**. Choose **Use as room** to select one. Original PNG bytes are preserved. Embedded posters and size labels remain part of each photo; frame placement requires manual calibration.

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

## Scene Studio and finishing layers

Scene Studio includes an offline illustrated fixture for trying scene approval and template creation. Pick a preset, edit the prompt, choose a seed and generate variants. Save an approved variant as a template, then map your artwork in Layout Designer. A visual reference can be imported and recorded with licence notes. The native generator receives the text prompt.

For optional native generation, open **System Centre**, select **Stable Diffusion 1.5** (512 px) or **SDXL** (1024 px), then select **Install**. Review the download size, destination and model licence before selecting **Download & install**. Installation continues if you navigate away; return here for progress, cancellation or **Review & resume** after interruption. Downloads use the pinned manifest and SHA-256 verification. Existing files are preserved; a checksum mismatch requires moving the affected file aside before retrying. Select **Use in Scene Studio** when files are present. Actual model inference on the target GPUs remains unverified.

System Centre groups graphics adapters, dedicated/shared memory status, live free storage and the last collected Windows diagnostic report. Unmeasured memory and compatibility stay labelled. Expand **Diagnostics & troubleshooting** for the report command and log folder. You can also install from PowerShell with `.\scripts\install-scene.ps1 -Model sd15` or `sdxl`, supplying the same `-DataRoot` as Studio.

Under **Placement → Finishing layers**, select a room-sized grayscale foreground mask or a transparent reflection or lighting overlay. White mask pixels restore the original foreground. Choose overlay opacity and contact shadows, then save a new template revision to share those settings.
