// LANE WARS (prototip) — balance.js: vse številke pravil, enot, stolpov in sposobnosti.

export const TPS = 20;              // korakov na sekundo
export const G = 20;                // zlato in izkušnje hranimo v dvajsetinah (cela števila)
export const sec = (s) => Math.round(s * TPS);

export const RULES = {
  length: 10000, rows: 3, gap: 350, rally: 3000, cap: 20, queue: 5,
  startGold: 150, income: 8,        // na sekundo
  killGold: 25,                     // % cene ubite enote
  baseHp: 1000, evolveHp: 200,
  classMul: 150, eraBonus: 10,      // %
  xpTime: 2,                        // na sekundo
  xpKill: 40, xpLoss: 35,           // % cene enote
  xpBase: 50,                       // % škode bazi
  stanceCd: sec(3), specialCd: sec(30),
  slots: 2,
  pressureAt: sec(300), pressureEvery: sec(30), pressureTower: 20, pressureBase: 60,
  end: sec(600),
};

export const BEATS = { pehota: 'oklep', oklep: 'strelec', strelec: 'pehota' };
export const BEATEN_BY = { oklep: 'pehota', strelec: 'oklep', pehota: 'strelec' };

// dmg = škoda na udarec, cd = korakov med udarci, speed = na korak
export const UNITS = {
  kijas:   { name: 'Kijaš', cls: 'pehota', era: 0, cost: 50, build: sec(2.5), hp: 90, dmg: 14, cd: 20, range: 300, speed: 38 },
  pracar:  { name: 'Pračar', cls: 'strelec', era: 0, cost: 60, build: sec(3), hp: 60, dmg: 15, cd: 30, range: 1000, speed: 35 },
  zelvar:  { name: 'Želvar', cls: 'oklep', era: 0, cost: 100, build: sec(4), hp: 200, dmg: 17, cd: 25, range: 300, speed: 29 },
  mamut:   { name: 'Mamutji jezdec', cls: 'oklep', era: 0, elite: true, cost: 220, build: sec(8), hp: 420, dmg: 45, cd: 30, range: 350, speed: 32, traits: { zalet: 1500 } },
  mecevalec: { name: 'Mečevalec', cls: 'pehota', era: 1, cost: 65, build: sec(2.5), hp: 153, dmg: 24, cd: 20, range: 300, speed: 38 },
  lokostrelec: { name: 'Lokostrelec', cls: 'strelec', era: 1, cost: 80, build: sec(3), hp: 100, dmg: 25, cd: 30, range: 1000, speed: 35 },
  scitonosa: { name: 'Ščitonoša', cls: 'oklep', era: 1, cost: 130, build: sec(4), hp: 337, dmg: 29, cd: 25, range: 300, speed: 29, traits: { scit: 50 } },
  vitez:   { name: 'Oklepni vitez', cls: 'oklep', era: 1, elite: true, cost: 285, build: sec(8), hp: 700, dmg: 76, cd: 30, range: 350, speed: 32, traits: { zalet: 1500 } },
};
// Tarča je vedno sprednja enota, zato ščit »za sabo« nikoli ne bi deloval: varuje soborce ob nosilcu, v vseh vrstah.
export const SHIELD_REACH = 500;

export const TOWERS = {
  kamnomet: { name: 'Kamnomet', era: 0, cost: 80, dmg: 5, cd: 20, range: 3000 },
  strelnica: { name: 'Strelni stolp', era: 1, cost: 110, dmg: 8, cd: 20, range: 3000 },
};

export const SPECIALS = {
  creda: { name: 'Čreda', dmg: 40, speed: 125 },                       // vsako enoto zadene enkrat
  olje: { name: 'Vrelo olje', dmg: 22, every: 10, ticks: sec(4), reach: 3500 },
};

export const ERAS = [
  { name: 'Kamena doba', units: ['kijas', 'pracar', 'zelvar', 'mamut'], tower: 'kamnomet', special: 'creda', specialXp: 320, next: 800 },
  { name: 'Srednji vek', units: ['mecevalec', 'lokostrelec', 'scitonosa', 'vitez'], tower: 'strelnica', special: 'olje', specialXp: 450, next: 0 },
];
