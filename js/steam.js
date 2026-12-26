// Age 3 (Mesiu): the steam city. Brick, iron, glass, chimneys and clocks. One set of 20 buildings, dressed per kingdom.
// Same model space as melaka.js: hex is about 0.6 from centre to edge, front +z, coast buildings face +x.
import { Vector3 } from 'three';
import { Kit, K } from './kit.js';
import { STEAM7, finial7, topper7, marks7, felt, drum } from './empire4.js';

const PI = Math.PI, TAU = PI * 2;
const V = (x, y, z) => ({ x, y, z });
export const STYLE = {
  melaka: { wall: 0xb4553c, wall2: 0xe6b878, band: 0xf4e6c8, mat: 'tile', trim: 0xf4e6c8, accent: 0x2f8a80, dome: 0x5fa896, row: [0xe8b04a, 0x5fa8a0, 0xd8705a] },
  ayutthaya: { wall: 0xecd6a4, wall2: 0xc9793c, band: 0xfff6e0, mat: 'siam', trim: K.gold, accent: 0x9b2c2c, dome: 0xdca83a, row: [0xf0dca8, 0xd98a4a, 0xe8c878] },
  japan: { wall: 0x9c4a42, wall2: 0xe6dfd0, band: 0xf6f0e2, mat: 'slate', trim: 0x34343a, accent: 0x2f4684, dome: 0x4f7a76, row: [0xe6dfd0, 0x9c4a42, 0xb8a890] },
  ...STEAM7,
};
const IRON = 0x3f464e, BRASS = 0xc8923a, LIT = 0xffdf96, STEEL = 0x8e979f, PAVE = 0xb4aa98, COAL = 0x2b2a2c;

export function steamBuilding(type, kingdom = 'melaka') {
  const S = STYLE[kingdom] || STYLE.melaka, b = new Kit(type.length * 17 + type.charCodeAt(0) * 5 + type.charCodeAt(1)); b.smoke = [];
  const N7 = !!STEAM7[kingdom], MG = kingdom === 'mongol', RC = S.rc ?? (S.mat === 'siam' ? 0xc8622c : S.mat === 'slate' ? 0x4a5260 : 0xb95c3c), LIFT = { japan: 0.03, daiviet: 0.045, ming: 0.03, joseon: 0.035 }[kingdom] ?? 0.01, HORN = { majapahit: 0.05, khmer: 0.07, daiviet: 0.06 }[kingdom] ?? 0;
  const base = (w = 0.58, d = 0.5, c = PAVE) => { b.box(c, 0, -0.03, 0, w * 2, 0.045, d * 2, { tx: 0.98, tz: 0.98 }); };
  const win = (x, y, z, ry, w = 0.045, h = 0.075) => b.at(x, y, z, ry, () => { b.box(S.band, 0, -0.008, 0, w + 0.018, h + 0.022, 0.012); b.quad(V(-w / 2, 0, 0.0075), V(w / 2, 0, 0.0075), V(w / 2, h, 0.0075), V(-w / 2, h, 0.0075), LIT, 1.05, 1.2); b.box(S.band, 0, h * 0.5, 0.006, w, 0.006, 0.006); });
  // brick block with plinth, cornice, corner stones and lit windows. returns the top height
  const mass = (x, z, w, d, h, o = {}) => {
    const y = o.y || 0, c = o.c || S.wall, n = o.floors || 1, nx = o.nx ?? Math.max(1, Math.round(w / 0.1)), nz = o.nz ?? Math.max(1, Math.round(d / 0.11)), fh = h / n;
    if (!y) (MG ? drum(b, x, 0, z, w + 0.03, d + 0.03, 0.035, K.stone) : b.box(K.stone, x, 0, z, w + 0.03, 0.035, d + 0.03)); if (MG) drum(b, x, y, z, w, d, h, c); else b.box(c, x, y, z, w, h, d, { s0: 0.9 });
    if (!MG) for (const a of [-1, 1]) for (const q of [-1, 1]) b.box(S.band, x + a * w / 2, y, z + q * d / 2, 0.022, h, 0.022);
    for (let f = 0; f < n; f++) {
      if (MG) drum(b, x, y + (f + 1) * fh - 0.012, z, w + 0.02, d + 0.02, 0.022, S.band); else b.box(S.band, x, y + (f + 1) * fh - 0.012, z, w + 0.03, 0.018, d + 0.03); const wh = Math.min(0.09, fh * 0.5), wy = y + f * fh + fh * 0.26;
      for (let i = 0; i < nx; i++) { const u = x + ((i + 0.5) / nx - 0.5) * w; if (!(f === 0 && o.door !== undefined && Math.abs(u - x - o.door) < 0.07)) win(u, wy, z + d / 2, 0, 0.042, wh); if (!o.noBack) win(u, wy, z - d / 2, PI, 0.042, wh); }
      for (let i = 0; i < nz; i++) { const u = z + ((i + 0.5) / nz - 0.5) * d; win(x + w / 2, wy, u, PI / 2, 0.042, wh); win(x - w / 2, wy, u, -PI / 2, 0.042, wh); }
    }
    if (o.door !== undefined) { b.box(S.band, x + o.door, 0.03, z + d / 2, 0.1, 0.135, 0.02); b.box(S.accent, x + o.door, 0.03, z + d / 2 + 0.004, 0.07, 0.11, 0.02); b.box(PAVE, x + o.door, 0, z + d / 2 + 0.03, 0.13, 0.025, 0.06); }
    return y + h;
  };
  const gable = (x, y, z, w, d, h, ry = 0, o = {}) => MG ? felt(b, x, y + 0.008, z, w, d, h * 0.9, S.rc, S.trim, ry) : b.roof({ x, y, z, len: w * 1.08, dep: d * 1.22, h, ry, mat: S.mat, trim: S.trim, gable: o.g || S.wall, horn: o.horn ?? HORN, flare: 0.02, lift: LIFT });
  const hip = (x, y, z, w, d, h, c = 0x565f68, t = 0.55) => { if (MG) return felt(b, x, y + 0.008, z, w, d, h * 1.3, S.rc, S.trim); b.box(N7 && c === 0x565f68 ? S.rc : c, x, y, z, w * 1.06, h, d * 1.06, { tx: t, tz: t }); b.box(S.trim, x, y + h, z, w * t * 1.08, 0.014, d * t * 1.08); };
  const chim = (x, z, h, r = 0.04, y = 0, c = 0x9c5a44) => { b.lathe(c, x, y, z, [[r * 1.35, 0], [r * 1.3, h * 0.12], [r, h * 0.16], [r * 0.72, h * 0.93], [r * 1.0, h * 0.95], [r * 0.95, h]], 8); b.lathe(S.band, x, y + h * 0.7, z, [[r * 0.84, 0], [r * 0.82, h * 0.05]], 8); b.cyl(COAL, x, y + h - 0.004, z, r * 0.8, 0.006, 8); { const q = new Vector3(x, y + h, z).applyMatrix4(b.m); b.smoke.push([q.x, q.y, q.z]); } };
  const gear = (x, y, z, r, ry = 0, c = BRASS) => b.at(x, y, z, ry, () => { b.tube(c, [0, 0, 0], [0, 0, 0.022], r * 0.86, r * 0.86, 12); b.tube(IRON, [0, 0, 0.02], [0, 0, 0.03], r * 0.6, r * 0.6, 12); b.tube(c, [0, 0, 0.028], [0, 0, 0.042], r * 0.22, r * 0.2, 8); for (let i = 0; i < 6; i++) b.beam(c, [0, 0, 0.032], [Math.cos(i * TAU / 6) * r * 0.75, Math.sin(i * TAU / 6) * r * 0.75, 0.032], r * 0.16); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.box(c, Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93, 0.011, r * 0.2, r * 0.18, 0.022, { rz: a }); } });
  const clock = (x, y, z, r, ry = 0) => b.at(x, y, z, ry, () => { b.tube(BRASS, [0, 0, 0], [0, 0, 0.016], r * 1.18, r * 1.18, 14); b.tube(0xfff8e0, [0, 0, 0.01], [0, 0, 0.021], r, r, 14); b.beam(COAL, [0, 0, 0.025], [0, r * 0.75, 0.025], 0.01); b.beam(COAL, [0, 0, 0.025], [r * 0.5, r * 0.12, 0.025], 0.012); });
  const lamp = (x, z, h = 0.2) => { b.cyl(IRON, x, 0, z, 0.02, 0.02, 6); b.cyl(IRON, x, 0, z, 0.008, h, 5); b.blob(LIT, x, h + 0.016, z, 0.018, 0.024, 0.018, 0); b.cone(IRON, x, h + 0.03, z, 0.022, 0.02, 6); };
  const pipe = (pts, r = 0.018, c = BRASS) => { for (let i = 0; i < pts.length - 1; i++) b.tube(c, pts[i], pts[i + 1], r, r, 6); };
  const dome = (x, y, z, r, c = S.dome, sq = 1) => { if (N7 && c !== STEEL) return topper7(b, kingdom, x, y, z, r, c, S); const p = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2; p.push([Math.cos(a) * r + 0.0006, Math.sin(a) * r * sq]); } b.lathe(c, x, y, z, p, 12); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; for (let k = 0; k < 4; k++) { const q = t => { const e = t / 4 * PI / 2; return [x + Math.cos(e) * r * 1.01 * Math.cos(a), y + Math.sin(e) * r * sq * 1.01, z + Math.cos(e) * r * 1.01 * Math.sin(a)]; }; b.beam(S.trim, q(k), q(k + 1), 0.01); } } finial(x, y + r * sq, z, r * 2.4); };
  const finial = (x, y, z, s = 0.3) => {
    if (N7) finial7(b, kingdom, x, y, z, s);
    else if (kingdom === 'ayutthaya') b.lathe(K.gold, x, y, z, [[0.16 * s, 0], [0.18 * s, 0.05 * s], [0.08 * s, 0.14 * s], [0.1 * s, 0.18 * s], [0.045 * s, 0.3 * s], [0.055 * s, 0.33 * s], [0.012 * s, 0.7 * s], [0.0006, 0.8 * s]], 8);
    else if (kingdom === 'japan') { b.cyl(K.gold, x, y, z, 0.02 * s, 0.6 * s, 5); for (let i = 0; i < 3; i++) b.cyl(K.gold, x, y + (0.14 + i * 0.14) * s, z, (0.1 - i * 0.022) * s, 0.03 * s, 8); }
    else { b.cyl(K.gold, x, y, z, 0.05 * s, 0.12 * s, 6); for (const q of [-1, 1]) b.tube(K.gold, [x - q * 0.04 * s, y + 0.1 * s, z], [x + q * 0.24 * s, y + 0.52 * s, z], 0.045 * s, 0.012 * s, 4); }
  };
  const turret = (x, z, r, h, ch = 0.16) => { if (MG) { h *= 0.74; ch *= 0.42; r *= 1.12; } b.cyl(S.wall, x, 0, z, r, h, 8); b.cyl(S.band, x, h * 0.5, z, r * 1.06, 0.016, 8); b.cyl(S.band, x, h - 0.012, z, r * 1.14, 0.026, 8); for (let i = 0; i < 4; i++) { const a = i * PI / 2; win(x + Math.sin(a) * r * 0.97, h * 0.62, z + Math.cos(a) * r * 0.97, a, 0.03, 0.07); } if (MG) b.lathe(RC, x, h + 0.012, z, [[r * 1.3, 0], [r * 1.12, ch * 0.42], [r * 0.62, ch * 0.82], [0.0006, ch]], 8); else b.cone(RC, x, h + 0.012, z, r * 1.3, ch, 8); finial(x, h + ch - 0.01, z, 0.16); };
  const cols = (x0, x1, z, y, h, n, r = 0.014) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1); b.cyl(S.band, x, y, z, r, h, 7, r * 0.85); b.box(S.band, x, y + h - 0.012, z, r * 3, 0.014, r * 3); } };
  const rails = (z, x0 = -0.56, x1 = 0.56, ry = 0) => b.at(0, 0, z, ry, () => { for (let x = x0; x <= x1; x += 0.055) b.box(0x6a4a32, x, 0.014, 0, 0.022, 0.012, 0.13); for (const s of [-1, 1]) b.box(STEEL, (x0 + x1) / 2, 0.024, s * 0.045, x1 - x0, 0.012, 0.012); });
  const coal = (x, z, r = 0.07) => { b.blob(COAL, x, r * 0.3, z, r, r * 0.7, r, 0.3); b.blob(COAL, x + r * 0.8, r * 0.2, z + r * 0.3, r * 0.6, r * 0.5, r * 0.6, 0.3); };
  const frame = (x0, z0, x1, z1, y, h, n) => { for (let i = 0; i < n; i++) { const f = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [a, c] = f(i / n), [d, e] = f((i + 1) / n), ya = y + h * i / n, yb = y + h * (i + 1) / n; b.beam(IRON, [a, ya, c], [d, yb, e], 0.014); } };
  // crane: lattice mast + jib with a hook
  const crane = (x, z, h, L, ry = 0) => b.at(x, 0, z, ry, () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.beam(S.accent, [s * 0.06, 0, q * 0.06], [s * 0.025, h, q * 0.025], 0.016);
    for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const w = i / 4, a = 0.06 - 0.035 * w, c = 0.06 - 0.035 * (w + 0.25); b.beam(IRON, [-a, h * w, q * a], [c, h * (w + 0.25), q * c], 0.009); b.beam(IRON, [q * a, h * w, -a], [q * c, h * (w + 0.25), c], 0.009); }
    b.box(S.accent, 0, h, 0, 0.1, 0.07, 0.09); b.box(LIT, 0.03, h + 0.025, 0.046, 0.03, 0.03, 0.004); b.beam(S.accent, [0, h + 0.05, 0], [L, h + 0.16, 0], 0.02); b.beam(S.accent, [0, h + 0.1, 0], [L, h + 0.17, 0], 0.012); b.beam(IRON, [0, h + 0.05, 0], [-0.14, h + 0.08, 0], 0.024); b.box(IRON, -0.15, h + 0.03, 0, 0.07, 0.07, 0.08);
    b.beam(COAL, [L, h + 0.16, 0], [L, h - 0.12, 0], 0.006); b.crate(L, h - 0.18, 0, 0.065);
  });
  const steamer = (x, y, z, L, ry = 0) => b.at(x, y, z, ry, () => {
    b.boat(0, 0, 0, L, 0, { c: 0x34383e, trim: S.accent }); b.box(K.white, 0, L * 0.09, -L * 0.02, L * 0.17, L * 0.12, L * 0.36); b.box(LIT, 0, L * 0.13, -L * 0.02, L * 0.176, L * 0.035, L * 0.3); b.box(S.accent, 0, L * 0.21, -L * 0.02, L * 0.2, 0.01, L * 0.4);
    for (const q of [0.04, -0.12]) { b.cyl(S.accent, 0, L * 0.2, L * q, L * 0.036, L * 0.2, 8); b.cyl(COAL, 0, L * 0.37, L * q, L * 0.038, L * 0.04, 8); } b.cyl(K.dark, 0, L * 0.1, L * 0.3, 0.007, L * 0.4, 4);
  });

  switch (type) {
    case 'istana': {
      base(0.6, 0.5); b.pad(0x7aa04a, -0.36, 0.33, 0.16, 0.11, 0.022); b.pad(0x7aa04a, 0.36, 0.33, 0.16, 0.11, 0.022);
      for (const s of [-1, 1]) { mass(s * 0.32, -0.14, 0.36, 0.3, 0.3, { floors: 2 }); gable(s * 0.32, 0.3, -0.14, 0.38, 0.3, 0.18); turret(s * 0.53, 0.04, 0.062, 0.4, 0.2); chim(s * 0.3, -0.26, 0.56, 0.026, 0); }
      mass(0, -0.1, 0.32, 0.36, 0.42, { floors: 3, door: 0 }); gable(0, 0.42, 0.03, 0.3, 0.32, 0.14, -PI / 2, { g: S.band });
      b.cyl(S.band, 0, 0.42, -0.12, 0.13, 0.12, 12); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; win(Math.sin(a) * 0.126, 0.445, -0.12 + Math.cos(a) * 0.126, a, 0.03, 0.06); } dome(0, 0.54, -0.12, 0.14, S.dome, 1.15); clock(0, 0.335, 0.086, 0.045);
      cols(-0.15, 0.15, 0.16, 0.03, 0.17, 5); b.box(S.band, 0, 0.2, 0.13, 0.36, 0.022, 0.12); b.stairs(0, 0.03, 0.17, 0.26, 3, 0.03, K.stone);
      b.lathe(K.stone, 0, 0.01, 0.37, [[0.1, 0], [0.1, 0.04], [0.085, 0.04]], 12); b.cyl(0x8fd0e0, 0, 0.02, 0.37, 0.085, 0.02, 12); b.lathe(BRASS, 0, 0.03, 0.37, [[0.02, 0], [0.012, 0.07], [0.045, 0.09]], 8); b.blob(0xcff0f8, 0, 0.14, 0.37, 0.02, 0.035, 0.02);
      for (const s of [-1, 1]) { lamp(s * 0.17, 0.44); lamp(s * 0.55, 0.42); b.bush(s * 0.3, 0.36, 0.045); b.bush(s * 0.43, 0.32, 0.04, 0xd86a7a); b.pennant(s * 0.17, 0.42, -0.24, 0.3); }
      if (N7) marks7(b, kingdom, 0.3, 0.455, 0.012);
      break; }
    case 'rumah': { // row of shophouses over a covered walkway
      base(0.56, 0.44); const hs = [0.32, 0.44, 0.36];
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.31, h = hs[i], c = S.row[i]; mass(x, -0.1, 0.29, 0.34, h, { c, floors: i === 1 ? 3 : 2, nx: 2, nz: 2 });
        b.box(c, x, 0.14, 0.13, 0.29, h - 0.14, 0.14); for (const u of [-0.07, 0.07]) win(x + u, h * 0.62, 0.2, 0, 0.05, 0.09); b.box(S.band, x, 0.14, 0.13, 0.3, 0.016, 0.16); for (const s of [-1, 1]) b.cyl(S.band, x + s * 0.13, 0.02, 0.19, 0.014, 0.13, 6);
        b.box([S.accent, 0x8a3a2a, 0x3a5a7a][i], x, 0.02, 0.075, 0.12, 0.1, 0.01); if (i === 1) hip(x, h, -0.04, 0.29, 0.44, 0.13); else gable(x, h, -0.03, 0.44, 0.28, 0.15, PI / 2, { g: c }); b.box([0xf0d060, K.red, 0xf0d060][i], x, 0.115, 0.215, 0.14, 0.03, 0.008);
      }
      chim(-0.4, -0.18, 0.6, 0.022); chim(0.4, -0.18, 0.64, 0.022); lamp(-0.47, 0.36); lamp(0.47, 0.36); b.crate(0.2, 0.015, 0.32, 0.06, 0.3); b.jar(-0.2, 0.32, 1.1); b.bush(0.05, 0.32, 0.035); b.box(K.stone, 0.05, 0.01, 0.32, 0.09, 0.025, 0.09);
      break; }
    case 'sawah': { // steam farm
      b.box(0x7f9a48, 0, -0.03, 0, 1.18, 0.05, 1.0); for (let i = 0; i < 9; i++) { const c = i % 3 === 0 ? 0xe8c84a : i % 3 === 1 ? 0x8fbf3c : 0xd8d05a; b.box(0x7a5c3a, -0.2, 0.015, -0.42 + i * 0.1, 0.7, 0.012, 0.07); for (let j = 0; j < 12; j++) b.cone(c, -0.52 + j * 0.058, 0.02, -0.42 + i * 0.1 + b.rr(-0.01, 0.01), 0.02, 0.06, 4); }
      mass(0.38, -0.24, 0.26, 0.32, 0.17, { c: S.wall, nx: 2, nz: 2, door: 0 }); gable(0.38, 0.17, -0.24, 0.34, 0.26, 0.17, PI / 2); b.cyl(STEEL, 0.5, 0, 0.02, 0.05, 0.26, 10); dome(0.5, 0.26, 0.02, 0.05, STEEL);
      b.at(0.36, 0, 0.36, 0, () => { for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.beam(IRON, [a * 0.06, 0, c * 0.06], [a * 0.01, 0.4, c * 0.01], 0.012); for (const y of [0.12, 0.26]) { const q = 0.06 - y * 0.12; b.beam(IRON, [-q, y, q], [q, y, q], 0.008); b.beam(IRON, [-q, y, -q], [-q, y, q], 0.008); } for (let i = 0; i < 10; i++) { const a = i * TAU / 10; b.box(K.white, Math.cos(a) * 0.055, 0.4 + Math.sin(a) * 0.055, 0.03, 0.1, 0.022, 0.006, { rz: a, rx: 0.3 }); } b.box(S.accent, 0, 0.4, -0.08, 0.006, 0.07, 0.09); });
      b.at(-0.1, 0.025, 0.12, 1.3, () => { b.tube(0x2f6a4a, [0, 0.075, -0.06], [0, 0.075, 0.1], 0.034, 0.034, 9); b.cyl(COAL, 0, 0.1, 0.075, 0.011, 0.07, 6); b.box(0x2f6a4a, 0, 0.05, -0.09, 0.08, 0.05, 0.07); b.box(IRON, 0, 0.17, -0.09, 0.1, 0.012, 0.1); for (const s of [-1, 1]) { b.tube(BRASS, [s * 0.04, 0.05, -0.08], [s * 0.062, 0.05, -0.08], 0.05, 0.05, 10); b.tube(BRASS, [s * 0.03, 0.028, 0.08], [s * 0.05, 0.028, 0.08], 0.028, 0.028, 8); b.box(IRON, s * 0.045, 0.1, -0.09, 0.008, 0.075, 0.008); } }); b.smoke.push([-0.02, 0.2, 0.14]);
      b.fence([[-0.58, 0.48], [0.2, 0.48]], 0.06, K.white);
      break; }
    case 'jeti': {
      b.box(PAVE, -0.2, -0.03, 0, 0.72, 0.05, 0.9); mass(-0.3, -0.16, 0.34, 0.3, 0.2, { floors: 1, door: 0 }); gable(-0.3, 0.2, -0.16, 0.34, 0.3, 0.15); chim(-0.42, -0.24, 0.5, 0.025);
      b.box(0x8a6a4a, 0.5, 0.035, 0.02, 0.88, 0.022, 0.2); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { b.cyl(IRON, 0.16 + i * 0.19, -0.24, 0.02 + s * 0.09, 0.014, 0.28, 6); if (i < 4) b.beam(IRON, [0.16 + i * 0.19, -0.1, 0.02 + s * 0.09], [0.35 + i * 0.19, 0.03, 0.02 + s * 0.09], 0.009); }
      for (const x of [0.25, 0.56, 0.88]) b.at(x, 0.055, -0.07, 0, () => lamp(0, 0, 0.16)); steamer(0.72, -0.12, 0.34, 0.5, PI / 2); b.smoke.push([0.7, 0.1, 0.34]);
      b.at(0.86, 0.055, -0.08, 0, () => { b.beam(S.accent, [0, 0, 0], [0, 0.26, 0], 0.02); b.beam(S.accent, [0, 0.24, 0], [0.02, 0.34, -0.24], 0.015); b.beam(COAL, [0.02, 0.34, -0.24], [0.02, 0.05, -0.24], 0.005); b.blob(0xe8e2d0, 0.02, 0.03, -0.24, 0.05, 0.05, 0.05, 0.1); });
      for (let i = 0; i < 4; i++) b.basket(-0.05 + (i % 2) * 0.09, 0.22 + Math.floor(i / 2) * 0.09, i % 2 ? 0xc8d0d8 : 0xe89a7a, 1, 0.02); b.crate(-0.3, 0.02, 0.22, 0.08); b.crate(-0.39, 0.02, 0.26, 0.07, 0.4); b.crate(-0.33, 0.085, 0.23, 0.06, 0.2);
      break; }
    case 'kayu': {
      base(0.56, 0.48, 0x9a8260); mass(-0.22, -0.18, 0.46, 0.34, 0.2, { nz: 3, door: 0.1 }); gable(-0.22, 0.2, -0.18, 0.46, 0.34, 0.17); chim(-0.48, -0.04, 0.6, 0.04); b.box(IRON, -0.4, 0.02, 0.08, 0.14, 0.1, 0.12); b.tube(IRON, [-0.4, 0.14, 0.0], [-0.4, 0.14, 0.16], 0.055, 0.055, 9);
      b.box(K.wood, 0.02, 0.05, 0.26, 0.56, 0.02, 0.16); for (const x of [-0.22, 0.02, 0.26]) for (const s of [-1, 1]) b.box(IRON, x, 0, 0.26 + s * 0.07, 0.018, 0.06, 0.018); b.tube(0x84583a, [-0.24, 0.12, 0.28], [0.06, 0.12, 0.28], 0.05, 0.046, 9, 0xe0b878);
      b.tube(STEEL, [0.1, 0.1, 0.25], [0.1, 0.1, 0.262], 0.11, 0.11, 16); for (let i = 0; i < 16; i++) { const a = i * TAU / 16; b.box(0xd8dee4, 0.1 + Math.cos(a) * 0.11, 0.1 + Math.sin(a) * 0.11, 0.256, 0.024, 0.02, 0.008, { rz: a + 0.5 }); } for (let i = 0; i < 4; i++) b.box(0xe0bc84, 0.27, 0.07 + i * 0.02, 0.26, 0.2, 0.016, 0.1);
      for (const [r, n] of [[0, 3], [1, 2], [2, 1]]) for (let i = 0; i < n; i++) { const x = 0.34 + (i - (n - 1) / 2) * 0.1; b.tube(0x7a5230, [x, 0.06 + r * 0.085, -0.42], [x, 0.06 + r * 0.085, -0.04], 0.048, 0.045, 8, 0xe0b878); } gear(-0.12, 0.13, -0.005, 0.07); lamp(0.5, 0.38);
      break; }
    case 'emas': {
      base(0.56, 0.48, 0xb59a62); b.blob(0x9a8e74, -0.26, 0.02, -0.24, 0.3, 0.3, 0.22, 0.2); b.blob(0x8c8068, 0.02, 0, -0.34, 0.24, 0.2, 0.14, 0.2); for (const [x, y, z] of [[-0.4, 0.16, -0.08], [-0.2, 0.22, -0.06], [-0.06, 0.12, -0.2], [-0.32, 0.27, -0.16]]) b.blob(0xffc83a, x, y, z, 0.042, 0.035, 0.04, 0.3);
      b.at(-0.16, 0, 0.1, 0, () => { for (const s of [-1, 1]) { b.beam(IRON, [s * 0.13, 0, 0.13], [s * 0.04, 0.6, 0.02], 0.024); b.beam(IRON, [s * 0.13, 0, -0.13], [s * 0.04, 0.6, -0.02], 0.024); for (const [y0, y1] of [[0.02, 0.2], [0.2, 0.38], [0.38, 0.54]]) { const w = y => 0.13 - y * 0.15; b.beam(S.accent, [s * w(y0), y0, w(y0)], [s * w(y1), y1, -w(y1)], 0.01); b.beam(S.accent, [-w(y0), y0, s * w(y0)], [w(y1), y1, s * w(y1)], 0.01); } } for (const q of [-0.03, 0.03]) for (let i = 0; i < 12; i++) { const a = i * TAU / 12, e = a + TAU / 12; b.beam(BRASS, [q, 0.62 + Math.cos(a) * 0.1, Math.sin(a) * 0.1], [q, 0.62 + Math.cos(e) * 0.1, Math.sin(e) * 0.1], 0.016); if (i % 3 === 0) b.beam(BRASS, [q, 0.62, 0], [q, 0.62 + Math.cos(a) * 0.1, Math.sin(a) * 0.1], 0.01); } b.box(COAL, 0, 0.005, 0, 0.14, 0.012, 0.14); b.beam(COAL, [0, 0.7, 0.06], [0.5, 0.18, 0.02], 0.007); b.beam(COAL, [0, 0.55, 0], [0, 0.02, 0], 0.007); });
      mass(0.36, -0.05, 0.26, 0.28, 0.2, { door: 0 }); gable(0.36, 0.2, -0.05, 0.28, 0.26, 0.14, PI / 2); chim(0.47, -0.22, 0.56, 0.036); rails(0.34, -0.5, 0.5);
      for (const x of [-0.1, 0.1, 0.3]) { b.box(IRON, x, 0.05, 0.34, 0.13, 0.065, 0.1, { tx: 1.15, tz: 1.15 }); b.blob(0xffc83a, x, 0.118, 0.34, 0.055, 0.035, 0.045, 0.3); for (const s of [-1, 1]) for (const q of [-1, 1]) b.tube(COAL, [x + q * 0.04, 0.045, 0.34 + s * 0.045], [x + q * 0.04, 0.045, 0.34 + s * 0.06], 0.022, 0.022, 7); }
      break; }
    case 'besi': {
      base(0.56, 0.48, 0x8a7468); b.blob(0x8a5040, -0.4, 0, -0.3, 0.2, 0.2, 0.16, 0.25); b.blob(0x9a5a44, -0.5, 0, -0.08, 0.13, 0.13, 0.14, 0.25);
      for (const [x, z, h] of [[-0.12, -0.14, 0.62], [0.16, -0.2, 0.52]]) { b.lathe(0x5a4a48, x, 0, z, [[0.13, 0], [0.13, 0.1], [0.15, 0.2], [0.085, h * 0.8], [0.095, h * 0.84], [0.075, h]], 10); for (const y of [0.2, 0.36]) b.lathe(BRASS, x, y, z, [[0.152 - (y - 0.2) * 0.2, 0], [0.15 - (y - 0.2) * 0.2, 0.02]], 10); b.cyl(K.fire, x, h - 0.004, z, 0.065, 0.01, 8); b.smoke.push([x, h, z]); b.at(x, 0, z + 0.125, 0, () => { b.box(IRON, 0, 0, 0, 0.12, 0.11, 0.03); b.box(0xffb040, 0, 0.015, 0.012, 0.08, 0.07, 0.016); b.box(0xff8a2a, 0, 0.008, 0.12, 0.035, 0.014, 0.22); }); }
      b.beam(IRON, [-0.5, 0.05, 0.05], [-0.14, 0.62, -0.1], 0.03); for (const t of [0.3, 0.6]) b.beam(IRON, [-0.5 + 0.36 * t, 0, 0.05 - 0.15 * t], [-0.5 + 0.36 * t, 0.05 + 0.57 * t, 0.05 - 0.15 * t], 0.016); pipe([[0.02, 0.5, -0.14], [0.02, 0.66, -0.14], [0.42, 0.66, -0.2], [0.42, 0.2, -0.2]], 0.026, STEEL); chim(0.46, -0.3, 0.8, 0.045);
      mass(0.42, 0.06, 0.2, 0.26, 0.18, {}); hip(0.42, 0.18, 0.06, 0.2, 0.26, 0.08); for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) b.box(0x9aa2ac, 0.2 + j * 0.075 + i * 0.037, 0.015 + i * 0.03, 0.38, 0.06, 0.028, 0.13); coal(-0.4, 0.3, 0.09); gear(-0.24, 0.12, 0.34, 0.075, 0.5);
      break; }
    case 'pasar': { // iron and glass market hall
      base(0.58, 0.5); const n = 8, L = 0.72, R = 0.22; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.box(S.accent, -L / 2 + i * L / 6, 0, -0.12 + s * R, 0.022, 0.2, 0.022);
      for (let k = 0; k < n; k++) { const f = t => [0.2 + Math.sin(t / n * PI) * 0.22, -0.12 - Math.cos(t / n * PI) * (R + 0.02)], [y0, z0] = f(k), [y1, z1] = f(k + 1); for (let i = 0; i < 6; i++) { const x = -L / 2 + i * L / 6; b.quad(V(x, y0, z0), V(x + L / 6, y0, z0), V(x + L / 6, y1, z1), V(x, y1, z1), (k + i) % 2 ? 0xbfe2e4 : 0xa8d4da, 1); } for (let i = 0; i <= 6; i++) b.beam(S.accent, [-L / 2 + i * L / 6, y0 + 0.004, z0], [-L / 2 + i * L / 6, y1 + 0.004, z1], 0.016); }
      b.box(S.wall, 0, 0, 0.12, 0.2, 0.42, 0.06); b.box(S.band, 0, 0.41, 0.12, 0.23, 0.02, 0.09); hip(0, 0.43, 0.12, 0.2, 0.08, 0.08, S.dome, 0.3); finial(0, 0.51, 0.12, 0.2); clock(0, 0.31, 0.15, 0.05); b.box(COAL, 0, 0.015, 0.13, 0.1, 0.15, 0.045); b.box(K.gold, 0, 0.19, 0.153, 0.16, 0.035, 0.008);
      const stall = (x, z, c, ry = 0) => b.at(x, 0.015, z, ry, () => { b.box(K.wood, 0, 0, 0, 0.17, 0.05, 0.08); for (let i = 0; i < 6; i++) b.box(i % 2 ? K.white : c, -0.071 + i * 0.0285, 0.14, 0.01, 0.0285, 0.008, 0.13, { rx: 0.3 }); for (const s of [-1, 1]) b.cyl(IRON, s * 0.08, 0, 0.05, 0.006, 0.13, 4); for (let i = 0; i < 4; i++) b.blob([0xe85a3a, 0xf0c030, 0x7ab040, 0xe88a3a][i], -0.06 + i * 0.04, 0.062, 0, 0.022, 0.018, 0.022); });
      stall(-0.36, 0.3, K.red); stall(-0.14, 0.38, S.accent); stall(0.16, 0.38, 0xe0a030); stall(0.38, 0.3, 0x3a6ea5); stall(-0.2, -0.12, K.red); stall(0.2, -0.12, 0x5c9440); lamp(0, 0.45); b.crate(0.5, 0.015, 0.1, 0.08); b.crate(-0.5, 0.015, 0.08, 0.08, 0.3);
      break; }
    case 'kota': {
      base(0.6, 0.52); mass(0, -0.16, 0.5, 0.28, 0.3, { floors: 2, door: 0 }); gable(0, 0.3, -0.16, 0.5, 0.28, 0.16);
      mass(0, -0.02, 0.17, 0.17, 0.6, { floors: 4, nx: 1, nz: 1, noBack: 1 }); b.box(S.band, 0, 0.6, -0.02, 0.21, 0.15, 0.21); for (let i = 0; i < 4; i++) { const a = i * PI / 2; clock(Math.sin(a) * 0.104, 0.675, -0.02 + Math.cos(a) * 0.104, 0.055, a); } b.box(RC, 0, 0.75, -0.02, 0.23, 0.2, 0.23, { tx: 0.1, tz: 0.1 }); finial(0, 0.94, -0.02, 0.26);
      for (const s of [-1, 1]) { mass(s * 0.42, -0.06, 0.2, 0.26, s > 0 ? 0.36 : 0.28, { c: S.row[s > 0 ? 0 : 1], floors: 2, nx: 2 }); if (s > 0) hip(s * 0.42, 0.36, -0.06, 0.2, 0.26, 0.1); else gable(s * 0.42, 0.28, -0.06, 0.26, 0.2, 0.13, PI / 2, { g: S.row[1] }); mass(s * 0.42, 0.27, 0.2, 0.18, 0.2, { c: S.row[2], nx: 2, nz: 1 }); gable(s * 0.42, 0.2, 0.27, 0.2, 0.18, 0.12, 0, { g: S.row[2] }); lamp(s * 0.22, 0.38); }
      chim(0.2, -0.24, 0.58, 0.026); chim(-0.46, -0.14, 0.5, 0.022); b.lathe(K.stone, 0, 0, 0.3, [[0.08, 0], [0.08, 0.04], [0.05, 0.04], [0.04, 0.12]], 10); b.horse(0, 0.3, 0, BRASS, 0.7); b.bush(-0.14, 0.42, 0.04); b.bush(0.14, 0.42, 0.04); if (N7) marks7(b, kingdom, 0.3, 0.45, 0.012);
      break; }
    case 'balai': { // observatory and school
      base(0.56, 0.48); mass(0, -0.12, 0.84, 0.28, 0.24, { floors: 2, door: 0 }); hip(-0.29, 0.24, -0.12, 0.26, 0.28, 0.1, S.dome); hip(0.29, 0.24, -0.12, 0.26, 0.28, 0.1, S.dome);
      b.cyl(S.wall, 0, 0.24, -0.12, 0.16, 0.16, 12); b.cyl(S.band, 0, 0.39, -0.12, 0.175, 0.02, 12); { const p = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2; p.push([Math.cos(a) * 0.165 + 0.0006, Math.sin(a) * 0.165]); } b.lathe(S.dome, 0, 0.41, -0.12, p, 14); b.box(COAL, 0, 0.44, 0.005, 0.05, 0.15, 0.05, { rx: -0.7 }); b.tube(BRASS, [0, 0.48, -0.1], [0, 0.66, 0.12], 0.03, 0.04, 9, 0xaee0f0); b.tube(BRASS, [0, 0.55, -0.02], [0, 0.57, 0.005], 0.05, 0.05, 9); }
      cols(-0.15, 0.15, 0.08, 0.02, 0.2, 4, 0.016); b.box(S.band, 0, 0.22, 0.05, 0.36, 0.024, 0.12); b.box(S.wall2, 0, 0.244, 0.05, 0.34, 0.08, 0.1, { tx: 0.05 }); b.stairs(0, 0.03, 0.1, 0.32, 3, 0.03, K.stone);
      b.at(0.36, 0, 0.28, 0, () => { b.cyl(K.stone, 0, 0, 0, 0.05, 0.06, 8); for (const [rx, r] of [[0.4, 0.11], [1.2, 0.095], [2.2, 0.08]]) for (let i = 0; i < 14; i++) { const p = t => { const a = t / 14 * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r; return [x, 0.19 + y * Math.cos(rx), y * Math.sin(rx)]; }; b.beam(BRASS, p(i), p(i + 1), 0.01); } b.blob(0x3a7ab0, 0, 0.19, 0, 0.035, 0.035, 0.035, 0); b.cyl(BRASS, 0, 0.05, 0, 0.012, 0.06, 5); });
      gear(-0.36, 0.12, 0.025, 0.07); b.at(-0.36, 0, 0.28, 0, () => { b.box(K.stone, 0, 0, 0, 0.12, 0.04, 0.07); for (let i = 0; i < 5; i++) b.box([K.red, S.accent, K.gold, 0x3a6ea5, K.green][i], -0.04 + i * 0.02, 0.04, 0, 0.017, 0.06 + (i % 2) * 0.012, 0.05); }); lamp(-0.18, 0.36); lamp(0.18, 0.36); b.bush(-0.5, 0.18, 0.05); b.bush(0.5, 0.14, 0.05); if (N7) marks7(b, kingdom, 0.24, 0.41, 0.012);
      break; }
    case 'berek': {
      base(0.58, 0.5, 0xa89a80); mass(0, -0.28, 0.9, 0.2, 0.26, { floors: 2 }); gable(0, 0.26, -0.28, 0.9, 0.2, 0.12);
      for (const s of [-1, 1]) { b.box(S.wall, s * 0.47, 0, 0.1, 0.1, 0.14, 0.56); for (let i = 0; i < 6; i++) b.box(S.band, s * 0.505, 0.14, -0.13 + i * 0.095, 0.03, 0.035, 0.05); b.cyl(S.wall, s * 0.47, 0, 0.4, 0.085, 0.22, 9); b.cyl(S.band, s * 0.47, 0.21, 0.4, 0.1, 0.03, 9); b.cannon(s * 0.47, 0.42, 0, 0.9, 0.24); b.box(S.wall, s * 0.3, 0, 0.42, 0.26, 0.12, 0.05); b.cannon(s * 0.18, 0.12, 0, 1.25, 0.015); b.at(s * 0.18, 0.015, -0.05, 0, () => { for (const [x, y, z] of [[-0.03, 0, 0], [0.03, 0, 0], [0, 0, 0.045], [0, 0.034, 0.016]]) b.blob(COAL, x, y + 0.018, z, 0.022, 0.022, 0.022, 0.05); }); }
      for (const s of [-1, 1]) { b.box(S.band, s * 0.15, 0, 0.42, 0.05, 0.2, 0.07); b.blob(LIT, s * 0.15, 0.22, 0.42, 0.024, 0.024, 0.024, 0); } b.cyl(K.dark, 0, 0, 0.02, 0.01, 0.62, 6); b.box(S.accent, 0.085, 0.47, 0.02, 0.17, 0.11, 0.008); b.box(K.gold, 0.085, 0.51, 0.02, 0.05, 0.03, 0.012); b.cone(K.gold, 0, 0.62, 0.02, 0.016, 0.035, 5); chim(-0.36, -0.32, 0.52, 0.024); chim(0.36, -0.32, 0.52, 0.024);
      for (let i = 0; i < 4; i++) b.at(-0.3 + i * 0.2, 0, -0.13, 0, () => { for (const a of [-0.03, 0, 0.03]) b.beam(K.dark, [a, 0, 0.03], [a * 0.2, 0.13, 0], 0.01); });
      break; }
    case 'panah': { // rifle range
      base(0.56, 0.48, 0x9aa060); b.at(0, 0, 0, PI, () => { mass(-0.36, -0.06, 0.24, 0.62, 0.18, { nz: 5, nx: 2 }); gable(-0.36, 0.18, -0.06, 0.62, 0.24, 0.13, PI / 2); for (let i = 0; i < 4; i++) b.cyl(S.band, -0.18, 0, -0.3 + i * 0.16, 0.01, 0.15, 5); b.shed({ x: -0.2, y: 0.14, z: -0.06, w: 0.62, d: 0.12, h: 0.05, ry: PI / 2, mat: S.mat });
      for (let i = 0; i < 4; i++) b.at(0.46, 0, -0.32 + i * 0.19, -PI / 2, () => { for (const s of [-1, 1]) b.beam(K.dark, [s * 0.05, 0, -0.03], [s * 0.03, 0.2, 0], 0.014); b.tube(K.white, [0, 0.15, 0], [0, 0.15, 0.015], 0.07, 0.07, 14); b.tube(K.red, [0, 0.15, 0.012], [0, 0.15, 0.019], 0.048, 0.048, 12); b.tube(K.white, [0, 0.15, 0.016], [0, 0.15, 0.023], 0.028, 0.028, 10); b.tube(K.black, [0, 0.15, 0.02], [0, 0.15, 0.027], 0.012, 0.012, 8); });
      for (let r = 0; r < 2; r++) for (let i = 0; i < 9 - r; i++) b.sack(-0.02, -0.34 + i * 0.075 + r * 0.037, r * 0.042 + 0.01, 0xc8b484); b.blob(0x7f9a48, 0.56, 0, 0, 0.06, 0.22, 0.42, 0.1);
      b.at(0.04, 0.015, 0.4, PI / 2, () => { for (const s of [-1, 1]) b.tube(K.wood, [s * 0.05, 0.05, 0], [s * 0.065, 0.05, 0], 0.05, 0.05, 10); b.box(IRON, 0, 0.05, -0.02, 0.05, 0.05, 0.08); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.tube(BRASS, [Math.cos(a) * 0.016, 0.085 + Math.sin(a) * 0.016, 0], [Math.cos(a) * 0.016, 0.085 + Math.sin(a) * 0.016, 0.17], 0.007, 0.007, 5); } }); chim(-0.36, -0.3, 0.42, 0.022); b.pennant(-0.36, 0.3, 0.22, 0.24); });
      break; }
    case 'kandang': {
      base(0.58, 0.5, 0xb09a70); mass(0, -0.26, 0.96, 0.24, 0.2, { nx: 0, nz: 2 }); gable(0, 0.2, -0.26, 0.96, 0.24, 0.14); mass(0, -0.22, 0.2, 0.32, 0.32, { floors: 2, nx: 1, door: 0 }); gable(0, 0.32, -0.22, 0.32, 0.2, 0.13, PI / 2); clock(0, 0.27, -0.055, 0.035);
      for (const x of [-0.4, -0.27, -0.15, 0.15, 0.27, 0.4]) { b.box(S.band, x, 0, -0.137, 0.095, 0.15, 0.01); b.box(COAL, x, 0, -0.134, 0.07, 0.125, 0.012); b.box(S.accent, x, 0, -0.127, 0.074, 0.055, 0.008); } b.horse(-0.27, -0.06, 0, 0x8a5a34); b.horse(0.4, -0.05, 0.2, 0x3a2c26);
      b.at(0.16, 0.015, 0.24, -0.9, () => { b.box(S.accent, 0, 0.06, -0.06, 0.12, 0.1, 0.14); b.box(LIT, 0, 0.1, -0.06, 0.124, 0.035, 0.07); b.box(COAL, 0, 0.16, -0.06, 0.14, 0.014, 0.16); for (const s of [-1, 1]) for (const z of [-0.11, 0.0]) b.tube(BRASS, [s * 0.062, 0.045, z], [s * 0.076, 0.045, z], 0.045, 0.045, 10); b.box(K.dark, 0, 0.07, 0.04, 0.1, 0.04, 0.05); }); b.horse(-0.02, 0.36, -0.9, 0xe8e0d0, 1.05);
      const fe = [[-0.55, 0.0], [-0.55, 0.46], [-0.12, 0.46]]; b.fence(fe, 0.08, K.white); b.horse(-0.4, 0.26, 1, 0xb07a4a); b.blob(0xe0c060, -0.5, 0.03, 0.38, 0.05, 0.05, 0.05, 0.15); lamp(0.52, 0.4); chim(0.46, -0.3, 0.42, 0.022);
      break; }
    case 'pandai': { // foundry with a saw-tooth roof
      base(0.58, 0.5); mass(-0.1, -0.12, 0.78, 0.4, 0.22, { nx: 6, nz: 3, door: 0.25 }); for (let i = 0; i < 4; i++) { const x = -0.39 + i * 0.195; b.at(x, 0.22, -0.12, 0, () => { b.quad(V(0, 0, 0.2), V(0, 0, -0.2), V(0, 0.13, -0.2), V(0, 0.13, 0.2), 0xbfe2e4, 1.1); b.quad(V(0.195, 0, 0.2), V(0.195, 0, -0.2), V(0, 0.13, -0.2), V(0, 0.13, 0.2), 0x59636c, 0.95); for (const s of [-1, 1]) b.tri(V(0, 0, s * 0.2), V(0.195, 0, s * 0.2), V(0, 0.13, s * 0.2), S.wall, 1); b.beam(IRON, [0, 0.13, -0.2], [0, 0.13, 0.2], 0.014); }); }
      chim(0.42, -0.34, 0.86, 0.05); chim(0.42, -0.14, 0.74, 0.045); gear(-0.3, 0.15, 0.085, 0.1); gear(-0.15, 0.09, 0.09, 0.055, 0, STEEL); pipe([[0.29, 0.14, -0.2], [0.42, 0.14, -0.2]], 0.026, STEEL);
      crane(0.4, 0.2, 0.34, 0.2, 2.5); b.at(-0.36, 0.015, 0.32, 0.4, () => { b.tube(IRON, [0, 0.07, -0.12], [0, 0.07, 0.16], 0.042, 0.032, 9, COAL); for (const s of [-1, 1]) b.tube(BRASS, [s * 0.04, 0.05, -0.03], [s * 0.06, 0.05, -0.03], 0.055, 0.055, 10); }); b.box(COAL, 0.06, 0.02, 0.32, 0.1, 0.06, 0.07); b.box(K.fire, 0.06, 0.075, 0.32, 0.08, 0.012, 0.05); b.box(STEEL, -0.08, 0.05, 0.36, 0.09, 0.03, 0.04); b.box(IRON, -0.08, 0.01, 0.36, 0.05, 0.045, 0.035); coal(0.14, 0.42, 0.05);
      break; }
    case 'pelabuhan': {
      b.box(PAVE, -0.05, -0.03, 0, 1.02, 0.055, 0.96); mass(-0.36, -0.06, 0.26, 0.66, 0.24, { floors: 2, nz: 5, nx: 2 }); gable(-0.36, 0.24, -0.06, 0.66, 0.26, 0.15, PI / 2); chim(-0.42, 0.18, 0.52, 0.03); crane(0.2, -0.2, 0.42, 0.44, -0.2); steamer(0.78, -0.12, 0.1, 0.78, 0); b.smoke.push([0.78, 0.2, 0.12]);
      for (let i = 0; i < 5; i++) { b.cyl(IRON, 0.44, 0.02, -0.38 + i * 0.18, 0.018, 0.045, 7); b.box(0x6a4a32, 0.46, -0.24, -0.38 + i * 0.18, 0.03, 0.27, 0.05); } rails(0, -0.4, 0.46, PI / 2); for (const z of [0.1, 0.24]) { b.box(IRON, 0, 0.05, z, 0.09, 0.05, 0.12); b.crate(0, 0.1, z, 0.075); } b.crate(0.24, 0.025, 0.14, 0.09); b.crate(0.33, 0.025, 0.2, 0.08, 0.3); b.crate(0.27, 0.105, 0.16, 0.07, 0.2); for (let i = 0; i < 3; i++) b.cyl(K.wood, 0.22 + i * 0.08, 0.025, 0.36, 0.035, 0.085, 8); lamp(-0.14, 0.42); lamp(0.38, -0.42);
      break; }
    case 'menara': {
      base(0.34, 0.34); b.box(K.stone, 0, 0, 0, 0.42, 0.07, 0.42); b.lathe(S.wall, 0, 0.07, 0, [[0.15, 0], [0.13, 0.2], [0.105, 0.72]], 10); for (const y of [0.24, 0.42, 0.6]) b.lathe(S.band, 0, 0.07 + y, 0, [[0.132 - y * 0.034, -0.02], [0.134 - y * 0.034, 0.02]], 10); for (let i = 0; i < 6; i++) { const a = i * 1.2; win(Math.sin(a) * (0.13 - i * 0.004), 0.2 + i * 0.09, Math.cos(a) * (0.13 - i * 0.004), a, 0.03, 0.055); }
      b.cyl(IRON, 0, 0.79, 0, 0.17, 0.02, 12); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, e = a + TAU / 12; b.box(IRON, Math.cos(a) * 0.16, 0.81, Math.sin(a) * 0.16, 0.008, 0.06, 0.008); b.beam(IRON, [Math.cos(a) * 0.16, 0.87, Math.sin(a) * 0.16], [Math.cos(e) * 0.16, 0.87, Math.sin(e) * 0.16], 0.01); }
      b.cyl(LIT, 0, 0.81, 0, 0.07, 0.12, 8); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.box(BRASS, Math.cos(a) * 0.08, 0.81, Math.sin(a) * 0.08, 0.012, 0.13, 0.012); } dome(0, 0.94, 0, 0.1, S.dome, 0.8); b.cannon(0, 0.24, 0, 1.1, 0.015); b.box(S.accent, 0, 0.07, 0.15, 0.07, 0.12, 0.02); lamp(-0.26, 0.26); lamp(0.26, 0.26); if (N7) marks7(b, kingdom, 0.15, 0.28, 0.012);
      break; }
    case 'pintu': { // walls run along x, passage along z
      for (const s of [-1, 1]) { b.box(S.wall, s * 0.24, 0, 0, 0.18, 0.44, 0.24, { s0: 0.8 }); b.box(S.band, s * 0.24, 0.43, 0, 0.21, 0.03, 0.27); for (const q of [-1, 0, 1]) for (const e of [-1, 1]) b.box(S.wall, s * 0.24 + q * 0.07, 0.46, e * 0.115, 0.04, 0.05, 0.03); win(s * 0.24, 0.26, 0.12, 0, 0.04, 0.09); win(s * 0.24, 0.26, -0.12, PI, 0.04, 0.09); b.box(S.wall, s * 0.47, 0, 0, 0.3, 0.2, 0.12); b.box(S.band, s * 0.47, 0.19, 0, 0.3, 0.02, 0.15); lamp(s * 0.24, 0.2); gear(s * 0.24, 0.13, 0.12, 0.06); }
      b.box(S.wall, 0, 0.3, 0, 0.32, 0.1, 0.2); b.box(S.band, 0, 0.395, 0, 0.34, 0.02, 0.23); gable(0, 0.415, 0, 0.3, 0.2, 0.13); for (let i = 0; i < 6; i++) b.box(IRON, -0.125 + i * 0.05, 0.16, 0, 0.014, 0.15, 0.014); for (const y of [0.2, 0.27]) b.box(IRON, 0, y, 0, 0.3, 0.012, 0.012); clock(0, 0.345, 0.1, 0.035); b.box(PAVE, 0, -0.01, 0, 0.3, 0.025, 0.4);
      break; }
    case 'kubu': b.cyl(S.wall, 0, 0, 0, 0.15, 0.26, 8); b.cyl(S.band, 0, 0.25, 0, 0.17, 0.025, 8); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.4; b.box(S.wall, Math.cos(a) * 0.14, 0.275, Math.sin(a) * 0.14, 0.05, 0.045, 0.05, { ry: -a }); } b.cannon(0, 0, 0, 0.95, 0.275); break;
    case 'kubuarm': b.box(S.wall, 0.3, 0, 0, 0.62, 0.17, 0.09, { s0: 0.8 }); b.box(S.band, 0.3, 0.165, 0, 0.62, 0.02, 0.12); for (let i = 0; i < 6; i++) b.box(S.wall, 0.04 + i * 0.104, 0.185, 0.04, 0.055, 0.04, 0.03); break;
    case 'wonder': { // great iron clock tower on a palace
      base(0.62, 0.56); for (let i = 0; i < 3; i++) b.box(K.stone, 0, i * 0.035, 0, 1.1 - i * 0.08, 0.036, 1.0 - i * 0.08); b.at(0, 0.1, 0, 0, () => {
        for (const s of [-1, 1]) for (const q of [-1, 1]) turret(s * 0.42, q * 0.36, 0.075, 0.46, 0.24); mass(0, 0, 0.72, 0.6, 0.3, { floors: 2, door: 0 }); hip(0, 0.3, 0, 0.72, 0.6, 0.12, S.dome, 0.6);
        const w = y => 0.2 * Math.pow(1 - (y - 0.4) / 1.15, 1.3) + 0.045; for (let k = 0; k < 7; k++) { const y0 = 0.4 + k * 0.14, y1 = y0 + 0.14, a = w(y0), c = w(y1); for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { b.beam(BRASS, [p * a, y0, q * a], [p * c, y1, q * c], 0.028); const [r, s] = [q, -p]; b.beam(IRON, [p * a, y0, q * a], [r * c, y1, s * c], 0.013); b.beam(IRON, [r * a, y0, s * a], [p * c, y1, q * c], 0.013); b.beam(BRASS, [p * c, y1, q * c], [r * c, y1, s * c], 0.014); } }
        b.box(S.band, 0, 1.34, 0, 0.22, 0.17, 0.22); for (let i = 0; i < 4; i++) { const a = i * PI / 2; clock(Math.sin(a) * 0.11, 1.425, Math.cos(a) * 0.11, 0.066, a); gear(Math.sin(a) * 0.17, 0.62, Math.cos(a) * 0.17, 0.12, a); } dome(0, 1.51, 0, 0.13, S.dome, 1.2); if (N7) marks7(b, kingdom, 0.29, 0.385, 0.005, 1.2); else finial(0, 1.72, 0, 0.5); cols(-0.2, 0.2, 0.36, 0, 0.2, 6, 0.018); b.box(S.band, 0, 0.2, 0.33, 0.48, 0.03, 0.12); chim(-0.3, -0.2, 0.66, 0.035); chim(0.3, -0.2, 0.66, 0.035); });
      break; }
    default: base();
  }
  const g = b.geometry(); g.userData.smoke = b.smoke; return g;
}
