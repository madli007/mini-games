/* LETALSKA PATRULJA — 8. nivo: Pred trdnjavo. Šef: Leteča trdnjava (stolpi, hangar, jedro). */
export default {
  n: 8, name: 'Pred trdnjavo', theme: 'trdnjava', length: 72, diff: 8, boss: 'trdnjava',
  badges: ['dbl', 'wing', 'fan', 'loop', 'pts'],
  waves: [
    { t: 3, w: 'ose-krog' }, { t: 6, w: 'srseni' }, { t: 10, w: 'ose-zavoj', k: 1 }, { t: 14, w: 'galebi' },
    { t: 18, w: 'cmrlj' }, { t: 21, w: 'ose-nizko' }, { t: 25, w: 'srsen', x: -30 }, { t: 27, w: 'srsen', x: 30 },
    { t: 30, w: 'ose-kavelj', m: 1, k: 1 }, { t: 34, w: 'cmrlj-zadaj' }, { t: 38, w: 'ose-prelet' },
    { t: 42, w: 'galebi', m: 1 }, { t: 46, w: 'ose-pikiranje', k: 1 }, { t: 50, w: 'srseni' },
    { t: 54, w: 'cmrlj', m: 1 }, { t: 58, w: 'ose-cikcak', m: 1 }, { t: 62, w: 'galeb' }, { t: 65, w: 'ose-par' },
  ],
};
