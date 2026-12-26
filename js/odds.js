// A quick guess of who wins when two armies meet: a small fight on paper, from what both players can see.
import { AGE_UNIT_MULT, TEAM, LEAD, MIX, UNITS, rear, unitStats, counterMult, reachOf } from './data.js';

const FORM = { block: [1, 1], line: [1.15, 0.85], square: [0.85, 1.3] }; // attack, defence: same as in sim.js
// one army: { k: kingdom, age, mil, form, hp: 0..1, mix: [[type, men]] }
const side = L => L.flatMap(a => {
  const F = FORM[a.form] || FORM.block, X = a.mix.map(([t, n]) => ({ t, n, st: unitStats(a.k, t) })), front = X.some(x => !rear(x.t)), sum = f => X.reduce((s, x) => s + (rear(x.t) === f ? x.n * (MIX[x.t] || 1) : 0), 0), men = X.reduce((s, x) => s + x.n, 0);
  let atk = AGE_UNIT_MULT[a.age] * F[0]; if (X.length > 1 && sum(false) >= TEAM.need && sum(true) >= TEAM.need) atk *= TEAM.atk; if (X.length > 1 && X.some(x => x.t === 'hero')) atk *= LEAD.atk; if (a.k === 'japan' && men <= 12) atk *= 1.15; const def = 0.8 / AGE_UNIT_MULT[a.age] / (1 + 0.1 * (a.mil || 0)) / F[1] * (1 - (X[0].st.iron || 0));
  return X.map(x => ({ t: x.t, st: x.st, cls: x.st.cls, one: x.st.hp, hp: x.n * x.st.hp * a.hp, atk: x.st.atk * atk, def, far: reachOf(x.st, x.t, a.age) >= 2, w: front && rear(x.t) ? TEAM.back : 1 }));
});
export function odds(mine, foes) {
  const A = side(mine), B = side(foes), all = L => L.reduce((s, x) => s + Math.max(0, x.hp), 0), a0 = all(A), b0 = all(B), dt = 0.5; if (!a0 || !b0) return 50;
  const hit = (P, Q, t) => { const W = Q.reduce((s, x) => s + (x.hp > 0 ? x.hp * x.w : 0), 0), out = Q.map(() => 0); if (!W) return out; for (const p of P) if (p.hp > 0 && (p.far || t >= 1.5)) { const n = Math.ceil(p.hp / p.one - 1e-6); Q.forEach((q, i) => { if (q.hp > 0) out[i] += n * p.atk * counterMult(p.cls, q.cls) * (p.st.vs && p.st.vs[UNITS[q.t].cls] || 1) * q.def * q.hp * q.w / W * dt; }); } return out; };
  let t = 0; for (; t < 240 && all(A) > 0 && all(B) > 0; t += dt) { const x = hit(A, B, t), y = hit(B, A, t); B.forEach((q, i) => { q.hp -= x[i]; }); A.forEach((q, i) => { q.hp -= y[i]; }); }
  const m = all(A) / a0 - all(B) / b0; return Math.round(50 + 45 * Math.tanh(m * 2.4)); // what is left at the end: much left = a sure win
}
