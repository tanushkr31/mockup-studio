param([string] $DataRoot)
. "$PSScriptRoot/common.ps1"
$root = Get-StudioRoot $DataRoot
$statePath = Join-Path $root 'launch.json'
if (!(Test-Path -LiteralPath $statePath)) { Write-Host 'Mockup Studio is stopped.'; return }
$guard = [IO.File]::Open((Join-Path $root 'launch.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
try {
    $state = Get-Content -Raw -LiteralPath $statePath | ConvertFrom-Json
    $process = Get-StudioProcess $state (Get-StudioPython $root)
    if ($process) {
        $origin = "http://127.0.0.1:$($state.port)"
        $null = Invoke-RestMethod "$origin/api/shutdown" -Method Post -TimeoutSec 4 -Headers @{
            Authorization = "Bearer $($state.token)"
            Origin = $origin
        }
        if (!$process.WaitForExit(12000)) { throw 'Studio did not stop before the timeout.' }
    }
    Remove-Item -LiteralPath $statePath
    Write-Host 'Mockup Studio is stopped.'
} finally {
    $guard.Dispose()
}
