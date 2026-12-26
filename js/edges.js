// Where can I walk? Stones and a shadow along every edge nobody can climb, arrows on every ramp.
// While soldiers are chosen the edges turn orange and the ramps green. Seen from every side, without turning the camera.
import * as THREE from 'three';

const S3 = Math.sqrt(3), at = k => Math.PI / 6 + k * Math.PI / 3;
export class Edges {
  constructor(m, scene) {
    this.on = 0; const key = (x, z) => Math.round(x * 20) + ',' + Math.round(z * 20), tile = new Map(); for (let i = 0; i < m.n; i++) tile.set(key(...m.world(i)), i);
    const cut = [], SP = [], SA = [], LP = []; let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < m.n; i++) { if (m.isWater(i) || m.terrain[i] === 'mountain') continue; const [x, z] = m.world(i), side = [];
      for (let k = 0; k < 6; k++) { const n = at(k) + Math.PI / 6, j = tile.get(key(x + Math.cos(n) * S3, z + Math.sin(n) * S3)), no = j !== undefined && !m.isWater(j) && m.terrain[j] !== 'mountain' && Math.abs(m.height[i] - m.height[j]) > 0.06 && !m.step(i, j); side[k] = no ? (m.height[i] > m.height[j] ? 1 : -1) : 0; }
      for (let k = 0; k < 6; k++) { if (!side[k]) continue; const a = at(k), b = at(k + 1), P = (t, s) => [Math.cos(a) * (1 - t) * s + Math.cos(b) * t * s, Math.sin(a) * (1 - t) * s + Math.sin(b) * t * s];
        if (side[k] > 0) { // I am above: stones on the rim, and the line for chosen soldiers
          for (let q = 0; q < 4; q++) { const [px, pz] = P((q + 0.5 + (rnd() - 0.5) * 0.3) / 4, 0.965), l = 0.15 + rnd() * 0.09; cut.push([x + px, m.height[i], z + pz, -(a + b) / 2 + Math.PI / 2 + (rnd() - 0.5) * 0.35, l, 0.07 + rnd() * 0.045, 0.085 + rnd() * 0.035, 0.82 + rnd() * 0.3]); }
          const y = m.height[i] + 0.1, v = (t, s) => { const [px, pz] = P(t, s); return [x + px, y, z + pz]; }; LP.push(...v(0, 1.02), ...v(1, 1.02), ...v(1, 0.9), ...v(0, 1.02), ...v(1, 0.9), ...v(0, 0.9));
        } else { // I am below: a soft shadow at the foot, wide enough to be seen behind the edge
          const y = m.height[i] + 0.01, c0 = side[(k + 5) % 6] < 0 ? 0.5 : 0.1, c1 = side[(k + 1) % 6] < 0 ? 0.5 : 0.1, pts = [[P(0, 1), c0], [P(0.5, 1), 0.5], [P(1, 1), c1], [P(1, 0.3), 0], [P(0.5, 0.3), 0], [P(0, 0.3), 0]]; for (const q of [0, 1, 4, 0, 4, 5, 1, 2, 3, 1, 3, 4]) { const [[px, pz], al] = pts[q]; SP.push(x + px, y, z + pz); SA.push(0.07, 0.05, 0.03, al); }
        }
      }
    }
    const geo = (P, C) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); return g; }, add = (o, r) => { o.frustumCulled = false; o.renderOrder = r; scene.add(o); return o; };
    if (cut.length) {
      const g = new THREE.CylinderGeometry(0.4, 0.55, 1, 4, 1).toNonIndexed(); g.rotateY(Math.PI / 4); g.setDrawRange(0, 36); g.computeVertexNormals(); const M = this.stones = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), cut.length), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
      cut.forEach(([x, y, z, ry, l, h, w, s], j) => { m4.compose(new THREE.Vector3(x, y + h / 2 - 0.01, z), q4.setFromAxisAngle(up, ry), new THREE.Vector3(l * 1.25, h, w * 1.2)); M.setMatrixAt(j, m4); M.setColorAt(j, c.set(0xd2c6a8).multiplyScalar(s)); }); M.castShadow = false; M.receiveShadow = true; add(M, 0);
      add(new THREE.Mesh(geo(SP, SA), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })), 1);
      this.line = add(new THREE.Mesh(geo(LP), new THREE.MeshBasicMaterial({ color: 0xff6a2a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })), 3); this.line.visible = false;
    }
    // arrows up every ramp
    const AP = []; for (const [l, L] of m.ramps) for (const h of L) { const [x, z] = m.world(l), [u, w] = m.world(h), dx = (u - x) / S3, dz = (w - z) / S3, y0 = Math.max(m.height[l], -0.2), up = m.height[h] - y0, p = (t, o) => [x + dx * t - dz * o, y0 + up * m.rise(t, o) + 0.045, z + dz * t + dx * o]; for (const t of [0.1, 0.36, 0.62]) for (const s of [-1, 1]) { const a = p(t + 0.13, 0), b = p(t + 0.05, 0), c = p(t - 0.09, s * 0.2), d = p(t - 0.01, s * 0.2); AP.push(...a, ...b, ...c, ...a, ...c, ...d); } }
    if (AP.length) this.arrows = add(new THREE.Mesh(geo(AP), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })), 2);
    this.pale = new THREE.Color(0xfff0c8); this.go = new THREE.Color(0x5cff6a);
  }
  // on: soldiers are chosen. dark: 0 day .. 1 night
  step(dt, on, time, dark = 0) {
    this.on += ((on ? 1 : 0) - this.on) * Math.min(1, dt * 8); if (this.on < 0.01 && !on) this.on = 0; if (this.line) { this.line.visible = this.on > 0; this.line.material.opacity = this.on * (0.72 + 0.14 * Math.sin(time * 4)); }
    if (this.arrows) { this.arrows.material.color.copy(this.pale).lerp(this.go, this.on); this.arrows.material.opacity = (0.6 - 0.35 * dark) * (1 - this.on) + 0.95 * this.on; }
  }
}
