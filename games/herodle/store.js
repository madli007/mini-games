/* =====================================================================
   HERODLE — lokalno stanje (shared/storage.js: vse v try/catch).
   herodle:settings                       { hard, contrast, seenHelp, pool } (skupno)
   herodle:<obseg>:g:<način>:<datum>      stanje dneva (poskusi, rešeno, bonus)
   herodle:<obseg>:stats:<način>          { <datum>: { solved, attempts, gaveUp, hard } }
   herodle:<obseg>:solved-days            datumi, ko je bil rešen vsaj en bazen Klasike
   <obseg> = adapter + uporabnik (setScope), da se offline/online in identitete ne mešajo.
   Online se vse razen nastavitev sinhronizira med napravami prek tabele herodle_state
   (attachCloud + pull ob zagonu in ob vrnitvi v zavihek; vsak zapis gre v vrsto za upsert).
   ===================================================================== */
import * as S from '../../shared/storage.js';
import { mergePracticeCounter } from './collection.js';
import { mergeSeasons } from './seasons.js';

let scope = 'x';
/** Obseg shranjevanja (npr. 'sb-<userId>' ali 'off-<userId>'). Pokliči po hub.init. */
export function setScope(s) { scope = String(s || 'x').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60) || 'x'; }
const K = rest => `herodle:${scope}:${rest}`;

/* ------------------------------------------------------- sinhronizacija */
const SYNC_RE = /^(?:[ga]:[a-z0-9_-]{1,30}:\d{4}-\d{2}-\d{2}|stats:[a-z0-9_-]{1,30}|solved-days|archive-solved|perfect-days|super-days|ultra-days|netflix-solved|herodex-ms|teams-done|teams-ms|emblem|practice-xp|practice-recent|day-cmp|season-hits|season-new|season-claimed|seasons|league-wins|league-seen)$/;
const LIST_CAP = { 'solved-days': 400, 'perfect-days': 400, 'super-days': 400, 'ultra-days': 400, 'archive-solved': 1000, 'netflix-solved': 400 };
let cloud = null;            // { client, userId }
const pending = new Map();   // ključ → vrednost za upsert
let flushTimer = null;

/** Zapiši lokalno in (online) v vrsto za strežnik. */
function put(rest, value) {
  S.save(K(rest), value);
  if (!cloud || !SYNC_RE.test(rest)) return;
  pending.set(rest, value);
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, 600);
}

/** Vklopi sinhronizacijo (samo Supabase). */
export function attachCloud(client, userId) {
  cloud = client && userId ? { client, userId } : null;
  if (cloud && typeof addEventListener === 'function') {
    addEventListener('pagehide', () => { flush(); });
  }
}

/** Pošlji čakajoče zapise na strežnik. */
export async function flush() {
  clearTimeout(flushTimer);
  if (!cloud || !pending.size) return;
  const now = new Date().toISOString();
  const rows = [...pending].map(([key, value]) => ({ user_id: cloud.userId, key, value, updated_at: now }));
  pending.clear();
  const { error } = await cloud.client.from('herodle_state').upsert(rows);
  if (error) {
    console.warn('[herodle] sinhronizacija ni uspela:', error.message);
    for (const r of rows) if (!pending.has(r.key)) pending.set(r.key, r.value);
    if (/herodle_state|42P01|PGRST205/.test(`${error.code} ${error.message}`)) cloud = null;   // tabele ni → samo lokalno
  }
}

const gameProgress = g => (g ? (g.solved || g.gaveUp || g.lost ? 1000 : 0) + (g.guesses?.length || 0) + (g.wrong || 0) : -1);
const bonusProgress = b => (b ? (b.done ? 1000 : 0) + (b.answers?.length || 0) : -1);

/**
 * Združi lokalno in strežniško vrednost ključa (čisto, za teste).
 * Igra: zmaga tista z več napredka, zastavice »reported« se OR-ajo (nagrade le enkrat).
 * Statistika: unija po datumih. Seznami: unija.
 */
export function mergeValue(key, local, remote) {
  if (local == null) return remote;
  if (remote == null) return local;
  if (/^[ga]:/.test(key)) {
    const [a, b] = gameProgress(remote) > gameProgress(local) ? [remote, local] : [local, remote];
    const bonus = bonusProgress(b.bonus) > bonusProgress(a.bonus) ? b.bonus : a.bonus;
    const out = { ...a, reported: !!(a.reported || b.reported) };
    if (bonus || a.bonus || b.bonus) out.bonus = { ...(bonus || {}), reported: !!(a.bonus?.reported || b.bonus?.reported) };
    return out;
  }
  if (key.startsWith('stats:') || key === 'day-cmp') return { ...remote, ...local };
  if (key === 'practice-xp') return mergePracticeCounter(local, remote);
  if (key === 'seasons') return mergeSeasons(local, remote);
  if (key === 'practice-recent') return { ...remote, ...local };
  if (key === 'emblem') return ((remote?.at || '') > (local?.at || '') ? remote : local);   // novejša izbira grba
  if (Array.isArray(local) && Array.isArray(remote)) return [...new Set([...local, ...remote])].sort().slice(-(LIST_CAP[key] || 1000));
  return local;
}

/**
 * Prenesi stanje s strežnika, ga združi z lokalnim in pošlji nazaj, kar strežniku manjka.
 * @returns {Promise<string[]>} ključi, ki so se lokalno spremenili
 */
export async function pull() {
  if (!cloud) return [];
  const { data, error } = await cloud.client.from('herodle_state').select('key,value')
    .eq('user_id', cloud.userId).order('updated_at', { ascending: false }).limit(3000);
  if (error) {
    console.warn('[herodle] branje stanja s strežnika ni uspelo:', error.message);
    if (/herodle_state|42P01|PGRST205/.test(`${error.code} ${error.message}`)) cloud = null;
    return [];
  }
  const remote = new Map((data || []).map(r => [r.key, r.value]));
  const prefix = K('');
  const all = new Set([...remote.keys(), ...S.keys(prefix).map(k => k.slice(prefix.length))]);
  const changed = [];
  for (const k of all) {
    if (!SYNC_RE.test(k)) continue;
    const l = S.load(K(k), null), r = remote.has(k) ? remote.get(k) : null;
    const m = mergeValue(k, l, r);
    const ms = JSON.stringify(m);
    if (ms !== JSON.stringify(l)) { S.save(K(k), m); changed.push(k); }
    if (ms !== JSON.stringify(r) && !pending.has(k)) pending.set(k, m);
  }
  if (pending.size) await flush();
  return changed;
}

const DEF_SETTINGS = { hard: false, contrast: false, seenHelp: false };

export function getSettings() { return { ...DEF_SETTINGS, ...(S.load('herodle:settings', {}) || {}) }; }
export function setSettings(patch) { const s = { ...getSettings(), ...patch }; S.save('herodle:settings', s); return s; }

/** Prazno stanje dneva. */
export const freshGame = () => ({ guesses: [], solved: false, gaveUp: false, hard: null, heroId: null, reported: false,
  bonus: { answers: [], stars: 0, correct: 0, done: false, reported: false } });

export function loadGame(mode, date) {
  const g = S.load(K(`g:${mode}:${date}`), null);
  if (!g || !Array.isArray(g.guesses)) return freshGame();
  return { ...freshGame(), ...g, bonus: { ...freshGame().bonus, ...(g.bonus || {}) } };
}
export function saveGame(mode, date, g) { put(`g:${mode}:${date}`, g); }

export function statsDays(mode) { return S.load(K(`stats:${mode}`), {}) || {}; }
export function recordDay(mode, date, rec) {
  const d = statsDays(mode);
  d[date] = rec;
  put(`stats:${mode}`, d);
  return d;
}

export function solvedDays() { return S.load(K('solved-days'), []) || []; }
/** Zabeleži rešen dan (kateri koli bazen). Vrne true, če je prvi rešen bazen tega dne. */
export function markSolvedDay(date) {
  const list = solvedDays();
  if (list.includes(date)) return false;
  list.push(date);
  list.sort();
  put('solved-days', list.slice(-400));
  return true;
}

/* ---------------------------------------------------------------- 2. faza
   herodle:<obseg>:a:<način>:<datum>      stanje ARHIVSKE uganke (ne šteje za statistiko, niz, lestvico)
   herodle:<obseg>:archive-solved         ['<način>:<datum>', …] rešene arhivske uganke (dosežek Arhivar)
   herodle:<obseg>:perfect-days           datumi doseženega popolnega dne (nagrada le enkrat)
   ------------------------------------------------------------------ */

export function loadArchive(mode, date) {
  const g = S.load(K(`a:${mode}:${date}`), null);
  if (!g || !Array.isArray(g.guesses)) return freshGame();
  return { ...freshGame(), ...g, bonus: { ...freshGame().bonus, ...(g.bonus || {}) } };
}
export function saveArchive(mode, date, g) { put(`a:${mode}:${date}`, g); }

export function archiveSolved() { return S.load(K('archive-solved'), []) || []; }
/** Zabeleži rešeno arhivsko uganko. Vrne skupno število rešenih. */
export function markArchiveSolved(mode, date) {
  const list = archiveSolved();
  const k = `${mode}:${date}`;
  if (!list.includes(k)) { list.push(k); put('archive-solved', list.slice(-1000)); }
  return list.length;
}

export function perfectDays() { return S.load(K('perfect-days'), []) || []; }
/** Zabeleži popolni dan. Vrne true samo prvič za ta datum. */
export function markPerfect(date) {
  const list = perfectDays();
  if (list.includes(date)) return false;
  list.push(date);
  put('perfect-days', list.slice(-400));
  return true;
}

/** Super dan (prompt 43): popolni dan + Skupine. Vrne true samo prvič za ta datum. */
export function superDays() { return S.load(K('super-days'), []) || []; }
export function markSuper(date) {
  const list = superDays();
  if (list.includes(date)) return false;
  list.push(date);
  put('super-days', list.slice(-400));
  return true;
}

/** Ultra dan (prompt 68): vsi dnevni načini (logic.ULTRA_MODES). Vrne true samo prvič za ta datum. */
export function ultraDays() { return S.load(K('ultra-days'), []) || []; }
export function markUltra(date) {
  const list = ultraDays();
  if (list.includes(date)) return false;
  list.push(date);
  put('ultra-days', list.slice(-400));
  return true;
}

/** Ali je dnevna uganka končana (rešena, predana ali izgubljena). */
export function isDailyDone(mode, date) { const g = loadGame(mode, date); return !!(g.solved || g.gaveUp || g.lost); }

/**
 * Pogled shrambe za ARHIV z enakim vmesnikom kot ta modul (za načine):
 * loadGame vrne dnevno stanje, če je dan že končan kot dnevna uganka (samo pogled),
 * sicer arhivsko; saveGame piše le arhivsko; statistika in niz se ne spreminjata.
 */
export function archiveView() {
  return {
    getSettings, setSettings: () => getSettings(), freshGame,
    loadGame: (m, d) => (isDailyDone(m, d) ? { ...loadGame(m, d), fromDaily: true } : loadArchive(m, d)),
    saveGame: (m, d, g) => { if (!g.fromDaily) saveArchive(m, d, g); },
    statsDays, recordDay: (m) => statsDays(m), solvedDays, markSolvedDay: () => false,
    isDailyDone, localDayPlayers, archive: true,
  };
}

/* ---------------------------------------------------------------- prompt 41
   herodle:<obseg>:netflix-solved         id-ji rešenih likov s prvim nastopom v Netflixovih serijah
                                          (kateri koli dnevni način ali arhiv; dosežek Ulični junak)
   ------------------------------------------------------------------ */
export function netflixSolved() { return S.load(K('netflix-solved'), []) || []; }
/** Zabeleži rešen lik iz Netflixovih serij. Vrne število različnih takih likov. */
export function markNetflix(heroId) {
  const list = netflixSolved();
  if (!list.includes(heroId)) { list.push(heroId); list.sort(); put('netflix-solved', list.slice(-400)); }
  return list.length;
}

/* ---------------------------------------------------------------- prompt 42
   herodle:<obseg>:herodex                { <heroId>: { t, at, d, m, n, src } } zbirka (online: tabela herodle_collection)
   herodle:<obseg>:herodex-ms             nagrajeni mejniki zbirke ['25', '50', …] (nagrada le enkrat)
   herodle:<obseg>:practice-xp            { day, xp, solved } dnevni števec vadbe (meja XP)
   herodle:<obseg>:practice-recent        { <način>: [zadnjih 20 id-jev] } brez ponovitev v vadbi
   herodle:<obseg>:practice-cur           trenutna uganka vadbe { cfg, heroId, game } (samo lokalno)
   herodle:<obseg>:day-cmp                { '<način>:<datum>': true|false } boljši od povprečja dneva
   ------------------------------------------------------------------ */
const HIST_RE = /^([ga]):([a-z0-9_-]{1,30}):(\d{4}-\d{2}-\d{2})$/;

/** Vsa shranjena stanja dni (g) in arhiva (a) tega obsega — za polnjenje Herodexa. */
export function historyEntries() {
  const prefix = K('');
  const out = [];
  for (const k of S.keys(prefix)) {
    const m = HIST_RE.exec(k.slice(prefix.length));
    if (!m) continue;
    const game = S.load(k, null);
    if (game && typeof game === 'object') out.push({ kind: m[1], mode: m[2], date: m[3], game });
  }
  return out;
}

export function loadHerodex() { const c = S.load(K('herodex'), null); return c && typeof c === 'object' && !Array.isArray(c) ? c : null; }
export function saveHerodex(c) { S.save(K('herodex'), c); }

export function herodexMilestones() { return S.load(K('herodex-ms'), []) || []; }
/** Zabeleži nagrajen mejnik. Vrne true samo prvič. */
export function markHerodexMilestone(key) {
  const l = herodexMilestones();
  if (l.includes(key)) return false;
  l.push(key);
  put('herodex-ms', l);
  return true;
}

export function practiceCounter() { return S.load(K('practice-xp'), null); }
export function setPracticeCounter(v) { put('practice-xp', v); }
export function practiceRecent() { return S.load(K('practice-recent'), {}) || {}; }
export function setPracticeRecent(v) { put('practice-recent', v); }
export function practiceCurrent() { return S.load(K('practice-cur'), null); }
export function setPracticeCurrent(v) { if (v) S.save(K('practice-cur'), v); else S.remove(K('practice-cur')); }

export function dayCmp() { return S.load(K('day-cmp'), {}) || {}; }
/** Zabeleži primerjavo s povprečjem dneva (prvi zapis za dan in način ostane). Vrne celoten zemljevid. */
export function markDayCmp(mode, date, beat) {
  const m = dayCmp();
  const k = `${mode}:${date}`;
  if (k in m) return m;
  m[k] = !!beat;
  const day = x => x.slice(x.lastIndexOf(':') + 1);
  const keys = Object.keys(m).sort((a, b) => (day(a) < day(b) ? -1 : day(a) > day(b) ? 1 : 0));
  for (const x of keys.slice(0, Math.max(0, keys.length - 600))) delete m[x];
  put('day-cmp', m);
  return m;
}

/**
 * Pogled shrambe za VADBO (enak vmesnik kot archiveView): stanje uganke je v practice-cur,
 * statistika, niz in dnevna stanja se ne spreminjajo. Bonus krog v vadbi ni.
 */
export function practiceView() {
  const fresh = () => ({ ...freshGame(), bonus: { ...freshGame().bonus, done: true, reported: true } });
  return {
    getSettings, setSettings: () => getSettings(), freshGame,
    loadGame: () => {
      const g = practiceCurrent()?.game;
      return g && Array.isArray(g.guesses) ? { ...fresh(), ...g, bonus: fresh().bonus } : fresh();
    },
    saveGame: (_m, _d, g) => { const c = practiceCurrent(); if (c) setPracticeCurrent({ ...c, game: g }); },
    statsDays, recordDay: (m) => statsDays(m), solvedDays, markSolvedDay: () => false,
    isDailyDone: () => false, archive: true, practice: true,
  };
}

/** Lokalna stanja dneva VSEH obsegov adapterja (offline statistika dneva iz lokalnih profilov ?igralec=). */
export function localDayGames(mode, date, kind = 'off') {
  const out = [];
  const re = new RegExp(`^herodle:${kind}-[a-zA-Z0-9_-]+:g:${mode.replace(/[^a-z0-9-]/g, '')}:${date.replace(/[^0-9-]/g, '')}$`);
  for (const k of S.keys('herodle:')) {
    if (!re.test(k)) continue;
    const g = S.load(k, null);
    if (g && typeof g === 'object') out.push(g);
  }
  return out;
}

/** Lokalna stanja dneva z igralcem (offline »Prijatelji danes« v Skupinah). */
export function localDayPlayers(mode, date, kind = 'off') {
  const out = [];
  const re = new RegExp(`^herodle:${kind}-([a-zA-Z0-9_-]+):g:${mode.replace(/[^a-z0-9-]/g, '')}:${date.replace(/[^0-9-]/g, '')}$`);
  for (const k of S.keys('herodle:')) {
    const m = re.exec(k);
    const g = m && S.load(k, null);
    if (g && typeof g === 'object') out.push({ userId: m[1], game: g });
  }
  return out;
}

/** Lokalni profili s številom odkritih likov (offline primerjava s prijatelji). */
export function localHerodexCounts(kind = 'off') {
  const out = [];
  const re = new RegExp(`^herodle:${kind}-([a-zA-Z0-9_-]+):herodex$`);
  for (const k of S.keys('herodle:')) {
    const m = re.exec(k);
    if (!m) continue;
    const c = S.load(k, null);
    if (c && typeof c === 'object') out.push({ userId: m[1], n: Object.values(c).filter(e => e && e.t >= 1).length });
  }
  return out;
}

/* ---------------------------------------------------------------- prompt 70
   herodle:<obseg>:teams-done             ekipe, katerih zgodba je že bila objavljena (animacija / XP le enkrat)
   herodle:<obseg>:teams-ms               nagrajeni mejniki zgodb ['1', '5', '10', 'vse']
   herodle:<obseg>:emblem                 { team, at } grb igralca (team = null: brez grba)
   Vse se sinhronizira prek herodle_state; odklepi se vedno dajo izračunati iz zbirke.
   ------------------------------------------------------------------ */
export function teamsDone() { return S.load(K('teams-done'), []) || []; }
/** Zabeleži objavljene ekipe. Vrne tiste, ki so nove. */
export function markTeamsDone(teams) {
  const l = teamsDone();
  const fresh = [...new Set(teams || [])].filter(t => !l.includes(t));
  if (fresh.length) put('teams-done', [...l, ...fresh].sort());
  return fresh;
}
export function teamsMilestones() { return S.load(K('teams-ms'), []) || []; }
/** Zabeleži nagrajen mejnik zgodb. Vrne true samo prvič. */
export function markTeamsMilestone(key) {
  const l = teamsMilestones();
  if (l.includes(key)) return false;
  l.push(key);
  put('teams-ms', l);
  return true;
}
export function emblem() { const e = S.load(K('emblem'), null); return e && typeof e.team === 'string' ? e.team : null; }
export function setEmblem(team) { put('emblem', { team: team || null, at: new Date().toISOString() }); }

/** Lokalni profili z grbom (offline primerjava s prijatelji): Map userId → ekipa. */
export function localEmblems(kind = 'off') {
  const out = new Map();
  const re = new RegExp(`^herodle:${kind}-([a-zA-Z0-9_-]+):emblem$`);
  for (const k of S.keys('herodle:')) {
    const m = re.exec(k);
    if (!m) continue;
    const e = S.load(k, null);
    if (e && typeof e.team === 'string') out.set(m[1], e.team);
  }
  return out;
}

/** Zbirke lokalnih profilov (offline: število odklenjenih ekip prijateljev): Map userId → zbirka. */
export function localCollections(kind = 'off') {
  const out = new Map();
  const re = new RegExp(`^herodle:${kind}-([a-zA-Z0-9_-]+):herodex$`);
  for (const k of S.keys('herodle:')) {
    const m = re.exec(k);
    if (!m) continue;
    const c = S.load(k, null);
    if (c && typeof c === 'object') out.set(m[1], c);
  }
  return out;
}

/* ---------------------------------------------------------------- prompt 71
   herodle:<obseg>:season-hits            ['<sezona>|<lik>'] liki teme, rešeni v arhivu ali vadbi (dnevni se preberejo iz zgodovine)
   herodle:<obseg>:season-new             ['<sezona>|<lik>'] liki teme, ki so bili v tej sezoni novi v Herodexu
   herodle:<obseg>:season-claimed         ['<sezona>:<stopnja>'] prevzete nagrade traku (le enkrat)
   herodle:<obseg>:seasons                { '<sezona>': { sp, tier } } rezultati sezon (ob združitvi obvelja več)
   herodle:<obseg>:league-wins            [ponedeljki dobljenih tednov lige] (nagrada le enkrat)
   herodle:<obseg>:league-seen            [ponedeljki končanih tednov, ki jih je igralec že videl]
   Vse se sinhronizira prek herodle_state.
   ------------------------------------------------------------------ */
const listOf = key => { const l = S.load(K(key), []); return Array.isArray(l) ? l : []; };
/** Dodaj v seznam. Vrne true samo prvič. */
function markOnce(key, value) {
  const l = listOf(key);
  if (l.includes(value)) return false;
  put(key, [...l, value].sort().slice(-1000));
  return true;
}
export const seasonHits = () => listOf('season-hits');
export const markSeasonHit = (season, heroId) => markOnce('season-hits', `${season}|${heroId}`);
export const seasonNew = () => listOf('season-new');
export const markSeasonNew = (season, heroId) => markOnce('season-new', `${season}|${heroId}`);
export const seasonClaimed = () => listOf('season-claimed');
export const markSeasonClaimed = key => markOnce('season-claimed', key);
export function seasons() { const o = S.load(K('seasons'), {}); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
/** Zapiši rezultat sezone (nikoli navzdol; brez spremembe ne piše). */
export function saveSeason(id, r) {
  const a = seasons(), b = mergeSeasons(a, { [id]: r });
  if (JSON.stringify(a[id]) !== JSON.stringify(b[id])) put('seasons', b);
}
export const leagueWins = () => listOf('league-wins');
export const markLeagueWin = monday => markOnce('league-wins', monday);
export const leagueSeen = () => listOf('league-seen');
export const markLeagueSeen = monday => markOnce('league-seen', monday);
