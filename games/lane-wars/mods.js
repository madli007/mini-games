// LANE WARS — mods.js: spremembe pravil { target, stat, mul | add } za eno stran, razrešene ob createState in shranjene v stanju.
import { RULES, UNITS, TOWERS, SPECIALS } from './balance.js';

/* target: id enote, stolpa ali posebnega napada · 'enote' | 'stolpi' | 'napadi' · razred ('pehota' …) · 'doba:2' (enote dobe) · 'pravila' (RULES).
   mul je v odstotkih (110 = +10 %), add se prišteje po množenju. Lastnost enote: stat 'traits.scit'. */
const hits = (target, id, d, group) => target === id || target === group || (group === 'enote' && (target === d.cls || target === 'doba:' + d.era));

function change(obj, stat, m) {
  const path = stat.split('.'), key = path.pop();
  let o = obj;
  for (const p of path) o = o[p] = { ...o[p] };
  if (typeof o[key] !== 'number' && !path.length) return false;
  o[key] = Math.max(0, Math.floor((o[key] || 0) * (m.mul ?? 100) / 100) + (m.add || 0));
  return true;
}

/** Vrne samo spremenjene zapise: { u: { id: enota }, w: { id: stolp }, x: { id: napad }, r: { pravilo: vrednost } }. */
export function resolveMods(mods = []) {
  const def = { u: {}, w: {}, x: {}, r: {} };
  for (const m of mods) {
    let used = false;
    if (m.target === 'pravila') {
      if (typeof RULES[m.stat] === 'number') { const o = { [m.stat]: def.r[m.stat] ?? RULES[m.stat] }; change(o, m.stat, m); def.r[m.stat] = o[m.stat]; used = true; }
    } else for (const [k, table, group] of [['u', UNITS, 'enote'], ['w', TOWERS, 'stolpi'], ['x', SPECIALS, 'napadi']]) {
      for (const id in table) {
        if (!hits(m.target, id, table[id], group)) continue;
        const o = { ...(def[k][id] || table[id]) };
        if (change(o, m.stat, m)) { def[k][id] = o; used = true; }
      }
    }
    if (!used) throw new Error(`Neveljavna sprememba pravil: ${m.target}.${m.stat}`);
  }
  return def;
}

// Pogled na številke ene strani (s = st.sides[i]).
export const unitOf = (s, id) => s.def.u[id] || UNITS[id];
export const towerOf = (s, id) => s.def.w[id] || TOWERS[id];
export const specialOf = (s, id) => s.def.x[id] || SPECIALS[id];
export const ruleOf = (s, key) => s.def.r[key] ?? RULES[key];
