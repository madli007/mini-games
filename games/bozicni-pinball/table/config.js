/* =====================================================================
   BOŽIČNA MIZA »Trije dobri možje« — konfiguracija (besedila, ravnotežje, paleta)
   Splošne fizikalne konstante so v ../../pinball/src/engine/config.js.
   ===================================================================== */

export const CFG = {
  naslov: 'BOŽIČNI PINBALL',
  verzija: 'Trije dobri možje',
  podnaslov: 'MIKLAVŽ · BOŽIČEK · DEDEK MRAZ',

  steviloZogic: 3,
  ballSaveSek: 10,            // ball save po izstrelitvi
  multiballSaveSek: 15,       // ball save ob začetku Darilnega multiballa
  comboOkno: 4,               // s med zaporednimi velikimi streli za combo

  skillShot: 150000,          // prva vrednost skill shota (Z·V·O·N kanal), vsakič +50.000
  skillShotKorak: 50000,
  superSkillShot: 1000000,    // zgornji flipper → zgornja zanka v 3 s
  superSkillOkno: 3,

  rampZaExtraBall: 10,        // po toliko rampah se v nabiralniku prižge extra ball
  jackpotZacetek: 500000,     // jackpot Darilnega multiballa (raste z vsakim zadetkom)
  locki: 3,                   // toliko zaklenjenih žogic v vreči → multiball

  // prompt 24: načini, mini-wizardi, Polnoč, koledar, Zvonček
  pismoPo: 6,                 // pismo se znova prižge po toliko rampah/svečah (+2 za vsak odigran način, največ +4)
  izbiraSek: 6,               // čas za izbiro načina v nabiralniku (flipperja menjata, oba hkrati potrdita)
  nacinSave: 10,              // ball save ob začetku načina
  miniSek: 40,                // trajanje mini-wizarda (2 žogici)
  miniSave: 15,
  polnocSave: 20,             // ball save ob začetku Polnoči (4 žogice)
  polnocOd: 10,               // odštevanje do polnoči (vsak velik strel −1)
  kepZaKepanje: 5,            // Kepa 5× → Kepanje multiball v nabiralniku
  zvoncekSek: 30,             // Zvonček: Z·V·O·N 2× zapored → ×2 vse točke (×3 ob tretjem)
  zvoncekOkno: 30,            // »zapored«: drugi komplet Z·V·O·N v toliko sekundah
  hurrySek: 15,               // hurry-up po locku (Sankališče, 750.000 → 150.000)
  vratca: 24,                 // adventni koledar: vratc na igro

  // sporočila jedra (engine/game.js)
  sporocila: {
    start: ['TRIJE DOBRI MOŽJE', 'vesel december!', 'gold', 1.6],
    ball1: ['ŽOGA 1', null, 'ice', 3],
    ballN: ['ŽOGA {n}', '', 'ice', 1.8],
    shootAgain: ['ŠE ENA ŽOGA', 'darilo za pridne', 'orange', 2],
    ballSave: ['ANGELČEK', 'ball save — še enkrat!', 'white', 1.8],
    ballSearch: ['PARKELJ IŠČE', 'sproščam žogico', 'ice', 1.4],
    tilt: ['TILT', 'parklji so jezni', 'red', 3],
    tiltWarn: ['POZOR', 'opozorilo {n}/2', 'red', 1.2],
  },
};

/*
 * Legenda barv vstavkov (dosledno na celi mizi):
 * red = multiball / jackpot · gold = super jackpot in wizard · green = lock · orange = extra ball ·
 * violet = mystery (adventni koledar) · white = combo · barve dobrih mož (načini, prompt 24):
 * miklavz (modro-bela), bozicek (rdeča), mraz (modro-srebrna)
 */
export const PAL = {
  // ključi motorja (DEFAULT_PAL) — melt/meltHot so tu topla svetloba (ogenj v dimniku, okna)
  melt: '#ff9a3c', meltHot: '#ffd08a', cyan: '#8fdcff', code: '#4cf08a', gold: '#ffd166',
  magenta: '#c77dff', red: '#ff3b4a', white: '#f6fbff', steel: '#b9c6d6', bg: '#060b18',
  // božična paleta
  ice: '#8fdcff', snow: '#eef6ff', green: '#4cf08a', orange: '#ff9a3c', violet: '#c77dff',
  miklavz: '#9cc8ff', bozicek: '#ff4d5e', mraz: '#7fb2ff', silver: '#d9e4f2',
  night: '#0b1a3a', wood: '#7a3b1e', lacquer: '#b3122b', candy: '#ff2e4c',
};

/** imena strelov (enaka v UI, DMD, README, pomoči) */
export const SHOTS = {
  orbitL: 'Sankališče', vuk: 'Dimnik', rampL: 'Smučka', drops: 'Parklji', center: 'Jelka',
  rampR: 'Vlakec igrač', scoop: 'Pisma', orbitR: 'Desni orbit', kepa: 'Kepa', lanes: 'Z·V·O·N',
  pops: 'Snežaki', venec: 'Adventni venec',
};

/*
 * NAČINI (prompt 24) — začnejo se v nabiralniku »Pisma« (desni orbit), ko je pismo prižgano.
 * mož: miklavz | bozicek | mraz · cas: s · cilj: napredek do »dokončan« (poln dosežek za mini-wizard)
 * nagrada: končna nagrada ob dokončanju (× krog) · zaporedje v seznamu = vrstni red na stranski plošči
 */
export const MODES = [
  { id: 'parklji', mož: 'miklavz', ime: 'PARKLJI NA POHODU', kratko: 'Parklji', cas: 45, cilj: 6, nagrada: 1500000,
    opis: 'Parklji uhajajo — podri jih, preden se dvignejo.', cilji: 'Parklji (drop tarče)' },
  { id: 'skornji', mož: 'miklavz', ime: 'POLNI ŠKORNJI', kratko: 'Škornji', cas: 45, cilj: 6, nagrada: 1000000,
    opis: 'Napolni škornje — 3 prižgani streli, vsak se premakne.', cilji: '3 prižgani streli' },
  { id: 'sani', mož: 'bozicek', ime: 'VOŽNJA S SANMI', kratko: 'Sani', cas: 50, cilj: 4, nagrada: 1000000,
    opis: 'Orbit → rampa → orbit → rampa: sani letijo po vasi.', cilji: 'orbit, rampa, orbit, rampa' },
  { id: 'dimniki', mož: 'bozicek', ime: 'DIMNIK ZA DIMNIKOM', kratko: 'Dimniki', cas: 40, cilj: 3, nagrada: 250000,
    opis: 'Hurry-up od 3 mio: zadeni dimnik, nato naslednjega.', cilji: 'Dimnik → Pisma → Dimnik' },
  { id: 'jelka', mož: 'mraz', ime: 'NOVOLETNA JELKA', kratko: 'Jelka', cas: 50, cilj: 9, nagrada: 600000,
    opis: 'Okrasi jelko: Jelka 2 lučki, vsak strel 1.', cilji: 'Jelka + vsi streli' },
  { id: 'ognjemet', mož: 'mraz', ime: 'OGNJEMET', kratko: 'Ognjemet', cas: 40, cilj: 40, nagrada: 750000,
    opis: 'Snežaki in rampe: točke rastejo. Zadnjih 10 s ×2!', cilji: 'Snežaki in rampe' },
];

/** mini-wizardi (ko sta oba načina dobrega moža odigrana) — kratek multiball z 2 žogicama v nabiralniku */
export const MINIS = [
  { id: 'miklavzevo', mož: 'miklavz', ime: 'MIKLAVŽEVO', opis: 'Vse drop tarče so jackpot!', cilji: 'Parklji = jackpot' },
  { id: 'svetivecer', mož: 'bozicek', ime: 'SVETI VEČER', opis: 'Obe rampi sta jackpot, sani vozijo.', cilji: 'rampi = jackpot' },
  { id: 'sprejem', mož: 'mraz', ime: 'NOVOLETNI SPREJEM', opis: 'Jelka utripa — Jelka je super jackpot.', cilji: 'Jelka = super jackpot' },
];

/** barve in imena dobrih mož */
export const MOZJE = {
  miklavz: { ime: 'MIKLAVŽ', barva: '#9cc8ff' },
  bozicek: { ime: 'BOŽIČEK', barva: '#ff4d5e' },
  mraz: { ime: 'DEDEK MRAZ', barva: '#7fb2ff' },
};

/** adventni koledar (mystery): nagrade za vratca — teža, ime, kratko (DMD) */
export const VRATCA = [
  { id: 'tocke', w: 26, ime: 'DARILO' },
  { id: 'save', w: 10, ime: 'ANGELČEK' },
  { id: 'lock', w: 9, ime: 'DARILO V VREČO' },
  { id: 'bonusx', w: 10, ime: 'BONUS +1×' },
  { id: 'pismo', w: 11, ime: 'PISMO PRIŽGANO' },
  { id: 'zvoncek', w: 9, ime: 'ZVONČEK ×2' },
  { id: 'kickback', w: 7, ime: 'SANKAČ PRIPRAVLJEN' },
  { id: 'jelka', w: 7, ime: 'LUČKE NA JELKI' },
  { id: 'extra', w: 2, ime: 'EXTRA BALL' },
  { id: 'siba', w: 9, ime: 'MIKLAVŽEVA ŠIBA' },
];

/** napovedovalec: več variant za ista dogajanja (naključno) */
export const NAPOVED = {
  jackpot: ['JACKPOT!', 'JACKPOT', 'DARILO!', 'JACKPOT ZA PRIDNE'],
  parkeljPobegnil: ['PARKELJ POBEGNIL!', 'UŠEL JE!', 'PARKLJI SO SPET GOR'],
  parkeljUjet: ['PARKELJ UJET', 'NA VERIGI!', 'POD ŠIBO!'],
  ujeti: ['UJETI!', 'VSI NA VERIGI!', 'MIKLAVŽ JE ZADOVOLJEN'],
  skorenj: ['ŠKORENJ POLN', 'ŠE EN ŠKORENJ', 'DARILO V ŠKORENJ'],
  sani: ['SANI LETIJO', 'HOP, JELENČKI!', 'NAPREJ PO VASI'],
  saniCakajo: ['SANI POČAKAJO', 'NAROBE ZAVOJ', 'JELENI ČAKAJO'],
  dimnik: ['DIMNIK!', 'SKOZI DIMNIK', 'DARILO POD JELKO'],
  jelka: ['LUČKA PRIŽGANA', 'JELKA SE SVETI', 'ŠE ENA LUČKA'],
  ognjemet: ['BUM!', 'RAKETA!', 'OGNJEMET!', 'PRASK!'],
  polnoc: ['POLNOČ SE BLIŽA …', 'ŠE MALO DO POLNOČI', 'URA TIKTAKA'],
  konec: ['ČAS JE POTEKEL', 'KONEC NAČINA', 'TO JE BILO TO'],
};
