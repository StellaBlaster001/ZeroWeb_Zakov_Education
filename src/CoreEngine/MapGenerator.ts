// ZERO WEB : ZAKOV - Procedural Map Generator (5 Regions)
// Combines:
// 1. Fixed landmark POI chunks + randomized outer tiles
// 2. CollisionWorld obstacle registration (walls, buildings, rocks, trees)
// 3. PrefabInstancer 3D prop population
// 4. Extraction point placement with beacons
// 5. Radiation zones, floating anomaly cars & electric plasma anomaly spheres
// 6. Loot containers & NPC spawn points (Boss, squads, mutants)

import * as THREE from 'three';
import { getMap, type MapDef, type PoiType, type TileType } from '../Data/maps';
import { CollisionWorld } from './CollisionWorld';
import { PrefabInstancer, buildPrefabMesh } from '../ExportReady/Prefabs';
import { createAnomalyMaterial, createRadFogMaterial, createBeamMaterial } from '../ExportReady/Shaders';
import { Rng } from './Rng';
import type { FactionId } from './Types';

export interface ExtractionPoint {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
}

export interface AnomalyZone {
  x: number;
  z: number;
  type: 'electric' | 'radiation';
  radius: number;
  damage: number;
}

export interface LootContainer {
  id: string;
  name: string;
  x: number;
  z: number;
  tier: number;
  searched: boolean;
  lootItems: { id: string; count: number }[];
}

export interface NpcSpawnPoint {
  archetypeId: string;
  faction: FactionId;
  x: number;
  z: number;
  isBoss?: boolean;
}

export interface GeneratedMap {
  def: MapDef;
  size: number;
  groundMesh: THREE.Mesh;
  propsGroup: THREE.Group;
  anomaliesGroup: THREE.Group;
  collisionWorld: CollisionWorld;
  playerSpawn: { x: number; z: number };
  extractions: ExtractionPoint[];
  anomalyZones: AnomalyZone[];
  containers: LootContainer[];
  npcSpawns: NpcSpawnPoint[];
  update: (delta: number) => void;
  dispose: () => void;
}

export function generateWorldMap(mapId: string, seed: number): GeneratedMap {
  const mapDef = getMap(mapId);
  const rng = new Rng(seed);
  const chunkSize = mapDef.chunkSize;
  const chunksCount = mapDef.chunks;
  const worldSize = chunkSize * chunksCount;

  const collisionWorld = new CollisionWorld(worldSize);
  const instancer = new PrefabInstancer();
  const propsGroup = new THREE.Group();
  propsGroup.name = 'map-props';

  const anomaliesGroup = new THREE.Group();
  anomaliesGroup.name = 'map-anomalies';

  const extractions: ExtractionPoint[] = [];
  const anomalyZones: AnomalyZone[] = [];
  const containers: LootContainer[] = [];
  const npcSpawns: NpcSpawnPoint[] = [];

  // ------------------------------------------------ 1. Ground Mesh
  const groundGeo = new THREE.PlaneGeometry(worldSize, worldSize, chunksCount * 4, chunksCount * 4);
  groundGeo.rotateX(-Math.PI / 2);
  groundGeo.translate(worldSize / 2, 0, worldSize / 2);

  // Slight height variation & vertex colors
  const posAttr = groundGeo.attributes.position;
  const colors: number[] = [];
  const cGrass = new THREE.Color(mapDef.palette.grass);
  const cGrassAlt = new THREE.Color(mapDef.palette.grassAlt);
  const cDirt = new THREE.Color(mapDef.palette.dirt);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const n = Math.sin(x * 0.05) * Math.cos(z * 0.05);
    const mixed = cGrass.clone().lerp(cGrassAlt, Math.abs(n)).lerp(cDirt, (Math.sin(x * 0.1 + z * 0.1) + 1) * 0.15);
    colors.push(mixed.r, mixed.g, mixed.b);
  }
  groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const groundMat = new THREE.MeshToonMaterial({
    vertexColors: true,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;

  // ------------------------------------------------ 2. World Boundary Walls
  collisionWorld.addBox(-5, -5, worldSize + 5, 0, 5, true, 1);
  collisionWorld.addBox(-5, worldSize, worldSize + 5, worldSize + 5, 5, true, 1);
  collisionWorld.addBox(-5, -5, 0, worldSize + 5, 5, true, 1);
  collisionWorld.addBox(worldSize, -5, worldSize + 5, worldSize + 5, 5, true, 1);

  // Border fence props
  for (let x = 2; x < worldSize - 2; x += 3.5) {
    instancer.add('fence', x, 0, 1.5, 0);
    instancer.add('fence', x, 0, worldSize - 1.5, 0);
  }
  for (let z = 2; z < worldSize - 2; z += 3.5) {
    instancer.add('fence', 1.5, 0, z, Math.PI / 2);
    instancer.add('fence', worldSize - 1.5, 0, z, Math.PI / 2);
  }

  // ------------------------------------------------ 3. Chunks & POI placement
  const chunkGrid: (PoiType | TileType)[][] = [];
  for (let cy = 0; cy < chunksCount; cy++) {
    chunkGrid[cy] = [];
    for (let cx = 0; cx < chunksCount; cx++) {
      chunkGrid[cy][cx] = rng.weighted(mapDef.tiles).type;
    }
  }

  // Assign landmark POIs into distinct central chunks
  const poiSlots = [
    { cx: 1, cz: 1 },
    { cx: 2, cz: 2 },
    { cx: 3, cz: 1 },
  ];
  mapDef.pois.forEach((poi, idx) => {
    const slot = poiSlots[idx % poiSlots.length];
    chunkGrid[slot.cz][slot.cx] = poi.type;
  });

  // Track POI positions for boss placement
  const poiPositions = new Map<PoiType, { x: number; z: number }>();

  // Chunk population helper
  for (let cz = 0; cz < chunksCount; cz++) {
    for (let cx = 0; cx < chunksCount; cx++) {
      const type = chunkGrid[cz][cx];
      const startX = cx * chunkSize;
      const startZ = cz * chunkSize;
      const midX = startX + chunkSize / 2;
      const midZ = startZ + chunkSize / 2;

      // Check if it's a POI
      if (typeof type === 'string' && mapDef.pois.some((p) => p.type === type)) {
        const poiType = type as PoiType;
        poiPositions.set(poiType, { x: midX, z: midZ });
        populatePoi(poiType, midX, midZ, instancer, collisionWorld, containers, rng);
      } else {
        populateTile(type as TileType, startX, startZ, chunkSize, instancer, collisionWorld, rng);
      }
    }
  }

  // ------------------------------------------------ 4. Player Spawn & Extractions
  // Spawn player near bottom-left road / clearing
  const playerSpawn = { x: 14 + rng.range(-3, 3), z: 14 + rng.range(-3, 3) };

  // 2~3 Extraction points placed at far perimeter
  const extractPositions = [
    { name: '북쪽 열차 승강장 (북부)', x: worldSize * 0.5, z: worldSize - 12 },
    { name: '동쪽 철조망 개구부 (동부)', x: worldSize - 12, z: worldSize * 0.5 },
    { name: '남서쪽 탈출 벙커 (남서)', x: 12, z: worldSize - 14 },
  ];

  extractPositions.forEach((ep, i) => {
    extractions.push({
      id: `extract_${i}`,
      name: ep.name,
      x: ep.x,
      z: ep.z,
      radius: 4.5,
    });

    // Extraction visual: Glowing beam + light beacon
    const beamGeo = new THREE.CylinderGeometry(0.3, 1.8, 18, 16, 1, true);
    beamGeo.translate(0, 9, 0);
    const beamMat = createBeamMaterial(i === 0 ? '#4af078' : '#ffd34a');
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(ep.x, 0, ep.z);
    anomaliesGroup.add(beam);

    // Some crates/sandbags around extraction
    instancer.add('sandbag', ep.x - 2, 0, ep.z, 0);
    instancer.add('sandbag', ep.x + 2, 0, ep.z, 0);
  });

  // ------------------------------------------------ 5. Radiation Zones & Anomalies
  for (let r = 0; r < mapDef.radiation; r++) {
    const rx = rng.range(25, worldSize - 25);
    const rz = rng.range(25, worldSize - 25);
    anomalyZones.push({ x: rx, z: rz, type: 'radiation', radius: 10, damage: 12 });

    // Visual: animated green radial fog patch
    const fogGeo = new THREE.PlaneGeometry(22, 22);
    fogGeo.rotateX(-Math.PI / 2);
    const fogMat = createRadFogMaterial();
    const fogMesh = new THREE.Mesh(fogGeo, fogMat);
    fogMesh.position.set(rx, 0.08, rz);
    anomaliesGroup.add(fogMesh);
  }

  // Electric anomalies & floating vehicles (ZERO Sievert 2 visual feature!)
  for (let a = 0; a < mapDef.anomalies; a++) {
    const ax = rng.range(20, worldSize - 20);
    const az = rng.range(20, worldSize - 20);
    anomalyZones.push({ x: ax, z: az, type: 'electric', radius: 4.0, damage: 35 });

    // Electric plasma sphere
    const sphereGeo = new THREE.SphereGeometry(1.2, 16, 16);
    const anomMat = createAnomalyMaterial();
    const anomSphere = new THREE.Mesh(sphereGeo, anomMat);
    anomSphere.position.set(ax, 1.4, az);
    anomaliesGroup.add(anomSphere);

    // Floating car anomaly prop
    const floatingCar = buildPrefabMesh('car', '#6a4a70');
    floatingCar.position.set(ax + rng.range(-3, 3), 2.8 + rng.range(0.5, 1.5), az + rng.range(-3, 3));
    floatingCar.rotation.set(0.3, rng.range(0, Math.PI * 2), -0.2);
    anomaliesGroup.add(floatingCar);

    // Artifact drop inside anomaly!
    containers.push({
      id: `artifact_${a}`,
      name: '전기 이상현상 아티팩트',
      x: ax + 0.5,
      z: az + 0.5,
      tier: 3,
      searched: false,
      lootItems: [{ id: 'artifact', count: 1 }],
    });
  }

  // ------------------------------------------------ 6. Boss & NPC Spawns
  // Boss placement at assigned POI
  const bossPoiPos = poiPositions.get(mapDef.boss.poi) ?? { x: worldSize * 0.5, z: worldSize * 0.5 };
  npcSpawns.push({
    archetypeId: mapDef.boss.archetype,
    faction: 'bandits',
    x: bossPoiPos.x,
    z: bossPoiPos.z,
    isBoss: true,
  });

  // Boss escorts
  mapDef.boss.escorts.forEach((escortId, idx) => {
    const a = (idx / mapDef.boss.escorts.length) * Math.PI * 2;
    npcSpawns.push({
      archetypeId: escortId,
      faction: 'bandits',
      x: bossPoiPos.x + Math.cos(a) * 4,
      z: bossPoiPos.z + Math.sin(a) * 4,
    });
  });

  // Human patrol squads
  for (let s = 0; s < mapDef.squads; s++) {
    const sqX = rng.range(25, worldSize - 25);
    const sqZ = rng.range(25, worldSize - 25);
    // Don't spawn right on top of player
    if ((sqX - playerSpawn.x) ** 2 + (sqZ - playerSpawn.z) ** 2 < 20 * 20) continue;

    const spawnDef = rng.weighted(mapDef.spawns);
    const squadSize = rng.int(2, 3);
    for (let m = 0; m < squadSize; m++) {
      npcSpawns.push({
        archetypeId: spawnDef.archetype,
        faction: spawnDef.archetype.includes('army')
          ? 'greenArmy'
          : spawnDef.archetype.includes('crimson')
          ? 'crimson'
          : spawnDef.archetype.includes('loner')
          ? 'loners'
          : spawnDef.archetype.includes('scientist')
          ? 'scientists'
          : 'bandits',
        x: sqX + rng.range(-3, 3),
        z: sqZ + rng.range(-3, 3),
      });
    }
  }

  // Mutants groups
  for (let g = 0; g < mapDef.mutantGroups; g++) {
    const gx = rng.range(20, worldSize - 20);
    const gz = rng.range(20, worldSize - 20);
    const mutDef = rng.weighted(mapDef.mutants);
    const groupCount = mutDef.archetype === 'wolf' ? rng.int(3, 4) : rng.int(1, 2);
    for (let c = 0; c < groupCount; c++) {
      npcSpawns.push({
        archetypeId: mutDef.archetype,
        faction: 'mutants',
        x: gx + rng.range(-3, 3),
        z: gz + rng.range(-3, 3),
      });
    }
  }

  // Assemble instanced props
  propsGroup.add(instancer.build());

  // Animation update hook
  let animTime = 0;
  const update = (delta: number) => {
    animTime += delta;
    anomaliesGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).material && ((obj as THREE.Mesh).material as THREE.ShaderMaterial).uniforms?.uTime) {
        ((obj as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uTime.value = animTime;
      }
    });
  };

  const dispose = () => {
    groundGeo.dispose();
    groundMat.dispose();
    propsGroup.clear();
    anomaliesGroup.clear();
  };

  return {
    def: mapDef,
    size: worldSize,
    groundMesh,
    propsGroup,
    anomaliesGroup,
    collisionWorld,
    playerSpawn,
    extractions,
    anomalyZones,
    containers,
    npcSpawns,
    update,
    dispose,
  };
}

// ------------------------------------------------ Sub-builders
function populateTile(
  type: TileType,
  startX: number,
  startZ: number,
  size: number,
  inst: PrefabInstancer,
  col: CollisionWorld,
  rng: Rng
) {
  const treeDensity = type === 'forest' ? 14 : type === 'clearing' ? 3 : 5;
  for (let i = 0; i < treeDensity; i++) {
    const x = startX + rng.range(2, size - 2);
    const z = startZ + rng.range(2, size - 2);
    const treeType = rng.chance(0.7) ? 'tree_pine' : 'tree_birch';
    inst.add(treeType, x, 0, z, rng.range(0, Math.PI * 2), rng.range(0.85, 1.25), rng.range(0.85, 1.25), rng.range(0.85, 1.25));
    col.addCircle(x, z, 0.55, 4, true, 1);
  }

  // Bushes & rocks
  const rocks = rng.int(2, 4);
  for (let i = 0; i < rocks; i++) {
    const x = startX + rng.range(2, size - 2);
    const z = startZ + rng.range(2, size - 2);
    inst.add('rock', x, 0, z, rng.range(0, Math.PI * 2), rng.range(0.7, 1.4), rng.range(0.7, 1.2), rng.range(0.7, 1.4));
    col.addCircle(x, z, 0.75, 1.5, true, 1);
  }

  if (type === 'wreck_field') {
    for (let i = 0; i < 2; i++) {
      const x = startX + rng.range(5, size - 5);
      const z = startZ + rng.range(5, size - 5);
      inst.add('car', x, 0, z, rng.range(0, Math.PI * 2));
      col.addBox(x - 1.8, z - 1.0, x + 1.8, z + 1.0, 1.6, true, 1);
    }
  }
}

function populatePoi(
  type: PoiType,
  midX: number,
  midZ: number,
  inst: PrefabInstancer,
  col: CollisionWorld,
  containers: LootContainer[],
  rng: Rng
) {
  // Main building footprint
  const bW = 12;
  const bH = 10;
  // Outer walls with door openings
  col.addBox(midX - bW / 2, midZ - bH / 2, midX - 2, midZ - bH / 2 + 0.6, 3, true, 1);
  col.addBox(midX + 2, midZ - bH / 2, midX + bW / 2, midZ - bH / 2 + 0.6, 3, true, 1);
  col.addBox(midX - bW / 2, midZ + bH / 2 - 0.6, midX + bW / 2, midZ + bH / 2, 3, true, 1);
  col.addBox(midX - bW / 2, midZ - bH / 2, midX - bW / 2 + 0.6, midZ + bH / 2, 3, true, 1);
  col.addBox(midX + bW / 2 - 0.6, midZ - bH / 2, midX + bW / 2, midZ + bH / 2, 3, true, 1);

  // Concrete slabs & containers inside
  inst.add('table', midX, 0, midZ);
  inst.add('shelf', midX - 3.5, 0, midZ + 3, 0);
  inst.add('crate', midX + 3.5, 0, midZ - 2, 0.4);
  inst.add('barrel', midX + 4.2, 0, midZ - 2.2);

  // Weapon / Medical loot crates inside POI
  containers.push({
    id: `crate_${type}_${Math.floor(midX)}`,
    name: `${type.toUpperCase()} 보급 상자`,
    x: midX + 3.5,
    z: midZ - 2,
    tier: 2,
    searched: false,
    lootItems: [
      { id: rng.pick(['medkit', 'bandage', 'ammo_545x39_FMJ', 'ammo_762x39_FMJ']), count: rng.int(1, 2) },
      { id: rng.pick(['scrap', 'screws', 'wires']), count: rng.int(2, 4) },
      { id: rng.pick(['bread', 'water', 'cigarettes']), count: rng.int(1, 2) },
    ],
  });
}
