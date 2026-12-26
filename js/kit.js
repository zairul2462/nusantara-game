// Model kit: a tiny mesh builder plus Malay building parts (roofs, stilts, walls, props).
// Everything is triangles with vertex colours, made at load time, so models cost almost no download.
import * as THREE from 'three';

export const K = {
  wood: 0x94623a, dark: 0x4d3222, plank: 0xa87a4c, pale: 0xc79c68, bamboo: 0xd0b06c, attap: 0xb8955a, iron: 0x5e4434, gold: 0xe6b03c,
  earth: 0xa98d60, mud: 0x7d6442, stone: 0xb0a898, rock: 0x8e887c, red: 0xb03a2a, yellow: 0xf6c62e, green: 0x5c9440, leaf: 0x4a8038, white: 0xf0e8d8,
  metal: 0xb4b8c0, black: 0x2a2624, clay: 0xb86a42, water: 0x5fa8b8, glow: 0x66f0ff, fire: 0xff8a2a, blue: 0x3a6ea5,
};
const cache = new Map(), col = h => { let c = cache.get(h); if (!c) { c = new THREE.Color(h); cache.set(h, c); } return c; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), ICO = new THREE.IcosahedronGeometry(1, 0).attributes.position, TAU = Math.PI * 2;
export const ROOF = {
  attap: { c: [0xc09c60, 0xb08a50, 0xa98048], rows: 7, seg: 0.05, drop: 0.012, th: 0.018 },
  iron: { c: [0x70513c, 0x634634, 0x7b5a42], rows: 7, seg: 0.055, drop: 0.005, th: 0.014 },
  tile: { c: [0xb95c3c, 0xa94f33, 0xc56a46], rows: 7, seg: 0.05, drop: 0.004, th: 0.014 },
  gilt: { c: [0xd9a53a, 0xc58f2e, 0xe8b94e], rows: 7, seg: 0.055, drop: 0.004, th: 0.014 },
  siam: { c: [0xc8622c, 0xb9541f, 0x3f8a54], rows: 7, seg: 0.05, drop: 0.004, th: 0.014 },
  slate: { c: [0x4a5260, 0x3e4552, 0x586070], rows: 7, seg: 0.05, drop: 0.004, th: 0.014 },
  clay: { c: [0xb8623a, 0xa8552f, 0xc47046], rows: 7, seg: 0.05, drop: 0.005, th: 0.014 },
  royal: { c: [0xc4502a, 0xb5441f, 0xd2622f], rows: 7, seg: 0.05, drop: 0.004, th: 0.014 },
  kaya: { c: [0xa88e5e, 0x967c4c, 0xb89c68], rows: 6, seg: 0.045, drop: 0.014, th: 0.036 },
  board: { c: [0x86745a, 0x75644c, 0x958266], rows: 6, seg: 0.06, drop: 0.006, th: 0.014 },
  sky: { c: [0xf6f3ea, 0xe9e6dc, 0xf6f3ea], rows: 3, seg: 0.12, drop: 0, th: 0.012 },
  // the seven later kingdoms: black palm fibre, brown shingles, Khmer tile, river tile, imperial yellow, grey tile, Joseon tile, green glaze, rice straw, palm leaf, terracotta
  ijuk: { c: [0x443a34, 0x3a312c, 0x50453d], rows: 6, seg: 0.05, drop: 0.012, th: 0.026 },
  sirap: { c: [0x8c5238, 0x7d4730, 0x9a5e42], rows: 7, seg: 0.05, drop: 0.005, th: 0.014 },
  angkor: { c: [0xa87448, 0x97653c, 0xb58356], rows: 7, seg: 0.05, drop: 0.004, th: 0.014 },
  river: { c: [0x9c4632, 0x8b3c2a, 0xab5540], rows: 7, seg: 0.05, drop: 0.004, th: 0.014 },
  imperial: { c: [0xe0a42a, 0xd09422, 0xecb440], rows: 7, seg: 0.05, drop: 0.004, th: 0.014 },
  grey: { c: [0x737a80, 0x666c72, 0x80878c], rows: 7, seg: 0.05, drop: 0.004, th: 0.014 },
  giwa: { c: [0x46505a, 0x3c4650, 0x525d68], rows: 7, seg: 0.05, drop: 0.004, th: 0.014 },
  straw: { c: [0xc8aa68, 0xb89a5a, 0xd4b878], rows: 6, seg: 0.055, drop: 0.012, th: 0.032 },
  ola: { c: [0xa58a56, 0x957a48, 0xb29864], rows: 6, seg: 0.05, drop: 0.014, th: 0.024 },
  jade: { c: [0x3f8a78, 0x347a6a, 0x4c9a86], rows: 7, seg: 0.05, drop: 0.004, th: 0.014 },
  terra: { c: [0xb8623a, 0xa75430, 0xc67248], rows: 7, seg: 0.05, drop: 0.005, th: 0.014 },
  solar: { c: [0x26508c, 0x2f62a6, 0x1f4478], rows: 3, seg: 0.13, drop: 0, th: 0.012 },
};

export class Kit {
  constructor(seed = 1, gait = false, bob = 1) { this.gait = gait; this.bob = bob; this.r = []; this.p = []; this.c = []; this.m = new THREE.Matrix4(); this.s = seed * 7919 + 13; }
  rnd() { this.s = (Math.imul(this.s, 1103515245) + 12345) & 0x7fffffff; return (this.s >> 8) / 0x7fffff; }
  rr(a, b) { return a + (b - a) * this.rnd(); }
  at(x, y, z, ry, fn, s = 1) { const old = this.m; this.m = old.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s))); fn(); this.m = old; }
  // everything drawn inside fn belongs to a moving part (see walk.js). py, pz = pivot in the local space
  limb(kind, py, pz, w, fn) { if (!this.gait || (kind === 1 || kind === 2) && !this.bob && !this.r.some(q => q.open)) return fn(); const q = { a: this.p.length / 3, open: kind === 0 && w > 0 }, v = V(0, py, kind > 2 ? pz : 0).applyMatrix4(this.m); q.v = [kind, v.y, kind > 2 ? v.z : pz, w]; this.r.push(q); fn(); q.b = this.p.length / 3; q.open = false; }
  tri(a, b, c, h, sa = 1, sb = sa, sc = sa) { const k = col(h); for (const [v, s] of [[a, sa], [b, sb], [c, sc]]) { const q = V(v.x, v.y, v.z).applyMatrix4(this.m); this.p.push(q.x, q.y, q.z); this.c.push(k.r * s, k.g * s, k.b * s); } }
  quad(a, b, c, d, h, s0 = 1, s1 = s0) { this.tri(a, b, c, h, s0, s0, s1); this.tri(a, c, d, h, s0, s1, s1); } // a,b = low edge, c,d = high edge
  // box standing on y. o: rx ry rz, tx tz = top scale, s0 s1 = shade bottom/top
  box(h, x, y, z, w, ht, d, o = {}) {
    const j = this.rr(0.94, 1.05), s0 = (o.s0 ?? 0.86) * j, s1 = (o.s1 ?? 1) * j, tx = o.tx ?? 1, tz = o.tz ?? 1;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0));
    const P = (a, t, c) => V(a * w / 2 * (t ? tx : 1), t * ht, c * d / 2 * (t ? tz : 1)).applyQuaternion(q).add(V(x, y, z));
    const A = P(-1, 0, 1), B = P(1, 0, 1), C = P(1, 0, -1), D = P(-1, 0, -1), a = P(-1, 1, 1), b = P(1, 1, 1), c = P(1, 1, -1), e = P(-1, 1, -1);
    this.quad(A, B, b, a, h, s0, s1); this.quad(B, C, c, b, h, s0, s1); this.quad(C, D, e, c, h, s0, s1); this.quad(D, A, a, e, h, s0, s1); this.quad(a, b, c, e, h, s1 * 1.05);
    if (y > 0.03) this.quad(D, C, B, A, h, s0 * 0.7);
  }
  tube(h, a0, b0, r0, r1 = r0, n = 6, cap = h) {
    const a = V(...a0), b = V(...b0), d = b.clone().sub(a).normalize(), u = V(0, 1, 0).cross(d); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); const w = d.clone().cross(u), j = this.rr(0.93, 1.06);
    const R = (o, r, i) => { const t = i / n * TAU + Math.PI / n; return o.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r); };
    for (let i = 0; i < n; i++) {
      const s = j * (i % 2 ? 0.95 : 1);
      if (r1 > 0.0005) { this.quad(R(a, r0, i), R(a, r0, i + 1), R(b, r1, i + 1), R(b, r1, i), h, s * 0.9, s); if (r1 > 0.008) this.tri(b, R(b, r1, i), R(b, r1, i + 1), cap, j * 1.05); }
      else this.tri(R(a, r0, i), R(a, r0, i + 1), b, h, s * 0.9, s * 0.9, s * 1.08);
      if (a.y > 0.03 && r0 > 0.02) this.tri(a, R(a, r0, i + 1), R(a, r0, i), cap, j);
    }
  }
  beam(h, a, b, t = 0.018) { this.tube(h, a, b, t * 0.7, t * 0.7, t < 0.013 ? 3 : 4); }
  lathe(h, x, y, z, prof, n = 8) { const j = this.rr(0.95, 1.05), P = (r, yy, t) => V(x + Math.cos(t) * r, y + yy, z + Math.sin(t) * r); for (let k = 0; k < prof.length - 1; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1]; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; this.quad(P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r1, y1, a), h, j * (0.86 + 0.14 * k / prof.length), j); } } }
  blob(h, x, y, z, rx, ry = rx, rz = rx, jit = 0.15) {
    const m = new Map(), P = i => { const k = [ICO.getX(i), ICO.getY(i), ICO.getZ(i)].map(v => Math.round(v * 100)).join(); if (!m.has(k)) m.set(k, 1 + this.rr(-jit, jit)); const f = m.get(k); return V(x + ICO.getX(i) * rx * f, y + ICO.getY(i) * ry * f, z + ICO.getZ(i) * rz * f); };
    for (let i = 0; i < ICO.count; i += 3) { const up = ICO.getY(i) + ICO.getY(i + 1) + ICO.getY(i + 2); this.tri(P(i), P(i + 1), P(i + 2), h, 0.94 + up * 0.07 + this.rr(-0.04, 0.04)); }
  }
  // rough flat patch of ground
  pad(h, x, z, rx, rz = rx, y = 0.014, n = 14, jit = 0.09) { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, f = 1 + this.rr(-jit, jit); pts.push(V(x + Math.cos(a) * rx * f, y, z + Math.sin(a) * rz * f)); } for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; this.tri(V(x, y, z), b, a, h, this.rr(0.97, 1.03)); this.quad(V(a.x * 1.02, -0.02, a.z * 1.02), V(b.x * 1.02, -0.02, b.z * 1.02), b, a, h, 0.8, 0.95); } }
  cone(h, x, y, z, r, ht, n = 6) { this.tube(h, [x, y, z], [x, y + ht, z], r, 0, n); }
  cyl(h, x, y, z, r, ht, n = 7, r1 = r, cap = h) { this.tube(h, [x, y, z], [x, y + ht, z], r, r1, n, cap); }

  // Malay gable roof, ridge along x: slightly concave slopes, layered rows with a rough eave,
  // outward-leaning carved gable ends and crossed "silang gunting" finials.
  roof(o) {
    const { x = 0, y = 0, z = 0, len, dep, h, ry = 0, mat = 'attap', trim = K.dark, gable = K.plank, horn = 0.07, flare = 0.09, lift = 0.02 } = o, M = ROOF[mat];
    const R = Math.max(3, Math.min(M.rows, Math.round(M.rows * Math.max(h, dep / 2) / 0.24))), segs = Math.max(3, Math.round(len / M.seg));
    this.at(x, y, z, ry, () => {
      const S = (u, t, off, sd) => V(u * len * (1 + flare * 2 * Math.max(0, t)), h * Math.sign(t) * Math.pow(Math.abs(t), 1.22) + lift * Math.pow(Math.abs(u * 2), 3) * Math.max(0, t) + off, dep / 2 * (1 - t) * sd);
      for (const sd of [1, -1]) for (let r = 0; r < 4; r++) this.quad(S(-0.5, r / 4, -0.004, sd), S(0.5, r / 4, -0.004, sd), S(0.5, (r + 1) / 4, -0.004, sd), S(-0.5, (r + 1) / 4, -0.004, sd), M.c[1], 0.7); // solid under-layer, no light through
      for (const sd of [1, -1]) for (let r = 0; r < R; r++) { const t0 = (r - 0.18) / R, t1 = (r + 1) / R, row = r % 2 ? 0.93 : 1;
        for (let i = 0; i < segs; i++) {
          const u0 = i / segs - 0.5, u1 = (i + 1) / segs - 0.5, c = M.c[Math.floor(this.rnd() * 2.99)], f = row * this.rr(0.95, 1.05) * (0.9 + 0.14 * r / R);
          const a = S(u0, t0, M.th - this.rnd() * M.drop, sd), b = S(u1, t0, M.th - this.rnd() * M.drop, sd); this.quad(a, b, S(u1, t1, 0.002, sd), S(u0, t1, 0.002, sd), c, f * 0.97, f); this.quad(V(a.x, a.y - M.th, a.z), V(b.x, b.y - M.th, b.z), b, a, c, f * 0.62, f * 0.75);
          if (mat === 'solar') { const e = M.th * 0.8 + 0.005, L = u0 + 0.1 / segs, W = u0 + 0.17 / segs; this.quad(S(L, t0 + 0.2 / R, e, sd), S(W, t0 + 0.2 / R, e, sd), S(W, t1 - 0.08 / R, 0.008, sd), S(L, t1 - 0.08 / R, 0.008, sd), 0x9fd8ff, 1); }
        } }
      for (const e of [-1, 1]) { const u = e * 0.485, q = 4; // gable panel, bargeboards, horns
        for (let i = 0; i < q; i++) { const t0 = i / q, t1 = (i + 1) / q, g = (t, sd) => S(u * 0.97, t, -0.006, sd); this.quad(g(t0, 1), g(t0, -1), g(t1, -1), g(t1, 1), gable, i % 2 ? 0.8 : 0.92, i % 2 ? 0.86 : 0.98); for (const sd of [1, -1]) this.beam(trim, S(u * 1.02, t0, 0.008, sd).toArray(), S(u * 1.02, t1, 0.008, sd).toArray(), 0.02); }
        const tp = S(u * 1.02, 1, 0, 1); if (horn) for (const sd of [1, -1]) this.tube(trim, [tp.x, tp.y - 0.01, -sd * 0.008], [tp.x + e * horn * 0.25, tp.y + horn, sd * horn * 0.55], 0.012, 0.004, 4);
      }
      for (let i = 0; i < 4; i++) this.beam(o.ridge || trim, S(i / 4 - 0.5, 1, 0.006, 0).toArray(), S((i + 1) / 4 - 0.5, 1, 0.006, 0).toArray(), 0.024);
    });
  }
  // single slope (lean-to)
  shed(o) {
    const { x, y, z, w, d, h, ry = 0, mat = 'attap' } = o, cs = ROOF[mat].c, R = 4, n = Math.max(3, Math.round(w / 0.07));
    this.at(x, y, z, ry, () => { for (let r = 0; r < R; r++) for (let i = 0; i < n; i++) { const t0 = r / R - 0.05, t1 = (r + 1) / R, u0 = i / n - 0.5, u1 = (i + 1) / n - 0.5, c = cs[Math.floor(this.rnd() * 2.99)], f = this.rr(0.92, 1.05), P = (u, t, k) => V(u * w, h * t + k, d * (0.5 - t)); const a = P(u0, t0, 0.018 - this.rnd() * 0.008), b = P(u1, t0, 0.018 - this.rnd() * 0.008); this.quad(a, b, P(u1, t1, 0), P(u0, t1, 0), c, f); this.quad(V(a.x, a.y - 0.018, a.z), V(b.x, b.y - 0.018, b.z), b, a, c, f * 0.65); } });
  }

  // ---------- house parts ----------
  stilts(x, z, w, d, h, nx = 3, nz = 2, c = K.dark, stone = false) { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const px = x + (i / (nx - 1) - 0.5) * w, pz = z + (j / (nz - 1) - 0.5) * d; this.box(c, px, 0, pz, 0.026, h, 0.026, { s0: 0.7 }); this.box(stone ? K.stone : K.rock, px, 0, pz, 0.05, 0.018, 0.05); } }
  // plank room with corner posts, windows with open shutters and a carved band
  room(x, y, z, w, h, d, o = {}) {
    const c = o.c || K.plank, tr = o.trim || K.dark, sh = o.shutter || K.red;
    this.box(K.dark, x, y - 0.022, z, w + 0.05, 0.024, d + 0.05); this.box(c, x, y, z, w, h, d, { s0: 1, s1: 0.68 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(tr, x + a * w / 2, y, z + b * d / 2, 0.026, h, 0.026);
    if (o.band) for (const b of [-1, 1]) this.box(o.band, x, y + h * 0.1, z + b * (d / 2 + 0.003), w, 0.014, 0.008);
    const win = (px, pz, ry) => this.at(px, y + h * 0.3, pz, ry, () => { const ww = 0.046, wh = h * 0.44; this.box(K.black, 0, 0, 0.002, ww, wh, 0.006); for (const s of [-1, 1]) this.box(sh, s * (ww * 0.5 + 0.013), -0.004, 0.012, 0.024, wh + 0.008, 0.006, { ry: s * -0.45 }); this.box(tr, 0, wh, 0.006, ww + 0.02, 0.01, 0.014); });
    const row = (n, len, f) => { for (let i = 0; i < n; i++) f((i + 0.5) / n * len - len / 2); };
    row(o.front ?? 3, w, u => { if (o.door === undefined || Math.abs(u - o.door) > 0.05) win(x + u, z + d / 2, 0); }); row(o.back ?? 2, w, u => win(x + u, z - d / 2, Math.PI)); row(o.side ?? 1, d, u => { win(x + w / 2, z + u, Math.PI / 2); win(x - w / 2, z + u, -Math.PI / 2); });
    if (o.door !== undefined) { const dx = x + o.door, dz = z + d / 2; this.box(K.black, dx, y, dz + 0.003, 0.07, h * 0.76, 0.006); for (const s of [-1, 1]) this.box(tr, dx + s * 0.04, y, dz + 0.006, 0.012, h * 0.8, 0.014); this.box(tr, dx, y + h * 0.77, dz + 0.006, 0.1, 0.014, 0.016); }
  }
  stairs(x, y, z, w, n = 5, run = 0.03, c = K.wood) { for (let i = 0; i < n; i++) this.box(c, x, y * (n - 1 - i) / n, z + run * (i + 0.5), w, y / n, run * 1.05, { s0: 0.9 }); }
  rail(a, b, y, h = 0.06, n = 5, c = K.dark) { for (let i = 0; i <= n; i++) { const t = i / n; this.box(c, a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t, 0.01, h, 0.01); } this.beam(c, [a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.014); }
  posts(list, y, h, c = K.dark, t = 0.024) { for (const [x, z] of list) this.box(c, x, y, z, t, h, t); }
  fence(pts, h = 0.07, c = K.wood) { for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1)); for (let i = 0; i <= n; i++) this.box(c, a[0] + (b[0] - a[0]) * i / n, 0, a[1] + (b[1] - a[1]) * i / n, 0.016, h * this.rr(0.95, 1.15), 0.016); for (const f of [0.45, 0.85]) this.beam(c, [a[0], h * f, a[1]], [b[0], h * f, b[1]], 0.011); } }
  stakes(a, b, h, r = 0.022, c = K.wood) { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (r * 1.95))); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, hh = h * this.rr(0.93, 1.07); this.cyl(c, x, 0, z, r, hh, 5, r * 0.92); this.tube(0xd8b27c, [x, hh, z], [x, hh + r * 2.2, z], r * 0.92, 0, 5); } }

  // ---------- props ----------
  pennant(x, y, z, h = 0.2, c = K.yellow, s = 1) { this.cyl(K.dark, x, y, z, 0.006, h, 4); this.tri(V(x, y + h, z), V(x, y + h - 0.07 * s, z), V(x + 0.15 * s, y + h - 0.045 * s, z + 0.02), c, 1.05); this.cone(K.gold, x, y + h, z, 0.01, 0.022, 4); }
  jar(x, z, s = 1, c = K.clay, y = 0) { this.lathe(c, x, y, z, [[0.02 * s, 0], [0.036 * s, 0.025 * s], [0.034 * s, 0.05 * s], [0.016 * s, 0.066 * s], [0.02 * s, 0.074 * s]], 7); }
  basket(x, z, c, s = 1, y = 0) { this.lathe(0x9a6a34, x, y, z, [[0.026 * s, 0], [0.038 * s, 0.042 * s]], 8); this.lathe(0xe0bc74, x, y + 0.036 * s, z, [[0.039 * s, 0], [0.041 * s, 0.01 * s]], 8); this.blob(c, x, y + 0.044 * s, z, 0.034 * s, 0.022 * s, 0.034 * s); }
  crate(x, y, z, s = 0.07, ry = 0) { this.box(K.pale, x, y, z, s, s * 0.85, s, { ry }); this.box(K.dark, x, y + s * 0.32, z, s * 1.05, s * 0.12, s * 1.05, { ry }); }
  sack(x, z, y = 0, c = 0xd8c8a0) { this.blob(c, x, y + 0.026, z, 0.032, 0.03, 0.026, 0.1); }
  bush(x, z, r = 0.06, c = K.leaf, y = 0) { this.blob(c, x, y + r * 0.75, z, r, r * 0.9, r); }
  palm(x, z, h = 0.45, lean = 0.06) {
    const pt = t => [x + lean * t * t, h * t, z]; for (let i = 0; i < 3; i++) this.tube(0x9a7a50, pt(i / 3), pt((i + 1) / 3), 0.018 - i * 0.003, 0.015 - i * 0.003, 5); const [tx, ty, tz] = pt(1);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + this.rnd() * 0.3, L = this.rr(0.15, 0.2), P = (r, y, s) => V(tx + Math.cos(a) * r - Math.sin(a) * s, ty + y, tz + Math.sin(a) * r + Math.cos(a) * s), c = i % 2 ? 0x5a9a3e : 0x4a8636; this.quad(P(0, 0, 0.005), P(0, 0, -0.005), P(L * 0.55, 0.03, -0.028), P(L * 0.55, 0.03, 0.028), c, 0.85, 1.05); this.tri(P(L * 0.55, 0.03, 0.028), P(L * 0.55, 0.03, -0.028), P(L, -0.05, 0), c, 1.05, 1.05, 0.9); }
    for (let i = 0; i < 3; i++) this.blob(0x7a5a2a, tx + Math.cos(i * 2.1) * 0.02, ty - 0.012, tz + Math.sin(i * 2.1) * 0.02, 0.014);
  }
  banana(x, z, s = 1) { this.cyl(0x8fa850, x, 0, z, 0.014 * s, 0.12 * s, 5); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, P = (r, y, w) => V(x + (Math.cos(a) * r - Math.sin(a) * w) * s, y * s, z + (Math.sin(a) * r + Math.cos(a) * w) * s), c = i % 2 ? 0x74b048 : 0x639c3c; this.quad(P(0, 0.11, 0.006), P(0, 0.11, -0.006), P(0.07, 0.2, -0.024), P(0.07, 0.2, 0.024), c, 0.85, 1.05); this.tri(P(0.07, 0.2, 0.024), P(0.07, 0.2, -0.024), P(0.14, 0.15, 0), c, 1.05); } }
  cannon(x, z, ry = 0, s = 1, y = 0) { this.at(x, y, z, ry, () => { for (const a of [-1, 1]) this.tube(K.dark, [a * 0.03, 0.03, 0], [a * 0.044, 0.03, 0], 0.03, 0.03, 8, K.wood); this.box(K.wood, 0, 0.02, -0.02, 0.05, 0.022, 0.12); this.tube(0xc08a3a, [0, 0.05, -0.06], [0, 0.07, 0.11], 0.021, 0.014, 7, K.black); }, s); }
  spear(x, y, z, h, lean = 0) { this.tube(K.dark, [x, y, z], [x, y + h, z - lean], 0.005, 0.005, 4); this.tube(K.metal, [x, y + h, z - lean], [x, y + h + 0.045, z - lean * 1.2], 0.011, 0, 4); }
  shield(x, y, z, r = 0.035, c = K.red) { this.tube(c, [x, y, z], [x, y, z + 0.01], r, r * 0.92, 9); this.tube(K.gold, [x, y, z + 0.01], [x, y, z + 0.022], r * 0.36, 0, 6); }
  horse(x, z, ry = 0, c = 0x7a4a2a, s = 1) { this.at(x, 0, z, ry, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) this.limb(1, 0.08, a * b > 0 ? 0 : 0.5, 0.065 * s, () => this.box(c, a * 0.02, 0, b * 0.055, 0.016, 0.075, 0.018, { s0: 0.6 })); this.box(c, 0, 0.068, 0, 0.062, 0.055, 0.155); this.tube(c, [0, 0.1, 0.065], [0, 0.17, 0.11], 0.026, 0.018, 5); this.box(c, 0, 0.152, 0.135, 0.028, 0.03, 0.07, { rx: 0.5 }); this.beam(K.black, [0, 0.13, 0.062], [0, 0.185, 0.095], 0.014); this.tube(K.black, [0, 0.11, -0.078], [0, 0.04, -0.105], 0.012, 0.004, 4); }, s); }
  boat(x, y, z, L, ry = 0, o = {}) { // open wooden hull with raised ends
    this.at(x, y, z, ry, () => { const n = 6, w = L * 0.16, ht = L * 0.13, S = i => { const u = i / n * 2 - 1; return { z: u * L / 2, w: w * Math.pow(1 - Math.min(1, Math.abs(u) ** 2.4), 0.7) + 0.003, y: ht * 0.75 * Math.abs(u) ** 3 }; };
      for (let i = 0; i < n; i++) { const a = S(i), b = S(i + 1); for (const s of [-1, 1]) { this.quad(V(s * a.w * 0.35, a.y, a.z), V(s * b.w * 0.35, b.y, b.z), V(s * b.w, b.y + ht, b.z), V(s * a.w, a.y + ht, a.z), o.c || K.wood, 0.75, 1); this.beam(o.trim || K.dark, [s * a.w, a.y + ht, a.z], [s * b.w, b.y + ht, b.z], 0.012); } this.quad(V(-a.w * 0.6, a.y + ht * 0.35, a.z), V(a.w * 0.6, a.y + ht * 0.35, a.z), V(b.w * 0.6, b.y + ht * 0.35, b.z), V(-b.w * 0.6, b.y + ht * 0.35, b.z), K.plank, 0.8); } });
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); if (this.gait) { const n = this.p.length / 3, L = new Float32Array(n * 4); for (let i = 0; i < n; i++) L[i * 4 + 3] = this.bob; for (const q of this.r) for (let i = q.a; i < q.b; i++) L.set(q.v, i * 4); g.setAttribute('aL', new THREE.BufferAttribute(L, 4)); } g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}
