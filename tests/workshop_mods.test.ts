// ZERO WEB : ZAKOV — Whitelisted 4-Mod Workshop Integration & Modular Detach Tests
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MOD_WEAPON_IDS,
  MOD_WEAPON_MOD_IDS,
  PLAYABLE_WEAPON_IDS,
  VANILLA_WEAPON_IDS,
  ZEROWEB_AMMO,
  ZEROWEB_WEAPONS,
  ZEROWEB_WEAPON_MODS,
} from '../src/Data/generated/vanilla_catalog';
import {
  WORKSHOP_ITEM_NAMES,
  WORKSHOP_MOD_SPRITES,
  WORKSHOP_WEAPON_SPRITES,
} from '../src/Data/generated/workshop_catalog';
import {
  getModIngameSpriteSpec,
  getWeaponIngameSpriteSpec,
  getWeaponInvSpriteUrl,
} from '../src/Data/generated/sprite_catalog';
import {
  WORKBENCH_MODULAR_TUNING,
  canEquipMod,
  computeWorkbenchStats,
  equipWorkbenchMod,
  getCompatibleModsForSlot,
  getDefaultLoadout,
  getModRecord,
  getModularVisualState,
  getRealWeaponName,
  getSlotStatuses,
  getWorkbenchModRecords,
  getWorkbenchWeaponSummaries,
  removeWorkbenchMod,
} from '../src/CoreEngine/WorkbenchEngine';
import { getItem, ITEMS } from '../src/Data/items';

function countPngs(dir: string): number {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) total += countPngs(abs);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.png')) total++;
  }
  return total;
}

describe('Steam Workshop 4-Mod Whitelist Integration', () => {
  it('preserves 66 vanilla weapons + adds HK G11 2종 (68 total) and excludes 6 ZS 1.5 weapons & dummy_test_gun', () => {
    expect(VANILLA_WEAPON_IDS.length).toBe(66);
    expect(MOD_WEAPON_IDS).toEqual(['HK_G11', 'HK_G11_special']);
    expect(PLAYABLE_WEAPON_IDS.length).toBe(68);
    expect(getWorkbenchWeaponSummaries().length).toBe(68);
    expect(getWorkbenchModRecords().length).toBe(265);

    const excluded = ['ak_9', 'fn2000', 'val_heavy', 'hunt12', 'kbp_9a91', 'sr3mp', 'dummy_test_gun', 'HK_G11_specialTan'];
    for (const id of excluded) {
      expect(ZEROWEB_WEAPONS[id], `excluded weapon ${id} must not be present`).toBeUndefined();
    }
  });

  it('Priority 2 (3498157079): maps 55 overhaul weapon _base_game + 132 mod _game PNGs with vanilla fallback for remaining 11 weapons', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const overhaulWeapons = Object.entries(WORKSHOP_WEAPON_SPRITES).filter(([, v]) => v.source === 'overhaul');
    const overhaulIngameMods = Object.entries(WORKSHOP_MOD_SPRITES).filter(([, v]) => v.source === 'overhaul' && Boolean(v.ingame));

    expect(overhaulWeapons.length).toBe(55);
    expect(overhaulIngameMods.length).toBe(132);

    for (const [wid, entry] of overhaulWeapons) {
      expect(entry.ingame).toBeDefined();
      const abs = path.join(publicDir, entry.ingame!.path);
      expect(fs.existsSync(abs), `missing overhaul weapon PNG for ${wid}: ${entry.ingame!.path}`).toBe(true);
      expect(getWeaponIngameSpriteSpec(wid)?.isNativeModular).toBe(true);
    }

    for (const [mid, entry] of overhaulIngameMods) {
      const abs = path.join(publicDir, entry.ingame!.path);
      expect(fs.existsSync(abs), `missing overhaul mod _game PNG for ${mid}: ${entry.ingame!.path}`).toBe(true);
      expect(getModIngameSpriteSpec(mid)?.isNativeModular).toBe(true);
    }

    // 11 vanilla fallback weapons must cleanly resolve to public/sprites/weapons/ without crashing
    const fallbackWeapons = ['avt_40', 'famas', 'g36', 'pp91', 'rpk', 'santa_ak', 'sawed_off_double_shotgun', 'skorpion', 'sks', 'svt_40', 'toz34'];
    for (const wid of fallbackWeapons) {
      expect(getWeaponIngameSpriteSpec(wid)).toBeNull();
      expect(getWeaponInvSpriteUrl(wid)).toContain('sprites/weapons/');
    }

    // ItemSetName applied while preserving pinned test compatibility
    expect(WORKSHOP_ITEM_NAMES.ak_74).toBe('AK-74');
    expect(getRealWeaponName('vintar_bc')).toBe('VSS Vintorez');
  });

  it('Priority 3 (3586179887): applies WeaponRateOfFire.script ROF and fire_mode overrides', () => {
    expect(ZEROWEB_WEAPONS.m4a1.weapon.rate_of_fire).toBeCloseTo(4.31137, 5);
    expect(ZEROWEB_WEAPONS.ak_74.weapon.rate_of_fire).toBeCloseTo(5.53846, 5);
    expect(ZEROWEB_WEAPONS.as_val.weapon.rate_of_fire).toBeCloseTo(4.23529, 5);
    expect(ZEROWEB_WEAPONS.aa12.weapon.fire_mode).toBe('automatic');
    expect(ZEROWEB_WEAPONS.saiga12.weapon.fire_mode).toBe('automatic');
  });

  it('Priority 4 (3787997812 strictly after 3): applies VSS & AS VAL rebalance, handguard(28,13), no grip slot on VSS, and VAL mag stats', () => {
    expect(ZEROWEB_WEAPONS.as_val.weapon.damage).toBe(20);
    expect(ZEROWEB_WEAPONS.vintar_bc.weapon.ergo).toBe(75);
    expect(ZEROWEB_WEAPONS.vintar_bc.weapon.rate_of_fire).toBe(3); // Overrides 3586179887's 4.23529
    expect(ZEROWEB_WEAPONS.vintar_bc.weapon.recoil).toBe(40);

    const vssMods = ZEROWEB_WEAPONS.vintar_bc.weapon.mods!;
    expect(vssMods.handguard).toEqual({ default_id: 'mod_val_handguard_1', needed: false, x: 28, y: 13 });
    expect(vssMods.grip).toBeUndefined();

    const vssDefault = getDefaultLoadout('vintar_bc');
    expect(vssDefault.handguard).toBe('mod_val_handguard_1');

    // Handguard unlocks att_1, att_3, att_4 on VSS; grip slot remains disabled
    const vssStatuses = getSlotStatuses('vintar_bc', vssDefault);
    expect(vssStatuses.find((s) => s.id === 'att_1')?.unlockedBy).toBe('handguard');
    expect(vssStatuses.find((s) => s.id === 'att_3')?.unlockedBy).toBe('handguard');
    expect(vssStatuses.find((s) => s.id === 'att_4')?.unlockedBy).toBe('handguard');
    expect(vssStatuses.find((s) => s.id === 'grip')?.active).toBe(false);

    // VAL mags 1~3 compatible with vintar_bc; grip slot cannot be equipped on VSS even though mod records keep compatibility IDs
    for (const magId of ['mod_val_magazine_1', 'mod_val_magazine_2', 'mod_val_magazine_3']) {
      expect(canEquipMod('vintar_bc', 'magazine', magId, vssDefault)).toBe(true);
    }
    for (const gripId of ['mod_ak74_grip_2_b', 'mod_ak74_grip_2_y', 'mod_ar15_grip_3']) {
      expect(getModRecord(gripId)?.weaponIds).toContain('vintar_bc');
      expect(canEquipMod('vintar_bc', 'grip', gripId, vssDefault)).toBe(false);
    }

    // VAL mag stat adjustments
    const m1 = getModRecord('mod_val_magazine_1')!;
    const m2 = getModRecord('mod_val_magazine_2')!;
    const m3 = getModRecord('mod_val_magazine_3')!;
    expect([m1.ergo, m1.magazineSize, m1.reloadSpeed]).toEqual([0, 20, -25]);
    expect([m2.ergo, m2.magazineSize, m2.reloadSpeed]).toEqual([0, 30, 0]);
    expect([m3.ergo, m3.magazineSize, m3.reloadSpeed]).toEqual([4, 10, -40]);
  });

  it('Priority 5 (3771153058): adds HK_G11 & HK_G11_special, 14 mods, 33 PNGs, vanilla ammo links, and semi/auto raid stats without burst', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    expect(countPngs(path.join(publicDir, 'sprites', 'mods_g11'))).toBe(33);

    const g11 = ZEROWEB_WEAPONS.HK_G11;
    const g11s = ZEROWEB_WEAPONS.HK_G11_special;
    expect(g11.weapon.ammo).toBe('ammo_57x28');
    expect(ZEROWEB_AMMO[g11.weapon.ammo]).toBeDefined();
    expect(g11.weapon.damage).toBe(17);
    expect(g11.weapon.rate_of_fire).toBeCloseTo(7.826, 3);

    expect(g11s.weapon.ammo).toBe('ammo_127x55_ps');
    expect(ZEROWEB_AMMO[g11s.weapon.ammo]).toBeDefined();
    expect(g11s.weapon.damage).toBe(32);
    expect(g11s.weapon.rate_of_fire).toBe(6);

    expect(MOD_WEAPON_MOD_IDS.length).toBe(14);
    for (const mid of MOD_WEAPON_MOD_IDS) {
      expect(ZEROWEB_WEAPON_MODS[mid]).toBeDefined();
      const rec = getModRecord(mid);
      expect(rec).not.toBeNull();
      expect(rec!.ingameSprite).not.toBeNull();
      expect(fs.existsSync(path.join(publicDir, WORKSHOP_MOD_SPRITES[mid].ingame!.path))).toBe(true);
      expect(fs.existsSync(path.join(publicDir, WORKSHOP_MOD_SPRITES[mid].inv!.path))).toBe(true);
    }

    // Modern handguard unlocks att_1 & att_3 on HK_G11
    let g11Loadout = getDefaultLoadout('HK_G11');
    g11Loadout = equipWorkbenchMod('HK_G11', g11Loadout, 'handguard', 'G11K2_handguard_modern');
    const g11Att1 = getCompatibleModsForSlot('HK_G11', 'att_1', g11Loadout);
    expect(g11Att1.length).toBeGreaterThan(0);
    expect(computeWorkbenchStats('HK_G11', g11Loadout).magazine).toBe(40);

    // Raid catalog integration: semi/auto only (Burst_Fire.script 3-round burst excluded)
    expect(ITEMS.HK_G11).toBeDefined();
    expect(ITEMS.HK_G11_special).toBeDefined();
    expect(getItem('HK_G11').weapon?.modes).toEqual(['semi', 'auto']);
    expect(getItem('HK_G11_special').weapon?.modes).toEqual(['semi', 'auto']);
    expect(getItem('HK_G11').weapon?.modes).not.toContain('burst');
    expect(getItem('ammo_57x28_FMJ').ammo?.caliber).toBe('57x28');
    expect(getItem('ammo_127x55_PS').ammo?.caliber).toBe('127x55');
  });

  it('cleanly sets isEquipped=false when detaching scope, handguard, barrel, stock, or magazine on native modular rifles', () => {
    // M4A1 full disassembly sequence
    let m4 = getDefaultLoadout('m4a1');
    m4 = removeWorkbenchMod('m4a1', m4, 'scope');
    m4 = removeWorkbenchMod('m4a1', m4, 'handguard');
    m4 = removeWorkbenchMod('m4a1', m4, 'barrel');
    m4 = removeWorkbenchMod('m4a1', m4, 'stock');
    m4 = removeWorkbenchMod('m4a1', m4, 'magazine');

    const visM4 = getModularVisualState('m4a1', m4);
    for (const s of ['scope', 'handguard', 'barrel', 'stock', 'magazine'] as const) {
      const slotVis = visM4.find((v) => v.slot === s)!;
      expect(slotVis.isEquipped).toBe(false);
      expect(slotVis.isRemoved).toBe(true);
    }

    // VSS scope detach
    let vss = getDefaultLoadout('vintar_bc');
    vss = removeWorkbenchMod('vintar_bc', vss, 'scope');
    const visVss = getModularVisualState('vintar_bc', vss);
    expect(visVss.find((v) => v.slot === 'scope')?.isEquipped).toBe(false);
    expect(visVss.find((v) => v.slot === 'handguard')?.isEquipped).toBe(true);
  });

  it('normalizes fallback AR-15 / curved inventory magazines and configures precision sprite overrides', () => {
    expect(WORKBENCH_MODULAR_TUNING.fallbackMagTopCropRatio).toBeGreaterThanOrEqual(0.18);
    expect(WORKBENCH_MODULAR_TUNING.fallbackMagTopCropRatio).toBeLessThanOrEqual(0.32);
    for (const arMagId of [
      'mod_ar15_magazine_30',
      'mod_ar15_magazine_30_2',
      'mod_ar15_magazine_pmag',
      'mod_ar15_magazine_pmag_green',
    ]) {
      expect(WORKBENCH_MODULAR_TUNING.fallbackMagFlipXIds).toContain(arMagId);
    }
    expect(WORKBENCH_MODULAR_TUNING.fallbackMagFlipXIds).not.toContain('mod_ak74_magazine_s_3');

    const ov = WORKBENCH_MODULAR_TUNING.fallbackModOverrides;
    for (const key of [
      'mod_ar15_magazine_60',
      'mod_ar15_iron_sight',
      'mod_ak74_sight_1',
      'mod_val_handguard_1',
      'mod_laser_verde',
      'mod_groza_barrel_2',
      'mod_groza_barrel_3',
      'mod_rpk_magazine',
    ]) {
      expect(ov[key], `override missing for ${key}`).toBeDefined();
    }
    expect(ov.mod_ar15_iron_sight.offsetX).toBeLessThan(0);
    expect(ov.mod_ak74_sight_1.offsetX).toBeLessThan(0);
  });

  it('provides screenshot-extracted 1x _game sprites for all 22 M4A1-compatible missing parts', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const extractedIds = [
      'mod_ar15_iron_sight',
      'mod_ar15_grip_1',
      'mod_ar15_grip_2',
      'mod_ar15_grip_green',
      'mod_ar15_magazine_30',
      'mod_ar15_magazine_30_2',
      'mod_ar15_magazine_pmag',
      'mod_ar15_magazine_pmag_green',
      'mod_ar15_magazine_60',
      'mod_ar15_silencer_1',
      'mod_ar15_silencer_2',
      'mod_foregrip_2',
      'mod_foregrip_3',
      'mod_foregrip_4',
      'mod_foregrip_6',
      'mod_foregrip_7',
      'mod_foregrip_7_desert',
      'mod_foregrip_7_green',
      'mod_laser_verde',
      'mod_laser_rosso',
      'mod_torch_1',
      'mod_torch_2',
    ];
    for (const mid of extractedIds) {
      const spec = getModIngameSpriteSpec(mid);
      expect(spec, `missing extracted 1x _game spec for ${mid}`).not.toBeNull();
      expect(spec!.w).toBeGreaterThan(0);
      expect(spec!.h).toBeGreaterThan(0);
      expect(spec!.path).toContain('sprites/mods_ingame_extracted/');
      expect(fs.existsSync(path.join(publicDir, spec!.path))).toBe(true);
    }
  });
});
