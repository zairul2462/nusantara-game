// Turn every building around, in every age. Also used to take the design pictures.
import * as THREE from 'three';
import { MELAKA_TYPES as BUILD } from './melaka.js';
import { buildingGeometry } from './models.js';
import { unitModel, traffic } from './units.js';
import { LAIRS, BUILDINGS, bldUse, KINGDOMS, KINGDOM_IDS } from './data.js';
import { homeModel, trophyModel, traderModel, relicModel } from './bosses.js';
import { groundMaterial } from './ground.js';
import { walkMaterial, walkMesh, moveList, gaitOf, stride, FOOT } from './walk.js';
const KS = Object.fromEntries(KINGDOM_IDS.map(k => [k, KINGDOMS[k].name[0]])), TINT = Object.fromEntries(KINGDOM_IDS.map(k => [k, KINGDOMS[k].color])); let march = false, walkers = [];
const LAIR = Object.keys(LAIRS), MELAKA_TYPES = [...BUILD, 'pos', 'mistik', 'tiang', ...LAIR, 'bosses', 'homes', 'prizes', 'beasts', 'army', 'spirits', 'street'];
const INFO = {
  bosses: ['Raja makhluk', 'The three bosses: Garuda, the ogre king and the sea monster.'], homes: ['Sarang raja makhluk', 'Where the bosses live: high mountain, deep pit and ocean island.'], prizes: ['Hadiah', 'Trophies of the bosses, the trader ship and the hidden weapon.'],
  army: ['Tentera', 'The army: villager, foot soldiers, rider, siege, scout, hero and the giant.'], street: ['Jalan', 'What drives on the road in this age.'],
  mistik: ['Rumah Mistik', 'Folklore house. Home of the shaman and the hero.'], beasts: ['Makhluk liar', 'Creatures of the wild places.'],
  pos: ['Pos Sempadan', 'Border post. More land to build on.'], tiang: ['Tiang Penangkal', 'Ward post. Ghosts cannot appear near it.'], spirits: ['Bomoh dan hantu', 'The shaman and the ghost thief of this kingdom.'],
  istana: ['Istana', 'Palace. The heart of the kingdom.'], rumah: ['Rumah', 'House for the villagers.'], sawah: ['Sawah', 'Rice fields. Makes food.'], jeti: ['Jeti Nelayan', 'Fishing pier. Makes food and boats.'],
  kayu: ['Kem Kayu', 'Lumber camp. Makes wood.'], emas: ['Lombong Emas', 'Gold mine.'], besi: ['Lombong Besi', 'Iron mine with a glowing furnace.'],
  pasar: ['Pasar', 'Market. Trade one thing for another.'], kota: ['Kota', 'New town inside its own wall.'], balai: ['Balai Ilmu', 'Hall of learning. Upgrades and new ages.'], berek: ['Berek', 'Barracks. Trains foot soldiers.'],
  panah: ['Rumah Panah', 'Archery range.'], kandang: ['Kandang', 'Stable for riders.'], pandai: ['Bengkel Kepung', 'Siege workshop. Heavy army: siege weapons and the giant robot.'], pelabuhan: ['Pelabuhan', 'Harbour. Builds warships.'],
  menara: ['Menara', 'Watchtower. Sees far.'], pintu: ['Pintu Kota', 'Town gate.'], kubu: ['Kubu', 'Wall. Pieces join up by themselves.'], wonder: ['Istana Besar', 'The wonder of the kingdom.'],
};
for (const k of LAIR) INFO[k] = [BUILDINGS[k].name, BUILDINGS[k].en + '. ' + bldUse(k)];
const q = new URLSearchParams(location.search), $ = i => document.getElementById(i), S3 = Math.sqrt(3);
let kd = KS[q.get('k')] ? q.get('k') : 'melaka';
if (q.has('march')) march = true;
let i = Math.max(0, MELAKA_TYPES.indexOf(q.get('b'))), age = +(q.get('age') || 0), yaw = 0.45, pitch = 0.5, dist = 3.6, spin = !q.has('still');
if (q.has('bare')) document.body.classList.add('bare');
const r = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0xa9cfe0); const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
sc.add(new THREE.HemisphereLight(0xfff6e6, 0x9a8a68, 1.75));
const sun = new THREE.DirectionalLight(0xffefd0, 2.2); sun.position.set(-4, 6, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 16 }); sun.shadow.normalBias = 0.012; sun.shadow.bias = -0.0008; sc.add(sun);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
const hexG = new THREE.CylinderGeometry(0.98, 0.98, 0.5, 6), land = groundMaterial(), sea = new THREE.MeshLambertMaterial({ color: 0x4d9db8, flatShading: true });
let grp = null; const big = t => t === 'istana' || t === 'wonder';
function show() {
  if (grp) { sc.remove(grp); grp.traverse(o => o.userData.own && o.geometry.dispose()); }
  walkers = []; $('kb').textContent = KS[kd]; $('mv').hidden = !['army', 'spirits', 'beasts'].includes(MELAKA_TYPES[i]); $('mv').setAttribute('aria-pressed', march);
  grp = new THREE.Group(); const t = MELAKA_TYPES[i], coast = t === 'jeti' || t === 'pelabuhan';
  for (const [x, z] of [[0, 0], [S3, 0], [-S3, 0], [S3 / 2, 1.5], [-S3 / 2, 1.5], [S3 / 2, -1.5], [-S3 / 2, -1.5]]) { const w = coast && x > 0, m = new THREE.Mesh(hexG, w ? sea : land); m.position.set(x, w ? -0.37 : -0.25, z); m.receiveShadow = true; grp.add(m); }
  land.color.set(0x8fb950);
  if (big(t)) for (const [x, z] of [[0, 0], [S3, 0], [-S3, 0], [S3 / 2, 1.5], [-S3 / 2, 1.5], [S3 / 2, -1.5], [-S3 / 2, -1.5]]) grp.children.shift(); if (big(t)) for (const [x, z] of [[0, -1.5], [S3 / 2, 0], [-S3 / 2, 0], [0, 1.5], [S3, -1.5], [-S3, -1.5], [S3, 1.5], [-S3, 1.5], [S3 * 1.5, 0], [-S3 * 1.5, 0]]) { const m = new THREE.Mesh(hexG, land); m.position.set(x, -0.25, z); m.receiveShadow = true; grp.add(m); }
  const men = t === 'army' || t === 'spirits' || t === 'beasts'; if (men || t === 'street') {
    const kk = kd, gold = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, color: TINT[kk] });
    const L = t === 'beasts' ? ['pirate', 'ponti', 'tiger', 'golem', 'ogre', 'elf', 'minyak', 'galah', 'duyung', 'dragon'] : t === 'spirits' ? ['shaman', 'ghost'] : t === 'army' ? ['rakyat', 'sword', 'spear', 'archer', 'cavalry', 'siege', 'scout', 'hero', ...(age === 3 ? ['mecha'] : [])] : [['oxcart'], ['oxcart', 'carriage'], ['loco', 'coal', 'wagon', 'car'], ['maglevhead', 'maglev', 'flycar', 'flybus']][age]; const nn = L.length, top = Math.ceil(nn / 2);
    if (men && march) { // round and round the tile, on their own feet
      const mt = walkMaterial(), mf = walkMaterial(); mt.color.set(TINT[kk]);
      L.forEach((u, j) => { const g = unitModel(kk, u, age), G = u === 'rakyat' ? FOOT : gaitOf(kk, u, age), list = moveList(1), id = new THREE.Matrix4(), w = { a: j / nn * Math.PI * 2, G, list, m: [], s: u === 'mecha' ? 1.3 : 1.5, fly: u === 'scout' && age > 1 || u === 'dragon' }; for (const [ge, ma] of [[g.tint, mt], [g.fixed, mf]]) { const m = walkMesh(ge, ma, 1, list); m.setMatrixAt(0, id); m.frustumCulled = false; m.scale.setScalar(w.s); m.castShadow = m.receiveShadow = true; grp.add(m); w.m.push(m); } walkers.push(w); });
    } else L.forEach((u, j) => { const g = men ? unitModel(kk, u, age) : traffic(u), many = t === 'army' || t === 'beasts', back = many && j >= top, x = many ? ((back ? j - top : j) - ((back ? nn - top : top) - 1) / 2) * 0.62 : (j - (nn - 1) / 2) * 0.55, z = many ? (back ? -0.42 : 0.4) : 0; for (const [ge, mt] of [[g.tint, gold], [g.fixed, mat]]) { const m = new THREE.Mesh(ge, mt); m.scale.setScalar(t === 'spirits' ? 3.4 : many ? (u === 'mecha' || u === 'golem' || u === 'dragon' ? 1.6 : 1.75) : 2); m.position.set(x, 0, z); m.rotation.y = men ? 0.25 : 0.9; m.castShadow = m.receiveShadow = true; grp.add(m); } });
    window.__tris = 0; sc.add(grp); $('n').textContent = INFO[t][0]; $('d').textContent = INFO[t][1]; document.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === age)); return;
  }
  if (t === 'bosses' || t === 'homes' || t === 'prizes') {
    const put = (ge, x, y, z, s, m = mat, ry = 0) => { const q = new THREE.Mesh(ge, m); q.scale.setScalar(s); q.position.set(x, y, z); q.rotation.y = ry; q.castShadow = q.receiveShadow = true; grp.add(q); }, gold = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, color: 0x7a4fa8 });
    if (t === 'bosses') [['b_garuda', -0.95], ['b_ogre', 0], ['b_laut', 0.95]].forEach(([u, x]) => { const g = unitModel(kd, u, 0); put(g.tint, x, 0, 0, 1.25, gold); put(g.fixed, x, 0, 0, 1.25); });
    else if (t === 'homes') ['garuda', 'ogre', 'laut'].forEach((k, j) => put(homeModel(k), (j - 1) * 1.15, k === 'garuda' ? 0.75 : 0, 0, 0.52)); else { ['garuda', 'laut', 'ogre'].forEach((k, j) => put(trophyModel(k), -1.05 + j * 0.42, 0, 0.35, 1.2)); put(traderModel(), 0.4, 0, 0, 1, mat, 0.9); put(relicModel(), 1.1, 0, 0.35, 1.2); }
    window.__tris = 0; sc.add(grp); $('n').textContent = INFO[t][0]; $('d').textContent = INFO[t][1]; return;
  }
  const add = (type, x = 0, ry = 0) => { const g = buildingGeometry(kd, type, age), m = new THREE.Mesh(g, mat); m.userData.own = true; { const q = big(type) ? 1.02 : 1.45; m.scale.set(q, q * 1.15, q); } if (big(type) && g.userData.roof && !window.__noroof) { const rf = new THREE.Mesh(g.userData.roof, mat); rf.castShadow = true; m.add(rf); } m.position.set(x, 0, 0); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; grp.add(m); return g.attributes.position.count / 3; };
  window.__tris = add(t);
  if (t === 'kubu') { add('kubuarm'); add('kubuarm', 0, Math.PI); add('kubu', S3); add('kubuarm', S3, Math.PI); add('kubu', -S3); add('kubuarm', -S3); }
  sc.add(grp); $('n').textContent = INFO[t][0]; $('d').textContent = INFO[t][1]; document.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === age));
}
const tall = { wonder: 0.85, menara: 0.95, istana: 0.5 }, far = { wonder: 2.3, menara: 1.4, kubu: 1.25, pelabuhan: 1.2, jeti: 1.2, istana: 2.05 };
let t0 = performance.now();
function frame() {
  const now = performance.now(), dt = Math.min(0.1, (now - t0) / 1000); t0 = now;
  for (const w of walkers) { const v = 0.62, R = 1.25; w.a += v * dt / R; if (w.G) stride(w, v * dt / w.s, dt, w.G); const A = w.list.array; A[0] = w.wp || 0; A[1] = w.wu || 0.6; A[2] = w.wa || 0; A[3] = w.wd || 0; w.list.needsUpdate = true; for (const m of w.m) { m.position.set(Math.sin(w.a) * R, w.fly ? 0.15 : 0, Math.cos(w.a) * R); m.rotation.y = w.a + Math.PI / 2; } }
  const w = innerWidth, h = innerHeight; if (cam.aspect !== w / h || r.domElement.clientWidth !== r._w) { r._w = r.domElement.clientWidth; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const t = MELAKA_TYPES[i], d = dist * (walkers.length ? 1.45 : far[t] || 1) * (w < h ? h / w * 0.95 : 1), ty = tall[t] || 0.32, tx = t === 'pelabuhan' || t === 'jeti' ? 0.35 : 0;
  cam.position.set(tx + Math.sin(yaw) * Math.cos(pitch) * d, ty + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(tx, ty, 0); if (spin) yaw += 0.004; r.render(sc, cam); requestAnimationFrame(frame);
}
window.__show = (t, a = 0, y = 0.45, k = kd, d = 3.6, m = false) => { kd = k; dist = d; march = m; i = MELAKA_TYPES.indexOf(t); age = a; yaw = y; spin = false; show(); };
const go = d => { i = (i + d + MELAKA_TYPES.length) % MELAKA_TYPES.length; show(); };
$('next').onclick = () => go(1); $('prev').onclick = () => go(-1); document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { age = +b.dataset.a; show(); });
$('kb').onclick = () => { const L = Object.keys(KS); kd = L[(L.indexOf(kd) + 1) % L.length]; show(); }; $('mv').onclick = () => { march = !march; show(); };
let last = null, pin = 0; const pts = new Map(), c = $('c'), clampD = v => Math.min(7, Math.max(1.6, v));
c.onpointerdown = e => { pts.set(e.pointerId, e); last = [e.clientX, e.clientY]; spin = false; pin = 0; c.setPointerCapture(e.pointerId); };
c.onpointermove = e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pin) dist = clampD(dist * pin / d); pin = d; return; } yaw -= (e.clientX - last[0]) * 0.008; pitch = Math.min(1.3, Math.max(0.12, pitch + (e.clientY - last[1]) * 0.006)); last = [e.clientX, e.clientY]; };
c.onpointerup = c.onpointercancel = e => { pts.delete(e.pointerId); pin = 0; const p = [...pts.values()][0]; if (p) last = [p.clientX, p.clientY]; };
c.onwheel = e => { dist = clampD(dist * (e.deltaY > 0 ? 1.1 : 0.9)); };
show(); frame();
