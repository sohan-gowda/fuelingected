Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw "npm was not found. Install Node.js LTS, restart the terminal, then run this script again."
}

npm install
npm run build
npm run dist:win

Write-Host ""
Write-Host "Installer build complete." -ForegroundColor Green
Write-Host "Open the release folder and run FuelInjector-AI-Setup-1.0.0.exe"
