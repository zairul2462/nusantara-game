// Every place of the map has its own ground, plants and things to find: pirate beach, burnt dragon land, haunted wood, giants' stones,
// tiger bamboo, land of gold, hidden village, the homes of the bosses, and the sea (shore, reef, kelp, deep water).
// Only for the eyes: the rules (js/hex.js) never look at this.
import * as THREE from 'three';
import { Kit, K } from './kit.js';

const PI = Math.PI, TAU = PI * 2, SQ3 = Math.sqrt(3), hash = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
// ground: number for the shader (ground.js). tree: what grows on forest tiles. small: [kind, how many on a tile, chance]. big: one set piece, now and then
export const BIOME = {
  l_lanun: { ground: 1, col: 0xe8d49a, tree: 'palm', small: [['shell', 3, 0.7], ['barrel', 1, 0.4], ['drift', 1, 0.4], ['palm', 1, 0.45]], big: ['hut', 'rowboat', 'hut'] },
  l_naga: { ground: 2, col: 0x4c423e, tree: 'burnt', small: [['obsid', 2, 0.6], ['lava', 1, 0.5], ['burnt', 1, 0.45], ['bones', 1, 0.4]], big: ['ribs', 'obsid2', 'ribs'] },
  l_pokok: { ground: 3, col: 0x55584a, tree: 'dead', small: [['shroom', 3, 0.75], ['dead', 1, 0.5], ['stump', 1, 0.35]], big: ['lantern', 'fence', 'lantern'] },
  l_batu: { ground: 4, col: 0x8b9a68, tree: 'mosstree', small: [['mossrock', 2, 0.7], ['slab', 1, 0.5]], big: ['mono', 'hand', 'mono'] },
  l_rimau: { ground: 5, col: 0xc2ac52, tree: 'bamboo', small: [['tallgrass', 4, 0.9], ['bones', 1, 0.3], ['bamboo', 1, 0.4]], big: ['claw', 'bamboo', 'claw'] },
  l_emas: { ground: 6, col: 0xc09a4c, tree: 'goldtree', small: [['nugget', 2, 0.6], ['coins', 1, 0.6], ['goldtree', 1, 0.25]], big: ['pillar', 'pot', 'pillar'] },
  l_bunian: { ground: 7, col: 0x74c078, tree: 'blossom', small: [['flowers', 4, 0.95], ['teal', 2, 0.5], ['blossom', 1, 0.3]], big: ['arch', 'blossom', 'lamp'] },
  garuda: { ground: 8, col: 0x9a978a, tree: 'pine', small: [['scree', 3, 0.8], ['feather', 1, 0.35], ['pine', 1, 0.3]], big: ['feather'] },
  ogre: { ground: 9, col: 0x6e5a44, tree: 'dead', small: [['bones', 1, 0.6], ['stump', 2, 0.6], ['scree', 1, 0.5]], big: ['spikes'] },
  laut: { ground: 1, col: 0xeadaa4, tree: 'palm', small: [['shell', 4, 0.9], ['palm', 2, 0.6]], big: [] },
};

const MAKE = {
  hut(b) { b.stilts(0, 0, 0.3, 0.24, 0.07, 2, 2); b.room(0, 0.085, 0, 0.32, 0.15, 0.25, { c: 0x9a7044, front: 1, back: 0, side: 1 }); b.roof({ x: 0, y: 0.23, z: 0, len: 0.44, dep: 0.4, h: 0.17, mat: 'attap', horn: 0 }); b.beam(K.wood, [0.03, 0, 0.27], [0.03, 0.09, 0.14], 0.012); b.beam(K.wood, [-0.04, 0, 0.27], [-0.04, 0.09, 0.14], 0.012); b.cyl(K.dark, 0.24, 0, 0.12, 0.008, 0.46, 4); b.box(K.black, 0.3, 0.36, 0.12, 0.12, 0.08, 0.008); b.blob(0xf0e8d8, 0.3, 0.4, 0.127, 0.02, 0.02, 0.006, 0); },
  rowboat(b) { b.at(0, 0.03, 0, 0.6, () => b.boat(0, 0, 0, 0.62, 0, { c: 0x8a5a34, trim: 0x4a2e1c })); b.beam(K.pale, [-0.16, 0.02, 0.2], [0.12, 0.13, -0.05], 0.014); b.beam(K.pale, [0.2, 0.01, 0.16], [-0.06, 0.13, 0.02], 0.014); },
  barrel(b) { for (const [x, z] of [[0, 0], [0.09, 0.03]]) { b.cyl(0x8a5a30, x, 0, z, 0.036, 0.09, 8, 0.036); b.cyl(K.iron, x, 0.028, z, 0.039, 0.01, 8, 0.039); b.cyl(K.iron, x, 0.06, z, 0.039, 0.01, 8, 0.039); } b.box(0xa87a4c, 0.03, 0, -0.1, 0.09, 0.08, 0.08, { ry: 0.4 }); },
  shell(b) { b.lathe(0xf8d8c4, 0, 0, 0, [[0.024, 0], [0.018, 0.012], [0.0005, 0.02]], 7); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.tube(0xf07a4a, [0.09, 0.006, 0.04], [0.09 + Math.cos(a) * 0.034, 0.004, 0.04 + Math.sin(a) * 0.034], 0.01, 0.003, 4); } },
  drift(b) { b.tube(0xc8b494, [-0.16, 0.02, 0], [0.12, 0.025, 0.05], 0.022, 0.012, 6); b.tube(0xbaa684, [0, 0.025, 0.02], [0.06, 0.1, -0.05], 0.012, 0.004, 5); },
  burnt(b) { const c = 0x2a2220; b.tube(c, [0, 0, 0], [0.02, 0.2, 0], 0.032, 0.02, 6); b.tube(c, [0.02, 0.2, 0], [-0.03, 0.36, 0.02], 0.02, 0.006, 5); b.tube(c, [0.015, 0.15, 0], [0.12, 0.27, 0.03], 0.013, 0.004, 4); b.tube(c, [0.015, 0.21, 0], [-0.1, 0.3, -0.04], 0.011, 0.003, 4); b.blob(0xff7a2a, 0.0, 0.045, 0.026, 0.012, 0.028, 0.008, 0.1); b.blob(0xff9a3a, 0.12, 0.27, 0.03, 0.009, 0.009, 0.009, 0); },
  obsid(b) { for (const [x, z, h, r, t] of [[0, 0, 0.24, 0.05, 0.05], [0.07, 0.03, 0.15, 0.038, 0.06], [-0.06, 0.04, 0.12, 0.034, -0.05]]) b.tube(0x2c2830, [x, 0, z], [x + t, h, z], r, 0, 5); },
  obsid2(b) { for (const [x, z, h, r, t] of [[0, 0, 0.55, 0.1, 0.1], [0.16, 0.05, 0.36, 0.075, 0.13], [-0.14, 0.07, 0.3, 0.07, -0.1], [0.04, 0.15, 0.2, 0.06, 0.02]]) { b.tube(0x2c2830, [x, 0, z], [x + t, h, z], r, 0, 6); } b.tube(0xff6a1a, [0.02, 0.02, 0.085], [0.06, 0.3, 0.045], 0.012, 0.003, 4); },
  lava(b) { b.blob(0x3a3230, 0, 0.03, 0, 0.12, 0.07, 0.1, 0.2); b.blob(0xff6a1a, 0.01, 0.06, 0.02, 0.055, 0.04, 0.05, 0.1); b.blob(0xffd05a, 0.01, 0.075, 0.025, 0.025, 0.03, 0.025, 0); },
  ribs(b) { const c = 0xe8dcc0; b.tube(c, [-0.3, 0.05, 0], [0.32, 0.03, 0], 0.03, 0.014, 6); for (let i = 0; i < 5; i++) { const x = -0.24 + i * 0.12, h = 0.3 - Math.abs(i - 1.5) * 0.045; for (const s of [-1, 1]) { b.tube(c, [x, 0.04, 0], [x + 0.01, h * 0.75, s * 0.14], 0.018, 0.014, 5); b.tube(c, [x + 0.01, h * 0.75, s * 0.14], [x + 0.03, h, s * 0.05], 0.014, 0.004, 5); } } b.blob(c, 0.42, 0.06, 0, 0.09, 0.06, 0.07, 0.08); for (const s of [-1, 1]) { b.tube(c, [0.4, 0.1, s * 0.03], [0.32, 0.2, s * 0.08], 0.016, 0.003, 5); b.blob(0x1c1614, 0.46, 0.08, s * 0.045, 0.018, 0.018, 0.012, 0); } },
  bones(b) { const c = 0xefe6d0; b.tube(c, [-0.06, 0.012, 0], [0.06, 0.012, 0.03], 0.009, 0.009, 5); b.tube(c, [-0.03, 0.014, 0.05], [0.05, 0.014, -0.04], 0.008, 0.008, 5); b.blob(c, -0.08, 0.03, -0.03, 0.03, 0.028, 0.032, 0.03); for (const s of [-1, 1]) b.blob(0x1c1614, -0.08 + s * 0.012, 0.034, 0.0, 0.008, 0.009, 0.006, 0); },
  dead(b) { const c = 0x4c4248, d = 0x3a3238; b.tube(c, [0, 0, 0], [-0.04, 0.17, 0.01], 0.04, 0.026, 7); b.tube(c, [-0.04, 0.17, 0.01], [0.03, 0.33, 0], 0.026, 0.014, 6); b.tube(d, [-0.03, 0.18, 0.01], [-0.16, 0.3, 0.03], 0.015, 0.006, 5); b.tube(d, [-0.16, 0.3, 0.03], [-0.13, 0.4, 0.02], 0.006, 0.002, 4); b.tube(d, [0.02, 0.31, 0], [0.14, 0.4, -0.03], 0.011, 0.003, 4); b.tube(d, [0.03, 0.33, 0], [0, 0.47, 0.02], 0.01, 0.002, 4); b.tube(d, [0, 0.03, 0], [0.11, 0, 0.05], 0.018, 0.004, 4); b.tube(d, [0, 0.03, 0], [-0.1, 0, 0.06], 0.018, 0.004, 4); for (const [x, y, z] of [[-0.15, 0.3, 0.03], [0.1, 0.37, -0.02]]) b.tube(0x7a8a5a, [x, y, z], [x, y - 0.13, z], 0.007, 0.001, 3); },
  shroom(b) { for (const [x, z, s] of [[0, 0, 1], [0.05, 0.03, 0.65], [-0.04, 0.04, 0.5]]) { b.cyl(0xe8dcd0, x, 0, z, 0.009 * s, 0.05 * s, 5); b.lathe(0xa466e8, x, 0.045 * s, z, [[0.036 * s, 0], [0.027 * s, 0.018 * s], [0.0005, 0.028 * s]], 8); b.blob(0xe0c0ff, x + 0.012 * s, 0.064 * s, z + 0.012 * s, 0.006 * s, 0.004 * s, 0.006 * s, 0); } },
  teal(b) { for (const [x, z, s] of [[0, 0, 1.1], [0.05, 0.03, 0.7], [-0.045, 0.03, 0.55]]) { b.cyl(0xf4f0e4, x, 0, z, 0.009 * s, 0.055 * s, 5); b.lathe(0x4ae0d0, x, 0.05 * s, z, [[0.034 * s, 0], [0.026 * s, 0.02 * s], [0.0005, 0.032 * s]], 8); } },
  lantern(b) { b.tube(0x3a3030, [0, 0, 0], [0.02, 0.4, 0], 0.016, 0.01, 5); b.tube(0x3a3030, [0.02, 0.4, 0], [0.13, 0.43, 0], 0.01, 0.006, 4); b.beam(K.dark, [0.12, 0.42, 0], [0.12, 0.36, 0], 0.005); b.lathe(0xc890ff, 0.12, 0.27, 0, [[0.015, 0], [0.036, 0.03], [0.032, 0.07], [0.012, 0.09]], 8); b.lathe(K.dark, 0.12, 0.355, 0, [[0.03, 0], [0.0005, 0.02]], 7); for (let i = 0; i < 4; i++) b.blob(0x5a5650, Math.cos(i * 1.7) * 0.06, 0.012, Math.sin(i * 1.7) * 0.06, 0.028, 0.02, 0.028, 0.2); },
  fence(b) { for (let i = 0; i < 6; i++) b.box(i % 2 ? 0x5a4c48 : 0x4a3e3c, -0.25 + i * 0.1, 0, 0.01 * (i % 3), 0.045, 0.16 + (i * 7 % 4) * 0.025, 0.016, { rz: (i % 3 - 1) * 0.14 }); b.beam(0x4a3e3c, [-0.28, 0.1, 0.014], [0.27, 0.075, 0.014], 0.018); },
  stump(b) { b.cyl(0x6a5038, 0, 0, 0, 0.05, 0.07, 8, 0.042, 0xc8a878); b.tube(0x5a4230, [0.03, 0.02, 0], [0.1, 0, 0.03], 0.018, 0.005, 4); b.tube(0x5a4230, [-0.03, 0.02, 0.01], [-0.08, 0, 0.05], 0.018, 0.005, 4); },
  mosstree(b) { b.tube(0x6a5a40, [0, 0, 0], [0.02, 0.18, 0], 0.036, 0.02, 6); b.blob(0x5c8848, 0, 0.27, 0, 0.14, 0.1, 0.14); b.blob(0x7aa85a, 0.05, 0.32, 0.03, 0.09, 0.07, 0.09); b.blob(0x4a7440, -0.08, 0.23, -0.03, 0.085, 0.065, 0.085); for (const [x, z] of [[0.1, 0.05], [-0.09, 0.07], [0.02, 0.12]]) b.tube(0x7a9a58, [x, 0.25, z], [x, 0.12, z], 0.009, 0.001, 3); },
  mossrock(b) { b.blob(0x8a887e, 0, 0.04, 0, 0.1, 0.075, 0.09, 0.2); b.blob(0x7aa04c, 0, 0.09, 0, 0.075, 0.028, 0.065, 0.2); b.blob(0x7e7c74, 0.12, 0.02, 0.04, 0.05, 0.035, 0.045, 0.2); },
  slab(b) { for (const [x, z, w, r] of [[0, 0, 0.17, 0.2], [0.17, 0.06, 0.13, 0.7], [-0.02, 0.17, 0.12, 1.1]]) { b.box(0xa29e90, x, -0.01, z, w, 0.028, w * 0.8, { ry: r }); b.box(0x7ad8b8, x, 0.018, z, w * 0.4, 0.002, 0.012, { ry: r }); } },
  mono(b) { b.box(0x86827a, 0, -0.02, 0, 0.19, 0.6, 0.13, { tx: 0.7, tz: 0.75, rz: 0.06 }); b.blob(0x6a9a42, 0.02, 0.58, 0, 0.075, 0.03, 0.055, 0.2); for (const y of [0.16, 0.27, 0.38]) b.box(0x6af0c0, 0.0, y, 0.066, 0.05, 0.014, 0.01, { rz: y * 3 }); b.box(0x7a766e, 0.2, -0.02, 0.07, 0.12, 0.26, 0.1, { tx: 0.7, rz: -0.12 }); b.blob(0x7aa04c, -0.12, 0.01, 0.08, 0.08, 0.035, 0.06, 0.2); },
  hand(b) { const c = 0x918c80; b.tube(c, [0, -0.03, 0], [0.01, 0.17, 0], 0.09, 0.08, 7); b.blob(c, 0.01, 0.22, 0, 0.11, 0.085, 0.06, 0.1); for (let i = 0; i < 4; i++) { const x = -0.075 + i * 0.055, h = [0.13, 0.17, 0.16, 0.12][i]; b.tube(c, [x, 0.26, 0], [x * 1.4, 0.26 + h * 0.6, 0.02], 0.027, 0.024, 6); b.tube(c, [x * 1.4, 0.26 + h * 0.6, 0.02], [x * 1.5, 0.26 + h, 0.07], 0.024, 0.016, 6); } b.tube(c, [0.09, 0.19, 0.01], [0.18, 0.3, 0.05], 0.03, 0.018, 6); b.blob(0x6a9a42, -0.02, 0.3, -0.03, 0.08, 0.025, 0.04, 0.2); for (const [x, z] of [[-0.12, 0.06], [0.12, 0.07], [0.02, 0.13]]) b.blob(0x7e7a70, x, 0.01, z, 0.055, 0.04, 0.05, 0.2); },
  bamboo(b) { for (let k = 0; k < 6; k++) { const x = Math.cos(k * 2.4) * 0.03 * (1 + k * 0.45), z = Math.sin(k * 2.4) * 0.03 * (1 + k * 0.45), h = 0.4 + (k * 37 % 5) * 0.05, l = 0.05 * Math.cos(k * 2.4); b.tube(k % 2 ? 0x9cbc50 : 0x86a83e, [x, 0, z], [x + l, h, z], 0.012, 0.006, 5); for (let q = 1; q < 4; q++) b.box(0xc8d890, x + l * q / 4, h * q / 4, z, 0.026, 0.006, 0.026); for (let q = 0; q < 3; q++) { const a = q * 2.1 + k; b.tube(0x6f9a38, [x + l * 0.85, h * (0.72 + q * 0.1), z], [x + l + Math.cos(a) * 0.1, h * (0.7 + q * 0.09), z + Math.sin(a) * 0.1], 0.013, 0.001, 3); } } },
  tallgrass(b) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.012 * i ** 0.7; b.tube(i % 3 ? 0xd8bc58 : 0xb89a3c, [Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * (r + 0.05), 0.1 + (i % 4) * 0.022, Math.sin(a) * (r + 0.05)], 0.007, 0.001, 3); } },
  claw(b) { b.blob(0x9a8a6c, 0, 0.12, 0, 0.16, 0.18, 0.12, 0.1); b.blob(0x8a7a5c, 0.15, 0.05, 0.03, 0.1, 0.09, 0.08, 0.15); for (let i = 0; i < 3; i++) b.tube(0x3a2c20, [-0.07 + i * 0.05, 0.22, 0.09], [-0.03 + i * 0.05, 0.06, 0.125], 0.009, 0.003, 4); for (const x of [-0.17, 0.25]) b.at(x, 0, 0.05, 0, () => MAKE.tallgrass(b)); },
  goldtree(b) { b.tube(0x7a5a3a, [0, 0, 0], [0.02, 0.18, 0], 0.03, 0.018, 6); b.blob(0xe0a82e, 0, 0.27, 0, 0.13, 0.1, 0.13); b.blob(0xf2c84a, 0.06, 0.32, 0.04, 0.09, 0.07, 0.09); b.blob(0xc88a24, -0.07, 0.23, -0.04, 0.085, 0.065, 0.085); for (let i = 0; i < 5; i++) b.blob(0xf2c84a, Math.cos(i * 1.4) * 0.13, 0.004, Math.sin(i * 1.4) * 0.13, 0.018, 0.004, 0.014, 0.2); },
  nugget(b) { b.blob(0x8a7c62, 0, 0.035, 0, 0.09, 0.06, 0.08, 0.2); b.blob(0xffc83a, 0.03, 0.065, 0.03, 0.045, 0.035, 0.04, 0.2); b.blob(0xf0b02a, -0.06, 0.04, 0.04, 0.03, 0.026, 0.028, 0.2); },
  coins(b) { b.lathe(0xf0b82c, 0, 0, 0, [[0.09, 0], [0.06, 0.026], [0.025, 0.045], [0.0005, 0.05]], 10); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.05 + i * 0.011; b.cyl(i % 3 ? 0xffd84f : 0xe8a82a, Math.cos(a) * r, 0.002, Math.sin(a) * r, 0.013, 0.006, 7); } },
  pillar(b) { const c = 0xc8bc9c; b.box(c, 0, 0, 0, 0.2, 0.035, 0.2); b.cyl(c, 0, 0.035, 0, 0.062, 0.3, 10, 0.054); b.lathe(K.gold, 0, 0.12, 0, [[0.066, 0], [0.066, 0.022]], 10); b.blob(c, 0.02, 0.34, 0, 0.05, 0.03, 0.05, 0.3); b.at(0.24, 0.045, 0.1, 0.5, () => { b.tube(c, [-0.1, 0, 0], [0.1, 0, 0], 0.052, 0.056, 10); b.tube(K.gold, [0.04, 0, 0], [0.065, 0, 0], 0.06, 0.06, 10); }); },
  pot(b) { b.lathe(0xa85a34, 0, 0, 0, [[0.06, 0], [0.14, 0.09], [0.135, 0.18], [0.08, 0.24], [0.1, 0.27]], 12); b.lathe(0xe6b03c, 0, 0.13, 0, [[0.142, 0], [0.14, 0.02]], 12); b.lathe(0xffd04a, 0, 0.25, 0, [[0.085, 0], [0.04, 0.03], [0.0005, 0.04]], 10); b.at(0.2, 0, 0.09, 0, () => MAKE.coins(b)); },
  blossom(b) { b.tube(0x8a6a5c, [0, 0, 0], [-0.03, 0.15, 0], 0.034, 0.022, 6); b.tube(0x8a6a5c, [-0.03, 0.15, 0], [0.04, 0.27, 0.01], 0.02, 0.01, 5); b.blob(0xffa8d0, 0.03, 0.31, 0, 0.14, 0.09, 0.13); b.blob(0xffc8e4, 0.09, 0.35, 0.05, 0.085, 0.06, 0.08); b.blob(0xf088bc, -0.08, 0.27, -0.03, 0.095, 0.065, 0.09); for (let i = 0; i < 6; i++) b.blob(0xffc0dc, Math.cos(i * 1.1) * (0.1 + i * 0.015), 0.004, Math.sin(i * 1.1) * (0.1 + i * 0.015), 0.013, 0.004, 0.012, 0.2); },
  flowers(b) { const C = [0xff7ab0, 0xffe05a, 0xffffff, 0xb088ff, 0xff9a5a]; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.02 + i * 0.014, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.035 + (i % 3) * 0.013; b.cyl(0x5a9a3e, x, 0, z, 0.004, h, 3); b.blob(C[i % 5], x, h + 0.005, z, 0.014, 0.009, 0.014, 0.1); } },
  arch(b) { for (const s of [-1, 1]) { b.cyl(0xf6f0e2, s * 0.15, 0, 0, 0.022, 0.36, 8); b.lathe(K.gold, s * 0.15, 0.33, 0, [[0.03, 0], [0.026, 0.02]], 8); } b.box(0xf6f0e2, 0, 0.36, 0, 0.4, 0.03, 0.05); b.box(K.gold, 0, 0.392, 0, 0.46, 0.022, 0.065, { tx: 0.8 }); b.beam(K.gold, [-0.13, 0.3, 0], [0.13, 0.3, 0], 0.012); for (let i = 0; i < 6; i++) b.blob(i % 2 ? 0xff9ac8 : 0x6ab04a, (i % 2 ? 1 : -1) * 0.15 + Math.cos(i) * 0.02, 0.06 + i * 0.05, 0.02, 0.03, 0.024, 0.024, 0.2); },
  lamp(b) { b.cyl(0xf6f0e2, 0, 0, 0, 0.014, 0.3, 6); b.lathe(0xfff0a8, 0, 0.3, 0, [[0.018, 0], [0.042, 0.035], [0.034, 0.075], [0.0005, 0.1]], 8); b.lathe(K.gold, 0, 0.295, 0, [[0.03, 0], [0.026, 0.012]], 8); b.at(0.09, 0, 0.05, 0, () => MAKE.flowers(b)); },
  pine(b) { b.tube(0x5a4634, [0, 0, 0], [0.03, 0.4, 0], 0.024, 0.008, 5); for (let i = 0; i < 4; i++) b.cone([0x3f6a4c, 0x4a7856][i % 2], 0.008 + i * 0.009, 0.1 + i * 0.085, 0, 0.12 - i * 0.024, 0.13, 7); },
  scree(b) { for (const [x, z, r] of [[0, 0, 0.08], [0.1, 0.05, 0.05], [-0.08, 0.06, 0.045], [0.03, -0.1, 0.035]]) b.blob(x > 0.05 ? 0xa8a498 : 0x8c887e, x, r * 0.35, z, r, r * 0.75, r * 0.9, 0.25); },
  feather(b) { b.tube(0xf0d890, [0, 0, 0], [0.09, 0.4, 0], 0.012, 0.003, 4); for (let i = 0; i < 6; i++) { const t = 0.3 + i * 0.12, x = 0.09 * t, y = 0.4 * t, w = 0.075 * Math.sin((i + 1) / 7.2 * PI) + 0.02; for (const s of [-1, 1]) b.tube(i > 3 ? 0xffc83a : 0xd8402a, [x, y, 0], [x + s * w, y + 0.075, 0.01], 0.02, 0.003, 4); } },
  spikes(b) { for (let i = 0; i < 6; i++) b.tube(i % 2 ? 0x6a5038 : 0x7a5c40, [-0.28 + i * 0.11, 0, 0], [-0.26 + i * 0.11, 0.24 + (i * 5 % 3) * 0.05, 0.1], 0.026, 0.002, 6); b.beam(0x4a3828, [-0.31, 0.1, 0.045], [0.31, 0.1, 0.045], 0.024); b.blob(0xefe6d0, 0.03, 0.31, 0.11, 0.045, 0.042, 0.045, 0.05); for (const s of [-1, 1]) b.blob(0x1c1614, 0.03 + s * 0.017, 0.315, 0.15, 0.011, 0.012, 0.008, 0); },
  // ordinary land
  peak(b) { const R = [0x8f897c, 0xa39c8d, 0x7c766a, 0x989184], top = (x, z, r, h, c, snow) => { const n = 7, P = [], M = [], o = b.rnd() * 6; for (let i = 0; i < n; i++) { const a = o + i / n * TAU, f = b.rr(0.82, 1.16), g = b.rr(0.42, 0.62); P.push([x + Math.cos(a) * r * f, 0, z + Math.sin(a) * r * f]); M.push([x + Math.cos(a + 0.2) * r * g, h * b.rr(0.42, 0.62), z + Math.sin(a + 0.2) * r * g]); } const T = [x + r * 0.06, h, z], v = q => ({ x: q[0], y: q[1], z: q[2] }), S = M.map(q => q.map((k, i) => k + (T[i] - k) * 0.52)); for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = R[(i + c) % 4]; b.tri(v(P[i]), v(M[i]), v(P[j]), k); b.tri(v(P[j]), v(M[i]), v(M[j]), R[(i + c + 1) % 4]); b.tri(v(M[i]), v(S[i]), v(M[j]), k); b.tri(v(M[j]), v(S[i]), v(S[j]), R[(i + c + 2) % 4]); b.tri(v(S[i]), v(T), v(S[j]), snow ? (i % 2 ? 0xf4f6f6 : 0xe2e8ec) : k); } };
    top(-0.08, -0.12, 0.5, 0.95, 0, true); top(0.3, 0.12, 0.33, 0.55, 1, false); top(-0.36, 0.24, 0.27, 0.36, 2, false); for (const [x, z, r] of [[0.02, 0.46, 0.1], [0.5, -0.22, 0.09], [-0.5, -0.1, 0.1], [0.24, 0.5, 0.06]]) b.blob(R[1], x, r * 0.3, z, r, r * 0.7, r, 0.25); for (const [x, z] of [[-0.12, 0.42], [0.42, 0.42], [-0.56, 0.12], [0.55, 0.05]]) { b.tube(0x5a4634, [x, 0, z], [x, 0.07, z], 0.012, 0.01, 4); b.cone(0x3f6e40, x, 0.04, z, 0.065, 0.12, 6); b.cone(0x4c7e4a, x, 0.1, z, 0.045, 0.1, 6); } },
  bush(b) { b.blob(0x5c9440, 0, 0.04, 0, 0.08, 0.055, 0.075, 0.2); b.blob(0x72ac4c, 0.05, 0.05, 0.03, 0.05, 0.045, 0.05, 0.2); for (let i = 0; i < 4; i++) b.blob(0xf06a5a, Math.cos(i * 1.7) * 0.06, 0.07, Math.sin(i * 1.7) * 0.055, 0.009, 0.009, 0.009, 0); },
  // the sea
  kelp(b) { for (let k = 0; k < 5; k++) { const a = k * 1.26, x = Math.cos(a) * 0.05, z = Math.sin(a) * 0.05, h = 0.26 + (k % 3) * 0.045; b.tube(k % 2 ? 0x5a8a2e : 0x476f26, [x, 0, z], [x * 1.3, h * 0.5, z], 0.012, 0.01, 4); b.tube(k % 2 ? 0x6fa23a : 0x5a8a2e, [x * 1.3, h * 0.5, z], [x * 1.1, h, z * 1.2], 0.01, 0.004, 4); for (let q = 1; q < 5; q++) for (const s of [-1, 1]) b.tube(q % 2 ? 0x8abc44 : 0x6fa23a, [x * 1.2, h * q / 5, z], [x * 1.2 + s * 0.055, h * q / 5 + 0.045, z + 0.018 * s], 0.014, 0.002, 3); } },
  seagrass(b) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.02 * Math.sqrt(i); b.tube(i % 2 ? 0x4f9a5a : 0x6ab868, [Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * (r + 0.03), 0.08 + (i % 3) * 0.025, Math.sin(a) * (r + 0.03)], 0.008, 0.001, 3); } },
  coral(b) { b.blob(0xff7a5a, 0, 0.04, 0, 0.07, 0.055, 0.07, 0.25); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.tube(0xff6a9a, [0.12, 0, 0.02], [0.12 + Math.cos(a) * 0.055, 0.12, 0.02 + Math.sin(a) * 0.055], 0.012, 0.006, 4); } b.tube(0xffc04a, [-0.1, 0, 0.05], [-0.1, 0.1, 0.05], 0.022, 0.03, 7); b.tube(0xffc04a, [-0.06, 0, 0.09], [-0.05, 0.07, 0.09], 0.016, 0.024, 7); b.lathe(0xb070e8, 0.02, 0, 0.13, [[0.012, 0], [0.014, 0.05], [0.06, 0.075], [0.055, 0.08]], 9); },
  searock(b) { b.blob(0x6f7472, 0, 0.12, 0, 0.17, 0.26, 0.15, 0.2); b.blob(0x5f6664, 0.17, 0.06, 0.06, 0.1, 0.16, 0.09, 0.2); b.blob(0x5a8a52, -0.02, 0.33, 0, 0.09, 0.04, 0.08, 0.2); b.blob(0x838884, -0.14, 0.03, 0.09, 0.07, 0.12, 0.07, 0.2); },
  lily(b) { for (const [x, z, r] of [[0, 0, 0.075], [0.13, 0.05, 0.055], [0.03, 0.14, 0.06]]) b.lathe(0x5aa84a, x, 0, z, [[r, 0], [r * 0.9, 0.008], [0.0005, 0.006]], 9); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.tube(0xff9ad0, [0, 0.012, 0], [Math.cos(a) * 0.035, 0.035, Math.sin(a) * 0.035], 0.013, 0.002, 4); } b.blob(0xffe05a, 0, 0.022, 0, 0.01, 0.01, 0.01, 0); },
  reed(b) { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.018 * Math.sqrt(i) * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.24 + (i % 3) * 0.05; b.tube(0x7a9a48, [x, 0, z], [x * 1.4, h, z * 1.4], 0.007, 0.003, 3); if (i % 2) b.cyl(0x7a4a2a, x * 1.35, h - 0.03, z * 1.35, 0.012, 0.055, 5); } },
  mangrove(b) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.tube(0x6a5642, [Math.cos(a) * 0.14, -0.1, Math.sin(a) * 0.14], [Math.cos(a) * 0.03, 0.16, Math.sin(a) * 0.03], 0.012, 0.014, 4); } b.tube(0x6a5642, [0, 0.14, 0], [0.01, 0.27, 0], 0.03, 0.018, 6); b.blob(0x3f7a44, 0, 0.34, 0, 0.16, 0.085, 0.15); b.blob(0x57965a, 0.07, 0.38, 0.04, 0.1, 0.06, 0.1); b.blob(0x376c3c, -0.1, 0.31, -0.03, 0.09, 0.06, 0.09); },
  dolphin(b) { const c = 0x6f8ea6, w = 0xdce8ee; b.tube(c, [-0.02, 0, 0], [0, 0.012, 0.16], 0.052, 0.04, 8); b.tube(c, [0, 0.012, 0.16], [0, 0, 0.25], 0.04, 0.012, 8); b.tube(c, [0, 0, 0.25], [0, -0.004, 0.31], 0.013, 0.007, 6); b.tube(c, [-0.02, 0, 0], [0, 0.0, -0.18], 0.052, 0.014, 8); b.blob(w, 0, -0.02, 0.08, 0.036, 0.034, 0.13, 0); b.tube(c, [0, 0.04, 0.02], [0, 0.11, -0.05], 0.03, 0.003, 4); for (const s of [-1, 1]) { b.tube(c, [0, 0, -0.17], [s * 0.075, 0, -0.24], 0.018, 0.003, 4); b.tube(c, [s * 0.035, -0.015, 0.1], [s * 0.1, -0.05, 0.04], 0.018, 0.003, 4); } },
};
const SWAY = { kelp: 1, seagrass: 0.5, reed: 0.25, tallgrass: 0.3 };
export const hasModel = k => !!MAKE[k];
export function placeModel(k) { const b = new Kit(k.length * 31 + k.charCodeAt(0)); MAKE[k](b); return b.geometry(); }
// plants that move with the water or the wind
export function swayMaterial(time) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.t = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph=instanceMatrix[3].x*2.3+instanceMatrix[3].z*1.7, k=transformed.y*transformed.y*2.6; transformed.x+=sin(t*1.5+ph+transformed.y*5.)*k; transformed.z+=cos(t*1.1+ph)*k*.7;\n#endif'); };
  return m;
}
export const sways = k => !!SWAY[k];

// Which place every tile belongs to. lairs: [[type, hex]]
export function layPlaces(m, lairs) {
  const at = new Array(m.n).fill(null), core = new Uint8Array(m.n), bd = new Float32Array(m.n).fill(99), S = lairs.concat(Object.entries(m.sites));
  for (const [t, h] of S) if (BIOME[t]) for (const i of m.within(h, 3)) { const d = m.dist(i, h), v = d + (d > 1 ? (hash(i + h * 7) - 0.5) * 1.1 : 0) - (t === 'ogre' || t === 'garuda' ? 0.4 : 0); if (v < 2.55 && v < bd[i]) { bd[i] = v; at[i] = t; core[i] = d <= 1 ? 1 : 0; } }
  return { at, core };
}
// steps to the nearest land for water tiles (0 on land)
export function seaSteps(m) { const D = new Uint8Array(m.n).fill(9), q = []; for (let i = 0; i < m.n; i++) if (!m.isWater(i)) { D[i] = 0; q.push(i); } for (let k = 0; k < q.length; k++) for (const j of m.nb(q[k])) if (D[j] > D[q[k]] + 1) { D[j] = D[q[k]] + 1; q.push(j); } return D; }
export const BED = [0, 0xe2d09a, 0xa8c4a0, 0x3a86a0, 0x1b5078, 0x123c62], bedColor = (t, d) => t === 'shallow' ? 0xa3a878 : BED[Math.min(5, d)];

// Colours of the tiles as a small picture: the ground shader mixes the three nearest tiles, so every land flows into the next one
export function tintTexture(m) { const t = new THREE.DataTexture(new Float32Array(m.n * 4), m.W, m.H, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }

// How far every spot of the water is from the shore (red, up to 1), how deep the sea is (green) and if it is a river or a lake (blue)
const corner = (x, z, k) => [x + Math.cos(PI / 6 + k * PI / 3), z + Math.sin(PI / 6 + k * PI / 3)];
function shoreEdges(m, i) { const [x, z] = m.world(i), out = []; for (const j of m.nb(i)) if (!m.isWater(j)) { const [u, w] = m.world(j), a = Math.atan2(w - z, u - x); out.push([x + Math.cos(a - PI / 6), z + Math.sin(a - PI / 6), x + Math.cos(a + PI / 6), z + Math.sin(a + PI / 6)]); } return out; }
function edgeDist(E, x, z) { let b = 1; for (const [ax, az, bx, bz] of E) { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(ax + dx * u - x, az + dz * u - z); if (d < b) b = d; } return b; }
export function shoreTexture(m, D) {
  const [wx, wz] = m.world(m.n - 1), P = 7, W = Math.ceil((wx + 4) * P), H = Math.ceil((wz + 4) * P), A = new Uint8Array(W * H * 4), E = new Map();
  const at = (q, r) => { r = Math.max(0, Math.min(m.H - 1, r)); return Math.max(0, Math.min(m.W - 1, q + ((r - (r & 1)) >> 1))) + r * m.W; };
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) {
    const x = (a + 0.5) / P - 2, z = (b + 0.5) / P - 2, i = m.pick(x, z), o = (b * W + a) * 4; let d = 1; if (i >= 0) { if (!m.isWater(i)) d = 0; else if (D[i] === 1) { let e = E.get(i); if (!e) E.set(i, e = shoreEdges(m, i)); d = edgeDist(e, x, z); } }
    const r = z / 1.5, q = x / SQ3 - r / 2, fq = Math.floor(q), fr = Math.floor(r), u = q - fq, v = r - fr, C = u + v < 1 ? [[fq, fr, 1 - u - v], [fq + 1, fr, u], [fq, fr + 1, v]] : [[fq + 1, fr + 1, u + v - 1], [fq, fr + 1, 1 - u], [fq + 1, fr, 1 - v]]; let g = 0, f = 0; for (const [cq, cr, w] of C) { const j = at(cq, cr); g += w * Math.min(8, D[j]); if (m.terrain[j] === 'shallow') f += w; }
    A[o] = d * 255; A[o + 1] = g / 8 * 255; A[o + 2] = f * 255; A[o + 3] = 255;
  }
  const t = new THREE.DataTexture(A, W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { t, box: new THREE.Vector4(-2, -2, W / P, H / P) };
}
// The beach: the ground runs softly down into the water
export function beachMesh(m, D, mat) {
  const N = 7, P = [], I = [], s = 1 / N;
  for (let i = 0; i < m.n; i++) if (D[i] === 1) {
    const [x, z] = m.world(i), E = shoreEdges(m, i), id = new Map(), bed = m.height[i] + 0.012, [ax, az] = corner(0, 0, 0), [bx, bz] = corner(0, 0, 1);
    for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) if (Math.abs(a + b) <= N) { const px = x + (a * ax + b * bx) * s, pz = z + (a * az + b * bz) * s, d = edgeDist(E, px, pz), w = (Math.sin(px * 5.1 + pz * 2.3) + Math.sin(pz * 6.7 - px * 1.9)) * 0.03, k = Math.max(0, Math.min(1, (d + (d > 0.02 && d < 0.9 ? w : 0)) / 0.8)); id.set(a * 100 + b, P.length / 3); P.push(px, -0.004 + (bed + 0.004) * (k * k * (3 - 2 * k) * 0.55 + k * 0.45), pz); }
    for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) { const p = id.get(a * 100 + b), q = id.get((a + 1) * 100 + b), r = id.get(a * 100 + b + 1), t = id.get((a - 1) * 100 + b + 1); if (p === undefined || r === undefined) continue; if (q !== undefined) I.push(p, r, q); if (t !== undefined) I.push(p, t, r); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.receiveShadow = true; o.frustumCulled = false; return o;
}

// Everything that stands on the tiles. put(kind, hex, dx, dy, dz, size, turn)
export function scatter(m, P, D, put) {
  const zone = (x, z) => 0.5 + 0.25 * (Math.sin(x * 0.31 + 1.3) + Math.sin(z * 0.27 + x * 0.12 + 4)), far = new Map();
  for (let i = 0; i < m.n; i++) {
    let k = 0; const r = () => hash(i * 17.3 + k++ * 5.77), t = m.terrain[i], [x, z] = m.world(i), spread = () => { const a = r() * TAU, q = Math.sqrt(r()) * 0.74; return [Math.cos(a) * q, Math.sin(a) * q]; }, one = (kind, y = 0, s = 1) => { const [u, w] = spread(); put(kind, i, u, y, w, s * (0.85 + r() * 0.35), r() * TAU); };
    if (m.isWater(i)) {
      const d = D[i], by = -m.height[i] - 0.12; // from the bed up to the surface
      if (m.block.has(i)) continue;
      if (t === 'shallow') { if (r() < 0.55) { const [u, w] = spread(); put('lily', i, u * 0.8, by + 0.004, w * 0.8, 0.9 + r() * 0.4, r() * TAU); } for (const j of m.nb(i)) if (!m.isWater(j) && r() < 0.5) { const [a, b] = m.world(j), f = 0.3 + r() * 0.06, v = (r() - 0.5) * 0.5; put('reed', i, (a - x) * f - (b - z) * v * 0.5, 0.06, (b - z) * f + (a - x) * v * 0.5, 0.8 + r() * 0.4, r() * TAU); } continue; }
      const Z = zone(x, z);
      if (d === 1) { for (let q = 0; q < 2; q++) one('seagrass', 0.05, 1.3); if (Z > 0.5) one('coral', 0.05, 1); const wood = m.nb(i).filter(j => m.terrain[j] === 'jungle'); if (wood.length && r() < 0.6) for (let q = 0; q < 2; q++) { const [a, b] = m.world(wood[q % wood.length]), v = (r() - 0.5) * 0.7; put('mangrove', i, (a - x) * 0.33 - (b - z) * v * 0.4, by + 0.02, (b - z) * 0.33 + (a - x) * v * 0.4, 0.9 + r() * 0.3, r() * TAU); } else if (r() < 0.1) one('searock', by - 0.12, 0.9); }
      else if (d <= 3) { if (Z < 0.52) for (let q = 0; q < 7; q++) one('kelp', 0, 1.15); else for (let q = 0; q < 4; q++) one('coral', 0, 1.25); if (r() < 0.05) one('searock', by - 0.1, 1.1); }
      else if (r() < 0.07) one('searock', by - 0.1, 1.25); else if (r() < 0.12) for (let q = 0; q < 5; q++) one('kelp', 0, 1.3);
      continue;
    }
    if (m.sloped(i) || t === 'mountain') continue; const p = P.at[i], B = p && BIOME[p];
    if (t === 'forest' || t === 'jungle') { if (B) { for (let q = 0; q < 6; q++) one(B.tree, 0, B.tree === 'palm' ? 1.05 : 1.1); } if (!B) continue; }
    if (B && t !== 'hills') {
      if (P.lair.has(i)) continue; const wild = t === 'plains';
      for (const [kind, n, chance] of B.small) { if (!wild && MAKE[kind] === MAKE[B.tree]) continue; for (let q = 0; q < n; q++) if (r() < chance * (wild ? 1 : 0.5)) one(kind, 0, 1.1); }
      const c = far.get(p) || 0; if (wild && B.big.length && (P.core[i] ? r() < 0.55 : r() < 0.22)) { far.set(p, c + 1); const a = r() * TAU; put(B.big[c % B.big.length], i, Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, 1.1 + r() * 0.25, (r() - 0.5) * 1.2); }
    } else if (t === 'plains') {
      if (m.coastal(i)) { for (let q = 0; q < 2; q++) if (r() < 0.45) one('shell', 0, 0.9); if (r() < 0.14) one('drift', 0, 1); }
      const Z = zone(x * 1.7 + 5, z * 1.7); if (Z > 0.62) { for (let q = 0; q < 3; q++) if (r() < 0.6) one('flowers', 0, 0.9); } else if (Z < 0.36) { if (r() < 0.55) one('bush', 0, 1); } else if (r() < 0.12) one('scree', 0, 0.8);
    }
  }
}
