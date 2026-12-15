// ZERO WEB : ZAKOV - Item catalog (weapons, ammo, parts, armor, consumables, materials, modules)
// Pure data. Values are ZERO Sievert 1-inspired and tuned for the web prototype.
import type { ItemDef, Caliber, AmmoGrade, PartMods, Platform, ModSlot } from '../CoreEngine/Types';

const ALL_SLOTS: ModSlot[] = ['barrel', 'scope', 'magazine', 'stock', 'muzzle', 'tactical', 'grip', 'handguard'];
const PISTOL_SLOTS: ModSlot[] = ['magazine', 'muzzle', 'tactical', 'grip'];

const items: ItemDef[] = [];
const add = (d: ItemDef) => items.push(d);

// ---------------------------------------------------------------- Weapons
type W = Omit<ItemDef, 'category' | 'maxStack' | 'glyph' | 'color'> & { glyph?: string; color?: string };
const weapon = (d: W) => add({ category: 'weapon', maxStack: 1, color: '#8a8f7a', glyph: d.glyph ?? d.name.slice(0, 4), ...d });

weapon({ id: 'pm', name: 'PM 권총', w: 2, h: 1, price: 6000, tier: 1, glyph: 'PM', desc: '9x18 마카로프. 값싸고 믿을 만한 보조무기.',
  weapon: { caliber: '9x18', platform: 'pistol', modes: ['semi'], rpm: 600, damageMul: 1, spread: 7, adsSpread: 2.4, recoil: 1.6, ergonomics: 82, magSize: 8, reloadTime: 1.6, range: 22, noise: 30, slots: PISTOL_SLOTS, wear: 0.05 } });
weapon({ id: 'glock', name: 'Glock-17', w: 2, h: 1, price: 16000, tier: 2, glyph: 'G17', desc: '9x19 서방제 권총. 대용량 탄창.',
  weapon: { caliber: '9x19', platform: 'pistol', modes: ['semi'], rpm: 600, damageMul: 1, spread: 6.5, adsSpread: 2.0, recoil: 1.3, ergonomics: 86, magSize: 17, reloadTime: 1.5, range: 24, noise: 31, slots: PISTOL_SLOTS, wear: 0.04 } });
weapon({ id: 'mp5', name: 'MP5', w: 3, h: 2, price: 30000, tier: 2, glyph: 'MP5', desc: '9x19 기관단총. 낮은 반동과 높은 연사력.',
  weapon: { caliber: '9x19', platform: 'smg', modes: ['semi', 'auto'], rpm: 800, damageMul: 1, spread: 8, adsSpread: 2.6, recoil: 1.0, ergonomics: 76, magSize: 30, reloadTime: 2.2, range: 28, noise: 32, slots: ALL_SLOTS, wear: 0.03 } });
weapon({ id: 'aks74u', name: 'AKS-74U', w: 3, h: 2, price: 34000, tier: 2, glyph: '74U', desc: '5.45x39 단축형 카빈. 근거리 교전용.',
  weapon: { caliber: '545x39', platform: 'ak', modes: ['semi', 'auto'], rpm: 700, damageMul: 1, spread: 8, adsSpread: 2.4, recoil: 1.6, ergonomics: 62, magSize: 30, reloadTime: 2.4, range: 32, noise: 38, slots: ALL_SLOTS, wear: 0.04 } });
weapon({ id: 'ak74', name: 'AK-74M', w: 4, h: 2, price: 52000, tier: 2, glyph: 'AK74', desc: '5.45x39 돌격소총. 그린 아미 제식.',
  weapon: { caliber: '545x39', platform: 'ak', modes: ['semi', 'auto'], rpm: 650, damageMul: 1, spread: 7, adsSpread: 1.7, recoil: 1.5, ergonomics: 52, magSize: 30, reloadTime: 2.5, range: 42, noise: 40, slots: ALL_SLOTS, wear: 0.035 } });
weapon({ id: 'akm', name: 'AKM', w: 4, h: 2, price: 56000, tier: 2, glyph: 'AKM', desc: '7.62x39 돌격소총. 강력하지만 반동이 크다.',
  weapon: { caliber: '762x39', platform: 'ak', modes: ['semi', 'auto'], rpm: 600, damageMul: 1, spread: 7.5, adsSpread: 2.0, recoil: 2.2, ergonomics: 46, magSize: 30, reloadTime: 2.6, range: 42, noise: 42, slots: ALL_SLOTS, wear: 0.035 } });
weapon({ id: 'm4', name: 'M4A1', w: 4, h: 2, price: 92000, tier: 3, glyph: 'M4', desc: '5.56x45 서방 규격 카빈. 크림슨 제식.',
  weapon: { caliber: '556x45', platform: 'ar', modes: ['semi', 'burst', 'auto'], rpm: 835, damageMul: 1, spread: 6.5, adsSpread: 1.4, recoil: 1.2, ergonomics: 62, magSize: 30, reloadTime: 2.3, range: 44, noise: 40, slots: ALL_SLOTS, wear: 0.03 } });
weapon({ id: 'mosin', name: '모신-나강', w: 5, h: 1, price: 22000, tier: 1, glyph: 'MOS', desc: '7.62x54R 볼트액션. 한 발의 무게.',
  weapon: { caliber: '762x54', platform: 'rifle', modes: ['semi'], rpm: 75, damageMul: 1.1, spread: 6, adsSpread: 0.5, recoil: 5, ergonomics: 40, magSize: 5, reloadTime: 3.2, range: 60, noise: 50, slots: ['scope', 'muzzle', 'stock'], wear: 0.06 } });
weapon({ id: 'svd', name: 'SVD', w: 5, h: 2, price: 115000, tier: 3, glyph: 'SVD', desc: '7.62x54R 지정사수 소총. 반자동.',
  weapon: { caliber: '762x54', platform: 'rifle', modes: ['semi'], rpm: 600, damageMul: 1, spread: 6, adsSpread: 0.6, recoil: 4, ergonomics: 36, magSize: 10, reloadTime: 2.8, range: 62, noise: 50, slots: ALL_SLOTS, wear: 0.05 } });
weapon({ id: 'toz', name: 'TOZ-34', w: 4, h: 1, price: 9000, tier: 1, glyph: 'TOZ', desc: '12게이지 2연발 산탄총.',
  weapon: { caliber: '12ga', platform: 'shotgun', modes: ['semi'], rpm: 300, damageMul: 1, spread: 11, adsSpread: 7, recoil: 4, ergonomics: 55, magSize: 2, reloadTime: 2.0, range: 16, noise: 45, slots: ['muzzle', 'stock', 'tactical'], wear: 0.06, pellets: 8 } });
weapon({ id: 'saiga', name: 'Saiga-12', w: 4, h: 2, price: 40000, tier: 2, glyph: 'S12', desc: '12게이지 자동/반자동 산탄총.',
  weapon: { caliber: '12ga', platform: 'shotgun', modes: ['semi', 'auto'], rpm: 200, damageMul: 1, spread: 10, adsSpread: 6, recoil: 3.2, ergonomics: 50, magSize: 8, reloadTime: 2.6, range: 17, noise: 45, slots: ['scope', 'magazine', 'stock', 'muzzle', 'tactical'], wear: 0.05, pellets: 8 } });
weapon({ id: 'HK_G11', name: 'HK G11 K2', w: 4, h: 2, price: 85000, tier: 3, glyph: 'G11', desc: '5.7x28mm 모듈러 돌격소총 (단발/연사).',
  weapon: { caliber: '57x28', platform: 'ar', modes: ['semi', 'auto'], rpm: 460, damageMul: 1, spread: 5.8, adsSpread: 1.2, recoil: 1.1, ergonomics: 58, magSize: 40, reloadTime: 2.5, range: 46, noise: 38, slots: ['barrel', 'scope', 'magazine', 'stock', 'handguard', 'tactical'], wear: 0.03 } });
weapon({ id: 'HK_G11_special', name: 'HK G11 K2 12.7mm Special', w: 4, h: 2, price: 125000, tier: 3, glyph: 'G11S', desc: '12.7x55mm 대구경 개조형 HK G11 K2 (단발/연사).',
  weapon: { caliber: '127x55', platform: 'ar', modes: ['semi', 'auto'], rpm: 600, damageMul: 1.15, spread: 6.2, adsSpread: 1.4, recoil: 1.8, ergonomics: 50, magSize: 20, reloadTime: 2.75, range: 52, noise: 48, slots: ['barrel', 'scope', 'magazine', 'stock', 'handguard', 'tactical'], wear: 0.04 } });

// ---------------------------------------------------------------- Ammo
const CAL_NAME: Record<Caliber, string> = { '9x18': '9x18mm', '9x19': '9x19mm', '545x39': '5.45x39', '556x45': '5.56x45', '762x39': '7.62x39', '762x54': '7.62x54R', '12ga': '12게이지', '57x28': '5.7x28mm', '127x55': '12.7x55mm' };
const GRADE_NAME: Record<AmmoGrade, string> = { FMJ: '일반탄', PS: 'PS탄', AP: 'AP탄' };
const GRADE_COLOR: Record<AmmoGrade, string> = { FMJ: '#b08a4a', PS: '#7a9a5a', AP: '#b04a3a' };
const ammo = (caliber: Caliber, grade: AmmoGrade, damage: number, pen: number, price: number, tier: number, bleed = 0.25) =>
  add({ id: `ammo_${caliber}_${grade}`, name: `${CAL_NAME[caliber]} ${GRADE_NAME[grade]}`, category: 'ammo', w: 1, h: 1, price, maxStack: caliber === '12ga' ? 20 : 60, tier,
    color: GRADE_COLOR[grade], glyph: grade, desc: `${CAL_NAME[caliber]} ${GRADE_NAME[grade]} · 피해 ${damage} · 관통 ${pen}`, ammo: { caliber, grade, damage, pen, bleed } });
ammo('9x18', 'FMJ', 22, 8, 25, 1); ammo('9x18', 'PS', 21, 17, 45, 1); ammo('9x18', 'AP', 19, 27, 90, 2);
ammo('9x19', 'FMJ', 26, 10, 35, 1); ammo('9x19', 'PS', 24, 21, 70, 2); ammo('9x19', 'AP', 22, 33, 140, 3);
ammo('545x39', 'FMJ', 34, 20, 60, 1); ammo('545x39', 'PS', 32, 31, 110, 2); ammo('545x39', 'AP', 30, 46, 260, 3);
ammo('556x45', 'FMJ', 36, 22, 80, 2); ammo('556x45', 'PS', 34, 34, 150, 2); ammo('556x45', 'AP', 32, 51, 320, 3);
ammo('762x39', 'FMJ', 40, 24, 70, 1); ammo('762x39', 'PS', 38, 35, 130, 2); ammo('762x39', 'AP', 36, 49, 300, 3);
ammo('762x54', 'FMJ', 72, 34, 160, 1, 0.4); ammo('762x54', 'PS', 68, 47, 280, 2, 0.4); ammo('762x54', 'AP', 64, 61, 520, 3, 0.45);
ammo('12ga', 'FMJ', 11, 5, 60, 1, 0.15); ammo('12ga', 'PS', 13, 11, 110, 2, 0.2); ammo('12ga', 'AP', 9, 31, 260, 3, 0.15);
ammo('57x28', 'FMJ', 28, 16, 45, 1); ammo('57x28', 'PS', 26, 25, 85, 2); ammo('57x28', 'AP', 24, 33, 160, 3);
ammo('127x55', 'FMJ', 56, 35, 150, 2, 0.35); ammo('127x55', 'PS', 52, 45, 240, 2, 0.4); ammo('127x55', 'AP', 48, 71, 450, 3, 0.45);

// ---------------------------------------------------------------- Weapon parts
const part = (id: string, name: string, slot: ModSlot, platforms: Platform[], mods: PartMods, price: number, tier: number, desc: string) =>
  add({ id, name, category: 'part', w: slot === 'barrel' || slot === 'stock' ? 2 : 1, h: 1, price, maxStack: 1, tier, color: '#6f7d8c', glyph: slot.slice(0, 3).toUpperCase(), desc, part: { slot, platforms, mods } });
part('barrel_ak_long', 'AK 장총열', 'barrel', ['ak'], { range: 15, spread: -10, ergonomics: -5 }, 9000, 2, '사거리와 정확도 증가, 인체공학 감소.');
part('barrel_ar_short', 'AR 단총열 10.5"', 'barrel', ['ar'], { range: -10, ergonomics: 8, recoil: 5 }, 11000, 2, '근접전 특화 단총열.');
part('barrel_smg_ext', 'SMG 연장 총열', 'barrel', ['smg'], { range: 20, spread: -12, noise: -5 }, 7000, 1, 'SMG 유효 사거리 연장.');
part('barrel_rifle_match', '매치 그레이드 총열', 'barrel', ['rifle'], { range: 12, spread: -20 }, 18000, 3, '저격 소총 정밀도 대폭 향상.');
part('scope_reddot', '레드닷 사이트', 'scope', ['ak', 'ar', 'smg', 'shotgun'], { spread: -10, aimPan: 10, ergonomics: 2 }, 6000, 1, '빠른 조준. 조준 시야 소폭 확장.');
part('scope_holo', '홀로그래픽 사이트', 'scope', ['ak', 'ar', 'smg', 'shotgun'], { spread: -14, aimPan: 18 }, 12000, 2, '넓은 시야의 홀로 사이트.');
part('scope_pso', 'PSO-1 4x 스코프', 'scope', ['ak', 'rifle'], { spread: -18, aimPan: 65, ergonomics: -6 }, 16000, 2, '조준 시 카메라 패닝 거리 대폭 증가.');
part('scope_acog', 'ACOG 4x 스코프', 'scope', ['ar', 'rifle'], { spread: -16, aimPan: 50, ergonomics: -4 }, 22000, 3, '서방제 배율 조준경.');
part('mag_ak_45', 'AK 45발 탄창', 'magazine', ['ak'], { magSize: 15, ergonomics: -6 }, 5000, 1, '장탄수 +15.');
part('mag_ar_60', 'AR 60발 탄창', 'magazine', ['ar'], { magSize: 30, ergonomics: -10 }, 14000, 3, '장탄수 +30.');
part('mag_pistol_ext', '권총 확장 탄창', 'magazine', ['pistol'], { magSize: 8, ergonomics: -3 }, 3000, 1, '장탄수 +8.');
part('mag_smg_50', 'SMG 50발 탄창', 'magazine', ['smg'], { magSize: 20, ergonomics: -6 }, 7000, 2, '장탄수 +20.');
part('mag_rifle_20', 'SVD 20발 탄창', 'magazine', ['rifle'], { magSize: 10, ergonomics: -6 }, 9000, 2, '장탄수 +10.');
part('mag_shotgun_drum', '산탄 드럼 탄창', 'magazine', ['shotgun'], { magSize: 12, ergonomics: -10 }, 12000, 2, '장탄수 +12.');
part('stock_ak_plastic', 'AK 폴리머 개머리판', 'stock', ['ak'], { recoil: -15, ergonomics: 4 }, 5000, 1, '반동 감소.');
part('stock_ar_crane', 'AR 크레인 개머리판', 'stock', ['ar'], { recoil: -18, ergonomics: 5 }, 8000, 2, '반동 감소, 인체공학 증가.');
part('stock_smg_fold', 'SMG 접이식 개머리판', 'stock', ['smg'], { recoil: -10, ergonomics: 8 }, 4000, 1, '가볍고 빠른 조작.');
part('stock_rifle_cheek', '치크패드 개머리판', 'stock', ['rifle', 'shotgun'], { recoil: -15, spread: -5 }, 7000, 2, '정밀 사격 안정성.');
part('muzzle_ak_brake', 'AK 머즐 브레이크', 'muzzle', ['ak'], { recoil: -20, noise: 10 }, 4000, 1, '반동 대폭 감소, 소음 증가.');
part('muzzle_ar_comp', 'AR 컴펜세이터', 'muzzle', ['ar'], { recoil: -16 }, 6000, 2, '반동 감소.');
part('muzzle_supp_545', '5.45 소음기', 'muzzle', ['ak'], { noise: -60, recoil: -5, range: -5 }, 14000, 2, '발사 소음 반경 60% 감소.');
part('muzzle_supp_556', '5.56 소음기', 'muzzle', ['ar'], { noise: -62, recoil: -5, range: -4 }, 18000, 3, '발사 소음 반경 62% 감소.');
part('muzzle_supp_9mm', '9mm 소음기', 'muzzle', ['pistol', 'smg'], { noise: -65, range: -5 }, 9000, 1, '권총·SMG용 소음기.');
part('muzzle_supp_rifle', '저격 소음기', 'muzzle', ['rifle'], { noise: -55, range: -3 }, 22000, 3, '저격 소총용 소음기.');
part('muzzle_choke', '산탄총 초크', 'muzzle', ['shotgun'], { spread: -25 }, 3500, 1, '산탄 확산 감소.');
part('tac_laser', '레이저 모듈', 'tactical', ['pistol', 'smg', 'ak', 'ar', 'rifle', 'shotgun'], { spread: -12, laser: true }, 6000, 1, '비조준 사격 정확도 향상, 레이저 표시.');
part('tac_light', '전술 라이트', 'tactical', ['pistol', 'smg', 'ak', 'ar', 'rifle', 'shotgun'], { light: true, ergonomics: -1 }, 4000, 1, '야간 조준 방향 조명 강화.');
part('tac_combo', 'PEQ 콤보 유닛', 'tactical', ['pistol', 'smg', 'ak', 'ar', 'rifle', 'shotgun'], { spread: -10, light: true, laser: true, ergonomics: -3 }, 15000, 3, '레이저 + 라이트 일체형.');
part('grip_ak_bakelite', 'AK 베이클라이트 권총손잡이', 'grip', ['ak'], { ergonomics: 5 }, 2500, 1, '기본 인체공학 향상.');
part('grip_ar_moe', 'MOE 권총손잡이', 'grip', ['ar'], { ergonomics: 7 }, 4000, 1, '안정적인 파지감과 인체공학 증대.');
part('grip_fore_rk0', '제니트 RK-0 수직 손잡이', 'grip', ['ak', 'ar', 'smg', 'shotgun'], { recoil: -8, ergonomics: 4 }, 6500, 2, '수직 반동 제어.');
part('grip_fore_shift', '포티스 시프트 앵글 손잡이', 'grip', ['ak', 'ar', 'smg'], { recoil: -6, ergonomics: 8 }, 9500, 2, '반동 제어 및 빠른 조준.');
part('hg_ak_zenit', 'B-10M 전술 핸드가드', 'handguard', ['ak'], { ergonomics: 6, recoil: -5 }, 8000, 2, '전술 레일 장착 및 반동 경감.');
part('hg_ar_mlok', 'M-LOK 13.5" 핸드가드', 'handguard', ['ar'], { ergonomics: 8, recoil: -6 }, 12000, 3, '경량 고강도 프리플로팅 핸드가드.');
part('hg_smg_tri', 'MP5 3면 레일 핸드가드', 'handguard', ['smg'], { ergonomics: 5, recoil: -4 }, 6000, 1, '기관단총 전술 레일 핸드가드.');

// ---------------------------------------------------------------- Armor
const armor = (id: string, name: string, armorClass: number, durability: number, speedPenalty: number, w: number, h: number, price: number, tier: number) =>
  add({ id, name, category: 'armor', w, h, price, maxStack: 1, tier, color: '#5d6b4c', glyph: `C${armorClass}`, desc: `방어 등급 ${armorClass} · 내구도 ${durability}`, armor: { armorClass, durability, speedPenalty } });
armor('armor_jacket', '가죽 재킷', 1, 30, 0, 2, 2, 3000, 1);
armor('armor_paca', 'PACA 방탄복', 2, 50, 0.02, 2, 2, 12000, 1);
armor('armor_kora', '코라-쿨론', 3, 60, 0.04, 2, 3, 26000, 2);
armor('armor_6b23', '6B23 방탄복', 4, 70, 0.07, 2, 3, 48000, 2);
armor('armor_crimson', '크림슨 플레이트 캐리어', 5, 80, 0.09, 2, 3, 90000, 3);
armor('armor_6b43', '6B43 중장갑', 6, 95, 0.14, 3, 3, 150000, 3);

// ---------------------------------------------------------------- Consumables
type C = { id: string; name: string; category: 'medical' | 'food' | 'drink'; w: number; h: number; price: number; maxStack: number; tier: number; glyph: string; desc: string; consumable: ItemDef['consumable'] };
const COLORS = { medical: '#b85c5c', food: '#a8864a', drink: '#4a7fa8' };
const consumable = (d: C) => add({ ...d, color: COLORS[d.category] });
consumable({ id: 'bandage', name: '붕대', category: 'medical', w: 1, h: 1, price: 400, maxStack: 5, tier: 1, glyph: 'BND', desc: '출혈을 즉시 멈춘다.', consumable: { stopBleed: true, hp: 4, useTime: 1.6 } });
consumable({ id: 'medkit', name: 'AI-2 구급상자', category: 'medical', w: 1, h: 1, price: 2600, maxStack: 1, tier: 1, glyph: 'AI2', desc: '체력 +40, 지혈.', consumable: { hp: 40, stopBleed: true, useTime: 3.2 } });
consumable({ id: 'ifak', name: 'IFAK 전술 의료킷', category: 'medical', w: 1, h: 1, price: 9000, maxStack: 1, tier: 3, glyph: 'IFK', desc: '체력 +75, 지혈.', consumable: { hp: 75, stopBleed: true, useTime: 4 } });
consumable({ id: 'antirad', name: '방사능 해독제', category: 'medical', w: 1, h: 1, price: 3200, maxStack: 3, tier: 2, glyph: 'RAD', desc: '방사능 -45.', consumable: { rad: -45, useTime: 1.5 } });
consumable({ id: 'vodka', name: '보드카', category: 'drink', w: 1, h: 2, price: 1800, maxStack: 1, tier: 1, glyph: 'VDK', desc: '방사능 -15, 갈증 +10, 체력 -3.', consumable: { rad: -15, thirst: 10, hp: -3, useTime: 2 } });
consumable({ id: 'bread', name: '흑빵', category: 'food', w: 1, h: 1, price: 600, maxStack: 2, tier: 1, glyph: 'BRD', desc: '허기 +35.', consumable: { hunger: 35, useTime: 2.2 } });
consumable({ id: 'canned', name: '투숀카 통조림', category: 'food', w: 1, h: 1, price: 1200, maxStack: 2, tier: 1, glyph: 'CAN', desc: '허기 +55.', consumable: { hunger: 55, useTime: 2.6 } });
consumable({ id: 'water', name: '생수', category: 'drink', w: 1, h: 2, price: 700, maxStack: 1, tier: 1, glyph: 'H2O', desc: '갈증 +45.', consumable: { thirst: 45, useTime: 1.8 } });
consumable({ id: 'energy', name: '에너지 드링크', category: 'drink', w: 1, h: 1, price: 1400, maxStack: 2, tier: 2, glyph: 'NRG', desc: '갈증 +25, 스태미나 +60.', consumable: { thirst: 25, stamina: 60, useTime: 1.2 } });

// ---------------------------------------------------------------- Materials / valuables / gear / quest
const misc = (id: string, name: string, category: ItemDef['category'], w: number, h: number, price: number, maxStack: number, tier: number, color: string, glyph: string, desc: string) =>
  add({ id, name, category, w, h, price, maxStack, tier, color, glyph, desc });
misc('scrap', '고철', 'material', 1, 1, 500, 10, 1, '#7d7468', 'SCR', '벙커 모듈 건설 재료.');
misc('wood', '목재', 'material', 2, 1, 300, 5, 1, '#8a6a42', 'WOD', '벙커 모듈 건설 재료.');
misc('cloth', '천 조각', 'material', 1, 1, 400, 10, 1, '#8c8270', 'CLT', '침실·의무실 재료.');
misc('screws', '나사 묶음', 'material', 1, 1, 600, 10, 1, '#9a9a9a', 'SCW', '작업대·탄약 제작 재료.');
misc('wires', '전선', 'material', 1, 1, 1800, 5, 2, '#b07a3a', 'WIR', '전자 장비 재료.');
misc('gunpowder', '화약', 'material', 1, 1, 900, 10, 1, '#5a5a5a', 'GPW', '탄약 제작소 재료.');
misc('circuit', '회로 기판', 'material', 1, 1, 4500, 5, 3, '#3a8a5a', 'PCB', '고급 모듈 업그레이드 재료.');
misc('cigarettes', '담배', 'valuable', 1, 1, 900, 5, 1, '#c8c0a0', 'CIG', '판매용.');
misc('watch', '손목시계', 'valuable', 1, 1, 6000, 1, 2, '#c8b45a', 'WAT', '판매용 귀중품.');
misc('gold_chain', '금목걸이', 'valuable', 1, 1, 9000, 3, 2, '#e0c040', 'GLD', '판매용 귀중품.');
misc('gpu', '그래픽 카드', 'valuable', 2, 1, 48000, 1, 3, '#3a6a3a', 'GPU', '아주 비싸게 팔린다.');
misc('artifact', '전기 아티팩트', 'valuable', 1, 1, 32000, 1, 3, '#6ad0ff', 'ART', '전기 이상현상 중심에서 발견되는 결정체.');
misc('nvg', '야간투시경 PNV-10T', 'gear', 2, 1, 65000, 1, 3, '#4a8a4a', 'NVG', '배낭에 있으면 N 키로 야간투시 사용.');
misc('geiger', '가이거 계수기', 'gear', 1, 1, 5000, 1, 1, '#c8a040', 'GGR', '배낭에 있으면 방사능 수치를 정밀 표시.');
misc('military_docs', '군사 기밀 문서', 'quest', 1, 1, 15000, 1, 3, '#a05050', 'DOC', '퀘스트 아이템.');
misc('mutant_sample', '돌연변이 조직 샘플', 'quest', 1, 1, 4000, 5, 2, '#7a9a3a', 'SMP', '과학자들이 원한다.');
misc('lazar_tag', '라자르의 인식표', 'quest', 1, 1, 20000, 1, 3, '#c0c0c0', 'TAG', '숲의 보스 라자르 처치 증표.');
misc('arman_tag', '아르만의 인식표', 'quest', 1, 1, 25000, 1, 3, '#c0c0c0', 'TAG', '임시 캠프의 보스 아르만 처치 증표.');
misc('kibba_tag', '키바의 인식표', 'quest', 1, 1, 30000, 1, 3, '#c0c0c0', 'TAG', '쇼핑몰의 보스 키바 처치 증표.');
misc('valentin_tag', '발렌틴의 인식표', 'quest', 1, 1, 40000, 1, 3, '#c0c0c0', 'TAG', '자코프의 보스 발렌틴 처치 증표.');
misc('horizon_tag', '호라이즌 사령관 인식표', 'quest', 1, 1, 30000, 1, 3, '#c0c0c0', 'TAG', '산업 지대 호라이즌 사령관 처치 증표.');

// ---------------------------------------------------------------- Bunker module items
const moduleItem = (id: string, moduleId: string, name: string, price: number, desc: string) =>
  add({ id, name, category: 'module', w: 2, h: 2, price, maxStack: 1, tier: 2, color: '#6a5a8a', glyph: 'MOD', desc, moduleId });
moduleItem('mod_bed', 'bed', '침실 모듈 키트', 15000, '레이드 후 체력·허기·갈증 완전 회복.');
moduleItem('mod_medbay', 'medbay', '의무실 모듈 키트', 25000, '귀환 시 방사능 제거 및 붕대 보급.');
moduleItem('mod_ammopress', 'ammopress', '탄약 제작소 키트', 30000, '화약+고철로 탄약 제작.');
moduleItem('mod_workbench', 'workbench', '작업대 키트', 20000, '총기 부품 개조와 수리 해금.');
moduleItem('mod_range', 'range', '사격장 키트', 18000, '타임어택 표적 챌린지 해금.');
moduleItem('mod_scavenger', 'scavenger', '스캐빈저 모듈 키트', 35000, '레이드마다 자원을 자동 수집.');

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(items.map((i) => [i.id, i]));
export const ITEM_LIST: ItemDef[] = items;

/** Code-First defence: unknown ids resolve to a visible placeholder instead of crashing. */
export function getItem(id: string): ItemDef {
  const d = ITEMS[id];
  if (d) return d;
  return { id, name: `알 수 없는 아이템(${id})`, category: 'material', w: 1, h: 1, price: 1, maxStack: 1, tier: 1, color: '#ff00ff', glyph: '???', desc: '데이터 누락 복구용 플레이스홀더' };
}

export function ammoFor(caliber: Caliber): ItemDef[] {
  return items.filter((i) => i.ammo?.caliber === caliber);
}
