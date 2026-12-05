/* LETALSKA PATRULJA — 13. nivo: Viharni pas. Veter rahlo zanaša letalo (puščica), strele z opozorilom. */
export default {
  n: 13, name: 'Viharni pas', theme: 'vihar', length: 86, diff: 8, boss: null,
  wind: true, bolts: true,
  badges: ['dbl', 'wing', 'fan', 'loop'],
  waves: [
    { t: 3, w: 'ose-zavoj' }, { t: 7, w: 'srsen', x: -20 }, { t: 10, w: 'ose-pikiranje', m: 1, k: 1 },
    { t: 14, w: 'galebi' }, { t: 18, w: 'ose-krog' }, { t: 22, w: 'cmrlj' }, { t: 26, w: 'srseni' },
    { t: 30, w: 'ose-kavelj', k: 1 }, { t: 34, w: 'albatros', m: 1 }, { t: 38, w: 'ose-prelet' }, { t: 42, w: 'jastreb' },
    { t: 46, w: 'ose-zavoj', m: 1 }, { t: 50, w: 'cmrlj-zadaj' }, { t: 54, w: 'srseni', x: 10 }, { t: 58, w: 'ose-krog', m: 1, k: 1 },
    { t: 62, w: 'galeb' }, { t: 66, w: 'ose-cikcak' }, { t: 70, w: 'srsen' }, { t: 74, w: 'albatros' }, { t: 78, w: 'ose-par' },
  ],
};
