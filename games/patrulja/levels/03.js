/* LETALSKA PATRULJA — 3. nivo: Ribiški otoki. Čmrlji, Kragulj kot mini šef. */
export default {
  n: 3, name: 'Ribiški otoki', theme: 'otoki', length: 82, diff: 3, boss: null,
  badges: ['dbl', 'fan', 'wing'],
  waves: [
    { t: 3, w: 'ose-zavoj' }, { t: 7, w: 'cmrlj' }, { t: 11, w: 'ose-pikiranje', m: 1, k: 1 },
    { t: 15, w: 'srseni' }, { t: 19, w: 'ose-krog' }, { t: 22, w: 'galeb', m: 1 },
    { t: 25, w: 'cmrlj', m: 1 }, { t: 29, w: 'ose-kavelj', k: 1 }, { t: 33, w: 'srsen', x: -20 },
    { t: 37, w: 'kragulj' }, { t: 50, w: 'ose-par' },
    { t: 56, w: 'ose-prelet' }, { t: 59, w: 'cmrlj' }, { t: 63, w: 'srseni', x: -10 },
    { t: 67, w: 'ose-zavoj', m: 1, k: 1 }, { t: 71, w: 'galeb' }, { t: 74, w: 'ose-cikcak' }, { t: 78, w: 'srsen', x: 25 },
  ],
};
