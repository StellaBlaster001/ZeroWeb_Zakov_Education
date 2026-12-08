# ZERO WEB : ZAKOV — DEBUG [F1] Grid Sprite Auto-Cropper (PLM v0.2.5 / Step 12)
# Uses .NET System.Drawing (built into Windows) for high-speed pixel-accurate
# grid extraction, edge flood-fill background removal, and cell size (w x h) detection.
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File Tools/crop_sprites.ps1

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot\..").Path
$spriteSrcDir = Join-Path $root 'ZeroWeb Data\ZeroSievert_Ingame_ItemSprite'
$outPublicDir = Join-Path $root 'public\sprites'
$outManifestPath = Join-Path $root 'src\Data\generated\sprite_manifest.json'
$catalogReportPath = Join-Path $root 'src\Data\generated\compile_report.json'

Add-Type -AssemblyName System.Drawing

$csCode = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class SpriteGridCropper
{
    public const double GridX0 = 598.17;
    public const double GridY0 = 80.83;
    public const double CellSize = 256.0 / 3.0; // 85.333333 px on 2560x1440
    public const int GridCols = 22;
    public const int GridRows = 15;

    public class CropItem
    {
        public int Index;
        public string SourceFile;
        public int Col;
        public int Row;
        public int GridW;
        public int GridH;
        public int PixelW;
        public int PixelH;
        public int NonBgPixels;
        public string OutputRelPath;
    }

    private static bool IsBgColor(byte r, byte g, byte b, bool nearGridLine)
    {
        // Background cell gray is (88,88,88), grid line gray is ~(66,66,66)
        int maxC = Math.Max(r, Math.Max(g, b));
        int minC = Math.Min(r, Math.Min(g, b));
        int sat = maxC - minC;
        if (sat > 14) return false;
        int lum = (r + g + b) / 3;
        if (Math.Abs(lum - 88) <= 13) return true;
        if (nearGridLine && lum >= 48 && lum <= 102) return true;
        return false;
    }

    private static bool IsNearGridLine(int x, int y)
    {
        double rx = (x - GridX0) % CellSize;
        if (rx < 0) rx += CellSize;
        double ry = (y - GridY0) % CellSize;
        if (ry < 0) ry += CellSize;
        return (rx <= 3.5 || rx >= CellSize - 3.5 || ry <= 3.5 || ry >= CellSize - 3.5);
    }

    private class CandBox
    {
        public int Col, Row, GridW, GridH;
        public int MinX, MinY, MaxX, MaxY, FgCount;
    }

    public static List<CropItem> ExtractPage(
        string imagePath,
        string sourceFileName,
        string outDir,
        string relPrefix,
        string filePrefix,
        int maxRowExclusive,
        int stopRow,
        int stopColExclusive,
        bool cellMode1x1Or1x2)
    {
        Directory.CreateDirectory(outDir);
        var results = new List<CropItem>();

        using (var srcBmp = new Bitmap(imagePath))
        {
            int W = srcBmp.Width;
            int H = srcBmp.Height;
            var rect = new Rectangle(0, 0, W, H);
            var bd = srcBmp.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
            byte[] pixels = new byte[bd.Stride * H];
            Marshal.Copy(bd.Scan0, pixels, 0, pixels.Length);
            int stride = bd.Stride;
            srcBmp.UnlockBits(bd);

            int gxStart = (int)Math.Round(GridX0) + 4;
            int gyStart = (int)Math.Round(GridY0) + 4;
            int gxEnd = Math.Min(W - 1, (int)Math.Round(GridX0 + GridCols * CellSize) - 4);
            int gyEnd = Math.Min(H - 1, (int)Math.Round(GridY0 + Math.Min(GridRows, maxRowExclusive) * CellSize) - 4);
            int gW = gxEnd - gxStart;
            int gH = gyEnd - gyStart;

            // Foreground mask inside grid
            bool[] fg = new bool[gW * gH];
            for (int y = 0; y < gH; y++)
            {
                int sy = gyStart + y;
                int rowOff = sy * stride;
                for (int x = 0; x < gW; x++)
                {
                    int sx = gxStart + x;
                    // Ignore right-edge mouse cursor artifact (col >= 22)
                    int off = rowOff + sx * 3;
                    byte b = pixels[off];
                    byte g = pixels[off + 1];
                    byte r = pixels[off + 2];
                    bool nearLine = IsNearGridLine(sx, sy);
                    if (!IsBgColor(r, g, b, nearLine))
                    {
                        fg[y * gW + x] = true;
                    }
                }
            }

            // Build connected components via BFS on foreground pixels:
            // - weapons: dilate=4 to bridge thin stock-receiver JPEG gaps
            // - mods:    dilate=1 so tightly packed adjacent parts never merge (fixes P2 #188 cluster)
            // - ammo:    dilate=0 strict separation
            int dilate = cellMode1x1Or1x2 ? 0 : (filePrefix.StartsWith("mod") ? 1 : 4);
            bool[] mask = fg;
            if (dilate > 0)
            {
                mask = new bool[gW * gH];
                for (int y = 0; y < gH; y++)
                {
                    for (int x = 0; x < gW; x++)
                    {
                        if (!fg[y * gW + x]) continue;
                        int y0 = Math.Max(0, y - dilate);
                        int y1 = Math.Min(gH - 1, y + dilate);
                        int x0 = Math.Max(0, x - dilate);
                        int x1 = Math.Min(gW - 1, x + dilate);
                        for (int yy = y0; yy <= y1; yy++)
                            for (int xx = x0; xx <= x1; xx++)
                                mask[yy * gW + xx] = true;
                    }
                }
            }

            bool[] visited = new bool[gW * gH];
            var rawBoxes = new List<Tuple<int, int, int, int, int>>(); // minX, minY, maxX, maxY, fgCount
            var q = new int[gW * gH];

            for (int y = 0; y < gH; y++)
            {
                for (int x = 0; x < gW; x++)
                {
                    int idx = y * gW + x;
                    if (!mask[idx] || visited[idx]) continue;

                    int head = 0, tail = 0;
                    q[tail++] = idx;
                    visited[idx] = true;
                    int minX = x, maxX = x, minY = y, maxY = y, fgCount = 0;

                    while (head < tail)
                    {
                        int cur = q[head++];
                        int cy = cur / gW;
                        int cx = cur - cy * gW;
                        if (fg[cur])
                        {
                            fgCount++;
                            if (cx < minX) minX = cx;
                            if (cx > maxX) maxX = cx;
                            if (cy < minY) minY = cy;
                            if (cy > maxY) maxY = cy;
                        }
                        if (cx > 0 && mask[cur - 1] && !visited[cur - 1]) { visited[cur - 1] = true; q[tail++] = cur - 1; }
                        if (cx + 1 < gW && mask[cur + 1] && !visited[cur + 1]) { visited[cur + 1] = true; q[tail++] = cur + 1; }
                        if (cy > 0 && mask[cur - gW] && !visited[cur - gW]) { visited[cur - gW] = true; q[tail++] = cur - gW; }
                        if (cy + 1 < gH && mask[cur + gW] && !visited[cur + gW]) { visited[cur + gW] = true; q[tail++] = cur + gW; }
                    }

                    // Filter tiny JPEG speckle noise
                    if (fgCount >= 140)
                    {
                        rawBoxes.Add(Tuple.Create(minX, minY, maxX, maxY, fgCount));
                    }
                }
            }

            // Map each component to grid cells (col, row, gridW, gridH)
            var candidates = new List<CandBox>();
            foreach (var box in rawBoxes)
            {
                // Shrink bounding box slightly inward by 4px to avoid bleeding into adjacent empty cell
                int bx0 = box.Item1 + 4;
                int by0 = box.Item2 + 4;
                int bx1 = Math.Max(bx0, box.Item3 - 4);
                int by1 = Math.Max(by0, box.Item4 - 4);

                int c0 = Math.Max(0, Math.Min(GridCols - 1, (int)Math.Floor(bx0 / CellSize)));
                int r0 = Math.Max(0, Math.Min(GridRows - 1, (int)Math.Floor(by0 / CellSize)));
                int c1 = Math.Max(c0, Math.Min(GridCols - 1, (int)Math.Floor(bx1 / CellSize)));
                int r1 = Math.Max(r0, Math.Min(GridRows - 1, (int)Math.Floor(by1 / CellSize)));

                int gw = c1 - c0 + 1;
                int gh = r1 - r0 + 1;

                // Filter out full-frame border artifacts or stray OS mouse cursor at page 1 (r11, c21)
                if (gw >= 10 || gh >= 5) continue;
                if (sourceFileName == "20261207175212_1.jpg" && r0 == 11 && c0 == 21) continue;

                // Stop boundary filter (e.g., vanilla weapons stop after VSS on page 2)
                if (stopRow >= 0)
                {
                    if (r0 > stopRow) continue;
                    if (r0 == stopRow && stopColExclusive >= 0 && c0 >= stopColExclusive) continue;
                }

                candidates.Add(new CandBox
                {
                    Col = c0, Row = r0, GridW = gw, GridH = gh,
                    MinX = box.Item1, MinY = box.Item2, MaxX = box.Item3, MaxY = box.Item4, FgCount = box.Item5
                });
            }

            // Sort in reading order: row asc, col asc
            candidates.Sort((a, b) =>
            {
                int rc = a.Row.CompareTo(b.Row);
                if (rc != 0) return rc;
                return a.Col.CompareTo(b.Col);
            });

            // Save each cropped sprite with edge flood-fill transparent background
            int itemIdx = 0;
            foreach (var cand in candidates)
            {
                int c0 = cand.Col, r0 = cand.Row, gw = cand.GridW, gh = cand.GridH;
                int cropX0 = Math.Max(0, gxStart + cand.MinX - 2);
                int cropY0 = Math.Max(0, gyStart + cand.MinY - 2);
                int cropX1 = Math.Min(W - 1, gxStart + cand.MaxX + 2);
                int cropY1 = Math.Min(H - 1, gyStart + cand.MaxY + 2);
                int cw = cropX1 - cropX0 + 1;
                int ch = cropY1 - cropY0 + 1;

                // Edge flood-fill to mark exterior background transparent while preserving interior grays
                bool[] isBg = new bool[cw * ch];
                var fq = new Queue<int>();

                Action<int, int> trySeed = (lx, ly) =>
                {
                    int li = ly * cw + lx;
                    if (isBg[li]) return;
                    int sx = cropX0 + lx, sy = cropY0 + ly;
                    int off = sy * stride + sx * 3;
                    byte b = pixels[off], g = pixels[off + 1], r = pixels[off + 2];
                    if (IsBgColor(r, g, b, IsNearGridLine(sx, sy)))
                    {
                        isBg[li] = true;
                        fq.Enqueue(li);
                    }
                };

                for (int lx = 0; lx < cw; lx++) { trySeed(lx, 0); trySeed(lx, ch - 1); }
                for (int ly = 0; ly < ch; ly++) { trySeed(0, ly); trySeed(cw - 1, ly); }

                while (fq.Count > 0)
                {
                    int cur = fq.Dequeue();
                    int ly = cur / cw;
                    int lx = cur - ly * cw;
                    if (lx > 0) trySeed(lx - 1, ly);
                    if (lx + 1 < cw) trySeed(lx + 1, ly);
                    if (ly > 0) trySeed(lx, ly - 1);
                    if (ly + 1 < ch) trySeed(lx, ly + 1);
                }

                // Also remove obvious interior grid-line pixels that match exact grid gray
                using (var outBmp = new Bitmap(cw, ch, PixelFormat.Format32bppArgb))
                {
                    var obd = outBmp.LockBits(new Rectangle(0, 0, cw, ch), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
                    byte[] outPx = new byte[obd.Stride * ch];
                    for (int ly = 0; ly < ch; ly++)
                    {
                        int sy = cropY0 + ly;
                        int srcRow = sy * stride;
                        int dstRow = ly * obd.Stride;
                        for (int lx = 0; lx < cw; lx++)
                        {
                            int sx = cropX0 + lx;
                            int li = ly * cw + lx;
                            int dstOff = dstRow + lx * 4;
                            if (isBg[li])
                            {
                                outPx[dstOff] = 0;
                                outPx[dstOff + 1] = 0;
                                outPx[dstOff + 2] = 0;
                                outPx[dstOff + 3] = 0;
                            }
                            else
                            {
                                int srcOff = srcRow + sx * 3;
                                outPx[dstOff] = pixels[srcOff];         // B
                                outPx[dstOff + 1] = pixels[srcOff + 1]; // G
                                outPx[dstOff + 2] = pixels[srcOff + 2]; // R
                                outPx[dstOff + 3] = 255;                // A
                            }
                        }
                    }
                    Marshal.Copy(outPx, 0, obd.Scan0, outPx.Length);
                    outBmp.UnlockBits(obd);

                    string fname = string.Format("{0}_{1:D3}_r{2:D2}c{3:D2}_{4}x{5}.png", filePrefix, itemIdx, r0, c0, gw, gh);
                    string outPath = Path.Combine(outDir, fname);
                    outBmp.Save(outPath, ImageFormat.Png);

                    results.Add(new CropItem
                    {
                        Index = itemIdx,
                        SourceFile = sourceFileName,
                        Col = c0,
                        Row = r0,
                        GridW = gw,
                        GridH = gh,
                        PixelW = cw,
                        PixelH = ch,
                        NonBgPixels = cand.FgCount,
                        OutputRelPath = relPrefix + "/" + fname
                    });
                    itemIdx++;
                }
            }
        }
        return results;
    }
}
"@

Add-Type -TypeDefinition $csCode -ReferencedAssemblies System.Drawing

# Clean old cropped outputs to prevent stale files
if (Test-Path $outPublicDir) { Remove-Item $outPublicDir -Recurse -Force }
New-Item -ItemType Directory -Path $outPublicDir -Force | Out-Null

Write-Host "=== [1/3] Cropping Vanilla Weapons (Page 1 + Page 2 up to VSS) ===" -ForegroundColor Cyan
$wDir = Join-Path $outPublicDir 'weapons'
$wPage1 = [SpriteGridCropper]::ExtractPage(
    (Join-Path $spriteSrcDir '20261207175212_1.jpg'),
    '20261207175212_1.jpg', $wDir, 'sprites/weapons', 'wp1', 15, -1, -1, $false
)
# Page 2: VSS (vintar_bc) is at row 6, col 13..15; mod guns start at row 6 col 16+ and row >= 7
$wPage2 = [SpriteGridCropper]::ExtractPage(
    (Join-Path $spriteSrcDir '20261207175218_1.jpg'),
    '20261207175218_1.jpg', $wDir, 'sprites/weapons', 'wp2', 9, 6, 16, $false
)

Write-Host "  Weapon Page 1 extracted: $($wPage1.Count) sprites"
Write-Host "  Weapon Page 2 (up to VSS boundary) extracted: $($wPage2.Count) sprites"
Write-Host "  Total Vanilla Weapon sprites extracted: $($wPage1.Count + $wPage2.Count)"

Write-Host "=== [2/3] Cropping Ammo & Grenades (Page 1) ===" -ForegroundColor Cyan
$aDir = Join-Path $outPublicDir 'ammo'
$ammoPage = [SpriteGridCropper]::ExtractPage(
    (Join-Path $spriteSrcDir '20261207175324_1.jpg'),
    '20261207175324_1.jpg', $aDir, 'sprites/ammo', 'ammo', 8, -1, -1, $true
)
Write-Host "  Ammo/Grenade sprites extracted: $($ammoPage.Count)"

Write-Host "=== [3/3] Cropping Weapon Mods (Pages 1 & 2) ===" -ForegroundColor Cyan
$mDir = Join-Path $outPublicDir 'mods'
$mPage1 = [SpriteGridCropper]::ExtractPage(
    (Join-Path $spriteSrcDir '20261207175258_1.jpg'),
    '20261207175258_1.jpg', $mDir, 'sprites/mods', 'mod1', 15, -1, -1, $false
)
$mPage2 = [SpriteGridCropper]::ExtractPage(
    (Join-Path $spriteSrcDir '20261207175304_1.jpg'),
    '20261207175304_1.jpg', $mDir, 'sprites/mods', 'mod2', 15, -1, -1, $false
)
Write-Host "  Mod Page 1 extracted: $($mPage1.Count) sprites"
Write-Host "  Mod Page 2 extracted: $($mPage2.Count) sprites"

# Load verified 2D Bin-Packing coordinate -> weaponId map (fixes NCR-004)
$verifiedMapPath = Join-Path $PSScriptRoot 'weapon_verified_map.json'
$verifiedMap = Get-Content $verifiedMapPath -Raw -Encoding UTF8 | ConvertFrom-Json
$coordLookup = @{}
$verifiedMap.spriteByCoord.PSObject.Properties | ForEach-Object {
    $coordLookup[$_.Name] = $_.Value
}

$compileReport = Get-Content $catalogReportPath -Raw -Encoding UTF8 | ConvertFrom-Json
$vanillaIds = @($compileReport.vanillaWeapons.ids)

$allWeapons = @($wPage1) + @($wPage2)
$weaponMappings = @()
for ($i = 0; $i -lt $allWeapons.Count; $i++) {
    $sp = $allWeapons[$i]
    $coordKey = "$($sp.SourceFile):r$($sp.Row)c$($sp.Col)"
    $mappedId = if ($coordLookup.ContainsKey($coordKey)) { $coordLookup[$coordKey] } else { $null }
    $realName = if ($mappedId -and $verifiedMap.realNames.PSObject.Properties[$mappedId]) { $verifiedMap.realNames.$mappedId } else { $mappedId }
    $weaponMappings += [ordered]@{
        index = $i
        mappedWeaponId = $mappedId
        realName = $realName
        sourceFile = $sp.SourceFile
        col = $sp.Col
        row = $sp.Row
        gridW = $sp.GridW
        gridH = $sp.GridH
        pixelW = $sp.PixelW
        pixelH = $sp.PixelH
        path = $sp.OutputRelPath
    }
}
# Sort manifest weapons alphabetically by verified weaponId for clean inspection
$weaponMappings = @($weaponMappings | Sort-Object { $_.mappedWeaponId })

$ammoList = @()
for ($i = 0; $i -lt $ammoPage.Count; $i++) {
    $sp = $ammoPage[$i]
    $ammoList += [ordered]@{
        index = $i
        sourceFile = $sp.SourceFile
        col = $sp.Col
        row = $sp.Row
        gridW = $sp.GridW
        gridH = $sp.GridH
        pixelW = $sp.PixelW
        pixelH = $sp.PixelH
        path = $sp.OutputRelPath
    }
}

$modList = @()
$allMods = @($mPage1) + @($mPage2)
for ($i = 0; $i -lt $allMods.Count; $i++) {
    $sp = $allMods[$i]
    $modList += [ordered]@{
        index = $i
        sourceFile = $sp.SourceFile
        col = $sp.Col
        row = $sp.Row
        gridW = $sp.GridW
        gridH = $sp.GridH
        pixelW = $sp.PixelW
        pixelH = $sp.PixelH
        path = $sp.OutputRelPath
    }
}

$manifest = [ordered]@{
    generatedAt = (Get-Date).ToString("o")
    gridGeometry = [ordered]@{
        resolution = "2560x1440"
        gridX0 = [SpriteGridCropper]::GridX0
        gridY0 = [SpriteGridCropper]::GridY0
        cellSizePx = [math]::Round([SpriteGridCropper]::CellSize, 4)
        cols = [SpriteGridCropper]::GridCols
        rows = [SpriteGridCropper]::GridRows
    }
    summary = [ordered]@{
        vanillaWeaponsExpected = $vanillaIds.Count
        vanillaWeaponsExtracted = $allWeapons.Count
        weaponPage1Count = $wPage1.Count
        weaponPage2Count = $wPage2.Count
        ammoAndGrenadesExtracted = $ammoList.Count
        modsPages1And2Extracted = $modList.Count
        totalSpritesExtracted = $allWeapons.Count + $ammoList.Count + $modList.Count
    }
    weapons = $weaponMappings
    ammo = $ammoList
    mods = $modList
}

$manifest | ConvertTo-Json -Depth 6 | Set-Content -Path $outManifestPath -Encoding UTF8
Write-Host "=== Manifest saved: $outManifestPath ===" -ForegroundColor Green
