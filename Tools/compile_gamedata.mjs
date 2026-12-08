#!/usr/bin/env node
/**
 * ZERO WEB : ZAKOV — ZeroWeb Data Compiler (PLM v0.2.0 / Step 11)
 *
 * Reads all GameMaker-formatted JSON files inside `ZeroWeb Data/` (read-only),
 * normalizes non-standard syntax (BOM, comments, trailing commas, etc.) safely
 * via a string-aware state-machine lexer, and emits:
 *   1. src/Data/generated/gamedata_all.json     (all 46+1 normalized datasets)
 *   2. src/Data/generated/compile_report.json   (PLM audit & quirk statistics)
 *   3. src/Data/generated/vanilla_catalog.ts    (typed accessors & aa12..vss index)
 *
 * Usage:
 *   node Tools/compile_gamedata.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'ZeroWeb Data');
const OUT_DIR = path.join(ROOT, 'src', 'Data', 'generated');

/**
 * String-aware state-machine normalizer for GameMaker JSON files.
 * Never mutates contents inside double-quoted JSON strings.
 */
function normalizeGameMakerJson(rawSource) {
  let src = rawSource;
  let bomRemoved = false;
  if (src.charCodeAt(0) === 0xfeff) {
    src = src.slice(1);
    bomRemoved = true;
  }

  // Pass 1: strip // and /* */ comments outside string literals
  let noComments = '';
  let commentsRemoved = 0;
  let inStr = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      noComments += ch;
      if (ch === '\\' && i + 1 < src.length) {
        noComments += src[i + 1];
        i++;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      noComments += ch;
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      commentsRemoved++;
      while (i < src.length && src[i] !== '\n') i++;
      if (i < src.length) noComments += '\n';
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      commentsRemoved++;
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') noComments += '\n';
        i++;
      }
      i++; // skip '/'
      continue;
    }
    noComments += ch;
  }

  // Pass 2: remove trailing commas before '}' or ']' outside string literals
  let cleaned = '';
  let trailingCommasRemoved = 0;
  inStr = false;
  for (let i = 0; i < noComments.length; i++) {
    const ch = noComments[i];
    if (inStr) {
      cleaned += ch;
      if (ch === '\\' && i + 1 < noComments.length) {
        cleaned += noComments[i + 1];
        i++;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      cleaned += ch;
      continue;
    }
    if (ch === ',') {
      let k = i + 1;
      while (k < noComments.length && /\s/.test(noComments[k])) k++;
      if (noComments[k] === '}' || noComments[k] === ']') {
        trailingCommasRemoved++;
        continue;
      }
    }
    cleaned += ch;
  }

  return {
    cleaned,
    stats: { bomRemoved, commentsRemoved, trailingCommasRemoved },
  };
}

function countEntries(parsed) {
  const payload = parsed && typeof parsed === 'object' && 'data' in parsed ? parsed.data : parsed;
  if (Array.isArray(payload)) return payload.length;
  if (payload && typeof payload === 'object') return Object.keys(payload).length;
  return 0;
}

function main() {
  if (!fs.existsSync(DATA_DIR)) {
    console.error('[compile_gamedata] ZeroWeb Data directory not found:', DATA_DIR);
    process.exit(1);
  }

  const rootJsonFiles = fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b));

  const targets = rootJsonFiles.map((name) => ({
    key: name.replace(/\.json$/i, ''),
    relPath: name,
    absPath: path.join(DATA_DIR, name),
  }));

  const orderPath = path.join(DATA_DIR, '_game', 'gamedata_order.json');
  if (fs.existsSync(orderPath)) {
    targets.push({
      key: '_gamedata_order',
      relPath: '_game/gamedata_order.json',
      absPath: orderPath,
    });
  }

  const datasets = {};
  const reportFiles = [];
  const failures = [];
  let totalTrailingCommas = 0;
  let totalComments = 0;
  let totalEntries = 0;

  for (const t of targets) {
    const raw = fs.readFileSync(t.absPath, 'utf8');
    let standardOk = false;
    try {
      JSON.parse(raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw);
      standardOk = true;
    } catch {
      standardOk = false;
    }

    const { cleaned, stats } = normalizeGameMakerJson(raw);
    try {
      const parsed = JSON.parse(cleaned);
      const entryCount = countEntries(parsed);
      datasets[t.key] = parsed;
      totalTrailingCommas += stats.trailingCommasRemoved;
      totalComments += stats.commentsRemoved;
      totalEntries += entryCount;
      reportFiles.push({
        key: t.key,
        relPath: t.relPath,
        bytes: Buffer.byteLength(raw, 'utf8'),
        entryCount,
        standardJsonOk: standardOk,
        quirksFixed: stats,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const m = msg.match(/position (\d+)/);
      const pos = m ? Number(m[1]) : 0;
      const snippet = cleaned.slice(Math.max(0, pos - 80), pos + 80);
      failures.push({ key: t.key, relPath: t.relPath, error: msg, snippet });
    }
  }

  if (failures.length > 0) {
    console.error(`[compile_gamedata] FAILED on ${failures.length}/${targets.length} file(s):`);
    for (const f of failures) {
      console.error(`  - ${f.relPath}: ${f.error}`);
      console.error(`    CTX: ${JSON.stringify(f.snippet)}`);
    }
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Build ordered vanilla weapon IDs (aa12 .. vintar_bc / VSS)
  const weaponData = datasets.weapon?.data ?? {};
  const allWeaponKeys = Object.keys(weaponData).sort((a, b) => a.localeCompare(b));
  const PLACEHOLDER_WEAPON_IDS = new Set(['no_item', 'no_weapon']);
  const vanillaWeaponIds = allWeaponKeys.filter((id) => !PLACEHOLDER_WEAPON_IDS.has(id));
  const weaponModsData = datasets.w_mod?.data ?? {};
  const ammoData = datasets.ammo?.data ?? {};
  const armorData = datasets.armor?.data ?? {};
  const backpackData = datasets.backpack?.data ?? {};
  const consumableData = datasets.consumable?.data ?? {};
  const medicationData = datasets.medication?.data ?? {};
  const injectorData = datasets.injector?.data ?? {};
  const grenadeData = datasets.grenade?.data ?? {};
  const barterData = datasets.barter?.data ?? {};
  const keyData = datasets.key?.data ?? {};
  const npcData = datasets.npc?.data ?? {};
  const traderData = datasets.trader?.data ?? {};

  // 1) Emit normalized all-in-one JSON bundle (compact for small WebGL/GitHub Pages payload)
  const allJsonPath = path.join(OUT_DIR, 'gamedata_all.json');
  fs.writeFileSync(allJsonPath, JSON.stringify(datasets), 'utf8');

  // 2) Emit PLM audit compile report
  const report = {
    generatedAt: new Date().toISOString(),
    sourceDir: 'ZeroWeb Data',
    totalFiles: targets.length,
    rootJsonFiles: rootJsonFiles.length,
    parsedOk: reportFiles.length,
    failed: 0,
    standardJsonFailuresFixed: reportFiles.filter((f) => !f.standardJsonOk).length,
    totalTrailingCommasRemoved: totalTrailingCommas,
    totalCommentsRemoved: totalComments,
    totalEntries,
    bundleBytes: fs.statSync(allJsonPath).size,
    vanillaWeapons: {
      count: vanillaWeaponIds.length,
      rawKeysCount: allWeaponKeys.length,
      excludedPlaceholders: allWeaponKeys.filter((id) => PLACEHOLDER_WEAPON_IDS.has(id)),
      firstId: vanillaWeaponIds[0] ?? null,
      lastId: vanillaWeaponIds[vanillaWeaponIds.length - 1] ?? null,
      ids: vanillaWeaponIds,
    },
    categoryCounts: {
      weapons: vanillaWeaponIds.length,
      weaponMods: Object.keys(weaponModsData).length,
      ammo: Object.keys(ammoData).length,
      armor: Object.keys(armorData).length,
      backpacks: Object.keys(backpackData).length,
      consumables: Object.keys(consumableData).length,
      medications: Object.keys(medicationData).length,
      injectors: Object.keys(injectorData).length,
      grenades: Object.keys(grenadeData).length,
      barter: Object.keys(barterData).length,
      keys: Object.keys(keyData).length,
      npcs: Object.keys(npcData).length,
      traders: Object.keys(traderData).length,
    },
    files: reportFiles,
  };

  const reportPath = path.join(OUT_DIR, 'compile_report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');

  // 3) Emit TypeScript typed catalog wrapper (auto-generated, clean & strongly typed)
  const tsContent = `// AUTO-GENERATED by Tools/compile_gamedata.mjs — DO NOT EDIT MANUALLY.
// Source: ZeroWeb Data/ (${rootJsonFiles.length} root JSONs + _game/gamedata_order.json)
// Vanilla Weapon Range: ${report.vanillaWeapons.firstId} .. ${report.vanillaWeapons.lastId} (${report.vanillaWeapons.count} weapons)

import rawBundle from './gamedata_all.json';
import compileReportJson from './compile_report.json';

export interface ZsBasicInfo {
  category?: string;
  description?: string;
  name: string;
  quest_item?: boolean;
  can_be_sold?: boolean;
  scrap?: string;
  sprite_ingame?: string;
  sprite_inv?: string;
  stack_max?: number;
  value?: number;
  weight?: number;
}

export interface ZsWeaponModSlotSpec {
  default_id?: string;
  needed?: boolean;
  x?: number;
  y?: number;
}

export interface ZsWeaponEntry {
  basic: ZsBasicInfo;
  weapon: {
    ammo: string;
    caliber: string;
    damage: number;
    ergo: number;
    fire_mode: string;
    magazine: number;
    moddable?: boolean;
    mods?: Record<string, ZsWeaponModSlotSpec>;
    precisione?: number;
    rate_of_fire?: number;
    recoil?: number;
    reload_time?: number;
    reload_type?: string;
    type?: string;
    [key: string]: unknown;
  };
}

export interface ZsAmmoEntry {
  basic: ZsBasicInfo;
  ammo: {
    acc?: number;
    caliber: string;
    damage: number;
    dur?: number;
    number?: number;
    pen: number;
    recoil?: number;
    [key: string]: unknown;
  };
}

export interface ZsArmorEntry {
  basic: ZsBasicInfo;
  armor: {
    armor?: number;
    class?: number;
    durability?: number;
    fragility?: number;
    rad_prot?: number;
    weight?: number;
    [key: string]: unknown;
  };
}

export interface ZsWeaponModEntry {
  basic: ZsBasicInfo;
  w_mod: {
    position?: string[];
    type?: string;
    damage?: number;
    ergo?: number;
    recoil?: number;
    magazine?: number;
    accuracy?: number;
    [key: string]: unknown;
  };
}

export interface ZsGenericItemEntry {
  basic?: ZsBasicInfo;
  [key: string]: unknown;
}

export interface ZsDatasetWrapper<T = ZsGenericItemEntry> {
  data?: Record<string, T>;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export type ZsGameDataBundle = Record<string, ZsDatasetWrapper>;

export const ZEROWEB_RAW_BUNDLE = rawBundle as unknown as ZsGameDataBundle;
export const ZEROWEB_COMPILE_REPORT = compileReportJson;

export const VANILLA_WEAPON_IDS: readonly string[] = ${JSON.stringify(vanillaWeaponIds)};
export const VANILLA_PLACEHOLDER_WEAPON_IDS: readonly string[] = ${JSON.stringify(allWeaponKeys.filter((id) => PLACEHOLDER_WEAPON_IDS.has(id)))};

export function getDatasetMap<T = ZsGenericItemEntry>(datasetKey: string): Record<string, T> {
  const ds = ZEROWEB_RAW_BUNDLE[datasetKey];
  if (!ds || !ds.data || typeof ds.data !== 'object') return {};
  return ds.data as Record<string, T>;
}

export const ZEROWEB_WEAPONS: Record<string, ZsWeaponEntry> = getDatasetMap<ZsWeaponEntry>('weapon');
export const ZEROWEB_WEAPON_MODS: Record<string, ZsWeaponModEntry> = getDatasetMap<ZsWeaponModEntry>('w_mod');
export const ZEROWEB_AMMO: Record<string, ZsAmmoEntry> = getDatasetMap<ZsAmmoEntry>('ammo');
export const ZEROWEB_ARMOR: Record<string, ZsArmorEntry> = getDatasetMap<ZsArmorEntry>('armor');
export const ZEROWEB_BACKPACKS = getDatasetMap('backpack');
export const ZEROWEB_CONSUMABLES = getDatasetMap('consumable');
export const ZEROWEB_MEDICATIONS = getDatasetMap('medication');
export const ZEROWEB_INJECTORS = getDatasetMap('injector');
export const ZEROWEB_GRENADES = getDatasetMap('grenade');
export const ZEROWEB_BARTER = getDatasetMap('barter');
export const ZEROWEB_KEYS = getDatasetMap('key');
export const ZEROWEB_NPCS = getDatasetMap('npc');
export const ZEROWEB_TRADERS = getDatasetMap('trader');
export const ZEROWEB_BASE_KITS = getDatasetMap('upgrade_base_kit');

export const ZEROWEB_DATASET_KEYS: readonly string[] = Object.keys(ZEROWEB_RAW_BUNDLE).sort();
`;

  const tsPath = path.join(OUT_DIR, 'vanilla_catalog.ts');
  fs.writeFileSync(tsPath, tsContent, 'utf8');

  console.log(
    `[compile_gamedata] OK: ${report.parsedOk}/${report.totalFiles} files compiled ` +
      `(${report.standardJsonFailuresFixed} non-standard JSONs repaired, ` +
      `${report.totalTrailingCommasRemoved} trailing commas removed, ${report.totalCommentsRemoved} comments stripped).`
  );
  console.log(
    `[compile_gamedata] Vanilla weapons: ${report.vanillaWeapons.count} ` +
      `(${report.vanillaWeapons.firstId} .. ${report.vanillaWeapons.lastId}), ` +
      `total entries=${report.totalEntries}, bundle=${(report.bundleBytes / 1024).toFixed(1)} KB`
  );
}

main();
