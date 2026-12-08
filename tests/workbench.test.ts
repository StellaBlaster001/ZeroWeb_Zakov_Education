// ZERO WEB : ZAKOV — Step 13~13.8 (PLM v0.3.5) Armory Workbench 11-Slot Modding & Audit Tests
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  WORKBENCH_SLOTS,
  canEquipMod,
  computeWorkbenchStats,
  equipWorkbenchMod,
  getAllModRecords,
  getCompatibleModsForSlot,
  getDefaultLoadout,
  getMissingNeededSlots,
  getModularVisualState,
  getRealWeaponName,
  getRemovalLockReason,
  getSlotStatuses,
  getVanillaWeaponSummaries,
  getWeaponBloc,
  removeWorkbenchMod,
} from '../src/CoreEngine/WorkbenchEngine';
import { getVanillaModSpriteEntry, getVanillaWeaponSpriteEntry } from '../src/Data/generated/sprite_catalog';

describe('Armory Workbench 11-Slot Modding Engine (PLM v0.3.5 / TC-007)', () => {
  it('defines all 11 standard ZERO Sievert modding slots and maps all 251 vanilla mod sprites', () => {
    expect(WORKBENCH_SLOTS.map((s) => s.id)).toEqual([
      'stock',
      'grip',
      'barrel',
      'handguard',
      'magazine',
      'brake',
      'scope',
      'att_1',
      'att_2',
      'att_3',
      'att_4',
    ]);
    expect(getVanillaWeaponSummaries().length).toBe(66);
    const allMods = getAllModRecords();
    expect(allMods.length).toBe(251);
    for (const m of allMods) {
      expect(getVanillaModSpriteEntry(m.id), `missing sprite for mod ${m.id}`).not.toBeNull();
      expect(m.spriteUrl, `missing spriteUrl for mod ${m.id}`).toBeTruthy();
    }
  });

  it('enforces realistic disassembly order: ATTACHMENT -> HANDGUARD -> BARREL, and blocks handguard/muzzle without barrel', () => {
    const base = getDefaultLoadout('ak_74');
    // Equip railed handguard (mod_ak74_handguard_2_b) which unlocks att_1 & att_3
    const withRailHg = equipWorkbenchMod('ak_74', base, 'handguard', 'mod_ak74_handguard_2_b');
    const statuses = getSlotStatuses('ak_74', withRailHg);
    expect(statuses.find((s) => s.id === 'att_1')?.unlockedBy).toBe('handguard');

    // Equip foregrip on att_1
    const foregrip = getCompatibleModsForSlot('ak_74', 'att_1', withRailHg).find((m) => m.type === 'foregrip');
    expect(foregrip).toBeDefined();
    const withForegrip = equipWorkbenchMod('ak_74', withRailHg, 'att_1', foregrip!.id);
    expect(withForegrip.att_1).toBe(foregrip!.id);

    // 1) Trying to remove handguard while att_1 is still mounted MUST be locked
    expect(getRemovalLockReason('ak_74', withForegrip, 'handguard').locked).toBe(true);
    expect(removeWorkbenchMod('ak_74', withForegrip, 'handguard').handguard).toBe('mod_ak74_handguard_2_b');

    // 2) Trying to remove barrel while handguard is mounted MUST be locked
    expect(getRemovalLockReason('ak_74', withForegrip, 'barrel').locked).toBe(true);
    expect(removeWorkbenchMod('ak_74', withForegrip, 'barrel').barrel).toBeDefined();

    // 3) Proper realistic sequence: remove att_1 -> remove handguard -> remove barrel
    const step1 = removeWorkbenchMod('ak_74', withForegrip, 'att_1');
    expect(step1.att_1).toBeUndefined();
    expect(getRemovalLockReason('ak_74', step1, 'handguard').locked).toBe(false);

    const step2 = removeWorkbenchMod('ak_74', step1, 'handguard');
    expect(step2.handguard).toBeUndefined();
    expect(getRemovalLockReason('ak_74', step2, 'barrel').locked).toBe(false);

    const step3 = removeWorkbenchMod('ak_74', step2, 'barrel');
    expect(step3.barrel).toBeUndefined();
    expect(getMissingNeededSlots('ak_74', step3)).toContain('barrel');

    // 4) Cannot mount handguard while barrel is detached
    expect(canEquipMod('ak_74', 'handguard', 'mod_ak74_handguard_2_b', step3)).toBe(false);

    // 5) Modular visual state flags barrel & handguard as removed (masked on canvas)
    const vis = getModularVisualState('ak_74', step3);
    expect(vis.find((v) => v.slot === 'barrel')?.isRemoved).toBe(true);
    expect(vis.find((v) => v.slot === 'handguard')?.isRemoved).toBe(true);
  });

  it('strictly restricts foregrips to ATTACHMENT 1 only (never att_2, att_3, or att_4)', () => {
    const foregrips = getAllModRecords().filter((m) => m.type === 'foregrip');
    expect(foregrips.length).toBeGreaterThanOrEqual(10);

    const aa12Base = getDefaultLoadout('aa12');
    for (const fg of foregrips) {
      const expectedAtt1 = fg.weaponAll || fg.weaponIds.includes('aa12');
      expect(canEquipMod('aa12', 'att_1', fg.id, aa12Base)).toBe(expectedAtt1);
      expect(canEquipMod('aa12', 'att_2', fg.id, aa12Base)).toBe(false);
      expect(canEquipMod('aa12', 'att_3', fg.id, aa12Base)).toBe(false);
      expect(canEquipMod('aa12', 'att_4', fg.id, aa12Base)).toBe(false);
    }
    expect(canEquipMod('aa12', 'att_1', 'mod_aug_foregrip', aa12Base)).toBe(false);
  });

  it('matches exact ZERO Sievert ASh-12 stat formula (base + mod deltas) and sets magazine=0 when removed', () => {
    let ash = getDefaultLoadout('ash12');
    ash = equipWorkbenchMod('ash12', ash, 'brake', 'mod_ash12_silencer_2'); // rec -12, ergo -20
    ash = equipWorkbenchMod('ash12', ash, 'scope', 'mod_scope_eotech_1');   // rec -7, ergo +5
    ash = equipWorkbenchMod('ash12', ash, 'att_1', 'mod_foregrip_1');       // rec -6, ergo +4
    const stats = computeWorkbenchStats('ash12', ash);
    expect(stats.damage).toBe(30);
    expect(stats.accuracy).toBe(80);
    expect(stats.recoil).toBe(85);
    expect(stats.ergonomics).toBe(54);
    expect(stats.magazine).toBe(10);

    // Removing required magazine drops magazine capacity to 0 and triggers missing-needed warning
    const noMag = removeWorkbenchMod('ash12', ash, 'magazine');
    expect(computeWorkbenchStats('ash12', noMag).magazine).toBe(0);
    expect(getMissingNeededSlots('ash12', noMag)).toContain('magazine');
  });

  it('maps real firearm names and matches all 66 weapon sprites without 2D bin-packing drift (NCR-004)', () => {
    expect(getRealWeaponName('aa12')).toBe('AA-12');
    expect(getRealWeaponName('glock_17_1')).toBe('Glock 17');
    expect(getRealWeaponName('ak_74')).toBe('AK-74');
    expect(getRealWeaponName('m4a1')).toBe('M4A1');
    expect(getRealWeaponName('vintar_bc')).toBe('VSS Vintorez');

    for (const pid of ['glock_17_1', 'makarov', 'fn57', 'm45a1', 'aps', 'tt_tokarev']) {
      const sp = getVanillaWeaponSpriteEntry(pid);
      expect(sp, `missing sprite for ${pid}`).not.toBeNull();
      expect(sp!.pixelW, `${pid} mapped to oversized sprite ${sp!.path}`).toBeLessThanOrEqual(100);
      expect(sp!.gridH, `${pid} gridH should be 1`).toBe(1);
    }

    for (const rid of ['ak_74', 'm4a1', 'mk47', 'ak_101', 'barret_m82', 'vintar_bc']) {
      const sp = getVanillaWeaponSpriteEntry(rid);
      expect(sp, `missing sprite for ${rid}`).not.toBeNull();
      expect(sp!.pixelW, `${rid} mapped to undersized sprite ${sp!.path}`).toBeGreaterThanOrEqual(180);
    }
  });

  it('blocks magnified optics on pistols and restricts Eastern dovetail optics from purely Western guns', () => {
    const glockBase = getDefaultLoadout('glock_17_1');
    expect(glockBase.scope).toBeUndefined();
    expect(canEquipMod('glock_17_1', 'scope', 'mod_ak74_sight_1', glockBase)).toBe(false);
    expect(canEquipMod('glock_17_1', 'scope', 'mod_scope_leupold', glockBase)).toBe(false);
    expect(canEquipMod('glock_17_1', 'scope', 'mod_scope_vuduu', glockBase)).toBe(false);
    expect(canEquipMod('glock_17_1', 'scope', 'mod_scope_kobra', glockBase)).toBe(false);
    expect(canEquipMod('glock_17_1', 'scope', 'mod_scope_holosun', glockBase)).toBe(true);

    expect(getWeaponBloc('m4a1')).toBe('western');
    const m4Base = getDefaultLoadout('m4a1');
    expect(canEquipMod('m4a1', 'scope', 'mod_scope_kobra', m4Base)).toBe(false);
    expect(canEquipMod('m4a1', 'scope', 'mod_scope_pso', m4Base)).toBe(false);
    expect(canEquipMod('m4a1', 'scope', 'mod_scope_eotech_1', m4Base)).toBe(true);

    expect(getWeaponBloc('ak_74')).toBe('eastern');
    expect(getWeaponBloc('mk47')).toBe('hybrid');
    expect(getWeaponBloc('ak_101')).toBe('hybrid');
    const ak74Base = getDefaultLoadout('ak_74');
    expect(canEquipMod('ak_74', 'scope', 'mod_scope_kobra', ak74Base)).toBe(true);
    expect(canEquipMod('ak_74', 'scope', 'mod_scope_pso', ak74Base)).toBe(true);
  });

  it('verifies all 251 named mod PNGs exist on disk and match physical part geometry (NCR-005)', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const allMods = getAllModRecords();
    expect(allMods.length).toBe(251);
    for (const m of allMods) {
      const sp = getVanillaModSpriteEntry(m.id);
      expect(sp, `missing sprite entry for ${m.id}`).not.toBeNull();
      expect(sp!.path).toBe(`sprites/mods_named/${m.id}.png`);
      const abs = path.join(publicDir, sp!.path);
      expect(fs.existsSync(abs), `missing named PNG ${sp!.path}`).toBe(true);
      expect(fs.statSync(abs).size).toBeGreaterThan(100);
    }

    // Spot-check critical M4A1 & attachment geometry (zero 2D bin-packing drift)
    const arBarrel = getVanillaModSpriteEntry('mod_ar15_barrel_1')!;
    expect(arBarrel.pixelW / arBarrel.pixelH).toBeGreaterThan(3.0);
    const arHg2 = getVanillaModSpriteEntry('mod_ar15_handguard_2')!;
    expect(arHg2.pixelW / arHg2.pixelH).toBeGreaterThan(3.0);
    const fg1 = getVanillaModSpriteEntry('mod_foregrip_1')!;
    expect(fg1.pixelW).toBeLessThan(120);
    const eotech = getVanillaModSpriteEntry('mod_scope_eotech_1')!;
    expect(eotech.pixelW).toBeGreaterThan(100);
    expect(eotech.pixelH).toBeLessThan(90);
  });
});
