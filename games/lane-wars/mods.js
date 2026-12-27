// LANE WARS — mods.js: spremembe pravil { target, stat, mul | add } za eno stran, razrešene ob createState in shranjene v stanju.
import { RULES, UNITS, TOWERS, SPECIALS, ERAS, TRAITS } from './balance.js';
import { FACTIONS } from './factions.js';

/* target: id enote, stolpa ali posebnega napada · 'enote' | 'stolpi' | 'napadi' · razred ('pehota' …) · 'doba:2' (enote dobe) · 'pravila' (RULES).
   Sprememba zamenjane enote velja tudi za enoto ljudstva na njenem mestu; enot drugih ljudstev stran nima in jih v stanju ni.
   mul je v odstotkih (110 = +10 %), add se prišteje po množenju. Lastnost enote: stat 'traits.scit'. */
const hits = (target, id, d, group) => target === id || (d.for && target === d.for) || target === group || (group === 'enote' && (target === d.cls || target === 'doba:' + d.era));

// Kaj simulacija res bere za vsako stran posebej. Vse drugo (dolžina steze, razmik, čas zaostritve in konca …) velja za obe in se tu zavrne.
export const SIDE_RULES = ['cap', 'queue', 'startGold', 'income', 'killGold', 'baseHp', 'evolveHp', 'classMul', 'eraBonus', 'xpTime', 'xpKill', 'xpLoss', 'xpBase', 'specialCd', 'slotCost', 'sell',
  'shieldReach', 'splash', 'fieldWait', 'fieldFill', 'pressureTower', 'pressureBase', 'smithGain', 'smithCost', 'mineGain', 'mineCost', 'mineUntil'];
const STATS = { u: ['cost', 'hp', 'dmg', 'cd', 'build', 'range', 'speed', ...Object.keys(TRAITS).map((t) => 'traits.' + t)], w: ['cost', 'dmg', 'cd', 'range', 'area'], x: ['dmg', 'speed', 'r', 'reach', 'every', 'ticks'] };
const calc = (v, m) => Math.max(0, Math.floor(v * (m.mul ?? 100) / 100) + (m.add || 0));

function change(obj, stat, m) {
  const path = stat.split('.'), key = path.pop();
  let o = obj;
  for (const p of path) o = o[p] = { ...o[p] };
  if (typeof o[key] !== 'number' && !(path.length && m.add)) return false;       // lastnost, ki je enota nima, se lahko samo doda
  o[key] = Math.max(key === 'every' ? 1 : 0, calc(o[key] || 0, m));
  return true;
}

/** Vrne samo spremenjene zapise: { u: { id: enota }, w: { id: stolp }, x: { id: napad }, r: { pravilo: vrednost } }. */
export function resolveMods(mods = [], faction = null) {
  const def = { u: {}, w: {}, x: {}, r: {} };
  for (const m of mods) {
    let used = false;
    if (m.target === 'pravila') {
      if (SIDE_RULES.includes(m.stat)) { const v = def.r[m.stat] ?? RULES[m.stat]; def.r[m.stat] = Array.isArray(v) ? v.map((x) => calc(x, m)) : calc(v, m); used = true; }
    } else for (const [k, table, group] of [['u', UNITS, 'enote'], ['w', TOWERS, 'stolpi'], ['x', SPECIALS, 'napadi']]) {
      if (!STATS[k].includes(m.stat)) continue;
      for (const id in table) {
        if (!hits(m.target, id, table[id], group)) continue;
        if (table[id].faction && table[id].faction !== faction) { used ||= m.target === id; continue; }
        const o = { ...(def[k][id] || table[id]) };
        if (change(o, m.stat, m)) { def[k][id] = o; used = true; }
      }
    }
    if (!used) throw new Error(`Neveljavna sprememba pravil: ${m.target}.${m.stat}`);
  }
  return def;
}

// Pogled na številke ene strani (s = st.sides[i]).
/** Enote, ki jih stran lahko pošilja v dobi (pehota, strelec, oklep, elita); ljudstvo ima na enem mestu svojo. */
export const unitsOf = (s, era = s.era) => (s.faction ? FACTIONS[s.faction].eras[era] : ERAS[era].units);
export const unitOf = (s, id) => s.def.u[id] || UNITS[id];
/** Številke enote na stezi: šef in karavana (a.as) imata svoje v s.posebne, vse druge iz ponudbe strani. */
export const defOf = (s, a) => (a.as ? s.posebne[a.as] : unitOf(s, a.u));
/** Prepovedi bitke za stran: 'stolpi', 'elita', 'napad', 'nalozbe' ali razred enote. */
export const banned = (s, what) => !!s.ban?.includes(what);
/** Ali ima stran pred seboj še kakšno dobo (bitka jo lahko omeji z maxEra)? */
export const hasNext = (s) => !!ERAS[s.era].next && s.era < (s.maxEra ?? ERAS.length);
export const towerOf = (s, id) => s.def.w[id] || TOWERS[id];
export const specialOf = (s, id) => s.def.x[id] || SPECIALS[id];
export const ruleOf = (s, key) => s.def.r[key] ?? RULES[key];
/** Dohodek na sekundo: osnova in rudnik, ki se ob zaostritvi izčrpa. */
export const incomeOf = (s, t = 0) => ruleOf(s, 'income')[s.era] + (t < ruleOf(s, 'mineUntil') ? ruleOf(s, 'mineGain') * s.mine : 0);

/** Številke strani z upoštevano kovačnico (s.mods ostanejo, kot so bile ob začetku). */
export function smithed(s) {
  const mul = (n) => 100 + n * ruleOf(s, 'smithGain');
  return resolveMods([...s.mods, ...Object.entries(s.smith).filter((x) => x[1]).flatMap(([target, n]) => ['hp', 'dmg'].map((stat) => ({ target, stat, mul: mul(n) })))], s.faction);
}
