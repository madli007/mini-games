/* LETALSKA PATRULJA — 16. nivo: Leteča trdnjava — finale. Kratek dolet, nato večdelni boj v treh fazah in zaključna sekvenca. */
export default {
  n: 16, name: 'Leteča trdnjava — finale', theme: 'finale', length: 66, diff: 8, boss: 'finale',
  badges: ['dbl', 'wing', 'fan', 'loop', 'pts'],
  waves: [
    { t: 3, w: 'ose-krog' }, { t: 6, w: 'srseni' }, { t: 10, w: 'ose-zavoj', k: 1 }, { t: 14, w: 'jastreb' },
    { t: 17, w: 'cmrlj' }, { t: 21, w: 'albatros', m: 1 }, { t: 25, w: 'ose-kavelj', m: 1, k: 1 }, { t: 29, w: 'galebi' },
    { t: 33, w: 'srseni-roj' }, { t: 38, w: 'ose-roj' }, { t: 43, w: 'jastreba' }, { t: 47, w: 'ose-pikiranje', k: 1 },
    { t: 51, w: 'cmrlj-zadaj', m: 1 }, { t: 55, w: 'srseni' }, { t: 59, w: 'ose-par' },
  ],
};
