# ZERO WEB : ZAKOV - Golden Rule 4 : Compile verification (TypeScript "Roslyn-equivalent" gate)
# Usage: powershell -ExecutionPolicy Bypass -File Tools/verify_compile.ps1
. (Join-Path $PSScriptRoot 'env.ps1')
$ErrorActionPreference = 'Continue'

Write-Host '=== [1/2] TypeScript type check (tsc --noEmit) ===' -ForegroundColor Cyan
$tscOut = & npx.cmd tsc --noEmit -p tsconfig.json 2>&1
$tscCode = $LASTEXITCODE
$tscErrors = @($tscOut | Where-Object { $_ -match 'error TS\d+' }).Count
$tscOut | ForEach-Object { Write-Host $_ }
Write-Host ("tsc exit={0}  errors={1}" -f $tscCode, $tscErrors)

Write-Host '=== [2/2] Production bundle (vite build) ===' -ForegroundColor Cyan
$buildOut = & npx.cmd vite build 2>&1
$buildCode = $LASTEXITCODE
$buildOut | Select-Object -Last 12 | ForEach-Object { Write-Host $_ }
Write-Host ("vite build exit={0}" -f $buildCode)

$total = $tscErrors + ($(if ($buildCode -ne 0) { 1 } else { 0 })) + ($(if ($tscCode -ne 0 -and $tscErrors -eq 0) { 1 } else { 0 }))
if ($total -eq 0) {
    Write-Host 'RESULT: 0 Errors - COMPILE OK' -ForegroundColor Green
    exit 0
} else {
    Write-Host ("RESULT: {0} Errors - COMPILE FAILED" -f $total) -ForegroundColor Red
    exit 1
}
