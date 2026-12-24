import { Sim } from '../js/sim.js';
import { makeAI } from '../js/ai.js';
const N = +(process.argv[2] || 4), levels = (process.argv[3] || 'normal,hard,easy,normal').split(',');
const K = ['melaka', 'ayutthaya', 'japan'];
const slots = Array.from({ length: N }, (_, i) => ({ name: 'AI' + i, kingdom: K[i % 3], color: '#fff', team: i, ai: levels[i % levels.length] }));
const t0 = Date.now();
const sim = new Sim({ seed: +(process.argv[4] || 12345), slots, aiFactory: makeAI, map: process.argv[5] || 'padang', size: process.argv[6] });
const ev = {}, ev0 = sim.ev.bind(sim); sim.ev = (...a) => { const k = a[0] + (a[0] === 'nosettle' || a[0] === 'noboat' ? ':' + a[1] : ''); ev[k] = (ev[k] || 0) + 1; return ev0(...a); };
console.log('map', sim.map.W, 'x', sim.map.H, 'hexes', sim.map.n, 'starts', sim.starts.join(','));
let warn = 0; const ow = console.warn; console.warn = (...a) => { warn++; if (warn < 5) ow(...a); };
let maxSnap = 0;
for (let k = 0; k < 20 * 60 * 10 && !sim.over; k++) {
  sim.step();
  if (k % 600 === 599) {
    const snap = JSON.stringify(sim.snapshot('net')); maxSnap = Math.max(maxSnap, snap.length);
    const line = sim.players.map(p => {
      const army = [...sim.squads.values()].filter(s => s.owner === p.id).reduce((a, s) => a + s.count, 0);
      const bl = [...sim.buildings.values()].filter(b => b.owner === p.id).length;
      return `${p.ai[0]}${p.kingdom[0]} ${p.alive ? 'A' + p.age : 'DEAD'} r${p.rakyat} pop${p.pop}/${p.cap} army${army} b${bl} res[${Object.values(p.res).map(v => Math.floor(v)).join(' ')}] R${Object.values(p.research).join('')}`;
    }).join(' | ');
    console.log(`${Math.round(sim.t / 60)}m snap${(snap.length / 1024).toFixed(1)}k ${line}`);
  } else sim.snapshot('local');
}
console.log('over', JSON.stringify(sim.over), 'time', Math.round(sim.t), 's  warnings', warn, 'real ms', Date.now() - t0, 'max snap KB', (maxSnap / 1024).toFixed(1));
console.log('events', JSON.stringify(ev));
for (const [pid, ai] of sim.ai) console.log('AI', pid, 'waves', ai.wave, 'attacking', ai.attacking, 'kills', sim.players[pid].kills);
