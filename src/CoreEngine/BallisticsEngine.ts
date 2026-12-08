// ZERO WEB : ZAKOV - Ballistics & Weapon Modding Calculation Engine
// Handles:
// 1. Effective weapon stat calculation aggregated from base weapon + attached mods
// 2. Armor penetration and damage attenuation based on ZERO Sievert 1 armor class (1~6)
// 3. Bleed chance calculation, ricochet, and range falloff

import type { WeaponStats, AmmoStats, PartMods, ItemInstance } from './Types';
import { getItem } from '../Data/items';

export interface CalculatedWeaponStats {
  rpm: number;
  damageMul: number;
  spread: number;       // base hip spread (degrees)
  adsSpread: number;    // aimed spread (degrees)
  recoil: number;       // recoil bloom per shot (degrees)
  ergonomics: number;   // 0~100 (affects aim convergence speed & reload speed)
  magSize: number;
  reloadTime: number;   // seconds
  range: number;        // effective range (world units)
  noise: number;        // sound radius (world units)
  aimPanBonus: number;  // % bonus to camera ADS pan distance
  hasLight: boolean;
  hasLaser: boolean;
}

/** Calculate aggregated stats of a weapon instance with all attached mods */
export function calculateWeaponStats(weaponInstance: ItemInstance): CalculatedWeaponStats {
  const def = getItem(weaponInstance.id);
  const base: WeaponStats = def.weapon ?? {
    caliber: '9x18',
    platform: 'pistol',
    modes: ['semi'],
    rpm: 300,
    damageMul: 1,
    spread: 8,
    adsSpread: 2.5,
    recoil: 2.0,
    ergonomics: 60,
    magSize: 10,
    reloadTime: 2.0,
    range: 25,
    noise: 30,
    slots: [],
    wear: 0.05,
  };

  let recoilMod = 0;       // percentage delta
  let ergoMod = 0;         // flat delta
  let noiseMod = 0;        // percentage delta
  let spreadMod = 0;       // percentage delta
  let rangeMod = 0;        // percentage delta
  let magSizeMod = 0;      // flat delta
  let aimPanMod = 0;       // percentage delta
  let hasLight = false;
  let hasLaser = false;

  if (weaponInstance.mods) {
    for (const partId of Object.values(weaponInstance.mods)) {
      if (!partId) continue;
      const partDef = getItem(partId);
      const m: PartMods | undefined = partDef.part?.mods;
      if (!m) continue;

      if (m.recoil) recoilMod += m.recoil;
      if (m.ergonomics) ergoMod += m.ergonomics;
      if (m.noise) noiseMod += m.noise;
      if (m.spread) spreadMod += m.spread;
      if (m.range) rangeMod += m.range;
      if (m.magSize) magSizeMod += m.magSize;
      if (m.aimPan) aimPanMod += m.aimPan;
      if (m.light) hasLight = true;
      if (m.laser) hasLaser = true;
    }
  }

  // Durability degradation effect (0..100)
  const durFactor = (weaponInstance.dur ?? 100) / 100;
  const durSpreadPenalty = (1 - durFactor) * 4; // up to +4 deg spread when broken

  const ergonomics = Math.max(10, Math.min(100, Math.round(base.ergonomics + ergoMod)));
  // Higher ergonomics reduces reload time slightly (up to -25% at 100 ergo)
  const ergoReloadFactor = 1 - (ergonomics - 50) * 0.005;
  const reloadTime = Math.max(0.8, Number((base.reloadTime * ergoReloadFactor).toFixed(2)));

  const recoilMult = Math.max(0.2, 1 + recoilMod / 100);
  const spreadMult = Math.max(0.2, 1 + spreadMod / 100);
  const rangeMult = Math.max(0.3, 1 + rangeMod / 100);
  const noiseMult = Math.max(0.15, 1 + noiseMod / 100);

  return {
    rpm: base.rpm,
    damageMul: base.damageMul,
    spread: Math.max(0.5, (base.spread * spreadMult) + durSpreadPenalty),
    adsSpread: Math.max(0.2, (base.adsSpread * spreadMult) + (durSpreadPenalty * 0.5)),
    recoil: Math.max(0.2, base.recoil * recoilMult),
    ergonomics,
    magSize: Math.max(1, base.magSize + magSizeMod),
    reloadTime,
    range: Math.max(10, base.range * rangeMult),
    noise: Math.max(5, base.noise * noiseMult),
    aimPanBonus: aimPanMod,
    hasLight,
    hasLaser,
  };
}

export interface HitResult {
  penetrated: boolean;
  damage: number;
  armorDamage: number;
  bleedApplied: boolean;
  ricochet: boolean;
}

/**
 * Calculates armor penetration & damage resolution according to ZERO Sievert rules.
 * - Ammo has 'pen' stat (e.g. 10 ~ 60, roughly 10x target armor class)
 * - Armor has class (1~6) and durability (0~max)
 * - If penetration succeeds: full/heavy HP damage + chance of bleed
 * - If blocked: blunt damage to HP (10%~25%) + significant armor durability loss
 */
export function resolveHit(
  ammo: AmmoStats,
  rawDamage: number,
  targetArmorClass: number,
  targetArmorDurability: number,
  maxArmorDurability: number,
  distance: number,
  effectiveRange: number,
  randomFloat = Math.random
): HitResult {
  // Distance falloff: beyond effective range, damage drops down to minimum 50%
  let distFactor = 1.0;
  if (distance > effectiveRange) {
    const over = (distance - effectiveRange) / effectiveRange;
    distFactor = Math.max(0.5, 1.0 - over * 0.5);
  }
  const finalRawDamage = rawDamage * distFactor;

  // No armor case
  if (targetArmorClass <= 0 || targetArmorDurability <= 0) {
    const bleedRoll = randomFloat();
    return {
      penetrated: true,
      damage: Math.round(finalRawDamage),
      armorDamage: 0,
      bleedApplied: bleedRoll < ammo.bleed,
      ricochet: false,
    };
  }

  // Armor protection formula:
  // Base threshold is armorClass * 10.
  // Armor durability percentage lowers protection threshold.
  const durPercent = Math.max(0.05, targetArmorDurability / Math.max(1, maxArmorDurability));
  const effectiveArmorThreshold = targetArmorClass * 10 * durPercent;

  // Penetration chance:
  // If ammo.pen >= effectiveArmorThreshold + 5 -> 95% pen
  // If ammo.pen <= effectiveArmorThreshold - 15 -> 5% pen (ricochet / hard bounce)
  const diff = ammo.pen - effectiveArmorThreshold;
  let penChance: number;
  if (diff >= 10) {
    penChance = 0.95;
  } else if (diff >= 0) {
    penChance = 0.55 + (diff / 10) * 0.35;
  } else if (diff >= -15) {
    penChance = 0.15 + ((diff + 15) / 15) * 0.40;
  } else {
    penChance = 0.05;
  }

  const roll = randomFloat();
  if (roll < penChance) {
    // Penetrated!
    // Armor still absorbs a small fraction of damage based on class
    const absorption = Math.min(0.35, targetArmorClass * 0.04);
    const damage = Math.max(1, Math.round(finalRawDamage * (1 - absorption)));
    const armorDamage = Math.max(2, Math.round(finalRawDamage * 0.25));
    const bleedRoll = randomFloat();

    return {
      penetrated: true,
      damage,
      armorDamage,
      bleedApplied: bleedRoll < ammo.bleed,
      ricochet: false,
    };
  } else {
    // Blocked by armor (Blunt damage)
    const isRicochet = roll < 0.15; // 15% ricochet spark
    const bluntPercent = Math.max(0.08, 0.22 - targetArmorClass * 0.02);
    const damage = Math.max(1, Math.round(finalRawDamage * bluntPercent));
    // Armor takes full brunt
    const armorDamage = Math.max(3, Math.round(finalRawDamage * 0.45));

    return {
      penetrated: false,
      damage,
      armorDamage,
      bleedApplied: false,
      ricochet: isRicochet,
    };
  }
}
