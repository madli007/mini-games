/* LETALSKA PATRULJA — 6. nivo: Nevihta. Temnejša paleta, bliski, močnejši valovi od zadaj. */
export default {
  n: 6, name: 'Nevihta', theme: 'nevihta', length: 88, diff: 6, boss: null,
  badges: ['dbl', 'wing', 'fan', 'loop'],
  waves: [
    { t: 3, w: 'ose-pikiranje' }, { t: 6, w: 'galebi' }, { t: 10, w: 'ose-zavoj', m: 1, k: 1 },
    { t: 14, w: 'srseni' }, { t: 18, w: 'cmrlj-zadaj' }, { t: 22, w: 'ose-nizko' },
    { t: 26, w: 'galebi', m: 1 }, { t: 30, w: 'ose-krog', k: 1 }, { t: 34, w: 'topov' }, { t: 36, w: 'srsen', x: -30 },
    { t: 40, w: 'cmrlj' }, { t: 44, w: 'ose-prelet', m: 1 }, { t: 47, w: 'galeb' }, { t: 50, w: 'ose-kavelj', m: 1 },
    { t: 54, w: 'srseni', x: -10 }, { t: 58, w: 'cmrlj-zadaj', m: 1 }, { t: 62, w: 'ose-zavoj', k: 1 },
    { t: 66, w: 'galebi' }, { t: 70, w: 'ose-cikcak', m: 1 }, { t: 74, w: 'topova' }, { t: 77, w: 'ose-nizko', m: 1 },
    { t: 81, w: 'srsen' }, { t: 84, w: 'ose-par' },
  ],
};
