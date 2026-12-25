/* ALUMINIJADA — p1.js: 1. poglavje kampanje »Prvi šiht« (misije 1-1 do 1-6). Zapis misije je opisan v README.md igre; oznake se ne spreminjajo, ker so ključi napredka. */
const OSNOVNA = { kovicnik: -1, sodcek: -1, zebljalnik: -1, kladivo: -1, rondela: -1 };
export default [
  {
    id: '1-1', ime: 'Prvi dan', vrsta: 'pot', karta: 'k:pot', seme: 'k11', opis: 'Nov si v izmeni. Pridi čez dvorišče do vhoda v halo.',
    namig: 'Visok skok: takoj po prvem pritisku na skok pritisni še enkrat. Zaboj na polici dosežeš z manjše stopnice pred njo.',
    jaz: { enote: [{ x: 60, y: 520, smer: 1 }], zaloga: {} },
    predmeti: [{ k: 'zaboj', x: 726, y: 461, cilj: 1 }, { k: 'zaboj', x: 1111, y: 491, cilj: 1 }],
    pravila: { cas: 25, veter: [0, 0] },
    cilj: [{ k: 'pridi', mesta: [{ x: 1340, y: 440, w: 66, h: 92 }] }], zvezdici: [{ k: 'zaboji', n: 2 }, { k: 'potez', n: 2 }],
    pogovor: {
      prej: [['joze', 'Dobro jutro! Ti si torej novi. Jaz sem Jože in danes boš delal pod mojim očesom.'], ['jaz', 'Dobro jutro, mojster. Kje začnem?'], ['joze', 'Pri vratih v halo. Hodi, skoči, in če je ovira visoka, pritisni skok dvakrat na hitro.']],
      potem: [['joze', 'Suhih nog in o pravem času. To že ni slabo.'], ['jaz', 'In zaboja na poti?'], ['joze', 'Nekdo jih vedno pozabi pospraviti. Kdor jih pobere, je pri meni zapisan z lepo pisavo.']],
    },
  },
  {
    id: '1-2', ime: 'Na tarčo', vrsta: 'streljanje', karta: 'k:strelisce', seme: 'k12', opis: 'Podri tri tarče. Vsaka stoji dlje od prejšnje, pri zadnji pa piha.',
    namig: 'Drži strel dlje za večjo moč. Pri zadnji tarči veter raketo potiska naprej, zato pomeri malo krajše.',
    jaz: { enote: [{ x: 110, y: 440, smer: 1 }], zaloga: { kovicnik: -1 } },
    drugi: [{ obrat: 'tarce', stran: 1, miruje: 1, enote: [{ x: 360, y: 505, vr: 'tarca' }, { x: 620, y: 520, vr: 'tarca' }, { x: 930, y: 480, vr: 'tarca' }] }],
    pravila: { cas: 45, veter: [0, 0] },
    cilj: [{ k: 'izloci' }], zvezdici: [{ k: 'potez', n: 5, strel: 1 }, { k: 'potez', n: 3, strel: 1 }],
    skripte: [{ ko: { izlocenih: 2 }, naredi: [{ k: 'veter', od: 5, do: 5 }, { k: 'napis', txt: 'Zapihalo je. Poglej puščico za veter.' }] }],
    pogovor: {
      prej: [['joze', 'To je Kovičnik. Raketa poleti v loku in poči, ko se česa dotakne.'], ['jaz', 'Kako daleč nese?'], ['joze', 'Dlje kot tvoj zajtrk. Moč držiš, kot nastaviš, in glej na veter.']],
      potem: [['joze', 'Tri tarče manj v skladišču. Naročil bom nove.'], ['jaz', 'Veter me je skoraj prelisičil.'], ['joze', 'Veter prelisiči vsakogar enkrat. Drugič je kriv strelec.']],
    },
  },
  {
    id: '1-3', ime: 'Čez zid', vrsta: 'streljanje', karta: 'k:zid', seme: 'k13', opis: 'Tarče so se poskrile: za zid, v jamo in pod streho.',
    namig: 'V jamo se Sodček skotali sam, če vžigalnik nastaviš na 4 ali 5 sekund. Pod streho prideš z Rondelo: odbije se od jeklene stene na desni.',
    jaz: { enote: [{ x: 260, y: 530, smer: 1 }], zaloga: { sodcek: -1, rondela: -1 } },
    drugi: [{ obrat: 'tarce', stran: 1, miruje: 1, enote: [{ x: 452, y: 530, vr: 'tarca' }, { x: 598, y: 630, vr: 'tarca' }, { x: 820, y: 530, vr: 'tarca' }] }],
    pravila: { cas: 45, veter: [0, 0] },
    cilj: [{ k: 'izloci' }], zvezdici: [{ k: 'potez', n: 5, strel: 1 }, { k: 'potez', n: 3, strel: 1 }],
    pogovor: {
      prej: [['joze', 'Danes Kovičnik ostane v omari. Tarče so za zidom, v jami in pod streho.'], ['jaz', 'Torej ne streljam naravnost?'], ['joze', 'Sodček se odbija in poči, ko mu poteče vžigalnik. Rondela se odbije od jekla. Kote prepusti njima.']],
      potem: [['joze', 'Vidiš, kdor ne more naravnost, gre pa naokrog.'], ['jaz', 'Kot pri papirjih za dopust.'], ['joze', 'Točno tako. Samo tu gre hitreje.']],
    },
  },
  {
    id: '1-4', ime: 'Žerjavna proga', vrsta: 'pot', karta: 'k:proga', seme: 'k14', opis: 'S kljuko čez tri jaške do konca hale.',
    namig: 'Kljuko vrzi poševno naprej v progo pod stropom, skrajšaj vrv z ↑ in spusti, ko te zamah nese naprej. Iz jaška te na levi peljejo stopnice.',
    jaz: { enote: [{ x: 120, y: 470, smer: 1 }], zaloga: { kljuka: -1 } },
    pravila: { cas: 60, veter: [0, 0] },
    cilj: [{ k: 'pridi', mesta: [{ x: 1290, y: 380, w: 350, h: 102 }] }], zvezdici: [{ k: 'brez-padca' }, { k: 'cas', n: 45 }],
    pogovor: {
      prej: [['joze', 'Dvigalo ima malico, ti pa imaš žerjavno kljuko. Pod stropom teče proga, zanjo se obesi.'], ['jaz', 'In če zgrešim?'], ['joze', 'Spodaj je mehko blato in stopnice. Samo ponos boli dlje.']],
      potem: [['joze', 'Poglej ga, kot opica s čelado!'], ['jaz', 'To vzamem kot pohvalo.'], ['joze', 'Tako je bilo tudi mišljeno. Jutri imaš prvo pravo tekmo.']],
    },
  },
  {
    id: '1-5', ime: 'Prva tekma', vrsta: 'boj', karta: 'm1', seme: 'k15', opis: 'Prijateljska tekma dva proti dva na dvorišču.',
    namig: 'Vsak strel naj gre v istega nasprotnika, dokler ni zunaj. Po strelu imaš štiri sekunde za umik: porabi jih.',
    jaz: { enote: [{ x: 262, y: 420 }, { x: 560, y: 470 }], zaloga: OSNOVNA },
    drugi: [{ obrat: 'pcp', stran: 1, bot: { t: 'vajenec', z: 'napadalen' }, zaloga: OSNOVNA, enote: [{ x: 905, y: 470, hp: 85 }, { x: 1200, y: 300, hp: 85 }] }],
    pravila: { cas: 45, veter: [-6, 6] },
    cilj: [{ k: 'izloci' }], zvezdici: [{ k: 'brez-izgub' }, { k: 'krog', n: 4 }],
    pogovor: {
      prej: [['joze', 'Aluminijada je blizu in potrebujemo ekipo. Danes igraš proti pravi ekipi, zraven dobiš še pomočnika.'], ['nasprotnik', 'Samo prijateljsko! Po tekmi kava, plača pa, kdor izgubi.'], ['jaz', 'Potem pa računam na kavo.']],
      potem: [['nasprotnik', 'Lepo ste nas. Kava je moja, sladkor je vaš.'], ['joze', 'Pet orožij si preizkusil in nobenega izgubil. Pripravi se na izpit.']],
    },
  },
  {
    id: '1-6', ime: 'Šef: Izpit', vrsta: 'sef', karta: 'k:izpit', seme: 'k16', opis: 'Izpit pri mojstru Jožetu. Vsak tretji krog pripelje viličar.',
    namig: 'Viličarju zapri pot z Nosilcem ali se umakni na oder. Jožeta skoraj nič ne premakne, zato raje ciljaj natančno kot na rob.',
    jaz: { enote: [{ x: 90, y: 490 }, { x: 430, y: 538 }], zaloga: { ...OSNOVNA, malica: 1, nosilec: 3 } },
    drugi: [{ obrat: 'joze', stran: 1, bot: { t: 'vajenec', z: 'napadalen', zna: 1 }, zaloga: { sodcek: -1, zebljalnik: -1, kladivo: -1 }, enote: [{ x: 1090, y: 530, hp: 170, vr: 'sef', oz: 'joze' }] }],
    pravila: { cas: 45, veter: [-4, 4] },
    cilj: [{ k: 'izloci' }], zvezdici: [{ k: 'brez-izgub' }, { k: 'krog', n: 5 }],
    skripte: [{ ko: { krog: 3 }, vsak: 3, naredi: [{ k: 'zaloga', ekipa: 1, w: 'vilicar', n: 1 }, { k: 'napis', txt: 'Jože je prižgal viličar!' }] }],
    pogovor: {
      prej: [['joze', 'Izpit je preprost: premagati moraš mene. In mojega viličarja.'], ['jaz', 'Viličar je na izpitu?'], ['joze', 'Viličar je izpit. Vsak tretji krog pripelje, zato ne stoj na cesti.']],
      potem: [['joze', 'Dovolj, dovolj! Brki so mi čisto razkuštrani.'], ['jaz', 'Sem opravil?'], ['joze', 'Opravil. Čelada je zdaj zares tvoja. Jutri gremo na prvo gostovanje, v livarno.']],
    },
  },
];
