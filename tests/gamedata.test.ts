// ZERO WEB : ZAKOV — Step 11 (PLM v0.2.0) ZeroWeb Data 46+1 JSON Integrity Tests
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SPRITE_MANIFEST,
  getVanillaWeaponSpriteEntry,
} from '../src/Data/generated/sprite_catalog';
import {
  VANILLA_PLACEHOLDER_WEAPON_IDS,
  VANILLA_WEAPON_IDS,
  ZEROWEB_AMMO,
  ZEROWEB_ARMOR,
  ZEROWEB_BACKPACKS,
  ZEROWEB_BARTER,
  ZEROWEB_BASE_KITS,
  ZEROWEB_COMPILE_REPORT,
  ZEROWEB_CONSUMABLES,
  ZEROWEB_DATASET_KEYS,
  ZEROWEB_GRENADES,
  ZEROWEB_INJECTORS,
  ZEROWEB_KEYS,
  ZEROWEB_MEDICATIONS,
  ZEROWEB_NPCS,
  ZEROWEB_TRADERS,
  ZEROWEB_WEAPONS,
  ZEROWEB_WEAPON_MODS,
} from '../src/Data/generated/vanilla_catalog';

describe('ZeroWeb Data Compiled Bundle (PLM v0.2.0 / TC-005)', () => {
  it('compiles all 46 root JSONs + _game/gamedata_order.json with 0 failures', () => {
    expect(ZEROWEB_COMPILE_REPORT.rootJsonFiles).toBe(46);
    expect(ZEROWEB_COMPILE_REPORT.totalFiles).toBe(47);
    expect(ZEROWEB_COMPILE_REPORT.parsedOk).toBe(47);
    expect(ZEROWEB_COMPILE_REPORT.failed).toBe(0);
    expect(ZEROWEB_COMPILE_REPORT.standardJsonFailuresFixed).toBe(15);
    expect(ZEROWEB_DATASET_KEYS.length).toBe(47);
  });

  it('indexes playable vanilla weapons from aa12 to vintar_bc (VSS) excluding placeholders', () => {
    expect(VANILLA_WEAPON_IDS[0]).toBe('aa12');
    expect(VANILLA_WEAPON_IDS[VANILLA_WEAPON_IDS.length - 1]).toBe('vintar_bc');
    expect(VANILLA_WEAPON_IDS.length).toBe(66);
    expect(VANILLA_PLACEHOLDER_WEAPON_IDS).toEqual(['no_item', 'no_weapon']);
    expect(VANILLA_WEAPON_IDS).not.toContain('no_item');
    expect(VANILLA_WEAPON_IDS).not.toContain('no_weapon');

    for (const id of VANILLA_WEAPON_IDS) {
      const w = ZEROWEB_WEAPONS[id];
      expect(w, `missing weapon ${id}`).toBeDefined();
      expect(w.basic?.name, `missing basic.name for ${id}`).toBeTruthy();
      expect(typeof w.weapon?.damage, `missing damage for ${id}`).toBe('number');
    }
  });

  it('contains complete catalog entries across all major gameplay categories', () => {
    expect(Object.keys(ZEROWEB_WEAPON_MODS).length).toBeGreaterThanOrEqual(250);
    expect(Object.keys(ZEROWEB_AMMO).length).toBe(45);
    expect(Object.keys(ZEROWEB_ARMOR).length).toBeGreaterThanOrEqual(50);
    expect(Object.keys(ZEROWEB_BACKPACKS).length).toBe(24);
    expect(Object.keys(ZEROWEB_CONSUMABLES).length).toBe(49);
    expect(Object.keys(ZEROWEB_MEDICATIONS).length).toBe(11);
    expect(Object.keys(ZEROWEB_INJECTORS).length).toBe(7);
    expect(Object.keys(ZEROWEB_GRENADES).length).toBe(7);
    expect(Object.keys(ZEROWEB_BARTER).length).toBe(222);
    expect(Object.keys(ZEROWEB_KEYS).length).toBe(18);
    expect(Object.keys(ZEROWEB_NPCS).length).toBe(126);
    expect(Object.keys(ZEROWEB_TRADERS).length).toBeGreaterThanOrEqual(10);
    expect(Object.keys(ZEROWEB_BASE_KITS).length).toBe(32);
  });

  it('verifies ammo cross-references for playable vanilla weapons', () => {
    const missingAmmo: string[] = [];
    for (const id of VANILLA_WEAPON_IDS) {
      const ammoId = ZEROWEB_WEAPONS[id].weapon.ammo;
      if (ammoId && !ZEROWEB_AMMO[ammoId]) {
        missingAmmo.push(`${id}->${ammoId}`);
      }
    }
    expect(missingAmmo).toEqual([]);
  });
});

describe('Cropped Sprite Manifest & PNG Assets (PLM v0.2.5 / TC-006)', () => {
  it('extracts exactly 66 vanilla weapons (aa12..vintar_bc) with valid PNG files on disk', () => {
    expect(SPRITE_MANIFEST.summary.vanillaWeaponsExpected).toBe(66);
    expect(SPRITE_MANIFEST.summary.vanillaWeaponsExtracted).toBe(66);
    expect(SPRITE_MANIFEST.weapons.length).toBe(66);
    expect(getVanillaWeaponSpriteEntry('aa12')?.path).toContain('sprites/weapons/');
    expect(getVanillaWeaponSpriteEntry('vintar_bc')?.path).toContain('sprites/weapons/');

    const publicDir = path.resolve(process.cwd(), 'public');
    for (const entry of SPRITE_MANIFEST.weapons) {
      const abs = path.join(publicDir, entry.path);
      expect(fs.existsSync(abs), `missing weapon sprite ${entry.path}`).toBe(true);
      expect(fs.statSync(abs).size, `empty weapon sprite ${entry.path}`).toBeGreaterThan(100);
    }
    expect(fs.existsSync(path.join(publicDir, 'sprite_audit.html'))).toBe(true);
  });

  it('extracts ammo/grenade and weapon mod sprite sheets cleanly', () => {
    expect(SPRITE_MANIFEST.summary.ammoAndGrenadesExtracted).toBeGreaterThanOrEqual(52);
    expect(SPRITE_MANIFEST.summary.modsPages1And2Extracted).toBeGreaterThanOrEqual(250);
    expect(SPRITE_MANIFEST.summary.totalSpritesExtracted).toBeGreaterThanOrEqual(450);
  });
});
