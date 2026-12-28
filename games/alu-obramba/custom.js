/* =====================================================================
   ALU OBRAMBA — custom.js: nivoji igralcev (čista logika, testi): čiščenje zapisa, napake v slovenščini,
   pretvorba v nivo simulacije, odtis, začetno stanje in preizkus z avtopilotom.
   Zapis D (vrstice in stolpci od 1, kot v levels/*.json):
     { v, name, desc, diff 1–5, tags, world, size 5–7, rows, water, sky, start, given|null, ban, slots, noMowers,
       mod, goal, seed, pre [[stroj, r, c, delež moči?]], heaps, rust, closed [[r, c]], waves [{ t, e, big?, pool?, pts? }] }
   Zapis nikoli ne vsebuje množiteljev: te doda toSim iz modifikatorja, zato jih tuj zapis ne more ponarediti.
   ===================================================================== */
import { B, HZ } from './balance.js';
import { UNITS, UNIT_IDS, isAttacker } from './units.js';
import { ENEMIES, ENEMY_IDS } from './enemies.js';
import { GOALS, TERRAINS, allowedUnits, validateLevel } from './level.js';
import { MODS, buildWaves } from './daily.js';
import { parseItem } from './waves.js';
import { createState, step, canPlaceAt, needsBase, baseAt, addUnit } from './sim.js';
import { createAutopilot, chooseLoadout } from './autopilot.js';
import { seedOf, make } from './rng.js';

export const LIMITS = { waves: 40, time: 900, items: 24, count: 12, enemies: 250, pts: 60, name: 40, desc: 160, tags: 3, start: 2000, slots: 10, json: 9000, steps: 25 * 60 * HZ };
export const TAGS = ['hitro', 'dolgo', 'za začetnike', 'uganka', 'varčevanje', 'naval', 'vodno', 'nočno', 'smešno', 'brutalno'];
export const DIFFS = ['', 'Malica', 'Lahek', 'Srednji', 'Težek', 'Brutalen'];
/** Cilji, ki so v običajnem nivoju smiselni: [privzeto, najmanj, največ, korak]. */
export const GOAL_N = { kinds: [4, 1, 10, 1], units: [15, 1, 60, 1], ingots: [300, 25, 2000, 25], time: [180, 30, 900, 10], noOnce: null };
/** Rjavci, ki jih urejevalnik ponudi (kolos je šef: samo na strehi in samo eden). */
export const FOES = ENEMY_IDS;

const int = (v, a, b, d) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.max(a, Math.min(b, Math.round(+v))) : d);
const text = (s, n) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').slice(0, n) : '');
const arr = v => (Array.isArray(v) ? v : []);
const uniq = a => [...new Set(a)];
const item = o => `${o.k}${o.n > 1 ? '*' + o.n : ''}${o.r >= 0 ? ':' + (o.r + 1) : ''}`;

/** Odprte vrste za želeno število vrst (1–7): do pet na sredini mreže, šest in sedem na večji mreži. */
export function rowsFor(n) {
  const size = Math.max(B.rows, n), a = Math.floor((size - n) / 2) + 1;
  return { size, rows: Array.from({ length: n }, (_, i) => a + i) };
}
export const newLevel = (o = {}) => cleanLevel({ name: '', world: 1, size: 5, rows: [1, 2, 3, 4, 5], sky: true, start: 100, slots: 6, seed: 'izmena',
  waves: [{ t: 25, e: ['rjavec'] }, { t: 50, e: ['rjavec*2'] }, { t: 80, e: ['celada', 'rjavec*2'], big: true }], ...o });

/** Tuj ali star zapis → veljavna oblika (neznano zavrže, števila omeji). Vsebinske napake javi problems. */
export function cleanLevel(raw) {
  const l = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const world = TERRAINS[l.world] ? +l.world : 1, size = int(l.size, B.rows, B.maxRows, B.rows);
  let rows = uniq(arr(l.rows).filter(r => Number.isInteger(r) && r >= 1 && r <= size)).sort((a, b) => a - b);
  if (!rows.length) rows = Array.from({ length: size }, (_, i) => i + 1);
  const ok = p => Array.isArray(p) && rows.includes(p[0]) && Number.isInteger(p[1]) && p[1] >= 1 && p[1] <= B.cols;
  const taken = new Set();
  /** Seznam polj brez prekrivanja: na polju je ena sama stvar. */
  const cells = a => arr(a).filter(p => ok(p) && !taken.has(p[0] + ',' + p[1]) && taken.add(p[0] + ',' + p[1])).map(p => [p[0], p[1]]);
  const pre = arr(l.pre).slice(0, 63).filter(p => Array.isArray(p) && UNIT_IDS.includes(p[0]) && ok(p.slice(1, 3)) && !taken.has(p[1] + ',' + p[2]) && taken.add(p[1] + ',' + p[2]))
    .map(([u, r, c, f]) => (Number.isFinite(f) && f < 1 ? [u, r, c, Math.max(0.1, Math.round(f * 10) / 10)] : [u, r, c]));
  const units = a => UNIT_IDS.filter(u => arr(a).includes(u));
  const g = l.goal, gn = g && Object.hasOwn(GOAL_N, g.type) ? GOAL_N[g.type] : undefined;
  const given = l.given ? units(l.given).slice(0, LIMITS.slots) : null;
  return {
    v: 1, name: text(l.name, LIMITS.name).trim(), desc: text(l.desc, LIMITS.desc).trim(), diff: int(l.diff, 1, 5, 3), tags: uniq(arr(l.tags).filter(t => TAGS.includes(t))).slice(0, LIMITS.tags),
    world, size, rows, water: world === 5 ? [] : uniq(arr(l.water ?? (TERRAINS[world].water || [])).filter(r => rows.includes(r))).sort((a, b) => a - b),
    sky: l.sky !== false, start: int(l.start, 0, LIMITS.start, B.startIngots), given, ban: given ? [] : units(l.ban), slots: int(l.slots, 1, LIMITS.slots, 6), noMowers: !!l.noMowers,
    mod: Object.hasOwn(MODS, l.mod || '') ? l.mod : '', goal: gn === undefined ? null : gn ? { type: g.type, n: int(g.n, gn[1], gn[2], gn[0]) } : { type: g.type },
    seed: text(l.seed, 24).trim() || 'izmena', pre, heaps: cells(l.heaps), rust: cells(l.rust), closed: cells(l.closed), waves: cleanWaves(l.waves),
  };
}
export function cleanWaves(a) {
  const byT = new Map();
  for (const w of arr(a).slice(0, 200)) {
    if (!w || typeof w !== 'object' || !Number.isFinite(w.t)) continue;
    const t = int(w.t, 1, LIMITS.time, 1), o = byT.get(t) || { t, m: new Map(), big: false, pool: [], pts: 0 };
    for (const s of arr(w.e).slice(0, 60)) {
      const it = typeof s === 'string' ? parseItem(s) : null;
      if (!it || !FOES.includes(it.k)) continue;
      if (it.k === 'kolos') it.r = 2;
      const key = it.k + ':' + it.r, n = it.k === 'kolos' ? 1 : Math.min(LIMITS.count, (o.m.get(key)?.n || 0) + Math.max(1, it.n));
      o.m.set(key, { ...it, n });
    }
    o.big ||= !!w.big;
    if (w.pool && w.pts > 0) { o.pool = FOES.filter(k => k !== 'kolos' && (o.pool.includes(k) || arr(w.pool).includes(k))); o.pts = int(w.pts, 1, LIMITS.pts, 1); }
    byT.set(t, o);
  }
  return [...byT.values()].sort((x, y) => x.t - y.t).slice(0, LIMITS.waves).map(o => ({ t: o.t, e: [...o.m.values()].slice(0, LIMITS.items).map(item), ...(o.big ? { big: true } : {}), ...(o.pool.length && o.pts ? { pool: o.pool, pts: o.pts } : {}) }));
}

/** Odtis vsebine (8 hex): ime, opis, težavnost in oznake ga ne spremenijo, zato dokaz zmage velja naprej. */
export function levelHash(D) {
  const { name, desc, diff, tags, ...shape } = cleanLevel(D);
  return seedOf(JSON.stringify(shape)).toString(16).padStart(8, '0');
}

/** Modifikator → polja nivoja simulacije (enako kot v dnevnem izzivu). */
const MOD_FX = {
  dvojni: () => ({ hpMul: 1.33, ingotMul: 2 }), dim: () => ({ fog: 4 }), naglica: () => ({ speedMul: 1.25 }), zidovi: () => ({ wallMul: 2, hpMul: 1.12 }),
  metalci: D => ({ ban: uniq([...D.ban, ...UNIT_IDS.filter(u => isAttacker(u) && !UNITS[u].lob)]) }),
  velikani: D => ({ waves: D.waves.map(w => (w.big ? { ...w, e: [...w.e, 'velikan'] } : w)) }),
};
/** Zapis → nivo za createState. */
export function toSim(raw) {
  const D = cleanLevel(raw);
  const L = {
    id: 'n-' + levelHash(D), name: D.name || 'Nivo brez imena', world: D.world, size: D.size, rows: D.rows, water: D.water, sky: D.sky, start: D.start, given: D.given, ban: D.ban,
    noMowers: D.noMowers, mod: D.mod, goal: D.goal, pre: D.pre, heaps: D.heaps, rust: D.rust, closed: D.closed, waves: D.waves,
    boss: D.waves.some(w => w.e.some(s => parseItem(s).k === 'kolos')), ...(MOD_FX[D.mod]?.(D) || {}),
  };
  if (L.goal === null) delete L.goal;
  return L;
}
/** Stroji, ki jih igralec na nivoju sme izbrati: vsi, ki na teren sodijo (tudi še zaklenjeni v kampanji), brez prepovedanih. */
export const unitsFor = D => allowedUnits(toSim(D), UNIT_IDS);
/** Začetno stanje: enako za vse, brez trajnih izboljšav iz skladišča. */
export const playState = (D, cards = null) => { const L = toSim(D); return createState(L, { seed: cleanLevel(D).seed, allowed: allowedUnits(L, UNIT_IDS), slots: cleanLevel(D).slots, cards }); };

/** Koliko rjavcev je napisanih (brez naključnega dela) in kje. */
const foesOf = D => D.waves.flatMap(w => [...w.e.map(s => ({ ...parseItem(s), t: w.t })), ...(w.pool || []).map(k => ({ k, n: 1, r: -1, t: w.t }))]);
const clock = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

/**
 * Zakaj nivoja (še) ni mogoče igrati. Prazen seznam = v redu.
 * @returns {string[]} stavki za igralca
 */
export function problems(raw) {
  const D = cleanLevel(raw), err = [], say = m => { if (!err.includes(m)) err.push(m); };
  const dry = D.rows.filter(r => !D.water.includes(r)), foes = foesOf(D);
  if (!D.waves.length) say('Dodaj vsaj en val.');
  for (const w of D.waves) if (!w.e.length && !w.pool && !w.big) say(`Val ob ${clock(w.t)} je prazen.`);
  if (D.waves.length && !foes.length && !D.waves.some(w => w.big)) say('V valovih ni nobenega rjavca.');
  if (foes.reduce((s, f) => s + f.n, 0) > LIMITS.enemies) say(`Preveč rjavcev: največ ${LIMITS.enemies}.`);
  for (const f of foes) {
    const d = ENEMIES[f.k], wet = f.r >= 0 && D.water.includes(f.r + 1);
    if (f.r >= 0 && f.k !== 'kolos' && !D.rows.includes(f.r + 1)) say(`${d.name} (${clock(f.t)}) je v zaprti vrsti ${f.r + 1}.`);
    if (d.water && (f.r >= 0 ? !wet : !D.water.length)) say(`${d.name} potrebuje vrsto z vodo.`);
    if (d.land && (f.r >= 0 ? wet : !dry.length)) say(`${d.name} ne more v vodo.`);
  }
  const bosses = foes.filter(f => f.k === 'kolos').length;
  if (bosses > 1) say('Rjasti kolos je lahko samo eden.');
  if (bosses && (D.world !== 5 || D.rows.length !== 5 || D.size !== 5)) say('Rjasti kolos pride samo na Streho hale s petimi vrstami.');
  const units = unitsFor(D);
  if (D.given) {
    if (!D.given.length) say('V fiksnem naboru ni nobenega stroja.');
    for (const u of D.given) if (!units.includes(u)) say(`${UNITS[u].name} na tem terenu ali z modifikatorjem ne deluje.`);
  } else if (!units.length) say('Prepovedani so vsi stroji.');
  // začetni stroji: enako pravilo kot za igralca
  if (!err.length) {
    const st = createState({ ...toSim(D), pre: [], rust: [] }, { cards: [] }), any = allowedUnits({ ...toSim(D), ban: [] }, UNIT_IDS);
    for (const [u, r, c] of D.pre) {
      const base = UNITS[u].over || u, y = r - 1, x = c - 1;
      if (needsBase(st, y, x, base) && !baseAt(st, y, x)) addUnit(st, st.L.roof ? 'nosilec' : 'splav', y, x, true);
      if (!any.includes(u) || !canPlaceAt(st, y, x, base)) say(`${UNITS[u].name} ne more stati na polju ${r}/${c}.`);
      else addUnit(st, u, y, x, true);
    }
  }
  if (!err.length) for (const m of validateLevel(toSim(D))) say('Napaka v zapisu: ' + m);
  if (JSON.stringify(D).length > LIMITS.json) say('Nivo je prevelik. Združi ali izbriši nekaj valov.');
  return err;
}
/** Kaj manjka za objavo (poleg problems in dokaza zmage). */
export const nameProblem = D => (cleanLevel(D).name.length < 2 ? 'Daj nivoju ime (vsaj 2 znaka).' : '');

/** Naključni valovi iz nabora (gumb »Sestavi valove«). */
export const randomWaves = ({ seed, n, pool, level = 1 }) => buildWaves({ rnd: make('alu-urednik:' + seed), n, pool: uniq(['rjavec', ...pool.filter(k => k !== 'kolos' && k !== 'vodja')]), gap: 22, base: level, grow: 0.7 * level, first: 25 });

/** Poskusi avtopilota: različna naglica in malo drugačna izbira strojev. */
const TRIES = [{ every: 10 }, { every: 6 }, { every: 15 }, { every: 10, skip: 1 }, { every: 8, skip: 2 }, { every: 12, skip: 3 }];
/**
 * Preizkus z avtopilotom po kosih (generator: vsak yield je { i, of, f } za prikaz napredka).
 * Konča z { won, tries, of, stars, sec } — won: ali je kateri poskus uspel in v katerem.
 */
export function* probe(D, tries = TRIES.length) {
  const L = toSim(D), all = allowedUnits(L, UNIT_IDS), slots = cleanLevel(D).slots, of = Math.min(tries, TRIES.length);
  let far = 0;
  for (let i = 0; i < of; i++) {
    const { every, skip = 0 } = TRIES[i];
    let cards = null;
    if (!L.given) {
      const base = chooseLoadout(L, all, slots), out = base.filter((u, k) => !UNITS[u].make && !UNITS[u].base && k >= 2)[skip - 1];
      cards = skip && out ? chooseLoadout(L, all.filter(u => u !== out), slots) : base;
    }
    const st = playState(D, cards), ap = createAutopilot({ every });
    for (let k = 0; k < LIMITS.steps && !st.over; k++) { step(st, ap(st)); if (k % 600 === 599) yield { i: i + 1, of, f: st.clock / Math.max(1, st.total) }; }
    if (st.over?.won) return { won: true, tries: i + 1, of, sec: Math.round(st.step / HZ), mowers: st.stats.mowersUsed };
    far = Math.max(far, st.wi);
  }
  return { won: false, tries: of, of, far };
}
export function probeSync(D, tries) { const g = probe(D, tries); for (;;) { const { done, value } = g.next(); if (done) return value; } }
