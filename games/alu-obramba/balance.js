/* =====================================================================
   ALU OBRAMBA — balance.js: VSE številke igre (čist modul).
   Enote: polja (cells) in sekunde. Simulacija teče s fiksnim korakom 30 Hz.
   Po vsaki spremembi poženi: node tools/alu-obramba-tune.mjs  (avtopilot čez vse nivoje in dnevne).
   ===================================================================== */
export const HZ = 30;
export const B = {
  hz: HZ, dt: 1 / HZ, rows: 5, cols: 9,
  startIngots: 50, maxIngots: 9990,
  ingot: 25,
  sky: { first: 5, every: 10, jitter: 1.5, fall: 2.5 },     // ingoti s tekočega traku pod stropom
  drop: { life: 10, helperAfter: 3 },                        // koliko časa leži; pomočnik pobere po
  bolt: { chance: 0.035 },                                   // vijak iz uničenega rjavca
  spawnX: 9.7, spread: 4,                                    // začetni x; razpršitev vala (s)
  entryX: -0.25,                                             // tu se sproži viličar (ali poraz)
  shotSpeed: 7, shotMax: 9.3,                                // izstrelek ustreli, ko je rjavec levo od shotMax
  mower: { speed: 6.5 },
  wave: { warn: 4, early: 7, gap: 3 },                       // opozorilo pred velikim; prazno polje → naslednji val najkasneje čez early
  belt: { max: 8 },
  slow: { factor: 0.5 },

  /** Stroji: cost, hp, cd (ohlajanje kartice, s), cd0 (začetno ohlajanje) + posebnosti. */
  units: {
    celica:       { cost: 50,  hp: 300,  cd: 6,  cd0: 0,  make: 25, every: 18, first: 6 },
    stiskalnica:  { cost: 100, hp: 300,  cd: 7,  cd0: 0,  dmg: 20, rate: 1.25 },
    blok:         { cost: 50,  hp: 4000, cd: 25, cd0: 5 },
    ventilator:   { cost: 175, hp: 300,  cd: 7,  cd0: 0,  dmg: 20, rate: 1.25, slow: 8 },
    dvojna:       { cost: 200, hp: 300,  cd: 7,  cd0: 0,  dmg: 20, rate: 1.25, burst: 2, gap: 0.18 },
    termit:       { cost: 150, hp: 300,  cd: 40, cd0: 18, fuse: 1, dmg: 1800 },
    kalup:        { cost: 25,  hp: 300,  cd: 22, cd0: 5,  arm: 15, dmg: 1800 },
    trak:         { cost: 100, hp: 300,  cd: 7,  cd0: 0,  dps: 22 },
    skarje:       { cost: 150, hp: 400,  cd: 7,  cd0: 0,  reload: 40, dmg: 1400, reach: 1.15 },
    robot:        { cost: 125, hp: 300,  cd: 7,  cd0: 0,  dmg: 22, rate: 1.25, range: 3 },
    magnet:       { cost: 100, hp: 300,  cd: 7,  cd0: 0,  reload: 14, range: 5, rows: 1, heap: 5 },
    paleta:       { cost: 125, hp: 8000, cd: 25, cd0: 5 },
    kondenzator:  { cost: 0,   hp: 200,  cd: 18, cd0: 0,  make: 15, every: 15, first: 8, life: 120 },
    mala:         { cost: 0,   hp: 200,  cd: 7,  cd0: 0,  dmg: 18, rate: 1.25, range: 3 },
    // svet 3 Hladilni kanal
    splav:        { cost: 25,  hp: 300,  cd: 3,  cd0: 0 },
    crpalka:      { cost: 25,  hp: 300,  cd: 26, cd0: 8 },
    trojna:       { cost: 300, hp: 300,  cd: 8,  cd0: 0,  dmg: 20, rate: 1.25 },
    stolp:        { cost: 75,  hp: 300,  cd: 45, cd0: 18, fuse: 0.6, stun: 4, slow: 6 },
    odsesovalnik: { cost: 75,  hp: 300,  cd: 28, cd0: 8,  fuse: 0.6, clear: 15 },
    // svet 4 Dimna hala
    reflektor:    { cost: 25,  hp: 200,  cd: 10, cd0: 0,  light: 1 },
    iskrilnik:    { cost: 225, hp: 300,  cd: 8,  cd0: 0,  dmg: 26, rate: 1.4, chain: 3, chainR: 1.8, fall: 0.65 },
    valj:         { cost: 150, hp: 900,  cd: 20, cd0: 8,  dps: 46, spike: 300 },
    // svet 5 Streha hale
    nosilec:      { cost: 25,  hp: 300,  cd: 3,  cd0: 0 },
    zerjav:       { cost: 100, hp: 300,  cd: 7,  cd0: 0,  dmg: 48, rate: 2.5, air: 0.85 },
    zajemalka:    { cost: 275, hp: 300,  cd: 8,  cd0: 0,  dmg: 76, rate: 2.8, air: 0.95, splash: 1, splashDmg: 34 },
    kovicar:      { cost: 125, hp: 300,  cd: 7,  cd0: 0,  dmg: 30, rate: 2.5, air: 0.75, stun: 2.5, nth: 3 },
    strelovod:    { cost: 75,  hp: 600,  cd: 12, cd0: 0,  guard: 1, zap: 150 },
    // nadgradnje (na obstoječi stroj; odklenejo se v skladišču)
    stirikratna:  { cost: 250, hp: 400,  cd: 45, cd0: 20, dmg: 20, rate: 1.25, burst: 4, gap: 0.14 },
    velika:       { cost: 150, hp: 400,  cd: 45, cd0: 20, make: 50, every: 18, first: 8 },
    ojacan:       { cost: 75,  hp: 9000, cd: 35, cd0: 15 },
    krozni:       { cost: 150, hp: 400,  cd: 45, cd0: 20, dmg: 20, rate: 1.25, slow: 8 },
    ekstruder:    { cost: 225, hp: 400,  cd: 45, cd0: 20, dmg: 36, rate: 1.25 },
    avtokalup:    { cost: 75,  hp: 600,  cd: 40, cd0: 20, arm: 3, refill: 30, dmg: 1800 },
    // koluti za mini-igro Kegljanje
    kolut:        { cost: 0, hp: 1, cd: 0, cd0: 0, dmg: 420 },
    velkolut:     { cost: 0, hp: 1, cd: 0, cd0: 0, dmg: 3000 },
    termkolut:    { cost: 0, hp: 1, cd: 0, cd0: 0, dmg: 1800 },
  },

  /** Rjavci: hp, armor (gear = kaj nosi), speed (polj/s), bite (škoda/s), pts (teža vala). */
  enemies: {
    rjavec:    { hp: 200,  speed: 0.18, bite: 100, pts: 1 },
    vodja:     { hp: 200,  speed: 0.22, bite: 100, pts: 1 },
    celada:    { hp: 200,  armor: 370,  gear: 'celada', speed: 0.18, bite: 100, pts: 2 },
    vedro:     { hp: 200,  armor: 1050, gear: 'vedro',  speed: 0.18, bite: 100, pts: 4 },
    vrtinec:   { hp: 130,  speed: 0.42, bite: 70,  pts: 2, slowHalf: true },
    scit:      { hp: 220,  armor: 750,  gear: 'scit',   speed: 0.18, bite: 100, pts: 3 },
    lestvicar: { hp: 320,  armor: 350,  gear: 'lestev', speed: 0.23, bite: 100, pts: 4 },
    skakac:    { hp: 320,  speed: 0.36, speed2: 0.18, bite: 100, pts: 2, jump: 0.8 },
    kislina:   { hp: 320,  speed: 0.18, bite: 100, pts: 3, range: 2, spit: 1.5, acid: 45 },
    kopac:     { hp: 240,  armor: 100,  gear: 'kramp', speed: 0.18, dig: 0.5, bite: 70, pts: 4, rise: 1.6 },
    velikan:   { hp: 3400, speed: 0.13, smash: 2.2, pts: 12, throwX: 2.5 },
    mali:      { hp: 100,  speed: 0.36, bite: 60,  pts: 1 },
    // svet 3
    plavalec:  { hp: 240,  speed: 0.2,  bite: 100, pts: 2, down: 3, up: 2.4 },
    potapljac: { hp: 280,  speed: 0.32, speed2: 0.18, bite: 100, pts: 3, dive: 1.8 },
    vreca:     { hp: 160,  speed: 0.22, bite: 0,   pts: 3 },
    valjar:    { hp: 1250, speed: 0.15, bite: 0,   pts: 7, rust: 30 },
    // svet 4
    skrivac:   { hp: 270,  speed: 0.24, bite: 100, pts: 3, near: 2.4 },
    balon:     { hp: 220,  armor: 20,   gear: 'balon', speed: 0.27, speed2: 0.18, bite: 100, pts: 3 },
    delovodja: { hp: 480,  speed: 0.15, bite: 100, pts: 6, call: 15, first: 1.5 },
    // svet 5
    deznik:    { hp: 240,  armor: 420,  gear: 'deznik', speed: 0.18, bite: 100, pts: 4, cover: 1.25 },
    plezalec:  { hp: 220,  speed: 0.18, bite: 80,  pts: 3, climb: 3 },
    vzmetnik:  { hp: 320,  speed: 0.3,  speed2: 0.18, bite: 100, pts: 4, jump: 0.9 },
    kolos:     { hp: 26000, speed: 0,   bite: 0,   pts: 60 },
  },

  /** Streha: ravni streli zadenejo prvi greben (doseg v poljih pred strojem). */
  roof: { flat: 1.4 },
  /** Dim: premikanje roba (polja), perioda (s). */
  fog: { sway: 0.7, period: 22, wave: 0.5 },
  /** Strele na strehi (nevihta) in pri šefu: opozorilo pred udarom. */
  storm: { warn: 1.6, first: 40 },
  /** Rjasti kolos: front = levi rob (x), attack = premor med napadi po fazah, open = preobremenjen. */
  boss: { front: 6.35, cols: 3, enter: 3, first: 8, every: [12, 11, 10], openAfter: 4, open: 5, mul: 2, warn: 1.5, ball: { speed: 0.7, n: 3 },
    send: [['rjavec', 'rjavec', 'celada'], ['rjavec', 'celada', 'deznik', 'vzmetnik'], ['celada', 'vedro', 'deznik', 'vzmetnik']], count: [2, 2, 2] },
  /** Nadurno delo: vsi nivoji še enkrat. */
  over: { hp: 1.15, start: 75, bolts: 1.5, locked: 2 },
  /** Preživetje: 5 valov na krog; teža vala, HP po krogih. */
  surv: { chunk: 5, gap: 21, base: 2, grow: 0.62, pow: 1.16, hpFrom: 3, hpStep: 0.07, start: 200, bolts: 1 },
  /** Obrnjena izmena (in versus v 3. delu): cena rjavcev v rji in nagrada za uničeno celico. */
  send: { rjavec: 50, celada: 75, vrtinec: 75, skakac: 75, vedro: 125, scit: 100, lestvicar: 125, kislina: 125, kopac: 125, balon: 125, valjar: 200, velikan: 300 },
  reverse: { cell: 25, slack: 1.3, cd: 0.6, star2: 0.1, star3: 0.2 },
  /** Več igralcev (3. del): največ vrst v co-opu, darilo ingotov. */
  maxRows: 7, gift: 25,
  /** Co-op: premor Preživetja (s), delež vijakov glede na solo. */
  coop: { rest: 6, bolts: 0.6 },
  /**
   * Versus »Tovarna proti koroziji«: branilec gradi levo od zone, korozija v stolpcih zone … 7, sodi stojijo v zadnjem.
   * rja0 začetna rja, income rje na sekundo (+grow vsako minuto), cd ohlajanje kartic rjavcev (s), rigs zgradbe korozije.
   * Uglaševanje: node tools/alu-obramba-tune.mjs --versus (bot proti botu, cilj ~50 % zmag na vsaki strani).
   */
  vs: {
    zone: 6, limit: 360, need: 3, start: 250, slots: 8, foes: 6, lijaki: 2,
    rja0: 100, income: 7, grow: 2, rjaMax: 3000, cd0: 4, cdOther: 6,
    cd: { rjavec: 2.5, celada: 4, vrtinec: 4, skakac: 5, vedro: 8, scit: 7, lestvicar: 8, kislina: 8, kopac: 10, balon: 9, valjar: 18, velikan: 30 },
    rigs: {
      sod: { hp: 1800 },
      kotel: { cost: 100, hp: 450, cd: 14, every: 6, make: 25 },
      lijak: { cost: 175, hp: 450, cd: 22, every: 16, spawn: 'rjavec' },
    },
    /** Boti: premislek (koraki), varčevanje za napad, delež pobranih ingotov. */
    bot: { lahka: { think: 40, save: 0, pick: 0.8, err: 0.35 }, normalna: { think: 25, save: 1, pick: 0.85, err: 0.12 }, tezka: { think: 15, save: 1, pick: 1, err: 0.1 } },
  },
  /** Rja, ki je na polju že na začetku nivoja (urejevalnik), v sekundah. */
  rustStart: 60,
  bowl: { speed: 4.4, r: 0.5, cols: 3 },
  hunt: { every: 1.9, life: 6, steal: 0.45 },

  /** Točke nivoja (score.js). */
  score: { win: 1000, mower: 100, ingotPer: 0.4, ingotCap: 200, speedPer: 4, speedCap: 300, lost: 20, lostCap: 400, kill: 5, loseCap: 500 },

  /** Vijaki (valuta igre). */
  bolts: { win: 10, star: 5, replay: 2, daily: 20, dailyStar: 5, free: 4, mini: 10, miniStar: 5, puzzle: 10 },
  shop: { slots: [60, 120, 220, 350], helper: 150, skin: 40,
    ups: { ojacan: 120, velika: 180, avtokalup: 200, stirikratna: 240, ekstruder: 260, krozni: 280 }, start: 200, fast: 120, card: 40 },
  perks: { start: 25, fastHelper: 1.5 },                     // trajne izboljšave (ne v dnevnem in ne v versusu)
  slots0: 6,

  /** Težavnost proste igre: množitelj HP in gostote rjavcev. */
  diff: {
    lahka:     { name: 'Lahka',     hp: 0.85, pts: 0.75 },
    normalna:  { name: 'Normalna',  hp: 1,    pts: 1 },
    tezka:     { name: 'Težka',     hp: 1.2,  pts: 1.3 },
    peklenska: { name: 'Peklenska', hp: 1.5,  pts: 1.7 },
  },
};
/** Sekunde → koraki. */
export const steps = s => Math.round(s * HZ);
