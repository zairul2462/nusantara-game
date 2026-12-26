// Find and lead armies in a war: banners that can be dragged, one tap for everybody, marks at the edge of the screen.
import { MIX, MIX_ICON, MAX_SQUAD, UNITS } from './data.js';
import { T } from './lang.js';
import { play, audioUnlock } from './audio.js';

const $ = (id) => document.getElementById(id);
const NO_ARMY = new Set(['scout', 'shaman', 'ghost', 'wagon', 'boat']), ICONS = { ...MIX_ICON, boat: '⛵', scout: '👁', shaman: '🔮', wagon: '🏰', mecha: '🤖' };
const iconOf = t => ICONS[t] || (UNITS[t] && UNITS[t].naval ? '🚢' : '⚔️');
const PANES = ['resBar', 'banners', 'topRight', 'ranks', 'ranksOpen', 'mapBox', 'actions', 'tools', 'panel', 'buildBar', 'tip'];

export const ARMIES = {
  bindBanners() {
    const bl = $('bannerList'); bl.innerHTML = ''; this.hurtAt = new Map(); this.hpWas = new Map(); this.bd = null;
    for (let i = 0; i < 10; i++) {
      const b = document.createElement('button'); b.className = 'banner'; b.innerHTML = '<u></u><span></span><em></em><small></small>'; let hold = null, held = false, from = null;
      const stop = () => { clearTimeout(hold); from = null; this.dragEnd(); };
      b.onpointerdown = e => { if (e.button) return; audioUnlock(); held = false; from = [e.clientX, e.clientY]; b.setPointerCapture(e.pointerId); hold = setTimeout(() => { held = true; if (this.sel.length && !this.bd) this.assignGroup(i); }, 550); };
      b.onpointermove = e => { if (!from || held) return; if (!this.bd) { if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 9 || !this.groups[i].length) return; clearTimeout(hold); this.dragStart(i); } this.dragMove(e.clientX, e.clientY); };
      b.onpointerup = e => { if (!from) return; const d = this.bd; if (d) { this.dragMove(e.clientX, e.clientY); stop(); this.dragDrop(d); } else { stop(); if (!held) this.tapBanner(i); } };
      b.onpointercancel = stop; bl.appendChild(b);
    }
    $('bAll').onclick = () => { audioUnlock(); this.tapAll(); };
  },
  // ---------- drag a banner: on another banner = one army, on the land or the small map = go there ----------
  dragStart(i) { const g = document.createElement('div'); g.id = 'bDrag'; document.body.append(g); this.bd = { i, g, to: null }; $('bannerList').children[i].classList.add('lift'); play('click'); },
  dragMove(x, y) {
    const d = this.bd; if (!d) return; const el = document.elementFromPoint(x, y), bs = [...$('bannerList').children], j = bs.indexOf(el && el.closest('.banner')); d.to = null; let hex = -1, text = '';
    if (j >= 0) { if (j !== d.i && this.groups[j].length) { d.to = { j }; text = T('Join ', 'Gabung ') + (j + 1); } }
    else if (el && el.id === 'minimap') { const r = el.getBoundingClientRect(), [x0, z0, x1, z1] = this.R.bounds; hex = this.map.pick(x0 + (x - r.left) / r.width * (x1 - x0), z0 + (y - r.top) / r.height * (z1 - z0)); }
    else if (el && el.id === 'view') hex = this.R.pickHex(x, y);
    if (hex >= 0) { const s = this.on.find(s => s[3] === hex && (s[1] === this.me_id || this.R.seen(hex))), b = this.snap.b.find(b => b[3] === hex && b[10] === undefined && this.R.explored[hex]), mine = s && s[1] === this.me_id && !this.groups[d.i].includes(s[0]); d.to = { hex, mate: mine ? s : null }; text = s && this.foe(s[1]) || b && this.foe(b[2]) && !UNITS[b[1]] && !b[1].startsWith('l_') ? T('⚔️ Attack', '⚔️ Serang') : mine && this.groups[d.i].some(id => { const a = this.squad(id); return a && this.joins(a, s); }) ? T('Join', 'Gabung') : T('Go here', 'Pergi sini'); }
    bs.forEach((b, k) => b.classList.toggle('drop', !!d.to && d.to.j === k)); if (d.hex !== hex) { d.hex = hex; this.R.setBuildHighlight(hex >= 0 ? [hex] : this.buildType ? this.validHexes(this.buildType) : null); }
    d.g.innerHTML = `<b>${d.i + 1}</b>${text || T('Let go to cancel', 'Lepas untuk batal')}`; d.g.classList.toggle('no', !text); const w = d.g.offsetWidth; d.g.style.transform = `translate(${Math.max(4, Math.min(innerWidth - w - 4, x - w / 2))}px,${y > 90 ? y - 58 : y + 34}px)`;
  },
  dragEnd() { const d = this.bd; if (!d) return; d.g.remove(); this.bd = null; for (const b of $('bannerList').children) b.classList.remove('lift', 'drop'); this.R.setBuildHighlight(this.buildType ? this.validHexes(this.buildType) : null); },
  dragDrop(d) {
    const t = d.to; if (!t || !this.snap) return; if (t.j !== undefined) { this.joinBanners(d.i, t.j); return; } const g = this.groups[d.i].filter(id => this.squad(id)); if (!g.length) return;
    const a = g.length === 1 && this.squad(g[0]); if (a && t.mate && this.joins(a, t.mate)) { this.joinTo(a, t.mate); return; } this.sel = g.slice(); this.order(t.hex);
  },
  joinBanners(i, j) {
    const L = [...this.groups[j], ...this.groups[i]], S = L.map(id => this.squad(id)).filter(s => s && s[8] !== 'in'); this.groups[j] = L; this.groups[i] = []; const can = S.filter(a => S.some(b => this.joins(a, b) && this.map.comp[a[3]] === this.map.comp[b[3]])), men = can.reduce((n, s) => n + this.roomIn(s), 0);
    if (can.length > 1) this.send({ type: 'merge', sq: can.map(s => s[0]) }); play('order');
    this.toast(can.length < 2 ? T('One banner now. They cannot stand on one tile, but they move together', 'Satu panji sekarang. Mereka tidak boleh satu petak, tetapi bergerak bersama') : men > MAX_SQUAD ? T('One banner now. 50 on a tile, so they walk as ', 'Satu panji sekarang. 50 satu petak, jadi mereka jalan sebagai ') + Math.ceil(men / MAX_SQUAD) + T(' armies', ' angkatan') : T('Joining into one army', 'Bergabung jadi satu angkatan')); this.updateHud();
  },
  // ---------- everybody ----------
  army() { return this.mySquads().filter(s => !NO_ARMY.has(s[2]) && s[8] !== 'in'); },
  tapAll() { // first the ones on the screen, a second tap takes the whole army
    const A = this.army(), near = A.filter(s => this.onScreen(...this.map.world(s[3]))), same = near.length === this.sel.length && near.every(s => this.sel.includes(s[0])), L = near.length && !same ? near : A; play('click'); if (!L.length) return;
    this.select(L.map(s => s[0])); this.toast(L.length === A.length ? T('Your whole army is chosen', 'Seluruh tentera dipilih') : T('Everybody on the screen is chosen. Tap again for the whole army', 'Semua di skrin dipilih. Tekan lagi untuk seluruh tentera'));
  },
  onScreen(x, z) { const p = this.R.onView(x, z); return p[2] && p[0] > 12 && p[0] < innerWidth - 12 && p[1] > 60 && p[1] < innerHeight - 50; },
  // ---------- who is in a fight ----------
  watchArmies(snap) {
    const now = performance.now(), was = this.hpWas, next = new Map(), war = new Set(); for (const s of snap.s) if (s[1] === this.me_id) { const o = was.get(s[0]); if (o !== undefined && s[7] < o - 1 || s[10] >= 0) this.hurtAt.set(s[0], now); next.set(s[0], s[7]); if (now - (this.hurtAt.get(s[0]) ?? -1e9) < 2500) war.add(s[0]); }
    this.hpWas = next; for (const id of this.hurtAt.keys()) if (!next.has(id)) this.hurtAt.delete(id); this.R.war = war;
  },
  drawBanners() {
    const bs = $('bannerList').children, empty = this.groups.findIndex(g => !g.length), war = this.R.war || new Set(); $('bAll').classList.toggle('hidden', this.army().length < 2);
    for (let i = 0; i < 10; i++) {
      const g = this.groups[i], S = g.map(id => this.squad(id)).filter(Boolean), n = S.reduce((a, s) => a + s[6], 0), b = bs[i], set = (el, t) => { if (el.textContent !== t) el.textContent = t; }, cl = (c, on) => b.classList.toggle(c, on); let icon = '', hp = 0;
      if (S.length) { const sum = {}; for (const s of S) for (const [t, c] of this.mixOf(s)) sum[t] = (sum[t] || 0) + c * (MIX[t] || 1); icon = iconOf(Object.keys(sum).sort((a, b) => sum[b] - sum[a])[0]); hp = Math.round(S.reduce((a, s) => a + s[7] * s[6], 0) / Math.max(1, n)); }
      cl('full', g.length > 0); cl('sel', g.length > 0 && g.length === this.sel.length && g.every(id => this.sel.includes(id))); cl('war', g.some(id => war.has(id))); cl('hidden', !g.length && i !== empty);
      set(b.children[1], g.length ? String(i + 1) : '+'); set(b.children[2], icon); set(b.children[3], g.length ? String(n) : ''); b.children[0].style.cssText = g.length ? `width:${hp}%;background:${hp > 50 ? '#3f9a3a' : hp > 25 ? '#ffe04a' : '#ff5a4a'}` : 'width:0';
    }
  },
  // a mark at the edge of the screen points to an army I cannot see: red = in a fight, gold = chosen
  drawEdges() {
    let box = $('edges'); if (!box) { box = document.createElement('div'); box.id = 'edges'; $('hud').prepend(box); this._em = new Map(); } const war = this.R.war || new Set(), used = new Set(), now = performance.now(), W = innerWidth, H = innerHeight;
    if (!this._pr || now - this._prT > 400) { this._prT = now; this._pr = PANES.map($).filter(e => e && e.offsetParent !== null || e && e.offsetWidth).map(e => e.getBoundingClientRect()).filter(r => r.width); } const taken = this._pr.map(r => [r.left, r.top, r.right, r.bottom]);
    for (let i = 0; i < 10; i++) {
      const S = this.groups[i].map(id => this.squad(id)).filter(s => s && s[8] !== 'in'), hot = S.filter(s => war.has(s[0])), chosen = S.length > 0 && S.every(s => this.sel.includes(s[0])) && this.sel.length < 9, L = hot.length ? hot : chosen ? S : []; if (!L.length || L.some(s => this.onScreen(...this.map.world(s[3])))) continue;
      const [wx, wz] = this.map.world(L[0][3]), p = this.R.onView(wx, wz), cx = W / 2, cy = H / 2; let dx = p[0] - cx, dy = p[1] - cy; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; let t = Math.min(dx ? (W / 2 - 34) / Math.abs(dx) : 1e9, dy ? (H / 2 - 34) / Math.abs(dy) : 1e9), x, y;
      for (; t > 40; t -= 8) { x = cx + dx * t; y = cy + dy * t; if (!taken.some(r => x + 25 > r[0] && x - 25 < r[2] && y + 25 > r[1] && y - 25 < r[3])) break; } taken.push([x - 20, y - 20, x + 20, y + 20]);
      let e = this._em.get(i); if (!e) { e = document.createElement('button'); e.innerHTML = `<i></i><b>${i + 1}</b>`; e.onclick = () => { const g = this.groups[i].filter(id => this.squad(id)), w = g.find(id => this.R.war && this.R.war.has(id)) || g[0]; if (!w) return; this.R.focusHex(this.squad(w)[3], Math.min(this.R.dist, 14)); this.select(g); play('click'); }; box.append(e); this._em.set(i, e); }
      used.add(i); e.className = hot.length ? 'war' : ''; e.setAttribute('aria-label', T('Go to army ', 'Pergi ke angkatan ') + (i + 1)); e.style.transform = `translate(${(x - 20).toFixed(1)}px,${(y - 20).toFixed(1)}px)`; e.firstChild.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
    }
    for (const [i, e] of this._em) if (!used.has(i)) { e.remove(); this._em.delete(i); }
  },
  // numbers of my armies on the small map
  mapArmies(ctx, P) {
    const war = this.R.war || new Set(), me = this.meta.players[this.me_id]; ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 9; i >= 0; i--) { const s = this.groups[i].map(id => this.squad(id)).find(s => s && s[8] !== 'in'); if (!s) continue; const [X, Z] = P(...this.map.world(s[3])), w = this.groups[i].some(id => war.has(id)); ctx.fillStyle = w ? '#e02a1c' : '#1d140c'; ctx.strokeStyle = w ? '#fff' : me.color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(X, Z, 10, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(String(i + 1), X, Z + 1); }
  },
};
