# ZERO WEB : ZAKOV - Project Packaging Script
# Excludes node_modules, dist, qa_out, and *.zip files to create a lightweight, portable archive.

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot\..").Path
$timestamp = Get-Date -Format "yyyyMMdd_HHmm"
$zipName = "ZeroWeb_Zakov_Workspace_$timestamp.zip"
$outZip = Join-Path (Split-Path $root -Parent) $zipName

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " ZERO WEB : ZAKOV 프로젝트 압축을 시작합니다..." -ForegroundColor Cyan
Write-Host " 소스 폴더: $root" -ForegroundColor Gray
Write-Host " 압축 파일: $outZip" -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Cyan

if (Test-Path $outZip) { Remove-Item $outZip -Force }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$rootExcludeDirs = @('node_modules', 'dist', 'qa_out', '.git', '.vscode', '.gemini')

$zipStream = [System.IO.File]::Open($outZip, [System.IO.FileMode]::Create)
$archive = New-Object System.IO.Compression.ZipArchive($zipStream, [System.IO.Compression.ZipArchiveMode]::Create)

$allFiles = Get-ChildItem -Path $root -Recurse -File
$addedCount = 0

foreach ($file in $allFiles) {
    $relPath = $file.FullName.Substring($root.Length).TrimStart('\', '/')
    $parts = $relPath.Split([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)

    # Preserve Tools/node/node_modules (portable npm runtime); only exclude root-level build/dependency dirs
    $skip = $false
    if ($parts.Length -gt 0 -and ($rootExcludeDirs -contains $parts[0])) {
        $skip = $true
    }
    if (-not $skip -and $parts -contains '.git') { $skip = $true }
    if ($file.Extension -eq '.zip') { $skip = $true }

    if (-not $skip) {
        $entryName = $relPath.Replace('\', '/')
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
        $addedCount++
    }
}

$archive.Dispose()
$zipStream.Dispose()

$zipSizeMB = [math]::Round((Get-Item $outZip).Length / 1MB, 2)

Write-Host "==========================================================" -ForegroundColor Green
Write-Host " 압축 완료! 총 $addedCount 개 파일이 안전하게 압축되었습니다." -ForegroundColor Green
Write-Host " 생성된 파일: $outZip ($zipSizeMB MB)" -ForegroundColor Green
Write-Host " 이 zip 파일을 USB나 클라우드(구글 드라이브 등)에 담아 집이나 학교로 가져가세요." -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Green
