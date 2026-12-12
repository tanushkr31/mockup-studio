# Mockup Studio

A Windows 11 x64 studio for placing original poster artwork into a room and exporting PNG, JPEG or WebP mockups.

## Install and open

From a downloaded Windows bundle, open PowerShell in the extracted folder and run:

```powershell
.\scripts\setup.ps1
.\scripts\start.ps1
```

From the source checkout, use `.\scripts\setup.ps1 -Profile Developer` for the first build. Setup provisions the pinned user-level tools and dependencies. The Lightweight profile uses the prebuilt interface and does not install Node. Once set up, the editor and sample run offline. The default data location is `%LOCALAPPDATA%\MockupStudio\data`. Pass the same `-DataRoot` to setup, start, stop, doctor and repair to use a different location.

Use `.\scripts\stop.ps1` to stop and `.\scripts\doctor.ps1 -Json` to inspect readiness, Windows hardware, and the log path. Repair reruns setup for the selected profile. If the default port is occupied, start with `-Port 8766`. No administrator privileges are required for normal setup. Windows may require its standard VC++ x64 runtime for OpenCV. Doctor reports the installed version and checks that the renderer imports.

## Make a mockup

1. Import a room and a poster, or choose **Try a sample** in the empty editor.
2. Drag the four numbered corner handles. The **Corner positions** fields offer the same edits from the keyboard. Add measured outer slot dimensions in **Slot calibration** when available.
3. Choose fit and frame. The editor saves changes locally. Choose an export format and use the header’s **Export** button.
4. Open **Assets** to reuse an imported room or poster. Use **Appearance** to follow Windows or select Light or Dark.

Templates and batch jobs are scheduled for the next release. Optional scene generation is a later release.

## Development checks

Use the Python, Node and pnpm provisioned by Developer setup. Run these checks from the project root.

```powershell
uv sync --locked
uv run pytest -q
uv run ruff check backend tests
pnpm --dir apps/web install --frozen-lockfile
pnpm --dir apps/web lint
pnpm --dir apps/web build
```

To refresh generated contracts after editing the API or JSON Schemas, set `$env:PYTHONPATH = "$PWD/backend"` and run `uv run python -m mockup_studio.export_contracts`, then `pnpm --dir apps/web contracts`.

The interactive smoke test uses installed Microsoft Edge and a disposable **test** data root. Run the setup once for a fresh test folder, start the test service with `-NoBrowser -PassThru`, assign the returned `Url` to `$env:MOCKUP_SMOKE_URL`, then run `pnpm --dir apps/web exec playwright test`. Stop the service with the same test data root when done.
