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
  },

  /** Točke nivoja (score.js). */
  score: { win: 1000, mower: 100, ingotPer: 0.4, ingotCap: 200, speedPer: 4, speedCap: 300, lost: 20, lostCap: 400, kill: 5, loseCap: 500 },

  /** Vijaki (valuta igre). */
  bolts: { win: 10, star: 5, replay: 2, daily: 20, dailyStar: 5, free: 4 },
  shop: { slots: [60, 120, 220, 350], helper: 150, skin: 40 },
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
