@echo off
setlocal
cd /d "%~dp0"
title HoangThinh Hotel
set "PORT=3000"
echo Dang mo HoangThinh Hotel. Giu cua so nay khi dung website.
powershell.exe -NoProfile -Command "$nodes = @((Get-Command node.exe -ErrorAction SilentlyContinue).Source) + @(Get-AppxPackage '*CodexPrimaryRuntime*' | Sort-Object Version -Descending | ForEach-Object { Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe' }); foreach ($exe in $nodes) { if ($exe -and (Test-Path -LiteralPath $exe)) { & $exe -e 'require(process.argv[1])' node:sqlite 2>$null; if ($LASTEXITCODE -eq 0) { & $exe start.mjs; exit $LASTEXITCODE } } }; Write-Host 'Can cai Node.js 24 tu https://nodejs.org'; exit 1"
if errorlevel 1 pause

