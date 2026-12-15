/* =====================================================================
   ALU OBRAMBA — score.js: točke, zvezdice, cilji nivoja (čista logika).
   ===================================================================== */
import { B } from './balance.js';
import { progressOf } from './sim.js';

/** Je cilj nivoja izpolnjen? (false, če nivo cilja nima) */
export function goalMet(st) {
  const g = st.L.goal;
  if (!g || !st.over?.won) return false;
  switch (g.type) {
    case 'kinds': return Object.keys(st.stats.placed).length <= g.n;
    case 'units': return st.stats.nPlaced <= g.n;
    case 'ingots': return st.ingots >= g.n;
    case 'time': return st.step / B.hz <= g.n;
    case 'noOnce': return !st.stats.placed.termit && !st.stats.placed.kalup;
    case 'bounce': return st.stats.bounce >= g.n;
    case 'repairs': return st.stats.repaired <= g.n;
    default: return false;
  }
}

/** Točke po postavkah (za prikaz) in skupaj. */
export function scoreOf(st) {
  const S = B.score, won = !!st.over?.won;
  if (!won) {
    const p = Math.min(S.loseCap, Math.round(progressOf(st) * 300) + st.stats.nKills * S.kill);
    return { total: p, parts: [['Napredek in uničeni rjavci', p]] };
  }
  if (st.L.reverse) {
    const left = Math.round(Math.max(0, st.rja) * 2), parts = [['Prebita linija', S.win], ['Neporabljena rja', left], [`Uničeni stroji (${st.stats.lost})`, Math.min(S.lostCap, st.stats.lost * S.lost)]];
    return { total: parts.reduce((s, p) => s + p[1], 0), parts };
  }
  const mow = st.mowers.filter(m => m.s === 0).length;
  const par = st.total + 75, sec = st.step / B.hz;
  const parts = [
    ['Zmaga', S.win],
    [`Viličarji (${mow}/${st.mowers.length})`, Math.round(mow * S.mower * B.rows / st.mowers.length)],
    ['Neporabljeni ingoti', Math.round(Math.min(S.ingotCap, st.ingots * S.ingotPer))],
    ['Hitrost', Math.round(Math.max(0, Math.min(S.speedCap, (par - sec) * S.speedPer)))],
    [`Izgubljeni stroji (${st.stats.lost})`, -Math.min(S.lostCap, st.stats.lost * S.lost)],
  ];
  return { total: Math.max(0, parts.reduce((s, p) => s + p[1], 0)), parts };
}

/** Zvezdice: zmaga · vsi viličarji · brez izgubljenega stroja ALI cilj nivoja. */
export function starsOf(st) {
  if (!st.over?.won) return { n: 0, won: false, mowers: false, third: false, goal: false };
  if (st.L.reverse) {                                     // zvezdice za prihranjeno rjo
    const f = st.rja / Math.max(1, st.L.reverse.rja), two = f >= B.reverse.star2, three = f >= B.reverse.star3;
    return { n: 1 + (two ? 1 : 0) + (three ? 1 : 0), won: true, mowers: two, third: three, goal: false };
  }
  const mowers = st.stats.mowersUsed === 0, goal = goalMet(st), third = st.stats.lost === 0 || goal;
  return { n: 1 + (mowers ? 1 : 0) + (third ? 1 : 0), won: true, mowers, third, goal };
}

export function resultOf(st) {
  const s = scoreOf(st), z = starsOf(st);
  return { won: !!st.over?.won, score: s.total, parts: s.parts, stars: z.n, why: z };
}
