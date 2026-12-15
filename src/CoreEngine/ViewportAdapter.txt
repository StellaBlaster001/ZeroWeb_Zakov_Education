// ZERO WEB : ZAKOV — Adaptive PC & Mobile Viewport / Aspect-Ratio Adapter (L1)
// Centralizes device tier classification, safe-area / 100dvh CSS variables,
// and adaptive 2.5D OrthographicCamera frustum sizing across mobile portrait,
// tablet, 16:9 desktop, and 21:9 ultrawide aspect ratios.

import { useEffect, useState } from 'react';

// === Tuning Parameters (인간 개발자 직접 조절 영역) ===
export const VIEWPORT_TUNING = {
  /** 모바일 기기 최대 가로 폭(px). 이 이하일 때 mobile 등급 적용 (기본: 767) */
  mobileMaxWidth: 767,
  /** 태블릿 기기 최대 가로 폭(px). 이 이하일 때 tablet 등급 적용 (기본: 1199) */
  tabletMaxWidth: 1199,
  /** 울트라와이드 판정 최소 화면비 (기본: 2.0) */
  ultrawideMinAspect: 2.0,
  /** 2.5D 직교 카메라 기본 세로 반높이(m). 올리면 전체 시야가 줌아웃됨 (기본: 9.2) */
  baseOrthoHalfHeight: 9.2,
  /** 모바일 세로 화면에서도 보장할 최소 가로 반시야(m). 세로 화면 터널 시야 방지 (기본: 9.2) */
  minHorizontalHalfExtent: 9.2,
  /** 세로 화면 자동 줌아웃 최대 배율. 과도한 축소로 캐릭터가 너무 작아지는 현상 방지 (기본: 2.2) */
  maxPortraitZoomOutFactor: 2.2,
  /** 울트라와이드 최대 허용 카메라 종횡비. 과도한 좌우 시야 이득 방지 (기본: 2.1) */
  maxCameraAspect: 2.1,
  /** UI 반응형 스케일 최소/최대 클램프 */
  minUiScale: 0.85,
  maxUiScale: 1.15,
} as const;

export type DeviceTier = 'mobile' | 'tablet' | 'desktop' | 'ultrawide';
export type ViewportOrientation = 'portrait' | 'landscape';

export interface ViewportMetrics {
  width: number;
  height: number;
  aspectRatio: number;
  orientation: ViewportOrientation;
  tier: DeviceTier;
  isTouch: boolean;
  uiScale: number;
}

export interface AdaptiveOrthoFrustum {
  left: number;
  right: number;
  top: number;
  bottom: number;
  effectiveD: number;
  aspect: number;
}

/** Classifies a viewport into device tier, orientation, and UI scale safely. */
export function classifyViewport(width: number, height: number, isTouch = false): ViewportMetrics {
  const safeW = Math.max(1, Math.round(Number.isFinite(width) ? width : 1280));
  const safeH = Math.max(1, Math.round(Number.isFinite(height) ? height : 720));
  const aspectRatio = Number((safeW / safeH).toFixed(4));
  const orientation: ViewportOrientation = safeW >= safeH ? 'landscape' : 'portrait';

  let tier: DeviceTier = 'desktop';
  if (safeW <= VIEWPORT_TUNING.mobileMaxWidth) {
    tier = 'mobile';
  } else if (safeW <= VIEWPORT_TUNING.tabletMaxWidth) {
    tier = 'tablet';
  } else if (aspectRatio >= VIEWPORT_TUNING.ultrawideMinAspect) {
    tier = 'ultrawide';
  }

  const rawScale = safeW < 768 ? 0.9 + (safeW / 768) * 0.1 : Math.min(1.15, safeW / 1440);
  const uiScale = Number(
    Math.max(VIEWPORT_TUNING.minUiScale, Math.min(VIEWPORT_TUNING.maxUiScale, rawScale)).toFixed(3)
  );

  return {
    width: safeW,
    height: safeH,
    aspectRatio,
    orientation,
    tier,
    isTouch,
    uiScale,
  };
}

/**
 * Computes aspect-adaptive OrthographicCamera bounds so:
 * - Mobile portrait maintains playable horizontal visibility without cramped tunnel vision.
 * - Ultrawide monitors keep balanced vertical/horizontal world framing.
 */
export function computeAdaptiveOrthoFrustum(
  width: number,
  height: number,
  baseD: number = VIEWPORT_TUNING.baseOrthoHalfHeight
): AdaptiveOrthoFrustum {
  const safeW = Math.max(1, Number.isFinite(width) && width > 0 ? width : 1280);
  const safeH = Math.max(1, Number.isFinite(height) && height > 0 ? height : 720);
  const aspect = safeW / safeH;

  let effectiveD = baseD;
  if (effectiveD * aspect < VIEWPORT_TUNING.minHorizontalHalfExtent) {
    effectiveD = Math.min(
      baseD * VIEWPORT_TUNING.maxPortraitZoomOutFactor,
      VIEWPORT_TUNING.minHorizontalHalfExtent / aspect
    );
  } else if (aspect > VIEWPORT_TUNING.maxCameraAspect) {
    effectiveD = baseD * (VIEWPORT_TUNING.maxCameraAspect / aspect);
  }

  return {
    left: -effectiveD * aspect,
    right: effectiveD * aspect,
    top: effectiveD,
    bottom: -effectiveD,
    effectiveD,
    aspect,
  };
}

/** Applies CSS custom properties & device attributes on document root (SSR/Node safe). */
export function applyViewportCssVars(metrics: ViewportMetrics): void {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const root = document.documentElement;
  root.style.setProperty('--zk-vw', `${metrics.width}px`);
  root.style.setProperty('--zk-vh', `${metrics.height}px`);
  root.style.setProperty('--zk-aspect', String(metrics.aspectRatio));
  root.style.setProperty('--zk-ui-scale', String(metrics.uiScale));
  root.setAttribute('data-device-tier', metrics.tier);
  root.setAttribute('data-orientation', metrics.orientation);
  root.setAttribute('data-touch', metrics.isTouch ? 'true' : 'false');
}

function readWindowViewport(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return classifyViewport(1280, 720, false);
  }
  const w = window.visualViewport?.width ?? window.innerWidth;
  const h = window.visualViewport?.height ?? window.innerHeight;
  const isTouch =
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
    'ontouchstart' in window ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
  return classifyViewport(w, h, Boolean(isTouch));
}

/** Reactive hook tracking viewport dimensions, device tier, orientation, and touch capability. */
export function useViewportMetrics(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(() => readWindowViewport());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => {
      const next = readWindowViewport();
      applyViewportCssVars(next);
      setMetrics((prev) =>
        prev.width === next.width &&
        prev.height === next.height &&
        prev.tier === next.tier &&
        prev.isTouch === next.isTouch
          ? prev
          : next
      );
    };

    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', sync);

    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      vv?.removeEventListener('resize', sync);
    };
  }, []);

  return metrics;
}
