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
  P('kamen', ['gozd', 'reka', 'pecine', 'pobocje'], 1, ALL, ALL, 110, [], [{ type: 'kamen', x: 60, size: 's' }]),
  P('kamna', ['gozd', 'pecine', 'pobocje'], 1, ALL, ALL, 250, [], [{ type: 'kamen', x: 50, size: 's' }, { type: 'kamen', x: 200, size: 's' }]),
  P('skala', ['gozd', 'pecine', 'pobocje'], 2, [3, 5], [3, 5], 130, [], [{ type: 'kamen', x: 70, size: 'l' }]),
  P('deblo', ['gozd', 'reka'], 1, ALL, ALL, 120, [], [{ type: 'deblo', x: 60 }]),
  P('debli', ['gozd'], 2, [2, 4], [2, 4], 230, [], [{ type: 'deblo', x: 50 }, { type: 'deblo', x: 165 }]),
  P('veja', ['gozd', 'reka'], 1, ALL, ALL, 130, [], [{ type: 'veja', x: 70 }]),
  P('veje', ['gozd'], 2, ALL, ALL, 230, [], [{ type: 'veja', x: 60 }, { type: 'veja', x: 170 }]),
  P('luknja-ozka', ['gozd', 'pecine', 'jama', 'pobocje'], 1, ALL, ALL, 130, [{ x: 50, w: 36, t: 'gap' }], []),
  P('luknja', ['gozd', 'pecine', 'pobocje'], 2, [2, 5], [2, 5], 160, [{ x: 50, w: 62, t: 'gap' }], []),
  P('luknja-siroka', ['gozd', 'pecine'], 3, [4, 5], [4, 5], 200, [{ x: 60, w: 100, t: 'gap' }], []),
  P('sadez', ['gozd', 'reka', 'pobocje'], 1, ALL, ALL, 140, [], [{ type: 'kamen', x: 70, size: 's' }, { type: 'sadez', x: 70, y: 30 }]),
  P('kamen-luknja', ['gozd', 'pobocje'], 2, ALL, ALL, 240, [{ x: 150, w: 44, t: 'gap' }], [{ type: 'kamen', x: 40, size: 's' }]),
  P('veja-kamen', ['gozd'], 2, ALL, ALL, 230, [], [{ type: 'veja', x: 50 }, { type: 'kamen', x: 175, size: 's' }]),
  P('sadez-luknja', ['gozd', 'pecine'], 2, [3, 5], [3, 5], 200, [{ x: 60, w: 50, t: 'gap' }], [{ type: 'sadez', x: 81, y: 32 }]),

  /* ---------------------------------------------------------- reka */
  P('potok', ['reka'], 1, ALL, ALL, 130, [{ x: 50, w: 40, t: 'water' }], []),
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
  P('pada', ['pecine'], 1, ALL, ALL, 170, [], [{ type: 'pada', x: 80, period: 96, off: 0 }]),
  P('pada-2', ['pecine'], 2, ALL, ALL, 240, [], [{ type: 'pada', x: 60, period: 96, off: 0 }, { type: 'pada', x: 160, period: 96, off: 48 }]),
  P('prepad', ['pecine'], 3, [4, 5], [4, 5], 200, [{ x: 50, w: 96, t: 'gap' }], []),
  P('prepad-ozek', ['pecine', 'pobocje'], 2, [2, 5], [2, 5], 180, [{ x: 50, w: 68, t: 'gap' }], []),
  P('pada-luknja', ['pecine'], 2, [2, 5], [2, 5], 250, [{ x: 160, w: 48, t: 'gap' }], [{ type: 'pada', x: 60, period: 110, off: 30 }]),

  /* ---------------------------------------------------------- jama */
  P('strop', ['jama'], 1, ALL, ALL, 300, [], [{ type: 'strop', x: 40, w: 220 }], { duck: true }),
  P('strop-kamen', ['jama'], 2, ALL, ALL, 330, [], [{ type: 'strop', x: 40, w: 150 }, { type: 'kamen', x: 270, size: 's' }], { duck: true }),
  P('netopirji', ['jama'], 2, ALL, ALL, 240, [], [{ type: 'netopirji', x: 200, n: 3, gap: 40 }]),
  P('kapnik', ['jama'], 2, ALL, ALL, 170, [], [{ type: 'kapnik', x: 110 }]),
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
  P('gejzir', ['vulkan'], 2, ALL, ALL, 170, [], [{ type: 'gejzir', x: 80, period: 150, off: 0 }]),
  P('gejzirja', ['vulkan'], 3, ALL, ALL, 280, [], [{ type: 'gejzir', x: 70, period: 150, off: 0 }, { type: 'gejzir', x: 190, period: 150, off: 75 }]),
  P('mostovi', ['vulkan'], 2, [2, 5], [2, 5], 300, [{ x: 40, w: 56, t: 'lava' }, { x: 176, w: 56, t: 'lava' }], []),
  P('lava-kamen', ['vulkan'], 2, ALL, ALL, 230, [{ x: 140, w: 50, t: 'lava' }], [{ type: 'kamen', x: 40, size: 's' }]),
  P('vulkan-skala', ['vulkan'], 2, [3, 5], [3, 5], 140, [], [{ type: 'kamen', x: 70, size: 'l' }]),
].map(p => [p.id, p]));

export const THEMES = ['gozd', 'reka', 'pecine', 'jama', 'pobocje', 'vulkan'];
export const byTheme = (theme, maxDiff = 3) => Object.values(PATTERNS).filter(p => p.theme.includes(theme) && p.difficulty <= maxDiff);
