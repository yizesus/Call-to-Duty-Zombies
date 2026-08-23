import * as THREE from 'three';
import { BarrierInstance, DoorInstance, MysteryBoxInstance, PackAPunchInstance, PerkMachineInstance, WallBuyInstance } from '../types';
import { WEAPONS_CATALOG } from './weaponsData';
import { PERKS_CATALOG } from './perksData';

export interface MapData {
  scene: THREE.Scene;
  colliders: THREE.Box3[];
  barriers: BarrierInstance[];
  doors: DoorInstance[];
  wallBuys: WallBuyInstance[];
  perkMachines: PerkMachineInstance[];
  mysteryBox: MysteryBoxInstance;
  powerSwitch: { mesh: THREE.Group; leverMesh: THREE.Mesh; isOn: boolean; position: THREE.Vector3 };
  packAPunch: PackAPunchInstance;
  spawnPoints: THREE.Vector3[];
  electricTrap: { mesh: THREE.Group; switchMesh: THREE.Mesh; isActive: boolean; timer: number; boundingBox: THREE.Box3 };
}

// Procedural textures for realistic bunker surfaces
function createNoiseTexture(color1: string, color2: string, size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = color1;
  ctx.fillRect(0, 0, size, size);

  // Add dirty stone/concrete grunge grain
  for (let i = 0; i < size * size * 0.15; i++) {
    const x = Math.floor(Math.random() * size);
    const y = Math.floor(Math.random() * size);
    ctx.fillStyle = color2;
    ctx.globalAlpha = Math.random() * 0.4;
    ctx.fillRect(x, y, Math.random() * 3 + 1, Math.random() * 3 + 1);
  }
  ctx.globalAlpha = 1.0;

  // Add subtle grid / brick lines
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = 0; y < size; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createChalkTexture(weaponName: string, cost: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 236);

  // Weapon silhouette & text in white chalk style
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(weaponName.toUpperCase(), 256, 70);

  ctx.font = '28px monospace';
  ctx.fillText(`[ ${cost} PTS ]`, 256, 120);

  ctx.font = '20px monospace';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('PRESS [F] TO BUY', 256, 175);
  ctx.fillText(`AMMO: ${Math.floor(cost / 2)} PTS`, 256, 210);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

export function buildZombiesMap(scene: THREE.Scene): MapData {
  const colliders: THREE.Box3[] = [];
  const barriers: BarrierInstance[] = [];
  const doors: DoorInstance[] = [];
  const wallBuys: WallBuyInstance[] = [];
  const perkMachines: PerkMachineInstance[] = [];
  const spawnPoints: THREE.Vector3[] = [];

  // Textures & Shared Materials
  const floorTex = createNoiseTexture('#27272a', '#18181b');
  floorTex.repeat.set(8, 8);
  const wallTex = createNoiseTexture('#3f3f46', '#27272a');
  wallTex.repeat.set(4, 2);
  const woodTex = createNoiseTexture('#78350f', '#451a03');

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.85,
    metalness: 0.15,
  });

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.9,
    metalness: 0.1,
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.95,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.4,
    metalness: 0.8,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.8,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x52525b,
    roughness: 0.55,
    metalness: 0.55,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.8,
    metalness: 0.35,
  });
  // Helper to add a wall with a collider
  const addWall = (
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material = wallMat,
    color?: number
  ) => {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mat = color ? new THREE.MeshStandardMaterial({ color, roughness: 0.8 }) : material;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    mesh.updateWorldMatrix(true, false);
    const box = new THREE.Box3().setFromObject(mesh);
    colliders.push(box);
    return mesh;
  };

  // Helper to add floor/ceiling
  const addFloor = (width: number, depth: number, x: number, y: number, z: number, material: THREE.Material = floorMat) => {
    const geo = new THREE.PlaneGeometry(width, depth);
    const mesh = new THREE.Mesh(geo, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };

  const addRoomDetail = (
    width: number,
    depth: number,
    height: number,
    x: number,
    y: number,
    z: number,
    accent: number
  ) => {
    const bandMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.12,
      roughness: 0.65,
      metalness: 0.35,
    });

    const lowerBand = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, 0.035), trimMat);
    lowerBand.position.set(x, y + 0.42, z - depth / 2 - 0.02);
    scene.add(lowerBand);
    const upperBand = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, 0.035), bandMat);
    upperBand.position.set(x, y + height - 0.55, z - depth / 2 - 0.02);
    scene.add(upperBand);

    const sideLowerBand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, depth), trimMat);
    sideLowerBand.position.set(x - width / 2 - 0.02, y + 0.42, z);
    scene.add(sideLowerBand);
    const sideUpperBand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.1, depth), bandMat);
    sideUpperBand.position.set(x - width / 2 - 0.02, y + height - 0.55, z);
    scene.add(sideUpperBand);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(width - 0.4, 0.18, 0.28), darkTrimMat);
    beam.position.set(x, y + height - 0.22, z);
    scene.add(beam);

    const roomLight = new THREE.PointLight(accent, 0.8, Math.max(width, depth) * 0.7);
    roomLight.position.set(x, y + height - 0.7, z);
    scene.add(roomLight);
  };

  // ==========================================
  // 1. SPAWN ROOM (Ground Floor Bunker, 22x22, height: 4.5)
  // ==========================================
  addFloor(24, 24, 0, 0, 0); // Spawn Floor
  // Ceiling
  const spawnCeil = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), ceilingMat);
  spawnCeil.rotation.x = Math.PI / 2;
  spawnCeil.position.set(0, 4.5, 0);
  scene.add(spawnCeil);
  addRoomDetail(23, 23, 4.5, 0, 0, 0, 0xf59e0b);

  // South Wall (Behind player spawn, with gap for stairs)
  addWall(14.25, 4.5, 0.8, -4.875, 2.25, -12); // Left of stairs
  addWall(6.25, 4.5, 0.8, 8.875, 2.25, -12); // Right of stairs

  // West Wall (with window & door opening)
  addWall(8, 4.5, 0.8, -8, 2.25, 12);
  addWall(8, 4.5, 0.8, 8, 2.25, 12);
  // Door opening gap in center of North wall (z = 12) between -4 and 4

  // East Wall
  addWall(0.8, 4.5, 10, 12, 2.25, -7);
  addWall(0.8, 4.5, 10, 12, 2.25, 7);
  // East window gap at z = 0

  // West Wall
  addWall(0.8, 4.5, 10, -12, 2.25, -7);
  addWall(0.8, 4.5, 10, -12, 2.25, 7);
  // West window gap at z = 0

  // Central support pillar in spawn
  addWall(1.5, 4.5, 1.5, 0, 2.25, -2, metalMat);

  // ==========================================
  // 2. COURTYARD / RUINS (Open sky, z: 12 to 44, x: -16 to 16)
  // ==========================================
  const courtyardFloorTex = createNoiseTexture('#1c1917', '#0c0a09');
  courtyardFloorTex.repeat.set(12, 12);
  const courtyardMat = new THREE.MeshStandardMaterial({ map: courtyardFloorTex, roughness: 0.95 });
  addFloor(36, 32, 0, 0, 28, courtyardMat);
  addRoomDetail(35, 31, 6, 0, 0, 28, 0x38bdf8);

  // Courtyard Outer Walls (Ruined stone & barbed wire)
  addWall(16, 6, 1.2, -10, 3, 44); // Far North wall (left of window)
  addWall(16, 6, 1.2, 10, 3, 44);  // Far North wall (right of window)
  addWall(1.2, 6, 10, 18, 3, 17); // Far East wall (lower)
  addWall(1.2, 6, 18, 18, 3, 35); // Far East wall (upper)
  addWall(1.2, 6, 16, -18, 3, 20); // West wall partial (Doorway to Power Lab at z: 32)
  addWall(1.2, 6, 8, -18, 3, 40); // West wall end
  addWall(6, 6, 1.2, 15, 3, 12); // South-East wall (sealing Double Tap area)
  addWall(6, 6, 1.2, -15, 3, 12); // South-West wall

  // Sandbag barricades in courtyard for cover & tactical routing
  addWall(6, 1.1, 1.2, -6, 0.55, 24, undefined, 0x57534e);
  addWall(6, 1.1, 1.2, 8, 0.55, 32, undefined, 0x57534e);

  // Burning barrel in courtyard with warm fire light
  const barrelGeo = new THREE.CylinderGeometry(0.5, 0.5, 1.2, 12);
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.6, metalness: 0.7 });
  const barrelMesh = new THREE.Mesh(barrelGeo, barrelMat);
  barrelMesh.position.set(-2, 0.6, 26);
  scene.add(barrelMesh);
  colliders.push(new THREE.Box3().setFromObject(barrelMesh));

  const fireLight = new THREE.PointLight(0xf97316, 2.5, 14);
  fireLight.position.set(-2, 1.6, 26);
  scene.add(fireLight);

  // ==========================================
  // 3. UPPER BALCONY & COMMAND DECK (y = 4.5, x: -18 to 6, z: -26 to -12)
  // ==========================================
  // Balcony floor split into 3 pieces to avoid overlapping with stairs and z-fighting
  addFloor(20.25, 16, -7.875, 4.5, -20); // Left of stairs
  addFloor(0.25, 16, 5.875, 4.5, -20);   // Right of stairs
  addFloor(3.5, 7.45, 4, 4.5, -24.275);  // Behind stairs

  // Balcony ceiling
  const balcCeil = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), ceilingMat);
  balcCeil.rotation.x = Math.PI / 2;
  balcCeil.position.set(-6, 9.0, -20);
  scene.add(balcCeil);

  // Outer Balcony Walls
  addWall(24, 4.5, 0.8, -6, 6.75, -28); // North Wall
  addWall(0.8, 4.5, 16, -18, 6.75, -20); // West Wall
  addWall(0.8, 4.5, 16, 6, 6.75, -20); // East Wall

  // Railing along open edge (z = -12) from x=-18 to x=2.25
  const railGeo = new THREE.BoxGeometry(20.25, 1.1, 0.2);
  const railMesh = new THREE.Mesh(railGeo, metalMat);
  railMesh.position.set(-7.875, 5.05, -12.1);
  scene.add(railMesh);
  colliders.push(new THREE.Box3().setFromObject(railMesh));

  // Under-balcony seals to prevent seeing the void from the stairs
  addWall(0.8, 4.5, 9, 1.85, 2.25, -16.5); // Left of stairs
  addWall(0.8, 4.5, 16, 6.0, 2.25, -20); // Right of stairs (under East balcony wall)

  // Stairs leading from Spawn Room up to Balcony
  for (let i = 0; i < 10; i++) {
    const stepH = 0.45;
    const stepD = 0.9;
    const stepW = 3.5;
    const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(stepW, stepH * (i + 1), stepD), metalMat);
    stepMesh.position.set(4, (stepH * (i + 1)) / 2, -12 - i * stepD);
    scene.add(stepMesh);
  }

  // ==========================================
  // 4. POWER STATION & UNDERGROUND LAB (x: -36 to -18, z: 16 to 44)
  // ==========================================
  const labFloorTex = createNoiseTexture('#1e293b', '#0f172a');
  labFloorTex.repeat.set(8, 8);
  const labMat = new THREE.MeshStandardMaterial({ map: labFloorTex, roughness: 0.7, metalness: 0.3 });
  addFloor(18, 28, -27, 0, 30, labMat);

  // Lab Ceiling
  const labCeil = new THREE.Mesh(new THREE.PlaneGeometry(18, 28), ceilingMat);
  labCeil.rotation.x = Math.PI / 2;
  labCeil.position.set(-27, 4.8, 30);
  scene.add(labCeil);
  addRoomDetail(17, 27, 4.8, -27, 0, 30, 0xef4444);

  // Lab Outer Walls
  addWall(7, 4.8, 0.8, -32.5, 2.4, 44); // North Lab Wall (left)
  addWall(7, 4.8, 0.8, -21.5, 2.4, 44); // North Lab Wall (right)
  addWall(18, 4.8, 0.8, -27, 2.4, 16); // South Lab Wall
  addWall(0.8, 4.8, 6, -36, 2.4, 19); // West Lab Wall (lower)
  addWall(0.8, 4.8, 18, -36, 2.4, 35); // West Lab Wall (upper)

  // ==========================================
  // 5. DOORS & DEBRIS BLOCKS
  // ==========================================
  // Door 1: Spawn to Courtyard (Cost: 750)
  const door1Mesh = new THREE.Group();
  const d1Panel = new THREE.Mesh(new THREE.BoxGeometry(8.0, 4.2, 0.5), woodMat);
  d1Panel.position.set(0, 2.1, 0);
  door1Mesh.add(d1Panel);
  door1Mesh.position.set(0, 0, 12);
  scene.add(door1Mesh);

  doors.push({
    id: 1,
    name: 'Courtyard Door',
    cost: 750,
    isUnlocked: false,
    mesh: door1Mesh,
    boundingBox: { minX: -4, maxX: 4, minZ: 11.5, maxZ: 12.5, minY: 0, maxY: 4.5 },
    openOffset: { x: 0, y: 5.5, z: 0 },
  });
  colliders.push(new THREE.Box3(new THREE.Vector3(-4, 0, 11.5), new THREE.Vector3(4, 4.5, 12.5)));

  // Door 2: Spawn Staircase Debris to Balcony (Cost: 1000)
  const debrisMesh = new THREE.Group();
  const debGeo = new THREE.BoxGeometry(4.0, 3.5, 1.5);
  const debMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.9 });
  const debM = new THREE.Mesh(debGeo, debMat);
  debM.position.set(0, 1.75, 0);
  debrisMesh.add(debM);
  debrisMesh.position.set(4, 2.2, -15);
  scene.add(debrisMesh);

  doors.push({
    id: 2,
    name: 'Balcony Debris',
    cost: 1000,
    isUnlocked: false,
    mesh: debrisMesh,
    boundingBox: { minX: 1.8, maxX: 6.2, minZ: -16.5, maxZ: -13.5, minY: 0, maxY: 5.0 },
    openOffset: { x: 0, y: -6.0, z: 0 },
  });
  colliders.push(new THREE.Box3(new THREE.Vector3(1.8, 0, -16.5), new THREE.Vector3(6.2, 5.0, -13.5)));

  // Door 3: Courtyard to Power Lab (Cost: 1250)
  const door3Mesh = new THREE.Group();
  const d3Panel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.4, 8.0), metalMat);
  d3Panel.position.set(0, 2.2, 0);
  door3Mesh.add(d3Panel);
  door3Mesh.position.set(-18, 0, 32);
  scene.add(door3Mesh);

  doors.push({
    id: 3,
    name: 'Power Station Door',
    cost: 1250,
    isUnlocked: false,
    mesh: door3Mesh,
    boundingBox: { minX: -18.5, maxX: -17.5, minZ: 28.0, maxZ: 36.0, minY: 0, maxY: 4.5 },
    openOffset: { x: 0, y: 5.5, z: 0 },
  });
  colliders.push(new THREE.Box3(new THREE.Vector3(-18.5, 0, 28.0), new THREE.Vector3(-17.5, 4.5, 36.0)));

  // ==========================================
  // 6. WINDOW BARRICADES (With 6 breakable / repairable wooden planks)
  // ==========================================
  const createBarrier = (id: number, x: number, y: number, z: number, rotation: number) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotation;

    // Window Frame
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 });
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.0, 0.2), frameMat);
    leftPost.position.set(-1.2, 1.5, 0);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.0, 0.2), frameMat);
    rightPost.position.set(1.2, 1.5, 0);
    group.add(leftPost, rightPost);

    // 6 Wooden planks
    const plankMeshes: THREE.Mesh[] = [];
    const plankHeights = [0.5, 0.9, 1.3, 1.7, 2.1, 2.5];
    for (let i = 0; i < 6; i++) {
      const plankGeo = new THREE.BoxGeometry(2.5, 0.28, 0.08);
      const plankMesh = new THREE.Mesh(plankGeo, woodMat);
      plankMesh.position.set((Math.random() - 0.5) * 0.1, plankHeights[i], 0);
      plankMesh.rotation.z = (Math.random() - 0.5) * 0.15;
      group.add(plankMesh);
      plankMeshes.push(plankMesh);
    }

    scene.add(group);

    // Add a solid collision box for the barrier frame so players/zombies can't walk through
    group.updateWorldMatrix(true, false);
    const barrierBox = new THREE.Box3().setFromObject(group);
    (barrierBox as any).isBarrier = true; // Tag for zombie filtering
    colliders.push(barrierBox);

    const barrier: BarrierInstance = {
      id,
      position: { x, y, z },
      rotation,
      planks: 6,
      maxPlanks: 6,
      mesh: group,
      plankMeshes,
    };
    barriers.push(barrier);
    return barrier;
  };

  // Barriers in Spawn
  createBarrier(1, 12, 0, 0, -Math.PI / 2); // Spawn East Window
  createBarrier(2, -12, 0, 0, Math.PI / 2); // Spawn West Window
  // Removed Spawn South Window to prevent getting stuck under balcony
  // Removed Spawn South-West Window near Quick Revive per request

  // 2 Barriers in Courtyard
  createBarrier(5, 18, 0, 24, -Math.PI / 2); // Courtyard East
  createBarrier(6, 0, 0, 44, Math.PI); // Courtyard North

  // 2 Barriers in Lab
  createBarrier(7, -36, 0, 24, Math.PI / 2); // Lab West
  createBarrier(8, -27, 0, 44, Math.PI); // Lab North

  // ==========================================
  // 7. CHALK WALL BUYS
  // ==========================================
  const addWallBuy = (id: number, weaponId: keyof typeof WEAPONS_CATALOG, x: number, y: number, z: number, rotation: number) => {
    const weapon = WEAPONS_CATALOG[weaponId];
    const chalkTex = createChalkTexture(weapon.name, weapon.cost);
    const planeGeo = new THREE.PlaneGeometry(2.4, 1.2);
    const planeMat = new THREE.MeshBasicMaterial({ map: chalkTex, transparent: true, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(planeGeo, planeMat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotation;
    scene.add(mesh);

    wallBuys.push({
      id,
      weaponId: weapon.id,
      position: { x, y, z },
      rotation,
      chalkMesh: mesh,
      cost: weapon.cost,
      ammoCost: weapon.ammoCost,
    });
  };

  // Spawn Wall Buys
  addWallBuy(1, 'olympia', 11.5, 2.0, -4, -Math.PI / 2); // Olympia on East Spawn wall
  addWallBuy(2, 'm14', -11.5, 2.0, -4, Math.PI / 2); // M14 on West Spawn wall

  // Courtyard Wall Buys
  addWallBuy(3, 'mp40', 8, 2.0, 43.4, Math.PI); // MP40 in Courtyard
  addWallBuy(4, 'trenchgun', -17.4, 2.0, 20, Math.PI / 2); // Trench gun on outer wall

  // Balcony Wall Buys
  addWallBuy(6, 'galil', -17.4, 6.5, -18, Math.PI / 2); // Galil on Balcony

  // ==========================================
  // 8. PERK-A-COLA VENDING MACHINES
  // ==========================================
  const createPerkMachine = (id: keyof typeof PERKS_CATALOG, x: number, y: number, z: number, rotation: number) => {
    const perk = PERKS_CATALOG[id];
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotation;

    // Main machine housing
    const bodyGeo = new THREE.BoxGeometry(1.4, 2.8, 1.2);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: perk.color,
      roughness: 0.3,
      metalness: 0.6,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.4;
    group.add(body);

    // Glowing Perk Emblem Light on Top
    const signGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.2, 16);
    const signMat = new THREE.MeshStandardMaterial({
      color: perk.color,
      emissive: perk.color,
      emissiveIntensity: 0.8,
    });
    const sign = new THREE.Mesh(signGeo, signMat);
    sign.rotation.x = Math.PI / 2;
    sign.position.set(0, 2.4, 0.62);
    group.add(sign);

    // Light source
    const light = new THREE.PointLight(perk.color, 1.8, 6);
    light.position.set(0, 2.4, 1.0);
    group.add(light);

    scene.add(group);
    body.updateWorldMatrix(true, false); colliders.push(new THREE.Box3().setFromObject(body));

    perkMachines.push({
      id: perk.id,
      position: { x, y, z },
      rotation,
      mesh: group,
      lightMesh: sign,
    });
  };

  // Place Perks
  createPerkMachine('quickrevive', -8, 0, -11.2, 0); // Quick Revive in Spawn
  createPerkMachine('doubletap', 14, 0, 36, -Math.PI / 2); // Double Tap in Courtyard
  createPerkMachine('speedcola', -14, 4.5, -27.2, 0); // Speed Cola on Balcony
  createPerkMachine('staminup', 4, 4.5, -27.2, 0); // Stamin-Up on Balcony
  createPerkMachine('juggernog', -34, 0, 20, Math.PI / 2); // Juggernog in Lab
  createPerkMachine('phdflopper', -34, 0, 38, Math.PI / 2); // PhD Flopper in Lab

  // ==========================================
  // 9. POWER SWITCH
  // ==========================================
  const powerGroup = new THREE.Group();
  powerGroup.position.set(-27, 2.0, 16.6); // Mounted on Lab South wall
  
  const boxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 3.7, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.65 })
  );
  boxMesh.position.z = 0.05;
  powerGroup.add(boxMesh);

  const plateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 2.95, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.45 })
  );
  plateMesh.position.set(0, 0.15, 0.27);
  powerGroup.add(plateMesh);

  const gaugeFaceMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 });
  const gaugeFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.3 });
  const needleMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0x450a0a, emissiveIntensity: 0.3 });
  for (let i = 0; i < 3; i++) {
    const gaugeFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 20), gaugeFrameMat);
    gaugeFrame.rotation.x = Math.PI / 2;
    gaugeFrame.position.set(-0.78 + i * 0.78, 1.18, 0.34);
    powerGroup.add(gaugeFrame);

    const gaugeFace = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.105, 20), gaugeFaceMat);
    gaugeFace.rotation.x = Math.PI / 2;
    gaugeFace.position.set(-0.78 + i * 0.78, 1.18, 0.4);
    powerGroup.add(gaugeFace);

    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.25, 0.025), needleMat);
    needle.position.set(-0.78 + i * 0.78, 1.18, 0.47);
    needle.rotation.z = -0.45 + i * 0.18;
    powerGroup.add(needle);
  }

  const leverGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.8);
  const leverMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.4 });
  const leverMesh = new THREE.Mesh(leverGeo, leverMat);
  leverMesh.position.set(0, 0.18, 0.42);
  leverMesh.rotation.z = Math.PI / 4; // Down initially
  powerGroup.add(leverMesh);

  const gripMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), leverMat);
  gripMesh.position.set(0, -0.1, 0.42);
  powerGroup.add(gripMesh);

  const hingeMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.2 })
  );
  hingeMesh.rotation.z = Math.PI / 2;
  hingeMesh.position.set(0, 0.46, 0.42);
  powerGroup.add(hingeMesh);

  const breakerPanel = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.05, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.4 })
  );
  breakerPanel.position.set(0, -0.92, 0.31);
  powerGroup.add(breakerPanel);
  for (let i = 0; i < 3; i++) {
    const breaker = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.58, 0.07),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 })
    );
    breaker.position.set(-0.62 + i * 0.62, -0.92, 0.4);
    breaker.rotation.z = Math.PI / 10;
    powerGroup.add(breaker);
  }

  const statusLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 1.5 })
  );
  statusLight.name = 'powerStatusLight';
  statusLight.position.set(0.34, 0.43, 0.28);
  powerGroup.add(statusLight);

  scene.add(powerGroup);

  const powerSwitch = {
    mesh: powerGroup,
    leverMesh,
    isOn: false,
    position: new THREE.Vector3(-27, 2.0, 16.6),
  };

  // ==========================================
  // 10. PACK-A-PUNCH MACHINE
  // ==========================================
  const papGroup = new THREE.Group();
  papGroup.position.set(-34.5, 0, 30);
  papGroup.rotation.y = Math.PI / 2;

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    metalness: 0.85,
    roughness: 0.3,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.9,
    roughness: 0.25,
  });

  // Main Machine Lower Chassis
  const papBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 2.6, 1.6),
    darkIronMat
  );
  papBase.position.y = 1.3;
  papGroup.add(papBase);

  // Upper Arch / Canopy
  const archGeo = new THREE.BoxGeometry(2.5, 0.4, 1.7);
  const archMesh = new THREE.Mesh(archGeo, brassMat);
  archMesh.position.set(0, 2.7, 0);
  papGroup.add(archMesh);

  // Pack-a-Punch Neon Header Marquee Sign
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const sCtx = signCanvas.getContext('2d')!;
  sCtx.fillStyle = '#0f172a';
  sCtx.fillRect(0, 0, 512, 128);
  sCtx.strokeStyle = '#ca8a04';
  sCtx.lineWidth = 8;
  sCtx.strokeRect(6, 6, 500, 116);
  sCtx.font = 'bold 42px sans-serif';
  sCtx.fillStyle = '#38bdf8';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.shadowColor = '#0284c7';
  sCtx.shadowBlur = 12;
  sCtx.fillText('PACK-A-PUNCH', 256, 64);
  const signTex = new THREE.CanvasTexture(signCanvas);
  const signPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.55),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signPlane.position.set(0, 2.8, 0.86);
  papGroup.add(signPlane);

  // Mechanical side gears (will spin during upgrade)
  const gears: THREE.Mesh[] = [];
  const createGear = (x: number, y: number, z: number, radius: number, isRight: boolean) => {
    const gearGroup = new THREE.Group();
    const diskGeo = new THREE.CylinderGeometry(radius, radius, 0.08, 16);
    const diskMesh = new THREE.Mesh(diskGeo, brassMat);
    diskMesh.rotation.z = Math.PI / 2;
    gearGroup.add(diskMesh);

    // Gear teeth
    const toothGeo = new THREE.BoxGeometry(0.09, 0.12, 0.12);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, brassMat);
      tooth.position.set(0, Math.sin(angle) * radius, Math.cos(angle) * radius);
      gearGroup.add(tooth);
    }

    gearGroup.position.set(x, y, z);
    papGroup.add(gearGroup);
    gears.push(gearGroup as unknown as THREE.Mesh);
  };

  createGear(-1.22, 1.8, 0.2, 0.38, false);
  createGear(-1.22, 1.2, -0.2, 0.28, false);
  createGear(1.22, 1.8, 0.2, 0.38, true);
  createGear(1.22, 1.2, -0.2, 0.28, true);

  // Glowing vacuum tubes on top
  for (let i = 0; i < 4; i++) {
    const tubeGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.45, 12);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0.9,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    tube.position.set(-0.75 + i * 0.5, 3.12, 0.3);
    papGroup.add(tube);
  }

  // Central Arcane Energy Core / Lightning Chamber
  const coreGeo = new THREE.SphereGeometry(0.35, 16, 16);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 2.0,
    roughness: 0.1,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.set(0, 1.6, 0.4);
  papGroup.add(coreMesh);

  // Weapon Chamber / Cradle (Slides out when presenting upgraded weapon)
  const cradleGeo = new THREE.BoxGeometry(1.4, 0.14, 0.6);
  const cradleMesh = new THREE.Mesh(cradleGeo, brassMat);
  cradleMesh.position.set(0, 1.2, 0.7);
  papGroup.add(cradleMesh);

  // PaP Dynamic Spotlight & Point Light
  const papLight = new THREE.PointLight(0x38bdf8, 2.2, 9);
  papLight.position.set(0, 1.8, 1.1);
  papGroup.add(papLight);

  scene.add(papGroup);
  papBase.updateWorldMatrix(true, false);
  colliders.push(new THREE.Box3().setFromObject(papBase));

  const packAPunch: PackAPunchInstance = {
    mesh: papGroup,
    position: new THREE.Vector3(-34.5, 0, 30),
    isPowered: false,
    isProcessing: false,
    processTimer: 0,
    readyToTake: false,
    takeTimer: 0,
    gears,
    coreMesh,
    cradleMesh,
    papLight,
  };

  // ==========================================
  // 11. MYSTERY BOX
  // ==========================================
  const boxGroup = new THREE.Group();
  boxGroup.position.set(-6, 4.5, -26.5); // Mystery Box Slot 1 on Balcony

  // Chest Base
  const chestBaseGeo = new THREE.BoxGeometry(2.2, 0.9, 1.2);
  const chestMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.6 });
  const chestBase = new THREE.Mesh(chestBaseGeo, chestMat);
  chestBase.position.y = 0.45;
  boxGroup.add(chestBase);

  // Chest Lid (Rotatable Pivot hinged at back top edge: y=0.9, z=-0.6)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.9, -0.6);

  const lidGeo = new THREE.BoxGeometry(2.24, 0.22, 1.24);
  const lidMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    emissive: 0xca8a04,
    emissiveIntensity: 0.4,
    roughness: 0.5,
  });
  const lidMesh = new THREE.Mesh(lidGeo, lidMat);
  lidMesh.position.set(0, 0.11, 0.6); // Offset lid relative to hinge
  lidPivot.add(lidMesh);
  boxGroup.add(lidPivot);

  // Sky Beam (Light Pillar pointing upwards when active)
  const beamGeo = new THREE.CylinderGeometry(0.3, 0.8, 60, 16);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.35,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0, 30, 0);
  boxGroup.add(beamMesh);

  // Interior Mystical Glow PointLight
  const boxLight = new THREE.PointLight(0xfbbf24, 0, 6);
  boxLight.position.set(0, 1.2, 0);
  boxGroup.add(boxLight);

  scene.add(boxGroup);
  chestBase.updateWorldMatrix(true, false); colliders.push(new THREE.Box3().setFromObject(chestBase));

  const mysteryBox: MysteryBoxInstance = {
    position: { x: -6, y: 4.5, z: -26.5 },
    rotation: 0,
    mesh: boxGroup,
    lidMesh: lidPivot,
    beamMesh,
    boxLight,
    isOpen: false,
    isSpinning: false,
    spinTimer: 0,
    takeTimer: 0,
    readyToTake: false,
    cost: 950,
    activeLocationIndex: 0,
    weaponRotation: 0,
    weaponElevation: 0.5,
    cycleTimer: 0,
    cooldownTimer: 0,
  };

  // ==========================================
  // 12. ELECTRIC TRAP (Power Lab Corridor)
  // ==========================================
  const trapGroup = new THREE.Group();
  const trapBox = new THREE.Box3(new THREE.Vector3(-22, 0, 20), new THREE.Vector3(-18, 4.5, 26));

  const electricTrap = {
    mesh: trapGroup,
    switchMesh: new THREE.Mesh(),
    isActive: false,
    timer: 0,
    boundingBox: trapBox,
  };

  // ==========================================
  // 13. AMBIENT & POINT LIGHTS
  // ==========================================
  const ambientLight = new THREE.AmbientLight(0x0f172a, 1.2);
  scene.add(ambientLight);

  // Moon light
  const moonLight = new THREE.DirectionalLight(0x94a3b8, 1.4);
  moonLight.position.set(20, 40, 20);
  moonLight.castShadow = true;
  scene.add(moonLight);

  // Spawn room warm ceiling bulbs
  const spawnLight1 = new THREE.PointLight(0xfef08a, 1.6, 15);
  spawnLight1.position.set(-4, 3.8, -4);
  scene.add(spawnLight1);

  const spawnLight2 = new THREE.PointLight(0xfef08a, 1.6, 15);
  spawnLight2.position.set(4, 3.8, 4);
  scene.add(spawnLight2);

  // Balcony light
  const balcLight = new THREE.PointLight(0x60a5fa, 1.8, 18);
  balcLight.position.set(-6, 7.8, -20);
  scene.add(balcLight);

  // Lab emergency red light
  const labLight = new THREE.PointLight(0xef4444, 2.0, 18);
  labLight.position.set(-27, 4.0, 30);
  scene.add(labLight);

  // Zombie Spawning Anchor Points (Outside windows and barricades)
  spawnPoints.push(
    new THREE.Vector3(16, 0, 0),
    new THREE.Vector3(-16, 0, 0),
    new THREE.Vector3(22, 0, 24),
    new THREE.Vector3(0, 0, 48),
    new THREE.Vector3(-40, 0, 24),
    new THREE.Vector3(-27, 0, 48)
  );

  return {
    scene,
    colliders,
    barriers,
    doors,
    wallBuys,
    perkMachines,
    mysteryBox,
    powerSwitch,
    packAPunch,
    spawnPoints,
    electricTrap,
  };
}
