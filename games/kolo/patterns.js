/* =====================================================================
   KAMNITO KOLO — knjižnica vzorcev: kratki, ročno narejeni nizi ovir.
   Uporabljajo jih ročni odseki (sections/*.js) in generator dnevne proge (daily.js).
   Format vzorca (koordinate relativno na začetek vzorca, piksli):
     { id, theme: ['gozd', …], difficulty: 1–3, minSpeed, entry: [min, max], exit: [min, max], length,
       ground: [{ x, w, t: 'gap'|'water'|'lava'|'slope', dy }], obstacles: [{ type, x, ...param }] }
   entry = stopnje hitrosti, s katerimi je vzorec izvedljiv ob vstopu; exit = stopnje ob izstopu.
   minSpeed = najnižja stopnja, ki jo vzorec zahteva (za README in poštenost); daily.js in track.js
   iz intervalov izračunata »vmesno ravnino« med vzorcema.
   Dolžine skoka (px): stopnja 1 → 55, 2 → 77, 3 → 99, 4 → 121, 5 → 143 (balance.js).
   ===================================================================== */

const P = (id, theme, difficulty, entry, exit, length, ground, obstacles, extra = {}) =>
  ({ id, theme, difficulty, minSpeed: entry[0], entry, exit, length, ground, obstacles, ...extra });
const ALL = [1, 5];
/** Vzorci s časovanjem (želve, hlodi): daljša ravnina pred njimi, da lahko hitrost prilagodiš ritmu. */
const TIMED = { pre: 200 };

export const PATTERNS = Object.fromEntries([
  /* ---------------------------------------------------------- gozd */
  P('kamen', ['gozd', 'reka', 'pecine', 'pobocje', 'snezna', 'jezero', 'sveca', 'mamut', 'plaz', 'prelaz', 'mocvirje', 'bronto', 'liane', 'para', 'ptero', 'vrh'], 1, ALL, ALL, 110, [], [{ type: 'kamen', x: 60, size: 's' }]),
  P('kamna', ['gozd', 'pecine', 'pobocje', 'snezna', 'mamut', 'prelaz', 'mocvirje', 'bronto', 'ptero', 'vrh'], 1, ALL, ALL, 250, [], [{ type: 'kamen', x: 50, size: 's' }, { type: 'kamen', x: 200, size: 's' }]),
  P('skala', ['gozd', 'pecine', 'pobocje', 'snezna', 'prelaz', 'vrh'], 2, [3, 5], [3, 5], 130, [], [{ type: 'kamen', x: 70, size: 'l' }]),
  P('deblo', ['gozd', 'reka', 'mocvirje', 'liane'], 1, ALL, ALL, 120, [], [{ type: 'deblo', x: 60 }]),
  P('debli', ['gozd'], 2, [2, 4], [2, 4], 230, [], [{ type: 'deblo', x: 50 }, { type: 'deblo', x: 165 }]),
  P('veja', ['gozd', 'reka', 'liane', 'mocvirje'], 1, ALL, ALL, 130, [], [{ type: 'veja', x: 70 }]),
  P('veje', ['gozd'], 2, ALL, ALL, 230, [], [{ type: 'veja', x: 60 }, { type: 'veja', x: 170 }]),
  P('luknja-ozka', ['gozd', 'pecine', 'jama', 'pobocje', 'snezna', 'sveca', 'plaz', 'liane', 'para', 'vrh'], 1, ALL, ALL, 130, [{ x: 50, w: 36, t: 'gap' }], []),
  P('luknja', ['gozd', 'pecine', 'pobocje', 'plaz', 'prelaz', 'liane', 'ptero', 'vrh'], 2, [2, 5], [2, 5], 160, [{ x: 50, w: 62, t: 'gap' }], []),
  P('luknja-siroka', ['gozd', 'pecine', 'ptero'], 3, [4, 5], [4, 5], 200, [{ x: 60, w: 100, t: 'gap' }], []),
  P('sadez', ['gozd', 'reka', 'pobocje', 'snezna', 'mocvirje', 'liane'], 1, ALL, ALL, 140, [], [{ type: 'kamen', x: 70, size: 's' }, { type: 'sadez', x: 70, y: 30 }]),
  P('kamen-luknja', ['gozd', 'pobocje'], 2, ALL, ALL, 240, [{ x: 150, w: 44, t: 'gap' }], [{ type: 'kamen', x: 40, size: 's' }]),
  P('veja-kamen', ['gozd'], 2, ALL, ALL, 230, [], [{ type: 'veja', x: 50 }, { type: 'kamen', x: 175, size: 's' }]),
  P('sadez-luknja', ['gozd', 'pecine'], 2, [3, 5], [3, 5], 200, [{ x: 60, w: 50, t: 'gap' }], [{ type: 'sadez', x: 81, y: 32 }]),

  /* ---------------------------------------------------------- reka */
  P('potok', ['reka', 'jezero', 'mocvirje'], 1, ALL, ALL, 130, [{ x: 50, w: 40, t: 'water' }], []),
  P('zelva', ['reka'], 1, [1, 4], ALL, 240, [{ x: 40, w: 150, t: 'water' }], [{ type: 'zelva', x: 99, period: 240, off: 0 }], TIMED),
  P('zelve-3', ['reka'], 2, [2, 4], ALL, 410, [{ x: 40, w: 330, t: 'water' }], [
    { type: 'zelva', x: 92, period: 260, off: 0 }, { type: 'zelva', x: 191, period: 260, off: 216 }, { type: 'zelva', x: 290, period: 260, off: 172 },
  ], TIMED),
  P('zelve-5', ['reka'], 3, [2, 4], ALL, 610, [{ x: 40, w: 530, t: 'water' }], [
    { type: 'zelva', x: 92, period: 240, off: 0 }, { type: 'zelva', x: 191, period: 240, off: 196 }, { type: 'zelva', x: 290, period: 240, off: 152 },
    { type: 'zelva', x: 389, period: 240, off: 108 }, { type: 'zelva', x: 488, period: 240, off: 64 },
    { type: 'sadez', x: 335, y: 34 },
  ], TIMED),
  P('hlodi', ['reka'], 2, [1, 4], ALL, 340, [{ x: 40, w: 260, t: 'water' }], [
    { type: 'hlod', x: 40, span: 260, len: 64, flow: 32, off: 0 }, { type: 'hlod', x: 40, span: 260, len: 64, flow: 32, off: 108 },
    { type: 'hlod', x: 40, span: 260, len: 64, flow: 32, off: 216 },
  ], TIMED),
  P('zelva-kamen', ['reka'], 2, [1, 4], ALL, 330, [{ x: 40, w: 150, t: 'water' }], [{ type: 'zelva', x: 99, period: 200, off: 100 }, { type: 'kamen', x: 270, size: 's' }], TIMED),

  /* ---------------------------------------------------------- pečine */
  P('pada', ['pecine', 'prelaz'], 1, ALL, ALL, 170, [], [{ type: 'pada', x: 80, period: 96, off: 0 }]),
  P('pada-2', ['pecine'], 2, ALL, ALL, 240, [], [{ type: 'pada', x: 60, period: 96, off: 0 }, { type: 'pada', x: 160, period: 96, off: 48 }]),
  P('prepad', ['pecine'], 3, [4, 5], [4, 5], 200, [{ x: 50, w: 96, t: 'gap' }], []),
  P('prepad-ozek', ['pecine', 'pobocje'], 2, [2, 5], [2, 5], 180, [{ x: 50, w: 68, t: 'gap' }], []),
  P('pada-luknja', ['pecine'], 2, [2, 5], [2, 5], 250, [{ x: 160, w: 48, t: 'gap' }], [{ type: 'pada', x: 60, period: 110, off: 30 }]),

  /* ---------------------------------------------------------- jama */
  P('strop', ['jama', 'sveca'], 1, ALL, ALL, 300, [], [{ type: 'strop', x: 40, w: 220 }], { duck: true }),
  P('strop-kamen', ['jama'], 2, ALL, ALL, 330, [], [{ type: 'strop', x: 40, w: 150 }, { type: 'kamen', x: 270, size: 's' }], { duck: true }),
  P('netopirji', ['jama'], 2, ALL, ALL, 240, [], [{ type: 'netopirji', x: 200, n: 3, gap: 40 }]),
  P('kapnik', ['jama', 'sveca'], 2, ALL, ALL, 170, [], [{ type: 'kapnik', x: 110 }]),
  P('kapniki', ['jama'], 3, ALL, ALL, 280, [], [{ type: 'kapnik', x: 90 }, { type: 'kapnik', x: 210 }]),
  P('jama-luknja', ['jama'], 1, ALL, ALL, 140, [{ x: 50, w: 40, t: 'gap' }], []),
  P('police', ['jama'], 2, ALL, ALL, 240, [], [{ type: 'veja', x: 60 }, { type: 'veja', x: 170 }]),

  /* ---------------------------------------------------------- pobočje */
  P('klanec-gor', ['pobocje'], 1, ALL, ALL, 240, [{ x: 20, w: 200, t: 'slope', dy: 32 }], []),
  P('klanec-dol', ['pobocje'], 1, ALL, ALL, 240, [{ x: 20, w: 200, t: 'slope', dy: -40 }], []),
  P('grbina', ['pobocje'], 2, ALL, ALL, 260, [{ x: 20, w: 100, t: 'slope', dy: 22 }, { x: 140, w: 100, t: 'slope', dy: -22 }], [{ type: 'kamen', x: 124, size: 's' }]),
  P('dol-jarek', ['pobocje'], 3, [3, 5], [3, 5], 380, [{ x: 20, w: 220, t: 'slope', dy: -44 }, { x: 290, w: 90, t: 'gap' }], []),
  P('valec', ['pobocje'], 3, [3, 5], [3, 5], 1300, [
    { x: 120, w: 260, t: 'slope', dy: -40 }, { x: 640, w: 200, t: 'slope', dy: 24 }, { x: 980, w: 56, t: 'gap' },
  ], [{ type: 'valec', x: 0, end: 1260 }, { type: 'kamen', x: 480, size: 's' }, { type: 'kamen', x: 1160, size: 's' }], { noCp: true }),
  P('valec-kratek', ['pobocje'], 2, [3, 5], [3, 5], 900, [
    { x: 100, w: 240, t: 'slope', dy: -36 }, { x: 560, w: 50, t: 'gap' },
  ], [{ type: 'valec', x: 0, end: 860 }, { type: 'kamen', x: 420, size: 's' }], { noCp: true }),

  /* ---------------------------------------------------------- vulkan */
  P('lava', ['vulkan'], 1, ALL, ALL, 150, [{ x: 50, w: 46, t: 'lava' }], []),
  P('lava-siroka', ['vulkan'], 3, [4, 5], [4, 5], 210, [{ x: 50, w: 98, t: 'lava' }], []),
  P('gejzir', ['vulkan', 'para'], 2, ALL, ALL, 170, [], [{ type: 'gejzir', x: 80, period: 150, off: 0 }]),
  P('gejzirja', ['vulkan'], 3, ALL, ALL, 280, [], [{ type: 'gejzir', x: 70, period: 150, off: 0 }, { type: 'gejzir', x: 190, period: 150, off: 75 }]),
  P('mostovi', ['vulkan'], 2, [2, 5], [2, 5], 300, [{ x: 40, w: 56, t: 'lava' }, { x: 176, w: 56, t: 'lava' }], []),
  P('lava-kamen', ['vulkan'], 2, ALL, ALL, 230, [{ x: 140, w: 50, t: 'lava' }], [{ type: 'kamen', x: 40, size: 's' }]),
  P('vulkan-skala', ['vulkan'], 2, [3, 5], [3, 5], 140, [], [{ type: 'kamen', x: 70, size: 'l' }]),

  /* ==========================================================  2. del — 2. svet: Ledena doba */
  /* ---------------------------------------------------------- snežna ravnica */
  P('zamet', ['snezna', 'mamut', 'plaz'], 1, ALL, ALL, 220, [{ x: 30, w: 170, t: 'snow' }], [], { mech: 'zamet' }),
  P('zamet-kamen', ['snezna'], 2, ALL, ALL, 260, [{ x: 20, w: 140, t: 'snow' }], [{ type: 'kamen', x: 200, size: 's' }], { mech: 'zamet' }),
  P('kepa', ['snezna', 'mamut'], 2, ALL, ALL, 540, [], [{ type: 'kepa', x: 200 }], { mech: 'kepa', noCp: true }),
  P('kepi', ['snezna'], 3, ALL, ALL, 820, [], [{ type: 'kepa', x: 200 }, { type: 'kepa', x: 470 }], { mech: 'kepa', noCp: true }),
  P('zamet-luknja', ['snezna'], 2, [2, 5], [2, 5], 300, [{ x: 20, w: 130, t: 'snow' }, { x: 200, w: 56, t: 'gap' }], [], { mech: 'zamet' }),
  /* ---------------------------------------------------------- zamrznjeno jezero */
  P('led', ['jezero', 'sveca', 'prelaz'], 1, ALL, ALL, 280, [{ x: 20, w: 240, t: 'ice' }], [], { mech: 'led' }),
  P('led-kamen', ['jezero', 'prelaz'], 2, ALL, ALL, 300, [{ x: 20, w: 270, t: 'ice' }], [{ type: 'kamen', x: 200, size: 's' }], { mech: 'led' }),
  P('razpoka', ['jezero'], 2, ALL, ALL, 220, [{ x: 20, w: 60, t: 'ice' }, { x: 80, w: 48, t: 'water' }, { x: 128, w: 70, t: 'ice' }],
    [{ type: 'razpoka', x: 80, w: 48 }], { mech: 'razpoka' }),
  P('razpoke', ['jezero'], 3, ALL, ALL, 400, [{ x: 20, w: 60, t: 'ice' }, { x: 80, w: 48, t: 'water' }, { x: 128, w: 110, t: 'ice' },
    { x: 238, w: 48, t: 'water' }, { x: 286, w: 90, t: 'ice' }], [{ type: 'razpoka', x: 80, w: 48 }, { type: 'razpoka', x: 238, w: 48 }], { mech: 'razpoka' }),
  P('led-luknja', ['jezero'], 2, [2, 5], [2, 5], 300, [{ x: 20, w: 140, t: 'ice' }, { x: 160, w: 60, t: 'water' }, { x: 220, w: 60, t: 'ice' }], [], { mech: 'led' }),
  /* ---------------------------------------------------------- ledene sveče */
  P('ledeni-strop', ['sveca'], 1, ALL, ALL, 320, [{ x: 20, w: 280, t: 'ice' }], [{ type: 'strop', x: 60, w: 200 }], { duck: true, mech: 'led' }),
  P('kapniki-za', ['sveca'], 1, ALL, ALL, 300, [], [{ type: 'kapnik', x: 70, dist: 16 }, { type: 'kapnik', x: 150, dist: 16 }, { type: 'kapnik', x: 230, dist: 16 }]),
  P('drsa-luknja', ['sveca'], 2, [2, 5], [2, 5], 320, [{ x: 20, w: 180, t: 'ice' }, { x: 200, w: 56, t: 'gap' }], [], { mech: 'led' }),
  P('sveca-strop-kapnik', ['sveca'], 2, ALL, ALL, 360, [], [{ type: 'strop', x: 40, w: 140 }, { type: 'kapnik', x: 290 }], { duck: true }),
  /* ---------------------------------------------------------- mamutova pot */
  P('mamut', ['mamut'], 2, ALL, ALL, 260, [], [{ type: 'mamut', x: 110, period: 260, off: 0 }], { mech: 'mamut', pre: 200 }),
  P('creda', ['mamut'], 3, ALL, ALL, 440, [], [
    { type: 'mamut', x: 90, period: 300, off: 0 }, { type: 'mamut', x: 190, period: 300, off: 60 }, { type: 'mamut', x: 290, period: 300, off: 120 },
  ], { mech: 'mamut', pre: 200 }),
  P('mamut-kepa', ['mamut'], 3, ALL, ALL, 640, [], [{ type: 'mamut', x: 110, period: 260, off: 130 }, { type: 'kepa', x: 360 }], { mech: 'mamut', pre: 200, noCp: true }),
  /* ---------------------------------------------------------- plaz */
  P('plaz-1', ['plaz'], 2, [3, 5], [3, 5], 1200, [{ x: 520, w: 56, t: 'gap' }], [
    { type: 'plaz', x: 0, end: 1160, speed: 116, acc: 8, max: 136 }, { type: 'kamen', x: 860, size: 's' },
  ], { mech: 'plaz', noCp: true }),
  P('plaz-2', ['plaz'], 3, [3, 5], [3, 5], 1300, [{ x: 420, w: 70, t: 'gap' }, { x: 960, w: 62, t: 'gap' }], [
    { type: 'plaz', x: 0, end: 1260, speed: 124, acc: 10, max: 150 }, { type: 'kamen', x: 720, size: 's' },
  ], { mech: 'plaz', noCp: true }),
  P('plaz-3', ['plaz'], 3, [4, 5], [4, 5], 1400, [{ x: 380, w: 96, t: 'gap' }, { x: 900, w: 80, t: 'gap' }], [
    { type: 'plaz', x: 0, end: 1360, speed: 132, acc: 12, max: 162 }, { type: 'kamen', x: 650, size: 's' }, { type: 'kamen', x: 1180, size: 's' },
  ], { mech: 'plaz', noCp: true }),
  /* ---------------------------------------------------------- ledeniški prelaz */
  P('stena', ['prelaz'], 2, ALL, ALL, 420, [], [{ type: 'stena', x: 380 }], { mech: 'stena' }),
  P('prelaz-led-luknja', ['prelaz'], 2, [2, 5], [2, 5], 300, [{ x: 20, w: 140, t: 'ice' }, { x: 180, w: 62, t: 'gap' }], [], { mech: 'led' }),

  /* ==========================================================  2. del — 3. svet: Pradavna močvirja in Grabežev vrh */
  /* ---------------------------------------------------------- močvirje */
  P('blato', ['mocvirje', 'bronto'], 1, ALL, ALL, 220, [{ x: 30, w: 170, t: 'mud' }], [], { mech: 'blato' }),
  P('blato-deblo', ['mocvirje'], 2, ALL, ALL, 260, [{ x: 20, w: 150, t: 'mud' }], [{ type: 'deblo', x: 200 }], { mech: 'blato' }),
  P('lokvanj', ['mocvirje'], 2, ALL, ALL, 200, [{ x: 40, w: 120, t: 'water' }], [{ type: 'lokvanj', x: 85 }], { mech: 'lokvanj' }),
  P('lokvanji', ['mocvirje'], 3, ALL, ALL, 320, [{ x: 40, w: 240, t: 'water' }], [{ type: 'lokvanj', x: 85 }, { type: 'lokvanj', x: 145 }, { type: 'lokvanj', x: 205 }], { mech: 'lokvanj' }),
  P('zaba', ['mocvirje'], 2, ALL, ALL, 200, [], [{ type: 'zaba', x: 110, period: 120, off: 0 }], { mech: 'zaba', pre: 160 }),
  P('zabe', ['mocvirje'], 3, ALL, ALL, 320, [], [{ type: 'zaba', x: 100, period: 120, off: 0 }, { type: 'zaba', x: 220, period: 120, off: 60 }], { mech: 'zaba', pre: 160 }),
  /* ---------------------------------------------------------- brontozavrov most */
  P('vrat', ['bronto'], 2, ALL, ALL, 360, [{ x: 40, w: 170, t: 'neck', dy: 30, amp: 26, per: 240, off: 0 }, { x: 260, w: 90, t: 'slope', dy: -30 }],
    [], { mech: 'vrat', pre: 200 }),
  P('bronto', ['bronto'], 3, [2, 4], [2, 4], 720, [
    { x: 40, w: 50, t: 'water' }, { x: 90, w: 210, t: 'neck', dy: 44, amp: 30, per: 240, off: 60 }, { x: 460, w: 120, t: 'slope', dy: -44 },
    { x: 600, w: 64, t: 'water' },
  ], [], { mech: 'vrat', pre: 200 }),
  /* ---------------------------------------------------------- liane */
  P('liana', ['liane'], 2, [3, 5], [3, 5], 260, [{ x: 40, w: 170, t: 'gap' }], [{ type: 'liana', x: 100 }], { mech: 'liana' }),
  P('liani', ['liane'], 3, [3, 5], [3, 5], 480, [{ x: 40, w: 170, t: 'gap' }, { x: 260, w: 170, t: 'gap' }], [{ type: 'liana', x: 100 }, { type: 'liana', x: 320 }], { mech: 'liana' }),
  P('liana-sadez', ['liane'], 3, [3, 5], [3, 5], 260, [{ x: 40, w: 170, t: 'gap' }], [{ type: 'liana', x: 100 }, { type: 'sadez', x: 170, y: 44 }], { mech: 'liana' }),
  /* ---------------------------------------------------------- gejzirji in para */
  P('dvig', ['para'], 2, [3, 5], [3, 5], 300, [{ x: 80, w: 150, t: 'gap' }], [
    { type: 'dvig', x: 60, period: 150, off: 0 }, { type: 'strop', x: 0, w: 300, y: 104 },
  ], { mech: 'dvig', pre: 200 }),
  P('dvig-2', ['para'], 3, [3, 5], [3, 5], 560, [{ x: 80, w: 150, t: 'gap' }, { x: 340, w: 150, t: 'gap' }], [
    { type: 'dvig', x: 60, period: 150, off: 0 }, { type: 'dvig', x: 320, period: 150, off: 75 }, { type: 'strop', x: 0, w: 560, y: 104 },
  ], { mech: 'dvig', pre: 200 }),
  P('para', ['para'], 1, ALL, ALL, 240, [], [{ type: 'para', x: 0, w: 240 }, { type: 'kamen', x: 150, size: 's' }]),
  /* ---------------------------------------------------------- pterozavri */
  P('ptero', ['ptero'], 2, ALL, ALL, 260, [], [{ type: 'ptero', x: 220, n: 1, h: 2 }], { mech: 'ptero' }),
  P('ptero-visoko', ['ptero'], 2, ALL, ALL, 260, [], [{ type: 'ptero', x: 220, n: 1, h: 16 }], { mech: 'ptero' }),
  P('pterovi', ['ptero'], 3, ALL, ALL, 380, [], [{ type: 'ptero', x: 220, n: 2, gap: 64, h: 2 }, { type: 'ptero', x: 360, n: 1, h: 16 }], { mech: 'ptero' }),
  P('podor', ['ptero', 'vrh'], 2, ALL, ALL, 220, [{ x: 60, w: 60, t: 'gap' }], [{ type: 'razpoka', x: 60, w: 60, warn: 24, look: 'podor' }], { mech: 'podor' }),
  /* ---------------------------------------------------------- Grabežev vrh */
  P('spirala', ['vrh'], 1, ALL, ALL, 240, [{ x: 20, w: 180, t: 'slope', dy: 30 }], []),
  P('jajce', ['vrh'], 2, ALL, ALL, 220, [], [{ type: 'jajce', x: 150 }], { mech: 'jajce' }),
  P('spirala-jajca', ['vrh'], 3, [2, 5], [2, 5], 480, [{ x: 20, w: 140, t: 'slope', dy: 24 }, { x: 330, w: 120, t: 'slope', dy: 20 }],
    [{ type: 'jajce', x: 210 }, { type: 'jajce', x: 290 }], { mech: 'jajce' }),
].map(p => [p.id, p]));

/** Teme po svetovih (vrstni red odsekov Poti). */
export const WORLD_THEMES = [
  ['gozd', 'reka', 'pecine', 'jama', 'pobocje', 'vulkan'],
  ['snezna', 'jezero', 'sveca', 'mamut', 'plaz', 'prelaz'],
  ['mocvirje', 'bronto', 'liane', 'para', 'ptero', 'vrh'],
];
export const THEMES = WORLD_THEMES.flat();
/** Uvodni napis pred prvo pojavitvijo mehanike (dnevna proga; ročni odseki imajo svoje). */
export const MECH_INTRO = {
  zamet: 'ZAMETI_UPOČASNIJO>', kepa: 'KEPA_RASTE:_PRESKOČI!^', led: 'LED_DRSI:_ZAVIRAJ_PREJ!', razpoka: 'RAZPOKA:_HITRO_ALI_SKOK!^',
  mamut: 'MAMUTI:_SKLON_POD_TREBUH!v', plaz: 'PLAZ!_BEŽI!>', stena: 'ZALET:_1_S_NA_5._STOPNJI!>', blato: 'BLATO_UPOČASNI>',
  lokvanj: 'LOKVANJ_SE_POTOPI!^', zaba: 'ŽABE_SKAČEJO!', vrat: 'PO_VRATU_DINOZAVRA!>', liana: 'LIANA:_SKOČI_IN_SE_PRIMI!^',
  dvig: 'GEJZIR_TE_DVIGNE!^', ptero: 'PTEROZAVRI!', podor: 'PEČINA_SE_PODIRA!>', jajce: 'JAJCA_Z_NEBA!',
};
export const byTheme = (theme, maxDiff = 3) => Object.values(PATTERNS).filter(p => p.theme.includes(theme) && p.difficulty <= maxDiff);
