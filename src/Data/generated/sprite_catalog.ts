// ZERO WEB : ZAKOV — Step 12 (PLM v0.2.5) Cropped Sprite Catalog & Lookup Helper
// Consumes `src/Data/generated/sprite_manifest.json` produced by `Tools/crop_sprites.ps1`.
// All paths are relative (`sprites/...`) so they work identically on localhost and GitHub Pages (`base: './'`).

import spriteManifestJson from './sprite_manifest.json';
import {
  WORKSHOP_MOD_SPRITES,
  WORKSHOP_WEAPON_SPRITES,
  type WorkshopSpriteAssetSpec,
} from './workshop_catalog';

export interface ResolvedSpriteSpec extends WorkshopSpriteAssetSpec {
  url: string;
  isNativeModular: true;
  source: 'overhaul' | 'g11';
}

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

/**
 * Returns inventory/preview URL for a weapon: prefers Workshop Overhaul / G11 inventory PNG,
 * falling back to vanilla cropped PNG in `public/sprites/weapons/`.
 */
export function getWeaponInvSpriteUrl(weaponId: string): string | null {
  const ws = WORKSHOP_WEAPON_SPRITES[weaponId];
  if (ws?.inv?.path) return resolvePublicSpriteUrl(ws.inv.path);
  if (ws?.ingame?.path) return resolvePublicSpriteUrl(ws.ingame.path);
  const vanilla = WEAPON_SPRITE_BY_ID[weaponId];
  return vanilla ? resolvePublicSpriteUrl(vanilla.path) : null;
}

/**
 * Returns native GameMaker 1x bare-receiver `_base_game` sprite metadata (with xorig/yorig pivot)
 * for Overhaul (55) + HK G11 (2) weapons, or null for the 11 vanilla fallback weapons.
 */
export function getWeaponIngameSpriteSpec(weaponId: string): ResolvedSpriteSpec | null {
  const ws = WORKSHOP_WEAPON_SPRITES[weaponId];
  if (!ws?.ingame?.path) return null;
  return {
    ...ws.ingame,
    url: resolvePublicSpriteUrl(ws.ingame.path),
    isNativeModular: true,
    source: ws.source,
  };
}

/**
 * Returns inventory icon URL for a mod: prefers Workshop Overhaul / G11 inventory icon when provided,
 * otherwise cleanly falls back to `public/sprites/mods_named/<id>.png`.
 */
export function getModInvSpriteUrl(modId: string): string | null {
  const ws = WORKSHOP_MOD_SPRITES[modId];
  if (ws?.inv?.path) return resolvePublicSpriteUrl(ws.inv.path);
  const vanilla = MOD_SPRITE_BY_ID[modId];
  if (vanilla) return resolvePublicSpriteUrl(vanilla.path);
  if (ws?.ingame?.path) return resolvePublicSpriteUrl(ws.ingame.path);
  return null;
}

const BUILT_IN_INGAME_MOD_SPRITES: Record<string, WorkshopSpriteAssetSpec> = {
  mod_ar15_iron_sight: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_iron_sight_game.png',
    w: 2,
    h: 2,
    xorig: 0,
    yorig: 1,
  },
  mod_ar15_grip_1: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_grip_1_game.png',
    w: 5,
    h: 6,
    xorig: 4,
    yorig: 0,
  },
  mod_ar15_grip_2: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_grip_2_game.png',
    w: 5,
    h: 6,
    xorig: 4,
    yorig: 0,
  },
  mod_ar15_grip_green: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_grip_green_game.png',
    w: 5,
    h: 6,
    xorig: 4,
    yorig: 0,
  },
  mod_ar15_magazine_30: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_magazine_30_game.png',
    w: 5,
    h: 7,
    xorig: 0,
    yorig: 0,
  },
  mod_ar15_magazine_30_2: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_magazine_30_2_game.png',
    w: 5,
    h: 7,
    xorig: 0,
    yorig: 0,
  },
  mod_ar15_magazine_pmag: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_magazine_pmag_game.png',
    w: 5,
    h: 7,
    xorig: 0,
    yorig: 0,
  },
  mod_ar15_magazine_pmag_green: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_magazine_pmag_green_game.png',
    w: 5,
    h: 7,
    xorig: 0,
    yorig: 0,
  },
  mod_ar15_magazine_60: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_magazine_60_game.png',
    w: 4,
    h: 7,
    xorig: 0,
    yorig: 0,
  },
  mod_ar15_silencer_1: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_silencer_1_game.png',
    w: 12,
    h: 4,
    xorig: -1,
    yorig: 1,
  },
  mod_ar15_silencer_2: {
    path: 'sprites/mods_ingame_extracted/mod_ar15_silencer_2_game.png',
    w: 13,
    h: 3,
    xorig: -1,
    yorig: 1,
  },
  mod_foregrip_2: {
    path: 'sprites/mods_ingame_extracted/mod_foregrip_2_game.png',
    w: 3,
    h: 5,
    xorig: 1,
    yorig: 0,
  },
  mod_foregrip_3: {
    path: 'sprites/mods_ingame_extracted/mod_foregrip_3_game.png',
    w: 3,
    h: 5,
    xorig: 1,
    yorig: 0,
  },
  mod_foregrip_4: {
    path: 'sprites/mods_ingame_extracted/mod_foregrip_4_game.png',
    w: 4,
    h: 5,
    xorig: 1,
    yorig: 0,
  },
  mod_foregrip_6: {
    path: 'sprites/mods_ingame_extracted/mod_foregrip_6_game.png',
    w: 6,
    h: 6,
    xorig: 2,
    yorig: 0,
  },
  mod_foregrip_7: {
    path: 'sprites/mods_ingame_extracted/mod_foregrip_7_game.png',
    w: 7,
    h: 3,
    xorig: 3,
    yorig: 0,
  },
  mod_foregrip_7_desert: {
    path: 'sprites/mods_ingame_extracted/mod_foregrip_7_desert_game.png',
    w: 5,
    h: 2,
    xorig: 3,
    yorig: -1,
  },
  mod_foregrip_7_green: {
    path: 'sprites/mods_ingame_extracted/mod_foregrip_7_green_game.png',
    w: 7,
    h: 3,
    xorig: 3,
    yorig: 0,
  },
  mod_laser_verde: {
    path: 'sprites/mods_ingame_extracted/mod_laser_verde_game.png',
    w: 5,
    h: 2,
    xorig: 3,
    yorig: 2,
  },
  mod_laser_rosso: {
    path: 'sprites/mods_ingame_extracted/mod_laser_rosso_game.png',
    w: 5,
    h: 2,
    xorig: 3,
    yorig: 2,
  },
  mod_torch_1: {
    path: 'sprites/mods_ingame_extracted/mod_torch_1_game.png',
    w: 6,
    h: 2,
    xorig: 3,
    yorig: 2,
  },
  mod_torch_2: {
    path: 'sprites/mods_ingame_extracted/mod_torch_2_game.png',
    w: 6,
    h: 2,
    xorig: 3,
    yorig: 2,
  },
};

/**
 * Returns native GameMaker 1x `_game` attachment sprite metadata (with xorig/yorig pivot)
 * for Overhaul (132) + HK G11 (14) + screenshot-extracted 1x sprites (22), or null when using `mods_named/` fallback.
 */
export function getModIngameSpriteSpec(modId: string): ResolvedSpriteSpec | null {
  const ws = WORKSHOP_MOD_SPRITES[modId];
  if (ws?.ingame?.path) {
    return {
      ...ws.ingame,
      url: resolvePublicSpriteUrl(ws.ingame.path),
      isNativeModular: true,
      source: ws.source,
    };
  }
  const builtIn = BUILT_IN_INGAME_MOD_SPRITES[modId];
  if (builtIn) {
    return {
      ...builtIn,
      url: resolvePublicSpriteUrl(builtIn.path),
      isNativeModular: true,
      source: 'overhaul',
    };
  }
  return null;
}
