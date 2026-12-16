# ObulamuLink — local MVP quick start (Windows)
# Usage: powershell -ExecutionPolicy Bypass -File scripts\quickstart.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$frontend = Join-Path $root 'frontend'

Write-Host '== ObulamuLink MVP quick start ==' -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Node.js is required (20.19+ / 22.12+). Install from https://nodejs.org'
}
Write-Host "Node: $(node --version)  npm: $(npm --version)"

Push-Location $frontend
try {
  if (-not (Test-Path 'node_modules')) {
    Write-Host 'Installing frontend dependencies…' -ForegroundColor Yellow
    npm install
  }
  Write-Host 'Starting the dev server at http://localhost:5173' -ForegroundColor Green
  npm run dev
}
finally {
  Pop-Location
}
