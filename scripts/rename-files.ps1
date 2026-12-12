$ErrorActionPreference = 'Stop'

$folderPath = (Read-Host 'Folder path').Trim().Trim('"')
if ([string]::IsNullOrWhiteSpace($folderPath)) {
    throw 'Enter a folder path.'
}

$folder = Get-Item -LiteralPath $folderPath -Force
if ($folder -isnot [System.IO.DirectoryInfo]) {
    throw 'The path must point to a folder.'
}

$prefix = (Read-Host 'Filename prefix (for example, TRAVEL)').Trim()
if (-not $prefix -or $prefix.IndexOfAny([System.IO.Path]::GetInvalidFileNameChars()) -ge 0) {
    throw 'Enter a nonempty prefix with no invalid filename characters.'
}

$files = @(Get-ChildItem -LiteralPath $folder.FullName -File -Force | Sort-Object -Property Name)
$renames = @(
    for ($index = 0; $index -lt $files.Count; $index++) {
        $file = $files[$index]
        $newName = '{0}{1:D4}{2}' -f $prefix, ($index + 1), $file.Extension

        if ($file.Name -ceq $newName) {
            continue
        }

        $destination = Join-Path -Path $folder.FullName -ChildPath $newName
        if ($file.Name -ne $newName -and (Test-Path -LiteralPath $destination)) {
            throw "The destination '$newName' already exists. No files were renamed."
        }

        [PSCustomObject]@{ File = $file; NewName = $newName }
    }
)

foreach ($rename in $renames) {
    Rename-Item -LiteralPath $rename.File.FullName -NewName $rename.NewName -Force
}

Write-Host "Renamed $($renames.Count) file(s)."
