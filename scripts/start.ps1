param([string] $DataRoot, [ValidateRange(1024,65535)][int] $Port = 8765,
      [switch] $NoBrowser, [switch] $Developer, [switch] $PassThru)
. "$PSScriptRoot/common.ps1"
$root = Get-StudioRoot $DataRoot
$python = Get-StudioPython $root
if (!(Test-Path -LiteralPath $python)) { throw 'Studio Python is missing. Run setup.ps1 first.' }
if (!(Test-Path -LiteralPath (Join-Path $StudioRepo 'apps/web/dist/index.html')) -and !$Developer) {
    throw 'The prebuilt interface is missing. Run setup.ps1 -Profile Developer.'
}
$logs = Join-Path $root 'logs'
New-Item -ItemType Directory -Force -Path $logs | Out-Null
$statePath = Join-Path $root 'launch.json'
$inherited = @{}
foreach ($variable in 'MOCKUP_TOKEN','MOCKUP_DATA_ROOT','MOCKUP_PORT','MOCKUP_DEV','PYTHONPATH') {
    $inherited[$variable] = [Environment]::GetEnvironmentVariable($variable)
}
$guard = [IO.File]::Open((Join-Path $root 'launch.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
try {
    $state = $null
    if (Test-Path -LiteralPath $statePath) {
        $saved = Get-Content -Raw -LiteralPath $statePath | ConvertFrom-Json
        if (Get-StudioProcess $saved $python) { $state = $saved }
    }
    if (!$state) {
        $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Port)
        $listener.ExclusiveAddressUse = $true
        $bindFailed = $false
        try {
            $listener.Start()
        } catch [Net.Sockets.SocketException] {
            if ($_.Exception.GetBaseException().SocketErrorCode -notin 'AddressAlreadyInUse','AccessDenied') { throw }
            $bindFailed = $true
        } finally {
            $listener.Stop()
        }

        # Windows can allow a loopback bind while a wildcard listener is active.
        $addresses = '127.0.0.1','0.0.0.0','::ffff:127.0.0.1'
        if ($bindFailed) { $addresses += '::' }
        $listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
            Where-Object { $_.LocalAddress -in $addresses }
        $owners = $listeners | Where-Object { $_.OwningProcess -gt 4 } |
            Select-Object -ExpandProperty OwningProcess -Unique
        if ($owners) {
            $commands = ($owners | ForEach-Object { "  Stop-Process -Id $_" }) -join "`n"
            throw "Port $Port is in use. To stop a process you recognize, run its PowerShell command.`n$commands`nYou can also choose a different -Port."
        }
        if ($bindFailed -or $listeners) {
            throw "Port $Port is unavailable. No stoppable listener was identified. Choose a different -Port."
        }
        $env:MOCKUP_TOKEN = [Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N')
        $env:MOCKUP_DATA_ROOT = $root
        $env:MOCKUP_PORT = [string]$Port
        $env:PYTHONPATH = Join-Path $StudioRepo 'backend'
        $env:MOCKUP_DEV = if ($Developer) { '1' } else { '0' }
        $process = Start-Process -FilePath $python -ArgumentList '-m','mockup_studio.launch' -WorkingDirectory $StudioRepo -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logs 'studio.log') -RedirectStandardError (Join-Path $logs 'studio-error.log')
        $state = @{pid=$process.Id; started=$process.StartTime.ToUniversalTime().Ticks.ToString(); executable=$python; port=$Port; token=$env:MOCKUP_TOKEN}
        $ready = $false
        $deadline = [DateTime]::UtcNow.AddSeconds(20)
        while ([DateTime]::UtcNow -lt $deadline -and !$process.HasExited) {
            try {
                $ready = (Invoke-RestMethod "http://127.0.0.1:$Port/api/readiness" -TimeoutSec 2 -Headers @{Authorization="Bearer $($state.token)"}).core -eq 'ready'
                if ($ready) { break }
            } catch { Start-Sleep -Milliseconds 250 }
        }
        if (!$ready) {
            if (Get-StudioProcess ([pscustomobject]$state) $python) { Stop-Process -Id $state.pid }
            throw "Studio did not become ready. Check the logs in $logs"
        }
        $state | ConvertTo-Json | Set-Content -LiteralPath "$statePath.tmp" -Encoding UTF8
        Move-Item -LiteralPath "$statePath.tmp" -Destination $statePath -Force
    }
    $base = if ($Developer) { 'http://127.0.0.1:5173' } else { "http://127.0.0.1:$($state.port)" }
    $url = "$base/#token=$($state.token)"
    if (!$NoBrowser) { Start-Process $url }
    if ($PassThru) { [pscustomobject]@{ Url = $url; Port = $state.port; Pid = $state.pid } }
    else { Write-Host "Mockup Studio running at $base" }
} finally {
    $guard.Dispose()
    foreach ($variable in $inherited.Keys) {
        [Environment]::SetEnvironmentVariable($variable, $inherited[$variable])
    }
}
