// ZERO WEB : ZAKOV - 2.5D Isometric Hybrid World Renderer & Controller (Overhauled)
// Refactored with:
// 1. Screen-Aligned 8-Direction WASD (W is straight UP on screen, D is straight RIGHT)
// 2. Cursor-Following Dynamic Crosshair with Recoil Bloom & Hit-Marker 'X'
// 3. Floating Combat Text (-25 HP, BLOCKED, BLEED) in world space
// 4. Enemy Overhead Health Bars & White Hit Flash on Damage
// 5. Camera Shake on player damage, Closer camera zoom (d=9.2) for punchy action
// 6. Character Billboard Horizontal Flip according to mouse aim direction
// 7. Instant mouse left-click fire / hold-to-fire support

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useGameStore } from './GameStore';
import { computeAdaptiveOrthoFrustum, VIEWPORT_TUNING } from './ViewportAdapter';
import { generateWorldMap, type GeneratedMap, type LootContainer } from './MapGenerator';
import { AiManager, type NpcEntity } from './AIController';
import { FoVSystem } from './FoVSystem';
import { AudioEngine } from './AudioEngine';
import { getSpriteTexture, spriteWorldSize } from '../ExportReady/Sprites';
import { getItem } from '../Data/items';
import { calculateWeaponStats, resolveHit } from './BallisticsEngine';
import { createPostMaterial } from '../ExportReady/Shaders';
import { lerp } from './Rng';

interface FloatingText {
  id: number;
  text: string;
  color: string;
  x: number;
  y: number; // world Y
  z: number;
  life: number;
  maxLife: number;
}

interface WorldRendererProps {
  onOpenLoot: (container: LootContainer) => void;
}

export const WorldRenderer25D: React.FC<WorldRendererProps> = ({ onOpenLoot }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  // Global store states
  const inRaid = useGameStore((s) => s.inRaid);
  const currentMapId = useGameStore((s) => s.currentMapId);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const profile = useGameStore((s) => s.profile);
  const vitals = useGameStore((s) => s.vitals);
  const updateVitals = useGameStore((s) => s.updateVitals);
  const applyDamage = useGameStore((s) => s.applyDamage);
  const extractRaid = useGameStore((s) => s.extractRaid);
  const dieInRaid = useGameStore((s) => s.dieInRaid);
  const updateHud = useGameStore((s) => s.updateHud);
  const addHudMessage = useGameStore((s) => s.addHudMessage);

  // Screen-space UI states
  const [crosshair, setCrosshair] = useState({ x: -100, y: -100, bloom: 10, hit: false, ads: false });
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [enemyHpBars, setEnemyHpBars] = useState<{ id: string; x: number; y: number; pct: number; name: string }[]>([]);
  const [damageVignette, setDamageVignette] = useState(0);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    // ------------------------------------------------ 1. Three.js Scene Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(
      timeOfDay === 'night' ? '#090d0b' : timeOfDay === 'dusk' ? '#33231e' : '#889a7f'
    );

    // Adaptive aspect-ratio OrthographicCamera (supports mobile portrait, 16:9 PC, and 21:9 ultrawide)
    const initFrustum = computeAdaptiveOrthoFrustum(width, height, VIEWPORT_TUNING.baseOrthoHalfHeight);
    const camera = new THREE.OrthographicCamera(
      initFrustum.left,
      initFrustum.right,
      initFrustum.top,
      initFrustum.bottom,
      1,
      150
    );
    camera.rotation.order = 'YXZ';
    camera.rotation.y = -Math.PI / 4; // -45 deg isometric yaw
    camera.rotation.x = Math.atan(-1 / Math.sqrt(2)); // ~35.26 deg isometric pitch

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    container.appendChild(renderer.domElement);

    // Post-process shader setup
    const renderTarget = new THREE.WebGLRenderTarget(width, height);
    const postScene = new THREE.Scene();
    const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const postMat = createPostMaterial();
    postMat.uniforms.uResolution.value.set(width, height);
    const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
    postScene.add(postQuad);

    // Lighting (Warm Daylight / Mood Dusk / Dark Night)
    const ambientLight = new THREE.AmbientLight(
      timeOfDay === 'night' ? '#1c2836' : timeOfDay === 'dusk' ? '#996350' : '#ffffff',
      timeOfDay === 'night' ? 0.45 : timeOfDay === 'dusk' ? 0.9 : 1.45
    );
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight('#fffcee', timeOfDay === 'night' ? 0.3 : 1.4);
    dirLight.position.set(40, 60, 40);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    // ------------------------------------------------ 2. Map Generation
    const mapSeed = Math.floor(Math.random() * 999999);
    const mapData: GeneratedMap = generateWorldMap(currentMapId, mapSeed);
    scene.add(mapData.groundMesh);
    scene.add(mapData.propsGroup);
    scene.add(mapData.anomaliesGroup);

    // ------------------------------------------------ 3. FoV & AI Systems
    const fov = new FoVSystem({
      closeRadius: 5.0,
      viewDistance: 28,
      adsViewDistance: 40,
    });
    const aiManager = new AiManager();

    // ------------------------------------------------ 4. Player Billboard & Mesh
    const playerGroup = new THREE.Group();
    playerGroup.position.set(mapData.playerSpawn.x, 0, mapData.playerSpawn.z);
    scene.add(playerGroup);

    const playerTex = getSpriteTexture('player', profile.custom);
    const pSize = spriteWorldSize('player');
    const pGeo = new THREE.PlaneGeometry(pSize.w, pSize.h);
    pGeo.translate(0, pSize.h / 2, 0);
    const pMat = new THREE.MeshBasicMaterial({
      map: playerTex,
      transparent: true,
      alphaTest: 0.1,
    });
    const playerSprite = new THREE.Mesh(pGeo, pMat);
    playerSprite.rotation.y = Math.PI / 4; // Face camera plane
    playerGroup.add(playerSprite);

    // Subtle flashlight / aim laser indicator
    const laserMat = new THREE.LineBasicMaterial({ color: '#ff3333', transparent: true, opacity: 0.65 });
    const laserGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.8, 0), new THREE.Vector3(0, 0.8, 12)]);
    const laserLine = new THREE.Line(laserGeo, laserMat);
    laserLine.visible = false;
    playerGroup.add(laserLine);

    // ------------------------------------------------ 5. Populate NPC Billboard Sprites
    const npcMeshes = new Map<string, THREE.Mesh>();
    for (const sp of mapData.npcSpawns) {
      const npcGrp = new THREE.Group();
      scene.add(npcGrp);

      const arch = getItem(sp.archetypeId);
      const sId = arch.id in ['ghoul', 'boar', 'wolf'] ? arch.id : sp.archetypeId.startsWith('boss') ? sp.archetypeId : sp.archetypeId.split('_')[0];
      const tex = getSpriteTexture(sId);
      const sSize = spriteWorldSize(sId);
      const sGeo = new THREE.PlaneGeometry(sSize.w, sSize.h);
      sGeo.translate(0, sSize.h / 2, 0);
      const sMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.1,
      });
      const sMesh = new THREE.Mesh(sGeo, sMat);
      sMesh.rotation.y = Math.PI / 4;
      npcGrp.add(sMesh);

      const npc = aiManager.spawnNpc(`npc_${Math.random().toString(36).slice(2, 7)}`, sp.archetypeId, sp.x, sp.z, sp.faction, npcGrp);
      npcMeshes.set(npc.id, sMesh);
    }

    // ------------------------------------------------ 6. Tracers
    const tracerLines: { line: THREE.Line; ttl: number }[] = [];
    const createTracer = (x0: number, z0: number, x1: number, z1: number) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x0, 0.9, z0),
        new THREE.Vector3(x1, 0.9, z1),
      ]);
      const mat = new THREE.LineBasicMaterial({ color: '#fff48f', linewidth: 2.5 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      tracerLines.push({ line, ttl: 0.08 });
    };

    // ------------------------------------------------ 7. Input & State
    const keys: Record<string, boolean> = {};
    let isMouseDown = false;
    let isAds = false;
    let isSprinting = false;
    let mouseScreenX = width / 2;
    let mouseScreenY = height / 2;
    let mouseWorldX = playerGroup.position.x;
    let mouseWorldZ = playerGroup.position.z;
    let lookAngle = 0;
    let fireCooldown = 0;
    let reloadProgress = 0;
    let recoilBloom = 10;
    let hitMarkerTimer = 0;
    let cameraShake = 0;
    let activeExtraction: { remaining: number; point: typeof mapData.extractions[0] } | null = null;
    let hasNvg = profile.backpack.items.some((i) => i.id === 'nvg') || profile.stash.items.some((i) => i.id === 'nvg');
    let nvgActive = false;
    let raidKills = 0;
    const raidStartTime = Date.now();

    const activeFloatingTexts: FloatingText[] = [];
    const addFloatingText = (text: string, x: number, z: number, color = '#ff4444') => {
      activeFloatingTexts.push({
        id: Math.random(),
        text,
        color,
        x,
        y: 1.5,
        z,
        life: 0.9,
        maxLife: 0.9,
      });
    };

    const equippedWeapon = profile.equip.primary || profile.equip.secondary;
    const weaponStats = equippedWeapon ? calculateWeaponStats(equippedWeapon) : null;
    let ammoInMag = equippedWeapon?.mag?.count ?? 0;
    if (weaponStats?.hasLaser) laserLine.visible = true;

    const raycaster = new THREE.Raycaster();
    const mouseNorm = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (e.code === 'KeyN' && hasNvg) {
        nvgActive = !nvgActive;
        AudioEngine.playUiClick();
        addHudMessage(nvgActive ? '야간투시경 활성화' : '야간투시경 비활성화', '#6fa35a');
      }
      if (e.code === 'KeyR' && equippedWeapon && reloadProgress <= 0) {
        reloadProgress = 0.01;
        AudioEngine.playUiClick();
        addHudMessage('재장전 중...', '#c8b45a');
      }
      if (e.code === 'KeyF') {
        for (const c of mapData.containers) {
          const d2 = (playerGroup.position.x - c.x) ** 2 + (playerGroup.position.z - c.z) ** 2;
          if (d2 <= 3.2 * 3.2) {
            onOpenLoot(c);
            AudioEngine.playUiClick();
            break;
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0) isMouseDown = true;
      if (e.button === 2) isAds = true;
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) isMouseDown = false;
      if (e.button === 2) isAds = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseScreenX = e.clientX - rect.left;
      mouseScreenY = e.clientY - rect.top;

      mouseNorm.x = (mouseScreenX / rect.width) * 2 - 1;
      mouseNorm.y = -(mouseScreenY / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouseNorm, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hit)) {
        mouseWorldX = hit.x;
        mouseWorldZ = hit.z;
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    // ------------------------------------------------ 8. Game Loop
    let lastTime = performance.now();
    let animId = 0;
    let footstepTimer = 0;

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const delta = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // --- 8.1 Screen-Aligned 8-Way Movement (W is straight UP on screen)
      // Camera yaw is -45 deg. To move UP on screen, world vector must point (-X, -Z).
      let screenX = 0;
      let screenY = 0; // -1 = up, +1 = down
      if (keys['KeyW'] || keys['ArrowUp']) screenY -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) screenY += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) screenX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) screenX += 1;

      const isMoving = screenX !== 0 || screenY !== 0;
      isSprinting = !!(keys['ShiftLeft'] || keys['ShiftRight']) && isMoving && vitals.stamina > 10;

      // Rotate screen-space input by camera angle (45 degrees) into world space
      let worldMoveX = 0;
      let worldMoveZ = 0;
      if (isMoving) {
        const len = Math.sqrt(screenX * screenX + screenY * screenY);
        const nx = screenX / len;
        const ny = screenY / len;
        // cos(45 deg) = sin(45 deg) = 1 / sqrt(2) ~ 0.7071
        // Screen UP (ny=-1) -> X -= 0.707, Z -= 0.707
        // Screen RIGHT (nx=+1) -> X += 0.707, Z -= 0.707
        const c45 = 0.70710678;
        worldMoveX = (nx * c45 + ny * c45);
        worldMoveZ = (-nx * c45 + ny * c45);
      }

      // Stamina update
      let stamina = vitals.stamina;
      if (isSprinting) {
        stamina = Math.max(0, stamina - 22 * delta);
      } else {
        stamina = Math.min(100, stamina + 15 * delta);
      }

      // Bleeding drain
      let hp = vitals.hp;
      if (vitals.bleeding > 0) {
        hp = Math.max(0, hp - vitals.bleeding * 2.2 * delta);
        if (hp <= 0) {
          dieInRaid({
            outcome: 'dead',
            kills: raidKills,
            killedBy: '과다 출혈',
            duration: Math.round((Date.now() - raidStartTime) / 1000),
            lootValue: 0,
            killLog: [],
            visitedPois: [],
          });
          return;
        }
      }

      // Footstep noise
      const noiseRadius = isSprinting ? 28 : isMoving ? 14 : 0;
      if (isMoving) {
        footstepTimer -= delta;
        if (footstepTimer <= 0) {
          AudioEngine.playFootstep(isSprinting, playerGroup.position.x, playerGroup.position.z);
          footstepTimer = isSprinting ? 0.28 : 0.42;
          aiManager.notifyNoise(playerGroup.position.x, playerGroup.position.z, noiseRadius, 'loners');
        }

        const speed = (isSprinting ? 6.4 : 3.9) * delta;
        const targetPos = {
          x: playerGroup.position.x + worldMoveX * speed,
          z: playerGroup.position.z + worldMoveZ * speed,
        };
        const resolved = mapData.collisionWorld.resolveCircle(targetPos, 0.45);
        playerGroup.position.x = resolved.x;
        playerGroup.position.z = resolved.z;
      }

      // --- 8.2 Aim Direction & Horizontal Sprite Flip
      const dx = mouseWorldX - playerGroup.position.x;
      const dz = mouseWorldZ - playerGroup.position.z;
      lookAngle = Math.atan2(dz, dx);

      // Facing left vs right on screen
      // In 45-deg isometric, screen-space X delta:
      const screenDx = dx - dz;
      playerSprite.scale.x = screenDx < 0 ? -1 : 1;
      laserLine.rotation.y = -lookAngle + Math.PI / 2;

      AudioEngine.setListenerPosition(playerGroup.position.x, playerGroup.position.z);

      // --- 8.3 Shooting Logic
      if (fireCooldown > 0) fireCooldown -= delta;
      if (recoilBloom > (isAds ? 5 : 12)) recoilBloom -= delta * 30;
      if (hitMarkerTimer > 0) hitMarkerTimer -= delta;

      if (reloadProgress > 0) {
        reloadProgress += delta / (weaponStats?.reloadTime ?? 2.0);
        if (reloadProgress >= 1.0) {
          reloadProgress = 0;
          ammoInMag = weaponStats?.magSize ?? 10;
          AudioEngine.playUiClick();
          addHudMessage('재장전 완료', '#6fa35a');
        }
      }

      const isFiring = (isMouseDown || keys['Space']) && fireCooldown <= 0 && reloadProgress <= 0;
      if (isFiring && equippedWeapon && weaponStats) {
        if (ammoInMag > 0) {
          ammoInMag -= 1;
          fireCooldown = 60 / weaponStats.rpm;
          recoilBloom = Math.min(35, recoilBloom + weaponStats.recoil * 5);

          // Spread deviation
          const spreadDeg = isAds ? weaponStats.adsSpread : weaponStats.spread;
          const spreadRad = ((spreadDeg * Math.PI) / 180) * (Math.random() - 0.5);
          const finalAimAngle = lookAngle + spreadRad;
          const shotDist = weaponStats.range;
          const bulletTargetX = playerGroup.position.x + Math.cos(finalAimAngle) * shotDist;
          const bulletTargetZ = playerGroup.position.z + Math.sin(finalAimAngle) * shotDist;

          AudioEngine.playGunshot(weaponStats.hasLight ? '9x18' : '545x39', false, playerGroup.position.x, playerGroup.position.z);
          createTracer(playerGroup.position.x, playerGroup.position.z, bulletTargetX, bulletTargetZ);
          aiManager.notifyNoise(playerGroup.position.x, playerGroup.position.z, weaponStats.noise, 'loners');

          // Raycast Hit check against NPCs
          let hitNpc: NpcEntity | null = null;
          let hitDist = shotDist;

          for (const npc of aiManager.npcs) {
            if (npc.isDead) continue;
            const nDx = npc.x - playerGroup.position.x;
            const nDz = npc.z - playerGroup.position.z;
            const dot = nDx * Math.cos(finalAimAngle) + nDz * Math.sin(finalAimAngle);
            if (dot > 0 && dot < hitDist) {
              const perpDistSq = (nDx * nDx + nDz * nDz) - dot * dot;
              if (perpDistSq < 0.7 * 0.7) {
                if (mapData.collisionWorld.lineOfSight(playerGroup.position.x, playerGroup.position.z, npc.x, npc.z)) {
                  hitNpc = npc;
                  hitDist = dot;
                }
              }
            }
          }

          if (hitNpc) {
            hitMarkerTimer = 0.18;
            const ammoDef = getItem(`ammo_545x39_FMJ`).ammo ?? { caliber: '545x39', grade: 'FMJ', damage: 32, pen: 25, bleed: 0.25 };
            const hitRes = resolveHit(ammoDef, ammoDef.damage, hitNpc.armorClass, hitNpc.armorDur, hitNpc.maxArmorDur, hitDist, weaponStats.range);

            if (hitRes.penetrated) {
              AudioEngine.playFleshHit(hitNpc.x, hitNpc.z);
              addFloatingText(`-${hitRes.damage}`, hitNpc.x, hitNpc.z, '#ff3b30');
            } else {
              AudioEngine.playRicochet(hitNpc.x, hitNpc.z);
              addFloatingText(`BLOCKED! -${hitRes.damage}`, hitNpc.x, hitNpc.z, '#b0b5aa');
            }

            const died = aiManager.damageNpc(hitNpc.id, hitRes.damage, hitRes.armorDamage, { x: playerGroup.position.x, z: playerGroup.position.z });
            if (died) {
              raidKills += 1;
              addHudMessage(`${hitNpc.name} 처치!`, '#c8b45a');
              addFloatingText(`KILL!`, hitNpc.x, hitNpc.z, '#ffd34a');
            }
          }
        } else {
          fireCooldown = 0.3;
          AudioEngine.playUiClick();
        }
      }

      // --- 8.4 AI Update
      aiManager.update(
        delta,
        {
          x: playerGroup.position.x,
          z: playerGroup.position.z,
          faction: 'loners',
          isHostile: (f) => f === 'bandits' || f === 'mutants',
        },
        mapData.collisionWorld,
        (dmg, bleed) => {
          applyDamage(dmg, bleed);
          cameraShake = 0.35;
          setDamageVignette(1.0);
          addFloatingText(`-${dmg} HP`, playerGroup.position.x, playerGroup.position.z, '#ff0000');
          addHudMessage(`피격! -${dmg} HP`, '#c0473a');
          if (vitals.hp - dmg <= 0) {
            dieInRaid({
              outcome: 'dead',
              kills: raidKills,
              killedBy: '적의 공격',
              duration: Math.round((Date.now() - raidStartTime) / 1000),
              lootValue: 0,
              killLog: [],
              visitedPois: [],
            });
          }
        },
        (fx, fz, tx, tz) => createTracer(fx, fz, tx, tz)
      );

      // --- 8.5 FoV Visibility Culling & Enemy Health Bars
      let visibleEnemies = 0;
      const curEnemyBars: { id: string; x: number; y: number; pct: number; name: string }[] = [];

      for (const npc of aiManager.npcs) {
        const mesh = npcMeshes.get(npc.id);
        if (!mesh) continue;
        const visible = fov.isEntityVisible(
          playerGroup.position.x,
          playerGroup.position.z,
          lookAngle,
          npc.x,
          npc.z,
          isAds,
          mapData.collisionWorld
        );
        mesh.visible = visible;
        if (visible && !npc.isDead) {
          visibleEnemies += 1;
          // Project NPC 3D position to 2D screen coordinate for overhead health bar
          const npcWorldPos = new THREE.Vector3(npc.x, 2.1, npc.z);
          npcWorldPos.project(camera);
          const screenX = ((npcWorldPos.x + 1) * width) / 2;
          const screenY = ((-npcWorldPos.y + 1) * height) / 2;
          curEnemyBars.push({
            id: npc.id,
            x: screenX,
            y: screenY,
            pct: Math.max(0, Math.min(100, (npc.hp / npc.maxHp) * 100)),
            name: npc.name,
          });
        }
      }
      setEnemyHpBars(curEnemyBars);

      // --- 8.6 Floating Texts Update (project to screen coordinate)
      const curFloating: { id: number; text: string; color: string; screenX: number; screenY: number; opacity: number }[] = [];
      const projVec = new THREE.Vector3();

      for (let i = activeFloatingTexts.length - 1; i >= 0; i--) {
        const ft = activeFloatingTexts[i];
        ft.life -= delta;
        ft.y += delta * 1.4; // Float upwards
        if (ft.life <= 0) {
          activeFloatingTexts.splice(i, 1);
        } else {
          projVec.set(ft.x, ft.y, ft.z);
          projVec.project(camera);
          curFloating.push({
            id: ft.id,
            text: ft.text,
            color: ft.color,
            screenX: ((projVec.x + 1) * width) / 2,
            screenY: ((-projVec.y + 1) * height) / 2,
            opacity: Math.max(0, ft.life / ft.maxLife),
          });
        }
      }
      setFloatingTexts(curFloating as never);

      // --- 8.7 Radiation & Extraction Check
      let inRadZone = false;
      let geigerIntensity = 0;
      for (const anom of mapData.anomalyZones) {
        const d2 = (playerGroup.position.x - anom.x) ** 2 + (playerGroup.position.z - anom.z) ** 2;
        if (d2 <= anom.radius * anom.radius) {
          if (anom.type === 'radiation') {
            inRadZone = true;
            geigerIntensity = 1.0;
            updateVitals({ rad: Math.min(100, vitals.rad + anom.damage * 0.1 * delta) });
          } else {
            applyDamage(anom.damage * delta * 2, false);
            cameraShake = 0.2;
            AudioEngine.playRicochet(playerGroup.position.x, playerGroup.position.z);
          }
        } else if (d2 <= (anom.radius * 2.2) ** 2 && anom.type === 'radiation') {
          geigerIntensity = Math.max(geigerIntensity, 0.4);
        }
      }
      if (geigerIntensity > 0 && Math.random() < geigerIntensity * 0.45) {
        AudioEngine.playGeiger(geigerIntensity);
      }

      // Extraction Points
      let touchingExtract: typeof mapData.extractions[0] | null = null;
      for (const ep of mapData.extractions) {
        const d2 = (playerGroup.position.x - ep.x) ** 2 + (playerGroup.position.z - ep.z) ** 2;
        if (d2 <= ep.radius * ep.radius) {
          touchingExtract = ep;
          break;
        }
      }

      if (touchingExtract) {
        if (!activeExtraction || activeExtraction.point.id !== touchingExtract.id) {
          activeExtraction = { remaining: 5.0, point: touchingExtract };
          addHudMessage(`탈출 지점 진입! ${activeExtraction.remaining.toFixed(0)}초간 생존하세요`, '#6fa35a');
        } else {
          activeExtraction.remaining -= delta;
          if (activeExtraction.remaining <= 0) {
            extractRaid({
              outcome: 'extracted',
              kills: raidKills,
              duration: Math.round((Date.now() - raidStartTime) / 1000),
              lootValue: 15000,
              killLog: [],
              visitedPois: [mapData.def.name],
            });
            AudioEngine.playAlarmBeep();
            return;
          }
        }
      } else {
        activeExtraction = null;
      }

      // --- 8.8 Smooth Isometric Camera & Shake
      const adsPanDist = isAds ? 5.5 : 0;
      const camTargetX = playerGroup.position.x + Math.cos(lookAngle) * adsPanDist;
      const camTargetZ = playerGroup.position.z + Math.sin(lookAngle) * adsPanDist;

      // Camera Shake decay
      let shakeOffsetX = 0;
      let shakeOffsetZ = 0;
      if (cameraShake > 0) {
        cameraShake -= delta * 1.5;
        shakeOffsetX = (Math.random() - 0.5) * cameraShake * 0.8;
        shakeOffsetZ = (Math.random() - 0.5) * cameraShake * 0.8;
      }

      camera.position.x = lerp(camera.position.x, camTargetX + 22 + shakeOffsetX, 0.12);
      camera.position.y = 26;
      camera.position.z = lerp(camera.position.z, camTargetZ + 22 + shakeOffsetZ, 0.12);
      camera.lookAt(camTargetX, 0, camTargetZ);

      // Tracers decay
      for (let i = tracerLines.length - 1; i >= 0; i--) {
        tracerLines[i].ttl -= delta;
        if (tracerLines[i].ttl <= 0) {
          scene.remove(tracerLines[i].line);
          tracerLines[i].line.geometry.dispose();
          tracerLines.splice(i, 1);
        }
      }

      mapData.update(delta);

      // Post-Process Shader
      postMat.uniforms.uTime.value = now * 0.001;
      postMat.uniforms.uNvg.value = nvgActive ? 1.0 : 0.0;
      postMat.uniforms.uNight.value = timeOfDay === 'night' ? 1.0 : timeOfDay === 'dusk' ? 0.45 : 0.0;
      postMat.uniforms.uRad.value = inRadZone ? 1.0 : vitals.rad > 30 ? vitals.rad / 100 : 0.0;
      postMat.uniforms.uBleed.value = vitals.bleeding > 0 ? Math.min(1.0, vitals.bleeding * 0.4) : 0;

      renderer.setRenderTarget(renderTarget);
      renderer.render(scene, camera);

      renderer.setRenderTarget(null);
      postMat.uniforms.tDiffuse.value = renderTarget.texture;
      renderer.render(postScene, postCam);

      // Damage vignette decay
      if (damageVignette > 0) setDamageVignette((v) => Math.max(0, v - delta * 2.2));

      // Screen crosshair sync
      setCrosshair({
        x: mouseScreenX,
        y: mouseScreenY,
        bloom: recoilBloom,
        hit: hitMarkerTimer > 0,
        ads: isAds,
      });

      // HUD Sync
      updateHud({
        vitals: { ...vitals, stamina, hp },
        weaponName: equippedWeapon ? getItem(equippedWeapon.id).name : '무기 없음',
        ammoInMag,
        magSize: weaponStats?.magSize ?? 0,
        ammoName: equippedWeapon?.mag?.ammoId ? getItem(equippedWeapon.mag.ammoId).name : '',
        reserve: 90,
        reloading: reloadProgress,
        ads: isAds,
        sprinting: isSprinting,
        noise: noiseRadius,
        extract: activeExtraction ? { active: true, remaining: activeExtraction.remaining, name: activeExtraction.point.name } : null,
        enemiesVisible: visibleEnemies,
        geiger: geigerIntensity,
        nvg: nvgActive,
        hasNvg,
        fps: 60,
      });
      updateVitals({ stamina, hp });
    };

    animId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      if (width <= 0 || height <= 0) return;
      const frustum = computeAdaptiveOrthoFrustum(width, height, VIEWPORT_TUNING.baseOrthoHalfHeight);
      camera.left = frustum.left;
      camera.right = frustum.right;
      camera.top = frustum.top;
      camera.bottom = frustum.bottom;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderTarget.setSize(width, height);
      postMat.uniforms.uResolution.value.set(width, height);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    const resizeObs =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => onResize()) : null;
    resizeObs?.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      resizeObs?.disconnect();

      mapData.dispose();
      renderer.dispose();
      renderTarget.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [inRaid, currentMapId, timeOfDay]);

  return (
    <div ref={mountRef} className="relative w-full h-full select-none cursor-none overflow-hidden">
      {/* 1. Dynamic Cursor-Following Crosshair */}
      <div
        className="pointer-events-none fixed z-50 transition-transform duration-75"
        style={{
          left: `${crosshair.x}px`,
          top: `${crosshair.y}px`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <div
          className={`rounded-full border transition-all ${
            crosshair.ads ? 'border-yellow-400 bg-yellow-400/20' : 'border-white/80'
          }`}
          style={{
            width: `${Math.max(12, crosshair.bloom * 2)}px`,
            height: `${Math.max(12, crosshair.bloom * 2)}px`,
          }}
        />
        {/* Center dot */}
        <div className="absolute left-1/2 top-1/2 w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500" />

        {/* Hit Marker 'X' flash */}
        {crosshair.hit && (
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-red-500 font-black text-xl animate-ping">
            ✕
          </div>
        )}
      </div>

      {/* 2. Floating Combat Damage Numbers */}
      <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
        {floatingTexts.map((ft: any) => (
          <div
            key={ft.id}
            className="absolute font-black text-sm drop-shadow-md select-none transition-all -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${ft.screenX}px`,
              top: `${ft.screenY}px`,
              color: ft.color,
              opacity: ft.opacity,
            }}
          >
            {ft.text}
          </div>
        ))}
      </div>

      {/* 3. Enemy Overhead Mini Health Bars */}
      <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
        {enemyHpBars.map((b) => (
          <div
            key={b.id}
            className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
            style={{ left: `${b.x}px`, top: `${b.y}px` }}
          >
            <div className="text-[10px] font-bold text-white drop-shadow-md">{b.name}</div>
            <div className="w-12 h-1.5 bg-black/80 rounded border border-white/40 overflow-hidden mt-0.5">
              <div
                className="h-full bg-red-600 transition-all"
                style={{ width: `${b.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 4. Full-Screen Damage Vignette Flash on player hit */}
      {damageVignette > 0 && (
        <div
          className="pointer-events-none absolute inset-0 z-40 border-8 border-red-600/70 bg-red-950/30 transition-opacity"
          style={{ opacity: damageVignette }}
        />
      )}
    </div>
  );
};
