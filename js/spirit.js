// Shamans, ghost thieves and the ward post. Same rules as units.js: { tint, fixed }, front is +z, a person is about 0.21 tall.
import { Kit, K } from './kit.js';
import { isFolk, folkShaman, folkGhost, folkPost, folkBorder } from './folk.js'; // the seven newer nations

const PI = Math.PI, TAU = PI * 2, W = 0xffffff, GOLD = 0xe6b03c, BRASS = 0xc8923a, IRON = 0x434a52, GLOW = 0x5af4ff, BODY = 0xf2efe6, DARK = 0x2a323c, HAIR = 0x201a1c, PURPLE = 0xb98aff, PAPER = 0xfaf4e2, RED = 0xc8342a;
const SKIN = { melaka: 0xa8703f, ayutthaya: 0xc08a5c, japan: 0xe2b48a };
const V = (x, y, z) => ({ x, y, z });

export function shamanModel(k, age) { if (isFolk(k)) return folkShaman(k, age);
  const t = new Kit(3, true), f = new Kit(7, true), sk = SKIN[k], sun = age === 3, orb = sun ? GLOW : k === 'melaka' ? 0x8fe06a : k === 'japan' ? 0xff8a5a : 0xffd24a, wide = k === 'japan' ? 1.18 : 1;
  for (const q of [-1, 1]) f.limb(1, 0.06, q > 0 ? 0 : 0.5, 0.05, () => { f.box(sun ? DARK : sk, q * 0.018, 0, 0.004, 0.024, 0.016, 0.038); f.box(sun ? DARK : 0x4a3a2c, q * 0.018, 0.014, 0, 0.022, 0.045, 0.024); });
  // the long robe
  const base = k === 'melaka' ? t : f, cloth = k === 'melaka' ? W : k === 'japan' ? 0xf6f2ea : sun ? BODY : 0xf0e6cc, trim = sun ? GLOW : age ? GOLD : k === 'melaka' ? 0x3a2a20 : k === 'japan' ? 0x5a3a7a : 0x9b4a2a;
  base.lathe(cloth, 0, 0, 0, [[0.05 * wide, 0.018], [0.038 * wide, 0.06], [0.034, 0.084], [0.042, 0.125], [0.032, 0.142], [0.012, 0.15]], 9);
  f.lathe(trim, 0, 0, 0, [[0.052 * wide, 0.016], [0.05 * wide, 0.027]], 9); f.lathe(trim, 0, 0, 0, [[0.037, 0.08], [0.0375, 0.091]], 9);
  const shawl = k === 'melaka' ? f : t, sc = k === 'melaka' ? (sun ? BODY : age ? 0x2a4a3a : 0x3a3230) : W;
  shawl.beam(sc, [-0.036, 0.143, 0.018], [0.026, 0.088, 0.036], 0.018); shawl.beam(sc, [-0.036, 0.143, -0.018], [0.026, 0.088, -0.034], 0.018); shawl.box(sc, 0.024, 0.036, 0.037, 0.018, 0.054, 0.006);
  for (const q of [-1, 1]) { // sleeves and hands
    base.limb(2, 0.125, q > 0 ? 0 : 0.5, q > 0 ? 0.05 : 0.35, () => { if (k === 'japan') base.box(cloth, q * 0.056, 0.058, 0.014, 0.03, 0.075, 0.046, { tx: 0.6, tz: 0.6, rx: 0.3 }); else base.box(cloth, q * 0.048, 0.082, 0.012, 0.022, 0.056, 0.026, { rx: 0.4 }); });
    f.limb(2, 0.125, q > 0 ? 0 : 0.5, q > 0 ? 0.05 : 0.35, () => f.blob(sk, q * 0.052, 0.082, 0.036, 0.0105, 0.0105, 0.0105, 0));
  }
  f.blob(sk, 0, 0.172, 0, 0.027, 0.031, 0.027, 0.02); for (const q of [-1, 1]) f.box(0x1c1614, q * 0.0105, 0.173, 0.0245, 0.007, 0.005, 0.004);
  const staff = fn => f.limb(2, 0.125, 0, 0.05, () => { f.tube(sun ? BODY : 0x5a3a22, [0.056, 0.004, 0.04], [0.056, 0.26, 0.04], 0.0055, 0.0055, 5); fn(); });
  const lamp = (x, y, z) => { f.cyl(BRASS, x, y, z, 0.013, 0.006, 6); f.cyl(orb, x, y + 0.006, z, 0.01, 0.018, 6); f.cone(BRASS, x, y + 0.024, z, 0.015, 0.012, 6); };
  if (k === 'melaka') { // bomoh: headwrap, white beard, crooked staff, healing pouch
    t.lathe(W, 0, 0.182, 0, [[0.03, 0], [0.036, 0.008], [0.03, 0.02], [0.014, 0.026], [0.0005, 0.027]], 9); f.lathe(trim, 0, 0.181, 0, [[0.032, 0], [0.033, 0.006]], 9); f.tube(age ? GOLD : 0x8a2a22, [0.01, 0.2, 0.014], [0.03, 0.236, 0.008], 0.013, 0.002, 4);
    f.tube(0xeeeae0, [0, 0.162, 0.02], [0, 0.105, 0.044], 0.018, 0.001, 6); f.box(0xeeeae0, 0, 0.16, 0.026, 0.03, 0.006, 0.006);
    staff(() => { f.tube(sun ? BODY : 0x5a3a22, [0.056, 0.255, 0.04], [0.036, 0.285, 0.046], 0.0055, 0.004, 4); f.tube(sun ? BODY : 0x5a3a22, [0.056, 0.255, 0.04], [0.078, 0.282, 0.036], 0.0055, 0.004, 4); if (age === 2) lamp(0.056, 0.262, 0.04); else f.blob(orb, 0.057, 0.283, 0.04, 0.017, 0.017, 0.017, 0); });
    f.blob(0x8a5a34, -0.036, 0.074, 0.022, 0.015, 0.017, 0.013, 0.05);
  } else if (k === 'ayutthaya') { // mor phi: white robe, amulets, staff with coloured cloth
    f.blob(HAIR, 0, 0.184, -0.006, 0.029, 0.022, 0.028, 0.02); f.blob(HAIR, 0, 0.212, -0.008, 0.013, 0.015, 0.013, 0); f.lathe(age ? GOLD : 0xe8e0d0, 0, 0.183, 0, [[0.031, 0], [0.032, 0.007]], 9);
    for (let i = 0; i < 7; i++) { const a = PI * (0.12 + i / 6 * 0.76), r = 0.034; f.blob(i === 3 ? (sun ? GLOW : GOLD) : i % 2 ? 0x8a4a2a : 0xd8b46a, Math.cos(a) * r, 0.142 - Math.sin(a) * 0.028, 0.036, i === 3 ? 0.009 : 0.006, i === 3 ? 0.011 : 0.006, 0.005, 0); }
    staff(() => { f.lathe(sun ? BODY : GOLD, 0.056, 0.258, 0.04, [[0.012, 0], [0.016, 0.01], [0.006, 0.024], [0.0005, 0.05]], 7); if (age === 2) lamp(0.056, 0.215, 0.062); });
    t.limb(2, 0.125, 0, 0.05, () => { for (const [q, z] of [[-1, 0.05], [1, 0.03]]) t.quad(V(0.056 + q * 0.012, 0.15, z), V(0.056 + q * 0.026, 0.155, z), V(0.056 + q * 0.012, 0.245, 0.04), V(0.056, 0.245, 0.04), W, 0.85, 1.05); }); f.limb(2, 0.125, 0, 0.05, () => f.quad(V(0.05, 0.14, 0.062), V(0.064, 0.145, 0.066), V(0.062, 0.24, 0.046), V(0.052, 0.24, 0.046), 0xf2c230, 0.9, 1.05));
  } else { // onmyoji: tall black hat, wide sleeves, paper seals in the air
    f.lathe(HAIR, 0, 0.18, -0.002, [[0.03, 0], [0.03, 0.012], [0.02, 0.018]], 8); f.lathe(sun ? DARK : 0x17151a, 0, 0.19, -0.004, [[0.021, 0], [0.024, 0.02], [0.021, 0.062], [0.006, 0.076], [0.0005, 0.077]], 8); f.box(trim, 0, 0.194, 0.017, 0.03, 0.006, 0.005); if (sun) f.box(GLOW, 0, 0.172, 0.027, 0.036, 0.008, 0.005);
    for (const [x, y, z, a] of [[-0.075, 0.215, 0.03, 0.5], [0.08, 0.235, 0.018, -0.4], [0.0, 0.268, -0.03, 0.1]]) { f.box(sun ? GLOW : PAPER, x, y, z, 0.022, 0.042, 0.003, { ry: a, rz: a * 0.3 }); f.box(RED, x, y + 0.012, z + 0.003, 0.009, 0.018, 0.002, { ry: a, rz: a * 0.3 }); }
    f.limb(2, 0.125, 0, 0.05, () => { if (age === 2) { f.beam(0x5a3a22, [0.056, 0.08, 0.03], [0.056, 0.125, 0.085], 0.006); lamp(0.056, 0.098, 0.088); } else for (let i = 0; i < 4; i++) { const a = -0.7 + i * 0.35, b = a + 0.35, P = (q, r) => V(0.056 + Math.sin(q) * r, 0.082 + Math.cos(q) * r, 0.046); f.tri(P(0, 0), P(a, 0.055), P(b, 0.055), i % 2 ? orb : PAPER, 1); } });
  }
  return { tint: t.geometry(), fixed: f.geometry() };
}

export function ghostModel(k, age) { if (isFolk(k)) return folkGhost(k, age);
  const t = new Kit(5, true), f = new Kit(11, true), eye = age === 3 ? GLOW : 0xff3a2a;
  if (k === 'melaka') { // toyol: a tiny bald thief with big ears
    const sk = 0x9cbc84;
    for (const q of [-1, 1]) { f.limb(1, 0.045, q > 0 ? 0 : 0.5, 0.045, () => { f.box(sk, q * 0.016, 0.008, 0, 0.018, 0.036, 0.019); f.box(sk, q * 0.017, 0, 0.007, 0.021, 0.011, 0.034); }); f.limb(2, 0.085, q > 0 ? 0 : 0.5, 0.5, () => { f.tube(sk, [q * 0.028, 0.086, 0.002], [q * 0.05, 0.06, 0.034], 0.0085, 0.007, 5); f.blob(sk, q * 0.052, 0.058, 0.04, 0.0095, 0.0085, 0.0095, 0); }); }
    f.blob(sk, 0, 0.07, 0, 0.031, 0.03, 0.027, 0.03); t.lathe(W, 0, 0.034, 0, [[0.03, 0], [0.034, 0.02]], 8); t.box(W, 0, 0.022, 0.026, 0.022, 0.03, 0.007);
    f.blob(sk, 0, 0.13, 0.004, 0.046, 0.043, 0.043, 0.02); for (const q of [-1, 1]) { f.tube(0x86a870, [q * 0.038, 0.13, 0], [q * 0.082, 0.152, -0.008], 0.016, 0.001, 5); f.blob(0x1a1512, q * 0.018, 0.133, 0.036, 0.013, 0.014, 0.009, 0); f.blob(eye, q * 0.018, 0.133, 0.043, 0.0075, 0.008, 0.006, 0); if (age) f.lathe(age === 3 ? GLOW : GOLD, q * 0.0165, 0.012, 0.001, [[0.0135, 0], [0.0135, 0.007]], 7); }
    f.box(0x2a2018, 0, 0.108, 0.043, 0.028, 0.005, 0.004); for (const q of [-1, 1]) f.box(W, q * 0.007, 0.106, 0.045, 0.005, 0.007, 0.003);
  } else if (k === 'ayutthaya') { // krasue: a head that flies, with long hair and a tail of light
    const y = 0.25, sk = 0xf0d8c4;
    f.blob(sk, 0, y, 0.004, 0.037, 0.043, 0.037, 0.02); f.blob(HAIR, 0, y + 0.012, -0.012, 0.044, 0.043, 0.04, 0.03);
    for (let i = 0; i < 7; i++) { const a = PI + i / 6 * PI, x = Math.cos(a) * 0.038, z = Math.sin(a) * 0.026 - 0.008, L = 0.11 + (i % 3) * 0.02; f.tube(HAIR, [x, y + 0.012, z], [x * 1.5, y - L * 0.6, z - 0.03], 0.017, 0.012, 4); f.tube(HAIR, [x * 1.5, y - L * 0.6, z - 0.03], [x * 1.2, y - L, z - 0.075], 0.012, 0.001, 4); }
    for (const q of [-1, 1]) { f.blob(0x1a1512, q * 0.015, y + 0.006, 0.035, 0.009, 0.01, 0.006, 0); f.blob(eye, q * 0.015, y + 0.006, 0.04, 0.005, 0.006, 0.004, 0); if (age) f.blob(GOLD, q * 0.038, y - 0.016, 0.008, 0.006, 0.01, 0.006, 0); } f.box(0xa8283a, 0, y - 0.022, 0.037, 0.016, 0.006, 0.004);
    t.lathe(W, 0, y - 0.062, 0, [[0.024, 0], [0.03, 0.02], [0.02, 0.028]], 8); // scarf in the player's colour
    const glow = age === 3 ? GLOW : 0xffc46a; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, P = u => [Math.cos(a + u * 2.4) * 0.018 * (1 - u * 0.5), y - 0.06 - u * 0.15, Math.sin(a + u * 2.4) * 0.018 * (1 - u * 0.5) - u * u * 0.05]; for (let j = 0; j < 4; j++) (i % 2 ? t : f).tube(i % 2 ? W : glow, P(j / 4), P((j + 1) / 4), 0.008 - j * 0.0017, 0.0065 - j * 0.0019, 4); } f.blob(glow, 0, y - 0.09, 0, 0.013, 0.016, 0.013, 0);
  } else { // oni: big red demon with horns and an iron club
    const sk = age === 3 ? 0xd8503e : 0xc8402e, dk = 0xa8301f;
    for (const q of [-1, 1]) f.limb(1, 0.12, q > 0 ? 0 : 0.5, 0.085, () => { f.tube(sk, [q * 0.036, 0.125, 0], [q * 0.042, 0.02, 0], 0.029, 0.021, 6); f.box(dk, q * 0.043, 0, 0.012, 0.044, 0.024, 0.07); f.lathe(age ? GOLD : 0x8a7a6a, q * 0.042, 0.028, 0, [[0.026, 0], [0.026, 0.014]], 7); });
    f.lathe(0xf2b830, 0, 0.095, 0, [[0.082, 0], [0.066, 0.056]], 9); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; f.box(0x2a1c12, Math.cos(a) * 0.075, 0.104, Math.sin(a) * 0.075, 0.012, 0.034, 0.012, { ry: -a, rz: 0.3 }); } // tiger cloth
    t.lathe(W, 0, 0.145, 0, [[0.069, 0], [0.069, 0.018]], 9); t.box(W, 0.02, 0.07, 0.076, 0.03, 0.085, 0.008);
    f.lathe(sk, 0, 0.155, 0, [[0.062, 0], [0.078, 0.06], [0.07, 0.095], [0.02, 0.112]], 9); for (const q of [-1, 1]) { f.box(dk, q * 0.03, 0.198, 0.062, 0.05, 0.034, 0.012, { tx: 0.8, rx: 0.12 }); f.blob(sk, q * 0.092, 0.238, 0, 0.036, 0.034, 0.036, 0); }
    f.blob(sk, 0, 0.297, 0.012, 0.045, 0.046, 0.045, 0.02); for (let i = 0; i < 9; i++) { const a = PI * 0.95 + i / 8 * PI * 1.1; f.tube(age === 3 ? BODY : 0xf0e8d8, [Math.cos(a) * 0.03, 0.312, Math.sin(a) * 0.03], [Math.cos(a) * 0.068, 0.325 - (i % 2) * 0.05, Math.sin(a) * 0.062 - 0.01], 0.022, 0.001, 4); }
    for (const q of [-1, 1]) { f.tube(age === 3 ? GLOW : 0xf6e6b8, [q * 0.02, 0.33, 0.028], [q * 0.034, 0.392, 0.03], 0.012, 0.001, 6); f.blob(0xfff2a0, q * 0.018, 0.302, 0.054, 0.0095, 0.008, 0.006, 0); f.blob(age === 3 ? GLOW : 0x1a1512, q * 0.018, 0.302, 0.059, 0.004, 0.005, 0.004, 0); f.box(0x5a1a12, q * 0.02, 0.314, 0.054, 0.024, 0.007, 0.01, { rz: q * 0.4 }); f.tube(W, [q * 0.015, 0.272, 0.052], [q * 0.018, 0.292, 0.06], 0.006, 0.0005, 4); } f.box(0x3a120c, 0, 0.27, 0.05, 0.044, 0.009, 0.006);
    f.limb(2, 0.225, 0.5, 0.4, () => { f.tube(sk, [-0.1, 0.236, 0], [-0.122, 0.165, 0.02], 0.026, 0.022, 6); f.tube(sk, [-0.122, 0.165, 0.02], [-0.112, 0.12, 0.066], 0.021, 0.017, 6); f.blob(dk, -0.112, 0.116, 0.07, 0.021, 0.021, 0.021, 0); });
    f.limb(2, 0.225, 0, 0.3, () => { f.tube(sk, [0.1, 0.236, 0], [0.126, 0.18, 0.03], 0.026, 0.022, 6); f.tube(sk, [0.126, 0.18, 0.03], [0.12, 0.17, 0.084], 0.021, 0.017, 6); f.blob(dk, 0.12, 0.17, 0.09, 0.021, 0.021, 0.021, 0); const c = age === 3 ? BODY : IRON; f.tube(0x5a3a22, [0.12, 0.13, 0.082], [0.12, 0.2, 0.098], 0.011, 0.011, 6); f.tube(c, [0.12, 0.2, 0.098], [0.12, 0.4, 0.144], 0.019, 0.036, 8); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = j / 4 * TAU + i * 0.5, u = i / 3, r = 0.024 + u * 0.012; f.blob(age === 3 ? GLOW : GOLD, 0.12 + Math.cos(a) * r, 0.24 + u * 0.13, 0.107 + u * 0.03 + Math.sin(a) * r, 0.007, 0.007, 0.007, 0); } });
  }
  return { tint: t.geometry(), fixed: f.geometry() };
}

// Ward post: a tall charm post with a round canopy, bells all around, and a ring of roped stakes
// border post: a small guard house with a roof, a boundary stone and a rope fence. It marks new land.
export function borderPost(k, age) { if (isFolk(k)) return folkBorder(k, age);
  const b = new Kit(61 + age), sun = age === 3, st = age === 2, jp = k === 'japan', wood = sun ? BODY : st ? IRON : { melaka: 0x4d3222, ayutthaya: 0x8a2e24, japan: 0x4a3830 }[k], wall = sun ? 0xf4f1e8 : st ? 0xb4553c : { melaka: 0x9a6236, ayutthaya: 0xb06a3c, japan: 0xe8dfcc }[k], trim = sun ? GLOW : st ? BRASS : age ? GOLD : K.dark, mat = { melaka: ['attap', 'iron', 'tile', 'solar'], ayutthaya: ['attap', 'royal', 'siam', 'solar'], japan: ['kaya', 'slate', 'slate', 'solar'] }[k][age], cloth = { melaka: 0xf2c230, ayutthaya: 0xc8425a, japan: 0x4a5a9a }[k];
  b.pad(sun ? 0xd8dcd8 : 0xa98d60, 0, 0, 0.52);
  // guard house on legs
  const X = -0.12, Z = -0.08, F = 0.16 + age * 0.02, h = 0.17, w = 0.3, d = 0.26;
  if (st || sun || jp) b.box(sun ? 0xdfe3e2 : 0x8d857a, X, 0, Z, w + 0.04, F - 0.02, d + 0.04, { tx: 0.92, tz: 0.92 }); else b.stilts(X, Z, w * 0.94, d * 0.9, F, 3, 2, wood);
  b.box(sun ? 0xf2efe6 : K.plank, X, F - 0.02, Z, w + 0.09, 0.022, d + 0.09); b.box(wall, X, F, Z - d / 2 + 0.012, w, h, 0.022); for (const q of [-1, 1]) { b.box(wall, X + q * (w / 2 - 0.01), F, Z, 0.02, h * 0.5, d); for (const z of [-1, 1]) b.box(wood, X + q * w / 2, F, Z + z * d / 2, 0.028, h, 0.028); } b.box(wall, X - 0.09, F, Z + d / 2, 0.12, h * 0.5, 0.02);
  b.roof({ x: X, y: F + h, z: Z, len: w + 0.16, dep: d + 0.2, h: 0.16, mat, trim, gable: wall, horn: k === 'melaka' ? 0.07 : k === 'ayutthaya' ? 0.05 : 0, flare: k === 'melaka' ? 0.06 : 0.015 }); if (k === 'ayutthaya' && !sun) b.lathe(trim, X, F + h + 0.15, Z, [[0.024, 0], [0.01, 0.025], [0.0005, 0.09]], 7);
  b.stairs(X + 0.07, F - 0.01, Z + d / 2 + 0.045, 0.11, 4, 0.028, sun ? 0xf2efe6 : K.wood);
  // the boundary stone, with a band in the colour of the kingdom
  b.box(sun ? BODY : K.stone, 0.28, 0, 0.2, 0.17, 0.045, 0.17); b.box(sun ? BODY : K.stone, 0.28, 0.045, 0.2, 0.11, 0.26, 0.11, { tx: 0.8, tz: 0.8 }); b.box(cloth, 0.28, 0.17, 0.2, 0.112, 0.035, 0.112); b.cone(trim, 0.28, 0.305, 0.2, 0.062, 0.06, 4);
  // rope fence along the new border
  const P = []; for (let i = 0; i < 7; i++) { const a = -0.5 + i * 0.43; P.push([Math.cos(a) * 0.46, Math.sin(a) * 0.46]); } P.forEach(([x, z], i) => { b.cyl(wood, x, 0, z, 0.015, 0.13, 5, 0.012); const n = P[i + 1]; if (n) b.beam(sun ? GLOW : 0xe0cfa0, [x, 0.105, z], [n[0], 0.105, n[1]], 0.009); });
  // tall banner and a lamp
  b.cyl(wood, 0.24, 0, -0.24, 0.014, 0.66, 6); b.beam(wood, [0.24, 0.63, -0.24], [0.4, 0.63, -0.24], 0.014); b.box(cloth, 0.325, 0.3, -0.24, 0.12, 0.32, 0.008); b.box(sun ? GLOW : PAPER, 0.325, 0.42, -0.24, 0.06, 0.08, 0.014); b.cone(trim, 0.24, 0.66, -0.24, 0.02, 0.05, 5);
  b.blob(sun ? GLOW : 0xffc060, X + 0.12, F + h - 0.03, Z + d / 2 + 0.05, 0.02, 0.026, 0.02, 0);
  if (st) { b.cyl(IRON, X - 0.12, F + h, Z - 0.1, 0.022, 0.24, 7); b.cyl(BRASS, X - 0.12, F + h + 0.24, Z - 0.1, 0.03, 0.02, 7); } if (!sun) { b.crate(-0.3, 0, 0.2, 0.08, 0.3); b.sack(-0.2, 0.27); }
  return b.geometry();
}

export function wardPost(k, age) { if (isFolk(k)) return folkPost(k, age);
  const b = new Kit(17 + age), sun = age === 3, st = age === 2, post = sun ? BODY : st ? IRON : k === 'ayutthaya' ? 0xa8362a : k === 'japan' ? 0x6a4a36 : 0x4d3222, trim = sun ? GLOW : st ? BRASS : GOLD, light = sun ? GLOW : PURPLE, H = 0.62 + age * 0.03;
  const cols = sun ? [BODY, 0xdfe6e6] : { melaka: [0xf2c230, 0x3a7a4a], ayutthaya: [0xe8b04a, 0xc8425a], japan: [0xf4ecd8, 0x4a5a9a] }[k], ring = (r, y, n, fn, o = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + o; fn(Math.cos(a) * r, y, Math.sin(a) * r, i, a); } };
  b.pad(sun ? 0xd8dcd8 : 0xa98d60, 0, 0, 0.48); b.cyl(sun ? BODY : K.stone, 0, 0, 0, 0.17, 0.05, 9); b.cyl(post, 0, 0.05, 0, 0.05, H, sun ? 9 : 7, 0.036); for (const y of [0.09, 0.3, 0.47]) b.lathe(trim, 0, y, 0, [[0.054, 0], [0.056, 0.012], [0.051, 0.024]], 8);
  ring(0.4, 0, 8, (x, y, z, i, a) => { const c = Math.cos(a + TAU / 8) * 0.4, d = Math.sin(a + TAU / 8) * 0.4; b.cyl(sun ? BODY : st ? IRON : K.wood, x, 0, z, 0.017, 0.15, 5, 0.013); b.beam(sun ? GLOW : 0xe0cfa0, [x, 0.12, z], [(x + c) / 2 * 0.98, 0.092, (z + d) / 2 * 0.98], 0.008); b.beam(sun ? GLOW : 0xe0cfa0, [(x + c) / 2 * 0.98, 0.092, (z + d) / 2 * 0.98], [c, 0.12, d], 0.008); b.box(cols[i % 2], x, 0.045, z, 0.026, 0.06, 0.026); }, 0.2);
  // canopy
  const n = 12, y0 = H - 0.05, R = 0.24, two = k === 'ayutthaya' ? 2 : 1; for (let q = 0; q < two; q++) { const r = R * (1 - q * 0.42), y = y0 + q * 0.12, tip = k === 'japan' ? 0.12 : 0.1; for (let i = 0; i < n; i++) { const a = i / n * TAU, e = (i + 1) / n * TAU, P = (g, u, h) => V(Math.cos(g) * u, h, Math.sin(g) * u), c = cols[i % 2]; b.quad(P(a, r, y), P(e, r, y), P(e, r * 0.45, y + tip * 0.68), P(a, r * 0.45, y + tip * 0.68), c, 0.92, 1); b.tri(P(a, r * 0.45, y + tip * 0.68), P(e, r * 0.45, y + tip * 0.68), V(0, y + tip, 0), c, 1.05); b.quad(P(a, r, y - 0.035), P(e, r, y - 0.035), P(e, r, y), P(a, r, y), i % 2 ? cols[0] : trim, 0.85, 1); } }
  const top = y0 + (two - 1) * 0.12 + 0.1; b.blob(light, 0, top + 0.04, 0, 0.032, 0.036, 0.032, 0); b.cone(trim, 0, top + 0.07, 0, 0.014, 0.06, 5);
  ring(R - 0.01, y0 - 0.035, 6, (x, y, z) => { b.beam(K.dark, [x, y, z], [x, y - 0.03, z], 0.006); b.lathe(st ? BRASS : sun ? BODY : GOLD, x, y - 0.078, z, [[0.027, 0], [0.021, 0.016], [0.017, 0.038], [0.005, 0.05]], 7); b.blob(light, x, y - 0.08, z, 0.009, 0.01, 0.009, 0); }, 0.26);
  // what this kingdom hangs on the post
  if (k === 'melaka') ring(0.05, 0.38, 7, (x, y, z, i) => b.blob(i % 2 ? 0x8fc84a : 0xb8d85a, x, y - (i % 2) * 0.03, z, 0.02, 0.019, 0.02, 0.05)); // limes
  else if (k === 'ayutthaya') { for (let i = 0; i < 3; i++) b.lathe([0xf2c230, 0xe85a8a, 0x4a9ac8][i], 0, 0.14 + i * 0.045, 0, [[0.06, 0], [0.064, 0.02], [0.058, 0.04]], 9); }
  else ring(0.06, 0.34, 5, (x, y, z, i, a) => { b.at(x, y, z, PI / 2 - a, () => { b.box(sun ? GLOW : PAPER, 0, 0, 0, 0.044, 0.11, 0.004); b.box(RED, 0, 0.03, 0.004, 0.014, 0.055, 0.003); }); });
  if (st) { b.cyl(IRON, 0.14, 0.0, -0.12, 0.024, 0.2, 7); b.cyl(BRASS, 0.14, 0.2, -0.12, 0.03, 0.018, 7); } if (sun) b.lathe(GLOW, 0, 0.2, 0, [[0.13, 0], [0.135, 0.01], [0.13, 0.02]], 14);
  return b.geometry();
}
