// Low-poly models built from simple shapes. Every model is one merged geometry with vertex colours.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit } from './kit.js';
import { melakaBuilding } from './melaka.js';
import { siamBuilding } from './siam.js';
import { japanBuilding } from './japan.js';
import { empireBuilding } from './empire.js';
import { steamBuilding } from './steam.js';
import { suriaBuilding } from './suria.js';
import { wardPost, borderPost } from './spirit.js';
import { folkHouse } from './house.js';
import { lairModel } from './lairs.js';
import { grandPalace, grandWonder } from './palace.js';

const C = (h) => new THREE.Color(h);
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();

class Builder {
  constructor() { this.parts = []; }
  add(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    tmpE.set(rx, ry, rz); tmpQ.setFromEuler(tmpE); tmpS.set(sx, sy, sz); tmpP.set(x, y, z);
    tmpM.compose(tmpP, tmpQ, tmpS); g.applyMatrix4(tmpM);
    const n = g.attributes.position.count; const col = new Float32Array(n * 3); const c = C(color);
    // tiny shade variation per face for a hand-painted look
    for (let i = 0; i < n; i++) { const f = 1 - ((i / 3 | 0) % 3) * 0.04; col[i * 3] = c.r * f; col[i * 3 + 1] = c.g * f; col[i * 3 + 2] = c.b * f; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    this.parts.push(g); return this;
  }
  box(color, x, y, z, w, h, d, ry = 0) { return this.add(G.box, color, x, y + h / 2, z, w, h, d, 0, ry, 0); }
  cyl(color, x, y, z, r, h, seg = 'cyl6') { return this.add(G[seg], color, x, y + h / 2, z, r, h, r); }
  cone(color, x, y, z, r, h, seg = 'cone6', ry = 0) { return this.add(G[seg], color, x, y + h / 2, z, r, h, r, 0, ry, 0); }
  ball(color, x, y, z, r, sy = 1) { return this.add(G.ball, color, x, y, z, r, r * sy, r); }
  // gable roof: ridge along x
  gable(color, x, y, z, len, depth, h, ry = 0) { return this.add(G.prism, color, x, y, z, len, h, depth, 0, ry, 0); }
  hip(color, x, y, z, w, h, ry = 0) { return this.add(G.pyr, color, x, y + h / 2, z, w, h, w, 0, Math.PI / 4 + ry, 0); }
  done() { if (!this.parts.length) return new THREE.BufferGeometry(); const g = mergeGeometries(this.parts, false); g.computeBoundingSphere(); return g; }
}

function prismGeo() { // triangle cross-section in y-z, length 1 along x, base at y=0, height 1, depth 1
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2); g.computeVertexNormals();
  return g;
}
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8), cyl4: new THREE.CylinderGeometry(1, 1, 1, 4),
  cone6: new THREE.ConeGeometry(1, 1, 6), cone4: new THREE.ConeGeometry(1, 1, 4), cone8: new THREE.ConeGeometry(1, 1, 8),
  pyr: new THREE.ConeGeometry(0.7072, 1, 4),
  ball: new THREE.IcosahedronGeometry(1, 0),
  prism: prismGeo(),
  disc: new THREE.CylinderGeometry(1, 1, 1, 12),
};

const EMPIRES = new Set(['majapahit', 'khmer', 'daiviet', 'ming', 'joseon', 'chola', 'mongol']);
export function buildingGeometry(k, type, age) {
  // palace and wonder stand on four tiles
  if (type === 'istana' || type === 'wonder') { const g = (type === 'istana' ? grandPalace : grandWonder)(k, age, t => { const q = oneTile(k, t, age); if (!q.boundingBox) q.computeBoundingBox(); return q; }); return g; }
  return oneTile(k, type, age);
}
export function oneTile(k, type, age) {
  if (type === 'mistik' || type.startsWith('l_')) { const g = type === 'mistik' ? folkHouse(k, age) : lairModel(type); g.computeBoundingBox(); return g; }
  if (type === 'pos') { const g = borderPost(k, age); g.computeBoundingBox(); return g; }
  if (type === 'tiang') { const g = wardPost(k, age); g.computeBoundingBox(); return g; }
  if (age === 2 && !(k === 'melaka' && type === 'wonder')) return steamBuilding(type, k);
  if (age === 3) return suriaBuilding(type, k);
  return k === 'ayutthaya' ? siamBuilding(type, age) : k === 'japan' ? japanBuilding(type, age) : EMPIRES.has(k) ? empireBuilding(k, type, age) : melakaBuilding(type, age);
}

export { unitModel as unitGeometry } from './units.js';

export function decoGeometry(kind) {
  if (kind === 'palm') { const k = new Kit(4); k.palm(-0.06, 0, 0.4, 0.13); return k.geometry(); }
  if (kind === 'tree') { const k = new Kit(6); k.cyl(0x7a5836, 0, 0, 0, 0.026, 0.17, 6, 0.016); k.beam(0x7a5836, [0, 0.11, 0], [0.07, 0.2, 0.02], 0.016); k.blob(0x4f8f36, 0, 0.25, 0, 0.13, 0.1, 0.13); k.blob(0x62a540, 0.07, 0.3, 0.04, 0.09, 0.075, 0.09); k.blob(0x447f30, -0.07, 0.22, -0.04, 0.085, 0.07, 0.085); return k.geometry(); }
  const b = new Builder();
  if (kind === 'tree') { b.cyl(0x5a3b22, 0, 0, 0, 0.03, 0.14, 'cyl6'); b.ball(0x3f7f2f, 0, 0.2, 0, 0.12, 0.9); b.ball(0x4a8f36, 0.05, 0.25, 0.03, 0.08); }
  else if (kind === 'palm') { b.add(G.cyl6, 0x7a5a36, 0.02, 0.13, 0, 0.018, 0.26, 0.018, 0, 0, 0.12); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.add(G.box, 0x3f8f3a, 0.035 + Math.cos(a) * 0.07, 0.25, Math.sin(a) * 0.07, 0.15, 0.012, 0.04, 0, -a, -0.35); } }
  else if (kind === 'rock') { b.ball(0x8a8274, 0, 0.03, 0, 0.09, 0.6); b.ball(0x7a7264, 0.08, 0.02, 0.05, 0.05, 0.6); }
  else if (kind === 'gold') { b.ball(0x8a8274, 0, 0.03, 0, 0.09, 0.6); b.ball(0xe8b830, 0.07, 0.03, 0.04, 0.045); b.ball(0xe8b830, -0.05, 0.05, 0.03, 0.03); }
  else if (kind === 'iron') { b.ball(0x6a5a50, 0, 0.03, 0, 0.09, 0.6); b.ball(0x9a4a30, 0.07, 0.03, 0.04, 0.045); b.ball(0x9a4a30, -0.05, 0.05, 0.03, 0.03); }
  else if (kind === 'peak') { b.cone(0x8c8a80, 0, 0, 0, 0.55, 0.75, 'cone6'); b.cone(0xb0aca0, 0.15, 0, 0.12, 0.3, 0.45, 'cone6'); b.cone(0x6f8f52, -0.2, 0, -0.1, 0.32, 0.35, 'cone6'); }
  else if (kind === 'grass') { for (let i = 0; i < 3; i++) b.add(G.cone4, 0x7aa84a, i * 0.03, 0.03, 0, 0.015, 0.06, 0.015, 0, 0, (i - 1) * 0.3); }
  else if (kind === 'flag') { b.cyl(0x3a2a1c, 0, 0, 0, 0.012, 0.42, 'cyl4'); }
  else if (kind === 'cloth') { b.box(0xffffff, 0.07, 0.32, 0, 0.13, 0.09, 0.01); }
  return b.done();
}
