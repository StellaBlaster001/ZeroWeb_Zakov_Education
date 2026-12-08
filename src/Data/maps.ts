// ZERO WEB : ZAKOV - World map definitions (5 regions)
// Fixed landmark POI chunks + randomly arranged outer tile chunks (procedural generation).

export type PoiType =
  | 'village'
  | 'sawmill'
  | 'police'
  | 'lab'
  | 'motel'
  | 'radio_tower'
  | 'warehouse'
  | 'refinery'
  | 'horizon_base'
  | 'gun_store'
  | 'food_court'
  | 'parking'
  | 'park'
  | 'ruins'
  | 'city_hall';

export type TileType = 'forest' | 'clearing' | 'swamp' | 'ruin' | 'wreck_field' | 'anomaly_field' | 'camp' | 'urban' | 'lot';

export interface MapDef {
  id: string;
  name: string;
  difficulty: string;
  desc: string;
  chunks: number; // map = chunks x chunks
  chunkSize: number;
  palette: { grass: string; grassAlt: string; dirt: string; road: string; floor: string };
  tiles: { type: TileType; weight: number }[];
  pois: { type: PoiType; name: string }[];
  boss: { archetype: string; escorts: string[]; behavior: 'guard' | 'roam' | 'patrol'; poi: PoiType };
  spawns: { archetype: string; weight: number; requiresQuest?: string }[];
  squads: number; // number of human squads
  mutants: { archetype: string; weight: number }[];
  mutantGroups: number;
  lootTier: number;
  radiation: number; // ambient radiation zones count
  anomalies: number;
  entryFee: number;
  recommendedGear: string;
}

export const MAPS: MapDef[] = [
  {
    id: 'forest', name: '숲 (Forest)', difficulty: '초급', desc: '마을 중심부, 제재소, 경찰서. 보스 라자르와 호위병이 마을 중앙에 상주한다.',
    chunks: 5, chunkSize: 32,
    palette: { grass: '#4f6b3a', grassAlt: '#5d7a40', dirt: '#6e5f44', road: '#5a5650', floor: '#6b5a44' },
    tiles: [{ type: 'forest', weight: 5 }, { type: 'clearing', weight: 2 }, { type: 'swamp', weight: 1 }, { type: 'wreck_field', weight: 1 }, { type: 'anomaly_field', weight: 1 }, { type: 'camp', weight: 1 }],
    pois: [{ type: 'village', name: '마을 중심부' }, { type: 'sawmill', name: '제재소' }, { type: 'police', name: '경찰서' }],
    boss: { archetype: 'boss_lazar', escorts: ['bandit_gunner', 'bandit_gunner', 'bandit_thug'], behavior: 'guard', poi: 'village' },
    spawns: [{ archetype: 'bandit_thug', weight: 5 }, { archetype: 'bandit_gunner', weight: 2 }, { archetype: 'army_soldier', weight: 2 }, { archetype: 'loner_hunter', weight: 2 }, { archetype: 'crimson_operator', weight: 1, requiresQuest: 'cr_contact' }],
    squads: 7,
    mutants: [{ archetype: 'wolf', weight: 3 }, { archetype: 'boar', weight: 2 }, { archetype: 'ghoul', weight: 1 }],
    mutantGroups: 4, lootTier: 1, radiation: 3, anomalies: 3, entryFee: 0, recommendedGear: '권총/산탄총, 등급 1~2 방어구',
  },
  {
    id: 'camp', name: '임시 캠프 (Makeshift Camp)', difficulty: '중초급', desc: '콘크리트 연구소, 모텔, 라디오 타워. 보스 아르만이 맵 전역을 빠르게 배회한다.',
    chunks: 5, chunkSize: 32,
    palette: { grass: '#5a6a3c', grassAlt: '#6a7444', dirt: '#74644a', road: '#58554f', floor: '#77705f' },
    tiles: [{ type: 'forest', weight: 3 }, { type: 'clearing', weight: 3 }, { type: 'camp', weight: 2 }, { type: 'ruin', weight: 1 }, { type: 'anomaly_field', weight: 1 }, { type: 'swamp', weight: 1 }],
    pois: [{ type: 'lab', name: '콘크리트 연구소' }, { type: 'motel', name: '모텔' }, { type: 'radio_tower', name: '라디오 타워' }],
    boss: { archetype: 'boss_arman', escorts: ['bandit_gunner', 'bandit_gunner'], behavior: 'roam', poi: 'motel' },
    spawns: [{ archetype: 'bandit_gunner', weight: 4 }, { archetype: 'bandit_thug', weight: 2 }, { archetype: 'army_soldier', weight: 3 }, { archetype: 'scientist_guard', weight: 2 }, { archetype: 'crimson_operator', weight: 1, requiresQuest: 'cr_contact' }],
    squads: 8,
    mutants: [{ archetype: 'ghoul', weight: 2 }, { archetype: 'wolf', weight: 2 }, { archetype: 'boar', weight: 1 }],
    mutantGroups: 4, lootTier: 2, radiation: 4, anomalies: 4, entryFee: 1500, recommendedGear: 'SMG/AK, 등급 2~3 방어구',
  },
  {
    id: 'industrial', name: '산업 지대 (Industrial Area)', difficulty: '중급', desc: '물류 창고, 정유 시설, 호라이즌 기지. 경비 병력과 호라이즌 요원이 교전한다.',
    chunks: 5, chunkSize: 32,
    palette: { grass: '#5b6243', grassAlt: '#666a4c', dirt: '#6f6553', road: '#4f4d4a', floor: '#6a6862' },
    tiles: [{ type: 'lot', weight: 3 }, { type: 'ruin', weight: 2 }, { type: 'wreck_field', weight: 2 }, { type: 'clearing', weight: 1 }, { type: 'forest', weight: 1 }, { type: 'anomaly_field', weight: 1 }],
    pois: [{ type: 'warehouse', name: '물류 창고' }, { type: 'refinery', name: '정유 시설' }, { type: 'horizon_base', name: '호라이즌 기지' }],
    boss: { archetype: 'boss_horizon', escorts: ['horizon_agent', 'horizon_agent', 'horizon_agent'], behavior: 'guard', poi: 'horizon_base' },
    spawns: [{ archetype: 'horizon_agent', weight: 3 }, { archetype: 'army_soldier', weight: 3 }, { archetype: 'army_heavy', weight: 2 }, { archetype: 'bandit_gunner', weight: 2 }, { archetype: 'crimson_operator', weight: 2, requiresQuest: 'cr_contact' }],
    squads: 9,
    mutants: [{ archetype: 'ghoul', weight: 3 }, { archetype: 'wolf', weight: 1 }],
    mutantGroups: 3, lootTier: 2, radiation: 5, anomalies: 4, entryFee: 3000, recommendedGear: 'AK/M4 + PS탄, 등급 3~4 방어구',
  },
  {
    id: 'mall', name: '쇼핑몰 (Mall)', difficulty: '중상급', desc: '키바 총기 상점, 푸드코트, 지하 주차장. 보스 키바가 상점과 식당가를 순찰한다.',
    chunks: 5, chunkSize: 32,
    palette: { grass: '#566040', grassAlt: '#5f6648', dirt: '#6a6150', road: '#4a4947', floor: '#7a776c' },
    tiles: [{ type: 'lot', weight: 4 }, { type: 'urban', weight: 3 }, { type: 'wreck_field', weight: 2 }, { type: 'ruin', weight: 1 }, { type: 'anomaly_field', weight: 1 }],
    pois: [{ type: 'gun_store', name: '키바 총기 상점' }, { type: 'food_court', name: '푸드코트' }, { type: 'parking', name: '지하 주차장' }],
    boss: { archetype: 'boss_kibba', escorts: ['bandit_gunner', 'bandit_gunner', 'bandit_gunner'], behavior: 'patrol', poi: 'gun_store' },
    spawns: [{ archetype: 'bandit_gunner', weight: 4 }, { archetype: 'army_heavy', weight: 2 }, { archetype: 'horizon_agent', weight: 1 }, { archetype: 'crimson_operator', weight: 2, requiresQuest: 'cr_contact' }],
    squads: 9,
    mutants: [{ archetype: 'ghoul', weight: 3 }, { archetype: 'wolf', weight: 1 }],
    mutantGroups: 3, lootTier: 3, radiation: 4, anomalies: 3, entryFee: 5000, recommendedGear: 'M4/AKM + AP탄, 등급 4~5 방어구',
  },
  {
    id: 'zakov', name: '자코프 시가지 (Zakov)', difficulty: '상급', desc: '북서쪽 공원, 시가지 폐허, 시청. 발렌틴과 대규모 분대 교전이 빈발한다.',
    chunks: 5, chunkSize: 32,
    palette: { grass: '#525a3e', grassAlt: '#5a6044', dirt: '#655c4c', road: '#454442', floor: '#6e6a60' },
    tiles: [{ type: 'urban', weight: 4 }, { type: 'ruin', weight: 3 }, { type: 'wreck_field', weight: 2 }, { type: 'lot', weight: 1 }, { type: 'anomaly_field', weight: 1 }],
    pois: [{ type: 'city_hall', name: '시청' }, { type: 'park', name: '북서쪽 공원' }, { type: 'ruins', name: '시가지 폐허' }],
    boss: { archetype: 'boss_valentin', escorts: ['army_heavy', 'horizon_agent', 'horizon_agent', 'bandit_gunner', 'bandit_gunner'], behavior: 'guard', poi: 'city_hall' },
    spawns: [{ archetype: 'army_heavy', weight: 3 }, { archetype: 'horizon_agent', weight: 3 }, { archetype: 'bandit_gunner', weight: 2 }, { archetype: 'crimson_operator', weight: 3, requiresQuest: 'cr_contact' }],
    squads: 11,
    mutants: [{ archetype: 'ghoul', weight: 2 }, { archetype: 'boar', weight: 1 }],
    mutantGroups: 3, lootTier: 3, radiation: 6, anomalies: 5, entryFee: 8000, recommendedGear: '최상급 무장 + AP탄, 등급 5~6 방어구',
  },
];

export function getMap(id: string): MapDef {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}
