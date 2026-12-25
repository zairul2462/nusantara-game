// The three bosses, their homes, the trophies, the trader ship and the hidden weapon.
// Bosses follow the rules of units.js: { tint, fixed }, front is +z, a person is about 0.21 tall (they are drawn much bigger, see CREATURE in render.js).
import { Kit, K } from './kit.js';
import { climb } from './hex.js';

const PI = Math.PI, TAU = PI * 2, W = 0xffffff, GOLD = 0xe6b03c, V = (x, y, z) => ({ x, y, z });
const ring = (n, r, fn, o = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + o; fn(Math.cos(a) * r, Math.sin(a) * r, a, i); } };

// ---------- Garuda: half eagle, half king ----------
function garuda(t, f) {
  const red = 0xb8321f, gold = 0xf0b83a, dark = 0x7a1f18, cream = 0xf6e2b0, teal = 0x1f7a78, beak = 0xf2c84a;
  for (const q of [-1, 1]) { // eagle legs
    f.blob(gold, q * 0.055, 0.17, 0, 0.045, 0.065, 0.05, 0.08); f.tube(beak, [q * 0.06, 0.13, 0], [q * 0.062, 0.03, 0.012], 0.02, 0.015, 6); f.lathe(GOLD, q * 0.061, 0.06, 0.006, [[0.023, 0], [0.023, 0.016]], 7);
    for (const a of [-0.55, 0, 0.55, PI]) { const x = q * 0.062 + Math.sin(a) * 0.06, z = 0.012 + Math.cos(a) * 0.06; f.tube(beak, [q * 0.062, 0.03, 0.012], [x, 0.014, z], 0.014, 0.01, 5); f.tube(0x2a221e, [x, 0.016, z], [x + Math.sin(a) * 0.026, 0.0, z + Math.cos(a) * 0.026], 0.009, 0, 4); }
  }
  f.blob(red, 0, 0.27, 0, 0.1, 0.105, 0.078, 0.05); f.blob(gold, 0, 0.28, 0.03, 0.074, 0.085, 0.056, 0.04); f.blob(red, 0, 0.36, -0.005, 0.105, 0.05, 0.07, 0.04);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const x = (i - 2 + (r % 2) * 0.5) * 0.026, y = 0.22 + r * 0.03; f.tri(V(x - 0.014, y + 0.024, 0.082), V(x + 0.014, y + 0.024, 0.082), V(x, y - 0.006, 0.092), r % 2 ? cream : 0xffd06a, 1); } // chest feathers
  t.lathe(W, 0, 0.17, 0, [[0.1, 0], [0.094, 0.036]], 10); f.lathe(GOLD, 0, 0.198, 0, [[0.099, 0], [0.099, 0.014]], 10); t.box(W, 0, 0.07, 0.074, 0.07, 0.115, 0.012, { tx: 1.1 }); f.box(GOLD, 0, 0.07, 0.081, 0.074, 0.012, 0.008);
  f.lathe(GOLD, 0, 0.37, 0.004, [[0.085, 0], [0.06, 0.022], [0.045, 0.034]], 10); f.blob(0x2ac8a0, 0, 0.365, 0.082, 0.016, 0.018, 0.01, 0); // collar
  // head with a hooked beak and a high crown
  f.tube(red, [0, 0.38, 0], [0, 0.44, 0.012], 0.044, 0.036, 8); f.blob(red, 0, 0.462, 0.014, 0.05, 0.05, 0.052, 0.03); f.blob(cream, 0, 0.448, 0.032, 0.04, 0.034, 0.04, 0.02);
  f.tube(beak, [0, 0.462, 0.052], [0, 0.45, 0.112], 0.026, 0.017, 6); f.tube(beak, [0, 0.452, 0.108], [0, 0.415, 0.122], 0.017, 0.001, 6); f.tube(0xd89a2a, [0, 0.44, 0.048], [0, 0.43, 0.09], 0.017, 0.005, 5);
  for (const q of [-1, 1]) { f.blob(0xfff2a0, q * 0.029, 0.474, 0.048, 0.012, 0.012, 0.009, 0); f.blob(0x14100c, q * 0.031, 0.474, 0.056, 0.006, 0.007, 0.005, 0); f.box(dark, q * 0.028, 0.485, 0.05, 0.03, 0.009, 0.02, { rz: q * -0.45 }); for (let i = 0; i < 3; i++) f.tube(i % 2 ? gold : red, [q * 0.042, 0.47 - i * 0.012, 0], [q * (0.085 - i * 0.01), 0.49 - i * 0.03, -0.055], 0.014, 0.001, 4); }
  f.lathe(GOLD, 0, 0.498, 0.008, [[0.048, 0], [0.052, 0.012], [0.036, 0.022], [0.04, 0.032], [0.022, 0.05], [0.026, 0.058], [0.008, 0.085], [0.0005, 0.13]], 10); f.blob(0xe03a4a, 0, 0.512, 0.054, 0.012, 0.012, 0.008, 0); for (const q of [-1, 1]) f.tri(V(q * 0.045, 0.5, 0), V(q * 0.05, 0.53, 0), V(q * 0.095, 0.575, -0.01), GOLD, 1.05);
  // arms with gold bands
  for (const q of [-1, 1]) f.limb(2, 0.36, q > 0 ? 0 : 0.5, 0.2, () => { f.blob(red, q * 0.11, 0.355, 0.01, 0.034, 0.034, 0.034, 0.03); f.tube(gold, [q * 0.115, 0.35, 0.012], [q * 0.155, 0.28, 0.045], 0.026, 0.02, 6); f.tube(beak, [q * 0.155, 0.28, 0.045], [q * 0.13, 0.27, 0.12], 0.018, 0.015, 6); f.lathe(GOLD, q * 0.13, 0.3, 0.026, [[0.03, 0], [0.03, 0.014]], 7); for (const g of [-1, 0, 1]) f.tube(0x2a221e, [q * 0.13 + g * 0.012, 0.27, 0.12], [q * 0.13 + g * 0.018, 0.25, 0.155], 0.008, 0, 4); });
  // wings: three rows of feathers on each side, they beat up and down
  for (const q of [-1, 1]) f.limb(5, 0.06, 0, 0.42, () => {
    const B = u => [q * (0.07 + u * 0.44), 0.34 + Math.sin(u * PI * 0.62) * 0.2, -0.05 - u * 0.05]; for (let i = 0; i < 6; i++) { const a = B(i / 6), b = B((i + 1) / 6); f.tube(red, a, b, 0.032 - i * 0.004, 0.028 - i * 0.004, 6); }
    for (const [n, len, cols, dz, w] of [[13, 0.36, [dark, red], -0.018, 0.05], [12, 0.25, [gold, 0xe89a2a], -0.006, 0.05], [10, 0.14, [teal, 0x2a9a90], 0.006, 0.052]]) for (let i = 0; i < n; i++) { const u = (i + 0.4) / n, p = B(u), sp = 0.1 + u * 0.95, L = len * (0.62 + Math.sin((0.2 + u * 0.8) * PI * 0.8) * 0.5), dx = q * Math.sin(sp) * L, dy = -Math.cos(sp) * L, nx = -dy / L * w / 2, ny = dx / L * w / 2, c = cols[i % 2], z = p[2] + dz; f.quad(V(p[0] + nx * 0.7, p[1] + ny * 0.7, z), V(p[0] - nx * 0.7, p[1] - ny * 0.7, z), V(p[0] + dx * 0.78 - nx, p[1] + dy * 0.78 - ny, z - 0.012), V(p[0] + dx * 0.78 + nx, p[1] + dy * 0.78 + ny, z - 0.012), c, 0.85, 1); f.tri(V(p[0] + dx * 0.78 + nx, p[1] + dy * 0.78 + ny, z - 0.012), V(p[0] + dx * 0.78 - nx, p[1] + dy * 0.78 - ny, z - 0.012), V(p[0] + dx, p[1] + dy, z - 0.018), c, 1.05); }
  });
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.17, c = i % 2 ? red : gold; f.quad(V(-0.018 + a * 0.05, 0.19, -0.06), V(0.018 + a * 0.05, 0.19, -0.06), V(Math.sin(a) * 0.3 + 0.03, 0.1 + Math.abs(a) * 0.04, -0.27 * Math.cos(a) - 0.04), V(Math.sin(a) * 0.3 - 0.03, 0.1 + Math.abs(a) * 0.04, -0.27 * Math.cos(a) - 0.04), c, 0.85, 1.05); }
}

// ---------- the sea monster: a giant with a crown of horns and eight arms ----------
function kraken(t, f) {
  const sk = 0x2f6a78, li = 0x4a95a0, dk = 0x1f4854, pale = 0xe8c8b8, eye = 0xffd23a;
  f.lathe(sk, 0, -0.06, 0, [[0.16, 0], [0.155, 0.08], [0.13, 0.15]], 12); f.blob(sk, 0, 0.24, -0.03, 0.17, 0.2, 0.165, 0.05); f.blob(li, 0, 0.36, -0.075, 0.125, 0.14, 0.13, 0.05); f.blob(dk, 0.05, 0.42, -0.06, 0.05, 0.05, 0.05, 0.1); f.blob(dk, -0.08, 0.36, -0.05, 0.04, 0.045, 0.05, 0.1); f.blob(dk, -0.02, 0.47, -0.1, 0.045, 0.03, 0.045, 0.1);
  for (let i = 0; i < 7; i++) { const a = PI * (0.08 + i / 6 * 0.84), h = 0.09 + Math.sin(a) * 0.09; f.tube(0xe8dcc0, [Math.cos(a) * 0.12, 0.33 + Math.sin(a) * 0.1, -0.01], [Math.cos(a) * (0.13 + h * 0.6), 0.34 + Math.sin(a) * (0.1 + h), -0.05], 0.02, 0, 5); }
  for (const q of [-1, 1]) { f.blob(dk, q * 0.085, 0.25, 0.095, 0.052, 0.05, 0.036, 0.04); f.blob(eye, q * 0.088, 0.25, 0.115, 0.036, 0.036, 0.028, 0); f.box(0x14100c, q * 0.09, 0.226, 0.138, 0.012, 0.046, 0.01); f.box(sk, q * 0.085, 0.284, 0.118, 0.1, 0.022, 0.05, { rz: q * -0.35 }); f.quad(V(q * 0.15, 0.2, -0.03), V(q * 0.15, 0.32, -0.05), V(q * 0.26, 0.36, -0.1), V(q * 0.23, 0.17, -0.09), li, 0.85, 1.1); for (let i = 0; i < 3; i++) f.beam(pale, [q * 0.15, 0.21 + i * 0.045, -0.034], [q * 0.25, 0.2 + i * 0.07, -0.095], 0.007); }
  f.blob(0x3a1a22, 0, 0.13, 0.13, 0.07, 0.036, 0.036, 0.02); for (let i = 0; i < 7; i++) { const x = -0.054 + i * 0.018; f.tube(0xf8f0dc, [x, 0.154, 0.15], [x, 0.12, 0.166], 0.008, 0, 4); if (i % 2) f.tube(0xf8f0dc, [x, 0.106, 0.15], [x, 0.136, 0.162], 0.007, 0, 4); }
  t.lathe(W, 0, 0.055, 0, [[0.165, 0], [0.158, 0.026]], 12); // sash in the colour of its side
  for (let n = 0; n < 8; n++) { const a = n / 8 * TAU + 0.39, up = [1, 0.72, 0.9, 0.6][n % 4], cs = Math.cos(a), sn = Math.sin(a), side = n % 2 ? 1 : -1; f.limb(2, 0.02, (n * 0.31) % 1, 0.13, () => {
    const P = u => { const r = 0.13 + Math.sin(Math.min(1, u * 1.25) * PI * 0.62) * 0.24 - Math.max(0, u - 0.72) * 0.45, tw = Math.sin(u * 4.4) * 0.06 * side; return [cs * r - sn * tw, -0.07 + Math.pow(Math.max(0, u - 0.14), 0.9) * 0.6 * up, sn * r + cs * tw]; }, N = 11;
    for (let i = 0; i < N; i++) { const p = P(i / N), q = P((i + 1) / N), r0 = 0.052 * (1 - i / N) + 0.007, r1 = 0.052 * (1 - (i + 1) / N) + 0.005; f.tube(i % 3 === 2 ? li : sk, p, q, r0, r1, 6); if (i > 1) f.blob(pale, p[0] - cs * r0 * 0.75, p[1], p[2] - sn * r0 * 0.75, r0 * 0.42, r0 * 0.42, r0 * 0.42, 0); }
  }); }
}

// ---------- the ogre king ----------
function ogreKing(t, f) {
  const sk = 0x6f8a58, dk = 0x55693f, be = 0x93ab74, fur = 0x5a3a24, bone = 0xf2e8d0;
  for (const q of [-1, 1]) { f.tube(sk, [q * 0.07, 0.17, 0], [q * 0.09, 0.03, 0.01], 0.06, 0.045, 7); f.box(dk, q * 0.092, 0, 0.026, 0.09, 0.04, 0.13, { tx: 0.85 }); for (const g of [-1, 0, 1]) f.blob(bone, q * 0.092 + g * 0.026, 0.016, 0.092, 0.011, 0.01, 0.012, 0); f.lathe(fur, q * 0.085, 0.055, 0.008, [[0.055, 0], [0.058, 0.03]], 7); }
  f.lathe(fur, 0, 0.12, 0, [[0.145, 0], [0.125, 0.09]], 10); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; f.tri(V(Math.cos(a) * 0.14, 0.135, Math.sin(a) * 0.14), V(Math.cos(a + 0.5) * 0.14, 0.135, Math.sin(a + 0.5) * 0.14), V(Math.cos(a + 0.25) * 0.15, 0.07, Math.sin(a + 0.25) * 0.15), i % 2 ? fur : 0x6e4a30, 0.95); }
  t.lathe(W, 0, 0.198, 0, [[0.136, 0], [0.134, 0.034]], 10); f.blob(GOLD, 0, 0.216, 0.138, 0.034, 0.034, 0.014, 0); f.blob(0x1c1614, -0.011, 0.219, 0.15, 0.007, 0.008, 0.005, 0); f.blob(0x1c1614, 0.011, 0.219, 0.15, 0.007, 0.008, 0.005, 0);
  f.blob(sk, 0, 0.31, 0.014, 0.148, 0.125, 0.125, 0.04); f.blob(be, 0, 0.285, 0.07, 0.105, 0.09, 0.076, 0.03); f.blob(sk, 0, 0.42, -0.014, 0.145, 0.075, 0.1, 0.05);
  t.quad(V(-0.13, 0.44, -0.075), V(0.13, 0.44, -0.075), V(0.17, 0.1, -0.17), V(-0.17, 0.1, -0.17), W, 1.05, 0.8); for (let i = 0; i < 9; i++) { const a = PI * (1 + (i + 0.5) / 9); f.blob(i % 2 ? 0x8a6848 : fur, Math.cos(a) * 0.14, 0.45, Math.sin(a) * 0.09, 0.045, 0.034, 0.045, 0.2); } // cape with a fur collar
  for (let i = 0; i < 7; i++) { const a = PI * (0.12 + i / 6 * 0.76), r = 0.115; i === 3 ? f.blob(bone, 0, 0.355, 0.128, 0.026, 0.026, 0.02, 0.03) : f.tube(bone, [Math.cos(a) * r, 0.42 - Math.sin(a) * 0.055, 0.075 + Math.sin(a) * 0.045], [Math.cos(a) * r, 0.385 - Math.sin(a) * 0.055, 0.085 + Math.sin(a) * 0.045], 0.011, 0.002, 4); }
  // head: tusks, horns, crown
  f.blob(sk, 0, 0.5, 0.05, 0.08, 0.075, 0.078, 0.03); f.blob(be, 0, 0.462, 0.09, 0.062, 0.036, 0.046, 0.02); f.box(dk, 0, 0.512, 0.112, 0.12, 0.022, 0.032); f.blob(dk, 0, 0.485, 0.135, 0.023, 0.02, 0.02, 0);
  for (const q of [-1, 1]) { f.blob(0xffe04a, q * 0.031, 0.503, 0.126, 0.014, 0.011, 0.008, 0); f.blob(0x8a1a12, q * 0.031, 0.503, 0.133, 0.005, 0.007, 0.004, 0); f.tube(bone, [q * 0.036, 0.452, 0.122], [q * 0.05, 0.51, 0.148], 0.014, 0, 5); f.tube(dk, [q * 0.074, 0.505, 0.04], [q * 0.14, 0.53, 0.01], 0.026, 0.002, 5); f.lathe(GOLD, q * 0.108, 0.49, 0.022, [[0.014, 0], [0.014, 0.006]], 7); f.tube(0x3a2a22, [q * 0.055, 0.555, 0.02], [q * 0.11, 0.61, 0.0], 0.022, 0.016, 6); f.tube(0x3a2a22, [q * 0.11, 0.61, 0.0], [q * 0.105, 0.68, 0.03], 0.016, 0, 6); }
  f.box(0x3a1a18, 0, 0.45, 0.128, 0.07, 0.012, 0.012); f.lathe(GOLD, 0, 0.548, 0.04, [[0.064, 0], [0.069, 0.024]], 10); ring(8, 0.066, (x, z, a, i) => { f.tube(GOLD, [x, 0.568, 0.04 + z], [x * 1.12, 0.612, 0.04 + z * 1.12], 0.016, 0, 4); if (i % 2) f.blob(0xe03a4a, x * 1.05, 0.56, 0.04 + z * 1.05, 0.009, 0.009, 0.009, 0); });
  // arms: a fist and a tree-trunk club with iron rings
  f.limb(2, 0.42, 0.5, 0.2, () => { f.blob(sk, -0.155, 0.41, 0, 0.062, 0.058, 0.06, 0.05); f.tube(sk, [-0.16, 0.4, 0], [-0.22, 0.27, 0.03], 0.052, 0.046, 7); f.tube(sk, [-0.22, 0.27, 0.03], [-0.2, 0.18, 0.1], 0.046, 0.04, 7); f.blob(dk, -0.2, 0.165, 0.11, 0.048, 0.044, 0.048, 0.05); f.lathe(GOLD, -0.215, 0.225, 0.062, [[0.052, 0], [0.052, 0.022]], 8); });
  f.limb(2, 0.42, 0, 0.22, () => { f.blob(sk, 0.155, 0.41, 0, 0.062, 0.058, 0.06, 0.05); f.tube(sk, [0.16, 0.4, 0], [0.23, 0.3, 0.05], 0.052, 0.046, 7); f.tube(sk, [0.23, 0.3, 0.05], [0.22, 0.29, 0.15], 0.046, 0.04, 7); f.blob(dk, 0.22, 0.29, 0.155, 0.048, 0.044, 0.048, 0.05);
    const A = [0.22, 0.17, 0.13], B = [0.235, 0.74, 0.27], P = u => A.map((v, i) => v + (B[i] - v) * u); f.tube(0x6a4426, A, B, 0.026, 0.078, 8, 0xc79c68); for (const u of [0.5, 0.68, 0.86]) { const p = P(u), q = P(u + 0.05); f.tube(0x434a52, p, q, 0.034 + u * 0.052, 0.036 + u * 0.054, 8); } for (let i = 0; i < 10; i++) { const a = i * 2.1, u = 0.52 + (i % 5) * 0.1, p = P(u), r = 0.03 + u * 0.05; f.tube(0xd0ccc0, [p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r], [p[0] + Math.cos(a) * (r + 0.05), p[1] + 0.012, p[2] + Math.sin(a) * (r + 0.05)], 0.014, 0, 4); } });
}

export const BOSS_UNITS = ['b_garuda', 'b_laut', 'b_ogre'];
export function bossModel(type) { const t = new Kit(5, true), f = new Kit(17, true); ({ b_garuda: garuda, b_laut: kraken, b_ogre: ogreKing })[type](t, f); return { tint: t.geometry(), fixed: f.geometry() }; }

// ---------- their homes. World size: a tile is about 1 from the middle to a corner, y = 0 is the top of the tile ----------
const skull = (b, x, y, z, s, ry = 0) => b.at(x, y, z, ry, () => { b.blob(0xf0e8d4, 0, 0.032, 0, 0.03, 0.028, 0.032, 0.03); b.box(0xe4dac4, 0, 0, 0.012, 0.034, 0.018, 0.028); for (const q of [-1, 1]) b.blob(0x1c1614, q * 0.012, 0.034, 0.027, 0.008, 0.009, 0.006, 0); }, s);
const WAYS = [[1, 0], [-1, 0], [-0.5, 0.866], [0.5, 0.866]], onWay = (x, z, w) => WAYS.some(([a, c]) => x * a + z * c > 0 && Math.abs(x * c - z * a) < w); // the four ways in
// things along a way: fn gets steps from the boss, height over the ground of the boss, 0..1 from foot to top. Local +z points away from the boss
const along = (b, dep, n, fn) => { for (const [a, c] of WAYS) b.at(0, 0, 0, Math.atan2(a, c), () => { for (let i = 0; i < n; i++) { const t = -0.36 + i / (n - 1) * 0.8, u = climb(t, 0); fn(1.732 * (2 - t), dep * (u - 1), u, i); } }); };
// the outer edge of the fighting ground: fn gets a point on it (3 on each side of a tile), but not where a way comes in
const edge = fn => { const S = 1.732, H = [[0, 0], ...WAYS, [0.5, -0.866], [-0.5, -0.866]], shut = [...H, ...WAYS.map(([a, c]) => [a * 2, c * 2])]; for (const [a, c] of WAYS) for (let k = 0; k < 6; k++) { const e = Math.cos(k * PI / 3), f = Math.sin(k * PI / 3); if (shut.some(([p, q]) => Math.hypot(p - a - e, q - c - f) < 0.1)) continue; for (const s of [-0.36, 0, 0.36]) fn((a + e * 0.5) * S - f * s, (c + f * 0.5) * S + e * s, e, f); } };
const HOME = {
  garuda(b) { // cliffs all around the peak and a nest on top
    let n = 0; edge((x, z, e, f) => { for (let l = 0; l < 4; l++) b.blob([0x8f8b80, 0x7d786e, 0xa09a8c][(n + l) % 3], x + e * (0.02 + l * 0.05), -0.12 - l * 0.34, z + f * (0.02 + l * 0.05), 0.24 + l * 0.02, 0.27, 0.24 + l * 0.02, 0.22); if (n++ % 3 === 1) b.blob(0x5f8a3a, x + e * 0.06, 0.06, z + f * 0.06, 0.17, 0.06, 0.17, 0.2); });
    along(b, 1.25, 10, (z, y, u, i) => { b.box(i % 2 ? 0xb3ab98 : 0xa39b88, b.rr(-0.02, 0.02), y - 0.09, z, b.rr(0.56, 0.62), 0.135, 0.15, { ry: b.rr(-0.05, 0.05) }); for (const q of [-1, 1]) { const h = 1.25 * u; b.blob([0x8f8b80, 0x7d786e, 0xa09a8c][i % 3], q * b.rr(0.44, 0.52), y - h * 0.45, z, 0.13 + u * 0.05, h * 0.5 + 0.09, 0.13, 0.2); if (i % 4 === 1) b.blob(0x5f8a3a, q * 0.47, y + 0.08, z, 0.1, 0.05, 0.1, 0.2); } });
    along(b, 1.25, 2, (z, y, u, i) => { if (!i) for (const q of [-1, 1]) { b.cyl(0x6b4626, q * 0.42, y - 0.05, z, 0.026, 0.5, 6); b.blob(GOLD, q * 0.42, y + 0.48, z, 0.045, 0.045, 0.045, 0); b.quad(V(q * 0.42, y + 0.42, z), V(q * 0.42 + 0.17, y + 0.38, z), V(q * 0.42 + 0.15, y + 0.2, z), V(q * 0.42, y + 0.18, z), 0xb8321f, 0.9, 1.1); } });
    ring(30, 0.66, (x, z, a, i) => { if (onWay(Math.cos(a + 0.27) * 0.66, Math.sin(a + 0.27) * 0.66, 0.2)) return; const r = b.rr(0.9, 1.12), y = 0.02 + (i % 3) * 0.055; b.beam([0x7a5632, 0x94703e, 0x5f4226][i % 3], [x * r, y, z * r], [Math.cos(a + 0.55) * 0.66 * r, y + b.rr(0, 0.07), Math.sin(a + 0.55) * 0.66 * r], 0.05); }); b.pad(0xb8955a, 0, 0, 0.62, 0.62, 0.03, 12);
    for (const [x, z] of [[-0.42, 0.24], [-0.33, 0.38], [0.44, 0.22]]) b.blob(0xf6d04a, x, 0.11, z, 0.075, 0.1, 0.075, 0.02); for (let i = 0; i < 5; i++) { const a = i * 1.3; b.quad(V(Math.cos(a) * 0.72, 0.13, Math.sin(a) * 0.72), V(Math.cos(a) * 0.72 + 0.03, 0.13, Math.sin(a) * 0.72), V(Math.cos(a) * 0.86 + 0.05, 0.3, Math.sin(a) * 0.86), V(Math.cos(a) * 0.86, 0.3, Math.sin(a) * 0.86), i % 2 ? 0xb8321f : 0xf0b83a, 0.9, 1.1); }
  },
  ogre(b) { // a pit with bones, stakes on the edge and a cave behind
    along(b, -0.62, 7, (z, y, u, i) => { b.tube(i % 2 ? 0x7a5632 : 0x94703e, [-0.3, y + 0.015, z], [0.3, y + 0.015, z], 0.03, 0.026, 6); for (const q of [-1, 1]) { b.blob([0x6e675c, 0x7d766a][i % 2], q * b.rr(0.44, 0.52), y + 0.62 * u + 0.01, z, 0.1, 0.07 + u * 0.05, 0.1, 0.25); } if (i === 1) for (const q of [-1, 1]) { b.cyl(0x4d3222, q * 0.42, y, z, 0.026, 0.52, 5); skull(b, q * 0.42, y + 0.5, z, 2.2); } });
    b.pad(0x3a3028, 0, 0, 0.92, 0.92, 0.02, 14); ring(18, 0.93, (x, z, a, i) => { if (z > -0.4) return; b.blob([0x6e675c, 0x5c564c, 0x7d766a][i % 3], x, b.rr(0.1, 0.5), z, 0.15, 0.2, 0.15, 0.25); }); let n = 0; edge((x, z, e, f) => { b.blob([0x6e675c, 0x7d766a][n % 2], x + e * 0.1, 0.64, z + f * 0.1, 0.17, 0.12, 0.17, 0.25); if (n % 2) b.blob(0x5c564c, x - e * 0.05, 0.1, z - f * 0.05, 0.16, 0.2, 0.16, 0.25); if (n++ % 3 !== 1) b.tube(0x7a5632, [x, 0.55, z], [x - e * 0.2, 1.0, z - f * 0.2], 0.032, 0.002, 5); });
    b.at(0, 0, -0.78, 0, () => { b.blob(0x5c564c, 0, 0.45, -0.1, 0.52, 0.52, 0.25, 0.12); b.blob(0x120e0c, 0, 0.3, 0.12, 0.27, 0.36, 0.06, 0.05); for (const q of [-1, 1]) { b.tube(0xf2e8d0, [q * 0.3, 0, 0.16], [q * 0.32, 0.55, 0.14], 0.05, 0.035, 6); b.tube(0xf2e8d0, [q * 0.32, 0.55, 0.14], [q * 0.08, 0.84, 0.16], 0.035, 0.004, 6); } skull(b, 0, 0.72, 0.15, 3.2); });
    for (const [x, z, s, r] of [[-0.6, 0.35, 1.9, 0.6], [-0.48, 0.5, 1.6, -0.3], [0.62, 0.3, 1.7, -0.7], [-0.68, 0.1, 1.5, 1.2]]) skull(b, x, 0.02, z, s, r); for (const [x, z, k] of [[-1.9, 0.2, 2], [1.75, -0.3, 1.8], [-1.0, 1.75, 1.7], [1.2, 1.3, 2.1], [0.1, 1.1, 1.6]]) skull(b, x, 0, z, k, x * 2); for (let i = 0; i < 22; i++) { const a = b.rnd() * PI, r = b.rr(0.5, 2.1), x = Math.cos(a) * r, z = Math.sin(a) * r, d = b.rnd() * 3; b.tube(0xe8dec6, [x, 0.05, z], [x + Math.cos(d) * 0.17, 0.05, z + Math.sin(d) * 0.17], 0.018, 0.018, 5); }
    for (const q of [-1, 1]) { b.cyl(0x4d3222, q * 0.62, 0, -0.42, 0.028, 0.62, 5); b.cone(0xff9a2a, q * 0.62, 0.62, -0.42, 0.065, 0.19, 6); b.cone(0xffe27a, q * 0.62, 0.62, -0.42, 0.035, 0.11, 5); } b.lathe(0xf0b82c, 0, 0.02, 0.62, [[0.16, 0], [0.1, 0.05], [0.0005, 0.1]], 10);
  },
  laut(b) { // black rocks and a wreck. y = 0 is the water
    for (const [x, z, r, h] of [[-0.72, -0.42, 0.2, 0.42], [-0.56, -0.62, 0.17, 0.3], [0.74, -0.4, 0.19, 0.36], [0.6, -0.6, 0.15, 0.55], [-0.86, 0.12, 0.13, 0.2], [0.86, 0.14, 0.14, 0.22], [-0.52, 0.66, 0.1, 0.12], [0.5, 0.7, 0.12, 0.14]]) { b.blob(0x3f4a50, x, h * 0.3, z, r, h * 0.8, r, 0.22); b.blob(0x4f8a6a, x, h * 0.05, z, r * 1.12, 0.06, r * 1.12, 0.2); }
    b.at(-0.2, 0.05, -0.82, 0.5, () => { b.boat(0, 0, 0, 1.15, 0.2, { c: 0x5f3f28, trim: 0x2e1e14 }); b.tube(0x4a3020, [0, 0.05, 0], [0.18, 0.72, 0.05], 0.028, 0.016, 6); b.beam(0x4a3020, [-0.02, 0.5, 0.03], [0.32, 0.56, 0.05], 0.022); b.quad(V(0.02, 0.2, 0.05), V(0.2, 0.26, 0.05), V(0.3, 0.54, 0.05), V(0.0, 0.5, 0.04), 0xd8cdb4, 0.85, 1.05); });
    ring(16, 0.62, (x, z, a) => { const c = Math.cos(a + TAU / 16) * 0.62, d = Math.sin(a + TAU / 16) * 0.62; b.quad(V(x, 0.012, z), V(c, 0.012, d), V(c * 1.07, 0.012, d * 1.07), V(x * 1.07, 0.012, z * 1.07), 0xe8f6f8, 1.1); });
  },
};
export const homeModel = k => { const b = new Kit(23); HOME[k](b); return b.geometry(); };

// ---------- trophies in front of the winner's palace ----------
const TROPHY = {
  garuda(b) { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.24; b.quad(V(-0.012, 0.13, 0), V(0.012, 0.13, 0), V(Math.sin(a) * 0.2 + 0.024, 0.13 + Math.cos(a) * 0.24, 0), V(Math.sin(a) * 0.2 - 0.024, 0.13 + Math.cos(a) * 0.24, 0), i % 2 ? 0xb8321f : 0xf0b83a, 0.9, 1.1); } b.blob(GOLD, 0, 0.15, 0.012, 0.034, 0.034, 0.02, 0); },
  laut(b) { let p = [0, 0.1, 0]; for (let i = 0; i < 9; i++) { const a = i * 0.62, q = [Math.sin(a) * 0.075 * (1 - i / 14), 0.12 + i * 0.03, Math.cos(a) * 0.05 - 0.05]; b.tube(i % 2 ? 0x4a95a0 : 0x2f6a78, p, q, 0.034 - i * 0.003, 0.031 - i * 0.003, 6); b.blob(0xe8c8b8, q[0], q[1], q[2] + 0.024 - i * 0.002, 0.012, 0.012, 0.01, 0); p = q; } },
  ogre(b) { skull(b, 0, 0.12, 0, 3.4); for (const q of [-1, 1]) { b.tube(0x3a2a22, [q * 0.07, 0.29, -0.01], [q * 0.14, 0.35, -0.02], 0.024, 0.017, 6); b.tube(0x3a2a22, [q * 0.14, 0.35, -0.02], [q * 0.13, 0.43, 0.01], 0.017, 0, 6); b.tube(0xf8f0dc, [q * 0.035, 0.14, 0.08], [q * 0.05, 0.2, 0.11], 0.013, 0, 4); } b.lathe(GOLD, 0, 0.3, 0, [[0.066, 0], [0.072, 0.022]], 9); ring(7, 0.07, (x, z) => b.tube(GOLD, [x, 0.318, z], [x * 1.12, 0.36, z * 1.12], 0.015, 0, 4)); },
};
export const trophyModel = k => { const b = new Kit(29); b.box(0x8e887c, 0, 0, 0, 0.17, 0.045, 0.13, { tx: 0.9, tz: 0.9 }); b.box(0x4d3222, 0, 0.045, 0, 0.11, 0.075, 0.08); b.box(GOLD, 0, 0.066, 0.041, 0.07, 0.03, 0.006); TROPHY[k](b); return b.geometry(); };

// the war flag of a hero who leads an army: pole and gold are fixed, the cloth takes the colour of the player
export function leadModel() {
  const f = new Kit(41), t = new Kit(43, true); f.cyl(0x4d3222, 0, 0, 0, 0.007, 0.5, 5); f.cone(GOLD, 0, 0.5, 0, 0.014, 0.045, 5); f.beam(0x4d3222, [0, 0.485, 0], [0.13, 0.485, 0], 0.008);
  const Y = [0.48, 0.41, 0.34, 0.27], Z = [0, 0.012, -0.008, 0.01]; for (let i = 0; i < 3; i++) t.quad(V(0.008, Y[i + 1], Z[i + 1]), V(0.125, Y[i + 1], Z[i + 1]), V(0.125, Y[i], Z[i]), V(0.008, Y[i], Z[i]), 0xffffff, 0.95, 1.05); t.tri(V(0.008, 0.27, 0.01), V(0.066, 0.215, 0), V(0.125, 0.27, 0.01), 0xffffff, 1); f.lathe(GOLD, 0.066, 0.375, 0.0, [[0.022, 0], [0.022, 0.006]], 8); return { fixed: f.geometry(), tint: t.geometry() };
}

// ---------- the trader's junk and the hidden weapon ----------
export function traderModel() {
  const b = new Kit(31); b.boat(0, 0, 0, 1.25, 0, { c: 0x8a4a2a, trim: 0xd8a83a }); b.box(0x7a3a24, 0, 0.12, -0.24, 0.16, 0.12, 0.16); b.roof({ x: 0, y: 0.24, z: -0.24, len: 0.22, dep: 0.24, h: 0.09, mat: 'tile', ry: PI / 2 });
  for (const [z, h, w, c] of [[0.17, 0.58, 0.3, 0xc8382a], [-0.06, 0.74, 0.38, 0xd84a30]]) { b.cyl(0x4d3222, 0, 0.05, z, 0.016, h + 0.12, 6, 0.01); for (let i = 0; i < 5; i++) { const y0 = 0.2 + i * (h - 0.16) / 5, y1 = 0.2 + (i + 1) * (h - 0.16) / 5, s0 = w * (1 - i * 0.07), s1 = w * (1 - (i + 1) * 0.07); b.quad(V(-s0 * 0.4, y0, z + 0.022), V(s0 * 0.6, y0, z + 0.022), V(s1 * 0.6, y1, z + 0.022), V(-s1 * 0.4, y1, z + 0.022), i % 2 ? c : 0xf0b84a, 0.92, 1.05); b.beam(0x5a3a1c, [-s0 * 0.42, y0, z + 0.028], [s0 * 0.62, y0, z + 0.028], 0.013); } }
  for (const [x, z, c] of [[0.05, 0.3, 0xa87a4c], [-0.05, 0.28, 0x94623a], [0.0, 0.05, 0xb88a5a]]) b.box(c, x, 0.09, z, 0.07, 0.07, 0.07); b.cyl(0x4d3222, 0, 0.1, 0.44, 0.008, 0.16, 5); b.blob(0xff5a3a, 0, 0.25, 0.44, 0.032, 0.038, 0.032, 0); return b.geometry();
}
export function relicModel() { // a wavy blade standing in a stone, with a golden glow
  const b = new Kit(37); b.blob(0x8e887c, 0, 0.03, 0, 0.12, 0.07, 0.1, 0.2); b.blob(0x5f8a3a, 0.07, 0.05, 0.03, 0.05, 0.03, 0.05, 0.2); let p = [0, 0.06, 0]; for (let i = 0; i < 7; i++) { const q = [Math.sin(i * 1.7) * 0.016, 0.09 + i * 0.036, 0]; b.tube(i % 2 ? 0xe8f0f8 : 0xc8d4e0, p, q, 0.012 + i * 0.0025, 0.014 + i * 0.0025, 4); p = q; }
  b.box(GOLD, 0, 0.31, 0, 0.1, 0.018, 0.03); b.tube(0x7a3a1c, [0, 0.325, 0], [0.012, 0.4, 0], 0.014, 0.017, 6); b.blob(GOLD, 0.016, 0.41, 0, 0.022, 0.02, 0.02, 0); return b.geometry();
}
