$ErrorActionPreference = 'Stop'
$StudioRepo = Split-Path -Parent $PSScriptRoot

function Get-StudioRoot([string] $Path) {
    if (!$Path) { $Path = $env:MOCKUP_DATA_ROOT }
    if (!$Path) { $Path = Join-Path $env:LOCALAPPDATA 'MockupStudio/data' }
    return [IO.Path]::GetFullPath($Path)
}

function Get-StudioPython([string] $Root) {
    $bundled = Join-Path $StudioRepo 'portable/python.exe'
    if (Test-Path -LiteralPath $bundled -PathType Leaf) { return $bundled }
    Join-Path $Root 'runtime/venv/Scripts/python.exe'
}

function Expand-StudioTool([string] $Url, [string] $Sha256, [string] $Folder) {
    $ProgressPreference = 'SilentlyContinue'
    New-Item -ItemType Directory -Path $Folder -Force | Out-Null
    $archive = Join-Path $Folder ([IO.Path]::GetFileName($Url))
    if (!(Test-Path -LiteralPath $archive) -or (Get-FileHash -LiteralPath $archive).Hash -ne $Sha256) {
        Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile "$archive.partial" -TimeoutSec 120
        if ((Get-FileHash -LiteralPath "$archive.partial").Hash -ne $Sha256) {
            throw "Checksum mismatch for $Url"
        }
        Move-Item -LiteralPath "$archive.partial" -Destination $archive -Force
    }
    Expand-Archive -LiteralPath $archive -DestinationPath $Folder -Force
}

function Get-StudioProcess($State, [string] $Python) {
    $executable = if ($State.executable) { $State.executable } else { $Python }
    try {
        $process = Get-Process -Id $State.pid -ErrorAction Stop
        if ($process.StartTime.ToUniversalTime().Ticks.ToString() -eq $State.started -and
            $process.Path -eq $executable) { return $process }
    } catch {
        return $null
    }
}
