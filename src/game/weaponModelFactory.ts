import * as THREE from 'three';
import { WeaponData } from '../types';

export function createWeapon3DModel(weapon: WeaponData, isPackAPunched = false): THREE.Group {
  const root = new THREE.Group();

  // Materials
  const metalColor = isPackAPunched ? 0x6366f1 : 0x27272a;
  const metalMat = new THREE.MeshStandardMaterial({
    color: metalColor,
    roughness: 0.25,
    metalness: 0.85,
    emissive: isPackAPunched ? 0x38bdf8 : 0x000000,
    emissiveIntensity: isPackAPunched ? 0.4 : 0,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: isPackAPunched ? 0xa5b4fc : 0x71717a,
    roughness: 0.15,
    metalness: 0.95,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: isPackAPunched ? 0x1e1b4b : 0x78350f,
    roughness: 0.65,
    metalness: 0.05,
  });

  const darkPolyMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.8,
    metalness: 0.2,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.9,
    roughness: 0.2,
    emissive: 0xd97706,
    emissiveIntensity: 0.2,
  });

  switch (weapon.id) {
    case 'm1911': {
      // Semi-auto military pistol
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.42), chromeMat);
      slide.position.set(0, 0.06, -0.06);
      root.add(slide);

      const barrelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 12), metalMat);
      barrelTip.rotation.x = Math.PI / 2;
      barrelTip.position.set(0, 0.08, -0.29);
      root.add(barrelTip);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.14), woodMat);
      grip.position.set(0, -0.1, 0.06);
      grip.rotation.x = -0.22;
      root.add(grip);

      const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI), metalMat);
      triggerGuard.position.set(0, -0.04, -0.04);
      triggerGuard.rotation.y = Math.PI / 2;
      root.add(triggerGuard);
      break;
    }

    case 'python': {
      // Heavy .357 Magnum Revolver
      const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.16, 16), chromeMat);
      cylinder.rotation.x = Math.PI / 2;
      cylinder.position.set(0, 0.05, -0.02);
      root.add(cylinder);

      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.48), chromeMat);
      barrel.position.set(0, 0.07, -0.32);
      root.add(barrel);

      const topRib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.44), metalMat);
      topRib.position.set(0, 0.13, -0.3);
      root.add(topRib);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.28, 0.15), woodMat);
      grip.position.set(0, -0.12, 0.1);
      grip.rotation.x = -0.35;
      root.add(grip);

      const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.04), chromeMat);
      hammer.position.set(0, 0.11, 0.08);
      root.add(hammer);
      break;
    }

    case 'olympia': {
      // Double Barrel Break-Action Shotgun
      const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.75, 12), chromeMat);
      barrelL.rotation.x = Math.PI / 2;
      barrelL.position.set(-0.032, 0.05, -0.38);
      root.add(barrelL);

      const barrelR = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.75, 12), chromeMat);
      barrelR.rotation.x = Math.PI / 2;
      barrelR.position.set(0.032, 0.05, -0.38);
      root.add(barrelR);

      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.22), metalMat);
      receiver.position.set(0, 0.04, 0.05);
      root.add(receiver);

      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.38), woodMat);
      stock.position.set(0, -0.06, 0.32);
      stock.rotation.x = -0.12;
      root.add(stock);

      const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.26), woodMat);
      foregrip.position.set(0, 0.01, -0.2);
      root.add(foregrip);
      break;
    }

    case 'trenchgun': {
      // Combat Trench Pump Shotgun
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.85, 14), metalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, -0.42);
      root.add(barrel);

      const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 12), metalMat);
      magTube.rotation.x = Math.PI / 2;
      magTube.position.set(0, -0.01, -0.35);
      root.add(magTube);

      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.24, 12), woodMat);
      pump.rotation.x = Math.PI / 2;
      pump.position.set(0, -0.01, -0.36);
      root.add(pump);

      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.3), metalMat);
      receiver.position.set(0, 0.03, 0.06);
      root.add(receiver);

      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.38), woodMat);
      stock.position.set(0, -0.07, 0.35);
      stock.rotation.x = -0.15;
      root.add(stock);
      break;
    }

    case 'mp40': {
      // Iconic MP40 Submachine Gun
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.58, 14), metalMat);
      upper.rotation.x = Math.PI / 2;
      upper.position.set(0, 0.06, -0.15);
      root.add(upper);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.35, 12), metalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, -0.55);
      root.add(barrel);

      const magWell = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.08), metalMat);
      magWell.position.set(0, -0.02, -0.15);
      root.add(magWell);

      const straightMag = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.36, 0.065), darkPolyMat);
      straightMag.position.set(0, -0.22, -0.15);
      root.add(straightMag);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.09), darkPolyMat);
      grip.position.set(0, -0.1, 0.08);
      grip.rotation.x = -0.3;
      root.add(grip);

      const underfolderStock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.35), chromeMat);
      underfolderStock.position.set(0, 0.02, 0.28);
      root.add(underfolderStock);
      break;
    }

    case 'stg44': {
      // STG-44 Assault Rifle
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.52), metalMat);
      receiver.position.set(0, 0.05, -0.05);
      root.add(receiver);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.52, 12), metalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, -0.5);
      root.add(barrel);

      const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 12), metalMat);
      gasTube.rotation.x = Math.PI / 2;
      gasTube.position.set(0, 0.11, -0.4);
      root.add(gasTube);

      // Banana/Curved Magazine
      const curvedMag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.35, 0.1), metalMat);
      curvedMag.position.set(0, -0.18, -0.14);
      curvedMag.rotation.x = 0.25;
      root.add(curvedMag);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.22, 0.09), woodMat);
      grip.position.set(0, -0.09, 0.06);
      grip.rotation.x = -0.3;
      root.add(grip);

      const woodStock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.16, 0.36), woodMat);
      woodStock.position.set(0, -0.02, 0.36);
      woodStock.rotation.x = -0.1;
      root.add(woodStock);
      break;
    }

    case 'galil': {
      // Galil Assault Rifle
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.13, 0.56), metalMat);
      receiver.position.set(0, 0.05, -0.04);
      root.add(receiver);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 12), metalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.05, -0.55);
      root.add(barrel);

      const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.08, 8), chromeMat);
      flashHider.rotation.x = Math.PI / 2;
      flashHider.position.set(0, 0.05, -0.84);
      root.add(flashHider);

      const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.28), darkPolyMat);
      handguard.position.set(0, 0.04, -0.38);
      root.add(handguard);

      const curvedMag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.09), darkPolyMat);
      curvedMag.position.set(0, -0.16, -0.12);
      curvedMag.rotation.x = 0.2;
      root.add(curvedMag);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.22, 0.09), darkPolyMat);
      grip.position.set(0, -0.09, 0.1);
      grip.rotation.x = -0.28;
      root.add(grip);

      const skeletonStock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.38), metalMat);
      skeletonStock.position.set(0, 0.02, 0.38);
      root.add(skeletonStock);
      break;
    }

    case 'rpd': {
      // RPD Heavy Light Machine Gun
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.65), metalMat);
      receiver.position.set(0, 0.06, -0.06);
      root.add(receiver);

      const heavyBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.72, 14), metalMat);
      heavyBarrel.rotation.x = Math.PI / 2;
      heavyBarrel.position.set(0, 0.07, -0.65);
      root.add(heavyBarrel);

      // Drum Magazine underneath
      const drumMag = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 24), darkPolyMat);
      drumMag.rotation.z = Math.PI / 2;
      drumMag.position.set(0, -0.14, -0.1);
      root.add(drumMag);

      const clubStock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.42), woodMat);
      clubStock.position.set(0, -0.04, 0.44);
      clubStock.rotation.x = -0.12;
      root.add(clubStock);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.09), woodMat);
      grip.position.set(0, -0.1, 0.1);
      grip.rotation.x = -0.3;
      root.add(grip);
      break;
    }

    case 'raygun': {
      // Ray Gun: rounded retro body, exposed energy chamber, and pistol grip.
      const rayBodyMat = new THREE.MeshStandardMaterial({
        color: isPackAPunched ? 0xdc2626 : 0xb91c1c,
        metalness: 0.85,
        roughness: 0.2,
      });

      const plasmaGlowMat = new THREE.MeshStandardMaterial({
        color: isPackAPunched ? 0xef4444 : 0x22c55e,
        emissive: isPackAPunched ? 0xdc2626 : 0x16a34a,
        emissiveIntensity: 2.2,
        roughness: 0.1,
      });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.34, 16), rayBodyMat);
      body.rotation.x = Math.PI / 2;
      body.position.set(0, 0.06, 0.08);
      root.add(body);

      const rearHousing = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), rayBodyMat);
      rearHousing.scale.set(1, 0.9, 1.15);
      rearHousing.position.set(0, 0.06, 0.25);
      root.add(rearHousing);

      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.13, 0.32), goldMat);
      sideRail.position.set(0.14, 0.04, 0.08);
      sideRail.rotation.z = 0.12;
      root.add(sideRail);

      const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 0.22), chromeMat);
      topFin.position.set(0, 0.21, 0.22);
      topFin.rotation.x = -0.18;
      root.add(topFin);

      // Cylindrical plasma chamber with blue separator rings.
      const battery = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.3, 16), plasmaGlowMat);
      battery.rotation.x = Math.PI / 2;
      battery.position.set(0, 0.07, -0.2);
      root.add(battery);

      for (let i = 0; i < 3; i++) {
        const chamberRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 8, 16), chromeMat);
        chamberRing.position.set(0, 0.07, -0.1 - i * 0.085);
        root.add(chamberRing);
      }

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.24, 14), chromeMat);
      neck.rotation.x = Math.PI / 2;
      neck.position.set(0, 0.07, -0.43);
      root.add(neck);

      // Tapered red emitter and front energy bead.
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.055, 0.12, 16), rayBodyMat);
      dish.rotation.x = Math.PI / 2;
      dish.position.set(0, 0.07, -0.58);
      root.add(dish);

      const tipRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 8, 16), goldMat);
      tipRing.position.set(0, 0.07, -0.65);
      root.add(tipRing);

      const muzzlePin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 10), goldMat);
      muzzlePin.rotation.x = Math.PI / 2;
      muzzlePin.position.set(0, 0.07, -0.72);
      root.add(muzzlePin);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.14), woodMat);
      grip.position.set(0, -0.15, 0.22);
      grip.rotation.x = -0.32;
      root.add(grip);

      const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 8, 16, Math.PI), chromeMat);
      triggerGuard.position.set(0, -0.04, 0.08);
      triggerGuard.rotation.y = Math.PI / 2;
      root.add(triggerGuard);

      const rearLoop = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 16, Math.PI), chromeMat);
      rearLoop.position.set(0, 0.23, 0.3);
      rearLoop.rotation.x = Math.PI / 2;
      root.add(rearLoop);
      break;
    }

    case 'wunderwaffe': {
      // Wunderwaffe DG-2: a heavy receiver with a coiled Tesla barrel.
      const waffeMat = new THREE.MeshStandardMaterial({
        color: isPackAPunched ? 0x4338ca : 0x3f3f46,
        metalness: 0.9,
        roughness: 0.24,
      });

      const teslaMat = new THREE.MeshStandardMaterial({
        color: isPackAPunched ? 0xf472b6 : 0x38bdf8,
        emissive: isPackAPunched ? 0xdb2777 : 0x0284c7,
        emissiveIntensity: 2.8,
        metalness: 0.35,
        roughness: 0.16,
      });

      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.42), waffeMat);
      receiver.position.set(0, 0.01, 0.12);
      receiver.rotation.x = -0.08;
      root.add(receiver);

      const rearCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 16), chromeMat);
      rearCylinder.rotation.z = Math.PI / 2;
      rearCylinder.position.set(-0.12, 0.02, 0.28);
      root.add(rearCylinder);

      const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.06, 16), goldMat);
      rearCap.rotation.z = Math.PI / 2;
      rearCap.position.set(-0.21, 0.02, 0.28);
      root.add(rearCap);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.42), chromeMat);
      topRail.position.set(0, 0.23, 0.02);
      root.add(topRail);

      const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.08, 0.035), chromeMat);
      rearSight.position.set(0, 0.28, 0.25);
      root.add(rearSight);

      const sideBlock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.2), darkPolyMat);
      sideBlock.position.set(0, 0.02, -0.1);
      root.add(sideBlock);

      const sideMount = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.3), chromeMat);
      sideMount.position.set(0.22, 0.12, 0.04);
      root.add(sideMount);

      // Three glowing Tesla tubes are mounted along the receiver's right side.
      for (let i = 0; i < 3; i++) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.2, 12), teslaMat);
        tube.position.set(0.27, 0.12, -0.06 + i * 0.1);
        root.add(tube);

        const tubeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 12), chromeMat);
        tubeCap.position.set(0.27, 0.23, -0.06 + i * 0.1);
        root.add(tubeCap);
      }

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.72, 14), chromeMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.08, -0.42);
      root.add(barrel);

      // Closely spaced copper rings give the barrel its unmistakable silhouette.
      for (let c = 0; c < 8; c++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 8, 16), goldMat);
        coil.position.set(0, 0.08, -0.14 - c * 0.085);
        root.add(coil);
      }

      const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.1, 14), chromeMat);
      muzzle.rotation.x = Math.PI / 2;
      muzzle.position.set(0, 0.08, -0.82);
      root.add(muzzle);

      // Forked Tesla emitter at the muzzle.
      const prong1 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.2, 0.025), teslaMat);
      prong1.position.set(-0.08, 0.17, -0.88);
      prong1.rotation.z = 0.42;
      root.add(prong1);

      const prong2 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.2, 0.025), teslaMat);
      prong2.position.set(0.08, 0.17, -0.88);
      prong2.rotation.z = -0.42;
      root.add(prong2);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.3, 0.15), woodMat);
      grip.position.set(0, -0.14, 0.2);
      grip.rotation.x = -0.22;
      root.add(grip);

      const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI), goldMat);
      triggerGuard.position.set(0, -0.02, 0.04);
      triggerGuard.rotation.y = Math.PI / 2;
      root.add(triggerGuard);
      break;
    }

    default: {
      // Default battle rifle
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.58), metalMat);
      receiver.position.set(0, 0.05, -0.05);
      root.add(receiver);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 12), metalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, -0.55);
      root.add(barrel);

      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.38), woodMat);
      stock.position.set(0, -0.05, 0.38);
      stock.rotation.x = -0.15;
      root.add(stock);

      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.09), metalMat);
      mag.position.set(0, -0.14, -0.1);
      root.add(mag);
      break;
    }
  }

  // Uniform scale so guns look majestic in 3D space
  root.scale.set(1.4, 1.4, 1.4);
  return root;
}

/**
 * Creates a stylized 3D Chalk Weapon Outline Model for Wall Buys,
 * matching the iconic Call of Duty: Black Ops Zombies chalk look.
 */
export function createChalkWeapon3DModel(weapon: WeaponData): THREE.Group {
  const root = new THREE.Group();

  // Authentic Black Ops Chalk Materials
  const chalkWhite = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.96,
    metalness: 0.02,
    emissive: 0xffffff,
    emissiveIntensity: 0.22,
  });

  const chalkCyan = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.92,
    metalness: 0.0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.28,
  });

  const chalkShadow = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.98,
    metalness: 0.0,
    emissive: 0x64748b,
    emissiveIntensity: 0.08,
  });

  switch (weapon.id) {
    case 'olympia': {
      // Olympia Double-Barrel Break-Action Shotgun Chalk Model
      const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.78, 12), chalkWhite);
      barrelL.rotation.x = Math.PI / 2;
      barrelL.position.set(-0.03, 0.05, -0.39);
      root.add(barrelL);

      const barrelR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.78, 12), chalkCyan);
      barrelR.rotation.x = Math.PI / 2;
      barrelR.position.set(0.03, 0.05, -0.39);
      root.add(barrelR);

      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.24), chalkWhite);
      receiver.position.set(0, 0.04, 0.06);
      root.add(receiver);

      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.16, 0.38), chalkShadow);
      stock.position.set(0, -0.06, 0.34);
      stock.rotation.x = -0.12;
      root.add(stock);

      const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.26), chalkShadow);
      foregrip.position.set(0, 0.01, -0.22);
      root.add(foregrip);

      const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 12, Math.PI), chalkCyan);
      triggerGuard.position.set(0, -0.04, 0.06);
      triggerGuard.rotation.y = Math.PI / 2;
      root.add(triggerGuard);
      break;
    }

    case 'm14': {
      // M14 Semi-Auto Battle Rifle Chalk Model
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.75, 12), chalkWhite);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, -0.62);
      root.add(barrel);

      const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.06, 0.04), chalkCyan);
      frontSight.position.set(0, 0.1, -0.92);
      root.add(frontSight);

      const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 10), chalkShadow);
      gasTube.rotation.x = Math.PI / 2;
      gasTube.position.set(0, 0.02, -0.5);
      root.add(gasTube);

      const upperHeatShield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.42), chalkShadow);
      upperHeatShield.position.set(0, 0.08, -0.32);
      root.add(upperHeatShield);

      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.13, 0.46), chalkWhite);
      receiver.position.set(0, 0.05, -0.04);
      root.add(receiver);

      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.095), chalkCyan);
      mag.position.set(0, -0.16, -0.08);
      mag.rotation.x = 0.15;
      root.add(mag);

      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.42), chalkShadow);
      stock.position.set(0, -0.06, 0.36);
      stock.rotation.x = -0.14;
      root.add(stock);
      break;
    }

    case 'mp40': {
      // MP40 Submachine Gun Chalk Model
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.58, 14), chalkWhite);
      upper.rotation.x = Math.PI / 2;
      upper.position.set(0, 0.06, -0.15);
      root.add(upper);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.38, 12), chalkCyan);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, -0.58);
      root.add(barrel);

      const frontSightHood = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12), chalkCyan);
      frontSightHood.position.set(0, 0.08, -0.72);
      frontSightHood.rotation.y = Math.PI / 2;
      root.add(frontSightHood);

      const magWell = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.08), chalkWhite);
      magWell.position.set(0, -0.02, -0.15);
      root.add(magWell);

      const straightMag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 0.06), chalkCyan);
      straightMag.position.set(0, -0.22, -0.15);
      root.add(straightMag);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.085), chalkShadow);
      grip.position.set(0, -0.1, 0.08);
      grip.rotation.x = -0.3;
      root.add(grip);

      const underfolderStock = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.035, 0.38), chalkShadow);
      underfolderStock.position.set(0, 0.02, 0.29);
      root.add(underfolderStock);
      break;
    }

    case 'trenchgun': {
      // Trench Gun Pump-Action Combat Shotgun Chalk Model
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 14), chalkWhite);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, -0.44);
      root.add(barrel);

      const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 12), chalkShadow);
      magTube.rotation.x = Math.PI / 2;
      magTube.position.set(0, -0.01, -0.38);
      root.add(magTube);

      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.26, 12), chalkCyan);
      pump.rotation.x = Math.PI / 2;
      pump.position.set(0, -0.01, -0.38);
      root.add(pump);

      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.14, 0.32), chalkWhite);
      receiver.position.set(0, 0.03, 0.07);
      root.add(receiver);

      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.4), chalkShadow);
      stock.position.set(0, -0.07, 0.37);
      stock.rotation.x = -0.15;
      root.add(stock);
      break;
    }

    case 'stg44': {
      // STG-44 Assault Rifle Chalk Model
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.14, 0.54), chalkWhite);
      receiver.position.set(0, 0.05, -0.05);
      root.add(receiver);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.54, 12), chalkCyan);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, -0.52);
      root.add(barrel);

      const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 12), chalkShadow);
      gasTube.rotation.x = Math.PI / 2;
      gasTube.position.set(0, 0.11, -0.42);
      root.add(gasTube);

      const curvedMag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.095), chalkCyan);
      curvedMag.position.set(0, -0.19, -0.15);
      curvedMag.rotation.x = 0.25;
      root.add(curvedMag);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.085), chalkShadow);
      grip.position.set(0, -0.09, 0.06);
      grip.rotation.x = -0.3;
      root.add(grip);

      const woodStock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.38), chalkShadow);
      woodStock.position.set(0, -0.02, 0.38);
      woodStock.rotation.x = -0.1;
      root.add(woodStock);
      break;
    }

    case 'galil': {
      // Galil Assault Rifle Chalk Model
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.58), chalkWhite);
      receiver.position.set(0, 0.05, -0.04);
      root.add(receiver);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.58, 12), chalkWhite);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.05, -0.57);
      root.add(barrel);

      const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.09, 8), chalkCyan);
      flashHider.rotation.x = Math.PI / 2;
      flashHider.position.set(0, 0.05, -0.87);
      root.add(flashHider);

      const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.12, 0.3), chalkShadow);
      handguard.position.set(0, 0.04, -0.4);
      root.add(handguard);

      const curvedMag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.09), chalkCyan);
      curvedMag.position.set(0, -0.17, -0.13);
      curvedMag.rotation.x = 0.22;
      root.add(curvedMag);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.085), chalkShadow);
      grip.position.set(0, -0.09, 0.1);
      grip.rotation.x = -0.28;
      root.add(grip);

      const skeletonStock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.14, 0.4), chalkCyan);
      skeletonStock.position.set(0, 0.02, 0.4);
      root.add(skeletonStock);
      break;
    }

    case 'python': {
      // Python .357 Revolver Chalk Model
      const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 16), chalkCyan);
      cylinder.rotation.x = Math.PI / 2;
      cylinder.position.set(0, 0.05, -0.02);
      root.add(cylinder);

      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.095, 0.5), chalkWhite);
      barrel.position.set(0, 0.07, -0.34);
      root.add(barrel);

      const topRib = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.46), chalkCyan);
      topRib.position.set(0, 0.13, -0.32);
      root.add(topRib);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.15), chalkShadow);
      grip.position.set(0, -0.12, 0.1);
      grip.rotation.x = -0.35;
      root.add(grip);
      break;
    }

    case 'm1911': {
      // M1911 Pistol Chalk Model
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.1, 0.44), chalkWhite);
      slide.position.set(0, 0.06, -0.06);
      root.add(slide);

      const barrelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 12), chalkCyan);
      barrelTip.rotation.x = Math.PI / 2;
      barrelTip.position.set(0, 0.08, -0.3);
      root.add(barrelTip);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.26, 0.14), chalkShadow);
      grip.position.set(0, -0.1, 0.06);
      grip.rotation.x = -0.22;
      root.add(grip);
      break;
    }

    default: {
      // Default Battle Rifle Chalk Model
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.13, 0.58), chalkWhite);
      receiver.position.set(0, 0.05, -0.05);
      root.add(receiver);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 12), chalkCyan);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, -0.55);
      root.add(barrel);

      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.16, 0.38), chalkShadow);
      stock.position.set(0, -0.05, 0.38);
      stock.rotation.x = -0.15;
      root.add(stock);

      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.09), chalkCyan);
      mag.position.set(0, -0.14, -0.1);
      root.add(mag);
      break;
    }
  }

  // Scale to fit nicely onto the wall buy chalk outline
  root.scale.set(1.15, 1.15, 1.15);
  return root;
}

