/* LETALSKA PATRULJA — 2. nivo: Laguna svetilnikov. Sršeni in prvi Galebi od zadaj. */
export default {
  n: 2, name: 'Laguna svetilnikov', theme: 'laguna', length: 72, diff: 2, boss: null,
  badges: ['dbl', 'wing', 'fan'],
  waves: [
    { t: 3, w: 'ose-pikiranje' }, { t: 6, w: 'srsen', x: -30 }, { t: 9, w: 'ose-zavoj', m: 1 },
    { t: 13, w: 'ose-krog', k: 1 }, { t: 18, w: 'galeb' }, { t: 21, w: 'srseni' },
    { t: 25, w: 'ose-prelet' }, { t: 29, w: 'ose-kavelj', m: 1 }, { t: 33, w: 'galeb', m: 1 },
    { t: 36, w: 'srsen', x: 30 }, { t: 39, w: 'ose-zavoj', k: 1 }, { t: 44, w: 'ose-cikcak', m: 1 },
    { t: 48, w: 'srseni', x: 10 }, { t: 52, w: 'galeb' }, { t: 55, w: 'ose-prelet', m: 1 },
    { t: 59, w: 'ose-par' }, { t: 61, w: 'srsen' }, { t: 64, w: 'ose-krog', m: 1, k: 1 }, { t: 68, w: 'ose-par', x: -25 },
  ],
};
