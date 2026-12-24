// Nusantara: Age of Kingdoms - game data (stats, buildings, research, kingdoms)
// Pure data, used by the simulation (host) and the UI (all clients).

export const RES = ['food', 'wood', 'gold', 'iron', 'spice'];
export const RES_NAMES = {
  food: ['Makanan', 'Food'], wood: ['Kayu', 'Wood'], gold: ['Emas', 'Gold'],
  iron: ['Besi', 'Iron'], spice: ['Rempah', 'Spices'],
};

export const AGES = [
  { id: 0, name: 'Kerajaan', en: 'Kingdom Age' },
  { id: 1, name: 'Kesultanan', en: 'Sultanate Age' },
  { id: 2, name: 'Mesiu', en: 'Gunpowder Age' },
  { id: 3, name: 'Suria', en: 'Sun Age' },
];
// cost and time to go FROM age i to i+1
export const AGE_UP = [
  { cost: { food: 300, wood: 250, gold: 150 }, time: 30 },
  { cost: { food: 600, wood: 500, gold: 400, iron: 100, spice: 80 }, time: 45 },
  { cost: { food: 1000, wood: 800, gold: 900, iron: 300, spice: 200 }, time: 60 },
];
export const AGE_UNIT_MULT = [1, 1.3, 1.7, 2.4];   // hp and attack
export const AGE_PROD_MULT = [1, 1.15, 1.3, 1.5];  // building output
export const AGE_BLD_HP = [1, 1.3, 1.7, 2.2];
export const AGE_UNIT_COST = [1, 1.2, 1.45, 1.8];

export const TERRAIN = {
  sea:      { name: 'Laut', en: 'Sea', water: true, pass: false, cost: 1 },
  shallow:  { name: 'Sungai', en: 'River ford', water: true, pass: true, cost: 2 },
  plains:   { name: 'Padang', en: 'Plains', pass: true, cost: 1 },
  forest:   { name: 'Hutan', en: 'Forest', pass: true, cost: 1.5 },
  jungle:   { name: 'Rimba', en: 'Jungle', pass: true, cost: 1.5 },
  hills:    { name: 'Bukit', en: 'Hills', pass: true, cost: 1.5 },
  mountain: { name: 'Gunung', en: 'Mountain', pass: false, cost: 1 },
};

// ---------- units ----------
// cls: counter class. hp/atk are per soldier. speed = hexes per second.
export const UNITS = {
  rakyat:  { cls: 'none', hp: 5, atk: 0, range: 0, speed: 1, sight: 1 }, // not a squad unit (pool)
  scout:   { cls: 'scout', hp: 8, atk: 0.3, range: 1, speed: 1.6, sight: 4, pop: 1, cost: { food: 40 }, time: 6, max: 1, at: 'istana' },
  sword:   { cls: 'sword', hp: 12, atk: 1.2, range: 1, speed: 0.8, sight: 2, pop: 1, cost: { food: 15, gold: 8 }, time: 1.4, at: 'berek' },
  spear:   { cls: 'spear', hp: 10, atk: 1.0, range: 1, speed: 0.8, sight: 2, pop: 1, cost: { food: 12, wood: 8 }, time: 1.2, at: 'berek' },
  archer:  { cls: 'archer', hp: 7, atk: 0.9, range: 2, speed: 0.8, sight: 3, pop: 1, cost: { food: 10, wood: 12 }, time: 1.3, at: 'panah' },
  cavalry: { cls: 'cavalry', hp: 14, atk: 1.3, range: 1, speed: 1.4, sight: 3, pop: 1, cost: { food: 25, gold: 15 }, time: 1.8, at: 'kandang' },
  siege:   { cls: 'siege', hp: 30, atk: 2.5, range: 2, speed: 0.45, sight: 2, pop: 2, cost: { wood: 60, iron: 30 }, time: 6, at: 'pandai', maxSquad: 5 },
  ship:    { cls: 'ship', hp: 40, atk: 2.0, range: 2, speed: 1.2, sight: 3, pop: 2, cost: { wood: 80, gold: 30 }, time: 7, at: 'pelabuhan', maxSquad: 5, naval: true },
  hero:    { cls: 'hero', hp: 160, atk: 9, range: 1, speed: 1.0, sight: 3, pop: 3, cost: { food: 200, gold: 300 }, time: 20, at: 'istana', max: 1, maxSquad: 1 },
  mecha:   { cls: 'mecha', hp: 500, atk: 16, range: 2, speed: 0.6, sight: 3, pop: 8, cost: { iron: 300, gold: 300, spice: 100 }, time: 30, at: 'pandai', max: 1, maxSquad: 1 },
};
export const MAX_SQUAD = 25;
export const SQUAD_TYPES = ['sword', 'spear', 'archer', 'cavalry', 'siege', 'ship', 'scout', 'hero', 'mecha'];

// attacker cls -> defender cls -> multiplier
export function counterMult(a, d) {
  if (a === 'spear' && d === 'cavalry') return 2;
  if (a === 'cavalry' && d === 'archer') return 2;
  if (a === 'archer' && d === 'spear') return 2;
  if (a === 'siege') return 0.4; // vs units
  return 1;
}

// ---------- buildings ----------
// on: allowed terrain. slots: max Rakyat. prod: per Rakyat per second.
export const BUILDINGS = {
  istana:   { name: 'Istana', en: 'Palace', hp: 1500, cost: {}, time: 0, slots: 0, pop: 10, sight: 3, shoot: { range: 1, dps: 5 }, on: ['plains'], start: true, city: true },
  rumah:    { name: 'Rumah', en: 'House', hp: 200, cost: { wood: 40 }, time: 8, pop: 8, on: ['plains', 'hills', 'jungle'] },
  sawah:    { name: 'Sawah', en: 'Rice field', hp: 150, cost: { wood: 40 }, time: 10, slots: 5, prod: { food: 0.6 }, on: ['plains'] },
  jeti:     { name: 'Jeti Nelayan', en: 'Fishing pier', hp: 150, cost: { wood: 50 }, time: 10, slots: 3, prod: { food: 0.65 }, on: ['plains', 'jungle', 'forest', 'hills'], coast: true },
  kayu:     { name: 'Kem Kayu', en: 'Lumber camp', hp: 150, cost: { food: 30, wood: 20 }, time: 10, slots: 5, prod: { wood: 0.5 }, on: ['forest'] },
  emas:     { name: 'Lombong Emas', en: 'Gold mine', hp: 250, cost: { wood: 80 }, time: 14, slots: 4, prod: { gold: 0.35 }, on: ['hills'], deposit: 'gold' },
  besi:     { name: 'Lombong Besi', en: 'Iron mine', hp: 250, cost: { wood: 80, gold: 20 }, time: 14, slots: 4, prod: { iron: 0.3 }, on: ['hills'], deposit: 'iron', req: { trade: 1 } },
  rempah:   { name: 'Kebun Rempah', en: 'Spice garden', hp: 150, cost: { wood: 60, gold: 20 }, time: 12, slots: 4, prod: { spice: 0.25 }, on: ['jungle'], req: { trade: 1 } },
  pasar:    { name: 'Pasar', en: 'Market', hp: 300, cost: { wood: 100, gold: 30 }, time: 16, passive: { gold: 0.5 }, on: ['plains', 'hills', 'jungle'], req: { trade: 1 } },
  kota:     { name: 'Kota', en: 'New town', hp: 800, cost: { food: 100, wood: 150, gold: 50 }, time: 25, pop: 5, sight: 3, shoot: { range: 1, dps: 3 }, on: ['plains', 'hills', 'jungle'], req: { civic: 1 }, city: true },
  balai:    { name: 'Balai Ilmu', en: 'Hall of learning', hp: 400, cost: { wood: 100, gold: 40 }, time: 15, on: ['plains', 'hills', 'jungle'], max: 1 },
  berek:    { name: 'Berek', en: 'Barracks', hp: 400, cost: { wood: 80 }, time: 14, on: ['plains', 'hills', 'jungle'] },
  panah:    { name: 'Rumah Panah', en: 'Archery range', hp: 350, cost: { wood: 80, food: 20 }, time: 14, on: ['plains', 'hills', 'jungle', 'forest'] },
  kandang:  { name: 'Kandang', en: 'Stable', hp: 400, cost: { wood: 100, gold: 40 }, time: 16, on: ['plains', 'hills'], req: { mil: 1 } },
  pandai:   { name: 'Pandai Besi', en: 'Blacksmith', hp: 450, cost: { wood: 120, gold: 60 }, time: 18, on: ['plains', 'hills', 'jungle'], req: { mil: 2 } },
  pelabuhan:{ name: 'Pelabuhan', en: 'Dock', hp: 450, cost: { wood: 120 }, time: 16, slots: 3, prod: { food: 0.5 }, on: ['plains', 'jungle', 'forest', 'hills'], coast: true, req: { sci: 1 } },
  menara:   { name: 'Menara', en: 'Watchtower', hp: 400, cost: { wood: 60, gold: 20 }, time: 12, sight: 4, shoot: { range: 2, dps: 3 }, on: ['plains', 'hills', 'jungle', 'forest'], req: { sci: 1 } },
  kubu:     { name: 'Kubu', en: 'Palisade', hp: 300, cost: { wood: 20 }, time: 5, on: ['plains', 'hills', 'jungle', 'forest'], wall: true },
  pintu:    { name: 'Pintu Kota', en: 'Town gate', hp: 500, cost: { wood: 60 }, time: 8, on: ['plains', 'hills', 'jungle', 'forest'], wall: true, gate: true },
  wonder:   { name: 'Keajaiban', en: 'Wonder', hp: 3000, cost: { food: 800, wood: 800, gold: 800, iron: 200, spice: 200 }, time: 90, pop: 20, on: ['plains'], req: { sci: 2 }, minAge: 2, max: 1 },
};
export const BUILD_ORDER = ['rumah', 'sawah', 'kayu', 'emas', 'jeti', 'balai', 'berek', 'panah', 'kandang', 'pasar', 'besi', 'rempah', 'kota', 'menara', 'pelabuhan', 'pandai', 'kubu', 'pintu', 'wonder'];

// what each building trains
export const TRAINS = {
  istana: ['rakyat', 'scout', 'hero'], kota: ['rakyat'], berek: ['sword', 'spear'], panah: ['archer'],
  kandang: ['cavalry'], pandai: ['siege', 'mecha'], pelabuhan: ['ship'],
};
export const RAKYAT = { cost: { food: 30 }, time: 2.5, pop: 1 };

// ---------- research ----------
export const RESEARCH = {
  mil:   { name: 'Ketenteraan', en: 'Military', lv: ['Kandang (stable)', 'Pandai Besi + hero', 'Giant mecha (Sun Age)'], fx: '+10% soldier health per level' },
  civic: { name: 'Pentadbiran', en: 'Civic', lv: ['Kota (new towns)', '+1 border range', '+1 border range'], fx: '+1 town and +10 population per level' },
  trade: { name: 'Perdagangan', en: 'Commerce', lv: ['Pasar, iron mine, spice garden', 'Better trade', 'Best trade'], fx: '+10% resource output per level' },
  sci:   { name: 'Sains', en: 'Science', lv: ['Menara + Pelabuhan', 'Wonder (Gunpowder Age)', '+1 sight'], fx: '-15% research and age-up time per level' },
};
export const RESEARCH_IDS = ['mil', 'civic', 'trade', 'sci'];
export function researchCost(level) { // level being researched: 1..3
  const c = { food: 70 * level, wood: 70 * level, gold: 50 * level };
  if (level >= 2) c.spice = 25 * (level - 1);
  if (level >= 3) c.iron = 60;
  return c;
}
export function researchTime(level) { return 15 + 10 * level; }

// ---------- kingdoms ----------
const UNIT_EN = { sword: 'Swordsmen', spear: 'Spearmen', archer: 'Archers', cavalry: 'Cavalry', siege: 'Siege', ship: 'Warship', scout: 'Scout', hero: 'Hero', mecha: 'Mecha', rakyat: 'Villager' };
export function unitEn(t) { return UNIT_EN[t]; }

export const KINGDOMS = {
  melaka: {
    name: 'Kesultanan Melaka', en: 'Melaka Sultanate', color: '#f2c230',
    bonus: 'Trade port: Pasar and spices +30% gold, cheaper Pelabuhan',
    units: { sword: 'Pendekar Silat', spear: 'Tombak', archer: 'Pemanah', cavalry: 'Pasukan Berkuda', siege: 'Lela Rentaka', ship: 'Lancang', scout: 'Peninjau', hero: 'Hang Tuah', mecha: 'Garuda-Keris', rakyat: 'Rakyat' },
    unitNote: { sword: 'dodges 20% of arrows', archer: '+1 range from forest/jungle', hero: 'nearby squads +25% attack' },
    bld: {},
    wonder: 'Grand Istana Melaka',
    look: { wall: 0xc08d56, roof: 0x5a3820, trim: 0xd9a63a, cloth: 0x2b2b2b, skin: 0xc48a5a, accent: 0xf2c230 },
  },
  ayutthaya: {
    name: 'Kerajaan Ayutthaya', en: 'Ayutthaya Kingdom', color: '#d23a2e',
    bonus: 'Rice kingdom: Sawah +25% food, elephants train faster',
    units: { sword: 'Krabi-Krabong', spear: 'Thuan Yao', archer: 'Nak Thanu', cavalry: 'Chang Suek', siege: 'Chang Krathung', ship: 'Ruea Rob', scout: 'Sod Naem', hero: 'Naresuan', mecha: 'Iron Elephant', rakyat: 'Phrai' },
    unitNote: { sword: 'fast hits', cavalry: 'war elephant: slow, very strong', hero: 'on an elephant, enemies nearby -20% attack' },
    bld: { istana: 'Wang Luang', rumah: 'Ruean Thai', sawah: 'Na Khao', pasar: 'Talat', kota: 'Mueang', kandang: 'Phaniat', pelabuhan: 'Tha Ruea', menara: 'Pom', pintu: 'Pratu Mueang' },
    wonder: 'Royal Palace of Ayutthaya',
    look: { wall: 0xf0e6d2, roof: 0xa8322a, trim: 0xe0b040, cloth: 0x9b2420, skin: 0xc08a5c, accent: 0xd23a2e },
  },
  japan: {
    name: 'Sengoku Nihon', en: 'Sengoku Japan', color: '#3a5fc8',
    bonus: 'Bushido: +15% attack when a squad is under half strength',
    units: { sword: 'Samurai', spear: 'Ashigaru Yari', archer: 'Yumi', cavalry: 'Kiba Musha', siege: 'Ozutsu', ship: 'Atakebune', scout: 'Monomi', hero: 'Ninja Master', mecha: 'Oni Mecha', rakyat: 'Nomin' },
    unitNote: { sword: 'strong, costly', spear: 'cheap', archer: 'strongest shot', hero: 'invisible until close, x3 vs buildings' },
    bld: { istana: 'Shiro', rumah: 'Minka', sawah: 'Tanbo', pasar: 'Ichiba', kota: 'Jokamachi', balai: 'Gakumonjo', berek: 'Heisha', kandang: 'Umaya', pandai: 'Kajiya', pelabuhan: 'Minato', menara: 'Yagura', kubu: 'Saku', pintu: 'Mon', emas: 'Kinzan', besi: 'Tetsuzan', rempah: 'Yakuso-en' },
    wonder: 'Great Tenshu Castle',
    look: { wall: 0xe8e0cc, roof: 0x3a3f4a, trim: 0x2a2a2a, cloth: 0x1f2f5a, skin: 0xd9a77a, accent: 0x3a5fc8 },
  },
};
export const KINGDOM_IDS = ['melaka', 'ayutthaya', 'japan'];

// per-kingdom stat tweaks applied on top of UNITS
export const KINGDOM_UNIT = {
  melaka: { sword: { arrowDodge: 0.2 }, archer: { forestRange: 1 }, hero: { aura: 0.25 } },
  ayutthaya: { sword: { atk: 1.45, hp: 11 }, cavalry: { hp: 34, atk: 2.4, speed: 0.75, pop: 2, cost: { food: 40, gold: 25 }, time: 2.6, elephant: true }, hero: { fear: 0.2, hp: 220, speed: 0.8 } },
  japan: { sword: { hp: 15, atk: 1.5, cost: { food: 20, gold: 12 } }, spear: { hp: 9, cost: { food: 8, wood: 6 } }, archer: { atk: 1.2 }, hero: { stealth: true, bldMult: 3, hp: 120, atk: 11, speed: 1.3 } },
};

export function unitStats(kingdom, type) {
  const base = UNITS[type];
  const k = (KINGDOM_UNIT[kingdom] || {})[type] || {};
  return { ...base, ...k, cost: k.cost || base.cost };
}
export function bldName(kingdom, type) {
  if (type === 'wonder') return KINGDOMS[kingdom].wonder;
  return (KINGDOMS[kingdom].bld || {})[type] || BUILDINGS[type].name;
}
export function unitName(kingdom, type) { return KINGDOMS[kingdom].units[type] || UNIT_EN[type]; }

export const PLAYER_COLORS = ['#f2c230', '#d23a2e', '#3a5fc8', '#3fae4a', '#9b4fd1', '#f08a24', '#22b5b0', '#e85d9e', '#e8e8e8', '#5a5a5a'];
export const MATCH_SECONDS = 20 * 60;
export const WONDER_HOLD = 180;

export function mapSizeFor(players) {
  // 3x bigger maps (user, 2026-12-24): more room to move
  if (players <= 2) return 384;
  if (players <= 3) return 576;
  if (players <= 4) return 768;
  if (players <= 6) return 1152;
  return 1536;
}

// shared cost rules (used by the host simulation and by every phone's screen)
export function unitCost(kingdom, u, age) {
  if (u === 'rakyat') return { ...RAKYAT.cost };
  const st = unitStats(kingdom, u); const c = { ...st.cost };
  const m = AGE_UNIT_COST[age]; for (const k in c) c[k] = c[k] * m;
  if (age >= 3 && u !== 'ship') c.spice = (c.spice || 0) + 2;
  if (age >= 2 && (u === 'sword' || u === 'cavalry' || u === 'archer')) c.iron = (c.iron || 0) + 2;
  return c;
}
export function buildCostFor(kingdom, type, countSame) {
  const c = { ...BUILDINGS[type].cost };
  if (type === 'pelabuhan' && kingdom === 'melaka') for (const k in c) c[k] = Math.ceil(c[k] / 2);
  if (type === 'kota') for (const k in c) c[k] = Math.ceil(c[k] * (1 + 0.5 * countSame));
  if (type === 'rumah' || type === 'sawah' || type === 'kayu') { const m = 1 + Math.max(0, countSame - 4) * 0.1; for (const k in c) c[k] = Math.ceil(c[k] * m); }
  return c;
}
export function unitTimeFor(kingdom, u) {
  if (u === 'rakyat') return RAKYAT.time;
  let t = unitStats(kingdom, u).time; if (kingdom === 'ayutthaya' && u === 'cavalry') t *= 0.7; return t;
}
