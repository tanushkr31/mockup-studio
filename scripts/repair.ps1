param([ValidateSet('Lightweight','Developer')][string] $Profile = 'Lightweight',
      [string] $DataRoot)
. "$PSScriptRoot/common.ps1"
$root = Get-StudioRoot $DataRoot
& "$PSScriptRoot/stop.ps1" -DataRoot $root
& "$PSScriptRoot/setup.ps1" -Profile $Profile -DataRoot $root
