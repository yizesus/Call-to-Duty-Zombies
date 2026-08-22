import * as THREE from 'three';
global.document = {
  createElement: () => ({
    getContext: () => ({ fillRect: () => {}, beginPath: () => {}, moveTo: () => {}, lineTo: () => {}, stroke: () => {}, fillText: () => {}, strokeRect: () => {} })
  })
} as any;
import { buildZombiesMap } from './src/game/mapBuilder.ts';

const scene = new THREE.Scene();
const mapData = buildZombiesMap(scene);
console.log("FINAL check: colliders size:", mapData.colliders.length);
