// Ages 3 and 4 of the seven later kingdoms: colours, roof crowns, finials, front markers and round felt houses, used by steam.js and suria.js.
import { K } from './kit.js';

const PI = Math.PI, TAU = PI * 2, G = K.gold;
const V = (x, y, z) => ({ x, y, z });
// steam city colours. rc = cone roof colour
export const STEAM7 = {
  majapahit: { wall: 0xa04a2e, wall2: 0xc9793c, band: 0xe8c890, mat: 'sirap', trim: 0xd9a53a, accent: 0x7a1f1f, dome: 0x443a34, rc: 0x4a3f38, row: [0xc8785a, 0xe0b070, 0xa8583c] },
  khmer: { wall: 0xc4b08a, wall2: 0xa87448, band: 0xf2e6c8, mat: 'angkor', trim: 0xe0b040, accent: 0x1f6a6a, dome: 0xd0a850, rc: 0xa87448, row: [0xd8c498, 0x7fb0a4, 0xb88a5c] },
  daiviet: { wall: 0xdab45e, wall2: 0xc9b48a, band: 0xfff2d0, mat: 'river', trim: 0x6a8a4a, accent: 0x23563a, dome: 0x9c4632, rc: 0x9c4632, row: [0xe8c870, 0x8fb088, 0xd09a50] },
  ming: { wall: 0xa83a2e, wall2: 0xc4c8c4, band: 0xf0ece0, mat: 'imperial', trim: 0xc8862a, accent: 0x2f5f86, dome: 0xe0a42a, rc: 0xe0a42a, row: [0x9aa2a6, 0xa83a2e, 0xb8bcb6] },
  joseon: { wall: 0xefe8da, wall2: 0xc8a888, band: 0x3a7a68, mat: 'giwa', trim: 0xd8d4c8, accent: 0xa8382e, dome: 0x46505a, rc: 0x46505a, row: [0xf4eee0, 0xc8a888, 0xdcd8cc] },
  chola: { wall: 0xdc9a58, wall2: 0xd8b07a, band: 0xf2dfb4, mat: 'terra', trim: 0xe8b83a, accent: 0x9a2a3a, dome: 0xb8623a, rc: 0xb8623a, row: [0xe8a860, 0xc86a5a, 0x7fae9c] },
  mongol: { wall: 0xeee4d0, wall2: 0xd8c09a, band: 0x4a78b0, mat: 'sky', trim: 0xc8902e, accent: 0x2a4a7a, dome: 0xe0ac40, rc: 0xf0e8d6, row: [0xf0e8d6, 0xd8c09a, 0xe4d6bc] },
};
// solar city colours
export const SURIA7 = {
  majapahit: { body: 0xf4e4d4, rib: 0xb8502e, dark: 0x3a2a24, glass: 0x5a463c, glow: 0xffb04a, accent: 0x8a2424, wing: 'ijuk' },
  khmer: { body: 0xeadfc4, rib: 0xd8a838, dark: 0x33484a, glass: 0x3fb8ac, glow: 0x40f0d8, accent: 0x1f6a6a, wing: 'angkor' },
  daiviet: { body: 0xf4f0dc, rib: 0x3a8a5a, dark: 0x2a3a30, glass: 0x8fd0a0, glow: 0x8affa0, accent: 0xc8402e, wing: 'river' },
  ming: { body: 0xf8efe8, rib: 0xe8b83a, dark: 0x4a1a1e, glass: 0xcc4a3c, glow: 0xd49aff, accent: 0xa8281e, wing: 'imperial' },
  joseon: { body: 0xf4f4f0, rib: 0x2f7a68, dark: 0x28323e, glass: 0x9fc8d8, glow: 0xff8ac8, accent: 0x28486a, wing: 'giwa' },
  chola: { body: 0xf4dcb4, rib: 0xd8802a, dark: 0x4a2a2a, glass: 0xe0a850, glow: 0xff9a3a, accent: 0x9a2a3a, wing: 'terra' },
  mongol: { body: 0xfaf4e6, rib: 0xc8902e, dark: 0x2a3a52, glass: 0x5a9ad8, glow: 0x6ac8ff, accent: 0x2a4a7a, wing: 'sky' },
};

// four-sided roof with a hollow curve and lifted corners. w = half width, t = top width share
export const swept = (b, x, y, z, w, h, c, trim, { lift = 0.2, t = 0.12, dw = 1 } = {}) => { for (let i = 0; i < 4; i++) b.at(x, y, z, i * PI / 2, () => { const q = i % 2 ? [w * dw, w] : [w, w * dw], P = (u, f, yy) => V(u * q[0] * f, yy, q[1] * f), L = lift * w, e = 0.05 * w;
  for (const s of [-1, 1]) { b.quad(P(s, 1, L), P(0, 1, 0), P(0, 0.55, h * 0.42), P(s, 0.55, h * 0.42), c, 0.9, 1); b.quad(P(s, 1, L - e), P(0, 1, -e), P(0, 1, 0), P(s, 1, L), trim, 0.85); b.tri(P(s, 1, L - e), P(0, 1, -e), V(0, h * 0.2, 0), c, 0.55); }
  b.quad(P(-1, 0.55, h * 0.42), P(1, 0.55, h * 0.42), P(1, t, h), P(-1, t, h), c, 1, 1.12); const r = (f, yy) => { const p = P(1, f, yy + 0.02 * w); return [p.x, p.y, p.z]; }; b.beam(trim, r(1, L), r(0.55, h * 0.42), 0.07 * w); b.beam(trim, r(0.55, h * 0.42), r(t, h), 0.07 * w); }); };
const horns = (b, x, y, z, s, c) => { for (const q of [-1, 1]) { b.tube(c, [x + q * 0.2 * s, y, z], [x + q * 0.42 * s, y + 0.2 * s, z], 0.07 * s, 0.05 * s, 5); b.tube(c, [x + q * 0.42 * s, y + 0.2 * s, z], [x + q * 0.34 * s, y + 0.44 * s, z], 0.05 * s, 0.012 * s, 5); } };
// small gold finial, about 0.7 s high
export const finial7 = (b, k, x, y, z, s) => { const L = p => b.lathe(G, x, y, z, p.map(([r, h]) => [r * s + 0.0004, h * s]), 7);
  if (k === 'majapahit') { for (let i = 0; i < 3; i++) b.box(G, x, y + i * 0.13 * s, z, (0.26 - i * 0.07) * s, 0.09 * s, (0.26 - i * 0.07) * s, { tx: 0.7, tz: 0.7 }); b.cone(G, x, y + 0.34 * s, z, 0.05 * s, 0.4 * s, 5); }
  else if (k === 'khmer') L([[0.08, 0], [0.17, 0.12], [0.15, 0.24], [0.07, 0.42], [0, 0.66]]);
  else if (k === 'daiviet') { b.blob(G, x, y + 0.14 * s, z, 0.1 * s, 0.12 * s, 0.1 * s, 0); horns(b, x, y, z, s * 0.9, 0x3a7a4a); }
  else if (k === 'ming') L([[0.12, 0], [0.12, 0.06], [0.06, 0.1], [0.16, 0.26], [0.13, 0.4], [0.03, 0.48], [0, 0.62]]);
  else if (k === 'joseon') { b.box(0xe8e4d8, x, y, z, 0.4 * s, 0.1 * s, 0.1 * s); for (const q of [-1, 1]) b.box(0x3c4650, x + q * 0.2 * s, y, z, 0.08 * s, 0.24 * s, 0.12 * s, { rz: -q * 0.25 }); }
  else if (k === 'chola') { for (const q of [-1, 0, 1]) { const u = x + q * 0.2 * s, m = q ? 0.7 : 1; b.lathe(0xd8a03a, u, y, z, [[0.05 * s * m, 0], [0.09 * s * m, 0.1 * s * m], [0.03 * s * m, 0.2 * s * m], [0.0004, 0.5 * s * m]], 6); } }
  else { b.cyl(K.dark, x, y, z, 0.02 * s, 0.7 * s, 5); b.cyl(G, x, y + 0.42 * s, z, 0.13 * s, 0.05 * s, 8); b.cyl(0x2a2422, x, y + 0.18 * s, z, 0.13 * s, 0.24 * s, 7, 0.09 * s); b.cone(G, x, y + 0.6 * s, z, 0.05 * s, 0.2 * s, 5); } };
// felt dome over a rounded box: w, d = full sizes, h = height
const SE = (a, w, d) => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.sqrt(Math.abs(c)) * w / 2, Math.sign(s) * Math.sqrt(Math.abs(s)) * d / 2]; };
export const drum = (b, x, y, z, w, d, h, c, n = 16) => { for (let i = 0; i < n; i++) { const [p, q] = SE(i / n * TAU, w, d), [r, s] = SE((i + 1) / n * TAU, w, d); b.quad(V(x + p, y, z + q), V(x + r, y, z + s), V(x + r, y + h, z + s), V(x + p, y + h, z + q), c, 0.9, 1); b.tri(V(x + p, y + h, z + q), V(x + r, y + h, z + s), V(x, y + h, z), c, 1); } };
export const felt = (b, x, y, z, w, d, h, c, trim, ry = 0) => b.at(x, y, z, ry, () => { const m = Math.max(1, Math.round(w / d / 1.25)), n = 12, W = w / m; for (let j = 0; j < m; j++) { const o = -w / 2 + (j + 0.5) * W, R = [[1.04, 0], [0.94, 0.42], [0.62, 0.8], [0.16, 1]], P = (i, r) => { const [p, q] = SE(i / n * TAU, W * r[0], d * r[0]); return V(o + p, r[1] * h, q); };
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) b.quad(P(i, R[k]), P(i + 1, R[k]), P(i + 1, R[k + 1]), P(i, R[k + 1]), c, 0.94 + k * 0.03, 0.98 + k * 0.03);
  for (let i = 0; i < n; i += 2) for (let k = 0; k < 3; k++) { const p = P(i, R[k]), q = P(i, R[k + 1]); b.beam(trim, [p.x, p.y + 0.002, p.z], [q.x, q.y + 0.002, q.z], 0.01); } b.cyl(trim, o, h * 0.98, 0, Math.min(W, d) * 0.1, 0.02, 8); } });
// big roof in place of a dome. r = radius of the room below
export const topper7 = (b, k, x, y, z, r, c, S) => { const T = S.trim ?? S.rib, W = (yy, w, h, o) => swept(b, x, y + yy * r, z, w * r, h * r, c, T, o), box = (yy, w, h, cc) => b.box(cc, x, y + yy * r, z, w * r * 2, h * r, w * r * 2), F = (yy, s) => finial7(b, k, x, y + yy * r, z, s * r);
  if (k === 'majapahit') { W(0, 1.4, 0.9, { lift: 0.03, t: 0.4 }); box(0.78, 0.5, 0.3, S.wall ?? S.rib); W(1.02, 0.95, 0.95, { lift: 0.03, t: 0.16 }); F(1.95, 1.1); }
  else if (k === 'khmer') { b.lathe(c, x, y, z, [[0.95, 0], [1.06, 0.2], [0.98, 0.42], [1.02, 0.46], [0.86, 0.78], [0.9, 0.82], [0.62, 1.16], [0.65, 1.2], [0.34, 1.5], [0.1, 1.72]].map(([a, h]) => [a * r, h * r]), 12); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; b.cone(T, x + Math.cos(a) * r, y + 0.1 * r, z + Math.sin(a) * r, 0.16 * r, 0.42 * r, 4); } F(1.68, 0.9); }
  else if (k === 'daiviet') { box(0, 0.66, 0.55, S.band ?? S.body); W(0.42, 1.4, 1.05, { lift: 0.32, t: 0.3 }); horns(b, x, y + 1.42 * r, z, r * 1.3, T); b.blob(G, x, y + 1.62 * r, z, 0.17 * r, 0.17 * r, 0.17 * r, 0); }
  else if (k === 'ming') { W(0, 1.45, 0.6, { lift: 0.16, t: 0.62 }); box(0.42, 0.72, 0.36, S.accent); W(0.74, 1.2, 0.95, { lift: 0.18, t: 0.1 }); F(1.66, 0.95); }
  else if (k === 'joseon') { box(0, 0.7, 0.55, S.wall ?? S.body); W(0.42, 1.5, 0.95, { lift: 0.24, t: 0.34 }); b.box(0xe8e4d8, x, y + 1.35 * r, z, 1.1 * r, 0.14 * r, 0.16 * r); for (const q of [-1, 1]) b.box(0x3c4650, x + q * 0.55 * r, y + 1.35 * r, z, 0.14 * r, 0.32 * r, 0.2 * r, { rz: -q * 0.2 }); }
  else if (k === 'chola') { W(0, 1.35, 0.6, { lift: 0.02, t: 0.68 }); box(0.4, 0.74, 0.34, S.band ?? S.body); W(0.7, 1.02, 0.55, { lift: 0.02, t: 0.66 }); b.tube(G, [x - 0.62 * r, y + 1.32 * r, z], [x + 0.62 * r, y + 1.32 * r, z], 0.34 * r, 0.34 * r, 9); F(1.62, 0.9); }
  else { felt(b, x, y, z, r * 2.3, r * 2.3, r * 0.95, c, T); F(0.93, 1.3); } };
// solar tower crown, about 1.2 s high
export const crown7 = (b, k, x, y, z, s, S) => { const orb = (yy, r) => b.blob(S.glow, x, y + yy * s, z, r * s, r * s, r * s, 0);
  if (k === 'majapahit') { for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { const w = (0.36 - i * 0.055) * s; b.box(i % 2 ? S.body : S.rib, x + q * (0.09 * s + w / 2), y + i * 0.2 * s, z, w, 0.2 * s, (0.5 - i * 0.07) * s); } orb(0.62, 0.085); }
  else if (k === 'khmer') { b.lathe(S.rib, x, y, z, [[0.28, 0], [0.42, 0.2], [0.38, 0.42], [0.4, 0.45], [0.27, 0.74], [0.29, 0.77], [0.1, 1.05], [0.0006, 1.3]].map(([a, h]) => [a * s, h * s]), 10); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.cone(S.glow, x + Math.cos(a) * 0.38 * s, y + 0.08 * s, z + Math.sin(a) * 0.38 * s, 0.07 * s, 0.26 * s, 4); } }
  else if (k === 'daiviet') { // bamboo shoot with open leaves
    b.lathe(0x6fa850, x, y, z, [[0.24, 0], [0.32, 0.22], [0.27, 0.5], [0.15, 0.85], [0.0006, 1.25]].map(([a, h]) => [a * s, h * s]), 9); for (const [h, r] of [[0.24, 0.33], [0.52, 0.275], [0.8, 0.175]]) b.lathe(S.glow, x, y + h * s, z, [[r * s, 0], [r * s * 0.97, 0.035 * s]], 9);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6, P = (r, h, w) => V(x + (Math.cos(a) * r - Math.sin(a) * w) * s, y + h * s, z + (Math.sin(a) * r + Math.cos(a) * w) * s), u = i % 2 ? 0.16 : 0; b.quad(P(0.26, u, -0.1), P(0.26, u, 0.1), P(0.46, u + 0.3, 0.09), P(0.46, u + 0.3, -0.09), S.rib, 0.95, 1.1); b.tri(P(0.46, u + 0.3, -0.09), P(0.46, u + 0.3, 0.09), P(0.68, u + 0.42, 0), S.rib, 1.15); } }
  else if (k === 'ming' || k === 'joseon') { const m = k === 'ming', c = m ? 0xe0a42a : 0x46505a; b.box(S.rib, x, y, z, 0.6 * s, 0.14 * s, 0.6 * s); swept(b, x, y + 0.12 * s, z, 0.68 * s, (m ? 0.32 : 0.5) * s, c, m ? S.accent : S.body, { lift: 0.2, t: m ? 0.55 : 0.22 }); if (m) { b.box(S.accent, x, y + 0.36 * s, z, 0.5 * s, 0.16 * s, 0.5 * s); swept(b, x, y + 0.5 * s, z, 0.52 * s, 0.42 * s, c, S.accent, { lift: 0.2, t: 0.1 }); } b.cyl(G, x, y + (m ? 0.9 : 0.6) * s, z, 0.03 * s, 0.22 * s, 5); orb(m ? 1.18 : 0.88, 0.1); }
  else if (k === 'chola') { for (let i = 0; i < 4; i++) { const w = (0.8 - i * 0.16) * s; b.box(i % 2 ? S.rib : S.body, x, y + i * 0.17 * s, z, w, 0.17 * s, w, { tx: 0.86, tz: 0.86 }); } b.tube(G, [x - 0.24 * s, y + 0.76 * s, z], [x + 0.24 * s, y + 0.76 * s, z], 0.13 * s, 0.13 * s, 8, S.glow); finial7(b, k, x, y + 0.87 * s, z, 0.5 * s); }
  else { felt(b, x, y, z, 0.95 * s, 0.95 * s, 0.46 * s, S.body, S.rib); finial7(b, k, x, y + 0.44 * s, z, 0.95 * s); } };
// a pair of kingdom markers at the front of big buildings
export const marks7 = (b, k, x, z, y = 0, s = 1) => { for (const q of [-1, 1]) b.at(q * x, y, z, 0, () => {
  if (k === 'majapahit') for (let i = 0; i < 4; i++) b.box(i % 2 ? 0xc46a42 : 0x9a4428, q * i * 0.008, i * 0.05, 0, 0.075 - i * 0.014, 0.05, 0.065 - i * 0.01);
  else if (k === 'khmer') { b.box(0xb8a68a, 0, 0, 0, 0.05, 0.05, 0.05); b.lathe(0xc8b48e, 0, 0.05, 0, [[0.016, 0], [0.034, 0.03], [0.028, 0.07], [0.0006, 0.12]], 7); }
  else if (k === 'daiviet') for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.02, h = 0.24 + (i % 2) * 0.06; b.cyl(0x7a9a4a, u, 0, (i % 2) * 0.02, 0.006, h, 5); for (const e of [-1, 1]) b.tri(V(u, h, 0), V(u + e * 0.06, h - 0.02, 0.03), V(u, h - 0.05, 0.01), 0x4f8a3c, 1); }
  else if (k === 'ming') { b.cyl(0x8a2a22, 0, 0, 0, 0.008, 0.2, 5); b.beam(0x8a2a22, [0, 0.19, 0], [q * -0.05, 0.19, 0], 0.012); b.blob(0xe04028, q * -0.045, 0.145, 0, 0.026, 0.03, 0.026, 0); b.cyl(G, q * -0.045, 0.108, 0, 0.012, 0.012, 6); }
  else if (k === 'joseon') { b.box(0xb4b0a8, 0, 0, 0, 0.06, 0.05, 0.08); b.blob(0xc8c4bc, 0, 0.08, -0.01, 0.026, 0.036, 0.036, 0.05); b.blob(0xc8c4bc, 0, 0.12, 0.022, 0.024, 0.024, 0.024, 0.05); }
  else if (k === 'chola') { b.cyl(0xc8923a, 0, 0, 0, 0.03, 0.014, 8); b.cyl(0xc8923a, 0, 0, 0, 0.008, 0.18, 6); for (const [h, r] of [[0.07, 0.026], [0.12, 0.032], [0.17, 0.024]]) b.lathe(0xd8a03a, 0, h, 0, [[0.008, 0], [r, 0.012]], 8); b.cone(0xffb040, 0, 0.18, 0, 0.012, 0.03, 5); }
  else { b.cyl(K.dark, 0, 0, 0, 0.008, 0.26, 5); b.cyl(G, 0, 0.25, 0, 0.026, 0.012, 8); b.cyl(0x2a2422, 0, 0.17, 0, 0.03, 0.08, 7, 0.018); b.cone(G, 0, 0.262, 0, 0.012, 0.04, 5); } }, s); };
