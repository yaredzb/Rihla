$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
python -m venv .venv
if ($LASTEXITCODE) { throw "Python setup failed" }
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if ($LASTEXITCODE) { throw "Python dependencies failed" }
npm.cmd ci
if ($LASTEXITCODE) { throw "Node dependencies failed" }
npm.cmd run build
if ($LASTEXITCODE) { throw "Frontend build failed" }
Write-Host "Ready. Double-click Start RIHLA.cmd."
