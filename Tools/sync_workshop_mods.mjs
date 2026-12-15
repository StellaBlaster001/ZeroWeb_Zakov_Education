#!/usr/bin/env node
/**
 * ZERO WEB : ZAKOV — Steam Workshop 4-Mod Whitelist Sync & Override Compiler
 *
 * Strictly applies ONLY the 4 whitelisted Steam Workshop mods in exact priority order:
 *   1. Vanilla Base (ZeroWeb Data/ + public/sprites/{weapons,mods_named}/)
 *   2. 3498157079 — Weapon Sprite Overhaul (excluding 15newweapon*, Dummies*)
 *   3. 3586179887 — Realistic Weapon Rate of Fire
 *   4. 3787997812 — VSS Vintorez Rebalance (MUST apply strictly after 3586179887; Option B grip slot)
 *   5. 3771153058 — HK G11 K2 Modular Rifle (HK_G11 + HK_G11_special 2종 + 14 mods + 33 PNGs; no Burst_Fire)
 *
 * Usage:
 *   node Tools/sync_workshop_mods.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const GEN_DIR = path.join(ROOT, 'src', 'Data', 'generated');
const PUBLIC_DIR = path.join(ROOT, 'public');

const WORKSHOP_ROOT = 'C:\\Program Files (x86)\\Steam\\steamapps\\workshop\\content\\1782120';
const WHITELIST_IDS = ['3498157079', '3586179887', '3787997812', '3771153058'];

function readPngDimensions(absPath) {
  const buf = fs.readFileSync(absPath);
  if (buf.length < 24 || buf.slice(1, 4).toString('ascii') !== 'PNG') {
    throw new Error(`Invalid PNG file: ${absPath}`);
  }
  return {
    w: buf.readUInt32BE(16),
    h: buf.readUInt32BE(20),
  };
}

function copyFileSafe(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function listPngsRecursive(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listPngsRecursive(abs));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.png')) {
      out.push(abs);
    }
  }
  return out;
}

function stripScriptComment(line) {
  let inStr = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && inStr) {
      i++;
      continue;
    }
    if (ch === '"') {
      inStr = !inStr;
      continue;
    }
    if (!inStr && ch === '-' && line[i + 1] === '-') {
      return line.slice(0, i).trim();
    }
  }
  return line.trim();
}

function parseG11HandguardRails(rawRailsExpr) {
  const rails = {};
  const re = /\[\s*"([^"]+)"\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/g;
  let m;
  while ((m = re.exec(rawRailsExpr)) !== null) {
    rails[m[1]] = { x: Number(m[2]), y: Number(m[3]) };
  }
  return rails;
}

function parseJsonStringArray(raw) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function main() {
  for (const modId of WHITELIST_IDS) {
    const dir = path.join(WORKSHOP_ROOT, modId);
    if (!fs.existsSync(dir)) {
      console.error(`[sync_workshop_mods] Workshop mod directory missing: ${dir}`);
      process.exit(1);
    }
  }

  // Step 1A: Always rebuild pristine vanilla baseline first so overrides are 100% idempotent
  execFileSync(process.execPath, [path.join(__dirname, 'compile_gamedata.mjs')], {
    stdio: 'inherit',
  });

  const allJsonPath = path.join(GEN_DIR, 'gamedata_all.json');
  const reportPath = path.join(GEN_DIR, 'compile_report.json');
  const vanillaCatalogPath = path.join(GEN_DIR, 'vanilla_catalog.ts');

  const gamedata = JSON.parse(fs.readFileSync(allJsonPath, 'utf8'));
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));

  const weaponData = gamedata.weapon.data;
  const modData = gamedata.w_mod.data;

  const PLACEHOLDERS = new Set(['no_item', 'no_weapon']);
  const vanillaWeaponIds = Object.keys(weaponData)
    .filter((id) => !PLACEHOLDERS.has(id))
    .sort((a, b) => a.localeCompare(b));
  const vanillaModIds = Object.keys(modData).sort((a, b) => a.localeCompare(b));
  const vanillaWeaponSet = new Set(vanillaWeaponIds);
  const vanillaModSet = new Set(vanillaModIds);

  const weaponSprites = {};
  const modSprites = {};
  const itemNames = {};

  // =========================================================================
  // Priority 2: 3498157079 — Weapon Sprite Overhaul
  // =========================================================================
  const overhaulDir = path.join(WORKSHOP_ROOT, '3498157079');
  const overhaulScriptsDir = path.join(overhaulDir, 'scripts');
  const EXCLUDED_OVERHAUL_SCRIPTS = new Set([
    '15newweapon.script',
    '15newweapon_attach.script',
    'Dummies.script',
  ]);

  const overhaulOutWeapons = path.join(PUBLIC_DIR, 'sprites', 'overhaul', 'weapons');
  const overhaulOutMods = path.join(PUBLIC_DIR, 'sprites', 'overhaul', 'mods');
  fs.rmSync(path.join(PUBLIC_DIR, 'sprites', 'overhaul'), { recursive: true, force: true });
  fs.mkdirSync(overhaulOutWeapons, { recursive: true });
  fs.mkdirSync(overhaulOutMods, { recursive: true });

  const spriteLoads = {};
  const invRefs = [];
  const ingameRefs = [];
  let overhaulModDataCount = 0;

  const scriptFiles = fs
    .readdirSync(overhaulScriptsDir)
    .filter((f) => f.endsWith('.script') && !EXCLUDED_OVERHAUL_SCRIPTS.has(f))
    .sort((a, b) => a.localeCompare(b));

  for (const sf of scriptFiles) {
    const raw = fs.readFileSync(path.join(overhaulScriptsDir, sf), 'utf8');
    for (const rawLine of raw.split(/\r?\n/)) {
      const clean = stripScriptComment(rawLine);
      if (!clean) continue;

      let m;
      if (
        (m = clean.match(
          /^SpriteLoad\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*[^,]+\s*,\s*[^,]+\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)\s*;?$/
        ))
      ) {
        const [, spKey, relFile, xorig, yorig] = m;
        const absFile = path.join(overhaulDir, relFile);
        if (!fs.existsSync(absFile)) {
          throw new Error(`[3498157079] Missing sprite file referenced in ${sf}: ${relFile}`);
        }
        const dims = readPngDimensions(absFile);
        spriteLoads[spKey] = {
          relFile,
          absFile,
          w: dims.w,
          h: dims.h,
          xorig: Number(xorig),
          yorig: Number(yorig),
        };
      } else if (
        (m = clean.match(/^ItemSetSpriteInventory\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)\s*;?$/))
      ) {
        invRefs.push({ itemId: m[1], spKey: m[2] });
      } else if (
        (m = clean.match(/^ItemSetSpriteIngame\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)\s*;?$/))
      ) {
        ingameRefs.push({ itemId: m[1], spKey: m[2] });
      } else if ((m = clean.match(/^ItemSetName\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)\s*;?$/))) {
        const [, itemId, displayName] = m;
        if (vanillaWeaponSet.has(itemId) || vanillaModSet.has(itemId)) {
          itemNames[itemId] = displayName;
        }
      } else if (
        (m = clean.match(
          /^WeaponSetWeaponModData\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*(true|false)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)\s*;?$/
        ))
      ) {
        const [, wid, slot, defId, neededStr, xStr, yStr] = m;
        if (vanillaWeaponSet.has(wid)) {
          const wEntry = weaponData[wid].weapon;
          wEntry.mods = wEntry.mods || {};
          const spec = {
            needed: neededStr === 'true',
            x: Number(xStr),
            y: Number(yStr),
          };
          if (defId && defId !== 'no_item') {
            spec.default_id = defId;
          }
          wEntry.mods[slot] = spec;
          overhaulModDataCount++;
        }
      }
    }
  }

  const copiedOverhaulFiles = new Set();
  function stageOverhaulSprite(spKey, isWeapon) {
    const sp = spriteLoads[spKey];
    if (!sp) {
      throw new Error(`[3498157079] Unresolved SpriteLoad key: ${spKey}`);
    }
    const baseName = path.basename(sp.relFile);
    const relOut = isWeapon
      ? `sprites/overhaul/weapons/${baseName}`
      : `sprites/overhaul/mods/${baseName}`;
    const absOut = path.join(PUBLIC_DIR, relOut);
    if (!copiedOverhaulFiles.has(relOut)) {
      copyFileSafe(sp.absFile, absOut);
      copiedOverhaulFiles.add(relOut);
    }
    return {
      path: relOut,
      w: sp.w,
      h: sp.h,
      xorig: sp.xorig,
      yorig: sp.yorig,
    };
  }

  for (const { itemId, spKey } of invRefs) {
    if (vanillaWeaponSet.has(itemId)) {
      weaponSprites[itemId] = weaponSprites[itemId] || { source: 'overhaul' };
      weaponSprites[itemId].inv = stageOverhaulSprite(spKey, true);
    } else if (vanillaModSet.has(itemId)) {
      modSprites[itemId] = modSprites[itemId] || { source: 'overhaul' };
      modSprites[itemId].inv = stageOverhaulSprite(spKey, false);
    }
  }
  for (const { itemId, spKey } of ingameRefs) {
    if (vanillaWeaponSet.has(itemId)) {
      weaponSprites[itemId] = weaponSprites[itemId] || { source: 'overhaul' };
      weaponSprites[itemId].ingame = stageOverhaulSprite(spKey, true);
    } else if (vanillaModSet.has(itemId)) {
      modSprites[itemId] = modSprites[itemId] || { source: 'overhaul' };
      modSprites[itemId].ingame = stageOverhaulSprite(spKey, false);
    }
  }

  // =========================================================================
  // Priority 3: 3586179887 — Realistic Weapon Rate of Fire
  // =========================================================================
  const rofPath = path.join(WORKSHOP_ROOT, '3586179887', 'scripts', 'WeaponRateOfFire.script');
  const rofRaw = fs.readFileSync(rofPath, 'utf8');
  let rofUpdatedCount = 0;
  let fireModeUpdatedCount = 0;

  for (const rawLine of rofRaw.split(/\r?\n/)) {
    const clean = stripScriptComment(rawLine);
    if (!clean) continue;
    let m;
    if ((m = clean.match(/^WeaponSetRateOfFire\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)\s*;?$/))) {
      const [, wid, rofStr] = m;
      if (vanillaWeaponSet.has(wid)) {
        weaponData[wid].weapon.rate_of_fire = Number(rofStr);
        rofUpdatedCount++;
      }
    } else if ((m = clean.match(/^WeaponSetFireMode\(\s*"([^"]+)"\s*,\s*"([^"]+)"/))) {
      const [, wid, fm] = m;
      if (vanillaWeaponSet.has(wid)) {
        weaponData[wid].weapon.fire_mode = fm;
        fireModeUpdatedCount++;
      }
    }
  }

  // =========================================================================
  // Priority 4: 3787997812 — VSS Vintorez Rebalance (MUST run after 3586179887)
  // =========================================================================
  const vssInitPath = path.join(WORKSHOP_ROOT, '3787997812', 'init.script');
  const vssRaw = fs.readFileSync(vssInitPath, 'utf8');
  const vssApplied = {
    weaponStats: [],
    slotsUnlocked: [],
    compatUpdated: [],
    magsConfigured: [],
  };

  for (const rawLine of vssRaw.split(/\r?\n/)) {
    const clean = stripScriptComment(rawLine);
    if (!clean) continue;
    let m;
    if ((m = clean.match(/^WeaponSetDamage\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)/))) {
      weaponData[m[1]].weapon.damage = Number(m[2]);
      vssApplied.weaponStats.push(`${m[1]}.damage=${m[2]}`);
    } else if ((m = clean.match(/^WeaponSetErgonomics\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)/))) {
      weaponData[m[1]].weapon.ergo = Number(m[2]);
      vssApplied.weaponStats.push(`${m[1]}.ergo=${m[2]}`);
    } else if ((m = clean.match(/^WeaponSetRateOfFire\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)/))) {
      weaponData[m[1]].weapon.rate_of_fire = Number(m[2]);
      vssApplied.weaponStats.push(`${m[1]}.rate_of_fire=${m[2]}`);
    } else if ((m = clean.match(/^WeaponSetRecoil\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)/))) {
      weaponData[m[1]].weapon.recoil = Number(m[2]);
      vssApplied.weaponStats.push(`${m[1]}.recoil=${m[2]}`);
    } else if (
      (m = clean.match(
        /^WeaponSetWeaponModData\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*(true|false)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/
      ))
    ) {
      const [, wid, slot, defId, neededStr, xStr, yStr] = m;
      weaponData[wid].weapon.mods = weaponData[wid].weapon.mods || {};
      weaponData[wid].weapon.mods[slot] = {
        default_id: defId,
        needed: neededStr === 'true',
        x: Number(xStr),
        y: Number(yStr),
      };
      vssApplied.slotsUnlocked.push(`${wid}.${slot}(${xStr},${yStr})`);
    } else if (
      (m = clean.match(/^WeaponModCompatibleWeaponsConfigure\(\s*"([^"]+)"\s*,\s*(\[[^\]]+\])\s*\)/))
    ) {
      const modId = m[1];
      const wList = parseJsonStringArray(m[2]);
      if (modData[modId]?.weapon_mod) {
        modData[modId].weapon_mod.weapon_id = wList;
        vssApplied.compatUpdated.push(modId);
      }
    } else if (
      (m = clean.match(
        /^WeaponModMagazineConfigure\(\s*"([^"]+)"\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/
      ))
    ) {
      const [, modId, ergoStr, magSizeStr, reloadStr] = m;
      if (modData[modId]?.weapon_mod) {
        modData[modId].weapon_mod.ergo = Number(ergoStr);
        modData[modId].weapon_mod.magazine_size = Number(magSizeStr);
        modData[modId].weapon_mod.reload_speed = Number(reloadStr);
        vssApplied.magsConfigured.push(`${modId}(${ergoStr},${magSizeStr},${reloadStr})`);
      }
    }
  }

  // =========================================================================
  // Priority 5: 3771153058 — HK G11 K2 Modular Rifle (2 weapons + 14 mods + 33 PNGs)
  // =========================================================================
  const g11Dir = path.join(WORKSHOP_ROOT, '3771153058');
  const g11OutDir = path.join(PUBLIC_DIR, 'sprites', 'mods_g11');
  fs.rmSync(g11OutDir, { recursive: true, force: true });
  fs.mkdirSync(g11OutDir, { recursive: true });

  const g11AllPngs = listPngsRecursive(g11Dir);
  let g11CopiedCount = 0;
  for (const absPng of g11AllPngs) {
    const rel = path.relative(g11Dir, absPng);
    const dst = rel.includes(path.sep)
      ? path.join(g11OutDir, rel)
      : path.join(g11OutDir, 'preview', rel);
    copyFileSafe(absPng, dst);
    g11CopiedCount++;
  }

  const g11ScriptRaw = fs.readFileSync(path.join(g11Dir, 'scripts', 'HK_G11_K2.script'), 'utf8');
  const g11SpriteLoads = {};
  const g11Weapons = {};
  const g11Mods = {};
  const g11InvRefs = [];
  const g11IngameRefs = [];

  for (const rawLine of g11ScriptRaw.split(/\r?\n/)) {
    const clean = stripScriptComment(rawLine);
    if (!clean) continue;

    let m;
    if (
      (m = clean.match(
        /^SpriteLoad\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*[^,]+\s*,\s*[^,]+\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)\s*;?$/
      ))
    ) {
      const [, spKey, relFile, xorig, yorig] = m;
      const absFile = path.join(g11Dir, relFile);
      const dims = readPngDimensions(absFile);
      g11SpriteLoads[spKey] = {
        path: `sprites/mods_g11/${relFile.replace(/\\/g, '/')}`,
        w: dims.w,
        h: dims.h,
        xorig: Number(xorig),
        yorig: Number(yorig),
      };
    } else if (
      (m = clean.match(
        /^WeaponCreate\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*(true|false)\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)\s*;?$/
      ))
    ) {
      const [, wid, wType, moddableStr, ammoId, caliber] = m;
      if (wid === 'HK_G11' || wid === 'HK_G11_special') {
        g11Weapons[wid] = {
          basic: {
            category: 'weapon',
            description: '',
            name: wid,
            quest_item: false,
            can_be_sold: true,
            scrap: 'weapon',
            sprite_ingame: `${wid}_ingame`,
            sprite_inv: wid,
            stack_max: 1,
            value: 85000,
            weight: 3.65,
          },
          weapon: {
            ammo: ammoId,
            bullet_speed: '{standard}',
            caliber,
            damage: 17,
            ergo: 58,
            fire_mode: 'automatic',
            magazine: wid === 'HK_G11' ? 40 : 20,
            moddable: moddableStr === 'true',
            mods: {},
            precisione: wid === 'HK_G11' ? 82 : 80,
            rate_of_fire: 7.826,
            recoil: 70,
            reload_time: 50,
            reload_type: 'magazine',
            type: wType,
          },
        };
      }
    } else if (
      (m = clean.match(
        /^WeaponModCreate\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(true|false)\s*,\s*(\[[^\]]*\])\s*(?:,\s*(\[.*\]))?\s*\)\s*;?$/
      ))
    ) {
      const [
        ,
        modId,
        modType,
        dmgStr,
        accStr,
        ergoStr,
        recStr,
        reloadStr,
        wAllStr,
        wIdsRaw,
        railsRaw,
      ] = m;
      const filteredWeapons = parseJsonStringArray(wIdsRaw).filter(
        (id) => id === 'HK_G11' || id === 'HK_G11_special'
      );
      const wmObj = {
        acc: Number(accStr),
        damage: Number(dmgStr),
        ergo: Number(ergoStr),
        position: [modType],
        recoil: Number(recStr),
        reload_speed: Number(reloadStr),
        scope_optic: false,
        type: modType,
        value: 0,
        weapon_all: wAllStr === 'true',
        weapon_id: filteredWeapons,
      };
      if (railsRaw) {
        wmObj.handguard = parseG11HandguardRails(railsRaw);
      }
      g11Mods[modId] = {
        basic: {
          category: 'w_mod',
          description: '',
          name: modId,
          quest_item: false,
          can_be_sold: true,
          scrap: 'material',
          sprite_ingame: `${modId}_ingame`,
          sprite_inv: modId,
          stack_max: 1,
          value: 10000,
          weight: 0.5,
        },
        weapon_mod: wmObj,
      };
    } else if (
      (m = clean.match(/^WeaponSetMagazineModCapacity\(\s*"([^"]+)"\s*,\s*(\d+)\s*\)\s*;?$/))
    ) {
      if (g11Mods[m[1]]) {
        g11Mods[m[1]].weapon_mod.magazine_size = Number(m[2]);
      }
    } else if ((m = clean.match(/^ItemSetName\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)\s*;?$/))) {
      const [, id, name] = m;
      if (g11Weapons[id]) {
        g11Weapons[id].basic.name = name;
        itemNames[id] = name;
      } else if (g11Mods[id]) {
        g11Mods[id].basic.name = name;
        itemNames[id] = name;
      }
    } else if ((m = clean.match(/^ItemSetDescription\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)\s*;?$/))) {
      const [, id, desc] = m;
      if (g11Weapons[id]) g11Weapons[id].basic.description = desc;
      else if (g11Mods[id]) g11Mods[id].basic.description = desc;
    } else if ((m = clean.match(/^ItemSetPriceValue\(\s*"([^"]+)"\s*,\s*(\d+)\s*\)\s*;?$/))) {
      const [, id, val] = m;
      if (g11Weapons[id]) g11Weapons[id].basic.value = Number(val);
      else if (g11Mods[id]) g11Mods[id].basic.value = Number(val);
    } else if ((m = clean.match(/^ItemSetWeight\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)\s*;?$/))) {
      const [, id, w] = m;
      if (g11Weapons[id]) g11Weapons[id].basic.weight = Number(w);
      else if (g11Mods[id]) g11Mods[id].basic.weight = Number(w);
    } else if ((m = clean.match(/^WeaponSetErgonomics\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)\s*;?$/))) {
      if (g11Weapons[m[1]]) g11Weapons[m[1]].weapon.ergo = Number(m[2]);
    } else if ((m = clean.match(/^WeaponSetFireMode\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)\s*;?$/))) {
      if (g11Weapons[m[1]]) g11Weapons[m[1]].weapon.fire_mode = m[2];
    } else if ((m = clean.match(/^WeaponSetRateOfFire\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)\s*;?$/))) {
      if (g11Weapons[m[1]]) g11Weapons[m[1]].weapon.rate_of_fire = Number(m[2]);
    } else if ((m = clean.match(/^WeaponSetRecoil\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)\s*;?$/))) {
      if (g11Weapons[m[1]]) g11Weapons[m[1]].weapon.recoil = Number(m[2]);
    } else if ((m = clean.match(/^WeaponSetReloadTime\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)\s*;?$/))) {
      if (g11Weapons[m[1]]) g11Weapons[m[1]].weapon.reload_time = Number(m[2]);
    } else if ((m = clean.match(/^WeaponSetReloadType\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)\s*;?$/))) {
      if (g11Weapons[m[1]]) g11Weapons[m[1]].weapon.reload_type = m[2];
    } else if ((m = clean.match(/^WeaponSetDamage\(\s*"([^"]+)"\s*,\s*([0-9.]+)\s*\)\s*;?$/))) {
      if (g11Weapons[m[1]]) g11Weapons[m[1]].weapon.damage = Number(m[2]);
    } else if (
      (m = clean.match(
        /^WeaponSetWeaponModData\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*(true|false)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)\s*;?$/
      ))
    ) {
      const [, wid, slot, defId, neededStr, xStr, yStr] = m;
      if (g11Weapons[wid]) {
        const spec = {
          needed: neededStr === 'true',
          x: Number(xStr),
          y: Number(yStr),
        };
        if (defId && defId !== 'no_item') spec.default_id = defId;
        g11Weapons[wid].weapon.mods[slot] = spec;
      }
    } else if ((m = clean.match(/^ItemSetSpriteInventory\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)\s*;?$/))) {
      g11InvRefs.push({ itemId: m[1], spKey: m[2] });
    } else if ((m = clean.match(/^ItemSetSpriteIngame\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)\s*;?$/))) {
      g11IngameRefs.push({ itemId: m[1], spKey: m[2] });
    }
  }

  for (const { itemId, spKey } of g11InvRefs) {
    const sp = g11SpriteLoads[spKey];
    if (!sp) continue;
    if (g11Weapons[itemId]) {
      weaponSprites[itemId] = weaponSprites[itemId] || { source: 'g11' };
      weaponSprites[itemId].inv = sp;
    } else if (g11Mods[itemId]) {
      modSprites[itemId] = modSprites[itemId] || { source: 'g11' };
      modSprites[itemId].inv = sp;
    }
  }
  for (const { itemId, spKey } of g11IngameRefs) {
    const sp = g11SpriteLoads[spKey];
    if (!sp) continue;
    if (g11Weapons[itemId]) {
      weaponSprites[itemId] = weaponSprites[itemId] || { source: 'g11' };
      weaponSprites[itemId].ingame = sp;
    } else if (g11Mods[itemId]) {
      modSprites[itemId] = modSprites[itemId] || { source: 'g11' };
      modSprites[itemId].ingame = sp;
    }
  }

  const modWeaponIds = Object.keys(g11Weapons);
  const modWeaponModIds = Object.keys(g11Mods);
  for (const wid of modWeaponIds) {
    weaponData[wid] = g11Weapons[wid];
  }
  for (const mid of modWeaponModIds) {
    modData[mid] = g11Mods[mid];
  }

  const playableWeaponIds = [...vanillaWeaponIds, ...modWeaponIds];

  // =========================================================================
  // Emit synchronized bundles & workshop overlay catalog
  // =========================================================================
  fs.writeFileSync(allJsonPath, JSON.stringify(gamedata), 'utf8');

  const workshopSummary = {
    syncedAt: new Date().toISOString(),
    whitelistOrder: WHITELIST_IDS,
    overhaul3498157079: {
      weaponsWithOverhaulSprites: Object.values(weaponSprites).filter((v) => v.source === 'overhaul')
        .length,
      modsWithOverhaulInv: Object.values(modSprites).filter(
        (v) => v.source === 'overhaul' && Boolean(v.inv)
      ).length,
      modsWithOverhaulIngame: Object.values(modSprites).filter(
        (v) => v.source === 'overhaul' && Boolean(v.ingame)
      ).length,
      weaponModDataOverrides: overhaulModDataCount,
      itemNamesMapped: Object.keys(itemNames).length - modWeaponIds.length - modWeaponModIds.length,
      excludedScripts: [...EXCLUDED_OVERHAUL_SCRIPTS],
    },
    realisticRof3586179887: {
      weaponsRofOverridden: rofUpdatedCount,
      fireModesOverridden: fireModeUpdatedCount,
    },
    vssRebalance3787997812: vssApplied,
    hkG113771153058: {
      weaponsAdded: modWeaponIds,
      modsAdded: modWeaponModIds,
      pngAssetsStaged: g11CopiedCount,
      burstFireExcluded: true,
    },
    totals: {
      vanillaWeapons: vanillaWeaponIds.length,
      modWeapons: modWeaponIds.length,
      playableWeapons: playableWeaponIds.length,
      vanillaMods: vanillaModIds.length,
      modWeaponMods: modWeaponModIds.length,
      totalWeaponMods: vanillaModIds.length + modWeaponModIds.length,
    },
  };

  report.bundleBytes = fs.statSync(allJsonPath).size;
  report.workshopMods = workshopSummary;
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');

  // Re-emit vanilla_catalog.ts with unchanged VANILLA_WEAPON_IDS (66) + new MOD_WEAPON_IDS / PLAYABLE_WEAPON_IDS
  let vanillaTs = fs.readFileSync(vanillaCatalogPath, 'utf8');
  if (!vanillaTs.includes('export const MOD_WEAPON_IDS')) {
    vanillaTs = vanillaTs.replace(
      /export const VANILLA_PLACEHOLDER_WEAPON_IDS: readonly string\[\] = (\[[^\]]*\]);/,
      `export const VANILLA_PLACEHOLDER_WEAPON_IDS: readonly string[] = $1;\n` +
        `export const MOD_WEAPON_IDS: readonly string[] = ${JSON.stringify(modWeaponIds)};\n` +
        `export const PLAYABLE_WEAPON_IDS: readonly string[] = ${JSON.stringify(playableWeaponIds)};\n` +
        `export const VANILLA_MOD_IDS: readonly string[] = ${JSON.stringify(vanillaModIds)};\n` +
        `export const MOD_WEAPON_MOD_IDS: readonly string[] = ${JSON.stringify(modWeaponModIds)};`
    );
    fs.writeFileSync(vanillaCatalogPath, vanillaTs, 'utf8');
  }

  const overlay = {
    summary: workshopSummary,
    weaponSprites,
    modSprites,
    itemNames,
  };
  const overlayJsonPath = path.join(GEN_DIR, 'workshop_overlay.json');
  fs.writeFileSync(overlayJsonPath, JSON.stringify(overlay, null, 2), 'utf8');

  const workshopTs = `// AUTO-GENERATED by Tools/sync_workshop_mods.mjs — DO NOT EDIT MANUALLY.
// Whitelisted Steam Workshop Mods: 3498157079 -> 3586179887 -> 3787997812 -> 3771153058

import overlayJson from './workshop_overlay.json';

export interface WorkshopSpriteAssetSpec {
  path: string;
  w: number;
  h: number;
  xorig: number;
  yorig: number;
}

export interface WorkshopItemSpriteEntry {
  source: 'overhaul' | 'g11';
  inv?: WorkshopSpriteAssetSpec;
  ingame?: WorkshopSpriteAssetSpec;
}

export interface WorkshopOverlayBundle {
  summary: Record<string, unknown>;
  weaponSprites: Record<string, WorkshopItemSpriteEntry>;
  modSprites: Record<string, WorkshopItemSpriteEntry>;
  itemNames: Record<string, string>;
}

export const WORKSHOP_OVERLAY = overlayJson as unknown as WorkshopOverlayBundle;
export const WORKSHOP_WEAPON_SPRITES = WORKSHOP_OVERLAY.weaponSprites;
export const WORKSHOP_MOD_SPRITES = WORKSHOP_OVERLAY.modSprites;
export const WORKSHOP_ITEM_NAMES = WORKSHOP_OVERLAY.itemNames;
`;
  fs.writeFileSync(path.join(GEN_DIR, 'workshop_catalog.ts'), workshopTs, 'utf8');

  console.log('[sync_workshop_mods] OK:', JSON.stringify(workshopSummary.totals));
  console.log(
    `[sync_workshop_mods] Overhaul weapons=${workshopSummary.overhaul3498157079.weaponsWithOverhaulSprites}/66, ` +
      `mods(_game)=${workshopSummary.overhaul3498157079.modsWithOverhaulIngame}/251, ` +
      `ROF overrides=${rofUpdatedCount}, VSS ROF=${weaponData.vintar_bc.weapon.rate_of_fire}, ` +
      `AS_VAL DMG=${weaponData.as_val.weapon.damage}, G11 PNGs=${g11CopiedCount}`
  );
}

main();
