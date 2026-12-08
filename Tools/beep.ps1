# ZERO WEB : ZAKOV - Work-complete audio alarm (PowerShell console::beep)
param([int]$Times = 3)
for ($i = 0; $i -lt $Times; $i++) {
    try { [console]::beep(880, 220); [console]::beep(1320, 320) } catch { Write-Host "`a" }
    Start-Sleep -Milliseconds 150
}
Write-Host '[beep] work complete alarm played.'
