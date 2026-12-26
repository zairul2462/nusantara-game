// Host-side simulation. Runs only on the host (or in solo play). Clients get snapshots.
import {
  extraOf, TENTS, wallHp, homeRoom, boatCap, trees, RES, AGE_UP, AGE_UNIT_MULT, AGE_PROD_MULT, AGE_BLD_HP, AGE_UNIT_COST, TERRAIN, UNITS, MAX_SQUAD, MIX, TEAM, LEAD,
  counterMult, CLEAR, mustClear, rear, creatureMax, PLACE, CREW, crewMax, crewRate, makes, joinsQueue, posMax, landGain, nearBoss, POS_GAIN, BUILDINGS, TRAINS, RAKYAT, RESEARCH_IDS, researchCost, researchTime, KINGDOMS,
  repairCostFor, unitStats, MATCH_SECONDS, WONDER_HOLD, BOAT_CAP, mapSizeFor, unitCost, buildCostFor, unitTimeFor, usualPaid, refundFor, SEM, MAGIC, lootOf, LOOT_FROM, shieldOf, LAIRS, wildOf, LAIR_TAKE, isLair, reachOf, WILD_COLOR, WILD_TEAM, BOSSES, BOSS_IDS, BOSS, POWER, isStrong, isBoss, nightAt, isDark, nightNo, sightOf, nightFx, MOON, RELIC_FX, TRADER,
} from './data.js';
import { generateMap, findPath, mulberry32, BIG } from './hex.js';

export const DT = 0.1;
const FORM = { block: { atk: 1, def: 1, spd: 1 }, line: { atk: 1.15, def: 0.85, spd: 1 }, square: { atk: 0.85, def: 1.3, spd: 0.6 } };

function canPay(res, cost, mult = 1) { for (const k in cost) if ((res[k] || 0) < Math.ceil(cost[k] * mult)) return false; return true; }
function pay(res, cost, mult = 1) { for (const k in cost) res[k] -= Math.ceil(cost[k] * mult); }
function refund(res, cost, mult = 1) { for (const k in cost) res[k] += Math.ceil(cost[k] * mult); }

export class Sim {
  // slots: [{name, kingdom, color, team, ai:null|'easy'|'normal'|'hard', human:bool}]
  constructor({ seed, slots, winMode = 'conquest', startRes, aiFactory, map: kind, size, boss = BOSS.at, night = true, crea = 1 }) {
    this.seed = seed; this.winMode = winMode; this.crea = crea; // crea: creatures for each wild place, 0 = no limit
    this.t = 0; this.tick = 0; this.nextId = 1; this.over = null;
    const n = slots.length;
    const { map, starts } = generateMap(seed, mapSizeFor(n, size), n, kind); map.kind = kind;
    this.map = map; this.starts = starts;
    this.hexOwner = new Int16Array(map.n).fill(-1);
    this.occ = new Int32Array(map.n);   // squad id on hex
    this.bocc = new Int32Array(map.n);  // building id on hex
    this.wallAt = new Map();  // grid line -> wall or gate id
    this.buildings = new Map(); this.squads = new Map(); this.shots = []; this.zones = []; this.rivals = Math.max(0, slots.length - 1); // arrows and cannon balls in the air
    this.events = []; this.netEvents = []; this.terrVer = 1; this._tv = {};
    this.players = slots.map((s, i) => ({
      id: i, name: s.name, kingdom: s.kingdom, color: s.color, team: s.team, ai: s.ai || null, human: !!s.human,
      alive: true, res: { food: 200, wood: 250, gold: 100, iron: 0, ...(startRes || {}) },
      age: 0, ageUp: null, research: { mil: 0, civic: 0, trade: 0, sci: 0 }, researching: null,
      idle: 5, rakyat: 5, keep: s.ai ? 1 : CREW.keep, pop: 0, cap: 10, score: 0, wonderHold: 0, sem: 0, cool: 0, autoW: true, kills: 0, strikes: {}, trophies: {}, seen: new Uint8Array(map.n),
    }));
    // the wild is an extra "player" at the end of the list: it owns the wild places and their guards
    this.wild = n; this.players.push({ id: n, name: '', kingdom: 'wild', color: WILD_COLOR, team: WILD_TEAM, ai: null, human: false, wild: true, uid: null, alive: true, res: { food: 0, wood: 0, gold: 0, iron: 0 }, age: 0, ageUp: null, research: { mil: 0, civic: 0, trade: 0, sci: 0 }, researching: null, idle: 0, rakyat: 0, pop: 0, cap: 0, score: 0, wonderHold: 0, sem: 0, cool: 0, autoW: false, kills: 0, strikes: {}, trophies: {}, seen: new Uint8Array(map.n) });
    for (const p of this.players) if (!p.wild) this.addBuilding(p.id, 'istana', starts[p.id], true);
    this.cleared = []; this.lairs = []; this.makeLairs(); this.makeEvents(boss, night);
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
    if (BUILDINGS[b.type].land) return BUILDINGS[b.type].land;
    const p = this.players[b.owner]; const extra = (p.research.civic >= 2 ? 1 : 0) + (p.research.civic >= 3 ? 1 : 0);
    return (b.type === 'istana' ? 3 : 2) + extra;
  }
  addBuilding(owner, type, hex, instant = false, side = -1) { // side: for walls, the hex on the other side of the grid line
    const def = BUILDINGS[type]; const p = this.players[owner];
    const maxHp = this.bldHp(p, type);
    const b = { id: this.nextId++, type, owner, hex, hp: instant ? maxHp : maxHp * 0.1, maxHp, built: instant ? 1 : 0, workers: 0, crew: [], queue: [] };
    this.buildings.set(b.id, b); if (def.wall) { b.n = side; this.wallAt.set(this.map.edge(hex, side), b.id); } else for (const h of this.map.foot(type, hex)) this.bocc[h] = b.id;
    if ((def.city || def.land) && instant) this.recomputeTerritory();
    return b;
  }
  clearSpot(b) { if (b.n !== undefined) this.wallAt.delete(this.map.edge(b.hex, b.n)); else for (const h of this.map.foot(b.type, b.hex)) this.bocc[h] = 0; }
  removeBuilding(b, killed = true) {
    const p = this.players[b.owner];
    if (b.workers) { p.rakyat -= b.workers; b.workers = 0; } p.idle += b.crew.length; b.crew = []; // builders run away
    for (const q of b.queue) refund(p.res, this.queueCost(b.owner, q.u), q.n);
    this.buildings.delete(b.id); this.clearSpot(b);
    if (killed) this.ev('bdie', b.hex, b.type, b.owner);
    if (BUILDINGS[b.type].city || BUILDINGS[b.type].land) this.recomputeTerritory();
    if (b.type === 'istana' && killed) this.eliminate(b.owner);
    this.updatePop(p);
  }
  queueCost(owner, u) { const p = this.players[owner]; return unitCost(p.kingdom, u, p.age); }
  recomputeTerritory() {
    const m = this.map; const cities = [...this.buildings.values()].filter(b => (BUILDINGS[b.type].city || BUILDINGS[b.type].land) && b.built >= 1);
    const old = this.hexOwner; const nw = new Int16Array(m.n).fill(-1);
    const cover = new Map();
    for (const c of cities) for (const i of m.withinF(c.type, c.hex, this.cityRadius(c))) {
      if (m.terrain[i] === 'sea') continue;
      if (!cover.has(i)) cover.set(i, []); cover.get(i).push(c);
    }
    for (const [i, list] of cover) {
      if (list.some(c => c.owner === old[i])) { nw[i] = old[i]; continue; }
      list.sort((a, b) => m.distF(a.type, a.hex, i) - m.distF(b.type, b.hex, i) || a.id - b.id);
      nw[i] = list[0].owner;
    }
    for (const c of cities) for (const h of m.foot(c.type, c.hex)) nw[h] = c.owner;
    this.hexOwner = nw; this.terrVer++;
  }
  updatePop(p) {
    let cap = 0, pop = p.rakyat;
    for (const b of this.buildings.values()) if (b.owner === p.id && b.built >= 1) cap += homeRoom(p.kingdom, b.type);
    cap += 10 * p.research.civic;
    for (const s of this.squads.values()) if (s.owner === p.id && !s.fade) for (const [t, n] of this.mixOf(s)) pop += n * (this.stats(p.id, t).pop ?? 1);
    for (const b of this.buildings.values()) if (b.owner === p.id) for (const q of b.queue) pop += q.n * (q.u === 'rakyat' ? 1 : (this.stats(p.id, q.u).pop ?? 1));
    p.cap = Math.min(250, cap); p.pop = pop;
  }
  autoAssign(p) {
    if (!p.autoW) return; let busy = 0; for (const b of this.buildings.values()) if (b.owner === p.id) busy += b.crew.length;
    while (p.idle > Math.max(0, p.keep - busy)) { // a few stay free for building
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
  // ---------- builders ----------
  needsCrew(b) { return b.built < 1 || b.rep > 0; }
  crewAt(b) { let n = 0; for (const t of b.crew) if (t <= this.t) n++; return n; } // the ones who have arrived
  crewRoom(b) { return Math.min(crewMax(b.type), b.lim ?? 9); }
  // Free villagers share the work: every place gets one first, then the second, and so on. from: where they stand now
  staff(p, from = -1) {
    const S = []; for (const b of this.buildings.values()) if (b.owner === p.id && this.needsCrew(b)) S.push(b); if (!S.length) return;
    while (p.idle > 0) { let best = null; for (const b of S) if (b.crew.length < this.crewRoom(b) && (!best || b.crew.length < best.crew.length)) best = b; if (!best) break; p.idle--; best.crew.push(this.t + this.walkTime(p.id, best.hex, from)); }
    for (const b of S) if (!b.crew.length && !b.self && this.crewRoom(b) > 0) { const d = S.filter(o => o.crew.length > 1).sort((a, c) => c.crew.length - a.crew.length)[0]; if (!d) break; d.crew.pop(); b.crew.push(this.t + this.walkTime(p.id, b.hex, d.hex)); } // nobody free: one comes over from the biggest team
  }
  crewDone(b) { const p = this.players[b.owner]; p.idle += b.crew.length; b.crew = []; b.lim = undefined; this.staff(p, b.hex); this.autoAssign(p); }
  // the busiest work place gives one villager
  callWorker(p, not = 0) { let best = null; for (const b of this.buildings.values()) if (b.owner === p.id && b.id !== not && b.workers > 0 && (!best || b.workers > best.workers)) best = b; if (!best) return false; best.workers--; p.idle++; return true; }
  // one more or one less builder. Nobody free: somebody leaves the job for it
  c_crew(p, c) {
    const b = this.buildings.get(c.b); if (!b || b.owner !== p.id || !this.needsCrew(b)) return;
    if (c.d > 0) { b.lim = undefined; if (b.crew.length >= crewMax(b.type) || !p.idle && !this.callWorker(p)) return; p.idle--; b.crew.push(this.t + this.walkTime(p.id, b.hex)); }
    else if (b.crew.length) { b.crew.pop(); p.idle++; b.lim = b.crew.length; }
  }
  c_keep(p, c) { p.keep = Math.max(0, Math.min(CREW.most, Math.floor(+c.n) || 0)); let busy = 0; for (const b of this.buildings.values()) if (b.owner === p.id) busy += b.crew.length; while (p.idle + busy < p.keep && this.callWorker(p)); this.staff(p); this.autoAssign(p); }
  // ---------- villagers under attack ----------
  folk(b) { return b.workers + this.crewAt(b) + (b.type === 'istana' ? this.players[b.owner].idle : 0); }
  // they stop working at once, and fall one by one
  hurtFolk(b, dmg, by) {
    if (!(dmg > 0) || !this.folk(b)) return; const p = this.players[b.owner], full = CREW.hp * AGE_UNIT_MULT[p.age]; b.scare = Math.max(b.scare || 0, this.t + 3); b.vhp = (b.vhp || 0) + dmg;
    if (this.t - (p.lastFolk ?? -99) > 12) { p.lastFolk = this.t; this.ev('folk', b.owner, b.hex); } if (b.vhp < full) return; b.vhp = 0;
    const i = b.crew.findIndex(t => t <= this.t); if (i >= 0) b.crew.splice(i, 1); else if (b.workers > 0) b.workers--; else p.idle--; p.rakyat--; this.ev('vdie', b.hex, b.owner, by); if (this.players[by]) this.players[by].kills++; this.fallen(b.hex, 1); this.updatePop(p);
  }
  eliminate(pid) {
    const p = this.players[pid]; if (!p.alive) return;
    p.alive = false; this.ev('elim', pid); if (this.relic && this.relic.own === pid) { this.relic.own = -1; this.relic.hex = this.starts[pid]; }
    for (const s of [...this.squads.values()]) if (s.owner === pid) this.removeSquad(s, false);
    for (const b of [...this.buildings.values()]) if (b.owner === pid) { if (isLair(b.type)) { b.owner = this.wild; b.queue = []; b.rally = -1; b.clear = this.t; continue; } this.buildings.delete(b.id); this.clearSpot(b); }
    p.rakyat = 0; p.idle = 0;
    this.recomputeTerritory();
  }

  // ---------- squads ----------
  spawnSquad(owner, type, n, nearHex, alone = false) {
    const st = this.stats(owner, type);
    const naval = !!st.naval; const m = this.map;
    const maxSq = st.maxSquad || MAX_SQUAD;
    // merge into same-type squad on/next to the building
    const home = this.bigAt(nearHex), F = home ? m.foot(home.type, home.hex) : [], out = F.length ? [...new Set(F.flatMap(h => m.nb(h)))].filter(h => !F.includes(h)).sort((a, b) => m.dist(a, nearHex) - m.dist(b, nearHex)) : [], cand = home ? out : [nearHex, ...m.nb(nearHex)]; // out: the tiles around a big palace
    if (!alone) for (const h of cand) {
      const sid = this.occ[h]; if (!sid) continue; const s = this.squads.get(sid);
      if (s && s.owner === owner && s.type === type && !s.parts && !s.fade && s.count + n <= maxSq && !s.path.length) { s.hp += n * st.hp; s.count += n; return s; }
    }
    let spot = -1;
    const ring = [...out, nearHex, ...m.nb(nearHex), ...m.within(nearHex, 2)];
    for (const h of ring) {
      if (this.occ[h]) continue;
      if (naval ? !m.passWater(h) : !m.passLand(h)) continue;
      const bid = this.bocc[h]; if (bid && this.buildings.get(bid).owner !== owner && !naval) continue;
      spot = h; break;
    }
    if (spot < 0) return null;
    const s = { id: this.nextId++, owner, type, hex: spot, count: n, hp: n * st.hp, path: [], prog: 0, cmd: { k: 'idle' }, form: 'block', wait: 0, repath: 0, cd: 0, target: 0, hitBy: 0, hitT: 0, rsv: -1, in: 0, goal: -1, auto: false };
    this.squads.set(s.id, s); this.occ[spot] = s.id;
    return s;
  }
  // ---------- what a hero gives, spells, the fallen ----------
  bldHp(p, type) { return BUILDINGS[type].hp * AGE_BLD_HP[p.age] * wallHp(p.kingdom, type); }
  // fallen soldiers get up again. s.fell remembers who fell
  revive(s, n) {
    const P = this.partsOf(s); let up = 0; if (!s.fell || s.boss || s.type === 'ghost') return 0;
    for (const t in s.fell) { const st = this.stats(s.owner, t), k = Math.min(n - up, s.fell[t], Math.floor((this.capOf(s) - this.roomIn(s)) / (MIX[t] || 1))); if (k <= 0 || !MIX[t] && t !== s.type) continue; s.fell[t] -= k; up += k; if (!MIX[t]) { s.count += k; s.hp += k * st.hp; continue; } P[t] = P[t] || { n: 0, hp: 0, cd: 0.4 }; P[t].n += k; P[t].hp += k * st.hp; this.setParts(s, P); }
    if (up) this.updatePop(this.players[s.owner]); return up;
  }
  fell(s, t, n) { if (s.fade || PLACE[t] || t === 'hero' || t === 'ghost' || s.boss || !(n > 0)) return; const F = s.fell = s.fell || {}; F[t] = Math.min(12, (F[t] || 0) + n); }
  // the squads of this player around a hex
  mates(pid, hex, r = 1) { return [...this.squads.values()].filter(x => x.owner === pid && !x.in && !x.boss && this.map.dist(x.hex, hex) <= r); }
  foesNear(pid, hex, r = 1) { return [...this.squads.values()].filter(x => !x.in && !x.boss && this.enemies(x.owner, pid) && this.map.dist(x.hex, hex) <= r); }
  // once a second: heroes help the squads beside them, cobras bite, bean soldiers fall apart
  giftSecond() {
    const until = this.t + 1.3, sec = Math.round(this.t);
    for (const s of [...this.squads.values()]) {
      if (s.fade && s.fade <= this.t) { this.removeSquad(s, false); this.ev('beans', s.hex, s.owner); this.updatePop(this.players[s.owner]); continue; } if (s.in || !this.heroIn(s)) continue;
      const h = this.stats(s.owner, 'hero'); if (!(h.guard || h.haste || h.volley || h.mend || h.shipAura)) continue;
      for (const x of this.mates(s.owner, s.hex, h.shipAura ? 3 : 1)) { const near = this.map.dist(x.hex, s.hex) <= 1; if (h.guard) x.aGuard = until; if (h.haste) x.aHaste = until; if (h.volley) x.aVolley = until; if (h.shipAura && x.type === 'ship') x.aShip = until; if (h.mend && near && sec % 5 === 0 && this.revive(x, h.mend)) this.ev('mend', x.hex, x.owner); }
    }
    if (this.zones.length) { this.zones = this.zones.filter(z => z.t > this.t); for (const z of this.zones) for (const x of this.foesNear(z.own, z.hex)) { x.hp -= Math.min(12, 0.6 * this.fullHp(x) / x.count); x.hitT = this.t; this.countMen(x, this.stats(x.owner, x.type), z.own); } }
  }
  // a tent packs up and stands again somewhere else inside the borders
  canShift(p, b, hex) {
    if (!b || b.owner !== p.id || p.kingdom !== 'mongol' || !TENTS.includes(b.type)) return 'no'; if (b.built < 1 || b.queue.length || this.t - (b.hitT || -99) < 5) return 'busy';
    if (!BUILDINGS[b.type].on.includes(this.map.terrain[hex]) || b.hex === hex) return 'Wrong ground'; return this.canBuild(p, b.type, hex, -1, true);
  }
  c_shift(p, c) {
    const b = this.buildings.get(c.b); if (this.canShift(p, b, c.hex) !== true) return; const paid = this.paidFor(b), f = b.hp / b.maxHp, from = b.hex;
    p.idle += b.workers; b.workers = 0; this.removeBuilding(b, false); const n = this.addBuilding(p.id, b.type, c.hex); n.paid = paid; n.built = 0.4; n.hp = n.maxHp * Math.min(f, 0.5); n.self = true; this.ev('shift', p.id, from, c.hex); this.staff(p, c.hex); this.autoAssign(p);
  }
  // ---------- armies of several kinds of soldiers ----------
  // s.parts = { sword: { n, hp, cd }, archer: ... } when there is more than one kind. s.type is the biggest kind, s.count and s.hp are for everybody
  mixOf(s) { return s.parts ? Object.entries(s.parts).map(([t, a]) => [t, a.n]) : [[s.type, s.count]]; }
  partsOf(s) { return s.parts || { [s.type]: { n: s.count, hp: s.hp, cd: s.cd } }; }
  setParts(s, P) {
    const L = Object.keys(MIX).filter(t => P[t] && P[t].n > 0); s.count = L.reduce((a, t) => a + P[t].n, 0); s.hp = L.reduce((a, t) => a + P[t].hp, 0); if (!L.length) { s.parts = null; return; }
    if (!L.includes(s.type) || L.some(t => P[t].n > P[s.type].n)) s.type = L.reduce((a, t) => P[t].n > P[a].n ? t : a); s.parts = L.length > 1 ? Object.fromEntries(L.map(t => [t, P[t]])) : null;
  }
  roomIn(s) { return this.mixOf(s).reduce((a, [t, n]) => a + n * (MIX[t] || 1), 0); }
  capOf(s) { return MIX[s.type] ? MAX_SQUAD : this.stats(s.owner, s.type).maxSquad || MAX_SQUAD; }
  canJoin(a, b) { return a !== b && !a.fade && !b.fade && a.owner === b.owner && !a.home && !b.home && !a.boss && !b.boss && (MIX[a.type] && MIX[b.type] ? true : a.type === b.type && this.capOf(a) > 1); }
  // as many as fit go from one squad into another
  pour(from, into) {
    let free = this.capOf(into) - this.roomIn(into), moved = 0;
    if (!MIX[from.type]) { moved = Math.min(free, from.count); if (moved > 0) { const per = from.hp / from.count; into.count += moved; into.hp += per * moved; from.count -= moved; from.hp -= per * moved; } return Math.max(0, moved); }
    const A = this.partsOf(from), B = this.partsOf(into);
    for (const t in A) { const k = Math.min(A[t].n, Math.floor(free / MIX[t])); if (k <= 0) continue; const h = A[t].hp / A[t].n * k; B[t] = B[t] || { n: 0, hp: 0, cd: 0.4 }; B[t].n += k; B[t].hp += h; A[t].n -= k; A[t].hp -= h; free -= k * MIX[t]; moved += k; }
    this.setParts(into, B); this.setParts(from, A); return moved;
  }
  fullHp(s) { return this.mixOf(s).reduce((a, [t, n]) => a + n * this.stats(s.owner, t).hp, 0); }
  speedOf(s) { return Math.min(...this.mixOf(s).map(([t]) => { const N = this.nfx(s, t); return this.stats(s.owner, t).speed * (N ? N.spd : 1); })) * (s.snow > this.t ? 0.5 : 1) * (s.aHaste > this.t ? 1.25 : 1); }
  ground(s, i) { const t = this.map.terrain[i]; return this.players[s.owner].kingdom === 'daiviet' && trees(t) ? 1 : TERRAIN[t].cost; } // Dai Viet walks through trees at full speed // everybody waits for the slowest
  reach(s, t) { const st = this.stats(s.owner, t); let r = reachOf(st, t, this.players[s.owner].age); if (st.forestRange && (this.map.terrain[s.hex] === 'forest' || this.map.terrain[s.hex] === 'jungle')) r += st.forestRange; return r; }
  farOf(s) { return Math.max(...this.mixOf(s).map(([t]) => this.reach(s, t))); }
  // who gets hit: men in front cover the archers and cannons behind them
  aimed(s) { const L = Object.entries(s.parts), front = L.some(([t]) => !rear(t)); return L.map(([t, a]) => [t, t === 'hero' ? (a.hp > 0 ? this.stats(s.owner, t).hp * LEAD.hit * (this.relic && this.relic.own === s.owner ? RELIC_FX.def : 1) : 0) : a.hp * (front && rear(t) ? TEAM.back : 1)]); }
  heroIn(s) { return s.type === 'hero' || !!(s.parts && s.parts.hero); }
  heroFall(s, left) { this.ev('herodie', s.owner, s.hex, left ? 1 : 0); if (left) s.sad = this.t + LEAD.time; if (this.relic && this.relic.own === s.owner) { this.relic.own = -1; this.relic.hex = s.hex; this.ev('relicdrop', s.owner, s.hex); } }
  team(s) { if (!s.parts) return false; let f = 0, b = 0; for (const [t, n] of this.mixOf(s)) !rear(t) ? f += n * MIX[t] : b += n * MIX[t]; return f >= TEAM.need && b >= TEAM.need; }
  counter(cls, x) { if (!x.parts) return counterMult(cls, this.stats(x.owner, x.type).cls); let a = 0, b = 0; for (const [t, w] of this.aimed(x)) { a += w * counterMult(cls, UNITS[t].cls); b += w; } return b ? a / b : 1; }
  removeSquad(s, killed = true) {
    if (s.type === 'boat') { const on = this.cargo(s); for (const x of on) this.removeSquad(x, false); if (on.length && killed) this.ev('sunk', s.owner, s.hex, on.length); }
    this.squads.delete(s.id); for (const h of [s.hex, s.rsv]) if (h >= 0 && this.occ[h] === s.id) this.occ[h] = 0;
    if (killed) this.ev('sdie', s.hex, s.type, s.owner, s.id);
    if (killed && this.heroIn(s)) this.heroFall(s, false);
  }
  passFor(s) {
    const m = this.map; const naval = !!this.stats(s.owner, s.type).naval, climb = UNITS[s.type].climb && !s.parts;
    return (i, from) => {
      if (from !== undefined && (this.enemyWall(s, from, i) || !naval && !climb && !m.step(from, i))) return false;
      if (naval ? !m.passWater(i) : !m.passLand(i)) return false;
      const bid = this.bocc[i];
      if (bid) { const b = this.buildings.get(bid); if (b && this.enemies(b.owner, s.owner)) return false; }
      return true;
    };
  }
  wallBetween(a, b) { if (!this.wallAt.size) return null; const id = this.wallAt.get(this.map.edge(a, b)); return id ? this.buildings.get(id) : null; }
  enemyWall(s, a, b) { if (s.type === 'ghost' || UNITS[s.type].over && this.mixOf(s).every(([t]) => UNITS[t].over)) return null; /* ghosts walk through walls, some creatures fly over */ const w = this.wallBetween(a, b); return w && this.enemies(w.owner, s.owner) ? w : null; }
  // steps from a squad to a building; a wall is reached from both of its sides
  bigAt(h) { const b = this.bocc[h] && this.buildings.get(this.bocc[h]); return b && BIG.has(b.type) ? b : null; }
  distB(s, b) { const m = this.map; return b.n === undefined ? m.distF(b.type, b.hex, s.hex) : Math.min(m.dist(s.hex, b.hex), m.dist(s.hex, b.n)) + 1; }
  // the enemy wall or building beside this squad that stands most in the way to a hex
  wallNear(s, to) { let best = null, bd = 1e9; for (const j of this.map.nb(s.hex)) { let w = this.enemyWall(s, s.hex, j); if (!w && this.bocc[j]) { const x = this.buildings.get(this.bocc[j]); if (x && this.enemies(x.owner, s.owner) && !isLair(x.type)) w = x; } if (w) { const d = this.map.dist(j, to); if (d < bd) { bd = d; best = w; } } } return best; }
  // own walls can be crossed, but it is slow: troops look for a gate first
  costFor(s) { const m = this.map, foe = s.cmd.k === 'attack' ? 1.5 : 5; return (i, from) => { const w = from !== undefined && this.wallBetween(from, i); return this.ground(s, i) + (this.occ[i] && this.occ[i] !== s.id ? (this.foeOn(s, i) ? foe : 0.3) : 0) + (w && w.type !== 'pintu' ? 6 : 0); }; }
  foeOn(s, h) { const id = this.occ[h], o = id && id !== s.id ? this.squads.get(id) : null; return o && this.enemies(o.owner, s.owner) ? o : null; }
  // Friends walk through each other. Only one squad can stay on a hex, so a squad that stops on a taken hex goes to a free one beside it.
  hold(s) { if (!this.occ[s.hex]) this.occ[s.hex] = s.id; return this.occ[s.hex] === s.id; }
  freeNear(s, h, th = -1) {
    const m = this.map, pass = this.passFor(s), r = this.rangeOf(s); let best = -1, bs = 1e9;
    for (const i of m.within(h, 4)) {
      if (this.occ[i] && this.occ[i] !== s.id || !pass(i)) continue;
      const w = m.dist(h, i) === 1 && this.wallBetween(h, i), sc = (this.bigAt(i) ? 6 : 0) + m.dist(h, i) + m.dist(s.hex, i) * 0.1 + (m.high(i) !== m.high(h) ? 4 : 0) + (w ? 3 : 0) + (th >= 0 ? Math.max(0, m.dist(i, th) - r) * 3 : 0);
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
  // An army that is hit stops what it does and fights back. When the attacker is gone it goes on with its order.
  hitBack(s, st) {
    if (s.prog > 0) return; const m = this.map, k = s.cmd.k, since = this.t - Math.max(s.hitT || -99, s.hitS || -99);
    if (k === 'idle') { s.firm = 0; if (s.then && since > 1.5 && (!s.fight || s.then.k === 'attack')) { const c = s.then; s.then = null; if (c.k === 'attack') { const o = c.sid ? this.squads.get(c.sid) : this.buildings.get(c.bid); if (o && !o.in && this.enemies(o.owner, s.owner)) { s.cmd = { ...c }; s.repath = 0; } } else if (c.k !== 'merge' || this.squads.has(c.into)) this.setMove(s, c.hex, c.k, c.k === 'merge' ? { into: c.into } : {}); return; } }
    if (!(since < 4) || s.firm || s.cmd.re || s.auto || s.home || s.calm > this.t || !(st.atk > 0) || st.cls === 'siege' || st.cls === 'shaman' || s.type === 'scout' || s.type === 'ghost' || k !== 'idle' && k !== 'move' && k !== 'merge' && k !== 'attack') return;
    if (s.fight && k === 'idle' || st.rideShoot && !s.parts && k === 'move') return; // it fights already, riders with bows shoot back while they ride
    if (k === 'attack' && s.cmd.sid) { const o = this.squads.get(s.cmd.sid); if (s.cmd.sid === s.foeId || o && m.dist(o.hex, s.hex) <= this.rangeOf(s)) return; }
    let x = s.foeId && this.t - s.hitS < 4 ? this.squads.get(s.foeId) : null, b = null; const by = m.comp[s.hex];
    if (x && (x.in || !this.enemies(x.owner, s.owner) || this.hiddenTo(x, s.owner) || m.dist(x.hex, s.hex) > 7 || m.comp[x.hex] !== by && m.dist(x.hex, s.hex) > this.rangeOf(s))) x = null;
    if (!x && k !== 'attack' && s.hitB && this.t - s.hitBT < 4) { b = this.buildings.get(s.hitB); if (b && (!this.enemies(b.owner, s.owner) || isLair(b.type) || this.distB(s, b) > 5 || m.comp[b.hex] !== by && this.distB(s, b) > this.rangeOf(s))) b = null; } // a tower or palace that shoots
    if (!x && !b) return; if (k !== 'idle') { s.then = { ...s.cmd }; this.ev('hitback', s.owner, s.hex, s.id); } s.cmd = { k: 'attack', re: 1, leash: s.hex, ...(x ? { sid: x.id } : { bid: b.id }) }; s.path = []; s.repath = 0;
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
    // a new order of the player goes first: the army forgets the old one, and an army already under attack obeys and does not turn back to fight
    if (c.type === 'order' || c.type === 'retreat' || c.type === 'stop' || c.type === 'merge' || c.type === 'split') for (const s of this.mySquads(p, [].concat(c.sq || []), true)) { s.then = null; s.firm = c.type === 'order' && this.t - Math.max(s.hitT || -99, s.hitS || -99) < 4 ? 1 : 0; }
    try { this['c_' + c.type] && this['c_' + c.type](p, c); } catch (e) { console.warn('cmd error', c, e); }
  }
  mySquads(p, ids, boarded = false) { return (ids || []).map(id => this.squads.get(id)).filter(s => s && s.owner === p.id && (boarded || !s.in)); }
  // ---------- transport boats ----------
  // Squads in a boat stay in the list (s.in = boat id) but stand on no hex, so nothing can see or hit them.
  cargo(b) { const out = []; for (const s of this.squads.values()) if (s.in === b.id) out.push(s); return out; }
  // where a squad and a boat can meet: water w beside land c
  meet(b, s, to = s.hex) {
    const m = this.map, wc = m.comp[b.hex], lc = m.comp[to]; let best = null, bd = 1e9;
    for (let w = 0; w < m.n; w++) if (m.comp[w] === wc) for (const c of m.nb(w)) { if (m.comp[c] !== lc) continue; const bb = this.bocc[c] && this.buildings.get(this.bocc[c]); if (bb && this.enemies(bb.owner, b.owner)) continue; const d = m.dist(c, to) + m.dist(w, b.hex) * (to === s.hex ? 0.6 : 0.12); if (d < bd) { bd = d; best = { w, c }; } }
    return best;
  }
  // squads walk to the shore, a boat fetches them and brings them to hex (-1: just get in and wait)
  embark(p, list, hex, bid = 0, only = null) {
    const m = this.map; list = list.slice(); let took = 0;
    while (list.length) {
      const s = list[0]; let boat = null, spot = null, bd = 1e9;
      for (const b of only ? [only] : this.squads.values()) {
        if (b.owner !== p.id || b.type !== 'boat') continue; const f = b.ferry; if (f && !(f.st === 'load' && f.hex === hex) && !only) continue; const on = this.cargo(b).length; if (on + (f ? f.wait.size : 0) >= boatCap(p.kingdom) || !only && on && !f) continue;
        const q = f && f.st === 'load' && m.comp[f.c] === m.comp[s.hex] ? f : this.meet(b, s); if (!q || hex >= 0 && !this.meet(b, s, hex)) continue; const d = m.dist(b.hex, q.w) + m.dist(s.hex, q.c); if (d < bd) { bd = d; boat = b; spot = q; }
      }
      if (!boat) break; let f = boat.ferry; if (!f || f.st !== 'load') { f = boat.ferry = { st: 'load', hex, b: bid, w: spot.w, c: spot.c, wait: new Set(), t: this.t }; this.setMove(boat, spot.w, 'ferry'); }
      let room = boatCap(p.kingdom) - this.cargo(boat).length - f.wait.size; for (const x of list.splice(0, room)) { took++; f.wait.add(x.id); x.cmd = { k: 'board', boat: boat.id }; x.repath = 0; x.path = x.prog > 0 ? x.path.slice(0, 1) : []; }
    }
    if (list.length) { this.ev('noboat', p.id, took); for (const s of list) if (hex >= 0 && s.cmd.k !== 'idle') { s.cmd = { k: 'idle' }; s.path = s.prog > 0 ? s.path.slice(0, 1) : []; } }
  }
  land(b, hex, bid = 0) { // sail to the shore nearest to hex and let everybody out
    const q = this.meet(b, b, hex); if (!q) { this.ev('noboat', b.owner, 0); b.ferry = null; return; }
    b.ferry = { st: 'sail', hex, b: bid, w: q.w, c: q.c, wait: new Set(), t: this.t, tries: 0 }; this.setMove(b, q.w, 'ferry');
  }
  stepBoat(b, dt) {
    const m = this.map, f = b.ferry, still = !b.path.length && b.prog === 0; if (still && b.cmd.k === 'ferry') b.cmd = { k: 'idle' };
    if (f.st === 'load') {
      for (const id of [...f.wait]) { const s = this.squads.get(id); if (!s || s.cmd.k !== 'board' || s.cmd.boat !== b.id) f.wait.delete(id); }
      const n = this.cargo(b).length; if (still && f.wait.size && m.dist(b.hex, f.w) > 1 && this.tick % 20 === 0) this.setMove(b, f.w, 'ferry');
      if (!f.wait.size || n && this.t - f.t > 60) { if (n && f.hex >= 0) this.land(b, f.hex, f.b); else b.ferry = null; }
      return;
    }
    if (!still || this.tick % 5) return; const lc = m.comp[f.c], on = this.cargo(b);
    if (m.dist(b.hex, f.w) > 2 && f.tries++ < 8) { this.setMove(b, f.w, 'ferry'); return; }
    const spots = m.within(b.hex, 3).filter(i => m.comp[i] === lc && !this.occ[i] && !(this.bocc[i] && this.enemies(this.buildings.get(this.bocc[i]).owner, b.owner))).sort((x, y) => m.dist(x, b.hex) - m.dist(y, b.hex)), out = [];
    for (const s of on) { const h = spots.shift(); if (h === undefined) break; s.in = 0; s.hex = h; s.rsv = -1; this.occ[h] = s.id; s.cmd = { k: 'idle' }; s.path = []; s.prog = 0; if (this.players[b.owner].kingdom === 'chola') s.shore = this.t + 15; out.push(s); }
    const p = this.players[b.owner], army = out.filter(s => !(s.goal >= 0)); for (const s of out) if (s.goal >= 0) this.settle(s, s.goal);
    if (out.length) this.ev('landed', b.owner, b.hex); if (army.length && f.hex !== f.c) this.c_order(p, { sq: army.map(s => s.id), hex: f.hex, b: f.b, auto: true });
    if (on.length === out.length || f.tries++ > 30) b.ferry = null;
  }
  // ---------- new towns: a wagon drives to the place and unpacks ----------
  canSettle(p, hex) {
    const m = this.map; if (hex < 0 || hex >= m.n) return 'no'; const o = this.hexOwner[hex]; if (o >= 0 && o !== p.id) return 'This land belongs to somebody';
    if (this.bocc[hex]) return 'Hex already has a building'; if (m.sloped(hex)) return 'This is the ramp up the hill'; if (!BUILDINGS.kota.on.includes(m.terrain[hex]) || m.deposit[hex]) return 'Wrong ground';
    const sid = this.occ[hex], s = sid && this.squads.get(sid); if (s && this.enemies(s.owner, p.id)) return 'Enemy on this hex';
    for (const k in m.sites) if (m.dist(m.sites[k], hex) < 4) return 'Too close to a boss';
    for (const b of this.buildings.values()) if (BUILDINGS[b.type].city && m.distF(b.type, b.hex, hex) < 4) return 'Too close to a town';
    return true;
  }
  settle(s, hex) { const m = this.map; s.goal = hex; s.tries = 0; if (m.comp[s.hex] !== m.comp[hex]) { this.embark(this.players[s.owner], [s], hex); return; } this.setMove(s, hex, 'settle'); }
  unpack(s, hex) { const b = this.addBuilding(s.owner, 'kota', hex); b.self = true; if (s.paid) b.paid = s.paid; this.removeSquad(s, false); this.ev('place', hex, 'kota', s.owner); this.updatePop(this.players[s.owner]); }
  c_unpack(p, c) { const s = this.mySquads(p, c.sq).find(x => x.type === 'wagon'); if (!s) return; if (this.canSettle(p, s.hex) === true) this.unpack(s, s.hex); else this.ev('nosettle', p.id, s.hex); }
  c_unload(p, c) { for (const b of this.mySquads(p, c.sq)) if (b.type === 'boat' && this.cargo(b).length) { const m = this.map; let best = -1, bd = 1e9; for (let i = 0; i < m.n; i++) if (m.passLand(i) && m.nb(i).some(j => m.comp[j] === m.comp[b.hex])) { const d = m.dist(i, b.hex); if (d < bd) { bd = d; best = i; } } if (best >= 0) this.land(b, best); } }
  // the flag of a training building: new soldiers go there
  c_rally(p, c) { const b = this.buildings.get(c.b); if (!b || b.owner !== p.id || !TRAINS[b.type]) return; b.rally = c.hex >= 0 && c.hex < this.map.n && this.map.comp[c.hex] >= 0 ? c.hex : -1; }
  c_auto(p, c) { for (const s of this.mySquads(p, c.sq)) if (s.type === 'scout') { s.auto = !!c.on; if (!s.auto) { s.cmd = { k: 'idle' }; s.path = s.prog > 0 ? s.path.slice(0, 1) : []; } } }
  // a scout on its own looks for land nobody of ours has seen yet
  explore(s) {
    const m = this.map, seen = this.players[s.owner].seen, lc = m.comp[s.hex], mates = [...this.squads.values()].filter(o => o !== s && o.owner === s.owner && o.type === 'scout' && !o.in).map(o => o.look >= 0 ? o.look : o.hex); let best = -1, bs = 1e9;
    for (let i = 0; i < m.n; i++) { if (seen[i] || m.comp[i] !== lc || this.bocc[i]) continue; let sc = m.dist(s.hex, i) + ((i * 37 + s.id) % 11) * 0.25; for (const o of mates) sc += Math.max(0, 7 - m.dist(o, i)) * 1.5; if (sc < bs) { bs = sc; best = i; } }
    if (best < 0) for (let k = 0; k < 12 && best < 0; k++) { const i = Math.floor(Math.random() * m.n); if (m.comp[i] === lc && !this.bocc[i] && !this.occ[i]) best = i; }
    if (best >= 0) { this.setMove(s, best); s.look = seen[best] ? -1 : best; }
  }
  c_order(p, c) { // smart order: move / attack / merge depending on what is at the hex
    let sq = this.mySquads(p, c.sq, true), h = c.hex; const m = this.map, mark = c.sid && this.squads.get(c.sid); if (mark && !mark.in && this.enemies(mark.owner, p.id) && this.occ[mark.hex] === mark.id && m.dist(mark.hex, h) <= 3) h = mark.hex; // it walked on while the order was on its way
     if (!sq.length || !(h >= 0 && h < m.n)) return;
    const own = this.occ[h] && this.squads.get(this.occ[h]), toBoat = own && own.owner === p.id && own.type === 'boat' ? own : null;
    // soldiers inside a boat: the boat gets the order
    const set = new Set(); for (const s of sq) { const b = s.in ? this.squads.get(s.in) : s; if (b) { set.add(b); if (!c.auto) b.auto = false; } } sq = [...set];
    const boats = sq.filter(s => s.type === 'boat' && s !== toBoat); let foot = sq.filter(s => !this.stats(p.id, s.type).naval);
    if (toBoat && foot.length) { this.embark(p, foot, -1, 0, toBoat); return; }
    for (const s of foot) if (!toBoat) s.goal = -1;
    if (m.passLand(h)) { // the way is over water: boats carry them
      for (const b of boats) this.land(b, h, c.b || 0); const over = foot.filter(s => m.comp[s.hex] !== m.comp[h] && !(s.type !== 'wagon' && this.occ[h] && m.dist(s.hex, h) <= this.rangeOf(s)));
      if (over.length) this.embark(p, over, h, c.b || 0); sq = sq.filter(s => !boats.includes(s) && !over.includes(s)); if (!sq.length) return;
    } else if (Object.values(m.sites).includes(h)) { // a boss over the water: land beside it
      const foot2 = c => m.nb(h).filter(j => m.comp[j] === c), G = m.nb(h).filter(j => m.passLand(j)); if (G.length) { for (const b of boats) if (this.cargo(b).length) this.land(b, G[0]); const over = foot.filter(s => !foot2(m.comp[s.hex]).length && m.dist(s.hex, h) > this.rangeOf(s)); if (over.length) this.embark(p, over, G[0]); sq = sq.filter(s => !boats.includes(s) && !over.includes(s)); if (!sq.length) return; }
    } else for (const b of boats) b.ferry = null;
    const tsid = this.occ[h]; const ts = tsid && this.squads.get(tsid);
    const tbid = c.b || this.bocc[h]; let tb = tbid && this.buildings.get(tbid); if (tb && isLair(tb.type)) tb = null; // a wild place is taken by standing beside it
    sq = sq.filter(s => { if (s.type === 'ghost' && tb && this.enemies(tb.owner, p.id) || this.stats(p.id, s.type).atk > 0 || !(ts && this.enemies(ts.owner, p.id) || tb && this.enemies(tb.owner, p.id))) return true; this.setMove(s, h); return false; }); if (!sq.length) return; // boats and wagons do not fight
    if (tb && this.enemies(tb.owner, p.id)) { for (const s of sq) if (s.type === 'ghost') { s.cmd = { k: 'loot', bid: tb.id }; s.work = 0; s.path = s.prog > 0 ? s.path.slice(0, 1) : []; s.repath = 0; } sq = sq.filter(s => s.cmd.k !== 'loot'); if (!sq.length) return; }
    if (ts && this.enemies(ts.owner, p.id)) { for (const s of sq) { s.cmd = { k: 'attack', sid: ts.id }; s.path = s.prog > 0 ? s.path.slice(0, 1) : []; s.repath = 0; } return; }
    if (tb && this.enemies(tb.owner, p.id)) { for (const s of sq) { s.cmd = { k: 'attack', bid: tb.id }; if (c.v && this.folk(tb)) s.cmd.v = 1; s.path = s.prog > 0 ? s.path.slice(0, 1) : []; s.repath = 0; } return; }
    if (ts && ts.owner === p.id && sq.length === 1 && this.canJoin(sq[0], ts)) { this.setMove(sq[0], h, 'merge', { into: ts.id }); return; }
    // group move: spread over free hexes around target
    if (sq.length === 1) { const g = this.bigAt(h) ? this.freeNear(sq[0], h) : h; this.setMove(sq[0], g >= 0 ? g : h); return; } // nobody camps in the palace
    const spots = []; const seen = new Set();
    let ring = [h];
    while (spots.length < sq.length && ring.length) {
      const next = [];
      for (const i of ring) {
        if (seen.has(i)) continue; seen.add(i);
        const ok = m.comp[i] === m.comp[sq[0].hex] && !this.bigAt(i);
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
      for (const b of this.buildings.values()) if (b.owner === p.id && BUILDINGS[b.type].city) { const d = this.map.distF(b.type, b.hex, s.hex); if (d < bd) { bd = d; best = b.hex; } }
      if (best >= 0) {
        // stand next to the town
        const spots = [best, ...this.map.nb(best)].filter(i => (!this.occ[i] || this.occ[i] === s.id) && !this.bigAt(i));
        this.setMove(s, spots[0] !== undefined ? spots[0] : best, 'retreat');
      }
    }
  }
  c_split(p, c) {
    const s = this.mySquads(p, [c.sq])[0]; if (!s) return;
    let n = Math.floor(c.n), G = null;
    if (s.parts) { // who goes: { sword: 5, archer: 10 }, or the same share of everybody
      G = {}; let left = n; for (const [t, k] of this.mixOf(s)) { G[t] = c.mix ? Math.max(0, Math.min(k, Math.floor(+c.mix[t] || 0))) : Math.min(left, Math.round(k * n / s.count)); left -= G[t]; } n = Object.values(G).reduce((a, k) => a + k, 0);
    }
    if (!(n >= 1) || n >= s.count) return;
    const m = this.map; const pass = this.passFor(s);
    let spot = -1;
    if (c.hex !== undefined && m.nb(s.hex).includes(c.hex) && !this.occ[c.hex] && pass(c.hex, s.hex)) spot = c.hex;
    if (spot < 0) for (const j of m.nb(s.hex)) if (!this.occ[j] && pass(j, s.hex)) { spot = j; break; }
    if (spot < 0) return;
    const hpPer = s.hp / s.count;
    if (!G) { s.count -= n; s.hp -= hpPer * n; }
    const ns = { ...s, parts: null, id: this.nextId++, hex: spot, count: n, hp: hpPer * n, path: [], prog: 0, cmd: { k: 'idle' }, wait: 0, rsv: -1, goal: -1, then: null, firm: 0 };
    if (G) { const A = s.parts, B = {}; for (const t in G) if (G[t]) { const h = A[t].hp / A[t].n * G[t]; B[t] = { n: G[t], hp: h, cd: 0.4 }; A[t].n -= G[t]; A[t].hp -= h; } this.setParts(ns, B); this.setParts(s, A); }
    this.squads.set(ns.id, ns); this.occ[spot] = ns.id;
    this.ev('split', ns.id, s.id, p.id);
    if (c.hex !== undefined && c.hex !== spot && pass(c.hex)) this.setMove(ns, c.hex);
  }
  c_merge(p, c) { // the selected squads become as few armies as possible
    const sq = this.mySquads(p, c.sq); if (sq.length < 2) return;
    const bins = []; sq.sort((a, b) => this.roomIn(b) - this.roomIn(a));
    for (const s of sq) { const r = this.roomIn(s), b = bins.find(b => this.canJoin(s, b.s) && b.r + r <= this.capOf(b.s) && this.map.comp[s.hex] === this.map.comp[b.s.hex]); if (b) { b.r += r; this.setMove(s, b.s.hex, 'merge', { into: b.s.id }); } else bins.push({ s, r }); }
  }
  c_build(p, c) {
    const why = this.canBuild(p, c.b, c.hex, c.n); if (why !== true) return;
    if (c.b === 'kota') { // the wagon leaves from the nearest town
      let from = null, bd = 1e9; for (const b of this.buildings.values()) if (b.owner === p.id && BUILDINGS[b.type].city && b.built >= 1) { const d = this.map.dist(b.hex, c.hex) + (this.map.comp[b.hex] === this.map.comp[c.hex] ? 0 : 30); if (d < bd) { bd = d; from = b; } }
      const cost = this.buildCost(p, 'kota'), s = from && this.spawnSquad(p.id, 'wagon', 1, from.hex); if (!s) return; pay(p.res, cost); s.paid = cost; this.ev('wagon', p.id, s.id, c.hex); this.settle(s, c.hex); this.updatePop(p); return;
    }
    const cost = this.buildCost(p, c.b); pay(p.res, cost);
    const b = this.addBuilding(p.id, c.b, c.hex, false, c.n); b.paid = cost; if (c.n === undefined && mustClear(c.b, this.map.terrain[c.hex])) b.cut = CLEAR.time; this.staff(p); // free villagers walk there first
    this.ev('place', c.hex, c.b, p.id);
  }
  walkTime(pid, hex, from = -1) { if (from >= 0) return Math.max(0.5, Math.min(8, this.map.dist(from, hex) * 1.4)); let d = 9; for (const b of this.buildings.values()) if (b.owner === pid && BUILDINGS[b.type].city && b.built >= 1) d = Math.min(d, this.map.dist(b.hex, hex)); return Math.max(1.5, Math.min(8, d * 1.7)); }
  // pay for the missing health, then villagers walk over and mend it. They stop while it is being hit.
  c_repair(p, c) {
    for (const b of c.all ? [...this.buildings.values()] : [this.buildings.get(c.b)]) {
      if (!b || b.owner !== p.id || b.built < 1 || b.rep > 0) continue; const pct = Math.round(100 * b.hp / b.maxHp); if (pct >= 100) continue;
      const cost = repairCostFor(p.kingdom, b.type, pct); if (!canPay(p.res, cost)) continue;
      pay(p.res, cost); b.rep = b.maxHp - b.hp;
    } this.staff(p);
  }
  buildCost(p, type) { return buildCostFor(p.kingdom, type, this.countB(p.id, type)); }
  countB(pid, type) { let n = 0; if (type === 'kota') for (const s of this.squads.values()) if (s.owner === pid && s.type === 'wagon') n++; for (const b of this.buildings.values()) if (b.owner === pid && b.type === type) n++; return n; }
  hasBuilt(pid, type) { for (const b of this.buildings.values()) if (b.owner === pid && b.type === type && b.built >= 1) return true; return false; }
  reqOk(p, def) {
    if (def.req) for (const k in def.req) if (p.research[k] < def.req[k]) return false;
    if (def.minAge && p.age < def.minAge) return false;
    return true;
  }
  canBuild(p, type, hex, side = -1, free = false) {
    const def = BUILDINGS[type]; const m = this.map;
    if (!def || def.start || def.from) return 'no';
    if (hex < 0 || hex >= m.n) return 'no';
    if (!this.reqOk(p, def)) return 'Needs research';
    if (def.max && this.countB(p.id, type) >= def.max) return 'Only ' + def.max + ' allowed';
    if (type === 'kota') { const w = this.canSettle(p, hex); if (w !== true) return w; if (this.countB(p.id, 'kota') >= p.research.civic) return 'Research Pentadbiran for more towns'; return canPay(p.res, this.buildCost(p, type)) ? true : 'Not enough resources'; }
    if (this.hexOwner[hex] !== p.id) return 'Must be inside your borders';
    if (def.wall) {
      if (!m.nb(hex).includes(side) || m.isWater(side)) return 'no';
      if (this.wallAt.has(m.edge(hex, side))) return 'There is a wall here already';
      if (!def.on.includes(m.terrain[hex])) return 'Wrong ground';
      return canPay(p.res, this.buildCost(p, type)) ? true : 'Not enough resources';
    }
    if (BIG.has(type)) { const F = m.foot(type, hex); if (F.length < 4 || F.some(h => this.hexOwner[h] !== p.id || this.bocc[h] || m.sloped(h) || m.deposit[h] || !def.on.includes(m.terrain[h]) || m.high(h) !== m.high(hex) || this.occ[h] && this.squads.get(this.occ[h]) && this.enemies(this.squads.get(this.occ[h]).owner, p.id))) return 'Needs 4 free flat tiles'; }
    if (this.bocc[hex]) return 'Hex already has a building';
    if (m.sloped(hex)) return 'This is the ramp up the hill';
    const sid = this.occ[hex]; if (sid) { const s = this.squads.get(sid); if (s && this.enemies(s.owner, p.id)) return 'Enemy on this hex'; }
    if (m.high(hex) && m.deposit[hex] && !def.deposit) return 'Only a mine goes here';
    if (!def.on.includes(m.terrain[hex]) && !mustClear(type, m.terrain[hex])) return 'Wrong ground (' + def.on.join(', ') + ')';
    if (def.deposit && m.deposit[hex] !== def.deposit) return 'Needs ' + def.deposit + ' hills';
    if (def.coast && !m.coastal(hex)) return 'Must be next to water';
    if (def.land) { if (this.countB(p.id, type) >= posMax(p.age)) return 'Next age for more'; if (nearBoss(m, hex)) return 'Too close to a boss'; if (landGain(m, this.hexOwner, hex) < POS_GAIN) return 'Too little new land'; }
    if (!free && !canPay(p.res, this.buildCost(p, type))) return 'Not enough resources';
    return true;
  }
  // a finished wall becomes a gate (costs gold), or a gate goes back to a wall (free)
  c_gate(p, c) {
    const b = this.buildings.get(c.b); if (!b || b.owner !== p.id || b.built < 1) return;
    const to = b.type === 'kubu' ? 'pintu' : b.type === 'pintu' ? 'kubu' : null; if (!to || (c.to && c.to !== to)) return;
    if (to === 'pintu') { const cost = this.buildCost(p, 'pintu'); if (!canPay(p.res, cost)) return; pay(p.res, cost); b.paid = { ...this.paidFor(b) }; for (const k in cost) b.paid[k] = (b.paid[k] || 0) + cost[k]; }
    const f = b.hp / b.maxHp; b.type = to; b.maxHp = this.bldHp(p, to); b.hp = f * b.maxHp;
    this.ev('built', b.hex, to, p.id);
  }
  paidFor(b) { return b.paid || usualPaid(this.players[b.owner].kingdom, b.type); }
  // still being built: the full price comes back. Finished: half.
  c_demolish(p, c) { const b = this.buildings.get(c.b); if (b && b.owner === p.id && b.type !== 'istana' && !isLair(b.type)) { refund(p.res, refundFor(this.paidFor(b), b.built >= 1)); p.idle += b.workers; b.workers = 0; this.removeBuilding(b, false); this.staff(p, b.hex); this.autoAssign(p); this.ev('bdie', b.hex, b.type, b.owner, 1); } }
  c_train(p, c) {
    const b = this.buildings.get(c.b); if (!b || b.owner !== p.id || b.built < 1) return;
    if (!(TRAINS[b.type] || []).includes(c.u)) return;
    const why = this.canTrain(p, b, c.u, c.n); if (why !== true) return;
    const n = c.u === 'rakyat' ? Math.min(c.n, 5) : c.n;
    pay(p.res, this.queueCost(p.id, c.u), n);
    const total = (c.u === 'rakyat' ? RAKYAT.time : this.unitTime(p, c.u)) * n;
    if (this.joins(p, b, c.u, n)) { const q = b.queue[b.queue.length - 1]; q.n += n; q.total += total; } else b.queue.push({ u: c.u, n, t: 0, total });
    this.updatePop(p);
  }
  unitTime(p, u) { return unitTimeFor(p.kingdom, u); }
  joins(p, b, u, n) { const q = b.queue[b.queue.length - 1]; return !!q && joinsQueue(p.kingdom, b.queue.length, q.u, q.n, u, n); }
  haveMen(p, u) { let n = 0; for (const s of this.squads.values()) if (s.owner === p.id) for (const [t, k] of this.mixOf(s)) if (t === u) n += k; for (const x of this.buildings.values()) if (x.owner === p.id) for (const q of x.queue) if (q.u === u) n += q.n; return n; }
  canTrain(p, b, u, n) {
    if (b.queue.length >= 5 && !this.joins(p, b, u, n)) return 'Queue full';
    if (u !== 'rakyat') {
      const st = this.stats(p.id, u);
      if (u === 'hero' && p.research.mil < 2) return 'Needs Ketenteraan 2';
      if (u === 'mecha' && (p.age < 3 || p.research.mil < 3)) return 'Needs Sun Age + Ketenteraan 3';
      if (u === 'siege' && p.research.mil < 2) return 'Needs Ketenteraan 2';
      if (st.minAge && p.age < st.minAge) return 'Needs next age';
      if (st.max) {
        let have = 0; for (const s of this.squads.values()) if (s.owner === p.id && this.mixOf(s).some(x => x[0] === u)) have++;
        for (const x of this.buildings.values()) if (x.owner === p.id) for (const q of x.queue) if (q.u === u) have++;
        if (have >= st.max) return 'Only ' + st.max + ' at a time';
        if (n > 1) return 'One at a time';
      }
      if (n > (st.maxSquad || MAX_SQUAD)) return 'Too many';
      if (PLACE[u] && this.haveMen(p, u) + n > creatureMax(u, this.countB(p.id, b.type), this.crea)) return 'Take another place like this for more';
    }
    const popPer = u === 'rakyat' ? 1 : (this.stats(p.id, u).pop ?? 1);
    if (p.pop + popPer * n > p.cap) return 'Need more houses (population)';
    if (!canPay(p.res, this.queueCost(p.id, u), n)) return 'Not enough resources';
    return true;
  }
  c_cancel(p, c) {
    const b = this.buildings.get(c.b); if (!b || b.owner !== p.id) return;
    const k = c.u ? b.queue.map(q => q.u).lastIndexOf(c.u) : c.k, q = b.queue[k]; if (!q) return; // c.u: the newest order of this kind
    b.queue.splice(k, 1); refund(p.res, this.queueCost(p.id, q.u), q.n); this.updatePop(p);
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
    p.researching = { id: c.id, t: 0, total: researchTime(lv, p.kingdom) * (1 - 0.15 * p.research.sci) };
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

  // ---------- shaman and ghosts ----------
  shamanOf(pid) { for (const s of this.squads.values()) if (s.owner === pid && s.type === 'shaman' && !s.in) return s; return null; }
  // 0 = free, 1 = town, 2 = ward post
  shieldAt(hex, pid) { let r = 0; for (const b of this.buildings.values()) { const k = shieldOf(b.type); if (k && b.built >= 1 && this.enemies(b.owner, pid) && this.map.distF(b.type, b.hex, hex) <= k) r = Math.max(r, b.type === 'tiang' ? 2 : 1); } return r; }
  // soldiers who fall near a shaman give Semangat
  fallen(hex, n) { for (const s of this.squads.values()) if (s.type === 'shaman' && !s.in && this.map.dist(s.hex, hex) <= SEM.near) { const p = this.players[s.owner]; p.sem = Math.min(SEM.max, p.sem + n * SEM.fallen); } }
  c_power(p, c) {
    const M = MAGIC[p.kingdom], sh = this.shamanOf(p.id), x = this.squads.get(this.occ[c.hex]); if (!M || !sh || sh.ice > this.t || p.sem < M.cost || p.cool > this.t || !x || x.in || x.boss || this.map.dist(sh.hex, x.hex) > SEM.reach) return;
    if (this.enemies(x.owner, p.id) !== M.foe || M.foe && this.hiddenTo(x, p.id)) return; const end = this.t + M.time; let at = x.hex;
    if (p.kingdom === 'melaka') { x.poi = end; x.poiD = Math.min(5 * this.fullHp(x) / x.count, 70, x.hp) / M.time; x.poiBy = p.id; } else if (p.kingdom === 'ayutthaya') x.ward = end; else if (p.kingdom === 'japan') x.ice = end; else at = this.newSpell(p, x, end);
    p.sem -= M.cost; p.cool = this.t + SEM.cool; this.ev('spell', p.id, sh.hex, at, p.kingdom, x.owner);
  }
  hitMen(x, d, by) { x.hp -= Math.min(d, x.hp); x.hitT = this.t; this.countMen(x, this.stats(x.owner, x.type), by); }
  // the powers of the other seven. Gives back where it happened
  newSpell(p, x, end) {
    const k = p.kingdom, per = s => this.fullHp(s) / Math.max(1, s.count), might = s => this.mixOf(s).reduce((a, [t, n]) => a + n * this.stats(s.owner, t).hp * (0.4 + this.stats(s.owner, t).atk), 0);
    if (k === 'majapahit') { const y = this.foesNear(p.id, x.hex, 2).filter(s => !this.hiddenTo(s, p.id)).sort((a, b) => might(b) - might(a))[0] || x, h = y.hex; this.hitMen(y, Math.min(6 * per(y), 90), p.id); return h; }
    if (k === 'khmer') for (const s of this.mates(p.id, x.hex)) s.bless = end;
    else if (k === 'daiviet') { const s = this.spawnSquad(p.id, 'spear', 10, x.hex, true); if (s) { s.fade = end; s.post = s.hex; return s.hex; } }
    else if (k === 'ming') { const h = x.hex; x.stun = end; this.hitMen(x, Math.min(x.hp / 3, 160), p.id); return h; }
    else if (k === 'joseon') for (const s of this.mates(p.id, x.hex)) this.revive(s, 6);
    else if (k === 'chola') this.zones.push({ hex: x.hex, own: p.id, t: end });
    else if (k === 'mongol') for (const s of this.foesNear(p.id, x.hex)) s.snow = end;
    return x.hex;
  }
  canSummon(p, hex) {
    const m = this.map; if (!(hex >= 0 && hex < m.n) || !m.passLand(hex)) return 'land'; if (this.bocc[hex]) return 'taken'; const o = this.squads.get(this.occ[hex]); if (o && this.enemies(o.owner, p.id)) return 'taken';
    if (!m.within(hex, 1).some(j => this.players.some(q => !this.enemies(q.id, p.id) && q.seen[j]))) return 'dark'; return this.shieldAt(hex, p.id) ? 'shield' : true;
  }
  ghostsOf(pid) { let n = 0; for (const s of this.squads.values()) if (s.owner === pid && s.type === 'ghost') n++; return n; }
  c_summon(p, c) { // they are there at once
    const M = MAGIC[p.kingdom]; if (!M || p.sem < this.ghostCost(p) || !this.shamanOf(p.id)) return; const free = this.isMoon(), why = free && p.moonT > this.t ? 'soon' : this.ghostsOf(p.id) >= SEM.most ? 'most' : this.canSummon(p, c.hex); if (why !== true) { this.ev('nospawn', p.id, c.hex, why); return; }
    const n = this.stats(p.id, 'ghost').maxSquad, s = this.spawnSquad(p.id, 'ghost', n, c.hex); if (!s) { this.ev('nospawn', p.id, c.hex, 'taken'); return; }
    p.sem -= this.ghostCost(p); if (free) p.moonT = this.t + MOON.wait; s.work = 0; s.lost = 0; this.ev('ghost', p.id, s.hex, s.id);
  }
  // where a thief likes to go: the right kind of building, close by, without a shield
  lootTarget(s, st) {
    const m = this.map, want = LOOT_FROM[st.steal]; let best = null, bs = 1e9;
    for (const b of this.buildings.values()) { if (b.built < 1 || b.n !== undefined || isLair(b.type) || !this.enemies(b.owner, s.owner) || m.comp[b.hex] !== m.comp[s.hex]) continue; const d = m.dist(b.hex, s.hex); if (d > 16) continue; const sc = d + (want.includes(b.type) ? 0 : st.steal === 'secret' ? 12 : 4) + (b.type === 'tiang' ? 12 : 0) + this.shieldAt(b.hex, s.owner) * 5; if (sc < bs) { bs = sc; best = b; } }
    return best;
  }
  // a thief walks to a building, stays there and takes something every 3 seconds until somebody kills it
  stepGhost(s, st, dt) {
    const m = this.map, stand = s.prog === 0;
    if (s.cmd.k === 'idle' && stand && !s.path.length && (this.tick + s.id) % 5 === 0) { const b = this.lootTarget(s, st); if (b) { s.cmd = { k: 'loot', bid: b.id }; s.work = 0; s.repath = 0; } }
    if (s.cmd.k !== 'loot') return false;
    const b = this.buildings.get(s.cmd.bid); if (!b || !this.enemies(b.owner, s.owner)) { s.cmd = { k: 'idle' }; if (stand) s.path = []; return false; }
    if (this.distB(s, b) <= 1 && stand) {
      s.path = []; this.hold(s); s.cd = Math.max(0, s.cd - dt); s.work += dt; s.busy = this.t; if (s.work >= SEM.every) { s.work = 0; this.steal(s, st, b); } if (st.atk > 0) this.attack(s, { b }, dt); else { s.fight = this.t; s.fhex = m.nearF(b.type, b.hex, s.hex); } return true;
    }
    if (stand && !s.path.length) { s.repath -= dt; if (s.repath <= 0) { s.repath = 1; if (!this.pathTo(s, m.nearF(b.type, b.hex, s.hex)) && ++s.lost > 4) { s.lost = 0; s.cmd = { k: 'idle' }; } } }
    return false;
  }
  steal(s, st, b) {
    const v = this.players[b.owner], p = this.players[s.owner]; if (!RES.includes(st.steal) && this.steal2(s, st, b, v, p)) return;
    let k = { most: 'x', health: 'x', secret: 'gold', folk: 'food', horse: 'food' }[st.steal] || st.steal, n = Math.round(lootOf(st, s.count, p.age) * (this.isNight() ? 1.5 : 1) * (1 + (s.fat || 0))); if (!(v.res[k] >= n)) k = RES.slice().sort((x, y) => v.res[y] - v.res[x])[0];
    n = Math.min(Math.floor(v.res[k]), n); if (n <= 0) return; v.res[k] -= n; p.res[k] += n; s.took = (s.took || 0) + n; this.ev('stolen', v.id, s.owner, k, n, s.hex, s.id); this.feed(s, st);
  }
  feed(s, st) { if (!st.grow || (s.fat || 0) >= 1) return; s.fat = Math.min(1, (s.fat || 0) + st.grow); s.hp += st.hp * st.grow * s.count; } // it eats and grows
  // the odd thieves: villagers, life, upgrades and horses. true = it took something of its own kind
  steal2(s, st, b, v, p) {
    const say = (k, n) => { s.took = (s.took || 0) + n; this.ev('stolen', v.id, p.id, k, n, s.hex, s.id); return true; }; s.turn = (s.turn || 0) + 1;
    if (st.steal === 'folk') { if (s.turn % 2) return true; if (!this.folk(b) || v.rakyat < 4) return false; const i = b.crew.findIndex(t => t <= this.t); if (i >= 0) b.crew.splice(i, 1); else if (b.workers > 0) b.workers--; else if (v.idle > 0) v.idle--; else return false; v.rakyat--; if (p.pop < p.cap) { p.rakyat++; p.idle++; } this.updatePop(v); this.updatePop(p); return say('folk', 1); }
    if (st.steal === 'health') { let n = 0; for (const x of this.foesNear(s.owner, s.hex)) { const d = Math.min(x.hp, s.count * 1.2 * this.fullHp(x) / Math.max(1, x.count)); this.hitMen(x, d, s.owner); n += d; } const full = s.count * st.hp * (1 + (s.fat || 0)); s.hp = Math.max(s.hp, Math.min(full, s.hp + 12 + n)); this.feed(s, st); return say('health', Math.max(6, Math.round(n))); }
    if (st.steal === 'secret') { if (b.type !== 'balai' || s.turn % 3) return false; const id = RESEARCH_IDS.filter(k => v.research[k] > p.research[k]).sort((a, c) => v.research[c] - v.research[a])[0]; if (!id) return false; p.research[id]++; if (id === 'civic') { this.recomputeTerritory(); this.updatePop(p); } this.ev('secret', v.id, p.id, id, p.research[id], s.hex); return true; }
    if (st.steal === 'horse') { const x = [...this.squads.values()].filter(q => q.owner === v.id && !q.in && this.mixOf(q).some(([t]) => t === 'cavalry') && this.map.dist(q.hex, s.hex) <= 5)[0]; if (!x) return false; const P = this.partsOf(x), c = P.cavalry; c.hp -= c.hp / c.n; c.n--; if (x.parts) this.setParts(x, P); else { x.count = c.n; x.hp = c.hp; } if (x.count <= 0) this.removeSquad(x, false); this.updatePop(v); p.res.food += 15; p.res.gold += 10; return say('horse', 1); }
    return false;
  }
  spiritSecond() {
    for (const s of [...this.squads.values()]) {
      if (s.in) continue; if (s.type === 'shaman') { const p = this.players[s.owner]; p.sem = Math.min(SEM.max, p.sem + SEM.rate); }
      const st = this.stats(s.owner, s.parts && Object.keys(s.parts).find(t => UNITS[t].scare) || s.type);
      if (st.scare) for (const b of this.buildings.values()) if (b.workers && this.enemies(b.owner, s.owner) && this.map.distF(b.type, b.hex, s.hex) <= st.scare) b.scare = this.t + 3;
      if (s.type !== 'ghost') continue; const g = this.shieldAt(s.hex, s.owner);
      if (g) { s.hp -= st.maxSquad * st.hp * (g === 2 ? 0.1 : 0.03); s.hitT = this.t; this.countMen(s, st); }
    }
  }

  // ---------- wild places ----------
  // Far from every palace, spread out. Small maps have 5, big maps up to 16, so the same kind can be there 2 or 3 times.
  makeLairs() {
    const m = this.map, rnd = mulberry32((this.seed ^ 0x51ab7) >>> 0), S = this.starts, bossy = Object.values(m.sites), land = []; for (let i = 0; i < m.n; i++) if (m.passLand(i) && !m.isWater(i) && bossy.every(b => m.dist(b, i) >= 4)) land.push(i);
    const want = Math.max(5, Math.min(16, Math.round(land.length / 36))), bag = [], got = {}, size = new Map(); for (let i = 0; i < m.n; i++) if (m.passWater(i)) size.set(m.comp[i], (size.get(m.comp[i]) || 0) + 1); const sea = [...size].sort((a, b) => b[1] - a[1]).map(a => a[0])[0]; while (bag.length < 40) bag.push(...wildOf(m.kind).map(t => [rnd(), t]).sort((a, b) => a[0] - b[0]).map(a => a[1]));
    const spots = far => land.filter(i => !m.high(i) && !m.sloped(i) && !m.deposit[i] && S.every(s => m.dist(s, i) >= far) && m.nb(i).filter(j => m.comp[j] === m.comp[i] && !this.bocc[j]).length >= 3); let C = spots(6); if (C.length < want * 6) C = spots(5);
    for (const t of bag) {
      if (this.lairs.length >= want) break; const L = LAIRS[t]; if ((got[t] || 0) >= (L.most || 3)) continue; let best = -1, bs = -1;
      for (const i of C) { if (L.coast && !m.coastal(i) || L.sea && (m.nb(i).filter(j => m.comp[j] === sea).length < 2 || m.within(i, 4).filter(j => m.comp[j] === sea).length < 18)) continue; const near = Math.min(9, ...this.lairs.map(b => m.dist(b.hex, i))); if (near < 4) continue; const home = S.map(s => m.dist(s, i)).sort((a, b) => a - b), sc = near + rnd() * 4 + (home.length > 1 ? Math.max(0, 5 - (home[1] - home[0])) * 0.5 : 0); if (sc > bs) { bs = sc; best = i; } } // more often between two kingdoms than beside one
      if (best < 0) continue; got[t] = (got[t] || 0) + 1; const b = this.addBuilding(this.wild, t, best, true); this.lairs.push(b); this.guard(b);
    }
  }
  guard(b) {
    const m = this.map, [t, n] = LAIRS[b.type].guard, st = this.stats(this.wild, t), h = m.nb(b.hex).filter(j => (st.naval ? m.passWater(j) : m.passLand(j) && m.comp[j] === m.comp[b.hex]) && !this.occ[j] && !this.bocc[j]).sort((x, y) => m.world(y)[1] - m.world(x)[1])[0]; if (h === undefined) return;
    const s = this.spawnSquad(this.wild, t, n, h); if (s) { s.home = b.id; s.post = s.hex; s.full = n; s.hp = n * st.hp; b.clear = 0; }
  }
  lairSecond() {
    const m = this.map, guards = new Map(); for (const s of this.squads.values()) if (s.home) guards.set(s.home, s);
    for (const p of this.players) p.boon = 1;
    for (const b of this.lairs) {
      const def = BUILDINGS[b.type], g = guards.get(b.id), p = this.players[b.owner]; if (def.boon && !p.wild) p.boon += def.boon;
      if (g && !g.fight && this.t - g.hitT > 12 && (g.hp < g.full * this.stats(this.wild, g.type).hp)) { g.count = g.full; g.hp = g.full * this.stats(this.wild, g.type).hp; } // they rest and heal
      let mine = !!g && p.wild; const men = new Map(); let any = false;
      for (const s of this.squads.values()) { if (s.in || s.home || s.type === 'scout' || s.type === 'ghost' || !(this.stats(s.owner, s.type).atk > 0)) continue; const d = m.dist(s.hex, b.hex); if (d <= 3) any = true; if (d > 1 || this.stats(s.owner, s.type).naval) continue; if (this.enemies(s.owner, b.owner)) men.set(s.owner, (men.get(s.owner) || 0) + s.count); else mine = true; }
      if (p.wild && !g) { b.clear = b.clear || this.t; if (this.t - b.clear > 120 && !any) this.guard(b); }
      const who = [...men.keys()].sort((x, y) => men.get(y) - men.get(x))[0], fair = [...men.keys()].every(o => !this.enemies(o, who));
      if (who === undefined || mine || !fair) { b.cp = null; continue; }
      if (!b.cp || b.cp.o !== who) b.cp = { o: who, t: 0 }; if (++b.cp.t < LAIR_TAKE) continue;
      const q = this.players[who], first = !b.won, prize = LAIRS[b.type].prize; b.cp = null; b.owner = who; b.queue = []; b.rally = -1; b.won = true;
      if (first) for (const k in prize) if (k === 'sem') q.sem = Math.min(SEM.max, q.sem + prize.sem); else q.res[k] += prize[k];
      this.ev('taken', b.hex, b.type, who, p.id, first ? 1 : 0); this.updatePop(p); this.updatePop(q);
    }
    // the hidden people heal soldiers who rest
    for (const s of this.squads.values()) if (!s.home && this.players[s.owner].boon > 1 && !s.fight && this.t - s.hitT > 4) { const P = this.partsOf(s); let up = 0; for (const t in P) { const full = P[t].n * this.stats(s.owner, t).hp, h = Math.min(full, P[t].hp + full * 0.02); if (h > P[t].hp) { up += h - P[t].hp; P[t].hp = h; } } s.hp += up; }
  }

  // ---------- bosses, strikes, night, hidden weapon, trader ----------
  isNight() { return this.night && isDark(this.t); }
  isMoon() { return this.isNight() && nightNo(this.t) === this.moon; }
  ghostCost(p) { return this.isMoon() ? 0 : MAGIC[p.kingdom].ghost; }
  nfx(s, type = s.type) { return this.isNight() ? nightFx(this.players[s.owner].kingdom, type) : null; }
  // in the dark: does this side have somebody close enough, or a torch, to notice the squad?
  spots(s, pid) {
    if (!this.isNight()) return true; const m = this.map;
    for (const b of this.buildings.values()) if (b.built >= 1 && !this.enemies(b.owner, pid) && m.distF(b.type, b.hex, s.hex) <= sightOf(BUILDINGS[b.type], true)) return true;
    for (const x of this.squads.values()) if (!x.in && !this.enemies(x.owner, pid) && m.dist(x.hex, s.hex) <= sightOf(UNITS[x.type], true)) return true; return false;
  }
  litBy(hex, pid) { for (const b of this.buildings.values()) { const L = BUILDINGS[b.type].light; if (L && b.built >= 1 && !this.enemies(b.owner, pid) && this.map.distF(b.type, b.hex, hex) <= L) return true; } return false; }
  makeEvents(boss, night) {
    this.night = !!night; this.moon = 1 + ((this.seed >>> 3) & 1); this.strikes = []; this.boss = {}; this.bossAt = boss * 60; for (const k of BOSS_IDS) if (this.map.sites[k] !== undefined) this.boss[k] = { hex: this.map.sites[k], id: 0, next: boss > 0 ? boss * 60 : 0 };
    const m = this.map, rnd = this.evRnd = mulberry32((this.seed ^ 0x7e11c) >>> 0), S = this.starts, home = i => Math.min(...S.map(s => m.dist(s, i))), L = []; for (let i = 0; i < m.n; i++) if (m.passLand(i) && !m.high(i) && !m.sloped(i) && !this.bocc[i] && home(i) >= 6 && Object.values(m.sites).every(b => m.dist(b, i) >= 2)) L.push(i);
    this.relic = L.length ? { hex: L[Math.floor(rnd() * L.length)], own: -1 } : null; this.trader = null; this.nextTrader = TRADER.first + Math.floor(rnd() * 40);
  }
  wakeBoss(k) {
    const m = this.map, B = this.boss[k], type = BOSSES[k].unit, sit = this.squads.get(this.occ[B.hex]), st = this.stats(this.wild, type), hp = Math.round(st.hp * (1 + Math.max(0, this.t / 60 - 10) * 0.05)); if (sit) { this.occ[B.hex] = 0; const f = this.freeNear(sit, B.hex); if (f >= 0) { sit.hex = f; this.occ[f] = sit.id; } }
    const s = { id: this.nextId++, owner: this.wild, type, hex: B.hex, count: 1, hp, full: hp, boss: k, by: {}, path: [], prog: 0, cmd: { k: 'idle' }, form: 'block', wait: 0, repath: 0, cd: 1, target: 0, hitBy: 0, hitT: -99, rsv: -1, in: 0, goal: -1, auto: false };
    this.squads.set(s.id, s); this.occ[B.hex] = s.id; B.id = s.id; this.ev('bosswake', k, B.hex, s.id); return s;
  }
  // a boss stays where it is. It hits whoever comes close, and whoever shoots at it from a little further
  stepBoss(s, st, dt) {
    const m = this.map; if (s.fight && this.t - s.fight > 1.1) s.fight = 0; s.cd -= dt; if (this.t - s.hitT > 15 && s.hp < s.full) s.hp = Math.min(s.full, s.hp + s.full * 0.02 * dt); if (s.cd > 0) return;
    let best = null, bs = -1e9; for (const x of this.squads.values()) { if (x.in || !this.enemies(x.owner, s.owner)) continue; const d = m.dist(x.hex, s.hex), angry = x.id === s.hitBy && this.t - s.hitT < 4; if (d > (angry ? 7 : st.range) || !angry && (x.type === 'scout' || x.type === 'ghost' || this.hiddenTo(x, s.owner))) continue; const sc = x.count + (angry ? 6 : 0) - d * 2; if (sc > bs) { bs = sc; best = x; } }
    if (!best) { s.cd = 0.3; return; } s.cd = 2.4; s.fight = this.t; s.fhex = best.hex; this.shoot(s.hex, best, null, st.atk * 2.4, s.owner, st.cls, s.id);
  }
  // the last blow wins the power for good (strikes = the time it is ready); the treasure goes to everybody who fought, by the damage they did
  bossDown(s, by) {
    const B = this.boss[s.boss], P = this.players, all = Object.entries(s.by).filter(([o]) => !P[o].wild && P[o].alive), sum = all.reduce((a, [, d]) => a + d, 0) || 1; let who = by !== undefined && P[by] && !P[by].wild && P[by].alive ? by : -1; if (who < 0 && all.length) who = +all.sort((a, b) => b[1] - a[1])[0][0];
    if (B) { B.id = 0; B.next = this.t + BOSS.again; } if (who < 0) return; const w = P[who], got = []; w.strikes[s.boss] = w.strikes[s.boss] || this.t; w.trophies[s.boss] = (w.trophies[s.boss] || 0) + 1;
    for (const [o, d] of all) { const f = d / sum, g = {}; for (const k in BOSS.prize) { g[k] = Math.round(BOSS.prize[k] * f); P[o].res[k] += g[k]; } got.push([+o, g.gold, g.food, g.iron]); }
    this.ev('bossdown', s.boss, s.hex, who, got);
  }
  palaceOf(pid) { for (const b of this.buildings.values()) if (b.owner === pid && b.type === 'istana') return b; return null; }
  powReady(p, k) { return p.strikes[k] > 0 && p.strikes[k] <= this.t; }
  c_strike(p, c) {
    if (!BOSSES[c.k] || !this.powReady(p, c.k)) return; const q = this.players[c.to], pal = c.hex === undefined && q && q.alive && !q.wild && this.enemies(p.id, q.id) && this.palaceOf(q.id), hex = pal ? pal.hex : c.hex; if (!(hex >= 0 && hex < this.map.n) || this.map.terrain[hex] === undefined) return;
    const near = this.under(c.k, hex, p.id)[0], land = this.hexOwner[hex], to = near ? near[1].owner : land >= 0 && this.enemies(land, p.id) ? land : -1; // to: whose land it is
    p.strikes[c.k] = this.t + BOSS.cool; this.strikes.push({ k: c.k, by: p.id, to, hex, t: this.t + BOSS.warn }); this.ev('strike', c.k, p.id, to, hex, BOSS.warn);
  }
  // enemy buildings in the circle of a power, the closest first
  under(k, hex, by) { const at = { hex }, r = BOSSES[k].r; return [...this.buildings.values()].filter(o => this.enemies(o.owner, by) && !isLair(o.type)).map(o => [o.n === undefined ? this.map.distF(o.type, o.hex, hex) : Math.min(this.map.dist(hex, o.hex), this.map.dist(hex, o.n)), o]).filter(a => a[0] <= r).sort((a, c) => a[0] - c[0] || a[1].id - c[1].id); }
  // Half of the full health of a palace or town. The first power that hits a palace can never finish it, the second one can.
  strikeLands(x) {
    const m = this.map, near = this.under(x.k, x.hex, x.by); let gone = 0, pal = 0, got = near.length;
    const men = (r, f) => { for (const s of [...this.squads.values()]) if (!s.in && !s.boss && this.squads.has(s.id) && this.enemies(s.owner, x.by) && m.dist(s.hex, x.hex) <= r) { const st = this.stats(s.owner, s.type); got++; s.hp -= s.hp * f; s.hitT = this.t; this.countMen(s, st, x.by); } };
    const hit = (o, f) => { const d = o.maxHp * f; if (o.hp - d <= 0) gone++; this.damageBuilding(o, d, { owner: x.by }); };
    const Q = POWER[x.k]; let n = 0; men(BOSSES[x.k].r, Q.men);
    for (const [, o] of near) { if (Q.stop && o.n === undefined) o.scare = this.t + Q.stop; if (BUILDINGS[o.type].city) continue; if (isStrong(o.type)) { hit(o, Q.strong); continue; } if (Q.walls && (o.n !== undefined || o.type === 'menara')) { hit(o, 9); continue; } if (n < Q.small) { n++; hit(o, 9); } else hit(o, Q.strong); }
    for (const [, b] of near) if (BUILDINGS[b.type].city && this.buildings.has(b.id)) { const first = b.type === 'istana' && !b.struck, d = b.maxHp * BOSS.half, left = first ? Math.max(b.maxHp * 0.05, b.hp - d) : b.hp - d; b.struck = true; b.rep = 0; if (b.type === 'istana') pal = left <= 0 ? 2 : Math.max(pal, 1); else if (left <= 0) gone++; this.damageBuilding(b, b.hp - left, { owner: x.by }); }
    this.ev('struck', x.k, x.by, x.to, x.hex, gone, pal, got ? 1 : 0); // pal: 1 = a palace lost half, 2 = it fell. Last: 0 = nobody was there, the power is lost
  }
  eventSecond() {
    const m = this.map;
    if (this.night) { const T0 = this.t + MOON.warn, k = nightNo(this.t) === this.moon ? isDark(this.t) ? 2 : isDark(T0) ? 1 : 0 : 0; if (k && k !== this.moonSaid) { this.moonSaid = k; this.ev(k === 2 ? 'fullmoon' : 'moonsoon'); } }
    if (this.bossAt && Math.abs(this.t - (this.bossAt - 60)) < 0.5 && Object.keys(this.boss).length) this.ev('bosssoon');
    for (const k in this.boss) { const B = this.boss[k]; if (B.id && !this.squads.has(B.id)) { B.id = 0; B.next = this.t + BOSS.again; } if (!B.id && B.next && this.t >= B.next) this.wakeBoss(k); }
    const R = this.relic; if (R && R.own < 0) for (const j of m.within(R.hex, 1)) { const s = this.squads.get(this.occ[j]); if (!s || s.in || s.type === 'ghost' || this.players[s.owner].wild || this.stats(s.owner, s.type).naval) continue; R.own = s.owner; this.ev('relic', s.owner, R.hex); break; }
    const T = this.trader; if (T && this.t >= T.end) { this.trader = null; this.nextTrader = this.t + TRADER.again; } else if (!T && this.t >= this.nextTrader) this.callTrader();
  }
  callTrader() {
    const m = this.map, rnd = this.evRnd, sea = m.comp[0], pass = i => m.passWater(i) && !this.bocc[i], C = []; this.nextTrader = this.t + 60;
    for (let i = 0; i < m.n; i++) if (m.comp[i] === sea && m.nb(i).some(j => m.passLand(j)) && this.starts.every(s => m.dist(s, i) >= 3) && m.dist(i, m.sites.laut ?? 0) > 3) C.push(i); if (!C.length) return;
    const hex = C[Math.floor(rnd() * C.length)]; let from = -1, bd = 1e9; for (let i = 0; i < m.n; i++) { const c = m.col(i), r = m.row(i); if (c && r && c < m.W - 1 && r < m.H - 1) continue; const d = m.dist(i, hex); if (d < bd) { bd = d; from = i; } }
    const path = [from, ...findPath(m, from, hex, pass, () => 1)].slice(-14), [u, n, gold] = TRADER.offers[Math.floor(rnd() * TRADER.offers.length)]; this.trader = { hex: path[path.length - 1], path, u, n, gold, t: Math.round(this.t), end: Math.round(this.t) + TRADER.stay, by: -1 }; this.ev('trader', this.trader.hex, u, n, gold);
  }
  c_buy(p) {
    const T = this.trader, b = this.palaceOf(p.id); if (!T || T.by >= 0 || !b || p.res.gold < T.gold) return; let left = T.n; while (left > 0) { const n = Math.min(left, this.stats(p.id, T.u).maxSquad || MAX_SQUAD), s = this.spawnSquad(p.id, T.u, n, b.hex); if (!s) break; left -= n; } if (left === T.n) return;
    p.res.gold -= T.gold; T.by = p.id; T.end = Math.min(T.end, Math.round(this.t) + T.path.length + 4); this.updatePop(p); this.ev('sold', p.id, T.u, T.n);
  }

  // ---------- main step ----------
  step() {
    if (this.over) return;
    const dt = DT; this.t += dt; this.tick++;
    for (const ai of this.ai.values()) ai.update(dt);
    this.stepPlayers(dt);
    this.stepBuildings(dt);
    this.stepSquads(dt); this.stepShots(); if (this.strikes.length) { const now = this.strikes.filter(x => x.t <= this.t); this.strikes = this.strikes.filter(x => x.t > this.t); for (const x of now) this.strikeLands(x); }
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
          for (const b of this.buildings.values()) if (b.owner === p.id) { const f = b.hp / b.maxHp; b.maxHp = this.bldHp(p, b.type); b.hp = f * b.maxHp; }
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
        const r = b.scare > this.t ? 0 : crewRate(this.crewAt(b) + (b.self ? 2 : 0)); if (!r) continue; // nobody there, or they hide
        if (b.cut > 0) { b.cut -= dt * r; if (b.cut <= 0) { m.terrain[b.hex] = 'plains'; this.cleared.push(b.hex); p.res.wood += CLEAR.wood; this.ev('cleared', b.hex, b.owner, CLEAR.wood); } continue; }
        b.built = Math.min(1, b.built + dt * r / def.time);
        b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.9 * dt * r / def.time);
        if (b.built >= 1) {
          this.ev('built', b.hex, b.type, b.owner);
          if (def.city || def.land) this.recomputeTerritory();
          this.updatePop(p); this.crewDone(b);
        }
        continue;
      }
      if (b.rep > 0 && !(b.hitT && this.t - b.hitT < 3)) { const r = b.scare > this.t ? 0 : crewRate(this.crewAt(b)); if (r) { const h = Math.min(b.rep, b.maxHp * 0.05 * dt * r, b.maxHp - b.hp); b.hp += h; b.rep -= b.maxHp * 0.05 * dt * r; if (b.rep <= 0 || b.hp >= b.maxHp) { b.rep = 0; this.ev('repaired', b.hex, b.type, b.owner); this.crewDone(b); } } }
      if (p.wild) continue; if (def.sem) p.sem = Math.min(SEM.max, p.sem + def.sem * dt);
      if (def.prod || def.passive || def.city) { const g = makes(p.kingdom, b.type, b.scare > this.t ? 0 : b.workers, p.age, p.research.trade, p.boon || 1, extraOf(p.kingdom, b.type, m, b.hex, this.rivals)); for (const k in g) p.res[k] += g[k] * dt; }
      // training
      const q = b.queue[0];
      if (q) {
        q.t += dt;
        if (q.t >= q.total) {
          if (q.u === 'rakyat') { p.rakyat += q.n; p.idle += q.n; b.queue.shift(); this.staff(p, b.hex); this.autoAssign(p); this.ev('trained', b.hex, q.u, b.owner, 0); }
          else {
            const s = this.spawnSquad(b.owner, q.u, q.n, b.hex);
            if (s) { b.queue.shift(); this.ev('trained', b.hex, q.u, b.owner, s.id); if (b.rally >= 0 && s.hex !== b.rally) { if (this.stats(s.owner, s.type).naval === (this.map.isWater(b.rally) || undefined)) this.c_order(p, { sq: [s.id], hex: b.rally }); } else if (s.type === 'scout') s.auto = true; }
            else q.t = q.total; // wait for space
          }
          this.updatePop(p);
        }
      }
      // shooting
      if (def.shoot) {
        b.cd = (b.cd || 0) - dt;
        let target = null, td = 99;
        for (const j of m.withinF(b.type, b.hex, def.shoot.range)) {
          const sid = this.occ[j]; if (!sid) continue; const s = this.squads.get(sid);
          if (s && this.enemies(s.owner, b.owner) && !this.hiddenTo(s, b.owner)) { const d = m.distF(b.type, b.hex, j); if (d < td) { td = d; target = s; } }
        }
        if (target) {
          if (b.cd <= 0) { b.cd = 1.2; this.shoot(m.nearF(b.type, b.hex, target.hex), target, null, def.shoot.dps * AGE_UNIT_MULT[p.age] * 1.2, b.owner, 'tower', 0, 0, b.id); }
        }
      }
    }
  }
  dim(s) { return s.type === 'minyak' && !s.parts && !s.fight && this.isNight() && !this.players[s.owner].wild; } // Orang Minyak in the dark, not fighting
  inTrees(s) { return this.players[s.owner].kingdom === 'daiviet' && s.type !== 'ghost' && !s.in && trees(this.map.terrain[s.hex]); }
  hiddenTo(s, viewer) { // ninja stealth, and Dai Viet in the trees
    const st = this.stats(s.owner, s.type); if (this.inTrees(s)) { if (s.fight || this.t - (s.hitT || -9) < 2) return false; } else if (!st.stealth || st.stealth === 'night' && !this.dim(s)) return false;
    if (s.type === 'ghost') { // seen while it steals, near a ward post, tower or town, or by a shaman
      if (this.t - (s.busy ?? -9) < 1) return false;
      for (const b of this.buildings.values()) if (b.built >= 1 && !this.enemies(b.owner, viewer) && (b.type === 'tiang' && this.map.dist(b.hex, s.hex) <= 2 || (b.type === 'menara' || BUILDINGS[b.type].city) && this.map.distF(b.type, b.hex, s.hex) <= 1)) return false;
      for (const x of this.squads.values()) if (x.type === 'shaman' && !x.in && !this.enemies(x.owner, viewer) && this.map.dist(x.hex, s.hex) <= 3) return false;
      return true;
    }
    if (s.type === 'minyak') for (const b of this.buildings.values()) if (b.type === 'tiang' && b.built >= 1 && !this.enemies(b.owner, viewer) && this.map.dist(b.hex, s.hex) <= 2) return false;
    for (const j of this.map.within(s.hex, 1)) {
      const o = this.occ[j]; if (o && o !== s.id) { const x = this.squads.get(o); if (x && x.owner === viewer) return false; }
      const bb = this.bocc[j]; if (bb) { const x = this.buildings.get(bb); if (x && x.owner === viewer && (x.type === 'menara' || BUILDINGS[x.type].city)) return false; }
    }
    return true;
  }
  damageSquad(s, amount, byOwner, byCls, bySquad) {
    const p = this.players[s.owner]; const st = this.stats(s.owner, s.type);
    let d = amount * 0.8 / AGE_UNIT_MULT[p.age] / (1 + 0.1 * p.research.mil) / FORM[s.form].def; // 0.8: fights last long enough to watch and to move in
    if (byCls === 'archer') for (const [t, n] of this.mixOf(s)) { const k = this.stats(s.owner, t).arrowDodge; if (k) d *= 1 - k * n / s.count; }
    if (!s.parts) { const N = this.nfx(s); if (N) d *= N.def; } if (st.iron) d *= 1 - st.iron; if (s.aGuard > this.t) d *= 0.8;
    s.hitT = this.t; if (bySquad) { s.hitBy = bySquad.id; s.foeId = bySquad.id; s.hitS = this.t; } if (s.type === 'hero' && !s.parts && this.relic && this.relic.own === s.owner) d *= RELIC_FX.def; if (s.boss && byOwner !== undefined) s.by[byOwner] = (s.by[byOwner] || 0) + Math.min(d, Math.max(0, s.hp));
    if (s.ward > this.t) { const floor = Math.min(s.hp, Math.min(5, s.count) * this.fullHp(s) / s.count); s.hp = Math.max(floor, s.hp - d); } else s.hp -= d;
    this.countMen(s, st, byOwner, byCls);
  }
  countMen(s, st, byOwner, cls) {
    if (s.parts && s.hp > 0.001) { // share the loss: the kind this enemy is good against loses more
      const P = s.parts, was = s.count, led = !!P.hero; let loss = Object.values(P).reduce((a, x) => a + x.hp, 0) - s.hp;
      for (let k = 0; k < 6 && loss > 1e-6; k++) { const L = this.aimed(s).map(([t, w]) => [t, w * (cls ? counterMult(cls, UNITS[t].cls) : 1)]).filter(x => x[1] > 0), sum = L.reduce((a, x) => a + x[1], 0); if (!sum) break; let done = 0; for (const [t, w] of L) { const d = Math.min(P[t].hp, loss * w / sum); P[t].hp -= d; done += d; } loss -= done; }
      const had = {}; for (const t in P) had[t] = P[t].n; for (const t in P) P[t].n = Math.min(P[t].n, Math.max(0, Math.ceil(P[t].hp / this.stats(s.owner, t).hp - 1e-6))); for (const t in had) this.fell(s, t, had[t] - (P[t] ? P[t].n : 0)); this.setParts(s, P); if (led && !this.heroIn(s)) this.heroFall(s, s.count > 0); if (s.count < was) this.fallen(s.hex, was - s.count); if (s.count > 0) return;
    }
    const p = this.players[s.owner], nc = s.boss ? (s.hp > 0 ? 1 : 0) : Math.max(0, Math.ceil(s.hp / st.hp - 1e-6));
    if (nc < s.count) { if (s.type !== 'ghost') this.fallen(s.hex, s.count - nc); this.fell(s, s.type, s.count - nc); s.count = nc; }
    if (s.hp <= 0.001 || s.count <= 0) {
      if (s.type === 'ghost') this.ev('beaten', byOwner ?? -1, s.owner, s.hex); if (s.boss) this.bossDown(s, byOwner);
      this.removeSquad(s); if (byOwner !== undefined && this.players[byOwner]) this.players[byOwner].kills++; this.updatePop(p); }
  }
  damageBuilding(b, amount, bySquad) {
    if (isLair(b.type)) return; const p = this.players[b.owner];
    b.hp -= amount; b.hitT = this.t;
    if (this.t - (p.lastAlert || -99) > 8 && b.built >= 1) { p.lastAlert = this.t; this.ev('alert', b.owner, b.hex); }
    if (b.hp <= 0) { if (bySquad) this.players[bySquad.owner].kills += 5; this.removeBuilding(b); }
  }
  squadAtk(s, type = s.type, n = s.count) {
    const p = this.players[s.owner]; const st = this.stats(s.owner, type);
    let a = n * st.atk * AGE_UNIT_MULT[p.age] * FORM[s.form].atk; const N = this.nfx(s, type); if (N) a *= N.atk;
    if (p.kingdom === 'daiviet' && trees(this.map.terrain[s.hex])) a *= 1.2; if (s.bless > this.t) a *= 1.3; if (s.snow > this.t) a *= 0.75; if (s.shore > this.t) a *= 1.25; if (s.aVolley > this.t && (type === 'archer' || type === 'siege')) a *= 1.4; if (s.aShip > this.t) a *= 1.35;
    if (p.kingdom === 'japan' && s.count <= 12 && st.maxSquad === undefined) a *= 1.15;
    if (this.team(s)) a *= TEAM.atk; if (this.hasBuilt(s.owner, 'pandai')) a *= 1.1; if (type === 'hero' && this.relic && this.relic.own === s.owner) a *= RELIC_FX.atk; if (s.parts && s.parts.hero) a *= LEAD.atk; if (s.sad > this.t) a *= LEAD.sad;
    // auras
    for (const j of this.map.within(s.hex, 1)) {
      const o = this.occ[j]; if (!o || o === s.id) continue; const x = this.squads.get(o); if (!x || !this.heroIn(x) || x.hex !== j) continue;
      const hs = this.stats(x.owner, 'hero');
      if (x.owner === s.owner && hs.aura) a *= 1 + hs.aura;
      if (this.enemies(x.owner, s.owner) && hs.fear) a *= 1 - hs.fear;
    }
    return a;
  }
  rangeOf(s) {
    return s.parts ? Math.min(...this.mixOf(s).map(([t]) => this.reach(s, t))) : this.reach(s, s.type); // a mixed army comes so close that everybody can fight
  }
  findTarget(s, r = this.rangeOf(s)) {
    const m = this.map; let best = null, bs = -1e9;
    for (const j of m.within(s.hex, r)) {
      const o = this.occ[j];
      if (o) { const x = this.squads.get(o); if (x && this.enemies(x.owner, s.owner) && !this.hiddenTo(x, s.owner) && !(s.home && x.id !== s.hitBy && (x.type === 'scout' || x.type === 'ghost'))) { const sc = 100 - x.count - m.dist(j, s.hex) * 5 + (x.id === s.hitBy ? 30 : 0); if (sc > bs) { bs = sc; best = { s: x }; } } }
      const bb = !s.home && this.bocc[j]; // guards leave buildings alone
      if (bb) { const x = this.buildings.get(bb); if (x && !isLair(x.type) && this.enemies(x.owner, s.owner)) { const sc = 10 - m.dist(j, s.hex) * 5 + (s.type === 'siege' ? 200 : this.folk(x) ? 3 : 0); if (sc > bs) { bs = sc; best = { b: x }; } } }
    }
    if (this.wallAt.size && !s.home) for (const j of r > 1 ? m.within(s.hex, r - 1) : [s.hex]) for (const k of m.nb(j)) { const w = this.enemyWall(s, j, k); if (w) { const sc = 4 - m.dist(j, s.hex) * 5 + (s.type === 'siege' ? 200 : 0); if (sc > bs) { bs = sc; best = { b: w }; } } }
    return best;
  }
  // where a squad really is, also in the middle of a step
  pos(s) { const [x, z] = this.map.world(s.hex); if (!(s.prog > 0 && s.path.length)) return [x, z]; const [u, w] = this.map.world(s.path[0]); return [x + (u - x) * s.prog, z + (w - z) * s.prog]; }
  // An arrow or a cannon ball flies to the place where the target is NOW. A squad that keeps moving is gone when it lands.
  shoot(from, x, b, dmg, owner, cls, sid, v = 0, fb = 0) { // v: what the villagers at that building get
    const m = this.map, [ax, az] = m.world(from), [tx, tz] = x ? this.pos(x) : b.n !== undefined ? (([p, q], [u, w]) => [(p + u) / 2, (q + w) / 2])(m.world(b.hex), m.world(b.n)) : m.world(m.nearF(b.type, b.hex, from)), big = cls === 'siege' || cls === 'ship' || cls === 'mecha' || isBoss(cls), fly = 0.25 + Math.hypot(tx - ax, tz - az) / (big ? 4.6 : 5.6);
    if (x && sid) { x.foeId = sid; x.hitS = this.t; } // arrows can miss a marching army, but it knows who shoots
    this.shots.push({ t: this.t + fly, x: tx, z: tz, dmg, owner, cls, sid, bid: b ? b.id : 0, big, v, fb }); this.ev('arrow', from, x ? x.hex : b.hex, owner, sid, cls, Math.round(fly * 100) / 100, Math.round(tx * 100) / 100, Math.round(tz * 100) / 100);
  }
  stepShots() {
    if (!this.shots.length) return; const later = [];
    for (const k of this.shots) {
      if (k.t > this.t) { later.push(k); continue; } const by = this.squads.get(k.sid) || null;
      if (k.bid) { const b = this.buildings.get(k.bid); if (b) { if (k.v) this.hurtFolk(b, k.v, k.owner); if (k.dmg && this.buildings.has(b.id)) this.damageBuilding(b, k.dmg, { owner: k.owner }); } continue; }
      let best = null, bd = 0.95; const near = []; for (const s of this.squads.values()) { if (s.in || !this.enemies(s.owner, k.owner)) continue; const [x, z] = this.pos(s), d = Math.hypot(x - k.x, z - k.z); if (k.big) { if (d < 2.1) near.push([s, 1 - d / 2.1]); } else if (d < bd) { bd = d; best = s; } }
      if (best) near.push([best, Math.min(1, (0.95 - bd) / 0.45)]); for (const [s, f] of near) if (this.squads.has(s.id)) { if (k.fb) { s.hitB = k.fb; s.hitBT = this.t; } this.damageSquad(s, k.dmg * f * (k.cls === 'siege' || k.cls === 'tower' || k.cls === 'mecha' ? 1 : this.counter(k.cls, s)), k.owner, k.cls, by); }
    }
    this.shots = later;
  }
  // tiger guard: the first blow after a rest counts double. o: the squad, or one kind of soldier in it
  firstHit(o, st) { const x = st.first && this.t - (o.last ?? -99) > 6 ? st.first : 1; o.last = this.t; return x; }
  versus(st, x) { if (!st.vs) return 1; let a = 0; for (const [t, n] of this.mixOf(x)) a += n * (st.vs[UNITS[t].cls] || 1); return a / Math.max(1, x.count); }
  // the whip sword reaches a second squad
  sweep(s, x, d, st) { const y = this.foesNear(s.owner, s.hex).find(q => q !== x && this.squads.has(q.id) && !this.hiddenTo(q, s.owner)); if (y) this.damageSquad(y, d, s.owner, st.cls, s); }
  // shoots while the horse runs
  rideShot(s, st) { if (s.cd > 0) return; const f = this.findTarget(s); if (!f || !f.s) { s.cd = 0.4; return; } s.cd = 1.9; this.shoot(s.hex, f.s, null, this.squadAtk(s) * 1.7 * 0.8, s.owner, st.cls, s.id); }
  attack(s, tgt, dt) {
    if (this.rangeOf(s) < 2) { const h = tgt.s ? tgt.s.hex : this.map.nearF(tgt.b.type, tgt.b.hex, s.hex), w = !(tgt.b && tgt.b.n !== undefined) && this.map.dist(s.hex, h) === 1 && this.enemyWall(s, s.hex, h); if (w) tgt = { b: w }; } // a wall in between takes the blows
    if (s.parts) { this.attackMixed(s, tgt); return; }
    const st = this.stats(s.owner, s.type); if (!(st.atk > 0)) return;
    if (!s.fight) s.cd = Math.max(s.cd, 0.4); s.fight = this.t; // run up and draw first
    const far = this.rangeOf(s) >= 2, per = (st.cls === 'siege' || st.cls === 'mecha' || st.cls === 'ship' ? 2.4 : far ? 1.7 : 1.2) * (st.quick || 1), go = s.cd <= 0, x1 = go ? this.firstHit(s, st) : 1; if (go) s.cd = per;
    if (tgt.s) {
      const x = tgt.s; s.fhex = x.hex; if (!go) return;
      if (far) { this.shoot(s.hex, x, null, this.squadAtk(s) * x1 * per * (st.cls === 'siege' ? this.counter('siege', x) : 1), s.owner, st.cls, s.id); return; }
      const run = x.prog > 0 && x.path.length ? 0.5 : 1; // men on the run are hard to hit
      this.ev('clash', s.hex, x.hex, s.owner, s.id); const d = this.squadAtk(s) * x1 * this.counter(st.cls, x) * this.versus(st, x) * run * per; this.damageSquad(x, d, s.owner, st.cls, s); if (st.sweep) this.sweep(s, x, d * st.sweep, st);
    } else {
      const b = tgt.b;
      let mult = st.cls === 'siege' ? 4 : st.cls === 'archer' ? 0.3 : st.cls === 'mecha' ? 1.5 : 0.5;
      if (st.bldMult) mult = st.bldMult;
      if (st.cls === 'ship') mult = 1; if (st.wallMult && BUILDINGS[b.type].wall) mult = st.wallMult;
      s.fhex = b.n !== undefined && s.hex === b.hex ? b.n : this.map.nearF(b.type, b.hex, s.hex); if (!go) return;
      const a = this.squadAtk(s) * x1 * per, only = s.cmd.v && st.cls !== 'siege' && this.folk(b) > 0, v = st.cls === 'siege' ? 0 : a * (only ? 1 : 0.5);
      if (far) this.shoot(s.hex, null, b, only ? 0 : a * mult, s.owner, st.cls, s.id, v); else { this.ev('clash', s.hex, s.fhex, s.owner, s.id); this.hurtFolk(b, v, s.owner); if (!only) this.damageBuilding(b, a * mult, s); }
    }
  }
  // every kind of soldier in the army fights in its own way: swords hit, archers shoot over them, cannons break walls
  attackMixed(s, tgt) {
    const x = tgt.s, b = tgt.b, d = x ? this.map.dist(s.hex, x.hex) : this.distB(s, b), first = !s.fight; let clash = false;
    for (const t of Object.keys(s.parts)) {
      if (!s.parts || !s.parts[t] || x && !this.squads.has(x.id) || b && !this.buildings.has(b.id)) return;
      const P = s.parts[t], st = this.stats(s.owner, t), r = this.reach(s, t), far = r >= 2, per = (t === 'siege' ? 2.4 : far ? 1.7 : 1.2) * (st.quick || 1); if (d > r) continue; if (first) P.cd = Math.max(P.cd, 0.4); s.fight = this.t; s.fhex = x ? x.hex : b.n !== undefined && s.hex === b.hex ? b.n : this.map.nearF(b.type, b.hex, s.hex); if (P.cd > 0) continue; P.cd = per;
      let a = this.squadAtk(s, t, P.n) * per * this.firstHit(P, st); const only = b && s.cmd.v && this.folk(b) > 0, v = b && t !== 'siege' ? a * (only ? 1 : 0.5) : 0; if (only) a = 0; if (b) a *= st.wallMult && BUILDINGS[b.type].wall ? st.wallMult : st.bldMult || (t === 'siege' ? 4 : st.cls === 'archer' ? 0.3 : 0.5);
      if (far) { this.shoot(s.hex, x || null, b || null, x && t === 'siege' ? a * this.counter('siege', x) : a, s.owner, st.cls, s.id, v); continue; }
      if (!clash) { clash = true; this.ev('clash', s.hex, s.fhex, s.owner, s.id); } if (b) { this.hurtFolk(b, v, s.owner); if (a) this.damageBuilding(b, a, s); } else { const q = a * this.counter(st.cls, x) * this.versus(st, x) * (x.prog > 0 && x.path.length ? 0.5 : 1); this.damageSquad(x, q, s.owner, st.cls, s); if (st.sweep && this.squads.has(s.id)) this.sweep(s, x, q * st.sweep, st); }
    }
  }
  stepSquads(dt) {
    const m = this.map;
    for (const s of [...this.squads.values()]) {
      if (!this.squads.has(s.id)) continue;
      const st = this.stats(s.owner, s.type);
      if (!s.path.length && s.prog > 0) s.prog = 0;
      if (s.in) { const b = this.squads.get(s.in); if (!b) { this.removeSquad(s, false); continue; } s.hex = b.hex; s.path = []; s.prog = 0; s.fight = 0; continue; }
      if (s.poi > this.t) { s.hp -= s.poiD * dt; this.countMen(s, st, s.poiBy); if (!this.squads.has(s.id)) continue; }
      if (s.ice > this.t || s.stun > this.t) { s.fight = 0; continue; }
      if (s.boss) { this.stepBoss(s, st, dt); continue; }
      if (s.type === 'ghost' && this.stepGhost(s, st, dt)) continue;
      s.cd = Math.max(0, s.cd - dt); if (s.parts) for (const t in s.parts) s.parts[t].cd = Math.max(0, s.parts[t].cd - dt); if (s.ferry) this.stepBoat(s, dt);
      if (s.auto && s.prog === 0 && (this.tick + s.id) % 5 === 0 && (!s.path.length || s.look >= 0 && this.players[s.owner].seen[s.look])) this.explore(s);
      let cmd = s.cmd;
      if (cmd.k === 'board' && s.prog === 0) {
        const b = this.squads.get(cmd.boat); if (!b || !b.ferry || b.ferry.st !== 'load') s.cmd = { k: 'idle' };
        else if (m.dist(s.hex, b.hex) <= 2 && !b.path.length && b.prog === 0) { for (const h of [s.hex, s.rsv]) if (h >= 0 && this.occ[h] === s.id) this.occ[h] = 0; s.rsv = -1; s.in = b.id; s.hex = b.hex; s.path = []; s.cmd = { k: 'in' }; s.fight = 0; b.ferry.wait.delete(s.id); this.ev('aboard', s.owner, s.id); continue; }
        else { s.repath -= dt; if (!s.path.length && s.repath <= 0) { s.repath = 1; this.pathTo(s, m.comp[b.ferry.c] === m.comp[s.hex] && m.dist(s.hex, b.ferry.c) > 0 ? b.ferry.c : b.ferry.w); } }
      }
      if (cmd.k === 'settle' && s.prog === 0 && !s.path.length) {
        s.repath -= dt; if (s.repath <= 0) { s.repath = 1; const p = this.players[s.owner]; if (m.dist(s.hex, cmd.hex) <= 1 && this.canSettle(p, cmd.hex) === true) { this.unpack(s, cmd.hex); continue; } s.tries = (s.tries || 0) + 1; if (s.tries > 6 || m.dist(s.hex, cmd.hex) <= 1) { s.cmd = { k: 'idle' }; s.goal = -1; this.ev('nosettle', s.owner, cmd.hex); } else this.setMove(s, cmd.hex, 'settle'); }
      }
      s.fight = s.fight && this.t - s.fight < 0.3 ? s.fight : 0;
      this.hitBack(s, st); cmd = s.cmd;
      // --- attacking a specific target
      if (cmd.k === 'attack') {
        const tgt = cmd.sid ? this.squads.get(cmd.sid) : this.buildings.get(cmd.bid);
        const lost = !tgt || tgt.in || cmd.v && !this.folk(tgt) || cmd.leash !== undefined && s.prog === 0 && m.dist(s.hex, cmd.leash) > (cmd.re ? 5 : 3); // guards do not run after somebody for ever
        if (lost) { s.cmd = { k: 'idle' }; s.path = s.prog > 0 ? s.path.slice(0, 1) : []; if (cmd.re && tgt && !tgt.in) s.calm = this.t + 6; if (cmd.leash !== undefined && s.prog === 0 && !s.then) this.setMove(s, cmd.leash); } // calm: it ran after somebody too far, now it lets go for a while
        else {
          const th = tgt.n !== undefined && m.dist(s.hex, tgt.n) < m.dist(s.hex, tgt.hex) ? tgt.n : cmd.sid ? tgt.hex : m.nearF(tgt.type, tgt.hex, s.hex); const inR = (cmd.sid ? m.dist(s.hex, th) : this.distB(s, tgt)) <= this.rangeOf(s) && !(cmd.sid && this.hiddenTo(tgt, s.owner));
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
        const peace = !(st.atk > 0) || s.auto;
        const free = this.hold(s); if (!free && !s.path.length) this.goFree(s);
        const tgt = !peace && (free || !s.path.length) ? this.findTarget(s) : null;
        if (tgt) { this.attack(s, tgt, dt); continue; }
        if (s.parts && free && !peace && !s.path.length) { const f = this.findTarget(s, this.farOf(s)); if (f) { this.attackMixed(s, f); if (f.b) continue; } } // the archers already shoot while the others go
        if (s.home && s.hex !== s.post && !s.path.length && (this.tick + s.id) % 10 === 0) this.setMove(s, s.post);
        // chase whoever hit us recently (archers out of reach)
        if (peace || s.path.length || st.cls === 'siege' || st.cls === 'shaman' || (this.tick + s.id) % 5) { if (!s.path.length) continue; } else {
          let x = s.hitBy && this.t - s.hitT < 1 ? this.squads.get(s.hitBy) : null; if (x && (x.in || m.dist(x.hex, s.hex) > 4)) x = null;
          const shore = h => !st.naval && m.passWater(h) && m.nb(h).some(q => m.comp[q] === m.comp[s.hex]); // somebody in the water who can be reached from the beach
          if (!x) { let bd = 9; for (const j of m.within(s.hex, s.home ? (this.isNight() ? 4 : 3) : this.rangeOf(s) + 1)) { let o = this.foeOn(s, j); if (o && !s.home && this.isNight() && m.dist(j, s.hex) > sightOf(UNITS[s.type], true) && !this.litBy(j, s.owner)) o = null; if (o && !(s.home && (o.type === 'scout' || o.type === 'ghost')) && !this.hiddenTo(o, s.owner) && m.dist(j, s.hex) < bd && (o.boss || m.comp[j] === m.comp[s.hex] || shore(j))) { bd = m.dist(j, s.hex); x = o; } } } // guards charge an enemy who comes close
          if (x && (x.boss || m.comp[x.hex] === m.comp[s.hex] || shore(x.hex))) { s.cmd = { k: 'attack', sid: x.id, leash: s.home ? s.post : s.hex }; s.repath = 0; }
        }
      }
      // --- movement
      if (s.path.length) {
        if (st.rideShoot && !s.parts) this.rideShot(s, st);
        const next = s.path[0], join = s.cmd.k === 'merge' ? this.squads.get(s.cmd.into) : null;
        if (s.prog === 0) { // checks happen before a step starts, so nobody is ever pushed back half way
          const foe = this.foeOn(s, next);
          if (foe) {
            const dest = s.path[s.path.length - 1]; s.path = [];
            if (s.cmd.k === 'attack') { if (st.atk > 0) s.cmd = { k: 'attack', sid: foe.id }; continue; }
            // on the march they go around an enemy; only when there is no other way they fight
            const pass = this.passFor(s), p = findPath(m, s.hex, dest, (i, f) => pass(i, f) && !this.foeOn(s, i), this.costFor(s)); if (p.length && !this.foeOn(s, p[0]) && m.dist(p[p.length - 1], dest) <= 1) s.path = p; else if (s.cmd.k === 'move' && st.atk > 0 && !s.auto) s.cmd = { k: 'attack', sid: foe.id }; else if (s.cmd.k === 'move' || s.cmd.k === 'retreat') s.cmd = { k: 'idle' };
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
        s.prog += this.speedOf(s) * FORM[s.form].spd * (s.cmd.k === 'retreat' ? 1.2 : 1) * dt / this.ground(s, next);
        if (s.prog >= 1) {
          if (this.occ[s.hex] === s.id) this.occ[s.hex] = 0;
          s.hex = next; s.rsv = -1; s.path.shift(); s.prog = 0; this.hold(s);
          if (s.path.length) continue;
          if (s.cmd.k === 'merge' && join && this.canJoin(s, join)) {
            if (join.hex !== s.hex) { if (!join.path.length && m.dist(join.hex, s.hex) < 20) this.setMove(s, join.hex, 'merge', { into: join.id }); if (!s.path.length) s.cmd = { k: 'idle' }; continue; }
            if (this.pour(s, join) > 0) { this.ev('merge', join.id, s.owner); if (s.count <= 0) { this.removeSquad(s, false); continue; } }
          }
          if (s.cmd.k === 'retreat' || s.cmd.k === 'merge') s.cmd = { k: 'idle' };
        }
      }
    }
  }
  stepSecond() {
    const m = this.map, dark = this.isNight();
    // what every team has seen (for scouts that explore by themselves)
    for (const [id, o, hex, r, bt] of [...[...this.squads.values()].map(s => [s.id, s.owner, s.hex, Math.max(...this.mixOf(s).map(([t]) => sightOf(UNITS[t], dark)))]), ...(this.tick % 50 ? [] : [...this.buildings.values()].map(b => [b.id, b.owner, b.hex, sightOf(BUILDINGS[b.type], dark), b.type]))]) { const seen = this.players[o].seen; for (const j of m.withinF(bt, hex, r)) seen[j] = 1; }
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
    for (const p of this.players) if (p.alive && !p.wild) { this.staff(p); if (p.ai && !p.idle) for (const b of this.buildings.values()) if (b.owner === p.id && this.needsCrew(b) && !b.crew.length && !b.self) { this.c_crew(p, { b: b.id, d: 1 }); break; } this.autoAssign(p); }
    this.rivals = this.players.filter(p => p.alive && !p.wild).length - 1; this.giftSecond(); this.spiritSecond(); this.lairSecond(); this.eventSecond();
    this.checkWin();
  }
  checkWin() {
    const real = this.players.filter(p => !p.wild), teams = new Set(real.filter(p => p.alive).map(p => p.team));
    const startTeams = new Set(real.map(p => p.team));
    const humansAlive = this.players.some(p => p.alive && p.human);
    const anyHuman = this.players.some(p => p.human);
    if (startTeams.size > 1 && teams.size <= 1) return this.finish([...teams][0], 'conquest');
    if (anyHuman && !humansAlive && real.filter(p => p.human).length === real.filter(p => !p.ai).length) {
      // all humans out: game over, best AI team wins
      const best = real.filter(p => p.alive).sort((a, b) => b.score - a.score)[0];
      return this.finish(best ? best.team : -1, 'conquest');
    }
    if (this.winMode === 'wonder') for (const p of this.players) if (p.alive && p.wonderHold >= WONDER_HOLD) return this.finish(p.team, 'wonder');
    if (this.winMode === 'score' && this.t >= MATCH_SECONDS) {
      const ts = {}; for (const p of real) ts[p.team] = (ts[p.team] || 0) + (p.alive ? p.score : 0);
      const best = Object.keys(ts).sort((a, b) => ts[b] - ts[a])[0];
      return this.finish(+best, 'score');
    }
  }
  finish(team, how) { this.over = { team, how, t: this.t }; this.ev('over', team, how); }

  // ---------- save and go on later, or on another phone ----------
  save() {
    const skip = new Set(['map', 'ai', 'evRnd', '_tv', 'lairs', 'events', 'netEvents', 'netOn', 'starts']), out = { lairs: this.lairs.map(b => b.id) };
    const enc = v => { if (v instanceof Map) return { $m: [...v].map(([k, x]) => [k, enc(x)]) }; if (v instanceof Set) return { $s: [...v] }; if (v instanceof Uint8Array) return { $b: v.join('') }; if (ArrayBuffer.isView(v)) return { $i: Array.from(v), w: v.BYTES_PER_ELEMENT }; if (Array.isArray(v)) return v.map(enc); if (v && typeof v === 'object') { const o = {}; for (const k in v) if (v[k] !== undefined) o[k] = enc(v[k]); return o; } return typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v; };
    for (const k in this) if (!skip.has(k)) out[k] = enc(this[k]); return out;
  }
  // args: the same as for a new match
  static load(args, data) {
    const S = new Sim({ ...args, aiFactory: null }), dec = v => { if (Array.isArray(v)) return v.map(dec); if (!v || typeof v !== 'object') return v; if (v.$m) return new Map(v.$m.map(([k, x]) => [k, dec(x)])); if (v.$s) return new Set(v.$s); if (v.$b !== undefined) return Uint8Array.from(v.$b, Number); if (v.$i) return v.w === 2 ? Int16Array.from(v.$i) : Int32Array.from(v.$i); const o = {}; for (const k in v) o[k] = dec(v[k]); return o; };
    for (const k in data) if (k !== 'lairs') S[k] = dec(data[k]); for (const h of S.cleared) S.map.terrain[h] = 'plains'; S.lairs = data.lairs.map(id => S.buildings.get(id)).filter(Boolean); S.evRnd = mulberry32((S.seed ^ S.tick) >>> 0); S.events = []; S.netEvents = []; S._tv = {};
    S.ai = new Map(); if (args.aiFactory) for (const p of S.players) if (p.ai) S.ai.set(p.id, args.aiFactory(S, p.id, p.ai)); return S;
  }
  oddPrice(b) { const u = usualPaid(this.players[b.owner].kingdom, b.type); return RES.some(k => (u[k] || 0) !== (b.paid[k] || 0)); }
  // ---------- snapshot ----------
  snapshot(key = 'local', withMap = false) {
    const r1 = v => Math.round(v * 10) / 10;
    const snap = {
      t: r1(this.t), over: this.over, tv: this.terrVer,
      p: this.players.map(p => [p.id, p.alive ? 1 : 0, p.age, p.ageUp ? r1(p.ageUp.t / p.ageUp.total) : -1,
        RES.map(k => Math.floor(p.res[k])), p.pop, p.cap, RESEARCH_IDS.map(k => p.research[k]),
        p.researching ? [p.researching.id, r1(p.researching.t / p.researching.total)] : 0,
        p.idle, p.rakyat, p.score, p.wonderHold, p.autoW ? 1 : 0, p.kills, Math.floor(p.sem), Math.max(0, r1(p.cool - this.t)), ...(BOSS_IDS.some(k => p.trophies[k]) ? [BOSS_IDS.map(k => p.strikes[k] ? Math.max(0, Math.ceil(p.strikes[k] - this.t)) : -1), BOSS_IDS.map(k => p.trophies[k] || 0)] : [])]),
      b: [...this.buildings.values()].map(b => [b.id, b.type, b.owner, b.hex, Math.round(100 * b.hp / b.maxHp), Math.round(100 * b.built), b.workers,
        b.queue.map(q => [q.u, q.n]), b.queue[0] ? r1(b.queue[0].t / b.queue[0].total) : b.cut > 0 ? r1(1 - b.cut / CLEAR.time) : 0, (b.hitT && this.t - b.hitT < 1 ? 1 : 0) + (b.rep > 0 ? 2 : 0) + (this.needsCrew(b) && b.crew.length && !this.crewAt(b) ? 4 : 0) + (this.needsCrew(b) && !b.crew.length && !b.self ? 16 : 0) + (b.scare > this.t ? 8 : 0) + (b.cut > 0 ? 32 : 0), ...(b.n !== undefined ? [b.n] : [])]),
      s: [...this.squads.values()].map(s => [s.id, s.owner, s.type, s.hex, s.path.length ? s.path[0] : -1, Math.round(s.prog * 100) / 100, s.count,
        Math.round(100 * s.hp / (s.boss ? s.full : this.fullHp(s) || 1)), s.cmd.k, s.form, s.fight ? (s.fhex ?? -1) : -1,
        s.path.length ? s.path[s.path.length - 1] : -1, s.path.length && !(s.ice > this.t || s.stun > this.t) ? this.speedOf(s) * FORM[s.form].spd : 0, ...(s.type === 'boat' ? [this.cargo(s).length] : s.type === 'scout' ? [s.auto ? 1 : 0] : s.in ? [s.in] : [0]), ...(s.path.length > 1 ? s.path.slice(1, 4) : [])]), // the last ones: where it goes after this step, so the picture never has to stop and wait
      f: [...this.buildings.values()].filter(b => b.rally >= 0).map(b => [b.id, b.rally]),
      cl: this.cleared,
      cp: this.lairs.filter(b => b.cp).map(b => [b.id, b.cp.o, Math.round(100 * b.cp.t / LAIR_TAKE)]),
      bs: Object.keys(this.boss).map(k => [k, this.boss[k].id, this.boss[k].id || !this.boss[k].next ? -1 : Math.max(0, Math.ceil(this.boss[k].next - this.t))]),
      mn: this.isMoon() ? 1 : 0, kp: this.players.map(p => p.keep || 0), cw: [...this.buildings.values()].filter(b => b.crew.length).map(b => [b.id, b.crew.length]),
      st: this.strikes.map(x => [x.k, x.by, x.to, x.hex, r1(x.t - this.t)]), rl: this.relic ? [this.relic.hex, this.relic.own] : 0,
      tr: this.trader ? [this.trader.hex, this.trader.u, this.trader.n, this.trader.gold, this.trader.t, this.trader.end, this.trader.path, this.trader.by] : 0,
      fx: [...this.squads.values()].map(s => [s.id, (s.poi > this.t ? 1 : 0) + (s.ward > this.t ? 2 : 0) + (s.ice > this.t ? 4 : 0) + (this.t - (s.busy ?? -9) < 1 ? 8 : 0) + (this.heroIn(s) && this.relic && this.relic.own === s.owner ? 16 : 0) + (s.sad > this.t ? 32 : 0) + (this.dim(s) ? 64 : 0) + (s.bless > this.t ? 128 : 0) + (s.snow > this.t ? 256 : 0) + (s.fade ? 512 : 0) + (s.stun > this.t ? 1024 : 0) + (this.inTrees(s) && !s.fight && this.t - (s.hitT || -9) >= 2 ? 2048 : 0)]).filter(a => a[1]),
      zn: this.zones.map(z => [z.hex, z.own, Math.ceil(z.t - this.t)]),
      mx: [...this.squads.values()].filter(s => s.parts).map(s => [s.id, this.mixOf(s)]),
      pd: [...this.buildings.values()].filter(b => b.paid && this.oddPrice(b)).map(b => [b.id, b.paid]),
      ev: key === 'net' ? this.netEvents : this.events,
    };
    if (withMap || this._tv[key] !== this.terrVer) { snap.o = Array.from(this.hexOwner); this._tv[key] = this.terrVer; }
    if (key === 'net') this.netEvents = []; else this.events = [];
    return snap;
  }
}
