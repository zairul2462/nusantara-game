// Menus, lobby, online rooms and match start.
import { kingdomName, kingdomBonus, KINGDOM_IDS, PLAYER_COLORS, mapSizeFor, SIZES, sizeName, MAP_IDS, mapName, mapLine } from './data.js';
import { T, setLang, applyPage } from './lang.js';
import { generateMap } from './hex.js';
import { Sim } from './sim.js';
import { makeAI } from './ai.js';
import { Game } from './game.js';
import { audioUnlock, play } from './audio.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const uid = localStorage.getItem('nus-uid') || (() => { const u = Math.random().toString(36).slice(2, 10); localStorage.setItem('nus-uid', u); return u; })();
let myName = localStorage.getItem('nus-name') || ('Pemain' + Math.floor(10 + Math.random() * 89));
let room = null, lobby = null, game = null, isHost = false, online = false, presence = [], dropTimers = new Map();
let netMod = null; const net = async () => netMod || (netMod = await import('./net.js'));

function show(id) { for (const s of ['menu', 'lobby', 'how']) $(s).classList.toggle('hidden', s !== id); }
function status(t) { $('lobbyStatus').textContent = t || ''; }

// ---------- language ----------
applyPage();
document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { audioUnlock(); setLang(b.dataset.lang); });
window.addEventListener('nus-lang', () => { if (lobby && !game) { lobbyText(); renderLobby(); } if (game) { game.menuText && game.menuText(); for (const p of game.meta.players) if (p.ai) p.name = aiName(p.kingdom); } });
const LEVEL = () => ({ easy: T('easy', 'mudah'), normal: T('normal', 'biasa'), hard: T('hard', 'susah') });
const aiName = k => ({ melaka: 'Melaka', ayutthaya: 'Ayutthaya', japan: T('Japan', 'Jepun') }[k]) + ' AI';
function lobbyText() { $('lobbyKind').textContent = !online ? T('Battle against the computer', 'Lawan komputer') : isHost ? T('Online room · you are the host', 'Bilik dalam talian · anda tuan rumah') : T('Online room', 'Bilik dalam talian'); $('lobbyTitle').textContent = !online ? T('Set up your battle', 'Sediakan pertempuran') : isHost ? T('Waiting for players', 'Menunggu pemain') : lobby ? T('Room ', 'Bilik ') + lobby.code : T('Joining…', 'Sedang masuk…'); }

// ---------- menu ----------
$('myName').value = myName;
$('myName').oninput = () => { myName = $('myName').value.trim().slice(0, 14) || 'Pemain'; localStorage.setItem('nus-name', myName); };
if (Q.get('room')) $('joinCode').value = Q.get('room');
$('btnSolo').onclick = () => { audioUnlock(); openLobby(false); };
$('btnHost').onclick = async () => { audioUnlock(); const N = await net(); openLobby(true, N.newRoomCode()); };
$('btnJoin').onclick = async () => { audioUnlock(); const code = $('joinCode').value; if (!code.trim()) { $('menuNote').textContent = T('Type the room code first.', 'Taip kod bilik dahulu.'); return; } joinRoom(code); };
$('btnHow').onclick = () => show('how');
$('btnHowBack').onclick = () => show('menu');
$('btnFull').onclick = async () => { try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (e) { } };
$('rotateOk').onclick = () => { $('rotate').classList.add('hidden'); sessionStorage.setItem('nus-rot', '1'); };
function checkRotate() { const portrait = window.innerHeight > window.innerWidth && /Android|iPhone/i.test(navigator.userAgent); $('rotate').classList.toggle('hidden', !portrait || sessionStorage.getItem('nus-rot') === '1'); }
window.addEventListener('resize', checkRotate); checkRotate();

// ---------- lobby ----------
function defaultSlots(onlineRoom) {
  const s = [];
  for (let i = 0; i < 10; i++) s.push({ kind: i === 0 ? 'human' : onlineRoom ? (i < 4 ? 'open' : 'closed') : (i === 1 ? 'ai' : 'closed'), uid: i === 0 ? uid : null, name: i === 0 ? myName : '', kingdom: KINGDOM_IDS[i % 3], ai: 'normal', team: i % 2 + 1 });
  return s;
}
const newSeed = () => +(Q.get('seed') || Math.floor(Math.random() * 1e9));
// pictures of the maps: the real map that you are going to play, with a dot for every palace
const MAPCOL = { plains: '#86b04c', forest: '#4f8436', jungle: '#3b7a34', hills: '#b0a272', mountain: '#77746c', shallow: '#59a3bd', sea: '#24648c' }, pics = new Map();
function mapPic(kind, seed, hexes, n) {
  const key = [kind, seed, hexes, n].join(); if (pics.has(key)) return pics.get(key); if (pics.size > 60) pics.clear();
  const { map: m, starts } = generateMap(seed, hexes, n, kind), cv = document.createElement('canvas'); cv.width = cv.height = 150; const c = cv.getContext('2d'), [ax, az] = m.world(m.n - 1), W = ax + 1.8, H = az + 2, s = 150 / Math.max(W, H), ox = (150 - W * s) / 2, oz = (150 - H * s) / 2; c.fillStyle = MAPCOL.sea; c.fillRect(0, 0, 150, 150);
  for (let i = 0; i < m.n; i++) { const [x, z] = m.world(i); c.fillStyle = MAPCOL[m.terrain[i]]; c.fillRect(ox + x * s, oz + (z + 0.2) * s, s * 1.8 + 0.6, s * 1.55 + 0.6); }
  const act = lobby.slots.map((q, i) => [q, i]).filter(([q]) => q.kind === 'human' || q.kind === 'ai'); starts.forEach((h, i) => { const [x, z] = m.world(h); c.beginPath(); c.arc(ox + (x + 0.9) * s, oz + (z + 1) * s, 5.5, 0, 7); c.fillStyle = act[i] ? slotColor(act[i][1]) : '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#1a120a'; c.stroke(); });
  const url = cv.toDataURL(); pics.set(key, url); return url;
}
function renderMaps() {
  const n = Math.max(2, lobby.slots.filter(s => s.kind === 'human' || s.kind === 'ai').length), hexes = mapSizeFor(n, lobby.size), cols = lobby.slots.map(s => s.kind[0]).join('');
  if (renderMaps.cols !== cols) { renderMaps.cols = cols; pics.clear(); }
  $('maps').innerHTML = MAP_IDS.map(k => `<button class="map ${k === lobby.map ? 'on' : ''}" data-map="${k}" aria-pressed="${k === lobby.map}" ${isHost ? '' : 'disabled'}><img alt="" src="${mapPic(k, lobby.seed, hexes, n)}"><b>${mapName(k)}</b><small>${mapLine(k)}</small></button>`).join('');
  $('maps').querySelectorAll('button').forEach(b => b.onclick = () => { lobby.map = b.dataset.map; play('click'); renderLobby(); broadcastLobby(); });
  $('sizes').innerHTML = ['', ...Object.keys(SIZES)].map(k => `<button class="small ${k === (lobby.size || '') ? 'on' : ''}" data-size="${k}" aria-pressed="${k === (lobby.size || '')}" ${isHost ? '' : 'disabled'}>${k ? sizeName(k) : T('Auto', 'Auto')}</button>`).join('');
  $('sizes').querySelectorAll('button').forEach(b => b.onclick = () => { lobby.size = b.dataset.size; play('click'); renderLobby(); broadcastLobby(); }); $('btnNewMap').classList.toggle('hidden', !isHost);
}
function openLobby(asHost, code) {
  isHost = true; online = !!asHost; lobby = { code: code || null, slots: defaultSlots(online), teams: 'ffa', win: 'conquest', seed: newSeed(), map: MAP_IDS.includes(Q.get('map')) ? Q.get('map') : 'padang', size: SIZES[Q.get('size')] ? Q.get('size') : '' };
  lobbyText();
  $('codeBox').classList.toggle('hidden', !online); $('roomCode').textContent = code || '';
  $('btnStart').classList.remove('hidden'); $('setTeams').disabled = false; $('setWin').disabled = false;
  show('lobby'); renderLobby();
  if (online) startRoom(code, true);
}
async function joinRoom(code) {
  const N = await net(); isHost = false; online = true; lobby = null;
  lobbyText();
  $('codeBox').classList.remove('hidden'); $('roomCode').textContent = N.cleanCode(code);
  $('btnStart').classList.add('hidden'); $('setTeams').disabled = true; $('setWin').disabled = true;
  $('slots').innerHTML = '<p class="tiny">' + T('Connecting to the room…', 'Menyambung ke bilik…') + '</p>';
  show('lobby'); startRoom(code, false);
}
async function startRoom(code, host) {
  const N = await net();
  if (room) await room.leave();
  status(T('Connecting…', 'Menyambung…'));
  room = new N.Room(code, { uid, name: myName }, host, {
    onStatus: (s) => { if (s === 'SUBSCRIBED') { status(host ? T('Room open. Share the code or link.', 'Bilik dibuka. Kongsi kod atau pautan.') : T('Connected. Waiting for the host…', 'Bersambung. Menunggu tuan rumah…')); if (!host) { room.send('join', { uid, name: myName, kingdom: 'melaka' }); room.send('hello', { uid }); } else broadcastLobby(); } else if (s !== 'SUBSCRIBED') status(T('Connection: ', 'Sambungan: ') + s.toLowerCase()); },
    onPresence: (list) => { presence = list; if (isHost) hostPresence(); else clientPresence(); },
    onJoin: (p) => hostJoin(p), onPick: (p) => hostPick(p), onCmd: (p) => hostCmd(p), onHello: (p) => hostHello(p),
    onLobby: (p) => { lobby = p; lobbyText(); renderLobby(); },
    onStart: (p) => clientStart(p), onSnap: (p) => { if (game && !game.sim) game.applySnap(p); },
    onKick: (p) => { alert(p.full ? T('The room is full', 'Bilik penuh') : T('You were removed from the room', 'Anda dikeluarkan dari bilik')); quitToMenu(); },
  });
}
function broadcastLobby() { if (room && isHost && !game) room.send('lobby', lobby); }
setInterval(() => {
  if (!online || game || !room) return; if (isHost) { hostPresence(); return; }
  if (room.open && !(lobby && lobby.slots.some(s => s.uid === uid))) room.send('join', { uid, name: myName, kingdom: 'melaka' }); // ask again until we have a seat
}, 3000);
const missing = new Map(); // players in a seat but not on the line, since when

function hostJoin(p) {
  if (!lobby || game) return;
  let s = lobby.slots.find(x => x.uid === p.uid);
  if (!s) { s = lobby.slots.find(x => x.kind === 'open'); if (!s) { room.send('kick', { uid: p.uid, full: 1 }); return; } }
  if (s.uid === p.uid) { broadcastLobby(); return; }
  missing.delete(p.uid); Object.assign(s, { kind: 'human', uid: p.uid, name: String(p.name || 'Pemain').slice(0, 14), kingdom: KINGDOM_IDS.includes(p.kingdom) ? p.kingdom : s.kingdom });
  play('click'); renderLobby(); broadcastLobby();
}
function hostPick(p) { if (!lobby || game) return; const s = lobby.slots.find(x => x.uid === p.uid); if (s && KINGDOM_IDS.includes(p.kingdom)) { s.kingdom = p.kingdom; renderLobby(); broadcastLobby(); } }
function hostPresence() {
  const here = new Set(presence.map(p => p.uid));
  if (lobby && !game) { // the list of who is online can lag behind a join: only free a seat after 8 seconds
    let freed = false; for (const s of lobby.slots) { if (s.kind !== 'human' || s.uid === uid) continue; if (here.has(s.uid)) { missing.delete(s.uid); continue; } if (!missing.has(s.uid)) missing.set(s.uid, Date.now()); else if (Date.now() - missing.get(s.uid) > 8000) { missing.delete(s.uid); s.kind = 'open'; s.uid = null; s.name = ''; freed = true; } }
    if (freed) renderLobby(); broadcastLobby(); return;
  }
  if (game && game.sim) {
    for (const p of game.sim.players) {
      if (!p.human || p.uid === uid || !p.alive) continue;
      if (!here.has(p.uid) && !dropTimers.has(p.uid) && !p.ai) dropTimers.set(p.uid, setTimeout(() => { if (!p.ai) { p.ai = 'normal'; game.sim.ai.set(p.id, makeAI(game.sim, p.id, 'normal')); game.toast(p.name + T(' left: the computer takes over', ' keluar: komputer mengambil alih')); } }, 20000));
      if (here.has(p.uid) && dropTimers.has(p.uid)) { clearTimeout(dropTimers.get(p.uid)); dropTimers.delete(p.uid); if (p.ai && p.wasHuman) { p.ai = null; game.sim.ai.delete(p.id); game.toast(p.name + T(' is back', ' kembali')); } }
      if (p.ai) p.wasHuman = true;
    }
  }
}
function clientPresence() {
  const hostHere = presence.some(p => p.host);
  if (game && !hostHere) { if (!clientPresence.t) clientPresence.t = setTimeout(() => { if (game && !presence.some(p => p.host)) { game.toast(T('The host has left the battle', 'Tuan rumah telah keluar'), true); } }, 12000); }
  else if (clientPresence.t) { clearTimeout(clientPresence.t); clientPresence.t = null; }
}
function hostCmd(p) { if (!game || !game.sim) return; const pl = game.sim.players.find(x => x.uid === p.uid); if (pl && !pl.ai) game.sim.command(pl.id, p.cmd); }
function hostHello(p) {
  if (!game || !game.sim) { if (lobby) broadcastLobby(); return; }
  const pl = game.sim.players.find(x => x.uid === p.uid); if (!pl) return;
  game.sim._tv.net = -1; // force borders in the next snapshot
  room.send('start', { ...startInfo, to: p.uid });
}

function slotColor(i) { return PLAYER_COLORS[i]; }
function renderLobby() {
  const box = $('slots'); if (!lobby) return;
  const canEdit = isHost; const teams = lobby.teams;
  $('setTeams').value = lobby.teams; $('setWin').value = lobby.win;
  const kOpts = (sel) => KINGDOM_IDS.map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${kingdomName(k)}</option>`).join('');
  const rows = lobby.slots.map((s, i) => {
    const kindSel = canEdit && s.kind !== 'human' ? `<select data-i="${i}" data-f="kind">${[['open', online ? T('Open (for a player)', 'Terbuka (untuk pemain)') : null], ...['easy', 'normal', 'hard'].map(l => ['ai:' + l, 'AI · ' + LEVEL()[l]]), ['closed', T('Closed', 'Tutup')]].filter(o => o[1]).map(([v, l]) => `<option value="${v}" ${(s.kind === 'ai' ? 'ai:' + s.ai : s.kind) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`
      : `<span class="nm">${s.kind === 'human' ? (s.uid === uid ? '★ ' : '') + esc(s.name) : s.kind === 'ai' ? 'AI · ' + LEVEL()[s.ai] : s.kind === 'open' ? T('Open', 'Terbuka') : T('Closed', 'Tutup')}</span>`;
    const active = s.kind === 'human' || s.kind === 'ai';
    const kEdit = active && (canEdit && s.kind === 'ai' || s.uid === uid);
    const kingdom = active ? (kEdit ? `<select data-i="${i}" data-f="kingdom">${kOpts(s.kingdom)}</select>` : `<span class="nm">${kingdomName(s.kingdom)}</span>`) : '<span></span>';
    const team = active ? (teams === 'custom' && canEdit ? `<select data-i="${i}" data-f="team">${[1, 2, 3, 4, 5].map(t => `<option ${t === s.team ? 'selected' : ''}>${t}</option>`).join('')}</select>` : `<span class="tiny">${teams === 'ffa' ? T('Solo', 'Sendiri') : T('Team ', 'Pasukan ') + (teams === '2' ? (i % 2) + 1 : s.team)}</span>`) : '<span></span>';
    const kick = canEdit && s.kind === 'human' && s.uid !== uid ? `<button class="small ghost" data-kick="${i}">${T('Remove', 'Buang')}</button>` : '<span></span>';
    if (!active && !canEdit && s.kind === 'closed') return '';
    return `<div class="slot"><span class="dot" style="background:${slotColor(i)}"></span>${kindSel}${kingdom}${team}${kick}</div>`;
  }).join('');
  box.innerHTML = rows;
  box.querySelectorAll('select').forEach(el => el.onchange = () => {
    const s = lobby.slots[+el.dataset.i]; const v = el.value;
    if (el.dataset.f === 'kind') { if (v.startsWith('ai:')) { s.kind = 'ai'; s.ai = v.slice(3); s.name = 'AI'; } else { s.kind = v; s.uid = null; } }
    if (el.dataset.f === 'kingdom') { if (!isHost) { room && room.send('pick', { uid, kingdom: v }); } s.kingdom = v; }
    if (el.dataset.f === 'team') s.team = +v;
    renderLobby(); broadcastLobby();
  });
  box.querySelectorAll('[data-kick]').forEach(el => el.onclick = () => { const s = lobby.slots[+el.dataset.kick]; room && room.send('kick', { uid: s.uid }); s.kind = 'open'; s.uid = null; renderLobby(); broadcastLobby(); });
  const n = lobby.slots.filter(s => s.kind === 'human' || s.kind === 'ai').length;
  $("mapInfo").textContent = `${n} ${T(n === 1 ? 'kingdom' : 'kingdoms', 'kerajaan')} · ${T('map about', 'peta kira-kira')} ${mapSizeFor(n, lobby.size)} ${T('hexes', 'petak')}` + (mine() ? ` · ${kingdomBonus(mine().kingdom)}` : '');
  $('btnStart').disabled = n < 2; renderMaps();
}
function mine() { return lobby.slots.find(s => s.uid === uid); }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
$('btnNewMap').onclick = () => { lobby.seed = Math.floor(Math.random() * 1e9); play('click'); renderLobby(); broadcastLobby(); };
$('setTeams').onchange = () => { lobby.teams = $('setTeams').value; renderLobby(); broadcastLobby(); };
$('setWin').onchange = () => { lobby.win = $('setWin').value; broadcastLobby(); };
$('btnLeaveLobby').onclick = () => quitToMenu();
$('btnCopyCode').onclick = async () => { const link = location.origin + location.pathname + '?room=' + encodeURIComponent($('roomCode').textContent); try { await navigator.clipboard.writeText(link); status(T('Link copied: ', 'Pautan disalin: ') + link); } catch (e) { status(link); } };

// ---------- start ----------
let startInfo = null;
$('btnStart').onclick = () => {
  audioUnlock();
  const act = lobby.slots.map((s, i) => ({ ...s, color: slotColor(i), idx: i })).filter(s => s.kind === 'human' || s.kind === 'ai');
  if (act.length < 2) return;
  const players = act.map((s, i) => ({ name: s.kind === 'ai' ? aiName(s.kingdom) : s.name, kingdom: s.kingdom, color: s.color, uid: s.uid, ai: s.kind === 'ai' ? s.ai : null, human: s.kind === 'human',
    team: lobby.teams === 'ffa' ? i : lobby.teams === '2' ? (s.idx % 2) : s.team }));
  startInfo = { seed: lobby.seed, map: lobby.map, size: lobby.size, players, win: lobby.win };
  if (online && room) room.send('start', startInfo);
  beginMatch(startInfo, true);
};
function clientStart(p) {
  if (game && game.sim) return;
  if (game) return; // already playing (rejoin snapshots continue)
  startInfo = p; beginMatch(p, false);
}
function beginMatch(info, host) {
  const meIdx = info.players.findIndex(p => p.uid === uid);
  if (meIdx < 0) { alert(T('This battle started without you.', 'Pertempuran ini bermula tanpa anda.')); quitToMenu(); return; }
  for (const s of ['menu', 'lobby', 'how']) $(s).classList.add('hidden');
  const meta = { players: info.players.map((p, i) => ({ id: i, ai: !!p.ai, name: p.ai ? aiName(p.kingdom) : p.name, kingdom: p.kingdom, color: p.color, team: p.team })), me: meIdx };
  let sim = null, map;
  if (host) {
    sim = new Sim({ seed: info.seed, map: info.map, size: info.size, slots: info.players, winMode: info.win, aiFactory: makeAI });
    sim.players.forEach((p, i) => { p.uid = info.players[i].uid; });
    sim.netOn = online; map = sim.map;
  } else map = generateMap(info.seed, mapSizeFor(info.players.length, info.size), info.players.length, info.map).map;
  game = new Game({
    map, meta, sim, winMode: info.win,
    send: host ? (c) => sim.command(meIdx, c) : (c) => room && room.send('cmd', { uid, cmd: c }),
    net: host && online ? (snap) => room.send('snap', snap) : null,
    onQuit: () => quitToMenu(),
  });
  window.__game = game;
  const fast = +(Q.get('fast') || 0); if (fast && sim) for (let i = 0; i < fast * 10; i++) { sim.step(); sim.snapshot('local'); }
}
async function quitToMenu() {
  if (game) { game.destroy(); game = null; }
  if (room) { await room.leave(); room = null; }
  lobby = null; isHost = false; startInfo = null; show('menu');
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
