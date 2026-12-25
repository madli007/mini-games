/* ALUMINIJADA — naloge.js: dvanajst nalog z enim strelom — karte (oznaka n:<številka>) in zapisi v obliki misije (n-1 … n-12). Kovinar stoji na strelišču: brez hoje in ure, sam sebe ne poškoduje.
   Karte vrne karta(), izbirnik in soba jih ne poznata. Snov: 1 zemlja, 2 kovina, 3 jeklo, 4 led, 0 izreže. Rešitvi za ★ in ★★★ sta posneti v tests/aluminijada-misije/. */
const p = (m, x, y, w, h) => ({ k: 'prav', m, x, y, w, h }), l = (m, ...t) => ({ k: 'poli', m, p: t }), g = (m, ...t) => ({ k: 'poli', g: 1, m, p: t });
const VIDEZ = { grici: [1, 1, 1], police: [1.08, 0.97, 0.82], jama: [0.62, 0.6, 0.78], stolpi: [1.06, 0.93, 1.02], zima: [0.84, 1, 1.22] };
const sam = n => ({ k: 'sam', n, txt: n === 2 ? 'Podri vsaj dve tarči' : 'Podri vse tri tarče' }), T = (...m) => m.map(([x, y, hp], i) => ({ x, y, vr: 'tarca', oz: 't' + (i + 1), ...(hp ? { hp } : {}) })), S = (...m) => m.map(([x, y]) => ({ k: 'sod', x, y }));

/** [ime, orožje, vrsta videza, { W, voda, veter, x, y, smer, oblike, tarce, sodi, cilj, txt, zv, opis, namig, zaloga }] */
const SEZNAM = [
  ['Čez zid', 'kovicnik', 'grici', { x: 90, y: 499, oblike: [p(1, -20, 500, 860, 240), p(3, 180, 380, 20, 120), p(1, 400, 440, 460, 80)], tarce: T([292, 499], [259, 499], [325, 499]), opis: 'Zid je previsok za raven strel. Visok lok ga preleti.', namig: 'Pomeri strmo navzgor, precej nad 45 stopinj, in močno.' }],
  ['Nazaj čez glavo', 'kovicnik', 'stolpi', { x: 470, y: 499, veter: -9, oblike: [p(1, -20, 500, 860, 240), p(3, 420, 390, 14, 110), p(3, 420, 378, 36, 12)], tarce: T([270, 499], [241, 499], [299, 499]), opis: 'Zid in streha za tabo, veter 9 v levo. Tarče so za zidom.', namig: 'Ustreli v desno, veter raketo prinese nazaj čez tvojo glavo.' }],
  ['V isti črti', 'zebljalnik', 'police', { x: 80, y: 499, oblike: [p(1, -20, 500, 860, 240), p(2, 420, 452, 26, 8), p(3, 470, 470, 40, 30)], tarce: T([260, 499], [400, 499], [488, 469]), sodi: S([433, 451]), zaloga: -1, zv: [sam(2), sam(3)], opis: 'Žebljalnik ima v eni uporabi dva ravna strela. Tarče so tri.', namig: 'Prva tarča zakriva drugo. Sod na polici opravi z dvema naenkrat.' }],
  ['Na dno jaška', 'sodcek', 'jama', { x: 90, y: 339, oblike: [p(1, -20, 340, 420, 400), p(1, 520, 340, 340, 400), p(1, 400, 600, 120, 140), l(1, [330, 340], [400, 400], [400, 340]), p(0, 396, 334, 130, 266), p(3, 520, 200, 14, 180)], tarce: T([460, 599], [430, 599], [492, 599]), opis: 'Jašek je globok. Sodček mora počiti šele na dnu.', namig: 'Vžigalnik nastavi na 4 ali 5 sekund.' }],
  ['Dva odboja', 'rondela', 'stolpi', { x: 222, y: 399, oblike: [p(1, -20, 400, 260, 340), p(1, 240, 560, 620, 180), p(3, 330, 440, 260, 12), p(3, 330, 548, 270, 12), p(3, 588, 440, 12, 120)], tarce: T([545, 547], [523, 547], [567, 547]), opis: 'Rondela se od jekla odbije do trikrat. Tarče so na koncu jeklenega rova.', namig: 'Meri v odprtino rova: od tal v strop in od stropa v tarče.' }],
  ['Skok čez prepad', 'kolut', 'zima', { x: 80, y: 239, oblike: [l(1, [-20, 240], [110, 240], [300, 400], [340, 408], [372, 396], [372, 740], [-20, 740]), p(1, 470, 470, 390, 270)], tarce: T([528, 469], [558, 469], [622, 469]), sodi: S([592, 469]), opis: 'Kolut se po klancu zaleti in preskoči prepad.', namig: 'Močnejši met pomeni daljši skok. Če preleti prvo tarčo, doseže tudi sod.' }],
  ['Trije naenkrat', 'ostruzki', 'grici', { x: 90, y: 399, oblike: [p(1, -20, 400, 240, 340), p(1, 200, 520, 660, 220)], tarce: T([500, 519], [468, 519], [532, 519]), opis: 'Ostružki se ob dotiku razletijo na pet drobcev.', namig: 'Drobci odletijo na obe strani. Zadeni srednjo tarčo od zgoraj.' }],
  ['Skozi strop', 'termit', 'jama', { x: 240, y: 339, oblike: [p(1, -20, 340, 280, 400), p(1, 240, 480, 600, 260), p(1, 250, 400, 430, 24), p(2, 500, 230, 14, 170)], tarce: T([478, 479], [454, 479], [546, 479]), sodi: S([506, 479]), opis: 'Tarče so pod debelim stropom. Termit pregori navpičen rov.', namig: 'Steber na strehi ustavi predolg met, sod je tik pod njim.' }],
  ['Za vogal', 'hrosc', 'stolpi', { x: 400, y: 299, oblike: [p(1, 330, 300, 140, 40), p(1, 380, 330, 30, 100), p(1, -20, 420, 880, 320)], tarce: T([520, 419], [536, 419], [552, 419]), opis: 'Hrošč leze po tleh, stenah in stropu. Izbereš samo smer.', namig: 'Preden se odločiš, s prstom sledi robu ploščadi v obe smeri.' }],
  ['Med strehama', 'lonec', 'police', { x: 80, y: 399, oblike: [p(1, -20, 400, 240, 340), p(1, 200, 520, 660, 220), p(3, 320, 420, 60, 10), p(3, 404, 420, 24, 10), p(3, 452, 420, 46, 10), p(3, 522, 420, 200, 10)], tarce: T([440, 519], [510, 519], [392, 519]), opis: 'Kapljice padajo z neba, streha jih ustavi.', namig: 'Lonec polije širok pas. Meri na sredino med režama.' }],
  ['Čez rob', 'kladivo', 'zima', { x: 410, y: 399, oblike: [p(1, 300, 400, 160, 340)], voda: 560, tarce: T([424, 399, 60], [432, 399, 60], [439, 399, 60]), txt: 'Odbij tarčo v vodo', opis: 'Udarec tarče ne izloči, voda pa jo.', namig: 'Kladivo odbije v smeri namerjanja.' }],
  ['Verižna reakcija', 'sodcek', 'jama', { x: 90, y: 339, oblike: [p(1, -20, 340, 260, 400), p(1, 220, 520, 640, 220)], tarce: T([660, 519], [414, 519], [500, 519]), sodi: S([480, 519], [530, 519], [580, 519], [630, 519]), zv: [sam(3), { k: 'sodi', n: 4 }], opis: 'Štirje sodi v vrsti. Prvi prižge drugega.', namig: 'Sodček naj poči ob prvem sodu.' }],
];
export const NALOGE = SEZNAM.map(([ime, w, videz, o], i) => {
  const st = i + 1;
  return {
    id: 'n-' + st, ime, vrsta: 'uganka', karta: 'n:' + st, seme: 'n' + st, opis: o.opis, namig: o.namig, orozje: w,
    jaz: { enote: [{ x: o.x, y: o.y, smer: o.smer || 1 }], zaloga: { [w]: o.zaloga || 1 } },
    drugi: [{ obrat: 'tarce', stran: 1, miruje: 1, enote: o.tarce }], predmeti: o.sodi || [],
    pravila: { cas: 45, najPotez: 1, veter: [o.veter || 0, o.veter || 0], strelisce: { veter: [o.veter || 0] } },
    cilj: [{ k: 'izloci', kdo: 't1', txt: o.txt || 'Zadeni označeno tarčo', kr: 'Tarča' }], zvezdici: o.zv || [sam(2), sam(3)], skripte: [],
  };
});
export const naloga = id => NALOGE.find(q => q.id === id) || null;
export const KARTE_NALOG = Object.fromEntries(SEZNAM.map(([ime, , videz, o], i) => ['n:' + (i + 1), { id: 'n:' + (i + 1), ime, vel: 'S', opis: '', W: o.W || 840, H: 720, voda: o.voda || 676, mine: 0, sodi: 0, ekipe: [1, 1], mesta: [], vrsta: videz, izgled: VIDEZ[videz], ...(videz === 'zima' ? { sneg: 1 } : {}), oblike: o.oblike }]));
