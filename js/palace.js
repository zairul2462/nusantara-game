// The big palace on four tiles: the great hall at the back, two open side halls, a courtyard in the middle, a wall and a gate.
// Every nation has its own things in the courtyard (court.js puts the people there). The roofs of the side halls are a model of their own (userData.roof), so they can fade away when you look inside.
// Space here: 1 = 1 on the map, middle of the four tiles = 0,0, front = +z. Side halls at x -1.15 and 1.15, courtyard z 0.2 to 1.9.
import * as THREE from 'three';
import { Kit, K } from './kit.js';
import { EMP, tools } from './empire2.js';
import { hipRoof, drum, anvil, embers, target, spears, dummy, books, bloom, pine, FRUIT } from './props.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => ({ x, y, z }), GOLD = K.gold, GLOW = 0x5af4ff, S3 = Math.sqrt(3) / 2;
const OLD = { melaka: { wall: 0x9a6236, post: 0x4d3222, roof: ['attap', 'tile'], c1: 0xe8b42c, c2: 0x2a6a4a, gab: 0xb8402e }, ayutthaya: { wall: 0xb8683c, post: 0x7a2a22, roof: ['attap', 'siam'], c1: 0xc8322a, c2: 0xe6b03c, gab: 0xa82c26 }, japan: { wall: 0xe8dfcc, post: 0x3f2e26, roof: ['kaya', 'slate'], c1: 0xb8302a, c2: 0x2e3a5e, gab: 0xf2ece0 } };
const GROUND = { melaka: 0xcdb183, ayutthaya: 0xd8c49a, japan: 0xcfc8b6, majapahit: 0xc08a64, khmer: 0xcdb48a, daiviet: 0xc4a884, ming: 0xcfc8ba, joseon: 0xd4c4a2, chola: 0xd2ac80, mongol: 0x9fb062 };
const WATER = 0x4fa8bc, BRASS = 0xc8923a;

// is this place on the four tiles (f = how much of each tile)
export const inside4 = (x, z, f = 0.95) => [[0, -1.5], [S3, 0], [-S3, 0], [0, 1.5]].some(([a, b]) => { const u = Math.abs(x - a) / f, v = Math.abs(z - b) / f; return u <= S3 && v + u / (2 * S3) <= 1; });
// puts finished models together into one
function join(list) {
  let n = 0; for (const [g] of list) n += g.attributes.position.count; const P = new Float32Array(n * 3), C = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [g, m] of list) { const a = g.attributes, c = a.position.count; nm.getNormalMatrix(m); for (let i = 0; i < c; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m); P.set([v.x, v.y, v.z], (o + i) * 3); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], (o + i) * 3); } C.set(a.color.array, o * 3); o += c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
const place = (x, y, z, ry, sx, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));

// what the two side halls and the yard are made of
function style(k, age) {
  const e = OLD[k], i = age ? 1 : 0, E = EMP[k], q = v => Array.isArray(v) ? v[i] : v, S = e ? { wall: e.wall, post: e.post, mat: e.roof[i], c1: e.c1, c2: e.c2, gab: e.gab, stone: 0xb8ae9c } : { wall: q(E.wall), post: q(E.post), mat: q(E.grand), c1: E.c1, c2: E.c2, gab: q(E.gable), stone: q(E.stone) };
  if (age === 2) { S.post = 0x434a52; S.trim = BRASS; } else if (age === 3) { S.wall = 0xf2f0ea; S.post = 0xdfe3e6; S.mat = 'solar'; S.trim = GLOW; S.stone = 0xe6e8e4; } else S.trim = age ? GOLD : K.dark; return S;
}
const FL = 0.05; // floor of a side hall
// a side hall: raised floor, posts, back wall with hangings. r gets the roof
function wing(b, r, k, age, side, S) {
  const x = side * 1.15, z = -0.05, w = 0.92, d = 0.62, h = 0.27; b.box(S.stone, x, 0, z, w + 0.08, FL * 0.6, d + 0.08); b.box(age === 3 ? 0xf6f6f2 : k === 'japan' ? 0xb8a878 : k === 'mongol' ? 0xb84a3a : 0xb0824e, x, FL * 0.6, z, w + 0.03, FL * 0.4, d + 0.03);
  b.box(S.wall, x, FL, z - d / 2 + 0.012, w, h, 0.022, { s0: 1, s1: 0.86 }); b.box(S.wall, x + side * (w / 2 - 0.012), FL, z - 0.09, 0.022, h, d - 0.2, { s0: 1, s1: 0.86 });
  for (const q of [-1, 0, 1]) { b.box(S.post, x + q * (w / 2 - 0.02), FL, z + d / 2 - 0.02, 0.03, h, 0.03); b.box(S.trim, x + q * (w / 2 - 0.02), FL + h * 0.86, z + d / 2 - 0.02, 0.04, 0.02, 0.04); } b.box(S.post, x - side * (w / 2 - 0.02), FL, z - d / 2 + 0.03, 0.03, h, 0.03);
  for (const q of [-0.33, 0, 0.33]) { b.box(q ? S.c1 : S.c2, x + q * w, FL + 0.04, z - d / 2 + 0.026, 0.13, h * 0.74, 0.006); b.box(S.trim, x + q * w, FL + 0.04 + h * 0.74, z - d / 2 + 0.028, 0.15, 0.012, 0.01); b.box(q ? S.c2 : S.c1, x + q * w, FL + 0.12, z - d / 2 + 0.031, 0.05, 0.05, 0.003, { rz: PI / 4 }); }
  b.stairs(x, FL, z + d / 2 + 0.03, 0.26, 2, 0.03, S.stone);
  // the roof
  const y = FL + h - 0.006, W = w + 0.17, D = d + 0.2; r.box(S.post, x, y - 0.012, z + d / 2 - 0.02, w + 0.04, 0.022, 0.026);
  if (k === 'mongol' && age < 3) { const n = 16, c = [0xf2ecdc, S.c1]; for (let i = 0; i < n; i++) { const a = i / n * TAU, e = (i + 1) / n * TAU, R = (t, u) => V(x + Math.cos(t) * W * 0.56 * u, y + (1 - u) * 0.26, z + Math.sin(t) * D * 0.6 * u); r.quad(R(a, 1), R(e, 1), R(e, 0.5), R(a, 0.5), c[i % 2], 0.95, 1.02); r.tri(R(a, 0.5), R(e, 0.5), R(0, 0), c[i % 2], 1.02); r.tri(R(a, 1), R(e, 1), V((R(a, 1).x + R(e, 1).x) / 2, y - 0.045, (R(a, 1).z + R(e, 1).z) / 2), 0xe0a83c, 1); } r.cone(GOLD, x, y + 0.25, z, 0.02, 0.07, 6); return; }
  if (!OLD[k] && age < 2) { tools(r, k, !!age).roof(x, y, z, W, D, 0.23, 0, { g: 1, mat: S.mat }); return; }
  if (k === 'japan' || k === 'joseon' || k === 'ming') { hipRoof(r, { x, y, z, w: W, d: D, h: 0.13, mat: S.mat, tx: 0.64, tz: 0.42, lift: 0.04, trim: S.trim }); r.roof({ x, y: y + 0.12, z, len: W * 0.64, dep: D * 0.44, h: 0.13, mat: S.mat, trim: S.trim, gable: S.gab, horn: 0, flare: 0.02 }); }
  else { const mal = k === 'melaka'; r.roof({ x, y, z, len: W, dep: D, h: 0.24, mat: S.mat, trim: S.trim, gable: S.gab, horn: mal ? 0.09 : 0.06, flare: mal ? 0.07 : 0.02 }); r.roof({ x, y: y + 0.13, z, len: W * 0.62, dep: D * 0.6, h: 0.2, mat: S.mat, trim: S.trim, gable: S.gab, horn: mal ? 0.08 : 0.06, flare: 0.04 }); if (k === 'ayutthaya' || k === 'khmer') r.lathe(S.trim, x, y + 0.31, z, [[0.034, 0], [0.014, 0.035], [0.0006, 0.13]], 7); }
}

// ---------- small things that stand in the yards ----------
const pool = (b, x, z, rx, rz, rim, lily = 0) => { b.pad(rim, x, z, rx, rz, 0.03, 16, 0.02); b.pad(WATER, x, z, rx * 0.87, rz * 0.85, 0.036, 16, 0.02); for (let i = 0; i < lily; i++) { const a = i * 2.4 + 0.5, u = x + Math.cos(a) * rx * 0.62, w = z + Math.sin(a) * rz * 0.6; b.cyl(0x4c9040, u, 0.037, w, 0.032, 0.004, 7); if (i % 2) b.lathe(0xf2a0bc, u, 0.041, w, [[0.004, 0], [0.018, 0.016]], 6); } };
const mat = (b, x, z, w, d, c, e, y = 0.016) => { b.box(e, x, y, z, w, 0.005, d); b.box(c, x, y + 0.004, z, w * 0.88, 0.004, d * 0.84); };
const table = (b, x, z, w, d, y = 0, h = 0.055, c = 0x7a4a2a) => { b.box(c, x, y + h, z, w, 0.012, d); for (const p of [-1, 1]) for (const q of [-1, 1]) b.box(c, x + p * (w / 2 - 0.012), y, z + q * (d / 2 - 0.012), 0.014, h, 0.014); };
const gong = (b, x, z, y = 0, s = 1) => b.at(x, y, z, 0, () => { for (const q of [-1, 1]) b.box(0x6a2a1e, q * 0.07, 0, 0, 0.016, 0.17, 0.03); b.box(0x6a2a1e, 0, 0.16, 0, 0.18, 0.018, 0.03); b.tube(0xd0983a, [0, 0.085, -0.006], [0, 0.085, 0.008], 0.052, 0.052, 12); b.blob(0xf0c060, 0, 0.085, 0.012, 0.016, 0.016, 0.008, 0); }, s);
const throne = (b, x, z, y, S, k) => { b.box(S.c1, x, y, z, 0.3, 0.018, 0.2); b.box(S.trim, x, y + 0.018, z, 0.24, 0.02, 0.16); if (k === 'mongol') { b.box(0xf2ecdc, x, y + 0.038, z, 0.16, 0.03, 0.1); return; } b.box(GOLD, x, y + 0.038, z - 0.05, 0.13, 0.15, 0.018, { tx: 0.7 }); b.box(S.c1, x, y + 0.05, z - 0.039, 0.09, 0.1, 0.006); b.box(GOLD, x, y + 0.038, z, 0.13, 0.03, 0.09); for (const q of [-1, 1]) { b.box(GOLD, x + q * 0.06, y + 0.06, z, 0.014, 0.04, 0.09); b.cyl(S.trim, x + q * 0.13, y + 0.018, z - 0.04, 0.007, 0.2, 5); b.cone(k === 'joseon' || k === 'ming' ? 0xd8382a : 0xf6d23c, x + q * 0.13, y + 0.2, z - 0.04, 0.05, 0.035, 10); } };
const pillarLamp = (b, x, z, S, age) => { b.box(S.stone, x, 0, z, 0.05, 0.02, 0.05); b.cyl(age > 1 ? 0x434a52 : S.post, x, 0.02, z, 0.009, 0.15, 5); b.lathe(age === 3 ? GLOW : 0xffc860, x, 0.17, z, [[0.012, 0], [0.026, 0.014], [0.026, 0.036], [0.01, 0.05]], 8); b.cone(S.trim, x, 0.218, z, 0.028, 0.024, 6); };
const loom = (b, x, z, c, y = 0) => b.at(x, y, z, 0, () => { for (const q of [-1, 1]) for (const p of [-1, 1]) b.box(0x6a4426, q * 0.08, 0, p * 0.06, 0.014, p < 0 ? 0.13 : 0.06, 0.014); b.quad(V(-0.07, 0.055, 0.06), V(0.07, 0.055, 0.06), V(0.07, 0.12, -0.06), V(-0.07, 0.12, -0.06), c, 1); b.quad(V(-0.07, 0.066, 0.04), V(0.07, 0.066, 0.04), V(0.07, 0.073, 0.03), V(-0.07, 0.073, 0.03), GOLD, 1); });

// x, z of the yards: C the middle, D front left, E front right. R = right side hall
const YARD = {
  melaka(b, S) { // spice shop, silat mat, a round place for sepak raga, weaving
    for (let i = 0; i < 3; i++) { const x = 0.88 + i * 0.27; table(b, x, 0.0, 0.2, 0.1, FL); for (let j = 0; j < 3; j++) b.lathe(0x9a6a34, x - 0.06 + j * 0.06, FL + 0.067, 0, [[0.02, 0], [0.027, 0.018]], 8), b.blob([0xd8882a, 0x8a3a1c, 0xe8c83c, 0x5a7a2a, 0xb82a1e, 0x3a2a1c, 0xe0d0a0, 0xc86a1e, 0x9a9a3a][i * 3 + j], x - 0.06 + j * 0.06, FL + 0.086, 0, 0.022, 0.014, 0.022, 0.05); } for (let i = 0; i < 6; i++) b.sack(0.78 + i * 0.13, -0.26, FL, i % 2 ? 0xd8c8a0 : 0xb89a68); b.jar(1.52, -0.2, 1.3, 0x3a6a8a, FL);
    mat(b, 0, 0.55, 0.78, 0.62, 0xc83a2e, 0xe8b83c); gong(b, -0.46, 0.36); drum(b, 0.46, 0.4, -0.6, 0x7a4a26, 0.7);
    b.pad(0xe6d3a2, -0.45, 1.42, 0.3, 0.3, 0.02, 16, 0.02); loom(b, 0.36, 1.3, 0xb82a4a); loom(b, 0.62, 1.34, 0x2a5a8a); b.palm(0.76, 1.8, 0.5); b.palm(-0.78, 1.82, 0.46, -0.05);
  },
  ayutthaya(b, S) { // stage for the masked dance, bath of the elephants, floating market, boxing ring
    b.box(0xa82c26, 1.15, FL, -0.12, 0.72, 0.014, 0.34); pool(b, 0, 0.62, 0.44, 0.34, 0xd8cdb4, 3);
    pool(b, -0.44, 1.44, 0.36, 0.3, 0xc8b890, 2); for (const x of [0.24, 0.66]) for (const z of [1.2, 1.62]) { b.cyl(x < 0.4 === z < 1.4 ? 0xc8322a : 0x2a5aa8, x, 0, z, 0.012, 0.13, 6); } b.box(0xe6d6b0, 0.45, 0.014, 1.41, 0.42, 0.01, 0.42); for (const y of [0.06, 0.1]) { for (const z of [1.2, 1.62]) b.beam(0xf6efe0, [0.24, y, z], [0.66, y, z], 0.006); for (const x of [0.24, 0.66]) b.beam(0xf6efe0, [x, y, 1.2], [x, y, 1.62], 0.006); }
    bloom(b, -0.78, 1.84, 0.8, [0xf6d23c, 0xf8e06a, 0xe8b82c]); bloom(b, 0.78, 1.86, 0.8, [0xf6d23c, 0xf8e06a, 0xe8b82c]);
  },
  japan(b, S) { // tea house, training floor, raked garden, big drums
    for (let i = 0; i < 6; i++) b.box(i % 2 ? 0xc8bc82 : 0xbcb076, 0.86 + (i % 3) * 0.29, FL, i < 3 ? -0.2 : 0.06, 0.28, 0.005, 0.25); table(b, 1.1, -0.06, 0.2, 0.12, FL, 0.03, 0x4a2a1c); b.lathe(0x2a2c30, 1.4, FL, -0.14, [[0.03, 0], [0.036, 0.02], [0.02, 0.036]], 8);
    b.box(0xc89a62, 0, 0.012, 0.55, 0.86, 0.012, 0.6); for (let i = 0; i < 8; i++) b.box(0x9a7242, -0.4 + i * 0.114, 0.022, 0.55, 0.005, 0.004, 0.6); spears(b, -0.5, 0.3, 4, 0.5, 0.2);
    b.box(0xf0ece0, -0.46, 0.012, 1.42, 0.56, 0.01, 0.5); for (let i = 0; i < 9; i++) b.box(0xd8d2c0, -0.46, 0.022, 1.2 + i * 0.055, 0.54, 0.003, 0.008); for (const [x, z, s] of [[-0.62, 1.32, 1], [-0.36, 1.5, 0.75], [-0.56, 1.56, 0.5]]) { b.blob(0x7a7a72, x, 0.03, z, 0.055 * s, 0.05 * s, 0.045 * s, 0.25); b.pad(0x7a9a4a, x, z, 0.075 * s, 0.065 * s, 0.025, 8); }
    for (const x of [0.3, 0.52]) drum(b, x, 1.28, 0, 0xb8302a, 1); drum(b, 0.7, 1.4, -0.4, 0x3a2a22, 0.7); bloom(b, -0.78, 1.84, 0.9); pine(b, 0.78, 1.84, 0.7);
  },
  majapahit(b, S) { // shadow play, gamelan, keris forge, batik
    b.box(0x6a3a1e, 1.15, FL, -0.16, 0.6, 0.03, 0.05); b.box(0xfff2cc, 1.15, FL + 0.03, -0.17, 0.52, 0.17, 0.008); for (const q of [-1, 1]) b.box(0x8a2a1e, 1.15 + q * 0.28, FL + 0.02, -0.17, 0.03, 0.2, 0.03); b.box(0xc8903c, 1.15, FL + 0.2, -0.17, 0.6, 0.024, 0.034); b.lathe(0xffb43a, 1.15, FL + 0.17, -0.2, [[0.02, 0], [0.026, 0.014], [0.0006, 0.04]], 7);
    mat(b, 0, 0.6, 0.9, 0.5, 0x8a2a24, 0xd8a83c); for (const x of [-0.3, -0.1, 0.12]) { b.box(0x7a2a1c, x, 0.02, 0.42, 0.15, 0.035, 0.06); for (let i = 0; i < 6; i++) b.box(0xe0a840, x - 0.058 + i * 0.023, 0.055, 0.42, 0.017, 0.007, 0.05); } for (let i = 0; i < 3; i++) gong(b, 0.33, 0.34 + i * 0.0, 0, 1.1 - i * 0.1);
    anvil(b, -0.5, 1.34); b.box(0x8a4426, -0.68, 0, 1.22, 0.13, 0.09, 0.12); embers(b, -0.68, 0.095, 1.22, 0.09, 0.08); for (let i = 0; i < 3; i++) b.box(0xb8bcc4, -0.36 + i * 0.03, 0.02, 1.54, 0.008, 0.1, 0.004, { rz: 0.1 * i });
    for (const [z, a, c] of [[1.24, 0x6a3a1e, 0xe0b070], [1.46, 0x2a4a6a, 0xe8d8b0]]) { for (const q of [0.28, 0.68]) b.cyl(K.bamboo, q, 0, z, 0.008, 0.17, 5); b.beam(K.bamboo, [0.26, 0.165, z], [0.7, 0.165, z], 0.012); b.box(a, 0.48, 0.045, z, 0.32, 0.115, 0.004); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) b.box(c, 0.36 + i * 0.06, 0.07 + j * 0.05, z + 0.003, 0.02, 0.02, 0.002, { rz: PI / 4 }); }
  },
  khmer(b, S) { // stone carvers, dance floor, lotus pools
    for (const [x, h] of [[0.9, 0.13], [1.18, 0.17]]) { b.box(0xb8a684, x, FL, -0.1, 0.12, h, 0.1); b.box(0xd0c0a0, x, FL + h * 0.3, -0.047, 0.08, h * 0.6, 0.012); b.blob(0xd0c0a0, x, FL + h * 0.75, -0.04, 0.02, 0.024, 0.01, 0); } for (let i = 0; i < 6; i++) b.box(0xc4b494, 1.36 + (i % 3) * 0.07, FL + Math.floor(i / 3) * 0.04, -0.2 + (i % 2) * 0.02, 0.06, 0.038, 0.06);
    b.box(0xb4946a, 0, 0.01, 0.55, 0.88, 0.02, 0.62); b.box(0xd8bc8e, 0, 0.026, 0.55, 0.78, 0.01, 0.52); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.blob(0xe8a0b0, Math.cos(a) * 0.2, 0.038, 0.55 + Math.sin(a) * 0.15, 0.035, 0.004, 0.022, 0); } b.cyl(0xe8a0b0, 0, 0.034, 0.55, 0.05, 0.005, 10);
    pool(b, -0.46, 1.42, 0.34, 0.32, 0xcab690, 9); pool(b, 0.46, 1.42, 0.34, 0.32, 0xcab690, 9);
  },
  daiviet(b, S) { // lantern makers, water puppets, stick training, bamboo dance
    table(b, 1.12, -0.02, 0.5, 0.12, FL); const L = [0xe83a2a, 0xf2b83a, 0x3a9a6a, 0xe86aa0, 0x4a7ac8, 0xf28a2a]; for (let i = 0; i < 6; i++) { b.beam(K.dark, [0.8 + i * 0.13, FL + 0.27, 0.12], [0.8 + i * 0.13, FL + 0.23, 0.12], 0.004); b.lathe(L[i], 0.8 + i * 0.13, FL + 0.17, 0.12, [[0.012, 0], [0.034, 0.02], [0.034, 0.036], [0.012, 0.056]], 8); }
    b.box(0x7a4630, 0, 0, 0.6, 0.94, 0.05, 0.56); b.box(WATER, 0, 0.044, 0.6, 0.86, 0.01, 0.48); for (const q of [-1, 0, 1]) b.box(0x8a2a1e, q * 0.32, 0.05, 0.36, 0.02, 0.15, 0.02); b.quad(V(-0.32, 0.055, 0.366), V(0.32, 0.055, 0.366), V(0.32, 0.17, 0.366), V(-0.32, 0.17, 0.366), 0x3a8a5a, 0.9); b.roof({ x: 0, y: 0.19, z: 0.34, len: 0.76, dep: 0.16, h: 0.07, mat: 'river', trim: 0x7c3024, gable: 0xc8a870, horn: 0.05, flare: 0.05 });
    spears(b, -0.72, 1.24, 5, 0.7, 0.2); dummy(b, -0.24, 1.18); for (const q of [-1, 1]) { b.beam(0xb8a052, [0.26, 0.02, 1.4 + q * 0.13], [0.7, 0.02, 1.4 + q * 0.13], 0.016); }
  },
  ming(b, S) { // the great exam, kung fu, writing on a long paper, lion dance
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = 0.84 + i * 0.2, z = -0.18 + r * 0.2; table(b, x, z, 0.12, 0.06, FL, 0.035, 0x6a2a1c); b.box(0xf8f2e0, x, FL + 0.047, z, 0.05, 0.003, 0.035); b.box(0x1c1a1a, x + 0.045, FL + 0.047, z, 0.015, 0.008, 0.02); }
    b.box(0xd8d2c2, 0, 0.012, 0.55, 0.86, 0.01, 0.66); b.tube(0x1c1a22, [0, 0.022, 0.55], [0, 0.0235, 0.55], 0.14, 0.14, 20); b.tube(0xf4f0e6, [0, 0.0236, 0.55], [0, 0.025, 0.55], 0.12, 0.12, 20); spears(b, -0.52, 0.3, 5, 0.4, 0.22); spears(b, 0.52, 0.3, 5, -0.4, 0.22);
    b.box(0xfaf4e4, -0.46, 0.016, 1.42, 0.3, 0.004, 0.52); for (let i = 0; i < 4; i++) { const z = 1.24 + i * 0.11; for (const [x, w, d, r] of [[0, 0.09, 0.013, 0.1], [0.01, 0.013, 0.07, 0], [-0.03, 0.05, 0.011, 0.7], [0.03, 0.05, 0.011, -0.6]]) b.box(0x1c1a1a, -0.46 + x, 0.02, z + (i % 2) * 0.004, w, 0.002, d, { ry: r + i }); }
    mat(b, 0.46, 1.42, 0.46, 0.5, 0xb8281e, 0xe8b83c); drum(b, 0.74, 1.24, -0.6, 0xc8281e, 0.9); for (const q of [-1, 1]) for (let i = 0; i < 2; i++) { b.beam(0x7a2a1c, [q * 0.8, 0.22, 1.1 + i * 0.5], [q * 0.8, 0.0, 1.1 + i * 0.5], 0.01); b.blob(0xd8281e, q * 0.8, 0.2, 1.1 + i * 0.5, 0.034, 0.03, 0.034, 0); }
  },
  joseon(b, S) { // star room, drum dance, kimchi jars, archery
    b.lathe(0x8a5a2a, 1.15, FL, -0.1, [[0.07, 0], [0.05, 0.02], [0.02, 0.05]], 8); for (const [rx, rz] of [[0, 0], [1.1, 0], [0.5, 1.2]]) { const c = Math.cos, s = Math.sin; for (let i = 0; i < 16; i++) { const P = a => { let x = c(a) * 0.075, y = s(a) * 0.075, z = 0; [y, z] = [y * c(rx) - z * s(rx), y * s(rx) + z * c(rx)]; [x, z] = [x * c(rz) + z * s(rz), -x * s(rz) + z * c(rz)]; return [1.15 + x, FL + 0.13 + y, -0.1 + z]; }; b.beam(0xd8a83c, P(i / 16 * TAU), P((i + 1) / 16 * TAU), 0.008); } } b.blob(0x3a6aa8, 1.15, FL + 0.13, -0.1, 0.024); b.box(0x1e2a4a, 0.86, FL + 0.05, -0.33, 0.2, 0.17, 0.006); for (let i = 0; i < 12; i++) b.box(0xf8e8a0, 0.78 + (i * 37 % 16) / 100, FL + 0.07 + (i * 53 % 14) / 100, -0.325, 0.007, 0.007, 0.002); books(b, 1.46, FL, -0.29, 0.16);
    b.pad(0xe0cfa8, 0, 0.56, 0.44, 0.34, 0.018, 18, 0.01); b.box(0xb2aca0, -0.46, 0, 1.4, 0.52, 0.02, 0.42); for (let i = 0; i < 9; i++) b.jar(-0.64 + (i % 3) * 0.09, 1.27 + Math.floor(i / 3) * 0.1, 1.15 - (i % 2) * 0.2, i % 2 ? 0x5a3424 : 0x6e4430, 0.02); for (let i = 0; i < 4; i++) b.blob(0x9ac05a, -0.3 + i * 0.035, 0.04, 1.54, 0.022, 0.02, 0.022, 0.1);
    target(b, 0.74, 1.24, -PI / 2, 0.8); target(b, 0.74, 1.54, -PI / 2, 0.8); pine(b, -0.8, 1.84, 0.7); bloom(b, 0.8, 1.86, 0.7);
  },
  chola(b, S) { // bronze workshop, dance stage, kolam, way of the elephants
    b.box(0x8a4a2c, 0.84, FL, -0.2, 0.14, 0.1, 0.13); embers(b, 0.84, FL + 0.105, -0.2, 0.1, 0.09); table(b, 1.2, -0.1, 0.3, 0.12, FL); for (let i = 0; i < 4; i++) b.lathe(0xc88a34, 1.1 + i * 0.066, FL + 0.067, -0.1, [[0.018, 0], [0.007, 0.012], [0.016, 0.03], [0.006, 0.05], [0.0006, 0.064]], 7); for (let i = 0; i < 3; i++) b.lathe(0xd89a40, 1.44 + (i % 2) * 0.08, FL, -0.22 + i * 0.08, [[0.03, 0], [0.042, 0.022], [0.018, 0.05], [0.026, 0.06]], 8);
    b.box(0xb08e66, 0, 0.008, 0.55, 0.88, 0.026, 0.62); b.box(0xd8a86c, 0, 0.03, 0.55, 0.78, 0.01, 0.54); for (const q of [-1, 1]) for (const z of [0.28, 0.82]) { b.lathe(0xd89a40, q * 0.4, 0.03, z, [[0.02, 0], [0.006, 0.02], [0.006, 0.09], [0.026, 0.1]], 7); b.cone(0xffa83a, q * 0.4, 0.13, z, 0.012, 0.03, 5); }
    const cs = [0xf8f4ea, 0xe83a6a, 0xf2c83a, 0x3a9ac8]; for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + r * 0.3, q = 0.05 + r * 0.055; b.blob(cs[r], -0.46 + Math.cos(a) * q, 0.02, 1.42 + Math.sin(a) * q, 0.018, 0.003, 0.018, 0); } b.pad(0xc8965a, 0.46, 1.42, 0.34, 0.34, 0.017, 16, 0.02); b.pad(0xd2ac80, 0.46, 1.42, 0.15, 0.15, 0.021, 12, 0.02); b.bush(0.46, 1.42, 0.07, 0x5a9a3e);
  },
  mongol(b, S) { // horse-head fiddles, the big fire, wrestling ring, horse ring
    for (let i = 0; i < 4; i++) b.box([0xc83a2e, 0x2a5a9a, 0xe0a83c, 0xc83a2e][i], 0.85 + i * 0.2, FL, -0.1, 0.17, 0.008, 0.34); b.pad(0x8a7a5a, 0, 0.56, 0.2, 0.2, 0.018, 12, 0.05); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.beam(0x5a3a22, [Math.cos(a) * 0.09, 0.02, 0.56 + Math.sin(a) * 0.09], [0, 0.1, 0.56], 0.022); b.blob(0x8a857a, Math.cos(a + 0.5) * 0.14, 0.02, 0.56 + Math.sin(a + 0.5) * 0.14, 0.026, 0.02, 0.026, 0.2); } for (const [c, h, r] of [[0xf2641e, 0.2, 0.055], [0xffa82a, 0.15, 0.045], [0xffe05a, 0.1, 0.03]]) b.cone(c, 0, 0.05, 0.56, r, h, 7); for (const q of [-1, 1]) b.cyl(0x5a3a22, q * 0.16, 0, 0.56, 0.01, 0.16, 5); b.beam(0x5a3a22, [-0.17, 0.155, 0.56], [0.17, 0.155, 0.56], 0.012); b.blob(0xa85a2c, 0, 0.155, 0.56, 0.06, 0.032, 0.034, 0.1);
    for (const a of [0, 1, 2, 3]) { const t = a * PI / 2 + 0.78; mat(b, Math.cos(t) * 0.36, 0.56 + Math.sin(t) * 0.24, 0.18, 0.1, 0xc83a2e, 0xf2ecdc); } b.pad(0xc8b87a, -0.46, 1.42, 0.31, 0.31, 0.018, 18, 0.02); for (let i = 0; i < 5; i++) b.pennant(-0.46 + Math.cos(i * 1.26 + 0.6) * 0.33, 0, 1.42 + Math.sin(i * 1.26 + 0.6) * 0.3, 0.17, [0x2a5a9a, 0xe0a83c, 0xc83a2e][i % 3], 0.6);
    const R = []; for (let i = 0; i <= 14; i++) R.push([0.46 + Math.cos(i / 14 * TAU) * 0.36, 1.42 + Math.sin(i / 14 * TAU) * 0.36]); b.fence(R, 0.06);
  },
};
export const FEAST = [[-1.42, 0.02], [-1.26, 0.02], [-1.1, 0.02], [-0.94, 0.02]]; // places at the long table of the throne hall

export function grandPalace(k, age, model) {
  const b = new Kit(300 + age), r = new Kit(320 + age), S = style(k, age), g0 = age === 3 ? 0xdde0da : age === 2 ? 0xb8a890 : GROUND[k], list = [];
  // ground: stones of the yard, each a little different
  const st = 0.155, c = new THREE.Color(g0), dust = age === 0 || k === 'mongol' && age < 3; for (let i = -12; i <= 12; i++) for (let j = -16; j <= 13; j++) { const x = i * st, z = j * st; if (!inside4(x, z, 0.99) && !(Math.abs(x) < 0.78 && Math.abs(z) < 0.97) || z > 2.02) continue; const q = dust ? 0.5 : 0.485, y = 0.012, f = b.rr(dust ? 0.97 : 0.92, 1.04), P = (u, w) => V(x + u * st * q, y, z + w * st * q); b.quad(P(-1, 1), P(1, 1), P(1, -1), P(-1, -1), g0, f); }
  if (!dust) { const e = c.clone().multiplyScalar(0.78).getHex(), O = [[0, -2.46], [0.85, -1.97], [0.85, -1], [1.7, -0.5], [1.7, 0.5], [0.86, 0.98], [0.86, 1.98], [-0.86, 1.98], [-0.86, 0.98], [-1.7, 0.5], [-1.7, -0.5], [-0.85, -1], [-0.85, -1.97]]; for (let i = 0; i < O.length; i++) { const p = O[i], q = O[(i + 1) % O.length]; b.tri(V(0, 0.007, 0), V(q[0], 0.007, q[1]), V(p[0], 0.007, p[1]), e, 1); } }
  // red or gold way from the gate to the great hall
  b.box(S.c1, 0, 0.014, 1.52, 0.13, 0.004, 0.86); b.box(S.c1, 0, 0.014, 0.12, 0.13, 0.004, 0.24);
  wing(b, r, k, age, -1, S); wing(b, r, k, age, 1, S); throne(b, -1.15, -0.2, FL, S, k); mat(b, -1.15, 0.08, 0.66, 0.2, S.c1, S.trim, FL);
  YARD[k](b, S);
  for (const [x, z] of [[-0.66, 0.42], [0.66, 0.42], [-0.17, 1.12], [0.17, 1.12], [-0.17, 1.72], [0.17, 1.72]]) pillarLamp(b, x, z, S, age);
  // trees behind the great hall
  const T = OLD[k] ? null : tools(b, k, true); for (const [x, z, s] of [[-0.5, -2.02, 0.95], [0.5, -2.02, 0.95], [0, -2.24, 1.05], [-1.42, -0.52, 0.8], [1.42, -0.52, 0.8]]) { if (k === 'majapahit' || k === 'chola') b.palm(x, z, 0.5 * s, x > 0 ? -0.04 : 0.04); else if (T && k !== 'mongol') T.tree(x, z, s); else if (k === 'japan') (x ? bloom : pine)(b, x, z, s); else if (k === 'ayutthaya') bloom(b, x, z, s, [0xf6d23c, 0xf8e06a, 0xe8b82c]); else if (k === 'mongol') b.bush(x, z, 0.07, 0x6a9a44); else if (x && Math.abs(x) < 1) b.palm(x, z, 0.5 * s); else b.banana(x, z, 1.3 * s); }
  if (age === 3) for (const [x, z] of [[-0.86, 1.0], [0.86, 1.0]]) b.lathe(GLOW, x, 0.01, z, [[0.05, 0], [0.055, 0.006], [0.05, 0.01]], 12);
  // the great hall, wall and gate are the ones this nation already has, only bigger or smaller
  const hall = model('istana'), HS = 1.4, hz = -1.12; list.push([hall, place(0, 0.004, hz, 0, HS, 1.28, HS)]); const smoke = (hall.userData.smoke || []).map(([x, y, z]) => [x * HS, y * 1.28, z * HS + hz]);
  const gate = model('pintu'), arm = model('kubuarm'), post = model('kubu'), B = arm.boundingBox, L0 = B.max.x - B.min.x, mid = (B.max.x + B.min.x) / 2, f = 0.94;
  const run = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), n = Math.max(1, Math.round(L / 0.6)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, sx = L / n / L0; list.push([arm, place(p[0] + dx * t - Math.cos(ry) * mid * sx, 0, p[1] + dz * t + Math.sin(ry) * mid * sx, ry, sx, 0.62, 0.62)]); } };
  const W = [[0.86, -0.97], [1.7, -0.48], [1.7, 0.48], [0.86, 0.96], [0.86, 1.96]].map(([x, z]) => [x * 0.985, z * 0.985]); for (const s of [-1, 1]) { for (let i = 0; i < W.length - 1; i++) run([W[i][0] * s, W[i][1]], [W[i + 1][0] * s, W[i + 1][1]]); run([W[4][0] * s, W[4][1]], [0.27 * s, W[4][1]]); for (const [x, z] of W) list.push([post, place(x * s, 0, z, 0, 0.46, 0.7, 0.46)]); }
  gate.computeBoundingBox(); const gb = gate.boundingBox; list.push([gate, place(0, 0, W[4][1], 0, 0.6 / (gb.max.x - gb.min.x), 0.72, 0.62)]);
  list.push([b.geometry(), place(0, 0, 0, 0, 1)]);
  const scale = new THREE.Matrix4().makeScale(1 / 1.02, 1, 1 / 1.02), g = join(list.map(([a, m]) => [a, scale.clone().multiply(m)])), roof = r.geometry(); roof.applyMatrix4(scale); roof.computeBoundingSphere(); g.userData.smoke = smoke; g.userData.roof = roof; return g;
}

// the wonder on four tiles: the great tower of the nation in a park, a wide place for the festival in front
export function grandWonder(k, age, model) {
  const b = new Kit(340 + age), S = style(k, age), g0 = age === 3 ? 0xe4e6e0 : 0xd8ccb0, st = 0.155, list = [], O = [[0, -2.46], [0.85, -1.97], [0.85, -1], [1.7, -0.5], [1.7, 0.5], [0.86, 0.98], [0.86, 1.97], [0, 2.46], [-0.86, 1.97], [-0.86, 0.98], [-1.7, 0.5], [-1.7, -0.5], [-0.85, -1], [-0.85, -1.97]]; for (let i = 0; i < O.length; i++) { const p = O[i], q = O[(i + 1) % O.length]; b.tri(V(0, 0.008, 0), V(q[0], 0.008, q[1]), V(p[0], 0.008, p[1]), g0, 0.94); }
  for (let i = -12; i <= 12; i++) for (let j = -16; j <= 15; j++) { const x = i * st, z = j * st; if (!inside4(x, z, 0.9) && !(Math.abs(x) < 0.78 && Math.abs(z) < 0.97)) continue; const lawn = Math.abs(x) > 0.62 && z > -0.9 && (i + j) % 1 === 0 && Math.hypot(x, z + 0.35) > 1.2 || z < -1.75, f = b.rr(0.93, 1.04), P = (u, w) => V(x + u * st * 0.5, 0.012, z + w * st * 0.5); b.quad(P(-1, 1), P(1, 1), P(1, -1), P(-1, -1), lawn ? 0x86ac4c : g0, f); }
  mat(b, 0, 1.42, 0.8, 0.5, S.c1, S.trim); for (const s of [-1, 1]) { pool(b, s * 1.36, 0.36, 0.22, 0.17, S.stone, 3); for (const [x, z] of [[0.6, 1.0], [0.6, 1.75], [0.22, 2.1], [1.1, 0.62]]) pillarLamp(b, x * s, z, S, age); bloom(b, s * 1.5, -0.2, 0.9, k === 'ayutthaya' ? [0xf6d23c, 0xf8e06a, 0xe8b82c] : undefined); bloom(b, s * 0.55, -1.98, 0.9); b.bush(s * 0.74, 1.5, 0.06); b.pennant(s * 0.42, 0, 1.12, 0.34, S.c1, 0.9); b.pennant(s * 0.42, 0, 1.74, 0.34, S.c2, 0.9); }
  const w = model('wonder'), sc = 1.72; list.push([w, place(0, 0.004, -0.36, 0, sc, 1.45, sc)], [b.geometry(), place(0, 0, 0, 0, 1)]); const m = new THREE.Matrix4().makeScale(1 / 1.02, 1, 1 / 1.02), g = join(list.map(([a, q]) => [a, m.clone().multiply(q)])); g.userData.smoke = (w.userData.smoke || []).map(([x, y, z]) => [x * sc, y * 1.45, z * sc - 0.36]); return g;
}
