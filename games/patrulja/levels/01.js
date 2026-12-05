/* LETALSKA PATRULJA — 1. nivo: Domači zaliv. Samo Ose in en Sršen, uvod v salto, prva označena formacija. */
export default {
  n: 1, name: 'Domači zaliv', theme: 'zaliv', length: 66, diff: 1, boss: null,
  hint: 'SALTO = K',
  badges: ['dbl', 'wing'],
  waves: [
    { t: 3, w: 'ose-zavoj' }, { t: 7, w: 'ose-zavoj', m: 1 }, { t: 11, w: 'ose-pikiranje', k: 1 },
    { t: 16, w: 'ose-krog' }, { t: 21, w: 'ose-par', x: -20 }, { t: 23, w: 'ose-par', x: 20 },
    { t: 27, w: 'srsen', x: 20 }, { t: 31, w: 'ose-kavelj' }, { t: 35, w: 'ose-cikcak' },
    { t: 40, w: 'ose-zavoj', m: 1, k: 1 }, { t: 45, w: 'ose-pikiranje', m: 1 }, { t: 49, w: 'ose-krog', m: 1 },
    { t: 53, w: 'ose-par', x: 10 }, { t: 56, w: 'ose-kavelj', m: 1 }, { t: 60, w: 'ose-zavoj' },
  ],
};
