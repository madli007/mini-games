/* ALUMINIJADA — p2.js: 2. poglavje kampanje »Livarna« (misije 2-1 do 2-6). Roboti so pokvarjeni zaradi rje; za to ni kriv nihče iz livarne. */
const OSNOVNA = { kovicnik: -1, sodcek: -1, zebljalnik: -1, kladivo: -1, rondela: -1 };
export default [
  {
    id: '2-1', ime: 'Vroča tla', vrsta: 'boj', karta: 'livarna', seme: 'k21', opis: 'Prva gostujoča tekma: tri proti tri nad talino.',
    namig: 'Kdor stoji ob robu, je na pol poti v talino. Kladivo in Kolut ga potisneta čez, Kljuka pa tebe reši z roba.',
    jaz: { enote: [{ x: 258, y: 452 }, { x: 386, y: 482 }, { x: 658, y: 484 }], zaloga: { ...OSNOVNA, kolut: 2, kljuka: 3 } },
    drugi: [{ obrat: 'ft', stran: 1, bot: { t: 'vajenec', z: 'napadalen' }, zaloga: { ...OSNOVNA, kolut: 2 }, enote: [{ x: 930, y: 484 }, { x: 1218, y: 474 }, { x: 1090, y: 486 }] }],
    pravila: { cas: 45, veter: [-5, 5] },
    cilj: [{ k: 'izloci' }], zvezdici: [{ k: 'izgub', n: 1 }, { k: 'tekocina', n: 2 }],
    pogovor: {
      prej: [['joze', 'Dobrodošel v livarni. Pravilo je eno: talina je vroča. Vse drugo je priporočilo.'], ['nasprotnik', 'Mi smo pri vročini kot doma. Vi pa se že potite!'], ['jaz', 'To je samo navdušenje.']],
      potem: [['nasprotnik', 'Čestitke. Naslednjič prinesemo hlajenje.'], ['joze', 'Lepo. Ostanimo še malo, v livarni vedno potrebujejo pridne roke.']],
    },
  },
  {
    id: '2-2', ime: 'En strel', vrsta: 'uganka', karta: 'k:veriga', seme: 'k22', opis: 'En sam Kolut, trije sodi in tri tarče. Izbereš lahko samo enkrat.',
    namig: 'Kolut se po nagibu kotali sam. Prva tarča stoji tik ob sodu, sodi pa prižgejo drug drugega. Tretji sod čaka v jami, zato mora Kolut pasti blizu nje.',
    jaz: { enote: [{ x: 120, y: 330, smer: 1 }], zaloga: { kolut: 1 } },
    drugi: [{ obrat: 'tarce', stran: 1, miruje: 1, enote: [{ x: 442, y: 570, vr: 'tarca', oz: 't1' }, { x: 496, y: 522, vr: 'tarca', oz: 't2' }, { x: 543, y: 570, vr: 'tarca', oz: 't3' }, { x: 566, y: 590, hp: 20, vr: 'tarca', oz: 'skrita' }] }],
    predmeti: [{ k: 'sod', x: 470, y: 579 }, { k: 'sod', x: 522, y: 579 }, { k: 'sod', x: 584, y: 599 }],
    pravila: { cas: 60, veter: [0, 0], najPotez: 1 },
    cilj: [{ k: 'izloci', kdo: 't1' }, { k: 'izloci', kdo: 't2' }, { k: 'izloci', kdo: 't3' }], zvezdici: [{ k: 'sodi', n: 3 }, { k: 'izlocen', kdo: 'skrita', txt: 'Pade tudi skrita četrta tarča' }],
    pogovor: {
      prej: [['livar', 'Tri tarče, trije sodi in samo en Kolut. Pri nas to rešujemo med malico.'], ['joze', 'Najprej poglej, potem misli in šele nato streljaj.'], ['jaz', 'In če zgrešim?'], ['livar', 'Postavimo znova. Sodov imamo dovolj, potrpljenja tudi.']],
      potem: [['livar', 'Poči kot za novo leto! Zdaj bi rabili pometača.'], ['joze', 'Ne glej mene, jaz imam danes dopust.']],
    },
  },
  {
    id: '2-3', ime: 'Kokile na varno', vrsta: 'zbiranje', karta: 'k:kokile', seme: 'k23', opis: 'Talina uhaja. Poberi štiri kokile, preden jih zalije.',
    namig: 'Najprej nizki polici, visoka lahko počaka. Pod stropom je proga za Kljuko, Nosilec pa je most, če nočeš viseti.',
    jaz: { enote: [{ x: 110, y: 460, smer: 1 }], zaloga: { kljuka: -1, nosilec: 2, padalo: 2 } },
    predmeti: [{ k: 'zaboj', x: 251, y: 595, cilj: 1 }, { k: 'zaboj', x: 750, y: 601, cilj: 1 }, { k: 'zaboj', x: 905, y: 499, cilj: 1 }, { k: 'zaboj', x: 1220, y: 399, cilj: 1 }],
    pravila: { cas: 45, veter: [0, 0] },
    cilj: [{ k: 'poberi', n: 4 }], zvezdici: [{ k: 'potez', n: 5 }, { k: 'potez', n: 4 }],
    skripte: [{ ko: { krog: 2 }, vsak: 1, naredi: [{ k: 'gladina', n: 24 }] }],
    pogovor: {
      prej: [['livar', 'Zapah pušča in talina se dviga! Kokile so še na policah.'], ['joze', 'Najprej nizke, visoke počakajo. In ne beri napisov med tekom.'], ['jaz', 'Že grem!']],
      potem: [['livar', 'Vse štiri! Brez njih bi jutri ulivali v klobuke.'], ['jaz', 'Zapah je bil čisto rjav.'], ['joze', 'Rjav? V livarni aluminija? Čudno.']],
    },
  },
  {
    id: '2-4', ime: 'Ujeta izmena', vrsta: 'resevanje', karta: 'k:rov', seme: 'k24', opis: 'Dva sodelavca čakata za zasutimi stenami. Pridi do njiju.',
    namig: 'V steni pred prvo komoro je sod: Gorilnik ga prižge, zato rov usmeri malo navzgor, nad njim. Drugo komoro odpre Termit s strehe, do tja pa ti pomaga Nosilec.',
    jaz: { enote: [{ x: 200, y: 510, smer: 1 }], zaloga: { gorilnik: 4, termit: 2, nosilec: 2 } },
    drugi: [{ obrat: 'llt', stran: 0, miruje: 1, enote: [{ x: 616, y: 510, vr: 'ujet' }, { x: 868, y: 460, vr: 'ujet' }] }],
    predmeti: [{ k: 'sod', x: 560, y: 511 }],
    pravila: { cas: 45, veter: [0, 0], najPotez: 8 },
    cilj: [{ k: 'resi', n: 2 }], zvezdici: [{ k: 'brez-skode' }, { k: 'potez', n: 4 }],
    pogovor: {
      prej: [['livar', 'Strop se je vdal in dva sta ostala zadaj. Slišim ju, kako pojeta.'], ['joze', 'Dokler pojeta, je dobro. Gorilnik koplje naprej, Termit navzdol.'], ['livar', 'Pazi, nekje v steni je ostal še sod!']],
      potem: [['jaz', 'Sta cela?'], ['livar', 'Cela, samo pesmi jima je zmanjkalo.'], ['joze', 'Nosilci v stropu so bili prerjaveli. To ni naključje.']],
    },
  },
  {
    id: '2-5', ime: 'Varuj peč', vrsta: 'obramba', karta: 'k:pec', seme: 'k25', opis: 'Roboti so podivjali. Peč mora zdržati pet krogov.',
    namig: 'Požarni zid pred pečjo ustavi izstrelke do tvoje naslednje poteze. Robote izločaj enega za drugim, ne vseh hkrati.',
    jaz: { enote: [{ x: 600, y: 470, smer: -1 }, { x: 700, y: 320 }, { x: 800, y: 470, smer: 1 }], zaloga: { ...OSNOVNA, zid: 2, gasilnik: 2 } },
    drugi: [
      { obrat: 'stroji', stran: 0, miruje: 1, enote: [{ x: 700, y: 470, vr: 'stroj', oz: 'pec' }] },
      { obrat: 'roboti', stran: 1, bot: { t: 'kovinar', z: 'napadalen' }, zaloga: { sodcek: -1, zebljalnik: -1, kladivo: -1 }, enote: [{ x: 380, y: 410, hp: 35, vr: 'robot' }, { x: 1020, y: 410, hp: 35, vr: 'robot' }] },
    ],
    pravila: { cas: 45, veter: [-4, 4] },
    cilj: [{ k: 'varuj', kdo: 'pec', n: 5 }], zvezdici: [{ k: 'zdravje', kdo: 'pec', n: 75 }, { k: 'izloceni', txt: 'Izloči vse robote' }],
    skripte: [{ ko: { krog: 3 }, naredi: [{ k: 'okrepitev', ekipa: 2, enote: [{ x: 250, y: 490, hp: 35, vr: 'robot' }, { x: 1150, y: 490, hp: 35, vr: 'robot' }] }, { k: 'napis', txt: 'Prihajata še dva robota!' }] }],
    pogovor: {
      prej: [['livar', 'Strežni roboti so znoreli! Na krmilnikih imajo rjave madeže in gredo naravnost nad peč.'], ['joze', 'Če peč ugasne, bo livarna stala teden dni. Zdržati moramo pet krogov.'], ['jaz', 'Peč ostane prižgana.']],
      potem: [['livar', 'Peč gori! Včeraj so ti roboti še nosili kavo.'], ['joze', 'Rja jim je prišla v krmilnike. Livarji niso krivi, nekdo jo je prinesel od zunaj.']],
    },
  },
  {
    id: '2-6', ime: 'Šef: Zajemalka', vrsta: 'sef', karta: 'k:zajemalka', seme: 'k26', opis: 'Največji livarski robot zliva talino vsevprek. Ustavi ga.',
    namig: 'Ne stoj dolgo na istem mestu, žareča tla pečejo še dva obračuna. Padec v talino mu vzame 80 točk. Pod 110 se talina začne dvigati, zato pojdi višje.',
    jaz: { enote: [{ x: 120, y: 420 }, { x: 340, y: 500 }, { x: 640, y: 530 }], zaloga: { ...OSNOVNA, kolut: 2, ostruzki: 2, folija: 2, kljuka: 3 } },
    drugi: [{ obrat: 'roboti', stran: 1, bot: { t: 'vajenec', z: 'napadalen', zna: 1 }, zaloga: { kovicnik: -1, kladivo: -1, lonec: 1 }, enote: [{ ime: 'Zajemalka', x: 1150, y: 490, hp: 220, vr: 'sef', oz: 'sef' }] }],
    pravila: { cas: 45, veter: [-4, 4] },
    cilj: [{ k: 'izloci' }], zvezdici: [{ k: 'brez-izgub' }, { k: 'krog', n: 9 }],
    skripte: [
      { ko: { krog: 3 }, vsak: 2, naredi: [{ k: 'zaloga', ekipa: 1, w: 'lonec', n: 1 }] },
      { ko: { zdravje: { kdo: 'sef', pod: 110 } }, naredi: [{ k: 'napis', txt: 'Zajemalka je prevrnila kad. Talina se dviga!' }] },
      { ko: { zdravje: { kdo: 'sef', pod: 110 } }, vsak: 1, naredi: [{ k: 'gladina', n: 12 }] },
    ],
    pogovor: {
      prej: [['livar', 'Zajemalka je naš največji robot. Včeraj je še pela, zdaj zliva talino vsepovsod.'], ['joze', 'Na hrbtu ima rjast madež, večji od moje malice. Ko omaga, ga bomo očistili.'], ['jaz', 'Najprej ga ustavimo.']],
      potem: [['livar', 'Miruje! Očistili jo bomo in jutri bo spet zajemala.'], ['joze', 'Poglej, rjasta sled gre ven skozi vrata. In tu je košček zelenega plašča.'], ['jaz', 'Čigav je?'], ['joze', 'Ne vem. Ampak sled vodi naprej, proti stiskalnicam. Gremo.']],
    },
  },
];
