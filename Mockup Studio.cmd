@echo off
setlocal
cd /d "%~dp0"
if exist "portable\python.exe" (
    powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "scripts\start.ps1"
) else (
    if exist "run.ps1" (
        powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "run.ps1"
    ) else (
        powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "scripts\setup.ps1" -Profile Lightweight && powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "scripts\start.ps1"
    )
)
if errorlevel 1 pause
