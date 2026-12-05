/* LETALSKA PATRULJA — 5. nivo: Koralni greben. Topovnjače na morju, mešane formacije. */
export default {
  n: 5, name: 'Koralni greben', theme: 'greben', length: 86, diff: 5, boss: null,
  badges: ['dbl', 'wing', 'fan', 'pts'],
  waves: [
    { t: 3, w: 'ose-zavoj' }, { t: 6, w: 'topov', x: -30 }, { t: 9, w: 'ose-pikiranje', m: 1, k: 1 },
    { t: 13, w: 'srseni' }, { t: 17, w: 'topova' }, { t: 20, w: 'ose-krog' }, { t: 24, w: 'galebi', m: 1 },
    { t: 28, w: 'cmrlj' }, { t: 31, w: 'ose-kavelj', k: 1 }, { t: 35, w: 'topov', x: 30 }, { t: 37, w: 'ose-nizko', m: 1 },
    { t: 41, w: 'srsen' }, { t: 44, w: 'cmrlj-zadaj', m: 1 }, { t: 48, w: 'ose-prelet' }, { t: 52, w: 'topova' },
    { t: 55, w: 'ose-zavoj', m: 1 }, { t: 59, w: 'srseni', x: 10 }, { t: 63, w: 'galeb' }, { t: 66, w: 'ose-krog', m: 1, k: 1 },
    { t: 70, w: 'topov' }, { t: 73, w: 'ose-cikcak' }, { t: 77, w: 'cmrlj', m: 1 }, { t: 81, w: 'ose-par' },
  ],
};
