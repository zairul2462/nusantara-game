// three.js view of the match: terrain, fog, borders, buildings, squads, labels, effects.
import { Edges } from './edges.js';
import * as THREE from 'three';
import { buildingGeometry, unitGeometry, decoGeometry } from './models.js';
import { makes, crewMax, RESEARCH_IDS, MIX, MIX_ICON, BUILDINGS, UNITS, AGE_PROD_MULT, boatCap, extraOf, unitStats, MAGIC, LAIRS, isLair, reachOf, BOSSES, BOSS_IDS, isBoss, nightAt, isDark, sightOf } from './data.js';
import { leadModel, homeModel, trophyModel, traderModel, relicModel } from './bosses.js';
import { Life } from './life.js';
import { March } from './march.js';
import { Kit } from './kit.js';
import { climb, BIG } from './hex.js';
import { Effects } from './effects.js';
import { walkMaterial, walkMesh, moveList, gaitOf, stride, clock } from './walk.js';
import { groundMaterial, waterMaterial } from './ground.js';
import { BIOME, layPlaces, seaSteps, bedColor, tintTexture, shoreTexture, beachMesh, scatter, placeModel, hasModel, swayMaterial, sways } from './biomes.js';

const TOP = { plains: 0x8fb950, forest: 0x6a9a42, jungle: 0x5a913f, hills: 0xa8a070, mountain: 0x8c8a80, shallow: 0x6fb7c8, sea: 0x2f6f98 };
const TOWN = [0xc8a96a, 0xc4b084, 0x9c9686, 0xc9ccc0].map(c => new THREE.Color(c));
const _w = [0, 0, 0], v3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0), xAxis = new THREE.Vector3(1, 0, 0), q5 = new THREE.Quaternion(), c3 = new THREE.Color();

const BLD_ICON = { istana: '👑', rumah: '🏠', sawah: '🌾', jeti: '🐟', kayu: '🪓', emas: '🪙', besi: '⛏', pasar: '💰', kota: '🏰', pos: '🚩', balai: '📜', berek: '⚔', panah: '🏹', kandang: '🐎', pandai: '💣', pelabuhan: '⚓', menara: '👁', wonder: '⭐', pintu: '🚪', tiang: '🧿', mistik: '🔮' }; for (const k in LAIRS) BLD_ICON[k] = LAIRS[k].icon;
const SOFT = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, premultipliedAlpha: true }; // light on light gets warmer, never white
const LIT = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, premultipliedAlpha: true }; // lights up what is there, so the ground keeps its own colours
const RES_ICON = { gold: '🪙', food: '🌾', wood: '🪵', iron: '⛏', folk: '🧍', health: '❤', horse: '🐎' };
const MOONSKY = new THREE.Color(0x3a5488), def0 = isLair, SKY = [new THREE.Color(0xa9cfe0), new THREE.Color(0x141f3a)], SUN = [new THREE.Color(0xffefd0), new THREE.Color(0x8fb0ff)], AIR = [new THREE.Color(0xfff6e6), new THREE.Color(0x7f9ad8)];
const TALL = { b_garuda: 1.72, b_laut: 1.45, b_ogre: 1.62, dragon: 1.12, golem: 0.86, ogre: 0.72, ponti: 0.62, galah: 1.28, minyak: 0.48, duyung: 0.48 };
const HUGE = { dragon: [0.54, 0.5], golem: [0.58, 0.46], ponti: [0.23, 0.25], minyak: [0.23, 0.25], galah: [0.46, 0.38] }; // room one of them needs on a tile
const CREATURE = { b_garuda: 2.95, b_laut: 2.7, b_ogre: 2.7, dragon: 1.35, golem: 1.4, ogre: 1.5, ponti: 1.3, tiger: 1.05, minyak: 1.3, galah: 1.25, duyung: 1.4 };
export class Renderer {
  constructor(canvas, map, meta) {
    this.canvas = canvas; this.map = map; this.meta = meta; // meta: {players:[{id,kingdom,color,team}], me}
    const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    this.r = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xa9cfe0);
    this.scene.fog = new THREE.Fog(0xa9cfe0, 30, 70);
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.5, 200);
    this.target = new THREE.Vector3(); this.dist = 11; this.pitch = 0.8; this.yaw = 0; this.yawGoal = null; this.BS = 1.02; this.US = 0.88; this.place = new Map();
    this.hemi = new THREE.HemisphereLight(0xfff6e6, 0x9a8a68, 1.5); this.scene.add(this.hemi); this.nightOn = false; this.dark = 0; this.shake = 0; this.reveal = new Map(); this.acts = []; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sun = this.sun = new THREE.DirectionalLight(0xffefd0, 1.9); sun.position.set(-8, 12, 6.8); this.scene.add(sun); this.scene.add(sun.target);
    // real shadows; switched off by itself on a slow phone (see frame)
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = mobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; sun.castShadow = true; const sm = mobile ? 1024 : 2048; sun.shadow.mapSize.set(sm, sm); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0008; this.slow = 0;
    this.matV = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    this.matWV = walkMaterial(); this.matWT = walkMaterial();
    this.matT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }); // instance colour multiplies
    this.time = 0; this.snap = null; this.sqState = new Map(); this.fx = [];
    this.selected = new Set(); this.selBuilding = 0; this.buildHL = null;
    this.visible = new Uint8Array(map.n); this.explored = new Uint8Array(map.n);
    this.owner = new Int16Array(map.n).fill(-1);
    this.pcol = meta.players.map(p => new THREE.Color(p.color));
    this.allies = new Set(meta.players.filter(p => p.team === meta.players[meta.me].team).map(p => p.id));
    if (meta.spectate) meta.players.forEach(p => this.allies.add(p.id));
    this.buildTerrain();
    this.bGroups = new Map(); this.uGroups = new Map();
    this.flagPole = this.inst(decoGeometry('flag'), this.matV, 400); this.flagCloth = this.inst(decoGeometry('cloth'), this.matT, 400);
    this.makeWorld(); this.makeMarkers(); this.life = new Life(this); this.march = new March(this);
    this.overlay = document.getElementById('labels'); this.octx = this.overlay.getContext('2d');
    this.resize(); window.addEventListener('resize', () => this.resize());
  }
  inst(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(m); return m; }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.overlay.width = w * dpr; this.overlay.height = h * dpr; this.overlay.style.width = w + 'px'; this.overlay.style.height = h + 'px';
    this.octx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------- terrain ----------
  buildTerrain() {
    const m = this.map; const n = m.n;
    const tile = new THREE.CylinderGeometry(0.995, 1.015, 1, 6); tile.translate(0, -0.5, 0);
    this.clock = { value: 0 }; this.tint = tintTexture(m); this.landMat = o => groundMaterial({ tint: this.tint, grid: new THREE.Vector2(m.W, m.H), time: this.clock }); this.sea = seaSteps(m); this.cut = new Set();
    this.tiles = new THREE.InstancedMesh(tile, this.landMat(), n); this.tiles.frustumCulled = false;
    this.baseCol = []; let seedv = 7;
    const rnd = () => { seedv = (seedv * 16807) % 2147483647; return seedv / 2147483647; };
    for (let i = 0; i < n; i++) {
      const [x, z] = m.world(i); const top = m.climbs.has(i) && m.height[m.climbs.get(i)] < 0 ? m.height[m.climbs.get(i)] - 0.04 : m.height[i];
      m4.compose(v3.set(x, top, z), q4.identity(), s3.set(1, top + 0.8, 1)); this.tiles.setMatrixAt(i, m4);
      const c = new THREE.Color(m.isWater(i) ? bedColor(m.terrain[i], this.sea[i]) : TOP[m.terrain[i]]); c.offsetHSL(0, 0, (rnd() - 0.5) * 0.05);
      if (!m.isWater(i) && m.coastal(i) && m.terrain[i] === 'plains') c.lerp(new THREE.Color(0xd8c890), 0.35); if (m.arena.has(i)) c.set(m.height[i] > 0 ? 0xa89c7e : 0x5a4838);
      this.baseCol.push(c); this.tiles.setColorAt(i, c);
    }
    this.tiles.receiveShadow = true; this.scene.add(this.tiles);
    // water surface
    const [wx, wz] = m.world(m.n - 1);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(wx + 30, wz + 30), this.waterMat = waterMaterial(shoreTexture(m, this.sea), this.clock)); this.scene.add(beachMesh(m, this.sea, this.landMat()));
    water.rotation.x = -Math.PI / 2; water.position.set(wx / 2, -0.12, wz / 2); this.scene.add(water);
    { const g = new THREE.PlaneGeometry(wx + 120, wz + 120); g.rotateX(-Math.PI / 2); const bed = new THREE.Mesh(g, this.landMat()); bed.position.set(wx / 2, -0.455, wz / 2); this.bed = bed; bed.receiveShadow = true; this.scene.add(bed); } // the sea floor goes on past the edge of the map
    // thin hex grid
    const pts = [];
    for (let i = 0; i < n; i++) {
      if (m.isWater(i)) continue;
      const [x, z] = m.world(i); const y = m.height[i] + 0.006;
      for (let k = 0; k < 6; k++) {
        const a1 = Math.PI / 6 + k * Math.PI / 3, a2 = a1 + Math.PI / 3;
        pts.push(x + Math.cos(a1), y, z + Math.sin(a1), x + Math.cos(a2), y, z + Math.sin(a2));
      }
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a3a14, transparent: true, opacity: 0.13 })));
    this.makeSeaGrid(); this.makeEdge();
    this.makeRamps(); this.edges = new Edges(m, this.scene);
    // fog clouds
    this.makeClouds(n);
    // camera start
    const [x0, z0] = m.world(0); const [x1, z1] = m.world(n - 1); this.bounds = [x0, z0, x1, z1];
  }
  // Tiles on the water, so everybody sees where a ship can go
  makeSeaGrid() {
    const m = this.map, P = []; for (let i = 0; i < m.n; i++) if (m.isWater(i) && !m.block.has(i)) { const [x, z] = m.world(i); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, b = a + Math.PI / 3; P.push(x + Math.cos(a), 0, z + Math.sin(a), x + Math.cos(b), 0, z + Math.sin(b)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.seaGrid = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.2, depthWrite: false })); this.seaGrid.position.y = -0.105; this.seaGrid.renderOrder = 1; this.scene.add(this.seaGrid);
  }
  // Where the map ends: a bright line around it and dark water behind it
  makeEdge() {
    const m = this.map, [wx, wz] = m.world(m.n - 1), W = m.W, H = m.H, P = [], C = [], L = [], S3 = Math.sqrt(3), at = (c, r) => [S3 * (c + (r & 1) * 0.5), r * 1.5], R = 12, dark = [0.02, 0.055, 0.11];
    const tri = (a, b, c, al) => { for (const q of [a, b, c]) { P.push(q[0], 0, q[1]); C.push(...dark, al); } };
    for (let r = -R; r < H + R; r++) for (let c = -R; c < W + R; c++) { const out = Math.max(-c, c - W + 1, -r, r - H + 1); if (out <= 0) continue; const [x, z] = at(c, r), al = [0.5, 0.72, 0.86][Math.min(2, out - 1)], v = k => { const a = Math.PI / 6 + k * Math.PI / 3; return [x + Math.cos(a), z + Math.sin(a)]; }; for (let k = 0; k < 6; k++) tri([x, z], v(k + 1), v(k), al); }
    const x0 = -R * S3 - 0.3, x1 = (W + R - 1) * S3 + 0.3, z0 = -R * 1.5 - 0.3, z1 = (H + R - 1) * 1.5 + 0.3, F = 60, box = (a, b, c, d) => { tri([a, b], [a, d], [c, d], 0.86); tri([a, b], [c, d], [c, b], 0.86); }; box(x0 - F, z0 - F, x1 + F, z0); box(x0 - F, z1, x1 + F, z1 + F); box(x0 - F, z0, x0, z1); box(x1, z0, x1 + F, z1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); o.position.y = -0.1; o.renderOrder = 1; o.frustumCulled = false; this.scene.add(o);
    // the line: a thin band on every outer side of the map
    const key = (x, z) => Math.round(x * 20) + ',' + Math.round(z * 20), inside = new Set(); for (let i = 0; i < m.n; i++) inside.add(key(...m.world(i)));
    for (let i = 0; i < m.n; i++) { const c = m.col(i), r = m.row(i); if (c && r && c < W - 1 && r < H - 1) continue; const [x, z] = m.world(i), y = Math.max(m.height[i], -0.1) + 0.02; for (let k = 0; k < 6; k++) { const n = (k + 0.5) * Math.PI / 3 + Math.PI / 6; if (inside.has(key(x + Math.cos(n) * S3, z + Math.sin(n) * S3))) continue; const a = Math.PI / 6 + k * Math.PI / 3, b = a + Math.PI / 3, q = (t, s) => [x + Math.cos(t) * s, y, z + Math.sin(t) * s]; L.push(...q(a, 1), ...q(b, 1), ...q(b, 0.93), ...q(a, 1), ...q(b, 0.93), ...q(a, 0.93)); } }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); const l = new THREE.Mesh(e, new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); l.renderOrder = 2; l.frustumCulled = false; this.scene.add(l);
  }
  // Red outline on the tiles that are under attack now. hot: Map tile -> 0..1 (how fresh it is), kept by game.js
  drawHot() {
    if (!this.hotMesh) { const g = new THREE.RingGeometry(0.84, 0.99, 6, 1, Math.PI / 6); g.rotateX(-Math.PI / 2); this.hotMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 90); this.hotMesh.frustumCulled = false; this.hotMesh.renderOrder = 3; this.hotMesh.count = 0; this.scene.add(this.hotMesh); }
    // palace and wonder: one red line around all four tiles
    if (!this.hotBig) { const q = [], T = [[0, 1.5], [-0.866, 0], [0.866, 0], [0, -1.5]]; for (const [x, z] of T) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, nx = x + Math.cos(a) * 1.732, nz = z + Math.sin(a) * 1.732; if (T.some(o => Math.hypot(o[0] - nx, o[1] - nz) < 0.1)) continue; const P = (r, d) => [x + Math.cos(a + d * Math.PI / 6) * r, 0, z + Math.sin(a + d * Math.PI / 6) * r], A = P(0.9, -1), B = P(1.02, -1), C = P(1.02, 1), D = P(0.9, 1); q.push(...A, ...B, ...C, ...A, ...C, ...D); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); this.hotBig = new THREE.InstancedMesh(g, this.hotMesh.material, 24); this.hotBig.frustumCulled = false; this.hotBig.renderOrder = 3; this.scene.add(this.hotBig); }
    const big = new Set(); let bn = 0; if (this.hot && this.hot.size) for (const b of this.snap.b) { if (!BIG.has(b[1])) continue; const F = this.map.foot(b[1], b[3]); if (!F.some(h => this.hot.has(h))) continue; F.forEach(h => big.add(h)); const [x, z] = this.map.mid(b[1], b[3]); if (bn < 24) this.hotBig.setMatrixAt(bn++, m4.makeTranslation(x, this.map.height[b[3]] + 0.05, z)); } this.hotBig.count = bn; this.hotBig.visible = bn > 0; if (bn) this.hotBig.instanceMatrix.needsUpdate = true;
    let n = 0; if (this.hot) for (const [h, f] of this.hot) { if (n >= 90) break; if (big.has(h)) continue; const [x, z] = this.map.world(h), s = 0.6 + 0.4 * Math.min(1, f * 3); m4.makeScale(s, 1, s).setPosition(x, Math.max(this.map.height[h], -0.1) + 0.045, z); this.hotMesh.setMatrixAt(n++, m4); }
    this.hotMesh.count = n; this.hotMesh.visible = n > 0; if (n || bn) { this.hotMesh.instanceMatrix.needsUpdate = true; this.hotMesh.material.opacity = 0.62 + 0.36 * Math.sin(this.time * 7); }
  }
  // Trees, stones and the things of every place. Called with the first snapshot, when the wild places are known.
  makeDeco() {
    const m = this.map, n = m.n, lairs = this.snap.b.filter(b => isLair(b[1])).map(b => [b[1], b[3]]), PL = layPlaces(m, lairs); PL.lair = new Set(lairs.map(q => q[1])); this.kind = new Uint8Array(n); let seedv = 77; const rnd = () => { seedv = (seedv * 16807) % 2147483647; return seedv / 2147483647; }, bc = new THREE.Color();
    for (let i = 0; i < n; i++) { const p = PL.at[i]; if (p === 'l_duyung' && m.isWater(i)) this.baseCol[i].lerp(bc.set(0xa8f4e4), 0.6); if (!p || m.isWater(i)) continue; const B = BIOME[p]; this.kind[i] = B.ground; bc.set(B.col); if (m.terrain[i] === 'forest' || m.terrain[i] === 'jungle') bc.multiplyScalar(0.86); if (!m.arena.has(i)) this.baseCol[i].lerp(bc, m.terrain[i] === 'hills' ? 0.6 : 0.92); }
    const kinds = this.kinds = { tree: [], palm: [], rock: [], gold: [], iron: [], peak: [], grass: [] };
    this.decoOfHex = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) {
      const t = m.terrain[i]; const [x, z] = m.world(i); const y = m.height[i];
      const put = (k, dx, dz, s, ry) => { this.decoOfHex[i].push([k, kinds[k].length]); kinds[k].push([x + dx, y, z + dz, s, ry]); };
      if (m.sloped(i)) continue;
      const own = PL.at[i]; if (t === 'forest' && !own) for (let k = 0; k < 7; k++) put('tree', (rnd() - 0.5) * 1.35, (rnd() - 0.5) * 1.35, 0.85 + rnd() * 0.5, rnd() * 6);
      if (t === 'jungle' && !own) for (let k = 0; k < 7; k++) put(rnd() < 0.7 ? 'palm' : 'tree', (rnd() - 0.5) * 1.35, (rnd() - 0.5) * 1.35, 0.85 + rnd() * 0.4, rnd() * 6);
      if (t === 'hills') { const dk = m.deposit[i] || 'rock'; put(dk, -0.25, 0.1, 2.6, rnd() * 6); put('rock', 0.35, -0.25, 1.6, rnd() * 6); }
      if (t === 'mountain' && i !== m.sites.garuda && i !== m.sites.ogre) put('peak', 0, 0, 1.3, rnd() * 6);
      if (t === 'plains' && !own && rnd() < 0.35) put('grass', (rnd() - 0.5), (rnd() - 0.5), 1.2, rnd() * 6);
    }
    scatter(m, PL, this.sea, (k, i, dx, dy, dz, s, ry) => { const [x, z] = m.world(i), L = kinds[k] || (kinds[k] = []); this.decoOfHex[i].push([k, L.length]); L.push([x + dx, m.height[i] + dy, z + dz, s, ry]); });
    this.deco = {}; const sway = swayMaterial(this.clock), flat = new Set(['grass', 'shell', 'seagrass', 'kelp', 'coral', 'lily', 'flowers', 'tallgrass', 'coins', 'slab']), of = {}; this.decoOfHex.forEach((L, i) => { for (const [k, j] of L) (of[k] = of[k] || [])[j] = i; });
    for (const k in kinds) {
      const list = kinds[k]; if (!list.length) continue; const im = new THREE.InstancedMesh(hasModel(k) ? placeModel(k) : decoGeometry(k), sways(k) ? sway : this.matV, list.length); im.frustumCulled = false;
      const M = new Float32Array(list.length * 16); list.forEach(([x, y, z, s, ry], j) => { q4.setFromAxisAngle(yAxis, ry); m4.compose(v3.set(x, y, z), q4, s3.set(s, s, s)); m4.toArray(M, j * 16); });
      im.count = 0; im.castShadow = !flat.has(k); this.scene.add(im); this.deco[k] = { im, list, M, of: of[k], hidden: new Set() };
    }
    { const P = []; for (let i = 0; i < n && P.length < 4; i++) { const j = (i * 7919 + 13) % n; if (m.terrain[j] === 'sea' && this.sea[j] >= 3 && this.sea[j] < 7 && P.every(q => m.dist(q, j) > 7)) P.push(j); } this.pods = P; this.dolphins = this.inst(placeModel('dolphin'), this.matV, 12); } // dolphins play in open water
    this.packKey = '';
  }
  // Only things near the camera, on land you know, are sent to the graphics card
  packDeco(force) {
    if (!this.deco) return; const R = this.dist * 1.3 + 4, tx = this.target.x, tz = this.target.z, key = Math.round(tx / 1.5) + ',' + Math.round(tz / 1.5) + ',' + Math.round(this.dist / 2) + ',' + this.exN; if (key === this.packKey && !force) return; this.packKey = key; const all = this.meta.spectate;
    for (const k in this.deco) { const d = this.deco[k], A = d.im.instanceMatrix.array; let n = 0; for (let j = 0; j < d.list.length; j++) { const q = d.list[j]; if (Math.abs(q[0] - tx) > R || Math.abs(q[2] - tz) > R || d.hidden.has(j) || !all && !this.explored[d.of[j]]) continue; A.set(d.M.subarray(j * 16, j * 16 + 16), n * 16); n++; } d.im.count = n; d.im.visible = n > 0; d.im.instanceMatrix.needsUpdate = true; }
  }
  stepSea(t) {
    if (!this.pods) return; let n = 0; const m = this.map, D = this.dolphins; if (this.dist < 34) this.pods.forEach((h, p) => { if (!this.seen(h) && !this.explored[h]) return; const [x, z] = m.world(h); for (let i = 0; i < 3; i++) { const a = t * 0.42 + p * 2 + i * 0.3, r = 0.95 + i * 0.16, u = t * 1.5 + i * 1.1 + p, y = Math.sin(u) * 0.24 - 0.2; if (y < -0.3) continue; q4.setFromEuler(new THREE.Euler(-Math.cos(u) * 0.8, -a, 0, 'YXZ')); m4.compose(v3.set(x + Math.cos(a) * r, y, z + Math.sin(a) * r), q4, s3.set(1.1, 1.1, 1.1)); D.setMatrixAt(n++, m4); } }); D.count = n; D.visible = n > 0; D.instanceMatrix.needsUpdate = true;
  }
  makeClouds(n) {
    const cb = new THREE.IcosahedronGeometry(1, 0);
    const cloudGeo = (() => { const g = new THREE.BufferGeometry(); const parts = [[0, 0, 0, 0.7], [0.45, -0.05, 0.2, 0.5], [-0.4, -0.05, -0.15, 0.55], [0.1, 0.1, -0.4, 0.45]]; const arr = []; for (const [x, y, z, s] of parts) { const c = cb.clone().toNonIndexed(); c.scale(s, s * 0.55, s); c.translate(x, y, z); arr.push(c.attributes.position.array); } const tot = arr.reduce((a, b) => a + b.length, 0); const pos = new Float32Array(tot); let o = 0; for (const a of arr) { pos.set(a, o); o += a.length; } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })();
    this.clouds = new THREE.InstancedMesh(cloudGeo, new THREE.MeshLambertMaterial({ color: 0xf4f6f8, flatShading: true, transparent: true, opacity: 0.93 }), n);
    this.clouds.count = 0; this.clouds.frustumCulled = false; this.scene.add(this.clouds);
    this.borders = null;
  }
  refreshTiles() {
    const m = this.map; const c = new THREE.Color(); const sp = this.meta.spectate;
    for (let i = 0; i < m.n; i++) {
      c.copy(this.baseCol[i]);
      const o = this.owner[i]; if (o >= 0) c.lerp(this.pcol[o], 0.07); const tw = this.townTile && this.townTile.get(i); if (tw !== undefined) c.lerp(TOWN[tw], [0.45, 0.4, 0.55, 0.6][tw]);
      if (!sp && this.explored[i] && !this.visible[i]) c.multiplyScalar(0.62);
      this.tiles.setColorAt(i, c); const T = this.tint.image.data; T[i * 4] = c.r; T[i * 4 + 1] = c.g; T[i * 4 + 2] = c.b; T[i * 4 + 3] = this.kind && this.townTile && this.townTile.has(i) ? 0 : this.kind ? this.kind[i] : 0;
    }
    this.tiles.instanceColor.needsUpdate = true; this.tint.needsUpdate = true; this.exN = this.explored.reduce((a, v) => a + v, 0); this.paintRamps();
    // clouds over unexplored land/sea
    let k = 0;
    for (let i = 0; i < m.n; i++) {
      if (sp || this.explored[i]) continue;
      const [x, z] = m.world(i); const s = 1.05 + ((i * 7) % 5) * 0.05;
      q4.setFromAxisAngle(yAxis, i * 1.3); m4.compose(v3.set(x, Math.max(0.35, m.height[i] + 0.45), z), q4, s3.set(s, s, s)); this.clouds.setMatrixAt(k++, m4);
    }
    this.clouds.count = k; this.clouds.instanceMatrix.needsUpdate = true; for (const k in this.homes || {}) this.homes[k].visible = !!(sp || this.explored[m.sites[k]]);
  }
  rebuildBorders() {
    const m = this.map; if (this.borders) { this.scene.remove(this.borders); this.borders.geometry.dispose(); }
    const pos = [], col = [];
    for (let i = 0; i < m.n; i++) {
      const o = this.owner[i]; if (o < 0) continue;
      const [x, z] = m.world(i); const y = Math.max(m.height[i], -0.1) + 0.009; const c = this.pcol[o];
      for (const j of m.nb(i)) {
        if (this.owner[j] === o) continue;
        const [xn, zn] = m.world(j); const a = Math.atan2(zn - z, xn - x);
        const a1 = a - Math.PI / 6, a2 = a + Math.PI / 6;
        const p1 = [x + Math.cos(a1), z + Math.sin(a1)], p2 = [x + Math.cos(a2), z + Math.sin(a2)];
        const q1 = [x + Math.cos(a1) * 0.85, z + Math.sin(a1) * 0.85], q2 = [x + Math.cos(a2) * 0.85, z + Math.sin(a2) * 0.85];
        pos.push(p1[0], y, p1[1], p2[0], y, p2[1], q2[0], y, q2[1], p1[0], y, p1[1], q2[0], y, q2[1], q1[0], y, q1[1]);
        for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.borders = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
    this.scene.add(this.borders);
  }
  hideDecoAt(hexes) {
    const touched = new Set();
    for (const i of hexes) for (const [k, j] of this.decoOfHex[i]) { if (k === 'peak') continue; if (this.camps && this.camps.has(i)) { const q = this.deco[k].list[j], [x, z] = this.map.world(i), dx = q[0] - x, dz = q[2] - z; if (Math.hypot(dx, dz) > 0.68 && !(dz > 0.3 && Math.abs(dx) < 0.3)) continue; } this.deco[k].hidden.add(j); touched.add(k); } // a lumber camp keeps the trees around it
    if (this.walls && hexes.length) for (const b of this.walls.values()) { const e = this.edgeAt(b[3], b[10]), g = b[1] === 'pintu' ? 0.5 : 0.24; for (const i of [b[3], b[10]]) for (const [k, j] of this.decoOfHex[i]) { if (k === 'peak') continue; const q = this.deco[k].list[j], dx = q[0] - e.x, dz = q[2] - e.z; if (Math.abs(dx * -e.uz + dz * e.ux) < g && Math.abs(dx * e.ux + dz * e.uz) < 0.6) { this.deco[k].hidden.add(j); touched.add(k); } } }
    for (const [h, u] of this.cutting || []) { const L = this.decoOfHex[h]; for (let q = 0; q < L.length * u; q++) this.deco[L[q][0]].hidden.add(L[q][1]); } // trees fall one by one
    this.packDeco(true);
  }

  // Ramps: the ground itself rises softly to the hill, with a worn dirt path up the middle. Same painted ground as the tiles, so no seams.
  makeRamps() {
    const m = this.map, P = [], I = [], V = this.rampV = []; let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, NT = 20, NO = 16;
    for (const [l, L] of m.ramps) for (const h of L) {
      const [x, z] = m.world(l), [u, w] = m.world(h), dx = (u - x) / Math.sqrt(3), dz = (w - z) / Math.sqrt(3), y0 = Math.max(m.height[l], -0.2), up = m.height[h] - y0, base = P.length / 3;
      for (let a = 0; a <= NT; a++) for (let b = 0; b <= NO; b++) {
        const t = -0.34 + a / NT * 1.56, o = (b / NO - 0.5) * (1.36 - 0.5 * Math.max(0, Math.min(1, (t - 0.72) / 0.14))), px = x + dx * t - dz * o, pz = z + dz * t + dx * o, i = m.pick(px, pz), k = m.rise(t, o), wob = (rnd() - 0.5) * 0.07;
        const own = i >= 0 ? Math.max(m.height[i], -0.2) : y0, edge = a === 0 || b === 0 || b === NO || a === NT; P.push(px, edge ? own - 0.004 : Math.max(own, y0 + up * k) + 0.009, pz);
        const st = (e0, e1, v) => { const q = Math.max(0, Math.min(1, (v - e0) / (e1 - e0))); return q * q * (3 - 2 * q); };
        V.push([i < 0 ? l : i, h, i === h ? 0 : st(0.25, 1, k) * 0.9, st(0.42, 0.31, Math.abs(o + wob)) * st(-0.34, 0.05, t + wob) * st(1.2, 0.9, t + wob)]);
      }
      for (let a = 0; a < NT; a++) for (let b = 0; b < NO; b++) { const q = base + a * (NO + 1) + b; I.push(q, q + 1, q + NO + 1, q + 1, q + NO + 2, q + NO + 1); }
    }
    this.addClimbs(P, I, V);
    if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(I); g.computeVertexNormals();
    const mat = this.landMat(); mat.flatShading = false; mat.vertexColors = true; mat.defines = { RAMP: 1 }; mat.customProgramCacheKey = () => 'ramp'; const mesh = this.rampMesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; this.scene.add(mesh); this.makeRampRocks(rnd);
  }
  // the ways up to the nest and down into the pit: the whole tile is one fine piece of ground
  addClimbs(P, I, V) {
    const m = this.map, N = 16, C = [0, 1, 2, 3, 4, 5].map(k => [Math.cos(Math.PI / 6 + k * Math.PI / 3) / N, Math.sin(Math.PI / 6 + k * Math.PI / 3) / N]);
    for (const [l, to] of m.climbs) {
      const [x, z] = m.world(l), [u, w] = m.world(to), dx = (u - x) / Math.sqrt(3), dz = (w - z) / Math.sqrt(3), y0 = m.height[l], up = m.height[to] - y0, id = new Map(), key = (a, b) => a * 100 + b, low = Math.min(y0, m.height[to]) - 0.05;
      const add = (px, y, pz) => { const ax = px - x, az = pz - z, o = Math.abs(ax * dz - az * dx), t = ax * dx + az * dz, d = Math.max(0, Math.min(1, (0.25 - o) / 0.1)) * Math.max(0, Math.min(1, (t + 0.48) / 0.12)); P.push(px, y, pz); V.push([l, l, 0, d]); return P.length / 3 - 1; };
      const tri = (a, b, c) => { const s = (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]) - (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]); s > 0 ? I.push(a, c, b) : I.push(a, b, c); };
      for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) if (Math.abs(a + b) <= N) { const px = a * C[0][0] + b * C[1][0], pz = a * C[0][1] + b * C[1][1]; id.set(key(a, b), add(x + px, y0 + up * climb(px * dx + pz * dz, px * dz - pz * dx) + 0.004, z + pz)); }
      for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) { const p = id.get(key(a, b)), q = id.get(key(a + 1, b)), r = id.get(key(a, b + 1)), s = id.get(key(a - 1, b + 1)); if (p === undefined || r === undefined) continue; if (q !== undefined) tri(p, q, r); if (s !== undefined) tri(p, r, s); }
      if (up < 0) for (let k = 0; k < 6; k++) for (let i = 0; i < N; i++) { const E = j => [C[k][0] * (N - j) + C[(k + 1) % 6][0] * j, C[k][1] * (N - j) + C[(k + 1) % 6][1] * j], A = E(i), B = E(i + 1), h = q => y0 + up * climb(q[0] * dx + q[1] * dz, q[0] * dz - q[1] * dx) + 0.004; const a = add(x + A[0], h(A), z + A[1]), b = add(x + B[0], h(B), z + B[1]), c = add(x + B[0], low, z + B[1]), d = add(x + A[0], low, z + A[1]); I.push(a, b, c, a, c, d); }
    }
  }
  // boulders close both sides of every ramp, small stones at the foot
  makeRampRocks(rnd) {
    const m = this.map, M = [], Q = new THREE.Quaternion(), E = new THREE.Euler(), V = this.rockV = [], S3 = Math.sqrt(3);
    const free = (l, L, h, x, z) => L.every(q => { if (q === h) return true; const [cx, cz] = m.world(l), [u, w] = m.world(q), dx = (u - cx) / S3, dz = (w - cz) / S3, t = (x - cx) * dx + (z - cz) * dz, o = (x - cx) * dz - (z - cz) * dx; return t < 0.1 || Math.abs(o) > 0.36; });
    for (const [l, L] of m.ramps) for (const h of L) {
      const [x, z] = m.world(l), [u, w] = m.world(h), dx = (u - x) / S3, dz = (w - z) / S3, y0 = Math.max(m.height[l], -0.2), up = m.height[h] - y0;
      const put = (t, o, r, hgt) => { const px = x + dx * t - dz * o, pz = z + dz * t + dx * o; if (!free(l, L, h, px, pz)) return; E.set((rnd() - 0.5) * 0.35, rnd() * 6.28, (rnd() - 0.5) * 0.35); Q.setFromEuler(E); const hy = hgt / 2 + 0.03; M.push(new THREE.Matrix4().compose(new THREE.Vector3(px, y0 + hgt / 2 - 0.02, pz), Q, new THREE.Vector3(r * (0.9 + rnd() * 0.3), hy, r * (0.9 + rnd() * 0.3)))); V.push([l, 0.74 + rnd() * 0.42]); };
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) { const t = 0.26 + i * 0.145 + (rnd() - 0.5) * 0.05, big = rnd(); put(t, s * (0.44 + rnd() * 0.05), 0.085 + i * 0.012 + big * 0.045, up * m.rise(t, 0) + 0.01 + big * 0.13); }
        for (let i = 0; i < 3; i++) { const t = 0.48 + i * 0.16 + (rnd() - 0.5) * 0.1; put(t, s * (0.56 + rnd() * 0.1), 0.06 + rnd() * 0.075, up * m.rise(t, 0) * (0.25 + rnd() * 0.4) + 0.03); }
        for (let i = 0; i < 2; i++) put(0.2 + rnd() * 0.12, s * (0.4 + i * 0.13), 0.045 + rnd() * 0.03, 0.05 + rnd() * 0.03);
      }
    }
    if (!M.length) return; const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, hs = (a, b, c) => { const q = Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 43758.5; return q - Math.floor(q); };
    for (let i = 0; i < p.count; i++) { const a = +p.getX(i).toFixed(3), b = +p.getY(i).toFixed(3), c = +p.getZ(i).toFixed(3), k = 0.86 + hs(a, b, c) * 0.28; p.setXYZ(i, a * k, Math.max(-0.95, Math.min(0.82, b * k * 1.1)), c * k); } g.computeVertexNormals();
    const r = this.rampRocks = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), M.length); M.forEach((q, i) => { r.setMatrixAt(i, q); r.setColorAt(i, new THREE.Color(1, 1, 1)); }); r.castShadow = r.receiveShadow = true; r.frustumCulled = false; this.scene.add(r);
  }
  // the ramps take the colours of the tiles they lie on (borders, streets, fog)
  paintRamps() {
    if (!this.rampMesh) return; const A = this.rampMesh.geometry.attributes.color, a = new THREE.Color();
    this.rampV.forEach(([i, h, k, p], n) => { A.setXYZ(n, p, !this.meta.spectate && this.explored[i] && !this.visible[i] ? 0.62 : 1, 1); }); A.needsUpdate = true;
    if (this.rampRocks) { this.rockV.forEach(([i, k], n) => { a.set(0x9a9183).multiplyScalar(k * (!this.meta.spectate && this.explored[i] && !this.visible[i] ? 0.62 : 1)); this.rampRocks.setColorAt(n, a); }); this.rampRocks.instanceColor.needsUpdate = true; }
  }

  // ---------- markers ----------
  makeMarkers() {
    const ring = new THREE.RingGeometry(0.84, 0.92, 6); ring.rotateX(-Math.PI / 2); ring.rotateY(Math.PI / 6);
    this.selMesh = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthTest: false }), 64);
    { const c = new THREE.RingGeometry(0.8, 0.92, 28); c.rotateX(-Math.PI / 2); this.foeMesh = new THREE.InstancedMesh(c, new THREE.MeshBasicMaterial({ color: 0xff3a28, transparent: true, opacity: 0.85, depthTest: false }), 64); this.foeMesh.count = 0; this.foeMesh.renderOrder = 5; this.foeMesh.frustumCulled = false; this.scene.add(this.foeMesh); }
    this.selMesh.count = 0; this.selMesh.renderOrder = 5; this.selMesh.frustumCulled = false; this.scene.add(this.selMesh);
    const hex = new THREE.CircleGeometry(0.9, 6); hex.rotateX(-Math.PI / 2); hex.rotateY(Math.PI / 6);
    this.hlMesh = new THREE.InstancedMesh(hex, new THREE.MeshBasicMaterial({ color: 0x9dffb0, transparent: true, opacity: 0.5, depthWrite: false }), this.map.n);
    this.hlMesh.count = 0; this.hlMesh.frustumCulled = false; this.hlMesh.renderOrder = 4; this.scene.add(this.hlMesh);
    this.edgeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.76, 0.02, 0.13), new THREE.MeshBasicMaterial({ color: 0x9dffb0, transparent: true, opacity: 0.7, depthWrite: false }), 6000);
    this.edgeMesh.count = 0; this.edgeMesh.frustumCulled = false; this.edgeMesh.renderOrder = 4; this.scene.add(this.edgeMesh);
    this.target3 = new THREE.Mesh(ring.clone(), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, depthTest: false }));
    this.target3.visible = false; this.target3.renderOrder = 6; this.scene.add(this.target3);
    this.fxGeo = new THREE.IcosahedronGeometry(1, 0); this.dead = []; this.air = []; this.puffs = []; this.dark = this.dark || 0; this.FX = new Effects(this);
    const many = (g, n) => { const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), n); im.count = 0; im.frustumCulled = false; this.scene.add(im); return im; };
    this.arrowMesh = many(new THREE.BoxGeometry(0.014, 0.014, 0.17), 700); this.ballMesh = many(new THREE.IcosahedronGeometry(0.055, 1), 60); this.puffMesh = new THREE.InstancedMesh(this.fxGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0.72, depthWrite: false }), 460); this.puffMesh.count = 0; this.puffMesh.frustumCulled = false; this.scene.add(this.puffMesh);
    // rally flag: where new soldiers go
    this.rallyPole = this.inst(decoGeometry('flag'), this.matV, 40); this.rallyCloth = this.inst(decoGeometry('cloth'), this.matT, 40); this.rallyDots = this.inst(new THREE.CircleGeometry(0.06, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe066, depthTest: false, transparent: true, opacity: 0.85 }), 60);
  }
  setBuildHighlight(hexes, color = 0x9dffb0) {
    this.hlMesh.material.color.setHex(color);
    if (!hexes || Array.isArray(hexes[0])) { this.setEdgeHighlight(hexes); hexes = null; } else this.setEdgeHighlight(null);
    this.buildHL = hexes; let k = 0;
    if (hexes) for (const i of hexes) { const [x, z] = this.map.world(i); m4.makeTranslation(x, this.map.height[i] + 0.03, z); this.hlMesh.setMatrixAt(k++, m4); }
    this.hlMesh.count = k; this.hlMesh.instanceMatrix.needsUpdate = true;
  }
  pingTarget(hex, color = 0xffe066) { const [x, z] = this.map.world(hex); this.target3.position.set(x, this.map.height[hex] + 0.05, z); this.target3.material.color.setHex(color); this.target3.visible = true; this.target3.userData.t = 0.7; }

  // ---------- camera ----------
  focusHex(i, d) { const [x, z] = this.map.world(i); this.target.set(x, 0, z); if (d) this.dist = d; }
  updateCamera() {
    const [x0, z0, x1, z1] = this.bounds;
    this.target.x = Math.min(Math.max(this.target.x, x0), x1); this.target.z = Math.min(Math.max(this.target.z, z0), z1);
    this.dist = Math.min(Math.max(this.dist, 2.3), 45);
    const flat = this.dist * Math.cos(this.pitch);
    this.cam.position.set(this.target.x + flat * Math.sin(this.yaw), this.target.y + this.dist * Math.sin(this.pitch), this.target.z + flat * Math.cos(this.yaw));
    this.cam.lookAt(this.target); if (this.shake > 0.004 && !this.calm) { const s = this.shake * 0.16; this.cam.position.x += Math.sin(this.time * 47) * s; this.cam.position.y += Math.sin(this.time * 61) * s * 0.7; }
  }
  groundAt(cx, cy) {
    const ndc = new THREE.Vector2((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, this.cam);
    const t = -ray.ray.origin.y / ray.ray.direction.y; if (!(t > 0)) return null;
    return ray.ray.origin.clone().add(ray.ray.direction.clone().multiplyScalar(t));
  }
  onView(x, z) { v3.set(x, 0.3, z).applyMatrix4(this.cam.matrixWorldInverse); const back = v3.z > -0.1; if (back) v3.z = -0.1; v3.applyMatrix4(this.cam.projectionMatrix); return [(v3.x + 1) / 2 * window.innerWidth, (1 - v3.y) / 2 * window.innerHeight, !back]; } // where a place is on the screen, also outside of it
  // a boss is taller than its tile, so a tap on its body counts too
  pickHex(cx, cy) { const o = this.pickTall(cx, cy); if (o >= 0) return o; const p = this.groundAt(cx, cy); if (!p) return -1; return this.map.pick(p.x, p.z); }
  pan(fromPt, cx, cy) { const p = this.groundAt(cx, cy); if (!p || !fromPt) return; this.target.x += fromPt.x - p.x; this.target.z += fromPt.z - p.z; this.updateCamera(); }
  pickTall(cx, cy) {
    const W = window.innerWidth, H = window.innerHeight; for (const k in this.map.sites) { const h = this.map.sites[k], b = this.snap && (this.snap.bs || []).find(x => x[0] === k), up = b && b[1] && this.seen(h); if (!up && k !== 'garuda' || !this.meta.spectate && !this.explored[h]) continue; const [x, z] = this.map.world(h), y = Math.max(this.map.height[h], -0.1), P = d => { v3.set(x, y + d, z).project(this.cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z]; }, a = P(0), c = P(up ? 1.3 : 0.5), mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2; if (a[2] < 1 && Math.hypot(cx - mx, cy - my) < Math.max(16, Math.hypot(a[0] - c[0], a[1] - c[1]) * (up ? 0.62 : 0.8))) return h; } return -1;
  }
  zoomBy(f) { this.dist *= f; this.updateCamera(); }
  // glide down into the palace or the wonder. Any touch of the map stops it
  lookIn(type, hex) { const [x, z] = this.map.mid(type, hex), a = this.cam.aspect; this.look = { x, z: z + (type === 'wonder' ? 0.5 : 0.25), d: a < 1 ? Math.min(11, 5.1 / a) : a > 1.7 ? 5.2 : 5.6, last: null }; }
  stepLook(dt) { const L = this.look; if (!L) return; const T = this.target; if (L.last && (L.last[0] !== T.x || L.last[1] !== T.z || L.last[2] !== this.dist) || Math.abs(T.x - L.x) + Math.abs(T.z - L.z) + Math.abs(this.dist - L.d) < 0.02) { this.look = null; return; } const k = Math.min(1, dt * 4.5); T.x += (L.x - T.x) * k; T.z += (L.z - T.z) * k; this.dist += (L.d - this.dist) * k; L.last = [T.x, T.z, this.dist]; }
  rotateBy(a) { this.yawGoal = null; this.yaw += a; this.updateCamera(); }
  turnTo(goal) { this.yawGoal = goal; } // smooth turn, done in frame()
  north() { const full = Math.PI * 2; this.turnTo(Math.round(this.yaw / full) * full); }

  // ---------- snapshots ----------
  applySnap(snap) {
    const first = !this.snap;
    this.snap = snap; this.snapT = performance.now(); this.fxOf = new Map(snap.fx || []); // poison 1, ward 2, ice 4, carrying 8
    if (snap.o) { this.owner = Int16Array.from(snap.o); this.ownerDirty = true; }
    const now = new Set(snap.b.map(b => b[0])); this.gone = []; for (const [id, p] of this.place) if (!now.has(id)) { this.gone.push(p); if (this.allies.has(p.owner)) this.reveal.set(p.hex, this.time + 6); } // they fall down in front of you
    for (const h of snap.cl || []) if (!this.cut.has(h)) { this.cut.add(h); this.map.terrain[h] = 'plains'; this.baseCol[h].set(TOP.plains); this.ownerDirty = true; if (this.kind && this.kind[h]) { const B = Object.values(BIOME).find(q => q.ground === this.kind[h]); if (B) this.baseCol[h].set(B.col); } }
    if (first) this.makeDeco(); this.computeVision();
    this.layoutBuildings(); this.life.update(snap); this.clearLand();
    for (const e of snap.ev || []) this.onEvent(e);
    if (first) { const ist = snap.b.find(b => b[1] === 'istana' && b[2] === this.meta.me); if (ist) { this.focusHex(ist[3], window.innerWidth < window.innerHeight ? 11.5 : window.innerHeight <= 500 ? 9.5 : 8.5); this.target.z -= 0.9; } }
  }
  computeVision() {
    const m = this.map, s = this.snap; const vis = new Uint8Array(m.n), dark = this.nightOn && isDark(s.t);
    const sightBonus = (pid) => { const p = s.p[pid]; return p && p[7][3] >= 3 ? 1 : 0; };
    for (const b of s.b) if (this.allies.has(b[2])) { const r = sightOf(BUILDINGS[b[1]], dark && b[5] >= 100) + sightBonus(b[2]); for (const j of m.withinF(b[1], b[3], r)) vis[j] = 1; }
    for (const q of s.s) if (this.allies.has(q[1])) { const r = sightOf(UNITS[q[2]], dark) + sightBonus(q[1]); for (const j of m.within(q[3], r)) vis[j] = 1; }
    for (const [h, until] of this.reveal) { if (this.time > until) { this.reveal.delete(h); continue; } for (const j of m.within(h, 3)) vis[j] = 1; } // look at the place a power hits
    let changed = false;
    for (let i = 0; i < m.n; i++) { if (vis[i] !== this.visible[i]) changed = true; if (vis[i] && !this.explored[i]) { this.explored[i] = 1; changed = true; } }
    this.visible = vis;
    if (changed || this.ownerDirty) this.refreshTiles();
    if (this.ownerDirty) { this.rebuildBorders(); this.ownerDirty = false; }
  }
  seen(hex) { return this.meta.spectate || this.visible[hex]; }
  layoutBuildings() {
    const s = this.snap; const m = this.map;
    const groups = new Map(); let fl = 0;
    this.walls = new Map(); const posts = new Map(); // walls stand on the grid lines: b[10] is the hex on the other side
    const occupied = [], town = new Map(); this.place.clear();
    for (const b of s.b) {
      const [id, type, owner, hex, hp, built] = b;
      const F = m.foot(type, hex), big = BIG.has(type); if (!this.allies.has(owner) && !F.some(h => this.explored[h]) && !this.meta.spectate) continue;
      const pk = this.meta.players[owner]; const age = s.p[owner] ? s.p[owner][2] : 0;
      const key = pk.kingdom + '|' + type + '|' + age;
      if (!groups.has(key)) groups.set(key, []);
      if (b[10] !== undefined) { this.layWall(b, pk.kingdom, age, groups, posts); continue; }
      groups.get(key).push(b); occupied.push(...F); if (type !== 'sawah' && !isLair(type)) for (const h of F) town.set(h, age);
      // flag
      const [x, z] = m.world(hex); const y = m.height[hex];
      if (fl < 400) { m4.compose(v3.set(x - 0.6, y, z - (big ? -0.36 : 0.56)), q4.identity(), s3.set(0.85, 0.95, 0.85)); this.flagPole.setMatrixAt(fl, m4); this.flagCloth.setMatrixAt(fl, m4); this.flagCloth.setColorAt(fl, this.pcol[owner]); fl++; }
    }
    this.flagPole.count = fl; this.flagCloth.count = fl; this.flagPole.instanceMatrix.needsUpdate = true; this.flagCloth.instanceMatrix.needsUpdate = true; if (this.flagCloth.instanceColor) this.flagCloth.instanceColor.needsUpdate = true;
    for (const [key, g] of this.bGroups) if (!groups.has(key)) { g.count = 0; g.items = []; }
    for (const [key, list] of groups) {
      let g = this.bGroups.get(key);
      if (!g || g.instanceMatrix.count < list.length) {
        if (g) { this.scene.remove(g); g.dispose(); }
        const [k, t, a] = key.split('|');
        const geo = (this.geoCache = this.geoCache || {})[key] || (this.geoCache[key] = buildingGeometry(k, t, +a));
        g = new THREE.InstancedMesh(geo, this.matV, Math.max(8, list.length * 2)); g.frustumCulled = false; g.castShadow = g.receiveShadow = true; this.scene.add(g); this.bGroups.set(key, g);
      }
      const geoOf = g.geometry; if (!geoOf.boundingBox) geoOf.computeBoundingBox(); list.forEach((b, j) => {
        if (b.tf) { const f = b.tf; let px = f.x, pz = f.z, sx = f.sx; if (f.fit) { const B = geoOf.boundingBox, o = (B.min.x + B.max.x) / 2; sx = 1 / (B.max.x - B.min.x); px -= Math.cos(f.ry) * o * sx; pz += Math.sin(f.ry) * o * sx; } q4.setFromAxisAngle(yAxis, f.ry); m4.compose(v3.set(px, f.y, pz), q4, s3.set(sx, f.sy * (b[5] < 100 ? 0.25 + 0.75 * b[5] / 100 : 1), f.sz)); (g.items = j ? g.items : []).push({ x: f.x, z: f.z, m: m4.clone() }); if (f.main) this.place.set(b[0], { wall: true, type: b[1], geo: geoOf, m: m4.clone(), x: f.x, y: f.y, z: f.z, ry: f.ry, hex: b[3], owner: b[2], built: b[5], top: geoOf.boundingBox.max.y * f.sy }); return; }
        let [x, z] = m.mid(b[1], b[3]); const y = Math.max(m.height[b[3]], -0.08); const sy = b[5] < 100 ? (b[9] & 36 ? 0.04 : 0.12 + 0.88 * b[5] / 100) : 1;
        const ry = this.facing(b[1], b[3]); if (b[1] === 'jeti' || b[1] === 'pelabuhan') { const d = b[1] === 'jeti' ? 0.26 : 0.36; x += Math.cos(ry) * d; z -= Math.sin(ry) * d; }
        this.place.set(b[0], { x, y, z, ry, type: b[1], site: b[5] < 100, hex: b[3], owner: b[2], built: b[5], smoke: geoOf.userData.smoke, top: geoOf.boundingBox.max.y * this.BS * 1.15 });
        q4.setFromAxisAngle(yAxis, ry); m4.compose(v3.set(x, y, z), q4, s3.set(this.BS, sy * this.BS * 1.15, this.BS)); Object.assign(this.place.get(b[0]), { geo: geoOf, m: m4.clone() }); (g.items = j ? g.items : []).push({ x, z, m: m4.clone() });
      });
    }
    this.layWorld(); this.cullBuildings(); const tk = [...town].join(); if (tk !== this._townKey) { this._townKey = tk; this.townTile = town; this.refreshTiles(); }
    this.layRoofs(); this.occupied = occupied; this.camps = new Set(s.b.filter(b => b[1] === 'kayu').map(b => b[3]));
  }
  // the side halls of a palace: their roofs fade when you come close, so you can look inside
  layRoofs() {
    const L = this.roofs = this.roofs || new Map(), on = new Set(); for (const [id, p] of this.place) { const g = p.geo && p.geo.userData.roof; if (!g) continue; on.add(id); let r = L.get(id); if (!r) { r = new THREE.Mesh(g, this.matV.clone()); r.castShadow = r.receiveShadow = true; r.matrixAutoUpdate = false; this.scene.add(r); L.set(id, r); } r.geometry = g; r.matrix.copy(p.m); r.matrixWorldNeedsUpdate = true; r.userData.p = p; }
    for (const [id, r] of L) if (!on.has(id)) { this.scene.remove(r); r.material.dispose(); L.delete(id); }
  }
  stepRoofs() { if (!this.roofs) return; const near = this.dist * Math.min(1, Math.max(0.5, this.cam.aspect * 1.1)); for (const r of this.roofs.values()) { const p = r.userData.p, k = Math.max(0, Math.min(1, (near - 5.8) / 1.6)), o = Math.hypot(p.x - this.target.x, p.z - this.target.z) < 4.5 ? k : 1; r.visible = o > 0.02 && Math.abs(p.x - this.target.x) < this.dist * 1.6 + 5; r.castShadow = o > 0.6; r.material.opacity = o; if (r.material.transparent !== o < 1) { r.material.transparent = o < 1; r.material.needsUpdate = true; } } }
  // no trees under buildings, parks and pitches
  clearLand() { const cut = this.cutting = new Map(); for (const b of this.snap.b) if (b[9] & 32) cut.set(b[3], b[8]); const list = this.occupied.filter(h => !cut.has(h)).concat(this.life.sceneHex, [...this.cut]), key = list.join() + '|' + [...this.walls.keys()].join() + '|' + [...cut].map(q => q[0] + ':' + q[1]).join(); if (key === this._occKey) return; if (this._occKey) this.showDeco(); this._occKey = key; this.hideDecoAt(list); }
  // the grid line between two hexes: middle, direction, height
  edgeAt(a, b) { const m = this.map, [x, z] = m.world(a), [u, w] = m.world(b), dx = u - x, dz = w - z, L = Math.hypot(dx, dz); return { x: (x + u) / 2, z: (z + w) / 2, y: Math.max(m.height[a], m.height[b]), ux: -dz / L, uz: dx / L, ry: Math.atan2(-dx, -dz) }; }
  // one wall or gate on a grid line, with a post at both ends shared with the next wall
  layWall(b, kingdom, age, groups, posts) {
    const e = this.edgeAt(b[3], b[10]), put = (t, tf) => { const k = kingdom + '|' + t + '|' + age, c = b.slice(); c.tf = tf; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); }, cx = Math.cos(e.ry), cz = -Math.sin(e.ry);
    this.walls.set(this.map.edge(b[3], b[10]), b);
    if (b[1] === 'pintu') put('pintu', { x: e.x, y: e.y, z: e.z, ry: e.ry, sx: 0.84, sy: 0.95, sz: 0.8, main: 1 });
    else put('kubuarm', { x: e.x, y: e.y, z: e.z, ry: e.ry, fit: 1, sy: 0.95, sz: 0.85, main: 1 });
    for (const s of [-0.5, 0.5]) { const x = e.x + cx * s, z = e.z + cz * s, k = b[2] + ':' + Math.round(x * 40) + ',' + Math.round(z * 40), o = posts.get(k); if (o) { o.lo = Math.min(o.lo, e.y); o.hi = Math.max(o.hi, e.y); o.y = o.lo; o.sy = 0.92 + (o.hi - o.lo) / 0.25; continue; } const tf = { x, y: e.y, lo: e.y, hi: e.y, z, ry: 0, sx: 0.62, sy: 0.92, sz: 0.62 }; posts.set(k, tf); put('kubu', tf); }
  }
  // grid line nearest to a point on the screen, out of a list of [hex, side]
  pickEdge(cx, cy, list) { const p = this.groundAt(cx, cy); let best = null, bd = 0.8; if (p) for (const q of list) { const e = this.edgeAt(q[0], q[1]), dx = p.x - e.x, dz = p.z - e.z; if (Math.abs(dx) > 1 || Math.abs(dz) > 1) continue; const c = Math.cos(e.ry), s = -Math.sin(e.ry), t = Math.max(-0.5, Math.min(0.5, dx * c + dz * s)), d = Math.hypot(dx - c * t, dz - s * t); if (d < bd) { bd = d; best = q; } } return best; }
  // wall or gate under the finger
  pickWall(cx, cy, touch) {
    let best = null, bd = touch ? 20 : 14; const W = window.innerWidth, H = window.innerHeight;
    for (const b of this.walls.values()) { const p = this.place.get(b[0]); if (!p || Math.abs(p.x - this.target.x) > 30) continue; const c = Math.cos(p.ry), s = -Math.sin(p.ry); for (const h of [0.2, 0.8]) { const e = [-0.42, 0.42].map(t => { v3.set(p.x + c * t, p.y + p.top * h, p.z + s * t).project(this.cam); return [(v3.x + 1) / 2 * W - cx, (1 - v3.y) / 2 * H - cy, v3.z]; }), ux = e[1][0] - e[0][0], uy = e[1][1] - e[0][1], k = Math.max(0, Math.min(1, -(e[0][0] * ux + e[0][1] * uy) / (ux * ux + uy * uy || 1))), d = Math.hypot(e[0][0] + ux * k, e[0][1] + uy * k); if (e[0][2] < 1 && d < bd) { bd = d; best = b; } } }
    return best;
  }
  setEdgeHighlight(list) { let k = 0; if (list) for (const [a, b] of list) { if (k >= 6000) break; const e = this.edgeAt(a, b); q4.setFromAxisAngle(yAxis, e.ry); m4.compose(v3.set(e.x, e.y + 0.04, e.z), q4, s3.set(1, 1, 1)); this.edgeMesh.setMatrixAt(k++, m4); } this.edgeMesh.count = k; this.edgeMesh.instanceMatrix.needsUpdate = true; }
  // docks turn to the water
  facing(type, hex) {
    const m = this.map, [x, z] = m.world(hex); let to = -1;
    if (type === 'jeti' || type === 'pelabuhan') { const w = m.nb(hex).filter(n => m.isWater(n)); if (w.length) { let sx = 0, sz = 0; for (const n of w) { const [a, c] = m.world(n); sx += a - x; sz += c - z; } let best = -9; for (const n of w) { const [a, c] = m.world(n), d = (a - x) * sx + (c - z) * sz; if (d > best) { best = d; to = n; } } } }
    if (to < 0) return 0; const [a, c] = m.world(to); return Math.atan2(-(c - z), a - x);
  }
  // draw only the buildings near the view
  cullBuildings() {
    const R = this.dist * 1.25 + 5, tx = this.target.x, tz = this.target.z;
    for (const [, g] of this.bGroups) { if (!g.items) continue; let k = 0; for (const it of g.items) if (Math.abs(it.x - tx) < R && Math.abs(it.z - tz) < R) g.setMatrixAt(k++, it.m); g.count = k; g.visible = k > 0; g.instanceMatrix.needsUpdate = true; }
    this.packDeco();
  }
  followSun(dt) {
    const s = this.sun; if (!s.castShadow) return; const e = Math.min(26, this.dist * 0.95 + 2), c = s.shadow.camera, st = e / 64, tx = Math.round(this.target.x / st) * st, tz = Math.round(this.target.z / st) * st;
    s.target.position.set(tx, 0, tz); s.position.set(tx - 16, 24, tz + 13.6); if (this._se !== e) { this._se = e; c.left = c.bottom = -e; c.right = c.top = e; c.near = 1; c.far = 80; c.updateProjectionMatrix(); }
    if (dt > 0.034 && dt < 0.5) this.slow++; else this.slow = Math.max(0, this.slow - 0.5); if (this.slow > 90) { s.castShadow = false; this.r.setPixelRatio(Math.min(this.r.getPixelRatio(), 1.25)); this.resize(); }
  }
  showDeco() { for (const k in this.deco) this.deco[k].hidden.clear(); }

  // ---------- events -> effects ----------
  onEvent(e) {
    const m = this.map; const [k] = e;
    const at = (hex) => { const [x, z] = m.world(hex); return new THREE.Vector3(x, Math.max(m.height[hex], 0) + 0.2, z); };
    const col = o => this.pcol[o] ? this.pcol[o].getHex() : 0xffd84a, home = o => this.snap && this.snap.b.find(b => b[1] === 'istana' && b[2] === o), fx = (n, hex, o) => { const [x, z] = m.world(hex); this.FX.moment(n, x, this.floor(x, z), z, o === undefined ? undefined : col(o)); };
    if (k === 'arrow') { this.hurt(e[2]); if (this.seen(e[1]) || this.seen(e[2])) this.volley(e); }
    else if (k === 'clash') { this.hurt(e[2]); const st = this.sqState.get(e[4]); if (st) st.hit = this.time; if (this.seen(e[1])) { const a = at(e[1]), b = at(e[2]); a.lerp(b, 0.5); for (let i = 0; i < 3; i++) this.puff(a.x + (Math.random() - 0.5) * 0.7, a.y - 0.14, a.z + (Math.random() - 0.5) * 0.7, 0xcdb98a, 0.05, 0.45); } }
    else if (k === 'sdie') { const st = this.sqState.get(e[4]); if (st) { for (const f of st.fig) this.fall(st, f); this.sqState.delete(e[4]); } if ((st && e[2] === 'boat' || e[2] === 'ship' || e[2] === 'duyung') && this.seen(e[1])) { const [x, z] = m.world(e[1]); this.spawnPuff(at(e[1]), 0xbfe4f0, 0.5, 1); this.FX.splash(x, z, 24, 1.6); } }
    else if (k === 'bdie' && this.seen(e[1])) { const p = at(e[1]), i = (this.gone || []).findIndex(o => o.hex === e[1] && o.type === e[2]); if (i >= 0) this.FX.collapse(this.gone.splice(i, 1)[0], !e[4]); if (e[4] || i >= 0) { if (this.onGameEvent) this.onGameEvent(e); return; } for (let i = 0; i < 14; i++) this.puff(p.x + (Math.random() - 0.5) * 1.1, p.y + Math.random() * 0.5 - 0.1, p.z + (Math.random() - 0.5) * 1.1, i % 3 ? 0x8d8375 : 0x5c5650, 0.16 + Math.random() * 0.16, 1.3 + Math.random()); }
    else if (k === 'built' && this.seen(e[1])) { this.spawnPuff(at(e[1]), 0xd8c8a0, 0.35, 0.7); fx('built', e[1]); }
    else if (k === 'repaired' && this.seen(e[1])) fx('fixed', e[1]);
    else if (k === 'trained' && this.seen(e[1])) fx('trained', e[1], e[3]);
    else if (k === 'place' && this.seen(e[1])) fx('place', e[1]);
    else if (k === 'merge') { const st = this.sqState.get(e[1]); if (st) this.FX.moment('join', st.x, st.y, st.z, col(e[2])); }
    else if (k === 'research') { const o = home(e[1]); if (o && this.allies.has(e[1])) fx('learn', o[3]); }
    else if (k === 'herodie' && this.seen(e[2])) fx('fallen', e[2]);
    else if ((k === 'landed' || k === 'sunk') && this.seen(e[2])) { const [x, z] = m.world(e[2]); this.FX.splash(x, z, k === 'sunk' ? 24 : 10, k === 'sunk' ? 1.6 : 1); }
    else if (k === 'age') { const ist = this.snap.b.find(b => b[1] === 'istana' && b[2] === e[1]); if (ist && this.seen(ist[3])) { this.spawnPuff(at(ist[3]), 0xffd24a, 1.2, 1.4); fx('age', ist[3], e[1]); } }
    else if (k === 'vdie' && this.seen(e[1])) { const [x, z] = m.world(e[1]), a = Math.random() * 6.28, y = this.floor(x, z); for (let i = 0; i < 5; i++) this.puff(x + Math.cos(a) * 0.6 + (Math.random() - 0.5) * 0.2, y + 0.08, z + Math.sin(a) * 0.6 + (Math.random() - 0.5) * 0.2, i % 2 ? 0xcdb98a : 0xffffff, 0.07, 0.8, 0.4); }
    else if (k === 'spell' && (this.seen(e[2]) || this.seen(e[3]))) { const c = { melaka: [0x7ad04a, 0x3f7a2a, 0xb98aff], ayutthaya: [0xffd84a, 0xffb03a, 0xfff2c0], japan: [0xffffff, 0x9ad8ff, 0xff8a7a], majapahit: [0xffc65a, 0xe8642a, 0xfff2c0], khmer: [0xffb8d8, 0xffe6f0, 0xffd84a], daiviet: [0xb8e08a, 0x6a8a3a, 0xf0e8c0], ming: [0xcfe0ff, 0x8aa8ff, 0xfff6b0], joseon: [0xff9ac8, 0x8ae0ff, 0xffe27a], chola: [0x6ad04a, 0xd8a83a, 0x2f6a2a], mongol: [0xffffff, 0xcfe6ff, 0x9ab8d8] }[e[4]]; const P = m.world(e[3]); this.FX.spell(e[4], P[0], Math.max(this.floor(P[0], P[1]), 0), P[1]); this.smoke(e[3], c, 16, 0.55, 0.13, 1.3); const [x, z] = m.world(e[2]), [u, w] = m.world(e[3]); for (let i = 1; i < 9; i++) this.puff(x + (u - x) * i / 9, this.floor(x, z) + 0.35 + Math.sin(i / 9 * Math.PI) * 0.3, z + (w - z) * i / 9, c[i % 3], 0.07, 0.7, 0.15); }
    else if (k === 'beans' && this.seen(e[1])) this.smoke(e[1], [0xb8e08a, 0xf0e8c0, 0x8a7a4a], 14, 0.4, 0.1, 1); else if (k === 'mend' && this.seen(e[1])) this.smoke(e[1], [0xffb8d8, 0xfff2c0], 5, 0.35, 0.07, 1); else if (k === 'shift') for (const h of [e[2], e[3]]) { if (this.seen(h)) this.smoke(h, [0xe8dcc0, 0xc8b48a], 14, 0.5, 0.15, 1.1); }
    else if (k === 'secret' && this.seen(e[5])) this.smoke(e[5], [0xffd84a, 0x8ad8ff], 16, 0.4, 0.1, 1.4);
    else if (k === 'ghost' && (this.allies.has(e[1]) || this.seen(e[2]))) this.smoke(e[2], [0xb98aff, 0x6a3fa8, 0xe0c8ff], 16, 0.4, 0.17, 1.3);
    else if (k === 'beaten' && this.seen(e[3])) this.smoke(e[3], [0xe0c8ff, 0xb98aff], 10, 0.3, 0.13, 1.1);
    else if (k === 'stolen' && this.seen(e[5])) { const st = this.sqState.get(e[6]); (this.gain = this.gain || []).push({ hex: e[5], x: st && st.x, z: st && st.z, t: this.time, k: e[3], n: e[4], own: this.allies.has(e[2]) }); fx('coins', e[5]); }
    else if (k === 'taken' && this.seen(e[1])) { this.smoke(e[1], [0xffe08a, 0xffffff], 18, 0.6, 0.12, 1.4); this.spawnPuff(at(e[1]), 0xffd24a, 0.9, 1.1); fx('taken', e[1], e[3]); }
    else if (k === 'bosswake' && this.seen(e[2])) { this.smoke(e[2], [0xffe08a, 0xff9a3a, 0x6a625a], 30, 0.8, 0.22, 1.8); fx('wake', e[2]); this.shake = Math.max(this.shake, 0.5); }
    else if (k === 'bossdown' && this.seen(e[2])) { this.smoke(e[2], [0xffe08a, 0xffffff, 0xffc64a], 40, 0.9, 0.2, 2); this.spawnPuff(at(e[2]), 0xffd24a, 2, 1.4); fx('win', e[2], e[3]); }
    else if (k === 'strike') { this.acts.push({ k: e[1], hex: e[4], t: -e[5] }); if (this.allies.has(e[2]) || this.allies.has(e[3])) this.reveal.set(e[4], this.time + e[5] + 7); }
    else if ((k === 'relic' || k === 'relicdrop') && this.seen(e[2])) this.smoke(e[2], [0xffe08a, 0xffffff], 20, 0.4, 0.1, 1.5);
    if (this.onGameEvent) this.onGameEvent(e);
  }
  hurt(hex) { this.hurtAt = this.hurtAt || new Map(); this.hurtAt.set(hex, this.time); }
  puff(x, y, z, color, size, life, up = 0.3) { if (this.puffs.length < 460) this.puffs.push({ x, y, z, color, size, life, up, t: 0, r: Math.random() * 6 }); }
  floor(x, z) { const h = this.map.pick(x, z); if (h < 0) return -0.1; return Math.max(this.map.sloped(h) || this.map.high(h) ? this.map.groundY(x, z) : this.map.height[h], this.dry(h) ? -9 : -0.1); }
  dry(h) { const o = this.map.sites.ogre; return o !== undefined && (h === o || this.map.arena.get(h) === o || this.map.arena.get(this.map.climbs.get(h)) === o); } // the pit has no water
  // every archer lets go of an arrow; the cannon fires a ball. They fly to the spot the simulation aimed at.
  volley(e) {
    const [, from, , owner, sid, cls, fly, tx, tz] = e, m = this.map, age = this.snap.p[owner] ? this.snap.p[owner][2] : 0, st = this.sqState.get(sid), [hx, hz] = m.world(from), base = Math.max(m.height[from], 0), boss = isBoss(cls), big = cls === 'siege' || cls === 'ship' || cls === 'mecha' || boss;
    if (st) st.shot = this.time; let src = st && st.fig.length ? (st.fig.some(f => f.cls === cls) ? st.fig.filter(f => f.cls === cls) : st.fig).map(f => [f.x, (f.y || base) + 0.14, f.z]) : [[hx, base + (cls === 'tower' ? 1.05 : 0.2), hz]]; if (!st && cls === 'tower') src = [0, 1, 2].map(i => [hx + (i - 1) * 0.08, base + 1.05, hz]);
    if (cls === 'dragon' && st && st.fig.length) { const f = st.fig[0]; this.FX.dragon(f, (f.sc || 1) * this.US, tx, tz); return; } const elf = !!st && !!st.key && st.key.includes('|elf|'), kingdom = this.meta.players[owner] && this.meta.players[owner].kingdom;
    if (boss) src = src.flatMap(([x, y, z]) => [-0.25, 0, 0.25].map(o => [x + o, Math.max(m.height[from], -0.1) + 1.2, z + 0.2]));
    const rockets = cls === 'siege' && unitStats(kingdom, 'siege').rockets && age < 3, bolt = cls === 'siege' && kingdom === 'khmer' && age < 2, n = rockets ? Math.min(28, 14 * src.length) : bolt ? Math.min(4, src.length * 2) : cls === 'dragon' ? 9 : cls === 'cavalry' ? Math.min(10, src.length) : big ? Math.min(3, src.length) : Math.min(14, src.length), kind = rockets || bolt ? 'arrow' : big ? 'ball' : cls === 'shaman' || cls === 'dragon' ? 'ray' : age >= 3 ? 'ray' : age === 2 ? 'bullet' : 'arrow', d = Math.hypot(tx - hx, tz - hz);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = src[i % src.length], sp = rockets ? 1 : big ? 0.25 : 0.62, bx = tx + (Math.random() - 0.5) * sp, bz = tz + (Math.random() - 0.5) * sp, wait = rockets ? i * 0.022 : Math.random() * (big ? 0.12 : 0.18), a = Math.atan2(bx - x, bz - z);
      if (this.air.length < 760) this.air.push({ kind, cls, elf, kingdom, x, y, z, bx, by: this.floor(bx, bz) + 0.03, bz, t: -wait, life: kind === 'arrow' || kind === 'ball' ? Math.max(0.25, fly - 0.05) : Math.max(0.16, fly * 0.45), arc: kind === 'arrow' ? 0.35 + d * 0.16 : kind === 'ball' ? 0.25 + d * 0.13 : 0.02, a, col: rockets ? 0xff8a2a : elf ? 0xffe27a : cls === 'shaman' ? 0xc08aff : cls === 'dragon' ? 0xff8a2a : { b_garuda: 0xff7a1a, b_laut: 0x6ad8ff, b_ogre: 0x8a7d6c }[cls] || 0 });
      if (rockets && i % 3 === 0) this.puff(x, y + 0.05, z, 0xd8d0c4, 0.12, 1, 0.3); if (kind === 'ball' || kind === 'bullet') this.puff(x + Math.sin(a) * 0.16, y + 0.02, z + Math.cos(a) * 0.16, 0xe4e0d8, kind === 'ball' ? 0.13 : 0.045, kind === 'ball' ? 0.8 : 0.5); if (kind !== 'arrow' && !boss && cls !== 'shaman') this.FX.fire(cls, x, y, z, a, age);
    }
  }
  // soldiers who are hit fall over and lie there for a moment
  fall(st, f) { if (this.dead.length < 140 && f.x !== undefined && f.key && !st.boat) this.dead.push({ key: f.key, x: f.x, y: f.y, z: f.z, face: f.face, owner: st.owner, sc: f.sc, t: 0, side: Math.random() < 0.5 ? -1 : 1 }); }
  // everything in the air, smoke and dust
  stepBattle(dt) {
    let a = 0, b = 0, k = 0; const next = [];
    for (const s of this.air) {
      s.t += dt; if (s.t < 0) { next.push(s); continue; } const u = Math.min(1, s.t / s.life), P = v => [s.x + (s.bx - s.x) * v, s.y + (s.by - s.y) * v + Math.sin(v * Math.PI) * s.arc, s.z + (s.bz - s.z) * v];
      if (s.t >= s.life && !s.down) { s.down = true; this.FX.land(s); if (s.kind === 'ball') { for (let i = 0; i < 9; i++) this.puff(s.bx + (Math.random() - 0.5) * 0.35, s.by + 0.06 + Math.random() * 0.1, s.bz + (Math.random() - 0.5) * 0.35, i < 3 ? 0xffa53a : i < 5 ? 0xffd98a : 0x8a7d6c, i < 5 ? 0.12 : 0.17, i < 5 ? 0.35 : 1, i < 5 ? 0.5 : 0.4); } else if (s.kind !== 'arrow') this.puff(s.bx, s.by + 0.05, s.bz, s.kind === 'ray' ? 0x8ff4ff : 0xb8a684, 0.05, 0.3); }
      if (s.kind === 'arrow' ? s.t > s.life + 2.5 : s.down) continue; next.push(s);
      const p = P(u), q = P(Math.min(1, u + 0.04)), o = u >= 1 ? P(0.95) : p; if (s.kind === 'ball') { if (b < 60) { m4.makeTranslation(p[0], p[1], p[2]); this.ballMesh.setMatrixAt(b, m4); this.ballMesh.setColorAt(b++, c3.setHex(s.col || 0x2a2622)); if (s.col && Math.random() < 0.5) this.puff(p[0], p[1], p[2], s.col, 0.08, 0.4, 0.1); } continue; }
      if (a >= 700) continue; v3.set((u >= 1 ? p[0] : q[0]) - o[0], (u >= 1 ? p[1] : q[1]) - o[1], (u >= 1 ? p[2] : q[2]) - o[2]).normalize(); q4.setFromUnitVectors(s3.set(0, 0, 1), v3); const L = s.kind === 'arrow' ? 1 : s.kind === 'ray' ? 1.7 : 0.8; m4.compose(v3.set(p[0], p[1] + (s.down ? 0.04 : 0), p[2]), q4, s3.set(L > 1 ? 1.5 : 1, L > 1 ? 1.5 : 1, L)); this.arrowMesh.setMatrixAt(a, m4); this.arrowMesh.setColorAt(a++, c3.setHex(s.col ? s.col : s.kind === 'arrow' ? 0x4a2f18 : s.kind === 'ray' ? 0x6af6ff : 0xffe9a8));
    }
    this.air = next; for (const [im, n] of [[this.arrowMesh, a], [this.ballMesh, b]]) { im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    // broken buildings smoke, badly broken ones burn
    this._burn = (this._burn || 0) - dt; if (this._burn <= 0 && this.snap) { this._burn = 0.16; for (const q of this.snap.b) { if (q[4] >= 65 || q[5] < 100 || !this.seen(q[3])) continue; const p = this.place.get(q[0]); if (!p || Math.abs(p.x - this.target.x) > this.dist || Math.abs(p.z - this.target.z) > this.dist) continue; const wall = q[10] !== undefined, r = wall ? 0.3 : BIG.has(q[1]) ? 1.7 : 0.7, x = p.x + ((q[0] * 7 % 10) / 10 - 0.5) * r, z = p.z + ((q[0] * 3 % 10) / 10 - 0.5) * r; if (Math.random() < 0.55) this.puff(x + (Math.random() - 0.5) * 0.12, p.y + p.top * 0.75, z + (Math.random() - 0.5) * 0.12, q[4] < 35 ? 0x3a3634 : 0x6e6964, 0.09 + Math.random() * 0.06, 1.9, 0.45); if (q[4] < 40) for (let i = 0; i < 3; i++) this.FX.spark(x + (Math.random() - 0.5) * r * 0.5, p.y + p.top * (0.4 + Math.random() * 0.4), z + (Math.random() - 0.5) * r * 0.5, 0, 0.5, 0, Math.random() < 0.5 ? 0xff9a2a : 0xffd04a, 0.09 + Math.random() * 0.05, 0.5, { g: 0, c2: 0xd83a10 }); } }
    this.stepSpirits(dt);
    this.puffs = this.puffs.filter(f => (f.t += dt) < f.life); for (const f of this.puffs) { const u = f.t / f.life, s = f.size * (0.5 + u * 1.1) * Math.min(1, (1 - u) * 2.5); q4.setFromAxisAngle(yAxis, f.r); m4.compose(v3.set(f.x + u * 0.06, f.y + f.up * f.t, f.z), q4, s3.set(s, s * 0.85, s)); this.puffMesh.setMatrixAt(k, m4); this.puffMesh.setColorAt(k++, c3.setHex(f.color)); }
    this.puffMesh.count = k; this.puffMesh.instanceMatrix.needsUpdate = true; if (this.puffMesh.instanceColor) this.puffMesh.instanceColor.needsUpdate = true;
  }
  // flags of my training buildings, with a dotted line for the one that is open
  drawRally() {
    let n = 0, d = 0; const m = this.map; for (const [bid, hex] of this.snap.f || []) { const b = this.snap.b.find(x => x[0] === bid); if (!b || b[2] !== this.meta.me || n >= 40) continue; const [x, z] = m.world(hex), y = Math.max(m.height[hex], -0.1), on = this.selBuilding === bid, s = on ? 1.9 + Math.sin(this.time * 4) * 0.12 : 1.45;
      m4.compose(v3.set(x, y, z), q4.identity(), s3.set(s, s, s)); this.rallyPole.setMatrixAt(n, m4); this.rallyCloth.setMatrixAt(n, m4); this.rallyCloth.setColorAt(n++, this.pcol[b[2]]);
      if (on) { const [u, w] = m.world(b[3]), L = Math.hypot(x - u, z - w), c = Math.min(56, Math.floor(L / 0.32)); for (let i = 1; i < c; i++) { const t = (i + this.time * 1.5 % 1) / c, X = u + (x - u) * t, Z = w + (z - w) * t; m4.makeTranslation(X, this.floor(X, Z) + 0.06, Z); this.rallyDots.setMatrixAt(d++, m4); } } }
    this.rallyPole.count = this.rallyCloth.count = n; this.rallyDots.count = d; for (const q of [this.rallyPole, this.rallyCloth, this.rallyDots]) q.instanceMatrix.needsUpdate = true; if (this.rallyCloth.instanceColor) this.rallyCloth.instanceColor.needsUpdate = true;
  }
  spawnPuff(p, color, size, life) { const mesh = new THREE.Mesh(this.fxGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false })); mesh.position.copy(p); this.scene.add(mesh); this.fx.push({ kind: 'puff', mesh, t: 0, life, size }); }
  stepFx(dt) {
    for (const f of this.fx) {
      f.t += dt; const u = f.t / f.life;
      { const s = f.size * (0.4 + u); f.mesh.scale.set(s, s * 0.7, s); f.mesh.material.opacity = 0.8 * (1 - u); f.mesh.position.y += dt * 0.3; }
    }
    this.fx = this.fx.filter(f => { if (f.t >= f.life) { this.scene.remove(f.mesh); f.mesh.material.dispose(); return false; } return true; });
    if (this.target3.visible) { this.target3.userData.t -= dt; const u = this.target3.userData.t; this.target3.scale.setScalar(0.6 + (0.7 - u)); this.target3.material.opacity = Math.max(0, u / 0.7); if (u <= 0) this.target3.visible = false; }
  }

  // ---------- squads ----------
  // steps already walked on the way it has: 0 = in the middle of its own tile, 1 = the next one
  stepU(q, now) { if (q[4] < 0) return 0; const m = this.map, cost = h => ({ forest: 1.5, jungle: 1.5, hills: 1.5 }[m.terrain[h]] || 1), F = [q[4], ...q.slice(14).filter(h => h >= 0)]; let left = Math.min(1, (now - this.snapT) / 1000) * q[12], u = q[5]; for (let i = 0; i < F.length; i++) { const c = cost(F[i]), room = i + 1 - u; if (left / c <= room) return u + left / c; left -= room * c; u = i + 1; } return u; }
  squadPos(q, now) {
    const m = this.map; const [x0, z0] = m.world(q[3]);
    if (q[4] < 0) return [x0, z0];
    const [x1, z1] = m.world(q[4]);
    const cost = h => ({ forest: 1.5, jungle: 1.5, hills: 1.5 }[m.terrain[h]] || 1); let left = Math.min(1, (now - this.snapT) / 1000) * q[12], u = q[5] + left / cost(q[4]); if (u <= 1 || !(q[14] >= 0)) { u = Math.min(1, u); return [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u]; }
    let a = q[4]; left = (u - 1) * cost(a); // already on the next step
    for (const b of q.slice(14, 16)) { const [p, r] = m.world(a), [s, t] = m.world(b), v = left / cost(b); if (v <= 1) return [p + (s - p) * v, r + (t - r) * v]; left -= cost(b); a = b; } return m.world(a);
  }
  formation(n, form) {
    const out = [];
    if (form === 'line') { const ranks = n > 14 ? 3 : 2, per = Math.ceil(n / ranks); for (let i = 0; i < n; i++) out.push([(i % per - (per - 1) / 2) * 0.135, (Math.floor(i / per) - (ranks - 1) / 2) * 0.155]); }
    else if (form === 'square' && n > 14) { const o = Math.ceil(n * 0.64); for (let i = 0; i < n; i++) { const w = i < o, a = (w ? i / o : (i - o) / (n - o)) * Math.PI * 2, q = w ? 0.38 : 0.2; out.push([Math.cos(a) * q, Math.sin(a) * q]); } }
    else if (form === 'square') { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push([Math.cos(a) * 0.25, Math.sin(a) * 0.25]); } }
    else { const side = Math.ceil(Math.sqrt(n)); for (let i = 0; i < n; i++) out.push([(i % side - (side - 1) / 2) * 0.15, (Math.floor(i / side) - (Math.ceil(n / side) - 1) / 2) * 0.155]); }
    return out;
  }
  // a mixed army: every kind has its own rows, the ones who fight close stand in front. K = [[type, figures]] from front to back
  rows(K, form) {
    const L = []; for (const [t, n] of K) { const big = t === 'siege' || t === 'cavalry' || t === 'tiger', [gx, gz] = HUGE[t] || (big ? [0.25, 0.28] : [0.145, 0.155]), per = HUGE[t] ? Math.floor(1.3 / gx) : Math.max(1, Math.floor((form === 'line' ? 1.15 : form === 'square' ? 0.66 : 0.88) / gx)); for (let a = 0; a < n; a += per) L.push([Math.min(per, n - a), gx, gz]); }
    const deep = L.reduce((a, x) => a + x[2], 0), sq = Math.min(1, 1.45 / deep), out = []; let z = deep / 2; for (const [n, gx, gz] of L) { z -= gz / 2; for (let i = 0; i < n; i++) out.push([(i - (n - 1) / 2) * gx, z * sq]); z -= gz / 2; } return out;
  }
  layoutSquads(dt, now) {
    const s = this.snap; if (!s) return;
    const m = this.map; const groups = new Map();
    const alive = new Set();
    this.march.refresh(s); this.leads = []; this.mix = new Map(s.mx || []); this.drawnSquads = []; const onHex = new Map(), work = []; for (const q of s.s) if (q[8] !== 'in') { onHex.set(q[3], q[0]); }
    for (const q of s.s) {
      const [id, owner, type, hex, next, prog, count, hpPct, ck, form, fhex] = q;
      if (ck === 'in') continue; const visible = this.allies.has(owner) || (this.seen(hex) && !this.ninjaHidden(q));
      if (!visible) continue;
      alive.add(id);
      let st = this.sqState.get(id);
      let [tx, tz] = this.squadPos(q, now); const old = !!st;
      if (!st) { st = { x: tx, z: tz, face: Math.PI, y: 0, fig: [], hit: -9, shot: -9, n: count }; this.sqState.set(id, st); }
      // in a town: along the streets, two by two
      let way = null, wd = 0; if (!UNITS[type].naval && !UNITS[type].over && type !== 'ghost' && !isBoss(type) && !(type === 'scout' && s.p[owner] && s.p[owner][2] >= 2)) {
        if (st.hx !== hex) { st.H = st.hx !== undefined && m.nb(st.hx).includes(hex) ? [...(st.H || []), st.hx].slice(-3) : []; st.hx = hex; } if (next < 0) st.H = [];
        const H = [...st.H, hex, ...(next >= 0 ? [next, ...q.slice(14).filter(h => h >= 0)] : [])]; way = this.march.line(st, H, st.H.length); if (way) { const u = this.stepU(q, now); wd = this.march.dist(way, u); if (st.dir && st.dir !== way.turn) st.sg = -(st.sg || 1); st.dir = way.turn; if (!way.runs.some(r => u > r[0] - 0.3 && u < r[1] + 0.3)) way.off = true; else way.off = false; const p = this.march.put(way, wd, 0, _w); tx = p[0]; tz = p[1]; if (!old) { st.x = tx; st.z = tz; } }
      } const inTown = way && !way.off; st.col = old ? Math.min(1, Math.max(0, (st.col || 0) + (inTown ? 3 : -3) * dt)) : inTown ? 1 : 0;
      const k = 1 - Math.exp(-dt * 9), jump = Math.hypot(tx - st.x, tz - st.z) > 4 ? 1 : k, soft = way && jump < 1 ? Math.min(1, 3.4 * dt * (1 + 2 * Math.max(0, Math.hypot(tx - st.x, tz - st.z) - 0.6)) / (Math.hypot(tx - st.x, tz - st.z) * jump + 1e-6)) : 1, sx = (tx - st.x) * jump * soft, sz = (tz - st.z) * jump * soft; st.x += sx; st.z += sz;
      let dir = null;
      if (next >= 0) { const [x1, z1] = m.world(next); dir = Math.hypot(sx, sz) > dt * 0.25 ? Math.atan2(sx, sz) : Math.hypot(x1 - st.x, z1 - st.z) > 0.2 ? Math.atan2(x1 - st.x, z1 - st.z) : null; }
      else if (fhex >= 0) { const [x1, z1] = m.world(fhex); dir = Math.atan2(x1 - st.x, z1 - st.z); }
      if (dir !== null) { let d = dir - st.face; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; st.face += d * Math.min(1, dt * 8); }
      const hexNow = next >= 0 && prog > 0.5 ? next : hex;
      const slope = m.sloped(hexNow) || m.high(hexNow); const y0 = st.y; st.y = Math.max(slope ? m.groundY(st.x, st.z) : m.height[hexNow], this.dry(hexNow) ? -9 : -0.05); if (type === 'galah') st.y = y0 + (st.y - y0) * Math.min(1, dt * 7); // one long step up a cliff
      const pk = this.meta.players[owner]; const age = s.p[owner] ? s.p[owner][2] : 0;
      const key = pk.kingdom + '|' + type + '|' + age;
      const naval = !!UNITS[type].naval, tank = type === 'cavalry' && age >= 2;
      const tankOf = t => t === 'cavalry' && age >= 2, figs = (type, count, tank = tankOf(type)) => type === 'ghost' ? count : type === 'shaman' || type === 'hero' || type === 'mecha' || type === 'boat' || type === 'wagon' || type === 'ogre' || isBoss(type) ? 1 : HUGE[type] ? count : type === 'tiger' ? Math.min(10, Math.ceil(count * (count > 6 ? 0.45 : 1))) : tank ? Math.min(8, Math.ceil(count / 5)) : (type === 'siege' || naval) ? count : Math.min(type === 'cavalry' ? 16 : 25, Math.max(1, Math.ceil(count / 2)));
      const MX = this.mix.get(id), KN = (MX || [[type, count]]).map(([t, n]) => [t, figs(t, n)]), nFig = KN.reduce((a, x) => a + x[1], 0);
      const slots = MX || nFig > 1 && HUGE[type] ? this.rows(KN, form) : nFig === 1 ? [[0, 0]] : this.formation(nFig, form).map(([a, b]) => type === 'siege' || naval || type === 'cavalry' || type === 'tiger' || type === 'ponti' || type === 'minyak' ? [a * 1.75, b * (tank ? 2.2 : 1.9)] : [a * 1.02, b * 1.02]);
      const cos = Math.cos(st.face), sin = Math.sin(st.face);
      const fighting = fhex >= 0, moving = next >= 0, close1 = t => fighting && !moving && reachOf(unitStats(pk.kingdom, t), t, age) < 2, scOf = type => CREATURE[type] || (type === 'mecha' ? 1.35 : type === 'scout' ? 1.25 : type === 'cavalry' ? 0.95 : naval ? 1.12 : type === 'wagon' ? 1.4 : type === 'siege' ? 1.12 : type === 'shaman' ? 1.3 : type === 'ghost' ? ({ japan: 1.15, majapahit: 1.15, mongol: 1.2, khmer: 1.2, ming: 1.15, joseon: 1.15, chola: 1.2 }[pk.kingdom] || 1.4) * (1 + Math.max(0, q[7] - 100) / 160) : 1) * ((this.fxOf.get(q[0]) || 0) & 512 ? 0.78 : 1);
      const Q = []; for (const [t, n] of KN) { const k = pk.kingdom + '|' + t + '|' + age, sc = scOf(t) * (t === 'hero' && KN.length > 1 ? 1.25 : 1); if (!groups.has(k)) groups.set(k, []); const o = { type: t, tank: tankOf(t), key: k, sc, US: sc * this.US, G: gaitOf(pk.kingdom, t, age), melee: close1(t), cls: UNITS[t].cls, big: ['cavalry', 'golem', 'galah', 'ogre', 'tiger', 'hero', 'mecha'].includes(t) ? 0.1 : 0 }; for (let i = 0; i < n; i++) Q.push(o); }
      const melee = Q.some(o => o.melee); Object.assign(st, { key, owner, boat: naval });
      // men who fell since the last picture
      const hurt = fighting || this.hurtAt && this.time - Math.max(this.hurtAt.get(hex) ?? -9, this.hurtAt.get(next) ?? -9) < 1.5; { const have = new Map(); for (const f of st.fig) { if (!have.has(f.key)) have.set(f.key, []); have.get(f.key).push(f); } st.fig = Q.map(o => { const f = have.get(o.key)?.shift() || {}; f.key = o.key; f.sc = o.sc; f.cls = o.cls; return f; }); if (hurt) for (const l of have.values()) for (const f of l) this.fall(st, f); }
      const foeId = onHex.get(fhex), foe = melee && foeId ? this.sqState.get(foeId) : null, ex = fhex >= 0 ? m.world(fhex) : null;
      const cl = way && st.col > 0 && nFig > 0 ? this.march.column(st, Q, HUGE) : null, cs = st.col * st.col * (3 - 2 * st.col), yk = [];
      work.push(() => {
      slots.forEach(([ox, oz], i) => {
        const F = st.fig[i], { type, sc, US, G, melee, big } = Q[i], list = groups.get(Q[i].key); let wx = st.x + ox * cos + oz * sin, wz = st.z - ox * sin + oz * cos, face = st.face, pitch = 0, close = false; if (cl) { const p = this.march.put(way, wd + cl[i][0] * (st.sg || 1), cl[i][1], _w); wx += (p[0] - wx) * cs; wz += (p[1] - wz) * cs; yk[i] = p[2]; }
        if (F.x === undefined || Math.hypot(F.x - st.x, F.z - st.z) > 3) { F.x = wx; F.z = wz; F.face = face; F.ph = Math.random(); }
        if (melee && ex) { // run up to a man of the other side and fight him
          let gx, gz, gap; const B = foe && foe.key.includes('|b_'), E = foe && foe.fig.length && foe.fig[i % foe.fig.length]; if (B) { const a = Math.atan2(st.x - ex[0], st.z - ex[1]) + ((i + 0.5) / nFig - 0.5) * 1.5, r = (foe.key.includes('laut') ? 0.98 : 0.74) + (i % 3) * 0.17; gx = ex[0] + Math.sin(a) * r; gz = ex[1] + Math.cos(a) * r; gap = 0.02; } else if (E && E.x !== undefined) { const side = Math.floor(i / foe.fig.length) * 0.9 * (i % 2 ? 1 : -1); gx = E.x + Math.cos(face) * side * 0.16; gz = E.z - Math.sin(face) * side * 0.16; gap = 0.125 + big * 0.8; } else { const a = face + Math.PI + ((i + 0.5) / nFig - 0.5) * 2.4, wall = this.walls.get(m.edge(hex, fhex)); if (wall) { const e = this.edgeAt(hex, fhex), c = ((i % 7) + 0.5) / 7 - 0.5; gx = e.x + e.ux * c * 0.9; gz = e.z + e.uz * c * 0.9; gap = 0.14 + Math.floor(i / 7) * 0.15 + big; } else { gx = ex[0] + Math.sin(a) * 0.58; gz = ex[1] + Math.cos(a) * 0.58; gap = 0.08 + big; } }
          const dx = gx - F.x, dz = gz - F.z, L = Math.hypot(dx, dz) || 1; wx = gx - dx / L * gap; wz = gz - dz / L * gap; if (Math.hypot(gx - st.x, gz - st.z) > 2.1) { wx = st.x + ox * cos + oz * sin; wz = st.z - ox * sin + oz * cos; } else { face = Math.atan2(dx, dz); close = L < gap + 0.12; if (B && close) face = Math.atan2(ex[0] - F.x, ex[1] - F.z); }
        }
        const mx = wx - F.x, mz = wz - F.z, ml = Math.hypot(mx, mz), step = moving && !melee ? Math.min(ml * (1 - Math.exp(-dt * 11)), way ? 3.8 * dt * (1 + 2 * Math.max(0, ml - 0.6)) : 9) : Math.min(ml, dt * (type === 'cavalry' ? 1.9 : 1.25)), run = ml > 0.03 && !moving; if (ml > 1e-4) { F.x += mx / ml * step; F.z += mz / ml * step; } const sp = dt > 0 ? step / dt : 0; if (!naval && !close && sp > 0.3 && ml > 0.02) face = Math.atan2(mx, mz); if (G) stride(F, step / US, dt, G); // the legs follow the distance really covered
        let df = face - F.face; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2; F.face += df * Math.min(1, dt * 11); wx = F.x; wz = F.z; face = F.face;
        let fwd = 0; let hit = 0; if (close) { const u = (this.time * (type === 'cavalry' || big ? 0.85 : 1.15) + F.ph) % 1; if (u >= 0.15 && u < 0.5 && !F.hit) { F.hit = true; this.FX.strike(type, F, US, age, pk.kingdom, owner, !foe); } else if (u < 0.15) F.hit = false; if (u < 0.34) { hit = Math.sin(u / 0.34 * Math.PI); pitch = hit * 0.12; if (!G) fwd = hit * 0.075; } else if (u < 0.5) pitch = -0.1 * Math.sin((u - 0.34) / 0.16 * Math.PI); } // strike, then lean back
        const rec = this.time - st.shot; if (rec < 0.35 && !melee) { pitch = -0.12 * Math.sin(rec / 0.35 * Math.PI); fwd = type === 'siege' ? -0.05 * Math.sin(rec / 0.35 * Math.PI) : 0; }
        if (type === 'dragon' && rec < 0.9) { pitch = 0; hit = Math.sin(rec / 0.9 * Math.PI) * 0.7; } if (moving && (type === 'golem' || type === 'dragon' || type === 'galah' || type === 'cavalry') && Math.random() < dt * (type === 'cavalry' ? 1.2 : 5)) this.puff(wx + (Math.random() - 0.5) * 0.2, F.y + 0.03 || 0, wz + (Math.random() - 0.5) * 0.2, 0xcdb98a, type === 'cavalry' ? 0.05 : 0.09, 0.6, 0.15);
        if (isBoss(type)) { const u = this.time - st.shot; F.wp = ((F.wp || 0) + dt * (type === 'b_garuda' ? 0.8 : 0.42)) % 1; F.wu = 0.6; F.wa = u < 0.6 ? -Math.sin(u / 0.6 * Math.PI) : 0.85; pitch = 0; fwd = 0; }
        const air = type === 'scout' && age >= 2; let bob = air ? 0.28 + Math.sin(this.time * 1.6 + id) * 0.05 : !G && !naval ? Math.sin(this.time * 2.2 + i) * 0.008 : 0; if (type === 'ghost' && pk.kingdom === 'ming') bob = Math.abs(Math.sin((F.wp || 0) * Math.PI * 2)) * 0.09 * (F.wa || 0); // stiff legs: it hops
        F.y = nFig > 1 && !naval && (slope || melee || run) ? Math.max(this.floor(wx, wz), st.y < -0.05 || this.dry(m.pick(wx, wz)) ? -9 : -0.05) : cl && cs > 0.5 ? Math.max(st.y, yk[i]) : st.y;
        if (type === 'hero' && nFig > 1) this.leads.push([wx, F.y, wz, face, owner]); list.push([wx + Math.sin(face) * fwd, F.y + bob + (naval ? Math.sin(this.time * 2 + i) * 0.01 : 0), wz + Math.cos(face) * fwd, face, owner, sc, pitch, 0, F.wp || 0, F.wu || 0.6, F.wa > 0.02 ? F.wa : -hit, F.wd || 0]);
      }); });
      const D = { q, x: st.x, y: st.y, z: st.z }; this.drawnSquads.push(D); // the number floats above the men, also when they run forward
      if (melee) work.push(() => { const L = st.fig; if (!L.length) return; let x = 0, z = 0; for (const f of L) { x += f.x; z += f.z; } D.lx = x / L.length * 0.8 + st.x * 0.2; D.lz = z / L.length * 0.8 + st.z * 0.2; });
    }
    for (const f of work) f(); for (const id of [...this.sqState.keys()]) if (!alive.has(id)) this.sqState.delete(id);
    this.dead = this.dead.filter(d => (d.t += dt) < 3.4); for (const d of this.dead) { if (!groups.has(d.key)) groups.set(d.key, []); const u = Math.min(1, d.t / 0.42); groups.get(d.key).push([d.x, d.y + 0.02 - Math.max(0, d.t - 2.6) * 0.12, d.z, d.face, d.owner, d.sc, -u * u * 1.5, d.side * u * 0.3]); }
    for (const [, g] of this.uGroups) { g.t.count = 0; g.f.count = 0; }
    for (const [key, list] of groups) {
      let g = this.uGroups.get(key);
      if (!g || g.cap < list.length) {
        if (g) { this.scene.remove(g.t); this.scene.remove(g.f); g.t.dispose(); g.f.dispose(); }
        const [k, t, a] = key.split('|'); const geo = unitGeometry(k, t, +a); const cap = Math.max(32, list.length * 2);
        const w = moveList(cap); g = { t: walkMesh(geo.tint, this.matWT, cap, w), f: walkMesh(geo.fixed, this.matWV, cap, w), cap, w };
        g.t.frustumCulled = false; g.f.frustumCulled = false; g.t.castShadow = g.f.castShadow = true; this.scene.add(g.t); this.scene.add(g.f); this.uGroups.set(key, g);
      }
      list.forEach(([x, y, z, face, owner, sc, pitch, roll, wp = 0, wu = 0.6, wa = 0, wd = 0], j) => { const A = g.w.array, o = j * 4; A[o] = wp; A[o + 1] = wu; A[o + 2] = wa; A[o + 3] = wd; q4.setFromAxisAngle(yAxis, face + (roll || 0)); if (pitch) q4.multiply(q5.setFromAxisAngle(xAxis, pitch)); const us = sc * this.US; m4.compose(v3.set(x, y, z), q4, s3.set(us, us, us)); g.t.setMatrixAt(j, m4); g.f.setMatrixAt(j, m4); g.t.setColorAt(j, this.pcol[owner]); });
      g.t.count = list.length; g.f.count = list.length; g.w.needsUpdate = g.t.instanceMatrix.needsUpdate = g.f.instanceMatrix.needsUpdate = true; if (g.t.instanceColor) g.t.instanceColor.needsUpdate = true;
    }
    this.leads.slice(0, 40).forEach(([x, y, z, face, o], j) => { m4.compose(v3.set(x - Math.sin(face) * 0.07 + Math.cos(face) * 0.05, y, z - Math.cos(face) * 0.07 - Math.sin(face) * 0.05), q4.setFromAxisAngle(yAxis, Math.sin(this.time * 1.4 + j) * 0.18), s3.setScalar(this.US)); this.leadPole.setMatrixAt(j, m4); this.leadFlag.setMatrixAt(j, m4); this.leadFlag.setColorAt(j, this.pcol[o]); }); for (const g of [this.leadPole, this.leadFlag]) { g.count = Math.min(40, this.leads.length); g.instanceMatrix.needsUpdate = true; if (g.instanceColor) g.instanceColor.needsUpdate = true; } // the hero carries the flag of the kingdom
    // selection rings
    let k = 0;
    for (const d of this.drawnSquads) if (this.selected.has(d.q[0]) && k < 64) { m4.makeScale(0.66, 1, 0.66).setPosition(d.x, d.y + 0.03, d.z); this.selMesh.setMatrixAt(k++, m4); }
    if (this.selBuilding) { const b = s.b.find(x => x[0] === this.selBuilding); if (b && b[10] !== undefined) { const p = this.place.get(b[0]); if (p) { m4.makeScale(0.62, 1, 0.62).setPosition(p.x, p.y + 0.03, p.z); this.selMesh.setMatrixAt(k++, m4); } } else if (b && !BIG.has(b[1])) { const [x, z] = m.world(b[3]); m4.makeTranslation(x, Math.max(m.height[b[3]], 0) + 0.03, z); this.selMesh.setMatrixAt(k++, m4); } }
    { const b = this.selBuilding && s.b.find(x => x[0] === this.selBuilding), on = !!b && BIG.has(b[1]); if (on && this.hotBig) { if (!this.selBig) { this.selBig = new THREE.Mesh(this.hotBig.geometry, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthTest: false, side: THREE.DoubleSide })); this.selBig.renderOrder = 5; this.scene.add(this.selBig); } const [x, z] = m.mid(b[1], b[3]); this.selBig.position.set(x, m.height[b[3]] + 0.04, z); } if (this.selBig) this.selBig.visible = on; }
    this.selMesh.count = k; this.selMesh.instanceMatrix.needsUpdate = true;
    // red rings: who can be attacked now. The one that was just chosen keeps a beating ring
    { let n = 0; const A = this.aimed && this.aimed.t > this.time ? this.aimed.id : 0; for (const d of this.drawnSquads) { const id = d.q[0], hot = id === A; if (n >= 64 || !hot && !(this.odds && this.odds.has(id))) continue; const c = hot ? 0.58 + 0.08 * Math.sin(this.time * 9) : 0.52; m4.makeScale(c, 1, c).setPosition(d.lx ?? d.x, d.y + 0.032, d.lz ?? d.z); this.foeMesh.setMatrixAt(n++, m4); } this.foeMesh.count = n; this.foeMesh.instanceMatrix.needsUpdate = true; }
  }
  ninjaHidden(q) {
    if (q[2] === 'ghost' && !this.meta.spectate) return this.ghostHidden(q);
    if (q[2] === 'minyak') { if (this.meta.spectate || !((this.fxOf.get(q[0]) || 0) & 64)) return false; for (const b of this.snap.b) if (b[1] === 'tiang' && b[5] >= 100 && this.allies.has(b[2]) && this.map.dist(b[3], q[3]) <= 2) return false; }
    else if (this.meta.spectate) return false; else if (this.meta.players[q[1]].kingdom === 'daiviet' && ((this.fxOf.get(q[0]) || 0) & 2048)); // Dai Viet in the trees
    else if (q[2] !== 'hero' || this.meta.players[q[1]].kingdom !== 'japan' || this.meta.spectate) return false;
    const m = this.map;
    for (const j of m.within(q[3], 1)) {
      for (const o of this.snap.s) if (o[3] === j && this.allies.has(o[1])) return false;
      for (const b of this.snap.b) if (m.on(b, j) && this.allies.has(b[2]) && (b[1] === 'menara' || b[1] === 'istana' || b[1] === 'kota')) return false;
    }
    return true;
  }

  // same rule as hiddenTo in sim.js: thieves show when they carry something, near a ward post, tower or town, or by my shaman
  ghostHidden(q) {
    if (!unitStats(this.meta.players[q[1]].kingdom, 'ghost').stealth || (this.fxOf.get(q[0]) || 0) & 8) return false; const m = this.map;
    for (const b of this.snap.b) if (this.allies.has(b[2]) && b[5] >= 100) { const r = b[1] === 'tiang' ? 2 : b[1] === 'menara' || BUILDINGS[b[1]].city ? 1 : -1; if (r > 0 && m.distF(b[1], b[3], q[3]) <= r) return false; }
    for (const s of this.snap.s) if (s[2] === 'shaman' && s[8] !== 'in' && this.allies.has(s[1]) && m.dist(s[3], q[3]) <= 3) return false; return true;
  }
  // smoke of ghosts and spells
  smoke(hex, color, n, spread = 0.5, size = 0.12, life = 1.2) { const [x, z] = this.map.world(hex), y = this.floor(x, z); for (let i = 0; i < n; i++) this.puff(x + (Math.random() - 0.5) * spread * 2, y + 0.05 + Math.random() * 0.4, z + (Math.random() - 0.5) * spread * 2, Array.isArray(color) ? color[i % color.length] : color, size * (0.7 + Math.random() * 0.6), life * (0.7 + Math.random() * 0.6), 0.35); }
  // cobras of the Mantravadi stand in a ring and sway
  drawCobras() {
    const L = (this.snap && this.snap.zn || []).filter(z => this.seen(z[0])); if (!L.length && !this.cobras) return;
    if (!this.cobras) { const k = new Kit(5); k.lathe(0x4a5a2a, 0, 0, 0, [[0.05, 0], [0.055, 0.014], [0.03, 0.024], [0.0006, 0.026]], 9); k.tube(0x5a6a32, [0.02, 0.012, 0], [0, 0.07, -0.01], 0.013, 0.012, 6); k.tube(0x5a6a32, [0, 0.07, -0.01], [0, 0.13, 0.012], 0.012, 0.011, 6); k.blob(0x6a7a3a, 0, 0.14, 0.012, 0.036, 0.036, 0.009); k.blob(0xc8b060, 0, 0.138, 0.02, 0.018, 0.026, 0.005); k.blob(0x4a5a2a, 0, 0.172, 0.026, 0.013, 0.011, 0.02); this.cobras = new THREE.InstancedMesh(k.geometry(), this.matV, 72); this.cobras.frustumCulled = false; this.cobras.castShadow = true; this.scene.add(this.cobras); }
    let n = 0; for (const [h, , left] of L) { const [x, z] = this.map.world(h); for (let i = 0; i < 9 && n < 72; i++) { const a = i / 9 * 6.283 + 0.3, X = x + Math.sin(a) * 0.72, Z = z + Math.cos(a) * 0.72, s = this.US * 1.15 * Math.min(1, left / 2 + 0.2); m4.compose(v3.set(X, Math.max(this.floor(X, Z), 0), Z), q4.setFromAxisAngle(yAxis, a + Math.sin(this.time * 2 + i * 1.7) * 0.35), s3.set(s, s * (1 + Math.sin(this.time * 3 + i) * 0.08), s)); this.cobras.setMatrixAt(n++, m4); } }
    this.cobras.count = n; this.cobras.visible = n > 0; this.cobras.instanceMatrix.needsUpdate = true;
  }
  stepSpirits(dt) {
    this.drawCobras(); this._sp = (this._sp || 0) - dt; if (this._sp > 0 || !this.snap) return; this._sp = 0.12;
    for (const b of this.snap.b) if (isLair(b[1]) && this.seen(b[3]) && Math.random() < 0.3) { const [x, z] = this.map.world(b[3]), c = { l_pokok: 0xa884ff, l_naga: 0xffa04a, l_emas: 0xffe06a, l_bunian: 0xffb8e8, l_batu: 0x7ae8c8, l_minyak: 0x7a6aa8, l_galah: 0xe4f0e4, l_duyung: 0x9af4ff }[b[1]]; if (c) this.puff(x + (Math.random() - 0.5) * 1.1, 0.15 + Math.random() * 0.5, z + (Math.random() - 0.5) * 1.1, c, 0.035, 1.6, 0.22); }
    for (const d of this.drawnSquads || []) {
      const f = this.fxOf.get(d.q[0]) || 0, gh = d.q[2] === 'ghost'; if (!f && !gh) continue; const p = (c, s, up) => this.puff(d.x + (Math.random() - 0.5) * 0.7, d.y + 0.08 + Math.random() * 0.25, d.z + (Math.random() - 0.5) * 0.7, c, s, 0.8, up);
      if (f & 64 && Math.random() < 0.5) p(Math.random() < 0.5 ? 0x1a1420 : 0x4a3a66, 0.05, 0.12); if (f & 16 && Math.random() < 0.6) p(0xffe27a, 0.035, 0.4); if (f & 1) p(Math.random() < 0.5 ? 0x7ad04a : 0x4a8a2a, 0.07, 0.35); if (f & 2) p(0xffd84a, 0.05, 0.5); if (f & 128 && Math.random() < 0.7) p(Math.random() < 0.6 ? 0xffb8d8 : 0xfff0b0, 0.045, 0.35); if (f & 256) { p(0xffffff, 0.05, -0.25); p(0xcfe6ff, 0.035, -0.2); } if (f & 512 && Math.random() < 0.25) p(0xb8e08a, 0.03, 0.3); if (f & 1024) p(Math.random() < 0.5 ? 0xffffff : 0x8aa8ff, 0.05, 0.6); if (f & 4) p(Math.random() < 0.5 ? 0xe8f8ff : 0x9ad8ff, 0.08, 0.1); if (gh && Math.random() < 0.35) p(0xb98aff, 0.045, 0.25); if (f & 8 && Math.random() < 0.4) p(0xffd02a, 0.035, 0.3);
    }
  }

  // ---------- homes of the bosses, night, trader ship, hidden weapon, trophies, great powers ----------
  makeWorld() {
    const m = this.map; this.homes = {}; const one = (g, x, y, z) => { const o = new THREE.Mesh(g, this.matV); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; this.scene.add(o); return o; };
    for (const k in m.sites) { const h = m.sites[k], [x, z] = m.world(h); this.homes[k] = one(homeModel(k), x, k === 'laut' ? -0.12 : m.height[h], z); this.homes[k].visible = false; if (k === 'ogre') this.waterMat.userData.hole.value.set(x, z, 3.95); }
    this.ship = one(traderModel(), 0, 0, 0); this.ship.visible = false; this.blade = one(relicModel(), 0, 0, 0); this.blade.scale.setScalar(1.5); this.blade.visible = false;
    { const L = leadModel(); this.leadPole = this.inst(L.fixed, this.matV, 40); this.leadFlag = this.inst(L.tint, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 40); this.leadPole.castShadow = this.leadFlag.castShadow = true; }
    this.trophy = BOSS_IDS.map(k => { const g = this.inst(trophyModel(k), this.matV, 24); g.castShadow = true; return g; });
    // warm light in every house at night
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,130,1)'); gr.addColorStop(0.35, 'rgba(255,170,70,.42)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(900), 3)); g.setDrawRange(0, 0); this.lamps = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 1.5, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, depthTest: false, ...SOFT })); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(900), 3)); this.lamps.frustumCulled = false; this.lamps.visible = false; this.scene.add(this.lamps);
    // the circle of torch light around palaces, towns, watchtowers and ward posts
    { const [ax, az] = m.world(0), [bx, bz] = m.world(m.nb(0)[0]); this.tileW = Math.hypot(ax - bx, az - bz); const pg = new THREE.PlaneGeometry(2, 2); pg.rotateX(-Math.PI / 2); this.torch = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: this.lamps.material.map, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, ...LIT, fog: false }), 120); this.torch.setColorAt(0, new THREE.Color()); this.torch.count = 0; this.torch.frustumCulled = false; this.torch.renderOrder = 1; this.torch.visible = false; this.scene.add(this.torch); }
    // meteor and storm
    this.rockM = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), new THREE.MeshBasicMaterial({ color: 0xff7a1a })); this.rockM.visible = false; this.scene.add(this.rockM);
    this.storm = new THREE.Group(); for (let i = 0; i < 11; i++) { const r = 0.1 + i * i * 0.0125, o = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.09, r, 0.42, 14, 1, true), new THREE.MeshLambertMaterial({ color: i % 2 ? 0xb8c4cc : 0x8794a0, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, flatShading: true })); o.position.y = 0.16 + i * 0.33; this.storm.add(o); } this.storm.visible = false; this.scene.add(this.storm);
    const P = []; for (let i = 0; i < 9; i++) { let a = i / 9 * Math.PI * 2, x = 0, z = 0, w = 0.09; for (let j = 0; j < 4; j++) { const b = a + (j % 2 ? 0.35 : -0.3), u = x + Math.cos(b) * 0.42, v = z + Math.sin(b) * 0.42, n = w * 0.62, q = [Math.sin(b), -Math.cos(b)]; P.push(x + q[0] * w, 0.05, z + q[1] * w, x - q[0] * w, 0.05, z - q[1] * w, u + q[0] * n, 0.05, v + q[1] * n, x - q[0] * w, 0.05, z - q[1] * w, u - q[0] * n, 0.05, v - q[1] * n, u + q[0] * n, 0.05, v + q[1] * n); x = u; z = v; w = n; } } const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.crack = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0x1a0f0a, transparent: true, side: THREE.DoubleSide, depthWrite: false })); this.crack.visible = false; this.scene.add(this.crack);
  }
  // called when the list of buildings changes: lamps and trophies
  layWorld() {
    const A = this.lamps.geometry.attributes.position; let n = 0, tn = 0; const count = this.trophy.map(() => 0), C = this.lamps.geometry.attributes.color, lit = this.snap.b.filter(b => b[5] >= 100 && b[10] === undefined && b[1] !== 'sawah').map(b => this.place.get(b[0])).filter(Boolean), crowd = (p, r) => { let k = 0; for (const o of lit) k += Math.max(0, 1 - Math.hypot(o.x - p.x, o.z - p.z) / r); return k; }, warm = new THREE.Color(); // where many houses stand together each lamp is weaker, so the glow stays soft
    for (const b of this.snap.b) { const p = this.place.get(b[0]); if (!p || b[5] < 100 || b[10] !== undefined) continue; if (n < 300 && b[1] !== 'sawah') { warm.setHex(0xffcf8a).multiplyScalar(0.5 / Math.sqrt(crowd(p, 3.4))); C.setXYZ(n, warm.r, warm.g, warm.b); } if (n < 300 && b[1] !== 'sawah') { const y = p.y + Math.min(0.5, p.top * 0.45); if (BIG.has(b[1])) { for (const [x, z] of b[1] === 'istana' ? [[-1.15, 0.05], [1.15, 0.05], [0, 0.5], [-0.46, 1.4], [0.46, 1.4], [0, -0.7]] : [[0, 0.7], [-0.7, 0], [0.7, 0], [0, 1.45]]) if (n < 300) { C.setXYZ(n, warm.r * 0.62, warm.g * 0.62, warm.b * 0.62); A.setXYZ(n++, p.x + x, p.y + 0.25, p.z + z); } } else A.setXYZ(n++, p.x, y, p.z); }
      const L = BUILDINGS[b[1]].light; if (L && tn < 120) { const w = (L + 0.6) * this.tileW * 1.25; m4.compose(v3.set(p.x, p.y + 0.06, p.z), q4.identity(), s3.set(w, 1, w)); let near = 0; for (const o of this.snap.b) if (BUILDINGS[o[1]].light && o[5] >= 100) { const u = this.place.get(o[0]); if (u) near += Math.max(0, 1 - Math.hypot(u.x - p.x, u.z - p.z) / (w * 1.3)); } this.torch.setColorAt(tn, warm.setHex(0xffb76a).multiplyScalar(1 / Math.max(1, near))); this.torch.setMatrixAt(tn++, m4); }
      const T = b[1] === 'istana' && this.snap.p[b[2]] && this.snap.p[b[2]][18]; if (!T) continue; let q = 0; T.forEach((v, i) => { for (let j = 0; j < Math.min(3, v); j++, q++) if (count[i] < 24) { m4.compose(v3.set(p.x - 0.52 + (q % 5) * 0.26, p.y, p.z + 0.78 - Math.floor(q / 5) * 0.2), q4.identity(), s3.set(0.95, 0.95, 0.95)); this.trophy[i].setMatrixAt(count[i]++, m4); } }); }
    this.torch.count = tn; this.torch.instanceMatrix.needsUpdate = true; if (this.torch.instanceColor) this.torch.instanceColor.needsUpdate = true; C.needsUpdate = true; A.needsUpdate = true; this.lamps.geometry.setDrawRange(0, n); this.trophy.forEach((g, i) => { g.count = count[i]; g.instanceMatrix.needsUpdate = true; });
  }
  stepWorld(dt, now) {
    this.stepRoofs();
    const s = this.snap, m = this.map; if (!s) return; const T = s.t + Math.min(1, (now - this.snapT) / 1000), k = this.nightOn ? nightAt(T) : 0; this.moon = this.moon || 0; const mo = this.moon + Math.max(-dt * 0.4, Math.min(dt * 0.4, (s.mn ? 1 : 0) - this.moon)), moved = mo !== this.moon; this.moon = mo;
    if (moved || Math.abs(k - this.dark) > 0.003 || k !== this.dark && (k === 0 || k === 1)) { this.dark = k; this.scene.background.lerpColors(SKY[0], SKY[1], k).lerp(MOONSKY, mo * k); this.scene.fog.color.copy(this.scene.background); this.sun.color.lerpColors(SUN[0], SUN[1], k); this.sun.intensity = 1.9 - k * 1.5 + mo * k * 0.6; this.hemi.color.lerpColors(AIR[0], AIR[1], k); this.hemi.intensity = 1.5 - k * 0.85; this.lamps.material.opacity = k; this.lamps.visible = k > 0.02; this.torch.material.opacity = k; this.torch.visible = k > 0.02; }
    const tr = s.tr; this.ship.visible = !!tr; if (tr) { // sails in from the edge of the map, waits, and leaves the same way
      const P = tr[6], n = P.length - 1, u = Math.max(0, Math.min(n, (T - tr[4]) * 0.9, (tr[5] - T) * 0.9)), i = Math.min(n - 1, Math.floor(u)), away = (tr[5] - T) * 0.9 < n; if (n > 0) { const [a, b] = m.world(P[i]), [c, d] = m.world(P[i + 1]), f = u - i, w = away ? -1 : 1; this.ship.position.set(a + (c - a) * f, -0.1 + Math.sin(this.time * 1.6) * 0.02, b + (d - b) * f); const g = Math.atan2((c - a) * w, (d - b) * w); let df = g - this.ship.rotation.y; while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2; this.ship.rotation.y += df * Math.min(1, dt * 2); this.ship.rotation.z = Math.sin(this.time * 1.3) * 0.04; } else { const [a, b] = m.world(P[0]); this.ship.position.set(a, -0.1, b); }
      this.ship.visible = this.meta.spectate || !!this.explored[m.pick(this.ship.position.x, this.ship.position.z)]; }
    const rl = s.rl, up = rl && rl[1] < 0 && this.seen(rl[0]); this.blade.visible = !!up; if (up) { const [x, z] = m.world(rl[0]); this.blade.position.set(x, this.floor(x, z), z); this.blade.rotation.y = this.time * 0.6; if (Math.random() < dt * 9) this.puff(x + (Math.random() - 0.5) * 0.5, this.floor(x, z) + 0.1 + Math.random() * 0.6, z + (Math.random() - 0.5) * 0.5, 0xffe27a, 0.035, 1.2, 0.3); }
    this.stepActs(dt);
  }
  // the three great powers. t = seconds until (minus) and after the hit
  stepActs(dt) {
    this.rockM.visible = this.storm.visible = this.crack.visible = false; if (!this.acts.length) return;
    for (const a of this.acts) {
      const t0 = a.t; a.t += dt; const t = a.t, hit = t0 < 0 && t >= 0, [x, z] = this.map.world(a.hex), y = this.floor(x, z), show = this.seen(a.hex), R = (n) => (Math.random() - 0.5) * n; if (!show) continue;
      if (t < 0 && Math.random() < dt * 14) { const b = Math.random() * 6.28; this.puff(x + Math.cos(b) * 0.95, y + 0.06, z + Math.sin(b) * 0.95, 0xff3a2a, 0.06, 0.7, 0.5); } // red ring: something is coming
      if (a.k === 'garuda') {
        if (t > -2.4 && t < 0) { const u = 1 + t / 2.4, q = u * u * 0.5 + u * 0.5; this.rockM.visible = true; this.rockM.position.set(x - 6 * (1 - q), y + 0.3 + 11 * (1 - q), z - 5 * (1 - q)); this.rockM.rotation.set(t * 5, t * 3, 0); const p = this.rockM.position; for (let i = 0; i < 3; i++) this.puff(p.x + R(0.6), p.y + 0.3 + R(0.5), p.z + R(0.6), [0xffd84a, 0xff8a2a, 0x5a4a44][i], 0.3, 0.8, 0.5); }
        if (hit) { this.shake = 1.6; const c = new THREE.Vector3(x, y + 0.3, z); this.spawnPuff(c, 0xfff2b0, 2.6, 0.5); this.spawnPuff(c.clone(), 0xff8a2a, 2, 0.9); for (let i = 0; i < 70; i++) { const b = Math.random() * 6.28, r = Math.random() * 1.9; this.puff(x + Math.cos(b) * r, y + 0.1 + Math.random() * 0.7, z + Math.sin(b) * r, [0xff8a2a, 0xffd84a, 0x5a504a, 0x8a7d6c][i % 4], 0.16 + Math.random() * 0.22, 0.9 + Math.random() * 1.4, 0.7); } }
        if (t > 0 && t < 5 && Math.random() < dt * 24) this.puff(x + R(2.2), y + 0.15, z + R(2.2), Math.random() < 0.6 ? 0xff8a2a : 0x4a4440, 0.12, 0.9, 0.7);
      } else if (a.k === 'laut') {
        if (t > -4.2 && t < 3.6) { const u = Math.min(1, (t + 4.2) / 1.6, (3.6 - t) / 1.2), g = this.storm, r = t < 0 ? 2.4 * -t / 4.2 : 0.9 * Math.sin(t * 2), b = t * 1.7; g.visible = true; g.position.set(x + Math.cos(b) * r, y - 0.05, z + Math.sin(b) * r); g.scale.set(u, 0.5 + u * 0.5, u); g.children.forEach((o, i) => { o.rotation.y = this.time * (9 - i * 0.45); o.position.x = Math.sin(this.time * 3 + i * 0.5) * 0.03 * i; o.position.z = Math.cos(this.time * 2.6 + i * 0.5) * 0.03 * i; }); for (let i = 0; i < 2; i++) { const c = Math.random() * 6.28, d = 0.3 + Math.random() * 0.9; this.puff(g.position.x + Math.cos(c) * d, y + 0.1 + Math.random() * 1.8, g.position.z + Math.sin(c) * d, [0xb8c4cc, 0x94623a, 0xdfe8ec][Math.floor(Math.random() * 3)], 0.07, 0.6, 1.1); } this.shake = Math.max(this.shake, 0.22 * u); }
        if (hit) { this.shake = 1; for (let i = 0; i < 60; i++) { const b = i * 0.7, r = i / 60 * 3.4; this.puff(x + Math.cos(b) * r, y + 0.1 + Math.random() * 0.9, z + Math.sin(b) * r, [0x94623a, 0xb8c4cc, 0xc09c60][i % 3], 0.13, 1.3 + Math.random(), 0.9); } }
      } else {
        if (t > -2 && t < 2.5) this.shake = Math.max(this.shake, t < 0 ? 0.3 + (t + 2) * 0.4 : 1.7 - t * 0.6); if (t > -0.3 && t < 14) { const c = this.crack; c.visible = true; c.position.set(x, y, z); c.scale.setScalar(Math.min(1.25, 0.2 + (t + 0.3) * 2.2)); c.material.opacity = Math.min(0.9, (14 - t) / 4); }
        if (t > -1.2 && t < 2 && Math.random() < dt * 45) { const b = Math.random() * 6.28, r = Math.random() * 3; this.puff(x + Math.cos(b) * r, y + 0.06, z + Math.sin(b) * r, 0xb8a27c, 0.16, 1.1, 0.35); }
        if (hit) for (let i = 0; i < 64; i++) { const b = i / 64 * 6.28 * 3, r = 0.6 + (i % 3) * 1.1; this.puff(x + Math.cos(b) * r, y + 0.08, z + Math.sin(b) * r, [0xa98d60, 0x8d8375, 0xcdb98a][i % 3], 0.24, 1.5, 0.4); }
      }
    }
    this.acts = this.acts.filter(a => a.t < 15);
  }
  // where the bosses sleep, with the time until they wake. The trader ship gets a sign too
  drawPlaces(ctx, proj, W, H) {
    if (this.dist > 34) return; ctx.save(); const sign = (x, y, z, ic, text, col) => { const [sx, sy, sz] = proj(x, y, z); if (sz > 1 || sx < -40 || sx > W + 40 || sy < -20 || sy > H + 20) return; ctx.font = '700 12px system-ui, "Segoe UI Emoji", sans-serif'; const t = ic + ' ' + text, w = ctx.measureText(t).width + 14; ctx.fillStyle = 'rgba(20,14,10,.84)'; roundRect(ctx, sx - w / 2, sy - 11, w, 22, 11); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(t, sx, sy + 1); };
    for (const [k, id, left] of this.snap.bs || []) { const h = this.map.sites[k]; if (id || left < 0 || h === undefined || !this.explored[h] && !this.meta.spectate) continue; const [x, z] = this.map.world(h); sign(x, Math.max(0, this.map.height[h]) + 0.75, z, BOSSES[k].icon, Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), '#c08aff'); }
    const tr = this.snap.tr; if (tr && this.ship.visible) sign(this.ship.position.x, 1.05, this.ship.position.z, tr[7] >= 0 ? '⛵' : '⛵ 🪙', tr[7] >= 0 ? '' : String(tr[3]), '#f2c230'); ctx.restore();
  }

  // ---------- labels ----------
  // a small pin above every roof that shows what the building is
  drawIcons(ctx, proj, W, H) {
    this.team = new Map(this.snap.cw || []); this.boon = 1 + 0.1 * this.snap.b.filter(b => b[1] === 'l_bunian' && b[2] === this.meta.me).length;
    this.pins = []; if (this.dist > 30) return; const R = this.dist < 14 ? 13 : this.dist < 21 ? 11 : 9, list = [];
    for (const b of this.snap.b) {
      const [id, type, owner, hex, , built] = b, ic = BLD_ICON[type], p = this.place.get(id); if (!ic || !p) continue;
      if (!this.allies.has(owner) && !this.explored[hex] && !this.meta.spectate) continue;
      const [sx, sy, sz] = proj(p.x, p.y + p.top * (built < 100 ? Math.max(0.45, built / 100) : 1) + 0.03, p.z); if (sz > 1 || sx < -20 || sx > W + 20 || sy < -10 || sy > H + 40) continue; list.push([sx, sy, sz, ic, owner, built, b]);
    }
    list.sort((a, b) => b[2] - a[2]); ctx.save(); ctx.font = Math.round(R * 1.22) + 'px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    const small = '700 ' + Math.max(9, Math.round(R * 0.88)) + 'px system-ui, sans-serif', big = ctx.font, me = this.meta.me;
    for (const [sx, sy0, , ic, owner, built, b] of list) {
      const hint = b[1] === 'balai' && owner === me && built >= 100 ? this.hint : null, pulse = hint && hint.go ? 0.5 + 0.5 * Math.sin(this.time * 4) : 0, sy = sy0 - pulse * 5, cy = sy - R - 5; this.pins.push([sx, cy, R, b[0]]);
      if (hint && hint.go) { ctx.globalAlpha = 0.35 + pulse * 0.4; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(sx, cy, R + 5 + pulse * 5, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = built < 100 ? 0.6 : 1; ctx.fillStyle = this.meta.players[owner].color; ctx.beginPath(); ctx.moveTo(sx - R * 0.55, cy + R * 0.75); ctx.lineTo(sx, sy); ctx.lineTo(sx + R * 0.55, cy + R * 0.75); ctx.fill();
      ctx.beginPath(); ctx.arc(sx, cy, R + 1.8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2b1d12'; ctx.beginPath(); ctx.arc(sx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(b[9] & 8 ? '😱' : ic, sx, cy + 1);
      const cp = def0(b[1]) && (this.snap.cp || []).find(c => c[0] === b[0]); if (cp) { ctx.lineWidth = 5; ctx.strokeStyle = '#1a120a'; ctx.beginPath(); ctx.arc(sx, cy, R + 5, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = this.meta.players[cp[1]].color; ctx.beginPath(); ctx.arc(sx, cy, R + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cp[2] / 100); ctx.stroke(); } // being taken
      ctx.font = small; const pill = (text, x, y, bg, fg, left) => { const w = ctx.measureText(text).width + 9, h = R * 1.35; ctx.fillStyle = bg; roundRect(ctx, left ? x : x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); ctx.fillStyle = fg; ctx.fillText(text, left ? x + w / 2 : x, y + 0.5); };
      if ((built < 100 || b[9] & 2) && this.allies.has(owner)) { const n = this.team.get(b[0]) || 0, none = b[9] & 16; ctx.globalAlpha = none ? 0.75 + 0.25 * Math.sin(this.time * 5) : 1; ctx.font = '800 ' + Math.max(12, R) + 'px system-ui, "Segoe UI Emoji", sans-serif'; if (n || none) pill('👷 ' + n + (this.dist < 17 ? '/' + crewMax(b[1]) : ''), sx, cy - R - 27, none ? '#d23a2e' : '#f2c230', none ? '#fff' : '#241806'); ctx.globalAlpha = 1; } // who builds here. Red: nobody
      if (built < 100 || !this.allies.has(owner)) { ctx.font = big; continue; } ctx.font = small; let lift = 0; const def = BUILDINGS[b[1]];
      if (def.slots) { // villagers working here: green = full, yellow = room for more, red = nobody
        const n = b[6], text = n + '/' + def.slots, fs = Math.max(13, Math.round(R * 1.25)), h = fs + 8, ic2 = this.dist < 17 ? Math.round(fs * 0.95) : 0; ctx.font = '800 ' + fs + 'px system-ui, sans-serif'; const w = ctx.measureText(text).width + ic2 + 17, x = sx - w / 2, y = cy - R - h - 2; lift = h + 3;
        ctx.fillStyle = '#1a120a'; roundRect(ctx, x - 2, y - 2, w + 4, h + 4, h / 2 + 2); ctx.fill(); const g = n >= def.slots, col = g ? '#2f8a3e' : n ? '#f2c230' : '#d23a2e', ink = n && !g ? '#241806' : '#fff'; ctx.fillStyle = col; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
        ctx.fillStyle = ink; const px = x + 6 + ic2 / 2, py = y + h / 2; if (ic2) { ctx.beginPath(); ctx.arc(px, py - ic2 * 0.24, ic2 * 0.24, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(px, py + ic2 * 0.46, ic2 * 0.42, Math.PI, 0); ctx.fill(); } ctx.fillText(text, x + 9 + ic2 + (w - ic2 - 15) / 2, py + 1); ctx.font = small;
      }
      if (hint) { if (hint.go) pill('⬆ ' + hint.text, sx, cy - R - 14, '#ffd84a', '#2b1d12'); else if (hint.prog >= 0) { ctx.strokeStyle = '#6ab8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, cy, R + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hint.prog); ctx.stroke(); } }
      if (def.prod && b[6] && owner === me && this.dist < 22) { const k = Object.keys(def.prod)[0], ph = (this.time + b[0] * 0.7) % 4, me2 = this.snap.p[owner], n = (makes(this.meta.players[owner].kingdom, b[1], b[6], me2[2], me2[7][RESEARCH_IDS.indexOf('trade')], this.boon, extraOf(this.meta.players[owner].kingdom, b[1], this.map, b[3], this.snap.p.filter(p => p[1]).length - 2))[k] || 0) * 4; if (ph < 2.4 && !(b[9] & 8)) { const u = Math.min(1, ph / 0.5, (2.4 - ph) / 0.9); ctx.globalAlpha = u * u * (3 - 2 * u); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,14,8,.85)'; ctx.fillStyle = { food: '#ffe27a', wood: '#f0b878', gold: '#ffd02a', iron: '#cfd8e4' }[k]; const tx = '+' + Math.max(1, Math.round(n)) + ' ' + ic; ctx.strokeText(tx, sx, cy - R - 10 - lift - ph * 9); ctx.fillText(tx, sx, cy - R - 10 - lift - ph * 9); } }
      ctx.font = big;
    }
    ctx.restore();
  }
  drawLabels(groupOf) {
    const ctx = this.octx; const W = window.innerWidth, H = window.innerHeight;
    ctx.clearRect(0, 0, W, H); if (!this.snap) return;
    ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const proj = (x, y, z) => { v3.set(x, y, z).project(this.cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z]; };
    const zoomOk = this.dist < 30, m2 = this.map;
    this.drawIcons(ctx, proj, W, H); this.drawPlaces(ctx, proj, W, H);
    if (this.dist < 16) for (const p of this.life.pickList) if (p.w.o === this.meta.me && !p.w.job && !p.w.path.length) { const [sx, sy] = proj(p.x, p.y + 0.36, p.z); ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2a1c08'; ctx.fillText('z', sx, sy - 0.5); } // villager without a job
    if (this.gain) { this.gain = this.gain.filter(g => this.time - g.t < 1.6); for (const g of this.gain) { const [wx, wz] = m2.world(g.hex), u = this.time - g.t, [sx, sy, sz] = proj(g.x ?? wx, 0.95, g.z ?? wz); if (sz > 1) continue; ctx.save(); ctx.globalAlpha = Math.min(1, (1.6 - u) * 2); ctx.font = '800 15px system-ui, "Segoe UI Emoji", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,14,8,.85)'; ctx.fillStyle = g.own ? '#a8f088' : '#ff8a7a'; const tx = (g.own ? '+' : '−') + g.n + ' ' + RES_ICON[g.k]; ctx.strokeText(tx, sx, sy - 14 - u * 16); ctx.fillText(tx, sx, sy - 14 - u * 16); ctx.restore(); } } // what a thief takes
    const mine = d => d.q[1] === this.meta.me ? 1 : 0;
    for (const d of (this.drawnSquads || []).slice().sort((a, b) => mine(a) - mine(b))) { // my own on top
      const q = d.q; const [sx, sy, sz] = proj(d.lx ?? d.x, d.y + (TALL[q[2]] ? TALL[q[2]] : q[2] === 'mecha' ? 0.86 : q[2] === 'ghost' ? (this.meta.players[q[1]].kingdom === 'melaka' ? 0.42 : 0.66) : q[2] === 'shaman' ? 0.56 : q[2] === 'scout' ? 0.75 : 0.42), d.lz ?? d.z); if (sz > 1 || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) { d.sx = undefined; continue; } d.sx = sx; d.sy = sy;
      const od = this.odds && this.odds.get(q[0]), chance = x => { if (od === undefined) return; ctx.font = '800 11px system-ui, sans-serif'; const t = od + '%', w = ctx.measureText(t).width + 8; ctx.fillStyle = 'rgba(20,14,8,.9)'; roundRect(ctx, x, sy - 9, w + 2, 18, 9); ctx.fill(); ctx.fillStyle = od >= 50 ? '#2f8a3e' : '#c8321f'; roundRect(ctx, x + 1, sy - 8, w, 16, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, x + 1 + w / 2, sy + 0.5); ctx.font = '600 10px system-ui, sans-serif'; };
      const col = this.meta.players[q[1]].color; const txt = q[2] === 'boat' ? (this.allies.has(q[1]) ? '⛵ ' + (q[13] || 0) + '/' + boatCap(this.meta.players[q[1]].kingdom) : '⛵') : q[2] === 'wagon' ? '🏰' : q[2] === 'scout' && q[13] && this.allies.has(q[1]) ? '👁 ' + q[6] : q[2] === 'shaman' ? '🔮' : q[2] === 'ghost' ? '👻 ' + q[6] : q[2] === 'dragon' ? '🐉' : q[2] === 'golem' ? '🗿' : q[2] === 'galah' ? '🎋' : q[2] === 'duyung' ? '🧜 ' + q[6] : q[2] === 'ogre' ? '👹' : isBoss(q[2]) ? BOSSES[UNITS[q[2]].boss].icon : (this.dist < 17 && this.mix && this.mix.has(q[0]) ? this.mix.get(q[0]).map(x => MIX_ICON[x[0]]).join('') + ' ' : '') + q[6];
      if (isBoss(q[2])) { ctx.save(); ctx.font = '22px system-ui, "Segoe UI Emoji", sans-serif'; ctx.fillText(txt, sx, sy - 16); ctx.restore(); ctx.fillStyle = '#160c08'; ctx.fillRect(sx - 41, sy - 3, 82, 9); ctx.fillStyle = q[7] > 50 ? '#e8483a' : q[7] > 25 ? '#f08a24' : '#ffd84a'; ctx.fillRect(sx - 39.5, sy - 1.5, 79 * q[7] / 100, 6); chance(sx + 45); continue; }
      const fl = this.fxOf.get(q[0]) || 0, g = groupOf ? groupOf(q[0]) : 0, mark = (fl & 1 ? '☠' : '') + (fl & 2 ? '🛡' : '') + (fl & 4 ? '❄' : '') + (fl & 16 ? '✨' : '') + (fl & 32 ? '😨' : '') + (fl & 64 ? '🌑' : '') + (fl & 128 ? '🌸' : '') + (fl & 256 ? '🌨' : '') + (fl & 512 ? '🫘' : '') + (fl & 1024 ? '⚡' : '') + (fl & 2048 && this.allies.has(q[1]) ? '🌿' : '') + (fl & 8 ? RES_ICON[unitStats(this.meta.players[q[1]].kingdom, 'ghost').steal] || '💰' : '');
      if (mine(d)) { this.armyFlag(ctx, sx, sy, txt, g, col, q, mark, fl); continue; }
      const w = Math.max(18, ctx.measureText(txt).width + 8) + (g ? 12 : 0); chance(sx + w / 2 + 3);
      ctx.fillStyle = 'rgba(20,16,12,0.78)'; roundRect(ctx, sx - w / 2, sy - 8, w, 16, 8); ctx.fill(); if (!this.allies.has(q[1])) { ctx.strokeStyle = '#ff5a48'; ctx.lineWidth = 1.2; ctx.stroke(); }
      ctx.fillStyle = col; roundRect(ctx, sx - w / 2, sy - 8, 5, 16, 3); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(txt, sx + (g ? -4 : 2), sy + 0.5);
      if (g) { ctx.fillStyle = '#f2c230'; ctx.fillText(String(g), sx + w / 2 - 8, sy + 0.5); }
      if (mark) { ctx.font = '700 15px system-ui, "Segoe UI Emoji", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,14,8,.85)'; ctx.fillStyle = fl & 1 ? '#8ff05a' : fl & 4 ? '#bfeaff' : '#ffd84a'; ctx.strokeText(mark, sx, sy - 18); ctx.fillText(mark, sx, sy - 18); ctx.font = '600 10px system-ui, sans-serif'; }
      if (zoomOk && q[7] < 100) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(sx - 12, sy + 9, 24, 3); ctx.fillStyle = q[7] > 50 ? '#7dde6a' : q[7] > 25 ? '#f2c230' : '#e85a4a'; ctx.fillRect(sx - 12, sy + 9, 24 * q[7] / 100, 3); }
    }
    for (const b of this.snap.b) {
      const [id, type, owner, hex, hp, built, , queue, qp, hit] = b;
      if (!this.allies.has(owner) && !this.explored[hex] && !this.meta.spectate) continue;
      if (hp >= 100 && built >= 100 && !(this.allies.has(owner) && queue.length)) continue;
      const pl = this.place.get(id), [x, z] = pl ? [pl.x, pl.z] : this.map.world(hex); const [sx, sy, sz] = proj(x, Math.max(this.map.height[hex], 0) + (this.place.get(id)?.top ?? 0.8) + 0.03, z); if (sz > 1 || sx < -30 || sx > W + 30 || sy < -30 || sy > H + 30) continue;
      if (built < 100) { bar(ctx, sx, sy + 3, 34, built / 100, '#f2c230'); }
      else if (hp < 100) { bar(ctx, sx, sy, 34, hp / 100, hp > 50 ? '#7dde6a' : '#e85a4a'); }
      if (built >= 100 && this.allies.has(owner) && queue.length && owner === this.meta.me) bar(ctx, sx, sy + 5, 34, qp, '#6ab8ff');
    }
  }

  // the flag over my own army: my colour, big, with the number of its banner. Red light around it = in a fight
  armyFlag(ctx, sx, sy, txt, g, col, q, mark, fl) {
    const small = q[2] === 'scout' || q[2] === 'wagon', h = small ? 17 : 22, war = this.war && this.war.has(q[0]), on = this.selected.has(q[0]), y = sy - h / 2 - 1; ctx.font = `800 ${small ? 11 : 14}px system-ui, "Segoe UI Emoji", sans-serif`; const gw = g ? 18 : 0, w = Math.max(24, ctx.measureText(txt).width + 14) + gw, x = sx - w / 2, n = parseInt(col.slice(1), 16), ink = (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 > 140 ? '#1d1208' : '#fff';
    ctx.fillStyle = 'rgba(20,14,8,.9)'; ctx.beginPath(); ctx.moveTo(sx - 5, y + h - 1); ctx.lineTo(sx, y + h + 6); ctx.lineTo(sx + 5, y + h - 1); ctx.fill();
    if (war) { const k = 0.5 + 0.5 * Math.sin(this.time * 8); ctx.strokeStyle = `rgba(255,42,26,${0.55 + 0.45 * k})`; ctx.lineWidth = 7 + k * 4; roundRect(ctx, x, y, w, h, 6); ctx.stroke(); }
    ctx.fillStyle = col; roundRect(ctx, x, y, w, h, 6); ctx.fill(); ctx.strokeStyle = on ? '#fff' : 'rgba(20,14,8,.9)'; ctx.lineWidth = on ? 3 : 2; ctx.stroke();
    if (g) { ctx.fillStyle = '#1d140c'; roundRect(ctx, x + 1, y + 1, gw, h - 2, 5); ctx.fill(); ctx.fillStyle = '#ffd84a'; ctx.fillText(String(g), x + 1 + gw / 2, y + h / 2 + 1); }
    ctx.fillStyle = ink; ctx.fillText(txt, x + gw + (w - gw) / 2, y + h / 2 + 1);
    if (q[7] < 100) { const by = y + h + 3; ctx.fillStyle = 'rgba(10,6,4,.85)'; ctx.fillRect(x, by - 1, w, 6); ctx.fillStyle = q[7] > 50 ? '#7dde6a' : q[7] > 25 ? '#f2c230' : '#e85a4a'; ctx.fillRect(x + 1, by, (w - 2) * q[7] / 100, 4); }
    if (mark) { ctx.font = '700 15px system-ui, "Segoe UI Emoji", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,14,8,.85)'; ctx.fillStyle = fl & 1 ? '#8ff05a' : fl & 4 ? '#bfeaff' : '#ffd84a'; ctx.strokeText(mark, sx, y - 9); ctx.fillText(mark, sx, y - 9); } ctx.font = '600 10px system-ui, sans-serif';
  }
  frame(dt, groupOf) {
    this.time += dt; clock.value = this.time % 3600; const now = performance.now();
    this.stepLook(dt);
    if (this.yawGoal !== null) { const d = this.yawGoal - this.yaw; if (Math.abs(d) < 0.002) { this.yaw = this.yawGoal; this.yawGoal = null; } else this.yaw += d * Math.min(1, dt * 9); }
    this.shake *= Math.exp(-dt * 1.7); this.updateCamera(); this.layoutSquads(dt, now); this.stepWorld(dt, now); this.stepSea(this.time); this.stepFx(dt); if (this.snap) { this.stepBattle(dt); this.drawRally(); this.drawHot(); } this.edges.step(dt, this.selected.size > 0, this.time, this.dark || 0); this.FX.step(dt); this.life.frame(dt); this.clock.value = this.time;
    this.cullBuildings(); this.followSun(dt);
    this.r.render(this.scene, this.cam);
    this.drawLabels(groupOf);
  }
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function bar(ctx, x, y, w, f, col) { ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(x - w / 2 - 1, y - 2, w + 2, 5); ctx.fillStyle = col; ctx.fillRect(x - w / 2, y - 1, w * Math.max(0, Math.min(1, f)), 3); }
