// Nusantara: Age of Kingdoms - game data (stats, buildings, research, kingdoms)
// Pure data, used by the simulation (host) and the UI (all clients).

import { getLang } from './lang.js';
const P = o => o[getLang() === 'bm' ? 1 : 0]; // [English, Bahasa Melayu]

export const RES = ['food', 'wood', 'gold', 'iron'];
const RES_N = { food: ['Food', 'Makanan'], wood: ['Wood', 'Kayu'], gold: ['Gold', 'Emas'], iron: ['Iron', 'Besi'] };
export const resName = k => P(RES_N[k]);

const AGE_N = [['Kingdom Age', 'Zaman Kerajaan'], ['Sultanate Age', 'Zaman Kesultanan'], ['Gunpowder Age', 'Zaman Mesiu'], ['Sun Age', 'Zaman Suria']];
export const ageName = i => P(AGE_N[i]);
// cost and time to go FROM age i to i+1
export const AGE_UP = [
  { cost: { food: 300, wood: 250, gold: 150 }, time: 30 },
  { cost: { food: 600, wood: 500, gold: 460, iron: 100 }, time: 45 },
  { cost: { food: 1000, wood: 800, gold: 1050, iron: 340 }, time: 60 },
];
export const AGE_UNIT_MULT = [1, 1.3, 1.7, 2.4];   // hp and attack
export const AGE_PROD_MULT = [1, 1.15, 1.3, 1.5];  // building output
export const AGE_BLD_HP = [1, 1.3, 1.7, 2.2];
export const AGE_UNIT_COST = [1, 1.2, 1.45, 1.8];

const TERR_N = { plains: ['plains', 'padang'], forest: ['forest', 'hutan'], jungle: ['jungle', 'rimba'], hills: ['hills', 'bukit'], sea: ['sea', 'laut'], shallow: ['river', 'sungai'], mountain: ['mountain', 'gunung'] };
export const terrName = t => P(TERR_N[t]);

export const TERRAIN = {
  sea:      { name: 'Laut', en: 'Sea', water: true, pass: false, cost: 1 },
  shallow:  { name: 'Sungai', en: 'River', water: true, pass: false, cost: 1 }, // soldiers need a land crossing or a boat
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
  scout:   { cls: 'scout', hp: 16, atk: 2, range: 1, speed: 1.6, sight: 4, pop: 1, cost: { food: 40 }, time: 6, max: 8, maxSquad: 1, at: 'istana' },
  sword:   { cls: 'sword', hp: 12, atk: 1.2, range: 1, speed: 0.8, sight: 2, pop: 1, cost: { food: 15, gold: 8 }, time: 1.4, at: 'berek' },
  spear:   { cls: 'spear', hp: 10, atk: 1.0, range: 1, speed: 0.8, sight: 2, pop: 1, cost: { food: 12, wood: 8 }, time: 1.2, at: 'berek' },
  archer:  { cls: 'archer', hp: 7, atk: 0.9, range: 2, speed: 0.8, sight: 3, pop: 1, cost: { food: 10, wood: 12 }, time: 1.3, at: 'panah' },
  cavalry: { cls: 'cavalry', hp: 14, atk: 1.3, range: 1, speed: 1.4, sight: 3, pop: 1, cost: { food: 25, gold: 15 }, time: 1.8, at: 'kandang' },
  siege:   { cls: 'siege', hp: 30, atk: 2.5, range: 2, speed: 0.45, sight: 2, pop: 2, cost: { wood: 60, iron: 30 }, time: 6, at: 'pandai', maxSquad: 10 },
  ship:    { cls: 'ship', hp: 40, atk: 2.0, range: 2, speed: 1.2, sight: 3, pop: 2, cost: { wood: 80, gold: 30 }, time: 7, at: 'pelabuhan', maxSquad: 5, naval: true },
  boat:    { cls: 'boat', hp: 90, atk: 0, range: 0, speed: 1.3, sight: 3, pop: 1, cost: { wood: 70 }, time: 8, at: 'jeti', max: 4, maxSquad: 1, naval: true }, // carries BOAT_CAP squads
  wagon:   { cls: 'wagon', hp: 140, atk: 0, range: 0, speed: 0.75, sight: 2, pop: 1, cost: {}, time: 0, maxSquad: 1 }, // unpacks into a town
  hero:    { cls: 'hero', hp: 160, atk: 9, range: 1, speed: 1.0, sight: 3, pop: 3, cost: { food: 200, gold: 300 }, time: 20, at: 'mistik', max: 1, maxSquad: 1 },
  shaman:  { cls: 'shaman', hp: 55, atk: 4, range: 2, speed: 0.9, sight: 3, pop: 2, cost: { food: 120, gold: 100 }, time: 14, at: 'mistik', max: 1, maxSquad: 1, minAge: 1 }, // makes Semangat, has one power, calls ghosts
  ghost:   { cls: 'ghost', hp: 10, atk: 0, range: 1, speed: 1.4, sight: 2, pop: 0, cost: {}, time: 0, maxSquad: 3 }, // called by the shaman, see KINGDOM_UNIT and MAGIC
  // creatures of the wild places (see LAIRS): they guard them, and work for whoever holds the place
  pirate:  { cls: 'sword', hp: 12, atk: 1.3, range: 1, speed: 0.95, sight: 2, pop: 1, cost: { food: 12, gold: 8 }, time: 1.2, at: 'l_lanun' },
  ponti:   { cls: 'ponti', hp: 34, atk: 3, range: 1, speed: 1.3, sight: 3, pop: 3, cost: { food: 50, gold: 60 }, time: 6, at: 'l_pokok', maxSquad: 3, scare: 2, over: true }, // flies over walls
  dragon:  { cls: 'dragon', hp: 420, atk: 11, range: 2, speed: 1.0, sight: 4, pop: 8, cost: { food: 400, gold: 400 }, time: 35, at: 'l_naga', maxSquad: 1, over: true },
  golem:   { cls: 'golem', hp: 460, atk: 10, range: 1, speed: 0.55, sight: 2, pop: 7, cost: { food: 200, wood: 250, gold: 100 }, time: 30, at: 'l_batu', maxSquad: 1, bldMult: 3 },
  tiger:   { cls: 'tiger', hp: 24, atk: 2.4, range: 1, speed: 1.4, sight: 3, pop: 2, cost: { food: 45, gold: 10 }, time: 3, at: 'l_rimau', maxSquad: 25 },
  minyak:  { cls: 'minyak', hp: 32, atk: 2.8, range: 1, speed: 1.3, sight: 3, pop: 3, cost: { food: 60, gold: 50 }, time: 6, at: 'l_minyak', maxSquad: 3, scare: 2, stealth: 'night', arrowDodge: 0.5 }, // black oil: nobody sees him in the dark, arrows slide off
  galah:   { cls: 'galah', hp: 330, atk: 9, range: 1, speed: 1.05, sight: 5, pop: 7, cost: { food: 250, wood: 200, gold: 100 }, time: 28, at: 'l_galah', maxSquad: 1, over: true, climb: true }, // so tall that walls and cliffs are only a step
  duyung:  { cls: 'duyung', hp: 60, atk: 3, range: 1, speed: 1.5, sight: 3, pop: 2, cost: { food: 60, gold: 40 }, time: 5, at: 'l_duyung', maxSquad: 4, naval: true }, // lives in the sea, pulls boats and ships down
  ogre:    { cls: 'ogre', hp: 320, atk: 9, range: 1, speed: 0.8, sight: 2, pop: 0, cost: {}, time: 0, maxSquad: 1 },
  elf:     { cls: 'archer', hp: 9, atk: 1, range: 2, speed: 0.9, sight: 3, pop: 0, cost: {}, time: 0 },
  // the three bosses, see BOSSES. They never leave their place
  b_garuda: { cls: 'b_garuda', hp: 2300, atk: 16, range: 3, speed: 0, sight: 3, pop: 0, cost: {}, time: 0, maxSquad: 1, boss: 'garuda' },
  b_laut:   { cls: 'b_laut', hp: 2000, atk: 15, range: 3, speed: 0, sight: 3, pop: 0, cost: {}, time: 0, maxSquad: 1, boss: 'laut' },
  b_ogre:   { cls: 'b_ogre', hp: 2400, atk: 17, range: 2, speed: 0, sight: 3, pop: 0, cost: {}, time: 0, maxSquad: 1, boss: 'ogre' },
  mecha:   { cls: 'mecha', hp: 500, atk: 16, range: 2, speed: 0.6, sight: 3, pop: 8, cost: { iron: 340, gold: 380 }, time: 30, at: 'pandai', max: 1, maxSquad: 1 },
};
export const MAX_SQUAD = 50; // men on one tile
// soldiers who can march together in one army, and how much room one takes. From the front row to the back row
// creatures are big: 5 Pontianak and 2 dragons fill a tile (49 of 50), or 3 stone giants, or 4 dragons
export const MIX = { hero: 1, golem: 15, spear: 1, sword: 1, pirate: 1, tiger: 2, cavalry: 1, ponti: 5, minyak: 5, galah: 12, dragon: 12, archer: 1, siege: 5 };
export const rear = t => UNITS[t].range >= 2 && t !== 'dragon'; // who stands behind the front row
// how many creatures you may have for each wild place you hold (times the number chosen before the match, 0 = no limit)
export const PLACE = { dragon: 1, golem: 1, ponti: 3, minyak: 3, galah: 1, duyung: 4 };
export const creatureMax = (u, places, per) => !PLACE[u] || !per ? Infinity : places * PLACE[u] * per;
export const TEAM = { back: 0.25, atk: 1.2, need: 5 }; // men behind a front row are hit much less; at least 5 in front and 5 behind: +20% attack
export const LEAD = { atk: 1.25, sad: 0.8, time: 20, hit: 1.7 }; // a hero in front makes the army braver; when the hero falls it loses heart for a while
export const MIX_ICON = { hero: '⭐', spear: '🔱', sword: '⚔️', pirate: '🏴‍☠️', tiger: '🐅', cavalry: '🐎', archer: '🏹', siege: '💣', ponti: '👻', minyak: '🛢️', galah: '🎋', duyung: '🧜', dragon: '🐉', golem: '🗿' };
export const BOAT_CAP = 4;
export const SQUAD_TYPES = ['sword', 'spear', 'archer', 'cavalry', 'siege', 'ship', 'scout', 'hero', 'mecha', 'boat', 'wagon', 'shaman', 'ghost', 'pirate', 'ponti', 'dragon', 'golem', 'tiger', 'minyak', 'galah', 'duyung'];

// attacker cls -> defender cls -> multiplier
export function counterMult(a, d = '') {
  if (a === 'spear' && d === 'cavalry') return 2;
  if (a === 'cavalry' && d === 'archer') return 2;
  if (a === 'archer' && d === 'spear') return 2;
  if (a === 'shaman' && d === 'ghost') return 3;
  if (a === 'tiger' && d === 'archer') return 1.6;
  if (a === 'duyung' && (d === 'ship' || d === 'boat')) return 2;
  if (a === 'siege') return d.startsWith('b_') ? 1 : 0.4; // vs units
  return 1;
}

// ---------- buildings ----------
// Trees can make room for most buildings: villagers cut them first (seconds for one villager), which gives wood
export const CLEAR = { time: 9, wood: 40 };
export const trees = t => t === 'forest' || t === 'jungle';
export const mustClear = (type, t) => { const d = BUILDINGS[type]; return trees(t) && !d.on.includes(t) && d.on.includes('plains') && !d.start && !d.lair && !d.from && type !== 'kota'; };
// on: allowed terrain. slots: max Rakyat. prod: per Rakyat per second.
export const BUILDINGS = {
  istana:   { name: 'Istana', en: 'Palace', hp: 1500, cost: {}, time: 0, slots: 0, pop: 10, sight: 3, shoot: { range: 1, dps: 5 }, light: 3, on: ['plains'], start: true, city: true },
  rumah:    { name: 'Rumah', en: 'House', hp: 200, cost: { wood: 40 }, time: 8, pop: 8, on: ['plains', 'hills'] },
  sawah:    { name: 'Sawah', en: 'Rice field', hp: 150, cost: { wood: 40 }, time: 10, slots: 5, prod: { food: 0.6 }, on: ['plains'] },
  jeti:     { name: 'Jeti Nelayan', en: 'Fishing pier', hp: 150, cost: { wood: 50 }, time: 10, slots: 3, prod: { food: 0.65 }, on: ['plains', 'hills'], coast: true },
  kayu:     { name: 'Kem Kayu', en: 'Lumber camp', hp: 150, cost: { food: 30, wood: 20 }, time: 10, slots: 5, prod: { wood: 0.5 }, on: ['forest', 'jungle'] },
  emas:     { name: 'Lombong Emas', en: 'Gold mine', hp: 250, cost: { wood: 80 }, time: 14, slots: 4, prod: { gold: 0.35 }, on: ['hills'], deposit: 'gold' },
  besi:     { name: 'Lombong Besi', en: 'Iron mine', hp: 250, cost: { wood: 80, gold: 20 }, time: 14, slots: 4, prod: { iron: 0.3 }, on: ['hills'], deposit: 'iron', req: { trade: 1 } },
  pasar:    { name: 'Pasar', en: 'Market', hp: 300, cost: { wood: 100, gold: 30 }, time: 16, passive: { gold: 0.5 }, on: ['plains', 'hills'], req: { trade: 1 } },
  kota:     { name: 'Kota', en: 'Town', hp: 800, cost: { food: 100, wood: 150, gold: 50 }, time: 25, pop: 5, sight: 3, shoot: { range: 1, dps: 3 }, light: 3, on: ['plains', 'hills'], req: { civic: 1 }, city: true },
  pos:      { name: 'Pos Sempadan', en: 'Border post', hp: 250, cost: { wood: 80, gold: 30 }, time: 12, sight: 3, land: 2, on: ['plains', 'hills'] }, // more building land, 3 for each age
  balai:    { name: 'Balai Ilmu', en: 'Hall of learning', hp: 400, cost: { wood: 100, gold: 40 }, time: 15, on: ['plains', 'hills'], max: 1 },
  berek:    { name: 'Berek', en: 'Barracks', hp: 400, cost: { wood: 80 }, time: 14, on: ['plains', 'hills'] },
  panah:    { name: 'Rumah Panah', en: 'Archery range', hp: 350, cost: { wood: 80, food: 20 }, time: 14, on: ['plains', 'hills'] },
  kandang:  { name: 'Kandang', en: 'Stable', hp: 400, cost: { wood: 100, gold: 40 }, time: 16, on: ['plains', 'hills'], req: { mil: 1 } },
  pandai:   { name: 'Bengkel Kepung', en: 'Siege workshop', hp: 450, cost: { wood: 120, gold: 60 }, time: 18, on: ['plains', 'hills'], req: { mil: 2 } },
  pelabuhan:{ name: 'Pelabuhan', en: 'Dock', hp: 450, cost: { wood: 120 }, time: 16, slots: 3, prod: { food: 0.5 }, on: ['plains', 'hills'], coast: true, req: { sci: 1 } },
  menara:   { name: 'Menara', en: 'Watchtower', hp: 400, cost: { wood: 60, gold: 20 }, time: 12, sight: 4, light: 4, shoot: { range: 2, dps: 3 }, on: ['plains', 'hills'], req: { sci: 1 } },
  kubu:     { name: 'Kubu', en: 'Wall', hp: 300, cost: { wood: 10 }, time: 5, on: ['plains', 'hills', 'jungle', 'forest'], wall: true },
  pintu:    { name: 'Pintu Kota', en: 'Town gate', hp: 500, from: 'kubu', cost: { gold: 40 }, time: 8, on: ['plains', 'hills', 'jungle', 'forest'], wall: true, gate: true },
  mistik:   { name: 'Rumah Mistik', en: 'Folklore house', hp: 450, cost: { wood: 120, gold: 50 }, time: 16, sight: 3, on: ['plains', 'hills'], minAge: 1, max: 1 },
  // wild places: nobody can build or break them. Beat the guards and stand beside one to take it.
  l_lanun:  { name: 'Sarang Lanun', en: 'Pirate cove', lair: true, hp: 100, cost: {}, time: 1, on: [], passive: { gold: 0.8 } },
  l_pokok:  { name: 'Pokok Hantu', en: 'Haunted tree', lair: true, hp: 100, cost: {}, time: 1, on: [], sem: 0.35 },
  l_naga:   { name: 'Sarang Naga', en: 'Dragon lair', lair: true, hp: 100, cost: {}, time: 1, on: [], passive: { gold: 0.4 } },
  l_batu:   { name: 'Batu Bernyawa', en: 'Living stones', lair: true, hp: 100, cost: {}, time: 1, on: [], passive: { iron: 0.6 } },
  l_rimau:  { name: 'Gua Harimau Jadian', en: 'Weretiger cave', lair: true, hp: 100, cost: {}, time: 1, on: [], passive: { food: 1.0 } },
  l_emas:   { name: 'Harta Gergasi', en: 'Giant\'s treasure', lair: true, hp: 100, cost: {}, time: 1, on: [], passive: { gold: 2.0 } },
  l_bunian: { name: 'Kampung Bunian', en: 'Hidden village', lair: true, hp: 100, cost: {}, time: 1, on: [], boon: 0.1 },
  l_minyak: { name: 'Lubuk Minyak', en: 'Black oil pool', lair: true, hp: 100, cost: {}, time: 1, on: [], passive: { gold: 0.6, iron: 0.3 } },
  l_galah:  { name: 'Rumah Hantu Galah', en: 'House on stilts', lair: true, hp: 100, cost: {}, time: 1, on: [], passive: { wood: 1.0 } },
  l_duyung: { name: 'Gua Duyung', en: 'Mermaid grotto', lair: true, hp: 100, cost: {}, time: 1, on: [], passive: { food: 0.8, gold: 0.3 } },
  tiang:    { name: 'Tiang Penangkal', en: 'Ward post', hp: 250, cost: { wood: 60, gold: 25 }, time: 8, sight: 2, on: ['plains', 'hills'], minAge: 1, ward: 2, light: 3 },
  wonder:   { name: 'Keajaiban Agung', en: 'Wonder', hp: 3000, cost: { food: 800, wood: 800, gold: 950, iron: 280 }, time: 90, pop: 20, on: ['plains'], req: { sci: 2 }, minAge: 2, max: 1 },
};
// what each building does: [English, Malay], and where it goes when the place is special
const BLD_USE = {
  istana: ['Your main base. Trains villagers. Lose it and you are out.', 'Pusat kerajaan. Latih rakyat. Jika tumbang, anda kalah.'],
  rumah: ['Homes for 8 more people.', 'Rumah untuk 8 orang lagi.'],
  sawah: ['Villagers grow food here.', 'Rakyat tanam makanan di sini.'],
  jeti: ['Villagers catch fish for food. Also builds boats.', 'Rakyat tangkap ikan untuk makanan. Juga bina bot.'],
  kayu: ['Villagers cut wood here.', 'Rakyat tebang kayu di sini.'],
  emas: ['Villagers dig gold here.', 'Rakyat lombong emas di sini.'],
  besi: ['Villagers dig iron here, for strong armies.', 'Rakyat lombong besi di sini, untuk tentera kuat.'],
  pasar: ['Makes gold by itself. Trade food, wood and iron.', 'Hasilkan emas sendiri. Tukar makanan, kayu dan besi.'],
  kota: ['A new town: the most land, 5 more people, trains villagers and defends itself.', 'Kota baharu: tanah paling luas, 5 orang lagi, latih rakyat dan pertahankan diri.'],
  pos: ['More land to build on. 3 per age. Lose it, lose the land.', 'Lebih tanah untuk membina. 3 setiap zaman. Jika tumbang, tanah hilang.'],
  balai: ['Upgrades and new ages happen here.', 'Naik taraf dan zaman baharu dibuat di sini.'],
  berek: ['Trains swordsmen and spearmen.', 'Latih askar pedang dan tombak.'],
  panah: ['Trains archers. They shoot from far.', 'Latih pemanah. Mereka memanah dari jauh.'],
  kandang: ['Trains cavalry, your fast riders.', 'Latih askar berkuda yang laju.'],
  pandai: ['Heavy army: siege weapons and giant robot. All attack +10%.', 'Tentera berat: jentera kepung dan robot gergasi. Serangan +10%.'],
  pelabuhan: ['Builds boats and warships. Also catches fish.', 'Bina bot dan kapal perang. Juga tangkap ikan.'],
  menara: ['Sees far and shoots enemies. Its torches light up the land at night.', 'Nampak jauh dan memanah musuh. Obornya menerangi tanah pada waktu malam.'],
  kubu: ['Keeps enemies out. Tap a wall to make a gate.', 'Halang musuh. Tekan tembok untuk jadikan pintu.'],
  pintu: ['Your army walks through. Enemies must break it.', 'Tentera anda boleh lalu. Musuh perlu memecahkannya.'],
  tiang: ['Ghosts cannot appear within 2 tiles. Shows hidden ghosts and hurts them. Gives light at night.', 'Hantu tidak boleh muncul dalam 2 petak. Nampakkan hantu halimunan dan mencederakannya. Beri cahaya pada waktu malam.'],
  mistik: ['Home of the shaman and the hero. Zoom in and look inside!', 'Rumah pawang dan wira. Zum dekat dan lihat isinya!'],
  l_lanun: ['Makes gold and trains pirates.', 'Hasilkan emas dan latih lanun.'],
  l_pokok: ['Gives Spirit and calls Pontianak, who fly over walls.', 'Beri Semangat dan panggil Pontianak yang terbang melepasi tembok.'],
  l_naga: ['Makes gold and raises one dragon.', 'Hasilkan emas dan bela seekor naga.'],
  l_batu: ['Makes iron and wakes stone giants, who crush buildings.', 'Hasilkan besi dan bangunkan gergasi batu yang memecahkan bangunan.'],
  l_rimau: ['Makes food and trains weretigers, fast hunters of archers.', 'Hasilkan makanan dan latih harimau jadian, pemburu pemanah yang laju.'],
  l_emas: ['Makes a lot of gold.', 'Hasilkan banyak emas.'],
  l_bunian: ['All work gives 10% more, and your soldiers heal while they rest.', 'Semua hasil 10% lebih, dan askar anda sembuh semasa berehat.'],
  l_minyak: ['Makes gold and iron and calls Orang Minyak, whom nobody sees at night.', 'Hasilkan emas dan besi, dan panggil Orang Minyak yang tidak kelihatan pada waktu malam.'],
  l_galah: ['Makes wood and calls Hantu Galah, who steps over walls and cliffs.', 'Hasilkan kayu dan panggil Hantu Galah yang melangkah tembok dan tebing.'],
  l_duyung: ['Makes food and gold and calls mermaids, who pull boats down.', 'Hasilkan makanan dan emas, dan panggil duyung yang menarik bot ke dasar.'],
  wonder: ['The great wonder. Homes for 20 more people.', 'Keajaiban agung. Rumah untuk 20 orang lagi.'],
};
const BLD_WHERE = { jeti: ['Beside water.', 'Di tepi air.'], pelabuhan: ['Beside water.', 'Di tepi air.'], kayu: ['In a forest.', 'Di hutan.'], emas: ['On a gold hill.', 'Di bukit emas.'], besi: ['On an iron hill.', 'Di bukit besi.'], kota: ['A wagon drives there.', 'Gerabak pergi ke sana.'], kubu: ['On the grid lines.', 'Di garisan petak.'], pos: ['Near the edge of your land.', 'Dekat tepi tanah anda.'] };
// border posts: 3 for each age, and only where they really add land
export const POS_PER_AGE = 3, POS_GAIN = 3;
export const posMax = age => POS_PER_AGE * (age + 1);
export function landGain(map, owner, hex) { let n = 0; for (const i of map.within(hex, BUILDINGS.pos.land)) if (owner[i] === -1 && map.passLand(i)) n++; return n; }
export const nearBoss = (map, hex) => Object.values(map.sites).some(h => map.dist(h, hex) < 4);
export const bldUse = t => P(BLD_USE[t]);
export const bldWhere = t => BLD_WHERE[t] ? P(BLD_WHERE[t]) : '';
// tabs of the build menu
export const BUILD_TABS = { town: ['balai', 'rumah', 'pos', 'kota', 'wonder'], res: ['sawah', 'kayu', 'jeti', 'emas', 'besi', 'pasar'], army: ['berek', 'panah', 'kandang', 'pandai', 'mistik', 'pelabuhan'], def: ['kubu', 'menara', 'tiang'] };
export const BUILD_ORDER = ['rumah', 'sawah', 'kayu', 'emas', 'jeti', 'balai', 'berek', 'panah', 'kandang', 'pasar', 'besi', 'pos', 'kota', 'menara', 'pelabuhan', 'pandai', 'mistik', 'kubu', 'tiang', 'wonder'];

// a new order joins the last waiting one of the same kind, up to one group of 5. lastU, lastN = the last order in the line of len orders
export function joinsQueue(kingdom, len, lastU, lastN, u, n) { if (len < 2 || lastU !== u) return false; const st = u === 'rakyat' ? {} : unitStats(kingdom, u); return !st.max && lastN + n <= Math.min(5, st.maxSquad || 5); }
// what each building trains
export const TRAINS = {
  istana: ['rakyat', 'scout'], mistik: ['shaman', 'hero'], l_lanun: ['pirate'], l_pokok: ['ponti'], l_naga: ['dragon'], l_batu: ['golem'], l_rimau: ['tiger'], l_minyak: ['minyak'], l_galah: ['galah'], l_duyung: ['duyung'], kota: ['rakyat'], berek: ['sword', 'spear'], panah: ['archer'],
  kandang: ['cavalry'], pandai: ['siege', 'mecha'], jeti: ['boat'], pelabuhan: ['boat', 'ship'],
};
export const RAKYAT = { cost: { food: 30 }, time: 2.5, pop: 1 };
// ---------- builders ----------
// Villagers without a job build and repair. More of them on one place work faster (two = the normal time).
export const CREW = { keep: 2, most: 10, hp: 28 }; // keep: how many stay free when the others look for jobs. hp: health of a villager
export const crewMax = type => BUILDINGS[type].wall ? 2 : 5;
export const crewRate = n => [0, 0.6, 1, 1.4, 1.75, 2.1][Math.max(0, Math.min(5, n))];
// what a building makes in one second (used by the host and by the numbers on every phone)
export function makes(kingdom, type, workers, age, trade, boon = 1) {
  const def = BUILDINGS[type], pm = AGE_PROD_MULT[age] * (1 + 0.1 * trade) * boon, out = {}, add = (k, v) => { out[k] = (out[k] || 0) + v; };
  if (def.prod && workers) for (const k in def.prod) add(k, def.prod[k] * workers * pm * (kingdom === 'ayutthaya' && type === 'sawah' ? 1.25 : 1) * (kingdom === 'melaka' && k === 'gold' ? 1.15 : 1));
  if (def.passive) for (const k in def.passive) add(k, def.passive[k] * pm * (kingdom === 'melaka' ? 1.3 : 1));
  if (type === 'istana') { add('food', pm); add('wood', 0.6 * pm); add('gold', 0.5 * pm); }
  if (type === 'kota') { add('food', 0.3 * pm); add('wood', 0.3 * pm); add('gold', 0.15 * pm); }
  return out;
}

// ---------- research ----------
const RESEARCH_N = {
  mil:   [['Military', 'Ketenteraan'], [['Stable', 'Kandang'], ['Siege workshop and hero', 'Bengkel Kepung dan wira'], ['Giant robot (Sun Age)', 'Robot gergasi (Zaman Suria)']], ['+10% soldier health per level', '+10% nyawa askar setiap tahap'], ['A stronger army and new soldiers', 'Tentera lebih kuat dan askar baharu']],
  civic: [['Civic', 'Pentadbiran'], [['New towns', 'Kota baharu'], ['Wider borders', 'Sempadan lebih luas'], ['Wider borders', 'Sempadan lebih luas']], ['+1 town and +10 population per level', '+1 kota dan +10 penduduk setiap tahap'], ['More people, more towns, more land', 'Lebih penduduk, kota dan tanah']],
  trade: [['Commerce', 'Perdagangan'], [['Market and iron mine', 'Pasar dan lombong besi'], ['Better trade', 'Dagangan lebih baik'], ['Best trade', 'Dagangan terbaik']], ['+10% resources per level', '+10% hasil setiap tahap'], ['More resources from all work', 'Lebih hasil daripada semua kerja']],
  sci:   [['Science', 'Sains'], [['Watchtower and dock', 'Menara dan pelabuhan'], ['Wonder (Gunpowder Age)', 'Keajaiban (Zaman Mesiu)'], ['+1 sight', '+1 jarak penglihatan']], ['-15% upgrade and age-up time per level', '-15% masa naik taraf dan naik zaman setiap tahap'], ['Faster upgrades, towers and ships', 'Naik taraf lebih laju, menara dan kapal']],
};
export const resLine = id => { const [n, lv, fx, use] = RESEARCH_N[id]; return { name: P(n), lv: lv.map(P), fx: P(fx), use: P(use) }; };
export const RESEARCH_IDS = ['mil', 'civic', 'trade', 'sci'];
export function researchCost(level) { // level being researched: 1..3
  const c = { food: 70 * level, wood: 70 * level, gold: 50 * level };
  if (level >= 2) c.gold += 30 * (level - 1);
  if (level >= 3) c.iron = 60;
  return c;
}
export function researchTime(level) { return 15 + 10 * level; }

// ---------- kingdoms ----------
const UNIT_N = { sword: ['Swordsmen', 'Askar pedang'], spear: ['Spearmen', 'Askar tombak'], archer: ['Archers', 'Pemanah'], cavalry: ['Cavalry', 'Askar berkuda'], siege: ['Siege', 'Jentera kepung'], ship: ['Warship', 'Kapal perang'], scout: ['Scout', 'Peninjau'], boat: ['Transport boat', 'Bot pengangkut'], wagon: ['Town wagon', 'Gerabak kota'], hero: ['Hero', 'Wira'], mecha: ['Giant robot', 'Robot gergasi'], shaman: ['Shaman', 'Bomoh'], ghost: ['Ghost', 'Hantu'], rakyat: ['Villager', 'Rakyat'], pirate: ['Pirates', 'Lanun'], ponti: ['Pontianak', 'Pontianak'], dragon: ['Dragon', 'Naga'], golem: ['Stone giant', 'Gergasi batu'], tiger: ['Weretigers', 'Harimau jadian'], minyak: ['Orang Minyak', 'Orang Minyak'], galah: ['Hantu Galah', 'Hantu Galah'], duyung: ['Mermaids', 'Duyung'], ogre: ['Giant', 'Gergasi'], elf: ['Bunian archers', 'Pemanah bunian'], b_garuda: ['Garuda', 'Garuda'], b_laut: ['Sea monster', 'Raksasa Laut'], b_ogre: ['Ogre king', 'Raja Gergasi'] };
// the army changes its name (and its look, see units.js) in every age
const ERA = {
  melaka: { sword: [['Silat warriors', 'Pendekar silat'], ['Keris guard', 'Pengawal keris'], ['Keris riflemen', 'Askar senapang keris'], ['Sun keris troopers', 'Pendekar keris suria']], cavalry: [['Keris riders', 'Penunggang keris'], ['Royal keris riders', 'Penunggang diraja'], ['Harimau tank', 'Kereta kebal Harimau'], ['Garuda hover tank', 'Kereta kebal Garuda']], archer: [['Archers', 'Pemanah'], ['Royal archers', 'Pemanah diraja'], ['Sharpshooters', 'Penembak tepat'], ['Ray snipers', 'Penembak sinar']], spear: [['Spearmen', 'Askar tombak'], ['Royal spearmen', 'Tombak diraja'], ['Bayonet line', 'Askar bayonet'], ['Light spears', 'Tombak cahaya']], siege: [['Stone thrower', 'Pelontar batu'], ['Swivel cannon', 'Lela rentaka'], ['Steam cannon', 'Meriam wap'], ['Solar walker', 'Jentera suria']] },
  ayutthaya: { sword: [['Twin-sword fighters', 'Pahlawan dua pedang'], ['Royal twin swords', 'Dua pedang diraja'], ['Twin-sword riflemen', 'Askar senapang dua pedang'], ['Light-sword troopers', 'Askar pedang cahaya']], cavalry: [['War elephants', 'Gajah perang'], ['Royal war elephants', 'Gajah perang diraja'], ['Elephant tank', 'Kereta kebal gajah'], ['Sun elephant', 'Gajah suria']], archer: [['Archers', 'Pemanah'], ['Royal archers', 'Pemanah diraja'], ['Sharpshooters', 'Penembak tepat'], ['Ray snipers', 'Penembak sinar']], spear: [['Spearmen', 'Askar tombak'], ['Royal spearmen', 'Tombak diraja'], ['Bayonet line', 'Askar bayonet'], ['Light spears', 'Tombak cahaya']], siege: [['Stone thrower', 'Pelontar batu'], ['Bronze cannon', 'Meriam gangsa'], ['Steam cannon', 'Meriam wap'], ['Solar walker', 'Jentera suria']] },
  japan: { sword: [['Samurai', 'Samurai'], ['Armoured samurai', 'Samurai berperisai'], ['Rifle samurai', 'Samurai senapang'], ['Light-blade samurai', 'Samurai bilah cahaya']], cavalry: [['Mounted samurai', 'Samurai berkuda'], ['Lance riders', 'Penunggang tombak'], ['Kabuto tank', 'Kereta kebal Kabuto'], ['Raijin hover tank', 'Kereta kebal Raijin']], archer: [['Yumi archers', 'Pemanah yumi'], ['Samurai archers', 'Pemanah samurai'], ['Teppo sharpshooters', 'Penembak teppo'], ['Ray snipers', 'Penembak sinar']], spear: [['Ashigaru spearmen', 'Tombak ashigaru'], ['Yari guard', 'Pengawal yari'], ['Bayonet line', 'Askar bayonet'], ['Light spears', 'Tombak cahaya']], siege: [['Stone thrower', 'Pelontar batu'], ['Bronze cannon', 'Meriam gangsa'], ['Steam cannon', 'Meriam wap'], ['Solar walker', 'Jentera suria']] },
};
export const ERA_UNITS = ['sword', 'cavalry', 'siege'];

// text pairs are [English, Bahasa Melayu]
export const KINGDOMS = {
  melaka: {
    color: '#f2c230', name: ["Melaka Sultanate","Kesultanan Melaka"], bonus: ["Trade port: market +30% gold, gold mines +15%, cheaper dock","Pelabuhan dagang: pasar +30% emas, lombong emas +15%, pelabuhan lebih murah"],
    units: {"sword":["Silat warriors","Pendekar silat"],"hero":["Hang Tuah","Hang Tuah"],"mecha":["Garuda robot","Robot Garuda"],"siege":["Swivel cannon","Lela rentaka"],"shaman":["Bomoh","Bomoh"],"ghost":["Toyol","Toyol"]}, house: ["Folklore house","Rumah Mistik"],
    note: {"sword":["dodges 20% of arrows","elak 20% anak panah"],"archer":["+1 range from trees","+1 jarak dari hutan"],"hero":["nearby squads +25% attack","pasukan berdekatan +25% serangan"]},
    wonder: ["Great Palace of Melaka","Istana Besar Melaka"],
    look: { wall: 0xc08d56, roof: 0x5a3820, trim: 0xd9a63a, cloth: 0x2b2b2b, skin: 0xc48a5a, accent: 0xf2c230 },
  },
  ayutthaya: {
    color: '#d23a2e', name: ["Ayutthaya Kingdom","Kerajaan Ayutthaya"], bonus: ["Rice kingdom: rice fields +25% food, elephants train faster","Kerajaan padi: sawah +25% makanan, gajah dilatih lebih cepat"],
    units: {"sword":["Twin-sword fighters","Pahlawan dua pedang"],"cavalry":["War elephants","Gajah perang"],"siege":["Elephant cannon","Meriam gajah"],"hero":["King Naresuan","Raja Naresuan"],"mecha":["Iron elephant","Gajah besi"],"shaman":["Mor Phi","Mor Phi"],"ghost":["Krasue","Krasue"]}, house: ["House of the Mor Phi","Rumah Mor Phi"],
    note: {"sword":["fast hits","serangan pantas"],"cavalry":["slow, very strong","perlahan, sangat kuat"],"hero":["enemies nearby -20% attack","musuh berdekatan -20% serangan"]},
    wonder: ["Royal Palace of Ayutthaya","Istana Diraja Ayutthaya"],
    look: { wall: 0xf0e6d2, roof: 0xa8322a, trim: 0xe0b040, cloth: 0x9b2420, skin: 0xc08a5c, accent: 0xd23a2e },
  },
  japan: {
    color: '#3a5fc8', name: ["Sengoku Japan","Jepun Sengoku"], bonus: ["Bushido: +15% attack when a squad is under half strength","Bushido: +15% serangan bila pasukan kurang separuh"],
    units: {"sword":["Samurai","Samurai"],"hero":["Ninja master","Ketua ninja"],"mecha":["Oni robot","Robot Oni"],"shaman":["Onmyoji","Onmyoji"],"ghost":["Oni","Oni"]}, house: ["House of the Onmyoji","Rumah Onmyoji"],
    note: {"sword":["strong, costly","kuat, mahal"],"spear":["cheap","murah"],"archer":["strongest shot","panahan terkuat"],"hero":["unseen until close, x3 against buildings","tidak nampak sehingga dekat, x3 pada bangunan"]},
    wonder: ["Great Tenshu Castle","Istana Kota Tenshu"],
    look: { wall: 0xe8e0cc, roof: 0x3a3f4a, trim: 0x2a2a2a, cloth: 0x1f2f5a, skin: 0xd9a77a, accent: 0x3a5fc8 },
  },
  // not a player: owner of the wild places and their guards
  wild: { color: '#7a4fa8', name: ['The wild', 'Alam liar'], bonus: ['', ''], units: {}, note: {}, wonder: ['', ''], look: { wall: 0x8a8274, roof: 0x5a4a3a, trim: 0x7a4fa8, cloth: 0x3a3040, skin: 0xb08058, accent: 0x7a4fa8 } },
};
export const WILD_COLOR = KINGDOMS.wild.color, WILD_TEAM = -99;
export const kingdomName = k => P(KINGDOMS[k].name), kingdomBonus = k => P(KINGDOMS[k].bonus), unitNote = (k, u) => KINGDOMS[k].note[u] ? P(KINGDOMS[k].note[u]) : '';
export const KINGDOM_IDS = ['melaka', 'ayutthaya', 'japan'];

// per-kingdom stat tweaks applied on top of UNITS
export const KINGDOM_UNIT = {
  melaka: { sword: { arrowDodge: 0.2 }, archer: { forestRange: 1 }, hero: { aura: 0.25 }, ghost: { hp: 9, speed: 1.6, stealth: true, steal: 'gold', cut: 2, maxSquad: 3 } },
  ayutthaya: { sword: { atk: 1.45, hp: 11 }, cavalry: { hp: 34, atk: 2.4, speed: 0.75, pop: 2, cost: { food: 40, gold: 25 }, time: 2.6, elephant: true }, hero: { fear: 0.2, hp: 220, speed: 0.8 }, ghost: { hp: 24, atk: 1.2, speed: 1.35, steal: 'food', cut: 3, scare: 2, maxSquad: 3 } },
  japan: { sword: { hp: 15, atk: 1.5, cost: { food: 20, gold: 12 } }, spear: { hp: 9, cost: { food: 8, wood: 6 } }, archer: { atk: 1.2 }, hero: { stealth: true, bldMult: 3, hp: 120, atk: 11, speed: 1.3 }, ghost: { hp: 210, atk: 5, speed: 1, steal: 'iron', cut: 4, bldMult: 1, maxSquad: 1 } },
};

// ---------- shaman and ghosts ----------
// Semangat (spirit) is the energy of the shaman. foe: the power is aimed at an enemy squad (or at a friend)
export const SEM = { max: 100, rate: 0.35, fallen: 0.7, near: 4, reach: 3, every: 3, most: 3, cool: 8 }; // every: seconds between two thefts. most: ghost squads at the same time
export const MAGIC = {
  melaka: { icon: '☠', cost: 25, foe: true, time: 15, name: ['Santau', 'Santau'], line: ['Poison 5 enemy soldiers. They lose health for 15 seconds.', 'Racun 5 askar musuh. Nyawa mereka berkurang selama 15 saat.'], ghost: 35, gline: ['3 tiny thieves, unseen on the way. They stay in the enemy camp and steal gold every 3 seconds.', '3 pencuri kecil yang halimunan. Mencuri emas setiap 3 saat sampai dibunuh.'] },
  ayutthaya: { icon: '🛡', cost: 25, foe: false, time: 10, name: ['Sak Yant', 'Sak Yant'], line: ['Magic tattoos: 5 of your soldiers cannot fall for 10 seconds.', 'Tatu sakti: 5 askar anda tidak boleh tumbang selama 10 saat.'], ghost: 40, gline: ['Flying heads. They steal food every 3 seconds, and villagers near them stop working.', 'Kepala terbang. Mereka curi makanan setiap 3 saat, dan rakyat berdekatan berhenti bekerja.'] },
  japan: { icon: '❄', cost: 30, foe: true, time: 6, name: ['Ofuda', 'Ofuda'], line: ['Paper seals: an enemy squad cannot move or fight for 6 seconds.', 'Kertas azimat: pasukan musuh tidak boleh bergerak atau menyerang selama 6 saat.'], ghost: 45, gline: ['A big demon. It smashes a building and steals iron every 3 seconds.', 'Hantu besar. Ia memecahkan bangunan dan curi besi setiap 3 saat.'] },
};
export const magicOf = k => { const m = MAGIC[k]; return { ...m, name: P(m.name), line: P(m.line), gline: P(m.gline) }; };
// how much a ghost squad takes each time
export const lootOf = (st, count, age) => Math.max(1, Math.round(st.cut * count * (0.7 + 0.3 * age)));
// wild places. guard: who stands there. prize: only for the first who takes it
export const LAIRS = {
  l_lanun: { icon: '🏴‍☠️', guard: ['pirate', 10], prize: { gold: 150 }, coast: true },
  l_pokok: { icon: '🌳', guard: ['ponti', 3], prize: { sem: 40 } },
  l_naga: { icon: '🐉', guard: ['dragon', 1], prize: { gold: 200, food: 200 }, most: 2 },
  l_batu: { icon: '🗿', guard: ['golem', 1], prize: { iron: 100 } },
  l_rimau: { icon: '🐅', guard: ['tiger', 6], prize: { food: 200 } },
  l_minyak: { icon: '🛢️', guard: ['minyak', 3], prize: { gold: 120, iron: 60 } },
  l_galah: { icon: '🎋', guard: ['galah', 1], prize: { wood: 200 }, most: 2 },
  l_duyung: { icon: '🧜', guard: ['duyung', 3], prize: { food: 150, gold: 80 }, sea: true, most: 2 },
  l_emas: { icon: '💎', guard: ['ogre', 1], prize: { gold: 250 } },
  l_bunian: { icon: '🌸', guard: ['elf', 10], prize: { food: 100, wood: 150 } },
};
// ---------- bosses ----------
// All three wake at the same time. Whoever lands the last blow has the power for the rest of the match, nobody loses one. Each use needs a rest.
export const BOSSES = {
  garuda: { r: 1, unit: 'b_garuda', icon: '🦅', power: '☄️', place: ['on the high mountain', 'di gunung tinggi'], strike: ['Meteor strike', 'Hujan Meteor'], line: ['You aim it. Small circle, very hot. Every house and small building in it is gone, barracks and other strong buildings lose 60%, a palace or town loses half. Soldiers lose 60%.', 'Anda sasarkan. Bulatan kecil, sangat panas. Semua rumah dan bangunan kecil musnah, berek dan bangunan kukuh lain hilang 60%, istana atau kota hilang separuh. Askar hilang 60%.'] },
  laut: { r: 2, unit: 'b_laut', icon: '🐙', power: '🌀', place: ['on the island in the ocean', 'di pulau tengah laut'], strike: ['Hurricane', 'Taufan'], line: ['You aim it. Blows away up to 8 houses and small buildings in the circle. Strong buildings lose 40%, a palace or town loses half. Soldiers lose 30%.', 'Anda sasarkan. Menerbangkan hingga 8 rumah dan bangunan kecil dalam bulatan. Bangunan kukuh hilang 40%, istana atau kota hilang separuh. Askar hilang 30%.'] },
  ogre: { r: 3, unit: 'b_ogre', icon: '👹', power: '💥', place: ['in the deep pit', 'di dalam lubang besar'], strike: ['Earthquake', 'Gempa Bumi'], line: ['You aim it. Big circle. All walls and towers and up to 5 houses fall, other buildings lose 30%, a palace or town loses half. Work stops for 30 seconds.', 'Anda sasarkan. Bulatan besar. Semua tembok dan menara serta hingga 5 rumah roboh, bangunan lain hilang 30%, istana atau kota hilang separuh. Kerja henti 30 saat.'] },
};
// what a great power does. men: share of the soldiers, small: how many houses and other small buildings fall (the closest first), strong: share of the strong buildings, stop: seconds without work
export const POWER = { garuda: { men: 0.6, small: 99, strong: 0.6 }, laut: { men: 0.3, small: 8, strong: 0.4 }, ogre: { men: 0.15, small: 5, strong: 0.3, walls: true, stop: 30 } };
const STRONG = new Set(['balai', 'berek', 'panah', 'kandang', 'pandai', 'pelabuhan', 'mistik', 'wonder']); // everything else that is not a palace or a town is small
export const isStrong = t => STRONG.has(t);
export const BOSS_IDS = Object.keys(BOSSES), BOSS = { at: 10, again: 120, cool: 180, warn: 5, prize: { gold: 500, food: 300, iron: 300 }, half: 0.5 }; // at: minutes. again: seconds until a beaten boss comes back. cool: seconds until a used power is ready again
export const bossOf = k => { const b = BOSSES[k]; return { ...b, name: P(UNIT_N[b.unit]), place: P(b.place), strike: P(b.strike), line: P(b.line) }; };
export const isBoss = u => !!(UNITS[u] && UNITS[u].boss);
// ---------- night, hidden weapon, trader ----------
const DAY = 200, NIGHT = 100;
export function nightAt(t) { const u = t % (DAY + NIGHT); return u < DAY ? 0 : Math.max(0, Math.min(1, (u - DAY) / 10, (DAY + NIGHT - u) / 10)); } // 0 day .. 1 night
export const isDark = t => nightAt(t) > 0.5, nightNo = t => Math.floor(t / (DAY + NIGHT)); // nightNo: 0 for the first night
// how far somebody sees: one tile less in the dark, but buildings with torches (light) keep their circle
export const sightOf = (d, dark) => dark ? d.light || Math.max(1, (d.sight || 2) - 1) : d.sight || 2;
// who is stronger in the dark. all: every soldier of that nation
export const NIGHT_FX = { ghost: { atk: 1.3, def: 0.7, spd: 1.2 }, ponti: { atk: 1.3, def: 0.7, spd: 1.2 }, minyak: { atk: 1.2, def: 0.8, spd: 1.25 }, japan: { hero: { atk: 1.4, def: 0.8, spd: 1.15 } }, daiviet: { all: { atk: 1.15, def: 1, spd: 1 } } };
export const nightFx = (kingdom, type) => NIGHT_FX[type] || (NIGHT_FX[kingdom] || {})[type] || (NIGHT_FX[kingdom] || {}).all || null;
export const MOON = { warn: 30, wait: 4 }; // one full moon in a match: ghosts cost no Spirit. wait: seconds between two free calls
const RELIC = { melaka: ['Taming Sari keris', 'Keris Taming Sari'], ayutthaya: ['Sword of Naresuan', 'Pedang Naresuan'], japan: ['Muramasa blade', 'Pedang Muramasa'] };
export const relicName = k => P(RELIC[k] || RELIC.melaka), RELIC_FX = { atk: 1.6, def: 0.6 };
export const TRADER = { first: 240, stay: 90, again: 210, offers: [['tiger', 6, 260], ['ponti', 3, 280], ['pirate', 14, 240], ['golem', 1, 420], ['minyak', 3, 260], ['galah', 1, 420], ['dragon', 1, 600]] };
// names of the lands around the wild places
const PLACE_N = { l_lanun: ['Pirate beach', 'Pantai Lanun'], l_pokok: ['Haunted wood', 'Hutan Berhantu'], l_naga: ['Burnt land of the dragon', 'Tanah Hangus Naga'], l_batu: ['Valley of the stone giant', 'Lembah Gergasi Batu'], l_rimau: ['Tiger bamboo', 'Rimba Buluh Harimau'], l_minyak: ['Black oil swamp', 'Paya Minyak Hitam'], l_galah: ['Misty bamboo', 'Buluh Berkabus'], l_duyung: ['Coral lagoon', 'Lagun Karang'], l_emas: ['Land of gold', 'Bumi Emas'], l_bunian: ['Hidden village', 'Kampung Bunian'] };
export const placeName = t => PLACE_N[t] ? P(PLACE_N[t]) : '';
export const LAIR_IDS = Object.keys(LAIRS), LAIR_TAKE = 5; // seconds to stand beside it
export const isLair = t => !!LAIRS[t];
// how far a soldier reaches: guns from the third age on
export const reachOf = (st, type, age) => st.range + (age >= 2 && (type === 'sword' || type === 'archer' || type === 'cavalry' || type === 'siege') ? 1 : 0);
export const LOOT_FROM = { gold: ['emas', 'pasar'], food: ['sawah', 'jeti', 'pelabuhan'], iron: ['besi', 'pandai'], wood: ['kayu'] };
// no ghosts here: near a palace, a town or a ward post of somebody else
export const shieldOf = type => BUILDINGS[type].ward || (type === 'istana' ? 3 : type === 'kota' ? 2 : 0);

export function unitStats(kingdom, type) {
  const base = UNITS[type];
  const k = (KINGDOM_UNIT[kingdom] || {})[type] || {};
  return { ...base, ...k, cost: k.cost || base.cost };
}
// one name only, in the chosen language
export function bldName(kingdom, type) {
  if (type === 'wonder') return P(KINGDOMS[kingdom].wonder);
  if (type === 'mistik' && KINGDOMS[kingdom].house) return P(KINGDOMS[kingdom].house);
  return P([BUILDINGS[type].en, BUILDINGS[type].name]);
}
export function unitName(kingdom, type, age) { const e = age >= 0 && ERA[kingdom] && ERA[kingdom][type]; return P(e ? e[age] : KINGDOMS[kingdom].units[type] || UNIT_N[type]); }

export const PLAYER_COLORS = ['#f2c230', '#d23a2e', '#3a5fc8', '#3fae4a', '#9b4fd1', '#f08a24', '#22b5b0', '#e85d9e', '#e8e8e8', '#5a5a5a'];
export const MATCH_SECONDS = 20 * 60;
export const WONDER_HOLD = 180;

export const SIZES = { small: ['Small', 'Kecil'], medium: ['Medium', 'Sederhana'], large: ['Large', 'Besar'], huge: ['Huge', 'Sangat besar'] };
export const sizeName = k => P(SIZES[k]);
// wild: the creatures that live there. Mermaids and pirates only where there is much water
export const MAPS = {
  padang: { name: ['Green Plains', 'Padang Hijau'], line: ['Open land. Easy to build and to fight.', 'Tanah lapang. Mudah membina dan berperang.'], wild: ['l_rimau', 'l_batu', 'l_naga', 'l_emas', 'l_bunian', 'l_pokok'] },
  sungai: { name: ['Great River', 'Sungai Besar'], line: ['Rivers between the kingdoms. Hold the crossings.', 'Sungai memisahkan kerajaan. Kawal laluan darat.'], wild: ['l_duyung', 'l_lanun', 'l_minyak', 'l_rimau', 'l_bunian', 'l_emas', 'l_pokok'] },
  gunung: { name: ['Mountain Pass', 'Lembah Gunung'], line: ['Mountains with a few narrow passes.', 'Gunung dengan beberapa laluan sempit.'], wild: ['l_naga', 'l_batu', 'l_galah', 'l_emas', 'l_rimau', 'l_bunian'] },
  pulau: { name: ['Islands', 'Kepulauan'], line: ['Every kingdom has an island. Build boats to attack.', 'Setiap kerajaan ada pulau. Bina bot untuk menyerang.'], wild: ['l_duyung', 'l_lanun', 'l_naga', 'l_emas', 'l_bunian', 'l_pokok'] },
  rimba: { name: ['Deep Jungle', 'Rimba Tebal'], line: ['Trees everywhere and a lake in the middle.', 'Hutan di merata tempat dan tasik di tengah.'], wild: ['l_pokok', 'l_minyak', 'l_galah', 'l_rimau', 'l_batu', 'l_bunian'] },
};
export const MAP_IDS = Object.keys(MAPS), wildOf = k => (MAPS[k] || MAPS.padang).wild, mapsWith = t => MAP_IDS.filter(k => MAPS[k].wild.includes(t)), wildIcons = k => wildOf(k).map(t => LAIRS[t].icon).join(' ');
export const mapName = k => P(MAPS[k].name), mapLine = k => P(MAPS[k].line);

export function mapSizeFor(players, size) {
  const want = { small: 260, medium: 480, large: 900, huge: 1536 }[size]; if (want) return Math.max(want, players * 105); // enough room for everybody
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
  if (age >= 3 && u !== 'ship') c.gold = (c.gold || 0) + 4;
  if (age >= 2 && (u === 'sword' || u === 'cavalry' || u === 'archer')) c.iron = (c.iron || 0) + 2;
  return c;
}
export function buildCostFor(kingdom, type, countSame) {
  const c = { ...BUILDINGS[type].cost };
  if (type === 'pelabuhan' && kingdom === 'melaka') for (const k in c) c[k] = Math.ceil(c[k] / 2);
  if (type === 'kota') for (const k in c) c[k] = Math.ceil(c[k] * (1 + 0.5 * countSame));
  if (type === 'pos') for (const k in c) c[k] = Math.ceil(c[k] * (1 + 0.15 * countSame));
  if (type === 'rumah' || type === 'sawah' || type === 'kayu') { const m = 1 + Math.max(0, countSame - 4) * 0.1; for (const k in c) c[k] = Math.ceil(c[k] * m); }
  return c;
}
// the usual price of a building that stands there (a gate was a wall first). Only other prices travel in the snapshot.
export function usualPaid(kingdom, type) {
  const c = buildCostFor(kingdom, type, 0), from = BUILDINGS[type].from; if (from) { const f = buildCostFor(kingdom, from, 0); for (const k in f) c[k] = (c[k] || 0) + f[k]; } return c;
}
// taking a building down: everything back while it is still being built, half once it is done
export function refundFor(paid, done) { const out = {}; for (const k in paid) { const n = done ? Math.floor(paid[k] / 2) : paid[k]; if (n > 0) out[k] = n; } return out; }
export function unitTimeFor(kingdom, u) {
  if (u === 'rakyat') return RAKYAT.time;
  let t = unitStats(kingdom, u).time; if (kingdom === 'ayutthaya' && u === 'cavalry') t *= 0.7; return t;
}
// mending costs 40% of the price for the part that is broken. hp = health in percent
export function repairCostFor(kingdom, type, hp) {
  const base = type === 'istana' ? { wood: 250, gold: 60 } : BUILDINGS[type].cost, out = {};
  for (const k in base) out[k] = Math.max(1, Math.ceil(base[k] * 0.4 * (100 - hp) / 100)); return out;
}
