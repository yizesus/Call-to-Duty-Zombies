import * as THREE from 'three';
import {
  BarrierInstance,
  DoorInstance,
  MysteryBoxInstance,
  PackAPunchInstance,
  PerkMachineInstance,
  WallBuyInstance,
  WeaponData,
} from '../types';
import { WEAPONS_CATALOG } from './weaponsData';
import { PERKS_CATALOG } from './perksData';
import { MapData } from './mapBuilder';
import { createWeapon3DModel } from './weaponModelFactory';

// Procedural textures cache for raw weathered WWII concrete bunker surfaces
const bunkerConcreteTextureCache = new Map<string, THREE.CanvasTexture>();
const distressedWoodTextureCache = new Map<string, THREE.CanvasTexture>();
const nachtChalkTextureCache = new Map<string, THREE.CanvasTexture>();
let tacticalMapTextureCache: THREE.CanvasTexture | null = null;
let radioDialTextureCache: THREE.CanvasTexture | null = null;
let firstAidTextureCache: THREE.CanvasTexture | null = null;
let helpSignTextureCache: THREE.CanvasTexture | null = null;

function createBunkerConcreteTexture(color1: string, color2: string, size = 256): THREE.CanvasTexture {
  const cacheKey = `${color1}_${color2}_${size}`;
  if (bunkerConcreteTextureCache.has(cacheKey)) {
    return bunkerConcreteTextureCache.get(cacheKey)!;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = color1;
  ctx.fillRect(0, 0, size, size);

  // Grunge concrete grain and moisture streaks
  for (let i = 0; i < size * size * 0.15; i++) {
    const x = Math.floor(Math.random() * size);
    const y = Math.floor(Math.random() * size);
    ctx.fillStyle = color2;
    ctx.globalAlpha = Math.random() * 0.45;
    ctx.fillRect(x, y, Math.random() * 3 + 1, Math.random() * 3 + 1);
  }
  ctx.globalAlpha = 1.0;

  // Concrete formwork seam lines
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 3;
  for (let y = 0; y < size; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  // Bolt hole impressions on concrete panels
  for (let y = 32; y < size; y += 64) {
    for (let x = 32; x < size; x += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  bunkerConcreteTextureCache.set(cacheKey, texture);
  return texture;
}

// Procedural wood plank texture for barricades and crates
function createDistressedWoodTexture(color1: string, color2: string, size = 256): THREE.CanvasTexture {
  const cacheKey = `${color1}_${color2}_${size}`;
  if (distressedWoodTextureCache.has(cacheKey)) {
    return distressedWoodTextureCache.get(cacheKey)!;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = color1;
  ctx.fillRect(0, 0, size, size);

  // Wood grain lines
  ctx.strokeStyle = color2;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) {
    ctx.globalAlpha = 0.25 + Math.random() * 0.35;
    ctx.beginPath();
    const y = Math.random() * size;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, y + Math.random() * 8 - 4, size * 0.66, y + Math.random() * 8 - 4, size, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1.0;

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  distressedWoodTextureCache.set(cacheKey, texture);
  return texture;
}

// Procedural WWII Tactical Operations Map Canvas Texture
function createTacticalMapTexture(): THREE.CanvasTexture {
  if (tacticalMapTextureCache) return tacticalMapTextureCache;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  // Weathered aged parchment/tan paper
  ctx.fillStyle = '#e2d9c2';
  ctx.fillRect(0, 0, 512, 384);

  // Paper stains & grunge
  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 384;
    ctx.fillStyle = Math.random() > 0.5 ? '#cbbca0' : '#d8cbb0';
    ctx.globalAlpha = Math.random() * 0.35;
    ctx.fillRect(x, y, Math.random() * 4 + 1, Math.random() * 4 + 1);
  }
  ctx.globalAlpha = 1.0;

  // Grid coordinates lines
  ctx.strokeStyle = 'rgba(120, 100, 80, 0.45)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }
  for (let y = 32; y < 384; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Topographical contour lines
  ctx.strokeStyle = 'rgba(90, 75, 60, 0.5)';
  ctx.lineWidth = 1.5;
  for (let c = 0; c < 5; c++) {
    ctx.beginPath();
    ctx.ellipse(220 + c * 10, 180 + c * 6, 120 - c * 18, 80 - c * 12, 0.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Red & Blue tactical frontline battle arrows
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 300);
  ctx.bezierCurveTo(180, 260, 240, 200, 310, 160);
  ctx.stroke();
  // Arrowhead
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(320, 155);
  ctx.lineTo(300, 150);
  ctx.lineTo(305, 175);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(420, 80);
  ctx.bezierCurveTo(360, 120, 330, 220, 380, 320);
  ctx.stroke();
  ctx.setLineDash([]);

  // German military stamps & classifications
  ctx.save();
  ctx.translate(390, 60);
  ctx.rotate(-0.15);
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 2;
  ctx.strokeRect(-60, -18, 120, 36);
  ctx.fillStyle = '#991b1b';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STRENG GEHEIM', 0, 0);
  ctx.restore();

  // Map Header
  ctx.fillStyle = '#292524';
  ctx.font = 'bold 18px serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEKTOR AIRFIELD - BLAU 4', 24, 36);

  const texture = new THREE.CanvasTexture(canvas);
  tacticalMapTextureCache = texture;
  return texture;
}

// Procedural WWII Radio Dial & Oscilloscope Canvas Texture
function createRadioDialTexture(): THREE.CanvasTexture {
  if (radioDialTextureCache) return radioDialTextureCache;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);

  // Metal bezel
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  // Glowing green frequency spectrum / oscilloscope wave
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#4ade80';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(16, 64);
  for (let x = 16; x < 240; x += 4) {
    const y = 64 + Math.sin(x * 0.12) * 18 * Math.sin(x * 0.04);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Frequency tick marks and numbers
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  for (let f = 0; f <= 5; f++) {
    const x = 24 + f * 42;
    ctx.fillRect(x, 14, 2, 8);
    ctx.fillText(`${7 + f * 2}M`, x, 34);
  }

  const texture = new THREE.CanvasTexture(canvas);
  radioDialTextureCache = texture;
  return texture;
}

// Procedural First Aid Cross Cabinet Texture
function createFirstAidTexture(): THREE.CanvasTexture {
  if (firstAidTextureCache) return firstAidTextureCache;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);

  // Red Cross emblem
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(104, 48, 48, 160);
  ctx.fillRect(48, 104, 160, 48);

  // Text
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ERSTE HILFE', 128, 230);

  const texture = new THREE.CanvasTexture(canvas);
  firstAidTextureCache = texture;
  return texture;
}

// Helper to draw textured rough chalk stroke
function drawChalkStroke(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width = 3.5,
  color = '#ffffff',
  alpha = 0.95
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = alpha;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const midX = (x1 + x2) / 2 + (Math.random() - 0.5) * 2;
  const midY = (y1 + y2) / 2 + (Math.random() - 0.5) * 2;
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();

  // Secondary faint chalk grain stroke
  ctx.globalAlpha = alpha * 0.45;
  ctx.beginPath();
  ctx.moveTo(x1 + (Math.random() - 0.5) * 1.5, y1 + (Math.random() - 0.5) * 1.5);
  ctx.lineTo(x2 + (Math.random() - 0.5) * 1.5, y2 + (Math.random() - 0.5) * 1.5);
  ctx.stroke();
  ctx.restore();
}

/**
 * Creates pure 2D Black Ops Zombies style chalk drawing texture on the wall.
 * Pure weapon silhouette chalk contour, cross-hatching, and chalk dust — with NO text.
 */
function createChalkTexture(weapon: WeaponData): THREE.CanvasTexture {
  const cacheKey = weapon.id;
  if (nachtChalkTextureCache.has(cacheKey)) {
    return nachtChalkTextureCache.get(cacheKey)!;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1024, 512);

  // 1. Chalk Dust & Grunge Background Smudges
  for (let i = 0; i < 280; i++) {
    const x = 80 + Math.random() * 864;
    const y = 80 + Math.random() * 352;
    const r = Math.random() * 2.2 + 0.4;
    ctx.fillStyle = Math.random() > 0.35 ? 'rgba(255, 255, 255, 0.25)' : 'rgba(186, 230, 253, 0.32)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Pure 2D Chalk Weapon Contour & Details (Centered around Y = 256)
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (weapon.id) {
    case 'olympia': {
      const cy = 250;
      drawChalkStroke(ctx, 140, cy - 10, 520, cy - 10, 5.0, '#ffffff');
      drawChalkStroke(ctx, 140, cy + 10, 520, cy + 10, 5.0, '#ffffff');
      drawChalkStroke(ctx, 140, cy - 10, 140, cy + 10, 4.5, '#bae6fd');
      drawChalkStroke(ctx, 160, cy, 520, cy, 2.5, '#cbd5e1', 0.7);
      drawChalkStroke(ctx, 330, cy + 10, 510, cy + 10, 4.0, '#ffffff');
      drawChalkStroke(ctx, 330, cy + 34, 510, cy + 34, 4.0, '#ffffff');
      drawChalkStroke(ctx, 330, cy + 10, 330, cy + 34, 4.0, '#ffffff');
      for (let p = 350; p < 500; p += 16) {
        drawChalkStroke(ctx, p, cy + 12, p + 8, cy + 32, 2.0, '#94a3b8', 0.6);
      }
      drawChalkStroke(ctx, 520, cy - 24, 610, cy - 24, 5.0, '#ffffff');
      drawChalkStroke(ctx, 610, cy - 24, 610, cy + 32, 5.0, '#ffffff');
      drawChalkStroke(ctx, 520, cy + 32, 610, cy + 32, 5.0, '#ffffff');
      drawChalkStroke(ctx, 520, cy - 24, 520, cy + 32, 5.0, '#ffffff');
      drawChalkStroke(ctx, 560, cy - 24, 550, cy - 42, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 570, cy + 32, 580, cy + 64, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 580, cy + 64, 620, cy + 64, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 620, cy + 64, 620, cy + 32, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 595, cy + 34, 592, cy + 54, 3.5, '#ffffff');
      drawChalkStroke(ctx, 610, cy - 20, 880, cy + 2, 5.0, '#ffffff');
      drawChalkStroke(ctx, 610, cy + 32, 880, cy + 100, 5.0, '#ffffff');
      drawChalkStroke(ctx, 880, cy + 2, 880, cy + 100, 6.0, '#ffffff');
      for (let h = 650; h < 860; h += 24) {
        drawChalkStroke(ctx, h, cy + 10, h + 16, cy + 55, 2.0, '#94a3b8', 0.6);
      }
      break;
    }

    case 'm14': {
      const cy = 240;
      drawChalkStroke(ctx, 120, cy - 4, 490, cy - 4, 4.0, '#ffffff');
      drawChalkStroke(ctx, 120, cy + 8, 490, cy + 8, 4.0, '#ffffff');
      drawChalkStroke(ctx, 120, cy - 4, 120, cy + 8, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 160, cy - 24, 160, cy - 4, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 230, cy + 14, 470, cy + 14, 3.0, '#94a3b8');
      drawChalkStroke(ctx, 330, cy - 14, 500, cy - 14, 3.5, '#ffffff');
      drawChalkStroke(ctx, 330, cy - 14, 330, cy - 4, 3.5, '#ffffff');
      drawChalkStroke(ctx, 490, cy - 22, 600, cy - 22, 5.0, '#ffffff');
      drawChalkStroke(ctx, 600, cy - 22, 600, cy + 22, 5.0, '#ffffff');
      drawChalkStroke(ctx, 490, cy + 22, 600, cy + 22, 5.0, '#ffffff');
      drawChalkStroke(ctx, 515, cy + 22, 495, cy + 105, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 560, cy + 22, 540, cy + 105, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 495, cy + 105, 540, cy + 105, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 570, cy + 22, 580, cy + 54, 3.5, '#ffffff');
      drawChalkStroke(ctx, 580, cy + 54, 615, cy + 54, 3.5, '#ffffff');
      drawChalkStroke(ctx, 615, cy + 54, 615, cy + 22, 3.5, '#ffffff');
      drawChalkStroke(ctx, 592, cy + 24, 590, cy + 45, 3.5, '#ffffff');
      drawChalkStroke(ctx, 600, cy - 20, 890, cy + 10, 5.0, '#ffffff');
      drawChalkStroke(ctx, 600, cy + 22, 890, cy + 95, 5.0, '#ffffff');
      drawChalkStroke(ctx, 890, cy + 10, 890, cy + 95, 6.0, '#ffffff');
      for (let h = 650; h < 870; h += 28) {
        drawChalkStroke(ctx, h, cy + 15, h + 16, cy + 60, 2.0, '#94a3b8', 0.6);
      }
      break;
    }

    case 'mp40': {
      const cy = 230;
      drawChalkStroke(ctx, 190, cy + 2, 420, cy + 2, 4.0, '#ffffff');
      drawChalkStroke(ctx, 190, cy + 12, 420, cy + 12, 4.0, '#ffffff');
      drawChalkStroke(ctx, 220, cy - 14, 220, cy + 2, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 220, cy + 12, 420, cy + 20, 2.5, '#94a3b8');
      drawChalkStroke(ctx, 420, cy - 16, 630, cy - 16, 5.0, '#ffffff');
      drawChalkStroke(ctx, 420, cy + 20, 630, cy + 20, 5.0, '#ffffff');
      drawChalkStroke(ctx, 420, cy - 16, 420, cy + 20, 5.0, '#ffffff');
      drawChalkStroke(ctx, 630, cy - 16, 630, cy + 20, 5.0, '#ffffff');
      drawChalkStroke(ctx, 480, cy - 4, 570, cy - 4, 3.0, '#bae6fd');
      drawChalkStroke(ctx, 445, cy + 20, 445, cy + 150, 4.5, '#bae6fd');
      drawChalkStroke(ctx, 485, cy + 20, 485, cy + 150, 4.5, '#bae6fd');
      drawChalkStroke(ctx, 445, cy + 150, 485, cy + 150, 4.5, '#bae6fd');
      drawChalkStroke(ctx, 580, cy + 20, 560, cy + 110, 4.0, '#ffffff');
      drawChalkStroke(ctx, 620, cy + 20, 600, cy + 110, 4.0, '#ffffff');
      drawChalkStroke(ctx, 560, cy + 110, 600, cy + 110, 4.0, '#ffffff');
      drawChalkStroke(ctx, 630, cy + 2, 830, cy + 12, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 830, cy + 12, 855, cy + 65, 4.0, '#ffffff');
      drawChalkStroke(ctx, 810, cy + 65, 855, cy + 65, 4.0, '#ffffff');
      break;
    }

    case 'trenchgun': {
      const cy = 240;
      drawChalkStroke(ctx, 140, cy - 8, 510, cy - 8, 4.5, '#ffffff');
      drawChalkStroke(ctx, 140, cy + 8, 510, cy + 8, 4.5, '#ffffff');
      drawChalkStroke(ctx, 190, cy + 12, 510, cy + 12, 4.0, '#94a3b8');
      drawChalkStroke(ctx, 190, cy + 24, 510, cy + 24, 4.0, '#94a3b8');
      drawChalkStroke(ctx, 290, cy + 10, 430, cy + 10, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 290, cy + 32, 430, cy + 32, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 290, cy + 10, 290, cy + 32, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 430, cy + 10, 430, cy + 32, 3.5, '#bae6fd');
      for (let p = 310; p < 420; p += 18) {
        drawChalkStroke(ctx, p, cy + 10, p, cy + 32, 2.2, '#ffffff');
      }
      drawChalkStroke(ctx, 510, cy - 20, 615, cy - 20, 5.0, '#ffffff');
      drawChalkStroke(ctx, 615, cy - 20, 615, cy + 28, 5.0, '#ffffff');
      drawChalkStroke(ctx, 510, cy + 28, 615, cy + 28, 5.0, '#ffffff');
      drawChalkStroke(ctx, 510, cy - 20, 510, cy + 28, 5.0, '#ffffff');
      drawChalkStroke(ctx, 580, cy + 28, 590, cy + 56, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 590, cy + 56, 625, cy + 56, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 625, cy + 56, 625, cy + 28, 3.5, '#bae6fd');
      drawChalkStroke(ctx, 615, cy - 18, 880, cy + 4, 5.0, '#ffffff');
      drawChalkStroke(ctx, 615, cy + 28, 880, cy + 98, 5.0, '#ffffff');
      drawChalkStroke(ctx, 880, cy + 4, 880, cy + 98, 6.0, '#ffffff');
      break;
    }

    case 'galil':
    case 'stg44': {
      const cy = 230;
      drawChalkStroke(ctx, 140, cy - 4, 460, cy - 4, 4.0, '#ffffff');
      drawChalkStroke(ctx, 140, cy + 8, 460, cy + 8, 4.0, '#ffffff');
      drawChalkStroke(ctx, 190, cy - 24, 190, cy - 4, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 310, cy - 14, 470, cy - 14, 4.0, '#ffffff');
      drawChalkStroke(ctx, 310, cy + 18, 470, cy + 18, 4.0, '#ffffff');
      drawChalkStroke(ctx, 310, cy - 14, 310, cy + 18, 4.0, '#ffffff');
      drawChalkStroke(ctx, 470, cy - 22, 600, cy - 22, 5.0, '#ffffff');
      drawChalkStroke(ctx, 600, cy - 22, 600, cy + 22, 5.0, '#ffffff');
      drawChalkStroke(ctx, 470, cy + 22, 600, cy + 22, 5.0, '#ffffff');
      drawChalkStroke(ctx, 490, cy + 22, 470, cy + 90, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 470, cy + 90, 495, cy + 140, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 535, cy + 22, 515, cy + 90, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 515, cy + 90, 540, cy + 140, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 495, cy + 140, 540, cy + 140, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 580, cy + 22, 560, cy + 105, 4.0, '#ffffff');
      drawChalkStroke(ctx, 615, cy + 22, 595, cy + 105, 4.0, '#ffffff');
      drawChalkStroke(ctx, 560, cy + 105, 595, cy + 105, 4.0, '#ffffff');
      drawChalkStroke(ctx, 600, cy - 20, 870, cy + 4, 5.0, '#ffffff');
      drawChalkStroke(ctx, 600, cy + 22, 870, cy + 85, 5.0, '#ffffff');
      drawChalkStroke(ctx, 870, cy + 4, 870, cy + 85, 5.5, '#ffffff');
      break;
    }

    default: {
      const cy = 240;
      drawChalkStroke(ctx, 160, cy - 4, 480, cy - 4, 4.0, '#ffffff');
      drawChalkStroke(ctx, 160, cy + 8, 480, cy + 8, 4.0, '#ffffff');
      drawChalkStroke(ctx, 480, cy - 20, 600, cy - 20, 5.0, '#ffffff');
      drawChalkStroke(ctx, 600, cy - 20, 600, cy + 22, 5.0, '#ffffff');
      drawChalkStroke(ctx, 480, cy + 22, 600, cy + 22, 5.0, '#ffffff');
      drawChalkStroke(ctx, 500, cy + 22, 485, cy + 115, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 545, cy + 22, 530, cy + 115, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 485, cy + 115, 530, cy + 115, 4.0, '#bae6fd');
      drawChalkStroke(ctx, 600, cy - 18, 880, cy + 6, 5.0, '#ffffff');
      drawChalkStroke(ctx, 600, cy + 22, 880, cy + 90, 5.0, '#ffffff');
      drawChalkStroke(ctx, 880, cy + 6, 880, cy + 90, 5.5, '#ffffff');
      break;
    }
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  nachtChalkTextureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Creates the iconic WWII "HELP" chalk/blood graffiti texture for the Mystery Box room in Nacht der Untoten.
 */
function createHelpSignTexture(): THREE.CanvasTexture {
  if (helpSignTextureCache) return helpSignTextureCache;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1024, 512);

  // Blood splatters & chalk marks
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = 'rgba(153, 27, 27, 0.45)';
    ctx.beginPath();
    const bx = Math.random() * 1024;
    const by = Math.random() * 512;
    ctx.arc(bx, by, Math.random() * 14 + 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw giant iconic distressed "HELP" text
  ctx.save();
  ctx.font = '900 160px "Impact", "Arial Black", sans-serif';
  ctx.fillStyle = '#dc2626';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#000000';
  ctx.shadowBlur = 16;
  ctx.fillText('HELP', 512, 220);

  // Chalk rough outline around HELP
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeText('HELP', 512, 220);

  // Dripping blood lines
  ctx.fillStyle = '#991b1b';
  const dripXs = [320, 360, 450, 480, 560, 620, 710];
  for (const dx of dripXs) {
    ctx.beginPath();
    ctx.moveTo(dx - 4, 280);
    ctx.lineTo(dx + 4, 280);
    ctx.lineTo(dx + 2, 340 + Math.random() * 45);
    ctx.lineTo(dx - 2, 340 + Math.random() * 45);
    ctx.closePath();
    ctx.fill();
  }

  // Arrow pointing down to the Mystery Box
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(512, 360);
  ctx.lineTo(512, 450);
  ctx.moveTo(460, 410);
  ctx.lineTo(512, 450);
  ctx.lineTo(564, 410);
  ctx.stroke();

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  helpSignTextureCache = texture;
  return texture;
}

/**
 * Builds the complete 3D Nacht der Untoten map.
 */
export function buildNachtDerUntotenMap(scene: THREE.Scene): MapData {
  const colliders: THREE.Box3[] = [];
  const barriers: BarrierInstance[] = [];
  const doors: DoorInstance[] = [];
  const wallBuys: WallBuyInstance[] = [];
  const perkMachines: PerkMachineInstance[] = [];
  const spawnPoints: THREE.Vector3[] = [];

  // ==========================================
  // 1. Textures & Materials
  // ==========================================
  const bunkerWallTex = createBunkerConcreteTexture('#334155', '#1e293b');
  bunkerWallTex.repeat.set(4, 2);

  const bunkerFloorTex = createBunkerConcreteTexture('#1e293b', '#0f172a');
  bunkerFloorTex.repeat.set(6, 6);

  const outsideMudTex = createBunkerConcreteTexture('#1c1917', '#0c0a09');
  outsideMudTex.repeat.set(20, 20);

  const woodTex = createDistressedWoodTexture('#78350f', '#451a03');

  const bunkerWallMat = new THREE.MeshStandardMaterial({
    map: bunkerWallTex,
    roughness: 0.92,
    metalness: 0.15,
  });

  const bunkerFloorMat = new THREE.MeshStandardMaterial({
    map: bunkerFloorTex,
    roughness: 0.88,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  const upperFloorMat = new THREE.MeshStandardMaterial({
    map: bunkerFloorTex,
    roughness: 0.85,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });

  const outsideMudMat = new THREE.MeshStandardMaterial({
    map: outsideMudTex,
    roughness: 0.95,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const woodPlankMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.75,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.8,
    roughness: 0.35,
  });

  const sandbagMat = new THREE.MeshStandardMaterial({
    color: 0x78716c,
    roughness: 0.95,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.6,
    metalness: 0.4,
  });

  // Helper to add a wall with a physics collider
  const addWall = (
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material = bunkerWallMat
  ) => {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    mesh.updateWorldMatrix(true, false);
    const box = new THREE.Box3().setFromObject(mesh);
    colliders.push(box);
    return mesh;
  };

  // Helper to add floor/ceiling planes
  const addFloor = (
    width: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material = bunkerFloorMat
  ) => {
    const geo = new THREE.PlaneGeometry(width, depth);
    const mesh = new THREE.Mesh(geo, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };

  // Helper to add Barricade Windows with repairable wood planks
  let nextBarrierId = 100;
  const addBarricadeWindow = (
    x: number,
    y: number,
    z: number,
    rotation: number,
    width = 2.4,
    height = 2.4
  ): BarrierInstance => {
    const barrierGroup = new THREE.Group();
    barrierGroup.position.set(x, y, z);
    barrierGroup.rotation.y = rotation;

    // Window frame / concrete opening trim (Square 2.4m x 2.4m casing)
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.22, height, 0.35), frameMat);
    postL.position.set(-width / 2, height / 2, 0);
    barrierGroup.add(postL);

    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.22, height, 0.35), frameMat);
    postR.position.set(width / 2, height / 2, 0);
    barrierGroup.add(postR);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.22, 0.45), frameMat);
    sill.position.set(0, 0.1, 0);
    barrierGroup.add(sill);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.22, 0.45), frameMat);
    lintel.position.set(0, height - 0.1, 0);
    barrierGroup.add(lintel);

    // Iron cross mullion grid for authentic vintage window aesthetic
    //const vertBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, height, 0.06), frameMat);
    //vertBar.position.set(0, height / 2, 0);
    //const horizBar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, 0.06), frameMat);
    //horizBar.position.set(0, height / 2, 0);
    //barrierGroup.add(vertBar, horizBar);

    // 6 Wooden Planks evenly spaced across the square opening
    const plankMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const plankGeo = new THREE.BoxGeometry(width - 0.1, 0.3, 0.08);
      const plank = new THREE.Mesh(plankGeo, woodPlankMat);
      plank.position.set(
        (Math.random() - 0.5) * 0.08,
        0.3 + i * 0.34 + (Math.random() - 0.5) * 0.03,
        (Math.random() - 0.5) * 0.05
      );
      plank.rotation.z = (Math.random() - 0.5) * 0.06;
      plank.castShadow = true;
      plank.receiveShadow = true;
      barrierGroup.add(plank);
      plankMeshes.push(plank);
    }

    scene.add(barrierGroup);

    // Barrier invisible collider (blocks player, zombies must tear down planks)
    barrierGroup.updateWorldMatrix(true, false);
    const barrierBox = new THREE.Box3().setFromObject(barrierGroup);
    (barrierBox as any).isBarrier = true;
    colliders.push(barrierBox);

    const barrierInstance: BarrierInstance = {
      id: nextBarrierId++,
      position: { x, y, z },
      rotation,
      planks: 6,
      maxPlanks: 6,
      mesh: barrierGroup,
      plankMeshes,
      width,
      height,
    };
    barriers.push(barrierInstance);
    return barrierInstance;
  };

  // Helper to add Wall Buy Chalk Outlines
  const addWallBuy = (
    id: number,
    weaponId: keyof typeof WEAPONS_CATALOG,
    x: number,
    y: number,
    z: number,
    rotation: number
  ) => {
    const weapon = WEAPONS_CATALOG[weaponId];
    const chalkGroup = new THREE.Group();
    chalkGroup.position.set(x, y, z);
    chalkGroup.rotation.y = rotation;

    const chalkTex = createChalkTexture(weapon);
    const chalkGeo = new THREE.PlaneGeometry(2.8, 1.4);
    const chalkMat = new THREE.MeshBasicMaterial({
      map: chalkTex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const chalkMesh = new THREE.Mesh(chalkGeo, chalkMat);
    chalkMesh.position.set(0, 0, 0.035);
    chalkGroup.add(chalkMesh);

    // Subtle chalk dust luminescence glow
    const chalkLight = new THREE.PointLight(0xbae6fd, 0.45, 3.2);
    chalkLight.position.set(0, 0, 0.35);
    chalkGroup.add(chalkLight);

    scene.add(chalkGroup);

    wallBuys.push({
      id,
      weaponId: weapon.id,
      position: { x, y, z },
      rotation,
      chalkMesh: chalkGroup,
      cost: weapon.cost,
      ammoCost: weapon.ammoCost,
    });
  };

  // ==========================================
  // 2. Airfield Exterior Terrain & Atmosphere
  // ==========================================
  // Vast misty exterior terrain plane
  addFloor(160, 160, 10, -0.05, 0, outsideMudMat);

  // Concrete Bunker Foundation Slab
  addFloor(48, 28, 10, 0, 0, bunkerFloorMat);

  // Anti-Tank Czech Hedgehogs in the Airfield
  const createCzechHedgehog = (hx: number, hz: number) => {
    const hGroup = new THREE.Group();
    hGroup.position.set(hx, 0.7, hz);
    for (let a = 0; a < 3; a++) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, 0.18), steelMat);
      beam.rotation.set(a === 0 ? 0.6 : 0, a === 1 ? 0.6 : 0, a === 2 ? 0.6 : 0.6);
      hGroup.add(beam);
    }
    scene.add(hGroup);
  };
  createCzechHedgehog(-18, -18);
  createCzechHedgehog(-18, 18);
  createCzechHedgehog(38, -18);
  createCzechHedgehog(38, 18);
  createCzechHedgehog(20, -22);

  // Barbed Wire Posts
  const createBarbedWireFence = (fx1: number, fz1: number, fx2: number, fz2: number) => {
    const dist = Math.hypot(fx2 - fx1, fz2 - fz1);
    const count = Math.floor(dist / 4);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const px = fx1 + (fx2 - fx1) * t;
      const pz = fz1 + (fz2 - fz1) * t;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8), woodPlankMat);
      post.position.set(px, 0.9, pz);
      scene.add(post);
    }
  };
  createBarbedWireFence(-22, -22, -22, 22);
  createBarbedWireFence(-22, -22, 42, -22);
  createBarbedWireFence(-22, 22, 42, 22);
  createBarbedWireFence(42, -22, 42, 22);

  // Crashed Bomber Aircraft Fuselage in distance
  const crashGroup = new THREE.Group();
  crashGroup.position.set(-28, 1.2, 0);
  crashGroup.rotation.y = Math.PI / 4;
  crashGroup.rotation.z = 0.15;
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 12, 12), steelMat);
  fuselage.rotation.x = Math.PI / 2;
  crashGroup.add(fuselage);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 2.5), steelMat);
  wing.position.set(2, 0.2, 0);
  crashGroup.add(wing);
  scene.add(crashGroup);

  // Searchlight Tower in the foggy airfield
  const towerGroup = new THREE.Group();
  towerGroup.position.set(38, 0, -28);
  for (let i = 0; i < 4; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9), steelMat);
    leg.position.set((i % 2 === 0 ? -1 : 1) * 1.4, 4.5, (i < 2 ? -1 : 1) * 1.4);
    towerGroup.add(leg);
  }
  const towerPlatform = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 3.6), steelMat);
  towerPlatform.position.set(0, 9, 0);
  towerGroup.add(towerPlatform);

  // Searchlight Cone Beam
  const searchlight = new THREE.SpotLight(0xe0f2fe, 4.5, 45, Math.PI / 6, 0.4);
  searchlight.position.set(0, 9.5, 0);
  searchlight.target.position.set(-20, 0, 0);
  towerGroup.add(searchlight);
  towerGroup.add(searchlight.target);
  scene.add(towerGroup);

  // ==========================================
  // 3. Ground Floor: SPAWN ROOM (BUNKER MAIN)
  // Bounds: X [-12, 10], Z [-12, 12], Height: 4.5m
  // ==========================================
  // North Exterior Wall (Z = -12) with Square Barricade Window
  addWall(10.8, 4.5, 0.6, -6.6, 2.25, -12);
  addWall(8.8, 4.5, 0.6, 5.6, 2.25, -12);
  addWall(2.8, 1.05, 0.6, 0, 0.525, -12); // Window sill
  addWall(2.8, 1.05, 0.6, 0, 3.975, -12); // Window lintel
  const barrierSpawnNorth = addBarricadeWindow(0, 1.05, -12, 0, 2.4, 2.4);

  // South Exterior Wall (Z = 12) with Square Barricade Window
  addWall(10.8, 4.5, 0.6, -6.6, 2.25, 12);
  addWall(8.8, 4.5, 0.6, 5.6, 2.25, 12);
  addWall(2.8, 1.05, 0.6, 0, 0.525, 12);
  addWall(2.8, 1.05, 0.6, 0, 3.975, 12);
  const barrierSpawnSouth = addBarricadeWindow(0, 1.05, 12, Math.PI, 2.4, 2.4);

  // West Exterior Wall (X = -12) with Square Barricade Window
  addWall(0.6, 4.5, 10.8, -12, 2.25, -6.6);
  addWall(0.6, 4.5, 10.8, -12, 2.25, 6.6);
  addWall(0.6, 1.05, 2.8, -12, 0.525, 0);
  addWall(0.6, 1.05, 2.8, -12, 3.975, 0);
  const barrierSpawnWest = addBarricadeWindow(-12, 1.05, 0, Math.PI / 2, 2.4, 2.4);

  // Central Support Pillars in Spawn Room
  const pillar1 = addWall(1.4, 4.5, 1.4, -4, 2.10, -3, bunkerWallMat);
  const pillar2 = addWall(1.4, 4.5, 1.4, -4, 2.10, 3, bunkerWallMat);

  // Sandbag fortifications around pillar 1
  for (let s = 0; s < 3; s++) {
    const sb = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 0.6), sandbagMat);
    sb.position.set(-4, 0.18 + s * 0.35, -1.8);
    scene.add(sb);
  }

  // Wooden Ammo Crates in Spawn Room
  const crateGeo = new THREE.BoxGeometry(1.2, 1.0, 1.2);
  const crate1 = new THREE.Mesh(crateGeo, woodPlankMat);
  crate1.position.set(-9.5, 0.5, 9.5);
  scene.add(crate1);
  const crate2 = new THREE.Mesh(crateGeo, woodPlankMat);
  crate2.position.set(-9.5, 0.5, 8.0);
  scene.add(crate2);
  const crate3 = new THREE.Mesh(crateGeo, woodPlankMat);
  crate3.position.set(-9.5, 1.45, 8.7);
  scene.add(crate3);

  // Dividing Wall between Spawn Room & Help Room (X = 10)
  addWall(0.6, 4.5, 10, 10, 2.10, -7);
  addWall(0.6, 4.5, 10, 10, 2.10, 7);
  addWall(0.6, 1.3, 4, 10, 3.85, 0); // Arch above door

  // Door 101: "HELP ROOM DOOR" (Cost: 1000 PTS)
  const helpDoorGroup = new THREE.Group();
  const helpDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 3.2, 4.8),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.35 })
  );
  helpDoorMesh.position.set(10, 1.6, 0);
  helpDoorGroup.add(helpDoorMesh);

  // Barred door window
  const barMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.8, 1.2), steelMat);
  barMesh.position.set(10, 2.2, 0);
  helpDoorGroup.add(barMesh);
  scene.add(helpDoorGroup);

  const door101Collider = new THREE.Box3(new THREE.Vector3(9.6, 0, -1.9), new THREE.Vector3(10.4, 4.5, 1.9));
  colliders.push(door101Collider);

  doors.push({
    id: 101,
    name: 'HELP ROOM DOOR',
    cost: 1000,
    isUnlocked: false,
    mesh: helpDoorGroup,
    boundingBox: { minX: 9.6, maxX: 10.4, minZ: -1.9, maxZ: 1.9, minY: 0, maxY: 4.5 },
    openOffset: { x: 0, y: 0, z: 7.0 },
    collider: door101Collider,
  });

  // Spawn Room Wall Buys
  addWallBuy(101, 'm14', -11.6, 2.0, -6, Math.PI / 2); // M14 on West Wall
  addWallBuy(102, 'olympia', -6, 2.0, -11.6, 0); // Olympia on North Wall

  // ==========================================
  // 4. Ground Floor: HELP ROOM (MYSTERY BOX & PERKS)
  // Bounds: X [10, 32], Z [-12, 12], Height: 4.5m
  // ==========================================
  // North Exterior Wall (Z = -12) with Square Barricade Window
  addWall(10.8, 4.5, 0.6, 15.4, 2.25, -12);
  addWall(8.8, 4.5, 0.6, 27.6, 2.25, -12);
  addWall(2.8, 1.05, 0.6, 22, 0.525, -12); // Window sill
  addWall(2.8, 1.05, 0.6, 22, 3.975, -12); // Window lintel
  const barrierHelpNorth = addBarricadeWindow(22, 1.05, -12, 0, 2.4, 2.4);

  // South Exterior Wall (Z = 12)
  addWall(22, 4.5, 0.6, 21, 2.25, 12);

  // East Exterior Wall (X = 32) with Square Barricade Window & Iconic HELP Graffiti
  addWall(0.6, 4.5, 10.8, 32, 2.25, -6.6);
  addWall(0.6, 4.5, 10.8, 32, 2.25, 6.6);
  addWall(0.6, 1.05, 2.8, 32, 0.525, 0); // Window sill
  addWall(0.6, 1.05, 2.8, 32, 3.975, 0); // Window lintel
  const barrierHelpEast = addBarricadeWindow(32, 1.05, 0, -Math.PI / 2, 2.4, 2.4);

  // Iconic "HELP" Graffiti Sign on East Wall beside Mystery Box
  const helpTex = createHelpSignTexture();
  const helpSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 2.4),
    new THREE.MeshBasicMaterial({
      map: helpTex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    })
  );
  helpSignMesh.position.set(31.6, 2.8, -4.5);
  helpSignMesh.rotation.y = -Math.PI / 2;
  scene.add(helpSignMesh);

  // Help Room Wall Buys
  addWallBuy(103, 'trenchgun', 21, 2.0, 11.6, Math.PI); // Trench Gun on South Wall
  addWallBuy(104, 'mp40', 15, 2.0, -11.6, 0); // MP40 on North Wall

  // ==========================================
  // 5. STAIRWAYS & DEBRIS TO 2ND FLOOR
  // ==========================================
  // Stairway 1 (Spawn Room Stairs to 2nd floor): X [-10, -5], Z [-11, -3]
  // Rendered visually; elevation physics smoothly handled by player floor ramp
  const spawnStairsGroup = new THREE.Group();
  const stepCount = 18;
  for (let s = 0; s < stepCount; s++) {
    const t = s / stepCount;
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 0.65), bunkerWallMat);
    step.position.set(-8.5, 0.18 + t * 4.2, -10.5 + t * 7.5);
    spawnStairsGroup.add(step);
  }
  scene.add(spawnStairsGroup);

  // Door 102: "CLEAR STAIRCASE DEBRIS" (Cost: 1000 PTS)
  const debris1Group = new THREE.Group();
  debris1Group.position.set(-8.5, 5.0, -3.2);

  const rubble1 = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 2.2, 1.4),
    new THREE.MeshStandardMaterial({ map: bunkerWallTex, roughness: 0.9 })
  );
  debris1Group.add(rubble1);

  const woodRebar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 0.25), woodPlankMat);
  woodRebar.rotation.z = 0.4;
  debris1Group.add(woodRebar);
  scene.add(debris1Group);

  const door102Collider = new THREE.Box3(new THREE.Vector3(-9.9, 2.0, -4.2), new THREE.Vector3(-7.1, 6.5, -2.2));
  colliders.push(door102Collider);

  doors.push({
    id: 102,
    name: 'STAIRCASE DEBRIS',
    cost: 1000,
    isUnlocked: false,
    mesh: debris1Group,
    boundingBox: { minX: -9.9, maxX: -7.1, minZ: -4.2, maxZ: -2.2, minY: 2.0, maxY: 6.5 },
    openOffset: { x: 0, y: -7.0, z: 0 },
    collider: door102Collider,
  });

  // Stairway 2 (Help Room Stairs to 2nd floor): X [23, 27], Z [4, 11]
  const helpStairsGroup = new THREE.Group();
  for (let s = 0; s < stepCount; s++) {
    const t = s / stepCount;
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 0.65), bunkerWallMat);
    step.position.set(25.5, 0.18 + t * 4.2, 10.5 - t * 7.5);
    helpStairsGroup.add(step);
  }
  scene.add(helpStairsGroup);

  // Door 103: "HELP ROOM STAIR DEBRIS" (Cost: 1000 PTS)
  const debris2Group = new THREE.Group();
  debris2Group.position.set(25.5, 5.0, 3.2);
  const rubble2 = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 2.2, 1.4),
    new THREE.MeshStandardMaterial({ map: bunkerWallTex, roughness: 0.9 })
  );
  debris2Group.add(rubble2);
  scene.add(debris2Group);

  const door103Collider = new THREE.Box3(new THREE.Vector3(24.1, 2.0, 2.2), new THREE.Vector3(26.9, 6.5, 4.2));
  colliders.push(door103Collider);

  doors.push({
    id: 103,
    name: 'HELP ROOM DEBRIS',
    cost: 1000,
    isUnlocked: false,
    mesh: debris2Group,
    boundingBox: { minX: 24.1, maxX: 26.9, minZ: 2.2, maxZ: 4.2, minY: 2.0, maxY: 6.5 },
    openOffset: { x: 0, y: -8.0, z: 0 },
    collider: door103Collider,
  });

  // ==========================================
  // 6. Upstairs (Floor 2: Pillbox & Balcony Overlook)
  // Floor Y = 4.5, Ceiling Y = 9.0
  // ==========================================
  // Roof / Ceiling
  addFloor(44, 24, 10, 9.0, 0, upperFloorMat);

  // Central Floor Overlook Cutout & Stairwell Openings
  // Floor sections precision-cut around the central overlook hole (X [0, 20], Z [-6, 6])
  // and both staircases (Spawn Stairs: X [-10, -7], Z [-12, -2.5] | Help Stairs: X [24, 27], Z [2.5, 12])

  // West Floor Area (Spawn side, with Spawn Staircase cutout)
  addFloor(2.0, 24.0, -11.0, 4.5, 0, upperFloorMat); // West outer strip (X: [-12, -10], Z: [-12, 12])
  addFloor(7.0, 24.0, -3.5, 4.5, 0, upperFloorMat);  // West inner strip (X: [-7, 0], Z: [-12, 12])
  addFloor(3.0, 16.5, -8.5, 4.5, 4.75, upperFloorMat); // West south floor (X: [-10, -7], Z: [-2.5, 12])
  // (Spawn stairwell opening remains unobstructed at X: [-10, -7], Z: [-12, -2.5])

  // East Floor Area (Help Room side, with Help Staircase cutout)
  addFloor(4.0, 24.0, 22.0, 4.5, 0, upperFloorMat);  // East inner strip (X: [20, 24], Z: [-12, 12])
  addFloor(5.0, 24.0, 29.5, 4.5, 0, upperFloorMat);  // East outer strip (X: [27, 32], Z: [-12, 12])
  addFloor(3.0, 16.5, 25.5, 4.5, -4.75, upperFloorMat); // East north floor (X: [24, 27], Z: [-12, 2.5])
  // (Help Room stairwell opening remains unobstructed at X: [24, 27], Z: [2.5, 12])

  // Center Catwalks (bridging West and East across Overlook hole)
  addFloor(20.0, 6.0, 10.0, 4.5, -9.0, upperFloorMat); // North catwalk (X: [0, 20], Z: [-12, -6])
  addFloor(20.0, 6.0, 10.0, 4.5, 9.0, upperFloorMat);  // South catwalk (X: [0, 20], Z: [6, 12])

  // Railings around the central floor hole and stairwells
  const createRailing = (rx: number, rz: number, rlen: number, isX: boolean) => {
    const rGroup = new THREE.Group();
    const railMat = steelMat;
    
    // Top handrail bar (Y = 5.5)
    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(isX ? rlen : 0.08, 0.08, isX ? 0.08 : rlen),
      railMat
    );
    topBar.position.set(rx, 5.5, rz);
    rGroup.add(topBar);

    // Intermediate horizontal safety bar (Y = 5.0)
    const midBar = new THREE.Mesh(
      new THREE.BoxGeometry(isX ? rlen : 0.06, 0.06, isX ? 0.06 : rlen),
      railMat
    );
    midBar.position.set(rx, 5.0, rz);
    rGroup.add(midBar);

    // Bottom kick rail (Y = 4.58)
    const botBar = new THREE.Mesh(
      new THREE.BoxGeometry(isX ? rlen : 0.06, 0.06, isX ? 0.06 : rlen),
      railMat
    );
    botBar.position.set(rx, 4.58, rz);
    rGroup.add(botBar);

    const posts = Math.max(2, Math.floor(rlen / 1.8));
    for (let p = 0; p <= posts; p++) {
      const t = p / posts;
      const px = isX ? rx - rlen / 2 + t * rlen : rx;
      const pz = isX ? rz : rz - rlen / 2 + t * rlen;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0), railMat);
      post.position.set(px, 5.0, pz);
      rGroup.add(post);
    }
    scene.add(rGroup);

    // Solid collision barrier preventing player and entity passage
    const thick = 0.3;
    const minX = isX ? rx - rlen / 2 : rx - thick / 2;
    const maxX = isX ? rx + rlen / 2 : rx + thick / 2;
    const minZ = isX ? rz - thick / 2 : rz - rlen / 2;
    const maxZ = isX ? rz + thick / 2 : rz + rlen / 2;
    const minY = 4.4;
    const maxY = 6.4;
    colliders.push(new THREE.Box3(new THREE.Vector3(minX, minY, minZ), new THREE.Vector3(maxX, maxY, maxZ)));
  };

  createRailing(10, -6, 20, true); // North overlook railing
  createRailing(10, 6, 20, true); // South overlook railing
  createRailing(0, 0, 12, false); // West overlook railing
  createRailing(20, 0, 12, false); // East overlook railing

  // Stairwell safety guardrails along the upper openings
  createRailing(-7.0, -7.25, 9.5, false); // Spawn stair inner rail (Z: -12 to -2.5)
  createRailing(-10.0, -7.25, 9.5, false); // Spawn stair outer rail (Z: -12 to -2.5)
  createRailing(24.0, 7.25, 9.5, false);  // Help Room stair inner rail (Z: 2.5 to 12)
  createRailing(27.0, 7.25, 9.5, false);  // Help Room stair outer rail (Z: 2.5 to 12)

  // Upstairs North Exterior Wall (Z = -12) with Square Pillbox Window
  addWall(20.8, 4.5, 0.6, -1.6, 6.75, -12);
  addWall(20.8, 4.5, 0.6, 21.6, 6.75, -12);
  addWall(2.8, 1.05, 0.6, 10, 5.025, -12); // Window sill
  addWall(2.8, 1.05, 0.6, 10, 8.475, -12); // Window lintel
  const barrierUpstairsNorth = addBarricadeWindow(10, 5.55, -12, 0, 2.4, 2.4);

  // Upstairs South Exterior Wall (Z = 12)
  addWall(44, 4.5, 0.6, 10, 6.75, 12);

  // Upstairs East Exterior Wall (X = 32) with Square Pillbox Window
  addWall(0.6, 4.5, 10.8, 32, 6.75, -6.6);
  addWall(0.6, 4.5, 10.8, 32, 6.75, 6.6);
  addWall(0.6, 1.05, 2.8, 32, 5.025, 0); // Window sill
  addWall(0.6, 1.05, 2.8, 32, 8.475, 0); // Window lintel
  const barrierUpstairsEast = addBarricadeWindow(32, 5.55, 0, -Math.PI / 2, 2.4, 2.4);

  // Upstairs West Exterior Wall (X = -12)
  addWall(0.6, 4.5, 24, -12, 6.75, 0);

  // Upstairs Wall Buys
  addWallBuy(105, 'stg44', 31.6, 6.5, -4, -Math.PI / 2); // STG-44 on East Wall
  addWallBuy(106, 'galil', 19, 6.5, -11.6, 0); // Galil on North Wall
  addWallBuy(107, 'trenchgun', 4, 6.5, 11.6, Math.PI); // Trench Gun on South Wall

  // ==========================================
  // 6b. Upstairs Floor 2 Dense Props, Fortifications, Radio Station & Tactical Clutter
  // ==========================================
  const militaryGreenMat = new THREE.MeshStandardMaterial({ color: 0x3f4d38, roughness: 0.7, metalness: 0.25 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.8 });
  const rustyMetalMat = new THREE.MeshStandardMaterial({ color: 0x582f1b, roughness: 0.85, metalness: 0.5 });
  const brassShellMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.85 });
  const canvasBedMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
  const blanketMat = new THREE.MeshStandardMaterial({ color: 0x2e3828, roughness: 0.95 });

  // --- A. Structural Reinforced Pillars & Overhead Ceiling Arches on Floor 2 ---
  // Pillar 1: West Pillbox support pillar (X: -4, Z: 5.5, Y: 4.5 to 9.0)
  addWall(1.2, 4.5, 1.2, -4.0, 6.75, 5.5, bunkerWallMat);
  // Steel collar plates on Pillar 1
  for (const h of [5.2, 7.8]) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.18, 1.28), steelMat);
    collar.position.set(-4.0, h, 5.5);
    scene.add(collar);
  }

  // Pillar 2: East Pillbox support pillar (X: 25, Z: -5.5, Y: 4.5 to 9.0)
  addWall(1.2, 4.5, 1.2, 25.0, 6.75, -5.5, bunkerWallMat);
  // Steel collar plates on Pillar 2
  for (const h of [5.2, 7.8]) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.18, 1.28), steelMat);
    collar.position.set(25.0, h, -5.5);
    scene.add(collar);
  }

  // Overhead Heavy Concrete Beams running along the ceiling (Y = 8.7)
  const beamWest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 24), bunkerWallMat);
  beamWest.position.set(-4.0, 8.7, 0);
  scene.add(beamWest);

  const beamEast = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 24), bunkerWallMat);
  beamEast.position.set(25.0, 8.7, 0);
  scene.add(beamEast);

  const beamNorth = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 0.6), bunkerWallMat);
  beamNorth.position.set(10.0, 8.7, -9.0);
  scene.add(beamNorth);

  const beamSouth = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 0.6), bunkerWallMat);
  beamSouth.position.set(10.0, 8.7, 9.0);
  scene.add(beamSouth);

  // --- B. Fortified Pillbox Sniper Nest (North Window X: 10, Z: -12) ---
  // Sandbag wings flanking the north window
  for (let s = 0; s < 3; s++) {
    // Left stack (X: 7.2)
    const sbL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, 0.7), sandbagMat);
    sbL.position.set(7.2, 4.5 + 0.18 + s * 0.35, -10.8);
    sbL.rotation.y = 0.15;
    scene.add(sbL);
    // Right stack (X: 12.8)
    const sbR = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, 0.7), sandbagMat);
    sbR.position.set(12.8, 4.5 + 0.18 + s * 0.35, -10.8);
    sbR.rotation.y = -0.15;
    scene.add(sbR);
  }
  // Low sniper step platform (ammo box) in front of window
  const sniperStep = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.28, 0.8), woodPlankMat);
  sniperStep.position.set(10.0, 4.64, -10.7);
  scene.add(sniperStep);

  // Sniper Rifle Bipod Swivel Mount on North Window Sill
  const bipodMount = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35), darkMetalMat);
  bipodMount.position.set(10.0, 5.75, -11.6);
  scene.add(bipodMount);

  // Scattered spent brass shell casings around the sniper perch
  for (let b = 0; b < 14; b++) {
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.08), brassShellMat);
    casing.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.2;
    casing.rotation.z = Math.random() * Math.PI * 2;
    casing.position.set(9.2 + Math.random() * 1.6, 4.52, -10.0 - Math.random() * 1.4);
    scene.add(casing);
  }

  // --- C. East Pillbox Barricade Fortification (East Window X: 32, Z: 0) ---
  // Sandbags guarding the east lookout slit
  for (let s = 0; s < 3; s++) {
    const sbE1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 2.0), sandbagMat);
    sbE1.position.set(29.8, 4.5 + 0.18 + s * 0.35, -2.6);
    scene.add(sbE1);

    const sbE2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 2.0), sandbagMat);
    sbE2.position.set(29.8, 4.5 + 0.18 + s * 0.35, 2.6);
    scene.add(sbE2);
  }
  // Heavy green metal ammo canister with brass ammo belt draped over
  const ammoCan = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.8), militaryGreenMat);
  ammoCan.position.set(30.2, 4.5 + 0.18, -1.8);
  scene.add(ammoCan);
  const ammoBelt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.9), brassShellMat);
  ammoBelt.position.set(30.2, 4.5 + 0.38, -1.5);
  scene.add(ammoBelt);

  // --- D. Tactical Command & Military Radio Communications Station ---
  // Positioned along the South Wall of Floor 2 East Deck (X: 28, Z: 10.6)
  const radioDeskGroup = new THREE.Group();
  radioDeskGroup.position.set(28.0, 4.5, 10.6);

  // Heavy Oak Command Desk Tabletop & Legs
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.2), woodPlankMat);
  deskTop.position.set(0, 0.85, 0);
  radioDeskGroup.add(deskTop);
  // 4 Table Legs
  for (const lx of [-1.05, 1.05]) {
    for (const lz of [-0.48, 0.48]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.1), woodPlankMat);
      leg.position.set(lx, 0.425, lz);
      radioDeskGroup.add(leg);
    }
  }

  // WWII Military Field Radio Transceiver Housing
  const radioBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.55, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x2d3748, metalness: 0.7, roughness: 0.4 })
  );
  radioBox.position.set(-0.55, 1.18, 0.1);
  radioDeskGroup.add(radioBox);

  // Glowing Green Oscilloscope / Frequency Dial
  const radioDialTex = createRadioDialTexture();
  const radioDialMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.22),
    new THREE.MeshBasicMaterial({ map: radioDialTex })
  );
  radioDialMesh.position.set(-0.55, 1.25, 0.36);
  radioDeskGroup.add(radioDialMesh);

  // Radio Knobs & Headphone bracket
  for (let k = 0; k < 3; k++) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04), brassShellMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(-0.8 + k * 0.12, 1.05, 0.37);
    radioDeskGroup.add(knob);
  }
  // Whip Antenna
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 1.6), steelMat);
  antenna.position.set(-0.9, 1.95, -0.05);
  antenna.rotation.z = -0.08;
  radioDeskGroup.add(antenna);

  // Morse Code Telegraph Key
  const morseBase = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.3), darkMetalMat);
  morseBase.position.set(0.15, 0.93, 0.2);
  const morseLever = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.22), brassShellMat);
  morseLever.position.set(0.15, 0.97, 0.18);
  radioDeskGroup.add(morseBase, morseLever);

  // Open Logbook on Table
  const logbook = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 0.32), canvasBedMat);
  logbook.position.set(0.65, 0.92, 0.1);
  logbook.rotation.y = -0.2;
  radioDeskGroup.add(logbook);

  // Green Gooseneck Desk Lamp
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03), brassShellMat);
  lampBase.position.set(0.95, 0.92, -0.3);
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45), brassShellMat);
  lampPole.position.set(0.95, 1.15, -0.3);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.3 })
  );
  lampShade.rotation.x = Math.PI / 3;
  lampShade.position.set(0.9, 1.35, -0.15);
  radioDeskGroup.add(lampBase, lampPole, lampShade);

  // Desk Light (Warm Amber)
  const deskLight = new THREE.PointLight(0xf59e0b, 1.6, 5);
  deskLight.position.set(0.9, 1.3, -0.1);
  radioDeskGroup.add(deskLight);

  // Field Stool
  const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05), woodPlankMat);
  stoolTop.position.set(0, 0.45, -0.7);
  for (const sl of [-0.15, 0.15]) {
    const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45), darkMetalMat);
    sLeg.position.set(sl, 0.225, -0.7);
    radioDeskGroup.add(sLeg);
  }
  radioDeskGroup.add(stoolTop);

  scene.add(radioDeskGroup);
  deskTop.updateWorldMatrix(true, false);
  colliders.push(new THREE.Box3().setFromObject(deskTop));

  // WWII Tactical Reconnaissance Operations Map on South Wall (behind the radio desk)
  const mapTex = createTacticalMapTexture();
  const mapPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.6),
    new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.9 })
  );
  mapPlane.position.set(28.0, 6.7, 11.66);
  mapPlane.rotation.y = Math.PI;
  scene.add(mapPlane);

  // --- E. Munitions Lockers, Stacked Crates & Fuel Drums on Floor 2 ---
  // Large Fortress Crate Stack in South-West corner (X: -10.5, Z: 8.5)
  const crateCluster = [
    { x: -10.5, y: 5.0, z: 8.0, w: 1.1, h: 1.0, d: 1.1 },
    { x: -10.5, y: 5.0, z: 9.3, w: 1.1, h: 1.0, d: 1.1 },
    { x: -9.2, y: 5.0, z: 8.6, w: 1.1, h: 1.0, d: 1.1 },
    { x: -10.5, y: 6.0, z: 8.6, w: 1.1, h: 1.0, d: 1.1 }, // Stacked on top
  ];
  for (const c of crateCluster) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), woodPlankMat);
    cr.position.set(c.x, c.y, c.z);
    cr.castShadow = true;
    cr.receiveShadow = true;
    scene.add(cr);
    cr.updateWorldMatrix(true, false);
    colliders.push(new THREE.Box3().setFromObject(cr));
  }

  // Heavy Steel Munitions Locker against West Wall (X: -11.6, Z: 6.0)
  const lockerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 2.4, 1.4),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.35 })
  );
  lockerMesh.position.set(-11.6, 5.7, 6.0);
  scene.add(lockerMesh);
  lockerMesh.updateWorldMatrix(true, false);
  colliders.push(new THREE.Box3().setFromObject(lockerMesh));

  // Supply Crate & Jerry Can in North Catwalk corner (X: 4.0, Z: -10.8)
  const catCrate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 1.0), woodPlankMat);
  catCrate.position.set(4.0, 4.95, -10.8);
  scene.add(catCrate);
  catCrate.updateWorldMatrix(true, false);
  colliders.push(new THREE.Box3().setFromObject(catCrate));

  // Open wooden ammo crate on North Catwalk with visible artillery shells (X: 16.5, Z: -10.8)
  const openAmmoBox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 0.7), woodPlankMat);
  openAmmoBox.position.set(16.5, 4.72, -10.8);
  scene.add(openAmmoBox);
  for (let sh = 0; sh < 4; sh++) {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5), brassShellMat);
    shell.rotation.z = Math.PI / 2;
    shell.position.set(16.1 + sh * 0.25, 4.9, -10.8);
    scene.add(shell);
  }

  // Oil & Fuel Drums in East Upper Corner (X: 22.0, Z: -10.5)
  const barrelGeo = new THREE.CylinderGeometry(0.38, 0.38, 1.05, 14);
  const drum1 = new THREE.Mesh(barrelGeo, rustyMetalMat);
  drum1.position.set(21.8, 5.02, -10.6);
  scene.add(drum1);
  const drum2 = new THREE.Mesh(barrelGeo, militaryGreenMat);
  drum2.position.set(22.8, 5.02, -10.6);
  scene.add(drum2);
  // Tipped over drum on its side
  const drum3 = new THREE.Mesh(barrelGeo, darkMetalMat);
  drum3.position.set(22.2, 4.88, -9.6);
  drum3.rotation.z = Math.PI / 2;
  drum3.rotation.y = 0.3;
  scene.add(drum3);

  // Dark oil grime puddle decal on floor under tipped barrel
  const puddle = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.2),
    new THREE.MeshStandardMaterial({
      color: 0x09090b,
      roughness: 0.1,
      metalness: 0.3,
      transparent: true,
      opacity: 0.85,
    })
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(22.2, 4.51, -9.4);
  scene.add(puddle);

  // --- F. WWII Canvas Field Cot & First Aid Station (West Alcove X: -10.5, Z: 2.2) ---
  const cotGroup = new THREE.Group();
  cotGroup.position.set(-10.5, 4.5, 2.2);

  // Cot Canvas Mat & Wooden Rails
  const cotBed = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 2.0), canvasBedMat);
  cotBed.position.set(0, 0.45, 0);
  cotGroup.add(cotBed);
  // Folded Wool Blanket on cot
  const cotBlanket = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.9), blanketMat);
  cotBlanket.position.set(0, 0.52, -0.45);
  cotGroup.add(cotBlanket);
  // Pillow
  const cotPillow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, 0.38), canvasBedMat);
  cotPillow.position.set(0, 0.52, 0.7);
  cotGroup.add(cotPillow);
  // X-legs for Cot
  for (const lz of [-0.85, 0, 0.85]) {
    const xLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.04), darkMetalMat);
    xLeg1.position.set(-0.4, 0.22, lz);
    const xLeg2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.04), darkMetalMat);
    xLeg2.position.set(0.4, 0.22, lz);
    cotGroup.add(xLeg1, xLeg2);
  }
  scene.add(cotGroup);
  cotBed.updateWorldMatrix(true, false);
  colliders.push(new THREE.Box3().setFromObject(cotBed));

  // First Aid Medicine Cabinet on West Wall (X: -11.66, Z: 2.2)
  const firstAidTex = createFirstAidTexture();
  const firstAidBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.8, 0.8),
    new THREE.MeshStandardMaterial({ map: firstAidTex, roughness: 0.4, metalness: 0.3 })
  );
  firstAidBox.position.set(-11.6, 6.5, 2.2);
  scene.add(firstAidBox);

  // --- G. Industrial Caged Ceiling Lamps, Conduits & Hanging Cables on Floor 2 ---
  const createCagedCeilingLamp = (lx: number, lz: number, lightColor: number, intensity: number) => {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(lx, 9.0, lz);

    // Cable hanging from ceiling
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2), darkMetalMat);
    cable.position.set(0, -0.6, 0);
    lampGroup.add(cable);

    // Conical Metal Fixture Shade
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.25, 12, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 })
    );
    shade.position.set(0, -1.2, 0);
    lampGroup.add(shade);

    // Glowing Filament Bulb
    const bulbMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 8),
      new THREE.MeshStandardMaterial({ color: lightColor, emissive: lightColor, emissiveIntensity: 2.5 })
    );
    bulbMesh.position.set(0, -1.3, 0);
    lampGroup.add(bulbMesh);

    // Protective Wire Cage
    const cage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.3, 8, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x64748b, wireframe: true })
    );
    cage.position.set(0, -1.35, 0);
    lampGroup.add(cage);

    // Point light source
    const ptLight = new THREE.PointLight(lightColor, intensity, 14);
    ptLight.position.set(0, -1.35, 0);
    ptLight.castShadow = true;
    lampGroup.add(ptLight);

    scene.add(lampGroup);
  };

  createCagedCeilingLamp(-6.0, 0, 0xfef08a, 1.8); // West room warm lamp
  createCagedCeilingLamp(10.0, -9.0, 0x93c5fd, 1.7); // North catwalk moonlight lamp
  createCagedCeilingLamp(10.0, 9.0, 0xfef08a, 1.7);  // South catwalk warm lamp
  createCagedCeilingLamp(26.0, 0, 0xfde047, 1.8);  // East room yellow lamp

  // Overhead Industrial Electrical Conduit Pipes along Ceiling Perimeters
  const conduitMat = steelMat;
  const conduitWest = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 24), conduitMat);
  conduitWest.rotation.x = Math.PI / 2;
  conduitWest.position.set(-11.7, 8.85, 0);
  scene.add(conduitWest);

  const conduitEast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 24), conduitMat);
  conduitEast.rotation.x = Math.PI / 2;
  conduitEast.position.set(31.7, 8.85, 0);
  scene.add(conduitEast);

  // Electrical Junction Box with red blinking LED on wall
  const jBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.4, 0.3), darkMetalMat);
  jBox.position.set(-11.7, 7.8, -5.0);
  const jLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 2.0 })
  );
  jLed.position.set(0.1, 0.1, 0);
  jBox.add(jLed);
  scene.add(jBox);

  // --- H. Fallen Bomb Rubble & Exposed Concrete Rebar on Floor 2 ---
  // Jagged broken concrete blocks near the overlook ledge
  const rubbleMat = new THREE.MeshStandardMaterial({ map: bunkerWallTex, roughness: 0.95 });
  const rubbleBlock1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 0.6), rubbleMat);
  rubbleBlock1.position.set(1.2, 4.65, -5.6);
  rubbleBlock1.rotation.y = 0.4;
  rubbleBlock1.rotation.z = 0.1;
  scene.add(rubbleBlock1);

  const rubbleBlock2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.7), rubbleMat);
  rubbleBlock2.position.set(18.8, 4.68, 5.6);
  rubbleBlock2.rotation.y = -0.35;
  scene.add(rubbleBlock2);

  // Twisted rusty rebar wires sticking out of broken concrete edges
  for (let r = 0; r < 4; r++) {
    const rebar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5), rustyMetalMat);
    rebar.position.set(0.8 + r * 0.25, 4.75, -5.9);
    rebar.rotation.x = -Math.PI / 4 + (Math.random() - 0.5) * 0.3;
    rebar.rotation.z = (Math.random() - 0.5) * 0.4;
    scene.add(rebar);
  }

  // ==========================================
  // 7. MYSTERY BOX (Help Room Location)
  // Positioned right under the "HELP" sign!
  // ==========================================
  const boxGroup = new THREE.Group();
  boxGroup.position.set(29, 0, 0);
  boxGroup.rotation.y = -Math.PI / 2;

  // Chest Base
  const chestBaseGeo = new THREE.BoxGeometry(2.2, 0.9, 1.2);
  const chestMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.6 });
  const chestBase = new THREE.Mesh(chestBaseGeo, chestMat);
  chestBase.position.y = 0.45;
  boxGroup.add(chestBase);

  // Chest Lid (Rotatable Pivot hinged at back top edge)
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
  lidMesh.position.set(0, 0.11, 0.6);
  lidPivot.add(lidMesh);
  boxGroup.add(lidPivot);

  // Sky Beam (Mystical Light Column pointing up to ceiling/sky)
  const beamGeo = new THREE.CylinderGeometry(0.3, 0.8, 40, 16);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.35,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0, 20, 0);
  boxGroup.add(beamMesh);

  // Glowing PointLight inside chest
  const boxLight = new THREE.PointLight(0xfbbf24, 0, 6);
  boxLight.position.set(0, 0.8, 0);
  boxGroup.add(boxLight);

  scene.add(boxGroup);
  chestBase.updateWorldMatrix(true, false);
  colliders.push(new THREE.Box3().setFromObject(chestBase));

  const mysteryBox: MysteryBoxInstance = {
    position: { x: 29, y: 0, z: 0 },
    rotation: -Math.PI / 2,
    mesh: boxGroup,
    lidMesh: lidPivot,
    beamMesh,
    boxLight,
    isOpen: false,
    isSpinning: false,
    spinTimer: 0,
    readyToTake: false,
    cost: 950,
    activeLocationIndex: 0,
    weaponRotation: 0,
    weaponElevation: 0.5,
    cycleTimer: 0,
    cooldownTimer: 0,
  };

  // ==========================================
  // 8. POWER SWITCH (Help Room South Wall)
  // ==========================================
  const powerGroup = new THREE.Group();
  powerGroup.position.set(18, 1.8, 11.6);
  powerGroup.rotation.y = Math.PI;

  const switchBackBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 3.2, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.5 })
  );
  powerGroup.add(switchBackBox);

  const leverGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.7);
  const leverMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.6, roughness: 0.4 });
  const leverMesh = new THREE.Mesh(leverGeo, leverMat);
  leverMesh.position.set(0, 0.15, 0.38);
  leverMesh.rotation.z = Math.PI / 4;
  powerGroup.add(leverMesh);

  const statusLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 1.5 })
  );
  statusLight.name = 'powerStatusLight';
  statusLight.position.set(0.3, 0.4, 0.28);
  powerGroup.add(statusLight);

  scene.add(powerGroup);

  const powerSwitch = {
    mesh: powerGroup,
    leverMesh,
    isOn: false,
    position: new THREE.Vector3(18, 1.8, 11.6),
  };
  

  // ==========================================
  // 9. PERK-A-COLA VENDING MACHINES
  // ==========================================
  const createPerkMachine = (id: keyof typeof PERKS_CATALOG, x: number, y: number, z: number, rotation: number) => {
    const perk = PERKS_CATALOG[id];
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotation;

    const bodyGeo = new THREE.BoxGeometry(1.4, 2.8, 1.2);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: perk.color,
      roughness: 0.3,
      metalness: 0.6,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.4;
    group.add(body);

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

    const light = new THREE.PointLight(perk.color, 1.8, 6);
    light.position.set(0, 2.4, 1.0);
    group.add(light);

    scene.add(group);
    body.updateWorldMatrix(true, false);
    colliders.push(new THREE.Box3().setFromObject(body));

    perkMachines.push({
      id: perk.id,
      position: { x, y, z },
      rotation,
      mesh: group,
      lightMesh: sign,
    });
  };

  // Place Perks in authentic Nacht der Untoten bunker locations
  createPerkMachine('quickrevive', 5, 0, -11.2, 0); // Quick Revive in Spawn Room
  createPerkMachine('juggernog', 13, 0, -11.4, 0); // Juggernog in Help Room
  createPerkMachine('speedcola', 28, 0, 11.4, Math.PI); // Speed Cola in Help Room
  createPerkMachine('doubletap', 13, 0, 11.4, Math.PI); // Double Tap in Help Room
  createPerkMachine('staminup', -9, 4.5, 11.4, Math.PI); // Stamin-Up Upstairs
  createPerkMachine('phdflopper', 20, 4.5, 11.4, Math.PI); // PhD Flopper Upstairs

  // ==========================================
  // 10. PACK-A-PUNCH MACHINE (Fortified Upstairs Alcove)
  // ==========================================
  const papGroup = new THREE.Group();
  papGroup.position.set(5, 4.5, -5);
  papGroup.rotation.y = Math.PI / 4;

  const papBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 2.6, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.25 })
  );
  papBase.position.y = 1.3;
  papGroup.add(papBase);

  const archMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.4, 1.7),
    new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.85, roughness: 0.3 })
  );
  archMesh.position.set(0, 2.7, 0);
  papGroup.add(archMesh);

  // PaP Sign
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const sCtx = signCanvas.getContext('2d')!;
  sCtx.fillStyle = '#0f172a';
  sCtx.fillRect(0, 0, 512, 128);
  sCtx.font = 'bold 42px sans-serif';
  sCtx.fillStyle = '#38bdf8';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.fillText('PACK-A-PUNCH', 256, 64);
  const signTex = new THREE.CanvasTexture(signCanvas);
  const signPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.55),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signPlane.position.set(0, 2.8, 0.86);
  papGroup.add(signPlane);

  const coreMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 2.0 })
  );
  coreMesh.position.set(0, 1.6, 0.4);
  papGroup.add(coreMesh);

  const cradleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.14, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.85 })
  );
  cradleMesh.position.set(0, 1.2, 0.7);
  papGroup.add(cradleMesh);

  const papLight = new THREE.PointLight(0x38bdf8, 2.2, 9);
  papLight.position.set(0, 1.8, 1.1);
  papGroup.add(papLight);

  scene.add(papGroup);
  papBase.updateWorldMatrix(true, false);
  colliders.push(new THREE.Box3().setFromObject(papBase));

  const packAPunch: PackAPunchInstance = {
    mesh: papGroup,
    position: new THREE.Vector3(-9, 4.5, -9),
    isPowered: false,
    isProcessing: false,
    processTimer: 0,
    readyToTake: false,
    takeTimer: 0,
    gears: [],
    coreMesh,
    cradleMesh,
    papLight,
  };

  // ==========================================
  // 11. ELECTRIC TRAP (Dummy / None needed on classic Nacht, but structured)
  // ==========================================
  const electricTrap = {
    mesh: new THREE.Group(),
    switchMesh: new THREE.Mesh(),
    isActive: false,
    timer: 0,
    boundingBox: new THREE.Box3(new THREE.Vector3(-999, 0, -999), new THREE.Vector3(-998, 0, -998)),
  };

  // ==========================================
  // 12. AMBIENT & BUNKER LIGHTS
  // ==========================================
  const ambientLight = new THREE.AmbientLight(0x0f172a, 1.3);
  scene.add(ambientLight);

  const moonLight = new THREE.DirectionalLight(0x60a5fa, 1.2);
  moonLight.position.set(15, 35, 15);
  moonLight.castShadow = true;
  scene.add(moonLight);

  // Spawn Room Hanging Yellow Bulb
  const spawnBulb = new THREE.PointLight(0xfef08a, 1.8, 14);
  spawnBulb.position.set(-1, 3.8, 0);
  spawnBulb.castShadow = true;
  scene.add(spawnBulb);

  // Help Room Glowing Bulb
  const helpBulb = new THREE.PointLight(0xfde047, 1.8, 15);
  helpBulb.position.set(21, 3.8, 0);
  helpBulb.castShadow = true;
  scene.add(helpBulb);

  // Upstairs Pillbox Blue Moonlight
  const upstairsLight = new THREE.PointLight(0x93c5fd, 1.6, 16);
  upstairsLight.position.set(10, 8.2, 0);
  scene.add(upstairsLight);

  // ==========================================
  // 13. ZOMBIE SPAWN POINTS (Outside Windows & Airfield)
  // ==========================================
  spawnPoints.push(
    new THREE.Vector3(0, 0, -18), // Outside Spawn North window
    new THREE.Vector3(0, 0, 18), // Outside Spawn South window
    new THREE.Vector3(-18, 0, 0), // Outside Spawn West window
    new THREE.Vector3(22, 0, -18), // Outside Help North window
    new THREE.Vector3(38, 0, 0), // Outside Help East window
    new THREE.Vector3(10, 4.5, -18) // Outside Upstairs North slit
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
