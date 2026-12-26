// Giving orders without mistakes: taps that find the army near the finger, the chance to win, and one button that trains in the nearest building.
import { MIX, MIX_ICON, MAX_SQUAD, BUILDINGS, TRAINS, UNITS, RESEARCH_IDS, PLACE, unitStats, unitCost, unitNote, bldName, unitName, isBoss, BOSSES } from './data.js';
import { T } from './lang.js';
import { play } from './audio.js';
import { pic } from './pics.js';
import { odds } from './odds.js';

const PEACE = new Set(['wagon', 'boat', 'shaman', 'ghost', 'scout']), ORDER = ['berek', 'panah', 'kandang', 'pandai', 'mistik', 'pelabuhan', 'jeti', 'istana', 'kota'];
export const COMMAND = {
  // ---------- taps ----------
  // the army under or close to the finger: its number, or its men. The flag is above the men, so both are looked at
  armyAt(x, y, touch) {
    let best = null, bd = touch ? 30 : 18; for (const d of this.R.drawnSquads || []) {
      if (d.sx === undefined) continue; const q = d.q, own = q[1] === this.me_id; if (!own && !this.on.some(s => s[0] === q[0])) continue; const f = this.R.onView(d.lx ?? d.x, d.lz ?? d.z); if (!f[2]) continue;
      const top = d.sy - (own ? 12 : 0), bot = Math.max(top, f[1]), dy = y < top ? top - y : y > bot ? y - bot : 0, dx = Math.max(0, Math.abs(x - (y < top + 14 ? d.sx : f[0])) - 14), l = Math.hypot(dx, dy) - (this.sel.length && this.foe(q[1]) ? 4 : 0); if (l < bd) { bd = l; best = q; } // a little help for the enemy when an attack is being chosen
    }
    return best && this.on.find(s => s[0] === best[0]) || null;
  },
  // the round sign above a building
  pinAt(x, y, touch) { let best = null, bd = touch ? 7 : 3; for (const [px, py, r, b] of this.R.pins || []) { const l = Math.hypot(x - px, y - py) - r; if (l < bd) { bd = l; best = b; } } return best && this.bld(best); },
  attack(s) {
    const n = this.R.odds && this.R.odds.get(s[0]); this.send({ type: 'order', sq: this.sel.slice(), hex: s[3], sid: s[0] }); this.R.pingTarget(s[3], 0xff5a4a); this.R.aimed = { id: s[0], t: this.R.time + 4 }; play('order');
    this.toast(`⚔️ ${T('Attack', 'Serang')}: ${this.armyName(s)}${n === undefined ? '' : ` <b class="${n >= 50 ? 'win' : 'lose'}">${n}%</b>`}`); this.select([]);
  },
  armyName(s) { const k = this.meta.players[s[1]].kingdom, M = this.mixOf(s); return isBoss(s[2]) ? unitName(k, s[2], 0) : M.length > 1 ? M.map(([t, n]) => (MIX_ICON[t] || '') + n).join(' ') : (s[6] > 1 ? s[6] + ' ' : '') + unitName(k, s[2], this.P[s[1]].age); },
  // ---------- who would win ----------
  watchOdds() {
    const now = performance.now(), key = this.sel.join(); if (key === this._ok && now - this._ot < 450) return; this._ok = key; this._ot = now; const S = this.sel.map(id => this.squad(id)).filter(s => s && s[8] !== 'in' && !PEACE.has(s[2])), out = new Map(); this.R.odds = out; if (!S.length) return;
    const face = s => { const p = this.P[s[1]]; return { k: this.meta.players[s[1]].kingdom, age: p.age, mil: p.research.mil, form: s[9], hp: s[7] / 100, mix: this.mixOf(s) }; }, mine = S.map(face), swim = S.some(s => UNITS[s[2]].naval), land = S.some(s => !UNITS[s[2]].naval);
    for (const s of this.on) if (this.foe(s[1]) && !PEACE.has(s[2]) && this.R.seen(s[3]) && this.onScreen(...this.map.world(s[3])) && (UNITS[s[2]].naval ? swim : land)) out.set(s[0], odds(mine, [face(s)]));
  },
  // ---------- which army is this ----------
  weakTo(t) { return { spear: T('weak to archers', 'lemah pada pemanah'), cavalry: T('weak to spears', 'lemah pada tombak'), archer: T('weak to cavalry', 'lemah pada berkuda'), siege: T('weak against soldiers', 'lemah pada askar') }[t] || ''; },
  // pictures of everybody in the chosen armies
  armyPics(L) {
    const sum = new Map(); for (const s of L) for (const [t, n] of this.mixOf(s)) sum.set(t, (sum.get(t) || 0) + n); const K = [...sum].sort((a, b) => b[1] * (MIX[b[0]] || 1) - a[1] * (MIX[a[0]] || 1)), one = K.length === 1; if (one) return this.picture(K[0][0], true).replace('<img', '<img class="who"');
    return `<span class="whos">${K.slice(0, 5).map(([t, n]) => `<span title="${this.uName(t)}">${this.picture(t, true)}<b>${n}</b></span>`).join('')}${K.length > 5 ? '<em>…</em>' : ''}</span>`;
  },
  armyRole(L) { const ts = new Set(L.flatMap(s => this.mixOf(s).map(x => x[0]))); if (ts.size !== 1) return ''; const t = [...ts][0], w = this.weakTo(t); return this.unitLine(t).split(' · ')[0] + (w ? ' · ' + w : ''); },
  foePic(s) { const p = this.meta.players[s[1]], t = this.mixOf(s).slice().sort((a, b) => b[1] - a[1])[0][0], u = isBoss(s[2]) ? '' : pic(p.kingdom, t, this.P[s[1]].age, p.color, true); return u ? `<img class="who" alt="" src="${u}">` : ''; },
  // ---------- train anywhere ----------
  // the finished building of this kind that is nearest to the middle of the screen. A full one is passed over when another has room
  nearestOf(type) { const c = this.R.target, m = this.map, L = this.snap.b.filter(b => b[1] === type && b[2] === this.me_id && b[5] >= 100).map(b => { const [x, z] = m.world(b[3]); return [Math.hypot(x - c.x, z - c.z) + (b[7].length >= 5 ? 1000 : 0), b]; }).sort((a, b) => a[0] - b[0]); return L.length ? L[0][1] : null; },
  openTrain() {
    const seen = new Set(), kinds = [...ORDER, ...Object.keys(TRAINS).filter(t => !ORDER.includes(t))]; let c = ''; const at = {};
    for (const type of kinds) { const b = this.nearestOf(type); if (!b) continue; for (const u of TRAINS[type]) { if (seen.has(u)) continue; seen.add(u); at[u] = b[0]; c += this.unitCard(b, u, 't-'); } }
    for (const type of ['berek', 'panah', 'kandang']) if (!this.countMine(type)) c += `<div class="card mini locked"><div class="t">${bldName(this.kingdom(), type)}</div><div class="why">${T('Not built yet', 'Belum dibina')}</div></div>`;
    this.openPanel('train', this.barHtml(T('Train', 'Latih'), `<span class="note">${T('in the building nearest to your view', 'di bangunan paling dekat dengan pandangan anda')}</span>`) + `<div class="cards">${c}</div>`);
    this.bindPanel({ train: d => this.trainAt(at[d.u], d.u, +d.n), cancel: d => this.send({ type: 'cancel', b: at[d.u], u: d.u }) });
  },
};
