// Battle effects: sword cuts, spear thrusts, claws, fire breath, stone slams, explosions, splashes, light when something good happens.
// Only for the eyes: nothing here changes the match. Four kinds of things, each drawn in one go: sparks, rings on the ground, cuts in the air, pillars of light.
import * as THREE from 'three';
import { Kit } from './kit.js';

const TAU = Math.PI * 2, R1 = () => Math.random(), R = n => (Math.random() - 0.5) * n, pick = a => a[Math.floor(Math.random() * a.length)];
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), q5 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), T4 = new THREE.Matrix4(), e3 = new THREE.Euler(), c1 = new THREE.Color(), c2 = new THREE.Color(), Z = new THREE.Vector3(0, 0, 1);
const FIRE = [0xfff0a0, 0xffd04a, 0xff9a2a], STONE = [0x938b7e, 0x69625a, 0xaea594], WOOD = [0x94623a, 0xc79c68, 0xb0a898], WATER = [0xffffff, 0xbfe4f0, 0x7ac8e0], GOLD = [0xffe27a, 0xffc64a, 0xffffff], DUST = [0xcdb98a, 0xb8a27c];
const MAGIC = { melaka: [0x9af06a, 0x4a9a2a], ayutthaya: [0xffe27a, 0xffb03a], japan: [0xffffff, 0x9ad8ff], majapahit: [0xffc65a, 0xe8642a], khmer: [0xffb8d8, 0xffd84a], daiviet: [0xb8e08a, 0x6a8a3a], ming: [0xcfe0ff, 0x8aa8ff], joseon: [0xff9ac8, 0x8ae0ff], chola: [0x6ad04a, 0xd8a83a], mongol: [0xffffff, 0xcfe6ff], wild: [0xc08aff, 0x7a4ad8] };

// many copies of one shape, each with its own colour and see-through
class Pool {
  constructor(scene, geo, cap, step, vc = false) {
    this.cap = cap; this.step = step; this.list = []; const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: vc });
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); this.a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aA', this.a);
    mat.onBeforeCompile = s => { s.vertexShader = 'attribute float aA; varying float vA;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA;'); s.fragmentShader = 'varying float vA;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vA;'); }; mat.customProgramCacheKey = () => 'fx';
    const m = this.mesh = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.renderOrder = 3; m.setColorAt(0, c1.setHex(0xffffff)); scene.add(m);
  }
  add(o) { if (this.list.length < this.cap) { o.t = -(o.wait || 0); this.list.push(o); } }
  draw(dt) {
    let n = 0; const m = this.mesh; if (!this.list.length && !m.count) return; this.list = this.list.filter(o => (o.t += dt) < o.life);
    for (const o of this.list) { if (o.t < 0) continue; this.a.array[n] = this.step(o, o.t / o.life, dt); m.setMatrixAt(n, m4); m.setColorAt(n++, c1); }
    m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = this.a.needsUpdate = true;
  }
}
const rgba = (pos, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); return g; };
// a cut: thin moon shape, bright outside, nothing inside. It lies flat, the middle points to +z
function moon() { const P = [], C = [], n = 10; for (let i = 0; i < n; i++) { const p = k => { const u = k / n, a = -1.15 + u * 2.3, w = 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.08)); return [[Math.sin(a), Math.cos(a)], [Math.sin(a) * (1 - w), Math.cos(a) * (1 - w)], u]; }, [a, b, u] = p(i), [c, d, w] = p(i + 1), v = (q, al) => { P.push(q[0], 0, q[1]); C.push(1, 1, 1, al); }; v(a, 0.25 + u * 0.75); v(b, 0); v(c, 0.25 + w * 0.75); v(b, 0); v(d, 0); v(c, 0.25 + w * 0.75); } return rgba(P, C); }
function hoop() { const P = [], C = [], n = 30; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, v = (r, t, al) => { P.push(Math.cos(t) * r, 0, Math.sin(t) * r); C.push(1, 1, 1, al); }; for (const [r0, r1, x, y] of [[0.7, 0.93, 0, 1], [0.93, 1, 1, 0.3]]) { v(r0, a, x); v(r1, a, y); v(r1, b, y); v(r0, a, x); v(r1, b, y); v(r0, b, x); } } return rgba(P, C); }
function pillar() { const P = [], C = [], n = 14; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, v = (t, y, al) => { P.push(Math.cos(t) * (1 - y * 0.25), y, Math.sin(t) * (1 - y * 0.25)); C.push(1, 1, 1, al); }; v(a, 0, 0.75); v(b, 0, 0.75); v(b, 1, 0); v(a, 0, 0.75); v(b, 1, 0); v(a, 1, 0); } return rgba(P, C); }

// what is left of a building: burnt beams, broken planks and stones on dark ground
function rubble() { const f = new Kit(31); f.pad(0x4a3e30, 0, 0, 0.62, 0.56, 0.02, 12, 0.2); f.pad(0x352c24, 0.05, -0.04, 0.4, 0.36, 0.028, 10, 0.25); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.12 + (i * 5 % 9) * 0.045, x = Math.cos(a) * r, z = Math.sin(a) * r; f.blob([0x8e887c, 0x6e685e, 0xa29a8a][i % 3], x, 0.045, z, 0.05 + (i % 3) * 0.018, 0.045 + (i % 2) * 0.02, 0.055, 0.3); } for (let i = 0; i < 12; i++) { const a = i * 1.7 + 0.4, r = 0.05 + (i * 3 % 7) * 0.05, x = Math.cos(a) * r, z = Math.sin(a) * r, b = a * 2.3, L = 0.13 + (i % 4) * 0.035; f.beam([0x3a2c20, 0x5a4230, 0x2a221c][i % 3], [x, 0.04, z], [x + Math.cos(b) * L, 0.07 + (i * 7 % 5) * 0.045, z + Math.sin(b) * L], 0.024); } return f.geometry(); }

export class Effects {
  constructor(render) {
    this.R = render; const S = render.scene; this.flames = []; this.breath = []; this.falling = []; this.ruins = []; this.rub = rubble(); this.onSound = null;
    this.sparks = new Pool(S, new THREE.IcosahedronGeometry(1, 0), 760, (o, u, dt) => {
      o.vy -= o.g * dt; const k = Math.exp(-o.drag * dt); o.vx *= k; o.vz *= k; if (o.drag > 1) o.vy *= k; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.g > 0 && o.y < o.fl) { o.y = o.fl; o.vy *= -0.3; o.vx *= 0.5; o.vz *= 0.5; }
      const s = o.size * (o.grow ? 0.45 + u * o.grow : 1 - u * 0.7), v = Math.hypot(o.vx, o.vy, o.vz); if (o.long && v > 0.05) { q4.setFromUnitVectors(Z, v3.set(o.vx / v, o.vy / v, o.vz / v)); s3.set(s, s, s * (1 + o.long * Math.min(3, v))); } else { q4.setFromEuler(e3.set(o.r + u * 5, o.r * 2, u * 4)); s3.set(s, s, s); }
      m4.compose(v3.set(o.x, o.y, o.z), q4, s3); c1.setHex(o.c); if (o.c2 !== undefined) c1.lerp(c2.setHex(o.c2), u); if (o.solid) c1.multiplyScalar(1 - this.R.dark * 0.5); return o.solid ? Math.min(1, (1 - u) * 4) : Math.min(1, (1 - u) * 2) * (o.al ?? 0.95); });
    this.rings = new Pool(S, hoop(), 60, (o, u) => { const s = o.r0 + (o.r1 - o.r0) * (1 - (1 - u) ** 2.4); m4.compose(v3.set(o.x, o.y, o.z), q4.identity(), s3.set(s, 1, s)); c1.setHex(o.c); return (1 - u) * (o.al ?? 0.9); }, true);
    this.cuts = new Pool(S, moon(), 170, (o, u) => { const s = o.size * (0.8 + u * 0.35); q4.setFromEuler(e3.set(0, o.face + o.way * (0.9 - u * 1.8), 0, 'YXZ')); q5.setFromEuler(e3.set(o.up, 0, o.tilt)); q4.multiply(q5); m4.compose(v3.set(o.x, o.y, o.z), q4, s3.set(s * o.way, 1, s)); c1.setHex(o.c); return Math.sin(Math.PI * Math.min(1, 0.25 + u * 0.75)); }, true);
    this.lights = new Pool(S, pillar(), 14, (o, u) => { const w = o.w * (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) * 0.5); m4.compose(v3.set(o.x, o.y, o.z), q4.identity(), s3.set(w, o.h * Math.min(1, u * 5), w)); c1.setHex(o.c); return Math.min(1, (1 - u) * 1.6) * 0.5; }, true);
  }
  // near enough to be seen? Far away there is no need for sparks
  near(x, z) { const r = this.R; return r.dist < 32 && Math.abs(x - r.target.x) < r.dist * 1.1 + 2 && Math.abs(z - r.target.z) < r.dist * 1.1 + 2; }
  sound(n, x, z, v = 1) { if (this.onSound && this.near(x, z)) this.onSound(n, v * Math.max(0.25, 1 - this.R.dist / 40)); }
  spark(x, y, z, vx, vy, vz, c, size, life, o) { this.sparks.add(Object.assign({ x, y, z, vx, vy, vz, c, size, life, g: 2.6, drag: 0.6, fl: y - 9, r: R1() * 6 }, o)); }
  burst(x, y, z, cols, n, sp, size, life, o) { for (let i = 0; i < n; i++) { const a = R1() * TAU, s = sp * (0.35 + R1() * 0.65); this.spark(x, y, z, Math.cos(a) * s, sp * (0.4 + R1() * 0.9), Math.sin(a) * s, pick(cols), size * (0.6 + R1() * 0.8), life * (0.6 + R1() * 0.6), o); } }
  ring(x, y, z, c, r1, life = 0.5, o) { this.rings.add(Object.assign({ x, y: y + 0.035, z, c, r0: 0.05, r1, life }, o)); }
  cut(x, y, z, face, c, size, life = 0.24, o) { this.cuts.add(Object.assign({ x, y, z, face, c, size, life, way: R1() < 0.5 ? 1 : -1, tilt: R(1.1), up: R(0.3) }, o)); }
  light(x, y, z, c, h = 1.6, w = 0.45, life = 1.3) { this.lights.add({ x, y, z, c, h, w, life }); }
  chips(x, y, z, cols, n, sp = 0.9, size = 0.03) { this.burst(x, y, z, cols, n, sp, size, 0.8, { solid: true, fl: this.R.floor(x, z) + 0.02, g: 4 }); }
  splash(x, z, n = 14, s = 1) { this.burst(x, -0.05, z, WATER, n, 1 * s, 0.035 * s, 0.7, { g: 3.4 }); this.ring(x, -0.09, z, 0xffffff, 0.55 * s, 0.8); this.ring(x, -0.09, z, 0xbfe4f0, 0.85 * s, 1.1, { wait: 0.12 }); }
  boom(x, y, z, s = 1, cols = FIRE) { this.spark(x, y + 0.08, z, 0, 0.2, 0, 0xffffff, 0.2 * s, 0.16, { g: 0, grow: 1.6 }); for (let i = 0; i < 7 * s; i++) this.spark(x + R(0.2) * s, y + 0.08, z + R(0.2) * s, R(0.9), 0.4 + R1() * 0.8, R(0.9), pick(cols), 0.1 * s, 0.4, { g: -0.4, drag: 3, grow: 1, c2: cols === FIRE ? 0xb83010 : cols[cols.length - 1], al: 0.85 }); this.burst(x, y + 0.06, z, cols, Math.round(9 * s), 1.7 * s, 0.022, 0.5, { long: 1.3 }); this.ring(x, y, z, cols[0], 0.7 * s, 0.4); }

  // the powers of the shamans, seen on the spot where they work
  spell(k, x, y, z) {
    if (!this.near(x, z)) return; const all = n => Array.from({ length: n }, (_, i) => i / n * TAU);
    if (k === 'majapahit') for (let i = 0; i < 12; i++) { const a = R1() * TAU, r = 0.5 + R1() * 0.6; this.spark(x + Math.cos(a) * r, y + 1.5 + R1() * 0.5, z + Math.sin(a) * r, -Math.cos(a) * r * 2.4, -5, -Math.sin(a) * r * 2.4, pick([0xffe9b0, 0xdfe6ea, 0xffc65a]), 0.03, 0.5, { g: 0, drag: 0, long: 2.4, fl: y + 0.02, wait: i * 0.05 }); }
    else if (k === 'khmer') { this.light(x, y, z, 0xffd8a0, 1.5, 0.7, 1.4); for (const a of all(22)) this.spark(x + Math.cos(a) * 0.3, y + 1.1 + R1() * 0.4, z + Math.sin(a) * 0.3, Math.cos(a) * 0.9, 0.2, Math.sin(a) * 0.9, pick([0xffb8d8, 0xff8ab8, 0xfff0f6]), 0.035, 1.6, { g: 0.7, drag: 1.4, fl: y + 0.02 }); this.ring(x, y, z, 0xffd84a, 1.5, 0.9); }
    else if (k === 'daiviet') { this.burst(x, y + 0.4, z, [0x6a4a2a, 0x8a6a3a, 0x3a2a1a], 22, 1.1, 0.024, 0.9, { solid: true, g: 4, fl: y + 0.02 }); this.ring(x, y, z, 0xb8e08a, 0.8, 0.7); }
    else if (k === 'ming') { let px = x + R(0.7), pz = z + R(0.7), py = y + 4.4; for (let i = 0; i < 7; i++) { const u = (i + 1) / 7, nx = u === 1 ? x : x + R(0.55) * (1 - u) * 1.6, nz = u === 1 ? z : z + R(0.55) * (1 - u) * 1.6, ny = y + 4.4 * (1 - u); for (let j = 0; j < 5; j++) { const q = j / 5; for (const w of [0, 0.16]) this.spark(px + (nx - px) * q, py + (ny - py) * q, pz + (nz - pz) * q, 0, 0, 0, w ? 0x9ab8ff : 0xffffff, w ? 0.05 : 0.075, 0.24, { g: 0, wait: w }); } px = nx; py = ny; pz = nz; } this.boom(x, y, z, 1.1, [0xffffff, 0xcfe0ff, 0x8aa8ff]); this.ring(x, y, z, 0xcfe0ff, 1.3, 0.6); this.light(x, y, z, 0xcfe0ff, 3.4, 0.3, 0.6); this.R.shake = Math.max(this.R.shake, 0.3); this.sound('slam', x, z, 0.8); }
    else if (k === 'joseon') { for (let i = 0; i < 4; i++) this.ring(x, y, z, [0xff9ac8, 0x8ae0ff, 0xffe27a, 0xa8f088][i], 1.55, 0.9, { wait: i * 0.22 }); this.light(x, y, z, 0xffc0dc, 1.3, 0.6, 1.3); }
    else if (k === 'chola') { this.ring(x, y, z, 0x6ad04a, 1.1, 0.9); this.ring(x, y, z, 0xd8a83a, 0.8, 0.8, { wait: 0.2 }); this.burst(x, y + 0.1, z, [0x6ad04a, 0xd8a83a], 14, 1, 0.03, 0.8); }
    else if (k === 'mongol') { for (let i = 0; i < 46; i++) { const a = R1() * TAU, r = R1() * 1.6; this.spark(x + Math.cos(a) * r, y + 0.9 + R1() * 0.9, z + Math.sin(a) * r, -Math.sin(a) * 1.5, -0.5, Math.cos(a) * 1.5, pick([0xffffff, 0xdceaff, 0xb8d0ea]), 0.032, 1.5, { g: 0.2, drag: 0.4, wait: R1() * 0.6, fl: y + 0.02 }); } this.ring(x, y, z, 0xdceaff, 1.7, 1.1); }
  }
  // one figure hits at arm's length: called at the very moment its arm comes down. solid = it hits a building
  strike(type, F, us, age, kingdom, owner, solid) {
    const { x, y, z, face } = F; if (!this.near(x, z)) return; const fx = Math.sin(face), fz = Math.cos(face), at = d => [x + fx * d, z + fz * d], H = y + 0.14 * us, [tx, tz] = at(0.26 * us), future = age >= 3, steel = future ? 0x7af4ff : 0xffffff;
    if (type === 'golem' || type === 'ogre') { const [gx, gz] = at(0.4 * us), gy = this.R.floor(gx, gz), big = type === 'golem', glow = big ? this.R.pcol[owner].getHex() : 0xffc27a; this.ring(gx, gy, gz, 0xfff2d0, big ? 1 : 0.75, 0.45); this.ring(gx, gy, gz, glow, big ? 1.35 : 0.95, 0.75, { wait: 0.06 }); this.chips(gx, gy + 0.06, gz, STONE, big ? 14 : 8, big ? 1.5 : 1.1, big ? 0.045 : 0.032); if (big) this.burst(gx, gy + 0.05, gz, [glow, 0xffffff], 8, 1.5, 0.022, 0.6, { long: 1.2 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; this.R.puff(gx + Math.cos(a) * 0.3, gy + 0.05, gz + Math.sin(a) * 0.3, pick(DUST), 0.12, 0.8, 0.2); } this.R.shake = Math.max(this.R.shake, big ? 0.16 : 0.09); this.sound('slam', x, z, big ? 1 : 0.7); }
    else if (type === 'tiger') { const [cx, cz] = at(0.14 * us), w = R1() < 0.5 ? 1 : -1; for (const i of [-1, 0, 1]) this.cut(cx, y + 0.16 * us + i * 0.045 * us, cz, face, i ? 0xffb04a : 0xfff0d0, 0.29 * us, 0.32, { way: w, tilt: 0.5 * w, up: 0, wait: (i + 1) * 0.02 }); }
    else if (type === 'galah') { const [gx, gz] = at(0.34 * us), gy = this.R.floor(gx, gz), w = R1() < 0.5 ? 1 : -1; for (const i of [-1, 0, 1]) this.cut(x + fx * 0.1, y + (0.42 + i * 0.07) * us, z + fz * 0.1, face, i ? 0xc8e0a0 : 0xffffff, 0.4 * us, 0.42, { way: w, tilt: 0.95 * w, up: 0.25, wait: (i + 1) * 0.03 }); this.ring(gx, gy, gz, 0xe8f4d0, 0.8, 0.5); for (let i = 0; i < 6; i++) this.R.puff(gx + R(0.5), gy + 0.06, gz + R(0.5), pick([0xe4ece0, 0xc8d4c4]), 0.1, 0.9, 0.2); }
    else if (type === 'minyak') { this.burst(tx, H, tz, [0x17131a, 0x2c2632, 0x5c5470], 9, 1.1, 0.03, 0.55, { solid: 1 }); this.cut(x + fx * 0.05, H, z + fz * 0.05, face, 0x6d6680, 0.28 * us, 0.3); this.ring(tx, y, tz, 0x4a3a66, 0.42, 0.5); }
    else if (type === 'duyung') { this.cut(x + fx * 0.05, H, z + fz * 0.05, face, 0x9af4ff, 0.34 * us, 0.34); this.burst(tx, Math.max(y, -0.08) + 0.04, tz, WATER, 10, 1.3, 0.026, 0.6, { g: 3.4 }); const w = this.R.floor(tx, tz) < 0; this.ring(tx, w ? -0.1 : y, tz, 0xffffff, 0.6, 0.6); if (w && !solid) { this.ring(tx, -0.1, tz, 0x4ad0e0, 0.9, 0.8, { wait: 0.1 }); this.ring(tx, -0.1, tz, 0xbfe4f0, 0.35, 0.7, { wait: 0.22 }); } } // a whirl pulls the boat down
    else if (type === 'ponti') { this.ring(tx, y + 0.12, tz, 0xc08aff, 0.55, 0.5); this.ring(tx, y + 0.2, tz, 0xf0e0ff, 0.35, 0.4, { wait: 0.08 }); for (let i = 0; i < 6; i++) this.spark(x + R(0.2), y + 0.2 * us, z + R(0.2), fx * 0.8 + R(0.5), 0.3 + R(0.3), fz * 0.8 + R(0.5), pick([0xe0c8ff, 0xb98aff, 0xffffff]), 0.045, 0.6, { g: -0.5, grow: 1.1, al: 0.7 }); }
    else if (type === 'spear') { this.spark(tx, H, tz, fx * 1.5, 0, fz * 1.5, steel, 0.02 * us, 0.2, { g: 0, long: 5, drag: 0 }); if (R1() < 0.6) this.burst(tx + fx * 0.06, H, tz + fz * 0.06, future ? [0x7af4ff, 0xffffff] : [0xffffff, 0xffe9a8], 3, 0.7, 0.012, 0.25, { long: 1.5 }); }
    else if (type === 'hero') { this.cut(x, H, z, face, 0xffd84a, 0.5 * us, 0.42); this.cut(x, H + 0.04, z, face, 0xffffff, 0.4 * us, 0.32, { wait: 0.05 }); this.ring(tx, y, tz, 0xffd84a, 0.6, 0.45); this.burst(tx, H, tz, GOLD, 8, 1.2, 0.02, 0.45, { long: 1.4 }); }
    else if (type !== 'shaman' && type !== 'ghost') { const horse = type === 'cavalry'; this.cut(x + fx * 0.04, H + (horse ? 0.1 * us : 0), z + fz * 0.04, face, type === 'pirate' ? 0xffe0b0 : steel, (horse ? 0.36 : 0.28) * us, 0.3); if (R1() < 0.35) this.burst(tx, H, tz, future ? [0x7af4ff, 0xffffff] : [0xffffff, 0xffe27a], 3, 0.8, 0.012, 0.25, { long: 1.5 }); if (horse) this.R.puff(x, y + 0.04, z, pick(DUST), 0.07, 0.5); }
    if (solid && R1() < 0.5) this.chips(tx, H, tz, WOOD, 2, 0.7, 0.02);
  }
  // the moment a weapon goes off
  fire(cls, x, y, z, a, age) {
    if (!this.near(x, z)) return; const fx = Math.sin(a), fz = Math.cos(a);
    if (cls === 'siege' && age < 2 || cls === 'b_ogre') return; const big = cls === 'siege' || cls === 'ship' || cls === 'mecha' || cls === 'cavalry', col = cls === 'mecha' || age >= 3 ? [0xffffff, 0x7af4ff] : [0xfff2c0, 0xffb03a], s = big ? 1 : 0.42;
    this.spark(x + fx * 0.16, y + 0.02, z + fz * 0.16, fx * 0.5, 0.05, fz * 0.5, col[0], 0.07 * s, 0.1, { g: 0, grow: 1.5 }); for (let i = 0; i < (big ? 5 : 1); i++) this.spark(x + fx * 0.18, y + 0.02, z + fz * 0.18, fx * 1.8 + R(0.7), R1() * 0.5, fz * 1.8 + R(0.7), col[1], 0.02 * (s + 0.4), 0.2, { g: 0, long: 1.6 });
  }
  // the dragon opens its mouth: a stream of fire, and the ground keeps burning for a while
  dragon(F, us, tx, tz) { if (!this.near(tx, tz)) return; this.breath.push({ F, us, tx, tz, t: 0, n: 0 }); if (this.breath.length > 6) this.breath.shift(); this.sound('fire', tx, tz); }
  burn(x, z, life = 1.8, r = 0.5) { if (this.flames.length < 14) this.flames.push({ x, z, t: 0, life, r }); }
  // something that flew comes down
  land(s) {
    const { bx: x, by: y, bz: z, kind, cls } = s; if (!this.near(x, z)) return; const h = this.R.map.pick(x, z), wet = h >= 0 && this.R.map.isWater(h);
    if (kind === 'ball') { if (cls === 'b_laut') { this.splash(x, z, 18, 1.2); this.burst(x, y + 0.1, z, WATER, 12, 1.4, 0.045, 0.7, { g: 3 }); this.ring(x, y, z, 0x6ad8ff, 0.8, 0.5); this.sound('splash', x, z); } else if (cls === 'b_ogre') { this.ring(x, y, z, 0xfff2d0, 0.85, 0.5); this.chips(x, y + 0.06, z, STONE, 14, 1.5, 0.045); this.R.shake = Math.max(this.R.shake, 0.12); this.sound('slam', x, z, 0.8); } else if (wet) { this.splash(x, z, 16, 1.1); this.sound('splash', x, z, 0.8); } else { this.boom(x, y, z, cls === 'b_garuda' ? 1.25 : cls === 'mecha' ? 1.15 : 0.9, cls === 'mecha' ? [0xffffff, 0x7af4ff, 0x3a9af0] : FIRE); if (cls === 'b_garuda') this.burn(x, z, 1.2, 0.3); this.chips(x, y + 0.05, z, [0x8a7d6c, 0xa98d60], 5, 1.1, 0.028); this.sound('blast', x, z, 0.7); } }
    else if (wet) this.burst(x, -0.05, z, WATER, 3, 0.45, 0.018, 0.4);
    else if (cls === 'shaman') { const c = MAGIC[s.kingdom] || MAGIC.wild; this.ring(x, y, z, c[0], 0.45, 0.5); this.burst(x, y + 0.05, z, [...c, 0xffffff], 7, 0.7, 0.026, 0.6, { g: -0.6, drag: 2 }); }
    else if (s.elf) this.burst(x, y + 0.05, z, [0xfff2a8, 0xffa8d8, 0xffffff], 4, 0.5, 0.022, 0.7, { g: 0.5, drag: 2 });
    else if (kind === 'ray') this.burst(x, y + 0.05, z, [0x7af4ff, 0xffffff], 4, 0.9, 0.014, 0.3, { long: 1.5 });
    else if (kind === 'bullet') this.burst(x, y + 0.03, z, [0xffe9a8, 0xd8c8a0], 3, 0.8, 0.013, 0.3, { long: 1 });
    else if (R1() < 0.5) this.burst(x, y + 0.02, z, DUST, 2, 0.35, 0.016, 0.35);
  }
  // a building comes down: it shakes, leans and sinks into its own dust. War = fire as well. Rubble stays for a while
  collapse(o, war) {
    const { x, y, z, geo, m, type, wall } = o; if (this.falling.length >= 14 || !this.near(x, z)) return; const h = this.R.map.pick(x, z), wet = h >= 0 && this.R.map.isWater(h), big = type === 'istana' ? 2 : type === 'kota' ? 1.5 : wall ? 0.5 : 1;
    const mesh = new THREE.Mesh(geo, this.R.matV); mesh.matrixAutoUpdate = false; mesh.castShadow = true; mesh.matrix.copy(m); mesh.frustumCulled = false; this.R.scene.add(mesh); this.falling.push({ mesh, m, x, y, z, t: 0, life: 1.1 + big * 0.35, big, war, wet, wall, hex: o.hex, top: o.top || 0.6, a: R1() * TAU });
    if (war) { this.boom(x, y + 0.15, z, big); this.chips(x, y + 0.3, z, WOOD, Math.round(14 * big), 1.6, 0.045); this.sound('blast', x, z); } else this.chips(x, y + 0.2, z, WOOD, 8, 1, 0.035); this.R.shake = Math.max(this.R.shake, big * 0.14);
  }
  fallStep(dt) {
    for (const f of this.falling) {
      f.t += dt; const u = Math.min(1, f.t / f.life), k = u * u, sh = (1 - u) * 0.035, w = 0.5 * Math.min(1, f.big); s3.set(1, 1 - k * 0.45, 1); q4.setFromAxisAngle(v3.set(Math.cos(f.a), 0, Math.sin(f.a)), k * 0.34); m4.compose(v3.set(f.x + R(sh), f.y - k * (f.top * 0.75 + 0.1), f.z + R(sh)), q4, s3); f.mesh.matrix.copy(m4).multiply(T4.makeTranslation(-f.x, -f.y, -f.z)).multiply(f.m); f.mesh.matrixWorldNeedsUpdate = true;
      f.n = (f.n || 0) + dt * 26 * Math.max(0.6, f.big); while (f.n >= 1) { f.n--; const a = R1() * TAU, r = w * (0.7 + u * 0.7); this.R.puff(f.x + Math.cos(a) * r, f.y + 0.05 + R1() * 0.15, f.z + Math.sin(a) * r, pick([0x8d8375, 0xb8a27c, 0x6a625a]), 0.17 + R1() * 0.12, 1.3, 0.3); }
      if (f.war && f.big >= 1.5 && R1() < dt * 5) this.boom(f.x + R(0.8), f.y + R1() * f.top * 0.6, f.z + R(0.8), 0.8);
      if (u >= 1) { this.R.scene.remove(f.mesh); this.R.shake = Math.max(this.R.shake, f.big * 0.2); this.sound('slam', f.x, f.z, Math.min(1, 0.5 * f.big + 0.2)); if (f.wet) this.splash(f.x, f.z, 20, 1.4); else { this.ring(f.x, f.y, f.z, 0xe8d8b0, 0.8 + f.big * 0.5, 0.7); if (f.war) this.burn(f.x, f.z, f.wall ? 1.4 : 4, f.wall ? 0.25 : 0.42 * Math.min(1.3, f.big)); if (this.ruins.length < 20) { const g = new THREE.Mesh(this.rub, this.R.matV), s = f.wall ? 0.5 : f.big > 1 ? 1.45 : 1.1; g.scale.setScalar(s); g.rotation.y = f.a; g.position.set(f.x, f.y, f.z); g.receiveShadow = g.castShadow = true; this.R.scene.add(g); this.ruins.push({ g, t: 0, y: f.y, x: f.x, z: f.z, hex: f.hex, wall: f.wall, big: f.big }); } } }
    }
    this.falling = this.falling.filter(f => f.t < f.life); if (!this.ruins.length) return; const used = new Set(); for (const p of this.R.place.values()) if (!p.wall) used.add(p.hex);
    this.ruins = this.ruins.filter(r => { r.t += dt; if (r.t < 7 && R1() < dt * 5) this.R.puff(r.x + R(0.5), r.y + 0.12, r.z + R(0.5), 0x4a4642, 0.1, 1.8, 0.45); r.g.position.y = r.y - Math.max(0, r.t - 18) * 0.12; if (r.t < 20 && (r.wall || !used.has(r.hex))) return true; this.R.scene.remove(r.g); return false; });
  }
  // good and bad moments of the match. x, y, z = the ground there, c = colour of the player
  moment(k, x, y, z, c = 0xffd84a) {
    if (!this.near(x, z)) return;
    if (k === 'built') { this.ring(x, y, z, 0xffe27a, 1.05, 0.7); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; this.spark(x + Math.cos(a) * 0.62, y + 0.05, z + Math.sin(a) * 0.62, 0, 0.55 + R1() * 0.5, 0, pick(GOLD), 0.024, 0.9, { g: 0.3 }); } }
    else if (k === 'fixed') { this.ring(x, y, z, 0x9af08a, 0.95, 0.7); for (let i = 0; i < 10; i++) this.spark(x + R(1), y + 0.1 + R1() * 0.4, z + R(1), 0, 0.4, 0, pick([0x9af08a, 0xffffff]), 0.022, 0.8, { g: 0 }); }
    else if (k === 'trained') { this.ring(x, y, z, c, 0.6, 0.5); this.burst(x, y + 0.08, z, [c, 0xffffff], 6, 0.7, 0.02, 0.5); }
    else if (k === 'join') { this.ring(x, y, z, c, 0.75, 0.6); this.ring(x, y, z, 0xffffff, 0.5, 0.5, { wait: 0.1 }); }
    else if (k === 'learn') { this.light(x, y, z, 0x8ad8ff, 1.5, 0.4, 1.1); for (let i = 0; i < 12; i++) this.spark(x + R(0.9), y + 0.2 + R1() * 0.5, z + R(0.9), 0, 0.6, 0, pick([0x8ad8ff, 0xffffff]), 0.022, 1, { g: 0 }); }
    else if (k === 'taken') { this.light(x, y, z, c, 1.9, 0.5, 1.5); this.ring(x, y, z, c, 1.1, 0.8); this.burst(x, y + 0.2, z, [c, 0xffffff, 0xffe27a], 16, 1.5, 0.026, 0.9, { long: 0.8 }); }
    else if (k === 'age' || k === 'win') { this.light(x, y, z, 0xffe27a, 3, 0.8, 2.2); this.ring(x, y, z, 0xffd84a, 1.7, 1); this.ring(x, y, z, c, 2.3, 1.3, { wait: 0.15 }); for (let j = 0; j < 5; j++) this.star(x + R(2.2), y + 1.3 + R1() * 0.9, z + R(2.2), pick([c, 0xffd84a, 0xff7a5a, 0x8ad8ff, 0xffffff]), 0.25 + j * 0.28); }
    else if (k === 'fallen') { this.light(x, y, z, 0xfff2c0, 1.4, 0.25, 1.4); this.burst(x, y + 0.15, z, GOLD, 12, 0.8, 0.02, 1, { g: -0.3, drag: 1.4 }); }
    else if (k === 'ruin') { this.boom(x, y + 0.1, z, 1.2); this.chips(x, y + 0.25, z, WOOD, 20, 1.6, 0.045); this.burn(x, z, 2.6, 0.55); }
    else if (k === 'coins') this.burst(x, y + 0.25, z, [0xffd02a, 0xfff0a0], 9, 0.9, 0.024, 0.7);
    else if (k === 'wake') { this.ring(x, y, z, 0xffc27a, 2.2, 0.9); this.ring(x, y, z, 0xffffff, 1.5, 0.7, { wait: 0.12 }); this.chips(x, y + 0.1, z, STONE, 18, 2, 0.05); }
    else if (k === 'place') { this.ring(x, y, z, 0xf0e0b8, 0.85, 0.5, { al: 0.7 }); this.chips(x, y + 0.04, z, DUST, 6, 0.7, 0.022); }
  }
  star(x, y, z, c, wait = 0) { for (let i = 0; i < 16; i++) { const a = R1() * TAU, b = Math.acos(R(2)), s = 1.15; this.spark(x, y, z, Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s, i % 4 ? c : 0xffffff, 0.024, 0.85, { g: 0.9, drag: 1.6, long: 1, wait }); } }
  step(dt) {
    dt = Math.min(dt, 0.1);
    for (const b of this.breath) { b.t += dt; if (b.t > 0.85 || b.F.x === undefined) continue; const { F, us } = b, sx = Math.sin(F.face), sz = Math.cos(F.face), x = F.x + sx * 0.44 * us, y = (F.y || 0) + 0.47 * us, z = F.z + sz * 0.44 * us, gy = this.R.floor(b.tx, b.tz), T = 0.42; b.n += dt * 170;
      while (b.n >= 1) { b.n--; const w = 0.35 + R1() * 0.3; this.spark(x, y, z, (b.tx - x) / T + R(w) * 2, (gy + 0.12 - y) / T + R(w), (b.tz - z) / T + R(w) * 2, pick(FIRE), 0.115 * (0.5 + R1() * 0.8), T * (0.9 + R1() * 0.35), { g: 0, drag: 0.2, grow: 1.1, c2: 0xd83a10, al: 0.9 }); }
      if (!b.lit && b.t > 0.38) { b.lit = true; this.burn(b.tx, b.tz); this.ring(b.tx, gy, b.tz, 0xffb03a, 0.95, 0.5); } }
    this.breath = this.breath.filter(b => b.t < 0.85);
    for (const f of this.flames) { f.t += dt; const u = 1 - f.t / f.life; f.n = (f.n || 0) + dt * 75 * Math.max(0.2, u); const y = this.R.floor(f.x, f.z); while (f.n >= 1) { f.n--; const a = R1() * TAU, r = Math.sqrt(R1()) * f.r; this.spark(f.x + Math.cos(a) * r, y + 0.04, f.z + Math.sin(a) * r, R(0.1), 0.45 + R1() * 0.5, R(0.1), pick(FIRE), 0.085 * (0.45 + R1() * 0.4 + u * 0.4), 0.55, { g: 0, c2: 0xc83210 }); if (R1() < 0.06) this.R.puff(f.x + Math.cos(a) * r, y + 0.35, f.z + Math.sin(a) * r, 0x4a4440, 0.09, 1.1, 0.5); } }
    this.fallStep(dt); this.flames = this.flames.filter(f => f.t < f.life); for (const p of [this.sparks, this.rings, this.cuts, this.lights]) p.draw(dt);
  }
}
