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
