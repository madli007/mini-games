/* OPTIKOVA HIŠA — room.js: stanje sobe in dejanja za katerokoli sobo; applyAction(soba, stanje, dejanje) → { state, events }.
   Pravilna je vrednost, ki ustreza vsem namigom uganke, zato posebej zapisane rešitve ni. Čas pride v dejanju: at = ms od začetka sobe. */
import { rngFrom } from './rng.js';
import { LOCK_TYPES, lockFull, lockOk, lockSet, lockSize, lockStart } from './locks.js';

export const V = 1, PAUSE_MS = 5000, MAX_FAILS = 3, MIN_VALUES = 100, HINTS = 3, EXIT = 'izhod';
export const LENSES = ['toplota', 'uv', 'rentgen', 'preteklost'];

/** Uganke, po katerih je namig viden (from je lahko tudi seznam); prazno = od začetka. */
export const clueAfter = c => [c.from].flat().filter(id => id !== 'start');
const clone = o => JSON.parse(JSON.stringify(o));
export const puzzleOf = (room, id) => room.puzzles.find(p => p.id === id);
export const itemOf = (room, id) => room.items.find(i => i.id === id);
/** Od kod je predmet: 'start' ali uganka, ki ga da. */
export const sourceOf = (room, item) => room.puzzles.find(p => p.gives?.includes(item))?.id || 'start';
/** Uganke, ki morajo biti rešene, preden je cilj (uganka ali izhod) na vrsti; predmet pomeni uganko, ki ga da. */
export const needsOf = (room, target) => (target === EXIT ? room.exit.needs : puzzleOf(room, target).needs)
  .map(n => (itemOf(room, n) ? sourceOf(room, n) : n)).filter(n => n !== 'start');
export const toolsOf = (room, target) => (target === EXIT ? room.exit.needs : puzzleOf(room, target).needs).filter(n => itemOf(room, n));
/** Vse uganke pred to, tudi posredno. */
export function before(room, target, seen = new Set()) {
  for (const n of needsOf(room, target)) if (!seen.has(n)) { seen.add(n); before(room, n, seen); }
  return seen;
}
/** Ime para leč: »uv+rentgen«, vedno v vrstnem redu LENSES. */
export const pairKey = list => LENSES.filter(l => list.includes(l)).join('+');
/** Ali soba za ti dve leči pripravi kaj več kot mešanico obeh pogledov. */
export const hasPair = (room, a, b) => a !== b && (room.pairs || []).some(p => p.includes(a) && p.includes(b));
/** Predmet, ki ga igralec obdrži v rokah do konca (steklo ali dvojno držalo). */
export const isKept = item => !!(item.lens || item.pair);
/** Dve leči se dasta zložiti: soba pozna pare in dvojno držalo je že v rokah (ali ga je igralec prinesel s seboj). */
export const canPair = (room, s) => !!room.pairs && !room.items.some(i => i.pair && s.items[i.id] === 'mesto');
/** Leče, brez katerih igralec vrednosti ključavnice sploh ne vidi (lock.sees). Niso namig in rešitve ne zožijo, uganka pa jih rabi. */
export const seesOf = p => p.lock.sees || [];
/** Izbire konca (room.exit.choice), ki v tem stanju obstajajo. Izbira s pogojem (needs: 'glass') pride šele s peto lečo v okvirju; prej je, kot da je ni. */
export const choicesOf = (room, s) => (room.exit.choice || []).filter(c => !c.needs || s[c.needs] === true);
/** Izbira konca z danim id ali null; soba brez izbire se konča kot vedno. */
export const choiceOf = (room, id, s) => choicesOf(room, s).find(c => c.id === id) || null;
/** Soba, v katero gre peta leča. */
export const takesGlass = room => !!room.exit.choice?.some(c => c.needs === 'glass');
/** Leče, ki jih igralec prinese s seboj (ostale najde v sobi kot predmete). */
export const ownLenses = room => room.lenses.filter(l => !room.items.some(i => i.lens === l));

/* ---------- pravila, ki jih mora izpolniti vsaka soba ---------- */
export function checkRoom(room) {
  const bad = [], ids = room.puzzles.map(p => p.id), names = room.items.map(i => i.id), all = [...ids, ...names];
  const say = (ok, m) => { if (!ok) bad.push(`${room.id}: ${m}`); };
  say(new Set([...all, EXIT, 'start']).size === all.length + 2, 'ponovljen id');
  for (const n of [...room.puzzles.flatMap(p => [...p.needs, ...(p.gives || [])]), ...room.exit.needs]) say(all.includes(n), `neznan pogoj ali predmet ${n}`);
  for (const l of [...room.lenses, ...room.puzzles.flatMap(p => p.uses)]) say(LENSES.includes(l) && room.lenses.includes(l), `leča ${l}`);
  for (const p of room.pairs || []) say(p.length === 2 && p[0] !== p[1] && p.every(l => room.lenses.includes(l)), `par ${p}`);
  if (bad.length) return bad;
  say(!room.exit.through || room.lenses.includes(room.exit.through), `izhod skozi ${room.exit.through}`);
  const ends = room.exit.choice;
  say(!ends || (ends.filter(c => !c.needs).length > 1 && ends.every(c => !c.needs || c.needs === 'glass') && new Set(ends.map(c => c.id)).size === ends.length && ends.every(c => c.id && c.label)), 'izbira konca');
  const holder = room.items.find(i => i.pair);
  for (const p of room.puzzles) {
    const prev = before(room, p.id);
    for (const c of p.clues) if (c.pair) {
      say(c.lenses.length === 2 && hasPair(room, ...c.lenses), `${p.id}/${c.id}: soba nima para ${c.lenses}`);
      say(!holder || sourceOf(room, holder.id) === 'start' || prev.has(sourceOf(room, holder.id)), `${p.id}/${c.id}: držalo pride prepozno`);
    }
    say(!prev.has(p.id), `${p.id} čaka samo nase`);
    say(LOCK_TYPES.includes(p.lock.type) && lockSize(p.lock) >= MIN_VALUES, `${p.id}: ključavnica ima premalo možnosti`);
    for (const c of p.clues) say(clueAfter(c).every(id => prev.has(id)), `${p.id}/${c.id}: namig pride po ključavnici`);
    const used = new Set([...p.clues.flatMap(c => c.lenses), ...seesOf(p)]);
    say(used.size === p.uses.length && p.uses.every(l => used.has(l)), `${p.id}: uses se ne ujema z namigi`);
    for (const l of p.uses) { const it = room.items.find(i => i.lens === l), src = it && sourceOf(room, it.id); say(!it || src === 'start' || prev.has(src), `${p.id}: leča ${l} pride prepozno`); }
  }
  return bad;
}
const checked = new WeakSet();

/** Vrednost ustreza vsem namigom uganke. */
export const isRight = (puzzle, value, data) => lockFull(puzzle.lock, value) && puzzle.clues.every(c => c.ok(value, data));

export function makeState(room, seed) {
  if (!checked.has(room)) { const bad = checkRoom(room); if (bad.length) throw new Error(bad.join('; ')); checked.add(room); }
  const data = room.vary(seed), r = rngFrom(`zacetek:${room.id}:${seed}`), zero = v => Object.fromEntries(room.puzzles.map(p => [p.id, v]));
  const values = Object.fromEntries(room.puzzles.map(p => {
    let v, n = 0;
    do v = p.start && !n ? p.start(data) : lockStart(p.lock, r); while (isRight(p, v, data) && ++n < 50);      // začetna lega ni nikoli rešena
    return [p.id, v];
  }));
  return {
    v: V, rv: room.v || 1, room: room.id, seed, data, values, solved: [], done: false,
    items: Object.fromEntries(room.items.map(i => [i.id, 'mesto'])),                       // mesto → inv → uganka ali izhod
    lenses: ownLenses(room), fails: zero(0), until: zero(0), hints: { ...zero(0), [EXIT]: 0 }, ...(room.exit.choice ? { end: null } : {}), ...(takesGlass(room) ? { glass: false } : {}),
  };
}

/* ---------- poizvedbe ---------- */
export const isSolved = (s, id) => s.solved.includes(id);
const reached = (room, s, target) => needsOf(room, target).every(n => isSolved(s, n));
export const isOpen = (room, s, id) => !s.done && (id === EXIT || !!puzzleOf(room, id)) && (id === EXIT ? reached(room, s, EXIT) : !isSolved(s, id) && reached(room, s, id));
/** Vse uganke, ki se jih ta trenutek da rešiti; izhod, ko je vse zanj pripravljeno. */
export const open = (room, s) => [...room.puzzles.map(p => p.id), EXIT].filter(id => isOpen(room, s, id));
export const inventory = s => Object.keys(s.items).filter(i => s.items[i] === 'inv');
export const canTake = (room, s, item) => s.items[item] === 'mesto' && (sourceOf(room, item) === 'start' || isSolved(s, sourceOf(room, item)));
/** Predmet, ki ga ključavnica ali izhod še pogreša (ali null). */
export const missing = (room, s, target) => toolsOf(room, target).find(i => s.items[i] !== target) || null;
/** Namigi, ki so skozi lečo (null = prosto oko) ali zloženi par [leča, leča] ta trenutek na voljo; prikaz izriše samo te.
    Namig s pair: true se vidi samo skozi svoj par, posamezna leča ga ne pokaže. */
export function visible(room, s, lens) {
  const on = [lens].flat().filter(Boolean);
  if (on.length > 1 && !canPair(room, s)) return [];
  const seen = c => (c.pair ? on.length === 2 && c.lenses.every(l => on.includes(l)) : on.length ? c.lenses.some(l => on.includes(l)) : !c.lenses.length);
  return room.puzzles.flatMap(p => p.clues.filter(c => seen(c) && clueAfter(c).every(id => isSolved(s, id))).map(c => `${p.id}/${c.id}`));
}
export const hintsFor = (room, s, id) => (id === EXIT ? room.exit : puzzleOf(room, id)).hints(s.data, s);
export const hintCount = s => Object.values(s.hints).reduce((a, b) => a + b, 0);
export const starsFor = n => (n === 0 ? 3 : n <= 2 ? 2 : 1);

/* ---------- dejanja ---------- */
/** Uganka, ki jo je zdaj mogoče premikati; sicer null in dogodek, zakaj ne. */
function ready(room, s, id, ev) {
  const p = puzzleOf(room, id);
  if (!p || isSolved(s, id)) return null;
  if (!reached(room, s, id)) { ev.push({ t: 'locked', id }); return null; }
  const item = missing(room, s, id);
  if (item) { ev.push({ t: 'missing', id, item }); return null; }
  return p;
}
function paused(s, id, at, ev) {
  if (!(at < s.until[id])) return false;
  ev.push({ t: 'paused', id, left: s.until[id] - at });
  return true;
}
/** Poskus. Dogodek »wrong« pove samo, da je narobe, ne pa, kaj. */
function attempt(p, s, at, ev) {
  if (isRight(p, s.values[p.id], s.data)) { s.fails[p.id] = 0; s.solved.push(p.id); ev.push({ t: 'solved', id: p.id }); return; }
  const n = ++s.fails[p.id];
  ev.push({ t: 'wrong', id: p.id, n });
  if (n >= MAX_FAILS) { s.fails[p.id] = 0; s.until[p.id] = at + PAUSE_MS; ev.push({ t: 'pause', id: p.id, ms: PAUSE_MS }); }
}

const DO = {
  /** { id, i, d | value }: premik enega dela ključavnice; order: { id, i } pritisne tipko, { id } pobriše vnos;
      pour: { id, i, value } pretoči iz soda i v sod value, { id } vrne vse na začetek. */
  set(room, s, a, ev) {
    const p = ready(room, s, a.id, ev), auto = p?.lock.type === 'order';
    if (!p || (auto && (!Number.isFinite(a.at) || paused(s, a.id, a.at, ev)))) return;
    const v = lockSet(p.lock, s.values[a.id], a);
    if (!v) return;
    s.values[a.id] = v;
    ev.push({ t: 'set', id: a.id, ...(a.i === undefined ? {} : { i: a.i }) });
    if (auto && lockFull(p.lock, v)) { attempt(p, s, a.at, ev); if (!isSolved(s, a.id)) s.values[a.id] = []; }
  },
  try(room, s, a, ev) {
    const p = Number.isFinite(a.at) && ready(room, s, a.id, ev);
    if (!p || paused(s, a.id, a.at, ev)) return;
    if (!lockFull(p.lock, s.values[a.id])) ev.push({ t: 'incomplete', id: a.id }); else attempt(p, s, a.at, ev);
  },
  take(room, s, { item }, ev) {
    if (!itemOf(room, item) || !canTake(room, s, item)) return;
    const { lens } = itemOf(room, item);
    s.items[item] = isKept(itemOf(room, item)) ? 'leca' : 'inv';
    if (lens && !s.lenses.includes(lens)) s.lenses = room.lenses.filter(l => l === lens || s.lenses.includes(l));
    ev.push({ t: 'take', item, ...(lens ? { lens } : {}) });
  },
  use(room, s, { item, on }, ev) {
    if (!(on === EXIT || puzzleOf(room, on)) || !toolsOf(room, on).includes(item) || s.items[item] === on) return;
    if (s.items[item] !== 'inv') { ev.push({ t: 'missing', id: on, item }); return; }
    s.items[item] = on; ev.push({ t: 'use', item, on });
  },
  /** level (neobvezno): kateri namig hočem; če ga je medtem odprl že kdo drug, naslednjega ne porabi. */
  hint(room, s, { id, level }, ev) {
    if (!isOpen(room, s, id) || s.hints[id] >= HINTS || (level !== undefined && level !== s.hints[id] + 1)) return;
    ev.push({ t: 'hint', id, level: ++s.hints[id] });
  },
  /** Peta leča v okvir: ko je pot do izhoda rešena. Ali jo igralec ima, ve njegova naprava (drobci so v napredku). */
  glass(room, s, a, ev) {
    if (!takesGlass(room) || s.glass || !reached(room, s, EXIT)) return;
    s.glass = true; ev.push({ t: 'glass' });
  },
  /** V sobi z izbiro konca rabi še { choice }; brez veljavne se soba ne konča (»choose«). */
  exit(room, s, a, ev) {
    if (s.done) return;
    if (!reached(room, s, EXIT)) { ev.push({ t: 'locked', id: EXIT }); return; }
    const item = missing(room, s, EXIT);
    if (item) { ev.push({ t: 'missing', id: EXIT, item }); return; }
    if (room.exit.choice) {
      if (!choiceOf(room, a.choice, s)) { ev.push({ t: 'choose' }); return; }
      s.end = a.choice;
    }
    s.done = true; ev.push({ t: 'end' });
  },
};

export function applyAction(room, state, action) {
  const s = clone(state), events = [];
  if (!s.done && Object.hasOwn(DO, action.t)) DO[action.t](room, s, action, events);
  return { state: s, events };
}

/* ---------- shranjeno stanje ---------- */
/** Preveri shranjeno stanje (tuj vnos) in podatke sobe izračuna znova; null, če je pokvarjeno ali iz druge različice. */
export function restoreState(room, raw) {
  try {
    if (raw.v !== V || raw.room !== room.id || raw.rv !== (room.v || 1) || !['string', 'number'].includes(typeof raw.seed)) return null;
    const s = makeState(room, raw.seed), num = (v, max = 1e12) => { if (!(Number.isFinite(v) && v >= 0 && v <= max)) throw new Error('število'); return v; };
    for (const id of raw.solved) { if (!isOpen(room, s, id) || id === EXIT) return null; s.solved.push(id); }       // vrstni red mora biti mogoč
    for (const p of room.puzzles) {
      if (!lockOk(p.lock, raw.values[p.id]) || (isSolved(s, p.id) && !isRight(p, raw.values[p.id], s.data))) return null;
      s.values[p.id] = raw.values[p.id]; s.fails[p.id] = num(raw.fails[p.id], MAX_FAILS); s.until[p.id] = num(raw.until[p.id]);
    }
    for (const id of Object.keys(s.hints)) s.hints[id] = num(raw.hints[id], HINTS);
    for (const i of room.items) {
      const at = raw.items[i.id], used = at === EXIT || room.puzzles.some(p => p.id === at);
      if (at !== 'mesto' && !canTake(room, s, i.id)) return null;
      if (!(at === 'mesto' || at === (isKept(i) ? 'leca' : 'inv') || (used && toolsOf(room, at).includes(i.id)))) return null;
    }
    s.items = Object.fromEntries(room.items.map(i => [i.id, raw.items[i.id]]));
    if (s.solved.some(id => missing(room, s, id))) return null;
    s.lenses = room.lenses.filter(l => ownLenses(room).includes(l) || room.items.some(i => i.lens === l && s.items[i.id] === 'leca'));
    if (takesGlass(room)) { s.glass = raw.glass === true; if (s.glass && !reached(room, s, EXIT)) return null; }      // starejši zapis polja nima
    s.done = raw.done === true;
    if (room.exit.choice) { if (s.done ? !choiceOf(room, raw.end, s) : raw.end !== null) return null; s.end = raw.end; }
    return clone(s);
  } catch { return null; }
}
