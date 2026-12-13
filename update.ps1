param([string] $DataRoot, [ValidateRange(1024,65535)][int] $Port = 8765,
      [switch] $NoBrowser, [switch] $PassThru)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/scripts/common.ps1"

if (!(Get-Command git -CommandType Application -ErrorAction SilentlyContinue)) {
    throw 'Git is required. This updater is for source checkouts, not extracted ZIP bundles.'
}
$top = & git -C $PSScriptRoot rev-parse --show-toplevel
if ($LASTEXITCODE -ne 0 -or !$top -or
    [IO.Path]::GetFullPath($top) -ne [IO.Path]::GetFullPath($PSScriptRoot)) {
    throw 'Run this updater from a Mockup Studio Git checkout, not an extracted ZIP bundle.'
}
$changes = & git -C $PSScriptRoot status --porcelain --untracked-files=normal
if ($LASTEXITCODE -ne 0) { throw 'Could not check local changes.' }
if ($changes) { throw 'Local changes found. Commit or move them before updating; nothing was pulled or stopped.' }
$branch = & git -C $PSScriptRoot symbolic-ref --quiet --short HEAD
if ($LASTEXITCODE -ne 0) { throw 'Check out a branch before updating (detached HEAD is unsupported).' }
$upstream = & git -C $PSScriptRoot rev-parse --abbrev-ref '@{upstream}'
if ($LASTEXITCODE -ne 0 -or !$upstream) { throw 'The current branch needs a Git upstream before updating.' }

$root = Get-StudioRoot $DataRoot
New-Item -ItemType Directory -Force -Path $root | Out-Null
$guard = [IO.File]::Open((Join-Path $root 'setup.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
try {
    Write-Host "Pulling updates for $branch from $upstream..."
    & git -C $PSScriptRoot pull --ff-only --no-rebase --no-autostash
    if ($LASTEXITCODE -ne 0) {
        throw 'Git pull failed. The app has not been stopped. Resolve the Git/network error and rerun update.ps1.'
    }
    Write-Host 'Stopping Studio, syncing locked dependencies and building the interface...'
    & "$PSScriptRoot/scripts/repair.ps1" -Profile Developer -DataRoot $root
    Write-Host 'Starting updated Studio...'
    & "$PSScriptRoot/run.ps1" -DataRoot $root -Port $Port -NoBrowser:$NoBrowser -PassThru:$PassThru
} finally {
    $guard.Dispose()
}
