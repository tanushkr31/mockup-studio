param([ValidateSet('Lightweight','Developer')][string] $Profile = 'Lightweight',
      [string] $DataRoot)
. "$PSScriptRoot/common.ps1"
if ($env:OS -ne 'Windows_NT' -or $env:PROCESSOR_ARCHITECTURE -ne 'AMD64' -or
    [Environment]::OSVersion.Version.Build -lt 22000) {
    throw 'This build requires Windows 11 x64.'
}
$root = Get-StudioRoot $DataRoot
$tools = Join-Path $root 'runtime/tools'
if ($Profile -eq 'Lightweight' -and !(Test-Path -LiteralPath (Join-Path $StudioRepo 'apps/web/dist/index.html'))) {
    throw 'Use a bundle with the prebuilt UI or run setup.ps1 -Profile Developer from source.'
}
$uvFolder = Join-Path $tools 'uv'
$uv = Join-Path $uvFolder 'uv.exe'
if (!(Test-Path -LiteralPath $uv)) {
    Expand-StudioTool 'https://github.com/astral-sh/uv/releases/download/0.13.14/uv-x86_64-pc-windows-msvc.zip' '6590eab7ee7abf178b34ac8213e3b9ecff61c79c04a4f84cc381481cd0269113' $uvFolder
}
$env:UV_PROJECT_ENVIRONMENT = Join-Path $root 'runtime/venv'
$env:UV_PYTHON_INSTALL_DIR = Join-Path $root 'runtime/python'
$env:UV_PYTHON_BIN_DIR = Join-Path $root 'runtime/bin'
$env:UV_CACHE_DIR = Join-Path $root 'cache/uv'
$pythonArgs = @('sync', '--project', $StudioRepo, '--locked', '--managed-python', '--python', '3.12.16')
if ($Profile -eq 'Lightweight') { $pythonArgs += '--no-dev' }
& $uv @pythonArgs
if ($LASTEXITCODE -ne 0) { throw 'Could not provision the locked Python environment.' }
if ($Profile -eq 'Developer') {
    $nodeFolder = Join-Path $tools 'node'
    $node = Join-Path $nodeFolder 'node-v24.24.0-win-x64'
    if (!(Test-Path -LiteralPath (Join-Path $node 'node.exe'))) {
        Expand-StudioTool 'https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip' '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc' $nodeFolder
    }
    $env:PATH = "$node;$env:PATH"
    $pnpmFolder = Join-Path $tools 'pnpm'
    $pnpm = Join-Path $pnpmFolder 'node_modules/.bin/pnpm.cmd'
    if (!(Test-Path -LiteralPath $pnpm)) {
        & (Join-Path $node 'npm.cmd') install --prefix $pnpmFolder --no-audit --no-fund 'pnpm@11.25.0'
        if ($LASTEXITCODE -ne 0) { throw 'Could not provision pnpm.' }
    }
    & $pnpm --dir (Join-Path $StudioRepo 'apps/web') install --frozen-lockfile
    if ($LASTEXITCODE -ne 0) { throw 'Could not install locked frontend dependencies.' }
    & $pnpm --dir (Join-Path $StudioRepo 'apps/web') build
    if ($LASTEXITCODE -ne 0) { throw 'Could not build the interface.' }
}
& "$PSScriptRoot/doctor.ps1" -DataRoot $root
