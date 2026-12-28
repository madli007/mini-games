/* =====================================================================
   HERODLE — lik dneva: en vir za vse načine.

     import * as daily from './daily.js';
     daily.init(hub, HEROES);                 // izbere adapter glede na hub.mode
     const { date, number } = await daily.getToday('klasika');
     const res = await daily.check('klasika', date, 'batman');   // { result, solved, heroId? }
     const id  = await daily.giveUp('klasika', date);             // razkrije lik dneva (predaja)
     const id2 = await daily.reveal('klasika', '2026-11-20');     // samo pretekli dnevi

   Načini z namigi (emoji, kostum, dosje — 2. faza; opis, silhueta — prompt 67, od MODES_V3_FROM):
     const r = await daily.check('dosje', date, 'batman');  // { solved, wrong, hints, lost, heroId? }
     const h = await daily.hints('dosje', date);            // { wrong, solved, lost, hints, heroId? }
   Namige, ki jih igralec sme videti, določa število napačnih poskusov (logic.hintStage).
   Online jih da strežnik (herodle_hints ni berljiva) in sam šteje napačne (herodle_progress);
   hints.js, descriptions.js in silhouettes.js se online pred rešitvijo NE naložijo. Offline: dinamično + napredek v shared/storage.js.

   Dva adapterja z ENAKIM vmesnikom:
   - online (Supabase RPC): lik dneva je v bazi (skrivna sol, herodle_daily ni berljiva);
     odgovor pred rešitvijo vsebuje SAMO barve.
   - offline (?offline=1 ali brez Supabasea): lik iz hub.rng (namenoma drug razpored),
     upošteva razvojni parameter ?date=YYYY-MM-DD.
   Skupine 👥 (prompt 43) — nima lika dneva, ima uganko 16 likov v 4 skritih skupinah:
     const { tiles } = await daily.groupsToday(date);           // samo premešani id-ji (BREZ skupin)
     const st = await daily.groupsState(date);                  // { found[], tries[], mistakes, solved, lost, groups? }
     const r  = await daily.groupsCheck(date, [id-ji]);       // { kind, oneAway, group?, … + stanje }
     const n  = await daily.groupsHint(date);                   // namig 💡: { kind: 'hint', hint: { level, label, at }, … + stanje }
     const p  = await daily.groupsReveal('2026-11-20');         // pretekli dan: { tiles, groups } (arhiv)
     await daily.groupReport({ mode, date, level, hero, reason, note });   // prijava sporne skupine (samo online)
   Zadnji parameter groups* je način: 'skupine' (privzeto) ali 'skupine-mega' (prompt 69, 5×5, samo nedelje).
   Online: tabela herodle_groups (skrivni seed, ni berljiva), RPC herodle_groups_today / herodle_check /
   herodle_hint / herodle_reveal z načinom 'skupine'. Offline: groups.generate z javnim seedom. Uganke Mega so v herodle_groups_mega.
   Vsiljivec 🕵️ in Trak ⏳ (prompt 68, od MODES_V4_FROM) — skupni vmesnik puzzle*(mode, date, …):
     puzzleToday('vsiljivec', d) → { rounds: [[5 id-jev] × 5] } · puzzleToday('trak', d) → { tiles[5], key: 'comic'|'mcu' }
     puzzleState(mode, d)        → { answers } · { tries, colors, solved, lost, ids? (rešitev šele po koncu) }
     puzzleCheck('vsiljivec', d, { r, id, ms }) → { answer, answers } · puzzleCheck('trak', d, [5 id-jev]) → { kind, …stanje }
     puzzleReveal(mode, pretekli dan) → cela uganka (arhiv)
   Online: tabeli herodle_oddone in herodle_timeline (nista berljivi), RPC herodle_oddone_today / herodle_timeline_today +
   herodle_check / herodle_hint / herodle_reveal.
   ===================================================================== */

import {
  compare, cmpOpts, inPool, offlineHeroId, puzzleNumber, isValidDate, OFFLINE_ORIGIN, EVERY_MODE_IDS, isHintMode, stepGuess, visibleHints, hintLost,
  isNewMode, modeOnDate, hintEntry, opisPool, silhouettePool, POOL_IDS, ODDONE_MODE_ID, TIMELINE_MODE_ID,
} from './logic.js';
import * as S from '../../shared/storage.js';
import * as G from './groups.js';
import * as O from './oddone.js';
import * as T from './timeline.js';

let adapter = null;

function param(name) {
  try { return new URLSearchParams(location.search).get(name); } catch { return null; }
}
const err = (code, message = code) => Object.assign(new Error(message), { code });

/** Današnji liki dneva v vseh bazenih Klasike (Trak jih ne sme pokazati z letnico). */
export const klasikaIds = (heroes, date) => POOL_IDS.map(m => offlineHeroId(m, date, heroes));

/* ---------------------------------------------------------------- offline */
function offlineAdapter(hub, heroes) {
  const byId = new Map(heroes.map(h => [h.id, h]));
  const p = param('date');
  const forced = isValidDate(p) && p >= OFFLINE_ORIGIN ? p : null;
  const today = () => forced || hub.dailySeed();
  // prompt 67: bazena Opisa in Silhuete potrebujeta podatke (naložijo se šele, ko so potrebni)
  let extra = null;
  const loadExtra = async () => {
    if (!extra) {
      const [{ DESCRIPTIONS }, { SIL }] = await Promise.all([import('./descriptions.js'), import('./silhouettes.js')]);
      extra = { DESCRIPTIONS, SIL, pools: { opis: opisPool(heroes, DESCRIPTIONS), silhueta: silhouettePool(heroes, SIL) } };
    }
    return extra;
  };
  const target = async (mode, date) => byId.get(offlineHeroId(mode, date, heroes, isNewMode(mode) ? (await loadExtra()).pools : null));
  const guard = (mode, date) => {
    if (!EVERY_MODE_IDS.includes(mode)) throw err('invalid_mode');
    if (!isValidDate(date) || date < OFFLINE_ORIGIN) throw err('invalid_date');
    if (!modeOnDate(mode, date)) throw err('invalid_date', 'Ta način ta dan še ni obstajal.');
    if (date > today()) throw err('future_date', 'Ta dan še ni prišel.');
  };
  // napredek načinov z namigi (kot herodle_progress na strežniku)
  const pk = (mode, date) => `herodle:offprog:${String(hub.userId || 'anon').replace(/[^a-zA-Z0-9_-]/g, '')}:${mode}:${date}`;
  const prog = (mode, date) => ({ wrong: 0, solved: false, ...(S.load(pk(mode, date), {}) || {}) });
  const hintsFor = async (mode, date, wrong) => {
    const t = await target(mode, date);
    const { HINTS } = await import('./hints.js');
    const x = isNewMode(mode) ? await loadExtra() : {};
    return visibleHints(mode, hintEntry(mode, t.id, { HINTS, ...x }), wrong, t);
  };
  const hintState = async (mode, date) => {
    const p = prog(mode, date);
    const t = await target(mode, date);
    const lost = hintLost(mode, p.wrong) && !p.solved;
    const out = { wrong: p.wrong, solved: !!p.solved, lost, hints: await hintsFor(mode, date, p.wrong) };
    if (p.solved || lost) out.heroId = t.id;
    return out;
  };
  // Skupine: uganka iz javnega seeda, napredek kot herodle_progress (najdene, poskusi, napake)
  const puzzles = new Map();
  const puzzle = (date, mode) => { const k = `${mode}:${date}`; if (!puzzles.has(k)) puzzles.set(k, G.generate(heroes, G.offlineSeed(date, mode), date, mode)); return puzzles.get(k); };
  const gGuard = (date, mode) => { if (!G.isGroupsMode(mode)) throw err('invalid_mode'); guard(mode, date); };
  const gState = (date, mode) => {
    const p = puzzle(date, mode), f = G.formatOf(mode);
    const raw = S.load(pk(mode, date), null) || {};
    const st = { ...G.freshGame(), tries: Array.isArray(raw.tries) ? raw.tries : [], mistakes: raw.mistakes | 0, hints: raw.hints || [], foundAt: raw.foundAt || [],
      found: (raw.found || []).map(i => p.groups[i]).filter(Boolean) };
    st.solved = st.found.length === f.count;
    st.lost = !st.solved && st.mistakes >= f.lives;
    return st;
  };
  const gSave = (date, mode, st) => S.save(pk(mode, date), { found: st.found.map(g => puzzle(date, mode).groups.indexOf(g)), foundAt: st.foundAt, tries: st.tries, mistakes: st.mistakes, hints: st.hints });
  const gOut = (date, mode, st) => ({ found: st.found, foundAt: st.foundAt, tries: st.tries, hints: st.hints, mistakes: st.mistakes, solved: st.solved, lost: st.lost,
    ...(st.solved || st.lost ? { groups: puzzle(date, mode).groups } : {}) });
  // Vsiljivec in Trak (prompt 68): isti generator z javnim seedom, napredek kot herodle_progress
  const v4 = new Map();
  const v4Puzzle = (mode, date) => {
    const k = `${mode}:${date}`;
    if (!v4.has(k)) v4.set(k, mode === ODDONE_MODE_ID ? O.generate(heroes, O.offlineSeed(date), date) : T.generate(heroes, T.offlineSeed(date), date, { exclude: klasikaIds(heroes, date) }));
    return v4.get(k);
  };
  const v4Guard = (mode, date) => { guard(mode, date); if (mode !== ODDONE_MODE_ID && mode !== TIMELINE_MODE_ID) throw err('invalid_mode'); };
  const answersOf = date => (S.load(pk(ODDONE_MODE_ID, date), null)?.answers || []);
  const trakState = date => { const t = S.load(pk(TIMELINE_MODE_ID, date), null); return { ...T.freshGame(), tries: t?.tries || [], colors: t?.colors || [], solved: !!t?.solved, lost: !!t?.lost }; };
  const trakOut = (date, s) => ({ tries: s.tries, colors: s.colors, solved: s.solved, lost: s.lost, ...(s.solved || s.lost ? { ids: v4Puzzle(TIMELINE_MODE_ID, date).ids } : {}) });
  return {
    kind: 'offline',
    async puzzleToday(mode, date) {
      v4Guard(mode, date);
      const p = v4Puzzle(mode, date);
      return mode === ODDONE_MODE_ID ? { rounds: p.rounds.map(r => r.ids.slice()) } : { tiles: p.tiles.slice(), key: p.key };
    },
    async puzzleState(mode, date) {
      v4Guard(mode, date);
      return mode === ODDONE_MODE_ID ? { answers: answersOf(date) } : trakOut(date, trakState(date));
    },
    async puzzleCheck(mode, date, x) {
      v4Guard(mode, date);
      const p = v4Puzzle(mode, date);
      if (mode === ODDONE_MODE_ID) {
        const r = O.step(p, answersOf(date), x.r, x.id, x.ms);
        if (r.kind !== 'answer') { const c = r.kind === 'answered' ? 'already_answered' : r.kind === 'invalid' ? 'invalid_round' : r.kind; throw err(c, MSG[c]); }
        S.save(pk(mode, date), { answers: r.answers });
        return { answer: r.answer, answers: r.answers };
      }
      const r = T.step(p, trakState(date), x);
      if (r.kind === 'finished') throw err('finished', MSG.finished);
      if (r.kind === 'invalid') throw err('invalid_order', MSG.invalid_order);
      const { tries, colors, solved, lost } = r.state;
      S.save(pk(mode, date), { tries, colors, solved, lost });
      return { kind: r.kind, ...trakOut(date, r.state) };
    },
    async puzzleReveal(mode, date) {
      v4Guard(mode, date);
      if (date >= today()) throw err('not_past', MSG.not_past);
      return v4Puzzle(mode, date);
    },
    simulated: !!forced,
    today,
    async groupsToday(date, mode = G.MODE_ID) { gGuard(date, mode); return { tiles: puzzle(date, mode).tiles.slice() }; },
    async groupsState(date, mode = G.MODE_ID) { gGuard(date, mode); return gOut(date, mode, gState(date, mode)); },
    async groupsCheck(date, ids, mode = G.MODE_ID) {
      gGuard(date, mode);
      const r = G.step(puzzle(date, mode), gState(date, mode), ids);
      if (r.kind === 'finished') throw err('finished', MSG.finished);
      if (r.kind === 'invalid') throw err('invalid_tiles', MSG.invalid_tiles);
      const st = r.kind === 'correct' ? { ...r.state, foundAt: [...r.state.foundAt, new Date().toISOString()] } : r.state;
      gSave(date, mode, st);
      return { kind: r.kind, oneAway: !!r.oneAway, ...(r.group ? { group: r.group } : {}), ...gOut(date, mode, st) };
    },
    async groupsHint(date, mode = G.MODE_ID) {
      gGuard(date, mode);
      const r = G.hintStep(puzzle(date, mode), gState(date, mode));
      if (r.kind !== 'hint') throw err(r.kind, MSG[r.kind]);
      gSave(date, mode, r.state);
      return { kind: r.kind, hint: r.hint, ...gOut(date, mode, r.state) };
    },
    async groupsReveal(date, mode = G.MODE_ID) {
      gGuard(date, mode);
      if (date >= today()) throw err('not_past', MSG.not_past);
      const p = puzzle(date, mode);
      return { tiles: p.tiles.slice(), groups: p.groups };
    },
    async groupReport() { throw err('online_only', 'Prijava deluje samo s povezavo.'); },
    async hints(mode, date) {
      guard(mode, date);
      if (!isHintMode(mode)) throw err('invalid_mode');
      return hintState(mode, date);
    },
    async check(mode, date, heroId) {
      guard(mode, date);
      const g = byId.get(heroId);
      if (!g) throw err('unknown_hero');
      if (isHintMode(mode)) {
        const t = await target(mode, date);
        const r = stepGuess(mode, prog(mode, date), g.id, t.id);
        S.save(pk(mode, date), { wrong: r.wrong, solved: r.solved });
        const out = { solved: r.solved, wrong: r.wrong, lost: r.lost, hints: await hintsFor(mode, date, r.wrong) };
        if (r.solved || r.lost) out.heroId = t.id;
        return out;
      }
      if (!inPool(mode, g)) throw err('not_in_pool', 'Ta lik ni v tem bazenu.');
      const t = await target(mode, date);
      const solved = t.id === g.id;
      const r = compare(g, t, cmpOpts(mode));
      return solved ? { solved, result: r, heroId: t.id } : { solved, result: r };
    },
    async giveUp(mode, date) { guard(mode, date); return (await target(mode, date)).id; },
    async reveal(mode, date) {
      guard(mode, date);
      if (date >= today()) throw err('not_past', 'Današnji lik se razkrije le s predajo.');
      return (await target(mode, date)).id;
    },
  };
}

/* ---------------------------------------------------------------- online */
function onlineAdapter(hub, heroesRef) {
  const client = hub.backend.client;
  const call = async (fn, args) => {
    const { data, error } = await client.rpc(fn, args);
    if (error) {
      const m = /(not_authenticated|not_finished|no_hint|already_reported|too_many_reports|invalid_group|invalid_reason|invalid_mode|invalid_date|future_date|unknown_hero|not_in_pool|not_past|no_puzzle|finished|no_profile|invalid_tiles|already_answered|invalid_round|invalid_order)/.exec(error.message || '');
      throw err(m ? m[1] : 'rpc', m ? MSG[m[1]] || m[1] : error.message);
    }
    return data;
  };
  const gNorm = d => ({ found: d.found || [], tries: d.tries || [], hints: d.hints || [], mistakes: d.wrong | 0, solved: !!d.solved, lost: !!d.lost,
    ...(d.groups ? { groups: d.groups } : {}) });
  const tNorm = d => ({ tries: d.tries || [], colors: d.colors || [], solved: !!d.solved, lost: !!d.lost, ...(d.ids ? { ids: d.ids } : {}) });
  return {
    kind: 'online',
    async puzzleToday(mode, date) { return call(mode === ODDONE_MODE_ID ? 'herodle_oddone_today' : 'herodle_timeline_today', { p_date: date }); },
    async puzzleState(mode, date) {
      const d = await call('herodle_hint', { p_mode: mode, p_date: date });
      return mode === ODDONE_MODE_ID ? { answers: d.answers || [] } : tNorm(d);
    },
    async puzzleCheck(mode, date, x) {
      const d = await call('herodle_check', { p_mode: mode, p_date: date, p_hero_id: mode === ODDONE_MODE_ID ? `${x.r}:${x.id}:${Math.round(x.ms)}` : x.join(',') });
      return mode === ODDONE_MODE_ID ? { answer: d.answer, answers: d.answers } : { kind: d.kind, ...tNorm(d) };
    },
    async puzzleReveal(mode, date) { return call('herodle_reveal', { p_mode: mode, p_date: date, p_give_up: false }); },
    simulated: false,
    today: () => hub.dailySeed(),   // ?date se namenoma ignorira
    async groupsToday(date, mode = G.MODE_ID) { const d = await call('herodle_groups_today', { p_date: date, p_mode: mode }); return { tiles: d.tiles }; },
    async groupsState(date, mode = G.MODE_ID) { return gNorm(await call('herodle_hint', { p_mode: mode, p_date: date })); },
    async groupsCheck(date, ids, mode = G.MODE_ID) {
      const d = await call('herodle_check', { p_mode: mode, p_date: date, p_hero_id: ids.join(',') });
      return { kind: d.kind, oneAway: !!d.one_away, ...(d.group ? { group: d.group } : {}), ...gNorm(d) };
    },
    async groupsHint(date, mode = G.MODE_ID) {
      const d = await call('herodle_check', { p_mode: mode, p_date: date, p_hero_id: 'hint' });
      return { kind: d.kind, hint: d.hint, ...gNorm(d) };
    },
    async groupsReveal(date, mode = G.MODE_ID) {
      const local = () => { const p = G.generate(heroesRef, G.offlineSeed(date, mode), date, mode); return { tiles: p.tiles, groups: p.groups, offlineSeed: true }; };
      // dnevi pred prvim uvozom ugank: javni seed brez klica (sicer strežnik vrne no_puzzle = 400 v konzoli)
      if (date < G.onlineFrom(mode)) return local();
      try {
        const d = await call('herodle_reveal', { p_mode: mode, p_date: date, p_give_up: false });
        return { tiles: d.tiles, groups: d.groups };
      } catch (e) {
        // dan brez uvožene uganke: javni offline seed, samo za arhiv
        if (e.code !== 'no_puzzle') throw e;
        return local();
      }
    },
    async groupReport({ mode, date, level, hero, reason, note }) {
      return call('herodle_group_report', { p_mode: mode, p_date: date, p_level: level, p_hero: hero, p_reason: reason, p_note: note });
    },
    async hints(mode, date) {
      const d = await call('herodle_hint', { p_mode: mode, p_date: date });
      return { wrong: d.wrong, solved: !!d.solved, lost: !!d.lost, hints: d.hints, ...(d.hero_id ? { heroId: d.hero_id } : {}) };
    },
    async check(mode, date, heroId) {
      const d = await call('herodle_check', { p_mode: mode, p_date: date, p_hero_id: heroId });
      if (isHintMode(mode)) return { solved: !!d.solved, wrong: d.wrong, lost: !!d.lost, hints: d.hints, ...(d.hero_id ? { heroId: d.hero_id } : {}) };
      return d.solved ? { solved: true, result: d.result, heroId: d.hero_id } : { solved: false, result: d.result };
    },
    async giveUp(mode, date) { return (await call('herodle_reveal', { p_mode: mode, p_date: date, p_give_up: true })).hero_id; },
    async reveal(mode, date) { return (await call('herodle_reveal', { p_mode: mode, p_date: date, p_give_up: false })).hero_id; },
  };
}

const MSG = {
  future_date: 'Ta dan še ni prišel.',
  not_in_pool: 'Ta lik ni v tem bazenu.',
  not_past: 'Današnji lik se razkrije le s predajo.',
  unknown_hero: 'Neznan lik.',
  not_authenticated: 'Nisi prijavljen.',
  finished: 'Ta uganka je že končana.',
  no_profile: 'Najprej si nastavi vzdevek.',
  no_puzzle: 'Uganka za ta dan še ni pripravljena.',
  already_answered: 'Na to rundo si že odgovoril.',
  invalid_round: 'Neveljaven odgovor.',
  invalid_order: 'Neveljavna razvrstitev (zelena mesta so zaklenjena).',
  invalid_tiles: 'Izberi like z mreže, ki še niso v najdeni skupini.',
  no_hint: 'Namig ni več mogoč.',
  not_finished: 'Najprej končaj uganko.',
  already_reported: 'To skupino si že prijavil.',
  too_many_reports: 'Danes si poslal že dovolj prijav. Hvala!',
  invalid_group: 'Te skupine ni v uganki.',
  invalid_reason: 'Neveljaven razlog.',
};

/**
 * Izberi adapter (enkrat, po hub.init).
 * @param {any} hub
 * @param {any[]} heroes
 */
export function init(hub, heroes) {
  adapter = hub.mode === 'supabase' && hub.backend?.client ? onlineAdapter(hub, heroes) : offlineAdapter(hub, heroes);
  return adapter;
}

const need = () => { if (!adapter) throw new Error('daily.init() ni bil poklican'); return adapter; };

/** Ali teče simulacija datuma (?date, samo offline). */
export const isSimulated = () => need().simulated;
/** Današnji datum igre ('YYYY-MM-DD'). */
export const today = () => need().today();

/** Uganka dneva za način (brez lika!). */
export async function getToday(mode) {
  const date = need().today();
  return { mode, date, number: puzzleNumber(date) };
}
/** Rezultat primerjave poskusa z likom dneva. */
export const check = (mode, date, heroId) => need().check(mode, date, heroId);
/** Predaja: razkrije današnji lik (online zapiše predajo). */
export const giveUp = (mode, date) => need().giveUp(mode, date);
/** Lik preteklega dne (arhiv). */
export const reveal = (mode, date) => need().reveal(mode, date);
/** Vidni namigi današnje uganke načina z namigi (osvežitev strani). */
export const hints = (mode, date) => need().hints(mode, date);
/** Skupine: današnja mreža (samo premešani id-ji). */
export const groupsToday = (date, mode) => need().groupsToday(date, mode);
/** Skupine: najdene skupine, poskusi, napake (osvežitev strani). */
export const groupsState = (date, mode) => need().groupsState(date, mode);
/** Skupine: poskus s 4 (Mega 5) id-ji. */
export const groupsCheck = (date, ids, mode) => need().groupsCheck(date, ids, mode);
/** Skupine: namig za 1 življenje (samo ime in stopnja). */
export const groupsHint = (date, mode) => need().groupsHint(date, mode);
/** Skupine: prijava sporne skupine (samo online). */
export const groupReport = o => need().groupReport(o);
/** Skupine: rešitev preteklega dne (arhiv). */
export const groupsReveal = (date, mode) => need().groupsReveal(date, mode);
/** Vsiljivec / Trak: današnja uganka brez rešitve, stanje, odgovor, rešitev preteklega dne (glava datoteke). */
export const puzzleToday = (mode, date) => need().puzzleToday(mode, date);
export const puzzleState = (mode, date) => need().puzzleState(mode, date);
export const puzzleCheck = (mode, date, x) => need().puzzleCheck(mode, date, x);
export const puzzleReveal = (mode, date) => need().puzzleReveal(mode, date);
