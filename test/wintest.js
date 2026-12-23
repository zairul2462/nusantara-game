import { Sim } from '../js/sim.js';
import { makeAI } from '../js/ai.js';
for (const winMode of ['score', 'wonder']) {
  const slots = ['melaka', 'ayutthaya', 'japan'].map((k, i) => ({ name: 'AI' + i, kingdom: k, team: i, ai: 'hard' }));
  const sim = new Sim({ seed: 99, slots, winMode, aiFactory: makeAI });
  if (winMode === 'wonder') { // give player 0 a finished wonder to check the 3 minute hold
    const p = sim.players[0]; p.age = 2; p.research.sci = 2;
    const hex = [...Array(sim.map.n).keys()].find(i => sim.hexOwner[i] === 0 && !sim.bocc[i] && sim.map.terrain[i] === 'plains');
    sim.addBuilding(0, 'wonder', hex, true);
  }
  let k = 0; while (!sim.over && k < 25 * 600) { sim.step(); sim.snapshot(); k++; }
  console.log(winMode, '->', JSON.stringify(sim.over), 'at', Math.round(sim.t), 's');
}
