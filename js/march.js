// Armies in a town keep to the streets: around the buildings, never through them. Only the picture, the rules know nothing of it.
import { BUILDINGS, isLair } from './data.js';

const WALLS = new Set(['kubu', 'pintu']);
export class March {
  constructor(R) { this.R = R; this.map = R.map; this.at = new Map(); this.blocks = new Map(); this.snap = null; }
  // which tile belongs to which building, from what I can see
  refresh(snap) {
    if (this.snap === snap) return; this.snap = snap; const R = this.R, m = this.map, sig = snap.b.length + ':' + snap.b.reduce((a, b) => (a * 31 + b[0] * 7 + b[3]) | 0, 0) + ':' + R.walls.size; if (this.sig === sig && performance.now() < this.till) return;
    this.sig = sig; this.till = performance.now() + 2000; this.at.clear(); for (const b of snap.b) { if (WALLS.has(b[1]) || isLair(b[1]) || !BUILDINGS[b[1]]) continue; if (!R.allies.has(b[2]) && !R.explored[b[3]] && !R.meta.spectate) continue; const F = m.foot(b[1], b[3]); for (const h of F) if (!m.isWater(h)) this.at.set(h, b[0]); const B = this.blocks.get(b[0]); if (!B || B.hex !== b[3] || B.walls !== R.walls.size) this.blocks.set(b[0], this.block(b, F)); }
    this.ver = (this.ver || 0) + 1;
  }
  // the streets around a building as one closed line of corners. Every piece is 1 long, so the place on it is just a number
  block(b, F) {
    const R = this.R, m = this.map, L = R.life, inF = new Set(F), step = new Map(); for (const h of F) for (let k = 0; k < 6; k++) { const a = L.corner[h * 6 + k], c = L.corner[h * 6 + (k + 1) % 6], o = m.nb(h).find(j => { let n = 0; for (let q = 0; q < 6; q++) { const x = L.corner[j * 6 + q]; if (x === a || x === c) n++; } return n === 2; }); if (o !== undefined && inF.has(o)) continue; step.set(a, { c, h, o }); }
    const loop = [], edge = []; let a = step.keys().next().value; for (let i = 0; i < 40 && step.has(a); i++) { const s = step.get(a); step.delete(a); loop.push(a); const T = R.life.towns.get(b[2]), id = a < s.c ? a * 65536 + s.c : s.c * 65536 + a; edge.push({ h: s.h, o: s.o, cost: 1 + (s.o === undefined || m.isWater(s.o) || Math.abs(m.height[s.o] - m.height[s.h]) > 0.2 ? 0.8 : 0) + (s.o !== undefined && R.walls.has(m.edge(s.h, s.o)) ? 3 : 0) - (T && T.used.has(id) ? 0.25 : 0) }); a = s.c; }
    const n = loop.length, door = loop.indexOf(L.corner[b[3] * 6 + 1]); let stand = Math.max(0, door), best = 1e9; for (let i = 0; i < n; i++) { const c = edge[i].cost + edge[(i + n - 1) % n].cost + (i === door ? -0.7 : 0); if (c < best - 1e-6) { best = c; stand = i; } }
    return { hex: b[3], walls: R.walls.size, loop, edge, n, stand };
  }
  spot(B, t) { const n = B.n, q = ((t % n) + n) % n, i = Math.floor(q), f = q - i, N = this.R.life.N, a = N[B.loop[i]], c = N[B.loop[(i + 1) % n]]; return [a.x + (c.x - a.x) * f, a.z + (c.z - a.z) * f, a.y + (c.y - a.y) * f]; }
  gate(B, h, o) { const i = B.edge.findIndex(e => e.h === h && e.o === o); return i < 0 ? B.stand : i + 0.5; } // the middle of the side where it comes in
  // tiles H (the squad is at H[base]) -> a line to walk on. null = no buildings here, walk as always
  line(st, H, base) {
    const key = this.ver + ':' + base + ':' + H.join(); if (st.lk === key) return st.ln; st.lk = key; st.ln = null; const ids = H.map(h => this.at.get(h)); if (!ids.some(x => x)) return null;
    const m = this.map, P = [], S = [], runs = [], add = (s, p) => { P.push(p); S.push(s - base); }, last = H.length - 1; let turn = 0;
    for (let i = 0; i <= last; i++) {
      const id = ids[i]; if (!id) { const [x, z] = m.world(H[i]); if (i > 0 && !ids[i - 1]) { const [u, w] = m.world(H[i - 1]); add(i - 0.5, [(x + u) / 2, (z + w) / 2, (m.height[H[i]] + m.height[H[i - 1]]) / 2]); } add(i, [x, z, Math.max(0, m.height[H[i]])]); continue; }
      const B = this.blocks.get(id); let j = i; while (j < last && ids[j + 1] === id) j++;
      const s0 = i > 0 ? i - 0.5 : i, s1 = j < last ? j + 0.5 : j, t0 = i > 0 ? this.gate(B, H[i], H[i - 1]) : B.stand, t1 = j < last ? this.gate(B, H[j], H[j + 1]) : B.stand, up = ((t1 - t0) % B.n + B.n) % B.n, sum = (a, l) => { let c = 0; for (let q = 0; q < l; q += 0.5) c += B.edge[((Math.floor(a + q + 0.01) % B.n) + B.n) % B.n].cost * 0.5; return c; };
      const still = i === 0 && j === last, dir = still ? st.dir || 1 : up === 0 ? st.dir || 1 : sum(t0, up) <= sum(t1, B.n - up) ? 1 : -1, len = up === 0 ? 0 : dir > 0 ? up : B.n - up; if (s0 - base <= 0.5 && s1 - base >= -0.5 || !turn) turn = dir;
      if (i === 0) for (const q of [2, 1]) add(s0 - q, this.spot(B, t0 - dir * q)); add(s0, this.spot(B, t0));
      const first = dir > 0 ? Math.floor(t0 + 1) - t0 : t0 - Math.ceil(t0 - 1); for (let q = first; q < len - 0.01; q++) add(s0 + (s1 - s0) * q / len, this.spot(B, t0 + dir * q));
      if (len) add(s1, this.spot(B, t1)); if (j === last) for (const q of [1, 2]) add(s1 + q, this.spot(B, t1 + dir * q)); runs.push([s0 - base, s1 - base]); i = j;
    }
    const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return st.ln = { P, S, D, runs, turn };
  }
  // how far along the line at step u
  dist(L, u) { const S = L.S; let i = 1; while (i < S.length - 1 && S[i] < u) i++; const d = S[i] - S[i - 1]; return L.D[i - 1] + (L.D[i] - L.D[i - 1]) * (d > 1e-6 ? Math.min(1, Math.max(0, (u - S[i - 1]) / d)) : 1); }
  // the place at distance d, moved sideways by o
  put(L, d, o, out) { const D = L.D; let i = 1; while (i < D.length - 1 && D[i] < d) i++; const a = L.P[i - 1], b = L.P[i], l = D[i] - D[i - 1] || 1e-6, f = Math.min(1.5, Math.max(-0.5, (d - D[i - 1]) / l)), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; out[0] = a[0] + (b[0] - a[0]) * f + dz * o; out[1] = a[1] + (b[1] - a[1]) * f - dx * o; out[2] = a[2] + (b[2] - a[2]) * Math.min(1, Math.max(0, f)); return out; }
  // rows of two for the street: [how far from the middle of the column, sideways]
  column(st, Q, HUGE) {
    const key = Q.map(o => o.type[0]).join('') + Q.length; if (st.ck === key) return st.cl; const rows = []; for (let i = 0; i < Q.length;) { const t = Q[i].type, big = !!HUGE[t] || t === 'siege' || Q[i].tank, gap = HUGE[t] ? HUGE[t][1] : t === 'siege' || Q[i].tank ? 0.34 : t === 'cavalry' || t === 'tiger' ? 0.27 : 0.125, n = !big && i + 1 < Q.length && Q[i + 1].type === t ? 2 : 1; rows.push([gap, n]); i += n; }
    const all = rows.reduce((a, r) => a + r[0], 0), out = []; let z = all / 2; for (const [g, n] of rows) { z -= g / 2; for (let i = 0; i < n; i++) out.push([z, n === 1 ? 0 : i ? 0.055 : -0.055]); z -= g / 2; } st.ck = key; return st.cl = out;
  }
}
