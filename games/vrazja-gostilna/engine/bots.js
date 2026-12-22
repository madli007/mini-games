/* VRAŽJA GOSTILNA — engine/bots.js: računalniški gostje in njihove odločitve na plošči. Značaj je podatek igralca: p.bot = { style, skill }. */
import { act, ahead, legal, price, standings, toKey } from './game.js';
import { NODES } from './board.js';

/** risk = tvegaj, spite = škoduj vodilnemu. */
export const STYLES = {
  miren: { risk: 0.5, spite: 0.5 },
  previden: { risk: 0.2, spite: 0.3 },
  hazarder: { risk: 0.9, spite: 0.4 },
  zamerljiv: { risk: 0.5, spite: 0.95 },
};
export const NEUTRAL = { style: 'miren', skill: 0.5 };
/** Stalni gostje; vsak ima svojo začetnico (črka na vrčku). */
export const GUESTS = [
  { name: 'Micka', emoji: '👵', bot: { style: 'previden', skill: 0.55 } },
  { name: 'Jaka', emoji: '🤠', bot: { style: 'hazarder', skill: 0.45 } },
  { name: 'Berta', emoji: '👩‍🍳', bot: { style: 'zamerljiv', skill: 0.5 } },
  { name: 'Lojze', emoji: '🧔', bot: { style: 'miren', skill: 0.5 } },
  { name: 'Zofka', emoji: '👩‍🌾', bot: { style: 'hazarder', skill: 0.5 } },
  { name: 'Franc', emoji: '👴', bot: { style: 'previden', skill: 0.45 } },
  { name: 'Nace', emoji: '🎩', bot: { style: 'zamerljiv', skill: 0.55 } },
  { name: 'Urša', emoji: '👩‍🎤', bot: { style: 'miren', skill: 0.55 } },
];
/** n gostov; najprej tisti, katerih začetnice nima še noben človek za mizo. */
export function guests(n, taken = []) {
  const used = new Set(taken.map(t => [...t][0]?.toUpperCase())), free = GUESTS.filter(g => !used.has(g.name[0]));
  return [...free, ...GUESTS.filter(g => !free.includes(g))].slice(0, n);
}
const VAL = { pult: 1, plus: 2, minus: -2, stava: 0.5, dvoboj: 0.5, pivo: 1.5 };

/** Kako dobro je stanje za igralca: bližina ključa (če ga lahko plača) in koliko dlje so drugi. */
function outlook(s, id, spite) {
  const near = p => { const d = ahead(s, p.pos); return (p.coins + 4 >= price(s) ? 1 : 0.35) * Math.max(0, 14 - Math.min(14, d)); };
  const rivals = s.players.filter(p => p.id !== id).map(near);
  return near(s.players[id]) - spite * Math.max(...rivals);
}
export function choose(s, id, rand = Math.random) {
  const list = legal(s), me = s.players[id], st = STYLES[me.bot?.style] || STYLES.miren;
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
  if (s.phase === 'duel') { const pl = standings(s); return best(list, a => s.players[a.target].coins / 5 + 4 * (1 - (pl[a.target] - 1) / (pl.length - 1)) * st.spite + rand() * 2); }
  if (s.phase === 'power') return best(list, a => { const n = act(s, a).state; n.rule = null; return outlook(n, id, st.spite) + rand() * 5; });
  return list[0];
}
function best(list, f) { let b = list[0], m = -Infinity; for (const a of list) { const v = f(a); if (v > m) { m = v; b = a; } } return b; }
