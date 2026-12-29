/* =====================================================================
   HERODLE — liga tedna 🏆 (prompt 71), logika: točke za mesto v vsaki dnevni lestvici, tedenska lestvica čez vse načine.
   Čisti del (leagueTable …) je testiran v tests/herodle11.js; fetchLeague bere online RPC herodle_league(p_week),
   offline isti izračun iz lokalnih lestvic (hub.getLeaderboard). Prikaz in nagrade: league-ui.js.

   Pravila (ISTA kot private.herodle_league v supabase/games/herodle.sql — pri spremembi popravi oboje):
     mesto v lestvici načina 1.–10. → LEAGUE_POINTS, rešeno nižje → LEAGUE_REST, nerešeno / predano → 0;
     enak rezultat = isto mesto; vsota tedna, nato več 1. mest, nato manj poskusov.
   ===================================================================== */
import { EVERY_MODE_IDS, ODDONE_MODE_ID, TIMELINE_MODE_ID, isPuzzleMode, addDays, weekday, modeOnDate } from './logic.js';
import { decodeScore, PASS, ROUNDS } from './oddone.js';
import { TRIES } from './timeline.js';

export const LEAGUE_POINTS = [10, 8, 6, 5, 4, 3, 2, 2, 2, 2];
export const LEAGUE_REST = 1;
/** Zmagovalec in oder veljata le, če je v ligi vsaj toliko igralcev. */
export const LEAGUE_MIN = 3;
export const LEAGUE_LIMIT = 50;
/** Ponedeljek prvega tedna lige (prej nagrad ni). */
export const LEAGUE_FROM = '2026-12-28';
export const WIN_COINS = 50;

export const leaguePoints = place => (place >= 1 ? LEAGUE_POINTS[place - 1] ?? LEAGUE_REST : 0);
/** Ponedeljek tedna. */
export const mondayOf = date => addDays(date, -((weekday(date) + 6) % 7));
/** Številka tedna po ISO ('2026-12-28' → 53). */
export function weekNo(monday) {
  const thu = addDays(monday, 3), y = thu.slice(0, 4);
  return 1 + Math.floor((Date.parse(thu) - Date.parse(`${y}-01-01`)) / 864e5 / 7);
}
export const weekId = monday => `${addDays(monday, 3).slice(0, 4)}-${String(weekNo(monday)).padStart(2, '0')}`;

/** Ali rezultat v lestvici pomeni rešeno (Vsiljivec in Trak zapišeta tudi neuspeh). */
export function isSolvedScore(mode, score) {
  if (mode === ODDONE_MODE_ID) return decodeScore(score).correct >= PASS;
  if (mode === TIMELINE_MODE_ID) return score <= TRIES;
  return true;
}
/** Poskusi za izenačenje: Skupine napake + 1, Vsiljivec zgrešene runde + 1, ostalo rezultat. */
export function triesOf(mode, score) {
  if (mode === ODDONE_MODE_ID) return ROUNDS - decodeScore(score).correct + 1;
  return isPuzzleMode(mode) && mode !== TIMELINE_MODE_ID ? score + 1 : score;
}

/** Dnevne lestvice tedna do vključno danes: [{ date, mode }]. */
export function weekBoards(monday, today) {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    if (date > today) break;
    for (const mode of EVERY_MODE_IDS) if (modeOnDate(mode, date)) out.push({ date, mode });
  }
  return out;
}

/**
 * Tedenska lestvica iz dnevnih lestvic (vsaka: najboljši rezultat vsakega igralca, manj je bolje).
 * @param {{date:string, mode:string, rows:{user_id:string, score:number}[]}[]} boards
 * @param {string} today za `today` (točke današnjega dne po načinih)
 * @returns {{user_id, nickname, avatar, equipped, points, wins, tries, modes:Record<string, number>, today:Record<string, number>, place:number}[]}
 */
export function leagueTable(boards, today) {
  const by = new Map();
  for (const { date, mode, rows } of boards) {
    const solved = rows.filter(r => isSolvedScore(mode, r.score));
    for (const r of solved) {
      const place = 1 + solved.filter(x => x.score < r.score).length, pts = leaguePoints(place);
      if (!by.has(r.user_id)) by.set(r.user_id, { user_id: r.user_id, nickname: r.nickname, avatar: r.avatar, equipped: r.equipped, points: 0, wins: 0, tries: 0, modes: {}, today: {} });
      const u = by.get(r.user_id);
      u.points += pts;
      u.wins += place === 1 ? 1 : 0;
      u.tries += triesOf(mode, r.score);
      u.modes[mode] = (u.modes[mode] || 0) + pts;
      if (date === today) u.today[mode] = pts;
    }
  }
  const cmp = (a, b) => b.points - a.points || b.wins - a.wins || a.tries - b.tries;
  const list = [...by.values()].sort((a, b) => cmp(a, b) || (a.user_id < b.user_id ? -1 : 1));
  list.forEach((u, i) => { u.place = i && !cmp(list[i - 1], u) ? list[i - 1].place : i + 1; });
  return list;
}

/** Prvaki končanega tedna (id-ji; prazno, če je igralcev premalo ali teden še teče). */
export const champions = lg => (lg?.final && lg.players >= LEAGUE_MIN ? lg.rows.filter(r => r.place === 1).map(r => r.user_id) : []);
export const onPodium = (lg, uid) => !!lg?.final && lg.players >= LEAGUE_MIN && lg.rows.some(r => r.user_id === uid && r.place <= 3);
/** Končani tedni lige, ki jih igralec še ni videl (največ 4 nazaj, najstarejši prvi). */
export function unseenWeeks(today, seen) {
  const cur = mondayOf(today), out = [];
  for (let i = 4; i >= 1; i--) { const w = addDays(cur, -7 * i); if (w >= LEAGUE_FROM && !seen.includes(w)) out.push(w); }
  return out;
}
/** Dosežki za skupno število zmag. */
export const winAchievements = n => [...(n >= 1 ? ['liga-zmaga'] : []), ...(n >= 3 ? ['liga-3'] : []), ...(n >= 10 ? ['liga-10'] : [])];

/** »42 točk«, »1 točka« … */
export function tock(n) { const m = n % 100; return `${n} ${m === 1 ? 'točka' : m === 2 ? 'točki' : m === 3 || m === 4 ? 'točke' : 'točk'}`; }
export const shareLine = me => (me ? `🏆 Liga: ${me.place}. mesto · ${tock(me.points)}` : '');

/**
 * Lestvica tedna. Online izračuna strežnik (največ 50 igralcev + moja vrstica), offline iz lokalnih lestvic.
 * @returns {Promise<{week:string, final:boolean, players:number, rows:object[], me:object|null}>}
 */
export async function fetchLeague(hub, monday, today) {
  const client = hub.mode === 'supabase' ? hub.backend?.client : null;
  if (client) {
    const { data, error } = await client.rpc('herodle_league', { p_week: monday });
    if (error) throw new Error(error.message);
    const rows = data.rows || [];
    return { week: data.week, final: !!data.final, players: data.players | 0, rows: rows.slice(0, LEAGUE_LIMIT), me: rows.find(r => r.user_id === hub.userId) || null };
  }
  const boards = await Promise.all(weekBoards(monday, today).map(async b => ({ ...b, rows: await hub.getLeaderboard({ seed: `${b.date}:${b.mode}`, limit: 100, order: 'asc' }) })));
  const rows = leagueTable(boards, today);
  return { week: monday, final: addDays(monday, 7) <= today, players: rows.length, rows: rows.slice(0, LEAGUE_LIMIT), me: rows.find(r => r.user_id === hub.userId) || null };
}
