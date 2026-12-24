// The 20 Melaka buildings. Model space: one hex is about 0.6 from centre to edge, front is +z, coast buildings face +x (water).
// Ages change the materials: 0 thatch and timber, 1 gold trim, 2 clay tiles + stone + cannons, 3 solar roofs + light lines.
import { Kit, K } from './kit.js';

const PI = Math.PI;
export const MELAKA_TYPES = ['istana', 'rumah', 'sawah', 'jeti', 'kayu', 'emas', 'besi', 'rempah', 'pasar', 'kota', 'balai', 'berek', 'panah', 'kandang', 'pandai', 'pelabuhan', 'menara', 'pintu', 'kubu', 'wonder'];
const V = (x, y, z) => ({ x, y, z });

export function melakaBuilding(type, age = 0) {
  const b = new Kit(type.length * 31 + type.charCodeAt(0) * 7 + type.charCodeAt(1));
  const common = ['attap', 'attap', 'tile', 'solar'][age], royal = ['iron', 'iron', 'tile', 'solar'][age];
  const trim = age ? K.gold : K.dark, ridge = age === 3 ? K.glow : trim, stone = age >= 2;
  const st = stone ? 0x8d857a : K.dark, logc = stone ? K.stone : K.wood;
  const roof = (x, y, z, len, dep, h, o = {}) => b.roof({ x, y, z, len, dep, h, mat: common, trim, ridge, ...o });
  // small working hut on short stilts
  const hut = (x, z, w, d, ry = 0, o = {}) => b.at(x, 0, z, ry, () => {
    const f = o.f ?? 0.05; b.stilts(0, 0, w * 0.9, d * 0.9, f, 2, 2, st, stone);
    b.room(0, f + 0.02, 0, w, o.h || 0.12, d, { front: 2, back: 1, side: 1, c: o.c || K.pale, shutter: o.sh || K.green, trim: K.dark });
    roof(0, f + 0.02 + (o.h || 0.12), 0, w * 1.28, d * 1.6, o.rh || 0.17, { horn: 0.045 });
  });
  // open shed: posts and roof only
  const open = (x, z, w, d, h, rh, o = {}) => b.at(x, 0, z, 0, () => {
    const nx = o.nx || 3; for (let i = 0; i < nx; i++) for (const s of [-1, 1]) b.box(st, (i / (nx - 1) - 0.5) * w, 0, s * d / 2, 0.028, h, 0.028, { s0: 0.8 });
    for (const s of [-1, 1]) b.beam(K.dark, [-w / 2, h, s * d / 2], [w / 2, h, s * d / 2], 0.02);
    roof(0, h, 0, w * 1.2, d * 1.5, rh, { horn: 0.05 });
  });
  const wheel = (r, z, c = K.wood, n = 12, t = 0.012) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, e = (i + 1) / n * 2 * PI; b.beam(c, [Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(e) * r, Math.sin(e) * r, z], t); if (i % 2 === 0) b.beam(K.bamboo, [0, 0, z], [Math.cos(a) * r, Math.sin(a) * r, z], t * 0.75); } };

  switch (type) {
    // Royal palace: one long hall under stacked ironwood roofs, three porch gables along the front, wide stair
    case 'istana': {
      b.pad(K.earth, 0, 0.03, 0.66, 0.56);
      const f = 0.12; b.stilts(0, -0.1, 0.94, 0.3, f, 9, 3, st, stone);
      b.room(0, f + 0.02, -0.1, 1.0, 0.15, 0.32, { front: 0, back: 8, side: 2, c: 0x9c5c34, shutter: K.yellow, trim, band: K.gold });
      roof(0, f + 0.17, -0.1, 1.08, 0.52, 0.2, { mat: royal, horn: 0 });
      b.box(K.red, 0, f + 0.29, -0.1, 0.78, 0.075, 0.17, { s1: 0.7 });
      for (let i = 0; i < 11; i++) for (const s of [-1, 1]) b.box(K.gold, -0.35 + i * 0.07, f + 0.3, -0.1 + s * 0.087, 0.03, 0.05, 0.006);
      roof(0, f + 0.355, -0.1, 0.84, 0.31, 0.16, { mat: royal, horn: 0 });
      b.box(K.red, 0, f + 0.45, -0.1, 0.5, 0.06, 0.1, { s1: 0.7 }); b.box(K.gold, 0, f + 0.465, -0.1, 0.505, 0.018, 0.106);
      roof(0, f + 0.505, -0.1, 0.58, 0.2, 0.15, { mat: royal, horn: 0.1, trim: K.gold });
      for (const [x, big] of [[-0.35, 0], [0.35, 0], [0, 1]]) {
        const w = big ? 0.24 : 0.19, d = big ? 0.24 : 0.16, z = 0.06 + d / 2; b.stilts(x, z, w * 0.88, d * 0.85, f, 3, 2, st, stone);
        if (big) {
          b.box(K.dark, x, f, z, w, 0.022, d); b.posts([[x - w * 0.45, z + d * 0.45], [x + w * 0.45, z + d * 0.45], [x - w * 0.16, z + d * 0.45], [x + w * 0.16, z + d * 0.45]], f + 0.02, 0.16, K.gold, 0.022);
          b.box(K.black, x, f + 0.02, 0.066, 0.1, 0.13, 0.008); for (const s of [-1, 1]) b.rail([x + s * w * 0.45, z + d * 0.45], [x + s * w * 0.45, z - d * 0.45], f + 0.02, 0.05, 4, K.gold);
        } else b.room(x, f + 0.02, z, w, 0.14, d, { front: 2, back: 0, side: 1, c: 0x9c5c34, shutter: K.yellow, trim, band: K.gold });
        roof(x, f + (big ? 0.18 : 0.16), z - 0.03, d + 0.16, w * 1.42, big ? 0.24 : 0.19, { ry: -PI / 2, mat: royal, horn: big ? 0.09 : 0.07, trim: K.gold, gable: K.red });
      }
      b.stairs(0, f + 0.01, 0.3, 0.17, 6, 0.032, stone ? K.stone : K.wood);
      for (const s of [-1, 1]) {
        b.beam(K.gold, [s * 0.092, f + 0.06, 0.3], [s * 0.092, 0.05, 0.49], 0.018); b.box(K.gold, s * 0.092, 0, 0.495, 0.026, 0.075, 0.026);
        b.pennant(s * 0.17, 0, 0.5, 0.34); b.fence([[s * 0.24, 0.46], [s * 0.5, 0.42], [s * 0.6, 0.12]], 0.065, age ? K.gold : K.wood); b.bush(s * 0.33, 0.39, 0.04); b.bush(s * 0.43, 0.36, 0.034, 0xd0506a);
        if (stone) b.cannon(s * 0.44, 0.5, s * 0.2);
      }
      b.palm(-0.57, -0.02, 0.5, -0.05); b.palm(0.58, -0.12, 0.42, 0.05);
      break; }

    // Village house: main house + lower kitchen, and the painted curved stair Melaka houses are known for
    case 'rumah': {
      b.pad(K.earth, 0, 0.03, 0.56, 0.48);
      const f = 0.1; b.stilts(-0.08, -0.04, 0.46, 0.26, f, 4, 3, st, stone);
      b.room(-0.08, f + 0.02, -0.04, 0.5, 0.14, 0.28, { front: 4, back: 3, side: 1, c: K.pale, shutter: 0x2f8a7a, trim, door: 0.187 });
      roof(-0.08, f + 0.16, -0.04, 0.6, 0.46, 0.25);
      b.stilts(0.3, -0.18, 0.2, 0.2, f * 0.7, 2, 2, st, stone); b.room(0.3, f * 0.7 + 0.02, -0.18, 0.22, 0.11, 0.24, { front: 1, back: 1, c: K.bamboo, shutter: 0x2f8a7a }); roof(0.32, f * 0.7 + 0.13, -0.18, 0.3, 0.36, 0.16, { horn: 0.04 });
      const cs = [0xe8c23a, 0x3a8ab0, 0xc84a3a, 0xf0e8d8, 0x3a8ab0];
      for (let i = 0; i < 5; i++) { const w = 0.1 + i * 0.022, x = 0.107 + i * i * 0.004, top = f * (5 - i) / 5 + 0.012; b.box(cs[i], x, 0, 0.125 + i * 0.032, w, top, 0.034); b.box(K.white, x, top, 0.125 + i * 0.032, w + 0.01, 0.007, 0.036); }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(K.white, 0.107 + i * i * 0.004 + s * (0.06 + i * 0.013), 0, 0.125 + i * 0.034, 0.018, f * (5 - i) / 5 + 0.045, 0.036);
      b.jar(-0.02, 0.2, 1.1); b.jar(-0.09, 0.24, 0.8, 0x8a5a3a); b.banana(-0.42, 0.2, 1.15); b.banana(-0.35, 0.3, 0.85); b.palm(0.48, 0.1, 0.44, 0.05);
      b.posts([[0.28, 0.32], [0.5, 0.3]], 0, 0.13, K.bamboo, 0.014); b.beam(K.bamboo, [0.28, 0.13, 0.32], [0.5, 0.13, 0.3], 0.007); [K.red, 0xf0e8d8, 0x3a8ab0].forEach((c, i) => b.box(c, 0.33 + i * 0.062, 0.06, 0.316 - i * 0.006, 0.048, 0.07, 0.006));
      b.fence([[-0.5, 0.05], [-0.48, 0.34], [-0.2, 0.42]], 0.055, K.bamboo);
      break; }

    // Terraced paddy: three curved steps of water and rice, bamboo water wheel, field hut and a buffalo
    case 'sawah': {
      b.pad(0x76934a, 0, 0, 0.62, 0.55, 0.02, 16, 0.05);
      const terr = [[-0.02, 0.02, 0.56, 0.48, 0.03], [-0.1, -0.07, 0.42, 0.34, 0.075], [-0.17, -0.15, 0.25, 0.2, 0.12]];
      terr.forEach(([x, z, rx, rz, y], k) => {
        const n = 18, pt = (i, f, yy) => { const a = i / n * 2 * PI, w = 1 + 0.06 * Math.sin(a * 3 + k); return V(x + Math.cos(a) * rx * f * w, yy, z + Math.sin(a) * rz * f * w); };
        for (let i = 0; i < n; i++) {
          b.quad(pt(i, 1.05, 0), pt(i + 1, 1.05, 0), pt(i + 1, 1, y + 0.02), pt(i, 1, y + 0.02), 0x8a7048, 0.8, 1);
          b.quad(pt(i, 1, y + 0.02), pt(i + 1, 1, y + 0.02), pt(i + 1, 0.93, y + 0.02), pt(i, 0.93, y + 0.02), 0x8fae58, 1);
          b.tri(V(x, y + 0.008, z), pt(i + 1, 0.93, y + 0.008), pt(i, 0.93, y + 0.008), 0x7cc0c8, b.rr(0.95, 1.05));
        }
        const nx = terr[k + 1];
        for (let r = 0.86; r > (nx ? 0.72 : 0.1); r -= nx ? 0.13 : 0.24) { const m = Math.round(rx * r * 95); for (let i = 0; i < m; i++) { const a = i / m * 2 * PI, px = x + Math.cos(a) * rx * r, pz = z + Math.sin(a) * rz * r; if (nx && ((px - nx[0]) / nx[2]) ** 2 + ((pz - nx[1]) / nx[3]) ** 2 < 1.2) continue; if (px > 0.18 && pz > 0.08) continue; const g = [0x9cc83c, 0xb8d048, 0x86b838, 0xe0c84c][Math.floor(b.rnd() * 3.99)], h = b.rr(0.04, 0.055), t = b.rnd() * 3; for (const q of [0, 2.1, 4.2]) b.tri(V(px - Math.sin(t + q) * 0.011, y, pz + Math.cos(t + q) * 0.011), V(px + Math.sin(t + q) * 0.011, y, pz - Math.cos(t + q) * 0.011), V(px + Math.cos(t + q) * 0.024, y + h, pz + Math.sin(t + q) * 0.024), g, 0.8, 0.8, 1.15); } }
      });
      b.at(0.37, 0.02, 0.27, -0.5, () => { b.posts([[-0.08, -0.06], [0.08, -0.06], [-0.08, 0.06], [0.08, 0.06]], 0, 0.15, K.bamboo, 0.016); b.box(K.pale, 0, 0.06, 0, 0.19, 0.014, 0.15); b.basket(0.04, 0, 0xe8dca0, 0.8, 0.074); roof(0, 0.15, 0, 0.26, 0.26, 0.13, { horn: 0.04 }); });
      b.at(0.42, 0.13, -0.14, 0.25, () => { const n = 12, r = 0.125; wheel(r, -0.03); wheel(r, 0.03); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; b.box(K.pale, Math.cos(a) * r, Math.sin(a) * r - 0.012, 0, 0.02, 0.024, 0.08, { rz: a }); } b.tube(K.dark, [0, 0, -0.07], [0, 0, 0.07], 0.012); for (const s of [-1, 1]) for (const q of [-1, 1]) b.beam(K.dark, [q * 0.06, -0.13, s * 0.065], [0, 0.01, s * 0.065], 0.016); });
      b.beam(K.bamboo, [0.38, 0.24, -0.2], [0.02, 0.15, -0.24], 0.02);
      b.at(-0.02, 0.035, 0.41, 1.9, () => { const g = 0x6a605c; for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(g, x * 0.022, 0, z * 0.045, 0.018, 0.05, 0.02, { s0: 0.6 }); b.box(g, 0, 0.04, 0, 0.07, 0.06, 0.135, { tx: 0.8 }); b.box(g, 0, 0.05, 0.085, 0.04, 0.04, 0.06, { rx: 0.4 }); for (const s of [-1, 1]) { b.tube(K.white, [s * 0.015, 0.095, 0.08], [s * 0.055, 0.11, 0.065], 0.008, 0.005, 4); b.tube(K.white, [s * 0.055, 0.11, 0.065], [s * 0.05, 0.128, 0.035], 0.005, 0, 4); } });
      if (age === 3) b.at(-0.42, 0, 0.36, 0.5, () => { b.box(K.metal, 0, 0, 0, 0.012, 0.1, 0.012); b.shed({ x: 0, y: 0.09, z: 0, w: 0.14, d: 0.1, h: 0.06, mat: 'solar' }); });
      break; }

    // Fishing pier: hut on the shore, and the big lever lift-net (tangkul) as its landmark
    case 'jeti': {
      b.pad(0xd8c490, -0.12, 0, 0.44, 0.5); hut(-0.26, -0.12, 0.26, 0.24, 0, { f: 0.06, sh: K.blue });
      for (let i = 0; i < 13; i++) b.box(i % 3 ? K.plank : K.pale, 0.06 + i * 0.066, 0.05, 0.04, 0.058, 0.016, 0.2 + (i % 2) * 0.012);
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(K.dark, 0.1 + i * 0.19, -0.22, 0.04 + s * 0.095, 0.022, 0.31, 0.022);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.box(i % 2 ? K.pale : K.plank, 0.72 + i * 0.05, 0.05, 0.04 + s * 0.15, 0.045, 0.016, 0.12);
      b.at(0.8, 0.06, -0.12, 0, () => {
        const c = [0, 0.36, -0.36], w = 0.17; b.beam(K.bamboo, [0, 0, 0.06], [0, 0.5, -0.1], 0.02); b.beam(K.bamboo, [0, 0.24, -0.02], [0, 0.56, 0.12], 0.012); b.beam(K.bamboo, [0, 0.5, -0.1], [c[0], c[1] + 0.12, c[2]], 0.012);
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.beam(K.bamboo, [c[0], c[1] + 0.12, c[2]], [c[0] + x * w, c[1], c[2] + z * w], 0.009);
        const P = (u, v) => [c[0] + u * w, c[1] - 0.11 * (1 - Math.max(u * u, v * v)), c[2] + v * w], n = 6; for (let i = 0; i <= n; i++) for (let j = 0; j < n; j++) { const u = i / n * 2 - 1, v0 = j / n * 2 - 1, v1 = (j + 1) / n * 2 - 1; b.tube(0xe8e2d0, P(u, v0), P(u, v1), 0.0035, 0.0035, 3); b.tube(0xe8e2d0, P(v0, u), P(v1, u), 0.0035, 0.0035, 3); }
      });
      b.boat(0.86, -0.1, 0.36, 0.42, PI / 2 + 0.12, { c: 0x3f9a9a, trim: K.yellow }); b.beam(K.pale, [0.74, -0.02, 0.33], [0.98, 0.02, 0.45], 0.01); b.basket(0.86, 0.36, 0xc8d0d8, 0.9, -0.075);
      b.posts([[-0.22, 0.2], [-0.02, 0.2], [-0.22, 0.36], [-0.02, 0.36]], 0, 0.09, K.bamboo, 0.014); b.box(K.bamboo, -0.12, 0.085, 0.28, 0.25, 0.01, 0.2); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) b.box(0xc8d0d8, -0.21 + i * 0.045, 0.096, 0.215 + j * 0.06, 0.016, 0.006, 0.042, { ry: 0.3 });
      for (let i = 0; i < 3; i++) b.basket(0.2 + i * 0.075, -0.02, i % 2 ? 0xc8d0d8 : 0xe89a7a, 0.85, 0.066);
      b.jar(-0.02, -0.22, 1); b.palm(-0.46, 0.18, 0.5, 0.08); b.palm(-0.4, -0.34, 0.4, -0.05); if (age) b.pennant(0.9, 0.06, 0.18, 0.24);
      break; }

    // Lumber camp: a giant log over the saw pit with a two-man saw, log pyramid, tripod hoist
    case 'kayu': {
      b.pad(0x9a7c50, 0, 0.02, 0.58, 0.5); const cut = 0xe0b878;
      open(-0.27, -0.24, 0.36, 0.22, 0.17, 0.15); for (let i = 0; i < 5; i++) b.box(i % 2 ? K.pale : 0xe0bc84, -0.27, i * 0.02, -0.24, 0.3, 0.018, 0.13 - (i % 2) * 0.01);
      for (const [r, n] of [[0, 4], [1, 3], [2, 2], [3, 1]]) for (let i = 0; i < n; i++) { const x = 0.28 + (i - (n - 1) / 2) * 0.092; b.tube(0x7a5230, [x, 0.046 + r * 0.08, -0.42], [x, 0.046 + r * 0.08, -0.06], 0.045, 0.043, 8, cut); }
      for (const s of [-1, 1]) b.box(K.dark, 0.28 + s * 0.2, 0, -0.1, 0.024, 0.13, 0.024);
      for (const x of [-0.24, 0.1]) for (const s of [-1, 1]) b.beam(K.dark, [x, 0, 0.2 + s * 0.07], [x, 0.15, 0.2 - s * 0.035], 0.022);
      b.tube(0x84583a, [-0.36, 0.17, 0.2], [0.24, 0.17, 0.2], 0.058, 0.052, 9, cut); b.box(cut, -0.17, 0.222, 0.2, 0.34, 0.006, 0.05);
      b.box(K.metal, 0.0, 0.03, 0.2, 0.05, 0.34, 0.006, { rz: 0.12 }); for (const y of [0.05, 0.37]) b.beam(K.dark, [-(y - 0.03) * 0.12, y, 0.14], [-(y - 0.03) * 0.12, y, 0.26], 0.016);
      b.at(0.42, 0, 0.2, 0.4, () => { for (let i = 0; i < 3; i++) { const a = i * 2.094; b.beam(K.wood, [Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13], [0, 0.42, 0], 0.018); } b.tube(K.bamboo, [0, 0.4, 0], [0, 0.17, 0], 0.005, 0.005, 4); b.tube(0x7a5230, [-0.13, 0.14, 0], [0.13, 0.14, 0], 0.036, 0.034, 8, cut); });
      for (const [x, z, r] of [[-0.44, 0.08, 0.045], [-0.1, 0.42, 0.05], [0.2, 0.42, 0.034]]) b.cyl(0x7a5230, x, 0, z, r * 1.2, 0.055, 8, r, cut);
      b.beam(K.wood, [-0.1, 0.06, 0.42], [-0.04, 0.17, 0.46], 0.011); b.box(K.metal, -0.1, 0.055, 0.42, 0.018, 0.04, 0.05);
      for (let i = 0; i < 12; i++) b.box(cut, b.rr(-0.3, 0.2), 0.012, b.rr(0.26, 0.4), 0.022, 0.006, 0.01, { ry: b.rr(0, 3) }); b.bush(-0.5, -0.06, 0.05); if (age === 3) b.box(K.glow, 0.0, 0.26, 0.205, 0.05, 0.01, 0.008);
      break; }

    // Gold mine: gold-veined hill, timber mouth, and a long stepped sluice (palong) on trestles
    case 'emas': {
      b.pad(0xb59a62, 0, 0.04, 0.6, 0.52);
      b.blob(0x9a8e74, -0.18, 0.05, -0.2, 0.36, 0.38, 0.27, 0.2); b.blob(0xa89a7c, 0.14, 0.02, -0.28, 0.28, 0.25, 0.2, 0.2); b.blob(0x8c8068, -0.42, 0.0, -0.06, 0.17, 0.19, 0.17, 0.2); b.blob(0x6f9048, -0.2, 0.37, -0.26, 0.17, 0.06, 0.13, 0.2);
      for (const [x, y, z, r] of [[-0.36, 0.23, 0.0, 0.045], [-0.04, 0.24, 0.0, 0.04], [0.1, 0.16, -0.08, 0.045], [-0.44, 0.13, 0.1, 0.035], [0.27, 0.14, -0.12, 0.035], [-0.2, 0.34, -0.02, 0.035]]) b.blob(0xffc83a, x, y, z, r, r * 0.8, r, 0.3);
      b.at(-0.2, 0, 0.07, 0, () => {
        b.box(K.black, 0, 0, -0.01, 0.17, 0.2, 0.05); for (const s of [-1, 1]) b.box(K.wood, s * 0.098, 0, 0.02, 0.036, 0.22, 0.06, { rz: s * 0.08 }); b.box(K.wood, 0, 0.205, 0.02, 0.28, 0.038, 0.07); b.shed({ x: 0, y: 0.235, z: 0.06, w: 0.32, d: 0.17, h: 0.06, mat: common });
        for (const s of [-1, 1]) b.beam(K.dark, [s * 0.035, 0.012, 0], [s * 0.035, 0.012, 0.3], 0.01); for (let i = 0; i < 6; i++) b.box(K.dark, 0, 0.004, 0.02 + i * 0.052, 0.11, 0.008, 0.016);
        b.at(0, 0, 0.24, 0, () => { b.box(K.wood, 0, 0.035, 0, 0.1, 0.06, 0.13, { tx: 1.2, tz: 1.15 }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube(K.black, [x * 0.045, 0.028, z * 0.04], [x * 0.06, 0.028, z * 0.04], 0.022, 0.022, 7); b.blob(0xffc83a, 0, 0.098, 0, 0.05, 0.028, 0.062, 0.25); });
      });
      for (let i = 0; i < 4; i++) {
        const x0 = 0.12 + i * 0.105, y = 0.29 - i * 0.062, z0 = 0.12 + i * 0.03;
        b.at(x0, y, z0, -0.27, () => { b.box(K.pale, 0, 0, 0, 0.125, 0.01, 0.1, { rz: -0.22 }); for (const s of [-1, 1]) b.box(K.plank, 0, 0, s * 0.052, 0.13, 0.036, 0.01, { rz: -0.22 }); b.box(K.water, 0.004, 0.012, 0, 0.12, 0.006, 0.088, { rz: -0.22 }); });
        for (const s of [-1, 1]) b.beam(K.dark, [x0 + s * 0.025, 0, z0 + s * 0.05], [x0 - s * 0.01, y, z0 + s * 0.045], 0.014);
      }
      b.pad(K.stone, 0.47, 0.27, 0.115, 0.1, 0.02, 10, 0.05); b.pad(K.water, 0.47, 0.27, 0.09, 0.075, 0.026, 10, 0.05); b.basket(0.3, 0.4, 0xffc83a, 1.2); b.basket(0.2, 0.44, 0xffc83a, 1); b.basket(0.08, 0.42, 0x9a8e74, 1); if (stone) b.crate(-0.45, 0, 0.32, 0.08, 0.3);
      if (age === 3) for (const s of [-1, 1]) b.box(K.glow, -0.2 + s * 0.098, 0.02, 0.125, 0.01, 0.18, 0.006);
      break; }

    // Iron mine: dark red pit with a ladder, and a tall glowing clay furnace with bellows
    case 'besi': {
      b.pad(0x8a5a42, 0, 0.03, 0.6, 0.52); const r1 = 0x7c4232, r2 = 0x91503a, r3 = 0x5e3630;
      b.blob(r1, -0.3, 0.02, -0.24, 0.26, 0.3, 0.2, 0.22); b.blob(r2, -0.02, 0.0, -0.34, 0.24, 0.22, 0.15, 0.22); b.blob(r3, -0.46, 0.0, 0.0, 0.14, 0.17, 0.16, 0.22); b.blob(r3, 0.2, 0, -0.38, 0.14, 0.13, 0.1, 0.22);
      for (const [x, y, z, r] of [[-0.18, 0.18, -0.1, 0.04], [-0.36, 0.23, -0.08, 0.045], [0.04, 0.14, -0.2, 0.04]]) b.blob(0x9aa0ac, x, y, z, r, r * 0.8, r, 0.35);
      b.at(-0.22, 0, 0.0, 0.1, () => { b.box(K.black, 0, 0, -0.04, 0.17, 0.17, 0.05); for (const s of [-1, 1]) b.box(K.dark, s * 0.1, 0, 0, 0.04, 0.19, 0.05); b.box(K.dark, 0, 0.18, 0, 0.27, 0.042, 0.06); });
      b.at(0.22, 0, -0.02, 0, () => {
        b.lathe(stone ? K.stone : 0xb8714a, 0, 0, 0, [[0.155, 0], [0.15, 0.08], [0.115, 0.22], [0.085, 0.36], [0.075, 0.46], [0.1, 0.5], [0.07, 0.505], [0.06, 0.46]], 10); b.lathe(K.dark, 0, 0.13, 0, [[0.146, 0], [0.142, 0.022]], 10); b.lathe(K.dark, 0, 0.3, 0, [[0.108, 0], [0.104, 0.02]], 10); b.cyl(K.fire, 0, 0.45, 0, 0.062, 0.02, 9);
        b.box(0x3a2018, 0, 0.0, 0.125, 0.11, 0.1, 0.05); b.box(0xffa030, 0, 0.012, 0.142, 0.075, 0.068, 0.02); b.box(K.fire, 0, 0.012, 0.19, 0.03, 0.008, 0.11); b.box(0xffb040, 0, 0.012, 0.27, 0.1, 0.012, 0.05);
      });
      for (const s of [0, 1]) { const x = 0.43 + s * 0.085, z = 0.06; b.cyl(K.bamboo, x, 0, z, 0.034, 0.23, 8); for (const y of [0.05, 0.13, 0.2]) b.cyl(K.wood, x, y, z, 0.037, 0.012, 8); b.beam(K.dark, [x, 0.22, z], [x, 0.3 + s * 0.05, z], 0.012); b.cyl(K.red, x, 0.3 + s * 0.05, z, 0.022, 0.016, 6); } b.beam(K.black, [0.44, 0.03, 0.05], [0.33, 0.05, 0.03], 0.02);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) b.box(0x8a909c, 0.36 + j * 0.06 + i * 0.03, i * 0.03, 0.33, 0.05, 0.028, 0.11, { tx: 0.8 });
      b.blob(r2, -0.05, 0.02, 0.36, 0.09, 0.07, 0.07, 0.25); b.blob(r1, 0.04, 0.01, 0.4, 0.06, 0.045, 0.05, 0.25); b.basket(-0.2, 0.33, r2, 1.3); b.basket(-0.3, 0.27, 0x9aa0ac, 1.1);
      for (const x of [-0.45, -0.38]) b.beam(K.wood, [x, 0, 0.26], [x, 0.2, 0.06], 0.012); for (let i = 1; i < 6; i++) b.beam(K.wood, [-0.45, i * 0.034, 0.26 - i * 0.034], [-0.38, i * 0.034, 0.26 - i * 0.034], 0.009);
      if (age === 3) b.lathe(K.glow, 0.22, 0.4, -0.02, [[0.09, 0], [0.088, 0.012]], 10);
      break; }

    // Spice garden: tall pepper vines on poles, round nutmeg trees, and mats of bright drying spice
    case 'rempah': {
      b.pad(0x8d7a48, 0, 0.02, 0.6, 0.52);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
        const x = -0.47 + i * 0.135 + (j % 2) * 0.05, z = -0.38 + j * 0.155, h = b.rr(0.25, 0.32); b.cyl(K.wood, x, 0, z, 0.01, h + 0.045, 5);
        for (let k = 0; k < 4; k++) b.blob(k % 2 ? 0x4c9040 : 0x3d7c36, x, 0.035 + k * h / 4, z, 0.046 - k * 0.005, 0.05, 0.046 - k * 0.005, 0.22);
        for (let k = 0; k < 4; k++) { const a = b.rnd() * 6.28; b.blob(k % 2 ? 0xd8402c : 0xf0a030, x + Math.cos(a) * 0.045, b.rr(0.05, h * 0.85), z + Math.sin(a) * 0.045, 0.012, 0.02, 0.012, 0); }
      }
      for (const [x, z, r] of [[0.38, -0.32, 0.115], [0.5, -0.12, 0.085]]) { b.cyl(0x8a6844, x, 0, z, 0.018, 0.15, 5); b.blob(0x3f7e3c, x, 0.22, z, r, r * 0.95, r, 0.16); b.blob(0x57984a, x - 0.02, 0.28, z + 0.02, r * 0.7, r * 0.6, r * 0.7, 0.2); for (let k = 0; k < 6; k++) { const a = k * 1.05; b.blob(0xf4c860, x + Math.cos(a) * r * 0.92, 0.2 + (k % 3) * 0.04, z + Math.sin(a) * r * 0.92, 0.016, 0.018, 0.016, 0); } }
      const sp = [0xd03a22, 0xf0ac22, 0x6a3c24, 0xe8d8a8, 0x9a4a28, 0x4a7a34]; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -0.4 + i * 0.175, z = 0.2 + j * 0.145; b.box(K.bamboo, x, 0.03, z, 0.16, 0.01, 0.125, { rx: 0.12 }); b.box(sp[i + j * 3], x, 0.04, z, 0.135, 0.01, 0.1, { rx: 0.12 }); for (const s of [-1, 1]) b.box(K.dark, x + s * 0.07, 0, z - 0.05, 0.01, 0.04, 0.01); }
      hut(0.32, 0.22, 0.24, 0.18, -0.2, { f: 0.05, sh: 0xd0482c, c: K.bamboo }); b.sack(0.13, 0.42, 0, 0xd8c8a0); b.sack(0.2, 0.44); b.sack(0.165, 0.43, 0.045, 0xe0b060); b.basket(0.34, 0.42, 0xd03a22, 1.1); b.basket(0.42, 0.4, 0xf0ac22, 1.1); if (age === 3) for (const x of [-0.5, 0.06]) b.box(K.glow, x, 0, 0.12, 0.012, 0.08, 0.012);
      break; }

    // Market: bright cloth stalls packed round one tall royal umbrella
    case 'pasar': {
      b.pad(stone ? 0xb8ad98 : 0xbfa270, 0, 0, 0.6, 0.53);
      const cl = [[0xd23c34, 0xf4e6cc], [0x2f8fb8, 0xf4e6cc], [0xf0b42c, 0xd85a2c], [0x3d9c62, 0xf4e6cc], [0x8c4a9c, 0xf2c84a], [0xe07030, 0xf4e6cc]], fr = [0xf0902a, 0xc8d040, 0xd83a2c, 0xf4d03a, 0x8a4a9a, 0x6ab04a];
      for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + 0.52; b.at(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.355, PI / 2 - a, () => {
        const w = 0.27, d = 0.17, h = 0.19 + (i % 2) * 0.035; b.posts([[-w / 2, d / 2], [w / 2, d / 2]], 0, h, K.wood, 0.016); b.posts([[-w / 2, -d / 2], [w / 2, -d / 2]], 0, h + 0.07, K.wood, 0.016);
        if (age === 3 && i % 2) b.shed({ x: 0, y: h, z: 0.01, w: w * 1.15, d: d * 1.35, h: 0.075, mat: 'solar' });
        else if (i % 3 === 2) b.shed({ x: 0, y: h, z: 0.01, w: w * 1.15, d: d * 1.35, h: 0.075, mat: common });
        else for (let k = 0; k < 6; k++) { const x0 = (k / 6 - 0.5) * w * 1.15, x1 = ((k + 1) / 6 - 0.5) * w * 1.15, c = cl[i][k % 2]; b.quad(V(x0, h - 0.005, d * 0.72), V(x1, h - 0.005, d * 0.72), V(x1, h + 0.08, -d * 0.58), V(x0, h + 0.08, -d * 0.58), c, 1.02, 0.95); b.tri(V(x0, h - 0.005, d * 0.72), V(x1, h - 0.005, d * 0.72), V((x0 + x1) / 2, h - 0.04, d * 0.73), c, 0.9); }
        b.box(K.plank, 0, 0.055, 0.03, w * 0.92, 0.016, d * 0.7); b.box(K.dark, 0, 0, 0.03, w * 0.86, 0.055, d * 0.6);
        if (i === 1) for (let k = 0; k < 4; k++) b.tube([0xd23c34, 0x2f8fb8, 0xf0b42c, 0x3d9c62][k], [-0.09 + k * 0.06, 0.09, -0.02], [-0.09 + k * 0.06, 0.09, 0.085], 0.022, 0.022, 7);
        else if (i === 4) for (let k = 0; k < 3; k++) b.jar(-0.08 + k * 0.08, 0.03, 0.95, k % 2 ? 0x3a78a8 : 0xe8e4dc, 0.07);
        else for (let k = 0; k < 3; k++) b.basket(-0.08 + k * 0.08, 0.035, fr[(i + k) % 6], 1, 0.07);
      }); }
      b.cyl(K.dark, 0, 0, 0, 0.014, 0.52, 6); for (const [y, r] of [[0.36, 0.2], [0.46, 0.12]]) { b.lathe(K.yellow, 0, y, 0, [[r, 0], [r * 0.55, 0.045], [0.004, 0.075]], 12); b.lathe(K.red, 0, y - 0.022, 0, [[r, 0], [r, 0.022]], 12); } b.cone(K.gold, 0, 0.53, 0, 0.016, 0.06, 6); b.cyl(stone ? K.stone : K.wood, 0, 0, 0, 0.1, 0.04, 8);
      b.sack(0.06, 0.13); b.sack(-0.06, 0.12, 0, 0xc8a878); b.crate(0.12, 0, -0.06, 0.06, 0.4); b.jar(-0.13, 0.0, 1);
      break; }

    // Fortified town: six-sided palisade that matches the hex, gate, corner lookouts, chief's hall inside
    case 'kota': {
      b.pad(K.earth, 0, 0, 0.6, 0.6, 0.014, 12, 0.02); const R = 0.61, P = i => [Math.sin(i * PI / 3) * R, Math.cos(i * PI / 3) * R], h = 0.15;
      for (let i = 0; i < 6; i++) {
        const p = P(i - 0.5), q = P(i + 0.5), L = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        if (i === 0) { b.stakes(L(0.03), L(0.3), h, 0.021, logc); b.stakes(L(0.7), L(0.97), h, 0.021, logc); continue; }
        b.stakes(L(0.04), L(0.96), h, 0.021, logc); const n = [(p[0] + q[0]) / 2 / R, (p[1] + q[1]) / 2 / R], u = L(0.05), v = L(0.95); b.beam(K.dark, [u[0] + n[0] * 0.03, 0.1, u[1] + n[1] * 0.03], [v[0] + n[0] * 0.03, 0.1, v[1] + n[1] * 0.03], 0.014);
      }
      for (const i of [1.5, 4.5]) { const [x, z] = P(i); b.at(x * 0.93, 0, z * 0.93, 0, () => { b.posts([[-0.055, -0.055], [0.055, -0.055], [-0.055, 0.055], [0.055, 0.055]], 0, 0.36, st, 0.022); b.box(K.plank, 0, 0.24, 0, 0.17, 0.016, 0.17); b.box(K.wood, 0, 0.256, 0.078, 0.17, 0.045, 0.012); for (const s of [-1, 1]) b.box(K.wood, s * 0.078, 0.256, 0, 0.012, 0.045, 0.17); roof(0, 0.355, 0, 0.22, 0.24, 0.13, { horn: 0.045 }); }); }
      for (const s of [-1, 1]) { b.cyl(st, s * 0.13, 0, 0.53, 0.032, 0.25, 7); b.box(K.wood, s * 0.115, 0.01, 0.47, 0.012, 0.18, 0.1, { ry: s * 0.35 }); b.pennant(s * 0.13, 0.25, 0.53, 0.2); if (stone) b.cannon(s * 0.24, 0.42, 0); }
      b.beam(K.dark, [-0.18, 0.225, 0.53], [0.18, 0.225, 0.53], 0.028); roof(0, 0.25, 0.53, 0.36, 0.15, 0.085, { horn: 0.04 });
      const f = 0.09; b.stilts(-0.02, -0.08, 0.5, 0.24, f, 5, 2, st, stone); b.room(-0.02, f + 0.02, -0.08, 0.54, 0.14, 0.26, { front: 4, back: 4, c: 0xa8683c, shutter: K.yellow, trim, band: trim }); roof(-0.02, f + 0.16, -0.08, 0.62, 0.42, 0.17, { mat: royal, horn: 0 });
      b.box(K.red, -0.02, f + 0.27, -0.08, 0.4, 0.05, 0.12, { s1: 0.7 }); roof(-0.02, f + 0.32, -0.08, 0.48, 0.23, 0.16, { mat: royal, horn: 0.075 });
      b.box(K.dark, -0.02, f, 0.13, 0.17, 0.02, 0.15); b.posts([[-0.09, 0.19], [0.05, 0.19]], 0, 0.24, st); roof(-0.02, f + 0.15, 0.09, 0.24, 0.24, 0.15, { ry: -PI / 2, mat: royal, horn: 0.05 }); b.stairs(-0.02, f + 0.01, 0.205, 0.11, 4, 0.028);
      hut(-0.33, 0.2, 0.16, 0.14, 0.5, { f: 0.03, h: 0.09, rh: 0.12 }); hut(0.33, 0.2, 0.16, 0.14, -0.5, { f: 0.03, h: 0.09, rh: 0.12, sh: K.blue }); b.jar(0.18, 0.32);
      break; }

    // Hall of learning: open pavilion full of manuscripts, bronze armillary sphere, lotus pond
    case 'balai': {
      b.pad(0x86a452, 0, 0, 0.58, 0.52); const f = 0.07; b.box(stone ? K.stone : K.rock, -0.06, 0, -0.12, 0.76, 0.03, 0.44); b.stilts(-0.06, -0.12, 0.66, 0.34, f, 6, 3, st, stone); b.box(K.plank, -0.06, f, -0.12, 0.72, 0.024, 0.4); b.box(trim, -0.06, f + 0.004, -0.12, 0.732, 0.012, 0.412);
      const ps = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) ps.push([-0.06 + (i / 5 - 0.5) * 0.66, -0.12 + s * 0.17]); b.posts(ps, f + 0.02, 0.2, 0x7a3a26, 0.024); for (const [x, z] of ps) b.box(trim, x, f + 0.185, z, 0.045, 0.02, 0.045);
      b.box(0xa8683c, -0.06, f + 0.02, -0.27, 0.62, 0.17, 0.02); for (let i = 0; i < 4; i++) { b.box(K.dark, -0.3 + i * 0.16, f + 0.02, -0.24, 0.13, 0.15, 0.045); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) b.box([0xf0e4c0, 0xc8402c, 0xe8c050, 0x3a7a8a][(k + r + i) % 4], -0.345 + i * 0.16 + k * 0.03, f + 0.032 + r * 0.047, -0.214, 0.022, 0.034, 0.012); }
      for (let i = 0; i < 3; i++) { const x = -0.27 + i * 0.21; b.box(K.wood, x, f + 0.024, -0.02, 0.12, 0.03, 0.06); b.box(0xf6ecd0, x, f + 0.055, -0.02, 0.08, 0.005, 0.04, { ry: 0.2 }); b.tube(0xf6ecd0, [x - 0.045, f + 0.062, -0.04], [x - 0.045, f + 0.062, 0.0], 0.008, 0.008, 5); }
      roof(-0.06, f + 0.22, -0.12, 0.84, 0.54, 0.2, { mat: royal, horn: 0 }); b.box(0x8a4a2c, -0.06, f + 0.345, -0.12, 0.34, 0.07, 0.17, { s1: 0.7 }); for (let i = 0; i < 5; i++) b.box(K.yellow, -0.18 + i * 0.06, f + 0.36, -0.032, 0.032, 0.04, 0.006); roof(-0.06, f + 0.415, -0.12, 0.44, 0.28, 0.15, { mat: royal, horn: 0.075 });
      b.stairs(-0.06, f + 0.01, 0.085, 0.16, 4, 0.03, stone ? K.stone : K.wood);
      b.at(0.37, 0, 0.26, 0, () => {
        b.lathe(K.stone, 0, 0, 0, [[0.1, 0], [0.1, 0.025], [0.05, 0.03], [0.035, 0.09], [0.06, 0.1], [0.001, 0.1]], 8);
        const ring = (rx, rz, r = 0.115) => { const n = 16, q = t => { const x = Math.cos(t) * r, y = Math.sin(t) * r * Math.cos(rx), z = Math.sin(t) * r * Math.sin(rx); return [x * Math.cos(rz) - y * Math.sin(rz), 0.215 + x * Math.sin(rz) + y * Math.cos(rz), z]; }; for (let i = 0; i < n; i++) b.beam(age === 3 ? K.glow : 0xd8963a, q(i / n * 2 * PI), q((i + 1) / n * 2 * PI), 0.012); };
        ring(0, 0); ring(PI / 2, 0.4); ring(PI / 3, -0.5, 0.1); ring(1.2, 1.2, 0.09); b.tube(K.gold, [-0.05, 0.1, 0.0], [0.05, 0.33, 0], 0.005, 0.005, 4); b.blob(0x3a78a8, 0, 0.215, 0, 0.032, 0.032, 0.032, 0);
      });
      b.pad(K.stone, -0.36, 0.29, 0.16, 0.12, 0.022, 10, 0.03); b.pad(K.water, -0.36, 0.29, 0.13, 0.095, 0.028, 10, 0.03); for (const [x, z, c] of [[-0.41, 0.27, 0xf08ab0], [-0.32, 0.32, 0xfad0e0], [-0.35, 0.25, 0xf08ab0]]) { b.cyl(0x4c9040, x, 0.028, z, 0.026, 0.004, 7); b.cone(c, x, 0.032, z, 0.014, 0.024, 6); }
      b.bush(0.14, 0.36, 0.045); b.bush(-0.14, 0.38, 0.04, 0xe0607a); b.palm(0.48, -0.16, 0.46, 0.05);
      break; }

    // Barracks: long red-shuttered longhouse with shields on the wall, sparring yard, big war drum
    case 'berek': {
      b.pad(0xb8935c, 0, 0.02, 0.6, 0.52); const f = 0.07; b.stilts(0, -0.22, 0.84, 0.22, f, 8, 2, st, stone); b.room(0, f + 0.02, -0.22, 0.9, 0.14, 0.25, { front: 0, back: 7, side: 1, c: 0x8e5a36, shutter: K.red, trim, door: 0 }); roof(0, f + 0.16, -0.22, 1.0, 0.42, 0.2, { horn: 0.08 });
      for (let i = 0; i < 8; i++) { const x = -0.385 + i * 0.11; if (Math.abs(x) > 0.07) b.shield(x, f + 0.095, -0.09, 0.038, i % 2 ? K.red : K.yellow); } b.stairs(0, f + 0.01, -0.09, 0.1, 4, 0.026);
      roof(0, f + 0.14, -0.1, 0.24, 0.2, 0.16, { ry: -PI / 2, horn: 0.06, gable: K.red });
      for (const s of [-1, 1]) { b.fence([[s * 0.52, 0.02], [s * 0.5, 0.36], [s * 0.26, 0.47]], 0.075, logc); b.pennant(s * 0.17, 0, 0.0, 0.36, K.red); }
      for (const [x, z, a] of [[-0.36, 0.16, 0.3], [-0.24, 0.3, -0.2], [-0.4, 0.31, 0]]) b.at(x, 0, z, a, () => { b.cyl(K.wood, 0, 0, 0, 0.012, 0.18, 5); b.beam(K.wood, [-0.06, 0.125, 0], [0.06, 0.125, 0], 0.014); b.lathe(0xd8b868, 0, 0.06, 0, [[0.022, 0], [0.036, 0.04], [0.026, 0.09]], 7); b.blob(0xd8b868, 0, 0.18, 0, 0.026); b.shield(0.055, 0.12, 0.012, 0.026); });
      b.at(0.36, 0, 0.12, -0.35, () => { for (const s of [-1, 1]) for (const q of [-1, 1]) b.beam(K.dark, [s * 0.09, 0, q * 0.04], [s * 0.05, 0.13, 0], 0.02); b.tube(K.red, [0, 0.15, -0.075], [0, 0.15, 0.075], 0.082, 0.082, 12, 0xf0e2c0); for (const z of [-0.076, 0.066]) b.tube(K.gold, [0, 0.15, z], [0, 0.15, z + 0.01], 0.086, 0.086, 12, 0xf0e2c0); });
      b.posts([[0.16, 0.36], [0.38, 0.36]], 0, 0.11, K.dark, 0.016); b.beam(K.dark, [0.16, 0.1, 0.36], [0.38, 0.1, 0.36], 0.014); for (let i = 0; i < 6; i++) b.spear(0.18 + i * 0.036, 0, 0.375, 0.22, 0.03); if (stone) b.cannon(0.02, 0.4, 0, 1.2); if (age === 3) b.box(K.glow, 0, f + 0.15, -0.088, 0.9, 0.008, 0.008);
      break; }

    // Archery range: raised shooting deck with a giant bow on the roof, lane of three painted targets
    case 'panah': {
      b.pad(0x90a854, 0, 0.02, 0.6, 0.5); b.box(0xc8ab74, 0.08, 0.004, 0.17, 0.92, 0.014, 0.33);
      const f = 0.08; b.stilts(-0.32, -0.08, 0.26, 0.36, f, 3, 3, st, stone); b.box(K.plank, -0.32, f, -0.08, 0.32, 0.022, 0.44);
      b.at(-0.32, f + 0.02, -0.08, 0, () => { b.posts([[-0.13, -0.18], [0.13, -0.18], [-0.13, 0.18], [0.13, 0.18]], 0, 0.18, st); b.rail([0.15, -0.2], [0.15, 0.2], 0, 0.05, 5); b.box(K.pale, -0.14, 0, 0, 0.016, 0.13, 0.36); for (let i = 0; i < 4; i++) { const z = -0.13 + i * 0.085; b.tube(K.dark, [-0.125, 0.02, z], [-0.115, 0.08, z], 0.016, 0.019, 6); for (let k = 0; k < 3; k++) b.box([K.red, K.white, K.yellow][k], -0.118 + k * 0.007, 0.08, z + (k - 1) * 0.009, 0.005, 0.035, 0.005); } });
      roof(-0.32, f + 0.2, -0.08, 0.5, 0.42, 0.18, { ry: -PI / 2, horn: 0 });
      b.at(-0.32, f + 0.37, 0.16, 0, () => { const q = t => [Math.sin(t) * 0.17, Math.cos(t) * 0.12 + (Math.abs(t) > 1.2 ? 0.02 : 0), 0.02], n = 10; for (let i = 0; i < n; i++) b.tube(i % 9 === 0 ? K.gold : K.red, q(-1.5 + i * 0.3), q(-1.5 + (i + 1) * 0.3), 0.012, 0.012, 5); b.tube(K.white, q(-1.5), q(1.5), 0.004, 0.004, 4); b.tube(K.wood, [0, -0.09, 0.025], [0, 0.2, 0.025], 0.007, 0.007, 4); b.tube(K.metal, [0, 0.2, 0.025], [0, 0.25, 0.025], 0.018, 0, 4); });
      for (const [x, z, s] of [[0.46, 0.05, 1], [0.49, 0.2, 1.15], [0.43, 0.34, 1]]) b.at(x, 0, z, -0.8, () => { for (const q of [-1, 1]) b.beam(K.wood, [q * 0.06, 0, -0.02], [q * 0.02, 0.24, -0.02], 0.014); b.beam(K.wood, [0, 0, -0.1], [0, 0.19, -0.02], 0.014); [[0.085, 0xf0e4c4], [0.064, K.red], [0.043, 0xf0e4c4], [0.022, K.yellow]].forEach(([r, c], i) => b.tube(c, [0, 0.14, -0.012], [0, 0.14, 0.012 + i * 0.004], r, r, 12)); for (let i = 0; i < 3; i++) { const u = b.rr(-0.04, 0.04), v = 0.14 + b.rr(-0.04, 0.04); b.tube(K.dark, [u, v, 0.01], [u + 0.01, v + 0.02, 0.09], 0.004, 0.004, 4); } }, s);
      b.lathe(0xe0c470, 0.3, 0, -0.3, [[0.1, 0], [0.1, 0.06], [0.05, 0.14], [0.001, 0.16]], 8); b.lathe(0xd0b05c, 0.45, 0, -0.24, [[0.07, 0], [0.07, 0.05], [0.03, 0.1], [0.001, 0.115]], 8);
      b.at(0.06, 0, -0.32, 0, () => { b.posts([[-0.09, 0], [0.09, 0]], 0, 0.15, K.dark, 0.016); b.beam(K.dark, [-0.09, 0.14, 0], [0.09, 0.14, 0], 0.012); for (let i = 0; i < 4; i++) { const x = -0.066 + i * 0.044; b.tube(K.wood, [x, 0.02, 0.01], [x + 0.02, 0.085, 0.022], 0.006, 0.006, 4); b.tube(K.wood, [x + 0.02, 0.085, 0.022], [x, 0.15, 0.01], 0.006, 0.006, 4); } }); b.pennant(0.54, 0, 0.42, 0.3); b.pennant(0.54, 0, -0.06, 0.3); b.bush(-0.5, 0.26, 0.05);
      break; }

    // Stable: open stalls with horses looking out, big thatched roof, fenced paddock
    case 'kandang': {
      b.pad(0xa88a54, 0, 0.02, 0.6, 0.52); b.box(0x8f5f38, 0, 0, -0.34, 0.86, 0.19, 0.02); for (let i = 0; i < 6; i++) { const x = -0.43 + i * 0.172; b.box(st, x, 0, -0.13, 0.03, 0.19, 0.03); b.box(0x8f5f38, x, 0, -0.24, 0.016, 0.14, 0.2); if (i < 5) { b.box(K.plank, x + 0.086, 0, -0.13, 0.135, 0.08, 0.014); b.beam(K.dark, [x + 0.03, 0.012, -0.12], [x + 0.142, 0.07, -0.12], 0.011); } }
      const hc = [0x7a4a2a, 0x2e2622, 0xd8d0c4, 0x9a6238]; [0, 1, 3, 4].forEach((s, i) => b.horse(-0.344 + s * 0.172, -0.21, 0.1 - i * 0.07, hc[i], 1.05)); b.blob(0xe0c460, 0.0, 0.05, -0.24, 0.06, 0.06, 0.06);
      roof(0, 0.19, -0.23, 0.98, 0.42, 0.21, { horn: 0.07 }); roof(0, 0.26, -0.13, 0.22, 0.2, 0.13, { ry: -PI / 2, horn: 0.05 });
      b.fence([[-0.52, -0.08], [-0.5, 0.3], [-0.24, 0.45], [0.2, 0.45]], 0.1, logc); b.fence([[0.5, 0.3], [0.52, -0.08]], 0.1, logc); b.horse(-0.22, 0.2, 1.9, 0x8a5230, 1.15); b.horse(0.03, 0.29, 2.6, 0xe0d8cc, 1.1);
      b.box(K.wood, 0.36, 0, 0.05, 0.2, 0.05, 0.075, { tx: 1.1, tz: 1.2 }); b.box(K.water, 0.36, 0.045, 0.05, 0.19, 0.008, 0.065); b.lathe(0xe0c460, 0.4, 0, 0.28, [[0.09, 0], [0.095, 0.05], [0.055, 0.13], [0.001, 0.17]], 9); b.cyl(K.wood, 0.4, 0.16, 0.28, 0.006, 0.05, 4);
      b.box(0xd8bc58, 0.24, 0, 0.36, 0.1, 0.055, 0.065, { ry: 0.4 }); b.box(0xd8bc58, 0.27, 0.055, 0.35, 0.095, 0.05, 0.06, { ry: 0.1 }); b.palm(-0.55, -0.2, 0.42, -0.04); if (age === 3) b.box(K.glow, 0, 0.185, -0.11, 0.86, 0.008, 0.01);
      break; }

    // Blacksmith: glowing forge, twin bamboo bellows, and a giant wavy keris standing as the sign
    case 'pandai': {
      b.pad(0x857766, 0, 0.02, 0.58, 0.5); open(-0.12, -0.12, 0.54, 0.34, 0.2, 0.2); b.box(0x8a5a38, -0.12, 0, -0.3, 0.52, 0.17, 0.016);
      b.box(K.stone, -0.2, 0, -0.16, 0.2, 0.09, 0.17); b.box(K.black, -0.2, 0.088, -0.16, 0.17, 0.01, 0.14); for (let i = 0; i < 9; i++) b.blob(i % 3 ? K.fire : 0xffd040, -0.2 + b.rr(-0.06, 0.06), 0.1, -0.16 + b.rr(-0.05, 0.05), 0.022, 0.018, 0.022, 0.3);
      b.box(K.stone, -0.2, 0, -0.33, 0.13, 0.58, 0.1, { tx: 0.7, tz: 0.8 }); b.box(0x7d756a, -0.2, 0.58, -0.33, 0.12, 0.03, 0.11); b.box(K.fire, -0.2, 0.605, -0.33, 0.06, 0.01, 0.05);
      for (const s of [0, 1]) { const x = s * 0.085, z = -0.2; b.cyl(K.bamboo, x, 0, z, 0.034, 0.2, 8); for (const y of [0.05, 0.12, 0.18]) b.cyl(K.wood, x, y, z, 0.037, 0.01, 8); b.beam(K.dark, [x, 0.2, z], [x, 0.25 - s * 0.03, z], 0.01); }
      b.cyl(K.wood, 0.06, 0, 0.18, 0.055, 0.06, 8, 0.05, K.pale); b.box(0x50555e, 0.06, 0.06, 0.18, 0.06, 0.03, 0.05, { tx: 1.5 }); b.box(0x6a707a, 0.06, 0.09, 0.18, 0.13, 0.028, 0.055); b.tube(0x6a707a, [0.12, 0.104, 0.18], [0.175, 0.108, 0.18], 0.02, 0.002, 5); b.box(K.fire, 0.05, 0.118, 0.18, 0.07, 0.008, 0.014, { ry: 0.3 }); b.beam(K.wood, [0.0, 0.13, 0.22], [0.07, 0.15, 0.25], 0.01); b.box(0x50555e, 0.0, 0.118, 0.22, 0.03, 0.026, 0.026);
      b.at(0.39, 0, 0.1, -0.25, () => {
        b.lathe(K.stone, 0, 0, 0, [[0.115, 0], [0.11, 0.035], [0.08, 0.04], [0.07, 0.075], [0.001, 0.075]], 8);
        const n = 14, x = t => Math.sin(t * 15) * 0.017 * (1 - t * 0.6), w = t => 0.036 * (1 - t * 0.85) + 0.002, y = t => 0.6 - t * 0.51;
        for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; for (const s of [-1, 1]) for (const q of [-1, 1]) b.quad(V(x(t0) + s * w(t0), y(t0), 0), V(x(t0), y(t0), q * 0.012), V(x(t1), y(t1), q * 0.012), V(x(t1) + s * w(t1), y(t1), 0), age === 3 ? 0x9ff4ff : 0xc4cad4, s * q > 0 ? 1.08 : 0.85); }
        b.box(K.gold, 0.01, 0.595, 0, 0.13, 0.022, 0.03, { rz: 0.16 }); b.cyl(K.gold, 0, 0.61, 0, 0.022, 0.018, 7); b.tube(K.dark, [0, 0.62, 0], [0.012, 0.69, 0], 0.015, 0.018, 6); b.tube(K.dark, [0.012, 0.69, 0], [0.052, 0.725, 0], 0.02, 0.013, 6);
      });
      b.at(-0.36, 0, 0.26, 0.35, () => { for (const s of [-1, 1]) b.beam(K.dark, [s * 0.1, 0, 0], [s * 0.1, 0.17, -0.04], 0.016); for (const y of [0.06, 0.15]) b.beam(K.dark, [-0.1, y, -y * 0.2], [0.1, y, -y * 0.2], 0.012); for (let i = 0; i < 5; i++) { const x = -0.076 + i * 0.038; b.box(K.metal, x, 0.05, 0, 0.012, 0.13, 0.006, { rx: -0.2 }); b.box(i % 2 ? K.gold : K.dark, x, 0.02, 0.006, 0.018, 0.035, 0.012, { rx: -0.2 }); } });
      b.lathe(K.wood, -0.12, 0, 0.2, [[0.05, 0], [0.058, 0.07], [0.05, 0.07], [0.05, 0.056]], 9); b.cyl(K.water, -0.12, 0.05, 0.2, 0.05, 0.012, 9); for (let i = 0; i < 9; i++) b.blob(K.black, 0.26 + b.rr(-0.06, 0.06), b.rr(0.01, 0.05), -0.26 + b.rr(-0.05, 0.05), 0.036, 0.032, 0.036, 0.3); if (stone) b.cannon(-0.02, 0.38, 1.2, 1.25);
      break; }

    // Dock: long warehouse, timber crane with a hanging crate, and a ship's ribs rising on the slipway
    case 'pelabuhan': {
      b.pad(0xcdb482, -0.14, 0, 0.46, 0.54); const f = 0.07; b.stilts(-0.28, -0.14, 0.3, 0.46, f, 3, 5, st, stone); b.room(-0.28, f + 0.02, -0.14, 0.34, 0.16, 0.52, { front: 2, back: 2, side: 4, c: 0x9a6238, shutter: K.blue, trim }); roof(-0.28, f + 0.18, -0.14, 0.64, 0.5, 0.22, { ry: PI / 2, horn: 0.08 });
      for (let i = 0; i < 15; i++) b.box(i % 3 ? K.plank : K.pale, -0.06 + i * 0.066, 0.05, -0.2, 0.06, 0.018, 0.36 + (i % 2) * 0.014); for (let i = 0; i < 5; i++) for (const s of [-1, 0, 1]) b.box(K.dark, 0.02 + i * 0.2, -0.22, -0.2 + s * 0.165, 0.026, 0.33, 0.026);
      b.at(0.36, 0.068, -0.24, -0.35, () => {
        b.box(K.dark, 0, 0, 0, 0.14, 0.03, 0.14); b.box(K.wood, 0, 0.03, 0, 0.035, 0.46, 0.035); b.beam(K.wood, [-0.13, 0.36, 0], [0.33, 0.6, 0], 0.026); b.beam(K.wood, [0, 0.24, 0], [0.17, 0.5, 0], 0.018); b.box(K.stone, -0.14, 0.3, 0, 0.07, 0.065, 0.07); b.tube(K.pale, [0.32, 0.595, 0], [0.32, 0.29, 0], 0.005, 0.005, 4); b.crate(0.32, 0.21, 0, 0.09); for (const s of [-1, 1]) for (const q of [-1, 1]) b.beam(K.pale, [0.32 + s * 0.04, 0.288, q * 0.04], [0.32, 0.34, 0], 0.004);
        b.at(0, 0.14, 0, 0, () => wheel(0.07, 0.03, K.wood, 8, 0.01));
      });
      b.crate(0.1, 0.068, -0.3, 0.08, 0.2); b.crate(0.18, 0.068, -0.26, 0.07, 0.5); b.crate(0.13, 0.136, -0.28, 0.066, 0.1); b.sack(0.62, -0.1, 0.066); b.sack(0.69, -0.11, 0.066, 0xc8a878); for (let i = 0; i < 3; i++) b.jar(0.76 + i * 0.065, -0.3, 1.1, i % 2 ? 0x3a78a8 : K.clay, 0.068);
      b.at(0.42, 0, 0.28, PI / 2, () => {
        const L = 0.84; for (const s of [-1, 1]) { b.beam(K.dark, [s * 0.075, 0.006, -L * 0.5], [s * 0.075, -0.03, L * 0.5], 0.026); for (const z of [0.3, 0.42]) b.box(K.dark, s * 0.075, -0.2, z, 0.024, 0.18, 0.024); } b.beam(K.dark, [0, 0.03, -L * 0.42], [0, 0.03, L * 0.42], 0.032); b.beam(K.dark, [0, 0.03, L * 0.42], [0, 0.27, L * 0.56], 0.028); b.beam(K.dark, [0, 0.03, -L * 0.42], [0, 0.24, -L * 0.5], 0.028);
        const n = 11, W = u => 0.155 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.6), 0.6), pt = (u, t, s, o = 1) => [s * W(u) * Math.pow(Math.max(0, t), 0.55) * o, 0.035 + t * (0.165 + 0.06 * u * u), u * L * 0.5];
        for (let i = 0; i < n; i++) { const u = (i / (n - 1) * 2 - 1) * 0.9; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.beam(K.pale, pt(u, k / 3, s), pt(u, (k + 1) / 3, s), 0.014); if (i % 3 === 0) b.beam(K.wood, pt(u, 0.92, -1), pt(u, 0.92, 1), 0.012); }
        for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { if (r > 1 && i > 4 - r) continue; const u0 = i / 9 * 1.9 - 0.95, u1 = (i + 1) / 9 * 1.9 - 0.95, P = (u, t) => V(...pt(u, t, s, 1.05)); b.quad(P(u0, r / 5 + 0.02), P(u1, r / 5 + 0.02), P(u1, (r + 1) / 5), P(u0, (r + 1) / 5), r % 2 ? 0xa86c3c : 0x96602f, b.rr(0.92, 1), b.rr(1, 1.06)); }
        for (const z of [-0.26, 0]) for (const s of [-1, 1]) b.beam(K.wood, [s * 0.24, 0, z], [s * 0.14, 0.13, z], 0.014);
      });
      b.pennant(0.88, 0.068, -0.06, 0.3); b.palm(-0.52, 0.34, 0.5, -0.03); if (stone) b.cannon(0.86, -0.18, PI / 2, 1.1, 0.068); for (let i = 0; i < 3; i++) b.box(K.pale, -0.2, i * 0.018, 0.36, 0.3, 0.016, 0.1);
      break; }

    // Watchtower: tall tapering lattice, lookout with gong, ring of stakes
    case 'menara': {
      b.pad(K.earth, 0, 0, 0.4, 0.36); const H = 0.78, B = 0.19, T = 0.105, leg = (sx, sz, y) => { const f = B + (T - B) * y / H; return [sx * f, y, sz * f]; };
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.tube(stone ? K.stone : K.wood, leg(sx, sz, 0), leg(sx, sz, H), 0.022, 0.018, 6); b.box(K.rock, sx * B, 0, sz * B, 0.075, 0.03, 0.075); }
      for (let k = 0; k < 3; k++) { const y0 = k * 0.25 + 0.03, y1 = y0 + 0.23; for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) { b.beam(K.dark, leg(p[0], p[1], y0), leg(q[0], q[1], y1), 0.012); b.beam(K.dark, leg(q[0], q[1], y0), leg(p[0], p[1], y1), 0.012); b.beam(K.wood, leg(p[0], p[1], y1), leg(q[0], q[1], y1), 0.016); } }
      if (stone) b.box(K.stone, 0, 0, 0, 0.36, 0.24, 0.36, { tx: 0.86, tz: 0.86 }); for (const s of [-1, 1]) b.beam(K.pale, [s * 0.03, 0, 0.23], [s * 0.03, H, 0.125], 0.011); for (let i = 1; i < 14; i++) b.beam(K.pale, [-0.03, i * 0.055, 0.23 - i * 0.0075], [0.03, i * 0.055, 0.23 - i * 0.0075], 0.008);
      b.box(K.plank, 0, H, 0, 0.36, 0.022, 0.36); for (const s of [-1, 1]) { b.box(K.wood, 0, H + 0.02, s * 0.17, 0.35, 0.06, 0.014); b.box(K.wood, s * 0.17, H + 0.02, 0, 0.014, 0.06, 0.35); b.beam(trim, [-0.175, H + 0.085, s * 0.172], [0.175, H + 0.085, s * 0.172], 0.014); b.beam(trim, [s * 0.172, H + 0.085, -0.175], [s * 0.172, H + 0.085, 0.175], 0.014); }
      b.posts([[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]], H + 0.02, 0.19, st, 0.02); roof(0, H + 0.21, 0, 0.42, 0.44, 0.22, { horn: 0.09 }); b.tube(0xd8963a, [0.0, H + 0.13, 0.15], [0.0, H + 0.13, 0.165], 0.048, 0.044, 12); b.tube(K.gold, [0, H + 0.13, 0.165], [0, H + 0.13, 0.178], 0.014, 0.008, 6); b.beam(K.dark, [0, H + 0.21, 0.157], [0, H + 0.17, 0.157], 0.006); b.pennant(0, H + 0.42, 0, 0.2, K.yellow, 1.2);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + 0.35; if (Math.abs(a - PI / 2) < 0.5) continue; const x = Math.cos(a), z = Math.sin(a); b.tube(0xc89a60, [x * 0.33, 0, z * 0.3], [x * 0.43, 0.13, z * 0.39], 0.016, 0, 5); } if (stone) b.cannon(0, 0, 0.6, 0.9, H + 0.025); if (age === 3) b.box(K.glow, 0, H - 0.012, 0, 0.365, 0.01, 0.365);
      break; }

    // Town gate: twin log towers, roofed bridge between them, big studded doors standing open
    case 'pintu': {
      b.pad(0xc0a26c, 0, 0, 0.3, 0.52);
      for (const s of [-1, 1]) {
        b.at(s * 0.27, 0, 0, 0, () => { const w = 0.1; for (const q of [-1, 1]) { b.stakes([-w, q * w], [w, q * w], 0.34, 0.021, logc); b.stakes([q * w, -w + 0.03], [q * w, w - 0.03], 0.34, 0.021, logc); for (const y of [0.1, 0.25]) b.beam(K.dark, [-0.12, y, q * 0.124], [0.12, y, q * 0.124], 0.016); } b.box(K.plank, 0, 0.31, 0, 0.2, 0.016, 0.2); b.posts([[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]], 0.32, 0.15, st, 0.02); roof(0, 0.46, 0, 0.27, 0.32, 0.16, { horn: 0.065, ry: PI / 2 }); b.shield(0, 0.19, 0.13, 0.055, K.yellow); if (stone) b.cannon(0, 0.02, 0, 0.9, 0.32); });
        b.stakes([s * 0.4, 0], [s * 0.6, 0], 0.21, 0.024, logc); b.at(s * 0.16, 0, 0.12, s * 0.5, () => { b.box(0x7a4a2c, 0, 0, 0.06, 0.018, 0.25, 0.14); for (let i = 0; i < 3; i++) { b.box(K.black, 0, 0.04 + i * 0.08, 0.06, 0.024, 0.016, 0.14); for (let k = 0; k < 3; k++) b.box(K.gold, 0, 0.042 + i * 0.08, 0.015 + k * 0.045, 0.034, 0.012, 0.012); } });
        b.pennant(s * 0.27, 0.6, 0, 0.18);
      }
      b.box(K.dark, 0, 0.27, 0, 0.34, 0.03, 0.17); for (const s of [-1, 1]) b.box(0x9a5a34, 0, 0.3, s * 0.075, 0.33, 0.06, 0.014); for (let i = 0; i < 5; i++) b.box(K.gold, -0.12 + i * 0.06, 0.315, 0.083, 0.026, 0.028, 0.004); b.posts([[-0.12, 0.075], [0.12, 0.075], [-0.12, -0.075], [0.12, -0.075]], 0.3, 0.13, st, 0.016); roof(0, 0.43, 0, 0.36, 0.28, 0.17, { horn: 0, mat: royal }); if (age === 3) b.box(K.glow, 0, 0.262, 0.088, 0.32, 0.01, 0.006);
      break; }

    // Palisade post: round log bastion. Wall arms ('kubuarm') join it to the next wall hex
    case 'kubu': {
      b.pad(K.earth, 0, 0, 0.3, 0.3); const n = 10, r = 0.16; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = (i + 0.86) / n * 2 * PI; b.stakes([Math.cos(a) * r, Math.sin(a) * r], [Math.cos(c) * r, Math.sin(c) * r], 0.27, 0.023, logc); } for (const y of [0.09, 0.2]) b.lathe(K.dark, 0, y, 0, [[r + 0.026, 0], [r + 0.026, 0.02]], 12); b.cyl(K.plank, 0, 0.19, 0, r * 0.95, 0.016, 10);
      if (stone) b.cannon(0, 0, 0.4, 1, 0.205); else { b.spear(0.05, 0.2, 0.03, 0.24); b.spear(-0.06, 0.2, -0.02, 0.22); } b.pennant(0, 0.2, -0.06, 0.32); if (age === 3) b.lathe(K.glow, 0, 0.145, 0, [[r + 0.027, 0], [r + 0.027, 0.012]], 12);
      break; }
    case 'kubuarm': { // from the centre toward +x, to the hex edge
      b.stakes([0.19, 0], [0.59, 0], 0.21, 0.024, logc); for (const y of [0.07, 0.15]) b.beam(K.dark, [0.17, y, 0.03], [0.61, y, 0.03], 0.014); for (let i = 0; i < 4; i++) b.tube(0xc89a60, [0.24 + i * 0.1, 0, 0.05], [0.24 + i * 0.1, 0.09, 0.15], 0.013, 0, 5); for (let i = 0; i < 3; i++) b.beam(K.wood, [0.25 + i * 0.13, 0, -0.12], [0.25 + i * 0.13, 0.15, -0.02], 0.016); if (age === 3) b.box(K.glow, 0.4, 0.11, 0.036, 0.42, 0.01, 0.006);
      break; }

    // Wonder: palace of legend. Stone terrace, two long wings and a gilded tower room (mahligai) on top
    case 'wonder': {
      b.pad(0xb8a888, 0, 0, 0.72, 0.66, 0.02, 12, 0.02); b.box(K.stone, 0, 0, -0.03, 1.1, 0.07, 0.86, { tx: 0.97, tz: 0.97 }); b.box(0xd8cfbc, 0, 0.07, -0.03, 1.02, 0.04, 0.78, { tx: 0.98, tz: 0.98 }); for (let i = 0; i < 15; i++) b.box(K.gold, -0.49 + i * 0.07, 0.03, 0.402, 0.026, 0.026, 0.01);
      const y = 0.11, f = 0.07, gl = age === 3 ? 'solar' : 'gilt', ir = age === 2 ? 'tile' : age === 3 ? 'solar' : 'iron', G = { trim: K.gold };
      b.at(0, y, 0, 0, () => {
        b.stilts(0, -0.06, 0.92, 0.26, f, 11, 3, 0x7a3a26); b.room(0, f + 0.02, -0.06, 0.96, 0.15, 0.28, { front: 0, back: 9, side: 2, c: 0xa85a30, shutter: K.yellow, trim: K.gold, band: K.gold }); roof(0, f + 0.17, -0.06, 1.06, 0.46, 0.19, { mat: ir, horn: 0.07, ...G });
        for (const s of [-1, 1]) {
          b.stilts(s * 0.36, 0.02, 0.2, 0.62, f, 3, 7, 0x7a3a26); b.room(s * 0.36, f + 0.02, 0.02, 0.23, 0.17, 0.66, { front: 2, back: 2, side: 6, c: 0xa85a30, shutter: K.yellow, trim: K.gold, band: K.gold }); roof(s * 0.36, f + 0.19, 0.02, 0.76, 0.38, 0.2, { ry: -PI / 2, mat: ir, horn: 0, ...G });
          b.box(K.red, s * 0.36, f + 0.31, 0.02, 0.12, 0.06, 0.5, { s1: 0.7 }); for (let i = 0; i < 7; i++) b.box(K.gold, s * 0.422, f + 0.325, -0.19 + i * 0.07, 0.006, 0.034, 0.034); roof(s * 0.36, f + 0.37, 0.02, 0.58, 0.23, 0.17, { ry: -PI / 2, mat: gl, horn: 0.09, gable: K.red, ...G });
        }
        let yy = f + 0.27; b.box(0xa85a30, 0, f + 0.02, -0.04, 0.4, 0.27, 0.34);
        [[0.4, 0.34, 0.12], [0.3, 0.26, 0.11], [0.21, 0.18, 0.12]].forEach(([w, d, h], i) => {
          b.box(i % 2 ? K.red : 0xa85a30, 0, yy, -0.05, w, h, d, { s1: 0.7 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(K.gold, sx * w / 2, yy, -0.05 + sz * d / 2, 0.024, h, 0.024);
          const n = 4 - i; for (const s of [-1, 1]) { for (let k = 0; k < n; k++) b.box(K.yellow, ((k + 0.5) / n - 0.5) * w * 0.86, yy + h * 0.2, -0.05 + s * (d / 2 + 0.004), 0.034, h * 0.58, 0.006); for (let k = 0; k < 2; k++) b.box(K.yellow, s * (w / 2 + 0.004), yy + h * 0.2, -0.05 + (k - 0.5) * d * 0.45, 0.006, h * 0.58, 0.034); }
          yy += h; const last = i === 2; roof(0, yy, -0.05, w * (last ? 1.45 : 1.32), d * 1.62, last ? 0.2 : 0.13, { mat: i ? gl : ir, horn: last ? 0.12 : 0, ...G }); if (!last) roof(0, yy + 0.012, -0.05, d * 1.5, w * 0.8, 0.12, { ry: -PI / 2, mat: i ? gl : ir, horn: 0.05, gable: K.red, ...G }); yy += last ? 0.2 : 0.075;
        });
        b.lathe(K.gold, 0, yy, -0.05, [[0.03, 0], [0.034, 0.02], [0.012, 0.04], [0.02, 0.06], [0.006, 0.08], [0.001, 0.15]], 8); for (const s of [-1, 1]) b.pennant(s * 0.16, yy - 0.02, -0.05, 0.12);
        b.box(0x7a3a26, 0, f, 0.2, 0.26, 0.022, 0.22); b.posts([[-0.11, 0.29], [-0.04, 0.29], [0.04, 0.29], [0.11, 0.29], [-0.11, 0.17], [0.11, 0.17]], 0, 0.27, K.gold, 0.022); b.box(K.black, 0, f + 0.02, 0.136, 0.11, 0.15, 0.008); roof(0, 0.27, 0.19, 0.34, 0.36, 0.23, { ry: -PI / 2, mat: gl, horn: 0.1, gable: K.red, ...G });
      });
      b.stairs(0, y + f + 0.01, 0.31, 0.22, 9, 0.034, 0xe0d8c8);
      for (const s of [-1, 1]) { b.box(K.stone, s * 0.128, 0, 0.45, 0.03, 0.11, 0.29, { tz: 0.6 }); b.pennant(s * 0.2, 0, 0.52, 0.42, K.yellow, 1.3); b.pad(K.water, s * 0.34, 0.5, 0.11, 0.06, 0.028, 10, 0.02); b.cone(0xf08ab0, s * 0.36, 0.03, 0.51, 0.014, 0.024, 6); b.cone(0xfad0e0, s * 0.31, 0.03, 0.49, 0.012, 0.02, 6); b.bush(s * 0.53, 0.44, 0.05); b.palm(s * 0.62, 0.22, 0.5, s * 0.04); b.palm(s * 0.6, -0.36, 0.56, s * 0.03); if (stone) b.cannon(s * 0.55, 0.56, 0); }
      break; }
  }
  return b.geometry();
}
