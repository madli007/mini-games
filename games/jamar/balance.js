/* =====================================================================
   JAMAR — vse številke igre na enem mestu (podenote: SUB = 64 na piksel, 60 korakov na sekundo).
   B je spremenljiv objekt: drsniki v ?debug=1 ga prepišejo, prave igre in testi vedno tečejo s privzetimi vrednostmi.
   ===================================================================== */
import { SUB } from './engine/physics.js';

export const FPS = 60;
export const W = 320, H = 200, HUD_H = 24;

export const DEFAULTS = Object.freeze({
  // tek
  runMax: 112,        // najvišja hitrost (1,75 px/sličico)
  runAcc: 8,          // pospešek: do najvišje hitrosti v 14 sličicah (~0,25 s)
  runFric: 16,        // drsenje ob spustu tipke (~7 sličic, ~0,1 s)
  runTurn: 20,        // obrat je hitrejši od zaleta
  crawlMax: 44,       // plazenje v počepu
  airAcc: 5, airFric: 2,
  slipAcc: 3, slipFric: 2, slipFrames: 120,   // sluz
  // skok
  jumpV: 350,         // odriv: najvišji skok ~4 ploščice
  jumpCut: 205,       // spust tipke odreže vzpon: najnižji skok ~1,5 ploščice
  gravUp: 14, gravDown: 19, fallMax: 352,
  coyote: 6, buffer: 6,
  // plezanje
  climbUp: 72, climbDown: 96, climbJump: 280, climbWait: 14,
  // kij (sličice): zagon, aktivno, povratek; domet v pikslih
  swingWind: 4, swingAct: 6, swingRec: 7,
  clubW: 18, clubH: 14, clubX: 5, clubY: 6, axeExtra: 8,
  pogoW: 14, pogoH: 12, pogoV: 320, pogoHold: 395,
  // poškodba
  hearts: 3, iframes: 60, knockVx: 130, knockVy: 190, knockT: 16,
});
export const B = { ...DEFAULTS };
export function resetBalance() { Object.assign(B, DEFAULTS); }

/** Telo Jamarja (podenote). */
export const BODY = { hw: 5 * SUB, h: 26 * SUB, crouch: 15 * SUB };

export const LIVES = 3;
export const LIFE_FIRST = 20000, LIFE_EVERY = 50000;
export const LETTERS = 'JAMAR', LETTERS_PTS = 5000;

/** Hrana: točke in vrednost za kvoto. */
export const FOOD = {
  jagoda: { pts: 50, q: 1, name: 'jagoda' },
  goba: { pts: 80, q: 1, name: 'goba' },
  oreh: { pts: 80, q: 1, name: 'oreh' },
  jabolko: { pts: 120, q: 2, name: 'jabolko' },
  jajce: { pts: 150, q: 2, name: 'jajce' },
  riba: { pts: 250, q: 3, name: 'riba' },
  satovje: { pts: 400, q: 4, name: 'satovje' },
  stegno: { pts: 300, q: 3, name: 'stegno' },
  klobasa: { pts: 250, q: 3, name: 'klobasa' },
  rebra: { pts: 400, q: 4, name: 'rebra' },
  krilo: { pts: 250, q: 2, name: 'krilo' },
  polz: { pts: 250, q: 2, name: 'pečen polž' },
  pecenka: { pts: 3000, q: 12, name: 'velika pečenka' },
};
export const FOOD_LIFE = 360, FOOD_BLINK = 120;       // hrana iz živali izgine po 6 s, zadnji 2 s utripa
export const COMBO = { window: 100, max: 8 };         // zaporedno pobiranje: ×2, ×3 … ×8

/** Bonusi. */
export const ITEMS = {
  sekira: { frames: 20 * FPS, pts: 500, name: 'KAMNITA SEKIRA' },
  vreca: { n: 5, pts: 500, name: 'KAMENČKI: ↑ + UDAREC' },
  oklep: { pts: 500, name: 'ŽELVJI OKLEP' },
  srcek: { pts: 500, name: 'SRČEK' },
  ura: { secs: 30, pts: 500, name: '+30 SEKUND' },
  zob: { pts: 10000, name: 'ZLATI ZOB!' },
};
export const STONE = { v: 260, life: 60, dmg: 1 };

/** Sovražniki: velikost (px), udarci, hitrost, hrana, točke. */
export const EN = {
  rilcek: { hw: 9, h: 15, hp: 1, v: 32, run: 88, see: 110, food: 'stegno', pts: 100 },
  skakavcek: { hw: 7, h: 17, hp: 1, vx: 58, vy: 240, wait: 42, food: 'krilo', pts: 100 },
  zaletavec: { hw: 11, h: 19, hp: 2, v: 22, run: 138, see: 130, warn: 28, stun: 90, food: 'rebra', pts: 250 },
  pajek: { hw: 7, h: 12, hp: 1, food: 'klobasa', pts: 150 },
  pticek: { hw: 8, h: 11, hp: 1, v: 46, food: 'krilo', pts: 150 },
  netopir: { hw: 7, h: 10, hp: 1, see: 78, food: 'krilo', pts: 150 },
  oklepnik: { hw: 9, h: 14, hp: 2, v: 26, food: 'rebra', pts: 250 },
  sluzavec: { hw: 9, h: 11, hp: 1, v: 12, food: 'polz', pts: 100 },
};
export const ACTIVE_X = 232 * SUB, ACTIVE_Y = 168 * SUB;   // sovražniki se premikajo le v bližini igralca
export const DROP_WARN = 30;      // senca / tresenje pred padcem (0,5 s)
export const BEES = { frames: 200, v: 92 };
export const FALLPLAT = { shake: 34, gone: 170 };

export const RILEC = { hp: 6, hw: 21, h: 30, idle: 46, warn: 44, v: 186, v2: 206, stun: 120, hitsPerStun: 2, cones: 4 };
export const GODRNJAC = { hp: 6, hw: 17, h: 40, idle: 46, idle2: 30, warn: 28, roarWarn: 24, roar: 66, v: 40 };

export const PHASE = { intro: 100, dying: 84, tally: 210, over: 150, bossIntro: 60 };
export const BONUS_SECS = 30;

/** Točke ob seštevanju. */
export const TALLY = { reserve: 100, time: 20, secret: 1000, quotaMul: 50 };
