// ZERO WEB : ZAKOV - Field of View (FoV) & Fog of War System
// Features:
// 1. 360-degree close-proximity detection radius (~4.5m)
// 2. Aim-directed cone FoV (~90 deg, extended during ADS)
// 3. 2D raymarching against CollisionWorld obstacles for dynamic shadow casting
// 4. Fog-of-war dynamic canvas texture for 2.5D world masking & entity visibility culling

import { CollisionWorld, raySegment } from './CollisionWorld';

export interface FoVConfig {
  closeRadius: number;      // 360-degree awareness radius (units)
  viewDistance: number;     // Cone reach in hip fire
  adsViewDistance: number;  // Cone reach in ADS
  coneAngle: number;        // Total cone angle in radians (~85 deg)
  adsConeAngle: number;     // Narrower, farther cone in ADS (~65 deg)
  rayCount: number;         // Resolution of the cone raycasting (e.g. 120 rays)
}

export const DEFAULT_FOV_CONFIG: FoVConfig = {
  closeRadius: 4.5,
  viewDistance: 26,
  adsViewDistance: 38,
  coneAngle: (85 * Math.PI) / 180,
  adsConeAngle: (65 * Math.PI) / 180,
  rayCount: 128,
};

export class FoVSystem {
  readonly config: FoVConfig;
  readonly fovCanvas: HTMLCanvasElement;
  readonly fovCtx: CanvasRenderingContext2D;
  private segBuffer: number[] = [];

  constructor(cfg: Partial<FoVConfig> = {}) {
    this.config = { ...DEFAULT_FOV_CONFIG, ...cfg };
    this.fovCanvas = document.createElement('canvas');
    this.fovCanvas.width = 512;
    this.fovCanvas.height = 512;
    const ctx = this.fovCanvas.getContext('2d');
    if (!ctx) throw new Error('[FoVSystem] Failed to obtain 2D canvas context');
    this.fovCtx = ctx;
  }

  /**
   * Fast visibility check for an entity (NPC, loot item, container, anomaly)
   * Returns true if the entity is within either:
   * 1) 360-degree close awareness radius (with unblocked line-of-sight)
   * 2) Player's view cone (with unblocked line-of-sight)
   */
  isEntityVisible(
    playerX: number,
    playerZ: number,
    lookAngle: number,
    targetX: number,
    targetZ: number,
    isAds: boolean,
    world: CollisionWorld
  ): boolean {
    const dx = targetX - playerX;
    const dz = targetZ - playerZ;
    const distSq = dx * dx + dz * dz;

    // 1. Close radius check
    const closeR = this.config.closeRadius;
    if (distSq <= closeR * closeR) {
      return world.lineOfSight(playerX, playerZ, targetX, targetZ);
    }

    // 2. View distance check
    const maxDist = isAds ? this.config.adsViewDistance : this.config.viewDistance;
    if (distSq > maxDist * maxDist) {
      return false;
    }

    // 3. Cone angle check
    const angleToTarget = Math.atan2(dz, dx);
    let diff = angleToTarget - lookAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const halfCone = (isAds ? this.config.adsConeAngle : this.config.coneAngle) * 0.5;
    if (Math.abs(diff) > halfCone) {
      return false;
    }

    // 4. Line of sight check
    return world.lineOfSight(playerX, playerZ, targetX, targetZ);
  }

  /**
   * Generates a visibility polygon (points in world space) for current player position and look angle.
   * Can be used to draw the dynamic fog-of-war mask or debug mesh.
   */
  computeVisibilityPolygon(
    playerX: number,
    playerZ: number,
    lookAngle: number,
    isAds: boolean,
    world: CollisionWorld
  ): { x: number; z: number }[] {
    const maxRange = isAds ? this.config.adsViewDistance : this.config.viewDistance;
    const halfCone = (isAds ? this.config.adsConeAngle : this.config.coneAngle) * 0.5;
    const segs = world.sightSegments(playerX, playerZ, maxRange + 2, this.segBuffer);

    const rayCount = this.config.rayCount;

    // 1. First sweep the 360 close circle
    const closeRayCount = 36;
    const closeR = this.config.closeRadius;
    const closePoints: { x: number; z: number }[] = [];
    for (let i = 0; i < closeRayCount; i++) {
      const a = (i / closeRayCount) * Math.PI * 2;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      let hitDist = closeR;

      for (let s = 0; s < segs.length; s += 4) {
        const d = raySegment(playerX, playerZ, dx, dz, segs[s], segs[s + 1], segs[s + 2], segs[s + 3]);
        if (d < hitDist) hitDist = d;
      }
      closePoints.push({ x: playerX + dx * hitDist, z: playerZ + dz * hitDist });
    }

    // 2. Cone sweep
    const startAngle = lookAngle - halfCone;
    const endAngle = lookAngle + halfCone;
    const conePoints: { x: number; z: number }[] = [{ x: playerX, z: playerZ }];

    for (let i = 0; i <= rayCount; i++) {
      const a = startAngle + ((endAngle - startAngle) * i) / rayCount;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      let hitDist = maxRange;

      for (let s = 0; s < segs.length; s += 4) {
        const d = raySegment(playerX, playerZ, dx, dz, segs[s], segs[s + 1], segs[s + 2], segs[s + 3]);
        if (d < hitDist) hitDist = d;
      }
      conePoints.push({ x: playerX + dx * hitDist, z: playerZ + dz * hitDist });
    }

    return [...closePoints, ...conePoints];
  }

  /**
   * Render the FoV mask into the 2D canvas texture for screen-space / world overlay.
   * Centre of canvas corresponds to player position, bounds = [player - range, player + range].
   */
  updateCanvasMask(
    playerX: number,
    playerZ: number,
    lookAngle: number,
    isAds: boolean,
    world: CollisionWorld,
    fogAlpha = 0.55
  ): void {
    const ctx = this.fovCtx;
    const w = this.fovCanvas.width;
    const h = this.fovCanvas.height;
    const maxRange = (isAds ? this.config.adsViewDistance : this.config.viewDistance) * 1.1;

    ctx.clearRect(0, 0, w, h);

    // Dynamic Fog Density (day is subtle vignette, night is pitch black)
    ctx.fillStyle = `rgba(0, 0, 0, ${fogAlpha})`;
    ctx.fillRect(0, 0, w, h);

    // Coordinate mapping helper
    const toCanvasX = (worldX: number) => ((worldX - playerX) / (maxRange * 2) + 0.5) * w;
    const toCanvasY = (worldZ: number) => ((worldZ - playerZ) / (maxRange * 2) + 0.5) * h;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';

    const segs = world.sightSegments(playerX, playerZ, maxRange + 2, this.segBuffer);

    // 1. Draw 360-degree close awareness circle
    const closeR = this.config.closeRadius;
    ctx.beginPath();
    const closeSteps = 48;
    for (let i = 0; i <= closeSteps; i++) {
      const a = (i / closeSteps) * Math.PI * 2;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      let hitDist = closeR;
      for (let s = 0; s < segs.length; s += 4) {
        const d = raySegment(playerX, playerZ, dx, dz, segs[s], segs[s + 1], segs[s + 2], segs[s + 3]);
        if (d < hitDist) hitDist = d;
      }
      const cx = toCanvasX(playerX + dx * hitDist);
      const cy = toCanvasY(playerZ + dz * hitDist);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.closePath();
    ctx.fill();

    // 2. Draw view cone
    const halfCone = (isAds ? this.config.adsConeAngle : this.config.coneAngle) * 0.5;
    const startAngle = lookAngle - halfCone;
    const endAngle = lookAngle + halfCone;
    const rayCount = this.config.rayCount;
    const coneRange = isAds ? this.config.adsViewDistance : this.config.viewDistance;

    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.5);
    for (let i = 0; i <= rayCount; i++) {
      const a = startAngle + ((endAngle - startAngle) * i) / rayCount;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      let hitDist = coneRange;
      for (let s = 0; s < segs.length; s += 4) {
        const d = raySegment(playerX, playerZ, dx, dz, segs[s], segs[s + 1], segs[s + 2], segs[s + 3]);
        if (d < hitDist) hitDist = d;
      }
      const cx = toCanvasX(playerX + dx * hitDist);
      const cy = toCanvasY(playerZ + dz * hitDist);
      ctx.lineTo(cx, cy);
    }
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}
