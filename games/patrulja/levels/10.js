/* LETALSKA PATRULJA — 10. nivo: Nočna patrulja. Temno morje, ladje z reflektorji (snop → Sršeni), svetleči izstrelki. */
export default {
  n: 10, name: 'Nočna patrulja', theme: 'noc', length: 88, diff: 8, boss: null,
  badges: ['dbl', 'wing', 'fan', 'pts'],
  waves: [
    { t: 3, w: 'ose-pikiranje' }, { t: 6, w: 'reflektor', x: -36 }, { t: 8, w: 'srseni' }, { t: 10, w: 'ose-zavoj', m: 1, k: 1 },
    { t: 14, w: 'srsen', x: 20 }, { t: 16, w: 'cmrlj', m: 1 }, { t: 18, w: 'reflektor', x: 40 }, { t: 21, w: 'ose-krog' },
    { t: 23, w: 'srseni', x: -20 }, { t: 25, w: 'galebi', m: 1 }, { t: 29, w: 'topov', x: -30 }, { t: 32, w: 'ose-kavelj', k: 1 },
    { t: 34, w: 'galebi' }, { t: 36, w: 'reflektor' }, { t: 40, w: 'cmrlj' }, { t: 44, w: 'ose-prelet', m: 1 },
    { t: 46, w: 'cmrlj-zadaj', m: 1 }, { t: 48, w: 'srseni' }, { t: 52, w: 'reflektor', x: -40 }, { t: 55, w: 'albatros' },
    { t: 57, w: 'srseni', x: 10 }, { t: 59, w: 'ose-zavoj', k: 1 }, { t: 63, w: 'galeb' }, { t: 66, w: 'reflektor', x: 30 },
    { t: 68, w: 'cmrlj' }, { t: 70, w: 'ose-cikcak', m: 1 }, { t: 74, w: 'cmrlj-zadaj' }, { t: 76, w: 'galebi', m: 1 },
    { t: 78, w: 'srsen', x: -10 }, { t: 80, w: 'srseni' }, { t: 82, w: 'ose-par' },
  ],
};
