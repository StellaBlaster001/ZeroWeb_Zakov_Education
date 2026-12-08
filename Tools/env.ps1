# ZERO WEB : ZAKOV - shared tool environment
# Prepends the project-local portable Node.js (Tools/node) to PATH so no system install is required.
$ErrorActionPreference = 'Stop'
$script:ProjectRoot = Split-Path -Parent $PSScriptRoot
$nodeDir = Join-Path $PSScriptRoot 'node'
if (Test-Path (Join-Path $nodeDir 'node.exe')) {
    if (-not ($env:PATH -split ';' | Where-Object { $_ -eq $nodeDir })) {
        $env:PATH = "$nodeDir;$env:PATH"
    }
} elseif (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host '[env] Node.js not found. Place a portable Node in Tools/node or install Node.js.' -ForegroundColor Red
    exit 1
}
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
Set-Location $script:ProjectRoot
