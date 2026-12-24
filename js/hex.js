// Hex math, seeded map generation and pathfinding. Pointy-top hexes, odd-r offset storage.
import { TERRAIN } from './data.js';

export const SQ3 = Math.sqrt(3);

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
    this.height = new Float32Array(this.n);
    this.ramps = new Map(); this.rampEdge = new Set(); // ramp tile -> hills it leads up to
    this.nbCache = [];
    for (let i = 0; i < this.n; i++) this.nbCache.push(this._nb(i));
  }
  col(i) { return i % this.W; }
  row(i) { return (i / this.W) | 0; }
  idx(c, r) { return (c < 0 || r < 0 || c >= this.W || r >= this.H) ? -1 : r * this.W + c; }
  axial(i) { const c = this.col(i), r = this.row(i); return [c - ((r - (r & 1)) >> 1), r]; }
  fromAxial(q, r) { return this.idx(q + ((r - (r & 1)) >> 1), r); }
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
  high(i) { return this.terrain[i] === 'hills'; }
  // up or down a hill only over a ramp
  step(a, b) { return this.high(a) === this.high(b) || this.rampEdge.has(this.edge(a, b)); }
  // shape of a ramp, 0 at the foot to 1 at the top. t = steps from the middle of the low tile to the hill, o = sideways
  rise(t, o) { const u = t <= -0.2 ? 0 : t < 0.2 ? (t + 0.2) * (t + 0.2) / 0.8 : t, k = Math.max(0, Math.min(1, (Math.abs(o) - 0.27) / 0.38)); return Math.min(1, u / 0.84) * (1 - k * k * (3 - 2 * k)); }
  // height of the ground at a point, with the ramps
  groundY(x, z) {
    const i = this.pick(x, z); if (i < 0) return 0; const L = this.ramps.get(i); let y = this.height[i]; if (!L) return y; const [cx, cz] = this.world(i), y0 = y;
    for (const h of L) { const [u, w] = this.world(h), dx = (u - cx) / SQ3, dz = (w - cz) / SQ3; y = Math.max(y, y0 + (this.height[h] - y0) * this.rise((x - cx) * dx + (z - cz) * dz, (x - cx) * dz - (z - cz) * dx)); }
    return y;
  }
  isWater(i) { return !!TERRAIN[this.terrain[i]].water; }
  passLand(i) { return TERRAIN[this.terrain[i]].pass; }
  passWater(i) { return this.isWater(i); }
  coastal(i) { return !this.isWater(i) && this.nb(i).some(j => this.terrain[j] === 'sea' || this.terrain[j] === 'shallow'); }
}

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

export function generateMap(seed, targetHexes, players) {
  const rand = mulberry32(seed);
  const inner = Math.max(targetHexes, 64);
  const iw = Math.round(Math.sqrt(inner * 1.7)), ih = Math.round(inner / iw);
  const W = iw + 4, H = ih + 4;
  const m = new HexMap(W, H);
  const n1 = makeNoise(rand, W, H, 4), n2 = makeNoise(rand, W, H, 2), nm = makeNoise(rand, W, H, 3);
  const cx = (W - 1) / 2, cy = (H - 1) / 2;
  const elev = new Float32Array(m.n), moist = new Float32Array(m.n);
  for (let i = 0; i < m.n; i++) {
    const c = m.col(i), r = m.row(i);
    const ex = Math.abs(c - cx) / (cx), ey = Math.abs(r - cy) / (cy);
    const edge = Math.max(ex, ey);
    let e = 0.65 * n1(c, r) + 0.35 * n2(c, r);
    e = e * 0.9 + 0.35 - Math.pow(Math.max(0, edge - 0.55) / 0.45, 2) * 0.9;
    if (c < 2 || r < 2 || c >= W - 2 || r >= H - 2) e = -1;
    elev[i] = e; moist[i] = nm(c, r);
  }
  // classify by rank so every map has similar amounts
  const land = []; for (let i = 0; i < m.n; i++) if (elev[i] > 0.28) land.push(i);
  land.sort((a, b) => elev[b] - elev[a]);
  const nMount = Math.round(land.length * 0.04), nHill = Math.round(land.length * 0.13);
  for (let i = 0; i < m.n; i++) m.terrain[i] = elev[i] > 0.28 ? 'plains' : 'sea';
  land.forEach((i, k) => {
    if (k < nMount) m.terrain[i] = 'mountain';
    else if (k < nMount + nHill) m.terrain[i] = 'hills';
    else if (moist[i] > 0.66) m.terrain[i] = 'jungle';
    else if (moist[i] > 0.51) m.terrain[i] = 'forest';
  });
  // rivers: from a few high points walk downhill to the sea as shallow fords
  const rivers = Math.max(1, Math.round(land.length / 160));
  for (let k = 0; k < rivers; k++) {
    let i = land[Math.floor(rand() * Math.min(land.length, nMount + nHill + 5))];
    for (let step = 0; step < 40 && i >= 0; step++) {
      if (m.terrain[i] === 'sea') break;
      if (m.terrain[i] !== 'mountain') m.terrain[i] = 'shallow';
      let best = -1, be = elev[i] + 0.02;
      for (const j of m.nb(i)) if (elev[j] < be && m.terrain[j] !== 'shallow') { be = elev[j]; best = j; }
      if (best < 0) { const opts = m.nb(i).filter(j => m.terrain[j] !== 'shallow'); best = opts.length ? opts[Math.floor(rand() * opts.length)] : -1; }
      i = best;
    }
  }
  for (let i = 0; i < m.n; i++) if (m.terrain[i] === 'hills') m.deposit[i] = rand() < 0.5 ? 'gold' : 'iron';

  // start positions on an ellipse
  const starts = [];
  const a0 = rand() * Math.PI * 2;
  for (let p = 0; p < players; p++) {
    const a = a0 + (p / players) * Math.PI * 2;
    const tx = cx + Math.cos(a) * (cx - 2) * 0.62, ty = cy + Math.sin(a) * (cy - 2) * 0.62;
    let best = -1, bd = 1e9;
    for (let i = 0; i < m.n; i++) {
      if (m.terrain[i] === 'sea' || m.col(i) < 4 || m.row(i) < 4 || m.col(i) >= W - 4 || m.row(i) >= H - 4) continue;
      const d = (m.col(i) - tx) ** 2 + (m.row(i) - ty) ** 2;
      if (d < bd && starts.every(s => m.dist(s, i) >= 5)) { bd = d; best = i; }
    }
    if (best < 0) best = m.idx(Math.round(tx), Math.round(ty));
    starts.push(best);
  }
  for (const s of starts) prepareStart(m, s, rand);
  // connect starts over land
  for (let k = 0; k < starts.length; k++) carve(m, starts[k], starts[(k + 1) % starts.length]);
  for (let i = 0; i < m.n; i++) {
    const t = m.terrain[i];
    m.height[i] = t === 'sea' ? -0.45 : t === 'shallow' ? -0.25 : t === 'hills' ? 0.22 : t === 'mountain' ? 0.35 : 0;
  }
  makeRamps(m, starts);
  return { map: m, starts };
}

// Every group of hills gets ramps: one to each stretch of low land beside it, more for bigger groups.
function makeRamps(m, starts) {
  const group = (ok) => { const id = new Int32Array(m.n).fill(-1), L = []; for (let i = 0; i < m.n; i++) if (ok(i) && id[i] < 0) { const q = [i]; id[i] = L.length; for (let k = 0; k < q.length; k++) for (const j of m.nb(q[k])) if (ok(j) && id[j] < 0) { id[j] = L.length; q.push(j); } L.push(q); } return [id, L]; };
  const [, hills] = group(i => m.high(i)), [low] = group(i => !m.high(i) && m.passLand(i));
  for (const H of hills) {
    const cand = []; for (const h of H) for (const l of m.nb(h)) if (low[l] >= 0) { const d = Math.min(...starts.map(s => m.dist(s, l))); cand.push([l, h, (m.isWater(l) ? 20 : 0) + (m.terrain[l] === 'plains' ? 0 : 1) + (m.ramps.has(l) ? 6 : 0) + (d < 2 ? 5 : 0) + Math.min(d, 8) * 0.3]); }
    const mine = [], put = (list) => { let b = null, bs = 1e9; for (const c of list) { const near = mine.length ? Math.min(...mine.map(q => m.dist(q[0], c[0]))) : 9, sc = c[2] - Math.min(near, 5) * 1.5; if (sc < bs) { bs = sc; b = c; } } if (!b) return; mine.push(b); if (!m.ramps.has(b[0])) m.ramps.set(b[0], []); if (!m.ramps.get(b[0]).includes(b[1])) m.ramps.get(b[0]).push(b[1]); m.rampEdge.add(m.edge(b[0], b[1])); };
    for (const g of new Set(cand.map(c => low[c[0]]))) put(cand.filter(c => low[c[0]] === g));
    for (const h of H) if (starts.some(s => m.dist(s, h) <= 3) && !mine.some(q => q[1] === h)) put(cand.filter(c => c[1] === h && c[2] < 20)); // mines beside a palace get their own
    while (mine.length < 1 + Math.floor(H.length / 3)) { const rest = cand.filter(c => c[2] < 20 && !mine.includes(c) && !m.ramps.has(c[0])); if (!rest.length) break; put(rest); }
  }
}

function prepareStart(m, s, rand) {
  for (const i of m.within(s, 1)) m.terrain[i] = 'plains';
  for (const i of m.within(s, 2)) if (m.terrain[i] === 'mountain' || m.terrain[i] === 'sea' || m.terrain[i] === 'shallow') m.terrain[i] = 'plains';
  const ring = m.within(s, 4).filter(i => m.dist(i, s) >= 2);
  const need = [['forest', null, 4], ['hills', 'gold', 1], ['hills', 'iron', 1], ['jungle', null, 2]];
  for (const [t, dep, count] of need) {
    let have = ring.filter(i => m.terrain[i] === t && (!dep || m.deposit[i] === dep) && m.dist(i, s) <= (dep ? 2 : 3)).length;
    const cand = ring.filter(i => m.terrain[i] === 'plains' && m.dist(i, s) >= 2 && m.dist(i, s) <= (dep ? 2 : 3));
    while (have < count && cand.length) {
      const i = cand.splice(Math.floor(rand() * cand.length), 1)[0];
      m.terrain[i] = t; if (dep) m.deposit[i] = dep; have++;
    }
  }
  // keep a few plains next to the palace
  let plains = m.within(s, 2).filter(i => m.terrain[i] === 'plains').length;
  for (const i of m.within(s, 2)) { if (plains >= 10) break; if (m.terrain[i] !== 'plains' && m.dist(i, s) === 2 && m.terrain[i] !== 'hills') { m.terrain[i] = 'plains'; plains++; } }
  // trees and ore are kept for camps and mines, so every palace gets enough open land for its town
  const near = m.within(s, 3); plains = near.filter(i => m.terrain[i] === 'plains').length; let wood = near.filter(i => m.terrain[i] === 'forest' || m.terrain[i] === 'jungle').length;
  for (const t of ['jungle', 'mountain', 'forest', 'shallow', 'sea', 'hills']) for (const i of near) { if (plains >= 17) break; const k = m.terrain[i]; if (k !== t || (wood <= 6 && (t === 'jungle' || t === 'forest'))) continue; if (t === 'hills' && near.filter(j => m.terrain[j] === 'hills' && m.deposit[j] === m.deposit[i]).length <= 2) continue; m.terrain[i] = 'plains'; if (t === 'jungle' || t === 'forest') wood--; plains++; }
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
    if (m.terrain[i] === 'sea') m.terrain[i] = 'shallow';
    else if (m.terrain[i] === 'mountain') m.terrain[i] = 'hills';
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
