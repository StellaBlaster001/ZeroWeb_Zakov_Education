// ZERO WEB : ZAKOV — Step 12 (PLM v0.2.5) Cropped Sprite Catalog & Lookup Helper
// Consumes `src/Data/generated/sprite_manifest.json` produced by `Tools/crop_sprites.ps1`.
// All paths are relative (`sprites/...`) so they work identically on localhost and GitHub Pages (`base: './'`).

import spriteManifestJson from './sprite_manifest.json';

export interface CroppedSpriteEntry {
  index: number;
  mappedWeaponId?: string | null;
  mappedModId?: string | null;
  realName?: string | null;
  modType?: string;
  rawName?: string;
  sourceFile: string;
  col: number;
  row: number;
  gridW: number;
  gridH: number;
  pixelW: number;
  pixelH: number;
  path: string;
}

export interface SpriteManifest {
  generatedAt: string;
  gridGeometry: {
    resolution: string;
    gridX0: number;
    gridY0: number;
    cellSizePx: number;
    cols: number;
    rows: number;
  };
  summary: {
    vanillaWeaponsExpected: number;
    vanillaWeaponsExtracted: number;
    weaponPage1Count: number;
    weaponPage2Count: number;
    ammoAndGrenadesExtracted: number;
    modsPages1And2Extracted: number;
    totalSpritesExtracted: number;
  };
  weapons: CroppedSpriteEntry[];
  ammo: CroppedSpriteEntry[];
  mods: CroppedSpriteEntry[];
}

export const SPRITE_MANIFEST = spriteManifestJson as unknown as SpriteManifest;

const WEAPON_SPRITE_BY_ID: Record<string, CroppedSpriteEntry> = {};
for (const entry of SPRITE_MANIFEST.weapons) {
  if (entry.mappedWeaponId) {
    WEAPON_SPRITE_BY_ID[entry.mappedWeaponId] = entry;
  }
}

const MOD_SPRITE_BY_ID: Record<string, CroppedSpriteEntry> = {};
for (const entry of SPRITE_MANIFEST.mods) {
  if (entry.mappedModId) {
    MOD_SPRITE_BY_ID[entry.mappedModId] = entry;
  }
}

/**
 * Returns the relative public URL (`./sprites/weapons/...png`) for a vanilla weapon ID,
 * or null if not mapped (callers safely fall back to procedural sprites in ExportReady/Sprites.ts).
 */
export function getVanillaWeaponSpriteEntry(weaponId: string): CroppedSpriteEntry | null {
  return WEAPON_SPRITE_BY_ID[weaponId] ?? null;
}

export function getVanillaModSpriteEntry(modId: string): CroppedSpriteEntry | null {
  return MOD_SPRITE_BY_ID[modId] ?? null;
}

export function getVanillaModSpriteUrl(modId: string): string | null {
  const entry = MOD_SPRITE_BY_ID[modId];
  return entry ? resolvePublicSpriteUrl(entry.path) : null;
}

export function resolvePublicSpriteUrl(relPath: string): string {
  const base = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || './';
  const normBase = base.endsWith('/') ? base : `${base}/`;
  return `${normBase}${relPath.replace(/^\/+/, '')}`;
}
