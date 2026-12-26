// The railway: its own track on a low bridge above the streets, only between a few important places. A steam train in the Gunpowder Age, a maglev in the Sun Age.
import { traffic } from './units.js';
import { track, ROLL } from './walk.js';

const STOPS = new Set(['istana', 'kota', 'pasar', 'emas', 'besi', 'pelabuhan']), MAX = 5, UP = 0.36, HALF = 0.52; // HALF: half a train
export const RAIL = {
  // the way: from the palace to the nearest stop, from there to the next. null = nowhere to go yet
  planRail(T, bs) {
    const m = this.map, C = b => { const out = []; for (const h of m.foot(b[1], b[3])) for (let k = 0; k < 6; k++) { const c = this.corner[h * 6 + k]; if (!this.core.has(c) && !(T.wshut && T.wshut.has(c)) && this.N[c].land) out.push(c); } return new Set(out); };
    const L = bs.filter(b => STOPS.has(b[1])), hub = L.find(b => b[1] === 'istana') || L.find(b => b[1] === 'kota'); if (!hub) return null; const left = L.filter(b => b !== hub), nodes = [], stops = []; let at = hub, end = null, tried = new Set(), used = new Set(); const quiet = { has: id => !T.used.has(id) && !used.has(id) }; // rather beside the streets than over them
    // a small town has few such places: then the line goes on to its far end
    for (let far = 0; stops.length < MAX;) {
      if (!left.length) { if (nodes.length > 6 || far++ > 2) break; const F = bs.filter(b => b !== at && b !== hub && !tried.has(b)).sort((a, b) => m.dist(b[3], at[3]) - m.dist(a[3], at[3]))[0]; if (!F) break; left.push(F); }
      left.sort((a, b) => m.dist(a[3], at[3]) - m.dist(b[3], at[3])); const b = left.shift(); tried.add(b); const goal = C(b); let r = null, s = end; if (!goal.size) continue;
      if (s === null) { const from = [...C(hub)]; if (!from.length) return null; const [x, z] = m.world(b[3]); from.sort((p, q) => Math.hypot(this.N[p].x - x, this.N[p].z - z) - Math.hypot(this.N[q].x - x, this.N[q].z - z)); s = from[0]; }
      r = goal.has(s) ? null : this.route(goal, s, quiet, 14, T.wshut); if (!r || r.length < 3 || r.length > 16) continue;
      if (end === null) { nodes.push(s); stops.push(0); } let n = s; for (const e of r.slice().reverse()) { n = e.a === n ? e.b : e.a; nodes.push(n); used.add(e.id); } stops.push(nodes.length - 1); end = n; at = b;
    }
    if (nodes.length < 4) return null; const len = nodes.length - 1, D = stops.map(i => Math.min(len - HALF, Math.max(HALF, i))), V = T.age === 3 ? 1.15 : 0.6, plan = [], tour = [...D.keys(), ...[...D.keys()].slice(1, -1).reverse()]; let t = 0;
    for (let i = 0; i < tour.length; i++) { const a = D[tour[i]], b = D[tour[(i + 1) % tour.length]]; plan.push([t, t += 2.6, a, a]); const d = Math.abs(b - a); if (d > 0.01) plan.push([t, t += d / V + 1, a, b]); }
    return { n: nodes, L: len, D, plan, all: t, c: {}, c2: {} };
  },
  // a place on the track, bends made round
  onRail(r, d, out) {
    const f = q => { q = Math.min(r.L, Math.max(0, q)); const i = Math.min(r.L - 1, Math.floor(q)), t = q - i, A = this.N[r.n[i]], B = this.N[r.n[i + 1]]; return [A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, A.z + (B.z - A.z) * t]; }; let x = 0, y = 0, z = 0; for (const o of [-0.24, -0.08, 0.08, 0.24]) { const p = f(d + o); x += p[0] / 4; y += p[1] / 4; z += p[2] / 4; }
    const a = f(d - 0.24), b = f(d + 0.24); out.x = x; out.y = y + UP; out.z = z; if (Math.abs(b[0] - a[0]) + Math.abs(b[2] - a[2]) > 1e-4) out.r = Math.atan2(b[0] - a[0], b[2] - a[2]); return out;
  },
  paintRail(T, quad, P, C, GP, GC, glow) {
    const r = T.rail, sun = T.age === 3, w = sun ? 0.05 : 0.066, S = [], seen = new Map(), step = 0.1; for (let i = 0; i < r.L; i++) { const a = r.n[i], b = r.n[i + 1], id = Math.min(a, b) + ':' + Math.max(a, b); if (!seen.has(id)) seen.set(id, i); } const first = i => { const a = r.n[i], b = r.n[i + 1]; return seen.get(Math.min(a, b) + ':' + Math.max(a, b)) === i; };
    for (let d = 0; d <= r.L + 1e-6; d += step) { const o = this.onRail(r, d, { r: 0 }); S.push([o.x, o.y, o.z, Math.cos(o.r), -Math.sin(o.r), Math.sin(o.r), Math.cos(o.r)]); }
    const at = (p, o, h, f = 0) => [p[0] + p[3] * o + p[5] * f, p[1] + h, p[2] + p[4] * o + p[6] * f], strip = (p, q, a, b, h, c, s = 1, g = false) => quad(g ? GP : P, g ? GC : C, at(p, a, h), at(q, a, h), at(q, b, h), at(p, b, h), c, s), side = (p, q, o, h0, h1, c, s) => quad(P, C, at(p, o, h0), at(q, o, h0), at(q, o, h1), at(p, o, h1), c, s);
    const box = (p, a, b, f0, f1, h0, h1, c) => { const v = (o, f, h) => at(p, o, h, f); quad(P, C, v(a, f0, h1), v(b, f0, h1), v(b, f1, h1), v(a, f1, h1), c); for (const f of [f0, f1]) quad(P, C, v(a, f, h0), v(b, f, h0), v(b, f, h1), v(a, f, h1), c, 0.72); for (const o of [a, b]) quad(P, C, v(o, f0, h0), v(o, f1, h0), v(o, f1, h1), v(o, f0, h1), c, 0.84); };
    const deck = sun ? 0xf0f2ee : 0xb98a66, dark = sun ? 0xb9c4c8 : 0x8f5f45;
    for (let i = 0; i < S.length - 1; i++) {
      const p = S[i], q = S[i + 1]; if (!first(Math.min(r.L - 1, Math.floor((i + 0.5) * step)))) continue; strip(p, q, -w, w, -0.012, deck); for (const s of [-1, 1]) side(p, q, s * w, sun ? -0.045 : -0.07, -0.012, dark, 0.9); strip(p, q, -w, w, sun ? -0.045 : -0.07, dark, 0.6);
      if (sun) { for (const s of [-1, 1]) strip(p, q, s * 0.03, s * 0.042, -0.009, glow, 1, true); } else { for (const s of [-1, 1]) strip(p, q, s * 0.022, s * 0.03, -0.001, 0xd9dfe4); for (const f of [0.012, 0.062]) quad(P, C, at(p, -0.048, -0.006, f), at(p, 0.048, -0.006, f), at(p, 0.048, -0.006, f + 0.02), at(p, -0.048, -0.006, f + 0.02), 0x5b4030); }
      if (i % 5 === 2) { const n = sun ? 0.018 : 0.034; box(p, -n, n, -n, n, -UP - 0.02, sun ? -0.045 : -0.07, dark); if (!sun) box(p, -w, w, -0.03, 0.03, -0.11, -0.07, dark); }
    }
    const own = this.R.pcol[T.o].getHex(), done = new Set(); for (const d of r.D) { // stations: a platform and a roof in my colour
      const p0 = this.onRail(r, d, { r: 0 }), key = Math.round(p0.x * 4) + ':' + Math.round(p0.z * 4); if (done.has(key)) continue; done.add(key); const p = [p0.x, p0.y, p0.z, Math.cos(p0.r), -Math.sin(p0.r), Math.sin(p0.r), Math.cos(p0.r)];
      for (const s of [-1, 1]) { const a = s * (w + 0.012), b = s * (w + 0.1); box(p, Math.min(a, b), Math.max(a, b), -0.24, 0.24, -0.05, 0.012, sun ? 0xdfe6e8 : 0xcbb48e); for (const f of [-0.13, 0.13]) { const c = s * (w + 0.08); box(p, c - 0.008, c + 0.008, f - 0.008, f + 0.008, 0.012, 0.21, sun ? 0xf4f6f4 : 0x5b4030); } const v = (o, f, h) => at(p, s * o, h, f); quad(P, C, v(w + 0.02, -0.17, 0.235), v(w + 0.02, 0.17, 0.235), v(w + 0.115, 0.17, 0.205), v(w + 0.115, -0.17, 0.205), own); quad(P, C, v(w + 0.02, -0.17, 0.222), v(w + 0.02, 0.17, 0.222), v(w + 0.115, 0.17, 0.192), v(w + 0.115, -0.17, 0.192), own, 0.6); }
    }
  },
  // there and back again, with a stop at every station. The engine pulls on the way out and pushes on the way home
  drawRail(T, t, dw, near, vis, own, puff) {
    const r = T.rail, sun = T.age === 3, q = t % r.all, k = r.plan.find(p => q < p[1]) || r.plan[0], u = Math.min(1, Math.max(0, (q - k[0]) / (k[1] - k[0]))), s = k[2] + (k[3] - k[2]) * (u * u * (3 - 2 * u)), o = this._ro || (this._ro = { r: 0 }), go = Math.abs(k[3] - k[2]) > 0 && u > 0.02 && u < 0.98;
    const car = (name, off, flip, col, w) => { this.onRail(r, s + off, o); if (!near(o.x, o.z) || !vis(o.x, o.z)) return false; this.put(name, () => traffic(name), o.x, o.y, o.z, o.r + (flip ? Math.PI : 0), 1, col, null, w ? track(w, o.x, o.z, dw, 1, ROLL) : null); return true; };
    if (sun) { car('maglevhead', 0.36, false, own); car('maglev', 0.09, false, own); car('maglev', -0.17, false, own); car('maglevhead', -0.44, true, own); return; }
    if (car('loco', 0.36, false, own, r.c)) { const x = o.x + Math.sin(o.r) * 0.09, z = o.z + Math.cos(o.r) * 0.09; for (let i = 0; i < 4; i++) { const v = (t * (go ? 1.3 : 0.5) + i / 4) % 1, b = go ? v * 0.36 * Math.sign(k[3] - k[2]) : 0; puff(x - Math.sin(o.r) * b, o.y + 0.2 + v * 0.22, z - Math.cos(o.r) * b, 0.018 + v * 0.045); } }
    car('coal', 0.1, false, own); car('wagon', -0.14, false, own); car('wagon', -0.4, false, own);
  },
};
