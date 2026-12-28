/* =====================================================================
   HERODLE — način Skupine 👥 (prompt 43) in nedeljski Mega 🧩 5×5 (prompt 69): kategorije, generator, pravila, namig, razlaga, deljenje.
   Čista logika (brez DOM-a), testirana v tests/herodle5.js in tests/herodle10.js. Obliki sta v FORMATS (velikost, število skupin, življenja, namigi).

   Uganka: 16 likov, ki jih je treba razvrstiti v 4 skrite skupine po 4.
     generate(heroes, seed, date) → { date, tiles[16], groups[4]: { id, label, level, d, ids[4] } }
   Zagotovila (test na 2000 seedih):
     • vsak od 16 likov ZANESLJIVO ustreza natanko eni od 4 izbranih kategorij in ni »dvomljiv«
       (unsure) za nobeno drugo → rešitev je enolična;
     • vsaj ena skupina je zavajajoča: obstaja druga kategorija, ki jo izpolnjujejo vsi 4 člani skupine
       IN vsaj en lik iz druge skupine (na mreži »izgleda«, kot da jih sodi 5 skupaj);
     • težavnost sledi tednu (logic.dayLevel): pon/tor lažje kategorije in liki fame 1, vikend težje.
   Isti seed = ista uganka. Online seed je skriven (tools/herodle-groups.mjs → tabela herodle_groups),
   offline javen: offlineSeed(date, način). Ker je generator javen, lahko goljuf brez strežniškega seeda le ugiba.
   ===================================================================== */
import { rng } from '../../shared/util.js';
import { colorName, dayLevel, dayFame, fameDist, puzzleNumber, chiliTag, TEAMS, MEGA_MODE_ID } from './logic.js';
import { CURATED } from './groups-curated.js';

export const MODE_ID = 'skupine';
export const META = { id: MODE_ID, label: 'Skupine', icon: '👥' };
export const LIVES = 4;
export const GROUP_SIZE = 4;
export const GROUP_COUNT = 4;
export const MEGA_ID = MEGA_MODE_ID;
/**
 * Oblike uganke. Ista pravila so v private.herodle_groups_cfg (SQL) — pri spremembi popravi oboje.
 * size likov na skupino · count skupin · lives življenj · hints največ namigov · decoys najmanj zavajajočih skupin
 */
export const FORMATS = {
  [MODE_ID]: { id: MODE_ID, label: 'Skupine', icon: '👥', size: GROUP_SIZE, count: GROUP_COUNT, lives: LIVES, hints: 1, decoys: 1, profile: null, fame: null },
  [MEGA_ID]: { id: MEGA_ID, label: 'Mega', icon: '🧩', size: 5, count: 5, lives: 5, hints: 2, decoys: 2, profile: [1, 2, 3, 4, 5], fame: [2, 3] },
};
const NORMAL = FORMATS[MODE_ID], MEGA = FORMATS[MEGA_ID];
export const isGroupsMode = m => m === MODE_ID || m === MEGA_ID;
export const formatOf = mode => FORMATS[mode] || NORMAL;
/** Oblika uganke po številu skupin. */
const formatFor = p => (p.groups.length === MEGA.count ? MEGA : NORMAL);
/** Težavnost skupine v uganki (1 najlažja … 4 najtežja, v Mega 5): naše barve in oznake. */
export const LEVELS = {
  1: { sq: '🟫', label: 'lahka', cls: 'l1' },
  2: { sq: '⬜', label: 'srednja', cls: 'l2' },
  3: { sq: '🟨', label: 'težka', cls: 'l3' },
  4: { sq: '🟪', label: 'kozmična', cls: 'l4' },
  5: { sq: '🟥', label: 'legendarna', cls: 'l5' },   // samo Mega
};
/** Ciljne težavnosti kategorij (d) po težavnosti dne (1 lahko · 2 srednje · 3 težko). */
export const PROFILE = { 1: [1, 2, 2, 3], 2: [1, 2, 3, 4], 3: [2, 3, 4, 5] };
export const XP_SOLVED = 15, XP_CLEAN = 10, XP_SUPER = 20;
export const XP_MEGA = 25, XP_MEGA_CLEAN = 15;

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
 * phrase: povedek za razlago (»ima dom »Gotham««), fact(h): podatek lika za »Zakaj?« ('' pri ročnih kategorijah).
 * @returns {{id:string, label:string, d:number, kind:string, ids:Set<string>, maybe:Set<string>, phrase:string, fact:(h:object)=>string}[]}
 */
export function buildCategories(heroes) {
  if (catMemo.has(heroes)) return catMemo.get(heroes);
  const known = new Set(heroes.map(h => h.id));
  const out = [];
  const add = (id, label, d, kind, members, maybe = [], phrase = '', fact = () => '') => {
    const ids = new Set(members.filter(x => known.has(x)));
    const mb = new Set(maybe.filter(x => known.has(x) && !ids.has(x)));
    if (ids.size < MIN_SIZE || ids.size > MAX_SIZE) return;
    out.push({ id, label, d, kind, ids, maybe: mb, phrase, fact });
  };
  /** Samodejna kategorija: test(h) → ali ustreza; liki z `field` v unsure so dvomljivi. */
  const auto = (id, label, d, kind, field, test, phrase, fact) => {
    const yes = [], maybe = [];
    for (const h of heroes) {
      // neznana vrednost polja: lik je »dvomljiv« za vse kategorije te vrste
      if ([].concat(field).some(f => h.unsure.includes(f))) { maybe.push(h.id); continue; }
      if (test(h)) yes.push(h.id);
    }
    add(id, label, d, kind, yes, maybe, phrase, fact);
  };

  for (const t of TEAMS) {
    auto(`team:${t}`, `Člani ekipe ${t}`, BIG_TEAMS.has(t) ? 1 : 2, 'team', 'teams', h => h.teams.includes(t), `je v ekipi ${t}`, h => `ekipe: ${h.teams.join(', ')}`);
    const any = heroes.filter(h => h.teams.includes(t)).length, main = heroes.filter(h => h.teams[0] === t).length;
    if (main !== any) auto(`team1:${t}`, `Glavna ekipa: ${t}`, 3, 'team1', 'teams', h => h.teams[0] === t, `ima za glavno ekipo ${t}`, h => `glavna ekipa: ${h.teams[0]}`);
  }
  for (const [s, label] of Object.entries(SPECIES_LABEL)) {
    auto(`species:${s}`, label, ['Mutant', 'Vesoljec', 'Bog'].includes(s) ? 2 : 3, 'species', 'species', h => h.species === s, `je vrste »${s}«`, h => `vrsta: ${h.species}`);
  }
  for (const [o, label] of Object.entries(ORIGIN_LABEL)) auto(`origin:${o}`, label, 3, 'origin', 'origins', h => h.origins.includes(o),
    `ima izvor moči »${o}«`, h => `izvor moči: ${h.origins.join(', ')}`);
  auto('side:Zlobec', 'Zlobci', 1, 'side', 'alignment', h => h.alignment === 'Zlobec', 'sodi med zlobce', h => `stran: ${h.alignment}`);
  auto('side:Antijunak', 'Antijunaki', 2, 'side', 'alignment', h => h.alignment === 'Antijunak', 'sodi med antijunake', h => `stran: ${h.alignment}`);
  auto('gender:Ž', 'Junakinje in zlobke', 1, 'gender', 'gender', h => h.gender === 'Ž', 'je ženski lik', h => `spol: ${h.gender}`);
  const homes = [...new Set(heroes.map(h => h.home))];
  for (const home of homes) auto(`home:${home}`, `Dom: ${home}`, EASY_HOMES.has(home) ? 2 : 3, 'home', 'home', h => h.home === home,
    `ima dom »${home}«`, h => `dom: ${h.home}`);
  for (let dec = 1930; dec <= 2020; dec += 10) {
    auto(`comic:${dec}`, `Prvi strip: ${dec}–${dec + 9}`, 5, 'comic', 'firstComic', h => h.firstComic >= dec && h.firstComic < dec + 10,
      `ima prvi strip iz let ${dec}–${dec + 9}`, h => `prvi strip: ${h.firstComic}`);
  }
  for (let y = 2008; y <= 2026; y++) auto(`mcu:${y}`, `Debi v MCU leta ${y}`, 5, 'mcu', 'mcuDebut', h => h.mcuDebut === y,
    `ima debi v MCU leta ${y}`, h => `debi v MCU: ${h.mcuDebut}`);
  for (const p of MCU_PHASES) {
    auto(`phase:${p.n}`, `Debi v ${p.n}. fazi MCU (${p.from}–${p.to})`, 4, 'phase', 'mcuDebut', h => h.mcuDebut != null && h.mcuDebut >= p.from && h.mcuDebut <= p.to,
      `ima debi v ${p.n}. fazi MCU`, h => `debi v MCU: ${h.mcuDebut}`);
  }
  auto('medium:netflix', 'Prvič v MCU na Netflixu', 3, 'medium', 'medium', h => h.medium === 'netflix', 'ima prvi nastop v MCU na Netflixu', () => 'prvi nastop v MCU: Netflix');
  auto('medium:disney+', 'Prvič v MCU na Disney+', 3, 'medium', 'medium', h => h.medium === 'disney+', 'ima prvi nastop v MCU na Disney+', () => 'prvi nastop v MCU: Disney+');
  const byId = new Map(heroes.map(h => [h.id, h]));
  for (const nid of new Set(heroes.map(h => h.nemesis).filter(n => byId.has(n)))) {
    auto(`nemesis:${nid}`, `Njihov glavni nasprotnik: ${byId.get(nid).name}`, 3, 'nemesis', 'nemesis', h => h.nemesis === nid,
      `ima za glavnega nasprotnika lik ${byId.get(nid).name}`, () => `glavni nasprotnik: ${byId.get(nid).name}`);
  }
  // isti igralec v več vlogah
  const actorCount = new Map();
  for (const h of heroes) for (const a of new Set(h.actors)) actorCount.set(a, (actorCount.get(a) || 0) + 1);
  auto('actor:multi', 'Njihov igralec je igral še drug lik iz igre', 5, 'actor', 'actors', h => h.actors.some(a => actorCount.get(a) > 1),
    'ima igralca, ki je igral še drug lik iz igre,', h => `v igri večkrat: ${h.actors.filter(a => actorCount.get(a) > 1).join(', ')}`);
  const names = new Set(heroes.flatMap(h => h.actors.map(firstName)).filter(n => n.length >= 3));
  for (const n of names) auto(`actorname:${n}`, `Igral jih je ${n}`, 4, 'actorname', 'actors', h => h.actors.some(a => firstName(a) === n),
    `ima igralca z imenom ${n}`, h => `v vlogi: ${h.actors.filter(a => firstName(a) === n).join(', ')}`);
  // prevladujoča barva kostuma (vidna na žetonu kot trak)
  for (const c of new Set(heroes.map(h => colorName(h.color)))) auto(`color:${c}`, `Prevladujoča barva kostuma: ${c}`, 2, 'color', [], h => colorName(h.color) === c,
    `ima kostum pretežno v barvi »${c}«`, h => `barva kostuma: ${colorName(h.color)}`);
  // ročne
  for (const c of CURATED) add(c.id, c.label, c.d, 'r', c.ids, c.unsure, c.phrase);
  catMemo.set(heroes, out);
  return out;
}

/* ------------------------------------------------------------------ generator */

export const offlineSeed = (date, mode = MODE_ID) => `herodle-${mode}:${date}`;
/** Prvi dan ugank v Supabase (herodle_groups); prejšnji dnevi arhiva so iz javnega seeda (brez klica strežnika). */
export const ONLINE_FROM = '2026-11-29';
/** Prva nedelja v herodle_groups_mega; prejšnje nedelje v arhivu so iz javnega seeda. */
export const MEGA_ONLINE_FROM = '2027-01-03';
export const onlineFrom = mode => (mode === MEGA_ID ? MEGA_ONLINE_FROM : ONLINE_FROM);

const has = (cat, id) => cat.ids.has(id);
const touches = (cat, id) => cat.ids.has(id) || cat.maybe.has(id);

/**
 * Sestavi uganko (deterministično iz seeda).
 * @param {object[]} heroes
 * @param {string} seed
 * @param {string} date 'YYYY-MM-DD' (težavnost tedna; Mega ima vedno profil vikenda)
 * @param {string} mode oblika (FORMATS); 4×4 je bajtno enak kot pred promptom 69 (tests/fixtures/herodle-groups-4x4.json)
 */
export function generate(heroes, seed, date, mode = MODE_ID) {
  const f = formatOf(mode), { size, count } = f;
  const slots = Array.from({ length: count }, (_, i) => i);
  const cats = buildCategories(heroes);
  const byId = new Map(heroes.map(h => [h.id, h]));
  const rand = rng(`${seed}|${date}`);
  const lvl = dayLevel(date) || 2;
  const want = f.fame || dayFame(date) || [1, 2];
  const profile = f.profile || PROFILE[lvl];
  const byD = d => cats.filter(c => c.d === d && c.ids.size >= size);
  const pickN = (list, n) => rand.shuffle(list)
    .map((id, i) => ({ id, k: fameDist(byId.get(id).fame, want), i }))
    .sort((a, b) => a.k - b.k || a.i - b.i).slice(0, n).map(x => x.id);

  for (let attempt = 0; attempt < 20000; attempt++) {
    // 1) kategorije po profilu dne (največ ena na vrsto, razen ročnih)
    const chosen = [];
    for (const d of profile) {
      const opts = byD(d).filter(c => !chosen.includes(c) && (c.kind === 'r' || !chosen.some(x => x.kind === c.kind)));
      if (!opts.length) break;
      chosen.push(rand.pick(opts));
    }
    if (chosen.length !== count) continue;
    // 2) izključni kandidati: zanesljivo v svoji, v nobeni drugi (niti dvomljivo)
    const excl = chosen.map((c, i) => [...c.ids].filter(id => !chosen.some((o, j) => j !== i && touches(o, id))));
    if (excl.some(e => e.length < size)) continue;
    // 3) zavajajoče skupine: kategorija K (ni izbrana), ki jo izpolnijo vsi člani skupine i in lik skupine j; 4) člani
    const order = rand.shuffle(slots);
    const members = [], usedK = [];
    for (let n = 0; n < f.decoys; n++) {
      let plan = null;
      // lik skupine j, ki sodi v K: pri že sestavljeni skupini mora biti med njenimi člani
      const lure = (j, k) => (members[j] || excl[j]).some(id => has(k, id));
      for (const i of order) {
        if (members[i]) continue;
        const ks = rand.shuffle(cats.filter(k => !chosen.includes(k) && !usedK.includes(k) && excl[i].filter(id => has(k, id)).length >= size
          && chosen.some((_, j) => j !== i && lure(j, k))));
        if (!ks.length) continue;
        const k = ks[0];
        const js = rand.shuffle(slots.filter(j => j !== i && lure(j, k)));
        plan = { i, j: js[0], k };
        break;
      }
      if (!plan) break;
      usedK.push(plan.k);
      members[plan.i] = pickN(excl[plan.i].filter(id => has(plan.k, id)), size);
      if (!members[plan.j]) {
        const decoy = pickN(excl[plan.j].filter(id => has(plan.k, id)), 1)[0];
        members[plan.j] = [decoy, ...pickN(excl[plan.j].filter(id => id !== decoy), size - 1)];
      }
    }
    if (usedK.length < f.decoys) continue;
    for (let i = 0; i < count; i++) if (!members[i]) members[i] = pickN(excl[i], size);
    // 5) stopnje v uganki: po težavnosti kategorije (pri enaki: večja kategorija = lažja)
    const idx = slots.slice().sort((a, b) => chosen[a].d - chosen[b].d || chosen[b].ids.size - chosen[a].ids.size || a - b);
    const groups = idx.map((i, n) => ({ id: chosen[i].id, label: chosen[i].label, level: n + 1, d: chosen[i].d, ids: members[i] }));
    const tiles = rand.shuffle(groups.flatMap(g => g.ids));
    return { date, tiles, groups };
  }
  throw new Error('skupine: uganke ni bilo mogoče sestaviti');
}

/**
 * Napake uganke (prazno = v redu): 16 (Mega 25) različnih likov, 4×4 (5×5), vsak lik zanesljivo v natanko eni
 * izbrani kategoriji in v nobeni drugi niti dvomljivo.
 */
export function validatePuzzle(p, heroes, mode = p.tiles.length === MEGA.size * MEGA.count ? MEGA_ID : MODE_ID) {
  const { size, count } = formatOf(mode), n = size * count;
  const err = [];
  const cats = new Map(buildCategories(heroes).map(c => [c.id, c]));
  const all = p.groups.flatMap(g => g.ids);
  if (p.groups.length !== count) err.push(`skupin ni ${count}`);
  if (p.groups.some(g => g.ids.length !== size)) err.push(`skupina nima ${size} likov`);
  if (new Set(all).size !== n || p.tiles.length !== n || p.tiles.some(t => !all.includes(t))) err.push('ploščice');
  const chosen = p.groups.map(g => cats.get(g.id));
  if (chosen.some(c => !c)) { err.push('neznana kategorija'); return err; }
  for (const [i, g] of p.groups.entries()) {
    for (const id of g.ids) {
      if (!chosen[i].ids.has(id)) err.push(`${id} ni v ${g.id}`);
      for (const [j, c] of chosen.entries()) if (j !== i && touches(c, id)) err.push(`${id} se ujema tudi z ${c.id}`);
    }
  }
  if ([...p.groups].map(g => g.level).sort().join() !== Array.from({ length: count }, (_, i) => i + 1).join()) err.push('stopnje');
  return err;
}

/** Zavajajoče kategorije: K izpolnijo vsi člani ene skupine in vsaj en lik iz druge. */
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

/* ------------------------------------------------------------------ razlaga po koncu */

/** Kategorija skupine po id-ju ali (starejša shranjena stanja brez id-ja) po imenu; null, če je ni več. */
export function categoryOf(group, heroes) {
  const cats = buildCategories(heroes);
  return cats.find(c => c.id === group.id) || cats.find(c => c.label === group.label) || null;
}

/**
 * Razlaga zavajajočih skupin (samo iz podatkov): za vsako tako skupino en lik, ki izgleda, kot da sodi zraven.
 * @returns {{group:string, cat:string, hero:string, own:string, text:string}[]} group/own: id skupine; hero je iz skupine own
 */
export function explain(p, heroes) {
  const groups = p.groups.map(g => ({ ...g, id: categoryOf(g, heroes)?.id }));
  if (groups.some(g => !g.id)) return [];
  const cats = new Map(buildCategories(heroes).map(c => [c.id, c]));
  const byId = new Map(heroes.map(h => [h.id, h]));
  // najbolj povedna je ožja kategorija (manj likov)
  const list = decoys({ tiles: p.tiles || groups.flatMap(g => g.ids), groups }, heroes).sort((a, b) => cats.get(a.cat).ids.size - cats.get(b.cat).ids.size);
  const out = [];
  for (const g of groups) {
    const d = list.find(x => x.group === g.id);
    if (!d) continue;
    const hero = d.extra[0], own = groups.find(x => x.ids.includes(hero));
    out.push({ group: g.id, cat: d.cat, hero, own: own.id,
      text: `${byId.get(hero).name} ${cats.get(d.cat).phrase} kot ta ${g.ids.length === 5 ? 'peterica' : 'četverica'}, a spada v skupino »${own.label.replace(/»/g, '›').replace(/«/g, '‹')}«.` });
  }
  return out;
}

/** »Zakaj?«: pravilo skupine in podatek vsakega člana. */
export function whyGroup(group, heroes) {
  const c = categoryOf(group, heroes);
  const byId = new Map(heroes.map(h => [h.id, h]));
  return { rule: group.label, curated: c?.kind === 'r', members: group.ids.map(id => ({ id, name: byId.get(id)?.name || id, fact: c && byId.has(id) ? c.fact(byId.get(id)) || c.phrase : '' })) };
}

/* ------------------------------------------------------------------ pravila */

export const keyOf = ids => [...ids].sort().join(',');

/** Prazno stanje uganke (lokalno; online ga dopolni strežnik). hints: [{ level, label, at }] (at = število poskusov pred namigom). */
export const freshGame = () => ({ found: [], tries: [], mistakes: 0, solved: false, lost: false, all: null, hints: [], foundAt: [], reported: false, startedAt: null, ms: null });

/**
 * Presodi izbor 4 (Mega 5) likov glede na rešitev (čisto).
 * @returns {{group:object|null, oneAway:boolean}}
 */
export function judge(puzzle, ids) {
  const { size } = formatFor(puzzle);
  for (const g of puzzle.groups) {
    const n = ids.filter(id => g.ids.includes(id)).length;
    if (n === size) return { group: g, oneAway: false };
    if (n === size - 1) return { group: null, oneAway: true };
  }
  return { group: null, oneAway: false };
}

/**
 * En poskus (čisto, enaka pravila kot private.herodle_groups_step v SQL, fikstura tests/fixtures/herodle-groups-rules.json).
 * @param {{groups:object[]}} puzzle
 * @param {ReturnType<typeof freshGame>} st
 * @param {string[]} ids izbranih 4 (Mega 5)
 * @returns {{kind:'correct'|'wrong'|'repeat'|'invalid'|'finished', oneAway?:boolean, group?:object, state:object}}
 */
export function step(puzzle, st, ids) {
  if (st.solved || st.lost) return { kind: 'finished', state: st };
  const { size, count, lives } = formatFor(puzzle);
  const uniq = [...new Set(ids)];
  const tiles = new Set(puzzle.groups.flatMap(g => g.ids));
  const foundIds = new Set(st.found.flatMap(g => g.ids));
  if (uniq.length !== size || uniq.some(id => !tiles.has(id) || foundIds.has(id))) return { kind: 'invalid', state: st };
  const key = keyOf(uniq);
  if (st.tries.some(t => keyOf(t) === key)) return { kind: 'repeat', state: st };
  const { group, oneAway } = judge(puzzle, uniq);
  const tries = [...st.tries, uniq];
  if (group) {
    const found = [...st.found, group];
    const solved = found.length === count;
    return { kind: 'correct', group, state: { ...st, tries, found, solved, all: solved ? puzzle.groups : st.all } };
  }
  const mistakes = st.mistakes + 1;
  const lost = mistakes >= lives;
  return { kind: 'wrong', oneAway, state: { ...st, tries, mistakes, lost, all: lost ? puzzle.groups : st.all } };
}

/** Ali je namig zdaj dovoljen: vsaj 2 življenji, omejitev števila, še kakšna nerazkrita skupina. */
export function canHint(mode, st) {
  const { lives, hints, count } = formatOf(mode);
  const known = new Set([...(st.found || []), ...(st.hints || [])].map(g => g.level));
  return !st.solved && !st.lost && lives - st.mistakes >= 2 && (st.hints || []).length < hints && known.size < count;
}

/**
 * Namig 💡 (čisto): razkrije ime najlažje nenajdene (in še ne razkrite) skupine, stane 1 življenje = 1 napaka.
 * @returns {{kind:'hint'|'no_hint'|'finished', hint?:{level:number, label:string, at:number}, state:object}}
 */
export function hintStep(puzzle, st) {
  if (st.solved || st.lost) return { kind: 'finished', state: st };
  if (!canHint(formatFor(puzzle).id, st)) return { kind: 'no_hint', state: st };
  const hints = st.hints || [];
  const g = puzzle.groups.find(x => !st.found.some(f => f.level === x.level) && !hints.some(h => h.level === x.level));
  const hint = { level: g.level, label: g.label, at: st.tries.length };
  return { kind: 'hint', hint, state: { ...st, hints: [...hints, hint], mistakes: st.mistakes + 1 } };
}

/** XP za dnevne Skupine: 15 (+10 brez napake), Mega 25 (+15). Namig šteje kot napaka. Poraz 0. */
export const xpFor = ({ solved, mistakes }, mode = MODE_ID) => {
  const [base, clean] = mode === MEGA_ID ? [XP_MEGA, XP_MEGA_CLEAN] : [XP_SOLVED, XP_CLEAN];
  return solved ? base + (mistakes === 0 ? clean : 0) : 0;
};

/* ------------------------------------------------------------------ deljenje (brez imen) */

/** Vrstice barvnih kvadratkov po poskusih (stopnja skupine vsakega izbranega lika); 💡 v svoji vrstici, kjer je bil namig porabljen. */
export function shareRows(tries, groups, hints = []) {
  const lv = new Map(groups.flatMap(g => g.ids.map(id => [id, g.level])));
  const bulb = i => hints.filter(h => h.at === i).map(() => '💡');
  return [...tries.flatMap((t, i) => [...bulb(i), t.map(id => LEVELS[lv.get(id)]?.sq || '⬛').join('')]), ...bulb(tries.length)];
}

/** Ena vrstica rezultata: »👥 Skupine 1 ❤️‍🩹 💡« (število napak, 💡 na namig) ali »👥 Skupine X ❤️‍🩹«. */
export function shareLine({ solved, mistakes, hints = [], mode = MODE_ID }) {
  const f = formatOf(mode);
  return `${f.icon} ${f.label} ${solved ? mistakes : 'X'} ❤️‍🩹${hints.length ? ' ' + '💡'.repeat(hints.length) : ''}`;
}

/** Besedilo za deljenje: glava + vrstice kvadratkov. BREZ imen likov in skupin. */
export function shareText({ date, solved, mistakes, tries, groups, hints = [], mode = MODE_ID, archive = false }) {
  return [`Herodle #${puzzleNumber(date)}${chiliTag(date)}${archive ? ' (arhiv)' : ''} · ${shareLine({ solved, mistakes, hints, mode })}`, ...shareRows(tries, groups, hints)].join('\n');
}

export const SUPER_LINE = '🌟 Super dan';
