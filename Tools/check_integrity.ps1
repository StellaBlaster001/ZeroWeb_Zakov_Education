# ZERO WEB : ZAKOV - Golden Rule 4 : Project integrity check
# 1) Required files from Tools/integrity_manifest.txt exist
# 2) Every src/CoreEngine .ts/.tsx has a byte-identical .txt mirror (and no base-name collisions)
# 3) ExportReady manifest present
# 4) Data/logic unit tests (vitest) pass
# Usage: powershell -ExecutionPolicy Bypass -File Tools/check_integrity.ps1
. (Join-Path $PSScriptRoot 'env.ps1')
$ErrorActionPreference = 'Continue'
$fail = 0

Write-Host '=== [1/4] Required files ===' -ForegroundColor Cyan
$manifest = Join-Path $PSScriptRoot 'integrity_manifest.txt'
$required = Get-Content $manifest -Encoding UTF8 | Where-Object { $_.Trim() -ne '' -and -not $_.StartsWith('#') }
foreach ($r in $required) {
    $p = Join-Path $script:ProjectRoot $r.Trim()
    if (-not (Test-Path $p)) { Write-Host "  MISSING $r" -ForegroundColor Red; $fail++ }
}
Write-Host ("  checked {0} required paths" -f @($required).Count)

Write-Host '=== [2/4] CoreEngine 1:1 .txt mirrors ===' -ForegroundColor Cyan
$core = Join-Path $script:ProjectRoot 'src/CoreEngine'
$srcs = @(Get-ChildItem -Path $core -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.Extension -in '.ts', '.tsx' })
$seen = @{}
foreach ($s in $srcs) {
    $key = (Join-Path $s.DirectoryName $s.BaseName).ToLower()
    if ($seen.ContainsKey($key)) { Write-Host "  COLLISION base name: $($s.FullName)" -ForegroundColor Red; $fail++ }
    $seen[$key] = $true
    $m = Join-Path $s.DirectoryName ($s.BaseName + '.txt')
    if (-not (Test-Path $m)) { Write-Host "  NO MIRROR $($s.Name)" -ForegroundColor Red; $fail++; continue }
    if ((Get-FileHash $s.FullName).Hash -ne (Get-FileHash $m).Hash) { Write-Host "  MIRROR OUT OF SYNC $($s.Name)" -ForegroundColor Red; $fail++ }
}
Write-Host ("  checked {0} sources" -f $srcs.Count)

Write-Host '=== [3/4] ExportReady prefab manifest ===' -ForegroundColor Cyan
$er = Join-Path $script:ProjectRoot 'src/ExportReady'
if (Test-Path $er) {
    if (-not (Test-Path (Join-Path $er 'manifest.ts'))) { Write-Host '  MISSING src/ExportReady/manifest.ts' -ForegroundColor Red; $fail++ }
    else { Write-Host ('  ExportReady files: {0}' -f @(Get-ChildItem $er -Recurse -File).Count) }
} else { Write-Host '  (ExportReady not created yet)' }

Write-Host '=== [4/4] Data & logic tests (vitest) ===' -ForegroundColor Cyan
if (Test-Path (Join-Path $script:ProjectRoot 'tests')) {
    $t = & npx.cmd vitest run --silent 2>&1
    $code = $LASTEXITCODE
    $t | Select-Object -Last 14 | ForEach-Object { Write-Host "  $_" }
    if ($code -ne 0) { Write-Host '  TESTS FAILED' -ForegroundColor Red; $fail++ }
} else { Write-Host '  (no tests folder yet)' }

if ($fail -eq 0) { Write-Host 'INTEGRITY: PASS' -ForegroundColor Green; exit 0 }
Write-Host ("INTEGRITY: FAIL ({0} issues)" -f $fail) -ForegroundColor Red
exit 1
