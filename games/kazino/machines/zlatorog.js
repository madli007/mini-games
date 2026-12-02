/* =====================================================================
   AVTOMAT »Zlatorogov zaklad« — en vir resnice za JS in SQL.
   Po spremembi: node tools/kazino-sql.mjs --write, SQL poženi v Supabaseu,
   nato node tools/kazino-golden.mjs in node tests/kazino-sim.js.
   Trakovi osnovne igre so dolgi 30–35 in pošteni: vsaka ustavitev je enako verjetna.
   Plačila so v desetinah vložka (4 = 0,4 × vložek) po številu simbolov v vrsti.
   ===================================================================== */
export const CONFIG = {
  id: 'zlatorog',
  v: 2,                                   // povečaj ob vsaki spremembi številk
  cols: 5,
  rows: 3,
  bets: [10,20,50,100,200,500],
  // 9 = skrinja (bonus): samo na trakovih osnovne igre, koluti 1, 3 in 5
  symbols: ['planika','srce','potica','klobasa','kozolec','triglav','zlatnik','zlatorog','rog','skrinja'],
  wild: 7,
  scatter: 8,
  bonus: 9,
  lines: [
    [1,1,1,1,1],
    [0,0,0,0,0],
    [2,2,2,2,2],
    [0,1,2,1,0],
    [2,1,0,1,2],
    [0,0,1,0,0],
    [2,2,1,2,2],
    [1,0,0,0,1],
    [1,2,2,2,1],
    [1,0,1,0,1],
    [1,2,1,2,1],
    [0,1,0,1,0],
    [2,1,2,1,2],
    [0,1,1,1,0],
    [2,1,1,1,2],
    [1,1,0,1,1],
    [1,1,2,1,1],
    [0,0,1,2,2],
    [2,2,1,0,0],
    [0,2,0,2,0],
  ],
  pays: [
    [0,0,0,4,8,24],
    [0,0,0,4,8,24],
    [0,0,0,4,10,30],
    [0,0,0,4,10,30],
    [0,0,0,6,20,70],
    [0,0,0,8,30,120],
    [0,0,0,16,54,250],
    [],
    [],
    [],
  ],
  strips: {
    base: [
      [4,8,0,1,3,1,6,4,0,1,3,1,9,0,2,0,4,5,0,6,2,0,4,0,1,9,4,1,0,1,5,0,1,0,1],
      [3,7,6,2,3,2,3,5,2,3,3,1,4,0,2,6,8,3,2,5,2,1,2,3,5,3,2,3,3,2],
      [0,7,1,0,5,0,5,9,0,1,4,1,4,0,6,1,0,6,1,8,2,4,5,1,0,1,4,3,4,9,5,4,6,3,2],
      [0,7,5,3,4,2,3,4,2,6,0,1,2,5,2,1,8,0,1,0,3,6,3,2,3,1,2,4,6,1],
      [2,8,4,0,6,1,3,0,1,5,3,0,9,1,4,0,2,5,3,1,0,2,5,6,5,9,0,2,1,3,2,3,4,6,4],
    ],
    free: [
      [0,8,2,1,3,2,3,6,0,5,6,1,2,0,4,3,0,4,2,0,5,1,0,2,1,0,4,6,1,3,2,1,0,6,0,1,4,0,1,0,5,2,1,3,5,2,0,4,1,2,5,4,1,3,0,3,1,4,3,4,2,0,3,2,3,1],
      [3,7,1,0,3,1,2,3,5,0,6,4,3,0,4,3,4,3,2,0,4,1,2,1,4,3,2,0,3,4,1,5,2,3,2,4,2,5,4,5,6,2,6,4,0,2,3,0,2,4,2,5,2,0,1,4,0,1,8,2,0,5,2,1,2,0,2,6,5,6,0,2,0,6,5,1,4,0,3,5,0,1,3,4,1,3,0,5,6,5,4,0,3,1,3,2,0,1,3,1,4,1,5,6,3,4,1,0,1,4,1,2,1],
      [5,7,1,4,3,0,1,2,0,1,4,2,3,0,3,2,4,5,0,3,2,0,1,4,2,6,1,2,4,1,0,1,4,1,2,5,1,0,3,4,0,3,5,4,5,2,1,4,0,3,4,1,4,5,2,3,0,1,5,4,1,5,4,1,2,6,0,4,2,3,4,2,0,2,1,4,0,4,5,1,0,5,0,2,6,0,8,2,0,3,0,2,3,4,1,0,4,6,2,6,0,5,2,4,6,4,0,1,0,3,1,3,5,3,5,2,6,3,5,0,3,0,2,0,1,3,0,1,2,3,6,3,5,6,1,3,2,3,2,6,4,1,2,4,3,1,2,6,0,3,0,1,5,6,2,1,3,2,3,1,0,1,3,2,1,2,3,1,2,0],
      [0,7,2,5,2,0,1,0,1,4,2,1,3,0,4,0,5,1,3,2,3,1,3,2,5,2,6,2,1,4,1,2,3,1,4,2,3,4,6,4,1,5,3,6,1,0,1,2,0,3,2,0,5,2,4,0,1,2,8,1,2,0,3,2,0,4,1,6,0,1,2,5,3,4,3,5,3,6,4,0,3,6,3,4,1,0,5,0,4,0,2,4,3,0,5,1,6,4,0,1,6,4,5,4,5,2,3,5,3,2,0,1,4],
      [4,8,0,1,4,5,1,0,1,0,1,0,3,0,1,2,3,4,2,0,3,4,0,3,4,5,2,6,2,1,0,3,0,2,0,5,0,3,1,6,1,5,1,5,2,0,2,4,1,6,2,3,1,3,2,4,0,1,4,1,3,6,2,0,2,3],
    ],
  },
  features: [
    { type: 'freeSpins', min: 3, awards: [0, 0, 0, 10, 15, 20], pays: [0, 0, 0, 20, 100, 500], retrigger: 5, step: 1, maxMult: 10, maxWin: 50000 },
    { type: 'stickyWilds' },
    { type: 'expandingWild', reels: [1, 2, 3] },
    // kamni v desetinah vložka; 0 = dodatna izbira
    { type: 'pickBonus', reels: [0, 2, 4], picks: 3, stones: [5, 5, 5, 5, 5, 5, 10, 10, 15, 15, 100, 0] },
    // rate = odstotek vložka v bazen; perChip = možnost na žeton vložka v 2^-32 (429 → 1 na 200.000 pri vložku 50)
    { type: 'jackpot', rate: 1, start: 10000, perChip: 429 },
  ],
};

/** Prikaz (ne vpliva na izid). theme = render/themes.js */
export const META = {
  id: 'zlatorog',
  name: 'Zlatorogov zaklad',
  icon: '🐐',
  desc: 'Zlatorog skoči čez cel kolut, zlati rog odpre brezplačne vrtljaje z množiteljem do ×10, tri skrinje odprejo bonus.',
  theme: 'zlatorog',
  names: ['Planika', 'Lectovo srce', 'Potica', 'Kranjska klobasa', 'Kozolec', 'Triglav', 'Zlatnik', 'Zlatorog', 'Zlati rog', 'Skrinja'],
};
