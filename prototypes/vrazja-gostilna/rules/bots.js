/* VRAŽJA GOSTILNA — rules/bots.js: odločitve računalniških gostov na plošči. Značaj: risk (tvegaj), spite (škoduj vodilnemu). */
import { act, ahead, legal, price, standings, toKey } from './game.js';
import { NODES } from './board.js';

export const STYLE = [
  { risk: 0.5, spite: 0.5, skill: 0.5 },      // namesto človeka v simulaciji
  { risk: 0.2, spite: 0.3, skill: 0.55 },     // Micka: previdna
  { risk: 0.9, spite: 0.4, skill: 0.45 },     // Jaka: hazarder
  { risk: 0.5, spite: 0.95, skill: 0.5 },     // Berta: zamerljiva
];
const VAL = { pult: 1, plus: 2, minus: -2, stava: 0.5, dvoboj: 0.5, pivo: 1.5 };

/** Kako dobro je stanje za igralca: bližina ključa (če ga lahko plača) in koliko dlje so drugi. */
function outlook(s, id, spite) {
  const near = p => { const d = ahead(s, p.pos); return (p.coins + 4 >= price(s) ? 1 : 0.35) * Math.max(0, 14 - Math.min(14, d)); };
  const rivals = s.players.filter(p => p.id !== id).map(near);
  return near(s.players[id]) - spite * Math.max(...rivals);
}
export function choose(s, id, rand = Math.random) {
  const list = legal(s), me = s.players[id], st = STYLE[id] || STYLE[0];
  if (list.length === 1) return list[0];
  if (s.phase === 'roll') {                      // druga kocka: če po nakupu še ostane za ključ, ta pa je predaleč za en met
    const d = ahead(s, me.pos), extra = list[1];
    return extra && me.coins - 5 >= price(s) && d > 3 && d <= 13 && rand() < 0.55 + st.risk * 0.4 ? extra : list[0];
  }
  if (s.phase === 'fork') return best(list, a => (me.coins >= price(s) - 3 ? 1 : 0.3) * -Math.min(30, toKey(s, a.to)) + (s.steps === 1 ? VAL[NODES[a.to].t] : 0) + rand() * 1.5);
  if (s.phase === 'bet') {
    const can = o => list.find(a => a.offer === o);
    if (can('posojilo') && me.coins < price(s) && me.coins + 8 >= price(s) && ahead(s, me.pos) <= 7 && rand() < 0.4 + st.risk / 2) return can('posojilo');
    if (can('nase') && rand() < st.risk * 0.7) return can('nase');
    if (can('dvojno') && rand() < st.risk * 0.7) return can('dvojno');
    return can('ne');
  }
  if (s.phase === 'duel') { const pl = standings(s); return best(list, a => s.players[a.target].coins / 5 + (5 - pl[a.target]) * st.spite + rand() * 2); }
  if (s.phase === 'power') return best(list, a => { const n = act(s, a).state; n.rule = null; return outlook(n, id, st.spite) + rand() * 5; });
  return list[0];
}
function best(list, f) { let b = list[0], m = -Infinity; for (const a of list) { const v = f(a); if (v > m) { m = v; b = a; } } return b; }
