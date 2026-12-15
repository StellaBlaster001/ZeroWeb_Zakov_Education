// ZERO WEB : ZAKOV - Shared type definitions (SOAP-style data contracts)
// Every runtime system depends on these contracts only, never on each other's internals.

export type Caliber = '9x18' | '9x19' | '545x39' | '556x45' | '762x39' | '762x54' | '12ga' | '57x28' | '127x55';
export type AmmoGrade = 'FMJ' | 'PS' | 'AP';
export type ModSlot = 'barrel' | 'scope' | 'magazine' | 'stock' | 'muzzle' | 'tactical' | 'grip' | 'handguard';
export const MOD_SLOTS: ModSlot[] = ['barrel', 'scope', 'magazine', 'stock', 'muzzle', 'tactical', 'grip', 'handguard'];
export type Platform = 'pistol' | 'smg' | 'ak' | 'ar' | 'rifle' | 'shotgun';
export type FireMode = 'semi' | 'burst' | 'auto';

export type FactionId = 'loners' | 'greenArmy' | 'crimson' | 'scientists' | 'bandits' | 'mutants';
export const REP_FACTIONS: FactionId[] = ['loners', 'greenArmy', 'crimson', 'scientists', 'bandits'];

export type ItemCategory =
  | 'weapon'
  | 'ammo'
  | 'part'
  | 'armor'
  | 'medical'
  | 'food'
  | 'drink'
  | 'material'
  | 'valuable'
  | 'module'
  | 'gear'
  | 'quest';

export interface WeaponStats {
  caliber: Caliber;
  platform: Platform;
  modes: FireMode[];
  rpm: number;
  damageMul: number;
  spread: number; // hip spread (degrees, full cone)
  adsSpread: number; // aimed spread (degrees)
  recoil: number; // spread bloom added per shot (degrees)
  ergonomics: number; // 0-100, faster ADS convergence & reload
  magSize: number;
  reloadTime: number; // seconds
  range: number; // effective range in world units
  noise: number; // hearing radius of a shot
  slots: ModSlot[];
  wear: number; // durability lost per shot
  pellets?: number;
}

export interface AmmoStats {
  caliber: Caliber;
  grade: AmmoGrade;
  damage: number;
  pen: number; // penetration power (armor class * 10 scale)
  bleed: number; // bleed chance on penetrating hit 0..1
}

export interface PartMods {
  recoil?: number; // % delta (negative = better)
  ergonomics?: number; // flat delta
  noise?: number; // % delta
  spread?: number; // % delta
  range?: number; // % delta
  magSize?: number; // flat delta
  aimPan?: number; // % delta of ADS camera pan distance
  light?: boolean;
  laser?: boolean;
}

export interface PartStats {
  slot: ModSlot;
  platforms: Platform[];
  mods: PartMods;
}

export interface ArmorStats {
  armorClass: number; // 1..6
  durability: number;
  speedPenalty: number; // 0..0.3
}

export interface ConsumableStats {
  hp?: number;
  rad?: number;
  hunger?: number;
  thirst?: number;
  stamina?: number;
  stopBleed?: boolean;
  useTime: number;
}

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  w: number;
  h: number;
  price: number; // base price in rubles
  maxStack: number;
  tier: number; // 1..3 loot rarity tier
  color: string; // icon tint (code-first icon)
  glyph: string; // short icon label
  desc: string;
  weapon?: WeaponStats;
  ammo?: AmmoStats;
  part?: PartStats;
  armor?: ArmorStats;
  consumable?: ConsumableStats;
  moduleId?: string;
}

export interface MagState {
  ammoId: string | null;
  count: number;
}

export interface ItemInstance {
  uid: string;
  id: string;
  count: number;
  x: number;
  y: number;
  dur?: number; // weapon/armor durability (0..100 for weapons, armor uses def durability)
  mods?: Partial<Record<ModSlot, string>>;
  mag?: MagState;
}

export interface Grid {
  w: number;
  h: number;
  items: ItemInstance[];
}

export type EquipSlot = 'primary' | 'secondary' | 'armor';
export const EQUIP_SLOTS: EquipSlot[] = ['primary', 'secondary', 'armor'];

export interface InstalledModule {
  moduleId: string;
  level: number;
}

export interface QuestProgress {
  questId: string;
  progress: number;
}

export interface Profile {
  version: number;
  money: number;
  stash: Grid;
  backpack: Grid;
  equip: Record<EquipSlot, ItemInstance | null>;
  reputation: Record<FactionId, number>;
  tradeVolume: Record<FactionId, number>;
  membership: 'greenArmy' | 'crimson' | null;
  quests: { active: QuestProgress[]; completed: string[] };
  bunker: { slots: (InstalledModule | null)[] };
  custom: { body: string; armor: string; visor: string };
  stats: { raids: number; extractions: number; deaths: number; kills: number; bossKills: string[] };
  settings: { hardcore: boolean; volume: number };
  rangeBest: number;
  unlockedMaps: string[];
}

export type TimeOfDay = 'day' | 'dusk' | 'night';

export interface RaidConfig {
  mapId: string;
  time: TimeOfDay;
  seed: number;
}

export interface Vitals {
  hp: number;
  maxHp: number;
  rad: number;
  hunger: number;
  thirst: number;
  stamina: number;
  bleeding: number; // bleed stacks
}

export interface RaidHud {
  vitals: Vitals;
  weaponName: string;
  ammoInMag: number;
  magSize: number;
  ammoName: string;
  reserve: number;
  fireMode: FireMode;
  reloading: number; // 0..1 progress, 0 = not reloading
  ads: boolean;
  sprinting: boolean;
  noise: number;
  interact: string | null;
  extract: { active: boolean; remaining: number; name: string } | null;
  extractDirs: { name: string; angle: number; dist: number }[];
  messages: { id: number; text: string; color: string }[];
  mapName: string;
  timeOfDay: TimeOfDay;
  nvg: boolean;
  hasNvg: boolean;
  fps: number;
  enemiesVisible: number;
  geiger: number;
  hitMarker: number;
  damageFlash: number;
}

export interface RaidResult {
  outcome: 'extracted' | 'dead' | 'aborted';
  kills: number;
  killedBy?: string;
  duration: number;
  lootValue: number;
  killLog: { faction: FactionId; kind: string; boss?: string }[];
  visitedPois: string[];
}
