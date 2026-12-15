// ZERO WEB : ZAKOV - Bunker Hub & Comprehensive Game UI
// 1. Grid Inventory & Equipment (Stash, Backpack, Weapon & Armor Slots)
// 2. 6-Slot Weapon Modding & Repair Modal
// 3. Faction Merchants & Trading (+1 Rep per 20,000 Rubles)
// 4. Journal ('J'): Bunker Module Construction, Faction Rep & Military Loyalty Oath
// 5. Raid Deployment Modal (5 Maps & Day/Dusk/Night Time-of-Day)
// 6. Shooting Range Mini-Game & Full Survival In-Raid HUD
// 7. Raid Extraction / Death Settlement Modal

import React, { useState } from 'react';
import { useGameStore } from './GameStore';
import { getItem, ITEMS } from '../Data/items';
import { MAPS } from '../Data/maps';
import { FACTIONS, REP_TIER_INFO, repTier } from '../Data/factions';
import type { FactionId, ModSlot, TimeOfDay } from './Types';
import type { LootContainer } from './MapGenerator';
import { ArmoryWorkbench } from './ArmoryWorkbench';

interface BunkerAndUIProps {
  lootContainer: LootContainer | null;
  onCloseLoot: () => void;
}

export const BunkerAndUI: React.FC<BunkerAndUIProps> = ({ lootContainer, onCloseLoot }) => {
  const inRaid = useGameStore((s) => s.inRaid);
  const profile = useGameStore((s) => s.profile);
  const hud = useGameStore((s) => s.hud);
  const lastResult = useGameStore((s) => s.lastRaidResult);

  // Store actions
  const moveItem = useGameStore((s) => s.moveItem);
  const equipItem = useGameStore((s) => s.equipItem);
  const unequipItem = useGameStore((s) => s.unequipItem);
  const useConsumable = useGameStore((s) => s.useConsumable);
  const detachMod = useGameStore((s) => s.detachMod);
  const repairWeapon = useGameStore((s) => s.repairWeapon);
  const buyItem = useGameStore((s) => s.buyItem);
  const addCheatMoney = useGameStore((s) => s.addCheatMoney);
  const joinMilitary = useGameStore((s) => s.joinMilitaryFaction);
  const installModule = useGameStore((s) => s.installModule);
  const upgradeModule = useGameStore((s) => s.upgradeModule);
  const craftAmmo = useGameStore((s) => s.craftAmmo);
  const startRaid = useGameStore((s) => s.startRaid);
  const exportSave = useGameStore((s) => s.exportSaveJson);
  const importSave = useGameStore((s) => s.importSaveJson);
  const resetProfile = useGameStore((s) => s.resetProfile);

  // UI Tabs & Modals
  const [activeTab, setActiveTab] = useState<'bunker' | 'armory' | 'trader' | 'journal' | 'deploy' | 'range' | 'settings'>('bunker');
  const [selectedTrader, setSelectedTrader] = useState<FactionId>('loners');
  const [journalSubTab, setJournalSubTab] = useState<'modules' | 'factions' | 'crafting'>('modules');
  const [moddingWeaponUid, setModdingWeaponUid] = useState<string | null>(null);
  const [selectedDeployMap, setSelectedDeployMap] = useState<string>('forest');
  const [selectedDeployTime, setSelectedDeployTime] = useState<TimeOfDay>('day');

  // Range Mini-Game State
  const [rangeScore, setRangeScore] = useState(0);
  const [rangeTimeLeft, setRangeTimeLeft] = useState(0);
  const [rangeTargets, setRangeTargets] = useState<{ id: number; x: number; y: number }[]>([]);

  // ---------------------------------------------------------------- Range mini-game
  const startRangeGame = () => {
    setRangeScore(0);
    setRangeTimeLeft(20);
    const tgts = Array.from({ length: 5 }, (_, i) => ({
      id: i,
      x: 10 + Math.random() * 80,
      y: 15 + Math.random() * 70,
    }));
    setRangeTargets(tgts);
  };

  const hitRangeTarget = (id: number) => {
    setRangeScore((s) => s + 100);
    setRangeTargets((prev) =>
      prev.map((t) => (t.id === id ? { id: t.id, x: 10 + Math.random() * 80, y: 15 + Math.random() * 70 } : t))
    );
  };

  // ---------------------------------------------------------------- HUD (In-Raid)
  if (inRaid) {
    return (
      <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between p-2.5 sm:p-4">
        {/* Top-Left Survival Vitals */}
        <div className="flex flex-col gap-2">
          {/* HP Bar with Damage Flash Shake */}
          <div className={`zk-panel w-56 sm:w-80 rounded p-2.5 sm:p-3 transition-transform ${hud.damageFlash > 0 ? 'scale-105 border-red-500 bg-red-950/40 animate-pulse' : ''}`}>
            <div className="flex justify-between text-xs font-bold mb-1">
              <span className="text-[var(--zk-red)] flex items-center gap-1">
                ❤️ 체력 (HP)
                {hud.vitals.bleeding > 0 && <span className="text-[10px] text-red-400 font-normal animate-bounce">[출혈 발생!]</span>}
              </span>
              <span className="text-white font-mono">{Math.round(hud.vitals.hp)} / 100</span>
            </div>
            <div className="relative h-3.5 w-full bg-[#1b1e18] rounded overflow-hidden border border-white/20">
              {/* Ghost Bar */}
              <div
                className="absolute inset-y-0 left-0 bg-amber-500/50 transition-all duration-500"
                style={{ width: `${Math.max(0, Math.min(100, hud.vitals.hp + (hud.damageFlash > 0 ? 15 : 0)))}%` }}
              />
              {/* Main HP Bar */}
              <div
                className="relative h-full bg-linear-to-r from-red-700 to-red-500 transition-all duration-75"
                style={{ width: `${Math.max(0, Math.min(100, hud.vitals.hp))}%` }}
              />
            </div>

            {/* Stamina Bar */}
            <div className="flex justify-between text-xs font-bold mt-2 mb-1">
              <span className="text-[#c8b45a]">⚡ 스태미나</span>
              <span className="text-white font-mono">{Math.round(hud.vitals.stamina)}%</span>
            </div>
            <div className="h-2 w-full bg-[#1b1e18] rounded overflow-hidden border border-white/10">
              <div
                className="h-full bg-linear-to-r from-yellow-600 to-yellow-400 transition-all"
                style={{ width: `${Math.max(0, Math.min(100, hud.vitals.stamina))}%` }}
              />
            </div>

            {/* Minor Status Indicators */}
            <div className="mt-2.5 grid grid-cols-4 gap-1 text-[11px] text-center font-bold">
              <div className={`p-1 rounded border ${hud.vitals.bleeding > 0 ? 'bg-red-900/80 border-red-500 text-red-200 animate-pulse' : 'bg-black/30 border-transparent text-[#7e8275]'}`}>
                출혈 {hud.vitals.bleeding > 0 ? `x${hud.vitals.bleeding}` : '정상'}
              </div>
              <div className={`p-1 rounded border ${hud.vitals.rad > 15 ? 'bg-green-900/80 border-green-500 text-green-200 animate-pulse' : 'bg-black/30 border-transparent text-[#7e8275]'}`}>
                방사능 {Math.round(hud.vitals.rad)}Sv
              </div>
              <div className="bg-black/30 p-1 rounded text-[#a5aa98]">허기 {Math.round(hud.vitals.hunger)}</div>
              <div className="bg-black/30 p-1 rounded text-[#a5aa98]">갈증 {Math.round(hud.vitals.thirst)}</div>
            </div>
          </div>
        </div>

        {/* Top-Right Map & Extraction Info */}
        <div className="absolute right-2.5 top-2.5 sm:right-4 sm:top-4 flex flex-col items-end gap-2">
          <div className="zk-panel rounded px-3.5 py-2 text-right border border-[#4a5a3a]">
            <div className="text-xs text-[#a0a595] font-mono tracking-wider">{hud.timeOfDay.toUpperCase()}</div>
            <div className="font-bold text-base text-[var(--zk-accent)]">{hud.mapName}</div>
          </div>

          {/* Active Extraction Alert */}
          {hud.extract && (
            <div className="zk-panel border-2 border-green-400 rounded-lg p-4 text-center bg-green-950/90 shadow-2xl animate-pulse">
              <div className="text-xs text-green-300 font-bold">{hud.extract.name}</div>
              <div className="text-3xl font-black text-white font-mono mt-1">{hud.extract.remaining.toFixed(1)}s</div>
              <div className="text-[11px] text-green-400 font-bold mt-1">탈출 카운트다운 진행 중 (구역 내 생존!)</div>
            </div>
          )}
        </div>

        {/* Center-Left Event Message Feed */}
        <div className="pointer-events-none absolute left-2.5 sm:left-4 bottom-24 flex flex-col gap-1 max-w-[60vw] sm:max-w-sm">
          {hud.messages.map((m) => (
            <div
              key={m.id}
              className="px-2 py-1 rounded text-xs bg-black/60 shadow"
              style={{ color: m.color }}
            >
              {m.text}
            </div>
          ))}
        </div>

        {/* Bottom-Right Weapon Ammo HUD */}
        <div className="flex justify-end">
          <div className="zk-panel w-52 sm:w-64 rounded p-2.5 sm:p-3">
            <div className="flex justify-between items-baseline mb-1">
              <span className="font-bold text-sm text-white">{hud.weaponName}</span>
              <span className="text-xs text-[#9a9e90]">{hud.fireMode.toUpperCase()}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-[var(--zk-accent)]">{hud.ammoInMag}</span>
              <span className="text-sm text-[#7e8275]">/ {hud.magSize}</span>
              <span className="text-xs ml-auto text-[#8fa07e]">{hud.ammoName}</span>
            </div>

            {hud.reloading > 0 && (
              <div className="mt-2 h-1.5 w-full bg-[#1b1e18] rounded overflow-hidden">
                <div
                  className="h-full bg-yellow-400 transition-all"
                  style={{ width: `${Math.round(hud.reloading * 100)}%` }}
                />
              </div>
            )}

            <div className="mt-2 flex justify-between text-[10px] text-[#6e7265]">
              <span>[R] 재장전</span>
              <span>[N] 야간투시경</span>
              <span>[F] 루팅</span>
            </div>
          </div>
        </div>

        {/* Loot Container Modal when pressing 'F' */}
        {lootContainer && (
          <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-xs">
            <div className="zk-panel w-[420px] rounded p-4">
              <div className="flex justify-between items-center mb-3 border-b border-[#3e4a32] pb-2">
                <h3 className="font-bold text-sm text-[var(--zk-accent)]">{lootContainer.name}</h3>
                <button onClick={onCloseLoot} className="zk-btn py-0 px-2 text-xs">닫기 (ESC)</button>
              </div>

              <div className="grid grid-cols-4 gap-2 min-h-36 max-h-64 overflow-y-auto p-1">
                {lootContainer.lootItems.length === 0 ? (
                  <div className="col-span-4 text-center text-xs text-[#7e8275] py-8">상자가 비어있습니다.</div>
                ) : (
                  lootContainer.lootItems.map((it, idx) => {
                    const def = getItem(it.id);
                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          useGameStore.getState().buyItem(it.id, 'loners', it.count);
                          lootContainer.lootItems.splice(idx, 1);
                        }}
                        className="zk-panel cursor-pointer hover:border-yellow-400 p-2 flex flex-col items-center justify-between text-center"
                      >
                        <div
                          className="w-10 h-10 rounded flex items-center justify-center font-bold text-xs"
                          style={{ backgroundColor: def.color }}
                        >
                          {def.glyph}
                        </div>
                        <div className="text-[10px] font-bold truncate w-full mt-1">{def.name}</div>
                        <div className="text-[10px] text-[var(--zk-accent)]">x{it.count} (획득)</div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------- Settlement Modal (Post-Raid)
  if (lastResult) {
    return (
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
        <div className="zk-panel w-[460px] rounded-lg p-6 border-2 shadow-2xl text-center">
          <h2
            className={`zk-title text-4xl mb-2 ${
              lastResult.outcome === 'extracted' ? 'text-[var(--zk-green)]' : 'text-[var(--zk-red)]'
            }`}
          >
            {lastResult.outcome === 'extracted' ? '레이드 생환 성공' : '작전 중 사망'}
          </h2>
          <p className="text-xs text-[#9a9e90] mb-6">
            {lastResult.outcome === 'extracted'
              ? '수집한 모든 장비와 전리품을 무사히 벙커로 보전했습니다.'
              : '모든 배낭 내 전리품을 잃고 벙커로 비상 후송되었습니다.'}
          </p>

          <div className="grid grid-cols-2 gap-3 text-left mb-6 text-xs">
            <div className="zk-panel p-3 rounded">
              <div className="text-[#8e9282]">처치한 적 수</div>
              <div className="text-xl font-bold text-white mt-1">{lastResult.kills}명</div>
            </div>
            <div className="zk-panel p-3 rounded">
              <div className="text-[#8e9282]">생존 시간</div>
              <div className="text-xl font-bold text-white mt-1">{lastResult.duration}초</div>
            </div>
          </div>

          <button
            onClick={() => useGameStore.setState({ lastRaidResult: null })}
            className="zk-btn zk-btn-accent w-full py-2.5 font-bold text-sm"
          >
            벙커로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- Bunker Hub View
  return (
    <div className="relative w-full h-full flex flex-col bg-[#0d0f0c] text-[#e4e2d6]">
      {/* Top Navigation Bar */}
      <div className="min-h-14 border-b border-[var(--zk-border)] bg-[var(--zk-panel)] flex flex-wrap items-center justify-between gap-2 px-3 py-2 md:px-6">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="zk-title text-lg sm:text-xl text-[var(--zk-accent)] whitespace-nowrap">ZERO WEB : ZAKOV</span>
          <span className="hidden sm:inline text-xs text-[#7e8275] border-l border-[#3a4430] pl-3 whitespace-nowrap">지하 방공호 벙커</span>
        </div>

        {/* Tab Buttons */}
        <div className="flex gap-1.5 overflow-x-auto max-w-full pb-0.5 sm:pb-0">
          {(['bunker', 'armory', 'trader', 'journal', 'range', 'settings'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`zk-btn text-[11px] sm:text-xs font-bold uppercase whitespace-nowrap shrink-0 ${
                activeTab === tab ? 'zk-btn-accent' : ''
              }`}
            >
              {tab === 'bunker'
                ? '기지 인벤토리'
                : tab === 'armory'
                ? '무기고 · 워크벤치'
                : tab === 'trader'
                ? '팩션 상인'
                : tab === 'journal'
                ? '저널 (J)'
                : tab === 'range'
                ? '사격장 모듈'
                : '설정 & 저장'}
            </button>
          ))}
        </div>

        {/* Money & Cheat Button & Raid Button */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="text-xs sm:text-sm font-bold text-[var(--zk-accent)] whitespace-nowrap">
            💰 {profile.money.toLocaleString()} 루블
          </div>
          <button
            onClick={() => addCheatMoney(1000000)}
            className="zk-btn py-1 px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold bg-amber-600/30 border-amber-500 text-amber-300 hover:bg-amber-600/60 shadow transition-all active:scale-95 cursor-pointer whitespace-nowrap"
            title="개발자 치트: 클릭할 때마다 1,000,000 루블 무제한 지급"
          >
            +1,000,000₽ 치트
          </button>
          <button
            onClick={() => setActiveTab('deploy')}
            className="zk-btn zk-btn-accent px-3 sm:px-5 py-1.5 sm:py-2 font-bold text-[11px] sm:text-xs uppercase cursor-pointer whitespace-nowrap"
          >
            열차 탑승 (레이드 출격)
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className={`flex-1 min-h-0 overflow-auto ${activeTab === 'armory' ? 'p-0' : 'p-3 md:p-6'}`}>
        {/* --- 1B. ARMORY WORKBENCH TAB (11-Slot Drag & Drop Modding, PLM v0.3.0) --- */}
        {activeTab === 'armory' && <ArmoryWorkbench />}

        {/* --- 1. BUNKER INVENTORY TAB --- */}
        {activeTab === 'bunker' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 lg:h-full">
            {/* Left Equipment Slots */}
            <div className="col-span-1 lg:col-span-3 flex flex-col gap-4">
              <h3 className="text-xs font-bold text-[var(--zk-accent)] uppercase">장착 장비 (Loadout)</h3>

              {/* Primary Weapon */}
              <div className="zk-panel p-3 rounded">
                <div className="flex justify-between text-xs mb-2">
                  <span className="font-bold">주무기 (Primary)</span>
                  {profile.equip.primary && (
                    <button
                      onClick={() => setModdingWeaponUid(profile.equip.primary!.uid)}
                      className="text-[10px] text-[var(--zk-accent)] hover:underline"
                    >
                      [모딩/수리]
                    </button>
                  )}
                </div>
                {profile.equip.primary ? (
                  <div className="flex items-center justify-between p-2 bg-black/40 rounded">
                    <div>
                      <div className="font-bold text-xs">{getItem(profile.equip.primary.id).name}</div>
                      <div className="text-[10px] text-[#7e8275]">
                        내구도: {profile.equip.primary.dur ?? 100}%
                      </div>
                    </div>
                    <button
                      onClick={() => unequipItem('primary', 'stash')}
                      className="zk-btn text-[10px] py-1 px-2"
                    >
                      해제
                    </button>
                  </div>
                ) : (
                  <div className="p-4 text-center text-xs text-[#5a6050] border border-dashed border-[#3a4430] rounded">
                    빈 주무기 슬롯
                  </div>
                )}
              </div>

              {/* Secondary Weapon */}
              <div className="zk-panel p-3 rounded">
                <div className="flex justify-between text-xs mb-2">
                  <span className="font-bold">보조무기 (Secondary)</span>
                  {profile.equip.secondary && (
                    <button
                      onClick={() => setModdingWeaponUid(profile.equip.secondary!.uid)}
                      className="text-[10px] text-[var(--zk-accent)] hover:underline"
                    >
                      [모딩/수리]
                    </button>
                  )}
                </div>
                {profile.equip.secondary ? (
                  <div className="flex items-center justify-between p-2 bg-black/40 rounded">
                    <div>
                      <div className="font-bold text-xs">{getItem(profile.equip.secondary.id).name}</div>
                      <div className="text-[10px] text-[#7e8275]">
                        내구도: {profile.equip.secondary.dur ?? 100}%
                      </div>
                    </div>
                    <button
                      onClick={() => unequipItem('secondary', 'stash')}
                      className="zk-btn text-[10px] py-1 px-2"
                    >
                      해제
                    </button>
                  </div>
                ) : (
                  <div className="p-4 text-center text-xs text-[#5a6050] border border-dashed border-[#3a4430] rounded">
                    빈 보조무기 슬롯
                  </div>
                )}
              </div>

              {/* Armor */}
              <div className="zk-panel p-3 rounded">
                <div className="text-xs font-bold mb-2">방탄복 (Body Armor)</div>
                {profile.equip.armor ? (
                  <div className="flex items-center justify-between p-2 bg-black/40 rounded">
                    <div>
                      <div className="font-bold text-xs">{getItem(profile.equip.armor.id).name}</div>
                      <div className="text-[10px] text-[#7e8275]">
                        내구도: {profile.equip.armor.dur}
                      </div>
                    </div>
                    <button
                      onClick={() => unequipItem('armor', 'stash')}
                      className="zk-btn text-[10px] py-1 px-2"
                    >
                      해제
                    </button>
                  </div>
                ) : (
                  <div className="p-4 text-center text-xs text-[#5a6050] border border-dashed border-[#3a4430] rounded">
                    빈 방어구 슬롯
                  </div>
                )}
              </div>
            </div>

            {/* Middle Backpack Grid (8x8) */}
            <div className="col-span-1 lg:col-span-4 flex flex-col gap-2">
              <h3 className="text-xs font-bold text-[var(--zk-accent)] uppercase">
                출격 배낭 (Backpack 8x8)
              </h3>
              <div className="zk-panel p-3 rounded flex flex-wrap gap-1">
                {profile.backpack.items.map((it) => {
                  const def = getItem(it.id);
                  return (
                    <div
                      key={it.uid}
                      onClick={() => {
                        if (def.consumable) useConsumable('backpack', it.uid);
                        else if (def.category === 'weapon') equipItem('backpack', it.uid, 'primary');
                        else if (def.category === 'armor') equipItem('backpack', it.uid, 'armor');
                      }}
                      className="zk-panel cursor-pointer hover:border-yellow-400 p-2 flex flex-col items-center justify-between w-20 h-20 text-center"
                    >
                      <div
                        className="w-8 h-8 rounded flex items-center justify-center font-bold text-[10px]"
                        style={{ backgroundColor: def.color }}
                      >
                        {def.glyph}
                      </div>
                      <div className="text-[10px] font-bold truncate w-full">{def.name}</div>
                      <div className="text-[9px] text-[#8e9282]">
                        {def.maxStack > 1 ? `x${it.count}` : `${it.dur ?? 100}%`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Stash Grid (10x22) */}
            <div className="col-span-1 lg:col-span-5 flex flex-col gap-2">
              <h3 className="text-xs font-bold text-[var(--zk-accent)] uppercase">
                창고 보관함 (Stash)
              </h3>
              <div className="zk-panel p-3 rounded flex flex-wrap gap-1 max-h-[520px] overflow-y-auto">
                {profile.stash.items.map((it) => {
                  const def = getItem(it.id);
                  return (
                    <div
                      key={it.uid}
                      onClick={() => {
                        // Transfer to backpack or use
                        moveItem('stash', 'backpack', it.uid, 0, 0);
                      }}
                      className="zk-panel cursor-pointer hover:border-yellow-400 p-2 flex flex-col items-center justify-between w-20 h-20 text-center"
                    >
                      <div
                        className="w-8 h-8 rounded flex items-center justify-center font-bold text-[10px]"
                        style={{ backgroundColor: def.color }}
                      >
                        {def.glyph}
                      </div>
                      <div className="text-[10px] font-bold truncate w-full">{def.name}</div>
                      <div className="text-[9px] text-[#8e9282]">
                        {def.maxStack > 1 ? `x${it.count}` : `${it.dur ?? 100}%`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* --- 2. TRADERS TAB --- */}
        {activeTab === 'trader' && (
          <div className="flex flex-col gap-4">
            {/* Faction Trader Selection */}
            <div className="grid grid-cols-2 md:flex gap-2 md:gap-3">
              {(['loners', 'greenArmy', 'crimson', 'scientists'] as FactionId[]).map((fId) => {
                const fac = FACTIONS[fId];
                const rep = profile.reputation[fId];
                const tier = repTier(rep);
                return (
                  <button
                    key={fId}
                    onClick={() => setSelectedTrader(fId)}
                    className={`zk-panel p-3 rounded flex-1 text-left transition-all ${
                      selectedTrader === fId ? 'border-[var(--zk-accent)]' : ''
                    }`}
                  >
                    <div className="font-bold text-xs" style={{ color: fac.color }}>{fac.name} 상인</div>
                    <div className="text-sm font-black">{fac.trader}</div>
                    <div className="text-[10px] mt-1" style={{ color: REP_TIER_INFO[tier].color }}>
                      평판: {rep}점 ({REP_TIER_INFO[tier].name})
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Merchant Goods Catalog */}
            <div className="zk-panel p-4 rounded">
              <h3 className="text-xs font-bold text-[var(--zk-accent)] uppercase mb-3">
                {FACTIONS[selectedTrader].trader} 판매 물품 목록 (구매 시 2만 루블당 평판 +1)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {Object.values(ITEMS)
                  .filter((it) => it.price > 0 && it.tier <= (profile.reputation[selectedTrader] >= 600 ? 3 : 2))
                  .slice(0, 16)
                  .map((it) => (
                    <div key={it.id} className="zk-panel p-3 rounded flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start">
                          <span className="font-bold text-xs">{it.name}</span>
                          <span className="text-[10px] text-[var(--zk-accent)]">
                            {it.price.toLocaleString()} 루블
                          </span>
                        </div>
                        <p className="text-[10px] text-[#7e8275] mt-1">{it.desc}</p>
                      </div>
                      <button
                        onClick={() => buyItem(it.id, selectedTrader, 1)}
                        className="zk-btn zk-btn-accent text-[10px] mt-3 py-1 font-bold"
                      >
                        구매하기
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* --- 3. JOURNAL TAB (Bunker Modules & Factions) --- */}
        {activeTab === 'journal' && (
          <div className="flex flex-col gap-4">
            <div className="flex gap-2 border-b border-[#3e4a32] pb-2">
              <button
                onClick={() => setJournalSubTab('modules')}
                className={`zk-btn text-xs ${journalSubTab === 'modules' ? 'zk-btn-accent' : ''}`}
              >
                벙커 모듈 관리
              </button>
              <button
                onClick={() => setJournalSubTab('factions')}
                className={`zk-btn text-xs ${journalSubTab === 'factions' ? 'zk-btn-accent' : ''}`}
              >
                팩션 평판 & 군사 입대
              </button>
              <button
                onClick={() => setJournalSubTab('crafting')}
                className={`zk-btn text-xs ${journalSubTab === 'crafting' ? 'zk-btn-accent' : ''}`}
              >
                탄약 제작대
              </button>
            </div>

            {/* Modules Sub-Tab */}
            {journalSubTab === 'modules' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {profile.bunker.slots.map((slot, idx) => (
                  <div key={idx} className="zk-panel p-4 rounded flex flex-col justify-between h-44">
                    <div>
                      <div className="text-xs text-[#7e8275]">벙커 슬롯 #{idx + 1}</div>
                      {slot ? (
                        <>
                          <div className="text-base font-bold text-[var(--zk-accent)] mt-1">
                            {getItem(`mod_${slot.moduleId}`).name}
                          </div>
                          <div className="text-xs text-green-400 mt-1">레벨 {slot.level} 가동 중</div>
                          <p className="text-[10px] text-[#8e9282] mt-2">
                            {getItem(`mod_${slot.moduleId}`).desc}
                          </p>
                        </>
                      ) : (
                        <div className="text-xs text-[#5e6255] mt-4">비어있는 모듈 공간</div>
                      )}
                    </div>

                    {slot ? (
                      <button
                        onClick={() => upgradeModule(idx)}
                        disabled={slot.level >= 3}
                        className="zk-btn text-[10px] py-1"
                      >
                        {slot.level >= 3 ? '최대 레벨' : `레벨 ${slot.level + 1} 업그레이드 (${(slot.level * 15000).toLocaleString()} 루블)`}
                      </button>
                    ) : (
                      <div className="flex gap-1">
                        {['bed', 'medbay', 'ammopress', 'workbench'].map((m) => (
                          <button
                            key={m}
                            onClick={() => installModule(idx, m)}
                            className="zk-btn text-[9px] py-1 flex-1"
                          >
                            {m} 설치
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Factions Sub-Tab */}
            {journalSubTab === 'factions' && (
              <div className="flex flex-col gap-4">
                <div className="zk-panel p-4 rounded border-amber-600/40">
                  <h4 className="font-bold text-xs text-[var(--zk-accent)] uppercase mb-2">
                    단일 군사 팩션 입대 규정
                  </h4>
                  <p className="text-xs text-[#8e9282] leading-relaxed">
                    그린 아미(동구권)와 크림슨 코퍼레이션(서방 규격) 중 한 곳에 정식 입대하면 해당 팩션 평판을
                    600점 이상으로 올려 최상위 보급품을 이용할 수 있으나, 반대편 군사 팩션의 평판은 249점(적대)으로 영구 고정됩니다.
                  </p>
                  <div className="mt-4 flex gap-4">
                    <button
                      onClick={() => joinMilitary('greenArmy')}
                      disabled={profile.membership === 'greenArmy'}
                      className="zk-btn flex-1 py-2 font-bold text-xs bg-green-950/70 border-green-700"
                    >
                      그린 아미 정식 입대 서약
                    </button>
                    <button
                      onClick={() => joinMilitary('crimson')}
                      disabled={profile.membership === 'crimson'}
                      className="zk-btn flex-1 py-2 font-bold text-xs bg-red-950/70 border-red-700"
                    >
                      크림슨 코퍼레이션 계약 체결
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(['loners', 'greenArmy', 'crimson', 'scientists', 'bandits'] as FactionId[]).map((fId) => {
                    const f = FACTIONS[fId];
                    const rep = profile.reputation[fId];
                    const tier = repTier(rep);
                    return (
                      <div key={fId} className="zk-panel p-3 rounded">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-xs" style={{ color: f.color }}>{f.name}</span>
                          <span className="text-xs font-bold" style={{ color: REP_TIER_INFO[tier].color }}>
                            {rep}점 ({REP_TIER_INFO[tier].name})
                          </span>
                        </div>
                        <p className="text-[10px] text-[#7e8275] mt-1">{f.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Crafting Sub-Tab */}
            {journalSubTab === 'crafting' && (
              <div className="zk-panel p-4 rounded">
                <h4 className="font-bold text-xs text-[var(--zk-accent)] uppercase mb-3">
                  탄약 제작 레시피 (필요: 화약 1 + 고철 1 → 30발 제작)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {['ammo_9x18_FMJ', 'ammo_9x19_FMJ', 'ammo_545x39_FMJ', 'ammo_556x45_FMJ', 'ammo_762x39_FMJ', 'ammo_12ga_FMJ'].map(
                    (ammoId) => {
                      const def = getItem(ammoId);
                      return (
                        <div key={ammoId} className="zk-panel p-3 rounded flex justify-between items-center">
                          <div>
                            <div className="font-bold text-xs">{def.name}</div>
                            <div className="text-[10px] text-[#8e9282]">30발 묶음</div>
                          </div>
                          <button
                            onClick={() => craftAmmo(ammoId)}
                            className="zk-btn zk-btn-accent text-[10px] py-1 px-3"
                          >
                            제작하기
                          </button>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- 4. SHOOTING RANGE TAB --- */}
        {activeTab === 'range' && (
          <div className="zk-panel p-6 rounded flex flex-col items-center justify-center min-h-[460px]">
            <h3 className="zk-title text-2xl text-[var(--zk-accent)] mb-2">벙커 사격장 타임어택 챌린지</h3>
            <p className="text-xs text-[#8e9282] mb-4">화면에 나타나는 표적을 신속하게 클릭하여 점수를 획득하세요.</p>

            <div className="flex gap-6 items-center mb-4">
              <div className="text-sm font-bold">점수: <span className="text-[var(--zk-accent)]">{rangeScore}</span></div>
              <div className="text-sm font-bold">남은 시간: <span className="text-red-400">{rangeTimeLeft}초</span></div>
              <button onClick={startRangeGame} className="zk-btn zk-btn-accent py-1 px-4 text-xs font-bold">
                챌린지 시작
              </button>
            </div>

            <div className="relative w-full max-w-[500px] aspect-[5/3] bg-[#121610] border border-[#3e4a32] rounded overflow-hidden">
              {rangeTargets.map((t) => (
                <div
                  key={t.id}
                  onClick={() => hitRangeTarget(t.id)}
                  className="absolute w-8 h-8 rounded-full border-2 border-red-500 bg-red-800/40 cursor-crosshair flex items-center justify-center font-bold text-xs hover:scale-110 transition-transform"
                  style={{ left: `${t.x}%`, top: `${t.y}%` }}
                >
                  🎯
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- 5. RAID DEPLOYMENT MODAL --- */}
        {activeTab === 'deploy' && (
          <div className="max-w-2xl mx-auto zk-panel p-6 rounded-lg">
            <h3 className="zk-title text-2xl text-[var(--zk-accent)] mb-2">차장 (Conductor) 열차 출격</h3>
            <p className="text-xs text-[#8e9282] mb-6">목적지 오염 지대와 출격 시간대를 선택하십시오.</p>

            {/* Map Selection */}
            <div className="flex flex-col gap-3 mb-6">
              <label className="text-xs font-bold text-[#c8b45a]">작전 지역 선택 (5대 월드 맵)</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MAPS.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => setSelectedDeployMap(m.id)}
                    className={`zk-panel p-3 rounded cursor-pointer transition-all ${
                      selectedDeployMap === m.id ? 'border-[var(--zk-accent)] bg-[#283220]' : ''
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-xs">{m.name}</span>
                      <span className="text-[10px] text-yellow-400">{m.difficulty}</span>
                    </div>
                    <p className="text-[10px] text-[#7e8275] mt-1">{m.desc}</p>
                    <div className="text-[10px] text-[#9fa58e] mt-2">추천: {m.recommendedGear}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Time of Day */}
            <div className="mb-6">
              <label className="text-xs font-bold text-[#c8b45a] block mb-2">작전 시간대</label>
              <div className="flex gap-3">
                {(['day', 'dusk', 'night'] as TimeOfDay[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setSelectedDeployTime(t)}
                    className={`zk-btn flex-1 py-2 text-xs font-bold uppercase ${
                      selectedDeployTime === t ? 'zk-btn-accent' : ''
                    }`}
                  >
                    {t === 'day' ? '주간 (Day)' : t === 'dusk' ? '일몰 (Dusk)' : '야간 (Night / NVG 권장)'}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => startRaid(selectedDeployMap, selectedDeployTime)}
              className="zk-btn zk-btn-accent w-full py-3 font-bold text-sm uppercase tracking-wider"
            >
              열차 탑승 및 오염 지대 진입
            </button>
          </div>
        )}

        {/* --- 6. SETTINGS TAB --- */}
        {activeTab === 'settings' && (
          <div className="max-w-lg mx-auto zk-panel p-6 rounded">
            <h3 className="zk-title text-xl text-[var(--zk-accent)] mb-4">세이브 데이터 및 시스템 설정</h3>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => addCheatMoney(1000000)}
                className="zk-btn text-xs py-2.5 bg-amber-600/30 border-amber-400 text-amber-200 hover:bg-amber-600/50 font-bold"
              >
                💰 개발자 치트: +1,000,000 루블 무제한 지급
              </button>
              <button
                onClick={() => {
                  const json = exportSave();
                  navigator.clipboard.writeText(json);
                  alert('세이브 JSON이 클립보드에 복사되었습니다.');
                }}
                className="zk-btn text-xs py-2"
              >
                세이브 데이터 JSON 복사 (내보내기)
              </button>
              <button
                onClick={() => {
                  const input = prompt('복사해둔 세이브 JSON 문자열을 붙여넣으세요:');
                  if (input && importSave(input)) {
                    alert('세이브 데이터를 성공적으로 불러왔습니다!');
                  }
                }}
                className="zk-btn text-xs py-2"
              >
                세이브 데이터 JSON 불러오기
              </button>
              <button
                onClick={() => {
                  if (confirm('모든 진행 상황과 창고를 초기화하시겠습니까?')) {
                    resetProfile();
                  }
                }}
                className="zk-btn text-xs py-2 border-red-700 text-red-400 hover:bg-red-950/40"
              >
                프로필 전체 초기화
              </button>
            </div>
          </div>
        )}

        {/* --- 7. WEAPON MODDING MODAL --- */}
        {moddingWeaponUid && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4">
            <div className="zk-panel w-full max-w-[520px] max-h-[90dvh] overflow-y-auto rounded-lg p-4 sm:p-5">
              <div className="flex justify-between items-center mb-4 border-b border-[#3e4a32] pb-2">
                <h3 className="font-bold text-sm text-[var(--zk-accent)]">총기 6슬롯 모딩 & 수리 작업대</h3>
                <button onClick={() => setModdingWeaponUid(null)} className="zk-btn py-0 px-2 text-xs">닫기 (ESC)</button>
              </div>

              {/* Slots List */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                {(['barrel', 'scope', 'magazine', 'stock', 'muzzle', 'tactical', 'grip', 'handguard'] as ModSlot[]).map((slot) => {
                  const wep = profile.equip.primary?.uid === moddingWeaponUid ? profile.equip.primary : profile.equip.secondary;
                  const attachedPartId = wep?.mods?.[slot];
                  const partDef = attachedPartId ? getItem(attachedPartId) : null;
                  return (
                    <div key={slot} className="zk-panel p-2.5 rounded flex justify-between items-center">
                      <div>
                        <div className="text-[10px] text-[#7e8275] uppercase">{slot}</div>
                        <div className="text-xs font-bold">{partDef ? partDef.name : '비어있음'}</div>
                      </div>
                      {attachedPartId && (
                        <button
                          onClick={() => detachMod(moddingWeaponUid, slot, 'stash')}
                          className="zk-btn text-[10px] py-0 px-2"
                        >
                          탈착
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => repairWeapon(moddingWeaponUid)}
                  className="zk-btn flex-1 py-2 text-xs font-bold"
                >
                  총기 내구도 수리 (루블 소모)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
