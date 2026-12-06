/* =====================================================================
   KAMNITO KOLO — vse številke igre na enem mestu (debug drsniki jih spreminjajo v pomnilniku).
   Enote: položaji in hitrosti v »podenotah« (1 piksel = SUB = 64 podenot), čas v sličicah (60 Hz).
   Fizika je celoštevilska → posnetek vnosov da na vseh napravah enak tek.
   ===================================================================== */

export const FPS = 60;
export const SUB = 64;               // podenot na piksel
export const W = 320, H = 200;       // igralno polje (C64: 320×200)
export const HUD_H = 24;             // HUD nad poljem
export const BASE_Y = 168;           // zaslonska višina tal z višino 0 (kamera navpično sledi tlom)
export const METER = 16;             // pikslov na meter (točke za razdaljo, statistika)

/** Pet stopenj hitrosti (podenote na sličico): 1,25 · 1,75 · 2,25 · 2,75 · 3,25 px/sličico. */
export const GEARS = [80, 112, 144, 176, 208];
export const SPEED = {
  accel: 2,          // podenot/sličico² → ~16 sličic (0,27 s) med sosednjima stopnjama
  start: 2,          // stopnja ob začetku odseka in po napaki
  slope: 16,         // klanec gor: ciljna hitrost −16, dol: +16
  duckEvery: 40,     // med sklonom vsakih 40 sličic stopnja nižje (najmanj 1)
};

/** Skok: fiksna parabola (višina vedno enaka), dolžina = hitrost ob odrivu × trajanje. */
export const JUMP = {
  frames: 44,        // trajanje leta do iste višine (0,73 s)
  height: 28,        // vrh skoka v pikslih
  minGround: 4,      // sličice na tleh, preden lahko spet skočiš
  buffer: 4,         // pritisk do 4 sličice pred pristankom se izvede ob pristanku (coyote time ni)
};
/** Dolžina skoka v pikslih za vsako stopnjo (tabela za README in debug): 55 · 77 · 99 · 121 · 143. */
export const jumpLength = g => Math.floor(GEARS[g - 1] * JUMP.frames / SUB);

/** Hitbox Kremena (manjši od sprite-a 24×24): širina 12 okrog središča kolesa, višina 22 (sklon 12). */
export const HIT = { half: 6, h: 22, duckH: 12 };

/** Kamera: Kremen na ~1/3 zaslona; pri višji stopnji bolj levo (vidiš več naprej). */
export const CAM = { x: 104, perGear: 8 };

export const PHASE = {
  intro: 110,        // napis »ODSEK N — IME«
  respawn: 50,       // kratek premor po napaki
  fall: 96,          // animacija padca (kolo se odkotali, zvezdice)
  tally: 200,        // seštevanje na koncu odseka
  map: 260,          // zemljevid med svetovi
  ending: 1140,      // zaključna sekvenca + odjavna špica (konec Poti)
  overLose: 150, overWin: 420,
};

export const LIVES = { start: 3, first: 10000, every: 25000, max: 9 };

export const POINTS = {
  meter: 2,          // × stopnja hitrosti za vsak prevožen meter
  pass: 50,          // premagana ovira
  noBrake: 50,       // … brez zavore v zadnjih 2 s
  noBrakeFrames: 120,
  fruit: 100,
  perSecond: 50,     // na sekundo pod ciljnim časom odseka
  clean: 1000,       // odsek brez napake
  bossHit: 500,
  boss: 3000,
};

/** Moderna vožnja: kazen ob napaki (sličice, prištete času). */
export const MODERN = { penalty: 180 };

/** Ovire: velikosti in časi (podrobnosti v obstacles.js). */
export const OBS = {
  rockS: { w: 10, h: 8 }, rockL: { w: 18, h: 22 }, log: { w: 14, h: 10 },
  branch: { y: 16, h: 8, w: 14 }, ceiling: { y: 14 },
  turtle: { w: 32, warn: 30, dive: 60 },
  floatLog: { len: 48 },
  drop: { w: 12, h: 12, warn: 36, fall: 14, from: 112 },
  stal: { w: 8, h: 14, shake: 24, fall: 12, from: 80, dist: 70 },
  bats: { w: 10, h: 6, speed: 64, trigger: 300 },
  geyser: { w: 12, low: 6, high: 90, warn: 30, up: 45 },
  boulder: { r: 18, speed: 140, behind: 150 },
  fruit: { w: 8, h: 8 },
  waterDrop: 6,       // vodna gladina je 6 px pod tlemi
  /* 2. del */
  kepa: { speed: 72, r0: 3, r1: 8, grow: 90, trigger: 220, roll: 240 },     // snežna kepa se kotali naprej in raste
  razpoka: { warn: 18 },                                                    // led poči toliko sličic po tem, ko zapelješ nanj
  mamut: { w: 64, belly: 16, top: 80, warn: 40, enter: 16, over: 70, leave: 16 },
  plaz: { r: 24, behind: 170 },
  lokvanj: { w: 30, hold: 40, warn: 18, down: 90 },                         // potopi se, če stojiš predolgo
  zaba: { w: 8, h: 8, hop: 30, height: 24, warn: 30 },
  ptero: { w: 14, h: 8, speed: 88, trigger: 340, swoop: 36 },
  jajce: { w: 8, h: 10, dist: 150, warn: 30, fall: 12, from: 100 },
  stena: { w: 10, h: 120 },
};

/* ---------------------------------------------------------- 2. del: sveti 2 in 3 */

/** Površine (trdna ravna tla): zamet in blato znižata ciljno hitrost kot klanec. */
export const SURF = { snow: 16, mud: 24 };
/** Led: hitrost se spreminja počasneje, zavora (stopnja nižje) deluje z zamikom. */
export const ICE = { accel: 1, brakeDelay: 14 };
/** Premikajoča se tla (vrat brontozavra): stopnica navzgor > up px = trk, navzdol > down px = padeš; pristanek > crash px pod robom = trk. */
export const STEP = { up: 3, down: 3, crash: 12 };
/** Zalet: stopnja 5 vsaj toliko sličic (1 s) → razbiješ ledeno steno. */
export const ZALET = { frames: 60 };
/** Liana: sidro top px nad tlemi, vrv len px; ujameš jo v skoku (konec vrvi ob telesu, ±catchX px);
 *  zamah traja swing sličic, kot zamaha raste s hitrostjo ob ujetju (minDeg … maxDeg), nato let iz faze `release` skoka. */
export const LIANA = { top: 84, len: 44, catchX: 10, swing: 30, minDeg: 25, maxDeg: 70, release: 10, hand: 20 };
/** Gejzir, ki dvigne: višji in daljši let (višina px, trajanje v sličicah); reach = najvišje (px nad tlemi), kjer te še dvigne. */
export const LIFT = { frames: 76, height: 72, reach: 20 };
/** 2. krog (in naprej): čas ovir teče hitreje (odstotki na krog, z zgornjo mejo), točke ×2. */
export const ROUND = { step: 20, cap: 140, points: 2 };

/** Mrazoklun (šef 2. sveta): leti pred Kremenom, spušča ledene kocke (senca), nato zapre pot z ledeno steno. */
export const MRAZ = {
  ahead: 130, fly: 200, cubeEvery: 46, wallWarn: 40, wallDist: 440,
  cube: { w: 10, h: 10, warn: 40, fall: 14, from: 110 },
  hits: 3, limit: 60 * 80,
};
/** Grabež v gnezdu (končni šef): hitrejši napadi z vabami, nato žar pade v prepad — ujemi ga v skoku. */
export const NEST = {
  ahead: 150, run: 150, eggEvery: 44, turn: 40, charge: 88, feintEvery: 2, feint: 30,
  w: 28, h: 20, hits: 3, egg: { w: 8, h: 10, fall: 20 },
  gapAt: 330, gap: 110, zar: { w: 10, h: 10, from: 120, low: 30, drop: 110, sink: 8, lost: 260 },
};

/** Grabež (šef). */
export const BOSS = {
  ahead: 150,        // koliko pikslov pred Kremenom teče
  run: 200,          // sličice teka pred obratom
  eggEvery: 56,
  turn: 44,          // opozorilo pred napadom (obrat)
  charge: 64,        // hitrost napada nazaj (podenote/sličico)
  w: 28, h: 20,      // hitbox med napadom (glava sklonjena)
  hits: 3,
  limit: 60 * 70,    // časovna omejitev (70 s), nato pobegne
  egg: { w: 8, h: 10, fall: 20 },
};

/** Dnevna proga: 6 kratkih odsekov po ~28 s. */
export const DAILY = { sections: 6, length: 4300, bossHits: 2 };

/** Ciljni čas odseka (s) za časovni bonus — v definicijah odsekov; privzeto iz dolžine. */
export const targetFor = len => Math.round(len / (GEARS[3] / SUB * FPS) * 1.08);
