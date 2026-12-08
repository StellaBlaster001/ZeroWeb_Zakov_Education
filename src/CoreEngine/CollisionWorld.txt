// ZERO WEB : ZAKOV - 2D collision world on the XZ ground plane
// Lightweight AABB / circle physics with a uniform spatial hash. Used for movement,
// bullet ray casting, line-of-sight and FoV shadow segments.

export interface Obstacle {
  id: number;
  type: 'box' | 'circle';
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  cx: number;
  cz: number;
  r: number; // circles only
  height: number;
  sight: boolean; // blocks line of sight
  bullets: number; // 0..1 chance to stop a bullet
}

export interface RayHit {
  t: number; // 0..1 along the segment
  x: number;
  z: number;
  obstacle: Obstacle;
}

const CELL = 4;

export class CollisionWorld {
  readonly obstacles: Obstacle[] = [];
  private grid = new Map<number, number[]>();
  private stamp = 0;
  private marks: number[] = [];
  constructor(public readonly size: number) {}

  private key(cx: number, cz: number) {
    return cz * 4096 + cx;
  }

  private insert(o: Obstacle) {
    const x0 = Math.floor(o.minX / CELL), x1 = Math.floor(o.maxX / CELL);
    const z0 = Math.floor(o.minZ / CELL), z1 = Math.floor(o.maxZ / CELL);
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) {
        const k = this.key(x, z);
        const arr = this.grid.get(k);
        if (arr) arr.push(o.id);
        else this.grid.set(k, [o.id]);
      }
    this.marks.push(0);
  }

  addBox(minX: number, minZ: number, maxX: number, maxZ: number, height = 2.5, sight = true, bullets = 1): Obstacle {
    const o: Obstacle = { id: this.obstacles.length, type: 'box', minX, minZ, maxX, maxZ, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, r: 0, height, sight, bullets };
    this.obstacles.push(o);
    this.insert(o);
    return o;
  }

  addCircle(cx: number, cz: number, r: number, height = 3, sight = true, bullets = 1): Obstacle {
    const o: Obstacle = { id: this.obstacles.length, type: 'circle', minX: cx - r, minZ: cz - r, maxX: cx + r, maxZ: cz + r, cx, cz, r, height, sight, bullets };
    this.obstacles.push(o);
    this.insert(o);
    return o;
  }

  query(minX: number, minZ: number, maxX: number, maxZ: number, cb: (o: Obstacle) => void): void {
    this.stamp++;
    const x0 = Math.floor(minX / CELL), x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL), z1 = Math.floor(maxZ / CELL);
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) {
        const arr = this.grid.get(this.key(x, z));
        if (!arr) continue;
        for (const id of arr) {
          if (this.marks[id] === this.stamp) continue;
          this.marks[id] = this.stamp;
          cb(this.obstacles[id]);
        }
      }
  }

  /** Pushes a circle out of all overlapping obstacles. Mutates and returns pos. */
  resolveCircle(pos: { x: number; z: number }, r: number): { x: number; z: number } {
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      this.query(pos.x - r, pos.z - r, pos.x + r, pos.z + r, (o) => {
        if (o.type === 'box') {
          const nx = Math.max(o.minX, Math.min(pos.x, o.maxX));
          const nz = Math.max(o.minZ, Math.min(pos.z, o.maxZ));
          const dx = pos.x - nx, dz = pos.z - nz;
          const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 > 1e-8) {
              const d = Math.sqrt(d2);
              pos.x = nx + (dx / d) * r;
              pos.z = nz + (dz / d) * r;
            } else {
              // centre inside the box: push out along the shallowest axis
              const pl = pos.x - o.minX, pr = o.maxX - pos.x, pt = pos.z - o.minZ, pb = o.maxZ - pos.z;
              const m = Math.min(pl, pr, pt, pb);
              if (m === pl) pos.x = o.minX - r;
              else if (m === pr) pos.x = o.maxX + r;
              else if (m === pt) pos.z = o.minZ - r;
              else pos.z = o.maxZ + r;
            }
            moved = true;
          }
        } else {
          const dx = pos.x - o.cx, dz = pos.z - o.cz;
          const rr = r + o.r;
          const d2 = dx * dx + dz * dz;
          if (d2 < rr * rr) {
            const d = Math.sqrt(d2) || 1e-4;
            pos.x = o.cx + (dx / d) * rr;
            pos.z = o.cz + (dz / d) * rr;
            moved = true;
          }
        }
      });
      if (!moved) break;
    }
    pos.x = Math.max(r, Math.min(this.size - r, pos.x));
    pos.z = Math.max(r, Math.min(this.size - r, pos.z));
    return pos;
  }

  isFree(x: number, z: number, r: number): boolean {
    if (x < r || z < r || x > this.size - r || z > this.size - r) return false;
    let free = true;
    this.query(x - r, z - r, x + r, z + r, (o) => {
      if (!free) return;
      if (o.type === 'box') {
        const nx = Math.max(o.minX, Math.min(x, o.maxX));
        const nz = Math.max(o.minZ, Math.min(z, o.maxZ));
        if ((x - nx) ** 2 + (z - nz) ** 2 < r * r) free = false;
      } else if ((x - o.cx) ** 2 + (z - o.cz) ** 2 < (r + o.r) ** 2) free = false;
    });
    return free;
  }

  /** Nearest obstacle hit along segment. filter decides which obstacles count. */
  raycast(x0: number, z0: number, x1: number, z1: number, filter: (o: Obstacle) => boolean): RayHit | null {
    let best: RayHit | null = null;
    const dx = x1 - x0, dz = z1 - z0;
    this.query(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), (o) => {
      if (!filter(o)) return;
      const t = o.type === 'box' ? segBox(x0, z0, dx, dz, o) : segCircle(x0, z0, dx, dz, o);
      if (t !== null && (!best || t < best.t)) best = { t, x: x0 + dx * t, z: z0 + dz * t, obstacle: o };
    });
    return best;
  }

  lineOfSight(x0: number, z0: number, x1: number, z1: number): boolean {
    return this.raycast(x0, z0, x1, z1, (o) => o.sight) === null;
  }

  /** Shadow-casting segments around a point (for the FoV visibility polygon). */
  sightSegments(x: number, z: number, range: number, out: number[]): number[] {
    out.length = 0;
    this.query(x - range, z - range, x + range, z + range, (o) => {
      if (!o.sight) return;
      if (o.type === 'box') {
        out.push(o.minX, o.minZ, o.maxX, o.minZ, o.maxX, o.minZ, o.maxX, o.maxZ, o.maxX, o.maxZ, o.minX, o.maxZ, o.minX, o.maxZ, o.minX, o.minZ);
      } else {
        // diamond approximation facing the viewer is enough for small trunks
        const r = o.r;
        out.push(o.cx - r, o.cz, o.cx, o.cz - r, o.cx, o.cz - r, o.cx + r, o.cz, o.cx + r, o.cz, o.cx, o.cz + r, o.cx, o.cz + r, o.cx - r, o.cz);
      }
    });
    return out;
  }
}

function segBox(x0: number, z0: number, dx: number, dz: number, o: Obstacle): number | null {
  let tmin = 0, tmax = 1;
  if (Math.abs(dx) < 1e-9) {
    if (x0 < o.minX || x0 > o.maxX) return null;
  } else {
    let t1 = (o.minX - x0) / dx, t2 = (o.maxX - x0) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  if (Math.abs(dz) < 1e-9) {
    if (z0 < o.minZ || z0 > o.maxZ) return null;
  } else {
    let t1 = (o.minZ - z0) / dz, t2 = (o.maxZ - z0) / dz;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  return tmin;
}

function segCircle(x0: number, z0: number, dx: number, dz: number, o: Obstacle): number | null {
  const fx = x0 - o.cx, fz = z0 - o.cz;
  const a = dx * dx + dz * dz;
  if (a < 1e-12) return null;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - o.r * o.r;
  if (c < 0) return 0;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : null;
}

/** Ray (origin + dir) vs segment intersection distance, or Infinity. Used by FoV. */
export function raySegment(ox: number, oz: number, dx: number, dz: number, ax: number, az: number, bx: number, bz: number): number {
  const sx = bx - ax, sz = bz - az;
  const den = dx * sz - dz * sx;
  if (Math.abs(den) < 1e-9) return Infinity;
  const t = ((ax - ox) * sz - (az - oz) * sx) / den;
  const u = ((ax - ox) * dz - (az - oz) * dx) / den;
  return t >= 0 && u >= 0 && u <= 1 ? t : Infinity;
}
