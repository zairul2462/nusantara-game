// Low-poly models built from simple shapes. Every model is one merged geometry with vertex colours.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KINGDOMS } from './data.js';
import { Kit } from './kit.js';
import { melakaBuilding } from './melaka.js';
import { steamBuilding } from './steam.js';
import { suriaBuilding } from './suria.js';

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

const GOLD = 0xd9a63a, STONE = 0x9a948a, DARK = 0x3a2a1c, WOOD = 0x7a5232, THATCH = 0xb58a4c, SOLAR = 0x2a4c7a, GLOW = 0x5fe8ff;

// ---------- kingdom styled houses ----------
function house(b, k, age, x, z, w, d, h, tiers = 1, big = false) {
  const L = KINGDOMS[k].look;
  const base = age >= 2 ? STONE : WOOD;
  if (k === 'melaka') { // rumah panggung: stilts, steep gable, crossed horns
    const st = 0.12 * (big ? 1.4 : 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(DARK, x + sx * w * 0.42, 0, z + sz * d * 0.4, 0.04, st, 0.04);
    if (age >= 2) b.box(base, x, 0, z, w * 1.05, 0.05, d * 1.05);
    b.box(L.wall, x, st, z, w, h, d);
    b.box(age >= 1 ? GOLD : 0x5a3b22, x, st + h * 0.85, z, w * 1.02, 0.03, d * 1.02);
    let y = st + h, rw = w * 1.25, rd = d * 1.35;
    for (let t = 0; t < tiers; t++) {
      b.gable(age >= 3 ? 0x3a4250 : L.roof, x, y, z, rd, rw, h * 1.6, Math.PI / 2);
      b.box(age >= 1 ? GOLD : 0x2a1a0e, x, y + h * 1.58, z, 0.04, 0.025, rd * 1.02);
      for (const s of [-1, 1]) for (const t of [-1, 1]) b.add(G.box, age >= 1 ? GOLD : 0x2a1a0e, x + t * 0.03, y + h * 1.68, z + s * rd * 0.5, 0.02, 0.16, 0.02, 0, 0, t * 0.6);
      y += h * 0.8; rw *= 0.72; rd *= 0.75;
    }
    if (age >= 3) b.box(SOLAR, x, st + h + h * 0.55, z + rd * 0.25, rw * 0.9, 0.015, rd * 0.4);
    b.box(DARK, x + w * 0.5, 0, z, 0.12, st + 0.01, 0.06); // stairs
  } else if (k === 'ayutthaya') { // raised platform, white/brown walls, stacked red gables, gold finials
    b.box(age >= 2 ? 0xe8e2d4 : 0xb89a6a, x, 0, z, w * 1.15, 0.05, d * 1.15);
    b.box(L.wall, x, 0.05, z, w, h, d);
    let y = 0.05 + h, rw = w * 1.2, rd = d * 1.3;
    for (let t = 0; t < tiers + 1; t++) {
      b.gable(age >= 3 ? 0x5a2a2a : L.roof, x, y, z, rd, rw, h * 1.3, Math.PI / 2);
      b.box(GOLD, x, y, z, rw * 1.02, 0.02, rd);
      for (const s of [-1, 1]) b.cone(GOLD, x, y + h * 1.2, z + s * rd * 0.5, 0.022, 0.14, 'cone4');
      y += h * 0.5; rw *= 0.8; rd *= 0.7;
    }
    if (age >= 3) b.box(SOLAR, x, 0.05 + h + 0.02, z - d * 0.62, w * 0.8, 0.015, d * 0.25);
  } else { // japan: stone base, white walls, dark hip roofs with flared eaves
    b.box(age >= 1 ? STONE : 0x6b6256, x, 0, z, w * 1.1, 0.06 + (big ? 0.06 : 0), d * 1.1);
    let y = 0.06 + (big ? 0.06 : 0), ww = w, dd = d;
    for (let t = 0; t < tiers; t++) {
      b.box(L.wall, x, y, z, ww, h, dd);
      b.box(0x2a2a2a, x, y + h, z, ww * 1.35, 0.025, dd * 1.35);
      b.hip(age >= 3 ? 0x2a3a5a : L.roof, x, y + h + 0.02, z, Math.max(ww, dd) * 1.25, h * 0.6);
      y += h * 1.05; ww *= 0.72; dd *= 0.72;
    }
    if (age >= 2) b.box(GOLD, x, y + h * 0.02, z, 0.03, 0.06, 0.03);
    if (age >= 3) b.box(SOLAR, x, 0.08, z + d * 0.75, w * 0.9, 0.015, d * 0.3);
  }
}

function palisadeRing(b, r, n, h, color = WOOD) {
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; b.cone(color, Math.cos(a) * r, 0, Math.sin(a) * r, 0.035, h, 'cone4'); b.cyl(color, Math.cos(a) * r, 0, Math.sin(a) * r, 0.03, h * 0.75, 'cyl4'); }
}

export function buildingGeometry(k, type, age) {
  if (age === 2 && !(k === 'melaka' && type === 'wonder')) return steamBuilding(type, k);
  if (age === 3) return suriaBuilding(type, k);
  if (k === 'melaka' || type === 'kubu' || type === 'kubuarm' || type === 'pintu') return melakaBuilding(type, age);
  const b = new Builder(); const L = KINGDOMS[k].look;
  switch (type) {
    case 'istana':
      house(b, k, age, 0, 0, 0.75, 0.5, 0.26, 2, true);
      house(b, k, age, -0.45, 0.45, 0.32, 0.3, 0.17, 1);
      house(b, k, age, 0.45, 0.45, 0.32, 0.3, 0.17, 1);
      if (age >= 2) { b.cyl(0x333333, 0.55, 0.05, -0.45, 0.03, 0.04, 'cyl8'); b.add(G.cyl8, 0x333333, 0.55, 0.1, -0.5, 0.025, 0.2, 0.025, Math.PI / 2, 0, 0); }
      palisadeRing(b, 0.88, 22, age >= 2 ? 0.2 : 0.16, age >= 2 ? STONE : WOOD);
      break;
    case 'wonder':
      house(b, k, Math.max(age, 2), 0, 0, 0.9, 0.62, 0.32, 3, true);
      for (const [x, z] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) { b.cyl(GOLD, x, 0, z, 0.05, 0.5, 'cyl8'); b.cone(GOLD, x, 0.5, z, 0.07, 0.15, 'cone8'); }
      break;
    case 'kota':
      house(b, k, age, 0, -0.05, 0.55, 0.4, 0.22, 2, true);
      house(b, k, age, 0.4, 0.4, 0.28, 0.25, 0.15, 1);
      palisadeRing(b, 0.8, 18, 0.14, age >= 2 ? STONE : WOOD);
      break;
    case 'rumah':
      house(b, k, age, -0.12, 0, 0.42, 0.32, 0.2, 1);
      house(b, k, age, 0.32, 0.32, 0.26, 0.22, 0.15, 1);
      break;
    case 'balai':
      house(b, k, age, 0, 0, 0.7, 0.45, 0.28, 2, true);
      for (const x of [-0.3, 0, 0.3]) b.box(0xf2ead8, x, 0.02, 0.38, 0.08, 0.02, 0.06); // scroll tables
      break;
    case 'sawah': {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        const x = -0.45 + i * 0.36, z = -0.3 + j * 0.5;
        b.box(0x6a5a3a, x, 0, z, 0.32, 0.03, 0.42);
        b.box(0x7fb8c8, x, 0.03, z, 0.28, 0.005, 0.38);
        for (let r = 0; r < 4; r++) b.box(age >= 1 ? 0xc9c04a : 0x8fc24a, x - 0.1 + r * 0.065, 0.03, z, 0.03, 0.06, 0.34);
      }
      house(b, k, age, 0.55, 0.45, 0.2, 0.18, 0.12, 1);
      break; }
    case 'jeti':
      for (let i = 0; i < 4; i++) b.box(WOOD, 0.3 + i * 0.12, 0.04, 0, 0.1, 0.02, 0.3);
      b.box(DARK, 0.62, -0.1, 0.12, 0.03, 0.16, 0.03); b.box(DARK, 0.62, -0.1, -0.12, 0.03, 0.16, 0.03);
      boat(b, 0.65, 0.42, 0.5, L.accent);
      house(b, k, age, -0.25, 0, 0.32, 0.26, 0.16, 1);
      for (let i = 0; i < 3; i++) b.box(0x3a6a8a, -0.2 + i * 0.1, 0, -0.42, 0.06, 0.04, 0.12); // fish baskets
      break;
    case 'kayu':
      house(b, k, age, -0.3, -0.2, 0.3, 0.25, 0.15, 1);
      for (let i = 0; i < 4; i++) b.add(G.cyl8, 0x8a5a30, 0.25, 0.04 + (i % 2) * 0.07, 0.15 + (i >> 1) * 0.08 - 0.04, 0.035, 0.5, 0.035, 0, 0, Math.PI / 2);
      b.cyl(0x6a4426, -0.1, 0, 0.4, 0.07, 0.08, 'cyl8');
      break;
    case 'emas': case 'besi': {
      const ore = type === 'emas' ? GOLD : 0x7a3a2a;
      b.ball(0x8a7f68, 0, 0.05, -0.15, 0.42, 0.55); b.box(0x1a1410, 0, 0, 0.2, 0.22, 0.2, 0.06);
      b.box(WOOD, -0.13, 0, 0.22, 0.04, 0.24, 0.04); b.box(WOOD, 0.13, 0, 0.22, 0.04, 0.24, 0.04); b.box(WOOD, 0, 0.24, 0.22, 0.32, 0.04, 0.05);
      for (let i = 0; i < 5; i++) b.ball(ore, -0.35 + i * 0.08, 0.04, 0.45, 0.06);
      b.box(WOOD, 0.35, 0, 0.42, 0.2, 0.08, 0.12);
      if (type === 'besi') { b.cyl(0x5a524a, 0.45, 0, 0.0, 0.1, 0.35, 'cyl8'); b.cyl(0xff7a2a, 0.45, 0.35, 0, 0.06, 0.02, 'cyl8'); }
      if (age >= 3) b.box(SOLAR, -0.35, 0, 0.1, 0.22, 0.1, 0.18);
      break; }
    case 'pasar': {
      const cols = [0xc23a3a, 0xe8c040, 0x3a8ac2, 0xe8e0d0, 0x3aa86a];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2, x = Math.cos(a) * 0.45, z = Math.sin(a) * 0.45;
        for (const sx of [-1, 1]) b.box(WOOD, x + sx * 0.12, 0, z, 0.025, 0.18, 0.025);
        b.box(WOOD, x, 0.06, z, 0.26, 0.04, 0.18);
        b.gable(cols[i], x, 0.18, z, 0.3, 0.26, 0.08, a);
        b.box(i % 2 ? 0xc2702a : 0x8a4a2a, x, 0.1, z, 0.18, 0.04, 0.1);
      }
      b.box(WOOD, 0, 0, 0, 0.14, 0.12, 0.14);
      break; }
    case 'berek':
      house(b, k, age, 0, -0.1, 0.8, 0.36, 0.2, 1);
      for (let i = 0; i < 5; i++) b.box(0x9a9aa2, -0.35 + i * 0.17, 0, 0.42, 0.015, 0.3, 0.015);
      b.box(WOOD, 0, 0.18, 0.42, 0.8, 0.025, 0.03);
      break;
    case 'panah':
      house(b, k, age, -0.25, -0.2, 0.4, 0.3, 0.17, 1);
      for (let i = 0; i < 3; i++) { const x = -0.3 + i * 0.3; b.box(WOOD, x, 0, 0.42, 0.02, 0.14, 0.02); b.add(G.disc, 0xe8e0c8, x, 0.2, 0.42, 0.1, 0.02, 0.1, Math.PI / 2, 0, 0); b.add(G.disc, 0xc23a2a, x, 0.2, 0.43, 0.04, 0.02, 0.04, Math.PI / 2, 0, 0); }
      break;
    case 'kandang':
      house(b, k, age, 0, -0.2, 0.75, 0.35, 0.18, 1);
      for (let i = 0; i < 6; i++) { const x = -0.5 + i * 0.2; b.box(WOOD, x, 0, 0.45, 0.025, 0.12, 0.025); }
      b.box(WOOD, 0, 0.09, 0.45, 1.05, 0.02, 0.02);
      if (k === 'ayutthaya') elephantBody(b, 0.35, 0.25, 0.5); else horseBody(b, 0.3, 0.25, 0.45, 0x6a4426);
      break;
    case 'pandai':
      house(b, k, age, -0.15, -0.1, 0.5, 0.4, 0.2, 1);
      b.cyl(0x5a524a, 0.4, 0, -0.2, 0.09, 0.5, 'cyl8'); b.cyl(0xff7a2a, 0.4, 0.5, -0.2, 0.05, 0.02, 'cyl8');
      b.box(0x3a3a3a, 0.35, 0, 0.35, 0.16, 0.08, 0.08); b.box(0x3a3a3a, 0.35, 0.08, 0.35, 0.22, 0.04, 0.1);
      if (age >= 2) { b.add(G.cyl8, 0x333333, -0.35, 0.08, 0.45, 0.04, 0.3, 0.04, 0, 0, Math.PI / 2); }
      break;
    case 'pelabuhan':
      for (let i = 0; i < 6; i++) b.box(WOOD, 0.2 + i * 0.11, 0.04, 0, 0.1, 0.02, 0.45);
      house(b, k, age, -0.3, -0.1, 0.42, 0.4, 0.2, 1);
      boat(b, 0.7, 0.45, 0.8, L.accent, true);
      break;
    case 'menara': {
      const h = age >= 2 ? 0.75 : 0.62;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(age >= 2 ? STONE : WOOD, sx * 0.14, 0, sz * 0.14, 0.05, h, 0.05);
      b.box(age >= 2 ? STONE : WOOD, 0, h, 0, 0.42, 0.04, 0.42);
      b.box(age >= 2 ? STONE : WOOD, 0, h + 0.04, 0, 0.4, 0.07, 0.4);
      if (k === 'japan') b.hip(L.roof, 0, h + 0.13, 0, 0.55, 0.16); else b.gable(L.roof, 0, h + 0.13, 0, 0.5, 0.5, 0.18);
      if (age >= 3) b.ball(GLOW, 0, h + 0.38, 0, 0.05);
      break; }
    case 'kubu': palisadeRing(b, 0.7, 16, 0.2, age >= 2 ? STONE : WOOD); palisadeRing(b, 0.5, 12, 0.18, age >= 2 ? STONE : WOOD); break;
    case 'pintu':
      palisadeRing(b, 0.75, 14, 0.18, age >= 2 ? STONE : WOOD);
      for (const sx of [-1, 1]) { b.box(age >= 2 ? STONE : WOOD, sx * 0.3, 0, 0, 0.18, 0.45, 0.18); if (k === 'japan') b.hip(L.roof, sx * 0.3, 0.45, 0, 0.28, 0.12); else b.gable(L.roof, sx * 0.3, 0.45, 0, 0.26, 0.26, 0.12); }
      b.box(DARK, 0, 0.32, 0, 0.45, 0.06, 0.1); b.box(0x5a3b22, 0, 0, 0, 0.4, 0.28, 0.04);
      break;
  }
  return b.done();
}

function boat(b, x, z, len, sail, big = false) {
  b.box(0x6a4426, x, -0.06, z, len * 0.18, 0.08, len * 0.6);
  b.cone(0x6a4426, x, -0.06, z + len * 0.33, len * 0.09, 0.08, 'cone4');
  b.box(DARK, x, 0, z, 0.02, len * (big ? 0.6 : 0.45), 0.02);
  b.add(G.box, sail, x, len * (big ? 0.38 : 0.28), z, 0.01, len * (big ? 0.42 : 0.3), len * 0.35);
}
function horseBody(b, x, y, z, color) {
  b.box(color, x, y * 0.5, z, 0.08, 0.08, 0.2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(color, x + sx * 0.03, 0, z + sz * 0.07, 0.02, y * 0.5, 0.02);
  b.add(G.box, color, x, y * 0.5 + 0.08, z + 0.11, 0.05, 0.12, 0.05, 0.6, 0, 0);
}
function elephantBody(b, x, y, z) {
  const g = 0x7a7570;
  b.box(g, x, y * 0.35, z, 0.18, 0.16, 0.28);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(g, x + sx * 0.06, 0, z + sz * 0.09, 0.05, y * 0.35, 0.05);
  b.box(g, x, y * 0.35 + 0.06, z + 0.17, 0.12, 0.12, 0.1);
  b.add(G.box, g, x, y * 0.25, z + 0.24, 0.035, 0.16, 0.035, 0.3, 0, 0);
  b.box(0xf2ead8, x + 0.05, y * 0.35 + 0.02, z + 0.22, 0.015, 0.015, 0.08); b.box(0xf2ead8, x - 0.05, y * 0.35 + 0.02, z + 0.22, 0.015, 0.015, 0.08);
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
