// Turn every building around, in every age. Also used to take the design pictures.
import * as THREE from 'three';
import { MELAKA_TYPES as BUILD } from './melaka.js';
import { buildingGeometry } from './models.js';
import { unitModel, traffic } from './units.js';
import { groundMaterial } from './ground.js';
const MELAKA_TYPES = [...BUILD, 'army', 'street'];
const INFO = {
  army: ['Tentera', 'The army: villager, foot soldiers, rider, siege, scout, hero and the giant.'], street: ['Jalan', 'What drives on the road in this age.'],
  istana: ['Istana', 'Palace. Three stacked roofs and porch gables along the front.'], rumah: ['Rumah', 'House. The painted stair Melaka houses are known for.'], sawah: ['Sawah', 'Rice terraces with a water wheel and a buffalo.'], jeti: ['Jeti Nelayan', 'Fishing pier with a big lift net.'],
  kayu: ['Kem Kayu', 'Lumber camp. Giant saw and a log hoist.'], emas: ['Lombong Emas', 'Gold mine. Ore washes down the long sluice.'], besi: ['Lombong Besi', 'Iron mine with a glowing clay furnace.'],
  pasar: ['Pasar', 'Market around a royal umbrella.'], kota: ['Kota', 'New town inside a six-sided palisade.'], balai: ['Balai Ilmu', 'Hall of learning with a bronze star sphere.'], berek: ['Berek', 'Barracks with shields, dummies and a war drum.'],
  panah: ['Rumah Panah', 'Archery range. Giant bow and three targets.'], kandang: ['Kandang', 'Stable with horses in the stalls and paddock.'], pandai: ['Pandai Besi', 'Blacksmith. A giant keris stands outside.'], pelabuhan: ['Pelabuhan', 'Dock with a crane and a ship being built.'],
  menara: ['Menara', 'Watchtower with a gong.'], pintu: ['Pintu Kota', 'Town gate between two log towers.'], kubu: ['Kubu', 'Palisade. Walls join up by themselves.'], wonder: ['Istana Besar', 'The wonder. A gilded tower room above the palace.'],
};
const q = new URLSearchParams(location.search), $ = i => document.getElementById(i), S3 = Math.sqrt(3);
let i = Math.max(0, MELAKA_TYPES.indexOf(q.get('b'))), age = +(q.get('age') || 0), yaw = 0.45, pitch = 0.5, dist = 3.6, spin = !q.has('still');
if (q.has('bare')) document.body.classList.add('bare');
const r = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0xa9cfe0); const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
sc.add(new THREE.HemisphereLight(0xfff6e6, 0x9a8a68, 1.75));
const sun = new THREE.DirectionalLight(0xffefd0, 2.2); sun.position.set(-4, 6, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 1, far: 16 }); sun.shadow.normalBias = 0.012; sun.shadow.bias = -0.0008; sc.add(sun);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
const hexG = new THREE.CylinderGeometry(0.98, 0.98, 0.5, 6), land = groundMaterial(), sea = new THREE.MeshLambertMaterial({ color: 0x4d9db8, flatShading: true });
let grp = null;
function show() {
  if (grp) { sc.remove(grp); grp.traverse(o => o.userData.own && o.geometry.dispose()); }
  grp = new THREE.Group(); const t = MELAKA_TYPES[i], coast = t === 'jeti' || t === 'pelabuhan';
  for (const [x, z] of [[0, 0], [S3, 0], [-S3, 0], [S3 / 2, 1.5], [-S3 / 2, 1.5], [S3 / 2, -1.5], [-S3 / 2, -1.5]]) { const w = coast && x > 0, m = new THREE.Mesh(hexG, w ? sea : land); m.position.set(x, w ? -0.37 : -0.25, z); m.receiveShadow = true; grp.add(m); }
  land.color.set(0x8fb950);
  if (t === 'army' || t === 'street') {
    const kk = q.get('k') || 'melaka', gold = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, color: { melaka: 0xf2c230, ayutthaya: 0xc23a3a, japan: 0x3a5fc8 }[kk] });
    const L = t === 'army' ? ['rakyat', 'sword', 'spear', 'archer', 'cavalry', 'siege', 'scout', 'hero', ...(age === 3 ? ['mecha'] : [])] : [['oxcart'], ['oxcart', 'carriage'], ['loco', 'coal', 'wagon', 'car'], ['maglevhead', 'maglev', 'flycar', 'flybus']][age]; const nn = L.length, top = Math.ceil(nn / 2);
    L.forEach((u, j) => { const g = t === 'army' ? unitModel(kk, u, age) : traffic(u), back = t === 'army' && j >= top, x = t === 'army' ? ((back ? j - top : j) - ((back ? nn - top : top) - 1) / 2) * 0.62 : (j - (nn - 1) / 2) * 0.55, z = t === 'army' ? (back ? -0.42 : 0.4) : 0; for (const [ge, mt] of [[g.tint, gold], [g.fixed, mat]]) { const m = new THREE.Mesh(ge, mt); m.scale.setScalar(t === 'army' ? (u === 'mecha' ? 1.6 : 1.75) : 2); m.position.set(x, 0, z); m.rotation.y = t === 'army' ? 0.25 : 0.9; m.castShadow = m.receiveShadow = true; grp.add(m); } });
    window.__tris = 0; sc.add(grp); $('n').textContent = INFO[t][0]; $('d').textContent = INFO[t][1]; document.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === age)); return;
  }
  const add = (type, x = 0, ry = 0) => { const g = buildingGeometry(q.get('k') || 'melaka', type, age), m = new THREE.Mesh(g, mat); m.userData.own = true; m.scale.set(1.45, 1.45 * 1.15, 1.45); m.position.set(x, 0, 0); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; grp.add(m); return g.attributes.position.count / 3; };
  window.__tris = add(t);
  if (t === 'kubu') { add('kubuarm'); add('kubuarm', 0, Math.PI); add('kubu', S3); add('kubuarm', S3, Math.PI); add('kubu', -S3); add('kubuarm', -S3); }
  sc.add(grp); $('n').textContent = INFO[t][0]; $('d').textContent = INFO[t][1]; document.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === age));
}
const tall = { wonder: 0.85, menara: 0.95, istana: 0.5 }, far = { wonder: 1.6, menara: 1.4, kubu: 1.25, pelabuhan: 1.2, jeti: 1.2, istana: 1.08 };
function frame() {
  const w = innerWidth, h = innerHeight; if (cam.aspect !== w / h || r.domElement.clientWidth !== r._w) { r._w = r.domElement.clientWidth; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const t = MELAKA_TYPES[i], d = dist * (far[t] || 1) * (w < h ? h / w * 0.95 : 1), ty = tall[t] || 0.32, tx = t === 'pelabuhan' || t === 'jeti' ? 0.35 : 0;
  cam.position.set(tx + Math.sin(yaw) * Math.cos(pitch) * d, ty + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(tx, ty, 0); if (spin) yaw += 0.004; r.render(sc, cam); requestAnimationFrame(frame);
}
window.__show = (t, a = 0, y = 0.45) => { i = MELAKA_TYPES.indexOf(t); age = a; yaw = y; spin = false; show(); };
const go = d => { i = (i + d + MELAKA_TYPES.length) % MELAKA_TYPES.length; show(); };
$('next').onclick = () => go(1); $('prev').onclick = () => go(-1); document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { age = +b.dataset.a; show(); });
let last = null, pin = 0; const pts = new Map(), c = $('c'), clampD = v => Math.min(7, Math.max(1.6, v));
c.onpointerdown = e => { pts.set(e.pointerId, e); last = [e.clientX, e.clientY]; spin = false; pin = 0; c.setPointerCapture(e.pointerId); };
c.onpointermove = e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pin) dist = clampD(dist * pin / d); pin = d; return; } yaw -= (e.clientX - last[0]) * 0.008; pitch = Math.min(1.3, Math.max(0.12, pitch + (e.clientY - last[1]) * 0.006)); last = [e.clientX, e.clientY]; };
c.onpointerup = c.onpointercancel = e => { pts.delete(e.pointerId); pin = 0; const p = [...pts.values()][0]; if (p) last = [p.clientX, p.clientY]; };
c.onwheel = e => { dist = clampD(dist * (e.deltaY > 0 ? 1.1 : 0.9)); };
show(); frame();
