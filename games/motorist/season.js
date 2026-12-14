/* =====================================================================
   MOTORIST — season.js: mesečna sezona (čista logika, brez DOM-a; testi: tests/motorist6.js).
   Koledar se IZRAČUNA iz meseca (Europe/Ljubljana, shared/sport/season.js) in seznama uradnih prog, zato je enak
   za vse in ga ni treba nikjer hraniti. Sezona = koledarski mesec, razdeljen na tedne (pon–ned, obrezano na mesec).
   Vsak teden ima 3 postaje: dve uradni progi (iz semena, brez ponavljanja v sezoni) in progo tedna.
   Rezultat postaje = najboljša vožnja v oknu postaje; gre na lestvico huba (game_scores) s semenom
   'season:<mesec>:<postaja>' (glej README: »Sezona« — zakaj brez lastne tabele).
   Točke postaje po mestu: 100-80-60-50-45 … (CUP_POINTS), sezona = vsota.
   ===================================================================== */
import { ljMidnight, parseSeason, daysIn, seasonOf, seasonName, CUP_POINTS, MONTHS_GEN } from '../../shared/sport/season.js';
import { shuffled } from '../../shared/sport/competition.js';
import { weekOf } from './daily.js';

export { seasonOf, CUP_POINTS };
export const FIRST_SEASON = '2026-12';
export const PER_WEEK = 2;                    // uradnih prog na teden (+ proga tedna)
export const MIN_PLAYERS = 2;                 // prvak sezone le, če sta sodelovala vsaj dva

export const stationSeed = (season, id) => `season:${season}:${id}`;
const pad = n => String(n).padStart(2, '0');
const dayStr = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** Tedni meseca: [{ k, from, to }] (dnevi v mesecu, ponedeljek začne nov teden). */
export function weeksOf(season) {
  const p = parseSeason(season), n = daysIn(season), out = [];
  for (let d = 1; d <= n; d++) {
    const dow = new Date(Date.UTC(p.y, p.m, d)).getUTCDay();   // 0 = nedelja, 1 = ponedeljek
    if (d === 1 || dow === 1) out.push({ k: out.length + 1, from: d, to: d });
    else out[out.length - 1].to = d;
  }
  return out;
}

/**
 * Koledar sezone.
 * @param {string} season 'YYYY-MM'
 * @param {{id:string, set:number, name?:string}[]} tracks uradne proge (brez Poligona)
 * @returns {{season, name, weeks:{k, from, to, opens, closes, day, week, stations:{id, kind:'track'|'week', track?:string, week?:string, seed:string}[]}[]}}
 */
export function calendar(season, tracks) {
  const p = parseSeason(season);
  if (!p) throw new Error('neveljavna sezona ' + season);
  const ids = tracks.filter(t => t.set >= 1).map(t => t.id).sort();
  let pool = shuffled(ids, 'motorist:sezona:' + season), used = 0;
  const weeks = weeksOf(season).map(w => {
    const day = dayStr(p.y, p.m, w.from), week = weekOf(day), stations = [];
    for (let i = 0; i < PER_WEEK; i++) {
      if (used >= pool.length) { pool = shuffled(ids, `motorist:sezona:${season}:${used}`); used = 0; }
      const id = `t${w.k}${'ab'[i]}`;
      stations.push({ id, kind: 'track', track: pool[used++], seed: stationSeed(season, id) });
    }
    stations.push({ id: `t${w.k}w`, kind: 'week', week, seed: stationSeed(season, `t${w.k}w`) });
    return { ...w, day, week, opens: ljMidnight(p.y, p.m, w.from), closes: ljMidnight(p.y, p.m, w.to + 1), stations };
  });
  return { season, name: seasonName(season, 'Sezona'), weeks };
}

/** 'soon' | 'open' | 'done' */
export const weekState = (w, now) => (now < w.opens ? 'soon' : now < w.closes ? 'open' : 'done');

/** Odprte postaje za vožnjo: uradna proga (id) ali proga tedna (week). @returns postaje (lahko več) */
export function openStations(cal, now, { track = null, week = null } = {}) {
  const out = [];
  for (const w of cal.weeks) {
    if (weekState(w, now) !== 'open') continue;
    for (const s of w.stations) if ((s.kind === 'track' && track && s.track === track) || (s.kind === 'week' && week && s.week === week)) out.push(s);
  }
  return out;
}

/** Datumski razpon tedna: »7.–13. decembra«. */
export function weekLabel(season, w) {
  const p = parseSeason(season);
  return `${w.from}.${w.to > w.from ? '–' + w.to + '.' : ''} ${MONTHS_GEN[p.m]}`;
}

/** Točke pokala za mesto. */
export const pointsFor = rank => (rank >= 1 && rank <= CUP_POINTS.length ? CUP_POINTS[rank - 1] : 0);

/**
 * Mesta in točke ene postaje. Vrstice so najboljši rezultat vsakega igralca (manj je bolje); enak rezultat = enako mesto.
 * @param {{user_id:string, score:number}[]} rows
 * @returns {{user_id, score, rank, pts}[]}
 */
export function stationStandings(rows) {
  const best = new Map();
  for (const r of rows || []) if (r && r.user_id && Number.isFinite(r.score) && r.score > 0 && (!best.has(r.user_id) || r.score < best.get(r.user_id).score)) best.set(r.user_id, r);
  const list = [...best.values()].sort((a, b) => a.score - b.score || (a.user_id < b.user_id ? -1 : 1));
  let rank = 0;
  return list.map((r, i) => { if (!i || r.score !== list[i - 1].score) rank = i + 1; return { ...r, rank, pts: pointsFor(rank) }; });
}

/**
 * Skupna razvrstitev sezone.
 * @param {Object<string, {user_id, score, nickname?, avatar?, equipped?}[]>} byStation vrstice lestvice po id-ju postaje
 * @returns {{user_id, pts, wins, starts, best, nickname, avatar, equipped, rank}[]} urejeno: točke, zmage, nastopi
 */
export function seasonTable(byStation) {
  const by = new Map();
  for (const rows of Object.values(byStation || {})) {
    for (const r of stationStandings(rows)) {
      if (!by.has(r.user_id)) by.set(r.user_id, { user_id: r.user_id, pts: 0, wins: 0, starts: 0, best: 99, nickname: r.nickname, avatar: r.avatar, equipped: r.equipped });
      const o = by.get(r.user_id);
      o.pts += r.pts; o.starts++; if (r.rank === 1) o.wins++; o.best = Math.min(o.best, r.rank);
    }
  }
  const list = [...by.values()].sort((a, b) => b.pts - a.pts || b.wins - a.wins || b.starts - a.starts || (a.user_id < b.user_id ? -1 : 1));
  let rank = 0;
  list.forEach((o, i) => { const p = list[i - 1]; if (!i || o.pts !== p.pts || o.wins !== p.wins || o.starts !== p.starts) rank = i + 1; o.rank = rank; });
  return list;
}

/** Prvak sezone: edini prvi z vsaj MIN_PLAYERS udeleženci, sicer null. */
export function champion(table) {
  if (!table || table.length < MIN_PLAYERS || table[0].pts <= 0) return null;
  return table[1]?.rank === 1 ? null : table[0];
}

/** Ali je sezona končana (zadnji teden zaprt). */
export const seasonDone = (cal, now) => now >= cal.weeks[cal.weeks.length - 1].closes;

/** Prejšnja sezona. */
export function prevSeason(season) {
  const p = parseSeason(season), t = new Date(Date.UTC(p.y, p.m - 1, 1));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}`;
}
