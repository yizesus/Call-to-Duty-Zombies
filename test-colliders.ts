import * as THREE from 'three';
global.document = {
  createElement: () => ({
    getContext: () => ({
      fillRect: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      stroke: () => {},
      fillText: () => {},
      strokeRect: () => {}
    })
  })
} as any;
import { buildZombiesMap } from './src/game/mapBuilder.ts';

const scene = new THREE.Scene();
const mapData = buildZombiesMap(scene);

const px = 0;
const py = 1.8;
const pz = 0;

const playerRadius = 0.4;
const playerFeetY = 0;
const playerHeadY = 2.1;

let found = false;
for (let i = 0; i < mapData.colliders.length; i++) {
  const box = mapData.colliders[i];
  if (playerFeetY <= box.max.y && playerHeadY >= box.min.y) {
    if (px + playerRadius > box.min.x && px - playerRadius < box.max.x &&
        pz + playerRadius > box.min.z && pz - playerRadius < box.max.z) {
      console.log("COLLISION AT START WITH BOX", i, box);
      found = true;
    }
  }
}
if (!found) console.log("No collisions!");
