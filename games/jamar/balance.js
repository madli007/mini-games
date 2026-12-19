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
  // led, sneg, klanci (2. del)
  iceAcc: 4, iceFric: 1, iceTurn: 6, iceMax: 136,
  snowMax: 58, snowJump: 300,
  slideAcc: 7, slideMax: 210,                 // ledeni klanec potegne navzdol
  // plavanje: hitrost, pospešek, dvig, potop, skok z gladine, sapa (sličice)
  swimMax: 72, swimAcc: 6, swimUp: 84, swimDown: 88, swimSink: 14, swimJump: 310, air: 720,
  // jahanje pterozavra
  rideV: 96, rideVy: 92, rideAcc: 9,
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

/** Trajne nadgradnje vaškega menjalca (bit v s.up). Cena je v hrani iz zaloge vasi (presežek nad kvoto). */
export const UPGRADES = [
  { k: 'vreca', bit: 32, cost: 120, icon: '🎒', name: 'Začetna vreča', desc: 'Vsak nivo začneš s 3 kamenčki.' },
  { k: 'sapa', bit: 16, cost: 140, icon: '🫧', name: 'Dolga sapa', desc: 'Pod vodo zdržiš pol dlje.' },
  { k: 'malha', bit: 4, cost: 180, icon: '🧺', name: 'Večja malha', desc: 'Hrana premaganih živali izgine po 9 s namesto po 6 s.' },
  { k: 'zamah', bit: 8, cost: 240, icon: '🏏', name: 'Daljši zamah', desc: 'Kij seže 5 pik dlje.' },
  { k: 'srcek', bit: 1, cost: 320, icon: '❤️', name: 'Četrti srček', desc: 'En srček več v vsakem nivoju.' },
  { k: 'kij', bit: 2, cost: 400, icon: '🔨', name: 'Težji kij', desc: 'Šefom vzame dve energiji namesto ene.' },
];
export const UP = Object.fromEntries(UPGRADES.map(u => [u.k, u.bit]));
export const UP_ALL = UPGRADES.reduce((a, u) => a | u.bit, 0);
export const UP_FOOD_LIFE = 540, UP_AIR = 1080, UP_REACH = 5, UP_STONES = 3;
/** 2. krog (»DRUGI LOV«): krajši čas, več energije šefov, vsak N-ti korak šef naredi dva, točke ×1,5. */
export const ROUND2 = { time: 0.8, bossHp: 2, bossSkip: 5 };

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
  // Ledena doba
  kosmatincek: { hw: 11, h: 18, hp: 2, v: 18, see: 150, warn: 30, cd: 130, food: 'rebra', pts: 250 },
  kuscar: { hw: 10, h: 10, hp: 1, v: 36, run: 150, see: 130, warn: 16, food: 'riba', pts: 150 },
  volk: { hw: 10, h: 15, hp: 1, v: 58, see: 74, warn: 24, vx: 116, vy: 250, food: 'stegno', pts: 200 },
  snetopir: { hw: 7, h: 10, hp: 1, food: 'krilo', pts: 150 },
  // Vulkan
  zerjavcek: { hw: 9, h: 13, hp: 1, v: 26, see: 150, warn: 28, cd: 110, ball: 116, food: 'klobasa', pts: 200 },
  kamenjak: { hw: 11, h: 14, hp: 1, v: 22, stun: 150, food: 'rebra', pts: 300 },
  plamenjak: { hw: 8, h: 11, hp: 1, per: 170, food: 'krilo', pts: 200 },
  lavoskok: { hw: 7, h: 13, hp: 1, food: 'riba', pts: 200 },
};
export const ACTIVE_X = 232 * SUB, ACTIVE_Y = 168 * SUB;   // sovražniki se premikajo le v bližini igralca
export const DROP_WARN = 30;      // senca / tresenje pred padcem (0,5 s)
export const BEES = { frames: 200, v: 92 };
export const FALLPLAT = { shake: 34, gone: 170 };
export const CRUMBLE = { shake: 30, gone: 150 };              // krhka ploščad: 0,5 s po dotiku
export const SINK = { down: 11, up: 8, max: 2304 };           // kamnita ploščad na lavi tone, dokler stojiš na njej
export const GEYSER = { warn: 40, on: 56 };
export const ICICLE = { block: 420, regrow: 900 };                         // zbita sveča je nekaj časa ploščad
export const LAVA = { far: 11 * 1024, fast: 3 };              // dvigajoča se lava dohiti, če si predaleč nad njo
export const CHASE = { wait: 80, far: 12 * 1024 };            // Požeruhov lov: premor po ugrizu

export const RILEC = { hp: 6, hw: 21, h: 30, idle: 46, warn: 44, v: 186, v2: 206, stun: 120, hitsPerStun: 2, cones: 4 };
export const GODRNJAC = { hp: 6, hw: 17, h: 40, idle: 46, idle2: 30, warn: 28, roarWarn: 24, roar: 66, v: 40 };

export const SABLOZOB = { hp: 8, hw: 18, h: 24, idle: 40, warn: 36, jump: 34, slide: 34, stun: 112, hitsPerStun: 2 };
export const OGNJEROG = { hp: 8, hw: 24, h: 34, idle: 44, warn: 42, v: 188, v2: 210, stun: 124, hitsPerStun: 2, wave: 104 };
export const POZERUH = { hp: 8, hw: 24, h: 44, idle: 48, warn: 38, v: 40, lunge: 170, stun: 112, hitsPerStun: 2, rage: 3, run: 84, rock: 72 };

export const PHASE = { intro: 100, dying: 84, tally: 210, over: 150, bossIntro: 60 };
export const BONUS_SECS = 30;

/** Točke ob seštevanju. */
export const TALLY = { reserve: 100, time: 20, secret: 1000, quotaMul: 50 };
