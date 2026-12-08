// ZERO WEB : ZAKOV - ExportReady procedural low-poly prefabs + GPU instancer
// Each prefab is a list of parts (geometry + base colour + local matrix). The map builder
// registers instances, and PrefabInstancer turns them into InstancedMesh batches.
// Swapping: register a GLB in manifest.ts -> the instancer replaces the procedural batch.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toon, toToon } from './Materials';
import { ASSET_OVERRIDES } from './manifest';

export interface PrefabPart {
  geo: THREE.BufferGeometry;
  color: string;
  local: THREE.Matrix4;
  tint?: boolean; // multiply with per-instance tint colour
  shadow?: boolean;
}

export interface PrefabDef {
  id: string;
  parts: PrefabPart[];
}

const m4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

const P = (geo: THREE.BufferGeometry, color: string, local = m4(), tint = false, shadow = true): PrefabPart => ({ geo, color, local, tint, shadow });

function buildPrefabs(): Record<string, PrefabDef> {
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const list: PrefabDef[] = [
    { id: 'tree_pine', parts: [
      P(new THREE.CylinderGeometry(0.12, 0.2, 1.3, 6), '#5a4030', m4(0, 0.65)),
      P(new THREE.ConeGeometry(1.35, 2.3, 7), '#2f5a32', m4(0, 2.0), true),
      P(new THREE.ConeGeometry(0.95, 1.9, 7), '#3a6a3a', m4(0, 3.15), true),
    ] },
    { id: 'tree_birch', parts: [
      P(new THREE.CylinderGeometry(0.1, 0.14, 2.3, 6), '#d8d4c8', m4(0, 1.15)),
      P(new THREE.IcosahedronGeometry(1.15, 0), '#7a9a3a', m4(0, 2.9, 0, 0, 0, 0, 1, 1.3, 1), true),
    ] },
    { id: 'tree_dead', parts: [
      P(new THREE.CylinderGeometry(0.08, 0.17, 2.8, 5), '#4a3e34', m4(0, 1.4)),
      P(new THREE.CylinderGeometry(0.04, 0.07, 1.2, 4), '#4a3e34', m4(0.35, 2.0, 0, 0, 0, -0.8)),
      P(new THREE.CylinderGeometry(0.04, 0.06, 1.0, 4), '#4a3e34', m4(-0.3, 2.4, 0.1, 0.3, 0, 0.9)),
    ] },
    { id: 'bush', parts: [P(new THREE.IcosahedronGeometry(0.75, 0), '#3f6233', m4(0, 0.35, 0, 0, 0, 0, 1, 0.6, 1), true, false)] },
    { id: 'rock', parts: [P(new THREE.DodecahedronGeometry(0.85, 0), '#7a7870', m4(0, 0.35, 0, 0, 0, 0, 1.2, 0.75, 1), true)] },
    { id: 'box', parts: [P(unitBox, '#ffffff', m4(), true)] },
    { id: 'crate', parts: [
      P(new THREE.BoxGeometry(0.9, 0.7, 0.62), '#8a6a3e', m4(0, 0.35), true),
      P(new THREE.BoxGeometry(0.94, 0.08, 0.66), '#5e4628', m4(0, 0.66)),
    ] },
    { id: 'barrel', parts: [P(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 10), '#5a6a4a', m4(0, 0.475), true)] },
    { id: 'car', parts: [
      P(new THREE.BoxGeometry(1.8, 0.62, 3.9), '#7a4a30', m4(0, 0.58), true),
      P(new THREE.BoxGeometry(1.6, 0.55, 1.9), '#5a3a28', m4(0, 1.15, -0.2), true),
      P(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 8), '#222222', m4(0.86, 0.34, 1.25, 0, 0, Math.PI / 2)),
      P(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 8), '#222222', m4(-0.86, 0.34, 1.25, 0, 0, Math.PI / 2)),
      P(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 8), '#222222', m4(0.86, 0.34, -1.25, 0, 0, Math.PI / 2)),
      P(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 8), '#222222', m4(-0.86, 0.34, -1.25, 0, 0, Math.PI / 2)),
    ] },
    { id: 'fence', parts: [P(new THREE.BoxGeometry(1, 0.95, 0.08).translate(0, 0.475, 0), '#6a5a44', m4(), true)] },
    { id: 'pole', parts: [P(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6), '#555555', m4(0, 2.1))] },
    { id: 'tank', parts: [
      P(new THREE.CylinderGeometry(2.5, 2.5, 4.2, 16), '#8a8a80', m4(0, 2.1), true),
      P(new THREE.CylinderGeometry(2.6, 2.6, 0.22, 16), '#5e5e58', m4(0, 4.25)),
    ] },
    { id: 'tower', parts: [
      P(new THREE.CylinderGeometry(0.07, 0.1, 15, 4), '#8a3a2a', m4(0.9, 7.3, 0.9, -0.1, 0, 0.1)),
      P(new THREE.CylinderGeometry(0.07, 0.1, 15, 4), '#8a3a2a', m4(-0.9, 7.3, 0.9, -0.1, 0, -0.1)),
      P(new THREE.CylinderGeometry(0.07, 0.1, 15, 4), '#d8d0c0', m4(0.9, 7.3, -0.9, 0.1, 0, 0.1)),
      P(new THREE.CylinderGeometry(0.07, 0.1, 15, 4), '#d8d0c0', m4(-0.9, 7.3, -0.9, 0.1, 0, -0.1)),
      P(new THREE.BoxGeometry(2.6, 0.12, 2.6), '#666666', m4(0, 5)),
      P(new THREE.BoxGeometry(1.6, 0.12, 1.6), '#666666', m4(0, 10)),
      P(new THREE.CylinderGeometry(0.05, 0.05, 3, 4), '#aaaaaa', m4(0, 16)),
    ] },
    { id: 'tent', parts: [P(new THREE.ConeGeometry(1.7, 1.9, 4), '#5a6a3a', m4(0, 0.95, 0, 0, Math.PI / 4), true)] },
    { id: 'sandbag', parts: [P(new THREE.BoxGeometry(1.6, 0.62, 0.62), '#8a7a5a', m4(0, 0.31), true)] },
    { id: 'shelf', parts: [
      P(new THREE.BoxGeometry(1.8, 1.5, 0.5), '#5a4a3a', m4(0, 0.75), true),
      P(new THREE.BoxGeometry(1.7, 0.05, 0.45), '#3a3028', m4(0, 0.8, 0.03)),
    ] },
    { id: 'table', parts: [P(new THREE.BoxGeometry(1.3, 0.75, 0.85), '#6a5038', m4(0, 0.375), true)] },
    { id: 'logs', parts: [
      P(new THREE.CylinderGeometry(0.3, 0.3, 4, 8), '#7a5a38', m4(0, 0.3, -0.35, 0, 0, Math.PI / 2)),
      P(new THREE.CylinderGeometry(0.3, 0.3, 4, 8), '#7a5a38', m4(0, 0.3, 0.35, 0, 0, Math.PI / 2)),
      P(new THREE.CylinderGeometry(0.3, 0.3, 4, 8), '#8a6a44', m4(0, 0.82, 0, 0, 0, Math.PI / 2)),
    ] },
    { id: 'container', parts: [P(new THREE.BoxGeometry(2.4, 2.5, 6).translate(0, 1.25, 0), '#8a3a2a', m4(), true)] },
  ];
  return Object.fromEntries(list.map((p) => [p.id, p]));
}

let PREFABS: Record<string, PrefabDef> | null = null;
export function getPrefab(id: string): PrefabDef {
  if (!PREFABS) PREFABS = buildPrefabs();
  return PREFABS[id] ?? PREFABS.box; // Code-First fallback: unknown prefab -> unit box
}
export const PREFAB_IDS = ['tree_pine', 'tree_birch', 'tree_dead', 'bush', 'rock', 'box', 'crate', 'barrel', 'car', 'fence', 'pole', 'tank', 'tower', 'tent', 'sandbag', 'shelf', 'table', 'logs', 'container'];

/** Builds a free-standing (non instanced) prefab, used for dynamic props like floating cars. */
export function buildPrefabMesh(id: string, tint?: string): THREE.Group {
  const g = new THREE.Group();
  for (const part of getPrefab(id).parts) {
    const color = part.tint && tint ? new THREE.Color(part.color).multiply(new THREE.Color(tint)).getStyle() : part.color;
    const mesh = new THREE.Mesh(part.geo, toon(color));
    mesh.applyMatrix4(part.local);
    mesh.castShadow = !!part.shadow;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

interface Inst {
  m: THREE.Matrix4;
  c: THREE.Color;
}

export class PrefabInstancer {
  private entries = new Map<string, Inst[]>();
  private tmp = new THREE.Matrix4();

  add(id: string, x: number, y: number, z: number, rotY = 0, sx = 1, sy = 1, sz = 1, tint?: string): void {
    const arr = this.entries.get(id) ?? [];
    arr.push({ m: m4(x, y, z, 0, rotY, 0, sx, sy, sz), c: new THREE.Color(tint ?? '#ffffff') });
    this.entries.set(id, arr);
  }

  count(): number {
    let n = 0;
    this.entries.forEach((v) => (n += v.length));
    return n;
  }

  build(): THREE.Group {
    const root = new THREE.Group();
    root.name = 'prefab-instances';
    this.entries.forEach((insts, id) => {
      const batch = new THREE.Group();
      batch.name = `prefab:${id}`;
      for (const part of getPrefab(id).parts) {
        const mesh = new THREE.InstancedMesh(part.geo, toon(part.color), insts.length);
        insts.forEach((inst, i) => {
          this.tmp.multiplyMatrices(inst.m, part.local);
          mesh.setMatrixAt(i, this.tmp);
          mesh.setColorAt(i, part.tint ? inst.c : new THREE.Color('#ffffff'));
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.castShadow = !!part.shadow;
        mesh.receiveShadow = true;
        mesh.computeBoundingSphere();
        mesh.frustumCulled = false;
        batch.add(mesh);
      }
      root.add(batch);
      const url = ASSET_OVERRIDES.prefabs[id];
      if (url) this.swapWithGlb(batch, url, insts);
    });
    return root;
  }

  private swapWithGlb(batch: THREE.Group, url: string, insts: Inst[]): void {
    new GLTFLoader().load(
      url,
      (gltf) => {
        const meshes: THREE.Mesh[] = [];
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
        });
        if (!meshes.length) return;
        batch.clear();
        for (const src of meshes) {
          const mat = toToon(Array.isArray(src.material) ? src.material[0] : src.material);
          const im = new THREE.InstancedMesh(src.geometry, mat, insts.length);
          insts.forEach((inst, i) => {
            this.tmp.multiplyMatrices(inst.m, src.matrixWorld);
            im.setMatrixAt(i, this.tmp);
          });
          im.castShadow = true;
          im.receiveShadow = true;
          im.frustumCulled = false;
          batch.add(im);
        }
      },
      undefined,
      () => console.warn(`[ExportReady] GLB override failed, keeping procedural prefab: ${url}`),
    );
  }
}
