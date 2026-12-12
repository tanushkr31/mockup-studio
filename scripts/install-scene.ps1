param([Parameter(Mandatory)][ValidateSet('sd15','sdxl')][string] $Model, [string] $DataRoot)
. "$PSScriptRoot/common.ps1"
$root = Get-StudioRoot $DataRoot
$spec = Get-Content -Raw (Join-Path $StudioRepo 'manifests/scene-runtime.json') | ConvertFrom-Json
$modelSpec = $spec.models.$Model
Write-Host "Optional local model: $($modelSpec.name). Review its licence: $($modelSpec.license)"
$folder = Join-Path $root 'models'
New-Item -ItemType Directory -Path $folder -Force | Out-Null
foreach ($file in $spec.runtime, $modelSpec) {
    $path = Join-Path $folder $file.name
    if (Test-Path -LiteralPath $path) {
        if ((Get-FileHash -LiteralPath $path).Hash -eq $file.sha256) { continue }
        throw "Existing file has a different hash. Move it before retrying: $path"
    }
    $drive = [IO.DriveInfo]::new([IO.Path]::GetPathRoot($folder))
    if ($drive.AvailableFreeSpace -lt ($file.size + 256MB)) { throw "Insufficient free space on $drive" }
    Write-Host "Downloading $($file.name) ($($file.size) bytes)"
    & curl.exe --fail --location --continue-at - --output "$path.partial" $file.url
    if ($LASTEXITCODE -ne 0) { throw 'Download interrupted. Run this command again to resume.' }
    if ((Get-FileHash -LiteralPath "$path.partial").Hash -ne $file.sha256) { throw "Checksum mismatch. Move $path.partial before retrying." }
    Move-Item -LiteralPath "$path.partial" -Destination $path
}
Write-Host "Scene model and Vulkan runtime verified."
