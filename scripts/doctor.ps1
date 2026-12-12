param([string] $DataRoot, [switch] $Json)
. "$PSScriptRoot/common.ps1"
$root = Get-StudioRoot $DataRoot
New-Item -ItemType Directory -Force -Path $root | Out-Null
$python = Get-StudioPython $root
$uv = Join-Path $root 'runtime/tools/uv/uv.exe'
$pythonVersion = if (Test-Path -LiteralPath $python) { & $python --version } else { $null }
$uvVersion = if (Test-Path -LiteralPath $uv) { & $uv --version } else { $null }
$system = Get-CimInstance Win32_ComputerSystem
$os = Get-CimInstance Win32_OperatingSystem
$driveRoot = [IO.Path]::GetPathRoot($root)
$disk = Get-PSDrive -Name $driveRoot.Substring(0,1) -ErrorAction SilentlyContinue
$vc = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64' -ErrorAction SilentlyContinue
$diskFreeGiB = if ($disk) { [Math]::Round($disk.Free / 1GB, 2) } else { $null }
$vcRuntime = if ($vc) { $vc.Version } else { $null }
$renderer = if ($pythonVersion) {
    $probe = & $python -c 'import cv2, PIL; print(cv2.__version__, PIL.__version__)' 2>&1
    if ($LASTEXITCODE -eq 0) { $probe.ToString() } else { 'Renderer import failed. Inspect the local VC++ runtime.' }
} else { $null }
$report = [ordered]@{
    os = $os.Caption
    build = $os.BuildNumber
    architecture = $env:PROCESSOR_ARCHITECTURE
    memoryGiB = [Math]::Round($system.TotalPhysicalMemory / 1GB, 2)
    diskFreeGiB = $diskFreeGiB
    adapters = @(Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion)
    python = $pythonVersion
    uv = $uvVersion
    vcRuntime = $vcRuntime
    renderer = $renderer
    webBuild = Test-Path -LiteralPath (Join-Path $StudioRepo 'apps/web/dist/index.html')
    logDirectory = Join-Path $root 'logs'
}
$reportJson = ConvertTo-Json -InputObject $report -Depth 4
$reportJson | Set-Content -LiteralPath (Join-Path $root 'diagnostics.json') -Encoding UTF8
if ($Json) { $reportJson } else { [pscustomobject]$report | Format-List }
