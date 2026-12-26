// Small pictures of buildings and soldiers for the menus, made from the real 3D models.
import * as THREE from 'three';
import { buildingGeometry, unitGeometry } from './models.js';
import { worker } from './units.js';
import { walkMaterial, clock } from './walk.js';

const S = 168, done = new Map(); let r = null, scene, cam, matV, matT;
function setup() {
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setSize(S, S, false); r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor(0, 0);
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 0.05, 50); scene.add(new THREE.HemisphereLight(0xfff6e6, 0x9a8a68, 1.7));
  const sun = new THREE.DirectionalLight(0xffefd0, 2.1); sun.position.set(-4, 7, 5); scene.add(sun);
  matV = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }); matT = matV.clone();
}
// cut away the empty border, so a soldier fills the picture
let flat = null;
function tight(src) {
  if (!flat) flat = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); const c = flat.canvas; c.width = c.height = S; flat.drawImage(src, 0, 0, S, S); const D = flat.getImageData(0, 0, S, S).data; let x0 = S, y0 = S, x1 = 0, y1 = 0; for (let i = 3, p = 0; i < D.length; i += 4, p++) if (D[i] > 24) { const x = p % S, y = p / S | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 <= x0) return src.toDataURL();
  const w = Math.max(x1 - x0, y1 - y0) + 5, k = document.createElement('canvas'); k.width = k.height = 128; k.getContext('2d').drawImage(src, (x0 + x1 - w) / 2, (y0 + y1 - w) / 2, w, w, 0, 0, 128, 128); return k.toDataURL();
}
// picture address, or '' when it cannot be made
export function pic(kingdom, type, age, color, unit = false) {
  const key = [kingdom, type, age, unit ? color : ''].join(); if (done.has(key)) return done.get(key); let url = '';
  try {
    if (!r) setup(); const g = new THREE.Group(), own = [];
    if (unit) { const m = type === 'rakyat' ? worker(kingdom, age) : unitGeometry(kingdom, type, age); matT.color.set(color); g.add(new THREE.Mesh(m.tint, matT), new THREE.Mesh(m.fixed, matV)); }
    else { const geo = buildingGeometry(kingdom, type === 'kubu' ? 'kubuarm' : type, age); own.push(geo); g.add(new THREE.Mesh(geo, matV)); }
    const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), dir = new THREE.Vector3(unit ? 0.75 : 0.62, unit ? 0.42 : 0.6, 1).normalize();
    // move the camera so that all corners just fit
    const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize(), up = new THREE.Vector3().crossVectors(dir, side), t = Math.tan(13 * Math.PI / 180) * 0.97; let d = 0.1;
    for (let i = 0; i < 8; i++) { const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c); d = Math.max(d, p.dot(dir) + Math.max(Math.abs(p.dot(side)), Math.abs(p.dot(up))) / t); }
    cam.position.copy(c).addScaledVector(dir, d * 0.93); cam.lookAt(c); scene.add(g); r.render(scene, cam); url = unit ? tight(r.domElement) : r.domElement.toDataURL(); scene.remove(g); for (const x of own) x.dispose();
  } catch (e) { console.warn('no picture', type, e); }
  done.set(key, url); return url;
}

// ---------- living pictures: the real model on a dark stage under the moon, slowly turning, with sparks ----------
const MOOD = { mistik: [0xb98aff, 0x8a5aff], dragon: [0xffb04a, 0xff7a2a], golem: [0x5affc0, 0x2ac8a0], minyak: [0x8a7ac8, 0x9a6aff], galah: [0xd8f0c0, 0x7ac89a], duyung: [0x7af0ff, 0x2ab8e0] };
let sr = null, live = [], raf = 0, last = 0, gone = 0; const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function scenery(kingdom, type, age, color) {
  let tm = null;
  const s = new THREE.Scene(), [spark, rim] = MOOD[type], own = [], add = (g, m) => { own.push(g, m); const o = new THREE.Mesh(g, m); s.add(o); return o; }, lam = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, ...o });
  s.add(new THREE.HemisphereLight(0xb8c4ff, 0x4a3a5a, 1.25)); for (const [c, i, x, y, z] of [[0xffe2b4, 2.5, -3, 5, 5], [rim, 3.2, 4, 3, -4], [0x7aa0ff, 1.6, -5, 4, -3]]) { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); s.add(l); }
  const g = new THREE.Group(); s.add(g); const put = (geo, m) => { own.push(geo, m); g.add(new THREE.Mesh(geo, m)); };
  if (type === 'mistik') put(buildingGeometry(kingdom, type, age), lam()); else { const m = unitGeometry(kingdom, type, age), t = type === 'dragon' ? walkMaterial() : lam(); tm = t; t.color.set(Array.isArray(color) ? color[0] : color); put(m.tint, t); put(m.fixed, type === 'dragon' ? walkMaterial() : lam()); }
  const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), k = 1 / Math.max(size.x * 0.9, size.y, size.z * 0.8); g.scale.setScalar(k); g.position.set(-c.x * k, -box.min.y * k, -c.z * k); const turn = new THREE.Group(); s.add(turn); turn.add(g);
  // stone hex under it with a ring of light
  const st = add(new THREE.CylinderGeometry(0.78, 0.86, 0.1, 6), new THREE.MeshLambertMaterial({ color: 0x3a3350, flatShading: true })); st.position.y = -0.051; const ring = add(new THREE.TorusGeometry(0.72, 0.011, 4, 6), new THREE.MeshBasicMaterial({ color: spark })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.004; ring.rotation.z = st.rotation.y = 0; ring.rotation.z = Math.PI / 6; 
  const n = 34, pos = new Float32Array(n * 3), sp = Array.from({ length: n }, (_, i) => [Math.random() * 6.28, 0.35 + Math.random() * 0.65, Math.random(), 0.05 + Math.random() * 0.12]), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pm = new THREE.PointsMaterial({ color: spark, size: 0.03, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }); own.push(pg, pm); const pt = new THREE.Points(pg, pm); pt.frustumCulled = false; s.add(pt);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.05, 50), many = Array.isArray(color) && color.map(c => new THREE.Color(c));
  return { s, cam, own, type, step(t) { clock.value = t % 3600; if (many) { const i = Math.floor(t / 2.2), u = Math.min(1, (t / 2.2 - i) * 5); tm.color.copy(many[i % many.length]).lerp(many[(i + 1) % many.length], u); } turn.rotation.y = (type === 'golem' ? 0.35 : type === 'dragon' ? 0.6 : 0.4) + Math.sin(t * 0.5) * 0.5; turn.position.y = 0; if (type !== 'mistik') turn.scale.set(1, 1 + Math.sin(t * 1.4) * 0.012, 1); ring.material.color.setHex(spark).multiplyScalar(0.7 + 0.3 * Math.sin(t * 2)); sp.forEach(([a, r, h, v], i) => { const y = (h + t * v) % 1; pos[i * 3] = Math.cos(a + y * 1.5) * r; pos[i * 3 + 1] = y * 1.25; pos[i * 3 + 2] = Math.sin(a + y * 1.5) * r; }); pg.attributes.position.needsUpdate = true; } };
}
// draw these canvases until they leave the page: [[canvas, kingdom, type, age, colour], ...]
export function showLive(list) {
  for (const o of live) for (const x of o.sc.own) x.dispose(); live = [];
  gone = 0; cancelAnimationFrame(raf); if (!list.length) return;
  try { if (!sr) { sr = new THREE.WebGLRenderer({ antialias: true, alpha: true }); sr.outputColorSpace = THREE.SRGBColorSpace; sr.setClearColor(0, 0); } live = list.map(([cv, k, t, a, c]) => ({ cv, x: cv.getContext('2d'), sc: scenery(k, t, a, c), first: true })); } catch (e) { console.warn('no live pictures', e); return; }
  cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
}
function tick(now) {
  live = live.filter(o => o.cv.isConnected || (o.sc.own.forEach(x => x.dispose()), false)); if (!live.length) return; raf = requestAnimationFrame(tick); if (now - last < 33) return; last = now;
  gone = live.some(o => o.cv.offsetParent) ? 0 : gone + 1; if (gone > 40) { showLive([]); return; } // page closed: free the phone
  for (const o of live) {
    const b = o.cv.getBoundingClientRect(); if (!b.width || b.bottom < 0 || b.top > innerHeight || calm && !o.first && o.w === b.width) continue; o.first = false; o.w = b.width;
    const q = Math.min(2, devicePixelRatio || 1), W = Math.round(b.width * q), H = Math.round(b.height * q); if (o.cv.width !== W || o.cv.height !== H) { o.cv.width = W; o.cv.height = H; }
    const v = sr.getSize(new THREE.Vector2()); if (v.x !== W || v.y !== H) sr.setSize(W, H, false);
    const cam = o.sc.cam; cam.aspect = W / H; const d = Math.max(1.22, 1.62 / cam.aspect) / (2 * Math.tan(13 * Math.PI / 180)); cam.position.set(0, 0.56 + d * 0.27, d * 0.96); cam.lookAt(0, 0.5, 0); cam.updateProjectionMatrix();
    o.sc.step(calm ? 1 : now / 1000); sr.render(o.sc.s, cam); o.x.clearRect(0, 0, W, H); o.x.drawImage(sr.domElement, 0, 0);
  }
}
