// Soldiers, animals, vehicles and townspeople. Every type has four looks:
// 0 village fighters, 1 royal armour, 2 muskets and steam, 3 robots and solar machines.
// Each model is { tint, fixed }: tint takes the player's colour, fixed keeps its own. Front is +z. A person is about 0.21 tall.
import { Kit, K } from './kit.js';

const PI = Math.PI, TAU = PI * 2, W = 0xffffff;
const GOLD = 0xe6b03c, STEEL = 0xaab2bc, IRON = 0x434a52, BRASS = 0xc8923a, GLOW = 0x5af4ff, BODY = 0xf2efe6, DARK = 0x2a323c, LEATHER = 0x6a4426;
const SKIN = { melaka: 0xb57a4c, ayutthaya: 0xc08a5c, japan: 0xd9a77a };
const HAIR = 0x2a221e;
const V = (x, y, z) => ({ x, y, z });
const memo = (fn) => { const c = new Map(); return (...a) => { const k = a.join('|'); if (!c.has(k)) c.set(k, fn(...a)); return c.get(k); }; };

function wheel(f, x, y, z, r, c = K.wood, t = 0.014) { f.tube(c, [x - t / 2, y, z], [x + t / 2, y, z], r, r, 10); f.tube(GOLD, [x - t * 0.7, y, z], [x + t * 0.7, y, z], r * 0.28, r * 0.28, 6); }

// one soldier. o: y (mounted height), sit, s
function man(t, f, k, age, x, z, o = {}) {
  const s = o.s || 1, y = o.y || 0, sk = SKIN[k];
  const B = (kt, c, px, py, pz, w, h, d, q) => kt.box(c, x + px * s, y + py * s, z + pz * s, w * s, h * s, d * s, q);
  if (age === 3) {
    if (!o.sit) for (const q of [-1, 1]) { B(f, DARK, q * 0.02, 0, 0, 0.022, 0.05, 0.026); B(f, BODY, q * 0.02, 0.012, 0.004, 0.028, 0.035, 0.03); }
    B(t, W, 0, 0.055, 0, 0.066, 0.075, 0.044, { tx: 1.25 }); B(f, BODY, 0, 0.085, 0.022, 0.05, 0.036, 0.01); B(f, GLOW, 0, 0.095, 0.028, 0.018, 0.018, 0.004);
    for (const q of [-1, 1]) { f.blob(BODY, x + q * 0.05 * s, y + 0.125 * s, z, 0.022 * s, 0.02 * s, 0.022 * s, 0); B(f, DARK, q * 0.052, 0.06, 0.012, 0.016, 0.055, 0.018); }
    f.blob(BODY, x, y + 0.165 * s, z, 0.027 * s, 0.03 * s, 0.028 * s, 0); B(f, GLOW, 0, 0.162, 0.024, 0.036, 0.011, 0.006);
    if (k === 'melaka') for (const q of [-1, 1]) f.tube(GOLD, [x, y + 0.185 * s, z], [x + q * 0.028 * s, y + 0.225 * s, z], 0.007 * s, 0.002, 4);
    else if (k === 'ayutthaya') f.cone(GOLD, x, y + 0.185 * s, z, 0.018 * s, 0.055 * s, 6); else for (const q of [-1, 1]) f.tube(0xd8483a, [x + q * 0.012 * s, y + 0.18 * s, z + 0.015 * s], [x + q * 0.04 * s, y + 0.215 * s, z + 0.015 * s], 0.006 * s, 0.002, 4);
    return;
  }
  const trous = [0x4a3a2c, 0x3a3230, 0xe8e2d2][age];
  if (!o.sit) for (const q of [-1, 1]) { B(f, trous, q * 0.018, 0.012, 0, 0.026, 0.055, 0.03); B(f, age === 2 ? 0x22201f : sk, q * 0.018, 0, 0.004, 0.024, 0.014, 0.036); }
  if (age === 0) { B(f, sk, 0, 0.078, 0, 0.066, 0.064, 0.044, { tx: 1.14 }); B(t, W, 0, 0.03, 0, 0.082, 0.056, 0.058, { tx: 0.92, tz: 0.9 }); B(t, W, 0.002, 0.07, 0.0235, 0.018, 0.088, 0.005, { rz: 0.62 }); } // bare chest, sarong and sash in the player's colour
  else B(t, W, 0, 0.062, 0, 0.07, 0.08, 0.046, { tx: 1.12 }); // tunic in the player's colour
  if (age === 1) { const ar = k === 'japan' ? 0x34343c : k === 'melaka' ? 0xa4aeb8 : 0xc08a3a; B(f, ar, 0, 0.076, 0.001, 0.07, 0.058, 0.054, { tx: 1.1 }); B(f, GOLD, 0, 0.1, 0.029, 0.022, 0.022, 0.004); for (const q of [-1, 1]) B(f, ar, q * 0.048, 0.112, 0, 0.034, 0.026, 0.048, { rz: q * -0.4 }); B(k === 'melaka' ? f : t, k === 'melaka' ? 0xb8302a : W, 0, 0.02, -0.032, 0.086, 0.118, 0.009, { rx: -0.16, tx: 0.72 }); }
  if (age === 2) { for (const q of [-1, 1]) { B(f, 0xf4ecd8, q * 0.004, 0.066, 0.0245, 0.012, 0.075, 0.004, { rz: q * 0.55 }); B(f, GOLD, q * 0.044, 0.138, 0, 0.022, 0.008, 0.032); } B(f, 0x22201f, 0, 0.066, 0, 0.076, 0.012, 0.05); B(f, LEATHER, 0, 0.08, -0.034, 0.05, 0.045, 0.022); }
  for (const q of [-1, 1]) B(age === 2 ? t : f, age === 2 ? W : sk, q * 0.046, 0.082, 0.012, 0.018, 0.056, 0.022, { rx: 0.35 });
  f.blob(sk, x, y + 0.168 * s, z, 0.027 * s, 0.03 * s, 0.027 * s, 0.02);
  // headgear
  if (age === 2) { if (k === 'japan') { B(t, W, 0, 0.182, 0, 0.056, 0.022, 0.056); B(f, 0x22201f, 0, 0.182, 0.03, 0.05, 0.006, 0.026); } else { B(t, W, 0, 0.182, 0, 0.054, 0.045, 0.054, { tx: 0.86, tz: 0.86 }); B(f, 0x22201f, 0, 0.18, 0.026, 0.05, 0.006, 0.024); B(f, GOLD, 0, 0.196, 0.026, 0.018, 0.018, 0.005); f.blob(k === 'melaka' ? 0xd8483a : 0xf4ecd8, x, y + 0.236 * s, z, 0.01 * s, 0.016 * s, 0.01 * s, 0); } }
  else if (k === 'melaka') { B(t, W, 0, 0.178, 0, 0.06, 0.018, 0.06); f.tube(age ? GOLD : 0x3a2a20, [x - 0.012 * s, y + 0.19 * s, z], [x + 0.032 * s, y + 0.235 * s, z], 0.02 * s, 0.002, 4); }
  else if (k === 'ayutthaya') { f.lathe(age ? GOLD : 0x9b4a2a, x, y + 0.182 * s, z, [[0.032 * s, 0], [0.026 * s, 0.016 * s], [0.009 * s, 0.032 * s], [0.0006, (age ? 0.07 : 0.045) * s]], 7); }
  else if (age) { f.lathe(0x34343c, x, y + 0.172 * s, z, [[0.042 * s, 0], [0.032 * s, 0.014 * s], [0.024 * s, 0.032 * s], [0.0006, 0.038 * s]], 8); for (const q of [-1, 1]) f.tube(GOLD, [x + q * 0.006 * s, y + 0.196 * s, z + 0.026 * s], [x + q * 0.032 * s, y + 0.236 * s, z + 0.028 * s], 0.006 * s, 0.002, 4); }
  else f.cone(0xd0b06c, x, y + 0.184 * s, z, 0.052 * s, 0.026 * s, 9);
}
const spear = (f, x, y, z, h, age) => { f.tube(age === 3 ? BODY : 0x5a3a22, [x, y, z], [x, y + h, z], 0.0045, 0.0045, 4); f.tube(age === 3 ? GLOW : STEEL, [x, y + h, z], [x, y + h + 0.05, z], age ? 0.013 : 0.009, 0, 4); if (age === 1) f.tri(V(x, y + h, z), V(x, y + h - 0.045, z), V(x, y + h - 0.02, z - 0.06), 0xd8483a, 1); };
const rifle = (f, x, y, z, L = 0.17, bay = true, up = 0.3) => { const e = [x, y + L * up, z + L]; f.beam(0x6a4426, [x, y - 0.014, z - 0.05], [x, y + L * up * 0.4, z + L * 0.42], 0.018); f.tube(IRON, [x, y + 0.006, z], [e[0], e[1] + 0.006, e[2]], 0.0055, 0.005, 5); if (bay) f.tube(STEEL, [e[0], e[1] + 0.006, e[2]], [e[0], e[1] + 0.006 + 0.05 * up, e[2] + 0.05], 0.005, 0, 4); };
const ray = (f, x, y, z, L = 0.13) => { f.box(BODY, x, y, z + L * 0.3, 0.02, 0.022, L * 0.8); f.box(GLOW, x, y + 0.022, z + L * 0.3, 0.008, 0.007, L * 0.6); f.tube(GLOW, [x, y + 0.011, z + L * 0.7], [x, y + 0.011, z + L], 0.008, 0.004, 6); };
const blade = (f, x, y, z, k, age) => { const c = age === 3 ? GLOW : STEEL; if (k === 'melaka' && age < 2) { let p = [x, y, z]; for (let i = 0; i < 4; i++) { const q = [x + (i % 2 ? -0.004 : 0.006), y + 0.026 * (i + 1), z + 0.018 * (i + 1)]; f.tube(c, p, q, 0.009 - i * 0.002, 0.007 - i * 0.0022, 4); p = q; } f.beam(GOLD, [x - 0.013, y, z], [x + 0.013, y, z], 0.01); } else { f.tube(c, [x, y, z], [x, y + 0.11, z + 0.055], age === 3 ? 0.009 : 0.0075, 0.003, 4); f.beam(GOLD, [x - 0.016, y, z], [x + 0.016, y, z], 0.01); } };
const shield = (t, f, x, y, z, age, k) => { if (age === 3) { f.quad(V(x - 0.03, y - 0.03, z), V(x + 0.03, y - 0.03, z), V(x + 0.024, y + 0.075, z), V(x - 0.024, y + 0.075, z), GLOW, 1.1); return; } if (age === 2) return; const r = k === 'japan' ? 0.03 : 0.036; (age ? t : f).tube(age ? W : 0x9a6a3a, [x, y, z], [x, y, z + 0.01], r, r * 0.92, 9); f.tube(GOLD, [x, y, z + 0.009], [x, y, z + 0.018], r * 0.36, 0, 6); };

function horse(t, f, age, c) {
  if (age === 3) { // hover bike
    f.tube(BODY, [0, 0.075, -0.13], [0, 0.09, 0.15], 0.036, 0.014, 7); t.box(W, 0, 0.09, 0.02, 0.05, 0.03, 0.14, { tx: 0.7, tz: 0.8 }); f.box(DARK, 0, 0.105, -0.05, 0.04, 0.018, 0.08); f.beam(GOLD, [-0.045, 0.135, 0.07], [0.045, 0.135, 0.07], 0.011);
    for (const z of [-0.12, 0.13]) { f.cyl(BODY, 0, 0.03, z, 0.048, 0.02, 10); f.cyl(GLOW, 0, 0.022, z, 0.036, 0.01, 10); } return 0.075;
  }
  f.horse(0, -0.02, 0, c, 1.22);
  if (age === 1) { t.box(W, 0, 0.062, -0.02, 0.088, 0.085, 0.13, { tx: 0.95 }); f.box(GOLD, 0, 0.06, -0.02, 0.092, 0.012, 0.134); f.box(GOLD, 0, 0.205, 0.145, 0.03, 0.03, 0.05, { rx: 0.5 }); }
  else t.box(W, 0, 0.142, -0.02, 0.082, 0.014, 0.085);
  return 0.105;
}
function elephant(t, f, age) {
  const g = age === 3 ? BODY : 0x857c78, d = age === 3 ? DARK : 0x6f6763;
  for (const x of [-1, 1]) for (const z of [-0.09, 0.075]) { f.cyl(d, x * 0.06, 0, z, 0.032, 0.12, 7, 0.03); if (age === 3) f.cyl(GLOW, x * 0.06, 0.06, z, 0.034, 0.01, 7); }
  f.blob(g, 0, 0.165, -0.01, 0.105, 0.085, 0.15, 0.04); f.blob(g, 0, 0.2, 0.17, 0.062, 0.066, 0.062, 0.04);
  for (const x of [-1, 1]) { f.box(g, x * 0.085, 0.165, 0.145, 0.06, 0.075, 0.012, { ry: x * 0.5 }); f.tube(age === 3 ? GOLD : 0xf4ecd8, [x * 0.03, 0.17, 0.215], [x * 0.045, 0.165, 0.29], 0.01, 0.003, 5); }
  const tr = [[0, 0.19, 0.22], [0, 0.12, 0.25], [0, 0.06, 0.25], [0, 0.035, 0.28]]; for (let i = 0; i < 3; i++) f.tube(g, tr[i], tr[i + 1], 0.024 - i * 0.005, 0.019 - i * 0.005, 6);
  t.box(W, 0, 0.19, -0.02, 0.2, 0.05, 0.17, { tx: 0.7, tz: 0.9 }); f.box(age ? GOLD : 0x8a5a2a, 0, 0.24, -0.02, 0.12, 0.03, 0.14);
  if (age) f.box(GOLD, 0, 0.225, 0.205, 0.06, 0.03, 0.05, { tx: 0.5 }); if (age === 3) f.box(GLOW, 0, 0.205, 0.228, 0.05, 0.01, 0.006); if (age === 2) f.tube(IRON, [0.05, 0.285, -0.02], [0.05, 0.3, 0.14], 0.018, 0.013, 7);
  return 0.235;
}

function banner(t, f, x, z, h, age) { f.cyl(age === 3 ? BODY : 0x4a3020, x, 0, z, 0.006, h, 4); t.quad(V(x, h - 0.12, z), V(x, h - 0.13, z - 0.1), V(x, h - 0.02, z - 0.1), V(x, h - 0.005, z), W, 1, 1.1); f.cone(GOLD, x, h, z, 0.011, 0.025, 4); }

export const unitModel = memo((k, type, age) => {
  const t = new Kit(3), f = new Kit(7);
  switch (type) {
    case 'rakyat': return worker(k, age);
    case 'sword': man(t, f, k, age, 0, 0); if (age === 2) { rifle(f, 0.042, 0.095, 0.02, 0.12, true, 0.5); blade(f, -0.045, 0.05, -0.02, k, 2); } else { blade(f, 0.054, 0.09, 0.03, k, age); shield(t, f, -0.05, 0.1, 0.036, age, k); } break;
    case 'spear': man(t, f, k, age, 0, 0); if (age === 2) rifle(f, 0.044, 0.06, 0.012, 0.15, true, 1.4); else { spear(f, 0.055, 0.02, 0.024, 0.27, age); if (k !== 'japan') shield(t, f, -0.05, 0.1, 0.036, age, k); } break;
    case 'archer':
      man(t, f, k, age, 0, 0);
      if (age < 2) { const n = 6, r = age ? 0.085 : 0.07, p = i => { const a = -1.15 + i / n * 2.3; return [0.03 + Math.cos(a) * 0.028, 0.11 + Math.sin(a) * r, 0.045]; }; for (let i = 0; i < n; i++) f.beam(age ? GOLD : 0x6a4426, p(i), p(i + 1), 0.009); f.beam(0xe8e0d0, p(0), p(n), 0.003); f.tube(0x6a4426, [-0.02, 0.07, -0.032], [-0.035, 0.155, -0.034], 0.014, 0.016, 6); f.beam(0xf4ecd8, [-0.035, 0.15, -0.034], [-0.042, 0.19, -0.036], 0.012); }
      else if (age === 2) { rifle(f, 0.036, 0.13, 0.015, 0.2, false, 0.04); f.tube(BRASS, [0.036, 0.158, 0.03], [0.036, 0.16, 0.085], 0.0075, 0.0075, 6); } else { ray(f, 0.04, 0.108, 0.0, 0.2); f.box(BODY, 0, 0.08, -0.036, 0.05, 0.055, 0.024); f.beam(GLOW, [0.02, 0.13, -0.036], [0.02, 0.215, -0.036], 0.006); } break;
    case 'scout':
      if (age === 2) { // balloon
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, m = i % 2 ? t : f, c = i % 2 ? W : 0xf4ecd8, pr = [[0.03, 0.36], [0.1, 0.43], [0.125, 0.5], [0.1, 0.575], [0.0005, 0.62]]; for (let q = 0; q < 4; q++) { const P = (j, b) => V(Math.cos(b) * pr[j][0], pr[j][1], Math.sin(b) * pr[j][0]), b = a + TAU / 6; m.quad(P(q, a), P(q, b), P(q + 1, b), P(q + 1, a), c, 0.95, 1.05); } }
        f.box(0x9a6a34, 0, 0.21, 0, 0.09, 0.05, 0.09, { tx: 1.15, tz: 1.15 }); for (const x of [-1, 1]) for (const z of [-1, 1]) f.beam(0x5a3a22, [x * 0.045, 0.26, z * 0.045], [x * 0.02, 0.37, z * 0.02], 0.004); f.blob(SKIN[k], 0, 0.3, 0, 0.02, 0.022, 0.02, 0); t.box(W, 0, 0.25, 0, 0.045, 0.035, 0.035); f.tube(BRASS, [0.01, 0.3, 0.015], [0.015, 0.29, 0.08], 0.006, 0.009, 6); }
      else if (age === 3) { f.blob(BODY, 0, 0.24, 0, 0.07, 0.035, 0.07, 0); t.cyl(W, 0, 0.262, 0, 0.045, 0.016, 10, 0.03); f.blob(GLOW, 0, 0.222, 0.05, 0.022, 0.018, 0.022, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) { f.beam(DARK, [0, 0.245, 0], [x * 0.095, 0.255, z * 0.095], 0.012); f.cyl(GLOW, x * 0.095, 0.26, z * 0.095, 0.05, 0.004, 10); f.cyl(DARK, x * 0.095, 0.25, z * 0.095, 0.013, 0.018, 6); } }
      else { const y = horse(t, f, age === 1 ? 0 : age, 0xa07a4c); man(t, f, k, age, 0, -0.03, { y: y - 0.02, s: 0.92 }); banner(t, f, -0.045, -0.06, 0.42, age); } break;
    case 'cavalry': { const el = k === 'ayutthaya', y = el ? elephant(t, f, age) : horse(t, f, age, k === 'japan' ? 0x3a2a24 : 0x8a5a34); man(t, f, k, age, 0, -0.03, { y: y - (el ? 0.0 : 0.02), s: 0.92, sit: el }); if (age === 2) { if (!el) blade(f, 0.05, y + 0.08, 0.0, 'x', 2); } else spear(f, 0.052, y - 0.02, 0.0, 0.3, age); break; }
    case 'siege':
      if (age === 0) { for (const x of [-1, 1]) { for (const z of [-0.09, 0.09]) wheel(f, x * 0.085, 0.04, z, 0.04); f.beam(K.wood, [x * 0.06, 0.05, -0.13], [x * 0.06, 0.05, 0.13], 0.026); f.beam(K.dark, [x * 0.06, 0.05, 0.06], [x * 0.05, 0.2, 0.0], 0.02); f.beam(K.dark, [x * 0.06, 0.05, -0.06], [x * 0.05, 0.2, 0.0], 0.02); } f.beam(K.dark, [-0.07, 0.2, 0], [0.07, 0.2, 0], 0.022); f.beam(K.pale, [0, 0.08, -0.17], [0, 0.31, 0.11], 0.024); f.blob(K.rock, 0, 0.09, -0.17, 0.036); t.box(W, 0, 0.055, 0.1, 0.1, 0.075, 0.01); f.box(K.rock, 0, 0.25, 0.1, 0.06, 0.055, 0.05); }
      else if (age === 1) { for (const x of [-1, 1]) wheel(f, x * 0.075, 0.065, 0, 0.065, 0x8a4a2a, 0.018); f.box(0x8a4a2a, 0, 0.05, -0.05, 0.08, 0.035, 0.22, { rx: -0.1 }); f.tube(BRASS, [0, 0.1, -0.1], [0, 0.145, 0.19], 0.042, 0.028, 9, 0x1c1a1a); for (const q of [0.3, 0.85]) f.tube(GOLD, [0, 0.1 + 0.045 * q, -0.1 + 0.29 * q], [0, 0.103 + 0.045 * q, -0.08 + 0.29 * q], 0.046 - 0.012 * q, 0.046 - 0.012 * q, 9); t.box(W, 0, 0.075, 0.045, 0.15, 0.07, 0.012); }
      else if (age === 2) { // steam tank
        for (const x of [-1, 1]) { f.box(IRON, x * 0.085, 0.008, 0, 0.045, 0.06, 0.28, { tz: 0.82 }); for (let i = 0; i < 4; i++) f.tube(BRASS, [x * 0.1, 0.036, -0.095 + i * 0.063], [x * 0.113, 0.036, -0.095 + i * 0.063], 0.026, 0.026, 8); } t.box(W, 0, 0.055, 0, 0.15, 0.065, 0.25, { tx: 0.8, tz: 0.82 }); f.cyl(IRON, 0, 0.12, 0.01, 0.058, 0.045, 10, 0.05); f.tube(IRON, [0, 0.145, 0.05], [0, 0.155, 0.21], 0.017, 0.014, 8, 0x111111); f.tube(BRASS, [0, 0.154, 0.19], [0, 0.156, 0.215], 0.02, 0.02, 8); for (const x of [-1, 1]) { f.cyl(BRASS, x * 0.035, 0.1, -0.095, 0.012, 0.1, 7); f.cyl(0x1c1a1a, x * 0.035, 0.195, -0.095, 0.014, 0.012, 7); } f.cyl(BRASS, 0, 0.165, 0.01, 0.022, 0.012, 8); for (let i = 0; i < 5; i++) for (const x of [-1, 1]) f.box(GOLD, x * 0.068, 0.085, -0.08 + i * 0.04, 0.012, 0.008, 0.008); }
      else { // solar walker
        for (const x of [-1, 1]) for (const z of [-1, 1]) { f.beam(BODY, [x * 0.05, 0.13, z * 0.05], [x * 0.125, 0.15, z * 0.11], 0.026); f.beam(DARK, [x * 0.125, 0.15, z * 0.11], [x * 0.14, 0.0, z * 0.135], 0.02); f.blob(GLOW, x * 0.125, 0.15, z * 0.11, 0.015, 0.015, 0.015, 0); } t.box(W, 0, 0.115, 0, 0.13, 0.055, 0.18, { tx: 0.75, tz: 0.8 }); f.box(BODY, 0, 0.165, -0.01, 0.075, 0.035, 0.09, { tx: 0.8 }); for (const x of [-1, 1]) { f.tube(BODY, [x * 0.022, 0.185, 0.02], [x * 0.022, 0.205, 0.2], 0.014, 0.01, 7, GLOW); f.box(GLOW, x * 0.022, 0.2, 0.07, 0.006, 0.006, 0.08); } f.quad(V(-0.08, 0.215, -0.05), V(0.08, 0.215, -0.05), V(0.08, 0.255, -0.15), V(-0.08, 0.255, -0.15), 0x24508e, 1.3); } break;
    case 'ship': {
      const sail = (z, h, w, y = 0.1) => { const n = 4; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, bul = q => 0.05 * Math.sin(q * PI); t.quad(V(-w / 2, y + h * a, z + bul(a)), V(w / 2, y + h * a, z + bul(a)), V(w / 2 * (1 - b * 0.25), y + h * b, z + bul(b)), V(-w / 2 * (1 - b * 0.25), y + h * b, z + bul(b)), W, 0.95 + 0.04 * i); f.beam(0x7a5230, [-w / 2, y + h * a, z + bul(a) + 0.004], [w / 2, y + h * a, z + bul(a) + 0.004], 0.006); } };
      if (age === 0) { f.boat(0, -0.05, 0, 0.55, 0, { c: 0x8a5a34 }); f.cyl(0x5a3a22, 0, 0, 0.02, 0.009, 0.42, 5); sail(0.03, 0.27, 0.24); for (const x of [-1, 1]) for (let i = 0; i < 3; i++) f.beam(K.pale, [x * 0.05, 0.03, -0.13 + i * 0.1], [x * 0.16, -0.05, -0.15 + i * 0.1], 0.008); for (let i = 0; i < 3; i++) { t.box(W, 0, 0.01, -0.14 + i * 0.09, 0.034, 0.035, 0.026); f.blob(SKIN[k], 0, 0.06, -0.14 + i * 0.09, 0.015, 0.016, 0.015, 0); } }
      else if (age === 1) { f.boat(0, -0.06, 0, 0.78, 0, { c: k === 'japan' ? 0x4a342a : 0x7a4426, trim: GOLD }); f.box(k === 'japan' ? 0xe8e0cc : 0x9a5a34, 0, 0.03, -0.2, 0.15, 0.08, 0.15); f.roof({ x: 0, y: 0.11, z: -0.2, len: 0.2, dep: 0.2, h: 0.07, ry: PI / 2, mat: k === 'japan' ? 'slate' : k === 'ayutthaya' ? 'siam' : 'iron', trim: GOLD, horn: 0.03 }); for (const [z, h] of [[-0.06, 0.42], [0.17, 0.36]]) { f.cyl(0x5a3a22, 0, 0, z, 0.011, h + 0.12, 5); sail(z + 0.01, h, 0.3, 0.09); } for (const x of [-1, 1]) for (let i = 0; i < 3; i++) f.tube(BRASS, [x * 0.07, 0.045, -0.06 + i * 0.09], [x * 0.14, 0.05, -0.06 + i * 0.09], 0.013, 0.011, 6, 0x1c1a1a); f.cone(GOLD, 0, 0.06, 0.37, 0.018, 0.06, 5); }
      else if (age === 2) { f.boat(0, -0.08, 0, 0.86, 0, { c: IRON, trim: GOLD }); f.box(0x6a7078, 0, 0.0, 0, 0.17, 0.06, 0.48, { tx: 0.85, tz: 0.9 }); t.box(W, 0, 0.055, -0.05, 0.1, 0.07, 0.2); f.box(0xffdf96, 0, 0.09, 0.052, 0.08, 0.02, 0.004); for (const z of [-0.1, 0.0]) { f.cyl(BRASS, 0, 0.12, z, 0.026, 0.13, 8); f.cyl(0x1c1a1a, 0, 0.245, z, 0.029, 0.02, 8); } for (const z of [0.17, -0.21]) { f.cyl(IRON, 0, 0.055, z, 0.045, 0.04, 9); const d = z > 0 ? 1 : -1; for (const x of [-1, 1]) f.tube(IRON, [x * 0.016, 0.078, z], [x * 0.016, 0.092, z + d * 0.14], 0.011, 0.009, 6, 0x111111); } f.cyl(IRON, 0, 0.12, 0.07, 0.005, 0.26, 4); for (const x of [-1, 1]) f.tube(BRASS, [x * 0.09, 0.0, -0.05], [x * 0.115, 0.0, -0.05], 0.085, 0.085, 10); }
      else { for (const x of [-1, 1]) f.boat(x * 0.12, -0.07, 0, 0.66, 0, { c: BODY, trim: GOLD }); f.boat(0, -0.03, 0.04, 0.8, 0, { c: BODY, trim: GLOW }); t.box(W, 0, 0.05, -0.04, 0.24, 0.025, 0.3, { tx: 0.8, tz: 0.8 }); f.blob(0x58c4c8, 0, 0.09, 0.05, 0.05, 0.035, 0.09, 0); for (const z of [-0.12, 0.06]) { const n = 5, p = i => [Math.sin(i / n * PI) * 0.08, 0.07 + i / n * 0.42, z - i * 0.01], w = i => 0.12 * (1 - i / n * 0.8); for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); f.quad(V(a[0], a[1], a[2] - w(i)), V(a[0], a[1], a[2] + w(i)), V(b[0], b[1], b[2] + w(i + 1)), V(b[0], b[1], b[2] - w(i + 1)), 0x24508e, 1.3); f.beam(GOLD, a, b, 0.01); } } f.tube(BODY, [0, 0.09, 0.17], [0, 0.12, 0.36], 0.02, 0.013, 7, GLOW); }
      break; }
    case 'hero': {
      if (k === 'ayutthaya') { const y = elephant(t, f, age); man(t, f, k, Math.max(1, age), 0, -0.03, { y, s: 1.1, sit: true }); spear(f, 0.07, y - 0.05, 0.02, 0.36, Math.max(1, age)); for (const [r, h] of [[0.1, 0.52], [0.07, 0.565], [0.045, 0.605]]) f.cone(GOLD, 0, h, -0.09, r, 0.04, 9); f.cyl(GOLD, 0, y, -0.09, 0.006, 0.3, 4); banner(t, f, -0.1, -0.12, 0.62, age); }
      else { man(t, f, k, Math.max(1, age), 0, 0, { s: 1.45 }); if (k === 'japan') { blade(f, 0.085, 0.13, 0.03, 'x', age); blade(f, -0.085, 0.13, 0.03, 'x', age); f.box(0xd8483a, 0.0, 0.215, -0.05, 0.05, 0.02, 0.09); } else { f.at(0.085, 0.11, 0.03, 0, () => blade(f, 0, 0, 0, k, age), 1.7); shield(t, f, -0.08, 0.15, 0.05, age, k); } banner(t, f, -0.06, -0.07, 0.56, age); f.cyl(GOLD, 0, 0.002, 0, 0.1, 0.006, 14); } break; }
    case 'mecha': {
      const c = k === 'japan' ? 0xb8402e : k === 'ayutthaya' ? 0xe0a83a : BODY; for (const x of [-1, 1]) { f.box(DARK, x * 0.075, 0, 0.012, 0.085, 0.035, 0.13, { tz: 0.8 }); f.beam(DARK, [x * 0.075, 0.03, 0], [x * 0.06, 0.2, 0], 0.05); f.box(c, x * 0.075, 0.045, 0.012, 0.075, 0.09, 0.07, { tx: 0.8 }); f.blob(GLOW, x * 0.07, 0.145, 0.03, 0.02, 0.02, 0.02, 0); }
      f.box(DARK, 0, 0.19, 0, 0.12, 0.05, 0.08); t.box(W, 0, 0.235, 0, 0.19, 0.15, 0.13, { tx: 1.25 }); f.box(c, 0, 0.27, 0.06, 0.13, 0.08, 0.03); f.blob(GLOW, 0, 0.315, 0.09, 0.03, 0.03, 0.015, 0);
      for (const x of [-1, 1]) { f.blob(c, x * 0.155, 0.37, 0, 0.062, 0.055, 0.062, 0.02); f.beam(DARK, [x * 0.165, 0.34, 0], [x * 0.18, 0.21, 0.05], 0.036); f.box(c, x * 0.18, 0.13, 0.07, 0.06, 0.095, 0.07); } f.tube(BODY, [0.18, 0.16, 0.08], [0.18, 0.19, 0.28], 0.032, 0.024, 8, GLOW); f.tube(GLOW, [-0.18, 0.12, 0.09], [-0.18, 0.42, 0.24], 0.014, 0.005, 5); f.beam(GOLD, [-0.21, 0.13, 0.09], [-0.15, 0.13, 0.09], 0.02);
      f.box(c, 0, 0.385, 0.01, 0.075, 0.07, 0.08, { tx: 0.8 }); f.box(GLOW, 0, 0.415, 0.05, 0.055, 0.014, 0.008); if (k === 'ayutthaya') f.lathe(GOLD, 0, 0.455, 0.01, [[0.04, 0], [0.03, 0.02], [0.012, 0.045], [0.0005, 0.12]], 8); else for (const x of [-1, 1]) f.tube(GOLD, [x * 0.02, 0.44, 0.02], [x * 0.075, 0.53, 0.02], 0.013, 0.002, 5);
      for (const x of [-1, 1]) f.quad(V(x * 0.03, 0.27, -0.07), V(x * 0.2, 0.3, -0.12), V(x * 0.27, 0.5, -0.14), V(x * 0.05, 0.4, -0.08), 0x24508e, 1.35); break; }
    default: man(t, f, k, age, 0, 0);
  }
  return { tint: t.geometry(), fixed: f.geometry() };
});

// ---------- townspeople ----------
export const worker = memo((k, age) => {
  const t = new Kit(5), f = new Kit(9), sk = SKIN[k];
  for (const q of [-1, 1]) { f.box(age === 2 ? 0x4a5468 : age === 3 ? DARK : 0x5a4636, q * 0.018, 0.012, 0, 0.026, 0.055, 0.03); f.box(age > 1 ? 0x2a2624 : sk, q * 0.018, 0, 0.004, 0.024, 0.014, 0.036); f.box(sk, q * 0.047, 0.08, 0.014, 0.018, 0.058, 0.022, { rx: 0.4 }); }
  t.box(W, 0, 0.062, 0, 0.072, 0.08, 0.05, { tx: 1.08 }); if (age === 2) { f.box(0x4a5468, 0, 0.06, 0.003, 0.055, 0.05, 0.052); } else if (age < 2) f.box(age ? GOLD : 0xe8dcc0, 0, 0.06, 0, 0.078, 0.016, 0.054);
  f.blob(sk, 0, 0.168, 0, 0.027, 0.03, 0.027, 0.02);
  if (age < 2) f.cone(0xe8c870, 0, 0.18, 0, 0.066, 0.042, 10); else if (age === 2) { f.cyl(0x6a4a32, 0, 0.184, 0, 0.031, 0.022, 8); f.box(0x6a4a32, 0, 0.184, 0.034, 0.045, 0.006, 0.03); } else { f.blob(0xffc83c, 0, 0.184, 0, 0.034, 0.025, 0.036, 0); f.box(GLOW, 0, 0.168, 0.025, 0.04, 0.012, 0.006); }
  const h = age === 3 ? BODY : 0x7a5230; f.beam(h, [0.055, 0.05, 0.0], [0.055, 0.2, 0.07], 0.01); if (age === 3) f.blob(GLOW, 0.055, 0.205, 0.072, 0.014, 0.014, 0.014, 0); else f.box(STEEL, 0.055, 0.185, 0.085, 0.036, 0.01, 0.045, { rx: 0.9 });
  if (age < 2) { f.lathe(0x9a6a34, 0, 0.07, -0.046, [[0.02, 0], [0.028, 0.045]], 7); } else f.box(age === 3 ? BODY : LEATHER, 0, 0.075, -0.038, 0.045, 0.05, 0.026);
  return { tint: t.geometry(), fixed: f.geometry() };
});
// g: 0 man, 1 woman, 2 child
export const citizen = memo((age, g) => {
  const t = new Kit(11 + g), f = new Kit(13 + g), sk = [0xb57a4c, 0xc89468, 0xa86c42][g];
  if (g === 1) { t.lathe(W, 0, 0.006, 0, [[age === 2 ? 0.05 : 0.036, 0], [0.026, 0.075], [0.035, 0.13], [0.012, 0.145]], 8); }
  else { for (const q of [-1, 1]) f.box([0x5a4636, 0x3a3a52, 0x3a3634, 0xe8e6de][age], q * 0.017, 0, 0, 0.025, 0.07, 0.03); t.box(W, 0, 0.062, 0, 0.066, 0.078, 0.044, { tx: 1.1 }); if (age < 2 && g === 0) f.box(age ? GOLD : 0xd8b050, 0, 0.052, 0, 0.074, 0.03, 0.05); }
  for (const q of [-1, 1]) t.box(W, q * 0.043, 0.078, 0.004, 0.017, 0.055, 0.021, { rx: 0.1 });
  f.blob(sk, 0, 0.166, 0, 0.026, 0.029, 0.026, 0.02);
  if (age === 3) { f.blob(g === 1 ? 0xe8b8c8 : HAIR, 0, 0.18, -0.006, 0.029, 0.022, 0.028, 0); f.box(GLOW, 0, 0.078, 0.024, 0.034, 0.006, 0.003); }
  else if (g === 1) { f.blob([0x2a221e, 0xe8a0a8, 0x2a221e][age], 0, 0.176, -0.008, 0.032, 0.03, 0.03, 0.02); if (age === 0) f.lathe(0x9a6a34, 0, 0.198, 0, [[0.024, 0], [0.038, 0.025]], 8), f.blob(0xe89a3a, 0, 0.226, 0, 0.03, 0.016, 0.03, 0.1); if (age === 2) { f.tube(0xd8483a, [0.04, 0.12, 0.02], [0.04, 0.24, 0.0], 0.004, 0.004, 4); f.cone(0xf0d8b0, 0.04, 0.22, 0, 0.07, 0.035, 9); } }
  else { f.blob(HAIR, 0, 0.18, -0.006, 0.028, 0.02, 0.027, 0.02); if (g === 0 && age === 1) f.cyl(0x22201f, 0, 0.184, 0, 0.029, 0.026, 8); if (g === 0 && age === 2) { f.cyl(0x22201f, 0, 0.188, 0, 0.042, 0.006, 9); f.cyl(0x22201f, 0, 0.19, 0, 0.026, 0.042, 9); } if (g === 0 && age === 0) { f.beam(K.bamboo, [-0.1, 0.14, 0], [0.1, 0.14, 0], 0.009); for (const q of [-1, 1]) { f.beam(0xd8c8a0, [q * 0.095, 0.14, 0], [q * 0.095, 0.075, 0], 0.003); f.lathe(0x9a6a34, q * 0.095, 0.045, 0, [[0.018, 0], [0.027, 0.028]], 7); f.blob(q > 0 ? 0x7ab040 : 0xe8843a, q * 0.095, 0.076, 0, 0.022, 0.014, 0.022, 0.1); } } }
  return { tint: t.geometry(), fixed: f.geometry() };
});

// ---------- traffic ----------
const ox = (f, x, z, c = 0xcdbfa8) => { for (const a of [-1, 1]) for (const b of [-0.04, 0.045]) f.box(c, x + a * 0.02, 0, z + b, 0.016, 0.055, 0.018, { s0: 0.6 }); f.box(c, x, 0.045, z, 0.064, 0.058, 0.13, { tx: 0.82 }); f.blob(c, x, 0.108, z + 0.035, 0.024, 0.02, 0.026, 0); f.box(c, x, 0.072, z + 0.088, 0.034, 0.036, 0.055, { rx: 0.45 }); for (const s of [-1, 1]) f.tube(0xf4ecd8, [x + s * 0.012, 0.115, z + 0.082], [x + s * 0.045, 0.15, z + 0.07], 0.006, 0.002, 4); };
export const traffic = memo((name) => {
  const t = new Kit(17), f = new Kit(19);
  switch (name) {
    case 'oxcart': // front of the ox at +z
      ox(f, 0, 0.13); f.beam(K.wood, [0.03, 0.06, 0.17], [0.035, 0.06, -0.05], 0.012); f.beam(K.wood, [-0.03, 0.06, 0.17], [-0.035, 0.06, -0.05], 0.012); for (const x of [-1, 1]) wheel(f, x * 0.068, 0.055, -0.08, 0.055); f.box(K.plank, 0, 0.055, -0.08, 0.11, 0.02, 0.17); for (const x of [-1, 1]) f.box(K.wood, x * 0.054, 0.075, -0.08, 0.008, 0.028, 0.17); for (let i = 0; i < 3; i++) f.sack((i - 1) * 0.03, -0.11 + (i % 2) * 0.04, 0.074, [0xd8c8a0, 0xc8a870, 0xe0d0a8][i]);
      f.roof({ x: 0, y: 0.15, z: -0.1, len: 0.15, dep: 0.15, h: 0.055, ry: PI / 2, mat: 'attap', horn: 0.02 }); for (const x of [-1, 1]) for (const z of [-0.16, -0.04]) f.box(K.dark, x * 0.05, 0.075, z, 0.008, 0.085, 0.008); t.box(W, 0, 0.078, 0.0, 0.04, 0.045, 0.03); f.blob(0xb57a4c, 0, 0.138, 0.0, 0.016, 0.018, 0.016, 0); f.cone(0xe8c870, 0, 0.146, 0, 0.036, 0.022, 8); break;
    case 'carriage': f.horse(0, 0.13, 0, 0x8a5a34, 0.9); for (const x of [-1, 1]) for (const z of [-0.13, -0.02]) wheel(f, x * 0.06, 0.038, z, 0.038, 0xa03a2a); t.box(W, 0, 0.05, -0.08, 0.095, 0.045, 0.14); f.box(GOLD, 0, 0.092, -0.08, 0.102, 0.008, 0.146); for (const x of [-1, 1]) for (const z of [-0.14, -0.03]) f.box(GOLD, x * 0.043, 0.1, z, 0.007, 0.06, 0.007); f.lathe(GOLD, 0, 0.158, -0.085, [[0.075, 0], [0.05, 0.022], [0.015, 0.034], [0.001, 0.07]], 8); f.blob(0xb57a4c, 0, 0.13, -0.085, 0.016, 0.018, 0.016, 0); break;
    case 'porter': t.box(W, 0, 0.06, 0, 0.06, 0.07, 0.04); break;
    case 'loco': // steam engine
      f.box(IRON, 0, 0.035, 0, 0.085, 0.022, 0.29); t.tube(W, [0, 0.095, -0.04], [0, 0.095, 0.13], 0.04, 0.04, 10); f.tube(IRON, [0, 0.095, 0.13], [0, 0.095, 0.142], 0.043, 0.036, 10); for (const z of [0.0, 0.06]) f.tube(BRASS, [0, 0.095, z], [0, 0.095, z + 0.01], 0.043, 0.043, 10); f.cyl(IRON, 0, 0.13, 0.095, 0.013, 0.055, 7); f.cyl(BRASS, 0, 0.18, 0.095, 0.013, 0.02, 7, 0.022); f.blob(BRASS, 0, 0.142, 0.03, 0.018, 0.02, 0.018, 0); t.box(W, 0, 0.055, -0.1, 0.09, 0.08, 0.075); f.box(0xffdf96, 0, 0.095, -0.1, 0.092, 0.028, 0.045); f.box(IRON, 0, 0.135, -0.1, 0.104, 0.01, 0.092); f.box(0xffe8a0, 0, 0.09, 0.143, 0.018, 0.018, 0.006); f.box(0xc83a2a, 0, 0.018, 0.155, 0.09, 0.03, 0.02, { tz: 0.2 }); for (const x of [-1, 1]) { for (const z of [-0.09, -0.02, 0.05]) f.tube(0xc83a2a, [x * 0.036, 0.028, z], [x * 0.048, 0.028, z], 0.028, 0.028, 9); f.tube(0xc83a2a, [x * 0.036, 0.018, 0.11], [x * 0.048, 0.018, 0.11], 0.018, 0.018, 8); f.beam(STEEL, [x * 0.052, 0.028, -0.09], [x * 0.052, 0.028, 0.05], 0.008); } break;
    case 'wagon': f.box(IRON, 0, 0.03, 0, 0.08, 0.014, 0.23); t.box(W, 0, 0.044, 0, 0.09, 0.085, 0.215); f.box(0xffdf96, 0, 0.082, 0, 0.092, 0.028, 0.18); for (let i = 0; i < 5; i++) t.box(W, 0, 0.08, -0.08 + i * 0.04, 0.094, 0.032, 0.008); f.box(0x4a4a50, 0, 0.128, 0, 0.1, 0.014, 0.23, { tx: 0.7 }); for (const x of [-1, 1]) for (const z of [-0.075, 0.075]) f.tube(IRON, [x * 0.034, 0.02, z], [x * 0.044, 0.02, z], 0.02, 0.02, 8); break;
    case 'coal': f.box(IRON, 0, 0.03, 0, 0.08, 0.014, 0.19); f.box(0x6a4a3a, 0, 0.044, 0, 0.08, 0.05, 0.18, { tx: 1.1 }); f.blob(0x1e1c1c, 0, 0.09, 0, 0.036, 0.026, 0.075, 0.25); for (const x of [-1, 1]) for (const z of [-0.06, 0.06]) f.tube(IRON, [x * 0.034, 0.02, z], [x * 0.044, 0.02, z], 0.02, 0.02, 8); break;
    case 'car': // early motor car
      t.box(W, 0, 0.035, 0.0, 0.082, 0.032, 0.17); f.box(IRON, 0, 0.032, 0.0, 0.1, 0.01, 0.15); t.box(W, 0, 0.066, 0.052, 0.06, 0.022, 0.06, { tx: 0.8 }); f.box(BRASS, 0, 0.045, 0.086, 0.05, 0.04, 0.008); f.box(LEATHER, 0, 0.066, -0.035, 0.07, 0.028, 0.07); f.box(0x2a2624, 0, 0.128, -0.035, 0.09, 0.008, 0.1); for (const x of [-1, 1]) { for (const z of [-0.08, 0.014]) f.box(BRASS, x * 0.04, 0.066, z, 0.005, 0.064, 0.005); for (const z of [-0.055, 0.06]) wheel(f, x * 0.052, 0.027, z, 0.027, 0x2a2624, 0.012); f.blob(0xffe8a0, x * 0.03, 0.074, 0.088, 0.009, 0.009, 0.007, 0); } f.blob(0xc89468, 0, 0.108, -0.03, 0.015, 0.017, 0.015, 0); break;
    case 'flycar': t.tube(W, [0, 0.03, -0.09], [0, 0.03, 0.02], 0.036, 0.044, 8); t.tube(W, [0, 0.03, 0.02], [0, 0.024, 0.115], 0.044, 0.008, 8); f.blob(0x3f8fa8, 0, 0.058, 0.0, 0.03, 0.026, 0.055, 0); for (const x of [-1, 1]) { f.box(BODY, x * 0.062, 0.022, -0.045, 0.04, 0.012, 0.075, { rz: x * 0.15 }); f.box(GLOW, x * 0.066, 0.012, -0.045, 0.032, 0.008, 0.07); f.beam(GOLD, [x * 0.078, 0.03, -0.08], [x * 0.095, 0.075, -0.1], 0.01); f.box(0xffffff, x * 0.018, 0.024, 0.095, 0.012, 0.01, 0.01); } f.box(0xff5a4a, 0, 0.03, -0.094, 0.05, 0.01, 0.006); break;
    case 'flybus': t.tube(W, [0, 0.05, -0.17], [0, 0.05, 0.13], 0.05, 0.05, 9); f.tube(0x3f8fa8, [0, 0.05, 0.13], [0, 0.045, 0.19], 0.049, 0.02, 9); f.box(0xbff6ff, 0, 0.05, -0.02, 0.104, 0.024, 0.26); f.quad(V(-0.04, 0.104, -0.15), V(0.04, 0.104, -0.15), V(0.04, 0.104, 0.11), V(-0.04, 0.104, 0.11), 0x24508e, 1.4); for (const x of [-1, 1]) for (const z of [-0.12, 0.09]) { f.cyl(BODY, x * 0.075, 0.03, z, 0.032, 0.014, 10); f.cyl(GLOW, x * 0.075, 0.022, z, 0.026, 0.01, 10); } break;
    case 'maglev': t.box(W, 0, 0.026, 0, 0.088, 0.075, 0.25, { tx: 0.76 }); f.box(0x2f7a90, 0, 0.056, 0, 0.084, 0.024, 0.23); f.box(GLOW, 0, 0.012, 0, 0.07, 0.012, 0.25); f.box(BODY, 0, 0.1, 0, 0.05, 0.01, 0.23); break;
    case 'maglevhead': t.box(W, 0, 0.026, -0.03, 0.088, 0.075, 0.18, { tx: 0.76 }); t.tube(W, [0, 0.058, 0.055], [0, 0.034, 0.17], 0.046, 0.006, 8); f.box(0x2f7a90, 0, 0.062, 0.06, 0.06, 0.022, 0.06, { rx: 0.35 }); f.box(GLOW, 0, 0.012, 0.0, 0.07, 0.012, 0.26); f.box(0x2f7a90, 0, 0.056, -0.04, 0.084, 0.024, 0.15); break;
  }
  return { tint: t.geometry(), fixed: f.geometry() };
});

// ---------- small life ----------
export const prop = memo((name) => {
  const t = new Kit(name.length * 5 + 1), f = new Kit(name.length * 7 + name.charCodeAt(0));
  const tree = (x, z, s = 1, c = [0x5c9a3c, 0x74b04a]) => { f.cyl(0x7a5a3a, x, 0, z, 0.018 * s, 0.13 * s, 5, 0.012 * s); f.blob(c[0], x, 0.19 * s, z, 0.09 * s, 0.075 * s, 0.09 * s); f.blob(c[1], x + 0.03 * s, 0.25 * s, z + 0.02 * s, 0.06 * s, 0.05 * s, 0.06 * s); };
  switch (name) {
    // what villagers carry on the shoulder, on the worker model
    case 'bawapadi': f.blob(0xe0c890, 0, 0.235, -0.01, 0.055, 0.032, 0.042, 0.1); for (let i = 0; i < 5; i++) f.beam(0xe8c040, [-0.03 + i * 0.015, 0.25, 0], [-0.045 + i * 0.022, 0.3, 0.01], 0.008); break;
    case 'bawakayu': for (const [y, z] of [[0.205, 0.012], [0.205, -0.03], [0.238, -0.01]]) f.tube(0x7a5230, [-0.13, y, z], [0.13, y, z], 0.021, 0.019, 7, 0xe0b878); break;
    case 'bawaemas': f.lathe(0x9a6a34, 0, 0.2, 0, [[0.03, 0], [0.05, 0.035]], 8); f.blob(0xffc83a, 0, 0.238, 0, 0.042, 0.028, 0.042, 0.3); break;
    case 'bawabesi': f.lathe(0x6a4a32, 0, 0.2, 0, [[0.03, 0], [0.05, 0.035]], 8); f.blob(0x8a4a3a, 0, 0.238, 0, 0.042, 0.028, 0.042, 0.35); break;
    case 'bawaikan': f.lathe(0x9a6a34, 0, 0.2, 0, [[0.03, 0], [0.054, 0.032]], 8); for (let i = 0; i < 4; i++) f.blob(0xc8d8e4, Math.cos(i * 1.6) * 0.022, 0.24, Math.sin(i * 1.6) * 0.022, 0.036, 0.011, 0.014, 0); break;
    case 'ikan': f.blob(0xd8e6f0, 0, 0, 0, 0.012, 0.018, 0.038, 0); f.tri(V(0, 0, -0.03), V(0, 0.022, -0.06), V(0, -0.022, -0.06), 0x8ab0c8, 1); break;
    case 'ikanbiru': case 'ikanemas': { const g = name === 'ikanemas', A = g ? 0xf08a2c : 0x8fc0e4, B = g ? 0xffd27a : 0xf6fbff, C = g ? 0xd8581c : 0x4a86bc; f.blob(B, 0, -0.004, 0, 0.021, 0.024, 0.066, 0); f.blob(A, 0, 0.007, 0, 0.0195, 0.021, 0.063, 0); f.tri(V(0, 0.002, -0.052), V(0, 0.034, -0.1), V(0, -0.028, -0.1), C, 1); f.tri(V(0, 0.022, 0.026), V(0, 0.05, -0.012), V(0, 0.02, -0.032), C, 1); for (const q of [-1, 1]) f.tri(V(q * 0.016, 0, 0.022), V(q * 0.046, 0.004, -0.008), V(q * 0.016, 0, -0.004), C, 1); break; }
    case 'jala': for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = (i + 1) / 12 * TAU; for (const r of [0.05, 0.1, 0.15]) f.beam(0xf8f4e8, [Math.cos(a) * r, 0.01, Math.sin(a) * r], [Math.cos(c) * r, 0.01, Math.sin(c) * r], r > 0.12 ? 0.011 : 0.005); f.beam(0xf8f4e8, [0, 0.03, 0], [Math.cos(a) * 0.15, 0.01, Math.sin(a) * 0.15], 0.004); } break;
    case 'perahu0': f.boat(0, 0, 0, 0.36, 0, { c: 0x3f9a9a, trim: 0xf6c62e }); for (const z of [-0.09, 0.05]) { t.box(W, 0, 0.035, z, 0.042, 0.05, 0.032); f.blob(0xb57a4c, 0, 0.102, z, 0.018, 0.02, 0.018, 0); f.cone(0xe8c870, 0, 0.112, z, 0.042, 0.027, 9); } f.beam(K.bamboo, [0.02, 0.06, -0.09], [0.13, -0.02, -0.17], 0.009); f.lathe(0x9a6a34, 0, 0.03, -0.02, [[0.02, 0], [0.032, 0.026]], 7); f.blob(0xc8d8e4, 0, 0.06, -0.02, 0.026, 0.012, 0.026, 0.1); break;
    case 'perahu2': f.boat(0, 0, 0, 0.44, 0, { c: 0x8a3a2a, trim: 0xf4ecd4 }); t.box(W, 0, 0.03, -0.08, 0.075, 0.07, 0.09); f.box(0xffdf96, 0, 0.062, -0.034, 0.05, 0.02, 0.004); f.box(0xf4ecd4, 0, 0.1, -0.08, 0.09, 0.01, 0.105); f.cyl(IRON, 0, 0.11, -0.1, 0.014, 0.06, 7); f.cyl(0x5a3a22, 0, 0.02, 0.06, 0.007, 0.17, 5); f.beam(0x5a3a22, [0, 0.16, 0.06], [0, 0.1, 0.18], 0.009); f.blob(0xc8d8e4, 0, 0.045, 0.02, 0.026, 0.014, 0.03, 0.1); break;
    case 'perahu3': f.boat(0, 0, 0, 0.44, 0, { c: BODY, trim: GLOW }); f.blob(0x58c4c8, 0, 0.05, -0.02, 0.036, 0.034, 0.07, 0); t.box(W, 0, 0.035, -0.12, 0.07, 0.03, 0.05); f.beam(GOLD, [0, 0.06, -0.12], [0, 0.18, -0.12], 0.01); f.blob(GLOW, 0, 0.19, -0.12, 0.018, 0.018, 0.018, 0); break;
    // building site
    case 'scaf': for (const x of [-1, 1]) for (const z of [-1, 1]) f.beam(K.bamboo, [x * 0.56, 0, z * 0.48], [x * 0.55, 0.62, z * 0.47], 0.018); for (const y of [0.24, 0.5]) { for (const z of [-1, 1]) f.beam(K.bamboo, [-0.62, y, z * 0.475], [0.62, y, z * 0.475], 0.013); for (const x of [-1, 1]) f.beam(K.bamboo, [x * 0.555, y + 0.01, -0.54], [x * 0.555, y + 0.01, 0.54], 0.013); } for (const x of [-1, 1]) f.beam(K.bamboo, [x * 0.56, 0, -0.48], [x * 0.55, 0.5, 0.48], 0.01); f.box(K.plank, 0, 0.245, 0.48, 1.1, 0.012, 0.09); for (let i = 0; i < 4; i++) f.box(i % 2 ? K.pale : K.plank, 0.66, i * 0.022, 0.1, 0.09, 0.02, 0.3); break;
    case 'chicken': f.blob(0xf4ecd8, 0, 0.026, 0, 0.018, 0.016, 0.025, 0.05); f.box(0xf4ecd8, 0, 0.036, 0.018, 0.014, 0.02, 0.014); f.box(0xd8483a, 0, 0.055, 0.02, 0.005, 0.009, 0.013); f.cone(0xe8a030, 0, 0.044, 0.028, 0.005, 0.01, 4); f.tri(V(0, 0.03, -0.018), V(0, 0.058, -0.036), V(0, 0.028, -0.03), 0x8a5a34, 1); for (const x of [-1, 1]) f.box(0xe8a030, x * 0.007, 0, 0, 0.004, 0.014, 0.004); break;
    case 'goat': for (const a of [-1, 1]) for (const b of [-0.03, 0.03]) f.box(0xe8e0d0, a * 0.014, 0, b, 0.01, 0.042, 0.011); f.box(0xf0e8da, 0, 0.038, 0, 0.044, 0.038, 0.095); f.box(0xf0e8da, 0, 0.066, 0.058, 0.024, 0.032, 0.036, { rx: 0.4 }); for (const s of [-1, 1]) f.tube(0x6a5a48, [s * 0.008, 0.095, 0.058], [s * 0.016, 0.12, 0.036], 0.004, 0.001, 4); break;
    case 'cat': f.box(0xe8984a, 0, 0.012, 0, 0.022, 0.022, 0.05); f.blob(0xe8984a, 0, 0.04, 0.03, 0.014, 0.013, 0.014, 0); f.beam(0xe8984a, [0, 0.03, -0.024], [0, 0.065, -0.035], 0.006); break;
    case 'bird': f.tri(V(0, 0, 0.03), V(0.07, 0.022, -0.01), V(0, 0, -0.02), W, 1); f.tri(V(0, 0, 0.03), V(-0.07, 0.022, -0.01), V(0, 0, -0.02), W, 1); break;
    case 'park0': tree(-0.4, -0.3, 1.5); tree(0.42, -0.2, 1.25); f.palm(-0.45, 0.28, 0.42, 0.08); f.palm(0.1, -0.5, 0.36, -0.06); f.at(0.16, 0, 0.12, 0.3, () => { f.cyl(K.stone, 0, 0, 0, 0.07, 0.06, 9); f.cyl(0x3f7f98, 0, 0.055, 0, 0.055, 0.008, 9); for (const s of [-1, 1]) f.box(K.wood, s * 0.07, 0, 0, 0.012, 0.18, 0.012); f.shed({ x: 0, y: 0.17, z: 0.035, w: 0.18, d: 0.09, h: 0.04 }); f.shed({ x: 0, y: 0.17, z: -0.035, w: 0.18, d: 0.09, h: 0.04, ry: PI }); }); f.at(-0.12, 0, 0.36, -0.25, () => { for (const x of [-0.16, 0.16]) f.box(K.wood, x, 0, 0, 0.01, 0.13, 0.01); f.beam(0xe8e0d0, [-0.16, 0.125, 0], [0.16, 0.125, 0], 0.004); [0xd8483a, 0xf6c62e, 0x3a8ab0, 0xf0e8d8, 0x5c9440].forEach((c, i) => f.box(c, -0.12 + i * 0.06, 0.06, 0, 0.044, 0.064, 0.004)); }); f.bush(0.45, 0.25, 0.05, 0xe07a8a); f.bush(-0.2, -0.2, 0.05); break;
    case 'park1': tree(-0.42, -0.28, 1.4, [0xe89ab0, 0xf4b8c8]); tree(0.42, -0.28, 1.4, [0xe89ab0, 0xf4b8c8]); f.pad(0xd2c6ac, 0, 0.05, 0.3, 0.3, 0.012); f.pad(0x5fb0c0, 0, 0.05, 0.22, 0.22, 0.018); for (let i = 0; i < 4; i++) { f.cyl(0x5a9a4a, Math.cos(i * 1.7) * 0.13, 0.018, 0.05 + Math.sin(i * 1.7) * 0.13, 0.034, 0.005, 8); f.blob(0xf08aa8, Math.cos(i * 1.7) * 0.13, 0.034, 0.05 + Math.sin(i * 1.7) * 0.13, 0.016, 0.014, 0.016); } f.at(0, 0, -0.42, 0, () => { for (const x of [-1, 1]) for (const z of [-1, 1]) f.box(0xb8402e, x * 0.09, 0, z * 0.06, 0.016, 0.16, 0.016); f.box(0xd2c6ac, 0, 0, 0, 0.24, 0.02, 0.18); f.roof({ x: 0, y: 0.16, z: 0, len: 0.25, dep: 0.22, h: 0.12, mat: 'iron', trim: GOLD }); }); f.bush(0.45, 0.2, 0.05, 0xf0c04a); f.bush(-0.45, 0.22, 0.05); break;
    case 'park2': tree(-0.45, -0.25, 1.3); tree(0.45, -0.25, 1.3); tree(0.42, 0.32, 1.1); f.pad(0xc4baa6, 0, 0, 0.32, 0.32, 0.012); f.lathe(K.stone, 0, 0.012, 0, [[0.16, 0], [0.16, 0.035], [0.14, 0.035]], 10); f.cyl(0x7fc4d8, 0, 0.02, 0, 0.14, 0.018, 10); f.lathe(BRASS, 0, 0.03, 0, [[0.03, 0], [0.012, 0.1], [0.06, 0.12]], 8); f.blob(0xd8f4fa, 0, 0.2, 0, 0.022, 0.05, 0.022); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.78, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3; f.at(x, 0, z, PI / 2 - a, () => { f.box(0x7a5230, 0, 0.03, 0, 0.12, 0.01, 0.04); f.box(0x7a5230, 0, 0.045, 0.02, 0.12, 0.03, 0.007); for (const s of [-1, 1]) f.box(IRON, s * 0.045, 0, 0, 0.008, 0.032, 0.036); }); } f.cyl(IRON, -0.4, 0, 0.3, 0.008, 0.2, 5); f.blob(0xffdf96, -0.4, 0.21, 0.3, 0.02, 0.026, 0.02, 0); break;
    case 'park3': for (const [x, z] of [[-0.42, -0.2], [0.42, -0.2], [0, 0.45]]) { f.lathe(BODY, x, 0, z, [[0.05, 0], [0.018, 0.12], [0.03, 0.3]], 8); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; f.beam(GOLD, [x, 0.28, z], [x + Math.cos(a) * 0.12, 0.38, z + Math.sin(a) * 0.12], 0.012); f.blob(i % 2 ? 0x4f9a54 : 0x7ac060, x + Math.cos(a) * 0.11, 0.38, z + Math.sin(a) * 0.11, 0.045, 0.03, 0.045); } f.blob(0xe87ab8, x, 0.38, z, 0.05, 0.035, 0.05); } f.lathe(BODY, 0, 0, 0, [[0.22, 0], [0.22, 0.03], [0.19, 0.03]], 18); f.cyl(0x58c4d8, 0, 0.014, 0, 0.19, 0.012, 18); for (let i = 0; i < 16; i++) f.beam(GLOW, [Math.cos(i / 16 * TAU) * 0.205, 0.035, Math.sin(i / 16 * TAU) * 0.205], [Math.cos((i + 1) / 16 * TAU) * 0.205, 0.035, Math.sin((i + 1) / 16 * TAU) * 0.205], 0.009); f.blob(GLOW, 0, 0.2, 0, 0.05, 0.05, 0.05, 0); for (let i = 0; i < 3; i++) { const a = i * 2.1; f.tube(0xbff6ff, [Math.cos(a) * 0.12, 0.02, Math.sin(a) * 0.12], [0, 0.17, 0], 0.007, 0.004, 5); } break;
    // yard bits beside a building, centred on the spot
    case 'yard0a': f.palm(0, 0, 0.36, 0.05); f.jar(0.05, 0.05, 0.7); break;
    case 'yard0b': f.banana(0, 0, 0.8); f.basket(0.06, 0.05, 0xe89a3a, 0.7); f.crate(-0.05, 0, 0.06, 0.04, 0.4); break;
    case 'yard1a': tree(0, 0, 0.9, [0xe89ab0, 0xf4b8c8]); break;
    case 'yard1b': f.jar(0, 0, 1.1, 0x3a7ab0); f.bush(0.05, 0.04, 0.035, 0xf0c04a); f.palm(-0.03, -0.03, 0.3, 0.04); break;
    case 'yard2a': f.cyl(IRON, 0, 0, 0, 0.007, 0.19, 5); f.blob(0xffdf96, 0, 0.2, 0, 0.018, 0.024, 0.018, 0); f.cone(IRON, 0, 0.215, 0, 0.022, 0.018, 6); break;
    case 'yard2b': f.box(K.stone, 0, 0, 0, 0.07, 0.025, 0.07); tree(0, 0, 0.85); break;
    case 'yard3a': f.lathe(BODY, 0, 0, 0, [[0.035, 0], [0.045, 0.035], [0.038, 0.035]], 10); f.blob(0x5cac54, 0, 0.075, 0, 0.045, 0.05, 0.045); f.blob(0xe87ab8, 0.015, 0.115, 0.01, 0.022, 0.018, 0.022); break;
    case 'yard3b': f.beam(BODY, [0, 0, 0], [0, 0.2, 0], 0.016); f.cyl(BODY, 0, 0.2, 0, 0.035, 0.01, 10); f.cyl(GLOW, 0, 0.193, 0, 0.028, 0.008, 10); break;
  }
  return { tint: t.geometry(), fixed: f.geometry() };
});
