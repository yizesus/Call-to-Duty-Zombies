import * as THREE from 'three';
import { PerkId } from '../types';

interface PerkTheme {
  liquid: number;
  glass: number;
  labelBg: number;
  badge: number;
  emissive: number;
}

const PERK_THEMES: Record<PerkId, PerkTheme> = {
  juggernog: {
    liquid: 0xef4444,
    glass: 0xdc2626,
    labelBg: 0xfef08a,
    badge: 0x991b1b,
    emissive: 0xef4444,
  },
  speedcola: {
    liquid: 0x22c55e,
    glass: 0x16a34a,
    labelBg: 0xdcfce7,
    badge: 0x166534,
    emissive: 0x22c55e,
  },
  doubletap: {
    liquid: 0xf97316,
    glass: 0xea580c,
    labelBg: 0xffedd5,
    badge: 0x9a3412,
    emissive: 0xf97316,
  },
  quickrevive: {
    liquid: 0x06b6d4,
    glass: 0x0284c7,
    labelBg: 0xe0f2fe,
    badge: 0x075985,
    emissive: 0x0ea5e9,
  },
  staminup: {
    liquid: 0xfbbf24,
    glass: 0xf59e0b,
    labelBg: 0xfef3c7,
    badge: 0xb45309,
    emissive: 0xfbbf24,
  },
  phdflopper: {
    liquid: 0xd946ef,
    glass: 0x9333ea,
    labelBg: 0xfae8ff,
    badge: 0x6b21a8,
    emissive: 0xc026d3,
  },
};

export function createPerkBottle3DModel(perkId: PerkId): THREE.Group {
  const root = new THREE.Group();
  root.name = `perk_bottle_${perkId}`;

  const theme = PERK_THEMES[perkId] || PERK_THEMES.juggernog;

  // Bottle pivot center is around mid-height (Y = 0)
  // Base is at Y = -0.15, Neck lip is at Y = +0.17
  const bottleGroup = new THREE.Group();
  bottleGroup.name = 'bottle_mesh';

  // 1. Translucent Glass Outer Body
  const glassGeo = new THREE.CylinderGeometry(0.038, 0.040, 0.18, 20);
  const glassMat = new THREE.MeshStandardMaterial({
    color: theme.glass,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
    emissive: theme.emissive,
    emissiveIntensity: 0.35,
  });
  const body = new THREE.Mesh(glassGeo, glassMat);
  body.position.set(0, -0.04, 0);
  bottleGroup.add(body);

  // 2. Inner Glowing Soda Liquid
  const liquidGeo = new THREE.CylinderGeometry(0.035, 0.037, 0.16, 18);
  const liquidMat = new THREE.MeshStandardMaterial({
    color: theme.liquid,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.95,
    emissive: theme.liquid,
    emissiveIntensity: 0.7,
  });
  const liquid = new THREE.Mesh(liquidGeo, liquidMat);
  liquid.position.set(0, -0.05, 0);
  bottleGroup.add(liquid);

  // 3. Tapered Glass Shoulder
  const shoulderGeo = new THREE.CylinderGeometry(0.018, 0.038, 0.06, 20);
  const shoulder = new THREE.Mesh(shoulderGeo, glassMat);
  shoulder.position.set(0, 0.075, 0);
  bottleGroup.add(shoulder);

  // 4. Slender Glass Neck
  const neckGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.07, 20);
  const neck = new THREE.Mesh(neckGeo, glassMat);
  neck.position.set(0, 0.135, 0);
  bottleGroup.add(neck);

  // 5. Crown Lip Collar / Opening
  const lipGeo = new THREE.TorusGeometry(0.017, 0.0035, 8, 20);
  const lipMat = new THREE.MeshStandardMaterial({
    color: theme.glass,
    roughness: 0.15,
    metalness: 0.2,
  });
  const lip = new THREE.Mesh(lipGeo, lipMat);
  lip.rotation.x = Math.PI / 2;
  lip.position.set(0, 0.17, 0);
  bottleGroup.add(lip);

  // 6. Vintage Label Band (Around Waist)
  const labelGeo = new THREE.CylinderGeometry(0.041, 0.043, 0.08, 20, 1, true);
  const labelMat = new THREE.MeshStandardMaterial({
    color: theme.labelBg,
    roughness: 0.8,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.set(0, -0.04, 0);
  bottleGroup.add(label);

  // 7. Distinctive Front Perk Badge Emblem
  const badgeGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.06, 16, 1, true, -Math.PI / 3, Math.PI / 1.5);
  const badgeMat = new THREE.MeshStandardMaterial({
    color: theme.badge,
    emissive: theme.badge,
    emissiveIntensity: 0.6,
    side: THREE.DoubleSide,
    roughness: 0.4,
  });
  const badge = new THREE.Mesh(badgeGeo, badgeMat);
  badge.position.set(0, -0.04, 0);
  bottleGroup.add(badge);

  // 8. Silver Crown Bottlecap (Detachable mesh named 'bottlecap')
  const capGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.012, 20);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.95,
    roughness: 0.15,
  });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.name = 'bottlecap';
  cap.position.set(0, 0.176, 0);
  bottleGroup.add(cap);

  // 9. Tactical Operator Arm & Hand
  const armGroup = new THREE.Group();
  armGroup.name = 'player_arm';

  // Tactical Uniform Sleeve (Charcoal Slate Military Fabric)
  const sleeveGeo = new THREE.CylinderGeometry(0.048, 0.060, 0.36, 16);
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    roughness: 0.85,
    metalness: 0.05,
  });
  const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
  sleeve.rotation.z = Math.PI / 5;
  sleeve.rotation.x = -Math.PI / 8;
  sleeve.position.set(0.16, -0.22, 0.05);
  armGroup.add(sleeve);

  // Combat Glove Leather Palm
  const palmGeo = new THREE.BoxGeometry(0.065, 0.075, 0.055);
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.65,
    metalness: 0.15,
  });
  const palm = new THREE.Mesh(palmGeo, gloveMat);
  palm.position.set(0.038, -0.04, 0.01);
  armGroup.add(palm);

  // 4 Tactical Glove Fingers Wrapped Around Bottle
  const fingerGeo = new THREE.BoxGeometry(0.035, 0.016, 0.06);
  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Mesh(fingerGeo, gloveMat);
    finger.position.set(-0.018, -0.07 + i * 0.02, 0.032);
    finger.rotation.y = -Math.PI / 6;
    armGroup.add(finger);
  }

  // Thumb
  const thumbGeo = new THREE.BoxGeometry(0.026, 0.018, 0.05);
  const thumb = new THREE.Mesh(thumbGeo, gloveMat);
  thumb.position.set(0.025, 0.01, -0.028);
  thumb.rotation.y = Math.PI / 4;
  thumb.rotation.z = -Math.PI / 8;
  armGroup.add(thumb);

  bottleGroup.add(armGroup);

  // 10. Ambient Glow Point Light from Perk Bottle
  const bottleLight = new THREE.PointLight(theme.emissive, 1.8, 2.2);
  bottleLight.position.set(0, 0.02, 0.06);
  bottleGroup.add(bottleLight);

  root.add(bottleGroup);

  return root;
}
