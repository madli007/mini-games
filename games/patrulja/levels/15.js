/* LETALSKA PATRULJA — 15. nivo: Nad oblaki. Skoraj brez morja, dve plasti oblakov, roji Os in Sršenov, Jastrebi. */
export default {
  n: 15, name: 'Nad oblaki', theme: 'oblaki', length: 92, diff: 8, boss: null,
  badges: ['dbl', 'wing', 'fan', 'loop', 'pts'],
  waves: [
    { t: 3, w: 'ose-roj' }, { t: 8, w: 'jastreb' }, { t: 11, w: 'ose-pikiranje', m: 1, k: 1 },
    { t: 15, w: 'srseni-roj' }, { t: 20, w: 'ose-roj', m: 1 }, { t: 25, w: 'jastreb', m: 1 }, { t: 28, w: 'ose-kavelj', k: 1 },
    { t: 32, w: 'cmrlj' }, { t: 36, w: 'srseni-roj' }, { t: 41, w: 'jastreba' }, { t: 45, w: 'ose-roj' },
    { t: 50, w: 'albatros' }, { t: 54, w: 'srseni' }, { t: 58, w: 'ose-zavoj', m: 1, k: 1 }, { t: 62, w: 'jastreb' },
    { t: 66, w: 'ose-roj', m: 1 }, { t: 71, w: 'srseni-roj' }, { t: 76, w: 'jastreba', m: 1 }, { t: 80, w: 'cmrlj-zadaj' },
    { t: 84, w: 'ose-cikcak' }, { t: 88, w: 'ose-par' },
  ],
};
