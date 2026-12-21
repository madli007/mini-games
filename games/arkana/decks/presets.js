/* =====================================================================
   Arkana — prednastavljeni decki (30 kart): 6 iz kompleta Zora arkan (en za vsak element, tudi začetni decki)
   in 2, ki mešata oba kompleta (set: 'mrak'; niso začetni).
   Uglašeni s simulacijo (tests/arkana-sim.js, rezultat v README.md).
   ===================================================================== */

const expand = list => Object.entries(list).flatMap(([id, n]) => Array(n).fill(id));

/** diff: zahtevnost za igralca (1 za začetnike, 2 srednje, 3 za izkušene); samo prikaz pri izbiri. */
export const PRESETS = [
  {
    id: 'kresni-ogenj', diff: 1, name: 'Kresni ogenj', element: 'Ogenj', icon: '🔥',
    desc: 'Napad od prve poteze: hitra bitja, Prebojnost in neposredna škoda. Konča, preden se nasprotnik postavi.',
    cards: {
      'iskrica': 3, 'ognjeni-lisjak': 3, 'plamenski-skrat': 2, 'kurentov-plesalec': 3, 'kresna-vila': 2, 'ognjeni-petelin': 3,
      'kresnik': 1, 'lintvern': 1, 'zmaj-smarne-gore': 1,
      'ognjeni-dih': 2, 'kurentov-ples': 2, 'kresna-noc': 1, 'zlatorogov-rog': 1,
      'ognjeni-zid': 2, 'iskre-v-slami': 2, 'zrcalo-resnice': 1,
    },
  },
  {
    id: 'globine-ljubljanice', diff: 2, name: 'Globine Ljubljanice', element: 'Voda', icon: '🌊',
    desc: 'Vrni nasprotnikova bitja v roko, zdrži za visoko obrambo in udari, ko je polje prazno.',
    cards: {
      'rakec-iz-potoka': 2, 'vodna-vila': 1, 'vidra-s-krke': 3, 'vodomec': 3, 'bistriski-povodnjak': 2, 'duh-jezera': 2,
      'kacja-kraljica': 2, 'povodni-moz': 1, 'ledeni-velikan': 1,
      'plima': 3, 'jutranja-megla': 1, 'zlatorogov-rog': 1, 'carobni-napoj': 1,
      'vrtinec': 2, 'poplava': 2, 'kamniti-zid': 1, 'zrcalo-resnice': 1, 'verige': 1,
    },
  },
  {
    id: 'pohorski-skrati', diff: 1, name: 'Pohorski škrati', element: 'Zemlja', icon: '⛰️',
    desc: 'Straža in debela obramba. Škratje si pomagajo med seboj, velikani pa pridejo počasi, a za vedno.',
    cards: {
      'jazbec-varuh': 2, 'rudarski-skrat': 3, 'skrat-z-lucko': 3, 'perkmandeljc': 3, 'kamniti-moz': 2, 'medved-s-sneznika': 3,
      'peter-klepec': 1, 'gorski-velikan': 1, 'speci-kralj': 1,
      'zemeljski-plaz': 2, 'zlatorogov-rog': 2, 'kamnita-koza': 1,
      'medvedja-jama': 2, 'kamniti-zid': 2, 'verige': 2,
    },
  },
  {
    id: 'vetrovi-nanosa', diff: 3, name: 'Vetrovi Nanosa', element: 'Zrak', icon: '🌪️',
    desc: 'Vleci, vleci, vleci. Hitri uroki v nasprotnikovi potezi in ptice, ki napadajo iz zraka.',
    cards: {
      'lastovka': 3, 'sraka-tatica': 2, 'vila-z-nanosa': 3, 'duh-burje': 3, 'veternica': 2, 'orel-s-triglava': 3,
      'vedomec': 1, 'zlati-ptic': 1, 'vetrni-zmaj': 1,
      'burja': 2, 'vrtinec-misli': 2, 'krila-vetra': 2,
      'protiveter': 2, 'vetrna-past': 2, 'prazen-sod': 1,
    },
  },
  {
    id: 'straza-svita', diff: 2, name: 'Straža svita', element: 'Svetloba', icon: '☀️',
    desc: 'Zdravi se, ščiti in prekliči napade. Dolg dvoboj je tvoj dvoboj.',
    cards: {
      'soncni-sokol': 2, 'svetlobna-vila': 3, 'danica': 2, 'beli-konj': 3, 'bela-zena': 2, 'vitez-svetle-sulice': 3,
      'rojenice': 1, 'zarja': 1, 'zlatorog': 1,
      'studenec-zivljenja': 1, 'triglavska-roza': 2, 'svetli-scit': 1, 'zlatorogov-rog': 1,
      'blescava': 2, 'scit-svetlobe': 2, 'zrcalo-resnice': 2, 'verige': 1,
    },
  },
  {
    id: 'nocna-mora', diff: 3, name: 'Nočna mora', element: 'Senca', icon: '🌑',
    desc: 'Obrnjena bitja, zanke in vstajenje iz Pozabe. Kar uničiš, se vrne.',
    cards: {
      'nocna-vesca': 3, 'nocni-skrat': 3, 'crni-macek': 3, 'grobni-duh': 2, 'mora': 2, 'volkodlak': 3,
      'pesoglavec': 1, 'hudi-duh-ursljegore': 1, 'trot': 1,
      'klic-iz-pozabe': 2, 'temni-obred': 2, 'prekletstvo': 2,
      'senca-zanka': 2, 'pajkova-mreza': 1, 'vstajenje-iz-megle': 2,
    },
  },
  {
    id: 'coprniski-zbor', diff: 2, name: 'Coprniški zbor', element: 'Senca', icon: '🧙', set: 'mrak',
    desc: 'Ena coprnica je sumljiva, tri so težava: Zveza jih krepi, kozel in Slivnica jih pripeljeta iz decka.',
    cards: {
      'coprniska-vajenka': 3, 'coprnica-z-metlo': 3, 'zeliscarka': 3, 'torklja': 2, 'coprnica-tocarica': 2, 'crni-macek': 2, 'volkodlak': 1,
      'krastaca-s-krima': 1, 'blodna-vesca': 1, 'coprniski-kozel': 1, 'vrhovna-coprnica': 1,
      'let-na-slivnico': 2, 'blodne-luci': 1, 'klic-iz-pozabe': 1, 'prekletstvo': 1,
      'coprniski-krog': 1, 'senca-zanka': 2, 'vstajenje-iz-megle': 2,
    },
  },
  {
    id: 'zivo-barje', diff: 2, name: 'Živo Barje', element: 'Zemlja', icon: '🌿', set: 'mrak',
    desc: 'Rastje zdrži prvo potezo in se nato prebudi. Kdor počaka, dobi gozd, ki hodi.',
    cards: {
      'sotni-mah': 2, 'rosika': 3, 'hrast-starosta': 3, 'lesnik': 3, 'polh': 2, 'medved-s-sneznika': 2, 'perkmandeljc': 1, 'rudarski-skrat': 2, 'jazbec-varuh': 1,
      'jamski-medved': 1, 'ajd': 1,
      'cvetenje-barja': 1, 'zemeljski-plaz': 1, 'objem-korenin': 1, 'mocvirska-logarica': 1,
      'gozd-se-zapre': 2, 'kamniti-zid': 1, 'verige': 1, 'medvedja-jama': 1,
    },
  },
];

for (const d of PRESETS) d.list = expand(d.cards);
/** Decki, ki jih lahko izbereš kot začetnega (samo karte 1. kompleta). */
export const STARTER_PRESETS = PRESETS.filter(d => !d.set);

export const presetById = id => PRESETS.find(d => d.id === id) || null;
