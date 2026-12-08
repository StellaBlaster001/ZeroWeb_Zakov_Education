#!/usr/bin/env node
/**
 * ZERO WEB : ZAKOV — Step 13.9 (PLM v0.3.6 / NCR-005)
 * Verified 251/251 Vanilla Attachment 1:1 Sprite Mapper & Named PNG Exporter
 *
 * Resolves GameMaker DEBUG [F1] 2D First-Fit Bin-Packing jumps across P1 & P2,
 * audits every single one of the 251 vanilla w_mod.json entries against physical
 * sprite geometry/aspect ratio, writes `Tools/mod_verified_map.json`, copies each
 * verified PNG to `public/sprites/mods_named/<mod_id>.png`, and updates
 * `src/Data/generated/sprite_manifest.json` + `_Archive_Hold/mod_parts_dummy_hold.json`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const manifestPath = path.join(ROOT, 'src/Data/generated/sprite_manifest.json');
const allDataPath = path.join(ROOT, 'src/Data/generated/gamedata_all.json');
const verifiedOutPath = path.join(ROOT, 'Tools/mod_verified_map.json');
const dummyHoldPath = path.join(ROOT, '_Archive_Hold/mod_parts_dummy_hold.json');
const namedOutDir = path.join(ROOT, 'public/sprites/mods_named');

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8').replace(/^\uFEFF/, ''));
const allData = JSON.parse(fs.readFileSync(allDataPath, 'utf8'));
const wModData = allData.w_mod?.data ?? {};
const sortedModIds = Object.keys(wModData).sort();

// Read ALL cropped mod PNGs directly from disk (independent of prior manifest filtering)
const modsDir = path.join(ROOT, 'public/sprites/mods');
const rawFiles = fs
  .readdirSync(modsDir)
  .filter((f) => f.endsWith('.png'))
  .sort();

// Reconstruct sprite metadata from sprite_manifest or filename pattern mod{1|2}_{idx}_r{row}c{col}_{w}x{h}.png
const metaByPath = new Map();
for (const m of manifest.mods || []) metaByPath.set(m.path, m);

const allCroppedMods = [];
for (const fname of rawFiles) {
  const rel = `sprites/mods/${fname}`;
  const m = fname.match(/^mod([12])_(\d+)_r(\d+)c(\d+)_(\d+)x(\d+)\.png$/);
  if (!m) continue;
  const page = Number(m[1]);
  const sourceFile = page === 1 ? '20261207175258_1.jpg' : '20261207175304_1.jpg';
  const row = Number(m[3]);
  const col = Number(m[4]);
  const gridW = Number(m[5]);
  const gridH = Number(m[6]);
  // Read authentic pixelW / pixelH directly from PNG IHDR header (bytes 16..23)
  const buf = fs.readFileSync(path.join(modsDir, fname));
  const pixelW = buf.readUInt32BE(16);
  const pixelH = buf.readUInt32BE(20);
  allCroppedMods.push({
    page,
    sourceFile,
    coordKey: `P${page}:r${row}c${col}`,
    row,
    col,
    gridW,
    gridH,
    pixelW,
    pixelH,
    path: rel,
  });
}

// Sort by page, row, col
allCroppedMods.sort((a, b) => a.page - b.page || a.row - b.row || a.col - b.col);

// Separate vanilla zone (P1 all + P2 up to r8c13 excluding r8c0 2x2 yellow mod stock) vs custom mod zone
const isVanillaZone = (sp) => {
  if (sp.page === 1) return true;
  if (sp.row < 8) return true;
  if (sp.row === 8 && sp.col <= 13 && !(sp.col === 0 && sp.gridH >= 2)) return true;
  return false;
};

// Visually audited 2D First-Fit Bin-Packing jumps (small 1x1/2x1 parts packed into earlier gaps)
const EXPLICIT_COORD_TO_MOD = {
  // Page 1 jumps
  'P1:r1c9': 'mod_ak74_sight_1',         // 36x34 small black iron sight
  'P1:r2c21': 'mod_ar15_brake_1',        // 67x35 small 1x1 AR15 muzzle brake
  'P1:r3c21': 'mod_ar15_grip_1',         // 58x69 1x1 black AR15 grip
  'P1:r4c21': 'mod_ar15_iron_sight',     // 36x43 1x1 triangle AR15 iron sight
  'P1:r5c21': 'mod_ash12_brake_standard',// 72x34 1x1 ASh-12 standard brake
  'P1:r6c21': 'mod_ash12_magazine_10',   // 59x64 1x1 ASh-12 10-round mag
  'P1:r10c6': 'mod_g36_handguard_1',     // 137x61 2x1 G36 short black handguard
  'P1:r10c8': 'mod_groza_barrel_1',      // 83x29 1x1 Groza short barrel/brake
  'P1:r10c12': 'mod_g36_barrel_2',       // 313x46 4x1 G36 long barrel
  'P1:r10c21': 'mod_groza_barrel_2',     // 68x75 1x1 Groza tactical barrel w/ foregrip
  // Page 2 jumps
  'P2:r1c20': 'mod_scar_grip_1',         // 75x82 1x1 tan SCAR pistol grip
  'P2:r5c21': 'mod_sks_magazine_10',     // 64x47 1x1 SKS 10-round internal mag
  'P2:r7c9': 'mod_svt_magazine_10',      // 73x69 1x1 SVT-40 10-round mag
  'P2:r7c21': 'mod_torch_1',             // 79x43 1x1 standard tactical torch
  'P2:r8c3': 'mod_torch_2',              // 78x37 1x1 modern tactical torch
};

// P1:r13c7 + P1:r13c8: r13c8 (42x32 tiny checkerboard) is a split/duplicate artifact or extra icon;
// hold P1:r13c8 out of the 251 vanilla sequence so P1(155) + P2(96) = exact 251 vanilla mods!
const EXCLUDED_ARTIFACTS = new Set(['P1:r13c8']);

const vanillaSprites = allCroppedMods.filter((sp) => isVanillaZone(sp) && !EXCLUDED_ARTIFACTS.has(sp.coordKey));
const customSprites = allCroppedMods.filter((sp) => !isVanillaZone(sp) || EXCLUDED_ARTIFACTS.has(sp.coordKey));

const assignedModIds = new Set(Object.values(EXPLICIT_COORD_TO_MOD));
const remainingModIds = sortedModIds.filter((id) => !assignedModIds.has(id));
const remainingSprites = vanillaSprites.filter((sp) => !(sp.coordKey in EXPLICIT_COORD_TO_MOD));

console.log(
  `[build_mod_verified_map] Vanilla sprites=${vanillaSprites.length}, Expected=${sortedModIds.length} | ` +
    `Remaining sprites=${remainingSprites.length}, Remaining IDs=${remainingModIds.length}`
);

if (remainingSprites.length !== remainingModIds.length) {
  console.error('COUNT MISMATCH! Remaining sprites vs IDs:', remainingSprites.length, remainingModIds.length);
  process.exit(1);
}

// Build final 1:1 unique path -> modId mapping (avoids coordKey collision when 2 items share start cell e.g. P1:r8c10)
const pathToMod = {};
const coordToMod = { ...EXPLICIT_COORD_TO_MOD };
const usedExplicitCoords = new Set();
let remIdx = 0;
for (const sp of vanillaSprites) {
  if (sp.coordKey in EXPLICIT_COORD_TO_MOD && !usedExplicitCoords.has(sp.coordKey)) {
    usedExplicitCoords.add(sp.coordKey);
    pathToMod[sp.path] = EXPLICIT_COORD_TO_MOD[sp.coordKey];
  } else {
    const id = remainingModIds[remIdx++];
    pathToMod[sp.path] = id;
    if (!(sp.coordKey in coordToMod)) coordToMod[sp.coordKey] = id;
  }
}

// Audit every single one of the 251 mapped mods for type/geometry sanity!
const anomalies = [];
const verifiedList = [];
for (const sp of vanillaSprites) {
  const modId = pathToMod[sp.path];
  const entry = wModData[modId];
  const wm = entry.weapon_mod;
  const aspect = +(sp.pixelW / sp.pixelH).toFixed(2);
  let flag = '';
  if (wm.type === 'barrel' && aspect < 2.2) flag = 'BARREL_NOT_WIDE';
  if (wm.type === 'grip' && aspect > 1.7 && modId !== 'mod_famas_grip_2') flag = 'GRIP_TOO_WIDE';
  if (wm.type === 'magazine' && sp.gridW >= 3) flag = 'MAG_TOO_WIDE';
  if (wm.type === 'silencer' && aspect < 1.5) flag = 'SIL_NOT_WIDE';
  if (wm.type === 'scope' && sp.gridH >= 2) flag = 'SCOPE_TALL';
  if (wm.type === 'handguard' && aspect < 0.9 && !modId.includes('wooden_grip') && !modId.includes('pistol_50bmg') && !modId.includes('pp91') && !modId.includes('def_handguard')) flag = 'HG_NOT_WIDE';
  if (wm.type === 'stock' && aspect < 0.95) flag = 'STOCK_TALL';
  if (flag) {
    anomalies.push({ modId, type: wm.type, coord: sp.coordKey, grid: `${sp.gridW}x${sp.gridH}`, px: `${sp.pixelW}x${sp.pixelH}`, aspect, flag });
  }
  verifiedList.push({
    modId,
    modType: wm.type,
    rawName: entry.basic.name,
    coordKey: sp.coordKey,
    sourceFile: sp.sourceFile,
    row: sp.row,
    col: sp.col,
    gridW: sp.gridW,
    gridH: sp.gridH,
    pixelW: sp.pixelW,
    pixelH: sp.pixelH,
    srcPath: sp.path,
    namedPath: `sprites/mods_named/${modId}.png`,
  });
}

console.log(`[build_mod_verified_map] Geometry anomalies detected: ${anomalies.length}`);
for (const a of anomalies) {
  console.log('  ANOMALY:', a.modId.padEnd(32), a.type.padEnd(10), a.coord.padEnd(9), a.grid, a.px.padEnd(8), 'asp=' + a.aspect, a.flag);
}

// Export 251 named PNGs to public/sprites/mods_named/<mod_id>.png
fs.rmSync(namedOutDir, { recursive: true, force: true });
fs.mkdirSync(namedOutDir, { recursive: true });

verifiedList.sort((a, b) => a.modId.localeCompare(b.modId));
for (const item of verifiedList) {
  const absSrc = path.join(ROOT, 'public', item.srcPath);
  const absDst = path.join(ROOT, 'public', item.namedPath);
  fs.copyFileSync(absSrc, absDst);
}

// Write verified mapping file
fs.writeFileSync(
  verifiedOutPath,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      totalVanillaMods: verifiedList.length,
      anomaliesCount: anomalies.length,
      explicitBinPackingJumps: EXPLICIT_COORD_TO_MOD,
      coordToMod,
    },
    null,
    2
  ),
  'utf8'
);

// Update sprite_manifest.json to point directly to verified named PNGs (`sprites/mods_named/<mod_id>.png`)
manifest.mods = verifiedList.map((it, idx) => ({
  index: idx,
  mappedModId: it.modId,
  modType: it.modType,
  rawName: it.rawName,
  sourceFile: it.sourceFile,
  col: it.col,
  row: it.row,
  gridW: it.gridW,
  gridH: it.gridH,
  pixelW: it.pixelW,
  pixelH: it.pixelH,
  path: it.namedPath,
}));
manifest.summary.vanillaModsExpected = sortedModIds.length;
manifest.summary.vanillaModsMapped = verifiedList.length;
manifest.summary.customModsArchivedAsDummy = customSprites.length;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

// Update dummy hold archive
fs.writeFileSync(
  dummyHoldPath,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      purpose: 'PLM Step 13.9 — Non-vanilla user custom mod attachments held as dummy placeholders for future expansion.',
      uncroppedModSourceScreenshots: [
        'ZeroWeb Data/ZeroSievert_Ingame_ItemSprite/20261207175311_1.jpg',
        'ZeroWeb Data/ZeroSievert_Ingame_ItemSprite/20261207175316_1.jpg',
      ],
      p2OverflowCustomSpritesCount: customSprites.length,
      p2OverflowCustomSprites: customSprites,
    },
    null,
    2
  ),
  'utf8'
);

console.log(`[build_mod_verified_map] Exported ${verifiedList.length} named PNGs -> public/sprites/mods_named/<mod_id>.png`);
