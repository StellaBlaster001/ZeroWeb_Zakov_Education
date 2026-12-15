// ZERO WEB : ZAKOV — Adaptive PC & Mobile Viewport / Aspect-Ratio Unit Tests
import { describe, expect, it } from 'vitest';
import {
  VIEWPORT_TUNING,
  applyViewportCssVars,
  classifyViewport,
  computeAdaptiveOrthoFrustum,
} from '../src/CoreEngine/ViewportAdapter';

describe('Viewport & Aspect-Ratio Adapter (PC & Mobile)', () => {
  it('classifies mobile portrait, mobile landscape, tablet, desktop, and ultrawide accurately', () => {
    const mobilePort = classifyViewport(390, 844, true);
    expect(mobilePort.tier).toBe('mobile');
    expect(mobilePort.orientation).toBe('portrait');
    expect(mobilePort.isTouch).toBe(true);
    expect(mobilePort.uiScale).toBeGreaterThanOrEqual(VIEWPORT_TUNING.minUiScale);

    const mobileLand = classifyViewport(844, 390, true);
    expect(mobileLand.tier).toBe('tablet'); // width 844 falls into tablet/compact landscape tier
    expect(mobileLand.orientation).toBe('landscape');

    const tabletPort = classifyViewport(768, 1024, true);
    expect(tabletPort.tier).toBe('tablet');
    expect(tabletPort.orientation).toBe('portrait');

    const desktop = classifyViewport(1920, 1080, false);
    expect(desktop.tier).toBe('desktop');
    expect(desktop.orientation).toBe('landscape');
    expect(desktop.aspectRatio).toBeCloseTo(16 / 9, 2);

    const ultrawide = classifyViewport(2560, 1080, false);
    expect(ultrawide.tier).toBe('ultrawide');
    expect(ultrawide.aspectRatio).toBeGreaterThan(2.0);
  });

  it('guarantees minimum horizontal field of view on mobile portrait and prevents ultrawide over-stretch', () => {
    const pc = computeAdaptiveOrthoFrustum(1920, 1080);
    expect(pc.effectiveD).toBe(VIEWPORT_TUNING.baseOrthoHalfHeight);
    expect(pc.right - pc.left).toBeGreaterThan(30);

    // Mobile portrait (390x844, aspect ~0.462): expands effectiveD so horizontal half-extent stays >= minHorizontalHalfExtent
    const mobile = computeAdaptiveOrthoFrustum(390, 844);
    expect(mobile.effectiveD).toBeGreaterThan(VIEWPORT_TUNING.baseOrthoHalfHeight);
    expect(mobile.right).toBeGreaterThanOrEqual(VIEWPORT_TUNING.minHorizontalHalfExtent - 0.01);

    // Ultrawide (3440x1440, aspect ~2.388): caps horizontal advantage via maxCameraAspect
    const ultrawide = computeAdaptiveOrthoFrustum(3440, 1440);
    expect(ultrawide.right).toBeCloseTo(
      VIEWPORT_TUNING.baseOrthoHalfHeight * VIEWPORT_TUNING.maxCameraAspect,
      2
    );

    // Defensive zero / invalid dimensions never yield NaN or Infinity
    const safeZero = computeAdaptiveOrthoFrustum(0, 0);
    expect(Number.isFinite(safeZero.left)).toBe(true);
    expect(Number.isFinite(safeZero.top)).toBe(true);
  });

  it('safely executes applyViewportCssVars in Node/Vitest without throwing', () => {
    const m = classifyViewport(390, 844, true);
    expect(() => applyViewportCssVars(m)).not.toThrow();
  });
});
