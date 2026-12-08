// ZERO WEB : ZAKOV - Factions, reputation tiers and NPC archetypes
import type { FactionId, AmmoGrade } from '../CoreEngine/Types';

export interface FactionDef {
  id: FactionId;
  name: string;
  color: string;
  questGiver: string;
  trader: string | null;
  initialRep: number;
  desc: string;
}

export const FACTIONS: Record<FactionId, FactionDef> = {
  loners: { id: 'loners', name: '로너', color: '#c8a050', questGiver: '바텐더', trader: '바텐더', initialRep: 300, desc: '숲 지역 민간인 및 초보 사냥꾼 세력.' },
  greenArmy: { id: 'greenArmy', name: '그린 아미', color: '#5a8a4a', questGiver: '아르테모비치 장군', trader: '알렉세이 안드레예비치', initialRep: 300, desc: '바르샤바 조약기구 계열 군사 세력.' },
  crimson: { id: 'crimson', name: '크림슨 코퍼레이션', color: '#b03a3a', questGiver: '레이나드 셰퍼드', trader: '다니엘 베이커', initialRep: 300, desc: '서방 규격 고성능 무장 세력.' },
  scientists: { id: 'scientists', name: '과학자', color: '#5aa0c8', questGiver: '연구원', trader: '닥터', initialRep: 300, desc: '의료품·방사능 방호복·탐지기 취급.' },
  bandits: { id: 'bandits', name: '도적', color: '#7a5a3a', questGiver: '없음', trader: null, initialRep: 0, desc: '전 맵 스폰, 플레이어 발견 시 선제공격.' },
  mutants: { id: 'mutants', name: '돌연변이', color: '#6a8a2a', questGiver: '없음', trader: null, initialRep: 0, desc: '구울, 멧돼지, 늑대.' },
};

export const REP_MIN = 0;
export const REP_MAX = 1000;
export const REP_HOSTILE_MAX = 249; // 0..249 Red
export const REP_FRIENDLY_MIN = 600; // 600+ Green
export const REP_DARK_GREEN_MIN = 850;
export const TRADE_VOLUME_PER_POINT = 20000;

export type RepTier = 'red' | 'yellow' | 'green' | 'darkGreen';
export function repTier(rep: number): RepTier {
  if (rep <= REP_HOSTILE_MAX) return 'red';
  if (rep < REP_FRIENDLY_MIN) return 'yellow';
  if (rep < REP_DARK_GREEN_MIN) return 'green';
  return 'darkGreen';
}
export const REP_TIER_INFO: Record<RepTier, { name: string; color: string }> = {
  red: { name: '적대 (Red)', color: '#c0473a' },
  yellow: { name: '중립 (Yellow)', color: '#c8b45a' },
  green: { name: '우호 (Green)', color: '#6fa35a' },
  darkGreen: { name: '동맹 (Dark-Green)', color: '#2f7a3a' },
};

/** NPC <-> NPC hostility (symmetric). Player hostility is reputation-driven (see Faction system). */
export function factionsHostile(a: FactionId, b: FactionId): boolean {
  if (a === b) return false;
  if (a === 'mutants' || b === 'mutants') return true;
  if (a === 'bandits' || b === 'bandits') return true;
  const pair = [a, b].sort().join('|');
  return pair === 'crimson|greenArmy';
}

// ---------------------------------------------------------------- NPC archetypes
export type NpcKind = 'human' | 'ghoul' | 'boar' | 'wolf';

export interface Archetype {
  id: string;
  name: string;
  faction: FactionId;
  kind: NpcKind;
  hp: number;
  armorId: string | null;
  weapons: string[];
  ammoGrades: AmmoGrade[];
  speed: number;
  sight: number;
  accuracy: number; // spread multiplier (lower = deadlier)
  reaction: number; // seconds before first shot
  sprite: string;
  scale: number;
  lootTier: number;
  boss?: string;
  bossTag?: string;
  melee?: { damage: number; range: number; cooldown: number; bleed: number };
}

const human = (a: Omit<Archetype, 'kind'>): Archetype => ({ kind: 'human', ...a });

export const ARCHETYPES: Record<string, Archetype> = Object.fromEntries(
  [
    human({ id: 'bandit_thug', name: '도적', faction: 'bandits', hp: 80, armorId: 'armor_jacket', weapons: ['pm', 'toz', 'mosin'], ammoGrades: ['FMJ'], speed: 3.0, sight: 20, accuracy: 1.5, reaction: 0.75, sprite: 'bandit', scale: 1, lootTier: 1 }),
    human({ id: 'bandit_gunner', name: '도적 총잡이', faction: 'bandits', hp: 100, armorId: 'armor_paca', weapons: ['aks74u', 'akm'], ammoGrades: ['FMJ', 'PS'], speed: 3.1, sight: 22, accuracy: 1.3, reaction: 0.65, sprite: 'bandit_gunner', scale: 1, lootTier: 2 }),
    human({ id: 'army_soldier', name: '그린 아미 병사', faction: 'greenArmy', hp: 110, armorId: 'armor_kora', weapons: ['ak74', 'aks74u'], ammoGrades: ['FMJ', 'PS'], speed: 3.0, sight: 24, accuracy: 1.1, reaction: 0.55, sprite: 'army', scale: 1, lootTier: 2 }),
    human({ id: 'army_heavy', name: '그린 아미 중화기병', faction: 'greenArmy', hp: 130, armorId: 'armor_6b23', weapons: ['akm', 'ak74'], ammoGrades: ['PS', 'AP'], speed: 2.7, sight: 24, accuracy: 1.0, reaction: 0.55, sprite: 'army_heavy', scale: 1.05, lootTier: 3 }),
    human({ id: 'crimson_operator', name: '크림슨 오퍼레이터', faction: 'crimson', hp: 120, armorId: 'armor_crimson', weapons: ['m4'], ammoGrades: ['PS', 'AP'], speed: 3.2, sight: 26, accuracy: 0.9, reaction: 0.5, sprite: 'crimson', scale: 1, lootTier: 3 }),
    human({ id: 'loner_hunter', name: '로너 사냥꾼', faction: 'loners', hp: 90, armorId: 'armor_jacket', weapons: ['mosin', 'toz', 'aks74u'], ammoGrades: ['FMJ'], speed: 3.0, sight: 22, accuracy: 1.3, reaction: 0.7, sprite: 'loner', scale: 1, lootTier: 1 }),
    human({ id: 'scientist_guard', name: '과학자 경비', faction: 'scientists', hp: 100, armorId: 'armor_kora', weapons: ['mp5'], ammoGrades: ['FMJ', 'PS'], speed: 3.0, sight: 22, accuracy: 1.2, reaction: 0.6, sprite: 'scientist', scale: 1, lootTier: 2 }),
    human({ id: 'horizon_agent', name: '호라이즌 요원', faction: 'bandits', hp: 120, armorId: 'armor_6b23', weapons: ['m4', 'ak74'], ammoGrades: ['PS', 'AP'], speed: 3.2, sight: 26, accuracy: 0.95, reaction: 0.5, sprite: 'horizon', scale: 1, lootTier: 3 }),
    { id: 'ghoul', name: '구울', faction: 'mutants' as FactionId, kind: 'ghoul' as NpcKind, hp: 150, armorId: null, weapons: [], ammoGrades: [], speed: 2.7, sight: 16, accuracy: 1, reaction: 0.3, sprite: 'ghoul', scale: 1.05, lootTier: 1, melee: { damage: 16, range: 1.3, cooldown: 1.1, bleed: 0.35 } },
    { id: 'boar', name: '변이 멧돼지', faction: 'mutants' as FactionId, kind: 'boar' as NpcKind, hp: 170, armorId: null, weapons: [], ammoGrades: [], speed: 3.4, sight: 18, accuracy: 1, reaction: 0.4, sprite: 'boar', scale: 1.1, lootTier: 1, melee: { damage: 24, range: 1.5, cooldown: 1.6, bleed: 0.25 } },
    { id: 'wolf', name: '변이 늑대', faction: 'mutants' as FactionId, kind: 'wolf' as NpcKind, hp: 60, armorId: null, weapons: [], ammoGrades: [], speed: 6.2, sight: 20, accuracy: 1, reaction: 0.2, sprite: 'wolf', scale: 0.9, lootTier: 1, melee: { damage: 10, range: 1.2, cooldown: 0.8, bleed: 0.3 } },
    // Bosses
    human({ id: 'boss_lazar', name: '라자르', faction: 'bandits', hp: 420, armorId: 'armor_6b23', weapons: ['akm'], ammoGrades: ['PS'], speed: 2.8, sight: 26, accuracy: 0.85, reaction: 0.45, sprite: 'boss_lazar', scale: 1.2, lootTier: 3, boss: 'lazar', bossTag: 'lazar_tag' }),
    human({ id: 'boss_arman', name: '아르만', faction: 'bandits', hp: 380, armorId: 'armor_kora', weapons: ['ak74'], ammoGrades: ['PS', 'AP'], speed: 4.4, sight: 26, accuracy: 0.85, reaction: 0.4, sprite: 'boss_arman', scale: 1.2, lootTier: 3, boss: 'arman', bossTag: 'arman_tag' }),
    human({ id: 'boss_horizon', name: '호라이즌 사령관', faction: 'bandits', hp: 450, armorId: 'armor_crimson', weapons: ['svd'], ammoGrades: ['PS'], speed: 3.0, sight: 34, accuracy: 0.7, reaction: 0.6, sprite: 'boss_horizon', scale: 1.2, lootTier: 3, boss: 'horizon', bossTag: 'horizon_tag' }),
    human({ id: 'boss_kibba', name: '키바', faction: 'bandits', hp: 460, armorId: 'armor_crimson', weapons: ['saiga'], ammoGrades: ['PS'], speed: 3.2, sight: 22, accuracy: 0.9, reaction: 0.4, sprite: 'boss_kibba', scale: 1.25, lootTier: 3, boss: 'kibba', bossTag: 'kibba_tag' }),
    human({ id: 'boss_valentin', name: '발렌틴', faction: 'bandits', hp: 540, armorId: 'armor_6b43', weapons: ['m4'], ammoGrades: ['AP'], speed: 3.0, sight: 30, accuracy: 0.75, reaction: 0.4, sprite: 'boss_valentin', scale: 1.25, lootTier: 3, boss: 'valentin', bossTag: 'valentin_tag' }),
  ].map((a) => [a.id, a]),
);

export function getArchetype(id: string): Archetype {
  return ARCHETYPES[id] ?? ARCHETYPES.bandit_thug;
}
