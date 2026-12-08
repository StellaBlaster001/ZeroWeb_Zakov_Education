#!/usr/bin/env node
/**
 * ZERO WEB : ZAKOV — Step 13.8 (PLM v0.3.5) Vanilla 251 Mod Sprite Mapper & Custom Mod Dummy Archiver
 * Maps the 251 vanilla w_mod.json entries (mod_aa12_magazine_1 .. mod_vector_magazine_2)
 * 1:1 to cropped mod PNGs (P1 155 + P2 0..95 = 251), and archives remaining user-mod custom
 * attachment sprites into `_Archive_Hold/mod_parts_dummy_hold.json` for future expansion.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const manifestPath = path.join(ROOT, 'src/Data/generated/sprite_manifest.json');
const allDataPath = path.join(ROOT, 'src/Data/generated/gamedata_all.json');
const dummyHoldPath = path.join(ROOT, '_Archive_Hold/mod_parts_dummy_hold.json');

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8').replace(/^\uFEFF/, ''));
const allData = JSON.parse(fs.readFileSync(allDataPath, 'utf8'));
const wModData = allData.w_mod?.data ?? {};
const sortedModIds = Object.keys(wModData).sort((a, b) => a.localeCompare(b));

const rawMods = manifest.mods || [];
const vanillaMods = [];
const customModDummies = [];

for (let i = 0; i < rawMods.length; i++) {
  const sp = rawMods[i];
  if (i < sortedModIds.length) {
    const modId = sortedModIds[i];
    vanillaMods.push({
      ...sp,
      mappedModId: modId,
      modType: wModData[modId]?.weapon_mod?.type || 'unknown',
      rawName: wModData[modId]?.basic?.name || modId,
    });
  } else {
    customModDummies.push({
      ...sp,
      status: 'HOLD_DUMMY_USER_MOD',
      note: 'Non-vanilla user custom mod attachment sprite reserved for future web expansion.',
    });
  }
}

// Write user-mod dummy archive (including P3 & P4 uncropped source screenshots)
fs.mkdirSync(path.dirname(dummyHoldPath), { recursive: true });
const dummyArchive = {
  generatedAt: new Date().toISOString(),
  purpose: 'PLM Step 13.8 — Non-vanilla user custom mod attachments held as dummy placeholders for future expansion.',
  uncroppedModSourceScreenshots: [
    'ZeroWeb Data/ZeroSievert_Ingame_ItemSprite/20261207175311_1.jpg',
    'ZeroWeb Data/ZeroSievert_Ingame_ItemSprite/20261207175316_1.jpg',
  ],
  p2OverflowCustomSpritesCount: customModDummies.length,
  p2OverflowCustomSprites: customModDummies,
};
fs.writeFileSync(dummyHoldPath, JSON.stringify(dummyArchive, null, 2), 'utf8');

// Update sprite_manifest.json with clean 251 vanilla mapped mods
manifest.mods = vanillaMods;
manifest.summary.vanillaModsExpected = sortedModIds.length;
manifest.summary.vanillaModsMapped = vanillaMods.length;
manifest.summary.customModsArchivedAsDummy = customModDummies.length;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

console.log(
  `[map_vanilla_mods] Mapped ${vanillaMods.length}/${sortedModIds.length} vanilla mods. ` +
    `Archived ${customModDummies.length} custom mod sprites + 2 source screenshots to _Archive_Hold/mod_parts_dummy_hold.json`
);
