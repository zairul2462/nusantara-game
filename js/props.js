// Parts shared by the Ayutthaya and Japan buildings (siam.js, japan.js). Same model space as melaka.js.
import { K, ROOF } from './kit.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => ({ x, y, z });

// four-sided roof with hollow slopes and corners that sweep up. top: how much of the size is left at the ridge
export function hipRoof(b, o) {
  const { x = 0, y = 0, z = 0, w, d, h, ry = 0, mat, tx = 0.45, tz = 0, lift = 0.03, trim = K.dark, pow = 1.3, edge = 0 } = o, M = ROOF[mat], R = Math.max(2, Math.round(Math.max(h, d / 3) / 0.036));
  b.at(x, y, z, ry, () => {
    const P = (s, u, t, off = 0) => { // s: side 0..3, u -1..1 along the side, t 0 eave .. 1 top
      const X = (1 + (tx - 1) * t) * w / 2, Z = (1 + (tz - 1) * t) * d / 2, yy = h * Math.pow(t, pow) + lift * Math.pow(Math.abs(u), 5) * (1 - t) * (1 - t) + off;
      return s === 0 ? V(u * X, yy, Z) : s === 1 ? V(X, yy, -u * Z) : s === 2 ? V(-u * X, yy, -Z) : V(-X, yy, u * Z);
    };
    for (let s = 0; s < 4; s++) {
      const n = Math.max(4, Math.round((s % 2 ? d : w) / 0.06));
      for (let r = 0; r < R; r++) {
        const t0 = r / R, t1 = (r + 1) / R; for (let i = 0; i < n; i++) {
          const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, c = edge && r === 0 ? edge : M.c[Math.floor(b.rnd() * 2.99)], f = (r % 2 ? 0.94 : 1) * b.rr(0.95, 1.05), A = P(s, u0, t0, M.th), B = P(s, u1, t0, M.th);
          b.quad(A, B, P(s, u1, t1, 0.002), P(s, u0, t1, 0.002), c, f * 0.96, f); b.quad(P(s, u0, t0), P(s, u1, t0), B, A, c, f * 0.6, f * 0.74);
        }
      }
      for (let i = 0; i < 3; i++) b.beam(trim, Object.values(P(s, 1, i / 3, M.th)), Object.values(P(s, 1, (i + 1) / 3, M.th)), 0.02);
      b.quad(P(s, -1, 0, -0.002), P(s, 1, 0, -0.002), P(s, 1, 0.5, -0.01), P(s, -1, 0.5, -0.01), M.c[1], 0.6);
    }
    if (tz * d < 0.03) b.beam(trim, [-tx * w / 2 - 0.012, h + 0.008, 0], [tx * w / 2 + 0.012, h + 0.008, 0], 0.03);
    else b.box(trim, 0, h - 0.004, 0, tx * w + 0.01, 0.012, tz * d + 0.01);
  });
}

// deck on piles along +x, for the coast buildings
export function pier(b, x0, x1, z, w, y = 0.05) {
  const n = Math.round((x1 - x0) / 0.064); for (let i = 0; i < n; i++) b.box(i % 3 ? K.plank : K.pale, x0 + (i + 0.5) / n * (x1 - x0), y, z, (x1 - x0) / n * 0.92, 0.017, w + (i % 2) * 0.012);
  const m = Math.max(2, Math.round((x1 - x0) / 0.19)); for (let i = 0; i <= m; i++) for (const s of [-1, 1]) b.box(K.dark, x0 + 0.02 + i / m * (x1 - x0 - 0.04), -0.24, z + s * w * 0.46, 0.024, 0.32 + y, 0.024);
}
export const plank = (b, x, z, ry = 0, y = 0, n = 5, L = 0.3) => b.at(x, y, z, ry, () => { for (let i = 0; i < n; i++) b.box(i % 2 ? K.pale : 0xe0bc84, 0, i * 0.02, 0, L, 0.018, 0.13 - (i % 2) * 0.01); });
export function logs(b, x, z, L = 0.36, n = 4, ry = 0) { b.at(x, 0, z, ry, () => { for (let r = 0; r < n - 1; r++) for (let i = 0; i < n - r; i++) { const u = (i - (n - r - 1) / 2) * 0.09; b.tube(0x7a5230, [u, 0.045 + r * 0.078, -L / 2], [u, 0.045 + r * 0.078, L / 2], 0.044, 0.042, 8, 0xe0b878); } for (const s of [-1, 1]) b.box(K.dark, s * n * 0.049, 0, L * 0.4, 0.022, 0.12, 0.022); }); }
// tufts of rice in a rectangle
export function rice(b, x, z, w, d, y, cols = [0x9cc83c, 0xb8d048, 0x86b838], h0 = 0.045, skip = null) {
  const nx = Math.max(2, Math.round(w / 0.055)), nz = Math.max(2, Math.round(d / 0.05));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const px = x + ((i + 0.5) / nx - 0.5) * w, pz = z + ((j + 0.5) / nz - 0.5) * d; if (skip && skip(px, pz)) continue; const g = cols[Math.floor(b.rnd() * cols.length * 0.999)], h = b.rr(0.85, 1.2) * h0, t = b.rnd() * 3; for (const q of [0, 2.1, 4.2]) b.tri(V(px - Math.sin(t + q) * 0.011, y, pz + Math.cos(t + q) * 0.011), V(px + Math.sin(t + q) * 0.011, y, pz - Math.cos(t + q) * 0.011), V(px + Math.cos(t + q) * 0.022, y + h, pz + Math.sin(t + q) * 0.022), g, 0.8, 0.8, 1.15); }
}
// a flooded field with earth banks. pts: corners in order
export function paddy(b, pts, y = 0.04, bank = 0x8a7048) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length, P = (p, f, yy) => V(cx + (p[0] - cx) * f, yy, cz + (p[1] - cz) * f);
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; b.quad(P(p, 1, 0), P(q, 1, 0), P(q, 0.95, y + 0.016), P(p, 0.95, y + 0.016), bank, 0.8, 1); b.quad(P(p, 0.95, y + 0.016), P(q, 0.95, y + 0.016), P(q, 0.87, y + 0.016), P(p, 0.87, y + 0.016), 0x8fae58, 1); b.quad(P(p, 0.87, y), P(q, 0.87, y), P(q, 0.87, y + 0.016), P(p, 0.87, y + 0.016), bank, 0.7); b.tri(V(cx, y + 0.004, cz), P(q, 0.87, y + 0.004), P(p, 0.87, y + 0.004), 0x7cc0c8, b.rr(0.95, 1.05)); }
}
export const buffalo = (b, x, z, ry, y = 0) => b.at(x, y, z, ry, () => { const g = 0x6a605c; for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(g, s * 0.022, 0, q * 0.045, 0.018, 0.05, 0.02, { s0: 0.6 }); b.box(g, 0, 0.04, 0, 0.07, 0.06, 0.135, { tx: 0.8 }); b.box(g, 0, 0.05, 0.085, 0.04, 0.04, 0.06, { rx: 0.4 }); for (const s of [-1, 1]) { b.tube(K.white, [s * 0.015, 0.095, 0.08], [s * 0.055, 0.11, 0.065], 0.008, 0.005, 4); b.tube(K.white, [s * 0.055, 0.11, 0.065], [s * 0.05, 0.128, 0.035], 0.005, 0, 4); } });
export function wheel(b, r, z, c = K.wood, n = 12, t = 0.012, paddles = true) { for (let i = 0; i < n; i++) { const a = i / n * TAU, e = (i + 1) / n * TAU; for (const s of [-1, 1]) b.beam(c, [Math.cos(a) * r, Math.sin(a) * r, z + s * 0.03], [Math.cos(e) * r, Math.sin(e) * r, z + s * 0.03], t); if (i % 2 === 0) b.beam(K.bamboo, [0, 0, z], [Math.cos(a) * r, Math.sin(a) * r, z], t * 0.8); if (paddles) b.box(K.pale, Math.cos(a) * r, Math.sin(a) * r - 0.012, z, 0.022, 0.026, 0.085, { rz: a }); } b.tube(K.dark, [0, 0, z - 0.08], [0, 0, z + 0.08], 0.013); }
export const target = (b, x, z, ry, s = 1, c = [0xf0e4c4, K.red, 0xf0e4c4, K.yellow]) => b.at(x, 0, z, ry, () => { for (const q of [-1, 1]) b.beam(K.wood, [q * 0.06, 0, -0.02], [q * 0.02, 0.24, -0.02], 0.014); b.beam(K.wood, [0, 0, -0.1], [0, 0.19, -0.02], 0.014); [0.085, 0.064, 0.043, 0.022].forEach((r, i) => b.tube(c[i], [0, 0.14, -0.012], [0, 0.14, 0.012 + i * 0.004], r, r, 12)); for (let i = 0; i < 3; i++) { const u = b.rr(-0.04, 0.04), v = 0.14 + b.rr(-0.04, 0.04); b.tube(K.dark, [u, v, 0.01], [u + 0.01, v + 0.02, 0.09], 0.004, 0.004, 4); } }, s);
export const dummy = (b, x, z, ry = 0) => b.at(x, 0, z, ry, () => { b.cyl(K.wood, 0, 0, 0, 0.012, 0.18, 5); b.beam(K.wood, [-0.06, 0.125, 0], [0.06, 0.125, 0], 0.014); b.lathe(0xd8b868, 0, 0.06, 0, [[0.022, 0], [0.036, 0.04], [0.026, 0.09]], 7); b.blob(0xd8b868, 0, 0.18, 0, 0.026); });
export const spears = (b, x, z, n = 6, ry = 0, h = 0.22) => b.at(x, 0, z, ry, () => { const w = n * 0.036; b.posts([[-w / 2 - 0.02, 0], [w / 2 + 0.02, 0]], 0, 0.11, K.dark, 0.016); b.beam(K.dark, [-w / 2 - 0.02, 0.1, 0], [w / 2 + 0.02, 0.1, 0], 0.014); for (let i = 0; i < n; i++) b.spear(-w / 2 + (i + 0.5) * 0.036, 0, 0.015, h, 0.03); });
export const drum = (b, x, z, ry, c = K.red, s = 1) => b.at(x, 0, z, ry, () => { for (const q of [-1, 1]) for (const p of [-1, 1]) b.beam(K.dark, [q * 0.09, 0, p * 0.04], [q * 0.05, 0.13, 0], 0.02); b.tube(c, [0, 0.15, -0.075], [0, 0.15, 0.075], 0.082, 0.082, 12, 0xf0e2c0); for (const q of [-0.076, 0.066]) b.tube(K.gold, [0, 0.15, q], [0, 0.15, q + 0.01], 0.086, 0.086, 12, 0xf0e2c0); }, s);
export const cart = (b, x, z, ry, ore) => b.at(x, 0, z, ry, () => { b.box(K.wood, 0, 0.035, 0, 0.1, 0.06, 0.13, { tx: 1.2, tz: 1.15 }); for (const s of [-1, 1]) for (const q of [-1, 1]) b.tube(K.black, [s * 0.045, 0.028, q * 0.04], [s * 0.06, 0.028, q * 0.04], 0.022, 0.022, 7); b.blob(ore, 0, 0.098, 0, 0.05, 0.028, 0.062, 0.25); });
export const ingots = (b, x, z, c, ry = 0) => b.at(x, 0, z, ry, () => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) b.box(c, -0.06 + j * 0.06 + i * 0.03, i * 0.03, 0, 0.05, 0.028, 0.11, { tx: 0.8 }); });
export const anvil = (b, x, z, ry = 0) => b.at(x, 0, z, ry, () => { b.cyl(K.wood, 0, 0, 0, 0.055, 0.06, 8, 0.05, K.pale); b.box(0x50555e, 0, 0.06, 0, 0.06, 0.03, 0.05, { tx: 1.5 }); b.box(0x6a707a, 0, 0.09, 0, 0.13, 0.028, 0.055); b.tube(0x6a707a, [0.06, 0.104, 0], [0.115, 0.108, 0], 0.02, 0.002, 5); b.box(K.fire, -0.01, 0.118, 0, 0.07, 0.008, 0.014, { ry: 0.3 }); });
export const embers = (b, x, y, z, w, d, n = 9) => { for (let i = 0; i < n; i++) b.blob(i % 3 ? K.fire : 0xffd040, x + b.rr(-w / 2, w / 2), y, z + b.rr(-d / 2, d / 2), 0.022, 0.018, 0.022, 0.3); };
export const coal = (b, x, z, n = 8) => { for (let i = 0; i < n; i++) b.blob(K.black, x + b.rr(-0.06, 0.06), b.rr(0.01, 0.05), z + b.rr(-0.05, 0.05), 0.036, 0.032, 0.036, 0.3); };
export const fishRack = (b, x, z, ry = 0) => b.at(x, 0, z, ry, () => { b.posts([[-0.11, -0.08], [0.11, -0.08], [-0.11, 0.08], [0.11, 0.08]], 0, 0.09, K.bamboo, 0.014); b.box(K.bamboo, 0, 0.085, 0, 0.25, 0.01, 0.2); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) b.box(0xc8d0d8, -0.09 + i * 0.045, 0.096, -0.06 + j * 0.06, 0.016, 0.006, 0.042, { ry: 0.3 }); });
// pink or yellow flowering tree
export const bloom = (b, x, z, s = 1, c = [0xf2a8c4, 0xf8c4d8, 0xe88cb0]) => b.at(x, 0, z, b.rnd() * 6, () => { b.tube(0x5a4034, [0, 0, 0], [0.02, 0.17, 0.01], 0.024, 0.017, 6); b.tube(0x5a4034, [0.015, 0.13, 0.01], [-0.07, 0.24, 0.03], 0.012, 0.008, 5); b.tube(0x5a4034, [0.02, 0.15, 0.01], [0.09, 0.25, -0.03], 0.012, 0.008, 5); [[0.01, 0.3, 0, 0.1], [-0.09, 0.26, 0.04, 0.075], [0.1, 0.27, -0.03, 0.08], [0.02, 0.27, 0.09, 0.065], [-0.02, 0.27, -0.09, 0.07], [0.03, 0.36, 0.01, 0.06]].forEach(([px, py, pz, r], i) => b.blob(c[i % c.length], px, py, pz, r, r * 0.72, r, 0.18)); for (let i = 0; i < 6; i++) b.box(c[i % c.length], b.rr(-0.13, 0.13), 0.022, b.rr(-0.13, 0.13), 0.014, 0.004, 0.012, { ry: b.rr(0, 3) }); }, s);
export const pine = (b, x, z, s = 1) => b.at(x, 0, z, b.rnd() * 6, () => { b.tube(0x5c4434, [0, 0, 0], [0.04, 0.15, 0], 0.024, 0.018, 6); b.tube(0x5c4434, [0.04, 0.15, 0], [-0.01, 0.36, 0.01], 0.017, 0.009, 6); b.beam(0x5c4434, [0.03, 0.17, 0], [0.13, 0.22, 0.02], 0.013); b.beam(0x5c4434, [0.01, 0.26, 0], [-0.1, 0.29, -0.02], 0.011); [[0.13, 0.235, 0.02, 0.085], [-0.1, 0.3, -0.02, 0.075], [0.03, 0.34, 0.05, 0.065], [-0.01, 0.4, 0.01, 0.08]].forEach(([px, py, pz, r], i) => b.blob(i % 2 ? 0x3f7040 : 0x356236, px, py, pz, r, r * 0.36, r, 0.14)); }, s);
export const pond = (b, x, z, rx, rz, lily = 3, y = 0.022) => { b.pad(K.stone, x, z, rx, rz, y, 10, 0.03); b.pad(K.water, x, z, rx * 0.84, rz * 0.82, y + 0.006, 10, 0.03); for (let i = 0; i < lily; i++) { const a = i * 2.4 + 0.6, px = x + Math.cos(a) * rx * 0.5, pz = z + Math.sin(a) * rz * 0.5; b.cyl(0x4c9040, px, y + 0.006, pz, 0.026, 0.004, 7); b.cone(i % 2 ? 0xfad0e0 : 0xf08ab0, px, y + 0.01, pz, 0.014, 0.024, 6); } };
export const books = (b, x, y, z, w, ry = 0) => b.at(x, y, z, ry, () => { b.box(K.dark, 0, 0, 0, w, 0.15, 0.045); const n = Math.round(w / 0.032); for (let r = 0; r < 3; r++) for (let k = 0; k < n; k++) b.box([0xf0e4c0, 0xc8402c, 0xe8c050, 0x3a7a8a][(k + r) % 4], ((k + 0.5) / n - 0.5) * w * 0.92, 0.012 + r * 0.047, 0.026, 0.022, 0.034, 0.012); });
export const cloth = (b, x, y, z, w, d, ry, c0, c1, n = 6) => b.at(x, y, z, ry, () => { for (let k = 0; k < n; k++) { const a = (k / n - 0.5) * w, e = ((k + 1) / n - 0.5) * w, c = k % 2 ? c1 : c0; b.quad(V(a, 0, d * 0.56), V(e, 0, d * 0.56), V(e, 0.08, -d * 0.44), V(a, 0.08, -d * 0.44), c, 1.02, 0.95); b.tri(V(a, 0, d * 0.56), V(e, 0, d * 0.56), V((a + e) / 2, -0.035, d * 0.57), c, 0.9); } });
export const FRUIT = [0xf0902a, 0xc8d040, 0xd83a2c, 0xf4d03a, 0x8a4a9a, 0x6ab04a];
