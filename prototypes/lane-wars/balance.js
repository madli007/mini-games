// LANE WARS (prototip) — balance.js: vse številke pravil, enot, stolpov in sposobnosti.

export const TPS = 20;              // korakov na sekundo
export const G = 20;                // zlato in izkušnje hranimo v dvajsetinah (cela števila)
export const sec = (s) => Math.round(s * TPS);

export const RULES = {
  length: 10000, gap: 350, contact: 300, cap: 20, queue: 5,
  startGold: 150, income: 8,        // na sekundo
  killGold: 10,                     // % cene ubite enote
  baseHp: 500, evolveHp: 200,
  classMul: 150, eraBonus: 10,      // %
  xpTime: 2,                        // na sekundo
  xpKill: 40, xpLoss: 35,           // % cene enote
  xpBase: 50,                       // % škode bazi
  specialCd: sec(60),               // posebni napad je brezplačen, omejuje ga čas
  slotCost: [0, 100, 200],          // mesta za stolpe na bazi: prvo je odprto
  sell: 50,                         // % cene pri prodaji stolpa
  pressureAt: sec(300), pressureEvery: sec(30), pressureTower: 20, pressureBase: 60,
  end: sec(600),
};

export const BEATS = { pehota: 'oklep', oklep: 'strelec', strelec: 'pehota' };
export const BEATEN_BY = { oklep: 'pehota', strelec: 'oklep', pehota: 'strelec' };

// dmg = škoda na udarec, cd = korakov med udarci, speed = na korak
export const UNITS = {
  kijas:   { name: 'Kijaš', cls: 'pehota', era: 0, cost: 50, build: sec(2.5), hp: 86, dmg: 14, cd: 20, range: 300, speed: 57 },
  pracar:  { name: 'Pračar', cls: 'strelec', era: 0, cost: 60, build: sec(3), hp: 60, dmg: 21, cd: 30, range: 700, speed: 53 },
  zelvar:  { name: 'Želvar', cls: 'oklep', era: 0, cost: 100, build: sec(4), hp: 200, dmg: 17, cd: 25, range: 300, speed: 44 },
  mamut:   { name: 'Mamutji jezdec', cls: 'oklep', era: 0, elite: true, cost: 220, build: sec(8), hp: 420, dmg: 45, cd: 30, range: 350, speed: 48, traits: { zalet: 1500 } },
  mecevalec: { name: 'Mečevalec', cls: 'pehota', era: 1, cost: 65, build: sec(2.5), hp: 145, dmg: 24, cd: 20, range: 300, speed: 57 },
  lokostrelec: { name: 'Lokostrelec', cls: 'strelec', era: 1, cost: 80, build: sec(3), hp: 100, dmg: 35, cd: 30, range: 700, speed: 53 },
  scitonosa: { name: 'Ščitonoša', cls: 'oklep', era: 1, cost: 130, build: sec(4), hp: 337, dmg: 29, cd: 25, range: 300, speed: 44, traits: { scit: 50 } },
  vitez:   { name: 'Oklepni vitez', cls: 'oklep', era: 1, elite: true, cost: 285, build: sec(8), hp: 700, dmg: 76, cd: 30, range: 350, speed: 48, traits: { zalet: 1500 } },
};
// Tarča je vedno sprednja enota, zato ščit varuje soborce tik ob nosilcu, tudi pred njim.
export const SHIELD_REACH = 500;

export const TOWERS = {
  kamnomet: { name: 'Kamnomet', era: 0, cost: 80, dmg: 7, cd: 20, range: 3000 },
  strelnica: { name: 'Strelni stolp', era: 1, cost: 110, dmg: 11, cd: 20, range: 3000 },
};

export const SPECIALS = {
  creda: { name: 'Čreda', dmg: 40, speed: 125 },                       // vsako enoto zadene enkrat
  olje: { name: 'Vrelo olje', dmg: 22, every: 10, ticks: sec(4), reach: 3500 },
};

export const ERAS = [
  { name: 'Kamena doba', units: ['kijas', 'pracar', 'zelvar', 'mamut'], tower: 'kamnomet', special: 'creda', next: 1100 },
  { name: 'Srednji vek', units: ['mecevalec', 'lokostrelec', 'scitonosa', 'vitez'], tower: 'strelnica', special: 'olje', next: 0 },
];
