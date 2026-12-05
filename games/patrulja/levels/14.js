/* LETALSKA PATRULJA — 14. nivo: Zračna luka armade. Balonske pregrade z vrvmi, Ose vzletajo s ploščadi. */
export default {
  n: 14, name: 'Zračna luka armade', theme: 'luka', length: 90, diff: 8, boss: null,
  badges: ['dbl', 'wing', 'fan', 'pts'],
  waves: [
    { t: 3, w: 'ose-pikiranje' }, { t: 6, w: 'baloni' }, { t: 8, w: 'srseni' }, { t: 10, w: 'ose-zavoj', k: 1 },
    { t: 12, w: 'cmrlj' }, { t: 14, w: 'ploscad', x: -34 }, { t: 18, w: 'srseni' }, { t: 21, w: 'baloni', x: 24 },
    { t: 23, w: 'srseni', x: -15 }, { t: 25, w: 'ose-krog', m: 1 }, { t: 29, w: 'galebi' }, { t: 31, w: 'cmrlj', m: 1 },
    { t: 33, w: 'ploscad', x: 34 }, { t: 36, w: 'ose-kavelj', m: 1, k: 1 }, { t: 38, w: 'galebi', m: 1 }, { t: 40, w: 'baloni', x: -20 },
    { t: 44, w: 'cmrlj' }, { t: 46, w: 'cmrlj-zadaj' }, { t: 48, w: 'srsen' }, { t: 51, w: 'baloni' },
    { t: 53, w: 'srseni', x: 10 }, { t: 55, w: 'ploscad' }, { t: 59, w: 'ose-zavoj', m: 1, k: 1 }, { t: 61, w: 'cmrlj' },
    { t: 63, w: 'jastreb', m: 1 }, { t: 67, w: 'baloni', x: 30 }, { t: 69, w: 'galebi' }, { t: 71, w: 'ose-prelet' },
    { t: 75, w: 'oklepnica', x: -30 }, { t: 77, w: 'srseni' }, { t: 79, w: 'srseni' }, { t: 81, w: 'cmrlj', m: 1 },
    { t: 84, w: 'ose-par' },
  ],
};
