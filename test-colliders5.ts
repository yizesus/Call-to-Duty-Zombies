import * as THREE from 'three';
const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
body.position.set(100, 0, 100);
console.log(new THREE.Box3().setFromObject(body).min.x);
