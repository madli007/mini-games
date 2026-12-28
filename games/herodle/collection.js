/* =====================================================================
   HERODLE — čista logika zbirke (Herodex), vadbe in statistike dneva
   (prompt 42). Brez DOM-a in brez shrambe; testi v tests/herodle4.js.

   Vnos zbirke (po id-ju lika):
     { t, at, d, m, n, src }
     t    stopnja: 0 viden (predan/izgubljen) · 1 🥉 odkrit · 2 🥈 uganjen v dnevnem načinu
          · 3 🥇 uganjen v dnevnem načinu v največ 3 poskusih (Dosje: največ 2 namiga)
     at   datum prvega vnosa (YYYY-MM-DD)
     d, m, n, src   dogodek, ki je dal trenutno stopnjo: datum, način, poskusi, vir ('dan' | 'arhiv' | 'vadba')
   ===================================================================== */
import { isGroupsMode, formatOf } from './groups.js';
import { POOL_IDS, HINT_MODE_IDS, TEAMS, MEDIUM_LABEL, inPool, addDays, weekday, isHintMode, isPuzzleMode, modeLabel, V4_MODE_IDS, ODDONE_MODE_ID } from './logic.js';

export const TIER = { SEEN: 0, BRONZE: 1, SILVER: 2, GOLD: 3 };
export const TIER_ICON = { 0: '👁️', 1: '🥉', 2: '🥈', 3: '🥇' };
export const TIER_LABEL = { 0: 'viden', 1: 'odkrit', 2: 'uganjen v dnevnem načinu', 3: 'uganjen v dnevnem načinu v največ 3 poskusih' };
export const SOURCES = ['dan', 'arhiv', 'vadba', 'dvoboj'];
export const SOURCE_LABEL = { dan: 'dnevna uganka', arhiv: 'arhiv', vadba: 'vadba', dvoboj: 'dvoboj' };

/** Največ poskusov za 🥇 (Dosje: namigov = poskusov). */
export const goldLimit = mode => (mode === 'dosje' || mode === 'opis' ? 2 : 3);

/** Poskusi v shranjenem stanju dneva (Klasika: vrstice; načini z namigi: napačni + pravilni). */
export function gameAttempts(mode, g) {
  if (!g) return 0;
  if (isGroupsMode(mode)) return g.mistakes | 0;        // Skupine: število napak, manj je bolje
  if (mode === ODDONE_MODE_ID) return g.correct | 0;   // Vsiljivec: število pravilnih (0–5), več je bolje
  if (isHintMode(mode)) return (g.wrong | 0) + (g.solved && !g.gaveUp ? 1 : 0);
  return Array.isArray(g.guesses) ? g.guesses.length : 0;
}

/** Stopnja za rešen dnevni način. */
export const dailyTier = (mode, attempts) => (attempts >= 1 && attempts <= goldLimit(mode) ? TIER.GOLD : TIER.SILVER);

const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

/** Ali je vnos boljši od drugega (višja stopnja; pri enaki prej dosežena). */
function better(a, b) {
  if (a.t !== b.t) return a.t > b.t;
  return (a.d || '9999') < (b.d || '9999');
}

/**
 * Združi dva vnosa istega lika (čisto): stopnja = največja, at = najzgodnejši, podrobnosti od boljšega.
 * @returns {object|null}
 */
export function mergeEntry(a, b) {
  if (!a) return b ? { ...b } : null;
  if (!b) return { ...a };
  const top = better(b, a) ? b : a;
  const ats = [a.at, b.at].filter(isDate).sort();
  return { ...top, at: ats[0] || top.at || top.d || null };
}

/** Združi dve zbirki (unija; vnos po vnosu mergeEntry). */
export function mergeCollections(a = {}, b = {}) {
  const out = { ...a };
  for (const [id, e] of Object.entries(b || {})) out[id] = mergeEntry(out[id], e);
  return out;
}

/**
 * Dodaj dogodek v zbirko (čisto). ev: { t, d, m, n, src }
 * @returns {{coll:object, change:'new'|'up'|'seen'|null, entry:object}}
 *   new = prvič odkrit (t ≥ 1, prej ni bil odkrit), up = višja stopnja, seen = prvič viden
 */
export function applyEvent(coll, heroId, ev) {
  const prev = coll[heroId] || null;
  const e = { t: ev.t | 0, at: ev.d || null, d: ev.d || null, m: ev.m || null, n: ev.n ?? null, src: ev.src || null };
  const next = mergeEntry(prev, e);
  let change = null;
  if (!prev) change = next.t >= TIER.BRONZE ? 'new' : 'seen';
  else if (next.t > prev.t) change = prev.t < TIER.BRONZE ? 'new' : 'up';
  if (!change && JSON.stringify(prev) === JSON.stringify(next)) return { coll, change: null, entry: prev };
  return { coll: { ...coll, [heroId]: next }, change, entry: next };
}

/**
 * Dogodki iz shranjene zgodovine (stanja dni in arhiva iz store.js).
 * @param {{kind:'g'|'a', mode:string, date:string, game:any}[]} entries
 * @param {Set<string>|null} known veljavni id-ji likov (neznani se preskočijo)
 * @returns {{heroId:string, ev:{t,d,m,n,src}}[]}
 */
export function historyEvents(entries, known = null) {
  const out = [];
  for (const { kind, mode, date, game: g } of entries || []) {
    // Skupine (prompt 43) in Mega (prompt 69): vsaka najdena skupina doda svoje like kot 🥉 odkrite
    if (isGroupsMode(mode) && g && isDate(date) && Array.isArray(g.found)) {
      for (const grp of g.found) {
        for (const id of Array.isArray(grp?.ids) ? grp.ids : []) {
          if (known && !known.has(id)) continue;
          out.push({ heroId: id, ev: { t: TIER.BRONZE, d: date, m: mode, n: null, src: kind === 'a' ? 'arhiv' : 'dan' } });
        }
      }
      continue;
    }
    // Vsiljivec in Trak (prompt 68): liki pravilnih rund / pravilno razvrščeni so le 👁️ videni (niso bili uganjeni)
    if (V4_MODE_IDS.includes(mode)) {
      if (!g || !isDate(date)) continue;
      for (const id of Array.isArray(g.seen) ? g.seen : []) {
        if (known && !known.has(id)) continue;
        out.push({ heroId: id, ev: { t: TIER.SEEN, d: date, m: mode, n: null, src: kind === 'a' ? 'arhiv' : 'dan' } });
      }
      continue;
    }
    if (!g || !g.heroId || !isDate(date)) continue;
    if (!POOL_IDS.includes(mode) && !HINT_MODE_IDS.includes(mode)) continue;
    if (known && !known.has(g.heroId)) continue;
    const n = gameAttempts(mode, g);
    const src = kind === 'a' ? 'arhiv' : 'dan';
    if (g.solved && !g.gaveUp) {
      out.push({ heroId: g.heroId, ev: { t: kind === 'a' ? TIER.BRONZE : dailyTier(mode, n), d: date, m: mode, n, src } });
    } else if (g.gaveUp || g.lost) {
      out.push({ heroId: g.heroId, ev: { t: TIER.SEEN, d: date, m: mode, n, src } });
    }
  }
  return out;
}

/** Zbirka iz zgodovine (polnjenje ob prvem zagonu). */
export function collectionFromHistory(entries, known = null) {
  let coll = {};
  for (const { heroId, ev } of historyEvents(entries, known)) coll = applyEvent(coll, heroId, ev).coll;
  return coll;
}

export const isFound = e => !!e && e.t >= TIER.BRONZE;
export const foundCount = coll => Object.values(coll || {}).filter(isFound).length;

/**
 * Napredek zbirke.
 * @returns {{total, found, pct, gold, byUniverse:{[u]:{n,of}}, byTeam:{team,n,of}[]}}
 */
export function collectionStats(coll, heroes) {
  const byUniverse = {};
  const teams = new Map(TEAMS.map(t => [t, { team: t, n: 0, of: 0 }]));
  let found = 0, gold = 0;
  for (const h of heroes) {
    const e = coll[h.id];
    const f = isFound(e);
    if (f) found++;
    if (e?.t === TIER.GOLD) gold++;
    const u = (byUniverse[h.universe] ||= { n: 0, of: 0 });
    u.of++; if (f) u.n++;
    for (const t of h.teams) {
      const x = teams.get(t);
      if (!x) continue;
      x.of++; if (f) x.n++;
    }
  }
  return {
    total: heroes.length, found, gold,
    pct: heroes.length ? Math.floor(100 * found / heroes.length) : 0,
    byUniverse,
    byTeam: [...teams.values()].filter(x => x.of > 0).sort((a, b) => b.of - a.of || (a.team < b.team ? -1 : 1)),
  };
}

/** Mejniki zbirke: ključ, prag (null = vsi), kovanci, dosežek. */
export const MILESTONES = [
  { key: '25', at: 25, coins: 20, ach: 'herodex-25' },
  { key: '50', at: 50, coins: 30, ach: null },
  { key: '100', at: 100, coins: 50, ach: 'herodex-100' },
  { key: '150', at: 150, coins: 75, ach: null },
  { key: 'vsi', at: null, coins: 100, ach: 'herodex-vsi' },
];
export const XP_MILESTONE = 25;
export const milestoneAt = (m, total) => m.at ?? total;

/** Doseženi mejniki, ki še niso bili nagrajeni. */
export function newMilestones(found, total, done = []) {
  const d = new Set(done);
  return MILESTONES.filter(m => !d.has(m.key) && found >= milestoneAt(m, total) && total > 0);
}

/** Ekipe (vsaj 3 liki), v katerih so vsi liki na 🥇. */
export function goldTeams(coll, heroes, min = 3) {
  const out = [];
  for (const t of TEAMS) {
    const members = heroes.filter(h => h.teams.includes(t));
    if (members.length >= min && members.every(h => coll[h.id]?.t === TIER.GOLD)) out.push(t);
  }
  return out;
}

/* ------------------------------------------------------------------ zgodbe ekip (prompt 70) */

export const MIN_TEAM = 3;
/**
 * Ali lik šteje v pogoj odklepa ekipe. Lik, ki ima polje `teams` v `unsure` (članstvo je dvomljivo),
 * ne šteje — ne v števec `of` ne v pogoj (pravilo v README).
 */
export const countsForTeam = h => !(h.unsure || []).includes('teams');

/** Člani ekipe (vsi, tudi dvomljivi) — za velikost ekipe (≥ 3 = ekipa ima zgodbo). */
export const teamMembers = (heroes, team) => heroes.filter(h => h.teams.includes(team));

/** Ekipe z zgodbo: vsaj MIN_TEAM likov, po vrstnem redu iz logic.TEAMS. */
export const storyTeams = (heroes, min = MIN_TEAM) => TEAMS.filter(t => teamMembers(heroes, t).length >= min);

/**
 * Napredek ekip z zgodbo (n = odkriti štejoči člani, of = štejoči člani).
 * @returns {{team:string, n:number, of:number, left:number, unlocked:boolean, gold:boolean}[]}
 */
export function teamProgress(coll, heroes, min = MIN_TEAM) {
  return storyTeams(heroes, min).map(team => {
    const m = teamMembers(heroes, team).filter(countsForTeam);
    const n = m.filter(h => isFound(coll[h.id])).length;
    return { team, n, of: m.length, left: m.length - n, unlocked: m.length > 0 && n === m.length,
      gold: m.length > 0 && m.every(h => coll[h.id]?.t === TIER.GOLD) };
  });
}

/** Odklenjene ekipe: vsi (štejoči) liki ekipe so vsaj 🥉 odkriti. Lik v več ekipah šteje v vse. */
export const unlockedTeams = (coll, heroes, min = MIN_TEAM) => teamProgress(coll, heroes, min).filter(t => t.unlocked).map(t => t.team);

/**
 * Dejstva ekipe iz podatkov (nič ročnega).
 * @returns {{n:number, universe:string, from:number, to:number, mcu:number, star:object|null, nemesis:{id:string, name:string, n:number}|null}}
 */
export function teamFacts(team, heroes, byId = null) {
  const m = teamMembers(heroes, team);
  const years = m.map(h => h.firstComic);
  const unis = [...new Set(m.map(h => h.universe))];
  // najbolj prepoznaven: najnižji fame, nato najstarejši prvi strip, nato ime
  const star = m.slice().sort((a, b) => a.fame - b.fame || a.firstComic - b.firstComic || a.name.localeCompare(b.name))[0] || null;
  const nem = new Map();
  for (const h of m) if (h.nemesis && !m.some(x => x.id === h.nemesis)) nem.set(h.nemesis, (nem.get(h.nemesis) || 0) + 1);
  const top = [...nem].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  const nemName = id => byId?.get?.(id)?.name || heroes.find(h => h.id === id)?.name || id;
  return {
    n: m.length, universe: unis.join(' / '), from: Math.min(...years), to: Math.max(...years),
    mcu: m.filter(h => h.inMcu).length, star,
    nemesis: top && top[1] >= 2 ? { id: top[0], name: nemName(top[0]), n: top[1] } : null,
  };
}

/** Mejniki zgodb: zgodba-1 brez kovancev, zgodbe-5/10/vse s kovanci (nagrada le enkrat, store 'teams-ms'). */
export const STORY_MILESTONES = [
  { key: '1', at: 1, coins: 0, ach: 'zgodba-1' },
  { key: '5', at: 5, coins: 20, ach: 'zgodbe-5' },
  { key: '10', at: 10, coins: 40, ach: 'zgodbe-10' },
  { key: 'vse', at: null, coins: 80, ach: 'zgodbe-vse' },
];
export const XP_STORY = 15;
/** Doseženi, še ne nagrajeni mejniki zgodb. */
export function newStoryMilestones(unlocked, total, done = []) {
  const d = new Set(done);
  return STORY_MILESTONES.filter(m => !d.has(m.key) && total > 0 && unlocked >= (m.at ?? total));
}

/* ------------------------------------------------------------------ holo karte (prompt 70) */

/** Redkost karte iz prepoznavnosti (obrnjeno: manj znan lik = redkejša karta). */
export const rarityOf = h => Math.max(1, Math.min(3, (h?.fame | 0) || 2));
export const RARITY_LABEL = { 1: 'pogosta', 2: 'ne-pogosta', 3: 'redka' };
export const rarityStars = r => '★'.repeat(r);
export const isHolo = e => e?.t === TIER.GOLD;
export const holoCount = coll => Object.values(coll || {}).filter(isHolo).length;
export const HOLO_ACH = 10;
/** Dosežki holo kart, ki jih zbirka izpolnjuje: holo-10 (10 holo), holo-redka (holo karta ★★★). */
export function holoAchievements(coll, heroes) {
  const out = [];
  if (holoCount(coll) >= HOLO_ACH) out.push('holo-10');
  if (heroes.some(h => rarityOf(h) === 3 && isHolo(coll[h.id]))) out.push('holo-redka');
  return out;
}

/* ------------------------------------------------------------------ filtri Herodexa */

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** Stabilen hash (za vrstni red neodkritih — ne izda imena). */
const hash = s => { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };

export const MEDIUM_FILTERS = [
  { id: 'film', label: 'MCU · film' },
  { id: 'disney+', label: 'MCU · Disney+' },
  { id: 'netflix', label: 'MCU · Netflix' },
  { id: 'none', label: 'ni v MCU' },
];

/**
 * Filtri Herodexa. Neodkriti liki (brez vnosa) izdajo samo univerzum:
 * pri filtrih ekipa / medij / prepoznavnost / iskanje se ne pokažejo kot kartice, ampak le kot število `hidden`
 * (pri iskanju niti to ne, da ime ne uide).
 * @param {object[]} heroes
 * @param {object} coll
 * @param {{q?:string, universe?:string, team?:string, medium?:string, fame?:number|string, stage?:'all'|'found'|'missing'}} f
 * @returns {{cards:{hero:object, entry:object|null, known:boolean}[], hidden:number}}
 */
export function filterHerodex(heroes, coll, f = {}) {
  const q = norm(f.q);
  const fame = +f.fame || 0;
  const leaky = !!(f.team || f.medium || fame);
  const cards = [];
  let hidden = 0;
  for (const h of heroes) {
    const e = coll[h.id] || null;
    const known = !!e;   // viden ali odkrit → ime in podatki so znani
    if (f.universe && h.universe !== f.universe) continue;
    if (f.stage === 'found' && !isFound(e)) continue;
    if (f.stage === 'missing' && isFound(e)) continue;
    if (f.stage === 'holo' && !isHolo(e)) continue;
    if (!known) {
      if (q) continue;
      if (leaky) {
        const ok = (!f.team || h.teams.includes(f.team)) && (!f.medium || (f.medium === 'none' ? !h.medium : h.medium === f.medium)) && (!fame || h.fame === fame);
        if (ok) hidden++;
        continue;
      }
      cards.push({ hero: h, entry: null, known });
      continue;
    }
    if (f.team && !h.teams.includes(f.team)) continue;
    if (f.medium && (f.medium === 'none' ? h.medium : h.medium !== f.medium)) continue;
    if (fame && h.fame !== fame) continue;
    if (q && ![h.name, h.alterEgo, ...(h.aliases || [])].some(s => norm(s).includes(q))) continue;
    cards.push({ hero: h, entry: e, known });
  }
  const rank = c => (isFound(c.entry) ? 0 : c.known ? 1 : 2);
  cards.sort((a, b) => rank(a) - rank(b)
    || (rank(a) === 2 ? hash(a.hero.id) - hash(b.hero.id) : a.hero.name.localeCompare(b.hero.name, 'sl')));
  return { cards, hidden };
}

const fmtD = d => { const [y, m, x] = d.split('-').map(Number); return `${x}. ${m}. ${y}`; };
const plural = n => (n % 100 === 1 ? 'poskus' : n % 100 === 2 ? 'poskusa' : n % 100 === 3 || n % 100 === 4 ? 'poskusi' : 'poskusov');
const sourceMode = m => (isPuzzleMode(m) ? modeLabel(m) : m && (POOL_IDS.includes(m) || HINT_MODE_IDS.includes(m)) ? (isHintMode(m) ? modeLabel(m) : m === 'klasika' ? 'Klasika' : modeLabel(m)) : null);

/** Vrstica »Uganjen: 14. 12. 2026, Klasika, 3 poskusi« (ali »Viden: …«). */
export function entryLine(e) {
  if (!e) return '';
  const parts = [];
  if (isDate(e.d)) parts.push(fmtD(e.d));
  const ml = sourceMode(e.m);
  if (ml) parts.push(ml);
  if (e.src && e.src !== 'dan') parts.push(SOURCE_LABEL[e.src] || e.src);
  if (e.n) parts.push(`${e.n} ${plural(e.n)}`);
  return `${isFound(e) ? 'Uganjen' : V4_MODE_IDS.includes(e.m) ? 'Viden' : 'Viden (predano)'}: ${parts.join(', ')}`;
}

export const mediumLabel = m => (m ? MEDIUM_LABEL[m] : 'ni v MCU');

/* ------------------------------------------------------------------ vadba */

export const PRACTICE_MODES = ['klasika', 'emoji', 'kostum', 'dosje', 'opis', 'silhueta'];
export const PRACTICE_POOLS = ['klasika', 'klasika-mcu', 'klasika-dc'];
export const PRACTICE_RECENT = 20;
export const XP_PRACTICE = 3;
export const XP_PRACTICE_DAY = 30;

/**
 * Kandidati za uganko v vadbi.
 * @param {object[]} heroes
 * @param {{mode:string, pool?:string, fame?:number, onlyNew?:boolean, coll?:object, recent?:string[], allow?:Set<string>|null}} o
 *   allow = dovoljeni id-ji (prompt 67: bazen Opisa / Silhuete)
 * @returns {{list:object[], relaxed:boolean}} relaxed = vsi kandidati so bili med zadnjimi 20 (ponovitev je neizogibna)
 */
export function practiceCandidates(heroes, { pool = 'klasika', fame = 0, onlyNew = false, coll = {}, recent = [], allow = null } = {}) {
  const base = heroes.filter(h => inPool(PRACTICE_POOLS.includes(pool) ? pool : 'klasika', h)
    && (!allow || allow.has(h.id))
    && (!+fame || h.fame === +fame)
    && (!onlyNew || !isFound(coll[h.id])));
  const r = new Set((recent || []).slice(-PRACTICE_RECENT));
  const fresh = base.filter(h => !r.has(h.id));
  if (fresh.length || !base.length) return { list: fresh, relaxed: false };
  // vse je bilo nedavno: vzemi najstarejšega iz zgodovine
  const order = (recent || []).slice(-PRACTICE_RECENT);
  const oldest = order.find(id => base.some(h => h.id === id));
  return { list: base.filter(h => h.id === oldest), relaxed: true };
}

/** Izberi lik vadbe (rand: 0 ≤ x < 1). */
export function pickPractice(list, rand = Math.random) {
  return list.length ? list[Math.floor(rand() * list.length) % list.length] : null;
}

/** Dodaj lik v zgodovino zadnjih ugank načina (največ 20). */
export function pushRecent(recent = {}, mode, heroId) {
  const l = (recent[mode] || []).filter(x => x !== heroId);
  l.push(heroId);
  return { ...recent, [mode]: l.slice(-PRACTICE_RECENT) };
}

/**
 * XP za rešeno uganko v vadbi z dnevno mejo.
 * @param {{day?:string, xp?:number, solved?:number}} st števec iz store.js
 * @returns {{grant:number, state:{day:string, xp:number, solved:number}}}
 */
export function practiceXp(st, today) {
  const cur = st && st.day === today ? st : { day: today, xp: 0, solved: 0 };
  const grant = Math.max(0, Math.min(XP_PRACTICE, XP_PRACTICE_DAY - (cur.xp | 0)));
  return { grant, state: { day: today, xp: (cur.xp | 0) + grant, solved: (cur.solved | 0) + 1 } };
}

/** Združi števca vadbe z dveh naprav (isti dan: največji; sicer novejši dan). */
export function mergePracticeCounter(a, b) {
  if (!a) return b; if (!b) return a;
  if (a.day !== b.day) return a.day > b.day ? a : b;
  return { day: a.day, xp: Math.max(a.xp | 0, b.xp | 0), solved: Math.max(a.solved | 0, b.solved | 0) };
}

/* ------------------------------------------------------------------ statistika dneva */

export const DAY_BUCKETS = 10;   // 1 … 9, 10+
export const bucketOf = n => Math.min(DAY_BUCKETS, Math.max(1, n | 0)) - 1;
const finishedGame = g => !!(g && (g.solved || g.gaveUp || g.lost));

/**
 * Agregati dneva (isto pravilo kot private.herodle_day_stats v SQL).
 * @param {string} mode
 * @param {object[]} games stanja dneva vseh igralcev (iz herodle_state ali lokalnih profilov)
 * Vsiljivec: solved = ≥ 4/5, avg = povprečje pravilnih vseh, ki so končali, hist[0…5] = število pravilnih, ms = povprečni čas.
 * @returns {{players:number, finished:number, solved:number, pct:number|null, avg:number|null, hist:number[], ms?:number|null}}
 */
export function dayStatsAgg(mode, games) {
  if (isGroupsMode(mode)) return groupsDayAgg(mode, (games || []).filter(g => g && typeof g === 'object').map(g => groupsRow(null, g)));
  if (mode === ODDONE_MODE_ID) return oddoneStatsAgg(games);
  let players = 0, finished = 0, solved = 0, sum = 0;
  const hist = Array(DAY_BUCKETS).fill(0);
  for (const g of games || []) {
    if (!g || typeof g !== 'object') continue;
    const n = gameAttempts(mode, g);
    const fin = finishedGame(g);
    if (!fin && n === 0 && !(Array.isArray(g.guesses) && g.guesses.length)) continue;
    players++;
    if (!fin) continue;
    finished++;
    if (g.solved && !g.gaveUp && n >= 1) { solved++; sum += n; hist[bucketOf(n)]++; }
  }
  return {
    players, finished, solved,
    pct: finished ? Math.round(100 * solved / finished) : null,
    avg: solved ? Math.round(10 * sum / solved) / 10 : null,
    hist,
  };
}

function oddoneStatsAgg(games) {
  const played = (games || []).filter(g => g && typeof g === 'object' && (finishedGame(g) || (Array.isArray(g.guesses) && g.guesses.length)));
  const fin = played.filter(finishedGame);
  const num = x => (typeof x === 'number' && x > 0 ? x : 0);
  const hist = Array(6).fill(0);
  for (const g of fin) hist[Math.max(0, Math.min(5, g.correct | 0))]++;
  const mean = f => fin.reduce((a, g) => a + f(g), 0) / fin.length;
  const solved = fin.filter(g => g.solved).length;
  return { players: played.length, finished: fin.length, solved,
    pct: fin.length ? Math.round(100 * solved / fin.length) : null,
    avg: fin.length ? Math.round(10 * mean(g => Math.max(0, Math.min(5, g.correct | 0)))) / 10 : null,
    ms: fin.length ? Math.round(mean(g => num(g.ms))) : null, hist };
}

/** Vrstica igralca za groupsDayAgg iz shranjenega stanja (found = stopnje najdenih skupin po vrsti). */
export const groupsRow = (userId, g) => ({ user_id: userId, found: (g.found || []).map(x => x.level), found_at: g.foundAt || [], wrong: g.mistakes | 0,
  hints: (g.hints || []).length, solved: !!g.solved, lost: !!g.lost, started: !!(g.tries?.length || g.hints?.length) });

/**
 * Dan Skupin / Mega (isto pravilo kot private.herodle_groups_day v SQL).
 * hist[0 … življenja−1] = rešeni po številu napak, zadnji = nerešeni; rates = delež (%) igralcev, ki so končali in našli skupino (po stopnji);
 * first = najzgodnejša najdba skupine (user_id null, če ta igralec še igra); vrstice tistih, ki še igrajo, so brez podrobnosti.
 */
export function groupsDayAgg(mode, list) {
  const { lives, count } = formatOf(mode);
  const fin = r => r.solved || r.lost;
  const played = list.filter(r => fin(r) || r.started);
  const done = played.filter(fin), solved = done.filter(r => r.solved);
  const pct = n => (done.length ? Math.round(100 * n / done.length) : null);
  const hist = Array(lives + 1).fill(0);
  for (const r of done) hist[r.solved ? Math.min(lives - 1, r.wrong) : lives]++;
  const first = [];
  for (let level = 1; level <= count; level++) {
    const best = played.map(r => ({ r, at: r.found_at?.[r.found.indexOf(level)] })).filter(x => x.r.found.includes(level) && x.at)
      .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))[0];
    if (best) first.push({ level, user_id: fin(best.r) ? best.r.user_id : null });
  }
  return { players: played.length, finished: done.length, solved: solved.length, pct: pct(solved.length),
    avg: solved.length ? Math.round(10 * solved.reduce((a, r) => a + r.wrong, 0) / solved.length) / 10 : null, hist,
    rates: Array.from({ length: count }, (_, i) => pct(done.filter(r => r.found.includes(i + 1)).length)),
    hinted: pct(done.filter(r => r.hints > 0).length), first,
    rows: played.map(r => (fin(r) ? { user_id: r.user_id, found: r.found, wrong: r.wrong, hints: r.hints, solved: r.solved } : { user_id: r.user_id, playing: true })) };
}

/** Najtežja skupina: najmanjši delež najdb, pri enakem višja stopnja. @returns {{level:number, pct:number}|null} */
export function hardestGroup(rates) {
  let out = null;
  (rates || []).forEach((pct, i) => { if (pct != null && (!out || pct <= out.pct)) out = { level: i + 1, pct }; });
  return out;
}

/** Skupine: odstotek drugih z več napakami ali brez rešitve. */
export function betterThanGroups(s, mine) {
  const others = (s?.finished || 0) - 1;
  if (others <= 0) return null;
  return mine.solved ? Math.round(100 * s.hist.slice(mine.attempts + 1).reduce((a, x) => a + x, 0) / others) : 0;
}

/** Vsiljivec: odstotek drugih z manj pravilnimi (isti rezultat ni »boljši«). */
export function betterThanOddone(s, correct) {
  const others = (s?.finished || 0) - 1;
  if (others <= 0) return null;
  return Math.round(100 * s.hist.slice(0, correct).reduce((a, x) => a + x, 0) / others);
}

/**
 * Odstotek drugih igralcev (ki so dan končali), od katerih si bil boljši.
 * Boljši = rešil v manj poskusih ali rešil, ko oni niso. Sebe ne šteje.
 * @param {{finished:number, solved:number, hist:number[]}} s
 * @param {{solved:boolean, attempts:number}} mine
 * @returns {number|null}
 */
export function betterThan(s, mine) {
  if (!s || !mine) return null;
  const others = s.finished - 1;
  if (others <= 0) return null;
  if (!mine.solved) return 0;
  const b = bucketOf(mine.attempts);
  const slower = s.hist.slice(b + 1).reduce((a, x) => a + x, 0);
  const unsolved = s.finished - s.solved;
  return Math.round(100 * Math.max(0, Math.min(others, slower + unsolved)) / others);
}

/** Boljši od povprečja dneva: rešeno v manj poskusih od povprečja rešenih (Vsiljivec: več pravilnih od povprečja). */
export const beatsAverage = (s, mine, mode = null) => (mode === ODDONE_MODE_ID
  ? !!(s && mine?.done && s.avg != null && s.finished >= 2 && mine.attempts > s.avg)
  : beatsAttempts(s, mine));
const beatsAttempts = (s, mine) => !!(s && mine && mine.solved && s.avg != null && s.solved >= 2 && mine.attempts < s.avg);

/** Zaporedni dnevi do `today` (vključno), ko si bil v Klasiki (kateri koli bazen) boljši od povprečja. */
export function beatStreak(cmp, today, modes = POOL_IDS) {
  let n = 0, d = today;
  while (modes.some(m => cmp?.[`${m}:${d}`] === true)) { n++; d = addDays(d, -1); }
  return n;
}

/** Ponedeljek tedna (YYYY-MM-DD). */
export const weekStart = date => addDays(date, -((weekday(date) + 6) % 7));

/** Kolikokrat v tem tednu (pon–ned) si bil boljši od povprečja (vsi načini). */
export function weekBeats(cmp, today) {
  const from = weekStart(today), to = addDays(from, 6);
  return Object.entries(cmp || {}).filter(([k, v]) => {
    const d = k.slice(k.lastIndexOf(':') + 1);
    return v === true && d >= from && d <= to;
  }).length;
}
