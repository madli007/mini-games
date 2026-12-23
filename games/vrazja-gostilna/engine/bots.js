/* VRAŽJA GOSTILNA — engine/bots.js: računalniški gostje in njihove odločitve na plošči. Značaj je podatek igralca: p.bot = { style, skill }. */
import { act, ahead, fieldCoins, legal, price, standings, toKey } from './game.js';
import { NODES } from './board.js';
import { ITEMS } from './items.js';

/** risk = tvegaj, spite = škoduj vodilnemu, likes = kateri predmeti so mu pri pultu ljubši (1 = običajno). */
export const STYLES = {
  miren: { risk: 0.5, spite: 0.5, likes: {} },
  previden: { risk: 0.2, spite: 0.3, likes: { cesen: 2.2, zep: 0.6 } },
  hazarder: { risk: 0.9, spite: 0.4, likes: { kocka: 1.4, menjava: 1.4 } },
  zamerljiv: { risk: 0.5, spite: 0.95, likes: { krpa: 1.7, zep: 1.5 } },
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
const VAL = { pult: 1, stava: 0.5, dvoboj: 0.5, pivo: 1.5 }, value = (s, n) => VAL[NODES[n].t] ?? fieldCoins(s, NODES[n].t) * 0.7;
/** Osnovna želja po predmetu pri pultu. */
const WISH = { kocka: 1.1, krpa: 0.9, menjava: 1.3, sod: 0.9, zep: 1.1, cesen: 0.8 };

/** Kako dobro je stanje za igralca: bližina ključa (če ga lahko plača) in koliko dlje so drugi. */
function outlook(s, id, spite) {
  const near = p => { const d = ahead(s, p.pos); return (p.coins + 4 >= price(s) ? 1 : 0.35) * Math.max(0, 14 - Math.min(14, d)); };
  const rivals = s.players.filter(p => p.id !== id).map(near);
  return near(s.players[id]) - spite * Math.max(...rivals);
}
/** Vrednost uporabe predmeta zdaj; pod 0 = raje počakaj. */
function useValue(s, id, a, st, now, rand) {
  const me = s.players[id], q = s.players[a.target], hurry = s.round >= s.rounds ? 4 : s.round >= s.rounds - 1 ? 2 : 0, rich = me.coins >= price(s);
  if (a.item === 'kocka') {                      // ključ z enim metom, sicer proti koncu le daljši korak
    const d = ahead(s, me.pos) - me.boost + (me.wet ? 3 : 0), bad = s.rule === 'sestica' && a.target === 6 ? 5 : 0;
    return (rich && a.target >= d ? 8 : hurry - 1) + a.target * 0.2 - bad;
  }
  const shield = q?.items?.includes('cesen') ? 3 : 0;
  if (a.item === 'krpa') { const d = ahead(s, q.pos); return (q.coins >= price(s) - 2 && d <= 7 ? 3 : -0.5) + now.lead[a.target] * 2 * st.spite + hurry - shield + rand(); }
  if (a.item === 'zep') return Math.min(5, q.coins) - 4.5 + now.lead[a.target] * 2 * st.spite + (rich ? 0 : 1) + hurry - shield * 1.5 + rand();
  const n = act(s, a).state;
  n.rule = s.rule;
  return outlook(n, id, st.spite) - now.look - 2.5 + hurry - shield + rand();
}
export function choose(s, id, rand = Math.random) {
  const list = legal(s), me = s.players[id], st = STYLES[me.bot?.style] || STYLES.miren;
  if (list.length === 1) return list[0];
  if (s.phase === 'roll' && list.some(a => a.type === 'item')) {
    const pl = standings(s), now = { look: outlook(s, id, st.spite), lead: pl.map(v => 1 - (v - 1) / (pl.length - 1)) };
    let top = 0, use = null;
    for (const a of list) if (a.type === 'item') { const v = useValue(s, id, a, st, now, rand); if (v > top) { top = v; use = a; } }
    if (use) return use;
  }
  if (s.phase === 'shop') {                      // v zadnjem krogu predmeta ne bi več uporabil; blizu ključa varčuje zanj
    const left = s.rounds - s.round, d = ahead(s, me.pos) - s.steps, near = d <= 8 && me.coins >= price(s) - 3;
    if (left < 1) return list.at(-1);
    const wish = list.slice(0, -1).map(a => {
      const rest = me.coins - ITEMS[a.item].price, twice = me.items.includes(a.item) ? 0.3 : 1;
      return { a, v: WISH[a.item] * (st.likes[a.item] ?? 1) * twice * (0.6 + rand() * 0.8) - (rest >= price(s) ? 0 : near ? 0.8 : 0.2) };
    }).sort((x, y) => y.v - x.v)[0];
    return wish.v > 0.35 ? wish.a : list.at(-1);
  }
  if (s.phase === 'roll') {                      // druga kocka: če po nakupu še ostane za ključ, ta pa je predaleč za en met
    const d = ahead(s, me.pos), extra = list.find(a => a.extra);
    return extra && me.coins - 5 >= price(s) && d > 3 && (d <= 13 || me.coins >= price(s) * 2) && rand() < 0.7 + st.risk * 0.3 ? extra : list[0];
  }
  if (s.phase === 'fork') return best(list, a => (me.coins >= price(s) - 3 ? 1 : 0.3) * -Math.min(30, toKey(s, a.to)) + (s.steps === 1 ? value(s, a.to) : 0) + rand() * 1.5);
  if (s.phase === 'bet') {
    const can = o => list.find(a => a.offer === o);
    if (can('posojilo') && me.coins < price(s) && me.coins + 8 >= price(s) && ahead(s, me.pos) <= 7 && rand() < 0.4 + st.risk / 2) return can('posojilo');
    if (can('zastava') && me.coins < price(s) && me.coins + 13 >= price(s) * 2 && s.round < s.rounds && rand() < 0.2 + st.risk * 0.4) return can('zastava');
    if (can('slepi') && ahead(s, me.pos) > 8 && rand() < 0.25 + st.risk * 0.5) return can('slepi');
    if (can('napoved') && rand() < st.risk * 0.5) return best(list.filter(a => a.offer === 'napoved'), a => s.players[a.target].wins + rand() * 2);
    if (can('nase') && rand() < st.risk * 0.7) return can('nase');
    if (can('dvojno') && rand() < st.risk * 0.7) return can('dvojno');
    return can('ne');
  }
  if (s.phase === 'duel') { const pl = standings(s); return best(list, a => s.players[a.target].coins / 5 + 4 * (1 - (pl[a.target] - 1) / (pl.length - 1)) * st.spite + rand() * 2); }
  if (s.phase === 'power') return best(list, a => { const n = act(s, a).state; n.rule = null; return outlook(n, id, st.spite) + rand() * 5; });
  return list[0];
}
function best(list, f) { let b = list[0], m = -Infinity; for (const a of list) { const v = f(a); if (v > m) { m = v; b = a; } } return b; }
