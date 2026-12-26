// One match on this phone: renderer + HUD + input. The host also steps the simulation here.
import { BIG } from './hex.js';
import { CLEAR, trees, mustClear, placeName, MIX, MIX_ICON, TEAM, LEAD, rear, PLACE, creatureMax, makes, crewMax, POWER, isStrong } from './data.js';
import { Renderer } from './render.js';
import {
  RES, resName, ageName, terrName, resLine, unitNote, AGE_UP, joinsQueue, unitTimeFor, posMax, landGain, nearBoss, POS_GAIN, BUILDINGS, BUILD_ORDER, BUILD_TABS, TRAINS, RESEARCH_IDS, researchCost,
  unitName, bldName, bldUse, bldWhere, usualPaid, refundFor, repairCostFor, unitCost, buildCostFor, unitStats, MAX_SQUAD, MATCH_SECONDS, WONDER_HOLD, UNITS, boatCap, extraOf, TENTS, homeRoom, SEM, MAGIC, magicOf, shieldOf, LAIRS, LAIR_TAKE, isLair, reachOf, WILD_COLOR, WILD_TEAM, BOSSES, BOSS_IDS, BOSS, bossOf, isBoss, nightAt, relicName, relicArt,
} from './data.js';
import { DT } from './sim.js';
import { ARMIES } from './armies.js';
import { COMMAND } from './command.js';
import { pic } from './pics.js';
import { T } from './lang.js';
import { play, ambient, audioUnlock, setSound, soundOn } from './audio.js';

const $ = (id) => document.getElementById(id);
const ICON = {
  food: '<svg viewBox="0 0 16 16"><path d="M8 15V6" stroke="#e8c860" stroke-width="1.6"/><ellipse cx="6" cy="5" rx="2" ry="3.5" fill="#e8c860" transform="rotate(-20 6 5)"/><ellipse cx="10" cy="5" rx="2" ry="3.5" fill="#d8b040" transform="rotate(20 10 5)"/><ellipse cx="8" cy="3" rx="1.8" ry="3" fill="#f2d880"/></svg>',
  wood: '<svg viewBox="0 0 16 16"><rect x="1" y="6" width="14" height="5" rx="2.5" fill="#9a6a3a"/><circle cx="13" cy="8.5" r="2.4" fill="#d8a870"/><circle cx="13" cy="8.5" r="1" fill="#9a6a3a"/></svg>',
  gold: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="#f2c230" stroke="#a87a10"/><circle cx="8" cy="8" r="3.2" fill="none" stroke="#a87a10"/></svg>',
  iron: '<svg viewBox="0 0 16 16"><path d="M2 12 4 5h8l2 7z" fill="#9aa0a8" stroke="#5a6068"/></svg>',
};
const WORK_ICON = { food: '🌾', wood: '🪓', gold: '🪙', iron: '⛏' }, WORK_SOUND = { sawah: 'hoe', kayu: 'chop', emas: 'pick', besi: 'pick', jeti: 'net', pelabuhan: 'net', pasar: 'coins' };
const missing = (res, c, n = 1) => Object.keys(c).filter(k => res[k] < Math.ceil(c[k]) * n);
// "Need 40 more wood", in red
const noRes = (res, c, n = 1) => T('Need ', 'Perlu ') + missing(res, c, n).map(k => `<b class="low">${Math.ceil(c[k]) * n - res[k]} ${resName(k).toLowerCase()}</b>`).join(', ') + T(' more', ' lagi');
const costHtml = (c, res) => Object.keys(c).filter(k => c[k] > 0).map(k => `<span class="${res && res[k] < Math.ceil(c[k]) ? 'low' : ''}">${ICON[k]}${Math.ceil(c[k])}</span>`).join('');
const canPay = (res, c, n = 1) => Object.keys(c).every(k => res[k] >= Math.ceil(c[k]) * n);
const art = (n) => `<img alt="" class="art" src="assets/art/${n}.webp">`; // painted pictures
const fmt = (t) => { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

const TIPS = [
  { id: 'start', text: () => T('Welcome! Tap your <b>Palace</b> and train <b>villagers</b>. They find work by themselves, but a few stay free: <b>only free villagers build</b>. See 🧍 at the top.', 'Selamat datang! Tekan <b>Istana</b> dan latih <b>Rakyat</b>. Mereka cari kerja sendiri, tetapi beberapa orang kekal bebas: <b>hanya rakyat bebas boleh membina</b>. Lihat 🧍 di atas.'), when: g => true },
  { id: 'farm', text: () => T('Tap <b>Build</b>, pick <b>Rice field</b> and tap a green hex. A <b>Lumber camp</b> goes on trees for wood.', 'Tekan <b>Bina</b>, pilih <b>Sawah</b> dan tekan petak hijau. <b>Kem Kayu</b> dibina di hutan untuk dapat kayu.'), when: g => g.t > 8 },
  { id: 'house', text: () => T('Population full? Build a <b>House</b>: +8 population.', 'Penduduk penuh? Bina <b>Rumah</b>: +8 penduduk.'), when: g => g.me.cap - g.me.pop <= 2 },
  { id: 'balai', text: () => T('Build a <b>Hall of learning</b>. Tap it to upgrade: it unlocks new buildings and the next age.', 'Bina <b>Balai Ilmu</b>. Tekan bangunan itu untuk naik taraf: ia membuka bangunan baharu dan zaman seterusnya.'), when: g => g.t > 60 },
  { id: 'army', text: () => T('Build <b>Barracks</b> and train a squad. Tap the squad, then tap a hex to move. Tap an enemy to attack.', 'Bina <b>Berek</b> dan latih pasukan. Tekan pasukan, kemudian tekan petak untuk bergerak. Tekan musuh untuk menyerang.'), when: g => g.t > 100 },
  { id: 'edge', text: () => T('<b>Stones</b> along the ground mean an edge: nobody walks there. Go up or down at a <b>ramp with arrows</b>. Choose soldiers and the edges turn orange, the ramps green.', '<b>Batu</b> di tepi tanah bermaksud cerun: tiada siapa boleh lalu. Naik atau turun di <b>tanjakan beranak panah</b>. Pilih askar dan tepi jadi jingga, tanjakan jadi hijau.'), when: g => g.sel.length > 0 },
  { id: 'banner', text: () => T('New squads get a <b>banner</b> at the top. Tap: choose. Tap again: go there. <b>Drag it onto another banner</b> to join them, or onto the land or small map to send them.', 'Pasukan baharu dapat <b>panji</b> di atas. Tekan: pilih. Tekan lagi: pergi ke situ. <b>Seret ke panji lain</b> untuk gabung, atau ke tanah atau peta kecil untuk hantar mereka.'), when: g => g.mySquads().length > 0 },
  { id: 'split', text: () => T('<b>Drag</b> from your squad to the next hex to split it. Drag onto another squad to join them into one army: swords, archers, riders and cannons can mix, up to 50 on a tile.', '<b>Seret</b> pasukan ke petak sebelah untuk pecahkan. Seret ke pasukan lain untuk gabung jadi satu: pedang, pemanah, berkuda dan meriam boleh bercampur, hingga 50 satu petak.'), when: g => g.mySquads().some(s => s[6] >= 6) },
  { id: 'age', text: () => T('With 2 research lines done and enough resources, tap <b>Age up</b>. Every building and soldier upgrades at once.', 'Bila 2 kajian siap dan sumber cukup, tekan <b>Naik zaman</b>. Semua bangunan dan askar naik taraf serentak.'), when: g => RESEARCH_IDS.filter(k => g.me.research[k] >= 1).length >= 1 },
  { id: 'flag', text: () => T('Tap your Barracks and press <b>🚩 Put flag</b>. New soldiers walk to that place by themselves.', 'Tekan Berek dan pilih <b>🚩 Letak bendera</b>. Askar baharu berjalan ke tempat itu sendiri.'), when: g => g.snap.b.some(b => b[2] === g.me_id && b[1] === 'berek' && b[5] >= 100) },
  { id: 'town', text: () => T('You can start a new <b>Town</b> on free land outside your borders. Build > Town: a wagon drives there and unpacks.', 'Anda boleh buka <b>Kota</b> baharu di tanah kosong luar sempadan. Bina > Kota: sebuah gerabak pergi ke sana dan membinanya.'), when: g => g.me.research.civic >= 1 },
  { id: 'magic', text: () => T('Tap <b>👻</b> for folklore power. Build your <b>Folklore house</b>, train the <b>shaman</b>, then send ghosts to steal from enemies. A <b>Ward post</b> protects your own land.', 'Tekan <b>👻</b> untuk kuasa mistik. Bina <b>Rumah Mistik</b>, latih <b>pawang</b>, kemudian hantar hantu mencuri dari musuh. <b>Tiang Penangkal</b> melindungi tanah anda.'), when: g => g.me.age >= 1 },
  { id: 'lair', text: () => T('You found a <b>wild place</b>! Beat its guards, then keep soldiers beside it for 5 seconds. It is yours: gifts, and maybe a new creature to train.', 'Anda jumpa <b>tempat liar</b>! Tewaskan pengawalnya, kemudian letak askar di sebelahnya selama 5 saat. Ia jadi milik anda: hadiah, dan mungkin makhluk baharu untuk dilatih.'), when: g => g.t > 90 && g.snap.b.some(b => isLair(b[1]) && g.R.explored[b[3]]) },
  { id: 'boss', text: () => T('Three <b>bosses</b> are awake. They never leave their place, but they are strong: bring 70 soldiers or more. The one who lands the <b>last blow</b> gets a great power for the whole match. Tap <b>👹</b> to see them.', 'Tiga <b>raja makhluk</b> sudah bangun. Mereka tidak meninggalkan tempat mereka, tetapi sangat kuat: bawa 70 askar atau lebih. Siapa beri <b>pukulan terakhir</b> dapat kuasa besar sepanjang perlawanan. Tekan <b>👹</b> untuk lihat.'), when: g => (g.snap.bs || []).some(b => b[1]) },
  { id: 'night', text: () => T('It is <b>night</b>. Armies see less far, so enemies can sneak up on you. <b>Watchtowers</b> and <b>Ward posts</b> have torches that light up the land. Ghosts are stronger now.', 'Hari sudah <b>malam</b>. Askar tidak nampak jauh, jadi musuh boleh menyelinap. <b>Menara</b> dan <b>Tiang Penangkal</b> ada obor yang menerangi tanah. Hantu lebih kuat sekarang.'), when: g => g.R.nightOn && nightAt(g.t) > 0.5 },
  { id: 'boat', text: () => T('Your boat carries 4 squads. Choose soldiers and tap land <b>across the water</b>: the boat fetches them and brings them there.', 'Bot anda membawa 4 pasukan. Pilih askar dan tekan daratan <b>di seberang air</b>: bot akan ambil dan hantar mereka.'), when: g => g.mySquads().some(s => s[2] === 'boat') },
];

export class Game {
  // opts: { map, meta:{players,me}, send(cmd), sim (host/solo only), net (host only: fn(snap)), winMode, onQuit }
  constructor(opts) {
    this.o = opts; this.map = opts.map; this.meta = opts.meta; if (!this.meta.players.some(p => p.wild)) this.meta.players.push({ id: this.meta.players.length, name: T('The wild', 'Alam liar'), kingdom: 'wild', color: WILD_COLOR, team: WILD_TEAM, wild: true }); this.me_id = opts.meta.me; this.sim = opts.sim || null;
    this.R = new Renderer($('view'), this.map, this.meta);
    this.R.onGameEvent = (e) => this.onEvent(e); this.R.nightOn = !!opts.night;
    this.groups = Array.from({ length: 10 }, () => []);
    this.sel = []; this.selB = 0; this.buildType = null; this.panelKind = null; this.t = 0;
    this.tipsOn = localStorage.getItem('nus-tips') !== 'off'; this.tipsDone = new Set(JSON.parse(localStorage.getItem('nus-tips-done') || '[]'));
    this.cardText = {}; this.games = +(localStorage.getItem('nus-games') || 0) + 1; localStorage.setItem('nus-games', this.games);
    this.acc = 0; this.netAcc = 0; this.running = true; this.ended = false; this.spectating = false;
    this.bindHud(); this.bindInput(); this.onLang = () => { if (this.snap) { this.updateHud(); this.refreshPanel(); if (this.tipShown) $('tipText').innerHTML = this.tipShown.text(); if (this.buildType) this.buildText(); if (this.flagB) this.flagText(); if (this.magic) this.magicMark(); } }; window.addEventListener('nus-lang', this.onLang);
    $('hud').classList.remove('hidden');
    if (this.sim) this.applySnap(this.sim.snapshot('local', true));
    this.last = performance.now();
    requestAnimationFrame(this.loop.bind(this));
    // host keeps the battle running when the page is hidden (phone screen off / other app)
    this.runHidden();
  }
  // this phone becomes the host (sim given), or stops being it
  setRole(sim, send, net) { this.sim = sim; this.o.send = send; this.o.net = net; this.acc = this.netAcc = 0; if (this.bg) { clearInterval(this.bg); this.bg = null; } if (sim) { this.applySnap(sim.snapshot('local', true)); this.runHidden(); } }
  runHidden() {
    if (this.sim) { this.bgLast = performance.now(); this.bg = setInterval(() => { const now = performance.now(); const dt = (now - this.bgLast) / 1000; this.bgLast = now; if (document.hidden && this.running) { this.acc += Math.min(dt, 5) - DT * 0; this.tickSim(0, 60); this.last = now; } }, 250); }
  }
  destroy() { this.running = false; window.removeEventListener('nus-lang', this.onLang); if (this.onKey) window.removeEventListener('keydown', this.onKey); if (this.bg) clearInterval(this.bg); $('hud').classList.add('hidden'); $('panel').classList.add('hidden'); $('buildBar').classList.add('hidden'); document.body.classList.remove('panel-open', 'sel'); const pb = $('panelBody'); pb.replaceWith(pb.cloneNode(false)); $('cardInfo').classList.add('hidden'); this.R.r.dispose(); const ctx = $('labels').getContext('2d'); ctx.clearRect(0, 0, 9999, 9999); }

  // ---------- loop ----------
  loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.bgLast = now;
    if (this.sim && !this.paused) this.tickSim(dt, 5);
    this.R.frame(dt, (id) => this.groupOf(id)); if (this.snap) this.findPlaces(dt); if (this.snap) this.workSounds(dt);
    this.drawMinimap(); if (this.snap) this.drawEdges();
    requestAnimationFrame(this.loop.bind(this));
  }
  tickSim(dt, maxSteps) {
    this.acc += dt; let steps = 0;
    while (this.acc >= DT && steps < maxSteps) { this.sim.step(); this.acc -= DT; steps++; }
    if (this.acc > 1) this.acc = 1;
    if (steps) {
      this.applySnap(this.sim.snapshot('local'));
      if (this.o.net) { this.netAcc += steps * DT; if (this.netAcc >= 0.5) { this.netAcc = 0; this.o.net(this.sim.snapshot('net')); } }
    }
  }
  applySnap(snap) {
    if (this.R.fresh && this.snap && snap.t < this.snap.t - 1) this.R.fresh(); // went back a few seconds: a new host
    this.snap = snap; this.t = snap.t; this.on = snap.s.filter(s => s[8] !== 'in'); // soldiers inside a boat stand on no hex
    const P = snap.p.map(a => ({ id: a[0], alive: !!a[1], age: a[2], ageUp: a[3], res: Object.fromEntries(RES.map((k, i) => [k, a[4][i]])), pop: a[5], cap: a[6], research: Object.fromEntries(RESEARCH_IDS.map((k, i) => [k, a[7][i]])), researching: a[8] || null, idle: a[9], rakyat: a[10], score: a[11], wonderHold: a[12], autoW: !!a[13], kills: a[14], sem: a[15] || 0, cool: a[16] || 0, pow: a[17] || [-1, -1, -1] })); // pow: -1 not yours, 0 ready, else seconds to wait
    this.P = P; this.me = P[this.me_id];
    this.R.applySnap(snap); this.on = this.on.filter(s => this.R.allies.has(s[1]) || !this.R.ninjaHidden(s)); if (this.magic) this.magicMark();
    // prune selection / groups
    const ids = new Set(snap.s.map(s => s[0]));
    this.sel = this.sel.filter(id => ids.has(id));
    for (let i = 0; i < 10; i++) this.groups[i] = this.groups[i].filter(id => ids.has(id));
    if (this.selB && !snap.b.some(b => b[0] === this.selB)) { this.selB = 0; if (this.panelKind === 'building') this.closePanel(); }
    this.R.selected = new Set(this.sel); this.R.selBuilding = this.selB;
    this.watchHits(snap); this.watchArmies(snap); this.watchOdds(); this.updateHud();
    if (snap.over && !this.ended && !this.overLook) { this.overLook = true; const fell = snap.over.how === 'conquest' && this.lastPalace !== undefined; if (fell) this.R.focusHex(this.lastPalace); setTimeout(() => { if (this.running && !this.ended) this.showEnd(snap.over); }, fell ? 3200 : 600); } // first look at the palace that falls
    if (!this.me.alive && !this.spectating && !this.ended) { this.spectating = true; this.toast(T('Your Palace has fallen. You can keep watching.', 'Istana anda telah tumbang. Anda boleh terus menonton.'), true); this.R.meta.spectate = true; this.R.refreshTiles(); }
    if (this.tipsOn && !this.tipShown) this.nextTip();
    this.refreshPanelSoon();
  }
  send(c) { this.o.send(c); }
  mySquads() { return this.snap ? this.snap.s.filter(s => s[1] === this.me_id) : []; }
  squad(id) { return this.snap.s.find(s => s[0] === id); }
  bld(id) { return this.snap.b.find(b => b[0] === id); }
  groupOf(id) { for (let i = 0; i < 10; i++) if (this.groups[i].includes(id)) return i + 1; return 0; }
  uName(u) { return unitName(this.kingdom(), u, this.me.age); } // the name of this age
  kingdom() { return this.meta.players[this.me_id].kingdom; }

  // ---------- events ----------
  onEvent(e) {
    const [k] = e; const mine = (pid) => pid === this.me_id;
    this.R.FX.onSound ||= play; if (k === 'clash' && this.R.seen(e[1])) play('clash', 0.7);
    else if (k === 'arrow' && this.R.seen(e[1])) play(e[5] === 'siege' || e[5] === 'ship' || e[5] === 'mecha' || isBoss(e[5]) ? 'boom' : 'arrow', 0.7);
    else if (k === 'noboat' && mine(e[1])) { play('alert'); const pier = this.countMine('jeti') || this.countMine('pelabuhan'); this.toast(e[2] ? T('Not enough boats: some squads stay here', 'Bot tidak cukup: sebahagian pasukan tinggal') : pier ? T('They need a boat to cross the water. Train a Transport boat at the pier', 'Perlu bot untuk menyeberang. Latih Bot pengangkut di jeti') : T('They need a boat to cross the water. Build a pier first', 'Perlu bot untuk menyeberang. Bina jeti dahulu'), true); }
    else if (k === 'aboard' && mine(e[1])) { const now = performance.now(); if (now - (this._ab || 0) > 9000) { this._ab = now; this.toast(T('Soldiers are getting into the boat', 'Askar sedang menaiki bot')); } }
    else if (k === 'landed' && mine(e[1])) { play('order'); this.toast(T('The boat has landed', 'Bot sudah mendarat')); }
    else if (k === 'hitback' && mine(e[1])) { if (performance.now() - (this._hb || -1e9) > 20000) { this._hb = performance.now(); play('alert'); this.toast(T('⚔ Your army is attacked and fights back. Give a new order to make it leave', '⚔ Askar anda diserang dan melawan balik. Beri arahan baharu untuk pergi'), true); } }
    else if (k === 'sunk' && mine(e[1])) { play('alert'); this.toast(T('A boat sank with soldiers on it!', 'Bot karam bersama askar!'), true); }
    else if (k === 'wagon' && mine(e[1])) { play('order'); this.toast(T('The town wagon is on its way', 'Gerabak kota sedang bergerak')); }
    else if (k === 'nosettle' && mine(e[1])) { play('alert'); this.toast(T('The wagon cannot build there. Tap the wagon and move it', 'Gerabak tidak boleh bina di situ. Tekan gerabak dan gerakkan'), true); }
    else if ((k === 'sdie' || k === 'bdie') && this.R.seen(e[1])) { play('die', 0.6); if (e[2] === 'istana') { this.lastPalace = e[1]; if (mine(e[3])) this.toast(T('Your Palace was destroyed', 'Istana anda musnah'), true); } }
    else if (k === 'place' && mine(e[3])) play('build');
    else if (k === 'cleared') { if (mine(e[2])) { play('done'); this.toast(T('Land is clear: +', 'Tanah sudah lapang: +') + e[3] + ' ' + ICON.wood); } }
    else if (k === 'built' && mine(e[3])) { play('done'); this.toast(bldName(this.kingdom(), e[2]) + T(' is ready', ' sudah siap')); }
    else if (k === 'repaired' && mine(e[3])) { play('done'); this.toast(bldName(this.kingdom(), e[2]) + T(' is repaired', ' sudah dibaiki')); }
    else if (k === 'trained' && mine(e[3]) && e[4]) { this.autoBanner(e[4]); }
    else if (k === 'split' && mine(e[3])) this.autoBanner(e[1]);
    else if (k === 'age') { if (mine(e[1])) { play('gong'); this.toast(T('Your kingdom reached the ', 'Kerajaan anda mencapai ') + ageName(e[2])); } else this.toast(this.meta.players[e[1]].name + T(' reached the ', ' mencapai ') + ageName(e[2])); }
    else if (k === 'research' && mine(e[1])) { play('done'); this.toast(resLine(e[2]).name + T(' level ', ' tahap ') + e[3] + T(' done', ' siap')); }
    else if (k === 'folk') { if (mine(e[1])) { play('alert'); this.toast(T('Your villagers are being attacked! They stop working', 'Rakyat anda diserang! Mereka berhenti bekerja'), true); this.hit(e[2]); } }
    else if (k === 'vdie') { if (this.R.seen(e[1])) play('die', 0.4); }
    else if (k === 'alert' && mine(e[1])) { play('alert'); this.hit(e[2]); const b = this.snap.b.find(x => x[3] === e[2] && x[2] === this.me_id); this.toast(T('Your ', '') + `<b>${b ? bldName(this.kingdom(), b[1]) : T('land', 'Tanah')}</b> ${T('is under attack! Tap to see', 'anda diserang! Tekan untuk lihat')}`, true, '', e[2]); }
    else if (this.spiritEvent(e) || this.bossEvent(e)) { /* shown there */ }
    else if (k === 'elim') this.toast(this.meta.players[e[1]].name + T(' has been defeated', ' telah tewas'), mine(e[1]));
    else if (k === 'bdie' && mine(e[3]) && e[2] === 'istana') this.toast(T('Your Palace was destroyed', 'Istana anda musnah'), true);
  }
  autoBanner(id) { if (this.groupOf(id)) return; const i = this.groups.findIndex(g => g.length === 0); if (i >= 0) this.groups[i] = [id]; }

  // ---------- HUD ----------
  bindHud() {
    document.querySelectorAll('[data-fold]').forEach(b => b.onclick = () => { $(b.dataset.fold).classList.add('hidden'); document.querySelector(`[data-unfold="${b.dataset.fold}"]`).classList.remove('hidden'); });
    document.querySelectorAll('[data-unfold]').forEach(b => b.onclick = () => { $(b.dataset.unfold).classList.remove('hidden'); b.classList.add('hidden'); });
    this.bindBanners();
    $('aBuild').onclick = () => { audioUnlock(); this.openBuild(); }; $('aTrain').onclick = () => { audioUnlock(); this.openTrain(); play('click'); };
    $('aMagic').onclick = () => { audioUnlock(); this.openMagic(); };
    $('aBoss').onclick = () => { audioUnlock(); this.aim = ''; this.openBoss(); };
    $('aLearn').onclick = () => { audioUnlock(); this.openResearch(); };
    $('aAge').onclick = () => { audioUnlock(); this.openResearch(); };
    $('panelClose').onclick = () => this.closePanel(); this.bindInfo();
    $('buildBarCancel').onclick = () => this.exitBuild(); $('buildBarOk').onclick = () => this.fireStrike(); $('buildBarNext').onclick = () => { play('click'); this.nextPalace(); };
    $('resList').onpointerdown = e => { const c = e.target.closest('[data-r]'); if (c) { audioUnlock(); play('click'); this.tapRes(c.dataset.r); } };
    $('tSplit').onclick = () => this.toolSplit();
    $('tMerge').onclick = () => { if (this.sel.length >= 2) { this.send({ type: 'merge', sq: this.sel }); play('order'); } else this.toolMergeNearby(); };
    $('tForm').onclick = () => { if (!this.sel.length) return; const s = this.squad(this.sel[0]); const order = ['block', 'line', 'square']; const f = order[(order.indexOf(s[9]) + 1) % 3]; this.send({ type: 'formation', sq: this.sel, f }); this.toast({ block: T('Block: balanced', 'Blok: seimbang'), line: T('Line: +15% attack, -15% defence', 'Barisan: +15% serangan, -15% pertahanan'), square: T('Square: +30% defence, slow', 'Segi empat: +30% pertahanan, perlahan') }[f]); };
    $('tRetreat').onclick = () => { if (this.sel.length) { this.send({ type: 'retreat', sq: this.sel }); play('order'); } };
    $('tStop').onclick = () => { if (this.sel.length) { this.send({ type: 'stop', sq: this.sel }); play('order'); } }; $('tNone').onclick = () => { this.select([]); play('click'); };
    const onOff = b => b ? T('on', 'hidup') : T('off', 'mati'), menuText = () => { $('gmSound').textContent = T('Sound: ', 'Bunyi: ') + onOff(soundOn()); $('gmTips').textContent = T('Tips: ', 'Petua: ') + onOff(this.tipsOn); }; this.menuText = menuText;
    $('btnMenu').onclick = () => { $('gameMenu').classList.remove('hidden'); menuText(); };
    $('gmClose').onclick = () => $('gameMenu').classList.add('hidden');
    $('gmSound').onclick = () => { setSound(!soundOn()); menuText(); };
    $('gmTips').onclick = () => { this.tipsOn = !this.tipsOn; localStorage.setItem('nus-tips', this.tipsOn ? 'on' : 'off'); menuText(); if (!this.tipsOn) $('tip').classList.add('hidden'); };
    $('gmResign').onclick = () => { if (confirm(T('Give up this battle?', 'Menyerah kalah?'))) { this.send({ type: 'resign' }); $('gameMenu').classList.add('hidden'); } };
    $('gmQuit').onclick = () => { $('gameMenu').classList.add('hidden'); this.o.onQuit && this.o.onQuit(); };
    $('tipNext').onclick = () => { $('tip').classList.add('hidden'); this.tipShown = false; };
    $('tipOff').onclick = () => { this.tipsOn = false; localStorage.setItem('nus-tips', 'off'); $('tip').classList.add('hidden'); };
    $('endMenu').onclick = () => { $('endDlg').classList.add('hidden'); this.o.onQuit && this.o.onQuit(); };
    $('endWatch').onclick = () => { $('endDlg').classList.add('hidden'); };
    $('splitCancel').onclick = () => $('splitDlg').classList.add('hidden');
    $('splitKinds').oninput = () => this.updateSplitInfo();
    $('splitRange').oninput = () => this.updateSplitInfo();
    $('splitOk').onclick = () => { const d = this.splitDlg; if (d) { const mix = this.splitMix(), n = mix ? Object.values(mix).reduce((a, b) => a + b, 0) : +$('splitRange').value; if (n < 1 || n >= d.n) { this.toast(T('Choose who goes, somebody must stay', 'Pilih siapa pergi, mesti ada yang tinggal'), true); return; } this.send({ type: 'split', sq: d.id, n, mix, hex: d.hex }); play('order'); } $('splitDlg').classList.add('hidden'); };
    const turn = (a) => { this.R.turnTo((this.R.yawGoal ?? this.R.yaw) + a); play('click'); };
    this.exitFlag = () => { this.flagB = 0; $('buildBar').classList.add('hidden'); };
    $('camL').onclick = () => turn(-Math.PI / 4); $('camR').onclick = () => turn(Math.PI / 4); $('camN').onclick = () => { this.R.north(); play('click'); };
    this.onKey = (e) => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (k === 'q') turn(-Math.PI / 4); else if (k === 'e') turn(Math.PI / 4); else if (k === 'n') this.R.north(); };
    window.addEventListener('keydown', this.onKey);
    const mm = $('minimap');
    const mmGo = (e, first) => { const r = mm.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width, fz = (e.clientY - r.top) / r.height; const [x0, z0, x1, z1] = this.R.bounds; let x = x0 + fx * (x1 - x0), z = z0 + fz * (z1 - z0); const f = first && (this.fights || []).find(f => Math.hypot(f.x - x, f.z - z) < f.r + (x1 - x0) * 0.09); if (f) { x = f.x; z = f.z; } this.R.target.x = x; this.R.target.z = z; }; // a tap near a red ring goes right to the fight
    mm.onpointerdown = (e) => { e.stopPropagation(); mmGo(e, true); mm.setPointerCapture(e.pointerId); mm.onpointermove = (ev) => mmGo(ev); };
    mm.onpointerup = () => { mm.onpointermove = null; };
  }
  // every kingdom with its age and score, the best on top
  drawRanks() {
    const M = this.meta.players, L = this.P.filter(p => !M[p.id].wild).sort((a, b) => b.alive - a.alive || b.score - a.score || a.id - b.id), sig = T('en', 'bm') + L.map(p => [p.id, +p.alive, p.age, p.score, M[p.id].name, p.pow.map(v => Math.sign(v))].join()).join('|'); if (sig === this._rk) return; this._rk = sig;
    const old = this.rankAge || {}, now = Date.now(); this.rankAge = {}; this.rankUp = this.rankUp || {}; for (const p of L) { this.rankAge[p.id] = p.age; if (p.id in old && old[p.id] < p.age) this.rankUp[p.id] = now + 6000; }
    const anyPow = L.some(p => p.pow.some(v => v >= 0)), box = $('rankList'); document.body.classList.toggle('pows', anyPow); box.textContent = ''; L.forEach((p, i) => { const d = document.createElement('div'); d.className = 'rk' + (p.id === this.me_id ? ' me' : '') + (p.alive ? '' : ' out') + (this.rankUp[p.id] > now ? ' up' : ''); d.title = M[p.id].name + ' · ' + ageName(p.age) + ' · ' + p.score + BOSS_IDS.filter((k, i) => p.pow[i] >= 0).map(k => ' · ' + bossOf(k).strike).join('');
      const add = (c, t) => { const e = document.createElement('span'); e.className = c; e.textContent = t; d.append(e); return e; }; add('dot', '').style.background = M[p.id].color; add('nm', M[p.id].name); add('ag', p.alive ? ['I', 'II', 'III', 'IV'][p.age] : '✕'); if (anyPow) { const w = add('pw', ''); BOSS_IDS.forEach((k, i) => { const s = document.createElement('i'); s.textContent = p.pow[i] >= 0 ? BOSSES[k].power : ''; if (p.pow[i] > 0) s.className = 'rest'; w.append(s); }); } add('sc', (i === 0 && p.alive ? '👑' : '') + p.score); box.append(d); });
  }
  updateHud() {
    this.drawRanks();
    const me = this.me; if (!me) return;
    const lowK = this.lowSet();
    const E = this.economy(), wait = this.sitesWaiting().length, rh = RES.map(k => `<button data-r="${k}" class="rs ${lowK[k] ? 'low' : ''}" aria-label="${resName(k)}"><span>${ICON[k]}${me.res[k]}</span><small><i>${WORK_ICON[k]}${E.n[k]}</i> <b>+${Math.round(E.rate[k] * 60)}</b></small></button>`).join('') + `<button data-r="men" class="rs men" aria-label="${T('Population and free villagers', 'Penduduk dan rakyat bebas')}"><span>👥${me.pop}/${me.cap}</span><small class="${wait ? 'bad' : me.idle ? 'ok' : ''}">🧍${me.idle} ${T('free', 'bebas')}</small></button>`; if (this._rh !== rh) { this._rh = rh; $('resList').innerHTML = rh; }
    $('ageChip').textContent = ageName(me.age) + (me.ageUp >= 0 ? ' ' + Math.round(me.ageUp * 100) + '%' : '');
    const win = this.o.winMode;
    $('timer').textContent = win === 'score' ? fmt(MATCH_SECONDS - this.t) : fmt(this.t); { const sky = !this.R.nightOn || nightAt(this.t) <= 0.5 ? '' : this.snap.mn ? '🌕' : '🌙'; if (sky) $('timer').textContent = sky + $('timer').textContent; }
    this.drawBanners();
    const hasSel = this.sel.length > 0;
    $('tools').classList.toggle('hidden', !hasSel); document.body.classList.toggle('sel', hasSel); if (hasSel) this.squadBar();
    // the hall of learning calls for attention when there is something to upgrade
    const hall = this.snap.b.some(b => b[2] === this.me_id && b[1] === 'balai' && b[5] >= 100), go = hall && (this.ageReady() === true || RESEARCH_IDS.some(k => this.resWhy(k) === null)), res = me.researching;
    this.R.hint = !hall ? null : go ? { go: true, text: T('Upgrade', 'Naik taraf') } : { prog: res ? res[1] : me.ageUp >= 0 ? me.ageUp : -1 };
    $('aLearn').classList.toggle('call', !!go); $('aLearn').textContent = res ? Math.round(res[1] * 100) + '%' : T('Upgrade', 'Naik taraf');
    this.wantHall = !hall && !this.countMine('balai') && this.lockWhy('balai') === null && me.rakyat >= 5; $('aBuild').classList.toggle('call', this.wantHall && !this.buildType); $('aBuild').textContent = T('Build', 'Bina');
    const sh = this.shaman(); $('aMagic').classList.toggle('hidden', me.age < 1); $('aMagic').textContent = sh ? (this.snap.mn ? '🌕 ' + T('Free', 'Percuma') : '👻 ' + me.sem) : '👻'; $('aMagic').classList.toggle('ready', !!sh && (this.snap.mn || me.sem >= MAGIC[this.kingdom()].ghost));
    const bo = this.snap.bs || [], tr = this.snap.tr, own = me.pow.some(v => v >= 0), can = me.pow.some(v => v === 0), rest = Math.min(...me.pow.filter(v => v > 0)), up = bo.some(b => b[1]), soon = bo.some(b => b[2] >= 0 && b[2] <= 60), sale = tr && tr[7] < 0; $('aBoss').classList.toggle('hidden', !(own || up || soon || sale)); $('aBoss').classList.toggle('ready', !!(can || sale)); this.powerReady(me.pow); const bt = can ? BOSS_IDS.filter((k, i) => me.pow[i] === 0).map(k => BOSSES[k].power).join('') : own ? '⏳' + fmt(rest) : sale && !up ? '⛵' : '👹'; if ($('aBoss').textContent !== bt) $('aBoss').textContent = bt;
    const team = this.meta.players[this.me_id].team; $('danger').classList.toggle('hidden', !(this.snap.st || []).some(x => x[2] >= 0 && this.meta.players[x[2]].team === team));
    $('aAge').classList.toggle('ready', this.ageReady() === true);
    $('aAge').textContent = me.age >= 3 ? T('Top age', 'Zaman akhir') : me.ageUp >= 0 ? Math.round(me.ageUp * 100) + '%' : T('Age up', 'Naik zaman');
  }
  // what my land makes in a second, how many work places there are, and who works there
  economy() {
    if (this._eco && this._eco.t === this.t) return this._eco; const me = this.me, k = this.kingdom(), E = { t: this.t, rate: { food: 0, wood: 0, gold: 0, iron: 0 }, n: { food: 0, wood: 0, gold: 0, iron: 0 }, men: { food: 0, wood: 0, gold: 0, iron: 0 }, room: { food: 0, wood: 0, gold: 0, iron: 0 }, kinds: {} }, L = this.snap.b.filter(b => b[2] === this.me_id && b[5] >= 100), boon = 1 + 0.1 * L.filter(b => b[1] === 'l_bunian').length;
    for (const b of L) { const g = makes(k, b[1], b[9] & 8 ? 0 : b[6], me.age, me.research.trade, boon, extraOf(k, b[1], this.map, b[3], this.snap.p.filter(p => p[1]).length - 2)); for (const r in g) E.rate[r] += g[r]; const d = BUILDINGS[b[1]]; if (d.prod) for (const r in d.prod) { E.n[r]++; E.men[r] += b[6]; E.room[r] += d.slots; E.kinds[b[1]] = (E.kinds[b[1]] || 0) + 1; } }
    return this._eco = E;
  }
  // the first look at a new kind of land
  findPlaces(dt) {
    if ((this._fp = (this._fp || 0) - dt) > 0 || this.meta.spectate) return; this._fp = 1; this.found = this.found || new Set(); for (const b of this.snap.b) if (isLair(b[1]) && !this.found.has(b[1]) && this.R.explored[b[3]]) { this.found.add(b[1]); if (this.t > 5) { play('done', 0.5); this.toast(T('New land found: ', 'Tanah baharu ditemui: ') + '<b>' + placeName(b[1]) + '</b>', false, b[1]); } return; }
  }
  crewOf(id) { const c = (this.snap.cw || []).find(x => x[0] === id); return c ? c[1] : 0; }
  sitesWaiting() { return this.snap.b.filter(b => b[2] === this.me_id && b[9] & 16); }
  // tap a number at the top: the story behind it
  tapRes(r) {
    const E = this.economy(), k = this.kingdom(); if (r === 'men') { this.openFree(); return; }
    const L = Object.keys(E.kinds).filter(t => BUILDINGS[t].prod[r]).map(t => E.kinds[t] + ' ' + bldName(k, t)).join(', '); this.toast(`<b>${resName(r)}: +${Math.round(E.rate[r] * 60)} ${T('a minute', 'seminit')}</b><br>${L ? L + ' · ' + E.men[r] + '/' + E.room[r] + T(' villagers', ' rakyat') : T('No work place for it yet', 'Belum ada tempat kerja untuknya')}${r !== 'iron' ? '<br>' + T('Your Palace and towns give a little too', 'Istana dan kota juga beri sedikit') : ''}`);
  }
  // show the villagers without a job
  openFree() {
    const A = this.R.life.wk.get(this.me_id) || [], L = A.filter(w => !w.job); this._fi = ((this._fi ?? -1) + 1) % Math.max(1, L.length); const w = L[this._fi], s = this.sitesWaiting()[0];
    if (!w) { this.toast(s ? T('Nobody is free to build. Train villagers at the Palace, or tap the building and call one from work', 'Tiada rakyat bebas untuk membina. Latih rakyat di Istana, atau tekan bangunan itu dan panggil dari kerja') : T('Everybody has a job. Train villagers at the Palace to build faster', 'Semua ada kerja. Latih rakyat di Istana untuk membina lebih laju'), !!s); if (s) this.R.focusHex(s[3]); if (!s) { const p = this.snap.b.find(b => b[2] === this.me_id && b[1] === 'istana'); if (p) this.selectBuilding(p[0]); } return; }
    this.R.target.x = w.x; this.R.target.z = w.z; if (this.R.dist > 9) this.R.dist = 9; this.selectWorker(w);
  }
  // close to the ground you hear what the people do
  workSounds(dt) {
    if ((this._wsT = (this._wsT || 0) - dt) > 0) return; this._wsT = 0.28 + Math.random() * 0.4; const R = this.R; if (R.dist > 13) return; const L = [];
    for (const b of this.snap.b) { const s = b[5] < 100 || b[9] & 2 ? this.crewOf(b[0]) && !(b[9] & 12) ? b[9] & 32 ? 'chop' : 'hammer' : '' : (b[6] || !BUILDINGS[b[1]].slots) && !(b[9] & 8) ? WORK_SOUND[b[1]] : ''; if (!s || !R.seen(b[3])) continue; const [x, z] = this.map.world(b[3]), d = Math.hypot(x - R.target.x, z - R.target.z); if (d < 5.5) L.push([s, 1 - d / 5.5, x - R.target.x]); }
    if (!L.length) return; const q = L[Math.floor(Math.random() * L.length)]; ambient(q[0], q[1] * Math.min(1, (13.5 - R.dist) / 7), Math.max(-0.8, Math.min(0.8, q[2] / 5)));
  }
  // resources to show in red on top: what the open building lacks, or what you just tried to buy
  lowSet() {
    const out = {}, me = this.me; if (this._low) { if (performance.now() < this._low.t) for (const k of missing(me.res, this._low.c, this._low.n)) out[k] = 1; else this._low = null; }
    const b = this.panelKind === 'building' && this.selB && this.bld(this.selB); if (b && b[5] >= 100) for (const u of TRAINS[b[1]] || []) for (const k of missing(me.res, unitCost(this.kingdom(), u, me.age))) out[k] = 1;
    if (this.buildType) for (const k of missing(me.res, buildCostFor(this.kingdom(), this.buildType, this.countMine(this.buildType)))) out[k] = 1;
    return out;
  }
  needMore(c, n = 1) { this._low = { c, n, t: performance.now() + 4000 }; this.toast(noRes(this.me.res, c, n), true); play('alert'); this.updateHud(); }
  // small bar in the corner instead of a big window
  squadBar() {
    const L = this.sel.map(id => this.squad(id)).filter(Boolean); if (!L.length) return; const k = this.kingdom(), one = L.length === 1 && L[0], n = L.reduce((a, s) => a + s[6], 0), hp = Math.round(L.reduce((a, s) => a + s[7] * s[6], 0) / Math.max(1, n));
    const mx = one && this.mixOf(one), name = mx && mx.length > 1 ? T('Army', 'Angkatan') : one ? this.uName(one[2]) : L.length + T(' squads', ' pasukan'), room = one ? this.roomIn(one) : 0, cap = !one ? 0 : mx.length > 1 || PLACE[one[2]] && MIX[one[2]] ? MAX_SQUAD : unitStats(k, one[2]).maxSquad || MAX_SQUAD, sum = {}; for (const s of L) for (const [t, c] of this.mixOf(s)) if (MIX[t]) sum[t] = (sum[t] || 0) + c;
    const kinds = Object.keys(MIX).filter(t => sum[t]), front = kinds.reduce((a, t) => a + (!rear(t) ? sum[t] * MIX[t] : 0), 0), back = kinds.reduce((a, t) => a + (!rear(t) ? 0 : sum[t] * MIX[t]), 0), sad = one && ((this.snap.fx || []).find(x => x[0] === one[0]) || [0, 0])[1] & 32, team = one ? Math.round(100 * ((mx.length > 1 && front >= TEAM.need && back >= TEAM.need ? TEAM.atk : 1) * (mx.length > 1 && sum.hero ? LEAD.atk : 1) * (sad ? LEAD.sad : 1) - 1)) : 0;
    const role = this.armyRole(L), h = `${this.armyPics(L)}<span class="what"><b>${name}</b>${role ? `<small>${role}</small>` : ''}</span><span class="cnt">${mx && (mx.length > 1 || PLACE[one[2]] && MIX[one[2]]) ? room : n}${cap > 1 ? '/' + cap : ''}</span>${team ? `<span class="team${team < 0 ? ' low' : ''}" title="${T('Attack: front and back row together, hero in front', 'Serangan: barisan depan dan belakang, wira di depan')}">${sad ? '😨' : '⚔️'}${team > 0 ? '+' : ''}${team}%</span>` : ''}<i><u style="width:${hp}%;background:${hp > 50 ? '#7dde6a' : hp > 25 ? '#f2c230' : '#e85a4a'}"></u></i>`; if (this._sqH !== h) { this._sqH = h; $('sqInfo').innerHTML = h; }
    $('tMerge').classList.toggle('hot', L.length > 1 && L.some((a, i) => L.some((b, j) => j > i && this.joins(a, b) && this.roomIn(a) + this.roomIn(b) <= MAX_SQUAD))); $('tSplit').disabled = !(one && one[6] > 1); const kind = L.every(s => s[2] === L[0][2]) ? L[0][2] : '', spirit = kind === 'shaman' || kind === 'ghost', plain = !['boat', 'wagon', 'scout', 'shaman', 'ghost'].includes(kind), solo = false; for (const i of ['tSplit', 'tMerge', 'tForm']) $(i).classList.toggle('hidden', !plain);
    const x = $('tExtra'), load = L.reduce((a, s) => a + (s[2] === 'boat' ? s[13] || 0 : 0), 0), auto = kind === 'scout' && L.every(s => s[13]); x.classList.toggle('hidden', plain || solo || kind === 'ghost' || kind === 'boat' && !load); x.classList.toggle('primary', !auto); const M = magicOf(k), x2 = $('tExtra2'); x2.classList.toggle('hidden', kind !== 'shaman'); if (kind === 'shaman') { const t2 = `👻 ${unitName(k, 'ghost')} 🔮${M.ghost}`; if (x2.textContent !== t2) x2.textContent = t2; x2.classList.toggle('poor', this.me.sem < M.ghost); x.classList.toggle('poor', this.me.sem < M.cost || this.me.cool > 0); x2.onclick = () => this.enterMagic('ghost'); }
    const tx = kind === 'shaman' ? `${M.icon} ${M.name} ${this.me.cool > 0 ? Math.ceil(this.me.cool) + ' s' : '🔮' + M.cost}` : kind === 'scout' ? (auto ? T('👁 Exploring by itself: stop', '👁 Meninjau sendiri: henti') : T('👁 Explore by itself', '👁 Tinjau sendiri')) : kind === 'wagon' ? T('🏰 Build the town here', '🏰 Bina kota di sini') : T('⬇ Everybody out', '⬇ Turunkan semua') + ` (${load}/${boatCap(k) * L.length})`; if (x.textContent !== tx) x.textContent = tx;
    x.onclick = () => { if (kind === 'shaman') { this.enterMagic('power'); return; } play('order'); this.send({ type: kind === 'scout' ? 'auto' : kind === 'wagon' ? 'unpack' : 'unload', sq: this.sel, on: !auto }); if (kind === 'wagon') { const w = this.settleWhy(L[0][3]); if (w) this.toast(w, true); else this.select([]); } };
  }
  mixOf(s) { const m = (this.snap.mx || []).find(x => x[0] === s[0]); return m ? m[1] : [[s[2], s[6]]]; }
  roomIn(s) { return this.mixOf(s).reduce((a, [t, n]) => a + n * (MIX[t] || 1), 0); }
  joins(a, b) { return a[0] !== b[0] && a[1] === b[1] && (MIX[a[2]] && MIX[b[2]] ? true : a[2] === b[2] && (unitStats(this.kingdom(), a[2]).maxSquad || 9) > 1); }
  capOf(s) { return MIX[s[2]] ? MAX_SQUAD : unitStats(this.kingdom(), s[2]).maxSquad || MAX_SQUAD; }
  // go: a tile. A tap on the message shows it
  toast(text, bad = false, pic = '', go = -1) { const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : '') + (pic ? ' pic' : ''); d.innerHTML = pic ? art(pic) + `<span>${text}</span>` : text; if (go >= 0) { d.classList.add('go'); d.onclick = () => { this.R.focusHex(go, Math.min(this.R.dist, 12)); d.remove(); }; } const t = $('toasts'); t.appendChild(d); while (t.children.length > 3) t.firstChild.remove(); setTimeout(() => d.remove(), pic ? 4800 : 3300); if (pic) d.style.animationDuration = '4.8s'; }
  nextTip() {
    for (const tip of TIPS) {
      if (this.tipsDone.has(tip.id)) continue;
      if (!tip.when(this)) return;
      this.tipsDone.add(tip.id); localStorage.setItem('nus-tips-done', JSON.stringify([...this.tipsDone]));
      $('tipText').innerHTML = tip.text(); $('tip').classList.remove('hidden'); this.tipShown = tip; return;
    }
  }

  // ---------- banners ----------
  tapBanner(i) {
    audioUnlock(); const g = this.groups[i];
    if (!g.length) { if (this.sel.length) this.assignGroup(i); else this.toast(T('Select squads, then tap an empty banner to save them here', 'Pilih pasukan, kemudian tekan panji kosong untuk simpan di sini')); return; }
    const already = g.length === this.sel.length && g.every(id => this.sel.includes(id));
    this.select(g.slice());
    if (already) { const s = this.squad(g[0]); if (s) this.R.focusHex(s[3]); }
    play('click');
  }
  assignGroup(i) { for (let k = 0; k < 10; k++) this.groups[k] = this.groups[k].filter(id => !this.sel.includes(id)); this.groups[i] = this.sel.slice(); play('click'); this.toast(T('Saved to banner ', 'Disimpan di panji ') + (i + 1)); }

  // ---------- selection ----------
  select(ids) { this.sel = ids; this.selB = 0; this.R.selected = new Set(ids); this.R.selBuilding = 0; if (ids.length && this.panelKind) this.closePanel(); if (this.snap) this.watchOdds(); this.updateHud(); }
  selectBuilding(id) { this.R.life.selW = null; this.sel = []; this.selB = id; this.R.selected = new Set(); this.R.selBuilding = id; const b = this.bld(id); if (b && b[1] === 'balai' && b[5] >= 100) this.openResearch(true); else this.openBuildingPanel(); this.updateHud(); }

  selectWorker(w) { this.select([]); this.R.life.selW = w; this.openWorkerPanel(); }

  // ---------- input ----------
  bindInput() {
    const cv = $('view'); const pts = new Map(); let start = null, panFrom = null, pinch = null, mode = null, dragSq = null;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); this.R.zoomBy(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });
    cv.addEventListener('pointerdown', e => {
      audioUnlock(); if (e.button === 1) e.preventDefault(); cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) {
        start = { x: e.clientX, y: e.clientY, t: performance.now(), btn: e.button }; mode = null; panFrom = this.R.groundAt(e.clientX, e.clientY); const aimed = this.magic === 'strike' && this.aimHex >= 0, over = aimed ? this.R.pickHex(e.clientX, e.clientY) : -1; if (aimed && over >= 0 && e.button === 0 && this.map.dist(over, this.aimHex) <= BOSSES[this.aim].r) mode = 'aim';
        const hex = this.R.pickHex(e.clientX, e.clientY); const near = hex >= 0 && this.snap ? this.armyAt(e.clientX, e.clientY, e.pointerType === 'touch') : null, sq = near ? (near[1] === this.me_id ? near : null) : hex >= 0 && this.snap && !this.snap.b.some(b => this.map.on(b, hex)) ? this.on.find(s => s[3] === hex && s[1] === this.me_id) : null;
        dragSq = sq && e.button === 0 && !e.altKey && !this.magic ? sq : null;
      } else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: this.R.dist, ang: Math.atan2(b.y - a.y, b.x - a.x) }; mode = 'pinch'; }
    });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mode === 'pinch' && pts.size >= 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); this.R.dist = pinch.dist * pinch.d / Math.max(20, d); const ang = Math.atan2(b.y - a.y, b.x - a.x); let da = ang - pinch.ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; pinch.ang = ang; this.R.rotateBy(da); return; }
      if (!start) return;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (start.btn === 1 || (start.btn === 0 && e.altKey)) { mode = 'rotate'; this.R.rotateBy(-(e.clientX - (start.rx ?? start.x)) * 0.008); start.rx = e.clientX; return; }
      if (!mode && moved > 10) mode = dragSq ? 'split' : 'pan';
      if (mode === 'aim') { const h = this.R.pickHex(e.clientX, e.clientY); if (h >= 0 && h !== this.aimHex) this.aimAt(h); return; }
      if (mode === 'pan') this.R.pan(panFrom, e.clientX, e.clientY);
      if (mode === 'split') { const h = this.R.pickHex(e.clientX, e.clientY); if (h >= 0) this.R.setBuildHighlight([h]); }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (mode === 'pinch') { if (pts.size === 0) { mode = null; start = null; } return; }
      if (mode === 'aim' || mode === 'rotate') { start = null; mode = null; dragSq = null; return; }
      if (!start) return;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      const hex = this.R.pickHex(e.clientX, e.clientY);
      if (mode === 'split' && dragSq && hex >= 0 && hex !== dragSq[3]) {
        this.R.setBuildHighlight(this.buildType ? this.validHexes(this.buildType) : null);
        const other = this.on.find(s => s[3] === hex);
        if (other && other[1] === this.me_id && this.joins(dragSq, other)) { this.joinTo(dragSq, other); }
        else if (dragSq[6] > 1 && this.map.nb(dragSq[3]).includes(hex)) this.openSplit(dragSq, hex);
        else { this.select([dragSq[0]]); this.order(hex); }
      } else if (!mode && moved < 10) {
        if (start.btn === 2) { if (hex >= 0 && this.sel.length) this.order(hex); else if (hex >= 0 && this.selB && this.snap) { const b = this.bld(this.selB); if (b && b[5] >= 100 && TRAINS[b[1]]) this.putFlag(b[0], hex); } }
        else this.tap(hex, e.clientX, e.clientY, e.pointerType === 'touch');
      }
      start = null; mode = null; dragSq = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  tap(hex, x = -1, y = -1, touch = false) {
    if (hex < 0 || !this.snap) return; if (this.magic) { this.castAt(hex); return; }
    if (this.flagB) { this.putFlag(this.flagB, hex); return; } if (this.selB && !this.panelKind) { this.selB = 0; this.R.selBuilding = 0; }
    if (!this.buildType && !this.sel.length && x >= 0) { const w = this.R.life.pick(x, y, touch); if (w && w.o === this.me_id) { this.selectWorker(w); play('click'); return; } }
    // the army or the sign nearest to the finger comes first, only then the tile
    const aim = !this.buildType && x >= 0, hit = aim ? this.armyAt(x, y, touch) : null, pin = aim && !hit ? this.pinAt(x, y, touch) : null;
    if (hit && this.sel.length && this.foe(hit[1])) { this.attack(hit); return; } if (hit) hex = hit[3]; else if (pin) { hex = pin[3]; if (!this.sel.length && pin[2] === this.me_id) { this.selectBuilding(pin[0]); play('click'); return; } }
    if (this.buildType === 'kubu') { // walls go on the grid lines
      const all = this.validEdges(), q = x >= 0 ? this.R.pickEdge(x, y, all) : null; if (!q) { this.toast(T('Tap a green line inside your borders', 'Tekan garisan hijau dalam sempadan anda'), true); return; }
      if (!canPay(this.me.res, BUILDINGS.kubu.cost)) { this.needMore(BUILDINGS.kubu.cost); return; }
      this.send({ type: 'build', b: 'kubu', hex: q[0], n: q[1] }); this.R.setBuildHighlight(all.filter(e => e !== q)); return;
    }
    if (this.sel.length && !this.buildType && x >= 0 && !hit && !pin) { // soldiers chosen, an enemy villager tapped
      const w = this.R.life.pick(x, y, touch, true), b = w && this.bld(w.at || w.job || 0) || w && this.snap.b.find(b => b[2] === w.o && b[1] === 'istana'); if (b && this.foe(b[2])) { this.send({ type: 'order', sq: this.sel.slice(), hex: b[3], b: b[0], v: 1 }); this.R.pingTarget(b[3], 0xff5a4a); play('order'); this.toast(T('Attack the villagers!', 'Serang rakyat!')); this.select([]); return; }
    }
    const wall = x >= 0 && !this.buildType && !hit && !pin ? this.R.pickWall(x, y, touch) : null;
    if (wall) {
      const mineW = wall[2] === this.me_id, foe = this.meta.players[wall[2]].team !== this.meta.players[this.me_id].team;
      if (this.sel.length && foe) { this.send({ type: 'order', sq: this.sel.slice(), hex: wall[3], b: wall[0] }); this.R.pingTarget(wall[3], 0xff5a4a); play('order'); this.select([]); return; }
      if (!this.sel.length && mineW) { this.selectBuilding(wall[0]); play('click'); return; }
    }
    if (this.buildType && this.shiftB) {
      if (!this.validHexes(this.buildType).includes(hex)) { this.toast(this.buildWhy(this.buildType, hex), true); return; } this.send({ type: 'shift', b: this.shiftB, hex }); this.R.pingTarget(hex, 0x7dff9a); this.exitBuild(); return;
    }
    if (this.buildType) {
      const cost = buildCostFor(this.kingdom(), this.buildType, this.countMine(this.buildType)); if (!canPay(this.me.res, cost)) { this.needMore(cost); return; }
      if (this.validHexes(this.buildType).includes(hex)) {
        this.send({ type: 'build', b: this.buildType, hex: this.anchor(this.buildType, hex) }); this.R.pingTarget(hex, 0x7dff9a);
        if (this.buildType !== 'rumah') this.exitBuild(); else this.R.setBuildHighlight(this.validHexes(this.buildType).filter(h => h !== hex));
      } else this.toast(this.buildWhy(this.buildType, hex), true);
      return;
    }
    const b = this.snap.b.find(x => this.map.on(x, hex)), sq = hit || (aim && b && !isLair(b[1]) ? null : this.on.find(s => s[3] === hex && (s[1] === this.me_id || this.R.seen(hex)))); // an army in a town stands on the street: a tap on the house means the house
    if (sq && sq[1] === this.me_id && sq[2] === 'boat' && !this.sel.includes(sq[0]) && this.sel.some(id => { const s = this.squad(id); return s && s[8] !== 'in' && !UNITS[s[2]].naval; })) { this.order(hex); this.toast(T('They go to the boat. Then tap the boat and tap the land you want', 'Mereka pergi ke bot. Kemudian tekan bot dan tekan daratan tujuan')); return; }
    if (sq && sq[1] === this.me_id && !this.sel.includes(sq[0])) { this.select([sq[0]]); play('click'); return; }
    if (sq && sq[1] === this.me_id && this.sel.includes(sq[0])) { if (b && b[2] === this.me_id) { this.selectBuilding(b[0]); play('click'); } else { this.select([]); } return; }
    if (this.sel.length) { this.order(hex); return; }
    if (b && b[2] === this.me_id) { this.selectBuilding(b[0]); play('click'); return; }
    if (b && isLair(b[1]) && this.R.explored[hex]) { this.lairB = b[0]; this.openLair(); play('click'); return; }
    if (b && (this.R.explored[hex])) { this.toast(`${this.meta.players[b[2]].name}: ${bldName(this.meta.players[b[2]].kingdom, b[1])}`); return; }
    if (sq && isBoss(sq[2]) || Object.values(this.map.sites).includes(hex) && this.R.explored[hex]) { this.aim = ''; if (this.panelKind !== 'boss') this.openBoss(); play('click'); return; }
    if (sq) { const pk = this.meta.players[sq[1]]; this.toast(`${this.foePic(sq)}${pk.name}: ${sq[6] > 1 ? sq[6] + ' ' : ''}${this.mixOf(sq).length > 1 ? this.mixOf(sq).map(([t, n]) => MIX_ICON[t] + n).join(' ') : unitName(pk.kingdom, sq[2], this.P[sq[1]].age)}`); return; }
    if (this.panelKind) { this.closePanel(); return; } if (this.R.explored[hex]) this.landInfo(hex);
  }
  // an empty tile with something on it: what is it good for
  landInfo(h) {
    const m = this.map, t = m.terrain[h], d = m.deposit[h], k = this.kingdom(), out = this.R.owner[h] !== this.me_id ? T(' Outside your borders now.', ' Di luar sempadan anda sekarang.') : '';
    if (d) this.toast(ICON[d] + ' ' + T('Hill with ', 'Bukit ') + resName(d).toLowerCase() + ': ' + T('only a ', 'hanya untuk ') + bldName(k, d === 'gold' ? 'emas' : 'besi') + '.' + out); else if (t === 'forest' || t === 'jungle') this.toast(ICON.wood + ' ' + T('Trees: a Lumber camp here never runs out. Or build something else: villagers clear the trees first (+', 'Hutan: Kem Kayu di sini tidak akan kehabisan kayu. Atau bina bangunan lain: rakyat tebang pokok dahulu (+') + CLEAR.wood + ' ' + ICON.wood + ').' + out);
  }
  order(hex) {
    if (!this.sel.length) return;
    const enemy = this.on.find(s => s[3] === hex && s[1] !== this.me_id && this.meta.players[s[1]].team !== this.meta.players[this.me_id].team) || this.snap.b.find(b => this.map.on(b, hex) && !isLair(b[1]) && this.meta.players[b[2]].team !== this.meta.players[this.me_id].team);
    this.send({ type: 'order', sq: this.sel.slice(), hex }); this.R.pingTarget(hex, enemy ? 0xff5a4a : 0xffe066); if (enemy && enemy[8] !== undefined && UNITS[enemy[2]]) this.R.aimed = { id: enemy[0], t: this.R.time + 4 }; play('order');
    this.select([]); // order given: free the finger, tap the squad or banner again to give a new order
  }
  // the flag of a training building: new soldiers go there
  enterFlag(id) { this.barBtns(false); this.flagB = id; this.panelKind = null; $('panel').classList.add('hidden'); document.body.classList.remove('panel-open'); this.flagText(); $('buildBar').classList.remove('hidden'); }
  flagText() { $('buildBarText').textContent = T('Tap where new soldiers should go', 'Tekan tempat askar baharu perlu pergi'); }
  barBtns(on) { for (const i of ['buildBarOk', 'buildBarNext']) $(i).classList.toggle('hidden', !on); }
  putFlag(id, hex) {
    const b = this.bld(id), m = this.map; if (!b) { this.exitFlag(); return; } const sea = b[1] === 'jeti' || b[1] === 'pelabuhan';
    if (!(m.comp[hex] >= 0) || m.isWater(hex) !== sea || this.snap.b.some(x => m.on(x, hex))) { this.toast(sea ? T('Put this flag on the water', 'Letak bendera ini di atas air') : T('Pick free land for the flag', 'Pilih tanah kosong untuk bendera'), true); return; }
    this.send({ type: 'rally', b: id, hex }); this.R.pingTarget(hex, 0xffe066); play('order'); if (this.flagB) { this.exitFlag(); this.toast(T('Flag is down. New soldiers go there', 'Bendera diletakkan. Askar baharu pergi ke sana')); }
  }
  openSplit(sq, hex) {
    const mx = this.mixOf(sq); this.splitDlg = { id: sq[0], hex, n: sq[6], mx }; $('splitRange').classList.toggle('hidden', mx.length > 1); // one slider for every kind of soldier
    $('splitKinds').innerHTML = mx.length > 1 ? mx.map(([t, n]) => `<label><span>${MIX_ICON[t]} ${this.uName(t)}</span><input type="range" data-t="${t}" min="0" max="${n}" value="${UNITS[t].range < 2 ? 0 : n}"><output></output></label>`).join('') : '';
    const r = $('splitRange'); r.max = sq[6] - 1; r.value = Math.floor(sq[6] / 2);
    this.updateSplitInfo(); $('splitDlg').classList.remove('hidden');
  }
  updateSplitInfo() { const d = this.splitDlg; if (!d) return; const mix = this.splitMix(), n = mix ? Object.values(mix).reduce((a, b) => a + b, 0) : +$('splitRange').value; for (const e of $('splitKinds').querySelectorAll('input')) e.parentNode.querySelector('output').textContent = e.value + '/' + e.max; $('splitInfo').textContent = `${d.n - n} ${T('stay', 'tinggal')} · ${n} ${T('go', 'pergi')}`; }
  splitMix() { const L = [...$('splitKinds').querySelectorAll('input')]; return L.length ? Object.fromEntries(L.map(e => [e.dataset.t, +e.value])) : null; }
  toolSplit() { if (this.sel.length !== 1) { this.toast(T('Select one squad to split', 'Pilih satu pasukan untuk dipecahkan')); return; } const s = this.squad(this.sel[0]); if (!s || s[6] < 2) return; const free = this.map.nb(s[3]).find(j => !this.snap.s.some(x => x[3] === j) && this.map.passLand(j)); this.openSplit(s, free !== undefined ? free : undefined); }
  toolMergeNearby() {
    if (this.sel.length !== 1) return; const s = this.squad(this.sel[0]); if (!s) return;
    const mate = this.snap.s.filter(x => this.joins(s, x) && x[8] !== 'in' && this.roomIn(x) < this.capOf(x) && this.map.dist(x[3], s[3]) <= 3).sort((a, b) => (b[2] === s[2]) - (a[2] === s[2]) || this.map.dist(a[3], s[3]) - this.map.dist(b[3], s[3]))[0];
    if (mate) this.joinTo(s, mate); else this.toast(T('No squad nearby with room (50 men on a tile)', 'Tiada pasukan berdekatan yang ada ruang (50 orang satu petak)'));
  }
  joinTo(a, b) {
    const free = this.capOf(b) - this.roomIn(b), need = this.roomIn(a); if (free <= 0) { this.toast(T('That tile is full: 50 men at most', 'Petak itu penuh: paling banyak 50 orang'), true); return; }
    this.send({ type: 'order', sq: [a[0]], hex: b[3] }); play('order'); this.toast(need > free ? T('Joining: only a part fits, 50 men at most', 'Bergabung: hanya sebahagian muat, paling banyak 50 orang') : T('Joining into one army', 'Bergabung jadi satu angkatan'));
  }

  // ---------- panels ----------
  openPanel(kind, html) { // everything opens in the strip along the bottom
    const body = $('panelBody'), old = body.querySelector('.cards'), key = [kind, kind === 'build' ? this.buildTab : kind === 'building' ? this.selB : ''].join(), kept = this._key === key && this.panelKind === kind, same = kept && this._html === html, x = kept && old ? old.scrollLeft : 0, bar0 = body.querySelector('.bar'), bx = kept && bar0 ? bar0.scrollLeft : 0;
    this._key = key; this._html = html; this.panelKind = kind; $('panel').classList.remove('hidden'); document.body.classList.add('panel-open'); if (same) return;
    body.innerHTML = html; const row = body.querySelector('.cards'), bar = body.querySelector('.bar');
    if (bar) { const on = !kept && bar.querySelector('.on'); bar.scrollLeft = on ? on.offsetLeft + on.offsetWidth + 34 - bar.clientWidth : bx; this.sideScroll(bar); } if (row) { row.scrollLeft = x; this.sideScroll(row); } document.documentElement.style.setProperty('--ph', $('panel').offsetHeight + 'px'); // an upright phone puts the map above the strip
  }
  // hold a card (or rest the mouse on it) to read what it is
  bindInfo() {
    const body = $('panelBody'), box = $('cardInfo'); let t = 0, held = false, sx = 0; const hide = () => { clearTimeout(t); box.classList.add('hidden'); };
    const show = card => { const h = this.cardText[card.dataset.i]; if (!h || !card.isConnected) return; box.innerHTML = h; box.classList.remove('hidden'); const c = card.getBoundingClientRect(), w = box.offsetWidth; box.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, c.left + c.width / 2 - w / 2)) + 'px'; box.style.bottom = window.innerHeight - c.top + 6 + 'px'; };
    body.addEventListener('pointerdown', e => { this._busy = performance.now(); held = false; hide(); sx = e.clientX; const c = e.target.closest('[data-i]'); if (c && e.pointerType !== 'mouse') t = setTimeout(() => { held = true; this._busy = performance.now() + 2500; show(c); }, 380); });
    body.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && Math.abs(e.clientX - sx) > 8) hide(); });
    body.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; hide(); const c = e.target.closest('[data-i]'); if (c && !e.buttons) t = setTimeout(() => show(c), 350); });
    body.addEventListener('pointerleave', hide); for (const k of ['pointerup', 'pointercancel']) body.addEventListener(k, () => { this._busy = performance.now(); hide(); });
    body.addEventListener('click', e => { hide(); if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true); body.addEventListener('contextmenu', e => e.preventDefault()); this.hideInfo = hide;
  }
  // text that a card shows when you hold it
  tell(key, name, text, why) { this.cardText[key] = `<b>${name}</b><span>${text}</span>${why ? `<span class="why">${why}</span>` : ''}`; return `data-i="${key}"`; }
  barHtml(name, inside = '') { return `<div class="bar"><b class="ttl">${name}</b>${inside}</div>`; }
  // swipe on a phone; mouse wheel or drag on a computer
  sideScroll(row) {
    const fade = () => { row.classList.toggle('l', row.scrollLeft > 4); row.classList.toggle('r', row.scrollLeft < row.scrollWidth - row.clientWidth - 4); }; fade(); row.onscroll = () => { this._busy = performance.now(); fade(); };
    row.onwheel = e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { row.scrollLeft += e.deltaY; e.preventDefault(); } };
    row.onpointerdown = e => { this._busy = performance.now(); if (e.pointerType !== 'mouse') return; const x0 = e.clientX, s0 = row.scrollLeft; let far = false; const mv = v => { this._busy = performance.now(); if (Math.abs(v.clientX - x0) > 6) far = true; if (far) row.scrollLeft = s0 - (v.clientX - x0); }, up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); if (far) { const stop = c => { c.stopPropagation(); c.preventDefault(); }; row.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => row.removeEventListener('click', stop, true), 60); } }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); };
  }
  closePanel() { this.panelKind = null; if (this.hideInfo) this.hideInfo(); if (this.flagB) this.exitFlag(); this.R.life.selW = null; $('panel').classList.add('hidden'); document.body.classList.remove('panel-open'); if (this.buildType || this.magic) this.exitBuild(); if (this.selB) { this.selB = 0; this.R.selBuilding = 0; } }
  refreshPanelSoon() { const now = performance.now(); if (now - (this._busy || 0) < 600) return; // do not redraw under a moving finger
    if (now - (this._lastPanel || 0) < 500) return; this._lastPanel = now; this.refreshPanel(); }
  refreshPanel() { if (this.panelKind === 'building') this.openBuildingPanel(true); else if (this.panelKind === 'worker') this.openWorkerPanel(); else if (this.panelKind === 'research') this.openResearch(true); else if (this.panelKind === 'build') this.openBuild(true); else if (this.panelKind === 'train') this.openTrain(); else if (this.panelKind === 'magic') this.openMagic(true); else if (this.panelKind === 'lair') this.openLair(); else if (this.panelKind === 'boss') this.openBoss(true); }
  // a wild place that is not mine: what it gives and how to take it
  openLair() {
    const b = this.bld(this.lairB); if (!b) { this.closePanel(); return; } if (b[2] === this.me_id) { this.selectBuilding(b[0]); return; }
    const L = LAIRS[b[1]], k = this.kingdom(), who = this.meta.players[b[2]], g = this.on.find(s => s[1] === b[2] && who.wild && this.R.seen(s[3]) && s[2] === L.guard[0] && this.map.dist(s[3], b[3]) <= 4), u = (TRAINS[b[1]] || [])[0], card = (img, name, text) => `<div class="card magic">${img}<div class="t">${name}</div><div class="d">${text}</div></div>`;
    const how = this.foe(b[2]) ? (who.wild ? T('Beat the guards: ', 'Tewaskan pengawal: ') + (g && g[6] > 1 ? g[6] + ' ' : '') + unitName('wild', L.guard[0]) + '. ' : T('Beat the soldiers of ', 'Tewaskan askar ') + who.name + '. ') + T(`Then keep soldiers beside it for ${LAIR_TAKE} seconds.`, `Kemudian letak askar di sebelahnya ${LAIR_TAKE} saat.`) : T('Your friend holds this place.', 'Kawan anda memegang tempat ini.');
    let c = card(art(b[1]), T('How to take it', 'Cara menawan'), how); c += card(`<div class="big">${L.icon}</div>`, T('While you hold it', 'Bila anda pegang'), bldUse(b[1]));
    if (u) c += card(this.picture(u, true), unitName(k, u), T('You can train it here.', 'Anda boleh melatihnya di sini.') + ' ' + this.unitLine(u));
    if (who.wild) c += card(`<div class="big">🎁</div>`, T('First to take it', 'Ganjaran pertama'), Object.keys(L.prize).map(r => '+' + L.prize[r] + ' ' + (r === 'sem' ? T('Spirit', 'Semangat') : resName(r).toLowerCase())).join(', '));
    this.openPanel('lair', this.barHtml(L.icon + ' ' + bldName(k, b[1]), `<span class="note">${who.wild ? T('wild place', 'tempat liar') : T('held by ', 'dipegang oleh ') + who.name}</span>`) + `<div class="cards">${c}</div>`);
  }
  bindPanel(handlers) { $('panelBody').querySelectorAll('[data-act]').forEach(el => el.onclick = (e) => { e.stopPropagation(); audioUnlock(); const fn = handlers[el.dataset.act]; if (fn) fn(el.dataset); play('click'); }); }

  // tap a villager: pick what to work on
  openWorkerPanel() {
    const w = this.R.life.selW, me = this.me, k = this.kingdom(); if (!w || !me) return; const mine = this.snap.b.filter(b => b[2] === this.me_id && b[5] >= 100 && BUILDINGS[b[1]].slots); const cur = w.job ? this.bld(w.job) : null, group = cur ? cur[6] : me.idle, here = cur ? cur[3] : this.map.pick(w.x, w.z);
    const JOB = { sawah: T('Farm rice', 'Tanam padi'), jeti: T('Catch fish', 'Tangkap ikan'), kayu: T('Cut wood', 'Tebang kayu'), emas: T('Mine gold', 'Lombong emas'), besi: T('Mine iron', 'Lombong besi'), pelabuhan: T('Work the dock', 'Kerja di pelabuhan') };
    let h = this.barHtml(unitName(k, 'rakyat'), `<span class="note">${cur ? T('working at ', 'bekerja di ') + bldName(k, cur[1]) : T('no job yet', 'belum ada kerja')}</span>` + this.autoBox()) + '<div class="cards">';
    for (const t of BUILD_ORDER.filter(t => BUILDINGS[t].slots)) {
      const all = mine.filter(b => b[1] === t); if (!all.length) continue; const sl = BUILDINGS[t].slots, used = all.reduce((a, b) => a + b[6], 0), free = all.filter(b => b[6] < sl && (!cur || b[0] !== cur[0])).sort((a, b) => this.map.dist(a[3], here) - this.map.dist(b[3], here))[0], prod = Object.keys(BUILDINGS[t].prod)[0], on = cur && cur[1] === t, room = free ? Math.min(group, sl - free[6]) : 0;
      h += `<div class="card unit ${free ? '' : 'locked'} ${on ? 'on' : ''}" ${this.tell('job-' + t, JOB[t], bldName(k, t) + ' · ' + T('makes ', 'hasil ') + resName(prod).toLowerCase())}>${this.picture(t)}<div class="t">${JOB[t]}</div><div class="cost">${ICON[prod]}<b class="wn">${used}/${sl * all.length}</b></div><div class="btns"><button data-act="send" data-b="${free ? free[0] : 0}" data-n="1" ${free ? '' : 'disabled'}>${free ? T('Send', 'Hantar') : T('Full', 'Penuh')}</button>${room > 1 ? `<button data-act="send" data-b="${free[0]}" data-n="${room}">+${room}</button>` : ''}</div></div>`;
    }
    const kp = (this.snap.kp || [])[this.me_id] ?? 0; h += `<div class="card wide" ${this.tell('keep', T('Free for building', 'Bebas untuk membina'), T('This many villagers do not look for a job. They build and repair. More builders are faster.', 'Rakyat sebanyak ini tidak mencari kerja. Mereka membina dan membaiki. Lebih ramai lebih laju.'))}><div class="t">👷 ${T('Keep free to build', 'Kekal bebas membina')}</div><div class="stepper"><button data-act="keep" data-n="${kp - 1}" ${kp > 0 ? '' : 'disabled'} aria-label="−1">−</button><b class="wnum some">${kp}</b><button data-act="keep" data-n="${kp + 1}" ${kp < 10 ? '' : 'disabled'} aria-label="+1">+</button></div><div class="d">${T('Free now: ', 'Bebas sekarang: ')}${me.idle}</div></div>`;
    h += `<div class="card unit" data-act="build"><div class="big">＋</div><div class="t">${T('New work place', 'Tempat kerja baharu')}</div></div></div>`; this.openPanel('worker', h);
    this.bindPanel({ send: d => { const b = +d.b, n = +d.n; if (!b) return; this.send({ type: 'send', from: w.job || 0, to: b, n }); this.R.pingTarget(this.bld(b)[3], 0x7dff9a); this.toast((n > 1 ? n + T(' villagers go', ' rakyat pergi') : T('Villager goes', 'Rakyat pergi')) + T(' to ', ' ke ') + bldName(k, this.bld(b)[1])); play('order'); this.closePanel(); }, build: () => { this.buildTab = 'res'; this.openBuild(); }, keep: d => this.send({ type: 'keep', n: +d.n }), auto: () => this.send({ type: 'autoW', on: !this.me.autoW }) });
  }
  autoBox() { return `<label class="note auto"><input type="checkbox" data-act="auto" ${this.me.autoW ? 'checked' : ''}> ${T('others find jobs themselves', 'yang lain cari kerja sendiri')}</label>`; }
  openBuildingPanel(refresh) {
    const b = this.bld(this.selB); if (!b) return; const [id, type, , , hp, built, workers, queue, qp] = b, k = this.kingdom(), def = BUILDINGS[type], me = this.me, done = built >= 100, trains = done ? TRAINS[type] || [] : [], flag = (this.snap.f || []).some(f => f[0] === id);
    let bar = `<span class="hp" title="${hp}%"><u style="width:${done ? hp : built}%;background:${!done ? '#f2c230' : hp > 50 ? '#7dde6a' : '#e85a4a'}"></u></span>`; if (!done) bar += `<span class="note">${b[9] & 32 && !(b[9] & 20) ? T('clearing trees ', 'menebang pokok ') + Math.round(b[8] * 100) + '%' : b[9] & 16 ? T('waiting for a villager', 'menunggu rakyat') : b[9] & 4 ? T('builders on the way', 'pembina dalam perjalanan') : T('building ', 'sedang dibina ') + built + '%'}</span>`; bar += this.repairRow(b);
    if (trains.length) bar += `<button data-act="flag" class="${flag ? '' : 'primary'}">🚩 ${flag ? T('Move flag', 'Alih bendera') : T('Put flag', 'Letak bendera')}</button>${flag ? `<button data-act="noflag" aria-label="${T('Remove flag', 'Buang bendera')}">🚩 ✕</button>` : ''}`;
    if (done && BIG.has(type)) bar += `<button data-act="look">👁 ${T('Look inside', 'Lihat dalam')}</button>`;
    if (done && def.slots) bar += this.autoBox();
    let c = ''; const card = (cls, key, name, text, inside, act = '') => `<div class="card ${cls}" ${act} ${this.tell(key, name, text)}>${inside}</div>`;
    if (!done || b[9] & 2) { const n = this.crewOf(id), mx = crewMax(type), any = me.idle > 0 || this.snap.b.some(x => x[2] === this.me_id && x[6] > 0); c += card('wide', 'crew', T('Builders', 'Pembina'), T('More builders are faster: 5 are twice as fast as 2. + takes a free villager, or calls one from work.', 'Lebih ramai pembina lebih laju: 5 orang dua kali laju daripada 2. + ambil rakyat bebas, atau panggil dari kerja.'), `<div class="t">👷 ${done ? T('Repairing', 'Membaiki') : T('Building', 'Membina')}</div><div class="stepper"><button data-act="cm" aria-label="−1" ${n ? '' : 'disabled'}>−</button><b class="wnum ${n >= mx ? 'full' : n ? 'some' : 'none'}">${n}/${mx}</b><button data-act="cp" aria-label="+1" ${any && n < mx ? '' : 'disabled'}>+</button></div><div class="d">${n ? T('Free villagers: ', 'Rakyat bebas: ') + me.idle : me.idle ? T('Press + to start', 'Tekan + untuk mula') : T('Nobody is free. + calls one from work', 'Tiada yang bebas. + panggil dari kerja')}</div>`); }
    if (done && def.slots) { const prod = def.prod ? Object.keys(def.prod)[0] : null; c += card('wide', 'work', T('Villagers working', 'Rakyat bekerja'), T('More villagers make more. ', 'Lebih ramai rakyat, lebih banyak hasil. ') + T('Without a job now: ', 'Tiada kerja sekarang: ') + me.idle, `<div class="t">${prod ? ICON[prod] + ' ' : ''}${T('Villagers working', 'Rakyat bekerja')}</div><div class="stepper"><button data-act="wm" aria-label="−1">−</button><b class="wnum ${workers >= def.slots ? 'full' : workers ? 'some' : 'none'}">${workers}/${def.slots}</b><button data-act="wp" aria-label="+1" ${me.idle && workers < def.slots ? '' : 'disabled'}>+</button></div><span class="men" aria-hidden="true">${'<i class="on"></i>'.repeat(workers)}${'<i></i>'.repeat(Math.max(0, def.slots - workers))}</span>`); }
    for (const u of trains) c += this.unitCard(b, u);
    const sell = Math.round(30 * (1 + 0.1 * (me.research.trade - 1) + (k === 'melaka' ? 0.3 : 0))); // same sum as c_trade in sim.js
    if (type === 'pasar' && done) for (const [kk, a, x, g, y] of [['sellFood', 100, 'food', sell, 'gold'], ['sellWood', 100, 'wood', sell, 'gold'], ['buyFood', 50, 'gold', 100, 'food'], ['buyWood', 50, 'gold', 100, 'wood'], ['buyIron', 80, 'gold', 40, 'iron']]) c += card('mini trade', kk, T('Trade', 'Tukar'), `${a} ${resName(x)} → ${g} ${resName(y)}`, `<span class="${me.res[x] < a ? 'low' : ''}">${ICON[x]}<b>${a}</b></span><em>↓</em><span>${ICON[y]}<b>${g}</b></span>`, `data-act="trade" data-k="${kk}" data-x="${x}" data-a="${a}"`);
    if (type === 'wonder' && done && this.o.winMode === 'wonder') c += card('wide', 'wonder', T('Hold it to win', 'Pertahankan untuk menang'), T('Do not let it fall.', 'Jangan biarkan ia tumbang.'), `<div class="t">${T('Time left to win', 'Masa lagi untuk menang')}</div><b class="wnum some">${fmt(WONDER_HOLD - me.wonderHold)}</b>`);
    if (type === 'kubu' && done) { const g = buildCostFor(k, 'pintu', this.countMine('pintu')); c += card('mini' + (canPay(me.res, g) ? '' : ' locked'), 'gate', T('Gate', 'Pintu'), T('Your army goes through the gate. Enemies must break it.', 'Tentera anda lalu pintu ini. Musuh perlu memecahkannya.'), this.picture('pintu') + `<div class="t">${T('Make a gate', 'Jadikan pintu')}</div><div class="cost">${costHtml(g, me.res)}</div>`, 'data-act="gate" data-to="pintu"'); }
    if (type === 'pintu' && done) c += card('mini', 'wall', T('Wall', 'Tembok'), T('Change back to a wall, free', 'Tukar jadi tembok, percuma'), this.picture('kubu') + `<div class="t">${T('Make a wall', 'Jadikan tembok')}</div>`, 'data-act="gate" data-to="kubu"');
    if (done && k === 'mongol' && TENTS.includes(type)) c += card('mini' + (queue.length ? ' locked' : ''), 'shift', T('Move the tent', 'Pindah khemah'), queue.length ? T('Finish the training first', 'Habiskan latihan dahulu') : T('Packs up and stands again somewhere else inside your borders, free', 'Dilipat dan didirikan semula di tempat lain dalam sempadan anda, percuma'), `<div class="big">🐎</div><div class="t">${T('Move the tent', 'Pindah khemah')}</div>`, 'data-act="shift"');
    this.openPanel('building', this.barHtml(bldName(k, type), bar) + `<div class="about"><div class="use">${this.useText(type)}</div>${type !== 'istana' && !isLair(type) ? this.downBtn(b) : ''}</div>` + (c ? `<div class="cards">${c}</div>` : ''));
    this.bindPanel({
      cm: () => this.send({ type: 'crew', b: id, d: -1 }), cp: () => this.send({ type: 'crew', b: id, d: 1 }), wm: () => this.send({ type: 'workers', b: id, d: -1 }), wp: () => this.send({ type: 'workers', b: id, d: 1 }), auto: () => this.send({ type: 'autoW', on: !this.me.autoW }),
      flag: () => this.enterFlag(id), look: () => { this.R.lookIn(type, b[3]); this.closePanel(); }, noflag: () => this.send({ type: 'rally', b: id, hex: -1 }), cancel: d => this.send({ type: 'cancel', b: id, u: d.u }),
      train: d => this.trainAt(id, d.u, +d.n),
      repair: () => this.send({ type: 'repair', b: id }), repairAll: () => this.send({ type: 'repair', all: true }), trade: d => { if (this.me.res[d.x] < +d.a) this.needMore({ [d.x]: +d.a }); else this.send({ type: 'trade', kind: d.k }); },
      gate: d => { const g = buildCostFor(k, 'pintu', this.countMine('pintu')); if (d.to === 'pintu' && !canPay(this.me.res, g)) this.needMore(g); else this.send({ type: 'gate', b: id, to: d.to }); }, demolish: () => this.demolish(id),
      shift: () => { if ((this.bld(id) || [])[7]?.length) { this.toast(T('Finish the training first', 'Habiskan latihan dahulu'), true); return; } this.enterBuild(type, id); },
    });
  }
  // take it down: all back while it is still being built, half when it is done (a second tap to be sure)
  backFor(b) { const odd = (this.snap.pd || []).find(x => x[0] === b[0]); return refundFor(odd ? odd[1] : usualPaid(this.kingdom(), b[1]), b[5] >= 100); }
  sureOf(id) { return this.sure && this.sure.id === id && performance.now() < this.sure.t; }
  downBtn(b) {
    const back = costHtml(this.backFor(b)), sure = this.sureOf(b[0]);
    return `<button data-act="demolish" class="down ${sure ? 'sure' : ''}">${b[5] < 100 ? T('Cancel, all back', 'Batal, dapat semua') : sure ? T('Tap again to demolish', 'Tekan lagi untuk runtuhkan') : T('Demolish, half back', 'Runtuhkan, dapat separuh')}${back ? `<span class="cost">${back}</span>` : ''}</button>`;
  }
  demolish(id) {
    const b = this.bld(id); if (!b) return; if (b[5] >= 100 && !this.sureOf(id)) { this.sure = { id, t: performance.now() + 3500, from: performance.now() + 300 }; this._busy = 0; this.refreshPanel(); return; }
    if (b[5] >= 100 && performance.now() < this.sure.from) return; // a double click is not a yes
    const back = this.backFor(b); this.sure = null; this.send({ type: 'demolish', b: id }); this.closePanel(); if (Object.keys(back).length) this.toast(T('You got back ', 'Anda dapat balik ') + Object.keys(back).map(k => back[k] + ' ' + resName(k).toLowerCase()).join(', '));
  }
  useText(t) { if (t === 'rumah') { const n = homeRoom(this.kingdom(), t); return T(`Homes for ${n} more people.`, `Rumah untuk ${n} orang lagi.`); } return bldUse(t) + (t === 'wonder' && this.o.winMode === 'wonder' ? T(' Hold it to win.', ' Pertahankan untuk menang.') : ''); }
  // repair button for a damaged building; the palace can also mend everything
  repairRow(b) {
    if (b[5] < 100) return ''; const k = this.kingdom(), me = this.me, broken = x => x[2] === this.me_id && x[5] >= 100 && x[4] < 100 && !(x[9] & 2); let h = '';
    if (b[9] & 2) h += `<span class="note">🔨 ${T('Being repaired', 'Sedang dibaiki')} · ${b[4]}%</span>`;
    else if (b[4] < 100) { const c = repairCostFor(k, b[1], b[4]); h += `<button data-act="repair" class="primary small" ${canPay(me.res, c) ? '' : 'disabled'}>🔨 ${T('Repair', 'Baiki')}</button><span class="cost">${costHtml(c, me.res)}</span>`; }
    if (b[1] === 'istana') { const n = this.snap.b.filter(broken).length; if (n > 1 || n === 1 && b[4] >= 100) h += `<button data-act="repairAll" class="small">🔨 ${T('Repair all', 'Baiki semua')} (${n})</button>`; }
    return h;
  }
  unitLine(u) {
    const s = unitStats(this.kingdom(), u);
    if (u === 'pirate') return T('cheap and quick to train', 'murah dan cepat dilatih'); if (this.me.age >= 2 && (u === 'sword' || u === 'cavalry')) return T('shoots from 2 tiles', 'menembak dari 2 petak') + (u === 'cavalry' ? ', ' + T('beats archers', 'kalahkan pemanah') : ''); if (u === 'archer') return T('beats spears, range ', 'kalahkan tombak, jarak ') + reachOf(s, u, this.me.age);
    const beats = { spear: T('beats cavalry', 'kalahkan berkuda'), cavalry: T('beats archers', 'kalahkan pemanah'), siege: T('x4 against buildings', 'x4 pada bangunan'), sword: T('good at everything', 'serba boleh'), ship: T('on water', 'di air'), boat: T('carries 4 squads over water', 'bawa 4 pasukan menyeberang air'), scout: T('explores by itself, weak attack, 8 at most', 'meninjau sendiri, serangan lemah, paling banyak 8'), hero: T('one at a time', 'satu sahaja'), mecha: T('one at a time', 'satu sahaja'), shaman: T('calls ghosts, has one special power', 'memanggil hantu, ada satu kuasa istimewa'), ponti: T('flies over walls, scares villagers', 'terbang melepasi tembok, menakutkan rakyat'), dragon: T('breathes fire from far', 'menyembur api dari jauh'), minyak: T('unseen at night, stops villagers, arrows slide off', 'tidak kelihatan pada waktu malam, hentikan rakyat, anak panah tergelincir'), galah: T('steps over walls and cliffs, sees far', 'melangkah tembok dan tebing, nampak jauh'), duyung: T('in the water, x2 against boats and ships', 'di air, x2 pada bot dan kapal'), golem: T('x3 against buildings', 'x3 pada bangunan'), tiger: T('fast, beats archers', 'laju, kalahkan pemanah') }[s.cls] || '';
    return beats;
  }
  // soldiers of this kind that I have now (villagers: all of them)
  creaMax(u, place) { return creatureMax(u, this.countMine(place), this.o.crea ?? 1); }
  haveOf(u) { return u === 'rakyat' ? this.me.rakyat : this.mySquads().reduce((a, s) => a + this.mixOf(s).reduce((c, [t, n]) => c + (t === u ? n : 0), 0), 0); }
  // one line on the card for everything of this kind that is being trained: how many, time left, take the newest back
  makingRow(u, queue, qp) {
    let n = 0, sec = 0, left = 0, last = 0; queue.forEach(([t, c], i) => { sec += unitTimeFor(this.kingdom(), t) * c * (i ? 1 : 1 - qp); if (t === u) { n += c; left = sec; last = c; } }); if (!n) return '';
    const now = queue[0][0] === u;
    return `<div class="mk ${now ? 'now' : ''}"><u style="width:${now ? Math.round(qp * 100) : 0}%"></u><span>${now ? T('Making', 'Latih') : T('Next', 'Nanti')} <b>${n}</b></span><em>${fmt(Math.ceil(left))}</em><button data-act="cancel" data-u="${u}" aria-label="${T('Take back ', 'Batalkan ') + last}">−${last}</button></div>`;
  }
  trainAt(id, u, n) { const b = this.bld(id); if (!b) return; const c = unitCost(this.kingdom(), u, this.me.age), why = this.trainWhy(b, u, n); if (!canPay(this.me.res, c, n)) this.needMore(c, n); else if (why) this.toast(why, true); else this.send({ type: 'train', b: id, u, n }); }
  // the card of one kind of soldier, made in building b
  unitCard(b, u, pre = '') {
    const k = this.kingdom(), me = this.me, [, type, , , , , , queue, qp] = b;
      const cost = unitCost(k, u, me.age), full = queue.length >= 5, why = this.trainWhy(b, u, 1, true), st = u === 'rakyat' ? null : unitStats(k, u), single = st && (st.max || st.maxSquad === 1), big = u === 'rakyat' ? 5 : (st.maxSquad && st.maxSquad < 5 ? st.maxSquad : 5);
      return `<div class="card unit ${why ? 'locked' : ''}" ${this.tell(pre + 'u-' + u, this.uName(u), st ? this.unitLine(u) + (unitNote(k, u) ? ' · ' + unitNote(k, u) : '') : T('works and builds', 'bekerja dan membina'), why)}>${this.picture(u, true)}<div class="t">${this.uName(u)}</div><div class="cost">${costHtml(cost, me.res)}</div><div class="have">${T('You have', 'Anda ada')} <b>${this.haveOf(u)}${PLACE[u] && this.creaMax(u, type) < 99 ? '/' + this.creaMax(u, type) : ''}</b></div>${this.makingRow(u, queue, qp)}<div class="btns">${[1, big].slice(0, single ? 1 : 2).map(n => `<button data-act="train" data-u="${u}" data-n="${n}" class="${!canPay(me.res, cost, n) ? 'poor' : why || full && this.trainWhy(b, u, n) ? 'no' : ''}">+${n}</button>`).join('')}</div></div>`;
  }
  trainWhy(b, u, n = 1, anyLine = false) {
    const me = this.me; const k = this.kingdom(); const [, , , , , , , queue] = b;
    const lq = queue[queue.length - 1]; if (!anyLine && queue.length >= 5 && !joinsQueue(k, queue.length, lq[0], lq[1], u, n)) return T('This building is busy. Wait a little', 'Bangunan ini sibuk. Tunggu sebentar');
    if (u !== 'rakyat') {
      const st = unitStats(k, u);
      if ((u === 'hero' || u === 'siege') && me.research.mil < 2) return T('Needs ', 'Perlu ') + resLine('mil').name + ' 2';
      if (u === 'mecha' && (me.age < 3 || me.research.mil < 3)) return T('Needs ', 'Perlu ') + ageName(3) + ' + ' + resLine('mil').name + ' 3';
      if (st.minAge && me.age < st.minAge) return T('Needs the ', 'Perlu ') + ageName(st.minAge);
      if (st.max) { const have = this.snap.s.filter(s => s[1] === this.me_id && this.mixOf(s).some(x => x[0] === u)).length + this.snap.b.filter(x => x[2] === this.me_id).reduce((a, x) => a + x[7].filter(q => q[0] === u).length, 0); if (have >= st.max) return st.max > 1 ? T('You have all ', 'Sudah ada ') + st.max : T('Only one at a time', 'Satu sahaja pada satu masa'); }
    }
    if (PLACE[u]) { const mx = this.creaMax(u, b[1]), made = this.snap.b.filter(x => x[2] === this.me_id).reduce((a, x) => a + x[7].reduce((c, q) => c + (q[0] === u ? q[1] : 0), 0), 0); if (this.haveOf(u) + made + n > mx) return T('Take another ', 'Tawan satu lagi ') + bldName(k, b[1]) + T(' for more', ' untuk lebih'); }
    const popPer = u === 'rakyat' ? 1 : (unitStats(k, u).pop ?? 1);
    if (me.pop + popPer > me.cap) return T('Build more houses', 'Bina lebih banyak rumah');
    if (!canPay(me.res, unitCost(k, u, me.age))) return noRes(me.res, unitCost(k, u, me.age));
    return null;
  }

  // ---------- shaman and ghosts ----------
  shaman() { return this.on.find(s => s[1] === this.me_id && s[2] === 'shaman'); }
  foe(pid) { return this.meta.players[pid].team !== this.meta.players[this.me_id].team; }
  spiritEvent(e) {
    const [k] = e, mine = p => p === this.me_id, who = p => this.meta.players[p], gName = p => unitName(who(p).kingdom, 'ghost'), odd = { folk: ['villagers', 'rakyat'], health: ['life', 'nyawa'], horse: ['horses', 'kuda'] }, what = r => odd[r] ? T(...odd[r]) : resName(r).toLowerCase(), stuff = (r, n) => n + ' ' + what(r);
    if (k === 'spell') { if (this.R.seen(e[2]) || this.R.seen(e[3])) play('spell'); if (mine(e[5]) && this.foe(e[1])) this.toast(MAGIC[e[4]].icon + ' ' + magicOf(e[4]).name + T(' hits your soldiers!', ' kena askar anda!'), true); }
    else if (k === 'ghost') { if (mine(e[1])) play('ghost', 0.7); }
    else if (k === 'nospawn') { if (mine(e[1])) { play('alert'); this.toast(this.spiritWhy(e[3]), true); } }
    else if (k === 'stolen') { // every 3 seconds, so the message comes only now and then
      const L = this._stole = this._stole || new Map(), key = e[6], o = L.get(key) || { n: 0, t: -99 }; L.set(key, o); o.n += e[4]; if (this.t - o.t < 15) return true; o.t = this.t;
      if (mine(e[1])) { play('alert'); this.toast(`👻 ${gName(e[2])}${T(' is stealing your ', ' sedang mencuri ')}${what(e[3])}${T('! Send soldiers to kill it', ' anda! Hantar askar untuk membunuhnya')}`, true, '', e[5]); this.hit(e[5]); } else if (mine(e[2])) { play('done'); this.toast(`👻 ${gName(e[2])}: +${stuff(e[3], o.n)}`); } }
    else if (k === 'secret') { const l = resLine(e[3]).name + ' ' + e[4]; if (mine(e[1])) { play('alert'); this.toast(`👻 ${gName(e[2])} ${T('copied your upgrade', 'menyalin naik taraf anda')}: ${l}`, true, '', e[5]); } else if (mine(e[2])) { play('done'); this.toast(`👻 ${gName(e[2])}: ${T('new upgrade', 'naik taraf baharu')} ${l}!`); } }
    else if (k === 'shift') { if (mine(e[1])) { play('done'); this.toast(T('The tent has moved', 'Khemah sudah berpindah')); } }
    else if (k === 'beaten') { if (mine(e[1])) { play('done'); this.toast(T('Ghost beaten!', 'Hantu ditewaskan!')); } else if (mine(e[2])) this.toast(T('Your ', '') + gName(e[2]) + T(' was beaten', ' anda telah ditewaskan'), true); }
    else if (k === 'taken') {
      const L = LAIRS[e[2]], n = L.icon + ' ' + bldName(this.kingdom(), e[2]); if (mine(e[3])) { play('gong'); const pr = Object.keys(L.prize).map(r => '+' + L.prize[r] + ' ' + (r === 'sem' ? T('Spirit', 'Semangat') : resName(r).toLowerCase())).join(', '); this.toast(n + T(' is yours!', ' milik anda!') + (e[5] ? ' ' + pr : ''), false, e[2]); if (this.sel.length === 0 && this.panelKind === 'lair') this.closePanel(); }
      else if (mine(e[4])) { play('alert'); this.toast(who(e[3]).name + T(' took your ', ' merampas ') + n, true); } else if (this.R.seen(e[1])) this.toast(who(e[3]).name + T(' took ', ' menawan ') + n); }
    else return false; return true;
  }
  spiritWhy(w) { return { soon: T('Wait a few seconds', 'Tunggu beberapa saat'), land: T('Ghosts need dry land', 'Hantu perlukan tanah'), taken: T('Something is standing there', 'Ada sesuatu di situ'), dark: T('Explore this place first', 'Terokai tempat ini dahulu'), most: T('Only ', 'Paling banyak ') + SEM.most + T(' ghost groups at a time', ' kumpulan hantu serentak'), shield: T('Protected! A palace, town or ward post is near', 'Dilindungi! Ada istana, kota atau tiang penangkal berdekatan') }[w]; }
  // known places where my ghosts cannot appear
  shields() { const out = new Set(); for (const b of this.snap.b) { const r = shieldOf(b[1]); if (r && b[5] >= 100 && this.foe(b[2]) && this.R.explored[b[3]]) for (const j of this.map.withinF(b[1], b[3], r)) out.add(j); } return out; }
  powerTargets() { const sh = this.shaman(), M = MAGIC[this.kingdom()]; return sh ? this.on.filter(s => !isBoss(s[2]) && this.foe(s[1]) === M.foe && this.R.seen(s[3]) && this.map.dist(s[3], sh[3]) <= SEM.reach) : []; }
  // the reason why it cannot be used now (null = it can)
  magicWhy(what) {
    const M = MAGIC[this.kingdom()], me = this.me, k = this.kingdom(), need = what === 'power' ? M.cost : this.snap.mn ? 0 : M.ghost;
    if (what === 'ghost' && this.mySquads().filter(s => s[2] === 'ghost').length >= SEM.most) return this.spiritWhy('most');
    if (!this.shaman()) return T('Train your ', 'Latih ') + unitName(k, 'shaman') + T(' first', ' dahulu'); if (me.sem < need) return T('Not enough Spirit: ', 'Semangat tidak cukup: ') + me.sem + '/' + need;
    if (what === 'power' && me.cool > 0) return T('Ready in ', 'Sedia dalam ') + Math.ceil(me.cool) + ' s'; return null;
  }
  enterMagic(what) {
    const why = this.magicWhy(what); if (why) { play('alert'); this.toast(why, true); return; } if (this.hideInfo) this.hideInfo(); this.barBtns(false); this.select([]); this.buildType = null; this.magic = what; this.panelKind = null; $('panel').classList.add('hidden'); document.body.classList.remove('panel-open');
    this._mk = 0; this.magicMark(); $('buildBar').classList.remove('hidden'); const sh = this.shaman(); if (what === 'power' && sh && !this.powerTargets().some(s => this.onView(s[3]))) this.R.focusHex(sh[3]); play('spell', 0.4);
  }
  magicMark() {
    if (this.magic === 'strike') { this.strikeMark(); return; }
    const now = performance.now(); if (now - (this._mk || 0) < 250) return; this._mk = now; const k = this.kingdom(), M = magicOf(k); let tx;
    if (this.magic === 'power') { if (!this.shaman()) { this.exitBuild(); return; } const L = this.powerTargets(); this.R.setBuildHighlight(L.map(s => s[4] >= 0 && s[5] > 0.5 ? s[4] : s[3]), M.foe ? 0xc08aff : 0xffd84a); tx = L.length ? (M.foe ? T('Tap a purple enemy squad: ', 'Tekan pasukan musuh berpetak ungu: ') : T('Tap one of your squads: ', 'Tekan satu pasukan anda: ')) + M.name : (M.foe ? T('No enemy near your ', 'Tiada musuh dekat ') : T('No soldiers near your ', 'Tiada askar dekat ')) + unitName(k, 'shaman'); }
    else { this.R.setBuildHighlight([...this.shields()], 0xff5a4a); tx = T('Tap any land you have explored: ', 'Tekan mana-mana tanah yang sudah diterokai: ') + unitName(k, 'ghost') + T('. Red is protected', '. Merah dilindungi'); }
    if ($('buildBarText').textContent !== tx) $('buildBarText').textContent = tx;
  }
  castAt(hex) {
    if (this.magic === 'strike') { this.aimAt(hex); play('click'); return; }
    const what = this.magic, late = this.magicWhy(what); if (late) { this.toast(late, true); this.exitBuild(); return; }
    if (what === 'power') { const L = this.powerTargets(), s = L.find(s => s[3] === hex || s[4] === hex) || L.filter(s => this.map.dist(s[3], hex) === 1)[0]; if (!s) { this.toast($('buildBarText').textContent, true); return; } this.send({ type: 'power', hex: s[3] }); this.R.pingTarget(s[3], 0xc08aff); this.exitBuild(); return; }
    const m = this.map, why = !this.R.explored[hex] ? 'dark' : !m.passLand(hex) ? 'land' : this.snap.b.some(b => m.on(b, hex)) || this.on.some(s => s[3] === hex && this.foe(s[1])) ? 'taken' : this.shields().has(hex) ? 'shield' : ''; if (why) { play('alert'); this.toast(this.spiritWhy(why), true); return; }
    this.send({ type: 'summon', hex }); this.R.pingTarget(hex, 0xc08aff); this.exitBuild();
  }
  openMagic(refresh) {
    if (!refresh && this.panelKind === 'magic') { this.closePanel(); return; }
    const k = this.kingdom(), me = this.me, M = magicOf(k), sh = this.shaman(), sName = unitName(k, 'shaman'), gName = unitName(k, 'ghost'), pal = this.snap.b.find(b => b[2] === this.me_id && b[1] === 'mistik' && b[5] >= 100), site = !pal && this.countMine('mistik') > 0, wait = this.snap.b.some(b => b[2] === this.me_id && b[7].some(q => q[0] === 'shaman'));
    const card = (key, name, text, img, foot, btn, act, off) => `<div class="card magic ${off ? 'dim' : ''}" ${this.tell('m-' + key, name, text)}>${img}<div class="t">${name}</div><div class="d">${text}</div><div class="foot">${foot}<button data-act="${act}" class="${off ? '' : 'primary'}">${btn}</button></div></div>`, sp = n => `<span class="sp ${me.sem < n ? 'low' : ''}">🔮${n}</span>`;
    const swhy = pal ? this.trainWhy(pal, 'shaman') : T('Build the house first', 'Bina rumahnya dahulu'); let c = !pal && !sh ? card('hs', bldName(k, 'mistik'), T('Build this first. The shaman and the hero train here.', 'Bina ini dahulu. Pawang dan wira dilatih di sini.'), this.picture('mistik'), site ? '' : `<span class="cost">${costHtml(buildCostFor(k, 'mistik', 0), me.res)}</span>`, site ? T('Building…', 'Sedang dibina…') : T('Build', 'Bina'), site ? 'none' : 'house', site || !!this.lockWhy('mistik')) : ''; c += card('sh', sName, sh ? T('Gathers Spirit. More when soldiers fall nearby.', 'Mengumpul Semangat. Lebih banyak bila askar tumbang berdekatan.') : T('Train one first. Gathers Spirit and calls ghosts.', 'Latih seorang dahulu. Mengumpul Semangat dan memanggil hantu.'), this.picture('shaman', true), sh || wait ? '' : `<span class="cost">${costHtml(unitCost(k, 'shaman', me.age), me.res)}</span>`, sh ? T('Find', 'Cari') : wait ? T('Training…', 'Sedang dilatih…') : T('Train', 'Latih'), sh ? 'find' : wait ? 'none' : 'train', wait || !sh && !!swhy);
    c += card('pw', M.icon + ' ' + M.name, M.line, '', sp(M.cost), me.cool > 0 && sh ? Math.ceil(me.cool) + ' s' : T('Use', 'Guna'), 'power', !!this.magicWhy('power')).replace('card magic', 'card magic noimg');
    c += card('gh', gName, M.gline, this.picture('ghost', true), this.snap.mn ? `<span class="sp">🌕 ${T('Free', 'Percuma')}</span>` : sp(M.ghost), T('Summon', 'Panggil'), 'ghost', !!this.magicWhy('ghost'));
    c += card('wd', bldName(k, 'tiang'), bldUse('tiang'), this.picture('tiang'), `<span class="cost">${costHtml(buildCostFor(k, 'tiang', this.countMine('tiang')), me.res)}</span>`, T('Build', 'Bina'), 'ward', !!this.lockWhy('tiang'));
    this.openPanel('magic', this.barHtml('👻 ' + T('Folklore power', 'Kuasa mistik'), `<span class="note">🔮 ${T('Spirit', 'Semangat')} ${me.sem}/${SEM.max}</span><span class="hp sem"><u style="width:${me.sem}%"></u></span>`) + `<div class="cards">${c}</div>`);
    this.bindPanel({ none: () => {}, find: () => { const s = this.shaman(); if (s) { this.select([s[0]]); this.R.focusHex(s[3]); } }, power: () => this.enterMagic('power'), ghost: () => this.enterMagic('ghost'),
      train: () => { const co = unitCost(k, 'shaman', this.me.age); if (!canPay(this.me.res, co)) this.needMore(co); else if (swhy || !pal) this.toast(swhy, true); else this.send({ type: 'train', b: pal[0], u: 'shaman', n: 1 }); },
      house: () => { const why = this.lockWhy('mistik'); if (!why) this.enterBuild('mistik'); else if (why.startsWith(T('Need ', 'Perlu ') + '<b')) this.needMore(buildCostFor(k, 'mistik', 0)); else this.toast(why, true); },
      ward: () => { const why = this.lockWhy('tiang'); if (!why) this.enterBuild('tiang'); else if (why.startsWith(T('Need ', 'Perlu ') + '<b')) this.needMore(buildCostFor(k, 'tiang', 0)); else this.toast(why, true); } });
  }

  // ---------- aiming a great power: tap or drag, look at the red tiles, then press Strike ----------
  enterStrike(k) {
    if (this.hideInfo) this.hideInfo(); this.select([]); this.buildType = null; this.aim = k; this.magic = 'strike'; this.panelKind = null; $('panel').classList.add('hidden'); document.body.classList.remove('panel-open'); $('buildBar').classList.remove('hidden'); this.barBtns(true);
    $('buildBarOk').textContent = BOSSES[k].power + ' ' + T('Strike', 'Serang'); $('buildBarNext').textContent = '👑 ' + T('Palace', 'Istana'); this._pi = -1; this.aimHex = -1; this.aimView();
  }
  onView(h) { const [x, z] = this.map.world(h), v = this.R.target.clone().set(x, this.map.height[h], z).project(this.R.cam); return Math.abs(v.x) < 0.96 && v.y < 0.9 && v.y > -0.75; }
  // aim at the middle of what the player sees, or the closest explored land to it
  aimView() { const m = this.map, c = m.pick(this.R.target.x, this.R.target.z); let h = -1, bd = 1e9; if (c >= 0 && this.R.explored[c]) h = c; else for (let i = 0; i < m.n; i++) if (this.R.explored[i]) { const [x, z] = m.world(i), d = Math.hypot(x - this.R.target.x, z - this.R.target.z); if (d < bd) { bd = d; h = i; } } if (h < 0 || h === this.aimHex) return; this.aimHex = h; this._mk = 0; this.strikeMark(); }
  nextPalace() { const L = this.snap.b.filter(b => b[1] === 'istana' && this.foe(b[2])); if (!L.length) return; this._pi = (this._pi + 1) % L.length; this.R.focusHex(L[this._pi][3], Math.max(this.R.dist, 9)); this.R.updateCamera(); this.R.cam.updateMatrixWorld(); this.aimAt(L[this._pi][3]); }
  aimAt(h) { const ok = this.R.explored[h] || this.snap.b.some(b => b[1] === 'istana' && this.map.on(b, h)); if (!ok) { if (performance.now() - (this._dk || 0) > 1500) { this._dk = performance.now(); this.toast(T('Explore this place first', 'Terokai tempat ini dahulu'), true); } return; } this.aimHex = h; this._mk = 0; this.strikeMark(); }
  strikeMark() {
    const now = performance.now(); if (now - (this._mk || 0) < 250) return; this._mk = now; if (this.me.pow[BOSS_IDS.indexOf(this.aim)] !== 0) { this.exitBuild(); return; } if (!(this.aimHex >= 0)) return; if (!this.onView(this.aimHex)) { const o = this.aimHex; this.aimView(); if (this.aimHex !== o) return; } // the map was moved: the aim comes along
    const B = bossOf(this.aim), m = this.map, H = m.within(this.aimHex, B.r), S = new Set(H), L = this.snap.b.filter(b => this.foe(b[2]) && !isLair(b[1]) && (m.foot(b[1], b[3]).some(h => S.has(h)) || b[10] !== undefined && S.has(b[10])) && (this.R.explored[b[3]] || b[1] === 'istana')), q = this.on.filter(s => this.foe(s[1]) && S.has(s[3]) && this.R.seen(s[3]) && !isBoss(s[2])).length, big = L.find(b => BUILDINGS[b[1]].city), Q = POWER[this.aim], small = L.filter(b => !BUILDINGS[b[1]].city && !isStrong(b[1])), wall = Q.walls ? small.filter(b => b[10] !== undefined || b[1] === 'menara').length : 0, gone = wall + Math.min(Q.small, small.length - wall);
    this.R.setBuildHighlight(H, 0xff4a3a); const tx = !L.length && !q ? B.power + ' ' + T('No enemy seen here. You can still strike, but the power may be wasted', 'Tiada musuh kelihatan. Boleh serang juga, tetapi kuasa mungkin terbuang') : B.power + ' ' + (big ? '👑 ' + this.meta.players[big[2]].name + ' · ' : '') + L.length + (L.length === 1 ? T(' building', ' bangunan') : T(' buildings', ' bangunan')) + (gone ? T(' (', ' (') + gone + T(' destroyed)', ' musnah)') : '') + ', ' + q + (q === 1 ? T(' squad', ' pasukan') : T(' squads', ' pasukan')); if ($('buildBarText').textContent !== tx) $('buildBarText').textContent = tx; $('buildBarOk').disabled = false;
  }
  fireStrike() { if (this.magic !== 'strike' || !(this.aimHex >= 0)) return; this.send({ type: 'strike', k: this.aim, hex: this.aimHex }); this.aim = ''; this.exitBuild(); }

  // ---------- bosses, great powers, trader ----------
  powerReady(v) { const o = this._pow; this._pow = v; if (o) BOSS_IDS.forEach((k, i) => { if (o[i] > 0 && v[i] === 0) { play('done'); const B = bossOf(k); this.toast(`${B.power} <b>${B.strike}</b> ${T('is ready again', 'sedia semula')}`); } }); }
  bossEvent(e) {
    const [k] = e, mine = p => p === this.me_id, who = p => this.meta.players[p], B = BOSSES[e[1]] && bossOf(e[1]);
    if (k === 'moonsoon') { play('gong'); this.toast(T('🌕 Tonight is a full moon! Get your shaman ready', '🌕 Malam ini bulan penuh! Sediakan pawang anda'), false, 'night'); }
    else if (k === 'fullmoon') { play('spell'); this.toast(T('🌕 <b>Full moon!</b> Ghosts are free to call until morning', '🌕 <b>Bulan penuh!</b> Hantu percuma dipanggil sampai pagi'), false, 'night'); }
    else if (k === 'bosssoon') { play('gong'); this.toast(T('👹 The ground shakes: three bosses wake up in 1 minute', '👹 Bumi bergegar: tiga raja makhluk bangun dalam 1 minit')); }
    else if (k === 'bosswake') { const all = this.snap.bs.every(b => b[1]), have = this.me.pow[BOSS_IDS.indexOf(e[1])] >= 0; if (all || !have) play('roar'); if ((all || !have) && this.t - (this._wake ?? -99) > 3) this.toast(all ? T('👹 All three bosses are awake!', '👹 Ketiga-tiga raja makhluk sudah bangun!') : B.icon + ' ' + B.name + T(' is awake again', ' bangun semula'), false, all ? 'garuda' : e[1]); this._wake = this.t; }
    else if (k === 'bossdown') { play(mine(e[3]) ? 'win' : 'gong'); const g = e[4].find(a => mine(a[0])); if (mine(e[3])) this.toast(`${B.icon} ${B.name} ${T('is beaten! Yours for the whole match:', 'tewas! Milik anda sepanjang perlawanan:')} ${B.power} <b>${B.strike}</b>`, false, 'p_' + e[1]); else this.toast(`${who(e[3]).name} ${T('beat', 'menewaskan')} ${B.icon} ${B.name} ${T('and has', 'dan dapat')} ${B.power} ${B.strike}`, this.foe(e[3]), 'p_' + e[1]); if (g) this.toast(T('Your share: ', 'Bahagian anda: ') + `+${g[1]} ${resName('gold').toLowerCase()}, +${g[2]} ${resName('food').toLowerCase()}, +${g[3]} ${resName('iron').toLowerCase()}`); }
    else if (k === 'strike') { play('alert'); if (mine(e[3])) this.toast(`${B.power} <b>${B.strike}</b> ${T('hits your land in 5 seconds! Sent by', 'kena tanah anda dalam 5 saat! Dihantar oleh')} ${who(e[2]).name}`, true, 'p_' + e[1]); else this.toast(`${who(e[2]).name}: ${B.power} ${B.strike}${who(e[3]) ? ' → ' + who(e[3]).name : ''}`, false, 'p_' + e[1]); if (mine(e[2]) || mine(e[3])) this.R.focusHex(e[4]); if (mine(e[3])) this.hit(e[4]); }
    else if (k === 'struck') { if (this.R.seen(e[4]) || mine(e[3])) play('doom'); if (mine(e[3]) && e[6] < 2) this.toast((e[6] ? T('Your Palace lost half of its strength. Repair it now!', 'Istana anda hilang separuh kekuatan. Baiki sekarang!') : T('Your land was hit!', 'Tanah anda terkena!')) + (e[5] ? ' ' + e[5] + T(' buildings lost', ' bangunan musnah') : ''), true); else if (mine(e[2])) this.toast(e[7] === 0 ? T('It hit nothing. The power is wasted', 'Tidak kena apa-apa. Kuasa terbuang') : e[6] === 2 ? T('An enemy Palace has fallen!', 'Sebuah istana musuh tumbang!') : (e[6] ? T('Hit! The Palace lost half of its strength', 'Kena! Istana itu hilang separuh kekuatan') : T('Hit!', 'Kena!')) + (e[5] ? ', ' + e[5] + T(' buildings destroyed', ' bangunan musnah') : '')); }
    else if (k === 'herodie') { if (mine(e[1])) { play('alert'); this.toast(e[3] ? T('Your hero has fallen. The army loses heart for 20 seconds', 'Wira anda tumbang. Angkatan hilang semangat selama 20 saat') : T('Your hero has fallen', 'Wira anda tumbang'), true); } else if (this.R.seen(e[2])) this.toast(T('The hero of ', 'Wira ') + who(e[1]).name + T(' has fallen', ' tumbang')); }
    else if (k === 'relic') { if (mine(e[1])) { play('gong'); this.toast('✨ ' + T('You found the ', 'Anda jumpa ') + '<b>' + relicName(this.kingdom()) + '</b>! ' + T('Your hero is much stronger', 'Wira anda jauh lebih kuat'), false, relicArt(this.kingdom())); } else if (this.R.seen(e[2])) this.toast(who(e[1]).name + ': ✨ ' + relicName(who(e[1]).kingdom)); }
    else if (k === 'relicdrop') { if (mine(e[1])) { play('alert'); this.toast(T('Your hero dropped the ', 'Wira anda terjatuh ') + relicName(this.kingdom()), true); } else if (this.R.seen(e[2])) this.toast('✨ ' + relicName(who(e[1]).kingdom) + T(' lies on the ground. Take it!', ' ada di atas tanah. Ambil!')); }
    else if (k === 'trader') { play('done'); this.toast('⛵ ' + T('A trader is coming with ', 'Pedagang datang membawa ') + (e[3] > 1 ? e[3] + ' ' : '') + unitName(this.kingdom(), e[2]) + ': 🪙' + e[4] + T('. Tap ⛵ to buy first', '. Tekan ⛵ untuk beli dahulu'), false, 'trader'); }
    else if (k === 'sold') { play('done'); this.toast(mine(e[1]) ? '⛵ ' + T('Yours! They wait at your Palace', 'Milik anda! Mereka menunggu di Istana') : '⛵ ' + who(e[1]).name + T(' bought it first', ' membelinya dahulu')); }
    else return false; return true;
  }
  openBoss(refresh) {
    if (!refresh && this.panelKind === 'boss') { this.closePanel(); return; }
    const k = this.kingdom(), me = this.me, tr = this.snap.tr, card = (key, name, text, img, foot, dim = false) => `<div class="card magic boss ${dim ? 'dim' : ''} ${img ? '' : 'noimg'}" ${this.tell('o-' + key, name, text)}>${img}<div class="t">${name}</div><div class="d">${text}</div><div class="foot">${foot}</div></div>`, big = x => `<div class="big">${x}</div>`;
    let c = '', bar;
    {
      bar = this.barHtml('👹 ' + T('Bosses', 'Raja makhluk'), `<span class="note">${T('The last blow wins the power', 'Pukulan terakhir dapat kuasa')}</span>`);
      BOSS_IDS.forEach((b, i) => { const w = me.pow[i]; if (w < 0) return; const B = bossOf(b); c += card('s' + b, B.power + ' ' + B.strike, B.line, art('p_' + b), w ? `<span class="note">${T('Ready in ', 'Sedia dalam ') + fmt(w)}</span>` : `<button data-act="aim" data-k="${b}" class="hot">${T('Use', 'Guna')}</button>`, w > 0); });
      if (tr && tr[7] < 0) c += card('tr', '⛵ ' + (tr[2] > 1 ? tr[2] + ' ' : '') + unitName(k, tr[1]), T('First to pay gets it. Leaves in ', 'Siapa bayar dahulu dapat. Pergi dalam ') + fmt(tr[5] - this.t), this.picture(tr[1], true), `<span class="cost">${costHtml({ gold: tr[3] }, me.res)}</span><button data-act="buy" class="${me.res.gold >= tr[3] ? 'hot' : ''}">${T('Buy', 'Beli')}</button>`);
      for (const [b, id, left] of this.snap.bs || []) { const B = bossOf(b), s = id && this.squad(id); c += card('b' + b, B.icon + ' ' + B.name, (id ? T('Awake ', 'Sudah bangun ') : T('Lives ', 'Tinggal ')) + B.place + '. ' + (me.pow[BOSS_IDS.indexOf(b)] >= 0 ? T('You have its power. Beat it again for treasure', 'Kuasanya sudah milik anda. Tewaskan lagi untuk harta') : T('Gives: ', 'Hadiah: ') + B.power + ' ' + B.strike), art(b), id ? `<span class="hp boss"><u style="width:${s ? s[7] : 100}%"></u></span><button data-act="look" data-k="${b}">${T('Look', 'Lihat')}</button>` : `<span class="note">${left >= 0 ? T('Wakes in ', 'Bangun dalam ') + fmt(left) : T('Asleep', 'Tidur')}</span><button data-act="look" data-k="${b}">${T('Look', 'Lihat')}</button>`, !id); }
      const rl = this.snap.rl; if (rl) { const own = rl[1]; c += card('rl', '✨ ' + relicName(own >= 0 ? this.meta.players[own].kingdom : k), own === this.me_id ? T('Yours. Your hero hits much harder and is harder to beat. If the hero falls, it drops there.', 'Milik anda. Wira anda jauh lebih kuat. Jika wira tumbang, ia jatuh di situ.') : own >= 0 ? T('Held by ', 'Dipegang oleh ') + this.meta.players[own].name + T('. Beat their hero to take it.', '. Tewaskan wira mereka untuk merampasnya.') : T('Hidden somewhere on this map. Walk over it to take it: it makes your hero much stronger.', 'Tersembunyi di peta ini. Lalu di tempatnya untuk ambil: wira anda jadi jauh lebih kuat.'), art(relicArt(own >= 0 ? this.meta.players[own].kingdom : k)), '', own !== this.me_id); }
    }
    this.openPanel('boss', bar + `<div class="cards">${c}</div>`);
    this.bindPanel({ aim: d => this.enterStrike(d.k), look: d => this.R.focusHex(this.map.sites[d.k], Math.max(this.R.dist, 9)), buy: () => { const t = this.snap.tr; if (!t || t[7] >= 0) return; if (this.me.res.gold < t[3]) this.needMore({ gold: t[3] }); else this.send({ type: 'buy' }); } });
  }

  // ---------- build mode ----------
  openBuild(refresh) {
    if (!refresh && this.panelKind === 'build') { this.closePanel(); return; }
    const k = this.kingdom(), me = this.me; if (!refresh && this.wantHall) this.buildTab = 'town'; const tab = this.buildTab = this.buildTab || 'res'; let h = this.tabBar(tab) + '<div class="cards build">';
    for (const t of BUILD_TABS[tab]) {
      const why = this.lockWhy(t), c = buildCostFor(k, t, this.countMine(t)), poor = why && !canPay(me.res, c) && why.startsWith(T('Need ', 'Perlu ') + '<b');
      h += `<div class="card mini ${t === 'balai' && this.wantHall ? 'call' : ''} ${why ? 'locked' : ''}" data-act="pick" data-t="${t}" ${this.tell('b-' + t, bldName(k, t), this.buildLine(t), why)}>${this.picture(t)}${why && !poor ? '<span class="lock">🔒</span>' : ''}<div class="t">${bldName(k, t)}${t === 'pos' ? ` <small>${this.countMine(t)}/${posMax(me.age)}</small>` : ''}</div><div class="d">${this.useText(t)}</div>${why && !poor ? `<div class="why">${why}</div>` : `<div class="cost">${costHtml(c, me.res)}</div>`}</div>`;
    }
    this.openPanel('build', h + '</div>');
    this.bindPanel({ ...this.tabActs(), pick: (d) => { const why = this.lockWhy(d.t); if (why) { const c = buildCostFor(k, d.t, this.countMine(d.t)); if (why.startsWith(T('Need ', 'Perlu ') + '<b')) this.needMore(c); else this.toast(why, true); return; } this.enterBuild(d.t); } });
  }
  // Build and Upgrade share one row of tabs
  tabBar(on) {
    const names = { town: '🏠 ' + T('Town', 'Bandar'), res: '🌾 ' + T('Resources', 'Sumber'), army: '⚔ ' + T('Army', 'Tentera'), def: '🛡 ' + T('Defence', 'Pertahanan'), up: '📜 ' + T('Upgrade', 'Naik taraf') };
    return `<div class="bar" role="tablist">${Object.keys(names).map(t => `<button role="tab" aria-selected="${t === on}" data-act="tab" data-t="${t}" class="${t === on ? 'on' : ''} ${t !== on && t === 'town' && this.wantHall ? 'call' : ''}">${names[t]}</button>`).join('')}</div>`;
  }
  tabActs() { return { tab: d => { if (d.t === 'up') { if (this.panelKind !== 'research') this.openResearch(true); return; } this.selB = 0; this.R.selBuilding = 0; this.buildTab = d.t; this.openBuild(true); } }; }
  // the real model in the look of my kingdom and age
  picture(t, unit = false) { const u = pic(this.kingdom(), t, this.me.age, this.meta.players[this.me_id].color, unit); return u ? `<img alt="" src="${u}">` : ''; }
  buildLine(t) {
    const d = BUILDINGS[t]; return [this.useText(t), bldWhere(t) || T('On ', 'Di ') + (d.on.includes('plains') ? ['plains'] : d.on).map(terrName).join('/') + '.', t === 'balai' ? T('Build this first!', 'Bina ini dahulu!') : ''].filter(Boolean).join(' ');
  }
  buildText() { const t = this.buildType, ok = this.validHexes(t).length, n = bldName(this.kingdom(), t); $('buildBarText').innerHTML = ok ? (t === 'kubu' ? T('Tap a green line to place ', 'Tekan garisan hijau untuk ') : T('Tap a green hex to place ', 'Tekan petak hijau untuk ')) + n + (this.validHexes(t).some(h => mustClear(t, this.map.terrain[h])) ? T('. On trees: slower, +', '. Atas hutan: lebih lama, +') + CLEAR.wood + ' ' + ICON.wood : '') : T('No free place for ', 'Tiada tempat untuk ') + n + (t !== 'pos' && BUILDINGS[t].on.includes('plains') && this.countMine('pos') < posMax(this.me.age) ? T('. Build a Border post for more land', '. Bina Pos Sempadan untuk lebih tanah') : ''); }
  enterBuild(t, shift = 0) { // shift: a tent that moves
    this.shiftB = shift; if (this.hideInfo) this.hideInfo(); this.magic = null; this.barBtns(false); this.buildType = t; this.select([]); const hexes = this.validHexes(t); this.R.setBuildHighlight(hexes);
    this.panelKind = null; $('panel').classList.add('hidden'); document.body.classList.remove('panel-open');
    this.buildText();
    $('buildBar').classList.remove('hidden');
  }
  exitBuild() { this.shiftB = 0; if (this.flagB) this.exitFlag(); this.buildType = null; this.magic = null; this.aimHex = -1; this.barBtns(false); this.R.setBuildHighlight(null); $('buildBar').classList.add('hidden'); }
  countMine(t) { return this.snap.b.filter(b => b[2] === this.me_id && b[1] === t).length + (t === 'kota' ? this.mySquads().filter(s => s[2] === 'wagon').length : 0); }
  // why a town cannot stand here (null = it can)
  settleWhy(i) {
    const m = this.map, o = this.R.owner[i]; if (!this.R.explored[i]) return T('Explore this place first', 'Terokai tempat ini dahulu'); if (o >= 0 && o !== this.me_id) return T('This land belongs to somebody', 'Tanah ini milik orang lain');
    if (this.snap.b.some(b => m.on(b, i))) return T('This hex already has a building', 'Petak ini sudah ada bangunan'); if (m.sloped(i) || !BUILDINGS.kota.on.includes(m.terrain[i]) || m.deposit[i]) return T('A town needs flat open land', 'Kota perlukan tanah rata yang lapang');
    if (Object.values(m.sites).some(h => m.dist(h, i) < 4)) return T('Too close to the place of a boss', 'Terlalu dekat dengan tempat raja makhluk');
    if (this.snap.b.some(b => BUILDINGS[b[1]].city && m.distF(b[1], b[3], i) < 4)) return T('Too close to another town', 'Terlalu dekat dengan kota lain'); return null;
  }
  lockWhy(t) {
    const def = BUILDINGS[t]; const me = this.me;
    if (def.req) for (const k in def.req) if (me.research[k] < def.req[k]) return `${T('Needs', 'Perlu')} ${resLine(k).name} ${def.req[k]}`;
    if (def.minAge && me.age < def.minAge) return T('Needs the ', 'Perlu ') + ageName(def.minAge);
    if (def.max && this.countMine(t) >= def.max) return T('You have one already', 'Sudah ada satu');
    if (t === 'pos' && this.countMine(t) >= posMax(me.age)) return me.age < 3 ? T('3 more in the next age', '3 lagi pada zaman seterusnya') : T('You have all of them', 'Sudah cukup semua');
    if (t === 'kota' && this.countMine('kota') >= me.research.civic) return T('Upgrade Civic for more towns', 'Naik taraf Pentadbiran untuk lebih kota');
    const c = buildCostFor(this.kingdom(), t, this.countMine(t)); if (!canPay(me.res, c)) return noRes(me.res, c);
    return null;
  }
  validEdges() {
    const m = this.map, out = [], seen = new Set(this.snap.b.filter(b => b[10] !== undefined).map(b => m.edge(b[3], b[10]))), on = BUILDINGS.kubu.on;
    for (let i = 0; i < m.n; i++) if (this.R.owner[i] === this.me_id && on.includes(m.terrain[i])) for (const j of m.nb(i)) { const e = m.edge(i, j); if (!seen.has(e) && !m.isWater(j)) { seen.add(e); out.push([i, j]); } }
    return out;
  }
  validHexes(t) {
    if (t === 'kubu') return this.snap ? this.validEdges() : [];
    const m = this.map; const out = []; if (!this.snap) return out;
    const def = BUILDINGS[t]; const owner = this.R.owner;
    const bOcc = new Set(this.snap.b.filter(b => b[10] === undefined).flatMap(b => m.foot(b[1], b[3])));
    const enemyOcc = new Set(this.snap.s.filter(s => this.meta.players[s[1]].team !== this.meta.players[this.me_id].team).map(s => s[3]));
    if (t === 'kota') { for (let i = 0; i < m.n; i++) if (!enemyOcc.has(i) && this.settleWhy(i) === null) out.push(i); return out; }
    for (let i = 0; i < m.n; i++) {
      if (owner[i] !== this.me_id || bOcc.has(i) || enemyOcc.has(i)) continue;
      if (!def.on.includes(m.terrain[i]) && (this.shiftB || !mustClear(t, m.terrain[i])) || m.sloped(i)) continue;
      if (def.deposit ? m.deposit[i] !== def.deposit : m.high(i) && m.deposit[i]) continue;
      if (def.coast && !m.coastal(i)) continue;
      if (def.land && (nearBoss(m, i) || landGain(m, owner, i) < POS_GAIN)) continue;
      out.push(i);
    }
    if (!BIG.has(t)) return out;
    // four tiles together: every tile of a place that fits is green, and remembers where the building goes
    const S = new Set(out), A = this.anchors = new Map(), fit = out.filter(i => { const F = m.foot(t, i); return F.length === 4 && F.every(h => S.has(h) && !m.deposit[h] && m.high(h) === m.high(i)); });
    for (const i of fit) A.set(i, i); for (const i of fit) for (const h of m.foot(t, i)) if (!A.has(h)) A.set(h, i); return [...A.keys()];
  }
  anchor(t, hex) { return BIG.has(t) && this.anchors && this.anchors.get(hex) !== undefined ? this.anchors.get(hex) : hex; }
  buildWhy(t, hex) {
    const m = this.map; const def = BUILDINGS[t]; if (t === 'kota') return this.settleWhy(hex) || T('Cannot build here', 'Tidak boleh bina di sini');
    if (this.R.owner[hex] !== this.me_id) return T('Build inside your borders', 'Bina dalam sempadan anda');
    if (this.snap.b.some(b => m.on(b, hex))) return T('This hex already has a building', 'Petak ini sudah ada bangunan');
    if (m.sloped(hex)) return T('Keep the ramp free: it is the way up the hill', 'Biarkan cerun kosong: itu jalan naik ke bukit');
    if (!def.deposit && m.high(hex) && m.deposit[hex]) return T('Only a mine can go on ore', 'Hanya lombong boleh dibina di sini');
    if (!def.on.includes(m.terrain[hex]) && !mustClear(t, m.terrain[hex])) return `${bldName(this.kingdom(), t)}: ${this.buildLine(t)}`;
    if (def.deposit && m.deposit[hex] !== def.deposit) return T('Needs hills with ', 'Perlu bukit ada ') + resName(def.deposit).toLowerCase();
    if (def.coast) return T('Must be beside water', 'Mesti di tepi air');
    if (def.land) return nearBoss(m, hex) ? T('Too close to the place of a boss', 'Terlalu dekat dengan tempat raja makhluk') : T('Too little new land here. Go closer to your border', 'Tanah baharu terlalu sedikit di sini. Pilih lebih dekat sempadan');
    if (BIG.has(t)) return T('It needs 4 free tiles together, on flat open land', 'Ia perlukan 4 petak kosong bersebelahan, di tanah rata yang lapang');
    return T('Cannot build here', 'Tidak boleh bina di sini');
  }

  // ---------- research ----------
  ageReady() {
    const me = this.me; if (!me || me.age >= 3) return T('Top age', 'Zaman akhir'); if (me.ageUp >= 0) return T('On the way to the next age', 'Sedang naik zaman'); if (me.researching) return T('Finish the upgrade first', 'Siapkan naik taraf dahulu');
    const need = me.age + 1; const have = RESEARCH_IDS.filter(k => me.research[k] >= need).length;
    if (have < 2) return T(`Upgrade 2 of the 4 lines to level ${need} (${have}/2 done)`, `Naik taraf 2 daripada 4 bidang ke tahap ${need} (${have}/2 siap)`);
    if (!canPay(me.res, AGE_UP[me.age].cost)) return noRes(me.res, AGE_UP[me.age].cost);
    return true;
  }
  // why a line cannot be upgraded now (null = it can)
  resWhy(k) {
    const me = this.me, next = me.research[k] + 1; if (!this.snap.b.some(b => b[2] === this.me_id && b[1] === 'balai' && b[5] >= 100)) return T('Build a Hall of learning first', 'Bina Balai Ilmu dahulu');
    if (next > 3) return T('All done', 'Semua siap'); if (next > me.age + 1) return T('Needs the next age', 'Perlu zaman seterusnya');
    if (me.researching) return me.researching[0] === k ? T('Upgrading ', 'Sedang naik taraf ') + Math.round(me.researching[1] * 100) + '%' : T('Busy with another upgrade', 'Sedang buat naik taraf lain');
    if (me.ageUp >= 0) return T('On the way to the next age', 'Sedang naik zaman'); return canPay(me.res, researchCost(next)) ? null : noRes(me.res, researchCost(next));
  }
  openResearch(refresh) {
    if (!refresh && this.panelKind === 'research') { this.closePanel(); return; }
    const k0 = this.kingdom(), me = this.me, hall = this.snap.b.find(b => b[2] === this.me_id && b[1] === 'balai' && b[5] >= 100); let c = '';
    if (!hall) c += `<div class="card mini call" data-act="build" ${this.tell('hall', bldName(k0, 'balai'), T('Upgrades happen here. Build it first.', 'Naik taraf dibuat di sini. Bina dahulu.'))}>${this.picture('balai')}<div class="t">${T('Build it first', 'Bina dahulu')}</div><div class="cost">${costHtml(buildCostFor(k0, 'balai', 0), me.res)}</div></div>`;
    const ready = this.ageReady(); if (me.age < 3) c += `<div class="card wide age ${ready === true ? 'call' : ''}" ${this.tell('age', ageName(me.age + 1), T('Every building and soldier upgrades by itself.', 'Semua bangunan dan askar naik taraf sendiri.') + (me.age === 2 ? T(' Soldiers become solar robots.', ' Askar jadi robot suria.') : ''), ready === true ? '' : ready)}><div class="t">⭐ ${ageName(me.age + 1)}</div><div class="d">${T('Every building and soldier gets stronger, with new ones to unlock.', 'Semua bangunan dan askar jadi lebih kuat, dan buka yang baharu.')}</div><div class="cost">${costHtml(AGE_UP[me.age].cost, me.res)}</div>${me.ageUp >= 0 ? `<div class="prog"><i style="width:${me.ageUp * 100}%"></i></div>` : ready === true ? `<div class="btns"><button data-act="age" class="primary">${T('Age up', 'Naik zaman')}</button></div>` : `<div class="why">${ready}</div>`}</div>`;
    const EM = { trade: '💰', mil: '⚔', civic: '🏛', sci: '🔬' };
    for (const k of RESEARCH_IDS) {
      const lv = me.research[k], L = resLine(k), next = lv + 1, why = this.resWhy(k), busy = me.researching && me.researching[0] === k;
      c += `<div class="card wide res4 ${why && !busy ? 'locked' : ''}" ${this.tell('r-' + k, L.name, (next <= 3 ? T('Next: ', 'Seterusnya: ') + L.lv[lv] + '<br>' : '') + L.fx, busy ? '' : why)}><div class="t">${EM[k] || ''} ${L.name} <span class="dots">${'●'.repeat(lv)}${'○'.repeat(3 - lv)}</span></div><div class="d">${L.use}.<br>${L.fx}${next <= 3 ? `<br><b>${T('Next: ', 'Seterusnya: ')}</b>${L.lv[lv]}` : ''}</div>${next <= 3 ? `<div class="cost">${costHtml(researchCost(next), me.res)}</div>` : ''}${busy ? `<div class="prog"><i style="width:${me.researching[1] * 100}%"></i></div>` : why ? `<div class="why">${why}</div>` : `<div class="btns"><button data-act="res" data-k="${k}" class="primary">${T('Upgrade', 'Naik taraf')}</button></div>`}</div>`;
    }
    const mend = hall ? this.repairRow(hall) : '', own = hall && this.selB === hall[0]; if (mend || own) c += `<div class="card wide"><div class="t">${bldName(k0, 'balai')}</div><div class="d">${this.useText('balai')}</div>${mend}${own ? this.downBtn(hall) : ''}</div>`;
    this.openPanel('research', this.tabBar('up') + `<div class="cards">${c}</div>`);
    this.bindPanel({ ...this.tabActs(), res: d => this.send({ type: 'research', id: d.k }), age: () => this.send({ type: 'ageup' }), repair: () => this.send({ type: 'repair', b: hall[0] }), repairAll: () => this.send({ type: 'repair', all: true }), demolish: () => this.demolish(hall[0]), build: () => { const why = this.lockWhy('balai'); if (!why) this.enterBuild('balai'); else if (why.startsWith(T('Need ', 'Perlu ') + '<b')) this.needMore(buildCostFor(k0, 'balai', 0)); else this.toast(why, true); } });
  }

  // ---------- places under attack ----------
  hit(h) { if (h >= 0) (this.hotAt = this.hotAt || new Map()).set(h, performance.now()); }
  // my buildings that lost health a moment ago, and my soldiers somebody hits
  watchHits(snap) {
    for (const b of snap.b) if (b[2] === this.me_id && b[9] & 1) this.hit(b[3]); const mineAt = new Set(), wild = this.meta.players.findIndex(p => p.wild); for (const s of snap.s) if (s[1] === this.me_id && s[8] !== 'in') mineAt.add(s[3]);
    for (const s of snap.s) if (s[10] >= 0 && s[1] !== wild && this.foe(s[1]) && mineAt.has(s[10])) this.hit(s[10]);
    const now = performance.now(), H = this.hotAt || new Map(), hot = new Map(); for (const [h, t] of H) { const f = 1 - (now - t) / 6000; if (f <= 0) H.delete(h); else hot.set(h, f); } this.R.hot = hot;
    // tiles close together are one fight
    const L = [...hot.keys()], G = []; while (L.length) { const g = [L.pop()]; for (let i = 0; i < g.length; i++) for (let j = L.length - 1; j >= 0; j--) if (this.map.dist(g[i], L[j]) <= 3) g.push(L.splice(j, 1)[0]); let x = 0, z = 0; for (const h of g) { const [a, b] = this.map.world(h); x += a / g.length; z += b / g.length; } G.push({ x, z, r: Math.max(...g.map(h => { const [a, b] = this.map.world(h); return Math.hypot(a - x, b - z); })), t: g }); }
    this.fights = G; $('mapBox').classList.toggle('hot', G.length > 0); const u = document.querySelector('.unfold.bottom-left'); if (u) u.classList.toggle('hot', G.length > 0);
  }
  // ---------- minimap ----------
  drawMinimap() {
    if (!this.snap || $('mapBox').classList.contains('hidden')) return;
    const cv = $('minimap'); const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height; const m = this.map;
    const [x0, z0, x1, z1] = this.R.bounds; const sx = W / (x1 - x0 + 1.8), sz = H / (z1 - z0 + 1.6);
    if (!this._mmBase || this._mmVer !== this.R._fogVer) {
      ctx.fillStyle = '#2a3036'; ctx.fillRect(0, 0, W, H);
      const col = { plains: '#7aa846', forest: '#4f8436', jungle: '#3f7a32', hills: '#9a9266', mountain: '#7a786e', shallow: '#5aa0b8', sea: '#1f5a80' };
      for (let i = 0; i < m.n; i++) {
        const [x, z] = m.world(i); const px = (x - x0 + 0.9) * sx, pz = (z - z0 + 0.8) * sz;
        if (!this.R.explored[i] && !this.R.meta.spectate) { ctx.fillStyle = '#2a3036'; }
        else { const o = this.R.owner[i]; ctx.fillStyle = o >= 0 ? this.meta.players[o].color : col[m.terrain[i]]; if (o >= 0) ctx.globalAlpha = 0.75; }
        ctx.fillRect(px - sx * 0.9, pz - sz * 0.78, sx * 1.8 + 0.6, sz * 1.56 + 0.6); ctx.globalAlpha = 1;
      }
      this._mmBase = ctx.getImageData(0, 0, W, H); this._mmVer = this.R._fogVer; this._mmT = performance.now();
    } else ctx.putImageData(this._mmBase, 0, 0);
    if (performance.now() - this._mmT > 1500) this._mmBase = null;
    for (const b of this.snap.b) if (isLair(b[1]) && (this.R.explored[b[3]] || this.R.meta.spectate)) { const [x, z] = m.world(b[3]), X = (x - x0 + 0.9) * sx, Z = (z - z0 + 0.8) * sz, r = 6; ctx.fillStyle = this.meta.players[b[2]].color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X, Z - r); ctx.lineTo(X + r, Z); ctx.lineTo(X, Z + r); ctx.lineTo(X - r, Z); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    const mark = (h, tx, big, a = 1) => { const [x, z] = m.world(h), X = (x - x0 + 0.9) * sx, Z = (z - z0 + 0.8) * sz; ctx.globalAlpha = a; ctx.fillStyle = big ? '#c8281e' : '#2b1d12'; ctx.beginPath(); ctx.arc(X, Z, big ? 12 : 10, 0, 7); ctx.fill(); ctx.font = (big ? 17 : 14) + 'px system-ui, "Segoe UI Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(tx, X, Z + 1); ctx.globalAlpha = 1; };
    for (const [k, id, left] of this.snap.bs || []) if (id) mark(m.sites[k], BOSSES[k].icon, true); else if (left >= 0 && (left <= 60 || this.R.explored[m.sites[k]])) mark(m.sites[k], BOSSES[k].icon, false, 0.75);
    if (this.snap.tr && this.snap.tr[7] < 0) mark(this.snap.tr[0], '⛵', false);
    for (const x of this.snap.st || []) { const [px, pz] = m.world(x[3]), X = (px - x0 + 0.9) * sx, Z = (pz - z0 + 0.8) * sz; ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(X, Z, 8 + x[4] * 5, 0, 7); ctx.stroke(); }
    for (const s of this.snap.s) {
      if (!this.R.allies.has(s[1]) && (!this.R.seen(s[3]) || this.R.ninjaHidden(s))) continue;
      const [x, z] = m.world(s[3]); ctx.fillStyle = s[1] === this.me_id ? '#ffffff' : this.meta.players[s[1]].color;
      ctx.fillRect((x - x0 + 0.9) * sx - 3, (z - z0 + 0.8) * sz - 3, 6, 6);
    }
    // red outline where I am attacked now
    if (this.fights && this.fights.length) { const P = (x, z) => [(x - x0 + 0.9) * sx, (z - z0 + 0.8) * sz], u = performance.now() / 1000, k = 0.5 + 0.5 * Math.sin(u * 7); for (const f of this.fights) { ctx.fillStyle = 'rgba(255,40,24,.75)'; for (const h of f.t) { const [X, Z] = P(...m.world(h)); ctx.fillRect(X - sx * 0.85, Z - sz * 0.75, sx * 1.7, sz * 1.5); } const [X, Z] = P(f.x, f.z), r = Math.max(15, (f.r + 1.6) * sx), w = u * 1.1 % 1; ctx.strokeStyle = '#2a0502'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(X, Z, r + k * 3, 0, 7); ctx.stroke(); ctx.strokeStyle = '#ff2a1a'; ctx.lineWidth = 5; ctx.stroke(); ctx.globalAlpha = 1 - w; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(X, Z, r + w * 26, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; } }
    this.mapArmies(ctx, (x, z) => [(x - x0 + 0.9) * sx, (z - z0 + 0.8) * sz]);
    // camera box
    const Wv = window.innerWidth, Hv = window.innerHeight; const cs = [[0, 0], [Wv, 0], [Wv, Hv], [0, Hv]].map(([a, b]) => this.R.groundAt(a, b));
    if (cs.every(Boolean)) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); cs.forEach((c, i) => { const X = (c.x - x0 + 0.9) * sx, Z = (c.z - z0 + 0.8) * sz; i ? ctx.lineTo(X, Z) : ctx.moveTo(X, Z); }); ctx.closePath(); ctx.stroke(); }
    const needle = $('camN').firstElementChild; if (needle) needle.style.transform = `rotate(${this.R.yaw}rad)`;
  }

  // ---------- end ----------
  showEnd(over) {
    this.ended = true; const myTeam = this.meta.players[this.me_id].team; const won = over.team === myTeam;
    play(won ? 'win' : 'lose');
    { const k = this.kingdom(), im = $('endArt'); im.onerror = () => im.classList.add('hidden'); im.classList.remove('hidden'); im.src = `assets/ends/${won ? 'win' : 'lose'}_${k}.webp`; $('endDlg').classList.toggle('lost', !won); } // the leader of the nation that was played
    $('endTitle').textContent = won ? T('Victory!', 'Menang!') : T('Defeat', 'Kalah');
    const rows = this.P.filter(p => !this.meta.players[p.id].wild).sort((a, b) => b.score - a.score).map(p => `<div><span style="width:12px;height:12px;border-radius:50%;background:${this.meta.players[p.id].color};display:inline-block"></span><span>${this.meta.players[p.id].name}${p.alive ? '' : T(' (out)', ' (tewas)')}</span><span>${p.score}</span><span>${ageName(p.age)}</span></div>`).join('');
    $('endStats').innerHTML = `<p class="tiny">${{ conquest: T('Won by conquest', 'Menang penaklukan'), score: T('Highest score at 20:00', 'Markah tertinggi pada 20:00'), wonder: T('Wonder held for 3 minutes', 'Keajaiban dipertahankan 3 minit') }[over.how]} · ${fmt(over.t)}</p>` + rows;
    $('endDlg').classList.remove('hidden');
  }
}
Object.assign(Game.prototype, ARMIES, COMMAND);
