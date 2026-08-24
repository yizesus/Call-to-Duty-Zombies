export type WeaponId =
  | 'm1911'
  | 'olympia'
  | 'm14'
  | 'mp40'
  | 'stg44'
  | 'trenchgun'
  | 'python'
  | 'galil'
  | 'rpd'
  | 'raygun'
  | 'wunderwaffe';

export type PerkId =
  | 'juggernog'
  | 'speedcola'
  | 'doubletap'
  | 'quickrevive'
  | 'staminup'
  | 'phdflopper';

export type PowerUpType =
  | 'insta_kill'
  | 'max_ammo'
  | 'double_points'
  | 'nuke'
  | 'carpenter'
  | 'fire_sale';

export interface WeaponData {
  id: WeaponId;
  name: string;
  papName: string;
  cost: number;
  ammoCost: number;
  damage: number;
  papDamage: number;
  headshotMultiplier: number;
  fireRate: number; // rounds per second
  magazineSize: number;
  papMagazineSize: number;
  maxReserveAmmo: number;
  papMaxReserveAmmo: number;
  reloadTime: number; // seconds
  papReloadTime: number;
  range: number;
  pellets?: number; // for shotguns
  spread: number;
  recoilKick?: number; // Vertical camera kick per shot (in radians)
  recoilHorizontal?: number; // Horizontal random jitter
  recoilClimbPermanent?: number; // True camera pitch climb per shot (requires active mouse pull-down control)
  recoilClimbHorizontal?: number; // Horizontal spray drift bias per shot
  recoilRecovery?: number; // Speed of recoil reset back to center
  bloomPerShot?: number; // Spread expansion per shot
  maxBloomSpread?: number; // Maximum multiplier for spread from rapid fire
  adsSpreadMultiplier?: number; // Multiplier when aiming down sights
  firstShotAccuracyMultiplier?: number; // First-shot settled accuracy multiplier
  crouchRecoilMultiplier?: number; // Recoil multiplier when crouched
  proneRecoilMultiplier?: number; // Recoil multiplier when prone
  isAutomatic: boolean;
  isEnergy?: boolean;
  bulletColor?: string;
  papBulletColor?: string;
  modelType: 'pistol' | 'rifle' | 'smg' | 'shotgun' | 'revolver' | 'lmg' | 'raygun' | 'wonder';
  description: string;
}

export interface WeaponSlot {
  weapon: WeaponData;
  isPackAPunched: boolean;
  currentMag: number;
  reserveAmmo: number;
}

export interface PerkData {
  id: PerkId;
  name: string;
  cost: number;
  color: string;
  icon: string;
  description: string;
  jingle: string;
}

export type PlayerStance = 'stand' | 'crouch' | 'prone' | 'slide' | 'dive';

export interface PlayerStats {
  health: number;
  maxHealth: number;
  points: number;
  kills: number;
  headshots: number;
  downs: number;
  revives: number;
  grenades: number;
  maxGrenades: number;
  stamina: number;
  maxStamina: number;
  isSprinting: boolean;
  isAiming: boolean;
  isReloading: boolean;
  isKnifing: boolean;
  isDowned: boolean;
  downedTimer?: number;
  stance: PlayerStance;
  isCrouching: boolean;
  isProne: boolean;
  isSliding: boolean;
  isDiving: boolean;
  isDrinkingPerk: boolean;
  firingBloom?: number;
  movementSpeed?: number;
  isGrounded?: boolean;
}

export interface ZombieInstance {
  id: number;
  mesh: any; // THREE.Group
  health: number;
  maxHealth: number;
  speed: number;
  isDog: boolean;
  isCrawler: boolean;
  isAttacking: boolean;
  attackCooldown: number;
  attackWindupTimer: number;
  attackPending: boolean;
  attackAnimationTimer: number;
  walkCycle: number;
  position: { x: number; y: number; z: number };
  targetBarrierId?: number;
  isVaultingWindow?: boolean;
  vaultProgress?: number;
  vaultDuration?: number;
  vaultStartPos?: { x: number; y: number; z: number };
  vaultEndPos?: { x: number; y: number; z: number };
  vaultBarrierId?: number;
}

export interface BarrierInstance {
  id: number;
  position: { x: number; y: number; z: number };
  rotation: number;
  planks: number; // 0 to 6 planks
  maxPlanks: number;
  mesh: any;
  plankMeshes: any[];
  width?: number;
  height?: number;
}

export interface WallBuyInstance {
  id: number;
  weaponId: WeaponId;
  position: { x: number; y: number; z: number };
  rotation: number;
  chalkMesh: any;
  chalkModelMesh?: any;
  chalkLight?: any;
  cost: number;
  ammoCost: number;
}

export interface DoorInstance {
  id: number;
  name: string;
  cost: number;
  isUnlocked: boolean;
  mesh: any;
  boundingBox: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number };
  openOffset: { x: number; y: number; z: number };
  collider?: any;
}

export interface PerkMachineInstance {
  id: PerkId;
  position: { x: number; y: number; z: number };
  rotation: number;
  mesh: any;
  lightMesh: any;
}

export interface MysteryBoxInstance {
  position: { x: number; y: number; z: number };
  rotation: number;
  mesh: any;
  lidMesh: any;
  beamMesh: any;
  boxLight?: any;
  isOpen: boolean;
  isSpinning: boolean;
  currentRollWeapon?: WeaponData;
  spinTimer: number;
  takeTimer?: number;
  readyToTake: boolean;
  cost: number;
  activeLocationIndex: number;
  floatingWeaponGroup?: any;
  weaponRotation?: number;
  weaponElevation?: number;
  cycleTimer?: number;
  cooldownTimer?: number;
}

export interface PackAPunchInstance {
  mesh: any;
  position: any;
  isPowered: boolean;
  isProcessing: boolean;
  processTimer: number;
  readyToTake: boolean;
  takeTimer: number;
  slottedWeapon?: WeaponData;
  floatingWeaponGroup?: any;
  coreMesh?: any;
  gears?: any[];
  papLight?: any;
  cradleMesh?: any;
  hasTransformed?: boolean;
}

export interface PowerUpInstance {
  id: number;
  type: PowerUpType;
  position: { x: number; y: number; z: number };
  mesh: any;
  timeRemaining: number;
}

export interface PointNotification {
  id: number;
  amount: number;
  type: 'hit' | 'body_kill' | 'headshot_kill' | 'knife_kill' | 'carpenter' | 'nuke' | 'barrier' | 'phd_flopper';
  x: number;
  y: number;
}

export type MapId = 'der_riese' | 'nacht_der_untoten';

export interface GameSettings {
  fov: number;
  mouseSensitivity: number;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  voiceVolume: number;
  showCrosshair: boolean;
  showMinimap: boolean;
  bloodEffects: boolean;
  bloom: boolean;
  selectedMap?: MapId;
}
