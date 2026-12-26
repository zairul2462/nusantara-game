// Hex math, seeded map generation and pathfinding. Pointy-top hexes, odd-r offset storage.
import { TERRAIN } from './data.js';

export const SQ3 = Math.sqrt(3), HIGH = 0.34, MAPV = 3, GAMEV = 5; // GAMEV: goes up when somebody with the old page cannot play with the new one. HIGH: height of the high land. MAPV: goes up when the same number makes another map

export const BIG = new Set(['istana', 'wonder']); // buildings on four tiles
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class HexMap {
  constructor(W, H) {
    this.W = W; this.H = H; this.n = W * H;
    this.terrain = new Array(this.n).fill('sea');
    this.deposit = new Array(this.n).fill(null);
    this.height = new Float32Array(this.n); this.up = new Uint8Array(this.n); // up: high land, with trees, ore and open ground on it
    this.ramps = new Map(); this.rampEdge = new Set(); // ramp tile -> hills it leads up to
    this.sites = {}; this.climbs = new Map(); this.arena = new Map(); this.block = new Set(); // places of the three bosses; water nobody can enter
    this.nbCache = [];
    for (let i = 0; i < this.n; i++) this.nbCache.push(this._nb(i));
  }
  col(i) { return i % this.W; }
  row(i) { return (i / this.W) | 0; }
  idx(c, r) { return (c < 0 || r < 0 || c >= this.W || r >= this.H) ? -1 : r * this.W + c; }
  axial(i) { const c = this.col(i), r = this.row(i); return [c - ((r - (r & 1)) >> 1), r]; }
  fromAxial(q, r) { return this.idx(q + ((r - (r & 1)) >> 1), r); }
  // big buildings stand on four tiles in a diamond: the front one is their own hex, two behind it, one at the back
  foot(type, i) { if (!BIG.has(type)) return [i]; const [q, r] = this.axial(i), L = [i, this.fromAxial(q, r - 1), this.fromAxial(q + 1, r - 1), this.fromAxial(q + 1, r - 2)]; return L.includes(-1) ? L.filter(j => j >= 0) : L; }
  on(b, h) { return b[10] === undefined && (b[3] === h || BIG.has(b[1]) && this.foot(b[1], b[3]).includes(h)); } // b: a building in a snapshot. Does it stand on this tile?
  mid(type, i) { const [x, z] = this.world(i); return [x, BIG.has(type) ? z - 1.5 : z]; }
  distF(type, i, j) { if (!BIG.has(type)) return this.dist(i, j); let d = 1e9; for (const h of this.foot(type, i)) d = Math.min(d, this.dist(h, j)); return d; }
  nearF(type, i, j) { let b = i, d = 1e9; for (const h of this.foot(type, i)) { const q = this.dist(h, j); if (q < d) { d = q; b = h; } } return b; } // the tile of it that is closest to j
  withinF(type, i, r) { if (!BIG.has(type)) return this.within(i, r); const S = new Set(); for (const h of this.foot(type, i)) for (const j of this.within(h, r)) S.add(j); return [...S]; }
  world(i) { const c = this.col(i), r = this.row(i); return [SQ3 * (c + 0.5 * (r & 1)), 1.5 * r]; }
  _nb(i) {
    const [q, r] = this.axial(i); const out = [];
    for (const [dq, dr] of [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]) {
      const j = this.fromAxial(q + dq, r + dr); if (j >= 0) out.push(j);
    }
    return out;
  }
  nb(i) { return this.nbCache[i]; }
  edge(a, b) { return a < b ? a * 65536 + b : b * 65536 + a; } // one number for the grid line between two hexes
  dist(a, b) {
    const [q1, r1] = this.axial(a), [q2, r2] = this.axial(b);
    return (Math.abs(q1 - q2) + Math.abs(q1 + r1 - q2 - r2) + Math.abs(r1 - r2)) / 2;
  }
  within(i, rad) {
    const [q0, r0] = this.axial(i); const out = [];
    for (let dq = -rad; dq <= rad; dq++)
      for (let dr = Math.max(-rad, -dq - rad); dr <= Math.min(rad, -dq + rad); dr++) {
        const j = this.fromAxial(q0 + dq, r0 + dr); if (j >= 0) out.push(j);
      }
    return out;
  }
  // nearest hex index to a world point
  pick(x, z) {
    const r = z / 1.5; const q = x / SQ3 - r / 2;
    // cube round
    let rx = Math.round(q), rz = Math.round(r), ry = Math.round(-q - r);
    const dx = Math.abs(rx - q), dz = Math.abs(rz - r), dy = Math.abs(ry + q + r);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry;
    return this.fromAxial(rx, rz);
  }
  high(i) { return this.up[i] === 1; }
  sloped(i) { return this.ramps.has(i) || this.climbs.has(i) || this.arena.has(i); }
  // up or down a hill only over a ramp
  step(a, b) { const A = this.arena, p = A.has(a), q = A.has(b); if (p || q) return p && q || (p ? this.climbs.get(b) === a : this.climbs.get(a) === b); return this.high(a) === this.high(b) || this.rampEdge.has(this.edge(a, b)); }
  // shape of a ramp, 0 at the foot to 1 at the top. t = steps from the middle of the low tile to the hill, o = sideways
  rise(t, o) { const u = t <= -0.2 ? 0 : t < 0.2 ? (t + 0.2) * (t + 0.2) / 0.8 : t, k = Math.max(0, Math.min(1, (Math.abs(o) - 0.27) / 0.38)); return Math.min(1, u / 0.84) * (1 - k * k * (3 - 2 * k)); }
  // height of the ground at a point, with the ramps
  groundY(x, z) {
    const i = this.pick(x, z); if (i < 0) return 0; const L = this.ramps.get(i), to = this.climbs.get(i); let y = this.height[i]; if (!L && to === undefined) return y; const [cx, cz] = this.world(i), y0 = y;
    if (to !== undefined) { const [u, w] = this.world(to), dx = (u - cx) / SQ3, dz = (w - cz) / SQ3; y += (this.height[to] - y0) * climb((x - cx) * dx + (z - cz) * dz, (x - cx) * dz - (z - cz) * dx); if (!L) return y; }
    for (const h of L) { const [u, w] = this.world(h), dx = (u - cx) / SQ3, dz = (w - cz) / SQ3; y = Math.max(y, y0 + (this.height[h] - y0) * this.rise((x - cx) * dx + (z - cz) * dz, (x - cx) * dz - (z - cz) * dx)); }
    return y;
  }
  isWater(i) { return !!TERRAIN[this.terrain[i]].water; }
  passLand(i) { return TERRAIN[this.terrain[i]].pass; }
  passWater(i) { return this.isWater(i) && !this.block.has(i); }
  coastal(i) { return !this.isWater(i) && this.nb(i).some(j => this.terrain[j] === 'sea' || this.terrain[j] === 'shallow'); }
}

// the way up to the nest or down into the pit: 0 at the foot, 1 at the boss. t = steps from the middle of the tile to the boss, o = sideways
export function climb(t, o) { const u = Math.max(0, Math.min(1, (t + 0.42) / 0.9)), k = Math.max(0, Math.min(1, (Math.abs(o) - 0.19) / 0.1)); return u * (1 - k * k * (3 - 2 * k)); }

// value noise
function makeNoise(rand, W, H, cell) {
  const gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2;
  const g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = rand();
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = s(fx - x0), ty = s(fy - y0);
    const v = (a, b) => g[(b) * gw + (a)];
    const a = v(x0, y0) * (1 - tx) + v(x0 + 1, y0) * tx;
    const b = v(x0, y0 + 1) * (1 - tx) + v(x0 + 1, y0 + 1) * tx;
    return a * (1 - ty) + b * ty;
  };
}

// What makes each map different. lift: more land, mount/hill: share of high land, jungle/forest: lower = more trees
const KIND = {
  padang: { lift: 0.16, mount: 0.02, hill: 0.1, jungle: 0.74, forest: 0.6 },
  sungai: { lift: 0.14, mount: 0.03, hill: 0.11, jungle: 0.68, forest: 0.54, ray: 'shallow', half: 1.15, gap: 1.35 },
  gunung: { lift: 0.14, mount: 0.03, hill: 0.12, jungle: 0.72, forest: 0.55, ray: 'mountain', half: 1.35, gap: 1.5 },
  pulau: { lift: 0.22, mount: 0.02, hill: 0.12, jungle: 0.68, forest: 0.54, ray: 'sea', half: 2.3, gap: 0, isle: true },
  rimba: { lift: 0.14, mount: 0.02, hill: 0.1, jungle: 0.5, forest: 0.36, lake: true },
};

export function generateMap(seed, targetHexes, players, kind = 'padang') {
  const rand = mulberry32(seed), K = KIND[kind] || KIND.padang;
  const inner = Math.max(targetHexes, 64);
  // as wide as it is high on the screen: a hex is 1.73 wide and a row is 1.5 high
  const iw = Math.round(Math.sqrt(inner * 1.5 / SQ3)), ih = Math.round(inner / iw);
  const W0 = iw + 4, H = ih + 4, OCEAN = 6, W = W0 + OCEAN, off = rand() < 0.5 ? OCEAN : 0; // one side has open ocean with the island of the sea monster
  const m = new HexMap(W, H);
  const n1 = makeNoise(rand, W0, H, 4), n2 = makeNoise(rand, W0, H, 2), nm = makeNoise(rand, W0, H, 3);
  const cx0 = (W0 - 1) / 2, cx = cx0 + off, cy = (H - 1) / 2, a0 = rand() * Math.PI * 2;
  const elev = new Float32Array(m.n), moist = new Float32Array(m.n);
  for (let i = 0; i < m.n; i++) {
    const c = m.col(i) - off, r = m.row(i); if (c < 0 || c >= W0) { elev[i] = -1; continue; }
    const ex = Math.abs(c - cx0) / (cx0), ey = Math.abs(r - cy) / (cy);
    const edge = Math.max(ex, ey, Math.hypot(ex, ey) * 0.82);
    let e = 0.65 * n1(c, r) + 0.35 * n2(c, r);
    e = e * 0.9 + 0.35 + K.lift - Math.pow(Math.max(0, edge - 0.62) / 0.38, 2) * 0.9;
    if (c < 2 || r < 2 || c >= W0 - 2 || r >= H - 2) e = -1;
    elev[i] = e; moist[i] = nm(c, r);
  }
  // classify by rank so every map has similar amounts
  const land = []; for (let i = 0; i < m.n; i++) if (elev[i] > 0.28) land.push(i);
  land.sort((a, b) => elev[b] - elev[a]);
  const nMount = Math.round(land.length * K.mount), nHill = Math.round(land.length * K.hill);
  for (let i = 0; i < m.n; i++) m.terrain[i] = elev[i] > 0.28 ? 'plains' : 'sea';
  land.forEach((i, k) => {
    if (k < nMount) m.terrain[i] = 'mountain';
    else if (k < nMount + nHill) m.terrain[i] = 'hills';
    else if (moist[i] > K.jungle) m.terrain[i] = 'jungle';
    else if (moist[i] > K.forest) m.terrain[i] = 'forest';
  });
  // rivers, mountain walls or sea run from the middle out between the kingdoms
  const [ox, oz] = [SQ3 * (cx + 0.25), 1.5 * cy], R = Math.min(SQ3 * cx0, 1.5 * cy);
  if (K.ray) for (let p = 0; p < players; p++) {
    const a = a0 + (p + 0.5) / players * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), wav = rand() * 6, amp = K.isle ? 0.3 : 0.9, len = 9 + rand() * 4;
    const gaps = K.gap ? [R * (0.34 + rand() * 0.12), R * (0.72 + rand() * 0.12)] : [];
    for (let i = 0; i < m.n; i++) {
      const [x, z] = m.world(i), t = (x - ox) * dx + (z - oz) * dz, o = (z - oz) * dx - (x - ox) * dz - Math.sin(t / len * 3 + wav) * amp; if (t < -0.9 || Math.abs(o) > K.half || m.terrain[i] === 'sea') continue;
      if (gaps.some(g => Math.abs(t - g) < K.gap)) { if (m.terrain[i] === 'mountain') m.terrain[i] = 'plains'; continue; }
      m.terrain[i] = K.ray;
    }
  }
  if (K.isle || K.lake) for (let i = 0; i < m.n; i++) { // an island or a lake in the middle
    const [x, z] = m.world(i), d = Math.hypot(x - ox, z - oz) + (n2(Math.max(0, Math.min(W0 - 1, m.col(i) - off)), m.row(i)) - 0.5) * 1.6, rc = K.isle ? R * 0.2 + 0.6 : R * 0.23;
    if (K.lake) { if (d < rc) m.terrain[i] = 'sea'; } else if (d < rc) { if (m.terrain[i] === 'sea' || m.terrain[i] === 'mountain') m.terrain[i] = d < rc * 0.5 ? 'hills' : 'plains'; } else if (d < rc + 2.6) m.terrain[i] = 'sea';
  }
  for (let i = 0; i < m.n; i++) if (m.terrain[i] === 'hills') m.deposit[i] = rand() < 0.5 ? 'gold' : 'iron';

  // start positions on a circle
  const starts = [];
  for (let p = 0; p < players; p++) {
    const a = a0 + (p / players) * Math.PI * 2, far = K.isle ? 0.66 : 0.6;
    const tx = ox + Math.cos(a) * R * far, tz = oz + Math.sin(a) * R * far;
    let best = -1, bd = 1e9;
    for (let i = 0; i < m.n; i++) {
      if (m.terrain[i] === 'sea' && !K.isle || m.col(i) - off < 4 || m.row(i) < 4 || m.col(i) - off >= W0 - 4 || m.row(i) >= H - 4) continue;
      const [x, z] = m.world(i), d = (x - tx) ** 2 + (z - tz) ** 2;
      if (d < bd && starts.every(s => m.dist(s, i) >= 5)) { bd = d; best = i; }
    }
    if (best < 0) best = m.pick(tx, tz);
    starts.push(best);
  }
  for (const s of starts) prepareStart(m, s, rand);
  for (const s of starts) inlet(m, s, K.isle ? 99 : 5, starts);
  // every kingdom can walk to the others, except on the islands
  if (!K.isle) for (let k = 1; k < starts.length; k++) { const id = regions(m, i => m.passLand(i), () => true); if (id[starts[k]] !== id[starts[0]]) { let near = 0; for (let q = 0; q < starts.length; q++) if (id[starts[q]] === id[starts[0]] && m.dist(starts[q], starts[k]) < m.dist(starts[near], starts[k])) near = q; carve(m, starts[near], starts[k]); } }
  const tall = placeSites(m, starts, rand, off ? 3 : W - 4, K.isle);
  raiseLand(m, starts, rand);
  for (let i = 0; i < m.n; i++) {
    const t = m.terrain[i]; if (t !== 'hills') m.deposit[i] = null; else if (!m.deposit[i]) m.deposit[i] = 'gold';
    m.height[i] = t === 'sea' ? -0.45 : t === 'shallow' ? -0.25 : t === 'mountain' ? (m.nb(i).some(j => m.up[j]) ? HIGH + 0.05 : 0.2) : m.up[i] ? HIGH : 0;
  }
  for (const [i, h] of tall) m.height[i] = h;
  makeRamps(m, starts);
  // comp: hexes with the same number can be reached on foot (land) or by ship (water) from each other
  const A = regions(m, i => m.passLand(i), (a, b) => m.step(a, b)), B = regions(m, i => m.passWater(i), () => true); m.comp = A.map((v, i) => v >= 0 ? v : B[i] >= 0 ? 100000 + B[i] : -1);
  return { map: m, starts };
}
function regions(m, ok, step) { const id = new Int32Array(m.n).fill(-1); let k = 0; for (let i = 0; i < m.n; i++) { if (id[i] >= 0 || !ok(i)) continue; const q = [i]; id[i] = k; for (let n = 0; n < q.length; n++) for (const j of m.nb(q[n])) if (id[j] < 0 && ok(j) && step(q[n], j)) { id[j] = k; q.push(j); } k++; } return id; }
// Every palace stands on a big piece of high land with room for a town, its mines and its trees. Other hills get open ground around the ore too.
// The coast stays low, so piers stand beside the water.
function raiseLand(m, starts, rand) {
  const no = new Set([...m.arena.keys(), ...m.climbs.keys()]); for (const k in m.sites) for (const i of m.within(m.sites[k], 2)) no.add(i);
  const wet = i => m.nb(i).some(j => m.isWater(j)), free = i => m.passLand(i) && !no.has(i) && !wet(i) && m.nb(i).length === 6, base = new Set();
  starts.forEach((s, k) => { for (const i of m.withinF('istana', s, 4)) { const d = m.distF('istana', s, i); if (!(free(i) || d < 2) || starts.some((o, q) => q !== k && m.dist(o, i) < d + 2)) continue; if (d < 4 || rand() < 0.3 && m.nb(i).filter(j => m.distF('istana', s, j) === 3 && free(j)).length > 1) base.add(i); } });
  for (const i of base) if (![...m.nb(i)].some(j => base.has(j)) && m.terrain[i] !== 'hills') base.delete(i); // no single stones
  for (const i of base) m.up[i] = 1;
  for (let i = 0; i < m.n; i++) if (m.terrain[i] === 'hills' && !base.has(i)) { if (no.has(i)) { m.terrain[i] = 'plains'; continue; } const near = m.nb(i).filter(j => m.terrain[j] === 'hills').length; if (near >= 3 && rand() < 0.45 && starts.every(s => m.dist(s, i) > 3)) m.terrain[i] = 'plains'; m.up[i] = 1; }
  const done = new Set(base), nearBase = i => base.has(i) || m.nb(i).some(j => base.has(j));
  for (let i = 0; i < m.n; i++) { if (!m.up[i] || done.has(i)) continue; const G = [i]; done.add(i); for (let k = 0; k < G.length; k++) for (const j of m.nb(G[k])) if (m.up[j] && !done.has(j)) { done.add(j); G.push(j); }
    const want = G.length + 3 + Math.min(6, G.filter(j => m.terrain[j] === 'hills').length * 2); let tries = 40;
    while (G.length < want && tries--) { let b = -1, bs = -1e9; for (const g of G) for (const j of m.nb(g)) if (!m.up[j] && free(j) && !nearBase(j)) { const sc = m.nb(j).filter(q => m.up[q]).length * 2 + (m.terrain[j] === 'plains' ? 1.5 : 0) + rand(); if (sc > bs) { bs = sc; b = j; } } if (b < 0) break; m.up[b] = 1; done.add(b); G.push(b); } }
}
// Four flat tiles around a land boss are the fighting ground (arena), with a way to it on each side (climbs).
// The homes of the three bosses, far from every palace: a peak 5 steps high, a deep pit and a ring island in the ocean.
function placeSites(m, starts, rand, col, isle) {
  const tall = [], near = i => Math.min(...starts.map(s => m.dist(s, i))), dirs = i => { const [q, r] = m.axial(i); return [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]].map(([a, b]) => m.fromAxial(q + a, r + b)); };
  let c = -1, bs = -1; for (let r = 3; r < m.H - 3; r++) { const i = m.idx(col, r), d = Math.min(12, near(i)) + rand() * 1.5; if (d > bs) { bs = d; c = i; } }
  for (const i of m.within(c, 2)) { m.terrain[i] = 'sea'; m.deposit[i] = null; } const ring = dirs(c); ring.forEach((i, k) => { m.terrain[i] = k > 3 ? 'shallow' : k === 1 ? 'jungle' : 'plains'; }); m.sites.laut = c; m.block.add(c);
  const joined = (foot, shut) => { if (isle) return true; const id = regions(m, i => m.passLand(i) && !shut.includes(i), () => true); return starts.every(s => id[s] === id[starts[0]]) && foot.filter(j => id[j] === id[starts[0]]).length >= 3; };
  for (const [k, depth, back] of [['garuda', 1.25, [0.9, 0.68]], ['ogre', -0.62, [0.5, 0.42]]]) {
    let best = null;
    for (const far of [9, 8, 7, 6, 5]) {
      const L = []; for (let i = 0; i < m.n; i++) { if (!m.passLand(i) && !isle || near(i) < far || m.dist(i, m.sites.laut) < 5 || m.sites.garuda !== undefined && m.dist(i, m.sites.garuda) < 5) continue; const N = dirs(i); if (N.some(j => j < 0 || dirs(j).some(q => q < 0))) continue; const wet = m.within(i, 2).filter(j => m.isWater(j)).length; if (wet > 5 && !isle) continue; const d = starts.map(s => m.dist(s, i)).sort((a, b) => a - b); L.push([i, Math.min(d[0], 10) - Math.abs((d[1] ?? d[0]) - d[0]) * 0.8 - wet * 0.5 + rand() * 2.5]); }
      L.sort((a, b) => b[1] - a[1]);
      for (const [i] of L.slice(0, 40)) {
        const N = dirs(i), F = [0, 3, 4, 5].map(q => dirs(N[q])[q]), all = m.within(i, 2), old = all.map(j => [j, m.terrain[j], m.deposit[j]]); m.terrain[i] = 'mountain'; N.forEach((j, q) => { m.terrain[j] = q === 1 || q === 2 ? 'mountain' : 'plains'; }); for (const j of all) if (F.includes(j) || m.isWater(j)) m.terrain[j] = 'plains'; for (const j of all) m.deposit[j] = null;
        if (joined(F, N)) { best = i; break; } for (const [j, t, d] of old) { m.terrain[j] = t; m.deposit[j] = d; }
      }
      if (best !== null) break;
    }
    if (best === null) continue; const N = dirs(best); m.sites[k] = best; for (const q of [0, 3, 4, 5]) { m.arena.set(N[q], best); m.climbs.set(dirs(N[q])[q], N[q]); tall.push([N[q], depth]); } tall.push([best, depth], [N[1], back[0]], [N[2], back[1]]);
  }
  return tall;
}
// a small bay or river so that every palace has water for fishing and boats inside its borders
function inlet(m, s, far, starts) {
  if (m.within(s, 3).filter(i => m.terrain[i] === 'plains' && m.coastal(i)).length >= 2) return; let to = -1, bd = far + 1; for (let i = 0; i < m.n; i++) if (m.terrain[i] === 'sea') { const d = m.dist(i, s); if (d < bd) { bd = d; to = i; } } if (to < 0) { // too far from the sea: a small lake
    const c = m.within(s, 5).filter(i => m.dist(i, s) === 5 && m.nb(i).length === 6 && starts.every(q => m.dist(q, i) >= 5)).sort((a, b) => (m.high(a) ? 1 : 0) - (m.high(b) ? 1 : 0) || a * 7919 % 101 - b * 7919 % 101)[0]; if (c === undefined) return;
    for (const i of [c, ...m.nb(c)]) if (m.dist(i, s) >= 4 && m.dist(i, s) <= 5) { m.terrain[i] = 'shallow'; m.deposit[i] = null; } for (const i of m.within(c, 2)) if (m.dist(i, s) === 3 && m.terrain[i] !== 'plains' && !m.high(i)) m.terrain[i] = 'plains'; return;
  }
  let c = to; while (m.dist(c, s) > 4) { const nx = m.nb(c).filter(j => m.dist(j, s) < m.dist(c, s))[0]; if (nx === undefined) break; c = nx; m.terrain[c] = 'shallow'; m.deposit[c] = null; } for (const j of m.nb(c)) if (m.dist(j, s) === 3 && m.terrain[j] !== 'plains') { m.terrain[j] = 'plains'; m.deposit[j] = null; }
}

// Every group of hills gets ramps: one to each stretch of low land beside it, more for bigger groups.
function makeRamps(m, starts) {
  const group = (ok) => { const id = new Int32Array(m.n).fill(-1), L = []; for (let i = 0; i < m.n; i++) if (ok(i) && id[i] < 0) { const q = [i]; id[i] = L.length; for (let k = 0; k < q.length; k++) for (const j of m.nb(q[k])) if (ok(j) && id[j] < 0) { id[j] = L.length; q.push(j); } L.push(q); } return [id, L]; };
  const [, hills] = group(i => m.high(i)), [low] = group(i => !m.high(i) && m.passLand(i));
  for (const H of hills) {
    const cand = []; for (const h of H) for (const l of m.nb(h)) if (low[l] >= 0 && !m.arena.has(l)) { const d = Math.min(...starts.map(s => m.dist(s, l))); cand.push([l, h, (m.isWater(l) ? 20 : 0) + (m.terrain[l] === 'plains' ? 0 : 1) + (m.ramps.has(l) ? 6 : 0) + (m.climbs.has(l) ? 30 : 0) + (m.coastal(l) ? 5 : 0) + Math.min(d, 8) * 0.3]); }
    const mine = [], put = (list) => { let b = null, bs = 1e9; for (const c of list) { const near = mine.length ? Math.min(...mine.map(q => m.dist(q[0], c[0]))) : 9, sc = c[2] - Math.min(near, 7) * 1.5; if (sc < bs) { bs = sc; b = c; } } if (!b) return; mine.push(b); if (!m.ramps.has(b[0])) m.ramps.set(b[0], []); if (!m.ramps.get(b[0]).includes(b[1])) m.ramps.get(b[0]).push(b[1]); m.rampEdge.add(m.edge(b[0], b[1])); };
    for (const g of new Set(cand.map(c => low[c[0]]))) put(cand.filter(c => low[c[0]] === g));
    const home = H.some(h => starts.includes(h)); for (const s of starts) if (home && H.includes(s)) while (mine.filter(q => m.dist(q[0], s) <= 5).length < 3) { const rest = cand.filter(c => c[2] < 20 && m.dist(c[0], s) <= 5 && !mine.includes(c) && !m.ramps.has(c[0])); if (!rest.length) break; put(rest); } // three ways down from every town
    while (mine.length < (home ? 3 : 1 + Math.floor(H.length / 6))) { const rest = cand.filter(c => c[2] < 20 && !mine.includes(c) && !m.ramps.has(c[0])); if (!rest.length) break; put(rest); }
  }
}

function prepareStart(m, s, rand) {
  const F = m.foot('istana', s);
  for (const i of new Set([...m.within(s, 1), ...F])) { m.terrain[i] = 'plains'; m.deposit[i] = null; }
  for (const i of m.withinF('istana', s, 1).concat(m.within(s, 2))) if (m.terrain[i] === 'mountain' || m.terrain[i] === 'sea' || m.terrain[i] === 'shallow') m.terrain[i] = 'plains';
  const ring = m.within(s, 4).filter(i => m.dist(i, s) >= 2 && !F.includes(i));
  const need = [['forest', null, 4], ['hills', 'gold', 1], ['hills', 'iron', 1], ['jungle', null, 2]];
  for (const [t, dep, count] of need) {
    let have = ring.filter(i => m.terrain[i] === t && (!dep || m.deposit[i] === dep) && m.dist(i, s) <= (dep ? 2 : 3)).length;
    const cand = ring.filter(i => (m.terrain[i] === 'plains' || dep && (m.terrain[i] === 'forest' || m.terrain[i] === 'jungle' || m.terrain[i] === 'mountain')) && m.dist(i, s) >= 2 && m.dist(i, s) <= (dep ? 2 : 3));
    while (have < count && cand.length) {
      const i = cand.splice(Math.floor(rand() * cand.length), 1)[0];
      m.terrain[i] = t; if (dep) m.deposit[i] = dep; have++;
    }
  }
  // keep a few plains next to the palace
  let plains = m.within(s, 2).filter(i => m.terrain[i] === 'plains').length;
  for (const i of m.within(s, 2)) { if (plains >= 10) break; if (m.terrain[i] !== 'plains' && m.dist(i, s) === 2 && m.terrain[i] !== 'hills') { m.terrain[i] = 'plains'; plains++; } }
  // trees and ore are kept for camps and mines, so every palace gets enough open land for its town
  const near = m.withinF('istana', s, 3).filter(i => !F.includes(i)); plains = near.filter(i => m.terrain[i] === 'plains').length; let wood = near.filter(i => m.terrain[i] === 'forest' || m.terrain[i] === 'jungle').length;
  for (const t of ['jungle', 'mountain', 'forest', 'shallow', 'sea', 'hills']) for (const i of near) { if (plains >= 18) break; const k = m.terrain[i]; if (k !== t || (wood <= 6 && (t === 'jungle' || t === 'forest'))) continue; if (t === 'hills' && near.filter(j => m.terrain[j] === 'hills' && m.deposit[j] === m.deposit[i]).length <= 2) continue; m.terrain[i] = 'plains'; if (t === 'jungle' || t === 'forest') wood--; plains++; }
}

function carve(m, a, b) {
  const [q1, r1] = m.axial(a), [q2, r2] = m.axial(b);
  const N = m.dist(a, b);
  for (let k = 0; k <= N; k++) {
    const t = N ? k / N : 0;
    const q = q1 + (q2 - q1) * t, r = r1 + (r2 - r1) * t;
    let rx = Math.round(q), rz = Math.round(r), ry = Math.round(-q - r);
    const dx = Math.abs(rx - q), dz = Math.abs(rz - r), dy = Math.abs(ry + q + r);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry;
    const i = m.fromAxial(rx, rz);
    if (i < 0) continue;
    if (!m.passLand(i)) { m.terrain[i] = 'plains'; m.deposit[i] = null; }
  }
}

// A* on the hex grid. passable(i) -> bool, cost(i) -> number
export function findPath(m, from, to, passable, cost, maxNodes = 4000) {
  if (from === to) return [];
  const open = [from], g = new Map([[from, 0]]), came = new Map(), f = new Map([[from, m.dist(from, to)]]);
  const closed = new Set(); let nodes = 0;
  let bestNode = from, bestH = m.dist(from, to);
  while (open.length && nodes++ < maxNodes) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (f.get(open[k]) < f.get(open[bi])) bi = k;
    const cur = open.splice(bi, 1)[0];
    if (cur === to) break;
    closed.add(cur);
    for (const j of m.nb(cur)) {
      if (closed.has(j)) continue;
      if (j !== to && !passable(j, cur)) continue;
      if (j === to && !passable(j, cur)) { // target blocked: stop next to it
        const h0 = 0; if (h0 < bestH || bestNode === from) { bestH = 0.5; bestNode = cur; }
        continue;
      }
      const ng = g.get(cur) + cost(j, cur);
      if (!g.has(j) || ng < g.get(j)) {
        g.set(j, ng); came.set(j, cur); const h = m.dist(j, to); f.set(j, ng + h);
        if (h < bestH) { bestH = h; bestNode = j; }
        if (!open.includes(j)) open.push(j);
      }
    }
  }
  const end = came.has(to) ? to : bestNode;
  const path = []; let c = end;
  while (c !== from && c !== undefined) { path.push(c); c = came.get(c); }
  if (c !== from) return [];
  return path.reverse();
}
