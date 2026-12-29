/* =====================================================================
   POT V SVETIŠČE — vse številke na enem mestu (krogi, hitrosti, okna za tajming).
   Enote: slikovne točke (notranja ločljivost 320×200) in sličice (fiksen korak 60 Hz).
   Objekt je namenoma spremenljiv: stran ?debug=1 ga ureja z drsniki (velja od naslednje preizkušnje).
   ===================================================================== */

export const FPS = 60;
export const W = 320, H = 200;

/** Iskalec: »trd« C64 občutek — konstantna hoja, fiksna parabola skoka (smeri med skokom ne spremeniš). */
export const HERO = {
  walk: 0.8,      // px/sličico (48 px/s), brez pospeška
  grav: 0.13,     // px/sličico²
  jumpV: 2.6,     // začetna hitrost skoka → 40 sličic v zraku, 26 px visoko, 32 px daleč
  w: 8,           // širina hitboxa (enaka za oba lika)
  h: 20,          // višina stoje
  duckH: 11,      // višina v počepu
  stepUp: 10,     // samodejni vzpon na stopnico do te višine
  climb: 8,       // sličice »plezanja« na višjo stopnico
  buffer: 6,      // skok, pritisnjen do 6 sličic pred pristankom, se izvede ob pristanku
};

/** Krogi: hitrost pasti raste do zgornje meje, faktor točk = krog. */
export const ROUND = {
  perRound: 0.18, // +18 % hitrosti na krog
  maxSpeed: 1.7,  // zgornja meja (dosežena v 5. krogu)
};
export const speedFor = round => Math.min(ROUND.maxSpeed, 1 + (Math.max(1, round) - 1) * ROUND.perRound);

/** Poštenost: vsaka past ima opozorilo; v 1. krogu ≥ 0,4 s, nikoli pod 0,2 s. */
export const WARN = { r1: 26, min: 13 };
export const warnFor = speed => Math.max(WARN.min, Math.round(WARN.r1 / speed));

/** Časovna omejitev po preizkušnjah (sekunde; v višjih krogih enaka — pasti so hitrejše). */
export const TIME = { kopja: 40, stopnice: 50, most: 35, reka: 40, dvorisce: 35, hodnik: 40, vrata: 40, slap: 45, rov: 40, plosce: 40, kipi: 45 };

/** Življenja in točke. */
export const LIVES = { start: 3, max: 9, first: 10000, every: 20000 };
export const SCORE = {
  dodge: 25,      // izmik (kopje, kamen, ptica, past) × krog
  step: 10,       // nov kamen v reki / pravilna plošča × krog
  perSec: 10,     // bonus: preostale sekunde × 10 × krog
  clean: 300,     // bonus »brez napake« za preizkušnjo × krog
  round: 1000,    // končan krog × krog
};

/** Posamezne preizkušnje (osnovne vrednosti pri hitrosti 1; hitrosti × speed, razmiki ÷ speed). */
export const T = {
  kopja: { v: 2.2, gap: 78, pFall: 0.2, pDouble: 0.3, doubleGap: 56, doubleMin: 46, len: 720 },
  stopnice: { v: 1.0, gap: 74, pBig: 0.4, bigGap: 240, steps: 16 },
  most: { pGroup: 0.34, period: [150, 250], gone: 70, birdV: 1.5, birdGap: 150 },
  reka: { logV: 0.35, logGap: 280, sunk: [55, 85], up: [70, 150], fishGap: 60 },
  dvorisce: { gap: 62, rollV: 1.6, pRoll: 0.28 },
  hodnik: { spikeUp: 46, bladeOut: 44, hammerAmp: 1.2, hammerPeriod: 200 },
  vrata: { show: 50, showMin: 28, plates: 5, maxLen: 7 },
  slap: { period: 170, amp: 0.56, dist: [94, 104], hold: 300, groups: 4 },
  rov: { v: 1.7, gap: 92, pitGap: [78, 130] },
  plosce: { period: 190, amp: [14, 20], dist: [56, 62], n: 9, pWeak: 0.35, hold: 90 },
  kipi: { n: 6, zone: [92, 112], look: [56, 76], away: [90, 130], pPit: 0.6 },
};

/** Dosežek »most-hitro«: prečkaj most v manj kot toliko sekundah. */
export const BRIDGE_FAST = 12;
