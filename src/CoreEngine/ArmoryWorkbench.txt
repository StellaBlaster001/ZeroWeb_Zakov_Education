// ZERO WEB : ZAKOV — Armory Workbench UI (11-Slot Drag & Drop Custom Modding, PLM v0.3.5)
// Features:
// - Left: 11 slots (active=white, unsupported=red, dynamic handguard rails, disassembly lock badge)
// - Center-Top: Real-time Modular <canvas> Assembly Preview (masks removed parts to bare receiver
//   and composites cropped attachment PNGs onto weapon.json (x,y) anchors!)
// - Center-Bottom-Left: Compatible mods grid with real cropped mod PNG icons (Drag Source)
// - Center-Bottom-Right: Active slot Drop Target with real mod PNG + realistic REMOVE dependency lock
// - Right: Exact ZERO Sievert 10-segment stat bars + Fire Mode / RPM / Reload / Optic View

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  WORKBENCH_MODULAR_TUNING,
  WORKBENCH_SLOTS,
  WORKBENCH_TUNING,
  computeWorkbenchStats,
  equipWorkbenchMod,
  getCompatibleModsForSlot,
  getDefaultLoadout,
  getEquipBlockReason,
  getMissingNeededSlots,
  getModRecord,
  getModularVisualState,
  getRemovalLockReason,
  getSlotStatuses,
  getWorkbenchWeaponSummaries,
  loadSavedWorkbenchBuilds,
  removeWorkbenchMod,
  saveWorkbenchBuilds,
  type EquippedModsMap,
  type ModularSlotVisual,
  type RawWeaponModRecord,
  type WorkbenchSlotId,
} from './WorkbenchEngine';
import type { ResolvedSpriteSpec } from '../Data/generated/sprite_catalog';
import { useViewportMetrics } from './ViewportAdapter';
import { ZEROWEB_COMPILE_REPORT } from '../Data/generated/vanilla_catalog';

const MOD_TYPE_BADGE: Record<string, { short: string; color: string }> = {
  stock: { short: 'STK', color: '#7a6a55' },
  grip: { short: 'GRP', color: '#6b7d65' },
  barrel: { short: 'BRL', color: '#5d6b7c' },
  handguard: { short: 'HGD', color: '#586958' },
  magazine: { short: 'MAG', color: '#7e6f4f' },
  brake: { short: 'BRK', color: '#7c5d5d' },
  silencer: { short: 'SUP', color: '#4d6d7a' },
  scope: { short: 'SCP', color: '#5a7391' },
  foregrip: { short: 'FGP', color: '#56805a' },
  laser: { short: 'LSR', color: '#9c4343' },
  torch: { short: 'LGT', color: '#a38d44' },
};

const TYPE_FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'rifle', label: '돌격소총' },
  { id: 'dmr', label: 'DMR' },
  { id: 'smg', label: 'SMG' },
  { id: 'shotgun', label: '산탄총' },
  { id: 'sniper', label: '저격소총' },
  { id: 'pistol', label: '권총' },
];

const BLOC_LABEL: Record<string, { text: string; cls: string }> = {
  western: { text: '서구권 (NATO)', cls: 'bg-[#253b52] text-[#9fd0ff] border-[#426b94]' },
  eastern: { text: '동구권 (Warsaw)', cls: 'bg-[#4f2b27] text-[#ffb3a7] border-[#8c4840]' },
  hybrid: { text: '하이브리드 (동/서 호환)', cls: 'bg-[#3f3823] text-[#f2dc8d] border-[#786a3d]' },
};

// Tight anatomical mask boxes for structural parts (never touches receiver or neighboring handguard!).
const SLOT_MASK_RECTS: Partial<Record<WorkbenchSlotId, [number, number, number, number]>> = {
  stock: [0.0, 0.28, 0.26, 0.64],
  grip: [0.27, 0.70, 0.14, 0.30],
  magazine: [0.44, 0.68, 0.16, 0.32],
  handguard: [0.57, 0.27, 0.22, 0.22],
  barrel: [0.77, 0.24, 0.23, 0.24],
  brake: [0.90, 0.24, 0.10, 0.26],
};

interface PathBWeaponProfile {
  maskRects?: Partial<Record<WorkbenchSlotId, [number, number, number, number]>>;
  boreYRatio?: number;
  receiverFrontRatio?: number;
  receiverRearRatio?: number;
  gripX?: number;
  gripY?: number;
  magazineX?: number;
  magazineY?: number;
  scopeX?: number;
  scopeY?: number;
  hgStartRatio?: number;
  hgEndRatio?: number;
  att1YOffsetRatio?: number;
  muzzleInsetRatio?: number;
}

const PATH_B_WEAPON_PROFILES: Record<string, PathBWeaponProfile> = {
  famas: {
    maskRects: {
      grip: [0.38, 0.60, 0.16, 0.38],
      magazine: [0.15, 0.58, 0.17, 0.42],
      handguard: [0.54, 0.34, 0.24, 0.26],
      brake: [0.89, 0.28, 0.11, 0.22],
    },
    boreYRatio: 0.405,
    receiverFrontRatio: 0.56,
    receiverRearRatio: 0.22,
    gripX: 0.45,
    gripY: 0.56,
    magazineX: 0.23,
    magazineY: 0.56,
    scopeX: 0.46,
    scopeY: 0.10,
    muzzleInsetRatio: 0.012,
  },
  g36: {
    maskRects: {
      stock: [0.0, 0.32, 0.27, 0.50],
      magazine: [0.50, 0.56, 0.20, 0.44],
      handguard: [0.60, 0.28, 0.24, 0.28],
      barrel: [0.80, 0.30, 0.20, 0.24],
    },
    boreYRatio: 0.37,
    receiverFrontRatio: 0.58,
    receiverRearRatio: 0.26,
    magazineX: 0.595,
    magazineY: 0.568,
    scopeX: 0.46,
    scopeY: 0.13,
  },
  rpk: {
    maskRects: {
      stock: [0.0, 0.28, 0.27, 0.52],
      grip: [0.27, 0.58, 0.13, 0.36],
      magazine: [0.44, 0.57, 0.21, 0.43],
      handguard: [0.58, 0.26, 0.28, 0.28],
    },
    boreYRatio: 0.295,
    receiverFrontRatio: 0.55,
    receiverRearRatio: 0.26,
    gripX: 0.34,
    gripY: 0.56,
    magazineX: 0.52,
    magazineY: 0.54,
    scopeX: 0.43,
    scopeY: 0.23,
    muzzleInsetRatio: 0.012,
  },
  santa_ak: {
    boreYRatio: 0.41,
    hgStartRatio: 0.44,
    hgEndRatio: 0.68,
    att1YOffsetRatio: 0.04,
    scopeX: 0.38,
    scopeY: 0.27,
  },
};

const OPAQUE_CROP_CACHE = new Map<string, { sx: number; sy: number; sw: number; sh: number }>();
function getOpaqueCropRect(img: HTMLImageElement): { sx: number; sy: number; sw: number; sh: number } {
  const key = img.src;
  const cached = OPAQUE_CROP_CACHE.get(key);
  if (cached) return cached;

  const fallback = { sx: 0, sy: 0, sw: img.width, sh: img.height };
  if (img.width <= 0 || img.height <= 0) return fallback;

  try {
    const tmp = document.createElement('canvas');
    tmp.width = img.width;
    tmp.height = img.height;
    const tctx = tmp.getContext('2d');
    if (!tctx) return fallback;
    tctx.drawImage(img, 0, 0);
    const data = tctx.getImageData(0, 0, img.width, img.height).data;
    let minX = img.width;
    let minY = img.height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < img.height; y++) {
      const rowOff = y * img.width * 4;
      for (let x = 0; x < img.width; x++) {
        if (data[rowOff + x * 4 + 3] > 10) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX >= minX && maxY >= minY) {
      const rect = { sx: minX, sy: minY, sw: maxX - minX + 1, sh: maxY - minY + 1 };
      OPAQUE_CROP_CACHE.set(key, rect);
      return rect;
    }
  } catch {
    // Fallback gracefully on canvas read errors
  }
  return fallback;
}

// Weapon-body-proportional normalized target box ratios (relative to rendered weapon drawW / drawH).
// Ensures every single mod across all 66 weapons (pistols, SMGs, rifles, DMRs, snipers) scales
// harmoniously with the gun's actual silhouette — preventing oversized .50-cal-looking rifle barrels!
function computeNormalizedModSize(
  slotId: WorkbenchSlotId,
  mod: RawWeaponModRecord,
  cropW: number,
  cropH: number,
  drawW: number,
  drawH: number,
  isPistol: boolean
): { mw: number; mh: number } {
  let maxW = drawW * 0.22;
  let maxH = drawH * 0.26;

  if (slotId === 'barrel') {
    const isLong = cropW >= 290;
    // Short barrel matches standard rifle barrel length; long barrel extends ~25% further without getting thick
    maxW = drawW * (isLong ? 0.56 : 0.44);
    maxH = drawH * (isLong ? 0.21 : 0.26);
  } else if (slotId === 'handguard') {
    const isExtended = cropW >= 160;
    maxW = drawW * (isExtended ? 0.37 : 0.24);
    maxH = drawH * 0.25;
  } else if (slotId === 'brake') {
    if (mod.type === 'silencer') {
      const isLongSup = cropW >= 150;
      maxW = drawW * (isPistol ? 0.46 : isLongSup ? 0.30 : 0.20);
      maxH = drawH * (isPistol ? 0.16 : 0.13);
    } else {
      maxW = drawW * (isPistol ? 0.20 : 0.095);
      maxH = drawH * (isPistol ? 0.14 : 0.11);
    }
  } else if (slotId === 'scope') {
    if (mod.scopeOptic) {
      maxW = drawW * 0.32;
      maxH = drawH * 0.26;
    } else if (mod.id === 'mod_ar15_iron_sight' || mod.id === 'mod_ak74_sight_1') {
      maxW = drawW * 0.08;
      maxH = drawH * 0.14;
    } else {
      maxW = drawW * (isPistol ? 0.34 : 0.17);
      maxH = drawH * (isPistol ? 0.24 : 0.22);
    }
  } else if (slotId === 'magazine') {
    if (mod.ingameSprite) {
      // Built-in 6x7 1x AR-15 mag sprite derived from G36A1 matches G36A1 baked-in proportions 1:1
      maxW = drawW * 0.165;
      maxH = drawH * 0.405;
    } else {
      const isDrum =
        mod.id === 'mod_ar15_magazine_60' ||
        mod.id === 'mod_rpk_magazine' ||
        (mod.magazineSize ?? 0) >= 50 ||
        cropW / Math.max(1, cropH) > 0.78;
      maxW = drawW * (isDrum ? 0.23 : 0.16);
      maxH = drawH * (isDrum ? 0.50 : 0.46);
    }
  } else if (slotId === 'stock') {
    maxW = drawW * 0.31;
    maxH = drawH * 0.44;
  } else if (slotId === 'grip') {
    maxW = drawW * 0.13;
    maxH = drawH * 0.32;
  } else if (slotId === 'att_1') {
    maxW = drawW * 0.13;
    maxH = drawH * 0.23;
  } else {
    // att_2, att_3, att_4 (lasers & tactical torches)
    maxW = drawW * (isPistol ? 0.26 : 0.12);
    maxH = drawH * (isPistol ? 0.15 : 0.11);
  }

  // Strictly preserve original pixel-art aspect ratio (no stretching)
  const fit = Math.min(maxW / Math.max(1, cropW), maxH / Math.max(1, cropH));
  return {
    mw: Math.max(12, Math.round(cropW * fit)),
    mh: Math.max(8, Math.round(cropH * fit)),
  };
}

// Shared in-memory image cache for snappy canvas re-rendering
const IMAGE_CACHE = new Map<string, HTMLImageElement>();
function loadImageCached(url: string): Promise<HTMLImageElement | null> {
  const existing = IMAGE_CACHE.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      IMAGE_CACHE.set(url, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

interface ModularWeaponCanvasProps {
  weaponId: string;
  weaponSpriteUrl: string | null;
  weaponIngameSpec: ResolvedSpriteSpec | null;
  hasBarrelSlot: boolean;
  weaponName: string;
  visualSlots: ModularSlotVisual[];
}

interface Fallback1xMetrics {
  w: number;
  h: number;
  xorig: number;
  yorig: number;
  srcY: number;
  srcH: number;
  flipX: boolean;
  offsetX: number;
  offsetY: number;
  canvasFilter: string | null;
}

function getFallback1xModMetrics(
  mod: RawWeaponModRecord,
  img: HTMLImageElement
): Fallback1xMetrics {
  const override = WORKBENCH_MODULAR_TUNING.fallbackModOverrides[mod.id];
  const div = WORKBENCH_MODULAR_TUNING.fallbackScaleDivisorByType[mod.type] ?? 12.0;
  const isMag = mod.type === 'magazine';
  const cropRatio = isMag
    ? (override?.cropTop ?? WORKBENCH_MODULAR_TUNING.fallbackMagTopCropRatio)
    : (override?.cropTop ?? 0);
  const srcY = Math.round(img.height * cropRatio);
  const srcH = Math.max(1, img.height - srcY);
  const flipX =
    override?.flipX !== undefined
      ? override.flipX
      : isMag && WORKBENCH_MODULAR_TUNING.fallbackMagFlipXIds.includes(mod.id);

  let w: number;
  let h: number;
  if (override?.targetW !== undefined && override?.targetH !== undefined) {
    w = override.targetW;
    h = override.targetH;
  } else {
    const rawW = img.width / div;
    const rawH = srcH / div;
    const typeMaxH = WORKBENCH_MODULAR_TUNING.fallbackMaxHeightByType[mod.type];
    const maxHLimit =
      typeMaxH !== undefined
        ? Math.min(WORKBENCH_MODULAR_TUNING.fallbackMaxHeightPx, typeMaxH)
        : WORKBENCH_MODULAR_TUNING.fallbackMaxHeightPx;
    const fit = Math.min(
      1,
      WORKBENCH_MODULAR_TUNING.fallbackMaxWidthPx / Math.max(0.1, rawW),
      maxHLimit / Math.max(0.1, rawH)
    );
    w = Math.max(WORKBENCH_MODULAR_TUNING.fallbackMinPx, rawW * fit);
    h = Math.max(WORKBENCH_MODULAR_TUNING.fallbackMinPx * 0.85, rawH * fit);
  }

  let xorig = w / 2;
  let yorig = h / 2;
  if (isMag) {
    xorig = 0.3;
    yorig = 0.2;
  } else if (mod.type === 'handguard') {
    xorig = 0;
    yorig = 0;
  } else if (mod.type === 'stock') {
    xorig = Math.max(0, w - 1.0);
    yorig = 0;
  } else if (mod.type === 'grip') {
    xorig = Math.max(0, w - 1.1);
    yorig = 0.5;
  } else if (mod.type === 'scope') {
    xorig = w / 2;
    yorig = Math.max(0, h - 0.5);
  } else if (mod.type === 'foregrip') {
    xorig = w / 2;
    yorig = 0.3;
  } else if (mod.type === 'barrel' || mod.type === 'brake' || mod.type === 'silencer') {
    xorig = 0;
    yorig = h / 2;
  }

  if (override?.xorig !== undefined) xorig = override.xorig;
  if (override?.yorig !== undefined) yorig = override.yorig;

  return {
    w,
    h,
    xorig,
    yorig,
    srcY,
    srcH,
    flipX,
    offsetX: override?.offsetX ?? 0,
    offsetY: override?.offsetY ?? 0,
    canvasFilter: override?.canvasFilter ?? null,
  };
}

const ModularWeaponCanvas: React.FC<ModularWeaponCanvasProps> = ({
  weaponId,
  weaponSpriteUrl,
  weaponIngameSpec,
  hasBarrelSlot,
  weaponName,
  visualSlots,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const CW = canvas.width;
    const CH = canvas.height;

    (async () => {
      // =====================================================================
      // PATH A: Native GameMaker 1x Modular Assembly (55 Overhaul + 2 HK G11)
      // Uses 1x scratch pass ONLY to compute exact tight bounds & integer scale,
      // then composites all layers directly at full Hi-Res (`CW×CH`) so
      // `mods_named/` fallback PNGs never get crushed down to 4×4 pixels!
      // =====================================================================
      if (weaponIngameSpec) {
        const baseImg = await loadImageCached(weaponIngameSpec.url);
        if (cancelled) return;

        const equippedVisuals = visualSlots.filter((v) => v.isEquipped && v.mod);
        const loadedMods = new Map<WorkbenchSlotId, HTMLImageElement>();
        await Promise.all(
          equippedVisuals.map(async (v) => {
            if (!v.mod) return;
            const url = v.mod.ingameSprite?.url ?? v.mod.invSpriteUrl ?? v.mod.spriteUrl;
            if (!url) return;
            const img = await loadImageCached(url);
            if (img) loadedMods.set(v.slot, img);
          })
        );
        if (cancelled) return;

        ctx.clearRect(0, 0, CW, CH);
        ctx.imageSmoothingEnabled = false;

        if (!baseImg) {
          ctx.fillStyle = '#e5e5e5';
          ctx.font = 'bold 20px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(weaponName, CW / 2, CH / 2);
          return;
        }

        const baseW = weaponIngameSpec.w || baseImg.width;
        const baseH = weaponIngameSpec.h || baseImg.height;

        interface PlacedMod1x {
          slot: WorkbenchSlotId;
          img: HTMLImageElement;
          x: number;
          y: number;
          w: number;
          h: number;
          ax: number;
          ay: number;
          srcY: number;
          srcH: number;
          flipX: boolean;
          flipY: boolean;
          canvasFilter: string | null;
        }
        const placedBySlot = new Map<WorkbenchSlotId, PlacedMod1x>();

        const resolveSlotPlacement = (
          v: ModularSlotVisual,
          ax: number,
          ay: number
        ): PlacedMod1x | null => {
          const img = loadedMods.get(v.slot);
          if (!v.mod || !img) return null;
          const isRailMirror =
            Boolean(v.mod.ingameSprite) &&
            (v.mod.type === 'laser' || v.mod.type === 'torch') &&
            (v.slot === 'att_2' || v.slot === 'att_3');
          const m: Fallback1xMetrics = v.mod.ingameSprite
            ? {
                w: v.mod.ingameSprite.w || img.width,
                h: v.mod.ingameSprite.h || img.height,
                xorig: v.mod.ingameSprite.xorig,
                yorig: isRailMirror ? 0 : v.mod.ingameSprite.yorig,
                srcY: 0,
                srcH: img.height,
                flipX: false,
                offsetX: 0,
                offsetY: 0,
                canvasFilter: null,
              }
            : getFallback1xModMetrics(v.mod, img);
          const placed: PlacedMod1x = {
            slot: v.slot,
            img,
            x: ax + m.offsetX - m.xorig,
            y: ay + m.offsetY - m.yorig,
            w: m.w,
            h: m.h,
            ax,
            ay,
            srcY: m.srcY,
            srcH: m.srcH,
            flipX: m.flipX,
            flipY: isRailMirror,
            canvasFilter: m.canvasFilter,
          };
          placedBySlot.set(v.slot, placed);
          return placed;
        };

        // Resolve barrel & handguard first so muzzle & rail attachments chain off their exact geometry
        const barrelVis = equippedVisuals.find((v) => v.slot === 'barrel');
        const barrelPlaced = barrelVis
          ? resolveSlotPlacement(barrelVis, barrelVis.slotX ?? 28, barrelVis.slotY ?? 15)
          : null;

        const hgVis = equippedVisuals.find((v) => v.slot === 'handguard');
        const hgPlaced = hgVis
          ? resolveSlotPlacement(hgVis, hgVis.slotX ?? 28, hgVis.slotY ?? 14)
          : null;

        for (const v of equippedVisuals) {
          if (v.slot === 'barrel' || v.slot === 'handguard') continue;
          let ax = v.slotX ?? 24;
          let ay = v.slotY ?? 14;
          const isFallback = !v.mod?.ingameSprite;
          if (v.slot === 'brake' && hasBarrelSlot && barrelPlaced) {
            // 2px-tall barrels (AK/AR/Mk47/SCAR) have bore centered at ay + 1.0
            ax = isFallback ? barrelPlaced.x + barrelPlaced.w - 0.5 : barrelPlaced.x + barrelPlaced.w - 1;
            ay = isFallback ? barrelPlaced.ay + 1.0 : barrelPlaced.ay;
          } else if (
            v.slot === 'brake' &&
            !hasBarrelSlot &&
            isFallback &&
            v.mod &&
            !WORKBENCH_MODULAR_TUNING.fallbackModOverrides[v.mod.id]
          ) {
            // Unbarrelled fixed-bore receivers (e.g., AKS-74U): align muzzle to 2px bore centerline
            ay = (v.slotY ?? 14) + 0.8;
          } else if (
            (v.slot === 'att_1' || v.slot === 'att_2' || v.slot === 'att_3' || v.slot === 'att_4') &&
            v.unlockedBy === 'handguard' &&
            hgPlaced &&
            v.railOffset
          ) {
            ax = hgPlaced.ax + v.railOffset.x;
            ay = hgPlaced.ay + v.railOffset.y;
          }
          resolveSlotPlacement(v, ax, ay);
        }

        // Authentic ZERO Sievert Z-order:
        // Bottom-loading magazines sit BEHIND the receiver's magwell wall; top-loading G11 mags sit ON TOP.
        const isTopLoadingMag = weaponIngameSpec.source === 'g11';
        const zOrder: (WorkbenchSlotId | 'BASE_RECEIVER')[] = isTopLoadingMag
          ? [
              'stock',
              'barrel',
              'brake',
              'BASE_RECEIVER',
              'magazine',
              'grip',
              'handguard',
              'scope',
              'att_1',
              'att_2',
              'att_3',
              'att_4',
            ]
          : [
              'stock',
              'barrel',
              'brake',
              'magazine',
              'BASE_RECEIVER',
              'grip',
              'handguard',
              'scope',
              'att_1',
              'att_2',
              'att_3',
              'att_4',
            ];

        // Pass 1: Draw onto 1x scratch canvas solely to scan tight opaque bounding box
        const S1W = 160;
        const S1H = 80;
        const ox1 = 40;
        const oy1 = 24;
        const scratch = document.createElement('canvas');
        scratch.width = S1W;
        scratch.height = S1H;
        const sctx = scratch.getContext('2d');
        if (!sctx) return;
        sctx.imageSmoothingEnabled = false;

        for (const layer of zOrder) {
          if (layer === 'BASE_RECEIVER') {
            sctx.drawImage(baseImg, ox1, oy1, baseW, baseH);
            continue;
          }
          const p = placedBySlot.get(layer);
          if (!p) continue;
          const dx = Math.round(ox1 + p.x);
          const dy = Math.round(oy1 + p.y);
          const dw = Math.max(1, Math.round(p.w));
          const dh = Math.max(1, Math.round(p.h));
          if (p.flipX || p.flipY) {
            sctx.save();
            sctx.translate(dx + (p.flipX ? dw : 0), dy + (p.flipY ? dh : 0));
            sctx.scale(p.flipX ? -1 : 1, p.flipY ? -1 : 1);
            sctx.drawImage(p.img, 0, p.srcY, p.img.width, p.srcH, 0, 0, dw, dh);
            sctx.restore();
          } else {
            sctx.drawImage(p.img, 0, p.srcY, p.img.width, p.srcH, dx, dy, dw, dh);
          }
        }

        const pxData = sctx.getImageData(0, 0, S1W, S1H).data;
        let cMinX = S1W;
        let cMinY = S1H;
        let cMaxX = -1;
        let cMaxY = -1;
        for (let py = 0; py < S1H; py++) {
          const rowOff = py * S1W * 4;
          for (let px = 0; px < S1W; px++) {
            if (pxData[rowOff + px * 4 + 3] > 10) {
              if (px < cMinX) cMinX = px;
              if (px > cMaxX) cMaxX = px;
              if (py < cMinY) cMinY = py;
              if (py > cMaxY) cMaxY = py;
            }
          }
        }
        if (cMaxX < cMinX || cMaxY < cMinY) {
          cMinX = ox1;
          cMinY = oy1;
          cMaxX = ox1 + baseW - 1;
          cMaxY = oy1 + baseH - 1;
        }

        const contentW = cMaxX - cMinX + 1;
        const contentH = cMaxY - cMinY + 1;
        const effectiveW = Math.max(contentW, 34);
        const effectiveH = Math.max(contentH, 16);
        const scale = Math.max(3, Math.floor(Math.min((CW - 32) / effectiveW, (CH - 24) / effectiveH)));
        const drawW = contentW * scale;
        const drawH = contentH * scale;
        const ox = Math.round((CW - drawW) / 2);
        const oy = Math.round((CH - drawH) / 2);

        // Pass 2: Full Hi-Res Composite onto offscreen `CW×CH` canvas so native 1x PNGs
        // stay integer-scaled while hi-res `mods_named/` PNGs preserve sharp pixel art & vivid colors!
        const hiOff = document.createElement('canvas');
        hiOff.width = CW;
        hiOff.height = CH;
        const hctx = hiOff.getContext('2d');
        if (!hctx) return;
        hctx.imageSmoothingEnabled = false;

        for (const layer of zOrder) {
          if (layer === 'BASE_RECEIVER') {
            const bx = Math.round(ox + (ox1 - cMinX) * scale);
            const by = Math.round(oy + (oy1 - cMinY) * scale);
            hctx.drawImage(baseImg, bx, by, baseW * scale, baseH * scale);
            continue;
          }
          const p = placedBySlot.get(layer);
          if (!p) continue;
          const dx = Math.round(ox + (ox1 + p.x - cMinX) * scale);
          const dy = Math.round(oy + (oy1 + p.y - cMinY) * scale);
          const dw = Math.max(4, Math.round(p.w * scale));
          const dh = Math.max(4, Math.round(p.h * scale));

          hctx.save();
          if (p.canvasFilter) {
            hctx.filter = p.canvasFilter;
          }
          if (p.flipX || p.flipY) {
            hctx.translate(dx + (p.flipX ? dw : 0), dy + (p.flipY ? dh : 0));
            hctx.scale(p.flipX ? -1 : 1, p.flipY ? -1 : 1);
            hctx.drawImage(p.img, 0, p.srcY, p.img.width, p.srcH, 0, 0, dw, dh);
          } else {
            hctx.drawImage(p.img, 0, p.srcY, p.img.width, p.srcH, dx, dy, dw, dh);
          }
          hctx.restore();
        }

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 5;
        ctx.drawImage(hiOff, 0, 0);
        ctx.restore();
        return;
      }

      // =====================================================================
      // PATH B: Vanilla Fallback (11 weapons without Overhaul `_base_game`)
      // Uses weapon-specific mask & anchor profiles (`PATH_B_WEAPON_PROFILES`),
      // tight-cropped hi-res `mods_named` PNGs, and realistic attachment offsets.
      // =====================================================================
      const baseImg = weaponSpriteUrl ? await loadImageCached(weaponSpriteUrl) : null;
      if (cancelled) return;

      const profile = PATH_B_WEAPON_PROFILES[weaponId];
      const barrelReplaced = visualSlots.some((v) => v.slot === 'barrel' && v.isCustomAttached);
      const customSlots = visualSlots.filter(
        (v) =>
          (v.isCustomAttached || (barrelReplaced && v.slot === 'handguard' && Boolean(v.mod))) &&
          Boolean((v.slot === 'magazine' ? v.mod?.ingameSprite?.url : null) ?? v.mod?.spriteUrl ?? v.mod?.invSpriteUrl)
      );
      const loadedMods = new Map<WorkbenchSlotId, HTMLImageElement>();
      await Promise.all(
        customSlots.map(async (v) => {
          // For magazines with a 1x `_game` sprite (e.g. G36A1-derived AR-15 mags), use it directly;
          // otherwise prefer tight-cropped hi-res `spriteUrl` (mods_named/) over padded Overhaul `invSpriteUrl`.
          const url =
            (v.slot === 'magazine' && v.mod?.ingameSprite?.url)
              ? v.mod.ingameSprite.url
              : (v.mod?.spriteUrl ?? v.mod?.invSpriteUrl);
          if (!url) return;
          const img = await loadImageCached(url);
          if (img) loadedMods.set(v.slot, img);
        })
      );
      if (cancelled) return;

      ctx.clearRect(0, 0, CW, CH);
      ctx.imageSmoothingEnabled = false;

      if (!baseImg) {
        ctx.fillStyle = '#e5e5e5';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(weaponName, CW / 2, CH / 2);
        return;
      }

      const maxW = CW * 0.78;
      const maxH = CH * 0.76;
      const scale = Math.min(maxW / baseImg.width, maxH / baseImg.height);
      const drawW = Math.round(baseImg.width * scale);
      const drawH = Math.round(baseImg.height * scale);
      const drawX = Math.round((CW - drawW) / 2) - 20;
      const drawY = Math.round((CH - drawH) / 2) + 4;

      const off = document.createElement('canvas');
      off.width = CW;
      off.height = CH;
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.imageSmoothingEnabled = false;
      octx.drawImage(baseImg, drawX, drawY, drawW, drawH);

      // Cleanly mask out removed structural parts using weapon profile when available
      octx.globalCompositeOperation = 'destination-out';
      for (const v of visualSlots) {
        const isStructuralReplace =
          v.isCustomAttached &&
          (v.slot === 'barrel' ||
            v.slot === 'handguard' ||
            v.slot === 'stock' ||
            v.slot === 'magazine' ||
            v.slot === 'grip');
        if (!v.isRemoved && !isStructuralReplace) continue;
        const rect = profile?.maskRects?.[v.slot] ?? SLOT_MASK_RECTS[v.slot];
        if (!rect) continue;
        const [rx, ry, rw, rh] = rect;
        octx.fillStyle = '#000';
        octx.fillRect(
          Math.round(drawX + drawW * rx),
          Math.round(drawY + drawH * ry),
          Math.round(drawW * rw),
          Math.round(drawH * rh)
        );
      }
      octx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.drawImage(off, 0, 0);
      ctx.restore();

      const baseCrop = getOpaqueCropRect(baseImg);
      const isPistol = baseImg.width < 120;
      const boreY = Math.round(drawY + drawH * (profile?.boreYRatio ?? (isPistol ? 0.28 : 0.35)));
      const receiverFrontX = Math.round(drawX + drawW * (profile?.receiverFrontRatio ?? 0.52));
      const receiverRearX = Math.round(drawX + drawW * (profile?.receiverRearRatio ?? 0.28));
      const baseOpaqueRightX = drawX + drawW * ((baseCrop.sx + baseCrop.sw) / Math.max(1, baseImg.width));
      let dynamicBarrelTipX = Math.round(
        baseOpaqueRightX - drawW * (profile?.muzzleInsetRatio ?? 0.008)
      );
      let dynamicHgStartX = Math.round(drawX + drawW * (profile?.hgStartRatio ?? (profile?.receiverFrontRatio ?? 0.52)));
      let dynamicHgEndX = Math.round(drawX + drawW * (profile?.hgEndRatio ?? 0.80));

      const drawOrder: WorkbenchSlotId[] = [
        'barrel',
        'stock',
        'grip',
        'magazine',
        'handguard',
        'brake',
        'scope',
        'att_1',
        'att_2',
        'att_3',
        'att_4',
      ];
      for (const slotId of drawOrder) {
        const v = visualSlots.find((item) => item.slot === slotId);
        if (!v || !v.mod) continue;
        const shouldDrawMod = v.isCustomAttached || (barrelReplaced && slotId === 'handguard');
        if (!shouldDrawMod) continue;
        const modImg = loadedMods.get(slotId);
        if (!modImg) continue;

        const crop = getOpaqueCropRect(modImg);
        const override = WORKBENCH_MODULAR_TUNING.fallbackModOverrides[v.mod.id];
        const isFallbackMag = slotId === 'magazine' && !v.mod.ingameSprite;
        const cropRatio = isFallbackMag
          ? (override?.cropTop ?? WORKBENCH_MODULAR_TUNING.fallbackMagTopCropRatio)
          : (override?.cropTop ?? 0);
        const effSrcY = crop.sy + Math.round(crop.sh * cropRatio);
        const effSrcH = Math.max(1, crop.sh - Math.round(crop.sh * cropRatio));

        const { mw, mh } = computeNormalizedModSize(
          slotId,
          v.mod,
          crop.sw,
          crop.sh,
          drawW,
          drawH,
          isPistol
        );
        const drawMh = isFallbackMag ? Math.max(8, Math.round(mh * (effSrcH / Math.max(1, crop.sh)))) : mh;

        let mx = Math.round(drawX + drawW * v.anchorX - mw / 2);
        let my = Math.round(boreY - mh / 2);

        if (slotId === 'barrel') {
          mx = receiverFrontX - 4;
          my = Math.round(boreY - mh * 0.56);
          dynamicBarrelTipX = mx + mw;
        } else if (slotId === 'handguard') {
          mx = receiverFrontX;
          my = Math.round(boreY - mh * 0.46);
          dynamicHgStartX = mx;
          dynamicHgEndX = mx + mw;
        } else if (slotId === 'stock') {
          mx = receiverRearX - mw + 4;
          my = Math.round(drawY + drawH * 0.48 - mh / 2);
        } else if (slotId === 'grip') {
          mx = Math.round(drawX + drawW * (profile?.gripX ?? 0.34) - mw / 2);
          my = Math.round(drawY + drawH * (profile?.gripY ?? 0.55));
        } else if (slotId === 'magazine') {
          mx = Math.round(drawX + drawW * (profile?.magazineX ?? 0.51) - mw / 2);
          my = Math.round(drawY + drawH * (profile?.magazineY ?? 0.53));
        } else if (slotId === 'scope') {
          const baseScopeX = drawX + drawW * (profile?.scopeX ?? (isPistol ? 0.42 : 0.44)) - mw / 2;
          const isRearIron = v.mod.id === 'mod_ar15_iron_sight' || v.mod.id === 'mod_ak74_sight_1';
          mx = Math.round(baseScopeX - (isRearIron ? drawW * 0.09 : 0));
          my = Math.round(drawY + drawH * (profile?.scopeY ?? (isPistol ? 0.14 : 0.22)) - mh * 0.86);
        } else if (slotId === 'brake') {
          mx = dynamicBarrelTipX - 3;
          my = Math.round(boreY - mh / 2);
        } else if (slotId === 'att_1') {
          mx = Math.round(dynamicHgStartX + (dynamicHgEndX - dynamicHgStartX) * 0.44 - mw / 2);
          my = Math.round(boreY + drawH * (profile?.att1YOffsetRatio ?? 0.13));
        } else if (slotId === 'att_2') {
          mx = isPistol
            ? Math.round(drawX + drawW * 0.78 - mw / 2)
            : Math.round(dynamicHgStartX + (dynamicHgEndX - dynamicHgStartX) * 0.80 - mw / 2);
          my = isPistol ? Math.round(boreY + drawH * 0.18) : Math.round(boreY + drawH * 0.12);
        } else if (slotId === 'att_3') {
          mx = Math.round(dynamicHgStartX + (dynamicHgEndX - dynamicHgStartX) * 0.65 - mw / 2);
          my = Math.round(boreY - mh / 2);
        } else if (slotId === 'att_4') {
          mx = Math.round(dynamicHgStartX + (dynamicHgEndX - dynamicHgStartX) * 0.62 - mw / 2);
          my = Math.round(boreY - drawH * 0.13 - mh * 0.85);
        }

        mx = Math.max(2, Math.min(CW - mw - 2, mx));
        my = Math.max(2, Math.min(CH - drawMh - 2, my));

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 4;
        if (override?.canvasFilter) {
          ctx.filter = override.canvasFilter;
        }
        const flipX =
          isFallbackMag &&
          (override?.flipX !== undefined
            ? override.flipX
            : WORKBENCH_MODULAR_TUNING.fallbackMagFlipXIds.includes(v.mod.id));
        if (flipX) {
          ctx.translate(mx + mw, my);
          ctx.scale(-1, 1);
          ctx.drawImage(modImg, crop.sx, effSrcY, crop.sw, effSrcH, 0, 0, mw, drawMh);
        } else {
          ctx.drawImage(modImg, crop.sx, effSrcY, crop.sw, effSrcH, mx, my, mw, drawMh);
        }
        ctx.restore();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [weaponId, weaponSpriteUrl, weaponIngameSpec, hasBarrelSlot, weaponName, visualSlots]);

  return (
    <canvas
      ref={canvasRef}
      width={840}
      height={280}
      style={{ imageRendering: 'pixelated' }}
      className="w-full max-w-[840px] aspect-[3/1] h-auto mx-auto"
    />
  );
};

export const ArmoryWorkbench: React.FC = () => {
  const viewport = useViewportMetrics();
  const weapons = useMemo(() => getWorkbenchWeaponSummaries(), []);
  const [builds, setBuilds] = useState<Record<string, EquippedModsMap>>(() => loadSavedWorkbenchBuilds());
  const [selectedWeaponId, setSelectedWeaponId] = useState<string>(() => {
    const found = weapons.find((w) => w.id === WORKBENCH_TUNING.defaultWeaponId);
    return found ? found.id : (weapons[0]?.id ?? 'aa12');
  });
  const [selectedSlot, setSelectedSlot] = useState<WorkbenchSlotId>('scope');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredModId, setHoveredModId] = useState<string | null>(null);
  const [draggedMod, setDraggedMod] = useState<{ modId: string; from: 'grid' | 'equipped' } | null>(null);
  const [isOverEquipZone, setIsOverEquipZone] = useState<boolean>(false);
  const [isOverGridZone, setIsOverGridZone] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string>(
    '좌측 11슬롯을 선택한 뒤 부착물 PNG를 오른쪽 장착 칸으로 드래그 & 드롭하세요.'
  );

  const currentWeapon = useMemo(
    () => weapons.find((w) => w.id === selectedWeaponId) ?? weapons[0],
    [weapons, selectedWeaponId]
  );

  const filteredWeapons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return weapons.filter((w) => {
      if (typeFilter !== 'all' && w.type !== typeFilter) return false;
      if (q && !w.name.toLowerCase().includes(q) && !w.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [weapons, typeFilter, searchQuery]);

  const equippedMods: EquippedModsMap = useMemo(() => {
    return builds[selectedWeaponId] ?? getDefaultLoadout(selectedWeaponId);
  }, [builds, selectedWeaponId]);

  const slotStatuses = useMemo(
    () => getSlotStatuses(selectedWeaponId, equippedMods),
    [selectedWeaponId, equippedMods]
  );

  const activeSlotStatus = useMemo(
    () => slotStatuses.find((s) => s.id === selectedSlot) ?? slotStatuses[0],
    [slotStatuses, selectedSlot]
  );

  const activeSlotMeta = useMemo(
    () => WORKBENCH_SLOTS.find((s) => s.id === selectedSlot) ?? WORKBENCH_SLOTS[0],
    [selectedSlot]
  );

  const compatibleMods: RawWeaponModRecord[] = useMemo(
    () => getCompatibleModsForSlot(selectedWeaponId, selectedSlot, equippedMods),
    [selectedWeaponId, selectedSlot, equippedMods]
  );

  const equippedInSlotMod = useMemo(
    () => getModRecord(activeSlotStatus?.equippedModId),
    [activeSlotStatus]
  );

  const removalLock = useMemo(
    () => getRemovalLockReason(selectedWeaponId, equippedMods, selectedSlot),
    [selectedWeaponId, equippedMods, selectedSlot]
  );

  const equipBlockReason = useMemo(
    () => getEquipBlockReason(selectedWeaponId, selectedSlot, equippedMods),
    [selectedWeaponId, selectedSlot, equippedMods]
  );

  const missingNeededSlots = useMemo(
    () => getMissingNeededSlots(selectedWeaponId, equippedMods),
    [selectedWeaponId, equippedMods]
  );

  const modularVisualSlots = useMemo(
    () => getModularVisualState(selectedWeaponId, equippedMods),
    [selectedWeaponId, equippedMods]
  );

  const currentStats = useMemo(
    () => computeWorkbenchStats(selectedWeaponId, equippedMods),
    [selectedWeaponId, equippedMods]
  );

  const previewStats = useMemo(() => {
    if (!hoveredModId || !activeSlotStatus?.active) return null;
    if (hoveredModId === activeSlotStatus.equippedModId) return null;
    const simulated = equipWorkbenchMod(selectedWeaponId, equippedMods, selectedSlot, hoveredModId);
    return computeWorkbenchStats(selectedWeaponId, simulated);
  }, [hoveredModId, activeSlotStatus, selectedWeaponId, equippedMods, selectedSlot]);

  const commitBuild = (nextMods: EquippedModsMap, msg: string) => {
    const nextBuilds = { ...builds, [selectedWeaponId]: nextMods };
    setBuilds(nextBuilds);
    saveWorkbenchBuilds(nextBuilds);
    setFeedbackMsg(msg);
  };

  const handleSelectWeapon = (weaponId: string) => {
    setSelectedWeaponId(weaponId);
    setHoveredModId(null);
    const nextMods = builds[weaponId] ?? getDefaultLoadout(weaponId);
    const nextStatuses = getSlotStatuses(weaponId, nextMods);
    const firstActive = nextStatuses.find((s) => s.active);
    if (firstActive && !nextStatuses.find((s) => s.id === selectedSlot)?.active) {
      setSelectedSlot(firstActive.id);
    }
    const wInfo = weapons.find((w) => w.id === weaponId);
    setFeedbackMsg(
      `[${wInfo?.name ?? weaponId}] 선택됨 — 활성 슬롯 ${nextStatuses.filter((s) => s.active).length}/11개`
    );
  };

  const handleEquip = (modId: string) => {
    const mod = getModRecord(modId);
    if (!mod) return;
    if (!activeSlotStatus?.active) {
      setFeedbackMsg(`⚠ [${activeSlotMeta.label}] 슬롯은 현재 총기/핸드가드에서 비활성화되어 있습니다.`);
      return;
    }
    if (equipBlockReason) {
      setFeedbackMsg(`🔒 ${equipBlockReason}`);
      return;
    }
    const next = equipWorkbenchMod(selectedWeaponId, equippedMods, selectedSlot, modId);
    const unlockedNotice =
      mod.unlocksSlots.length > 0
        ? ` (동적 레일 개방: ${mod.unlocksSlots.map((s) => s.toUpperCase()).join(', ')})`
        : '';
    commitBuild(next, `✅ [${activeSlotMeta.label}]에 '${mod.name}' 장착 완료${unlockedNotice}`);
  };

  const handleRemove = () => {
    if (!activeSlotStatus?.equippedModId) return;
    if (removalLock.locked) {
      setFeedbackMsg(`🔒 분해 불가: ${removalLock.reason}`);
      return;
    }
    const mod = getModRecord(activeSlotStatus.equippedModId);
    const next = removeWorkbenchMod(selectedWeaponId, equippedMods, selectedSlot);
    commitBuild(next, `🗑 [${activeSlotMeta.label}]에서 '${mod?.name ?? ''}' 분리됨 (프리뷰에 반영)`);
  };

  const handleResetToFactory = () => {
    const def = getDefaultLoadout(selectedWeaponId);
    commitBuild(def, `↺ [${currentWeapon?.name}] 기본 출고 부품 상태로 복원했습니다.`);
  };

  const onDropToEquipZone = (e: React.DragEvent) => {
    e.preventDefault();
    setIsOverEquipZone(false);
    const modId = e.dataTransfer.getData('text/plain') || draggedMod?.modId;
    if (modId) {
      handleEquip(modId);
    }
    setDraggedMod(null);
  };

  const onDropToGridZone = (e: React.DragEvent) => {
    e.preventDefault();
    setIsOverGridZone(false);
    const from = e.dataTransfer.getData('application/x-zk-from') || draggedMod?.from;
    if (from === 'equipped') {
      handleRemove();
    }
    setDraggedMod(null);
  };

  const renderStatRow = (
    label: string,
    value: number,
    segments: number,
    previewVal: number | null,
    lowerIsBetter = false
  ) => {
    const delta = previewVal !== null ? previewVal - value : 0;
    const deltaColor =
      delta === 0
        ? ''
        : (lowerIsBetter ? delta < 0 : delta > 0)
        ? 'text-emerald-400'
        : 'text-red-400';

    return (
      <div className="flex items-center justify-between gap-2 py-1.5 font-mono text-xs">
        <span className="w-28 tracking-wider text-[#e2e2e2] font-bold">{label}</span>
        <div className="flex gap-1">
          {Array.from({ length: 10 }, (_, idx) => {
            const filled = idx < segments;
            return (
              <span
                key={idx}
                className={`inline-block w-2.5 h-4 border border-black/70 ${
                  filled ? 'bg-[#f0f0f0]' : 'bg-[#2c2c2c]'
                }`}
              />
            );
          })}
        </div>
        <div className="w-16 text-right font-bold text-white">
          {value}
          {delta !== 0 && (
            <span className={`ml-1 text-[11px] ${deltaColor}`}>
              ({delta > 0 ? `+${delta}` : delta})
            </span>
          )}
        </div>
      </div>
    );
  };

  const equippedCount = Object.values(equippedMods).filter(Boolean).length;

  return (
    <div className="h-full flex flex-col bg-[#2b2b2b] text-[#e5e5e5] select-none overflow-hidden">
      {/* Top Weapon Selector & PLM Data Bar */}
      <div className="px-3 md:px-5 py-2.5 md:py-3 bg-[#1f221e] border-b border-black flex flex-wrap items-center justify-between gap-2.5 md:gap-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto">
          <span className="text-xs font-bold text-[#b8d48c] uppercase tracking-wider mr-1">
            무기고 · 워크벤치 ({weapons.length}정 / 11슬롯)
          </span>
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setTypeFilter(f.id)}
              className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                typeFilter === f.id
                  ? 'bg-[#4f6d38] border-[#88b366] text-white font-bold'
                  : 'bg-[#2a2e28] border-[#40463d] text-[#b4baa8] hover:bg-[#343a31]'
              }`}
            >
              {f.id === 'all' ? `${f.label} (${weapons.length})` : f.label}
            </button>
          ))}
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="총기 검색 (예: ak, m4, glock, vss...)"
            className="px-2.5 py-1 text-xs bg-[#141613] border border-[#444c40] rounded text-white w-full sm:w-48 focus:outline-none focus:border-[#88b366]"
          />
          <select
            aria-label="본편 무기 선택"
            value={selectedWeaponId}
            onChange={(e) => handleSelectWeapon(e.target.value)}
            className="px-2.5 py-1 text-xs bg-[#141613] border border-[#6e8f52] rounded text-[#e8f0df] font-bold w-full sm:w-auto sm:min-w-[210px]"
          >
            {filteredWeapons.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.id}) · {w.caliber}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleResetToFactory}
            className="px-2.5 py-1 text-xs rounded bg-[#363a33] hover:bg-[#454b41] border border-[#545c4f] text-[#e4e4dc] cursor-pointer"
          >
            ↺ 기본 출고 복원
          </button>
          <a
            href="./sprite_audit.html"
            target="_blank"
            rel="noreferrer"
            className="px-2.5 py-1 text-xs rounded bg-[#273824] hover:bg-[#344d30] border border-[#5d874e] text-[#c7e6a8] no-underline"
          >
            🔍 스프라이트 검수 시트
          </a>
        </div>
      </div>

      {/* Main Workbench 3-Column Body */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-5 p-3 lg:p-5 overflow-auto">
        {/* LEFT COLUMN: 11 Modding Slots List */}
        <div className="col-span-12 lg:col-span-3 flex flex-col justify-between bg-[#252525] border-2 border-black p-3">
          <div className="space-y-1">
            {WORKBENCH_SLOTS.map((slotMeta) => {
              const st = slotStatuses.find((s) => s.id === slotMeta.id)!;
              const isSelected = selectedSlot === slotMeta.id;
              const hasMod = Boolean(st.equippedModId);
              const lockInfo = getRemovalLockReason(selectedWeaponId, equippedMods, slotMeta.id);

              return (
                <button
                  key={slotMeta.id}
                  onClick={() => {
                    setSelectedSlot(slotMeta.id);
                    setHoveredModId(null);
                    if (!st.active) {
                      setFeedbackMsg(`⛔ [${slotMeta.label}] 미지원 슬롯 — ${slotMeta.hint}`);
                    } else if (lockInfo.locked) {
                      setFeedbackMsg(`🔒 [${slotMeta.label}] ${lockInfo.reason}`);
                    }
                  }}
                  title={`${slotMeta.labelKo}: ${slotMeta.hint}`}
                  className={`w-full text-left px-3 py-2 font-mono text-sm tracking-wide flex items-center justify-between transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-[#3c3c3c] border-[#d6d6d6]'
                      : 'bg-transparent border-transparent hover:bg-[#323232]'
                  } ${
                    st.active
                      ? 'text-[#f2f2f2] font-bold'
                      : 'text-[#b82d25] font-bold opacity-90'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span>{slotMeta.label}</span>
                    {st.unlockedBy === 'handguard' && (
                      <span className="text-[10px] px-1 py-0.5 rounded bg-[#2d4a28] text-[#a9e08d] font-sans">
                        HG
                      </span>
                    )}
                    {st.needed && !hasMod && (
                      <span className="text-[10px] px-1 py-0.5 rounded bg-red-900/80 text-red-200 font-sans">
                        누락
                      </span>
                    )}
                    {lockInfo.locked && (
                      <span className="text-[11px]" title={lockInfo.reason ?? ''}>
                        🔒
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] font-sans">
                    {st.active ? (
                      hasMod ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" title="장착됨" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-[#666] inline-block" title="비어 있음" />
                      )
                    ) : (
                      <span className="text-[10px] text-[#9e2b24]">N/A</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#3b3b3b] text-[11px] text-[#9fa49a] leading-relaxed">
            <div>• <span className="text-white font-bold">흰색</span>: 장착 가능 · <span className="text-[#c9382f] font-bold">빨간색</span>: 미지원</div>
            <div>• <span className="text-amber-300 font-bold">🔒 분해 순서</span>: ATTACHMENT → HANDGUARD → BARREL</div>
            <div>• 장착 중 파츠: <span className="text-emerald-400 font-bold">{equippedCount}개</span></div>
          </div>
        </div>

        {/* CENTER COLUMN: Modular Canvas Preview (Top) + Drag&Drop Grids (Bottom) */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-4">
          {/* Center-Top: Modular Weapon Assembly Canvas Preview */}
          <div className="bg-[#565656] border-2 border-black p-3.5 flex flex-col justify-between min-h-[280px] xl:min-h-[340px] relative">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-lg font-extrabold text-white drop-shadow">
                    {currentWeapon?.name}
                  </span>
                  {currentWeapon && BLOC_LABEL[currentWeapon.bloc] && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${
                        BLOC_LABEL[currentWeapon.bloc].cls
                      }`}
                    >
                      {BLOC_LABEL[currentWeapon.bloc].text}
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#e0e4db] mt-0.5">
                  스크립트 ID: <span className="font-mono">{currentWeapon?.id}</span> · 탄약:{' '}
                  {currentWeapon?.ammoName} · {currentWeapon?.gridW}×{currentWeapon?.gridH}칸
                </div>
              </div>
              <div className="text-right font-mono text-xs bg-black/50 px-2.5 py-1 rounded text-[#e2d48c]">
                ₽ {(currentWeapon?.value ?? 0).toLocaleString()}
              </div>
            </div>

            {missingNeededSlots.length > 0 && (
              <div className="mt-1.5 px-2.5 py-1 bg-red-950/85 border border-red-500/80 rounded text-[11px] font-bold text-red-200">
                ⚠ 사격 불가 — 필수 부품 누락:{' '}
                {missingNeededSlots
                  .map((s) => WORKBENCH_SLOTS.find((w) => w.id === s)?.label ?? s)
                  .join(', ')}
              </div>
            )}

            {/* Real-time Modular Disassembly & Attachment Composite Canvas */}
            <div className="flex-1 flex items-center justify-center py-1">
              <ModularWeaponCanvas
                weaponId={currentWeapon?.id ?? ''}
                weaponSpriteUrl={currentWeapon?.spriteUrl ?? null}
                weaponIngameSpec={currentWeapon?.ingameSprite ?? null}
                hasBarrelSlot={Boolean(
                  slotStatuses.find((s) => s.id === 'barrel' && s.unlockedBy === 'weapon')
                )}
                weaponName={currentWeapon?.name ?? ''}
                visualSlots={modularVisualSlots}
              />
            </div>

            {/* Equipped Mods Chip Strip */}
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-black/30">
              {WORKBENCH_SLOTS.map((slotMeta) => {
                const mod = getModRecord(equippedMods[slotMeta.id]);
                if (!mod) return null;
                return (
                  <button
                    key={slotMeta.id}
                    onClick={() => setSelectedSlot(slotMeta.id)}
                    className="px-2 py-0.5 text-[10px] bg-black/55 hover:bg-black/75 border border-white/20 rounded text-[#e8f0e0] cursor-pointer flex items-center gap-1"
                  >
                    <span className="text-[#a5cf7e] font-bold">{slotMeta.label}:</span> {mod.name}
                  </button>
                );
              })}
              {equippedCount === 0 && (
                <span className="text-[11px] text-white/75">모든 부품이 분리된 리시버(뼈대) 상태입니다.</span>
              )}
            </div>
          </div>

          {/* Center-Bottom: Drag Source Grid (Left) + Equipped Drop Zone & REMOVE (Right) */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 min-h-[260px]">
            {/* Compatible Parts Grid with Real Cropped Mod PNG Sprites */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsOverGridZone(true);
              }}
              onDragLeave={() => setIsOverGridZone(false)}
              onDrop={onDropToGridZone}
              className={`col-span-1 md:col-span-7 bg-[#4d4d4d] border-2 p-2.5 flex flex-col transition-colors ${
                isOverGridZone ? 'border-amber-400 bg-[#575447]' : 'border-black'
              }`}
            >
              <div className="flex items-center justify-between mb-2 pb-1 border-b border-black/40">
                <span className="font-mono text-xs font-bold text-white">
                  {activeSlotMeta.label} 호환 파츠 ({compatibleMods.length})
                </span>
                <span className="text-[10px] text-[#d5dbd0]">
                  {viewport.isTouch ? '탭하여 장착' : '드래그 / 더블클릭'}
                </span>
              </div>

              {equipBlockReason ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-xs text-amber-200">
                  <div className="font-bold mb-1">🔒 선행 부품 필요</div>
                  <div className="text-[11px] text-[#e5e5e5] mb-2">{equipBlockReason}</div>
                  <button
                    onClick={() => setSelectedSlot('barrel')}
                    className="px-2.5 py-1 text-[11px] bg-[#364f2d] hover:bg-[#47693b] border border-[#88c26e] text-white rounded cursor-pointer"
                  >
                    → BARREL 슬롯으로 이동
                  </button>
                </div>
              ) : !activeSlotStatus?.active ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-xs text-[#f0b4ae]">
                  <div className="font-bold mb-1">⛔ 비활성화된 슬롯 ({activeSlotMeta.label})</div>
                  <div className="text-[11px] text-[#ddd]">
                    이 총기는 기본적으로 해당 슬롯이 없습니다.
                    <br />
                    <span className="text-amber-200">HANDGUARD</span> 슬롯에서 레일 핸드가드를 장착하면
                    ATTACHMENT 1~4가 열립니다.
                  </div>
                </div>
              ) : compatibleMods.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-xs text-[#d0d0d0]">
                  이 슬롯에 호환되는 본편 등록 파츠가 없습니다.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 overflow-y-auto pr-1 max-h-[340px] xl:max-h-[420px]">
                  {compatibleMods.map((mod) => {
                    const isEquipped = activeSlotStatus.equippedModId === mod.id;
                    const badge = MOD_TYPE_BADGE[mod.type] ?? { short: 'MOD', color: '#555' };
                    const cardImgUrl = mod.invSpriteUrl ?? mod.spriteUrl;
                    return (
                      <div
                        key={mod.id}
                        draggable={!viewport.isTouch}
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', mod.id);
                          e.dataTransfer.setData('application/x-zk-from', 'grid');
                          setDraggedMod({ modId: mod.id, from: 'grid' });
                          setHoveredModId(mod.id);
                        }}
                        onDragEnd={() => {
                          setDraggedMod(null);
                          setHoveredModId(null);
                        }}
                        onMouseEnter={() => setHoveredModId(mod.id)}
                        onMouseLeave={() => setHoveredModId(null)}
                        onClick={() => {
                          if (viewport.isTouch) handleEquip(mod.id);
                        }}
                        onDoubleClick={() => handleEquip(mod.id)}
                        title={`${mod.name}\n타입: ${mod.type}\nDMG ${mod.damage >= 0 ? '+' : ''}${mod.damage} / ACC ${mod.acc >= 0 ? '+' : ''}${mod.acc} / REC ${mod.recoil >= 0 ? '+' : ''}${mod.recoil} / ERGO ${mod.ergo >= 0 ? '+' : ''}${mod.ergo}${mod.magazineSize ? ` / MAG ${mod.magazineSize}` : ''}`}
                        className={`p-1.5 border text-left cursor-grab active:cursor-grabbing transition-all flex flex-col ${
                          isEquipped
                            ? 'bg-[#354c2e] border-[#8fd175]'
                            : 'bg-[#3c3c3c] border-[#262626] hover:bg-[#464d42] hover:border-[#9dc27e]'
                        }`}
                      >
                        {/* Real Cropped Attachment PNG Sprite Preview */}
                        <div className="h-16 xl:h-20 p-1.5 mb-1 bg-[#2c2f2c] border border-black/40 rounded flex items-center justify-center overflow-hidden relative">
                          {cardImgUrl ? (
                            <img
                              src={cardImgUrl}
                              alt={mod.name}
                              loading="lazy"
                              style={{ imageRendering: 'pixelated' }}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span
                              className="px-1.5 py-0.5 text-[10px] font-mono font-bold text-white rounded"
                              style={{ backgroundColor: badge.color }}
                            >
                              {badge.short}
                            </span>
                          )}
                          {mod.unlocksSlots.length > 0 && (
                            <span className="absolute top-0.5 right-0.5 px-1 text-[8px] bg-[#213a1d]/90 text-[#9ee082] font-mono rounded">
                              +{mod.unlocksSlots.length}레일
                            </span>
                          )}
                          {mod.magazineSize && (
                            <span className="absolute bottom-0.5 right-0.5 px-1 text-[8px] bg-black/75 text-amber-300 font-mono rounded">
                              {mod.magazineSize}발
                            </span>
                          )}
                        </div>

                        <div className="text-[10px] font-semibold text-white leading-tight line-clamp-2 min-h-[24px]">
                          {mod.name}
                        </div>
                        <div className="mt-0.5 flex flex-wrap gap-1 text-[9px] font-mono text-[#cfd6c8]">
                          {mod.recoil !== 0 && (
                            <span className={mod.recoil < 0 ? 'text-emerald-300' : 'text-red-300'}>
                              REC{mod.recoil > 0 ? `+${mod.recoil}` : mod.recoil}
                            </span>
                          )}
                          {mod.ergo !== 0 && (
                            <span className={mod.ergo > 0 ? 'text-emerald-300' : 'text-red-300'}>
                              ERG{mod.ergo > 0 ? `+${mod.ergo}` : mod.ergo}
                            </span>
                          )}
                          {mod.acc !== 0 && (
                            <span className={mod.acc > 0 ? 'text-emerald-300' : 'text-red-300'}>
                              ACC{mod.acc > 0 ? `+${mod.acc}` : mod.acc}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Slot Drop Target + Realistic Disassembly Lock REMOVE Button */}
            <div className="col-span-1 md:col-span-5 flex flex-col items-center gap-2">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsOverEquipZone(true);
                }}
                onDragLeave={() => setIsOverEquipZone(false)}
                onDrop={onDropToEquipZone}
                className={`w-full h-44 xl:h-52 border-2 flex flex-col items-center justify-center p-2.5 text-center transition-all ${
                  isOverEquipZone
                    ? 'bg-[#3e5735] border-[#9be87a] scale-[1.02]'
                    : 'bg-[#4d4d4d] border-black'
                }`}
              >
                {equippedInSlotMod ? (
                  <div
                    draggable={!removalLock.locked}
                    onDragStart={(e) => {
                      if (removalLock.locked) {
                        e.preventDefault();
                        setFeedbackMsg(`🔒 분해 불가: ${removalLock.reason}`);
                        return;
                      }
                      e.dataTransfer.setData('text/plain', equippedInSlotMod.id);
                      e.dataTransfer.setData('application/x-zk-from', 'equipped');
                      setDraggedMod({ modId: equippedInSlotMod.id, from: 'equipped' });
                    }}
                    onDragEnd={() => setDraggedMod(null)}
                    className={`w-full h-full bg-[#333c30] border p-2 flex flex-col items-center justify-center ${
                      removalLock.locked
                        ? 'border-amber-500/80 cursor-not-allowed'
                        : 'border-[#82b56e] cursor-grab active:cursor-grabbing'
                    }`}
                  >
                    {(equippedInSlotMod.invSpriteUrl ?? equippedInSlotMod.spriteUrl) && (
                      <img
                        src={equippedInSlotMod.invSpriteUrl ?? equippedInSlotMod.spriteUrl ?? undefined}
                        alt={equippedInSlotMod.name}
                        style={{ imageRendering: 'pixelated' }}
                        className="w-full h-24 xl:h-28 object-contain mb-1.5"
                      />
                    )}
                    <div className="text-[11px] font-bold text-white leading-snug line-clamp-2">
                      {equippedInSlotMod.name}
                    </div>
                    <div className="text-[10px] text-[#bfc7b8] mt-0.5 font-mono">
                      ₽ {equippedInSlotMod.value.toLocaleString()}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-[#d6dbd0] leading-relaxed">
                    <div className="font-mono font-bold text-white/90 mb-1">DROP HERE</div>
                    <div className="text-[11px]">
                      {activeSlotStatus?.active ? '왼쪽 파츠를 여기로 드래그하여 장착' : '미지원 슬롯'}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleRemove}
                disabled={!equippedInSlotMod}
                className={`w-full py-2 font-mono text-xs font-bold tracking-widest border-2 border-black transition-colors ${
                  !equippedInSlotMod
                    ? 'bg-[#2a2a2a] text-[#666] cursor-not-allowed'
                    : removalLock.locked
                    ? 'bg-[#4f3822] text-amber-200 cursor-not-allowed'
                    : 'bg-[#3a3a3a] hover:bg-[#6e2a25] text-white cursor-pointer'
                }`}
              >
                {removalLock.locked ? '🔒 REMOVE (선행 부품 분리 필요)' : 'REMOVE'}
              </button>

              {removalLock.locked && (
                <div className="w-full bg-[#3a241b] border border-amber-500/70 p-2 text-[10px] text-amber-100 leading-snug">
                  <div className="mb-1.5">{removalLock.reason}</div>
                  <div className="flex flex-wrap gap-1">
                    {removalLock.blockingSlots.map((bs) => (
                      <button
                        key={bs}
                        onClick={() => setSelectedSlot(bs)}
                        className="px-1.5 py-0.5 bg-amber-700/70 hover:bg-amber-600 text-white rounded text-[10px] font-mono cursor-pointer"
                      >
                        → {WORKBENCH_SLOTS.find((w) => w.id === bs)?.label ?? bs} 이동
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Slot-specific rule helper box */}
              <div className="w-full bg-[#242424] border border-[#3d3d3d] p-2.5 text-[11px] text-[#c8cfc2] leading-relaxed">
                <div className="font-bold text-[#b8d48c] mb-0.5">
                  {activeSlotMeta.label} ({activeSlotMeta.labelKo})
                </div>
                <div>{activeSlotMeta.hint}</div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: 10-Segment Real-Time Stat Bars */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          <div className="bg-[#4b4b4b] border-2 border-black p-4">
            <div className="font-mono text-xs text-[#d7dfd0] mb-2 pb-1.5 border-b border-black/40 flex justify-between">
              <span>WEAPON STATS (원작 공식)</span>
              <span className="text-[11px] text-amber-200">
                {previewStats ? '호버 미리보기 활성' : '실시간 합산'}
              </span>
            </div>

            {renderStatRow(
              'DAMAGE',
              currentStats.damage,
              (previewStats ?? currentStats).bars.damage,
              previewStats?.damage ?? null,
              false
            )}
            {renderStatRow(
              'ACCURACY',
              currentStats.accuracy,
              (previewStats ?? currentStats).bars.accuracy,
              previewStats?.accuracy ?? null,
              false
            )}
            {renderStatRow(
              'RECOIL',
              currentStats.recoil,
              (previewStats ?? currentStats).bars.recoil,
              previewStats?.recoil ?? null,
              true
            )}
            {renderStatRow(
              'ERGONOMICS',
              currentStats.ergonomics,
              (previewStats ?? currentStats).bars.ergonomics,
              previewStats?.ergonomics ?? null,
              false
            )}

            <div className="flex items-center justify-between py-2 mt-1 border-t border-black/30 font-mono text-xs">
              <span className="w-28 tracking-wider text-[#e2e2e2] font-bold">MAGAZINE</span>
              <div className="flex-1 text-left pl-4 font-bold text-base text-white">
                {currentStats.magazine}
                {previewStats && previewStats.magazine !== currentStats.magazine && (
                  <span
                    className={`ml-2 text-xs ${
                      previewStats.magazine > currentStats.magazine ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    → {previewStats.magazine}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 mt-1 border-t border-black/30 font-mono text-[11px] text-[#dce2d6]">
              <div className="bg-black/30 px-2 py-1 rounded">
                <div className="text-[9px] text-[#a7b0a1]">FIRE MODE</div>
                <div className="font-bold text-white uppercase">{currentStats.fireMode.replace('_', ' ')}</div>
              </div>
              <div className="bg-black/30 px-2 py-1 rounded">
                <div className="text-[9px] text-[#a7b0a1]">RPM / RELOAD</div>
                <div className="font-bold text-white">
                  {currentStats.rpm} / {currentStats.reloadSec}s
                </div>
              </div>
              <div className="bg-black/30 px-2 py-1 rounded">
                <div className="text-[9px] text-[#a7b0a1]">OPTIC VIEW</div>
                <div className="font-bold text-white">{currentStats.scopeZoom.toFixed(2)}x</div>
              </div>
            </div>
          </div>

          {/* Feedback Banner */}
          <div className="bg-[#20261e] border border-[#4a5c42] p-3 text-xs text-[#d9e8cc] leading-relaxed">
            <div className="text-[10px] font-mono uppercase text-[#8eb872] mb-1">WORKBENCH LOG</div>
            <div>{feedbackMsg}</div>
          </div>

          {/* PLM Compiled Dataset + Whitelisted Workshop Mods Summary Card */}
          <div className="bg-[#232522] border border-[#3a4037] p-3.5 text-[11px] text-[#b8c0b2] space-y-1.5">
            <div className="font-mono text-xs font-bold text-[#c7dc9f] mb-1">
              📦 PLM 통합 데이터 현황 (바닐라 + 4개 창작마당 모드)
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono">
              <div>플레이 무기: <span className="text-white">{weapons.length} (바닐라 66 + G11 2)</span></div>
              <div>부착물: <span className="text-white">{ZEROWEB_COMPILE_REPORT.categoryCounts.weaponMods + 14} (251 + G11 14)</span></div>
              <div>탄약: <span className="text-white">{ZEROWEB_COMPILE_REPORT.categoryCounts.ammo}</span></div>
              <div>방어구: <span className="text-white">{ZEROWEB_COMPILE_REPORT.categoryCounts.armor}</span></div>
              <div>가방: <span className="text-white">{ZEROWEB_COMPILE_REPORT.categoryCounts.backpacks}</span></div>
              <div>소모품/의약: <span className="text-white">{ZEROWEB_COMPILE_REPORT.categoryCounts.consumables + ZEROWEB_COMPILE_REPORT.categoryCounts.medications}</span></div>
              <div>바터(잡템): <span className="text-white">{ZEROWEB_COMPILE_REPORT.categoryCounts.barter}</span></div>
              <div>NPC/상인: <span className="text-white">{ZEROWEB_COMPILE_REPORT.categoryCounts.npcs}/{ZEROWEB_COMPILE_REPORT.categoryCounts.traders}</span></div>
            </div>
            <div className="pt-1 text-[10px] text-[#8c9486]">
              * 화이트리스트: 3498157079(오버홀) → 3586179887(ROF) → 3787997812(VSS) → 3771153058(HK G11)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
