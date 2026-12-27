// LANE WARS — balance.js: vse številke pravil, enot, stolpov, posebnih napadov in dob ter lastnosti enot (traits).

export const TPS = 20;              // korakov na sekundo
export const G = 20;                // zlato in izkušnje hranimo v dvajsetinah (cela števila)
export const sec = (s) => Math.round(s * TPS);

export const RULES = {
  length: 10000, gap: 350, contact: 300, cap: 20, queue: 5,
  startGold: 150, income: [8, 9, 10, 12, 14],   // na sekundo, po dobi: dražje enote bi sicer izpraznile stezo
  killGold: 10,                     // % cene ubite enote
  baseHp: 500,
  evolveHp: [200, 300, 400, 500],   // dodatek bazi ob 2., 3., 4. in 5. dobi
  classMul: 150, eraBonus: 10,      // %
  xpTime: [2, 10, 13, 16, 0],         // na sekundo, po dobi: poznejše dobe pridejo hitreje
  xpKill: 40, xpLoss: 35,           // % cene enote
  xpBase: 50,                       // % škode bazi
  specialCd: sec(60),               // posebni napad je brezplačen, omejuje ga čas
  slotCost: [0, 100, 200],          // mesta za stolpe na bazi: prvo je odprto
  sell: 50,                         // % cene pri prodaji stolpa
  shieldReach: 500,                 // Ščit varuje soborce tik ob nosilcu, tudi pred njim (tarča je vedno sprednja enota)
  splash: 50,                       // Eksplozija: % škode sosedom tarče
  fieldWait: sec(3), fieldFill: 20, // Polje: po 3 s brez zadetka se v 20 korakih obnovi
  repairEvery: sec(1), pierceReach: 800, netSpeed: 50, netRest: 3,   // Popravilo na 1 s · Prebod do tako oddaljenega soborca · Mreža: % hitrosti hoje in vsak tretji korak brez priprave na udarec
  pressureAt: sec(300), pressureEvery: sec(30), pressureTower: 20, pressureBase: 60,
  end: sec(600),
  flagTouch: 200, flagNear: 700,    // zastava: kako blizu mora priti enota in v katerem polmeru jo nasprotnik še brani
  smithGain: 8, smithCost: [100, 150, 210],    // Kovačnica: % HP in škode razreda na stopnjo, velja tudi v poznejših dobah
  mineGain: 1, mineCost: [120, 120, 120],     // Rudnik: zlata na sekundo na stopnjo; povrne se v 120 s (pri 90 in 100 je bil na Težki najprej poln rudnik preveč ugoden, faza 06)
  mineUntil: sec(300),                        // ob zaostritvi se izčrpa; naložbe, ki se do takrat ne bi povrnila, ni več mogoče kupiti
};

export const BEATS = { pehota: 'oklep', oklep: 'strelec', strelec: 'pehota' };
export const BEATEN_BY = { oklep: 'pehota', strelec: 'oklep', pehota: 'strelec' };

/* Lastnosti (traits): zalet = dolžina teka za dvojni prvi udarec · scit = % strela na soborca, ki ga prevzame nosilec ·
   eksplozija = polmer škode okoli tarče · kritje = % manj škode od strelcev, ko enota stoji · polje = obnovljiv ščit (HP) ·
   ostro = meri najprej na strelce v dosegu · odboj = % škode, ki jo vrne napadalcu od blizu · popravilo = HP na sekundo soborcem ob sebi (velja najmočnejše) ·
   mreza = koliko korakov je zadeti počasnejši · prebod = % škode naslednjemu v koloni · plen = dodatni % cene ubite enote · bes = % več škode pod polovico HP. */
export const TRAITS = { zalet: 'zalet', scit: 'ščit', eksplozija: 'eksplozija', kritje: 'kritje', polje: 'polje', ostro: 'ostro oko',
  odboj: 'odboj', popravilo: 'popravilo', mreza: 'mreža', prebod: 'prebod', plen: 'plen', bes: 'bes' };

// dmg = škoda na udarec, cd = korakov med udarci, speed = na korak
const P = { cls: 'pehota', build: sec(3), cd: 20, range: 300, speed: 57 };
const S = { cls: 'strelec', build: sec(3), cd: 30, range: 700, speed: 53 };
const O = { cls: 'oklep', build: sec(4), cd: 25, range: 300, speed: 44 };
const X = { cls: 'oklep', elite: true, build: sec(5), cd: 30, range: 350, speed: 48 };
export const UNITS = {
  kijas: { name: 'Kijaš', era: 0, ...P, cost: 50, hp: 82, dmg: 14 },
  pracar: { name: 'Pračar', era: 0, ...S, cost: 60, hp: 66, dmg: 22 },
  zelvar: { name: 'Želvar', era: 0, ...O, cost: 105, hp: 200, dmg: 17 },
  mamut: { name: 'Mamutji jezdec', era: 0, ...X, cost: 210, hp: 254, dmg: 27, traits: { zalet: 1500 } },
  mecevalec: { name: 'Mečevalec', era: 1, ...P, cost: 65, hp: 138, dmg: 24 },
  lokostrelec: { name: 'Lokostrelec', era: 1, ...S, cost: 80, hp: 110, dmg: 36 },
  scitonosa: { name: 'Ščitonoša', era: 1, ...O, cost: 135, hp: 337, dmg: 29, traits: { scit: 50 } },
  vitez: { name: 'Oklepni vitez', era: 1, ...X, cost: 220, hp: 423, dmg: 46, traits: { zalet: 1500 } },
  sabljac: { name: 'Sabljač', era: 2, ...P, cost: 80, hp: 219, dmg: 38 },
  musketir: { name: 'Mušketir', era: 2, ...S, cost: 100, hp: 177, dmg: 58 },
  grenadir: { name: 'Grenadir', era: 2, ...O, cost: 170, hp: 485, dmg: 30, traits: { eksplozija: 800 } },
  top: { name: 'Poljski top', era: 2, ...X, cls: 'strelec', cost: 265, hp: 483, dmg: 79, cd: 40, range: 1000, speed: 44, traits: { eksplozija: 800 } },
  pesak: { name: 'Pešak', era: 3, ...P, cost: 95, hp: 332, dmg: 58, traits: { kritje: 25 } },
  ostrostrelec: { name: 'Ostrostrelec', era: 3, ...S, cost: 120, hp: 270, dmg: 88, range: 1050, traits: { ostro: 1 } },
  vozilo: { name: 'Oklepno vozilo', era: 3, ...O, cost: 200, hp: 800, dmg: 70, traits: { kritje: 25 } },
  tank: { name: 'Tank', era: 3, ...X, cost: 300, hp: 997, dmg: 100, traits: { eksplozija: 800 } },
  droid: { name: 'Droid', era: 4, ...P, cost: 110, hp: 494, dmg: 92 },
  laser: { name: 'Laserski strelec', era: 4, ...S, cost: 125, hp: 403, dmg: 132 },
  plazma: { name: 'Plazma ščitnik', era: 4, ...O, cost: 230, hp: 950, dmg: 104, traits: { polje: 300 } },
  mech: { name: 'Mech', era: 4, ...X, cost: 340, hp: 1208, dmg: 166, traits: { polje: 360 } },

  // ---- enote ljudstev (factions.js): faction = kdo jo ima, for = enota, ki jo zamenja (isti razred in vloga, ena posebnost) ----
  jezar: { name: 'Ježar', faction: 'gorjani', for: 'zelvar', era: 0, ...O, cost: 105, hp: 190, dmg: 14, traits: { odboj: 30 } },
  oven: { name: 'Oklepni oven', faction: 'gorjani', for: 'vitez', era: 1, ...X, cost: 220, hp: 470, dmg: 48, traits: { odboj: 30 } },
  rudar: { name: 'Rudar', faction: 'gorjani', for: 'grenadir', era: 2, ...O, cost: 170, hp: 455, dmg: 42, traits: { popravilo: 14 } },
  plug: { name: 'Snežni plug', faction: 'gorjani', for: 'vozilo', era: 3, ...O, cost: 200, hp: 800, dmg: 68, traits: { odboj: 30 } },
  golem: { name: 'Kristalni golem', faction: 'gorjani', for: 'plazma', era: 4, ...O, cost: 230, hp: 1230, dmg: 112, traits: { popravilo: 40 } },
  ribic: { name: 'Ribič', faction: 'brodarji', for: 'pracar', era: 0, ...S, cost: 60, hp: 66, dmg: 20, range: 670, traits: { mreza: 20 } },
  harpunar: { name: 'Harpunar', faction: 'brodarji', for: 'lokostrelec', era: 1, ...S, cost: 80, hp: 110, dmg: 30, traits: { prebod: 40 } },
  ladijski: { name: 'Ladijski top', faction: 'brodarji', for: 'top', era: 2, ...X, cls: 'strelec', cost: 265, hp: 483, dmg: 88, cd: 40, range: 1000, speed: 44, traits: { prebod: 60 } },
  potapljac: { name: 'Potapljač', faction: 'brodarji', for: 'ostrostrelec', era: 3, ...S, cost: 120, hp: 270, dmg: 85, range: 1050, traits: { mreza: 40 } },
  ionar: { name: 'Ionski harpunar', faction: 'brodarji', for: 'laser', era: 4, ...S, cost: 125, hp: 403, dmg: 117, traits: { prebod: 50 } },
  lovec: { name: 'Volčji lovec', faction: 'stepnjaki', for: 'kijas', era: 0, ...P, cost: 50, hp: 82, dmg: 14, traits: { plen: 10 } },
  stepar: { name: 'Stepski jezdec', faction: 'stepnjaki', for: 'vitez', era: 1, ...X, cost: 220, hp: 423, dmg: 47, traits: { bes: 50 } },
  konjenik: { name: 'Konjenik', faction: 'stepnjaki', for: 'sabljac', era: 2, ...P, cost: 80, hp: 210, dmg: 36, traits: { bes: 40 } },
  motorist: { name: 'Motorist', faction: 'stepnjaki', for: 'pesak', era: 3, ...P, cost: 95, hp: 335, dmg: 57, traits: { plen: 10 } },
  kiborg: { name: 'Kiborg jurišnik', faction: 'stepnjaki', for: 'droid', era: 4, ...P, cost: 110, hp: 465, dmg: 82, traits: { bes: 40 } },
};

// Prvi stolp dobe je hiter in šibek, drugi počasen z območjem (area = polmer).
export const TOWERS = {
  kamnomet: { name: 'Kamnomet', era: 0, cost: 80, dmg: 7, cd: 20, range: 3000 },
  skalomet: { name: 'Skalomet', era: 0, cost: 110, dmg: 19, cd: 60, range: 3000, area: 800 },
  strelnica: { name: 'Strelni stolp', era: 1, cost: 110, dmg: 11, cd: 20, range: 3000 },
  katapult: { name: 'Katapult', era: 1, cost: 150, dmg: 31, cd: 60, range: 3000, area: 800 },
  musketni: { name: 'Mušketni stolp', era: 2, cost: 140, dmg: 23, cd: 20, range: 3000 },
  moznar: { name: 'Možnar', era: 2, cost: 190, dmg: 64, cd: 60, range: 3000, area: 800 },
  strojnica: { name: 'Strojnica', era: 3, cost: 170, dmg: 18, cd: 10, range: 3000 },
  havbica: { name: 'Havbica', era: 3, cost: 230, dmg: 100, cd: 60, range: 3000, area: 800 },
  laserski: { name: 'Laserski stolp', era: 4, cost: 200, dmg: 28, cd: 10, range: 3000 },
  ionski: { name: 'Ionski top', era: 4, cost: 270, dmg: 155, cd: 60, range: 3000, area: 800 },
};

/* kind: val = gre čez stezo in vsako enoto zadene enkrat · cona = pred lastno bazo · salva = udarci na čelo nasprotnika ·
   dim = obstreljevano območje, v katerem strelci ne streljajo · zarek = počasen val, ki žge, dokler je enota pod njim. */
export const SPECIALS = {
  creda: { name: 'Čreda', kind: 'val', dmg: 40, speed: 125 },
  olje: { name: 'Vrelo olje', kind: 'cona', dmg: 22, every: 10, ticks: sec(4), reach: 3500 },
  salva: { name: 'Topovska salva', kind: 'salva', dmg: 80, every: 15, ticks: 45, r: 800 },
  topnistvo: { name: 'Topniški napad', kind: 'dim', dmg: 32, every: 10, ticks: sec(4), r: 1400 },
  zarek: { name: 'Orbitalni žarek', kind: 'zarek', dmg: 55, every: 4, speed: 60, r: 450 },
};

export const ERAS = [
  { name: 'Kamena doba', units: ['kijas', 'pracar', 'zelvar', 'mamut'], towers: ['kamnomet', 'skalomet'], special: 'creda', next: 1100 },
  { name: 'Srednji vek', units: ['mecevalec', 'lokostrelec', 'scitonosa', 'vitez'], towers: ['strelnica', 'katapult'], special: 'olje', next: 1100 },
  { name: 'Doba smodnika', units: ['sabljac', 'musketir', 'grenadir', 'top'], towers: ['musketni', 'moznar'], special: 'salva', next: 1100 },
  { name: 'Moderna doba', units: ['pesak', 'ostrostrelec', 'vozilo', 'tank'], towers: ['strojnica', 'havbica'], special: 'topnistvo', next: 1200 },
  { name: 'Vesoljska doba', units: ['droid', 'laser', 'plazma', 'mech'], towers: ['laserski', 'ionski'], special: 'zarek', next: 0 },
];
