# ZERO WEB : ZAKOV — Exact 1x GameMaker Sprite Extractor from 2560x1440 In-Game Workbench Screenshots
# Uses built-in System.Drawing to locate the 64x32 1x grid at exact scale step = 32/3 (10.666667 px/cell),
# cleanly isolates all 22 missing M4A1-compatible parts (excluding Overhaul stocks/handguards/barrels),
# saves clean 1x RGBA PNGs into `public/sprites/mods_ingame_extracted/`, and writes `Tools/extracted_m4a1_manifest.json`.

param()

Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$ScreenshotDir = 'C:\Program Files (x86)\Steam\userdata\842908611\760\remote\1782120\screenshots\Portofolio'
$OutDir = Join-Path $Root 'public\sprites\mods_ingame_extracted'
$ManifestPath = Join-Path $PSScriptRoot 'extracted_m4a1_manifest.json'
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

# Clean any prior temporary torch files
Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $OutDir 'mod_torch_att*.png')

$Step = 32.0 / 3.0 # Exact 10.6666667 screen pixels per 1x game pixel in 2560x1440 workbench preview
$BgR = 52; $BgG = 47; $BgB = 44

function Load-GridPng {
  param([string]$RelPath)
  $full = Join-Path $Root $RelPath
  $bmp = [System.Drawing.Bitmap]::new($full)
  $w = $bmp.Width; $h = $bmp.Height
  $grid = @{}
  for ($y = 0; $y -lt $h; $y++) {
    for ($x = 0; $x -lt $w; $x++) {
      $c = $bmp.GetPixel($x, $y)
      if ($c.A -gt 20) {
        $grid["$x,$y"] = @([int]$c.R, [int]$c.G, [int]$c.B, [int]$c.A)
      }
    }
  }
  $bmp.Dispose()
  return @{ w = $w; h = $h; px = $grid }
}

function Sample-Cell {
  param([System.Drawing.Bitmap]$Bmp, [double]$Ox, [double]$Oy, [int]$Gx, [int]$Gy)
  $cx = [int][Math]::Round($Ox + ($Gx + 0.5) * $Step)
  $cy = [int][Math]::Round($Oy + ($Gy + 0.5) * $Step)
  if ($cx -lt 3 -or $cy -lt 3 -or $cx -ge ($Bmp.Width - 3) -or $cy -ge ($Bmp.Height - 3)) {
    return $null
  }
  $sr = 0; $sg = 0; $sb = 0; $n = 0
  for ($dy = -2; $dy -le 2; $dy++) {
    for ($dx = -2; $dx -le 2; $dx++) {
      $c = $Bmp.GetPixel($cx + $dx, $cy + $dy)
      $sr += $c.R; $sg += $c.G; $sb += $c.B; $n++
    }
  }
  $r = [int][Math]::Round($sr / $n)
  $g = [int][Math]::Round($sg / $n)
  $b = [int][Math]::Round($sb / $n)
  $bgDist = [Math]::Abs($r - $BgR) + [Math]::Abs($g - $BgG) + [Math]::Abs($b - $BgB)
  if ($bgDist -le 14) { return $null }
  return @($r, $g, $b, 255)
}

$m4Base = Load-GridPng 'public\sprites\overhaul\weapons\s_mod_m4_base_game.png'
$receiverSamples = @()
for ($y = 14; $y -le 17; $y++) {
  for ($x = 17; $x -le 25; $x++) {
    $k = "$x,$y"
    if ($m4Base.px.ContainsKey($k)) {
      $col = $m4Base.px[$k]
      $receiverSamples += @{ x = $x; y = $y; r = $col[0]; g = $col[1]; b = $col[2] }
    }
  }
}

$BmpCache = @{}
function Get-ScreenshotCanvas {
  param([string]$FileName)
  if ($BmpCache.ContainsKey($FileName)) { return $BmpCache[$FileName] }

  $bmp = [System.Drawing.Bitmap]::new((Join-Path $ScreenshotDir $FileName))
  $bgC = $bmp.GetPixel(700, 180)

  $minX = 9999; $maxX = 0; $minY = 9999; $maxY = 0
  for ($y = 200; $y -le 470; $y += 2) {
    for ($x = 760; $x -le 1520; $x += 2) {
      $c = $bmp.GetPixel($x, $y)
      $d = [Math]::Abs($c.R - $bgC.R) + [Math]::Abs($c.G - $bgC.G) + [Math]::Abs($c.B - $bgC.B)
      if ($d -gt 20) {
        if ($x -lt $minX) { $minX = $x }; if ($x -gt $maxX) { $maxX = $x }
        if ($y -lt $minY) { $minY = $y }; if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }

  $bestErr = 999999999
  $bestOx = 0.0; $bestOy = 0.0
  for ($oy = [double]($minY - 220); $oy -le [double]($maxY - 120); $oy += 2.0) {
    for ($ox = [double]($minX - 280); $ox -le [double]($maxX - 160); $ox += 2.0) {
      $err = 0
      foreach ($s in $receiverSamples) {
        $px = [int][Math]::Round($ox + ($s.x + 0.5) * $Step)
        $py = [int][Math]::Round($oy + ($s.y + 0.5) * $Step)
        if ($px -lt 0 -or $py -lt 0 -or $px -ge $bmp.Width -or $py -ge $bmp.Height) {
          $err += 10000; continue
        }
        $c = $bmp.GetPixel($px, $py)
        $err += [Math]::Abs($c.R - $s.r) + [Math]::Abs($c.G - $s.g) + [Math]::Abs($c.B - $s.b)
      }
      if ($err -lt $bestErr) {
        $bestErr = $err; $bestOx = $ox; $bestOy = $oy
      }
    }
  }
  $cOx = $bestOx; $cOy = $bestOy
  for ($oy = ($cOy - 2.5); $oy -le ($cOy + 2.5); $oy += 0.333) {
    for ($ox = ($cOx - 2.5); $ox -le ($cOx + 2.5); $ox += 0.333) {
      $err = 0
      foreach ($s in $receiverSamples) {
        $px = [int][Math]::Round($ox + ($s.x + 0.5) * $Step)
        $py = [int][Math]::Round($oy + ($s.y + 0.5) * $Step)
        $c = $bmp.GetPixel($px, $py)
        $err += [Math]::Abs($c.R - $s.r) + [Math]::Abs($c.G - $s.g) + [Math]::Abs($c.B - $s.b)
      }
      if ($err -lt $bestErr) {
        $bestErr = $err; $bestOx = $ox; $bestOy = $oy
      }
    }
  }

  $meanErr = [Math]::Round($bestErr / $receiverSamples.Count, 2)
  if ($meanErr -gt 12) {
    throw "Template match failed for $FileName (meanRGBDiff=$meanErr)"
  }

  $cells = @{}
  for ($gy = 0; $gy -lt 32; $gy++) {
    for ($gx = 0; $gx -lt 64; $gx++) {
      $pxVal = Sample-Cell -Bmp $bmp -Ox $bestOx -Oy $bestOy -Gx $gx -Gy $gy
      if ($null -ne $pxVal) {
        $cells["$gx,$gy"] = $pxVal
      }
    }
  }
  $bmp.Dispose()
  Write-Host ("Aligned $FileName -> origin=($([Math]::Round($bestOx,2)), $([Math]::Round($bestOy,2))), meanRGBDiff=$meanErr")
  $res = @{ cells = $cells; ox = $bestOx; oy = $bestOy }
  $BmpCache[$FileName] = $res
  return $res
}

function Save-1xRegion {
  param(
    [string]$ModId,
    [hashtable]$GridCells,
    [int]$MinX,
    [int]$MaxX,
    [int]$MinY,
    [int]$MaxY,
    [int]$AnchorX,
    [int]$AnchorY,
    [hashtable]$ExcludeMask = @{},
    [switch]$FlipVertical
  )
  $kept = @{}
  $tMinX = 999; $tMaxX = -1; $tMinY = 999; $tMaxY = -1
  for ($gy = $MinY; $gy -le $MaxY; $gy++) {
    for ($gx = $MinX; $gx -le $MaxX; $gx++) {
      $k = "$gx,$gy"
      if (-not $GridCells.ContainsKey($k)) { continue }
      if ($ExcludeMask.ContainsKey($k)) { continue }
      $kept[$k] = $GridCells[$k]
      if ($gx -lt $tMinX) { $tMinX = $gx }; if ($gx -gt $tMaxX) { $tMaxX = $gx }
      if ($gy -lt $tMinY) { $tMinY = $gy }; if ($gy -gt $tMaxY) { $tMaxY = $gy }
    }
  }
  if ($tMaxX -lt $tMinX) {
    throw "No pixels extracted for $ModId inside x=$MinX..$MaxX y=$MinY..$MaxY"
  }
  $w = $tMaxX - $tMinX + 1
  $h = $tMaxY - $tMinY + 1
  $xorig = $AnchorX - $tMinX
  $yorig = $(if ($FlipVertical) { $h } else { $AnchorY - $tMinY })

  $outBmp = [System.Drawing.Bitmap]::new($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  for ($y = 0; $y -lt $h; $y++) {
    for ($x = 0; $x -lt $w; $x++) {
      $gx = $tMinX + $x
      $srcY = $(if ($FlipVertical) { ($h - 1 - $y) } else { $y })
      $gy = $tMinY + $srcY
      $k = "$gx,$gy"
      if ($kept.ContainsKey($k)) {
        $c = $kept[$k]
        $outBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, $c[0], $c[1], $c[2]))
      } else {
        $outBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
      }
    }
  }
  $outFile = Join-Path $OutDir "${ModId}_game.png"
  $outBmp.Save($outFile, [System.Drawing.Imaging.ImageFormat]::Png)
  $outBmp.Dispose()

  Write-Host ("`n[$ModId] ${w}x${h} orig($xorig,$yorig)")
  for ($y = 0; $y -lt $h; $y++) {
    $line = ''
    $srcY = $(if ($FlipVertical) { ($h - 1 - $y) } else { $y })
    for ($x = 0; $x -lt $w; $x++) {
      $line += $(if ($kept.ContainsKey("$($tMinX+$x),$($tMinY+$srcY)")) { '#' } else { '.' })
    }
    Write-Host ("  " + $line)
  }

  return [ordered]@{
    path = "sprites/mods_ingame_extracted/${ModId}_game.png"
    w = $w
    h = $h
    xorig = $xorig
    yorig = $yorig
  }
}

function Add-SpriteMask {
  param([hashtable]$Mask, [string]$RelPath, [int]$PlaceX, [int]$PlaceY)
  $sp = Load-GridPng $RelPath
  foreach ($k in $sp.px.Keys) {
    $parts = $k.Split(',')
    $gx = $PlaceX + [int]$parts[0]
    $gy = $PlaceY + [int]$parts[1]
    $Mask["$gx,$gy"] = $true
  }
}

$sDefault = Get-ScreenshotCanvas '20261215044613_1.jpg'
$sGripFde = Get-ScreenshotCanvas '20261215045053_1.jpg'
$sGreen   = Get-ScreenshotCanvas '20261215045134_1.jpg'
$sFdeSup  = Get-ScreenshotCanvas '20261215045255_1.jpg'
$sSmr60   = Get-ScreenshotCanvas '20261215045325_1.jpg'
$sFg2     = Get-ScreenshotCanvas '20261215045327_1.jpg'
$sFg3     = Get-ScreenshotCanvas '20261215045328_1.jpg'
$sFg4     = Get-ScreenshotCanvas '20261215045329_1.jpg'
$sFg6     = Get-ScreenshotCanvas '20261215045335_1.jpg'
$sFg7Fde  = Get-ScreenshotCanvas '20261215045338_1.jpg'
$sFg7Blk  = Get-ScreenshotCanvas '20261215045340_1.jpg'
$sFullTac = Get-ScreenshotCanvas '20261215045431_1.jpg'

$maskDefault = @{}
Add-SpriteMask $maskDefault 'public\sprites\overhaul\weapons\s_mod_m4_base_game.png' 0 0
Add-SpriteMask $maskDefault 'public\sprites\overhaul\mods\s_mod_ar15_stock_1_game_f1_x10_y0_b1.png' 4 15
Add-SpriteMask $maskDefault 'public\sprites\overhaul\mods\s_mod_ar15_handguard_1_game.png' 28 12
Add-SpriteMask $maskDefault 'public\sprites\overhaul\mods\s_mod_ar15_barrel_1_game.png' 28 15

$maskGreen = @{}
Add-SpriteMask $maskGreen 'public\sprites\overhaul\weapons\s_mod_m4_base_game.png' 0 0
Add-SpriteMask $maskGreen 'public\sprites\overhaul\mods\s_mod_ar15_stock_green_game_f1_x10_y0_b1.png' 4 15
Add-SpriteMask $maskGreen 'public\sprites\overhaul\mods\s_mod_ar15_handguard_green_game.png' 28 12
Add-SpriteMask $maskGreen 'public\sprites\overhaul\mods\s_mod_ar15_barrel_1_game.png' 28 15

$maskFde = @{}
Add-SpriteMask $maskFde 'public\sprites\overhaul\weapons\s_mod_m4_base_game.png' 0 0
Add-SpriteMask $maskFde 'public\sprites\overhaul\mods\s_mod_ar15_handguard_3_game.png' 28 12
Add-SpriteMask $maskFde 'public\sprites\overhaul\mods\s_mod_ar15_barrel_2_game.png' 28 15

$maskSmr = @{}
Add-SpriteMask $maskSmr 'public\sprites\overhaul\weapons\s_mod_m4_base_game.png' 0 0
Add-SpriteMask $maskSmr 'public\sprites\overhaul\mods\s_mod_ar15_handguard_smr_game.png' 28 14
Add-SpriteMask $maskSmr 'public\sprites\overhaul\mods\s_mod_ar15_barrel_1_game.png' 28 15

$maskFullTac = @{}
Add-SpriteMask $maskFullTac 'public\sprites\overhaul\weapons\s_mod_m4_base_game.png' 0 0
Add-SpriteMask $maskFullTac 'public\sprites\overhaul\mods\s_mod_ar15_handguard_kac_game.png' 28 14
Add-SpriteMask $maskFullTac 'public\sprites\overhaul\mods\s_mod_ar15_barrel_2_game.png' 28 15

$manifest = [ordered]@{}

# 1. Iron sight
$manifest['mod_ar15_iron_sight'] = Save-1xRegion 'mod_ar15_iron_sight' $sDefault.cells 18 23 10 13 20 13 $maskDefault

# 2-4. Pistol Grips (`grip` at 18,19)
$manifest['mod_ar15_grip_1']     = Save-1xRegion 'mod_ar15_grip_1' $sDefault.cells 14 19 19 25 18 19 $maskDefault
$manifest['mod_ar15_grip_2']     = Save-1xRegion 'mod_ar15_grip_2' $sGripFde.cells 14 19 19 25 18 19 $maskDefault
$manifest['mod_ar15_grip_green'] = Save-1xRegion 'mod_ar15_grip_green' $sGreen.cells 14 19 19 25 18 19 $maskGreen

# 5-9. AR-15 Magazines (`magazine` at 22,20; tight x=22..27, y=20..26 avoids trigger guard & foregrips!)
$manifest['mod_ar15_magazine_30']         = Save-1xRegion 'mod_ar15_magazine_30' $sDefault.cells 22 27 20 26 22 20 $maskDefault
$manifest['mod_ar15_magazine_30_2']       = Save-1xRegion 'mod_ar15_magazine_30_2' $sFdeSup.cells 22 27 20 26 22 20 $maskFde
$manifest['mod_ar15_magazine_pmag_green'] = Save-1xRegion 'mod_ar15_magazine_pmag_green' $sGreen.cells 22 27 20 26 22 20 $maskGreen
$manifest['mod_ar15_magazine_60']         = Save-1xRegion 'mod_ar15_magazine_60' $sSmr60.cells 22 27 20 26 22 20 $maskSmr

# Generate PMAG Black from PMAG FDE recolored to dark polymer
$fdeMagBmp = [System.Drawing.Bitmap]::new((Join-Path $OutDir 'mod_ar15_magazine_30_2_game.png'))
$pmagBlkBmp = [System.Drawing.Bitmap]::new($fdeMagBmp.Width, $fdeMagBmp.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
for ($y = 0; $y -lt $fdeMagBmp.Height; $y++) {
  for ($x = 0; $x -lt $fdeMagBmp.Width; $x++) {
    $c = $fdeMagBmp.GetPixel($x, $y)
    if ($c.A -lt 20) {
      $pmagBlkBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0,0,0,0))
    } else {
      $lum = 0.299 * $c.R + 0.587 * $c.G + 0.114 * $c.B
      if ($lum -lt 95) { $col = [System.Drawing.Color]::FromArgb(255, 24, 28, 33) }
      elseif ($lum -lt 125) { $col = [System.Drawing.Color]::FromArgb(255, 36, 42, 49) }
      elseif ($lum -lt 148) { $col = [System.Drawing.Color]::FromArgb(255, 49, 57, 66) }
      else { $col = [System.Drawing.Color]::FromArgb(255, 65, 75, 86) }
      $pmagBlkBmp.SetPixel($x, $y, $col)
    }
  }
}
$pmagBlkBmp.Save((Join-Path $OutDir 'mod_ar15_magazine_pmag_game.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$fdeMagBmp.Dispose(); $pmagBlkBmp.Dispose()
$manifest['mod_ar15_magazine_pmag'] = [ordered]@{
  path = 'sprites/mods_ingame_extracted/mod_ar15_magazine_pmag_game.png'
  w = $manifest['mod_ar15_magazine_30_2'].w
  h = $manifest['mod_ar15_magazine_30_2'].h
  xorig = $manifest['mod_ar15_magazine_30_2'].xorig
  yorig = $manifest['mod_ar15_magazine_30_2'].yorig
}

# 10-11. KAC QDSS NT4 Suppressors (flush past barrel_2 tip x=49, y=15)
$manifest['mod_ar15_silencer_1'] = Save-1xRegion 'mod_ar15_silencer_1' $sFullTac.cells 50 61 14 17 49 15 $maskFullTac
$manifest['mod_ar15_silencer_2'] = Save-1xRegion 'mod_ar15_silencer_2' $sFdeSup.cells 50 62 14 16 49 15 $maskFde

# 12-18. Foregrips cleanly extracted directly from x=31..38, y=18..24 (zero #3B3330 at x<=30!)
$manifest['mod_foregrip_2']        = Save-1xRegion 'mod_foregrip_2' $sFg2.cells 31 38 18 24 34 18 $maskSmr
$manifest['mod_foregrip_3']        = Save-1xRegion 'mod_foregrip_3' $sFg3.cells 31 38 18 24 34 18 $maskSmr
$manifest['mod_foregrip_4']        = Save-1xRegion 'mod_foregrip_4' $sFg4.cells 31 38 18 24 34 18 $maskSmr
$manifest['mod_foregrip_6']        = Save-1xRegion 'mod_foregrip_6' $sFg6.cells 31 38 18 24 34 18 $maskSmr
$manifest['mod_foregrip_7_desert'] = Save-1xRegion 'mod_foregrip_7_desert' $sFg7Fde.cells 31 38 18 21 34 18 $maskSmr
$manifest['mod_foregrip_7']        = Save-1xRegion 'mod_foregrip_7' $sFg7Blk.cells 31 38 18 21 34 18 $maskSmr
$manifest['mod_foregrip_7_green']  = Save-1xRegion 'mod_foregrip_7_green' $sGreen.cells 30 37 18 21 33 18 $maskGreen

# 19-20. Green & Red Tactical Lasers (`att_4` top orientation right-side-up, `orig(3,2)`)
$manifest['mod_laser_verde'] = Save-1xRegion 'mod_laser_verde' $sGreen.cells 29 36 11 13 33 14 $maskGreen

$lvBmp = [System.Drawing.Bitmap]::new((Join-Path $OutDir 'mod_laser_verde_game.png'))
$lrBmp = [System.Drawing.Bitmap]::new($lvBmp.Width, $lvBmp.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
for ($y = 0; $y -lt $lvBmp.Height; $y++) {
  for ($x = 0; $x -lt $lvBmp.Width; $x++) {
    $c = $lvBmp.GetPixel($x, $y)
    if ($c.A -lt 20) {
      $lrBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0,0,0,0))
    } elseif ($c.G -gt ($c.R + 40) -and $c.G -gt ($c.B + 40)) {
      $lrBmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, 224, 48, 48))
    } else {
      $lrBmp.SetPixel($x, $y, $c)
    }
  }
}
$lrBmp.Save((Join-Path $OutDir 'mod_laser_rosso_game.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$lvBmp.Dispose(); $lrBmp.Dispose()
$manifest['mod_laser_rosso'] = [ordered]@{
  path = 'sprites/mods_ingame_extracted/mod_laser_rosso_game.png'
  w = $manifest['mod_laser_verde'].w
  h = $manifest['mod_laser_verde'].h
  xorig = $manifest['mod_laser_verde'].xorig
  yorig = $manifest['mod_laser_verde'].yorig
}

# 21-22. Torches (`mod_torch_1` from `att_4` top rail; `mod_torch_2` from `att_2` bottom rail unflipped!)
$manifest['mod_torch_1'] = Save-1xRegion 'mod_torch_1' $sFullTac.cells 35 43 11 13 39 14 $maskFullTac
# Exclude only `(39,19)` CQR FDE pixel so `(39..40,18)` flashlight clamp bar is preserved cleanly
$torch2Mask = @{ '39,19' = $true }
$manifest['mod_torch_2'] = Save-1xRegion 'mod_torch_2' $sFullTac.cells 39 44 18 19 42 18 $torch2Mask -FlipVertical

$manifest | ConvertTo-Json -Depth 4 | Set-Content -Path $ManifestPath -Encoding UTF8
Write-Host "`nAll 22 extracted sprites written cleanly to $ManifestPath"
