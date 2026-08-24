import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GameSettings, PerkId, PlayerStats, PointNotification, PowerUpType, WeaponSlot } from '../types';
import { soundEngine } from '../audio/SoundEngine';
import { buildZombiesMap, MapData } from '../game/mapBuilder';
import { PlayerController } from '../game/playerController';
import { ZombieManager } from '../game/zombieManager';
import { PowerUpManager } from '../game/powerupManager';
import { WEAPONS_CATALOG, MYSTERY_BOX_WEAPONS } from '../game/weaponsData';
import { PERKS_CATALOG } from '../game/perksData';
import { createWeapon3DModel } from '../game/weaponModelFactory';
import { HUD } from './HUD';
import { MiniMap } from './MiniMap';
import { PauseMenu } from './PauseMenu';
import { GameOverModal } from './GameOverModal';
import { MobileControls } from './MobileControls';

// Helper to safely create WebGL renderer with fallbacks
function createSafeWebGLRenderer(): THREE.WebGLRenderer {
  const configs: THREE.WebGLRendererParameters[] = [
    {
      antialias: true,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
      precision: 'highp',
      stencil: false,
      alpha: false,
      preserveDrawingBuffer: false,
    },
    {
      antialias: false,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
      precision: 'mediump',
      stencil: false,
      alpha: false,
      preserveDrawingBuffer: false,
    },
    {
      antialias: false,
      precision: 'lowp',
      stencil: false,
      alpha: false,
      failIfMajorPerformanceCaveat: false,
    },
  ];

  let lastError: any = null;
  for (const config of configs) {
    try {
      const r = new THREE.WebGLRenderer(config);
      return r;
    } catch (err) {
      lastError = err;
      console.warn('WebGLRenderer init attempt failed with profile, trying fallback profile...', err);
    }
  }

  throw lastError || new Error('THREE.WebGLRenderer: Error creating WebGL context.');
}

interface GameCanvasProps {
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  onReturnToMenu: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ settings, onUpdateSettings, onReturnToMenu }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // React State for HUD & UI
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isContextLost, setIsContextLost] = useState<boolean>(false);
  const [engineSessionKey, setEngineSessionKey] = useState<number>(0);

  const [round, setRound] = useState<number>(1);
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [currentWeaponSlot, setCurrentWeaponSlot] = useState<WeaponSlot | undefined>(undefined);
  const [interactPrompt, setInteractPrompt] = useState<string | null>(null);
  const [pointNotifications, setPointNotifications] = useState<PointNotification[]>([]);
  const [hitmarker, setHitmarker] = useState<{ active: boolean; isHeadshot: boolean; isKill?: boolean }>({ active: false, isHeadshot: false, isKill: false });
  const [isTargetInCrosshair, setIsTargetInCrosshair] = useState<boolean>(false);
  const [nukeFlash, setNukeFlash] = useState(false);
  const [activePowerUps, setActivePowerUps] = useState<Record<PowerUpType, number>>({
    insta_kill: 0,
    max_ammo: 0,
    double_points: 0,
    nuke: 0,
    carpenter: 0,
    fire_sale: 0,
  });
  const [isDogRound, setIsDogRound] = useState<boolean>(false);
  const [powerOn, setPowerOn] = useState<boolean>(false);
  const [ownedPerks, setOwnedPerks] = useState<PerkId[]>([]);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [playerPos, setPlayerPos] = useState<THREE.Vector3>(new THREE.Vector3());
  const [playerYaw, setPlayerYaw] = useState<number>(0);
  const [zombiesList, setZombiesList] = useState<any[]>([]);

  // Engine Refs
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    player: PlayerController;
    zombieManager: ZombieManager;
    powerUpManager: PowerUpManager;
    mapData: MapData;
    mysteryBoxSpinningWeaponMesh: THREE.Mesh | null;
    isGameRunning: boolean;
  } | null>(null);

  const isPausedRef = useRef<boolean>(false);
  const isGameOverRef = useRef<boolean>(false);
  const handleBulletShotRef = useRef<((ray: THREE.Raycaster, damage: number, isInstantKill: boolean) => void) | null>(null);

  useEffect(() => {
    isPausedRef.current = isPaused;
    if (isPaused && document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch (e) {
        // ignore
      }
    }
  }, [isPaused]);

  useEffect(() => {
    isGameOverRef.current = isGameOver;
    if (isGameOver && document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch (e) {
        // ignore
      }
    }
  }, [isGameOver]);

  // Add Point Notification helper
  const addPointNotification = useCallback((amount: number, type: PointNotification['type']) => {
    const id = Date.now() + Math.random();
    setPointNotifications((prev) => [...prev.slice(-4), { id, amount, type, x: 0, y: 0 }]);
    setTimeout(() => {
      setPointNotifications((prev) => prev.filter((p) => p.id !== id));
    }, 900);
  }, []);

  const triggerNukeFlash = useCallback(() => {
    setNukeFlash(true);
    window.setTimeout(() => setNukeFlash(false), 650);
  }, []);

  // Initialize Game on Mount
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Clear any previous canvas/elements
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    let renderer: THREE.WebGLRenderer;
    let scene: THREE.Scene;
    let camera: THREE.PerspectiveCamera;
    let player: PlayerController;
    let zombieManager: ZombieManager;
    let powerUpManager: PowerUpManager;
    let mapData: MapData;

    const handleContextLost = (event: Event) => {
      event.preventDefault(); // CRITICAL: Signal to browser that we handle context loss to prevent page blocking
      console.warn('WebGL context lost - preventing browser page blocking');
      setIsContextLost(true);
    };

    const handleContextRestored = () => {
      console.log('WebGL context restored');
      setIsContextLost(false);
      setEngineSessionKey((k) => k + 1);
    };

    try {
      // 1. Setup Three.js Scene, Camera, Renderer
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x050811);
      scene.fog = new THREE.FogExp2(0x050811, 0.035);

      camera = new THREE.PerspectiveCamera(settings.fov, window.innerWidth / window.innerHeight, 0.1, 200);
      renderer = createSafeWebGLRenderer();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

      container.appendChild(renderer.domElement);

      const currentMapId = settings.selectedMap || 'der_riese';

      // 2. Build 3D Map
      mapData = buildZombiesMap(scene, currentMapId);

      // 3. Setup Player, Zombies, PowerUps
      player = new PlayerController(camera, scene);
      player.setMap(currentMapId);
      player.mouseSensitivity = settings.mouseSensitivity;
      player.baseFov = settings.fov;

      zombieManager = new ZombieManager(scene);
      zombieManager.setMap(currentMapId);
      powerUpManager = new PowerUpManager(scene);

      player.onQuickReviveTriggered = () => {
        zombieManager.cancelAllAttacks();
      };

      zombieManager.startNewGame();

      engineRef.current = {
        renderer,
        scene,
        camera,
        player,
        zombieManager,
        powerUpManager,
        mapData,
        mysteryBoxSpinningWeaponMesh: null,
        isGameRunning: true,
      };

      // Global hook for perks in HUD
      (window as any).__playerPerks = player.ownedPerks;
      setWebglError(null);
    } catch (err: any) {
      console.error('Fatal WebGL initialization error:', err);
      setWebglError(err?.message || 'WebGL context could not be created');
      return;
    }

    // 4. Pointer Lock & Mouse Listeners
    const requestLockSafely = (ignorePause = false) => {
      if ((isPausedRef.current && !ignorePause) || isGameOverRef.current) return;
      if (document.pointerLockElement === container) return;
      try {
        const lockPromise = container.requestPointerLock?.();
        if (lockPromise && typeof (lockPromise as any).catch === 'function') {
          (lockPromise as any).catch(() => {
            // Benign error when user exits lock early or presses Escape
          });
        }
      } catch (err) {
        // Fallback for older browsers or security contexts
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      soundEngine.init();
      if (isPausedRef.current || isGameOverRef.current) return;

      if (!player.isLocked) {
        requestLockSafely();
        return;
      }
      if (e.button === 0) {
        player.isMouseDown = true;
        const isInsta = powerUpManager.activeEffects.insta_kill > 0;
        player.shoot(handleBulletShot, isInsta);
      } else if (e.button === 2) {
        player.isRightMouseDown = true;
      } else if (e.button === 1) {
        player.knife();
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) player.isMouseDown = false;
      else if (e.button === 2) player.isRightMouseDown = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (player.isLocked && !isPausedRef.current && !isGameOverRef.current) {
        player.handleMouseMove(e.movementX, e.movementY);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.init();
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!isPausedRef.current) {
          try {
            document.exitPointerLock?.();
          } catch (err) {
            // ignore
          }
        } else {
          requestLockSafely(true);
        }
        return;
      }

      if (isPausedRef.current || isGameOverRef.current) return;

      player.keys[e.code] = true;
      if (e.key) {
        player.keys[e.key] = true;
        player.keys[e.key.toLowerCase()] = true;
        player.keys[e.key.toUpperCase()] = true;
      }

      const code = e.code;
      const key = e.key ? e.key.toLowerCase() : '';

      if (code === 'KeyR' || key === 'r') {
        player.reload();
      } else if (code === 'KeyV' || key === 'v') {
        player.knife();
      } else if (code === 'KeyG' || code === 'KeyQ' || key === 'g' || key === 'q') {
        player.throwGrenade(scene);
      } else if (code === 'Digit1' || key === '1') {
        player.switchWeapon(0);
      } else if (code === 'Digit2' || key === '2') {
        player.switchWeapon(1);
      } else if (code === 'KeyF' || key === 'f') {
        handleInteractAction();
      } else if (code === 'KeyC' || code === 'ControlLeft' || code === 'ControlRight' || key === 'c') {
        player.toggleCrouch();
      } else if (code === 'KeyX' || key === 'x' || (code === 'KeyZ' && !player.keys['KeyW'])) {
        player.toggleProne();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      player.keys[e.code] = false;
      if (e.key) {
        player.keys[e.key] = false;
        player.keys[e.key.toLowerCase()] = false;
        player.keys[e.key.toUpperCase()] = false;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (isPausedRef.current || isGameOverRef.current) return;
      if (e.deltaY > 0) player.switchWeapon((player.currentWeaponIndex + 1) % player.weapons.length);
      else if (e.deltaY < 0) player.switchWeapon((player.currentWeaponIndex - 1 + player.weapons.length) % player.weapons.length);
    };

    const onPointerLockChange = () => {
      const isLocked = document.pointerLockElement === container;
      player.isLocked = isLocked;
      if (!isLocked) {
        player.keys = {};
        player.isMouseDown = false;
        player.isRightMouseDown = false;
        setIsPaused(true);
      } else {
        setIsPaused(false);
      }
    };

    const onPointerLockError = () => {
      // Gracefully handle or ignore pointer lock rejection
      player.isLocked = false;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('wheel', onWheel);
    window.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('pointerlockerror', onPointerLockError);

    // 5. Handle Bullet Shot Callback
    function handleBulletShot(ray: THREE.Raycaster, damage: number, isInstantKill: boolean) {
      if (!engineRef.current) return;
      const { zombieManager, player, scene } = engineRef.current;

      // Raycast against zombie meshes
      const zombieMeshes: THREE.Object3D[] = [];
      const meshToZombieMap = new Map<THREE.Object3D, { zombieId: number; isHead: boolean }>();

      for (const z of zombieManager.zombies) {
        z.mesh.traverse((child: any) => {
          if (child.isMesh) {
            zombieMeshes.push(child);
            meshToZombieMap.set(child, {
              zombieId: z.id,
              isHead: child.name === 'head',
            });
          }
        });
      }

      const intersects = ray.intersectObjects(zombieMeshes, false);
      const currentWeaponId = player.getCurrentSlot()?.weapon.id;
      const isRaygunShot = currentWeaponId === 'raygun';
      const isWunderwaffeShot = currentWeaponId === 'wunderwaffe';
      const mapImpact = isRaygunShot
        ? ray
            .intersectObjects(scene.children, true)
            .find((impact) => !meshToZombieMap.has(impact.object) && !player.camera.getObjectById(impact.object.id))
        : undefined;
      const raygunImpactPoint = intersects[0]?.point ?? mapImpact?.point;
      const groundSplashTarget = !intersects.length && raygunImpactPoint
        ? zombieManager.zombies
            .map((z) => ({ z, distance: z.mesh.position.distanceTo(raygunImpactPoint) }))
            .filter((entry) => entry.distance <= 2.75)
            .sort((a, b) => a.distance - b.distance)[0]?.z
        : undefined;
      const traceStart = player.muzzleFlashLight.getWorldPosition(new THREE.Vector3());
      const traceEnd = traceStart.clone().add(ray.ray.direction.clone().multiplyScalar(ray.far));
      if (intersects.length > 0) {
        const hitDistance = ray.ray.origin.distanceTo(intersects[0].point);
        traceEnd.copy(traceStart).add(ray.ray.direction.clone().multiplyScalar(hitDistance));
      }

      if (isWunderwaffeShot) {
        zombieManager.createElectricArc(traceStart, traceEnd, 0);
      } else {
        const traceGeometry = new THREE.BufferGeometry().setFromPoints([traceStart, traceEnd]);
        const traceMaterial = new THREE.LineBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.8,
          depthTest: false,
        });
        const trace = new THREE.Line(traceGeometry, traceMaterial);
        scene.add(trace);
        window.setTimeout(() => {
          scene.remove(trace);
          traceGeometry.dispose();
          traceMaterial.dispose();
        }, 70);
      }

      if (isRaygunShot && raygunImpactPoint) {
        soundEngine.playExplosion(false);

        const burst = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 12, 8),
          new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.9,
            depthTest: false,
          })
        );
        burst.position.copy(raygunImpactPoint);
        scene.add(burst);
        const burstLight = new THREE.PointLight(0x22d3ee, 5, 4);
        burstLight.position.copy(raygunImpactPoint);
        scene.add(burstLight);
        const burstStartedAt = performance.now();
        const animateBurst = () => {
          const progress = Math.min(1, (performance.now() - burstStartedAt) / 180);
          burst.scale.setScalar(1 + progress * 5);
          (burst.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - progress);
          burstLight.intensity = 5 * (1 - progress);
          if (progress < 1) {
            requestAnimationFrame(animateBurst);
          } else {
            scene.remove(burst);
            scene.remove(burstLight);
            burst.geometry.dispose();
            (burst.material as THREE.Material).dispose();
          }
        };
        requestAnimationFrame(animateBurst);
      }

      if (intersects.length > 0 || groundSplashTarget) {
        const hit = intersects[0];
        const hitInfo = hit ? meshToZombieMap.get(hit.object) : { zombieId: groundSplashTarget!.id, isHead: false };
        if (hitInfo) {
          const slot = player.getCurrentSlot();
          const weapon = slot?.weapon;
          const headshotMult = weapon?.headshotMultiplier ?? 3.5;
          const isWunderwaffe = weapon && weapon.id === 'wunderwaffe';
          const isRaygun = weapon && weapon.id === 'raygun';

          const hitZombie = zombieManager.zombies.find((z) => z.id === hitInfo.zombieId);
          // Check if head mesh directly or hit near head height
          const isUpperHeadHit = hitZombie
            ? (hit
                ? (hitZombie.isDog
                    ? (hit.point.y - hitZombie.mesh.position.y >= 0.7 && hit.point.z - hitZombie.mesh.position.z >= 0.35)
                    : (hit.point.y - hitZombie.mesh.position.y >= 1.85))
                : false)
            : false;
          const isHeadshot = hitInfo.isHead || isUpperHeadHit;

          const impactPoint = raygunImpactPoint ?? hitZombie?.mesh.position ?? new THREE.Vector3();
          const targets = [{ id: hitInfo.zombieId, isHeadshot, point: impactPoint }];

          if (isRaygun) {
            const blastRadius = 2.75;
            zombieManager.zombies
              .filter((z) => z.id !== hitInfo.zombieId)
              .map((z) => ({
                id: z.id,
                dist: z.mesh.position.distanceTo(impactPoint),
                pos: z.mesh.position.clone(),
              }))
              .filter((z) => z.dist <= blastRadius)
              .forEach((z) => {
                targets.push({ id: z.id, isHeadshot: false, point: z.pos });
              });
          }

          if (isWunderwaffe) {
            const firstHitZombie = zombieManager.zombies.find((z) => z.id === hitInfo.zombieId);
            if (firstHitZombie) {
              const others = zombieManager.zombies
                .filter((z) => z.id !== hitInfo.zombieId)
                .map((z) => ({
                  id: z.id,
                  dist: z.mesh.position.distanceTo(firstHitZombie.mesh.position),
                  pos: z.mesh.position.clone(),
                }))
                .filter((z) => z.dist < 10.0) // Chaining distance limit
                .sort((a, b) => a.dist - b.dist)
                .slice(0, 9); // Max 10 zombies total (1 initial + 9 chained)

              others.forEach((o) => {
                targets.push({ id: o.id, isHeadshot: false, point: o.pos });
              });
            }
          }

          let anyHeadshot = false;
          let anyKilled = false;

          targets.forEach((target, targetIndex) => {
            if (isWunderwaffe && targetIndex > 0) {
              zombieManager.createElectricArc(targets[targetIndex - 1].point, target.point);
            }
            const targetDistance = isRaygun ? target.point.distanceTo(impactPoint) : 0;
            const splashFalloff = isRaygun ? Math.max(0.25, 1 - targetDistance / 3.5) : 1;
            const result = zombieManager.damageZombie(
              target.id,
              isWunderwaffe ? 99999 : damage * splashFalloff,
              target.isHeadshot,
              target.point,
              isInstantKill || isWunderwaffe,
              headshotMult
            );

            if (result.headshot) anyHeadshot = true;
            if (result.killed) anyKilled = true;

            // Score and points calculation (Authentic CoD Zombies Scoring)
            const doublePts = powerUpManager.activeEffects.double_points > 0;
            const multiplier = doublePts ? 2 : 1;

            if (result.killed) {
              player.stats.kills++;
              if (result.headshot) {
                player.stats.headshots++;
                const pts = 100 * multiplier;
                player.stats.points += pts;
                addPointNotification(pts, 'headshot_kill');
              } else {
                const pts = 60 * multiplier;
                player.stats.points += pts;
                addPointNotification(pts, 'body_kill');
              }
              // Powerup drop chance (regular rounds only; ONLY when zombie is killed inside the map)
              if (!zombieManager.isDogRound && result.isInsideMap && Math.random() < 0.06) {
                powerUpManager.dropRandomPowerUp(result.position, result.isInsideMap);
              }
            } else {
              const pts = 10 * multiplier;
              player.stats.points += pts;
              addPointNotification(pts, 'hit');
            }
          });

          // Hitmarker UI and Audio trigger
          soundEngine.playHitmarker(anyHeadshot, anyKilled);
          setHitmarker({ active: true, isHeadshot: anyHeadshot, isKill: anyKilled });
          setTimeout(
            () => setHitmarker({ active: false, isHeadshot: false, isKill: false }),
            anyKilled ? 120 : 85
          );
        }
      }
    }
    handleBulletShotRef.current = handleBulletShot;

    // 6. Handle Knife Melee
    function handleKnifeMelee() {
      if (!engineRef.current) return;
      const { player, zombieManager, powerUpManager } = engineRef.current;
      const playerPos = player.position;
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(player.camera.quaternion);

      // Find closest zombie in melee reach in front of player
      let targetZombie: { id: number; dist: number; pos: THREE.Vector3 } | null = null;

      for (const z of zombieManager.zombies) {
        const dist = playerPos.distanceTo(z.mesh.position);
        if (dist < 3.8) {
          const dirToZombie = new THREE.Vector3().subVectors(z.mesh.position, playerPos).normalize();
          if (forward.dot(dirToZombie) > 0.35) {
            if (!targetZombie || dist < targetZombie.dist) {
              targetZombie = { id: z.id, dist, pos: z.mesh.position.clone() };
            }
          }
        }
      }

      if (targetZombie) {
        soundEngine.playKnifeHit();
        const isInstaKill = powerUpManager.activeEffects.insta_kill > 0;
        const doublePts = powerUpManager.activeEffects.double_points > 0;
        const multiplier = doublePts ? 2 : 1;
        const knifeDamage = 150;
        const result = zombieManager.damageZombie(
          targetZombie.id,
          knifeDamage,
          false,
          targetZombie.pos,
          isInstaKill
        );

        if (result.killed) {
          player.stats.kills++;
          const pts = 130 * multiplier;
          player.stats.points += pts;
          addPointNotification(pts, 'knife_kill');
          if (!zombieManager.isDogRound && result.isInsideMap && Math.random() < 0.06) {
            powerUpManager.dropRandomPowerUp(result.position, result.isInsideMap);
          }
        } else {
          const pts = 10 * multiplier;
          player.stats.points += pts;
          addPointNotification(pts, 'hit');
        }

        // Trigger hitmarker UI & audio for tactile feedback
        soundEngine.playHitmarker(false, result.killed);
        setHitmarker({ active: true, isHeadshot: false, isKill: result.killed });
        setTimeout(
          () => setHitmarker({ active: false, isHeadshot: false, isKill: false }),
          result.killed ? 120 : 85
        );
      }
    }

    // Active Explosion VFX List
    const activeExplosions: {
      ringMesh: THREE.Mesh;
      domeMesh: THREE.Mesh;
      light: THREE.PointLight;
      particles: { mesh: THREE.Mesh; velocity: THREE.Vector3 }[];
      elapsed: number;
      duration: number;
    }[] = [];

    function spawnExplosionVFX(
      scene: THREE.Scene,
      pos: THREE.Vector3,
      primaryColor: number,
      secondaryColor: number,
      maxRadius: number,
      duration: number,
      isPhd: boolean = false
    ) {
      const ringGeo = new THREE.RingGeometry(0.3, 1.2, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: primaryColor,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(pos.x, pos.y - 1.2, pos.z);
      scene.add(ringMesh);

      const domeGeo = new THREE.SphereGeometry(0.8, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
      const domeMat = new THREE.MeshBasicMaterial({
        color: secondaryColor,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        wireframe: false,
        depthWrite: false,
      });
      const domeMesh = new THREE.Mesh(domeGeo, domeMat);
      domeMesh.position.set(pos.x, pos.y - 1.2, pos.z);
      scene.add(domeMesh);

      const light = new THREE.PointLight(primaryColor, isPhd ? 18.0 : 8.0, maxRadius * 2);
      light.position.set(pos.x, pos.y - 0.4, pos.z);
      scene.add(light);

      const particleList: { mesh: THREE.Mesh; velocity: THREE.Vector3 }[] = [];
      const pGeo = new THREE.SphereGeometry(0.09, 6, 6);
      const pColors = isPhd ? [0xf43f5e, 0xc084fc, 0xfbbf24, 0xa855f7] : [0xf97316, 0xef4444, 0xfbbf24];
      const count = isPhd ? 28 : 16;
      for (let i = 0; i < count; i++) {
        const pMat = new THREE.MeshBasicMaterial({
          color: pColors[i % pColors.length],
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
        });
        const pMesh = new THREE.Mesh(pGeo, pMat);
        pMesh.position.copy(pos);
        pMesh.position.y -= 0.8;
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const speed = (isPhd ? 8.0 : 5.0) + Math.random() * (isPhd ? 9.0 : 6.0);
        const velocity = new THREE.Vector3(
          Math.cos(angle) * speed,
          3.0 + Math.random() * (isPhd ? 6.0 : 4.0),
          Math.sin(angle) * speed
        );
        scene.add(pMesh);
        particleList.push({ mesh: pMesh, velocity });
      }

      activeExplosions.push({
        ringMesh,
        domeMesh,
        light,
        particles: particleList,
        elapsed: 0,
        duration,
      });
    }

    // 7. Handle Grenade Explosion
    function handleGrenadeExplosion(pos: THREE.Vector3) {
      if (!engineRef.current) return;
      const { zombieManager, player, scene } = engineRef.current;
      const radius = 6.5;
      const doublePts = powerUpManager.activeEffects.double_points > 0;
      const multiplier = doublePts ? 2 : 1;

      // Spawn visual fiery explosion VFX
      spawnExplosionVFX(scene, pos, 0xf97316, 0xef4444, 6.5, 0.55, false);

      for (let i = zombieManager.zombies.length - 1; i >= 0; i--) {
        const z = zombieManager.zombies[i];
        const dist = pos.distanceTo(z.mesh.position);
        if (dist <= radius) {
          const damage = Math.floor((1 - dist / radius) * 1200);
          const result = zombieManager.damageZombie(z.id, damage, false, z.mesh.position, false);
          if (result.killed) {
            player.stats.kills++;
            const pts = 60 * multiplier;
            player.stats.points += pts;
            addPointNotification(pts, 'body_kill');
          }
        }
      }
    }

    // 7b. Handle PhD Flopper Dolphin Dive Nuclear Explosion!
    function handlePhdExplosion(pos: THREE.Vector3) {
      if (!engineRef.current) return;
      const { zombieManager, player, scene } = engineRef.current;

      // Play heavy PhD Flopper explosion sound
      soundEngine.playPhdExplosion();

      // Screen impulse / visceral camera kick
      player.recoilPitch = Math.min(0.12, player.recoilPitch + 0.08);
      player.recoilYaw = (Math.random() - 0.5) * 0.04;

      // Hitmarker flash on successful dive blast
      setHitmarker({ active: true, isHeadshot: true });
      setTimeout(() => setHitmarker({ active: false, isHeadshot: false }), 120);

      // Create glowing purple/magenta nuclear blast VFX
      spawnExplosionVFX(scene, pos, 0xc084fc, 0xa855f7, 9.0, 0.75, true);

      const radius = 9.0;
      const doublePts = powerUpManager.activeEffects.double_points > 0;
      const multiplier = doublePts ? 2 : 1;

      for (let i = zombieManager.zombies.length - 1; i >= 0; i--) {
        const z = zombieManager.zombies[i];
        const dist = pos.distanceTo(z.mesh.position);
        if (dist <= radius) {
          const falloff = Math.max(0.4, 1.0 - dist / radius);
          const damage = Math.floor(3500 * falloff);
          const result = zombieManager.damageZombie(z.id, damage, false, z.mesh.position, false);
          if (result.killed) {
            player.stats.kills++;
            const pts = 100 * multiplier;
            player.stats.points += pts;
            addPointNotification(pts, 'phd_flopper');
          }
        }
      }
    }

    let lastRepairTime = 0;

    // 8. Handle Interact [F] Action
    function handleInteractAction() {
      if (!engineRef.current) return;
      const { player, mapData, powerUpManager } = engineRef.current;
      if (player.stats.isDowned) return;
      const pos = player.position;

      // 1. Power Switch
      if (!mapData.powerSwitch.isOn && pos.distanceTo(new THREE.Vector3(mapData.powerSwitch.position.x, pos.y, mapData.powerSwitch.position.z)) < 3.2) {
        mapData.powerSwitch.isOn = true;
        mapData.powerSwitch.mesh.userData.leverAnimation = 0;
        mapData.packAPunch.isPowered = true;
        soundEngine.playPowerOn();
        setPowerOn(true);
        addPointNotification(100, 'barrier');
        return;
      }

      // 2. Barricade Repair
      for (const barrier of mapData.barriers) {
        const bPos = new THREE.Vector3(barrier.position.x, pos.y, barrier.position.z);
        if (pos.distanceTo(bPos) < 3.0 && barrier.planks < barrier.maxPlanks) {
          const now = performance.now();
          if (now - lastRepairTime < 800) return; // 800ms delay between planks
          lastRepairTime = now;

          if (barrier.plankMeshes[barrier.planks]) {
            const plank = barrier.plankMeshes[barrier.planks];
            plank.visible = true;
            plank.userData.repairProgress = 0;
            plank.userData.repairStartY = plank.position.y - 0.18;
            plank.scale.set(0.12, 1, 1);
            plank.position.y = plank.userData.repairStartY;
          }
          barrier.planks++;
          soundEngine.playBarrierRepair();
          const doublePts = powerUpManager.activeEffects.double_points > 0;
          const multiplier = doublePts ? 2 : 1;
          const pts = 10 * multiplier;
          player.stats.points += pts;
          addPointNotification(pts, 'barrier');
          return;
        }
      }

      // 3. Wall Buys
      for (const wb of mapData.wallBuys) {
        const wbPos = new THREE.Vector3(wb.position.x, pos.y, wb.position.z);
        if (pos.distanceTo(wbPos) < 2.8) {
          const weapon = WEAPONS_CATALOG[wb.weaponId];
          const ownedSlot = player.weapons.find((w) => w.weapon.id === weapon.id);
          const hasWeapon = !!ownedSlot;
          const isPap = ownedSlot?.isPackAPunched || false;

          // Official CoD Zombies pricing:
          // - Un-upgraded weapon ammo: wb.ammoCost
          // - Pack-a-Punched (PaP) upgraded ammo: 4500 points
          const cost = hasWeapon ? (isPap ? 4500 : wb.ammoCost) : wb.cost;

          if (player.stats.points >= cost) {
            if (hasWeapon && ownedSlot) {
              const maxReserve = isPap ? weapon.papMaxReserveAmmo : weapon.maxReserveAmmo;
              if (ownedSlot.reserveAmmo >= maxReserve) {
                return; // Ammo already full
              }
              player.stats.points -= cost;
              ownedSlot.reserveAmmo = maxReserve;
              soundEngine.playPurchase();
            } else {
              player.stats.points -= cost;
              player.addWeapon(weapon);
            }
          }
          return;
        }
      }

      // 4. Doors & Debris
      for (const door of mapData.doors) {
        if (!door.isUnlocked) {
          const dPos = new THREE.Vector3(
            (door.boundingBox.minX + door.boundingBox.maxX) / 2,
            pos.y,
            (door.boundingBox.minZ + door.boundingBox.maxZ) / 2
          );
          if (pos.distanceTo(dPos) < 3.8) {
            if (player.stats.points >= door.cost) {
              player.stats.points -= door.cost;
              door.isUnlocked = true;
              door.mesh.userData.basePosition = door.mesh.position.clone();
              door.mesh.userData.purchaseAnimation = 0;
              soundEngine.playDoorOpen();

              // Remove door collider completely
              if (door.collider) {
                const idx = mapData.colliders.indexOf(door.collider);
                if (idx !== -1) mapData.colliders.splice(idx, 1);
              }
              // Also filter out any overlapping bounding boxes
              mapData.colliders = mapData.colliders.filter(
                (b) =>
                  b !== door.collider &&
                  !(
                    b.min.x <= door.boundingBox.maxX &&
                    b.max.x >= door.boundingBox.minX &&
                    b.min.z <= door.boundingBox.maxZ &&
                    b.max.z >= door.boundingBox.minZ
                  )
              );
            }
            return;
          }
        }
      }

      // 5. Mystery Box
      const mb = mapData.mysteryBox;
      const mbPos = new THREE.Vector3(mb.position.x, pos.y, mb.position.z);
      if (pos.distanceTo(mbPos) < 3.2) {
        const isFireSale = powerUpManager.activeEffects.fire_sale > 0;
        const boxCost = isFireSale ? 10 : mb.cost;

        if (mb.readyToTake && mb.currentRollWeapon) {
          // Player takes rolled weapon
          player.addWeapon(mb.currentRollWeapon);
          soundEngine.playPurchase();
          mb.readyToTake = false;
          mb.isOpen = false;
          mb.cooldownTimer = 3.5; // Delay before Mystery Box can be reopened
          mb.currentRollWeapon = undefined;
          if (mb.floatingWeaponGroup) {
            mb.mesh.remove(mb.floatingWeaponGroup);
            mb.floatingWeaponGroup = null;
          }
        } else if (!mb.isOpen && !mb.isSpinning && (!mb.cooldownTimer || mb.cooldownTimer <= 0) && player.stats.points >= boxCost) {
          player.stats.points -= boxCost;
          mb.isOpen = true;
          mb.isSpinning = true;
          mb.spinTimer = 4.2; // Spin for 4.2 seconds
          mb.takeTimer = 12.0;
          mb.readyToTake = false;
          mb.cooldownTimer = 0;
          mb.weaponRotation = 0;
          mb.weaponElevation = 0.5;
          mb.cycleTimer = 0.08;

          // Clear any previous floating mesh
          if (mb.floatingWeaponGroup) {
            mb.mesh.remove(mb.floatingWeaponGroup);
            mb.floatingWeaponGroup = null;
          }

          // Create initial spinning weapon model (excluding weapons currently owned by player)
          const playerOwnedIds = new Set(player.weapons.map((s) => s.weapon.id));
          const availablePool = MYSTERY_BOX_WEAPONS.filter((wId) => !playerOwnedIds.has(wId));
          const rollPool = availablePool.length > 0 ? availablePool : MYSTERY_BOX_WEAPONS;
          const initialKey = rollPool[Math.floor(Math.random() * rollPool.length)];
          const initialWeapon = WEAPONS_CATALOG[initialKey];
          mb.currentRollWeapon = initialWeapon;

          const weaponGroup = new THREE.Group();
          const model = createWeapon3DModel(initialWeapon);
          weaponGroup.add(model);
          weaponGroup.position.set(0, 0.5, 0);
          mb.mesh.add(weaponGroup);
          mb.floatingWeaponGroup = weaponGroup;

          if (mb.boxLight) {
            mb.boxLight.intensity = 2.5;
            mb.boxLight.color.setHex(0xfbbf24);
          }

          soundEngine.playMysteryBoxJingle();
        }
        return;
      }

      // 6. Perk-a-Cola Machines
      if (mapData.powerSwitch.isOn) {
        for (const perkMachine of mapData.perkMachines) {
          const pmPos = new THREE.Vector3(perkMachine.position.x, pos.y, perkMachine.position.z);
          if (pos.distanceTo(pmPos) < 3.0) {
            const perk = PERKS_CATALOG[perkMachine.id];
            if (!player.ownedPerks.has(perk.id) && !player.isDrinkingPerk && player.stats.points >= perk.cost) {
              player.stats.points -= perk.cost;
              player.startDrinkingPerk(perk.id);
            }
            return;
          }
        }
      }

      // 7. Pack-a-Punch Machine
      if (mapData.powerSwitch.isOn) {
        const pap = mapData.packAPunch;
        const papPos = new THREE.Vector3(pap.position.x, pos.y, pap.position.z);
        if (pos.distanceTo(papPos) < 3.2) {
          // Retrieve finished Pack-a-Punched weapon
          if (pap.readyToTake && pap.slottedWeapon) {
            player.receivePackAPunchedWeapon(pap.slottedWeapon);
            soundEngine.playPackAPunchRetrieve();
            if (pap.floatingWeaponGroup) {
              pap.mesh.remove(pap.floatingWeaponGroup);
              pap.floatingWeaponGroup = null;
            }
            pap.readyToTake = false;
            pap.slottedWeapon = undefined;
            return;
          }

          // Insert weapon into Pack-a-Punch
          if (!pap.isProcessing && !pap.readyToTake) {
            const currentSlot = player.getCurrentSlot();
            if (currentSlot && !currentSlot.isPackAPunched && player.stats.points >= 5000) {
              player.stats.points -= 5000;
              const weaponToUpgrade = player.removeCurrentWeaponForPackAPunch();
              if (weaponToUpgrade) {
                pap.slottedWeapon = weaponToUpgrade;
                pap.isProcessing = true;
                pap.processTimer = 4.0;
                pap.hasTransformed = false;
                soundEngine.playPackAPunchInsert();

                if (pap.floatingWeaponGroup) {
                  pap.mesh.remove(pap.floatingWeaponGroup);
                  pap.floatingWeaponGroup = null;
                }

                // Spawn starting weapon model on cradle
                const weaponGroup = new THREE.Group();
                const unupgradedModel = createWeapon3DModel(weaponToUpgrade, false);
                weaponGroup.add(unupgradedModel);
                weaponGroup.position.set(0, 1.35, 0.75);
                weaponGroup.rotation.y = Math.PI / 2;
                pap.mesh.add(weaponGroup);
                pap.floatingWeaponGroup = weaponGroup;
              }
            }
            return;
          }
        }
      }
    }

    // 9. Resize Handling
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    // 10. Main Game Animation Loop
    let lastTime = performance.now();
    let animId: number;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const delta = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (!engineRef.current || isPausedRef.current || isGameOverRef.current) {
        renderer.render(scene, camera);
        return;
      }

      const { player, zombieManager, powerUpManager, mapData } = engineRef.current;

      const powerSwitch = mapData.powerSwitch;
      if (powerSwitch.mesh.userData.leverAnimation !== undefined) {
        powerSwitch.mesh.userData.leverAnimation = Math.min(1, powerSwitch.mesh.userData.leverAnimation + delta / 0.5);
        const progress = powerSwitch.mesh.userData.leverAnimation;
        const eased = 1 - Math.pow(1 - progress, 3);
        powerSwitch.leverMesh.rotation.z = Math.PI / 4 + (-Math.PI / 2) * eased;
        if (progress >= 1) delete powerSwitch.mesh.userData.leverAnimation;
      }
      const statusLight = powerSwitch.mesh.getObjectByName('powerStatusLight') as THREE.Mesh | undefined;
      if (statusLight) {
        const statusMaterial = statusLight.material as THREE.MeshStandardMaterial;
        statusMaterial.color.setHex(powerSwitch.isOn ? 0x22c55e : 0xef4444);
        statusMaterial.emissive.setHex(powerSwitch.isOn ? 0x16a34a : 0x991b1b);
      }

      for (const barrier of mapData.barriers) {
        for (const plank of barrier.plankMeshes) {
          if (plank.userData.repairProgress === undefined) continue;
          plank.userData.repairProgress = Math.min(1, plank.userData.repairProgress + delta / 0.45);
          const progress = plank.userData.repairProgress;
          const eased = 1 - Math.pow(1 - progress, 3);
          const overshoot = Math.sin(progress * Math.PI) * 0.08;
          plank.scale.x = 0.12 + eased * 0.88;
          plank.position.y = plank.userData.repairStartY + eased * 0.18 + overshoot;
          if (progress >= 1) {
            plank.scale.x = 1;
            plank.position.y = plank.userData.repairStartY + 0.18;
            delete plank.userData.repairProgress;
            delete plank.userData.repairStartY;
          }
        }
      }

      for (const door of mapData.doors) {
        if (door.mesh.userData.purchaseAnimation === undefined) continue;
        door.mesh.userData.purchaseAnimation = Math.min(1, door.mesh.userData.purchaseAnimation + delta / 1.4);
        const progress = door.mesh.userData.purchaseAnimation;
        const eased = 1 - Math.pow(1 - progress, 3);
        const openingOffset = new THREE.Vector3(door.openOffset.x, door.openOffset.y, door.openOffset.z).multiplyScalar(eased);
        door.mesh.position.copy(door.mesh.userData.basePosition ?? door.mesh.position);
        door.mesh.position.add(openingOffset);
        if (progress >= 1) delete door.mesh.userData.purchaseAnimation;
      }

      // Update Player
      player.update(
        delta,
        mapData.colliders,
        handleBulletShot,
        handleKnifeMelee,
        handleGrenadeExplosion,
        powerUpManager.activeEffects.insta_kill > 0,
        handlePhdExplosion
      );

      // Update Zombies
      zombieManager.update(
        delta,
        player.position,
        mapData.barriers,
        mapData.colliders,
        mapData.doors,
        mapData.spawnPoints,
        (damage) => {
          player.takeDamage(damage);
        },
        (completedRound, isDog, dropPosition) => {
          if (isDog) {
            // Guaranteed Max Ammo drop on dog round completion inside playable area
            const isDropInside = dropPosition ? zombieManager.isInsidePlayableMap(dropPosition) : false;
            const spawnPos = isDropInside && dropPosition ? dropPosition.clone() : player.position.clone();
            spawnPos.y = Math.max(0.6, spawnPos.y);
            powerUpManager.spawnPowerUp('max_ammo', spawnPos);
          }
        },
        player.stats.isDowned && player.quickReviveDowned
      );

      // Update Power-Ups
      powerUpManager.update(delta, player.position, (type) => {
        if (type === 'max_ammo') {
          player.refillMaxAmmo();
        } else if (type === 'nuke') {
          const killed = zombieManager.nukeAllZombies();
          triggerNukeFlash();
          const pts = 400 * (powerUpManager.activeEffects.double_points > 0 ? 2 : 1);
          player.stats.points += pts;
          player.stats.kills += killed;
          addPointNotification(pts, 'nuke');
        } else if (type === 'carpenter') {
          // Rebuild all barricade planks
          for (const b of mapData.barriers) {
            b.planks = b.maxPlanks;
            b.plankMeshes.forEach((m) => (m.visible = true));
          }
          const pts = 200 * (powerUpManager.activeEffects.double_points > 0 ? 2 : 1);
          player.stats.points += pts;
          addPointNotification(pts, 'carpenter');
        }
      });

      // Update Mystery Box Animation & 3D Weapon Rotation
      const mb = mapData.mysteryBox;
      if (mb.isOpen) {
        // Smoothly swing open lid backward out of the way
        mb.lidMesh.rotation.x += (-Math.PI * 0.65 - mb.lidMesh.rotation.x) * Math.min(1, delta * 6);
        if (mb.boxLight) {
          mb.boxLight.intensity = Math.min(3.0, mb.boxLight.intensity + delta * 3);
        }

        // Rise weapon out of box into majestic hover position
        if (mb.weaponElevation !== undefined) {
          mb.weaponElevation += (1.65 - mb.weaponElevation) * Math.min(1, delta * 3.5);
        } else {
          mb.weaponElevation = 1.65;
        }

          if (mb.weaponRotation === undefined) mb.weaponRotation = 0;

        if (mb.isSpinning) {
          mb.spinTimer -= delta;

          // Cycle through weapon models rapidly
          if (mb.cycleTimer === undefined) mb.cycleTimer = 0.08;
          mb.cycleTimer -= delta;

          if (mb.cycleTimer <= 0) {
            mb.cycleTimer = 0.08 + (4.2 - Math.max(0, mb.spinTimer)) * 0.02; // Gradually slow cycling
            const playerOwnedIds = new Set(player.weapons.map((s) => s.weapon.id));
            const availablePool = MYSTERY_BOX_WEAPONS.filter((wId) => !playerOwnedIds.has(wId));
            const rollPool = availablePool.length > 0 ? availablePool : MYSTERY_BOX_WEAPONS;
            const randomKey = rollPool[Math.floor(Math.random() * rollPool.length)];
            const currentWeapon = WEAPONS_CATALOG[randomKey];
            mb.currentRollWeapon = currentWeapon;

            if (mb.floatingWeaponGroup) {
              // Clear previous model inside group
              while (mb.floatingWeaponGroup.children.length > 0) {
                mb.floatingWeaponGroup.remove(mb.floatingWeaponGroup.children[0]);
              }
              const newModel = createWeapon3DModel(currentWeapon);
              mb.floatingWeaponGroup.add(newModel);
            }
          }

          if (mb.spinTimer <= 0) {
            mb.isSpinning = false;
            mb.readyToTake = true;
            mb.takeTimer = 12.0;

            // Roll final weapon (excluding weapons already held by player)
            const playerOwnedIds = new Set(player.weapons.map((s) => s.weapon.id));
            const availablePool = MYSTERY_BOX_WEAPONS.filter((wId) => !playerOwnedIds.has(wId));
            const rollPool = availablePool.length > 0 ? availablePool : MYSTERY_BOX_WEAPONS;
            const rollKey = rollPool[Math.floor(Math.random() * rollPool.length)];
            const finalWeapon = WEAPONS_CATALOG[rollKey];
            mb.currentRollWeapon = finalWeapon;

            if (mb.floatingWeaponGroup) {
              while (mb.floatingWeaponGroup.children.length > 0) {
                mb.floatingWeaponGroup.remove(mb.floatingWeaponGroup.children[0]);
              }
              const finalModel = createWeapon3DModel(finalWeapon);
              mb.floatingWeaponGroup.add(finalModel);
            }
          }
        } else if (mb.readyToTake) {
          if (mb.takeTimer !== undefined) {
            mb.takeTimer -= delta;
            if (mb.takeTimer <= 0) {
              // Timed out: box closes and enters cooldown
              mb.readyToTake = false;
              mb.isOpen = false;
              mb.cooldownTimer = 3.5;
              mb.currentRollWeapon = undefined;
            }
          }
        }

        // Apply rotation and bobbing to floating weapon mesh
        if (mb.floatingWeaponGroup) {
          const bob = Math.sin(now * 0.004) * 0.05;
          mb.floatingWeaponGroup.position.set(0, mb.weaponElevation + bob, 0);
          mb.floatingWeaponGroup.rotation.y = Math.PI / 2;

          // Distinct glowing aura light based on weapon rarity
          if (mb.boxLight && mb.currentRollWeapon) {
            if (mb.currentRollWeapon.id === 'raygun') {
              mb.boxLight.color.setHex(0x22c55e);
            } else if (mb.currentRollWeapon.id === 'wunderwaffe') {
              mb.boxLight.color.setHex(0x38bdf8);
            } else {
              mb.boxLight.color.setHex(0xfbbf24);
            }
          }
        }
      } else {
        // Box is closed / cooling down before next spin
        if (mb.cooldownTimer && mb.cooldownTimer > 0) {
          mb.cooldownTimer -= delta;
          if (mb.cooldownTimer < 0) mb.cooldownTimer = 0;
        }
        mb.lidMesh.rotation.x += (0 - mb.lidMesh.rotation.x) * Math.min(1, delta * 5);
        if (mb.boxLight) {
          mb.boxLight.intensity = Math.max(0, mb.boxLight.intensity - delta * 4);
        }
        if (mb.floatingWeaponGroup) {
          mb.floatingWeaponGroup.position.y += (0.3 - mb.floatingWeaponGroup.position.y) * Math.min(1, delta * 6);
          if (mb.floatingWeaponGroup.position.y <= 0.45 || Math.abs(mb.lidMesh.rotation.x) < 0.1) {
            mb.mesh.remove(mb.floatingWeaponGroup);
            mb.floatingWeaponGroup = null;
          }
        }
      }

      // Update Pack-A-Punch Animation & Machine Effects
      const pap = mapData.packAPunch;
      if (mapData.powerSwitch.isOn) {
        if (pap.isProcessing) {
          pap.processTimer -= delta;

          // Spin mechanical side gears rapidly
          if (pap.gears) {
            pap.gears.forEach((gear, idx) => {
              gear.rotation.x += (idx % 2 === 0 ? 1 : -1) * delta * 9.0;
            });
          }

          // Electric plasma surges in the energy core & spotlight
          const surgeFreq = Math.sin(now * 0.025);
          const surgeColor = surgeFreq > 0 ? 0x38bdf8 : 0xd946ef;
          if (pap.papLight) {
            pap.papLight.color.setHex(surgeColor);
            pap.papLight.intensity = 2.5 + Math.abs(surgeFreq) * 2.5 + (Math.random() - 0.5) * 0.8;
          }
          if (pap.coreMesh && pap.coreMesh.material) {
            pap.coreMesh.material.emissiveIntensity = 2.2 + Math.abs(surgeFreq) * 3.0;
          }

          // Weapon slides inward into chamber
          if (pap.floatingWeaponGroup) {
            if (pap.processTimer > 2.0) {
              // Slide into the machine chamber
              pap.floatingWeaponGroup.position.z += (0.28 - pap.floatingWeaponGroup.position.z) * Math.min(1, delta * 3.0);
              pap.floatingWeaponGroup.position.y += (1.30 - pap.floatingWeaponGroup.position.y) * Math.min(1, delta * 3.0);
            } else {
              // Transform to Pack-a-Punched version inside the glowing chamber
              if (!pap.hasTransformed && pap.slottedWeapon) {
                pap.hasTransformed = true;
                soundEngine.playPackAPunchProcessing();

                pap.mesh.remove(pap.floatingWeaponGroup);
                const weaponGroup = new THREE.Group();
                const papModel = createWeapon3DModel(pap.slottedWeapon, true);
                weaponGroup.add(papModel);
                weaponGroup.position.set(0, 1.30, 0.28);
                weaponGroup.rotation.y = Math.PI / 2;
                pap.mesh.add(weaponGroup);
                pap.floatingWeaponGroup = weaponGroup;
              }
            }
          }

          // Finish upgrading
          if (pap.processTimer <= 0) {
            pap.isProcessing = false;
            pap.readyToTake = true;
            pap.takeTimer = 16.0;
            soundEngine.playPackAPunchUpgrade();
          }
        } else if (pap.readyToTake) {
          // Slide upgraded weapon forward, elevate and rotate ready to be taken!
          if (pap.floatingWeaponGroup) {
            pap.floatingWeaponGroup.position.z += (0.95 - pap.floatingWeaponGroup.position.z) * Math.min(1, delta * 4.0);
            const bob = Math.sin(now * 0.005) * 0.06;
            pap.floatingWeaponGroup.position.y += (1.45 + bob - pap.floatingWeaponGroup.position.y) * Math.min(1, delta * 4.0);
            pap.floatingWeaponGroup.rotation.y += delta * 1.8;
          }

          if (pap.papLight) {
            pap.papLight.color.setHex(0x38bdf8);
            pap.papLight.intensity = 2.4 + Math.sin(now * 0.005) * 0.8;
          }

          pap.takeTimer -= delta;
          if (pap.takeTimer <= 0) {
            // Weapon retracts and resets if ignored
            if (pap.floatingWeaponGroup) {
              pap.mesh.remove(pap.floatingWeaponGroup);
              pap.floatingWeaponGroup = null;
            }
            pap.readyToTake = false;
            pap.slottedWeapon = undefined;
          }
        } else {
          // Idle powered state: slow gentle pulse
          if (pap.papLight) {
            pap.papLight.color.setHex(0x38bdf8);
            pap.papLight.intensity = 1.6 + Math.sin(now * 0.002) * 0.4;
          }
          if (pap.floatingWeaponGroup && !pap.readyToTake) {
            pap.mesh.remove(pap.floatingWeaponGroup);
            pap.floatingWeaponGroup = null;
          }
        }
      }

      // Check Interaction Prompts in View
      let currentPrompt: string | null = null;
      if (!player.stats.isDowned) {
        const playerPosVec = player.position;

        if (!mapData.powerSwitch.isOn && playerPosVec.distanceTo(new THREE.Vector3(mapData.powerSwitch.position.x, playerPosVec.y, mapData.powerSwitch.position.z)) < 3.2) {
          currentPrompt = 'PRESS [F] TO TURN ON POWER';
        } else {
          // Check Barricades
          for (const barrier of mapData.barriers) {
            if (barrier.planks < barrier.maxPlanks && playerPosVec.distanceTo(new THREE.Vector3(barrier.position.x, playerPosVec.y, barrier.position.z)) < 3.0) {
              currentPrompt = 'HOLD [F] TO REBUILD BARRIER (+10 PTS)';
              break;
            }
          }
          // Check Wall Buys
          if (!currentPrompt) {
            for (const wb of mapData.wallBuys) {
              if (playerPosVec.distanceTo(new THREE.Vector3(wb.position.x, playerPosVec.y, wb.position.z)) < 2.8) {
                const weapon = WEAPONS_CATALOG[wb.weaponId];
                const ownedSlot = player.weapons.find((w) => w.weapon.id === weapon.id);
                if (ownedSlot) {
                  const isPap = ownedSlot.isPackAPunched;
                  const maxReserve = isPap ? weapon.papMaxReserveAmmo : weapon.maxReserveAmmo;
                  const isAmmoFull = ownedSlot.reserveAmmo >= maxReserve;
                  const cost = isPap ? 4500 : wb.ammoCost;
                  const displayName = isPap ? weapon.papName : weapon.name;

                  if (isAmmoFull) {
                    currentPrompt = `AMMO FULL FOR ${displayName.toUpperCase()}`;
                  } else {
                    currentPrompt = isPap
                      ? `PRESS [F] TO BUY UPGRADED AMMO FOR ${displayName} [${cost} PTS]`
                      : `PRESS [F] TO BUY AMMO FOR ${displayName} [${cost} PTS]`;
                  }
                } else {
                  currentPrompt = `PRESS [F] TO BUY ${weapon.name} [${wb.cost} PTS]`;
                }
                break;
              }
            }
          }
          // Check Doors
          if (!currentPrompt) {
            for (const door of mapData.doors) {
              if (!door.isUnlocked) {
                const dPos = new THREE.Vector3(
                  (door.boundingBox.minX + door.boundingBox.maxX) / 2,
                  playerPosVec.y,
                  (door.boundingBox.minZ + door.boundingBox.maxZ) / 2
                );
                if (playerPosVec.distanceTo(dPos) < 3.8) {
                  currentPrompt = `PRESS [F] TO CLEAR DEBRIS [${door.cost} PTS]`;
                  break;
                }
              }
            }
          }
          // Check Mystery Box
          if (!currentPrompt && playerPosVec.distanceTo(new THREE.Vector3(mb.position.x, playerPosVec.y, mb.position.z)) < 3.2) {
            if (mb.readyToTake && mb.currentRollWeapon) {
              currentPrompt = `PRESS [F] TO TAKE ${mb.currentRollWeapon.name}`;
            } else if (!mb.isOpen && !mb.isSpinning && (!mb.cooldownTimer || mb.cooldownTimer <= 0)) {
              const isFireSale = powerUpManager.activeEffects.fire_sale > 0;
              currentPrompt = `PRESS [F] TO SPIN MYSTERY BOX [${isFireSale ? 10 : mb.cost} PTS]`;
            }
          }
          // Check Perks
          if (!currentPrompt && mapData.powerSwitch.isOn) {
            for (const pm of mapData.perkMachines) {
              if (playerPosVec.distanceTo(new THREE.Vector3(pm.position.x, playerPosVec.y, pm.position.z)) < 3.0) {
                const perk = PERKS_CATALOG[pm.id];
                if (!player.ownedPerks.has(perk.id)) {
                  if (player.isDrinkingPerk) {
                    currentPrompt = `DRINKING ${perk.name.toUpperCase()}...`;
                  } else {
                    currentPrompt = `PRESS [F] TO BUY ${perk.name} [${perk.cost} PTS]`;
                  }
                }
                break;
              }
            }
          }
          // Check Pack-a-Punch
          if (!currentPrompt && mapData.powerSwitch.isOn) {
            if (playerPosVec.distanceTo(new THREE.Vector3(mapData.packAPunch.position.x, playerPosVec.y, mapData.packAPunch.position.z)) < 3.2) {
              if (pap.isProcessing) {
                currentPrompt = 'PACK-A-PUNCH UPGRADE IN PROGRESS...';
              } else if (pap.readyToTake && pap.slottedWeapon) {
                currentPrompt = `PRESS [F] TO TAKE ${pap.slottedWeapon.papName}`;
              } else {
                const slot = player.getCurrentSlot();
                if (slot && !slot.isPackAPunched) {
                  currentPrompt = `PRESS [F] TO PACK-A-PUNCH ${slot.weapon.name} [5000 PTS]`;
                }
              }
            }
          }
        }
      }

      // Update Explosion Visual Effects
      for (let i = activeExplosions.length - 1; i >= 0; i--) {
        const vfx = activeExplosions[i];
        vfx.elapsed += delta;
        const t = Math.min(1, vfx.elapsed / vfx.duration);

        vfx.ringMesh.scale.setScalar(1 + t * 8.5);
        (vfx.ringMesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.95;

        vfx.domeMesh.scale.setScalar(1 + t * 6.5);
        (vfx.domeMesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.8;

        vfx.light.intensity = Math.max(0, 18.0 * (1 - t));

        vfx.particles.forEach((p) => {
          p.velocity.y -= 20 * delta;
          p.mesh.position.addScaledVector(p.velocity, delta);
          p.mesh.scale.setScalar(Math.max(0.01, 1 - t));
        });

        if (vfx.elapsed >= vfx.duration) {
          scene.remove(vfx.ringMesh);
          scene.remove(vfx.domeMesh);
          scene.remove(vfx.light);
          vfx.particles.forEach((p) => scene.remove(p.mesh));
          activeExplosions.splice(i, 1);
        }
      }

      // Check if player crosshair is aimed directly at a living zombie (Red Reticle Target Feedback)
      let targetInCrosshair = false;
      if (zombieManager.zombies.length > 0) {
        const camPos = player.camera.position;
        const forwardDir = new THREE.Vector3(0, 0, -1).applyQuaternion(player.camera.quaternion);
        const currentSlot = player.getCurrentSlot();
        const maxDist = currentSlot ? Math.min(36, currentSlot.weapon.range) : 25;

        for (const z of zombieManager.zombies) {
          if (z.health <= 0) continue;
          const toZombie = new THREE.Vector3().subVectors(z.mesh.position, camPos);
          toZombie.y += z.isDog ? 0.4 : 0.85; // Target center of mass
          const forwardDist = toZombie.dot(forwardDir);
          if (forwardDist > 0.6 && forwardDist < maxDist) {
            const perpDistSq = toZombie.lengthSq() - forwardDist * forwardDist;
            if (perpDistSq >= 0 && perpDistSq < 0.48) {
              targetInCrosshair = true;
              break;
            }
          }
        }
      }
      setIsTargetInCrosshair(targetInCrosshair);

      setInteractPrompt(currentPrompt);

      // Check Game Over
      if (player.stats.isDowned && !player.quickReviveDowned) {
        setIsGameOver(true);
      }

      // Sync React state
      setRound(zombieManager.currentRound);
      setIsDogRound(zombieManager.isDogRound);
      setStats({ ...player.stats });
      setCurrentWeaponSlot(player.getCurrentSlot());
      setActivePowerUps({ ...powerUpManager.activeEffects });
      setOwnedPerks(Array.from(player.ownedPerks));
      setPlayerPos(player.position.clone());
      setPlayerYaw(player.yaw);
      setZombiesList([...zombieManager.zombies]);

      // Render
      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      activeExplosions.forEach((vfx) => {
        if (scene) {
          scene.remove(vfx.ringMesh);
          scene.remove(vfx.domeMesh);
          scene.remove(vfx.light);
          vfx.particles.forEach((p) => scene.remove(p.mesh));
        }
      });
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('pointerlockerror', onPointerLockError);

      if (scene) {
        try {
          scene.traverse((obj) => {
            if ((obj as THREE.Mesh).geometry) {
              (obj as THREE.Mesh).geometry.dispose();
            }
            if ((obj as THREE.Mesh).material) {
              const mat = (obj as THREE.Mesh).material;
              if (Array.isArray(mat)) {
                mat.forEach((m) => {
                  if ((m as any).map) (m as any).map.dispose();
                  m.dispose();
                });
              } else {
                if ((mat as any).map) (mat as any).map.dispose();
                mat.dispose();
              }
            }
          });
        } catch (e) {
          // ignore
        }
      }

      if (renderer) {
        try {
          renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
          renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
          const gl = renderer.getContext();
          if (gl) {
            const loseExt = gl.getExtension('WEBGL_lose_context');
            if (loseExt) {
              loseExt.loseContext();
            }
          }
          if (typeof renderer.forceContextLoss === 'function') {
            renderer.forceContextLoss();
          }
          renderer.dispose();
        } catch (e) {
          // ignore
        }
        if (renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
      }
      engineRef.current = null;
    };
  }, [engineSessionKey]);

  // Dynamically update FOV and Mouse Sensitivity without restarting game
  useEffect(() => {
    if (engineRef.current) {
      const { player } = engineRef.current;
      player.baseFov = settings.fov;
      player.mouseSensitivity = settings.mouseSensitivity;
    }
  }, [settings.fov, settings.mouseSensitivity]);

  // Return to Main Menu handler
  const handleReturnToMenu = () => {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch (e) {
        // ignore
      }
    }
    setIsPaused(false);
    setIsGameOver(false);
    onReturnToMenu();
  };

  // Restart match handler
  const handleRestartGame = () => {
    if (!engineRef.current) return;
    const { player, zombieManager, powerUpManager, mapData } = engineRef.current;
    player.reset();
    zombieManager.startNewGame();
    powerUpManager.clearAll();

    // Reset doors and barriers
    mapData.doors.forEach((door) => {
      if (door.isUnlocked) {
        door.isUnlocked = false;
        if (door.mesh.userData.basePosition) {
          door.mesh.position.copy(door.mesh.userData.basePosition);
          delete door.mesh.userData.basePosition;
          delete door.mesh.userData.purchaseAnimation;
        } else {
          door.mesh.position.sub(new THREE.Vector3(door.openOffset.x, door.openOffset.y, door.openOffset.z));
        }
      }

      if (door.collider && !mapData.colliders.includes(door.collider)) {
        mapData.colliders.push(door.collider);
      } else if (!door.collider) {
        const hasCollider = mapData.colliders.some(
          (collider) =>
            Math.abs(collider.min.x - door.boundingBox.minX) < 0.2 &&
            Math.abs(collider.min.z - door.boundingBox.minZ) < 0.2
        );
        if (!hasCollider) {
          const newBox = new THREE.Box3(
            new THREE.Vector3(door.boundingBox.minX, door.boundingBox.minY, door.boundingBox.minZ),
            new THREE.Vector3(door.boundingBox.maxX, door.boundingBox.maxY, door.boundingBox.maxZ)
          );
          door.collider = newBox;
          mapData.colliders.push(newBox);
        }
      }
    });
    mapData.barriers.forEach((barrier) => {
      barrier.planks = barrier.maxPlanks;
      barrier.plankMeshes.forEach((m) => (m.visible = true));
    });
    mapData.powerSwitch.isOn = false;
    mapData.powerSwitch.leverMesh.rotation.z = Math.PI / 4;
    mapData.packAPunch.isPowered = false;

    setPowerOn(false);
    setIsGameOver(false);
    setIsPaused(false);
  };

  // Console Command Execution Handler
  const handleExecuteCommand = (rawCommand: string): { success: boolean; message: string; type?: 'info' | 'success' | 'error' | 'warning' } => {
    if (!engineRef.current) {
      return { success: false, message: 'Game engine is not initialized.', type: 'error' };
    }

    const { player, zombieManager, powerUpManager, mapData } = engineRef.current;
    const trimmed = rawCommand.trim();
    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts[1];

    // Command: /skipround or skipround or /skip
    if (cmd === '/skipround' || cmd === 'skipround' || cmd === '/skip' || cmd === 'skip') {
      let targetRound: number | undefined = undefined;
      if (arg) {
        const parsed = parseInt(arg, 10);
        if (isNaN(parsed) || parsed < 1) {
          return {
            success: false,
            message: `Invalid round number "${arg}". Please specify a positive integer (e.g. /skipround 5).`,
            type: 'error',
          };
        }
        targetRound = parsed;
      }

      const newRound = zombieManager.skipRound(targetRound);
      setRound(newRound);
      setIsDogRound(zombieManager.isDogRound);

      const isDog = zombieManager.isDogRound;
      return {
        success: true,
        message: `Round skipped! Advanced to Round ${newRound}${isDog ? ' [HELLHOUND ROUND ACTIVATED]' : ''}. ${zombieManager.totalZombiesInRound} hostiles incoming.`,
        type: 'success',
      };
    }

    // Command: /dog or /doground or dog
    if (cmd === '/dog' || cmd === 'dog' || cmd === '/doground' || cmd === 'doground') {
      // Calculate next dog round (multiple of 5)
      const current = zombieManager.currentRound;
      let nextDogRound = Math.ceil((current + 1) / 5) * 5;
      if (nextDogRound <= current) nextDogRound += 5;
      const newRound = zombieManager.skipRound(nextDogRound);
      setRound(newRound);
      setIsDogRound(true);
      return {
        success: true,
        message: `Hellhound special round triggered! Advanced to Round ${newRound}. Guaranteed Max Ammo upon wiping the pack!`,
        type: 'success',
      };
    }

    // Command: /points or points
    if (cmd === '/points' || cmd === 'points' || cmd === '/addpoints' || cmd === '/givepoints') {
      const amount = arg ? parseInt(arg, 10) : 1000;
      if (isNaN(amount)) {
        return { success: false, message: `Invalid amount "${arg}". Example: /points 5000`, type: 'error' };
      }
      player.stats.points = Math.max(0, player.stats.points + amount);
      setStats({ ...player.stats });
      if (amount > 0) addPointNotification(amount, 'body_kill');
      return {
        success: true,
        message: `${amount >= 0 ? '+' : ''}${amount} essence points applied. Current balance: ${player.stats.points.toLocaleString()} PTS.`,
        type: 'success',
      };
    }

    // Command: /give or give
    if (cmd === '/give' || cmd === 'give' || cmd === '/weapon') {
      if (!arg) {
        const available = Object.keys(WEAPONS_CATALOG).join(', ');
        return { success: false, message: `Specify a weapon ID. Available: ${available}`, type: 'error' };
      }
      const weaponKey = arg.toLowerCase().replace(/[-_]/g, '');
      const matchedKey = Object.keys(WEAPONS_CATALOG).find(
        (k) =>
          k.toLowerCase().replace(/[-_]/g, '') === weaponKey ||
          WEAPONS_CATALOG[k as keyof typeof WEAPONS_CATALOG].name.toLowerCase().replace(/[-_]/g, '') === weaponKey
      ) as keyof typeof WEAPONS_CATALOG | undefined;

      if (!matchedKey || !WEAPONS_CATALOG[matchedKey]) {
        const available = Object.keys(WEAPONS_CATALOG).join(', ');
        return { success: false, message: `Unknown weapon "${arg}". Available: ${available}`, type: 'error' };
      }

      const weapon = WEAPONS_CATALOG[matchedKey];
      player.addWeapon(weapon);
      setCurrentWeaponSlot(player.getCurrentSlot());
      return { success: true, message: `Weapon granted: ${weapon.name} (${weapon.description})`, type: 'success' };
    }

    // Command: /pap or /packapunch or pap
    if (cmd === '/pap' || cmd === 'pap' || cmd === '/packapunch' || cmd === 'packapunch') {
      const slot = player.getCurrentSlot();
      if (!slot) {
        return { success: false, message: 'No weapon currently equipped to upgrade.', type: 'error' };
      }
      if (slot.isPackAPunched) {
        return { success: false, message: `${slot.weapon.papName} is already Pack-a-Punched!`, type: 'warning' };
      }
      player.packAPunchCurrentWeapon();
      setCurrentWeaponSlot(player.getCurrentSlot());
      return {
        success: true,
        message: `Upgraded ${slot.weapon.name} into ${slot.weapon.papName}! Magazine & reserve ammo maximized with camo finish.`,
        type: 'success',
      };
    }

    // Command: /maxammo or maxammo or /ammo
    if (cmd === '/maxammo' || cmd === 'maxammo' || cmd === '/ammo' || cmd === 'ammo') {
      player.refillMaxAmmo();
      setCurrentWeaponSlot(player.getCurrentSlot());
      setStats({ ...player.stats });
      return { success: true, message: 'Max Ammo replenished for all equipped weapons and tactical grenades.', type: 'success' };
    }

    // Command: /god or /godmode or god
    if (cmd === '/god' || cmd === 'god' || cmd === '/godmode' || cmd === 'godmode') {
      player.isGodMode = !player.isGodMode;
      if (player.isGodMode) {
        player.stats.health = player.stats.maxHealth;
        setStats({ ...player.stats });
      }
      return {
        success: true,
        message: `God Mode is now ${player.isGodMode ? 'ACTIVE (Invulnerable to all damage)' : 'DEACTIVATED'}.`,
        type: player.isGodMode ? 'success' : 'warning',
      };
    }

    // Command: /nuke or nuke
    if (cmd === '/nuke' || cmd === 'nuke') {
      const killed = zombieManager.nukeAllZombies();
      triggerNukeFlash();
      const pts = 400 * (powerUpManager.activeEffects.double_points > 0 ? 2 : 1);
      player.stats.points += pts;
      player.stats.kills += killed;
      setStats({ ...player.stats });
      addPointNotification(pts, 'nuke');
      return { success: true, message: `Tactical Nuke detonated! Vaporized ${killed} active hostiles (+${pts} PTS).`, type: 'success' };
    }

    // Command: /power or power
    if (cmd === '/power' || cmd === 'power' || cmd === '/poweron') {
      mapData.powerSwitch.isOn = true;
      mapData.powerSwitch.leverMesh.rotation.z = -Math.PI / 4;
      mapData.packAPunch.isPowered = true;
      setPowerOn(true);
      soundEngine.playPowerSwitch();
      return {
        success: true,
        message: 'Main facility power grid is ONLINE! Perk-a-Cola machines and Pack-a-Punch are now operational.',
        type: 'success',
      };
    }

    // Command: /openall or /opendoors or openall
    if (cmd === '/openall' || cmd === 'openall' || cmd === '/opendoors' || cmd === 'opendoors') {
      let openedCount = 0;
      mapData.doors.forEach((door) => {
        if (!door.isUnlocked) {
          door.isUnlocked = true;
          door.mesh.position.add(new THREE.Vector3(door.openOffset.x, door.openOffset.y, door.openOffset.z));
          const collIndex = mapData.colliders.findIndex(
            (c) => c.min.x === door.boundingBox.minX && c.min.z === door.boundingBox.minZ
          );
          if (collIndex !== -1) mapData.colliders.splice(collIndex, 1);
          openedCount++;
        }
      });
      return {
        success: true,
        message: `Unlocked ${openedCount} sector doors and cleared all barricade debris. Facility fully open.`,
        type: 'success',
      };
    }

    // Command: /perk or /allperks or perks
    if (cmd === '/allperks' || cmd === 'allperks' || cmd === '/perks') {
      const perkIds: PerkId[] = ['juggernog', 'speedcola', 'doubletap', 'quickrevive', 'staminup', 'phdflopper'];
      perkIds.forEach((pid) => player.addPerk(pid));
      setStats({ ...player.stats });
      return { success: true, message: 'All Perk-a-Cola upgrades unlocked and active!', type: 'success' };
    }

    if (cmd === '/perk') {
      if (!arg) {
        return { success: false, message: 'Specify perk ID: juggernog, speedcola, doubletap, quickrevive, staminup, phdflopper', type: 'error' };
      }
      const perkId = arg.toLowerCase() as PerkId;
      if (!['juggernog', 'speedcola', 'doubletap', 'quickrevive', 'staminup', 'phdflopper'].includes(perkId)) {
        return { success: false, message: `Unknown perk "${arg}". Available: juggernog, speedcola, doubletap, quickrevive, staminup, phdflopper`, type: 'error' };
      }
      player.addPerk(perkId);
      setStats({ ...player.stats });
      return { success: true, message: `Activated perk: ${perkId.toUpperCase()}`, type: 'success' };
    }

    // Command: /menu or /quit or /exit
    if (cmd === '/menu' || cmd === '/quit' || cmd === 'quit' || cmd === 'menu' || cmd === '/exit' || cmd === 'exit') {
      handleReturnToMenu();
      return { success: true, message: 'Returning to Main Menu...', type: 'info' };
    }

    // Command: /help or help
    if (cmd === '/help' || cmd === 'help' || cmd === '/?') {
      return {
        success: true,
        message:
          `AVAILABLE COMMANDS:\n` +
          `• /skipround [round] : Skip to next round or jump to a specific round number\n` +
          `• /points [amount]   : Add essence/points (default: 1000)\n` +
          `• /give [weapon_id]  : Grant weapon (raygun, wunderwaffe, mp40, stg44, etc.)\n` +
          `• /pap               : Pack-a-Punch upgrade currently held weapon\n` +
          `• /maxammo           : Refill all weapon magazines, reserves & grenades\n` +
          `• /god               : Toggle God Mode (Invulnerability)\n` +
          `• /allperks          : Unlock all 6 Perk-a-Cola upgrades\n` +
          `• /nuke              : Detonate tactical nuke to vaporize all active zombies\n` +
          `• /power             : Activate facility main power switch\n` +
          `• /openall           : Clear all sector debris and unlock all doors\n` +
          `• /menu              : Return to Main Menu\n` +
          `• /clear             : Clear terminal log screen`,
        type: 'info',
      };
    }

    return {
      success: false,
      message: `Unknown command "${rawCommand}". Type /help for list of available commands or click quick shortcuts above.`,
      type: 'error',
    };
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black select-none">
      {/* 3D WebGL Canvas Viewport */}
      <div ref={containerRef} className="w-full h-full cursor-crosshair" />

      {/* Main HUD */}
      {stats && (
        <HUD
          round={round}
          stats={stats}
          currentWeaponSlot={currentWeaponSlot}
          interactPrompt={interactPrompt}
          pointNotifications={pointNotifications}
          hitmarker={hitmarker}
          activePowerUps={activePowerUps}
          nukeFlash={nukeFlash}
          isDogRound={isDogRound}
          powerOn={powerOn}
          ownedPerks={ownedPerks}
          isTargetInCrosshair={isTargetInCrosshair}
        />
      )}

      {/* Tactical Radar Minimap */}
      {settings.showMinimap && (
        <MiniMap playerPos={playerPos} playerYaw={playerYaw} zombies={zombiesList} />
      )}

      {/* Mobile / Touchscreen On-Screen Controls */}
      <MobileControls
        onMove={(dx, dy) => {
          if (!engineRef.current) return;
          const { player } = engineRef.current;
          player.keys['KeyW'] = dy < -0.3;
          player.keys['KeyS'] = dy > 0.3;
          player.keys['KeyA'] = dx < -0.3;
          player.keys['KeyD'] = dx > 0.3;
        }}
        onLook={(dx, dy) => {
          if (!engineRef.current) return;
          const { player } = engineRef.current;
          player.yaw -= dx * 0.005;
          player.pitch -= dy * 0.005;
        }}
        onFireDown={() => {
          if (!engineRef.current) return;
          const { player, powerUpManager } = engineRef.current;
          player.isMouseDown = true;
          if (handleBulletShotRef.current) {
            player.shoot(
              handleBulletShotRef.current,
              powerUpManager.activeEffects.insta_kill > 0
            );
          }
        }}
        onFireUp={() => {
          if (!engineRef.current) return;
          engineRef.current.player.isMouseDown = false;
        }}
        onAdsToggle={() => {
          if (!engineRef.current) return;
          const { player } = engineRef.current;
          player.isRightMouseDown = !player.isRightMouseDown;
        }}
        onReload={() => engineRef.current?.player.reload()}
        onInteract={() => {
          const event = new KeyboardEvent('keydown', { code: 'KeyF' });
          window.dispatchEvent(event);
        }}
        onKnife={() => engineRef.current?.player.knife()}
        onJump={() => {
          if (engineRef.current) engineRef.current.player.keys['Space'] = true;
          setTimeout(() => {
            if (engineRef.current) engineRef.current.player.keys['Space'] = false;
          }, 150);
        }}
        onGrenade={() => {
          if (engineRef.current) {
            engineRef.current.player.throwGrenade(engineRef.current.scene);
          }
        }}
        onCrouch={() => engineRef.current?.player.toggleCrouch()}
        onProne={() => engineRef.current?.player.toggleProne()}
      />

      {/* Pause Menu Modal */}
      <PauseMenu
        isOpen={isPaused}
        onResume={() => {
          const container = document.getElementById('game-container');
          if (container) {
            container.requestPointerLock?.();
          }
          setIsPaused(false);
        }}
        onRestart={handleRestartGame}
        onQuitToMenu={handleReturnToMenu}
        settings={settings}
        onUpdateSettings={onUpdateSettings}
        onExecuteCommand={handleExecuteCommand}
      />

      {/* Game Over Modal */}
      {stats && (
        <GameOverModal
          isOpen={isGameOver}
          round={round}
          stats={stats}
          onRestart={handleRestartGame}
          onQuitToMenu={handleReturnToMenu}
        />
      )}

      {/* WebGL Context Loss / Error Recovery Modal */}
      {(webglError || isContextLost) && (
        <div id="webgl-recovery-modal" className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/95 text-white p-6 select-none font-mono">
          <div className="max-w-md w-full border border-red-800/80 bg-zinc-950 p-8 rounded-lg text-center shadow-2xl">
            <div className="text-red-500 text-xs tracking-[0.35em] font-bold mb-2">
              // GRAPHICS SYSTEM RECOVERY //
            </div>
            <h2 className="text-2xl font-black tracking-wider text-red-100 mb-4">
              GRAPHICS RESTORATION
            </h2>
            <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
              The browser 3D graphics context was temporarily disrupted or blocked. Click below to reinitialize the 3D engine with optimized settings.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                id="btn-retry-webgl"
                onClick={() => {
                  setWebglError(null);
                  setIsContextLost(false);
                  setEngineSessionKey((k) => k + 1);
                }}
                className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold tracking-widest uppercase text-xs rounded transition-all shadow-lg hover:shadow-red-600/30 cursor-pointer"
              >
                Restore 3D Engine
              </button>
              <button
                id="btn-return-menu-webgl"
                onClick={handleReturnToMenu}
                className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-bold tracking-widest uppercase text-xs rounded transition-all cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
