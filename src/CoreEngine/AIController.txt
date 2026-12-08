// ZERO WEB : ZAKOV - NPC & AI Controller
// Handles:
// 1. Human NPCs (Bandits, Green Army, Crimson, Scientists, Bosses) & Mutants (Wolf, Boar, Ghoul)
// 2. Vision detection, gunshot/footstep noise radius hearing
// 3. Symmetric faction hostility (Green Army fights Bandits, Mutants attack everyone)
// 4. Combat tactics: shooting with spread/recoil, melee charges, reloading, and boss patterns

import * as THREE from 'three';
import { getArchetype, type Archetype, factionsHostile } from '../Data/factions';
import { getItem } from '../Data/items';
import { resolveHit } from './BallisticsEngine';
import { AudioEngine } from './AudioEngine';
import type { CollisionWorld } from './CollisionWorld';
import type { FactionId } from './Types';
import { Rng } from './Rng';

export type AiState = 'idle' | 'patrol' | 'alert' | 'combat' | 'melee_charge' | 'flee';

export interface NpcEntity {
  id: string;
  archetype: Archetype;
  faction: FactionId;
  name: string;
  x: number;
  z: number;
  rot: number;
  hp: number;
  maxHp: number;
  armorDur: number;
  maxArmorDur: number;
  armorClass: number;
  state: AiState;
  stateTimer: number;
  target: { x: number; z: number; isPlayer?: boolean; id?: string } | null;
  shootCooldown: number;
  reloadTimer: number;
  magAmmo: number;
  magMax: number;
  isDead: boolean;
  meshGroup: THREE.Group;
  lootDrop: { id: string; count: number }[];
}

export class AiManager {
  readonly npcs: NpcEntity[] = [];
  private rng = new Rng(1337);

  spawnNpc(
    id: string,
    archetypeId: string,
    x: number,
    z: number,
    factionOverride?: FactionId,
    meshGroup?: THREE.Group
  ): NpcEntity {
    const arch = getArchetype(archetypeId);
    const faction = factionOverride ?? arch.faction;
    const armorDef = arch.armorId ? getItem(arch.armorId) : null;
    const armorClass = armorDef?.armor?.armorClass ?? 0;
    const armorDur = armorDef?.armor?.durability ?? 0;

    const wepId = arch.weapons.length > 0 ? this.rng.pick(arch.weapons) : 'pm';
    const wepDef = getItem(wepId);
    const magMax = wepDef.weapon?.magSize ?? 10;

    const group = meshGroup ?? new THREE.Group();
    group.position.set(x, 0, z);

    // Build loot table on death
    const loot: { id: string; count: number }[] = [];
    if (arch.bossTag) {
      loot.push({ id: arch.bossTag, count: 1 });
    }
    if (arch.weapons.length > 0) {
      loot.push({ id: wepId, count: 1 });
      const ammoId = `ammo_${wepDef.weapon?.caliber}_${arch.ammoGrades[0] ?? 'FMJ'}`;
      loot.push({ id: ammoId, count: this.rng.int(15, 30) });
    }
    if (arch.lootTier >= 2) {
      loot.push({ id: this.rng.pick(['medkit', 'bandage', 'vodka']), count: 1 });
      loot.push({ id: this.rng.pick(['watch', 'gold_chain', 'scrap']), count: this.rng.int(1, 2) });
    }

    const npc: NpcEntity = {
      id,
      archetype: arch,
      faction,
      name: arch.name,
      x,
      z,
      rot: this.rng.range(0, Math.PI * 2),
      hp: arch.hp,
      maxHp: arch.hp,
      armorClass,
      armorDur,
      maxArmorDur: armorDur,
      state: 'patrol',
      stateTimer: this.rng.range(2, 5),
      target: null,
      shootCooldown: arch.reaction,
      reloadTimer: 0,
      magAmmo: magMax,
      magMax,
      isDead: false,
      meshGroup: group,
      lootDrop: loot,
    };

    this.npcs.push(npc);
    return npc;
  }

  /**
   * Sound noise alert: gunshots or sprinting footsteps alert nearby NPCs
   */
  notifyNoise(sourceX: number, sourceZ: number, noiseRadius: number, shooterFaction: FactionId) {
    for (const npc of this.npcs) {
      if (npc.isDead) continue;
      const dx = npc.x - sourceX;
      const dz = npc.z - sourceZ;
      const distSq = dx * dx + dz * dz;
      if (distSq <= noiseRadius * noiseRadius) {
        if (factionsHostile(npc.faction, shooterFaction)) {
          npc.state = 'alert';
          npc.target = { x: sourceX, z: sourceZ };
          npc.stateTimer = 6.0;
        }
      }
    }
  }

  /**
   * Main AI Update Tick
   */
  update(
    delta: number,
    playerPos: { x: number; z: number; faction: FactionId; isHostile: (f: FactionId) => boolean },
    world: CollisionWorld,
    onPlayerHit: (damage: number, bleed: boolean) => void,
    onBulletFired: (fromX: number, fromZ: number, toX: number, toZ: number, isTracer: boolean) => void
  ) {
    for (const npc of this.npcs) {
      if (npc.isDead) continue;

      npc.stateTimer -= delta;
      if (npc.shootCooldown > 0) npc.shootCooldown -= delta;
      if (npc.reloadTimer > 0) {
        npc.reloadTimer -= delta;
        if (npc.reloadTimer <= 0) {
          npc.magAmmo = npc.magMax;
        }
      }

      // 1. Perception check: Target selection (Player vs Hostile NPCs)
      let nearestHostile: { x: number; z: number; isPlayer: boolean; id?: string } | null = null;
      let nearestDistSq = Infinity;

      // Check player hostility
      const playerDistSq = (playerPos.x - npc.x) ** 2 + (playerPos.z - npc.z) ** 2;
      const canSeePlayer =
        playerDistSq < npc.archetype.sight ** 2 &&
        world.lineOfSight(npc.x, npc.z, playerPos.x, playerPos.z);

      if (playerPos.isHostile(npc.faction) && canSeePlayer) {
        nearestHostile = { x: playerPos.x, z: playerPos.z, isPlayer: true };
        nearestDistSq = playerDistSq;
      }

      // Check other NPCs for faction warfare
      for (const other of this.npcs) {
        if (other === npc || other.isDead) continue;
        if (factionsHostile(npc.faction, other.faction)) {
          const d2 = (other.x - npc.x) ** 2 + (other.z - npc.z) ** 2;
          if (d2 < npc.archetype.sight ** 2 && d2 < nearestDistSq && world.lineOfSight(npc.x, npc.z, other.x, other.z)) {
            nearestHostile = { x: other.x, z: other.z, isPlayer: false, id: other.id };
            nearestDistSq = d2;
          }
        }
      }

      if (nearestHostile) {
        npc.target = nearestHostile;
        npc.state = npc.archetype.kind === 'human' ? 'combat' : 'melee_charge';
      }

      // 2. State Machine execution
      switch (npc.state) {
        case 'idle':
        case 'patrol': {
          if (npc.stateTimer <= 0) {
            npc.rot = this.rng.range(0, Math.PI * 2);
            npc.stateTimer = this.rng.range(3, 7);
            npc.state = this.rng.chance(0.6) ? 'patrol' : 'idle';
          }
          if (npc.state === 'patrol') {
            const moveSpeed = npc.archetype.speed * 0.45 * delta;
            const nx = npc.x + Math.cos(npc.rot) * moveSpeed;
            const nz = npc.z + Math.sin(npc.rot) * moveSpeed;
            const resolved = world.resolveCircle({ x: nx, z: nz }, 0.45);
            npc.x = resolved.x;
            npc.z = resolved.z;
          }
          break;
        }

        case 'alert': {
          if (npc.target) {
            const dx = npc.target.x - npc.x;
            const dz = npc.target.z - npc.z;
            npc.rot = Math.atan2(dz, dx);
            const dist = Math.sqrt(dx * dx + dz * dz);
            if (dist > 2.0) {
              const moveSpeed = npc.archetype.speed * 0.7 * delta;
              const nx = npc.x + Math.cos(npc.rot) * moveSpeed;
              const nz = npc.z + Math.sin(npc.rot) * moveSpeed;
              const res = world.resolveCircle({ x: nx, z: nz }, 0.45);
              npc.x = res.x;
              npc.z = res.z;
            }
          }
          if (npc.stateTimer <= 0) {
            npc.state = 'patrol';
          }
          break;
        }

        case 'melee_charge': {
          // Mutants (Wolf, Boar, Ghoul) sprint directly towards target
          if (!npc.target) {
            npc.state = 'patrol';
            break;
          }
          const dx = npc.target.x - npc.x;
          const dz = npc.target.z - npc.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          npc.rot = Math.atan2(dz, dx);

          const meleeDef = npc.archetype.melee ?? { damage: 15, range: 1.4, cooldown: 1.0, bleed: 0.2 };
          if (dist <= meleeDef.range) {
            // Melee Strike!
            if (npc.shootCooldown <= 0) {
              npc.shootCooldown = meleeDef.cooldown;
              AudioEngine.playMutantRoar(npc.archetype.kind as 'wolf' | 'boar' | 'ghoul', npc.x, npc.z);
              if (npc.target.isPlayer) {
                const bleedRoll = this.rng.chance(meleeDef.bleed);
                onPlayerHit(meleeDef.damage, bleedRoll);
              } else if (npc.target.id) {
                const victim = this.npcs.find((n) => n.id === npc.target!.id);
                if (victim) victim.hp -= meleeDef.damage;
              }
            }
          } else {
            // Run to target
            const speed = npc.archetype.speed * delta;
            const nx = npc.x + Math.cos(npc.rot) * speed;
            const nz = npc.z + Math.sin(npc.rot) * speed;
            const res = world.resolveCircle({ x: nx, z: nz }, 0.5);
            npc.x = res.x;
            npc.z = res.z;
          }
          break;
        }

        case 'combat': {
          // Human shooter AI
          if (!npc.target) {
            npc.state = 'alert';
            npc.stateTimer = 4.0;
            break;
          }
          const dx = npc.target.x - npc.x;
          const dz = npc.target.z - npc.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          npc.rot = Math.atan2(dz, dx);

          // Strafe / keep distance (ideal ~12 units)
          if (dist > 14) {
            const spd = npc.archetype.speed * 0.7 * delta;
            const nx = npc.x + Math.cos(npc.rot) * spd;
            const nz = npc.z + Math.sin(npc.rot) * spd;
            const res = world.resolveCircle({ x: nx, z: nz }, 0.45);
            npc.x = res.x;
            npc.z = res.z;
          } else if (dist < 6) {
            // Backpedal slightly
            const spd = npc.archetype.speed * 0.5 * delta;
            const nx = npc.x - Math.cos(npc.rot) * spd;
            const nz = npc.z - Math.sin(npc.rot) * spd;
            const res = world.resolveCircle({ x: nx, z: nz }, 0.45);
            npc.x = res.x;
            npc.z = res.z;
          }

          // Reload check
          if (npc.magAmmo <= 0) {
            if (npc.reloadTimer <= 0) {
              npc.reloadTimer = 2.4;
            }
            break;
          }

          // Shoot at target if line of sight is clear
          if (npc.shootCooldown <= 0 && npc.reloadTimer <= 0) {
            const clearLos = world.lineOfSight(npc.x, npc.z, npc.target.x, npc.target.z);
            if (clearLos) {
              npc.shootCooldown = 0.35 * npc.archetype.accuracy;
              npc.magAmmo -= 1;

              // Spread deviation
              const spreadAngle = this.rng.range(-0.12, 0.12) * npc.archetype.accuracy;
              const aimAngle = npc.rot + spreadAngle;
              const shotDist = Math.min(dist + 2, 35);
              const targetShotX = npc.x + Math.cos(aimAngle) * shotDist;
              const targetShotZ = npc.z + Math.sin(aimAngle) * shotDist;

              const wepId = npc.archetype.weapons[0] ?? 'pm';
              const wepDef = getItem(wepId);
              const caliber = wepDef.weapon?.caliber ?? '9x18';
              AudioEngine.playGunshot(caliber, false, npc.x, npc.z);
              onBulletFired(npc.x, npc.z, targetShotX, targetShotZ, true);

              // Check if shot hits player
              if (npc.target.isPlayer) {
                const playerHitAngle = Math.atan2(playerPos.z - npc.z, playerPos.x - npc.x);
                if (Math.abs(aimAngle - playerHitAngle) < 0.1) {
                  // Hit player!
                  const ammoStats = getItem(`ammo_${caliber}_FMJ`).ammo ?? { caliber: '9x18', grade: 'FMJ', damage: 20, pen: 10, bleed: 0.2 };
                  const hitRes = resolveHit(ammoStats, ammoStats.damage, 2, 30, 30, dist, 25, () => this.rng.next());
                  if (hitRes.ricochet) AudioEngine.playRicochet(playerPos.x, playerPos.z);
                  else AudioEngine.playFleshHit(playerPos.x, playerPos.z);
                  onPlayerHit(hitRes.damage, hitRes.bleedApplied);
                }
              }
            }
          }
          break;
        }
      }

      // Sync 3D mesh position & rotation
      npc.meshGroup.position.set(npc.x, 0, npc.z);
      npc.meshGroup.rotation.y = -npc.rot + Math.PI / 2;
    }
  }

  /**
   * Applies damage to an NPC from player bullet or explosion.
   * Returns true if NPC died from this hit.
   */
  damageNpc(
    npcId: string,
    damage: number,
    armorDmg: number,
    attackerPos: { x: number; z: number }
  ): boolean {
    const npc = this.npcs.find((n) => n.id === npcId);
    if (!npc || npc.isDead) return false;

    npc.hp -= damage;
    npc.armorDur = Math.max(0, npc.armorDur - armorDmg);
    npc.target = { x: attackerPos.x, z: attackerPos.z, isPlayer: true };
    npc.state = npc.archetype.kind === 'human' ? 'combat' : 'melee_charge';

    if (npc.hp <= 0) {
      npc.isDead = true;
      npc.hp = 0;
      // Lie flat on ground (death corpse)
      npc.meshGroup.rotation.x = Math.PI / 2;
      npc.meshGroup.position.y = 0.15;
      return true;
    }
    return false;
  }
}
