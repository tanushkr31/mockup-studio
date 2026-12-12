param([string] $OutputPath)
. "$PSScriptRoot/common.ps1"
if (!(Test-Path -LiteralPath (Join-Path $StudioRepo 'apps/web/dist/index.html'))) {
    throw 'Build the frontend before packaging.'
}
if (!$OutputPath) { $OutputPath = Join-Path $StudioRepo 'outputs/MockupStudio-R0-preview.zip' }
$OutputPath = [IO.Path]::GetFullPath($OutputPath)
if (Test-Path -LiteralPath $OutputPath) { throw "Bundle already exists: $OutputPath" }
New-Item -ItemType Directory -Path (Split-Path -Parent $OutputPath) -Force | Out-Null

Add-Type -AssemblyName System.IO.Compression.FileSystem
$entries = @('.python-version','README.md','pyproject.toml','uv.lock')
foreach ($folder in 'backend','fixtures','schemas','scripts','apps/web/dist') {
    $absolute = Join-Path $StudioRepo $folder
    $entries += Get-ChildItem -LiteralPath $absolute -File -Recurse |
        Where-Object { $_.FullName -notmatch '[/\\]__pycache__[/\\]' } |
        ForEach-Object { $_.FullName.Substring($StudioRepo.Length + 1) }
}
$archive = [IO.Compression.ZipFile]::Open("$OutputPath.partial", 'Create')
try {
    foreach ($file in $entries) {
        $name = 'MockupStudio/' + $file.Replace('\','/')
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $StudioRepo $file), $name) | Out-Null
    }
} finally { $archive.Dispose() }
Move-Item -LiteralPath "$OutputPath.partial" -Destination $OutputPath
Write-Output $OutputPath
