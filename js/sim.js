// Host-side simulation. Runs only on the host (or in solo play). Clients get snapshots.
import {
  RES, AGE_UP, AGE_UNIT_MULT, AGE_PROD_MULT, AGE_BLD_HP, AGE_UNIT_COST, TERRAIN, UNITS, MAX_SQUAD,
  counterMult, BUILDINGS, TRAINS, RAKYAT, RESEARCH_IDS, researchCost, researchTime, KINGDOMS,
  repairCostFor, unitStats, MATCH_SECONDS, WONDER_HOLD, mapSizeFor, unitCost, buildCostFor, unitTimeFor,
} from './data.js';
import { generateMap, findPath } from './hex.js';

export const DT = 0.1;
const FORM = { block: { atk: 1, def: 1, spd: 1 }, line: { atk: 1.15, def: 0.85, spd: 1 }, square: { atk: 0.85, def: 1.3, spd: 0.6 } };

function canPay(res, cost, mult = 1) { for (const k in cost) if ((res[k] || 0) < Math.ceil(cost[k] * mult)) return false; return true; }
function pay(res, cost, mult = 1) { for (const k in cost) res[k] -= Math.ceil(cost[k] * mult); }
function refund(res, cost, mult = 1) { for (const k in cost) res[k] += Math.ceil(cost[k] * mult); }

export class Sim {
  // slots: [{name, kingdom, color, team, ai:null|'easy'|'normal'|'hard', human:bool}]
  constructor({ seed, slots, winMode = 'conquest', startRes, aiFactory }) {
    this.seed = seed; this.winMode = winMode;
    this.t = 0; this.tick = 0; this.nextId = 1; this.over = null;
    const n = slots.length;
    const { map, starts } = generateMap(seed, mapSizeFor(n), n);
    this.map = map; this.starts = starts;
    this.hexOwner = new Int16Array(map.n).fill(-1);
    this.occ = new Int32Array(map.n);   // squad id on hex
    this.bocc = new Int32Array(map.n);  // building id on hex
    this.wallAt = new Map();  // grid line -> wall or gate id
    this.buildings = new Map(); this.squads = new Map();
    this.events = []; this.netEvents = []; this.terrVer = 1; this._tv = {};
    this.players = slots.map((s, i) => ({
      id: i, name: s.name, kingdom: s.kingdom, color: s.color, team: s.team, ai: s.ai || null, human: !!s.human,
      alive: true, res: { food: 200, wood: 250, gold: 100, iron: 0, ...(startRes || {}) },
      age: 0, ageUp: null, research: { mil: 0, civic: 0, trade: 0, sci: 0 }, researching: null,
      idle: 3, rakyat: 3, pop: 0, cap: 10, score: 0, wonderHold: 0, autoW: true, kills: 0,
    }));
    for (const p of this.players) this.addBuilding(p.id, 'istana', starts[p.id], true);
    this.recomputeTerritory();
    for (const p of this.players) { this.autoAssign(p); this.updatePop(p); }
    this.ai = new Map();
    if (aiFactory) for (const p of this.players) if (p.ai) this.ai.set(p.id, aiFactory(this, p.id, p.ai));
  }

  // ---------- helpers ----------
  ev(...e) { this.events.push(e); if (this.netOn) this.netEvents.push(e); if (this.events.length > 400) this.events.splice(0, 200); }
  enemies(a, b) { return a !== b && this.players[a].team !== this.players[b].team; }
  stats(owner, type) { return unitStats(this.players[owner].kingdom, type); }
  cityRadius(b) {
    const p = this.players[b.owner]; const extra = (p.research.civic >= 2 ? 1 : 0) + (p.research.civic >= 3 ? 1 : 0);
    return (b.type === 'istana' ? 3 : 2) + extra;
  }
  addBuilding(owner, type, hex, instant = false, side = -1) { // side: for walls, the hex on the other side of the grid line
    const def = BUILDINGS[type]; const p = this.players[owner];
    const maxHp = def.hp * AGE_BLD_HP[p.age];
    const b = { id: this.nextId++, type, owner, hex, hp: instant ? maxHp : maxHp * 0.1, maxHp, built: instant ? 1 : 0, workers: 0, queue: [] };
    this.buildings.set(b.id, b); if (def.wall) { b.n = side; this.wallAt.set(this.map.edge(hex, side), b.id); } else this.bocc[hex] = b.id;
    if (def.city && instant) this.recomputeTerritory();
    return b;
  }
  clearSpot(b) { if (b.n !== undefined) this.wallAt.delete(this.map.edge(b.hex, b.n)); else this.bocc[b.hex] = 0; }
  removeBuilding(b, killed = true) {
    const p = this.players[b.owner];
    if (b.workers) { p.rakyat -= b.workers; b.workers = 0; }
    for (const q of b.queue) refund(p.res, this.queueCost(b.owner, q.u), q.n);
    this.buildings.delete(b.id); this.clearSpot(b);
    if (killed) this.ev('bdie', b.hex, b.type, b.owner);
    if (BUILDINGS[b.type].city) this.recomputeTerritory();
    if (b.type === 'istana' && killed) this.eliminate(b.owner);
    this.updatePop(p);
  }
  queueCost(owner, u) { const p = this.players[owner]; return unitCost(p.kingdom, u, p.age); }
  recomputeTerritory() {
    const m = this.map; const cities = [...this.buildings.values()].filter(b => BUILDINGS[b.type].city && b.built >= 1);
    const old = this.hexOwner; const nw = new Int16Array(m.n).fill(-1);
    const cover = new Map();
    for (const c of cities) for (const i of m.within(c.hex, this.cityRadius(c))) {
      if (m.terrain[i] === 'sea') continue;
      if (!cover.has(i)) cover.set(i, []); cover.get(i).push(c);
    }
    for (const [i, list] of cover) {
      if (list.some(c => c.owner === old[i])) { nw[i] = old[i]; continue; }
      list.sort((a, b) => m.dist(a.hex, i) - m.dist(b.hex, i) || a.id - b.id);
      nw[i] = list[0].owner;
    }
    for (const c of cities) nw[c.hex] = c.owner;
    this.hexOwner = nw; this.terrVer++;
  }
  updatePop(p) {
    let cap = 0, pop = p.rakyat;
    for (const b of this.buildings.values()) if (b.owner === p.id && b.built >= 1) cap += BUILDINGS[b.type].pop || 0;
    cap += 10 * p.research.civic;
    for (const s of this.squads.values()) if (s.owner === p.id) pop += s.count * (this.stats(p.id, s.type).pop || 1);
    for (const b of this.buildings.values()) if (b.owner === p.id) for (const q of b.queue) pop += q.n * (q.u === 'rakyat' ? 1 : (this.stats(p.id, q.u).pop || 1));
    p.cap = Math.min(250, cap); p.pop = pop;
  }
  autoAssign(p) {
    if (!p.autoW) return;
    while (p.idle > 0) {
      let best = null;
      for (const b of this.buildings.values()) {
        if (b.owner !== p.id || b.built < 1) continue;
        const sl = BUILDINGS[b.type].slots || 0;
        if (b.workers < sl && (!best || b.workers < best.workers)) best = b;
      }
      if (!best) break;
      best.workers++; p.idle--;
    }
  }
  eliminate(pid) {
    const p = this.players[pid]; if (!p.alive) return;
    p.alive = false; this.ev('elim', pid);
    for (const s of [...this.squads.values()]) if (s.owner === pid) this.removeSquad(s, false);
    for (const b of [...this.buildings.values()]) if (b.owner === pid) { this.buildings.delete(b.id); this.clearSpot(b); }
    p.rakyat = 0; p.idle = 0;
    this.recomputeTerritory();
  }

  // ---------- squads ----------
  spawnSquad(owner, type, n, nearHex) {
    const st = this.stats(owner, type);
    const naval = !!st.naval; const m = this.map;
    const maxSq = st.maxSquad || MAX_SQUAD;
    // merge into same-type squad on/next to the building
    const cand = [nearHex, ...m.nb(nearHex)];
    for (const h of cand) {
      const sid = this.occ[h]; if (!sid) continue; const s = this.squads.get(sid);
      if (s && s.owner === owner && s.type === type && s.count + n <= maxSq && !s.path.length) { s.hp += n * st.hp; s.count += n; return s; }
    }
    let spot = -1;
    const ring = [nearHex, ...m.nb(nearHex), ...m.within(nearHex, 2)];
    for (const h of ring) {
      if (this.occ[h]) continue;
      if (naval ? !m.passWater(h) : !m.passLand(h)) continue;
      const bid = this.bocc[h]; if (bid && this.buildings.get(bid).owner !== owner && !naval) continue;
      spot = h; break;
    }
    if (spot < 0) return null;
    const s = { id: this.nextId++, owner, type, hex: spot, count: n, hp: n * st.hp, path: [], prog: 0, cmd: { k: 'idle' }, form: 'block', wait: 0, repath: 0, cd: 0, target: 0, hitBy: 0, hitT: 0, rsv: -1 };
    this.squads.set(s.id, s); this.occ[spot] = s.id;
    return s;
  }
  removeSquad(s, killed = true) {
    this.squads.delete(s.id); for (const h of [s.hex, s.rsv]) if (h >= 0 && this.occ[h] === s.id) this.occ[h] = 0;
    if (killed) this.ev('sdie', s.hex, s.type, s.owner);
    if (s.type === 'hero') this.ev('herodie', s.owner);
  }
  passFor(s) {
    const m = this.map; const naval = !!this.stats(s.owner, s.type).naval;
    return (i, from) => {
      if (from !== undefined && (this.enemyWall(s, from, i) || !naval && !m.step(from, i))) return false;
      if (naval ? !m.passWater(i) : !m.passLand(i)) return false;
      const bid = this.bocc[i];
      if (bid) { const b = this.buildings.get(bid); if (b && this.enemies(b.owner, s.owner)) return false; }
      return true;
    };
  }
  wallBetween(a, b) { if (!this.wallAt.size) return null; const id = this.wallAt.get(this.map.edge(a, b)); return id ? this.buildings.get(id) : null; }
  enemyWall(s, a, b) { const w = this.wallBetween(a, b); return w && this.enemies(w.owner, s.owner) ? w : null; }
  // steps from a squad to a building; a wall is reached from both of its sides
  distB(s, b) { const m = this.map; return b.n === undefined ? m.dist(s.hex, b.hex) : Math.min(m.dist(s.hex, b.hex), m.dist(s.hex, b.n)) + 1; }
  // the enemy wall or building beside this squad that stands most in the way to a hex
  wallNear(s, to) { let best = null, bd = 1e9; for (const j of this.map.nb(s.hex)) { let w = this.enemyWall(s, s.hex, j); if (!w && this.bocc[j]) { const x = this.buildings.get(this.bocc[j]); if (x && this.enemies(x.owner, s.owner)) w = x; } if (w) { const d = this.map.dist(j, to); if (d < bd) { bd = d; best = w; } } } return best; }
  // own walls can be crossed, but it is slow: troops look for a gate first
  costFor(s) { const m = this.map; return (i, from) => { const w = from !== undefined && this.wallBetween(from, i); return TERRAIN[m.terrain[i]].cost + (this.occ[i] && this.occ[i] !== s.id ? (this.foeOn(s, i) ? 1.5 : 0.3) : 0) + (w && w.type !== 'pintu' ? 6 : 0); }; }
  foeOn(s, h) { const id = this.occ[h], o = id && id !== s.id ? this.squads.get(id) : null; return o && this.enemies(o.owner, s.owner) ? o : null; }
  // Friends walk through each other. Only one squad can stay on a hex, so a squad that stops on a taken hex goes to a free one beside it.
  hold(s) { if (!this.occ[s.hex]) this.occ[s.hex] = s.id; return this.occ[s.hex] === s.id; }
  freeNear(s, h, th = -1) {
    const m = this.map, pass = this.passFor(s), r = this.rangeOf(s); let best = -1, bs = 1e9;
    for (const i of m.within(h, 4)) {
      if (this.occ[i] && this.occ[i] !== s.id || !pass(i)) continue;
      const w = m.dist(h, i) === 1 && this.wallBetween(h, i), sc = m.dist(h, i) + m.dist(s.hex, i) * 0.1 + (m.high(i) !== m.high(h) ? 4 : 0) + (w ? 3 : 0) + (th >= 0 ? Math.max(0, m.dist(i, th) - r) * 3 : 0);
      if (sc < bs) { bs = sc; best = i; }
    }
    return best;
  }
  goFree(s, th = -1) { const f = this.freeNear(s, s.hex, th); return f >= 0 && f !== s.hex && this.pathTo(s, f); }
  pathTo(s, hex) {
    const pass = this.passFor(s);
    const p = findPath(this.map, s.hex, hex, pass, this.costFor(s));
    s.path = p; s.prog = 0;
    return p.length > 0;
  }
  setMove(s, hex, kind = 'move', extra = {}) {
    s.cmd = { k: kind, hex, ...extra }; s.wait = 0;
    if (s.prog > 0 && s.path.length) { // mid-step: finish the step it is on, then turn (no snapping back)
      const step = s.path[0];
      if (step === hex) { s.path = [step]; return; }
      const p = findPath(this.map, step, hex, this.passFor(s), this.costFor(s));
      s.path = [step, ...p]; return;
    }
    if (s.hex === hex) { s.path = []; return; }
    this.pathTo(s, hex);
  }

  // ---------- commands ----------
  command(pid, c) {
    const p = this.players[pid]; if (!p || !p.alive || this.over) return;
    try { this['c_' + c.type] && this['c_' + c.type](p, c); } catch (e) { console.warn('cmd error', c, e); }
  }
  mySquads(p, ids) { return (ids || []).map(id => this.squads.get(id)).filter(s => s && s.owner === p.id); }
  c_order(p, c) { // smart order: move / attack / merge depending on what is at the hex
    const sq = this.mySquads(p, c.sq); if (!sq.length) return;
    const h = c.hex; const m = this.map;
    const tsid = this.occ[h]; const ts = tsid && this.squads.get(tsid);
    const tbid = c.b || this.bocc[h]; const tb = tbid && this.buildings.get(tbid);
    if (ts && this.enemies(ts.owner, p.id)) { for (const s of sq) { s.cmd = { k: 'attack', sid: ts.id }; s.path = s.prog > 0 ? s.path.slice(0, 1) : []; s.repath = 0; } return; }
    if (tb && this.enemies(tb.owner, p.id)) { for (const s of sq) { s.cmd = { k: 'attack', bid: tb.id }; s.path = s.prog > 0 ? s.path.slice(0, 1) : []; s.repath = 0; } return; }
    if (ts && ts.owner === p.id && sq.length === 1 && sq[0].type === ts.type && sq[0].id !== ts.id) { this.setMove(sq[0], h, 'merge', { into: ts.id }); return; }
    // group move: spread over free hexes around target
    if (sq.length === 1) { this.setMove(sq[0], h); return; }
    const spots = []; const seen = new Set();
    let ring = [h];
    while (spots.length < sq.length && ring.length) {
      const next = [];
      for (const i of ring) {
        if (seen.has(i)) continue; seen.add(i);
        const ok = m.passLand(i) || m.isWater(i);
        if (ok && (!this.occ[i] || sq.some(s => s.id === this.occ[i]))) spots.push(i);
        for (const j of m.nb(i)) if (!seen.has(j)) next.push(j);
      }
      ring = next; if (seen.size > 200) break;
    }
    sq.sort((a, b) => m.dist(a.hex, h) - m.dist(b.hex, h));
    sq.forEach((s, k) => this.setMove(s, spots[k] !== undefined ? spots[k] : h));
  }
  c_stop(p, c) { for (const s of this.mySquads(p, c.sq)) { s.cmd = { k: 'idle' }; s.path = s.prog > 0 ? s.path.slice(0, 1) : []; } }
  c_formation(p, c) { if (!FORM[c.f]) return; for (const s of this.mySquads(p, c.sq)) s.form = c.f; }
  c_retreat(p, c) {
    for (const s of this.mySquads(p, c.sq)) {
      let best = -1, bd = 1e9;
      for (const b of this.buildings.values()) if (b.owner === p.id && BUILDINGS[b.type].city) { const d = this.map.dist(b.hex, s.hex); if (d < bd) { bd = d; best = b.hex; } }
      if (best >= 0) {
        // stand next to the town
        const spots = [best, ...this.map.nb(best)].filter(i => !this.occ[i] || this.occ[i] === s.id);
        this.setMove(s, spots[0] !== undefined ? spots[0] : best, 'retreat');
      }
    }
  }
  c_split(p, c) {
    const s = this.mySquads(p, [c.sq])[0]; if (!s) return;
    const st = this.stats(p.id, s.type); const n = Math.floor(c.n);
    if (n < 1 || n >= s.count) return;
    const m = this.map; const pass = this.passFor(s);
    let spot = -1;
    if (c.hex !== undefined && m.nb(s.hex).includes(c.hex) && !this.occ[c.hex] && pass(c.hex, s.hex)) spot = c.hex;
    if (spot < 0) for (const j of m.nb(s.hex)) if (!this.occ[j] && pass(j, s.hex)) { spot = j; break; }
    if (spot < 0) return;
    const hpPer = s.hp / s.count;
    s.count -= n; s.hp -= hpPer * n;
    const ns = { ...s, id: this.nextId++, hex: spot, count: n, hp: hpPer * n, path: [], prog: 0, cmd: { k: 'idle' }, wait: 0, rsv: -1 };
    this.squads.set(ns.id, ns); this.occ[spot] = ns.id;
    this.ev('split', ns.id, s.id, p.id);
    if (c.hex !== undefined && c.hex !== spot && pass(c.hex)) this.setMove(ns, c.hex);
  }
  c_merge(p, c) { // merge selected squads into the first one
    const sq = this.mySquads(p, c.sq); if (sq.length < 2) return;
    const into = sq[0];
    for (const s of sq.slice(1)) if (s.type === into.type) this.setMove(s, into.hex, 'merge', { into: into.id });
  }
  c_build(p, c) {
    const why = this.canBuild(p, c.b, c.hex, c.n); if (why !== true) return;
    pay(p.res, this.buildCost(p, c.b));
    this.addBuilding(p.id, c.b, c.hex, false, c.n).wait = this.walkTime(p.id, c.hex); // the builders walk there first
    this.ev('place', c.hex, c.b, p.id);
  }
  walkTime(pid, hex) { let d = 9; for (const b of this.buildings.values()) if (b.owner === pid && BUILDINGS[b.type].city && b.built >= 1) d = Math.min(d, this.map.dist(b.hex, hex)); return Math.max(1.5, Math.min(8, d * 1.7)); }
  // pay for the missing health, then villagers walk over and mend it. They stop while it is being hit.
  c_repair(p, c) {
    for (const b of c.all ? [...this.buildings.values()] : [this.buildings.get(c.b)]) {
      if (!b || b.owner !== p.id || b.built < 1 || b.rep > 0) continue; const pct = Math.round(100 * b.hp / b.maxHp); if (pct >= 100) continue;
      const cost = repairCostFor(p.kingdom, b.type, pct); if (!canPay(p.res, cost)) continue;
      pay(p.res, cost); b.rep = b.maxHp - b.hp; b.wait = this.walkTime(p.id, b.hex);
    }
  }
  buildCost(p, type) { return buildCostFor(p.kingdom, type, this.countB(p.id, type)); }
  countB(pid, type) { let n = 0; for (const b of this.buildings.values()) if (b.owner === pid && b.type === type) n++; return n; }
  hasBuilt(pid, type) { for (const b of this.buildings.values()) if (b.owner === pid && b.type === type && b.built >= 1) return true; return false; }
  reqOk(p, def) {
    if (def.req) for (const k in def.req) if (p.research[k] < def.req[k]) return false;
    if (def.minAge && p.age < def.minAge) return false;
    return true;
  }
  canBuild(p, type, hex, side = -1) {
    const def = BUILDINGS[type]; const m = this.map;
    if (!def || def.start || def.from) return 'no';
    if (hex < 0 || hex >= m.n) return 'no';
    if (!this.reqOk(p, def)) return 'Needs research';
    if (def.max && this.countB(p.id, type) >= def.max) return 'Only ' + def.max + ' allowed';
    if (this.hexOwner[hex] !== p.id) return 'Must be inside your borders';
    if (def.wall) {
      if (!m.nb(hex).includes(side) || m.isWater(side)) return 'no';
      if (this.wallAt.has(m.edge(hex, side))) return 'There is a wall here already';
      if (!def.on.includes(m.terrain[hex])) return 'Wrong ground';
      return canPay(p.res, this.buildCost(p, type)) ? true : 'Not enough resources';
    }
    if (this.bocc[hex]) return 'Hex already has a building';
    if (m.ramps.has(hex)) return 'This is the ramp up the hill';
    const sid = this.occ[hex]; if (sid) { const s = this.squads.get(sid); if (s && this.enemies(s.owner, p.id)) return 'Enemy on this hex'; }
    if (m.high(hex) && m.deposit[hex] && !def.deposit) return 'Only a mine goes here';
    if (!def.on.includes(m.terrain[hex])) return 'Wrong ground (' + def.on.join(', ') + ')';
    if (def.deposit && m.deposit[hex] !== def.deposit) return 'Needs ' + def.deposit + ' hills';
    if (def.coast && !m.coastal(hex)) return 'Must be next to water';
    if (type === 'kota') {
      if (this.countB(p.id, 'kota') >= p.research.civic) return 'Research Pentadbiran for more towns';
      for (const b of this.buildings.values()) if (BUILDINGS[b.type].city && m.dist(b.hex, hex) < 3) return 'Too close to a town';
    }
    if (!canPay(p.res, this.buildCost(p, type))) return 'Not enough resources';
    return true;
  }
  // a finished wall becomes a gate (costs gold), or a gate goes back to a wall (free)
  c_gate(p, c) {
    const b = this.buildings.get(c.b); if (!b || b.owner !== p.id || b.built < 1) return;
    const to = b.type === 'kubu' ? 'pintu' : b.type === 'pintu' ? 'kubu' : null; if (!to || (c.to && c.to !== to)) return;
    if (to === 'pintu') { const cost = this.buildCost(p, 'pintu'); if (!canPay(p.res, cost)) return; pay(p.res, cost); }
    const f = b.hp / b.maxHp; b.type = to; b.maxHp = BUILDINGS[to].hp * AGE_BLD_HP[p.age]; b.hp = f * b.maxHp;
    this.ev('built', b.hex, to, p.id);
  }
  c_demolish(p, c) { const b = this.buildings.get(c.b); if (b && b.owner === p.id && b.type !== 'istana') { p.idle += b.workers; b.workers = 0; this.removeBuilding(b, false); this.ev('bdie', b.hex, b.type, b.owner); } }
  c_train(p, c) {
    const b = this.buildings.get(c.b); if (!b || b.owner !== p.id || b.built < 1) return;
    if (!(TRAINS[b.type] || []).includes(c.u)) return;
    const why = this.canTrain(p, b, c.u, c.n); if (why !== true) return;
    const n = c.u === 'rakyat' ? Math.min(c.n, 5) : c.n;
    pay(p.res, this.queueCost(p.id, c.u), n);
    const total = (c.u === 'rakyat' ? RAKYAT.time : this.unitTime(p, c.u)) * n;
    b.queue.push({ u: c.u, n, t: 0, total });
    this.updatePop(p);
  }
  unitTime(p, u) { return unitTimeFor(p.kingdom, u); }
  canTrain(p, b, u, n) {
    if (b.queue.length >= 5) return 'Queue full';
    if (u !== 'rakyat') {
      const st = this.stats(p.id, u);
      if (u === 'hero' && p.research.mil < 2) return 'Needs Ketenteraan 2';
      if (u === 'mecha' && (p.age < 3 || p.research.mil < 3)) return 'Needs Sun Age + Ketenteraan 3';
      if (u === 'siege' && p.research.mil < 2) return 'Needs Ketenteraan 2';
      if (st.max) {
        let have = 0; for (const s of this.squads.values()) if (s.owner === p.id && s.type === u) have++;
        for (const x of this.buildings.values()) if (x.owner === p.id) for (const q of x.queue) if (q.u === u) have++;
        if (have >= st.max) return 'Only ' + st.max + ' at a time';
        if (n > 1) return 'One at a time';
      }
      if (n > (st.maxSquad || MAX_SQUAD)) return 'Too many';
    }
    const popPer = u === 'rakyat' ? 1 : (this.stats(p.id, u).pop || 1);
    if (p.pop + popPer * n > p.cap) return 'Need more houses (population)';
    if (!canPay(p.res, this.queueCost(p.id, u), n)) return 'Not enough resources';
    return true;
  }
  c_cancel(p, c) {
    const b = this.buildings.get(c.b); if (!b || b.owner !== p.id) return;
    const q = b.queue[c.k]; if (!q) return;
    b.queue.splice(c.k, 1); refund(p.res, this.queueCost(p.id, q.u), q.n); this.updatePop(p);
  }
  c_workers(p, c) {
    const b = this.buildings.get(c.b); if (!b || b.owner !== p.id || b.built < 1) return;
    const sl = BUILDINGS[b.type].slots || 0;
    if (c.d > 0 && p.idle > 0 && b.workers < sl) { b.workers++; p.idle--; }
    if (c.d < 0 && b.workers > 0) { b.workers--; p.idle++; }
  }
  // send n workers straight from one job (0 = idle) to another building (0 = rest)
  c_send(p, c) {
    const mine = id => { const b = this.buildings.get(id); return b && b.owner === p.id && b.built >= 1 ? b : null; };
    const from = c.from ? mine(c.from) : null, to = c.to ? mine(c.to) : null; if ((c.from && !from) || (c.to && !to) || from === to) return;
    const free = to ? (BUILDINGS[to.type].slots || 0) - to.workers : 1e9, n = Math.min(Math.max(1, Math.floor(+c.n) || 1), from ? from.workers : p.idle, free);
    if (!(n > 0)) return; if (!to) p.autoW = false;
    if (from && from.workers < n) return;
    if (from) from.workers -= n; else p.idle -= n; if (to) to.workers += n; else p.idle += n;
  }
  c_autoW(p, c) { p.autoW = !!c.on; if (p.autoW) this.autoAssign(p); }
  c_research(p, c) {
    if (!RESEARCH_IDS.includes(c.id) || p.researching || p.ageUp) return;
    if (this.canResearch(p, c.id) !== true) return;
    const lv = p.research[c.id] + 1;
    pay(p.res, researchCost(lv));
    p.researching = { id: c.id, t: 0, total: researchTime(lv) * (1 - 0.15 * p.research.sci) };
  }
  canResearch(p, id) {
    if (!this.hasBuilt(p.id, 'balai')) return 'Build a Balai Ilmu first';
    if (p.researching) return 'Already researching';
    if (p.ageUp) return 'Ageing up';
    const lv = p.research[id] + 1;
    if (lv > 3) return 'Done';
    if (lv > p.age + 1) return 'Needs next age';
    if (!canPay(p.res, researchCost(lv))) return 'Not enough resources';
    return true;
  }
  c_ageup(p) {
    if (this.canAgeUp(p) !== true) return;
    const a = AGE_UP[p.age]; pay(p.res, a.cost);
    p.ageUp = { t: 0, total: a.time * (1 - 0.15 * p.research.sci) };
  }
  canAgeUp(p) {
    if (p.age >= 3) return 'Top age';
    if (p.ageUp) return 'Already ageing up';
    if (p.researching) return 'Finish research first';
    const need = p.age + 1; const have = RESEARCH_IDS.filter(k => p.research[k] >= need).length;
    if (have < 2) return `Research 2 lines to level ${need} (${have}/2)`;
    if (!canPay(p.res, AGE_UP[p.age].cost)) return 'Not enough resources';
    return true;
  }
  c_trade(p, c) {
    if (!this.hasBuilt(p.id, 'pasar')) return;
    const r = p.res; const lvl = p.research.trade; const bonus = 1 + 0.1 * (lvl - 1) + (p.kingdom === 'melaka' ? 0.3 : 0);
    const T = {
      sellFood: [{ food: 100 }, { gold: Math.round(30 * bonus) }],
      sellWood: [{ wood: 100 }, { gold: Math.round(30 * bonus) }],
      buyFood: [{ gold: 50 }, { food: 100 }],
      buyWood: [{ gold: 50 }, { wood: 100 }],
      buyIron: [{ gold: 80 }, { iron: 40 }],
    }[c.kind];
    if (!T || !canPay(r, T[0])) return;
    pay(r, T[0]); for (const k in T[1]) r[k] += T[1][k];
  }
  c_resign(p) { this.eliminate(p.id); }

  // ---------- main step ----------
  step() {
    if (this.over) return;
    const dt = DT; this.t += dt; this.tick++;
    for (const ai of this.ai.values()) ai.update(dt);
    this.stepPlayers(dt);
    this.stepBuildings(dt);
    this.stepSquads(dt);
    if (this.tick % 10 === 0) this.stepSecond();
  }
  stepPlayers(dt) {
    for (const p of this.players) {
      if (!p.alive) continue;
      if (p.researching) {
        p.researching.t += dt;
        if (p.researching.t >= p.researching.total) {
          const id = p.researching.id; p.research[id]++; p.researching = null;
          this.ev('research', p.id, id, p.research[id]);
          if (id === 'civic') { this.recomputeTerritory(); this.updatePop(p); }
        }
      }
      if (p.ageUp) {
        p.ageUp.t += dt;
        if (p.ageUp.t >= p.ageUp.total) {
          p.ageUp = null; p.age++;
          for (const b of this.buildings.values()) if (b.owner === p.id) { const f = b.hp / b.maxHp; b.maxHp = BUILDINGS[b.type].hp * AGE_BLD_HP[p.age]; b.hp = f * b.maxHp; }
          this.ev('age', p.id, p.age);
        }
      }
    }
  }
  stepBuildings(dt) {
    const m = this.map;
    for (const b of this.buildings.values()) {
      const def = BUILDINGS[b.type]; const p = this.players[b.owner];
      if (b.built < 1) {
        if (b.wait > 0) { b.wait -= dt; continue; }
        b.built = Math.min(1, b.built + dt / def.time);
        b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.9 * dt / def.time);
        if (b.built >= 1) {
          this.ev('built', b.hex, b.type, b.owner);
          if (def.city) this.recomputeTerritory();
          this.updatePop(p); this.autoAssign(p);
        }
        continue;
      }
      if (b.rep > 0 && !(b.hitT && this.t - b.hitT < 3)) { if (b.wait > 0) b.wait -= dt; else { const h = Math.min(b.rep, b.maxHp * 0.05 * dt, b.maxHp - b.hp); b.hp += h; b.rep -= b.maxHp * 0.05 * dt; if (b.rep <= 0 || b.hp >= b.maxHp) { b.rep = 0; this.ev('repaired', b.hex, b.type, b.owner); } } }
      const pm = AGE_PROD_MULT[p.age] * (1 + 0.1 * p.research.trade);
      if (def.prod && b.workers) for (const k in def.prod) {
        let v = def.prod[k] * b.workers * pm * dt;
        if (p.kingdom === 'ayutthaya' && b.type === 'sawah') v *= 1.25;
        if (p.kingdom === 'melaka' && k === 'gold') v *= 1.15;
        p.res[k] += v;
      }
      if (def.passive) for (const k in def.passive) p.res[k] += def.passive[k] * pm * (p.kingdom === 'melaka' ? 1.3 : 1) * dt;
      if (b.type === 'istana') { p.res.food += 1.0 * pm * dt; p.res.wood += 0.6 * pm * dt; p.res.gold += 0.5 * pm * dt; }
      if (b.type === 'kota') { p.res.food += 0.3 * pm * dt; p.res.wood += 0.3 * pm * dt; p.res.gold += 0.15 * pm * dt; }
      // training
      const q = b.queue[0];
      if (q) {
        q.t += dt;
        if (q.t >= q.total) {
          if (q.u === 'rakyat') { p.rakyat += q.n; p.idle += q.n; b.queue.shift(); this.autoAssign(p); this.ev('trained', b.hex, q.u, b.owner, 0); }
          else {
            const s = this.spawnSquad(b.owner, q.u, q.n, b.hex);
            if (s) { b.queue.shift(); this.ev('trained', b.hex, q.u, b.owner, s.id); if (b.rally !== undefined && b.rally >= 0 && s.hex !== b.rally) this.setMove(s, b.rally); }
            else q.t = q.total; // wait for space
          }
          this.updatePop(p);
        }
      }
      // shooting
      if (def.shoot) {
        b.cd = (b.cd || 0) - dt;
        let target = null, td = 99;
        for (const j of m.within(b.hex, def.shoot.range)) {
          const sid = this.occ[j]; if (!sid) continue; const s = this.squads.get(sid);
          if (s && this.enemies(s.owner, b.owner) && !this.hiddenTo(s, b.owner)) { const d = m.dist(j, b.hex); if (d < td) { td = d; target = s; } }
        }
        if (target) {
          this.damageSquad(target, def.shoot.dps * AGE_UNIT_MULT[p.age] * dt, b.owner, 'tower', null);
          if (b.cd <= 0) { this.ev('shot', b.hex, target.hex, b.owner); b.cd = 1; }
        }
      }
    }
  }
  hiddenTo(s, viewer) { // ninja stealth
    const st = this.stats(s.owner, s.type); if (!st.stealth) return false;
    for (const j of this.map.within(s.hex, 1)) {
      const o = this.occ[j]; if (o && o !== s.id) { const x = this.squads.get(o); if (x && x.owner === viewer) return false; }
      const bb = this.bocc[j]; if (bb) { const x = this.buildings.get(bb); if (x && x.owner === viewer && (x.type === 'menara' || BUILDINGS[x.type].city)) return false; }
    }
    return true;
  }
  damageSquad(s, amount, byOwner, byCls, bySquad) {
    const p = this.players[s.owner]; const st = this.stats(s.owner, s.type);
    let d = amount / AGE_UNIT_MULT[p.age] / (1 + 0.1 * p.research.mil) / FORM[s.form].def;
    if (byCls === 'archer' && st.arrowDodge) d *= 1 - st.arrowDodge;
    s.hp -= d; s.hitT = this.t; if (bySquad) s.hitBy = bySquad.id;
    const nc = Math.max(0, Math.ceil(s.hp / st.hp - 1e-6));
    if (nc < s.count) { s.count = nc; }
    if (s.hp <= 0.001 || s.count <= 0) { this.removeSquad(s); if (byOwner !== undefined && this.players[byOwner]) this.players[byOwner].kills++; this.updatePop(p); }
  }
  damageBuilding(b, amount, bySquad) {
    const p = this.players[b.owner];
    b.hp -= amount; b.hitT = this.t;
    if (this.t - (p.lastAlert || -99) > 8 && b.built >= 1) { p.lastAlert = this.t; this.ev('alert', b.owner, b.hex); }
    if (b.hp <= 0) { if (bySquad) this.players[bySquad.owner].kills += 5; this.removeBuilding(b); }
  }
  squadAtk(s) {
    const p = this.players[s.owner]; const st = this.stats(s.owner, s.type);
    let a = s.count * st.atk * AGE_UNIT_MULT[p.age] * FORM[s.form].atk;
    if (p.kingdom === 'japan' && s.count <= 12 && st.maxSquad === undefined) a *= 1.15;
    if (this.hasBuilt(s.owner, 'pandai')) a *= 1.1;
    // auras
    for (const j of this.map.within(s.hex, 1)) {
      const o = this.occ[j]; if (!o || o === s.id) continue; const x = this.squads.get(o); if (!x || x.type !== 'hero' || x.hex !== j) continue;
      const hs = this.stats(x.owner, 'hero');
      if (x.owner === s.owner && hs.aura) a *= 1 + hs.aura;
      if (this.enemies(x.owner, s.owner) && hs.fear) a *= 1 - hs.fear;
    }
    return a;
  }
  rangeOf(s) {
    const st = this.stats(s.owner, s.type); let r = st.range;
    if (st.forestRange && (this.map.terrain[s.hex] === 'forest' || this.map.terrain[s.hex] === 'jungle')) r += st.forestRange;
    if (s.type === 'siege' && this.players[s.owner].age >= 2) r += 1;
    return r;
  }
  findTarget(s) {
    const m = this.map; const r = this.rangeOf(s); let best = null, bs = -1e9;
    for (const j of m.within(s.hex, r)) {
      const o = this.occ[j];
      if (o) { const x = this.squads.get(o); if (x && this.enemies(x.owner, s.owner) && !this.hiddenTo(x, s.owner)) { const sc = 100 - x.count - m.dist(j, s.hex) * 5 + (x.id === s.hitBy ? 30 : 0); if (sc > bs) { bs = sc; best = { s: x }; } } }
      const bb = this.bocc[j];
      if (bb) { const x = this.buildings.get(bb); if (x && this.enemies(x.owner, s.owner)) { const sc = 10 - m.dist(j, s.hex) * 5 + (s.type === 'siege' ? 200 : 0); if (sc > bs) { bs = sc; best = { b: x }; } } }
    }
    if (this.wallAt.size) for (const j of r > 1 ? m.within(s.hex, r - 1) : [s.hex]) for (const k of m.nb(j)) { const w = this.enemyWall(s, j, k); if (w) { const sc = 4 - m.dist(j, s.hex) * 5 + (s.type === 'siege' ? 200 : 0); if (sc > bs) { bs = sc; best = { b: w }; } } }
    return best;
  }
  attack(s, tgt, dt) {
    if (this.rangeOf(s) < 2) { const h = (tgt.s || tgt.b).hex, w = !(tgt.b && tgt.b.n !== undefined) && this.map.dist(s.hex, h) === 1 && this.enemyWall(s, s.hex, h); if (w) tgt = { b: w }; } // a wall in between takes the blows
    const st = this.stats(s.owner, s.type);
    s.fight = this.t;
    if (tgt.s) {
      const x = tgt.s; const dst = this.stats(x.owner, x.type);
      const mult = counterMult(st.cls, dst.cls);
      this.damageSquad(x, this.squadAtk(s) * mult * dt, s.owner, st.cls, s);
      s.fhex = x.hex;
    } else {
      const b = tgt.b;
      let mult = st.cls === 'siege' ? 4 : st.cls === 'archer' ? 0.3 : st.cls === 'mecha' ? 1.5 : 0.5;
      if (st.bldMult) mult = st.bldMult;
      if (st.cls === 'ship') mult = 1;
      this.damageBuilding(b, this.squadAtk(s) * mult * dt, s);
      s.fhex = b.n !== undefined && s.hex === b.hex ? b.n : b.hex;
    }
    s.cd -= dt;
    if (s.cd <= 0) { s.cd = 1.2; this.ev(st.range >= 2 ? 'arrow' : 'clash', s.hex, s.fhex, s.owner); }
  }
  stepSquads(dt) {
    const m = this.map;
    for (const s of [...this.squads.values()]) {
      if (!this.squads.has(s.id)) continue;
      const st = this.stats(s.owner, s.type);
      if (!s.path.length && s.prog > 0) s.prog = 0;
      const cmd = s.cmd;
      s.fight = s.fight && this.t - s.fight < 0.3 ? s.fight : 0;
      // --- attacking a specific target
      if (cmd.k === 'attack') {
        const tgt = cmd.sid ? this.squads.get(cmd.sid) : this.buildings.get(cmd.bid);
        if (!tgt) { s.cmd = { k: 'idle' }; s.path = s.prog > 0 ? s.path.slice(0, 1) : []; }
        else {
          const th = tgt.n !== undefined && m.dist(s.hex, tgt.n) < m.dist(s.hex, tgt.hex) ? tgt.n : tgt.hex; const inR = (cmd.sid ? m.dist(s.hex, th) : this.distB(s, tgt)) <= this.rangeOf(s) && !(cmd.sid && this.hiddenTo(tgt, s.owner));
          if (inR && s.prog === 0 && (this.hold(s) || !this.goFree(s, th))) { s.path = []; this.attack(s, cmd.sid ? { s: tgt } : { b: tgt }, dt); continue; }
          s.repath -= dt;
          if (s.wall && s.repath > 0 && s.prog === 0 && !s.path.length) { const w = this.buildings.get(s.wall); if (w) { this.attack(s, { b: w }, dt); continue; } } // break through
          s.wall = 0;
          if (!inR && (s.repath <= 0 || !s.path.length) && s.prog === 0) { s.repath = 1.5; this.pathTo(s, th); if (!s.path.length && !inR) { const w = this.wallNear(s, th); if (w) { s.wall = w.id; this.attack(s, { b: w }, dt); continue; } s.cmd = { k: 'idle' }; } }
        }
      }
      // --- idle / arrived: auto fight what is in range
      if ((s.cmd.k === 'idle' || (s.cmd.k === 'move' && !s.path.length)) && s.prog === 0) {
        if (s.cmd.k === 'move') s.cmd = { k: 'idle' };
        const free = this.hold(s); if (!free && !s.path.length) this.goFree(s);
        const tgt = free || !s.path.length ? this.findTarget(s) : null;
        if (tgt) { this.attack(s, tgt, dt); continue; }
        // chase whoever hit us recently (archers out of reach)
        if (s.hitBy && this.t - s.hitT < 1 && st.cls !== 'siege') {
          const x = this.squads.get(s.hitBy);
          if (x && m.dist(x.hex, s.hex) <= 4) { s.cmd = { k: 'attack', sid: x.id }; s.repath = 0; }
        }
      }
      // --- movement
      if (s.path.length) {
        const next = s.path[0], join = s.cmd.k === 'merge' ? this.squads.get(s.cmd.into) : null;
        if (s.prog === 0) { // checks happen before a step starts, so nobody is ever pushed back half way
          const foe = this.foeOn(s, next);
          if (foe) {
            const dest = s.path[s.path.length - 1]; s.path = [];
            if (s.cmd.k !== 'retreat') { s.cmd = { k: 'attack', sid: foe.id }; continue; }
            const pass = this.passFor(s), p = findPath(m, s.hex, dest, (i, f) => pass(i, f) && !this.foeOn(s, i), this.costFor(s)); if (p.length && !this.foeOn(s, p[0])) s.path = p; else s.cmd = { k: 'idle' };
            continue;
          }
          if (!this.passFor(s)(next, s.hex)) { s.path = []; continue; }
          const o = this.occ[next] && this.occ[next] !== s.id ? this.squads.get(this.occ[next]) : null;
          if (o && s.path.length === 1 && !o.path.length && o !== join) { // a friend already stands on the last hex
            if (this.occ[s.hex] === s.id) { s.path = []; if (s.cmd.k !== 'attack') s.cmd = { k: 'idle' }; continue; }
            const f = this.freeNear(s, next); if (f >= 0 && f !== next && this.pathTo(s, f)) continue;
          }
          if (!this.occ[next]) { this.occ[next] = s.id; s.rsv = next; }
        }
        s.prog += st.speed * FORM[s.form].spd * (s.cmd.k === 'retreat' ? 1.2 : 1) * dt / TERRAIN[m.terrain[next]].cost;
        if (s.prog >= 1) {
          if (this.occ[s.hex] === s.id) this.occ[s.hex] = 0;
          s.hex = next; s.rsv = -1; s.path.shift(); s.prog = 0; this.hold(s);
          if (s.path.length) continue;
          if (s.cmd.k === 'merge' && join && join.owner === s.owner && join.type === s.type) {
            if (join.hex !== s.hex) { if (!join.path.length && m.dist(join.hex, s.hex) < 20) this.setMove(s, join.hex, 'merge', { into: join.id }); if (!s.path.length) s.cmd = { k: 'idle' }; continue; }
            const take = Math.min((st.maxSquad || MAX_SQUAD) - join.count, s.count);
            if (take > 0) { const per = s.hp / s.count; join.count += take; join.hp += per * take; s.count -= take; s.hp -= per * take; this.ev('merge', join.id, s.owner); if (s.count <= 0) { this.removeSquad(s, false); continue; } }
          }
          if (s.cmd.k === 'retreat' || s.cmd.k === 'merge') s.cmd = { k: 'idle' };
        }
      }
    }
  }
  stepSecond() {
    const m = this.map;
    for (const p of this.players) {
      if (!p.alive) continue;
      this.updatePop(p);
      let land = 0; for (let i = 0; i < m.n; i++) if (this.hexOwner[i] === p.id) land++;
      let bl = 0, army = 0;
      for (const b of this.buildings.values()) if (b.owner === p.id && b.built >= 1) bl++;
      for (const s of this.squads.values()) if (s.owner === p.id) army += s.count;
      const res = RESEARCH_IDS.reduce((a, k) => a + p.research[k], 0);
      p.score = Math.round(land * 2 + bl * 5 + army + p.age * 100 + res * 30 + p.kills);
      // wonder hold
      let w = null; for (const b of this.buildings.values()) if (b.owner === p.id && b.type === 'wonder' && b.built >= 1) w = b;
      if (w) { p.wonderHold += 1; } else p.wonderHold = 0;
    }
    this.checkWin();
  }
  checkWin() {
    const teams = new Set(this.players.filter(p => p.alive).map(p => p.team));
    const startTeams = new Set(this.players.map(p => p.team));
    const humansAlive = this.players.some(p => p.alive && p.human);
    const anyHuman = this.players.some(p => p.human);
    if (startTeams.size > 1 && teams.size <= 1) return this.finish([...teams][0], 'conquest');
    if (anyHuman && !humansAlive && this.players.filter(p => p.human).length === this.players.filter(p => !p.ai).length) {
      // all humans out: game over, best AI team wins
      const best = this.players.filter(p => p.alive).sort((a, b) => b.score - a.score)[0];
      return this.finish(best ? best.team : -1, 'conquest');
    }
    if (this.winMode === 'wonder') for (const p of this.players) if (p.alive && p.wonderHold >= WONDER_HOLD) return this.finish(p.team, 'wonder');
    if (this.winMode === 'score' && this.t >= MATCH_SECONDS) {
      const ts = {}; for (const p of this.players) ts[p.team] = (ts[p.team] || 0) + (p.alive ? p.score : 0);
      const best = Object.keys(ts).sort((a, b) => ts[b] - ts[a])[0];
      return this.finish(+best, 'score');
    }
  }
  finish(team, how) { this.over = { team, how, t: this.t }; this.ev('over', team, how); }

  // ---------- snapshot ----------
  snapshot(key = 'local', withMap = false) {
    const r1 = v => Math.round(v * 10) / 10;
    const snap = {
      t: r1(this.t), over: this.over, tv: this.terrVer,
      p: this.players.map(p => [p.id, p.alive ? 1 : 0, p.age, p.ageUp ? r1(p.ageUp.t / p.ageUp.total) : -1,
        RES.map(k => Math.floor(p.res[k])), p.pop, p.cap, RESEARCH_IDS.map(k => p.research[k]),
        p.researching ? [p.researching.id, r1(p.researching.t / p.researching.total)] : 0,
        p.idle, p.rakyat, p.score, p.wonderHold, p.autoW ? 1 : 0, p.kills]),
      b: [...this.buildings.values()].map(b => [b.id, b.type, b.owner, b.hex, Math.round(100 * b.hp / b.maxHp), Math.round(100 * b.built), b.workers,
        b.queue.map(q => [q.u, q.n]), b.queue[0] ? r1(b.queue[0].t / b.queue[0].total) : 0, (b.hitT && this.t - b.hitT < 1 ? 1 : 0) + (b.rep > 0 ? 2 : 0) + (b.wait > 0 ? 4 : 0), ...(b.n !== undefined ? [b.n] : [])]),
      s: [...this.squads.values()].map(s => [s.id, s.owner, s.type, s.hex, s.path.length ? s.path[0] : -1, Math.round(s.prog * 100) / 100, s.count,
        Math.round(100 * s.hp / (s.count * this.stats(s.owner, s.type).hp || 1)), s.cmd.k, s.form, s.fight ? (s.fhex ?? -1) : -1,
        s.path.length ? s.path[s.path.length - 1] : -1, s.path.length ? this.stats(s.owner, s.type).speed * FORM[s.form].spd : 0]),
      ev: key === 'net' ? this.netEvents : this.events,
    };
    if (withMap || this._tv[key] !== this.terrVer) { snap.o = Array.from(this.hexOwner); this._tv[key] = this.terrVer; }
    if (key === 'net') this.netEvents = []; else this.events = [];
    return snap;
  }
}
