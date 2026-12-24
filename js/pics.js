// Small pictures of buildings and soldiers for the menus, made from the real 3D models.
import * as THREE from 'three';
import { buildingGeometry, unitGeometry } from './models.js';
import { worker } from './units.js';

const S = 168, done = new Map(); let r = null, scene, cam, matV, matT;
function setup() {
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setSize(S, S, false); r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor(0, 0);
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 0.05, 50); scene.add(new THREE.HemisphereLight(0xfff6e6, 0x9a8a68, 1.7));
  const sun = new THREE.DirectionalLight(0xffefd0, 2.1); sun.position.set(-4, 7, 5); scene.add(sun);
  matV = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }); matT = matV.clone();
}
// picture address, or '' when it cannot be made
export function pic(kingdom, type, age, color, unit = false) {
  const key = [kingdom, type, age, unit ? color : ''].join(); if (done.has(key)) return done.get(key); let url = '';
  try {
    if (!r) setup(); const g = new THREE.Group(), own = [];
    if (unit) { const m = type === 'rakyat' ? worker(kingdom, age) : unitGeometry(kingdom, type, age); matT.color.set(color); g.add(new THREE.Mesh(m.tint, matT), new THREE.Mesh(m.fixed, matV)); }
    else { const geo = buildingGeometry(kingdom, type === 'kubu' ? 'kubuarm' : type, age); own.push(geo); g.add(new THREE.Mesh(geo, matV)); }
    const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), dir = new THREE.Vector3(unit ? 0.75 : 0.62, unit ? 0.42 : 0.6, 1).normalize();
    // move the camera so that all corners just fit
    const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize(), up = new THREE.Vector3().crossVectors(dir, side), t = Math.tan(13 * Math.PI / 180) * 0.97; let d = 0.1;
    for (let i = 0; i < 8; i++) { const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c); d = Math.max(d, p.dot(dir) + Math.max(Math.abs(p.dot(side)), Math.abs(p.dot(up))) / t); }
    cam.position.copy(c).addScaledVector(dir, d * 0.93); cam.lookAt(c); scene.add(g); r.render(scene, cam); url = r.domElement.toDataURL(); scene.remove(g); for (const x of own) x.dispose();
  } catch (e) { console.warn('no picture', type, e); }
  done.set(key, url); return url;
}
