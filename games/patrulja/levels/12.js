/* LETALSKA PATRULJA — 12. nivo: Konvoj. Topovnjače in oklepne ladje; šef Morski orel (hidroplan, ki pristane in vzleti). */
export default {
  n: 12, name: 'Konvoj', theme: 'konvoj', length: 78, diff: 8, boss: 'orel',
  badges: ['dbl', 'wing', 'fan', 'loop', 'pts'],
  waves: [
    { t: 3, w: 'ose-zavoj' }, { t: 6, w: 'topova' }, { t: 10, w: 'ose-pikiranje', k: 1 },
    { t: 14, w: 'oklepnica', x: -20 }, { t: 17, w: 'srseni' }, { t: 21, w: 'ose-krog', m: 1 }, { t: 25, w: 'topov', x: 40 },
    { t: 28, w: 'galebi' }, { t: 32, w: 'ose-kavelj', m: 1, k: 1 }, { t: 36, w: 'oklepnica', x: 30 }, { t: 40, w: 'albatros' },
    { t: 44, w: 'topova' }, { t: 47, w: 'ose-prelet' }, { t: 51, w: 'srseni', x: -10 }, { t: 55, w: 'oklepnica', x: -30 },
    { t: 59, w: 'ose-zavoj', m: 1, k: 1 }, { t: 63, w: 'cmrlj' }, { t: 67, w: 'topov' }, { t: 70, w: 'ose-par' },
  ],
};
