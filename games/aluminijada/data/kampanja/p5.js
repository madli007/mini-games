/* ALUMINIJADA — p5.js: 5. poglavje kampanje »Velika rja« (misije 5-1 do 5-6) in konec zgodbe. Zavezniki so ena ekipa z ljudmi iz več obratov (e.obrat). */
const OSNOVNA = { kovicnik: -1, sodcek: -1, zebljalnik: -1, kladivo: -1, rondela: -1 }, ZAV = { zebljalnik: -1, kladivo: -1 };
export default [
  {
    id: '5-1', ime: 'Vsi obrati skupaj', vrsta: 'boj', karta: 'skladisce', seme: 'k51', opis: 'Trije obrati na isti strani proti sedmim rjavcem. To še ni bilo.',
    namig: 'Stolpi stojijo na tankih nogah: en dober strel jih spodnese skupaj z rjavcem na vrhu. Od desetega kroga se dviga voda, zato pojdi pravočasno više.',
    jaz: { enote: [{ x: 830, y: 547 }, { x: 914, y: 547 }, { x: 1000, y: 547 }], zaloga: { ...OSNOVNA, kolut: 3, ostruzki: 3, dron: 2, folija: 1 } },
    drugi: [
      { obrat: 'zveza', stran: 0, bot: { t: 'vajenec', z: 'previden' }, zaloga: ZAV, enote: [{ x: 580, y: 565, hp: 50, obrat: 'pcp', ime: 'Avtogen' }, { x: 516, y: 565, hp: 50, obrat: 'ft', ime: 'Rezka' }] },
      { obrat: 'rja', stran: 1, bot: { t: 'vajenec', z: 'napadalen', zna: 1 }, zaloga: { sodcek: -1, kladivo: -1, rondela: -1, zebljalnik: -1 }, enote: [{ x: 1042, y: 469, vr: 'mali' }, { x: 1202, y: 379, hp: 30, vr: 'rjavec' }, { x: 1314, y: 547, hp: 30, vr: 'rjavec' }, { x: 1362, y: 469, vr: 'mali' }, { x: 1410, y: 391, hp: 30, vr: 'celada' }, { x: 1458, y: 547, vr: 'mali' }, { x: 1120, y: 547, vr: 'mali' }] },
    ],
    pravila: { cas: 36, veter: [-4, 4], voda: 10 },
    cilj: [{ k: 'izloci', txt: 'Izloči vseh sedem rjavcev' }], zvezdici: [{ k: 'izgub', n: 1 }, { k: 'sam', n: 4, txt: 'Tvoja ekipa sama izloči vsaj 4' }],
    pogovor: {
      prej: [['oksid', 'Dobro, priznam! Rjavce sem naredil jaz. Vsi obrati so dobili vabilo na Aluminijado, jaz pa ne.'], ['joze', 'Zakaj nisi rekel?'], ['oksid', 'Jezen sem bil. Zdaj me rjavci ne poslušajo več, za dvoranskimi vrati pa raste nekaj velikega.'], ['jaz', 'Pokličem še druge obrate. Danes ni nasprotnikov.']],
      potem: [['joze', 'Trije obrati, ena stran. Tega ni bilo, odkar smo skupaj iskali ključe skladišča.'], ['oksid', 'V regalnem stolpu so še štirje. In dva soda, ki ju … nisem pospravil.']],
    },
  },
  {
    id: '5-2', ime: 'En strel, drugič', vrsta: 'uganka', karta: 'k:stolpnica', seme: 'k52', opis: 'En sam Mainframe, tri nadstropja, dva soda. Kam ga spustiš?',
    namig: 'Mainframe poči v treh nadstropjih zapored, vedno v istem stolpcu. Poišči stolpec, od koder v vsakem nadstropju doseže nekaj koristnega.',
    jaz: { enote: [{ x: 130, y: 410, smer: 1 }], zaloga: { mainframe: 1 } },
    drugi: [{ obrat: 'tarce', stran: 1, miruje: 1, enote: [{ x: 604, y: 299, vr: 'tarca', oz: 't1' }, { x: 704, y: 389, vr: 'tarca', oz: 't2' }, { x: 612, y: 479, vr: 'tarca', oz: 't3' }, { x: 666, y: 479, vr: 'tarca', oz: 'skrita' }] }],
    predmeti: [{ k: 'sod', x: 654, y: 389 }, { k: 'sod', x: 566, y: 479 }],
    pravila: { cas: 60, veter: [0, 0], najPotez: 1 },
    cilj: [{ k: 'izloci', kdo: 't1' }, { k: 'izloci', kdo: 't2' }, { k: 'izloci', kdo: 't3' }], zvezdici: [{ k: 'sodi', n: 2, txt: 'Počita oba soda' }, { k: 'izlocen', kdo: 'skrita', txt: 'Pade tudi skrajna desna tarča' }],
    pogovor: {
      prej: [['kovac', 'Mainframe iz odpisa. En sam, ker drugega nihče ni hotel nesti po stopnicah.'], ['joze', 'Najprej poglej, potem misli in šele nato spusti.'], ['jaz', 'To sem že nekje slišal.']],
      potem: [['kovac', 'Skozi tri nadstropja, kot dvigalo. Samo hitreje.'], ['oksid', 'Slišite vodo? To ni dobro. To je klet.']],
    },
  },
  {
    id: '5-3', ime: 'Voda raste', vrsta: 'pot', karta: 'k:jasek', seme: 'k53', opis: 'Jašek dvigala se polni. Trije kovinarji, ena pot: navzgor.',
    namig: 'Kovinarji se menjajo, voda pa ne čaka. Z vsakim pridi vsaj eno polico višje od vode, kdor je najnižje, naj hiti najbolj.',
    jaz: { enote: [{ x: 160, y: 639, smer: 1 }, { x: 600, y: 581, smer: -1 }, { x: 140, y: 521, smer: 1 }], zaloga: { kljuka: 6, nosilec: 2 } },
    pravila: { cas: 15, veter: [0, 0] },
    cilj: [{ k: 'zgoraj', x: 80, y: 30, w: 190, h: 74, n: 1, txt: 'Na vrh jaška naj pride vsaj eden' }], zvezdici: [{ k: 'zgoraj', n: 2, txt: 'Na vrh prideta vsaj dva' }, { k: 'zgoraj', n: 3, zdravi: 1, txt: 'Na vrh pridejo vsi trije brez škode' }],
    razlogi: { ekipa: 'Voda je bila hitrejša.' },
    skripte: [{ ko: { krog: 2 }, vsak: 1, naredi: [{ k: 'gladina', n: 30 }] }],
    pogovor: {
      prej: [['kovac', 'Rjavci so odprli vse ventile naenkrat. Dvigalo stoji, voda pa ne.'], ['joze', 'Po policah navzgor! In brez »po vas, prosim«.'], ['jaz', 'Najnižji gre prvi!']],
      potem: [['kovac', 'Suhi! No, skoraj. Čevlji bodo na radiatorju do petka.'], ['joze', 'Pokal je v kovačiji. Če pridejo do njega rjavci, bo do večera rjav.']],
    },
  },
  {
    id: '5-4', ime: 'Obramba pokala', vrsta: 'obramba', karta: 'kovacija', seme: 'k54', opis: 'Rjavci prihajajo z obeh strani. Pokal na nakovalu mora zdržati sedem krogov.',
    namig: 'Ekipo razdeli na obe strani kladiva. Rjavci merijo v pokal in ne v vas, zato jih izloči hitro. Požarni zid ustavi sodčke do tvoje naslednje poteze.',
    jaz: { enote: [{ x: 720, y: 469, smer: -1 }, { x: 880, y: 469, smer: 1 }, { x: 610, y: 321 }], zaloga: { ...OSNOVNA, zid: 3, ostruzki: 2, kolut: 1, gasilnik: 2 } },
    drugi: [
      { obrat: 'stroji', stran: 0, miruje: 1, enote: [{ x: 800, y: 469, hp: 180, vr: 'pokal', ime: 'Pokal', oz: 'pokal' }] },
      { obrat: 'rja', stran: 1, bot: { t: 'kovinar', z: 'napadalen', zna: 1, cilj: 'pokal' }, zaloga: { sodcek: -1, kladivo: -1, rondela: -1, zebljalnik: -1 }, enote: [{ x: 594, y: 483, hp: 22, vr: 'rjavec' }] },
    ],
    pravila: { cas: 45, veter: [-3, 3] },
    cilj: [{ k: 'varuj', kdo: 'pokal', n: 7 }], zvezdici: [{ k: 'zdravje', kdo: 'pokal', n: 75 }, { k: 'izloceni', txt: 'Izloči vse rjavce' }],
    razlogi: { varovan: 'Pokal je zarjavel.' },
    skripte: [
      { ko: { krog: 3 }, naredi: [{ k: 'okrepitev', ekipa: 2, enote: [{ x: 1010, y: 483, hp: 22, vr: 'rjavec' }] }, { k: 'napis', txt: 'Z desne prihaja rjavec s sodčkom!' }] },
      { ko: { krog: 5 }, naredi: [{ k: 'okrepitev', ekipa: 2, enote: [{ x: 594, y: 483, hp: 22, vr: 'rjavec' }, { x: 1010, y: 483, hp: 22, vr: 'celada' }] }, { k: 'napis', txt: 'Zadnji val, z obeh strani!' }] },
    ],
    pogovor: {
      prej: [['kovac', 'Pokal je iz našega najboljšega aluminija. Rjaveti ne zna, se pa boji.'], ['joze', 'Kladivo stoji, nakovalo tudi. Zdaj stojmo še mi.'], ['jaz', 'Sedem krogov. Kot izmena, samo glasnejša.']],
      potem: [['kovac', 'Pokal je cel! Kaplja olja mu manjka, pa bo kot nov.'], ['oksid', 'Štirje vaši so odšli po okrepitve in jih ni nazaj. Vem, kje so.']],
    },
  },
  {
    id: '5-5', ime: 'Kdo manjka?', vrsta: 'resevanje', karta: 'k:celice', seme: 'k55', opis: 'Štirje iz drugih obratov so ujeti v rjasti trdnjavi. Vsak rešen prinese novo orožje.',
    namig: 'Začneš skoraj brez orožja. Prvi rešeni prinese Kovičnik, zato začni pri najbližjem. Celica v griču nima vrat: odpre jo Termit od zgoraj.',
    jaz: { enote: [{ x: 60, y: 530, smer: 1 }, { x: 180, y: 530, smer: 1 }], zaloga: { kladivo: -1, zebljalnik: -1, kljuka: 6, kovicnik: 0, termit: 0, dron: 0 } },
    drugi: [
      { obrat: 'zveza', stran: 0, miruje: 1, enote: [{ x: 310, y: 430, vr: 'ujet', obrat: 'pcp', ime: 'Cevka' }, { x: 715, y: 410, vr: 'ujet', obrat: 'stampal', ime: 'Kalup' }, { x: 1010, y: 560, vr: 'ujet', obrat: 'ft', ime: 'Bakelit' }, { x: 1395, y: 530, vr: 'ujet', obrat: 'rondal', ime: 'Rondica' }] },
      { obrat: 'rja', stran: 1, bot: { t: 'vajenec', z: 'napadalen', zna: 1 }, zaloga: { sodcek: -1, kladivo: -1, zebljalnik: -1, rondela: -1 }, enote: [{ x: 500, y: 490, vr: 'mali' }, { x: 505, y: 330, vr: 'mali' }, { x: 860, y: 530, hp: 40, vr: 'rjavec' }, { x: 970, y: 330, vr: 'mali' }, { x: 1190, y: 420, hp: 40, vr: 'rjavec' }] },
    ],
    pravila: { cas: 45, veter: [-3, 3], najPotez: 14 },
    cilj: [{ k: 'resi', n: 3, vsi: 1, kr: 'Rešeni', txt: 'Reši vsaj tri ujete kovinarje (dotakni se jih)' }], zvezdici: [{ k: 'reseni', n: 4, txt: 'Reši vse štiri' }, { k: 'potez', n: 8 }],
    razlogi: { ujet: 'Premalo rešenih.' },
    skripte: [
      { ko: { resenih: 1 }, naredi: [{ k: 'zaloga', w: 'kovicnik', n: 6 }, { k: 'napis', txt: 'Cevka prinese Kovičnik!' }] },
      { ko: { resenih: 2 }, naredi: [{ k: 'zaloga', w: 'termit', n: 2 }, { k: 'napis', txt: 'Še en rešen: dobiš dva Termita!' }] },
      { ko: { resenih: 3 }, naredi: [{ k: 'zaloga', w: 'dron', n: 2 }, { k: 'napis', txt: 'Tretji prinese dva drona!' }] },
    ],
    pogovor: {
      prej: [['ujeti', 'Pomoč! Tukaj je vlažno in nihče ne zna kart!'], ['oksid', 'Straži jih pet rjavcev. Vrata sem delal jaz, zato držijo samo na eni strani.'], ['jaz', 'Kdo manjka?'], ['ujeti', 'PCP, Stampal, FT in Rondal. In malica!']],
      potem: [['ujeti', 'Hvala! Na Aluminijadi navijamo za vas. No, za vas in malo zase.'], ['oksid', 'Zdaj pa … kolos je vstal. In mislim, da je jezen, ker tudi on ni dobil vabila.']],
    },
  },
  {
    id: '5-6', zmaga: 'Aluminijada je rešena!', ime: 'Šef: Rjasti kolos', vrsta: 'sef', karta: 'k:dvorisce', seme: 'k56', opis: 'Vsa rja v eni postavi. In za njo še nekdo, ki noče priznati, da mu je hudo.',
    namig: 'Kolosa ne premakneš, zato v miru nameri. Mainframe pade z neba: po njegovi potezi se umakni od mesta, kamor meri. Oksid ima Varnostno kopijo, zato ga izločiš šele drugič.',
    jaz: { enote: [{ x: 120, y: 459 }, { x: 340, y: 519 }, { x: 600, y: 489 }], zaloga: { ...OSNOVNA, kolut: 2, ostruzki: 2, dron: 1, termit: 1, folija: 2, kljuka: 3 } },
    drugi: [
      { obrat: 'zveza', stran: 0, bot: { t: 'kovinar', z: 'previden' }, zaloga: ZAV, enote: [{ x: 420, y: 519, hp: 80, obrat: 'pcp', ime: 'Avtogen' }, { x: 240, y: 519, hp: 80, obrat: 'ft', ime: 'Rezka' }] },
      { obrat: 'rja', stran: 1, bot: { t: 'vajenec', z: 'napadalen', zna: 1 }, zaloga: { kolut: -1, mainframe: 0, lonec: 1, vilicar: 0, kopija: 0, sodcek: 0 }, enote: [{ x: 1180, y: 509, vr: 'kolos', oz: 'kolos', or: ['kolut', 'mainframe', 'lonec'] }] },
    ],
    pravila: { cas: 45, veter: [-4, 4] },
    cilj: [{ k: 'izloci', kdo: 'kolos', kr: 'Kolos' }, { k: 'izloci', kdo: 'oksid', kr: 'Oksid' }], zvezdici: [{ k: 'brez-izgub' }, { k: 'krog', n: 12 }],
    skripte: [
      { ko: { krog: 3 }, vsak: 3, naredi: [{ k: 'zaloga', ekipa: 2, w: 'mainframe', n: 1 }, { k: 'napis', txt: 'Kolos dviga Mainframe!' }] },
      { ko: { izlocen: 'kolos' }, naredi: [{ k: 'zaloga', ekipa: 2, w: 'vilicar', n: 3 }, { k: 'zaloga', ekipa: 2, w: 'kopija', n: 1 }, { k: 'zaloga', ekipa: 2, w: 'sodcek', n: 9 }, { k: 'okrepitev', ekipa: 2, enote: [{ x: 1260, y: 509, vr: 'oksid', oz: 'oksid', or: ['vilicar', 'kopija', 'sodcek'] }] }, { k: 'napis', txt: 'Kolos je razpadel. Oksid ima še viličar!' }] },
    ],
    pogovor: {
      prej: [['oksid', 'Kolos, dovolj je! Malico imam zate!'], ['velikan', 'NI. VABILA. NI. MIRU.'], ['joze', 'Najprej rja, potem pogovor. Vsi obrati, pripravljeni?'], ['jaz', 'Pripravljeni.']],
      potem: [['oksid', 'Dobro, vdam se. Pa saj sem hotel samo igrati.'], ['joze', 'Oksid, tole ti nosim že od ponedeljka. Pošta je zamujala.']],
    },
  },
];
