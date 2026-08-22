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
      // Iconic Wonder Weapon Ray Gun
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

      // Main crimson retro fuselage
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.52), rayBodyMat);
      body.position.set(0, 0.06, -0.04);
      root.add(body);

      // Gold Trim
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.03, 0.54), goldMat);
      goldTrim.position.set(0, 0.14, -0.04);
      root.add(goldTrim);

      // Cylindrical plasma battery core
      const battery = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 16), plasmaGlowMat);
      battery.rotation.x = Math.PI / 2;
      battery.position.set(0, 0.14, -0.08);
      root.add(battery);

      // Emitter Dish / Rings at muzzle
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.06, 16), goldMat);
      dish.rotation.x = Math.PI / 2;
      dish.position.set(0, 0.06, -0.34);
      root.add(dish);

      const tipRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 8, 16), plasmaGlowMat);
      tipRing.position.set(0, 0.06, -0.38);
      root.add(tipRing);

      // Grip
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.12), goldMat);
      grip.position.set(0, -0.1, 0.12);
      grip.rotation.x = -0.35;
      root.add(grip);
      break;
    }

    case 'wunderwaffe': {
      // Wonder Weapon: Wunderwaffe DG-2
      const waffeMat = new THREE.MeshStandardMaterial({
        color: isPackAPunched ? 0x4f46e5 : 0x1e293b,
        metalness: 0.9,
        roughness: 0.2,
      });

      const teslaMat = new THREE.MeshStandardMaterial({
        color: isPackAPunched ? 0xf472b6 : 0x38bdf8,
        emissive: isPackAPunched ? 0xdb2777 : 0x0284c7,
        emissiveIntensity: 2.8,
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.72), waffeMat);
      body.position.set(0, 0.06, -0.06);
      root.add(body);

      // 3 Vacuum Tesla Tubes
      for (let i = 0; i < 3; i++) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 12), teslaMat);
        tube.position.set(-0.06 + i * 0.06, 0.18, -0.12 + (i % 2) * 0.1);
        root.add(tube);
      }

      // Copper Coil along front barrel
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 14), waffeMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.06, -0.65);
      root.add(barrel);

      for (let c = 0; c < 4; c++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.016, 8, 16), goldMat);
        coil.position.set(0, 0.06, -0.45 - c * 0.1);
        root.add(coil);
      }

      // Antenna prongs
      const prong1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.02), teslaMat);
      prong1.position.set(-0.08, 0.12, -0.98);
      prong1.rotation.z = 0.4;
      root.add(prong1);

      const prong2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.02), teslaMat);
      prong2.position.set(0.08, 0.12, -0.98);
      prong2.rotation.z = -0.4;
      root.add(prong2);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.12), woodMat);
      grip.position.set(0, -0.1, 0.16);
      grip.rotation.x = -0.3;
      root.add(grip);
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
