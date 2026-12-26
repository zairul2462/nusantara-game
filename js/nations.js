// The nations and the "choose your nation" screen. Open ones can be played now, the others are shown as a preview.
import { T } from './lang.js';
import { unitName, unitNote, KINGDOM_IDS, KINGDOMS, bldName, bldUse, ageName, LAIR_IDS, LAIR_TAKE, PLAYER_COLORS, mapsWith, mapName } from './data.js';
import { showLive } from './pics.js';
import { play } from './audio.js';

const P = p => T(p[0], p[1]), $ = id => document.getElementById(id);
export const PRICE = 'RM2';
const STAT = [['Foot soldiers', 'Askar darat'], ['Archers', 'Pemanah'], ['Riders', 'Pasukan tunggangan'], ['Navy', 'Tentera laut'], ['Economy', 'Ekonomi']];
// stat: 1 to 5, same order as STAT. unit: a type of the game for open nations, or [name, note] for the coming ones. pos: which part of the picture to show
export const NATIONS = {
  melaka: { land: ['Malay', 'Melayu'], name: ['Melaka Sultanate', 'Kesultanan Melaka'], stat: [3, 4, 3, 4, 5], pos: '70% 10%',
    line: ['Rulers of the richest port in the East.', 'Penguasa pelabuhan terkaya di Timur.'],
    intro: ['Every ship between India and China stops at Melaka. Grow rich from trade, then send silat warriors led by Hang Tuah.', 'Semua kapal antara India dan China singgah di Melaka. Jadi kaya dengan berdagang, kemudian hantar pendekar silat pimpinan Hang Tuah.'],
    only: [['Market makes 30% more gold', 'Pasar beri 30% lebih emas'], ['Gold mines make 15% more', 'Lombong emas beri 15% lebih'], ['Harbour costs half', 'Pelabuhan separuh harga']], units: ['sword', 'siege', 'archer', 'hero'] },
  ayutthaya: { land: ['Thailand', 'Thailand'], name: ['Ayutthaya Kingdom', 'Kerajaan Ayutthaya'], stat: [3, 3, 5, 3, 4], pos: '50% 8%',
    line: ['War elephants and golden palaces.', 'Gajah perang dan istana emas.'],
    intro: ['Endless rice fields feed a huge army. King Naresuan rides to war on an elephant, and enemies lose heart when he comes near.', 'Sawah yang luas memberi makan tentera yang besar. Raja Naresuan berperang di atas gajah, dan musuh hilang semangat bila baginda dekat.'],
    only: [['Rice fields make 25% more food', 'Sawah beri 25% lebih makanan'], ['Rides elephants, not horses', 'Menunggang gajah, bukan kuda'], ['Elephants train 30% faster', 'Gajah dilatih 30% lebih cepat']], units: ['sword', 'cavalry', 'siege', 'hero'] },
  japan: { land: ['Japan', 'Jepun'], name: ['Sengoku Japan', 'Jepun Sengoku'], stat: [5, 5, 3, 3, 3], pos: '50% 30%',
    line: ['Samurai who never give up.', 'Samurai yang tidak pernah mengalah.'],
    intro: ['Castles on stone hills and the best swordsmen in Asia. The fewer they are, the harder they fight, and a ninja waits in the dark.', 'Istana kota di atas bukit batu dan ahli pedang terbaik di Asia. Makin sedikit mereka, makin kuat mereka berlawan, dan ninja menunggu dalam gelap.'],
    only: [['+15% attack when a squad is under half strength', '+15% serangan bila pasukan kurang separuh'], ['Strongest swordsmen and archers', 'Askar pedang dan pemanah terkuat'], ['Cheap spearmen', 'Askar tombak murah']], units: ['sword', 'archer', 'spear', 'hero'] },
  majapahit: { land: ['Indonesia', 'Indonesia'], name: ['Majapahit Empire', 'Empayar Majapahit'], stat: [3, 2, 2, 5, 4], pos: '50% 8%',
    line: ['One oath to join all the islands.', 'Satu sumpah untuk menyatukan semua pulau.'],
    intro: ['From Java, Gajah Mada swore to unite the islands. Giant jong ships and bronze cannons carry that promise across the sea.', 'Dari Jawa, Gajah Mada bersumpah menyatukan Nusantara. Kapal jong gergasi dan meriam gangsa membawa janji itu merentas laut.'],
    only: [['Warships have 25% more health', 'Kapal perang 25% lebih kuat'], ['Boats carry 6 squads, not 4', 'Bot membawa 6 pasukan, bukan 4'], ['Piers make 20% more food', 'Jeti beri 20% lebih makanan']],
    units: [[['Bhayangkara guard', 'Pengawal Bhayangkara'], ['royal guard with a keris', 'pengawal diraja berkeris']], [['Shield spearmen', 'Tombak berperisai'], ['hold the line longer', 'bertahan lebih lama']], [['Cetbang cannon', 'Meriam cetbang'], ['light, moves fast', 'ringan, cepat bergerak']], [['Jong giant ship', 'Kapal jong'], ['the biggest ship of all', 'kapal paling besar']]] },
  khmer: { land: ['Cambodia', 'Kemboja'], name: ['Khmer Empire', 'Empayar Khmer'], stat: [3, 3, 5, 2, 4], pos: '50% 8%',
    line: ['Masters of water and elephants.', 'Pakar air dan gajah.'],
    intro: ['Great canals feed the largest city of its time. When war comes, elephants march with giant crossbows on their backs.', 'Terusan besar memberi makan kota terbesar pada zamannya. Bila perang tiba, gajah mara dengan busur gergasi di belakangnya.'],
    only: [['Rice fields beside water make 40% more', 'Sawah tepi air beri 40% lebih'], ['Elephants that shoot', 'Gajah yang boleh menembak'], ['Houses hold more people', 'Rumah muat lebih ramai']],
    units: [[['Long shield guard', 'Pengawal perisai panjang'], ['blocks arrows', 'menahan anak panah']], [['Khmer archers', 'Pemanah Khmer'], ['quick shots', 'panahan pantas']], [['War elephants', 'Gajah perang'], ['break any line', 'pecahkan semua barisan']], [['Ballista elephant', 'Gajah busur gergasi'], ['long range, strong hit', 'jarak jauh, serangan kuat']]] },
  daiviet: { land: ['Vietnam', 'Vietnam'], name: ['Dai Viet', 'Dai Viet'], stat: [4, 4, 2, 3, 3], pos: '50% 8%',
    line: ['The jungle fights on their side.', 'Hutan berpihak kepada mereka.'],
    intro: ['Small, clever and never beaten at home. They hide in bamboo forests, strike and vanish. Even the Mongols went home.', 'Kecil, bijak dan sukar dikalahkan di tanah sendiri. Mereka bersembunyi di hutan buluh, menyerang dan hilang. Tentera Mongol pun pulang.'],
    only: [['Squads in trees cannot be seen', 'Pasukan dalam hutan tidak nampak'], ['+20% attack from forest', '+20% serangan dari hutan'], ['Moves through jungle at full speed', 'Laju penuh dalam rimba']],
    units: [[['Bamboo pikemen', 'Askar tombak buluh'], ['strong against riders', 'kuat lawan pasukan tunggangan']], [['Jungle crossbows', 'Busur silang rimba'], ['shoot from hiding', 'menembak dari tempat sembunyi']], [['Tiger guard', 'Pengawal harimau'], ['first hit counts double', 'serangan pertama dua kali ganda']], [['Dragon cannon', 'Meriam naga'], ['burns wooden walls', 'membakar tembok kayu']]] },
  ming: { land: ['China', 'China'], name: ['Ming Dynasty', 'Dinasti Ming'], stat: [4, 5, 3, 3, 4], pos: '50% 8%',
    line: ['Great walls and fire arrows.', 'Tembok besar dan panah api.'],
    intro: ['Behind the longest wall in the world stands an army with gunpowder. Hold the wall, then fill the sky with rockets.', 'Di sebalik tembok terpanjang di dunia, berdiri tentera dengan ubat bedil. Pertahankan tembok, kemudian penuhkan langit dengan roket.'],
    only: [['Walls have 50% more health', 'Tembok 50% lebih kuat'], ['Upgrades finish 20% faster', 'Naik taraf siap 20% lebih cepat'], ['Gunpowder one age early', 'Ubat bedil seawal satu zaman']],
    units: [[['Shield guard', 'Pengawal perisai'], ['heavy armour', 'perisai badan tebal']], [['Repeating crossbow', 'Busur silang berulang'], ['shoots three times', 'menembak tiga kali']], [['Imperial riders', 'Pasukan berkuda diraja'], ['armoured horses', 'kuda berperisai']], [['Fire arrow cart', 'Kereta panah api'], ['28 rockets at once', '28 roket serentak']]] },
  joseon: { land: ['Korea', 'Korea'], name: ['Joseon Kingdom', 'Kerajaan Joseon'], stat: [3, 5, 2, 5, 3], pos: '50% 8%',
    line: ['Home of the turtle ship.', 'Tanah air kapal kura-kura.'],
    intro: ['Admiral Yi Sun-sin won against hundreds of ships with only a few. Iron spikes on the roof, a dragon at the front.', 'Laksamana Yi Sun-sin menang melawan ratusan kapal dengan hanya beberapa buah. Bumbung berduri besi, kepala naga di hadapan.'],
    only: [['Archers shoot 1 hex further', 'Pemanah menembak 1 petak lebih jauh'], ['Ships that cannot be boarded', 'Kapal yang tidak boleh ditawan'], ['Hall of learning costs less', 'Balai Ilmu lebih murah']],
    units: [[['Palace guard', 'Pengawal istana'], ['long blades', 'senjata bilah panjang']], [['Horn bow archers', 'Pemanah busur tanduk'], ['longest range', 'jarak paling jauh']], [['Hwacha', 'Hwacha'], ['a wall of arrows', 'hujan anak panah']], [['Turtle ship', 'Kapal kura-kura'], ['covered in iron', 'dilitupi besi']]] },
  chola: { land: ['India', 'India'], name: ['Chola Empire', 'Empayar Chola'], stat: [4, 2, 4, 5, 3], pos: '50% 8%',
    line: ['The navy that crossed an ocean.', 'Tentera laut yang merentas lautan.'],
    intro: ['Rajendra Chola sailed an army across the Bay of Bengal. Whip swords, war elephants and a fleet nobody expected.', 'Rajendra Chola melayarkan tentera merentas Teluk Benggala. Pedang cemeti, gajah perang dan armada yang tidak disangka.'],
    only: [['Ships move 25% faster', 'Kapal 25% lebih laju'], ['Soldiers fight at once when they land', 'Askar terus berlawan sebaik mendarat'], ['Trades with every kingdom', 'Berdagang dengan semua kerajaan']],
    units: [[['Urumi fighters', 'Pahlawan urumi'], ['whip sword hits many', 'pedang cemeti kena ramai']], [['Round shield guard', 'Pengawal perisai bulat'], ['strong defence', 'pertahanan kuat']], [['War elephants', 'Gajah perang'], ['break gates', 'pecahkan pintu kota']], [['Ocean warship', 'Kapal perang lautan'], ['fast and tall', 'laju dan tinggi']]] },
  mongol: { land: ['Mongolia', 'Mongolia'], name: ['Mongol Empire', 'Empayar Mongol'], stat: [2, 4, 5, 1, 3], pos: '50% 8%',
    line: ['The fastest army in the world.', 'Tentera terpantas di dunia.'],
    intro: ['Everybody rides. Genghis Khan’s horse archers shoot at full speed and are gone before you turn around.', 'Semua orang menunggang kuda. Pemanah berkuda Genghis Khan menembak sambil memecut dan hilang sebelum anda berpaling.'],
    only: [['Riders move 20% faster', 'Pasukan berkuda 20% lebih laju'], ['Shoots while moving', 'Menembak sambil bergerak'], ['Tents can pack up and move', 'Khemah boleh dilipat dan berpindah']],
    units: [[['Horse archers', 'Pemanah berkuda'], ['shoot at full speed', 'menembak sambil memecut']], [['Keshig guard', 'Pengawal Keshig'], ['heavy lances', 'tombak berat']], [['Steppe warriors', 'Pahlawan padang rumput'], ['tough and cheap', 'lasak dan murah']], [['Stone thrower', 'Pelontar batu'], ['breaks down walls', 'meruntuhkan tembok']]] },
};
// folklore of every nation: shaman, his or her power, ghost, what it steals, what it is
const FOLK = {
  melaka: [["Bomoh", "Bomoh"], ["Santau: poisons 5 enemy soldiers. They lose health for 15 seconds.", "Santau: meracun 5 askar musuh. Nyawa mereka berkurang selama 15 saat."], ["Toyol", "Toyol"], ["gold", "emas"], ["3 tiny thieves, unseen on the way. They steal every 3 seconds until somebody kills them.", "3 pencuri kecil, tidak nampak semasa berjalan. Mereka mencuri setiap 3 saat sehingga dibunuh."]],
  ayutthaya: [["Mor Phi", "Mor Phi"], ["Sak Yant: magic tattoos. 5 of your soldiers cannot fall for 10 seconds.", "Sak Yant: tatu sakti. 5 askar anda tidak boleh tumbang selama 10 saat."], ["Krasue", "Krasue"], ["food", "makanan"], ["Flying heads. They steal every 3 seconds, and villagers near them are too scared to work.", "Kepala terbang. Mereka mencuri setiap 3 saat, dan rakyat berdekatan terlalu takut untuk bekerja."]],
  japan: [["Onmyoji", "Onmyoji"], ["Ofuda: paper seals. An enemy squad cannot move or fight for 6 seconds.", "Ofuda: kertas azimat. Pasukan musuh tidak boleh bergerak atau menyerang 6 saat."], ["Oni", "Oni"], ["iron", "besi"], ["A big demon. It steals every 3 seconds and smashes the building with an iron club.", "Hantu besar. Ia mencuri setiap 3 saat dan memecahkan bangunan dengan belantan besi."]],
  majapahit: [["Dukun", "Dukun"], ["Flying keris: blades hunt the strongest enemy by themselves.", "Keris terbang: keris memburu musuh paling kuat dengan sendiri."], ["Genderuwo", "Genderuwo"], ["wood", "kayu"], ["A hairy giant from the forest who carries whole trees.", "Gergasi berbulu dari hutan yang memikul pokok."]],
  khmer: [["Kru Khmer", "Kru Khmer"], ["Blessing: every squad nearby hits harder for a while.", "Restu: semua pasukan berdekatan menyerang lebih kuat seketika."], ["Beisach", "Beisach"], ["food", "makanan"], ["A hungry ghost. The more it eats, the bigger it grows.", "Hantu lapar. Makin banyak ia makan, makin besar ia jadi."]],
  daiviet: [["Thay Phap", "Thay Phap"], ["Beans into soldiers: throws beans and small fighters stand up.", "Kacang jadi askar: menabur kacang dan askar kecil muncul."], ["Ma Troi", "Ma Troi"], ["villagers", "rakyat"], ["Little lights that lead villagers away from their work.", "Cahaya kecil yang memikat rakyat pergi dari tempat kerja."]],
  ming: [["Taoist master", "Guru Tao"], ["Thunder seal: lightning strikes one tile.", "Azimat guruh: kilat menyambar satu petak."], ["Jiangshi", "Jiangshi"], ["health", "nyawa"], ["Hopping ghosts who take life from soldiers and grow stronger.", "Hantu melompat yang menyedut nyawa askar dan jadi lebih kuat."]],
  joseon: [["Mudang", "Mudang"], ["Drum dance: heals every squad around her.", "Tarian gendang: menyembuhkan semua pasukan di sekelilingnya."], ["Dokkaebi", "Dokkaebi"], ["what the enemy has most", "hasil terbanyak musuh"], ["A goblin trickster with a magic club.", "Jembalang nakal dengan belantan sakti."]],
  chola: [["Mantravadi", "Mantravadi"], ["Cobra call: snakes guard a tile and bite who steps there.", "Seru tedung: ular mengawal satu petak dan mematuk siapa yang lalu."], ["Vetala", "Vetala"], ["upgrades", "naik taraf"], ["A bat spirit who takes secrets from the Hall of learning.", "Roh kelawar yang mengambil rahsia dari Balai Ilmu."]],
  mongol: [["Böö", "Böö"], ["Snow stone: a storm slows every enemy around.", "Batu salji: ribut melambatkan semua musuh sekeliling."], ["Chötgör", "Chötgör"], ["horses", "kuda"], ["A dark spirit of the steppe who leads riders astray.", "Roh gelap padang rumput yang menyesatkan pasukan berkuda."]],
};
export const NATION_IDS = Object.keys(NATIONS);
export const isOpen = k => KINGDOM_IDS.includes(k);
export const landName = k => P(NATIONS[k].land), nationName = k => P(NATIONS[k].name);
export const face = k => `assets/nations/${k}_f.webp`;
const SIEGE = ['breaks down walls', 'meruntuhkan tembok'];
const unitOf = (k, u) => typeof u === 'string' ? [unitName(k, u), unitNote(k, u) || (u === 'siege' ? P(SIEGE) : '')] : [P(u[0]), P(u[1])];

// pictures from the real models: how the army changes, and what comes from the folklore. Only for nations that are made
const AGES = () => [0, 1, 2, 3].map(ageName);
const PAINTED = ['melaka', 'ayutthaya', 'japan', 'majapahit', 'khmer', 'daiviet', 'ming', 'joseon', 'chola', 'mongol']; // assets/ages/*.webp: 4 ages across, foot soldier / archer / rider down
const ROW = [['Foot soldiers', 'Askar darat'], ['Archers', 'Pemanah'], ['Riders', 'Berkuda'], ['Tank', 'Kereta kebal']];
const painted = k => `<div class="neras art">${AGES().map(a => `<b>${a}</b>`).join('')}${['sword', 'archer', 'cavalry'].map((u, r) => [0, 1, 2, 3].map(a => { const n = isOpen(k) ? unitName(k, u, a) : P(ROW[r === 2 && a > 1 ? 3 : r]); return `<figure><i role="img" aria-label="${n}" style="background-image:url(assets/ages/${k}.webp);background-position:${a / 3 * 100}% ${r * 50}%"></i><figcaption>${n}</figcaption></figure>`; }).join('')).join('')}</div>`;
const eras = k => `<h4>${T('Army through the ages', 'Tentera mengikut zaman')}</h4>${painted(k)}
    <h4>${T('House of the folklore', 'Rumah mistik')}</h4><div class="nmyth one"><figure class="m-mistik"><canvas data-live="mistik" aria-hidden="true"></canvas><figcaption><small>${T('House', 'Rumah')}</small><b>${bldName(k, 'mistik')}</b><em>${P(LORE[k])}</em><span>${T('Trains two special people:', 'Melatih dua orang istimewa:')} <b>${unitName(k, 'shaman')}</b> ${T('and', 'dan')} <b>${unitName(k, 'hero')}</b>.</span>${how(T('Reach the second age, then Build > Army.', 'Capai zaman kedua, kemudian Bina > Tentera.'))}</figcaption></figure></div>
    <button class="nwild" data-n="${WILD}"><img alt="" src="assets/art/c_dragon.webp"><img alt="" src="assets/art/c_golem.webp"><span><b>${T('Creatures of the map', 'Makhluk di peta')}</b><small>${T('The dragon, the mermaid, the stone giant and more belong to nobody. See how to win them.', 'Naga, duyung, gergasi batu dan lain-lain bukan milik sesiapa. Lihat cara memenangi mereka.')}</small></span><i>›</i></button>`;
const how = t => `<span class="how"><i>${T('How to get it', 'Cara dapat')}</i>${t}</span>`;
const LORE = { melaka: ['A Toyol sleeps in the bottle.', 'Seekor Toyol tidur di dalam botol.'], ayutthaya: ['A Krasue waits in the golden cage.', 'Seekor Krasue menunggu di sangkar emas.'], japan: ['An Oni is locked in the sealed box.', 'Seekor Oni dikurung di dalam kotak azimat.'] };

// ---------- creatures of the map: the same for every nation, only the colour of the owner changes ----------
const WILD = 'wild', BEAST = {
  dragon: ['l_naga', ['Oldest creature of the land. Its fire never goes out.', 'Makhluk tertua di tanah ini. Apinya tidak pernah padam.'], ['Breathes fire from far and flies over walls. Each lair gives one dragon.', 'Menyembur api dari jauh dan terbang melepasi tembok. Setiap sarang beri seekor naga.']],
  golem: ['l_batu', ['A hill of the jungle that woke up angry.', 'Bukit di rimba yang terjaga dengan marah.'], ['Hits buildings 3 times harder. Each place gives one.', 'Pukulan 3 kali lebih kuat pada bangunan. Setiap tempat beri seekor.']],
  minyak: ['l_minyak', ['A man who gave himself to the black oil.', 'Lelaki yang menyerahkan diri kepada minyak hitam.'], ['Nobody sees him at night until he attacks or you stand beside him. Villagers near him stop working. Half of all arrows slide off. Each place gives three. A ward post shows him.', 'Tiada siapa nampak dia pada waktu malam sehingga dia menyerang atau anda di sebelahnya. Rakyat berdekatan berhenti bekerja. Separuh anak panah tergelincir. Setiap tempat beri tiga. Tiang Penangkal menampakkannya.']],
  galah: ['l_galah', ['Look up between the bamboo. Those are not trees.', 'Dongak di celah buluh. Itu bukan pokok.'], ['Steps over walls and straight up cliffs, no ramp needed. Sees very far. Each place gives one.', 'Melangkah tembok dan terus naik tebing tanpa cerun. Nampak sangat jauh. Setiap tempat beri seekor.']],
  duyung: ['l_duyung', ['Sailors hear her song and forget the way home.', 'Pelaut mendengar lagunya dan lupa jalan pulang.'], ['Lives in the sea. Pulls boats and warships down, hitting them twice as hard. Each grotto gives four.', 'Tinggal di laut. Menarik bot dan kapal perang ke dasar, pukulannya dua kali lebih kuat. Setiap gua beri empat.']] };
const wildPage = () => `<p class="nintro">${T('These creatures live on the map and belong to nobody. Win their place and they fight for you. They always look the same, only the cloth, the gem and the light take your colour.', 'Makhluk ini tinggal di peta dan bukan milik sesiapa. Menangi tempatnya dan mereka berperang untuk anda. Rupanya sentiasa sama, hanya kain, permata dan cahayanya ikut warna anda.')}</p>
    <div class="nmyth two">${Object.entries(BEAST).map(([u, [lair, lore, what]]) => `<figure class="m-${u}"><img class="paint" alt="" src="assets/art/c_${u}.webp"><figcaption><small>${bldName('wild', lair)}</small><b>${unitName('wild', u)}</b><em>${P(lore)}</em><span>${P(what)}</span>${how(T(`Beat the guard of the ${bldName('wild', lair)}, keep your soldiers beside it for ${LAIR_TAKE} seconds, then train it there.`, `Kalahkan pengawal ${bldName('wild', lair)}, kekalkan askar di sebelahnya selama ${LAIR_TAKE} saat, kemudian latih di sana.`) + `<br>${T('Lives on: ', 'Tinggal di: ')}<b>${mapsWith(lair).map(mapName).join(', ')}</b>`)}</figcaption><div class="inplay"><b>${T('In the match, in the colour of the owner', 'Dalam permainan, ikut warna pemilik')}</b><canvas data-live="${u}" aria-hidden="true"></canvas></div></figure>`).join('')}</div>
    <h4>${T('Other wild places', 'Tempat liar yang lain')}</h4><div class="nunits">${LAIR_IDS.filter(l => !Object.values(BEAST).some(b => b[0] === l)).map(l => `<figure><img alt="" loading="lazy" src="assets/art/${l}.webp"><figcaption><b>${bldName('wild', l)}</b><small>${bldUse(l)}</small></figcaption></figure>`).join('')}</div>`;

let cur = 'melaka', pick = null, back = null, chosen = null, browse = false, seen = null;
// o: now (the nation of this player), onPick(k), onBack(), browse (opened from the main menu)
export function openNations(o) { pick = o.onPick; back = o.onBack; chosen = o.now || null; browse = !!o.browse; cur = o.now || 'melaka'; seen = null; draw(); const on = $('nList').querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
export function draw() {
  const L = $('nList'), top = L.scrollTop, left = L.scrollLeft;
  L.innerHTML = NATION_IDS.map(k => `<button class="ncard ${isOpen(k) ? '' : 'locked'} ${k === cur ? 'on' : ''}" data-n="${k}" aria-pressed="${k === cur}"><img alt="" src="${face(k)}" width="56" height="56"><span><small>${landName(k)}</small><b>${nationName(k)}</b></span><i>${isOpen(k) ? k === chosen ? '✓' : '' : '🔒'}</i></button>`).join('') + `<button class="ncard wildc ${cur === WILD ? 'on' : ''}" data-n="${WILD}" aria-pressed="${cur === WILD}"><img alt="" src="assets/art/c_dragon.webp" width="56" height="56"><span><small>${T('For everybody', 'Untuk semua')}</small><b>${T('Creatures of the map', 'Makhluk di peta')}</b></span><i></i></button>`;
  L.scrollTop = top; L.scrollLeft = left; L.querySelectorAll('button').forEach(b => b.onclick = () => { cur = b.dataset.n; play('click'); draw(); });
  const D = $('nInfo'), g = $('nGo'); g.classList.toggle('hidden', cur === WILD); $('nNote').textContent = '';
  if (cur === WILD) { D.classList.remove('locked'); D.innerHTML = `<div class="nban wild"><img alt="" src="assets/art/c_golem.webp"><img alt="" src="assets/art/c_dragon.webp"><div><small>${T('For everybody', 'Untuk semua')}</small><h3>${T('Creatures of the map', 'Makhluk di peta')}</h3></div></div>` + wildPage(); showLive([...D.querySelectorAll('[data-live]')].map(c => [c, 'melaka', c.dataset.live, 1, PLAYER_COLORS])); if (seen !== cur) { D.scrollTop = 0; seen = cur; } return; }
  const n = NATIONS[cur], open = isOpen(cur); D.classList.toggle('locked', !open);
  D.innerHTML = `<div class="nban"><img alt="" src="assets/nations/${cur}.webp" style="object-position:${n.pos}"><div><small>${landName(cur)}</small><h3>${nationName(cur)}</h3><p>${P(n.line)}</p></div></div>
    <p class="nintro">${P(n.intro)}</p>
    <div class="ncols"><section><h4>${T('Strengths', 'Kekuatan')}</h4>${STAT.map((s, i) => `<div class="nstat"><span>${P(s)}</span><u role="img" aria-label="${n.stat[i]} / 5">${[1, 2, 3, 4, 5].map(q => `<i class="${q <= n.stat[i] ? 'on' : ''}"></i>`).join('')}</u></div>`).join('')}</section>
    <section><h4>${T('Only this nation', 'Hanya negara ini')}</h4><ul class="dash">${n.only.map(o => `<li>${P(o)}</li>`).join('')}</ul></section></div>
    <h4>${T('Folklore power', 'Kuasa mistik')}</h4><div class="nfolk">${[['s', 0, 1], ['g', 2, 4]].map(([c, a, d]) => { const f = FOLK[cur]; return `<figure class="${c}"><img alt="" loading="lazy" src="assets/nations/${cur}_${c}.webp"><figcaption><small>${c === 's' ? T('Shaman', 'Pawang') : T('Ghost', 'Hantu')}</small><b>${P(f[a])}</b>${c === 'g' ? `<em>${T('Steals ', 'Mencuri ')}${P(f[3])}</em>` : ''}<span>${P(f[d])}</span></figcaption></figure>`; }).join('')}</div>
    ${open ? eras(cur) : PAINTED.includes(cur) ? `<h4>${T('Army through the ages', 'Tentera mengikut zaman')}</h4>${painted(cur)}` : ''}
    <h4>${T('Special army', 'Tentera istimewa')}</h4><div class="nunits">${n.units.map((u, i) => { const [a, b] = unitOf(cur, u); return `<figure><img alt="" loading="lazy" src="assets/nations/${cur}_${i}.webp"><figcaption><b>${a}</b><small>${b}</small></figcaption></figure>`; }).join('')}</div>`;
  const lv = [...D.querySelectorAll('[data-live]')]; showLive(lv.map(c => [c, cur, c.dataset.live, 1, KINGDOMS[cur].color]));
  const wb = D.querySelector('.nwild'); if (wb) wb.onclick = () => { cur = WILD; play('click'); draw(); const on = $('nList').querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  if (seen !== cur) { D.scrollTop = 0; seen = cur; }
  g.classList.toggle('unlock', !open); g.textContent = !open ? T(`Unlock for ${PRICE}`, `Buka dengan ${PRICE}`) : browse ? T('Play this nation', 'Main negara ini') : cur === chosen ? T('Keep this nation', 'Kekalkan negara ini') : T('Choose this nation', 'Pilih negara ini');
  $('nNote').textContent = '';
}
$('nGo').onclick = () => { play('click'); if (!isOpen(cur)) { $('nNote').textContent = T('Coming soon', 'Akan datang'); return; } pick && pick(cur); }; // payment comes here later
$('nBack').onclick = () => { play('click'); back && back(); };
