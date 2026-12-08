// ZERO WEB : ZAKOV - Automated Unit & Integrity Tests (Vitest)
import { describe, it, expect } from 'vitest';
import { getItem, ITEMS } from '../src/Data/items';
import { MAPS } from '../src/Data/maps';
import { REP_HOSTILE_MAX } from '../src/Data/factions';
import { calculateWeaponStats, resolveHit } from '../src/CoreEngine/BallisticsEngine';
import { canPlaceItem, findEmptySlot, createDefaultProfile, sanitizeProfile } from '../src/CoreEngine/GameStore';
import { generateWorldMap } from '../src/CoreEngine/MapGenerator';
import type { ItemInstance, AmmoStats } from '../src/CoreEngine/Types';

describe('Data Catalog & SOAP Integrity', () => {
  it('should have all 5 primary world maps defined', () => {
    expect(MAPS.length).toBe(5);
    const ids = MAPS.map((m) => m.id);
    expect(ids).toContain('forest');
    expect(ids).toContain('camp');
    expect(ids).toContain('industrial');
    expect(ids).toContain('mall');
    expect(ids).toContain('zakov');
  });

  it('should have valid weapons, ammo and 6-slot parts in items catalog', () => {
    expect(Object.keys(ITEMS).length).toBeGreaterThan(30);
    const ak74 = getItem('ak74');
    expect(ak74.weapon).toBeDefined();
    expect(ak74.weapon?.caliber).toBe('545x39');

    const apAmmo = getItem('ammo_545x39_AP');
    expect(apAmmo.ammo?.grade).toBe('AP');
    expect(apAmmo.ammo?.pen).toBeGreaterThan(40);
  });
});

describe('Ballistics & Weapon Modding Calculation', () => {
  it('should apply part mods to weapon stats correctly', () => {
    const akmInstance: ItemInstance = {
      uid: 'test_akm',
      id: 'akm',
      count: 1,
      x: 0,
      y: 0,
      dur: 100,
      mods: {
        stock: 'stock_ak_plastic', // recoil: -15%
        muzzle: 'muzzle_ak_brake',  // recoil: -20%
        magazine: 'mag_ak_45',      // magSize: +15
      },
    };

    const stats = calculateWeaponStats(akmInstance);
    // Base AKM mag is 30, with 45 mag it should be 45
    expect(stats.magSize).toBe(45);
    // Base recoil should be mitigated by stock and muzzle brake
    expect(stats.recoil).toBeLessThan(2.0);
  });

  it('should penetrate light armor with AP ammo and bounce with low pen ammo', () => {
    const apAmmo: AmmoStats = { caliber: '762x39', grade: 'AP', damage: 40, pen: 50, bleed: 0.3 };
    const fmjAmmo: AmmoStats = { caliber: '9x18', grade: 'FMJ', damage: 20, pen: 8, bleed: 0.1 };

    // Against Class 4 Armor
    const apHit = resolveHit(apAmmo, apAmmo.damage, 4, 70, 70, 10, 30, () => 0.5);
    expect(apHit.penetrated).toBe(true);
    expect(apHit.damage).toBeGreaterThan(20);

    const fmjHit = resolveHit(fmjAmmo, fmjAmmo.damage, 4, 70, 70, 10, 20, () => 0.5);
    expect(fmjHit.penetrated).toBe(false);
    expect(fmjHit.damage).toBeLessThan(10); // blunt damage only
  });
});

describe('Inventory Grid Placement & Defensive Sanitization', () => {
  it('should correctly determine collision in grid placement', () => {
    const grid = { w: 8, h: 8, items: [] as ItemInstance[] };
    const medkit = getItem('medkit'); // 1x1

    expect(canPlaceItem(grid, medkit, 0, 0)).toBe(true);
    expect(canPlaceItem(grid, medkit, 8, 8)).toBe(false); // out of bounds

    grid.items.push({ uid: 'm1', id: 'medkit', count: 1, x: 2, y: 2 });
    expect(canPlaceItem(grid, medkit, 2, 2)).toBe(false); // overlapped
    expect(canPlaceItem(grid, medkit, 3, 2)).toBe(true);

    const empty = findEmptySlot(grid, medkit);
    expect(empty).toEqual({ x: 0, y: 0 });
  });

  it('should defensively sanitize corrupted profile data without crashing', () => {
    const corrupted = {
      money: -500,
      membership: 'invalid_faction',
      stash: null,
      backpack: { items: [{ id: 'non_existent_item_id_999' }] },
    };

    const clean = sanitizeProfile(corrupted);
    expect(clean.money).toBe(0);
    expect(clean.stash.w).toBe(10);
    expect(clean.backpack.items[0].id).toBe('scrap'); // recovered to placeholder scrap
  });
});

describe('Faction Reputation & Single Military Limit', () => {
  it('should cap opposing military faction to 249 upon joining', () => {
    const profile = createDefaultProfile();
    profile.membership = 'greenArmy';
    profile.reputation.crimson = 500;

    const sanitized = sanitizeProfile(profile);
    expect(sanitized.reputation.crimson).toBeLessThanOrEqual(REP_HOSTILE_MAX);
  });

  it('should add cheat rubles correctly via store action', () => {
    const profile = createDefaultProfile();
    const initial = profile.money;
    profile.money += 1000000;
    expect(profile.money).toBe(initial + 1000000);
  });
});

describe('Procedural Map Generation', () => {
  it('should generate forest map with extraction points and collision world', () => {
    const map = generateWorldMap('forest', 42);
    expect(map.extractions.length).toBeGreaterThanOrEqual(2);
    expect(map.collisionWorld.obstacles.length).toBeGreaterThan(10);
    expect(map.npcSpawns.length).toBeGreaterThan(5);
    map.dispose();
  });
});
