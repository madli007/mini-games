/* LETALSKA PATRULJA — 4. nivo: Meglica. Oblaki čez polje; šef Velikan (štirimotorni bombnik). */
export default {
  n: 4, name: 'Meglica', theme: 'meglica', length: 70, diff: 4, boss: 'velikan',
  badges: ['dbl', 'wing', 'fan', 'loop'],
  waves: [
    { t: 3, w: 'ose-kavelj' }, { t: 7, w: 'srseni' }, { t: 11, w: 'ose-zavoj', k: 1 },
    { t: 15, w: 'galebi' }, { t: 20, w: 'cmrlj' }, { t: 24, w: 'ose-nizko' },
    { t: 28, w: 'ose-krog', m: 1, k: 1 }, { t: 33, w: 'srsen', x: -25 }, { t: 35, w: 'srsen', x: 25 },
    { t: 39, w: 'cmrlj-zadaj' }, { t: 44, w: 'ose-pikiranje', m: 1 }, { t: 48, w: 'galeb' },
    { t: 51, w: 'ose-prelet', m: 1 }, { t: 55, w: 'ose-zavoj', m: 1, k: 1 }, { t: 60, w: 'srseni' }, { t: 64, w: 'ose-par' },
  ],
};
