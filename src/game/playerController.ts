import * as THREE from 'three';
import { PerkId, PlayerStats, WeaponData, WeaponSlot } from '../types';
import { soundEngine } from '../audio/SoundEngine';
import { WEAPONS_CATALOG } from './weaponsData';
import { createWeapon3DModel } from './weaponModelFactory';
import { createPerkBottle3DModel } from './perkBottleFactory';

export class PlayerController {
  public camera: THREE.PerspectiveCamera;
  public position: THREE.Vector3;
  public velocity: THREE.Vector3 = new THREE.Vector3();
  public stats: PlayerStats;
  public weapons: WeaponSlot[] = [];
  public currentWeaponIndex: number = 0;
  public ownedPerks: Set<PerkId> = new Set();

  // Weapon & Item 3D View Models
  public weaponMeshGroup: THREE.Group;
  public knifeMeshGroup: THREE.Group;
  public perkBottleMeshGroup: THREE.Group;
  public muzzleFlashLight: THREE.PointLight;

  // Perk Drinking States & Animation
  public isDrinkingPerk: boolean = false;
  public perkDrinkTimer: number = 0;
  public perkDrinkTotalDuration: number = 2.4;
  public currentDrinkingPerkId: PerkId | null = null;
  public perkAppliedDuringDrink: boolean = false;
  private perkGulpAudioTriggers: number[] = [];

  // Camera & Mouse controls
  public yaw: number = 0;
  public pitch: number = 0;
  public isLocked: boolean = false;
  public isGodMode: boolean = false;
  public downedTimer: number = 0;
  public quickReviveDowned: boolean = false;
  public onQuickReviveTriggered: ((pos: THREE.Vector3) => void) | null = null;
  private savedWeaponsBeforeDowned: WeaponSlot[] | null = null;
  private savedWeaponIndexBeforeDowned: number = 0;
  public mouseSensitivity: number = 0.0022;
  public baseFov: number = 75;
  public mapId: string = 'der_riese';

  public setMap(mapId: string) {
    this.mapId = mapId;
  }

  // Movement physics
  public isGrounded: boolean = true;
  public stance: 'stand' | 'crouch' | 'prone' | 'slide' | 'dive' = 'stand';
  public currentStanceOffset: number = 0;
  public stanceCooldown: number = 0;
  public slideTimer: number = 0;
  public slideTotalDuration: number = 0.85;
  public slideVelocity: THREE.Vector3 = new THREE.Vector3();
  public slideCooldown: number = 0;
  public slideCameraRoll: number = 0;
  public diveTimer: number = 0;
  public diveTotalDuration: number = 0.85;
  public diveVelocity: THREE.Vector3 = new THREE.Vector3();
  public diveCameraPitch: number = 0;
  public hasDiveLanded: boolean = false;
  private walkSpeed: number = 4.8;
  private sprintSpeed: number = 8.2;
  private crouchSpeed: number = 2.6;
  private proneSpeed: number = 1.35;
  private jumpForce: number = 5.8;
  private gravity: number = 18.0;

  // Input states
  public keys: Record<string, boolean> = {};
  public isMouseDown: boolean = false;
  public isRightMouseDown: boolean = false;

  // Weapon Animation States
  public fireCooldown: number = 0;
  public reloadTimer: number = 0;
  public reloadTotalTime: number = 0;
  public knifeTimer: number = 0;
  public recoilPitch: number = 0;
  public recoilYaw: number = 0;
  public firingBloom: number = 0;
  public consecutiveShots: number = 0;
  public sprayTimer: number = 0;
  public weaponModelKickZ: number = 0;
  public weaponModelKickPitch: number = 0;
  private bobTime: number = 0;
  private timeSinceDamage: number = 0;

  // Grenades
  public thrownGrenades: { mesh: THREE.Mesh; velocity: THREE.Vector3; timer: number }[] = [];

  constructor(camera: THREE.PerspectiveCamera, scene: THREE.Scene) {
    this.camera = camera;
    this.position = camera.position;
    this.position.set(0, 1.8, 0); // Spawn in Bunker center

    this.stats = {
      health: 100,
      maxHealth: 100,
      points: 500, // 500 starting points
      kills: 0,
      headshots: 0,
      downs: 0,
      revives: 0,
      grenades: 2,
      maxGrenades: 4,
      stamina: 100,
      maxStamina: 100,
      isSprinting: false,
      isAiming: false,
      isReloading: false,
      isKnifing: false,
      isDowned: false,
      downedTimer: 0,
      stance: 'stand',
      isCrouching: false,
      isProne: false,
      isSliding: false,
      isDiving: false,
      isDrinkingPerk: false,
    };

    // Starting M1911 Pistol
    this.weapons.push({
      weapon: WEAPONS_CATALOG.m1911,
      isPackAPunched: false,
      currentMag: WEAPONS_CATALOG.m1911.magazineSize,
      reserveAmmo: WEAPONS_CATALOG.m1911.maxReserveAmmo,
    });

    // Setup 3D Weapon View Model attached to camera
    this.weaponMeshGroup = new THREE.Group();
    this.camera.add(this.weaponMeshGroup);
    scene.add(this.camera);

    this.muzzleFlashLight = new THREE.PointLight(0xffaa00, 0, 8);
    this.muzzleFlashLight.position.set(0.2, -0.15, -0.8);
    this.camera.add(this.muzzleFlashLight);

    this.buildWeaponViewModel();

    // Knife View Model Setup
    this.knifeMeshGroup = new THREE.Group();
    
    // Blade
    const bladeGeo = new THREE.BoxGeometry(0.03, 0.35, 0.05);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.9, roughness: 0.2 });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(0, 0.22, 0);
    
    // Handle
    const handleGeo = new THREE.BoxGeometry(0.04, 0.15, 0.04);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.set(0, 0, 0);

    // Guard
    const guardGeo = new THREE.BoxGeometry(0.08, 0.02, 0.07);
    const guard = new THREE.Mesh(guardGeo, handleMat);
    guard.position.set(0, 0.08, 0);

    this.knifeMeshGroup.add(blade, handle, guard);
    this.knifeMeshGroup.position.set(0, -1, 0); // Hide initially off-screen
    this.camera.add(this.knifeMeshGroup);

    // Perk Bottle View Model Setup
    this.perkBottleMeshGroup = new THREE.Group();
    this.perkBottleMeshGroup.position.set(0, -1, 0);
    this.perkBottleMeshGroup.visible = false;
    this.camera.add(this.perkBottleMeshGroup);

    (window as any).__playerPerks = this.ownedPerks;
  }

  public reset() {
    this.position.set(0, 1.8, 0);
    this.velocity.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.stance = 'stand';
    this.currentStanceOffset = 0;
    this.stanceCooldown = 0;
    this.slideTimer = 0;
    this.slideCooldown = 0;
    this.slideCameraRoll = 0;
    this.diveTimer = 0;
    this.diveCameraPitch = 0;
    this.hasDiveLanded = false;
    this.firingBloom = 0;
    this.downedTimer = 0;
    this.quickReviveDowned = false;
    this.savedWeaponsBeforeDowned = null;
    this.savedWeaponIndexBeforeDowned = 0;
    this.ownedPerks.clear();
    (window as any).__playerPerks = this.ownedPerks;
    this.isDrinkingPerk = false;
    this.perkDrinkTimer = 0;
    this.currentDrinkingPerkId = null;
    this.perkBottleMeshGroup.visible = false;

    this.stats = {
      health: 100,
      maxHealth: 100,
      points: 500,
      kills: 0,
      headshots: 0,
      downs: 0,
      revives: 0,
      grenades: 2,
      maxGrenades: 4,
      stamina: 100,
      maxStamina: 100,
      isSprinting: false,
      isAiming: false,
      isReloading: false,
      isKnifing: false,
      isDowned: false,
      downedTimer: 0,
      stance: 'stand',
      isCrouching: false,
      isProne: false,
      isSliding: false,
      isDiving: false,
      isDrinkingPerk: false,
    };

    this.weapons = [
      {
        weapon: WEAPONS_CATALOG.m1911,
        isPackAPunched: false,
        currentMag: WEAPONS_CATALOG.m1911.magazineSize,
        reserveAmmo: WEAPONS_CATALOG.m1911.maxReserveAmmo,
      },
    ];
    this.currentWeaponIndex = 0;
    this.buildWeaponViewModel();
  }

  public toggleCrouch() {
    if (this.stats.isDowned) return;
    // Disable crouch while actively sliding or diving
    if (this.stance === 'slide' || this.stance === 'dive') return;

    // Check if sprinting while grounded -> Trigger SLIDE!
    if (this.stats.isSprinting && this.isGrounded && this.slideCooldown <= 0) {
      this.startSlide();
      return;
    }

    if (this.stanceCooldown > 0) return;

    if (this.stance === 'prone') {
      this.stance = 'crouch';
      this.stanceCooldown = 0.35;
      soundEngine.playStanceChange('crouch');
    } else if (this.stance === 'crouch') {
      this.stance = 'stand';
      this.stanceCooldown = 0.25;
      soundEngine.playStanceChange('stand');
    } else {
      this.stance = 'crouch';
      this.stanceCooldown = 0.28;
      soundEngine.playStanceChange('crouch');
    }
  }

  public toggleProne() {
    if (this.stats.isDowned) return;
    // Disable prone while actively diving or sliding
    if (this.stance === 'dive' || this.stance === 'slide') return;

    // Check if sprinting while grounded -> Trigger DOLPHIN DIVE!
    if (this.stats.isSprinting && this.isGrounded && this.slideCooldown <= 0) {
      this.startDolphinDive();
      return;
    }

    if (this.stanceCooldown > 0) return;

    if (this.stance === 'prone') {
      this.stance = 'stand';
      this.stanceCooldown = 0.45;
      soundEngine.playStanceChange('stand');
    } else {
      this.stance = 'prone';
      this.stanceCooldown = 0.50;
      soundEngine.playStanceChange('prone');
    }
  }

  public standUp() {
    if (this.stats.isDowned) return;
    if (this.stance !== 'stand') {
      if (this.stanceCooldown > 0 && this.stance === 'prone') return;
      const prevStance = this.stance;
      this.stance = 'stand';
      this.slideTimer = 0;
      this.diveTimer = 0;
      this.diveCameraPitch = 0;
      this.slideCameraRoll = 0;
      this.stanceCooldown = prevStance === 'prone' ? 0.45 : 0.22;
      soundEngine.playStanceChange('stand');
    }
  }

  public startSlide() {
    if (!this.isGrounded || this.slideCooldown > 0 || this.stats.isDowned) return;
    
    this.stance = 'slide';
    this.slideTimer = this.slideTotalDuration;
    this.slideCooldown = 0.45;
    
    const hasStaminUp = this.ownedPerks.has('staminup');
    const slideSpeed = 13.6 * (hasStaminUp ? 1.15 : 1.0);
    this.slideVelocity.copy(this.getOmniMovementDirection()).multiplyScalar(slideSpeed);
    
    soundEngine.playSlide();
  }

  public startDolphinDive() {
    if (!this.isGrounded || this.slideCooldown > 0 || this.stats.isDowned) return;

    this.stance = 'dive';
    this.diveTimer = this.diveTotalDuration;
    this.slideCooldown = 0.6;
    this.hasDiveLanded = false;

    const hasStaminUp = this.ownedPerks.has('staminup');
    const diveHorizontalSpeed = 14.8 * (hasStaminUp ? 1.15 : 1.0);

    this.diveVelocity.copy(this.getOmniMovementDirection()).multiplyScalar(diveHorizontalSpeed);
    this.velocity.x = this.diveVelocity.x;
    this.velocity.z = this.diveVelocity.z;
    this.velocity.y = 4.2; // Upward leap into air
    this.isGrounded = false;

    soundEngine.playDolphinDive();
  }

  private getOmniMovementDirection(): THREE.Vector3 {
    const localX = (this.keys['KeyD'] || this.keys['d'] || this.keys['D'] || this.keys['ArrowRight'] ? 1 : 0)
      - (this.keys['KeyA'] || this.keys['a'] || this.keys['A'] || this.keys['ArrowLeft'] ? 1 : 0);
    const localZ = (this.keys['KeyS'] || this.keys['s'] || this.keys['S'] || this.keys['ArrowDown'] ? 1 : 0)
      - (this.keys['KeyW'] || this.keys['w'] || this.keys['W'] || this.keys['ArrowUp'] ? 1 : 0);
    const direction = new THREE.Vector3(localX, 0, localZ);

    if (direction.lengthSq() === 0) {
      direction.set(0, 0, -1);
    } else {
      direction.normalize();
    }

    return direction.applyEuler(new THREE.Euler(0, this.yaw, 0, 'YXZ')).normalize();
  }

  public getCurrentSlot(): WeaponSlot {
    return this.weapons[this.currentWeaponIndex];
  }

  public buildWeaponViewModel() {
    // Clear existing view model
    while (this.weaponMeshGroup.children.length > 0) {
      this.weaponMeshGroup.remove(this.weaponMeshGroup.children[0]);
    }

    const slot = this.getCurrentSlot();
    if (!slot) return;
    const w = slot.weapon;
    const isPap = slot.isPackAPunched;

    const root = createWeapon3DModel(w, isPap);
    const viewModelScale = w.id === 'wunderwaffe' ? 0.52 : w.id === 'raygun' ? 0.42 : 0.85;
    root.scale.set(viewModelScale, viewModelScale, viewModelScale);

    // Default resting position (lower right of camera)
    root.position.set(0.24, -0.22, -0.45);
    this.weaponMeshGroup.add(root);
  }

  public switchWeapon(index: number) {
    if (this.isDrinkingPerk || this.stats.isDowned) return;
    if (index >= 0 && index < this.weapons.length && index !== this.currentWeaponIndex) {
      this.currentWeaponIndex = index;
      this.reloadTimer = 0;
      this.reloadTotalTime = 0;
      this.stats.isReloading = false;
      this.buildWeaponViewModel();
      soundEngine.playReload('slide_pull');
    }
  }

  public addWeapon(weapon: WeaponData) {
    // If already owned, refill ammo
    const existing = this.weapons.find((w) => w.weapon.id === weapon.id);
    if (existing) {
      existing.reserveAmmo = existing.isPackAPunched ? weapon.papMaxReserveAmmo : weapon.maxReserveAmmo;
      soundEngine.playPurchase();
      return;
    }

    // Max 2 weapons (or 3 with Mule Kick)
    if (this.weapons.length < 2) {
      this.weapons.push({
        weapon,
        isPackAPunched: false,
        currentMag: weapon.magazineSize,
        reserveAmmo: weapon.maxReserveAmmo,
      });
      this.currentWeaponIndex = this.weapons.length - 1;
    } else {
      // Replace current weapon
      this.weapons[this.currentWeaponIndex] = {
        weapon,
        isPackAPunched: false,
        currentMag: weapon.magazineSize,
        reserveAmmo: weapon.maxReserveAmmo,
      };
    }
    this.buildWeaponViewModel();
    soundEngine.playPurchase();
  }

  public removeCurrentWeaponForPackAPunch(): WeaponData | null {
    if (this.weapons.length === 0) return null;
    const removedSlot = this.weapons[this.currentWeaponIndex];
    if (!removedSlot) return null;

    const weapon = removedSlot.weapon;
    this.weapons.splice(this.currentWeaponIndex, 1);
    if (this.currentWeaponIndex >= this.weapons.length) {
      this.currentWeaponIndex = Math.max(0, this.weapons.length - 1);
    }
    this.reloadTimer = 0;
    this.reloadTotalTime = 0;
    this.stats.isReloading = false;
    this.buildWeaponViewModel();
    return weapon;
  }

  public receivePackAPunchedWeapon(weapon: WeaponData) {
    const newSlot: WeaponSlot = {
      weapon,
      isPackAPunched: true,
      currentMag: weapon.papMagazineSize,
      reserveAmmo: weapon.papMaxReserveAmmo,
    };

    if (this.weapons.length < 2) {
      this.weapons.push(newSlot);
      this.currentWeaponIndex = this.weapons.length - 1;
    } else {
      this.weapons[this.currentWeaponIndex] = newSlot;
    }
    this.reloadTimer = 0;
    this.reloadTotalTime = 0;
    this.stats.isReloading = false;
    this.buildWeaponViewModel();
  }

  public packAPunchCurrentWeapon() {
    const slot = this.getCurrentSlot();
    if (!slot || slot.isPackAPunched) return false;

    slot.isPackAPunched = true;
    slot.currentMag = slot.weapon.papMagazineSize;
    slot.reserveAmmo = slot.weapon.papMaxReserveAmmo;
    this.buildWeaponViewModel();
    soundEngine.playPackAPunchUpgrade();
    return true;
  }

  public startDrinkingPerk(perkId: PerkId) {
    if (this.ownedPerks.has(perkId) || this.isDrinkingPerk || this.stats.isDowned) return;

    this.isDrinkingPerk = true;
    this.stats.isDrinkingPerk = true;
    this.currentDrinkingPerkId = perkId;
    this.perkDrinkTotalDuration = 2.4;
    this.perkDrinkTimer = this.perkDrinkTotalDuration;
    this.perkAppliedDuringDrink = false;
    this.perkGulpAudioTriggers = [0.35, 0.48, 0.62];

    // Interrupt active reloads and knifing
    this.stats.isReloading = false;
    this.reloadTimer = 0;
    this.reloadTotalTime = 0;
    this.stats.isKnifing = false;
    this.knifeTimer = 0;

    // Build 3D Perk Bottle model
    while (this.perkBottleMeshGroup.children.length > 0) {
      this.perkBottleMeshGroup.remove(this.perkBottleMeshGroup.children[0]);
    }
    const bottleModel = createPerkBottle3DModel(perkId);
    this.perkBottleMeshGroup.add(bottleModel);
    this.perkBottleMeshGroup.visible = true;

    // Play initial bottle retrieval & soda pop
    setTimeout(() => {
      if (this.isDrinkingPerk && !this.stats.isDowned) {
        soundEngine.playPerkBottleOpen();
      }
    }, 380);
  }

  public applyPerk(perkId: PerkId) {
    if (this.ownedPerks.has(perkId)) return;
    this.ownedPerks.add(perkId);
    (window as any).__playerPerks = this.ownedPerks;
    soundEngine.playPerkJingle(perkId);

    if (perkId === 'juggernog') {
      this.stats.maxHealth = 250;
      this.stats.health = 250;
    }
  }

  public addPerk(perkId: PerkId) {
    if (this.ownedPerks.has(perkId)) return;
    this.applyPerk(perkId);
  }

  public refillMaxAmmo() {
    for (const slot of this.weapons) {
      slot.reserveAmmo = slot.isPackAPunched ? slot.weapon.papMaxReserveAmmo : slot.weapon.maxReserveAmmo;
    }
    if (this.savedWeaponsBeforeDowned) {
      for (const slot of this.savedWeaponsBeforeDowned) {
        slot.reserveAmmo = slot.isPackAPunched ? slot.weapon.papMaxReserveAmmo : slot.weapon.maxReserveAmmo;
      }
    }
    this.stats.grenades = this.stats.maxGrenades;
  }

  public reload() {
    const slot = this.getCurrentSlot();
    if (!slot || this.stats.isReloading || this.stats.isKnifing || this.isDrinkingPerk) return;
    const maxMag = slot.isPackAPunched ? slot.weapon.papMagazineSize : slot.weapon.magazineSize;
    if (slot.currentMag >= maxMag || slot.reserveAmmo <= 0) return;

    this.stats.isReloading = true;
    const hasSpeedCola = this.ownedPerks.has('speedcola');
    const reloadDuration = (slot.isPackAPunched ? slot.weapon.papReloadTime : slot.weapon.reloadTime) * (hasSpeedCola ? 0.5 : 1.0);
    this.reloadTimer = reloadDuration;
    this.reloadTotalTime = reloadDuration;

    soundEngine.playReload('mag_out');
    setTimeout(() => {
      if (this.stats.isReloading) {
        soundEngine.playReload('mag_in');
      }
    }, reloadDuration * 500);
    setTimeout(() => {
      if (this.stats.isReloading) {
        soundEngine.playReload('slide_pull');
      }
    }, reloadDuration * 850);
  }

  public knife() {
    if (this.stats.isDowned || this.stats.isKnifing || this.stats.isReloading || this.isDrinkingPerk) return;
    this.stats.isKnifing = true;
    this.knifeTimer = 0.55;
    soundEngine.playKnifeSlash();
  }

  public throwGrenade(scene: THREE.Scene) {
    if (this.stats.grenades <= 0 || this.isDrinkingPerk || this.stats.isDowned) return;
    this.stats.grenades--;

    const grenadeGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const grenadeMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5, metalness: 0.8 });
    const grenadeMesh = new THREE.Mesh(grenadeGeo, grenadeMat);
    grenadeMesh.position.copy(this.position);
    grenadeMesh.position.y += 0.2;

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const velocity = forward.multiplyScalar(14).add(new THREE.Vector3(0, 3.5, 0));

    scene.add(grenadeMesh);
    this.thrownGrenades.push({ mesh: grenadeMesh, velocity, timer: 2.8 });
    soundEngine.playReload('pump');
  }

  public takeDamage(amount: number, isExplosive: boolean = false) {
    if (this.isGodMode || this.stats.isDowned) return;
    if (isExplosive && this.ownedPerks.has('phdflopper')) return;
    this.stats.health -= amount;
    this.timeSinceDamage = 0;

    if (this.stats.health <= 40) {
      soundEngine.startHeartbeat();
    }

    if (this.stats.health <= 0) {
      this.stats.health = 0;
      this.handleDowned();
    }
  }

  private handleDowned() {
    this.stats.downs++;
    if (this.isDrinkingPerk) {
      this.finishPerkDrink();
    }
    if (this.ownedPerks.has('quickrevive')) {
      this.ownedPerks.delete('quickrevive');
      (window as any).__playerPerks = this.ownedPerks;
      this.stats.health = 1;
      this.stats.isDowned = true;
      this.stats.downedTimer = 15;
      this.downedTimer = 15;
      this.quickReviveDowned = true;

      // Save previous weapon inventory & current index so they can be restored upon reviving
      this.savedWeaponsBeforeDowned = this.weapons.map((slot) => ({
        weapon: slot.weapon,
        isPackAPunched: slot.isPackAPunched,
        currentMag: slot.currentMag,
        reserveAmmo: slot.reserveAmmo,
      }));
      this.savedWeaponIndexBeforeDowned = this.currentWeaponIndex;

      // Check if player already possessed an M1911 (or Pack-a-Punched Mustang & Sally)
      const ownedM1911 = this.weapons.find((slot) => slot.weapon.id === 'm1911');
      const isPapM1911 = ownedM1911 ? ownedM1911.isPackAPunched : false;
      const initialMag =
        ownedM1911 && ownedM1911.currentMag > 0
          ? ownedM1911.currentMag
          : isPapM1911
          ? WEAPONS_CATALOG.m1911.papMagazineSize
          : WEAPONS_CATALOG.m1911.magazineSize;
      const initialReserve = ownedM1911
        ? ownedM1911.reserveAmmo
        : isPapM1911
        ? WEAPONS_CATALOG.m1911.papMaxReserveAmmo
        : WEAPONS_CATALOG.m1911.maxReserveAmmo;

      // While downed: strictly equipped with ONLY the M1911 pistol
      this.weapons = [
        {
          weapon: WEAPONS_CATALOG.m1911,
          isPackAPunched: isPapM1911,
          currentMag: initialMag,
          reserveAmmo: initialReserve,
        },
      ];
      this.currentWeaponIndex = 0;
      this.reloadTimer = 0;
      this.reloadTotalTime = 0;
      this.stats.isReloading = false;

      this.stance = 'prone';
      this.stats.stance = 'prone';
      this.stats.isProne = true;
      this.stats.isCrouching = false;
      this.stats.isSprinting = false;
      this.stats.isSliding = false;
      this.stats.isDiving = false;
      this.stats.isAiming = false;
      this.stats.isKnifing = false;
      this.isRightMouseDown = false;
      this.slideTimer = 0;
      this.diveTimer = 0;
      this.slideCameraRoll = 0;
      this.diveCameraPitch = 0;
      this.currentStanceOffset = -1.25;
      this.buildWeaponViewModel();
      soundEngine.playExplosion(false);
      this.onQuickReviveTriggered?.(this.position.clone());
    } else {
      this.stats.isDowned = true;
      soundEngine.stopHeartbeat();
    }
  }

  private finishPerkDrink() {
    this.isDrinkingPerk = false;
    this.stats.isDrinkingPerk = false;
    this.perkDrinkTimer = 0;
    this.currentDrinkingPerkId = null;
    this.perkAppliedDuringDrink = false;
    this.perkGulpAudioTriggers = [];
    this.perkBottleMeshGroup.visible = false;
    this.perkBottleMeshGroup.position.set(0, -1, 0);
    this.perkBottleMeshGroup.rotation.set(0, 0, 0);
    if (this.weaponMeshGroup.children[0]) {
      this.weaponMeshGroup.children[0].visible = true;
    }
  }

  public update(
    delta: number,
    colliders: THREE.Box3[],
    onShootBullet: (ray: THREE.Raycaster, damage: number, isInstantKill: boolean) => void,
    onKnifeHit: () => void,
    onGrenadeExplode: (pos: THREE.Vector3) => void,
    isInstantKillActive: boolean,
    onPhdExplosion?: (pos: THREE.Vector3) => void
  ) {
    // Handle Quick Revive downed timer
    if (this.stats.isDowned && this.quickReviveDowned) {
      this.downedTimer = Math.max(0, this.downedTimer - delta);
      this.stats.downedTimer = this.downedTimer;
      if (this.downedTimer <= 0) {
        this.stats.isDowned = false;
        // ALL perks are removed upon getting up after Quick Revive
        this.ownedPerks.clear();
        (window as any).__playerPerks = this.ownedPerks;
        this.stats.maxHealth = 100;
        this.stats.health = 100;
        this.stats.maxStamina = 100;
        this.stats.stamina = 100;
        this.stats.revives++;
        this.quickReviveDowned = false;

        // Restore weapons back to what the player owned before getting downed
        if (this.savedWeaponsBeforeDowned && this.savedWeaponsBeforeDowned.length > 0) {
          // If the player had an M1911 in their saved loadout, sync any ammo spent during last stand
          const downedM1911Slot = this.weapons[0];
          if (downedM1911Slot && downedM1911Slot.weapon.id === 'm1911') {
            const savedM1911 = this.savedWeaponsBeforeDowned.find((slot) => slot.weapon.id === 'm1911');
            if (savedM1911) {
              savedM1911.currentMag = downedM1911Slot.currentMag;
              savedM1911.reserveAmmo = downedM1911Slot.reserveAmmo;
            }
          }
          this.weapons = this.savedWeaponsBeforeDowned;
          this.currentWeaponIndex = Math.min(this.savedWeaponIndexBeforeDowned, this.weapons.length - 1);
          this.savedWeaponsBeforeDowned = null;
        }

        this.stance = 'stand';
        this.stats.stance = 'stand';
        this.stats.isProne = false;
        this.stats.isCrouching = false;
        this.currentStanceOffset = 0;
        this.position.y = 1.8;
        this.reloadTimer = 0;
        this.reloadTotalTime = 0;
        this.stats.isReloading = false;
        this.buildWeaponViewModel();
        soundEngine.stopHeartbeat();
        soundEngine.playPowerOn();
      } else {
        // Strictly enforce downed crawl posture while recovering
        this.stance = 'prone';
        this.stats.stance = 'prone';
        this.stats.isProne = true;
        this.stats.isCrouching = false;
        this.stats.isSprinting = false;
        this.stats.isSliding = false;
        this.stats.isDiving = false;
        this.stats.isAiming = false;
        this.stats.isKnifing = false;
        this.isRightMouseDown = false;
        this.slideTimer = 0;
        this.diveTimer = 0;
        this.slideCameraRoll = 0;
        this.diveCameraPitch = 0;

        if (this.isMouseDown && this.getCurrentSlot()?.weapon.id === 'm1911') {
          this.shoot(onShootBullet, isInstantKillActive);
        }
      }
    }

    // Exit early only if downed WITHOUT Quick Revive
    if (this.stats.isDowned && !this.quickReviveDowned) return;

    // Health Regeneration
    this.timeSinceDamage += delta;
    const regenDelay = this.ownedPerks.has('quickrevive') ? 2.5 : 4.5;
    if (this.timeSinceDamage > regenDelay && this.stats.health < this.stats.maxHealth) {
      this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + 45 * delta);
      if (this.stats.health > 40) {
        soundEngine.stopHeartbeat();
      }
    }

    // Slide and stance cooldown decrement
    this.slideCooldown = Math.max(0, this.slideCooldown - delta);
    this.stanceCooldown = Math.max(0, this.stanceCooldown - delta);

    // Movement Keys Detection (Supports WASD, ZQSD, Arrow Keys, Upper & Lowercase)
    const isW =
      !!this.keys['KeyW'] ||
      !!this.keys['KeyZ'] ||
      !!this.keys['w'] ||
      !!this.keys['W'] ||
      !!this.keys['z'] ||
      !!this.keys['Z'] ||
      !!this.keys['ArrowUp'];
    const isS =
      !!this.keys['KeyS'] ||
      !!this.keys['s'] ||
      !!this.keys['S'] ||
      !!this.keys['ArrowDown'];
    const isA =
      !!this.keys['KeyA'] ||
      !!this.keys['KeyQ'] ||
      !!this.keys['a'] ||
      !!this.keys['A'] ||
      !!this.keys['q'] ||
      !!this.keys['Q'] ||
      !!this.keys['ArrowLeft'];
    const isD =
      !!this.keys['KeyD'] ||
      !!this.keys['d'] ||
      !!this.keys['D'] ||
      !!this.keys['ArrowRight'];

    const isMoving = isW || isS || isA || isD;
    const hasStaminUp = this.ownedPerks.has('staminup');
    const isSprintKey = !this.stats.isDowned && (!!this.keys['ShiftLeft'] || !!this.keys['ShiftRight'] || !!this.keys['Shift']);

    // If player starts sprinting while crouched or prone, auto-stand with realistic transition delay (DISABLED WHEN DOWNED)
    if (!this.stats.isDowned && isSprintKey && isMoving && this.stance !== 'stand' && this.stance !== 'slide' && this.stance !== 'dive') {
      if (this.stanceCooldown <= 0) {
        const prev = this.stance;
        this.stance = 'stand';
        this.stanceCooldown = prev === 'prone' ? 0.45 : 0.22;
        soundEngine.playStanceChange('stand');
      }
    }

    // Stamina Regeneration & Sprint (DISABLED WHEN DOWNED)
    if (!this.stats.isDowned && isSprintKey && isMoving && !this.isRightMouseDown && this.stance === 'stand' && this.stanceCooldown <= 0 && (this.stats.stamina > 10 || hasStaminUp)) {
      this.stats.isSprinting = true;
      this.stats.isAiming = false;
      if (!hasStaminUp) {
        this.stats.stamina = Math.max(0, this.stats.stamina - delta * 25);
      }
    } else {
      this.stats.isSprinting = false;
      this.stats.stamina = Math.min(this.stats.maxStamina, this.stats.stamina + delta * 35);
    }

    // Jump handling (DISABLED WHEN DOWNED)
    const isJumpKey = !this.stats.isDowned && (!!this.keys['Space'] || !!this.keys[' ']);
    if (isJumpKey && this.isGrounded) {
      if (this.stance === 'slide') {
        // Slide-Jump momentum boost
        this.velocity.y = this.jumpForce * 1.05;
        this.isGrounded = false;
        this.stance = 'stand';
        this.slideTimer = 0;
        this.slideCameraRoll = 0;
      } else if (this.stance === 'prone') {
        this.standUp();
      } else if (this.stance === 'crouch') {
        this.standUp();
        this.velocity.y = this.jumpForce;
        this.isGrounded = false;
      } else {
        this.velocity.y = this.jumpForce;
        this.isGrounded = false;
      }
    }

    // Handle Active Slide or Dolphin Dive Physics
    if (this.stance === 'slide') {
      this.slideTimer -= delta;
      const t = Math.max(0, Math.min(1, 1.0 - this.slideTimer / this.slideTotalDuration));
      
      // Deceleration curve from high slide speed down to crouch speed
      const initialSpeed = 13.6 * (hasStaminUp ? 1.15 : 1.0);
      const decel = Math.pow(1.0 - t, 0.7);
      const currentSlideSpeed = Math.max(this.crouchSpeed, initialSpeed * decel);
      
      // Keep direction and update velocity
      const dir = this.slideVelocity.clone().normalize();
      this.velocity.x = dir.x * currentSlideSpeed;
      this.velocity.z = dir.z * currentSlideSpeed;

      // Subtle dynamic camera roll during slide (smooth in & out)
      this.slideCameraRoll = Math.sin(t * Math.PI) * 0.045;
      this.diveCameraPitch = 0;

      if (this.slideTimer <= 0) {
        this.stance = 'crouch';
        this.slideCameraRoll = 0;
      }
    } else if (this.stance === 'dive') {
      this.diveTimer -= delta;
      const t = Math.max(0, Math.min(1, 1.0 - this.diveTimer / this.diveTotalDuration));

      // In air vs grounded during dive
      if (!this.isGrounded) {
        // High speed airborne trajectory with slight pitch forward
        this.velocity.x = this.diveVelocity.x;
        this.velocity.z = this.diveVelocity.z;
        this.diveCameraPitch = Math.sin(t * Math.PI * 0.8) * 0.12; // Forward tilt looking at ground
      } else {
        // Belly flop slide friction
        if (!this.hasDiveLanded) {
          this.hasDiveLanded = true;
          soundEngine.playDiveImpact();
          if (this.ownedPerks.has('phdflopper')) {
            onPhdExplosion?.(this.position.clone());
          }
        }
        this.velocity.x *= 0.82;
        this.velocity.z *= 0.82;
        this.diveCameraPitch *= 0.8;
      }

      this.slideCameraRoll = 0;

      if (this.diveTimer <= 0) {
        this.stance = 'prone';
        this.diveCameraPitch = 0;
      }
    } else {
      this.slideCameraRoll = 0;
      this.diveCameraPitch = 0;

      // Calculate standard speeds according to stance
      let speed = this.walkSpeed;
      if (this.stats.isDowned) {
        speed = 0.95; // Downed crawl speed
      } else if (this.stance === 'stand') {
        speed = this.stats.isSprinting ? this.sprintSpeed : this.walkSpeed;
      } else if (this.stance === 'crouch') {
        speed = this.crouchSpeed;
      } else if (this.stance === 'prone') {
        speed = this.proneSpeed;
      }

      if (!this.stats.isDowned && hasStaminUp) speed *= 1.15;
      if (this.stats.isAiming) speed *= 0.6;

      // Movement Direction Calculation
      const moveDir = new THREE.Vector3();
      if (isW) moveDir.z -= 1;
      if (isS) moveDir.z += 1;
      if (isA) moveDir.x -= 1;
      if (isD) moveDir.x += 1;

      if (moveDir.lengthSq() > 0) {
        moveDir.normalize();
        moveDir.applyEuler(new THREE.Euler(0, this.yaw, 0, 'YXZ'));
        this.velocity.x = moveDir.x * speed;
        this.velocity.z = moveDir.z * speed;
        const bobFactor = this.stats.isDowned ? 3 : this.stance === 'prone' ? 4 : this.stance === 'crouch' ? 6 : this.stats.isSprinting ? 14 : 9;
        this.bobTime += delta * bobFactor;
      } else {
        this.velocity.x *= 0.6;
        this.velocity.z *= 0.6;
      }
    }

    // Gravity
    this.velocity.y -= this.gravity * delta;

    // Ground check (floor at y = 1.8 in spawn, smooth stairs ramp, balcony/upstairs at y = 6.3)
    let nextBaseY = this.position.y - this.currentStanceOffset + this.velocity.y * delta;
    let floorY = 1.8;

    if (this.mapId === 'nacht_der_untoten') {
      // Spawn stairs: x between -10.5 and -6.5, z from -11.5 up to -3.0
      if (this.position.x >= -10.5 && this.position.x <= -6.5 && this.position.z >= -11.5 && this.position.z <= -3.0) {
        const t = (this.position.z - (-11.0)) / 8.0;
        floorY = 1.8 + Math.max(0, Math.min(1, t)) * 4.5;
      }
      // Help stairs: x between 23.5 and 27.5, z from 3.0 up to 11.5
      else if (this.position.x >= 23.5 && this.position.x <= 27.5 && this.position.z >= 3.0 && this.position.z <= 11.5) {
        const t = (11.0 - this.position.z) / 8.0;
        floorY = 1.8 + Math.max(0, Math.min(1, t)) * 4.5;
      }
      // Upstairs floor: x between -12 and 32, z between -12 and 12
      else if (
        this.position.x >= -12.0 &&
        this.position.x <= 32.0 &&
        this.position.z >= -12.0 &&
        this.position.z <= 12.0 &&
        (this.position.y - this.currentStanceOffset >= 3.8)
      ) {
        // Central Floor hole overlooking the ground bunker (railings around 0 to 20, -6 to 6)
        if (this.position.x > 0.0 && this.position.x < 20.0 && this.position.z > -6.0 && this.position.z < 6.0) {
          floorY = 1.8; // Fall down to ground floor
        } else {
          floorY = 6.3; // Upstairs floor elevation
        }
      }
    } else {
      // Stairs ramp: x between 2.0 and 6.0, z from -12.0 down to -21.0
      if (this.position.x >= 2.0 && this.position.x <= 6.0 && this.position.z <= -12.0 && this.position.z >= -21.0) {
        const t = (-12.0 - this.position.z) / 9.0;
        floorY = 1.8 + Math.max(0, Math.min(1, t)) * 4.5;
      } else if (
        (this.position.z < -21.0 && this.position.x >= -18.0 && this.position.x <= 6.0) ||
        (this.position.z <= -12.0 && this.position.x >= -18.0 && this.position.x <= 2.0)
      ) {
        floorY = 6.3; // Balcony elevation
      }
    }

    if (nextBaseY <= floorY) {
      nextBaseY = floorY;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    // Stance eye height offset calculation with smooth transition curves
    let targetStanceOffset = 0;
    let lerpRate = 10.0;
    if (this.stats.isDowned || this.stance === 'prone') {
      targetStanceOffset = -1.25;
      lerpRate = 7.5; // Natural gradual physical drop to floor
    } else if (this.stance === 'crouch') {
      targetStanceOffset = -0.6;
      lerpRate = 11.0;
    } else if (this.stance === 'slide') {
      targetStanceOffset = -0.75;
      lerpRate = 14.0;
    } else if (this.stance === 'dive') {
      targetStanceOffset = this.isGrounded ? -1.2 : -0.5;
      lerpRate = 12.0;
    } else {
      // Stand up transition
      lerpRate = 8.5;
    }

    this.currentStanceOffset += (targetStanceOffset - this.currentStanceOffset) * Math.min(1, delta * lerpRate);

    // Player bounding cylinder collision - Separately for X and Z for smooth wall sliding
    const playerRadius = 0.4;
    const playerFeetY = nextBaseY - 1.8;
    const playerHeadY = nextBaseY + this.currentStanceOffset + 0.25;

    // Test X Axis Movement
    let testX = this.position.x + this.velocity.x * delta;
    let collideX = false;

    for (const box of colliders) {
      // Check if vertical ranges overlap
      if (playerFeetY <= box.max.y && playerHeadY >= box.min.y) {
        if (
          testX + playerRadius > box.min.x &&
          testX - playerRadius < box.max.x &&
          this.position.z + playerRadius > box.min.z &&
          this.position.z - playerRadius < box.max.z
        ) {
          collideX = true;
          break;
        }
      }
    }

    if (!collideX) {
      this.position.x = testX;
    } else {
      this.velocity.x = 0;
    }

    // Test Z Axis Movement
    let testZ = this.position.z + this.velocity.z * delta;
    let collideZ = false;

    for (const box of colliders) {
      if (playerFeetY <= box.max.y && playerHeadY >= box.min.y) {
        if (
          this.position.x + playerRadius > box.min.x &&
          this.position.x - playerRadius < box.max.x &&
          testZ + playerRadius > box.min.z &&
          testZ - playerRadius < box.max.z
        ) {
          collideZ = true;
          break;
        }
      }
    }

    if (!collideZ) {
      this.position.z = testZ;
    } else {
      this.velocity.z = 0;
    }

    this.position.y = nextBaseY + this.currentStanceOffset;

    // Sync stats
    if (this.stats.isDowned) {
      this.stance = 'prone';
      this.stats.stance = 'prone';
      this.stats.isCrouching = false;
      this.stats.isProne = true;
      this.stats.isSliding = false;
      this.stats.isDiving = false;
      this.stats.isSprinting = false;
      this.stats.isAiming = false;
    } else {
      this.stats.stance = this.stance;
      this.stats.isCrouching = this.stance === 'crouch';
      this.stats.isProne = this.stance === 'prone';
      this.stats.isSliding = this.stance === 'slide';
      this.stats.isDiving = this.stance === 'dive';
    }

    // Recoil and firing bloom exponential decay with weapon-specific recovery rate
    const currentActiveSlot = this.getCurrentSlot();
    const recoverySpeed = (currentActiveSlot?.weapon.recoilRecovery ?? 15) * (currentActiveSlot?.isPackAPunched ? 1.35 : 1.0);
    const recoilDecay = Math.exp(-recoverySpeed * delta);
    this.recoilPitch *= recoilDecay;
    this.recoilYaw *= recoilDecay;
    this.firingBloom *= Math.exp(-7.5 * delta);

    // Consecutive spray shot tracking decay when not firing
    this.sprayTimer += delta;
    if (this.sprayTimer > 0.20) {
      this.consecutiveShots = Math.max(0, this.consecutiveShots - delta * 12.0);
    }

    // View model punch recoil decay
    this.weaponModelKickZ *= Math.exp(-22.0 * delta);
    this.weaponModelKickPitch *= Math.exp(-20.0 * delta);

    // Sync crosshair data to stats
    this.stats.firingBloom = this.firingBloom;
    this.stats.movementSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    this.stats.isGrounded = this.isGrounded;

    const finalPitch = Math.max(-Math.PI / 2.1, Math.min(Math.PI / 2.1, this.pitch + this.recoilPitch + this.diveCameraPitch));
    const finalYaw = this.yaw + this.recoilYaw;
    const downedRoll = this.stats.isDowned ? 0.22 : 0;
    const finalRoll = this.slideCameraRoll + downedRoll;

    this.camera.quaternion.setFromEuler(new THREE.Euler(finalPitch, finalYaw, finalRoll, 'YXZ'));

    // Aim Down Sights (ADS)
    this.stats.isAiming = !this.stats.isDowned && this.isRightMouseDown && !this.stats.isSprinting && !this.stats.isKnifing && !this.isDrinkingPerk && this.stance !== 'slide' && this.stance !== 'dive';
    const targetFov = this.stats.isAiming ? this.baseFov - 20 : (this.stance === 'slide' || this.stance === 'dive') ? this.baseFov + 5 : this.baseFov;
    this.camera.fov += (targetFov - this.camera.fov) * 0.2;
    this.camera.updateProjectionMatrix();

    // Perk-a-Cola Drinking Animation
    if (this.isDrinkingPerk) {
      this.perkDrinkTimer -= delta;
      const t = Math.max(0, Math.min(1.0, 1.0 - (this.perkDrinkTimer / this.perkDrinkTotalDuration)));

      // Trigger progressive gulp sound effects during the chug phase
      if (this.perkGulpAudioTriggers.length > 0 && t >= this.perkGulpAudioTriggers[0]) {
        this.perkGulpAudioTriggers.shift();
        soundEngine.playPerkDrinking();
      }

      // Grant perk effect & finish sound at t >= 0.78
      if (!this.perkAppliedDuringDrink && t >= 0.78 && this.currentDrinkingPerkId) {
        this.perkAppliedDuringDrink = true;
        this.applyPerk(this.currentDrinkingPerkId);
        soundEngine.playPerkFinished();
      }

      const bottle = this.perkBottleMeshGroup;
      const cap = bottle.getObjectByName('bottlecap') as THREE.Mesh | undefined;

      if (t < 0.22) {
        // Phase 1: Bring bottle into view from bottom right
        const ease = t / 0.22;
        bottle.position.set(0.18 - ease * 0.10, -0.45 + ease * 0.32, -0.38 + ease * 0.08);
        bottle.rotation.set(0.25 - ease * 0.25, 0.35 - ease * 0.35, 0.15 - ease * 0.15);
        if (cap) {
          cap.position.set(0, 0.176, 0);
          cap.rotation.set(0, 0, 0);
          cap.visible = true;
        }
      } else if (t < 0.32) {
        // Phase 1.5: Pop crown bottlecap - flies spinning upward and outward
        const ease = (t - 0.22) / 0.10;
        bottle.position.set(0.08 - ease * 0.04, -0.13 + ease * 0.03, -0.30);
        bottle.rotation.set(0, 0, -ease * 0.05);
        if (cap) {
          cap.position.set(ease * 0.15, 0.176 + ease * 0.18, -ease * 0.10);
          cap.rotation.z = ease * 3.5;
          cap.rotation.x = ease * 2.5;
        }
      } else if (t < 0.76) {
        // Phase 2: Chug! Bottle tilted back towards mouth/camera
        if (cap) cap.visible = false;
        const chugEase = (t - 0.32) / 0.44;
        const tilt = Math.sin(chugEase * Math.PI * 0.5);
        const gulpPulse = Math.sin((t - 0.32) * 20) * 0.008;

        bottle.position.set(0.04 + tilt * 0.03, -0.10 + tilt * 0.05 + gulpPulse, -0.30 + tilt * 0.10);
        bottle.rotation.set(tilt * 1.55, 0, gulpPulse * 2.5);

        // Subtle head tilt / chug nodding
        this.recoilPitch = Math.sin((t - 0.32) * 20) * 0.003;
      } else {
        // Phase 3: Lower empty bottle and toss off-screen down-left
        if (cap) cap.visible = false;
        const discardEase = (t - 0.76) / 0.24;
        bottle.position.set(0.01 - discardEase * 0.24, -0.05 - discardEase * 0.70, -0.20 - discardEase * 0.18);
        bottle.rotation.set(-1.55 + discardEase * 1.9, -discardEase * 0.7, -discardEase * 0.9);
      }

      if (this.perkDrinkTimer <= 0) {
        this.finishPerkDrink();
      }
    }

    // Weapon ViewModel Bobbing & Positioning
    if (this.weaponMeshGroup.children[0]) {
      const weaponModel = this.weaponMeshGroup.children[0] as THREE.Group;
      const isWunderwaffe = this.getCurrentSlot()?.weapon.id === 'wunderwaffe';
      const isRaygun = this.getCurrentSlot()?.weapon.id === 'raygun';
      let restingX = this.stats.isAiming ? 0.0 : 0.24;
      let restingY = this.stats.isAiming ? (isWunderwaffe ? -0.2 : isRaygun ? -0.32 : -0.15) : -0.22;
      let restingZ = this.stats.isAiming ? (isWunderwaffe ? -0.58 : isRaygun ? -0.62 : -0.32) : -0.45;

      let targetRotX = 0;
      let targetRotZ = 0;

      // Stance ViewModel Adjustments
      if (this.stance === 'prone') {
        restingY -= 0.05;
        restingZ -= 0.04;
        targetRotX += 0.08;
      } else if (this.stance === 'slide') {
        restingX += 0.03;
        restingY -= 0.06;
        targetRotZ -= 0.14;
      } else if (this.stance === 'dive') {
        restingX = 0.0;
        restingY = -0.35;
        restingZ = -0.3;
        targetRotX = 0.45;
      }

      // Perk Drinking Hide / Lower Weapon
      if (this.isDrinkingPerk) {
        const drinkProgress = 1.0 - (this.perkDrinkTimer / this.perkDrinkTotalDuration);
        if (drinkProgress < 0.88) {
          restingY = -0.8;
          weaponModel.visible = false;
        } else {
          weaponModel.visible = true;
          const returnEase = (drinkProgress - 0.88) / 0.12;
          restingY = -0.8 + returnEase * 0.58;
        }
      } else if (!this.stats.isKnifing) {
        weaponModel.visible = true;
      }

      // Reload Animation
      if (this.stats.isReloading && this.reloadTotalTime > 0) {
        const t = 1.0 - (this.reloadTimer / this.reloadTotalTime);
        // dip down and twist
        restingY -= Math.sin(t * Math.PI) * 0.15;
        targetRotX = Math.sin(t * Math.PI) * (Math.PI / 6); 
        targetRotZ = Math.sin(t * Math.PI) * (Math.PI / 12);
      }

      const isMoving = Math.hypot(this.velocity.x, this.velocity.z) > 0.1 && this.isGrounded;
      const bobX = isMoving ? Math.cos(this.bobTime * 0.5) * (this.stats.isAiming ? 0.0006 : 0.015) : 0;
      const bobY = isMoving ? Math.sin(this.bobTime) * (this.stats.isAiming ? 0.0008 : 0.02) : 0;

      weaponModel.position.x += (restingX + bobX - weaponModel.position.x) * 0.25;
      weaponModel.position.y += (restingY + bobY - weaponModel.position.y) * 0.25;
      weaponModel.position.z += (restingZ + this.weaponModelKickZ - weaponModel.position.z) * 0.35;

      weaponModel.rotation.x += (targetRotX - this.weaponModelKickPitch - weaponModel.rotation.x) * 0.35;
      weaponModel.rotation.z += (targetRotZ - weaponModel.rotation.z) * 0.2;
    }

    // Weapon Cooldown & Reloading
    this.fireCooldown = Math.max(0, this.fireCooldown - delta);
    this.muzzleFlashLight.intensity = Math.max(0, this.muzzleFlashLight.intensity - delta * 30);

    if (this.stats.isReloading) {
      this.reloadTimer -= delta;
      if (this.reloadTimer <= 0) {
        this.stats.isReloading = false;
        const slot = this.getCurrentSlot();
        if (slot) {
          const maxMag = slot.isPackAPunched ? slot.weapon.papMagazineSize : slot.weapon.magazineSize;
          const needed = maxMag - slot.currentMag;
          const toAdd = Math.min(needed, slot.reserveAmmo);
          slot.currentMag += toAdd;
          slot.reserveAmmo -= toAdd;
        }
      }
    } else if (
      !this.stats.isKnifing &&
      !this.isDrinkingPerk &&
      this.fireCooldown <= 0 &&
      (!this.stats.isDowned || this.getCurrentSlot()?.weapon.id === 'm1911')
    ) {
      // Auto-reload when ammo goes to 0 and reserve ammo is available
      const slot = this.getCurrentSlot();
      if (slot && slot.currentMag <= 0 && slot.reserveAmmo > 0) {
        this.reload();
      }
    }

    // Knife attack timer
    if (this.stats.isKnifing) {
      if (this.weaponMeshGroup.children[0]) {
        this.weaponMeshGroup.children[0].visible = false;
      }

      const knifeDuration = 0.55;
      const t = 1.0 - (this.knifeTimer / knifeDuration); // 0 to 1

      if (t < 0.2) {
        // Wind up
        const ease = t / 0.2;
        this.knifeMeshGroup.position.set(0.3 - ease * 0.1, -0.4 + ease * 0.2, -0.2 - ease * 0.1);
        this.knifeMeshGroup.rotation.set(Math.PI / 2 + ease * 0.2, -ease * 0.5, ease * 0.2);
      } else if (t < 0.5) {
        // Swipe
        const ease = (t - 0.2) / 0.3;
        this.knifeMeshGroup.position.set(0.2 - ease * 0.4, -0.2 + ease * 0.1, -0.3 - ease * 0.1);
        this.knifeMeshGroup.rotation.set(Math.PI / 2 + 0.2 - ease * 0.4, -0.5 + ease * 1.5, 0.2 + ease * 0.5);
      } else {
        // Retract
        const ease = (t - 0.5) / 0.5;
        this.knifeMeshGroup.position.set(-0.2 - ease * 0.1, -0.1 - ease * 0.4, -0.4 + ease * 0.2);
        this.knifeMeshGroup.rotation.set(Math.PI / 2 - 0.2 + ease * 0.2, 1.0, 0.7);
      }

      this.knifeTimer -= delta;
      
      // We only want to trigger the hit exactly once in the sweet spot of the swipe
      if (this.knifeTimer <= 0.35 && this.knifeTimer > 0.35 - delta) {
        onKnifeHit();
      }

      if (this.knifeTimer <= 0) {
        this.stats.isKnifing = false;
      }
    } else {
      this.knifeMeshGroup.position.set(0, -1, 0); // Hide
      if (this.weaponMeshGroup.children[0] && !this.isDrinkingPerk) {
        this.weaponMeshGroup.children[0].visible = true;
      }
    }

    // Continuous Fire for Automatic weapons
    const slot = this.getCurrentSlot();
    if (slot && this.isMouseDown && slot.weapon.isAutomatic && !this.stats.isReloading && !this.stats.isKnifing && !this.isDrinkingPerk) {
      this.shoot(onShootBullet, isInstantKillActive);
    }

    // Update Thrown Grenades
    for (let i = this.thrownGrenades.length - 1; i >= 0; i--) {
      const g = this.thrownGrenades[i];
      g.timer -= delta;
      g.velocity.y -= 15.0 * delta;
      g.mesh.position.addScaledVector(g.velocity, delta);

      // Bounce on floor
      if (g.mesh.position.y <= 0.15) {
        g.mesh.position.y = 0.15;
        g.velocity.y *= -0.4;
        g.velocity.x *= 0.6;
        g.velocity.z *= 0.6;
      }

      if (g.timer <= 0) {
        soundEngine.playExplosion(false);
        onGrenadeExplode(g.mesh.position.clone());
        this.camera.parent?.remove(g.mesh);
        this.thrownGrenades.splice(i, 1);
      }
    }
  }

  public shoot(
    onShootBullet: (ray: THREE.Raycaster, damage: number, isInstantKill: boolean) => void,
    isInstantKillActive: boolean
  ) {
    const slot = this.getCurrentSlot();
    if (!slot || (this.stats.isDowned && slot.weapon.id !== 'm1911') || this.fireCooldown > 0 || this.stats.isReloading || this.stats.isKnifing || this.isDrinkingPerk) return;

    if (slot.currentMag <= 0) {
      soundEngine.playDryFire();
      this.reload();
      return;
    }

    // Consume ammo
    slot.currentMag--;

    // Fire rate cooldown
    const hasDoubleTap = this.ownedPerks.has('doubletap');
    const fireInterval = (1 / slot.weapon.fireRate) * (hasDoubleTap ? 0.75 : 1.0);
    this.fireCooldown = fireInterval;

    // Stance modifiers for recoil and accuracy
    let stanceRecoilMult = 1.0;
    let stanceSpreadMult = 1.0;
    if (this.stance === 'prone' || this.stats.isProne) {
      stanceRecoilMult = slot.weapon.proneRecoilMultiplier ?? 0.40;
      stanceSpreadMult = 0.40;
    } else if (this.stance === 'crouch' || this.stats.isCrouching) {
      stanceRecoilMult = slot.weapon.crouchRecoilMultiplier ?? 0.65;
      stanceSpreadMult = 0.65;
    } else if (this.stance === 'slide' || this.stance === 'dive') {
      stanceRecoilMult = 1.35;
      stanceSpreadMult = 1.45;
    }

    // Aim Down Sights (ADS) modifiers
    const isAiming = this.stats.isAiming && !this.stats.isDowned;
    const adsRecoilMult = isAiming ? 0.45 : 1.0;
    const adsSpreadMult = isAiming ? (slot.weapon.adsSpreadMultiplier ?? 0.15) : 1.0;

    // Pack-a-Punch stability & recoil dampening
    const papRecoilMult = slot.isPackAPunched ? 0.75 : 1.0;
    const papSpreadMult = slot.isPackAPunched ? 0.80 : 1.0;

    // Double Tap perk recoil compensation
    const doubleTapRecoilMult = hasDoubleTap ? 0.88 : 1.0;

    // Total Recoil Impulse
    const totalRecoilMult = stanceRecoilMult * adsRecoilMult * papRecoilMult * doubleTapRecoilMult;

    // Track consecutive spray shots
    this.consecutiveShots++;
    this.sprayTimer = 0;

    // Consecutive shot spray escalation (escalates kick and spread during sustained fire)
    const sprayRamp = 1.0 + Math.min(1.4, (this.consecutiveShots - 1) * 0.08);

    // 1. True Permanent Pitch Climb: Pushes actual camera pitch up, requiring active mouse pull-down!
    const baseClimb = slot.weapon.recoilClimbPermanent ?? 0.015;
    const permanentClimb = baseClimb * totalRecoilMult * sprayRamp;
    this.pitch = Math.max(-Math.PI / 2.1, Math.min(Math.PI / 2.1, this.pitch + permanentClimb));

    // 2. Horizontal Spray Drift & Pattern Shake:
    const baseHorizClimb = slot.weapon.recoilClimbHorizontal ?? 0.003;
    const patternWave = Math.sin(this.consecutiveShots * 0.85);
    const horizClimb = (baseHorizClimb * 1.6 * patternWave + (Math.random() - 0.5) * baseHorizClimb * 1.2) * totalRecoilMult;
    this.yaw += horizClimb;

    // 3. Elastic Visual Camera Punch (Spring recoil that bounces)
    const baseKick = slot.weapon.recoilKick ?? 0.030;
    const baseHoriz = slot.weapon.recoilHorizontal ?? 0.015;
    this.recoilPitch = Math.min(0.24, this.recoilPitch + baseKick * totalRecoilMult * sprayRamp);
    const horizJitter = (Math.random() - 0.5) * 2 * baseHoriz * totalRecoilMult * sprayRamp;
    this.recoilYaw = Math.max(-0.065, Math.min(0.065, this.recoilYaw + horizJitter));

    // 4. View Model Recoil Kickback
    const kickImpulse = (slot.weapon.modelType === 'revolver' ? 0.085 : slot.weapon.modelType === 'shotgun' ? 0.075 : 0.045) * (isAiming ? 0.45 : 1.0) * (slot.isPackAPunched ? 0.8 : 1.0);
    this.weaponModelKickZ = Math.min(0.15, this.weaponModelKickZ + kickImpulse);
    this.weaponModelKickPitch = Math.min(0.30, this.weaponModelKickPitch + kickImpulse * 2.4);

    // 5. Continuous Firing Bloom Accumulation
    const bloomPerShot = slot.weapon.bloomPerShot ?? 0.18;
    const bloomIncrement = bloomPerShot * (isAiming ? 0.40 : 1.0) * (slot.isPackAPunched ? 0.75 : 1.0) * stanceRecoilMult * sprayRamp;
    this.firingBloom = Math.min(1.8, this.firingBloom + bloomIncrement);

    // Muzzle Flash
    this.muzzleFlashLight.intensity = 2.5;

    // Play Sound
    if (slot.isPackAPunched && slot.weapon.id === 'm1911') {
      soundEngine.playGunshot('pap_pistol');
    } else {
      soundEngine.playGunshot(slot.weapon.modelType);
    }

    // Dynamic Bullet Accuracy & Dispersion Calculation:
    const pelletCount = slot.weapon.pellets || 1;
    const baseDamage = slot.isPackAPunched ? slot.weapon.papDamage : slot.weapon.damage;
    const totalDamage = hasDoubleTap ? baseDamage * 2 : baseDamage;

    // First-shot precision vs continuous fire dispersion
    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const isSettledFirstShot = this.consecutiveShots <= 1 && this.firingBloom < 0.08 && this.isGrounded && horizontalSpeed < 1.2;
    const firstShotMult = isSettledFirstShot ? (slot.weapon.firstShotAccuracyMultiplier ?? 0.20) : 1.0;

    // Movement speed spread factor
    const moveRatio = Math.min(1.0, horizontalSpeed / this.sprintSpeed);
    const movementSpreadFactor = 1.0 + moveRatio * (isAiming ? 0.55 : 1.45);

    // Airborne / Jump penalty
    const airSpreadFactor = !this.isGrounded ? 2.2 : 1.0;

    // Rapid Fire Recoil Bloom Factor
    const maxBloomFactor = slot.weapon.maxBloomSpread ?? 3.0;
    const bloomSpreadFactor = 1.0 + (this.firingBloom * (maxBloomFactor - 1.0)) * (isSettledFirstShot ? 0.1 : 1.0);

    // Final Effective Spread Radius (in radians)
    const effectiveSpread = slot.weapon.spread * adsSpreadMult * stanceSpreadMult * movementSpreadFactor * airSpreadFactor * bloomSpreadFactor * papSpreadMult * firstShotMult;

    for (let p = 0; p < pelletCount; p++) {
      // Uniform circular distribution
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.sqrt(Math.random()) * effectiveSpread;
      const spreadX = Math.cos(angle) * radius;
      const spreadY = Math.sin(angle) * radius;

      const direction = new THREE.Vector3(spreadX, spreadY, -1).applyQuaternion(this.camera.quaternion).normalize();
      const raycaster = new THREE.Raycaster(this.position.clone(), direction, 0.1, slot.weapon.range);

      onShootBullet(raycaster, totalDamage / pelletCount, isInstantKillActive);
    }
  }

  public handleMouseMove(movementX: number, movementY: number) {
    if (!this.isLocked) return;
    const aimMultiplier = this.stats.isAiming ? 0.55 : 1.0;
    this.yaw -= movementX * this.mouseSensitivity * aimMultiplier;
    this.pitch -= movementY * this.mouseSensitivity * aimMultiplier;
  }
}
