// Creatures of the wild places. Same rules as units.js: { tint, fixed }, front is +z, a person is about 0.21 tall.
// k: the kingdom they work for, or 'wild'. The dragon and the stone giant look the same for everybody.
import { Kit, K } from './kit.js';

const PI = Math.PI, TAU = PI * 2, W = 0xffffff, GOLD = 0xe6b03c, BRASS = 0xc8923a, IRON = 0x434a52, GLOW = 0x5af4ff, BODY = 0xf2efe6, HAIR = 0x1c181c;
const V = (x, y, z) => ({ x, y, z });
const collar = age => age === 3 ? GLOW : age === 2 ? BRASS : GOLD;

// The dragon and the stone giant belong to the map, not to a nation: one look for everybody (user's own design sheets,
// Concept Art/New/dragon_design.png and giant_design.png). Wild = no cloth. Captured = collar, cloth and gem in the player's colour.
const smooth = (K0, n) => { const o = [], at = i => K0[Math.max(0, Math.min(K0.length - 1, i))]; for (let i = 0; i < K0.length - 1; i++) for (let s = 0; s < n; s++) { const t = s / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; o.push(b.map((v, q) => 0.5 * (2 * v + (c[q] - a[q]) * t + (2 * a[q] - 5 * v + 4 * c[q] - d[q]) * t * t + (3 * v - a[q] - 3 * c[q] + d[q]) * t * t * t))); } o.push(K0[K0.length - 1]); return o; };
function dragon(t, f, owned) {
  const skin = 0x43594b, skin2 = 0x526b5a, dark = 0x33463a, belly = 0xd2b27a, belly2 = 0xbd9a62, bone = 0xc6a26a, tip = 0xe0c088, m0 = 0x7c2c22, m1 = 0xa8452e, m2 = 0xd98a4a;
  // backbone: x, y, z, thickness. Head up, deep chest, body, then the tail sweeps to the side and up
  const S = smooth([[0, 0.5, 0.2, 0.046], [0, 0.44, 0.135, 0.053], [0, 0.355, 0.128, 0.062], [0, 0.272, 0.165, 0.078], [0, 0.205, 0.13, 0.097], [0, 0.205, 0.035, 0.09], [0, 0.23, -0.06, 0.082], [0.004, 0.22, -0.15, 0.08], [0.05, 0.165, -0.245, 0.066], [0.135, 0.12, -0.3, 0.055], [0.215, 0.15, -0.3, 0.046], [0.235, 0.235, -0.31, 0.036], [0.2, 0.31, -0.33, 0.026], [0.17, 0.365, -0.34, 0.02]], 3), N = S.length - 1;
  const low = i => { const a = S[Math.max(0, i - 1)], b = S[Math.min(N, i + 1)], d = [0, 1, 2].map(q => b[q] - a[q]), L = Math.hypot(...d), n = d.map(v => v / L), g = i < 12 ? 0.9 : 0, k = -n[1] + n[2] * g, w = [-n[0] * k, -1 - n[1] * k, g - n[2] * k], M = Math.hypot(...w); return w.map(v => v / M); }, off = (p, d, s) => [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s], O = p => V(p[0], p[1], p[2]);
  for (let i = 0; i < N; i++) {
    const a = S[i], b = S[i + 1], ra = a[3], rb = b[3], da = low(i), db = low(i + 1); f.tube(i % 2 ? skin : skin2, a, b, ra * 1.04, rb * 0.98, 9); f.tube(i % 2 ? belly : belly2, off(a, da, ra * 0.36), off(b, db, rb * 0.36), ra * 0.8, rb * 0.76, 7);
    const T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], X = [T[1] * da[2] - T[2] * da[1], T[2] * da[0] - T[0] * da[2], T[0] * da[1] - T[1] * da[0]], XL = Math.hypot(...X), x = X.map(v => v / XL);
    for (const g of [-1.05, -0.55, 0.55, 1.05]) { const dir = [0, 1, 2].map(q => -da[q] * Math.cos(g) + x[q] * Math.sin(g)), p = off(a, dir, ra * 1.03), q1 = off(b, dir, rb * 1.13), s = 0.3 * ra; f.tri(V(p[0] + x[0] * s, p[1] + x[1] * s, p[2] + x[2] * s), V(p[0] - x[0] * s, p[1] - x[1] * s, p[2] - x[2] * s), O(q1), i % 2 ? dark : 0x62806a, 1); } // scales
    if (i > 10 && i < N - 2) { const H = i < 24 ? 0.062 - Math.abs(i - 17) * 0.004 : 0.03, m = off(a, da, -(ra + H)); m[0] += T[0] * 0.9; m[1] += T[1] * 0.9; m[2] += T[2] * 0.9; f.tri(O(off(a, da, -ra * 0.85)), O(off(b, db, -rb * 0.85)), O(m), i % 2 ? bone : tip, 0.85, 0.85, 1.15); f.tri(V(a[0] + x[0] * 0.012, a[1] - da[1] * ra * 0.9, a[2]), V(a[0] - x[0] * 0.012, a[1] - da[1] * ra * 0.9, a[2]), O(m), bone, 0.8, 0.8, 1.1); }
  }
  // the tail burns: tongues of fire that move on the graphics card (walk.js, kind 6). Dark red outside, yellow in the heart
  const e = S[N]; f.tube(m0, [e[0] + 0.008, e[1] - 0.035, e[2] + 0.002], [e[0], e[1] + 0.012, e[2]], 0.03, 0.038, 7);
  for (const [n, r, l, w, c0, c1, c2] of [[8, 0.047, 0.2, 0.026, 0xb02a10, 0xe04a14, 0xff8420], [6, 0.027, 0.25, 0.024, 0xe8541a, 0xff8a1e, 0xffb83a], [3, 0.01, 0.2, 0.024, 0xffb030, 0xffd85a, 0xfff2a8]]) for (let i = 0; i < n; i++) {
    const a = (i + r * 9) / n * TAU, H = l * (0.72 + ((i * 5 + n) % 7) * 0.08), y = e[1] - 0.012, q = u => [e[0] + Math.cos(a) * r * (0.55 + Math.sin(u * PI * 0.75) * 0.75 - u * 0.55) - u * u * 0.03, y + H * u, e[2] + Math.sin(a) * r * (0.55 + Math.sin(u * PI * 0.75) * 0.75 - u * 0.55) + u * u * 0.03], g = u => w * Math.sin(PI * (0.22 + u * 0.78));
    f.limb(6, y, (i * 0.37 + n * 0.21) % 1, H, () => { for (let k = 0; k < 5; k++) f.tube([c0, c0, c1, c1, c2][k], q(k / 5), q((k + 1) / 5), g(k / 5), k === 4 ? 0 : g((k + 1) / 5), 4); }); }
  // four strong legs
  for (const s of [-1, 1]) for (const [fr, z, ph] of [[true, 0.12, s > 0 ? 0 : 0.5], [false, -0.15, s > 0 ? 0.5 : 0]]) f.limb(1, 0.19, ph, 0.1, () => {
    const x = s * 0.088, X = s * (fr ? 0.135 : 0.128), kz = fr ? z - 0.035 : z + 0.055, az = fr ? z + 0.03 : z - 0.02; f.blob(skin2, x, 0.195, z, 0.058, 0.07, fr ? 0.062 : 0.072, 0.06); f.tube(skin, [x, 0.17, z], [X, 0.1, kz], 0.05, 0.037, 7); f.tube(skin2, [X, 0.105, kz], [X, 0.032, az], 0.037, 0.029, 7); f.blob(skin, X, 0.1, kz, 0.038, 0.036, 0.038, 0.05);
    for (const g of [0, 1, 2]) f.tube(tip, [X, 0.125 - g * 0.028, kz - 0.028], [X + s * 0.014, 0.142 - g * 0.026, kz - 0.078], 0.01, 0, 4); f.box(dark, X, 0, az + 0.018, 0.076, 0.036, 0.08, { tx: 0.76, tz: 0.7 }); for (const g of [-1.5, -0.5, 0.5, 1.5]) { f.blob(skin2, X + g * 0.021, 0.016, az + 0.06, 0.012, 0.013, 0.02, 0); f.tube(0xf0dcb0, [X + g * 0.022, 0.019, az + 0.072], [X + g * 0.028, 0.002, az + 0.112], 0.0095, 0, 5); } });
  // the head
  f.at(0, 0.525, 0.225, 0, () => {
    f.blob(skin2, 0, 0.004, -0.01, 0.054, 0.046, 0.058, 0.04); f.box(skin, 0, -0.006, 0.064, 0.064, 0.034, 0.092, { tx: 0.72, tz: 0.86 }); f.box(belly2, 0, -0.066, 0.05, 0.05, 0.017, 0.09, { rx: 0.38 }); f.box(0x7a1420, 0, -0.04, 0.042, 0.042, 0.024, 0.07); f.blob(0xffc23a, 0, -0.03, 0.05, 0.021, 0.015, 0.03, 0); f.tube(0xff9a2a, [0, -0.034, 0.06], [0, -0.038, 0.135], 0.015, 0, 5);
    for (const q of [-1, 1]) {
      f.blob(0xffb82a, q * 0.035, 0.022, 0.036, 0.0135, 0.0105, 0.012, 0); f.blob(0x2a1408, q * 0.0415, 0.023, 0.0445, 0.004, 0.009, 0.004, 0); f.box(bone, q * 0.032, 0.035, 0.034, 0.038, 0.011, 0.044, { rz: q * -0.5 }); f.blob(skin2, q * 0.018, 0.026, 0.105, 0.0145, 0.012, 0.014, 0); for (const z of [0.05, 0.072, 0.092, 0.108]) f.tube(W, [q * 0.026, -0.005, z], [q * 0.026, -0.034, z + 0.004], 0.0075, 0, 4); f.tube(W, [q * 0.02, -0.055, 0.086], [q * 0.024, -0.024, 0.095], 0.0065, 0, 4);
      const H = [[0.024, 0.036, -0.012], [0.046, 0.074, -0.05], [0.054, 0.098, -0.105], [0.056, 0.128, -0.15], [0.06, 0.17, -0.168]]; for (let i = 0; i < 4; i++) f.tube(i % 2 ? bone : 0xa88654, [q * H[i][0], H[i][1], H[i][2]], [q * H[i + 1][0], H[i + 1][1], H[i + 1][2]], 0.0165 - i * 0.0036, i === 3 ? 0 : 0.0135 - i * 0.0036, 6); // long horns
      for (const [y, z, l] of [[0.026, -0.03, 0.075], [0.004, -0.03, 0.085], [-0.02, -0.02, 0.065]]) f.tube(bone, [q * 0.04, y, z + 0.02], [q * (0.04 + l * 0.8), y + 0.014, z - l * 0.75], 0.015, 0, 4); // cheek spikes
      const w = [[0.026, 0.004, 0.108], [0.066, 0.018, 0.124], [0.108, 0.02, 0.11], [0.142, -0.008, 0.086], [0.155, -0.05, 0.075], [0.145, -0.078, 0.082]]; for (let i = 0; i < 5; i++) f.beam(tip, [q * w[i][0], w[i][1], w[i][2]], [q * w[i + 1][0], w[i + 1][1], w[i + 1][2]], 0.0085 - i * 0.001); f.tube(tip, [q * 0.012, -0.07, 0.078], [q * 0.018, -0.122, 0.09], 0.011, 0, 4); }
    f.tube(bone, [0, -0.07, 0.082], [0, -0.135, 0.086], 0.012, 0, 4); });
  // red mane that blows back and runs down the neck
  for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { const a = -0.15 + i / 6 * (PI + 0.3), y = 0.53 - r * 0.042, z = 0.2 - r * 0.026, L = (0.11 + ((i * 3 + r) % 4) * 0.018) * (1 - r * 0.1), x = Math.cos(a), u = Math.max(0.1, Math.sin(a)); const M = [x * 0.075, y + u * 0.055, z - 0.045 - L * 0.35]; f.tube(r % 2 ? m1 : m0, [x * 0.036, y + u * 0.028, z], M, 0.021, 0.017, 4); f.tube((i + r) % 3 ? m1 : m2, M, [x * 0.098, y + u * 0.07 + (i % 2) * 0.024, z - 0.045 - L], 0.017, 0, 4); }
  if (!owned) return;
  // captured: gold collar, cloth and a gem in the colour of the player
  const c0 = S[7], c1 = S[8], c2 = S[9], c3 = S[10]; f.tube(GOLD, c0, c1, c0[3] * 1.2, c1[3] * 1.2, 12); f.tube(0xf4cf6a, off(c0, [0, 1, 0], 0.004), c0, c0[3] * 1.26, c0[3] * 1.26, 12); t.tube(W, c1, c2, c1[3] * 1.17, c2[3] * 1.14, 12); t.tube(W, c2, c3, c2[3] * 1.12, c3[3] * 1.06, 12);
  const gy = 0.252, gz = 0.272; for (const [s, k, z] of [[1.45, 0, 0], [1, 1, 0.012]]) { const P = [[0, 0.046 * s], [0.03 * s, 0], [0, -0.05 * s], [-0.03 * s, 0]], m = V(0, gy, gz + z + 0.014); P.forEach((p, i) => { const n = P[(i + 1) % 4]; (k ? t : f).tri(V(p[0], gy + p[1], gz + z), V(n[0], gy + n[1], gz + z), m, k ? W : GOLD, k ? 1.3 : 0.95, k ? 1.6 : 1.05, k ? 2.6 : 1.1); f.tri(V(p[0], gy + p[1], gz + z), V(n[0], gy + n[1], gz + z), V(0, gy, gz - 0.03), 0xa87a24, 0.8); }); }
  const row = [15, 17, 19, 21, 22].map(i => S[i]), n = 10, Pt = (p, j, o) => { const g = -1.75 + j / n * 3.5, r = p[3] * 1.12 + o, d = Math.max(0, Math.abs(g) - 1.25) * 0.05; return V(p[0] + Math.sin(g) * r, p[1] + Math.cos(g) * r - d, p[2]); };
  for (let i = 0; i < row.length - 1; i++) for (let j = 0; j < n; j++) { const s = 0.86 + ((i + j) % 2) * 0.12; t.quad(Pt(row[i], j, 0.004), Pt(row[i], j + 1, 0.004), Pt(row[i + 1], j + 1, 0.008), Pt(row[i + 1], j, 0.008), W, s, s); if (j === 0 || j === n - 1) { const e = j ? n : 0, A = Pt(row[i], e, 0.004), B = Pt(row[i + 1], e, 0.008); t.tri(A, B, V((A.x + B.x) / 2 * 1.04, Math.min(A.y, B.y) - 0.045 - (i % 2) * 0.018, (A.z + B.z) / 2), W, 0.85); f.beam(GOLD, [A.x * 1.03, A.y, A.z], [B.x * 1.03, B.y, B.z], 0.009); } }
}

function pontianak(t, f, age) {
  const w = 0xf4f2ee, sk = 0xdde4dc, y = 0.05; // she floats: no feet
  f.lathe(w, 0, y, 0, [[0.004, 0], [0.034, 0.04], [0.045, 0.085], [0.032, 0.135], [0.04, 0.175], [0.014, 0.195]], 9);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; f.tri(V(Math.cos(a) * 0.036, y + 0.05, Math.sin(a) * 0.036), V(Math.cos(a + 0.5) * 0.036, y + 0.05, Math.sin(a + 0.5) * 0.036), V(Math.cos(a + 0.25) * 0.03, y - 0.03 - (i % 3) * 0.018, Math.sin(a + 0.25) * 0.03 - 0.035), i % 2 ? w : 0xd8d4d8, 0.95); }
  t.lathe(W, 0, y + 0.122, 0, [[0.036, 0], [0.037, 0.018]], 9); t.quad(V(0.02, y + 0.13, -0.034), V(0.045, y + 0.13, -0.028), V(0.07, y + 0.02, -0.12), V(0.03, y + 0.02, -0.12), W, 0.9, 1.05);
  f.blob(sk, 0, y + 0.225, 0.004, 0.028, 0.033, 0.028, 0.02); f.blob(HAIR, 0, y + 0.235, -0.012, 0.036, 0.035, 0.032, 0.03);
  for (let i = 0; i < 9; i++) { const a = PI * 0.92 + i / 8 * PI * 1.16, x = Math.cos(a) * 0.032, z = Math.sin(a) * 0.026 - 0.004, L = 0.16 + (i % 3) * 0.025; f.tube(HAIR, [x, y + 0.235, z], [x * 1.5, y + 0.235 - L * 0.55, z - 0.02], 0.014, 0.011, 4); f.tube(HAIR, [x * 1.5, y + 0.235 - L * 0.55, z - 0.02], [x * 1.3, y + 0.235 - L, z - 0.055], 0.011, 0.001, 4); }
  for (const q of [-1, 1]) { f.blob(age === 3 ? GLOW : 0xe02a2a, q * 0.0115, y + 0.229, 0.029, 0.0065, 0.0065, 0.004, 0); f.tube(w, [q * 0.036, y + 0.17, 0], [q * 0.062, y + 0.14, 0.055], 0.014, 0.02, 6); f.tube(sk, [q * 0.062, y + 0.14, 0.055], [q * 0.056, y + 0.15, 0.1], 0.008, 0.007, 5); for (const g of [-1, 0, 1]) f.tube(0x3a2a2a, [q * 0.056 + g * 0.006, y + 0.15, 0.1], [q * 0.056 + g * 0.011, y + 0.143, 0.128], 0.0035, 0, 3); }
  f.box(0x5a1018, 0, y + 0.206, 0.029, 0.014, 0.006, 0.004); for (let i = 0; i < 4; i++) f.blob(0xf8f0ff, [-0.03, 0.028, -0.014, 0.034][i], y + 0.26 - (i % 2) * 0.02, [-0.01, -0.012, -0.03, 0.006][i], 0.009, 0.007, 0.009, 0); // white flowers in the hair
}

// stone giant: old jungle rocks with roots and moss, a crooked tree on its back and a whole tree trunk as a club.
// The light in the eyes, the gem and the cracks takes the colour of the player (green when it is wild)
function golem(t, f, owned) {
  const st = 0x938b7e, d = 0x69625a, hi = 0xaea594, moss = 0x72852f, moss2 = 0x8d9c3c, root = 0x6b5138, wood = 0x7a5a40, L = owned ? t : f, eye = owned ? W : 0xa6ff3c, glow = fn => { const n = L.c.length; fn(); for (let i = n; i < L.c.length; i++) L.c[i] *= 1.9; };
  const crack = (...p) => { for (let i = 0; i < p.length - 1; i++) L.tube(eye, p[i], p[i + 1], 0.0065, 0.004, 4); }, rock = (x, y, z, a, b, c, j = 0.14) => { f.blob(st, x, y, z, a, b, c, j); f.blob(hi, x + a * 0.2, y + b * 0.42, z + c * 0.34, a * 0.62, b * 0.5, c * 0.62, j); }, vine = (x, y, z, l) => { f.tube(moss, [x, y, z], [x + 0.004, y - l, z + 0.006], 0.011, 0.002, 4); };
  for (const q of [-1, 1]) { const P = q > 0 ? 0 : 0.5; f.limb(1, 0.18, P, 0.08, () => { rock(q * 0.092, 0.165, 0, 0.068, 0.062, 0.068); rock(q * 0.105, 0.085, 0.004, 0.07, 0.056, 0.07); f.box(d, q * 0.11, 0, 0.018, 0.145, 0.045, 0.15, { tx: 0.82, tz: 0.78 }); for (const g of [-1.5, -0.5, 0.5, 1.5]) f.blob(g % 1 ? st : hi, q * 0.11 + g * 0.033, 0.02, 0.095, 0.021, 0.022, 0.026, 0.1); f.blob(moss, q * 0.11, 0.128, 0.035, 0.045, 0.015, 0.035, 0.2); vine(q * 0.14, 0.13, 0.052, 0.05); }); L.limb(1, 0.18, P, 0.08, () => glow(() => crack([q * 0.075, 0.15, 0.072], [q * 0.098, 0.122, 0.084], [q * 0.088, 0.096, 0.08], [q * 0.112, 0.066, 0.084]))); }
  // body
  f.blob(d, 0, 0.225, -0.005, 0.115, 0.06, 0.09, 0.1); f.blob(d, 0, 0.325, -0.01, 0.165, 0.1, 0.115, 0.08); for (const q of [-1, 1]) { rock(q * 0.068, 0.345, 0.062, 0.078, 0.056, 0.05, 0.1); f.blob(st, q * 0.045, 0.268, 0.078, 0.042, 0.032, 0.03, 0.12); rock(q * 0.082, 0.415, -0.065, 0.092, 0.07, 0.085); } rock(0, 0.435, -0.07, 0.08, 0.062, 0.08); f.blob(st, 0, 0.32, -0.105, 0.11, 0.08, 0.04, 0.14);
  // gem and cracks
  const gy = 0.318, gz = 0.118; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6, b = a + TAU / 6, p = (r, u, z) => V(Math.cos(u) * r * 0.84, gy + Math.sin(u) * r * 1.12, z); L.tri(p(0.045, a, gz), p(0.045, b, gz), V(0, gy, gz + 0.03), eye, 1.2, 1.4 + (i % 2) * 0.3, 2.4); f.tri(p(0.045, a, gz), p(0.045, b, gz), V(0, gy, gz - 0.05), d, 0.7); }
  for (const q of [-1, 1]) glow(() => { crack([q * 0.026, 0.34, 0.12], [q * 0.056, 0.372, 0.116], [q * 0.094, 0.362, 0.104], [q * 0.12, 0.386, 0.08]); crack([q * 0.032, 0.31, 0.12], [q * 0.076, 0.302, 0.114], [q * 0.11, 0.318, 0.09]); crack([q * 0.016, 0.286, 0.118], [q * 0.034, 0.262, 0.108], [q * 0.074, 0.254, 0.098]); crack([q * 0.02, 0.35, -0.148], [q * 0.05, 0.318, -0.145], [q * 0.1, 0.335, -0.125]); });
  // arms: the right one holds the trunk
  for (const q of [-1, 1]) { const P = q > 0 ? 0 : 0.5, w = q > 0 ? 0.24 : 0.14; f.limb(2, 0.38, P, w, () => {
    rock(q * 0.2, 0.385, 0, 0.092, 0.086, 0.09); f.blob(d, q * 0.242, 0.295, 0.012, 0.055, 0.066, 0.055, 0.1); rock(q * 0.258, 0.195, 0.034, 0.07, 0.072, 0.07); f.blob(d, q * 0.258, 0.115, 0.055, 0.062, 0.046, 0.06, 0.06); for (const g of [-1.5, -0.5, 0.5, 1.5]) { f.blob(hi, q * 0.258 + g * 0.029, 0.112, 0.11, 0.018, 0.023, 0.021, 0.06); f.blob(st, q * 0.258 + g * 0.028, 0.082, 0.1, 0.017, 0.018, 0.021, 0.06); }
    f.blob(moss2, q * 0.205, 0.458, -0.005, 0.07, 0.022, 0.07, 0.2); f.blob(moss, q * 0.15, 0.44, 0.045, 0.045, 0.02, 0.035, 0.2); for (let i = 0; i < 5; i++) vine(q * (0.15 + i * 0.028), 0.444 - Math.abs(i - 1.5) * 0.008, 0.078 - Math.max(0, i - 2) * 0.026, 0.07 + (i * 7 % 4) * 0.018); f.blob(moss, q * 0.262, 0.236, 0.03, 0.055, 0.018, 0.055, 0.2); for (const i of [0, 1, 2]) vine(q * (0.235 + i * 0.03), 0.225, 0.085 - i * 0.02, 0.05 + i * 0.012);
    if (q > 0) for (const [a, b, c] of [[[0.12, 0.47, -0.03], [0.21, 0.45, 0.06], [0.28, 0.35, 0.05]], [[0.28, 0.35, 0.05], [0.262, 0.27, 0.075], [0.312, 0.2, 0.06]], [[0.312, 0.2, 0.06], [0.27, 0.15, 0.1], [0.28, 0.1, 0.1]]]) { f.tube(root, a, b, 0.013, 0.012, 5); f.tube(root, b, c, 0.012, 0.009, 5); }
    else { const x = -0.258, a = [x + 0.03, 0.004, 0.1], b = [x - 0.03, 0.46, 0.15]; f.tube(wood, a, b, 0.032, 0.052, 7, 0xb08c62); for (let i = 0; i < 6; i++) { const g = i / 6 * TAU, u = 0.05; f.tube(i % 2 ? 0x5e4430 : 0x8d6b4c, [a[0] + Math.cos(g) * 0.03, a[1] + u, a[2] + Math.sin(g) * 0.03], [b[0] + Math.cos(g) * 0.05, b[1] + (i % 3) * 0.022, b[2] + Math.sin(g) * 0.05], 0.013, 0.014, 4); } for (const [u, g] of [[0.66, 3.4], [0.82, 0.4], [0.92, 2.2]]) { const c = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * u), e = [c[0] + Math.cos(g) * 0.09, c[1] + 0.05, c[2] + Math.sin(g) * 0.07]; f.tube(wood, c, e, 0.014, 0.005, 4); f.blob(moss2, e[0], e[1] + 0.008, e[2], 0.024, 0.018, 0.024, 0.2); } } });
    L.limb(2, 0.38, P, w, () => glow(() => crack([q * 0.232, 0.232, 0.1], [q * 0.262, 0.206, 0.107], [q * 0.246, 0.172, 0.106], [q * 0.27, 0.146, 0.106]))); }
  // small head, low between the shoulders
  const head = K1 => K1.at(0, -0.045, 0.012, 0, () => {
  if (K1 === f) { f.blob(st, 0, 0.42, 0.112, 0.054, 0.048, 0.056, 0.05); f.box(hi, 0, 0.436, 0.108, 0.088, 0.03, 0.08, { tx: 0.62, tz: 0.7 }); f.box(d, 0, 0.372, 0.126, 0.064, 0.034, 0.062, { tx: 1.18 }); f.box(st, 0, 0.4, 0.162, 0.034, 0.02, 0.022); f.box(0x3a342e, 0, 0.388, 0.159, 0.046, 0.005, 0.008); } for (const q of [-1, 1]) { if (K1 === f) f.box(d, q * 0.026, 0.43, 0.152, 0.05, 0.015, 0.03, { rz: q * 0.36 }); if (K1 === f) f.blob(0x1c1814, q * 0.024, 0.419, 0.158, 0.017, 0.012, 0.01, 0); if (K1 === L) glow(() => L.blob(eye, q * 0.024, 0.419, 0.165, 0.0125, 0.008, 0.007, 0)); if (K1 === f) f.tube(d, [q * 0.046, 0.43, 0.1], [q * 0.07, 0.455, 0.088], 0.014, 0.004, 5); }
  }, 1.22); head(f); if (L !== f) head(L);
  // moss and the crooked tree on the back
  f.blob(moss2, 0, 0.492, -0.07, 0.095, 0.024, 0.08, 0.2); f.blob(moss, -0.09, 0.478, -0.05, 0.06, 0.02, 0.06, 0.2); for (let i = 0; i < 6; i++) vine(-0.1 + i * 0.04, 0.475, -0.145 + Math.abs(i - 2.5) * 0.008, 0.07 + (i % 3) * 0.03);
  f.tube(root, [0.06, 0.47, -0.07], [0.05, 0.535, -0.08], 0.03, 0.021, 7); f.tube(root, [0.05, 0.53, -0.08], [0.1, 0.585, -0.07], 0.021, 0.015, 6); f.tube(root, [0.05, 0.53, -0.08], [-0.01, 0.59, -0.1], 0.014, 0.008, 5); f.tube(root, [0.1, 0.58, -0.07], [0.18, 0.605, -0.06], 0.013, 0.007, 5); for (const [x, y, z] of [[0.13, 0.46, 0.03], [-0.03, 0.45, 0.01], [0.13, 0.42, -0.13], [0.0, 0.4, -0.15]]) f.tube(root, [0.06, 0.49, -0.07], [x, y, z], 0.017, 0.006, 5);
  for (const [x, y, z, r] of [[0.1, 0.625, -0.07, 0.07], [0.19, 0.62, -0.06, 0.052], [0.015, 0.615, -0.1, 0.055], [0.065, 0.65, -0.12, 0.05], [0.145, 0.645, -0.02, 0.046]]) { f.blob(moss2, x, y, z, r, r * 0.42, r, 0.2); f.blob(0xa6b24c, x + 0.01, y + r * 0.24, z + 0.006, r * 0.66, r * 0.3, r * 0.66, 0.2); }
  if (!owned) { for (let i = 0; i < 5; i++) vine(-0.06 + i * 0.03, 0.225, 0.092, 0.08 + (2 - Math.abs(i - 2)) * 0.03); return; }
  // captured: belt, long cloth and a band on the left arm
  t.lathe(W, 0, 0.212, 0.0, [[0.118, 0], [0.13, 0.012], [0.128, 0.034], [0.114, 0.046]], 12); t.box(W, 0, 0.206, 0.122, 0.052, 0.056, 0.03); for (const q of [-1, 1]) f.box(GOLD, q * 0.03, 0.206, 0.124, 0.009, 0.058, 0.032);
  for (const [z, s] of [[0.134, 1], [-0.132, -1]]) { for (let i = 0; i < 4; i++) { const x0 = -0.054 + i * 0.027, x1 = x0 + 0.027, y = 0.072 - (i % 2) * 0.014, k = 0.86 + (i % 2) * 0.16; t.quad(V(x0 * 1.25, y, z + s * 0.022), V(x1 * 1.25, y, z + s * 0.022), V(x1, 0.216, z), V(x0, 0.216, z), W, k, k); t.tri(V(x0 * 1.25, y, z + s * 0.022), V(x1 * 1.25, y, z + s * 0.022), V((x0 + x1) * 0.62, y - 0.034, z + s * 0.024), W, k); } f.box(GOLD, 0, 0.082, z + s * 0.024, 0.13, 0.01, 0.004); }
  t.limb(2, 0.38, 0, 0.24, () => { t.tube(W, [0.232, 0.325, 0.01], [0.246, 0.268, 0.018], 0.068, 0.07, 9); t.tri(V(0.296, 0.3, 0.03), V(0.306, 0.27, 0.05), V(0.326, 0.19, 0.05), W, 0.9); t.tri(V(0.29, 0.3, 0.0), V(0.306, 0.272, 0.03), V(0.332, 0.215, 0.0), W, 0.8); });
}

function tiger(t, f, age) {
  const o = 0xe88a2e, s = 0x241810, w = 0xf8eedc;
  for (const x of [-1, 1]) for (const z of [-0.085, 0.08]) f.limb(1, 0.085, (x > 0 ? 0 : 0.5) + (z > 0 ? 0.25 : 0), 0.075, () => { f.box(o, x * 0.033, 0.01, z, 0.026, 0.085, 0.032, { s0: 0.85 }); f.box(w, x * 0.033, 0, z + 0.008, 0.03, 0.016, 0.042); f.box(s, x * 0.033, 0.045, z, 0.0275, 0.009, 0.0335); });
  f.blob(o, 0, 0.115, -0.005, 0.05, 0.046, 0.125, 0.03); f.box(w, 0, 0.068, 0, 0.05, 0.012, 0.15); for (let i = 0; i < 6; i++) for (const q of [-1, 1]) f.box(s, q * 0.036, 0.098 + (i % 2) * 0.008, -0.085 + i * 0.03, 0.03, 0.05, 0.008, { rz: q * 0.5 });
  f.blob(o, 0, 0.158, 0.13, 0.042, 0.038, 0.042, 0.03); f.box(w, 0, 0.128, 0.158, 0.042, 0.026, 0.032, { tx: 0.8 }); f.box(0x3a2018, 0, 0.15, 0.176, 0.016, 0.009, 0.006); for (const q of [-1, 1]) { f.cone(o, q * 0.027, 0.182, 0.12, 0.014, 0.03, 4); f.blob(age === 3 ? GLOW : 0xfff04a, q * 0.018, 0.165, 0.168, 0.0075, 0.006, 0.005, 0); f.box(s, q * 0.03, 0.158, 0.146, 0.02, 0.006, 0.024, { rz: q * 0.4 }); f.tube(W, [q * 0.011, 0.134, 0.176], [q * 0.011, 0.114, 0.178], 0.005, 0, 4); }
  f.box(s, 0, 0.192, 0.135, 0.008, 0.006, 0.03); f.tube(o, [0, 0.13, -0.12], [0.02, 0.17, -0.19], 0.012, 0.01, 5); f.tube(s, [0.02, 0.17, -0.19], [0.012, 0.215, -0.2], 0.01, 0.005, 5);
  t.box(W, 0, 0.155, -0.02, 0.07, 0.012, 0.075); for (const q of [-1, 1]) t.box(W, q * 0.047, 0.1, -0.02, 0.014, 0.058, 0.07, { rz: q * -0.12 }); f.lathe(collar(age), 0, 0.12, 0.092, [[0.043, 0], [0.043, 0.012]], 8); // cloth of the shape-changer
}

function ogre(t, f) {
  const sk = 0x7a8a5a, d = 0x616f46;
  for (const q of [-1, 1]) f.limb(1, 0.12, q > 0 ? 0 : 0.5, 0.085, () => { f.tube(sk, [q * 0.042, 0.125, 0], [q * 0.05, 0.02, 0], 0.036, 0.026, 6); f.box(d, q * 0.05, 0, 0.014, 0.052, 0.026, 0.082); });
  f.lathe(0x6a4426, 0, 0.088, 0, [[0.092, 0], [0.078, 0.062]], 9); t.lathe(W, 0, 0.145, 0, [[0.084, 0], [0.084, 0.02]], 9); f.blob(sk, 0, 0.215, 0.012, 0.092, 0.082, 0.082, 0.05); f.blob(0x93a26e, 0, 0.2, 0.05, 0.062, 0.055, 0.05, 0.03); f.blob(sk, 0, 0.29, -0.01, 0.078, 0.046, 0.06, 0.05);
  f.blob(sk, 0, 0.345, 0.03, 0.05, 0.047, 0.048, 0.04); f.box(d, 0, 0.355, 0.066, 0.075, 0.014, 0.022); for (const q of [-1, 1]) { f.blob(0xffe04a, q * 0.018, 0.348, 0.076, 0.008, 0.007, 0.005, 0); f.tube(0xf8f0dc, [q * 0.02, 0.314, 0.07], [q * 0.026, 0.346, 0.084], 0.008, 0, 4); f.tube(d, [q * 0.046, 0.35, 0.02], [q * 0.09, 0.366, 0.0], 0.016, 0.002, 4); } f.blob(d, 0, 0.334, 0.082, 0.013, 0.012, 0.012, 0); f.box(0x3a2018, 0, 0.312, 0.07, 0.05, 0.009, 0.01); for (let i = 0; i < 5; i++) f.tube(0x2a201a, [-0.02 + i * 0.01, 0.385, 0.02], [-0.045 + i * 0.022, 0.43, -0.02], 0.011, 0, 4);
  f.limb(2, 0.29, 0.5, 0.35, () => { f.tube(sk, [-0.1, 0.29, 0], [-0.135, 0.2, 0.02], 0.034, 0.028, 6); f.tube(sk, [-0.135, 0.2, 0.02], [-0.125, 0.14, 0.07], 0.028, 0.024, 6); f.blob(d, -0.125, 0.135, 0.075, 0.028, 0.026, 0.028, 0); });
  f.limb(2, 0.29, 0, 0.3, () => { f.tube(sk, [0.1, 0.29, 0], [0.142, 0.22, 0.03], 0.034, 0.028, 6); f.tube(sk, [0.142, 0.22, 0.03], [0.134, 0.2, 0.09], 0.028, 0.024, 6); f.blob(d, 0.134, 0.2, 0.095, 0.028, 0.026, 0.028, 0); f.tube(0x6a4426, [0.134, 0.14, 0.088], [0.134, 0.45, 0.15], 0.016, 0.044, 7); for (let i = 0; i < 6; i++) { const a = i * 1.9, u = 0.35 + i * 0.1; f.tube(0xc8c4b8, [0.134 + Math.cos(a) * 0.03, 0.14 + u * 0.31, 0.088 + u * 0.062 + Math.sin(a) * 0.03], [0.134 + Math.cos(a) * 0.066, 0.145 + u * 0.31, 0.088 + u * 0.062 + Math.sin(a) * 0.066], 0.01, 0, 4); } });
}

// the hidden people: tall, bright, with flowers
function elf(t, f) {
  const sk = 0xf0d8b8, l = 0xfff0c8; for (const q of [-1, 1]) f.limb(1, 0.06, q > 0 ? 0 : 0.5, 0.045, () => f.box(sk, q * 0.016, 0, 0.004, 0.02, 0.05, 0.03));
  t.lathe(W, 0, 0.022, 0, [[0.05, 0], [0.036, 0.05], [0.026, 0.075], [0.036, 0.115], [0.012, 0.135]], 9); f.lathe(GOLD, 0, 0.092, 0, [[0.029, 0], [0.029, 0.009]], 8); f.lathe(0xf8a8d0, 0, 0.022, 0, [[0.052, 0], [0.05, 0.012]], 9);
  for (const q of [-1, 1]) f.limb(2, 0.13, q > 0 ? 0 : 0.5, 0, () => { f.tube(sk, [q * 0.034, 0.142, 0], [q * 0.046, 0.108, 0.04], 0.009, 0.007, 5); }); f.blob(sk, 0, 0.18, 0, 0.024, 0.029, 0.024, 0); f.blob(0x4a2a1a, 0, 0.19, -0.01, 0.029, 0.028, 0.026, 0); f.tube(0x4a2a1a, [0, 0.19, -0.02], [0, 0.085, -0.045], 0.02, 0.004, 5); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; f.blob(i % 2 ? 0xffa8d8 : 0xfff6d8, Math.cos(a) * 0.028, 0.203, Math.sin(a) * 0.026 - 0.004, 0.009, 0.008, 0.009, 0); }
  const n = 6, p = i => { const a = -1.15 + i / n * 2.3; return [-0.02 + Math.cos(a) * 0.03, 0.12 + Math.sin(a) * 0.08, 0.055]; }; for (let i = 0; i < n; i++) f.beam(l, p(i), p(i + 1), 0.008); f.beam(0xffffff, p(0), p(n), 0.003); f.blob(l, 0.05, 0.23, 0.02, 0.008, 0.008, 0.008, 0); f.blob(l, -0.055, 0.2, -0.02, 0.007, 0.007, 0.007, 0);
}

export const BEASTS = ['dragon', 'ponti', 'golem', 'tiger', 'ogre', 'elf'];
export function beastModel(k, type, age) {
  const t = new Kit(5, true), f = new Kit(13, true); ({ dragon: () => dragon(t, f, k !== 'wild'), ponti: () => pontianak(t, f, age), golem: () => golem(t, f, k !== 'wild'), tiger: () => tiger(t, f, age), ogre: () => ogre(t, f), elf: () => elf(t, f) })[type]();
  return { tint: t.geometry(), fixed: f.geometry() };
}
