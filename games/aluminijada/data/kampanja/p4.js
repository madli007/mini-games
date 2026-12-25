/* ALUMINIJADA — p4.js: 4. poglavje kampanje »Izpad v Alcadu« (misije 4-1 do 4-6). Rezultate so vzeli rjavci; ekipa Alcada pomaga. */
const OSNOVNA = { kovicnik: -1, sodcek: -1, zebljalnik: -1, kladivo: -1, rondela: -1 }, vrata = x => [374, 392, 410, 428, 446, 464, 482, 500, 510].map(y => ({ x, y, r: 12, p: 1 })), most = x => [0, 16, 32, 48, 64, 80, 96, 112].map(d => ({ x: x + d + 4, y: 514, r: 10, p: 1 }));
export default [
  {
    id: '4-1', ime: 'Luči ugasnejo', vrsta: 'pot', karta: 'k:tema', seme: 'k41', opis: 'Tema v strežniški sobi: vklopi tri stikala po vrsti. Mali rjavci te že čakajo.',
    namig: 'Prvo stikalo je zgoraj levo, drugo spodaj čisto desno, tretje zgoraj desno. Rdeče oči v temi so rjavci: Žebljalnik jih zadene naravnost.',
    jaz: { enote: [{ x: 130, y: 499 }, { x: 258, y: 499 }], zaloga: { zebljalnik: -1, kladivo: -1, sodcek: -1, kljuka: 3, stiskalnica: 2 } },
    drugi: [{ obrat: 'rja', stran: 1, bot: { t: 'vajenec', z: 'napadalen', zna: 1 }, zaloga: { kladivo: -1 }, enote: [{ x: 594, y: 499, vr: 'mali' }, { x: 818, y: 499, vr: 'mali' }, { x: 690, y: 391, vr: 'mali' }, { x: 980, y: 391, vr: 'mali' }] }],
    pravila: { cas: 45, veter: [0, 0], tema: 1 },
    cilj: [{ k: 'pridi', stikala: 1, kr: 'Stikala', txt: 'Vklopi tri stikala po vrsti', mesta: [{ x: 430, y: 326, w: 54, h: 68 }, { x: 1086, y: 434, w: 66, h: 68 }, { x: 966, y: 326, w: 40, h: 68 }] }], zvezdici: [{ k: 'brez-izgub' }, { k: 'potez', n: 6 }],
    pogovor: {
      prej: [['alcad', 'Hvala, da ste prišli. Ob 3.07 so izginili vsi rezultati iger, zdaj pa še luči.'], ['joze', 'Ste poskusili ugasniti in prižgati?'], ['alcad', 'Ugasnilo se je samo. Za prižgati so trije vklopniki, vsak na svojem koncu.'], ['jaz', 'In kaj tam škripa?']],
      potem: [['alcad', 'Luč! In v omari tri žemlje, ki niso naše.'], ['joze', 'Rjavi drobci po tleh. Tega niso naredili računalničarji.'], ['alcad', 'Mi drobtine puščamo samo v tipkovnicah.']],
    },
  },
  {
    id: '4-2', ime: 'Razveljavi', vrsta: 'uganka', karta: 'k:mostova', seme: 'k42', opis: 'Rjavci med potezama podirajo mostove. Dobro, da obstaja Ctrl+Z.',
    namig: 'Ctrl+Z vrne samo to, kar se je zgodilo od tvoje prejšnje poteze. Uporabi ga takoj, ko se most podre. Če zamudiš, ti ostane še Nosilec.',
    jaz: { enote: [{ x: 110, y: 510, smer: 1 }], zaloga: { ctrlz: 2, nosilec: 2 } },
    pravila: { cas: 30, veter: [0, 0], najPotez: 7 },
    cilj: [{ k: 'pridi', kr: 'Otok', txt: 'Pridi čez prvi most', mesta: [{ x: 690, y: 440, w: 100, h: 82 }] }, { k: 'pridi', kr: 'Izhod', txt: 'Pridi do izhoda', mesta: [{ x: 1300, y: 440, w: 130, h: 82 }] }], zvezdici: [{ k: 'potez', n: 4 }, { k: 'potez', n: 3 }],
    skripte: [
      { ko: { krog: 2 }, naredi: [{ k: 'poseg', kje: [...vrata(437), ...most(556)] }, { k: 'napis', txt: 'Rjavci so pregrizli vrata in podrli most!' }] },
      { ko: { cilj: 0 }, naredi: [{ k: 'poseg', kje: [...vrata(807), ...most(896)] }, { k: 'napis', txt: 'Še druga vrata in drugi most!' }] },
    ],
    pogovor: {
      prej: [['alcad', 'Do strežnika vodi samo ta hodnik, rjavci pa grizejo vse, kar je iz kovine.'], ['jaz', 'Kaj pa, če pregriznejo most?'], ['alcad', 'Potem pritisneš Ctrl+Z. Ampak takoj, ne čez pet potez.'], ['joze', 'To bi rabil doma. Za lonec.']],
      potem: [['alcad', 'Čez! Dvakrat razveljavljeno in niti enega obrazca.'], ['joze', 'Naj še kdo reče, da se napak ne da popraviti.']],
    },
  },
  {
    id: '4-3', ime: 'Požarni zid', vrsta: 'obramba', karta: 'alcad', seme: 'k43', opis: 'Strežnik z varnostno kopijo rezultatov mora zdržati pet krogov.',
    namig: 'Požarni zid ustavi vse izstrelke do tvoje naslednje poteze, malih rjavcev s kladivom pa ne. Te izloči prve.',
    jaz: { enote: [{ x: 594, y: 499, smer: -1 }, { x: 740, y: 499 }, { x: 690, y: 391 }], zaloga: { ...OSNOVNA, zid: 4, ostruzki: 1, gasilnik: 2 } },
    drugi: [
      { obrat: 'stroji', stran: 0, miruje: 1, enote: [{ x: 660, y: 499, hp: 75, vr: 'streznik', ime: 'Strežnik', oz: 'streznik' }] },
      { obrat: 'rja', stran: 1, bot: { t: 'kovinar', z: 'napadalen', zna: 1, cilj: 'streznik' }, zaloga: { sodcek: -1, kladivo: -1, ostruzki: 2, virus: 1 }, enote: [{ x: 482, y: 499, hp: 30, vr: 'rjavec' }] },
    ],
    pravila: { cas: 45, veter: [0, 0] },
    cilj: [{ k: 'varuj', kdo: 'streznik', n: 5 }], zvezdici: [{ k: 'zdravje', kdo: 'streznik', n: 40 }, { k: 'izloceni', txt: 'Izloči vse rjavce' }],
    razlogi: { varovan: 'Strežnik je pregriznjen.' },
    skripte: [
      { ko: { krog: 2 }, naredi: [{ k: 'okrepitev', ekipa: 2, enote: [{ x: 866, y: 391, vr: 'mali' }] }, { k: 'napis', txt: 'Z zgornjega hodnika leze mali rjavec!' }] },
      { ko: { krog: 3 }, naredi: [{ k: 'okrepitev', ekipa: 2, enote: [{ x: 482, y: 499, vr: 'mali' }, { x: 818, y: 499, hp: 30, vr: 'kislina' }] }, { k: 'napis', txt: 'Zadnji val: mali rjavec in Kislinski brizgalec!' }] },
    ],
    pogovor: {
      prej: [['alcad', 'Na tem strežniku je zadnja kopija rezultatov. In naša lestvica v namiznem nogometu.'], ['joze', 'Potem je res pomembno.'], ['alcad', 'Imamo štiri požarne zidove. Nov pride v petek.'], ['jaz', 'Do petka zdržimo. Upam.']],
      potem: [['alcad', 'Kopija je cela! Zdaj samo še izvemo, od kod prihajajo.'], ['alcad', 'V dnevniku piše: prijava iz prezračevalnega jaška. Uporabnik: gnezdo.']],
    },
  },
  {
    id: '4-4', ime: 'Dron v jašku', vrsta: 'streljanje', karta: 'k:jaski', seme: 'k44', opis: 'V jaških so tri gnezda rje. Ti ne moreš do njih, dron pa lahko.',
    namig: 'Dron leti osem sekund, zato zaletov v napačen jašek ne prenese. En jašek gre naravnost gor nad teboj, druga dva pa sta na desni: eden navzgor, eden navzdol.',
    jaz: { enote: [{ x: 160, y: 510, smer: 1 }], zaloga: { dron: 4 } },
    drugi: [{ obrat: 'rja', stran: 1, miruje: 1, enote: [{ x: 372, y: 289, vr: 'gnezdo', oz: 'g1' }, { x: 624, y: 289, vr: 'gnezdo', oz: 'g2' }, { x: 730, y: 639, vr: 'gnezdo', oz: 'g3' }, { x: 424, y: 289, vr: 'gnezdo', oz: 'skrito' }] }],
    pravila: { cas: 45, veter: [0, 0], najPotez: 4 },
    cilj: [{ k: 'izloci', kdo: 'g1' }, { k: 'izloci', kdo: 'g2' }, { k: 'izloci', kdo: 'g3' }], zvezdici: [{ k: 'potez', n: 3, txt: 'Uporabi največ 3 drone' }, { k: 'izlocen', kdo: 'skrito', txt: 'Razstreli še skrito četrto gnezdo' }],
    pogovor: {
      prej: [['alcad', 'Trije jaški, tri gnezda. Drone imamo štiri, petega je odnesla sraka.'], ['joze', 'Jaz bi šel kar notri.'], ['alcad', 'Mojster, jašek ima šestdeset centimetrov.'], ['joze', 'Potem pa dron.']],
      potem: [['alcad', 'Jaški so čisti. Končno spet diši po starem prahu, ne po rji.'], ['jaz', 'Slišite? Nekdo na hodniku kiha.']],
    },
  },
  {
    id: '4-5', ime: 'Okužena izmena', vrsta: 'resevanje', karta: 'k:izmena', seme: 'k45', opis: 'Trije iz nočne izmene so ujeli virus. Vsako potezo jim vzame 8 točk.',
    namig: 'Najbližji ni najbolj nujen. Poglej, kdo ima najmanj zdravja, in začni pri njem. Rešiš jih že z dotikom.',
    jaz: { enote: [{ x: 780, y: 510, smer: -1 }], zaloga: { kljuka: 4, nosilec: 1, padalo: 1 } },
    drugi: [{ obrat: 'alcad', stran: 0, miruje: 1, enote: [{ x: 200, y: 510, hp: 38, vr: 'ujet', vir: 8, oz: 'a' }, { x: 1150, y: 384, hp: 46, vr: 'ujet', vir: 8, oz: 'b' }, { x: 1560, y: 510, hp: 54, vr: 'ujet', vir: 8, oz: 'c' }] }],
    pravila: { cas: 17, veter: [0, 0] },
    cilj: [{ k: 'resi', n: 2, vsi: 1, kr: 'Rešeni', txt: 'Reši vsaj dva okužena sodelavca (dotakni se ju)' }], zvezdici: [{ k: 'reseni', n: 3, txt: 'Reši vse tri' }, { k: 'reseni', n: 3, hp: 30, txt: 'Vsak naj ima ob rešitvi vsaj 30 točk' }],
    razlogi: { ujet: 'Virus je bil hitrejši.' },
    pogovor: {
      prej: [['alcad', 'Nočna izmena je odprla prilogo »plačilna_lista_končna.rja«.'], ['joze', 'Kolikokrat smo rekli, da se tega ne odpira?'], ['alcad', 'Štirinajstkrat. Protivirusna malica pomaga, ampak mudi se!'], ['jaz', 'Malica gre na pot.']],
      potem: [['alcad', 'Kihajo še, ampak že spet prosijo za geslo.'], ['joze', 'Torej so zdravi. Kaj pa je to velikansko v strojnici?']],
    },
  },
  {
    id: '4-6', zmaga: 'Sistem spet dela!', ime: 'Šef: Oksidni velikan', vrsta: 'sef', karta: 'alcad', seme: 'k46', opis: 'Velikan sedi na strežnikih in ne misli vstati. Alcad ti stoji ob strani.',
    namig: 'Velikan hodi počasi, od blizu pa je Kladivo hudo, zato drži razdaljo in se skrij pred sodčki. Ko je ranjen, z njega odpadejo trije mali rjavci. Malica v zaboju ozdravi virus.',
    jaz: { enote: [{ x: 130, y: 499 }, { x: 258, y: 499 }, { x: 466, y: 391 }], zaloga: { ...OSNOVNA, kolut: 2, folija: 2, malica: 1, hrosc: 2, dron: 2, kljuka: 2 } },
    drugi: [
      { obrat: 'alcad', stran: 0, bot: { t: 'vajenec', z: 'previden' }, zaloga: { zebljalnik: -1, kladivo: -1 }, enote: [{ x: 90, y: 391, hp: 80 }] },
      { obrat: 'rja', stran: 1, bot: { t: 'kovinar', z: 'napadalen', zna: 1 }, zaloga: { kladivo: -1, sodcek: -1, virus: 1, hrosc: 2 }, enote: [{ x: 860, y: 499, hp: 200, vr: 'velikan', oz: 'sef' }] },
    ],
    predmeti: [{ k: 'zaboj', x: 370, y: 499, v: 'malica' }],
    pravila: { cas: 45, veter: [0, 0], voda: 9 },
    cilj: [{ k: 'izloci', kdo: 'sef' }], zvezdici: [{ k: 'izgub', n: 1 }, { k: 'krog', n: 10 }],
    skripte: [
      { ko: { zdravje: { kdo: 'sef', pod: 120 } }, naredi: [{ k: 'okrepitev', ekipa: 2, enote: [{ x: 706, y: 499, vr: 'mali' }, { x: 875, y: 391, vr: 'mali' }, { x: 1026, y: 499, vr: 'mali' }] }, { k: 'napis', txt: 'Z velikana so odpadli trije mali rjavci!' }] },
      { ko: { krog: 4 }, vsak: 3, naredi: [{ k: 'zaloga', ekipa: 2, w: 'hrosc', n: 1 }, { k: 'zaloga', ekipa: 2, w: 'virus', n: 1 }] },
    ],
    pogovor: {
      prej: [['velikan', 'JAZ. SEM. IZPAD.'], ['alcad', 'Sedi na strežnikih! Zato je vse tako počasno.'], ['joze', 'Vljudno ga prosimo, naj vstane.'], ['velikan', 'NE. TOPLO. JE.'], ['jaz', 'Potem pa manj vljudno.']],
      potem: [['velikan', 'DOBRO. GREM. KJE. JE. STRANIŠČE.'], ['alcad', 'Rezultati so nazaj! In v dnevniku je podpis: »S spoštovanjem, Mojster Oksid«.'], ['joze', 'Oksid? Saj pri nas pometa halo in z vsemi malica.'], ['jaz', 'Potem ga vprašajmo.']],
    },
  },
];
