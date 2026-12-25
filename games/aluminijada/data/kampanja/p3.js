/* ALUMINIJADA — p3.js: 3. poglavje kampanje »Po svetu« (misije 3-1 do 3-6): Sevojno, Šibenik in New York; v Šibeniku se prvič pokažejo rjavci. */
const OSNOVNA = { kovicnik: -1, sodcek: -1, zebljalnik: -1, kladivo: -1, rondela: -1 };
export default [
  {
    id: '3-1', ime: 'Domači trak', vrsta: 'boj', karta: 'k:sevojno', seme: 'k31', opis: 'Sevojno: tri proti tri v valjarni, kjer se tla po vsakem strelu premaknejo.',
    namig: 'Po vsakem strelu trakovi tečejo štiri sekunde. Poglej, kam peljejo: nasprotnika lahko pripeljejo k tebi, tebe pa čez rob.',
    jaz: { enote: [{ x: 354, y: 547 }, { x: 562, y: 546 }, { x: 640, y: 523 }], zaloga: { ...OSNOVNA, kolut: 2, kljuka: 3, folija: 1 } },
    drugi: [{ obrat: 'seval', stran: 1, bot: { t: 'vajenec', z: 'napadalen' }, zaloga: { ...OSNOVNA, kolut: 2 }, enote: [{ x: 800, y: 469, hp: 50 }, { x: 940, y: 529, hp: 50 }, { x: 1090, y: 555, hp: 50 }] }],
    pravila: { cas: 45, veter: [-5, 5], voda: 6 },
    cilj: [{ k: 'izloci' }], zvezdici: [{ k: 'izgub', n: 1 }, { k: 'krog', n: 8 }],
    pogovor: {
      prej: [['joze', 'Prvo gostovanje v tujini! V Sevojnu valjajo pločevino, zato vse teče. Tudi tla.'], ['nasprotnik', 'Dobrodošli! Pri nas se po strelu ne beži. Pri nas te odpelje.'], ['jaz', 'Upam, da v pravo smer.']],
      potem: [['nasprotnik', 'Bravo! Ostanite na kosilu, zvečer pa nam pomagate s pošiljko.'], ['joze', 'Kosilo sprejmemo. Za pošiljko pa vprašaj njega, noge ima mlajše.']],
    },
  },
  {
    id: '3-2', ime: 'Nočna pošiljka', vrsta: 'zbiranje', karta: 'k:sevojno', seme: 'k32', opis: 'Trije zaboji potujejo po trakovih. Vsak tvoj strel jih premakne.',
    namig: 'Zgornjih dveh trakov ne dosežeš. Ustreli v prazno: trakovi stečejo in zaboja pripeljejo do roba. Prvi zaboj poberi že prej, z zvitka na levi.',
    jaz: { enote: [{ x: 420, y: 547, smer: -1 }], zaloga: { kovicnik: -1, kladivo: -1, nosilec: 2, kljuka: 3 } },
    predmeti: [{ k: 'zaboj', x: 236, y: 447, cilj: 1 }, { k: 'zaboj', x: 560, y: 351, cilj: 1 }, { k: 'zaboj', x: 790, y: 295, cilj: 1 }],
    pravila: { cas: 40, veter: [0, 0] },
    cilj: [{ k: 'poberi', n: 3 }], zvezdici: [{ k: 'potez', n: 5 }, { k: 'potez', n: 3 }],
    pogovor: {
      prej: [['nasprotnik', 'Trije zaboji za kamion ob petih. Trakovi pa tečejo samo, ko poči.'], ['joze', 'Kdo je pa to napeljal?'], ['nasprotnik', 'Bratranec. Dela odlično, le razloži ga nihče ne.'], ['jaz', 'Torej streljam, da pride paket. Kot pri spletni trgovini.']],
      potem: [['nasprotnik', 'Vsi trije, še pred kavo! Kamion gre naprej proti morju.'], ['joze', 'Mi pa z njim. V Šibeniku nas čakajo sol, sonce in burja.']],
    },
  },
  {
    id: '3-3', ime: 'Burja', vrsta: 'streljanje', karta: 'k:burja', seme: 'k33', opis: 'Šibenik: štiri tarče na čolnih in močna burja s kopnega.',
    namig: 'Burja raketo nese naprej, zato je dovolj manj moči. Strmejši strel je dlje v zraku in ga odnese še bolj. Puščico preberi pred vsakim strelom.',
    jaz: { enote: [{ x: 150, y: 430, smer: 1 }], zaloga: { kovicnik: -1 } },
    drugi: [{ obrat: 'tarce', stran: 1, miruje: 1, enote: [{ x: 530, y: 585, vr: 'tarca' }, { x: 700, y: 560, vr: 'tarca' }, { x: 930, y: 580, vr: 'tarca' }, { x: 1180, y: 550, vr: 'tarca' }] }],
    pravila: { cas: 45, veter: [8, 10] },
    cilj: [{ k: 'izloci' }], zvezdici: [{ k: 'potez', n: 6, strel: 1 }, { k: 'potez', n: 4, strel: 1 }],
    pogovor: {
      prej: [['tlm', 'Dobro došli! Danes piha burja. Rahlo, samo galebi hodijo peš.'], ['joze', 'Kovičnik v takem vetru zavije. Meri krajše, kot bi rad.'], ['jaz', 'Štirje čolni, štiri tarče. In en klobuk, ki je že v morju.']],
      potem: [['tlm', 'Tak strel v burji vidim enkrat na leto. Pa še to po nesreči.'], ['joze', 'Počakaj. Kaj se tam pri pomolu premika pod vodo?']],
    },
  },
  {
    id: '3-4', ime: 'Nekaj iz morja', vrsta: 'obramba', karta: 'k:sibenik', seme: 'k34', opis: 'Iz morja lezejo rjavci, naravnost nad pristaniško dvigalo. Skupaj s TLM zdrži šest krogov.',
    namig: 'Mali rjavci udarijo samo od blizu, zato jih izloči, še preden pridejo do dvigala. Plavalca morje ne izloči: vrne se na čoln, zato ga raje zadeni.',
    jaz: { enote: [{ x: 560, y: 511 }, { x: 700, y: 511 }, { x: 722, y: 451 }], zaloga: { ...OSNOVNA, ostruzki: 2, zid: 1, folija: 1 } },
    drugi: [
      { obrat: 'tlm', stran: 0, bot: { t: 'vajenec', z: 'previden' }, zaloga: { zebljalnik: -1, kladivo: -1 }, enote: [{ x: 450, y: 511, hp: 70 }] },
      { obrat: 'rja', stran: 1, bot: { t: 'kovinar', z: 'napadalen', zna: 1 }, zaloga: { sodcek: -1, kladivo: -1 }, enote: [{ x: 920, y: 511, vr: 'mali' }] },
      { obrat: 'stroji', stran: 0, miruje: 1, enote: [{ x: 780, y: 511, hp: 250, vr: 'stroj', ime: 'Dvigalo', oz: 'dvigalo' }] },
    ],
    pravila: { cas: 45, veter: [-4, 4] },
    cilj: [{ k: 'varuj', kdo: 'dvigalo', n: 6 }], zvezdici: [{ k: 'brez-izgub' }, { k: 'izloceni', txt: 'Izloči vse rjavce' }],
    razlogi: { varovan: 'Dvigalo je v morju.' },
    skripte: [
      { ko: { krog: 3 }, naredi: [{ k: 'okrepitev', ekipa: 2, enote: [{ x: 940, y: 511, vr: 'mali' }, { x: 1060, y: 579, hp: 30, vr: 'plavalec' }] }, { k: 'napis', txt: 'Iz morja lezeta še dva, eden plava!' }] },
      { ko: { krog: 5 }, naredi: [{ k: 'okrepitev', ekipa: 2, enote: [{ x: 940, y: 511, vr: 'mali' }] }, { k: 'napis', txt: 'Zadnji mali rjavec pleza na pomol!' }] },
    ],
    pogovor: {
      prej: [['tlm', 'To niso delfini. Delfini ne škripajo. In ne gredo naravnost nad naše dvigalo.'], ['joze', 'Rjavci! Rja z nogami. Mislil sem, da smo jih pometli.'], ['jaz', 'Kaj hočejo?'], ['joze', 'Ne vem, ampak prihajajo na pomol. Držimo skupaj, dokler se morje ne umiri.']],
      potem: [['tlm', 'Odplavali so. Hrbtno, čisto lepo jim gre.'], ['joze', 'Eden je imel na čelu nalepko: »New York, tretji pomol«.'], ['jaz', 'Potem vemo, kam gremo.']],
    },
  },
  {
    id: '3-5', ime: 'S strehe na streho', vrsta: 'pot', karta: 'k:newyork', seme: 'k35', opis: 'New York: s kljuko in padalom čez štiri ulice do zadnje strehe.',
    namig: 'Kljuko vrzi v jeklene nosilce visoko nad ulicami. Če padeš, te požarne stopnice peljejo nazaj gor, le počasneje in z buško.',
    jaz: { enote: [{ x: 170, y: 439, smer: 1 }], zaloga: { kljuka: -1, padalo: 2 } },
    pravila: { cas: 45, veter: [0, 0] },
    cilj: [{ k: 'pridi', mesta: [{ x: 1320, y: 340, w: 236, h: 94 }] }], zvezdici: [{ k: 'brez-padca' }, { k: 'cas', n: 60 }],
    pogovor: {
      prej: [['joze', 'Tretji pomol je na drugi strani mesta, taksi pa stoji v koloni že od torka.'], ['jaz', 'Torej peš?'], ['joze', 'Po strehah. Kljuka drži, padalo pa imaš za vsak primer. Jaz grem z dvigalom.']],
      potem: [['joze', 'Kje si hodil? Jaz sem že pojedel žemljo.'], ['jaz', 'Mojster, poslušajte. Nekdo piska.'], ['joze', 'Piščalka na strehi, ob tej uri? To ni redar.']],
    },
  },
  {
    id: '3-6', zmaga: 'Delovodja je odpiskal!', ime: 'Šef: Delovodja korozije', vrsta: 'sef', karta: 'k:newyork', seme: 'k36', opis: 'Rjavce vodi delovodja s piščalko. Vsak tretji krog pokliče tri male.',
    namig: 'Mali rjavci udarijo samo od blizu, zato jih ustavi, preden pridejo do tebe. Ko pade Delovodja, se razbežijo tudi oni.',
    jaz: { enote: [{ x: 466, y: 391 }, { x: 720, y: 451 }, { x: 800, y: 451 }], zaloga: { ...OSNOVNA, malica: 1, kolut: 2, ostruzki: 2, folija: 2, dron: 1, kljuka: 3 } },
    drugi: [
      { obrat: 'rja', stran: 1, bot: { t: 'vajenec', z: 'napadalen', zna: 1 }, zaloga: { sodcek: -1, rondela: -1, kladivo: -1 }, enote: [{ x: 1122, y: 379, hp: 130, vr: 'delovodja', oz: 'sef' }] },
      { obrat: 'rja', stran: 1, bot: { t: 'kovinar', z: 'napadalen', zna: 1 }, zaloga: { kladivo: -1 }, enote: [{ x: 1186, y: 379, vr: 'mali' }] },
    ],
    pravila: { cas: 45, veter: [-4, 4], voda: 7 },
    cilj: [{ k: 'izloci', kdo: 'sef' }], zvezdici: [{ k: 'brez-izgub' }, { k: 'krog', n: 9 }],
    skripte: [{ ko: { krog: 3 }, vsak: 3, naredi: [{ k: 'okrepitev', ekipa: 2, naj: 6, enote: [{ x: 610, y: 453, vr: 'mali' }, { x: 890, y: 451, vr: 'mali' }, { x: 1186, y: 379, vr: 'mali' }] }, { k: 'napis', txt: 'Delovodja piska: prihajajo mali rjavci!', zv: 'piscalka' }] }],
    pogovor: {
      prej: [['sef', 'Fiju! Izmena rje, v vrsto! Danes zarjavimo to mesto do kosila.'], ['joze', 'Piščalko ima, izpita pa ne.'], ['sef', 'Izpit je bil v torek. Povabila nanj nisem dobil!'], ['jaz', 'Potem ga imate danes.']],
      potem: [['sef', 'Dobro, dobro. Piščalka je tako ali tako puščala.'], ['joze', 'Kdo te je poslal?'], ['sef', 'Tisti s klobukom iz cevi. Več ne povem, ker več ne vem.'], ['joze', 'Kličejo iz Alcada. Rezultati iger so izginili. Vsi.']],
    },
  },
];
