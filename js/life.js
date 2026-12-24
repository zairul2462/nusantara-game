// City life: roads that build themselves along the hex edges, traffic, townspeople, parks, kites, football, smoke, birds,
// and the villagers you can tap. Only for the eyes: nothing here changes the match, so it is never sent over the network.
import * as THREE from 'three';
import { citizen, worker, traffic, prop } from './units.js';

const TAU = Math.PI * 2, hash = n => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const CLOTH = [0xd8483a, 0x3a7ab8, 0xf0b83a, 0x5aa04a, 0xe8e2d2, 0x8a5ab0, 0xe8843a, 0x3aa49a, 0xe07a9a, 0x6a4a3a].map(c => new THREE.Color(c));
const SKY = [0xf4f1e8, 0xe8b83c, 0xd8483a, 0x4aa8c8, 0x7a6ac8, 0x5ab88a].map(c => new THREE.Color(c)), WHITE = new THREE.Color(0xffffff);
const WALLS = new Set(['kubu', 'pintu']), COAST = new Set(['jeti', 'pelabuhan']);
const ROAD_W = [0.095, 0.11, 0.145, 0.145], LANE = [0.045, 0.05, 0.07, 0.07], WALK = [0.075, 0.095, 0.125, 0.125];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

export class Life {
  constructor(R) {
    this.R = R; this.map = R.map; this.time = 0; this.batches = new Map(); this.towns = new Map(); this.wk = new Map(); this.sig = new Map(); this.pickList = []; this.selW = null;
    this.buildGraph();
    this.roadMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xf0ece6, transparent: true, opacity: 0.5, depthWrite: false }), 500); this.smoke.frustumCulled = false; this.smoke.count = 0; R.scene.add(this.smoke);
    const lg = new THREE.BufferGeometry(); this.linePos = new Float32Array(64 * 6); lg.setAttribute('position', new THREE.BufferAttribute(this.linePos, 3)); this.lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); this.lines.frustumCulled = false; R.scene.add(this.lines);
    const rg = new THREE.RingGeometry(0.1, 0.13, 20); rg.rotateX(-Math.PI / 2); this.ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false })); this.ring.renderOrder = 6; this.ring.visible = false; R.scene.add(this.ring);
  }

  // ---------- corner graph: every hex corner is a crossing, every hex edge can become a road ----------
  buildGraph() {
    const m = this.map, key = (x, z) => Math.round(x * 40) + ',' + Math.round(z * 40), byKey = new Map(); this.N = []; this.corner = new Int32Array(m.n * 6); this.E = new Map();
    for (let i = 0; i < m.n; i++) { const [cx, cz] = m.world(i); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, x = cx + Math.cos(a), z = cz + Math.sin(a), q = key(x, z); let id = byKey.get(q); if (id === undefined) { id = this.N.length; byKey.set(q, id); this.N.push({ x, z, y: 0, land: false, hi: false, adj: [] }); } this.corner[i * 6 + k] = id; if (!m.isWater(i)) { const n = this.N[id]; n.land = true; n.y = Math.max(n.y, m.height[i]); if (m.high(i)) n.hi = true; } } }
    for (let i = 0; i < m.n; i++) for (let k = 0; k < 6; k++) {
      const a = this.corner[i * 6 + k], b = this.corner[i * 6 + (k + 1) % 6], id = a < b ? a * 65536 + b : b * 65536 + a; let e = this.E.get(id); if (!e) { e = { id, a: Math.min(a, b), b: Math.max(a, b), hex: [], land: 0, water: 0 }; this.E.set(id, e); }
      e.hex.push(i); const t = m.terrain[i]; if (m.isWater(i)) e.water++; else if (t !== 'mountain') e.land++;
    }
    // a road never climbs a cliff: hill corners only join along the hill itself
    for (const e of this.E.values()) { const A = this.N[e.a], B = this.N[e.b]; e.ok = A.hi === B.hi && (!A.hi || e.hex.some(h => m.high(h))); }
    for (const e of this.E.values()) if (e.land && e.ok) { const A = this.N[e.a], B = this.N[e.b], c = 1 + e.water * 0.9 + (2 - e.land - e.water > 0 ? 0.8 : 0) + Math.abs(A.y - B.y) * 4; A.adj.push([e.b, e, c]); B.adj.push([e.a, e, c]); }
    // ramps: low corners -> middle of the ramp tile -> top of the ramp
    this.top = new Map(); this.topOf = new Map(); const link = (a, b, h) => { const e = { id: Math.min(a, b) * 65536 + Math.max(a, b), a, b, hex: [h], land: 1, water: 0, ok: true }; this.N[a].adj.push([b, e, 1]); this.N[b].adj.push([a, e, 1]); };
    for (const [l, L] of m.ramps) {
      if (m.isWater(l)) continue; const [x, z] = m.world(l), c = this.N.length; this.N.push({ x, z, y: 0, land: true, hi: false, adj: [] });
      for (let k = 0; k < 6; k++) { const q = this.corner[l * 6 + k]; if (!this.N[q].hi && this.N[q].land) link(q, c, l); }
      for (const h of L) { const [u, w] = m.world(h), t = this.N.length; this.N.push({ x: (x + u) / 2, z: (z + w) / 2, y: m.height[h], land: true, hi: true, adj: [] }); link(c, t, l); this.top.set(m.edge(l, h), t); if (!this.topOf.has(h)) this.topOf.set(h, []); this.topOf.get(h).push(t); }
    }
  }
  // cheapest way from any of `from` (Set) to node `to`; roads already there are cheap to follow
  route(from, to, used, max = 16, shut = null) { // shut: corners where a wall stands
    if (from.has(to)) return []; const D = new Map(), prev = new Map(), open = []; for (const f of from) { D.set(f, 0); open.push([0, f]); }
    while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [d, n] = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (d > D.get(n)) continue; if (n === to) { const out = []; let c = to; while (prev.has(c)) { const [p, e] = prev.get(c); out.push(e); c = p; } return out.reverse(); } if (d > max) return null; for (const [j, e, c] of this.N[n].adj) { if (shut && (shut.has(n) || shut.has(j))) continue; const nd = d + (used && used.has(e.id) ? c * 0.55 : c); if (nd < (D.get(j) ?? 1e9)) { D.set(j, nd); prev.set(j, [n, e]); open.push([nd, j]); } } }
    return null;
  }

  // ---------- snapshot ----------
  update(snap) {
    const R = this.R, by = new Map(), own = {}; for (const q of R.owner) if (q >= 0) own[q] = (own[q] || 0) + 1; for (const b of snap.b) { if (!R.allies.has(b[2]) && !R.explored[b[3]] && !R.meta.spectate) continue; if (!by.has(b[2])) by.set(b[2], []); by.get(b[2]).push(b); }
    for (const [o, list] of by) { const age = snap.p[o][2], sig = age + ':' + list.map(b => b[0] + (b[5] >= 100 ? 'k' : 'b')).join() + ':' + R.meta.players[o].kingdom + ':' + own[o]; if (this.sig.get(o) !== sig) { this.sig.set(o, sig); this.rebuildTown(o, list, age); } this.syncWorkers(o, list, snap.p[o]); }
    this.sceneHex = []; for (const T of this.towns.values()) for (const S of T.scenes) this.sceneHex.push(S.h);
    for (const o of [...this.towns.keys()]) if (!by.has(o)) { this.dropTown(o); this.sig.delete(o); this.wk.delete(o); }
  }
  dropTown(o) { const t = this.towns.get(o); if (!t) return; for (const k of ['mesh', 'glow']) if (t[k]) { this.R.scene.remove(t[k]); t[k].geometry.dispose(); } this.towns.delete(o); }
  rebuildTown(o, list, age) {
    this.dropTown(o); const m = this.map, bs = list.filter(b => !WALLS.has(b[1])), T = { o, age, tours: [], rings: [], statics: [], scenes: [], smoke: [], hub: null, used: new Set() }; this.towns.set(o, T); if (!bs.length) return;
    const shut = new Set(); for (const b of list) if (b[10] !== undefined) for (let k = 0; k < 6; k++) { const id = this.corner[b[3] * 6 + k]; for (let j = 0; j < 6; j++) if (this.corner[b[10] * 6 + j] === id) shut.add(id); }
    for (const b of list) if (b[10] !== undefined) { const t = this.top.get(m.edge(b[3], b[10])); if (t !== undefined) shut.add(t); }
    const hub = bs.find(b => b[1] === 'istana') || bs.find(b => b[1] === 'kota') || bs[0], front = b => { const t = (this.topOf.get(b[3]) || []).find(q => !shut.has(q)), hi = m.high(b[3]); return t ?? this.corner[b[3] * 6 + ([1, 0, 2, 5, 3, 4].find(k => { const q = this.corner[b[3] * 6 + k]; return !shut.has(q) && this.N[q].hi === hi; }) ?? 1)]; }; T.hub = hub[3];
    const net = new Set([front(hub)]), E = new Map(); const add = e => { E.set(e.id, e); net.add(e.a); net.add(e.b); };
    for (const b of bs.slice().sort((a, c) => m.dist(a[3], hub[3]) - m.dist(c[3], hub[3]))) { const to = front(b), r = this.route(net, to, E, 16, shut); if (r) r.forEach(add); else net.add(to); }
    if (age >= 2) for (const b of bs) if (!WALLS.has(b[1])) for (let k = 0; k < 6; k++) { const a = this.corner[b[3] * 6 + k], c = this.corner[b[3] * 6 + (k + 1) % 6], e = this.E.get(a < c ? a * 65536 + c : c * 65536 + a); if (e && e.land && e.ok && !e.water && !shut.has(a) && !shut.has(c)) add(e); }
    T.used = new Set(E.keys()); this.paintRoads(T, [...E.values()], bs); this.makeTours(T, [...E.values()]);
    // people walking around each building, bits in the yard
    for (const b of bs) {
      if (b[5] < 100) continue; const [x, z] = m.world(b[3]), y = m.height[b[3]], t = b[1], n = { pasar: 5, kota: 4, istana: 3, rumah: 2, balai: 2, wonder: 5 }[t] || (hash(b[0]) < 0.4 ? 1 : 0);
      if (!WALLS.has(t) && !COAST.has(t)) for (let i = 0; i < n; i++) T.rings.push({ x, y, z, a: hash(b[0] * 7 + i) * TAU, v: (hash(b[0] + i * 31) < 0.5 ? -1 : 1) * 0.055, g: Math.floor(hash(b[0] * 3 + i) * 2.6), c: Math.floor(hash(b[0] * 5 + i) * CLOTH.length) });
      if (!WALLS.has(t) && !COAST.has(t) && t !== 'sawah') for (const s of [-1, 1]) T.statics.push({ n: 'yard' + age + (hash(b[0] + s) < 0.5 ? 'a' : 'b'), x: x + s * 0.72, y, z: z + (hash(b[0] * 9 + s) - 0.5) * 0.3, r: hash(b[0] + s * 5) * TAU, s: 1 });
      if (age < 2 && t === 'rumah') for (let i = 0; i < 3; i++) T.rings.push({ x, y, z, a: hash(b[0] * 11 + i) * TAU, v: 0.03, pet: 'chicken', w: 1 });
    }
    // lamps along the bigger streets
    if (age >= 2) { let i = 0; for (const e of E.values()) if (i++ % 3 === 0) { const A = this.N[e.a], B = this.N[e.b], nx = B.z - A.z, nz = -(B.x - A.x); T.statics.push({ n: 'yard' + age + (age === 2 ? 'a' : 'b'), x: (A.x + B.x) / 2 + nx * 0.185, y: (A.y + B.y) / 2, z: (A.z + B.z) / 2 + nz * 0.185, r: 0, s: 1.15 }); } }
    // empty land beside buildings becomes football pitches, kite fields, parks and grazing
    const occ = new Set(bs.map(b => b[3])), seen = new Set(), room = []; for (const b of bs) for (const h of m.nb(b[3])) if (!occ.has(h) && !seen.has(h) && !m.ramps.has(h) && ['plains', 'jungle', 'forest'].includes(m.terrain[h]) && this.R.owner[h] === o && !m.coastal(h)) { seen.add(h); room.push(h); }
    const rk = h => hash(h) + (m.terrain[h] === 'plains' ? 0 : m.terrain[h] === 'jungle' ? 1 : 2); room.sort((a, b) => rk(a) - rk(b)); let k = 0; const kinds = ['ball', 'kite', age < 2 ? 'farm' : 'park', 'park', 'kite', 'none', age < 2 ? 'farm' : 'park', 'ball', 'none']; const lim = Math.min(room.length, Math.max(2, Math.ceil(bs.length * 0.45)));
    for (const h of room.slice(0, lim)) { const kind = kinds[k++ % kinds.length]; if (kind === 'none') continue; const [x, z] = m.world(h); T.scenes.push({ kind, h, x, y: m.height[h], z, ry: Math.floor(hash(h) * 3) * Math.PI / 3 + (kind === 'ball' ? Math.PI / 6 : 0), seed: h }); }
  }
  // Straight pieces stop a little before each crossing. Bends are drawn as curves and three-way crossings as rounded corners,
  // with every kerb, rail and light line following the same curve, so the road has no seams.
  paintRoads(T, edges, bs) {
    const P = [], C = [], GP = [], GC = [], col = new THREE.Color(), age = T.age, w = ROAD_W[age], up = 0.016, N = this.N, m = this.map, cut = 0.3, SEG = 7; let sd = 1; const rnd = () => hash(sd++);
    const quad = (pp, cc, a, b, c, d, h, s = 1) => { col.set(h).multiplyScalar(s); if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) [b, d] = [d, b]; for (const v of [a, b, c, a, c, d]) { pp.push(...v); cc.push(col.r, col.g, col.b); } };
    const glow = [0, 0, 0, { melaka: 0x4ff0ff, ayutthaya: 0xffc83c, japan: 0xff86d4 }[this.R.meta.players[T.o].kingdom] || 0x4ff0ff][age], base = [0xdcbb80, 0xcdb58a, 0x77756f, 0x2f3b48][age];
    // lines on one side of the middle: inner edge, outer edge, height, colour, glowing
    const LINES = [[[0.036, 0.054, 0.003, 0xc09c62]], [[w - 0.012, w + 0.012, 0.012, 0xf0e6d0]], [[w - 0.032, w, 0.012, 0xc8c0ae], [LANE[2] - 0.0275, LANE[2] - 0.0205, 0.004, 0xc4ccd4], [LANE[2] + 0.0205, LANE[2] + 0.0275, 0.004, 0xc4ccd4]], [[w - 0.026, w, 0.012, 0xf2efe4], [w - 0.036, w - 0.028, 0.006, glow, true]]][age];
    const deg = new Map(); for (const e of edges) for (const [n, o] of [[e.a, e.b], [e.b, e.a]]) { if (!deg.has(n)) deg.set(n, []); deg.get(n).push(o); }
    const bank = (a, b, hx, hz) => { const h = m.pick(hx, hz); if (h < 0) return; const hy = Math.max(m.height[h], -0.14); if (Math.max(a[1], b[1]) - hy > 0.045) { quad(P, C, [a[0], Math.min(a[1], hy), a[2]], [b[0], Math.min(b[1], hy), b[2]], b, a, 0xa98a60, 0.95); } };
    for (const e of edges) {
      const A = N[e.a], B = N[e.b], dx = B.x - A.x, dz = B.z - A.z, nx = -dz, nz = dx, u0 = deg.get(e.a).length > 1 ? cut : 0, u1 = deg.get(e.b).length > 1 ? 1 - cut : 1, L = u1 - u0; const pt = (t, o, h = 0) => [A.x + dx * t + nx * o, A.y + (B.y - A.y) * t + up + h, A.z + dz * t + nz * o];
      const strip = (t0, t1, o0, o1, h, c, s = 1, g = false) => quad(g ? GP : P, g ? GC : C, pt(t0, o0, h), pt(t1, o0, h), pt(t1, o1, h), pt(t0, o1, h), c, s), at = t => u0 + L * t;
      if (age === 0) { let l = w, r = w; for (let i = 0; i < 3; i++) { const l2 = i === 2 ? w : w * (0.88 + rnd() * 0.3), r2 = i === 2 ? w : w * (0.88 + rnd() * 0.3); quad(P, C, pt(at(i / 3), -l), pt(at((i + 1) / 3), -l2), pt(at((i + 1) / 3), r2), pt(at(i / 3), r), base); l = l2; r = r2; } for (let i = 0; i < 3; i++) { const t = at(rnd() * 0.9), o = (rnd() - 0.5) * 0.12; strip(t, t + 0.03, o, o + 0.02, 0.004, 0xeed8a8); } }
      else strip(u0, u1, -w, w, 0, age === 1 ? 0xa08c68 : base);
      if (age === 1) { const n = Math.round(L * 11); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const o = -w + j * w * 2 / 3; strip(at(i / n), at((i + 1) / n) - 0.01, o + 0.004, o + w * 2 / 3 - 0.004, 0.003, base, 0.93 + rnd() * 0.14); } }
      if (age === 2) for (let i = 0; i < 3; i++) strip(at(i / 3 + 0.08), at(i / 3 + 0.26), -0.005, 0.005, 0.005, 0xf4ecd4);
      if (age === 3) for (let i = 0; i < 3; i++) { const t = at((i + 0.5) / 3) - 0.05; for (const s of [-1, 1]) quad(P, C, pt(t, 0, 0.004), pt(t + 0.05, s * 0.022, 0.004), pt(t + 0.1, 0, 0.004), pt(t + 0.05, s * 0.01, 0.004), 0xe6b03c); }
      for (const [a, b, h, c, g] of LINES) for (const s of [-1, 1]) strip(u0, u1, s * a, s * b, h, c, 1, g);
      for (const s of [-1, 1]) bank(pt(u0, s * w), pt(u1, s * w), (A.x + B.x) / 2 + nx * s * 0.4, (A.z + B.z) / 2 + nz * s * 0.4);
    }
    for (const [id, out] of deg) {
      const n = N[id], D = out.map(o => { const q = N[o]; return { x: q.x - n.x, z: q.z - n.z, dy: q.y - n.y }; }).sort((p, q) => Math.atan2(p.z, p.x) - Math.atan2(q.z, q.x));
      if (out.length === 1) { const d = D[0], a0 = Math.atan2(d.z, d.x) + Math.PI / 2, k = 8, p = (i, r, h) => { const a = a0 + i / k * Math.PI; return [n.x + Math.cos(a) * r, n.y + up + h, n.z + Math.sin(a) * r]; }; for (let i = 0; i < k; i++) { quad(P, C, [n.x, n.y + up, n.z], p(i, w, 0), p(i + 0.5, w, 0), p(i + 1, w, 0), base, age === 1 ? 0.98 : 1); for (const [a, b, h, c, g] of LINES) quad(g ? GP : P, g ? GC : C, p(i, a, h), p(i + 1, a, h), p(i + 1, b, h), p(i, b, h), c); } continue; }
      // a curve from road p to road q, moved sideways by o
      const curve = (p, q) => { const n1 = [p.z, -p.x], n2 = [-q.z, q.x], k = 1 + n1[0] * n2[0] + n1[1] * n2[1], mx = (n1[0] + n2[0]) / k, mz = (n1[1] + n2[1]) / k, f = (t, o, h) => { const a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; return [n.x + a * (p.x * cut + n1[0] * o) + b * mx * o + c * (q.x * cut + n2[0] * o), n.y + up + h + (a * p.dy + c * q.dy) * cut, n.z + a * (p.z * cut + n1[1] * o) + b * mz * o + c * (q.z * cut + n2[1] * o)]; }; f.side = Math.sign((p.x + q.x) * mx + (p.z + q.z) * mz) || 1; return f; };
      const band = (f, o0, o1, h, c, g, s = () => 1) => { for (let i = 0; i < SEG; i++) quad(g ? GP : P, g ? GC : C, f(i / SEG, o0, h), f((i + 1) / SEG, o0, h), f((i + 1) / SEG, o1, h), f(i / SEG, o1, h), c, s()); };
      const banks = (f, o) => { const e = f(0.5, o * 2.6, 0); for (let i = 0; i < SEG; i++) bank(f(i / SEG, o, 0), f((i + 1) / SEG, o, 0), e[0], e[2]); };
      if (out.length === 2) {
        const f = curve(D[0], D[1]); if (age === 1) { band(f, -w, w, 0, 0xa08c68); for (let j = 0; j < 3; j++) for (let i = 0; i < SEG; i++) { const o = -w + j * w * 2 / 3 + 0.004, q = o + w * 2 / 3 - 0.008; quad(P, C, f(i / SEG, o, 0.003), f((i + 0.88) / SEG, o, 0.003), f((i + 0.88) / SEG, q, 0.003), f(i / SEG, q, 0.003), base, 0.93 + rnd() * 0.14); } } else band(f, -w, w, 0, base);
        for (const [a, b, h, c, g] of LINES) for (const s of [-1, 1]) band(f, s * a, s * b, h, c, g); banks(f, w); banks(f, -w);
        if (age === 2) for (const q of [0.1, 0.6]) quad(P, C, f(q, -0.005, 0.005), f(q + 0.3, -0.005, 0.005), f(q + 0.3, 0.005, 0.005), f(q, 0.005, 0.005), 0xf4ecd4);
      } else for (let a = 0; a < D.length; a++) {
        const p = D[a], q = D[(a + 1) % D.length], f = curve(p, q), s = -1, mid = [n.x, n.y + up, n.z], arm = d => [n.x + d.x * cut, n.y + up + d.dy * cut, n.z + d.z * cut], pts = [arm(p)]; for (let i = 0; i <= SEG; i++) pts.push(f(i / SEG, s * w, 0)); pts.push(arm(q));
        for (let i = 0; i < pts.length - 1; i += 1) { const x = pts[i], y = pts[i + 1], h = [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2, (x[2] + y[2]) / 2]; quad(P, C, mid, x, h, y, base, age === 1 ? 0.97 : 1); }
        if (age === 1) for (let i = 0; i < SEG; i++) for (const [o, z] of [[0.36, 0.95], [-0.3, 0.3]]) quad(P, C, f(i / SEG, s * w * o, 0.003), f((i + 0.88) / SEG, s * w * o, 0.003), f((i + 0.88) / SEG, s * w * z, 0.003), f(i / SEG, s * w * z, 0.003), base, 0.95 + rnd() * 0.1);
        for (const [x, y, h, c, g] of LINES) band(f, s * x, s * y, h, c, g); banks(f, s * w);
      }
    }
    // short lane from the street to each front door
    const ids = new Set(edges.map(e => e.id)), has = (a, b) => ids.has(a < b ? a * 65536 + b : b * 65536 + a);
    for (const b of bs) if (!COAST.has(b[1]) && !WALLS.has(b[1])) { const c = b[3] * 6, f = this.corner[c + 1]; if (!deg.has(f)) continue; const [x, z] = m.world(b[3]), n = N[f], y = m.height[b[3]] + 0.012, hw = [0.045, 0.055, 0.065, 0.065][age], near = (has(f, this.corner[c]) ? 1 : 0) + (has(f, this.corner[c + 2]) ? 1 : 0), zs = 1 - [0, 0.03, 0.075][near] - w * [0, 0.5, 0.72][near], y0 = n.y + up + 0.0135; quad(P, C, [x - hw * 1.5, y0, z + zs], [x + hw * 1.5, y0, z + zs], [x + hw, y, z + 0.44], [x - hw, y, z + 0.44], base, 1); if (age === 3) quad(GP, GC, [x - 0.006, y0 + 0.004, z + zs - 0.05], [x + 0.006, y0 + 0.004, z + zs - 0.05], [x + 0.006, y + 0.004, z + 0.5], [x - 0.006, y + 0.004, z + 0.5], glow); }
    const mk = (p, c, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const me = new THREE.Mesh(g, mat); me.receiveShadow = true; this.R.scene.add(me); return me; };
    if (P.length) T.mesh = mk(P, C, this.roadMat); if (GP.length) T.glow = mk(GP, GC, this.glowMat);
  }
  // one closed drive that uses every road once in each direction (keep left)
  makeTours(T, edges) {
    const out = new Map(); for (const e of edges) for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) { if (!out.has(a)) out.set(a, []); out.get(a).push(b); }
    for (const s of [...out.keys()]) {
      if (!out.get(s).length) continue; const st = [[s, -1]], tour = []; while (st.length) { const [n, from] = st[st.length - 1], L = out.get(n); if (L.length) { let i = L.findIndex(q => q !== from); if (i < 0) i = 0; const nx = L.splice(i, 1)[0]; st.push([nx, n]); } else tour.push(st.pop()[0]); }
      tour.reverse(); const L = tour.length - 1; if (L < 4) continue; const age = T.age, tr = { n: tour, L, cars: [], air: [], walk: [] };
      const nc = Math.min(18, Math.max(1, Math.round(L / [7, 6, 5, 6][age]))); for (let i = 0; i < nc; i++) { const h = hash(i * 13 + T.o * 101 + age), s0 = i / nc * L; tr.cars.push({ s: s0, k: age === 0 ? 'oxcart' : age === 1 ? (h < 0.5 ? 'oxcart' : 'carriage') : age === 2 ? (i % 3 === 0 && L > 14 ? 'train' : 'car') : (i % 3 === 0 && L > 14 ? 'maglev' : 'pod'), c: Math.floor(h * 97) }); }
      if (age === 3) { const na = Math.min(26, Math.round(L / 2.6)); for (let i = 0; i < na; i++) tr.air.push({ s: i / na * L + hash(i) * 0.4, lv: i % 3, k: hash(i * 7) < 0.14 ? 'flybus' : 'flycar', c: Math.floor(hash(i * 3) * 97) }); }
      const nw = Math.min(46, Math.round(L * [0.55, 0.7, 0.9, 0.8][age])); for (let i = 0; i < nw; i++) tr.walk.push({ s: (i + hash(i * 5 + T.o) * 0.8) / nw * L, g: Math.floor(hash(i * 17 + T.o) * 2.5), c: Math.floor(hash(i * 29) * CLOTH.length) });
      T.tours.push(tr);
    }
  }
  along(tr, s, off, out) { // smoothed place and heading on the drive
    const f = q => { q = ((q % tr.L) + tr.L) % tr.L; const i = Math.floor(q), t = q - i, A = this.N[tr.n[i]], B = this.N[tr.n[i + 1]], dx = B.x - A.x, dz = B.z - A.z; return [A.x + dx * t + dz * off, A.y + (B.y - A.y) * t, A.z + dz * t - dx * off]; };
    const a = f(s - 0.15), b = f(s + 0.15); out.x = (a[0] + b[0]) / 2; out.y = (a[1] + b[1]) / 2 + 0.018; out.z = (a[2] + b[2]) / 2; const dx = b[0] - a[0], dz = b[2] - a[2]; if (dx * dx + dz * dz > 1e-5) out.r = Math.atan2(dx, dz); return out;
  }

  // ---------- villagers ----------
  slot(o, job, i) {
    const T = this.towns.get(o), pl = job ? this.R.place.get(job) : null, hex = pl ? pl.hex : T && T.hub; if (hex == null) return null; const [x, z] = this.map.world(hex); const deg = job ? [62, 118, 22, 158, 90, 200, 340][i % 7] : 90 + (i % 2 ? 1 : -1) * (16 + Math.floor(i / 2) * 15), r = job ? 0.68 : 0.76 + (Math.floor(i / 12) * 0.1), a = deg * Math.PI / 180;
    return { hex, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r * (job ? 0.94 : 1), cx: x, cz: z };
  }
  syncWorkers(o, list, p) {
    const want = new Map([[0, p[9]]]); for (const b of list) if (b[6] > 0) want.set(b[0], b[6]);
    let A = this.wk.get(o); const first = !A; if (!A) this.wk.set(o, A = []); const cnt = new Map(), free = [];
    for (const w of A) { const c = cnt.get(w.job) || 0; if (c < (want.get(w.job) || 0)) { cnt.set(w.job, c + 1); w.i = c; } else free.push(w); }
    for (const [job, n] of want) for (let c = cnt.get(job) || 0; c < n; c++) {
      const to = this.slot(o, job, c); if (!to) continue; let w = null;
      if (free.length) { let b = 0; for (let i = 1; i < free.length; i++) if (Math.hypot(free[i].x - to.x, free[i].z - to.z) < Math.hypot(free[b].x - to.x, free[b].z - to.z)) b = i; w = free.splice(b, 1)[0]; }
      else { const T = this.towns.get(o), h = first ? null : T && T.hub != null ? this.map.world(T.hub) : null; w = { id: ++this._wid || (this._wid = 1), x: h ? h[0] + (hash(A.length + c) - 0.5) * 0.3 : to.x, z: h ? h[1] + 0.6 : to.z, y: null, r: 0, path: [], seed: Math.floor(hash(A.length * 7 + o) * 1000) }; A.push(w); }
      w.job = job; w.i = c; w.to = to; this.walkTo(w, to);
    }
    if (free.length) { const gone = new Set(free); this.wk.set(o, A.filter(w => !gone.has(w))); }
  }
  walkTo(w, to) {
    if (Math.hypot(w.x - to.x, w.z - to.z) < 0.9) { w.path = [[to.x, to.z]]; return; }
    const near = (hex, x, z) => { let b = -1, bd = 1e9; const top = this.topOf.get(hex), hi = this.map.high(hex); if (top) return top[0]; for (let k = 0; k < 6; k++) { const id = this.corner[hex * 6 + k]; if (this.N[id].hi !== hi) continue; const n = this.N[id], d = Math.hypot(n.x - x, n.z - z); if (n.land && d < bd) { bd = d; b = id; } } return b; };
    const h0 = this.map.pick(w.x, w.z), a = h0 >= 0 ? near(h0, w.x, w.z) : -1, b = near(to.hex, to.x, to.z); const r = a >= 0 && b >= 0 ? this.route(new Set([a]), b, null, 40) : null; w.path = [];
    if (r) { let c = a; w.path.push([this.N[a].x, this.N[a].z]); for (const e of r) { c = e.a === c ? e.b : e.a; w.path.push([this.N[c].x, this.N[c].z]); } } w.path.push([to.x, to.z]);
  }
  pick(cx, cy, touch) { let best = null, bd = touch ? 20 : 15; for (const q of this.pickList) { const d = Math.hypot(q.sx - cx, q.sy - cy); if (d < bd) { bd = d; best = q.w; } } return best; }

  // ---------- drawing ----------
  put(key, fn, x, y, z, r, s, c, m = null) {
    let b = this.batches.get(key); if (!b) { const g = fn(); b = { g, cap: 0, n: 0, t: null, f: null, col: [] }; this.batches.set(key, b); }
    if (b.n >= b.cap) this.grow(b); const i = b.n++; let e;
    if (m) e = m.elements; else { e = _m.elements; const co = Math.cos(r) * s, si = Math.sin(r) * s; e[0] = co; e[1] = 0; e[2] = -si; e[3] = 0; e[4] = 0; e[5] = s; e[6] = 0; e[7] = 0; e[8] = si; e[9] = 0; e[10] = co; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1; }
    if (b.t) { b.t.instanceMatrix.array.set(e, i * 16); const k = c || WHITE, a = b.t.instanceColor.array; a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } if (b.f) b.f.instanceMatrix.array.set(e, i * 16);
  }
  grow(b) {
    const cap = Math.max(16, b.cap * 2), mk = (geo, mat, old, tint) => { if (!geo.attributes.position || !geo.attributes.position.count) return null; const m = new THREE.InstancedMesh(geo, mat, cap); m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (tint) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array); if (tint) m.instanceColor.array.set(old.instanceColor.array); this.R.scene.remove(old); old.dispose(); } this.R.scene.add(m); return m; };
    b.t = mk(b.g.tint, this.R.matT, b.t, true); b.f = mk(b.g.fixed, this.R.matV, b.f, false); b.cap = cap;
  }
  frame(dt) {
    const R = this.R, snap = R.snap; if (!snap) return; this.time += Math.min(dt, 0.1); const t = this.time, tx = R.target.x, tz = R.target.z, C = R.dist * 1.05 + 2.5, near = (x, z) => Math.abs(x - tx) < C && Math.abs(z - tz) < C, m = this.map, o = this._o || (this._o = { x: 0, y: 0, z: 0, r: 0 });
    for (const b of this.batches.values()) b.n = 0; let sm = 0, ln = 0; const puff = (x, y, z, s) => { if (sm < 500) { _m.makeScale(s, s, s); _m.setPosition(x, y, z); this.smoke.setMatrixAt(sm++, _m); } };
    const plume = (x, y, z, k, sz = 1) => { for (let i = 0; i < 4; i++) { const u = (t * 0.28 + i / 4 + k * 0.37) % 1; puff(x + u * 0.16 + Math.sin(u * 5 + k) * 0.02, y + 0.02 + u * 0.42, z - u * 0.05, (0.022 + 0.05 * u) * sz * (u > 0.75 ? (1 - u) * 4 : 1)); } };
    const cit = (age, g, x, y, z, r, c, s = 0.82) => this.put('c' + age + g, () => citizen(age, g), x, y, z, r, g === 2 ? s * 0.72 : s, CLOTH[c]); const small = R.dist < 26;
    for (const T of this.towns.values()) {
      const age = T.age, own = R.pcol[T.o], ally = R.allies.has(T.o) || R.meta.spectate, vis = ally ? () => true : (x, z) => { const h = m.pick(x, z); return h >= 0 && R.seen(h); };
      for (const s of T.statics) if (near(s.x, s.z)) this.put(s.n, () => prop(s.n), s.x, s.y, s.z, s.r, s.s, own);
      if (R.dist < 34) for (const tr of T.tours) {
        const V = [0.17, 0.2, 0.42, 0.55][age];
        for (const c of tr.cars) {
          const s = c.s + t * V; this.along(tr, s, LANE[age], o); if (!near(o.x, o.z) || !vis(o.x, o.z)) continue; const col = c.k === 'oxcart' ? own : CLOTH[c.c % CLOTH.length];
          if (c.k === 'train' || c.k === 'maglev') { const mg = c.k === 'maglev', kk = mg ? 'maglevhead' : 'loco', cc = mg ? SKY[c.c % 3 ? 0 : 1] : own; this.put(kk, () => traffic(kk), o.x, o.y, o.z, o.r, 1, cc); if (!mg) { const u = t * 1.4; for (let i = 0; i < 4; i++) { const q = (u + i / 4) % 1; this.along(tr, s + 0.09 - q * 0.42, LANE[age], o); puff(o.x, o.y + 0.21 + q * 0.2, o.z, 0.018 + q * 0.045); } } for (let i = 0; i < 3; i++) { this.along(tr, s - (mg ? 0.25 : 0.27) * (i + 1) - (i > 0 && !mg ? 0.0 : 0), LANE[age], o); const n = mg ? 'maglev' : i === 0 ? 'coal' : 'wagon'; this.put(n, () => traffic(n), o.x, o.y, o.z, o.r, 1, cc); } }
          else if (c.k === 'pod') this.put('flycar', () => traffic('flycar'), o.x, o.y + 0.04, o.z, o.r, 0.95, SKY[c.c % SKY.length]);
          else this.put(c.k, () => traffic(c.k), o.x, o.y + (age < 2 ? Math.abs(Math.sin(t * 5 + c.c)) * 0.003 : 0), o.z, o.r, 1.05, col);
        }
        for (const c of tr.air) { this.along(tr, c.s + t * (0.75 + c.lv * 0.14), 0.05 + c.lv * 0.05, o); if (near(o.x, o.z) && vis(o.x, o.z)) this.put(c.k, () => traffic(c.k), o.x, o.y + 0.62 + c.lv * 0.24 + Math.sin(t * 1.5 + c.s) * 0.015, o.z, o.r, 1, SKY[c.c % SKY.length]); }
        if (small) for (const w of tr.walk) { this.along(tr, w.s + t * 0.085, WALK[age], o); if (near(o.x, o.z) && vis(o.x, o.z)) cit(age, w.g, o.x, o.y + Math.abs(Math.sin(t * 7 + w.s * 9)) * 0.008, o.z, o.r + Math.sin(t * 7 + w.s * 9) * 0.06, w.c); }
      }
      if (small) for (const w of T.rings) { if (!near(w.x, w.z) || !vis(w.x, w.z)) continue; const stop = Math.sin(t * 0.3 + w.a * 5) > 0.75, a = w.a + (t + Math.sin(t * 0.3 + w.a * 5) * 1.2) * w.v * (w.pet ? 1.5 : 1), rr = 0.68 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)) * 0.98, 0.86), x = w.x + Math.cos(a) * rr * 0.97, z = w.z + Math.sin(a) * rr * 0.94, r = -a + (w.v < 0 ? Math.PI : 0); if (w.pet) this.put(w.pet, () => prop(w.pet), x, w.y + 0.012, z, r + Math.sin(t * 2 + w.a) * 0.8, 1.15); else cit(age, w.g, x, w.y + 0.012 + (stop ? 0 : Math.abs(Math.sin(t * 7 + w.a * 9)) * 0.008), z, r, w.c); }
      for (const S of T.scenes) if (near(S.x, S.z) && vis(S.x, S.z)) ln = this.drawScene(S, age, own, t, cit, small, ln);
    }
    // chimney smoke
    if (R.dist < 30) for (const p of R.place.values()) { if (!p.smoke || !p.smoke.length || !near(p.x, p.z) || p.built < 100 || !R.seen(p.hex) && !R.allies.has(p.owner)) continue; const co = Math.cos(p.ry), si = Math.sin(p.ry); p.smoke.forEach(([x, y, z], i) => plume(p.x + (x * co + z * si) * R.BS, p.y + y * R.BS * 1.15, p.z + (-x * si + z * co) * R.BS, p.hex + i)); }
    this.drawWorkers(dt, t, near);
    // birds
    if (R.dist < 32) for (let f = 0; f < 3; f++) { const a = t * 0.09 + f * 2.1, bx = Math.round(tx / 12) * 12 + Math.cos(a) * (7 + f * 2), bz = Math.round(tz / 12) * 12 + Math.sin(a) * (6 + f * 2); for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, k = Math.ceil(i / 2); _e.set(0, -a, 0); _q.setFromEuler(_e); _p.set(bx - Math.sin(-a) * k * 0.16 + Math.cos(-a) * k * s * 0.14, 1.9 + f * 0.25, bz - Math.cos(-a) * k * 0.16 - Math.sin(-a) * k * s * 0.14); _s.set(1, Math.sin(t * 9 + i + f) * 1.6, 1); _m.compose(_p, _q, _s); this.put('bird', () => prop('bird'), 0, 0, 0, 0, 1, WHITE, _m); } }
    for (const b of this.batches.values()) for (const k of [b.t, b.f]) if (k) { k.count = b.n; k.visible = b.n > 0; k.instanceMatrix.needsUpdate = true; if (k.instanceColor) k.instanceColor.needsUpdate = true; }
    this.smoke.count = sm; this.smoke.instanceMatrix.needsUpdate = true; this.lines.geometry.setDrawRange(0, ln * 2); this.lines.geometry.attributes.position.needsUpdate = true;
  }
  drawScene(S, age, own, t, cit, small, ln) {
    const co = Math.cos(S.ry), si = Math.sin(S.ry), P = (x, z) => [S.x + x * co + z * si, S.z - x * si + z * co], at = (n, x, y, z, r, s, c) => { const [a, b] = P(x, z); this.put(n, () => prop(n), a, S.y + y, b, r + S.ry, s, c); };
    if (S.kind === 'ball') {
      at(age === 3 ? 'pitch3' : 'pitch', 0, 0.008, 0, 0, 0.98); if (!small) return ln; const bx = Math.sin(t * 0.83 + S.seed) * 0.26 + Math.sin(t * 1.9) * 0.06, bz = Math.sin(t * 0.61 + S.seed * 2) * 0.4;
      at('ball', bx, 0.045 + Math.abs(Math.sin(t * 3.1)) * 0.07, bz, t * 4, 1); for (let i = 0; i < 8; i++) { const h = i * 1.9 + S.seed, hx = Math.cos(h) * 0.24, hz = (i % 2 ? 1 : -1) * (0.1 + (i >> 1) * 0.1), f = 0.35 + 0.3 * Math.sin(t * 0.7 + i * 2), x = i > 5 ? bx * 0.35 : hx + (bx - hx) * f + Math.sin(t * 1.3 + i) * 0.04, z = i > 5 ? (i % 2 ? 0.46 : -0.46) : hz + (bz - hz) * f + Math.cos(t * 1.1 + i * 2) * 0.04, [wx, wz] = P(x, z), r = Math.atan2(bx - x, bz - z) + S.ry; cit(age, 2, wx, S.y + 0.02 + Math.abs(Math.sin(t * 9 + i)) * 0.012, wz, r, i % 2 ? 0 : 1, 1.02); }
      return ln;
    }
    if (S.kind === 'kite') {
      at('park' + age, 0, 0.005, 0, 0, 0.55); if (!small) return ln;
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + S.seed, [x, z] = P(Math.cos(a) * 0.45, Math.sin(a) * 0.45), kx = x + 0.55 + Math.sin(t * 0.5 + i * 2) * 0.22, kz = z - 0.45 + Math.cos(t * 0.43 + i) * 0.18, ky = S.y + 1.0 + i * 0.16 + Math.sin(t * 0.8 + i * 3) * 0.1, r = Math.atan2(kx - x, kz - z); cit(age, i === 1 ? 0 : 2, x, S.y + 0.01, z, r, (i * 3 + S.seed) % CLOTH.length, 0.95); _e.set(-0.75 + Math.sin(t * 1.4 + i) * 0.12, r, Math.sin(t * 1.1 + i * 2) * 0.35, 'YXZ'); _q.setFromEuler(_e); _p.set(kx, ky, kz); _s.setScalar(1.25); _m.compose(_p, _q, _s); this.put('wau', () => prop('wau'), 0, 0, 0, 0, 1, CLOTH[(i * 2 + S.seed) % 4], _m); if (ln < 64) { this.linePos.set([x, S.y + 0.14, z, kx, ky, kz], ln * 6); ln++; } }
      return ln;
    }
    if (S.kind === 'farm') { at('park' + age, 0, 0.005, 0, 0, 0.7); if (small) for (let i = 0; i < 6; i++) { const a = i * 1.05 + S.seed + Math.sin(t * 0.12 + i) * 0.5, r = 0.3 + (i % 3) * 0.13, k = i < 2 ? 'goat' : 'chicken'; at(k, Math.cos(a) * r, 0.004, Math.sin(a) * r, i * 2 + Math.sin(t * 0.4 + i * 3) * 0.9, k === 'goat' ? 1.15 : 1.2); } return ln; }
    at('park' + age, 0, 0.005, 0, 0, 1); if (small) for (let i = 0; i < 5; i++) { const a = i * 1.3 + S.seed + t * 0.04 * (i % 2 ? 1 : -1), r = 0.34 + (i % 2) * 0.12, [x, z] = P(Math.cos(a) * r, Math.sin(a) * r); cit(age, i % 3, x, S.y + 0.012 + Math.abs(Math.sin(t * 6 + i)) * 0.007, z, -a + (i % 2 ? 0 : Math.PI) + S.ry, (i + S.seed) % CLOTH.length); }
    return ln;
  }
  drawWorkers(dt, t, near) {
    const R = this.R, m = this.map; this.pickList.length = 0; this.ring.visible = false; const W = window.innerWidth, H = window.innerHeight;
    for (const [o, A] of this.wk) {
      const T = this.towns.get(o); if (!T) continue; const age = T.age, k = R.meta.players[o].kingdom, ally = R.allies.has(o) || R.meta.spectate;
      for (const w of A) {
        let busy = false; if (w.path.length) { busy = true; const [x, z] = w.path[0], dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz), st = 0.6 * Math.min(dt, 0.1); if (d <= st) { w.x = x; w.z = z; w.path.shift(); } else { w.x += dx / d * st; w.z += dz / d * st; w.r = Math.atan2(dx, dz); } }
        if (!near(w.x, w.z)) continue; const h = m.pick(w.x, w.z); if (h < 0 || (!ally && !R.seen(h))) continue; const gy = Math.max(m.groundY(w.x, w.z), 0) + 0.016; w.y = w.y === null ? gy : w.y + (gy - w.y) * Math.min(1, dt * 9);
        let x = w.x, z = w.z, r = w.r, y = w.y + (busy ? Math.abs(Math.sin(t * 9 + w.seed)) * 0.012 : 0), tilt = 0;
        if (!busy && w.to) { if (w.job) { const q = Math.sin(t * 0.45 + w.seed) * 0.09; const ca = Math.atan2(w.to.z - w.to.cz, w.to.x - w.to.cx); x += -Math.sin(ca) * q; z += Math.cos(ca) * q; r = Math.atan2(w.to.cx - x, w.to.cz - z) + 0.5 * Math.sin(t * 0.3 + w.seed); tilt = Math.max(0, Math.sin(t * 4.2 + w.seed)) * 0.42; } else r = Math.atan2(x - w.to.cx, z - w.to.cz) + Math.sin(t * 0.5 + w.seed) * 0.7; }
        _e.set(tilt, r, 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.setScalar(1.38); _m.compose(_p, _q, _s); this.put('w' + k + age, () => worker(k, age), 0, 0, 0, 0, 1, R.pcol[o], _m);
        if (o === R.meta.me && !R.meta.spectate) { _p.set(x, y + 0.13, z).project(R.cam); this.pickList.push({ w, sx: (_p.x + 1) / 2 * W, sy: (1 - _p.y) / 2 * H, x, y, z }); }
        if (this.selW === w) { this.ring.visible = true; this.ring.position.set(x, y + 0.01, z); }
      }
    }
  }
}
