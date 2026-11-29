/* =====================================================================
   HERODLE — način Skupine 👥 (prompt 43): kategorije, generator, pravila, deljenje.
   Čista logika (brez DOM-a), testirana v tests/herodle5.js.

   Uganka: 16 likov, ki jih je treba razvrstiti v 4 skrite skupine po 4.
     generate(heroes, seed, date) → { date, tiles[16], groups[4]: { id, label, level, d, ids[4] } }
   Zagotovila (test na 2000 seedih):
     • vsak od 16 likov ZANESLJIVO ustreza natanko eni od 4 izbranih kategorij in ni »dvomljiv«
       (unsure) za nobeno drugo → rešitev je enolična;
     • vsaj ena skupina je zavajajoča: obstaja druga kategorija, ki jo izpolnjujejo vsi 4 člani skupine
       IN vsaj en lik iz druge skupine (na mreži »izgleda«, kot da jih sodi 5 skupaj);
     • težavnost sledi tednu (logic.dayLevel): pon/tor lažje kategorije in liki fame 1, vikend težje.
   Isti seed = ista uganka. Online seed je skriven (tools/herodle-groups.mjs → tabela herodle_groups),
   offline javen: offlineSeed(date). Ker je generator javen, lahko goljuf brez strežniškega seeda le ugiba.
   ===================================================================== */
import { rng } from '../../shared/util.js';
import { colorName, dayLevel, dayFame, fameDist, puzzleNumber, chiliTag, TEAMS } from './logic.js';
import { CURATED } from './groups-curated.js';

export const MODE_ID = 'skupine';
export const META = { id: MODE_ID, label: 'Skupine', icon: '👥' };
export const LIVES = 4;
export const GROUP_SIZE = 4;
export const GROUP_COUNT = 4;
/** Težavnost skupine v uganki (1 najlažja … 4 najtežja): naše barve in oznake. */
export const LEVELS = {
  1: { sq: '🟫', label: 'lahka', cls: 'l1' },
  2: { sq: '⬜', label: 'srednja', cls: 'l2' },
  3: { sq: '🟨', label: 'težka', cls: 'l3' },
  4: { sq: '🟪', label: 'kozmična', cls: 'l4' },
};
/** Ciljne težavnosti kategorij (d) po težavnosti dne (1 lahko · 2 srednje · 3 težko). */
export const PROFILE = { 1: [1, 2, 2, 3], 2: [1, 2, 3, 4], 3: [2, 3, 4, 5] };
export const XP_SOLVED = 15, XP_CLEAN = 10, XP_SUPER = 20;

/* ------------------------------------------------------------------ kategorije */

const BIG_TEAMS = new Set(['Avengers', 'Justice League', 'X-Men', 'Guardians', 'Fantastic Four', 'Suicide Squad']);
const SPECIES_LABEL = {
  Bog: 'Bogovi', Polbog: 'Polbogovi', Vesoljec: 'Vesoljci', Atlantid: 'Atlantidi', Eternal: 'Eternali', Android: 'Androidi',
  Mutant: 'Mutanti', Simbiot: 'Simbioti', Inhuman: 'Inhumani', Demon: 'Demoni',
};
const ORIGIN_LABEL = {
  Tehnologija: 'Moč jim da tehnologija', Božanski: 'Božanske moči', Nesreča: 'Moči so dobili v nesreči', Magija: 'Moč iz magije',
  Rojen: 'Moči imajo od rojstva', Zelišče: 'Moč iz zelišča', Trening: 'Izurjeni borci (trening)', Serum: 'Moč iz seruma',
  Kozmično: 'Kozmične moči', Brez: 'Brez posebnih moči',
};
const EASY_HOMES = new Set(['Gotham', 'Wakanda', 'Asgard', 'Knowhere', 'Metropolis']);
const MCU_PHASES = [
  { n: 1, from: 2008, to: 2012 }, { n: 2, from: 2013, to: 2015 }, { n: 3, from: 2016, to: 2019 },
];
const MAX_SIZE = 100;
const MIN_SIZE = 4;

const firstName = a => { const f = String(a).split(/\s+/)[0].replace(/[.,]$/, ''); return f === 'Christopher' ? 'Chris' : f; };

const catMemo = new WeakMap();

/**
 * Vse kategorije za like (samodejne iz podatkov + ročne). Memo po seznamu likov.
 * @returns {{id:string, label:string, d:number, kind:string, ids:Set<string>, maybe:Set<string>}[]}
 */
export function buildCategories(heroes) {
  if (catMemo.has(heroes)) return catMemo.get(heroes);
  const known = new Set(heroes.map(h => h.id));
  const out = [];
  const add = (id, label, d, kind, members, maybe = []) => {
    const ids = new Set(members.filter(x => known.has(x)));
    const mb = new Set(maybe.filter(x => known.has(x) && !ids.has(x)));
    if (ids.size < MIN_SIZE || ids.size > MAX_SIZE) return;
    out.push({ id, label, d, kind, ids, maybe: mb });
  };
  /** Samodejna kategorija: test(h) → ali ustreza; liki z `field` v unsure so dvomljivi. */
  const auto = (id, label, d, kind, field, test) => {
    const yes = [], maybe = [];
    for (const h of heroes) {
      // neznana vrednost polja: lik je »dvomljiv« za vse kategorije te vrste
      if ([].concat(field).some(f => h.unsure.includes(f))) { maybe.push(h.id); continue; }
      if (test(h)) yes.push(h.id);
    }
    add(id, label, d, kind, yes, maybe);
  };

  for (const t of TEAMS) {
    auto(`team:${t}`, `Člani ekipe ${t}`, BIG_TEAMS.has(t) ? 1 : 2, 'team', 'teams', h => h.teams.includes(t));
    const any = heroes.filter(h => h.teams.includes(t)).length, main = heroes.filter(h => h.teams[0] === t).length;
    if (main !== any) auto(`team1:${t}`, `Glavna ekipa: ${t}`, 3, 'team1', 'teams', h => h.teams[0] === t);
  }
  for (const [s, label] of Object.entries(SPECIES_LABEL)) {
    auto(`species:${s}`, label, ['Mutant', 'Vesoljec', 'Bog'].includes(s) ? 2 : 3, 'species', 'species', h => h.species === s);
  }
  for (const [o, label] of Object.entries(ORIGIN_LABEL)) auto(`origin:${o}`, label, 3, 'origin', 'origins', h => h.origins.includes(o));
  auto('side:Zlobec', 'Zlobci', 1, 'side', 'alignment', h => h.alignment === 'Zlobec');
  auto('side:Antijunak', 'Antijunaki', 2, 'side', 'alignment', h => h.alignment === 'Antijunak');
  auto('gender:Ž', 'Junakinje in zlobke', 1, 'gender', 'gender', h => h.gender === 'Ž');
  const homes = [...new Set(heroes.map(h => h.home))];
  for (const home of homes) auto(`home:${home}`, `Dom: ${home}`, EASY_HOMES.has(home) ? 2 : 3, 'home', 'home', h => h.home === home);
  for (let dec = 1930; dec <= 2020; dec += 10) {
    auto(`comic:${dec}`, `Prvi strip: ${dec}–${dec + 9}`, 5, 'comic', 'firstComic', h => h.firstComic >= dec && h.firstComic < dec + 10);
  }
  for (let y = 2008; y <= 2026; y++) auto(`mcu:${y}`, `Debi v MCU leta ${y}`, 5, 'mcu', 'mcuDebut', h => h.mcuDebut === y);
  for (const p of MCU_PHASES) {
    auto(`phase:${p.n}`, `Debi v ${p.n}. fazi MCU (${p.from}–${p.to})`, 4, 'phase', 'mcuDebut', h => h.mcuDebut != null && h.mcuDebut >= p.from && h.mcuDebut <= p.to);
  }
  auto('medium:netflix', 'Prvič v MCU na Netflixu', 3, 'medium', 'medium', h => h.medium === 'netflix');
  auto('medium:disney+', 'Prvič v MCU na Disney+', 3, 'medium', 'medium', h => h.medium === 'disney+');
  const byId = new Map(heroes.map(h => [h.id, h]));
  for (const nid of new Set(heroes.map(h => h.nemesis).filter(n => byId.has(n)))) {
    auto(`nemesis:${nid}`, `Njihov glavni nasprotnik: ${byId.get(nid).name}`, 3, 'nemesis', 'nemesis', h => h.nemesis === nid);
  }
  // isti igralec v več vlogah
  const actorCount = new Map();
  for (const h of heroes) for (const a of new Set(h.actors)) actorCount.set(a, (actorCount.get(a) || 0) + 1);
  auto('actor:multi', 'Njihov igralec je igral še drug lik iz igre', 5, 'actor', 'actors', h => h.actors.some(a => actorCount.get(a) > 1));
  const names = new Set(heroes.flatMap(h => h.actors.map(firstName)).filter(n => n.length >= 3));
  for (const n of names) auto(`actorname:${n}`, `Igral jih je ${n}`, 4, 'actorname', 'actors', h => h.actors.some(a => firstName(a) === n));
  // prevladujoča barva kostuma (vidna na žetonu kot trak)
  for (const c of new Set(heroes.map(h => colorName(h.color)))) auto(`color:${c}`, `Prevladujoča barva kostuma: ${c}`, 2, 'color', [], h => colorName(h.color) === c);
  // ročne
  for (const c of CURATED) add(c.id, c.label, c.d, 'r', c.ids, c.unsure);
  catMemo.set(heroes, out);
  return out;
}

/* ------------------------------------------------------------------ generator */

export const offlineSeed = date => `herodle-skupine:${date}`;
/** Prvi dan ugank v Supabase (herodle_groups); prejšnji dnevi arhiva so iz javnega seeda (brez klica strežnika). */
export const ONLINE_FROM = '2026-11-29';

const has = (cat, id) => cat.ids.has(id);
const touches = (cat, id) => cat.ids.has(id) || cat.maybe.has(id);

/**
 * Sestavi uganko (deterministično iz seeda).
 * @param {object[]} heroes
 * @param {string} seed
 * @param {string} date 'YYYY-MM-DD' (težavnost tedna)
 */
export function generate(heroes, seed, date) {
  const cats = buildCategories(heroes);
  const byId = new Map(heroes.map(h => [h.id, h]));
  const rand = rng(`${seed}|${date}`);
  const lvl = dayLevel(date) || 2;
  const want = dayFame(date) || [1, 2];
  const profile = PROFILE[lvl];
  const byD = d => cats.filter(c => c.d === d);
  const pickN = (list, n) => rand.shuffle(list)
    .map((id, i) => ({ id, k: fameDist(byId.get(id).fame, want), i }))
    .sort((a, b) => a.k - b.k || a.i - b.i).slice(0, n).map(x => x.id);

  for (let attempt = 0; attempt < 5000; attempt++) {
    // 1) štiri kategorije po profilu dne (največ ena na vrsto, razen ročnih)
    const chosen = [];
    for (const d of profile) {
      const opts = byD(d).filter(c => !chosen.includes(c) && (c.kind === 'r' || !chosen.some(x => x.kind === c.kind)));
      if (!opts.length) break;
      chosen.push(rand.pick(opts));
    }
    if (chosen.length !== GROUP_COUNT) continue;
    // 2) izključni kandidati: zanesljivo v svoji, v nobeni drugi (niti dvomljivo)
    const excl = chosen.map((c, i) => [...c.ids].filter(id => !chosen.some((o, j) => j !== i && touches(o, id))));
    if (excl.some(e => e.length < GROUP_SIZE)) continue;
    // 3) zavajajoča skupina: kategorija K (ni izbrana), ki jo izpolnijo 4 člani skupine i in lik skupine j
    const order = rand.shuffle([0, 1, 2, 3]);
    let plan = null;
    for (const i of order) {
      const ks = rand.shuffle(cats.filter(k => !chosen.includes(k) && excl[i].filter(id => has(k, id)).length >= GROUP_SIZE
        && chosen.some((_, j) => j !== i && excl[j].some(id => has(k, id)))));
      if (!ks.length) continue;
      const k = ks[0];
      const js = rand.shuffle([0, 1, 2, 3].filter(j => j !== i && excl[j].some(id => has(k, id))));
      plan = { i, j: js[0], k };
      break;
    }
    if (!plan) continue;
    // 4) člani
    const members = [];
    members[plan.i] = pickN(excl[plan.i].filter(id => has(plan.k, id)), GROUP_SIZE);
    const decoy = pickN(excl[plan.j].filter(id => has(plan.k, id)), 1)[0];
    members[plan.j] = [decoy, ...pickN(excl[plan.j].filter(id => id !== decoy), GROUP_SIZE - 1)];
    for (let i = 0; i < GROUP_COUNT; i++) if (!members[i]) members[i] = pickN(excl[i], GROUP_SIZE);
    // 5) stopnje v uganki: po težavnosti kategorije (pri enaki: večja kategorija = lažja)
    const idx = [0, 1, 2, 3].sort((a, b) => chosen[a].d - chosen[b].d || chosen[b].ids.size - chosen[a].ids.size || a - b);
    const groups = idx.map((i, n) => ({ id: chosen[i].id, label: chosen[i].label, level: n + 1, d: chosen[i].d, ids: members[i] }));
    const tiles = rand.shuffle(groups.flatMap(g => g.ids));
    return { date, tiles, groups };
  }
  throw new Error('skupine: uganke ni bilo mogoče sestaviti');
}

/**
 * Napake uganke (prazno = v redu): 16 različnih likov, 4×4, vsak lik zanesljivo v natanko eni
 * izbrani kategoriji in v nobeni drugi niti dvomljivo.
 */
export function validatePuzzle(p, heroes) {
  const err = [];
  const cats = new Map(buildCategories(heroes).map(c => [c.id, c]));
  const all = p.groups.flatMap(g => g.ids);
  if (p.groups.length !== GROUP_COUNT) err.push('skupin ni 4');
  if (p.groups.some(g => g.ids.length !== GROUP_SIZE)) err.push('skupina nima 4 likov');
  if (new Set(all).size !== 16 || p.tiles.length !== 16 || p.tiles.some(t => !all.includes(t))) err.push('ploščice');
  const chosen = p.groups.map(g => cats.get(g.id));
  if (chosen.some(c => !c)) { err.push('neznana kategorija'); return err; }
  for (const [i, g] of p.groups.entries()) {
    for (const id of g.ids) {
      if (!chosen[i].ids.has(id)) err.push(`${id} ni v ${g.id}`);
      for (const [j, c] of chosen.entries()) if (j !== i && touches(c, id)) err.push(`${id} se ujema tudi z ${c.id}`);
    }
  }
  if ([...p.groups].map(g => g.level).sort().join() !== '1,2,3,4') err.push('stopnje');
  return err;
}

/** Zavajajoče kategorije: K izpolnijo vsi 4 člani ene skupine in vsaj en lik iz druge. */
export function decoys(p, heroes) {
  const cats = buildCategories(heroes);
  const chosenIds = new Set(p.groups.map(g => g.id));
  const out = [];
  for (const k of cats) {
    if (chosenIds.has(k.id)) continue;
    for (const g of p.groups) {
      if (!g.ids.every(id => k.ids.has(id))) continue;
      const extra = p.tiles.filter(t => !g.ids.includes(t) && k.ids.has(t));
      if (extra.length) out.push({ group: g.id, cat: k.id, extra });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ pravila */

export const keyOf = ids => [...ids].sort().join(',');

/** Prazno stanje uganke (lokalno; online ga dopolni strežnik). */
export const freshGame = () => ({ found: [], tries: [], mistakes: 0, solved: false, lost: false, all: null, reported: false, startedAt: null, ms: null });

/**
 * Presodi izbor 4 likov glede na rešitev (čisto).
 * @returns {{group:object|null, oneAway:boolean}}
 */
export function judge(puzzle, ids) {
  for (const g of puzzle.groups) {
    const n = ids.filter(id => g.ids.includes(id)).length;
    if (n === GROUP_SIZE) return { group: g, oneAway: false };
    if (n === GROUP_SIZE - 1) return { group: null, oneAway: true };
  }
  return { group: null, oneAway: false };
}

/**
 * En poskus (čisto, enaka pravila kot private.herodle_groups_check v SQL).
 * @param {{groups:object[]}} puzzle
 * @param {ReturnType<typeof freshGame>} st
 * @param {string[]} ids izbranih 4
 * @returns {{kind:'correct'|'wrong'|'repeat'|'invalid'|'finished', oneAway?:boolean, group?:object, state:object}}
 */
export function step(puzzle, st, ids) {
  if (st.solved || st.lost) return { kind: 'finished', state: st };
  const uniq = [...new Set(ids)];
  const tiles = new Set(puzzle.groups.flatMap(g => g.ids));
  const foundIds = new Set(st.found.flatMap(g => g.ids));
  if (uniq.length !== GROUP_SIZE || uniq.some(id => !tiles.has(id) || foundIds.has(id))) return { kind: 'invalid', state: st };
  const key = keyOf(uniq);
  if (st.tries.some(t => keyOf(t) === key)) return { kind: 'repeat', state: st };
  const { group, oneAway } = judge(puzzle, uniq);
  const tries = [...st.tries, uniq];
  if (group) {
    const found = [...st.found, group];
    const solved = found.length === GROUP_COUNT;
    return { kind: 'correct', group, state: { ...st, tries, found, solved, all: solved ? puzzle.groups : st.all } };
  }
  const mistakes = st.mistakes + 1;
  const lost = mistakes >= LIVES;
  return { kind: 'wrong', oneAway, state: { ...st, tries, mistakes, lost, all: lost ? puzzle.groups : st.all } };
}

/** XP za dnevne Skupine: 15 (+10 brez napake). Poraz 0. */
export const xpFor = ({ solved, mistakes }) => (solved ? XP_SOLVED + (mistakes === 0 ? XP_CLEAN : 0) : 0);

/* ------------------------------------------------------------------ deljenje (brez imen) */

/** Vrstice barvnih kvadratkov po poskusih (stopnja skupine vsakega izbranega lika). */
export function shareRows(tries, groups) {
  const lv = new Map(groups.flatMap(g => g.ids.map(id => [id, g.level])));
  return tries.map(t => t.map(id => LEVELS[lv.get(id)]?.sq || '⬛').join(''));
}

/** Ena vrstica rezultata: »👥 Skupine 1 ❤️‍🩹« (število napak) ali »👥 Skupine X ❤️‍🩹«. */
export function shareLine({ solved, mistakes }) {
  return `${META.icon} Skupine ${solved ? mistakes : 'X'} ❤️‍🩹`;
}

/** Besedilo za deljenje: glava + vrstice kvadratkov. BREZ imen likov in skupin. */
export function shareText({ date, solved, mistakes, tries, groups, archive = false }) {
  return [`Herodle #${puzzleNumber(date)}${chiliTag(date)}${archive ? ' (arhiv)' : ''} · ${shareLine({ solved, mistakes })}`, ...shareRows(tries, groups)].join('\n');
}

export const SUPER_LINE = '🌟 Super dan';
