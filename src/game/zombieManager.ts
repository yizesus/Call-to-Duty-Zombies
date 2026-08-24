import * as THREE from 'three';
import { BarrierInstance, ZombieInstance, DoorInstance } from '../types';
import { soundEngine } from '../audio/SoundEngine';

interface RagdollPart {
  mesh: THREE.Object3D;
  materials: THREE.Material[];
  velocity: THREE.Vector3;
  angularVelocity: THREE.Vector3;
}

interface Ragdoll {
  group: THREE.Group;
  parts: RagdollPart[];
  elapsed: number;
}

interface ElectricArc {
  group: THREE.Group;
  elapsed: number;
}

export class ZombieManager {
  private scene: THREE.Scene;
  public zombies: ZombieInstance[] = [];
  public currentRound: number = 1;
  public totalZombiesInRound: number = 6;
  public zombiesSpawnedSoFar: number = 0;
  public zombiesKilledInRound: number = 0;
  public isRoundActive: boolean = false;
  public isDogRound: boolean = false;
  public roundTransitionTimer: number = 0;
  public lastKillPosition: THREE.Vector3 | null = null;
  private spawnCooldown: number = 0;
  private nextId: number = 1;
  private mapId: string = 'der_riese';

  public setMap(mapId: string) {
    this.mapId = mapId;
  }

  // Visual blood particles
  private bloodParticles: THREE.Points | null = null;
  private bloodPositions: Float32Array;
  private bloodVelocities: Float32Array;
  private bloodLifetimes: Float32Array;
  private bloodCount = 500;
  private bloodIndex = 0;
  private bloodLifetime = 5;
  private lightningEffects: Array<{ group: THREE.Group; light: THREE.PointLight; elapsed: number }> = [];
  private electricArcs: ElectricArc[] = [];
  private ragdolls: Ragdoll[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    // Initialize blood particle system
    this.bloodPositions = new Float32Array(this.bloodCount * 3);
    this.bloodVelocities = new Float32Array(this.bloodCount * 3);
    this.bloodLifetimes = new Float32Array(this.bloodCount);

    const bloodGeo = new THREE.BufferGeometry();
    bloodGeo.setAttribute('position', new THREE.BufferAttribute(this.bloodPositions, 3));

    const bloodMat = new THREE.PointsMaterial({
      color: 0x991b1b,
      size: 0.12,
      transparent: true,
      opacity: 0.9,
    });
    this.bloodParticles = new THREE.Points(bloodGeo, bloodMat);
    this.scene.add(this.bloodParticles);
  }

  public startNewGame() {
    this.clearZombies();
    this.clearBloodParticles();
    this.currentRound = 1;
    this.setupRound(1);
  }

  private clearBloodParticles() {
    this.bloodPositions.fill(0);
    this.bloodVelocities.fill(0);
    this.bloodLifetimes.fill(0);
    this.bloodIndex = 0;

    if (this.bloodParticles) {
      const position = this.bloodParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
      position.needsUpdate = true;
    }
  }

  public skipRound(targetRound?: number): number {
    this.clearZombies();
    const nextRound = targetRound && targetRound > 0 ? Math.floor(targetRound) : this.currentRound + 1;
    this.setupRound(nextRound);
    return nextRound;
  }

  public setupRound(roundNumber: number) {
    this.currentRound = roundNumber;
    this.isDogRound = roundNumber % 5 === 0;
    this.totalZombiesInRound = this.isDogRound
      ? Math.min(24, 6 + roundNumber * 2)
      : Math.floor(6 + roundNumber * 4.5 + Math.pow(roundNumber, 1.2));

    this.zombiesSpawnedSoFar = 0;
    this.zombiesKilledInRound = 0;
    this.isRoundActive = true;
    this.roundTransitionTimer = 0;

    soundEngine.playRoundStart(this.isDogRound);
  }

  public calculateZombieHealth(round: number): number {
    if (this.isDogRound) return Math.min(400, 100 + round * 25);
    // Authentic CoD round formula
    if (round <= 9) {
      return 150 + (round - 1) * 100;
    } else {
      return Math.floor(950 * Math.pow(1.1, round - 9));
    }
  }

  private getZombieAttackCooldown(): number {
    const fiveRoundSteps = Math.floor((this.currentRound - 1) / 5);
    return Math.max(0.9, 1.8 - fiveRoundSteps * 0.15);
  }

  public spawnZombie(spawnPos: THREE.Vector3, isDog = false, targetBarrierId?: number) {
    const group = new THREE.Group();
    group.position.copy(spawnPos);

    const maxHp = this.calculateZombieHealth(this.currentRound);
    let speed = 1.8 + Math.min(4.5, this.currentRound * 0.25); // Walk -> jog -> sprint
    if (isDog) speed = 5.8;

    if (isDog) {
      // Create Hellhound 3D Model
      const houndMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7 });
      const fireMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.2 });

      const houndBody = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 1.4), houndMat);
      houndBody.position.y = 0.6;
      houndBody.name = 'torso';
      group.add(houndBody);

      const houndHead = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.6), houndMat);
      houndHead.position.set(0, 0.9, 0.8);
      houndHead.name = 'head';
      group.add(houndHead);

      // Glowing fiery eyes
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), fireMat);
      eyeL.position.set(-0.15, 0.95, 1.12);
      eyeL.name = 'head';
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), fireMat);
      eyeR.position.set(0.15, 0.95, 1.12);
      eyeR.name = 'head';
      group.add(eyeL, eyeR);
    } else {
      // Create Authentic Nazi Zombie 3D Model with Yellow Glowing Eyes & Tattered Uniform
      const skinMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
      const uniformMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 });
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 2.0,
      });

      // Torso
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.4), uniformMat);
      torso.position.y = 1.4;
      torso.name = 'torso';
      group.add(torso);

      // Head (Headshot target!)
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.5), skinMat);
      head.position.set(0, 2.15, 0);
      head.name = 'head';
      group.add(head);

      // Yellow glowing Nazi Zombie eyes
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
      eyeL.position.set(-0.14, 2.18, 0.26);
      eyeL.name = 'head';
      const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
      eyeR.position.set(0.14, 2.18, 0.26);
      eyeR.name = 'head';
      group.add(eyeL, eyeR);

      // Arms reaching forward (classic zombie pose)
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.24), skinMat);
      armL.position.set(-0.52, 1.4, 0.35);
      armL.rotation.x = -Math.PI / 3;
      armL.name = 'armL';

      const armR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.24), skinMat);
      armR.position.set(0.52, 1.4, 0.35);
      armR.rotation.x = -Math.PI / 3;
      armR.name = 'armR';
      group.add(armL, armR);

      // Legs
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.3), uniformMat);
      legL.position.set(-0.24, 0.45, 0);
      legL.name = 'legL';

      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.3), uniformMat);
      legR.position.set(0.24, 0.45, 0);
      legR.name = 'legR';
      group.add(legL, legR);
    }

    this.scene.add(group);

    const zombie: ZombieInstance = {
      id: this.nextId++,
      mesh: group,
      health: maxHp,
      maxHealth: maxHp,
      speed,
      isDog,
      isCrawler: false,
      isAttacking: false,
      attackCooldown: 0,
      attackWindupTimer: 0,
      attackPending: false,
      attackAnimationTimer: 0,
      walkCycle: Math.random() * 10,
      position: { x: spawnPos.x, y: 0, z: spawnPos.z },
      targetBarrierId,
    };

    this.zombies.push(zombie);
    this.zombiesSpawnedSoFar++;
  }

  public emitBloodParticles(position: THREE.Vector3, isHeadshot: boolean = false) {
    const count = isHeadshot ? 35 : 15;
    for (let i = 0; i < count; i++) {
      const idx = (this.bloodIndex + i) % this.bloodCount;
      this.bloodPositions[idx * 3] = position.x + (Math.random() - 0.5) * 0.2;
      this.bloodPositions[idx * 3 + 1] = position.y + (Math.random() - 0.5) * 0.2;
      this.bloodPositions[idx * 3 + 2] = position.z + (Math.random() - 0.5) * 0.2;

      this.bloodVelocities[idx * 3] = (Math.random() - 0.5) * 4;
      this.bloodVelocities[idx * 3 + 1] = Math.random() * 4 + 1;
      this.bloodVelocities[idx * 3 + 2] = (Math.random() - 0.5) * 4;
      this.bloodLifetimes[idx] = this.bloodLifetime;
    }
    this.bloodIndex = (this.bloodIndex + count) % this.bloodCount;
  }

  private getZone(pos: THREE.Vector3): string {
    if (this.mapId === 'nacht_der_untoten') {
      if (pos.y >= 3.2) return 'nacht_upstairs';
      if (pos.x > 10.0) return 'nacht_help';
      return 'nacht_spawn';
    }

    if (pos.z > 12.5) {
      if (pos.x < -17.5) return 'lab';
      return 'courtyard';
    } else if (pos.z < -11.5) {
      return 'balcony';
    }
    return 'spawn';
  }

  private getFloorY(x: number, z: number, currentY: number = 0): number {
    if (this.mapId === 'nacht_der_untoten') {
      // Spawn stairs
      if (x >= -10.5 && x <= -6.5 && z >= -11.5 && z <= -3.0) {
        const t = (z - (-11.0)) / 8.0;
        return Math.max(0, Math.min(1, t)) * 4.5;
      }
      // Help stairs
      if (x >= 23.5 && x <= 27.5 && z >= 3.0 && z <= 11.5) {
        const t = (11.0 - z) / 8.0;
        return Math.max(0, Math.min(1, t)) * 4.5;
      }
      // Upstairs floor vs floor hole
      if (currentY >= 3.0 && x >= -12.0 && x <= 32.0 && z >= -12.0 && z <= 12.0) {
        if (x > 0.0 && x < 20.0 && z > -6.0 && z < 6.0) {
          return 0; // Central overlook floor hole
        }
        return 4.5;
      }
      return 0;
    }

    let floorY = 0;
    if (x >= 2.0 && x <= 6.0 && z <= -12.0 && z >= -21.0) {
      const t = (-12.0 - z) / 9.0;
      floorY = Math.max(0, Math.min(1, t)) * 4.5;
    } else if (
      (z < -21.0 && x >= -18.0 && x <= 6.0) ||
      (z <= -12.0 && x >= -18.0 && x <= 2.0)
    ) {
      floorY = 4.5;
    }
    return floorY;
  }

  private getRandomHellhoundSpawn(
    doors: DoorInstance[],
    colliders: THREE.Box3[]
  ): THREE.Vector3 {
    if (this.mapId === 'nacht_der_untoten') {
      const regions = [
        { minX: -10, maxX: 8, minZ: -10, maxZ: 10, y: 0 },
      ];
      if (doors.find(d => d.id === 101)?.isUnlocked) {
        regions.push({ minX: 12, maxX: 30, minZ: -10, maxZ: 10, y: 0 });
      }
      if (doors.find(d => d.id === 102 || d.id === 103)?.isUnlocked) {
        regions.push({ minX: -10, maxX: 30, minZ: -10, maxZ: 10, y: 4.5 });
      }

      for (let attempt = 0; attempt < 24; attempt++) {
        const region = regions[Math.floor(Math.random() * regions.length)];
        const spawn = new THREE.Vector3(
          region.minX + Math.random() * (region.maxX - region.minX),
          region.y,
          region.minZ + Math.random() * (region.maxZ - region.minZ)
        );
        const blocked = colliders.some(box =>
          spawn.x > box.min.x - 0.6 &&
          spawn.x < box.max.x + 0.6 &&
          spawn.z > box.min.z - 0.6 &&
          spawn.z < box.max.z + 0.6 &&
          spawn.y + 2.4 > box.min.y &&
          spawn.y < box.max.y
        );
        if (!blocked) return spawn;
      }
      return new THREE.Vector3(0, 0, 0);
    }

    const regions = [
      { minX: -10, maxX: 10, minZ: -10, maxZ: 10, y: 0 },
    ];
    if (doors.find(d => d.id === 1)?.isUnlocked) {
      regions.push({ minX: -14, maxX: 14, minZ: 15, maxZ: 41, y: 0 });
    }
    if (doors.find(d => d.id === 2)?.isUnlocked) {
      regions.push({ minX: -16, maxX: 1, minZ: -26, maxZ: -14, y: 4.5 });
    }
    if (doors.find(d => d.id === 3)?.isUnlocked) {
      regions.push({ minX: -34, maxX: -20, minZ: 18, maxZ: 42, y: 0 });
    }

    for (let attempt = 0; attempt < 24; attempt++) {
      const region = regions[Math.floor(Math.random() * regions.length)];
      const spawn = new THREE.Vector3(
        region.minX + Math.random() * (region.maxX - region.minX),
        region.y,
        region.minZ + Math.random() * (region.maxZ - region.minZ)
      );
      const blocked = colliders.some(box =>
        spawn.x > box.min.x - 0.6 &&
        spawn.x < box.max.x + 0.6 &&
        spawn.z > box.min.z - 0.6 &&
        spawn.z < box.max.z + 0.6 &&
        spawn.y + 2.4 > box.min.y &&
        spawn.y < box.max.y
      );
      if (!blocked) return spawn;
    }

    return new THREE.Vector3(0, 0, 0);
  }

  private createHellhoundSpawnEffect(position: THREE.Vector3) {
    const group = new THREE.Group();
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 5; i++) {
      points.push(new THREE.Vector3(
        (Math.random() - 0.5) * 0.8,
        i * 0.8,
        (Math.random() - 0.5) * 0.8
      ));
    }
    const bolt = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 1 })
    );
    group.add(bolt);
    group.position.copy(position);
    this.scene.add(group);

    const light = new THREE.PointLight(0xbfdbfe, 18, 10);
    light.position.copy(position);
    light.position.y += 2;
    this.scene.add(light);
    this.lightningEffects.push({ group, light, elapsed: 0 });
    soundEngine.playHellhoundSpawn();
  }

  public createElectricArc(start: THREE.Vector3, end: THREE.Vector3, heightOffset = 1.1) {
    const group = new THREE.Group();
    const points: THREE.Vector3[] = [];
    const arcStart = start.clone();
    const arcEnd = end.clone();
    arcStart.y += heightOffset;
    arcEnd.y += heightOffset;
    const segmentCount = 7;

    for (let i = 0; i <= segmentCount; i++) {
      const point = arcStart.clone().lerp(arcEnd, i / segmentCount);
      if (i > 0 && i < segmentCount) {
        point.x += (Math.random() - 0.5) * 0.7;
        point.y += (Math.random() - 0.5) * 0.7;
        point.z += (Math.random() - 0.5) * 0.7;
      }
      points.push(point.clone().sub(arcStart));
    }

    const bolt = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 1 })
    );
    group.add(bolt);
    group.position.copy(arcStart);
    this.scene.add(group);

    if (this.electricArcs.length >= 12) {
      const oldest = this.electricArcs.shift();
      if (oldest) {
        this.scene.remove(oldest.group);
        const oldBolt = oldest.group.children[0] as THREE.Line;
        oldBolt.geometry.dispose();
        (oldBolt.material as THREE.Material).dispose();
      }
    }
    this.electricArcs.push({ group, elapsed: 0 });
  }

  private createRagdoll(zombie: ZombieInstance) {
    const group = new THREE.Group();
    group.position.copy(zombie.mesh.position);
    const parts: RagdollPart[] = [];
    const impulse = new THREE.Vector3((Math.random() - 0.5) * 2.4, 2.2 + Math.random() * 1.6, (Math.random() - 0.5) * 2.4);

    while (zombie.mesh.children.length > 0) {
      const mesh = zombie.mesh.children[0];
      zombie.mesh.remove(mesh);
      group.add(mesh);
      const materials: THREE.Material[] = [];
      mesh.traverse((child) => {
        if (!(child as THREE.Mesh).isMesh) return;
        const material = (child as THREE.Mesh).material;
        const meshMaterials = Array.isArray(material) ? material : [material];
        meshMaterials.forEach((entry) => {
          entry.transparent = true;
          entry.opacity = 1;
          entry.depthWrite = false;
          entry.needsUpdate = true;
          materials.push(entry);
        });
      });
      parts.push({
        mesh,
        materials,
        velocity: impulse.clone().multiplyScalar(0.7 + Math.random() * 0.6),
        angularVelocity: new THREE.Vector3(
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 8
        ),
      });
    }

    this.scene.add(group);
    if (this.ragdolls.length >= 12) {
      const oldest = this.ragdolls.shift();
      if (oldest) this.disposeRagdoll(oldest);
    }
    this.ragdolls.push({ group, parts, elapsed: 0 });
  }

  private disposeRagdoll(ragdoll: Ragdoll) {
    this.scene.remove(ragdoll.group);
    ragdoll.parts.forEach((part) => {
      part.mesh.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) (child as THREE.Mesh).geometry.dispose();
      });
      part.materials.forEach((material) => material.dispose());
    });
  }

  private updateRagdolls(delta: number) {
    for (let i = this.ragdolls.length - 1; i >= 0; i--) {
      const ragdoll = this.ragdolls[i];
      ragdoll.elapsed += delta;
      const floorY = this.getFloorY(ragdoll.group.position.x, ragdoll.group.position.z);
      const fadeOpacity = Math.max(0, 1 - ragdoll.elapsed / 4.5);

      for (const part of ragdoll.parts) {
        part.materials.forEach((material) => {
          material.opacity = fadeOpacity;
        });
        part.velocity.y -= 14 * delta;
        part.velocity.multiplyScalar(Math.max(0, 1 - delta * 0.8));
        part.mesh.position.addScaledVector(part.velocity, delta);
        part.mesh.rotation.x += part.angularVelocity.x * delta;
        part.mesh.rotation.y += part.angularVelocity.y * delta;
        part.mesh.rotation.z += part.angularVelocity.z * delta;
        part.angularVelocity.multiplyScalar(Math.max(0, 1 - delta * 2.5));

        const lowestPoint = ragdoll.group.position.y + part.mesh.position.y - 0.45;
        if (lowestPoint < floorY) {
          part.mesh.position.y += floorY - lowestPoint;
          part.velocity.y = Math.abs(part.velocity.y) * 0.25;
          part.velocity.x *= 0.72;
          part.velocity.z *= 0.72;
          part.angularVelocity.multiplyScalar(0.7);
        }
      }

      if (ragdoll.elapsed >= 5) {
        this.disposeRagdoll(ragdoll);
        this.ragdolls.splice(i, 1);
      }
    }
  }

  private moveWithWallCollision(
    mesh: THREE.Object3D,
    deltaX: number,
    deltaZ: number,
    colliders: THREE.Box3[],
    radius = 0.38
  ) {
    const zFeetY = mesh.position.y;
    const zHeadY = mesh.position.y + 1.8;

    // Test X Axis
    if (Math.abs(deltaX) > 0.0001) {
      const testX = mesh.position.x + deltaX;
      let collideX = false;
      for (const box of colliders) {
        if ((box as any).isBarrier) continue;
        if (zFeetY <= box.max.y && zHeadY >= box.min.y) {
          if (
            testX + radius > box.min.x &&
            testX - radius < box.max.x &&
            mesh.position.z + radius > box.min.z &&
            mesh.position.z - radius < box.max.z
          ) {
            collideX = true;
            break;
          }
        }
      }
      if (!collideX) mesh.position.x = testX;
    }

    // Test Z Axis
    if (Math.abs(deltaZ) > 0.0001) {
      const testZ = mesh.position.z + deltaZ;
      let collideZ = false;
      for (const box of colliders) {
        if ((box as any).isBarrier) continue;
        if (zFeetY <= box.max.y && zHeadY >= box.min.y) {
          if (
            mesh.position.x + radius > box.min.x &&
            mesh.position.x - radius < box.max.x &&
            testZ + radius > box.min.z &&
            testZ - radius < box.max.z
          ) {
            collideZ = true;
            break;
          }
        }
      }
      if (!collideZ) mesh.position.z = testZ;
    }

    mesh.position.y = this.getFloorY(mesh.position.x, mesh.position.z, mesh.position.y);
  }

  public cancelAllAttacks() {
    for (const z of this.zombies) {
      z.isAttacking = false;
      z.attackPending = false;
      z.attackWindupTimer = 0;
      z.attackAnimationTimer = 0;
      z.attackCooldown = Math.max(z.attackCooldown, 3.0);
    }
  }

  public repelZombiesFrom(
    origin: THREE.Vector3,
    radius: number,
    pushDistance: number,
    colliders: THREE.Box3[]
  ) {
    for (const z of this.zombies) {
      const zPos = z.mesh.position;
      const dx = zPos.x - origin.x;
      const dz = zPos.z - origin.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.max(0.01, Math.sqrt(distSq));
        let dirX = dx / dist;
        let dirZ = dz / dist;
        if (dist < 0.1) {
          const angle = (z.id * 1.618) % (Math.PI * 2);
          dirX = Math.cos(angle);
          dirZ = Math.sin(angle);
        }

        // Cancel any pending attacks
        z.isAttacking = false;
        z.attackPending = false;
        z.attackWindupTimer = 0;
        z.attackAnimationTimer = 0;
        z.attackCooldown = 3.0;

        // Push away with wall collision
        const pushAmount = Math.max(1.8, pushDistance * (1 - dist / radius));
        const zRadius = z.isDog ? 0.35 : 0.38;
        this.moveWithWallCollision(z.mesh, dirX * pushAmount, dirZ * pushAmount, colliders, zRadius);

        // Turn away from player
        z.mesh.lookAt(z.mesh.position.x + dirX, z.mesh.position.y, z.mesh.position.z + dirZ);
      }
    }
  }

  public update(
    delta: number,
    playerPos: THREE.Vector3,
    barriers: BarrierInstance[],
    colliders: THREE.Box3[],
    doors: DoorInstance[],
    spawnPoints: THREE.Vector3[],
    onZombieAttackPlayer: (damage: number) => void,
    onRoundComplete: (round: number, isDogRound: boolean, dropPosition: THREE.Vector3 | null) => void,
    isQuickReviveActive: boolean = false
  ) {
    // Spawning pacing logic
    if (this.isRoundActive && this.zombiesSpawnedSoFar < this.totalZombiesInRound) {
      this.spawnCooldown -= delta;
      const maxConcurrent = Math.min(24, 6 + this.currentRound * 2);
      if (this.spawnCooldown <= 0 && this.zombies.length < maxConcurrent) {
        
        // Strict Zone-based spawn logic
        const playerZone = this.getZone(playerPos);

        const activeSpawns: THREE.Vector3[] = this.isDogRound
          ? [this.getRandomHellhoundSpawn(doors, colliders)]
          : [];

        if (!this.isDogRound) {
          if (this.mapId === 'nacht_der_untoten') {
            const doorHelp = doors.find(d => d.id === 101);
            const doorStairs1 = doors.find(d => d.id === 102);
            const doorStairs2 = doors.find(d => d.id === 103);
            const spawnRoomPoints = [spawnPoints[0], spawnPoints[1], spawnPoints[2]].filter(Boolean);
            const helpRoomPoints = [spawnPoints[3], spawnPoints[4]].filter(Boolean);
            const upstairsPoints = [spawnPoints[5]].filter(Boolean);

            if (playerZone === 'nacht_spawn') {
              activeSpawns.push(...spawnRoomPoints);
              if (doorHelp?.isUnlocked) activeSpawns.push(...helpRoomPoints);
              if (doorStairs1?.isUnlocked || doorStairs2?.isUnlocked) activeSpawns.push(...upstairsPoints);
            } else if (playerZone === 'nacht_help') {
              activeSpawns.push(...helpRoomPoints);
              if (doorHelp?.isUnlocked) activeSpawns.push(...spawnRoomPoints);
              if (doorStairs2?.isUnlocked) activeSpawns.push(...upstairsPoints);
            } else if (playerZone === 'nacht_upstairs') {
              activeSpawns.push(...upstairsPoints);
              if (doorStairs1?.isUnlocked) activeSpawns.push(...spawnRoomPoints);
              if (doorStairs2?.isUnlocked) activeSpawns.push(...helpRoomPoints);
            }
          } else {
            const door1 = doors.find(d => d.id === 1); // Courtyard door
            const door2 = doors.find(d => d.id === 2); // Balcony debris
            const door3 = doors.find(d => d.id === 3); // Lab door
            
            const spawnRoomPoints = [spawnPoints[0], spawnPoints[1]].filter(Boolean);
            const courtyardPoints = [spawnPoints[2], spawnPoints[3]].filter(Boolean);
            const labPoints = [spawnPoints[4], spawnPoints[5]].filter(Boolean);

            if (playerZone === 'spawn' || playerZone === 'balcony') {
              activeSpawns.push(...spawnRoomPoints);
              if (door1?.isUnlocked) activeSpawns.push(...courtyardPoints);
            } else if (playerZone === 'courtyard') {
              activeSpawns.push(...courtyardPoints);
              activeSpawns.push(...spawnRoomPoints); // Always connected
              if (door3?.isUnlocked) activeSpawns.push(...labPoints);
            } else if (playerZone === 'lab') {
              activeSpawns.push(...labPoints);
              if (door3?.isUnlocked) activeSpawns.push(...courtyardPoints);
              // Don't spawn in spawn room if player is in the lab to prevent cross-map pathing
            }
          }
        }

        // Prefer spawn points that are somewhat close to the player to avoid long travel times
        let validSpawns = activeSpawns.filter(s => s.distanceTo(playerPos) < 45);
        if (validSpawns.length === 0) validSpawns = activeSpawns;

        const spawn = validSpawns[Math.floor(Math.random() * validSpawns.length)];

        let closestBarrierId: number | undefined = undefined;
        let minDist = Infinity;
        for (const b of barriers) {
           const dist = spawn.distanceTo(new THREE.Vector3(b.position.x, 0, b.position.z));
           if (dist < minDist) {
             minDist = dist;
             closestBarrierId = b.id;
           }
        }
        this.spawnZombie(spawn, this.isDogRound, this.isDogRound ? undefined : closestBarrierId);
        if (this.isDogRound) this.createHellhoundSpawnEffect(spawn);
        this.spawnCooldown = Math.max(0.8, 3.5 - this.currentRound * 0.1);
      }
    }

    // Check round completion
    if (
      this.isRoundActive &&
      this.zombiesSpawnedSoFar >= this.totalZombiesInRound &&
      this.zombies.length === 0
    ) {
      this.isRoundActive = false;
      this.roundTransitionTimer = 7.0; // 7 seconds intermission
      soundEngine.playRoundEnd();
      const dropPos = this.lastKillPosition ? this.lastKillPosition.clone() : null;
      onRoundComplete(this.currentRound, this.isDogRound, dropPos);
    }

    // Intermission countdown
    if (!this.isRoundActive) {
      this.roundTransitionTimer -= delta;
      if (this.roundTransitionTimer <= 0) {
        this.setupRound(this.currentRound + 1);
      }
    }

    // Update Blood particles physics
    if (this.bloodParticles) {
      const posAttr = this.bloodParticles.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.bloodCount; i++) {
        if (this.bloodLifetimes[i] > 0) {
          this.bloodLifetimes[i] = Math.max(0, this.bloodLifetimes[i] - delta);
          if (this.bloodLifetimes[i] <= 0) {
            this.bloodPositions[i * 3] = 0;
            this.bloodPositions[i * 3 + 1] = 0;
            this.bloodPositions[i * 3 + 2] = 0;
            this.bloodVelocities[i * 3] = 0;
            this.bloodVelocities[i * 3 + 1] = 0;
            this.bloodVelocities[i * 3 + 2] = 0;
            continue;
          }
        }

        if (this.bloodLifetimes[i] > 0 && this.bloodPositions[i * 3 + 1] > 0.05) {
          this.bloodVelocities[i * 3 + 1] -= 9.8 * delta; // Gravity
          this.bloodPositions[i * 3] += this.bloodVelocities[i * 3] * delta;
          this.bloodPositions[i * 3 + 1] += this.bloodVelocities[i * 3 + 1] * delta;
          this.bloodPositions[i * 3 + 2] += this.bloodVelocities[i * 3 + 2] * delta;
        }
      }
      posAttr.needsUpdate = true;
    }

    for (let i = this.lightningEffects.length - 1; i >= 0; i--) {
      const effect = this.lightningEffects[i];
      effect.elapsed += delta;
      effect.light.intensity = effect.elapsed < 0.08 ? 18 : 6;
      const bolt = effect.group.children[0] as THREE.Line;
      (bolt.material as THREE.LineBasicMaterial).opacity = Math.max(0, 1 - effect.elapsed / 0.28);
      if (effect.elapsed >= 0.28) {
        this.scene.remove(effect.group);
        this.scene.remove(effect.light);
        bolt.geometry.dispose();
        (bolt.material as THREE.Material).dispose();
        this.lightningEffects.splice(i, 1);
      }
    }

    for (let i = this.electricArcs.length - 1; i >= 0; i--) {
      const arc = this.electricArcs[i];
      arc.elapsed += delta;
      const bolt = arc.group.children[0] as THREE.Line;
      const opacity = Math.max(0, 1 - arc.elapsed / 0.25);
      (bolt.material as THREE.LineBasicMaterial).opacity = opacity;
      if (arc.elapsed >= 0.25) {
        this.scene.remove(arc.group);
        bolt.geometry.dispose();
        (bolt.material as THREE.Material).dispose();
        this.electricArcs.splice(i, 1);
      }
    }

    this.updateRagdolls(delta);

    // Update active zombies
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const zMesh = z.mesh;

      z.attackCooldown -= delta;
      z.attackWindupTimer = Math.max(0, z.attackWindupTimer - delta);
      z.attackAnimationTimer = Math.max(0, z.attackAnimationTimer - delta);
      z.isAttacking = z.attackAnimationTimer > 0;

      // ----------------------------------------------------
      // A. WINDOW VAULTING / CLIMBING ANIMATION SEQUENCE
      // ----------------------------------------------------
      if (z.isVaultingWindow && z.vaultStartPos && z.vaultEndPos) {
        z.vaultProgress = (z.vaultProgress || 0) + delta / (z.vaultDuration || 1.35);
        const p = Math.min(1.0, Math.max(0.0, z.vaultProgress));
        
        // Smooth S-curve easing
        const smoothP = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        zMesh.position.x = z.vaultStartPos.x + (z.vaultEndPos.x - z.vaultStartPos.x) * smoothP;
        zMesh.position.z = z.vaultStartPos.z + (z.vaultEndPos.z - z.vaultStartPos.z) * smoothP;
        
        // Parabolic mantle arc over window sill
        const arcY = Math.sin(p * Math.PI) * 1.15;
        zMesh.position.y = z.vaultStartPos.y + arcY;
        
        // Look towards vault destination into room
        zMesh.lookAt(z.vaultEndPos.x, zMesh.position.y, z.vaultEndPos.z);

        // Limb kinematics while climbing through the square window opening
        if (!z.isDog) {
          const legL = zMesh.getObjectByName('legL');
          const legR = zMesh.getObjectByName('legR');
          const armL = zMesh.getObjectByName('armL');
          const armR = zMesh.getObjectByName('armR');
          const torso = zMesh.getObjectByName('torso');

          if (p < 0.35) {
            // Phase 1: Reaching out hands and planting onto the window sill ledge
            const sub = p / 0.35;
            if (armL) armL.rotation.set(-Math.PI / 2.2 + sub * 0.35, 0, -0.25);
            if (armR) armR.rotation.set(-Math.PI / 2.2 - sub * 0.35, 0, 0.25);
            if (torso) torso.rotation.set(sub * 0.38, 0, 0);
            if (legL) legL.rotation.set(sub * 0.75, 0, 0);
            if (legR) legR.rotation.set(-sub * 0.45, 0, 0);
          } else if (p < 0.75) {
            // Phase 2: Torso hoisted through square window frame, legs swinging over sill
            const sub = (p - 0.35) / 0.40;
            if (armL) armL.rotation.set(-0.35 - Math.sin(sub * Math.PI) * 0.55, 0, -0.15);
            if (armR) armR.rotation.set(-0.35 - Math.sin(sub * Math.PI) * 0.55, 0, 0.15);
            if (torso) torso.rotation.set(0.38 + Math.sin(sub * Math.PI) * 0.22, 0, 0);
            if (legL) legL.rotation.set(1.45 - sub * 1.65, 0, 0); // Lead leg crests sill and extends for landing
            if (legR) legR.rotation.set(-0.45 + sub * 1.55, 0, 0); // Trail leg hoists over
          } else {
            // Phase 3: Landing on inside floor and resuming upright stance
            const sub = (p - 0.75) / 0.25;
            if (torso) torso.rotation.set(0.38 * (1 - sub), 0, 0);
            if (legL) legL.rotation.set(-0.2 * (1 - sub), 0, 0);
            if (legR) legR.rotation.set(1.1 * (1 - sub), 0, 0);
            if (armL) armL.rotation.set(-Math.PI / 3 + 0.3 * (1 - sub), 0, 0);
            if (armR) armR.rotation.set(-Math.PI / 3 + 0.3 * (1 - sub), 0, 0);
          }
        } else {
          // Hellhound leap through window
          const torso = zMesh.getObjectByName('torso');
          if (torso) torso.rotation.x = Math.sin((p - 0.5) * Math.PI) * 0.6;
        }

        if (p >= 1.0) {
          // Vault complete!
          z.isVaultingWindow = false;
          z.targetBarrierId = undefined;
          zMesh.position.set(z.vaultEndPos.x, z.vaultEndPos.y, z.vaultEndPos.z);
          
          if (!z.isDog) {
            const legL = zMesh.getObjectByName('legL');
            const legR = zMesh.getObjectByName('legR');
            const armL = zMesh.getObjectByName('armL');
            const armR = zMesh.getObjectByName('armR');
            const torso = zMesh.getObjectByName('torso');
            if (legL) legL.rotation.set(0, 0, 0);
            if (legR) legR.rotation.set(0, 0, 0);
            if (armL) armL.rotation.set(-Math.PI / 3, 0, 0);
            if (armR) armR.rotation.set(-Math.PI / 3, 0, 0);
            if (torso) torso.rotation.set(0, 0, 0);
          }
        }

        // Sync position data
        z.position.x = zMesh.position.x;
        z.position.y = zMesh.position.y;
        z.position.z = zMesh.position.z;
        continue;
      }

      // ----------------------------------------------------
      // B. BARRIER TARGETING & TEAR DOWN DETECTION
      // ----------------------------------------------------
      let targetPos = playerPos;
      let blockedByBarrier: BarrierInstance | null = null;
      let isTargetingBarrier = false;

      if (!z.isDog && z.targetBarrierId !== undefined) {
        const tb = barriers.find(b => b.id === z.targetBarrierId);
        if (tb) {
          const forwardX = Math.sin(tb.rotation);
          const forwardZ = Math.cos(tb.rotation);
          const outsideX = tb.position.x - forwardX * 1.5;
          const outsideZ = tb.position.z - forwardZ * 1.5;
          const barrierDist = new THREE.Vector3(zMesh.position.x, 0, zMesh.position.z).distanceTo(
            new THREE.Vector3(tb.position.x, 0, tb.position.z)
          );

          if (tb.planks > 0) {
            if (barrierDist < 2.3) {
              // Reached barrier and planks remain -> stop and tear them down
              blockedByBarrier = tb;
            } else {
              // Move towards barrier outside point
              targetPos = new THREE.Vector3(outsideX, tb.position.y, outsideZ);
              isTargetingBarrier = true;
            }
          } else {
            // Planks are destroyed (0 planks)! Trigger climb-through animation!
            const baseY = tb.position.y >= 4.0 ? 4.5 : 0;
            z.isVaultingWindow = true;
            z.vaultProgress = 0;
            z.vaultDuration = z.isDog ? 0.85 : 1.35;
            z.vaultStartPos = {
              x: tb.position.x - forwardX * 1.4,
              y: baseY,
              z: tb.position.z - forwardZ * 1.4,
            };
            z.vaultEndPos = {
              x: tb.position.x + forwardX * 1.5,
              y: baseY,
              z: tb.position.z + forwardZ * 1.5,
            };
            z.vaultBarrierId = tb.id;
            soundEngine.playZombieVaultWindow();

            // Set immediate position to start of vault
            zMesh.position.set(z.vaultStartPos.x, z.vaultStartPos.y, z.vaultStartPos.z);
            z.position.x = zMesh.position.x;
            z.position.y = zMesh.position.y;
            z.position.z = zMesh.position.z;
            continue;
          }
        } else {
          z.targetBarrierId = undefined;
        }
      }

      if (isQuickReviveActive) {
        // Quick Revive active: Stand completely still and do not attack or damage the player
        z.isAttacking = false;
        z.attackPending = false;
        z.attackWindupTimer = 0;
        z.attackAnimationTimer = 0;
        z.attackCooldown = Math.max(z.attackCooldown, 3.0);

        // Face towards the player while standing still in place
        const dx = playerPos.x - zMesh.position.x;
        const dz = playerPos.z - zMesh.position.z;
        if (dx * dx + dz * dz > 0.01) {
          zMesh.lookAt(playerPos.x, zMesh.position.y, playerPos.z);
        }

        // Idle standing posture (no walking/running limb movements)
        if (!z.isDog) {
          const legL = zMesh.getObjectByName('legL');
          const legR = zMesh.getObjectByName('legR');
          const armL = zMesh.getObjectByName('armL');
          const armR = zMesh.getObjectByName('armR');

          if (legL && legR) {
            legL.rotation.x = 0;
            legR.rotation.x = 0;
          }
          if (armL && armR) {
            const idleBreathe = Math.sin(performance.now() * 0.003 + z.id) * 0.05;
            armL.rotation.x = -Math.PI / 3 + idleBreathe;
            armR.rotation.x = -Math.PI / 3 - idleBreathe;
          }
        }
      } else if (blockedByBarrier) {
        // Tear down plank
        zMesh.lookAt(blockedByBarrier.position.x, zMesh.position.y, blockedByBarrier.position.z);

        if (z.attackCooldown <= 0) {
          blockedByBarrier.planks--;
          if (blockedByBarrier.plankMeshes[blockedByBarrier.planks]) {
            blockedByBarrier.plankMeshes[blockedByBarrier.planks].visible = false;
          }
          soundEngine.playBarrierRepair();
          z.attackCooldown = 1.25;
          z.attackAnimationTimer = 0.45;
          z.isAttacking = true;
        }

        // Tearing down planks arm animation
        if (!z.isDog) {
          const armL = zMesh.getObjectByName('armL');
          const armR = zMesh.getObjectByName('armR');
          const legL = zMesh.getObjectByName('legL');
          const legR = zMesh.getObjectByName('legR');
          if (legL && legR) {
            legL.rotation.x = 0;
            legR.rotation.x = 0;
          }
          if (armL && armR) {
            const tearProgress = z.attackAnimationTimer > 0 ? 1 - z.attackAnimationTimer / 0.45 : 0;
            const ripMotion = Math.sin(tearProgress * Math.PI) * 1.3;
            armL.rotation.x = -Math.PI / 2.5 - ripMotion;
            armR.rotation.x = -Math.PI / 2.5 - ripMotion;
          }
        }
      } else {
        z.walkCycle += delta * (z.speed * 1.5);

        // Navigate towards player or waypoint
        let waypoint = new THREE.Vector3(targetPos.x, targetPos.y - 1.8, targetPos.z);
        
        if (!isTargetingBarrier) {
          const zombieZone = this.getZone(zMesh.position);
          const pZone = this.getZone(playerPos);
          if (zombieZone !== pZone) {
            if (this.mapId === 'nacht_der_untoten') {
              if (zombieZone === 'nacht_spawn' && pZone === 'nacht_help') {
                waypoint.set(10, zMesh.position.y, 0); // Doorway into Help Room
              } else if (zombieZone === 'nacht_help' && pZone === 'nacht_spawn') {
                waypoint.set(10, zMesh.position.y, 0); // Doorway into Spawn Room
              } else if (zombieZone === 'nacht_spawn' && pZone === 'nacht_upstairs') {
                waypoint.set(-8.5, zMesh.position.y, -10.5); // Base of Spawn stairs
              } else if (zombieZone === 'nacht_help' && pZone === 'nacht_upstairs') {
                waypoint.set(25.5, zMesh.position.y, 10.5); // Base of Help stairs
              } else if (zombieZone === 'nacht_upstairs' && pZone === 'nacht_spawn') {
                waypoint.set(-8.5, zMesh.position.y, -3.2); // Top of Spawn stairs
              } else if (zombieZone === 'nacht_upstairs' && pZone === 'nacht_help') {
                waypoint.set(25.5, zMesh.position.y, 3.2); // Top of Help stairs
              }
            } else {
              if (zombieZone === 'spawn' && (pZone === 'courtyard' || pZone === 'lab')) {
                waypoint.set(0, zMesh.position.y, 14); // Cross boundary into Courtyard
              } else if (zombieZone === 'courtyard' && (pZone === 'spawn' || pZone === 'balcony')) {
                waypoint.set(0, zMesh.position.y, 10); // Cross boundary into Spawn
              } else if (zombieZone === 'courtyard' && pZone === 'lab') {
                waypoint.set(-20, zMesh.position.y, 32); // Cross boundary into Lab
              } else if (zombieZone === 'lab' && (pZone === 'courtyard' || pZone === 'spawn' || pZone === 'balcony')) {
                waypoint.set(-15, zMesh.position.y, 32); // Cross boundary into Courtyard
              } else if (zombieZone === 'spawn' && pZone === 'balcony') {
                waypoint.set(4, zMesh.position.y, -15); // Cross boundary onto Stairs/Balcony
              } else if (zombieZone === 'balcony' && (pZone === 'spawn' || pZone === 'courtyard' || pZone === 'lab')) {
                waypoint.set(4, zMesh.position.y, -9); // Cross boundary into Spawn
              }
            }
          }
        }

        const realDistToPlayer = new THREE.Vector3(targetPos.x, targetPos.y - 1.8, targetPos.z).distanceTo(zMesh.position);
        
        const dirToWaypoint = new THREE.Vector3().subVectors(waypoint, zMesh.position);
        dirToWaypoint.y = 0;
        const distToWaypoint = dirToWaypoint.length();

        if (distToWaypoint > 0.1) {
          dirToWaypoint.normalize();

          // Apply crowd separation steering away from nearby zombies to fan out along path
          const separation = new THREE.Vector3();
          let neighbors = 0;
          const zCount = this.zombies.length;
          for (let k = 0; k < zCount; k++) {
            if (k === i) continue;
            const otherZ = this.zombies[k];
            const dx = zMesh.position.x - otherZ.mesh.position.x;
            const dz = zMesh.position.z - otherZ.mesh.position.z;
            const dSq = dx * dx + dz * dz;
            const repulseRadius = (z.isDog || otherZ.isDog) ? 1.0 : 1.3;
            if (dSq < repulseRadius * repulseRadius && dSq > 0.0001) {
              const d = Math.sqrt(dSq);
              const force = (repulseRadius - d) / repulseRadius;
              separation.x += (dx / d) * force;
              separation.z += (dz / d) * force;
              neighbors++;
            }
          }
          if (neighbors > 0) {
            separation.divideScalar(neighbors);
            dirToWaypoint.addScaledVector(separation, 1.3);
            if (dirToWaypoint.lengthSq() > 0.001) {
              dirToWaypoint.normalize();
            }
          }

          zMesh.lookAt(zMesh.position.x + dirToWaypoint.x, zMesh.position.y, zMesh.position.z + dirToWaypoint.z);

          // Attack player if within 3D swipe range (1.8 units)
          if (realDistToPlayer < 2.0 && !isTargetingBarrier) {
            if (z.attackCooldown <= 0 && z.attackWindupTimer <= 0) {
              z.attackWindupTimer = 0.45;
              z.attackPending = true;
              z.attackAnimationTimer = 0.65;
              z.attackCooldown = this.getZombieAttackCooldown();
              z.isAttacking = true;
            }

            if (z.attackWindupTimer <= 0 && z.attackPending) {
              soundEngine.playZombieAttack();
              const damage = z.isDog ? 60 : 50; // 2 hits without Juggernog = 100 dmg
              onZombieAttackPlayer(damage);
              z.attackPending = false;
              z.isAttacking = false;
            }
          } else {
            if (z.attackPending && z.attackWindupTimer <= 0) {
              z.attackPending = false;
              z.isAttacking = false;
            }

            // Move forward with wall collision
            const zRadius = z.isDog ? 0.35 : 0.38;
            const moveX = dirToWaypoint.x * z.speed * delta;
            const moveZ = dirToWaypoint.z * z.speed * delta;
            this.moveWithWallCollision(zMesh, moveX, moveZ, colliders, zRadius);
          }
        }

        // Limb animation
        if (!z.isDog) {
          const legL = zMesh.getObjectByName('legL');
          const legR = zMesh.getObjectByName('legR');
          const armL = zMesh.getObjectByName('armL');
          const armR = zMesh.getObjectByName('armR');

          if (legL && legR) {
            legL.rotation.x = Math.sin(z.walkCycle) * 0.6;
            legR.rotation.x = -Math.sin(z.walkCycle) * 0.6;
          }
          if (armL && armR) {
            const attackProgress = z.attackAnimationTimer > 0 ? 1 - z.attackAnimationTimer / 0.65 : 0;
            const attackSwing = z.attackAnimationTimer > 0 ? Math.sin(attackProgress * Math.PI) * 1.15 : 0;
            armL.rotation.x = -Math.PI / 3 + Math.sin(z.walkCycle) * 0.2 - attackSwing;
            armR.rotation.x = -Math.PI / 3 - Math.sin(z.walkCycle) * 0.2 - attackSwing;
          }
        }
      }

      // Random ambient groans
      if (Math.random() < 0.005) {
        if (z.isDog) soundEngine.playHellhoundBark();
        else soundEngine.playZombieGroan(false);
      }

      // Sync position data
      z.position.x = zMesh.position.x;
      z.position.y = zMesh.position.y;
      z.position.z = zMesh.position.z;
    }

    // --- ZOMBIE-TO-ZOMBIE HARD COLLISION / SEPARATION SOLVER ---
    // Multi-pass iterative relaxation ensures zombies never intersect or clump inside each other
    const ZOMBIE_BODY_RADIUS = 0.42;
    const DOG_BODY_RADIUS = 0.38;
    const passes = 2;

    for (let pass = 0; pass < passes; pass++) {
      const len = this.zombies.length;
      for (let a = 0; a < len; a++) {
        const za = this.zombies[a];
        if (za.isVaultingWindow) continue;
        const posA = za.mesh.position;
        const rA = za.isDog ? DOG_BODY_RADIUS : ZOMBIE_BODY_RADIUS;

        // 1. Resolve against all other zombies
        for (let b = a + 1; b < len; b++) {
          const zb = this.zombies[b];
          if (zb.isVaultingWindow) continue;
          const posB = zb.mesh.position;
          const rB = zb.isDog ? DOG_BODY_RADIUS : ZOMBIE_BODY_RADIUS;
          const minSafeDist = rA + rB; // ~0.84m clearance

          let dx = posA.x - posB.x;
          let dz = posA.z - posB.z;
          let distSq = dx * dx + dz * dz;

          if (distSq < minSafeDist * minSafeDist) {
            let dist = Math.sqrt(distSq);
            let pushX = 0;
            let pushZ = 0;

            if (dist < 0.0001) {
              const angle = ((a * 73 + b * 19) % 360) * (Math.PI / 180);
              pushX = Math.cos(angle);
              pushZ = Math.sin(angle);
              dist = 0.0001;
            } else {
              pushX = dx / dist;
              pushZ = dz / dist;
            }

            const overlap = (minSafeDist - dist) * 0.5;
            this.moveWithWallCollision(za.mesh, pushX * overlap, pushZ * overlap, colliders, rA);
            this.moveWithWallCollision(zb.mesh, -pushX * overlap, -pushZ * overlap, colliders, rB);
          }
        }

        // 2. Resolve against player cylinder to prevent clumping inside the player
        const playerRadius = 0.42;
        const playerDx = posA.x - playerPos.x;
        const playerDz = posA.z - playerPos.z;
        const playerDistSq = playerDx * playerDx + playerDz * playerDz;
        const pSafeDist = rA + playerRadius;

        if (playerDistSq < pSafeDist * pSafeDist) {
          let pDist = Math.sqrt(playerDistSq);
          if (pDist < 0.0001) pDist = 0.0001;
          const pOverlap = pSafeDist - pDist;
          const pPushX = (playerDx / pDist) * pOverlap;
          const pPushZ = (playerDz / pDist) * pOverlap;
          this.moveWithWallCollision(za.mesh, pPushX, pPushZ, colliders, rA);
        }

        // Sync post-collision position data
        za.position.x = za.mesh.position.x;
        za.position.y = za.mesh.position.y;
        za.position.z = za.mesh.position.z;
      }
    }
  }

  public isInsidePlayableMap(position: THREE.Vector3): boolean {
    const { x, z } = position;
    if (this.mapId === 'nacht_der_untoten') {
      return x >= -12.0 && x <= 32.0 && z >= -12.0 && z <= 12.0;
    }

    // 1. Spawn Room
    if (x >= -11.6 && x <= 11.6 && z >= -11.6 && z <= 12.0) return true;
    // 2. Courtyard
    if (x >= -17.6 && x <= 17.6 && z >= 11.8 && z <= 43.6) return true;
    // 3. Balcony & Stairs
    if (x >= -17.6 && x <= 5.8 && z >= -27.6 && z <= -11.6) return true;
    // 4. Power Station & Lab
    if (x >= -35.6 && x <= -17.8 && z >= 16.4 && z <= 43.6) return true;

    return false;
  }

  public damageZombie(
    zombieId: number,
    damage: number,
    isHeadshot: boolean,
    hitPoint: THREE.Vector3,
    isInstantKill: boolean = false,
    headshotMultiplier: number = 3.5
  ): { killed: boolean; headshot: boolean; position: THREE.Vector3; isInsideMap: boolean } {
    const idx = this.zombies.findIndex((z) => z.id === zombieId);
    if (idx === -1) return { killed: false, headshot: false, position: hitPoint, isInsideMap: false };

    const zombie = this.zombies[idx];
    const actualDamage = isInstantKill ? zombie.health + 100 : isHeadshot ? damage * headshotMultiplier : damage;

    zombie.health -= actualDamage;
    this.emitBloodParticles(hitPoint, isHeadshot);
    soundEngine.playHitmarker(isHeadshot);

    if (zombie.health <= 0) {
      const pos = zombie.mesh.position.clone();
      const isInsideMap = zombie.targetBarrierId === undefined && this.isInsidePlayableMap(pos);
      this.lastKillPosition = pos.clone();
      this.scene.remove(zombie.mesh);
      this.createRagdoll(zombie);
      this.zombies.splice(idx, 1);
      this.zombiesKilledInRound++;
      return { killed: true, headshot: isHeadshot, position: pos, isInsideMap };
    }

    return { killed: false, headshot: isHeadshot, position: hitPoint, isInsideMap: false };
  }

  public nukeAllZombies(): number {
    const count = this.zombies.length;
    for (const z of this.zombies) {
      this.lastKillPosition = z.mesh.position.clone();
      this.emitBloodParticles(z.mesh.position, false);
      this.scene.remove(z.mesh);
      this.createRagdoll(z);
    }
    this.zombiesKilledInRound += count;
    this.zombies = [];
    return count;
  }

  public clearZombies() {
    for (const z of this.zombies) {
      this.scene.remove(z.mesh);
    }
    this.zombies = [];
    for (const ragdoll of this.ragdolls) {
      this.disposeRagdoll(ragdoll);
    }
    this.ragdolls = [];
    for (const arc of this.electricArcs) {
      this.scene.remove(arc.group);
    }
    this.electricArcs = [];
  }
}
