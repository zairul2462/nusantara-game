// AI kingdoms. Run inside the host simulation and act only through sim.command().
import { posMax, landGain, BUILDINGS, RESEARCH_IDS, AGE_UP, UNITS, boatCap, MAGIC, SEM, unitStats, LOOT_FROM, LAIRS, isLair, TRAINS, BOSS_IDS } from './data.js';

const LEVELS = {
  easy:   { think: 3.0, rakyat: [14, 20, 26, 30], attackAt: 45, firstAttack: 600, army: 0.55, mix: false },
  normal: { think: 1.6, rakyat: [20, 30, 40, 48], attackAt: 70, firstAttack: 420, army: 0.8, mix: true },
  hard:   { think: 1.0, rakyat: [22, 34, 44, 52], attackAt: 60, firstAttack: 270, army: 1, mix: true, twoSides: true },
};
const ECO = [['sawah', 'food', 0.36], ['kayu', 'wood', 0.3], ['emas', 'gold', 0.24], ['besi', 'iron', 0.1]];

export function makeAI(sim, pid, level) { return new AI(sim, pid, LEVELS[level] || LEVELS.normal); }

class AI {
  constructor(sim, pid, L) { this.sim = sim; this.pid = pid; this.L = L; this.timer = Math.random() * L.think; this.wave = 0; this.attacking = false; this.target = null; }
  get p() { return this.sim.players[this.pid]; }
  cmd(c) { this.sim.command(this.pid, c); }
  update(dt) {
    this.timer -= dt; if (this.timer > 0) return; this.timer = this.L.think;
    const p = this.p; if (!p.alive) return;
    try { this.think(); } catch (e) { console.warn('AI error', e); }
  }
  mine(type) { return [...this.sim.buildings.values()].filter(b => b.owner === this.pid && (!type || b.type === type)); }
  squads() { return [...this.sim.squads.values()].filter(s => s.owner === this.pid); }
  istana() { return this.mine('istana')[0]; }
  build(type, prefer) {
    const sim = this.sim, m = sim.map, p = this.p; const home = this.istana(); if (!home) return false;
    if (sim.canBuildType && false) return false;
    let best = -1, bs = 1e9;
    for (let i = 0; i < m.n; i++) {
      if (sim.hexOwner[i] !== this.pid) continue;
      const ok = sim.canBuild(p, type, i); if (ok !== true) { if (ok === 'Not enough resources' || ok === 'Needs research') return false; continue; }
      let sc = m.dist(i, home.hex);
      if (prefer === 'far') sc = -sc;
      if (type === 'menara' || type === 'kubu') sc = Math.abs(sc - 3);
      if (type === 'pos') sc -= landGain(m, sim.hexOwner, i) * 1.5;
      if (p.kingdom === 'khmer' && type === 'sawah' && m.nb(i).some(j => m.isWater(j))) sc -= 3; // rice beside water gives more
      if (sim.occ[i]) sc += 2; if (m.terrain[i] === 'forest' || m.terrain[i] === 'jungle') sc += 6; // clears trees only when the open land is full
      sc += Math.random() * 0.5;
      if (sc < bs) { bs = sc; best = i; }
    }
    if (best < 0) return false;
    this.cmd({ type: 'build', b: type, hex: best }); return true;
  }
  freeLand() { const sim = this.sim, m = sim.map; let n = 0; for (let i = 0; i < m.n; i++) if (sim.hexOwner[i] === this.pid && !sim.bocc[i] && !m.sloped(i) && !m.deposit[i] && (m.terrain[i] === 'plains' || m.terrain[i] === 'hills')) n++; return n; }
  underConstruction(type) { return this.mine(type).some(b => b.built < 1); }
  think() {
    const sim = this.sim, p = this.p, L = this.L; const home = this.istana(); if (!home) return;
    const res = p.res;
    const age = p.age;
    const threat = this.enemiesInLand();
    const house = this.mine('mistik').find(b => b.built >= 1); if (age >= 1 && !this.mine('mistik').length) this.build('mistik');
    if (house && !sim.shamanOf(this.pid) && !house.queue.length && sim.canTrain(p, house, 'shaman', 1) === true) this.cmd({ type: 'train', b: house.id, u: 'shaman', n: 1 });
    // --- age up / research (the core of Rise of Nations style play)
    if (sim.canAgeUp(p) === true) this.cmd({ type: 'ageup' });
    if (!p.researching && !p.ageUp && this.mine('balai').some(b => b.built >= 1)) {
      const order = ['trade', 'mil', 'civic', 'sci'];
      const want = order.map(k => [k, p.research[k]]).filter(([k, l]) => l < Math.min(3, age + 1)).sort((a, b) => a[1] - b[1]);
      for (const [k] of want) { if (sim.canResearch(p, k) === true && this.saving() !== 'research-block') { this.cmd({ type: 'research', id: k }); break; } }
    }
    // --- villagers
    const wantRak = L.rakyat[age] + 3; // three more: the builders
    const istQ = home.queue.length;
    if (p.rakyat < wantRak && istQ < 2 && p.cap - p.pop >= 2) this.cmd({ type: 'train', b: home.id, u: 'rakyat', n: Math.min(5, wantRak - p.rakyat, p.cap - p.pop) });
    // --- houses
    if (p.cap - p.pop < 8 && p.cap < 250 && !this.underConstruction('rumah')) this.build('rumah');
    // --- balai early
    if (p.rakyat >= 6 && !this.mine('balai').length) this.build('balai');
    // --- economy buildings
    let free = 0; for (const b of this.mine()) if (b.built >= 1) free += (BUILDINGS[b.type].slots || 0) - b.workers;
    const building = this.mine().filter(b => b.built < 1 && BUILDINGS[b.type].slots).length;
    if (free + building * 3 < 3 + Math.max(0, p.idle - p.keep)) {
      const slots = {}; let tot = 0;
      for (const b of this.mine()) { const d = BUILDINGS[b.type]; if (d.slots && d.prod) { const k = Object.keys(d.prod)[0]; slots[k] = (slots[k] || 0) + d.slots; tot += d.slots; } }
      const opts = ECO.map(([t, k, share]) => [t, (slots[k] || 0) / Math.max(1, tot) - share]).sort((a, b) => a[1] - b[1]);
      for (const [t] of opts) if (this.build(t)) break;
      if (this.p.res.wood < 60 && !this.mine('kayu').length) this.build('kayu');
    }
    // --- make sure every resource has a building
    if (p.research.trade >= 1 && !this.mine('besi').length) this.build('besi');
    if (res.wood < 150 && this.mine('kayu').length < 2 + age) this.build('kayu');
    // --- key buildings
    if (this.mine('balai').length && !this.mine('berek').length) this.build('berek');
    if (age >= 0 && p.rakyat >= 12 && !this.mine('panah').length) this.build('panah');
    if (p.research.mil >= 1 && !this.mine('kandang').length) this.build('kandang');
    if (p.research.trade >= 1 && !this.mine('pasar').length) this.build('pasar');
    if (p.research.civic > this.mine('kota').length && res.wood > 200) this.buildKota();
    if (this.mine('berek').length && res.wood > 180 && res.gold > 80 && this.mine('pos').length < posMax(age) && !this.underConstruction('pos') && this.freeLand() < 9) this.build('pos');
    if (p.research.sci >= 1 && this.mine('menara').length < 1 + age) this.build('menara');
    if (p.research.mil >= 2 && !this.mine('pandai').length) this.build('pandai');
    if (p.research.sci >= 1 && !this.mine('pelabuhan').length && Math.random() < 0.3) this.build('pelabuhan');
    if (sim.winMode === 'wonder' && age >= 2 && p.research.sci >= 2 && !this.mine('wonder').length) this.build('wonder');
    if (!threat && Math.random() < 0.3) this.cmd({ type: 'repair', all: true });
    // --- trade extra stock
    if (this.mine('pasar').some(b => b.built >= 1)) {
      if (res.food > 700) this.cmd({ type: 'trade', kind: 'sellFood' });
      if (res.wood < 300 && res.gold > 300) this.cmd({ type: 'trade', kind: 'buyWood' });
      if (res.food < 400 && res.gold > 300) this.cmd({ type: 'trade', kind: 'buyFood' });
      const need = p.age < 3 && AGE_UP[p.age].cost; // swap spare gold for what the next age still needs
      if (need && res.gold > need.gold + 120) { if (res.food < need.food) this.cmd({ type: 'trade', kind: 'buyFood' }); else if (res.wood < need.wood) this.cmd({ type: 'trade', kind: 'buyWood' }); }
      if (res.wood > 1500) this.cmd({ type: 'trade', kind: 'sellWood' });
      if (res.iron < 120 && res.gold > 400 && age >= 1) this.cmd({ type: 'trade', kind: 'buyIron' });
    }
    this.rebalance();
    // --- army
    this.trainArmy(threat);
    this.manageArmy(threat);
    if (age >= 1) this.spirits(threat);
    this.greatPowers();
  }
  // use a power on the weakest palace, and buy from the trader when rich
  greatPowers() {
    const sim = this.sim, p = this.p, k = BOSS_IDS.find(b => sim.powReady(p, b));
    if (k && Math.random() < 0.12) { const L = sim.players.filter(q => !q.wild && q.alive && sim.enemies(q.id, this.pid)).map(q => [q, sim.palaceOf(q.id)]).filter(a => a[1]).sort((a, b) => (a[1].struck ? 0 : 1) - (b[1].struck ? 0 : 1) || a[1].hp / a[1].maxHp - b[1].hp / b[1].maxHp || b[0].score - a[0].score)[0]; if (L && !sim.strikes.some(x => x.to === L[0].id)) this.cmd({ type: 'strike', k, to: L[0].id }); }
    const T = sim.trader; if (T && T.by < 0 && this.L.mix && p.res.gold > T.gold + 200 && Math.random() < 0.05) this.cmd({ type: 'buy' });
  }
  // the shaman, his power, ghosts and ward posts
  spirits(threat) {
    const sim = this.sim, m = sim.map, p = this.p, M = MAGIC[p.kingdom], home = this.istana(), sh = sim.shamanOf(this.pid); if (!M || !home) return;
    if (this.mine('tiang').length < p.age && p.res.wood > 200 && !this.underConstruction('tiang')) this.build('tiang');
    if (!sh) return;
    if (p.sem >= M.cost && p.cool <= sim.t) for (const j of m.within(sh.hex, SEM.reach)) { const s = sim.squads.get(sim.occ[j]); if (!s || s.hex !== j) continue; if (M.foe ? sim.enemies(s.owner, this.pid) && s.count >= 3 && !sim.hiddenTo(s, this.pid) : s.owner === this.pid && s.count >= 4 && s.fight) { this.cmd({ type: 'power', hex: j }); break; } }
    if (threat || !sim.isMoon() && p.sem < M.ghost + 10 || sim.ghostsOf(this.pid) >= SEM.most || Math.random() > (sim.isMoon() ? 0.4 : 0.12) * this.L.army) return; // now and then a thief
    const want = LOOT_FROM[unitStats(p.kingdom, 'ghost').steal], list = [...sim.buildings.values()].filter(b => sim.enemies(b.owner, this.pid) && b.built >= 1 && b.n === undefined && !isLair(b.type)).sort((a, b) => want.includes(b.type) - want.includes(a.type) || m.dist(a.hex, home.hex) - m.dist(b.hex, home.hex));
    for (const b of list.slice(0, 12)) { const h = m.within(b.hex, 2).find(i => sim.canSummon(p, i) === true); if (h !== undefined) { this.cmd({ type: 'summon', hex: h }); return; } }
  }
  rebalance() { // give new mines and gardens workers taken from the most staffed building
    const p = this.p; const prodB = this.mine().filter(b => b.built >= 1 && BUILDINGS[b.type].prod);
    const empty = prodB.filter(b => b.workers < Math.min(2, BUILDINGS[b.type].slots));
    if (!empty.length) return;
    const res = p.res; const rich = (b) => { const k = Object.keys(BUILDINGS[b.type].prod)[0]; return res[k]; };
    const donors = prodB.filter(b => b.workers > 2).sort((a, b) => rich(b) - rich(a) || b.workers - a.workers);
    const d = donors[0]; if (!d) return;
    this.cmd({ type: 'workers', b: d.id, d: -1 }); this.cmd({ type: 'workers', b: empty[0].id, d: 1 });
  }
  saving() {
    const p = this.p; if (p.age >= 3) return null;
    const need = RESEARCH_IDS.filter(k => p.research[k] >= p.age + 1).length;
    if (need >= 2 && !p.ageUp) return 'age';
    return null;
  }
  trainArmy(threat) {
    const sim = this.sim, p = this.p, L = this.L; const res = p.res;
    const saving = this.saving();
    const rich = res.food > 160 && (res.gold > 90 || res.wood > 120);
    if (!threat && saving === 'age') { const c = AGE_UP[p.age].cost; for (const k in c) if (res[k] < c[k] + 40) return; }
    if (!threat && p.rakyat < L.rakyat[p.age] * 0.6) return;
    // keep gold for research and ageing (Rise of Nations style: tech first)
    const resLv = RESEARCH_IDS.reduce((x, k) => x + p.research[k], 0);
    if (!threat && sim.t < 900 && resLv < (p.age + 1) * 2 && res.gold < 250) return;
    if (Math.random() > L.army) return;
    this.dbgTrain = (this.dbgTrain || 0) + 1;
    const counts = {}; for (const s of this.squads()) for (const [t, n] of sim.mixOf(s)) counts[t] = (counts[t] || 0) + n;
    const mix = [['sword', 0.3, 'berek'], ['spear', 0.22, 'berek'], ['archer', 0.3, 'panah'], ['cavalry', 0.18, 'kandang']];
    let tot = 1; for (const [t] of mix) tot += counts[t] || 0;
    // counter the enemy's main class (normal / hard)
    if (L.mix) {
      const ec = {}; for (const s of sim.squads.values()) if (sim.enemies(s.owner, this.pid) && s.owner !== sim.wild) for (const [t, n] of sim.mixOf(s)) ec[t] = (ec[t] || 0) + n;
      const top = Object.keys(ec).sort((a, b) => ec[b] - ec[a])[0];
      const cnt = { cavalry: 'spear', archer: 'cavalry', spear: 'archer', sword: 'archer' }[top];
      if (cnt) for (const row of mix) if (row[0] === cnt) row[1] += 0.2;
    }
    mix.sort((a, b) => ((counts[a[0]] || 0) / tot - a[1]) - ((counts[b[0]] || 0) / tot - b[1]));
    for (const [u, , at] of mix) {
      const b = this.mine(at).find(x => x.built >= 1 && x.queue.length < 2); if (!b) continue;
      const n = 5; if (sim.canTrain(p, b, u, n) === true) { this.cmd({ type: 'train', b: b.id, u, n }); break; }
    }
    const pan = this.mine('pandai').find(x => x.built >= 1 && x.queue.length < 1);
    if (pan) {
      if (sim.canTrain(p, pan, 'mecha', 1) === true) this.cmd({ type: 'train', b: pan.id, u: 'mecha', n: 1 });
      else if ((counts.siege || 0) < 3 && sim.canTrain(p, pan, 'siege', 1) === true) this.cmd({ type: 'train', b: pan.id, u: 'siege', n: 1 });
    }
    const home = this.istana();
    const house = this.mine('mistik').find(b => b.built >= 1); if (house && !house.queue.length && sim.canTrain(p, house, 'hero', 1) === true && p.res.gold > 400) this.cmd({ type: 'train', b: house.id, u: 'hero', n: 1 });
    for (const b of this.mine()) if (isLair(b.type) && TRAINS[b.type] && !b.queue.length && Math.random() < 0.25) { const u = TRAINS[b.type][0], n = UNITS[u].maxSquad <= 3 ? 1 : 5; if (sim.canTrain(p, b, u, n) === true) { this.cmd({ type: 'train', b: b.id, u, n }); break; } }
    if (home && !counts.scout && sim.t > 20 && sim.t < 400 && sim.canTrain(p, home, 'scout', 1) === true) this.cmd({ type: 'train', b: home.id, u: 'scout', n: 1 });
  }
  enemiesInLand() {
    const sim = this.sim; const list = [];
    for (const s of sim.squads.values()) if (sim.enemies(s.owner, this.pid) && sim.hexOwner[s.hex] === this.pid && !sim.hiddenTo(s, this.pid) && sim.spots(s, this.pid)) list.push(s);
    return list.length ? list : null;
  }
  manageArmy(threat) {
    const sim = this.sim, m = sim.map, L = this.L; const home = this.istana();
    const army = this.squads().filter(s => UNITS[s.type].atk > 0 && !['scout', 'ship', 'duyung', 'shaman', 'ghost'].includes(s.type));
    for (const w of this.squads()) if (w.type === 'wagon' && w.cmd.k === 'idle' && !w.in) { const h = this.townSpot(w.hex); if (h >= 0) sim.settle(w, h); } // try another place
    // merge small idle squads at home
    const idleHome = army.filter(s => s.cmd.k === 'idle' && !s.path.length && m.dist(s.hex, home.hex) <= 4);
    for (const s of idleHome) {
      if (s.count >= 15) continue;
      const fits = o => sim.canJoin(s, o) && sim.roomIn(o) + sim.roomIn(s) <= sim.capOf(o) && o.id < s.id && m.dist(o.hex, s.hex) <= 3, slow = o => sim.mixOf(o).some(x => x[0] === 'siege');
      const mate = idleHome.find(o => fits(o) && o.type === s.type) || L.mix && s.count <= 10 && !slow(s) && idleHome.find(o => fits(o) && !slow(o)); // the clever ones also mix what is left of small squads
      if (mate) { this.cmd({ type: 'order', sq: [s.id], hex: mate.hex }); break; }
    }
    // defend
    if (threat) {
      const tgt = threat.sort((a, b) => m.dist(a.hex, home.hex) - m.dist(b.hex, home.hex))[0];
      const near = army.filter(s => m.dist(s.hex, tgt.hex) <= 10 && (s.cmd.k === 'idle' || (this.attacking === false)));
      if (near.length) this.cmd({ type: 'order', sq: near.map(s => s.id), hex: tgt.hex });
      return;
    }
    const soldiers = army.reduce((a, s) => a + s.count, 0);
    if (this.attacking) {
      const alive = army.filter(s => this.waveIds.has(s.id));
      const left = alive.reduce((a, s) => a + s.count, 0);
      const tb = this.target && sim.buildings.get(this.target);
      if (left < this.waveSize * 0.25) { this.attacking = false; this.cmd({ type: 'retreat', sq: alive.map(s => s.id) }); return; }
      if (!tb) {
        const nt = this.pickTarget(alive[0] ? alive[0].hex : home.hex);
        if (!nt) { this.attacking = false; return; }
        this.target = nt.id;
        this.cmd({ type: 'order', sq: alive.map(s => s.id), hex: nt.hex });
      } else {
        const idle = alive.filter(s => s.cmd.k === 'idle' && !s.fight && !s.in);
        if (idle.length) this.cmd({ type: 'order', sq: idle.map(s => s.id), hex: tb.hex });
      }
      return;
    }
    if (this.raid) { // on the way to a boss
      const b = sim.squads.get(this.raid.id), men = army.filter(s => this.raid.ids.has(s.id)), n = men.reduce((a, s) => a + s.count, 0);
      if (!b || sim.t > this.raid.end || n < this.raid.n * 0.3 && b.hp > b.full * 0.12) { this.raid = null; if (men.length) this.cmd({ type: 'retreat', sq: men.map(s => s.id) }); }
      else { const idle = men.filter(s => s.cmd.k === 'idle' && !s.fight); if (idle.length) this.cmd({ type: 'order', sq: idle.map(s => s.id), hex: b.hex }); return; }
    } else if (L.mix && soldiers >= 62 && Math.random() < 0.12) {
      const b = [...sim.squads.values()].filter(s => s.boss && !this.p.strikes[s.boss] && m.nb(s.hex).some(j => m.comp[j] === m.comp[home.hex]) && m.dist(s.hex, home.hex) <= 24).sort((x, y) => x.hp / x.full - y.hp / y.full || m.dist(x.hex, home.hex) - m.dist(y.hex, home.hex))[0];
      if (b) { const men = army.filter(s => !s.in); this.raid = { id: b.id, ids: new Set(men.map(s => s.id)), n: men.reduce((a, s) => a + s.count, 0), end: sim.t + 150 }; this.cmd({ type: 'order', sq: men.map(s => s.id), hex: b.hex }); return; }
    }
    if (this.hunt) { // on the way to a wild place
      const b = sim.buildings.get(this.hunt.id), men = army.filter(s => this.hunt.ids.has(s.id)), n = men.reduce((a, s) => a + s.count, 0);
      if (!b || b.owner === this.pid || sim.t > this.hunt.end || n < this.hunt.n * 0.35) { this.hunt = null; if (men.length) this.cmd({ type: 'retreat', sq: men.map(s => s.id) }); }
      else { const g = [...sim.squads.values()].find(s => s.home === b.id && UNITS[s.type].naval), idle = men.filter(s => s.cmd.k === 'idle' && !s.fight && (g || m.dist(s.hex, b.hex) > 1)); if (idle.length) this.cmd({ type: 'order', sq: idle.map(s => s.id), hex: g ? g.hex : b.hex }); return; } // mermaids guard from the water: beat them first
    } else if (sim.t > L.firstAttack * 0.6 && soldiers >= 22 && Math.random() < 0.15) {
      const b = sim.lairs.filter(b => sim.enemies(b.owner, this.pid) && m.comp[b.hex] === m.comp[home.hex] && m.dist(b.hex, home.hex) <= 16).sort((x, y) => m.dist(x.hex, home.hex) - m.dist(y.hex, home.hex))[0];
      if (b) { const men = army.filter(s => !s.in && s.type !== 'siege').sort((x, y) => y.count - x.count).slice(0, 4); this.hunt = { id: b.id, ids: new Set(men.map(s => s.id)), n: men.reduce((a, s) => a + s.count, 0), end: sim.t + 100 }; this.cmd({ type: 'order', sq: men.map(s => s.id), hex: b.hex }); return; }
    }
    const need = L.attackAt * (1 + this.wave * 0.25) * (L.mix && sim.isNight() ? 0.8 : 1); // the better ones like to come in the dark
    if (sim.t > L.firstAttack && soldiers >= Math.min(need, 160)) {
      const tgt = this.pickTarget(home.hex); if (!tgt) return;
      let send = army.filter(s => !s.in);
      if (m.comp[tgt.hex] !== m.comp[home.hex]) { // over the water: boats first
        const pier = this.mine('jeti').find(b => b.built >= 1) || this.mine('pelabuhan').find(b => b.built >= 1), boats = this.squads().filter(s => s.type === 'boat').length, want = Math.min(UNITS.boat.max, Math.ceil(send.length / boatCap(this.p.kingdom)));
        if (!pier) { if (!this.mine('jeti').length) this.build('jeti'); return; }
        if (boats < want) { if (!pier.queue.length && sim.canTrain(this.p, pier, 'boat', 1) === true) this.cmd({ type: 'train', b: pier.id, u: 'boat', n: 1 }); if (!boats || sim.t < L.firstAttack + 240) return; }
        send = send.sort((a, b) => b.count - a.count).slice(0, boats * boatCap(this.p.kingdom));
      }
      this.attacking = true; this.wave++; this.target = tgt.id; this.waveIds = new Set(send.map(s => s.id)); this.waveSize = send.reduce((a, s) => a + s.count, 0);
      if (L.twoSides && send.length >= 4) {
        const half = Math.floor(send.length / 2);
        const flank = m.nb(tgt.hex).filter(i => m.passLand(i)).sort((a, b) => m.dist(b, home.hex) - m.dist(a, home.hex))[0];
        this.cmd({ type: 'order', sq: send.slice(0, half).map(s => s.id), hex: tgt.hex });
        this.cmd({ type: 'order', sq: send.slice(half).map(s => s.id), hex: flank !== undefined ? flank : tgt.hex });
      } else this.cmd({ type: 'order', sq: send.map(s => s.id), hex: tgt.hex });
    }
  }
  pickTarget(fromHex) {
    const sim = this.sim, m = sim.map; let best = null, bd = 1e9;
    for (const b of sim.buildings.values()) {
      if (!sim.enemies(b.owner, this.pid) || isLair(b.type)) continue;
      const pri = b.type === 'istana' ? 0 : BUILDINGS[b.type].city ? -2 : 4;
      const d = m.dist(fromHex, b.hex) + pri + (m.comp[b.hex] === m.comp[fromHex] ? 0 : 30);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
  // a good place for a new town: free land not far from home, with things to work on around it
  townSpot(from) {
    const sim = this.sim, m = sim.map, p = this.p, home = this.istana(); if (!home) return -1; let best = -1, bs = -1e9;
    for (let i = 0; i < m.n; i++) {
      const dh = m.dist(i, home.hex); if (dh < 4 || dh > 9 || m.comp[i] !== m.comp[from] || sim.canSettle(p, i) !== true) continue;
      let sc = 0; for (const j of m.within(i, 2)) { if (sim.hexOwner[j] >= 0 && sim.hexOwner[j] !== this.pid) sc -= 6; else if (sim.hexOwner[j] === -1 && m.passLand(j)) sc += 1; if (m.deposit[j]) sc += 2; if (m.terrain[j] === 'jungle' || m.terrain[j] === 'forest') sc += 0.5; }
      sc -= dh * 0.8; if (sc > bs) { bs = sc; best = i; }
    }
    return best;
  }
  buildKota() { const home = this.istana(), sim = this.sim; if (sim.countB(this.pid, 'kota') >= this.p.research.civic) return; const h = this.townSpot(home.hex); if (h >= 0 && sim.canBuild(this.p, 'kota', h) === true) this.cmd({ type: 'build', b: 'kota', hex: h }); }
}
