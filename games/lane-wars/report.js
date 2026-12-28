// LANE WARS — report.js: kaj partija pošlje v hub (XP, kovanci, lestvica, dogodki nalog, dosežki). Dosežki so v shared/achievements.js, naloge v games.json.
import { TPS } from './balance.js';

// LIVE se mora ujemati s stanjem igre v games.json (test).
export const LIVE = true;

const XP = { lahko: 1, srednje: 1.5, tezko: 2 };

/** Kampanja: XP in uboji kot proti AI; dosežki igre proti AI se ne odklepajo, ker so pogoji bitk drugačni. all = vse zvezdice bitke po tej igri, ach = dosežki kampanje (campaign.js). */
function campaignReport(st, level, { mask, all, ach }) {
  const won = !!mask, me = st.sides[0];
  return {
    game: { won, players: 1, score: null, daily: false }, xp: 20 + (won ? 40 * XP[level] : 0), submit: null, ach,
    events: [['lane-wars:kills', 1, Math.min(100, me.stats.kills)], ...(won ? [['lane-wars:zmaga', 1, 1], ['lane-wars:bitka', 1, 1]] : []), ...(won && all === 7 ? [['lane-wars:tri-zvezdice', 1, 1]] : []), ...(won && me.faction ? [['lane-wars:zmaga-' + me.faction, 1, 1], ['lane-wars:zmaga-ljudstvo', 1, 1]] : [])].filter((e) => e[2] > 0),
  };
}

/** Povzetek za hub. tally = createTally strani 0; daily = { day, score, counts } ali null; bitka = { mask, all, ach } v kampanji. Čista funkcija. */
export function reportOf(st, tally, level, daily = null, startEra = 0, bitka = null) {
  if (bitka) return campaignReport(st, level, bitka);
  const me = st.sides[0], won = st.winner === 0, ach = [];
  if (won) ach.push('prva-zmaga');
  if (startEra === 0 && me.era === 4) ach.push('vesolje');
  if (won && level === 'tezko') ach.push('tezko');
  if (won && !tally.built) ach.push('brez-stolpov');
  if (won && startEra === 0 && me.era <= 1) ach.push('zgodnja-doba');
  if (won && me.base * 10 >= me.maxBase * 9) ach.push('nedotaknjen');
  if (won && Object.values(me.smith).some((n) => n >= 3)) ach.push('kovac');
  if (won && tally.built > 0 && me.towers.every((w) => !w)) ach.push('prodano');
  if (won && st.lanes.length === 3) ach.push('dve-fronti');
  const lj = won && level !== 'lahko' ? me.faction : '';   // ključi so zapisani v celoti, da jih najde preverjanje kataloga dosežkov
  if (lj === 'gorjani') ach.push('zmaga-gorjani'); else if (lj === 'brodarji') ach.push('zmaga-brodarji'); else if (lj === 'stepnjaki') ach.push('zmaga-stepnjaki');
  if (tally.held[0] >= 180 * TPS) ach.push('zastavonosa');
  return {
    game: { won, players: 1, score: daily?.counts ? daily.score : null, daily: !!daily?.counts }, xp: 20 + (won ? 40 * XP[level] : 0),
    submit: daily?.counts ? { score: daily.score, seed: daily.day, meta: { won, doba: me.era + 1 } } : null, ach,
    events: [['lane-wars:kills', 1, Math.min(100, me.stats.kills)], ['lane-wars:doba', me.era + 1, 1], ...(won ? [['lane-wars:zmaga', 1, 1]] : []), ...(won && me.faction ? [['lane-wars:zmaga-' + me.faction, 1, 1], ['lane-wars:zmaga-ljudstvo', 1, 1]] : [])].filter((e) => e[2] > 0),
  };
}

/** Dvoboj: vid = končno stanje z moje strani; obrat = na dve zmagi po izgubljeni prvi. Dosežki igre proti AI se ne odklepajo. */
export function reportDuel(vid, { zmaga, obrat }) {
  const me = vid.sides[0], ach = [];
  if (zmaga) ach.push('dvoboj-zmaga');
  if (obrat) ach.push('obrat');
  return {
    game: { won: zmaga, players: 2, score: null, daily: false }, xp: 20 + (zmaga ? 60 : 0), submit: null, ach,
    events: [['lane-wars:kills', 1, Math.min(100, me.stats.kills)], ...(zmaga ? [['lane-wars:zmaga', 1, 1], ['lane-wars:dvoboj-zmaga', 1, 1]] : [])].filter((e) => e[2] > 0),
  };
}
/** Ali partija še ni bila oddana? Zapomni si zadnjih 60 oznak, da je po osvežitvi ne odda znova. */
export function prvic(store, uid, id) {
  const key = `lane-wars:oddani:${uid || 'anon'}`, l = store.load(key, []), list = Array.isArray(l) ? l : [];
  if (list.includes(id)) return false;
  store.save(key, [...list, id].slice(-60)); return true;
}

export async function send(hub, r, live = LIVE) {
  if (!live) return false;
  if (r.submit) await hub.submitScore(r.submit.score, { seed: r.submit.seed, meta: r.submit.meta });
  await hub.reportGame(r.game);
  for (const [name, value, times] of r.events) await hub.reportEvent(name, value, { times });
  await hub.awardXp(r.xp, 'lane-wars');
  for (const key of r.ach) await hub.unlock(key);
  return true;
}
