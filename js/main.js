// Menus, lobby, online rooms and match start.
import { KINGDOM_IDS, PLAYER_COLORS, mapSizeFor, SIZES, sizeName, MAP_IDS, mapName, mapLine, wildIcons, BOSSES } from './data.js';
import { T, setLang, applyPage } from './lang.js';
import { generateMap, MAPV, GAMEV } from './hex.js';
import { Sim } from './sim.js';
import { makeAI } from './ai.js';
const SEATS = 16;
import { Game } from './game.js';
import { audioUnlock, play } from './audio.js';
import { NATIONS, landName, nationName, face, openNations, draw as drawNations } from './nations.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const uid = localStorage.getItem('nus-uid') || (() => { const u = Math.random().toString(36).slice(2, 10); localStorage.setItem('nus-uid', u); return u; })();
let myName = localStorage.getItem('nus-name') || ('Pemain' + Math.floor(10 + Math.random() * 89));
let room = null, lobby = null, game = null, isHost = false, online = false, presence = [], dropTimers = new Map();
let netMod = null; const net = async () => netMod || (netMod = await import('./net.js'));

function show(id) { closeColours(); for (const s of ['menu', 'lobby', 'how', 'nations']) $(s).classList.toggle('hidden', s !== id); }
function status(t) { $('lobbyStatus').textContent = t || ''; }

// ---------- language ----------
applyPage();
document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { audioUnlock(); setLang(b.dataset.lang); });
window.addEventListener('nus-lang', () => { if (lobby && !game) { lobbyText(); renderLobby(); } if (!$('nations').classList.contains('hidden')) drawNations(); if (game) { game.menuText && game.menuText(); for (const p of game.meta.players) if (p.ai) p.name = aiName(p.kingdom); } });
const LEVEL = () => ({ easy: T('easy', 'mudah'), normal: T('normal', 'biasa'), hard: T('hard', 'susah') });
const aiName = k => ({ melaka: 'Melaka', ayutthaya: 'Ayutthaya', japan: T('Japan', 'Jepun'), majapahit: 'Majapahit', khmer: 'Khmer', daiviet: 'Dai Viet', ming: 'Ming', joseon: 'Joseon', chola: 'Chola', mongol: 'Mongol' }[k]) + ' AI';
function lobbyText() { $('lobbyKind').textContent = !online ? T('Battle against the computer', 'Lawan komputer') : isHost ? T('Online room · you are the host', 'Bilik dalam talian · anda tuan rumah') : T('Online room', 'Bilik dalam talian'); $('lobbyTitle').textContent = !online ? T('Set up your battle', 'Sediakan pertempuran') : isHost ? T('Waiting for players', 'Menunggu pemain') : lobby ? T('Room ', 'Bilik ') + lobby.code : T('Joining…', 'Sedang masuk…'); }

// ---------- menu ----------
$('myName').value = myName;
$('myName').oninput = () => { myName = $('myName').value.trim().slice(0, 14) || 'Pemain'; localStorage.setItem('nus-name', myName); };
if (Q.get('room')) $('joinCode').value = Q.get('room');
$('btnSolo').onclick = () => { audioUnlock(); openLobby(false); };
$('btnHost').onclick = async () => { audioUnlock(); const N = await net(); openLobby(true, N.newRoomCode()); };
$('btnJoin').onclick = async () => { audioUnlock(); const code = $('joinCode').value; if (!code.trim()) { $('menuNote').textContent = T('Type the room code first.', 'Taip kod bilik dahulu.'); return; } joinRoom(code); };
$('btnHow').onclick = () => show('how');
$('btnResume').onclick = () => { audioUnlock(); resume(); };
$('btnNations').onclick = () => { audioUnlock(); openNations({ browse: true, onBack: () => show('menu'), onPick: k => { openLobby(false); const m = mine(), o = lobby.slots[1]; if (o.kingdom === k) o.kingdom = m.kingdom; m.kingdom = k; renderLobby(); } }); show('nations'); };
$('btnHowBack').onclick = () => show('menu');
// full screen on and off, in the menu and while playing. An iPhone browser cannot do it: there the game must be put on the Home Screen
{ const D = document, el = D.documentElement, on = () => !!(D.fullscreenElement || D.webkitFullscreenElement), can = !!(el.requestFullscreen || el.webkitRequestFullscreen), app = navigator.standalone || !on() && matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  const draw = () => { D.body.classList.toggle('is-full', on()); for (const id of ['btnFull', 'gFull']) { const t = on() ? T('Leave full screen', 'Keluar skrin penuh') : T('Full screen', 'Skrin penuh'); $(id).title = t; $(id).setAttribute('aria-label', t); } };
  const go = async () => { if (!can) { alert(T('This browser cannot go full screen. On iPhone: tap Share, then "Add to Home Screen", and open the game from there.', 'Pelayar ini tidak boleh skrin penuh. Di iPhone: tekan Kongsi, kemudian "Tambah ke Skrin Utama", dan buka permainan dari situ.')); return; } try { if (on()) await (D.exitFullscreen || D.webkitExitFullscreen).call(D); else { await (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } } catch (e) { } draw(); };
  for (const id of ['btnFull', 'gFull']) { $(id).onclick = go; $(id).onpointerenter = draw; if (app) $(id).style.display = 'none'; } D.addEventListener('fullscreenchange', draw); D.addEventListener('webkitfullscreenchange', draw); draw(); }
$('rotateOk').onclick = () => { $('rotate').classList.add('hidden'); sessionStorage.setItem('nus-rot', '1'); };
function checkRotate() { const portrait = window.innerHeight > window.innerWidth && /Android|iPhone/i.test(navigator.userAgent); $('rotate').classList.toggle('hidden', !portrait || sessionStorage.getItem('nus-rot') === '1'); }
window.addEventListener('resize', checkRotate); checkRotate();

// ---------- lobby ----------
function defaultSlots(onlineRoom) {
  const s = [];
  for (let i = 0; i < 10; i++) s.push({ kind: i === 0 ? 'human' : onlineRoom ? (i < 4 ? 'open' : 'closed') : (i === 1 ? 'ai' : 'closed'), uid: i === 0 ? uid : null, name: i === 0 ? myName : '', kingdom: KINGDOM_IDS[i % 3], ai: 'normal', team: i % 2 + 1, col: i });
  return s;
}
const newSeed = () => +(Q.get('seed') || Math.floor(Math.random() * 1e9));
// pictures of the maps: the real map that you are going to play, with a dot for every palace
const MAPCOL = { plains: '#86b04c', forest: '#4f8436', jungle: '#3b7a34', hills: '#b0a272', mountain: '#77746c', shallow: '#59a3bd', sea: '#24648c' }, pics = new Map();
function mapPic(kind, seed, hexes, n) {
  const key = [kind, seed, hexes, n].join(); if (pics.has(key)) return pics.get(key); if (pics.size > 60) pics.clear();
  const { map: m, starts } = generateMap(seed, hexes, n, kind), cv = document.createElement('canvas'); const [ax, az] = m.world(m.n - 1), W = ax + 1.8, H = az + 2, s = 380 / Math.max(W, H), ox = (380 - W * s) / 2, oz = (380 - H * s) / 2; cv.width = 380; cv.height = 262; const c = cv.getContext('2d'), tilt = 262 / 380; c.fillStyle = MAPCOL.sea; c.fillRect(0, 0, 380, 380); c.scale(1, tilt); // seen a little from the side, so the whole map fits
  const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, at = i => { const [x, z] = m.world(i); return [ox + (x + 0.9) * s, oz + (z + 1) * s]; };
  const sea = t => t === 'sea' || t === 'shallow'; for (let i = 0; i < m.n; i++) { const [x, y] = at(i), t = m.terrain[i]; const hex = (y, f) => { c.beginPath(); for (let k = 0; k < 6; k++) { const a = (k + 0.5) * Math.PI / 3; c.lineTo(x + Math.cos(a) * s * 1.02, y + Math.sin(a) * s * 1.02); } c.closePath(); c.fillStyle = f; c.fill(); }; if (m.up[i]) hex(y + s * 0.42, '#6b4a2a'); hex(y, MAPCOL[t]); if (m.up[i]) { c.fillStyle = 'rgba(255,244,190,.2)'; c.fill(); } c.fillStyle = rnd(i, 1) > 0.5 ? `rgba(255,255,210,${rnd(i, 2) * 0.09})` : `rgba(0,20,0,${rnd(i, 2) * 0.09})`; c.fill(); if (!sea(t)) { c.lineWidth = Math.max(0.6, s * 0.07); c.strokeStyle = 'rgba(40,50,10,.22)'; c.stroke(); } }
  for (let i = 0; i < m.n; i++) { // trees, hills and mountains, from the back to the front
    const [x, y] = at(i), t = m.terrain[i], tree = (u, v, r) => { c.fillStyle = 'rgba(10,30,5,.4)'; c.beginPath(); c.ellipse(u + r * 0.3, v + r * 0.5, r, r * 0.6, 0, 0, 7); c.fill(); c.fillStyle = t === 'jungle' ? '#1f5422' : '#2f6b28'; c.beginPath(); c.arc(u, v, r, 0, 7); c.fill(); c.fillStyle = t === 'jungle' ? '#3d8438' : '#5a9a40'; c.beginPath(); c.arc(u - r * 0.28, v - r * 0.32, r * 0.55, 0, 7); c.fill(); };
    const rock = (u, v, w, h, snow) => { c.beginPath(); c.moveTo(u - w, v); c.lineTo(u, v - h); c.lineTo(u + w, v); c.closePath(); c.fillStyle = '#a9a294'; c.fill(); c.beginPath(); c.moveTo(u, v - h); c.lineTo(u + w, v); c.lineTo(u + w * 0.1, v); c.closePath(); c.fillStyle = '#6c665c'; c.fill(); if (snow) { c.beginPath(); c.moveTo(u, v - h); c.lineTo(u - w * 0.3, v - h * 0.68); c.lineTo(u + w * 0.3, v - h * 0.68); c.closePath(); c.fillStyle = '#efece2'; c.fill(); } };
    if (t === 'forest' || t === 'jungle') for (let k = 0; k < 3; k++) tree(x + (rnd(i, k + 3) - 0.5) * s * 1.1, y + (k - 1) * s * 0.42, s * (0.4 + rnd(i, k + 7) * 0.16)); else if (t === 'mountain') { rock(x + s * 0.4, y + s * 0.2, s * 0.6, s * 1.1); rock(x - s * 0.15, y + s * 0.6, s * 0.85, s * 1.7, true); } else if (t === 'hills' && rnd(i, 5) > 0.45) rock(x + (rnd(i, 6) - 0.5) * s * 0.6, y + s * 0.35, s * 0.5, s * 0.65);
  }
  c.setTransform(1, 0, 0, 1, 0, 0); const act = lobby.slots.map((q, i) => [q, i]).filter(([q]) => q.kind === 'human' || q.kind === 'ai'); starts.forEach((h, i) => { const [x, z] = m.world(h); c.beginPath(); c.arc(ox + (x + 0.9) * s, (oz + (z + 1) * s) * tilt, 14, 0, 7); c.fillStyle = act[i] ? slotColor(act[i][1]) : '#fff'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#1a120a'; c.stroke(); });
  c.font = '25px system-ui, "Segoe UI Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const k in m.sites) { const [x, z] = m.world(m.sites[k]), X = ox + (x + 0.9) * s, Y = (oz + (z + 1) * s) * tilt; c.fillStyle = 'rgba(30,18,12,.72)'; c.beginPath(); c.arc(X, Y, 18, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillText(BOSSES[k].icon, X, Y + 2); } // where the bosses live
  const url = cv.toDataURL('image/jpeg', 0.85); pics.set(key, url); return url;
}
function renderMaps() {
  const n = Math.max(2, lobby.slots.filter(s => s.kind === 'human' || s.kind === 'ai').length), hexes = mapSizeFor(n, lobby.size), cols = lobby.slots.map((s, i) => s.kind[0] + slotColor(i)).join('');
  if (renderMaps.cols !== cols) { renderMaps.cols = cols; pics.clear(); }
  $('maps').innerHTML = MAP_IDS.map(k => `<button class="map ${k === lobby.map ? 'on' : ''}" data-map="${k}" aria-pressed="${k === lobby.map}" ${isHost ? '' : 'disabled'}><i class="scene" style="background-image:url(assets/art/m_${k}.webp)"></i><img alt="" src="${mapPic(k, lobby.seed, hexes, n)}"><b>${mapName(k)}</b><small>${mapLine(k)}</small><em title="${T('Creatures here', 'Makhluk di sini')}">${wildIcons(k)}</em></button>`).join('');
  $('maps').querySelectorAll('button').forEach(b => b.onclick = () => { lobby.map = b.dataset.map; play('click'); renderLobby(); broadcastLobby(); });
  $('sizes').innerHTML = ['', ...Object.keys(SIZES)].map(k => `<button class="small ${k === (lobby.size || '') ? 'on' : ''}" data-size="${k}" aria-pressed="${k === (lobby.size || '')}" ${isHost ? '' : 'disabled'}>${k ? sizeName(k) : T('Auto', 'Auto')}</button>`).join('');
  $('sizes').querySelectorAll('button').forEach(b => b.onclick = () => { lobby.size = b.dataset.size; play('click'); renderLobby(); broadcastLobby(); }); $('btnNewMap').classList.toggle('hidden', !isHost);
}
function openLobby(asHost, code) {
  isHost = true; online = !!asHost; lobby = { code: code || null, slots: defaultSlots(online), teams: 'ffa', win: 'conquest', boss: +(Q.get('boss') ?? 10), night: +(Q.get('night') ?? 1), crea: +(Q.get('crea') ?? 1), seed: newSeed(), map: MAP_IDS.includes(Q.get('map')) ? Q.get('map') : 'padang', size: SIZES[Q.get('size')] ? Q.get('size') : '' };
  lobbyText();
  $('codeBox').classList.toggle('hidden', !online); $('roomCode').textContent = code || '';
  $('btnStart').classList.remove('hidden'); for (const x of ['setTeams', 'setWin', 'setBoss', 'setNight', 'setCrea']) $(x).disabled = false;
  show('lobby'); renderLobby();
  if (online) startRoom(code, true);
}
async function joinRoom(code) {
  const N = await net(); isHost = false; online = true; lobby = null;
  lobbyText();
  $('codeBox').classList.remove('hidden'); $('roomCode').textContent = N.cleanCode(code);
  $('btnStart').classList.add('hidden'); for (const x of ['setTeams', 'setWin', 'setBoss', 'setNight', 'setCrea']) $(x).disabled = true;
  $('slots').innerHTML = '<p class="tiny">' + T('Connecting to the room…', 'Menyambung ke bilik…') + '</p>';
  show('lobby'); await startRoom(code, false);
}
async function startRoom(code, host, term = 0) {
  const N = await net();
  if (room) await room.leave();
  status(T('Connecting…', 'Menyambung…'));
  room = new N.Room(code, { uid, name: myName }, host, {
    onStatus: (s) => { if (s === 'SUBSCRIBED') { status(host ? T('Room open. Share the code or link.', 'Bilik dibuka. Kongsi kod atau pautan.') : T('Connected. Waiting for the host…', 'Bersambung. Menunggu tuan rumah…')); if (!isHost) { if (!game && !resuming) room.send('join', { uid, name: myName, kingdom: 'melaka' }); room.send('hello', { uid, name: myName }); } else if (game && game.sim) game.sim._tv.net = -1; else broadcastLobby(); } else if (s !== 'SUBSCRIBED') status(T('Connection: ', 'Sambungan: ') + s.toLowerCase()); },
    onPresence: (list) => { presence = list; if (isHost) hostPresence(); else clientPresence(); },
    onJoin: (p) => hostJoin(p), onPick: (p) => hostPick(p), onCmd: (p) => hostCmd(p), onHello: (p) => hostHello(p),
    onLobby: (p) => { lobby = p; lobbyText(); renderLobby(); },
    onStart: (p) => clientStart(p), onSnap: (p) => { silent = 0; if (game && !game.sim) game.applySnap(p); }, onSave: (o, e, bye) => { lastSave = o; if (bye && !isHost) silent = Math.max(silent, WAIT); }, onDemote: (e) => demote(e),
    onKick: (p) => { alert(p.started ? T('This battle has already started, without a free seat for you', 'Pertempuran ini sudah bermula, tiada tempat kosong untuk anda') : p.full ? T('The room is full', 'Bilik penuh') : T('You were removed from the room', 'Anda dikeluarkan dari bilik')); forget(); quitToMenu(); },
  }); room.term = term;
}
function broadcastLobby() { if (room && isHost && !game) room.send('lobby', lobby); }
setInterval(() => {
  if (!online || game || !room) return; if (isHost) { hostPresence(); return; }
  if (room.open && !resuming && !(lobby && lobby.slots.some(s => s.uid === uid))) room.send('join', { uid, name: myName, kingdom: 'melaka' }); // ask again until we have a seat
}, 3000);
const missing = new Map(); // players in a seat but not on the line, since when

function hostJoin(p) {
  if (!lobby || game) return;
  let s = lobby.slots.find(x => x.uid === p.uid);
  if (!s) { s = lobby.slots.find(x => x.kind === 'open'); if (!s) { room.send('kick', { uid: p.uid, full: 1 }); return; } }
  if (s.uid === p.uid) { broadcastLobby(); return; }
  missing.delete(p.uid); Object.assign(s, { kind: 'human', uid: p.uid, name: String(p.name || 'Pemain').replace(/[<>&"]/g, '').slice(0, 14), kingdom: KINGDOM_IDS.includes(p.kingdom) ? p.kingdom : s.kingdom });
  play('click'); renderLobby(); broadcastLobby();
}
function hostPick(p) { if (!lobby || game) return; const s = lobby.slots.find(x => x.uid === p.uid); if (!s) return; if (KINGDOM_IDS.includes(p.kingdom)) s.kingdom = p.kingdom; if (Number.isInteger(p.col)) setColour(s, p.col); renderLobby(); broadcastLobby(); }
function hostPresence() {
  const here = new Set(presence.map(p => p.uid));
  if (lobby && !game) { // the list of who is online can lag behind a join: only free a seat after 8 seconds
    let freed = false; for (const s of lobby.slots) { if (s.kind !== 'human' || s.uid === uid) continue; if (here.has(s.uid)) { missing.delete(s.uid); continue; } if (!missing.has(s.uid)) missing.set(s.uid, Date.now()); else if (Date.now() - missing.get(s.uid) > 8000) { missing.delete(s.uid); s.kind = 'open'; s.uid = null; s.name = ''; freed = true; } }
    if (freed) renderLobby(); broadcastLobby(); return;
  }
  if (game && game.sim) {
    for (const p of game.sim.players) {
      if (!p.human || p.uid === uid || !p.alive) continue;
      if (!here.has(p.uid) && !dropTimers.has(p.uid) && !p.ai) dropTimers.set(p.uid, setTimeout(() => { dropTimers.delete(p.uid); if (!p.ai && game && game.sim) { p.ai = 'normal'; game.sim.ai.set(p.id, makeAI(game.sim, p.id, 'normal')); game.toast(p.name + T(' left: the computer takes over', ' keluar: komputer mengambil alih')); } }, 20000));
      if (here.has(p.uid)) seatBack(p);
    }
  }
}
// the person is here again: the computer gives the kingdom back
function seatBack(p) { if (dropTimers.has(p.uid)) { clearTimeout(dropTimers.get(p.uid)); dropTimers.delete(p.uid); } if (p.ai) { p.ai = null; game.sim.ai.delete(p.id); game.toast(p.name + T(' is back', ' kembali')); } }
function clientPresence() {
  const hostHere = presence.some(p => p.host);
  if (game && !hostHere) { if (!clientPresence.t) clientPresence.t = setTimeout(() => { if (game && !presence.some(p => p.host)) { game.toast(T('The host has left the battle', 'Tuan rumah telah keluar'), true); } }, 12000); }
  else if (clientPresence.t) { clearTimeout(clientPresence.t); clientPresence.t = null; }
}
function hostCmd(p) { if (!game || !game.sim) return; const pl = game.sim.players.find(x => x.uid === p.uid && x.human); if (!pl) return; if (pl.ai) seatBack(pl); game.sim.command(pl.id, p.cmd); }
function hostHello(p) {
  if (!game || !game.sim) { if (lobby) broadcastLobby(); return; }
  let pl = game.sim.players.find(x => x.uid === p.uid && x.human);
  if (!pl) { // the same person in another browser has a new id: the name and an empty seat decide
    const here = new Set(presence.map(q => q.uid)); pl = p.name && game.sim.players.find(x => x.human && x.uid !== uid && x.name === p.name && !here.has(x.uid)); if (!pl) { room.send('kick', { uid: p.uid, started: 1 }); return; }
    if (dropTimers.has(pl.uid)) { clearTimeout(dropTimers.get(pl.uid)); dropTimers.delete(pl.uid); } pl.uid = p.uid; startInfo.players[pl.id].uid = p.uid;
  }
  if (pl.alive) seatBack(pl);
  game.sim._tv.net = -1; // force borders in the next snapshot
  room.send('start', { ...startInfo, to: p.uid });
}

function slotColor(i) { return PLAYER_COLORS[lobby.slots[i].col ?? i]; }
const COLOUR = [['Yellow', 'Kuning'], ['Red', 'Merah'], ['Blue', 'Biru'], ['Green', 'Hijau'], ['Purple', 'Ungu'], ['Orange', 'Jingga'], ['Teal', 'Biru laut'], ['Pink', 'Merah jambu'], ['White', 'Putih'], ['Grey', 'Kelabu']], colourName = c => T(COLOUR[c][0], COLOUR[c][1]);
// every seat always has its own colour: taking one from an AI or an empty seat swaps the two, another person keeps theirs
function setColour(s, c) { if (!(c >= 0 && c < PLAYER_COLORS.length)) return false; const o = lobby.slots.find(x => x.col === c); if (o === s) return true; if (o && o.kind === 'human') return false; if (o) o.col = s.col; s.col = c; return true; }
function closeColours() { $('colours').classList.add('hidden'); }
function openColours(i, el) {
  const s = lobby.slots[i], box = $('colours'), r = el.getBoundingClientRect(); box.innerHTML = PLAYER_COLORS.map((c, k) => { const o = lobby.slots.find(x => x.col === k), no = o && o !== s && o.kind === 'human'; return `<button data-c="${k}" style="--c:${c}" class="${s.col === k ? 'on' : ''}" ${no ? 'disabled' : ''} aria-label="${colourName(k)}" title="${colourName(k)}">${s.col === k ? '✓' : no ? '✕' : ''}</button>`; }).join('');
  box.classList.remove('hidden'); const w = box.offsetWidth, h = box.offsetHeight; box.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; box.style.top = (r.bottom + h + 12 > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  box.querySelectorAll('button').forEach(b => b.onclick = () => { const q = lobby && lobby.slots[i], c = +b.dataset.c; closeColours(); if (!q || !setColour(q, c)) return; if (!isHost) room && room.send('pick', { uid, col: c }); play('click'); renderLobby(); broadcastLobby(); });
}
window.addEventListener('pointerdown', e => { if (!e.target.closest('#colours') && !e.target.closest('.dot')) closeColours(); }); window.addEventListener('resize', closeColours);
function pickNation(i) { const who = lobby.slots[i].uid; openNations({ now: lobby.slots[i].kingdom, onBack: () => show('lobby'), onPick: k => { show('lobby'); const s = lobby && (who ? lobby.slots.find(x => x.uid === who) : lobby.slots[i]); if (!s) return; if (!isHost) room && room.send('pick', { uid, kingdom: k }); s.kingdom = k; renderLobby(); broadcastLobby(); } }); show('nations'); }
function renderLobby() {
  const box = $('slots'); if (!lobby) return;
  const canEdit = isHost; const teams = lobby.teams;
  $('setTeams').value = lobby.teams; $('setWin').value = lobby.win; $('setBoss').value = String(lobby.boss ?? 10); $('setNight').value = String(lobby.night ?? 1); $('setCrea').value = String(lobby.crea ?? 1);
  const off = [], rows = lobby.slots.map((s, i) => {
    const kindSel = canEdit && s.kind !== 'human' ? `<select data-i="${i}" data-f="kind">${[['open', online ? T('Open (for a player)', 'Terbuka (untuk pemain)') : null], ...['easy', 'normal', 'hard'].map(l => ['ai:' + l, 'AI · ' + LEVEL()[l]]), ['closed', T('Closed', 'Tutup')]].filter(o => o[1]).map(([v, l]) => `<option value="${v}" ${(s.kind === 'ai' ? 'ai:' + s.ai : s.kind) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`
      : `<span class="nm">${s.kind === 'human' ? (s.uid === uid ? '★ ' : '') + esc(s.name) : s.kind === 'ai' ? 'AI · ' + LEVEL()[s.ai] : s.kind === 'open' ? T('Open', 'Terbuka') : T('Closed', 'Tutup')}</span>`;
    const active = s.kind === 'human' || s.kind === 'ai';
    const kEdit = active && (canEdit && s.kind === 'ai' || s.uid === uid);
    const kingdom = `<button class="nation" data-nation="${i}" ${kEdit ? '' : 'disabled'}><img alt="" src="${face(s.kingdom)}"><span><small>${landName(s.kingdom)}</small><b>${nationName(s.kingdom)}</b></span></button>`;
    const team = active ? (teams === 'custom' && canEdit ? `<select data-i="${i}" data-f="team">${[1, 2, 3, 4, 5].map(t => `<option ${t === s.team ? 'selected' : ''}>${t}</option>`).join('')}</select>` : `<span class="team">${teams === 'ffa' ? T('Solo', 'Sendiri') : T('Team ', 'Pasukan ') + (teams === '2' ? (i % 2) + 1 : s.team)}</span>`) : '<span></span>';
    const kick = canEdit && s.kind === 'human' && s.uid !== uid ? `<button class="small ghost" data-kick="${i}">${T('Remove', 'Buang')}</button>` : '<span></span>';
    if (!active && !canEdit && s.kind === 'closed') return '';
    const dot = `<button class="dot" data-dot="${i}" style="--c:${slotColor(i)}" ${kEdit ? '' : 'disabled'} aria-label="${T('Colour', 'Warna')}: ${colourName(s.col)}"></button>`;
    if (!active) { off.push(`<div class="slot off">${dot}${kindSel}</div>`); return ''; }
    return `<div class="slot">${dot}${kindSel}${kingdom}${team}${kick}</div>`;
  }).join('');
  box.innerHTML = `<div class="slot cap"><span>${T('Colour', 'Warna')}</span><span>${T('Player', 'Pemain')}</span><span>${T('Nation', 'Negara')}</span><span>${T('Team', 'Pasukan')}</span></div>` + rows + (off.length ? `<div class="cap2">${T('Empty seats', 'Tempat kosong')}</div><div class="offs">${off.join('')}</div>` : '');
  box.querySelectorAll('[data-dot]').forEach(b => b.onclick = () => openColours(+b.dataset.dot, b)); box.querySelectorAll('[data-nation]').forEach(b => b.onclick = () => { play('click'); pickNation(+b.dataset.nation); });
  box.querySelectorAll('select').forEach(el => el.onchange = () => {
    const s = lobby.slots[+el.dataset.i]; const v = el.value;
    if (el.dataset.f === 'kind') { if (v.startsWith('ai:')) { s.kind = 'ai'; s.ai = v.slice(3); s.name = 'AI'; } else { s.kind = v; s.uid = null; } }
    if (el.dataset.f === 'team') s.team = +v;
    renderLobby(); broadcastLobby();
  });
  box.querySelectorAll('[data-kick]').forEach(el => el.onclick = () => { const s = lobby.slots[+el.dataset.kick]; room && room.send('kick', { uid: s.uid }); s.kind = 'open'; s.uid = null; renderLobby(); broadcastLobby(); });
  const n = lobby.slots.filter(s => s.kind === 'human' || s.kind === 'ai').length;
  const me = mine(), li = (a, b) => `<li><span>${a}</span><b>${b}</b></li>`;
  $('mapInfo').innerHTML = (me ? li(T('Nation', 'Negara'), `${landName(me.kingdom)} - ${nationName(me.kingdom)}`) + li(T('Colour', 'Warna'), `<i style="--c:${PLAYER_COLORS[me.col]}"></i>${colourName(me.col)}`) : '') + li(T('Kingdoms', 'Kerajaan'), n) + li(T('Map', 'Peta'), `${mapName(lobby.map)}, ${mapSizeFor(n, lobby.size)} ${T('hexes', 'petak')}`);
  $('myOnly').innerHTML = me ? NATIONS[me.kingdom].only.map(o => `<li>${T(o[0], o[1])}</li>`).join('') : ''; $('myOnlyBox').classList.toggle('hidden', !me);
  $('btnStart').disabled = n < 2; renderMaps();
}
function mine() { return lobby.slots.find(s => s.uid === uid); }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
$('btnNewMap').onclick = () => { lobby.seed = Math.floor(Math.random() * 1e9); play('click'); renderLobby(); broadcastLobby(); };
$('setTeams').onchange = () => { lobby.teams = $('setTeams').value; renderLobby(); broadcastLobby(); };
$('setWin').onchange = () => { lobby.win = $('setWin').value; broadcastLobby(); };
$('setBoss').onchange = () => { lobby.boss = +$('setBoss').value; broadcastLobby(); };
$('setNight').onchange = () => { lobby.night = +$('setNight').value; broadcastLobby(); };
$('setCrea').onchange = () => { lobby.crea = +$('setCrea').value; broadcastLobby(); };
$('btnLeaveLobby').onclick = () => quitToMenu();
$('btnCopyCode').onclick = async () => { const link = location.origin + location.pathname + '?room=' + encodeURIComponent($('roomCode').textContent); try { await navigator.clipboard.writeText(link); status(T('Link copied: ', 'Pautan disalin: ') + link); } catch (e) { status(link); } };

// ---------- going on when somebody drops out ----------
// The host sends the whole match every few seconds. If the host is gone, the next player on the list goes on with it.
const WAIT = 10, STEP = 6; let silent = 0, down = 0, lastSave = null, saveT = 0, resuming = false;
const termOf = (old, seat) => (Math.floor(old / SEATS) + 1) * SEATS + (SEATS - 1 - seat), hostSeat = () => room && room.term ? SEATS - 1 - room.term % SEATS : -1;
setInterval(() => {
  if (game && game.sim && !document.hidden && ++saveT % 5 === 0) keepHere();
  if (!game || !online || !room) return;
  if (!room.open) { if (++down % 8 === 0) room.again(); } else down = 0;
  if (game.sim) { if (saveT % 15 === 5) room.sendSave({ info: startInfo, sim: game.sim.save() }); if (saveT % 3 === 0) hostPresence(); return; }
  if (!room.open || game.ended) return; silent++; if (silent === 5) game.toast(T('Waiting for the host…', 'Menunggu tuan rumah…'), true); if (silent < WAIT || !lastSave) return;
  const here = new Set(presence.map(p => p.uid)), gone = hostSeat(), line = startInfo.players.map((p, i) => [p, i]).filter(([p, i]) => p.human && i !== gone && here.has(p.uid)), k = line.findIndex(([p]) => p.uid === uid);
  if (k >= 0 && silent >= WAIT + k * STEP) takeOver();
}, 1000);
function simArgs(info) { return { seed: info.seed, map: info.map, size: info.size, slots: info.players, winMode: info.win, boss: info.boss ?? 10, night: info.night ?? 1, crea: info.crea ?? 1, aiFactory: makeAI }; }
function takeOver() {
  const info = lastSave.info, me = startInfo.players.findIndex(p => p.uid === uid); let sim; try { sim = Sim.load(simArgs(info), lastSave.sim); } catch (e) { console.warn('take over', e); lastSave = null; return; }
  startInfo = info; sim.players.forEach((p, i) => { if (!p.wild) p.uid = info.players[i].uid; }); sim.netOn = true; isHost = true; room.isHost = true; room.live = true; room.term = termOf(room.term, me); silent = 0;
  game.setRole(sim, c => sim.command(me, c), s => room && room.sendSnap(s)); room.hello(); hostPresence(); keepHere();
  game.toast(T('The host left. The battle goes on from your phone', 'Tuan rumah keluar. Pertempuran diteruskan dari telefon anda'));
}
// somebody else runs the match now
function demote(term) {
  if (!game || !room) return; isHost = false; room.isHost = false; room.live = false; room.term = term; silent = 0; for (const t of dropTimers.values()) clearTimeout(t); dropTimers.clear();
  game.setRole(null, c => room && room.send('cmd', { uid, cmd: c }), null); room.hello(); room.send('hello', { uid, name: myName }); game.toast(T('You are back. Another player is the host now', 'Anda kembali. Pemain lain jadi tuan rumah sekarang'));
}
// the match is also kept on this device, for the button Continue
const KEEP = 'nus-save' + MAPV, keepInfo = (sim) => ({ at: Date.now(), code: online && room ? room.code : null, term: room ? room.term : 0, info: startInfo, sim });
function keepHere() { try { if (!game || game.ended || !game.me || !game.me.alive) { forget(); return; } localStorage.setItem(KEEP, JSON.stringify(keepInfo(game.sim ? game.sim.save() : null))); } catch (e) { } }
function forget() { try { localStorage.removeItem(KEEP); } catch (e) { } showResume(); }
function kept() { try { const k = JSON.parse(localStorage.getItem(KEEP)); return k && k.info && Date.now() - k.at < (k.code ? 45 : 60 * 24) * 6e4 ? k : null; } catch (e) { return null; } }
function showResume() { $('btnResume').classList.toggle('hidden', !kept()); }
window.addEventListener('pagehide', () => { if (game && !game.ended) keepHere(); });
async function resume() {
  const k = kept(); if (!k) { forget(); return; } if (k.info.v === 2 || k.info.v === 3) k.info.v = GAMEV; // same maps, so the match goes on in the new version
  const mine = k.info.players.findIndex(p => p.uid === uid); if (mine < 0) { forget(); return; }
  if (!k.code) { isHost = true; online = false; startInfo = k.info; beginMatch(k.info, true, k.sim); return; }
  resuming = true; const N = await net(); isHost = false; online = true; lobby = null; lobbyText(); $('codeBox').classList.remove('hidden'); $('roomCode').textContent = k.code; $('btnStart').classList.add('hidden'); $('slots').innerHTML = '<p class="tiny">' + T('Looking for your battle…', 'Mencari pertempuran anda…') + '</p>'; show('lobby'); await startRoom(k.code, false);
  for (let i = 0; i < 16 && !game && resuming; i++) await new Promise(r => setTimeout(r, 500)); if (game || !resuming) { resuming = false; return; }
  if (!k.sim) { status(T('Nobody is in that battle now', 'Tiada sesiapa dalam pertempuran itu sekarang')); resuming = false; return; }
  isHost = true; room.isHost = true; room.live = true; room.term = termOf(Math.max(k.term, room.term), mine); startInfo = k.info; await room.hello(); beginMatch(k.info, true, k.sim); room.send('start', startInfo); resuming = false; // nobody answers: go on from here, friends can come in again
}
showResume();

// ---------- start ----------
let startInfo = null;
$('btnStart').onclick = () => {
  audioUnlock();
  const act = lobby.slots.map((s, i) => ({ ...s, color: slotColor(i), idx: i })).filter(s => s.kind === 'human' || s.kind === 'ai');
  if (act.length < 2) return;
  const players = act.map((s, i) => ({ name: s.kind === 'ai' ? aiName(s.kingdom) : s.name, kingdom: s.kingdom, color: s.color, uid: s.uid, ai: s.kind === 'ai' ? s.ai : null, human: s.kind === 'human',
    team: lobby.teams === 'ffa' ? i : lobby.teams === '2' ? (s.idx % 2) : s.team }));
  startInfo = { v: GAMEV, seed: lobby.seed, map: lobby.map, size: lobby.size, players, win: lobby.win, boss: lobby.boss, night: lobby.night, crea: lobby.crea };
  if (online && room) room.send('start', startInfo);
  beginMatch(startInfo, true);
};
function clientStart(p) {
  if (game && game.sim) return;
  if (game) return; // already playing (rejoin snapshots continue)
  resuming = false; startInfo = p; beginMatch(p, false);
}
function beginMatch(info, host, data = null) {
  if ((info.v || 1) !== GAMEV) { alert(T('A new version of the game is out. Everybody must refresh the page.', 'Versi baharu permainan sudah ada. Semua orang perlu muat semula halaman.')); location.reload(); return; }
  const meIdx = info.players.findIndex(p => p.uid === uid);
  if (meIdx < 0) { alert(T('This battle started without you.', 'Pertempuran ini bermula tanpa anda.')); quitToMenu(); return; }
  closeColours(); for (const s of ['menu', 'lobby', 'how', 'nations']) $(s).classList.add('hidden');
  const meta = { players: info.players.map((p, i) => ({ id: i, ai: !!p.ai, name: p.ai ? aiName(p.kingdom) : p.name, kingdom: p.kingdom, color: p.color, team: p.team })), me: meIdx };
  let sim = null, map; silent = 0; down = 0; saveT = 0; lastSave = null; if (room && host) { room.live = true; if (!room.term) room.term = termOf(0, meIdx); }
  if (host) {
    sim = data ? Sim.load(simArgs(info), data) : new Sim(simArgs(info));
    sim.players.forEach((p, i) => { if (!p.wild) p.uid = info.players[i].uid; });
    sim.netOn = online; map = sim.map;
  } else map = generateMap(info.seed, mapSizeFor(info.players.length, info.size), info.players.length, info.map).map;
  game = new Game({
    map, meta, sim, winMode: info.win, night: info.night ?? 1, crea: info.crea ?? 1,
    send: host ? (c) => sim.command(meIdx, c) : (c) => room && room.send('cmd', { uid, cmd: c }),
    net: host && online ? (snap) => room.sendSnap(snap) : null,
    onQuit: () => quitToMenu(),
  });
  window.__game = game;
  const fast = +(Q.get('fast') || 0); if (fast && sim) for (let i = 0; i < fast * 10; i++) { sim.step(); sim.snapshot('local'); }
}
async function quitToMenu() {
  const go = !!game && online; resuming = false; if (game) { if (game.ended || game.me && !game.me.alive) forget(); else keepHere(); if (go && game.sim && room && !game.ended) await room.sendSave({ info: startInfo, sim: game.sim.save() }, true); }
  if (game) { game.destroy(); game = null; } for (const t of dropTimers.values()) clearTimeout(t); dropTimers.clear();
  if (room) { const r = room; room = null; await r.leave(go); }
  lobby = null; isHost = false; startInfo = null; show('menu'); showResume();
}

// ---------- test hooks ----------
$('boot').classList.add('hidden');
if (Q.get('autotest') === 'solo') {
  openLobby(false);
  const n = +(Q.get('ais') || 1); for (let i = 1; i <= n; i++) { lobby.slots[i].kind = 'ai'; lobby.slots[i].ai = Q.get('level') || 'normal'; }
  if (Q.get('k')) lobby.slots[0].kingdom = Q.get('k');
  setTimeout(() => $('btnStart').click(), 50);
}
if (Q.get('autotest') === 'host') { (async () => { const N = await net(); openLobby(true, Q.get('code') || N.newRoomCode()); })(); }
if (Q.get('autotest') === 'join' && Q.get('code')) joinRoom(Q.get('code'));
window.__start = () => $('btnStart').click();
window.__lobby = () => lobby;
