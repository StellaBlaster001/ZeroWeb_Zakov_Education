// ZERO WEB : ZAKOV - ExportReady cel-shading material factory
// Uses only built-in three.js materials (MeshToonMaterial / MeshBasicMaterial) so the
// look survives any asset swap. A single global "world shader hook" (registered by the
// FoV system) is applied to every material created here, including swapped GLB ones.
import * as THREE from 'three';

let gradientTex: THREE.DataTexture | null = null;
export function toonGradient(): THREE.DataTexture {
  if (gradientTex) return gradientTex;
  const tones = [70, 140, 205, 255];
  const data = new Uint8Array(tones.length * 4);
  tones.forEach((t, i) => data.set([t, t, t, 255], i * 4));
  gradientTex = new THREE.DataTexture(data, tones.length, 1, THREE.RGBAFormat);
  gradientTex.minFilter = THREE.NearestFilter;
  gradientTex.magFilter = THREE.NearestFilter;
  gradientTex.generateMipmaps = false;
  gradientTex.needsUpdate = true;
  return gradientTex;
}

type Hook = (m: THREE.Material) => void;
const created: THREE.Material[] = [];
let worldHook: Hook | null = null;

function track<T extends THREE.Material>(m: T): T {
  created.push(m);
  if (worldHook) worldHook(m);
  return m;
}

/** Registers the world shader hook and applies it retroactively to all existing materials. */
export function registerMaterialHook(fn: Hook): void {
  worldHook = fn;
  for (const m of created) fn(m);
}

export function clearMaterialCache(): void {
  for (const m of created) m.dispose();
  created.length = 0;
  cache.clear();
}

export interface ToonOpts {
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  map?: THREE.Texture | null;
  side?: THREE.Side;
  noFog?: boolean;
}

const cache = new Map<string, THREE.MeshToonMaterial>();

export function toon(color: string | number, opts: ToonOpts = {}): THREE.MeshToonMaterial {
  const key = `${color}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? ''}|${opts.transparent ?? ''}|${opts.opacity ?? ''}|${opts.map?.uuid ?? ''}|${opts.side ?? ''}|${opts.noFog ?? ''}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const m = new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap: toonGradient(),
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    map: opts.map ?? null,
    side: opts.side ?? THREE.FrontSide,
  });
  if (opts.emissive) {
    m.emissive = new THREE.Color(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 1;
  }
  if (opts.noFog) m.userData.noFog = true;
  cache.set(key, m);
  return track(m);
}

/** Converts any imported material (PBR, Lambert, unlit...) into a cel-shaded equivalent. */
export function toToon(src: THREE.Material): THREE.MeshToonMaterial {
  const s = src as THREE.MeshStandardMaterial;
  const m = new THREE.MeshToonMaterial({
    color: s.color ? s.color.clone() : new THREE.Color('#ffffff'),
    map: s.map ?? null,
    gradientMap: toonGradient(),
    transparent: s.transparent,
    opacity: s.opacity,
    alphaTest: s.alphaTest,
    side: s.side,
  });
  if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
  if (s.emissive) {
    m.emissive = s.emissive.clone();
    m.emissiveMap = s.emissiveMap ?? null;
  }
  return track(m);
}

export function basic(color: string | number, opts: { transparent?: boolean; opacity?: number; additive?: boolean; depthWrite?: boolean } = {}): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: opts.depthWrite ?? true,
  });
  return m;
}
