// ZERO WEB : ZAKOV — Armory Workbench 11-Slot Weapon Modding Engine (PLM v0.3.1 / Step 13.5)
// Implements ZERO Sievert's 11 modding slots (STOCK, GRIP, BARREL, HANDGUARD, MAGAZINE,
// MUZZLE/brake, SCOPE, ATTACHMENT 1~4), authentic real-world firearm & mod names,
// dynamic handguard rail unlocking, strict foregrip att_1-only validation,
// pistol optic blocking, Eastern/Western bloc scope rules, and exact weapon.json stats.

import {
  VANILLA_WEAPON_IDS,
  ZEROWEB_AMMO,
  ZEROWEB_WEAPONS,
  ZEROWEB_RAW_BUNDLE,
} from '../Data/generated/vanilla_catalog';
import {
  getVanillaModSpriteUrl,
  getVanillaWeaponSpriteEntry,
  resolvePublicSpriteUrl,
} from '../Data/generated/sprite_catalog';

// === Tuning Parameters (인간 개발자 직접 조절 영역) ===
export const WORKBENCH_TUNING = {
  /** DAMAGE 10칸 세그먼트 바의 최대 기준치. 높이면 같은 데미지가 더 적은 칸으로 표시됨 (기본: 100) */
  maxDamageBar: 100,
  /** ACCURACY 10칸 세그먼트 바의 최대 기준치 (기본: 100) */
  maxAccuracyBar: 100,
  /** RECOIL 10칸 세그먼트 바의 최대 기준치. 낮을수록 좋은 반동 수치 시각화 기준 (기본: 150) */
  maxRecoilBar: 150,
  /** ERGONOMICS 10칸 세그먼트 바의 최대 기준치 (기본: 100) */
  maxErgoBar: 100,
  /** 워크벤치 커스텀 빌드 localStorage 키 (v2: NCR-004 교정 이후 클린 베이스라인) */
  storageKey: 'zeroweb_zakov_workbench_builds_v2',
  /** 워크벤치 초기 선택 기본 무기 ID */
  defaultWeaponId: 'm4a1',
} as const;

export type WorkbenchSlotId =
  | 'stock'
  | 'grip'
  | 'barrel'
  | 'handguard'
  | 'magazine'
  | 'brake'
  | 'scope'
  | 'att_1'
  | 'att_2'
  | 'att_3'
  | 'att_4';

export type WeaponBloc = 'western' | 'eastern' | 'hybrid';

export interface WorkbenchSlotMeta {
  id: WorkbenchSlotId;
  label: string;
  labelKo: string;
  hint: string;
}

export const WORKBENCH_SLOTS: readonly WorkbenchSlotMeta[] = [
  { id: 'stock', label: 'STOCK', labelKo: '개머리판', hint: '반동 제어 및 인체공학에 영향을 주는 개머리판' },
  { id: 'grip', label: 'GRIP', labelKo: '권총 손잡이', hint: '조준 속도 및 인체공학 향상용 권총 손잡이' },
  { id: 'barrel', label: 'BARREL', labelKo: '총열', hint: '유효 사거리, 정밀도, 반동에 영향을 주는 총열' },
  { id: 'handguard', label: 'HANDGUARD', labelKo: '핸드가드', hint: '전술 레일(ATTACHMENT 1~4)을 동적으로 개방하는 핸드가드' },
  { id: 'magazine', label: 'MAGAZINE', labelKo: '탄창', hint: '장탄수 및 재장전 속도를 결정하는 탄창' },
  { id: 'brake', label: 'MUZZLE', labelKo: '총구', hint: '머즐 브레이크, 컴펜세이터, 소음기 장착 슬롯' },
  { id: 'scope', label: 'SCOPE', labelKo: '조준경', hint: '조준경 슬롯 (권총은 도트 사이트만 가능 · 동구권/서구권 규격 분리)' },
  { id: 'att_1', label: 'ATTACHMENT 1', labelKo: '부착물 1', hint: '전방 손잡이(Foregrip) 전용 장착 가능 + 공용 전술 부착물 공간' },
  { id: 'att_2', label: 'ATTACHMENT 2', labelKo: '부착물 2', hint: '부착물 1(전방 손잡이) 앞쪽에 장착하는 전술 부착물 공간' },
  { id: 'att_3', label: 'ATTACHMENT 3', labelKo: '부착물 3', hint: '총열과 같은 높이(핸드가드 중앙)에 장착하는 전술 부착물 공간' },
  { id: 'att_4', label: 'ATTACHMENT 4', labelKo: '부착물 4', hint: '핸드가드 상단 공간 (주로 플래시라이트 장착, 레이저는 드묾)' },
] as const;

// Authentic real-world firearm names mapped directly from ZERO Sievert weapon.json script IDs
export const REAL_WEAPON_NAMES: Record<string, string> = {
  aa12: 'AA-12',
  adar: 'ADAR 2-15',
  ak_101: 'AK-101',
  ak_12: 'AK-12',
  ak_15: 'AK-15',
  ak_308: 'AK-308',
  ak_74: 'AK-74',
  ak_74_voss: 'AK-74 (Voss Custom)',
  ak_74u_1: 'AKS-74U',
  akm: 'AKM',
  aps: 'Stechkin APS',
  as_val: 'AS VAL',
  ash12: 'ASh-12',
  aug: 'Steyr AUG A1',
  aug_9x19: 'Steyr AUG 9x19mm',
  avt_40: 'AVT-40',
  barret_m82: 'Barrett M82',
  dvl: 'DVL-10',
  famas: 'FAMAS F1',
  fn57: 'FN Five-seveN',
  g36: 'HK G36',
  glock_17_1: 'Glock 17',
  groza_1: 'OTs-14 Groza-1',
  groza_4: 'OTs-14 Groza-4',
  m1a: 'Springfield M1A',
  m45a1: 'Colt M45A1',
  m4a1: 'M4A1',
  makarov: 'Makarov PM',
  mk47: 'CMMG Mk47 Mutant',
  mosin: 'Mosin-Nagant M91/30',
  mp_133: 'MP-133',
  mp153: 'MP-153',
  mp5: 'HK MP5',
  mp9_45: 'B&T MP9 (.45 ACP)',
  mp9_9x19: 'B&T MP9 (9x19mm)',
  p90: 'FN P90',
  pistol_50bmg: 'Pistol .50 BMG',
  pkm: 'PKM',
  pp19_bizon: 'PP-19 Bizon (9x18mm)',
  pp19_bizon_9x19: 'PP-19 Bizon (9x19mm)',
  pp91: 'PP-91 Kedr',
  ppsh_41_1: 'PPSh-41',
  ppsh_41_rot: 'PPSh-41 (Rotking Custom)',
  protecta_1: 'Protecta (Armsel Striker)',
  r700_1: 'Remington 700',
  r700_modern: 'Remington 700 Modern',
  rpk: 'RPK-16',
  saiga12: 'Saiga-12',
  santa_ak: 'AK-74 (Santa Special)',
  sawed_off_double_shotgun: 'Sawed-Off Double Shotgun',
  scar_h_1: 'FN SCAR-H',
  scar_l: 'FN SCAR-L',
  skorpion: 'Vz. 61 Skorpion',
  sks: 'SKS',
  spas_12_1: 'SPAS-12',
  sr_25: "Knight's SR-25",
  sv98_1: 'SV-98',
  svd: 'SVD Dragunov',
  svt_40: 'SVT-40',
  tapco: 'SKS Tapco',
  toz34: 'TOZ-34',
  tt_tokarev: 'TT-33 Tokarev',
  ump_1: 'HK UMP-45',
  vector: 'KRISS Vector (.45 ACP)',
  vector_9x19: 'KRISS Vector (9x19mm)',
  vintar_bc: 'VSS Vintorez',
};

// Eastern-bloc & Hybrid (East+West) weapon classification for realistic optic/rail compatibility
const HYBRID_WEAPONS = new Set<string>(['mk47', 'ak_101', 'adar', 'tapco']);
const EASTERN_WEAPONS = new Set<string>([
  'ak_12', 'ak_15', 'ak_308', 'ak_74', 'ak_74_voss', 'ak_74u_1', 'akm',
  'aps', 'as_val', 'ash12', 'avt_40', 'dvl', 'groza_1', 'groza_4',
  'makarov', 'mosin', 'mp_133', 'mp153', 'pkm', 'pp19_bizon', 'pp19_bizon_9x19',
  'pp91', 'ppsh_41_1', 'ppsh_41_rot', 'rpk', 'saiga12', 'santa_ak',
  'sawed_off_double_shotgun', 'skorpion', 'sks', 'sv98_1', 'svd', 'svt_40',
  'toz34', 'tt_tokarev', 'vintar_bc',
]);

// Eastern-bloc dovetail/rail optics that should not appear on purely Western firearms
const EASTERN_ONLY_SCOPES = new Set<string>(['mod_scope_kobra', 'mod_scope_pso', 'mod_scope_pu']);

export function getWeaponBloc(weaponId: string): WeaponBloc {
  if (HYBRID_WEAPONS.has(weaponId)) return 'hybrid';
  if (EASTERN_WEAPONS.has(weaponId)) return 'eastern';
  return 'western';
}

export function getRealWeaponName(weaponId: string): string {
  return REAL_WEAPON_NAMES[weaponId] ?? ZEROWEB_WEAPONS[weaponId]?.basic?.name ?? weaponId;
}

// Convert ZERO Sievert license-avoiding attachment names back to real-world firearm/optic terminology
const MOD_NAME_REPLACEMENTS: readonly [RegExp, string][] = [
  [/\bEC\s?74U\b/gi, 'AKS-74U'],
  [/\bEC\s?74\b/gi, 'AK-74'],
  [/\bEC\s?101\b/gi, 'AK-101'],
  [/\bEC\s?12\b/gi, 'AK-12'],
  [/\bEC\s?15\b/gi, 'AK-15'],
  [/\bEC\s?308\b/gi, 'AK-308'],
  [/\bECM\b/g, 'AKM'],
  [/\bEC\b/g, 'AK'],
  [/\bN4o1\b/gi, 'M4A1'],
  [/\bTR-15\b/gi, 'AR-15'],
  [/\bCC12\b/gi, 'AA-12'],
  [/\bAPAR\b/gi, 'ADAR'],
  [/\bNC\s?47\b/gi, 'Mk47'],
  [/\bVlok\b/gi, 'Glock'],
  [/\bOUG\b/gi, 'AUG'],
  [/\bSha-12\b/gi, 'ASh-12'],
  [/\bSkop\b/gi, 'SCAR'],
  [/\bMarauder\b/gi, 'R700'],
  [/\bPRK\b/gi, 'RPK'],
  [/\bPaiga\b/gi, 'Saiga'],
  [/\bBBsH\b/gi, 'PPSh'],
  [/\bBB\s?19\b/gi, 'PP-19'],
  [/\bNozin\b/gi, 'Mosin'],
  [/\bStas\b/gi, 'SPAS'],
  [/\bRS\s?25\b/gi, 'SR-25'],
  [/\bVS-98\b/gi, 'SV-98'],
  [/\bFRD\b/g, 'SVD'],
  [/\bVNP\b/g, 'UMP-45'],
  [/\bVRIZZ\s?Sector\b/gi, 'KRISS Vector'],
  [/\bWintar\s?BK\b/gi, 'VSS'],
  [/\bZZ\s?VEL\b/gi, 'AS VAL'],
  [/\bFanaz\b/gi, 'FAMAS'],
  [/\bEDL\b/g, 'DVL-10'],
  [/\bN1o\b/gi, 'M1A'],
  [/\bF90\b/g, 'P90'],
  [/\bPMK\b/g, 'PKM'],
  [/\bNB5\b/gi, 'MP5'],
  [/\bNP9\b/gi, 'MP9'],
  [/\bNB\s?153\b/gi, 'MP-153'],
  [/\bTSU\s+scope\b/gi, 'PSO-1 Scope'],
  [/\bCU\s+scope\b/gi, 'PU 3.5x Scope'],
  [/\bEdatech\s+dot\b/gi, 'EOTech Holo Sight'],
  [/\bMilosun\s+red\s+dot\b/gi, 'Holosun Red Dot'],
  [/\bSnake\s+sight\b/gi, 'Kobra Sight (EKP-1S)'],
  [/\bNTS\s+red\s+dot\b/gi, 'MRS Red Dot'],
  [/\bBreak\s+scope\b/gi, 'SIG Bravo4 4x Scope'],
  [/\bAlton\s+scope\b/gi, 'Elcan SpecterDR Scope'],
  [/\bLion\s+scope\b/gi, 'Leupold Mark 4 Scope'],
  [/\bVadoo\s+scope\b/gi, 'EOTech Vudu 1-6x Scope'],
  [/\bSpec\s+scope\b/gi, 'ACOG Tactical Scope'],
];

export function normalizeRealModName(rawName: string): string {
  let out = rawName;
  for (const [pattern, repl] of MOD_NAME_REPLACEMENTS) {
    out = out.replace(pattern, repl);
  }
  return out;
}

export interface RawWeaponModRecord {
  id: string;
  name: string;
  rawGameName: string;
  value: number;
  weight: number;
  spriteInv: string;
  spriteUrl: string | null;
  type: string;
  positions: WorkbenchSlotId[];
  weaponAll: boolean;
  weaponIds: string[];
  damage: number;
  acc: number;
  recoil: number;
  ergo: number;
  magazineSize: number | null;
  reloadSpeed: number;
  scopeOptic: boolean;
  scopeExtendView: number;
  unlocksSlots: WorkbenchSlotId[];
  railOffsets: Partial<Record<WorkbenchSlotId, { x: number; y: number }>>;
}

export interface RemovalLockInfo {
  locked: boolean;
  blockingSlots: WorkbenchSlotId[];
  reason: string | null;
}

export interface ModularSlotVisual {
  slot: WorkbenchSlotId;
  existsOnWeapon: boolean;
  isRemoved: boolean;
  isCustomAttached: boolean;
  mod: RawWeaponModRecord | null;
  /** Normalized 0..1 anchor X on weapon silhouette (left=0 stock, right=1 muzzle) */
  anchorX: number;
  /** Normalized 0..1 anchor Y on weapon silhouette (top=0 scope, bottom=1 grip/mag) */
  anchorY: number;
}

export type EquippedModsMap = Partial<Record<WorkbenchSlotId, string>>;

export interface SlotStatus {
  id: WorkbenchSlotId;
  active: boolean;
  needed: boolean;
  unlockedBy: 'weapon' | 'handguard' | null;
  equippedModId: string | null;
}

export interface WorkbenchStats {
  damage: number;
  accuracy: number;
  recoil: number;
  ergonomics: number;
  magazine: number;
  rpm: number;
  reloadSec: number;
  scopeZoom: number;
  fireMode: string;
  bars: {
    damage: number;
    accuracy: number;
    recoil: number;
    ergonomics: number;
  };
}

export interface VanillaWeaponSummary {
  id: string;
  name: string;
  rawGameName: string;
  bloc: WeaponBloc;
  type: string;
  caliber: string;
  ammoName: string;
  fireMode: string;
  value: number;
  spriteUrl: string | null;
  gridW: number;
  gridH: number;
  moddable: boolean;
}

const VALID_SLOT_SET = new Set<string>(WORKBENCH_SLOTS.map((s) => s.id));

// Parse w_mod dataset once into strongly typed records
const ALL_MODS_LIST: RawWeaponModRecord[] = [];
const MOD_BY_ID: Record<string, RawWeaponModRecord> = {};

(function initModIndex() {
  const rawMap = (ZEROWEB_RAW_BUNDLE.w_mod?.data ?? {}) as Record<string, Record<string, unknown>>;
  for (const [id, entry] of Object.entries(rawMap)) {
    const basic = (entry.basic ?? {}) as Record<string, unknown>;
    const wm = (entry.weapon_mod ?? {}) as Record<string, unknown>;
    const rawPos = Array.isArray(wm.position) ? (wm.position as string[]) : [];
    const positions = rawPos.filter((p): p is WorkbenchSlotId => VALID_SLOT_SET.has(p));
    const hgObj = (wm.handguard && typeof wm.handguard === 'object' ? wm.handguard : {}) as Record<string, unknown>;
    const unlocksSlots = Object.keys(hgObj).filter((k): k is WorkbenchSlotId => VALID_SLOT_SET.has(k));
    const railOffsets: Partial<Record<WorkbenchSlotId, { x: number; y: number }>> = {};
    for (const rk of unlocksSlots) {
      const rv = hgObj[rk] as { x?: number; y?: number } | undefined;
      if (rv && typeof rv.x === 'number' && typeof rv.y === 'number') {
        railOffsets[rk] = { x: rv.x, y: rv.y };
      }
    }
    const rawGameName = String(basic.name || id);

    const rec: RawWeaponModRecord = {
      id,
      name: normalizeRealModName(rawGameName),
      rawGameName,
      value: Number(basic.value ?? 0),
      weight: Number(basic.weight ?? 0.1),
      spriteInv: String(basic.sprite_inv || ''),
      spriteUrl: getVanillaModSpriteUrl(id),
      type: String(wm.type || 'not_a_mod'),
      positions,
      weaponAll: Boolean(wm.weapon_all),
      weaponIds: Array.isArray(wm.weapon_id) ? (wm.weapon_id as string[]) : [],
      damage: Number(wm.damage ?? 0),
      acc: Number(wm.acc ?? 0),
      recoil: Number(wm.recoil ?? 0),
      ergo: Number(wm.ergo ?? 0),
      magazineSize: typeof wm.magazine_size === 'number' ? wm.magazine_size : null,
      reloadSpeed: Number(wm.reload_speed ?? 0),
      scopeOptic: Boolean(wm.scope_optic),
      scopeExtendView: Number(wm.scope_extend_view ?? 0),
      unlocksSlots,
      railOffsets,
    };
    ALL_MODS_LIST.push(rec);
    MOD_BY_ID[id] = rec;
  }
  ALL_MODS_LIST.sort((a, b) => a.name.localeCompare(b.name));
})();

export function getModRecord(modId: string | null | undefined): RawWeaponModRecord | null {
  if (!modId) return null;
  return MOD_BY_ID[modId] ?? null;
}

export function getAllModRecords(): readonly RawWeaponModRecord[] {
  return ALL_MODS_LIST;
}

export function getVanillaWeaponSummaries(): VanillaWeaponSummary[] {
  return VANILLA_WEAPON_IDS.map((id) => {
    const entry = ZEROWEB_WEAPONS[id];
    const sp = getVanillaWeaponSpriteEntry(id);
    const ammoId = entry.weapon.ammo;
    const ammoName = ZEROWEB_AMMO[ammoId]?.basic?.name ?? ammoId;
    return {
      id,
      name: getRealWeaponName(id),
      rawGameName: entry.basic.name,
      bloc: getWeaponBloc(id),
      type: String(entry.weapon.type || 'weapon'),
      caliber: String(entry.weapon.caliber || ''),
      ammoName,
      fireMode: String(entry.weapon.fire_mode || 'semi_automatic'),
      value: Number(entry.basic.value ?? 0),
      spriteUrl: sp ? resolvePublicSpriteUrl(sp.path) : null,
      gridW: sp?.gridW ?? 3,
      gridH: sp?.gridH ?? 2,
      moddable: entry.weapon.moddable !== false,
    };
  });
}

/**
 * Returns the factory default equipped mods for a vanilla weapon ID straight from weapon.json.
 */
export function getDefaultLoadout(weaponId: string): EquippedModsMap {
  const entry = ZEROWEB_WEAPONS[weaponId];
  const mods: EquippedModsMap = {};
  if (!entry?.weapon?.mods) return mods;

  for (const [slotKey, spec] of Object.entries(entry.weapon.mods)) {
    if (!VALID_SLOT_SET.has(slotKey)) continue;
    if (spec.default_id && MOD_BY_ID[spec.default_id]) {
      mods[slotKey as WorkbenchSlotId] = spec.default_id;
    }
  }
  return mods;
}

/**
 * Computes active/inactive status for all 11 slots, including dynamic attachment rails
 * unlocked by the currently equipped handguard.
 */
export function getSlotStatuses(weaponId: string, equipped: EquippedModsMap): SlotStatus[] {
  const entry = ZEROWEB_WEAPONS[weaponId];
  const weaponModsSpec = entry?.weapon?.mods ?? {};

  // Dynamic rails unlocked by equipped handguard (e.g., att_1, att_2, att_3, att_4)
  const hgMod = getModRecord(equipped.handguard);
  const hgUnlocked = new Set<WorkbenchSlotId>(hgMod?.unlocksSlots ?? []);

  return WORKBENCH_SLOTS.map((slotMeta) => {
    const wSpec = weaponModsSpec[slotMeta.id];
    const fromWeapon = Boolean(wSpec);
    const fromHandguard = hgUnlocked.has(slotMeta.id);
    const active = fromWeapon || fromHandguard;
    return {
      id: slotMeta.id,
      active,
      needed: Boolean(wSpec?.needed),
      unlockedBy: fromWeapon ? 'weapon' : fromHandguard ? 'handguard' : null,
      equippedModId: active ? (equipped[slotMeta.id] ?? null) : null,
    };
  });
}

/**
 * Strict ZERO Sievert + realistic bloc compatibility check:
 * 1) Slot must be active on the current weapon + handguard configuration.
 * 2) Foregrips (`type === 'foregrip'`) are strictly restricted to `att_1` ONLY.
 * 3) Pistols (`weapon.type === 'pistol'`) cannot mount magnified optical scopes (`scope_optic: true`).
 * 4) Eastern-bloc dovetail optics (Kobra/PSO/PU) cannot mount on purely Western firearms.
 * 5) Mod's `positions` must include `slot`.
 * 6) Mod must either be `weaponAll === true` or explicitly list `weaponId` in `weaponIds`.
 */
export function canEquipMod(
  weaponId: string,
  slot: WorkbenchSlotId,
  modId: string,
  equipped: EquippedModsMap
): boolean {
  const mod = MOD_BY_ID[modId];
  const weaponEntry = ZEROWEB_WEAPONS[weaponId];
  if (!mod || !weaponEntry) return false;

  const statuses = getSlotStatuses(weaponId, equipped);
  const slotState = statuses.find((s) => s.id === slot);
  if (!slotState || !slotState.active) return false;

  // Rule 0: Realistic assembly hierarchy — if weapon has a barrel slot and barrel is detached,
  // handguard and muzzle(brake) cannot be attached until a barrel is installed first.
  const hasBarrelSlot = Boolean(weaponEntry.weapon.mods?.barrel);
  if (hasBarrelSlot && !equipped.barrel && (slot === 'handguard' || slot === 'brake')) {
    return false;
  }

  // Rule 1: Foregrip -> ATTACHMENT 1 only
  if (mod.type === 'foregrip' && slot !== 'att_1') return false;

  // Rule 2: Position match
  if (!mod.positions.includes(slot)) return false;

  // Rule 3: Pistols cannot mount magnified telescopic optics (red dots only)
  const isPistol = weaponEntry.weapon.type === 'pistol';
  if (isPistol && slot === 'scope' && mod.scopeOptic) return false;

  // Rule 4: Eastern-bloc dovetail optics restricted to Eastern/Hybrid non-pistol rifles
  if (EASTERN_ONLY_SCOPES.has(mod.id)) {
    const bloc = getWeaponBloc(weaponId);
    if (bloc === 'western' || isPistol) return false;
  }

  // Rule 5: Authentic w_mod.json weapon_all / weapon_id rule
  if (mod.weaponAll) return true;
  return mod.weaponIds.includes(weaponId);
}

export function getCompatibleModsForSlot(
  weaponId: string,
  slot: WorkbenchSlotId,
  equipped: EquippedModsMap
): RawWeaponModRecord[] {
  const statuses = getSlotStatuses(weaponId, equipped);
  const slotState = statuses.find((s) => s.id === slot);
  if (!slotState || !slotState.active) return [];

  return ALL_MODS_LIST.filter((m) => canEquipMod(weaponId, slot, m.id, equipped));
}

/**
 * Realistic disassembly dependency hierarchy (Step 13.8):
 * - HANDGUARD cannot be removed while any handguard-mounted ATTACHMENT (att_1..att_4) is still attached.
 * - BARREL cannot be removed while HANDGUARD or MUZZLE(brake) is still attached.
 */
export function getRemovalLockReason(
  weaponId: string,
  equipped: EquippedModsMap,
  slot: WorkbenchSlotId
): RemovalLockInfo {
  if (!equipped[slot]) {
    return { locked: false, blockingSlots: [], reason: null };
  }

  const statuses = getSlotStatuses(weaponId, equipped);

  if (slot === 'handguard') {
    const blockingAtts = statuses
      .filter((s) => s.unlockedBy === 'handguard' && Boolean(s.equippedModId))
      .map((s) => s.id);
    if (blockingAtts.length > 0) {
      const names = blockingAtts
        .map((id) => WORKBENCH_SLOTS.find((w) => w.id === id)?.label ?? id)
        .join(', ');
      return {
        locked: true,
        blockingSlots: blockingAtts,
        reason: `핸드가드를 분리하려면 먼저 장착된 부착물(${names})을 모두 제거해야 합니다.`,
      };
    }
  }

  if (slot === 'barrel') {
    const blockers: WorkbenchSlotId[] = [];
    if (equipped.handguard) blockers.push('handguard');
    if (equipped.brake) blockers.push('brake');
    if (blockers.length > 0) {
      const names = blockers
        .map((id) => WORKBENCH_SLOTS.find((w) => w.id === id)?.label ?? id)
        .join(', ');
      return {
        locked: true,
        blockingSlots: blockers,
        reason: `총열을 분리하려면 먼저 ${names} 부품을 제거해야 합니다.`,
      };
    }
  }

  return { locked: false, blockingSlots: [], reason: null };
}

export function getEquipBlockReason(
  weaponId: string,
  slot: WorkbenchSlotId,
  equipped: EquippedModsMap
): string | null {
  const weaponEntry = ZEROWEB_WEAPONS[weaponId];
  if (!weaponEntry) return '존재하지 않는 무기입니다.';
  const hasBarrelSlot = Boolean(weaponEntry.weapon.mods?.barrel);
  if (hasBarrelSlot && !equipped.barrel && (slot === 'handguard' || slot === 'brake')) {
    return '총열(BARREL)이 분리된 상태에서는 HANDGUARD / MUZZLE을 장착할 수 없습니다. 먼저 총열을 장착하세요.';
  }
  return null;
}

export function getMissingNeededSlots(weaponId: string, equipped: EquippedModsMap): WorkbenchSlotId[] {
  const statuses = getSlotStatuses(weaponId, equipped);
  return statuses.filter((s) => s.active && s.needed && !s.equippedModId).map((s) => s.id);
}

/**
 * Computes per-slot visual disassembly/assembly state and normalized anchor positions (0..1)
 * using weapon.json slot coordinates so the modular canvas preview can mask out detached
 * parts and overlay custom cropped mod PNGs at authentic positions.
 */
const DEFAULT_SLOT_ANCHORS: Record<WorkbenchSlotId, { x: number; y: number }> = {
  stock: { x: 0.14, y: 0.50 },
  grip: { x: 0.36, y: 0.78 },
  magazine: { x: 0.50, y: 0.78 },
  scope: { x: 0.45, y: 0.22 },
  handguard: { x: 0.67, y: 0.44 },
  barrel: { x: 0.85, y: 0.44 },
  brake: { x: 0.94, y: 0.44 },
  att_1: { x: 0.66, y: 0.65 },
  att_2: { x: 0.76, y: 0.64 },
  att_3: { x: 0.70, y: 0.47 },
  att_4: { x: 0.69, y: 0.30 },
};

export function getModularVisualState(weaponId: string, equipped: EquippedModsMap): ModularSlotVisual[] {
  const entry = ZEROWEB_WEAPONS[weaponId];
  const modsSpec = entry?.weapon?.mods ?? {};
  const defaults = getDefaultLoadout(weaponId);
  const statuses = getSlotStatuses(weaponId, equipped);

  // Derive weapon coordinate bounds from weapon.json mods[slot].x/y when available
  const xs: number[] = [];
  const ys: number[] = [];
  for (const spec of Object.values(modsSpec)) {
    if (typeof spec.x === 'number') xs.push(spec.x);
    if (typeof spec.y === 'number') ys.push(spec.y);
  }
  const minX = xs.length > 0 ? Math.min(...xs) : 0;
  const maxX = xs.length > 0 ? Math.max(...xs) : 40;
  const spanX = Math.max(24, maxX - minX + 10);
  const minY = ys.length > 0 ? Math.min(...ys) : 0;
  const maxY = ys.length > 0 ? Math.max(...ys) : 20;
  const spanY = Math.max(14, maxY - minY + 6);

  return WORKBENCH_SLOTS.map((slotMeta) => {
    const st = statuses.find((s) => s.id === slotMeta.id)!;
    const wSpec = modsSpec[slotMeta.id];
    const defaultId = defaults[slotMeta.id] ?? null;
    const currentId = equipped[slotMeta.id] ?? null;
    const mod = getModRecord(currentId);

    // If weapon natively has a factory part (or required part) in this slot and user removed it -> mask out!
    const isRemoved = Boolean(defaultId && !currentId);
    // If user equipped a non-default part (or added a mod to a previously empty slot) -> overlay custom PNG!
    const isCustomAttached = Boolean(currentId && currentId !== defaultId);

    const fallback = DEFAULT_SLOT_ANCHORS[slotMeta.id];
    let anchorX = fallback.x;
    let anchorY = fallback.y;
    if (wSpec && typeof wSpec.x === 'number' && typeof wSpec.y === 'number') {
      const rawNormX = (wSpec.x - minX + 5) / spanX;
      const rawNormY = (wSpec.y - minY + 3) / spanY;
      // Blend weapon.json exact coordinate with anatomical slot baseline so visual stays well-framed
      anchorX = Math.max(0.08, Math.min(0.95, fallback.x * 0.55 + rawNormX * 0.45));
      anchorY = Math.max(0.14, Math.min(0.86, fallback.y * 0.65 + rawNormY * 0.35));
    }

    return {
      slot: slotMeta.id,
      existsOnWeapon: st.active,
      isRemoved,
      isCustomAttached,
      mod,
      anchorX,
      anchorY,
    };
  });
}

export function equipWorkbenchMod(
  weaponId: string,
  current: EquippedModsMap,
  slot: WorkbenchSlotId,
  modId: string
): EquippedModsMap {
  if (!canEquipMod(weaponId, slot, modId, current)) return current;
  const next: EquippedModsMap = { ...current, [slot]: modId };
  return pruneInactiveSlotMods(weaponId, next);
}

export function removeWorkbenchMod(
  weaponId: string,
  current: EquippedModsMap,
  slot: WorkbenchSlotId
): EquippedModsMap {
  if (!current[slot]) return current;
  const lock = getRemovalLockReason(weaponId, current, slot);
  if (lock.locked) return current;
  const next: EquippedModsMap = { ...current };
  delete next[slot];
  return pruneInactiveSlotMods(weaponId, next);
}

function pruneInactiveSlotMods(weaponId: string, mods: EquippedModsMap): EquippedModsMap {
  const statuses = getSlotStatuses(weaponId, mods);
  const activeSet = new Set(statuses.filter((s) => s.active).map((s) => s.id));
  const cleaned: EquippedModsMap = {};
  for (const [k, v] of Object.entries(mods)) {
    if (v && activeSet.has(k as WorkbenchSlotId)) {
      cleaned[k as WorkbenchSlotId] = v;
    }
  }
  return cleaned;
}

function toTenSegments(value: number, maxRef: number): number {
  if (maxRef <= 0) return 0;
  return Math.max(0, Math.min(10, Math.round((value / maxRef) * 10)));
}

/**
 * Calculates real-time stats straight from weapon.json + w_mod.json fields.
 * In GameMaker (60fps), rate_of_fire is frames between shots -> RPM = round(3600 / rate_of_fire),
 * and reload_time is in frames or tenths -> converted consistently for display.
 */
export function computeWorkbenchStats(weaponId: string, equipped: EquippedModsMap): WorkbenchStats {
  const entry = ZEROWEB_WEAPONS[weaponId];
  if (!entry) {
    return {
      damage: 0,
      accuracy: 0,
      recoil: 0,
      ergonomics: 0,
      magazine: 0,
      rpm: 0,
      reloadSec: 0,
      scopeZoom: 1,
      fireMode: 'semi_automatic',
      bars: { damage: 0, accuracy: 0, recoil: 0, ergonomics: 0 },
    };
  }

  let damage = Number(entry.weapon.damage ?? 0);
  let accuracy = Number(entry.weapon.precisione ?? 50);
  let recoil = Number(entry.weapon.recoil ?? 80);
  let ergonomics = Number(entry.weapon.ergo ?? 50);
  let magazine = Number(entry.weapon.magazine ?? 10);
  let reloadBonusPct = 0;
  let scopeZoom = 1.0;

  for (const slot of WORKBENCH_SLOTS) {
    const mod = getModRecord(equipped[slot.id]);
    if (!mod) continue;
    damage += mod.damage;
    accuracy += mod.acc;
    recoil += mod.recoil;
    ergonomics += mod.ergo;
    reloadBonusPct += mod.reloadSpeed;
    if (slot.id === 'magazine' && mod.magazineSize !== null && mod.magazineSize > 0) {
      magazine = mod.magazineSize;
    }
    if (slot.id === 'scope' && mod.scopeExtendView > 0) {
      scopeZoom = mod.scopeExtendView;
    }
  }

  // If magazine slot is required on this weapon and user removed the magazine -> 0 rounds!
  if (entry.weapon.mods?.magazine?.needed && !equipped.magazine) {
    magazine = 0;
  }

  damage = Math.max(1, Math.round(damage));
  accuracy = Math.max(0, Math.min(100, Math.round(accuracy)));
  recoil = Math.max(0, Math.round(recoil));
  ergonomics = Math.max(0, Math.min(100, Math.round(ergonomics)));

  const rofFrames = Math.max(1, Number(entry.weapon.rate_of_fire ?? 10));
  const rpm = Math.round(3600 / rofFrames);
  const baseReloadSec = Math.max(0.5, Number(entry.weapon.reload_time ?? 25) / 10);
  const reloadSec = Math.max(0.4, Number((baseReloadSec * (1 - reloadBonusPct / 100)).toFixed(2)));

  return {
    damage,
    accuracy,
    recoil,
    ergonomics,
    magazine,
    rpm,
    reloadSec,
    scopeZoom,
    fireMode: String(entry.weapon.fire_mode ?? 'semi_automatic'),
    bars: {
      damage: toTenSegments(damage, WORKBENCH_TUNING.maxDamageBar),
      accuracy: toTenSegments(accuracy, WORKBENCH_TUNING.maxAccuracyBar),
      recoil: toTenSegments(recoil, WORKBENCH_TUNING.maxRecoilBar),
      ergonomics: toTenSegments(ergonomics, WORKBENCH_TUNING.maxErgoBar),
    },
  };
}

// ---------------------------------------------------------------- Defensive LocalStorage Persistence
export function loadSavedWorkbenchBuilds(): Record<string, EquippedModsMap> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(WORKBENCH_TUNING.storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveWorkbenchBuilds(builds: Record<string, EquippedModsMap>): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(WORKBENCH_TUNING.storageKey, JSON.stringify(builds));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
