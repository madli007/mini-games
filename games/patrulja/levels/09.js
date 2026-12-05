/* LETALSKA PATRULJA — 9. nivo: Ledeno morje. Ledene plošče in sneg; nov sovražnik Albatros (spušča mine). */
export default {
  n: 9, name: 'Ledeno morje', theme: 'led', length: 84, diff: 8, boss: null,
  badges: ['dbl', 'wing', 'fan', 'loop'],
  waves: [
    { t: 3, w: 'ose-zavoj' }, { t: 6, w: 'albatros' }, { t: 8, w: 'srsen', x: 30 }, { t: 10, w: 'ose-pikiranje', m: 1, k: 1 },
    { t: 14, w: 'srseni' }, { t: 16, w: 'cmrlj' }, { t: 18, w: 'albatros', m: 1 }, { t: 21, w: 'ose-krog' },
    { t: 23, w: 'srseni', x: -10 }, { t: 25, w: 'galebi' }, { t: 29, w: 'ose-kavelj', k: 1 }, { t: 33, w: 'albatrosa' },
    { t: 36, w: 'galebi', m: 1 }, { t: 38, w: 'srsen', x: -25 }, { t: 40, w: 'ose-nizko', m: 1 }, { t: 44, w: 'cmrlj' },
    { t: 46, w: 'srseni' }, { t: 48, w: 'albatros', m: 1 }, { t: 51, w: 'ose-prelet' }, { t: 55, w: 'srseni', x: 10 },
    { t: 57, w: 'cmrlj-zadaj' }, { t: 59, w: 'ose-zavoj', m: 1, k: 1 }, { t: 63, w: 'albatros' }, { t: 65, w: 'srseni', x: 20 },
    { t: 67, w: 'galeb', m: 1 }, { t: 70, w: 'ose-cikcak' }, { t: 72, w: 'cmrlj', m: 1 }, { t: 74, w: 'albatrosa', m: 1 },
    { t: 77, w: 'galebi' }, { t: 79, w: 'ose-par' },
  ],
};
