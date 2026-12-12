/* =====================================================================
   Arkana — 6 prednastavljenih deckov (30 kart), en za vsak element.
   Uglašeni s simulacijo (tests/arkana-sim.js, rezultat v README.md).
   ===================================================================== */

const expand = list => Object.entries(list).flatMap(([id, n]) => Array(n).fill(id));

export const PRESETS = [
  {
    id: 'kresni-ogenj', name: 'Kresni ogenj', element: 'Ogenj', icon: '🔥',
    desc: 'Napad od prve poteze: hitra bitja, Prebojnost in neposredna škoda. Konča, preden se nasprotnik postavi.',
    cards: {
      'iskrica': 3, 'ognjeni-lisjak': 3, 'plamenski-skrat': 2, 'kurentov-plesalec': 3, 'kresna-vila': 2, 'ognjeni-petelin': 3,
      'kresnik': 1, 'lintvern': 1, 'zmaj-smarne-gore': 1,
      'ognjeni-dih': 2, 'kurentov-ples': 2, 'kresna-noc': 1, 'zlatorogov-rog': 1,
      'ognjeni-zid': 2, 'iskre-v-slami': 2, 'zrcalo-resnice': 1,
    },
  },
  {
    id: 'globine-ljubljanice', name: 'Globine Ljubljanice', element: 'Voda', icon: '🌊',
    desc: 'Vrni nasprotnikova bitja v roko, zdrži za visoko obrambo in udari, ko je polje prazno.',
    cards: {
      'rakec-iz-potoka': 2, 'vodna-vila': 1, 'vidra-s-krke': 3, 'vodomec': 3, 'bistriski-povodnjak': 2, 'duh-jezera': 2,
      'kacja-kraljica': 2, 'povodni-moz': 1, 'ledeni-velikan': 1,
      'plima': 3, 'jutranja-megla': 1, 'zlatorogov-rog': 1, 'carobni-napoj': 1,
      'vrtinec': 2, 'poplava': 2, 'kamniti-zid': 1, 'zrcalo-resnice': 1, 'verige': 1,
    },
  },
  {
    id: 'pohorski-skrati', name: 'Pohorski škrati', element: 'Zemlja', icon: '⛰️',
    desc: 'Straža in debela obramba. Škratje si pomagajo med seboj, velikani pa pridejo počasi, a za vedno.',
    cards: {
      'jazbec-varuh': 2, 'rudarski-skrat': 3, 'skrat-z-lucko': 3, 'perkmandeljc': 3, 'kamniti-moz': 2, 'medved-s-sneznika': 3,
      'peter-klepec': 1, 'gorski-velikan': 1, 'speci-kralj': 1,
      'zemeljski-plaz': 2, 'zlatorogov-rog': 2, 'kamnita-koza': 1,
      'medvedja-jama': 2, 'kamniti-zid': 2, 'verige': 2,
    },
  },
  {
    id: 'vetrovi-nanosa', name: 'Vetrovi Nanosa', element: 'Zrak', icon: '🌪️',
    desc: 'Vleci, vleci, vleci. Hitri uroki v nasprotnikovi potezi in ptice, ki napadajo iz zraka.',
    cards: {
      'lastovka': 3, 'sraka-tatica': 2, 'vila-z-nanosa': 3, 'duh-burje': 3, 'veternica': 2, 'orel-s-triglava': 3,
      'vedomec': 1, 'zlati-ptic': 1, 'vetrni-zmaj': 1,
      'burja': 2, 'vrtinec-misli': 2, 'krila-vetra': 2,
      'protiveter': 2, 'vetrna-past': 2, 'prazen-sod': 1,
    },
  },
  {
    id: 'straza-svita', name: 'Straža svita', element: 'Svetloba', icon: '☀️',
    desc: 'Zdravi se, ščiti in prekliči napade. Dolg dvoboj je tvoj dvoboj.',
    cards: {
      'soncni-sokol': 2, 'svetlobna-vila': 3, 'danica': 2, 'beli-konj': 3, 'bela-zena': 2, 'vitez-svetle-sulice': 3,
      'rojenice': 1, 'zarja': 1, 'zlatorog': 1,
      'studenec-zivljenja': 1, 'triglavska-roza': 2, 'svetli-scit': 1, 'zlatorogov-rog': 1,
      'blescava': 2, 'scit-svetlobe': 2, 'zrcalo-resnice': 2, 'verige': 1,
    },
  },
  {
    id: 'nocna-mora', name: 'Nočna mora', element: 'Senca', icon: '🌑',
    desc: 'Obrnjena bitja, zanke in vstajenje iz Pozabe. Kar uničiš, se vrne.',
    cards: {
      'nocna-vesca': 3, 'nocni-skrat': 3, 'crni-macek': 3, 'grobni-duh': 2, 'mora': 2, 'volkodlak': 3,
      'pesoglavec': 1, 'hudi-duh-ursljegore': 1, 'trot': 1,
      'klic-iz-pozabe': 2, 'temni-obred': 2, 'prekletstvo': 2,
      'senca-zanka': 2, 'pajkova-mreza': 1, 'vstajenje-iz-megle': 2,
    },
  },
];

for (const d of PRESETS) d.list = expand(d.cards);

export const presetById = id => PRESETS.find(d => d.id === id) || null;
