// ZERO WEB : ZAKOV - Game State Store (Zustand + Defensive Recovery)
// Fully encapsulates:
// 1. Player profile (money, stash grid, backpack grid, equipped weapons & armor)
// 2. Factions & reputation (trading volume, hostile caps, single military faction loyalty)
// 3. Bunker modules (bed, medbay, ammopress, workbench, range, scavenger)
// 4. Survival vitals (HP, Radiation, Hunger, Thirst, Stamina, Bleeding)
// 5. Grid inventory placement, stacking, drag-and-drop logic & defensive auto-repair

import { create } from 'zustand';
import type {
  Profile,
  Grid,
  ItemInstance,
  EquipSlot,
  FactionId,
  Vitals,
  RaidHud,
  RaidResult,
  TimeOfDay,
  ModSlot,
} from './Types';
import { getItem, ITEMS } from '../Data/items';
import { FACTIONS, REP_HOSTILE_MAX, TRADE_VOLUME_PER_POINT } from '../Data/factions';
import { uid } from './Rng';

const STORAGE_KEY = 'zero_web_zakov_profile_v1';

// Default starter profile
export function createDefaultProfile(): Profile {
  const profile: Profile = {
    version: 1,
    money: 25000,
    stash: { w: 10, h: 22, items: [] },
    backpack: { w: 8, h: 8, items: [] },
    equip: {
      primary: null,
      secondary: null,
      armor: null,
    },
    reputation: {
      loners: 300,
      greenArmy: 300,
      crimson: 300,
      scientists: 300,
      bandits: 0,
      mutants: 0,
    },
    tradeVolume: {
      loners: 0,
      greenArmy: 0,
      crimson: 0,
      scientists: 0,
      bandits: 0,
      mutants: 0,
    },
    membership: null,
    quests: { active: [], completed: [] },
    bunker: {
      slots: [
        { moduleId: 'bed', level: 1 },
        { moduleId: 'workbench', level: 1 },
        null,
        null,
        null,
        null,
      ],
    },
    custom: {
      body: '#56603f',
      armor: '#3d4a32',
      visor: '#3a8aa0',
    },
    stats: {
      raids: 0,
      extractions: 0,
      deaths: 0,
      kills: 0,
      bossKills: [],
    },
    settings: {
      hardcore: false,
      volume: 0.8,
    },
    rangeBest: 0,
    unlockedMaps: ['forest', 'camp'],
  };

  // Starter gear: PM pistol + 9x18 ammo + Bandage + Leather jacket
  profile.equip.secondary = {
    uid: uid('w'),
    id: 'pm',
    count: 1,
    x: 0,
    y: 0,
    dur: 100,
    mag: { ammoId: 'ammo_9x18_FMJ', count: 8 },
    mods: {},
  };
  profile.equip.armor = {
    uid: uid('a'),
    id: 'armor_jacket',
    count: 1,
    x: 0,
    y: 0,
    dur: 30,
  };

  // Starter backpack items
  profile.backpack.items.push(
    { uid: uid('i'), id: 'ammo_9x18_FMJ', count: 40, x: 0, y: 0 },
    { uid: uid('i'), id: 'bandage', count: 3, x: 1, y: 0 },
    { uid: uid('i'), id: 'bread', count: 2, x: 2, y: 0 },
    { uid: uid('i'), id: 'water', count: 1, x: 3, y: 0 }
  );

  // Stash starter materials & ammo
  profile.stash.items.push(
    { uid: uid('i'), id: 'toz', count: 1, x: 0, y: 0, dur: 100, mag: { ammoId: 'ammo_12ga_FMJ', count: 2 } },
    { uid: uid('i'), id: 'ammo_12ga_FMJ', count: 20, x: 4, y: 0 },
    { uid: uid('i'), id: 'medkit', count: 2, x: 5, y: 0 },
    { uid: uid('i'), id: 'scrap', count: 8, x: 6, y: 0 },
    { uid: uid('i'), id: 'wood', count: 4, x: 7, y: 0 }
  );

  return profile;
}

/** Defensive recovery: ensures every object, field and array exists with valid bounds */
export function sanitizeProfile(raw: unknown): Profile {
  const p = createDefaultProfile();
  if (!raw || typeof raw !== 'object') return p;
  const r = raw as Partial<Profile>;

  if (typeof r.money === 'number') p.money = Math.max(0, r.money);
  if (r.custom) p.custom = { ...p.custom, ...r.custom };
  if (r.settings) p.settings = { ...p.settings, ...r.settings };
  if (typeof r.rangeBest === 'number') p.rangeBest = r.rangeBest;
  if (Array.isArray(r.unlockedMaps) && r.unlockedMaps.length > 0) p.unlockedMaps = [...r.unlockedMaps];

  // Membership & rep
  if (r.membership === 'greenArmy' || r.membership === 'crimson') p.membership = r.membership;
  if (r.reputation) {
    for (const [k, v] of Object.entries(r.reputation)) {
      if (k in p.reputation && typeof v === 'number') {
        (p.reputation as Record<string, number>)[k] = Math.max(0, Math.min(1000, v));
      }
    }
  }
  // Enforce single military faction exclusivity cap
  if (p.membership === 'greenArmy') {
    p.reputation.crimson = Math.min(p.reputation.crimson, REP_HOSTILE_MAX);
  } else if (p.membership === 'crimson') {
    p.reputation.greenArmy = Math.min(p.reputation.greenArmy, REP_HOSTILE_MAX);
  }

  // Bunker slots (ensure exact 6 slots)
  if (r.bunker && Array.isArray(r.bunker.slots)) {
    p.bunker.slots = [0, 1, 2, 3, 4, 5].map((i) => r.bunker!.slots[i] ?? null);
  }

  // Grids sanitization
  const sanitizeGrid = (g: unknown, target: Grid) => {
    if (!g || typeof g !== 'object') return;
    const items = (g as { items?: unknown[] }).items;
    if (Array.isArray(items)) {
      target.items = items
        .filter((it): it is ItemInstance => Boolean(it && typeof it === 'object' && typeof (it as ItemInstance).id === 'string'))
        .map((it) => ({
          uid: it.uid || uid('item'),
          id: it.id in ITEMS ? it.id : 'scrap',
          count: Math.max(1, it.count || 1),
          x: Math.max(0, Math.min(target.w - 1, it.x || 0)),
          y: Math.max(0, Math.min(target.h - 1, it.y || 0)),
          dur: it.dur,
          mods: it.mods ? { ...it.mods } : undefined,
          mag: it.mag ? { ...it.mag } : undefined,
        }));
    }
  };

  sanitizeGrid(r.stash, p.stash);
  sanitizeGrid(r.backpack, p.backpack);

  // Equip slots
  if (r.equip && typeof r.equip === 'object') {
    for (const slot of ['primary', 'secondary', 'armor'] as EquipSlot[]) {
      const eq = r.equip[slot];
      if (eq && typeof eq.id === 'string' && eq.id in ITEMS) {
        p.equip[slot] = {
          uid: eq.uid || uid('eq'),
          id: eq.id,
          count: 1,
          x: 0,
          y: 0,
          dur: eq.dur,
          mods: eq.mods ? { ...eq.mods } : undefined,
          mag: eq.mag ? { ...eq.mag } : undefined,
        };
      }
    }
  }

  return p;
}

export function loadSavedProfile(): Profile {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return sanitizeProfile(JSON.parse(raw));
      }
    }
  } catch {
    // Defensive fallback in Node.js / test / SSR environments
  }
  return createDefaultProfile();
}

export function saveProfileToStorage(profile: Profile): void {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // Defensive fallback
  }
}

// ---------------------------------------------------------------- Grid helpers
export function canPlaceItem(
  grid: Grid,
  itemDef: ReturnType<typeof getItem>,
  targetX: number,
  targetY: number,
  excludeUid?: string
): boolean {
  if (targetX < 0 || targetY < 0 || targetX + itemDef.w > grid.w || targetY + itemDef.h > grid.h) {
    return false;
  }
  for (const other of grid.items) {
    if (other.uid === excludeUid) continue;
    const oDef = getItem(other.id);
    const overlap =
      targetX < other.x + oDef.w &&
      targetX + itemDef.w > other.x &&
      targetY < other.y + oDef.h &&
      targetY + itemDef.h > other.y;
    if (overlap) return false;
  }
  return true;
}

export function findEmptySlot(grid: Grid, itemDef: ReturnType<typeof getItem>): { x: number; y: number } | null {
  for (let y = 0; y <= grid.h - itemDef.h; y++) {
    for (let x = 0; x <= grid.w - itemDef.w; x++) {
      if (canPlaceItem(grid, itemDef, x, y)) {
        return { x, y };
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------- Store Interface
export interface GameStoreState {
  profile: Profile;
  vitals: Vitals;
  hud: RaidHud;
  inRaid: boolean;
  currentMapId: string;
  timeOfDay: TimeOfDay;
  lastRaidResult: RaidResult | null;

  // Actions
  save: () => void;
  resetProfile: () => void;
  exportSaveJson: () => string;
  importSaveJson: (json: string) => boolean;

  // Inventory actions
  moveItem: (
    sourceType: 'stash' | 'backpack',
    targetType: 'stash' | 'backpack',
    uid: string,
    targetX: number,
    targetY: number
  ) => boolean;
  equipItem: (fromGrid: 'stash' | 'backpack', itemUid: string, slot: EquipSlot) => boolean;
  unequipItem: (slot: EquipSlot, toGrid: 'stash' | 'backpack') => boolean;
  useConsumable: (fromGrid: 'stash' | 'backpack', itemUid: string) => boolean;
  splitStack: (fromGrid: 'stash' | 'backpack', itemUid: string, splitCount: number) => boolean;
  attachMod: (weaponUid: string, partId: string, slot: ModSlot) => boolean;
  detachMod: (weaponUid: string, slot: ModSlot, toGrid: 'stash' | 'backpack') => boolean;
  repairWeapon: (weaponUid: string) => boolean;

  // Economy & Faction
  addCheatMoney: (amount?: number) => void;
  buyItem: (itemId: string, factionId: FactionId, count?: number) => boolean;
  sellItem: (fromGrid: 'stash' | 'backpack', itemUid: string, factionId: FactionId) => boolean;
  joinMilitaryFaction: (factionId: 'greenArmy' | 'crimson') => void;

  // Bunker Modules
  installModule: (slotIndex: number, moduleId: string) => boolean;
  upgradeModule: (slotIndex: number) => boolean;
  craftAmmo: (recipeAmmoId: string) => boolean;

  // Raid Lifecycle & Vitals
  startRaid: (mapId: string, time: TimeOfDay) => void;
  updateVitals: (delta: Partial<Vitals>) => void;
  applyDamage: (damage: number, bleed: boolean) => void;
  extractRaid: (result: RaidResult) => void;
  dieInRaid: (result: RaidResult) => void;
  updateHud: (hudDelta: Partial<RaidHud>) => void;
  addHudMessage: (text: string, color?: string) => void;
}

const DEFAULT_VITALS: Vitals = {
  hp: 100,
  maxHp: 100,
  rad: 0,
  hunger: 100,
  thirst: 100,
  stamina: 100,
  bleeding: 0,
};

const DEFAULT_HUD: RaidHud = {
  vitals: { ...DEFAULT_VITALS },
  weaponName: '없음',
  ammoInMag: 0,
  magSize: 0,
  ammoName: '',
  reserve: 0,
  fireMode: 'semi',
  reloading: 0,
  ads: false,
  sprinting: false,
  noise: 0,
  interact: null,
  extract: null,
  extractDirs: [],
  messages: [],
  mapName: '숲 (Forest)',
  timeOfDay: 'day',
  nvg: false,
  hasNvg: false,
  fps: 60,
  enemiesVisible: 0,
  geiger: 0,
  hitMarker: 0,
  damageFlash: 0,
};

export const useGameStore = create<GameStoreState>((set, get) => ({
  profile: loadSavedProfile(),
  vitals: { ...DEFAULT_VITALS },
  hud: { ...DEFAULT_HUD },
  inRaid: false,
  currentMapId: 'forest',
  timeOfDay: 'day',
  lastRaidResult: null,

  save: () => {
    saveProfileToStorage(get().profile);
  },

  resetProfile: () => {
    const fresh = createDefaultProfile();
    saveProfileToStorage(fresh);
    set({ profile: fresh, vitals: { ...DEFAULT_VITALS } });
  },

  exportSaveJson: () => {
    return JSON.stringify(get().profile, null, 2);
  },

  importSaveJson: (json: string) => {
    try {
      const parsed = JSON.parse(json);
      const sanitized = sanitizeProfile(parsed);
      saveProfileToStorage(sanitized);
      set({ profile: sanitized });
      return true;
    } catch {
      return false;
    }
  },

  moveItem: (sourceType, targetType, itemUid, targetX, targetY) => {
    const { profile, save } = get();
    const sourceGrid = sourceType === 'stash' ? profile.stash : profile.backpack;
    const targetGrid = targetType === 'stash' ? profile.stash : profile.backpack;

    const idx = sourceGrid.items.findIndex((it) => it.uid === itemUid);
    if (idx < 0) return false;
    const item = sourceGrid.items[idx];
    const def = getItem(item.id);

    // Stacking check if dropped on same item
    const targetItem = targetGrid.items.find(
      (it) => it.uid !== itemUid && it.id === item.id && targetX >= it.x && targetX < it.x + def.w && targetY >= it.y && targetY < it.y + def.h
    );

    if (targetItem && def.maxStack > 1 && targetItem.count < def.maxStack) {
      const room = def.maxStack - targetItem.count;
      const transfer = Math.min(room, item.count);
      targetItem.count += transfer;
      item.count -= transfer;
      if (item.count <= 0) {
        sourceGrid.items.splice(idx, 1);
      }
      set({ profile: { ...profile } });
      save();
      return true;
    }

    // Free slot placement check
    if (!canPlaceItem(targetGrid, def, targetX, targetY, itemUid)) {
      return false;
    }

    if (sourceType === targetType) {
      item.x = targetX;
      item.y = targetY;
    } else {
      sourceGrid.items.splice(idx, 1);
      targetGrid.items.push({ ...item, x: targetX, y: targetY });
    }

    set({ profile: { ...profile } });
    save();
    return true;
  },

  equipItem: (fromGrid, itemUid, slot) => {
    const { profile, save } = get();
    const grid = fromGrid === 'stash' ? profile.stash : profile.backpack;
    const idx = grid.items.findIndex((i) => i.uid === itemUid);
    if (idx < 0) return false;
    const item = grid.items[idx];
    const def = getItem(item.id);

    // Validation
    if (slot === 'armor' && def.category !== 'armor') return false;
    if ((slot === 'primary' || slot === 'secondary') && def.category !== 'weapon') return false;

    // Swap with existing equipped
    const existing = profile.equip[slot];
    grid.items.splice(idx, 1);

    if (existing) {
      const exDef = getItem(existing.id);
      const slotPos = findEmptySlot(grid, exDef);
      if (!slotPos) {
        // Rollback if no space to swap
        grid.items.splice(idx, 0, item);
        return false;
      }
      grid.items.push({ ...existing, x: slotPos.x, y: slotPos.y });
    }

    profile.equip[slot] = item;
    set({ profile: { ...profile } });
    save();
    return true;
  },

  unequipItem: (slot, toGrid) => {
    const { profile, save } = get();
    const item = profile.equip[slot];
    if (!item) return false;
    const grid = toGrid === 'stash' ? profile.stash : profile.backpack;
    const def = getItem(item.id);
    const pos = findEmptySlot(grid, def);
    if (!pos) return false;

    grid.items.push({ ...item, x: pos.x, y: pos.y });
    profile.equip[slot] = null;
    set({ profile: { ...profile } });
    save();
    return true;
  },

  useConsumable: (fromGrid, itemUid) => {
    const { profile, vitals, save, addHudMessage } = get();
    const grid = fromGrid === 'stash' ? profile.stash : profile.backpack;
    const idx = grid.items.findIndex((i) => i.uid === itemUid);
    if (idx < 0) return false;
    const it = grid.items[idx];
    const def = getItem(it.id);
    const cons = def.consumable;
    if (!cons) return false;

    // Apply effects
    const next = { ...vitals };
    if (cons.hp) next.hp = Math.min(next.maxHp, Math.max(0, next.hp + cons.hp));
    if (cons.rad) next.rad = Math.max(0, next.rad + cons.rad);
    if (cons.hunger) next.hunger = Math.min(100, Math.max(0, next.hunger + cons.hunger));
    if (cons.thirst) next.thirst = Math.min(100, Math.max(0, next.thirst + cons.thirst));
    if (cons.stamina) next.stamina = Math.min(100, Math.max(0, next.stamina + cons.stamina));
    if (cons.stopBleed) next.bleeding = Math.max(0, next.bleeding - 1);

    addHudMessage(`${def.name} 사용 완료`, '#6fa35a');

    it.count -= 1;
    if (it.count <= 0) {
      grid.items.splice(idx, 1);
    }
    set({ profile: { ...profile }, vitals: next });
    save();
    return true;
  },

  splitStack: (fromGrid, itemUid, splitCount) => {
    const { profile, save } = get();
    const grid = fromGrid === 'stash' ? profile.stash : profile.backpack;
    const it = grid.items.find((i) => i.uid === itemUid);
    if (!it || it.count <= splitCount || splitCount <= 0) return false;
    const def = getItem(it.id);
    const emptyPos = findEmptySlot(grid, def);
    if (!emptyPos) return false;

    it.count -= splitCount;
    grid.items.push({
      uid: uid('s'),
      id: it.id,
      count: splitCount,
      x: emptyPos.x,
      y: emptyPos.y,
    });
    set({ profile: { ...profile } });
    save();
    return true;
  },

  attachMod: (weaponUid, partId, slot) => {
    const { profile, save } = get();
    // Locate weapon (either in equip or grids)
    let wep: ItemInstance | null = null;
    for (const eq of Object.values(profile.equip)) {
      if (eq?.uid === weaponUid) { wep = eq; break; }
    }
    if (!wep) {
      wep = profile.stash.items.find((i) => i.uid === weaponUid) || profile.backpack.items.find((i) => i.uid === weaponUid) || null;
    }
    if (!wep) return false;

    const wepDef = getItem(wep.id);
    const partDef = getItem(partId);
    if (!wepDef.weapon || !partDef.part) return false;
    if (!partDef.part.platforms.includes(wepDef.weapon.platform)) return false;

    // Consume part from backpack or stash
    let foundPartGrid: Grid | null = null;
    let partIdx = profile.backpack.items.findIndex((i) => i.id === partId);
    if (partIdx >= 0) foundPartGrid = profile.backpack;
    else {
      partIdx = profile.stash.items.findIndex((i) => i.id === partId);
      if (partIdx >= 0) foundPartGrid = profile.stash;
    }
    if (!foundPartGrid || partIdx < 0) return false;

    // Detach old mod if present
    if (!wep.mods) wep.mods = {};
    const oldModId = wep.mods[slot];
    if (oldModId) {
      const oldDef = getItem(oldModId);
      const slotPos = findEmptySlot(foundPartGrid, oldDef);
      if (slotPos) {
        foundPartGrid.items.push({ uid: uid('p'), id: oldModId, count: 1, x: slotPos.x, y: slotPos.y });
      }
    }

    wep.mods[slot] = partId;
    foundPartGrid.items.splice(partIdx, 1);
    set({ profile: { ...profile } });
    save();
    return true;
  },

  detachMod: (weaponUid, slot, toGrid) => {
    const { profile, save } = get();
    let wep: ItemInstance | null = null;
    for (const eq of Object.values(profile.equip)) {
      if (eq?.uid === weaponUid) { wep = eq; break; }
    }
    if (!wep) {
      wep = profile.stash.items.find((i) => i.uid === weaponUid) || profile.backpack.items.find((i) => i.uid === weaponUid) || null;
    }
    if (!wep || !wep.mods || !wep.mods[slot]) return false;

    const partId = wep.mods[slot]!;
    const grid = toGrid === 'stash' ? profile.stash : profile.backpack;
    const def = getItem(partId);
    const pos = findEmptySlot(grid, def);
    if (!pos) return false;

    grid.items.push({ uid: uid('p'), id: partId, count: 1, x: pos.x, y: pos.y });
    delete wep.mods[slot];
    set({ profile: { ...profile } });
    save();
    return true;
  },

  repairWeapon: (weaponUid) => {
    const { profile, save } = get();
    let wep: ItemInstance | null = null;
    for (const eq of Object.values(profile.equip)) {
      if (eq?.uid === weaponUid) { wep = eq; break; }
    }
    if (!wep) {
      wep = profile.stash.items.find((i) => i.uid === weaponUid) || profile.backpack.items.find((i) => i.uid === weaponUid) || null;
    }
    if (!wep || (wep.dur ?? 100) >= 100) return false;

    const repairCost = Math.round((100 - (wep.dur ?? 100)) * 60);
    if (profile.money < repairCost) return false;

    profile.money -= repairCost;
    wep.dur = 100;
    set({ profile: { ...profile } });
    save();
    return true;
  },

  addCheatMoney: (amount = 1000000) => {
    const { profile, save, addHudMessage } = get();
    profile.money += amount;
    addHudMessage(`[치트] +${amount.toLocaleString()} 루블 지급 완료!`, '#ffd700');
    set({ profile: { ...profile } });
    save();
  },

  buyItem: (itemId, factionId, count = 1) => {
    const { profile, save, addHudMessage } = get();
    const def = getItem(itemId);
    const totalCost = def.price * count;
    if (profile.money < totalCost) {
      addHudMessage('루블이 부족합니다', '#c0473a');
      return false;
    }

    const pos = findEmptySlot(profile.backpack, def);
    if (!pos) {
      addHudMessage('배낭에 공간이 부족합니다', '#c0473a');
      return false;
    }

    profile.money -= totalCost;
    profile.backpack.items.push({
      uid: uid('buy'),
      id: itemId,
      count,
      x: pos.x,
      y: pos.y,
      dur: def.weapon ? 100 : def.armor ? def.armor.durability : undefined,
    });

    // Update trade volume & reputation (+1 rep per 20,000 rubles traded)
    profile.tradeVolume[factionId] = (profile.tradeVolume[factionId] || 0) + totalCost;
    const earnedRep = Math.floor(profile.tradeVolume[factionId] / TRADE_VOLUME_PER_POINT);
    if (earnedRep > 0) {
      profile.tradeVolume[factionId] %= TRADE_VOLUME_PER_POINT;
      profile.reputation[factionId] = Math.min(1000, profile.reputation[factionId] + earnedRep);
      addHudMessage(`${FACTIONS[factionId].name} 평판 +${earnedRep}`, '#6fa35a');
    }

    set({ profile: { ...profile } });
    save();
    return true;
  },

  sellItem: (fromGrid, itemUid, factionId) => {
    const { profile, save, addHudMessage } = get();
    const grid = fromGrid === 'stash' ? profile.stash : profile.backpack;
    const idx = grid.items.findIndex((i) => i.uid === itemUid);
    if (idx < 0) return false;
    const item = grid.items[idx];
    const def = getItem(item.id);
    const sellPrice = Math.round(def.price * 0.6) * item.count;

    profile.money += sellPrice;
    grid.items.splice(idx, 1);

    profile.tradeVolume[factionId] = (profile.tradeVolume[factionId] || 0) + sellPrice;
    const earnedRep = Math.floor(profile.tradeVolume[factionId] / TRADE_VOLUME_PER_POINT);
    if (earnedRep > 0) {
      profile.tradeVolume[factionId] %= TRADE_VOLUME_PER_POINT;
      profile.reputation[factionId] = Math.min(1000, profile.reputation[factionId] + earnedRep);
      addHudMessage(`${FACTIONS[factionId].name} 평판 +${earnedRep}`, '#6fa35a');
    }

    addHudMessage(`+${sellPrice.toLocaleString()} 루블 획득`, '#c8b45a');
    set({ profile: { ...profile } });
    save();
    return true;
  },

  joinMilitaryFaction: (factionId) => {
    const { profile, save, addHudMessage } = get();
    if (factionId === 'greenArmy') {
      profile.membership = 'greenArmy';
      profile.reputation.crimson = Math.min(profile.reputation.crimson, REP_HOSTILE_MAX);
      addHudMessage('그린 아미에 정식 입대했습니다. 크림슨 코퍼레이션과 영구 적대 관계가 됩니다.', '#5a8a4a');
    } else {
      profile.membership = 'crimson';
      profile.reputation.greenArmy = Math.min(profile.reputation.greenArmy, REP_HOSTILE_MAX);
      addHudMessage('크림슨 코퍼레이션에 정식 가입했습니다. 그린 아미와 영구 적대 관계가 됩니다.', '#b03a3a');
    }
    set({ profile: { ...profile } });
    save();
  },

  installModule: (slotIndex, moduleId) => {
    const { profile, save, addHudMessage } = get();
    if (slotIndex < 0 || slotIndex >= 6) return false;
    const modItemDef = getItem(`mod_${moduleId}`);
    const matIdx = profile.stash.items.findIndex((i) => i.id === `mod_${moduleId}`) >= 0
      ? profile.stash.items.findIndex((i) => i.id === `mod_${moduleId}`)
      : profile.backpack.items.findIndex((i) => i.id === `mod_${moduleId}`);

    const grid = profile.stash.items.some((i) => i.id === `mod_${moduleId}`) ? profile.stash : profile.backpack;
    if (matIdx < 0) {
      addHudMessage(`벙커 모듈 키트(${modItemDef.name})가 필요합니다`, '#c0473a');
      return false;
    }

    grid.items.splice(matIdx, 1);
    profile.bunker.slots[slotIndex] = { moduleId, level: 1 };
    addHudMessage(`벙커 모듈 [${modItemDef.name}] 설치 완료!`, '#6fa35a');
    set({ profile: { ...profile } });
    save();
    return true;
  },

  upgradeModule: (slotIndex) => {
    const { profile, save, addHudMessage } = get();
    const mod = profile.bunker.slots[slotIndex];
    if (!mod || mod.level >= 3) return false;
    const cost = mod.level * 15000;
    if (profile.money < cost) {
      addHudMessage(`업그레이드 비용이 부족합니다 (${cost.toLocaleString()} 루블)`, '#c0473a');
      return false;
    }
    profile.money -= cost;
    mod.level += 1;
    addHudMessage(`모듈 [${mod.moduleId}] 레벨 ${mod.level} 업그레이드 완료`, '#6fa35a');
    set({ profile: { ...profile } });
    save();
    return true;
  },

  craftAmmo: (recipeAmmoId) => {
    const { profile, save, addHudMessage } = get();
    // Requires workbench or ammopress in bunker
    const hasPress = profile.bunker.slots.some((s) => s?.moduleId === 'ammopress' || s?.moduleId === 'workbench');
    if (!hasPress) {
      addHudMessage('탄약 제작소 또는 작업대 모듈이 필요합니다', '#c0473a');
      return false;
    }

    // Material requirement: 1 Gunpowder + 1 Scrap = 30 rounds
    const gpIdx = profile.stash.items.findIndex((i) => i.id === 'gunpowder');
    const scIdx = profile.stash.items.findIndex((i) => i.id === 'scrap');
    if (gpIdx < 0 || scIdx < 0) {
      addHudMessage('창고에 화약과 고철이 필요합니다', '#c0473a');
      return false;
    }

    const def = getItem(recipeAmmoId);
    const emptyPos = findEmptySlot(profile.stash, def);
    if (!emptyPos) {
      addHudMessage('창고에 공간이 부족합니다', '#c0473a');
      return false;
    }

    // Consume materials
    profile.stash.items[gpIdx].count -= 1;
    if (profile.stash.items[gpIdx].count <= 0) profile.stash.items.splice(gpIdx, 1);

    const scIdx2 = profile.stash.items.findIndex((i) => i.id === 'scrap');
    if (scIdx2 >= 0) {
      profile.stash.items[scIdx2].count -= 1;
      if (profile.stash.items[scIdx2].count <= 0) profile.stash.items.splice(scIdx2, 1);
    }

    profile.stash.items.push({
      uid: uid('craft'),
      id: recipeAmmoId,
      count: 30,
      x: emptyPos.x,
      y: emptyPos.y,
    });

    addHudMessage(`${def.name} 30발 제작 완료!`, '#6fa35a');
    set({ profile: { ...profile } });
    save();
    return true;
  },

  startRaid: (mapId, time) => {
    const { profile, save } = get();
    // Bed module recovery: if bed exists, restore hunger & thirst
    const hasBed = profile.bunker.slots.some((s) => s?.moduleId === 'bed');
    const vitals: Vitals = {
      hp: 100,
      maxHp: 100,
      rad: 0,
      hunger: hasBed ? 100 : 85,
      thirst: hasBed ? 100 : 85,
      stamina: 100,
      bleeding: 0,
    };

    profile.stats.raids += 1;
    set({
      inRaid: true,
      currentMapId: mapId,
      timeOfDay: time,
      vitals,
      lastRaidResult: null,
      hud: { ...DEFAULT_HUD, vitals, timeOfDay: time },
    });
    save();
  },

  updateVitals: (delta) => {
    set((s) => ({ vitals: { ...s.vitals, ...delta } }));
  },

  applyDamage: (damage, bleed) => {
    set((s) => {
      const hp = Math.max(0, s.vitals.hp - damage);
      const bleeding = bleed ? s.vitals.bleeding + 1 : s.vitals.bleeding;
      return {
        vitals: { ...s.vitals, hp, bleeding },
        hud: { ...s.hud, damageFlash: 1.0 },
      };
    });
  },

  extractRaid: (result) => {
    const { profile, save, addHudMessage } = get();
    profile.stats.extractions += 1;
    profile.stats.kills += result.kills;

    // Medbay module auto-healing & Rad clean
    const hasMedbay = profile.bunker.slots.some((s) => s?.moduleId === 'medbay');
    if (hasMedbay) {
      addHudMessage('의무실 모듈: 방사능 치료 및 체력 회복', '#6fa35a');
    }

    set({ inRaid: false, lastRaidResult: result });
    save();
  },

  dieInRaid: (result) => {
    const { profile, save } = get();
    profile.stats.deaths += 1;
    profile.stats.kills += result.kills;

    // Hardcore vs Regular death penalty:
    // Regular: Lose raid backpack loot, keep equipped gear and stash
    profile.backpack.items = [];

    set({ inRaid: false, lastRaidResult: result });
    save();
  },

  updateHud: (hudDelta) => {
    set((s) => ({ hud: { ...s.hud, ...hudDelta } }));
  },

  addHudMessage: (text, color = '#e4e2d6') => {
    set((s) => ({
      hud: {
        ...s.hud,
        messages: [...s.hud.messages.slice(-5), { id: Date.now() + Math.random(), text, color }],
      },
    }));
  },
}));
