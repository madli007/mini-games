/* LETALSKA PATRULJA — 7. nivo: Vulkanski otok. Pepel, gosti valovi, dva Kragulja. */
export default {
  n: 7, name: 'Vulkanski otok', theme: 'vulkan', length: 100, diff: 7, boss: null,
  badges: ['dbl', 'wing', 'fan', 'loop', 'pts'],
  waves: [
    { t: 3, w: 'ose-zavoj' }, { t: 5, w: 'ose-zavoj', m: 1 }, { t: 9, w: 'srseni' }, { t: 13, w: 'ose-krog', k: 1 },
    { t: 17, w: 'galebi' }, { t: 21, w: 'cmrlj' }, { t: 24, w: 'topov', x: -40 },
    { t: 27, w: 'kragulj' }, { t: 40, w: 'ose-par' }, { t: 44, w: 'ose-kavelj', m: 1, k: 1 },
    { t: 48, w: 'srseni', x: 10 }, { t: 52, w: 'cmrlj-zadaj' }, { t: 55, w: 'ose-prelet' }, { t: 59, w: 'galeb', m: 1 },
    { t: 62, w: 'kragulj' }, { t: 75, w: 'ose-par', x: 20 },
    { t: 79, w: 'ose-pikiranje', m: 1, k: 1 }, { t: 83, w: 'galebi', m: 1 }, { t: 86, w: 'cmrlj', m: 1 },
    { t: 90, w: 'ose-cikcak' }, { t: 93, w: 'srseni' }, { t: 96, w: 'ose-nizko', m: 1 },
  ],
};
