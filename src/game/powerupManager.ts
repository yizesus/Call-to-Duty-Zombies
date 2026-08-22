import * as THREE from 'three';
import { PowerUpInstance, PowerUpType } from '../types';
import { soundEngine } from '../audio/SoundEngine';

export class PowerUpManager {
  private scene: THREE.Scene;
  public powerUps: PowerUpInstance[] = [];
  public activeEffects: Record<PowerUpType, number> = {
    insta_kill: 0,
    max_ammo: 0,
    double_points: 0,
    nuke: 0,
    carpenter: 0,
    fire_sale: 0,
  };

  private nextId = 1;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public isInsidePlayableBounds(position: THREE.Vector3): boolean {
    const { x, z } = position;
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

  public dropRandomPowerUp(position: THREE.Vector3, isInsideMap?: boolean) {
    // Strictly prevent power ups from spawning outside of playable map bounds
    if (isInsideMap === false || !this.isInsidePlayableBounds(position)) {
      return;
    }
    // 6% chance on normal zombie kill inside map
    const types: PowerUpType[] = ['insta_kill', 'max_ammo', 'double_points', 'nuke', 'carpenter', 'fire_sale'];
    const type = types[Math.floor(Math.random() * types.length)];
    this.spawnPowerUp(type, position);
  }

  public spawnPowerUp(type: PowerUpType, position: THREE.Vector3) {
    const group = new THREE.Group();
    group.position.copy(position);
    group.position.y = 1.0; // Float above ground

    // Iconic glowing green CoD power-up icon
    const color = type === 'nuke' ? 0xef4444 : type === 'fire_sale' ? 0xf59e0b : 0x22c55e;

    // Glowing core mesh
    let iconGeo: THREE.BufferGeometry;
    if (type === 'insta_kill') {
      // Skull-ish shape
      iconGeo = new THREE.SphereGeometry(0.35, 12, 12);
    } else if (type === 'max_ammo') {
      // Ammo Box
      iconGeo = new THREE.BoxGeometry(0.5, 0.4, 0.4);
    } else if (type === 'nuke') {
      // Nuclear bomb
      iconGeo = new THREE.CylinderGeometry(0.2, 0.35, 0.7, 12);
    } else if (type === 'double_points') {
      // Ring / Torus "2X"
      iconGeo = new THREE.TorusGeometry(0.3, 0.1, 10, 20);
    } else if (type === 'carpenter') {
      // Hammer
      iconGeo = new THREE.BoxGeometry(0.6, 0.25, 0.25);
    } else {
      // Fire sale
      iconGeo = new THREE.OctahedronGeometry(0.35);
    }

    const iconMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const iconMesh = new THREE.Mesh(iconGeo, iconMat);
    group.add(iconMesh);

    // Glowing aura light
    const pointLight = new THREE.PointLight(color, 2.0, 5);
    group.add(pointLight);

    this.scene.add(group);
    soundEngine.playPowerupSpawn();

    const instance: PowerUpInstance = {
      id: this.nextId++,
      type,
      position: { x: position.x, y: 1.0, z: position.z },
      mesh: group,
      timeRemaining: 30, // 30 seconds before despawn
    };

    this.powerUps.push(instance);
  }

  public update(
    delta: number,
    playerPosition: THREE.Vector3,
    onPickup: (type: PowerUpType) => void
  ) {
    // Update active effects timers
    for (const key in this.activeEffects) {
      const pKey = key as PowerUpType;
      if (this.activeEffects[pKey] > 0) {
        this.activeEffects[pKey] = Math.max(0, this.activeEffects[pKey] - delta);
      }
    }

    // Update floating icons on ground
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      p.timeRemaining -= delta;

      // Bob & rotate animation
      p.mesh.rotation.y += delta * 2.5;
      p.mesh.position.y = 1.0 + Math.sin(Date.now() * 0.005) * 0.15;

      // Blink when expiring (< 7s left)
      if (p.timeRemaining < 7) {
        p.mesh.visible = Math.floor(Date.now() / 150) % 2 === 0;
      }

      // Check player collision for pickup (within 1.8 units)
      const dist = new THREE.Vector3(p.position.x, 1.0, p.position.z).distanceTo(playerPosition);
      if (dist < 1.8) {
        this.scene.remove(p.mesh);
        this.powerUps.splice(i, 1);
        soundEngine.playPowerupPickup(p.type);

        if (p.type === 'insta_kill') {
          this.activeEffects.insta_kill = 30;
        } else if (p.type === 'double_points') {
          this.activeEffects.double_points = 30;
        } else if (p.type === 'fire_sale') {
          this.activeEffects.fire_sale = 30;
        }

        onPickup(p.type);
        continue;
      }

      // Despawn on timeout
      if (p.timeRemaining <= 0) {
        this.scene.remove(p.mesh);
        this.powerUps.splice(i, 1);
      }
    }
  }

  public clearAll() {
    this.powerUps.forEach((p) => this.scene.remove(p.mesh));
    this.powerUps = [];
    for (const key in this.activeEffects) {
      this.activeEffects[key as PowerUpType] = 0;
    }
  }
}
