// City life: roads that build themselves along the hex edges, traffic, townspeople, parks, fishing boats, smoke, birds,
// and the villagers you can tap. Only for the eyes: nothing here changes the match, so it is never sent over the network.
import * as THREE from 'three';
import { citizen, worker, traffic, prop, unitModel } from './units.js';
import { BUILDINGS, isLair } from './data.js';
import { BIG } from './hex.js';
import { Court } from './court.js';
import { walkMesh, moveList, canWalk, track, turn, FOOT, OX, PET, ROLL } from './walk.js';

const TAU = Math.PI * 2, hash = n => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const CLOTH = [0xd8483a, 0x3a7ab8, 0xf0b83a, 0x5aa04a, 0xe8e2d2, 0x8a5ab0, 0xe8843a, 0x3aa49a, 0xe07a9a, 0x6a4a3a].map(c => new THREE.Color(c));
const SKY = [0xf4f1e8, 0xe8b83c, 0xd8483a, 0x4aa8c8, 0x7a6ac8, 0x5ab88a].map(c => new THREE.Color(c)), WHITE = new THREE.Color(0xffffff);
const WALLS = new Set(['kubu', 'pintu']), COAST = new Set(['jeti', 'pelabuhan']), LOAD = { sawah: 'padi', jeti: 'ikan', pelabuhan: 'ikan', kayu: 'kayu', emas: 'emas', besi: 'besi' };
const ROAD_W = [0.095, 0.11, 0.145, 0.145], LANE = [0.045, 0.05, 0.07, 0.07], WALK = [0.075, 0.095, 0.125, 0.125];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

export class Life {
  constructor(R) {
    this.R = R; this.map = R.map; this.time = 0; this.batches = new Map(); this.towns = new Map(); this.wk = new Map(); this.sig = new Map(); this.pickList = []; this.selW = null; this.crew = new Map(); this.arr = new Map(); this.gateN = new Map();
    this.buildGraph(); this.makeShoals(); this.court = new Court(this);
    this.roadMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xf0ece6, transparent: true, opacity: 0.5, depthWrite: false }), 500); this.smoke.frustumCulled = false; this.smoke.count = 0; R.scene.add(this.smoke);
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
    this.top = new Map(); this.topOf = new Map(); const link = (a, b, h, c = 1) => { const e = { id: Math.min(a, b) * 65536 + Math.max(a, b), a, b, hex: [h], land: 1, water: 0, ok: true }; this.N[a].adj.push([b, e, c]); this.N[b].adj.push([a, e, c]); };
    for (const [l, L] of m.ramps) {
      if (m.isWater(l)) continue; const [x, z] = m.world(l), c = this.N.length; this.N.push({ x, z, y: Math.max(...L.map(h => m.height[h])) * m.rise(0, 0), land: true, hi: false, adj: [] });
      for (let k = 0; k < 6; k++) { const q = this.corner[l * 6 + k]; if (!this.N[q].hi && this.N[q].land) link(q, c, l); }
      for (const h of L) { const [u, w] = m.world(h), t = this.N.length; this.N.push({ x: (x + u) / 2, z: (z + w) / 2, y: m.height[h], land: true, hi: true, adj: [] }); link(c, t, l); for (let k = 0; k < 6; k++) { const q = this.corner[h * 6 + k]; if (Math.hypot(this.N[q].x - this.N[t].x, this.N[q].z - this.N[t].z) < 0.6) link(t, q, h, 0.6); } this.top.set(m.edge(l, h), t); if (!this.topOf.has(h)) this.topOf.set(h, []); this.topOf.get(h).push(t); }
    }
  }
  // cheapest way from any of `from` (Set) to node `to`; roads already there are cheap to follow
  route(from, to, used, max = 16, shut = null, xtra = null) { // shut: corners where a wall stands, xtra: ways through gates
    if (from.has(to)) return []; const core = this.core; const D = new Map(), prev = new Map(), open = []; for (const f of from) { D.set(f, 0); open.push([0, f]); }
    while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [d, n] = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (d > D.get(n)) continue; if (n === to) { const out = []; let c = to; while (prev.has(c)) { const [p, e] = prev.get(c); out.push(e); c = p; } return out.reverse(); } if (d > max) return null; const more = xtra && xtra.get(n); for (const [j, e, c] of more ? this.N[n].adj.concat(more) : this.N[n].adj) { if (shut && (shut.has(n) || shut.has(j)) || core && core.has(j)) continue; const nd = d + (used && used.has(e.id) ? c * 0.55 : c); if (nd < (D.get(j) ?? 1e9)) { D.set(j, nd); prev.set(j, [n, e]); open.push([nd, j]); } } }
    return null;
  }

  // ---------- snapshot ----------
  update(snap) {
    const R = this.R, by = new Map(), own = {}; for (const q of R.owner) if (q >= 0) own[q] = (own[q] || 0) + 1; for (const b of snap.b) { if (isLair(b[1])) continue; if (!R.allies.has(b[2]) && !this.map.foot(b[1], b[3]).some(h => R.explored[h]) && !R.meta.spectate) continue; if (!by.has(b[2])) by.set(b[2], []); by.get(b[2]).push(b); }
    // the two corners in the middle of a big building: no road and no villager goes through there
    const core = new Set(); for (const list of by.values()) for (const b of list) if (BIG.has(b[1])) { core.add(this.corner[b[3] * 6 + 4]); const F = this.map.foot(b[1], b[3]); if (F.length === 4) core.add(this.corner[F[3] * 6 + 1]); } this.core = core;
    for (const [o, list] of by) { const age = snap.p[o][2], sig = age + ':' + list.map(b => b[0] + (b[5] >= 100 ? 'k' : 'b')).join() + ':' + R.meta.players[o].kingdom + ':' + own[o]; if (this.sig.get(o) !== sig) { this.sig.set(o, sig); this.rebuildTown(o, list, age); } const T = this.towns.get(o); T.w = new Map(list.map(b => [b[0], b[6]])); this.syncWorkers(o, list, snap.p[o]); this.syncCrew(o, list); }
    this.sceneHex = []; for (const T of this.towns.values()) for (const S of T.scenes) if (S.kind === 'park') this.sceneHex.push(S.h);
    for (const o of [...this.towns.keys()]) if (!by.has(o)) { this.dropTown(o); this.sig.delete(o); this.wk.delete(o); this.crew.delete(o); }
  }
  dropTown(o) { const t = this.towns.get(o); if (!t) return; this.endFade(t); for (const k of ['mesh', 'glow']) if (t[k]) this.dropMesh(t[k]); this.towns.delete(o); }
  dropMesh(m) { this.R.scene.remove(m); m.geometry.dispose(); }
  // new roads fade in over the old ones after a building is finished
  startFade(T, old) { T.fade = { u: 0, old: [old.mesh, old.glow].filter(Boolean) }; for (const k of ['mesh', 'glow']) if (T[k]) { const c = T[k].material.clone(); c.transparent = true; c.opacity = 0; T[k].material = c; T[k].position.y = 0.002; } }
  endFade(T) { if (!T.fade) return; T.fade.old.forEach(m => this.dropMesh(m)); for (const [k, mat] of [['mesh', this.roadMat], ['glow', this.glowMat]]) if (T[k]) { T[k].material.dispose(); T[k].material = mat; } T.fade = null; }
  rebuildTown(o, list, age) {
    const old = this.towns.get(o); if (old) this.endFade(old); const m = this.map, bs = list.filter(b => !WALLS.has(b[1])), T = { o, age, tours: [], rings: [], statics: [], scenes: [], smoke: [], hub: null, used: new Set(), boats: old ? old.boats.filter(q => list.some(b => b[0] === q.job && b[5] >= 100)) : [], cities: [], done: new Set(), wshut: null, xtra: null }; this.towns.set(o, T); if (!bs.length) { if (old) for (const k of ['mesh', 'glow']) if (old[k]) this.dropMesh(old[k]); return; }
    const done = bs.filter(b => b[5] >= 100); for (const b of done) { T.done.add(b[0]); if (BUILDINGS[b[1]].city) T.cities.push(b[3]); } // a road comes only when the building stands
    const shut = new Set(); for (const b of list) if (b[10] !== undefined) for (let k = 0; k < 6; k++) { const id = this.corner[b[3] * 6 + k]; for (let j = 0; j < 6; j++) if (this.corner[b[10] * 6 + j] === id) shut.add(id); }
    for (const b of list) if (b[10] !== undefined) { const t = this.top.get(m.edge(b[3], b[10])); if (t !== undefined) shut.add(t); }
    this.gateWays(T, list, shut);
    const hub = bs.find(b => b[1] === 'istana') || bs.find(b => b[1] === 'kota') || bs[0], front = b => { const t = (this.topOf.get(b[3]) || []).find(q => !shut.has(q)), hi = m.high(b[3]); return t ?? this.corner[b[3] * 6 + ([1, 0, 2, 5, 3, 4].find(k => { const q = this.corner[b[3] * 6 + k]; return !shut.has(q) && this.N[q].hi === hi; }) ?? 1)]; }; T.hub = hub[3]; const start = front(hub);
    const net = new Set([start]), linked = [], E = new Map(); const add = e => { E.set(e.id, e); net.add(e.a); net.add(e.b); };
    const near = (a, c) => (c[1] === 'kota') - (a[1] === 'kota') || m.dist(a[3], hub[3]) - m.dist(c[3], hub[3]);
    for (const b of done.slice().sort(near)) {
      const to = front(b); if (net.has(to)) { linked.push(b); continue; } if (shut.has(to)) continue;
      let r = this.route(net, to, E, 16, shut); if (r && shut.size) { const free = this.route(net, to, E, 16); if (free && r.length > free.length + 3) r = null; } // no sneaking around the end of a wall
      if (r) { r.forEach(add); linked.push(b); } else if (!shut.size || b[1] === 'kota') { net.add(to); linked.push(b); } // cut off by a wall: no road, but a town outside has its own streets
    }
    if (age >= 2) { let ring = []; for (const b of linked) for (const h of m.foot(b[1], b[3])) for (let k = 0; k < 6; k++) { const a = this.corner[h * 6 + k], c = this.corner[h * 6 + (k + 1) % 6], e = this.E.get(a < c ? a * 65536 + c : c * 65536 + a); if (e && e.land && e.ok && !e.water && !shut.has(a) && !shut.has(c) && !this.core.has(a) && !this.core.has(c)) ring.push(e); }
      for (let n = -1; n !== ring.length;) { n = ring.length; ring = ring.filter(e => net.has(e.a) || net.has(e.b) ? (add(e), false) : true); } } // only pieces that join the streets, no loose bits up on a hill edge
    T.used = new Set(E.keys()); this.paintRoads(T, [...E.values()], linked); this.makeTours(T, [...E.values()], old, start); T.lanes = linked.length;
    if (old) { if (old.age === age && old.used.size === E.size && [...E.keys()].every(k => old.used.has(k)) && old.lanes === linked.length) { for (const k of ['mesh', 'glow']) if (old[k]) this.dropMesh(old[k]); } else this.startFade(T, old); }
    // people walking around each building, bits in the yard
    for (const b of bs) {
      if (b[5] < 100 || BIG.has(b[1])) continue; const [x, z] = m.world(b[3]), y = m.height[b[3]], t = b[1], n = { pasar: 5, kota: 4, istana: 3, rumah: 2, balai: 2, wonder: 5 }[t] || (hash(b[0]) < 0.4 ? 1 : 0);
      if (!WALLS.has(t) && !COAST.has(t)) for (let i = 0; i < n; i++) { const key = b[0] + ':' + i; if (old && !old.done.has(b[0])) { const [hx, hz] = m.world(this.cityOf(T, b[3])), q = { x: hx + (i % 3 - 1) * 0.12, z: hz + 0.55 + i * 0.05, path: [], wait: i * 0.8 }; this.walkTo(q, { hex: b[3], x: x + 0.3, z: z + 0.66 }, o); this.arr.set(key, q); } T.rings.push({ key, x, y, z, a: hash(b[0] * 7 + i) * TAU, v: (hash(b[0] + i * 31) < 0.5 ? -1 : 1) * 0.055, g: Math.floor(hash(b[0] * 3 + i) * 2.6), c: Math.floor(hash(b[0] * 5 + i) * CLOTH.length) }); }
      if (COAST.has(t)) this.addBoats(T, b);
      if (!WALLS.has(t) && !COAST.has(t) && t !== 'sawah') for (const s of [-1, 1]) T.statics.push({ n: this.R.meta.players[o].kingdom === 'japan' && age < 2 ? (hash(b[0] + s) < 0.5 ? 'yard1a' : 'yard0c') : 'yard' + age + (hash(b[0] + s) < 0.5 ? 'a' : 'b'), x: x + s * 0.72, y, z: z + (hash(b[0] * 9 + s) - 0.5) * 0.3, r: hash(b[0] + s * 5) * TAU, s: 1 });
      if (age < 2 && t === 'rumah') for (let i = 0; i < 3; i++) T.rings.push({ x, y, z, a: hash(b[0] * 11 + i) * TAU, v: 0.03, pet: 'chicken', w: 1 });
    }
    // lamps along the bigger streets
    if (age >= 2) { let i = 0; for (const e of E.values()) if (i++ % 3 === 0) { const A = this.N[e.a], B = this.N[e.b], nx = B.z - A.z, nz = -(B.x - A.x); T.statics.push({ n: 'yard' + age + (age === 2 ? 'a' : 'b'), x: (A.x + B.x) / 2 + nx * 0.185, y: (A.y + B.y) / 2, z: (A.z + B.z) / 2 + nz * 0.185, r: 0, s: 1.15 }); } }
    // a little of the empty land beside buildings: goats and chickens at first, small parks in the last two ages
    const occ = new Set(bs.flatMap(b => m.foot(b[1], b[3]))), seen = new Set(), room = []; for (const b of bs) for (const q of m.foot(b[1], b[3])) for (const h of m.nb(q)) if (!occ.has(h) && !seen.has(h) && !m.sloped(h) && m.terrain[h] === 'plains' && this.R.owner[h] === o && !m.coastal(h)) { seen.add(h); room.push(h); }
    const rk = h => hash(h) + (m.terrain[h] === 'plains' ? 0 : m.terrain[h] === 'jungle' ? 1 : 2); room.sort((a, b) => rk(a) - rk(b)); let k = 0; const kinds = [age < 2 ? 'farm' : 'park', 'none', 'none']; const lim = Math.min(room.length, Math.ceil(bs.length * 0.6));
    for (const h of room.slice(0, lim)) { const kind = kinds[k++ % kinds.length]; if (kind === 'none') continue; const [x, z] = m.world(h); T.scenes.push({ kind, h, x, y: m.height[h], z, ry: Math.floor(hash(h) * 3) * Math.PI / 3, seed: h }); }
  }
  cityOf(T, hex) { let c = T.hub, d = 1e9; for (const h of T.cities) { const q = this.map.dist(h, hex); if (q < d) { d = q; c = h; } } return c; }
  // people on foot go through gates, never through walls
  gateWays(T, list, shut) {
    T.wshut = shut.size ? new Set(shut) : null; T.xtra = new Map();
    for (const b of list) {
      if (b[1] !== 'pintu') continue; const e = this.map.edge(b[3], b[10]), top = this.top.get(e); if (top !== undefined) { T.wshut.delete(top); continue; }
      let g = this.gateN.get(e); if (g === undefined) { const [x, z] = this.map.world(b[3]), [u, w] = this.map.world(b[10]); g = this.N.length; this.N.push({ x: (x + u) / 2, z: (z + w) / 2, y: 0, land: true, hi: false, adj: [] }); this.gateN.set(e, g); }
      const link = (a, c, cost) => { const q = { id: 0, a, b: c }; for (const [f, t] of [[a, c], [c, a]]) { if (!T.xtra.has(f)) T.xtra.set(f, []); T.xtra.get(f).push([t, q, cost]); } };
      for (const [h, o] of [[b[3], b[10]], [b[10], b[3]]]) { const far = new Set([0, 1, 2, 3, 4, 5].map(k => this.corner[o * 6 + k])); for (let k = 0; k < 6; k++) { const q = this.corner[h * 6 + k], s = far.has(this.corner[h * 6 + (k + 1) % 6]) || far.has(this.corner[h * 6 + (k + 5) % 6]); if (!far.has(q) && !T.wshut.has(q) && this.N[q].hi === this.map.high(h)) link(q, g, s ? 1 : 1.9); } }
    }
  }
  // shoals of fish along every coast: always at the same places, so you can see where a pier is good
  makeShoals() {
    const m = this.map, L = []; this.shoal = new Map(); for (let i = 0; i < m.n; i++) if (m.isWater(i) && m.within(i, 2).some(h => !m.isWater(h)) && m.nb(i).filter(h => m.isWater(h)).length >= 3) L.push(i);
    L.sort((a, b) => hash(a * 5 + 3) - hash(b * 5 + 3)); for (const i of L) if (!m.within(i, 2).some(h => this.shoal.has(h))) { const [x, z] = m.world(i); this.shoal.set(i, { x, z, k: hash(i * 3) < 0.35 ? 'ikanemas' : 'ikanbiru', n: 11 + Math.floor(hash(i) * 5), s: hash(i * 11) * 50, f: [] }); }
    const wet = (a, c) => { const h = m.pick(a, c); return h >= 0 && m.isWater(h); };
    for (const S of this.shoal.values()) for (let i = 0; i < S.n; i++) { const a = S.s + i * 2.4 + hash(i + S.n * 7) * 0.7, rr = 0.13 + hash(i * 7 + S.n) * 0.13; let D = 0.98 * Math.sqrt((i + 0.4) / S.n), x, z; for (; ; D *= 0.8) { x = S.x + Math.cos(a) * D; z = S.z + Math.sin(a) * D; if (D < 0.1 || [0, 1, 2, 3, 4, 5].every(k => wet(x + Math.cos(k * 1.05) * (rr + 0.16), z + Math.sin(k * 1.05) * (rr + 0.16)))) break; } S.f.push([x, z, rr, hash(i * 13 + S.n) < 0.5 ? 1 : -1]); }
  }
  drawShoals(t, near, puff) {
    const R = this.R; for (const [h, S] of this.shoal) {
      if (!near(S.x, S.z) || !R.meta.spectate && !R.explored[h]) continue; const mk = () => prop(S.k);
      for (let i = 0; i < S.n; i++) {
        const [cx, cz, r, dir] = S.f[i], a = S.s + i * 2.4 + dir * t * (0.55 + (i % 3) * 0.09), x = cx + Math.cos(a) * r * 1.2, z = cz + Math.sin(a) * r, ry = Math.atan2(-Math.sin(a) * 1.2 * dir, Math.cos(a) * dir) + Math.sin(t * 6 + i * 2) * 0.18, per = 5 + (i % 5) * 1.3, c = (t + i * 1.7 + S.s) % per; let y = -0.112, tilt = 0;
        if (c < 0.85) { const u = c / 0.85; y = -0.125 + Math.sin(u * Math.PI) * 0.23; tilt = -1.1 + u * 2.2; if (u < 0.15 || u > 0.88) for (let j = 0; j < 3; j++) puff(x + Math.cos(j * 2.1) * 0.035, -0.105, z + Math.sin(j * 2.1) * 0.035, 0.015); }
        _e.set(tilt, ry, 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.setScalar(1.25 + (i % 3) * 0.2); _m.compose(_p, _q, _s); this.put(S.k, mk, 0, 0, 0, 0, 1, WHITE, _m);
      }
    }
  }
  // fishing boats and trading ships: from the pier straight out over open water
  addBoats(T, b) {
    const m = this.map, [x, z] = m.world(b[3]), ry = this.R.facing(b[1], b[3]), dx = Math.cos(ry), dz = -Math.sin(ry), dock = b[1] === 'pelabuhan', x0 = x + dx * (dock ? 1.35 : 1.2), z0 = z + dz * (dock ? 1.35 : 1.2);
    for (let i = 0; i < 3; i++) { if (T.boats.some(q => q.job === b[0] && q.i === i)) continue; const gap = dock ? 0.55 : 0.4, q = { job: b[0], i, dock, hex: b[3], dx, dz, cx: x0, cz: z0, x0: x0 - dz * (i - 1) * gap, z0: z0 + dx * (i - 1) * gap, seed: hash(b[0] * 3 + i), on: false, sh: -1, ox: 0, oz: 0 }; T.boats.push(q); }
  }
  // where a boat goes: open water that is not under the clouds. Chosen again after every trip.
  aimBoat(b, o) {
    const m = this.map, R = this.R, x0 = b.cx, z0 = b.cz, dock = b.dock, spots = [], clear = h => !R.allies.has(o) || R.meta.spectate || R.explored[h] && m.nb(h).every(q => R.explored[q]);
    const wet = (a, c) => { const h = m.pick(a, c); return h >= 0 && m.isWater(h); };
    b.sh = -1; const others = []; for (const T of this.towns.values()) for (const q of T.boats) if (q !== b && q.on) others.push(q);
    const apart = (x, z) => others.every(q => Math.hypot(q.x1 - x, q.z1 - z) > (dock || q.dock ? 1.1 : 0.85));
    for (const h of m.within(b.hex, dock ? 5 : 3)) {
      if (!m.isWater(h) || !clear(h)) continue; const [u, w] = m.world(h); let ok = true; for (let i = 0; i <= 12 && ok; i++) ok = wet(x0 + (u - x0) * i / 12, z0 + (w - z0) * i / 12); if (!ok) continue;
      const D = Math.hypot(u - x0, w - z0) || 1, S = this.shoal.get(h);
      if (!S) { if (apart(u, w)) spots.push([u, w, D + hash(h) * 0.8, -1]); continue; } if (dock || others.filter(q => q.sh === h).length >= 2) continue; // two boats to a shoal, no more
      const a = Math.atan2(w - z0, u - x0); for (const k of b.i % 2 ? [1, -1] : [-1, 1]) { const x = u + Math.cos(a + k * 0.95) * 0.62, z = w + Math.sin(a + k * 0.95) * 0.62; if (apart(x, z)) { spots.push([x, z, 20 + D, h]); break; } }
    }
    spots.sort((a, c) => c[2] - a[2]); const s = spots[0] || [b.x0 + b.dx * 0.15, b.z0 + b.dz * 0.15, 0, -1]; b.x1 = s[0]; b.z1 = s[1]; b.sh = s[3];
  }
  drawBoats(T, age, own, t, near, vis, puff, dt) {
    const k = this.R.meta.players[T.o].kingdom;
    for (const b of T.boats) {
      const n = T.w && T.w.get(b.job) || 0, show = b.dock ? Math.ceil(n / 2) : Math.max(n ? 1 : 0, n - 1); if (b.i >= show) { b.on = false; b.sh = -1; continue; } if (!b.on) { this.aimBoat(b, T.o); b.on = true; b.t0 = t + b.i * 2.5; b.ox = b.oz = 0; }
      const L = Math.hypot(b.x1 - b.x0, b.z1 - b.z0), go = Math.max(3, L / (b.dock ? 0.4 : 0.32)), stay = b.dock ? 7 : 12, home = 4, all = go * 2 + stay + home; let q = Math.max(0, t - b.t0); if (q >= all) { b.t0 = t; q = 0; this.aimBoat(b, T.o); } let u, back = false, fish = false;
      if (q < go) u = q / go; else if (q < go + stay) { u = 1; fish = !b.dock; } else if (q < go * 2 + stay) { u = 1 - (q - go - stay) / go; back = true; } else { u = 0; back = q < all - 1; }
      const e = u * u * (3 - 2 * u), bx = b.x0 + (b.x1 - b.x0) * e, bz = b.z0 + (b.z1 - b.z0) * e;
      // boats give way: when two come close each moves aside
      let ax = 0, az = 0; for (const T2 of this.towns.values()) for (const o of T2.boats) { if (o === b || !o.on || o.px === undefined) continue; const vx = bx + b.ox - o.px, vz = bz + b.oz - o.pz, d = Math.hypot(vx, vz), R0 = b.dock || o.dock ? 0.8 : 0.6; if (d < R0) { const k = (R0 - d) / Math.max(d, 0.02); ax += (vx || b.i - 1 || 0.1) * k; az += (vz || 0.05) * k; } }
      const st = Math.min(1, dt * 5), kx = b.ox * (1 - Math.min(1, dt * 0.8)) + ax * st, kz = b.oz * (1 - Math.min(1, dt * 0.8)) + az * st, hh = this.map.pick(bx + kx * 1.4, bz + kz * 1.4); if (hh >= 0 && this.map.isWater(hh)) { b.ox = kx; b.oz = kz; }
      const x = b.px = bx + b.ox, z = b.pz = bz + b.oz; if (!near(x, z) || !vis(x, z)) continue;
      let r = Math.atan2(b.x1 - b.x0, b.z1 - b.z0) + (back ? Math.PI : 0); if (u === 0 || L < 0.4) r = Math.atan2(b.dx, b.dz); if (fish) r += Math.sin((q - go) * 0.4) * 0.7;
      const y = -0.1 + Math.sin(t * 1.7 + b.seed * 9) * 0.008;
      if (b.dock) { this.put('ts' + k + age, () => unitModel(k, 'ship', age), x, y + 0.04, z, r, 0.85, own); continue; }
      const nm = 'perahu' + (age < 2 ? 0 : age); this.put(nm, () => prop(nm), x, y, z, r, 1.25, own);
      if (!fish) continue; const c = (q - go) % 4, sx = Math.sin(r + 1.57), sz = Math.cos(r + 1.57), nx = x + sx * 0.3, nz = z + sz * 0.3; // cast the net, then fish jump
      if (c < 0.7) this.put('jala', () => prop('jala'), x + sx * 0.3 * c / 0.7, y + 0.16 + Math.sin(c / 0.7 * 3.1) * 0.12, z + sz * 0.3 * c / 0.7, t, 0.3 + c); else if (c < 2.6) this.put('jala', () => prop('jala'), nx, -0.112, nz, 0, 1);
      for (let i = 0; i < 3; i++) { const a = (c - 0.9 - i * 0.45) / 0.7; if (a > 0 && a < 1) { _e.set(1.2 - a * 2.4, i * 2.1, 0, 'YXZ'); _q.setFromEuler(_e); _p.set(nx + Math.sin(i * 2.1) * (a - 0.5) * 0.2, -0.12 + Math.sin(a * Math.PI) * 0.17, nz + Math.cos(i * 2.1) * (a - 0.5) * 0.2); _s.setScalar(1.5); _m.compose(_p, _q, _s); this.put('ikan', () => prop('ikan'), 0, 0, 0, 0, 1, WHITE, _m); if (a < 0.2 || a > 0.85) puff(_p.x, -0.1, _p.z, 0.02); } }
    }
  }
  // Straight pieces stop a little before each crossing. Bends are drawn as curves and three-way crossings as rounded corners,
  // with every kerb, rail and light line following the same curve, so the road has no seams.
  paintRoads(T, edges, bs) {
    const P = [], C = [], GP = [], GC = [], col = new THREE.Color(), age = T.age, w = ROAD_W[age], up = 0.016, N = this.N, m = this.map, cut = 0.3, SEG = 7; let sd = 1; const rnd = () => hash(sd++);
    const quad = (pp, cc, a, b, c, d, h, s = 1) => { col.set(h).multiplyScalar(s); if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) [b, d] = [d, b]; for (const v of [a, b, c, a, c, d]) { pp.push(...v); cc.push(col.r, col.g, col.b); } };
    const glow = [0, 0, 0, { melaka: 0x4ff0ff, ayutthaya: 0xffc83c, japan: 0xff86d4, majapahit: 0xff9a3a, khmer: 0x5affd8, daiviet: 0x8aff6a, ming: 0xffd23c, joseon: 0x7ae0ff, chola: 0xffa83a, mongol: 0x7ab8ff }[this.R.meta.players[T.o].kingdom] || 0x4ff0ff][age], base = [0xdcbb80, 0xcdb58a, 0x77756f, 0x2f3b48][age];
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
  makeTours(T, edges, old, start) {
    const now = this.time, V = { cars: () => [0.17, 0.2, 0.42, 0.55][T.age], air: c => 0.75 + c.lv * 0.14, walk: () => 0.085 }, pool = { cars: [], air: [], walk: [] };
    if (old && old.age === T.age) for (const tr of old.tours) for (const k in pool) for (const c of tr[k]) { if (c.born > now) continue; const s = (((c.s + now * V[k](c)) % tr.L) + tr.L) % tr.L, i = Math.floor(s); pool[k].push({ c, e: tr.n[i] + '>' + tr.n[i + 1], f: s - i }); }
    // same road as before: go on from there. Extra ones come out of the palace one by one.
    const settle = (tr) => { if (!old || old.age !== T.age) return; const at = new Map(); for (let i = 0; i < tr.L; i++) at.set(tr.n[i] + '>' + tr.n[i + 1], i); const h = Math.max(0, tr.n.indexOf(start)); for (const k in pool) { const keep = []; pool[k] = pool[k].filter(q => { const i = at.get(q.e); if (i === undefined || keep.length >= tr[k].length) return true; q.c.s = i + q.f - now * V[k](q.c); keep.push(q.c); return false; }); tr[k] = keep.concat(tr[k].slice(keep.length).map((c, i) => { c.born = now + 1.5 + i * (k === 'walk' ? 4.5 : k === 'air' ? 0.8 : 5); c.s = h - c.born * V[k](c); return c; })); } };
    const out = new Map(); for (const e of edges) for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) { if (!out.has(a)) out.set(a, []); out.get(a).push(b); }
    for (const s of [...out.keys()]) {
      if (!out.get(s).length) continue; const st = [[s, -1]], tour = []; while (st.length) { const [n, from] = st[st.length - 1], L = out.get(n); if (L.length) { let i = L.findIndex(q => q !== from); if (i < 0) i = 0; const nx = L.splice(i, 1)[0]; st.push([nx, n]); } else tour.push(st.pop()[0]); }
      tour.reverse(); const L = tour.length - 1; if (L < 4) continue; const age = T.age, tr = { n: tour, L, cars: [], air: [], walk: [] };
      const nc = Math.min(18, Math.max(1, Math.round(L / [7, 6, 5, 6][age]))); for (let i = 0; i < nc; i++) { const h = hash(i * 13 + T.o * 101 + age), s0 = i / nc * L; tr.cars.push({ s: s0, k: age === 0 ? 'oxcart' : age === 1 ? (h < 0.5 ? 'oxcart' : 'carriage') : age === 2 ? (i % 3 === 0 && L > 14 ? 'train' : 'car') : (i % 3 === 0 && L > 14 ? 'maglev' : 'pod'), c: Math.floor(h * 97) }); }
      if (age === 3) { const na = Math.min(26, Math.round(L / 2.6)); for (let i = 0; i < na; i++) tr.air.push({ s: i / na * L + hash(i) * 0.4, lv: i % 3, k: hash(i * 7) < 0.14 ? 'flybus' : 'flycar', c: Math.floor(hash(i * 3) * 97) }); }
      const nw = Math.min(46, Math.round(L * [0.55, 0.7, 0.9, 0.8][age])); for (let i = 0; i < nw; i++) tr.walk.push({ s: (i + hash(i * 5 + T.o) * 0.8) / nw * L, g: Math.floor(hash(i * 17 + T.o) * 2.5), c: Math.floor(hash(i * 29) * CLOTH.length) });
      settle(tr); T.tours.push(tr);
    }
  }
  along(tr, s, off, out) { // smoothed place and heading on the drive
    const f = q => { q = ((q % tr.L) + tr.L) % tr.L; const i = Math.floor(q), t = q - i, A = this.N[tr.n[i]], B = this.N[tr.n[i + 1]], dx = B.x - A.x, dz = B.z - A.z; return [A.x + dx * t + dz * off, A.y + (B.y - A.y) * t, A.z + dz * t - dx * off]; };
    const a = f(s - 0.15), b = f(s + 0.15); out.x = (a[0] + b[0]) / 2; out.y = (a[1] + b[1]) / 2 + 0.018; out.z = (a[2] + b[2]) / 2; const dx = b[0] - a[0], dz = b[2] - a[2]; if (dx * dx + dz * dz > 1e-5) out.r = Math.atan2(dx, dz); return out;
  }

  // ---------- villagers ----------
  slot(o, job, i) {
    const T = this.towns.get(o), pl = job ? this.R.place.get(job) : null, hex = pl ? pl.hex : T && T.hub; if (hex == null) return null; const [x, z] = this.map.world(hex); const deg = job ? [62, 118, 22, 158, 90, 200, 340][i % 7] : 90 + (i % 2 ? 1 : -1) * (16 + Math.floor(i / 2) * 15), r = job ? 0.68 : 0.76 + (Math.floor(i / 12) * 0.1), a = deg * Math.PI / 180;
    const k = Math.min(1, 0.84 / r), u = x + Math.cos(a) * r, v = z + Math.sin(a) * r * (job ? 0.94 : 1), over = this.map.pick(u, v) !== hex; return { hex, x: over ? x + (u - x) * k : u, z: over ? z + (v - z) * k : v, cx: x, cz: z }; // never over the edge of the tile
  }
  syncWorkers(o, list, p) {
    const sites = new Set(list.filter(b => b[5] < 100 || b[9] & 2).map(b => b[0]));
    const want = new Map([[0, p[9]]]); for (const b of list) if (b[6] > 0) want.set(b[0], b[6]);
    let A = this.wk.get(o); const first = !A; if (!A) this.wk.set(o, A = []); const cnt = new Map(), free = [];
    for (const w of A) { const c = cnt.get(w.job) || 0; if (c < (want.get(w.job) || 0)) { cnt.set(w.job, c + 1); w.i = c; } else free.push(w); }
    for (const [job, n] of want) for (let c = cnt.get(job) || 0; c < n; c++) {
      const to = this.slot(o, job, c); if (!to) continue; let w = null;
      const C = this.crew.get(o) || [], ci = C.findIndex(q => job ? q.bid === job && !sites.has(job) : q.bid && !q.w.leave && !sites.has(q.bid)); // builders who are done take a job or rest
      if (free.length) { let b = 0; for (let i = 1; i < free.length; i++) if (Math.hypot(free[i].x - to.x, free[i].z - to.z) < Math.hypot(free[b].x - to.x, free[b].z - to.z)) b = i; w = free.splice(b, 1)[0]; }
      else if (ci >= 0) { w = C.splice(ci, 1)[0].w; w.v = 0; w.at = 0; w.leave = false; A.push(w); } // whoever built it stays to work there
      else { const T = this.towns.get(o), h = first ? null : T && T.hub != null ? this.map.world(T.hub) : null; w = { id: ++this._wid || (this._wid = 1), x: h ? h[0] + (hash(A.length + c) - 0.5) * 0.3 : to.x, z: h ? h[1] + 0.6 : to.z, y: null, r: 0, path: [], seed: Math.floor(hash(A.length * 7 + o) * 1000) }; A.push(w); }
      w.job = job; w.i = c; w.to = to; w.trip = 0; w.load = null; this.walkTo(w, to, o);
    }
    if (free.length) { const gone = new Set(free); this.wk.set(o, A.filter(w => !gone.has(w))); for (const w of free) this.sendHome(o, w); }
  }
  // nobody just disappears: they walk back into the palace
  sendHome(o, w, bid = 0) { const T = this.towns.get(o); if (!T || T.hub == null) return; if (!this.crew.has(o)) this.crew.set(o, []); const C = this.crew.get(o); if (C.length > 40) return; const h = this.cityOf(T, this.map.pick(w.x, w.z)), [x, z] = this.map.world(h); w.leave = true; w.load = null; w.trip = 0; w.v = 0; w.to = { hex: h, x, z: z + 0.5, cx: x, cz: z }; this.walkTo(w, w.to, o); C.push({ w, bid }); }
  // builders: walk from the nearest town to a new site or a broken building, hammer, then stay or go home
  syncCrew(o, list) {
    const T = this.towns.get(o); if (!T || T.hub == null) return; if (!this.crew.has(o)) this.crew.set(o, []); let C = this.crew.get(o); const need = new Map();
    for (const b of list) if (b[5] < 100 || b[9] & 2) need.set(b[0], b);
    const team = new Map(this.R.snap.cw || []), cnt = new Map(), idle = C.filter(q => { if (q.w.leave || !need.has(q.bid)) return true; const n = (cnt.get(q.bid) || 0) + 1; cnt.set(q.bid, n); return n > (team.get(q.bid) || 0); }); this.crew.set(o, C = C.filter(q => !idle.includes(q))); const have = new Map(); for (const q of C) if (!q.w.leave) have.set(q.bid, (have.get(q.bid) || 0) + 1);
    for (const [id, b] of need) {
      const wall = b[10] !== undefined, n = team.get(id) || 0, p = this.R.place.get(id); if (!p || C.length > 60) continue;
      for (let i = have.get(id) || 0; i < n; i++) {
        const h = this.cityOf(T, b[3]), [hx, hz] = this.map.world(h), [cx, cz] = this.map.world(b[3]); let to = this.slot(o, id, i * 2); if (wall) to = { hex: b[3], x: p.x + (cx - p.x) * 0.24 + i * 0.12, z: p.z + (cz - p.z) * 0.24, cx: p.x, cz: p.z }; if (!to) continue;
        let ni = -1, nd = 1e9; idle.forEach((q, j) => { const d = Math.hypot(q.w.x - cx, q.w.z - cz); if (d < nd) { nd = d; ni = j; } }); const near = ni >= 0 ? idle.splice(ni, 1)[0].w : null, w = near || { id: ++this._wid || (this._wid = 1), x: hx + (i ? 0.1 : -0.1), z: hz + 0.55, y: null, r: 0, path: [], seed: Math.floor(hash(id * 7 + i) * 1000) }; w.leave = false; w.to = to; this.walkTo(w, to, o);
        let L = 0, x = w.x, z = w.z; for (const q of w.path) { L += Math.hypot(q[0] - x, q[1] - z); [x, z] = q; } w.v = Math.min(1.7, Math.max(0.75, L / Math.max(1.5, Math.min(8, this.map.dist(h, b[3]) * 1.7)))); C.push({ w, bid: id });
      }
    }
    for (const q of idle) if (q.w.leave) C.push(q); else this.sendHome(o, q.w);
  }
  step(w, st) { while (w.path.length && st > 0) { const [x, z, y] = w.path[0], dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); if (d <= st) { w.x = x; w.z = z; w.fl = y; w.path.shift(); st -= d; } else { w.x += dx / d * st; w.z += dz / d * st; w.r = Math.atan2(dx, dz); st = 0; } } }
  // Villagers walk like the army: up and down only over a ramp. A path is [x, z, height] from corner to corner; the height keeps them
  // on the rim when they walk along the edge of a hill.
  walkTo(w, to, o) {
    const m = this.map, T = this.towns.get(o), shut = T && T.wshut, xt = T && T.xtra, N = this.N, go = w.path[0], mid = go && go[3] >= 0 ? go[3] : -1, here = w.on >= 0 && Math.hypot(w.x - w.ox, w.z - w.oz) < 0.02 ? w.on : m.pick(w.x, w.z);
    const lift = h => h >= 0 && m.high(h) ? m.height[h] : undefined, end = [to.x, to.z, lift(to.hex)]; if (mid < 0) w.fl = lift(here);
    if (mid < 0 && here === to.hex) { w.path = [end]; this.stand(w, to); return; }
    const near = (hex, x, z) => { let b = -1, bd = 1e9; const hi = m.high(hex), L = [0, 1, 2, 3, 4, 5].map(k => this.corner[hex * 6 + k]).concat(this.topOf.get(hex) || []); for (const id of L) { const n = N[id]; if (n.hi !== hi || !n.land || shut && shut.has(id) || this.core && this.core.has(id)) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = id; } } return b; };
    const a = mid >= 0 ? mid : here >= 0 ? near(here, w.x, w.z) : -1, b = near(to.hex, to.x, to.z), at = id => [N[id].x, N[id].z, N[id].hi ? N[id].y : undefined, id];
    const r = a >= 0 && b >= 0 ? this.route(new Set([a]), b, null, 60, shut, xt) || shut && this.route(new Set([a]), b, null, 60) : null;
    if (r) { let c = a; w.path = [at(a)]; for (const e of r) { c = e.a === c ? e.b : e.a; w.path.push(at(c)); } w.path.push(end); this.stand(w, to); return; }
    // no way along the corners: tile by tile, like the soldiers. No way at all: then they are simply there, nobody walks through a cliff
    const H = here >= 0 ? this.tileWay(here, to.hex) : null; w.path = []; if (!H) { w.x = to.x; w.z = to.z; w.y = null; this.stand(w, to); return; }
    let p = here; for (const h of H) { const [x, z] = m.world(p), [u, v] = m.world(h); w.path.push([(x + u) / 2, (z + v) / 2, m.high(p) || m.high(h) ? Math.max(m.height[p], m.height[h]) : undefined]); p = h; } w.path.push(end); this.stand(w, to);
  }
  stand(w, to) { w.on = to.hex; w.ox = to.x; w.oz = to.z; } // the tile they stand on when they arrive
  tileWay(a, b) { const m = this.map, prev = new Map([[a, -1]]), q = [a]; for (let i = 0; i < q.length && q.length < 900; i++) { if (q[i] === b) { const out = []; for (let c = b; c !== a; c = prev.get(c)) out.push(c); return out.reverse(); } for (const j of m.nb(q[i])) if (!prev.has(j) && m.passLand(j) && !m.isWater(j) && m.step(q[i], j)) { prev.set(j, q[i]); q.push(j); } } return null; }
  // height under the feet of somebody who walks: between two places up on the hill they stay up
  footY(w) { const g = this.map.groundY(w.x, w.z), n = w.path[0]; return n && n[2] !== undefined && w.fl !== undefined ? Math.max(g, Math.min(n[2], w.fl)) : !n && w.on >= 0 && this.map.high(w.on) ? Math.max(g, this.map.height[w.on]) : g; }
  pick(cx, cy, touch, foe = false) { let best = null, bd = touch ? 20 : 15; for (const q of this.pickList) { if (foe !== (q.w.o !== this.R.meta.me)) continue; const d = Math.hypot(q.sx - cx, q.sy - cy); if (d < bd) { bd = d; best = q.w; } } return best; }

  // ---------- drawing ----------
  put(key, fn, x, y, z, r, s, c, m = null, w = null) {
    let b = this.batches.get(key); if (!b) { const g = fn(); b = { g, cap: 0, n: 0, t: null, f: null, col: [], w: null }; this.batches.set(key, b); }
    if (b.n >= b.cap) this.grow(b); const i = b.n++; let e;
    if (m) e = m.elements; else { e = _m.elements; const co = Math.cos(r) * s, si = Math.sin(r) * s; e[0] = co; e[1] = 0; e[2] = -si; e[3] = 0; e[4] = 0; e[5] = s; e[6] = 0; e[7] = 0; e[8] = si; e[9] = 0; e[10] = co; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1; }
    if (b.t) { b.t.instanceMatrix.array.set(e, i * 16); const k = c || WHITE, a = b.t.instanceColor.array; a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } if (b.f) b.f.instanceMatrix.array.set(e, i * 16); if (b.w) { const A = b.w.array, j = i * 4; if (w) { A[j] = w.wp; A[j + 1] = w.wu; A[j + 2] = w.wa > 0.02 ? w.wa : -(w.hit || 0); A[j + 3] = w.wd; } else { A[j] = 0; A[j + 1] = 0.6; A[j + 2] = 0; A[j + 3] = 0; } }
  }
  grow(b) {
    const cap = Math.max(16, b.cap * 2), mk = (geo, mat, old, tint) => { if (!geo.attributes.position || !geo.attributes.position.count) return null; const m = canWalk(geo) ? walkMesh(geo, tint ? this.R.matWT : this.R.matWV, cap, b.w) : new THREE.InstancedMesh(geo, mat, cap); m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (tint) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array); if (tint) m.instanceColor.array.set(old.instanceColor.array); this.R.scene.remove(old); old.dispose(); } this.R.scene.add(m); return m; };
    if (canWalk(b.g.fixed) || canWalk(b.g.tint)) { const w = moveList(cap); if (b.w) w.array.set(b.w.array); b.w = w; }
    b.t = mk(b.g.tint, this.R.matT, b.t, true); b.f = mk(b.g.fixed, this.R.matV, b.f, false); b.cap = cap;
  }
  frame(dt) {
    const R = this.R, snap = R.snap; if (!snap) return; this.time += Math.min(dt, 0.1); const t = this.time, tx = R.target.x, tz = R.target.z, C = R.dist * 1.05 + 2.5, near = (x, z) => Math.abs(x - tx) < C && Math.abs(z - tz) < C, m = this.map, o = this._o || (this._o = { x: 0, y: 0, z: 0, r: 0 });
    for (const b of this.batches.values()) b.n = 0; let sm = 0; const puff = (x, y, z, s) => { if (sm < 500) { _m.makeScale(s, s, s); _m.setPosition(x, y, z); this.smoke.setMatrixAt(sm++, _m); } };
    const plume = (x, y, z, k, sz = 1) => { for (let i = 0; i < 4; i++) { const u = (t * 0.28 + i / 4 + k * 0.37) % 1; puff(x + u * 0.16 + Math.sin(u * 5 + k) * 0.02, y + 0.02 + u * 0.42, z - u * 0.05, (0.022 + 0.05 * u) * sz * (u > 0.75 ? (1 - u) * 4 : 1)); } };
    const dw = Math.min(dt, 0.1), cit = (age, g, x, y, z, w, c, s = 0.82) => { const q = g === 2 ? s * 0.72 : s; track(w, x, z, dw, q, FOOT); w.hd = w.hd === undefined ? w.th || 0 : turn(w.hd, w.th || 0, dw * 9); this.put('c' + age + g, () => citizen(age, g), x, y, z, w.hd, q, CLOTH[c], null, w); }; const small = R.dist < 26;
    for (const T of this.towns.values()) {
      const age = T.age, own = R.pcol[T.o], ally = R.allies.has(T.o) || R.meta.spectate, vis = ally ? () => true : (x, z) => { const h = m.pick(x, z); return h >= 0 && R.seen(h); };
      for (const s of T.statics) if (near(s.x, s.z)) this.put(s.n, () => prop(s.n), s.x, s.y, s.z, s.r, s.s, own);
      if (R.dist < 34) for (const tr of T.tours) {
        const V = [0.17, 0.2, 0.42, 0.55][age];
        for (const c of tr.cars) {
          if (c.born > t) continue; const s = c.s + t * V; this.along(tr, s, LANE[age], o); if (!near(o.x, o.z) || !vis(o.x, o.z)) continue; const col = c.k === 'oxcart' ? own : CLOTH[c.c % CLOTH.length];
          if (c.k === 'train' || c.k === 'maglev') { const mg = c.k === 'maglev', kk = mg ? 'maglevhead' : 'loco', cc = mg ? SKY[c.c % 3 ? 0 : 1] : own; this.put(kk, () => traffic(kk), o.x, o.y, o.z, o.r, 1, cc, null, track(c, o.x, o.z, dw, 1, ROLL)); if (!mg) { const u = t * 1.4; for (let i = 0; i < 4; i++) { const q = (u + i / 4) % 1; this.along(tr, s + 0.09 - q * 0.42, LANE[age], o); puff(o.x, o.y + 0.21 + q * 0.2, o.z, 0.018 + q * 0.045); } } for (let i = 0; i < 3; i++) { this.along(tr, s - (mg ? 0.25 : 0.27) * (i + 1) - (i > 0 && !mg ? 0.0 : 0), LANE[age], o); const n = mg ? 'maglev' : i === 0 ? 'coal' : 'wagon'; this.put(n, () => traffic(n), o.x, o.y, o.z, o.r, 1, cc); } }
          else if (c.k === 'pod') this.put('flycar', () => traffic('flycar'), o.x, o.y + 0.04, o.z, o.r, 0.95, SKY[c.c % SKY.length]);
          else this.put(c.k, () => traffic(c.k), o.x, o.y, o.z, o.r, 1.05, col, null, track(c, o.x, o.z, dw, 1.05, c.k === 'car' ? ROLL : c.k === 'oxcart' ? OX : FOOT));
        }
        for (const c of tr.air) { if (c.born > t) continue; this.along(tr, c.s + t * (0.75 + c.lv * 0.14), 0.05 + c.lv * 0.05, o); if (near(o.x, o.z) && vis(o.x, o.z)) this.put(c.k, () => traffic(c.k), o.x, o.y + 0.62 + c.lv * 0.24 + Math.sin(t * 1.5 + c.s) * 0.015, o.z, o.r, 1, SKY[c.c % SKY.length]); }
        if (small) for (const w of tr.walk) { if (w.born > t) continue; this.along(tr, w.s + t * 0.085, WALK[age], o); if (near(o.x, o.z) && vis(o.x, o.z)) cit(age, w.g, o.x, o.y, o.z, w, w.c); }
      }
      for (const w of T.rings) {
        const q = w.key && this.arr.get(w.key); if (q) { // still on the way from the palace
          if (q.wait > 0) { q.wait -= dt; continue; } if (q.path.length) { this.step(q, 0.55 * Math.min(dt, 0.1)); if (small && near(q.x, q.z) && vis(q.x, q.z)) cit(age, w.g, q.x, Math.max(this.footY(q), 0) + 0.016, q.z, w, w.c); continue; }
        }
        if (!small || !near(w.x, w.z) || !vis(w.x, w.z)) { if (q) this.arr.delete(w.key); continue; } const a = w.a + (t + Math.sin(t * 0.3 + w.a * 5) * 1.2) * w.v * (w.pet ? 1.5 : 1), rr = 0.68 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)) * 0.98, 0.86), tx1 = w.x + Math.cos(a) * rr * 0.97, tz1 = w.z + Math.sin(a) * rr * 0.94; let x = tx1, z = tz1; if (q) { const d = Math.hypot(x - q.x, z - q.z), st = 0.55 * Math.min(dt, 0.1); if (d < st * 1.5) this.arr.delete(w.key); else { q.x += (x - q.x) / d * st; q.z += (z - q.z) / d * st; x = q.x; z = q.z; } } if (w.pet) { track(w, x, z, dw, 1.15, PET); this.put(w.pet, () => prop(w.pet), x, w.y + 0.012 + Math.abs(Math.sin(w.wd * 70)) * 0.009 * w.wa, z, w.th || 0, 1.15, undefined, null, w); } else cit(age, w.g, x, w.y + 0.012, z, w, w.c); }
      for (const S of T.scenes) if (near(S.x, S.z) && vis(S.x, S.z)) this.drawScene(S, age, own, t, cit, small, dw);
      if (R.dist < 34 && T.boats.length) this.drawBoats(T, age, own, t, near, vis, puff, dt);
      if (T.fade) { T.fade.u += dt / 1.8; for (const k of ['mesh', 'glow']) if (T[k]) T[k].material.opacity = Math.min(1, T.fade.u); if (T.fade.u >= 1) this.endFade(T); }
    }
    // bamboo poles around everything that is being built
    if (R.dist < 34) for (const p of R.place.values()) if (p.site && near(p.x, p.z) && (R.allies.has(p.owner) || R.seen(p.hex))) this.put('scaf', () => prop('scaf'), p.x, p.y, p.z, 0, 1);
    // chimney smoke
    if (R.dist < 30) for (const p of R.place.values()) { if (!p.smoke || !p.smoke.length || !near(p.x, p.z) || p.built < 100 || !R.seen(p.hex) && !R.allies.has(p.owner)) continue; const co = Math.cos(p.ry), si = Math.sin(p.ry); p.smoke.forEach(([x, y, z], i) => plume(p.x + (x * co + z * si) * R.BS, p.y + y * R.BS * 1.15, p.z + (-x * si + z * co) * R.BS, p.hex + i)); }
    if (R.dist < 34) this.drawShoals(t, near, puff);
    this.court.frame(t, Math.min(dt, 0.1), near, null, puff);
    this.drawWorkers(dt, t, near, puff);
    // birds
    if (R.dist < 32) for (let f = 0; f < 3; f++) { const a = t * 0.09 + f * 2.1, bx = Math.round(tx / 12) * 12 + Math.cos(a) * (7 + f * 2), bz = Math.round(tz / 12) * 12 + Math.sin(a) * (6 + f * 2); for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, k = Math.ceil(i / 2); _e.set(0, -a, 0); _q.setFromEuler(_e); _p.set(bx - Math.sin(-a) * k * 0.16 + Math.cos(-a) * k * s * 0.14, 1.9 + f * 0.25, bz - Math.cos(-a) * k * 0.16 - Math.sin(-a) * k * s * 0.14); _s.set(1, Math.sin(t * 9 + i + f) * 1.6, 1); _m.compose(_p, _q, _s); this.put('bird', () => prop('bird'), 0, 0, 0, 0, 1, WHITE, _m); } }
    for (const b of this.batches.values()) for (const k of [b.t, b.f]) if (k) { k.count = b.n; k.visible = b.n > 0; k.instanceMatrix.needsUpdate = true; if (k.instanceColor) k.instanceColor.needsUpdate = true; if (b.w) b.w.needsUpdate = true; }
    this.smoke.count = sm; this.smoke.instanceMatrix.needsUpdate = true;
  }
  drawScene(S, age, own, t, cit, small, dw) { const W = S.walk || (S.walk = [{}, {}, {}, {}, {}, {}]);
    const co = Math.cos(S.ry), si = Math.sin(S.ry), P = (x, z) => [S.x + x * co + z * si, S.z - x * si + z * co], at = (n, x, y, z, r, s, c) => { const [a, b] = P(x, z); this.put(n, () => prop(n), a, S.y + y, b, r + S.ry, s, c); };
    if (S.kind === 'farm') { if (small) for (let i = 0; i < 6; i++) { const a = i * 1.05 + S.seed + Math.sin(t * 0.12 + i) * 0.5, r = 0.3 + (i % 3) * 0.13, k = i < 2 ? 'goat' : 'chicken'; const s = k === 'goat' ? 1.15 : 1.2, [x, z] = P(Math.cos(a) * r, Math.sin(a) * r), w = track(W[i], x, z, dw, s, PET); w.hd = w.hd === undefined ? i * 2 : turn(w.hd, w.th ?? i * 2, dw * 3); this.put(k, () => prop(k), x, S.y + 0.004 + (k === 'goat' ? 0 : Math.abs(Math.sin(w.wd * 70)) * 0.008 * w.wa), z, w.hd, s, undefined, null, w); } return; }
    at('park' + age, 0, 0.005, 0, 0, 1); if (small) for (let i = 0; i < 5; i++) { const a = i * 1.3 + S.seed + t * 0.04 * (i % 2 ? 1 : -1), r = 0.34 + (i % 2) * 0.12, [x, z] = P(Math.cos(a) * r, Math.sin(a) * r); cit(age, i % 3, x, S.y + 0.012, z, W[i], (i + S.seed) % CLOTH.length); }
  }
  drawWorkers(dt, t, near, puff) {
    const R = this.R, m = this.map; this.pickList.length = 0; this.ring.visible = false; const W = window.innerWidth, H = window.innerHeight, dd = Math.min(dt, 0.1);
    const one = (o, w, T, k, ally, crew) => {
      const age = T.age, busy = w.path.length > 0; if (busy) this.step(w, (w.v || 0.7) * dd);
      const at = !w.path.length; if (crew && w.leave && at) { w.gone = true; return; }
      if (!crew && w.job && at) this.haul(o, w, T, dd);
      if (!near(w.x, w.z)) return; const h = m.pick(w.x, w.z); if (h < 0 || (!ally && !R.seen(h))) return; const gy = Math.max(this.footY(w), 0) + 0.016; w.y = w.y === null ? gy : w.y + (gy - w.y) * Math.min(1, dt * 9);
      let x = w.x, z = w.z, r = w.r, y = w.y, tilt = 0; w.hit = 0;
      if (at && w.to && w.trip !== 2) {
        if (w.job || crew) { const q = crew ? 0 : Math.max(-1, Math.min(1, Math.sin(t * 0.45 + w.seed) * 3)) * 0.08, ca = Math.atan2(w.to.z - w.to.cz, w.to.x - w.to.cx); x += -Math.sin(ca) * q; z += Math.cos(ca) * q; r = Math.atan2(w.to.cx - x, w.to.cz - z); const v = w.wa > 0.02 ? 0 : Math.sin(t * 5 + w.seed); w.hit = Math.max(0, v); tilt = w.hit * 0.14; if (v > 0.93 && R.dist < 18) puff(x + Math.sin(r) * 0.14, y + 0.05, z + Math.cos(r) * 0.14, 0.016); }
        else r = Math.atan2(x - w.to.cx, z - w.to.cz) + Math.sin(t * 0.5 + w.seed) * 0.35;
      }
      track(w, x, z, dd, 1.38, FOOT); if (w.wa > 0.3 && w.th !== undefined) r = w.th; r = w.hd = w.hd === undefined ? r : turn(w.hd, r, dd * 11);
      _e.set(tilt, r, 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.setScalar(1.38); _m.compose(_p, _q, _s); this.put('w' + k + age, () => worker(k, age), 0, 0, 0, 0, 1, R.pcol[o], _m, w);
      if (w.load) { const n = 'bawa' + w.load; this.put(n, () => prop(n), 0, 0, 0, 0, 1, WHITE, _m, w); }
      w.o = o; if (!R.meta.spectate && (o === R.meta.me ? !crew : !ally)) { _p.set(x, y + 0.13, z).project(R.cam); this.pickList.push({ w, sx: (_p.x + 1) / 2 * W, sy: (1 - _p.y) / 2 * H, x, y, z }); }
      if (this.selW === w) { this.ring.visible = true; this.ring.position.set(x, y + 0.01, z); }
    };
    for (const [o, A] of this.wk) {
      const T = this.towns.get(o); if (!T) continue; const k = R.meta.players[o].kingdom, ally = R.allies.has(o) || R.meta.spectate; for (const w of A) one(o, w, T, k, ally, false);
      const C = this.crew.get(o); if (C) { for (const q of C) { q.w.at = q.bid; one(o, q.w, T, k, ally, true); } if (C.some(q => q.w.gone)) this.crew.set(o, C.filter(q => !q.w.gone)); }
    }
  }
  // work a while, carry the load to the nearest palace or town, come back. Every second villager (or a lone one) does this.
  haul(o, w, T, dt) {
    if (w.trip === 1) { w.trip = 2; w.pause = 0.8; w.load = null; } // load handed over
    if (w.trip === 2) { if ((w.pause -= dt) > 0) return; w.trip = 3; this.walkTo(w, w.to, o); return; }
    if (w.trip === 3 || !w.trip) { w.trip = 4; w.work = 6 + (w.seed % 5); }
    if (w.i % 2 === 0 && (T.w && T.w.get(w.job)) !== 1) return; if ((w.work -= dt) > 0) return;
    const p = this.R.place.get(w.job); if (!p || !LOAD[p.type]) return; const h = this.cityOf(T, p.hex), [x, z] = this.map.world(h), a = (50 + (w.seed % 9) * 10) * Math.PI / 180; w.load = LOAD[p.type]; w.trip = 1; this.walkTo(w, { hex: h, x: x + Math.cos(a) * 0.7, z: z + Math.sin(a) * 0.62 }, o);
  }
}
