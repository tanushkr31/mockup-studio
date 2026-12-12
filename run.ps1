param([string] $DataRoot, [ValidateRange(1024,65535)][int] $Port = 8765,
      [switch] $NoBrowser, [switch] $PassThru)
. "$PSScriptRoot/scripts/common.ps1"

$root = Get-StudioRoot $DataRoot
$python = Get-StudioPython $root
$web = Join-Path $StudioRepo 'apps/web/dist/index.html'

if (!(Test-Path -LiteralPath $python -PathType Leaf) -or !(Test-Path -LiteralPath $web -PathType Leaf)) {
    New-Item -ItemType Directory -Force -Path $root | Out-Null
    $setupLock = [IO.File]::Open((Join-Path $root 'setup.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
    try {
        & "$PSScriptRoot/scripts/setup.ps1" -Profile Developer -DataRoot $root | Out-Host
    } finally {
        $setupLock.Dispose()
    }
}

& "$PSScriptRoot/scripts/start.ps1" -DataRoot $root -Port $Port -NoBrowser:$NoBrowser -PassThru:$PassThru
