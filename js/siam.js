// The Ayutthaya buildings for the first two ages: teak and thatch river town, then white walls, red tiles and gold.
// Same model space as melaka.js: hex is about 0.6 from centre to edge, front +z, coast buildings face +x.
import { Kit, K } from './kit.js';
import { hipRoof, pier, plank, logs, rice, paddy, buffalo, target, dummy, spears, cart, ingots, anvil, embers, coal, fishRack, bloom, pond, books, cloth, FRUIT } from './props.js';

const PI = Math.PI, TAU = PI * 2, V = (x, y, z) => ({ x, y, z });
const TEAK = 0x94552e, TEAK2 = 0xb0703e, WHITE = 0xf4ecdc, SHADE = 0xddd0b8, RED = 0xa82c26, GOLD = K.gold, GREEN = 0x3f8a54, BRICK = 0xb8694a;
const YELLOW = [0xf2c83a, 0xf8dc6a, 0xe4b02a];

export function siamBuilding(type, age = 0) {
  const b = new Kit(type.length * 23 + type.charCodeAt(0) * 11 + type.charCodeAt(1) + 3), A = age === 1;
  const common = A ? 'clay' : 'attap', grand = A ? 'royal' : 'clay', trim = A ? GOLD : 0x6a3c22, wallC = A ? WHITE : TEAK2, post = A ? RED : 0x5a3422;
  // ridge horns: a slim hook at both ends of the ridge, small flicks at the eaves
  const horns = (len, dep, h, c, s = 1) => { for (const e of [-1, 1]) { const x = e * len * 0.5; b.tube(c, [x, h, 0], [x + e * 0.03 * s, h + 0.045 * s, 0], 0.011 * s, 0.008 * s, 5); b.tube(c, [x + e * 0.03 * s, h + 0.045 * s, 0], [x + e * 0.016 * s, h + 0.115 * s, 0], 0.008 * s, 0, 5); for (const q of [-1, 1]) b.tube(c, [x, 0.004, q * dep * 0.49], [x + e * 0.012, 0.04 * s, q * (dep * 0.5 + 0.022 * s)], 0.009 * s, 0, 4); } };
  const gab = (x, y, z, len, dep, h, ry = 0, o = {}) => { b.roof({ x, y, z, len, dep, h, ry, mat: o.mat || common, trim: o.trim || trim, gable: o.gable || (A ? RED : TEAK), horn: 0, flare: 0.012, lift: 0.012 }); if (o.horn !== 0) b.at(x, y, z, ry, () => horns(len * 1.02, dep, h + 0.012, o.trim || trim, o.horn || 0.8)); if (A && dep > 0.2 && o.sun !== 0) b.at(x, y, z, ry, () => { for (const e of [-1, 1]) for (let i = 0; i < 3; i++) b.box(GOLD, e * len * 0.488, h * (0.1 + i * 0.22), 0, 0.008, h * 0.13, dep * (0.42 - i * 0.12), { tz: 0.6 }); }); };
  // stacked roof: every tier is shorter and higher, so the ends step down
  const tiers = (x, y, z, len, dep, h, n = 3, ry = 0, o = {}) => { for (let i = 0; i < n; i++) gab(x, y + i * h * 0.2, z, len * (1 - i * 0.26), dep * (1 - i * 0.05), h, ry, { mat: grand, horn: i === n - 1 ? 1.15 : 0.7, ...o }); };
  const skirt = (x, y, z, w, d, h = 0.06, o = {}) => hipRoof(b, { x, y, z, w, d, h, mat: o.mat || grand, tx: (w - 0.17) / w, tz: (d - 0.17) / d, lift: 0.018, trim, edge: A ? GREEN : 0, ...o });
  // white platform with mouldings (age 2) or a teak deck on stilts (age 1)
  const base = (x, z, w, d, h) => { if (A) { b.box(SHADE, x, 0, z, w + 0.07, h * 0.3, d + 0.07); b.box(WHITE, x, h * 0.3, z, w + 0.02, h * 0.5, d + 0.02); b.box(WHITE, x, h * 0.8, z, w + 0.06, h * 0.2, d + 0.06); b.box(GOLD, x, h * 0.74, z, w + 0.036, 0.01, d + 0.036); } else { b.stilts(x, z, w * 0.94, d * 0.88, h, Math.max(2, Math.round(w / 0.13)), Math.max(2, Math.round(d / 0.14)), post); b.box(K.plank, x, h - 0.016, z, w + 0.04, 0.018, d + 0.04); } };
  const colon = (x, y, z, w, d, h, nx, nz, c = A ? GOLD : post) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (i && i < nx - 1 && j && j < nz - 1) continue; const px = x + (i / (nx - 1) - 0.5) * w, pz = z + (j / (nz - 1) - 0.5) * d; b.box(c, px, y, pz, 0.02, h, 0.02); if (A) b.box(RED, px, y, pz, 0.028, h * 0.22, 0.028); b.box(A ? GOLD : K.dark, px, y + h - 0.016, pz, 0.038, 0.016, 0.038); } };
  const walls = (x, y, z, w, h, d, o = {}) => b.room(x, y, z, w, h, d, { c: wallC, shutter: A ? RED : 0x7a3a22, trim: A ? GOLD : K.dark, band: A ? GOLD : 0, ...o });
  // tall Thai house with a steep roof
  const house = (x, z, w, d, ry = 0, o = {}) => b.at(x, 0, z, ry, () => { const f = o.f ?? 0.1, h = o.h || 0.13; b.stilts(0, 0, w * 0.9, d * 0.85, f, 3, 2, post); walls(0, f + 0.012, 0, w, h, d, { front: 2, back: 2, side: 1, door: o.door, c: A && !o.wood ? WHITE : TEAK2 }); gab(0, f + h + 0.01, 0, w * 1.22, d * 1.5, o.rh || 0.21, 0, { mat: o.mat, horn: 0.6, gable: TEAK }); });
  const pavilion = (x, z, w, d, h, rh, o = {}) => { const f = o.f ?? 0.04; base(x, z, w, d, f); colon(x, f, z, w * 0.92, d * 0.9, h, o.nx || 3, o.nz || 2); if (o.skirt !== 0) skirt(x, f + h - 0.012, z, w * 1.25, d * 1.32, 0.05, { mat: o.mat || common }); tiers(x, f + h + (o.skirt !== 0 ? 0.03 : 0), z, w * 1.06, d * 1.04, rh, o.n || 2, o.ry || 0, { mat: o.mat || common }); };
  // white wall with leaf-shaped tops, or teak palisade
  const wall = (p, q, h = 0.13, t = 0.05) => { const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); if (!A) { b.stakes(p, q, h, 0.021, 0x9a6638); return; } b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, -Math.atan2(dz, dx), () => { b.box(BRICK, 0, 0, 0, L, 0.03, t + 0.024); b.box(WHITE, 0, 0.03, 0, L, h - 0.03, t); b.box(SHADE, 0, h, 0, L, 0.014, t + 0.018); const n = Math.max(2, Math.round(L / 0.058)); for (let i = 0; i < n; i++) b.box(WHITE, ((i + 0.5) / n - 0.5) * L, h + 0.014, 0, 0.036, 0.042, 0.026, { tx: 0.35 }); }); };
  const umbrella = (x, z, h = 0.4, s = 1, y = 0) => { b.cyl(GOLD, x, y, z, 0.007, h, 5); for (let i = 0; i < 4; i++) { const r = (0.085 - i * 0.017) * s, yy = y + h - 0.13 * s + i * 0.042 * s; b.lathe(i % 2 ? 0xf4ecdc : YELLOW[0], x, yy, z, [[r, 0], [r * 0.6, 0.02 * s], [0.003, 0.034 * s]], 9); } b.cone(GOLD, x, y + h + 0.03 * s, z, 0.008, 0.045 * s, 5); };
  const banner = (x, z, h = 0.34, c = K.yellow) => { b.cyl(K.dark, x, 0, z, 0.007, h, 4); b.beam(GOLD, [x - 0.002, h - 0.015, z], [x + 0.065, h - 0.015, z], 0.008); b.quad(V(x + 0.008, h - 0.2, z + 0.004), V(x + 0.058, h - 0.2, z + 0.004), V(x + 0.06, h - 0.02, z), V(x + 0.006, h - 0.02, z), c, 1.05); b.tri(V(x + 0.008, h - 0.2, z + 0.004), V(x + 0.058, h - 0.2, z + 0.004), V(x + 0.033, h - 0.235, z + 0.006), RED, 1); b.cone(GOLD, x, h, z, 0.011, 0.03, 5); };
  const elephant = (x, z, ry, s = 1, dress = A) => b.at(x, 0, z, ry, () => {
    const g = 0x8a827e, d = 0x726a67; for (const p of [-1, 1]) for (const q of [-1, 1]) b.box(d, p * 0.036, 0, q * 0.058, 0.036, 0.09, 0.038, { s0: 0.8 }); b.blob(g, 0, 0.135, 0, 0.072, 0.066, 0.108, 0.04); b.blob(g, 0, 0.17, 0.115, 0.046, 0.05, 0.046, 0.04); for (const p of [-1, 1]) { b.quad(V(p * 0.036, 0.14, 0.108), V(p * 0.098, 0.12, 0.09), V(p * 0.1, 0.19, 0.085), V(p * 0.034, 0.205, 0.105), d, 0.9, 1.08); b.tube(K.white, [p * 0.022, 0.135, 0.15], [p * 0.03, 0.115, 0.2], 0.007, 0.002, 4); }
    b.tube(g, [0, 0.16, 0.15], [0, 0.07, 0.175], 0.02, 0.014, 6); b.tube(g, [0, 0.07, 0.175], [0, 0.03, 0.2], 0.014, 0.009, 6); b.tube(d, [0, 0.15, -0.1], [0, 0.07, -0.122], 0.007, 0.003, 4);
    if (dress) { b.box(RED, 0, 0.105, -0.005, 0.146, 0.096, 0.11, { tx: 0.62 }); b.box(GOLD, 0, 0.102, -0.005, 0.15, 0.012, 0.114); b.box(GOLD, 0, 0.195, 0.128, 0.046, 0.026, 0.03, { rx: 0.5, tx: 0.5 }); }
  }, s);
  // long river boat with a raised prow and stern
  const barge = (x, y, z, L, ry, o = {}) => b.at(x, y, z, ry, () => { b.boat(0, 0, 0, L, 0, { c: o.c || TEAK, trim }); for (const e of [-1, 1]) { const z0 = e * L * 0.48; b.tube(trim, [0, L * 0.2, z0], [0, L * 0.3, z0 + e * L * 0.09], 0.013, 0.009, 5); b.tube(trim, [0, L * 0.3, z0 + e * L * 0.09], [0, L * (e > 0 ? 0.42 : 0.38), z0 + e * L * 0.06], 0.009, 0, 5); } if (o.roof) { b.posts([[-L * 0.1, -L * 0.13], [L * 0.1, -L * 0.13], [-L * 0.1, L * 0.13], [L * 0.1, L * 0.13]], L * 0.08, L * 0.15, trim, 0.01); if (A) gab(0, L * 0.23, 0, L * 0.34, L * 0.28, L * 0.13, PI / 2, { mat: 'royal', horn: 0.4, sun: 0 }); else for (let i = 0; i < 6; i++) { const a = i / 6 * PI, e = (i + 1) / 6 * PI, r = L * 0.125, P = (t, zz) => V(Math.cos(t) * r, L * 0.19 + Math.sin(t) * r * 0.75, zz * L * 0.17); b.quad(P(a, 1), P(a, -1), P(e, -1), P(e, 1), i % 2 ? 0xc8a860 : 0xb8955a, 1); } } if (o.load) o.load.forEach((c, i) => b.basket((i % 2 - 0.5) * 0.03, (i - (o.load.length - 1) / 2) * L * 0.17, c, 0.85, L * 0.06)); });
  const spireRoof = (x, y, z, w, n = 3) => { let yy = y, s = w; for (let i = 0; i < n; i++) { hipRoof(b, { x, y: yy, z, w: s * 1.35, d: s * 1.35, h: s * 0.42, mat: grand, tx: 0.45, tz: 0.45, lift: 0.02, trim, edge: A ? GREEN : 0 }); yy += s * 0.4; s *= 0.66; if (i < n - 1) { b.box(A ? GOLD : TEAK, x, yy, z, s * 0.86, s * 0.3, s * 0.86); yy += s * 0.28; } } b.lathe(trim, x, yy, z, [[s * 0.55, 0], [s * 0.6, 0.02], [s * 0.26, 0.05], [s * 0.32, 0.07], [s * 0.1, 0.13], [0.001, 0.13 + w * 0.75]], 8); return yy; };

  switch (type) {
    // Royal palace: wide hall with stepped roofs, tall gable porch in the middle, white terrace and golden trees
    case 'istana': {
      b.pad(A ? 0xc8bca0 : K.earth, 0, 0.02, 0.66, 0.57); const f = 0.11; base(0, -0.1, 1.0, 0.36, f);
      colon(0, f, -0.1, 0.98, 0.34, 0.17, 10, 2); walls(0, f + 0.01, -0.12, 0.86, 0.17, 0.22, { front: 8, back: 8, side: 1, c: A ? WHITE : TEAK, band: trim });
      skirt(0, f + 0.155, -0.1, 1.14, 0.5, 0.06); tiers(0, f + 0.205, -0.1, 1.0, 0.36, 0.2, 3);
      base(0, 0.16, 0.28, 0.24, f); colon(0, f, 0.17, 0.25, 0.2, 0.2, 3, 2); b.box(K.black, 0, f, 0.072, 0.1, 0.15, 0.01); for (const s of [-1, 1]) b.box(trim, s * 0.056, f, 0.078, 0.014, 0.16, 0.012); tiers(0, f + 0.2, 0.09, 0.42, 0.34, 0.24, 3, -PI / 2, { gable: A ? GOLD : RED, horn: 1.1 });
      if (A) { b.box(WHITE, 0, f + 0.42, -0.1, 0.2, 0.08, 0.2); spireRoof(0, f + 0.49, -0.1, 0.17, 3); }
      b.stairs(0, f, 0.285, 0.16, 5, 0.034, A ? WHITE : K.wood); for (const s of [-1, 1]) {
        b.beam(trim, [s * 0.09, f + 0.03, 0.285], [s * 0.09, 0.035, 0.46], 0.022); b.box(A ? WHITE : TEAK, s * 0.09, 0, 0.47, 0.034, 0.07, 0.034); b.cone(trim, s * 0.09, 0.07, 0.47, 0.022, 0.04, 6);
        wall([s * 0.14, 0.48], [s * 0.42, 0.46], 0.07, 0.034); wall([s * 0.42, 0.46], [s * 0.6, 0.18], 0.07, 0.034); pavilion(s * 0.43, 0.23, 0.17, 0.17, 0.12, 0.13, { mat: grand, n: 2, ry: -PI / 2 });
        umbrella(s * 0.2, 0.36, 0.34, 0.9); b.bush(s * 0.29, 0.36, 0.036); bloom(b, s * 0.6, -0.16, 0.95, YELLOW);
      }
      break; }

    // House: two steep-roofed teak houses that share one deck, boat and big water jars below
    case 'rumah': {
      b.pad(K.earth, 0, 0.03, 0.56, 0.48); const f = 0.11; b.stilts(0.02, 0.06, 0.7, 0.24, f, 5, 2, post); b.box(K.plank, 0.02, f - 0.006, 0.06, 0.76, 0.018, 0.3);
      house(-0.2, -0.13, 0.34, 0.24, 0, { f: f + 0.02, door: 0.09, rh: 0.25 }); house(0.27, 0.0, 0.3, 0.2, PI / 2, { f: f + 0.01, h: 0.11, rh: 0.2 }); gab(0.02, f + 0.13, 0.1, 0.18, 0.2, 0.1, 0, { horn: 0.4, sun: 0 }); b.posts([[-0.06, 0.18], [0.1, 0.18]], f, 0.13, post, 0.014);
      b.rail([-0.36, 0.21], [-0.1, 0.21], f + 0.012, 0.05, 5, trim); b.stairs(-0.02, f + 0.01, 0.21, 0.11, 5, 0.032, A ? WHITE : K.wood);
      for (const [x, z, s] of [[-0.16, 0.32, 1.25], [-0.24, 0.29, 1.05], [0.14, 0.33, 1.15]]) b.jar(x, z, s, 0x9a4a2c); b.basket(-0.26, 0.1, 0xd83a2c, 0.9, f + 0.012); b.basket(-0.19, 0.12, 0xf4d03a, 0.8, f + 0.012);
      barge(0.32, 0.0, 0.33, 0.32, 1.25); b.banana(-0.46, 0.16, 1.1); b.banana(-0.4, 0.28, 0.85); bloom(b, 0.5, -0.24, 0.95, YELLOW); b.palm(-0.5, -0.22, 0.46, -0.04); if (A) umbrella(0.45, 0.2, 0.24, 0.6);
      break; }

    // Rice: four flat flooded fields with banks, buffalo and plough, sugar palms and an open field hut
    case 'sawah': {
      b.pad(0x86a04e, 0, 0, 0.63, 0.56, 0.02, 16, 0.04); const c = 0.015;
      const F = [[[-0.56, -0.02 - c], [-0.4, -0.42], [-0.04 - c, -0.46], [-0.02 - c, -0.04]], [[0.0 + c, -0.05], [-0.02 + c, -0.46], [0.32, -0.44], [0.4, -0.12]], [[-0.56, 0.02 + c], [-0.02, -0.01 + c], [0.02, 0.45], [-0.36, 0.44]], [[0.02 + c, -0.01 + c], [0.42, -0.08 + c], [0.58, 0.1], [0.4, 0.42], [0.06, 0.45]]];
      F.forEach(p => paddy(b, p, 0.03)); rice(b, -0.25, -0.24, 0.3, 0.3, 0.032); rice(b, 0.17, -0.28, 0.24, 0.24, 0.032, [0xe0c84c, 0xd8b83c, 0xeed870], 0.055); rice(b, -0.24, 0.24, 0.32, 0.26, 0.032, undefined, 0.036, (x, z) => x < -0.36 && z > 0.3);
      buffalo(b, 0.3, 0.14, -1.35, 0.03); b.beam(K.wood, [0.37, 0.07, 0.16], [0.47, 0.05, 0.19], 0.012); b.box(K.dark, 0.475, 0.03, 0.19, 0.012, 0.06, 0.03, { rz: 0.4 }); for (let i = 0; i < 4; i++) b.beam(0x5fa0a8, [0.12, 0.037, 0.12 + i * 0.07], [0.42, 0.037, 0.05 + i * 0.09], 0.008);
      b.at(0.45, 0.0, -0.3, 0.35, () => { const f = 0.08; b.stilts(0, 0, 0.18, 0.15, f, 2, 2, post); b.box(K.plank, 0, f, 0, 0.23, 0.014, 0.2); b.posts([[-0.09, -0.075], [0.09, -0.075], [-0.09, 0.075], [0.09, 0.075]], f, 0.12, post, 0.014); gab(0, f + 0.12, 0, 0.27, 0.27, 0.15, 0, { horn: 0.5 }); b.basket(0.03, 0, 0xe8dca0, 0.8, f + 0.014); });
      b.palm(-0.03, -0.02, 0.5, 0.03); b.palm(-0.55, 0.12, 0.42, -0.03); b.at(-0.3, 0.03, 0.2, 0.5, () => { b.cyl(K.bamboo, 0, 0, 0, 0.006, 0.16, 4); b.beam(K.bamboo, [-0.06, 0.11, 0], [0.06, 0.11, 0], 0.008); b.box(RED, 0, 0.06, 0, 0.06, 0.06, 0.02, { tx: 1.3 }); b.cone(0xd8b868, 0, 0.15, 0, 0.04, 0.03, 7); }); if (A) for (const [x, z] of [[-0.02, 0.47], [0.58, -0.06]]) banner(x, z, 0.22);
      break; }

    // Fishing pier: a raft house on the water, V-shaped bamboo trap and longboats
    case 'jeti': {
      b.pad(0xd8c490, -0.2, 0, 0.36, 0.48); pier(b, -0.02, 0.5, 0.02, 0.17); fishRack(b, -0.28, 0.28, 0.2); fishRack(b, -0.42, 0.06, 1.3);
      b.at(0.68, -0.05, 0.02, 0, () => { for (let i = 0; i < 7; i++) b.tube(K.bamboo, [-0.19 + i * 0.063, 0, -0.2], [-0.19 + i * 0.063, 0, 0.2], 0.03, 0.03, 7); b.box(K.plank, 0, 0.03, 0, 0.42, 0.014, 0.38); walls(-0.02, 0.056, -0.05, 0.28, 0.12, 0.18, { front: 2, back: 2, side: 1, c: TEAK2, door: 0.0 }); gab(-0.02, 0.176, -0.05, 0.36, 0.3, 0.2, 0, { horn: 0.6 }); b.jar(0.15, 0.13, 0.9, 0x9a4a2c, 0.044); b.basket(-0.12, 0.13, 0xc8d0d8, 0.9, 0.044); b.basket(-0.04, 0.14, 0xe89a7a, 0.8, 0.044); });
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.cyl(K.bamboo, 0.66 + i * 0.045, -0.24, -0.34 - s * (0.02 + i * 0.016), 0.007, 0.28 + (i % 2) * 0.02, 4); for (const s of [-1, 1]) b.beam(K.bamboo, [0.66, 0.02, -0.34 - s * 0.02], [1.02, 0.02, -0.34 - s * 0.148], 0.008);
      barge(0.84, -0.09, 0.33, 0.42, 1.35, { load: [0xc8d0d8, 0xe89a7a] }); house(-0.26, -0.24, 0.26, 0.2, 0, { f: 0.06, door: 0.05, rh: 0.18 }); b.palm(-0.5, -0.12, 0.5, -0.05); b.palm(-0.06, -0.38, 0.42, 0.05); if (A) banner(0.46, 0.12, 0.3);
      break; }

    // Lumber camp: an elephant drags the log, long saw shed behind
    case 'kayu': {
      b.pad(0x9a7c50, 0, 0.02, 0.58, 0.5); const cut = 0xe0b878; pavilion(-0.24, -0.27, 0.46, 0.2, 0.15, 0.16, { nx: 4, skirt: 0, n: 1, f: 0.02 }); plank(b, -0.24, -0.27, 0, 0.02); logs(b, 0.36, -0.22, 0.38, 4);
      elephant(0.02, 0.2, 1.75, 1.45, false); b.at(-0.36, 0, 0.27, 0, () => { b.tube(0x84583a, [-0.17, 0.05, 0], [0.18, 0.05, -0.02], 0.05, 0.045, 9, cut); b.lathe(K.dark, 0, 0, 0, [[0, 0]], 3); }); for (const s of [-1, 1]) b.beam(0x4a4440, [-0.17, 0.06, 0.25 + s * 0.02], [-0.03, 0.17, 0.2 + s * 0.07], 0.008); b.box(RED, 0.0, 0.265, 0.2, 0.1, 0.012, 0.12, { ry: 1.75 });
      for (const [x, z, r] of [[0.32, 0.22, 0.05], [0.2, 0.42, 0.04], [-0.08, 0.42, 0.045]]) b.cyl(0x7a5230, x, 0, z, r * 1.2, 0.055, 8, r, cut); b.beam(K.wood, [0.32, 0.06, 0.22], [0.38, 0.17, 0.26], 0.011); b.box(K.metal, 0.32, 0.055, 0.22, 0.018, 0.04, 0.05); for (let i = 0; i < 10; i++) b.box(cut, b.rr(0.1, 0.45), 0.012, b.rr(0.24, 0.42), 0.022, 0.006, 0.01, { ry: b.rr(0, 3) }); b.banana(-0.5, 0.02, 0.9); b.bush(0.52, 0.06, 0.05); if (A) banner(-0.5, -0.12, 0.3);
      break; }

    // Gold mine: brick arch into the hill, washing pans in a stream
    case 'emas': {
      b.pad(0xb59a62, 0, 0.04, 0.6, 0.52); b.blob(0x9a8e74, 0.06, 0.03, -0.24, 0.4, 0.4, 0.24, 0.2); b.blob(0xa89a7c, -0.3, 0.02, -0.24, 0.24, 0.27, 0.2, 0.2); b.blob(0x8c8068, 0.4, 0, -0.14, 0.18, 0.2, 0.17, 0.2); b.blob(0x6f9048, 0.04, 0.39, -0.28, 0.2, 0.06, 0.13, 0.2); b.blob(0x6f9048, -0.32, 0.25, -0.28, 0.13, 0.05, 0.1, 0.2);
      for (const [x, y, z, r] of [[-0.14, 0.24, -0.06, 0.04], [0.28, 0.26, -0.08, 0.045], [-0.38, 0.17, -0.09, 0.035], [0.44, 0.12, 0.0, 0.035], [0.08, 0.37, -0.12, 0.04]]) b.blob(0xffc83a, x, y, z, r, r * 0.8, r, 0.3);
      b.at(0.06, 0, 0.02, 0, () => { const c = A ? WHITE : BRICK; b.box(K.black, 0, 0, 0, 0.17, 0.2, 0.05); for (const s of [-1, 1]) { b.box(c, s * 0.115, 0, 0.02, 0.06, 0.21, 0.09); b.box(trim, s * 0.115, 0.2, 0.02, 0.07, 0.014, 0.1); } b.box(c, 0, 0.19, 0.02, 0.24, 0.05, 0.09); gab(0, 0.24, 0.03, 0.2, 0.36, 0.13, -PI / 2, { mat: common, horn: 0.7 }); for (const s of [-1, 1]) b.beam(K.dark, [s * 0.035, 0.012, 0], [s * 0.035, 0.012, 0.32], 0.01); for (let i = 0; i < 6; i++) b.box(K.dark, 0, 0.004, 0.03 + i * 0.05, 0.11, 0.008, 0.016); }); cart(b, 0.06, 0.25, 0, 0xffc83a);
      for (let i = 0; i < 7; i++) { const x = -0.54 + i * 0.06, z = 0.06 + Math.sin(i * 0.9) * 0.02 + i * 0.05; b.box(K.water, x, 0.016, z, 0.09, 0.008, 0.11, { ry: -0.6 }); if (i % 2) b.blob(K.rock, x - 0.05, 0.02, z + 0.06, 0.025, 0.02, 0.025); } for (const [x, z] of [[-0.42, 0.28], [-0.3, 0.38], [-0.24, 0.16]]) { b.lathe(TEAK2, x, 0.02, z, [[0.02, 0], [0.065, 0.024]], 10); b.cyl(0xe8c25a, x, 0.028, z, 0.034, 0.008, 8); }
      b.at(0.4, 0, 0.26, -0.4, () => { b.posts([[-0.08, -0.06], [0.08, -0.06], [-0.08, 0.06], [0.08, 0.06]], 0, 0.14, post, 0.014); gab(0, 0.14, 0, 0.23, 0.22, 0.1, 0, { horn: 0.4, sun: 0 }); b.box(K.plank, 0, 0.05, 0, 0.17, 0.012, 0.12); for (let i = 0; i < 3; i++) b.basket(-0.05 + i * 0.05, 0, 0xffc83a, 0.7, 0.062); }); b.basket(0.2, 0.42, 0xffc83a, 1.1); b.basket(0.1, 0.45, 0x9a8e74, 1);
      break; }

    // Iron mine: red pit and two round brick kilns
    case 'besi': {
      b.pad(0x8a5a42, 0, 0.03, 0.6, 0.52); const r1 = 0x7c4232, r2 = 0x91503a, r3 = 0x5e3630; b.blob(r1, -0.28, 0.02, -0.26, 0.28, 0.32, 0.2, 0.22); b.blob(r2, 0.0, 0, -0.36, 0.22, 0.2, 0.14, 0.22); b.blob(r3, -0.48, 0, -0.04, 0.13, 0.16, 0.15, 0.22);
      for (const [x, y, z, r] of [[-0.16, 0.2, -0.14, 0.04], [-0.38, 0.24, -0.12, 0.045], [0.06, 0.13, -0.24, 0.035]]) b.blob(0x9aa0ac, x, y, z, r, r * 0.8, r, 0.35); b.at(-0.24, 0, -0.03, 0.1, () => { b.box(K.black, 0, 0, -0.04, 0.16, 0.17, 0.05); for (const s of [-1, 1]) b.box(post, s * 0.096, 0, 0, 0.034, 0.19, 0.05); b.box(post, 0, 0.18, 0, 0.26, 0.036, 0.06); });
      for (const [x, z, s] of [[0.2, -0.04, 1], [0.43, 0.1, 0.8]]) b.at(x, 0, z, 0.1, () => { const p = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI * 0.42; p.push([Math.cos(a) * 0.16, Math.sin(a) * 0.23]); } b.lathe(BRICK, 0, 0, 0, p, 12); for (const y of [0.06, 0.13]) b.lathe(0x8a4a34, 0, y, 0, [[0.163 - y * 0.18, 0], [0.16 - y * 0.18, 0.014]], 12); b.lathe(BRICK, 0, 0.2, 0, [[0.062, 0], [0.05, 0.1], [0.058, 0.115], [0.04, 0.115]], 9); b.cyl(K.fire, 0, 0.29, 0, 0.042, 0.014, 8); b.box(A ? WHITE : 0x8a4a34, 0, 0, 0.14, 0.13, 0.12, 0.06); b.box(0x3a2018, 0, 0, 0.152, 0.09, 0.09, 0.05); b.box(0xffa030, 0, 0.008, 0.16, 0.066, 0.06, 0.04); b.box(K.fire, 0, 0.01, 0.21, 0.026, 0.008, 0.07); }, s);
      pavilion(-0.34, 0.25, 0.24, 0.17, 0.13, 0.12, { skirt: 0, n: 1, f: 0.015 }); ingots(b, -0.34, 0.25, 0x8a909c); ingots(b, 0.16, 0.36, 0x8a909c, 0.4); b.basket(-0.04, 0.26, r2, 1.2); b.basket(-0.1, 0.36, 0x9aa0ac, 1.1); for (let i = 0; i < 4; i++) b.tube(0x7a5230, [0.36 + i * 0.05, 0.025, 0.3], [0.36 + i * 0.05, 0.025, 0.44], 0.024, 0.024, 6, 0xe0b878);
      break; }

    // Floating market: a canal through the middle, boats full of fruit, stalls on both banks and a small bridge
    case 'pasar': {
      b.pad(0xbfa270, 0, 0, 0.61, 0.54); const W = 0.13; b.box(A ? WHITE : TEAK, 0, 0, 0.02, 1.18, 0.03, W * 2 + 0.05, { tx: 0.99, tz: 0.94 }); b.box(K.water, 0, 0.024, 0.02, 1.17, 0.012, W * 2 - 0.01);
      const cl = [[0xd23c34, 0xf4e6cc], [0xf0b42c, 0xf4e6cc], [0x3d9c62, 0xf4e6cc], [0x8c4a9c, 0xf2c84a]];
      for (const [i, x, z, ry] of [[0, -0.36, -0.24, 0], [1, 0.36, -0.24, 0], [2, -0.34, 0.31, PI], [3, 0.36, 0.3, PI]]) b.at(x, 0, z, ry, () => { b.posts([[-0.13, 0.07], [0.13, 0.07]], 0, 0.18, post, 0.015); b.posts([[-0.13, -0.09], [0.13, -0.09]], 0, 0.25, post, 0.015); cloth(b, 0, 0.18, 0, 0.32, 0.23, 0, ...cl[i]); b.box(K.dark, 0, 0, 0.0, 0.24, 0.055, 0.1); b.box(K.plank, 0, 0.055, 0, 0.26, 0.014, 0.12); for (let k = 0; k < 4; k++) if (i === 3) b.jar(-0.09 + k * 0.06, 0, 0.8, k % 2 ? 0x3a78a8 : WHITE, 0.069); else b.basket(-0.09 + k * 0.06, 0.005, FRUIT[(i * 2 + k) % 6], 0.85, 0.069); });
      pavilion(0, -0.33, 0.26, 0.17, 0.15, 0.16, { n: 2, mat: grand }); b.basket(-0.06, -0.33, FRUIT[0], 0.9, 0.045); b.basket(0.05, -0.33, FRUIT[5], 0.9, 0.045);
      barge(-0.33, 0.03, -0.03, 0.36, PI / 2 + 0.1, { load: [FRUIT[2], FRUIT[3], FRUIT[5]] }); barge(0.36, 0.03, 0.07, 0.36, PI / 2 - 0.12, { load: [FRUIT[4], FRUIT[0], FRUIT[1]], c: 0x7a4a2c }); b.lathe(0xe8dca0, 0.2, 0.17, 0.09, [[0.075, 0], [0.04, 0.02], [0.002, 0.035]], 10); b.cyl(K.dark, 0.2, 0.05, 0.09, 0.005, 0.13, 4);
      for (let i = 0; i < 7; i++) { const t = i / 6 * 2 - 1, y = 0.045 + (1 - t * t) * 0.075; b.box(A ? WHITE : K.plank, 0, y, 0.02 + t * 0.17, 0.12, 0.018, 0.062); for (const s of [-1, 1]) b.box(A ? GOLD : RED, s * 0.062, y, 0.02 + t * 0.17, 0.012, 0.06, 0.012); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y = t => 0.105 + (1 - t * t) * 0.075, a = i / 3 - 1, e = (i + 1) / 3 - 1; b.beam(A ? GOLD : RED, [s * 0.062, y(a), 0.02 + a * 0.17], [s * 0.062, y(e), 0.02 + e * 0.17], 0.012); }
      umbrella(0.13, 0.42, 0.36, 1.1); b.sack(-0.06, 0.4); b.sack(-0.13, 0.42, 0, 0xc8a878); b.palm(-0.55, -0.3, 0.45, -0.03);
      break; }

    // Town: six-sided wall, gate with a tiered roof, small towers and a governor's hall
    case 'kota': {
      b.pad(K.earth, 0, 0, 0.6, 0.6, 0.014, 12, 0.02); const R = 0.6, P = i => [Math.sin(i * PI / 3) * R, Math.cos(i * PI / 3) * R];
      for (let i = 0; i < 6; i++) { const p = P(i - 0.5), q = P(i + 0.5), L = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; if (i === 0) { wall(L(0.06), L(0.33)); wall(L(0.67), L(0.94)); } else wall(L(0.06), L(0.94)); }
      for (let i = 0; i < 6; i++) { const [x, z] = P(i + 0.5); if (i === 1 || i === 4) { b.box(A ? WHITE : TEAK, x * 0.97, 0, z * 0.97, 0.13, 0.26, 0.13, { tx: 0.78, tz: 0.78 }); b.box(K.plank, x * 0.97, 0.26, z * 0.97, 0.16, 0.014, 0.16); colon(x * 0.97, 0.27, z * 0.97, 0.12, 0.12, 0.08, 2, 2); hipRoof(b, { x: x * 0.97, y: 0.345, z: z * 0.97, w: 0.24, d: 0.24, h: 0.12, mat: common, tx: 0.08, tz: 0.08, trim }); b.cone(trim, x * 0.97, 0.46, z * 0.97, 0.014, 0.08, 6); } else { b.box(A ? WHITE : TEAK, x, 0, z, 0.07, 0.17, 0.07); b.cone(trim, x, 0.17, z, 0.036, 0.06, 6); } }
      for (const s of [-1, 1]) { b.box(A ? WHITE : TEAK, s * 0.13, 0, 0.52, 0.07, 0.24, 0.09); banner(s * 0.2, 0.6, 0.34); } b.box(trim, 0, 0.225, 0.52, 0.34, 0.025, 0.1); tiers(0, 0.25, 0.52, 0.4, 0.19, 0.11, 2, 0, { sun: 0 });
      const f = 0.07; base(0, -0.12, 0.54, 0.28, f); walls(0, f + 0.01, -0.12, 0.48, 0.14, 0.22, { front: 4, back: 4 }); skirt(0, f + 0.14, -0.12, 0.66, 0.42, 0.05); tiers(0, f + 0.18, -0.12, 0.56, 0.3, 0.17, 2); colon(0, f, 0.05, 0.14, 0.06, 0.15, 2, 2); base(0, 0.05, 0.16, 0.1, f); gab(0, f + 0.15, 0.03, 0.2, 0.22, 0.15, -PI / 2, { mat: grand, horn: 0.8 }); b.stairs(0, f, 0.1, 0.1, 3, 0.028, A ? WHITE : K.wood);
      house(-0.33, 0.2, 0.16, 0.13, 0.6, { f: 0.04, h: 0.08, rh: 0.12 }); house(0.33, 0.2, 0.16, 0.13, -0.6, { f: 0.04, h: 0.08, rh: 0.12 }); bloom(b, 0.36, -0.24, 0.7, YELLOW); b.jar(0.16, 0.3, 1, 0x9a4a2c);
      break; }

    // Hall of learning: a manuscript house standing in a lotus pond, reached by a bridge; sundial court
    case 'balai': {
      b.pad(0x86a452, 0, 0, 0.6, 0.53); pond(b, -0.08, -0.12, 0.46, 0.33, 0); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, x = -0.08 + Math.cos(a) * 0.35, z = -0.12 + Math.sin(a) * 0.24; b.cyl(0x4c9040, x, 0.03, z, 0.028, 0.004, 7); if (i % 2) b.cone(i % 4 === 1 ? 0xf08ab0 : 0xfad0e0, x, 0.034, z, 0.016, 0.028, 6); }
      const f = 0.12; b.stilts(-0.08, -0.14, 0.42, 0.24, f, 5, 3, A ? WHITE : post); b.box(K.plank, -0.08, f - 0.01, -0.14, 0.54, 0.022, 0.36); b.box(trim, -0.08, f - 0.004, -0.14, 0.552, 0.01, 0.372); walls(-0.08, f + 0.014, -0.17, 0.38, 0.15, 0.2, { front: 0, back: 4, side: 1, c: A ? RED : TEAK }); books(b, -0.19, f + 0.014, -0.045, 0.13); books(b, 0.03, f + 0.014, -0.045, 0.13); b.box(K.black, -0.08, f + 0.014, -0.066, 0.07, 0.12, 0.01);
      colon(-0.08, f, -0.14, 0.5, 0.32, 0.16, 5, 2); skirt(-0.08, f + 0.15, -0.14, 0.68, 0.5, 0.055); tiers(-0.08, f + 0.195, -0.14, 0.52, 0.32, 0.2, 3);
      for (let i = 0; i < 6; i++) b.box(K.plank, -0.08, f - 0.01 - i * 0.017, 0.06 + i * 0.04, 0.12, 0.016, 0.038); for (const s of [-1, 1]) { b.beam(trim, [-0.08 + s * 0.062, f + 0.05, 0.05], [-0.08 + s * 0.062, 0.07, 0.28], 0.014); b.posts([[-0.08 + s * 0.062, 0.05], [-0.08 + s * 0.062, 0.28]], 0, 0.08, trim, 0.016); }
      b.at(0.4, 0, 0.24, 0, () => { b.lathe(A ? WHITE : K.stone, 0, 0, 0, [[0.12, 0], [0.12, 0.02], [0.09, 0.025], [0.09, 0.045], [0.05, 0.05], [0.04, 0.1], [0.085, 0.115], [0.001, 0.115]], 12); for (let i = 0; i < 12; i++) b.box(trim, Math.cos(i / 12 * TAU) * 0.07, 0.115, Math.sin(i / 12 * TAU) * 0.07, 0.012, 0.005, 0.012); b.tri(V(0, 0.115, -0.05), V(0, 0.115, 0.05), V(0, 0.2, -0.05), GOLD, 1.05); });
      for (const x of [-0.42, -0.3]) { b.box(K.wood, x, 0, 0.34, 0.09, 0.03, 0.055); b.box(0xf6ecd0, x, 0.03, 0.34, 0.06, 0.005, 0.036, { ry: 0.2 }); } umbrella(-0.36, 0.42, 0.26, 0.9); bloom(b, 0.47, -0.2, 1, YELLOW); b.bush(0.2, 0.36, 0.04);
      break; }

    // Barracks: long hall, a raised boxing ring and a gong
    case 'berek': {
      b.pad(0xb8935c, 0, 0.02, 0.6, 0.52); const f = 0.06; base(0, -0.26, 0.92, 0.24, f); colon(0, f, -0.13, 0.9, 0.02, 0.14, 8, 2); walls(0, f + 0.01, -0.28, 0.86, 0.14, 0.18, { front: 7, back: 7, door: 0, c: A ? WHITE : TEAK, shutter: RED }); skirt(0, f + 0.135, -0.24, 1.06, 0.38, 0.045, { mat: common }); tiers(0, f + 0.17, -0.25, 0.94, 0.28, 0.16, 2, 0, { mat: common }); for (let i = 0; i < 6; i++) b.shield(-0.36 + i * 0.144, f + 0.1, -0.115, 0.034, i % 2 ? RED : K.yellow);
      b.at(-0.16, 0, 0.21, 0, () => { b.box(A ? WHITE : TEAK, 0, 0, 0, 0.34, 0.05, 0.3); b.box(0xe0cc9c, 0, 0.05, 0, 0.33, 0.008, 0.29); for (const s of [-1, 1]) for (const q of [-1, 1]) { b.box(RED, s * 0.155, 0.05, q * 0.135, 0.02, 0.12, 0.02); b.cone(GOLD, s * 0.155, 0.17, q * 0.135, 0.014, 0.025, 5); } for (const y of [0.09, 0.13, 0.16]) for (const s of [-1, 1]) { b.beam(0xf0e2c0, [-0.155, y, s * 0.135], [0.155, y, s * 0.135], 0.007); b.beam(0xf0e2c0, [s * 0.155, y, -0.135], [s * 0.155, y, 0.135], 0.007); } dummy(b, 0, 0); });
      b.at(0.34, 0, 0.1, -0.4, () => { b.posts([[-0.11, 0], [0.11, 0]], 0, 0.24, post, 0.022); b.beam(trim, [-0.15, 0.235, 0], [0.15, 0.235, 0], 0.024); for (const s of [-1, 1]) b.beam(K.dark, [s * 0.03, 0.23, 0], [s * 0.05, 0.18, 0], 0.005); b.tube(0xd8963a, [0, 0.125, -0.01], [0, 0.125, 0.012], 0.078, 0.07, 14); b.tube(GOLD, [0, 0.125, 0.012], [0, 0.125, 0.03], 0.024, 0.012, 8); }); spears(b, 0.28, 0.36, 7, 0, 0.24); banner(0.5, 0.26, 0.38, RED); banner(-0.5, 0.0, 0.38, RED); for (const s of [-1, 1]) b.fence([[s * 0.54, 0.06], [s * 0.5, 0.38], [s * 0.34, 0.47]], 0.07, trim);
      break; }

    // Archery range: shooting pavilion on a platform, lane and targets under a wall of straw
    case 'panah': {
      b.pad(0x90a854, 0, 0.02, 0.6, 0.5); b.box(0xc8ab74, 0.08, 0.004, 0.16, 0.92, 0.014, 0.34); pavilion(-0.34, -0.04, 0.26, 0.42, 0.17, 0.18, { f: 0.08, nx: 2, nz: 4, n: 3, ry: PI / 2 });
      b.at(-0.34, 0.08, -0.04, 0, () => { b.rail([0.14, -0.2], [0.14, 0.2], 0, 0.05, 5, trim); for (let i = 0; i < 4; i++) { const z = -0.13 + i * 0.085; b.tube(K.dark, [-0.1, 0, z], [-0.09, 0.07, z], 0.016, 0.019, 6); for (let k = 0; k < 3; k++) b.box([RED, WHITE, K.yellow][k], -0.095 + k * 0.007, 0.07, z + (k - 1) * 0.009, 0.005, 0.035, 0.005); } });
      for (const [x, z, s] of [[0.44, 0.03, 1], [0.47, 0.18, 1.15], [0.42, 0.33, 1]]) target(b, x, z, -1.2, s, [WHITE, RED, K.yellow, RED]); b.at(0.55, 0, 0.17, 0, () => { for (let i = 0; i < 6; i++) b.box(i % 2 ? 0xd8bc58 : 0xe0c868, 0, (i % 2) * 0.06, -0.2 + i * 0.08, 0.06, 0.09, 0.078); });
      // giant crossbow of war
      b.at(0.12, 0, -0.27, 0.9, () => { for (const s of [-1, 1]) { b.tube(K.dark, [s * 0.075, 0.05, -0.02], [s * 0.095, 0.05, -0.02], 0.05, 0.05, 10, TEAK2); } b.box(TEAK, 0, 0.06, 0, 0.05, 0.035, 0.32); const q = t => [Math.sin(t) * 0.2, 0.105, 0.14 - (1 - Math.cos(t)) * 0.18]; for (let i = 0; i < 8; i++) b.tube(RED, q(-1.2 + i * 0.3), q(-1.2 + (i + 1) * 0.3), 0.013, 0.013, 5); b.beam(0xf0e2c0, q(-1.2), [0, 0.1, -0.08], 0.006); b.beam(0xf0e2c0, q(1.2), [0, 0.1, -0.08], 0.006); b.tube(K.wood, [0, 0.106, -0.08], [0, 0.112, 0.19], 0.008, 0.008, 5); b.tube(K.metal, [0, 0.112, 0.19], [0, 0.114, 0.25], 0.02, 0, 4); });
      banner(0.52, 0.45, 0.32); banner(0.52, -0.08, 0.32); bloom(b, 0.4, -0.32, 0.85, YELLOW); b.bush(-0.5, 0.32, 0.05);
      break; }

    // Elephant stable: tall open stalls, two dressed war elephants, sugar cane to eat
    case 'kandang': {
      b.pad(0xa88a54, 0, 0.02, 0.6, 0.52); const h = 0.3; for (let i = 0; i < 4; i++) for (const z of [-0.38, -0.08]) { const x = -0.42 + i * 0.28; b.box(post, x, 0, z, 0.034, h, 0.034); b.box(A ? WHITE : K.rock, x, 0, z, 0.06, 0.04, 0.06); } b.box(A ? WHITE : TEAK2, 0, 0, -0.39, 0.86, 0.2, 0.02); for (let i = 0; i < 3; i++) b.beam(0x9a6638, [-0.42 + i * 0.28, 0.1, -0.08], [-0.14 + i * 0.28, 0.1, -0.08], 0.022);
      elephant(-0.28, -0.24, 0.12, 1.25); elephant(0.0, -0.25, -0.1, 1.3); b.blob(0xe0c460, 0.28, 0.05, -0.26, 0.1, 0.08, 0.08); b.sack(0.36, -0.16); skirt(0, h - 0.01, -0.23, 1.04, 0.5, 0.05, { mat: common }); tiers(0, h + 0.028, -0.23, 0.92, 0.36, 0.17, 2, 0, { mat: common });
      elephant(0.0, 0.24, 1.1, 1.45, true); b.at(0.33, 0, 0.14, 0, () => { b.stilts(0, 0, 0.14, 0.12, 0.2, 2, 2, post); b.box(K.plank, 0, 0.2, 0, 0.2, 0.014, 0.17); b.rail([-0.09, 0.08], [0.09, 0.08], 0.21, 0.045, 3, trim); for (let i = 1; i < 5; i++) b.beam(K.pale, [0.1, i * 0.045, -0.03], [0.1, i * 0.045, 0.03], 0.01); for (const s of [-1, 1]) b.beam(K.pale, [0.1, 0, s * 0.03], [0.1, 0.22, s * 0.03], 0.01); });
      for (let i = 0; i < 6; i++) b.tube(i % 2 ? 0x8fb850 : 0x7aa444, [-0.42, 0.02 + (i > 3 ? 0.03 : 0), 0.18 + (i % 4) * 0.03], [-0.2, 0.02 + (i > 3 ? 0.03 : 0), 0.2 + (i % 4) * 0.03], 0.013, 0.01, 5); b.box(K.wood, -0.3, 0, 0.4, 0.2, 0.05, 0.075, { tx: 1.1, tz: 1.2 }); b.box(K.water, -0.3, 0.045, 0.4, 0.19, 0.008, 0.065); b.fence([[-0.54, 0.0], [-0.5, 0.36], [-0.44, 0.44]], 0.12, trim); b.fence([[0.54, 0.0], [0.5, 0.34], [0.26, 0.46]], 0.12, trim); b.banana(0.48, 0.1, 0.9);
      break; }

    // Blacksmith: open forge under stepped roofs, with giant crossed twin swords as the sign
    case 'pandai': {
      b.pad(0x857766, 0, 0.02, 0.58, 0.5); pavilion(-0.14, -0.13, 0.52, 0.32, 0.19, 0.18, { f: 0.025, nx: 4, n: 2 }); b.box(A ? WHITE : TEAK2, -0.14, 0.02, -0.3, 0.5, 0.15, 0.016);
      b.at(-0.24, 0.02, -0.18, 0, () => { b.box(BRICK, 0, 0, 0, 0.2, 0.08, 0.16); embers(b, 0, 0.09, 0, 0.12, 0.09); b.box(BRICK, 0, 0, -0.14, 0.12, 0.52, 0.09, { tx: 0.72, tz: 0.8 }); b.box(A ? WHITE : 0x8a4a34, 0, 0.51, -0.14, 0.12, 0.03, 0.1); b.box(K.fire, 0, 0.54, -0.14, 0.055, 0.008, 0.045); }); b.at(0.0, 0.02, -0.18, 0, () => { b.tube(TEAK, [0, 0.06, -0.06], [0, 0.06, 0.1], 0.045, 0.045, 9, K.pale); b.beam(K.dark, [0, 0.06, 0.1], [0, 0.06, 0.17], 0.014); b.beam(K.black, [-0.02, 0.05, -0.05], [-0.13, 0.05, -0.02], 0.018); }); anvil(b, 0.02, 0.17, 0.2);
      b.at(0.38, 0, 0.12, -0.3, () => { b.lathe(A ? WHITE : K.stone, 0, 0, 0, [[0.13, 0], [0.125, 0.03], [0.09, 0.035], [0.08, 0.07], [0.001, 0.07]], 8); for (const s of [-1, 1]) { const q = t => [s * (0.15 - t * 0.36 + t * t * 0.08), 0.1 + t * 0.52, s * 0.014]; b.tube(RED, q(0), q(0.24), 0.014, 0.014, 6); b.tube(GOLD, q(0.23), q(0.27), 0.034, 0.034, 8); for (let i = 0; i < 6; i++) { const t0 = 0.27 + i * 0.12, t1 = t0 + 0.12, A0 = q(t0), A1 = q(t1), w0 = 0.022 + i * 0.002, w1 = i === 5 ? 0.002 : 0.024 + i * 0.002; b.quad(V(A0[0] - w0, A0[1], A0[2]), V(A0[0] + w0, A0[1], A0[2]), V(A1[0] + w1, A1[1], A1[2]), V(A1[0] - w1, A1[1], A1[2]), 0xc4cad4, 0.95 + (i % 2) * 0.1); b.quad(V(A0[0] - w0, A0[1], A0[2] - 0.012), V(A0[0] + w0, A0[1], A0[2] - 0.012), V(A1[0] + w1, A1[1], A1[2] - 0.012), V(A1[0] - w1, A1[1], A1[2] - 0.012), 0xaab0bc, 1); } } b.tube(GOLD, [0, 0.33, -0.02], [0, 0.33, 0.03], 0.03, 0.026, 8); b.cyl(TEAK, 0, 0.07, -0.02, 0.016, 0.26, 6); });
      b.at(-0.36, 0, 0.27, 0.35, () => { for (const s of [-1, 1]) b.beam(post, [s * 0.1, 0, 0], [s * 0.1, 0.17, -0.04], 0.016); for (const y of [0.06, 0.15]) b.beam(post, [-0.1, y, -y * 0.2], [0.1, y, -y * 0.2], 0.012); for (let i = 0; i < 5; i++) { const x = -0.076 + i * 0.038; b.box(K.metal, x, 0.05, 0, 0.012, 0.13, 0.006, { rx: -0.2 }); b.box(i % 2 ? GOLD : RED, x, 0.02, 0.006, 0.018, 0.035, 0.012, { rx: -0.2 }); } }); b.jar(-0.14, 0.24, 1.3, 0x9a4a2c); coal(b, 0.26, -0.27); banner(0.5, -0.12, 0.3, RED);
      break; }

    // Dock: warehouse with a stepped gable, long pier, royal barge under its roof and a hoist
    case 'pelabuhan': {
      b.pad(0xcdb482, -0.14, 0, 0.46, 0.54); const f = 0.07; base(-0.3, -0.12, 0.32, 0.52, f); walls(-0.3, f + 0.01, -0.12, 0.28, 0.16, 0.48, { front: 2, back: 2, side: 4 }); skirt(-0.3, f + 0.16, -0.12, 0.46, 0.66, 0.05, { mat: common }); tiers(-0.3, f + 0.2, -0.12, 0.58, 0.32, 0.18, 2, PI / 2, { mat: common });
      pier(b, -0.1, 0.92, -0.22, 0.32, 0.05); pavilion(0.74, -0.22, 0.2, 0.2, 0.13, 0.13, { f: 0.075, n: 2, mat: grand, ry: 0 }); b.at(0.3, 0.067, -0.22, -0.3, () => { b.box(K.dark, 0, 0, 0, 0.13, 0.03, 0.13); for (const s of [-1, 1]) b.beam(TEAK, [s * 0.05, 0.03, 0], [0, 0.42, 0], 0.024); b.beam(TEAK, [-0.12, 0.34, 0], [0.26, 0.5, 0], 0.024); b.tube(K.pale, [0.25, 0.495, 0], [0.25, 0.27, 0], 0.005, 0.005, 4); b.crate(0.25, 0.19, 0, 0.085); b.box(K.stone, -0.13, 0.28, 0, 0.065, 0.06, 0.065); });
      barge(0.84, -0.09, 0.2, 0.74, PI / 2 - 0.12, { roof: true, c: A ? RED : TEAK }); for (const x of [0.62, 0.67, 0.98, 1.03]) b.beam(K.pale, [x, 0.01, 0.27], [x - 0.03, -0.1, 0.38], 0.009);
      b.crate(0.06, 0.068, -0.3, 0.08, 0.2); b.crate(0.14, 0.068, -0.32, 0.07, 0.5); b.crate(0.09, 0.136, -0.31, 0.06, 0.1); for (let i = 0; i < 3; i++) b.jar(0.48 + i * 0.06, -0.32, 1.1, i % 2 ? 0x3a78a8 : 0x9a4a2c, 0.068); for (let i = 0; i < 4; i++) b.sack(-0.22 + (i % 2) * 0.07, 0.34 + (i > 1 ? 0.05 : 0)); banner(0.9, -0.08, 0.34); b.palm(-0.54, 0.32, 0.5, -0.03); if (A) b.cannon(-0.02, 0.36, PI / 2, 1.1);
      break; }

    // Watchtower: sloping tower with a wooden lookout and a layered roof
    case 'menara': {
      b.pad(K.earth, 0, 0, 0.4, 0.36); const H = 0.66;
      if (A) { b.box(BRICK, 0, 0, 0, 0.42, 0.05, 0.42); b.box(WHITE, 0, 0.05, 0, 0.36, H - 0.05, 0.36, { tx: 0.62, tz: 0.62 }); b.box(GOLD, 0, 0.3, 0, 0.318, 0.014, 0.318); b.box(SHADE, 0, H - 0.03, 0, 0.27, 0.03, 0.27); b.box(K.black, 0, 0.05, 0.176, 0.09, 0.15, 0.012); b.box(trim, 0, 0.2, 0.17, 0.12, 0.016, 0.03); for (let i = 0; i < 4; i++) b.at(0, 0.4, 0, i * PI / 2, () => b.box(K.black, 0, 0, 0.143, 0.03, 0.08, 0.01, { rx: -0.1 })); }
      else { const leg = (p, q, y) => { const f = 0.18 - 0.08 * y / H; return [p * f, y, q * f]; }; for (const p of [-1, 1]) for (const q of [-1, 1]) { b.tube(post, leg(p, q, 0), leg(p, q, H), 0.022, 0.018, 6); b.box(K.rock, p * 0.18, 0, q * 0.18, 0.07, 0.03, 0.07); } for (let k = 0; k < 3; k++) { const y0 = 0.02 + k * 0.21, y1 = y0 + 0.2; for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) { b.beam(TEAK, leg(...p, y0), leg(...q, y1), 0.013); b.beam(TEAK2, leg(...p, y1), leg(...q, y1), 0.017); } } for (const s of [-1, 1]) b.beam(K.pale, [s * 0.03, 0, 0.24], [s * 0.03, H, 0.14], 0.011); for (let i = 1; i < 12; i++) b.beam(K.pale, [-0.03, i * 0.055, 0.24 - i * 0.0083], [0.03, i * 0.055, 0.24 - i * 0.0083], 0.008); }
      b.box(TEAK, 0, H, 0, 0.36, 0.024, 0.36); for (const s of [-1, 1]) { b.rail([-0.165, s * 0.165], [0.165, s * 0.165], H + 0.02, 0.06, 6, trim); b.rail([s * 0.165, -0.165], [s * 0.165, 0.165], H + 0.02, 0.06, 6, trim); } colon(0, H + 0.02, 0, 0.24, 0.24, 0.15, 2, 2, post); b.at(0, 0, 0, 0, () => spireRoof(0, H + 0.165, 0, 0.27, 2)); b.tube(0xd8963a, [0, H + 0.12, 0.11], [0, H + 0.12, 0.125], 0.04, 0.036, 12); banner(0.24, 0.26, 0.4); b.bush(-0.26, 0.2, 0.045); b.jar(0.2, 0.32, 0.9, 0x9a4a2c);
      break; }

    // Gate: two white towers with layered roofs, gable over the passage
    case 'pintu': {
      b.pad(0xc0a26c, 0, 0, 0.3, 0.5); const c = A ? WHITE : TEAK;
      for (const s of [-1, 1]) { b.box(A ? BRICK : K.rock, s * 0.28, 0, 0, 0.24, 0.04, 0.28); b.box(c, s * 0.28, 0.04, 0, 0.2, 0.34, 0.24, { tx: 0.86, tz: 0.84 }); b.box(trim, s * 0.28, 0.2, 0, 0.196, 0.012, 0.232); b.box(K.plank, s * 0.28, 0.38, 0, 0.23, 0.016, 0.26); colon(s * 0.28, 0.395, 0, 0.16, 0.19, 0.09, 2, 2); hipRoof(b, { x: s * 0.28, y: 0.48, z: 0, w: 0.31, d: 0.34, h: 0.14, mat: grand, tx: 0.12, tz: 0.12, trim, edge: A ? GREEN : 0 }); b.lathe(trim, s * 0.28, 0.61, 0, [[0.026, 0], [0.012, 0.03], [0.018, 0.045], [0.001, 0.13]], 7); b.shield(s * 0.28, 0.27, 0.116, 0.045, A ? RED : K.yellow); wall([s * 0.39, 0], [s * 0.6, 0], 0.18, 0.08); banner(s * 0.42, 0.13, 0.4); b.at(s * 0.17, 0, 0.12, s * 0.45, () => { b.box(A ? RED : 0x7a4a2c, 0, 0, 0.05, 0.018, 0.24, 0.13); for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) b.box(GOLD, 0, 0.04 + i * 0.075, 0.01 + k * 0.04, 0.03, 0.012, 0.012); }); }
      b.box(c, 0, 0.27, 0, 0.37, 0.07, 0.2); b.box(trim, 0, 0.27, 0, 0.375, 0.014, 0.21); tiers(0, 0.34, 0, 0.42, 0.28, 0.16, 2, 0, {}); gab(0, 0.34, 0.06, 0.2, 0.2, 0.14, -PI / 2, { mat: grand, horn: 0.7 });
      break; }
    case 'kubu': { // round wall post
      b.pad(K.earth, 0, 0, 0.28, 0.28); if (A) { b.cyl(BRICK, 0, 0, 0, 0.21, 0.035, 10); b.cyl(WHITE, 0, 0.035, 0, 0.185, 0.21, 10, 0.165); b.cyl(SHADE, 0, 0.245, 0, 0.185, 0.02, 10); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.box(WHITE, Math.cos(a) * 0.155, 0.265, Math.sin(a) * 0.155, 0.05, 0.05, 0.026, { ry: PI / 2 - a, tx: 0.35 }); } } else { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, e = (i + 0.86) / 10 * TAU; b.stakes([Math.cos(a) * 0.16, Math.sin(a) * 0.16], [Math.cos(e) * 0.16, Math.sin(e) * 0.16], 0.25, 0.023, 0x9a6638); } b.lathe(RED, 0, 0.17, 0, [[0.187, 0], [0.187, 0.024]], 12); b.cyl(K.plank, 0, 0.19, 0, 0.15, 0.016, 10); }
      b.cone(trim, 0, 0.26, 0, 0.05, 0.12, 8); banner(0.04, -0.05, 0.5);
      break; }
    case 'kubuarm': if (A) wall([0.17, 0], [0.61, 0], 0.2, 0.09); else { b.stakes([0.19, 0], [0.59, 0], 0.21, 0.024, 0x9a6638); for (const y of [0.08, 0.16]) b.beam(RED, [0.17, y, 0.03], [0.61, y, 0.03], 0.016); for (let i = 0; i < 3; i++) b.beam(TEAK, [0.25 + i * 0.13, 0, -0.12], [0.25 + i * 0.13, 0.15, -0.02], 0.016); } break;

    // Wonder: the grand palace, a cross of stepped roofs around a golden spire
    case 'wonder': {
      const g = { mat: 'royal', trim: GOLD, gable: RED }; b.pad(0xc8bca0, 0, 0, 0.72, 0.66, 0.02, 12, 0.02); for (const [y, w, d, h] of [[0, 1.18, 0.98, 0.05], [0.05, 1.08, 0.88, 0.05], [0.1, 0.98, 0.78, 0.04]]) { b.box(y === 0.05 ? SHADE : WHITE, 0, y, -0.03, w, h, d, { tx: 0.98, tz: 0.98 }); b.box(GOLD, 0, y + h - 0.012, -0.03, w * 0.99, 0.01, d * 0.99); }
      const y = 0.14, z = -0.05, H = 0.22; b.box(WHITE, 0, y, z, 0.84, H, 0.24); b.box(WHITE, 0, y, z, 0.26, H, 0.66); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { b.box(RED, s * (0.18 + i * 0.075), y + 0.05, z + q * 0.122, 0.034, 0.11, 0.008); b.box(GOLD, s * (0.18 + i * 0.075), y + 0.16, z + q * 0.122, 0.05, 0.026, 0.01, { tx: 0.2 }); } colon(s * 0.35, y, z, 0.28, 0.3, H - 0.01, 5, 2, GOLD); colon(0, y, z + s * 0.3, 0.3, 0.16, H - 0.01, 3, 3, GOLD); }
      hipRoof(b, { x: 0, y: y + H - 0.02, z, w: 1.06, d: 0.44, h: 0.06, mat: 'royal', tx: 0.82, tz: 0.55, trim: GOLD, edge: GREEN }); hipRoof(b, { x: 0, y: y + H - 0.018, z, w: 0.44, d: 0.92, h: 0.06, mat: 'royal', tx: 0.55, tz: 0.82, trim: GOLD, edge: GREEN });
      tiers(0, y + H + 0.03, z, 0.96, 0.32, 0.2, 4, 0, g); tiers(0, y + H + 0.032, z, 0.84, 0.32, 0.2, 4, -PI / 2, { ...g, gable: GOLD });
      b.box(GOLD, 0, y + H + 0.26, z, 0.22, 0.12, 0.22); let yy = y + H + 0.37, w = 0.27; for (let i = 0; i < 5; i++) { hipRoof(b, { x: 0, y: yy, z, w, d: w, h: w * 0.3, mat: i % 2 ? 'gilt' : 'royal', tx: 0.6, tz: 0.6, lift: 0.02, trim: GOLD }); yy += w * 0.29; w *= 0.76; } b.lathe(GOLD, 0, yy, z, [[0.045, 0], [0.05, 0.02], [0.024, 0.05], [0.032, 0.07], [0.014, 0.12], [0.018, 0.135], [0.001, 0.36]], 9);
      b.stairs(0, y, 0.33, 0.2, 7, 0.036, WHITE); for (const s of [-1, 1]) { b.beam(GOLD, [s * 0.112, y + 0.03, 0.33], [s * 0.112, 0.04, 0.58], 0.024); umbrella(s * 0.19, 0.56, 0.5, 1.2); banner(s * 0.32, 0.56, 0.42); elephant(s * 0.46, 0.5, s * -0.3, 0.95, true); bloom(b, s * 0.64, 0.24, 1.05, YELLOW); bloom(b, s * 0.62, -0.38, 0.95, YELLOW); b.box(WHITE, s * 0.42, y, 0.26, 0.1, 0.05, 0.1); b.lathe(GOLD, s * 0.42, y + 0.05, 0.26, [[0.035, 0], [0.04, 0.02], [0.016, 0.05], [0.001, 0.16]], 8); }
      break; }
  }
  return b.geometry();
}
