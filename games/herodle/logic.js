/* =====================================================================
   HERODLE — čista logika (brez DOM-a), testirana v tests/herodle.js.

   Primerjava atributov je napisana DVAKRAT: tu in v supabase/games/herodle.sql
   (private.herodle_cmp). Da se ne razideta, tools/herodle-sql.mjs iz te datoteke
   generira tests/fixtures/herodle-compare.json, ki ga preverita test v Node in
   razvojni RPC herodle_compare.
   ===================================================================== */

import { rng as makeRng } from '../../shared/util.js';
import { ROSTER_V1, ROSTER_V2 } from './roster.js';
import { themeIds } from './seasons.js';

/** Dan uganke #1 (datum, ko je bila narejena 1. faza). */
export const EPOCH = '2026-11-22';

/* ------------------------------------------------------------------ */
/*  Dovoljene vrednosti atributov                                      */
/* ------------------------------------------------------------------ */

export const UNIVERSES = ['Marvel', 'DC'];
export const TEAMS = [
  'Avengers', 'Justice League', 'X-Men', 'Teen Titans', 'Guardians', 'Suicide Squad', 'Fantastic Four',
  'Defenders', 'Sinister Six', 'Bratovščina', 'Black Order', 'Hydra', 'Thunderbolts', 'Inhumans', 'Eternals',
  'X-Force', 'Justice Society', 'Green Lantern Corps', 'Rogues', 'Legion of Doom', 'Batova družina',
  'Young Avengers',
];
export const SPECIES = ['Človek', 'Bog', 'Polbog', 'Vesoljec', 'Atlantid', 'Eternal', 'Android', 'Mutant', 'Simbiot', 'Inhuman', 'Demon', 'Drugo'];
export const ORIGINS = ['Tehnologija', 'Božanski', 'Nesreča', 'Magija', 'Rojen', 'Zelišče', 'Trening', 'Serum', 'Kozmično', 'Brez'];
export const GENDERS = ['M', 'Ž', 'Drugo'];
export const ALIGNMENTS = ['Junak', 'Zlobec', 'Antijunak'];
/** Kje je lik prvič nastopil v MCU (prompt 41). */
export const MEDIUMS = ['film', 'disney+', 'netflix'];
export const MEDIUM_LABEL = { film: 'film', 'disney+': 'Disney+', netflix: 'Netflix' };
/** Prepoznavnost: 1 pozna skoraj vsak, ki je videl nekaj filmov · 2 oboževalec · 3 poznavalec. */
export const FAMES = [1, 2, 3];
export const FAME_LABEL = { 1: 'znan vsem', 2: 'za oboževalce', 3: 'za poznavalce' };

/** Kratka imena ekip za ozke celice (telefon). */
export const TEAM_SHORT = {
  'Avengers': 'Aveng.', 'Justice League': 'JL', 'X-Men': 'X-Men', 'Teen Titans': 'Titans', 'Guardians': 'Guard.',
  'Suicide Squad': 'Suicide', 'Fantastic Four': 'FF', 'Defenders': 'Defend.', 'Sinister Six': 'Sin. 6', 'Bratovščina': 'Brat.',
  'Black Order': 'B. Order', 'Hydra': 'Hydra', 'Thunderbolts': 'T-bolts', 'Inhumans': 'Inhum.', 'Eternals': 'Etern.',
  'X-Force': 'X-Force', 'Justice Society': 'JSA', 'Green Lantern Corps': 'GLC', 'Rogues': 'Rogues',
  'Legion of Doom': 'LoD', 'Batova družina': 'Bat-dr.', 'Young Avengers': 'Y. Aveng.',
};
/** Kratice vrednosti za ozke celice (telefon). */
export const VALUE_SHORT = {
  'Vesoljec': 'Vesolj.', 'Atlantid': 'Atlant.', 'Inhuman': 'Inhum.',
  'Tehnologija': 'Tehnol.', 'Božanski': 'Božan.', 'Kozmično': 'Kozm.', 'Antijunak': 'Antij.',
};
const sv = v => VALUE_SHORT[v] || v;

/** Stolpci Klasike (vrstni red v tabeli). */
export const ATTRS = [
  { key: 'universe', label: 'Univerzum', icon: '🌌' },
  { key: 'team', label: 'Ekipa', icon: '👥' },
  { key: 'species', label: 'Vrsta', icon: '🧬' },
  { key: 'origin', label: 'Izvor moči', icon: '⚡' },
  { key: 'gender', label: 'Spol', icon: '⚧' },
  { key: 'year', label: 'Prvi strip', icon: '📅' },
  { key: 'side', label: 'Stran', icon: '⚖️' },
];

/** Načini (bazeni) Klasike. 2. faza doda emoji, kostum, dosje. */
export const POOLS = [
  { id: 'klasika', label: 'Mešano', short: 'Mešano' },
  { id: 'klasika-mcu', label: 'Samo MCU', short: 'MCU' },
  { id: 'klasika-dc', label: 'Samo DC', short: 'DC' },
];
export const POOL_IDS = POOLS.map(p => p.id);
export const poolLabel = mode => POOLS.find(p => p.id === mode)?.label || mode;

/** Obvezna polja lika. */
export const REQUIRED = ['id', 'name', 'aliases', 'alterEgo', 'universe', 'teams', 'species', 'origins', 'gender', 'firstComic',
  'alignment', 'inMcu', 'actors', 'firstFilm', 'home', 'nemesis', 'color', 'unsure', 'mcuDebut', 'medium', 'fame'];

/**
 * Napake v podatkih lika (prazno = v redu).
 * @param {any} h
 * @returns {string[]}
 */
export function validateHero(h) {
  const err = [];
  for (const k of REQUIRED) if (!(k in h)) err.push(`manjka ${k}`);
  if (!/^[a-z0-9-]{2,40}$/.test(h.id || '')) err.push('neveljaven id');
  if (typeof h.name !== 'string' || h.name.length < 2) err.push('ime');
  if (!Array.isArray(h.aliases)) err.push('aliases');
  if (h.alterEgo !== null && typeof h.alterEgo !== 'string') err.push('alterEgo');
  if (!UNIVERSES.includes(h.universe)) err.push('universe ' + h.universe);
  if (!Array.isArray(h.teams) || h.teams.some(t => !TEAMS.includes(t)) || new Set(h.teams).size !== h.teams.length) err.push('teams ' + h.teams);
  if (!SPECIES.includes(h.species)) err.push('species ' + h.species);
  if (!Array.isArray(h.origins) || !h.origins.length || h.origins.some(o => !ORIGINS.includes(o))
    || (h.origins.includes('Brez') && h.origins.length > 1) || new Set(h.origins).size !== h.origins.length) err.push('origins ' + h.origins);
  if (!GENDERS.includes(h.gender)) err.push('gender ' + h.gender);
  if (!Number.isInteger(h.firstComic) || h.firstComic < 1930 || h.firstComic > 2026) err.push('firstComic');
  if (!ALIGNMENTS.includes(h.alignment)) err.push('alignment ' + h.alignment);
  if (typeof h.inMcu !== 'boolean') err.push('inMcu');
  if (h.inMcu && h.universe !== 'Marvel') err.push('inMcu samo za Marvel');
  if (!Array.isArray(h.actors) || h.actors.some(a => typeof a !== 'string' || !a)) err.push('actors');
  if (h.firstFilm !== null && (!Number.isInteger(h.firstFilm) || h.firstFilm < 1940 || h.firstFilm > 2030)) err.push('firstFilm');
  if (typeof h.home !== 'string' || !h.home) err.push('home');
  if (h.nemesis !== null && typeof h.nemesis !== 'string') err.push('nemesis');
  if (!/^#[0-9a-f]{6}$/i.test(h.color || '')) err.push('color');
  if (!Array.isArray(h.unsure) || h.unsure.some(u => !REQUIRED.includes(u))) err.push('unsure');
  if (h.mcuDebut !== null && (!Number.isInteger(h.mcuDebut) || h.mcuDebut < 2008 || h.mcuDebut > 2026)) err.push('mcuDebut');
  if (h.medium !== null && !MEDIUMS.includes(h.medium)) err.push('medium ' + h.medium);
  if (h.inMcu !== (h.mcuDebut !== null) || h.inMcu !== (h.medium !== null)) err.push('inMcu ⇔ mcuDebut in medium');
  if (!FAMES.includes(h.fame)) err.push('fame');
  return err;
}

/** Ključ sedmih atributov (dva lika z enakim ključem v Klasiki nista ločljiva). */
export function attrKey(h) {
  return [h.universe, h.teams[0] || '', h.species, [...h.origins].sort().join('+'), h.gender, h.firstComic, h.alignment].join('|');
}

/** Liki v bazenu načina. */
export function poolHeroes(mode, heroes) {
  if (mode === 'klasika-mcu') return heroes.filter(h => h.inMcu);
  if (mode === 'klasika-dc') return heroes.filter(h => h.universe === 'DC');
  return heroes.slice();
}
export function inPool(mode, hero) {
  return !!hero && (mode === 'klasika-mcu' ? hero.inMcu : mode === 'klasika-dc' ? hero.universe === 'DC' : true);
}

/* ------------------------------------------------------------------ */
/*  Primerjava                                                         */
/* ------------------------------------------------------------------ */

const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
const overlaps = (a, b) => a.some(x => b.includes(x));

/**
 * Primerjaj ugibani lik s skritim. 'g' zeleno, 'y' rumeno, 'r' rdeče.
 * dir: 'up' = skriti je kasnejši, 'down' = zgodnejši, null = isto leto.
 * ISTA pravila kot private.herodle_cmp v SQL.
 */
export function compare(guess, target, { mcu = false, dc = false } = {}) {
  const eq = (a, b) => (a === b ? 'g' : 'r');
  const ga = guess.teams[0] || '', ta = target.teams[0] || '';
  const team = ga === ta ? 'g' : overlaps(guess.teams, target.teams) ? 'y' : 'r';
  const origin = sameSet(guess.origins, target.origins) ? 'g' : overlaps(guess.origins, target.origins) ? 'y' : 'r';
  const d = target.firstComic - guess.firstComic;
  return {
    universe: eq(guess.universe, target.universe),
    team,
    species: eq(guess.species, target.species),
    origin,
    gender: eq(guess.gender, target.gender),
    year: d === 0 ? 'g' : Math.abs(d) <= 10 ? 'y' : 'r',
    dir: d > 0 ? 'up' : d < 0 ? 'down' : null,
    side: eq(guess.alignment, target.alignment),
    ...(mcu ? debutCmp(guess, target) : {}),
    ...(dc ? filmCmp(guess, target) : {}),
  };
}

/** Možnosti primerjave za bazen (Samo MCU → debi, Samo DC → prvi film). */
export const cmpOpts = mode => ({ mcu: mode === 'klasika-mcu', dc: mode === 'klasika-dc' });

/**
 * Samo DC: »Prvi film« (firstFilm; null = lik še ni bil v kino filmu → ✗). Zeleno = isto leto ali oba brez filma,
 * rumeno ±2 leti, puščica fdir. ISTO kot private.herodle_cmp_mode v SQL.
 */
function filmCmp(guess, target) {
  const a = guess.firstFilm ?? null, b = target.firstFilm ?? null;
  if (a == null || b == null) return { film: a == null && b == null ? 'g' : 'r', fdir: null };
  const d = b - a;
  return { film: d === 0 ? 'g' : Math.abs(d) <= 2 ? 'y' : 'r', fdir: d > 0 ? 'up' : d < 0 ? 'down' : null };
}

/** Samo MCU: »Debi v MCU« (zeleno točno, rumeno ±2 leti) in puščica ddir (kot pri prvem stripu). */
function debutCmp(guess, target) {
  if (guess.mcuDebut == null || target.mcuDebut == null) return { debut: 'r', ddir: null };
  const d = target.mcuDebut - guess.mcuDebut;
  return { debut: d === 0 ? 'g' : Math.abs(d) <= 2 ? 'y' : 'r', ddir: d > 0 ? 'up' : d < 0 ? 'down' : null };
}

/** Stolpec »Debi v MCU« (samo bazen Samo MCU). */
export const DEBUT_ATTR = { key: 'debut', label: 'Debi v MCU', icon: '🎬' };
/** Stolpec »Prvi film« (samo bazen Samo DC). */
export const FILM_ATTR = { key: 'film', label: 'Prvi film', icon: '🎞️' };
/**
 * Stolpci tabele za bazen. Samo MCU / Samo DC: brez Univerzuma (vedno isti) in z »Debi v MCU« /
 * »Prvi film« za prvim stripom = 7 stolpcev. Primerjava in deljenje Univerzum še vedno vsebujeta.
 */
export function attrsFor(mode) {
  const extra = mode === 'klasika-mcu' ? DEBUT_ATTR : mode === 'klasika-dc' ? FILM_ATTR : null;
  if (!extra) return ATTRS;
  const out = ATTRS.filter(a => a.key !== 'universe');
  out.splice(out.findIndex(a => a.key === 'year') + 1, 0, extra);
  return out;
}

/** Število zelenih celic v rezultatu. */
export const greens = r => ATTRS.filter(a => r[a.key] === 'g').length;
/** Ali je rezultat popoln (vse zeleno). */
export const allGreen = r => greens(r) === ATTRS.length;

/** Prikazna vrednost atributa lika. short = za ozke celice. */
export function attrValue(h, key, short = false) {
  switch (key) {
    case 'universe': return h.universe;
    case 'team': {
      const t = h.teams[0];
      if (!t) return 'Brez';
      return (short ? TEAM_SHORT[t] || t : t) + (h.teams.length > 1 ? ` +${h.teams.length - 1}` : '');
    }
    case 'species': return short ? sv(h.species) : h.species;
    case 'origin': return short ? sv(h.origins[0]) + (h.origins.length > 1 ? ` +${h.origins.length - 1}` : '') : h.origins.join(' + ');
    case 'gender': return short ? h.gender : ({ M: 'Moški', Ž: 'Ženska', Drugo: 'Drugo' })[h.gender];
    case 'year': return String(h.firstComic);
    case 'side': return short ? sv(h.alignment) : h.alignment;
    case 'debut': return h.mcuDebut == null ? '—' : String(h.mcuDebut);
    case 'film': return h.firstFilm == null ? '✗' : String(h.firstFilm);
    default: return '';
  }
}

/**
 * Težki način: vsak poskus mora biti skladen z VSEMI zelenimi namigi doslej.
 * Preverja se samo iz prejšnjih poskusov (lik + rezultat), zato deluje v obeh adapterjih.
 * @param {{hero:any, result:any}[]} history
 * @param {any} cand
 * @returns {string|null} razlog zavrnitve ali null
 */
export function hardModeViolation(history, cand) {
  for (const { hero, result } of history) {
    if (!hero || !result) continue;
    if (result.universe === 'g' && cand.universe !== hero.universe) return `Univerzum mora biti ${hero.universe}.`;
    if (result.team === 'g' && (cand.teams[0] || '') !== (hero.teams[0] || '')) return `Glavna ekipa mora biti ${hero.teams[0] || 'Brez'}.`;
    if (result.species === 'g' && cand.species !== hero.species) return `Vrsta mora biti ${hero.species}.`;
    if (result.origin === 'g' && !sameSet(cand.origins, hero.origins)) return `Izvor moči mora biti ${hero.origins.join(' + ')}.`;
    if (result.gender === 'g' && cand.gender !== hero.gender) return `Spol mora biti ${attrValue(hero, 'gender')}.`;
    if (result.year === 'g' && cand.firstComic !== hero.firstComic) return `Prvi strip mora biti iz leta ${hero.firstComic}.`;
    if (result.side === 'g' && cand.alignment !== hero.alignment) return `Stran mora biti ${hero.alignment}.`;
    if (result.debut === 'g' && cand.mcuDebut !== hero.mcuDebut) return `Debi v MCU mora biti iz leta ${hero.mcuDebut}.`;
    if (result.film === 'g' && (cand.firstFilm ?? null) !== (hero.firstFilm ?? null)) return hero.firstFilm == null ? 'Lik ne sme imeti kino filma.' : `Prvi film mora biti iz leta ${hero.firstFilm}.`;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Datumi in številka uganke                                          */
/* ------------------------------------------------------------------ */

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const dayNum = date => { const [y, m, d] = date.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
export function addDays(date, n) {
  const t = new Date((dayNum(date) + n) * 864e5);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}
export const daysBetween = (a, b) => dayNum(b) - dayNum(a);
export function isValidDate(s) { return DATE_RE.test(s || '') && addDays(s, 0) === s; }
/** Številka uganke: EPOCH = #1. */
export const puzzleNumber = date => daysBetween(EPOCH, date) + 1;

/* ------------------------------------------------------------------ */
/*  Težavnost tedna 🌶️ (od ROSTER_V2_FROM)                             */
/* ------------------------------------------------------------------ */

/**
 * Od tega dne velja 2. različica razporeda (novi liki, težavnost tedna). Dnevi PRED njim
 * (offline) uporabljajo zamrznjen ROSTER_V1 iz roster.js in se nikoli ne spremenijo.
 */
export const ROSTER_V2_FROM = '2026-11-29';

/**
 * Od tega dne velja 3. različica razporeda (prompt 71): rahla prednost likom teme meseca. Liki dneva V2 (do vključno
 * 29. 12. 2026) so zamrznjeni v ROSTER_V2, zato jih ne spremenijo niti novi liki niti popravki podatkov.
 */
export const ROSTER_V3_FROM = '2026-12-30';
/** Delež dni (na način), ko imajo liki teme prednost med kandidati z enako razdaljo prepoznavnosti (= private.herodle_fill). */
export const SEASON_SHARE = 0.35;

/** Dan v tednu za 'YYYY-MM-DD' (0 = nedelja … 6 = sobota). */
export const weekday = date => ((dayNum(date) + 4) % 7 + 7) % 7;   // 1970-01-01 je bil četrtek
/** Prepoznavnost (fame), ki jo dan v tednu prednostno izbere: pon/tor 1 · sre/čet ≤ 2 · pet 2 · sob/ned 2–3. */
export const DAY_FAME = { 0: [2, 3], 1: [1], 2: [1], 3: [1, 2], 4: [1, 2], 5: [2], 6: [2, 3] };
export const dayFame = date => DAY_FAME[weekday(date)];
/** Težavnost dne (iz dneva v tednu, NE iz lika — ne izda ničesar): 1 lahko, 2 srednje, 3 težko; null pred V2. */
export function dayLevel(date) {
  if (!date || date < ROSTER_V2_FROM) return null;
  const w = weekday(date);
  return w === 1 || w === 2 ? 1 : w === 0 || w === 6 ? 3 : 2;
}
export const LEVELS = { 1: { chili: '🌶️', label: 'lahko' }, 2: { chili: '🌶️🌶️', label: 'srednje' }, 3: { chili: '🌶️🌶️🌶️', label: 'težko' } };
/** '🌶️🌶️ srednje' ali '' (pred V2). */
export const levelText = date => { const l = dayLevel(date); return l ? `${LEVELS[l].chili} ${LEVELS[l].label}` : ''; };
/** Razdalja prepoznavnosti do želje dne (0 = po pravilu). */
export const fameDist = (fame, want) => (want.includes(fame) ? 0 : Math.min(...want.map(w => Math.abs(w - fame))));
/** XP bonus za rešen dnevni način na težak dan (🌶️🌶️🌶️). */
export const XP_HARD_DAY = 5;

/* ------------------------------------------------------------------ */
/*  Offline razpored                                                   */
/*   V1 (pred ROSTER_V2_FROM): cikli brez ponovitev iz zamrznjenega      */
/*      ROSTER_V1 — algoritem je enak kot pred promptom 41.              */
/*   V2, V3 (od ROSTER_V2_FROM): dan za dnem po istih pravilih kot       */
/*      private.herodle_fill v SQL (okno, isti dan, težavnost tedna, od  */
/*      ROSTER_V3_FROM še tema meseca). Dnevi pred V3 so v ROSTER_V2.    */
/* ------------------------------------------------------------------ */

export const OFFLINE_ORIGIN = '2024-01-01';   // fiksen začetek ciklov (neodvisen od EPOCH)
const ORIGIN = OFFLINE_ORIGIN;
const memo = new Map();

function basePerm(mode, ids, cycle) {
  const key = `p|${mode}|${ids.length}|${cycle}`;
  if (memo.has(key)) return memo.get(key);
  const seed = addDays(ORIGIN, cycle * ids.length) + ':herodle:' + mode;
  const perm = makeRng(seed).shuffle(ids.slice());
  if (cycle > 0 && perm.length > 1) {
    const prev = basePerm(mode, ids, cycle - 1);
    if (perm[0] === prev[prev.length - 1]) [perm[0], perm[1]] = [perm[1], perm[0]];
  }
  memo.set(key, perm);
  return perm;
}

function simplePick(mode, ids, idx) {
  const n = ids.length;
  const cycle = Math.floor(idx / n);
  return basePerm(mode, ids, cycle)[idx - cycle * n];
}

/** Zaporedje mešanega bazena za cel cikel: brez ponovitev in (če gre) brez lika, ki je isti dan v MCU/DC. */
function mixedCycle(ids, mcuIds, dcIds, cycle) {
  const key = `m|${ids.length}|${mcuIds.length}|${dcIds.length}|${cycle}`;
  if (memo.has(key)) return memo.get(key);
  const n = ids.length;
  const rest = basePerm('klasika', ids, cycle).slice();
  const prevLast = cycle > 0 ? mixedCycle(ids, mcuIds, dcIds, cycle - 1)[n - 1] : null;
  const out = [];
  for (let pos = 0; pos < n; pos++) {
    const idx = cycle * n + pos;
    const taboo = new Set([simplePick('klasika-mcu', mcuIds, idx), simplePick('klasika-dc', dcIds, idx)]);
    if (pos === 0 && prevLast) taboo.add(prevLast);
    let i = rest.findIndex(id => !taboo.has(id));
    if (i < 0) i = 0;
    out.push(rest.splice(i, 1)[0]);
  }
  memo.set(key, out);
  return out;
}

/** V1: lik dneva iz zamrznjenega seznama (enako kot pred promptom 41). */
function v1HeroId(mode, date) {
  if (NEW_MODE_IDS.includes(mode)) throw new Error('date_too_early');
  const idx = daysBetween(ORIGIN, date);
  if (idx < 0) throw new Error('date_too_early');
  if (HINT_MODE_IDS.includes(mode)) {
    const n = ROSTER_V1.klasika.length;
    const cycle = Math.floor(idx / n);
    return hintCycle(mode, ROSTER_V1.klasika, cycle)[idx - cycle * n];
  }
  const ids = ROSTER_V1[mode];
  if (mode !== 'klasika') return simplePick(mode, ids, idx);
  const cycle = Math.floor(idx / ids.length);
  return mixedCycle(ids, ROSTER_V1['klasika-mcu'], ROSTER_V1['klasika-dc'], cycle)[idx - cycle * ids.length];
}

const hintMemo = new Map();
/**
 * V1, način z namigi: cikel brez ponovitev, ki se izogne liku, ki je isti dan
 * v Klasiki (vsi bazeni) ali v prejšnjem načinu z namigi.
 */
function hintCycle(mode, ids, cycle) {
  const key = `h|${mode}|${ids.length}|${cycle}`;
  if (hintMemo.has(key)) return hintMemo.get(key);
  const n = ids.length;
  const rest = basePerm(mode, ids, cycle).slice();
  const prevLast = cycle > 0 ? hintCycle(mode, ids, cycle - 1)[n - 1] : null;
  const before = HINT_MODE_IDS.slice(0, HINT_MODE_IDS.indexOf(mode));
  const out = [];
  for (let pos = 0; pos < n; pos++) {
    const d = addDays(ORIGIN, cycle * n + pos);
    const taboo = new Set([...POOL_IDS, ...before].map(m => v1HeroId(m, d)));
    if (pos === 0 && prevLast) taboo.add(prevLast);
    let i = rest.findIndex(id => !taboo.has(id));
    if (i < 0) i = 0;
    out.push(rest.splice(i, 1)[0]);
  }
  hintMemo.set(key, out);
  return out;
}

/** Vrstni red polnjenja načinov za en dan (ISTI kot v private.herodle_fill — ne spreminjaj). */
export const FILL_ORDER = ['klasika-mcu', 'klasika-dc', 'klasika', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta'];
/** Načini razporeda V2 (prompt 41) — nova načina prompta 67 se izberejo ZA njimi (V3), zato se ti ne spremenijo. */
export const FILL_ORDER_V2 = FILL_ORDER.slice(0, 6);
/**
 * Okno brez ponovitev v V2: min(n − 1, 120, ⌊0,7 · n⌋) dni za bazen z n liki (enako v SQL).
 * ⌊0,7 · n⌋ pusti dovolj izbire, da težavnost tedna velja skoraj vsak dan tudi v Samo DC.
 */
export const FILL_WINDOW = 120;
export const FILL_RATIO = 0.7;
export const fillWindow = n => Math.min(n - 1, FILL_WINDOW, Math.floor(n * FILL_RATIO));

/** Zamrznjen lik dneva V2 (ROSTER_V2_FROM … dan pred ROSTER_V3_FROM). */
const frozenV2 = (mode, date) => ROSTER_V2[mode][daysBetween(NEW_MODE_IDS.includes(mode) ? MODES_V3_FROM : ROSTER_V2_FROM, date)];

const v2Memo = new WeakMap();
/** Stanje razporeda za seznam likov (računa se dan za dnem od ROSTER_V3_FROM, predpomnjeno). */
function v2State(heroes) {
  let st = v2Memo.get(heroes);
  if (st) return st;
  const pools = Object.fromEntries(FILL_ORDER_V2.map(m => [m, poolHeroes(m, heroes).map(h => h.id).sort()]));
  st = { heroes, pools, fame: new Map(heroes.map(h => [h.id, h.fame])), last: Object.fromEntries(FILL_ORDER_V2.map(m => [m, new Map()])), days: [] };
  // zgodovina: zadnji dnevi V1 in V2 (da se nedavni liki ne ponovijo takoj); indeks 0 = ROSTER_V3_FROM
  for (let i = -(FILL_WINDOW + 1); i < 0; i++) {
    const d = addDays(ROSTER_V3_FROM, i);
    if (d < ORIGIN) continue;
    for (const m of FILL_ORDER_V2) st.last[m].set(d < ROSTER_V2_FROM ? v1HeroId(m, d) : frozenV2(m, d), i);
  }
  v2Memo.set(heroes, st);
  return st;
}

/** FNV-1a (32 bit) — vrstni red kandidatov v V2 (offline; online ima skrivno sol in md5). */
function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** Hash izbire: vrstni red kandidatov in ali ima tema ta dan prednost (delež [0, 1)). Online: md5 s skrivno soljo. */
const OFFLINE_HASH = { order: (m, date, id) => fnv(`${m}|${date}|${id}`), share: (m, date) => fnv(`tema|${date}|${m}`) / 2 ** 32 };

/**
 * Izbira enega lika (ISTA pravila kot private.herodle_fill): kandidati iz bazena, ki jih v oknu ni bilo;
 * Mešano in načini z namigi se (če gre) izognejo likom, ki so isti dan že izbrani; med njimi najmanjša razdalja
 * prepoznavnosti do želje dne, nato (od ROSTER_V3_FROM, v SEASON_SHARE dni) liki teme meseca, nato hash.
 * @param {{ids:string[], last:Map<string, number>, fame:Map<string, number>, theme:Set<string>, i:number, mode:string, date:string, picked:string[], hash?:object}} o
 */
export function pickDaily({ ids, last, fame, theme, i, mode: m, date, picked, hash = OFFLINE_HASH }) {
  const win = fillWindow(ids.length);
  const free = ids.filter(id => !(last.has(id) && i - last.get(id) <= win));
  const avoid = m === 'klasika-mcu' || m === 'klasika-dc' ? null : new Set(picked);
  const prefer = avoid ? free.filter(id => !avoid.has(id)) : free;
  const cands = prefer.length ? prefer : free.length ? free : ids;
  const want = dayFame(date);
  const boost = date >= ROSTER_V3_FROM && hash.share(m, date) < SEASON_SHARE;
  let best = null, bk = null;
  for (const id of cands) {
    const k = [fameDist(fame.get(id), want), boost && !theme.has(id) ? 1 : 0, hash.order(m, date, id)];
    const j = bk ? k.findIndex((x, n) => x !== bk[n]) : 0;
    if (!bk || (j >= 0 && k[j] < bk[j])) { best = id; bk = k; }
  }
  return best;
}
const v2Pick = (st, m, i, date, picked) => pickDaily({ ids: st.pools[m], last: st.last[m], fame: st.fame, theme: themeIds(+date.slice(5, 7), st.heroes), i, mode: m, date, picked });

function v2HeroId(mode, date, heroes) {
  if (date < ROSTER_V3_FROM) return frozenV2(mode, date);
  const st = v2State(heroes);
  const idx = daysBetween(ROSTER_V3_FROM, date);
  while (st.days.length <= idx) {
    const i = st.days.length;
    const d = addDays(ROSTER_V3_FROM, i);
    const day = {};
    for (const m of FILL_ORDER_V2) {
      const id = v2Pick(st, m, i, d, Object.values(day));
      day[m] = id;
      st.last[m].set(id, i);
    }
    st.days.push(day);
  }
  return st.days[idx][mode];
}

/**
 * Lik dneva v offline načinu (namenoma drugačen razpored kot online, ki ima skrivno sol).
 * Pred ROSTER_V2_FROM iz zamrznjenega ROSTER_V1, do ROSTER_V3_FROM iz zamrznjenega ROSTER_V2 (heroes se ne uporabi), od tam naprej iz heroes.
 * @returns {string} id lika
 */
export function offlineHeroId(mode, date, heroes, pools = null) {
  if (!ALL_MODE_IDS.includes(mode)) throw new Error('invalid_mode');
  if (NEW_MODE_IDS.includes(mode)) return v3HeroId(mode, date, heroes, pools);
  if (date < ROSTER_V2_FROM) return v1HeroId(mode, date);
  return v2HeroId(mode, date, heroes);
}

/* ---- V3 (prompt 67): Opis in Silhueta — od MODES_V3_FROM, izbrana ZA vsemi načini V2 istega dne ---- */
const v3Memo = new WeakMap();
/**
 * Lik dneva za Opis / Silhueto (offline). pools = { opis: [id…], silhueta: [id…] } (logic.opisPool / silhouettePool,
 * podatki se naložijo dinamično). Ista pravila kot V2 in private.herodle_fill: okno, isti dan brez ponovitve, težavnost tedna.
 */
function v3HeroId(mode, date, heroes, pools) {
  if (date < MODES_V3_FROM) throw new Error('date_too_early');
  if (date < ROSTER_V3_FROM) return frozenV2(mode, date);
  if (!pools?.[mode]?.length) throw new Error('no_pool');
  const key = NEW_MODE_IDS.map(m => pools[m].length + ':' + pools[m][0]).join('|');
  let byKey = v3Memo.get(heroes);
  if (!byKey) { byKey = new Map(); v3Memo.set(heroes, byKey); }
  let st = byKey.get(key);
  if (!st) {
    st = { heroes, pools: Object.fromEntries(NEW_MODE_IDS.map(m => [m, pools[m].slice().sort()])), fame: new Map(heroes.map(h => [h.id, h.fame])),
      last: Object.fromEntries(NEW_MODE_IDS.map(m => [m, new Map()])), days: [] };
    // zamrznjeni dnevi od MODES_V3_FROM so zgodovina; indeks 0 = ROSTER_V3_FROM
    for (const m of NEW_MODE_IDS) ROSTER_V2[m].forEach((id, k, all) => st.last[m].set(id, k - all.length));
    byKey.set(key, st);
  }
  const idx = daysBetween(ROSTER_V3_FROM, date);
  while (st.days.length <= idx) {
    const i = st.days.length;
    const d = addDays(ROSTER_V3_FROM, i);
    const before = FILL_ORDER_V2.map(m => v2HeroId(m, d, heroes));
    const day = {};
    for (const m of NEW_MODE_IDS) {
      const id = v2Pick(st, m, i, d, [...before, ...Object.values(day)]);
      day[m] = id;
      st.last[m].set(id, i);
    }
    st.days.push(day);
  }
  return st.days[idx][mode];
}

/** Liki, veljavni za dan (pred V2 samo zamrznjeni id-ji V1 — bonus preteklih dni ostane enak). */
export function heroesForDate(date, heroes) {
  if (date >= ROSTER_V2_FROM) return heroes;
  const ids = new Set(ROSTER_V1.klasika);
  return heroes.filter(h => ids.has(h.id));
}

/* ------------------------------------------------------------------ */
/*  Iskanje (brez šumnikov, velikih črk in ločil)                      */
/* ------------------------------------------------------------------ */

export function normalize(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/đ/g, 'd').replace(/ø/g, 'o').replace(/[^a-z0-9]/g, '');
}
const words = s => String(s || '').split(/[\s\-.'’]+/).map(normalize).filter(Boolean);

/**
 * Predlogi za iskalno polje.
 * @param {any[]} heroes liki bazena
 * @param {string} query
 * @param {{limit?:number}} [opt]
 * @returns {{hero:any, via:string|null}[]} via = alias/alter ego, prek katerega je bil najden
 */
export function search(heroes, query, { limit = 8 } = {}) {
  const q = normalize(query);
  if (!q) return [];
  const out = [];
  for (const h of heroes) {
    const keys = [[h.name, 0], ...h.aliases.map(a => [a, 1]), ...(h.alterEgo ? [[h.alterEgo, 1]] : [])];
    let best = null;
    for (const [k, w] of keys) {
      const n = normalize(k);
      let s = null;
      if (n === q) s = w;
      else if (n.startsWith(q)) s = 2 + w;
      else if (words(k).some(x => x.startsWith(q))) s = 4 + w;
      else if (q.length >= 3 && n.includes(q)) s = 6 + w;
      if (s != null && (!best || s < best.s)) best = { s, via: w ? k : null, len: n.length };
    }
    if (best) out.push({ hero: h, via: best.via, s: best.s, len: best.len, tier: best.s <= 1 ? 0 : best.s === 2 ? 1 : 2 });
  }
  // točen zadetek → začetek imena → ostalo; znotraj stopnje najprej bolj znani liki (fame)
  out.sort((a, b) => a.tier - b.tier || (a.hero.fame || 2) - (b.hero.fame || 2) || a.s - b.s || a.len - b.len
    || a.hero.name.localeCompare(b.hero.name, 'sl'));
  return out.slice(0, limit).map(({ hero, via }) => ({ hero, via }));
}

/* ------------------------------------------------------------------ */
/*  Bonus krogi                                                        */
/* ------------------------------------------------------------------ */

/** Vrste bonus vprašanj. 'medium' in 'mcuDebut' (prompt 41) samo za dneve od ROSTER_V2_FROM (opt.v2). */
export const BONUS_TYPES = ['actor', 'alterEgo', 'home', 'medium', 'firstFilm', 'mcuDebut', 'nemesis', 'ranking'];
const known = (h, f) => !h.unsure.includes(f);

function nemesisName(h, byId) {
  if (!h.nemesis) return null;
  return byId.get(h.nemesis)?.name || h.nemesis;
}

/** Katera bonus vprašanja so za lik mogoča (dovolj podatkov, nič v unsure). */
export function bonusTypesFor(h, heroes, { v2 = false } = {}) {
  const t = [];
  if (h.actors.length && known(h, 'actors')) t.push('actor');
  if (h.alterEgo && known(h, 'alterEgo') && !normalize(h.alterEgo).includes(normalize(h.name)) && !normalize(h.name).includes(normalize(h.alterEgo))) t.push('alterEgo');
  if (h.home && known(h, 'home')) t.push('home');
  if (h.firstFilm != null && known(h, 'firstFilm')) t.push('firstFilm');
  if (h.nemesis && known(h, 'nemesis')) t.push('nemesis');
  if (known(h, 'firstComic') && rankingCandidates(h, heroes).length >= 3) t.push('ranking');
  if (v2 && h.inMcu && known(h, 'medium') && known(h, 'mcuDebut')) t.push('medium');
  if (v2 && h.mcuDebut != null && known(h, 'mcuDebut')) t.push('mcuDebut');
  return t;
}

function rankingCandidates(h, heroes) {
  return heroes.filter(x => x.id !== h.id && x.universe === h.universe && known(x, 'firstComic') && x.firstComic !== h.firstComic);
}

/** Napačne možnosti: najprej iz istega univerzuma, različne od pravilnih. */
function distractors(rand, hero, heroes, getVals, correct, n = 3, sameGender = false) {
  const bad = new Set(correct.map(normalize));
  const collect = list => {
    const seen = new Set();
    const vals = [];
    for (const x of list) for (const v of getVals(x)) {
      const k = normalize(v);
      if (!v || bad.has(k) || seen.has(k)) continue;
      seen.add(k); vals.push(v);
    }
    return vals.sort((a, b) => (a < b ? -1 : 1));
  };
  const others = heroes.filter(x => x.id !== hero.id);
  // stopnje: isti univerzum + isti spol (igralci, imena) → isti univerzum → drugi univerzum
  const tiers = [
    ...(sameGender ? [others.filter(x => x.universe === hero.universe && x.gender === hero.gender)] : []),
    others.filter(x => x.universe === hero.universe),
    others.filter(x => x.universe !== hero.universe),
  ];
  const pool = [];
  for (const t of tiers) {
    if (pool.length >= n) break;
    const seen = new Set(pool.map(normalize));
    pool.push(...rand.shuffle(collect(t)).filter(v => !seen.has(normalize(v))));
  }
  return pool.slice(0, n);
}

/** Začetni položaj drsnika: vsaj 6 let stran od pravilnega leta (da ne izda odgovora). */
function sliderStart(rand, answer) {
  for (let i = 0; i < 20; i++) {
    const v = rand.int(1975, 2015);
    if (Math.abs(v - answer) >= 6) return v;
  }
  return answer > 1990 ? 1975 : 2015;
}

const PRON = g => (g === 'Ž' ? { acc: 'jo', dat: 'ji', pos: 'njena', posM: 'njen' } : { acc: 'ga', dat: 'mu', pos: 'njegova', posM: 'njegov' });

/**
 * Izberi 3 bonus vprašanja za lik (glede na seed).
 * @param {any} hero
 * @param {any[]} heroes vsi liki
 * @param {string} seed npr. '2026-11-22:herodle:bonus:klasika'
 */
export function pickBonus(hero, heroes, seed, count = 3, { v2 = false } = {}) {
  const rand = makeRng(seed);
  const byId = new Map(heroes.map(h => [h.id, h]));
  const types = rand.shuffle(bonusTypesFor(hero, heroes, { v2 })).slice(0, count);
  // vrstni red: drsnik in razvrščanje na konec (izbirna vprašanja so hitrejša)
  types.sort((a, b) => BONUS_TYPES.indexOf(a) - BONUS_TYPES.indexOf(b));
  const P = PRON(hero.gender);
  return types.map(type => {
    if (type === 'actor') {
      const right = rand.pick(hero.actors);
      const wrong = distractors(rand, hero, heroes.filter(x => known(x, 'actors')), x => x.actors, hero.actors, 3, true);
      return { type, kind: 'choice', icon: '🎬', text: `Kdo ${P.acc} je igral v ${hero.firstFilm == null ? 'seriji' : 'filmu'}?`, options: rand.shuffle([right, ...wrong]), correct: hero.actors.slice() };
    }
    if (type === 'alterEgo') {
      const wrong = distractors(rand, hero, heroes.filter(x => known(x, 'alterEgo')), x => (x.alterEgo ? [x.alterEgo] : []), [hero.alterEgo], 3, true);
      return { type, kind: 'choice', icon: '🪪', text: `Kako ${P.dat} je civilno ime?`, options: rand.shuffle([hero.alterEgo, ...wrong]), correct: [hero.alterEgo] };
    }
    if (type === 'home') {
      const wrong = distractors(rand, hero, heroes.filter(x => known(x, 'home')), x => [x.home], [hero.home]);
      return { type, kind: 'choice', icon: '🏙️', text: 'Kje živi oziroma deluje?', options: rand.shuffle([hero.home, ...wrong]), correct: [hero.home] };
    }
    if (type === 'nemesis') {
      const right = nemesisName(hero, byId);
      const wrong = distractors(rand, hero, heroes.filter(x => x.id !== hero.nemesis), x => [x.name], [right, hero.name]);
      return { type, kind: 'choice', icon: '⚔️', text: `Kdo je ${P.posM} glavni nasprotnik?`, options: rand.shuffle([right, ...wrong]), correct: [right] };
    }
    if (type === 'medium') {
      const opts = MEDIUMS.map(m => MEDIUM_LABEL[m][0].toUpperCase() + MEDIUM_LABEL[m].slice(1));
      return { type, kind: 'choice', icon: '📺', text: 'Kje je lik prvič nastopil v MCU?', options: opts, correct: [opts[MEDIUMS.indexOf(hero.medium)]] };
    }
    if (type === 'mcuDebut') {
      let start = rand.int(2008, 2026);
      for (let i = 0; i < 20 && Math.abs(start - hero.mcuDebut) < 4; i++) start = rand.int(2008, 2026);
      if (Math.abs(start - hero.mcuDebut) < 4) start = hero.mcuDebut > 2016 ? 2008 : 2026;
      return { type, kind: 'slider', icon: '🎬', text: 'V katerem letu je lik prvič nastopil v MCU?', min: 2008, max: 2026, start, answer: hero.mcuDebut, hint: '±2 leti = ⭐ · točno = ⭐⭐' };
    }
    if (type === 'firstFilm') {
      return { type, kind: 'slider', icon: '🎞️', text: 'V katerem letu je prvič nastopil v celovečercu?'.replace('nastopil', hero.gender === 'Ž' ? 'nastopila' : 'nastopil'),
        min: 1950, max: 2026, start: sliderStart(rand, hero.firstFilm), answer: hero.firstFilm, hint: '±2 leti = ⭐ · točno = ⭐⭐' };
    }
    // ranking
    const cands = rand.shuffle(rankingCandidates(hero, heroes));
    const picked = [hero];
    for (const c of cands) {
      if (picked.length === 4) break;
      if (!picked.some(p => p.firstComic === c.firstComic)) picked.push(c);
    }
    const answer = picked.slice().sort((a, b) => a.firstComic - b.firstComic).map(h => h.id);
    let items = rand.shuffle(picked.map(h => h.id));
    if (items.join() === answer.join()) items = [items[1], items[0], ...items.slice(2)];
    return { type, kind: 'order', icon: '📚', text: 'Razvrsti te 4 like po letu prvega stripa (najstarejši zgoraj).', items, answer };
  });
}

/**
 * Zvezdice za odgovor.
 * @param {any} q vprašanje iz pickBonus
 * @param {string|number|string[]} ans
 * @returns {number} 0, 1 ali 2
 */
export function scoreBonus(q, ans) {
  if (q.kind === 'choice') return q.correct.some(c => normalize(c) === normalize(ans)) ? 1 : 0;
  if (q.kind === 'slider') {
    const d = Math.abs(Math.round(+ans) - q.answer);
    return d === 0 ? 2 : d <= 2 ? 1 : 0;
  }
  if (q.kind === 'order') return Array.isArray(ans) && ans.join() === q.answer.join() ? 1 : 0;
  return 0;
}

/* ------------------------------------------------------------------ */
/*  Deljenje                                                           */
/* ------------------------------------------------------------------ */

const SQ = { g: '🟩', y: '🟨', r: '🟥' };
const arrowSym = (c, dir) => (c === 'g' ? '🟩' : c === 'y' ? (dir === 'up' ? '🔼' : '🔽') : (dir === 'up' ? '⬆️' : '⬇️'));
/**
 * Ena vrstica: 6 kvadratkov (brez letnice) + simbol letnice (🟩 točno, 🔼/🔽 blizu, ⬆️/⬇️ daleč).
 * debut (Samo MCU): še 7. simbol za »Debi v MCU« (enako kot letnica; ⬛ za star poskus brez podatka).
 */
export function shareRow(r, { debut = false } = {}) {
  const cells = ['universe', 'team', 'species', 'origin', 'gender', 'side'].map(k => SQ[r[k]] || '⬛').join('');
  const yr = arrowSym(r.year, r.dir);
  return cells + yr + (debut ? (r.debut ? arrowSym(r.debut, r.ddir) : '⬛') : '');
}

/** ' 🌶️🌶️' za dneve s težavnostjo (od ROSTER_V2_FROM), sicer ''. */
export const chiliTag = date => { const l = dayLevel(date); return l ? ' ' + LEVELS[l].chili : ''; };

/** »v N poskusih« (mestnik). */
export function vPoskusih(n) { return `v ${n} ${n % 100 === 1 ? 'poskusu' : 'poskusih'}`; }

export function pluralPoskus(n) {
  const m = n % 100;
  return m === 1 ? 'poskus' : m === 2 ? 'poskusa' : m === 3 || m === 4 ? 'poskusi' : 'poskusov';
}

/**
 * Besedilo za deljenje (BREZ imena lika).
 * @param {{date:string, mode:string, results:any[], solved:boolean, gaveUp?:boolean, hard?:boolean, stars?:number|null}} g
 *   results v kronološkem vrstnem redu (prvi poskus prvi)
 */
export function shareText({ date, mode, results, solved, gaveUp = false, hard = false, stars = null }) {
  const n = results.length;
  const head = `Herodle #${puzzleNumber(date)}${chiliTag(date)} · Klasika (${poolLabel(mode)}) · `
    + (gaveUp || !solved ? 'X/∞' : `${n} ${pluralPoskus(n)}${hard ? ' 💀' : ''}`);
  const debut = mode === 'klasika-mcu' && results.some(x => x && 'debut' in x);
  let rows = results.map(x => shareRow(x, { debut }));
  if (rows.length > 8) rows = [...rows.slice(0, 3), '…', ...rows.slice(-4)];
  const lines = [head, ...rows];
  if (stars != null && solved) lines.push(stars > 0 ? `${'⭐'.repeat(stars)} bonus` : 'bonus: 0 ⭐');
  return lines.join('\n');
}

/* ------------------------------------------------------------------ */
/*  Komentator                                                         */
/* ------------------------------------------------------------------ */

export const COMMENTS = {
  first: ['Prvi poskus?! Si ti jasnoviden?', 'Na prvo žogo! Kdo ti je izdal?', 'Prvi poskus. Brez besed.'],
  solved: ['POW! Ujet!', 'Razkrinkan! Junak dneva si ti.', 'BAM! Točno ta.', 'Uganjeno – plašč ti pristoji.'],
  almost: ['Tako blizu, da že diši po zmagi.', 'Še en sam namig manjka …', 'Skoraj! Samo ena celica loči.'],
  warm: ['Toplo, toplo …', 'Vroče! Na pravi sledi si.', 'Krog se oži.'],
  yearExact: ['Letnica zadeta! Isti letnik stripov.', 'Prava stripovska letina!'],
  cold: ['Ta je pa iz druge galaksije.', 'Hladno kot v vesoljskem vakuumu.', 'Popolnoma mimo. Morda drug univerzum?'],
  wrongUni: ['Napačen univerzum, napačen stripovski regal.', 'Drug univerzum. Preklopi multiverzum!', 'Ta junak dela pri konkurenci.'],
  nearYear: ['Vsaj univerzum je pravi, pa še letnica je blizu.', 'Prava doba, pravi svet – zdaj pa še ostalo.'],
  rightUni: ['Vsaj univerzum je pravi.', 'Pravi svet, napačen junak.', 'Smer je prava, nadaljuj.'],
};

/** Kategorija komentarja za rezultat poskusa. */
export function commentKind(r, attempt, solved) {
  if (solved) return attempt === 1 ? 'first' : 'solved';
  const g = greens(r);
  if (g === ATTRS.length - 1) return 'almost';
  if (g >= 4) return 'warm';
  if (r.year === 'g') return 'yearExact';
  if (r.universe === 'r') return g === 0 ? 'cold' : 'wrongUni';
  if (r.year === 'y') return 'nearYear';
  return 'rightUni';
}

export function comment(r, attempt, solved, rand = Math.random) {
  const list = COMMENTS[commentKind(r, attempt, solved)];
  return list[Math.floor(rand() * list.length) % list.length];
}

/* ------------------------------------------------------------------ */
/*  Statistika in nizi                                                 */
/* ------------------------------------------------------------------ */

/**
 * @param {Record<string, {solved:boolean, attempts:number, gaveUp?:boolean}>} days zapisi po datumu
 * @param {string} today
 */
export function computeStats(days, today) {
  const dates = Object.keys(days).filter(d => d <= today).sort();
  const solvedDates = dates.filter(d => days[d].solved);
  const hist = Array(10).fill(0);     // 1 … 9, 10+
  for (const d of solvedDates) hist[Math.min(10, Math.max(1, days[d].attempts)) - 1]++;
  const total = solvedDates.reduce((s, d) => s + days[d].attempts, 0);
  const { current, best } = streaks(solvedDates, today);
  return {
    played: dates.length,
    solved: solvedDates.length,
    pct: dates.length ? Math.round(100 * solvedDates.length / dates.length) : 0,
    current, best, hist,
    avg: solvedDates.length ? Math.round(10 * total / solvedDates.length) / 10 : null,
    todayBucket: days[today]?.solved ? Math.min(10, days[today].attempts) : null,
    byLevel: levelAverages(days, solvedDates),
  };
}

/** Povprečje poskusov rešenih dni po težavnosti tedna (dnevi pred V2 nimajo težavnosti). */
function levelAverages(days, solvedDates) {
  const out = {};
  for (const l of [1, 2, 3]) {
    const ds = solvedDates.filter(d => dayLevel(d) === l);
    out[l] = { n: ds.length, avg: ds.length ? Math.round(10 * ds.reduce((s, d) => s + days[d].attempts, 0) / ds.length) / 10 : null };
  }
  return out;
}

/** Trenutni (konča se danes ali včeraj) in najdaljši niz zaporednih rešenih dni. */
export function streaks(solvedDates, today) {
  const s = [...new Set(solvedDates)].sort();
  let best = 0, run = 0, prev = null;
  for (const d of s) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  let current = 0;
  const set = new Set(s);
  let d = set.has(today) ? today : addDays(today, -1);
  while (set.has(d)) { current++; d = addDays(d, -1); }
  return { current, best };
}

/** Tedenski niz Mega: zaporedne rešene nedelje (niz se prekine šele, ko nedelja mine nerešena). */
export function weekStreaks(solvedDates, today) {
  const wk = d => addDays(EPOCH, Math.ceil(daysBetween(EPOCH, d) / 7));   // EPOCH je nedelja: teden → zaporedni »dan«
  return streaks(solvedDates.filter(isSunday).map(wk), wk(today));
}

/** XP: 15 za rešen bazen (+10 v največ 3 poskusih), +5 za vsako zvezdico, +5 na težak dan. Predaja 0. */
export function xpFor({ solved, attempts, stars = 0, hardDay = false }) {
  if (!solved) return 0;
  return 15 + (attempts <= 3 ? 10 : 0) + 5 * stars + (hardDay ? XP_HARD_DAY : 0);
}

/** Inicialke za žeton lika. */
export function initials(name) {
  const w = String(name).replace(/^the\s+/i, '').split(/[\s-]+/).filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
}

/** Čitljiva barva besedila na barvi lika. */
export function textOn(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#111' : '#fff';
}

/* ==================================================================== */
/*  2. FAZA — načini Emoji, Kostum, Dosje, arhiv, popolni dan            */
/*  (Klasika zgoraj je nespremenjena.)                                   */
/* ==================================================================== */

/** Načini z namigi. Vsak ima svoj lik dneva iz bazena Mešano, svoj niz in lestvico. */
export const HINT_MODES = [
  { id: 'emoji', label: 'Emoji', icon: '😶‍🌫️' },
  { id: 'kostum', label: 'Kostum', icon: '🎨' },
  { id: 'dosje', label: 'Dosje', icon: '🗂️' },
  // prompt 67 (lik dneva od MODES_V3_FROM)
  { id: 'opis', label: 'Opis', icon: '💬' },
  { id: 'silhueta', label: 'Silhueta', icon: '👤' },
];
export const HINT_MODE_IDS = HINT_MODES.map(m => m.id);
/** Načina prompta 67 — dnevna uganka šele od MODES_V3_FROM (tudi v arhivu ju za prejšnje dni ni). */
export const NEW_MODE_IDS = ['opis', 'silhueta'];
export const MODES_V3_FROM = '2026-12-08';
export const isNewMode = m => NEW_MODE_IDS.includes(m);
/** Uganki prompta 68 (brez lika dneva): Vsiljivec in Časovni trak, od MODES_V4_FROM. */
export const ODDONE_MODE_ID = 'vsiljivec';
export const TIMELINE_MODE_ID = 'trak';
export const V4_MODE_IDS = [ODDONE_MODE_ID, TIMELINE_MODE_ID];
export const MODES_V4_FROM = '2026-12-17';
/** Nedeljski mega izziv 5×5 (prompt 69): uganka samo ob nedeljah; ne šteje v popolni, super in ultra dan. */
export const MEGA_MODE_ID = 'skupine-mega';
export const isSunday = date => weekday(date) === 0;
/** Zadnja nedelja PRED danes (arhiv) in dnevi do naslednje (0 = danes je nedelja). */
export const lastSunday = date => addDays(date, -(weekday(date) || 7));
export const daysToSunday = date => (7 - weekday(date)) % 7;
/** Ali ima način na ta dan dnevno uganko (nova načina šele od MODES_V3_FROM, Mega le ob nedeljah). */
export const modeOnDate = (m, date) => (!isNewMode(m) || date >= MODES_V3_FROM) && (!V4_MODE_IDS.includes(m) || date >= MODES_V4_FROM)
  && (m !== MEGA_MODE_ID || isSunday(date));
/** Načini popolnega dne (prompt 14 — se ne spremenijo). */
export const PERFECT_HINT_IDS = ['emoji', 'kostum', 'dosje'];
/** Načini z likom dneva pred promptom 67 (razpored V1/V2, testi stare fiksture). */
export const LEGACY_MODE_IDS = ['klasika', 'klasika-mcu', 'klasika-dc', ...PERFECT_HINT_IDS];
/** Vsi dnevni id-ji (seed lestvice, statistika, SQL `check (mode in …)`). */
export const ALL_MODE_IDS = [...POOL_IDS, ...HINT_MODE_IDS];
/** Vsi dnevni načini, tudi Skupine (prompt 43; nima lika dneva, zato NI v ALL_MODE_IDS — ta ostane za razpored likov). */
export const GROUPS_MODE_ID = 'skupine';
/** Uganke dneva brez lika dneva (skupina zavihkov »Uganke«). */
export const PUZZLE_MODES = [
  { id: GROUPS_MODE_ID, label: 'Skupine', icon: '👥' },
  { id: MEGA_MODE_ID, label: 'Mega', icon: '🧩' },
  { id: ODDONE_MODE_ID, label: 'Vsiljivec', icon: '🕵️' },
  { id: TIMELINE_MODE_ID, label: 'Trak', icon: '⏳' },
];
export const PUZZLE_MODE_IDS = PUZZLE_MODES.map(m => m.id);
export const isPuzzleMode = m => PUZZLE_MODE_IDS.includes(m);
export const EVERY_MODE_IDS = [...ALL_MODE_IDS, ...PUZZLE_MODE_IDS];
export const isHintMode = m => HINT_MODE_IDS.includes(m);
export const modeLabel = m => (PUZZLE_MODES.find(x => x.id === m)?.label || HINT_MODES.find(x => x.id === m)?.label || `Klasika (${poolLabel(m)})`);
export const modeIcon = m => (PUZZLE_MODES.find(x => x.id === m)?.icon || HINT_MODES.find(x => x.id === m)?.icon || '🧩');

export const EMOJI_COUNT = 5;
export const DOSSIER_COUNT = 6;
/** Kostum: po toliko napačnih se pokaže glavna ekipa / simbol (prej prevladujoča barva — vidna že na traku). */
export const KOSTUM_TEAM_AT = 3;
export const KOSTUM_SYMBOL_AT = 5;

/* ---------------------------------------------------------------- barve */

/** Osnovna imena barv (namig pri Kostumu). */
export const COLOR_NAMES = ['rdeča', 'modra', 'zelena', 'rumena', 'črna', 'bela', 'siva', 'vijolična', 'oranžna', 'rjava', 'roza', 'zlata'];

function hsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return { h, s, l };
}

/**
 * Hex → slovensko ime ene od 12 osnovnih barv (izračun, ne ročno).
 * @param {string} hex '#rrggbb'
 */
export function colorName(hex) {
  const { h, s, l } = hsl(hex);
  if (l < 0.2) return 'črna';
  if (l > 0.88) return 'bela';
  if (s < 0.22) return h <= 50 && s >= 0.12 && l < 0.6 ? 'rjava' : l > 0.8 ? 'bela' : 'siva';
  if (h < 12 || h >= 345) return l > 0.75 ? 'roza' : 'rdeča';
  if (h < 36) return l < 0.4 ? 'rjava' : 'oranžna';
  if (h < 48) return l < 0.35 ? 'rjava' : 'zlata';
  if (h < 70) return 'rumena';
  if (h < 170) return 'zelena';
  if (h < 255) return 'modra';
  if (h < 300) return 'vijolična';
  return 'roza';
}

/* ---------------------------------------------------------------- podatki namigov */

const toks = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/đ/g, 'd').replace(/ø/g, 'o').split(/[^a-z0-9]+/).filter(Boolean);
// beseda besedila ustreza besedi imena: kratke točno, daljše tudi s sklonsko končnico
const tokMatch = (nt, tt) => (nt.length <= 3 ? tt === nt : nt.length === 4 ? tt.startsWith(nt) : tt.startsWith(nt.slice(0, -1)));

/**
 * Ali besedilo vsebuje ime, alias ali alter ego lika (brez šumnikov in velikih črk,
 * upošteva sklanjanje). Iz alter ega se preveri tudi vsaka beseda z vsaj 4 črkami.
 * @returns {string|null} najdeno ime ali null
 */
export function leaksName(text, hero) {
  const t = toks(text);
  const names = [hero.name, ...hero.aliases, ...(hero.alterEgo ? [hero.alterEgo, ...toks(hero.alterEgo).filter(w => w.length >= 4)] : [])];
  for (const n of names) {
    const nt = toks(n);
    if (!nt.length) continue;
    for (let i = 0; i + nt.length <= t.length; i++) {
      if (nt.every((w, k) => tokMatch(w, t[i + k]))) return n;
    }
  }
  return null;
}

/**
 * Napake v namigih lika (prazno = v redu).
 * @param {any} x vnos iz hints.js
 * @param {any} hero lik iz heroes.js
 */
export function validateHints(x, hero) {
  const err = [];
  if (!x) return ['manjkajo namigi'];
  if (!Array.isArray(x.emoji) || x.emoji.length !== EMOJI_COUNT || x.emoji.some(e => !e || /[a-z0-9]/i.test(e) || /[\u{1F1E6}-\u{1F1FF}]/u.test(e))) err.push('emoji');   // brez zastav (Windows jih izriše kot črke)
  else if (new Set(x.emoji).size !== EMOJI_COUNT) err.push('emoji se ponavljajo');
  if (!Array.isArray(x.palette) || x.palette.length < 3 || x.palette.length > 5 || x.palette.some(c => !/^#[0-9a-f]{6}$/i.test(c))) err.push('palette');
  else if (x.palette[0].toLowerCase() !== hero.color.toLowerCase()) err.push('palette[0] ≠ color');
  if (x.symbol !== null && (typeof x.symbol !== 'string' || !x.symbol.trim() || x.symbol.trim().split(/\s+/).length > 2)) err.push('symbol');
  if (!Array.isArray(x.dossier) || x.dossier.length !== DOSSIER_COUNT || x.dossier.some(d => typeof d !== 'string' || d.length < 5 || d.length > 110)) err.push('dossier');
  if (!Array.isArray(x.facts) || x.facts.length < 2 || x.facts.length > 3 || x.facts.some(f => typeof f !== 'string' || f.length < 5)) err.push('facts');
  if (!Array.isArray(x.unsure) || x.unsure.some(u => !/^(dossier\.[0-5]|facts\.[0-2]|emoji|palette|symbol)$/.test(u))) err.push('unsure');
  for (const [i, d] of (x.dossier || []).entries()) {
    const n = leaksName(d, hero);
    if (n) err.push(`dosje ${i + 1} vsebuje »${n}«`);
  }
  if (x.symbol && leaksName(x.symbol, hero)) err.push('simbol vsebuje ime');
  return err;
}

/* ---------------------------------------------------------------- stopnje namigov */

/**
 * Koliko namigov sme igralec videti glede na število napačnih poskusov.
 * ISTA pravila kot private.herodle_hints_for v SQL.
 */
export function hintStage(mode, wrong) {
  const w = Math.max(0, wrong | 0);
  if (mode === 'emoji') return { emoji: Math.min(EMOJI_COUNT, 1 + w) };
  if (mode === 'kostum') return { palette: true, team: w >= KOSTUM_TEAM_AT, symbol: w >= KOSTUM_SYMBOL_AT };
  if (mode === 'dosje') return { dossier: Math.min(DOSSIER_COUNT, 1 + w) };
  if (mode === 'opis') return { opis: Math.min(OPIS_COUNT, 1 + w) };
  if (mode === 'silhueta') return { sil: silStage(w) };
  throw new Error('invalid_mode');
}

/**
 * Vidni namigi (enaka oblika kot odgovor RPC herodle_hint / herodle_check).
 * @param {string} mode
 * @param {any} entry vnos iz hints.js
 * @param {number} wrong
 * @param {any} hero lik (za univerzum, če nima simbola)
 */
export function visibleHints(mode, entry, wrong, hero) {
  const st = hintStage(mode, wrong);
  if (mode === 'emoji') return { emoji: entry.emoji.slice(0, st.emoji) };
  if (mode === 'dosje') return { dossier: entry.dossier.slice(0, st.dossier) };
  if (mode === 'opis') return { opis: entry.lines.slice(0, st.opis) };
  if (mode === 'silhueta') return { sil: silVisible(entry, st.sil, hero) };
  const out = { palette: entry.palette.slice() };
  if (st.team) out.team = hero.teams[0] || 'Brez ekipe';
  if (st.symbol) out.symbol = entry.symbol ? { kind: 'symbol', text: entry.symbol } : { kind: 'universe', text: hero.universe };
  return out;
}

/** Ali je Dosje izgubljen (vsi namigi porabljeni). */
export const dossierLost = wrong => wrong >= DOSSIER_COUNT;
/** Največ napačnih poskusov (Dosje 6, Opis 5); null = neomejeno (»Predam se«). */
export const hintLimit = mode => (mode === 'dosje' ? DOSSIER_COUNT : mode === 'opis' ? OPIS_COUNT : null);
/** Ali je uganka načina z omejitvijo izgubljena. */
export const hintLost = (mode, wrong) => hintLimit(mode) != null && wrong >= hintLimit(mode);

/**
 * En poskus v načinu z namigi (čista logika; offline adapter in arhiv).
 * @param {string} mode
 * @param {{wrong:number, solved:boolean}} prog
 * @returns {{solved:boolean, wrong:number, lost:boolean}}
 */
export function stepGuess(mode, prog, guessId, targetId) {
  const wrong = prog?.wrong | 0;
  if (prog?.solved) return { solved: true, wrong, lost: false };
  if (hintLost(mode, wrong)) throw Object.assign(new Error(mode === 'opis' ? 'Opis je že zaprt.' : 'Dosje je že zaprt.'), { code: 'finished' });
  if (guessId === targetId) return { solved: true, wrong, lost: false };
  const w = wrong + 1;
  return { solved: false, wrong: w, lost: hintLost(mode, w) };
}

/* ---------------------------------------------------------------- deljenje */

/**
 * Deljenje načina z namigi (BREZ imena lika).
 *   Herodle #142 · 😶‍🌫️ Emoji 3/5
 *   Herodle #142 · 🎨 Kostum 4 💡
 *   Herodle #142 · 🗂️ Dosje 4/6 🟥🟥🟥🟩
 * @param {{date:string, mode:string, attempts:number, solved:boolean, gaveUp?:boolean, lost?:boolean, archive?:boolean}} g
 */
export function hintShareText(g) {
  const row = hintShareRow(g);
  return `Herodle #${puzzleNumber(g.date)}${chiliTag(g.date)}${g.archive ? ' (arhiv)' : ''} · ${hintShareLine(g)}${row ? '\n' + row : ''}`;
}

/**
 * Vrstica kvadratkov (prompt 67, le Opis in Silhueta; ostali načini '').
 *   Opis: ⬛ za vsak napačen poskus, 🟩 rešeno.
 *   Silhueta: za vsak poskus stopnja, ki jo je igralec takrat videl (⬛ obris, 🎨 barve, 🔣 simbol, 🌌 univerzum), 🟩 rešeno.
 */
export function hintShareRow({ mode, attempts, solved, gaveUp = false }) {
  const n = attempts | 0;
  const done = solved && !gaveUp;
  const wrong = done ? n - 1 : n;
  if (mode === 'opis') return '⬛'.repeat(Math.min(OPIS_COUNT, wrong)) + (done ? '🟩' : '');
  if (mode === 'silhueta') {
    let cells = Array.from({ length: wrong }, (_, i) => SIL_SHARE[silStage(i)]);
    if (done) cells.push('🟩');
    if (cells.length > 10) cells = [...cells.slice(0, 3), '…', ...cells.slice(-4)];
    return cells.join('');
  }
  return '';
}

/** Ena vrstica rezultata (brez glave). attempts = vsi poskusi (napačni + pravilni). */
export function hintShareLine({ mode, attempts, solved, gaveUp = false }) {
  const n = attempts | 0;
  const done = solved && !gaveUp;
  if (mode === 'emoji') {
    const s = !done ? `X/${EMOJI_COUNT}` : n <= EMOJI_COUNT ? `${n}/${EMOJI_COUNT}` : `${EMOJI_COUNT}/${EMOJI_COUNT} +${n - EMOJI_COUNT}`;
    return `😶‍🌫️ Emoji ${s}`;
  }
  if (mode === 'kostum') {
    const wrong = done ? n - 1 : n;
    const bulbs = '💡'.repeat((wrong >= KOSTUM_TEAM_AT ? 1 : 0) + (wrong >= KOSTUM_SYMBOL_AT ? 1 : 0));
    return `🎨 Kostum ${done ? n : 'X'}${bulbs ? ' ' + bulbs : ''}`;
  }
  if (mode === 'dosje') {
    const wrong = done ? n - 1 : n;
    const sq = '🟥'.repeat(Math.min(DOSSIER_COUNT, wrong)) + (done ? '🟩' : '');
    return `🗂️ Dosje ${done ? n : 'X'}/${DOSSIER_COUNT}${sq ? ' ' + sq : ''}`;
  }
  if (mode === 'opis') return `💬 Opis ${done ? n : 'X'}/${OPIS_COUNT}`;
  if (mode === 'silhueta') return `👤 Silhueta ${done ? n : 'X'}`;
  throw new Error('invalid_mode');
}

export const PERFECT_LINE = '🏆 Popolni dan';

/**
 * Popolni dan = isti dan (ne arhiv) rešeni Klasika (kateri koli bazen) + Emoji + Kostum + Dosje.
 * @param {Record<string, {solved?:boolean, gaveUp?:boolean}>} byMode stanje dneva po načinih
 */
export function isPerfectDay(byMode) {
  const ok = m => !!byMode[m]?.solved && !byMode[m]?.gaveUp;
  return POOL_IDS.some(ok) && PERFECT_HINT_IDS.every(ok);
}

/**
 * Ultra dan (prompt 68) = isti dan rešeni VSI dnevni načini. Nov način dodaj na ta seznam in v modeOnDate:
 * za dneve pred njegovim prvim dnem se pogoj ne spremeni, že doseženi dnevi so zapisani v store.ultraDays.
 * 'klasika' pomeni kateri koli bazen; Vsiljivec je rešen z vsaj 4/5 (oddone.PASS).
 */
export const ULTRA_MODES = ['klasika', ...HINT_MODE_IDS, ...PUZZLE_MODE_IDS.filter(m => m !== MEGA_MODE_ID)];
export const ULTRA_LINE = '💎 Ultra dan';
export const XP_ULTRA = 30;
/** @param {Record<string, {solved?:boolean, gaveUp?:boolean}>} byMode stanje dneva po načinih @param {string} date */
export function isUltraDay(byMode, date) {
  if (date < MODES_V4_FROM) return false;
  const ok = m => !!byMode[m]?.solved && !byMode[m]?.gaveUp;
  return ULTRA_MODES.filter(m => modeOnDate(m, date)).every(m => (m === 'klasika' ? POOL_IDS.some(ok) : ok(m)));
}

/**
 * En blok za vse danes rešene/predane načine: Klasika z mrežo, ostali v eni vrstici.
 * @param {{date:string, classic:any[], hint:any[], perfect?:boolean}} o
 *   classic: argumenti za shareText (brez date), hint: argumenti za hintShareLine
 */
export function shareAllText({ date, classic = [], hint = [], perfect = false }) {
  const lines = [];
  for (const c of classic) lines.push(shareText({ ...c, date }));
  const old = hint.filter(h => !isNewMode(h.mode));
  if (old.length) {
    const line = old.map(hintShareLine).join(' · ');
    lines.push(lines.length ? line : `Herodle #${puzzleNumber(date)}${chiliTag(date)} · ${line}`);
  }
  // prompt 67: Opis in Silhueta vsak v svoji vrstici s kvadratki
  for (const h of hint.filter(x => isNewMode(x.mode))) {
    const line = `${hintShareLine(h)} ${hintShareRow(h)}`.trim();
    lines.push(lines.length ? line : `Herodle #${puzzleNumber(date)}${chiliTag(date)} · ${line}`);
  }
  if (!lines.length) return '';
  if (perfect) lines.push(PERFECT_LINE);
  return lines.join('\n');
}

/* ---------------------------------------------------------------- XP, arhiv, komentarji */

export const XP_PERFECT = 20;
export const XP_ARCHIVE = 5;
/** XP za rešen dnevni način z namigi: 15 (+10 v največ 3 poskusih). Predaja/poraz 0. */
export function xpForHint({ solved, attempts, hardDay = false }) {
  if (!solved) return 0;
  return 15 + (attempts <= 3 ? 10 : 0) + (hardDay ? XP_HARD_DAY : 0);
}

export const ARCHIVE_DAYS = 30;
/** Dnevi arhiva: zadnjih 30 dni pred danes (najnovejši prvi), ne pred EPOCH. */
export function archiveDates(today, epoch = EPOCH) {
  const out = [];
  for (let i = 1; i <= ARCHIVE_DAYS; i++) {
    const d = addDays(today, -i);
    if (d < epoch) break;
    out.push(d);
  }
  return out;
}

/** Datum za prikaz: '14. 11. 2026'. */
export function fmtDate(date) {
  const [y, m, d] = date.split('-').map(Number);
  return `${d}. ${m}. ${y}`;
}

export const HINT_COMMENTS = {
  first: ['Na prvo žogo! Kdo ti je izdal?', 'En sam namig in že razkrinkan. Respekt.', 'Prvi poskus. Brez besed.'],
  solved: ['POW! Ujet!', 'Razkrinkan!', 'BAM! Točno ta.', 'Uganjeno – plašč ti pristoji.'],
  wrong: ['Ne ta. Nov namig je na mizi.', 'Mimo! Poglej še enkrat.', 'Hladno … a sled se kaže.', 'Ne, ne in ne. Naslednji namig!'],
  last: ['Samo še en poskus. Brez pritiska …', 'Zadnji namig. Zdaj ali nikoli.'],
  lost: ['Dosje je zaprt. Lik je pobegnil.', 'Tokrat je bil hitrejši od tebe.'],
  lostOpis: ['Zgodba je končana, lik pa je ostal neimenovan.', 'Pet stavkov, nič imena. Jutri bo bolje.'],
};

/** Kategorija komentarja za način z namigi. */
export function hintCommentKind(mode, wrong, solved, lost = false) {
  if (solved) return wrong === 0 ? 'first' : 'solved';
  if (lost) return mode === 'opis' ? 'lostOpis' : 'lost';
  if (hintLimit(mode) != null && wrong === hintLimit(mode) - 1) return 'last';
  return 'wrong';
}
export function hintComment(mode, wrong, solved, lost = false, rand = Math.random) {
  const list = HINT_COMMENTS[hintCommentKind(mode, wrong, solved, lost)];
  return list[Math.floor(rand() * list.length) % list.length];
}

/* ==================================================================== */
/*  PROMPT 67 — načina Opis 💬 in Silhueta 👤                            */
/* ==================================================================== */

export const OPIS_COUNT = 5;
/** Največja dolžina stavka opisa. */
export const OPIS_MAX = 90;

/**
 * Napake v opisu lika (prazno = v redu): 5 stavkov ≤ 90 znakov, brez imena / aliasa / alter ega,
 * imena ekipe ali kraja (home), brez letnic (≥ 1900) in narekovajev, ni podoben stavku dosjeja (Jaccard > 0,5).
 * @param {any} x vnos iz descriptions.js
 * @param {any} hero lik iz heroes.js
 * @param {any} [hints] vnos iz hints.js (za primerjavo z dosjejem)
 */
export function validateDescription(x, hero, hints = null) {
  const err = [];
  if (!x || !Array.isArray(x.lines)) return ['manjka opis'];
  if (x.lines.length !== OPIS_COUNT) err.push(`${x.lines.length} stavkov`);
  if (!Array.isArray(x.unsure) || x.unsure.some(i => !Number.isInteger(i) || i < 0 || i >= OPIS_COUNT)) err.push('unsure');
  for (const [i, l] of x.lines.entries()) {
    const k = `stavek ${i + 1}`;
    if (typeof l !== 'string' || l.length < 8 || l.length > OPIS_MAX) { err.push(`${k}: dolžina ${l?.length}`); continue; }
    const n = leaksName(l, hero);
    if (n) err.push(`${k} vsebuje »${n}«`);
    for (const p of [...hero.teams, hero.home]) if (p && leaksName(l, { name: p, aliases: [], alterEgo: null })) err.push(`${k} vsebuje »${p}«`);
    if (/\b(19|20)\d\d\b/.test(l)) err.push(`${k}: letnica`);
    if (/["„“”»«]/.test(l)) err.push(`${k}: narekovaji`);
    if (/[^\u0000-\u024f\u2010-\u2026]/.test(l)) err.push(`${k}: nenavaden znak`);
    for (const d of hints?.dossier || []) if (jaccard(l, d) > 0.5) err.push(`${k} je preveč podoben dosjeju: »${d}«`);
  }
  if (new Set(x.lines).size !== x.lines.length) err.push('ponovljen stavek');
  return err;
}

/** Jaccardova podobnost besed (brez šumnikov in ločil). */
export function jaccard(a, b) {
  const A = new Set(toks(a)), B = new Set(toks(b));
  if (!A.size && !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / (A.size + B.size - n);
}

/** Bazen Opisa: Mešano brez likov z dvomljivim stavkom 4 ali 5 (indeks 3 ali 4). */
export function opisPool(heroes, descriptions) {
  return heroes.filter(h => {
    const x = descriptions[h.id];
    return x && x.lines?.length === OPIS_COUNT && !x.unsure.some(i => i >= 3);
  }).map(h => h.id);
}

/* ---------------------------------------------------------------- silhueta */

/** Dovoljene vrednosti silhuete (izris: silhouette-svg.js). */
export const SIL_VALUES = {
  build: ['slim', 'normal', 'bulky', 'giant', 'small'],
  head: ['bare', 'mask', 'cowl-ears', 'horns', 'horn', 'helmet', 'helmet-fin', 'hood', 'crown', 'bucket', 'bowl', 'top-hat', 'hat', 'witch-hat', 'bird-skull'],
  cape: ['none', 'short', 'long', 'tattered'],
  wings: ['none', 'feathered', 'bat', 'mech', 'insect', 'flame'],
  tail: ['none', 'thin', 'thick'],
  prop: ['none', 'shield', 'hammer', 'bow', 'sword', 'dual-swords', 'claws', 'staff', 'gun', 'whip', 'trident', 'lasso', 'spear', 'axe',
    'club', 'knives', 'cane', 'bomb', 'umbrella', 'chain', 'board', 'boomerang'],
  hair: ['none', 'short', 'long', 'wild', 'flame', 'pigtails'],
  extras: ['antennae', 'glowing-eyes', 'jetpack', 'cloak-collar', 'belt-pouches', 'tentacles', 'chest-light', 'goggles', 'visor', 'beard',
    'pointy-ears', 'spikes', 'mech-arm', 'tiara', 'eyepatch', 'glasses', 'trench-coat', 'bracelets', 'quiver', 'big-eyes', 'energy-hands',
    'sparks', 'flames', 'rocks', 'branches', 'robe', 'skirt', 'scarf', 'wheelchair', 'stretch-arm', 'skull-face', 'skull-chest', 'markings',
    'tongue', 'big-head', 'monocle', 'cables', 'half-face', 'scope', 'fins', 'streak', 'beak', 'sand', 'glider', 'drips', 'robot', 'gauntlet',
    'forehead-gem', 'ankle-wings', 'bubble', 'screen-face', 'tuning-fork', 'glitch', 'shoulder-cannon', 'cards', 'big-grin', 'metal-face'],
};
export const SIL_KEYS = ['build', 'head', 'cape', 'wings', 'tail', 'prop', 'hair'];
export const SIL_MAX_EXTRAS = 3;
/** Največ toliko likov sme imeti isti podpis, da je lik v bazenu (edinstven ali deljen z največ 2 drugima). */
export const SIL_SHARE_MAX = 3;
/** Stopnje po napačnih poskusih: 0 obris · 1 barve (w ≥ 2) · 2 simbol (w ≥ 4) · 3 univerzum in ekipa (w ≥ 6). */
export const SIL_STAGE_AT = [0, 2, 4, 6];
export const SIL_SHARE = ['⬛', '🎨', '🔣', '🌌'];
export const silStage = wrong => { const w = Math.max(0, wrong | 0); return w >= 6 ? 3 : w >= 4 ? 2 : w >= 2 ? 1 : 0; };
/** Stopnja na kartici »Dosje razkrit« (vse za izris: barve + simbol). */
export const SIL_CARD_STAGE = 2;

/** Napake v vnosu silhuete (prazno = v redu). */
export function validateSilhouette(x) {
  const err = [];
  if (!x) return ['manjka silhueta'];
  for (const k of SIL_KEYS) if (!SIL_VALUES[k].includes(x[k])) err.push(`${k} ${x[k]}`);
  if (!Array.isArray(x.extras) || x.extras.length > SIL_MAX_EXTRAS || x.extras.some(e => !SIL_VALUES.extras.includes(e))) err.push('extras ' + x.extras);
  else if (new Set(x.extras).size !== x.extras.length) err.push('extras se ponavljajo');
  if (!Array.isArray(x.unsure) || x.unsure.some(u => ![...SIL_KEYS, 'extras'].includes(u))) err.push('unsure');
  return err;
}

/** Podpis oblike (vse vrednosti brez barv) — enak podpis = enaka silhueta. */
export const silSignature = x => [...SIL_KEYS.map(k => x[k]), [...x.extras].sort().join('+')].join('|');

/**
 * Bazen Silhuete: liki brez dvomljivih polj, katerih podpis ima največ SIL_SHARE_MAX likov.
 * @returns {string[]} id-ji
 */
export function silhouettePool(heroes, sil) {
  const count = new Map();
  for (const h of heroes) if (sil[h.id]) { const k = silSignature(sil[h.id]); count.set(k, (count.get(k) || 0) + 1); }
  return heroes.filter(h => sil[h.id] && !sil[h.id].unsure.length && count.get(silSignature(sil[h.id])) <= SIL_SHARE_MAX).map(h => h.id);
}

/** Samo oblika (brez unsure) — to strežnik vrne na stopnji 0. */
export const silShape = x => ({ ...Object.fromEntries(SIL_KEYS.map(k => [k, x[k]])), extras: x.extras.slice() });

/**
 * Sestavljen opis silhuete za stopnjo (ISTO kot private.herodle_hints_for v SQL).
 * @param {{build:string, …, palette:string[], symbol:string|null}} entry SIL[id] + palette in symbol iz hints.js
 */
export function silVisible(entry, stage, hero) {
  const out = { stage, shape: silShape(entry) };
  if (stage >= 1) out.palette = entry.palette.slice();
  if (stage >= 2) out.symbol = entry.symbol ?? null;
  if (stage >= 3) { out.universe = hero.universe; out.team = hero.teams[0] || 'Brez ekipe'; }
  return out;
}

/** Vnos za način (offline / arhiv / vadba): Opis → DESCRIPTIONS[id], Silhueta → SIL[id] + paleta in simbol. */
export function hintEntry(mode, id, { HINTS, DESCRIPTIONS = null, SIL = null }) {
  if (mode === 'opis') return DESCRIPTIONS[id];
  if (mode === 'silhueta') return { ...SIL[id], palette: HINTS[id].palette, symbol: HINTS[id].symbol };
  return HINTS[id];
}

/** Rešeno v največ 3 poskusih (dosežek oba-pogleda). */
export const OBA_POGLEDA_MAX = 3;
