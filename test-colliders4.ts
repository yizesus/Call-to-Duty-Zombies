import * as THREE from 'three';
const group = new THREE.Group();
group.position.set(100, 0, 100);
const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
group.add(body);
console.log(new THREE.Box3().setFromObject(group).min.x);
