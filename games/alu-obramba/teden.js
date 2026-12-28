/* =====================================================================
   ALU OBRAMBA — teden.js: tedenska izmena (čista logika, testi).
   Teden se začne v ponedeljek ob 00:00 po slovenskem času. Izbran je najbolj všečkan nivo, objavljen prejšnji
   teden (vsaj en všeček); če ga ni, izmeno sestavi seme tedna. Strežnik izbere enako: private.alu_obramba_weekly_level.
   ===================================================================== */
import { isoWeek } from '../../shared/quests.js';
import { dailyLevel } from './daily.js';

const DAY = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Ljubljana', year: 'numeric', month: '2-digit', day: '2-digit' });
/** Čas → slovenski datum 'YYYY-MM-DD'. */
export const dayOf = t => DAY.format(new Date(t));
/** Slovenski datum → '2026-53'. */
export const weekOf = day => isoWeek(day).replace('-W', '-');
export const prevWeek = day => weekOf(new Date(Date.parse(day + 'T12:00:00Z') - 7 * 864e5).toISOString().slice(0, 10));
/** Seme lestvice tedna. */
export const weekSeed = week => 'teden:' + week;
/** Koliko dni še teče (1–7). */
export const daysLeft = day => 7 - (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7;

/** Nivo tedna med objavljenimi: { created_at, likes, plays, id }. Ob izenačenju več igralcev, nato starejši. → vrstica ali null */
export function pickWeekly(rows, day) {
  const last = prevWeek(day);
  return rows.filter(r => r.likes > 0 && weekOf(dayOf(r.created_at)) === last)
    .sort((a, b) => b.likes - a.likes || b.plays - a.plays || (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id < b.id ? -1 : 1))[0] || null;
}
/** Sestavljena izmena tedna (15 valov, osem danih strojev, modifikator), enaka za vse. */
export const weeklyLevel = week => ({ ...dailyLevel('teden:' + week), id: 'teden-' + week, name: 'Tedenska izmena' });
